import type { Howl } from 'howler'
import { asset } from '../content/profile'
import { useUI } from '../app/store'

export type Cue = 'sigh' | 'pluck' | 'split' | 'drop'
export function createFoley() {
  let track: Howl | undefined
  let closed = false
  function prime() {
    if (useUI.getState().sound && !track) {
      import('howler')
        .then(({ Howl }) => {
          if (!track && !closed)
            track = new Howl({
              src: [asset('audio/trap.wav')],
              format: ['wav'],
              volume: 0.58,
              sprite: { sigh: [0, 640], pluck: [700, 175], split: [950, 540], drop: [1600, 1500] },
            })
        })
        .catch(() => {})
    } else if (!useUI.getState().sound) track?.stop()
  }
  prime()
  const unsubscribe = useUI.subscribe(prime)
  return {
    play: (key: Cue) => track?.play(key),
    stop: () => track?.stop(),
    dispose() {
      closed = true
      unsubscribe()
      track?.unload()
    },
  }
}
