import * as THREE from 'three';
import { Sky } from './vendor/Sky.js';
import { makeMap } from './map.js';
import { loadScene } from './unpack.js';

const $ = id => document.getElementById(id), msg = $('msg');
const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(ratio);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .08, 6000);
scene.fog = new THREE.FogExp2(0xb9c8d2, .00062);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// ------------------------------------------------------------- surfaces
const clock = { value: 0 };
const NOISE = `
float h21(vec2 p){p=mod(p,512.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
vec3 S(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
vec3 brick(vec2 p,vec2 sz,vec3 a,vec3 b,vec3 m){p/=sz;float r=floor(p.y);p.x+=mod(r,2.)*.5;vec2 f=fract(p),w=fwidth(p)*.7;vec2 e=smoothstep(vec2(.02)-w*.2,vec2(.05)+w,min(f,1.-f)*vec2(sz.x/sz.y,1.));
 float far=clamp(max(w.x,w.y)*1.6,0.,1.);return mix(mix(m,mix(a,b,h21(vec2(floor(p.x),r))),min(e.x,e.y)),mix(a,b,.5)*.93,far);}
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=vec2(h21(n+g),h21(n+g+31.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}`;
const SURF = {
  wall: `float s=fb(vec2(vW.x+vW.z,vW.y*.09)*2.6);c=mix(c,c*.72,fb(vW.xz*.35+vW.y*.3)*.5);c=mix(c,S(110.,103.,92.),smoothstep(.5,.75,s)*.5);c=mix(c,S(122.,104.,83.),smoothstep(1.2,.1,vW.y)*fb(vec2(vW.x+vW.z,vW.y)*1.6)*.9);`,
  plain: `c*=.86+.26*fb((vW.xz+vW.y)*2.5);`,
  rib: `c*=.62+.5*abs(fract(vW.y*11.)-.5)*2.;c=mix(c,S(107.,74.,53.),smoothstep(.55,.8,fb(vW.xz*1.3+vW.y))*.6*(1.-smoothstep(.45,.7,dot(c,vec3(.33)))));`,
  glass: `c*=.7+.6*vn(vW.xz*.5+vW.y*.6);`,
  ground: `vec3 soil=mix(S(156.,127.,92.),S(120.,96.,68.),fb(vW.xz*1.9)),gr=mix(S(112.,122.,58.),S(72.,90.,38.),fb(vW.xz*3.1));c=mix(soil,gr,smoothstep(.38,.6,fb(vW.xz*.09)+.22*(fb(vW.xz*2.7)-.5)));c*=.82+.36*vn(vW.xz*23.);`,
  dust: `c=mix(S(154.,132.,104.),S(116.,99.,77.),fb(vW.xz*1.7));c=mix(c,mix(S(142.,108.,82.),S(98.,72.,54.),fb(vW.xz*2.9)),smoothstep(1080.,1200.,vW.x));c*=.8+.4*vn(vW.xz*31.);`,
  asphalt: `c=mix(S(128.,126.,121.),S(104.,103.,100.),fb(vW.xz*.4));c=mix(c,S(146.,134.,116.),smoothstep(.5,.75,fb(vW.xz*.33+9.))*.35);c*=.84+.32*vn(vW.xz*38.);`,
  paver: `c=brick(vW.xz,vec2(.24,.12),S(138.,134.,126.),S(152.,146.,134.),S(96.,92.,84.));c=mix(c,S(122.,117.,106.),fb(vW.xz*.6)*.45);{vec2 g=vec2(vW.x+vW.z,vW.x-vW.z)/7.,d=abs(fract(g)-.5);float w=length(fwidth(vW.xz))/7.;c=mix(c,S(176.,142.,86.),(1.-smoothstep(.03,.03+w,min(d.x,d.y)))*.75);}`,
  footpath: `c=brick(vW.xz,vec2(.4,.4),S(168.,162.,150.),S(146.,140.,128.),S(92.,85.,75.));c=mix(c,S(120.,107.,92.),fb(vW.xz*.6)*.45);`,
  plaza: `vec2 p=vW.xz/7.;p.x+=mod(floor(p.y),2.)*.5;vec2 q=vec2(fract(p.x)-.5,fract(p.y));float a=abs(fract(length(q*vec2(1.,.8))*7.)-.5);c=mix(S(186.,173.,148.),S(158.,145.,122.),fb(vW.xz*.25));c*=mix(.8,1.,smoothstep(.02,.08+length(fwidth(vW.xz))*1.3,a));c*=.9+.2*vn(vW.xz*19.);`,
  clad: `c=brick(vec2(vW.x+vW.z,vW.y),vec2(.34,.11),c*1.25,c*.62,c*.38);c=mix(c,c*.7,fb(vW.xz*.4+vW.y*.4)*.5);`,
  stone: `vec2 v=vor(vec2(vW.x+vW.z,vW.y)*2.3);c=mix(S(70.,64.,55.),mix(S(142.,133.,117.),S(104.,97.,86.),fb(vW.xz*2.+vW.y)),smoothstep(.02,.1,v.y));`,
};
function surface(kind, opt = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'glass' ? .08 : kind === 'plain' ? .65 : .9, side: THREE.DoubleSide, ...opt });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 w4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w4=instanceMatrix*w4;
      #endif
      vW=(modelMatrix*w4).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${NOISE}`)
      .replace('#include <color_fragment>', `vec3 c=vColor.rgb*vColor.rgb;${SURF[kind] || ''}diffuseColor.rgb=c;`);
  };
  m.customProgramCacheKey = () => 'surf-' + kind;
  return m;
}

// ------------------------------------------------------------- sky and light
const sky = new Sky(); sky.scale.setScalar(5000); scene.add(sky);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 420 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xf3ead9, 0xa08a6c, .55); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer), sunDir = new THREE.Vector3(); let sunset = false, env;
function setTime() {
  const p = sunset ? { el: 7, az: 292, turb: 5, ray: 2.2, col: 0xffb274, i: 2.3, exp: .52, fog: 0xd9b795, h: .5, e: .5 } : { el: 33, az: 238, turb: 3.2, ray: 1.1, col: 0xfff0d8, i: 3.3, exp: .5, fog: 0xb7c7d2, h: .8, e: .24 };
  const a = p.az * Math.PI / 180, e = p.el * Math.PI / 180;
  sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  const u = sky.material.uniforms; u.turbidity.value = p.turb; u.rayleigh.value = p.ray; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .85; u.sunPosition.value.copy(sunDir);
  sun.color.set(p.col); sun.intensity = p.i * 1.5; hemi.intensity = p.h * 1.6; scene.fog.color.set(p.fog); renderer.toneMappingExposure = p.exp;
  const s = new THREE.Scene(); s.add(sky); const rt = pmrem.fromScene(s, 0, .1, 9000); scene.add(sky);
  env?.dispose(); env = rt; scene.environment = rt.texture; scene.environmentIntensity = p.e; dirty = true;
}
let dirty = true;

// ------------------------------------------------------------- load
if (matchMedia('(hover: none) and (pointer: coarse)').matches) { msg.textContent = 'Made for a computer with a keyboard and mouse. Tap to load it anyway.'; await new Promise(r => $('start').addEventListener('click', r, { once: true })); }
const [meta, bin] = await loadScene(p => { msg.textContent = `Loading… ${Math.min(99, Math.round(p * 100))}%`; }).catch(e => { msg.textContent = 'The scene files did not load. Check your connection and reload the page.'; throw e; });
msg.textContent = 'Building the streets…'; await new Promise(r => setTimeout(r, 30));
const f32 = ([o, n]) => new Float32Array(bin, o, n), u8 = ([o, n]) => new Uint8Array(bin, o, n), u32 = ([o, n]) => new Uint32Array(bin, o, n);
const detail = [], squares = new Map(), FAR = [110, 230, 520], WHOLE = 360, // from this distance a 480 m square is drawn in one piece
   mats = {}, mat = k => mats[k] ??= surface(k);
for (const s of meta.static) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(f32(s.p), 3)); g.setAttribute('color', new THREE.BufferAttribute(u8(s.c), 4, true)); g.setIndex(new THREE.BufferAttribute(u32(s.i), 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(s.kind)); m.receiveShadow = true; m.castShadow = !s.far && !['Ground', 'Roads', 'Footpaths', 'Promenade', 'Plaza', 'LaneMarks', 'Verges', 'Buildings far'].includes(s.name); m.matrixAutoUpdate = false; scene.add(m);
  if (s.l) { g.computeBoundingBox(); detail.push({ m, g, b: g.boundingBox, n: [s.i[1], ...s.l], now: 0, sq: s.s }); }
  if (s.s) { const q = squares.get(s.s) || squares.set(s.s, { b: new THREE.Box3(), far: [], near: true }).get(s.s); if (s.far) { q.far.push(m); m.visible = false; } else q.b.union(g.boundingBox); }
}
{ // land beyond the mapped area, and the lake
  const P = meta.outer.flat().flatMap(([x, z]) => [x, 0, z]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 4).fill(1), 4));
  const m = new THREE.Mesh(g, mat('ground')); m.position.y = -1.95; scene.add(m);
}
const water = new THREE.MeshStandardMaterial({ color: 0x1f4028, roughness: .09, metalness: 0, envMapIntensity: 1.5 });
water.onBeforeCompile = s => {
  s.uniforms.uT = clock;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT;${NOISE}
   float wv(vec2 p){return vn(p*.55+uT*vec2(.22,.1))*.6+vn(p*1.6-uT*vec2(.3,.42))*.26+vn(p*4.3+uT*vec2(.7,-.5))*.09;}`)
    .replace('#include <normal_fragment_maps>', `float e=.06,d=length(vW-cameraPosition),k=1./(1.+d*.018);float w0=wv(vW.xz);
     vec3 wn=normalize(vec3(-(wv(vW.xz+vec2(e,0))-w0)/e*.16*k,1.,-(wv(vW.xz+vec2(0,e))-w0)/e*.16*k));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`);
};
{ const g = new THREE.ShapeGeometry(new THREE.Shape(meta.shore.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, water); m.position.y = -.95; scene.add(m); }

// ------------------------------------------------------------- trees: close, middle and far versions
function leafTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.28, r = Math.sqrt(R()) * 92, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r, l = 20 + R() * 15, v = 150 + R() * 105;
    x.save(); x.translate(px, py); x.rotate(a + (R() - .5) * 2); x.fillStyle = `rgb(${v * .94},${v},${v * .72})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * .62, l, 0); x.quadraticCurveTo(0, l * .62, -l, 0); x.fill();
    x.strokeStyle = 'rgba(40,60,20,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// height of the ground above the lake road: the same triangles the ground is built from
const TR = meta.terrain;
function H(x, z) {
  const a = (x - TR.x) / TR.s, b = (-z - TR.y) / TR.s, i = Math.floor(a), j = Math.floor(b), n = TR.nx; if (i < 0 || j < 0 || i >= n - 1 || j >= TR.ny - 1) return -2;
  const u = a - i, v = b - j, k = j * n + i, h = TR.h; return u >= v ? h[k] + (h[k + 1] - h[k]) * u + (h[k + n + 1] - h[k + 1]) * v : h[k] + (h[k + n + 1] - h[k + n]) * u + (h[k + n] - h[k]) * v;
}
// where walking is possible: the first square, then a strip along the lake road and Seminary Hills Road
const EDGE = 385, STRIP = 42;
function onRoad(x, z) { let best = [1e9, x, z]; for (const w of meta.walk) for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (d < best[0]) best = [d, px, pz]; } return best; }
const allowed = (x, z) => (Math.abs(x) <= EDGE && Math.abs(z) <= EDGE) || onRoad(x, z)[0] <= STRIP;
function keepIn(p) { // back to the nearest point where walking is possible
  if (allowed(p.x, p.z)) return; const [d, x, z] = onRoad(p.x, p.z), cx = Math.max(-EDGE, Math.min(EDGE, p.x)), cz = Math.max(-EDGE, Math.min(EDGE, p.z)), k = STRIP * .999 / d;
  if (Math.hypot(p.x - cx, p.z - cz) < d - STRIP) { p.x = cx; p.z = cz; } else { p.x = x + (p.x - x) * k; p.z = z + (p.z - z) * k; }
}
const leafMat = new THREE.MeshLambertMaterial({ map: leafTex(), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true });
const sway = s => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
  float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z;transformed.xz+=vec2(sin(uT*1.1+ph+position.y),cos(uT*.9+ph+position.x))*.012*position.y;`); };
