export const counts = [3, 3, 9]
export const beat = 15
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const ease = (v: number) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
export type Pt = { x: number; y: number }
export const slot = (i: number) => ({ x: (i - 1) * 138, y: 360 })
const offsets = [
  [-32, -60],
  [15, 59],
  [39, -40],
]
export function newBattle() {
  const state = {
    time: 0,
    round: 0,
    age: 0,
    started: false,
    won: false,
    assisted: 0,
    guide: false,
    last: -10,
    hits: Array<number>(counts[2]).fill(-1),
    drag: null as (Pt & { i: number; dx: number; dy: number; travel: number }) | null,
  }
  const starts = offsets.map(([x, y]) => ({ x, y }))
  const count = () => state.hits.filter((t) => t >= 0).length
  const next = () => state.hits.findIndex((t) => t < 0)
  const block = (i: number) => {
    const goal = slot(i),
      d = state.drag
    if (d?.i === i) return { x: d.x, y: d.y }
    const displaced =
      state.round === 2
        ? 0
        : state.round === 0 || state.hits[i] < 0
          ? 1
          : 1 - ease((state.time - state.hits[i]) / 0.32)
    return { x: goal.x + starts[i].x * displaced, y: goal.y + starts[i].y * displaced }
  }
  function hit(i = next(), assist = false) {
    if (state.won || i < 0 || i >= counts[state.round] || state.hits[i] >= 0) return
    state.started = true
    state.hits[i] = state.last = state.time
    if (state.drag?.i === i) {
      const g = slot(i)
      starts[i] = { x: state.drag.x - g.x, y: state.drag.y - g.y }
      state.drag = null
    }
    if (assist) state.assisted++
  }
  function start(p: Pt) {
    if (state.round !== 1) {
      hit()
      return
    }
    state.started = true
    for (let i = 2; i >= 0; i--) {
      if (state.hits[i] >= 0) continue
      const o = block(i)
      if (Math.abs(p.x - o.x) <= 73 && Math.abs(p.y - o.y) <= 87) {
        state.drag = { ...o, i, dx: p.x - o.x, dy: p.y - o.y, travel: 0 }
        return
      }
    }
  }
  function move(p: Pt) {
    const d = state.drag
    if (!d) return
    const x = Math.min(265, Math.max(-265, p.x - d.dx)),
      y = Math.min(535, Math.max(210, p.y - d.dy))
    d.travel += Math.hypot(x - d.x, y - d.y)
    d.x = x
    d.y = y
  }
  function drop() {
    const d = state.drag
    if (!d) return
    const g = slot(d.i)
    if (d.travel < 9 || Math.hypot(g.x - d.x, g.y - d.y) < 58) hit(d.i)
    state.drag = null
  }
  function step(dt: number) {
    if (state.won) return
    let left = Math.max(0, Math.min(dt, 1))
    while (left > 1e-8 && !state.won) {
      const sec = Math.min(1 / 60, left, beat - state.age)
      left -= sec
      state.time += sec
      if (!state.started) continue
      state.age += sec
      const n = counts[state.round]
      // Space the assists so every piece gets its own flight and impact.
      if (
        count() < n &&
        state.age >= (state.guide ? 1 + (count() * 12) / n : beat - 1.2 - (n - count() - 1) * 1.34)
      )
        hit(next(), true)
      if (
        state.age >= beat - 1e-7 ||
        (!state.guide && count() === n && state.time - state.last > 1.24)
      ) {
        if (state.round === 2) {
          state.won = true
          break
        }
        state.round++
        state.age = 0
        state.hits.fill(-1)
        state.drag = null
      }
    }
  }
  return {
    s: state,
    block,
    next,
    count,
    start,
    move,
    drop,
    hit,
    step,
    guide() {
      state.guide = true
      state.started = true
      state.drag = null
    },
  }
}
export type Battle = ReturnType<typeof newBattle>
