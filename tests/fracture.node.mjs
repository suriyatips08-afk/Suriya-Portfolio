import { test } from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Vector3, PerspectiveCamera } from 'three'
import { fracture } from '../src/story/geometry.ts'
import { prism } from '../src/story/prism.ts'
await R.init()
const close = (x, y, err = 1e-3) => assert.ok(Math.abs(x - y) < err, `${x} and ${y} should match`)
const point = (p) => [p.x, p.y].map((n) => n.toFixed(3)).join(',')
for (const [width, height] of [
  [320, 420],
  [375, 684],
  [680, 700],
  [812, 263],
  [1440, 740],
  [1920, 920],
  [3440, 1280],
]) {
  test(`Sheet, projection and dynamics at ${width} × ${height}`, () => {
    const lite = width < 720
    const impact = { x: width * (lite ? 0.804 : 0.71), y: height * 0.208 }
    const cards = [0, 1, 2].map((i) =>
      lite
        ? { x: 0.05 * width, y: (0.31 + 0.158 * i) * height, w: 0.9 * width, h: 0.12 * height }
        : { x: (0.1 + 0.27 * i) * width, y: 0.38 * height, w: 0.25 * width, h: 0.37 * height },
    )
    const sheet = fracture(width, height, impact, cards, lite)
    const { tiles, edges } = sheet
    close(
      tiles.reduce((sum, t) => sum + t.area, 0),
      width * height,
    )
    const starts = edges.filter((e) => e.start === 0)
    assert.equal(starts.length, 3)
    for (const { a } of starts) assert.equal(point(a), point(impact))
    const seams = new Map()
    const edgeId = (a, b) => [point(a), point(b)].sort().join(':')
    const camera = new PerspectiveCamera(54, width / height, 0.045, 100)
    camera.position.z = 4 / Math.tan((54 * Math.PI) / 360)
    camera.updateMatrixWorld()
    const world = new R.World({ x: 0, y: -5.4, z: 0 })
    const bodies = []
    for (const t of tiles) {
      assert(t.area > 0)
      const { geo, hull } = prism(t, sheet, 0.08)
      const offset = new Vector3(
        ((t.center.x - width / 2) * 8) / height,
        ((height / 2 - t.center.y) * 8) / height,
        0,
      )
      for (let i = 0; i < t.points.length; i++) {
        const a = t.points[i],
          b = t.points[(i + 1) % t.points.length]
        const id = edgeId(a, b)
        seams.set(id, (seams.get(id) ?? 0) + 1)
        const clip = new Vector3()
          .fromBufferAttribute(geo.attributes.position, i)
          .add(offset)
          .project(camera)
        close(((clip.x + 1) * width) / 2, a.x)
        close(((1 - clip.y) * height) / 2, a.y)
        close(geo.attributes.uv.getX(i) * width, a.x)
        close((1 - geo.attributes.uv.getY(i)) * height, a.y)
      }
      const collider = R.ColliderDesc.convexHull(hull)
      assert(collider)
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(offset.x, offset.y, 0)
          .setLinvel(offset.x, offset.y, 1),
      )
      world.createCollider(collider, body)
      bodies.push(body)
      geo.dispose()
    }
    assert.equal(edges.length, Array.from(seams.values()).filter((n) => n === 2).length)
    for (const edge of edges) {
      assert.equal(seams.get(edgeId(edge.a, edge.b)), 2)
      assert(edge.start >= 0 && edge.end <= 1 && edge.end > edge.start)
      if (edge.start > 0)
        assert(edges.some((e) => point(e.b) === point(edge.a) && e.end <= edge.start + 1e-6))
    }
    for (let j = 0; j < 180; j++) world.step()
    for (const b of bodies) {
      const { x, y, z } = b.translation()
      assert(Number.isFinite(x + y + z) && y < -4)
    }
    world.free()
  })
}
