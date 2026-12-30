// Gain targets only. All three stems share a clock, including the silent ones.
export function mix(hash: string) {
  if (hash === '#boss') return [0.43, 0.32, 0.51]
  if (hash.startsWith('#world/') || hash.startsWith('#arcade/'))
    return hash.includes('life-below-water') ? [0.52, 0.11, 0.12] : [0.44, 0.29, 0.29]
  if (hash.startsWith('#void') || hash === '#arcade') return [0.48, 0.27, 0]
  if (['#inside', '#journey', '#constellation', '#playground'].includes(hash))
    return [0.41, 0.23, 0.14]
  if (hash === '#finale') return [0.39, 0.13, 0]
  return [hash === '#intro' ? 0.44 : 0.24, 0, 0]
}
export const cues = {
  jump: [208, 496, 0.16],
  land: [156, 72, 0.11],
  enter: [335, 755, 0.34],
  piece: [533, 940, 0.22],
  bubble: [293, 636, 0.16],
  snap: [247, 135, 0.085],
  restore: [415, 830, 0.48],
  launch: [132, 996, 0.78],
}
export type Effect = keyof typeof cues
