import { liteDevice } from '../app/quality'
import { effect } from '../app/audio'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { FastForward, Pause, Play, RotateCcw, X } from 'lucide-react'
import { Modal } from '../app/Chrome'
import { useUI } from '../app/store'
import { worlds, useProgress } from '../worlds/progress'
import { media } from '../content/profile'
import { motionQuery } from '../story/opening'
import { newBattle, counts } from './battle'
import { drawMachine, viewport } from './machine'
import { carry } from './lastFrame'
import './boss.css'
const labels = ['Throw colour', 'Align the grid', 'Launch a piece']
const cues = [
  'Throw three colour fragments at the grey cards.',
  'Drag each card into its outline, or tap to snap it into place.',
  'Launch the nine project covers at the template.',
]
const action = ['Throw', 'Snap card', 'Launch']
const progress = (game: ReturnType<typeof newBattle>) => ({
  r: game.s.round,
  n: game.count(),
  guide: game.s.guide,
  started: game.s.started,
})
export default function Boss() {
  const ref = useRef<HTMLCanvasElement>(null),
    game = useRef(newBattle()),
    pointer = useRef<number>()
  const menu = useUI((s) => s.menu)
  const [pause, setPause] = useState(false)
  const [state, show] = useState(() => progress(game.current))
  const [order] = useState(() => {
    const got = useProgress.getState().awards.map((a) => worlds.find((w) => w.p.slug === a.slug)!)
    return [...got, ...worlds.filter((w) => !got.includes(w))]
  })
  const { r, n, started, guide } = state
  const frozen = useRef(false)
  frozen.current = pause || menu
  useEffect(() => {
    if (n > 0) effect(r === 1 ? 'snap' : 'piece', (((n - 1) % 3) - 1) * 0.72)
  }, [r, n])
  const end = () => {
    if (!matchMedia(motionQuery).matches && ref.current) carry(ref.current)
    location.replace('#finale')
  }
  const restart = () => {
    game.current = newBattle()
    show(progress(game.current))
    setPause(false)
  }
  const ready = n < counts[r]
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')
    if (!ctx) {
      location.replace('#top')
      return
    }
    const art = order
      .map((w) => w.p.cover.src)
      .concat(media('fuzz-intro.webp'))
      .map((src) => {
        const img = new Image()
        img.src = src
        return img
      })
    let id = 0,
      last = 0,
      old = '',
      w = 0,
      h = 0
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      const d = Math.min(devicePixelRatio, liteDevice(w) ? 1.25 : 2, 1750 / Math.max(w, h))
      canvas.width = w * d
      canvas.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    const motion = matchMedia(motionQuery)
    const frame = (now: number) => {
      if (document.hidden || frozen.current) return
      const g = game.current
      const dt = last ? (now - last) / 1000 : 0
      last = now
      g.step(dt)
      const view = progress(g),
        code = JSON.stringify(view)
      if (code !== old) {
        old = code
        show(view)
      }
      drawMachine(ctx, w, h, g, art)
      if (g.s.won) {
        end()
        return
      }
      id = requestAnimationFrame(frame)
    }
    const cancel = () => {
      pointer.current = undefined
      game.current.s.drag = null
    }
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.metaKey || frozen.current || e.altKey) return
      if (e.key === 'Escape' || e.code === 'KeyP') {
        e.preventDefault()
        setPause(true)
        return
      }
      if (e.code === 'KeyE' || (e.code === 'Space' && e.target === canvas)) {
        e.preventDefault()
        game.current.hit()
      }
    }
    function sync() {
      last = 0
      cancel()
      cancelAnimationFrame(id)
      if (motion.matches) {
        location.replace('#finale')
        return
      }
      if (!document.hidden && !frozen.current) id = requestAnimationFrame(frame)
    }
    canvas.addEventListener('sync-battle', sync)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)
    window.addEventListener('keydown', key)
    window.addEventListener('blur', cancel)
    sync()
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', cancel)
      motion.removeEventListener('change', sync)
      canvas.removeEventListener('sync-battle', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [order])
  useEffect(() => {
    if (menu) setPause(false)
    ref.current?.dispatchEvent(new Event('sync-battle'))
    if (!menu && !pause) ref.current?.focus({ preventScroll: true })
  }, [pause, menu])
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const b = e.currentTarget.getBoundingClientRect(),
      v = viewport(b.width, b.height)
    return { x: (e.clientX - b.left - v.cx) / v.k, y: (e.clientY - b.top - v.top) / v.k }
  }
  return (
    <main className="battle wrap" data-round={r + 1}>
      <section className="fight-copy">
        <div className="battle-label mono">
          <i /> Final boss
        </div>
        <h1>
          The Generic
          <br /> Template<span>.</span>
        </h1>
        <div className="fight-read" aria-live="polite">
          <h2>
            <span>0{r + 1}</span> {labels[r]}
          </h2>
          <p>{cues[r]}</p>
          {r === 2 && ready && <strong>{order[n].p.title}</strong>}
        </div>
      </section>
      <div className="fight-scene">
        <canvas
          ref={ref}
          tabIndex={0}
          aria-label={cues[r] + ' Use E or Space to play. P pauses.'}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            pointer.current = e.pointerId
            game.current.start(point(e))
          }}
          onPointerMove={(e) => {
            if (pointer.current === e.pointerId) game.current.move(point(e))
          }}
          onPointerCancel={() => {
            pointer.current = undefined
            game.current.s.drag = null
          }}
          onPointerUp={(e) => {
            if (pointer.current === e.pointerId) {
              game.current.drop()
              pointer.current = undefined
            }
          }}
        />
      </div>
      <div className="fight-controls">
        <div className="hit-track" aria-label={n + ' of ' + counts[r] + ' placed'} role="status">
          {Array.from({ length: counts[r] }, (_, i) => (
            <i key={i} className={i < n ? 'struck' : ''} />
          ))}
          <b className="mono">
            {n} / {counts[r]}
          </b>
        </div>
        <div className="fight-actions">
          <button className="pill dark" onClick={() => game.current.hit()} disabled={!ready}>
            {ready ? action[r] : 'Set'}
            <kbd>E</kbd>
          </button>
          {guide ? (
            <span className="mono">Guided</span>
          ) : (
            <button className="pill" onClick={() => game.current.guide()}>
              Guide
            </button>
          )}
          <button className="icon" aria-label="Pause boss" onClick={() => setPause(true)}>
            <Pause size={21} />
          </button>
        </div>
        <div className="fight-end">
          <button className="text-button" onClick={end}>
            Skip boss <FastForward size={17} />
          </button>
          {!started && <span className="mono">≈ 45s</span>}
        </div>
      </div>
      {pause && !menu && (
        <Modal name="Boss paused" close={() => setPause(false)} className="dive-pause">
          <div className="dive-pause-title">
            <h2>Boss paused</h2>
            <button className="icon" aria-label="Close" onClick={() => setPause(false)}>
              <X />
            </button>
          </div>
          <p>
            Use E or Space to play each move. You can also tap the giant or drag the cards. Fuzz
            finishes any missed moves.
          </p>
          <div className="dive-pause-buttons">
            <button className="pill dark" onClick={() => setPause(false)}>
              <Play size={17} />
              Resume
            </button>
            <button className="pill" onClick={restart}>
              <RotateCcw size={17} />
              Restart
            </button>
            <a className="pill" href="#inside">
              Inside my head
            </a>
            <a className="pill" href="#top">
              Skip the chaos
            </a>
          </div>
        </Modal>
      )}
    </main>
  )
}
