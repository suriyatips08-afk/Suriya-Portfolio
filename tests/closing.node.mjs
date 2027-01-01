import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { newBattle, slot } from '../src/closing/battle.ts'
import { simulate } from '../src/closing/physics.ts'
import { confirmDelivery } from '../src/portfolio/delivery.ts'

test('nothing happens until input, then guided play takes 45s', () => {
  for (const hz of [24, 30, 60, 120]) {
    const b = newBattle()
    for (let i = 0; i < 50; i++) b.step(1)
    assert.equal(b.s.started, false)
    assert.equal(b.count(), 0)
    b.guide()
    for (let i = 1; i <= 45 * hz; i++) {
      b.step(1 / hz)
      assert.equal(b.s.round, Math.min(2, Math.floor(i / hz / 15)))
      assert.equal(b.s.won, i === 45 * hz)
    }
    assert.equal(b.s.assisted, 15)
  }
})
test('the boss finishes after a single input even on uneven slow frames', () => {
  const b = newBattle()
  b.hit()
  for (let i = 0; i < 900 && !b.s.won; i++) b.step([0.016, 0.085, 0.22, 0.47][i % 4])
  assert(b.s.won)
  assert(b.s.time <= 45.01)
  assert.equal(b.s.assisted, 14)
  assert.equal(b.count(), 9)
})
test('invalid drag can be retried and correct placement stays put through the snap', () => {
  const b = newBattle()
  b.hit(0)
  b.hit(0)
  assert.equal(b.count(), 1)
  b.hit()
  b.hit()
  b.step(1)
  b.step(0.3)
  assert.equal(b.s.round, 1)
  b.start(b.block(2))
  b.move({ x: -140, y: 450 })
  b.drop()
  assert.equal(b.count(), 0)
  b.start(b.block(2))
  b.move(slot(2))
  b.drop()
  assert.deepEqual(b.block(2), slot(2))
  b.step(0.2)
  assert.deepEqual(b.block(2), slot(2))
  b.start(b.block(1))
  b.drop()
  b.hit()
  b.step(1)
  b.step(0.3)
  assert.equal(b.s.round, 2)
  for (let i = 0; i < 9; i++) b.hit()
  b.step(1)
  b.step(0.3)
  assert(b.s.won)
  assert.equal(b.s.assisted, 0)
})
test('Lab supports reversed, zero and positive gravity and collisions', () => {
  const dot = { x: 0.5, y: 0.5, vx: 0, vy: 0, r: 0.07, spin: 0, angle: 0, glyph: 'A', ink: '#111' }
  for (const g of [-1, 0, 1, 2]) {
    const p = { ...dot }
    for (let i = 0; i < 400; i++) simulate([p], 1, 1, g, 1 / 30)
    assert(Math.abs(p.y - (g > 0 ? 0.93 : g === 0 ? 0.5 : 0.07)) < 1e-10)
  }
  const a = { ...dot, vx: 0.15 },
    b = { ...dot, x: 0.635, vx: -0.15 }
  simulate([a, b], 1, 1, 0, 0.02)
  assert(a.vx < 0 && b.vx > 0)
  assert(b.x - a.x >= 0.14 - 1e-8)
})
test('only an affirmative JSON response and positive HTTP status can launch mail', async () => {
  for (const success of [false, 'false', '1', '', 1, undefined, null])
    await assert.rejects(() => confirmDelivery(Response.json({ success })))
  await assert.rejects(() => confirmDelivery(new Response('<html>Activate</html>')))
  await assert.rejects(() => confirmDelivery(Response.json({ success: true }, { status: 500 })))
  for (const success of [true, 'true']) await confirmDelivery(Response.json({ success }))
})
test('poster preserves reading order, appends unseen awards and never fabricates progress', async () => {
  const bundle = buildSync({
    stdin: {
      contents: "export * from './src/closing/print'; export * from './src/worlds/progress'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'browser',
    define: { 'import.meta.env.BASE_URL': '"/"', 'process.env.NODE_ENV': '"production"' },
  })
  const { worlds, routePrint } = await import(
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
  )
  const slug = (i) => worlds[i].p.slug
  const data = routePrint(
    [
      { slug: slug(4), fragment: 'Contrast', route: 'skipped' },
      { slug: slug(1), fragment: 'Priority', route: 'completed' },
    ],
    [slug(1), 'unknown', slug(5), slug(1)],
  )
  assert.deepEqual(
    data.map((t) => t.w.index),
    [1, 5, 4, 0, 2, 3, 6, 7, 8],
  )
  assert.deepEqual(
    data.filter((t) => t.read).map((t) => t.w.index),
    [1, 5],
  )
  assert.equal(data[2].award.route, 'skipped')
  assert.equal(data[0].award.route, 'completed')
  assert(!routePrint([], []).some((t) => t.read || t.award))
})
