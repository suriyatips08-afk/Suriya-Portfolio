import { clamp, neutral, type Dive } from './dive'

// Map all input types to the same continuous camera controls. Pointer capture
// keeps a held swim active when a finger crosses the edge of the control.
export function steering(s: Dive) {
  const keys = new Set<string>()
  const input = neutral()
  let pointer = -1,
    startY = 0,
    offset = 0,
    held = false,
    lift = false,
    launch = false
  const aim = (x: number) => {
    offset = clamp(x, -1, 1)
  }
  function press(id: number, y: number) {
    if (pointer >= 0) return false
    pointer = id
    startY = y
    held = true
    if (s.stage === 'ready') launch = true
    if (s.stage === 'tilt') lift = true
    return true
  }
  function move(id: number, y: number) {
    if (id === pointer && startY - y > 26 && (s.stage === 'tilt' || s.second)) lift = true
  }
  function release(id: number) {
    if (id === pointer) {
      pointer = -1
      held = false
      offset = 0
    }
  }
  function down(code: string) {
    if (
      !['KeyW', 'Space', 'ArrowUp', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'KeyE'].includes(
        code,
      )
    )
      return false
    if (
      !keys.has(code) &&
      (code === 'KeyE' || (s.stage === 'tilt' && ['KeyW', 'ArrowUp', 'Space'].includes(code)))
    )
      lift = true
    if (s.stage === 'ready' && ['KeyW', 'ArrowUp', 'Space'].includes(code)) launch = true
    keys.add(code)
    return true
  }
  function read() {
    const left = keys.has('KeyA') || keys.has('ArrowLeft')
    const right = keys.has('KeyD') || keys.has('ArrowRight')
    input.side = left || right ? Number(right) - Number(left) : offset
    input.thrust = launch || held || keys.has('Space') || keys.has('KeyW') || keys.has('ArrowUp')
    input.up = lift ? 2 : 0
    lift = launch = false
    return input
  }
  return {
    read,
    down,
    up: (code: string) => keys.delete(code),
    press,
    release,
    move,
    aim,
    boost: () => {
      if (s.stage === 'tilt' || s.second) lift = true
      else if (s.stage === 'ready') launch = true
    },
    auto: () => {
      input.assist = true
    },
    clear: () => {
      keys.clear()
      pointer = -1
      offset = 0
      held = lift = launch = false
    },
  }
}
