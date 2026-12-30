export const chapters = [
  { label: 'About', hash: '#inside', detail: 'Inside my head · X-ray' },
  { label: 'Journey', hash: '#journey', detail: 'Experience and education' },
  { label: 'Skills', hash: '#constellation', detail: 'Constellation' },
  { label: 'Lab', hash: '#playground', detail: 'Line field, object spawner and type breaker' },
]
export const closing = (hash: string) => hash === '#boss' || chapters.some((c) => c.hash === hash)
export const posterRoute = '#poster'
