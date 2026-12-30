// Distances are measured along the camera rail, in scene units. Each step
// integrates water resistance analytically, so releasing the control coasts
// the same distance at different frame rates.
export const ARCH = 10
export const STOP = 20
export const DRAG = 1.22
const SPEED = 1.9
export type Stage =
  | 'ready'
  | 'swim'
  | 'release'
  | 'coast'
  | 'tilt'
  | 'reveal'
  | 'fragment'
  | 'finished'
export type Steering = { thrust: boolean; side: number; up: number; assist: boolean }
export const neutral = (): Steering => ({ thrust: false, side: 0, up: 0, assist: false })
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export function smooth(lo: number, hi: number, x: number) {
  const p = clamp((x - lo) / (hi - lo))
  return p * p * (3 - 2 * p)
}
export function drag(speed: number, drive: number, dt: number, tau = DRAG) {
  const decay = Math.exp(-dt / tau)
  return {
    speed: drive + (speed - drive) * decay,
    travel: drive * dt + (speed - drive) * tau * (1 - decay),
  }
}
export function createDive(second = false) {
  const s = {
    stage: (second ? 'swim' : 'ready') as Stage,
    second,
    time: 0,
    elapsed: 0,
    age: 0,
    distance: second ? 13 : 0,
    speed: 0,
    side: 0,
    tilt: 0,
    up: 0,
    assist: second,
    releaseAt: 0,
    focusAt: 0,
    coastFrom: 0,
  }
  function change(next: Stage) {
    s.stage = next
    s.age = 0
  }
  function frame(dt: number, input: Steering) {
    if (s.stage === 'finished') return
    s.time += dt
    if (input.assist) s.assist = true
    if (s.stage === 'ready') {
      if (!input.thrust && !s.assist) return
      change('swim')
    }
    s.elapsed += dt
    s.age += dt
    const target = s.stage === 'fragment' || s.stage === 'reveal' ? 0 : clamp(input.side, -1, 1)
    s.side += (target - s.side) * (1 - Math.exp(-dt * 2.6))
    const cap = s.second ? 1.48 : SPEED
    if (
      s.second &&
      (s.stage === 'coast' || s.stage === 'swim' || s.stage === 'release') &&
      s.distance >= 14 &&
      input.up > 0
    ) {
      s.focusAt = s.distance
      change('reveal')
    }
    if (s.stage === 'swim' || s.stage === 'release') {
      // One tap also works. A gentle current resumes a stalled camera.
      const cruise = input.thrust || s.assist || s.second || s.elapsed > 11
      const move = drag(s.speed, cruise ? cap : cap * 0.81, dt, cruise ? 0.72 : DRAG)
      s.speed = move.speed
      s.distance += move.travel
      const stopping = s.distance + s.speed * DRAG
      if (s.stage === 'swim' && stopping >= STOP - (s.second ? 1 : 1.75)) change('release')
      if (
        s.stage === 'release' &&
        ((!input.thrust && stopping >= STOP - 0.72) || stopping >= STOP + 0.36)
      ) {
        s.coastFrom = s.distance
        s.releaseAt = s.elapsed
        change('coast')
      }
    } else if (s.stage === 'coast') {
      const move = drag(s.speed, 0, dt)
      s.speed = move.speed
      s.distance += move.travel
      if (s.age >= (s.second ? 1.32 : 2.55)) change('tilt')
    } else if (s.stage === 'tilt') {
      const move = drag(s.speed, 0, dt)
      s.speed = move.speed
      s.distance += move.travel
      s.up += dt * clamp(input.up) * 1.65
      s.tilt = smooth(0, 1, s.up) * 0.24
      if (s.up >= 0.48 || s.age > (s.second ? 2.1 : s.assist ? 0.83 : 2.35) || input.up >= 1.5) {
        s.focusAt = s.distance
        s.up = s.tilt
        change('reveal')
      }
    } else if (s.stage === 'reveal') {
      s.tilt = s.up + (1 - s.up) * smooth(0, 2.64, s.age)
      if (s.age > 2.86) change('fragment')
    } else if (s.stage === 'fragment' && s.age > (s.second ? 0.74 : 1.61)) change('finished')
  }
  return {
    s,
    step: (dt: number, input: Steering) => {
      // Catch up after slow foreground frames using bounded substeps.
      // Pause and visibility changes reset the clock in DiveScreen.
      let left = Math.min(1, Math.max(0, dt))
      while (left > 1e-8) {
        const d = Math.min(left, 1 / 60)
        frame(d, input)
        left -= d
      }
    },
  }
}
export type Dive = ReturnType<typeof createDive>['s']
