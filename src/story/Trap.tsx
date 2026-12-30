import { useUI } from '../app/store'
import { useLayoutEffect, useRef, useState } from 'react'
import { FastForward, Pause, Play } from 'lucide-react'
import { profile, media } from '../content/profile'
import { projects, caseLink } from '../content/projects'
import { startOpening } from './opening'
import './trap.css'

const sample = [projects[0], projects[2], projects[4]]
export default function Trap({
  finish,
  prepare,
  arrive,
}: {
  finish: () => void
  prepare: () => void
  arrive: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const clock = useRef<ReturnType<typeof startOpening>>()
  const [paused, pause] = useState(false)
  const { shake, setShake } = useUI()
  useLayoutEffect(() => {
    const active = startOpening(ref.current!, prepare, finish, arrive)
    clock.current = active
    return () => active.destroy()
  }, [finish, prepare, arrive])
  return (
    <section className="trap" ref={ref} data-beat="template" aria-label="Portfolio introduction">
      <div className="sheet-stage">
        <div className="surface-dom">
          <div className="blank-layout">
            <div className="greeting">
              <h1>
                <span data-ink="text">Hi, I’m Suriya</span>
                <span aria-hidden="true" className="loose" />
              </h1>
              <p>
                <span data-ink="text">{profile.role}</span>
              </p>
            </div>
            <div className="samples">
              {sample.map((p) => (
                <a
                  className="sample-link"
                  data-ink="panel"
                  key={p.slug}
                  href={caseLink(p)}
                  aria-label={'Open ' + p.title + ' case study'}
                >
                  <img data-ink="image" src={p.cover.src} alt={p.cover.alt} draggable="false" />
                  <div>
                    <h2>
                      <span data-ink="text">{p.title}</span>
                    </h2>
                    <p>
                      <span data-ink="text">{p.type}</span>
                    </p>
                  </div>
                </a>
              ))}
            </div>
            <a className="grey-link" href="#work" data-ink="panel">
              <span data-ink="text">View all work</span>
            </a>
          </div>
          <span className="notch" aria-hidden="true" />
        </div>
        <div className="world" aria-hidden="true" />
        <canvas className="stitches" aria-hidden="true" />
        <div className="mischief" aria-hidden="true">
          <svg className="rig" width="100%" height="100%" fill="none" strokeLinecap="round">
            <path className="thread" stroke="#1426a0" strokeWidth="3" />
            <g className="breath" stroke="#68686b" strokeWidth="2.5">
              <path d="M2 -3C-18 -1 -24 -22 -33 -17 Q-38 -13 -32 -11" />
              <path d="M5 3C-19 -1 -18 18 -36 13" />
              <path d="M-12 1l-9 1" />
            </g>
          </svg>
          <div className="actor">
            <img src={media('fuzz-intro.webp')} width="400" height="400" alt="" draggable="false" />
            <span className="eyes">
              <i />
              <i />
            </span>
          </div>
          <span className="pixel" />
        </div>
      </div>
      <div className="strip wrap">
        <button
          className="pause-intro"
          onClick={() => {
            clock.current?.setPaused(!paused)
            pause(!paused)
          }}
          aria-label={paused ? 'Play intro' : 'Pause intro'}
        >
          {paused ? (
            <Play size={16} fill="currentColor" />
          ) : (
            <Pause size={16} fill="currentColor" />
          )}
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
        <span className="track" aria-hidden="true">
          <i />
        </span>
        <button
          className="shake"
          aria-label="Camera shake"
          aria-pressed={shake}
          onClick={() => {
            clock.current?.setShake(!shake)
            setShake(!shake)
          }}
        >
          <span>Camera </span>shake <b>{shake ? 'on' : 'off'}</b>
        </button>
        <a
          className="skip-chaos"
          href="#top"
          onClick={(e) => {
            e.preventDefault()
            finish()
          }}
        >
          Skip the chaos <FastForward size={17} fill="currentColor" />
        </a>
      </div>
    </section>
  )
}
