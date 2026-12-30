import { play } from './play-clearing'
import * as T from 'three'
import { noise } from '../story/geometry'
import { beam, solid, group, type Spec } from './stage'
import { clamp, lerp, smooth, spring } from './clock'

export const spec: Spec = {
  ...play,
  build({ scene, root, key, rim, fill, second, camera, maps, images, lite, v, fuzz }) {
    const rand = noise(161)
    const photo = maps[0],
      ratio = images[0].width / images[0].height
    scene.background = photo
    scene.fog = new T.FogExp2(second ? 0x392746 : 0xd2bd94, second ? 0.036 : 0.027)
    key.color.setHex(second ? 0xd5d8ff : 0xffdc9e)
    key.intensity = second ? 1.7 : 2.6
    fill.color.setHex(second ? 0x7a8bcb : 0xffffff)
    fill.intensity = second ? 1.08 : 1.36
    rim.color.setHex(second ? 0xff7ed8 : 0xffdb86)
    rim.intensity = 3.8
    const ground = new T.Mesh(
      new T.PlaneGeometry(110, 92, 2, 2),
      new T.ShaderMaterial({
        uniforms: { night: { value: Number(second) } },
        vertexShader: `varying vec3 land;void main(){land=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(land,1.);}`,
        fragmentShader: `varying vec3 land;uniform float night;
 float hash(vec2 p){return fract(sin(dot(p,vec2(7.12,76.23)))*5506.18);}
 float grain(vec2 p){vec2 u=fract(p);vec2 i=floor(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
 void main(){vec2 p=land.xz;
 float n=grain(p*4.)*.37+grain(p*37.)*.17+grain(p*1.3)*.41;
 float d=abs(p.x-.68*sin(p.y*.42))+.47*n;
 float trail=1.-smoothstep(1.08,1.73,d);
 float rut=exp(-pow(abs(d-.68)*8.,2.));
 vec3 soil=mix(vec3(.08,.078,.022),vec3(.53,.385,.212),trail)*(.47+n*.7-.22*rut);
 float light=.44+.56*smoothstep(-1.,.85,sin(p.x*.7+p.y*.65+2.*grain(p*.6)));
 vec3 fog=mix(vec3(.61,.48,.31),vec3(.077,.031,.115),night);
 gl_FragColor=vec4(mix(soil*light*mix(vec3(1.),vec3(.22,.21,.58),night),fog,smoothstep(9.,40.,length(p-cameraPosition.xz))),1.);
 #include <colorspace_fragment>
 }`,
      }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.z = -27
    root.add(ground)
    const wood = new T.MeshStandardMaterial({ color: 0x593a1f, roughness: 1 })
    const blade = new T.MeshStandardMaterial({
      color: 0xe4ce9f,
      side: T.DoubleSide,
      roughness: 0.94,
    })
    const mill = group(root, 0, 0, -24.5)
    const tower = new T.Mesh(new T.CylinderGeometry(1.4, 2.3, 6.1, 12), blade)
    tower.position.y = 3
    mill.add(tower)
    const roof = new T.Mesh(new T.ConeGeometry(1.95, 2, 12), wood)
    roof.position.y = 6.95
    mill.add(roof)
    solid(mill, 1.05, 2.1, 0.33, 0, 1, 2.1, '#352622')
    const windowMat = new T.MeshBasicMaterial({ color: second ? 0xffbf58 : 0x3b2a16 })
    for (let i = -1; i <= 1; i += 2) {
      const pane = new T.Mesh(new T.BoxGeometry(0.48, 0.7, 0.28), windowMat)
      pane.position.set(i * 0.85, 3.3, 1.64)
      mill.add(pane)
      beam(mill, [i * 0.35, 0, 2.21], [i * 0.35, 2, 2.21], 0.038, wood)
    }
    const rotor = group(mill, 0, 5.32, 2.31)
    for (let i = 0; i < 4; i++) {
      const sail = group(rotor)
      sail.rotation.z = (Math.PI * i) / 2
      beam(sail, [0, 0, 0], [0, 4.68, 0], 0.108, wood)
      const cloth = new T.Mesh(new T.PlaneGeometry(0.79, 3.11), blade)
      cloth.position.set(0.44, 3.04, -0.04)
      sail.add(cloth)
      beam(sail, [0.84, 1.49, 0], [0.84, 4.68, 0], 0.047, wood)
      for (let j = 0; j < 6; j++)
        beam(sail, [0, 1.5 + j * 0.62, 0], [0.91, 1.5 + j * 0.62, 0], 0.045, wood)
    }
    const hub = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), wood)
    rotor.add(hub)
    function fence(x: number, y: number, z: number, w: number, h: number, tilt: number) {
      const board = solid(root, w, h, 0.2, x, y, z, '#673e1e', 0.035, 0)
      board.rotation.z = tilt
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = sign * (0.98 + 2.6 * j)
        fence(x, 0.9, 2.7, 0.25, 1.93 + rand() * 0.35, sign * (rand() - 0.5) * 0.22)
        for (let k = 0; k < 2; k++)
          fence(x + sign * 1.3, 0.66 + k * 0.75, 2.82, 2.78, 0.2, (rand() - 0.5) * 0.16)
      }
      fence(sign * 1.54, 0.42, 2.88, 1.41, 0.15, sign * 0.41)
    }
    fence(0, 1.16, 2.8, 2.14, 0.23, -0.12)
    fence(0.62, 1.46, 2.82, 0.86, 0.15, 0.6)
    // Wind bends the tips of a continuous field of triangular blades.
    const points: number[] = [],
      tones: number[] = [],
      wind: number[] = []
    for (let i = 0; i < (lite ? 7600 : 14800); i++) {
      const z = 9 - rand() * 34,
        sign = rand() > 0.5 ? 1 : -1
      const x = sign * (1.04 + Math.pow(rand(), 1.75) * 16) + Math.sin(z * 0.42) * 0.68
      const h = 0.14 + rand() ** 2 * 0.92 + 0.53 * Math.exp(-((z + 6) ** 2) / 5)
      const width = 0.019 + rand() * 0.068
      const green = new T.Color([0x515024, 0x937939, 0xceab55, 0x9e8d43, 0x494c22][i % 5])
      if (second) green.multiply(new T.Color(0x8793ec)).multiplyScalar(0.48)
      points.push(x - width, 0, z, x + width, 0, z, x + (rand() - 0.5) * 0.7, h, z - 0.08)
      for (const k of [0.28, 0.35, 1.6]) tones.push(green.r * k, green.g * k, green.b * k)
      wind.push(0, 0, h)
    }
    const blades = new T.BufferGeometry()
    blades.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    blades.setAttribute('tone', new T.Float32BufferAttribute(tones, 3))
    blades.setAttribute('wind', new T.Float32BufferAttribute(wind, 1))
    const time = { value: 0 }
    const grass = new T.Mesh(
      blades,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { clock: time },
        vertexShader: `attribute vec3 tone;attribute float wind;varying vec3 tint;uniform float clock;
 void main(){vec3 p=position;float f=sin(p.x*1.2+clock*2.+p.z*.7);p.x+=wind*.17*f;
 tint=tone*(.77+.23*f);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
 }`,
      }),
    )
    root.add(grass)
    // Pine silhouettes and irregular trunks at successive depths.
    const bark = new T.InstancedMesh(new T.CylinderGeometry(0.35, 0.68, 1, 8), wood, 46)
    const crown = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 9),
      new T.MeshStandardMaterial({ color: second ? 0x221d3d : 0x354221, roughness: 1 }),
      138,
    )
    const ob = new T.Object3D()
    for (let j = 0; j < 46; j++) {
      const x = (j % 2 ? 1 : -1) * (4.9 + rand() * 20),
        z = 6 - rand() * 38,
        h = 4 + rand() * 10
      ob.position.set(x, h * 0.42, z)
      ob.scale.set(0.68, h, 0.68)
      ob.updateMatrix()
      bark.setMatrixAt(j, ob.matrix)
      for (let a = 0; a < 3; a++) {
        const r = h * (0.24 - 0.048 * a)
        crown.setColorAt(3 * j + a, new T.Color().setScalar(0.56 + 0.22 * a + rand() * 0.4))
        ob.rotation.y = j + a * 0.36
        ob.position.set(x, h * (0.46 + a * 0.21), z)
        ob.scale.set(r, 0.49 * h, r)
        ob.updateMatrix()
        crown.setMatrixAt(3 * j + a, ob.matrix)
      }
    }
    root.add(bark, crown)
    const sparks = new T.BufferGeometry()
    sparks.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        Array.from({ length: 450 }, (_, i) =>
          i % 3 === 0 ? rand() * 20 - 10 : i % 3 === 1 ? rand() * 6 : 9 - rand() * 23,
        ),
        3,
      ),
    )
    const fireflies = new T.Points(
      sparks,
      new T.PointsMaterial({
        color: second ? 0xffbe6d : 0xffedac,
        transparent: true,
        opacity: 0.77,
        size: 0.047,
        depthWrite: false,
      }),
    )
    root.add(fireflies)
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.94, 26),
      new T.MeshBasicMaterial({
        color: 0x120909,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    root.add(shadow)
    return (s) => {
      root.position.y = 0
      time.value = s.time
      const [a, b, c] = s.values.map((n) => clamp(n)),
        n = v.narrow
      const t = s.time,
        z = lerp(9.4, -2.6, b) - c * 1.25
      const size = 0.59 - 0.345 * a + 0.62 * c
      const y = 1.33 - a * 0.71 + c * 1.96
      const x = (1 - b) * 0.28 + s.turn * 0.62 * (1 - c * 0.86)
      camera.position.set(x, y, z)
      camera.near = 0.05
      camera.fov = n ? 74 : 66
      camera.updateProjectionMatrix()
      camera.lookAt(0, y - (n ? 0.44 : 0.66) - c * (n ? 0.4 : 0.67), z - 9)
      const rep = Math.min(1, v.aspect / ratio)
      photo.repeat.set(rep, Math.min(1, ratio / v.aspect))
      photo.offset.set((1 - rep) / 2, (1 - photo.repeat.y) * 0.6)
      rotor.rotation.z = -t * 0.28 - 0.22
      fireflies.position.set(Math.cos(t * 0.43) * 0.92, 0.17 * Math.sin(t * 1.3), 0)
      const fz = z - 4.22 - c * 2.14,
        fx = (0.62 * Math.sin(fz * 0.42) + s.turn * 0.42) * (1 - 0.75 * smooth(0, 2, fz)) - 0.94 * c
      const bounce = 0.078 * Math.abs(Math.sin(t * 6)) * Number(s.index === 1)
      fuzz(fx, size * 0.99 + bounce + 0.035, fz, size, 0.42, 0.34)
      shadow.position.set(fx, 0.017, fz)
      shadow.scale.set(size * 1.2, size * 0.7, 1)
    }
  },
}
