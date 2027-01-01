import { create } from 'zustand'
import { projects, caseLink, type Project } from '../content/projects'

const identities = [
  ['Hierarchy', 'Magnetic rail', 'Try Receive', '#85cdff'],
  ['Priority', 'Balance exercise', 'Shift the weight', '#a1f379'],
  ['Scale', 'Through the fence', 'Moonlit clearing', '#ffda9e'],
  ['Continuity', 'Ink bridge', 'Bend the trail', '#f4f4ee'],
  ['Contrast', 'Reef dive', 'Second take', '#a6eee9'],
  ['Timing', 'Rewind the cut', 'Longer hold', '#f4d37c'],
  ['Identity', 'Rose window', 'Realign the rose', '#fb7796'],
  ['Balance', 'Counterweight', 'Shift the load', '#56dfce'],
  ['Rhythm', 'Mango shuffle', 'Reshuffle', '#ffc330'],
]
export const worlds = projects.map((p, index) => {
  const [fragment, game, alternate, color] = identities[index]
  const route = '#world/' + p.slug
  return {
    p,
    index,
    fragment,
    game,
    alternate,
    color,
    route,
    arcade: '#arcade/' + p.slug,
    again: route + '/second-take',
    dock: '#void/' + p.slug,
    study: caseLink(p),
  }
})
export type WorldInfo = (typeof worlds)[number]
export const portalLink = (index: number) => worlds[index].route
export const matchWorld = (route: string) =>
  worlds.find(
    (w) =>
      w.route === route ||
      w.again === route ||
      w.arcade === route ||
      w.arcade + '/second-take' === route,
  )
export const gameLink = (w: WorldInfo, flat: boolean, second = false) =>
  (flat ? w.arcade : w.route) + (second ? '/second-take' : '')
export const dockIndex = (hash: string) => worlds.findIndex((w) => w.dock === hash)
export const water = worlds[4].p
export const waterCase = caseLink(water)
export const waterRoute = worlds[4].route
const key = 'suriya:fragments:v1'
type Route = 'completed' | 'skipped'
export type Award = { slug: string; fragment: string; route: Route }

export function upcoming(p: Project, awards: Award[]) {
  const i = projects.indexOf(p)
  return [...worlds.slice(i + 1), ...worlds.slice(0, i)].find(
    ({ p: other }) => !awards.some((a) => a.slug === other.slug),
  )
}
// The saved order is canonical. A second tab may have collected another
// fragment since this one loaded, or upgraded a skip to a completion.
function merge(saved: Award[], extra: Award[]) {
  const all = new Map(saved.map((a) => [a.slug, a]))
  for (const a of extra) {
    if (all.get(a.slug)?.route !== 'completed') all.set(a.slug, a)
  }
  return [...all.values()]
}
function restore(): Award[] {
  const found: Award[] = []
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    if (Array.isArray(raw))
      for (const entry of raw) {
        const w = worlds.find((w) => w.p.slug === entry?.slug)
        if (!w || entry.fragment !== w.fragment || !['skipped', 'completed'].includes(entry.route))
          continue
        const existing = found.find((a) => a.slug === entry.slug)
        if (existing) {
          if (entry.route === 'completed') existing.route = 'completed'
        } else found.push({ slug: w.p.slug, fragment: w.fragment, route: entry.route })
      }
  } catch {
    /* A visitor can play without storage. */
  }
  // Import earlier standalone brand results without losing the original visit order.
  try {
    const legacy: Award[] = []
    for (const { p, fragment } of worlds.slice(6)) {
      const result = localStorage.getItem('suriya:brands:v1:' + p.slug)
      if (result === 'won' || result === 'seen')
        legacy.push({ slug: p.slug, fragment, route: result === 'won' ? 'completed' : 'skipped' })
    }
    if (legacy.length) {
      const combined = merge(found, legacy)
      try {
        localStorage.setItem(key, JSON.stringify(combined))
        for (const a of legacy) localStorage.removeItem('suriya:brands:v1:' + a.slug)
      } catch {
        /* Keep imported awards in memory if the quota is full. */
      }
      return combined
    }
  } catch {
    /* Storage can be read-only. */
  }
  return found
}
export const useProgress = create<{ awards: Award[]; award: (route: Route, p: Project) => void }>(
  (set, get) => ({
    awards: restore(),
    award(route, p) {
      const w = worlds.find((w) => w.p.slug === p.slug)
      if (!w) return
      const awards = merge(merge(restore(), get().awards), [
        { slug: p.slug, fragment: w.fragment, route },
      ])
      set({ awards })
      persist(awards)
    },
  }),
)
function persist(awards: Award[]) {
  try {
    localStorage.setItem(key, JSON.stringify(awards))
  } catch {
    /* The session still has its own copy. */
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== key || !e.newValue) return
    const saved = restore()
    const awards = merge(saved, useProgress.getState().awards)
    useProgress.setState({ awards })
    // Repair concurrent writes only when a fragment or an upgrade was lost.
    if (JSON.stringify(awards) !== JSON.stringify(saved)) persist(awards)
  })
}
export function finishWorld(w: WorldInfo, route: Route) {
  useProgress.getState().award(route, w.p)
  location.replace(w.study)
}
