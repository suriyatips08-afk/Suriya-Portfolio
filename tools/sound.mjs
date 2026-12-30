import { writeFileSync } from 'node:fs'
// A single softened click. Mono 16-bit PCM.
const rate = 24000,
  count = 1680,
  b = Buffer.alloc(44 + 2 * count)
b.write('RIFF')
b.writeUInt32LE(b.length - 8, 4)
b.write('WAVEfmt ', 8)
b.writeUInt32LE(16, 16)
b.writeUInt16LE(1, 20)
b.writeUInt16LE(1, 22)
b.writeUInt32LE(rate, 24)
b.writeUInt32LE(rate * 2, 28)
b.writeUInt16LE(2, 32)
b.writeUInt16LE(16, 34)
b.write('data', 36)
b.writeUInt32LE(count * 2, 40)
for (let i = 0; i < count; i++) {
  const t = i / rate,
    wave = Math.sin(2 * Math.PI * (550 * t - 1650 * t * t))
  b.writeInt16LE(Math.round(wave * Math.min(1, i / 42) * Math.exp(-88 * t) * 11500), 44 + i * 2)
}
writeFileSync(new URL('../public/audio/pip.wav', import.meta.url), b)
