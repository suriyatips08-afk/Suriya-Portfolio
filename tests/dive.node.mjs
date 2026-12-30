import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createDive, neutral, drag, DRAG, ARCH, STOP } from '../src/worlds/water/dive.ts'
async function load(entry) {
  const bundle = buildSync({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'browser',
    define: { 'import.meta.env.BASE_URL': '"/"', 'process.env.NODE_ENV': '"production"' },
  })
  return (
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
  )
}
const { steering } = await import(await load('src/worlds/water/input.ts'))

function run(second, hz, controls) {
  const { s, step } = createDive(second)
  const map = steering(s)
  const order = [s.stage]
  const samples = []
  for (let k = 0; k < hz * 35; k++) {
    controls(s, map, k)
    const input = map.read()
    const old = s.distance
    step(1 / hz, input)
    if (order.at(-1) !== s.stage) order.push(s.stage)
    assert.ok(s.distance >= old && Number.isFinite(s.distance))
    assert.ok(Math.abs(s.side) <= 1)
    assert.ok(s.tilt >= 0 && s.tilt <= 1.00001)
    samples.push({ ...s })
    if (s.stage === 'finished') break
  }
  assert.equal(s.stage, 'finished')
  return { s, order, samples }
}
test('the camera waits on the first input without moving', () => {
  const g = createDive()
  for (let j = 0; j < 600; j++) g.step(0.1, neutral())
  assert.equal(g.s.stage, 'ready')
  assert.equal(g.s.elapsed, 0)
  assert.equal(g.s.distance, 0)
})
test('releasing beyond the arch coasts exponentially across frame rates', () => {
  const one = drag(1.9, 0, 1.3)
  const first = drag(1.9, 0, 0.37)
  const next = drag(first.speed, 0, 0.93)
  assert.ok(Math.abs(first.travel + next.travel - one.travel) < 1e-11)
  assert.ok(Math.abs(one.speed - next.speed) < 1e-11)
  assert.ok(Math.abs(one.travel + one.speed * DRAG - 1.9 * DRAG) < 1e-11)
})
for (const hz of [24, 30, 60, 120]) {
  for (const method of ['keyboard', 'mouse', 'touch', 'guided']) {
    test(method + ' dive at ' + hz + ' Hz', () => {
      const { s, order, samples } = run(false, hz, (state, ctl, k) => {
        if (method === 'guided') {
          ctl.auto()
          return
        }
        if (!k) {
          if (method === 'keyboard') {
            ctl.down('KeyW')
            ctl.down('ArrowLeft')
          } else ctl.press(1, 370)
        }
        if (k === hz * 2) {
          ctl.aim(0.5)
          ctl.up('ArrowLeft')
          ctl.down('KeyD')
        }
        if (k === hz * 4) {
          ctl.up('KeyD')
          ctl.aim(0)
        }
        if (state.distance > 17.6) {
          ctl.up('KeyW')
          ctl.release(1)
        }
        if (state.stage === 'tilt' && state.age > 0.7) {
          if (method === 'keyboard') ctl.down('KeyE')
          if (method === 'mouse') ctl.boost()
          if (method === 'touch') {
            ctl.press(33, 401)
            ctl.move(33, 301)
          }
        }
      })
      assert.deepEqual(order, [
        'ready',
        'swim',
        'release',
        'coast',
        'tilt',
        'reveal',
        'fragment',
        'finished',
      ])
      assert.ok(s.coastFrom > ARCH && s.coastFrom < STOP)
      assert.ok(Math.abs(s.focusAt - STOP) < 1.1)
      assert.ok(s.focusAt - s.coastFrom > 1.85)
      assert.ok(s.elapsed >= 17 && s.elapsed < 18.6)
      assert.equal(s.tilt, 1)
      if (method !== 'guided') assert.ok(samples.some((v) => v.side > 0.65))
    })
  }
}
test('hold past the cue, or tap once, and both paths recover', () => {
  for (const missed of [false, true]) {
    const { s } = run(false, 60, (_, ctl, j) => {
      if (!j) ctl.press(5, 12)
      if (missed && j === 4) ctl.release(5)
    })
    assert.ok(s.elapsed < 22 && s.focusAt < STOP + 1)
  }
})
test('second take can reveal at different positions within 12 seconds', () => {
  const early = run(true, 30, (s, c) => {
    if (s.distance > 15) c.boost()
  })
  const late = run(true, 30, () => {})
  assert.ok(early.s.focusAt < late.s.focusAt - 3)
  assert.ok(late.s.elapsed < 12)
  assert.ok(early.s.elapsed > 4)
})
test('pointer cancellation, key releases and paused menus clear all motion', () => {
  const { s } = createDive()
  const ctl = steering(s)
  ctl.press(6, 300)
  assert.equal(ctl.press(7, 300), false)
  ctl.release(7)
  assert.equal(ctl.read().thrust, true)
  ctl.down('KeyW')
  ctl.down('ArrowRight')
  ctl.clear()
  assert.deepEqual(ctl.read(), neutral())
})
test('reef progress survives reload and upgrades never duplicate', async () => {
  const src = await load('src/worlds/progress.ts')
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (key) => data.get(key), setItem: (key, v) => data.set(key, v) },
    configurable: true,
  })
  try {
    const { useProgress, portalLink, waterRoute, water } = await import(src + '#first')
    assert.equal(portalLink(4), waterRoute)
    for (const id of [0, 1, 2, 3, 5]) assert.match(portalLink(id), /^#world\//)
    assert.equal(useProgress.getState().awards.length, 0)
    useProgress.getState().award('skipped', water)
    useProgress.getState().award('skipped', water)
    const restored = (await import(src + '#second')).useProgress
    assert.equal(restored.getState().awards[0].route, 'skipped')
    restored.getState().award('completed', water)
    restored.getState().award('skipped', water)
    assert.deepEqual(restored.getState().awards, [
      { slug: 'life-below-water', fragment: 'Contrast', route: 'completed' },
    ])
  } finally {
    delete globalThis.localStorage
  }
})
test('one short tap or keystroke before a frame starts the dive without forcing guided mode', () => {
  for (const method of ['key', 'touch']) {
    const { s, step } = createDive()
    const ctl = steering(s)
    if (method === 'key') {
      ctl.down('Space')
      ctl.up('Space')
    } else {
      ctl.press(5, 300)
      ctl.release(5)
    }
    step(1 / 30, ctl.read())
    assert.equal(s.stage, 'swim')
    assert.deepEqual(ctl.read(), neutral())
  }
})
test('a guided dive still finishes in 18 seconds with intermittent foreground stalls', () => {
  const { s, step } = createDive()
  const input = { ...neutral(), assist: true }
  const delta = [0.04, 0.2, 0.5, 0.025, 0.92, 0.05]
  let wall = 0
  for (let i = 0; wall < 24 && s.stage !== 'finished'; i++) {
    const dt = delta[i % delta.length]
    step(dt, input)
    wall += dt
  }
  assert.equal(s.stage, 'finished')
  assert.ok(wall >= 17 && wall < 18.5)
  assert.equal(s.tilt, 1)
})
test('blocked storage keeps one fragment for the active visit', async () => {
  const src = await load('src/worlds/progress.ts')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw Error('blocked')
    },
  })
  try {
    const { useProgress, water } = await import(src + '#blocked')
    useProgress.getState().award('skipped', water)
    useProgress.getState().award('completed', water)
    assert.equal(useProgress.getState().awards.length, 1)
    assert.equal(useProgress.getState().awards[0].route, 'completed')
  } finally {
    delete globalThis.localStorage
  }
})
