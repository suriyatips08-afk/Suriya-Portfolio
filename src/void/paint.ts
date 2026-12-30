import * as T from 'three'
import type { Project } from '../content/projects'
import { gates } from './motion'
const ink = '#101016',
  paper = '#f7f7f4',
  orange = '#ff4d1f'
const tau = Math.PI * 2
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function round(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
) {
  g.fillStyle = color
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
function mark(g: CanvasRenderingContext2D, r: number) {
  g.fillStyle = orange
  for (let i = 0; i < 4; i++) {
    g.fillRect(-0.2 * r, -r, 0.4 * r, 2 * r)
    g.rotate(Math.PI / 4)
  }
}
export function groundMap(lite: boolean, read: boolean[] = []) {
  const size = lite ? 1024 : 1536
  return paint(size, size, (g) => {
    g.scale(size / 1536, size / 1536)
    const base = g.createRadialGradient(768, 716, 125, 768, 768, 930)
    base.addColorStop(0, '#ffffff')
    base.addColorStop(0.69, '#f0effa')
    base.addColorStop(1, '#c8c4ee')
    g.fillStyle = base
    g.fillRect(0, 0, 1536, 1536)
    g.translate(768, 768)
    g.strokeStyle = '#bdbbd043'
    g.lineWidth = 2
    for (let i = -15; i <= 15; i++) {
      g.beginPath()
      g.moveTo(i * 50, -768)
      g.lineTo(i * 50, 768)
      g.moveTo(-768, i * 50)
      g.lineTo(768, i * 50)
      g.stroke()
    }
    function arc(r: number, w: number, color: string) {
      g.beginPath()
      g.arc(0, 0, r, 0, tau)
      g.lineWidth = w
      g.strokeStyle = color
      g.stroke()
    }
    arc(751, 15, ink)
    arc(727, 3, ink)
    arc(661, 2, '#57566a')
    arc(378, 3, '#9e9db3')
    arc(315, 4, ink)
    arc(304, 8, paper)
    g.save()
    for (let k = 0; k < 180; k++) {
      g.rotate(tau / 180)
      g.fillStyle = ink
      g.fillRect(-1, 678, 3, k % 5 === 0 ? 34 : 15)
    }
    g.restore()
    g.beginPath()
    g.arc(0, 0, 292, 0, tau)
    g.fillStyle = paper
    g.fill()
    arc(289, 3, ink)
    for (const gate of gates) {
      g.save()
      g.rotate(gate.angle)
      g.fillStyle = ink
      g.fillRect(-41, -736, 82, 75)
      g.fillStyle = paper
      g.font = '600 38px JetBrains,monospace'
      g.textAlign = 'center'
      g.fillText('0' + (gate.id + 1), 0, -684)
      g.beginPath()
      g.moveTo(-46, -550)
      g.lineTo(0, -601)
      g.lineTo(46, -550)
      g.lineWidth = 14
      g.strokeStyle = read[gate.id] ? '#167644' : orange
      g.stroke()
      for (let k = 0; k < 3; k++) {
        g.fillStyle = ink
        g.fillRect(-3, -518 + k * 40, 6, 21)
      }
      g.restore()
    }
    g.save()
    mark(g, 232)
    g.restore()
    for (let i = 0; i < 8; i++) {
      g.rotate(tau / 8)
      g.fillStyle = '#3b3a4d'
      g.fillRect(0, 380, 2, 277)
      for (const x of [-10, 10]) {
        g.beginPath()
        g.arc(x, 641, 3, 0, tau)
        g.fill()
      }
    }
  })
}
export function dockMap() {
  return paint(512, 512, (g) => {
    g.fillStyle = paper
    g.fillRect(0, 0, 512, 512)
    for (const [r, w] of [
      [249, 8],
      [223, 2],
      [163, 2],
    ]) {
      g.beginPath()
      g.arc(256, 256, r, 0, tau)
      g.strokeStyle = ink
      g.lineWidth = w
      g.stroke()
    }
    g.translate(256, 256)
    mark(g, 107)
  })
}
export function gateMap(project: Project, image: HTMLImageElement, index: number, read = false) {
  return paint(896, 660, (g) => {
    const w = 896,
      h = 504
    g.fillStyle = paper
    g.fillRect(0, 0, w, 660)
    g.save()
    g.beginPath()
    g.roundRect(12, 12, w - 24, h - 12, 24)
    g.clip()
    const iw = image.naturalWidth || image.width,
      ih = image.naturalHeight || image.height
    const scale = Math.max(w / iw, h / ih) * (index === 0 ? 1.35 : 1)
    g.drawImage(image, (w - iw * scale) / 2, (h - ih * scale) / 2, iw * scale, ih * scale)
    g.restore()
    round(g, 27, 538, 94, 81, 16, read ? '#145133' : ink)
    g.textAlign = 'center'
    g.fillStyle = paper
    g.font = '600 46px JetBrains, monospace'
    if (read) {
      g.strokeStyle = paper
      g.lineWidth = 10
      g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(50, 579)
      g.lineTo(69, 598)
      g.lineTo(99, 559)
      g.stroke()
    } else g.fillText('0' + (index + 1), 74, 595)
    g.fillStyle = ink
    g.textAlign = 'left'
    g.font = '700 64px Bricolage,sans-serif'
    g.fillText(project.title, 146, 600, 705)
  })
}
export function contactMap() {
  return paint(128, 128, (g) => {
    const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    fill.addColorStop(0, 'rgba(9,7,42,.86)')
    fill.addColorStop(0.5, 'rgba(19,9,46,.31)')
    fill.addColorStop(1, 'rgba(29,16,50,0)')
    g.fillStyle = fill
    g.fillRect(0, 0, 128, 128)
  })
}
export function scrapMap() {
  return paint(416, 280, (g) => {
    g.fillStyle = paper
    g.fillRect(0, 0, 416, 280)
    round(g, 18, 18, 380, 144, 6, '#c3bfd3')
    round(g, 18, 184, 188, 20, 5, ink)
    round(g, 18, 218, 260, 10, 3, '#908da0')
    round(g, 18, 242, 104, 10, 3, '#908da0')
    g.translate(207, 90)
    mark(g, 46)
  })
}
