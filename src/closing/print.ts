import { profile } from '../content/profile'
import { worlds, type Award } from '../worlds/progress'
import { imageFit, sprite, type Art } from './machine'
export function routePrint(awards: Award[], visited: string[]) {
  const path = Array.from(new Set([...visited, ...awards.map((a) => a.slug)])).filter((s) =>
    worlds.some((w) => w.p.slug === s),
  )
  const order = Array.from(new Set([...path, ...worlds.map((w) => w.p.slug)]))
  return order.map((slug) => ({
    w: worlds.find((w) => w.p.slug === slug)!,
    read: visited.includes(slug),
    award: awards.find((a) => a.slug === slug),
  }))
}
const paper = '#f7f7f4',
  ink = '#0e0e10',
  accent = '#ff4d1f'
// Poster coordinates are physical pixels. Neither the screen size nor device
// pixel density changes the print dimensions.
export function paintPoster(
  c: CanvasRenderingContext2D,
  rows: ReturnType<typeof routePrint>,
  images: Art,
) {
  const fill = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const type = (
    s: string,
    x: number,
    y: number,
    size: number,
    face = 'JetBrains',
    color = ink,
    align: CanvasTextAlign = 'left',
    max = 1650,
  ) => {
    c.fillStyle = color
    c.font = (face === 'Bricolage' ? 800 : 600) + ' ' + size + 'px ' + face + ',sans-serif'
    c.textAlign = align
    c.textBaseline = 'alphabetic'
    c.fillText(s, x, y, max)
  }
  const line = (x: number, y: number, a: number, b: number, color = ink, d = 3) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.lineWidth = d
    c.strokeStyle = color
    c.stroke()
  }
  c.save()
  const total = rows.filter((a) => a.award).length
  const code =
    rows
      .filter((r) => r.read || r.award)
      .map(({ w }) => w.index + 1)
      .join('') || 'INDEX'
  fill(0, 0, 1800, 2400, paper)
  for (const x of [58, 1742])
    for (const y of [58, 2342]) {
      line(x - 22, y, x + 22, y)
      line(x, y - 22, x, y + 22)
    }
  type('THE PORTFOLIO THAT BROKE', 106, 127, 36)
  type('ROUTE   /   ' + code, 1694, 127, 36, 'JetBrains', ink, 'right')
  line(106, 161, 1694, 161)
  type('SURIYA', 77, 531, 467, 'Bricolage', ink, 'left', 1630)
  fill(103, 579, 1593, 117, accent)
  type(profile.role, 137, 660, 70, 'Bricolage')
  type('0' + total + ' / 09   FRAGMENTS', 1659, 654, 37, 'JetBrains', ink, 'right')
  const points = rows.map(({ w }, i) => [720 + w.index * 155, 806 + i * 134])
  for (const [i, { w, read, award }] of rows.entries()) {
    const y = 734 + 134 * i
    line(105, y, 1695, y)
    type('0' + (i + 1), 110, y + 52, 37)
    type(w.p.title, 197, y + 54, 49, 'Bricolage', ink, 'left', 596)
    type(
      award ? award.fragment.toUpperCase() : read ? 'CASE STUDY' : w.p.type.toUpperCase(),
      198,
      y + 103,
      28,
    )
    const x = points[i][0]
    c.save()
    c.beginPath()
    c.moveTo(950, y + 16)
    c.lineTo(1695, y + 16)
    c.lineTo(1695, y + 119)
    c.lineTo(895, y + 119)
    c.closePath()
    c.clip()
    fill(890, y, 810, 134, ink)
    imageFit(c, images[w.index], 890, y + 14, 809, 107)
    if (!award) {
      fill(890, y, 810, 134, read ? '#10101330' : '#1010139a')
    }
    c.restore()
    const dot = 877 - (x - 720) * 0.07
    if (i < rows.length - 1)
      line(dot, y + 72, 877 - (points[i + 1][0] - 720) * 0.07, y + 206, accent, 6)
    c.save()
    c.translate(dot, y + 72)
    c.rotate(Math.PI * (0.14 + w.index * 0.092))
    fill(-20, -20, 40, 40, award ? accent : ink)
    if (!award || award.route === 'skipped') fill(-12, -12, 24, 24, paper)
    c.restore()
  }
  line(105, 1940, 1695, 1940)
  type(profile.name, 102, 2075, 102, 'Bricolage', ink, 'left', 1100)
  type('PORTFOLIO   /   ' + (total === rows.length ? 'RESTORED' : 'SELECTED WORK'), 107, 2156, 36)
  type(
    'suriyatips08-afk.github.io/Suriya-Portfolio/',
    107,
    2260,
    37,
    'JetBrains',
    ink,
    'left',
    1190,
  )
  sprite(c, images[images.length - 1], 1508, 2136, 184)
  c.restore()
}
