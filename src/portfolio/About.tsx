import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { education, experience, profile, skills } from '../content/profile'
import { Resume } from '../app/Chrome'

function History({ title, rows }: { title: string; rows: typeof experience }) {
  const id = title.toLowerCase()
  return (
    <section id={id} className="split history">
      <h2>{title}</h2>
      <div>
        {rows.map((row) => (
          <div className="entry" key={row.title}>
            <span className="mono">{row.when}</span>
            <div>
              <h3>{row.title}</h3>
              <strong>{row.place}</strong>
              <p>{row.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
export function About() {
  const [all, setAll] = useState(false)
  const [open, show] = useState('ux')
  return (
    <div className="wrap profile">
      <section id="about" className="split about">
        <h2>About</h2>
        <div>
          <p className="statement">{profile.philosophy}</p>
          <p>{profile.about}</p>
          <div className="inside-links">
            <Resume />
            <a className="pill" href="#inside">
              Inside my head ↗
            </a>
          </div>
        </div>
      </section>
      <History title="Experience" rows={experience} />
      <History title="Education" rows={education} />
      <section id="skills" className="split skills">
        <div>
          <h2>Skills</h2>
          <button onClick={() => setAll(!all)} className="text-button" aria-pressed={all}>
            {all ? 'Show by discipline' : 'Show full list'}
          </button>
        </div>
        <div>
          {[skills[1], skills[0], skills[2], skills[3]].map((s) => {
            const expanded = all || open === s.id
            return (
              <section key={s.id}>
                <h3>
                  {all ? (
                    s.label
                  ) : (
                    <button
                      aria-expanded={expanded}
                      aria-controls={'area-' + s.id}
                      onClick={() => show(expanded ? '' : s.id)}
                    >
                      {s.label}
                      {expanded ? <Minus /> : <Plus />}
                    </button>
                  )}
                </h3>
                <div id={'area-' + s.id} hidden={!expanded}>
                  <ul>
                    {s.skills.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                </div>
              </section>
            )
          })}
        </div>
      </section>
    </div>
  )
}
