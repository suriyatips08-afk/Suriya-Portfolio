import { brands } from '../content/projects'
import { worlds, type WorldInfo } from './progress'

export const brandWorld = (w?: WorldInfo) => (w && brands.includes(w.p) ? w : undefined)
export const brandWorlds = worlds.filter(brandWorld)
