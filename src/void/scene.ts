import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Project } from '../content/projects'
import { pigments, miniature, makeTrail } from './miniatures'
import { letters } from './letters'
import { mascot, type Pose } from './fuzz'
import { groundMap, dockMap, contactMap, gateMap } from './paint'
import { atmosphere } from './sky'
import { gates, radius, island, dockSize, inner, onFloor, type Pilot } from './motion'

const ink = 0x1a1929,
  red = 0xff4d1f,
  paper = 0xf7f7f4,
  blue = 0x5243ff
function nameSculpture(read: boolean[]) {
  const group = new T.Group()
  const cap = new T.MeshStandardMaterial({ color: paper, roughness: 0.6 })
  const edges = new T.MeshStandardMaterial({ color: 0x887afa, roughness: 0.43, metalness: 0.17 })
  let cursor = 0
  for (const letter of 'SURIYA') {
    const [w, commands] = letters[letter]
    const p = new T.ShapePath()
    for (const [kind, x, y, a, b, c, d] of commands) {
      if (kind === 0) p.moveTo(x, y)
      if (kind === 1) p.lineTo(x, y)
      if (kind === 2) p.quadraticCurveTo(x, y, a, b)
      if (kind === 3) p.bezierCurveTo(x, y, a, b, c, d)
    }
    const geo = new T.ExtrudeGeometry(p.toShapes(false), {
      depth: 198,
      bevelSegments: 2,
      bevelSize: 5,
      bevelThickness: 5,
      curveSegments: 8,
    })
    const id = group.children.length
    const face = read[id] ? cap.clone() : cap
    const side = read[id] ? edges.clone() : edges
    if (read[id]) {
      face.color.lerp(new T.Color(pigments[id]), 0.43)
      side.color.setHex(pigments[id])
    }
    const glyph = new T.Mesh(geo, [face, side])
    glyph.position.x = cursor
    cursor += w - 27
    group.add(glyph)
  }
  group.children.forEach((o) => (o.position.x -= (cursor + 27) / 2))
  group.position.set(0, 5.4, -19.4)
  group.rotation.x = -0.08
  return group
}

