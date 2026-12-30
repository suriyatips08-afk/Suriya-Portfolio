import { clamp, smooth, spring } from './clock'
import type { PlaySpec } from './stage'
export const play: PlaySpec = {
  assets: () => ['road-2', 'road-6', 'road-7'],
  takes: [
    [
      ['Bonnet', 'Hold to draw from the open bonnet.', 'Draw line'],
      ['Forest', 'Carry the stroke through the forest.', 'Cross road'],
      ['Station', 'Finish the bridge at the station.', 'Connect'],
    ],
    [
      ['Curve', 'Drag sideways to bend the stroke.', 'Bend trail'],
      ['Road', 'Choose a curve across the road.', 'Bend trail'],
      ['Station', 'Guide the last bend to the station.', 'Bend trail'],
    ],
  ],
  instructions:
    'Hold the scene, E or Space to extend the ink. Move sideways or use the arrows to change its curve. Each finished segment hardens into a bridge for the car.',
  mechanic(s, dt, assist) {
    const i = s.index
    if (!s.locked) {
      s.marks[i] = s.guide
        ? [0.25, -0.33, 0.45][i] * smooth(0, 0.51, s.age / s.period)
        : clamp(s.marks[i] + s.drag * 4 + dt * s.axis, -1, 1)
      if (s.pressed) s.goal = 1
      const drive = s.held || s.goal || assist
      const speed = s.guide ? 1.21 / s.period : assist ? 1.52 : s.held ? 0.46 : 0.33
      s.rates[i] += ((drive ? speed : 0) - s.rates[i]) * (1 - Math.exp(-dt * 8))
      s.values[i] = clamp(s.values[i] + dt * s.rates[i] * (s.second && !s.guide ? 1.69 : 1))
    }
    return s.values[i] >= 0.999
  },
}
