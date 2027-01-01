import { effect } from '../app/audio'
import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ArrowUpRight, Download } from 'lucide-react'
import { worlds, useProgress } from '../worlds/progress'
import { useUI } from '../app/store'
import { motionQuery } from '../story/opening'
import { consume } from './lastFrame'
import './ending.css'
export function Encore() {
  const awards = useProgress((s) => s.awards)
  const layer = useRef<HTMLDivElement>(null)
  const [open, set] = useState(true)
  useLayoutEffect(() => {
    const page = document.getElementById('main')!,
      stage = layer.current!
    window.scrollTo(0, 0)
    const hero = page.querySelector<HTMLElement>('.hero h1')!
    const backdrop = Array.from(page.children).filter(
      (e): e is HTMLElement => e instanceof HTMLElement && e !== stage,
    )
    const unlock = () => backdrop.forEach((el) => (el.inert = false))
    const source = consume()
    const motion = matchMedia(motionQuery)
    const done = () => {
      unlock()
      effect('restore')
      set(false)
      if (!useUI.getState().menu) page.focus({ preventScroll: true })
    }
    if (motion.matches || !hero) {
      done()
      return
    }
    backdrop.forEach((el) => (el.inert = true))
    const skip = stage.querySelector('button')!
    skip.focus({ preventScroll: true })
    const paper = stage.querySelector('.shard-bed')!
    const targets = Array.from(
      page.querySelectorAll<HTMLElement>(
        '.hero .fuzz,.hero .role,.hero .hero-actions,.work-bar,.work .tile,.end-note',
      ),
    ).filter((o) => o.getBoundingClientRect().top <= innerHeight + 50)
    const name = hero.getBoundingClientRect()
    const destinations = [name, ...targets.map((el) => el.getBoundingClientRect())]
    const styles = targets.map((el) => [el.style.opacity, el.style.transform])
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.inOut' } })
    const context = gsap.context(() => {
      // The shatter stops on the last frame of the actual fight. Its pieces move
      // to measured destinations as the underlying DOM regains its layout.
      const width = innerWidth,
        height = innerHeight
      const pieces = source ? 30 : 18
      for (let i = 0; i < pieces; i++) {
        const shard = document.createElement('canvas')
        const ctx = shard.getContext('2d')!
        const theta = i * 2.39996,
          rx = Math.cos(theta),
          ry = Math.sin(theta)
        let x = width * (0.5 + 0.34 * rx),
          y = height * (0.5 + 0.32 * ry),
          w = width * 0.12,
          h = w * 0.65
        if (source) {
          const { image, box } = source
          w = box.width / 6
          h = box.height / 5
          const u = i % 6,
            v = Math.floor(i / 6)
          x = box.x + w * u
          y = box.y + h * v
          shard.width = Math.ceil(image.width / 6)
          shard.height = Math.ceil(image.height / 5)
          ctx.drawImage(
            image,
            (image.width * u) / 6,
            (image.height * v) / 5,
            image.width / 6,
            image.height / 5,
            0,
            0,
            shard.width,
            shard.height,
          )
        } else {
          shard.style.background =
            'center/cover url("' + worlds[i % worlds.length].p.cover.src + '")'
        }
        Object.assign(shard.style, {
          left: x + 'px',
          top: y + 'px',
          width: w + 0.5 + 'px',
          height: h + 0.5 + 'px',
        })
        paper.appendChild(shard)
        const dest = destinations[i % destinations.length]
        const start = 0.24 + (i % 6) * 0.022
        const tx = dest.x + dest.width * (0.5 + rx * 0.28) - x - w / 2,
          ty = dest.y + dest.height / 2 - y - h / 2
        tl.to(
          shard,
          {
            duration: 0.54,
            x: rx * width * 0.25,
            y: ry * height * 0.28,
            rotation: rx * 79,
            rotationY: ry * 70,
            scale: 0.8,
            ease: 'power2.out',
          },
          start,
        )
        tl.to(
          shard,
          { duration: 0.87, x: tx, y: ty, rotation: 0, rotationY: 180, opacity: 0, scale: 0.24 },
          start + 0.54,
        )
      }
      tl.to(stage, { backgroundColor: 'rgba(247,247,244,0)', duration: 0.8 }, 0.72)
      // Clip the original name into six moving letter groups. The real heading
      // remains in the layout throughout and is restored before focus returns.
      const titleBox = (
        hero.parentElement!.offsetWidth ? hero.parentElement! : hero.closest('.hero')!
      ).getBoundingClientRect()
      const cuts = [0, 16.2, 34.6, 53.3, 62, 81.5, 100]
      gsap.set(hero, { visibility: 'hidden' })
      for (let i = 0; i < 6; i++) {
        const copy = hero.cloneNode(true) as HTMLElement
        copy.setAttribute('aria-hidden', 'true')
        Object.assign(copy.style, {
          position: 'absolute',
          pointerEvents: 'none',
          visibility: 'visible',
          margin: '0',
          top: name.y - titleBox.y + 'px',
          left: name.x - titleBox.x + 'px',
          width: name.width + 'px',
          clipPath: 'inset(-6% ' + (100 - cuts[i + 1]) + '% -6% ' + cuts[i] + '%)',
        })
        hero.parentElement!.append(copy)
        tl.fromTo(
          copy,
          {
            opacity: 0,
            scale: 0.78,
            x: (i - 3) * width * 0.13,
            y: (i % 2 ? -0.54 : 0.61) * height,
            rotation: (i - 2) * 13,
          },
          { opacity: 1, rotation: 0, x: 0, y: 0, scale: 1, duration: 0.8 },
          1.08 + i * 0.07,
        )
        tl.call(() => copy.remove(), [], 2.33)
      }
      tl.set(hero, { visibility: 'visible' }, 2.33)
      targets.forEach((el, i) =>
        tl.from(
          el,
          {
            y: (i % 2 ? 1 : -1) * height * 0.58,
            x: ((i % 3) - 1) * width * 0.44,
            rotation: ((i % 3) - 1) * 19,
            scale: 0.62,
            opacity: 0,
            duration: 0.8,
            clearProps: 'transform,opacity',
          },
          1.3 + Math.min(0.59, i * 0.074),
        ),
      )
      tl.to(stage, { opacity: 0, duration: 0.2 }, 2.56)
    })
    const clones = Array.from(hero.parentElement!.querySelectorAll('h1[aria-hidden]'))
    // Drive the paused timeline by visible wall time. Dropped frames must not
    // stretch a short cinematic into a long wait on a low-power device.
    let finished = false,
      raf = 0,
      base = 0,
      elapsed = 0
    const finish = () => {
      if (!finished) {
        finished = true
        cancelAnimationFrame(raf)
        tl.progress(1, false)
        clones.forEach((el) => el.remove())
        done()
      }
    }
    const advance = (now: number) => {
      const time = Math.max(0, elapsed + (now - base) / 1000)
      if (time >= tl.duration()) {
        finish()
        return
      }
      tl.time(time, false)
      raf = requestAnimationFrame(advance)
    }
    const sync = () => {
      if (finished) return
      cancelAnimationFrame(raf)
      const now = performance.now()
      if (base) elapsed += (now - base) / 1000
      base = 0
      if (!document.hidden && !useUI.getState().menu) {
        base = now
        raf = requestAnimationFrame(advance)
      }
    }
    const off = useUI.subscribe(sync)
    sync()
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !useUI.getState().menu) finish()
    }
    skip.addEventListener('click', finish)
    window.addEventListener('keydown', esc)
    window.addEventListener('resize', finish)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', finish)
    return () => {
      off()
      window.removeEventListener('keydown', esc)
      window.removeEventListener('resize', finish)
      document.removeEventListener('visibilitychange', sync)
      motion.removeEventListener('change', finish)
      cancelAnimationFrame(raf)
      skip.removeEventListener('click', finish)
      unlock()
      tl.kill()
      context.revert()
      targets.forEach((el, i) => {
        ;[el.style.opacity, el.style.transform] = styles[i]
      })
      clones.forEach((el) => el.remove())
      paper.replaceChildren()
    }
  }, [])
  return (
    <>
      <div className="wrap end-note">
        <div>
          <span className="return-pixel" aria-hidden="true" /> <strong>Portfolio restored.</strong>{' '}
          <span>
            {awards.length} of {worlds.length} fragments
          </span>
        </div>
        <div>
          <a className="pill dark" href="#poster">
            <Download size={18} />
            Your poster
          </a>
          <a className="pill" href="#contact">
            Get in touch <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
      {open && (
        <div className="restore" ref={layer}>
          <div className="shard-bed" aria-hidden="true" />
          <button className="pill dark">Skip finale</button>
        </div>
      )}
    </>
  )
}
