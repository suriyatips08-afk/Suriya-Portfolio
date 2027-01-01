import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Batch } from './scene'
import type { Pilot } from './motion'

// All scenery uses the same local coordinates as the card. A single moving mesh
// per island keeps the cost independent of the number of details in the model.
export const pigments = [
  0x18abfa, 0x68ec62, 0xffaf49, 0xe1e2ea, 0x4fe6e7, 0xffc967, 0xf95377, 0x37d7bd, 0xff9e22,
]
const ink = 0x111426,
  chalk = 0xfffbea,
  gold = 0xffb32c
const tau = Math.PI * 2
function slab(
  batch: Batch,
  w: number,
  h: number,
  d: number,
  c: number,
  x: number,
  y: number,
  z: number,
  r = 0,
) {
  batch.add(new T.BoxGeometry(w, h, d).rotateZ(r), c, x, y, z)
}
function wheel(batch: Batch, r: number, d: number, c: number, x: number, y: number, z: number) {
  batch.add(new T.CylinderGeometry(r, r, d, 24).rotateX(Math.PI / 2), c, x, y, z)
}
function pine(batch: Batch, x: number, z: number, h: number, tone: number) {
  batch.box(0.07, 0.5, 0.07, 0x643622, x, 1.82, z)
  for (let k = 0; k < 3; k++) {
    const r = h * (0.29 - k * 0.052)
    batch.add(
      new T.ConeGeometry(r, h * 0.53, 7),
      k === 1 ? 0x428778 : tone,
      x,
      1.62 + h * (0.39 + k * 0.19),
      z,
    )
  }
}

