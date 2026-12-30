import { play } from './play-shutter'
import * as T from 'three'
import { group, solid, quad, texture, label, rect, ring, type Spec } from './stage'
import { clamp, smooth, lerp } from './clock'
export const spec: Spec = {
  ...play,
  build({ root, background, dust, maps, fuzz, v, second }) {
    background('#030806', '#235246', 27)
    const sparks = dust('#edd385', 139)
    const screen = group(root, 0, 26, 0)
    solid(screen, 764, 404, 18, 0, 0, -15, '#17211d', 8)
    const original = quad(screen, 690, 388, 0, 0, 0, maps[0], 'white', false)
    const credits = quad(screen, 761, 386, 0, 0, 9, maps[1])
    credits.renderOrder = 7
    const light = texture(758, 395, (c, w, h) => {
      c.strokeStyle = '#f1c968ac'
      c.lineWidth = 2
      for (const x of [17, w - 17])
        for (const y of [17, h - 17]) {
          c.beginPath()
          c.moveTo(x + (x < w / 2 ? 19 : -19), y)
          c.lineTo(x, y)
          c.lineTo(x, y + (y < h / 2 ? 19 : -19))
          c.stroke()
        }
    })
    quad(screen, 758, 395, 0, 0, 14, light)
    const mask = [-1, 1].map((sign) => {
      const o = group(screen, 0, 0, 5)
      const glass = quad(o, 340, 388, 0, 0, 0, null, '#03130d')
      glass.material.opacity = 0.76
      const edge = quad(o, 1.8, 388, -sign * 170, 0, 1, null, '#f8cf65')
      return { o, glass, edge, sign }
    })
    const strip = group(root, 0, -174, 70)
    const film = texture(960, 78, (c, w, h) => {
      rect(c, 0, 0, w, h, 2, '#070b09')
      for (let j = 0; j < 76; j++)
        for (const y of [3, h - 10]) rect(c, 3 + j * 13, y, 8, 6, 1.3, '#5c6553')
    })
    const cell = group(strip)
    const roll = [4, 2, 0, 3, 5, 0, 4, 2, 0, 3, 5, 0, 4, 2, 0, 3, 5, 0]
    quad(cell, 1920, 78, 0, 0, 0, film)
    roll.forEach((idx, i) => quad(cell, 91, 51, (i - 8.5) * 98, 0, 1, maps[idx], '#adbaa4', false))
    const reticle = quad(
      strip,
      108,
      74,
      0,
      0,
      3,
      texture(108, 74, (c, w, h) => {
        c.strokeStyle = '#fdda66'
        c.lineWidth = 3
        c.strokeRect(2, 2, w - 4, h - 4)
      }),
    )
    const jog = group(root, 0, -111, 85)
    const scale = texture(485, 47, (c, w, h) => {
      rect(c, 0, 0, w, h, 18, '#030a08ed')
      rect(c, 108, 6, 92, 35, 11, '#d7af45')
      for (let i = 0; i < 45; i++) {
        c.fillStyle = i >= 10 && i < 18 ? '#463219' : '#adab94'
        c.fillRect(20 + i * 10, i % 5 ? 19 : 12, 1, i % 5 ? 9 : 24)
      }
    })
    quad(jog, 485, 47, 0, 0, 0, scale)
    const cursor = quad(jog, 5, 33, 0, 0, 3, null, '#ffffe7', false)
    const badges = [0, 1, 2].map((_, i) =>
      quad(
        screen,
        210,
        40,
        -238,
        158,
        11,
        texture(210, 40, (c, w, h) => {
          rect(c, 0, 0, w, h, 6, '#090e08d9')
          label(
            c,
            ['01   /   PLAYER L', '02   /   PLAYER R', '03   /   PAUSE'][i],
            w / 2,
            h / 2,
            16,
            '#f9d678',
            'center',
            true,
          )
        }),
      ),
    )
    const wheel = group(root, 0, 0, 30)
    ring(wheel, 52, 2, 0, 0, 0, '#e0c66e', 0.87)
    for (let i = 0; i < 7; i++) {
      const o = group(wheel)
      o.rotation.z = (i * 2 * Math.PI) / 7
      solid(o, 2, 11, 2, 0, 43, 1, '#f5de75')
    }
    return (s) => {
      const n = v.narrow,
        i = s.index,
        p = s.values[i],
        t = s.time
      const end = s.phase === 'show' || s.phase === 'won'
      const reveal = end
        ? s.phase === 'won'
          ? 1
          : smooth(second ? 0.48 : 0.18, second ? 0.7 : 0.48, s.age)
        : 0
      sparks.rotation.z = t * 0.03
      const size = n ? 0.556 : 0.94
      screen.scale.setScalar(size)
      screen.position.y = n ? 44 : 28
      screen.rotation.y = (1 - reveal) * 0.017 * Math.sin(t * 1.1)
      credits.material.opacity = reveal
      original.visible = reveal < 1
      const focus = [-134, 161, 0][i] * smooth(0.02, 0.7, p)
      const radius = i === 2 ? 282 : lerp(299, 135, smooth(0, 0.71, p))
      for (const { o, glass, edge, sign } of mask) {
        const edgeX = clamp(focus + sign * radius, -344, 344)
        const span = 345 - edgeX * sign
        o.scale.x = Math.max(0.002, span / 340)
        o.position.x = edgeX + (sign * span) / 2
        glass.material.opacity = 0.79 * (1 - reveal)
        edge.material.opacity = (1 - reveal) * 0.92
        edge.scale.x = 340 / Math.max(10, span)
      }
      badges.forEach((o, k) => (o.visible = i === k && !end))
      cell.position.x = lerp(-100, 99, p) + 98 * (i - 1)
      strip.scale.setScalar(n ? 0.85 : 1)
      strip.position.y = n ? -168 : -183 - reveal * 37
      jog.position.y = n ? -95 : -108
      jog.scale.setScalar(n ? 0.79 : 1)
      jog.visible = !end
      cursor.position.x = 218 - 440 * p
      reticle.material.opacity = 0.68 + 0.3 * smooth(0.35, 0.71, p)
      wheel.position.set(n ? 140 : 401, n ? 204 : 123, 40)
      wheel.rotation.z = -p * 4.2 - t * 0.15
      wheel.scale.setScalar(n ? 0.68 : 1)
      fuzz(wheel.position.x, wheel.position.y, 53, n ? 24 : 34, -0.55, -0.32)
    }
  },
}
