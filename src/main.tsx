import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { profile } from './content/profile'
import { projects } from './content/projects'

// A cached document can outlive a deployed chunk. Always offer a way
// back to the light portfolio, including when a scene fails to mount.
class Recovery extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="wrap" style={{ paddingBlock: '10vh' }}>
        <h1>{profile.name}</h1>
        <p>This section couldn’t load. You can reopen the portfolio or view the PDFs directly.</p>
        <button
          type="button"
          className="pill dark"
          onClick={() => {
            location.hash = 'top'
            location.reload()
          }}
        >
          Reopen portfolio
        </button>
        <button
          type="button"
          className="pill"
          onClick={() => {
            location.hash = 'arcade'
            location.reload()
          }}
        >
          Play in 2D
        </button>
        <p>
          <a href={profile.resume}>Résumé (PDF)</a> ·{' '}
          <a href={projects[0].resource!.href}>PayPal (PDF)</a> ·{' '}
          <a href={'mailto:' + profile.email}>Email Suriya</a>
        </p>
      </main>
    )
  }
}
createRoot(document.getElementById('root')!).render(
  <Recovery>
    <App />
  </Recovery>,
)
