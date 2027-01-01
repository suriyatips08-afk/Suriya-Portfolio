import type * as R from '@dimforge/rapier3d-compat'

export const radius = 0.78
export const island = 5.72
export const dockSize = 2.39
export const inner = 7.36
export const tick = 1 / 60
export const gates = [
  [0, -11],
  [4.96, -10.35],
  [-9.45, -8.22],
  [-4.96, -10.35],
  [9.45, -8.22],
  [12.45, -4.25],
  [-12.45, -4.25],
  [-13.2, 0.75],
  [13.2, 0.75],
].map(([x, z], id) => {
  const r = Math.hypot(x, z),
    angle = Math.atan2(x, -z)
  return { id, x, z, r, angle, ux: x / r, uz: z / r, length: r - inner }
})
export type Mood = 'idle' | 'curious' | 'excited' | 'scared' | 'sleeping' | 'victorious'
export function expression(
  sleep: number,
  scared: boolean,
  winning: boolean,
  jumping: boolean,
  moving: boolean,
  looking: boolean,
): Mood {
  if (scared) return 'scared'
  if (winning) return 'victorious'
  if (sleep >= 20) return 'sleeping'
  if (jumping || moving) return 'excited'
  return looking ? 'curious' : 'idle'
}
export function nearest(x: number, z: number) {
  let gap = Infinity,
    which = 0
  for (const g of gates) {
    const d = Math.hypot(x - g.x, z - g.z)
    if (d < gap) {
      gap = d
      which = g.id
    }
  }
  return { gap, which }
}
export function onFloor(x: number, z: number) {
  if (Math.hypot(x, z) < island + 0.03) return true
  return gates.some((g) => {
    const along = x * g.ux + z * g.uz
    return (
      Math.hypot(x - g.x, z - g.z) < dockSize + 0.03 ||
      (along > inner - 0.03 && along < g.r && Math.abs(x * g.uz - z * g.ux) < 1.31)
    )
  })
}
export function pilot(
  rapier: Pick<typeof R, 'ColliderDesc' | 'RigidBodyDesc'>,
  world: R.World,
  step: (seconds: number) => void,
) {
  const floor = (x: number, z: number, desc: R.ColliderDesc) => {
    world.createCollider(desc.setTranslation(x, -0.29, z).setFriction(0).setRestitution(0))
  }
  floor(0, 0, rapier.ColliderDesc.cylinder(0.29, island))
  for (const g of gates) {
    floor(g.x, g.z, rapier.ColliderDesc.cylinder(0.29, dockSize))
    const mid = (g.r + inner) * 0.5
    floor(
      g.ux * mid,
      g.uz * mid,
      rapier.ColliderDesc.cuboid(1.28, 0.29, g.length / 2).setRotation({
        x: 0,
        y: Math.sin(-g.angle / 2),
        z: 0,
        w: Math.cos(g.angle / 2),
      }),
    )
  }
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.dynamic()
      .setTranslation(0, 3.25, 0)
      .lockRotations()
      .setCcdEnabled(true)
      .setCanSleep(false),
  )
  world.createCollider(rapier.ColliderDesc.ball(radius).setFriction(0).setRestitution(0), body)
  const s = {
    x: 0,
    y: 3.25,
    z: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    ground: false,
    near: -1,
    guide: -1,
    landing: 0,
    returning: 0,
    spawn: 0,
    leaps: 0,
  }
  let coyote = 0,
    buffer = 0,
    previous = -1
  function home() {
    body.setTranslation({ x: 0, y: 2.1, z: 0 }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    Object.assign(s, {
      x: 0,
      y: 2.1,
      z: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      ground: false,
      near: -1,
      guide: -1,
      returning: 0,
      landing: 0,
      spawn: s.spawn + 1,
    })
    coyote = buffer = 0
    previous = -1
  }
  function guide(id: number) {
    if (!gates[id]) return
    if (Math.hypot(s.x, s.z) > island - 0.1 || s.returning) home()
    s.guide = id
  }
  function jump() {
    buffer = 0.15
  }
  function advance(horizontal: number, forward: number, yaw: number) {
    if (s.returning > 0) {
      s.returning += tick
      if (s.returning > 0.5) home()
      return
    }
    let dx = horizontal * Math.cos(yaw) + forward * Math.sin(yaw)
    let dz = horizontal * Math.sin(yaw) - forward * Math.cos(yaw)
    const stick = Math.min(1, Math.hypot(dx, dz))
    const distance = Math.hypot(s.x, s.z)
    let length = stick
    if (stick > 0.01) s.guide = -1
    if (s.guide >= 0) {
      const goal = gates[s.guide]
      // Start a guided path at centre to keep the jump square to the chosen bridge.
      const across = Math.abs(s.x * goal.uz - s.z * goal.ux)
      const centre = distance < island && (across > 0.48 || s.x * goal.ux + s.z * goal.uz < -0.2)
      dx = (centre ? 0 : goal.x - goal.ux * 0.57) - s.x
      dz = (centre ? 0 : goal.z - goal.uz * 0.57) - s.z
      length = Math.min(1, Math.hypot(dx, dz) * 1.8)
      if (!centre && distance >= 4.46 && distance < island && s.ground) jump()
      if (!centre && Math.hypot(dx, dz) < 0.16) {
        s.guide = -1
        length = 0
      }
    } else if (stick > 0.12 && distance <= inner + 1.7) {
      // Coax digital input onto a bridge. Analogue input stays freely steerable.
      const dir = Math.atan2(dx, -dz)
      const g = gates.reduce((a, b) => (Math.abs(dir - a.angle) <= Math.abs(dir - b.angle) ? a : b))
      const across = s.x * g.uz - s.z * g.ux
      if (Math.abs(dir - g.angle) < 0.28 && Math.abs(across) < 1.38) {
        dx = g.ux - 0.38 * across * g.uz
        dz = g.uz + 0.38 * across * g.ux
      }
    }
    // The back edge of a portal works as a stop. Backing out is always possible.
    if (s.near >= 0) {
      const g = gates[s.near]
      if (distance > g.r - 0.89 && dx * g.ux + dz * g.uz > 0.5) length = 0
    }
    const speed = (7.55 * length) / Math.max(0.01, Math.hypot(dx, dz))
    const gain = s.ground ? 0.31 : 0.22
    s.vx += (dx * speed - s.vx) * gain
    s.vz += (dz * speed - s.vz) * gain
    let vy = body.linvel().y
    if (buffer > 0 && coyote > 0) {
      vy = 8.3
      s.leaps++
      s.ground = false
      coyote = buffer = 0
    }
    buffer = Math.max(0, buffer - tick)
    body.setLinvel({ x: s.vx, y: vy, z: s.vz }, true)
    step(tick)
    const p = body.translation()
    s.x = p.x
    s.y = p.y
    s.z = p.z
    s.vy = body.linvel().y
    const grounded = Math.abs(p.y - radius) < 0.045 && Math.abs(s.vy) < 0.55 && onFloor(p.x, p.z)
    s.landing = Math.max(0, s.landing - tick)
    if (grounded && !s.ground) s.landing = 0.34
    s.ground = grounded
    coyote = grounded ? 0.11 : Math.max(0, coyote - tick)
    const best = nearest(p.x, p.z)
    s.near = grounded && best.gap < (previous === best.which ? 2.1 : 1.91) ? best.which : -1
    previous = s.near
    if (p.y < -3.4) {
      s.returning = tick
      s.guide = -1
    }
  }
  return { s, home, guide, advance, jump }
}
export type Pilot = ReturnType<typeof pilot>
