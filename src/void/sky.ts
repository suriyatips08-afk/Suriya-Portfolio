import * as T from 'three'
import { noise } from '../story/geometry'
import { scrapMap } from './paint'

export function atmosphere(scene: T.Scene, lite: boolean) {
  const shader = new T.ShaderMaterial({
    uniforms: { pan: { value: 0 }, aspect: { value: 1 }, time: { value: 0 } },
    vertexShader: `varying vec2 coord;
  void main(){coord=position.xy;gl_Position=vec4(position.xy,.99999,1.);}`,
    fragmentShader: `varying vec2 coord;
   uniform float pan,aspect,time;
   float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   void main(){
     vec2 uv=coord*vec2(aspect,1.);
     float grain=hash(gl_FragCoord.xy);
     vec2 q=vec2(uv.x+.13*sin(pan),uv.y-.16);
     float r=length(q*vec2(.44,1.));
     vec3 c=mix(vec3(.019,.016,.054),vec3(.105,.062,.32),exp(-r*1.83));
     c+=vec3(.17,.11,.59)*exp(-r*r*4.4);
     c+=vec3(.22,.12,.46)*exp(-abs(q.y+.15)*6.-.74*abs(q.x));
     float arc=length(vec2(q.x*.46,(q.y+q.x*.115+.16)*1.04));
     float a=abs(fract(arc*3.2)-.5);
     c+=vec3(.072,.055,.115)*(1.-smoothstep(.001,.006,a))*smoothstep(.55,1.1,abs(q.x));
     c+=.024*(grain-.5);
     gl_FragColor=vec4(c,1.);
   }`,
    depthTest: false,
    depthWrite: false,
  })
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
  sky.frustumCulled = false
  sky.renderOrder = -30
  scene.add(sky)
  const rand = noise(1998)
  const group = new T.Group()
  scene.add(group)
  const dot = new T.BufferGeometry(),
    stars: number[] = []
  for (let i = 0; i < (lite ? 680 : 1700); i++) {
    const pos = new T.Vector3().setFromSphericalCoords(
      40 + rand() * 20,
      Math.acos(1.6 * rand() - 0.8),
      rand() * Math.PI * 2,
    )
    stars.push(...pos.toArray())
  }
  dot.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
  group.add(
    new T.Points(
      dot,
      new T.PointsMaterial({
        color: 0xf0edff,
        size: 0.082,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    ),
  )
  const box = new T.BoxGeometry(1, 1, 1),
    count = lite ? 106 : 219
  const debris = new T.InstancedMesh(box, new T.MeshStandardMaterial({ roughness: 0.64 }), count)
  const dummy = new T.Object3D(),
    palette = [0x4830ff, 0xff4d1f, 0x928aff, 0xf7f7f4, 0x211e39]
  for (let i = 0; i < count; i++) {
    const ang = rand() * Math.PI * 2,
      dist = 16 + rand() * 23
    let x = dist * Math.cos(ang),
      y = rand() * 29 - 11,
      z = dist * Math.sin(ang)
    if (z < 0 && Math.abs(x) < 12 && y > 2 && y < 12) y = -y
    dummy.position.set(x, y, z)
    dummy.rotation.set(rand() * 5, rand() * 5, rand() * 5)
    const n = 0.05 + Math.pow(rand(), 3) * 0.85
    dummy.scale.set(n, n * (0.46 + rand()), n * (0.14 + rand()))
    dummy.updateMatrix()
    debris.setMatrixAt(i, dummy.matrix)
    debris.setColorAt(i, new T.Color(palette[i % 5]))
  }
  group.add(debris)
  const pieces = new T.Group()
  scene.add(pieces)
  const card = new T.MeshBasicMaterial({ map: scrapMap(), side: T.DoubleSide })
  const wire = new T.LineBasicMaterial({ color: 0x9288ff })
  const orange = new T.MeshStandardMaterial({ color: 0xff4d1f, emissive: 0x6a1501 })
  const violet = new T.MeshStandardMaterial({ color: 0x5744ff })
  const paper = new T.MeshStandardMaterial({ color: 0xe0defb })
  const piecesAt = [
    [-16, 7.1, -12, 1.7, 0],
    [15, 8.24, -12, 2.07, 2],
    [-12, -1, -3, 1.2, 3],
    [9, 1, 2, 1.15, 0],
    [-11, 6.6, -7, 1.46, 1],
    [13.8, 6, -8, 1.15, 4],
    [10, 5.4, -11, 0.74, 3],
    [-9.8, 7.6, -13, 0.54, 4],
    [-14, 3, -3, 1.24, 4],
    [-7, 1.5, 3, 0.87, 2],
    [13, -4, -3, 1.4, 1],
    [7.2, -2.9, 3.4, 1.5, 3],
    [17, -3, -12, 2, 4],
    [18, 4, 10, 2.1, 0],
    [-17, 7, 10, 2.3, 1],
    [5, 8, 17, 3, 2],
    [0, -1, 17, 2.1, 0],
    [-10, 4, 14, 1.5, 3],
  ]
  const desktopCount = piecesAt.length
  piecesAt.push(
    [-5.4, 9.9, -12, 1.21, 1],
    [4.7, 9.36, -12, 1.2, 2],
    [-3.5, 10.25, -10, 0.36, 4],
    [5.3, 5.6, -10, 0.62, 3],
    [-4.6, 5.7, -10, 0.41, 4],
  )
  for (const [x, y, z, s, k] of piecesAt) {
    const piece = new T.Group()
    if (k === 0) piece.add(new T.Mesh(new T.PlaneGeometry(1.5, 1), card))
    if (k === 1) piece.add(new T.LineSegments(new T.EdgesGeometry(box), wire))
    if (k === 2)
      for (let j = 0; j < 4; j++) {
        const bar = new T.Mesh(box, orange)
        bar.scale.set(0.21, 1.23, 0.24)
        bar.rotation.z = (j * Math.PI) / 4
        piece.add(bar)
      }
    if (k === 3) piece.add(new T.Mesh(new T.TorusGeometry(0.52, 0.145, 12, 40), violet))
    if (k === 4) piece.add(new T.Mesh(box, rand() < 0.5 ? paper : orange))
    piece.position.set(x, y, z)
    piece.userData.y = y
    piece.scale.setScalar(s)
    piece.rotation.set(rand() - 0.5, rand() * 1.2 - 0.6, rand() * 1.6 - 0.8)
    pieces.add(piece)
  }
  return (t: number, yaw: number, aspect: number) => {
    shader.uniforms.time.value = t
    shader.uniforms.pan.value = yaw
    shader.uniforms.aspect.value = aspect
    debris.rotation.y = 0.045 * Math.sin(t * 0.2)
    group.position.y = 0.4 * Math.sin(t * 0.27)
    pieces.children.forEach((m, i) => {
      if (i >= desktopCount) m.visible = aspect < 0.85
      m.position.y = m.userData.y + 0.26 * Math.sin(t * 0.77 + i)
      m.rotation.y = 0.52 * Math.sin(t * 0.35 + i * 1.9)
      m.rotation.z = 0.55 * Math.cos(t * 0.37 + i * 1.35)
    })
  }
}
