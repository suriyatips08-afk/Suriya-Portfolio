import { clamp, smooth, spring } from './clock'
import type { PlaySpec } from './stage'
export const play: PlaySpec = {
  assets: () => ['cut-43', 'requiem-endgame', 'cut-35', 'cut-55', 'cut-26', 'cut-59'],
  takes: [
    [
      ['Left', 'Hold to rewind to the first player.', 'Rewind'],
      ['Right', 'Find the second player. Release on gold.', 'Rewind'],
      ['Cut', 'Release in the gold band between them.', 'Rewind'],
    ],
    [
      ['Hold', 'Hold the first shot a beat longer.', 'Hold shot'],
      ['Pause', 'Wait for the second mask.', 'Hold shot'],
      ['Cut', 'Release at the longer pause.', 'Rewind'],
    ],
  ],
  instructions:
    'Hold anywhere or press Space to wind back. Let go as the marker enters the gold band. Tap for a short push. Each release changes the length of the shot before the cut.',
  mechanic(s, dt, assist) {
    const i = s.index,
      p = s.values[i]
    if (s.locked) {
      s.values[i] += dt * (1 - p) * 4
      return true
    }
    if (s.pressed) s.velocity = 0.44
    if (s.released && Math.abs(p - 0.72) < 0.118) {
      s.marks[i] = s.age
      s.velocity = 0
      return true
    }
    const target = s.guide
      ? 0.72 * smooth(0.02, 0.6, s.age / s.period)
      : assist
        ? 0.72
        : s.held
          ? 1
          : 0.025
    const rate = assist ? 5.75 : s.held ? (s.second ? 0.79 : 0.86) : 0.32
    s.velocity += ((target - p) * rate - s.velocity) * (1 - Math.exp(-dt * 10))
    if (s.released && p < 0.12) s.velocity = 1.22
    s.values[i] = clamp(p + dt * s.velocity)
    if (assist && Math.abs(s.values[i] - 0.72) < 0.041) {
      s.velocity = 0
      s.marks[i] = s.age
      return true
    }
    return false
  },
}
