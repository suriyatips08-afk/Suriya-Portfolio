import test from 'node:test'
import { buildSync } from 'esbuild'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { readVisits, visit, forgetVisits } from '../src/app/visits.ts'

test('reading a study lights it once and creates no fragment records', () => {
  const data = new Map()
  const storage = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  try {
    forgetVisits()
    visit('zenon')
    visit('zenon')
    visit('paypal-redesign')
    const copy = readVisits()
    copy.length = 0
    assert.deepEqual(readVisits(), ['zenon', 'paypal-redesign'])
    assert.equal(data.size, 1)
    forgetVisits()
    assert.equal(data.size, 0)
    data.set('suriya:read:v1', 'not-json')
    assert.deepEqual(readVisits(), [])
    storage.getItem = storage.setItem = () => {
      throw Error('Storage disabled')
    }
    visit('zenon')
    assert.deepEqual(readVisits(), ['zenon'])
  } finally {
    forgetVisits()
    delete globalThis.localStorage
  }
})

test('project artwork, screen groups and film strips use real local WebP assets', async () => {
  const dir = 'public/assets/media/'
  const files = readdirSync(dir)
  for (const [name, count] of [
    ['zen-', 13],
    ['road-', 9],
    ['cut-', 9],
    ['reef-', 6],
  ]) {
    const group = files.filter((f) => f.startsWith(name) && f.endsWith('.webp'))
    assert.equal(group.length, count, name)
    for (const src of group) {
      assert.match(readFileSync(dir + src).toString('ascii', 8, 12), /^WEBP$/)
    }
  }
  const { outputFiles } = buildSync({
    stdin: {
      contents: "export * from './src/content/projects';export * from './src/studies/footage'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    write: false,
    define: { 'import.meta.env.BASE_URL': '"/"' },
  })
  const { projects, portfolio, table, dive, caseLink } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  const detail = readFileSync('src/studies/Studies.tsx', 'utf8')
  assert.equal(new Set(projects.map(caseLink)).size, 6)
  assert.equal(new Set(portfolio.map(caseLink)).size, 9)
  for (const project of portfolio) {
    assert.ok(detail.includes(project.slug), project.slug)
    assert.equal(caseLink(project), '#work/' + project.slug)
    if (project.film?.url.startsWith('/'))
      assert.ok(readFileSync('public' + project.film.url).length > 0)
  }
  assert.equal(projects[0].year, '2025')
  assert.equal(projects[1].gallery.length, 13)
  assert.equal(projects[2].gallery.length, 10)
  assert.equal(projects[3].gallery.length, 9)
  for (const frames of [dive, table]) {
    assert.ok(frames.every((frame, i) => !i || frame.time > frames[i - 1].time))
  }
  const frames = portfolio.flatMap((p) => [p.cover, ...(p.gallery || [])]).concat(dive, table)
  for (const { src, alt } of frames) {
    assert.ok(alt)
    assert.ok(files.includes(src.slice('/assets/media/'.length)), src)
  }
})

test('both linked PDF documents keep valid paths', () => {
  for (const file of [
    'public/PayPal_Redesign_Case_Study.pdf',
    'public/assets/media/Suriya_N - UIUX Design Resume.pdf',
  ]) {
    assert.equal(readFileSync(file).toString('ascii', 0, 5), '%PDF-')
  }
})
