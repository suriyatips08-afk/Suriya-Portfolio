import { bonus } from '../worlds/brandRoutes'
import { chapters } from '../closing/routes'
import { useLayoutEffect, useEffect, useRef, useState, type ReactNode } from 'react'
import { Command, Download, FileText, Search, X } from 'lucide-react'
import { profile } from '../content/profile'
import { caseLink, portfolio as projects } from '../content/projects'
import { useUI } from './store'
import { canEnter } from '../story/opening'
import { worlds } from '../worlds/progress'

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 40 40" aria-hidden="true">
      {[0, 45, 90, 135].map((d) => (
        <rect
          key={d}
          x="16"
          width="8"
          height="40"
          fill="currentColor"
          transform={'rotate(' + d + ' 20 20)'}
        />
      ))}
    </svg>
  )
}
export function Resume() {
  return (
    <a
      className="pill resume"
      href={profile.resume}
      target="_blank"
      rel="noopener"
      aria-label="Open résumé PDF"
    >
      <FileText size={18} /> Résumé
    </a>
  )
}
export function Header({ intro }: { intro: boolean }) {
  const { sound, unavailable, toggle, menu, setMenu } = useUI()
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const viewer = document.querySelector<HTMLDialogElement>('.viewer[open]')
        if (viewer) viewer.dispatchEvent(new Event('cancel'))
        setMenu(!useUI.getState().menu)
      }
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  }, [setMenu])
  return (
    <>
      <a
        className="skip"
        href={intro ? '#work' : '#main'}
        onClick={(e) => {
          if (intro) return
          e.preventDefault()
          document.querySelector<HTMLElement>('main:not([hidden])')?.focus()
        }}
      >
        Skip to content
      </a>
      <header className="bar">
        <div className="wrap bar-inner">
          <a className="brand" href="#top">
            <Mark />
            <span>{profile.name}</span>
          </a>
          <nav aria-label="Main">
            <a href="#work">Work</a>
            <a href="#about">About</a>
            <a href="#lab">Lab</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="actions">
            <button
              className="sound"
              onClick={toggle}
              aria-pressed={sound}
              aria-label={unavailable ? 'Sound unavailable' : 'Sound'}
              title={unavailable ? 'Audio unavailable' : 'Toggle music and sound effects'}
            >
              <span className="wave" aria-hidden="true">
                {[5, 12, 19, 9, 15, 6].map((n, i) => (
                  <i key={i} style={{ height: n }} />
                ))}
              </span>
              <span>{unavailable ? 'Unavailable' : sound ? 'Sound on' : 'Sound off'}</span>
            </button>
            <button
              className="pill dark menu"
              aria-label="Menu"
              aria-keyshortcuts="Meta+k Control+k"
              aria-haspopup="dialog"
              aria-expanded={menu}
              onClick={() => setMenu(true)}
            >
              Menu{' '}
              <kbd>
                {/Mac|iPhone|iPad/.test(navigator.platform) ? (
                  <Command aria-hidden="true" size={14} />
                ) : (
                  'Ctrl+'
                )}
                K
              </kbd>
            </button>
          </div>
        </div>
      </header>
      {menu && <Commands />}
    </>
  )
}

export function Modal({
  name,
  className,
  close,
  children,
}: {
  name: string
  className: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    if (!matchMedia('(pointer: coarse)').matches) el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={name}
      className={className}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>{children}</div>
    </dialog>
  )
}

