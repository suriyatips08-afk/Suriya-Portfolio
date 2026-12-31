import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, RotateCw, Check } from 'lucide-react'
import { media } from '../content/profile'
import { caseLink, type Project } from '../content/projects'
import { effect } from '../app/audio'
import { useUI } from '../app/store'
import { bonus, stamp } from './brandRoutes'
import './branding.css'

type GameProps = { win: () => void; project: Project }
function Rose({ win }: GameProps) {
  const [steps, turn] = useState([5, 2, 4])
  const rings = ['Outer', 'Middle', 'Inner']
  return (
    <>
      <p>Rotate each ring until the gold lines of the rose meet. Each notch turns it 45°.</p>
      <div className="rose-wheel" aria-hidden="true">
        {steps.map((s, i) => (
          <div
            key={i}
            style={{
              transform: 'rotate(' + s * 45 + 'deg)',
              backgroundImage: 'url(' + media('brand-icon.webp') + ')',
            }}
          />
        ))}
      </div>
      <div className="bench-tools">
        {steps.map((s, i) => (
          <button
            key={i}
            disabled={s === 8}
            aria-label={rings[i] + ' ring, ' + (8 - s) + ' turns remaining'}
            onClick={() => {
              const next = steps.map((n, k) => (k === i ? n + 1 : n))
              turn(next)
              if (next.every((n) => n === 8)) win()
            }}
          >
            {s === 8 ? <Check size={18} /> : <RotateCw size={16} />} {rings[i]} · {8 - s}
          </button>
        ))}
      </div>
      <small>Turns remaining on each ring</small>
    </>
  )
}

function Balance({ win, project }: GameProps) {
  const [stage, advance] = useState(0)
  const [position, move] = useState(5)
  const [hint, show] = useState(false)
  const target = [2, 8, 4][stage]
  const tilt = (position - target) * 1.6
  const message = tilt === 0 ? 'Level. Lock the base.' : tilt < 0 ? 'Slide right →' : '← Slide left'
  return (
    <>
      <p>
        Slide the bottle until the shelf is level. Lock it in place for each of three fill levels.
      </p>
      <div className="beam-room">
        <div className="beam" style={{ transform: 'rotate(' + tilt + 'deg)' }}>
          <div className="load" style={{ left: position * 10 + '%' }}>
            <img src={project.cover.src} alt="Cleanie spray bottle" />
            <span style={{ height: (stage + 1) * 24 + '%' }} />
          </div>
          <b style={{ left: (target < 5 ? 90 : 10) + '%' }}>{stage + 1}</b>
        </div>
      </div>
      <div className="bench-tools">
        <input
          aria-label="Bottle position"
          type="range"
          min="1"
          max="9"
          value={position}
          onChange={(e) => {
            move(Number(e.target.value))
            show(false)
          }}
        />
        <button
          onClick={() => {
            if (tilt) {
              show(true)
              return
            }
            if (stage === 2) win()
            else {
              advance(stage + 1)
              move(5)
              show(false)
            }
          }}
        >
          Lock base · {stage + 1}/3
        </button>
      </div>
      <small role="status">
        {hint ? 'Off balance. ' : ''}
        {message}
      </small>
    </>
  )
}

function Mango({ win, project }: GameProps) {
  const [order, set] = useState([3, 0, 5, 2, 1, 4])
  const [first, pick] = useState(-1)
  const labels = ['Logo', 'Juniors', 'Leaves', 'Mango', 'Shampoo', 'Icons']
  return (
    <>
      <p>Choose two strips to swap them. Rebuild the label from the logo down to the icons.</p>
      <div className="fruit-layout">
        <div className="strips">
          {order.map((n, i) => (
            <button
              key={i}
              aria-label={'Slot ' + (i + 1) + ', ' + labels[n]}
              aria-pressed={i === first}
              onClick={() => {
                if (first === -1) {
                  pick(i)
                  return
                }
                const next = order.slice()
                next[first] = n
                next[i] = order[first]
                set(next)
                pick(-1)
                if (next.every((id, k) => id === k)) win()
              }}
              style={{
                backgroundImage: 'url(' + project.gallery![0].src + ')',
                backgroundPosition: 'center ' + 20 * n + '%',
              }}
            >
              <span>{i + 1}</span>
            </button>
          ))}
        </div>
        <ol>
          {labels.map((label, i) => (
            <li key={label} className={order[i] === i ? 'matched' : ''}>
              {label} {order[i] === i && <Check aria-label="In place" size={16} />}
            </li>
          ))}
        </ol>
      </div>
      <small role="status">
        {first < 0 ? 'Pick a strip' : 'Strip ' + (first + 1) + ' selected · Pick another'}
      </small>
    </>
  )
}

type Bonus = (typeof bonus)[number]
const games: Record<string, React.ComponentType<GameProps>> = {
  'rooh-afza': Rose,
  cleanie: Balance,
  'nykaa-juniors': Mango,
}
export default function BrandGames({ world }: { world?: Bonus }) {
  const [round, reset] = useState(0)
  const [won, finish] = useState(false)
  const menu = useUI((s) => s.menu)
  const root = useRef<HTMLElement>(null)
  const [hidden, hide] = useState(document.hidden)
  useEffect(() => {
    root.current?.focus()
    const sync = () => hide(document.hidden)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !useUI.getState().menu && !e.defaultPrevented)
        location.hash = world ? '#brands' : '#play'
    }
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      document.removeEventListener('keydown', key)
    }
  }, [world])
  useEffect(() => {
    if (!won || !world || menu || hidden) return
    const timer = setTimeout(() => location.replace(caseLink(world.p)), 1800)
    return () => clearTimeout(timer)
  }, [won, world, menu, hidden])
  if (!world)
    return (
      <main className="wrap brand-room" ref={root} tabIndex={-1}>
        <a className="pill" href="#play">
          ← The Void
        </a>
        <h1>
          Brand worlds<span>.</span>
        </h1>
        <p>Three bonus games · {bonus.filter((w) => stamp(w.p)).length}/3 fragments</p>
        <div className="brand-doors">
          {bonus.map((w) => (
            <a key={w.url} href={w.url}>
              <img alt="" src={w.p.cover.src} />
              <span className="mono">
                {w.p.title} {stamp(w.p) ? ' · ' + w.fragment + ' ✓' : ''}
              </span>
              <h2>
                {w.name} <ArrowUpRight />
              </h2>
            </a>
          ))}
        </div>
      </main>
    )
  const Game = games[world.p.slug]
  return (
    <main className={'bench bench-' + world.p.slug} tabIndex={-1} ref={root}>
      <nav className="wrap">
        <a href="#brands">← Brand worlds</a>
        <a href={caseLink(world.p)} onClick={() => stamp(world.p, false)}>
          Skip to case ↗
        </a>
      </nav>
      <div className="bench-stage">
        <span className="mono">
          {world.p.title} / {world.fragment}
        </span>
        <h1>{world.name}</h1>
        {won ? (
          <div className="brand-win" role="status">
            <img src={media('fuzz.webp')} alt="Fuzz" />
            <h2>{world.fragment} collected!</h2>
            <a className="pill" href={caseLink(world.p)}>
              Read case study ↗
            </a>
          </div>
        ) : (
          <>
            <Game
              key={round}
              project={world.p}
              win={() => {
                stamp(world.p, true)
                finish(true)
                effect('piece')
              }}
            />
            <button className="bench-reset" onClick={() => reset(round + 1)}>
              Restart
            </button>
          </>
        )}
      </div>
    </main>
  )
}
