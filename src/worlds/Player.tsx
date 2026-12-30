import { effect } from '../app/audio'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, Pause, Play, RotateCcw, X } from 'lucide-react'
import { Modal } from '../app/Chrome'
import { useUI } from '../app/store'
import { media } from '../content/profile'
import { motionQuery } from '../story/opening'
import { finishWorld, useProgress, type WorldInfo } from './progress'
import { createTake, type Phase } from './clock'
import type { Art, PlaySpec } from './stage'
import './player.css'

export async function artwork(list: PlaySpec['assets'], second: boolean) {
  const images = list(second).map((name) => {
    const img = new Image()
    img.src = media(name + '.webp')
    return img
  })
  await Promise.all([
    ...images.map((img) => img.decode()),
    document.fonts.load('700 20px Inter'),
    document.fonts.load('600 16px JetBrains'),
  ])
  return images
}
type Props = {
  spec: PlaySpec
  images: Art
  world: WorldInfo
  second: boolean
  flat: boolean
  render: (canvas: HTMLCanvasElement) => {
    draw: (s: import('./clock').State, dt: number) => void
    dispose: () => void
  }
}
export function Player({ spec, images, world, second, render, flat }: Props) {
  const [run, restart] = useState(0)
  const [paused, pause] = useState(false)
  const menu = useUI((s) => s.menu)
  const [status, report] = useState({
    phase: 'ready' as Phase,
    index: 0,
    locked: false,
    guide: false,
    helped: false,
    release: false,
  })
  const { phase, index, locked, guide, helped, release } = status
  const shots = spec.takes[Number(second)]
  const [, cue, action] = shots[index]
  const ref = useRef<HTMLCanvasElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const game = useRef<ReturnType<typeof createTake>>()
  const held = useRef<number>()
  const frozen = useRef(false)
  frozen.current = menu || paused
  const isReel = world.index === 5
  const adjustable = world.index >= 1 && world.index <= 3
  const final = phase === 'won' || phase === 'done'
  const active = phase === 'ready' || phase === 'play'
  useEffect(() => {
    const el = ref.current!
    const g = createTake(spec.mechanic, second)
    game.current = g
    const s = g.s
    let ended = false,
      last = 0,
      raf = 0
    let view: ReturnType<typeof render>
    const motion = matchMedia(motionQuery)
    const fallback = () => {
      if (!ended) {
        ended = true
        cancelAnimationFrame(raf)
        location.replace(
          flat || motion.matches ? world.study : world.arcade + (second ? '/second-take' : ''),
        )
      }
    }
    const keys = new Set<string>()
    let prev = '',
      locks = 0
    const clear = () => {
      g.clear()
      held.current = undefined
      keys.clear()
    }
    const frame = (now: number) => {
      if (ended || document.hidden || frozen.current) return
      const dt = last ? Math.min(1, Math.max(0, (now - last) / 1000)) : 0
      last = now
      try {
        g.step(dt)
        if (s.locks > locks) {
          locks = s.locks
          effect('snap', (s.index - 1) * 0.66)
        }
        const release = isReel && s.held && !s.locked && Math.abs(s.values[s.index] - 0.72) < 0.105
        const code = [s.phase, s.index, s.locked, s.guide, s.helped, release].join()
        if (code !== prev) {
          prev = code
          if (s.phase === 'done') {
            ended = true
            finishWorld(world, 'completed')
            return
          }
          if (s.phase === 'won') {
            effect('piece')
            useProgress.getState().award('completed', world.p)
          }
          report({
            phase: s.phase,
            index: s.index,
            locked: s.locked,
            guide: s.guide,
            helped: s.helped,
            release,
          })
        }
        const f =
          s.phase === 'ready'
            ? 0
            : s.phase === 'play'
              ? (s.index + Math.max(0.05, s.age / s.period)) / 3
              : 1
        progress.current?.style.setProperty('--advance', String(f))
        view.draw(s, dt)
        raf = requestAnimationFrame(frame)
      } catch {
        fallback()
      }
    }
    const sync = () => {
      clear()
      last = 0
      cancelAnimationFrame(raf)
      if (!ended && !document.hidden && !frozen.current) raf = requestAnimationFrame(frame)
    }
    function key(e: KeyboardEvent) {
      if (frozen.current || useUI.getState().menu || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) {
          e.preventDefault()
          pause(true)
        }
        return
      }
      if (e.code === 'Space' && e.target instanceof Element && e.target.closest('a,button')) return
      const forward = ['Space', 'KeyE', 'KeyW', 'ArrowUp'].includes(e.code)
      const axis = ['ArrowLeft', 'KeyA'].includes(e.code)
        ? -1
        : ['ArrowRight', 'KeyD'].includes(e.code)
          ? 1
          : 0
      if (!forward && !axis) return
      e.preventDefault()
      if (e.repeat || keys.has(e.code)) return
      keys.add(e.code)
      if (forward) g.press()
      if (axis) g.steer(axis)
    }
    function up(e: KeyboardEvent) {
      if (!keys.delete(e.code)) return
      if (['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code)) g.steer(0)
      else g.release()
    }
    function away() {
      clear()
      last = 0
    }
    function releasePointer(e: globalThis.PointerEvent) {
      if (e.pointerId === held.current) {
        g.release()
        held.current = undefined
      }
    }
    if (!flat && motion.matches) {
      fallback()
      return
    }
    try {
      view = render(el)
    } catch {
      fallback()
      return
    }
    motion.addEventListener('change', fallback)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', away)
    window.addEventListener('pointerup', releasePointer)
    window.addEventListener('pointercancel', releasePointer)
    document.addEventListener('visibilitychange', sync)
    el.addEventListener('game-sync', sync)
    el.addEventListener('webglcontextlost', fallback)
    sync()
    el.focus({ preventScroll: true })
    return () => {
      ended = true
      cancelAnimationFrame(raf)
      clear()
      motion.removeEventListener('change', fallback)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', away)
      window.removeEventListener('pointerup', releasePointer)
      window.removeEventListener('pointercancel', releasePointer)
      document.removeEventListener('visibilitychange', sync)
      el.removeEventListener('game-sync', sync)
      el.removeEventListener('webglcontextlost', fallback)
      view.dispose()
    }
  }, [run, second, images, spec, world, render, isReel, flat])
  useEffect(() => {
    if (menu && paused) pause(false)
    ref.current?.dispatchEvent(new Event('game-sync'))
    if (!menu && !paused) ref.current?.focus({ preventScroll: true })
  }, [menu, paused])
  const pointer = useRef([0, 0])
  function point(e: PointerEvent<HTMLElement>) {
    const g = game.current
    if (!g || !e.isPrimary) return
    const b = ref.current!.getBoundingClientRect()
    g.s.pointerX = ((e.clientX - b.left) / b.width) * 2 - 1
    g.s.pointerY = 1 - ((e.clientY - b.top) / b.height) * 2
    const scale = Math.min(b.width, b.height)
    if (held.current === e.pointerId)
      g.move((e.clientX - pointer.current[0]) / scale, (pointer.current[1] - e.clientY) / scale)
    pointer.current = [e.clientX, e.clientY]
  }
  function start(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || !e.isPrimary || held.current !== undefined) return
    point(e)
    held.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    game.current?.press()
  }
  const handlers = { onPointerDown: start, onPointerMove: point }
  function tap() {
    const g = game.current
    if (g) {
      g.press()
      g.release()
    }
  }
  const hint = final
    ? world.fragment
    : phase === 'show'
      ? (second ? alternates : outcomes)[world.index]
      : release
        ? 'Release to cut.'
        : locked
          ? shots[index][0] + (helped ? ' · Guided' : ' · Set')
          : cue
  const nudge = (n: number) => {
    const g = game.current
    if (!g) return
    if (g.s.phase === 'ready') g.steer(n)
    g.s.axis = 0
    g.s.drag += n * 0.08
    g.s.moving = true
  }
  return (
    <main
      className={'dive studio studio-' + world.index}
      style={{ '--foam': world.color } as CSSProperties}
      data-ready="true"
      data-stage={phase}
      aria-label={world.p.title + ' interactive world'}
    >
      <canvas key={run} ref={ref} tabIndex={0} aria-label={spec.instructions} {...handlers} />
      <header className="dive-head">
        <div>
          <div className="dive-label">
            {second ? 'Second take' : 'World 0' + (world.index + 1)}
            <span aria-hidden="true"> / </span>
            {world.game}
          </div>
          <h1>{world.p.title}</h1>
        </div>
        <div className="dive-tools">
          <button aria-label="Pause world" onClick={() => pause(true)}>
            <Pause size={19} fill="currentColor" />
          </button>
          <button className="dive-skip" onClick={() => finishWorld(world, 'skipped')}>
            Skip to case
          </button>
        </div>
      </header>
      <div className="dive-hud">
        <div className="dive-readout" aria-live="polite" aria-atomic="true">
          {final && (
            <div className="dive-label">
              <Check size={17} />
              Design fragment
            </div>
          )}
          <h2>{hint}</h2>
        </div>
        {active && (
          <div className="dive-actions">
            {!guide ? (
              <>
                {adjustable && (
                  <button aria-label="Adjust left" className="adjust" onClick={() => nudge(-1)}>
                    <ArrowLeft size={18} />
                  </button>
                )}
                <button
                  className={'dive-drive' + (release ? ' cut' : '')}
                  {...handlers}
                  onClick={(e) => {
                    if (e.detail === 0) tap()
                  }}
                >
                  {release ? 'Release' : action}
                  <kbd>{isReel ? 'Space' : 'E'}</kbd>
                </button>
                {adjustable && (
                  <button aria-label="Adjust right" className="adjust" onClick={() => nudge(1)}>
                    <ArrowRight size={18} />
                  </button>
                )}
                <button
                  onClick={() => {
                    game.current?.guide()
                    ref.current?.focus()
                  }}
                >
                  Guide
                </button>
              </>
            ) : (
              <span className="dive-status">Guided play</span>
            )}
          </div>
        )}
        <div className="dive-track" ref={progress} aria-hidden="true">
          <div>
            <i />
          </div>
          {shots.map(([name], i) => (
            <span className={index === i ? 'current' : ''} key={name}>
              {name}
            </span>
          ))}
        </div>
      </div>
      {paused && !menu && (
        <Modal name="World paused" className="dive-pause" close={() => pause(false)}>
          <div className="dive-pause-title">
            <h2>World paused</h2>
            <button className="icon" aria-label="Close" onClick={() => pause(false)}>
              <X />
            </button>
          </div>
          <p>{spec.instructions} Choose Guide for hands-free play.</p>
          <div className="dive-pause-buttons">
            <button className="pill dark" onClick={() => pause(false)}>
              <Play size={16} />
              Resume
            </button>
            <button
              className="pill"
              onClick={() => {
                pause(false)
                restart((n) => n + 1)
              }}
            >
              <RotateCcw size={16} />
              Restart
            </button>
            <a href={flat ? '#arcade' : '#void'} className="pill">
              The Void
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
const alternates = [
  'Both actions share the same card.',
  'The alert has priority again.',
  'The windmill stands above the grass.',
  'The trail connects all three panels.',
  '',
  'Hold, then cut to the title.',
]
const outcomes = [
  'Review the confirmation sheet.',
  'The alert leads. The chart supports.',
  'Follow the path to the windmill.',
  'One line connects the three frames.',
  '',
  'Cut to the title.',
]
