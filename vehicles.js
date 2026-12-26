// The real vehicle models (made by scripts/vehicles/): loading, colours, three levels of detail, and the copy with turning wheels that is driven
import * as THREE from 'three';

const kmh = v => v / 3.6;
const CAR = { size: [1.95, .84], brake: 8.5, back: 6, lock: .62, grip: 7.5, seat: [-.1, .62, .36], eye: [1.2, 1.34, 0], cam: [6, 1.55] };
const BIKE = { bike: true, open: true, size: [.88, .3], brake: 6.5, back: 1.4, lock: .6, cam: [4.1, 1.45] };
const HEAVY = { rear: true, tall: 1, soft: 1.15, slow: .75, top: 24, brake: 5.5, back: 3.5, lock: .6, grip: 6 };
const WHITE = 0xe9e9e6, BLACK = 0x0b0c0e, SILVER = 0xa9adb1, GREY = 0x4a4e53, RED = 0x8e1116;
// share: how many of all cars or all two-wheelers; colours: what is seen most often; own: colours by letter when the photo showed the colour
// near: up to here the finest version is shown. Cars with a real cabin are `open`: the driver is seen through the windows and the first-person view is from the seat
const CABIN = { ...CAR, open: true, seat: [-.14, .56, .36], eye: [-.10, 1.2, .37], near: 16 };
export const MODELS = [
  { file: 'swift', name: 'Maruti Swift', of: 'car', share: 28, colours: [0x8e1116, 0x1c3f86, GREY, 0xb4531b, WHITE], k: { ...CABIN, size: [1.93, .87], top: kmh(165), acc: 3.1 } },
  { file: 'dzire', name: 'Maruti Dzire', of: 'car', share: 22, colours: [0x1b3566, 0x5e1a16, GREY, SILVER, WHITE], k: { ...CABIN, size: [1.99, .87], top: kmh(165), acc: 3.0 } },
  { file: 'creta', name: 'Hyundai Creta', of: 'car', share: 20, colours: [0x7a1418, 0x23364f, GREY, BLACK, WHITE], k: { ...CABIN, soft: 1.12, tall: .56, size: [2.15, .9], top: kmh(175), acc: 3.1 } },
  { file: 'nexon', name: 'Tata Nexon', of: 'car', share: 16, colours: [0x1d4f8c, 0x9c2f12, GREY, 0x2f5a52], k: { ...CAR, soft: 1.1, tall: .56, size: [1.98, .88], top: kmh(180), acc: 3.3 } },
  { file: 'ertiga', name: 'Maruti Ertiga', of: 'car', share: 14, colours: [0x5a1a1e, 0x20335c, GREY, SILVER, WHITE], k: { ...CABIN, soft: 1.15, tall: .57, size: [2.2, .87], top: kmh(165), acc: 2.7, seat: [-.02, .62, .36], eye: [.08, 1.27, .37] } },
  { file: 'splendor', name: 'Hero Splendor Plus', of: 'scooter', share: 28, colours: [0x0d47c9, 0xb01217, 0x8d9296, 0x0d47c9], k: { ...BIKE, top: kmh(87), acc: 2.3, grip: 5.6, seat: [-.30, .80, 0], eye: [-.05, 1.52, 0] } },
  { file: 'activa', name: 'Honda Activa', of: 'scooter', share: 28, colours: [0x17386f, 0xe4e4df, GREY, 0x6e1018, BLACK], k: { ...BIKE, top: kmh(85), acc: 2.5, grip: 5.4, seat: [-.27, .76, 0], eye: [-.05, 1.5, 0] } },
  { file: 'shine', name: 'Honda Shine', of: 'scooter', share: 17, colours: [0x16357f, BLACK, 0x7c0f16, GREY], k: { ...BIKE, top: kmh(102), acc: 2.7, grip: 5.8, seat: [-.33, .80, 0], eye: [-.08, 1.54, 0] } },
  { file: 'pulsar', name: 'Bajaj Pulsar', of: 'scooter', share: 14, colours: [0xa80f14, 0x1746b8, 0xa80f14, 0x8d9296], k: { ...BIKE, top: kmh(115), acc: 3.4, grip: 6.2, seat: [-.30, .80, 0], eye: [-.05, 1.54, 0] } },
  { file: 'jupiter', name: 'TVS Jupiter', of: 'scooter', share: 13, colours: [WHITE], k: { ...BIKE, top: kmh(83), acc: 2.4, grip: 5.4, seat: [-.27, .78, 0], eye: [-.05, 1.52, 0] } },
  { file: 'bullet', name: 'Royal Enfield Bullet 350', of: 'scooter', share: 0, colours: [BLACK, BLACK, 0x4a0d12, BLACK, 0x3d4347], k: { ...BIKE, size: [1.05, .34], top: kmh(110), acc: 2.9, grip: 6, seat: [-.27, .80, 0], eye: [-.12, 1.54, 0] } },
  { file: 'wagonr', name: 'Maruti WagonR', of: 'car', share: 18, colours: [WHITE, SILVER, 0x8a2a14, 0x1f3f78, GREY], k: { ...CABIN, soft: 1.1, tall: .56, size: [1.84, .82], top: kmh(155), acc: 2.8, seat: [-.02, .65, .31], eye: [.02, 1.29, .32] } },
  { file: 'alto', name: 'Maruti Alto', of: 'car', share: 18, colours: [WHITE, SILVER, 0x7d1015, GREY, 0x24427a], k: { ...CABIN, size: [1.71, .75], top: kmh(140), acc: 2.6, seat: [-.08, .52, .30], eye: [-.04, 1.15, .30] } },
  { file: 'punch', name: 'Tata Punch', of: 'car', share: 11, colours: [0x24506b, 0x8b2a16, 0x55585b, 0x6b6f52, WHITE], k: { ...CABIN, soft: 1.1, tall: .56, size: [1.92, .87], top: kmh(160), acc: 2.8, seat: [-.15, .64, .34], eye: [-.11, 1.27, .35] } },
  { file: 'brezza', name: 'Maruti Brezza', of: 'car', share: 11, colours: [WHITE, 0x6f1216, 0x1d3f6e, GREY, SILVER], k: { ...CABIN, soft: 1.1, tall: .56, size: [1.99, .88], top: kmh(165), acc: 3.0, seat: [-.14, .66, .35], eye: [-.10, 1.29, .36] } },
  { file: 'innova', name: 'Toyota Innova', of: 'car', share: 8, colours: [WHITE, SILVER, 0x8d8573, GREY, WHITE], k: { ...CABIN, soft: 1.15, tall: .6, size: [2.29, .89], top: kmh(170), acc: 2.7, seat: [.24, .72, .42], eye: [.29, 1.34, .43] } },
  { file: 'eeco', name: 'Maruti Eeco', of: 'van', share: 1, colours: [WHITE, SILVER, WHITE, 0x1f4f9a, GREY], k: { ...CABIN, rear: true, soft: 1.2, tall: .64, size: [1.84, .76], top: kmh(140), acc: 2.3, seat: [.34, .81, .31], eye: [.40, 1.44, .31], cam: [6.4, 1.8] } },
  { file: 'bolero', name: 'Mahindra Bolero pickup', of: 'pickup', share: 1, colours: [WHITE, WHITE, WHITE, 0xb9b3a4], k: { ...CAR, rear: true, tall: .66, soft: 1.2, size: [2.7, .95], top: kmh(125), acc: 2.1, brake: 7.5, seat: [0, .80, .36], eye: [.95, 1.5, 0], cam: [7.4, 2.1] } },
  { file: 'ace', name: 'Tata Ace', of: 'ace', share: 1, colours: [WHITE, 0xd8cfae, WHITE, 0x2a5c93, 0xc58a1c], k: { ...CAR, rear: true, tall: .66, soft: 1.3, size: [1.89, .76], top: kmh(85), acc: 1.6, brake: 6.5, back: 3.5, seat: [.94, .72, .32], eye: [1.9, 1.4, 0], cam: [6.6, 2] } },
  { file: 'lorry', name: 'Tata truck', of: 'truck', share: 1, colours: [WHITE], k: { ...HEAVY, size: [3.36, 1.33], acc: 1.3, seat: [1.88, 1.74, .62], eye: [3, 2.4, 0], cam: [10.5, 3.2] } },
  { file: 'hauler', name: 'big Tata truck', of: 'truck', share: 0, colours: [WHITE], k: { ...HEAVY, size: [4.31, 1.33], acc: 1.05, seat: [2.825, 1.74, .62], eye: [3.95, 2.4, 0], cam: [12.5, 3.4] } },
  { file: 'citybus', name: 'city bus', of: 'bus', share: 1, colours: [0xa5141a, 0x9c1318], k: { ...HEAVY, tall: 1.1, soft: 1.3, open: true, size: [4.65, 1.29], acc: 1.2, seat: [3.84, 1.36, .7], eye: [3.90, 2.0, .7], cam: [12.5, 3.3] } },
  { file: 'fz', name: 'Yamaha FZ', of: 'scooter', share: 9, colours: [0x0c1a3a, BLACK, 0x7a0f14, 0x5b6066], k: { ...BIKE, size: [.98, .33], top: kmh(115), acc: 3.3, grip: 6.2, seat: [-.30, .80, 0], eye: [-.05, 1.52, 0] } },
  { file: 'hunter', name: 'Royal Enfield Hunter 350', of: 'scooter', share: 0, colours: [0x17305e, BLACK, 0x5d6468, 0x6b1a17], k: { ...BIKE, size: [1.0, .34], top: kmh(114), acc: 3.0, grip: 6.1, seat: [-.27, .80, 0], eye: [-.1, 1.54, 0] } },
  { file: 'auto', name: 'auto rickshaw', of: 'auto', share: 1, colours: [WHITE], k: { open: true, rear: true, tall: .6, soft: 1.5, size: [1.28, .66], top: 15, acc: 1.6, brake: 5.5, back: 2.5, lock: .7, grip: 6, seat: [.28, .70, 0], eye: [.42, 1.36, 0], cam: [5.2, 1.7], glass: .14 } },
];
import { LARGE } from './large.js?007f6083'; // where a large truck or a bus has room
import { KNOWN } from './known.js?007f6083'; // vehicles whose model and colour are written down from Street View
const LETTER = { W: WHITE, K: BLACK, S: SILVER, R: RED, Y: 0xd9a514, O: 0xc4661a, B: 0x1f4f9a, C: 0xd8cfae };
const STEER = { splendor: [[.905, .855], [-.301, .555]], shine: [[.945, .945], [-.31, .642]], activa: [[.90, .95], [-.36, .72]], pulsar: [[1.064, .717], [-.53, 1]], bullet: [[1.03, .845], [-.452, .892]], fz: [[1.051, .81], [-.414, .910]], hunter: [[1.063, .838], [-.435, .900]] }; // steering axis on the photo: a point and the direction

