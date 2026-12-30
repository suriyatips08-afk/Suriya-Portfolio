import { liteDevice } from '../app/quality'
import { useState, useRef, useEffect } from 'react'
import { simulate, type Particle } from './physics'
import { motionQuery } from '../story/opening'
export function Kinetics({ type }: { type: boolean }) {
  const [force, gravity] = useState(1)
  const [text, write] = useState('SURIYA')
  const [count, show] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null),
    command = useRef<(x?: number, y?: number) => void>()
  const g = useRef(force)
  g.current = force
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    const pieces: Particle[] = []
    let w = 1,
      h = 1,
      last = 0,
      id = 0,
      n = 0
    const rnd = () => Math.random()
    const motion = matchMedia(motionQuery)
    const palette = ['#ff4d1f', '#f7f7f4', '#ffb07c', '#b9ece8']
    const letters = Array.from(text.trim() || 'SURIYA')
    const measure = () => {
      const a = el.clientWidth,
        b = el.clientHeight
      if (!a || !b) return
      const d = Math.min(liteDevice(innerWidth) ? 1.25 : 2, devicePixelRatio)
      el.width = a * d
      el.height = b * d
      const scale = Math.min(a, b)
      w = a / scale
      h = b / scale
      ctx.setTransform(d * scale, 0, 0, d * scale, 0, 0)
    }
    measure()
    const fontSize = () => Math.min(0.47, (w * 1.22) / letters.length)
    function add(x = 0.5, y = 0.35) {
      if (type) pieces.length = 0
      for (const [i, glyph] of (type
        ? letters
        : ['●', '✳', '◆', '■'][n % 4].split('')
      ).entries()) {
        const r = type ? Math.min(0.12, fontSize() * 0.34) : 0.046 + rnd() * 0.059
        const angle = rnd() * 6.283
        const speed = 0.45 + 0.38 * rnd()
        pieces.push({
          x: type ? w * 0.5 + (i - (letters.length - 1) * 0.5) * fontSize() * 0.71 : x * w,
          y: type ? h * 0.5 : y * h,
          vx: Math.sin(angle) * speed,
          vy: Math.cos(angle) * speed - 0.3,
          r,
          angle: 0,
          spin: (rnd() - 0.5) * 9,
          glyph,
          ink: palette[n++ % 4],
        })
      }
      if (pieces.length > 48) pieces.splice(0, pieces.length - 48)
      show(pieces.length)
      if (motion.matches) {
        for (let i = 0; i < 10; i++) simulate(pieces, w, h, g.current, 0.05)
        draw()
      }
    }
    command.current = add
    if (!type) {
      add(0.3, 0.32)
      add(0.56, 0.5)
      add(0.7, 0.27)
    } else show(0)
    function draw() {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#ffffff33'
      for (let x = 0.04; x < w; x += 0.08)
        for (let y = 0.04; y < h; y += 0.08) ctx.fillRect(x, y, 0.004, 0.004)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (!pieces.length && type) {
        ctx.fillStyle = '#f7f7f4'
        ctx.font = '800 ' + fontSize() + 'px Bricolage, sans-serif'
        ctx.fillText(letters.join(''), w / 2, h * 0.53, w * 0.88)
      }
      for (const p of pieces) {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        ctx.fillStyle = p.ink
        if (type) {
          ctx.font = '800 ' + p.r * 2.32 + 'px Bricolage, sans-serif'
          ctx.fillText(p.glyph, 0, p.r * 0.08)
        } else {
          ctx.beginPath()
          if (p.glyph === '●') ctx.arc(0, 0, p.r, 0, Math.PI * 2)
          else if (p.glyph === '✳') {
            for (let j = 0; j < 8; j++) {
              ctx.rotate(Math.PI / 4)
              ctx.rect(-p.r * 0.14, 0, p.r * 0.28, p.r)
            }
          } else {
            if (p.glyph === '◆') ctx.rotate(0.785)
            ctx.rect(-p.r * 0.74, -p.r * 0.74, p.r * 1.48, p.r * 1.48)
          }
          ctx.fill()
        }
        ctx.restore()
      }
    }
    const frame = (time: number) => {
      if (!document.hidden && el.offsetWidth && !document.querySelector('dialog[open]')) {
        if (!motion.matches && last) simulate(pieces, w, h, g.current, (time - last) / 1000)
        if (!motion.matches || !last) draw()
        last = time
      } else last = 0
      id = requestAnimationFrame(frame)
    }
    const obs = new ResizeObserver(() => {
      measure()
      draw()
    })
    obs.observe(el)
    let visible = false
    function refresh() {
      cancelAnimationFrame(id)
      last = 0
      if (visible && !document.hidden) id = requestAnimationFrame(frame)
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      refresh()
    })
    intersection.observe(el)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      intersection.disconnect()
      obs.disconnect()
      cancelAnimationFrame(id)
    }
  }, [type, text])
  return (
    <>
      <canvas
        tabIndex={0}
        className="surface physics"
        ref={canvas}
        aria-label={
          type ? 'Break the type with a tap or Space' : 'Tap to spawn a shape or press Space'
        }
        onKeyDown={(e) => {
          if ([' ', 'Enter'].includes(e.key)) {
            e.preventDefault()
            command.current?.()
          }
        }}
        onPointerDown={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          command.current?.((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height)
        }}
      />
      <div className="tune kinetics">
        {type && (
          <label>
            Type
            <input
              value={text}
              maxLength={12}
              placeholder="SURIYA"
              onChange={(e) => write(e.target.value)}
            />
          </label>
        )}
        <button className="pill dark" onClick={() => command.current?.()}>
          {type ? (count ? 'Break again' : 'Break type') : 'Spawn object'}
        </button>
        <label>
          Gravity{' '}
          <input
            type="range"
            min={-1}
            max={2}
            step={0.1}
            value={force}
            onChange={(e) => gravity(+e.target.value)}
          />
          <output>{force.toFixed(1)}g</output>
        </label>
      </div>
    </>
  )
}