leafMat.onBeforeCompile = s => { sway(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
const barkMat = new THREE.MeshLambertMaterial({ color: 0x7a6450 });
function build(P, N, U, C, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function tubes(list, seg) {
  const P = [], N = [], I = [];
  for (const { p, r } of list) {
    const base = P.length / 3;
    p.forEach((q, i) => { const t = p[Math.min(i + 1, p.length - 1)].clone().sub(p[Math.max(i - 1, 0)]).normalize(), a = V3(t.z || .01, .013, -t.x || .01).cross(t).normalize(), b = t.clone().cross(a);
      for (let k = 0; k <= seg; k++) { const w = k / seg * 6.2832, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); N.push(n.x, n.y, n.z); P.push(q.x + n.x * r[i], q.y + n.y * r[i], q.z + n.z * r[i]); } });
    for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  return build(P, N, null, null, I);
}
function treeKind(h, spread, clumps, tint, palm, thin = 1, column = false) {
  const br = [], C = [], fork = h * (thin < 1 ? .5 : .3), mk = (n, size) => {
    const P = [], N = [], U = [], K = [], I = [], mid = h * .62;
    for (let i = 0; i < n; i++) {
      const c = C[Math.floor(R() * C.length)], z = R() * 2 - 1, a = R() * 6.28, s = Math.sqrt(1 - z * z), d = V3(Math.cos(a) * s, z, Math.sin(a) * s), q = c.p.clone().addScaledVector(d, c.r * (.55 + .45 * R()));
      const f = d.clone().add(V3(R() - .5, R() * .9, R() - .5)).normalize(), t = f.clone().cross(V3(R() - .5, R() - .5, R() - .5)).normalize(), b = f.clone().cross(t), S = size * (.75 + R() * .5);
      const n2 = q.clone().sub(V3(0, mid * .8, 0)).normalize(), o = P.length / 3, sh = .5 + .5 * Math.min(1, Math.max(0, (q.y - h * .4) / (h * .5))) * (.75 + .25 * (d.y * .5 + .5));
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(q.x + (t.x * u + b.x * v) * S, q.y + (t.y * u + b.y * v) * S, q.z + (t.z * u + b.z * v) * S); N.push(n2.x, n2.y, n2.z); U.push((u + 1) / 2, (v + 1) / 2); K.push(tint[0] * sh, tint[1] * sh, tint[2] * sh); }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return build(P, N, U, K, I);
  };
  if (palm) {
    const top = V3(.8, h, 0); br.push({ p: [V3(0, -.2, 0), V3(.15, h * .35, 0), V3(.45, h * .7, 0), top], r: [.2, .15, .13, .11] });
    const P = [], N = [], U = [], K = [], I = [];
    for (let i = 0; i < 20; i++) { const a = i * 2.4, e = .9 - i * .075, q = t => V3(top.x + Math.cos(a) * 3.3 * t, h + e * 2.6 * t - 2.9 * t * t, Math.sin(a) * 3.3 * t);
      for (let j = 0; j < 14; j++) for (const sd of [1, -1]) { const p = q(j / 14), d = q((j + 1) / 14).sub(p).normalize(), s = d.clone().cross(V3(0, 1, 0)).normalize().multiplyScalar(sd * .72 * (1 - Math.abs(j / 14 - .4))), o = P.length / 3, z = p.clone().add(s).addScaledVector(d, .3).add(V3(0, -.28, 0)), w = p.clone().addScaledVector(d, .27);
        for (const v of [p, w, z]) { P.push(v.x, v.y, v.z); N.push(0, 1, 0); U.push(.5, .5); K.push(...tint.map(t => t * .5)); } I.push(o, o + 1, o + 2); } }
    const g = build(P, N, U, K, I); return { leaves: [g, g], wood: tubes(br, 7), h: h + 2, w: 3.8, solid: true };
  }
  if (column) { // ashoka: a narrow leafy column on a short trunk
    br.push({ p: [V3(0, -.3, 0), V3(.04, h * .5, 0), V3(0, h * .95, 0)], r: [.16, .1, .03] });
    for (let i = 0; i < clumps; i++) { const t = (i + .5) / clumps, a = i * 2.4, d = spread * .4 * (1 - .75 * t); C.push({ p: V3(Math.cos(a) * d, h * (.17 + .78 * t), Math.sin(a) * d), r: spread * (.72 - .5 * t) }); }
    return { leaves: [mk(900, .34), mk(150, .75)], wood: tubes(br, 6), h: h * 1.05, w: spread * 1.6 };
  }
  const fk = V3((R() - .5) * .6, fork, (R() - .5) * .6); br.push({ p: [V3(0, -.3, 0), V3(fk.x * .3, fork * .5, fk.z * .3), fk], r: [h * .034 * thin, h * .024 * thin, h * .019 * thin] });
  for (let i = 0; i < clumps; i++) {
    const a = i * 2.4 + (R() - .5) * 1.1, q = Math.sqrt((i + .5) / clumps), d = spread * q * (.65 + R() * .5), p = V3(fk.x + Math.cos(a) * d, h * (.9 - .42 * q * q) + (R() - .6) * 1.3, fk.z + Math.sin(a) * d);
    C.push({ p, r: spread * (.2 + R() * .2) }); const m = fk.clone().lerp(p, .5); m.y = fork + (p.y - fork) * .62; br.push({ p: [fk.clone().setY(fork - .1), m, p], r: [h * .012 * thin, h * .007 * thin, h * .003] });
  }
  return { leaves: [mk(Math.round(1150 * thin * thin), .5), mk(Math.round(170 * thin * thin), 1.15)], wood: tubes(br, 6), wood2: tubes(br.slice(0, 7), 4), h: h * 1.12, w: spread * 1.35 };
}
const kinds = [treeKind(9.5, 4.3, 26, [.34, .5, .17]), treeKind(8.2, 3.6, 22, [.42, .56, .19]), treeKind(11, 4.6, 30, [.31, .46, .16]), treeKind(7, 3.1, 19, [.48, .57, .23]), treeKind(12.5, 4, 28, [.37, .51, .17]), treeKind(9.5, 0, 0, [.42, .5, .17], true), treeKind(13, 2.6, 15, [.52, .55, .22], false, .55), treeKind(10.5, 2.2, 12, [.58, .55, .26], false, .55), treeKind(9.5, 1.15, 18, [.3, .46, .16], false, 1, true)]; // the last two: thin trees of the wood
const GIRTH = [9.5, 8.2, 11, 7, 12.5, 0, 13 * .55, 10.5 * .55, 4.7].map(h => h * .034);
function impostor(k) { // photograph the tree once and use the picture far away
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0x9a9a80, 2.2)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(-1, 1.4, .5); s.add(l);
  const one = (g, src) => { const m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = () => 'photo' + src.id; // own copy: sharing it breaks shadows on the real trees
    const i = new THREE.InstancedMesh(g, m, 1); i.setMatrixAt(0, new THREE.Matrix4()); i.frustumCulled = false; s.add(i); }; one(k.leaves[0], k.solid ? palmMat : leafMat); one(k.wood, barkMat);
  const c = new THREE.OrthographicCamera(-k.w, k.w, k.h, 0, -20, 20), top = new THREE.OrthographicCamera(-k.w, k.w, k.w, -k.w, 1, 60), rt = new THREE.WebGLRenderTarget(512, 256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; top.position.y = 45; top.up.set(0, 0, -1); top.lookAt(0, 0, 0); renderer.setRenderTarget(rt); renderer.setClearColor(0x4a5a26, 0); renderer.clear(); renderer.autoClear = false;
  // left half of the picture: side view, right half: from above
  rt.viewport.set(0, 0, 256, 256); renderer.setRenderTarget(rt); renderer.render(s, c); rt.viewport.set(256, 0, 256, 256); renderer.setRenderTarget(rt); renderer.render(s, top); renderer.autoClear = true; renderer.setRenderTarget(null); renderer.toneMapping = tm;
  const P = [], N = [], U = [], I = [];
  for (const [x, z] of [[1, 0], [0, 1]]) { const o = P.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x * u * k.w, v * k.h, z * u * k.w); N.push(0, 1, 0); U.push((u + 1) / 4, v); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  { const o = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(u * k.w, k.h * .6, -v * k.w); N.push(0, 1, 0); U.push(.5 + (u + 1) / 4, (v + 1) / 2); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const im = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: .35, side: THREE.DoubleSide }); // undo the dark fringe left by the empty background
  im.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=.8/max(texture2D(map,vMapUv).a,.05);'); };
  return [build(P, N, U, null, I), im];
}
const palmMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); palmMat.onBeforeCompile = leafMat.onBeforeCompile;

// ------------------------------------------------------------- instances shown by distance
let fly = false; const sets = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V3(0, 1, 0);
function instances(list, parts) { // parts: {geo, mat, from, to, shadow}
  const m = list.map(([x, y, z, r, s]) => M.compose(V3(x, y, z), Q.setFromAxisAngle(UP, r), V3(s, s, s)).clone());
  for (const p of parts) {
    const i = new THREE.InstancedMesh(p.geo, p.mat, list.length); i.castShadow = !!p.shadow; i.receiveShadow = p.receive !== false; i.frustumCulled = false; i.count = 0; scene.add(i); sets.push({ i, m, list, a: p.from || 0, b: p.to, wide: p.wide });
  }
}
const away = b => Math.hypot(Math.max(b.min.x - me.x, 0, me.x - b.max.x), Math.max(b.min.z - me.z, 0, me.z - b.max.z), Math.max(0, me.y - b.max.y));
function trim() { // less detail far away; called when the viewer has moved a few metres
  for (const q of squares.values()) { q.near = away(q.b) < WHOLE; for (const m of q.far) m.visible = !q.near; }
  for (const d of detail) { const near = !d.sq || squares.get(d.sq).near; d.m.visible = near; if (!near) continue;
    const r = away(d.b), k = r > FAR[2] ? 3 : r > FAR[1] ? 2 : r > FAR[0] ? 1 : 0; if (k !== d.now) { d.now = k; d.g.setDrawRange(0, d.n[k]); } }
}
function refresh(x, z) {
  const up = fly ? (me.y - H(x, z)) ** 2 : 0; // height counts as distance too
  for (const s of sets) { let n = 0; const air = d => fly && d === 130 ? 230 : d, a = air(s.a) ** 2, b = (air(s.b) * (fly && s.wide ? 2.5 : 1)) ** 2; // detailed trees reach farther from the air
    s.list.forEach((l, k) => { const d = (l[0] - x) ** 2 + (l[2] - z) ** 2 + up; if (d >= a && d < b) s.i.setMatrixAt(n++, s.m[k]); }); s.i.count = n; s.i.visible = n > 0; s.i.instanceMatrix.needsUpdate = true; }
}
// undergrowth: low leafy clumps, thinner with distance
function bush(h, w, tint) {
  const mk = (n, size) => { const P = [], N = [], U = [], K = [], I = [];
    for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()), y = h * (.12 + .88 * R()) * (1 - .45 * r * r), q = V3(Math.cos(a) * r * w, y, Math.sin(a) * r * w), f = V3(Math.cos(a) + (R() - .5), .5 * R(), Math.sin(a) + (R() - .5)).normalize(), t = f.clone().cross(V3(R() - .5, R() - .5, R() - .5)).normalize(), b = f.clone().cross(t), S = size * (.7 + R() * .6), o = P.length / 3, sh = .42 + .58 * Math.min(1, y / h) * (.75 + .25 * r), m = q.clone().sub(V3(0, h * .1, 0)).normalize();
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(q.x + (t.x * u + b.x * v) * S, Math.max(-.1, q.y + (t.y * u + b.y * v) * S), q.z + (t.z * u + b.z * v) * S); N.push(m.x, m.y, m.z); U.push((u + 1) / 2, (v + 1) / 2); K.push(tint[0] * sh, tint[1] * sh, tint[2] * sh); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return build(P, N, U, K, I); };
  return [mk(46, .42), mk(12, .8), mk(6, 1.05)];
}
[bush(2, 1.25, [.36, .5, .18]), bush(2.7, 1.1, [.42, .54, .2]), bush(1.5, 1.4, [.46, .53, .22])].forEach((b, n) => {
  const list = (meta.shrubs || []).filter(t => t[2] === n).map(t => [t[0], H(t[0], t[1]), t[1], t[4], t[3]]); instances(list, [{ geo: b[0], mat: leafMat, to: 34, shadow: true }, { geo: b[1], mat: leafMat, from: 34, to: 95 }, { geo: b[2], mat: leafMat, from: 95, to: 210 }]);
});
kinds.forEach((k, n) => {
  const list = meta.trees.filter(t => t[2] === n).map(t => [t[0], H(t[0], t[1]), t[1], t[4], t[3]]), lm = k.solid ? palmMat : leafMat, [ig, im] = impostor(k);
  instances(list, [{ geo: k.leaves[0], mat: lm, to: 48, shadow: true }, { geo: k.wood, mat: barkMat, to: 48, shadow: true }, { geo: k.leaves[1], mat: lm, from: 48, to: 130, shadow: true }, { geo: k.wood2 || k.wood, mat: barkMat, from: 48, to: 130 }, { geo: ig, mat: im, from: 130, to: 1900, receive: false }]);
});
{ // red and white bands painted on roadside trunks near Bal Udyan
  const g = new THREE.CylinderGeometry(.92, 1.06, 1.3, 9, 2, true).translate(0, .65, 0).toNonIndexed(), y = g.attributes.position, K = []; for (let i = 0; i < y.count; i += 3) { const up = (y.getY(i) + y.getY(i + 1) + y.getY(i + 2)) / 3 > .65; for (let j = 0; j < 3; j++) K.push(...(up ? [.5, .1, .07] : [.75, .73, .68])); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const l = meta.trees.filter(t => ((t[0] > 1150 && t[0] < 1240) || (t[0] > 1870 && t[1] > -1812 - (2010 - t[0]) * .55)) && t[2] !== 5 && onRoad(t[0], t[1])[0] < 13).map(t => ({ t, r: GIRTH[t[2]] * t[3] })), i = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), l.length); i.receiveShadow = true; i.frustumCulled = false;
  l.forEach(({ t, r }, k) => i.setMatrixAt(k, new THREE.Matrix4().makeScale(r, 1, r).setPosition(t[0], H(t[0], t[1]), t[1]))); scene.add(i);
}
const paint = surface('none', { roughness: .38 }), RANGE = { 'Shop signs': 110, 'Water tanks': 380, Vehicles: 230, 'Street furniture': 330 };
for (const p of meta.props) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f32(p.p).slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f32(p.n).slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(u8(p.c), 4, true));
  if (p.text) g.rotateX(Math.PI / 2);
  if (p.group === 'Water tanks') { // from 60 m on a plain drum of the same size and colour is enough
    g.computeBoundingBox(); const b = g.boundingBox, c = g.attributes.color, m = [0, 0, 0]; for (let i = 0; i < c.count; i++) { m[0] += c.getX(i); m[1] += c.getY(i); m[2] += c.getZ(i); }
    const w = (b.max.x - b.min.x) / 2, h = b.max.y - b.min.y, d = new THREE.CylinderGeometry(w * .8, w * .96, h, 8, 1).translate((b.max.x + b.min.x) / 2, b.min.y + h / 2, (b.max.z + b.min.z) / 2); d.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(d.attributes.position.count * 4).map((_, i) => i % 4 === 3 ? 1 : m[i % 4] / c.count), 4));
    instances(p.inst, [{ geo: g, mat: paint, to: 60, shadow: true }, { geo: d, mat: paint, from: 60, to: RANGE[p.group], shadow: true, wide: true }]); continue;
  }
  instances(p.inst, [{ geo: g, mat: paint, to: RANGE[p.group], shadow: !p.text, wide: true }]);
}
const box = r => r.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
const hard = [...meta.roads, ...meta.paths, ...meta.prom.map(p => [p]), ...meta.plaza.map(p => [p]), [meta.shore], ...meta.solids.map(p => [p])].map(p => ({ p, b: box(p[0]) }));
function paved(x, z) { return hard.some(({ p, b }) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && inside(p[0], x, z) && !p.slice(1).some(h => inside(h, x, z))); }
{ // grass tufts under nearby trees
  const P = [], N = [], K = [], I = [];
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * .5, x = Math.cos(a) * d, z = Math.sin(a) * d, b = R() * 6.28, h = .1 + R() * .28, dx = Math.cos(b), dz = Math.sin(b), o = P.length / 3; P.push(x - dz * .014, 0, z + dx * .014, x + dz * .014, 0, z - dx * .014, x + dx * h * .5, h, z + dz * h * .5); for (let j = 0; j < 3; j++) { N.push(0, 1, 0); const v = j === 2 ? 1 : .55; K.push(.4 * v, .46 * v, .17 * v); } I.push(o, o + 1, o + 2); }
  const list = []; for (const t of meta.trees) if ((Math.abs(t[0]) < 420 && Math.abs(t[1]) < 420) || (t[0] < 1050 && onRoad(t[0], t[1])[0] < 26)) for (let i = 0; i < 12; i++) { const x = t[0] + (R() + R() - 1) * 6, z = t[1] + (R() + R() - 1) * 6; if (!paved(x, z)) list.push([x, H(x, z), z, R() * 6.28, .6 + R() * .9]); }
  instances(list, [{ geo: build(P, N, null, K, I), mat: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), to: 42 }]);
}

