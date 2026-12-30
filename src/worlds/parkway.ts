import { play } from './play-parkway'
import * as T from 'three'
import { group, solid, quad, texture, label, type Spec } from './stage'
import { clamp, smooth, lerp } from './clock'
export const spec: Spec = {
  ...play,
  build({ root, background, dust, maps, fuzz, v, second }) {
    background('#020202', '#292929', 14)
    const ash = dust('#eee9dd', 190, 1.15)
    const stills = group(root, 0, 0, -25)
    const frames = maps.map((map, i) => {
      const o = group(stills, (i - 1) * 305, 58)
      const body = solid(o, 284, 284, 13, 0, 0, 0, '#464646', 3)
      const art = quad(o, 274, 274, 0, 0, 10, map, '#fff', false)
      const tags = ['02    /    BONNET', '06    /    FOREST', '07    /    STATION']
      const tag = quad(
        o,
        223,
        37,
        0,
        -164,
        8,
        texture(223, 37, (c, w, h) => label(c, tags[i], w / 2, h / 2, 15, '#fff', 'center', true)),
      )
      return { o, body, art, tag }
    })
    const road = group(stills, 0, -186)
    const car = group(road, 0, 0, 22)
    car.scale.setScalar(0.85)
    solid(car, 55, 16, 24, 0, 13, 0, '#f8f8f2', 4, 0.1)
    solid(car, 30, 15, 22, -3, 24, 0, '#e6e6e4', 5, 0.1)
    solid(car, 24, 9, 22.8, -3, 24, 0, '#202326', 2)
    solid(car, 2, 11, 23, -4, 24, 0, '#f5f3f1')
    for (const x of [-17, 17]) {
      const tire = new T.Mesh(
        new T.CylinderGeometry(7, 7, 28, 18),
        new T.MeshBasicMaterial({ color: '#111' }),
      )
      tire.rotation.x = 1.571
      tire.position.set(x, 6, 0)
      car.add(tire)
      const hub = new T.Mesh(
        new T.CircleGeometry(3.5, 16),
        new T.MeshBasicMaterial({ color: '#dededb' }),
      )
      hub.position.set(x, 6, 14.3)
      car.add(hub)
    }
    const lamp = quad(
      car,
      109,
      48,
      83,
      13,
      0,
      texture(109, 48, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, 0)
        g.addColorStop(0, '#fffde29a')
        g.addColorStop(1, '#fff7dc00')
        c.fillStyle = g
        c.beginPath()
        c.moveTo(0, 20)
        c.lineTo(w, 0)
        c.lineTo(w, h)
        c.lineTo(0, 27)
        c.fill()
      }),
    )
    lamp.material.blending = T.AdditiveBlending
    const bends = [1, -1, 1]
    const path = (i: number, t: number, b: number) =>
      Math.sin(t * Math.PI) * (bends[i] * (second ? 23 : 17) + b * 20) +
      Math.sin(t * Math.PI * 2) * 8
    const strips = maps.map((_, i) => {
      const o = group(road, -451.5 + i * 301, 0, 0)
      const geo = new T.BufferGeometry()
      const vertices = new T.Float32BufferAttribute(new Float32Array(101 * 6), 3)
      vertices.setUsage(T.DynamicDrawUsage)
      geo.setAttribute('position', vertices)
      const index = []
      for (let k = 0; k < 200; k += 2) index.push(k, k + 1, k + 2, k + 1, k + 2, k + 3)
      geo.setIndex(index)
      const line = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ color: '#fffdf0', side: T.DoubleSide }),
      )
      line.frustumCulled = false
      o.add(line)
      const dashed = new T.Line(
        new T.BufferGeometry(),
        new T.LineDashedMaterial({ color: '#848580', dashSize: 5, gapSize: 7 }),
      )
      const guide = new T.Float32BufferAttribute(new Float32Array(303), 3)
      dashed.geometry.setAttribute('position', guide)
      dashed.geometry.setAttribute(
        'lineDistance',
        new T.Float32BufferAttribute(
          Array.from({ length: 101 }, (_, j) => 3.01 * j),
          1,
        ),
      )
      dashed.frustumCulled = false
      o.add(dashed)
      const node = new T.Mesh(
        new T.CircleGeometry(6, 20),
        new T.MeshBasicMaterial({ color: '#ff5b31' }),
      )
      node.position.z = 4
      o.add(node)
      let last = NaN
      return (f: number, b: number, active: boolean) => {
        if (last !== b) {
          last = b
          for (let k = 0; k <= 100; k++) {
            const x = k * 3.01,
              y = path(i, k / 100, b)
            guide.setXYZ(k, x, y, -1)
            vertices.setXYZ(k * 2, x, y - 3.7, 0)
            vertices.setXYZ(k * 2 + 1, x, y + 3.7, 0)
          }
          vertices.needsUpdate = true
          guide.needsUpdate = true
        }
        geo.setDrawRange(0, Math.floor(f * 100) * 6)
        node.visible = active
        node.position.set(301 * f, path(i, f, b), 4)
      }
    })
    return (s) => {
      ash.rotation.z = s.time * 0.016
      const n = v.narrow,
        i = s.index,
        j = s.values[i]
      const overview =
        s.phase === 'show'
          ? smooth(0, 0.96, s.age)
          : Number(s.phase === 'won' || s.phase === 'done')
      const pan = smooth(0, 0.8, s.age)
      const active = i - (i > 0 && s.phase === 'play' ? 1 - pan : 0)
      const size = n ? lerp(1.1, 0.46, overview) : 1
      stills.scale.setScalar(size)
      road.position.y = n ? -207 : -186
      stills.position.x = n ? 305 * (1 - active) * (1 - overview) * size : 0
      for (const [k, { o, body, art, tag }] of frames.entries()) {
        const chosen = k === i || overview > 0
        const bright = chosen ? 1 : k < i ? 0.76 : 0.39
        art.material.color.setScalar(bright)
        tag.material.opacity = 0.45 + bright * 0.55
        body.material.emissive.setHex(chosen ? 0x938e7f : 0x111111)
        o.position.z = chosen ? 0 : -22
        strips[k](s.values[k], s.marks[k], i === k)
      }
      const bend = s.marks[i]
      const px = -451.5 + (i + j) * 301,
        py = path(i, j, bend)
      car.position.set(px, py + 1.5, 22)
      car.rotation.z =
        Math.atan((path(i, j + 0.01, bend) - py) / 3.01) *
        smooth(0, 0.12, j) *
        smooth(0, 0.12, 1 - j)
      const fx = n ? 133 : Math.min(403, Math.max(-405, px + 38))
      fuzz(fx, (n ? 176 : 185) + 4 * Math.sin(s.time * 2), 55, n ? 29 : 31, 0.3, -0.67)
    }
  },
}
