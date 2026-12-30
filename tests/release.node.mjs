import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { liteDevice } from '../src/app/quality.ts'
import { mix, cues } from '../src/app/score.ts'
test('initial resolution accounts for landscape phones, small screens, CPU and memory limits', () => {
  for (const input of [
    [375, 8, 8, false],
    [932, 8, 8, true],
    [1366, 4, 8, false],
    [1920, 8, 4, false],
  ])
    assert.equal(liteDevice(...input), true)
  for (const w of [1280, 1920, 3840]) assert.equal(liteDevice(w, 8, 8, false), false)
})
test('score adds layers in the Void and worlds and releases them in the finale', () => {
  const active = (path) => mix(path).filter(Boolean).length
  assert.deepEqual(
    ['#top', '#intro', '#void/zenon', '#world/zenon', '#boss', '#finale', '#work/zenon'].map(
      active,
    ),
    [1, 1, 2, 3, 3, 2, 1],
  )
  assert(mix('#world/life-below-water')[2] < mix('#world/zenon')[2])
  for (const [a, b, d] of Object.values(cues)) {
    assert(a > 0 && b > 0 && d > 0 && d < 1)
  }
})
test('all three music loops have identical MP3 format and frame count', () => {
  const frames = ['paper', 'spring', 'ink'].map((name) => {
    const bytes = readFileSync('public/audio/' + name + '.mp3')
    assert.equal(bytes.toString('ascii', 0, 3), 'ID3')
    let i = 10 + bytes.subarray(6, 10).reduce((n, i) => n * 128 + i, 0)
    let count = 0
    while (i < bytes.length) {
      assert.equal(bytes.readUInt16BE(i) & 0xfffe, 0xfffa)
      assert.equal(bytes[i + 2] & 0xfc, 0x74) // MPEG1 Layer III, 96 kbps, 48kHz
      count++
      i += 288 + ((bytes[i + 2] >> 1) & 1)
    }
    assert.equal(i, bytes.length)
    assert(Math.abs((count * 1152) / 48000 - 20) < 0.1)
    return count
  })
  assert.equal(new Set(frames).size, 1)
})
