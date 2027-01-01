import { slot, clamp, ease, type Battle } from './battle'
type Brush = CanvasRenderingContext2D
export type Art = HTMLImageElement[]
const ink = '#121316',
  paper = '#fafaf6',
  metal = '#a4a4a2',
  shadow = '#44464b',
  orange = '#ff4d1f'
const palette = [orange, '#9ae9cd', '#ffce44']
export function imageFit(
  c: Brush,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  if (!img?.width) return
  const scale = Math.max(w / img.width, h / img.height),
    a = w / scale,
    b = h / scale
  c.drawImage(img, (img.width - a) / 2, (img.height - b) / 2, a, b, x, y, w, h)
}
export function sprite(c: Brush, img: HTMLImageElement, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(r / 80, r / 80)
  if (img?.width) c.drawImage(img, -80, -80, 160, 160)
  c.rotate(-0.24)
  for (const dx of [-14, 20]) {
    c.fillStyle = paper
    c.beginPath()
    c.ellipse(dx, -6, 15, 23, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = ink
    c.beginPath()
    c.ellipse(dx + 5, -10, 8, 12, 0, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}
// Coordinates follow the visible paper stage. Drawing and hit testing share its transform.
export function viewport(w: number, h: number) {
  const k = Math.min(w / 862, h / 762)
  return { k, cx: w / 2, top: (h - 762 * k) / 2 }
}
export function drawMachine(c: Brush, w: number, h: number, game: Battle, art: Art) {
  const { s } = game,
    { time: t, round: r, hits } = s
  const { k, cx, top } = viewport(w, h)
  const stamp = (i: number) => (hits[i] === -1 ? -1 : t - hits[i])
  const landed = (i: number) => stamp(i) > 0.44
  const tinted = (i: number) => r > 0 || landed(i)
  const paint = (i: number, grey: string) => (tinted(i) ? palette[i] : grey)
  const recoil = r === 1 ? 0 : Math.max(0, t - s.last - 0.44)
  const bounce = r === 1 ? 0 : Math.sin(recoil * 30) * Math.exp(-recoil * 7) * 19
  const bob = r === 1 ? 0 : Math.sin(t * 2) * 6
  function box(
    x: number,
    y: number,
    a: number,
    b: number,
    tone: string | CanvasGradient,
    line = 0,
    radius = 0,
  ) {
    c.beginPath()
    c.roundRect(x, y, a, b, radius)
    c.fillStyle = tone
    c.fill()
    if (line) {
      c.lineWidth = line
      c.strokeStyle = ink
      c.stroke()
    }
  }
  function stroke(coords: number[], color = ink, lw = 3) {
    c.beginPath()
    c.moveTo(coords[0], coords[1])
    for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
    c.strokeStyle = color
    c.lineWidth = lw
    c.stroke()
  }
  function poly(coords: number[], color: string, lw = 0) {
    c.beginPath()
    c.moveTo(coords[0], coords[1])
    for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
    c.closePath()
    c.fillStyle = color
    c.fill()
    if (lw) {
      c.strokeStyle = ink
      c.lineWidth = lw
      c.stroke()
    }
  }
  function disc(x: number, y: number, radius: number, tone: string, line = 0) {
    c.beginPath()
    c.arc(x, y, radius, 0, Math.PI * 2)
    c.fillStyle = tone
    c.fill()
    if (line) {
      c.strokeStyle = ink
      c.lineWidth = line
      c.stroke()
    }
  }
  function type(
    txt: string,
    x: number,
    y: number,
    size: number,
    col = ink,
    face = 'JetBrains',
    align: CanvasTextAlign = 'left',
  ) {
    c.font = '700 ' + size + 'px ' + face + ',sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = col
    c.fillText(txt, x, y)
  }
  function panel(x: number, y: number, a: number, b: number, color: string, shade = shadow, d = 8) {
    box(x + 3, y + d, a, b, shade, 3, 8)
    box(x, y, a, b, color, 3.5, 8)
  }
  const bolt = (x: number, y: number) => {
    disc(x, y, 6, metal, 2)
    stroke([x - 3, y + 2, x + 3, y - 2], ink, 1.6)
  }
  function windowBar(x: number, y: number, a: number, col: string) {
    box(x, y, a, 23, col, 2, 4)
    for (let j = 0; j < 3; j++) disc(x + 12 + j * 11, y + 11, 3.1, ink)
    stroke([x + a - 15, y + 7, x + a - 7, y + 15], ink, 2)
    stroke([x + a - 7, y + 7, x + a - 15, y + 15], ink, 2)
  }
  function picture(i: number, x: number, y: number, a: number, b: number) {
    box(x - 4, y - 4, a + 8, b + 8, paper, 3, 3)
    imageFit(c, art[i], x, y, a, b)
  }
  c.save()
  c.clearRect(0, 0, w, h)
  c.translate(cx, top)
  c.scale(k, k)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  // A registration grid bends into perspective beneath the feet.
  c.save()
  const haze = c.createRadialGradient(0, 343, 22, 0, 343, 392)
  haze.addColorStop(0, r === 2 ? '#ffd094' : '#c6c5be')
  haze.addColorStop(1, '#f7f7f400')
  box(-420, 0, 840, 750, haze)
  for (let i = -19; i <= 19; i++) stroke([i * 30, 535, i * 108, 755], '#15151927', 1.6)
  for (let i = 0; i <= 9; i++) {
    const y = 535 + i * i * 2.72
    stroke([-550, y, 550, y], '#15151927', 1.6)
  }
  c.strokeStyle = '#41424465'
  c.setLineDash([4, 8])
  c.lineWidth = 2
  for (const radius of [308, 332]) {
    c.beginPath()
    c.arc(0, 352, radius, Math.PI * 0.82, Math.PI * 2.18)
    c.stroke()
  }
  c.restore()
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    for (const j of [0, 1, 2]) {
      const x = 248 + j * 51,
        y = 103 + j * 57 + Math.cos(t * 1.1 + j) * 8
      c.save()
      c.translate(x, y)
      c.rotate(j * 0.31 - 0.39 + 0.11 * Math.sin(t))
      box(-20, -16, 42, 32, j === 1 ? paint(1, metal) : paper, 2)
      stroke([-11, -5, 10, -5, -11, -5], ink, 2)
      stroke([-11, 4, 1, 4], ink, 2)
      c.restore()
    }
    c.fillStyle = '#12131635'
    c.beginPath()
    c.ellipse(126, 625, 157, 23, 0, 0, Math.PI * 2)
    c.fill()
    // Articulated legs, striped bellows, and heavy paper shoes.
    c.save()
    c.translate(127, 536)
    box(-52, -77, 104, 129, shadow, 4, 11)
    for (let j = 0; j < 4; j++) box(-52, j * 14 - 27, 104, 7, metal, 2)
    panel(-63, 25, 174, 59, paint(2, '#ddddda'), ink, 8)
    box(-60, 60, 168, 9, ink)
    bolt(80, 44)
    for (let j = 0; j < 4; j++) stroke([-41 + j * 14, 35, -46 + j * 14, 49])
    c.restore()
    // Shoulders and forearms.
    c.save()
    c.translate(230, 280 + bob)
    c.rotate(-0.24 + 0.13 * Math.sin(t * 1.86 + sign) + bounce * 0.006)
    disc(0, 8, 63, ink)
    disc(0, 8, 46, metal, 4)
    disc(0, 8, 23, shadow, 3)
    box(27, -5, 72, 141, shadow, 4, 21)
    for (let j = 0; j < 6; j++) stroke([37, j * 13 + 15, 84, j * 13 + 15], metal, 4)
    c.translate(67, 126)
    c.rotate(0.47 + 0.13 * Math.sin(t * 1.86 + 1))
    panel(-59, -36, 118, 123, paint(sign === -1 ? 0 : 1, '#d7d7d3'))
    for (let j = 0; j < 3; j++) box(-45, -18 + j * 13, 88 - j * 15, 6, ink)
    disc(0, 68, 31, ink)
    disc(0, 68, 18, metal)
    for (let j = 0; j < 3; j++) panel(-56 + j * 39, 85, 35, 59 - j * 5, paper, ink, 5)
    c.restore()
    c.restore()
  }
  c.save()
  c.translate(0, bob - bounce)
  // Torso stacks browser windows around a three-column grid.
  panel(-232, 225, 464, 272, metal, ink, 17)
  panel(-249, 219, 498, 265, '#e0e0da', shadow, 10)
  windowBar(-249, 219, 498, paint(0, paper))
  box(-231, 252, 462, 213, r === 1 ? '#32343c' : '#b6b7b6', 3, 7)
  for (const j of [-1, 1]) {
    bolt(j * 237, 264)
    bolt(j * 237, 455)
  }
  if (r === 1) {
    c.save()
    c.setLineDash([7, 6])
    c.lineWidth = 3
    c.strokeStyle = '#fff'
    for (let i = 0; i < 3; i++) {
      const a = slot(i)
      c.strokeRect(a.x - 63, a.y - 83, 126, 166)
    }
    c.restore()
  }
  function card(i: number) {
    const p = game.block(i)
    c.save()
    c.translate(p.x, p.y)
    c.rotate((p.x - slot(i).x) * 0.004)
    panel(-62, -81, 124, 162, paper, ink, 6)
    box(-54, -72, 108, 65, paint(i, '#b1b1b2'))
    disc(27, -53, 11, paper)
    poly([-54, -7, -26, -40, 4, -19, 18, -36, 54, -7], ink)
    type('Lorem ipsum', -53, 11, 16, ink, 'Bricolage')
    for (let j = 0; j < 3; j++) box(-52, 26 + j * 9, 97 - j * 11, 4, metal)
    box(-52, 58, 64, 14, paint(i, shadow), 1, 7)
    if (r === 2) {
      for (let j = 0; j < 3; j++) {
        const id = i + j * 3
        if (landed(id)) picture(id, -55, -74 + j * 51, 110, 47)
      }
    }
    c.restore()
  }
  for (let i = 0; i < 3; i++) if (s.drag?.i !== i) card(i)
  if (s.drag) card(s.drag.i)
  // Head, address bar, CRT face and antenna.
  c.save()
  c.translate(0, 143)
  c.rotate(0.032 * Math.sin(t * 1.5) + bounce * 0.006)
  stroke([0, -63, 0, -107], ink, 6)
  disc(0, -110, 13, paint(0, paper), 4)
  panel(-162, -79, 324, 145, paint(0, '#c4c4c1'), ink, 12)
  windowBar(-162, -79, 324, paper)
  type('TEMPLATE.EXE', 0, -67, 14, ink, 'JetBrains', 'center')
  box(-144, -46, 288, 99, ink, 3, 19)
  for (let i = 0; i < 11; i++) stroke([-132, -34 + i * 7, 132, -34 + i * 7], '#fafafa14', 2)
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    const col = paint(2, paper)
    if (r === 2 && game.count() > 4) {
      stroke([42, -13, 85, 23], col, 10)
      stroke([42, 23, 85, -13], col, 10)
    } else {
      poly([22, -12, 105, -30, 90, -1, 45, 14], col)
      box(58, -18, 13, 23, ink)
    }
    panel(158, -36, 33, 73, paint(1, metal), ink, 5)
    bolt(174, 1)
    c.restore()
  }
  stroke([-21, 29, -11, 20, 11, 20, 21, 29], paper, 4)
  c.restore()
  c.restore()
  const sx = -269,
    sy = 686
  c.save()
  c.translate(sx, sy)
  c.rotate(0.12)
  poly([-117, 20, 103, 2, 4, 47, -27, 30, -74, 50], paper, 4)
  poly([-117, 20, -23, 19, 103, 2, -30, 31], orange, 3)
  stroke([-73, 50, -23, 19], ink, 3)
  c.restore()
  sprite(c, art[art.length - 1], sx, sy - 39 + Math.sin(t * 3) * 6, 61)
  for (let i = 0; i < hits.length; i++) {
    const age = stamp(i)
    if (age < 0 || age > 1.3 || r === 1) continue
    const u = clamp(age / 0.44),
      a = slot(i % 3),
      tx = a.x,
      ty = r === 0 ? 340 : 309 + Math.floor(i / 3) * 51
    if (u < 1) {
      const x = sx + (tx - sx) * u,
        y = sy + (ty - sy) * u - 540 * u * (1 - u)
      stroke([x - 55, y + 30, x - 8, y + 5], orange, 7)
      c.save()
      c.translate(x, y)
      c.rotate(u * 6.283)
      if (r === 0) box(-27, -27, 54, 54, palette[i], 4, 5)
      else picture(i, -59, -37, 118, 74)
      c.restore()
    } else {
      const f = ease((age - 0.44) / 0.73)
      c.save()
      c.globalAlpha = 1 - f
      c.translate(tx, ty)
      for (let j = 0; j < 14; j++) {
        c.rotate(Math.PI / 7)
        const rad = 22 + f * (77 + 17 * (j % 4))
        box(rad, -6, 25 * (1 - f) + 6, 12, j % 2 === 0 ? ink : palette[i % 3])
      }
      c.restore()
    }
  }
  c.restore()
}
