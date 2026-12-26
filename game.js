import { makePeople } from './people.js?876d625d';
import * as THREE from 'three';
import { player, ready as readyText } from './login.js?876d625d';
import { makeBody } from './avatar.js?876d625d';
import { loadCast, makeActors } from './characters.js?876d625d';
import { makeTogether } from './together.js?876d625d';
import { Sky } from './vendor/Sky.js';
import { makeMap } from './map.js?876d625d';
import { makeRaces } from './race.js?876d625d';
import { START } from './rules.js?876d625d';
import { loadScene, loadFile } from './unpack.js?876d625d';
import { bake, surface } from './look.js?876d625d';
import { makeDrive, kindOf } from './drive.js?876d625d';
import { makeFlow } from './traffic/view.js?876d625d';
import { makeWatch } from './watch.js?876d625d';
import { makeEffects } from './effects.js?876d625d';
import { makeTumble } from './tumble.js?876d625d';
import { loadVehicles, refine, choose, drivable, underneath, onlyShadow } from './vehicles.js?876d625d';
import { makeSound } from './sound.js?876d625d';
import { makeHeli, landmark } from './heli.js?876d625d';
import { may, onRights, REFUSED } from './rights.js?876d625d';
import { makeGnat } from './gnat.js?876d625d';
import { makeView, remembered } from './firstperson.js?876d625d';
import { step as show, bytes, breathe, done, fail } from './loading.js?876d625d';
import { makePlaces } from './exact.js?876d625d';
import { friendsColony } from './friendscolony.js?876d625d';
import { surendraA } from './surendra_a.js?876d625d';
import { surendraB } from './surendra_b.js?876d625d';
import { surendraC, surendraD, surendraWires } from './surendra_c.js?876d625d';
import { surendraE, surendraF } from './surendra_e.js?876d625d';
import { surendraG } from './surendra_g.js?876d625d';
import { surendraH } from './surendra_h.js?876d625d';
import { surendraP } from './surendra_p.js?876d625d';
import { surendraQ } from './surendra_q.js?876d625d';
import { surendraR } from './surendra_r.js?876d625d';
import { surendraS } from './surendra_s.js?876d625d';
import { surendraT } from './surendra_t.js?876d625d';
import { surendraU } from './surendra_u.js?876d625d';
import { surendraV } from './surendra_v.js?876d625d';
import { surendraW } from './surendra_w.js?876d625d';
import { mgA } from './mg_a.js?876d625d';
import { mgB } from './mg_b.js?876d625d';
import { mgC } from './mg_c.js?876d625d';
import { mgD } from './mg_d.js?876d625d';
import { mgE } from './mg_e.js?876d625d';
import { mgF } from './mg_f.js?876d625d';
import { semAL, semAR } from './sem_a.js?876d625d';
import { semBL, semBR } from './sem_b.js?876d625d';
import { semCL, semCR } from './sem_c.js?876d625d';
import { semDL, semDR } from './sem_d.js?876d625d';
import { semEL, semER } from './sem_e.js?876d625d';
import { semFL, semFR } from './sem_f.js?876d625d';
import { telGate, telSteps, telHall, telRear } from './tel_temple.js?876d625d';
import { telMid } from './tel_m.js?876d625d';
import { telAL, telAR } from './tel_a.js?876d625d';
import { telBL, telBR } from './tel_b.js?876d625d';
import { telCL, telCR } from './tel_c.js?876d625d';
import { telDL } from './tel_d.js?876d625d';
import { telER } from './tel_e.js?876d625d';
import { wclMid } from './wcl_m.js?876d625d';
import { wclAL, wclAR } from './wcl_a.js?876d625d';
import { wclBL, wclBR } from './wcl_b.js?876d625d';
import { wclCL, wclCR } from './wcl_c.js?876d625d';
import { tvtMid } from './tvt_m.js?876d625d';
import { tvtAL, tvtAR } from './tvt_a.js?876d625d';
import { tvtBL, tvtBR } from './tvt_b.js?876d625d';
import { tvtCL, tvtCR } from './tvt_c.js?876d625d';
import { katMid } from './kat_m.js?876d625d';
import { katAL, katAR } from './kat_a.js?876d625d';
import { katBL, katBR } from './kat_b.js?876d625d';
import { katCL, katCR } from './kat_c.js?876d625d';
import { surendraN, surendraO } from './surendra_n.js?876d625d';
import { farPieces, sendAhead } from './far.js?876d625d';
import { makeLean } from './lean.js?876d625d';
import { makeHidden } from './hidden.js?876d625d';

const $ = id => document.getElementById(id), msg = $('msg');
const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const SHARP = Math.min(devicePixelRatio, 1.5); let ratio = SHARP, calm = 0, tries = 0;
renderer.setPixelRatio(ratio);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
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
msg.textContent = 'Preparing the materials…'; await breathe(0); bake(renderer);

// ------------------------------------------------------------- sky and light
let dirty = true, farX = 1e9, farZ = 1e9, farY = 0, skyX = 1e9, skyZ = 1e9;
const sky = new Sky(); sky.scale.setScalar(5000); scene.add(sky);
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 420 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
// farther sun shadows and the view from the sky: both redrawn only after moving some way (see look.js)
const REACH = 330, SKYREACH = 90, sunFar = new THREE.DirectionalLight(0xffffff, 0), above = new THREE.DirectionalLight(0xffffff, 0);
for (const [l, size, r, far, nb, rad] of [[sunFar, 4096, REACH, 1500, .22, 1.4], [above, 1024, SKYREACH, 400, .5, 13]]) { l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far }); l.shadow.bias = -.0006; l.shadow.normalBias = nb; l.shadow.radius = rad; l.shadow.autoUpdate = false; scene.add(l, l.target); }
const hemi = new THREE.HemisphereLight(0xf3ead9, 0xa08a6c, .55); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer), sunDir = new THREE.Vector3(); let sunset = false, env;
function setTime() {
  const p = sunset ? { el: 7, az: 292, turb: 5, ray: 2.2, col: 0xffb274, i: 2.6, exp: .66, fog: 0xd9b795, h: .5, e: .5 } : { el: 33, az: 238, turb: 4, ray: 1.1, col: 0xfff0d8, i: 3.7, exp: .47, fog: 0xb7c7d2, h: .8, e: .24 };
  const a = p.az * Math.PI / 180, e = p.el * Math.PI / 180;
  sunDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  const u = sky.material.uniforms; u.turbidity.value = p.turb; u.rayleigh.value = p.ray; u.mieCoefficient.value = .004; u.cloudCoverage.value = .27; u.mieDirectionalG.value = .85; u.sunPosition.value.copy(sunDir);
  sun.color.set(p.col); sun.intensity = p.i * 1.5; hemi.intensity = p.h * 1.6; scene.fog.color.set(p.fog); renderer.toneMappingExposure = p.exp;
  const s = new THREE.Scene(); s.add(sky); const rt = pmrem.fromScene(s, 0, .1, 9000); scene.add(sky);
  farX = 1e9; env?.dispose(); env = rt; scene.environment = rt.texture; scene.environmentIntensity = p.e; dirty = true;
}

// ------------------------------------------------------------- load
if (matchMedia('(hover: none) and (pointer: coarse)').matches) { msg.textContent = 'Made for a computer with a keyboard and mouse. Tap to load it anyway (about 50 MB).'; $('load').hidden = true; await new Promise(r => $('start').addEventListener('click', r, { once: true })); $('load').hidden = false; }
msg.textContent = 'Loading the neighbourhood…'; show(0, 0);
const [meta, bin] = await loadScene(bytes, p => show(1, p, p < 1 ? Math.floor(p * 100) + '%' : ''), breathe).catch(e => { console.error(e); fail(navigator.onLine === false ? 'You are offline. Connect to the internet and try again.' : 'The download stopped. Check your internet connection and try again.'); throw e; });
landmark(meta); const json = async f => JSON.parse(new TextDecoder().decode(await loadFile(f))), [net, signals, inTheWay] = await Promise.all(['net', 'signals', 'away'].map(f => json(`traffic/${f}.json`))); msg.textContent = 'Building the neighbourhood…'; let built = 0; const num = n => n.toLocaleString('en-IN');
const f32 = ([o, n]) => new Float32Array(bin, o, n), u8 = ([o, n]) => new Uint8Array(bin, o, n), u32 = ([o, n]) => new Uint32Array(bin, o, n);
// height of the ground above the lake road: the same triangles the ground is built from
const TR = meta.terrain;
function H(x, z) {
  const a = (x - TR.x) / TR.s, b = (-z - TR.y) / TR.s, i = Math.floor(a), j = Math.floor(b), n = TR.nx; if (i < 0 || j < 0 || i >= n - 1 || j >= TR.ny - 1) return -2;
  const u = a - i, v = b - j, k = j * n + i, h = TR.h; return u >= v ? h[k] + (h[k + 1] - h[k]) * u + (h[k + n + 1] - h[k + 1]) * v : h[k] + (h[k + n + 1] - h[k + n]) * u + (h[k + n] - h[k]) * v;
}
const RAMPS = []; // slopes, raised floors and steps of the hand-measured houses (exact.js, ramp)
function normals(p, ix) { // the direction each face looks, in one byte per axis
  const f = new Float32Array(p.length), out = new Int8Array(p.length / 3 * 4);
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    f[a] += x; f[a + 1] += y; f[a + 2] += z; f[b] += x; f[b + 1] += y; f[b + 2] += z; f[c] += x; f[c + 1] += y; f[c + 2] += z; }
  for (let i = 0, j = 0; i < f.length; i += 3, j += 4) { const l = 127 / (Math.hypot(f[i], f[i + 1], f[i + 2]) || 1); out[j] = Math.round(f[i] * l); out[j + 1] = Math.round(f[i + 1] * l); out[j + 2] = Math.round(f[i + 2] * l); }
  return out;
}
const detail = [], squares = new Map(), FAR = [85, 180, 420], WHOLE = 360, // from this distance a 480 m square is drawn in one piece
   mats = {}, mat = k => mats[k] ??= surface(k);
