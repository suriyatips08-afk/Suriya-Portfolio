import { effect } from '../../app/audio'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Aperture, Check, Pause, Play, RotateCcw, X, Waves, CircleDot } from 'lucide-react'
import { Modal } from '../../app/Chrome'
import { useUI } from '../../app/store'
import { motionQuery } from '../../story/opening'
import { useProgress, waterCase, water } from '../progress'
import { createDive, type Stage } from './dive'
import { steering } from './input'
import './water.css'
import type { renderDive } from './render'
export interface DiveProps {
  flat: boolean
  second: boolean
  render: typeof renderDive
}
const note: Record<Stage, string> = {
  ready: 'Guide the camera through the arch.',
  swim: 'Steer between the rocks.',
  release: 'Release now. Coast over the blue cups.',
  coast: 'Let the camera drift to a stop.',
  tilt: 'Look up above the cups.',
  reveal: 'Follow the debris to the surface.',
  fragment: 'Contrast',
  finished: 'Contrast',
}
function finish(route: 'completed' | 'skipped') {
  useProgress.getState().award(route, water)
  location.replace(waterCase)
}

export function DiveScreen({ second, render, flat }: DiveProps) {
  const [serial, reset] = useState(0)
  const [paused, pause] = useState(false)
  const [ready, setReady] = useState(false)
  const [stage, update] = useState<Stage>(second ? 'swim' : 'ready')
  const menu = useUI((s) => s.menu)
  const [auto, guide] = useState(false)
  const [canLift, allowLift] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const session = useRef<ReturnType<typeof steering>>()
  const frozen = useRef(false)
  frozen.current = paused || menu
  const reward = stage === 'fragment' || stage === 'finished'
  const tilt =
    stage === 'tilt' ||
    (second && canLift && (stage === 'coast' || stage === 'swim' || stage === 'release'))
  const actionable =
    tilt || (!second && (stage === 'swim' || stage === 'ready' || stage === 'release'))
  useEffect(() => {
    const el = canvas.current!
    const game = createDive(second),
      s = game.s
    const controls = steering(s)
    session.current = controls
    let displayed = s.stage
    let last = 0,
      raf = 0,
      ended = false,
      liftEnabled = false
    let view: ReturnType<typeof render> | undefined
    const motion = matchMedia(motionQuery)
    const fallback = () => {
      if (!ended) {
        ended = true
        cancelAnimationFrame(raf)
        location.replace(
          flat || motion.matches
            ? waterCase
            : '#arcade/' + water.slug + (second ? '/second-take' : ''),
        )
      }
    }
    function frame(now: number) {
      if (ended) return
      if (document.hidden || frozen.current) {
        last = 0
        controls.clear()
        return
      }
      const dt = last ? Math.max(0, Math.min(1, (now - last) / 1000)) : 0
      last = now
      const before = s.stage
      try {
        if (dt > 0) {
          const input = controls.read()
          game.step(dt, input)
          // A visitor who already let go should see the coast confirmation immediately.
          const prompt = s.stage === 'release' && !input.thrust ? 'coast' : s.stage
          if (prompt !== displayed) {
            displayed = prompt
            update(prompt)
          }
        }
        if (s.stage !== before) {
          if (s.stage === 'fragment') effect('piece')
          else if (s.stage === 'coast' || s.stage === 'swim' || s.stage === 'reveal')
            effect('bubble', s.stage === 'swim' ? -0.55 : 0.55)
          if (s.stage === 'fragment') useProgress.getState().award('completed', water)
          if (s.stage === 'finished') {
            ended = true
            finish('completed')
            return
          }
        }
        if (second && s.distance >= 14 && !liftEnabled) {
          liftEnabled = true
          allowLift(true)
        }
        const fraction =
          s.stage === 'fragment'
            ? 1
            : s.stage === 'reveal'
              ? 0.76 + 0.24 * s.tilt
              : s.stage === 'tilt'
                ? 0.76
                : Math.min(0.74, (0.74 * s.distance) / 20)
        line.current?.style.setProperty('--advance', String(fraction))
        view?.draw(s, dt)
        raf = requestAnimationFrame(frame)
      } catch {
        fallback()
      }
    }
    const sync = () => {
      controls.clear()
      last = 0
      cancelAnimationFrame(raf)
      if (!ended && !frozen.current && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || useUI.getState().menu || frozen.current) return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) {
          e.preventDefault()
          pause(true)
        }
        return
      }
      if (e.code === 'Space' && e.target instanceof Element && e.target.closest('button,a')) return
      if (controls.down(e.code)) e.preventDefault()
    }
    const up = (e: KeyboardEvent) => controls.up(e.code)
    try {
      if (!flat && motion.matches) {
        fallback()
        return
      }
      view = render(el)
      view.draw(s, 0)
      setReady(true)
      el.focus({ preventScroll: true })
    } catch {
      view?.dispose()
      fallback()
      return
    }
    el.addEventListener('webglcontextlost', fallback)
    motion.addEventListener('change', fallback)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', controls.clear)
    document.addEventListener('visibilitychange', sync)
    el.addEventListener('dive-sync', sync)
    sync()
    return () => {
      ended = true
      cancelAnimationFrame(raf)
      el.removeEventListener('webglcontextlost', fallback)
      motion.removeEventListener('change', fallback)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', controls.clear)
      document.removeEventListener('visibilitychange', sync)
      el.removeEventListener('dive-sync', sync)
      controls.clear()
      view?.dispose()
    }
  }, [serial, second, render, flat])
  useEffect(() => {
    const el = canvas.current!
    el.dispatchEvent(new Event('dive-sync'))
    if (menu && paused) pause(false)
    if (!menu && !paused) el.focus({ preventScroll: true })
  }, [paused, menu])
  function restart() {
    pause(false)
    guide(false)
    allowLift(false)
    update(second ? 'swim' : 'ready')
    reset((n) => n + 1)
  }
  function start(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || !session.current?.press(e.pointerId, e.clientY)) return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (tilt) session.current?.boost()
  }
  function move(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary) return
    const el = canvas.current!
    const frame = el.getBoundingClientRect()
    session.current?.aim(((e.clientX - frame.left) / frame.width) * 2 - 1)
    session.current?.move(e.pointerId, e.clientY)
  }
  function release(e: PointerEvent<HTMLElement>) {
    session.current?.release(e.pointerId)
  }
  const handlers = {
    onPointerDown: start,
    onPointerUp: release,
    onPointerMove: move,
    onLostPointerCapture: release,
    onPointerCancel: release,
  }
  const help =
    second && stage === 'swim' && !tilt
      ? 'Watch for the blue cups.'
      : second && tilt
        ? 'Choose when to reveal the debris.'
        : auto && stage === 'swim'
          ? 'Glide through the arch.'
          : note[stage]
  return (
    <main
      className="dive"
      aria-label="Life Below Water interactive camera"
      data-stage={stage}
      data-ready={ready}
    >
      <canvas
        key={serial}
        ref={canvas}
        tabIndex={0}
        aria-label="Underwater camera. Hold W or Space to swim. Steer with A and D or the side arrows. Release over the cups. Press E to look up."
        {...handlers}
      />
      <header className="dive-head">
        <div>
          <div className="dive-label">
            <Waves size={18} /> {second ? 'Second take' : 'World 05'}
          </div>
          <h1>Life Below Water</h1>
        </div>
        <div className="dive-tools">
          <button aria-label="Pause dive" onClick={() => pause(true)}>
            <Pause size={19} fill="currentColor" />
          </button>
          <button className="dive-skip" onClick={() => finish('skipped')}>
            Skip to case
          </button>
        </div>
      </header>
      <div className="viewfinder" aria-hidden="true">
        <CircleDot strokeWidth={1.25} size={22} />
      </div>
      <div className="dive-hud">
        <div className="dive-readout" aria-live="polite" aria-atomic="true">
          {reward ? (
            <>
              <div className="dive-label">
                <Check size={18} /> Design fragment
              </div>
              <h2>{help}</h2>
            </>
          ) : (
            <h2>{ready ? help : 'Entering the reef…'}</h2>
          )}
        </div>
        {!reward && ready && (
          <div className="dive-actions">
            {actionable && !auto ? (
              <button
                className="dive-drive"
                {...handlers}
                onClick={(e) => {
                  if (e.detail === 0) session.current?.boost()
                }}
              >
                {tilt ? (
                  <>
                    <Aperture size={19} /> Look up <kbd>E</kbd>
                  </>
                ) : stage === 'release' ? (
                  <>Release</>
                ) : (
                  <>
                    <Waves size={20} /> Hold to swim <kbd>W</kbd>
                  </>
                )}
              </button>
            ) : (
              <span className="dive-status">
                {stage === 'coast' || stage === 'release'
                  ? 'Coasting'
                  : stage === 'reveal'
                    ? 'Looking up'
                    : second
                      ? 'Slow pass'
                      : 'Auto swim'}
              </span>
            )}
            {!auto && !second && stage !== 'reveal' && stage !== 'coast' && (
              <button
                className="dive-assist"
                onClick={() => {
                  session.current?.auto()
                  guide(true)
                  canvas.current?.focus()
                }}
              >
                Auto swim
              </button>
            )}
          </div>
        )}
        <div className="dive-track" ref={line} aria-hidden="true">
          <div>
            <i />
          </div>
          <span>Arch</span>
          <span>Coast</span>
          <span>Reveal</span>
        </div>
      </div>
      {paused && !menu && (
        <Modal name="Dive paused" className="dive-pause" close={() => pause(false)}>
          <div className="dive-pause-title">
            <h2>Dive paused</h2>
            <button className="icon" aria-label="Close" onClick={() => pause(false)}>
              <X />
            </button>
          </div>
          <p>
            Hold W, Space or the screen to swim. Steer with the pointer, A and D or the side arrows.
            Release at the cue to coast over the cups. Swipe up or press E to look up.
          </p>
          <div className="dive-pause-buttons">
            <button className="pill dark" onClick={() => pause(false)}>
              <Play size={16} />
              Resume
            </button>
            <button className="pill" onClick={restart}>
              <RotateCcw size={16} />
              Restart
            </button>
            <a className="pill" href={flat ? '#arcade' : '#void'}>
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
