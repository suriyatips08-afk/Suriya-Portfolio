import { bonus, stamp } from '../worlds/brandRoutes'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, FileText, Link as Chain, Play } from 'lucide-react'
import { caseLink, portfolio, projects, type Project } from '../content/projects'
import { media } from '../content/profile'
import { visit } from '../app/visits'
import { worlds, water, useProgress, upcoming, gameLink } from '../worlds/progress'
import { canEnter } from '../story/opening'
import { studies } from '../studies/Studies'
import './case.css'

function Share() {
  const shareUrl = location.href.split('#')[0].split('?')[0] + location.hash
  // A local path is private to this machine and cannot be shared.
  if (location.protocol === 'file:')
    return <a href="mailto:suriyanatesh0406@gmail.com">Email Suriya</a>
  return <CopyCase url={shareUrl} />
}
function CopyCase({ url: shareUrl }: { url: string }) {
  const [state, set] = useState<'idle' | 'copied' | 'manual'>('idle')
  useEffect(() => {
    if (state !== 'copied') return
    const timer = setTimeout(() => set('idle'), 2300)
    return () => clearTimeout(timer)
  }, [state])
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      set('copied')
    } catch {
      set('manual')
    }
  }
  return state === 'manual' ? (
    <input
      className="manual-url"
      aria-label="Project link"
      readOnly
      value={shareUrl}
      onFocus={(e) => e.currentTarget.select()}
      autoFocus
    />
  ) : (
    <button className="copy-case" onClick={copy} aria-live="polite">
      {state === 'copied' ? <Check size={17} /> : <Copy size={16} />}
      {state === 'copied' ? 'Copied' : 'Copy link'}
    </button>
  )
}

