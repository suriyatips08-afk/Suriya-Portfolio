import { play } from './play-balance'
import * as T from 'three'
import { group, quad, ring, solid, texture, label, rect, type Spec } from './stage'
import { clamp, smooth, spring } from './clock'
export const spec: Spec = {
  ...play,
  build({ root, v, background, dust, images, fuzz, second }) {
    background('#010a09', '#114026', 19)
    const stars = dust('#d2ff79', 185)
    const plane = group(root, 0, -15, -90)
    const radar = texture(920, 480, (c, w, h) => {
      c.strokeStyle = '#87fd8e24'
      c.lineWidth = 1
      for (let x = 0; x < w; x += 26)
        for (let y = 0; y < h; y += 26) {
          c.fillStyle = '#b3ffad47'
          c.fillRect(x, y, 1.8, 1.8)
        }
      c.translate(w / 2, h / 2)
      for (let j = 0; j < 150; j++) {
        c.rotate(Math.PI / 75)
        c.fillStyle = j % 5 ? '#b3ffad55' : '#b3ffadaa'
        c.fillRect(0, -215, 1, j % 5 ? 6 : 12)
      }
    })
    quad(plane, 920, 480, 0, 24, 0, radar)
    const arcs = Array.from({ length: 5 }, (_, i) =>
      ring(
        plane,
        136 + i * 13,
        i % 2 ? 1 : 2.6,
        0,
        24,
        2,
        '#9bfd88',
        0.29,
        Math.PI * (0.82 + i * 0.19),
      ),
    )
    const desk = group(root)
    const frame = group(desk, 0, -80)
    const metal = new T.MeshStandardMaterial({ color: 0x91bc76, roughness: 0.23, metalness: 0.58 })
    const support = new T.Mesh(new T.CylinderGeometry(6, 66, 88, 3), metal)
    support.position.y = -137
    support.rotation.y = 0.52
    desk.add(support)
    solid(desk, 184, 12, 86, 0, -184, 0, '#70b483', 6)
    solid(frame, 758, 15, 52, 0, 0, 0, '#568377', 6, 0.7)
    quad(frame, 746, 3, 0, 2, 26.5, null, '#c3ff74', false)
    ring(frame, 15, 5, 0, 0, 32, '#e6ffb8')
    const terms = ['Threat alert', 'Activity', 'Menu']
    const cards = terms.map((name, i) => {
      const w = [206, 177, 136][i],
        h = [194, 159, 131][i],
        o = group(frame)
      const card = texture(w, h, (c, w, h) => {
        rect(c, 0, 0, w, h, 13, i ? '#102821' : '#04120b')
        if (!i) {
          c.drawImage(images[0], 128, 165, 540, 560, w / 2 - 52, 2, 104, 102)
          label(c, name, w / 2, 109, 21, '#f7ffe9')
          rect(c, 16, h - 54, w - 32, 40, 20, '#bafd6b')
          label(c, 'Review  →', w / 2, h - 33, 18, '#0c2214')
        } else if (i === 1) {
          label(c, name, 17, 28, 19, 'white', 'left')
          for (let j = 0; j < 12; j++) {
            const height = 25 + Math.sin(j * 1.44) * 17 + j * 4.1
            rect(c, 17 + j * 12, h - 20 - height, 8, height, 4, j === 7 ? '#c8ff71' : '#479961')
          }
        } else {
          label(c, name, 15, 23, 17, 'white', 'left')
          for (let j = 0; j < 3; j++) {
            rect(c, 14, 47 + j * 26, 12, 12, 3, '#7fbc76')
            rect(c, 36, 50 + j * 26, 74 - j * 13, 6, 3, '#72a995')
          }
        }
      })
      const body = solid(o, w + 6, h + 6, 18, 0, h / 2 + 12, 0, i ? '#346959' : '#91ed48', 9)
      const face = quad(o, w, h, 0, h / 2 + 12, 11, card)
      return { o, body, face }
    })
    const caption = texture(410, 45, (c, w, h) =>
      label(c, 'ZENON   /   DESIGN EXERCISE', w / 2, h / 2, 14, '#adf6b7', 'center', true),
    )
    const captionPlate = quad(desk, 410, 45, 0, 188, 0, caption)
    const counter = solid(frame, 65, 30, 61, 0, -24, 0, '#c5ee62', 7)
    return (s) => {
      const n = v.narrow,
        t = s.time,
        [a, b, c] = s.values
      captionPlate.visible = !n
      desk.scale.setScalar(n ? 0.55 : 1)
      desk.position.y = n ? -8 : 0
      frame.rotation.z = s.phase === 'show' || s.phase === 'won' ? 0 : s.turn
      plane.scale.setScalar(n ? 0.9 : 1.25)
      arcs.forEach((o, i) => (o.rotation.z = i - t * (i % 2 ? 0.28 : -0.16)))
      stars.rotation.z = t * 0.023
      counter.position.x = second ? -222 * a + 164 * b + 141 * c : -144 * a + 204 * b + 24 * c
      const mass = second ? 1 - b + c : a
      cards.forEach(({ o, body, face }, i) => {
        const x = [-214, 4 + b * 49, 229 + 61 * c][i]
        o.position.x = x
        o.scale.setScalar(
          [
            0.77 + mass * 0.36,
            second ? 0.85 + 0.29 * b - 0.28 * c : 1.02 - 0.19 * b,
            0.94 - 0.14 * c,
          ][i],
        )
        body.material.emissive.setHex(
          (second ? [2, 1, 0] : [0, 1, 2])[s.index] === i ? 0x28532a : 0x03100c,
        )
        face.material.color.setScalar(!i ? 0.79 + 0.21 * mass : i === 1 ? 0.96 - 0.35 * mass : 0.75)
      })
      fuzz(n ? 125 : 305, (n ? 118 : 135) + 6 * Math.sin(t * 2), 50, n ? 36 : 41, -0.7, -0.45)
    }
  },
}
