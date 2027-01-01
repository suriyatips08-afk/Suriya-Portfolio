import { readFileSync, readdirSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
const dir = process.argv[2] || 'pages'
const html = readFileSync(dir + '/index.html', 'utf8')
const prefix = dir === 'pages' ? '/Suriya-Portfolio/' : '/'
for (const [, resource] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (resource.startsWith('mailto:')) continue
  assert(resource.startsWith(prefix), resource)
  assert(statSync(dir + '/' + decodeURIComponent(resource.slice(prefix.length))).size > 0, resource)
}
const media = 'assets/media/'
const covers = [
  'fuzz',
  'paypal-916',
  'paypal-913',
  'zenon',
  'world-01',
  'colonial-frame',
  'life-below-water',
  'requiem-endgame',
  'brand-rose',
  'brand-spray',
  'brand-mango',
].map((x) => media + x + '.webp')
const statics = readdirSync(dir + '/static')
function chunk(prefix) {
  const matches = statics.filter((f) => f.startsWith(prefix) && f.endsWith('.js'))
  assert.equal(matches.length, 1, 'Expected one ' + prefix + ' chunk')
  return 'static/' + matches[0]
}
// Walk static imports only. Each route requests its renderer on demand.
function modules(...roots) {
  const found = new Set()
  function visit(file) {
    if (found.has(file)) return
    found.add(file)
    const js = readFileSync(dir + '/' + file, 'utf8')
    for (const [, name] of js.matchAll(/(?:from\s*|import\s*)["']\.\/([^"']+\.js)["']/g))
      visit('static/' + name)
  }
  roots.map(chunk).forEach(visit)
  return [...found]
}
const initial = modules('index-')
const engine = modules('shatter-', 'engine-').filter((f) => !initial.includes(f))
const reef = modules('render-', 'Water-').filter((f) => !initial.includes(f))
const extra = reef.filter((f) => !engine.includes(f))
for (const part of [
  'shatter-',
  'engine-',
  'react-three-rapier.esm-',
  'render-',
  'Water-',
  'dive-',
  'three.module-',
  'fuzz-',
]) {
  const name = chunk(part)
  assert(!initial.includes(name) && !html.includes(name), 'Unexpected eager module ' + name)
  assert(engine.includes(name) || reef.includes(name), 'Unaccounted module ' + name)
}
assert(!reef.includes(chunk('react-three-rapier.esm-')))
for (const root of ['Water-', 'render-']) assert(extra.includes(chunk(root)))
const base = [
  'index.html',
  'favicon.svg',
  ...initial,
  ...statics.filter((f) => !f.endsWith('.js')).map((f) => 'static/' + f),
]
const intro = ['fuzz-intro', 'paypal-frame', 'world-01', 'life-below-water'].map(
  (x) => media + x + '.webp',
)
function total(files, compress = false) {
  return files.reduce((sum, file) => {
    const data = readFileSync(dir + '/' + file)
    return (
      sum + (compress && /\.(html|js|css|svg)$/.test(file) ? gzipSync(data).length : data.length)
    )
  }, 0)
}
for (const [label, files] of [
  ['Template', intro],
  ['Editorial page with all covers', covers],
]) {
  const n = total([...base, ...files])
  console.log(label, n, 'bytes before compression')
  assert(n < 3_000_000)
}
const moreCovers = [
  'zenon',
  'colonial-frame',
  'requiem-endgame',
  'brand-rose',
  'brand-spray',
  'brand-mango',
].map((x) => media + x + '.webp')
const withFall = total([...base, ...intro, ...engine, ...moreCovers], true)
console.log(
  'Additional on-demand 3D modules',
  total(engine),
  'raw bytes,',
  total(engine, true),
  'gzip bytes',
)
console.log('Opening and playable Void with all covers, gzip estimate', withFall, 'bytes')
assert(withFall < 3_000_000)
console.log('Direct reef, deferred gzip bytes', total(reef, true))
console.log('Additional reef after the Void, gzip bytes', total(extra, true))
console.log('Estimated gzip bytes through the reef', withFall + total(extra, true))
assert(withFall + total(extra, true) < 3_000_000)
const worlds = ['wallet-', 'balance-', 'clearing-', 'parkway-', 'shutter-']
for (const part of ['Inside-', 'Boss-', 'Poster-']) {
  const file = chunk(part)
  assert(
    ![...initial, ...engine, ...reef].includes(file) && !html.includes(file),
    'Unexpected eager closing scene ' + file,
  )
}
// An explicit 2D visit never requires installing a GL context or loading Three.
const arcadeModules = [
  'Arcade-',
  'flat-',
  'Player-',
  'Water-',
  ...worlds.map((name) => 'play-' + name),
]
const light = modules(...arcadeModules)
for (const part of [
  'engine-',
  'shatter-',
  'stage-',
  'react-three-rapier.esm-',
  'three.module-',
  'render-',
  ...worlds,
])
  assert(!light.includes(chunk(part)), '2D route depends on ' + part)
for (const part of arcadeModules)
  assert(!initial.includes(chunk(part)), 'Unexpected eager game module ' + part)
const hubTotal = total([
  ...base,
  ...modules('Arcade-').filter((f) => !initial.includes(f)),
  media + 'paypal-frame.webp',
  ...covers.slice(3),
  media + 'fuzz-intro.webp',
])
console.log('2D hub with all nine covers', hubTotal, 'bytes before compression')
assert(hubTotal < 3_000_000)
const shared = modules('Player-')
for (const name of ['Player-', ...worlds]) {
  const file = chunk(name)
  assert(
    ![...initial, ...reef, ...engine].includes(file) && !html.includes(file),
    'Unexpected eager world ' + file,
  )
}
for (const name of worlds) {
  const deps = [...new Set([...shared, ...modules(name, 'stage-')])]
  for (const other of [...worlds, 'render-', 'Water-', 'react-three-rapier.esm-']) {
    if (name !== other) assert(!deps.includes(chunk(other)), name + ' imports ' + other)
  }
  console.log(
    name.slice(0, -1),
    'additional JS after Void, gzip bytes',
    total(
      deps.filter((f) => !engine.includes(f) && !initial.includes(f)),
      true,
    ),
  )
}
for (const wav of ['pip.wav', 'trap.wav']) {
  const data = readFileSync(dir + '/audio/' + wav)
  assert.equal(data.toString('ascii', 8, 12), 'WAVE')
}
for (const layer of ['paper', 'spring', 'ink']) {
  const file = 'audio/' + layer + '.mp3'
  assert(!html.includes(file))
  const original = readFileSync('public/' + file)
  assert(original.length < 250000 && original.equals(readFileSync(dir + '/' + file)))
}
const documents = [
  'PayPal_Redesign_Case_Study.pdf',
  'poster_compressed.pdf',
  media + 'Suriya_N - UIUX Design Resume.pdf',
  media + 'Artboard_2_merged.pdf',
]
for (const file of documents)
  assert.equal(
    readFileSync(dir + '/' + file)
      .subarray(0, 5)
      .toString(),
    '%PDF-',
  )
for (const file of readdirSync('public/assets/media')) {
  assert(
    readFileSync('public/' + media + file).equals(readFileSync(dir + '/' + media + file)),
    file,
  )
}
console.log('Static paths, media, document headers and budget OK.')