// ------------------------------------------------------------- what you can and cannot walk through
const CELL = 8, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 5000 + Math.floor(z / CELL);
const store = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 5000 + j; (grid.get(k) || grid.set(k, []).get(k)).push(o); } };
const RAD = .34, pad = RAD + .1;
const seg = (a, b, tall) => store({ a, b, tall }, Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad);
const ring = (p, tall) => p.forEach((q, i) => { const n = p[(i + 1) % p.length]; if (q[0] !== n[0] || q[1] !== n[1]) seg(q, n, tall); });
const disc = (x, z, r) => store({ x, z, r }, x - r - pad, z - r - pad, x + r + pad, z + r + pad);
const slab = (x, z, h, l, w) => { const c = Math.cos(h), s = -Math.sin(h); ring([[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c])); };
meta.solids.forEach(p => ring(p, true)); ring(meta.shore);
meta.posts.forEach(p => disc(p[0], p[1], .16)); meta.trees.forEach(t => { if ((Math.abs(t[0]) < 460 && Math.abs(t[1]) < 460) || onRoad(t[0], t[1])[0] < 60) disc(t[0], t[1], .3 * t[3]); });
meta.cars.forEach(([x, z, h, k]) => k === 'scooter' ? slab(x, z, h, .8, .2) : slab(x, z, h, k === 'auto' ? 1.2 : k === 'truck' ? 2.7 : k === 'bus' ? 3.6 : 1.95, k === 'auto' ? .66 : k === 'truck' ? 1 : k === 'bus' ? 1.05 : .84));
meta.stalls.forEach(([x, z, h]) => slab(x, z, h, .62, 1.05)); meta.benches.forEach(([x, z, h]) => slab(x, z, h, .22, .85));
const nearest = (o, x, z) => { if (o.r !== undefined) return [o.x, o.z, o.r]; const dx = o.b[0] - o.a[0], dz = o.b[1] - o.a[1], t = Math.max(0, Math.min(1, ((x - o.a[0]) * dx + (z - o.a[1]) * dz) / (dx * dx + dz * dz))); return [o.a[0] + dx * t, o.a[1] + dz * t, 0]; };
function push(p) {
  for (let n = 0; n < 3; n++) { let hit = false;
    for (const o of grid.get(key(p.x, p.z)) || []) { const [x, z, r] = nearest(o, p.x, p.z), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + RAD; if (d < m && d > 1e-6) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); hit = true; } }
    if (!hit) break; }
}
const side = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
const crossed = (x0, z0, x1, z1) => [key(x0, z0), key(x1, z1)].some(k => (grid.get(k) || []).some(o => o.a && side(o.a, o.b, x0, z0) * side(o.a, o.b, x1, z1) < 0 && side([x0, z0], [x1, z1], ...o.a) * side([x0, z0], [x1, z1], ...o.b) < 0)); // did this step go through a wall
const gap = (x, z) => Math.min(9, ...(grid.get(key(x, z)) || []).map(o => { const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) - q[2]; })); // room around a point; stops you being squeezed through a wall in a narrow gap
function inside(r, x, z) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
const level = (x, z) => H(x, z) + step0(x, z), step0 = (x, z) => meta.prom.some(p => inside(p, x, z)) ? .17 : meta.plaza.some(p => inside(p, x, z)) ? .12 : meta.paths.some(p => inside(p[0], x, z) && !p.slice(1).some(h => inside(h, x, z))) ? .15 : .03;

