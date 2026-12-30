// Canvas 2D views use the same live simulations, controls and awards as the GL scenes.
import { media } from '../content/profile'
import { clamp, type State } from './clock'
import type { PlaySpec, Art } from './stage'
import type { Dive } from './water/dive'
type Pen = CanvasRenderingContext2D
const load = (name: string) => {
  const im = new Image()
  im.src = media(name + '.webp')
  return im
}
function setup(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d', { alpha: false })
  if (!c) throw Error('Canvas unavailable')
  let w = 0,
    h = 0,
    ratio = 1
  function size() {
    w = Math.max(1, canvas.clientWidth)
    h = Math.max(1, canvas.clientHeight)
    ratio = Math.min(1.5, devicePixelRatio || 1, 1920 / Math.max(w, h))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }
  const observe = new ResizeObserver(size)
  size()
  observe.observe(canvas)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return {
    c,
    begin() {
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      c.globalAlpha = 1
      return { w, h, quiet: reduced.matches }
    },
    dispose: () => observe.disconnect(),
  }
}
function tile(c: Pen, x: number, y: number, w: number, h: number, r: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r)
  else c.rect(x, y, w, h)
  c.fill()
}
function dot(c: Pen, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
function label(c: Pen, t: string, x: number, y: number, sz: number, ink: string, limit: number) {
  c.font = '700 ' + sz + 'px Inter, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = ink
  c.fillText(t, x, y, limit)
}
function photo(c: Pen, im: HTMLImageElement, w: number, h: number, offset = 0, zoom = 1) {
  if (!im?.naturalWidth) return
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight) * zoom
  const a = im.naturalWidth * k,
    b = im.naturalHeight * k
  c.drawImage(im, (w - a) * (0.5 + offset * 0.38), (h - b) / 2, a, b)
}
function background(c: Pen, w: number, h: number, light: string, edge: string) {
  const tint = c.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.42, Math.max(w, h) * 0.65)
  tint.addColorStop(0, light)
  tint.addColorStop(1, edge)
  c.fillStyle = tint
  c.fillRect(0, 0, w, h)
}
function frame(c: Pen, w: number, h: number, wide: number, tall: number) {
  const top = h < 460 ? 56 : Math.min(120, h * 0.165)
  const bottom = h < 460 ? 88 : Math.min(190, h * 0.28)
  const scale = Math.max(0.1, Math.min((h - top - bottom) / tall, (0.94 * w) / wide))
  c.translate(w * 0.5, (h + top - bottom) / 2)
  c.scale(scale, scale)
}
function wallet(c: Pen, s: State, art: Art, names: string[]) {
  const index = s.second ? 0 : s.index
  const phone = art[index]
  c.save()
  c.shadowColor = '#0219329c'
  c.shadowBlur = 32
  c.shadowOffsetY = 16
  c.drawImage(phone, -306, -282, 286, 564)
  c.restore()
  for (let i = 0; i < 3; i++) {
    const p = clamp(s.values[i]),
      y = -118 + 117 * i,
      active = s.index === i
    const x = 108 - 293 * p,
      cy = y + (i === 0 ? 36 : 0) * p
    c.setLineDash([6, 9])
    c.lineWidth = 2
    c.strokeStyle = '#ffffff85'
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(130, y)
    c.stroke()
    c.setLineDash([])
    c.globalAlpha = active || p === 1 ? 1 : 0.64
    tile(c, x - 16, cy - 40, 246, 80, 22, '#021d45')
    tile(c, x - 16, cy - 47, 246, 80, 22, p > 0.92 ? '#c4fcd6' : active ? '#fff' : '#c5def5')
    dot(c, x + 26, cy - 7, 23, '#003788')
    label(c, p > 0.92 ? '✓' : String(i + 1), x + 26, cy - 6, 25, '#fff', 32)
    label(c, names[i], x + 132, cy - 6, 27, '#022452', 152)
    c.globalAlpha = 1
  }
}
function beam(c: Pen, s: State, art: Art) {
  const lime = '#99ff39'
  c.save()
  c.translate(0, 110)
  tile(c, -16, 0, 32, 85, 6, '#97ad9e')
  tile(c, -112, 78, 224, 15, 7, '#c6d4cb')
  c.rotate(s.turn)
  tile(c, -404, -6, 808, 20, 9, '#c6ddca')
  tile(c, -404, -8, 808, 6, 3, lime)
  for (let i = 0; i < 3; i++) {
    const p = clamp(s.values[i])
    const offset = [-244, 0, 244][i] + (i === 0 ? -36 : i === 1 ? 60 : 45) * (p - 0.5)
    const scale = i === 0 ? 1 + p * 0.32 : i === 1 ? 1 - p * 0.12 : 0.92
    c.save()
    c.translate(offset, -15)
    c.scale(scale, scale)
    tile(c, -97, -211, 194, 211, 21, s.index === i ? lime : '#547364')
    tile(c, -94, -208, 188, 205, 19, '#0b1712')
    if (i === 0) c.drawImage(art[0], 100, 140, 550, 580, -62, -196, 124, 132)
    if (i === 1)
      for (let j = 0; j < 5; j++)
        tile(
          c,
          -61 + j * 26,
          -68 - [35, 70, 48, 100, 80][j],
          19,
          [35, 70, 48, 100, 80][j],
          5,
          j === 3 ? lime : '#4fa949',
        )
    if (i === 2)
      for (let j = 0; j < 3; j++) {
        dot(c, -56, -163 + j * 38, 8, lime)
        tile(c, -33, -169 + j * 38, 102 - j * 10, 12, 6, '#9ec9aa')
      }
    label(c, ['Alert', 'Chart', 'Navigation'][i], 0, -33, 23, '#f4fff3', 159)
    c.restore()
  }
  dot(c, 0, 6, 22, '#0c120e')
  dot(c, 0, 6, 13, lime)
  c.restore()
}
function clearing(c: Pen, s: State, fuzz: HTMLImageElement) {
  const [a, b, d] = s.values.map((x) => clamp(x))
  const x = -295 + b * 598,
    side = 196 - 131 * a + 183 * d
  const ground = 148
  tile(c, -470, ground, 940, 6, 3, '#ffdd92')
  const paint = () => {
    if (!fuzz.naturalWidth) return
    c.save()
    c.shadowColor = '#09061899'
    c.shadowBlur = 18
    c.drawImage(fuzz, x - side / 2, ground - side, side, side)
    c.restore()
    for (const sign of [-1, 1]) {
      const cx = x + side * (0.04 + 0.107 * sign),
        cy = ground - side * 0.54
      dot(c, cx, cy, side * 0.102, '#fafaff')
      dot(c, cx + side * 0.025, cy, side * 0.058, '#101018')
      dot(c, cx + side * 0.012, cy - side * 0.022, side * 0.015, 'white')
    }
  }
  if (b <= 0.55) paint()
  for (const dx of [-115, 105]) {
    tile(c, dx - 15, -116, 30, ground + 116, 4, '#371f13')
    tile(c, dx - 12, -116, 5, ground + 116, 2, '#ac7950')
  }
  for (let i = 0; i < 2; i++) {
    tile(c, -153, -100 + i * 113, 308, 34, 5, '#623b24')
    tile(c, -153, -100 + i * 113, 308, 6, 3, '#db9c63')
    for (const x of [-115, 105]) dot(c, x, -83 + i * 113, 5, '#26170f')
  }
  if (b > 0.55) paint()
}
function bridge(c: Pen, s: State, art: Art) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 302
    c.globalAlpha = s.index === i || s.values[i] === 1 ? 1 : 0.54
    tile(c, x - 142, -197, 284, 284, 8, s.index === i ? '#ff7449' : '#eee')
    c.drawImage(art[i], x - 137, -192, 274, 274)
    tile(c, x - 129, -184, 60, 38, 6, '#f7f7f4')
    label(c, ['02', '06', '07'][i], x - 99, -165, 24, '#151515', 56)
  }
  c.globalAlpha = 1
  c.lineCap = 'round'
  const path = (x: number) => {
    const i = Math.min(2, Math.floor(x))
    return 176 + Math.sin((x - i) * Math.PI) * (s.marks[i] * 66 - 17)
  }
  const length = s.values.reduce((v, n) => v + clamp(n), 0)
  for (const draw of [false, true]) {
    const last = draw ? length : 3
    c.beginPath()
    c.moveTo(-453, 176)
    for (let n = 0; n <= last; n += 0.012) c.lineTo(-453 + 302 * n, path(n))
    c.lineTo(-453 + 302 * last, path(last))
    c.strokeStyle = draw ? '#faf8e7' : '#777'
    c.lineWidth = draw ? 9 : 3
    if (!draw) c.setLineDash([6, 8])
    c.stroke()
    c.setLineDash([])
  }
  const x = -453 + 302 * length,
    y = path(length)
  tile(c, x - 37, y - 35, 74, 26, 9, '#ff5025')
  tile(c, x - 24, y - 48, 43, 23, 8, '#ff5025')
  tile(c, x - 17, y - 44, 29, 11, 4, '#111')
  for (const dx of [-23, 22]) {
    dot(c, x + dx, y - 10, 10, '#141414')
    dot(c, x + dx, y - 10, 5, '#fff')
  }
}
function cut(c: Pen, s: State, art: Art) {
  const v = clamp(s.values[s.index]),
    final = s.phase === 'show' || s.phase === 'won'
  tile(c, -421, -255, 842, 445, 10, '#0d110e')
  const a = [2, 3, 0][s.index],
    b = [4, 5, 1][s.index]
  c.drawImage(art[a], -352, -229, 704, 396)
  c.globalAlpha = final ? 1 : clamp(v * 1.4)
  c.drawImage(art[b], -352, -229, 704, 396)
  c.globalAlpha = 1
  for (let j = 0; j < 12; j++)
    for (const x of [-401, 376]) tile(c, x, j * 36 - 237, 25, 19, 4, '#b8bdab')
  tile(c, -370, 230, 740, 10, 5, '#abb6b0')
  tile(c, -370 + 740 * 0.615, 219, 740 * 0.21, 32, 5, '#efb958')
  tile(c, -378 + 740 * v, 206, 16, 60, 6, '#fff')
}
export function renderFlat(
  canvas: HTMLCanvasElement,
  index: number,
  spec: PlaySpec,
  art: Art,
  second: boolean,
) {
  const { c, begin, dispose } = setup(canvas)
  const fuzz = load('fuzz-intro')
  const names = spec.takes[Number(second)].map((shot) => shot[0])
  return {
    dispose,
    draw(s: State) {
      const { w, h, quiet } = begin()
      c.save()
      background(
        c,
        w,
        h,
        ['#246bc7', '#153f25', '#9d6b3d', '#3b3b3b', '', '#18473a'][index],
        '#05080c',
      )
      if (index === 2) {
        photo(c, art[0], w, h, quiet ? 0 : s.turn, quiet ? 1 : 1 + 0.1 * s.values[0])
        tile(c, 0, 0, w, h, 0, second ? '#11194077' : '#37220633')
      } else {
        for (let i = 0; i < 60; i++)
          dot(
            c,
            w * (((i * 97) % 163) / 163),
            h * (((i * 73) % 191) / 191),
            1 + (i % 3) * 0.4,
            '#fff3',
          )
      }
      if (index === 0) {
        frame(c, w, h, 750, 570)
        wallet(c, s, art, names)
      }
      if (index === 1) {
        frame(c, w, h, 880, 500)
        beam(c, s, art)
      }
      if (index === 2) {
        frame(c, w, h, 954, 440)
        clearing(c, s, fuzz)
      }
      if (index === 3) {
        frame(c, w, h, 1000, 505)
        bridge(c, s, art)
      }
      if (index === 5) {
        frame(c, w, h, 870, 548)
        cut(c, s, art)
      }
      c.restore()
    },
  }
}
export function renderDive(canvas: HTMLCanvasElement) {
  const { c, begin, dispose } = setup(canvas)
  const art = [4, 22, 33, 79, 102, 133].map((n) => load('reef-' + n))
  return {
    dispose,
    draw(s: Dive) {
      const { w, h, quiet } = begin()
      background(c, w, h, '#038fa5', '#00171f')
      const t = s.distance < 10 ? s.distance / 10 : 1 + clamp((s.distance - 10) / 10) * 1.9
      const p = Math.min(5, t + (5 - t) * s.tilt)
      const i = Math.floor(p)
      c.save()
      for (const j of [i, i + 1]) {
        if (!art[j]?.naturalWidth) continue
        c.globalAlpha = j === i ? 1 : clamp((p - i - 0.38) * 1.8)
        photo(c, art[j], w, h, quiet ? 0 : s.side, quiet ? 1 : 1.06 + 0.1 * (p - i))
      }
      c.globalAlpha = 1
      if (!quiet)
        for (let b = 0; b < 24; b++) {
          const depth = 1 + (b % 4)
          const x = w * (0.5 + Math.sin(b * 3.48) * 0.5) - s.side * depth * 10
          const y = h - ((b * 95 + s.time * 11 * depth + s.distance * 15) % (h + 20))
          c.beginPath()
          c.arc(x, y, depth, 0, Math.PI * 2)
          c.strokeStyle = '#eeffff7a'
          c.lineWidth = 1
          c.stroke()
        }
      c.restore()
    },
  }
}
