import { liteDevice } from '../../app/quality'
import * as T from 'three'
import type { Dive } from './dive'
import { buildReef } from './reef'

export function renderDive(canvas: HTMLCanvasElement) {
  const lite = liteDevice(canvas.clientWidth)
  const context = canvas.getContext('webgl2', {
    alpha: false,
    stencil: false,
    antialias: !lite,
    powerPreference: 'high-performance',
  })
  if (!context) throw new Error('WebGL 2 unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(64, 1, 0.06, 100)
  const reef = buildReef(scene, camera, lite)
  let ratio = lite ? 1.22 : 1.45,
    frames = 0,
    seconds = 0,
    ended = false
  function resize() {
    const w = Math.max(1, canvas.clientWidth)
    const h = Math.max(1, canvas.clientHeight)
    reef.resize(w, h)
    renderer.setPixelRatio(Math.min(devicePixelRatio, ratio, (lite ? 1110 : 1880) / Math.max(w, h)))
    renderer.setSize(w, h, false)
  }
  const observer = new ResizeObserver(resize)
  resize()
  observer.observe(canvas)
  return {
    draw(s: Dive, dt: number) {
      if (ended) return
      seconds += dt
      frames++
      if (seconds > 2.25) {
        if (frames / seconds < (lite ? 33 : 48) && ratio > 0.72) {
          ratio = Math.max(0.72, ratio - 0.26)
          resize()
        }
        seconds = frames = 0
      }
      reef.draw(s)
      renderer.render(scene, camera)
    },
    dispose() {
      ended = true
      observer.disconnect()
      reef.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