// ------------------------------------------------------------- the person you control
const body = new THREE.Group(), parts = {};
{ const mk = (g, c, x, y, z, to = body) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .8 })); m.position.set(x, y, z); m.castShadow = true; to.add(m); return m; }, cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
  const torso = mk(cap(.165, .34), 0x2f5d8a, 0, 1.2, 0); torso.scale.set(1.18, 1, .74); mk(cap(.15, .08), 0x2b3038, 0, .93, 0).scale.set(1.1, 1, .8); mk(cap(.055, .06), 0x9a6a4a, 0, 1.49, 0);
  const head = mk(new THREE.SphereGeometry(.108, 24, 18), 0x9a6a4a, 0, 1.64, 0); head.scale.set(.92, 1.16, 1); const hair = mk(new THREE.SphereGeometry(.116, 24, 14, 0, 6.3, 0, 1.75), 0x15110f, 0, 1.665, .012); hair.scale.set(.95, 1.12, 1.03); hair.rotation.x = .28;
  const limb = (x, y, r, a, b, c1, c2, foot) => { const j = new THREE.Group(); j.position.set(x, y, 0); body.add(j); mk(cap(r, a - r), c1, 0, -a / 2, 0, j); const k = new THREE.Group(); k.position.y = -a; j.add(k); mk(cap(r * .82, b - r), c2, 0, -b / 2, 0, k); if (foot) { const f = mk(cap(.048, .15), 0x22201e, 0, -b - .02, -.06, k); f.rotation.x = Math.PI / 2; } else mk(new THREE.SphereGeometry(.045, 12, 10), 0x9a6a4a, 0, -b - .02, 0, k); return [j, k]; };
  parts.l = limb(-.095, .9, .078, .42, .4, 0x2b3038, 0x2b3038, 1); parts.r = limb(.095, .9, .078, .42, .4, 0x2b3038, 0x2b3038, 1); parts.la = limb(-.235, 1.39, .05, .29, .25, 0x2f5d8a, 0x9a6a4a); parts.ra = limb(.235, 1.39, .05, .29, .25, 0x2f5d8a, 0x9a6a4a);
  scene.add(body); }
