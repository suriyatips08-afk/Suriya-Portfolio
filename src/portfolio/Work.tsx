import { useState } from 'react'
import { LayoutGrid, List } from 'lucide-react'
import { caseLink, filters, portfolio as projects, type Project } from '../content/projects'
import { media } from '../content/profile'

function Cover({ p, index }: { p: Project; index: boolean }) {
  if (!index && p.slug === 'paypal-redesign')
    return (
      <span className="cover paypal">
        <span className="phones">
          <img alt="PayPal wallet dashboard" src={media('paypal-916.webp')} />
          <img alt="Spending breakdown on a second phone" src={media('paypal-913.webp')} />
        </span>
      </span>
    )
  return (
    <span className={'cover ' + p.slug}>
      <img src={p.cover.src} alt={p.cover.alt} loading={p.slug === 'zenon' ? 'eager' : 'lazy'} />
    </span>
  )
}
export function Work() {
  const [category, filter] = useState<(typeof filters)[number]>('All')
  const [index, list] = useState(false)
  const shown = projects.filter((p) => category === 'All' || category === p.category)
  return (
    <section className="wrap work" id="work" aria-labelledby="work-title">
      <div className="work-bar">
        <h2 id="work-title">
          Selected work<sup aria-live="polite">({String(shown.length).padStart(2, '0')})</sup>
        </h2>
        <div role="group" className="filters" aria-label="Filter projects">
          {filters.map((f) => (
            <button type="button" key={f} aria-pressed={f === category} onClick={() => filter(f)}>
              {f}
            </button>
          ))}
        </div>
        <div role="group" className="views" aria-label="Work layout">
          <button aria-label="Gallery" aria-pressed={!index} onClick={() => list(false)}>
            <LayoutGrid size={20} />
          </button>
          <button aria-label="List" aria-pressed={index} onClick={() => list(true)}>
            <List size={21} />
          </button>
        </div>
      </div>
      <div className={index ? 'index' : 'grid'}>
        {shown.map((p) => (
          <a
            href={caseLink(p)}
            id={'tile-' + p.slug}
            key={p.slug}
            className={p.slug === 'rooh-afza' && category === 'All' ? 'tile feature-brand' : 'tile'}
            aria-label={'Open ' + p.title + ' case study'}
          >
            <Cover p={p} index={index} />
            <div className="caption">
              <h3>{p.title}</h3>
              <p>{p.type}</p>
              <span className="mono">{p.year || 'Concept'}</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}
