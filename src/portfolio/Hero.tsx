import { useEffect, useRef, useState } from 'react'
import { Globe, Gamepad2 } from 'lucide-react'
import { media, profile } from '../content/profile'
import { Resume } from '../app/Chrome'

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour12: true,
  hour: '2-digit',
  minute: '2-digit',
})
function LocalTime() {
  const [now, set] = useState(new Date())
  useEffect(() => {
    const update = () => {
      if (!document.hidden) set(new Date())
    }
    const timer = setInterval(update, 10000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return (
    <span className="place mono">
      <Globe size={19} /> Pune, India <time dateTime={now.toISOString()}>{clock.format(now)}</time>
    </span>
  )
}

// The flat portfolio keeps the original interactive WebP. No WebGL is required.
function Fuzz() {
  const ball = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const el = ball.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    const look = (e: PointerEvent) => {
      if (raf || motion.matches || document.hidden || document.querySelector('dialog[open]')) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const r = el.getBoundingClientRect()
        if (!r.width || r.bottom < 0) return
        const x = e.clientX - r.left - r.width * 0.45,
          y = e.clientY - r.top - r.height * 0.47
        const d = Math.max(150, Math.hypot(x, y))
        el.style.setProperty('--x', (x / d) * 36 + '%')
        el.style.setProperty('--y', (y / d) * 42 + '%')
      })
    }
    document.addEventListener('pointermove', look, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('pointermove', look)
    }
  }, [])
  const bounce = () => {
    const el = ball.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.toggle('look')
      return
    }
    const art = el.querySelector('.fur')!
    if (art.getAnimations().length) return
    art.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.12,.82)', offset: 0.16 },
        { transform: 'translateY(-17%) rotate(-12deg) scale(.96,1.04)', offset: 0.45 },
        { transform: 'scale(1.09,.89)', offset: 0.78 },
        { transform: 'none' },
      ],
      { duration: 800, easing: 'cubic-bezier(.28,.65,.42,1)' },
    )
  }
  return (
    <button className="fuzz" ref={ball} aria-label="Play with Fuzz" onClick={bounce}>
      <span className="fur">
        <img src={media('fuzz.webp')} alt="" width="1420" height="1420" draggable="false" />
        <span className="eyes">
          <i />
          <i />
        </span>
      </span>
      <svg className="rays" viewBox="0 0 58 52" fill="none" aria-hidden="true">
        <path
          d="M6 27Q8 12 12 4M23 31Q31 18 42 10M32 46Q44 40 54 40"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

export function Hero() {
  return (
    <section className="hero wrap" aria-label="Introduction">
      <div className="name-block">
        <h1 aria-label={profile.name}>
          <svg viewBox="0 0 1010 220" aria-hidden="true">
            <text x="-10" y="209" textLength="1011" lengthAdjust="spacingAndGlyphs">
              SURIYA
            </text>
          </svg>
        </h1>
        <div className="role">
          <p>
            UI/UX <span>&amp;</span> Game Designer
          </p>
          <LocalTime />
        </div>
      </div>
      <Fuzz />
      <div className="hero-actions">
        <a className="pill dark play-game" href="#play">
          <Gamepad2 size={19} />
          Play game
        </a>
        <Resume />
      </div>
    </section>
  )
}