function LeadArt({ p }: { p: Project }) {
  const heroPhones =
    p.slug === 'paypal-redesign' ? [2, 0, 1] : p.slug === 'zenon' ? [2, 0, 11] : null
  const still =
    p.slug === 'requiem-for-the-endgame'
      ? { src: media('cut-43.webp'), alt: 'The two players face each other over a green table.' }
      : p.slug === 'colonial-parkway'
        ? p.gallery![5]
        : p.cover
  return (
    <div className={'lead-art art-' + p.slug}>
      {heroPhones ? (
        <>
          {heroPhones.map((i) => (
            <img key={i} alt={p.gallery![i].alt} src={p.gallery![i].src} />
          ))}
        </>
      ) : (
        <img src={still.src} alt={still.alt} />
      )}
    </div>
  )
}
function go(n: HTMLElement) {
  n.focus({ preventScroll: true })
  n.scrollIntoView({ block: 'start', behavior: 'instant' })
}
function Index({ article }: { article: React.RefObject<HTMLElement> }) {
  const nav = useRef<HTMLElement>(null)
  const [names, set] = useState<string[]>([])
  const [active, mark] = useState(0)
  useEffect(() => {
    const nodes = Array.from(article.current!.querySelectorAll<HTMLElement>('[data-chapter]'))
    set(nodes.map((n) => n.dataset.chapter!))
    let raf = 0
    const measure = () => {
      raf = 0
      const start = nav.current!.getBoundingClientRect().bottom + Math.min(120, innerHeight * 0.16)
      let current = 0
      for (let i = 0; i < nodes.length; i++)
        if (nodes[i].getBoundingClientRect().top <= start) current = i
      mark(current)
    }
    const watch = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    const resize = new ResizeObserver(watch)
    resize.observe(article.current!)
    window.addEventListener('scroll', watch, { passive: true })
    watch()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', watch)
      resize.disconnect()
    }
  }, [article])
  useEffect(() => {
    const rail = nav.current!
    const btn = rail.querySelector<HTMLElement>('button[aria-current]')
    if (btn && rail.scrollWidth > rail.clientWidth)
      rail.scrollLeft =
        rail.scrollLeft +
        btn.getBoundingClientRect().left -
        rail.getBoundingClientRect().left -
        (rail.clientWidth - btn.offsetWidth) / 2
  }, [active, names])
  return (
    <nav className="study-index" ref={nav} aria-label="Case study sections">
      {names.map((n, i) => (
        <button
          key={n}
          aria-current={active === i ? 'location' : undefined}
          onClick={() => go(article.current!.querySelectorAll<HTMLElement>('[data-chapter]')[i])}
        >
          {n}
        </button>
      ))}
    </nav>
  )
}
export default function Case({
  project: p,
  fromVoid,
  fromArcade,
}: {
  project: Project
  fromVoid?: boolean
  fromArcade?: boolean
}) {
  const awards = useProgress((state) => state.awards)
  const award = awards.find((a) => a.slug === p.slug)
  const world = worlds[projects.indexOf(p)]
  const onward = world && upcoming(p, awards)
  const flat = !!fromArcade || !canEnter()
  const article = useRef<HTMLElement>(null)
  const sequence = fromVoid && world ? projects : portfolio
  const next = sequence[(sequence.indexOf(p) + 1) % sequence.length]
  const brand = bonus.find((w) => w.p === p)
  const Content = studies[p.slug]
  const returnToHub = fromVoid
  const back = returnToHub ? (flat ? '#arcade' : '#void') : '#work'
  const title = returnToHub ? 'Back to the Void' : 'All work'
  const pdf = p.resource?.href.endsWith('.pdf')
  const short: Record<string, string> = {
    'paypal-redesign': 'Case study PDF',
    'sanamahis-blade': 'View in Figma',
    zenon: 'View on Behance',
    'colonial-parkway': 'Storyboard PDF',
    'requiem-for-the-endgame': 'Original film',
  }
  useEffect(() => {
    visit(p.slug)
  }, [p.slug])
  return (
    <main className={'wrap case study study-' + p.slug} id="case" tabIndex={-1}>
      <div className="study-top">
        <a href={back}>{title}</a>
        <Share />
      </div>
      {brand && stamp(p) && (
        <div className="fragment-line" style={{ '--gem': 'var(--accent)' } as React.CSSProperties}>
          <div role="status">
            <i aria-hidden="true" />
            {brand.fragment} · {stamp(p) === 'won' ? 'Completed' : 'Skipped'}
          </div>
          <a href="#brands">All brand worlds ↗</a>
        </div>
      )}
      {award && (
        <div className="fragment-line" style={{ '--gem': world.color } as React.CSSProperties}>
          <div role="status">
            <i aria-hidden="true" />
            <span>
              {award.fragment} <small>Design fragment collected · {awards.length}/6</small>
            </span>
          </div>
          <div>
            <a href={gameLink(world, flat, award.route === 'completed')}>
              {award.route === 'completed' ? world.alternate + ' · up to 12s' : 'Play again'}
            </a>
            {fromVoid && onward && (
              <a href={flat ? onward.arcade : onward.dock}>Continue to {onward.p.title}</a>
            )}
            {fromVoid && !onward && <a href="#inside">All six collected · Inside my head</a>}
          </div>
        </div>
      )}
      <article ref={article}>
        <header className="study-lead">
          <div className="lead-text">
            <p className="mono">
              {p.type} <span>/</span> {p.year || 'Concept'}
            </p>
            <h1>
              {p.title}
              <span aria-hidden="true"></span>
            </h1>
            <p className="standfirst">{p.summary}</p>
            <dl>
              <div>
                <dt>{brand ? (p.slug === 'rooh-afza' ? 'Team' : 'Product') : 'My role'}</dt>
                <dd>{p.role}</dd>
              </div>
              <div>
                <dt>{brand ? 'Scope' : 'Tools'}</dt>
                <dd>{p.tools.join(', ')}</dd>
              </div>
            </dl>
            <div className="lead-actions">
              {p.slug === 'zenon' && (
                <button
                  className="pill dark"
                  onClick={() => go(article.current!.querySelector('[data-chapter="Onboarding"]')!)}
                >
                  View screens
                </button>
              )}
              {p.film && (
                <button
                  className="pill dark"
                  onClick={() =>
                    go(article.current!.querySelector('.screening')!.closest('section')!)
                  }
                >
                  <Play fill="currentColor" size={15} />
                  {p.slug === 'paypal-redesign'
                    ? 'Walkthrough'
                    : p.slug === 'sanamahis-blade'
                      ? 'Title sequence'
                      : 'Watch film'}
                </button>
              )}
              {world ? (
                <a className="pill" href={gameLink(world, flat)}>
                  {p === water
                    ? award
                      ? 'Replay dive'
                      : 'Play the reef'
                    : award
                      ? 'Replay world'
                      : 'Play world'}
                </a>
              ) : (
                brand && (
                  <a className="pill dark" href={brand.url}>
                    Play {brand.name}
                  </a>
                )
              )}
              {p.resource && (
                <a
                  href={p.resource.href}
                  target="_blank"
                  rel="noopener"
                  className={'pill' + (!p.film && p.slug !== 'zenon' ? ' dark' : '')}
                  aria-label={p.resource.label}
                >
                  {pdf ? <FileText size={17} /> : <Chain size={17} />}
                  {short[p.slug]}
                </a>
              )}
            </div>
          </div>
          <LeadArt p={p} />
        </header>
        <Index article={article} />
        <Content p={p} />
      </article>
      <nav className="case-end" aria-label="More projects">
        <a href={back} className="pill">
          {title}
        </a>
        <a href={caseLink(next)} className="next-work">
          <span className="mono">Next project</span>
          {next.title}
        </a>
      </nav>
    </main>
  )
}