// Every model has its own table of colours: a small picture, one column per number, colour in the first row, metalness and roughness in the second
const NEVER = { value: 0 }, look = (table, glass, stop = NEVER, tail = NEVER) => { // glass: how dark the windows are; stop: 1 while the brake lights burn; tail: only what lies behind this x is a rear lamp
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: THREE.DoubleSide, ...(glass ? { transparent: true, opacity: glass, depthWrite: false } : {}) });
  m.onBeforeCompile = s => { shader(s); s.uniforms.table = { value: table }; s.uniforms.stop = stop; s.uniforms.tail = tail; }; m.customProgramCacheKey = () => 'vehicle'; return m;
};
const shader = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mid;uniform highp sampler2D table;uniform float stop;uniform float tail;flat varying vec3 vC;flat varying vec2 vS;flat varying float vL;')
    .replace('#include <color_vertex>', `int m=int(mid+.5);vec4 t=texelFetch(table,ivec2(m,0),0);vC=t.rgb;vS=texelFetch(table,ivec2(m,1),0).rg;vL=stop>0.&&position.x<tail&&t.a<.5&&t.r>.24&&t.g<.13&&t.b<.16?stop:0.;
#ifdef USE_INSTANCING_COLOR
 if(t.a>.5)vC=instanceColor;
#endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec3 vC;flat varying vec2 vS;flat varying float vL;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(5.,.10,.05)*vL;').replace('#include <color_fragment>', 'diffuseColor.rgb=vC;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vS.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vS.x;');
};
export const onlyShadow = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'void main(){discard;}', colorWrite: false, depthWrite: false }); // throws a shadow, is itself never drawn

/** The same shape object gets its real content later: whoever shows it already sees the change in the next picture */
function fill(to, g) { to.dispose(); to.attributes = g.attributes; to.setIndex(g.index); to.groups = g.groups; to.solid = g.solid; return to; }
function read(buf, geo = {}) {
  const b = new Uint8Array(buf), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
  for (const p of head.parts) {
    let at = 4 + n + p.at; const P = new Float32Array(p.v * 3), N = new Int8Array(p.v * 3), K = new Uint8Array(p.v), I = new Uint32Array(p.i);
    const run = (count, put) => { let v = 0; for (let i = 0, a = at, c = a + count, d = c + count, e = d + count; i < count; i++) { const z = (b[a + i] | b[c + i] << 8 | b[d + i] << 16 | b[e + i] << 24) >>> 0; v += (z >>> 1) ^ -(z & 1); put(i, v); } at += count * 4; };
    for (let a = 0; a < 3; a++) run(p.v, (i, v) => P[i * 3 + a] = v * p.step + p.lo[a]);
    for (let a = 0; a < 3; a++, at += p.v) for (let i = 0; i < p.v; i++) N[i * 3 + a] = b[at + i] << 24 >> 24;
    K.set(b.subarray(at, at + p.v)); at += p.v; run(p.i, (i, v) => I[i] = v); const U = p.uv && new Uint16Array(p.v * 2); if (U) for (let a = 0; a < 2; a++) run(p.v, (i, v) => U[i * 2 + a] = v);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('mid', new THREE.BufferAttribute(K, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.solid = p.solid; if (p.solid < p.i) { g.addGroup(0, p.solid, 0); g.addGroup(p.solid, p.i - p.solid, 1); } geo[p.lod ? 'lod' + p.lod : p.part] = g;
  }
  return { ...head, geo };
}
const rolling = (m, part) => m.geo[part] ? m.wheels.filter(w => !!w[5] === (part === 'wheelB')) : []; // trucks and buses have two kinds of wheels
/** One mesh out of the parts, wheels in their places */
function whole(m) {
  const list = []; for (const [k, g] of Object.entries(m.geo)) { if (k.startsWith('lod')) continue; if (/^wheelB?$/.test(k)) rolling(m, k).forEach(([x, y, z, half]) => list.push([g, new THREE.Matrix4().makeRotationY(half ? Math.PI : 0).setPosition(x, y, z)])); else list.push([g, null]); }
  if (list.length === 1 && !list[0][1]) return list[0][0];
  let nv = 0, ni = 0, end = 0; for (const [g] of list) end += g.solid; // see-through pieces come last
  let back = end; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), K = new Uint8Array(nv), I = new Uint32Array(ni), U = list.every(([g]) => g.attributes.uv) && new Uint16Array(nv * 2); let v = 0, i = 0;
  for (const [g, M] of list) { const a = g.attributes, c = a.position.count, p = M ? a.position.clone().applyMatrix4(M).array : a.position.array, half = M && M.elements[0] < 0; P.set(p, v * 3); N.set(a.normal.array, v * 3); if (half) for (let q = v * 3; q < (v + c) * 3; q += 3) { N[q] = -N[q]; N[q + 2] = -N[q + 2]; } K.set(a.mid.array, v); if (U) U.set(a.uv.array, v * 2); const x = g.index.array; for (let q = 0; q < g.solid; q++) I[i++] = x[q] + v; for (let q = g.solid; q < x.length; q++) I[back++] = x[q] + v; v += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('mid', new THREE.BufferAttribute(K, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.solid = end; if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); if (end < ni) { g.addGroup(0, end, 0); g.addGroup(end, ni - end, 1); } return g;
}
/** Until the fine version is there, the middle one stands in for it and the turning parts are empty */
function standIn(m) {
  const bone = p => { const g = new THREE.BufferGeometry(), f = (n, T) => new T(n), uv = p.uv; g.setAttribute('position', new THREE.BufferAttribute(f(9, Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f(9, Int8Array), 3, true)); g.setAttribute('mid', new THREE.BufferAttribute(f(3, Uint8Array), 1)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(f(6, Uint16Array), 2, true)); g.setIndex(new THREE.BufferAttribute(f(3, Uint32Array), 1)); return g; };
  const middle = clear => { const g = m.geo.lod1.clone(), n = g.index.count; g.solid = n; if (clear) { g.addGroup(0, n, 0); g.addGroup(0, 0, 1); } return g; }, [a, b] = m.box, S = new THREE.Sphere(new THREE.Vector3((a[0] + b[0]) / 2, b[1] / 2, 0), Math.hypot(b[0] - a[0], b[1], b[2] - a[2]) / 2 + .1);
  for (const p of m.fine) { const g = m.geo[p.part] = p.part === 'body' ? middle(p.clear) : bone(p); if (p.clear && p.part !== 'body') { g.addGroup(0, 3, 0); g.addGroup(0, 0, 1); } g.uvs = p.uv; g.tall = p.top + p.lo[1]; g.boundingSphere = p.part.startsWith('wheel') && m.wheels[0].length > 5 || p.part === 'wheel' ? new THREE.Sphere(new THREE.Vector3(), 1.2) : S; }
  m.geo.whole = m.fine.length > 1 ? middle(m.fine.some(p => p.clear)) : m.geo.body; m.geo.whole.uvs = m.fine[0].uv; m.geo.whole.boundingSphere = m.geo.lod1.boundingSphere = S;
}
export async function loadVehicles(fetchFile, breathe = async () => { }) {
  const photos = new Map(), photo = async f => { const t = new THREE.Texture(await createImageBitmap(new Blob([await fetchFile(f)], { type: 'image/jpeg' }), { imageOrientation: 'flipY' })); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: .55, metalness: .1, side: THREE.DoubleSide }); };
  const files = await Promise.all(MODELS.map(m => fetchFile(m.file + '.bin')));
  for (const [n, m] of MODELS.entries()) {
    const { name, ...rest } = read(files[n]); Object.assign(m, rest); m.ready = false; standIn(m); m.k = { ...m.k, name: m.name, base: m.base };
    const T = new Float32Array(256 * 8); m.table.forEach(([r, g, b, metal, rough], i) => { T.set([r, g, b, i === 39 ? 1 : 0], i * 4); T.set([metal, rough], 1024 + i * 4); }); // 39: the paint that differs from vehicle to vehicle
    const t = new THREE.DataTexture(T, 256, 2, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; m.colours256 = t; m.skin = look(t); m.pane = look(t, m.k.glass || .42); m.clear = look(t, .1); if (m.photo) { const f = m.photo; if (!photos.has(f)) photos.set(f, photo(f)); m.photo = await photos.get(f); }
    m.dress = g => 'uvs' in g ? (g.uvs ? m.photo : g.groups.length ? [m.skin, m.pane] : m.skin) : g.attributes.uv ? m.photo : m.skin; await breathe();
  }
  return MODELS;
}
/** The fine versions, one after the other. next(models): the one wanted most, of those still missing */
export async function refine(fetchFile, next, breathe = async () => { }) {
  const left = new Set(MODELS), tries = new Map();
  while (left.size) {
    const m = next([...left]) || left.values().next().value; let b; left.delete(m);
    try { b = await fetchFile(m.file + '.fine.bin'); } catch { const n = (tries.get(m) || 0) + 1; tries.set(m, n); if (n < 4) left.add(m); await new Promise(f => setTimeout(f, 1500 * n)); continue; } // the line is down: again a little later
    await breathe(); const geo = {}; read(b, geo); await breathe(); const w = whole({ geo, wheels: m.wheels }); await breathe(); for (const [k, g] of Object.entries(geo)) if (g !== w || k === 'body') fill(m.geo[k], g); if (m.geo.whole !== m.geo.body) fill(m.geo.whole, w); m.ready = true;
  }
}
/** Which model stands at this place: always the same for the same place, in the given shares */
export function choose(kind, x, z) {
  const seen = KNOWN.find(k => Math.abs(k[0] - x) < .06 && Math.abs(k[1] - z) < .06); if (seen) return { m: MODELS.find(m => m.file === seen[2]), colour: new THREE.Color(seen[3]), lean: kind === 'scooter' ? -.13 : 0 };
  const f = (a, b) => { const s = Math.sin(x * a + z * b) * 43758.5453; return s - Math.floor(s); }, of = kind.replace(/[A-Z]$/, ''), l = MODELS.filter(m => of === 'pickup' || of === 'truck' ? /^(bolero|ace)$/.test(m.file) : m.of === of); let r = f(12.9898, 78.233) * l.reduce((a, m) => a + m.share, 0), m = l[0];
  for (const q of l) { m = q; if ((r -= q.share) < 0) break; }
  if (of === 'scooter' && f(3.17, 8.41) < .05) m = MODELS.find(q => q.file === (f(3.17, 8.41) < .03 ? 'bullet' : 'hunter')); // about as many as on the Street View pictures: 4 in 123 motorbikes, scooters not counted
  if (/^(truck|bus|pickup)$/.test(of)) m = MODELS.find(q => q.file === (LARGE[`${x},${z}`] || of === 'pickup' && 'ace')) || m;
  const own = LETTER[/[A-Z]$/.exec(kind)?.[0]], c = own !== undefined ? own : m.colours[Math.floor(f(39.346, 11.135) * m.colours.length)];
  return { m, colour: new THREE.Color(c), lean: of === 'scooter' && f(7.13, 5.91) < .7 ? -.13 : 0 };
}
/** Where the rear lamps are: the middle of the red pieces at the tail, left and right */
export function lampsOf(m) {
  if (m.lamps) return m.lamps; const [a, b] = m.box, bike = m.k.bike, tail = a[0] + (bike ? .55 : .4), sum = [[0, 0, 0, 0], [0, 0, 0, 0]]; m.tail = { value: tail };
  if (!m.photo) for (const g of [m.geo.lod1]) { const P = g.attributes.position.array, K = g.attributes.mid.array; for (let i = 0; i < K.length; i++) { if (P[i * 3] > tail || P[i * 3 + 1] < .35) continue; const [r, e, u] = m.table[K[i]] || [0, 0, 0]; if (K[i] === 39 || r < .24 || e > .13 || u > .16) continue; const z = P[i * 3 + 2], q = sum[bike || z < 0 ? 0 : 1]; q[0] += P[i * 3]; q[1] += P[i * 3 + 1]; q[2] += z; q[3]++; } }
  const y = bike ? .72 : m.of === 'auto' ? .62 : .86, w = bike ? 0 : (b[2] - a[2]) * .36; return m.lamps = (bike ? [0] : [0, 1]).map(i => { const q = sum[i]; return q[3] > 20 ? [q[0] / q[3] - .06, q[1] / q[3], q[2] / q[3]] : [a[0] + (bike ? .12 : .06), y, i ? w : -w]; });
}
let shine = null; const glow = () => shine ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,60,40,1)'); g.addColorStop(.25, 'rgba(255,25,15,.5)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: .8 }); })();
/** The vehicle that is driven: body, steering and wheels move on their own. turn(steer, metres); ride(nose, sway, lift): the body moves on its springs, the wheels stay on the road; stop(on): brake lights */
export function drivable(m, colour) {
  const g = new THREE.Group(), axles = new THREE.Group(), stop = { value: 0 }, lamps = lampsOf(m), skin = look(m.colours256, 0, stop, m.tail), dress = geo => { const d = m.dress(geo); return Array.isArray(d) ? [skin, d[1]] : d === m.skin ? skin : d; }, mk = geo => { const i = new THREE.InstancedMesh(geo, dress(geo), 1); i.setMatrixAt(0, new THREE.Matrix4()); i.setColorAt(0, colour); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; return i; }, spin = [], lock = [];
  g.add(mk(m.geo.body)); g.add(axles);
  if (m.geo.wheel) for (const part of ['wheel', 'wheelB']) for (const [x, y, z, half, front] of rolling(m, part)) { const a = new THREE.Group(), w = mk(m.geo[part]), turned = new THREE.Group(); a.position.set(x, y, z); if (half) w.rotation.y = Math.PI; turned.add(w); a.add(turned); axles.add(a); spin.push([turned, y]); if (front) lock.push(a); }
  else if (m.geo.wheelR) { // a photographed vehicle is one piece: nothing on it moves
    const place = ([x], geo, to, r) => { const c = new THREE.Group(), w = mk(geo); c.position.set(x, r, 0); w.position.set(-x, -r, 0); c.add(w); to.add(c); spin.push([c, r]); }, radius = geo => geo.tall / 2;
    place(m.wheels[0], m.geo.wheelR, g, radius(m.geo.wheelR));
    const [[ax, ay], d] = STEER[m.file], x0 = ax + m.wheels[0][0], axis = new THREE.Vector3(d[0], d[1], 0).normalize(), pivot = new THREE.Group(), inner = new THREE.Group(); pivot.position.set(x0, ay, 0); inner.position.set(-x0, -ay, 0); pivot.add(inner); g.add(pivot); inner.add(mk(m.geo.steer)); place(m.wheels[1], m.geo.wheelF, inner, radius(m.geo.wheelF)); lock.push({ axis, pivot });
  }
  { const u = underneath(m), p = new THREE.Mesh(u.g, u.mat); p.scale.set(...u.s); p.position.set(u.x, .012, 0); p.renderOrder = 1; axles.add(p); }
  const lights = lamps.map(([x, y, z]) => { const q = new THREE.Sprite(glow()); q.position.set(x, y, z); q.scale.setScalar(m.k.bike ? .5 : .62); q.visible = false; g.add(q); return q; });
  g.stop = on => { const n = on ? 1 : 0; if (stop.value === n) return; stop.value = n; for (const q of lights) q.visible = on; };
  g.ride = (nose, sway, lift) => { if (m.k.bike) return; axles.rotation.set(-sway, 0, -nose); axles.position.y = -lift; };
  g.bar = lock.find(l => l.axis)?.pivot; // the handlebar, for the rider's hands
  const windows = []; g.traverse(o => { if (Array.isArray(o.material)) { o.material = [...o.material]; windows.push(o); } }); // from the seat the windows are clear
  g.within = b => { for (const o of windows) o.material[1] = b ? m.clear : m.pane; };
  g.turn = (steer, metres) => { for (const [o, r] of spin) o.rotation.z -= metres / Math.max(.2, r); for (const l of lock) if (l.axis) l.pivot.quaternion.setFromAxisAngle(l.axis, -steer); else l.rotation.y = -steer; };
  return g;
}
/** The dark patch under a vehicle, where the light of the sky does not reach */
const patch = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  vertexShader: `varying vec2 q;void main(){q=position.xz*2.;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p;
#endif
 gl_Position=projectionMatrix*modelViewMatrix*p;}`,
  fragmentShader: 'varying vec2 q;void main(){vec2 d=max(abs(q)-vec2(.62,.4),0.)/vec2(.38,.6);float a=1.-smoothstep(0.,1.,length(d));gl_FragColor=vec4(0.,0.,0.,a*a*.62);}' });
/** Flat piece as large as the vehicle; `geo` for the parked ones, `mesh` for the driven one */
export function underneath(m) {
  if (!m.under) { const [a, b] = m.box, L = b[0] - a[0], W = b[2] - a[2], bike = m.of === 'scooter', g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); m.under = { g, mat: patch, s: [L * (bike ? .92 : 1.06), 1, W * (bike ? .62 : 1.18)], x: (a[0] + b[0]) / 2 }; }
  return m.under;
}
