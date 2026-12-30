import { liteDevice } from '../app/quality'
import { Kinetics } from '../closing/Kinetics'
import { useEffect, useState, useRef } from 'react'
import { RotateCcw } from 'lucide-react'
const labs = [
  'Line field',
  'Interface',
  'Target game',
  'Type experiment',
  'Object spawner',
  'Type breaker',
]
export function Field() {
  const [density, setDensity] = useState(5)
  const ref = useRef<HTMLCanvasElement>(null)
  const point = useRef([0.52, 0.46])
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const paint = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h || document.hidden) return
      const ratio = Math.min(devicePixelRatio, liteDevice(innerWidth) ? 1.25 : 2)
      const px = Math.floor(w * ratio),
        py = Math.floor(h * ratio)
      if (canvas.width !== px || canvas.height !== py) {
        canvas.width = px
        canvas.height = py
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const step = 34 - density * 2
      const radius = Math.min(w, h) * 0.5
      ctx.lineWidth = 2.1
      ctx.lineCap = 'round'
      for (let i = step * 0.5; i < w; i += step)
        for (let j = step * 0.5; j < h; j += step) {
          const dx = i - point.current[0] * w,
            dy = j - point.current[1] * h
          const dist = Math.hypot(dx, dy)
          const turn = Math.atan2(dy, dx) + 1.35 + 0.65 * Math.sin(dist / 100)
          const len = step * (0.28 + 0.12 * Math.sin(dist / 48))
          const a = len * Math.cos(turn),
            b = len * Math.sin(turn)
          ctx.strokeStyle = dist < radius * 0.59 ? '#ff4d1f' : '#f7f7f4'
          ctx.beginPath()
          ctx.moveTo(i - a, j - b)
          ctx.lineTo(i + a, j + b)
          ctx.stroke()
        }
    }
    let raf = 0
    const schedule = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          paint()
        })
    }
    const pointer = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      point.current = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]
      schedule()
    }
    const keys = (e: KeyboardEvent) => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const axis = ['ArrowLeft', 'ArrowRight'].includes(e.key) ? 0 : 1
      const move = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -0.06 : 0.06
      point.current[axis] = Math.min(1, Math.max(0, point.current[axis] + move))
      schedule()
    }
    const ro = new ResizeObserver(schedule)
    ro.observe(canvas)
    canvas.addEventListener('pointermove', pointer)
    canvas.addEventListener('pointerdown', pointer)
    canvas.addEventListener('keydown', keys)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', pointer)
      canvas.removeEventListener('pointerdown', pointer)
      canvas.removeEventListener('keydown', keys)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [density])
  return (
    <>
      <canvas
        className="surface"
        ref={ref}
        tabIndex={0}
        aria-label="Line field. Use the arrow keys or a pointer to move the centre."
      />
      <div className="tune">
        <p>Move the centre with your pointer or arrow keys.</p>
        <label>
          Density{' '}
          <input
            type="range"
            min={2}
            max={9}
            value={density}
            onChange={(e) => setDensity(+e.target.value)}
          />{' '}
          {density}
        </label>
      </div>
    </>
  )
}
function Preferences() {
  const [quiet, setQuiet] = useState(false),
    [notes, setNotes] = useState(true),
    [saved, setSaved] = useState(false)
  return (
    <div className="surface">
      <div className={'sample ' + (quiet ? 'quiet' : '') + (saved ? ' applied' : '')}>
        <h3>Interface playground</h3>
        <label>
          Quiet interface
          <input
            type="checkbox"
            checked={quiet}
            onChange={() => {
              setQuiet(!quiet)
              setSaved(false)
            }}
          />
        </label>
        <label>
          Project notes
          <input
            type="checkbox"
            checked={notes}
            onChange={() => {
              setNotes(!notes)
              setSaved(false)
            }}
          />
        </label>
        {notes && <p>These preferences apply to this experiment only.</p>}
        <button className="pill dark" onClick={() => setSaved(true)}>
          {saved ? 'Preferences set' : 'Apply preferences'}
        </button>
      </div>
    </div>
  )
}
function Target() {
  const [running, run] = useState(false),
    [score, hit] = useState(0),
    [left, time] = useState(12)
  const [pos, move] = useState([50, 50])
  useEffect(() => {
    if (!running) return
    let remaining = 12000,
      last = performance.now()
    const tick = () => {
      const t = performance.now()
      if (
        !document.hidden &&
        !document.querySelector('dialog[open]') &&
        !document.querySelector('#case')
      ) {
        remaining = Math.max(0, remaining - (t - last))
        time(Math.ceil(remaining / 1000))
      }
      last = t
      if (remaining === 0) run(false)
    }
    const timer = setInterval(tick, 100)
    const restart = () => {
      last = performance.now()
    }
    document.addEventListener('visibilitychange', restart)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', restart)
    }
  }, [running])
  return (
    <>
      <div className="surface arena">
        {running ? (
          <button
            aria-label="Hit target"
            className="target"
            style={{ left: pos[0] + '%', top: pos[1] + '%' }}
            onClick={() => {
              hit((v) => v + 1)
              move([13 + Math.random() * 74, 14 + Math.random() * 72])
            }}
          />
        ) : (
          <div>
            <h3 aria-live="polite">{left === 0 ? 'You scored ' + score : 'Hit the target'}</h3>
            <button
              className="pill accent"
              onClick={() => {
                time(12)
                hit(0)
                run(true)
              }}
            >
              Start 12-second round
            </button>
          </div>
        )}
      </div>
      <div className="tune">
        <span>Hits {score}</span>
        <span>{left} seconds</span>
      </div>
    </>
  )
}
function Specimen() {
  const [phrase, type] = useState('SURIYA'),
    [space, adjust] = useState(0)
  return (
    <>
      <div className="surface specimen">
        <span
          style={{
            letterSpacing: space + 'px',
            fontSize:
              'clamp(1.4rem,' + Math.min(22, 143 / Math.max(phrase.length, 1)) + 'cqw,16rem)',
          }}
        >
          {phrase}
        </span>
      </div>
      <div className="tune">
        <label>
          Your phrase
          <input value={phrase} onChange={(e) => type(e.target.value)} maxLength={34} />
        </label>
        <label>
          Spacing{' '}
          <input
            type="range"
            min={-2}
            max={8}
            value={space}
            onChange={(e) => adjust(+e.target.value)}
          />{' '}
          {space}px
        </label>
      </div>
    </>
  )
}
export default function Lab() {
  const [current, choose] = useState(0),
    [seed, reset] = useState(0)
  const Demo = [Field, Preferences, Target, Specimen][current]
  return (
    <section id="lab" className="wrap lab" aria-label="Interaction lab">
      <div className="lab-top">
        <h2>Interaction lab</h2>
        <button className="pill" onClick={() => reset(seed + 1)}>
          <RotateCcw size={16} />
          Reset
        </button>
      </div>
      <div className="modes" role="group" aria-label="Choose an experiment">
        {labs.map((label, i) => (
          <button key={label} aria-pressed={i === current} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      {current < 4 ? (
        <Demo key={seed} />
      ) : (
        <Kinetics key={current + '-' + seed} type={current === 5} />
      )}
    </section>
  )
}
