import { liteDevice } from '../app/quality'
import { effect } from '../app/audio'
import { Component, Suspense, useLayoutEffect, type ReactNode } from 'react'
import { createRoot, useThree } from '@react-three/fiber'
import { Physics, useRapier } from '@react-three/rapier'
import { MathUtils, PerspectiveCamera } from 'three'
import { readVisits } from '../app/visits'
import { projects } from '../content/projects'
import { useUI } from '../app/store'
import { expression, gates, pilot, tick, type Pilot } from './motion'
import { stage, resizeLens } from './scene'

export type Readout = { near: number; heading: number; hover: number; hint: string; line: string }
export type Controls = {
  guide: (id: number) => void
  home: () => void
  interact: () => void
  jump: () => void
  dismiss: () => void
  pad: (x: number, y: number) => void
  stop: (flag: boolean) => void
}
type Events = {
  ready: (c: Controls) => void
  fail: () => void
  report: (message: Readout) => void
  enter: (i: number) => void
}
type Props = Events & { images: HTMLImageElement[]; lite: boolean }

function connect(
  canvas: HTMLCanvasElement,
  player: Pilot,
  view: ReturnType<typeof stage>,
  events: Events,
) {
  const { s } = player
  const keys = new Set<string>()
  const learned = new Set<string>()
  let paused = true,
    raf = 0,
    disposed = false,
    last = 0,
    time = 0,
    idle = 0,
    budget = 0,
    aim = 0,
    pitch = 0,
    yaw = 0,
    tilt = 0
  let px = 0,
    py = 0,
    stickX = 0,
    stickY = 0,
    hover = -1,
    celebrate = -1,
    winAt = 0,
    spawn = 0
  let grounded = true
  let say = '',
    until = 0,
    prev = '',
    looked = false,
    taps = 0,
    usedLook = false
  let press:
    | { id: number; x: number; y: number; start: number; base: number; drag: boolean }
    | undefined
  function action() {
    idle = 0
  }
  function speak(text: string, seconds = 2.6) {
    say = text
    until = time + seconds
  }
  function guide(id: number) {
    if (celebrate >= 0) return
    action()
    if (id === s.near) {
      interact()
      return
    }
    if (!gates[id]) return
    player.guide(id)
    // A new route may have moved Fuzz off another dock. Keep this gate's heading.
    spawn = s.spawn
    keys.clear()
    stickX = stickY = 0
    aim += Math.atan2(Math.sin(gates[id].angle - aim), Math.cos(gates[id].angle - aim))
    pitch = 0
    hover = -1
    until = 0
  }
  function home() {
    player.home()
    action()
    aim = yaw - Math.atan2(Math.sin(yaw), Math.cos(yaw))
    pitch = 0
    celebrate = -1
    spawn = s.spawn
    keys.clear()
    stickX = stickY = 0
    speak('Back to the middle.', 1.8)
  }
  function interact() {
    if (celebrate >= 0) return
    action()
    if (s.near < 0) {
      if (hover >= 0) guide(hover)
      else speak('Get closer or pick a cover.')
      return
    }
    effect('enter', view.playerOnScreen.x)
    celebrate = s.near
    winAt = time
    keys.clear()
    speak('Found it!', 0.64)
  }
  function jump() {
    if (celebrate >= 0) return
    action()
    player.jump()
  }
  function clear() {
    keys.clear()
    stickX = stickY = 0
    press = undefined
    hover = -1
    canvas.style.cursor = 'grab'
  }
  function keyDown(e: KeyboardEvent) {
    if (paused || useUI.getState().menu || e.metaKey || e.ctrlKey || e.altKey || e.isComposing)
      return
    if (
      e.target instanceof Element &&
      e.target.closest('dialog,input,textarea,select,[contenteditable]')
    )
      return
    if (e.code === 'Space' && e.target instanceof Element && e.target.closest('button,a')) return
    if (!/^(Arrow(Up|Down|Left|Right)|Key[WASDER]|BracketLeft|BracketRight|Space)$/.test(e.code))
      return
    e.preventDefault()
    if (e.repeat) return
    action()
    if (e.code === 'Space') jump()
    else if (e.code === 'KeyE') interact()
    else if (e.code === 'KeyR') home()
    else keys.add(e.code)
  }
  const keyUp = (e: KeyboardEvent) => keys.delete(e.code)
  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    px = ((e.clientX - rect.left) / rect.width) * 2 - 1
    py = 1 - ((e.clientY - rect.top) / rect.height) * 2
    looked = true
    action()
  }
  function down(e: PointerEvent) {
    if (paused || press || e.button !== 0) return
    canvas.focus({ preventScroll: true })
    point(e)
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, start: aim, base: pitch, drag: false }
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (paused) return
    point(e)
    if (press && e.pointerId === press.id) {
      const x = e.clientX - press.x,
        y = e.clientY - press.y
      if (Math.hypot(x, y) > 5) press.drag = true
      if (press.drag) {
        aim = press.start - (x * 3.5) / Math.max(430, canvas.clientWidth)
        pitch = MathUtils.clamp(press.base + (y * 1.2) / canvas.clientHeight, -0.14, 0.31)
        usedLook = true
        hover = -1
        canvas.style.cursor = 'grabbing'
      }
    } else {
      hover = view.hit(px, py)
      canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab'
    }
  }
  function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return
    point(e)
    if (!press.drag && !paused) {
      const hit = view.hit(px, py)
      if (hit >= 0) guide(hit)
      else if (
        Math.hypot(
          ((px - view.playerOnScreen.x) * canvas.clientWidth) / canvas.clientHeight,
          py - view.playerOnScreen.y,
        ) < 0.21 &&
        s.ground
      ) {
        jump()
        learned.add('welcome')
        speak(['Hey, that tickles!', 'One more bounce?', 'Ready for takeoff!'][taps++ % 3], 1.75)
      }
    }
    press = undefined
    canvas.style.cursor = 'grab'
  }
  const leave = () => {
    hover = -1
    looked = false
  }
  const cancel = () => {
    press = undefined
    leave()
  }
  const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  function simulate(seconds: number) {
    time += seconds
    idle += seconds
    let horizontal = stickX + axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft')
    let forward = stickY + axis('KeyW', 'ArrowUp') - axis('KeyS', 'ArrowDown')
    // Ease off the first lip while a new visitor reads the jump cue.
    if (!s.leaps && s.z < 0 && s.guide < 0 && s.ground && Math.hypot(s.x, s.z) > 2.9) {
      horizontal *= 0.42
      forward *= 0.42
    }
    if (horizontal || forward || s.guide >= 0) {
      action()
      learned.add('move')
    }
    if (keys.has('BracketLeft') || keys.has('BracketRight')) {
      aim += seconds * (keys.has('BracketLeft') ? -1.6 : 1.6)
      usedLook = true
      action()
    }
    yaw = MathUtils.damp(yaw, aim, 8, seconds)
    tilt = MathUtils.damp(tilt, pitch, 8, seconds)
    budget += seconds
    while (budget >= tick) {
      player.advance(celebrate < 0 ? horizontal : 0, celebrate < 0 ? forward : 0, yaw)
      budget -= tick
    }
    if (s.ground !== grounded) {
      if (s.ground || s.vy > 0) effect(s.ground ? 'land' : 'jump', view.playerOnScreen.x)
      grounded = s.ground
    }
    if (s.spawn !== spawn) {
      spawn = s.spawn
      aim = yaw - Math.atan2(Math.sin(yaw), Math.cos(yaw))
      pitch = 0
      clear()
      speak('Soft landing. Try again!', 2.4)
    }
    if (celebrate >= 0 && time - winAt > 0.64) {
      events.enter(celebrate)
      celebrate = -1
    }
    const moving = Math.hypot(s.vx, s.vz) > 0.34
    const scared = s.y < 0.44 || s.returning > 0
    const mood = expression(
      idle,
      scared,
      celebrate >= 0,
      !s.ground && s.y > 1.06,
      moving,
      s.near >= 0 || hover >= 0 || (looked && idle < 1.65),
    )
    if (canvas.dataset.mood !== mood) canvas.dataset.mood = mood
    const c = view.playerOnScreen
    const gazeX = looked ? MathUtils.clamp((px - c.x) * 2.8, -1, 1) : Math.sin(time * 0.93) * 0.47
    const gazeY = looked ? MathUtils.clamp((py - c.y) * 2.1, -1, 1) : 0.24
    view.draw(
      s,
      {
        time,
        mood,
        idle,
        landing: s.landing,
        velX: s.vx,
        velY: s.vy,
        velZ: s.vz,
        yaw,
        tilt,
        gazeX,
        gazeY,
      },
      hover,
      useUI.getState().shake,
      seconds,
    )
    const dist = Math.hypot(s.x, s.z)
    let hint = ''
    if (s.leaps) learned.add('jump')
    if (time > 1.25 && !learned.has('welcome')) {
      learned.add('welcome')
      if (!learned.has('move')) speak('Pick a cover. I’ll jump!', 3.4)
    }
    if (moving && say.startsWith('Pick')) until = 0
    if (!learned.has('move')) hint = 'move'
    else if (s.guide < 0 && dist > 1.72 && dist < 6.1 && !learned.has('jump')) hint = 'jump'
    else if (
      !usedLook &&
      s.guide < 0 &&
      s.near < 0 &&
      (dist > 7 || s.z > 1.5 || Math.abs(s.x) > 3.7)
    )
      hint = 'look'
    const line = time < until ? say : ''
    const message = [s.near, s.guide, hover, hint, line].join('|')
    if (message !== prev) {
      prev = message
      events.report({ near: s.near, heading: s.guide, hover, hint, line })
    }
  }
  let render: (dt: number) => void
  function frame(now: number) {
    if (paused || disposed) return
    const seconds = last ? Math.max(0, Math.min(0.1, (now - last) / 1000)) : tick
    last = now
    try {
      simulate(seconds)
      render(seconds)
    } catch {
      events.fail()
      return
    }
    raf = requestAnimationFrame(frame)
  }
  const controls: Controls = {
    guide,
    home,
    jump,
    interact,
    dismiss: () => {
      until = 0
    },
    pad(x, y) {
      action()
      stickX = x
      stickY = y
    },
    stop(flag) {
      if (flag === paused || disposed) return
      paused = flag
      last = 0
      if (flag) {
        clear()
        cancelAnimationFrame(raf)
      } else raf = requestAnimationFrame(frame)
    },
  }
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', clear)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('pointerleave', leave)
  return {
    start(draw: (dt: number) => void) {
      render = draw
      simulate(tick)
      render(0)
      events.ready(controls)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clear)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('pointerleave', leave)
    },
  }
}

