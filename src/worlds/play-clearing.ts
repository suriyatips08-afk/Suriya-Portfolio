import { clamp, smooth, spring } from './clock'
import type { PlaySpec } from './stage'
export const play: PlaySpec = {
  assets: (second) => [second ? 'world-08' : 'world-01'],
  takes: [
    [
      ['Shrink', 'Shrink Fuzz to fit under the rail.', 'Shrink'],
      ['Pass', 'Slip through the broken fence.', 'Cross'],
      ['Grow', 'Grow until the windmill clears the grass.', 'Grow'],
    ],
    [
      ['Dusk', 'Drop beneath the moonlit fence.', 'Shrink'],
      ['Path', 'Steer through the clearing.', 'Cross'],
      ['Frame', 'Reframe the windmill in moonlight.', 'Frame'],
    ],
  ],
  instructions:
    'Drag down to shrink, hold to cross, then drag up to grow. Tap each action or use E or Space. The side arrows adjust the sightline.',
  mechanic(s, dt, assist) {
    const i = s.index
    s.turn = clamp(s.turn + dt * s.axis * 1.6 + s.drag * 2.8, -1, 1)
    if (s.locked) s.goal = 1
    else if (s.held && s.moving && i !== 1) s.goal = clamp((i === 0 ? -1 : 1) * s.dy * 3.8)
    else if (s.held) s.goal = clamp(s.goal + dt * 0.75)
    if (s.guide) s.goal = Math.max(s.goal, smooth(0.015, i === 1 ? 0.55 : 0.72, s.age / s.period))
    else if (assist || s.locked || (s.released && !s.moving)) s.goal = 1
    return (
      spring(
        s,
        i,
        s.goal,
        dt,
        i === 1 ? (s.second ? 15 : 8) : 23,
        i === 1 ? (s.second ? 7.5 : 5.65) : 8.6,
      ) > 0.962
    )
  },
}
