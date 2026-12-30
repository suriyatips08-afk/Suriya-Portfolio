import { play } from './play-wallet'
import { group, quad, ring, solid, texture, label, rect, type Spec } from './stage'
import { clamp, spring, lerp, smooth } from './clock'

export const spec: Spec = {
  ...play,
  build({ root, v, background, dust, second, maps, images, fuzz }) {
    background('#010b24', '#074ca2', 3)
    const specks = dust('#89d6ff')
    const field = group(root, 0, 0, -170)
    const orbit = Array.from({ length: 10 }, (_, i) => {
      const o = ring(
        field,
        200 + i * 38,
        i % 3 === 0 ? 1.35 : 0.7,
        0,
        0,
        0,
        '#79cfff',
        0.12 + i * 0.012,
        Math.PI * (1.02 + (i % 3) * 0.41),
      )
      o.rotation.z = i * 0.83
      return o
    })
    const phone = group(root)
    solid(phone, 197, 397, 14, 0, 0, -6, '#13213a', 7, 0.75)
    const panels = maps.map((map, i) => {
      const panel = quad(phone, 217, 428, 0, 0, 5 + i * 2, map)
      panel.renderOrder = 4 + i
      return panel
    })
    const deck = group(root)
    const tracks = texture(540, 342, (c, w, h) => {
      c.strokeStyle = '#9ddcff4a'
      c.lineWidth = 1
      label(
        c,
        second ? 'HOME    /    QUICK ACTIONS' : 'SEND    /    MAGNETIC RAIL',
        20,
        23,
        14,
        '#cef2ff',
        'left',
        true,
      )
      for (let i = 0; i < 3; i++) {
        const y = 91 + 95 * i
        c.beginPath()
        c.moveTo(24, y)
        c.lineTo(w - 25, y)
        c.stroke()
        for (let j = 0; j < 40; j++) {
          c.fillStyle = '#71c4ff77'
          c.fillRect(22 + j * 12, y - 3, 1, j % 5 ? 6 : 15)
        }
        c.setLineDash([6, 5])
        c.lineWidth = 1.6
        c.strokeStyle = '#a3dfffaa'
        c.beginPath()
        c.roundRect(18, y - 36, 202, 72, 19)
        c.stroke()
        c.setLineDash([])
        label(c, '0' + (i + 1), 118, y, 17, '#b9ecff', 'center', true)
      }
    })
    const lines = quad(deck, 540, 342, 0, 0, -10, tracks)
    const tokens = (second ? ['Receive', 'Send', 'Home'] : ['Send', 'Recipient', 'Amount']).map(
      (name, i) => {
        const o = group(deck)
        const plate = solid(o, 196, 68, 16, 0, 0, 0, '#247cc9', 8)
        const print = texture(196, 68, (c, w, h) => {
          rect(c, 0, 0, w, h, 15, '#effaff')
          rect(c, 10, 10, 48, 48, 14, '#073689')
          if (name === 'Recipient') {
            c.save()
            c.beginPath()
            c.arc(34, 34, 23, 0, 7)
            c.clip()
            c.drawImage(images[1], 294, 282, 161, 161, 10, 10, 48, 48)
            c.restore()
          } else
            label(
              c,
              name === 'Send' ? '↗' : name === 'Receive' ? '↙' : name === 'Home' ? '⌂' : '$',
              34,
              33,
              29,
              'white',
            )
          label(c, name, 71, 34, 21, '#052459', 'left')
        })
        const face = quad(o, 196, 68, 0, 0, 10, print)
        const halo = ring(o, 26, 1.5, -64, 0, 11, '#7fe7ff', 0.82)
        return { o, face, plate, halo }
      },
    )
    const mark = texture(340, 64, (c, w, h) => {
      rect(c, 0, 0, w, h, 31, '#0b3472')
      label(
        c,
        second ? 'Send   ↗       Receive   ↙' : 'Layout only  /  No transfer',
        w / 2,
        h / 2,
        16,
        'white',
        'center',
        true,
      )
    })
    const seal = quad(deck, 340, 64, 0, 0, 40, mark)
    return (s) => {
      const n = v.narrow,
        i = s.index,
        t = s.time
      const done = s.phase === 'show' || s.phase === 'won' || s.phase === 'done'
      const show = done ? (s.phase === 'show' ? smooth(0, 0.68, s.age) : 1) : 0
      field.rotation.set(0.35, 0.07, -0.26)
      orbit.forEach((o, j) => (o.rotation.z = t * (j % 2 ? 0.14 : -0.12) + j * 0.89))
      specks.rotation.z = 0.034 * t
      phone.position.set(n ? -122 : -299, 7 + Math.sin(t * 1.5) * 5, 0)
      phone.scale.setScalar(n ? 0.78 : 0.93)
      phone.rotation.y = 0.16 - 0.13 * show
      phone.rotation.z = 0.052 * (1 - show)
      const transfer = !second ? smooth(0.55, 0.7, s.values[1]) : 0
      panels[1].material.opacity = transfer
      panels[2].material.opacity = second ? 0 : show
      panels[2].position.y = -92 * (1 - show)
      deck.position.set(n ? 102 : 124, n ? 0 : 8, 0)
      deck.rotation.y = n ? -0.045 : -0.12
      deck.scale.setScalar(n ? 0.68 : 1)
      lines.position.x = n ? 124 : 0
      const dock = n ? -27 : -151,
        from = n ? 58 : 137
      tokens.forEach(({ o, face, plate, halo }, j) => {
        const amount = s.values[j],
          active = j === i,
          bob = active ? Math.sin(t * 3) * 3 : 0
        o.position.set(
          lerp(from, dock, amount),
          80 - j * 95 + bob + Math.sin(amount * Math.PI) * 12,
          1 + (active ? 20 : 0) + Math.sin(amount * Math.PI) * 22,
        )
        o.rotation.z = active ? (1 - amount) * 0.045 : 0
        face.material.color.setScalar(j > i ? 0.32 : 1)
        plate.material.color.setHex(active ? 0x6be5ff : 0x053266)
        halo.visible = active
        halo.scale.setScalar(1.12 + 0.12 * Math.sin(t * 4))
      })
      seal.position.set(n ? -5 : 20, -221 + show * 35, 45)
      seal.material.opacity = show
      fuzz(n ? 82 : 305, (n ? 153 : 155) + Math.sin(t * 2) * 7, 80, n ? 40 : 48, -0.7, -0.35)
    }
  },
}
