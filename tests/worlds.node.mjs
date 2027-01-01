import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { buildSync } from 'esbuild'

const names = ['wallet', 'balance', 'clearing', 'parkway', 'shutter']
const bundle = buildSync({
  stdin: {
    contents:
      "export {createTake} from './src/worlds/clock'; export * from './src/worlds/progress';" +
      names.map((k) => 'export {spec as ' + k + "} from './src/worlds/" + k + "';").join(''),
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'browser',
  define: { 'import.meta.env.BASE_URL': '"/"', 'process.env.NODE_ENV': '"production"' },
})
const src =
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
const lib = await import(src)
const start = (name, second = false) => lib.createTake(lib[name].mechanic, second)
for (const name of names) {
  test(name + ' uses supplied art and short, finite, recoverable takes', () => {
    for (const second of [false, true]) {
      for (const file of lib[name].assets(second))
        assert.ok(existsSync('public/assets/media/' + file + '.webp'))
      for (const hz of [24, 30, 60, 120])
        for (const control of ['tap', 'hold', 'guide', 'release']) {
          const g = start(name, second),
            s = g.s
          g.step(0.8)
          assert.equal(s.elapsed, 0)
          assert.equal(s.phase, 'ready')
          if (control === 'guide') g.guide()
          else {
            g.press()
            if (control === 'tap') g.release()
          }
          const sequence = new Set()
          let shot = -1
          for (let j = 0; j < 20 * hz && s.phase !== 'done'; j++) {
            if (control === 'release' && s.phase === 'play') {
              if (s.index !== shot) {
                shot = s.index
                g.press()
              }
              if (s.age > (name === 'shutter' ? 1.49 : 0.36)) g.release()
            }
            g.step(1 / hz)
            if (s.phase === 'play') sequence.add(s.index)
            else sequence.add(s.phase)
            assert.ok(
              [...s.values, ...s.rates, s.turn, s.velocity, ...s.marks].every(Number.isFinite),
            )
          }
          assert.deepEqual([...sequence], [0, 1, 2, 'show', 'won', 'done'])
          assert.ok(Math.abs(s.elapsed - (second ? 11.7 : 18)) < 0.07, s.elapsed)
          assert.deepEqual(s.values, [1, 1, 1])
          if (control === 'guide') assert.equal(s.locks, 0)
          if (control === 'release')
            assert.equal(s.locks, 3, name + ' ' + s.locks + ' hz ' + hz + ' second ' + second)
        }
    }
  })
}
test('wallet pulls left, snaps and settles', () => {
  const g = start('wallet')
  g.press()
  g.move(-0.18, 0)
  g.step(0.4)
  assert.ok(g.s.values[0] > 0.3 && g.s.values[0] < 0.6)
  g.move(-0.16, 0)
  g.release()
  g.step(0.5)
  assert.equal(g.s.locks, 1)
})
test('Zenon beam changes direction, then levels', () => {
  const g = start('balance')
  g.press()
  g.release()
  g.step(1)
  assert.ok(g.s.turn > 0.1)
  g.guide()
  for (let k = 0; k < 13; k++) g.step(1)
  assert.ok(Math.abs(g.s.turn) < 0.02)
})
test('dragging down shrinks Fuzz and lateral movement steers', () => {
  const g = start('clearing')
  g.press()
  g.move(0.1, -0.3)
  g.step(1)
  assert.ok(g.s.values[0] > 0.94 && g.s.turn > 0)
  g.clear()
  assert.equal(g.s.held, false)
  assert.equal(g.s.axis, 0)
})
test('a drawn bend stays in the bridge', () => {
  const g = start('parkway')
  g.press()
  g.move(-0.19, 0)
  g.step(1)
  const mark = g.s.marks[0]
  assert.ok(mark < -0.5)
  for (let i = 0; i < 5; i++) g.step(1)
  g.move(0.22, 0)
  g.step(0.1)
  assert.equal(g.s.marks[0], mark)
  assert.ok(g.s.marks[1] > 0.5)
})
test('a release inside the band makes an earlier cut', () => {
  const g = start('shutter')
  g.press()
  g.step(1)
  g.step(0.5)
  g.release()
  g.step(0.02)
  assert.equal(g.s.locks, 1)
  assert.ok(g.s.marks[0] > 1 && g.s.marks[0] < 2)
})
test('the nine awards retain order, ignore unknown records and preserve the reef', async () => {
  let saved = JSON.stringify([
    { slug: 'life-below-water', fragment: 'Contrast', route: 'completed' },
    null,
    { slug: 'unknown', route: 'skipped' },
  ])
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: () => saved, setItem: (_, s) => (saved = s) },
    configurable: true,
  })
  try {
    const { worlds, matchWorld, dockIndex, useProgress, upcoming, portalLink } = await import(
      src + '#progress'
    )
    const read = () => useProgress.getState().awards
    assert.equal(read().length, 1)
    for (const w of worlds) {
      assert.equal(matchWorld(w.route), w)
      assert.equal(matchWorld(w.again), w)
      assert.equal(matchWorld(w.study), undefined)
      assert.equal(dockIndex(w.dock), w.index)
      assert.equal(portalLink(w.index), w.route)
      useProgress.getState().award('skipped', w.p)
      useProgress.getState().award('completed', w.p)
      useProgress.getState().award('skipped', w.p)
      if (w.index === 3) assert.equal(upcoming(w.p, read()), worlds[5])
    }
    assert.equal(read().length, 9)
    assert.equal(new Set(read().map((x) => x.fragment)).size, 9)
    assert.ok(read().every((a) => a.route === 'completed'))
    assert.equal(upcoming(worlds[5].p, read()), undefined)
    assert.deepEqual((await import(src + '#reloaded')).useProgress.getState().awards, read())
  } finally {
    delete globalThis.localStorage
  }
})

