import { Howl, Howler } from 'howler'
import { asset } from '../content/profile'
import { mix, cues, type Effect } from './score'

let pip: Howl | undefined
let enabled = false,
  paused = false,
  route = '#top',
  serial = 0
let buffers: AudioBuffer[] | undefined
let bank: Promise<AudioBuffer[]> | undefined
let voices: { source: AudioBufferSourceNode; gain: GainNode }[] = []
let offset = 0,
  start = 0
const stopped = () =>
  !enabled ||
  paused ||
  document.hidden ||
  Array.from(document.querySelectorAll('video')).some((v) => !v.paused && !v.ended)
function silence() {
  pip?.stop()
  if (!voices.length) return
  const now = Howler.ctx.currentTime
  offset = (offset + Math.max(0, now - start)) % 20
  for (const { source, gain } of voices) {
    source.stop()
    source.disconnect()
    gain.disconnect()
  }
  voices = []
}
export function sync() {
  if (stopped()) return silence()
  const ctx = Howler.ctx
  if (!ctx || !buffers) return
  const now = ctx.currentTime
  if (!voices.length) {
    start = now + 0.035
    voices = buffers.map((buffer) => {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain()
      source.buffer = buffer
      source.loop = true
      source.loopEnd = Math.min(20, buffer.duration)
      gain.gain.value = 0
      source.connect(gain).connect(Howler.masterGain)
      source.start(start, offset)
      return { source, gain }
    })
  }
  const levels = mix(route)
  voices.forEach(({ gain }, i) => {
    const g = gain.gain
    g.cancelScheduledValues(now)
    g.setTargetAtTime(levels[i], now, 0.18)
  })
}
export function scene(hash: string, pause: boolean) {
  if (route === hash && paused === pause) return
  route = hash
  paused = pause
  sync()
}
// Call during the original button gesture. Safari may deny a later async unlock.
export function audio(on: boolean, fail: () => void) {
  enabled = on
  const attempt = ++serial
  if (!on) {
    silence()
    Howler.mute(true)
    return
  }
  const rejected = () => {
    if (attempt === serial) {
      enabled = false
      silence()
      fail()
    }
  }
  try {
    Howler.autoSuspend = false
    pip ??= new Howl({ src: [asset('audio/pip.wav')], format: ['wav'], volume: 0.42 })
    const ctx = Howler.ctx
    if (!ctx) {
      rejected()
      return
    }
    Howler.mute(false)
    const ready = ctx.resume()
    if (!stopped()) pip.play()
    bank ??= Promise.all(
      ['paper', 'spring', 'ink'].map(async (name) => {
        const response = await fetch(asset('audio/' + name + '.mp3'))
        if (!response.ok) throw Error('Missing music')
        return ctx.decodeAudioData(await response.arrayBuffer())
      }),
    ).catch((err) => {
      bank = undefined
      throw err
    })
    Promise.all([ready, bank])
      .then(([, data]) => {
        if (attempt !== serial) return
        buffers = data
        sync()
      })
      .catch(rejected)
  } catch {
    rejected()
  }
}
export function tap() {
  if (enabled && !stopped()) pip?.play()
}
export function effect(which: Effect, pan = 0) {
  if (!enabled || stopped()) return
  const ctx = Howler.ctx
  if (!ctx || ctx.state !== 'running') return
  const [a, b, len] = cues[which],
    t = ctx.currentTime
  const tone = ctx.createOscillator(),
    gain = ctx.createGain()
  tone.type = which === 'land' || which === 'snap' ? 'triangle' : 'sine'
  tone.frequency.setValueAtTime(a, t)
  tone.frequency.exponentialRampToValueAtTime(b, t + len)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.055, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
  tone.connect(gain)
  const stereo = ctx.createStereoPanner?.()
  if (stereo) {
    stereo.pan.value = Math.min(1, Math.max(-1, pan))
    gain.connect(stereo).connect(Howler.masterGain)
  } else gain.connect(Howler.masterGain)
  tone.onended = () => {
    tone.disconnect()
    gain.disconnect()
    stereo?.disconnect()
  }
  tone.start(t)
  tone.stop(t + len + 0.015)
}
