// Each move is integrated at most 1/90 s at a time. The first input starts
// playback. A passive visitor can watch a full take with the Guide control.
export type Shot = [label: string, cue: string, button: string]
export type Take = [Shot, Shot, Shot]
export type Phase = 'ready' | 'play' | 'show' | 'won' | 'done'
export type State = {
  second: boolean
  phase: Phase
  time: number
  elapsed: number
  age: number
  index: number
  period: number
  held: boolean
  guide: boolean
  pressed: boolean
  released: boolean
  moving: boolean
  axis: number
  drag: number
  dx: number
  dy: number
  locked: boolean
  helped: boolean
  locks: number
  goal: number
  values: number[]
  rates: number[]
  marks: number[]
  turn: number
  velocity: number
  pointerX: number
  pointerY: number
}
export type Mechanic = (s: State, dt: number, assist: boolean) => boolean
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const lerp = (a: number, b: number, f: number) => a + (b - a) * f
export const smooth = (a: number, b: number, x: number) => {
  const p = clamp((x - a) / (b - a))
  return p * p * (3 - 2 * p)
}
export function spring(s: State, id: number, target: number, dt: number, k = 86, d = 13) {
  s.rates[id] += ((target - s.values[id]) * k - d * s.rates[id]) * dt
  s.values[id] += s.rates[id] * dt
  return s.values[id]
}
export function createTake(mechanic: Mechanic, second: boolean) {
  const s: State = {
    second,
    time: 0,
    elapsed: 0,
    age: 0,
    index: 0,
    period: second ? 3.1 : 4.85,
    phase: 'ready',
    held: false,
    guide: false,
    pressed: false,
    released: false,
    moving: false,
    axis: 0,
    drag: 0,
    dx: 0,
    dy: 0,
    locked: false,
    helped: false,
    locks: 0,
    goal: 0,
    values: [0, 0, 0],
    rates: [0, 0, 0],
    marks: [0, 0, 0],
    turn: 0,
    velocity: 0,
    pointerX: 0,
    pointerY: 0,
  }
  const begin = () => {
    if (s.phase === 'ready') s.phase = 'play'
  }
  function press() {
    begin()
    if (s.phase !== 'play' || s.guide || s.held) return
    s.held = true
    s.pressed = true
    s.moving = false
    s.dx = s.dy = 0
  }
  function move(dx: number, dy: number) {
    if (!s.held) return
    s.dx += dx
    s.dy += dy
    if (Math.abs(s.dx) + Math.abs(s.dy) > 0.025) s.moving = true
    s.drag += dx
  }
  function release() {
    if (s.held) s.released = true
    s.held = false
  }
  function clear() {
    s.held = s.pressed = s.released = s.moving = false
    s.drag = s.axis = s.dx = s.dy = 0
  }
  function guide() {
    clear()
    begin()
    s.guide = true
  }
  function step(delta: number) {
    let left = clamp(delta)
    while (left > 1e-8) {
      const dt = Math.min(left, 1 / 90)
      left -= dt
      s.time += dt
      if (s.phase === 'ready' || s.phase === 'done') continue
      s.elapsed += dt
      s.age += dt
      if (s.phase === 'play') {
        const assist = s.guide || s.age > s.period * (second ? 0.63 : 0.71)
        const good = mechanic(s, dt, assist)
        if (!s.locked && good) {
          s.locked = true
          s.helped = assist
          if (!assist) s.locks++
        }
        s.pressed = s.released = false
        s.drag = 0
        if (s.age >= s.period) {
          s.values[s.index] = 1
          s.rates[s.index] = 0
          if (s.index === 2) {
            s.phase = 'show'
            clear()
          } else {
            s.index++
            s.locked = false
            s.helped = false
            s.goal = 0
            s.dx = s.dy = 0
            s.moving = false
          }
          s.age = 0
        }
      } else if (s.phase === 'show' && s.age >= (second ? 1.25 : 1.85)) {
        s.phase = 'won'
        s.age = 0
      } else if (s.phase === 'won' && s.age >= (second ? 1.14 : 1.58)) {
        s.phase = 'done'
      }
    }
  }
  return {
    s,
    step,
    press,
    release,
    move,
    clear,
    guide,
    steer: (n: number) => {
      if (n) begin()
      s.axis = n
    },
  }
}