export function miniature(id: number, scenery: Batch, axis: Batch) {
  const place = new T.Vector3()
  const pigment = pigments[id]
  // Low plinth at the top edge. Keep the cover itself and its hit area clear.
  scenery.add(new RoundedBoxGeometry(3.94, 0.15, 0.74, 1, 0.07), ink, 0, 1.64, -0.36)
  scenery.box(3.61, 0.047, 0.035, pigment, 0, 1.66, 0.017)
  let move: (o: T.Object3D, t: number) => void
  if (id === 0) {
    // Offset wallet cards with a chip and embossed highlights.
    for (let i = 0; i < 3; i++) {
      const a = 0.34 - 0.29 * i,
        x = -1.08 + i * 0.57,
        y = 2.07 + 0.16 * Math.sin(i * 1.9),
        z = -0.56 + i * 0.21
      const card = (
        w: number,
        h: number,
        d: number,
        color: number,
        dx: number,
        dy: number,
        dz: number,
      ) => {
        const geo = new RoundedBoxGeometry(w, h, d, 1, 0.075).translate(dx, dy, dz).rotateZ(a)
        scenery.add(geo, color, x, y, z)
      }
      card(1.66, 1.02, 0.14, [0x173dba, 0x20b9f4, 0x0851bf][i], 0, 0, 0)
      card(0.3, 0.21, 0.025, 0xffde7c, -0.49, 0.19, 0.075)
      card(0.46, 0.044, 0.025, chalk, 0.35, 0.31, 0.075)
      for (let k = 0; k < 4; k++) card(0.235, 0.05, 0.02, 0xbbeeff, -0.52 + k * 0.33, -0.12, 0.075)
    }
    for (let i = 0; i < 4; i++)
      scenery.add(
        new T.CylinderGeometry(0.37, 0.37, 0.112, 20),
        i % 2 ? gold : 0xffd874,
        1.42,
        1.78 + i * 0.12,
        -0.26,
      )
    wheel(axis, 0.372, 0.095, 0xe08205, 0, 0, 0)
    wheel(axis, 0.331, 0.11, 0xffdd55, 0, 0, 0)
    for (const side of [-1, 1]) slab(axis, 0.19, 0.22, 0.02, 0xe29614, 0, 0, 0.06 * side, 0.79)
    place.set(1.22, 2.58, -0.16)
    move = (o, t) => {
      o.rotation.y = 0.45 + Math.sin(t * 2) * 0.94
      o.position.y = place.y + 0.083 * Math.sin(t * 2.5)
    }
  } else if (id === 1) {
    // A lock against a bank of small, stepped glass-green pillars.
    for (let i = -5; i <= 5; i++) {
      const h = 0.13 + 0.71 * Math.pow(Math.sin(i * 1.17), 2)
      scenery.add(
        new T.CylinderGeometry(0.2, 0.21, h, 6),
        i % 2 ? 0x22a967 : 0x15604e,
        i * 0.338,
        1.67 + h / 2,
        -0.44,
      )
      scenery.add(new T.CylinderGeometry(0.2, 0.2, 0.048, 6), pigment, i * 0.338, 1.68 + h, -0.44)
    }
    scenery.add(new T.TorusGeometry(0.317, 0.076, 6, 20), 0xafff99, 0, 2.53, -0.12)
    scenery.add(new RoundedBoxGeometry(0.94, 0.7, 0.25, 1, 0.09), 0x5cf025, 0, 2.09, -0.095)
    wheel(scenery, 0.095, 0.026, ink, 0, 2.17, 0.036)
    scenery.box(0.085, 0.18, 0.03, ink, 0, 2.06, 0.039)
    for (let i = 0; i < 3; i++)
      axis.add(
        new T.TorusGeometry(0.8, 0.023, 5, 15, 1.55).rotateZ((i * tau) / 3),
        0x99ff7a,
        0,
        0,
        0,
      )
    place.set(0, 2.26, -0.24)
    move = (o, t) => {
      o.rotation.z = -t * 0.68 + Math.sin(t * 1.36) * 0.22
    }
  } else if (id === 2) {
    for (const [x, h, z] of [
      [-1.72, 1.52, -0.5],
      [-1.33, 0.86, -0.25],
      [-0.88, 1.18, -0.54],
      [-0.52, 0.64, -0.23],
      [1.68, 1.22, -0.52],
      [1.26, 0.8, -0.25],
    ]) {
      pine(scenery, x, z, h, 0x246453)
    }
    scenery.add(new T.CylinderGeometry(0.22, 0.38, 1.04, 10), 0xf6cb95, 0.39, 2.16, -0.39)
    scenery.add(new T.ConeGeometry(0.37, 0.49, 10), 0xae4b28, 0.39, 2.9, -0.39)
    scenery.box(0.15, 0.35, 0.085, 0x38201b, 0.39, 1.87, -0.075)
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4
      slab(axis, 0.04, 0.81, 0.05, 0x703818, -Math.sin(a) * 0.38, Math.cos(a) * 0.38, 0, a)
      slab(
        axis,
        0.15,
        0.55,
        0.04,
        0xffebaf,
        -Math.sin(a) * 0.52 + 0.064 * Math.cos(a),
        Math.cos(a) * 0.52 + 0.064 * Math.sin(a),
        0.018,
        a,
      )
    }
    wheel(axis, 0.105, 0.15, 0x793517, 0, 0, 0)
    place.set(0.39, 2.55, 0.1)
    move = (o, t) => {
      o.rotation.z = 0.48 + t * 0.65 - 0.11 * Math.cos(t * 0.83)
    }
  } else if (id === 3) {
    scenery.box(3.83, 0.11, 0.76, 0x373845, 0, 1.73, -0.33)
    for (let i = -4; i <= 4; i++) scenery.box(0.22, 0.012, 0.06, chalk, i * 0.393, 1.795, -0.006)
    for (const s of [-1, 1]) {
      scenery.box(0.054, 0.85, 0.06, ink, 1.64 * s, 2.08, -0.32)
      slab(scenery, 0.45, 0.45, 0.09, 0xffbe44, 1.64 * s, 2.56, -0.32, 0.7854)
      slab(scenery, 0.24, 0.063, 0.1, ink, 1.64 * s, 2.56, -0.308, 0.32 * s)
      pine(scenery, 1.18 * s, -0.75, 1.32, 0x333c43)
    }
    axis.add(new RoundedBoxGeometry(1.32, 0.33, 0.47, 1, 0.083), chalk, 0, 0.27, 0)
    axis.add(new RoundedBoxGeometry(0.78, 0.35, 0.45, 1, 0.14), 0xb3b8c2, -0.04, 0.49, 0)
    for (const s of [-1, 1]) {
      axis.box(0.3, 0.192, 0.47, ink, s * 0.17 - 0.04, 0.51, 0)
      wheel(axis, 0.17, 0.5, ink, 0.403 * s, 0.15, 0)
      wheel(axis, 0.085, 0.514, 0xd5deec, 0.403 * s, 0.15, 0)
    }
    axis.box(0.13, 0.11, 0.48, 0xed3724, -0.576, 0.31, 0)
    place.set(0, 1.79, -0.278)
    move = (o, t) => {
      o.position.x = 0.42 * Math.sin(t * 0.87)
      o.position.y = place.y + 0.014 * Math.sin(7 * t)
    }
  } else if (id === 4) {
    for (let i = -4; i <= 4; i++) {
      const h = 0.22 + 0.18 * Math.sin(i * 2.3)
      scenery.add(
        new T.DodecahedronGeometry(0.38).scale(1.05, h * 3, 1),
        i % 2 ? 0x317997 : 0x144452,
        i * 0.408,
        1.73,
        -0.55,
      )
    }
    for (const side of [-1, 1]) {
      const x = 1.46 * side,
        color = side === 1 ? 0xff8275 : 0xfd4355
      slab(scenery, 0.112, 0.86, 0.1, color, x, 2.17, -0.22, 0.13 * side)
      for (const sign of [-1, 1]) {
        slab(scenery, 0.096, 0.45, 0.1, color, x + sign * 0.16, 2.17, -0.22, -sign * 0.84)
        slab(scenery, 0.1, 0.365, 0.1, color, x + sign * 0.316, 2.48, -0.22, 0)
      }
      for (let k = 0; k < 3; k++)
        scenery.add(
          new T.IcosahedronGeometry(0.048 + 0.027 * k, 1),
          0x9cf9ff,
          side * (0.98 + Math.sin(k * 2) * 0.124),
          2.22 + 0.29 * k,
          -0.39,
        )
    }
    for (const [x, y, s] of [
      [0, 0, 1],
      [-0.52, 0.37, 0.53],
      [0.56, -0.25, 0.52],
    ]) {
      axis.add(
        new T.SphereGeometry(0.29, 12, 7).scale(1.48 * s, 0.766 * s, 0.49 * s),
        s === 1 ? gold : pigment,
        x,
        y,
        0,
      )
      axis.add(
        new T.ConeGeometry(0.21 * s, 0.34 * s, 4).rotateZ(-Math.PI / 2),
        0xff7d2e,
        x - 0.48 * s,
        y,
        0,
      )
      wheel(axis, 0.045 * s, 0.26 * s, ink, x + 0.22 * s, y + 0.04 * s, 0)
    }
    place.set(0, 2.45, -0.18)
    move = (o, t) => {
      o.position.x = 0.24 * Math.sin(t * 1.5)
      o.position.y = place.y + 0.092 * Math.sin(t * 2.14)
      o.rotation.y = 0.22 * Math.sin(t * 4.2)
    }
  } else if (id === 6) {
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      const petal = new T.SphereGeometry(1, 12, 8).scale(0.21, 0.39, 0.1).rotateZ(a)
      axis.add(petal, i % 2 ? pigment : 0xbe163e, -0.43 * Math.sin(a), 0.43 * Math.cos(a), 0)
    }
    wheel(axis, 0.27, 0.23, gold, 0, 0, 0)
    wheel(axis, 0.17, 0.25, ink, 0, 0, 0)
    place.set(0, 2.58, -0.25)
    move = (o, t) => {
      o.rotation.z = t * 0.37
    }
  } else if (id === 7) {
    scenery.add(new T.ConeGeometry(0.37, 0.56, 4), chalk, 0, 1.98, -0.25)
    slab(axis, 3, 0.09, 0.44, pigment, 0, 0, 0)
    wheel(axis, 0.12, 0.5, gold, 0, 0, 0)
    axis.add(new RoundedBoxGeometry(0.42, 0.78, 0.32, 2, 0.09), chalk, -0.97, 0.43, 0)
    slab(axis, 0.44, 0.28, 0.34, pigment, -0.97, 0.39, 0)
    slab(axis, 0.14, 0.19, 0.15, ink, -0.97, 0.9, 0)
    slab(axis, 0.53, 0.16, 0.2, pigment, -0.85, 1.05, 0)
    wheel(axis, 0.33, 0.35, ink, 0.97, 0.38, 0)
    place.set(0, 2.25, -0.25)
    move = (o, t) => {
      o.rotation.z = 0.19 * Math.sin(1.75 * t)
    }
  } else if (id === 8) {
    axis.add(
      new T.SphereGeometry(1, 20, 12).scale(0.54, 0.68, 0.45).rotateZ(-0.47),
      pigment,
      0,
      0,
      0,
    )
    axis.add(
      new T.SphereGeometry(1, 14, 8).scale(0.42, 0.14, 0.12).rotateZ(0.42),
      0x60cc60,
      0.52,
      0.69,
      0,
    )
    for (let i = 0; i < 3; i++) slab(axis, 0.52, 0.065, 0.04, chalk, 0, (i - 1) * 0.15, 0.45)
    place.set(0, 2.44, -0.25)
    move = (o, t) => {
      o.rotation.z = 0.19 * Math.sin(t * 2)
      o.position.y = place.y + 0.08 * Math.cos(t * 2)
    }
  } else {
    scenery.box(1.82, 0.86, 0.22, ink, -0.52, 2.1, -0.29)
    for (const level of [1.95, 2.11]) scenery.box(1.55, 0.028, 0.03, chalk, -0.52, level, -0.16)
    for (const a of [0, 0.29]) {
      slab(scenery, 1.85, 0.18, 0.19, ink, -0.52, 2.5 + a, -0.25, a)
      for (let k = -2; k <= 2; k++)
        slab(
          scenery,
          0.184,
          0.18,
          0.036,
          chalk,
          -0.52 + k * 0.335,
          2.5 + a + k * 0.335 * Math.tan(a),
          -0.15,
          a - 0.31,
        )
    }
    wheel(axis, 0.69, 0.23, 0xb0803f, 0, 0, 0)
    wheel(axis, 0.655, 0.25, 0xffd478, 0, 0, 0)
    wheel(axis, 0.093, 0.29, ink, 0, 0, 0)
    for (let i = 0; i < 5; i++)
      wheel(
        axis,
        0.17,
        0.272,
        0x262030,
        0.395 * Math.cos((i * tau) / 5),
        0.395 * Math.sin((i * tau) / 5),
        0,
      )
    place.set(1.04, 2.35, -0.12)
    move = (o, t) => {
      o.rotation.z = -t * 0.78 + 0.21 * Math.sin(0.9 * t)
    }
  }
  const actor = axis.finish()
  actor.position.copy(place)
  return { actor, advance: (t: number) => move(actor, t) }
}

