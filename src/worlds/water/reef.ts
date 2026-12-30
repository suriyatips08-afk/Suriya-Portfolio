import * as T from 'three'
import { noise } from '../../story/geometry'
import { mascot } from '../../void/fuzz'
import { smooth, type Dive } from './dive'
import { field, reefFragment, reefVertex, waterVertex, waterFragment, shaftFragment } from './light'

type XYZ = [number, number, number]
const tau = Math.PI * 2
const floor = (x: number, z: number) =>
  -0.25 +
  0.075 * Math.sin(x * 1.38 + z * 0.31) +
  0.11 * Math.sin(z * 0.82 + x * 0.55) +
  Math.min(0.64, x * x * 0.018)
function limestone(detail: number, seed: number) {
  const geo = new T.IcosahedronGeometry(1, detail)
  const a = geo.getAttribute('position')
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const d =
      0.99 +
      0.11 * Math.sin(x * 5.1 + z * 3 + seed) * Math.cos(y * 6.2 + z * 4) +
      0.065 * Math.sin(x * 12 + y * 7 + z * 3) +
      0.04 * Math.sin(y * 22 - z * 17 + seed)
    a.setXYZ(i, (x * d + 0.11 * y) * 1.03, y * d + 0.045 * Math.cos(z * 7), z * d)
  }
  geo.computeVertexNormals()
  const normal = geo.getAttribute('normal'),
    v = new T.Vector3(),
    n = new T.Vector3()
  for (let i = 0; i < a.count; i++) {
    n.fromBufferAttribute(normal, i).lerp(v.fromBufferAttribute(a, i).normalize(), 0.63).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return geo
}
function vessel() {
  const shell = [
    [0, 0.02],
    [0.31, 0.02],
    [0.35, 0.06],
    [0.51, 0.94],
    [0.54, 0.97],
    [0.54, 1],
    [0.47, 1],
    [0.46, 0.94],
    [0.3, 0.09],
    [0, 0.09],
  ]
  return new T.LatheGeometry(
    shell.map(([x, y]) => new T.Vector2(x, y - 0.5)),
    12,
  )
}
function shoal() {
  const body = new T.SphereGeometry(1, 10, 6).scale(1, 0.51, 0.24)
  const tail = new T.ConeGeometry(0.5, 0.69, 4)
    .rotateZ(-Math.PI / 2)
    .scale(1, 1, 0.25)
    .translate(-1.08, 0, 0)
  const fin = new T.ConeGeometry(0.23, 0.44, 4).rotateZ(0.58).translate(-0.23, 0.5, 0)
  const geo = new T.BufferGeometry()
  const pupils = [-1, 1].map((i) =>
    new T.IcosahedronGeometry(0.065, 0).translate(0.648, 0.07, i * 0.18),
  )
  const parts = [body, tail, fin].map((g) => g.toNonIndexed()).concat(pupils)
  for (const attr of ['position', 'normal']) {
    geo.setAttribute(
      attr,
      new T.Float32BufferAttribute(
        parts.flatMap((p) => Array.from(p.getAttribute(attr).array)),
        3,
      ),
    )
  }
  return geo
}
export function buildReef(scene: T.Scene, camera: T.PerspectiveCamera, lite: boolean) {
  const rand = noise(708),
    range = (a: number, b: number) => a + (b - a) * rand()
  const wave = field()
  const uniforms = {
    field: { value: wave },
    time: { value: 0 },
    lift: { value: 0 },
    travel: { value: 0 },
    eye: { value: camera.matrixWorld },
    fov: { value: new T.Vector2() },
  }
  function material(tags: string[]) {
    return new T.ShaderMaterial({
      vertexShader: reefVertex,
      fragmentShader: reefFragment,
      uniforms,
      defines: Object.fromEntries(tags.map((t) => [t, 1])),
      side: tags.includes('TRASH') || tags.includes('KELP') ? T.DoubleSide : T.FrontSide,
    })
  }
  const view = new T.PlaneGeometry(2, 2)
  for (const sky of [true, false]) {
    const shader = new T.ShaderMaterial({
      vertexShader: waterVertex,
      fragmentShader: sky ? waterFragment : shaftFragment,
      uniforms,
      depthTest: false,
      depthWrite: false,
      transparent: !sky,
      blending: sky ? T.NoBlending : T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.SrcAlphaFactor,
    })
    const quad = new T.Mesh(view, shader)
    quad.frustumCulled = false
    quad.renderOrder = sky ? -10 : 20
    scene.add(quad)
  }
  // Every family shares geometry and a shader. Instance colours are authored
  // in display space to match the blues in the reference film.
  type Piece = { p: XYZ; s: XYZ; rot: XYZ; color: number }
  const commit: (() => void)[] = []
  const dummy = new T.Object3D(),
    c = new T.Color()
  function batch(geometry: T.BufferGeometry, ...tags: string[]) {
    const parts: Piece[] = []
    commit.push(() => {
      const o = new T.InstancedMesh(geometry, material(['INSTANCED', ...tags]), parts.length)
      o.frustumCulled = false
      parts.forEach(({ p, s, rot, color }, i) => {
        dummy.position.set(...p)
        dummy.scale.set(...s)
        dummy.rotation.set(...rot)
        dummy.updateMatrix()
        o.setMatrixAt(i, dummy.matrix)
        o.setColorAt(i, c.setHex(color, T.SRGBColorSpace).convertLinearToSRGB())
      })
      scene.add(o)
    })
    return (p: XYZ, s: XYZ, color: number, rot: XYZ = [0, 0, 0]) => parts.push({ p, s, color, rot })
  }
  const sand = new T.PlaneGeometry(74, 79, 100, 120).rotateX(-Math.PI / 2).translate(0, 0, -23)
  const coords = sand.attributes.position
  for (let i = 0; i < coords.count; i++) coords.setY(i, floor(coords.getX(i), coords.getZ(i)))
  sand.computeVertexNormals()
  scene.add(new T.Mesh(sand, material(['SAND'])))
  const crag = batch(limestone(lite ? 2 : 4, 1), 'STONE')
  const rock = batch(limestone(lite ? 0 : 1, 4), 'STONE')
  const ledge = batch(new T.SphereGeometry(1, 8, 5), 'STONE')
  const gravel = batch(limestone(0, 2), 'STONE')
  const stem = batch(new T.CylinderGeometry(0.77, 1, 1, 5, 1, true), 'ORGANIC')
  const knob = batch(new T.IcosahedronGeometry(1, 0), 'ORGANIC')
  const sponge = batch(
    new T.LatheGeometry(
      [
        [0.01, 0],
        [0.55, 0],
        [0.88, 0.24],
        [1, 0.96],
        [0.94, 1],
        [0.68, 1],
        [0.57, 0.52],
        [0, 0.44],
      ].map((v) => new T.Vector2(...v)),
      8,
    ),
    'ORGANIC',
  )
  const kelp = batch(new T.ConeGeometry(1, 1, 4, 1, true), 'KELP', 'ORGANIC')
  const palette = [0x3a534d, 0x43665a, 0x546955, 0x204454, 0x444f4a, 0x355857]
  const pick = (a: number[]) => a[Math.floor(rand() * a.length)]
  function fan(x: number, y: number, z: number, h: number, color: number) {
    const theta = range(-1.12, 1.12)
    function twig(
      px: number,
      py: number,
      pz: number,
      len: number,
      angle: number,
      depth: number,
      r: number,
    ) {
      const dx = len * Math.sin(angle) * Math.cos(theta),
        dy = len * Math.cos(angle),
        dz = len * Math.sin(angle) * Math.sin(theta)
      const q = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, dy, dz).normalize(),
      )
      const e = new T.Euler().setFromQuaternion(q)
      stem([px + dx / 2, py + dy / 2, pz + dz / 2], [r, len * 1.14, r], color, [e.x, e.y, e.z])
      knob(
        [px + dx, py + dy, pz + dz],
        [r * 1.16, r * 1.26, r * 1.16],
        depth === 0 ? 0xffac88 : color,
      )
      if (depth > 0) {
        for (const s of [-1, 1])
          twig(
            px + dx,
            py + dy,
            pz + dz,
            len * range(0.64, 0.89),
            angle * 0.74 + s * range(0.28, 0.83),
            depth - 1,
            r * 0.73,
          )
      }
    }
    twig(x, y, z, h * 0.34, range(-0.32, 0.32), lite ? 3 : 4, h * 0.061)
  }
  function garden(x: number, y: number, z: number, h: number) {
    ledge([x, y - 0.35 * h, z], [0.79 * h, 0.46 * h, 0.65 * h], 0x396a65)
    const coral = pick([0xff7662, 0xff9274, 0xff596d, 0xffae63, 0xff749a])
    fan(x, y, z, h, coral)
    for (let i = 0; i < (lite ? 4 : 7); i++) {
      const t = range(0.23, 0.52) * h
      sponge(
        [x + range(-0.37, 0.37) * h, y - 0.12 * h, z + range(-0.13, 0.26) * h],
        [0.27 * t, t, 0.25 * t],
        pick([0xf19945, 0xf2bc6a, 0xd66358, 0xc45379]),
        [range(-0.13, 0.13), 0, range(-0.28, 0.28)],
      )
    }
  }
  // A broken horseshoe of overgrown limestone. The camera passes below
  // the crown at the same point in each run, with room to steer to either side.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const a = k * 0.269
      const x = side * 4.64 * Math.cos(a),
        y = 0.32 + 5.55 * Math.sin(a)
      crag(
        [x, y, 0.13 + range(-0.52, 0.34)],
        [range(1.86, 2.42), range(1.33, 1.83), range(1.4, 1.89)],
        pick(palette),
        [rand() * 0.4, rand() * 0.58, side * a * 0.41],
      )
      for (let j = 0; j < 4; j++)
        rock(
          [x + range(-1, 1), y + range(-0.43, 0.66), 1.13 + range(0.12, 0.74)],
          [0.79, 0.64, 0.66],
          pick(palette),
          [rand(), rand(), rand()],
        )
    }
    for (let i = 0; i < 12; i++) {
      const z = 9 - i * 2.4 + rnd(),
        x = side * range(4.44, 6.34)
      const h = range(1.7, 4.98)
      crag([x, h * 0.14, z], [range(1.52, 2.45), h, range(1.68, 3.24)], pick(palette), [
        rnd() * 0.17,
        rnd(),
        rnd() * 0.23,
      ])
      if (i < 9) garden(x * 0.87, h * 0.92, z + 0.4, range(0.84, 1.7))
    }
    for (let i = 0; i < 24; i++) {
      const z = range(-40, -14),
        h = range(1, 9)
      crag([side * range(7, 22), 0.23, z], [range(1.8, 5), h, range(1.6, 4)], pick(palette), [
        0,
        rand(),
        rnd() * 0.3,
      ])
    }
    for (let i = 0; i < (lite ? 74 : 137); i++) {
      const z = range(-21, 9.2),
        x = side * (range(2.2, 5.7) + 0.42 * Math.sin(z * 0.83))
      const r = range(0.22, 1.14)
      rock([x, floor(x, z) + 0.1, z], [r, r * range(0.7, 1.44), r * 0.91], pick(palette), [
        rand(),
        rand(),
        rand(),
      ])
      if (i % 9 === 0 && z > -16) garden(x * 0.93, floor(x, z) + r * 0.72, z, range(0.63, 1.33))
      if (i % 3 === 0)
        for (let k = 0; k < 9; k++) {
          const h = range(0.4, 1.25)
          kelp(
            [x * 0.89 + rnd() * 0.31, floor(x, z) + h * 0.45, z + rnd() * 0.36],
            [0.054, h, 0.027],
            pick([0x259879, 0xa3c973, 0x66cdb7, 0x5eae80]),
            [rnd() * 0.24, 0, rnd() * 0.63],
          )
        }
    }
  }
  crag([0, 6.24, 0.02], [2, 1.64, 1.85], 0x467064, [0.1, 0.2, -0.18])
  for (let i = 0; i < 14; i++) {
    const x = range(-4, 4)
    garden(x, 6.19 - 0.103 * x * x, 1.28, range(0.7, 1.45))
  }
  for (const side of [-1, 1]) {
    for (const [x, z, h] of [
      [2.74, 5.66, 1.85],
      [2.68, 1.66, 1.47],
      [2.36, -4.86, 1.25],
      [2.82, -12.54, 1.6],
    ]) {
      rock([side * x, 0.02, z], [1, 0.75, 0.81], 0x356958)
      garden(x * side, 0.58, z, h)
    }
  }
  for (let i = 0; i < (lite ? 210 : 486); i++) {
    const x = range(-4.1, 4.1),
      z = range(-20, 8),
      h = range(0.028, 0.149)
    gravel([x, floor(x, z), z], [1.41 * h, h, h], pick(palette), [0, rand() * 3, rnd() * 0.15])
  }
  function rnd() {
    return rand() * 2 - 1
  }
  const fish = batch(shoal(), 'SHOAL', 'ORGANIC')
  for (const [cx, cy, cz, count] of [
    [-2, 3.18, -3.7, 17],
    [-2.1, 3.72, -11, 11],
    [-3.5, 4.69, 3.32, 7],
  ]) {
    for (let i = 0; i < count; i++) {
      const size = range(0.095, 0.197)
      fish(
        [cx + rnd() * 2.02, cy + rnd() * 0.64, cz + rnd() * 1.41],
        [size, size, size],
        pick([0xffbb4e, 0xffdf9a, 0xff774d, 0xd9ffff]),
        [0, 0.18, rnd() * 0.1],
      )
    }
  }
  const cup = batch(vessel(), 'TRASH')
  const shadow = batch(new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2), 'STONE')
  for (let i = 0; i < (lite ? 63 : 103); i++) {
    const x = (rand() + rand() - 1) * 5.7,
      z = -14.65 + (rand() + rand() - 1) * 4.9
    const h = range(0.22, 0.54),
      y = floor(x, z) + h * 0.44
    cup(
      [x, y, z],
      [h * 0.78, h, h * 0.78],
      pick([0x1288d5, 0x249fec, 0x009fcb, 0x82dbf8, 0x1164a8]),
      [rnd() * 2, rand() * 3, rnd() * 2],
    )
    shadow([x - 0.06, floor(x, z) + 0.05, z], [h * 0.72, 1, h * 0.54], 0x305c5e)
  }
  const floating = batch(vessel(), 'TRASH', 'DRIFT')
  const scraps = batch(new T.BoxGeometry(1, 1, 1), 'DRIFT', 'TRASH')
  const bottle = batch(
    new T.LatheGeometry(
      [
        [0, 0],
        [0.31, 0],
        [0.31, 0.71],
        [0.13, 0.84],
        [0.12, 1],
        [0, 1],
      ].map((v) => new T.Vector2(...v)),
      8,
    ),
    'DRIFT',
    'TRASH',
  )
  for (let i = 0; i < (lite ? 179 : 350); i++) {
    const x = rnd() * 10,
      z = -range(12.85, 32),
      y = range(2.65, 13.3),
      size = range(0.13, 0.68)
    const color = pick([0x095aa6, 0x008cd8, 0x26aff2, 0x164275, 0xcce2df, 0x5eabb8])
    const kind = i % 5 === 0 ? bottle : i % 3 === 0 ? scraps : floating
    kind([x, y, z], [0.79 * size, size, kind === scraps ? 0.068 * size : 0.8 * size], color, [
      rand() * tau,
      rand() * tau,
      rand() * tau,
    ])
  }
  // A nearer layer crosses the shaft of light as the camera looks up.
  for (let i = 0; i < (lite ? 48 : 93); i++) {
    const h = range(0.22, 0.61),
      x = rnd() * 5.8
    const kind = i % 3 === 0 ? bottle : i % 4 === 0 ? scraps : floating
    kind(
      [x, range(4.4, 10.2), range(-17.5, -12.7)],
      [h * 0.74, h, kind === scraps ? 0.072 * h : 0.71 * h],
      pick([0x155697, 0x7cbedb, 0x1c779c, 0x284a6e]),
      [rand() * tau, rand() * tau, rand() * tau],
    )
  }
  for (const build of commit) build()
  scene.add(new T.HemisphereLight(0xeeffff, 0x6283cd, 2.2))
  const sun = new T.DirectionalLight(0xffffff, 2.6)
  sun.position.set(-5, 7, 4)
  scene.add(sun)
  const dust = new T.BufferGeometry()
  const positions = [] as number[]
  for (let i = 0; i < (lite ? 900 : 1900); i++)
    positions.push(rnd() * 7, rand() * 10, range(-29, 11))
  dust.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  scene.add(
    new T.Points(
      dust,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `uniform float time;varying float strength;
  void main(){
   vec3 p=position;
   p.y=mod(p.y+time*(.043+.033*sin(p.x*5.)),10.);
   p.x+=sin(p.z+time*.6)*.125;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   strength=.56*smoothstep(.16,1.8,-mv.z)*(1.-smoothstep(6.,18.,-mv.z));
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(10./max(.01,-mv.z),1.,5.);
  }`,
        fragmentShader: `varying float strength;void main(){float m=length(gl_PointCoord-.5);gl_FragColor=vec4(.72,.98,1.,strength*(1.-smoothstep(.19,.5,m)));}`,
      }),
    ),
  )
  const fuzz = mascot(true)
  const bubble = new T.Mesh(
    new T.SphereGeometry(1.2, 28, 24),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n; varying vec3 v;void main(){vec3 a=normalize(n);float r=1.-abs(dot(a,normalize(v)));float s=pow(max(0.,dot(a,normalize(vec3(-.55,.68,.36)))),84.);gl_FragColor=vec4(.53+.43*s,.93,1.,.025+.82*pow(r,2.)+.88*s);}`,
    }),
  )
  const pod = new T.Group()
  pod.add(fuzz.root, bubble)
  scene.add(pod)
  function resize(w: number, h: number) {
    camera.aspect = w / h
    camera.fov = 64 + 19 * (1 - smooth(0.52, 1.34, camera.aspect))
    camera.updateProjectionMatrix()
    const v = Math.tan((camera.fov * Math.PI) / 360)
    uniforms.fov.value.set(v * camera.aspect, v)
  }
  function draw(s: Dive) {
    const t = s.time,
      a = 10 - s.distance
    const rinse = smooth(0, 1, s.tilt)
    const y = 2.17 + 0.31 * Math.sin(s.distance * 0.19) + 0.055 * Math.sin(t * 1.2) + rinse * 0.96
    camera.position.set(s.side * 0.94 + 0.17 * Math.sin(s.distance * 0.46), y, a)
    const pitch =
      0.023 - 0.12 * smooth(3, 10, s.distance) - 0.234 * smooth(13, 20, s.distance) + rinse * 0.942
    camera.rotation.set(pitch, -s.side * 0.076, 0.008 * Math.sin(t * 0.77) - s.side * 0.022, 'YXZ')
    camera.updateMatrixWorld()
    uniforms.time.value = t
    uniforms.travel.value = s.distance
    uniforms.lift.value = s.tilt
    const f = uniforms.fov.value
    const victory = s.stage === 'fragment' || s.stage === 'finished'
    pod.position
      .set(
        Math.min(1.12, f.x) * 2.42 * (-0.53 + 0.055 * Math.sin(0.9 * t)),
        f.y * 2.42 * (-0.17 + 0.077 * Math.cos(1.6 * t)),
        -2.42,
      )
      .applyMatrix4(camera.matrixWorld)
    pod.scale.setScalar(
      Math.min(0.225, (0.181 * f.x) / 0.58) * (1 + 0.45 * Number(victory) * smooth(0, 0.43, s.age)),
    )
    pod.lookAt(camera.position)
    fuzz.pose({
      time: t + 0.18,
      mood: victory
        ? 'victorious'
        : s.stage === 'reveal'
          ? 'scared'
          : s.speed > 1
            ? 'excited'
            : s.stage === 'ready' && t > 20
              ? 'sleeping'
              : 'curious',
      landing: 0,
      gazeX: 0.55 + s.side * 0.35,
      gazeY: s.stage === 'tilt' || s.tilt > 0.05 ? 0.88 : -0.14,
      velX: 0,
      velY: Math.cos(t),
      velZ: -s.speed,
      yaw: 0,
      tilt: 0,
    })
  }
  function dispose() {
    wave.dispose()
    const all = new Set<T.BufferGeometry | T.Material | T.InstancedMesh>()
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        if (o instanceof T.InstancedMesh) all.add(o)
        all.add(o.geometry)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) all.add(m)
      }
    })
    all.forEach((a) => a.dispose())
    scene.clear()
  }
  return { draw, resize, dispose }
}
