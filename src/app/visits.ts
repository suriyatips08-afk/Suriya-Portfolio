// Reading a study lights its island. Visits are independent of the later world rewards.
const key = 'suriya:read:v1'
let memory: string[] = []
export function readVisits(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    if (Array.isArray(saved))
      memory = [...new Set([...memory, ...saved.filter((v) => typeof v === 'string')])]
  } catch {
    /* Private browsing can disable storage. */
  }
  return [...memory]
}
export function visit(slug: string) {
  memory = Array.from(new Set([...readVisits(), slug]))
  try {
    localStorage.setItem(key, JSON.stringify(memory))
  } catch {
    /* Session state still works. */
  }
}
export function forgetVisits() {
  memory = []
  try {
    localStorage.removeItem(key)
  } catch {
    /* Optional storage */
  }
}
