// Traffic signals: a post on the left of every arm with three lamps and the seconds that are left, over large roads a second head on an arm, and the white line to stop at.
import * as THREE from 'three';
import { light } from './sim.js?007f6083';

/** Something that shines by itself: neither sun nor shadow changes it. map: its shape in white; digits: ten figures side by side, the attribute `digit` picks one */
export const shining = ({ map = null, add = false, digits = false } = {}) => new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: !!map, depthWrite: !map, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  vertexShader: `varying vec2 q;varying vec3 c;${digits ? 'attribute float digit;' : ''}void main(){q=uv;${digits ? 'q.x=(q.x+digit)*.1;' : ''}c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 q;varying vec3 c;uniform sampler2D map;void main(){float a=${map ? 'texture2D(map,q).a' : '1.'};gl_FragColor=vec4(min(c,vec3(1.)),a);\n#include <colorspace_fragment>\n}` });
const POLE = [.80, .66, .10], BLACK = [.035, .037, .04], STEEL = [.42, .44, .45], ON = { r: new THREE.Color(4.2, .16, .10), a: new THREE.Color(4, 1.7, .08), g: new THREE.Color(.10, 3.2, .9) }, DULL = { r: new THREE.Color(.09, .012, .01), a: new THREE.Color(.09, .045, .006), g: new THREE.Color(.006, .06, .03) }, ORDER = ['r', 'a', 'g'];
// a post in its own frame: +x looks at those who wait, the road is on the side of -z
const HEAD = [.10, 2.95, 0], HIGH = [.10, 5.35, -3.3], LAMP = .30; // the lowest lamp of a head
function shape(parts) { const P = [], N = [], K = [], I = []; for (const [g, c] of parts) { const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(...c); } for (const i of g.index.array) I.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; }
const box = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r, l, x, y, z) => new THREE.CylinderGeometry(r, r * 1.15, l, 10).translate(x, y + l / 2, z);
const head = ([x, y, z], digits) => [[box(x - .10, y + LAMP, z, .16, .96, .32), BLACK], ...[0, 1, 2].map(i => [new THREE.CylinderGeometry(.125, .125, .13, 12, 1, true, Math.PI, Math.PI).rotateZ(-Math.PI / 2).translate(x + .04, y + i * LAMP, z), BLACK]), ...(digits ? [[box(x - .10, y + 1.06, z, .16, .36, .44), BLACK]] : [])];
const stripes = () => { const l = []; for (let i = 0; i < 6; i++) l.push([rod(.075, .45, 0, i * .45, 0), i % 2 ? POLE : BLACK]); return l; };

