import * as T from 'three'
import { noise } from '../../story/geometry'

// Tileable noise for limestone, sand ripples, moving surface light and shafts.
// Generated once per dive. Four octaves in one RGBA sample.
export function field() {
  const rand = noise(7642),
    size = 256,
    buf = new Uint8Array(size * size * 4)
  for (let c = 0; c < 4; c++) {
    const n = [7, 17, 53, 128][c]
    const grid = Float32Array.from({ length: n * n }, () => rand())
    const at = (x: number, y: number) => grid[(y % n) * n + (x % n)]
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i * n) / size,
          y = (j * n) / size,
          u = Math.floor(x),
          v = Math.floor(y)
        const fx = x - u,
          fy = y - v,
          a = fx * fx * (3 - 2 * fx),
          b = fy * fy * (3 - 2 * fy)
        buf[4 * (j * size + i) + c] =
          255 *
          ((at(u, v) * (1 - a) + at(u + 1, v) * a) * (1 - b) +
            (at(u, v + 1) * (1 - a) + at(u + 1, v + 1) * a) * b)
      }
  }
  const t = new T.DataTexture(buf, size, size, T.RGBAFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.needsUpdate = true
  return t
}
const shared = `
 uniform sampler2D field;
 uniform float time;
 uniform float lift;
 float grain(vec2 p){
   vec3 v=fract(vec3(p.xyx)*.1031);
   v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
 }
 float lattice(vec2 p){
   vec4 a=texture2D(field,p+vec2(.002,-.003)*time);
   vec4 b=texture2D(field,p.yx*1.22+vec2(-.004,.001)*time+a.rg*.027);
   float w=abs((a.r+b.r-1.)*.81+(a.g+b.g-1.)*.21);
   return .43*(1.-smoothstep(.0,.16,w))+.57*(1.-smoothstep(.0,.046,w));
 }
 vec3 ocean(vec3 ray){
   float y=ray.y;
   float noon=pow(max(0.,dot(ray,normalize(vec3(.25,.84,-.69)))),7.);
   vec3 deep=mix(vec3(.012,.059,.094),vec3(.012,.315,.435),smoothstep(-.43,.34,y));
   return deep+vec3(.09,.24,.255)*noon;
 }
`
export const waterVertex = `
 varying vec2 plane;
 void main(){
  plane=position.xy;
  gl_Position=vec4(plane,1.,1.);
 }
`
export const waterFragment =
  shared +
  `
 varying vec2 plane;
 uniform mat4 eye;
 uniform vec2 fov;
 void main(){
  vec3 ray=normalize(mat3(eye)*vec3(plane*fov,-1.));
  vec3 col=ocean(ray);
  float y=max(.012,ray.y);
  vec2 p=(ray.xz*(11.0-cameraPosition.y)/y+cameraPosition.xz)*.046;
  p*=2.1; vec4 n=texture2D(field,p+time*.002);
  float sky=pow(clamp(dot(ray,normalize(vec3(.25,.84,-.69))),0.,1.),18.);
  float glint=lattice(p*.97+n.rg*.11);
  vec3 ceiling=mix(vec3(.013,.29,.42),vec3(.19,.64,.72),smoothstep(.16,.94,.65*n.g+glint*.7));
  ceiling+=vec3(.55,.66,.64)*sky*(.4+.73*glint+.25*n.a);
  col=mix(col,ceiling,smoothstep(.15,.54,ray.y));
  gl_FragColor=vec4(col,1.);
 }
`

export const reefVertex = `
 varying vec3 pt;
 varying vec3 norm;
 varying vec3 tint;
 varying float occlusion;
 uniform float time;
 uniform float lift;
 uniform float travel;
 void main(){
  vec3 q=position;
  vec3 n=normal;
  #ifdef INSTANCED
    mat3 sizes=mat3(instanceMatrix);
    n=sizes*(n/vec3(dot(sizes[0],sizes[0]),dot(sizes[1],sizes[1]),dot(sizes[2],sizes[2])));
    vec3 origin=instanceMatrix[3].xyz;
    #ifdef SHOAL
      q.z+=sin(q.x*5.+time*7.+origin.y*8.)*.16*(1.-q.x);
    #endif
    q=(instanceMatrix*vec4(q,1.)).xyz;
    tint=instanceColor;
    #ifdef SHOAL
      if(position.x>.57&&position.y>.001&&abs(position.z)>.113&&length(position.xy-vec2(.648,.07))<.073)tint=vec3(.028);
      if(abs(position.x+.33)<.124)tint*=.36;
    #endif
    #ifdef KELP
     q.x+=.076*max(0.,position.y+.48)*sin(q.x+time*1.43+q.z);
    #endif
    #ifdef SHOAL
     q.x+=1.94*sin(time*.49+origin.z*.055)+time*.21;
     q.y+=.18*sin(time*1.1+origin.x);
    #endif
    #ifdef DRIFT
     float seed=origin.x*4.+origin.y*6.;
     float bob=.21*sin(time*.83+seed);
     vec2 spin=vec2(cos(bob),sin(bob));
     mat2 turn=mat2(spin.x,spin.y,-spin.y,spin.x);
     q.xy=origin.xy+turn*(q.xy-origin.xy);
     n.xy=turn*n.xy;
     q+=vec3(.39*sin(seed+time*.5),bob+.1*sin(seed+time*.45),.15*cos(seed+time));
     q.y+=1.2*(1.-lift);
    #endif
  #else
    tint=vec3(.85,.81,.62);
  #endif
  pt=q;
  norm=normalize(n);
  occlusion=1.;
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
 }`