for (const s of meta.static) {
  show(2, ++built / meta.static.length, `${num(built)} of ${num(meta.static.length)} pieces`); await breathe();
  const g = new THREE.BufferGeometry();
  const pos = f32(s.p), col = u8(s.c), idx = u32(s.i), n = pos.length / 3; for (let k = 0; k < n; k++) { const y = (pos[k * 3 + 1] - H(pos[k * 3], pos[k * 3 + 2])) * 20; col[k * 4 + 3] = y < 0 ? 0 : y > 255 ? 255 : y; } // height above the ground in 5 cm steps
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1)); g.setAttribute('normal', new THREE.BufferAttribute(normals(pos, idx), 4, true));
  const m = new THREE.Mesh(g, mat(s.kind)); m.name = `base ${s.name}`; m.receiveShadow = true; m.castShadow = !s.far && !['Ground', 'Roads', 'Footpaths', 'Promenade', 'Plaza', 'LaneMarks', 'Verges', 'Buildings far'].includes(s.name); m.matrixAutoUpdate = false; scene.add(m);
  if (s.l) { g.computeBoundingBox(); detail.push({ m, g, b: g.boundingBox, n: [s.i[1], ...s.l], now: 0, sq: s.s }); }
  if (s.s) { const q = squares.get(s.s) || squares.set(s.s, { b: new THREE.Box3(), far: [], near: true }).get(s.s); if (s.far) { q.far.push(m); m.visible = false; } else q.b.union(g.boundingBox); }
}
{ // houses modelled one by one (exact.js); what they block or let you step on joins the rest of the map
  const place = makePlaces({ scene, H, normals, mat, detail, solids: { push: p => { meta.solids.push(p); meta.seen.push(1); } }, posts: meta.posts, floors: meta.paths, ramps: RAMPS, anisotropy: renderer.capabilities.getMaxAnisotropy() });
  place('Friends Colony Square', friendsColony); await breathe(0);
  { const shade = { gain: [1.24, 1.13, 1], shutter: 'shutter' }, lit = { gain: [.84, .84, .82], shutter: 'shutter' }; // the west side lies in its own shade in the afternoon, the east side in the sun
    for (const [n, f, o] of [['west side', surendraA, shade], ['east side', surendraB, lit], ['west side, ends', surendraC, shade], ['east side, ends', surendraD, lit], ['west side, north', surendraE, shade], ['east side, north', surendraF, lit], ['west side, south end', surendraG, shade], ['east side, south end', surendraH, lit], ['west side, north end', surendraN, shade], ['east side, north end', surendraO, lit], ['wires', surendraWires]]) { place('Surendragarh main street, ' + n, f, o); await breathe(0); }
    for (const [n, f, o] of [['south side, east', surendraP, shade], ['north side, east', surendraQ, lit], ['south side, west', surendraR, shade], ['north side, west', surendraS, lit]]) { place('Surendragarh main road, ' + n, f, o); await breathe(0); }
    for (const [n, f, o] of [['inner side', surendraT, shade], ['outer side', surendraU, { ...shade, gain: [1.12, 1.06, .98] }]]) { place('Surendragarh north-west lane, ' + n, f, o); await breathe(0); }
    for (const [n, f] of [['south side', surendraV], ['north side', surendraW]]) { place('Surendragarh photographed lane, ' + n, f, { ...shade, gain: [1.14, 1.09, 1.03] }); await breathe(0); }
    const sun = { gain: [1.2, 1.12, 1], shutter: 'shutter' };
    for (const [n, f, o] of [['north side, market', mgA, sun], ['north side, second part', mgB, { ...sun, gain: [1, 1, .98] }], ['north side, garden houses', mgD, sun], ['north side, west end', mgF, sun], ['south side, east', mgC, shade], ['south side, west', mgE, shade]]) { place('MG Nagar road, ' + n, f, o); await breathe(0); } }
  for (const [n, f, o] of [['Veterinary Square to the garage, left', semAL, { gain: [1.24, 1.13, 1], shutter: 'shutter' }], ['Veterinary Square to the garage, right', semAR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['college gates, left', semBL, { gain: [1.24, 1.13, 1], shutter: 'shutter' }], ['college gates, right', semBR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['L.A.D. Square, left', semCL, { gain: [.84, .84, .82], shutter: 'shutter' }], ['L.A.D. Square, right', semCR, { gain: [1.24, 1.13, 1], shutter: 'shutter' }], ['riding ground and sharp bend, left', semDL, { gain: [1.1, 1.06, 1], shutter: 'shutter' }], ['riding ground and sharp bend, right', semDR, { gain: [1.1, 1.06, 1], shutter: 'shutter' }], ['botanical garden to the lawn, left', semEL, { gain: [.84, .84, .82], shutter: 'shutter' }], ['botanical garden to the lawn, right', semER, { gain: [1.24, 1.13, 1], shutter: 'shutter' }], ['lakeside, left', semFL, { gain: [.84, .84, .82], shutter: 'shutter' }], ['lakeside, right', semFR, { gain: [1.24, 1.13, 1], shutter: 'shutter' }]]) { place('Seminary Hills Road, ' + n, f, o); await breathe(0); }
  for (const [n, f, o] of [['median and kerbs', telMid, { gain: [1, 1, 1] }], ['lake to the poultry centre, north', telAL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['lake to the poultry centre, south', telAR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['university gate, north', telBL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['university gate, south', telBR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['old temple and farm, north', telCL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['old temple and farm, south', telCR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['below Telankhedi temple, north', telDL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['below Telankhedi temple, south', telER, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['Telankhedi temple, gate', telGate, { gain: [.95, .95, .95] }], ['Telankhedi temple, stairs', telSteps, { gain: [.86, .86, .85] }], ['Telankhedi temple, hall', telHall, { gain: [.92, .92, .92] }], ['Telankhedi temple, roofs and halls', telRear, { gain: [.94, .93, .92] }]]) { place('Futala Road, ' + n, f, o); await breathe(0); }
  for (const [n, f, o] of [['road and median', wclMid, { gain: [1, 1, 1] }], ['mural wall to the stone wall, north', wclAL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['mural wall to the stone wall, south', wclAR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['Gajanan Maharaj temple to the dairy, north', wclBL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['Gajanan Maharaj temple to the dairy, south', wclBR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['Western Coalfields headquarters, north', wclCL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['Western Coalfields headquarters, south', wclCR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }]]) { place('Road to Western Coalfields, ' + n, f, o); await breathe(0); }
  for (const [n, f, o] of [['road and lines', tvtMid, { gain: [1, 1, 1] }], ['headquarters garden to the bend, west', tvtAL, { gain: [1, .98, .95], shutter: 'shutter', gloss: 1 }], ['Gondwana Club and forest wall, east', tvtAR, { gain: [1.05, 1.02, .98], shutter: 'shutter', gloss: 1 }], ['houses at the bend, south', tvtBL, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['forest wall, north', tvtBR, { gain: [.88, .87, .85], shutter: 'shutter', gloss: 1 }], ['Gurunanak market to the square, south', tvtCL, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['quarters and bus stop to the square, north', tvtCR, { gain: [.88, .87, .85], shutter: 'shutter', gloss: 1 }]]) { place('Road to TV Tower Square, ' + n, f, o); await breathe(0); }
  for (const [n, f, o] of [['road and divider', katMid, { gain: [1, 1, 1] }], ['Friends Colony Square to the temple, north', katAL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['Friends Colony Square to the temple, south', katAR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['bank corner to the last bus stop, north', katBL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['bank corner to the last bus stop, south', katBR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }], ['Gittikhadan market and chowk, north', katCL, { gain: [.88, .87, .85], shutter: 'shutter' }], ['Gittikhadan market and chowk, south', katCR, { gain: [1.2, 1.12, 1], shutter: 'shutter' }]]) { place('Katol Road, ' + n, f, o); await breathe(0); }
}
const far = farPieces({ scene, detail }); await breathe(0);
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
function leafTex() { // a leafy twig about a metre across: many narrow leaves on thin stalks, darker inside
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.lineCap = 'round';
  const leaf = (px, py, a, l, v) => { x.save(); x.translate(px, py); x.rotate(a); const warm = R(); x.fillStyle = `rgb(${v * (.86 + warm * .16)},${v},${v * (.62 + (1 - warm) * .2)})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .4, -l * .24, l, 0); x.quadraticCurveTo(l * .4, l * .24, 0, 0); x.fill(); x.strokeStyle = `rgba(255,255,220,.16)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore(); };
  for (let k = 0; k < 15; k++) {
    const a = k * 2.4 + R(), n = 7 + Math.floor(R() * 5), len = 130 + R() * 100, bend = (R() - .5) * .9, back = k / 15; let px = 256 + (R() - .5) * 60, py = 256 + (R() - .5) * 60, d = a;
    for (let i = 0; i < n; i++) { const nx = px + Math.cos(d) * len / n, ny = py + Math.sin(d) * len / n; x.strokeStyle = '#5b5238'; x.lineWidth = 3 - i * .2; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; d += bend / n; const v = 105 + back * 105 + R() * 40; for (const sd of [-1, 1]) leaf(px, py, d + sd * (.65 + R() * .5), 34 + R() * 20, v * (.85 + R() * .15)); }
    leaf(px, py, d, 44, 225);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// where walking is possible: the first square, then a strip along the lake road and Seminary Hills Road
const EDGE = 385, STRIP = 42;
function onRoad(x, z) { let best = [1e9, x, z]; for (const w of meta.walk) for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], m = best[0]; if (a[0] - x >= m && b[0] - x >= m || x - a[0] >= m && x - b[0] >= m || a[1] - z >= m && b[1] - z >= m || z - a[1] >= m && z - b[1] >= m) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (d < best[0]) best = [d, px, pz]; } return best; }
const allowed = (x, z) => (Math.abs(x) <= EDGE && Math.abs(z) <= EDGE) || onRoad(x, z)[0] <= STRIP;
function keepIn(p) { // back to the nearest point where walking is possible
  if (allowed(p.x, p.z)) return; const [d, x, z] = onRoad(p.x, p.z), cx = Math.max(-EDGE, Math.min(EDGE, p.x)), cz = Math.max(-EDGE, Math.min(EDGE, p.z)), k = STRIP * .999 / d;
  if (Math.hypot(p.x - cx, p.z - cz) < d - STRIP) { p.x = cx; p.z = cz; } else { p.x = x + (p.x - x) * k; p.z = z + (p.z - z) * k; }
}
const leafMat = new THREE.MeshLambertMaterial({ map: leafTex(), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true }); leafMat.defines = { LEAF: 1 };
const sway = s => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
  float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z;transformed.xz+=vec2(sin(uT*1.1+ph+position.y),cos(uT*.9+ph+position.x))*.012*position.y;`); };
leafMat.onBeforeCompile = s => { sway(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 1\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.15,1.2,.55)*directLight.color*RECIPROCAL_PI*.42*pow(saturate(dot(-geometryViewDir,directLight.direction)*.5+.5),3.);\n#endif'); };
const barkMat = surface('bark');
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
  const g = build(P, N, null, null, I), K = new Float32Array(P.length / 3 * 4); for (let i = 0; i < K.length; i += 4) { K[i] = .53; K[i + 1] = .47; K[i + 2] = .40; K[i + 3] = Math.max(0, Math.min(1, P[i / 4 * 3 + 1] / 12.75)); } g.setAttribute('color', new THREE.BufferAttribute(K, 4)); return g;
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
  // a trunk that leans a little, three to five limbs, each dividing twice; the leaves sit round the ends
  const lean = V3((R() - .5) * h * .07, 0, (R() - .5) * h * .07), fk = V3(lean.x, fork, lean.z), r0 = h * .034 * thin, limbs = clumps < 16 ? 3 : 4 + (clumps > 27 ? 1 : 0), per = Math.max(1, Math.round(clumps / limbs / 2)), big = [];
  const trunk = { p: [V3(0, -.35, 0), V3(0, h * .03, 0), V3(lean.x * .2 + r0 * .5, fork * .5, lean.z * .3), fk], r: [r0 * 1.45, r0 * 1.05, r0 * .84, r0 * .74] }; br.push(trunk); big.push(trunk);
  const curve = (a, b, r1, r2, lift, keep) => { const m = a.clone().lerp(b, .5); m.y += lift; m.x += (R() - .5) * h * .035; m.z += (R() - .5) * h * .035; const q = { p: [a, a.clone().lerp(m, .5).add(V3((R() - .5) * .12, lift * .22, (R() - .5) * .12)), m, b], r: [r1, r1 * .82, (r1 + r2) / 2, r2] }; br.push(q); if (keep) big.push(q); return m; };
  for (let l = 0; l < limbs; l++) {
    const a = l * 6.2832 / limbs + (R() - .5) * .8, up = l === limbs - 1 && limbs > 3, d = spread * (up ? .12 : .40 + R() * .14), e = V3(fk.x + Math.cos(a) * d, h * (up ? .72 : .55 + R() * .1), fk.z + Math.sin(a) * d), m = curve(fk.clone().add(V3(0, -.12 - l * .1, 0)), e, r0 * (.56 - l * .03), r0 * .30, -h * .025, true);
    for (let j = 0; j < 2; j++) {
      const b = a + (j ? 1 : -1) * (.35 + R() * .35), d2 = spread * (up ? .3 : .66 + R() * .16), e2 = V3(fk.x + Math.cos(b) * d2, h * ((up ? .90 : .68) + R() * .12), fk.z + Math.sin(b) * d2); curve(j ? e : m, e2, r0 * .27, r0 * .13, -h * .01, false);
      for (let k = 0; k < per; k++) { const w = b + (k - (per - 1) / 2) * .75 + (R() - .5) * .3, d3 = Math.min(spread, d2 + spread * (.10 + R() * .22)), y = h * .97 - h * .34 * (d3 / spread) ** 2 + (R() - .6) * h * .1, p = V3(fk.x + Math.cos(w) * d3 * (up ? .5 : 1), y, fk.z + Math.sin(w) * d3 * (up ? .5 : 1)); curve(e2, p, r0 * .12, r0 * .04, 0, false); C.push({ p, r: spread * (.24 + R() * .14) }); }
      C.push({ p: e2.clone().add(V3(0, h * .05, 0)), r: spread * .27 });
    }
  }
  C.push({ p: V3(fk.x, h * .86, fk.z), r: spread * .38 });
  return { leaves: [mk(Math.round(1350 * thin * thin), .5), mk(Math.round(190 * thin * thin), 1.1)], wood: tubes(br, 7), wood2: tubes(big, 4), h: h * 1.12, w: spread * 1.35 };
}
show(3, .02, `${num(meta.trees.length)} trees`); await breathe(0);
const kinds = [treeKind(9.5, 4.3, 26, [.40, .47, .20]), treeKind(8.2, 3.6, 22, [.50, .55, .24]), treeKind(11, 4.6, 30, [.36, .43, .19]), treeKind(7, 3.1, 19, [.56, .57, .29]), treeKind(12.5, 4, 28, [.44, .49, .22]), treeKind(9.5, 0, 0, [.42, .46, .19], true), treeKind(13, 2.6, 15, [.55, .56, .28], false, .55), treeKind(10.5, 2.2, 12, [.60, .56, .31], false, .55), treeKind(9.5, 1.15, 18, [.35, .43, .19], false, 1, true)]; // the last two: thin trees of the wood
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
const offRoad = new Map(), treeOff = t => { let d = offRoad.get(t); if (d === undefined) offRoad.set(t, d = onRoad(t[0], t[1])[0]); return d; };
const palmMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); palmMat.onBeforeCompile = leafMat.onBeforeCompile; palmMat.defines = { LEAF: 1 };

// ------------------------------------------------------------- instances shown by distance
let fly = false, heli = null; const aloft = () => fly || !!heli?.on(), sets = [], lean = makeLean({ camera, sun }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V3(0, 1, 0);
function instances(list, parts) { // parts: {geo, mat, from, to, shadow}
  const m = list.map(([x, y, z, r, s, lean, , nose = 0]) => M.compose(V3(x, y, z), lean || nose ? Q.setFromEuler(new THREE.Euler(lean, r, nose, 'YZX')) : Q.setFromAxisAngle(UP, r), V3(s, s, s)).clone());
  for (const p of parts) {
    const i = new THREE.InstancedMesh(p.geo, p.mat, list.length); i.castShadow = !!p.shadow; i.receiveShadow = p.receive !== false; i.frustumCulled = false; i.count = 0; scene.add(i); const s = { i, m, list, a: p.from || 0, b: p.to, wide: p.wide, quick: p.quick }; sets.push(s); lean.add(s, p.mat === onlyShadow);
    if (list[0]?.[6]) i.setColorAt(0, list[0][6]);
  }
  return sets.at(-1);
}
const away = b => Math.hypot(Math.max(b.min.x - me.x, 0, me.x - b.max.x), Math.max(b.min.z - me.z, 0, me.z - b.max.z), Math.max(0, me.y - b.max.y));
function trim() { // less detail far away; called when the viewer has moved a few metres
  for (const q of squares.values()) { q.near = away(q.b) < WHOLE; for (const m of q.far) m.visible = !q.near; }
  for (const q of far) { q.near = away(q.b) <= FAR[2]; const r = away(q.b) > 900 ? 1 : 0; for (const m of q.far) { m.visible = !q.near && m.userData.n[r] > 0; m.geometry.setDrawRange(0, m.userData.n[r]); } }
  for (const d of detail) { const near = d.group ? d.group.near : !d.sq || squares.get(d.sq).near; d.m.visible = near; if (!near) continue;
    const r = away(d.b), k = r > FAR[2] ? 3 : r > FAR[1] ? 2 : r > FAR[0] ? 1 : 0; if (k !== d.now) { d.now = k; d.g.setDrawRange(0, d.n[k]); } if (!d.n[k]) d.m.visible = false; } // nothing left to see at this distance
  ahead.plan();
}
// what is drawn now, and what will be within a hundred metres or so: sent to the graphics chip before it comes into view
const ahead = sendAhead({ list: () => { const l = []; for (const d of detail) { const r = away(d.b); if (d.m.visible || r < WHOLE + 180) l.push({ m: d.m, r }); } for (const q of [...squares.values(), ...far]) for (const m of q.far) if (m.visible) l.push({ m, r: away(q.b) }); for (const m of boards) l.push({ m, r: away(m.geometry.boundingBox) }); return l; } }), boards = scene.children.filter(m => m.isMesh && m.name.endsWith(' signs') && m.geometry.boundingBox);
for (const m of [...detail.map(d => d.m), ...boards, ...[...squares.values(), ...far].flatMap(q => q.far)]) ahead.watch(m);
const hidden = makeHidden({ renderer, scene, camera }); // what stands behind houses is not drawn
for (const d of detail) hidden.add(d.m, d.b, d.place || d.sq); for (const [k, q] of squares) for (const m of q.far) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); hidden.add(m, m.geometry.boundingBox, k); } for (const q of far) for (const m of q.far) hidden.add(m, m.geometry.boundingBox, 'far'); for (const m of boards) hidden.add(m, m.geometry.boundingBox, 'signs');
function refresh(x, z, quick = false) { // quick: only the vehicles, whose finest detail reaches a few metres
  const fly = aloft(), up = fly ? (me.y - H(x, z)) ** 2 : 0; // height counts as distance too
  for (const s of sets) { if (quick && !s.quick) continue; let n = 0; if (s.lean) { s.pick.length = 0; s.late = true; } const air = d => fly && d === 130 ? 230 : d, a = air(s.a) ** 2, b = (air(s.b) * (fly && s.wide ? 2.5 : 1)) ** 2; // detailed trees reach farther from the air
    s.list.forEach((l, k) => { const d = (l[0] - x) ** 2 + (l[2] - z) ** 2 + up; if (d >= a && d < b) { if (s.lean) s.pick.push(k); else { if (l[6]) s.i.setColorAt(n, l[6]); s.i.setMatrixAt(n++, s.m[k]); } } }); if (s.lean) continue; s.i.count = n; s.i.visible = n > 0; if (n) for (const a of [s.i.instanceMatrix, s.i.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } } // only the places in use are sent
}
// undergrowth: low leafy clumps, thinner with distance
function bush(h, w, tint) {
  const mk = (n, size) => { const P = [], N = [], U = [], K = [], I = [];
    for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()), y = h * (.12 + .88 * R()) * (1 - .45 * r * r), q = V3(Math.cos(a) * r * w, y, Math.sin(a) * r * w), f = V3(Math.cos(a) + (R() - .5), .5 * R(), Math.sin(a) + (R() - .5)).normalize(), t = f.clone().cross(V3(R() - .5, R() - .5, R() - .5)).normalize(), b = f.clone().cross(t), S = size * (.7 + R() * .6), o = P.length / 3, sh = .42 + .58 * Math.min(1, y / h) * (.75 + .25 * r), m = q.clone().sub(V3(0, h * .1, 0)).normalize();
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(q.x + (t.x * u + b.x * v) * S, Math.max(-.1, q.y + (t.y * u + b.y * v) * S), q.z + (t.z * u + b.z * v) * S); N.push(m.x, m.y, m.z); U.push((u + 1) / 2, (v + 1) / 2); K.push(tint[0] * sh, tint[1] * sh, tint[2] * sh); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return build(P, N, U, K, I); };
  return [mk(46, .42), mk(12, .8), mk(6, 1.05)];
}
[bush(2, 1.25, [.42, .48, .22]), bush(2.7, 1.1, [.48, .52, .25]), bush(1.5, 1.4, [.54, .53, .28])].forEach((b, n) => {
  const list = (meta.shrubs || []).filter(t => t[2] === n).map(t => [t[0], H(t[0], t[1]), t[1], t[4], t[3]]); instances(list, [{ geo: b[0], mat: leafMat, to: 34, shadow: true }, { geo: b[1], mat: leafMat, from: 34, to: 95 }, { geo: b[2], mat: leafMat, from: 95, to: 210 }]);
});
for (const [n, k] of kinds.entries()) { show(3, .1 + .4 * n / kinds.length); await breathe();
  const list = meta.trees.filter(t => t[2] === n).map(t => [t[0], H(t[0], t[1]), t[1], t[4], t[3]]), lm = k.solid ? palmMat : leafMat, [ig, im] = impostor(k);
  instances(list, [{ geo: k.leaves[0], mat: lm, to: 48, shadow: true }, { geo: k.wood, mat: barkMat, to: 48, shadow: true }, { geo: k.leaves[1], mat: lm, from: 48, to: 130, shadow: true }, { geo: k.wood2 || k.wood, mat: barkMat, from: 48, to: 130 }, { geo: ig, mat: im, from: 130, to: 1900, receive: false }]);
}
{ // red and white bands painted on roadside trunks near Bal Udyan
  const g = new THREE.CylinderGeometry(.92, 1.06, 1.3, 9, 2, true).translate(0, .65, 0).toNonIndexed(), y = g.attributes.position, K = []; for (let i = 0; i < y.count; i += 3) { const up = (y.getY(i) + y.getY(i + 1) + y.getY(i + 2)) / 3 > .65; for (let j = 0; j < 3; j++) K.push(...(up ? [.5, .1, .07] : [.75, .73, .68])); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const l = meta.trees.filter(t => ((t[0] > 1150 && t[0] < 1240) || (t[0] > 1870 && t[1] > -1812 - (2010 - t[0]) * .55)) && t[2] !== 5 && treeOff(t) < 13).map(t => ({ t, r: GIRTH[t[2]] * t[3] })), i = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), l.length); i.receiveShadow = true; i.frustumCulled = false;
  l.forEach(({ t, r }, k) => i.setMatrixAt(k, new THREE.Matrix4().makeScale(r, 1, r).setPosition(t[0], H(t[0], t[1]), t[1]))); scene.add(i);
}
const paint = surface('none', { roughness: .38 }), RANGE = { 'Shop signs': 110, 'Water tanks': 380, Vehicles: 230, 'Street furniture': 330 };
// is the point inside this outline? Long outlines (the road network has over 100,000 corners) are sorted into 4 m strips once, so that only the edges at the same height are looked at
const strips = new WeakMap();
function sorted(r) { const m = new Map(); for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] !== r[j][1]) for (let k = Math.floor(Math.min(r[i][1], r[j][1]) / 4), e = Math.floor(Math.max(r[i][1], r[j][1]) / 4); k <= e; k++) (m.get(k) || m.set(k, []).get(k)).push(r[i], r[j]); strips.set(r, m); return m; }
function inside(r, x, z) {
  let c = false; if (r.length < 40) { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
  const e = (strips.get(r) || sorted(r)).get(Math.floor(z / 4)); if (e) for (let i = 0; i < e.length; i += 2) { const a = e[i], b = e[i + 1]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c;
}
const high = new Map(), cell = v => Math.floor(v / 24); // raised dividers, by squares of 24 m; filled from people.json
const divider = (x, z) => { for (const [ax, az, bx, bz, w, h] of high.get(cell(x) + ',' + cell(z)) || []) { const u = bx - ax, v = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))); if (Math.hypot(x - ax - u * t, z - az - v * t) < w) return h; } return 0; };
const level = (x, z) => { let y = H(x, z) + Math.max(step0(x, z), divider(x, z)); for (const r of RAMPS) if (Math.abs(x - r.o[0]) < 30 && Math.abs(z - r.o[1]) < 30 && inside(r.p, x, z)) y = Math.max(y, r.y0 + (r.y1 - r.y0) * ((x - r.o[0]) * r.v[0] + (z - r.o[1]) * r.v[1])); return y; }, step0 = (x, z) => meta.prom.some(p => inside(p, x, z)) ? .17 : meta.plaza.some(p => inside(p, x, z)) ? .12 : meta.paths.some(p => inside(p[0], x, z) && !p.slice(1).some(h => inside(h, x, z))) ? .15 : .03;
/** How a vehicle stands on sloping ground: height, nose up or down, and for wide ones the tilt to the side. The same as while driving (drive.js) */
const standing = (k, x, z, h) => { const c = Math.cos(h), e = -Math.sin(h), r = k.base / 2, W = k.size[1], a = level(x + c * r, z + e * r), b = level(x - c * r, z - e * r); return [(a + b) / 2, Math.atan2(a - b, k.base), k.bike ? 0 : Math.atan2(H(x + e * W, z - c * W) - H(x - e * W, z + c * W), 2 * W)]; };
const models = await loadVehicles(f => loadFile(`vehicles/${f}`), breathe), real = new Map(models.map(m => [m, []]));
const parked = new Map(), spotOf = (x, z) => `${x.toFixed(2)},${z.toFixed(2)}`; // which picture belongs to which parked vehicle
const kept = (gone => (x, z) => !gone.has(spotOf(x, z)))(new Set((location.search === '?all' ? [] : inTheWay).map(p => spotOf(...p)))); meta.cars = meta.cars.filter(c => kept(c[0], c[1])); // vehicles parked in the middle of a lane, where the traffic drives now
built = 0; for (const p of meta.props) { if (p.group === 'Vehicles') p.inst = p.inst.filter(q => kept(q[0], q[2]));
  show(3, .5 + .4 * ++built / meta.props.length); await breathe();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f32(p.p).slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f32(p.n).slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(u8(p.c), 4, true));
  if (p.text) g.rotateX(Math.PI / 2);
  if (p.group === 'Water tanks') { // from 60 m on a plain drum of the same size and colour is enough
    g.computeBoundingBox(); const b = g.boundingBox, c = g.attributes.color, m = [0, 0, 0]; for (let i = 0; i < c.count; i++) { m[0] += c.getX(i); m[1] += c.getY(i); m[2] += c.getZ(i); }
    const w = (b.max.x - b.min.x) / 2, h = b.max.y - b.min.y, d = new THREE.CylinderGeometry(w * .8, w * .96, h, 8, 1).translate((b.max.x + b.min.x) / 2, b.min.y + h / 2, (b.max.z + b.min.z) / 2); d.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(d.attributes.position.count * 4).map((_, i) => i % 4 === 3 ? 1 : m[i % 4] / c.count), 4));
    instances(p.inst, [{ geo: g, mat: paint, to: 60, shadow: true }, { geo: d, mat: paint, from: 60, to: RANGE[p.group], shadow: true, wide: true }]); continue;
  }
  if (p.group === 'Vehicles' && /^(car[^CD]?|scooter|auto|van[A-Z]?|pickup[A-Z]?|truck|bus)$/.test(p.name)) { // the real models take the places of the plain ones
    for (const [x, , z, h] of p.inst) { const c = choose(p.name, x, z), l = real.get(c.m), [y, nose, roll] = standing(c.m.k, x, z, h); c.nose = nose; c.roll = roll; parked.set(spotOf(x, z), { real: c, list: l, n: l.length, y, h }); l.push([x, y, z, h, 1, c.lean + roll, c.colour, nose, roll]); } continue;
  }
  const set = instances(p.inst, [{ geo: g, mat: paint, to: RANGE[p.group], shadow: !p.text, wide: true }]);
  if (p.group === 'Vehicles') p.inst.forEach((q, n) => parked.set(spotOf(q[0], q[2]), { set, n, y: q[1], h: q[3] }));
}
for (const [m, list] of real) if (list.length) instances(list, [{ geo: m.geo.whole, mat: m.dress(m.geo.whole), to: m.k.near || 12, quick: true }, { geo: m.geo.lod1, mat: onlyShadow, to: m.k.near || 12, shadow: true, receive: false, quick: true }, { geo: m.geo.lod1, mat: m.dress(m.geo.lod1), from: m.k.near || 12, to: 45, shadow: true, quick: true }, { geo: m.geo.lod2, mat: m.skin, from: 45, to: RANGE.Vehicles, shadow: true, wide: true, quick: true }]);
for (const [m, list] of real) if (list.length) { const u = underneath(m), size = new THREE.Matrix4().makeScale(...u.s).setPosition(u.x, .012, 0), s = instances(list.map(l => l), [{ geo: u.g, mat: u.mat, to: 70, receive: false, quick: true }]); s.list = list; s.under = size; s.m = list.map(l => M.compose(V3(l[0], l[1], l[2]), Q.setFromEuler(new THREE.Euler(l[8], l[3], l[7], 'YZX')), V3(1, 1, 1)).clone().multiply(size)); s.i.renderOrder = 1; }
const box = r => r.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
const hard = [...meta.roads, ...meta.paths, ...meta.prom.map(p => [p]), ...meta.plaza.map(p => [p]), [meta.shore], ...meta.solids.map(p => [p])].map(p => ({ p, b: box(p[0]) }));
const hardAt = new Map(), HC = 40; for (const h of hard) for (let i = Math.floor(h.b[0] / HC); i <= Math.floor(h.b[2] / HC); i++) for (let j = Math.floor(h.b[1] / HC); j <= Math.floor(h.b[3] / HC); j++) { const k = i * 5000 + j; (hardAt.get(k) || hardAt.set(k, []).get(k)).push(h); } // what lies in each 40 m square
function paved(x, z) { return (hardAt.get(Math.floor(x / HC) * 5000 + Math.floor(z / HC)) || []).some(({ p, b }) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && inside(p[0], x, z) && !p.slice(1).some(h => inside(h, x, z))); }
{ // grass tufts under nearby trees
  const P = [], N = [], K = [], I = [];
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * .5, x = Math.cos(a) * d, z = Math.sin(a) * d, b = R() * 6.28, h = .1 + R() * .28, dx = Math.cos(b), dz = Math.sin(b), o = P.length / 3; P.push(x - dz * .014, 0, z + dx * .014, x + dz * .014, 0, z - dx * .014, x + dx * h * .5, h, z + dz * h * .5); for (let j = 0; j < 3; j++) { N.push(0, 1, 0); const v = j === 2 ? 1 : .55; K.push(.50 * v, .46 * v, .23 * v); } I.push(o, o + 1, o + 2); }
  built = 0; const list = []; for (const t of meta.trees) { if (!(++built % 100)) { show(3, .9 + .1 * built / meta.trees.length); await breathe(); } if ((Math.abs(t[0]) < 420 && Math.abs(t[1]) < 420) || (t[0] < 1050 && treeOff(t) < 26)) for (let i = 0; i < 12; i++) { const x = t[0] + (R() + R() - 1) * 6, z = t[1] + (R() + R() - 1) * 6; const turn = R() * 6.28, big = .6 + R() * .9; if (!paved(x, z) && !(x > 288 && x < 366 && z < -2024 && z > -2039 && meta.trees.length)) list.push([x, H(x, z), z, turn, big]); } } // none on the concrete of the photographed lane
  instances(list, [{ geo: build(P, N, null, K, I), mat: Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { defines: { LEAF: 1 } }), to: 42 }]);
}

// ------------------------------------------------------------- what you can and cannot walk through
const CELL = 8, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 5000 + Math.floor(z / CELL);
let log = null; // while set, notes where shapes are stored, so that a vehicle's own shape can be taken out again
const store = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 5000 + j; (grid.get(k) || grid.set(k, []).get(k)).push(o); if (log) log.push([k, o]); } };
const RAD = .34, pad = RAD + .1;
const seg = (a, b, tall) => store({ a, b, tall }, Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad);
const ring = (p, tall) => p.forEach((q, i) => { const n = p[(i + 1) % p.length]; if (q[0] !== n[0] || q[1] !== n[1]) seg(q, n, tall); });
const disc = (x, z, r) => store({ x, z, r }, x - r - pad, z - r - pad, x + r + pad, z + r + pad);
const slab = (x, z, h, l, w) => { const c = Math.cos(h), s = -Math.sin(h); ring([[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c])); };
meta.solids.forEach(p => ring(p, true)); ring(meta.shore);
meta.posts.forEach(p => disc(p[0], p[1], .16)); meta.trees.forEach(t => { if ((Math.abs(t[0]) < 460 && Math.abs(t[1]) < 460) || treeOff(t) < 60) disc(t[0], t[1], .3 * t[3]); });
const vehicleShape = (x, z, h, k, size) => { log = []; if (size) slab(x, z, h, size[0] - .06, size[1] - (size[1] < .5 ? .1 : 0)); else if (k === 'scooter') slab(x, z, h, .8, .2); else slab(x, z, h, k === 'auto' ? 1.2 : k === 'truck' ? 2.7 : k === 'bus' ? 3.6 : 1.95, k === 'auto' ? .66 : k === 'truck' ? 1 : k === 'bus' ? 1.05 : .84); const l = log; log = null; return l; }, belongs = (l, o) => { for (const [, q] of l) q.car = o; return l; }; // each side knows whose it is, so that it can be pushed
const vehicles = []; meta.cars.forEach(([x, z, h, kind]) => { const p = parked.get(spotOf(x, z)), k = p?.real?.m.k || kindOf(kind), cells = vehicleShape(x, z, h, kind, p?.real && k.size); if (k && p) { const o = { x, z, h: p.h, kind, k, cells, set: p.set, n: p.n, y: p.y, real: p.real, list: p.list }; belongs(cells, o); vehicles.push(o); } });
meta.stalls.forEach(([x, z, h]) => slab(x, z, h, .62, 1.05)); meta.benches.forEach(([x, z, h]) => slab(x, z, h, .22, .85));
const nearest = (o, x, z) => { if (o.r !== undefined) return [o.x, o.z, o.r]; const dx = o.b[0] - o.a[0], dz = o.b[1] - o.a[1], t = Math.max(0, Math.min(1, ((x - o.a[0]) * dx + (z - o.a[1]) * dz) / (dx * dx + dz * dz))); return [o.a[0] + dx * t, o.a[1] + dz * t, 0]; };
function push(p) {
  for (let n = 0; n < 3; n++) { let hit = false;
    for (const o of grid.get(key(p.x, p.z)) || []) { const [x, z, r] = nearest(o, p.x, p.z), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + RAD; if (d < m && d > 1e-6) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); hit = true; } }
    if (!hit) break; }
}
const side = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
const crossed = (x0, z0, x1, z1) => [key(x0, z0), key(x1, z1)].some(k => (grid.get(k) || []).some(o => o.a && side(o.a, o.b, x0, z0) * side(o.a, o.b, x1, z1) < 0 && side([x0, z0], [x1, z1], ...o.a) * side([x0, z0], [x1, z1], ...o.b) < 0)); // did this step go through a wall
const walled = (x0, z0, x1, z1) => [key(x0, z0), key(x1, z1)].some(k => (grid.get(k) || []).some(o => o.a && o.tall && side(o.a, o.b, x0, z0) * side(o.a, o.b, x1, z1) < 0 && side([x0, z0], [x1, z1], ...o.a) * side([x0, z0], [x1, z1], ...o.b) < 0)); // the same for what is too high to be thrown over
const gap = (x, z) => Math.min(9, ...(grid.get(key(x, z)) || []).map(o => { const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) - q[2]; })); // room around a point; stops you being squeezed through a wall in a narrow gap

// ------------------------------------------------------------- the person you control
const actors = makeActors({ scene, camera, cast: await loadCast(loadFile, breathe) }), { body, wear, show: showMe } = makeBody({ scene, camera, actors }); let shirt = '#2f5d8a', going = 0;
const PLACES = [[29, -36, -.12], [-1.5, 117, -.24], [69, 133, 2.92], [19.5, -8, 1.2], [-60, 92, -.45], [73, -544, 1.48], [-352, -1147, 1.8], [103, -1477, -.2], [1993, -1797, -.75], [499, -1688, .19], [208.3, -2291.8, 0], [1276.5, -2524.9, 1.32], [-1284.5, -3601.5, 1.16], [80, -2993, 2.65], [88.5, -425.5, .87], [360, -2058, .42], [372, -1873, .86], [245, -2298.4, 1.45], [470, -1677.6, 1.52], [478, -1518.5, 1.68], [-127, -1413, 2.6], [-57, -587, -2.6], [444.3, -749, 0], [232, -729, 1.45], [1101.9, -1032, -1], [1473.8, -1201.3, 0], [1090, -1639, 2.1], [936, -1711.5, .85], [438.6, -2819.8, -2], [988.7, -2613.3, -1.83]]; // x, z, yaw
const keys = {}, me = V3(29, .17, -36); let yaw = -.12, pitch = -.04, third = remembered(), speed = 0, phase = 0, face = yaw, playing = false, camD = 3.4;
const go = n => { tumble.stop(); if (heli.on()) { heli.jump(PLACES[n][0], PLACES[n][1]); shownX = 1e9; dirty = true; return; } drive.exit(true); me.set(PLACES[n][0], 0, PLACES[n][1]); push(me); me.y = level(me.x, me.z); yaw = face = PLACES[n][2]; pitch = -.04; dirty = true; if (fly) { me.y += 30; pitch = -.32; lift = 0; vel.set(0, 0, 0); } };

// ------------------------------------------------------------- flying
const vel = V3(), want = V3(), AIR = 16, AIR_FAST = 55, TOP = 350, SIDE = 700, WEST = 1560, NORTH = 3880, EAST = 2380; let lift = 0;
const free = (x, z) => { if (!allowed(x, z) || inside(meta.shore, x, z) || meta.solids.some(p => inside(p, x, z))) return false; const p = { x, z }; push(p); return Math.hypot(p.x - x, p.z - z) < .01; };
function land() { // nearest open ground below: never on a roof, in a wall or in the lake
  const p0 = { x: me.x, z: me.z }; keepIn(p0); const x0 = p0.x, z0 = p0.z;
  for (let r = 0; r < 800; r += r < 30 ? .7 : 3) { const n = r ? Math.min(90, Math.ceil(r * 5)) : 1; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (free(x, z)) { me.x = x; me.z = z; return true; } } }
  return false;
}
function setFly(b) {
  if (b && !may('fly')) { say(REFUSED); return; } if (b && races.racing()) { say('No flying during a race'); return; }
  if (heli.on()) { say('Get out of the helicopter first: land, then E'); return; }
  tumble.stop(); if (b) drive.exit(true); if (b === fly || (!b && !land())) return; fly = b; speed = 0; vel.set(0, 0, 0); shownX = 1e9;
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
let lookedAt = 0; // when the mouse last moved
let team = null, races = null, watch = null; // the others, when playing together; the race; looking over somebody's shoulder
const fx = makeEffects({ scene, camera, level, sunset: () => sunset });
const tumble = makeTumble({ me, body, camera, level, push, crossed, keepIn, gap, free, say: t => say(t), shove: (p, every) => drive.shove(p, every), walled, yaw: a => a === undefined ? yaw : yaw = a, pitch: a => a === undefined ? pitch : pitch = a, wall: (x, z) => (grid.get(key(x, z)) || []).some(o => { if (!o.tall) return false; const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) < .3; }), up: f => { face = f; speed = 0; vel.set(0, 0, 0); camD = 3.4; } });
const clearOff = l => l.forEach(([k, o]) => { const c = grid.get(k), i = c.indexOf(o); if (i >= 0) c.splice(i, 1); }); let flow = null;
const drive = makeDrive({ flow: () => flow, self: () => team?.self(), say: t => say(t), scene, camera, me, body, keys, vehicles, H, level, keepIn, allowed, crossed, nearest, land, free, playing: () => playing, third: () => third, idle: () => (performance.now() - lookedAt) / 1000,
  yaw: a => a === undefined ? yaw : yaw = a, pitch: a => a === undefined ? pitch : pitch = a,
  around: (x, z, r, f) => { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const o of grid.get(i * 5000 + j) || []) f(o); },
  wall: (x, z) => (grid.get(key(x, z)) || []).some(o => { if (!o.tall) return false; const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) < .3; }),
  take: o => { if (o.real) { const m = drivable(o.real.m, o.real.colour); m.position.set(o.x, o.y, o.z); m.rotation.set(o.real.lean + o.real.roll, o.h, o.real.nose, 'YZX'); o.list[o.n] = [1e9, 0, 1e9, 0, 1]; shownX = 1e9; return m; }
    const m = new THREE.Mesh(o.set.i.geometry, paint); m.castShadow = m.receiveShadow = true; m.position.set(o.x, o.y, o.z); m.rotation.y = o.h; o.set.list[o.n] = [1e9, 0, 1e9, 0, 1]; shownX = 1e9; return m; }, // from the parked pictures into a thing of its own
  stow: (o, [x, y, z, h, nose, tilt]) => { if (o.flow) return flow.rests(o, [x, y, z, h, nose, tilt]); const l = o.real ? o.list : o.set.list, E = new THREE.Euler(tilt, h, nose, 'YZX'); if (!o.real && Math.abs(tilt) > .3) return false; // back among the parked pictures, where it stands now
      o.y = y; o.lies = tilt; if (o.real) { o.real = { ...o.real, lean: 0, roll: tilt, nose }; } l[o.n] = [x, y, z, h, 1, tilt, o.real?.colour, nose, tilt]; const m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(E), V3(1, 1, 1)); for (const s of sets) if (s.list === l) s.m[o.n] = s.under ? m.clone().multiply(s.under) : m; shownX = 1e9; return true; },
  paved, fx, thrown: t => tumble.start(t),
  block: o => belongs(vehicleShape(o.x, o.z, o.h, o.kind, o.down ? [o.k.size[0], .46] : o.real && o.k.size), o), unblock: l => clearOff(l),
  changed: o => { $('speed').hidden = !o; speed = 0; vel.set(0, 0, 0); if (o && drive.seat()) { const who = o.who?.[0]; say(`${who ? `${who} is driving` : 'Nobody is driving'}. C to change seats, E to get ${o.k.bike ? 'off' : 'out'}`); } else if (o) say(o.k.bike ? 'W go, S brake, A D steer, Space back brake, H horn, E get off' : 'W go, S brake and reverse, A D steer, Space handbrake, H horn, E get out'); else { yaw = face = Math.atan2(Math.sin(yaw), Math.cos(yaw)); noteUntil = 1; } } });
{ const o = vehicles.find(o => o.set), m = o && new THREE.Mesh(o.set.i.geometry, paint); if (o) m.visible = false, m.castShadow = m.receiveShadow = true, scene.add(m); } // so that the first ride starts without a pause
let quickX = 1e9, quickZ = 1e9;
heli = makeHeli({ may: () => may('heli'), toGround: () => { if (!land()) go(0); me.y = level(me.x, me.z); }, scene, camera, me, body, keys, H, level, free, inside, seg, ring, disc, detail, trees: meta.trees, shore: meta.shore, bounds: [-WEST, EAST, -NORTH, SIDE, TOP], playing: () => playing, third: () => third, idle: () => (performance.now() - lookedAt) / 1000, say: t => say(t),
  yaw: a => a === undefined ? yaw : yaw = a, pitch: a => a === undefined ? pitch : pitch = a, block: (x, z, h, l, w) => { log = []; slab(x, z, h, l, w); const c = log; log = null; return c; }, unblock: l => clearOff(l),
  changed: () => { speed = 0; vel.set(0, 0, 0); shownX = 1e9; face = yaw; } });
makeGnat({ scene, level, ring });
const pov = makeView({ scene, camera, me, body, drive, keys, crossed, third: () => third, yaw: () => yaw, pitch: () => pitch });
const viewWord = () => { $('view').textContent = third ? 'View: third person' : 'View: first person'; }; viewWord();
function swapView() { third = !third; pov.remember(); viewWord(); say((third ? 'Third person' : 'First person') + (fly ? ', once you have landed' : '') + ', V to change'); }
let reach = 65;
function follow() { // things that move with the viewer: detail nearby, shadows, sky
  const fly = aloft();
  if (Math.hypot(me.x - shownX, me.z - shownZ, fly ? me.y - shownY : 0) > 7) { shownX = me.x; shownZ = me.z; shownY = me.y; refresh(me.x, me.z); trim(); quickX = me.x; quickZ = me.z; } else if (Math.hypot(me.x - quickX, me.z - quickZ) > 2) { quickX = me.x; quickZ = me.z; refresh(me.x, me.z, true); }
  const g0 = H(me.x, me.z), h = fly ? me.y - g0 : 0, r = h < 12 ? 65 : h < 45 ? 130 : 260, sc = sun.shadow.camera; // wider, softer shadows higher up
  if (r !== reach) { reach = r; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.far = 420 + (r - 65) * 2.5; sc.updateProjectionMatrix(); sun.shadow.normalBias = .05 * r / 65; }
  const near = h < 12 ? .08 : heli.on() && !third ? .2 : h < 45 ? .4 : 1.2; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  const q = r / 1024, ahead = r / 2, cx = Math.round((me.x - Math.sin(yaw) * ahead) / q / 16) * q * 16, cz = Math.round((me.z - Math.cos(yaw) * ahead) / q / 16) * q * 16; sun.target.position.set(cx, Math.round(g0), cz); sun.position.copy(sunDir).multiplyScalar(135 + r).add(sun.target.position); sky.position.copy(camera.position);
  if (Math.hypot(me.x - farX, me.z - farZ) > 45 || Math.abs(me.y - farY) > 60) { farX = me.x; farZ = me.z; farY = me.y; sunFar.target.position.set(farX, Math.round(g0), farZ); sunFar.position.copy(sunDir).multiplyScalar(700).add(sunFar.target.position); sunFar.shadow.needsUpdate = true; }
  else if (Math.hypot(me.x - skyX, me.z - skyZ) > 14) { skyX = me.x; skyZ = me.z; above.target.position.set(skyX, g0, skyZ); above.position.set(skyX, g0 + 200, skyZ + .02); above.shadow.needsUpdate = true; }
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
  if (x < -WEST || x > EAST || z < -NORTH || z > SIDE) return false; tumble.stop(); if (heli.on()) { shownX = 1e9; dirty = true; return heli.jump(x, z); } drive.exit(true); const from = [me.x, me.y, me.z], up = me.y - H(me.x, me.z); me.x = x; me.z = z; vel.set(0, 0, 0); lift = 0; speed = 0;
  if (fly) me.y = H(x, z) + Math.max(30, up); else { if (!roomy(x, z) && !land()) { me.set(...from); return false; } me.y = level(me.x, me.z); yaw = face = openView(); pitch = -.04; }
  shownX = 1e9; dirty = true; return Math.hypot(me.x - x, me.z - z);
}
const map = makeMap({ signals: { list: () => flow.signals(), change: (x, z, near) => flow.change(x, z, near), set: l => flow.signals(l), streets: () => flow.net.roads }, people: () => team?.people() || [], meta, edge: EDGE, places: PLACES, here: () => ({ x: me.x, z: me.z, yaw }), jump: (x, z) => x === null ? go(z) : jumpTo(x, z), closed: far => { begin(); if (far > 12) say(`You can't walk there, so this is the nearest street (${Math.round(far)} m away).${may('fly') ? ' Press F to fly.' : ''}`); } });
function openMap() { if (!ready || !player.open) return; if (races.racing()) { say('No map during a race. Find your own way'); return; } watch.stop(); team.start(); for (const k in keys) keys[k] = false; playing = false; map.show(); $('start').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); }
const sound = makeSound({ traffic: () => [...drive.held()].filter(o => o !== drive.current() && o.who?.[0]).concat(flow.near()), me, H, camera, keys, trees: meta.trees, shore: meta.shore, paved, load: f => loadFile('sounds/' + f), playing: () => playing, third: () => third, flying: aloft, airspeed: () => heli.on() ? heli.speed() / 3.6 : vel.length(), heli: () => heli, sunset: () => sunset, phase: () => phase, speed: () => speed, current: () => drive.current(), drive: () => drive.state });
const WALK = 1.6, RUN = 5.2;
const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || typing(e)) return; if (races.isOpen()) { if (e.code === 'KeyR' || e.code === 'Escape') races.hide(); return; } if (map.isOpen()) { if (e.code === 'KeyM' || e.code === 'Escape') { map.hide(); begin(); } return; } if (e.code === 'KeyM' && !e.repeat) { openMap(); return; } if (e.code === 'KeyR' && !e.repeat) { openRace(); return; } if (watch.on()) { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (e.repeat || !playing) return; const by = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }[e.code]; if (by) watch.next(by); if (e.code === 'KeyQ') watch.stop(); if (!/^Key[TN]$/.test(e.code)) return; } keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (e.repeat || !playing) return; if (e.code === 'KeyQ' && !aloft()) { watch.start(); return; } if (e.code === 'KeyF') setFly(!fly); if (e.code === 'KeyE' && !fly && !tumble.on() && !races.held()) team.use(); if (e.code === 'KeyC' && !fly && !heli.on()) team.swap(); if (e.code === 'KeyV') swapView(); if (e.code === 'KeyT') { sunset = !sunset; setTime(); } if (/^(Digit[0-9]|KeyG)$/.test(e.code)) { if (races.racing()) say('No jumping during a race'); else go(e.code === 'KeyG' ? 10 : (+e.code.slice(5) + 9) % 10); } if (e.code === 'KeyN') say(sound.toggle() ? 'Sound on' : 'Sound off, N to switch it on'); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const el = renderer.domElement; let drag = false;
const look = e => { lookedAt = performance.now(); yaw -= Math.max(-150, Math.min(150, e.movementX)) * .0023; pitch = Math.max(-1.2, Math.min(1.2, pitch - Math.max(-150, Math.min(150, e.movementY)) * .0021)); };
const begin = () => { if (!ready || !player.open) return; team.start(); playing = true; sound.start(); $('start').hidden = true; try { el.requestPointerLock()?.catch?.(() => {}); } catch { } };
$('start').addEventListener('click', begin); $('openmap').addEventListener('click', e => { e.stopPropagation(); openMap(); }); $('openrace').addEventListener('click', e => { e.stopPropagation(); openRace(); }); $('view').addEventListener('click', e => { e.stopPropagation(); swapView(); }); el.addEventListener('pointerdown', () => { drag = true; if (document.pointerLockElement !== el) begin(); }); addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => { if (document.pointerLockElement === el || (drag && playing)) look(e); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !map.isOpen() && !races.isOpen()) { playing = false; msg.textContent = player.open ? 'Click to keep walking' : readyText(); $('start').hidden = false; } });

const streets = JSON.parse(new TextDecoder().decode(await loadFile('people.json')));
for (const [l, w, h] of streets.raised || []) for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i]; for (let u = cell(Math.min(ax, bx) - w); u <= cell(Math.max(ax, bx) + w); u++) for (let v = cell(Math.min(az, bz) - w); v <= cell(Math.max(az, bz) + w); v++) { const k = u + ',' + v; if (!high.has(k)) high.set(k, []); high.get(k).push([ax, az, bx, bz, w, h]); } }
const people = makePeople({ driven: (x, z) => flow.driven(x, z), actors, me, level, gap, crossed, paved, drive, walk: [...meta.walk, ...streets.lines], up: () => aloft() ? me.y - H(me.x, me.z) : 0, busy: streets.busy,
  built: (x, z) => { let n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((grid.get(key(x + i * CELL, z + j * CELL)) || []).some(o => o.tall)) n++; return Math.min(1, n / 16); } });
let shownX = 1e9, shownZ = 1e9, shownY = 0, ready = false, fps = 60, slow = 0; const v = V3(), eye = V3(), tgt = V3();
function step(dt) {
  drive.world(dt); fx.step(dt); if (watch.on()) { watch.step(dt, clockNow); if (watch.on()) { going = 0; heli.step(dt); pov.step(dt); follow(); return; } } if (tumble.on()) { if (aloft()) tumble.stop(); else { tumble.step(dt); going = 0; pov.step(dt); follow(); return; } }
  if (fly) { flyStep(dt); heli.step(dt); pov.step(dt); follow(); return; }
  if (heli.step(dt)) { pov.step(dt); follow(); return; }
  if (drive.current()) { if (drive.step(dt)) { if (drive.seat()) pov.ride(dt); else pov.step(dt, {}); follow(); return; } if (tumble.on()) { pov.step(dt); follow(); return; } }
  const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), moving = playing && (f || s) && !races.held();
  const goal = moving ? (keys.ShiftLeft || keys.ShiftRight ? RUN : WALK) : 0; speed += (goal - speed) * Math.min(1, dt * 9);
  if (moving) { v.set(s * Math.cos(yaw) - f * Math.sin(yaw), 0, -s * Math.sin(yaw) - f * Math.cos(yaw)).normalize(); const w = Math.atan2(-v.x, -v.z); let d = w - face; d = Math.atan2(Math.sin(d), Math.cos(d)); face += d * Math.min(1, dt * 11); }
  const n = Math.max(1, Math.ceil(speed * dt / .12)), ox = me.x, oz = me.z; for (let i = 0; i < n && speed > .02; i++) { const x0 = me.x, z0 = me.z, c0 = gap(x0, z0); me.x += v.x * speed * dt / n; me.z += v.z * speed * dt / n; push(me); people.push(me); drive.shove(me); const c1 = gap(me.x, me.z); if ((c1 < .2 && c1 < c0) || crossed(x0, z0, me.x, me.z)) { me.x = x0; me.z = z0; } }
  drive.shove(me); { const x1 = me.x, z1 = me.z; keepIn(me); if ((me.x !== x1 || me.z !== z1) && crossed(ox, oz, me.x, me.z)) { me.x = ox; me.z = oz; } }
  me.y += (level(me.x, me.z) - me.y) * Math.min(1, dt * 14);
  const real = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, 1e-4), g = Math.min(1, real / 1.4), run = Math.max(0, Math.min(1, (real - 2) / 3)); phase += real * dt * (2.35 - run * .85) * 1.9;
  const bob = Math.abs(Math.cos(phase)) * g * (.025 + run * .03); body.position.copy(me); body.rotation.set(0, face, 0, 'YXZ'); body.visible = third; going = real;
  tgt.set(me.x, me.y + 1.62 + (third ? 0 : bob * .6), me.z); const cp = Math.cos(pitch); v.set(v.x, 0, v.z);
  const lx = -Math.sin(yaw) * cp, ly = Math.sin(pitch), lz = -Math.cos(yaw) * cp;
  if (third) { // pull the camera in when a building is behind you
    const sx = Math.cos(yaw) * .42, sz = -Math.sin(yaw) * .42; let far = 3.5; for (let d = .4; d <= 3.5; d += .2) { const x = me.x + sx - lx * d, z = me.z + sz - lz * d; if ((grid.get(key(x, z)) || []).some(o => { if (!o.tall) return false; const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) < .24; })) { far = Math.max(.35, d - .25); break; } }
    camD += (far - camD) * Math.min(1, dt * (far < camD ? 22 : 4)); eye.set(tgt.x + sx - lx * camD, Math.max(me.y + .3, tgt.y + .16 - ly * camD), tgt.z + sz - lz * camD); if (camD < .8) body.visible = false;
  } else eye.copy(tgt);
  camera.position.copy(eye); camera.lookAt(eye.x + lx, eye.y + ly, eye.z + lz);
  pov.step(dt, { phase, amount: g, run, x: (me.x - ox) / Math.max(dt, 1e-4), z: (me.z - oz) / Math.max(dt, 1e-4), time: clock.value }); follow();
}
flow = makeFlow({ scene, camera, sun, actors, me, level, gap, crossed, paint, kindOf, data: net, signals, aloft, plain: f => vehicles.find(o => o.set && o.kind.startsWith(f)).set.i.geometry, post: (x, z, r) => { log = []; disc(x, z, r); const l = log; log = null; return l; }, unpost: clearOff });
team = makeTogether({ stays: () => watch?.stays(), races: () => races, put: p => putRacer(p, 0), flow, fall: () => tumble.at(), falling: () => tumble.face(), scene, camera, actors, me, drive, heli, say, wear: (c, id, look) => { shirt = c; wear(c, id, look); pov.dress(look); }, colour: () => shirt, mode: () => fly ? 'f' : 'w', face: () => face, yaw: () => yaw, pitch: () => pitch, third: () => third, away: () => document.hidden || map.isOpen(), horn: () => playing && !!keys.KeyH && !!drive.current() && !drive.seat(), pause: () => { playing = false; document.exitPointerLock?.(); },
  spread: () => { if (fly || heli.on() || drive.current() || Math.hypot(me.x - PLACES[0][0], me.z - PLACES[0][1]) > 1) return; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 1.2 + Math.random() * 3, x = PLACES[0][0] + Math.cos(a) * r, z = PLACES[0][1] + Math.sin(a) * r; if (free(x, z) && gap(x, z) > .6 && !crossed(PLACES[0][0], PLACES[0][1], x, z)) { me.x = x; me.z = z; me.y = level(x, z); return; } } } }); // so that not everyone starts on the same spot
flow.join(drive, () => team.state() === 'on');
/** To the start of a race, n: which of the places there; or p: to where one was */
function putRacer(p, n) {
  noteUntil = 1; watch.stop(true); tumble.stop(); if (map.isOpen()) map.hide(); if (heli.on()) heli.exit(true); drive.exit(true); if (fly) setFly(false); speed = 0; vel.set(0, 0, 0); pitch = -.04; shownX = 1e9; dirty = true;
  if (p) { me.set(...p); push(me); me.y = level(me.x, me.z); return; } const [x0, z0, a] = START; me.set(x0, 0, z0); yaw = face = a;
  for (let r = 0, k = 0; r < 14; r += 1.3) for (let i = 0, m = r ? Math.floor(r * 4.8) : 1; i < m; i++) { const b = i / m * 6.2832, x = x0 + Math.cos(b) * r, z = z0 + Math.sin(b) * r; if (free(x, z) && gap(x, z) > .5 && !crossed(x0, z0, x, z) && k++ === n) { me.x = x; me.z = z; r = 99; break; } }
  push(me); me.y = level(me.x, me.z);
}
watch = makeWatch({ me, camera, body, H, team: () => team, races: () => races, say, face: () => face, yaw: a => a === undefined ? yaw : yaw = a, pitch: a => a === undefined ? pitch : pitch = a, idle: () => (performance.now() - lookedAt) / 1000, tip: () => { noteUntil ||= 1; },
  wall: (x, z) => (grid.get(key(x, z)) || []).some(o => { if (!o.tall) return false; const q = nearest(o, x, z); return Math.hypot(x - q[0], z - q[1]) < .3; }), moved: () => { shownX = 1e9; dirty = true; for (const k in keys) keys[k] = false; },
  seated: () => !!drive.current(), busy: () => heli.on() ? 'Land and get out first' : tumble.on() ? 'Get up first' : drive.current() && Math.abs(drive.state.f) > 1 ? 'Stop first, then Q to watch' : '', out: () => { if (fly) setFly(false); drive.exit(true); speed = 0; vel.set(0, 0, 0); } });
races = makeRaces({ watch: () => watch, scene, level, team: () => team, say, put: putRacer, home: () => { if (heli.on()) heli.exit(true); drive.exit(true); team.home(); }, tip: () => { noteUntil ||= 1; }, here: () => [me.x, me.y, me.z], begin, pause: () => { for (const k in keys) keys[k] = false; playing = false; $('start').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); }, beep: (f, s) => sound.beep(f, s) });
function openRace() { if (!ready || !player.open) return; if (map.isOpen()) map.hide(); team.start(); races.show(); }
onRights(() => { if (fly && !may('fly')) { setFly(false); if (fly) { go(0); setFly(false); } } if (!noteUntil) noteUntil = 1; }); // taken back in the air: down to the street
/** Everybody in the picture: oneself, the other players and the people in the streets */
let broken = false;
function figures(now, dt) { camera.updateMatrixWorld(); actors.begin(); try { showMe(dt, { drive, seated: team.seated, face, speed: going, look: [yaw, pitch], fall: tumble.on() ? [tumble.at(), tumble.face()] : null }); team.after(now, dt); flow.people(dt); people.step(dt); } catch (e) { if (!broken) console.error('figures', e); broken = true; } actors.end(); } // a fault in a figure must never stop the picture
let last = performance.now(), clockNow = last, tick = 0, turn = 0, gearShown = '';
sun.shadow.autoUpdate = false; let due = false; const draw = () => { if (!(turn++ & 1)) due = true; if (pov.fresh() || (due && !sunFar.shadow.needsUpdate && !above.shadow.needsUpdate)) { sun.shadow.needsUpdate = true; due = false; } lean.look(); ahead.before(); hidden.before(); renderer.render(scene, camera); hidden.after(); ahead.after(); }; // the sun's nearby shadows are redrawn every second frame, but not together with one of the wide ones
function loop(now) {
  requestAnimationFrame(loop); clockNow = now; races.step(now); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (noteUntil && now > noteUntil) { noteUntil = 0; $('tip').textContent = fly ? FLYTIP : heli.on() ? 'Space up, Shift down, W S A D fly, land and press E to get out' : drive.current() ? drive.seat() ? 'C to change seats, E to get out' : 'E to get out' : watch.on() ? 'Mouse to look around, R for the list' : races.racing() ? 'E to get in or on a vehicle, R to give up' : `R for a race, ${may('fly') ? 'F to fly, ' : ''}V for first person, M for the map`.replace('first', third ? 'first' : 'third'); } if (map.isOpen()) { sound.step(dt); return; } clock.value += dt; team.before(now, dt); flow.step(now, dt); step(dt); figures(now, dt); draw(); sound.step(dt);
  if (raw < .5) fps += (1 / Math.max(raw, .001) - fps) * .04;
  if (drive.current()) { $('speed').firstChild.data = drive.speed(); const n = drive.gear(); if (n !== gearShown) $('gear').textContent = gearShown = n; }
  if (tick % 5 === 0) heli.signs(fly || !!drive.current() || !!drive.closest());
  if (tick % 10 === 0 && !fly && !heli.on()) { const o = drive.offer(); if (o !== undefined) { $('use').hidden = !o; if (o) $('use').textContent = team.offer(o); } } else if (fly) $('use').hidden = true;
  if (++tick % 20 === 0) { const [la, lo] = meta.origin; $('pos').textContent = `${races.racing() ? '' : `${(la - me.z / 110740).toFixed(5)}, ${(lo + me.x / 103800).toFixed(5)}  ·  `}${fly ? Math.round(me.y - H(me.x, me.z)) + ' m up  ·  ' : ''}${Math.round(fps)} fps`; if (!document.hidden && ready && fps < 38 && ratio > .85) { if (++slow > 6) { ratio = Math.max(.8, ratio - .2); renderer.setPixelRatio(ratio); slow = calm = 0; } } else { slow = 0; if (!document.hidden && ready && ratio < SHARP && fps > 56 && tries < 3) { if (++calm > 45) { ratio = Math.min(SHARP, ratio + .2); renderer.setPixelRatio(ratio); calm = 0; tries++; } } else calm = 0; } } // sharp again after some 15 smooth seconds
}
show(3, 1); show(4, .1, 'last step, a few seconds'); msg.textContent = 'Almost ready…'; await breathe(0);
setTime(); step(.016); figures(performance.now(), .016); await renderer.compileAsync(scene, camera); show(4, .6); await breathe(0); draw(); draw(); // the first picture sends everything nearby to the graphics chip
ready = true; done();
refine(f => loadFile(`vehicles/${f}`), left => { let best = null, d = 1e9; for (const o of drive.all) if (o.real && left.includes(o.real.m)) { const q = Math.hypot(o.x - me.x, o.z - me.z); if (q < d) { d = q; best = o.real.m; } } return best; }, breathe); // the finest version of each vehicle, the nearest first, while one already plays
window.game = { watch, races, putRacer, flow, gap, hidden, tumble, fx, actors, figures, team, people, drive, heli, pov, swapView, sound, map, openMap, jumpTo, me, H, level, allowed, onRoad, setFly, camera, flying: () => fly, go, keys, step, push, grid, renderer, scene, sunset: b => { sunset = b; setTime(); }, view: b => third = b, aim: (y, p = -.04) => { yaw = face = y; pitch = p; }, play: b => { playing = b; $('start').hidden = b; }, stats: () => ({ fps: Math.round(fps), ratio, tris: renderer.info.render.triangles, calls: renderer.info.render.calls }), draw };
requestAnimationFrame(loop);