function World(props: Props) {
  const { world, step, rapier } = useRapier()
  const { camera, gl, scene } = useThree()
  useLayoutEffect(() => {
    const canvas = gl.domElement
    const view = stage(
      scene,
      camera as PerspectiveCamera,
      projects,
      props.images,
      props.lite,
      readVisits(),
    )
    const player = pilot(rapier, world, step)
    const game = connect(canvas, player, view, props)
    let ratio = props.lite ? 1.3 : 1.8
    let frames = 0,
      elapsed = 0
    function resize() {
      const w = Math.max(1, canvas.clientWidth),
        h = Math.max(1, canvas.clientHeight)
      resizeLens(camera as PerspectiveCamera, w, h)
      gl.setPixelRatio(
        Math.min(devicePixelRatio, ratio, (props.lite ? 1500 : 2440) / Math.max(w, h)),
      )
      gl.setSize(w, h, false)
      gl.render(scene, camera)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    try {
      resize()
      game.start((dt) => {
        elapsed += dt
        frames++
        if (elapsed >= 2.4) {
          if (frames / elapsed < (props.lite ? 34 : 49) && ratio > 0.8) {
            ratio = Math.max(0.8, ratio - 0.35)
            view.low()
            resize()
          }
          frames = elapsed = 0
        }
        gl.render(scene, camera)
      })
    } catch {
      props.fail()
    }
    return () => {
      observer.disconnect()
      game.dispose()
      view.dispose()
    }
  }, [gl, scene, camera, step, world, rapier, props.images])
  return null
}
class Boundary extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export function boot(canvas: HTMLCanvasElement, images: HTMLImageElement[], events: Events) {
  const root = createRoot(canvas)
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  const lite = liteDevice(width)
  root.configure({
    frameloop: 'never',
    flat: true,
    dpr: 1,
    size: { width, height, left: 0, top: 0, updateStyle: false },
    camera: { position: [0, 5, 10], fov: 54, near: 0.06, far: 120 },
    gl: { alpha: false, antialias: !lite, stencil: false, powerPreference: 'high-performance' },
  })
  root.render(
    <Boundary fail={events.fail}>
      <Suspense fallback={null}>
        <Physics paused interpolate={false} timeStep={tick} gravity={[0, -24, 0]}>
          <World {...events} images={images} lite={lite} />
        </Physics>
      </Suspense>
    </Boundary>,
  )
  return () => root.unmount()
}
