// Keep only the frozen drawing across the hash change. It never enters storage.
type Frame = { image: HTMLCanvasElement; box: DOMRect }
let last: Frame | undefined
export function carry(canvas: HTMLCanvasElement) {
  const image = document.createElement('canvas')
  image.width = canvas.width
  image.height = canvas.height
  image.getContext('2d')?.drawImage(canvas, 0, 0)
  last = { image, box: canvas.getBoundingClientRect() }
}
export function consume() {
  const frame = last
  last = undefined
  return frame
}
