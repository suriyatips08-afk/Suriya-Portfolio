import { useEffect, useState, useRef, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X, ZoomIn, Play } from 'lucide-react'
import { Modal } from '../app/Chrome'
import { useUI } from '../app/store'
import type { Project, Frame } from '../content/projects'
import { media } from '../content/profile'
import { type Shot, clock } from './footage'

export function Part({
  label,
  title,
  body,
  children,
}: {
  label: string
  title: string
  body?: string
  children?: ReactNode
}) {
  return (
    <section className="study-part" tabIndex={-1} data-chapter={label} aria-label={label}>
      <div className="part-head">
        <p className="mono">{label}</p>
        <div>
          <h2>{title}</h2>
          {body && <p>{body}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}
export function Notes({ rows }: { rows: string[][] }) {
  return (
    <div className="study-notes">
      {rows.map(([title, body]) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  )
}

function Viewer({
  frames,
  selected,
  select,
}: {
  frames: Frame[]
  selected: number | null
  select: (i: number | null) => void
}) {
  const advance = (n: number) => select(((selected ?? 0) + n + frames.length) % frames.length)
  useEffect(() => {
    if (selected === null) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      advance(e.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [selected])
  if (selected === null) return null
  return (
    <Modal name="Image viewer" className="viewer" close={() => select(null)}>
      <div className="viewer-tools">
        <span className="mono">
          {selected + 1} / {frames.length}
        </span>
        <button className="icon" aria-label="Previous image" onClick={() => advance(-1)}>
          <ChevronLeft />
        </button>
        <button className="icon" aria-label="Next image" onClick={() => advance(1)}>
          <ChevronRight />
        </button>
        <button className="icon" aria-label="Close image" onClick={() => select(null)}>
          <X />
        </button>
      </div>
      <img src={frames[selected].src} alt={frames[selected].alt} />
      <p aria-live="polite">{frames[selected].alt}</p>
    </Modal>
  )
}
export function Gallery({
  frames,
  labels,
  kind = '',
}: {
  frames: Frame[]
  labels?: string[]
  kind?: string
}) {
  const [selected, select] = useState<number | null>(null)
  return (
    <>
      <div className={'proofs ' + kind}>
        {frames.map((frame, i) => (
          <figure key={frame.src}>
            <button aria-label={'Enlarge ' + frame.alt} onClick={() => select(i)}>
              <img loading="lazy" src={frame.src} alt={frame.alt} />
              <span>
                <ZoomIn size={18} />
              </span>
            </button>
            <figcaption>{labels?.[i] || frame.alt}</figcaption>
          </figure>
        ))}
      </div>
      <Viewer frames={frames} selected={selected} select={select} />
    </>
  )
}

export function Reader({
  frames,
  notes,
  kind,
}: {
  frames: Frame[]
  notes: string[][]
  kind: string
}) {
  const [active, set] = useState(0)
  const [selected, select] = useState<number | null>(null)
  const frame = frames[active]
  const panel = useRef<HTMLDivElement>(null)
  function pick(index: number) {
    set(index)
    const el = panel.current!
    const top =
      el.closest('article')?.querySelector('.study-index')?.getBoundingClientRect().bottom ?? 0
    if (
      matchMedia('(max-width: 860px)').matches &&
      el.getBoundingClientRect().top < top &&
      window.innerHeight - top > 460
    )
      el.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  return (
    <>
      <div ref={panel} className={'study-reader ' + kind}>
        <div className="reader-text">
          <div className="reader-tabs" role="group" aria-label="Choose a view">
            {notes.map(([title], i) => (
              <button aria-pressed={active === i} onClick={() => pick(i)} key={title}>
                {title}
              </button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <h3>{notes[active][1]}</h3>
            <p>{notes[active][2]}</p>
            {notes[active][3] && <p>{notes[active][3]}</p>}
          </div>
        </div>
        <button
          className="reader-art"
          onClick={() => select(active)}
          aria-label={'Enlarge ' + frame.alt}
        >
          <img key={frame.src} src={frame.src} alt={frame.alt} loading="lazy" />
          <span>
            <ZoomIn size={20} />
          </span>
        </button>
      </div>
      <Viewer frames={frames} selected={selected} select={select} />
    </>
  )
}

export function Film({ project: p, shots }: { project: Project; shots?: Shot[] }) {
  const video = useRef<HTMLVideoElement>(null)
  const sound = useUI((s) => s.sound)
  const [index, set] = useState(0)
  const [started, start] = useState(false)
  const [error, fail] = useState(false)
  const cue = shots?.[index]
  const remote = p.film!.url.startsWith('https://')
  useEffect(() => {
    if (!sound && video.current) video.current.muted = true
  }, [sound])
  function play() {
    const el = video.current!
    if (!el.src) el.src = p.film!.url
    el.muted = !sound
    el.controls = true
    el.currentTime = index === 0 ? 0 : (cue?.time ?? 0)
    start(true)
    el.play().catch((err) => {
      if (err.name !== 'AbortError') fail(true)
    })
  }
  function jump(i: number) {
    video.current?.pause()
    set(i)
    start(false)
  }
  const poster =
    cue?.src || (p.slug === 'sanamahis-blade' ? media('sanamahis-blade.webp') : p.cover.src)
  return (
    <div className={'screening ' + (shots ? 'with-reel' : '')}>
      <div>
        <div className={'movie ' + p.slug}>
          {error ? (
            <p>
              Playback is unavailable here.{' '}
              <a
                href={p.resource && remote ? p.resource.href : p.film!.url}
                target="_blank"
                rel="noopener"
              >
                Open the original video
              </a>
            </p>
          ) : (
            <>
              <video
                ref={video}
                playsInline
                preload="none"
                aria-label={p.title + ' video'}
                hidden={!started}
                onEnded={() => {
                  start(false)
                  set(0)
                }}
                onError={() => fail(true)}
              />
              {!started && (
                <>
                  <img
                    className="film-still"
                    loading="lazy"
                    src={poster}
                    alt={cue?.alt || p.film!.text}
                  />
                  <button
                    className="play"
                    onClick={play}
                    aria-label={
                      'Play ' +
                      p.title +
                      ' video' +
                      (index && cue ? ' from ' + clock(cue.time) : '')
                    }
                  >
                    <span>
                      <Play fill="currentColor" size={22} />
                    </span>
                  </button>
                </>
              )}
            </>
          )}
        </div>
        {(remote || !shots) && <p className="film-note">{p.film!.text}</p>}
      </div>
      {shots && cue && (
        <div className="reel-copy">
          <p className="mono">{clock(cue.time)} · Film still</p>
          <div aria-live="polite" aria-atomic="true">
            <h3>{cue.name}</h3>
            <p>{cue.note}</p>
          </div>
          <button className="pill dark" onClick={play} disabled={error}>
            <Play size={15} fill="currentColor" />
            {index === 0 ? 'Play full film' : 'Play from ' + clock(cue.time)}
          </button>
          {index !== 0 && (
            <button className="text-button" onClick={() => jump(0)}>
              Back to start
            </button>
          )}
        </div>
      )}
      {shots && (
        <div className="filmstrip" role="group" aria-label="Browse film stills">
          {shots.map((f, i) => (
            <button
              key={f.src}
              aria-label={'View ' + f.name + ' at ' + clock(f.time)}
              aria-pressed={i === index}
              onClick={() => jump(i)}
            >
              <img src={f.src} alt="" loading="lazy" />
              <span className="mono">{clock(f.time)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
