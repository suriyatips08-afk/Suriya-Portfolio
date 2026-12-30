// Original noise, filtered air, a spring impulse, and granular paper impacts.
import { writeFileSync } from 'node:fs'
const rate = 24000,
  count = Math.round(rate * 3.15),
  b = Buffer.alloc(44 + count * 2)
b.write('RIFF')
b.writeUInt32LE(b.length - 8, 4)
b.write('WAVEfmt ', 8)
b.writeUInt32LE(16, 16)
b.writeUInt16LE(1, 20)
b.writeUInt16LE(1, 22)
b.writeUInt32LE(rate, 24)
b.writeUInt32LE(2 * rate, 28)
b.writeUInt16LE(2, 32)
b.writeUInt16LE(16, 34)
b.write('data', 36)
b.writeUInt32LE(2 * count, 40)
let seed = 234,
  low = 0,
  mid = 0,
  impulse = 0
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const env = (x) => Math.sin(Math.PI * Math.max(0, Math.min(1, x)))
for (let i = 0; i < count; i++) {
  const t = i / rate,
    r = rand() * 2 - 1
  low += (r - low) * 0.034
  mid += (r - mid) * 0.23
  let value = 0
  if (t < 0.64) value = (mid - low) * 0.48 * env((t / 0.64) ** 0.7)
  else if (t >= 0.7 && t < 0.875) {
    const s = t - 0.7
    value =
      (Math.sin((4320 - 10400 * s) * s) + r * 0.22) *
      0.36 *
      Math.exp(-28 * s) *
      env(Math.min(0.5, s * 320))
  } else if (t >= 0.95 && t < 1.49) {
    const s = t - 0.95
    if (rand() < 0.005) impulse = 0.22 + rand() * 0.58
    impulse *= 0.94
    value = impulse * (r - mid) * Math.exp(-s * 2) * env(Math.min(0.5, (0.54 - s) * 30))
  } else if (t >= 1.6) {
    const s = t - 1.6
    value =
      (low * 1.22 + mid * 0.14) * env(Math.sqrt(s / 1.5)) +
      0.45 * Math.sin((470 - 240 * s) * s) * Math.exp(-11 * s)
  }
  b.writeInt16LE(Math.round(29000 * Math.tanh(value)), 44 + i * 2)
}
writeFileSync(new URL('../public/audio/trap.wav', import.meta.url), b)
