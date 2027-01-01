import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, FastForward, Gamepad2 } from 'lucide-react'
import { media } from '../content/profile'
import { useUI } from '../app/store'
import { effect } from '../app/audio'
import { worlds, useProgress } from '../worlds/progress'
import './arcade.css'

// The game is always reachable, including with graphics acceleration disabled.
// Native links also provide direct touch, keyboard and screen reader controls.
export default function Arcade() {
  const awards = useProgress((s) => s.awards)
  const [near, select] = useState(-1)
  const board = useRef<HTMLDivElement>(null)
  const player = useRef<HTMLDivElement>(null)
  const first = worlds.find((w) => !awards.some((a) => a.slug === w.p.slug))
  const target = worlds[near] ?? first
  const start = target?.arcade ?? '#inside'
  useEffect(() => {
    const field = board.current!,
      ball = player.current!
    const entries = Array.from(field.querySelectorAll<HTMLAnchorElement>('.arc-gate'))
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let homeX = 0.5,
      x = homeX,
      y = 0.5,
      vx = 0,
      vy = 0,
      air = 0,
      frame = 0,
      last = 0,
      closest = -1
    let width = 1,
      height = 1
    const keys = new Set<string>()
    const points: { x: number; y: number; rx: number; ry: number }[] = []
    function position() {
      ball.style.left = x * 100 + '%'
      ball.style.top = y * 100 + '%'
      ball.style.setProperty('--hop', String(air > 0 ? 4 * air * (1 - air) : 0))
      let next = -1,
        d = 1.1
      points.forEach((point, i) => {
        const dist = Math.max(Math.abs(point.x - x) / point.rx, Math.abs(point.y - y) / point.ry)
        if (dist < d) {
          next = i
          d = dist
        }
      })
      if (next !== closest) {
        closest = next
        select(next)
        if (next >= 0) effect('snap', x * 2 - 1)
      }
    }
    const look = (e: PointerEvent) => {
      if (motion.matches || useUI.getState().menu || document.hidden) return
      const b = ball.getBoundingClientRect()
      const dx = e.clientX - b.left - b.width / 2,
        dy = e.clientY - b.top - b.height / 2
      const length = Math.max(54, Math.hypot(dx, dy))
      ball.style.setProperty('--x', (36 * dx) / length + '%')
      ball.style.setProperty('--y', (36 * dy) / length + '%')
    }
    const measure = () => {
      const b = field.getBoundingClientRect()
      width = Math.max(1, b.width)
      height = Math.max(1, b.height)
      entries.forEach((node, i) => {
        const r = node.getBoundingClientRect()
        points[i] = {
          x: (r.left + r.width / 2 - b.left) / width,
          y: (r.top + r.height / 2 - b.top) / height,
          rx: r.width / (2 * width),
          ry: r.height / (2 * height),
        }
      })
      // Keep a resting Fuzz between the first two columns across rotations.
      const middle = (points[0].x + points[1].x) / 2
      if (x === homeX && y === 0.5) x = middle
      homeX = middle
      position()
    }
    function stop() {
      keys.clear()
      cancelAnimationFrame(frame)
      frame = 0
      last = 0
      vx = vy = air = 0
      position()
    }
    const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
    function step(ms: number) {
      frame = 0
      if (document.hidden || useUI.getState().menu) return
      const dt = last ? Math.min((ms - last) / 1000, 0.05) : 1 / 60
      last = ms
      const dir = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
      const dx = dir('ArrowRight', 'KeyD') - dir('ArrowLeft', 'KeyA'),
        dy = dir('ArrowDown', 'KeyS') - dir('ArrowUp', 'KeyW')
      const speed =
        clamp(Math.min(width, height) * 0.93, 275, 720) / Math.max(1, Math.hypot(dx, dy))
      const t = motion.matches ? 1 : 1 - Math.exp(-dt * 19)
      vx += (dx * speed - vx) * t
      vy += (dy * speed - vy) * t
      x = clamp(x + (vx * dt) / width, 0.045, 0.955)
      y = clamp(y + (vy * dt) / height, 0.07, 0.93)
      if (air > 0) {
        air = Math.max(0, air - dt * 1.85)
        if (!air) effect('land', 2 * x - 1)
      }
      position()
      if (keys.size || Math.hypot(vx, vy) > 1 || air) frame = requestAnimationFrame(step)
      else last = 0
    }
    const move = ['ArrowRight', 'KeyD', 'ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW', 'ArrowDown', 'KeyS']
    function down(e: KeyboardEvent) {
      if (useUI.getState().menu || e.ctrlKey || e.metaKey || e.altKey || document.hidden) return
      if (e.code === 'KeyE' || (e.key === 'Enter' && e.target === field)) {
        e.preventDefault()
        if (!e.repeat) {
          const link =
            e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.arc-gate') : null
          const target =
            link ?? field.closest('main')?.querySelector<HTMLAnchorElement>('.arc-open')
          target?.click()
        }
        return
      }
      if (e.code === 'KeyR') {
        stop()
        x = homeX
        y = 0.5
        position()
        return
      }
      if (e.code === 'Escape') {
        e.preventDefault()
        location.hash = 'top'
        return
      }
      if (e.code === 'Space' && e.target === field) {
        e.preventDefault()
        if (e.repeat || air) return
        air = 1
        effect('jump', x * 2 - 1)
      } else if (move.includes(e.code)) {
        e.preventDefault()
        field.focus({ preventScroll: true })
        keys.add(e.code)
      } else return
      if (!frame) frame = requestAnimationFrame(step)
    }
    const up = (e: KeyboardEvent) => keys.delete(e.code)
    const observer = new ResizeObserver(measure)
    observer.observe(field)
    measure()
    field.focus({ preventScroll: true })
    const off = useUI.subscribe((s, prev) => {
      if (s.menu !== prev.menu) stop()
    })
    window.addEventListener('pointermove', look, { passive: true })
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      off()
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', look)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [])
  return (
    <main className="arcade" aria-label="The Void, 2D game">
      <div className="arc-heading">
        <h1>
          The Void<span>.</span>
        </h1>
        <div className="arc-count">
          <span aria-hidden="true">
            {worlds.map((w) => (
              <i key={w.index} className={awards.some((a) => a.slug === w.p.slug) ? 'won' : ''} />
            ))}
          </span>
          {awards.length}/{worlds.length} fragments
        </div>
        <a href="#top">
          Portfolio <FastForward size={17} />
        </a>
      </div>
      <div
        className="arc-field"
        ref={board}
        tabIndex={0}
        role="group"
        aria-label="Choose a world or move Fuzz with WASD or the arrow keys. Space jumps. E enters. R resets Fuzz."
      >
        <div className="arc-orbits" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="arc-name" aria-hidden="true">
          SURIYA
        </div>
        {worlds.map((w) => {
          const won = awards.some((a) => a.slug === w.p.slug)
          return (
            <a
              key={w.p.slug}
              href={w.arcade}
              className={'arc-gate' + (near === w.index ? ' selected' : '')}
              aria-label={'Play ' + w.p.title + (won ? ', fragment collected' : '')}
              onClick={() => effect('enter')}
            >
              <img draggable={false} src={w.p.cover.src} alt="" />
              <span className="arc-number">{won ? <Check size={16} /> : '0' + (w.index + 1)}</span>
              <span className="arc-caption">
                {w.p.title}
                <ArrowUpRight size={18} />
              </span>
            </a>
          )
        })}
        <div className="arc-player" ref={player} aria-hidden="true">
          <span className="arc-body">
            <img draggable={false} src={media('fuzz-intro.webp')} alt="" />
            <span className="eyes">
              <i />
              <i />
            </span>
          </span>
        </div>
      </div>
      <div className="arc-controls">
        <p>
          <Gamepad2 size={22} />
          <span>
            Choose a cover<span className="arc-key"> or move with WASD</span>.
          </span>
        </p>
        <a
          className="pill accent arc-open"
          href={start}
          onClick={() => effect('enter')}
          aria-live="polite"
        >
          <kbd>E</kbd>
          {target ? 'Play ' + target.p.title : 'Inside my head'}
          <ArrowUpRight size={18} />
        </a>
        <a className="arc-next" href={target ? '#inside' : '#work'}>
          {target ? 'Inside my head' : 'View work'} <ArrowUpRight size={17} />
        </a>
      </div>
    </main>
  )
}
