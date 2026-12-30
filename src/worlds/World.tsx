import { useEffect, useState, type ReactNode } from 'react'
import { finishWorld, gameLink, type WorldInfo } from './progress'
import './water/water.css'

// Keep the imports separate so Vite only preloads the chosen renderer's dependencies.
const loadFlat = () => import('./flat')
const loadReef3D = () => import('./water/render')

const loaders = [
  () => import('./wallet'),
  () => import('./balance'),
  () => import('./clearing'),
  () => import('./parkway'),
  null,
  () => import('./shutter'),
]
const plays = [
  () => import('./play-wallet'),
  () => import('./play-balance'),
  () => import('./play-clearing'),
  () => import('./play-parkway'),
  null,
  () => import('./play-shutter'),
]
export function World({
  world,
  second,
  flat,
}: {
  world: WorldInfo
  second: boolean
  flat: boolean
}) {
  const [view, set] = useState<ReactNode>()
  const [failed, error] = useState(false)
  useEffect(() => {
    let active = true
    const fail = () => {
      if (!active) return
      active = false
      if (!flat) location.replace(gameLink(world, true, second))
      else error(true)
    }
    const expiry = window.setTimeout(fail, flat ? 18000 : 9000)
    async function enter() {
      const load = loaders[world.index]
      const play = plays[world.index]
      if (!load || !play) {
        const [{ DiveScreen }, { renderDive }] = await Promise.all([
          import('./water/Water'),
          flat ? loadFlat() : loadReef3D(),
        ])
        if (active) set(<DiveScreen second={second} render={renderDive} flat={flat} />)
      } else if (flat) {
        const [{ Player, artwork }, { play: spec }, { renderFlat }] = await Promise.all([
          import('./Player'),
          play(),
          loadFlat(),
        ])
        const images = await artwork(spec.assets, second)
        if (active)
          set(
            <Player
              {...{ world, second, images, spec, flat }}
              render={(canvas) => renderFlat(canvas, world.index, spec, images, second)}
            />,
          )
      } else {
        const [{ Player, artwork }, { spec }, { renderStage }] = await Promise.all([
          import('./Player'),
          load(),
          import('./stage'),
        ])
        const images = await artwork(spec.assets, second)
        if (active)
          set(
            <Player
              {...{ world, second, images, spec, flat }}
              render={(canvas) => renderStage(canvas, spec, images, second)}
            />,
          )
      }
    }
    enter()
      .catch(fail)
      .finally(() => clearTimeout(expiry))
    return () => {
      active = false
      clearTimeout(expiry)
    }
  }, [world, second, flat])
  return (
    view ?? (
      <main className="dive dive-wait">
        <h1>{world.p.title}</h1>
        <p role="status">
          {failed
            ? 'The game artwork couldn’t load.'
            : 'Preparing ' + world.game.toLowerCase() + '…'}
        </p>
        {failed && (
          <button className="pill" onClick={() => location.reload()}>
            Retry
          </button>
        )}
        {!flat && <a href={gameLink(world, true, second)}>Play in 2D</a>}
        <button className="pill" onClick={() => finishWorld(world, 'skipped')}>
          Skip to case
        </button>
      </main>
    )
  )
}