// One fixed pool for footfalls, landing bursts and the short jump trail.
export function makeTrail(scene: T.Scene, lite: boolean) {
  const count = lite ? 15 : 32
  const dots = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), count)
  dots.frustumCulled = false
  dots.count = 0
  scene.add(dots)
  const bits = Array.from({ length: count }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
    color: new T.Color(),
  }))
  const shape = new T.Object3D()
  let cursor = 0,
    lastLanding = 0,
    travel = 0
  return (s: Pilot['s'], dt: number) => {
    const speed = Math.hypot(s.vx, s.vz) || 0
    const impact = s.landing > lastLanding
    lastLanding = s.landing
    if (s.returning) for (const b of bits) b.life = 0
    travel += dt * speed
    const burst = impact ? (lite ? 7 : 14) : s.y > 0.45 && speed > 1.25 && travel > 0.29 ? 1 : 0
    if (burst) travel = 0
    for (let i = 0; i < burst; i++) {
      const a = cursor * 2.39996
      const b = bits[cursor++ % count]
      const dx = Math.cos(a),
        dz = Math.sin(a)
      b.life = 0.32 + 0.14 * Math.abs(dx)
      b.p.set(s.x + dx * 0.51, s.y - 0.54, s.z + dz * 0.51)
      b.v.set(dx * 1.9 - s.vx * 0.12, 1.4 + Math.sin(4 * a) * 0.68, dz * 1.9 - s.vz * 0.12)
      b.color.setHex(
        i % 3 === 1 ? 0xff692f : s.near >= 0 ? pigments[s.near] : cursor % 2 ? 0x7354ff : 0x3698ff,
      )
    }
    let n = 0
    for (const b of bits) {
      b.life -= dt
      if (b.life <= 0) continue
      b.v.y -= dt * 8.5
      b.p.addScaledVector(b.v, dt)
      shape.position.copy(b.p)
      shape.rotation.set(b.life * 8, b.p.x, b.p.z)
      shape.scale.setScalar(0.16 * b.life)
      shape.updateMatrix()
      dots.setMatrixAt(n, shape.matrix)
      dots.setColorAt(n++, b.color)
    }
    dots.count = n
    if (n) {
      dots.instanceMatrix.needsUpdate = true
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true
    }
  }
}
