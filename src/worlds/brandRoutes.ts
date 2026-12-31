import { brands, type Project } from '../content/projects'

export const bonus = [
  ['Rose window', 'Identity'],
  ['Counterweight', 'Balance'],
  ['Mango shuffle', 'Rhythm'],
].map(([name, fragment], i) => ({ name, fragment, p: brands[i], url: '#world/' + brands[i].slug }))
export const brandWorld = (hash: string) =>
  bonus.find((w) => hash === w.url || hash === '#arcade/' + w.p.slug)
export function stamp(p: Project, won?: boolean) {
  const key = 'suriya:brands:v1:' + p.slug
  try {
    if (won || (won === false && !localStorage.getItem(key)))
      localStorage.setItem(key, won ? 'won' : 'seen')
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
