// Positions and velocities use fractions of the shorter stage edge.
export type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  angle: number
  spin: number
  glyph: string
  ink: string
}
export function simulate(pieces: Particle[], w: number, h: number, gravity: number, delta: number) {
  let remaining = Math.min(delta, 0.08)
  while (remaining > 0) {
    const dt = Math.min(1 / 120, remaining)
    remaining -= dt
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i]
      p.vy += dt * gravity * 1.6
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.angle += p.spin * dt
      for (let j = 0; j < i; j++) {
        const q = pieces[j],
          dx = p.x - q.x,
          dy = p.y - q.y,
          dist = Math.hypot(dx, dy)
        const overlap = p.r + q.r - dist
        if (overlap <= 0) continue
        const nx = dist ? dx / dist : 1,
          ny = dist ? dy / dist : 0
        const share = q.r ** 2 / (q.r ** 2 + p.r ** 2)
        const impulse = Math.min(0, (p.vx - q.vx) * nx + (p.vy - q.vy) * ny) * -1.56
        p.x += nx * overlap * share
        p.y += ny * overlap * share
        q.x -= nx * overlap * (1 - share)
        q.y -= ny * overlap * (1 - share)
        p.vx += nx * impulse * share
        p.vy += ny * impulse * share
        q.vx -= nx * impulse * (1 - share)
        q.vy -= ny * impulse * (1 - share)
      }
    }
    for (const p of pieces) {
      if (p.x < p.r || p.x > w - p.r) {
        p.vx *= -0.75
        p.spin *= -0.78
        p.x = Math.max(p.r, Math.min(w - p.r, p.x))
      }
      if (p.y < p.r || p.y > h - p.r) {
        p.vy *= -0.64
        p.vx *= 0.966
        p.spin *= 0.94
        p.y = Math.max(p.r, Math.min(h - p.r, p.y))
        if (Math.abs(p.vy) < 0.036) p.vy = 0
      }
    }
  }
}
