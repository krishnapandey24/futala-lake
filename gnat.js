// The jet at the Air Force gate on Seminary Hills Road: a HAL Gnat (single seat), serial E261, on a pole beside the wall.
// Shape from a three-view drawing of the Gnat F.1 (scaled by its span of 6.73 m, which gives a length of 8.77 m; the real one is 8.74 m). Place, heading, tilt and pole were
// solved from the Street View picture of November 2025 and two older photographs together; the satellite view shows it at the same place. Colours and markings from Street View.
// In the drawing: p = picture points from the left (nose at 19), q = from the top (axis of the nose at 206), h = points beside the middle. Own axes: x forward, y up, z to the right-hand side.
import * as THREE from 'three';

/** pole on the map (x, z in the game), compass heading of the nose, nose up, right wing down, height of the plinth, length of the pole */
export const GNAT = { x: -449.3, z: -1112, compass: 322, up: 31.4, roll: 14.6, plinth: .73, pole: 4.0 };
const K = .01065, RAD = Math.PI / 180, ON = 465; // the pole meets the belly here
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const GREY = lin('#bcc1c6'), TOP = lin('#adb4be'), WING = lin('#d3d6d2'), HOOD = lin('#97a0ae'), LINE = lin('#5f6671'), DARK = lin('#17181a'), SHUT = lin('#7e858f'), BLUE = lin('#5b7fb8'), GRANITE = lin('#1c1c1f');
const P = (p, q, h) => [-(p - 19) * K, (206 - q) * K, h * K];
/** smooth line through points that never overshoots */
function curve(t) {
  const n = t.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((t[i + 1][1] - t[i][1]) / (t[i + 1][0] - t[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { if (x <= t[0][0]) return t[0][1]; if (x >= t[n - 1][0]) return t[n - 1][1]; let i = 0; while (x > t[i + 1][0]) i++; const w = t[i + 1][0] - t[i][0], u = (x - t[i][0]) / w, a = u * u, b = a * u; return (2 * b - 3 * a + 1) * t[i][1] + (b - 2 * a + u) * w * m[i] + (3 * a - 2 * b) * t[i + 1][1] + (b - a) * w * m[i + 1]; };
}
// round noses need fine steps at the tip: the first part is written over the root of the distance
const nose = t => { const f = curve(t.map(([p, v]) => [Math.sqrt(p - 19), v])); return p => f(Math.sqrt(Math.max(0, p - 19))); };
const body = {
  top: nose([[19, 206], [22, 201.5], [33, 196], [60, 187.5], [90, 180], [143, 171], [190, 167], [230, 165], [283, 163], [330, 161], [400, 157], [480, 153], [555, 150], [650, 150], [700, 152], [750, 157], [797, 171]]),
  low: nose([[19, 206], [22, 210], [33, 214.5], [60, 222.5], [90, 228.5], [143, 233], [190, 234.5], [230, 235], [330, 236], [480, 237.5], [600, 238.5], [650, 236], [700, 231], [750, 225], [797, 217]]),
  half: nose([[19, 0], [22, 4], [33, 9.5], [60, 17.5], [90, 24], [143, 31.5], [190, 35.5], [230, 38], [283, 39.5], [330, 42], [360, 47], [400, 54], [440, 60], [480, 63.5], [555, 63.5], [600, 59], [650, 51], [700, 43], [750, 33], [797, 22]]),
  mid: curve([[19, 206], [143, 202], [283, 199], [480, 192], [650, 192], [797, 194]]),
};
/** half width of the body at p and height q */
const wide = (p, q) => { const m = body.mid(p), u = q < m ? (m - q) / (m - body.top(p)) : (q - m) / (body.low(p) - m); return u >= 1 ? 0 : body.half(p) * Math.sqrt(1 - u * u); };

class Pile {
  constructor() { this.p = []; this.c = []; this.i = []; }
  /** rows of points; closed: the last point of a row meets the first */
  /** a skin whose outside points away from its own middle (or from `core`) */
  skin(rows, col, core) { const a = this.i.length; this.grid(rows, col); const all = core || rows.flat(), m = [0, 1, 2].map(k => all.reduce((t, v) => t + v[k], 0) / all.length), q = k => this.p.slice(k * 3, k * 3 + 3); let t = 0;
    for (let k = a; k < this.i.length; k += 3) { const [A, B, C] = [0, 1, 2].map(j => q(this.i[k + j])), u = B.map((v, j) => v - A[j]), w = C.map((v, j) => v - A[j]); t += (u[1] * w[2] - u[2] * w[1]) * (A[0] - m[0]) + (u[2] * w[0] - u[0] * w[2]) * (A[1] - m[1]) + (u[0] * w[1] - u[1] * w[0]) * (A[2] - m[2]); }
    if (t < 0) for (let k = a; k < this.i.length; k += 3) [this.i[k + 1], this.i[k + 2]] = [this.i[k + 2], this.i[k + 1]]; }
  grid(rows, col, flip = false) { const o = this.p.length / 3, k = rows[0].length; rows.forEach((r, a) => r.forEach((v, b) => { this.p.push(...v); this.c.push(...(typeof col === 'function' ? col(a, b, v) : col)); }));
    for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < k - 1; b++) { const s = o + a * k + b, t = s + k; if (flip) this.i.push(s, s + 1, t, t, s + 1, t + 1); else this.i.push(s, t, s + 1, t, t + 1, s + 1); } }
  fan(ring, col, flip = false) { const m = [0, 0, 0]; ring.forEach(v => v.forEach((a, i) => { m[i] += a / ring.length; })); this.grid([ring, ring.map(() => m)], col, flip); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), ROUND = 28;
/** closed outline: half width w, from the middle height m up to t and down to l */
const oval = (p, w, m, t, l, c = 0, e = 2) => Array.from({ length: ROUND + 1 }, (_, i) => { const a = i / ROUND * 2 * Math.PI, s = Math.sin(a), k = Math.cos(a), r = v => Math.sign(v) * Math.abs(v) ** (2 / e); return P(p, m - r(s) * (s > 0 ? m - t : l - m), c + r(k) * w); });

function airframe() {
  const k = new Pile(), g = new Pile(), at = [19, 19.6, 21, 23, 26, 30, 36, 44, 54, 68, 86, 110, 143, 190, 230, 283, 310, ...steps(330, 480, 8), 520, 555, ...steps(580, 797, 10)];
  k.skin(at.map(p => oval(p, body.half(p), body.mid(p), body.top(p), body.low(p))), (a, b) => (b / ROUND > .12 && b / ROUND < .38 ? TOP : GREY));
  // jet pipe: a pale rim, dark inside
  const pipe = r => oval(799, 20 * r, 195.5, 195.5 - 20.5 * r, 195.5 + 20.5 * r); g.grid([oval(797, body.half(797), 194, body.top(797), body.low(797)), pipe(1), pipe(.86)], LINE); g.grid([pipe(.86), pipe(.8).map(v => [v[0] + .5, v[1], v[2]])], DARK); g.fan(pipe(.8).map(v => [v[0] + .5, v[1], v[2]]), DARK);
  // back with the hood of the cockpit, running into the fin
  const top = curve([[170, 166.5], [178, 160.5], [200, 145], [222, 129.5], [240, 125.5], [270, 124], [300, 123.2], [340, 125], [400, 129.5], [460, 133.5], [520, 136], [600, 140], [650, 143], [700, 146], [750, 149.5], [800, 153], [809, 157]]),
    half = curve([[170, 5], [178, 15], [200, 23], [230, 29.5], [260, 33], [285, 34], [310, 33], [340, 29], [380, 23], [420, 18.5], [500, 16], [600, 14], [700, 11], [800, 5], [809, 1.5]]), low = curve([[170, 172], [500, 172], [700, 168], [809, 160]]);
  k.skin([170, 174, 178, 187, 200, 211, 222, 231, 240, 255, 270, 285, 295, 300, 320, 340, 370, 400, 460, 520, 600, 650, 700, 750, 800, 806, 809].map(p => oval(p, half(p), low(p), top(p), low(p) + 6, 0, 2.15)), (a, b, v) => { const p = 19 - v[0] / K, q = 206 - v[1] / K; return p > 184 && p < 296 && q < 161 ? HOOD : TOP; });
  g.fan(oval(809, half(809), low(809), top(809), low(809) + 6), TOP);
  // air intakes, closed with plates
  for (const s of [1, -1]) { const ring = (p, r = 1, x = 0) => { const c = curve([[286, 51], [330, 50.5], [400, 48], [480, 46]])(p), w = curve([[286, 12.5], [330, 13], [400, 15.5], [480, 16.5]])(p); return oval(p + x, w * r, 189, 189 - 25 * r, 189 + 25 * r, c * s, 2.7); };
    k.skin([284, 286, 300, 330, 365, 400, 440, 480].map(p => ring(Math.max(286, p), p < 286 ? .93 : 1, p < 286 ? -1 : 0)), GREY); g.grid([ring(286, .93, -1), ring(286, .84, 4)], LINE); g.fan(ring(286, .84, 4), SHUT); }
  // wings, tail planes, fin: outlines from the drawing with a symmetric profile
  const X = [0, .008, .03, .08, .18, .3, .45, .6, .75, .88, 1], T = x => 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);
  const foil = (list, thick, put, col) => { const row = (e, s) => X.map(x => put(e, e[1] + (e[2] - e[1]) * x, s * T(x) * thick * (e[2] - e[1]))); const core = list.flatMap(e => [...row(e, 1), ...row(e, -1)]); for (const s of [1, -1]) k.skin(list.map(e => row(e, s)), col, core); const e = list.at(-1); g.grid([row(e, 1), row(e, -1)], col); };
  const wq = h => 160 + (h - 40) * .083, wing = [[40, 309, 551], [63, 330, 558], [120, 383, 587], [200, 457, 628], [284, 535, 671.6], [296, 551, 678], [303, 566, 681.5], [309, 592, 684], [313, 625, 685], [315, 658, 685]];
  for (const s of [1, -1]) {
    foil(wing, .08, ([h], p, t) => P(p, wq(h) - t, h * s), WING);
    foil([[12, 653, 776], [48, 700, 797], [117, 790, 838], [122, 803, 840], [125, 818, 839.5]], .06, ([h], p, t) => P(p, 201 - t, h * s), WING);
    // gaps of the ailerons, flaps and tips
    const chord = h => { let i = 0; while (i < wing.length - 2 && h > wing[i + 1][0]) i++; const [a, b] = [wing[i], wing[i + 1]], u = (h - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
    for (const [a, b] of [[[514, 69], [586, 186]], [[514, 69], [559, 64]], [[586, 186], [621, 186]], [[586, 186], [638, 283]], [[536, 283], [671, 283]]]) for (const f of [1, -1]) { const w = .45, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w, nh = (b[0] - a[0]) / l * w;
      g.grid(steps(0, 1, 6).map(u => [1, -1].map(k => { const p = a[0] + (b[0] - a[0]) * u + nx * k, h = a[1] + (b[1] - a[1]) * u + nh * k, [c0, c1] = chord(h); return P(p, wq(h) - f * (T(Math.min(1, Math.max(0, (p - c0) / (c1 - c0)))) * .08 * (c1 - c0) + .35), h * s); })), LINE); }
  }
  foil([[152, 640, 800], [146, 655, 800.5], [140, 665, 802], [133, 673, 804.5], [42, 768, 834.5], [36, 774, 836.5], [30, 783, 838.8], [25, 797, 840], [22, 815, 839]], .055, ([q], p, t) => P(p, q, t), GREY);
  // frame of the hood, a line on each side
  for (const s of [1, -1]) for (const l of [[[186, 164], [200, 165], [240, 164.5], [275, 161], [290, 152], [296, 124.5]], [[186, 164], [204, 150], [222, 134], [224, 128.6]]]) { const f = curve(l.map((v, i) => [i, v[0]])), h = curve(l.map((v, i) => [i, v[1]]));
    g.grid(steps(0, l.length - 1, 14).map(i => [-.7, .7].map(k => { const p = f(i), q = Math.max(h(i), top(p) - .3), u = Math.min(1, (low(p) - q) / (low(p) - top(p))), w = half(p) * (1 - u ** 2.15) ** (1 / 2.15); return P(p + k, q + k * .6 - (u > .97 ? .5 : 0), (Math.max(w, 0) + .5) * s); })), LINE); }
  return [k.geo(), g.geo()];
}
/** roundel, number, flash and the small red triangle */
function marks() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 512);
  for (const [r, f] of [[120, '#d8702c'], [84, '#eceae2'], [44, '#23653f']]) { x.fillStyle = f; x.beginPath(); x.arc(128, 128, r, 0, 7); x.fill(); }
  x.fillStyle = '#2b2e35'; x.font = 'bold 190px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(620, 136); x.scale(1.05, 1); x.fillText('E261', 0, 0); x.restore();
  for (const [i, f] of ['#d2602b', '#efe9dc', '#2c6b4b'].entries()) { x.fillStyle = f; x.fillRect(16 + i * 74, 272, 74, 224); } // orange towards the tail
  x.fillStyle = '#b5332c'; x.beginPath(); x.moveTo(300, 290); x.lineTo(480, 290); x.lineTo(390, 460); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** a picture laid on the side of the plane: middle p, q, size in points, part of the canvas; deep(p, q) = half width there */
function decals() {
  const pos = [], uv = [], idx = [], N = 6;
  const lay = (p0, q0, w, h, [u0, v0, u1, v1], deep, s, shear = 0) => { const o = pos.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N - .5, b = j / N - .5, q = q0 + b * h, p = p0 + a * w - b * shear; pos.push(...P(p, q, (deep(p, q) + .6) * s));
    const u = s > 0 ? 1 - i / N : i / N; uv.push((u0 + (u1 - u0) * u) / 1024, 1 - (v0 + (v1 - v0) * j / N) / 512); } // nose to the right on the right-hand side: the canvas is turned round
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } };
  for (const s of [1, -1]) {
    lay(600, 196, 39, 39, [0, 0, 256, 256], wide, s); lay(687, 188, 49, 19, [390, 30, 850, 240], wide, s);
    lay(746, 108, 37, 30, s > 0 ? [16, 272, 238, 496] : [238, 272, 16, 496], (p, q) => 1.2 + 2.2 * Math.max(0, 1 - Math.abs(p - 745) / 55), s, -24); lay(261, 184, 18, 16, [290, 280, 490, 470], wide, s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Puts it up. level(x, z): height of the ground; ring: keeps people and vehicles off the plinth */
export function makeGnat({ scene, level, ring }) {
  const box = new THREE.Group(), ground = level(GNAT.x, GNAT.z), h = GNAT.compass * RAD, metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .12, side: THREE.DoubleSide });
  const plane = new THREE.Group(), put = (g, m, to, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  const [skin, thin] = airframe(); put(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .12 }), plane); put(thin, metal, plane, false); put(decals(), new THREE.MeshStandardMaterial({ map: marks(), alphaTest: .5, side: THREE.DoubleSide, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }), plane, false);
  plane.rotation.order = 'YZX'; plane.rotation.set(GNAT.roll * RAD, Math.PI / 2 - h, GNAT.up * RAD); // compass 0 = north = -z
  const foot = new THREE.Vector3(...P(ON, body.low(ON) - 1, 0)).applyEuler(plane.rotation); plane.position.set(-foot.x, GNAT.plinth + GNAT.pole - foot.y, -foot.z); box.add(plane);
  const s = new Pile(), rod = (r0, r1, y0, y1, col) => s.grid([[r0, y0], [r1, y1]].map(([r, y]) => Array.from({ length: 21 }, (_, i) => [Math.cos(i * Math.PI / 10) * r, y, Math.sin(i * Math.PI / 10) * r])), col, true);
  rod(.155, .155, GNAT.plinth, GNAT.plinth + GNAT.pole + .04, BLUE); rod(.155, .24, GNAT.plinth + GNAT.pole - .34, GNAT.plinth + GNAT.pole - .24, BLUE); rod(.24, .24, GNAT.plinth + GNAT.pole - .24, GNAT.plinth + GNAT.pole - .2, BLUE); rod(.24, .155, GNAT.plinth + GNAT.pole - .2, GNAT.plinth + GNAT.pole - .12, BLUE); put(s.geo(), metal, box);
  const stone = new THREE.MeshStandardMaterial({ color: new THREE.Color(...GRANITE), roughness: .28, metalness: 0 }), corners = [], c = Math.cos(Math.PI / 2 - h), q = Math.sin(Math.PI / 2 - h);
  for (const [l, w, y0, y1] of [[4.9, 2.2, -.6, .4], [4.1, 1.5, .4, GNAT.plinth]]) { const m = put(new THREE.BoxGeometry(l, y1 - y0, w), stone, box); m.position.y = (y0 + y1) / 2; m.rotation.y = Math.PI / 2 - h; }
  for (const [u, v] of [[-2.45, -1.1], [2.45, -1.1], [2.45, 1.1], [-2.45, 1.1]]) corners.push([GNAT.x + u * c + v * q, GNAT.z - u * q + v * c]);
  box.position.set(GNAT.x, ground, GNAT.z); box.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); scene.add(box); box.updateMatrixWorld(true); ring?.(corners); return box;
}
