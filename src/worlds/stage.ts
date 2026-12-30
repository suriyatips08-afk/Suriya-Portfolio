import { liteDevice } from '../app/quality'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mascot } from '../void/fuzz'
import { noise } from '../story/geometry'
import { clamp, type State, type Mechanic, type Take } from './clock'
export type Art = HTMLImageElement[]
export type PlaySpec = {
  assets: (second: boolean) => string[]
  takes: [Take, Take]
  instructions: string
  mechanic: Mechanic
}
export type Spec = PlaySpec & {
  build: (stage: Stage) => (s: State) => void
}
export type Brush = CanvasRenderingContext2D
export function label(
  c: Brush,
  str: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  align: CanvasTextAlign = 'center',
  mono = false,
) {
  c.font =
    (mono ? '600 ' : '700 ') + size + 'px ' + (mono ? 'JetBrains, monospace' : 'Inter, sans-serif')
  c.fillStyle = ink
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(str, x, y)
}
export function rect(c: Brush, x: number, y: number, w: number, h: number, r: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
export function texture(w: number, h: number, paint: (c: Brush, w: number, h: number) => void) {
  const el = document.createElement('canvas')
  el.width = Math.round(w * 2)
  el.height = Math.round(h * 2)
  const c = el.getContext('2d')!
  c.scale(2, 2)
  paint(c, w, h)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export function quad(
  parent: T.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  map: T.Texture | null,
  color = '#fff',
  transparent = true,
) {
  const o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, color, transparent, depthWrite: !transparent }),
  )
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
export function solid(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: string,
  r = 0,
  metalness = 0.38,
) {
  const mesh = new T.Mesh(
    r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial({ color, roughness: 0.38, metalness }),
  )
  parent.add(mesh)
  mesh.position.set(x, y, z)
  return mesh
}
export function ring(
  parent: T.Object3D,
  r: number,
  wire: number,
  x: number,
  y: number,
  z: number,
  color: string,
  opacity = 1,
  arc = Math.PI * 2,
) {
  const o = new T.Mesh(
    new T.TorusGeometry(r, wire, 5, 96, arc),
    new T.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity >= 1 }),
  )
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export function beam(
  parent: T.Object3D,
  a: number[],
  b: number[],
  thickness: number,
  mat: T.Material,
) {
  const first = new T.Vector3(...a),
    last = new T.Vector3(...b)
  const obj = new T.Mesh(
    new T.CylinderGeometry(thickness, thickness, first.distanceTo(last), 10),
    mat,
  )
  obj.position.addVectors(first, last).multiplyScalar(0.5)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), last.sub(first).normalize())
  parent.add(obj)
  return obj
}
export function makeStage(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  images: Art,
  lite: boolean,
  second: boolean,
) {
  const root = group(scene)
  const buddy = mascot(true)
  root.add(buddy.root)
  let gazeX = 0,
    gazeY = 0
  const fill = new T.HemisphereLight(0xffffff, 0x90abcf, 1.86)
  const key = new T.DirectionalLight(0xfff8ed, 2.18)
  key.position.set(-3, 6, 6)
  const rim = new T.DirectionalLight(0x82bbff, 2.35)
  rim.position.set(3, 4, -5)
  scene.add(fill, key, rim)
  const maps = images.map((img) => {
    const t = new T.Texture(img)
    t.colorSpace = T.SRGBColorSpace
    t.needsUpdate = true
    t.anisotropy = 4
    return t
  })
  const v = { width: 0, height: 0, narrow: false, aspect: 1 }
  function fuzz(x: number, y: number, z: number, size: number, gx = 0, gy = 0) {
    const f = buddy.root
    f.position.set(x, y, z)
    f.scale.setScalar(size)
    gazeX = gx
    gazeY = gy
  }
  function background(cold: string, warm: string, seed: number) {
    const mat = new T.ShaderMaterial({
      uniforms: {
        edge: { value: new T.Color(cold) },
        shine: { value: new T.Color(warm) },
        seed: { value: seed },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.999,1.);}',
      fragmentShader: `varying vec2 st;uniform vec3 edge,shine;uniform float seed;
 void main(){
 float d=length((st-vec2(.5,.57))*vec2(1.15,1.4));
 vec3 base=mix(edge,shine,pow(1.-smoothstep(.0,.86,d),1.7));
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(87.9,42.8)+seed))*1427.1);
 gl_FragColor=vec4(base*(.93+.14*grain),1.);
 #include <colorspace_fragment>
 }`,
    })
    const o = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
    o.frustumCulled = false
    o.renderOrder = -1000
    scene.add(o)
  }
  function dust(color: string, count = 130, radius = 1.5) {
    const rnd = noise(459),
      data = new Float32Array(count * 3)
    for (let i = 0; i < count; i++)
      data.set([(rnd() - 0.5) * 2300, (rnd() - 0.5) * 1240, -380 + rnd() * 500], 3 * i)
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.BufferAttribute(data, 3))
    const o = new T.Points(
      geom,
      new T.PointsMaterial({
        size: radius,
        color,
        transparent: true,
        opacity: 0.6,
        sizeAttenuation: false,
        depthWrite: false,
      }),
    )
    root.add(o)
    return o
  }
  function resize(w: number, h: number) {
    v.narrow = w / h < 1.09
    v.aspect = w / h
    const safeH = h - (h < 490 ? 170 : v.narrow ? 250 : 272)
    const scale = Math.min(
      w / (v.narrow ? 454 : 942),
      Math.max(h * 0.39, safeH) / (v.narrow ? 472 : 418),
    )
    v.height = h / scale
    v.width = w / scale
    camera.near = 180
    camera.position.set(0, 0, 1500)
    camera.aspect = w / h
    camera.fov = (2 * Math.atan(v.height / 3000) * 180) / Math.PI
    camera.updateProjectionMatrix()
    root.position.y = Math.min(h * 0.065, 40) / scale
  }
  function pose(s: State) {
    buddy.pose({
      time: s.time,
      idle: s.phase === 'ready' ? s.time : 0,
      mood:
        s.phase === 'ready' && s.time >= 20
          ? 'sleeping'
          : s.phase === 'won'
            ? 'victorious'
            : s.held || s.locked
              ? 'excited'
              : 'curious',
      gazeX: clamp(gazeX + s.pointerX * 0.65, -1, 1),
      gazeY: clamp(gazeY + s.pointerY * 0.6, -1, 1),
      landing: 0,
      velX: 0,
      velY: 0,
      velZ: 0,
      yaw: 0,
      tilt: 0,
    })
  }
  function dispose() {
    const items = new Set<{ dispose: () => void }>(maps)
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
        items.add(o.geometry)
        if (o instanceof T.InstancedMesh) items.add(o)
        for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
          if (mat.map) items.add(mat.map)
          items.add(mat)
        }
      }
    })
    items.forEach((t) => t.dispose())
    scene.clear()
  }
  return {
    scene,
    root,
    camera,
    key,
    rim,
    fill,
    images,
    maps,
    lite,
    second,
    v,
    fuzz,
    background,
    dust,
    resize,
    pose,
    dispose,
  }
}
export type Stage = ReturnType<typeof makeStage>
export function renderStage(canvas: HTMLCanvasElement, spec: Spec, images: Art, second: boolean) {
  const lite = liteDevice(canvas.clientWidth)
  const context = canvas.getContext('webgl2', {
    alpha: false,
    stencil: false,
    antialias: !lite,
    powerPreference: 'high-performance',
  })
  if (!context) throw Error('No WebGL')
  const renderer = new T.WebGLRenderer({ canvas, context })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.5, 6000)
  const kit = makeStage(scene, camera, images, lite, second)
  let scale = lite ? 1.28 : 1.5,
    seconds = 0,
    frames = 0
  function size() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio, scale, (lite ? 1140 : 1920) / Math.max(w, h)))
    renderer.setSize(w, h, false)
    kit.resize(w, h)
  }
  const observer = new ResizeObserver(size)
  function dispose() {
    observer.disconnect()
    kit.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  try {
    size()
    observer.observe(canvas)
    const draw = spec.build(kit)
    return {
      draw: (s: State, dt: number) => {
        seconds += dt
        frames++
        if (seconds >= 2.1) {
          if (frames / seconds < (lite ? 32 : 48) && scale > 0.7) {
            scale = Math.max(0.7, scale - 0.28)
            size()
          }
          seconds = frames = 0
        }
        draw(s)
        kit.pose(s)
        renderer.render(scene, camera)
      },
      dispose,
    }
  } catch (e) {
    dispose()
    throw e
  }
}
