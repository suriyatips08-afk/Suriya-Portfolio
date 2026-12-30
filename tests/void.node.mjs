import { test } from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { pilot, gates, expression, radius, tick } from '../src/void/motion.ts'
await R.init()
function play(cb) {
  const world = new R.World({ x: 0, y: -24, z: 0 })
  world.timestep = tick
  try {
    const a = pilot(R, world, () => world.step())
    function run(n, h = 0, f = 0, yaw = 0) {
      for (let i = 0; i < n; i++) a.advance(h, f, yaw)
    }
    cb(a, a.s, run)
  } finally {
    world.free()
  }
}
for (const g of gates) {
  test('guided visit ' + g.id, () =>
    play((p, s, run) => {
      p.guide(g.id)
      run(170)
      assert.equal(s.leaps, 1)
      assert.equal(s.guide, -1)
      assert.equal(s.near, g.id)
      assert.equal(s.spawn, 0)
      assert.ok(s.landing === 0 && s.ground)
    }),
  )
  test('manual jump ' + g.id, () =>
    play((p, s, run) => {
      run(44)
      run(39, 0, 1, g.angle)
      p.jump()
      run(86, 0, 1, g.angle)
      assert.equal(s.leaps, 1)
      assert.equal(s.near, g.id)
      assert.equal(s.spawn, 0)
    }),
  )
}
test('fall and return without penalty', () =>
  play((p, s, run) => {
    run(60)
    run(70, 0, -1)
    assert(s.y < 0)
    run(120)
    assert.equal(s.spawn, 1)
    assert.equal(s.near, -1)
    assert(Math.abs(s.y - radius) < 0.01 && s.ground)
  }))
test('interrupt guided movement, reset, steer onto first bridge', () =>
  play((p, s, run) => {
    p.guide(4)
    run(8)
    run(2, -1)
    assert.equal(s.guide, -1)
    p.home()
    run(40)
    run(40, 0, 1)
    p.jump()
    run(74, 0, 1)
    assert.equal(s.near, 0)
  }))
test('all expressions and 20 second idle', () => {
  const m = (n, ...flags) => expression(n, ...flags)
  assert.equal(m(19.99), 'idle')
  assert.equal(m(20), 'sleeping')
  assert.equal(m(0, true), 'scared')
  assert.equal(m(0, false, true), 'victorious')
  assert.equal(m(0, false, false, true), 'excited')
  assert.equal(m(0, false, false, false, false, true), 'curious')
})
test('choose a different cover from each dock', () =>
  play((p, s, run) => {
    for (const g of gates) {
      p.guide(g.id)
      run(183)
      assert.equal(s.near, g.id)
      assert.equal(s.spawn, g.id)
    }
  }))
test('first jump clears the gap after the approach slows', () =>
  play((p, s, run) => {
    run(60)
    run(28, 0, 1)
    run(27, 0, 0.42)
    p.jump()
    run(118, 0, 1)
    assert.equal(s.spawn, 0)
    assert.equal(s.near, 0)
  }))
test('guide reaches all gates from 48 off-centre approaches', () =>
  play((p, s, run) => {
    for (let k = 0; k < 12; k++) {
      for (const frames of [10, 25, 39, 46]) {
        for (const g of gates) {
          p.home()
          run(44)
          run(frames, 0, 1, (k * Math.PI) / 6)
          p.guide(g.id)
          run(190)
          assert.equal(s.near, g.id)
        }
      }
    }
  }))