/** g: scene, level, gap, net, post(x, z, r), unpost(what it gave) */
export function makeLights(g) {
  const { scene, net } = g, steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1, side: THREE.DoubleSide });
  const low = shape([...stripes(), [rod(.06, 1.75, 0, 2.7, 0), POLE], ...head(HEAD, true)]), tall = shape([...stripes(), [rod(.08, 3.55, 0, 2.7, 0), STEEL], [new THREE.CylinderGeometry(.045, .06, 3.5, 8).rotateX(Math.PI / 2).translate(0, 6.15, -1.7), STEEL], [box(0, 6.0, HIGH[2], .05, .4, .05), STEEL], ...head(HEAD, true), ...head(HIGH, false)]);
  const round = new THREE.CircleGeometry(.105, 14).rotateY(Math.PI / 2), bulb = shining(), c = document.createElement('canvas'); c.width = 640; c.height = 96; { const x = c.getContext('2d'); x.font = '700 92px Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; for (let i = 0; i < 10; i++) x.fillText(i, i * 64 + 32, 52); }
  const digits = shining({ map: new THREE.CanvasTexture(c), digits: true });
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.25, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return shining({ map: new THREE.CanvasTexture(c), add: true }); })();
  const paint = new THREE.MeshStandardMaterial({ color: 0xd9d7cf, roughness: .8, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  let made = [], posts = [], arms = [], lamps = null, nums = null, shine = null; const M = new THREE.Matrix4(), C = new THREE.Color();
  function clear() { for (const m of made) { scene.remove(m); if (m.isInstancedMesh) m.dispose(); if (m.own) m.geometry.dispose(); } for (const p of posts) g.unpost?.(p); made = []; posts = []; arms = []; }
  /** Puts them up anew, wherever net.signals has them */
  function build() {
    clear(); const at = [[], []], P = [], I = [], add = (m, own) => { m.own = own; made.push(m); scene.add(m); return m; };
    for (const s of net.signals) for (const a of s.arms) {
      const r = a.r; let i = 1; while (i < r.S.length - 1 && r.S[i] < a.s) i++; const x = r.x[i], z = r.z[i], h = r.h[i], w = r.w[i], left = q => [x - Math.sin(h) * q, z - Math.cos(h) * q]; let q = w + .55; for (let t = w + .45; t < w + 3.2; t += .25) if ((g.gap?.(...left(t)) ?? 1) > .4) { q = t; break; } // beside the lane, where nothing stands
      const [px, pz] = left(q), big = r.big === 2, y = g.level(px, pz) - .02; M.makeRotationY(h + Math.PI).setPosition(px, y, pz); at[+big].push(M.clone()); posts.push(g.post?.(px, pz, .13)); arms.push({ a, x: px, z: pz, m: M.clone(), heads: big ? [HEAD, HIGH] : [HEAD], was: '', left: -1 });
      const n = Math.max(2, Math.round(w * 2)); for (let k = 0; k < n; k++) { const o = P.length / 3; for (const [u, v] of [[0, 0], [0, 1], [1, 1], [1, 0]]) { const [bx, bz] = left(-w + 2 * w * (k + v) / n), ex = bx + Math.cos(h) * (u * .34 + .15), ez = bz - Math.sin(h) * (u * .34 + .15); P.push(ex, g.level(ex, ez) + .006, ez); } I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
    }
    at.forEach((l, k) => { if (!l.length) return; const m = add(new THREE.InstancedMesh(k ? tall : low, steel, l.length)); l.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; }); if (!arms.length) return;
    { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); G.setIndex(I); const m = add(new THREE.Mesh(G, paint), true); m.receiveShadow = true; }
    let n = 0; for (const a of arms) for (const hd of a.heads) { a.first ??= n; n += 3; void hd; } lamps = add(new THREE.InstancedMesh(round, bulb, n)); lamps.setColorAt(0, C); shine = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15).rotateY(Math.PI / 2), halo, n / 3)); shine.setColorAt(0, C); shine.renderOrder = 4; const plate = new THREE.PlaneGeometry(.19, .29).rotateY(Math.PI / 2); plate.setAttribute('digit', new THREE.InstancedBufferAttribute(new Float32Array(arms.length * 2), 1)); nums = add(new THREE.InstancedMesh(plate, digits, arms.length * 2), true); nums.setColorAt(0, C); nums.renderOrder = 3; for (const m of [lamps, shine, nums]) m.frustumCulled = false;
    arms.forEach((a, k) => { a.heads.forEach(([x, y, z], j) => { for (let i = 0; i < 3; i++) lamps.setMatrixAt(a.first + j * 3 + i, M.makeTranslation(x - .01, y + (2 - i) * LAMP, z).premultiply(a.m)); }); for (const i of [0, 1]) nums.setMatrixAt(k * 2 + i, M.makeTranslation(HEAD[0] - .012, HEAD[1] + 1.06, HEAD[2] + (i ? -.1 : .1)).premultiply(a.m)); }); // seen from +x, left is +z
  }
  /** t: seconds of the clock everybody shares */
  function step(t) {
    let any = false; arms.forEach((a, k) => {
      const [col, left] = light(a.a, t), n = Math.min(99, Math.ceil(left)); if (col !== a.was) { any = true; a.was = col; a.heads.forEach(([x, y, z], j) => { ORDER.forEach((c, i) => lamps.setColorAt(a.first + j * 3 + i, (c === col ? ON : DULL)[c])); shine.setMatrixAt(a.first / 3 + j, M.makeTranslation(x + .05, y + (2 - ORDER.indexOf(col)) * LAMP, z).premultiply(a.m)); shine.setColorAt(a.first / 3 + j, C.copy(ON[col]).multiplyScalar(.13)); }); }
      if (n !== a.left || any) { a.left = n; const d = nums.geometry.attributes.digit; d.array[k * 2] = Math.floor(n / 10); d.array[k * 2 + 1] = n % 10; d.needsUpdate = true; C.copy(ON[col]).multiplyScalar(.5); nums.setColorAt(k * 2, C); nums.setColorAt(k * 2 + 1, C); nums.instanceColor.needsUpdate = true; }
    });
    if (any) { lamps.instanceColor.needsUpdate = shine.instanceColor.needsUpdate = shine.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = nums.instanceMatrix.needsUpdate = true; }
  }
  return { build, step, arms: () => arms };
}
