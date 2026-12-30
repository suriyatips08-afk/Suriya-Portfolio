import { clamp, smooth, spring } from './clock'
import type { PlaySpec } from './stage'
export const play: PlaySpec = {
  assets: () => ['paypal-916', 'paypal-919', 'paypal-925'],
  takes: [
    [
      ['Send', 'Pull Send left, under the cards.', 'Snap Send'],
      ['Recipient', 'Move the recipient below Send.', 'Add recipient'],
      ['Amount', 'Snap the amount into the review.', 'Add amount'],
    ],
    [
      ['Receive', 'Place Receive below the same cards.', 'Place Receive'],
      ['Send', 'Place Send below Receive.', 'Place Send'],
      ['Home', 'Align the two actions on Home.', 'Align actions'],
    ],
  ],
  instructions:
    'Drag the bright tile toward the phone, or tap to snap it in place. The left arrow, E or Space also pulls the tile. This is a layout exercise. No payment details are needed.',
  mechanic(s, dt, assist) {
    const i = s.index
    if (s.guide) s.goal = Math.max(s.goal, smooth(0.05, 0.77, s.age / s.period))
    else if (s.locked || assist || (s.released && !s.moving)) s.goal = 1
    else if (s.moving) s.goal = clamp(s.goal - s.drag * 2.45)
    else s.goal = clamp(s.goal + dt * ((s.held ? 0.95 : 0) - s.axis * 1.12))
    if (s.goal > 0.69 && !s.guide) s.goal = 1
    const x = spring(s, i, s.goal, dt, s.goal === 1 ? 116 : 225, s.goal === 1 ? 12 : 22)
    return x > 0.963 && s.goal === 1
  },
}
