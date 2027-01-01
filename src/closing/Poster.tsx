import { useState, useRef, useEffect } from 'react'
import { Download, X } from 'lucide-react'
import { profile, media } from '../content/profile'
import { readVisits } from '../app/visits'
import { worlds, useProgress } from '../worlds/progress'
import { paintPoster, routePrint } from './print'
import { Modal } from '../app/Chrome'
import './poster.css'
export default function Poster({ back }: { back: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const awards = useProgress((s) => s.awards)
  const [url, set] = useState(''),
    [error, fail] = useState(false),
    [seed, retry] = useState(0)
  useEffect(() => {
    const art = worlds
      .map((w) => (w.index === 3 ? media('road-6.webp') : w.p.cover.src))
      .concat(media('fuzz.webp'))
      .map((src) => {
        const img = new Image()
        img.src = src
        return img
      })
    let active = true,
      link = ''
    set('')
    fail(false)
    function error() {
      if (active) fail(true)
    }
    Promise.all([
      ...art.map((im) => im.decode()),
      document.fonts.load('800 80px Bricolage'),
      document.fonts.load('600 37px JetBrains'),
    ])
      .then(() => {
        if (!active) return
        const el = canvas.current!
        paintPoster(el.getContext('2d')!, routePrint(awards, readVisits()), art)
        el.toBlob((blob) => {
          if (!active) return
          if (!blob) {
            error()
            return
          }
          link = URL.createObjectURL(blob)
          set(link)
        }, 'image/png')
      })
      .catch(error)
    return () => {
      active = false
      if (link) URL.revokeObjectURL(link)
    }
  }, [awards, seed])
  const close = () => {
    location.replace(back)
  }
  return (
    <Modal name="Your poster" className="print-room" close={close}>
      <div className="print-head">
        <h2>
          Your poster<span>.</span>
        </h2>
        <button className="icon" aria-label="Close poster" onClick={close}>
          <X />
        </button>
      </div>
      <canvas
        ref={canvas}
        width={1800}
        height={2400}
        aria-label={
          profile.name + ' portfolio poster with ' + awards.length + ' collected fragments'
        }
      />
      <div className="print-foot">
        <p>
          {awards.length ? awards.length + ' of ' + worlds.length + ' fragments' : 'Selected work'}{' '}
          · PNG
          <br />
          1800 × 2400 px
        </p>
        {url ? (
          <a className="pill accent" download="Suriya_My_Path.png" href={url}>
            <Download size={19} />
            Download
          </a>
        ) : error ? (
          <button className="pill" onClick={() => retry(seed + 1)}>
            Try again
          </button>
        ) : (
          <p role="status">Preparing…</p>
        )}
      </div>
      {error && <p role="alert">The artwork didn’t load. Check the connection and try again.</p>}
    </Modal>
  )
}