const sections = [
  ['Work', 'work'],
  ['About', 'about'],
  ['Experience', 'experience'],
  ['Education', 'education'],
  ['Skills', 'skills'],
  ['Lab', 'lab'],
  ['Contact', 'contact'],
]
const menuItems = [
  ...sections.map(([title, id]) => ({ title, href: '#' + id, kind: 'Section', detail: '' })),
  ...projects.map((p) => ({ title: p.title, href: caseLink(p), kind: 'Project', detail: p.type })),
  { title: 'Résumé', href: profile.resume, kind: 'PDF', detail: 'CV' },
  { title: 'PayPal case study', href: projects[0].resource!.href, kind: 'PDF', detail: '' },
]
function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'\s/]/g, '')
}
function Commands() {
  const close = () => useUI.getState().setMenu(false)
  const [q, query] = useState('')
  const [idx, select] = useState(0)
  const options = [...menuItems]
  const can3d = canEnter()
  const flat = location.hash.startsWith('#arcade') || !can3d
  if (!document.querySelector('.void-stage:not([inert]),.arcade'))
    options.unshift({
      title: 'Play game',
      kind: 'Play',
      href: '#play',
      detail: 'The Void Fuzz portals',
    })
  if (can3d && location.hash !== '#arcade')
    options.push({
      title: 'Play in 2D',
      kind: 'Play',
      href: '#arcade',
      detail: 'The Void compatibility mode',
    })
  if (can3d && flat)
    options.push({ title: 'Play in 3D', kind: 'Play', href: '#void', detail: 'The Void' })
  options.push({ title: 'Brand worlds', href: '#brands', kind: 'Play', detail: 'Packaging' })
  for (const w of bonus)
    options.push({ title: w.p.title, href: w.url, kind: 'Play', detail: w.name })
  for (const w of worlds) {
    const href = flat ? w.arcade : w.route
    if (location.hash !== href)
      options.push({ title: w.p.title, href, kind: 'Play', detail: w.game + ' ' + w.fragment })
  }
  if (can3d && !document.querySelector('.trap'))
    options.push({ title: 'Replay intro', kind: 'Story', href: '#intro', detail: 'Fuzz' })
  options.push(
    ...chapters.map(({ label, hash, detail }, i) => ({
      title:
        i === 0
          ? 'Inside my head'
          : label === 'Lab'
            ? 'Physics lab'
            : label === 'Skills'
              ? 'Skill constellation'
              : label,
      kind: 'Story',
      href: hash,
      detail,
    })),
    {
      title: 'The Generic Template',
      kind: 'Boss',
      href: '#boss',
      detail: 'Colour grid project pieces',
    },
    { title: 'Finale', kind: 'Story', href: '#finale', detail: 'Reassemble' },
    { title: 'Your poster', kind: 'PNG', href: '#poster', detail: 'Download print fragments' },
  )
  const results = options.filter((it) =>
    normalize(it.title + it.kind + it.detail).includes(normalize(q)),
  )
  const links = useRef<HTMLDivElement>(null)
  return (
    <Modal name="Portfolio menu" className="commands" close={close}>
      <div className="search" tabIndex={-1} autoFocus={matchMedia('(pointer: coarse)').matches}>
        <Search aria-hidden="true" size={21} />
        <input
          aria-label="Search sections and projects"
          aria-controls="menu-results"
          type="search"
          autoComplete="off"
          placeholder="Quick search"
          value={q}
          onChange={(e) => {
            query(e.target.value)
            select(0)
            links.current?.scrollTo(0, 0)
          }}
          onKeyDown={(e) => {
            if (!results.length) return
            if (e.key === 'Enter') {
              e.preventDefault()
              links.current?.querySelectorAll('a')[idx]?.click()
            }
            if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
              e.preventDefault()
              const next =
                (idx + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
              select(next)
              links.current?.children[next]?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
        <button className="icon" onClick={close} aria-label="Close menu">
          <X />
        </button>
      </div>
      <div id="menu-results" className="matches" ref={links}>
        {results.map((it, i) => (
          <a
            key={it.href}
            href={it.href}
            target={it.kind === 'PDF' ? '_blank' : undefined}
            rel="noopener"
            className={idx === i ? 'highlight' : ''}
            onClick={() => {
              if (it.href === location.hash && it.kind === 'Project') window.scrollTo(0, 0)
              close()
            }}
            onFocus={() => select(i)}
            onPointerMove={() => select(i)}
          >
            {it.title}
            <small>{it.kind}</small>
          </a>
        ))}
        {!results.length && <p>No matches. Try a project name or section.</p>}
      </div>
      <div className="menu-note mono" role="status">
        {results.length ? results[idx]?.title : 'No results'} · Esc to close
      </div>
    </Modal>
  )
}

export function Footer() {
  return (
    <footer className="wrap">
      <a href="#top" className="brand">
        <Mark />
        {profile.name}
      </a>
      <a href={profile.resume} download="Suriya_Nateshkhanna_Resume.pdf" className="download">
        <Download size={17} /> Résumé
      </a>
      <a href="#play">Play game</a>
      {canEnter() && (
        <>
          <a className="replay" href="#intro">
            Replay intro
          </a>
        </>
      )}
      <a href="#poster">Your poster</a>
      <a href="#top">Back to top</a>
    </footer>
  )
}
