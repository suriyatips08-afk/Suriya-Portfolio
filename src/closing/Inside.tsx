import {
  useEffect,
  useState,
  useRef,
  type PointerEvent as PointEvent,
  type KeyboardEvent,
} from 'react'
import { ArrowLeft, ArrowRight, Pause, Play, List, Orbit, RotateCcw, Move } from 'lucide-react'
import { profile, education, experience, skills, media } from '../content/profile'
import { Mark, Resume } from '../app/Chrome'
import { useUI } from '../app/store'
import { motionQuery } from '../story/opening'
import { chapters } from './routes'
import { Field } from '../portfolio/Lab'
import { Kinetics } from './Kinetics'
import './inside.css'

const bound = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
const historyRows = [education[0], experience[1], education[1], experience[0], education[2]]
const times = [0, 3.2, 9.2, 12, 15]
const arrow = (e: KeyboardEvent) =>
  e.key === 'ArrowLeft' || e.key === 'ArrowUp'
    ? -1
    : e.key === 'ArrowRight' || e.key === 'ArrowDown'
      ? 1
      : 0
function xy(e: PointEvent, el: Element) {
  const rect = el.getBoundingClientRect()
  return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height]
}

function Ball({
  cx,
  cy,
  r,
  x = 0,
  y = 0,
}: {
  cx: number
  cy: number
  r: number
  x?: number
  y?: number
}) {
  return (
    <g transform={'translate(' + cx + ' ' + cy + ') scale(' + r / 100 + ')'}>
      <image x="-100" y="-100" width="200" height="200" href={media('fuzz-intro.webp')} />
      <g transform="translate(-10 -5) rotate(-8)">
        {[-23, 23].map((dx) => (
          <g key={dx}>
            <ellipse cx={dx + 1} cy="3" rx="21" ry="30" fill="#11153b" opacity=".46" />
            <ellipse cx={dx} cy="0" rx="20" ry="28" fill="url(#white-eye)" />
            <ellipse cx={dx + 6 * x} cy={8 * y} rx="10" ry="15" fill="#0e0e10" />
            <circle cx={dx + 6 * x + 3} cy={8 * y - 7} r="3" fill="#fff" />
          </g>
        ))}
      </g>
    </g>
  )
}
function Paper() {
  return (
    <defs>
      <radialGradient id="white-eye" cx=".35" cy=".3" r=".75">
        <stop offset="0" stopColor="white" />
        <stop offset=".6" stopColor="white" />
        <stop offset="1" stopColor="#c8c8dd" />
      </radialGradient>
      <pattern id="rules" patternUnits="userSpaceOnUse" width="24" height="24">
        <path d="M0 24V0H24" stroke="currentColor" strokeWidth="1" fill="none" opacity=".25" />
      </pattern>
      <pattern
        id="hatch"
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(36)"
      >
        <path d="M0 0V7" stroke="#141418" strokeWidth="2" />
      </pattern>
      <radialGradient id="falloff">
        <stop stopColor="#101018" stopOpacity=".4" />
        <stop offset="1" stopColor="#101018" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}
function Lens({ time }: { time: number }) {
  const [pos, place] = useState([424, 205])
  const x = time ? 325 + Math.cos(time * 2) * 125 : pos[0],
    y = time ? 250 + Math.sin(time * 2) * 80 : pos[1]
  const move = (a: number, b: number) => place([bound(a, 60, 612), bound(b, 60, 478)])
  function drag(e: PointEvent<SVGSVGElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const [a, b] = xy(e, e.currentTarget)
    move(a * 680, b * 536)
  }
  return (
    <svg
      className="mind-lens"
      tabIndex={0}
      role="application"
      aria-label="X-ray lens. Drag or use arrow keys to inspect Fuzz. Home centres the lens."
      viewBox="0 0 680 536"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drag(e)
      }}
      onPointerMove={drag}
      onKeyDown={(e) => {
        const d = arrow(e)
        if (e.key === 'Home') move(340, 256)
        if (!d) return
        e.preventDefault()
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') move(x + d * 21, y)
        else move(x, y + d * 21)
      }}
    >
      <Paper />
      <defs>
        <clipPath id="xray">
          <circle cx={x} cy={y} r="135" />
        </clipPath>
      </defs>
      <g fill="none" stroke="#93948f">
        <circle cx="340" cy="252" r="228" strokeDasharray="3 8" />
        <path d="M340 6v486M22 252h636M156 68h368v368H156Z" strokeDasharray="5 6" />
        {Array.from({ length: 80 }, (_, i) => (
          <path
            key={i}
            transform={'rotate(' + i * 4.5 + ' 340 252)'}
            d={'M340 14v' + (i % 5 === 0 ? '13' : '5')}
          />
        ))}
      </g>
      <g stroke="#0e0e10" strokeWidth="2">
        {[
          [156, 68],
          [524, 68],
          [156, 436],
          [524, 436],
          [340, 24],
          [340, 480],
        ].map(([a, b]) => (
          <path key={a + '-' + b} d={'M' + (a - 10) + ' ' + b + 'h20m-10 -10v20'} />
        ))}
      </g>
      <g className="cad">
        <text x="23" y="45">
          FIG. 01
        </text>
        <text x="23" y="70">
          FUZZ
        </text>
        <text x="655" y="505" textAnchor="end">
          MESH / 01
        </text>
      </g>
      <ellipse cx="335" cy="470" rx="170" ry="27" fill="url(#falloff)" />
      <Ball cx={340} cy={251} r={196} x={(x - 340) / 220} y={(y - 251) / 220} />
      <path
        d="M120 129l-39 -21M139 108l-26 -45M107 153l-41 -1"
        stroke="#ff4d1f"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <g clipPath="url(#xray)">
        <rect width="680" height="536" fill="#101114" />
        <rect width="680" height="536" fill="url(#rules)" color="#b3bac1" />
        <g fill="none" stroke="#f7f7f4" strokeWidth="1.6">
          <circle cx="340" cy="253" r="177" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform="rotate(-8 340 253)">
              <ellipse
                cx="340"
                cy="253"
                rx={177 * Math.cos((i * Math.PI) / 24)}
                ry="177"
                opacity=".72"
              />
              <ellipse
                cx="340"
                cy={253 + 177 * Math.sin((i - 5.5) * 0.23)}
                rx={177 * Math.cos((i - 5.5) * 0.23)}
                ry={23 * Math.cos((i - 5.5) * 0.23)}
              />
            </g>
          ))}
          <g transform="translate(320 241) rotate(-8)">
            {[-45, 45].map((a) => (
              <g key={a}>
                <ellipse cx={a} rx="40" ry="55" fill="#151619" strokeWidth="3" />
                <ellipse
                  cx={a + (x - 340) * 0.05}
                  cy={(y - 251) * 0.065}
                  rx="20"
                  ry="30"
                  fill="#ff4d1f"
                  stroke="none"
                />
              </g>
            ))}
          </g>
        </g>
        <path d={'M0 ' + y + 'H680M' + x + ' 0V536'} stroke="#ff4d1f" strokeDasharray="6 5" />
      </g>
      <circle cx={x} cy={y} r="136" stroke="#ff4d1f" strokeWidth="9" fill="none" />
      <path
        d={'M' + (x + 98) + ' ' + (y + 98) + 'l54 54'}
        stroke="#ff4d1f"
        strokeWidth="25"
        strokeLinecap="round"
      />
    </svg>
  )
}
function Journey({ at, go }: { at: number; go: (n: number) => void }) {
  const dest = useRef(at),
    track = useRef<SVGGElement>(null),
    body = useRef<SVGGElement>(null)
  const [start, set] = useState(0)
  useEffect(() => {
    const from = dest.current
    let id = 0,
      first = 0
    const tick = (now: number) => {
      if (!first) first = now
      const u = matchMedia(motionQuery).matches ? 1 : Math.min(1, (now - first) / 740)
      const t = from + (at - from) * (u * u * (3 - 2 * u))
      dest.current = t
      track.current?.setAttribute('transform', 'translate(' + (340 - t * 216) + ' 0)')
      const bounce = Math.abs(Math.sin(t * 3 * Math.PI))
      body.current?.setAttribute(
        'transform',
        'translate(340 ' + (268 - bounce * 26) + ') rotate(' + Math.sin(t * Math.PI * 4) * 6 + ')',
      )
      if (u < 1) id = requestAnimationFrame(tick)
    }
    tick(performance.now())
    return () => cancelAnimationFrame(id)
  }, [at])
  return (
    <div className="journey-visual">
      <svg
        className="walk"
        viewBox="0 0 680 465"
        role="application"
        tabIndex={0}
        aria-label="Walk the résumé path with left and right arrows, or swipe."
        onKeyDown={(e) => {
          const d = arrow(e) || ({ a: -1, d: 1 } as Record<string, number>)[e.key]
          if (d) {
            e.preventDefault()
            go(at + d)
          }
        }}
        onPointerDown={(e) => {
          set(e.clientX)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerUp={(e) => {
          if (Math.abs(e.clientX - start) > 28) go(at + Math.sign(start - e.clientX))
          else {
            const [x] = xy(e, e.currentTarget)
            go(at + Math.round(((x - 0.5) * 680) / 216))
          }
        }}
      >
        <Paper />
        <circle cx="336" cy="198" r="169" fill="#ff4d1f" />
        <path
          d="M-15 226L120 100 200 184 256 122 375 230 500 65 660 219 705 173V344H-15Z"
          fill="#d5d5cc"
        />
        <path d="M0 144L180 285 240 193 384 275 531 150 680 256V342H0Z" fill="url(#hatch)" />
        <g ref={track}>
          {historyRows.map((_, i) => (
            <g transform={'translate(' + i * 216 + ' 0)'} key={i}>
              <path d="M-108 302h216l15 46h-246Z" fill="#f7f7f4" stroke="#111" strokeWidth="2" />
              <path d="M-123 348h246v40l-26 14H-97l-26 -14Z" fill="#131316" />
              <path d="M-123 355h246" stroke="#f7f7f4" opacity=".6" />
              <path
                d="M-76 308V179M-78 179h65v45h-65Z"
                fill={i === at ? '#ff4d1f' : '#f7f7f4'}
                stroke="#111"
                strokeWidth="4"
              />
              <text
                x="-47"
                y="211"
                textAnchor="middle"
                fontFamily="JetBrains"
                fontSize="27"
                fontWeight="700"
              >
                0{i + 1}
              </text>
              <circle cx="0" cy="371" r="9" fill={i <= at ? '#ff4d1f' : 'white'} />
            </g>
          ))}
        </g>
        <ellipse cx="340" cy="328" rx="74" ry="13" fill="url(#falloff)" />
        <g ref={body}>
          <Ball cx={0} cy={0} r={67} x={1} y={-0.15} />
        </g>
      </svg>
      <div className="waypoints">
        {historyRows.map((h, i) => (
          <button key={i} aria-label={h.title} aria-pressed={i === at} onClick={() => go(i)}>
            0{i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
const groups = [skills[1], skills[0], skills[2], skills[3]]
const initial = [
  [26, 23],
  [73, 32],
  [33, 74],
  [76, 81],
]
function Stars({ time }: { time: number }) {
  const [points, move] = useState(initial),
    [selected, choose] = useState(0),
    [list, set] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const active = time > 0 ? Math.min(3, Math.floor(time / 0.7)) : selected
  const change = (i: number, x: number, y: number) =>
    move((prev) => prev.map((p, j) => (j === i ? [bound(x, 19, 81), bound(y, 14, 86)] : p)))
  return (
    <>
      <div className="mind-copy">
        <h1>
          Skills<span>.</span>
        </h1>
        <div className="mind-selection">
          <button className="pill" aria-pressed={list} onClick={() => set(!list)}>
            {list ? (
              <>
                <Orbit size={18} />
                Constellation
              </>
            ) : (
              <>
                <List size={18} />
                Plain list
              </>
            )}
          </button>
          {!list && (
            <button className="icon" aria-label="Reset constellation" onClick={() => move(initial)}>
              <RotateCcw size={19} />
            </button>
          )}
        </div>
        {!list && (
          <>
            <h3>{groups[active].label}</h3>
            <p>{groups[active].skills.join(' · ')}</p>
            <div className="mind-tip">
              <Move size={18} /> Drag a star or use the arrow keys.
            </div>
          </>
        )}
      </div>
      {list ? (
        <div className="plain-skills">
          {groups.map((g) => (
            <section key={g.id}>
              <h3>{g.label}</h3>
              <ul>
                {g.skills.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="starfield" ref={field}>
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {Array.from({ length: 94 }, (_, i) => (
              <circle
                key={i}
                cx={(i * 59.27) % 100}
                cy={(i * 71.87 + i ** 2) % 100}
                r={i % 7 ? 0.14 : 0.32}
                fill="white"
                opacity={i % 2 ? 0.44 : 0.81}
              />
            ))}
            {[...points].map(([x, y], i) => (
              <g key={i}>
                {points.slice(i + 1).map(([a, b], k) => (
                  <line
                    key={k}
                    x1={x}
                    y1={y}
                    x2={a}
                    y2={b}
                    stroke={active === i || active === i + k + 1 ? '#ff6937' : '#908e86'}
                    strokeWidth=".26"
                    strokeDasharray="1 1"
                  />
                ))}
                {groups[i].skills.map((skill, j) => {
                  const t = (6.283 * j) / groups[i].skills.length + 0.2
                  return (
                    <circle
                      key={skill}
                      cx={x + Math.cos(t) * 13}
                      cy={y + Math.sin(t) * 12}
                      r={active === i ? 0.68 : 0.48}
                      fill={active === i ? '#ff7049' : '#e8e7dc'}
                    />
                  )
                })}
              </g>
            ))}
          </svg>
          {points.map(([x, y], i) => (
            <button
              key={i}
              aria-pressed={active === i}
              aria-label={groups[i].label}
              style={{ left: x + '%', top: y + '%' }}
              onPointerDown={(e) => {
                choose(i)
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  const [a, b] = xy(e, field.current!)
                  change(i, a * 100, b * 100)
                }
              }}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                const d = arrow(e)
                if (!d) return
                e.preventDefault()
                choose(i)
                if (['ArrowLeft', 'ArrowRight'].includes(e.key)) change(i, x + d * 3, y)
                else change(i, x, y + d * 3)
              }}
            >
              <b>
                <Mark />
              </b>
              {['UI/UX', 'Game', 'Brand', 'Tools'][i]}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
export default function Inside({ hash }: { hash: string }) {
  const tab = chapters.findIndex((c) => c.hash === hash)
  const [tour, setTour] = useState(false),
    [elapsed, tick] = useState(0),
    [at, stopAt] = useState(0),
    [mode, choose] = useState(0),
    [reset, again] = useState(0)
  const main = useRef<HTMLElement>(null)
  const menu = useUI((s) => s.menu)
  const taking = useRef(false)
  const stop = () => {
    taking.current = false
    setTour(false)
  }
  const begin = () => {
    taking.current = true
    tick(0)
    setTour(true)
    location.replace('#inside')
  }
  useEffect(() => {
    main.current?.focus({ preventScroll: true })
  }, [hash])
  useEffect(() => {
    if (!tour || menu) return
    let raf = 0,
      prev = 0,
      t = 0
    function advance(now: number) {
      if (document.hidden || !taking.current) {
        prev = 0
        return
      }
      if (prev) t += (now - prev) / 1000
      prev = now
      const total = elapsedAtStart + t
      if (total >= 15) {
        stop()
        location.replace('#boss')
        return
      }
      const idx = times.findIndex((end, i) => i > 0 && total < end) - 1
      if (location.hash !== chapters[idx].hash) location.replace(chapters[idx].hash)
      if (idx === 1) stopAt(Math.min(4, Math.floor((total - times[1]) / 1.2)))
      tick(total)
      raf = requestAnimationFrame(advance)
    }
    const elapsedAtStart = elapsed
    const resume = () => {
      cancelAnimationFrame(raf)
      prev = 0
      if (!document.hidden) raf = requestAnimationFrame(advance)
    }
    document.addEventListener('visibilitychange', resume)
    resume()
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [tour, menu])
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      if (menu || e.metaKey || e.ctrlKey || e.altKey) return
      if (tab === 1 && !e.defaultPrevented) {
        const dir = ['ArrowLeft', 'a', 'w'].includes(e.key)
          ? -1
          : ['ArrowRight', 's', 'd'].includes(e.key)
            ? 1
            : 0
        if (dir) {
          e.preventDefault()
          stopAt((n) => bound(n + dir, 0, 4))
        }
      }
      if (e.key === 'Escape') {
        if (tour) stop()
        else location.hash = 'top'
      } else if (tour) stop()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [menu, tour, tab])
  const go = (n: number) => stopAt(bound(n, 0, 4))
  const row = historyRows[at]
  const next = chapters[tab + 1]
  return (
    <main className="mind wrap" tabIndex={-1} ref={main} aria-label="Inside my head">
      <nav className="mind-bar" aria-label="Inside my head">
        {chapters.map(({ hash: url, label }, i) => (
          <a key={url} href={url} onClick={stop} aria-current={tab === i ? 'step' : undefined}>
            <span>0{i + 1}</span> {label}
          </a>
        ))}
        <a className="leave" onClick={stop} href="#top">
          Skip the chaos
        </a>
      </nav>
      <section className={'mind-page mind-page-' + tab} onPointerDownCapture={stop} key={tab}>
        {tab === 0 && (
          <>
            <div className="mind-copy">
              <h1>
                Inside <br />
                my head<span>.</span>
              </h1>
              <p>{profile.about}</p>
              <p>{profile.philosophy}</p>
              <div className="mind-tip">
                <Move size={18} /> Drag the lens across Fuzz.
              </div>
            </div>
            <Lens time={tour ? elapsed : 0} />
          </>
        )}
        {tab === 1 && (
          <>
            <div className="mind-copy">
              <h1>
                Journey<span>.</span>
              </h1>
              <div aria-live={tour ? 'off' : 'polite'}>
                <span className="mind-date mono">{row.when}</span>
                <h3>{row.title}</h3>
                <strong>{row.place}</strong>
                <p>{row.body}</p>
              </div>
              <div className="mind-selection">
                <button
                  className="icon"
                  aria-label="Walk back"
                  disabled={!at}
                  onClick={() => go(at - 1)}
                >
                  <ArrowLeft />
                </button>
                <button
                  className="icon"
                  aria-label="Walk forward"
                  disabled={at === 4}
                  onClick={() => go(at + 1)}
                >
                  <ArrowRight />
                </button>
                <Resume />
              </div>
            </div>
            <Journey at={at} go={go} />
          </>
        )}
        {tab === 2 && <Stars time={tour ? elapsed - times[2] : 0} />}
        {tab === 3 && (
          <>
            <div className="mind-copy">
              <h1>
                Lab<span>.</span>
              </h1>
              <div className="mind-selection lab-choice">
                {['Line field', 'Object spawner', 'Type breaker'].map((m, i) => (
                  <button
                    className="pill"
                    aria-pressed={mode === i}
                    onClick={() => choose(i)}
                    key={i}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button className="pill" onClick={() => again(reset + 1)}>
                <RotateCcw size={18} />
                Reset
              </button>
            </div>
            <div key={reset} className="mind-demo">
              {mode === 0 ? <Field /> : <Kinetics key={mode} type={mode === 2} />}
            </div>
          </>
        )}
      </section>
      <div className="mind-foot">
        <button className="pill tour" aria-pressed={tour} onClick={tour ? stop : begin}>
          {tour ? (
            <>
              <Pause size={16} />
              Stop tour
            </>
          ) : (
            <>
              <Play size={16} />
              15s tour
            </>
          )}
        </button>
        {tour ? (
          <progress max="15" value={elapsed} aria-label="Tour progress" />
        ) : (
          <a className="text-button" aria-label="Skip to boss" onClick={stop} href="#boss">
            <span>Skip to </span>boss
          </a>
        )}
        <a className="pill dark" onClick={stop} href={next?.hash ?? '#boss'}>
          {next?.label ?? 'Face the template'}
          <ArrowRight size={19} />
        </a>
      </div>
    </main>
  )
}