// Merge static panels, hardware and frame geometry into one draw per assembly.
export class Batch {
  parts: T.BufferGeometry[] = []
  add(g: T.BufferGeometry, color: number, x: number, y: number, z: number, angle = 0) {
    const geo = g.index ? g.toNonIndexed() : g
    const c = new T.Color(color)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.rotateY(angle)
    geo.translate(x, y, z)
    this.parts.push(geo)
  }
  disk(r: number, h: number, color: number, x: number, y: number, z: number) {
    this.add(new T.CylinderGeometry(r, r, h, r > 3 ? 96 : 48), color, x, y, z)
  }
  box(w: number, h: number, d: number, color: number, x: number, y: number, z: number, angle = 0) {
    this.add(new T.BoxGeometry(w, h, d), color, x, y, z, angle)
  }
  finish() {
    const merged = mergeGeometries(this.parts)
    this.parts.forEach((p) => p.dispose())
    this.parts.length = 0
    return new T.Mesh(
      merged,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.09 }),
    )
  }
}
function ground(scene: T.Scene, lite: boolean, read: boolean[]) {
  const structure = new Batch()
  const pad = new T.MeshBasicMaterial({ map: groundMap(lite, read) })
  const small = dockMap()
  const drop = new T.MeshBasicMaterial({
    map: contactMap(),
    transparent: true,
    depthWrite: false,
    opacity: 0.57,
  })
  function disk(x: number, z: number, r: number, mat: T.Material, trim = red) {
    structure.disk(r, 0.3, paper, x, -0.158, z)
    structure.disk(r * 0.973, 0.38, ink, x, -0.47, z)
    structure.disk(r * 0.98, 0.078, trim, x, -0.39, z)
    structure.disk(r * 0.89, 0.11, blue, x, -0.695, z)
    structure.disk(r * 0.77, 0.17, ink, x, -0.81, z)
    const top = new T.Mesh(new T.CircleGeometry(r, r > 3 ? 96 : 48), mat)
    top.rotation.x = -Math.PI / 2
    top.position.set(x, 0, z)
    scene.add(top)
  }
  disk(0, 0, island, pad)
  for (const g of gates) {
    const hue = pigments[g.id]
    const tint = new T.Color(0xffffff).lerp(new T.Color(hue), read[g.id] ? 0.65 : 0.25)
    disk(g.x, g.z, dockSize, new T.MeshBasicMaterial({ map: small, color: tint }), hue)
    const shadow = new T.Mesh(new T.PlaneGeometry(4.9, 1.85), drop)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(g.x, 0.013, g.z - 0.18)
    scene.add(shadow)
    const mid = inner + g.length / 2
    const beam = (
      w: number,
      h: number,
      d: number,
      color: number,
      v: number,
      y: number,
      side = 0,
    ) => {
      structure.box(w, h, d, color, g.ux * v - side * g.uz, y, g.uz * v + side * g.ux, -g.angle)
    }
    beam(2.56, 0.38, g.length, ink, mid, -0.235)
    beam(2.46, 0.054, g.length, 0xe7e4fc, mid, -0.051)
    for (const i of [-1, 1]) {
      beam(0.095, 0.06, g.length, hue, mid, -0.046, i * 1.14)
      beam(0.07, 0.07, g.length, blue, mid, -0.322, i * 1.29)
    }
    for (let k = 0; k < g.length - dockSize + 0.1; k += 0.42)
      beam(0.19, 0.018, 0.24, ink, inner + 0.16 + k, -0.014)
    beam(2.44, 0.12, 0.08, hue, inner, -0.08)
  }
  scene.add(structure.finish())
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.96, 2.55),
    new T.MeshBasicMaterial({ map: drop.map, transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.renderOrder = 2
  scene.add(shadow)
  return shadow
}
function portal(scene: T.Scene, p: Project, img: HTMLImageElement, index: number, read: boolean) {
  const g = gates[index]
  const group = new T.Group(),
    body = new Batch()
  const crop = gateMap(p, img, index, read)
  body.add(new RoundedBoxGeometry(4.38, 3.29, 0.38, 2, 0.17), ink, 0, 0, -0.18)
  body.add(new RoundedBoxGeometry(4.3, 3.21, 0.29, 2, 0.155), paper, 0, 0, -0.063)
  body.add(new RoundedBoxGeometry(4.02, 2.97, 0.15, 2, 0.075), blue, 0, 0, -0.38)
  const screen = new T.Mesh(
    new T.PlaneGeometry(4.14, 3.05),
    new T.MeshBasicMaterial({ map: crop, side: T.DoubleSide }),
  )
  screen.position.z = 0.085
  screen.userData.portal = index
  const light = new T.Mesh(
    new RoundedBoxGeometry(1.22, 0.096, 0.15, 1, 0.045),
    new T.MeshBasicMaterial({ color: read ? 0xa4ff81 : pigments[index] }),
  )
  light.position.set(0, -1.668, -0.09)
  const crest = miniature(index, body, new Batch())
  const frame = body.finish()
  group.add(frame, screen, light, crest.actor)
  group.rotation.y = -g.angle * 0.54
  group.position.set(g.x + g.ux * 0.57, 2.38, g.z + g.uz * 0.57)
  scene.add(group)
  return { group, screen, frame, light, advance: crest.advance }
}

export function stage(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  projects: Project[],
  images: HTMLImageElement[],
  lite: boolean,
  visits: string[] = [],
) {
  const read = projects.map((p) => visits.includes(p.slug))
  const hemi = new T.HemisphereLight(0xfffcff, 0xad99ff, 1.62)
  const key = new T.DirectionalLight(0xfffcfa, 2.03)
  key.position.set(-8, 13, 10)
  const edge = new T.DirectionalLight(0x9d90ff, 2.55)
  edge.position.set(7, 3, -8)
  scene.add(hemi, key, edge)
  const sky = atmosphere(scene, lite)
  const label = nameSculpture(read)
  scene.add(label)
  const shadow = ground(scene, lite, read)
  const trail = makeTrail(scene, lite)
  const portals = projects.map((p, i) => portal(scene, p, images[i], i, read[i]))
  const fuzz = mascot(lite)
  scene.add(fuzz.root)
  const ray = new T.Raycaster(),
    point = new T.Vector2()
  const hitTargets = portals.map((g) => g.screen)
  const hit = (x: number, y: number) => {
    ray.setFromCamera(point.set(x, y), camera)
    const result = ray.intersectObjects(
      hitTargets.filter((o) => o.parent?.visible),
      false,
    )[0]
    return result ? (result.object.userData.portal as number) : -1
  }
  let zoom = 0,
    followX = 0,
    followZ = 0
  const playerOnScreen = new T.Vector3()
  const selection = pigments.map((c) => new T.Color(c))
  function draw(state: Pilot['s'], pose: Pose, hover: number, shake: boolean, dt: number) {
    const t = pose.time,
      aspect = camera.aspect
    sky(t, pose.yaw, aspect)
    label.scale.setScalar(0.00662 * Math.min(1, aspect * 1.16))
    const v = Math.min(1, Math.hypot(state.x, state.z) / 10)
    label.position.y = 5.99 + 0.09 * Math.sin(t * 0.88) + 6 * v * v
    followX = T.MathUtils.damp(followX, state.x + pose.velX * 0.078, 10, dt)
    followZ = T.MathUtils.damp(followZ, state.z + pose.velZ * 0.078, 10, dt)
    zoom = T.MathUtils.damp(zoom, pose.mood === 'victorious' ? 1 : 0, 5, dt)
    const distance = 10.6 - v * 2.14 - zoom * 0.82 + Math.max(0, 1.53 - aspect) * 0.62
    const lift = shake ? Math.sin(state.landing * 36) * state.landing * 0.16 : 0
    camera.position.set(
      followX - Math.sin(pose.yaw) * distance,
      5.3 + lift - 0.33 * zoom + pose.tilt * 6,
      followZ + Math.cos(pose.yaw) * distance,
    )
    camera.rotation.order = 'YXZ'
    camera.rotation.set(-0.259 - 0.126 * v - pose.tilt, -pose.yaw, 0)
    camera.updateMatrixWorld()
    for (const [i, portal] of portals.entries()) {
      const active = i === state.near || i === hover || i === state.guide
      const f = portal.group
      portal.advance(t + i * 0.78)
      const d = Math.hypot(f.position.x - state.x, f.position.z - state.z)
      const occludes =
        (f.position.x - state.x) * Math.sin(pose.yaw) -
          (f.position.z - state.z) * Math.cos(pose.yaw) <
          -0.38 && d < distance + 1.5
      f.visible = !occludes
      f.position.y = T.MathUtils.damp(
        f.position.y,
        2.39 + 0.095 * Math.sin(t * 1.42 + i * 1.2) + (active ? 0.105 : 0),
        18,
        dt,
      )
      const s = T.MathUtils.damp(f.scale.x, active ? 1.055 : 1, 15, dt)
      f.scale.setScalar(s)
      portal.frame.material.emissive.copy(selection[i]).multiplyScalar(Math.max(0, s - 1) * 3.25)
      portal.light.scale.x = 1 + Math.max(0, s - 1) * 27
    }
    trail(state, dt)
    const fade = state.returning ? 1 - T.MathUtils.smoothstep(state.returning, 0, 0.5) : 1
    fuzz.root.position.set(state.x, state.y, state.z)
    fuzz.root.scale.setScalar(fade * 1.065)
    fuzz.pose({ ...pose, tilt: Math.atan2(camera.position.y - state.y, distance) * 0.66 })
    shadow.visible = onFloor(state.x, state.z) && state.y > 0.55
    shadow.position.set(state.x, 0.032, state.z)
    shadow.material.opacity = 0.91 / (1 + Math.max(0, state.y - radius) * 2)
    shadow.scale.setScalar(1 + Math.max(0, state.y - radius) * 0.13)
    playerOnScreen.copy(fuzz.root.position).project(camera)
  }
  const dispose = () => {
    const clean = new Set<T.Material | T.BufferGeometry | T.Texture | T.InstancedMesh>()
    scene.traverse((node) => {
      if (node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Line) {
        if (node instanceof T.InstancedMesh) clean.add(node)
        clean.add(node.geometry)
        for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
          if (mat.map) clean.add(mat.map)
          clean.add(mat)
        }
      }
    })
    for (const part of clean) part.dispose()
    scene.clear()
  }
  return {
    draw,
    hit,
    dispose,
    playerOnScreen,
    low: () => {
      fuzz.shells.instanceCount = 9
    },
  }
}
export function resizeLens(camera: T.PerspectiveCamera, w: number, h: number) {
  camera.aspect = w / h
  camera.fov = 54 + Math.max(0, Math.min(1, (1.71 - camera.aspect) * 2.3)) * 9
  camera.updateProjectionMatrix()
}
