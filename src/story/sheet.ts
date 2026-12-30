import { fracture, type Box, type Cut } from './geometry'
export interface Sheet extends Cut {
  bitmap: HTMLCanvasElement
  ratio: number
  lite: boolean
}
export function boxOf(el: Element, origin: DOMRect): Box {
  const box = el.getBoundingClientRect()
  return { x: box.x - origin.x, y: box.y - origin.y, w: box.width, h: box.height }
}
export async function settle(node: HTMLElement) {
  await Promise.all([
    document.fonts.ready,
    ...Array.from(node.querySelectorAll('img'), (img) => img.decode()),
  ])
}

// Capture the known, small set of paper primitives in paint order. The live
// DOM remains the source of layout, including every glyph and object-fit crop.
export function capture(node: HTMLElement, lite: boolean): Sheet {
  const rect = node.getBoundingClientRect()
  const { width, height } = rect
  const ratio = Math.min(devicePixelRatio || 1, lite ? 1.2 : 1.8, 2560 / Math.max(width, height))
  const bitmap = document.createElement('canvas')
  bitmap.width = Math.round(width * ratio)
  bitmap.height = Math.round(height * ratio)
  const ctx = bitmap.getContext('2d', { alpha: false })!
  ctx.scale(bitmap.width / width, bitmap.height / height)
  ctx.fillStyle = getComputedStyle(node).backgroundColor
  ctx.fillRect(0, 0, width, height)
  const boxes: Box[] = []
  for (const el of node.querySelectorAll<HTMLElement>('[data-ink]')) {
    const style = getComputedStyle(el)
    const b = boxOf(el, rect)
    if (!b.w || !b.h) continue
    const { x, y, w, h } = b
    ctx.save()
    if (el.dataset.ink === 'text') {
      ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
      ctx.textBaseline = 'alphabetic'
      ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
      ctx.fillStyle = style.color
      const text = el.textContent || ''
      const m = ctx.measureText(text)
      const baseline =
        y +
        (h +
          (m.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.95) -
          (m.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.25)) /
          2
      // Text runs are kept on one line. Scale the advance to the DOM line box
      // on canvas implementations without variable-font tracking support.
      ctx.translate(x, baseline)
      ctx.scale(w / Math.max(1, m.width), 1)
      ctx.fillText(text, 0, 0)
    } else {
      const radius = parseFloat(style.borderTopLeftRadius) || 0
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, radius)
      if (el instanceof HTMLImageElement) {
        ctx.clip()
        const scale = Math.max(w / el.naturalWidth, h / el.naturalHeight)
        const iw = el.naturalWidth * scale,
          ih = el.naturalHeight * scale
        ctx.drawImage(el, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih)
      } else {
        ctx.fillStyle = style.backgroundColor
        ctx.fill()
        const border = parseFloat(style.borderTopWidth)
        if (border) {
          ctx.clip()
          ctx.lineWidth = 2 * border
          ctx.strokeStyle = style.borderTopColor
          ctx.stroke()
        }
      }
    }
    ctx.restore()
    boxes.push(b)
  }
  const dot = boxOf(node.querySelector('.loose')!, rect)
  const impact = { x: dot.x + dot.w / 2, y: dot.y + dot.h / 2 }
  return { ...fracture(width, height, impact, boxes, lite), bitmap, ratio, lite }
}

export function crack(canvas: HTMLCanvasElement, cut: Sheet) {
  canvas.width = cut.bitmap.width
  canvas.height = cut.bitmap.height
  const g = canvas.getContext('2d')!
  g.scale(canvas.width / cut.width, canvas.height / cut.height)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  return (progress: number) => {
    g.clearRect(0, 0, cut.width, cut.height)
    g.beginPath()
    for (const { a, b, start, end } of cut.edges) {
      if (progress < start) continue
      const t = Math.min(1, (progress - start) / (end - start))
      g.moveTo(a.x, a.y)
      g.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
    }
    g.lineWidth = 4
    g.strokeStyle = 'rgba(59,43,255,.14)'
    g.stroke()
    g.lineWidth = 1.65
    g.strokeStyle = '#15132e'
    g.stroke()
    g.save()
    g.translate(-1, 1)
    g.lineWidth = 0.7
    g.strokeStyle = '#f7f7f4'
    g.stroke()
    g.restore()
    const { x, y } = cut.impact
    g.fillStyle = '#3b2bff'
    g.fillRect(x - 5, y - 5, 10, 10)
  }
}