const PLACES = [[29, -36, -.12], [-1.5, 117, -.24], [69, 133, 2.92], [19.5, -8, 1.2], [-60, 92, -.45], [73, -544, 1.48], [-352, -1147, 1.8], [103, -1477, -.2], [1993, -1797, -.75], [499, -1688, .19], [208.3, -2291.8, 0]]; // x, z, yaw
const me = V3(29, .17, -36); let yaw = -.12, pitch = -.04, third = true, speed = 0, phase = 0, face = yaw, playing = false, camD = 3.4;
const go = n => { me.set(PLACES[n][0], 0, PLACES[n][1]); push(me); me.y = level(me.x, me.z); yaw = face = PLACES[n][2]; pitch = -.04; dirty = true; if (fly) { me.y += 30; pitch = -.32; lift = 0; vel.set(0, 0, 0); } };

// ------------------------------------------------------------- flying
const vel = V3(), want = V3(), AIR = 16, AIR_FAST = 55, TOP = 350, SIDE = 700, WEST = 860, NORTH = 3360, EAST = 2380; let lift = 0;
const free = (x, z) => { if (!allowed(x, z) || inside(meta.shore, x, z) || meta.solids.some(p => inside(p, x, z))) return false; const p = { x, z }; push(p); return Math.hypot(p.x - x, p.z - z) < .01; };
function land() { // nearest open ground below: never on a roof, in a wall or in the lake
  const p0 = { x: me.x, z: me.z }; keepIn(p0); const x0 = p0.x, z0 = p0.z;
  for (let r = 0; r < 800; r += r < 30 ? .7 : 3) { const n = r ? Math.min(90, Math.ceil(r * 5)) : 1; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (free(x, z)) { me.x = x; me.z = z; return true; } } }
  return false;
}
function setFly(b) {
  if (b === fly || (!b && !land())) return; fly = b; speed = 0; vel.set(0, 0, 0); shownX = 1e9;
  if (fly) { lift = me.y + 28; pitch = Math.min(pitch, -.3); } else { lift = 0; pitch = -.04; face = yaw; me.y = Math.min(me.y, H(me.x, me.z) + 3); }
  noteUntil = 1;
}
function flyStep(dt) {
  const on = (...k) => k.some(c => keys[c]) && playing ? 1 : 0, f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), u = on('KeyE', 'Space') - on('KeyQ', 'KeyC'), cp = Math.cos(pitch);
  want.set(-Math.sin(yaw) * cp * f + Math.cos(yaw) * s, Math.sin(pitch) * f + u, -Math.cos(yaw) * cp * f - Math.sin(yaw) * s);
  if (want.lengthSq() > 1) want.normalize(); want.multiplyScalar(on('ShiftLeft', 'ShiftRight') ? AIR_FAST : AIR); vel.lerp(want, Math.min(1, dt * 5)); me.addScaledVector(vel, dt);
  if (u) lift = 0; if (lift) { me.y += (lift - me.y) * Math.min(1, dt * 2.2); if (lift - me.y < .5) lift = 0; }
  me.x = Math.max(-WEST, Math.min(EAST, me.x)); me.z = Math.max(-NORTH, Math.min(SIDE, me.z)); me.y = Math.max(H(me.x, me.z) + 1.7, Math.min(TOP, me.y));
  body.visible = false; camera.position.copy(me); camera.lookAt(me.x - Math.sin(yaw) * cp, me.y + Math.sin(pitch), me.z - Math.cos(yaw) * cp);
}
let reach = 65;
function follow() { // things that move with the viewer: detail nearby, shadows, sky
  if (Math.hypot(me.x - shownX, me.z - shownZ, fly ? me.y - shownY : 0) > 7) { shownX = me.x; shownZ = me.z; shownY = me.y; refresh(me.x, me.z); trim(); }
  const g0 = H(me.x, me.z), h = fly ? me.y - g0 : 0, r = h < 12 ? 65 : h < 45 ? 130 : 260, sc = sun.shadow.camera; // wider, softer shadows higher up
  if (r !== reach) { reach = r; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.far = 420 + (r - 65) * 2.5; sc.updateProjectionMatrix(); sun.shadow.normalBias = .06 * r / 65; }
  const near = h < 12 ? .08 : h < 45 ? .4 : 1.2; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  const q = r / 1024, ahead = r / 2, cx = Math.round((me.x - Math.sin(yaw) * ahead) / q / 16) * q * 16, cz = Math.round((me.z - Math.cos(yaw) * ahead) / q / 16) * q * 16; sun.target.position.set(cx, Math.round(g0), cz); sun.position.copy(sunDir).multiplyScalar(135 + r).add(sun.target.position); sky.position.copy(camera.position);
}
// ------------------------------------------------------------- the map
let noteUntil = 0; const FLYTIP = 'Flying: W A S D move, E up, Q down, Shift faster, F to land';
const say = t => { $('tip').textContent = t; noteUntil = performance.now() + 6000; };
function roomy(x0, z0) { // open ground near the click with space all round, so you don't arrive nose to a wall
  for (let r = 0; r < 24; r += 1) for (let i = 0, n = r ? Math.ceil(r * 5) : 1; i < n; i++) { const a = i / n * 6.2832, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (free(x, z) && gap(x, z) > 1.4) { me.x = x; me.z = z; return true; } }
  return false;
}
function openView() { // look the way that is open farthest
  let best = [-1, yaw]; for (let i = 0; i < 24; i++) { const a = yaw + i * Math.PI / 12, dx = -Math.sin(a), dz = -Math.cos(a); let d = 1; while (d < 70 && gap(me.x + dx * d, me.z + dz * d) > .5 && !crossed(me.x + dx * (d - 1), me.z + dz * (d - 1), me.x + dx * d, me.z + dz * d)) d += 1; if (d > best[0] + 3) best = [d, a]; }
  return best[1];
}
function jumpTo(x, z) { // walking: the nearest open ground; flying: the same height above the new place. Returns how far off the click it had to go
  if (x < -WEST || x > EAST || z < -NORTH || z > SIDE) return false; const from = [me.x, me.y, me.z], up = me.y - H(me.x, me.z); me.x = x; me.z = z; vel.set(0, 0, 0); lift = 0; speed = 0;
  if (fly) me.y = H(x, z) + Math.max(30, up); else { if (!roomy(x, z) && !land()) { me.set(...from); return false; } me.y = level(me.x, me.z); yaw = face = openView(); pitch = -.04; }
  shownX = 1e9; dirty = true; return Math.hypot(me.x - x, me.z - z);
}
const map = makeMap({ meta, edge: EDGE, places: PLACES, here: () => ({ x: me.x, z: me.z, yaw }), jump: (x, z) => x === null ? go(z) : jumpTo(x, z), closed: far => { begin(); if (far > 12) say(`You can't walk there, so this is the nearest street (${Math.round(far)} m away). Press F to fly.`); } });
function openMap() { if (!ready) return; for (const k in keys) keys[k] = false; playing = false; map.show(); $('start').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); }
const keys = {}, WALK = 1.6, RUN = 5.2;
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (map.isOpen()) { if (e.code === 'KeyM' || e.code === 'Escape') { map.hide(); begin(); } return; } if (e.code === 'KeyM' && !e.repeat) { openMap(); return; } keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (e.repeat || !playing) return; if (e.code === 'KeyF') setFly(!fly); if (e.code === 'KeyV') third = !third; if (e.code === 'KeyT') { sunset = !sunset; setTime(); } if (/^Digit[0-9]$/.test(e.code)) go((+e.code.slice(5) + 9) % 10); if (e.code === 'KeyG') go(10); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const el = renderer.domElement; let drag = false;
const look = e => { yaw -= Math.max(-150, Math.min(150, e.movementX)) * .0023; pitch = Math.max(-1.2, Math.min(1.2, pitch - Math.max(-150, Math.min(150, e.movementY)) * .0021)); };
const begin = () => { if (!ready) return; playing = true; $('start').hidden = true; try { el.requestPointerLock()?.catch?.(() => {}); } catch { } };
$('start').addEventListener('click', begin); $('openmap').addEventListener('click', e => { e.stopPropagation(); openMap(); }); el.addEventListener('pointerdown', () => { drag = true; if (document.pointerLockElement !== el) begin(); }); addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => { if (document.pointerLockElement === el || (drag && playing)) look(e); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !map.isOpen()) { playing = false; msg.textContent = 'Click to keep walking'; $('start').hidden = false; } });

