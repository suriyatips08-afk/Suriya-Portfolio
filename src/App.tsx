import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react'
import { lazy, Suspense } from 'react'
import { closing, posterRoute } from './closing/routes'
import { Encore } from './closing/Encore'
import { brandWorld } from './worlds/brandRoutes'
const BrandGames = lazy(() => import('./worlds/BrandGames'))
const Arcade = lazy(() => import('./void/Arcade'))
const Inside = lazy(() => import('./closing/Inside'))
const Boss = lazy(() => import('./closing/Boss'))
const Poster = lazy(() => import('./closing/Poster'))
import { Header, Footer } from './app/Chrome'
import { Hero } from './portfolio/Hero'
import { Work } from './portfolio/Work'
import { About } from './portfolio/About'
import { Contact } from './portfolio/Contact'
import Case from './portfolio/Case'
import { profile } from './content/profile'
import { portfolio as projects, caseLink } from './content/projects'
import { useUI, useSoundstage } from './app/store'
import './style.css'
import Trap from './story/Trap'
import { canEnter, requested, motionQuery } from './story/opening'

import Lab from './portfolio/Lab'
import Void from './void/Void'
import { World } from './worlds/World'
import { matchWorld, dockIndex } from './worlds/progress'
function replaceHash(hash: string) {
  try {
    history.replaceState(history.state, '', hash)
  } catch {
    if (location.hash !== hash) location.replace(hash)
  }
}
const isWorld = (hash: string) => !!matchWorld(hash)
const current = () => {
  const path = location.hash || '#top'
  if (path === '#play') {
    const start = canEnter() ? '#void' : '#arcade'
    replaceHash(start)
    return start
  }
  // Old 3D hub bookmarks should still reach the game on PCs with no WebGL.
  if (
    (path === '#void' || dockIndex(path) >= 0) &&
    !matchMedia(motionQuery).matches &&
    !canEnter()
  ) {
    replaceHash('#arcade')
    return '#arcade'
  }
  const w = matchWorld(path)
  if (w && !path.startsWith('#arcade/') && !canEnter()) {
    replaceHash(w.study)
    return w.study
  }
  return path
}
const isHub = (hash: string) => (hash === '#void' || dockIndex(hash) >= 0) && canEnter()
export default function App() {
  const [intro, open] = useState(requested)
  const [hash, route] = useState(() => (intro ? '#intro' : current()))
  const diving = matchWorld(hash)
  const end = closing(hash)
  const arcade = hash === '#arcade'
  const flat = arcade || hash.startsWith('#arcade/')
  const extra = brandWorld(diving)
  const studio = !!extra || hash === '#brands'
  const story = end || !!diving || arcade || studio
  useSoundstage(intro ? '#intro' : hash)
  const [hub, play] = useState(() => !intro && isHub(hash))
  const [warm, preload] = useState(false)
  const [inStory, setInStory] = useState<'3d' | '2d' | false>(false)
  const [mounted, mount] = useState(
    !intro && !hub && !story && !projects.some((p) => caseLink(p) === hash),
  )
  const prepare = useCallback(() => preload(true), [])
  const arrive = useCallback(() => {
    replaceHash('#void')
    route('#void')
    play(true)
    open(false)
    preload(false)
  }, [])
  const finish = useCallback(() => {
    if (!location.hash || location.hash === '#intro' || isHub(location.hash)) replaceHash('#top')
    preload(false)
    play(false)
    setInStory(false)
    route('#top')
    mount(true)
    open(false)
  }, [])
  const project = projects.find((p) => caseLink(p) === hash)
  const previous = useRef<string>()
  const posterBack = useRef('#top')
  useEffect(() => {
    const navigate = (e: HashChangeEvent) => {
      if (location.hash === posterRoute) {
        const source = new URL(e.oldURL).hash
        posterBack.current = ['#contact', '#finale', '#work', '#lab', '#about'].includes(source)
          ? source
          : '#top'
      }
      useUI.getState().setMenu(false)
      const next = current()
      const go = (!location.hash || next === '#intro') && canEnter()
      const nextHub = isHub(next)
      preload(false)
      play(nextHub)
      if (
        !go &&
        !nextHub &&
        !isWorld(next) &&
        next !== '#brands' &&
        next !== '#arcade' &&
        !closing(next) &&
        !projects.some((p) => caseLink(p) === next)
      )
        mount(true)
      if (next.startsWith('#work/')) setInStory(flat ? '2d' : hub || diving ? '3d' : inStory)
      else setInStory(false)
      open(go)
      route(next)
    }
    const esc = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        current().startsWith('#work/') &&
        !document.querySelector('dialog[open]')
      )
        location.hash = inStory === '2d' ? 'arcade' : inStory ? 'void' : 'work'
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', esc)
    }
  }, [intro, hub, story, inStory, flat, diving])
  useLayoutEffect(() => {
    document.title = studio
      ? (extra?.game ?? 'Brand worlds') + ' — ' + profile.name
      : end
        ? (hash === '#boss' ? 'The Generic Template' : 'Inside my head') + ' — ' + profile.name
        : diving
          ? diving.p.title + ' · ' + diving.game + ' — ' + profile.name
          : hub || arcade
            ? 'The Void — ' + profile.name
            : project
              ? project.title + ' — ' + profile.name
              : profile.name + ' — ' + profile.role
    const page = document.getElementById('main')
    if (page) page.inert = intro || hub || story
    if (intro || hub || story) {
      window.scrollTo(0, 0)
      return
    }
    if (project) {
      previous.current = project.slug
      window.scrollTo(0, 0)
      document.getElementById('case')?.focus({ preventScroll: true })
      return
    }
    if (hash === posterRoute) return
    if (hash === '#finale') {
      window.scrollTo(0, 0)
      return
    }
    const id = hash === '#timeline' ? 'experience' : hash.slice(1)
    const target = document.getElementById(id)
    const back =
      id === 'work' && previous.current ? document.getElementById('tile-' + previous.current) : null
    if (back) {
      back.focus({ preventScroll: true })
      back.scrollIntoView({ block: 'start' })
    } else if (id === 'top' || !target) {
      window.scrollTo(0, 0)
      if (hash === '#top' && location.hash)
        document.getElementById('main')?.focus({ preventScroll: true })
    } else {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
    previous.current = undefined
  }, [hash, project, intro, mounted, hub, story, diving])
  return (
    <>
      <Header intro={intro || hub || story} />
      {end && (
        <Suspense
          fallback={
            <main className="wrap" role="status">
              Preparing the stage…
            </main>
          }
        >
          {hash === '#boss' ? <Boss /> : <Inside hash={hash} />}
        </Suspense>
      )}
      {hash === posterRoute && (
        <Suspense fallback={null}>
          <Poster back={posterBack.current} />
        </Suspense>
      )}
      {studio && (
        <Suspense
          fallback={
            <main className="wrap" role="status">
              Opening brand worlds…
            </main>
          }
        >
          <BrandGames key={hash} world={extra} flat={flat} second={hash.endsWith('/second-take')} />
        </Suspense>
      )}
      {arcade && (
        <Suspense
          fallback={
            <main className="wrap" role="status">
              Opening the game…
            </main>
          }
        >
          <Arcade />
        </Suspense>
      )}
      {diving && !extra && (
        <World key={hash} world={diving} flat={flat} second={hash.endsWith('/second-take')} />
      )}
      {(hub || warm) && <Void active={hub} finish={finish} onward={dockIndex(hash)} />}
      {intro && <Trap finish={finish} prepare={prepare} arrive={arrive} />}
      {mounted && (
        <main id="main" tabIndex={-1} hidden={!!project || hub || intro || story}>
          <Hero />
          {(hash === '#finale' || (hash === posterRoute && posterBack.current === '#finale')) && (
            <Encore />
          )}
          <Work />
          <About />
          <Lab />
          <Contact />
        </main>
      )}
      {project && (
        <Case
          key={project.slug}
          project={project}
          fromVoid={!!inStory}
          fromArcade={inStory === '2d'}
        />
      )}
      {!intro && !hub && !story && <Footer />}
    </>
  )
}