test('two worlds open at once retain both fragments and never downgrade a completion', async () => {
  let saved = '[]'
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: () => saved, setItem: (_, v) => (saved = v) },
    configurable: true,
  })
  try {
    const a = await import(src + '#tabA'),
      b = await import(src + '#tabB')
    a.useProgress.getState().award('completed', a.worlds[3].p)
    b.useProgress.getState().award('skipped', b.worlds[5].p)
    a.useProgress.getState().award('completed', a.worlds[5].p)
    b.useProgress.getState().award('skipped', b.worlds[3].p)
    assert.deepEqual(
      JSON.parse(saved).map((a) => [a.fragment, a.route]),
      [
        ['Continuity', 'completed'],
        ['Timing', 'completed'],
      ],
    )
  } finally {
    delete globalThis.localStorage
  }
})

test('guided route through nine portals and worlds fits the four-minute story budget', async (t) => {
  const { default: R } = await import('@dimforge/rapier3d-compat')
  const { pilot, tick, gates } = await import('../src/void/motion.ts')
  const { createDive, neutral } = await import('../src/worlds/water/dive.ts')
  const { newBattle } = await import('../src/closing/battle.ts')
  await R.init()
  // Same timeline as the intro, inside tour and GSAP restoration.
  // This measures the scripted route and physics, excluding time spent
  // reading, loading, waiting for input or playing optional second takes.
  const fixed = 9.8 + 15 + 2.76
  for (const hz of [30, 60]) {
    let total = fixed
    function timeUntil(done, step, dt = 1 / hz) {
      for (let frame = 0; frame < 50 / dt && !done(); frame++) {
        step(dt)
        total += dt
      }
      assert(done())
    }
    for (const gate of gates) {
      const world = new R.World({ x: 0, y: -24, z: 0 })
      world.timestep = tick
      try {
        const actor = pilot(R, world, () => world.step())
        actor.guide(gate.id)
        timeUntil(
          () => actor.s.guide === -1 && actor.s.near === gate.id && actor.s.ground,
          () => actor.advance(0, 0, 0),
          tick,
        )
        total += 0.64 + tick
      } finally {
        world.free()
      }
      if (gate.id >= 6) {
        // Guide moves for rose turns, the three shelf locks and five label swaps,
        // including each 1.8 second award transition.
        total += [13 * 0.6, 7 * 0.42 + 3 * 0.65, 10 * 0.78][gate.id - 6] + 1.8
      } else if (gate.id === 4) {
        const dive = createDive(false)
        timeUntil(
          () => dive.s.stage === 'finished',
          (dt) => dive.step(dt, { ...neutral(), assist: true }),
        )
      } else {
        const game = start(names[gate.id === 5 ? 4 : gate.id])
        game.guide()
        timeUntil(
          () => game.s.phase === 'done',
          (dt) => game.step(dt),
        )
      }
    }
    const boss = newBattle()
    boss.guide()
    timeUntil(
      () => boss.s.won,
      (dt) => boss.step(dt),
    )
    t.diagnostic(hz + ' Hz simulated guided route in ' + total.toFixed(2) + ' seconds')
    assert(total < 240)
  }
})

test('all 36 game URLs round-trip without changing the project or fragment', () => {
  const routes = new Set()
  for (const w of lib.worlds) {
    for (const flat of [true, false])
      for (const second of [true, false]) {
        const url = lib.gameLink(w, flat, second)
        routes.add(url)
        assert.equal(lib.matchWorld(url), w)
        assert.equal(url.startsWith('#arcade/'), flat)
        assert.equal(url.endsWith('/second-take'), second)
      }
    assert.equal(lib.matchWorld(w.study), undefined)
  }
  assert.equal(routes.size, 36)
})

test('standalone brand stamps migrate once alongside the original collection', async () => {
  const saved = new Map([
    [
      'suriya:fragments:v1',
      JSON.stringify([{ slug: 'zenon', fragment: 'Priority', route: 'completed' }]),
    ],
    ['suriya:brands:v1:rooh-afza', 'won'],
    ['suriya:brands:v1:cleanie', 'seen'],
  ])
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k) => saved.get(k),
      setItem: (k, v) => saved.set(k, v),
      removeItem: (k) => saved.delete(k),
    },
    configurable: true,
  })
  try {
    const { useProgress } = await import(src + '#standalone')
    const awards = useProgress.getState().awards
    assert.deepEqual(
      awards.map((a) => [a.slug, a.route]),
      [
        ['zenon', 'completed'],
        ['rooh-afza', 'completed'],
        ['cleanie', 'skipped'],
      ],
    )
    assert.equal(saved.size, 1)
    assert.deepEqual((await import(src + '#migrated')).useProgress.getState().awards, awards)
  } finally {
    delete globalThis.localStorage
  }
})
