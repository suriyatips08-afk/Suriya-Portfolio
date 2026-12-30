import * as T from 'three'
import type { Tile } from './geometry'
import type { Sheet } from './sheet'

// Make one closed prism per cell. The photograph on each front face occupies
// the very same UVs as the measured paper. Back faces carry the two ink colours.
export function prism(tile: Tile, sheet: Sheet, thickness: number) {
  const { points, center } = tile
  const s = 8 / sheet.height
  const verts: number[] = [],
    uv: number[] = [],
    hull: number[] = [],
    faces: number[] = []
  const n = points.length
  for (const z of [0, -thickness])
    for (const pt of points) {
      const x = (pt.x - center.x) * s,
        y = (center.y - pt.y) * s
      verts.push(x, y, z)
      hull.push(x * 0.972, y * 0.972, z)
      uv.push(pt.x / sheet.width, 1 - pt.y / sheet.height)
    }
  for (let i = 1; i < n - 1; i++) faces.push(0, i + 1, i)
  const front = faces.length
  for (let i = 1; i < n - 1; i++) faces.push(n, n + i, n + i + 1)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    faces.push(i, j, j + n, i, j + n, i + n)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  geo.addGroup(0, front, 0)
  geo.addGroup(front, front, 1)
  geo.addGroup(front * 2, n * 6, 2)
  return { geo, hull: new Float32Array(hull) }
}
