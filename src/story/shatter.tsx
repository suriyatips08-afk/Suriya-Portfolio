import { Component, Suspense, useLayoutEffect, type ReactNode } from 'react'
import { createRoot, useThree } from '@react-three/fiber'
import { Physics, useRapier } from '@react-three/rapier'
import * as T from 'three'
import { gsap } from 'gsap'
import { noise } from './geometry'
import { prism } from './prism'
import type { Sheet } from './sheet'

export interface Fall {
  draw: (seconds: number, shake: boolean) => void
}
interface Props {
  sheet: Sheet
  ready: (fall: Fall) => void
  fail: () => void
}
const fov = 54
const depth = 4 / Math.tan((fov * Math.PI) / 360)
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const accelerate = gsap.parseEase('power2.in')
const smooth = gsap.parseEase('power1.inOut')

// Vanishing lines and light falloff stay behind the real 3D geometry.
function tunnel(aspect: number) {
  const material = new T.ShaderMaterial({
    uniforms: { ratio: { value: aspect }, travel: { value: 0 }, roll: { value: 0 } },
    vertexShader: `varying vec2 screen;
      void main(){screen=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader: `varying vec2 screen;
      uniform float ratio, travel, roll;
      void main(){
        vec2 p=screen*vec2(ratio,1.);
        float c=cos(roll),s=sin(roll);
        p=mat2(c,s,-s,c)*p;
        float r=length(p);
        float d=max(abs(p.x),abs(p.y))+.001;
        float z=2.2/d;
        vec2 grid=vec2(z+travel*.16,(abs(p.x)>abs(p.y)?p.y:p.x)/d*6.);
        vec2 line=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.0001));
        float lines=(1.-min(min(line.x,line.y),1.))*smoothstep(.19,1.,r);
        vec3 col=vec3(.026,.023,.06)+vec3(.11,.056,.51)*exp(-2.55*r);
        col+=vec3(.11,.075,.37)*lines;
        col+=vec3(.17,.1,.54)*exp(-14.*r);
        gl_FragColor=vec4(col,1.);
      }`,
    depthWrite: false,
    depthTest: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -20
  return mesh
}

function Stage({ sheet, ready, fail }: Props) {
  const { gl, camera, scene } = useThree()
  const { world, rapier, step } = useRapier()
  useLayoutEffect(() => {
    const aspect = sheet.width / sheet.height
    const rand = noise(3012)
    const units = 8 / sheet.height
    const ix = (sheet.impact.x - sheet.width * 0.5) * units,
      iy = (sheet.height * 0.5 - sheet.impact.y) * units
    const frontMap = new T.CanvasTexture(sheet.bitmap)
    frontMap.colorSpace = T.SRGBColorSpace
    const paper = new T.MeshBasicMaterial({ map: frontMap })
    const side = new T.MeshBasicMaterial({ color: 0x9f97ff })
    const backs = [0x3b2bff, 0xff4d1f, 0x171624, 0xebeaf2].map(
      (color) => new T.MeshBasicMaterial({ color }),
    )
    const backdrop = tunnel(aspect)
    scene.add(backdrop)
    const bodies = sheet.tiles.map((tile) => {
      const x = (tile.center.x - sheet.width / 2) * units,
        y = (sheet.height / 2 - tile.center.y) * units
      const dx = x - ix,
        dy = y - iy
      const d = Math.max(0.03, Math.hypot(dx, dy))
      const strength = 2.25 + rand() * 2.7 + 2.4 / (d + 0.65)
      const spin = 1.8 + rand() * 3
      const { geo, hull } = prism(tile, sheet, 0.045 + rand() * 0.065)
      const mesh = new T.Mesh(geo, [paper, backs[Math.floor(rand() * backs.length)], side])
      mesh.position.set(x, y, 0)
      scene.add(mesh)
      const desc = rapier.RigidBodyDesc.dynamic()
        .setTranslation(x, y, 0)
        .setLinvel((dx / d) * strength, (dy / d) * strength + 1.35, rand() * 7.5 - 4.2)
        .setAngvel({
          x: (rand() - 0.5) * spin * 1.6,
          y: (rand() - 0.5) * spin * 2,
          z: rand() * 2 - 1,
        })
        .setAngularDamping(0.24)
      const body = world.createRigidBody(desc)
      const collider = rapier.ColliderDesc.convexHull(hull)
      if (collider) world.createCollider(collider.setRestitution(0.42).setFriction(0.27), body)
      return { mesh, body }
    })
    // The registration mark is the last object in the drop. It becomes the
    // orange mark on the central landing pad in the Void.
    const gate = new T.Group()
    const bar = new T.BoxGeometry(0.76, 4, 0.4)
    const orange = new T.MeshBasicMaterial({ color: 0xff4d1f })
    for (let i = 0; i < 4; i++) {
      const ray = new T.Mesh(bar, orange)
      ray.rotation.z = (i * Math.PI) / 4
      gate.add(ray)
    }
    gate.position.set(0, -4, -29)
    scene.add(gate)
    const count = sheet.lite ? 126 : 320
    const chips = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 0.3),
      new T.MeshBasicMaterial(),
      count,
    )
    const tmp = new T.Object3D()
    for (let j = 0; j < count; j++) {
      const z = rand() * 31
      const a = rand() * Math.PI * 2
      const r = 2 + rand() * (sheet.lite ? 6 : 12)
      tmp.position.set(Math.cos(a) * r, Math.sin(a) * r - z * 0.135, -z - 0.5)
      tmp.rotation.set(rand() * 3, rand() * 3, rand() * 3)
      const scale = 0.03 + Math.pow(rand(), 4) * 0.49
      tmp.scale.set(scale, scale * (0.45 + rand()), scale)
      tmp.updateMatrix()
      chips.setMatrixAt(j, tmp.matrix)
      chips.setColorAt(j, new T.Color([0x3b2bff, 0xff4d1f, 0xf7f7f4, 0x7164ff][j % 4]))
    }
    scene.add(chips)
    let time = 0
    const draw = (t: number, shake: boolean) => {
      const change = Math.max(0, t - time)
      if (change > 0) step(change)
      time = t
      for (const { mesh, body } of bodies) {
        mesh.position.copy(body.translation())
        mesh.quaternion.copy(body.rotation())
      }
      const f = clamp(t / 3)
      const fall = accelerate(f) * 30 + smooth(f) * 10
      const drift = Math.sin(f * Math.PI)
      const bounce = shake ? Math.sin(t * 24) * Math.exp(-6 * t) * 0.085 : 0
      camera.position.set(
        ix * 0.28 * drift + bounce,
        iy * 0.38 * drift - 4 * smooth(f) + bounce * 0.58,
        depth - fall,
      )
      camera.rotation.z = 0.22 * drift + bounce * 0.22
      backdrop.material.uniforms.travel.value = fall
      backdrop.material.uniforms.roll.value = camera.rotation.z
      gate.rotation.set(0.2 * drift, 0.5 * drift, 1.4 * (1 - smooth(f)))
      chips.rotation.z = 0.46 * smooth(f)
      gl.render(scene, camera)
    }
    try {
      draw(0, false) // prewarm once, while the DOM is still on screen
      ready({ draw })
    } catch {
      fail()
    }
    return () => {
      scene.remove(gate, backdrop, chips)
      for (const { mesh } of bodies) {
        scene.remove(mesh)
        mesh.geometry.dispose()
      }
      frontMap.dispose()
      paper.dispose()
      side.dispose()
      bar.dispose()
      orange.dispose()
      backs.forEach((m) => m.dispose())
      chips.dispose()
      chips.geometry.dispose()
      ;(chips.material as T.Material).dispose()
      backdrop.geometry.dispose()
      backdrop.material.dispose()
    }
  }, [sheet, gl, camera, scene, step, rapier, world, ready, fail])
  return null
}

class Boundary extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export function mount(canvas: HTMLCanvasElement, props: Props) {
  const root = createRoot(canvas)
  const { width, height, ratio, lite } = props.sheet
  root.configure({
    frameloop: 'never',
    flat: true,
    dpr: ratio,
    size: { width, height, left: 0, top: 0, updateStyle: false },
    camera: { position: [0, 0, depth], near: 0.045, far: 100, fov },
    gl: { alpha: false, antialias: !lite, stencil: false, powerPreference: 'high-performance' },
  })
  root.render(
    <Boundary fail={props.fail}>
      <Suspense fallback={null}>
        <Physics paused interpolate={false} timeStep={1 / 60} gravity={[0, -5.4, 0]}>
          <Stage {...props} />
        </Physics>
      </Suspense>
    </Boundary>,
  )
  return () => root.unmount()
}
