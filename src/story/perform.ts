import { gsap } from 'gsap'
import { useUI } from '../app/store'
import { boxOf, crack, type Sheet } from './sheet'
import type { Fall } from './shatter'
import type { Cue } from './sound'

export const WAIT = 3,
  BREAK = 3.6,
  FREEZE = 0.2,
  DROP = BREAK + FREEZE,
  END = DROP + 3
const ease = gsap.parseEase('power1.inOut')
const out = gsap.parseEase('power3.out')
const clamp = (v: number) => Math.max(0, Math.min(1, v))

export function performanceTrack(root: HTMLElement, sheet: Sheet, sound: (cue: Cue) => void) {
  const one = <E extends HTMLElement>(selector: string) => root.querySelector<E>(selector)!
  const area = one('.sheet-stage')
  const mascot = one('.actor')
  const eyes = one('.eyes')
  const point = one('.loose')
  const pixel = one('.pixel')
  const surface = one('.surface-dom')
  const stitches = one<HTMLCanvasElement>('.stitches')
  const space = one<HTMLCanvasElement>('.space')
  const thread = root.querySelector<SVGPathElement>('.thread')!
  const sigh = root.querySelector<SVGGElement>('.breath')!
  const no = one('.notch')
  const drawCracks = crack(stitches, sheet)
  const size = mascot.offsetWidth
  const compact = sheet.width < 680
  const origin = sheet.impact
  const side = compact ? -0.22 : 1
  const above = compact ? -1 : -0.11
  const cell = boxOf(point, surface.getBoundingClientRect())
  pixel.style.width = cell.w + 'px'
  pixel.style.height = cell.h + 'px'
  no.style.left = origin.x - cell.w * 0.5 + 'px'
  no.style.top = origin.y - cell.h * 0.5 + 'px'
  no.style.width = cell.w + 'px'
  no.style.height = cell.h + 'px'
  let last = -1,
    phase = ''
  const state = (next: string) => {
    if (phase !== next) {
      phase = next
      root.dataset.beat = next
    }
  }
  let px = 0,
    py = 0
  const pointer = (e: PointerEvent) => {
    const rect = surface.getBoundingClientRect()
    px = e.clientX - rect.left
    py = e.clientY - rect.top
  }
  const draw = (clock: number, fall: Fall | undefined, shake: boolean) => {
    // Hold the last fractured frame for exactly 200 ms of visible play time.
    const t = clock > BREAK && clock < DROP ? BREAK : clock
    if (t === last) return
    const between = (start: number, end: number) => ease(clamp((t - start) / (end - start)))
    const cue = (at: number, key: Cue) => {
      if (last < at && t >= at && useUI.getState().sound) sound(key)
    }
    cue(0.93, 'sigh')
    cue(2.84, 'pluck')
    cue(3.06, 'split')
    cue(DROP, 'drop')
    const peek = out(clamp(t / 0.56)),
      hop = between(1.36, 2.05)
    const pull = between(2.29, 2.84),
      pluck = out(clamp((t - 2.84) / 0.39))
    const panic = between(2.84, 3.15)
    const flight = clamp((t - DROP) / 1.55)
    const tuck = between(0.82, 1.08) - between(1.15, 1.38)
    const bounce = Math.sin(hop * Math.PI)
    const land = between(1.9, 2.05) - between(2.05, 2.3)
    const entryX = sheet.width + size * 0.56 - peek * size * 0.84
    const entryY = compact
      ? Math.max(size * 0.52, origin.y - size)
      : Math.max(size * 0.56, origin.y - size * 0.41)
    const nearX = Math.min(
      sheet.width - size * 0.52,
      origin.x +
        side * size * (0.56 + pull * 0.53 + pluck * 0.12) -
        (compact ? size * (0.6 * pull + 0.22 * pluck) : 0),
    )
    const nearY = origin.y + above * size * (0.56 + pull * 0.34 + pluck * 0.08)
    const x = entryX * (1 - hop) + nearX * hop
    const y = Math.max(
      size * 0.54,
      entryY * (1 - hop) +
        nearY * hop -
        bounce * size * (compact ? 0.13 : 0.34) +
        tuck * size * 0.065,
    )
    const fx = x + (sheet.width * 0.5 - x) * ease(flight) - Math.sin(flight * Math.PI) * size * 0.3
    const fy =
      y +
      (sheet.height * 0.54 - y) * ease(flight) -
      Math.sin(flight * 2 * Math.PI) * Math.min(size * 0.5, Math.max(0, y - size * 0.46))
    const roll = -20 * (1 - hop) + bounce * 18 + pull * 16 - pluck * 24 + ease(flight) * 480
    const scale = (1 - 0.18 * tuck - 0.22 * land + 0.16 * panic) * (1 - ease(flight))
    mascot.style.visibility = flight === 1 ? 'hidden' : 'visible'
    mascot.style.transform =
      'translate3d(' +
      (fx - size * 0.5) +
      'px,' +
      (fy - size * 0.5) +
      'px,0) rotate(' +
      roll +
      'deg) scale(' +
      (1 + 0.12 * land) * (1 - ease(flight)) +
      ',' +
      scale +
      ')'
    const look = between(0.4, 0.82) - between(1.25, 1.6)
    const vx = origin.x + (px - origin.x) * look - fx,
      vy = origin.y + (py - origin.y) * look - fy
    const len = Math.max(size * 0.36, Math.hypot(vx, vy))
    mascot.style.setProperty('--x', (vx / len) * 32 * (1 - panic) + '%')
    mascot.style.setProperty('--y', (vy / len) * 39 * (1 - panic) + '%')
    eyes.style.transform =
      'rotate(-5deg) scale(' + (1 + 0.13 * panic) + ',' + (1 - 0.92 * tuck + 0.2 * panic) + ')'
    const huff = clamp((t - 0.88) / 0.67)
    sigh.setAttribute(
      'transform',
      'translate(' +
        (x - size * (0.42 + huff * 0.55)) +
        ' ' +
        (y + size * 0.14) +
        ') scale(' +
        (size / 145) * (0.6 + huff * 0.5) +
        ')',
    )
    sigh.style.opacity = String(Math.sin(Math.PI * huff))
    // An ink thread physically tethers Fuzz to the original punctuation.
    const stretch = between(2.02, 2.28)
    const dx = x - origin.x,
      dy = y - origin.y
    const magnitude = Math.max(1, Math.hypot(dx, dy))
    const endX = x - (dx / magnitude) * size * 0.35,
      endY = y - (dy / magnitude) * size * 0.35
    const ox = origin.x + (endX - origin.x) * (0.3 * pull + 0.7 * pluck)
    const oy = origin.y + (endY - origin.y) * (0.3 * pull + 0.7 * pluck)
    const tipX = endX + (ox - endX) * stretch,
      tipY = endY + (oy - endY) * stretch
    thread.setAttribute(
      'd',
      'M' +
        endX +
        ' ' +
        endY +
        ' Q' +
        (endX + tipX) / 2 +
        ' ' +
        ((endY + tipY) / 2 + (1 - pull) * 12) +
        ' ' +
        tipX +
        ' ' +
        tipY,
    )
    thread.style.opacity = t > 2.02 && t < 3.12 ? '1' : '0'
    point.style.opacity = t > 2.29 ? '0' : '1'
    no.style.opacity = t > 2.29 && t < 2.96 ? '1' : '0'
    pixel.style.opacity = t > 2.29 ? String(1 - between(3.33, 3.6)) : '0'
    pixel.style.transform =
      'translate(' +
      (ox - cell.w / 2) +
      'px,' +
      (oy - cell.h / 2) +
      'px) rotate(' +
      pluck * 205 +
      'deg) scale(' +
      (1 + 0.32 * pull) +
      ')'
    pixel.style.background = t >= (compact ? 2.45 : 2.84) ? '#ff4d1f' : '#0e0e10'
    if (t < DROP) {
      state(
        t < 0.82 ? 'peek' : t < 1.38 ? 'sigh' : t < 2.84 ? 'pull' : t < BREAK ? 'crack' : 'freeze',
      )
      if (t >= 2.84) drawCracks(ease(clamp((t - 2.84) / 0.76)))
    } else if (fall) {
      state(t < END - 0.55 ? 'fall' : 'land')
      fall.draw(t - DROP, shake)
      surface.style.visibility = 'hidden'
      space.style.visibility = 'visible'
      stitches.style.opacity = String(1 - between(DROP, DROP + 0.095))
      if (t > END - 0.58) {
        root.style.background = 'transparent'
        area.style.opacity = String(1 - between(END - 0.58, END))
      }
    }
    last = t
  }
  return { draw, pointer }
}
