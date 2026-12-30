import { create } from 'zustand'
import { useEffect } from 'react'
import { audio, tap, sync, scene } from './audio'

type State = {
  shake: boolean
  setShake: (value: boolean) => void
  sound: boolean
  unavailable: boolean
  menu: boolean
  setMenu: (open: boolean) => void
  toggle: () => void
}

export const useUI = create<State>((set, get) => ({
  shake: false,
  setShake: (shake) => set({ shake }),
  sound: false,
  unavailable: false,
  menu: false,
  setMenu: (menu) => set({ menu }),
  toggle: () => {
    const sound = !get().sound
    set({ sound, unavailable: false })
    audio(sound, () => set({ sound: false, unavailable: true }))
  },
}))

export function useSoundstage(route: string) {
  const menu = useUI((s) => s.menu)
  useEffect(() => {
    const watch = () =>
      scene(
        route,
        menu ||
          !!document.querySelector('.trap .pause-intro[aria-label="Play intro"],dialog[open]'),
      )
    watch()
    // Native dialogs can be opened independently of the command menu.
    const observer = new MutationObserver((records) => {
      if (
        records.some((change) => {
          if (change.type === 'attributes')
            return (
              change.attributeName === 'open' ||
              (change.target instanceof Element && change.target.matches('.pause-intro'))
            )
          return [...change.addedNodes, ...change.removedNodes].some(
            (n) => n instanceof HTMLDialogElement,
          )
        })
      )
        watch()
    })
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open', 'aria-label'],
    })
    document.addEventListener('close', watch, true)
    return () => {
      observer.disconnect()
      document.removeEventListener('close', watch, true)
    }
  }, [route, menu])
}

document.addEventListener('click', (event) => {
  const target = event.target
  if (target instanceof Element && target.closest('a,button,summary') && !target.closest('.sound'))
    tap()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) document.querySelectorAll('video').forEach((v) => v.pause())
  sync()
})
for (const event of ['play', 'pause', 'ended', 'error'])
  document.addEventListener(
    event,
    (e) => {
      if (e.target instanceof HTMLVideoElement) sync()
    },
    true,
  )
