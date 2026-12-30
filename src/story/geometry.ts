// One unit system for the DOM, the crack ink and the solids. All coordinates
// here are CSS pixels relative to the top left of the measured sheet.
export type Point = { x: number; y: number }
export type Box = Point & { w: number; h: number }
export type Tile = { center: Point; points: Point[]; area: number }
export type Edge = { a: Point; b: Point; start: number; end: number }
export type Cut = { width: number; height: number; impact: Point; tiles: Tile[]; edges: Edge[] }

export function noise(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y })
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Intersect a convex polygon with the near side of a perpendicular bisector.
function bisect(poly: Point[], site: Point, other: Point) {
  const axis = sub(other, site)
  const mid = { x: (other.x + site.x) * 0.5, y: (other.y + site.y) * 0.5 }
  const out: Point[] = []
  for (let j = 0; j < poly.length; j++) {
    const p = poly[j],
      q = poly[(j + 1) % poly.length]
    const a = dot(sub(p, mid), axis),
      b = dot(sub(q, mid), axis)
    if (a <= 0) out.push(p)
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
      const t = a / (a - b)
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
    }
  }
  return out
}
function polygon(points: Point[]): Tile {
  let x = 0,
    y = 0,
    area = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length]
    const cross = a.x * b.y - a.y * b.x
    area += cross
    x += (a.x + b.x) * cross
    y += (a.y + b.y) * cross
  }
  return { center: { x: x / (3 * area), y: y / (3 * area) }, points, area: area / 2 }
}

// A scattered set of sites across the sheet plus a denser impact ring.
// The central three points are equidistant so the first crack starts at
// the exact corner shared by three fragments, even after a mobile reflow.
export function fracture(
  width: number,
  height: number,
  impact: Point,
  boxes: Box[],
  lite: boolean,
): Cut {
  const rand = noise(889),
    short = Math.min(width, height)
  const sites: Point[] = []
  const add = (point: Point, gap: number) => {
    if (point.x <= 0 || point.x >= width || point.y <= 0 || point.y >= height) return
    if (sites.every((s) => distance(point, s) > gap)) sites.push(point)
  }
  const size = Math.min(
    22,
    short * 0.032,
    impact.x * 0.32,
    impact.y * 0.32,
    (width - impact.x) * 0.32,
  )
  for (const [count, radius] of [
    [3, size],
    [lite ? 6 : 9, size * 3.1],
    [lite ? 8 : 11, size * 6.3],
  ]) {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + 0.42 + (count === 3 ? 0 : rand() * 0.25)
      const r = radius * (count === 3 ? 1 : 0.84 + rand() * 0.32)
      add({ x: impact.x + r * Math.cos(a), y: impact.y + r * Math.sin(a) }, size * 0.75)
    }
  }
  const step = Math.sqrt((width * height) / (lite ? 21 : 40))
  for (const box of boxes) {
    for (const u of box.w > step * 1.24 ? [0.22, 0.75] : [0.5]) {
      const pt = { x: box.x + box.w * u, y: box.y + box.h * (0.3 + rand() * 0.4) }
      if (distance(pt, impact) > size * 4) add(pt, step * 0.28)
    }
  }
  const nx = Math.max(3, Math.round(width / step)),
    ny = Math.max(3, Math.round(height / step))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const p = {
        x: ((i + 0.12 + 0.76 * rand()) * width) / nx,
        y: ((j + 0.12 + 0.76 * rand()) * height) / ny,
      }
      if (distance(p, impact) > size * 5) add(p, step * 0.36)
    }
  const bounds = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ]
  const tiles = sites.map((site) =>
    polygon(
      sites.reduce((poly, other) => (site === other ? poly : bisect(poly, site, other)), bounds),
    ),
  )
  const edges: Edge[] = []
  const corner = (p: Point) => [p.x, p.y].map((n) => n.toFixed(3)).join(',')
  const keys = new Set<string>()
  const neighbors = new Map<string, { id: string; length: number }[]>()
  const join = (a: Point, b: Point) => {
    const id = corner(a)
    if (!neighbors.has(id)) neighbors.set(id, [])
    neighbors.get(id)!.push({ id: corner(b), length: distance(a, b) })
  }
  for (const tile of tiles)
    tile.points.forEach((p, i) => {
      const q = tile.points[(i + 1) % tile.points.length]
      if (
        (p.x === q.x && (p.x === 0 || p.x === width)) ||
        (p.y === q.y && (p.y === 0 || p.y === height))
      )
        return
      const key = [corner(p), corner(q)].sort().join(':')
      if (keys.has(key)) return
      keys.add(key)
      join(p, q)
      join(q, p)
      edges.push({ a: p, b: q, start: 0, end: 0 })
    })
  // Travel along connected seams, so a line cannot suddenly appear on an
  // untouched card. Distances are shared at vertices where branches meet.
  const arrival = new Map<string, number>([[corner(impact), 0]])
  const pending = new Set(neighbors.keys())
  while (pending.size) {
    let current = '',
      best = Infinity
    for (const id of pending) {
      const t = arrival.get(id) ?? Infinity
      if (t < best) {
        best = t
        current = id
      }
    }
    if (!current) break
    pending.delete(current)
    for (const next of neighbors.get(current)!) {
      const d = best + next.length
      if (d < (arrival.get(next.id) ?? Infinity)) arrival.set(next.id, d)
    }
  }
  const at = (p: Point) => arrival.get(corner(p)) ?? distance(p, impact)
  let total = 0
  for (const edge of edges) {
    if (at(edge.a) > at(edge.b)) [edge.a, edge.b] = [edge.b, edge.a]
    edge.start = at(edge.a)
    edge.end = edge.start + distance(edge.a, edge.b)
    total = Math.max(total, edge.end)
  }
  for (const edge of edges) {
    edge.start /= total
    edge.end /= total
  }
  return { width, height, tiles, edges, impact }
}
