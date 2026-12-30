import * as T from 'three'
import { noise } from '../story/geometry'
import type { Mood } from './motion'

// Both the shells and the silhouette fibres bend away from the motion vector.
// The surface coordinate is fixed to a follicle, so the grain never swims.
const vertexShader = `
  attribute float layer;
  uniform float clock;
  uniform vec3 drift;
  varying vec3 follicle, N;
  varying float depthInCoat;
  void main() {
    vec3 n=normal;
    float h=layer;
    float flow=sin(n.y*9.+n.x*7.+clock*2.)*.5+cos(n.z*11.+n.x*5.)*.5;
    vec3 curl=vec3(.058*flow,-.05-.035*n.x,.044*sin(clock+n.y*5.));
    vec3 p=position*(.691+h*(.193+.049*flow)) + (curl+drift)*h*h;
    // Keep the moving tips behind the two eyelids, even at full speed.
    if(p.z>.69){
      vec2 socket=vec2(abs(p.x)-.206,p.y-.139-sign(p.x)*.018);
      float rim=smoothstep(.92,1.42,length(socket/vec2(.20,.315)));
      p.z=mix(min(p.z,.747),p.z,rim);
    }
    follicle=n;
    depthInCoat=h;
    N=normalize(normalMatrix*n);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const fragmentShader = `
  varying vec3 follicle,N;
  varying float depthInCoat;
  float grain(vec3 p){
    p=fract(p*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  void main(){
    float h=depthInCoat;
    vec3 n=normalize(follicle);
    float strand=grain(floor(n*134.));
    float tuft=grain(floor(n*34.));
    #ifndef FIBRE
      if(h>0. && strand*.84+tuft*.16<h*.91+.09)discard;
    #endif
    vec3 nn=normalize(N);
    float light=clamp(.37+.62*dot(nn,normalize(vec3(-.55,.94,.57))),0.,1.);
    float rim=pow(1.-max(0.,nn.z),2.25);
    vec3 dark=vec3(.021,.024,.29);
    vec3 blue=vec3(.09,.16,.96);
    vec3 color=mix(dark,blue,light);
    color=mix(color,vec3(.23,.49,1.),smoothstep(.67,1.,light)*.75);
    color+=vec3(.16,.21,.29)*(h-.37)+(strand-.48)*.095+(tuft-.5)*.085;
    color+=rim*mix(vec3(.33,.08,.59),vec3(.29,.64,.92),.48+nn.y*.5)*(.38+.52*h);
    color+=vec3(.15,.02,.33)*smoothstep(.35,1.,nn.x);
    vec2 a=(n.xy-vec2(-.282,.185))*vec2(3.15,2.12);
    vec2 b=(n.xy-vec2(.256,.229))*vec2(3.15,2.12);
    color*=1.-.64*(1.-smoothstep(.42,1.35,min(length(a),length(b))))*step(0.,n.z);
    gl_FragColor=vec4(color,1.);
  }`

function coats(lite: boolean) {
  const sphere = new T.SphereGeometry(1, lite ? 32 : 48, lite ? 22 : 32)
  const shells = new T.InstancedBufferGeometry()
  shells.setIndex(sphere.index)
  for (const attr of ['position', 'normal']) shells.setAttribute(attr, sphere.getAttribute(attr))
  const layers = lite ? 11 : 20
  shells.instanceCount = layers
  shells.setAttribute(
    'layer',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: layers }, (_, i) => i / (layers - 1)),
      1,
    ),
  )
  const fibre = new T.BufferGeometry(),
    rand = noise(2304)
  const pos: number[] = [],
    norm: number[] = [],
    tips: number[] = []
  const count = lite ? 5800 : 13900
  for (let i = 0; i < count; i++) {
    const dir = new T.Vector3().setFromSphericalCoords(
      1,
      Math.acos(2 * rand() - 1),
      rand() * Math.PI * 2,
    )
    const axis = new T.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).cross(dir).normalize()
    const width = 0.002 + rand() * 0.005
    const tip = dir.clone().addScaledVector(axis, (rand() - 0.5) * 0.085)
    for (const p of [
      dir.clone().addScaledVector(axis, width),
      dir.clone().addScaledVector(axis, -width),
      tip,
    ]) {
      pos.push(...p.toArray())
      norm.push(...dir.toArray())
    }
    tips.push(0.25, 0.25, 0.74 + rand() * 0.56)
  }
  fibre.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  fibre.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  fibre.setAttribute('layer', new T.Float32BufferAttribute(tips, 1))
  const uniforms = { clock: { value: 0 }, drift: { value: new T.Vector3() } }
  const skin = new T.Mesh(shells, new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms }))
  const hair = new T.Mesh(
    fibre,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines: { FIBRE: 1 },
      side: T.DoubleSide,
    }),
  )
  return { skin, hair, uniforms }
}
export type Pose = {
  idle?: number
  time: number
  mood: Mood
  gazeX: number
  gazeY: number
  landing: number
  velX: number
  velY: number
  velZ: number
  yaw: number
  tilt: number
}
export function mascot(lite: boolean) {
  const root = new T.Group(),
    face = new T.Group()
  const { skin, hair, uniforms } = coats(lite)
  face.add(skin, hair)
  root.add(face)
  const shape = new T.SphereGeometry(1, 24, 18)
  const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 })
  const black = new T.MeshBasicMaterial({ color: 0x0a0912 })
  const shine = new T.MeshBasicMaterial({ color: 0xffffff })
  const eyes = [-1, 1].map((side) => {
    const eye = new T.Group()
    const sclera: T.Mesh = new T.Mesh(shape, white)
    sclera.scale.set(0.182, 0.268, 0.125)
    const pupil = new T.Mesh(shape, black)
    pupil.scale.set(0.091, 0.147, 0.047)
    const glint = new T.Mesh(shape, shine)
    glint.scale.set(0.18, 0.13, 0.23)
    glint.position.set(-0.31, 0.39, 0.89)
    pupil.add(glint)
    eye.add(sclera, pupil)
    eye.position.set(side * 0.206, 0.139 + side * 0.018, 0.804)
    eye.rotation.z = 0.09
    face.add(eye)
    return { eye, pupil, sclera, side }
  })
  const follow = new T.Vector3(),
    drift = new T.Vector3()
  let last = 0
  function pose({
    time: t,
    idle = 0,
    mood,
    landing,
    gazeX,
    gazeY,
    velX,
    velY,
    velZ,
    yaw,
    tilt,
  }: Pose) {
    const dt = Math.min(0.1, t - last)
    last = t
    const sleep = mood === 'sleeping',
      scared = mood === 'scared',
      win = mood === 'victorious',
      curious = mood === 'curious'
    const breath = Math.sin(t * (sleep ? 2 : 3.3))
    const speed = Math.min(1, Math.hypot(velX, velZ) / 7.5)
    const squash =
      landing > 0 ? Math.sin((0.34 - landing) * 20) * Math.exp(-(0.34 - landing) * 6.2) * 0.36 : 0
    const stretch = Math.sin(Math.PI * T.MathUtils.smoothstep(idle, 8, 10.2)) ** 2
    const flatten =
      squash -
      stretch * 0.16 +
      (sleep ? 0.21 : 0) -
      Math.min(0.14, Math.abs(velY) * 0.016) +
      breath * 0.024
    const spread = 1 + flatten * 0.52
    face.scale.lerp(follow.set(spread, 1 - flatten, spread), 1 - Math.exp(-dt * 40))
    face.position.y =
      0.085 -
      flatten * 0.66 +
      speed * Math.abs(Math.sin(t * 10)) * 0.135 +
      (win ? 0.21 + 0.17 * Math.sin(t * 10) : 0)
    root.rotation.order = 'YXZ'
    root.rotation.y = -yaw
    root.rotation.x = -tilt
    const right = velX * Math.cos(yaw) + velZ * Math.sin(yaw)
    const toward = -velX * Math.sin(yaw) + velZ * Math.cos(yaw)
    face.rotation.z = T.MathUtils.damp(
      face.rotation.z,
      (curious
        ? 0.22
        : scared
          ? Math.sin(t * 31) * 0.09
          : win
            ? Math.sin(t * 19) * 0.24
            : sleep
              ? -0.2
              : 0.04 * Math.sin(t * 2.7)) -
        right * 0.03 +
        stretch * 0.29,
      12,
      dt,
    )
    face.rotation.y = T.MathUtils.damp(face.rotation.y, right * 0.085 + gazeX * 0.14, 11, dt)
    uniforms.clock.value = t
    uniforms.drift.value.lerp(
      drift.set(-right * 0.026, -velY * 0.015, -toward * 0.026),
      1 - Math.exp(-dt * 9),
    )
    const blink = Math.max(0, 1 - Math.abs(((t + 1.28) % 4.8) - 2.4) / 0.125)
    for (const { eye, pupil, sclera, side } of eyes) {
      const height = sleep
        ? 0.086
        : win
          ? 0.48
          : (scared ? 1.24 : curious ? 1 + side * 0.14 : 1) *
            (1 - 0.94 * blink) *
            (1 - 0.75 * stretch)
      eye.scale.y = T.MathUtils.damp(eye.scale.y, height, 34, dt)
      eye.rotation.z = 0.09 + (win ? side * -0.33 : 0)
      pupil.visible = !sleep
      sclera.material = sleep ? black : white
      const size = scared ? 0.58 : mood === 'excited' ? 1.12 : 1
      pupil.scale.set(0.091 * size, 0.147 * size, 0.047)
      const x = gazeX * 0.072 - side * 0.018,
        y = gazeY * 0.09
      pupil.position.lerp(
        follow.set(x, y, 0.115 - 1.68 * x * x - 0.9 * y * y),
        1 - Math.exp(-dt * 15),
      )
    }
  }
  return { root, pose, shells: skin.geometry }
}