let shownX = 1e9, shownZ = 1e9, shownY = 0, ready = false, fps = 60, slow = 0; const v = V3(), eye = V3(), tgt = V3();
function step(dt) {
  if (fly) { flyStep(dt); follow(); return; }
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), moving = playing && (f || s);
  const goal = moving ? (keys.ShiftLeft || keys.ShiftRight ? RUN : WALK) : 0; speed += (goal - speed) * Math.min(1, dt * 9);
  if (moving) { v.set(s * Math.cos(yaw) - f * Math.sin(yaw), 0, -s * Math.sin(yaw) - f * Math.cos(yaw)).normalize(); const w = Math.atan2(-v.x, -v.z); let d = w - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * Math.min(1, dt * 11); }
  const n = Math.max(1, Math.ceil(speed * dt / .12)), ox = me.x, oz = me.z; for (let i = 0; i < n && speed > .02; i++) { const x0 = me.x, z0 = me.z, c0 = gap(x0, z0); me.x += v.x * speed * dt / n; me.z += v.z * speed * dt / n; push(me); const c1 = gap(me.x, me.z); if ((c1 < .2 && c1 < c0) || crossed(x0, z0, me.x, me.z)) { me.x = x0; me.z = z0; } }
  { const x1 = me.x, z1 = me.z; keepIn(me); if ((me.x !== x1 || me.z !== z1) && crossed(ox, oz, me.x, me.z)) { me.x = ox; me.z = oz; } }
  me.y += (level(me.x, me.z) - me.y) * Math.min(1, dt * 14);
  const real = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, 1e-4), g = Math.min(1, real / 1.4), run = Math.max(0, Math.min(1, (real - 2) / 3)); phase += real * dt * (2.35 - run * .85) * 1.9;
  const sw = Math.sin(phase), A = g * (.46 + run * .42);
  parts.l[0].rotation.x = sw * A; parts.r[0].rotation.x = -sw * A; parts.l[1].rotation.x = -g * (.12 + (.55 + run * .75) * Math.max(0, Math.cos(phase))); parts.r[1].rotation.x = -g * (.12 + (.55 + run * .75) * Math.max(0, -Math.cos(phase)));
  parts.la[0].rotation.x = -sw * A * .85; parts.ra[0].rotation.x = sw * A * .85; parts.la[0].rotation.z = -.09; parts.ra[0].rotation.z = .09; parts.la[1].rotation.x = parts.ra[1].rotation.x = .18 + run * 1.25;
  const bob = Math.abs(Math.cos(phase)) * g * (.025 + run * .03); body.position.set(me.x, me.y + bob - .02, me.z); body.rotation.set(-run * .12, face, 0, 'YXZ'); body.visible = third;
  tgt.set(me.x, me.y + 1.62 + (third ? 0 : bob * .6), me.z); const cp = Math.cos(pitch); v.set(v.x, 0, v.z);
  const lx = -Math.sin(yaw) * cp, ly = Math.sin(pitch), lz = -Math.cos(yaw) * cp;
  if (third) { // pull the camera in when a building is behind you
    const sx = Math.cos(yaw) * .42, sz = -Math.sin(yaw) * .42; let far = 3.5; for (let d = .4; d <= 3.5; d += .2) { const x = me.x + sx - lx * d, z = me.z + sz - lz * d; if ((grid.get(key(x, z)) || []).some(o => { if (!o.tall) return false; const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) < .24; })) { far = Math.max(.35, d - .25); break; } }
    camD += (far - camD) * Math.min(1, dt * (far < camD ? 22 : 4)); eye.set(tgt.x + sx - lx * camD, Math.max(me.y + .3, tgt.y + .16 - ly * camD), tgt.z + sz - lz * camD); if (camD < .8) body.visible = false;
  } else eye.copy(tgt);
  camera.position.copy(eye); camera.lookAt(eye.x + lx, eye.y + ly, eye.z + lz);
  follow();
}
let last = performance.now(), tick = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (noteUntil && now > noteUntil) { noteUntil = 0; $('tip').textContent = fly ? FLYTIP : 'F to fly, M for the map'; } if (map.isOpen()) return; clock.value += dt; step(dt); renderer.render(scene, camera);
  if (raw < .5) fps += (1 / Math.max(raw, .001) - fps) * .04;
  if (++tick % 20 === 0) { const [la, lo] = meta.origin; $('pos').textContent = `${(la - me.z / 110740).toFixed(5)}, ${(lo + me.x / 103800).toFixed(5)}  ·  ${fly ? Math.round(me.y - H(me.x, me.z)) + ' m up  ·  ' : ''}${Math.round(fps)} fps`; if (!document.hidden && ready && fps < 38 && ratio > .85) { if (++slow > 6) { ratio = Math.max(.8, ratio - .2); renderer.setPixelRatio(ratio); slow = 0; } } else slow = 0; }
}
setTime(); step(.016); renderer.compile(scene, camera);
ready = true; msg.textContent = 'Click to start walking'; $('start').focus?.();
window.game = { map, openMap, jumpTo, me, H, level, allowed, onRoad, setFly, camera, flying: () => fly, go, keys, step, push, grid, renderer, scene, sunset: b => { sunset = b; setTime(); }, view: b => third = b, aim: (y, p = -.04) => { yaw = face = y; pitch = p; }, play: b => { playing = b; $('start').hidden = b; }, stats: () => ({ fps: Math.round(fps), ratio, tris: renderer.info.render.triangles, calls: renderer.info.render.calls }), draw: () => renderer.render(scene, camera) };
requestAnimationFrame(loop);