export const reefFragment =
  shared +
  `
 varying vec3 pt;
 varying vec3 norm;
 varying vec3 tint;
 void main(){
   #ifdef DRIFT
    if(lift<.002||pt.y>11.28)discard;
   #endif
   vec3 delta=pt-cameraPosition;
   float dist=length(delta);
   vec3 ray=normalize(delta);
   vec3 n=normalize(norm);
   if(!gl_FrontFacing)n=-n;
   vec2 st=pt.xz+pt.y*vec2(.35,.89);
   vec4 b=texture2D(field,st*.17);
   vec3 base=tint;
   float arch=1.-.82*(1.-smoothstep(.85,3.5,abs(pt.z-.46)))*(1.-smoothstep(2.8,6.3,pt.y));
   float sun=clamp(dot(n,normalize(vec3(.34,.91,-.19))),0.,1.);
   float scatter=.31+.22*n.y+.6*sun;
   float sparkle=lattice(st*.11+pt.y*.006);
   #ifdef SAND
    float edge=1.-smoothstep(1.4,5.8,abs(pt.x+.5*sin(pt.z)));
    float ripple=sin(pt.z*8.2+b.r*3.9+b.g+pt.x*1.4);
    base*=.34+.66*edge;
    base*=.75+.29*b.b+.28*b.a+.044*ripple;
    base*=1.-.56*(1.-smoothstep(.95,4.4,length((pt.xz-vec2(0.,-14.65))*vec2(.83,1.25))));
   #endif
   #ifdef STONE
    vec4 grit=texture2D(field,(st+vec2(.55,-.22)*pt.y)*.64);
    float ridge=b.r*.51+b.g*.24+b.b*.14+b.a*.11;
    base=mix(base,vec3(.21,.48,.38),smoothstep(.50,.71,ridge)*max(0.,n.y));
    base*=.30+ridge*.84+grit.g*.23+grit.a*.26;
    scatter*=.67+.33*smoothstep(-.1,.72,pt.y);
   #endif
   #ifdef ORGANIC
    scatter=.46+.31*sun+.34*max(n.y,0.)+.36*pow(1.-abs(dot(n,ray)),2.);
   #endif
   #ifdef TRASH
    scatter=.64+.48*sun;
    if(!gl_FrontFacing)scatter*=.36;
   #endif
   vec3 light=vec3(.74,1.,1.08)*(.29+.71*arch)*scatter;
   light+=vec3(.46,.76,.74)*sparkle*arch*(.08+.75*sun);
   vec3 col=base*light;
   #ifdef ORGANIC
    col+=base*vec3(.52,.18,.11)*(.6+.4*max(n.y,0.));
   #endif
   #ifdef SAND
    col*=vec3(1.15,.89,.98);
   #endif
   #ifdef STONE
    col*=.63+.49*grit.g+.39*grit.b;
   #endif
   float mist=1.-exp(-.065*dist);
   col.r*=exp(-dist*.056);
   #ifdef DRIFT
    mist=1.-(1.-mist)*smoothstep(.001,.43,lift);
   #endif
   col=mix(col,ocean(ray),mist);
   gl_FragColor=vec4(col,1.);
 }`

// A final additive scatter pass, brightest near the surface. Limiting the
// shafts to a low opacity leaves the camera cues readable against dark rock.
export const shaftFragment =
  shared +
  `
 varying vec2 plane;
 uniform vec2 fov;
 uniform mat4 eye;
 void main(){
   vec3 ray=normalize(mat3(eye)*vec3(plane*fov,-1.));
   float slope=ray.x/(1.18-ray.y*.68)-ray.y*.19;
   vec4 w=texture2D(field,vec2(slope*.35+cameraPosition.z*.004,ray.y*.012+time*.003));
   float glow=smoothstep(-.48,.58,ray.y);
   float beam=pow(w.r*.52+w.g*.21+w.b*.14+w.a*.13,3.);
   float radial=1.-.22*dot(plane,plane);
   vec3 mist=vec3(.23,.71,.78)*(.045+beam*.81)*(.28+glow)*radial;
   float vignette=.20*pow(clamp(dot(plane,plane)*.58,0.,1.),1.42);
   gl_FragColor=vec4(mist+vec3((grain(gl_FragCoord.xy)-.5)*.012),1.-vignette);
 }`
