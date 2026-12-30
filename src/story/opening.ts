import { liteDevice } from '../app/quality'
import { useUI } from '../app/store'
import { capture, settle } from './sheet'
import { performanceTrack, WAIT, BREAK, DROP, END } from './perform'
import { createFoley } from './sound'
import type { Fall } from './shatter'

const memory = 'suriya:opening-seen:v1'
export const motionQuery = '(prefers-reduced-motion: reduce)'
let available: boolean | undefined
function openGL(canvas: HTMLCanvasElement, lite: boolean) {
  try {
    const context = canvas.getContext('webgl2', {
      alpha: false,
      stencil: false,
      antialias: !lite,
      powerPreference: 'high-performance',
    })
    if (context && !context.isContextLost()) return context
  } catch {
    /* Some privacy settings disable context creation. */
  }
}
let firstCanvas: HTMLCanvasElement | undefined
export function canEnter() {
  if (window.matchMedia(motionQuery).matches || !window.WebGL2RenderingContext) return false
  if (available === undefined) {
    const canvas = document.createElement('canvas')
    const gl = openGL(canvas, liteDevice(window.innerWidth))
    available = !!gl
    if (gl) {
      firstCanvas = canvas
      // When only checking whether to show the replay link, keep no idle context.
      queueMicrotask(() => {
        if (firstCanvas === canvas) {
          gl.getExtension('WEBGL_lose_context')?.loseContext()
          firstCanvas = undefined
        }
      })
    }
  }
  return available
}
export function requested() {
  if (location.hash) return location.hash === '#intro' && canEnter()
  try {
    if (localStorage.getItem(memory) === 'yes') return false
  } catch {
    /* Treat as a first visit. */
  }
  return canEnter()
}
export function remember() {
  try {
    localStorage.setItem(memory, 'yes')
  } catch {
    /* Storage is optional. */
  }
}
export function startOpening(
  root: HTMLElement,
  preloadHub: () => void,
  finish: () => void,
  arrive: () => void,
) {
  const stage = root.querySelector<HTMLElement>('.surface-dom')!
  const host = root.querySelector<HTMLElement>('.world')!
  const progress = root.querySelector<HTMLElement>('.track i')!
  const motion = matchMedia(motionQuery)
  const foley = createFoley()
  let cancelled = false,
    paused = false,
    holding = false,
    started = false,
    done = false
  let prepared = false,
    last = 0,
    playhead = -WAIT,
    raf = 0,
    stall = 0,
    version = 0
  let track: ReturnType<typeof performanceTrack> | undefined
  let fall: Fall | undefined
  let width = 0,
    height = 0,
    release: (() => void) | undefined
  let renderer: ReturnType<(typeof import('./shatter'))['mount']> | undefined
  let shake = useUI.getState().shake
  // Load WebGL code only once Fuzz enters. A quick project visit never pays for it.
  let requestEngine: (() => void) | undefined
  const engine = new Promise<typeof import('./shatter')>((resolve) => {
    requestEngine = () => {
      requestEngine = undefined
      resolve(import('./shatter'))
    }
  })
  const end = () => {
    if (cancelled || done) return
    done = true
    finish()
  }
  // A renderer timeout is distinct from a visitor choosing to leave.
  const graphicsFailure = () => {
    if (cancelled || done) return
    if (motion.matches) {
      end()
      return
    }
    done = true
    remember()
    location.replace('#arcade')
  }
  const frozen = () => paused || document.hidden || useUI.getState().menu
  const visibility = () => {
    last = 0
    if (frozen()) {
      foley.stop()
      cancelAnimationFrame(raf)
    } else if (!cancelled && !done) {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(tick)
    }
  }
  function nextCanvas() {
    const canvas = firstCanvas ?? document.createElement('canvas')
    firstCanvas = undefined
    const lite = liteDevice(stage.clientWidth)
    const context = openGL(canvas, lite)
    if (!context) {
      available = false
      return
    }
    canvas.className = 'space'
    host.replaceChildren(canvas)
    canvas.addEventListener('webglcontextlost', graphicsFailure)
    release = () => {
      canvas.removeEventListener('webglcontextlost', graphicsFailure)
      if (renderer) renderer()
      else context.getExtension('WEBGL_lose_context')?.loseContext()
      renderer = undefined
      canvas.remove()
    }
    return { canvas, lite }
  }
  function prepare() {
    if (cancelled || done) return
    if (playhead >= BREAK) {
      graphicsFailure()
      return
    }
    const id = ++version
    width = stage.clientWidth
    height = stage.clientHeight
    fall = undefined
    track = undefined
    release?.()
    const screen = nextCanvas()
    if (!screen) {
      graphicsFailure()
      return
    }
    const { canvas, lite } = screen
    const valid = () => id === version && !cancelled && !done
    const snapshot = settle(root).then(() => {
      if (!valid()) return
      const sheet = capture(stage, lite)
      track = performanceTrack(root, sheet, foley.play)
      return sheet
    })
    Promise.all([snapshot, engine])
      .then(([sheet, module]) => {
        if (!sheet || !valid()) return
        renderer = module.mount(canvas, {
          sheet,
          ready: (handle) => {
            if (valid()) fall = handle
          },
          fail: () => {
            if (valid()) graphicsFailure()
          },
        })
      })
      .catch(() => {
        if (valid()) graphicsFailure()
      })
  }
  function tick(now: number) {
    if (cancelled || done || frozen()) return
    try {
      const dt = last ? Math.min(0.5, (now - last) / 1000) : 0
      last = now
      if (playhead >= 0) requestEngine?.()
      if ((!track && playhead >= 0) || (!fall && playhead >= BREAK - 0.01)) {
        stall += dt
        if (stall >= 3.5) {
          graphicsFailure()
          return
        }
      } else {
        let next = playhead + dt
        if (next >= BREAK && !holding) {
          if (!fall) next = BREAK - 0.005
          else {
            next = BREAK
            holding = true
          }
        }
        if (playhead < DROP && next >= DROP) next = DROP
        playhead = Math.min(next, END)
        if (playhead >= 0 && track) {
          if (!started) {
            started = true
            root.dataset.playing = 'true'
          }
          track.draw(playhead, fall, shake)
        }
        if (!prepared && playhead > DROP + 0.32) {
          prepared = true
          preloadHub()
        }
        const u = ((playhead >= BREAK && playhead < DROP ? BREAK : playhead) + WAIT) / (WAIT + END)
        progress.style.transform = 'scaleX(' + u * u * (3 - 2 * u) + ')'
        if (playhead >= END) {
          done = true
          arrive()
          return
        }
      }
      raf = requestAnimationFrame(tick)
    } catch {
      graphicsFailure()
    }
  }
  function first(e: Event) {
    if (e.target instanceof Element && e.target.closest('a,button,input,dialog,.strip')) return
    if (playhead < 0 && !frozen()) playhead = 0
  }
  const key = (e: KeyboardEvent) => {
    if (useUI.getState().menu || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') {
      e.preventDefault()
      end()
    } else if (!['Tab', 'Shift', 'Control', 'Meta', 'Alt'].includes(e.key)) first(e)
  }
  function move(e: PointerEvent) {
    track?.pointer(e)
    if (e.movementX || e.movementY) first(e)
  }
  const resize = new ResizeObserver(() => {
    if (stage.clientWidth !== width || stage.clientHeight !== height) prepare()
  })
  const watch = useUI.subscribe((s, prev) => {
    if (s.menu !== prev.menu) visibility()
  })
  document.addEventListener('visibilitychange', visibility)
  document.addEventListener('keydown', key)
  root.addEventListener('pointerdown', first)
  root.addEventListener('pointermove', move)
  root.addEventListener('wheel', first, { passive: true })
  motion.addEventListener('change', end)
  try {
    prepare()
    resize.observe(stage)
    visibility()
  } catch {
    graphicsFailure()
  }
  return {
    setPaused(flag: boolean) {
      paused = flag
      visibility()
    },
    setShake(flag: boolean) {
      shake = flag
    },
    destroy() {
      cancelled = true
      cancelAnimationFrame(raf)
      watch()
      resize.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('keydown', key)
      root.removeEventListener('pointerdown', first)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('wheel', first)
      motion.removeEventListener('change', end)
      foley.dispose()
      release?.()
    },
  }
}
