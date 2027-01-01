import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  CornerDownLeft,
  FastForward,
  Grip,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react'
import { projects } from '../content/projects'
import { portalLink, useProgress, worlds } from '../worlds/progress'
import { readVisits } from '../app/visits'
import { useUI } from '../app/store'
import { Modal } from '../app/Chrome'
import { motionQuery } from '../story/opening'
import type { Controls, Readout } from './engine'
import './void.css'

function Joystick({ send }: { send: (x: number, y: number) => void }) {
  const id = useRef(-1)
  function move(e: PointerEvent<HTMLDivElement>) {
    if (id.current !== e.pointerId) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - box.x - box.width / 2,
      y = e.clientY - box.y - box.height / 2
    const reach = box.width * 0.31
    const div = Math.max(reach, Math.hypot(x, y))
    e.currentTarget.style.setProperty('--dx', (x / div) * reach + 'px')
    e.currentTarget.style.setProperty('--dy', (y / div) * reach + 'px')
    send(x / div, -y / div)
  }
  function clear(e: PointerEvent<HTMLDivElement>) {
    if (id.current !== e.pointerId) return
    id.current = -1
    e.currentTarget.style.setProperty('--dx', '0px')
    e.currentTarget.style.setProperty('--dy', '0px')
    send(0, 0)
  }
  return (
    <div
      className="stick"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (id.current !== -1) return
        id.current = e.pointerId
        e.currentTarget.setPointerCapture(id.current)
        move(e)
      }}
      onPointerMove={move}
      onPointerCancel={clear}
      onPointerUp={clear}
      onLostPointerCapture={clear}
    >
      <span />
      <i />
    </div>
  )
}
const blank: Readout = { near: -1, hover: -1, heading: -1, hint: 'move', line: '' }
export default function Void({
  active,
  finish,
  onward,
}: {
  active: boolean
  finish: () => void
  onward: number
}) {
  const awards = useProgress((s) => s.awards)
  const { menu, shake, setShake } = useUI()
  const element = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const control = useRef<Controls>()
  const [panel, show] = useState<'portals' | 'pause' | ''>('')
  const [ready, loaded] = useState(false)
  const [visited] = useState(() => {
    const saved = readVisits()
    return projects.filter((p) => saved.includes(p.slug))
  })
  const [hud, report] = useState(blank)
  const [hidden, hide] = useState(document.hidden)
  useEffect(() => {
    if (menu) show('')
  }, [menu])
  const frozen = !active || !!panel || menu || hidden
  const focus = () => canvas.current?.focus({ preventScroll: true })
  useLayoutEffect(() => {
    if (element.current) element.current.inert = !active
    control.current?.stop(frozen)
    if (ready && !frozen) focus()
  }, [frozen, active, ready])
  useEffect(() => {
    const c = canvas.current!
    let closed = false,
      release: (() => void) | undefined
    const fail = () => {
      if (!closed) {
        if (matchMedia(motionQuery).matches) finish()
        else location.replace('#arcade')
      }
    }
    const motion = matchMedia(motionQuery)
    const visibility = () => {
      hide(document.hidden)
      if (document.hidden) control.current?.stop(true)
    }
    const expire = window.setTimeout(fail, 9000)
    const images = projects.map((p) => {
      const im = new Image()
      im.src = p.cover.src
      return im
    })
    c.addEventListener('webglcontextlost', fail)
    motion.addEventListener('change', fail)
    document.addEventListener('visibilitychange', visibility)
    Promise.all([
      import('./engine'),
      ...images.map((i) => i.decode()),
      document.fonts.load('700 48px Bricolage'),
      document.fonts.load('600 32px JetBrains'),
    ])
      .then(([engine]) => {
        if (closed) return
        release = engine.boot(c, images, {
          ready: (game) => {
            if (closed) return
            control.current = game
            if (onward >= 0) game.guide(onward)
            clearTimeout(expire)
            loaded(true)
          },
          enter: (i) => {
            if (!closed) location.hash = portalLink(i)
          },
          report: (m) => {
            if (!closed) report(m)
          },
          fail,
        })
      })
      .catch(fail)
    return () => {
      closed = true
      clearTimeout(expire)
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', fail)
      c.removeEventListener('webglcontextlost', fail)
      control.current?.stop(true)
      release?.()
    }
  }, [finish, onward])
  useEffect(() => {
    if (!active || menu) return
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || useUI.getState().menu) return
      if (panel) return
      if (e.key === 'Escape' || e.code === 'KeyP') {
        e.preventDefault()
        show('pause')
      }
      if (e.code === 'KeyM') {
        e.preventDefault()
        show('portals')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [active, panel, menu])
  const close = () => show('')
  const choose = (id: number) => {
    show('')
    control.current?.guide(id)
  }
  const near = hud.near >= 0
  const focusId = near ? hud.near : hud.heading >= 0 ? hud.heading : hud.hover
  const jump = () => {
    focus()
    control.current?.jump()
  }
  const interact = () => {
    focus()
    control.current?.interact()
  }
  return (
    <section
      className="void-stage"
      aria-label="The Void"
      ref={element}
      data-active={active}
      data-ready={ready}
      data-near={hud.near}
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Move Fuzz through the Void. Choose Portals for guided movement. Press P for controls."
      />
      {!ready && (
        <div className="void-wait" role="status">
          <i />
          Entering the Void…{' '}
          <a className="pill accent" href="#arcade">
            Play in 2D
          </a>
        </div>
      )}
      <div className="void-top">
        <div className="void-tag">
          <span>ACT 01</span>
          <h1>The Void</h1>
        </div>
        <div className="void-tools">
          <button
            aria-label="Return to centre"
            title="Return to centre (R)"
            onClick={() => {
              control.current?.home()
              focus()
            }}
          >
            <RotateCcw size={19} />
          </button>
          <button
            title="Pause and controls (P)"
            aria-label="Pause and controls"
            onClick={() => show('pause')}
          >
            <Pause size={18} fill="currentColor" />
          </button>
        </div>
      </div>
      {ready && hud.line && (
        <button
          className="fuzz-talk"
          aria-label={'Dismiss message. ' + hud.line}
          onClick={() => {
            control.current?.dismiss()
            focus()
          }}
        >
          <span aria-live="polite">{hud.line}</span>
          <X size={15} />
        </button>
      )}
      <div className="void-bar">
        <button
          className="portal-select"
          title={awards.length + ' of ' + worlds.length + ' design fragments · Choose a portal (M)'}
          aria-label="Choose a portal"
          onClick={() => show('portals')}
        >
          <Grip size={21} />
          Portals{' '}
          <span>
            {awards.length}/{worlds.length}
          </span>
        </button>
        <div className="void-message" aria-live="polite" aria-atomic="true">
          {ready &&
            (awards.length === worlds.length && focusId < 0 ? (
              <a href="#inside" className="pill accent">
                Inside my head <ArrowUpRight size={18} />
              </a>
            ) : focusId >= 0 ? (
              <button
                className={near ? 'enter-gate' : 'hover-gate'}
                onClick={() => choose(focusId)}
              >
                {near && <kbd>E</kbd>}
                {hud.heading >= 0 && !near ? 'Heading to ' : near ? 'Open ' : ''}
                {projects[focusId].title}
                {near && <ArrowUpRight size={21} />}
              </button>
            ) : hud.hint === 'move' ? (
              <div className="instruction">
                <span className="keyboard-only">
                  <kbd>WASD</kbd> or arrows to move
                </span>
                <span className="touch-only">Move with the stick</span>
              </div>
            ) : hud.hint === 'jump' ? (
              <div className="instruction">
                <span className="keyboard-only">
                  <kbd>Space</kbd> Jump the gap
                </span>
                <span className="touch-only">Jump the gap</span>
              </div>
            ) : hud.hint === 'look' ? (
              <div className="instruction">Drag to look around</div>
            ) : null)}
        </div>
        <a
          className="leave-void"
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            finish()
          }}
        >
          Skip the chaos <FastForward size={17} fill="currentColor" />
        </a>
      </div>
      {ready && (
        <div className="touch-only touch-play">
          <Joystick send={(x, y) => control.current?.pad(x, y)} />
          <button
            aria-label="Interact"
            className={'touch-e' + (near ? ' nearby' : '')}
            onClick={interact}
          >
            <CornerDownLeft size={24} />
            <span>Open</span>
          </button>
          <button aria-label="Jump" className="touch-jump" onClick={jump}>
            <ArrowUp size={26} />
            <span>Jump</span>
          </button>
        </div>
      )}
      {panel && (
        <Modal
          name={panel === 'pause' ? 'Game paused' : 'Choose a portal'}
          className="void-dialog"
          close={close}
        >
          <div className="void-head">
            <h2>{panel === 'pause' ? 'Paused' : 'Portals'}</h2>
            <button className="icon" aria-label="Close" onClick={close}>
              <X />
            </button>
          </div>
          {panel === 'portals' ? (
            <>
              <p>
                Choose a cover to guide Fuzz. {awards.length}/{worlds.length} fragments collected ·{' '}
                {visited.length}/{worlds.length} studies opened.
              </p>
              <a className="pill dark" href="#inside">
                Inside my head <ArrowUpRight size={18} />
              </a>

              <div className="portal-options">
                {projects.map((p, i) => (
                  <button key={p.slug} disabled={!ready} onClick={() => choose(i)}>
                    <img src={p.cover.src} alt="" />
                    <span>
                      {p.title}
                      <small className="reef-tag">
                        {awards.some((a) => a.slug === p.slug)
                          ? worlds[i].fragment + ' collected'
                          : worlds[i].game}
                      </small>
                    </span>
                    {visited.includes(p) ? (
                      <Check size={19} aria-label="Case study opened" role="img" color="#15693b" />
                    ) : (
                      <ArrowUpRight size={18} />
                    )}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <dl className="key-map">
                <dt>Move</dt>
                <dd>WASD, arrows or stick</dd>
                <dt>Look</dt>
                <dd>Drag or use [ and ]</dd>
                <dt>Jump</dt>
                <dd>Space or Jump</dd>
                <dt>Open project</dt>
                <dd>E or Open</dd>
                <dt>Return to centre</dt>
                <dd>R</dd>
                <dt>Portals</dt>
                <dd>M</dd>
              </dl>
              <button className="void-shake" aria-pressed={shake} onClick={() => setShake(!shake)}>
                Camera shake{' '}
                <span>
                  {shake && <Check size={16} />}
                  {shake ? 'On' : 'Off'}
                </span>
              </button>
              <a href="#arcade" className="pill">
                Play in 2D
              </a>
              <div className="pause-choices">
                <button className="pill dark" onClick={close}>
                  <Play size={17} fill="currentColor" />
                  Resume
                </button>
                <a href="#top">
                  Go to portfolio <ArrowUpRight size={18} />
                </a>
              </div>
            </>
          )}
        </Modal>
      )}
    </section>
  )
}
