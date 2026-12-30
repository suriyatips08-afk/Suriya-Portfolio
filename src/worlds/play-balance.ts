import { clamp, smooth, spring } from './clock'
import type { PlaySpec } from './stage'
export const play: PlaySpec = {
  assets: () => ['zen-shield'],
  takes: [
    [
      ['Alert', 'Give the alert more weight.', 'Weight alert'],
      ['Chart', 'Slide the chart to the right.', 'Shift chart'],
      ['Navigation', 'Move navigation to level the beam.', 'Balance'],
    ],
    [
      ['Weight', 'Shift the counterweight left.', 'Move left'],
      ['Chart', 'Let the chart take priority.', 'Lift chart'],
      ['Alert', 'Return the focus to the alert.', 'Refocus'],
    ],
  ],
  instructions:
    'Tap or hold to change the weight. Drag sideways or use the arrows to shift the counterweight. E and Space move each piece into place. The beam shows which element carries more visual weight.',
  mechanic(s, dt, assist) {
    const i = s.index,
      dir = s.second && i === 0 ? -1 : 1
    s.goal = s.guide
      ? Math.max(s.goal, smooth(0.06, 0.72, s.age / s.period))
      : assist || s.locked || (s.released && !s.moving)
        ? 1
        : clamp(s.goal + dir * (s.drag * 3.6 + dt * s.axis) + dt * (s.held && !s.moving ? 0.94 : 0))
    const done = spring(s, i, s.goal, dt, 65, 11)
    const [a, b, c] = s.values
    const moment = s.second
      ? a * 0.23 - b * 0.41 + c * 0.18
      : -0.145 + a * 0.385 - b * 0.152 - c * 0.088
    s.velocity += dt * ((moment - s.turn) * 43 - 5.5 * s.velocity)
    s.turn += s.velocity * dt
    return done > 0.955
  },
}
