// The Indian Air Force helicopter at Futala Lake: a Mil Mi-8 of the passenger kind, serial Z3041, on its pedestal beside the lake road. One can get in and fly it.
// Everything is modelled here in code. Sizes come from a dimensioned drawing of the Mi-8; place, heading, windows, lettering and paint from Street View (November 2025), see docs/how-we-built-it.md.
// Own axes: nose along +x, up +y, right-hand side +z, the origin on the ground under the rotor mast. In the drawing s is metres behind the tip of the nose, so x = MAST - s.
import * as THREE from 'three';
import { surface } from './look.js?423d292d';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), RAD = Math.PI / 180, MAST = 5.55;
const lin = (r, g, b) => { const c = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };
const GREY = lin(144, 148, 138), DARK = lin(44, 43, 48), STEEL = lin(92, 92, 88), BLACK = lin(22, 22, 23), RUBBER = lin(34, 33, 32), OILY = lin(48, 43, 37), RUST = lin(82, 66, 53), RIM = lin(112, 115, 107), PALE = lin(206, 208, 200);

/** Where it stands: compass heading of the nose, the pedestal, and how it is mounted. Measured, except that x follows the game's lake road, which lies 3 to 4 m west of the satellite picture here */
export const PAD = { x: 76, z: -436, compass: 118.5, square: 8, nose: -5.4 * RAD, lift: 2.37, top: 2.6, eye: 2.5 };
const HEAD = (90 - PAD.compass) * RAD, SERIAL = 'Z3041';
/** Bushes round the pedestal; called before the plants are made */
export function landmark(meta) { for (const b of [[70.2, -432.6, 2, .8, 1], [70.6, -446.5, 0, .9, 0], [73, -447.6, 2, 1.1, 2], [75.6, -448.8, 0, 1, 4], [77.8, -450, 1, 1.05, 1.4], [79.3, -452.6, 1, .95, 3.3], [74.4, -452.4, 0, 1.1, 5], [77.2, -455.8, 1, 1.1, 2.2], [79.4, -459, 0, 1.15, .6]]) meta.shrubs?.push(b); }

// ------------------------------------------------------------- shapes
/** A smooth line through points that never overshoots */
function curve(pts) {
  const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const onRoot = pts => { const f = curve(pts.map(([s, v]) => [Math.sqrt(s), v])); return s => f(Math.sqrt(Math.max(0, s))); }; // round noses need fine steps at the start
// the cabin: top line, bottom line, half width, the height of the widest place, and how square its corners are
const cab = {
  top: onRoot([[0, 1.62], [.05, 1.86], [.1, 2.02], [.25, 2.32], [.55, 2.66], [1, 2.86], [1.5, 2.98], [2.2, 3.04], [3, 3.08], [8, 3.08], [8.8, 3.03], [9.6, 2.96], [10, 2.85], [10.3, 2.62]]),
  bottom: onRoot([[0, 1.54], [.05, 1.38], [.25, 1.19], [.5, 1.08], [1, .96], [1.5, .91], [2, .9], [7.7, .9], [8.4, 1.02], [9, 1.25], [9.5, 1.58], [9.95, 2.05], [10.3, 2.56]]),
  half: onRoot([[0, .02], [.02, .27], [.1, .57], [.4, .87], [.9, 1.07], [1.7, 1.2], [2.3, 1.25], [8.2, 1.25], [8.9, 1.17], [9.5, .97], [10, .62], [10.3, .06]]),
  mid: onRoot([[0, 1.58], [.6, 1.72], [2.2, 1.95], [8, 1.95], [9.4, 2.25], [10.3, 2.6]]),
  up: onRoot([[0, 2], [.5, 2.1], [2.2, 2.7], [8, 2.7], [10.3, 2.1]]), low: onRoot([[0, 2], [.5, 2.2], [2, 3.7], [8, 3.4], [10.3, 2.1]]),
};
const arch = (w, up, n, a) => [w * Math.max(0, Math.cos(a)) ** (2 / n), up * Math.abs(Math.sin(a)) ** (2 / n) * Math.sign(a)];
const cabinRing = (s, k) => Array.from({ length: k + 1 }, (_, i) => { const a = (i / k - .5) * Math.PI, m = cab.mid(s), [l, z] = a > 0 ? arch(cab.half(s), cab.top(s) - m, cab.up(s), a) : arch(cab.half(s), m - cab.bottom(s), cab.low(s), a); return [s, l, m + z]; });
function wide(s, z) { const m = cab.mid(s), u = z > m ? (z - m) / (cab.top(s) - m) : (m - z) / (m - cab.bottom(s)); return u >= 1 ? 0 : cab.half(s) * (1 - u ** (z > m ? cab.up(s) : cab.low(s))) ** (1 / (z > m ? cab.up(s) : cab.low(s))); } // half width at this height

const TURN = 2.2; // the nose is painted round an upright axis here; behind it each side is painted flat
const S1 = 18.6, Z0 = .8, Z1 = 5.1;
const sideUV = (s, l, z, port) => { const v = (z - Z0) / (Z1 - Z0) * .5; return port ? [(s - TURN) / (S1 - TURN), .5 + v] : [(S1 - s) / (S1 - TURN), v]; };
const noseUV = (s, l, z, port) => { const a = Math.atan2(Math.max(l, 1e-4), Math.max(1e-4, TURN - s)) * (port ? 1 : -1); return [.5 + a / Math.PI * .94, (z - .85) / 2.3]; }; // as seen from in front: its left-hand side is on the right
const plain = () => [0, 0];

/** Collects triangles of one material */
class Pile {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  get at() { return this.p.length / 3; }
  add(P, N, C, U) { this.p.push(...P); this.n.push(...N); this.c.push(...C); this.u.push(...U); }
  tri(...k) { this.i.push(...k); }
  /** Both sides of a body from its half outlines: rows of [s, half width, height] from the bottom middle to the top middle */
  halves(rows, uv = plain, col = GREY, only) {
    const R = rows.length, K = rows[0].length, at = (i, j) => { if (j < 0) { const q = rows[i][-j]; return [q[0], -q[1], q[2]]; } if (j >= K) { const q = rows[i][2 * K - 2 - j]; return [q[0], -q[1], q[2]]; } return rows[i][j]; }, N = [];
    for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) { const a = at(Math.max(0, i - 1), j), b = at(Math.min(R - 1, i + 1), j), c = at(i, j - 1), d = at(i, j + 1), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; let n = [uz * vy - uy * vz, ux * vz - uz * vx, uy * vx - ux * vy]; const l = Math.hypot(...n); if (l < 1e-9) n = i < R / 2 ? [-1, 0, 0] : [1, 0, 0]; else n = n.map(v => v / l); N.push(n); }
    for (const sd of only ? [only] : [1, -1]) { const o = this.at; // 1: port
      for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) { const [s, l, z] = rows[i][j], n = N[i * K + j]; this.add([MAST - s, z, -l * sd], [-n[0], n[2], -n[1] * sd], typeof col === 'function' ? col(s, l, z) : col, uv(s, l, z, sd > 0)); }
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < K - 1; j++) { const a = o + i * K + j, b = a + K; if (sd > 0) this.tri(a, b, a + 1, b, b + 1, a + 1); else this.tri(a, a + 1, b, b, a + 1, b + 1); } }
  }
  /** Round bars, pipes and turned parts: points with a radius each; closed at the ends */
  bar(pts, r, col = GREY, k = 10, flat = 1) {
    const ps = pts.map(p => p.isVector3 ? p : V(...p)), o = this.at; let T = null; const t0 = ps.at(-1).clone().sub(ps[0]).normalize(), side = Math.abs(t0.y) < .9 ? V(0, 1, 0) : V(1, 0, 0);
    ps.forEach((p, i) => { const e = Math.min(i + 1, ps.length - 1), f = Math.max(0, i - 1), t = ps[e].clone().sub(ps[f]), way = t.clone(); if (t.lengthSq() < 1e-10) t.copy(T || t0); t.normalize(); if (T && t.dot(T) < 0) t.negate(); T = t; const a = side.clone().cross(t).normalize(), b = t.clone().cross(a), rad = m => Array.isArray(r) ? r[m] : r, q = rad(i), along = way.dot(t), dr = rad(e) - rad(f), l = Math.hypot(along, dr) || 1; // turned parts may fold back into themselves, as a pipe's mouth does
      for (let j = 0; j <= k; j++) { const w = j / k * 6.28319, d = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w) * flat), n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w) / flat).multiplyScalar(along / l || (dr ? 0 : 1)).addScaledVector(t, -dr / l).normalize(); this.add([p.x + d.x * q, p.y + d.y * q, p.z + d.z * q], [n.x, n.y, n.z], Array.isArray(col[0]) ? col[i] : col, [0, 0]); } });
    for (let i = 0; i < ps.length - 1; i++) for (let j = 0; j < k; j++) { const a = o + i * (k + 1) + j, b = a + k + 1; this.tri(a, a + 1, b, b, a + 1, b + 1); }
    for (const [i, sg] of [[0, -1], [ps.length - 1, 1]]) { const q = Array.isArray(r) ? r[i] : r; if (q < .004) continue; const t = ps[Math.min(i + 1, ps.length - 1)].clone().sub(ps[Math.max(0, i - 1)]).normalize().multiplyScalar(sg), c = this.at; const C = Array.isArray(col[0]) ? col[i] : col; for (let j = 0; j <= k; j++) { const v = o + i * (k + 1) + j; this.add(this.p.slice(v * 3, v * 3 + 3), [t.x, t.y, t.z], C, [0, 0]); } this.add(ps[i].toArray(), [t.x, t.y, t.z], C, [0, 0]); for (let j = 0; j < k; j++) sg > 0 ? this.tri(c + j, c + j + 1, c + k + 1) : this.tri(c + j + 1, c + j, c + k + 1); }
  }
  /** A box, by default level; m may turn it */
  box(x, y, z, w, h, d, col = GREY, m, uv) {
    const q = V(), nn = V(), M3 = m && new THREE.Matrix3().getNormalMatrix(m);
    for (const [n, a, b] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) { const o = this.at;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.set(x + (n[0] + a[0] * u + b[0] * v) * w / 2, y + (n[1] + a[1] * u + b[1] * v) * h / 2, z + (n[2] + a[2] * u + b[2] * v) * d / 2); nn.set(...n); if (m) { q.applyMatrix4(m); nn.applyMatrix3(M3).normalize(); } this.add(q.toArray(), nn.toArray(), col, uv ? uv(n, u, v) : [0, 0]); }
      this.tri(o, o + 1, o + 2, o, o + 2, o + 3); }
  }
  /** One sheet from a function of two numbers between 0 and 1 */
  sheet(f, a, b, col = GREY, uv = (u, v) => [u, v]) {
    const o = this.at, P = []; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) P.push(f(i / a, j / b)); const g = (i, j) => P[clamp(i, 0, a) * (b + 1) + clamp(j, 0, b)];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const n = g(i + 1, j).clone().sub(g(i - 1, j)).cross(g(i, j + 1).clone().sub(g(i, j - 1))).normalize(), p = g(i, j); this.add(p.toArray(), n.toArray(), col, uv(i / a, j / b)); }
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = o + i * (b + 1) + j, l = k + b + 1; this.tri(k, l, k + 1, l, l + 1, k + 1); }
  }
  geo(high = false) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, C = new Float32Array(n * (high ? 4 : 3)); if (high) for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) C[i * 4 + j] = Math.sqrt(this.c[i * 3 + j]); C[i * 4 + 3] = clamp((this.p[i * 3 + 1] - high(this.p[i * 3], this.p[i * 3 + 2])) / 12.75, 0, 1); } else C.set(this.c); // the materials of look.js want square roots, and the height above the ground
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, high ? 4 : 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g;
  }
}

// ------------------------------------------------------------- paint
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const picture = (c, aniso = 8) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rgb = (r, g, b, a = 1) => `rgba(${r},${g},${b},${a})`;
/** Dirt: soft blotches and streaks that run down */
function wear(x, w, h, R, n, down = 1) { for (let i = 0; i < n; i++) { const px = R() * w, py = R() * h, r = (.01 + R() * .05) * w, a = .03 + R() * .06, d = R() < .6; const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, d ? rgb(70, 72, 62, a) : rgb(205, 212, 200, a)); g.addColorStop(1, d ? rgb(70, 72, 62, 0) : rgb(205, 212, 200, 0)); x.save(); x.translate(px, py); x.scale(1, .35 + R() * .5); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }
  for (let i = 0; i < n * down; i++) { const px = R() * w, py = R() * h, l = h * (.03 + R() * .16), g = x.createLinearGradient(0, py, 0, py + l); g.addColorStop(0, rgb(66, 62, 50, .05 + R() * .12)); g.addColorStop(1, rgb(66, 62, 50, 0)); x.fillStyle = g; x.fillRect(px, py, 1 + R() * w * .0012, l); } }
const BASE = [144, 148, 138], WINDOWS = { port: [3.4, 4.32, 5.18, 5.84, 6.8], star: [2.92, 3.82, 4.76, 5.7, 6.66] }, DOOR = [2.36, 3.22, 1.03, 2.62];
function sidePaint() {
  const W = 4096, Hh = 2048, [c, x] = canvas(W, Hh), R = seeded(11), kx = W / (S1 - TURN), kz = Hh / 2 / (Z1 - Z0);
  for (const port of [true, false]) {
    x.save(); x.beginPath(); x.rect(0, port ? 0 : Hh / 2, W, Hh / 2); x.clip(); x.translate(0, port ? 0 : Hh / 2); x.fillStyle = rgb(...BASE); x.fillRect(0, 0, W, Hh / 2);
    const X = s => (port ? s - TURN : S1 - s) * kx, Y = z => (Z1 - z) * kz, m = kx, poly = (pts, fill) => { x.beginPath(); pts.forEach(([s, z], i) => i ? x.lineTo(X(s), Y(z)) : x.moveTo(X(s), Y(z))); x.closePath(); x.fillStyle = fill; x.fill(); }, rr = (s0, s1, z0, z1, r) => { x.beginPath(); x.roundRect(Math.min(X(s0), X(s1)), Y(z1), Math.abs(X(s1) - X(s0)), (z1 - z0) * kz, r * m); };
    const belly = x.createLinearGradient(0, Y(1.5), 0, Y(.85)); belly.addColorStop(0, rgb(90, 92, 82, 0)); belly.addColorStop(1, rgb(78, 80, 70, .4)); x.fillStyle = belly; x.fillRect(0, Y(1.5), W, 400); wear(x, W, Hh / 2, R, 420);
    // the dark paint behind the exhausts, over the gearbox and along the boom
    const dark = rgb(45, 44, 49), D = new Path2D(); [[4.42, 4.05], [4.36, 3.7], [4.46, 3.42], [4.72, 3.2], [5.05, 3.1], [6.05, 3.08], [6.35, 2.95], [6.62, 2.78], [7.5, 2.74], [9, 2.7], [10.3, 2.86], [14.15, 3.2], [14.15, 4.4], [7.2, 4.4], [7.0, 4.16], [6.4, 4.22], [5.6, 4.18], [4.7, 4.16]].forEach(([s, z], i) => i ? D.lineTo(X(s), Y(z)) : D.moveTo(X(s), Y(z))); D.closePath(); x.fillStyle = dark; x.fill(D);
    x.save(); x.clip(D); for (let i = 0; i < 240; i++) { const s = 4.4 + R() * 6, z = 2.8 + R() * 1.4; x.fillStyle = R() < .5 ? rgb(92, 80, 66, .05 + R() * .12) : rgb(20, 20, 24, .2); const w = (.02 + R() * .3) * m; x.fillRect(X(s), Y(z), w, (.01 + R() * .05) * m * (R() < .5 ? 1 : 4)); } x.restore();
    // plates and rivets
    x.strokeStyle = rgb(60, 66, 62, .38); x.lineWidth = 2; const seam = (a, b, c2, d) => { x.beginPath(); x.moveTo(X(a), Y(b)); x.lineTo(X(c2), Y(d)); x.stroke(); x.fillStyle = rgb(70, 76, 72, .32); const n = Math.hypot((c2 - a), d - b) / .07; for (let i = 0; i < n; i++) x.fillRect(X(a + (c2 - a) * i / n) + 6, Y(b + (d - b) * i / n) + 6, 2.4, 2.4); };
    for (const s of [2.24, 3.32, 4.98, 6.55, 7.72, 8.62, 9.32]) seam(s, .9, s, 3.06); seam(2.2, 1.12, 8.8, 1.12); seam(2.2, 2.62, 8.4, 2.62); seam(2.2, 3.06, 4.7, 3.06); for (const s of [2.75, 3.5, 3.9]) seam(s, 3.06, s, 4.25); for (const s of [10.4, 11.4, 13.4, 15, 16.2]) seam(s, 2.7, s, 3.8); seam(8.9, 1.5, 8.9, 2.6);
    x.lineWidth = 2.5; x.strokeStyle = rgb(48, 52, 50, .75); if (port) { rr(...DOOR, .13); x.stroke(); x.strokeStyle = rgb(48, 52, 50, .4); rr(1.9, 2.24, 1.45, 1.62, .03); x.stroke(); rr(1.9, 2.26, 1.74, 2.06, .06); x.stroke(); }
    x.strokeStyle = rgb(58, 62, 60, .6); rr(9.04, 9.2, 2.42, 2.62, .05); x.stroke();
    // cabin windows, the last one in a dashed black and white frame (the emergency exit)
    (port ? WINDOWS.port : WINDOWS.star).forEach((s, i) => { const z0 = 1.8, z1 = 2.29, w = .37; x.fillStyle = rgb(176, 186, 180, .55); rr(s - .025, s + w + .025, z0 - .025, z1 + .025, .07); x.fill(); const g = x.createLinearGradient(0, Y(z1), 0, Y(z0)); g.addColorStop(0, rgb(62, 58, 60)); g.addColorStop(.5, rgb(86, 76, 74)); g.addColorStop(1, rgb(70, 60, 58)); x.fillStyle = g; rr(s, s + w, z0, z1, .055); x.fill(); x.strokeStyle = rgb(46, 46, 46, .8); x.lineWidth = 2; x.stroke();
      if (i === 4) { x.save(); x.lineWidth = .035 * m; x.strokeStyle = '#d9d8d0'; rr(s - .06, s + w + .06, z0 - .06, z1 + .1, .02); x.stroke(); x.setLineDash([.045 * m, .045 * m]); x.strokeStyle = '#161616'; x.stroke(); x.restore(); } });
    // lettering
    x.fillStyle = '#121316'; x.textBaseline = 'alphabetic';
    const write = (t, s0, s1, z, font, slant = 0) => { x.save(); x.font = font; const w = x.measureText(t).width, a = Math.min(X(s0), X(s1)), b = Math.abs(X(s1) - X(s0)); x.translate(a, Y(z)); x.transform(1, 0, -slant, 1, 0, 0); x.scale(b / w, 1); x.fillText(t, 0, 0); x.restore(); };
    if (port) write('भारतीय वायु सेना', 2.66, 4.5, 2.7, `600 ${.235 * kz}px "Kohinoor Devanagari","Noto Sans Devanagari","Nirmala UI",Mangal,sans-serif`); else write('INDIAN AIR FORCE', 2.2, 4.62, 2.68, `600 ${.29 * kz}px "Arial Narrow","Helvetica Neue",Arial,sans-serif`, .2);
    // the serial on the boom: square letters made of strokes
    x.strokeStyle = '#dcdcd4'; x.lineWidth = .068 * m; x.lineCap = 'butt'; x.lineJoin = 'miter'; const G = { Z: [[0, 1, 1, 1, 0, 0, 1, 0]], 3: [[0, 1, 1, 1, 1, 0, 0, 0], [.2, .5, 1, .5]], 0: [[0, 0, 0, 1, 1, 1, 1, 0, -.12, 0]], 4: [[0, 1, 0, .42, 1, .42], [.72, 1, .72, 0]], 1: [[.02, .8, .36, 1, .36, -.09]] }, cw = .19, gap = .105, a0 = Math.min(X(11.62), X(13.02)), y0 = Y(3.19), h = .33 * kz;
    [...SERIAL].forEach((ch, i) => { for (const l of G[ch]) { x.beginPath(); for (let k = 0; k < l.length; k += 2) x[k ? 'lineTo' : 'moveTo'](a0 + (i * (cw + gap) + l[k] * cw) * m, y0 - l[k + 1] * h); x.stroke(); } });
    for (const [i, col] of [[0, '#2f6b45'], [1, '#e2e0d6'], [2, '#d0662f']].map(q => q)) poly([[14.15 + i * .17, 2.6], [14.32 + i * .17, 2.6], [14.32 + i * .17, 4], [14.15 + i * .17, 4]], col);
    // roundel
    const rx = X(7.98), ry = Y(2.24); for (const [r, col] of [[.2, '#c4502f'], [.135, '#e6e4da'], [.066, '#2c6340']]) { x.beginPath(); x.arc(rx, ry, r * m, 0, 7); x.fillStyle = col; x.fill(); }
    // soot under the exhaust, and streaks under the roof edge
    for (let i = 0; i < 70; i++) { const s = 2.3 + R() * 6.6, g = x.createLinearGradient(0, Y(3.05), 0, Y(2.2)); g.addColorStop(0, rgb(70, 66, 56, .12 * R())); g.addColorStop(1, rgb(70, 66, 56, 0)); x.fillStyle = g; x.fillRect(X(s), Y(3.05), 3 + R() * 9, .85 * kz); }
    x.restore();
  }
  return picture(c);
}
// panes of the cockpit: from, to (degrees from straight ahead), bottom, top
const PANES = [[-8.6, 8.6, 2.06, 2.68, 'u'], [10.6, 25.2, 2.04, 2.7, 'u'], [27.4, 42, 1.98, 2.66, 'o'], [47, 68.5, 1.74, 2.55, 'w'], [-10.5, 10.5, 1.52, 1.98, 'l'], [13, 39, 1.46, 1.95, 'l'], [-10, 10, 1.2, 1.47, 'l'], [13, 35, 1.19, 1.41, 'l']];
const panes = [...PANES, ...PANES.filter(p => p[0] > 0).map(([a, b, c, d, k]) => [-b, -a, c, d, k])];
/** The point on the nose in this direction and at this height, d metres inside */
function noseAt(deg, z, d = 0) { const a = Math.abs(deg) * RAD, c = Math.cos(a), q = Math.sin(a); let lo = .01, hi = TURN; for (let i = 0; i < 26; i++) { const r = (lo + hi) / 2, s = TURN - r * c; if (s > 0 && r * q < wide(s, z)) lo = r; else hi = r; } const r = lo - d; return V(MAST - TURN + r * c, z, -r * q * Math.sign(deg || 1)); }
function nosePaint(inside) {
  const W = 2048, Hh = 1024, [c, x] = canvas(W, Hh), R = seeded(5), U = deg => (.5 + deg / 180 * .94) * W, Y = z => (1 - (z - .85) / 2.3) * Hh;
  x.fillStyle = inside ? '#5f8580' : rgb(...BASE); x.fillRect(0, 0, W, Hh); if (!inside) { const g = x.createLinearGradient(0, Y(1.3), 0, Y(.9)); g.addColorStop(0, rgb(90, 90, 80, 0)); g.addColorStop(1, rgb(84, 82, 70, .4)); x.fillStyle = g; x.fillRect(0, Y(1.3), W, Hh); }
  wear(x, W, Hh, R, 90, .6);
  if (!inside) { x.fillStyle = '#121316'; for (const sd of [1, -1]) { x.save(); x.translate(U(sd * 57), Y(1.45)); x.font = `700 ${.13 / 2.3 * Hh}px "Helvetica Neue",Arial,sans-serif`; x.textAlign = 'center'; x.scale(1.02, 1); x.fillText('Z 3041', 0, 0); x.restore(); }
    x.strokeStyle = rgb(52, 56, 54, .6); x.lineWidth = 3; for (const sd of [1, -1]) { x.beginPath(); x.roundRect(U(sd > 0 ? 45 : -71), Y(2.62), Math.abs(U(71) - U(45)), Y(1.66) - Y(2.62), 16); x.stroke(); } x.strokeStyle = rgb(60, 64, 62, .35); x.beginPath(); x.moveTo(0, Y(2.0)); x.lineTo(U(-71), Y(2.0)); x.moveTo(W, Y(2.0)); x.lineTo(U(71), Y(2.0)); x.stroke(); }
  for (const [a, b, z0, z1, k] of panes) { const r = k === 'w' ? 26 : k === 'l' ? 44 : 30, box = d => { x.beginPath(); x.roundRect(U(a) - d, Y(z1) - d, U(b) - U(a) + 2 * d, Y(z0) - Y(z1) + 2 * d, r); }; x.strokeStyle = inside ? '#2e3a38' : rgb(186, 194, 187); x.lineWidth = inside ? 8 : 12; box(2); x.stroke(); if (!inside) { x.strokeStyle = rgb(44, 40, 38, .8); x.lineWidth = 4; box(0); x.stroke(); } x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; box(0); x.fill(); x.globalCompositeOperation = 'source-over'; }
  return picture(c);
}
/** Cockpit glass as it is there: brown covers behind it, most of them with level slats */
function glassPaint() {
  const [c, x] = canvas(512, 256), R = seeded(3); for (const [i, a, b, slats] of [[0, [44, 41, 43], [62, 54, 51], .2], [1, [72, 45, 38], [96, 60, 48], .8]]) { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, rgb(...a)); g.addColorStop(1, rgb(...b)); x.fillStyle = g; x.fillRect(i * 256, 0, 256, 256); for (let y = 0; y < 256; y += 11 + R() * 16) { x.fillStyle = rgb(196, 160, 138, .22 * slats * (.5 + R())); x.fillRect(i * 256, y + R() * 5, 256, 2 + R() * 3); x.fillStyle = rgb(20, 12, 10, .22 * slats); x.fillRect(i * 256, y + 8, 256, 4); } }
  return picture(c, 4);
}

// ------------------------------------------------------------- the machine
/** fine: 1 close by, 0 far away. Returns what hangs together by material */
function airframe(fine) {
  const skin = new Pile(), nose = new Pile(), part = new Pile(), glass = new Pile(), K = fine ? 30 : 12, k = fine ? 14 : 7;
  { const rows = []; for (let i = 0, n = fine ? 34 : 12; i <= n; i++) rows.push(cabinRing(Math.max(.0004, TURN * (i / n) ** 2), K)); nose.halves(rows, noseUV); }
  { const at = fine ? [TURN, 2.4, 2.8, 3.4, 4.2, 5, 6, 7, 7.7, 8, 8.3, 8.6, 8.9, 9.15, 9.4, 9.6, 9.78, 9.93, 10.06, 10.16, 10.23, 10.28, 10.3] : [TURN, 3, 7.7, 8.4, 9, 9.5, 9.9, 10.2, 10.3]; skin.halves(at.map(s => cabinRing(s, K)), sideUV); }
  // engine housing: two round intakes in front, a step up with the fan opening, then falling away into the tail boom
  const cowl = (list, uv, kk = K / 2) => skin.halves(list.map(([s, w, top, n = 2.3, base = 2.86]) => Array.from({ length: kk + 1 }, (_, i) => { const a = i / kk * Math.PI / 2, [l, z] = arch(w, top - base, n, a); return [s, l, base + z]; })), uv);
  cowl([[2.86, .3, 3.3], [2.9, .5, 3.5], [2.98, .64, 3.64, 2.5], [3.2, .78, 3.74, 2.8], [3.7, .87, 3.82, 2.8], [4.1, .9, 3.84, 2.8]], sideUV);
  const hump = curve([[3.72, 4.18], [3.9, 4.25], [4.4, 4.29], [5.2, 4.3], [5.9, 4.27], [6.5, 4.18], [7, 4.05], [7.45, 3.9], [7.8, 3.78], [8.3, 3.74]]); cowl((fine ? [3.72, 3.8, 3.95, 4.3, 4.8, 5.3, 5.8, 6.2, 6.6, 7, 7.3, 7.6, 7.9, 8.3] : [3.72, 4.3, 5.8, 6.6, 7.3, 8.3]).map(s => [s, mix(.93, .62, clamp((s - 6) / 2.3, 0, 1) ** 1.4), hump(s), 2.25, 2.8]), sideUV);
  const pipe = (P, r, inner, col, dark) => { part.bar(P, r, col, k * 2); };
  for (const sd of [1, -1]) { // intakes: a drum with a rounded lip, dark inside with a pointed hub
    const X = s => MAST - s, z = -.31 * sd, y = 3.42, R0 = [[4.0, .3], [2.7, .305], [2.52, .31], [2.43, .305], [2.37, .28], [2.355, .25], [2.375, .215], [2.45, .195], [2.7, .19]]; part.bar(R0.map(([s]) => [X(s), y, z]), R0.map(q => q[1]), R0.map(([s], i) => i > 6 ? lin(30, 30, 29) : i > 3 ? lin(172, 176, 166) : GREY), k * 2);
    part.bar([[X(2.66), y, z], [X(2.655), y, z]], [.195, .195], lin(14, 14, 15), k * 2); part.bar([[X(2.66), y, z], [X(2.58), y, z], [X(2.51), y, z]], [.085, .065, .01], lin(40, 40, 39), k); }
  // the opening of the oil cooler's fan above them
  { const E = [[3.98, .42], [3.74, .43], [3.66, .42], [3.62, .385], [3.64, .33], [3.74, .3], [3.9, .29]]; part.bar(E.map(([s]) => [MAST - s, 4.0, 0]), E.map(q => q[1]), E.map((_, i) => i > 4 ? lin(24, 24, 24) : i > 1 ? lin(180, 184, 176) : GREY), k * 2, .62); part.bar([[MAST - 3.86, 4, 0], [MAST - 3.85, 4, 0]], [.3, .3], lin(12, 12, 13), k * 2, .62); }
  // exhausts, one each side: an oval mouth, rusty
  for (const sd of [1, -1]) { const P = [[4.62, .45], [4.68, .72], [4.78, .93], [4.86, 1.03], [4.88, 1.05], [4.82, .92], [4.76, .76]], r = [.31, .33, .335, .33, .305, .29, .27], out = sd > 0 ? lin(62, 54, 50) : lin(104, 82, 70); part.bar(P.map(([s, l]) => [MAST - s, 3.62 + (l - .45) * .06, -l * sd]), r, r.map((_, i) => i > 4 ? lin(16, 14, 13) : out), k * 2); part.bar([[MAST - 4.77, 3.64, -.77 * sd], [MAST - 4.77, 3.64, -.78 * sd]], .28, BLACK, k * 2); }
  // tail boom, tail pylon, stabiliser
  const bTop = curve([[7.6, 3.74], [9, 3.74], [13, 3.66], [16.6, 3.63], [17.5, 3.6]]), bLow = curve([[7.6, 2.5], [10, 2.68], [13, 2.92], [16.2, 3.1], [17, 3.17], [17.5, 3.3]]), bHalf = curve([[7.6, .62], [9, .58], [13, .42], [16.5, .27], [17.2, .2], [17.5, .06]]);
  skin.halves((fine ? [7.6, 8.4, 9.2, 10, 11, 12, 13, 14, 15, 16, 16.6, 17, 17.25, 17.42, 17.5] : [7.6, 10, 13, 16.5, 17.2, 17.5]).map(s => Array.from({ length: K / 2 + 1 }, (_, i) => { const a = (i / (K / 2) - .5) * Math.PI, m = (bTop(s) + bLow(s)) / 2, [l, z] = arch(bHalf(s), (bTop(s) - bLow(s)) / 2, 2.1, a); return [s, l, m + z]; })), sideUV);
  { // the pylon leans back: its front and rear edge at each height; across, a wing shape
    const F = curve([[3.4, 16.5], [3.7, 16.95], [4.2, 17.48], [4.75, 17.98], [5.02, 18.2]]), B = curve([[3.4, 17.45], [3.7, 17.72], [4.2, 18.12], [4.75, 18.5], [5.02, 18.58]]), T = curve([[3.4, .17], [4.2, .12], [4.9, .11], [5.02, .06]]), n = fine ? 12 : 5, kk = fine ? 14 : 6;
    for (const sd of [1, -1]) { const o = skin.at; for (let i = 0; i <= n; i++) { const z = mix(3.4, 5.02, i / n), a = F(z), b = B(z); for (let j = 0; j <= kk; j++) { const u = (1 - Math.cos(j / kk * Math.PI)) / 2, t = T(z) * 2.6 * (.55 * Math.sqrt(u) - .25 * u - .33 * u * u + .03 * u ** 3) / .42, s = mix(a, b, u), dn = u < .02 ? -1 : -(.27 / Math.sqrt(u + .01) - .25 - .66 * u) * .35; const q = Math.hypot(dn, 1); skin.add([MAST - s, z, -Math.max(0, t) * sd], [-dn / q * (u < .02 ? 1 : 1), 0, -(u < .02 ? 0 : 1) / q * sd], GREY, sideUV(s, 0, z, sd > 0)); } } for (let i = 0; i < n; i++) for (let j = 0; j < kk; j++) { const a = o + i * (kk + 1) + j, b = a + kk + 1; if (sd > 0) skin.tri(a, a + 1, b, b, a + 1, b + 1); else skin.tri(a, b, a + 1, b, b + 1, a + 1); } }
    part.bar([[MAST - 18.05, 5.02, 0], [MAST - 18.45, 5.05, 0], [MAST - 18.62, 5.0, 0]], [.1, .13, .06], lin(196, 200, 192), k); part.bar([[MAST - 18.3, 4.92, -.13], [MAST - 18.3, 4.92, .2], [MAST - 18.3, 4.92, .46]], [.12, .15, .09], lin(150, 152, 146), k); part.bar([[MAST - 18.52, 5.12, 0], [MAST - 18.52, 5.2, 0]], [.035, .03], lin(150, 40, 30), 8); }
  for (const sd of [1, -1]) { const wing = (u, v) => { const s = mix(15.72, 16.42, u) + v * .16 * (1 - u), t = .055 * Math.sin(Math.PI * Math.sqrt(u)) * (1 - .5 * v); return [s, mix(.18, 1.62, v), t]; }; for (const up of [1, -1]) part.sheet((u, v) => { const [s, l, t] = wing(up * sd > 0 ? u : 1 - u, v); return V(MAST - s, 3.44 + t * up, -l * sd); }, fine ? 10 : 3, 2, GREY); part.box(MAST - 16.12, 3.44, -1.62 * sd, .56, .03, .02); }
  const p = (s, z, l) => V(MAST - s, z, -l);
  for (const l of [.24, -.24]) part.bar([p(15.55, 3.12, l), p(16.28, 2.23, 0)], .022, STEEL, 6); part.bar([p(16.35, 3.1, 0), p(16.28, 2.2, 0)], .03, STEEL, 6); part.bar([p(16.18, 2.2, 0), p(16.42, 2.18, 0)], .035, STEEL, 6);
  // fuel tanks along both sides; at the front of the right-hand one sits the cabin heater with its round mouth
  const tank = (l, list, col) => { part.bar(list.map(([s]) => p(s, 1.4, l)), list.map(q => q[1]), col || GREY, k * 2); };
  tank(1.52, [[3.98, .02], [4.0, .1], [4.06, .19], [4.16, .255], [4.32, .3], [4.5, .315], [7.0, .315], [7.2, .3], [7.36, .24], [7.46, .15], [7.5, .03]]); tank(-1.52, [[3.55, .315], [7.0, .315], [7.2, .3], [7.36, .24], [7.46, .15], [7.5, .03]]);
  { const h = [[3.75, .335], [2.9, .335], [2.62, .32], [2.4, .27], [2.28, .21], [2.24, .17], [2.27, .135], [2.5, .12]]; part.bar(h.map(([s]) => p(s, 1.43, -1.5)), h.map(q => q[1]), h.map((_, i) => i > 6 ? lin(18, 18, 18) : i > 2 ? lin(156, 160, 152) : lin(134, 144, 142)), k * 2); part.bar([p(2.49, 1.43, -1.5), p(2.48, 1.43, -1.5)], .125, BLACK, k); }
  if (fine) for (const [l, a] of [[1.52, [4.72, 5.36, 6.02, 6.66]], [-1.52, [4.1, 4.72, 5.36, 6.02, 6.66]]]) for (const s of a) { part.bar([p(s - .022, 1.4, l), p(s + .022, 1.4, l)], .328, lin(108, 114, 106), 28); part.box(MAST - s, 1.62, -l - .26 * Math.sign(l), .05, .14, .04, STEEL); }
  part.bar([p(7.3, 1.12, .95), p(7.75, 1.1, .95)], [.12, .05], GREY, 8); part.bar([p(7.3, 1.12, -.95), p(7.75, 1.1, -.95)], [.12, .05], GREY, 8);
  // main wheels: a long shock leg from the bracket under the roof edge, two braces from the belly
  for (const sd of [1, -1]) { const hub = p(6.68, .53, 2.24 * sd), top = p(6.52, 2.7, 1.3 * sd), at = (t, o = 0) => top.clone().lerp(hub, t).add(V(0, o, 0));
    part.bar([top, at(.4), at(.42), at(.93)], [.062, .062, .045, .045], RIM, k); part.bar([at(.02), at(.38)], .078, lin(150, 155, 146), k); for (const [s, z] of [[5.35, .98], [7.35, .98]]) part.bar([p(s, z, .62 * sd), hub.clone().add(V(0, .06, .16 * sd))], .038, lin(44, 44, 44), 8);
    part.bar([hub.clone().add(V(0, .08, .3 * sd)), hub], .07, STEEL, k); part.box(MAST - 6.95, 2.78, -1.36 * sd, 1.32, .055, .36, lin(160, 165, 156)); part.box(MAST - 6.95, 2.835, -1.33 * sd, 1.2, .05, .3, lin(48, 46, 46)); }
  if (fine) { // small things: probes at the chin, wipers, steps, lamps, aerials
    for (const sd of [1, -1]) { part.bar([p(.62, 1.12, .55 * sd), p(.5, .82, .66 * sd)], .022, PALE, 6); part.bar([p(.68, .8, .66 * sd), p(.32, .79, .67 * sd)], [.018, .028], PALE, 6); }
    { const q = noseAt(43.5, 1.55); part.bar([q.clone(), q.clone().add(V(.02, 0, -.05))], [.028, .02], lin(170, 40, 34), 8); } part.bar([p(2.1, 2.98, .0), p(2.12, 3.06, 0)], [.04, .03], lin(150, 42, 34), 8);
    part.bar([p(9.1, 3.72, 0), p(9.12, 4.15, 0)], [.012, .006], STEEL, 5); part.bar([p(3.2, .92, 0), p(3.3, .72, 0)], [.05, .02], STEEL, 6); for (const s of [5.9, 7.9, 9]) part.box(MAST - s, .88 + (s > 8 ? .35 : 0), 0, .3, .05, .12, STEEL);
    part.box(MAST - 2.52, 1.75, -1.262, .1, .03, .03, BLACK); part.box(MAST - 7.55, 1.62, -1.24, .22, .07, .05, GREY); }
  // glass of the cockpit
  for (const [a, b, z0, z1, kind] of panes) { const i = kind === 'l' || kind === 'o' || kind === 'w' ? 1 : 0; glass.sheet((u, v) => noseAt(mix(a - .7, b + .7, u), mix(z0 - .03, z1 + .03, v), .012), fine ? 9 : 2, fine ? 6 : 2, [1, 1, 1], (u, v) => [(i + clamp(u, .02, .98)) / 2, v]); }
  return { skin: skin.geo(), nose: nose.geo(), part: part.geo(), glass: glass.geo() };
}
function wheel(r, w, fine) { // axis along z
  const g = new Pile(), k = fine ? 26 : 12, T = [[-w / 2, r * .62], [-w / 2, r * .86], [-w * .34, r * .97], [-w * .12, r], [w * .12, r], [w * .34, r * .97], [w / 2, r * .86], [w / 2, r * .62]]; g.bar(T.map(([z]) => [0, 0, z]), T.map(q => q[1]), RUBBER, k); for (const sd of [1, -1]) { g.bar([[0, 0, sd * (w / 2 - .02)], [0, 0, sd * (w / 2 + .006)], [0, 0, sd * (w / 2 - .03)]].map(q => q), [r * .6, r * .55, r * .4], RIM, k); g.bar([[0, 0, sd * (w / 2 - .05)], [0, 0, sd * (w / 2 + .035)]], r * .17, lin(120, 122, 114), 10); } return g.geo();
}
const REACH = 9.25; // The blades there measure about 9.2 m from the mast in Street View and in both satellite pictures; a Mi-8 in service has 10.65 m
function blade(fine) { // along +x from the mast, front edge at +z (it turns clockwise seen from above), hanging a little
  const g = new Pile(), n = fine ? 18 : 6, top = lin(150, 152, 143), low = lin(116, 118, 107), sag = r => -.34 * (r / REACH) ** 2.2, edge = (r, u) => { const c = .52, z = .15 - u * c, t = .064 * 2.6 * (.55 * Math.sqrt(u) - .25 * u - .33 * u * u + .03 * u ** 3) / .42 * .5, w = .1 * (.7 - r / REACH); return [z, t, w]; };
  const R = Array.from({ length: n + 1 }, (_, i) => mix(2.02, REACH, i / n)), kk = fine ? 9 : 3; for (const up of [1, -1]) g.sheet((a, b) => { const r = mix(2.02, REACH, a), [z, t, w] = edge(r, up > 0 ? b : 1 - b); return V(r, sag(r) + up * Math.max(.002, t) + z * w, z); }, n, kk, up > 0 ? top : low);
  for (const [r, sg, c] of [[REACH, 1, lin(190, 188, 172)], [2.02, -1, low]]) { const o = g.at; for (let j = 0; j <= kk; j++) for (const up of [1, -1]) { const [z, t, w] = edge(r, j / kk); g.add([r, sag(r) + up * Math.max(.002, t) + z * w, z], [sg, 0, 0], c, [0, 0]); } for (let j = 0; j < kk; j++) { const a = o + j * 2; sg > 0 ? g.tri(a, a + 1, a + 2, a + 1, a + 3, a + 2) : g.tri(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  g.bar([[1.1, 0, .02], [1.5, sag(1.5), .02], [2.12, sag(2.1), .0]], [.075, .07, .1], lin(128, 130, 122), 8, .62); g.bar([[.62, 0, 0], [.7, 0, 0], [.72, 0, 0], [1.1, 0, 0], [1.12, 0, 0], [1.2, 0, 0]], [.1, .1, .078, .078, .11, .11], [OILY, OILY, RUST, RUST, STEEL, STEEL], fine ? 12 : 6); if (fine) { g.box(.9, .02, .16, .1, .06, .24, OILY); g.bar([[.66, .12, -.1], [.98, .12, -.1]], .05, RUST, 8); g.bar([[.8, .13, .06], [1.06, .13, .06]], .03, lin(150, 150, 140), 6); }
  return g.geo();
}
function hubParts(fine) {
  const g = new Pile(), k = fine ? 18 : 8; g.bar([[0, -.62, 0], [0, -.4, 0], [0, -.38, 0], [0, -.18, 0], [0, -.17, 0], [0, .12, 0], [0, .14, 0], [0, .24, 0], [0, .3, 0]], [.13, .13, .2, .2, .27, .27, .19, .17, .1], [STEEL, STEEL, OILY, OILY, OILY, lin(74, 60, 44), RUST, RUST, STEEL], k); g.bar([[0, -.5, 0], [0, -.42, 0]], .36, lin(66, 62, 54), k);
  for (let i = 0; i < 5; i++) { const a = i * 72 * RAD, d = (r, y, w = 0) => V(r * Math.cos(a) - w * Math.sin(a), y, -r * Math.sin(a) - w * Math.cos(a)); g.bar([d(.18, 0), d(.6, 0)], .085, OILY, fine ? 10 : 5); if (!fine) continue; g.bar([d(.46, -.13), d(.46, .15)], .065, STEEL, 8); g.bar([d(.5, .06, -.14), d(.5, .06, .14)], .07, RUST, 8); g.bar([d(.16, .17, -.2), d(.52, .15, -.2)], .055, lin(98, 84, 60), 8); g.bar([d(.36, -.44, .22), d(.86, .0, .24)], .018, PALE, 6); }
  return g.geo();
}
function tailRotor(fine) { const g = new Pile(); g.bar([[0, 0, -.12], [0, 0, .1], [0, 0, .14]], [.09, .1, .04], STEEL, 10); for (let i = 0; i < 3; i++) { const a = (i * 120 + 97) * RAD, c = Math.cos(a), s = Math.sin(a), at = (r, w, z) => V(r * c - w * s, r * s + w * c, z); g.bar([at(.06, 0, 0), at(.42, 0, 0)], .042, lin(120, 120, 112), 8); for (const up of [1, -1]) for (const [r0, r1, col] of [[.4, 1.72, lin(152, 156, 148)], [1.72, 1.9, lin(176, 72, 44)], [1.9, 1.95, lin(152, 156, 148)]]) g.sheet((u, v) => { const q = up > 0 ? v : 1 - v, w = mix(.13, -.14, q); return at(mix(r0, r1, u), w, up * .02 * Math.sin(Math.PI * Math.sqrt(q)) + w * .18); }, fine ? 3 : 1, fine ? 6 : 2, col); } return g.geo(); }

/** What one sees from the pilot's seat. Not visible from outside at the lake: the usual lay-out of a Mi-8, simplified */
function cockpit(mats) {
  const g = new Pile(), box = new THREE.Group(), p = (s, z, l) => V(MAST - s, z, -l), TEAL = lin(92, 128, 122), DIM = lin(40, 50, 50), SEAT = lin(62, 66, 56);
  { const n = new Pile(), rows = []; for (let i = 0; i <= 34; i++) rows.push(cabinRing(Math.max(.0004, TURN * (i / 34) ** 2), 30).map(([s, l, z]) => { const m = cab.mid(s); return [s + .02, l * .985, m + (z - m) * .985]; })); n.halves(rows, noseUV, [1, 1, 1]); const m = new THREE.Mesh(n.geo(), new THREE.MeshStandardMaterial({ map: nosePaint(true), alphaTest: .5, side: THREE.BackSide, roughness: .85 })); m.receiveShadow = true; box.add(m); }
  { const n = new Pile(); n.halves([TURN, 2.75].map(s => cabinRing(s, 24).map(([a, l, z]) => [a, l * .98, z])), plain, TEAL); const m = new THREE.Mesh(n.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.BackSide, roughness: .9 })); m.receiveShadow = true; box.add(m); }
  g.box(MAST - 2.72, 1.95, 0, .04, 2.2, 2.4, lin(100, 134, 128)); g.box(MAST - 2.69, 1.85, 0, .03, 1.7, .66, lin(70, 88, 84)); g.box(MAST - 1.75, 1.1, 0, 1.9, .05, 1.9, DIM);
  for (const l of [.52, -.52]) { g.box(MAST - 1.98, 1.42, -l, .5, .12, .48, SEAT); g.box(MAST - 2.24, 1.8, -l, .12, .78, .46, SEAT, new THREE.Matrix4()); g.box(MAST - 2.25, 2.28, -l, .09, .2, .28, SEAT); g.box(MAST - 1.98, 1.25, -l, .34, .3, .34, DIM);
    g.bar([p(1.42, 1.1, l), p(1.4, 1.5, l), p(1.5, 1.86, l)], [.022, .02, .018], BLACK, 8); g.bar([p(1.5, 1.84, l), p(1.53, 1.98, l)], [.027, .024], BLACK, 8); g.bar([p(2.1, 1.2, l + .33), p(1.72, 1.52, l + .33)], .018, STEEL, 8); g.bar([p(1.74, 1.5, l + .33), p(1.64, 1.59, l + .33)], .028, BLACK, 8); for (const d of [.13, -.13]) g.box(MAST - .92, 1.24, -l - d, .04, .16, .1, STEEL); }
  // two instrument boards with a gap between them, through which one sees the lower glass
  const [c, x] = canvas(1024, 512), dial = (a, b, r, k) => { x.fillStyle = '#0b0c0d'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = '#8b9490'; x.lineWidth = 3; x.stroke(); x.strokeStyle = '#e8e6da'; x.lineWidth = 2; for (let i = 0; i < 20; i++) { const w = i / 20 * 6.283 + .5, l = i % 5 ? .86 : .74; x.beginPath(); x.moveTo(a + Math.cos(w) * r * .95, b + Math.sin(w) * r * .95); x.lineTo(a + Math.cos(w) * r * l, b + Math.sin(w) * r * l); x.stroke(); } if (k === 1) { x.save(); x.beginPath(); x.arc(a, b, r * .7, 0, 7); x.clip(); x.fillStyle = '#4d83a8'; x.fillRect(a - r, b - r, 2 * r, r); x.fillStyle = '#6d5236'; x.fillRect(a - r, b, 2 * r, r); x.restore(); } x.strokeStyle = '#f4f2e8'; x.lineWidth = 4; const w = k * 1.7 + 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(w) * r * .66, b + Math.sin(w) * r * .66); x.stroke(); };
  x.fillStyle = '#3c5654'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = '#24312f'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 502); [[120, 130, 78], [310, 130, 92, 1], [505, 130, 78, 2], [120, 330, 78, 3], [310, 345, 84, 4], [505, 330, 78, 5], [680, 110, 56, 6], [810, 110, 56, 7], [940, 110, 56, 8], [680, 250, 56, 9], [810, 250, 56, 3], [940, 250, 56, 5], [680, 390, 56, 2], [810, 390, 56, 4]].forEach(([a, b, r, k = 0]) => dial(a, b, r, k)); for (let i = 0; i < 9; i++) { x.fillStyle = i % 4 === 1 ? '#a53b2c' : '#c9b56a'; x.fillRect(900 + i % 3 * 34, 350 + Math.floor(i / 3) * 40, 20, 20); }
  const face = new THREE.MeshStandardMaterial({ map: picture(c, 4), roughness: .7 }); for (const l of [.6, -.6]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.78, .42), face); m.position.copy(p(1.04, 1.76, l)); m.rotation.set(0, -Math.PI / 2, 0); m.rotateX(-.22); m.receiveShadow = true; box.add(m); g.box(MAST - .84, 1.74, -l, .1, .4, .8, DIM); g.box(MAST - .9, 2.0, -l, .32, .03, .86, lin(30, 34, 34)); }
  g.box(MAST - 1.05, 1.38, 0, .5, .5, .34, DIM); g.box(MAST - 1.55, 2.9, 0, .75, .1, .62, lin(74, 100, 96)); for (let i = 0; i < 18; i++) g.box(MAST - 1.32 - (i % 6) * .09, 2.835, -.2 + Math.floor(i / 6) * .2, .025, .05, .025, i % 7 === 2 ? lin(170, 60, 40) : PALE);
  g.bar([p(.6, 2.6, 0), p(.62, 2.5, 0)], .01, BLACK, 6); g.bar([p(.6, 2.47, 0), p(.67, 2.47, 0)], [.035, .035], BLACK, 14); // the small compass on the middle post
  const m = new THREE.Mesh(g.geo(), mats.part); m.receiveShadow = true; box.add(m); return box;
}

// ------------------------------------------------------------- pedestal, railing, fence, board, wall
function emblem(kind) {
  const [c, x] = canvas(512, 1152); const W = 512; x.fillStyle = '#3f86bd'; x.fillRect(0, 0, 512, 1152); const y1 = 330; x.fillStyle = '#d98436'; x.fillRect(0, 0, W, 118); x.fillStyle = '#e4e2da'; x.fillRect(0, 118, W, 112); x.fillStyle = '#356b45'; x.fillRect(0, 230, W, y1 - 230);
  x.strokeStyle = '#23365e'; x.lineWidth = 7; x.beginPath(); x.arc(256, 174, 42, 0, 7); x.stroke(); x.lineWidth = 2.5; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.beginPath(); x.moveTo(256, 174); x.lineTo(256 + Math.cos(a) * 42, 174 + Math.sin(a) * 42); x.stroke(); }
  const lions = (cx, y, k, col, dk) => { x.save(); x.translate(cx, y); x.scale(k, k); x.fillStyle = col; const head = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }; x.fillRect(-58, 96, 116, 16); x.fillRect(-66, 112, 132, 30); x.beginPath(); x.moveTo(-54, 142); x.bezierCurveTo(-78, 180, -58, 210, -44, 214); x.lineTo(44, 214); x.bezierCurveTo(58, 210, 78, 180, 54, 142); x.fill(); // abacus and bell
    x.beginPath(); x.moveTo(-34, 96); x.lineTo(-38, 20); x.quadraticCurveTo(0, -20, 38, 20); x.lineTo(34, 96); x.fill(); for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * 24, 96); x.lineTo(sd * 26, 10); x.quadraticCurveTo(sd * 66, 0, sd * 62, 44); x.lineTo(sd * 54, 96); x.fill(); head(sd * 50, -4, 25); } head(0, -18, 34); x.fillStyle = dk; for (const e of [-11, 11]) { x.beginPath(); x.arc(e, -24, 4.5, 0, 7); x.fill(); } x.fillRect(-3, -16, 6, 12); x.fillRect(-13, 0, 26, 4); x.beginPath(); x.arc(0, 127, 11, 0, 7); x.fill(); for (const sd of [-1, 1]) { x.fillRect(sd * 40 - 12, 120, 24, 12); x.fillRect(sd * 15 - 2, 40, 4, 56); } x.restore(); };
  if (kind === 'air') { lions(256, 440, .95, '#d3a24a', '#5f3f15'); x.save(); x.translate(256, 800); x.strokeStyle = '#5fa0cf'; x.lineWidth = 16; x.beginPath(); x.arc(0, 12, 88, 0, 7); x.stroke(); x.fillStyle = '#c9893c'; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * 18, 0); x.bezierCurveTo(sd * 80, -78, sd * 150, -70, sd * 212, -46); x.bezierCurveTo(sd * 188, -10, sd * 160, 6, sd * 140, 14); x.bezierCurveTo(sd * 110, 34, sd * 70, 44, sd * 18, 40); x.fill(); x.strokeStyle = '#6d431a'; x.lineWidth = 5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(sd * (44 + i * 26), 26 - i * 6); x.lineTo(sd * (70 + i * 27), -34 - i * 3); x.stroke(); } } x.fillStyle = '#d9a653'; x.beginPath(); x.ellipse(0, 26, 30, 62, 0, 0, 7); x.fill(); x.beginPath(); x.arc(8, -44, 22, 0, 7); x.fill(); x.fillStyle = '#7a4a1b'; x.beginPath(); x.moveTo(26, -48); x.lineTo(48, -36); x.lineTo(26, -32); x.fill(); x.fillRect(-26, 78, 52, 26); x.restore(); x.fillStyle = '#c99b48'; x.beginPath(); x.moveTo(110, 930); x.quadraticCurveTo(256, 996, 402, 930); x.lineTo(396, 972); x.quadraticCurveTo(256, 1040, 116, 972); x.fill(); }
  else if (kind === 'army') { x.save(); x.translate(256, 700); x.strokeStyle = '#2a2220'; x.lineCap = 'round'; for (const sd of [-1, 1]) { x.lineWidth = 20; x.beginPath(); x.moveTo(sd * 158, 190); x.quadraticCurveTo(sd * 20, 60, sd * -150, -150); x.stroke(); x.lineWidth = 12; x.beginPath(); x.moveTo(sd * 96, 176); x.quadraticCurveTo(sd * 150, 168, sd * 142, 110); x.stroke(); } x.restore(); lions(256, 520, 1.15, '#3a2c22', '#8f6a3a'); }
  else { lions(256, 440, .85, '#4a3a24', '#b08a4a'); x.save(); x.translate(256, 800); x.strokeStyle = '#3a2c20'; x.lineWidth = 26; x.beginPath(); x.moveTo(0, -120); x.lineTo(0, 130); x.stroke(); x.beginPath(); x.arc(0, 30, 108, .25, 2.9); x.stroke(); x.lineWidth = 18; x.beginPath(); x.moveTo(-70, -74); x.lineTo(70, -74); x.stroke(); x.beginPath(); x.arc(0, -146, 24, 0, 7); x.stroke(); x.restore(); }
  x.strokeStyle = '#0f1012'; x.lineWidth = 34; x.strokeRect(10, 10, 492, 1132); return picture(c);
}
function leaves() { // the cut-out steel panels along the footpath: large split leaves
  const [c, x] = canvas(1024, 384), R = seeded(23); x.fillStyle = '#2f5a48'; x.fillRect(0, 0, 1024, 384); for (let i = 0; i < 60; i++) { x.fillStyle = R() < .5 ? rgb(38, 84, 60, .6) : rgb(24, 52, 48, .7); x.beginPath(); x.ellipse(R() * 1024, R() * 384, 20 + R() * 50, 14 + R() * 24, R() * 3, 0, 7); x.fill(); }
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { x.beginPath(); x.ellipse(R() * 1024, R() * 384, 6 + R() * 16, 3 + R() * 7, R() * 3, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over';
  const leaf = (px, py, l, a, v) => { // a broad heart with deep slits between its ribs
    const [d, y] = canvas(256, 256), g = y.createRadialGradient(128, 130, 10, 128, 130, 125); g.addColorStop(0, rgb(142 * v, 178 * v, 100 * v)); g.addColorStop(.6, rgb(98 * v, 146 * v, 74 * v)); g.addColorStop(1, rgb(70 * v, 116 * v, 60 * v)); y.fillStyle = g; y.beginPath(); y.moveTo(128, 40); for (const sd of [1, -1]) { y.moveTo(128, 46); y.bezierCurveTo(128 + sd * 40, 4, 128 + sd * 126, 40, 128 + sd * 112, 130); y.bezierCurveTo(128 + sd * 100, 196, 128 + sd * 44, 226, 128, 252); } y.fill();
    y.globalCompositeOperation = 'destination-out'; y.lineCap = 'round'; const rib = (sd, i, f) => { const q = i / 6, y0 = 58 + q * 150, w = mix(-.55, .75, q); y.beginPath(); y.moveTo(128 + sd * f * 118 * Math.cos(w), y0 + f * 118 * Math.sin(w)); y.lineTo(128 + sd * 150 * Math.cos(w), y0 + 150 * Math.sin(w)); y.stroke(); }; for (const sd of [1, -1]) for (let i = 0; i < 6; i++) { y.lineWidth = 9; rib(sd, i + .5, .42 + .12 * R()); y.lineWidth = 15; rib(sd, i + .5, .74); }
    y.globalCompositeOperation = 'source-atop'; y.strokeStyle = '#e6e8c8'; y.lineWidth = 7; y.beginPath(); y.moveTo(128, 40); y.lineTo(128, 246); y.stroke(); y.lineWidth = 4; for (const sd of [1, -1]) for (let i = 0; i < 7; i++) { const q = i / 6, y0 = 58 + q * 150, w = mix(-.55, .75, q); y.beginPath(); y.moveTo(128, y0); y.lineTo(128 + sd * 100 * Math.cos(w), y0 + 100 * Math.sin(w)); y.stroke(); }
    x.save(); x.translate(px, py); x.rotate(a); x.shadowColor = 'rgba(10,30,24,.8)'; x.shadowBlur = 5; x.drawImage(d, -l * .5, -l * .5, l, l); x.restore(); };
  for (const [a, b, l, r] of [[60, 330, 170, -1], [250, 60, 170, -.6], [500, 330, 160, 2.2], [760, 345, 160, -1.4], [980, 90, 170, 1], [90, 90, 190, .5], [180, 250, 230, .9], [390, 200, 240, -.3], [530, 80, 190, .4], [600, 260, 210, -.9], [730, 160, 240, .7], [860, 80, 180, -.4], [910, 270, 230, .2]]) leaf(a, b, l, r, .85 + R() * .3);
  return picture(c, 4);
}
function scrolls() { const [c, x] = canvas(512, 160); x.strokeStyle = '#8a6a2a'; x.lineWidth = 9; const curl = (a, b, r, sg) => { x.beginPath(); for (let t = 0; t < 9; t += .25) { const q = r * (1 - t / 10.5); x.lineTo(a + Math.cos(t * sg + 1.57) * q, b + Math.sin(t * sg + 1.57) * q); } x.stroke(); }; for (let i = 0; i < 4; i++) { const a = 64 + i * 128; x.strokeStyle = '#15130f'; x.lineWidth = 8; x.strokeRect(a - 62, 4, 124, 152); x.strokeStyle = '#a8843a'; x.lineWidth = 9; curl(a - 28, 56, 26, 1); curl(a + 28, 56, 26, -1); curl(a - 28, 108, 24, -1); curl(a + 28, 108, 24, 1); x.fillStyle = '#c29c4a'; x.beginPath(); x.arc(a, 80, 9, 0, 7); x.fill(); } return picture(c, 4); }
function boardPaint() { // the lines of small print are only hinted at
  const [c, x] = canvas(1024, 640), R = seeded(9); x.fillStyle = '#c3d9e4'; x.fillRect(0, 0, 1024, 640); x.fillStyle = '#2c62b4'; x.beginPath(); x.moveTo(0, 640); x.lineTo(0, 590); x.bezierCurveTo(260, 540, 380, 640, 640, 596); x.bezierCurveTo(800, 570, 920, 590, 1024, 560); x.lineTo(1024, 640); x.fill();
  x.strokeStyle = '#33557f'; x.lineWidth = 8; x.beginPath(); x.arc(110, 86, 52, 0, 7); x.stroke(); x.fillStyle = '#b98a3a'; x.beginPath(); x.ellipse(110, 88, 34, 14, 0, 0, 7); x.fill(); for (const [y, a, b] of [[170, '#7d8b77', '#4c5b52'], [330, '#8fa0a8', '#58635f']]) { x.fillStyle = a; x.fillRect(40, y, 270, 140); x.fillStyle = b; x.fillRect(40, y + 80, 270, 60); x.fillStyle = '#39443f'; x.beginPath(); x.ellipse(176, y + 72, 82, 20, 0, 0, 7); x.fill(); x.fillRect(90, y + 40, 180, 4); }
  x.fillStyle = '#1d2a3c'; x.textAlign = 'center'; x.font = '700 32px "Kohinoor Devanagari","Noto Sans Devanagari",sans-serif'; x.fillText('एमआई 8 हेलीकॉप्टर', 500, 88); x.font = '700 32px Helvetica,Arial,sans-serif'; x.fillText('Mi 8 Helicopter', 840, 88); x.fillStyle = '#44546a'; for (const a of [360, 700]) for (let i = 0; i < 24; i++) { let u = a; while (u < a + 282) { const w = 10 + R() * 34; x.fillRect(u, 130 + i * 17, Math.min(w, a + 282 - u), 5); u += w + 7; } } return picture(c);
}
/** Everything that stays there. g: ground height, walls for the player */
function monument(g) {
  const box = new THREE.Group(), near = new THREE.Group(), road = g.H(84.5, PAD.z) + .03, ground = (x, z) => g.level(x, z), y0 = ground(PAD.x, PAD.z), top = road + PAD.top, a = -PAD.square * RAD, turn = new THREE.Matrix4().makeRotationY(a), base = V(PAD.x, 0, PAD.z), stone = new Pile(), iron = new Pile(), at = (x, y, z) => V(x, y, z).applyMatrix4(turn).add(base); // own axes: +x to the road, +z south
  const place = (x, y, z) => new THREE.Matrix4().makeTranslation(PAD.x, 0, PAD.z).multiply(turn).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
  // the pillar, 1.16 m square, with a picture on each face
  const Hp = top - y0, w = 1.16; iron.box(0, y0 + Hp / 2 - .1, 0, w - .02, Hp + .2, w - .02, BLACK, place(0, 0, 0)); iron.box(0, top - .02, 0, w + .03, .04, w + .03, BLACK, place(0, 0, 0));
  for (const [q, kind] of [[Math.PI / 2, 'air'], [0, 'navy'], [Math.PI, 'army'], [-Math.PI / 2, 'air']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, Hp), new THREE.MeshStandardMaterial({ map: emblem(kind), roughness: .55 })); m.position.copy(at(Math.sin(q) * (w / 2 + .006), y0 + Hp / 2, Math.cos(q) * (w / 2 + .006))); m.rotation.y = q + a; m.receiveShadow = true; box.add(m); }
  // the steel stand between pillar and belly
  const belly = road + PAD.lift + .9; iron.box(0, top + .1, 0, .86, .2, .86, BLACK, place(0, 0, 0)); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]]) iron.bar([at(.36 * i, top + .18, .36 * j), at(.2 * i, belly + .03, .24 * j)], [.075, .055], BLACK, 8); iron.box(0, belly - .03, 0, .62, .09, .66, BLACK, place(0, 0, 0));
  // the railing, 5.65 m square, two fields to a side
  const R = 2.83, ox = .62, GOLD = lin(176, 138, 62), OLD = lin(112, 84, 36), pane = new Pile(); const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [i * R + ox, j * R]);
  for (let i = 0; i < 4; i++) { const p = corners[i], q = corners[(i + 1) % 4]; for (let j = 0; j < 2; j++) { const u = [mix(p[0], q[0], j / 2), mix(p[1], q[1], j / 2)], v = [mix(p[0], q[0], (j + 1) / 2), mix(p[1], q[1], (j + 1) / 2)], A = at(u[0], 0, u[1]), B = at(v[0], 0, v[1]); A.y = ground(A.x, A.z); B.y = ground(B.x, B.z);
      const M = place(u[0], A.y, u[1]); iron.box(0, .72, 0, .2, 1.44, .2, lin(30, 28, 24), M); iron.box(0, 1.46, 0, .26, .06, .26, GOLD, M); iron.bar([A.clone().add(V(0, 1.49, 0)), A.clone().add(V(0, 1.62, 0))], [.15, .01], OLD, 4); for (const s of [1, -1]) { iron.box(.104 * s, .75, 0, .012, .8, .07, GOLD, M); iron.box(0, .75, .104 * s, .07, .8, .012, GOLD, M); iron.box(.106 * s, 1.24, 0, .012, .1, .14, OLD, M); iron.box(0, 1.24, .106 * s, .14, .1, .012, OLD, M); }
      const up = h => [A.clone().add(V(0, h, 0)), B.clone().add(V(0, h, 0))]; iron.bar(up(1.32), .032, GOLD, 8); iron.bar(up(1.14), .026, GOLD, 8); iron.bar(up(.16), .026, OLD, 6); for (let k = 1; k < 5; k++) { const c = A.clone().lerp(B, k / 5); iron.bar([c.clone().add(V(0, 1.14, 0)), c.clone().add(V(0, 1.32, 0))], .012, OLD, 5); }
      const o = pane.at, d = B.clone().sub(A), n = V(-d.z, 0, d.x).normalize(); for (const [e, h, uu, vv] of [[A, .16, 0, 0], [B, .16, 1, 0], [B, 1.14, 1, 1], [A, 1.14, 0, 1]]) pane.add([e.x, e.y + h, e.z], n.toArray(), [1, 1, 1], [uu * 1.0, vv]); pane.tri(o, o + 1, o + 2, o, o + 2, o + 3); } }
  { const m = new THREE.Mesh(pane.geo(), new THREE.MeshStandardMaterial({ map: scrolls(), alphaTest: .4, side: THREE.DoubleSide, roughness: .5, metalness: .25 })); m.castShadow = m.receiveShadow = true; near.add(m); } const world = corners.map(([x, z]) => { const p = at(x, 0, z); return [p.x, p.z]; }); g.ring(world);
  // leaf panels along the inner edge of the footpath, 3.6 m from one to the next
  const line = [[-420.6, 82], [-431, 81.72], [-443.5, 81.24], [-456.2, 81.14], [-468.8, 81.24], [-481.4, 81.44], [-494, 81.64], [-506.8, 81.64], [-519.8, 81.44], [-538, 81.12]], X = z => { let i = 0; while (i < line.length - 2 && z < line[i + 1][0]) i++; const [a, b] = [line[i], line[i + 1]]; return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0])); }, frame = lin(58, 40, 32), leaf = new Pile(), rail = [];
  for (let z = -420.6; z > -538; z -= 3.6) { const A = V(X(z), 0, z), B = V(X(z - 3.36), 0, z - 3.36); A.y = ground(A.x + .3, A.z); B.y = ground(B.x + .3, B.z); rail.push([[A.x, A.z], [B.x, B.z]]); const up = (h, t = 0) => [A, B].map(p => p.clone().add(V(0, h, 0))); for (const p of [A, B]) rail.at(-1), iron.box(p.x, p.y + .62, p.z, .06, 1.3, .06, frame); for (const h of [.18, 1.24]) { const [c, d] = up(h); iron.bar([c, d], .03, frame, 4); } iron.box((A.x + B.x) / 2, (A.y + B.y) / 2 + .07, (A.z + B.z) / 2, .05, .24, .05, frame);
    const o = leaf.at, fl = Math.round(z * 7) & 1; for (const [e, h, u, v] of [[A, .19, 0, 0], [B, .19, 1, 0], [B, 1.23, 1, 1], [A, 1.23, 0, 1]]) leaf.add([e.x, e.y + h, e.z], [1, 0, 0], [1, 1, 1], [fl ? 1 - u : u, v]); leaf.tri(o, o + 1, o + 2, o, o + 2, o + 3); }
  for (const [p, q] of rail) g.seg(p, q); { const m = new THREE.Mesh(leaf.geo(), new THREE.MeshStandardMaterial({ map: leaves(), alphaTest: .45, side: THREE.DoubleSide, roughness: .6 })); m.castShadow = m.receiveShadow = true; box.add(m); }
  // the board that tells about the machine
  { const A = V(80.35, 0, -428.95), B = V(79.1, 0, -431.1); for (const [p, h] of [[A, 2.42], [B, 2.1]]) { p.y = ground(p.x, p.z); iron.bar([p.clone().add(V(0, -.1, 0)), p.clone().add(V(0, h, 0)), p.clone().add(V(0, h + .05, 0))], [.065, .065, .085], lin(206, 200, 188), 12); iron.bar([p.clone().add(V(0, .02, 0)), p.clone().add(V(0, .4, 0))], .068, lin(150, 98, 66), 12); g.disc(p.x, p.z, .07); }
    const q = new Pile(), n = V(.86, 0, -.5).normalize(); for (const s of [1, -1]) { const o = q.at, e = n.clone().multiplyScalar(.02 * s); for (const [p, h, u, v] of [[A, .82, 0, 0], [B, .82, 1, 0], [B, 1.98, 1, .88], [A, 2.3, 0, 1]]) q.add([p.x + e.x, p.y + h, p.z + e.z], n.clone().multiplyScalar(s).toArray(), [1, 1, 1], [s > 0 ? u : .01, s > 0 ? v : .9]); s > 0 ? q.tri(o, o + 1, o + 2, o, o + 2, o + 3) : q.tri(o, o + 2, o + 1, o, o + 3, o + 2); }
    const m = new THREE.Mesh(q.geo(), new THREE.MeshStandardMaterial({ map: boardPaint(), roughness: .5 })); m.castShadow = m.receiveShadow = true; near.add(m); g.seg([A.x, A.z], [B.x, B.z]); }
  // the stone wall at the water goes on behind it
  for (let z = -431.2; z > -470; z -= 3) { const s = z => 67.74 + (z + 417.79) / (528.22 - 417.79) * 4.1, A = V(s(z) + .35, 0, z), B = V(s(z - 3) + .35, 0, z - 3); A.y = B.y = Math.min(ground(A.x + .5, A.z), ground(B.x + .5, B.z)); const m = new THREE.Matrix4().makeTranslation((A.x + B.x) / 2, A.y, (A.z + B.z) / 2).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(B.x - A.x, B.z - A.z))); stone.box(0, .1, 0, .42, 1.5, 3.02, [1, 1, 1], m); stone.box(0, .87, 0, .5, .07, 3.02, lin(190, 184, 170), m); g.seg([A.x, A.z], [B.x, B.z]); }
  { const m = new THREE.Mesh(iron.geo(ground), surface('none', { roughness: .5, metalness: .15 })), s = new THREE.Mesh(stone.geo(ground), surface('stone')); for (const q of [m, s]) { q.castShadow = q.receiveShadow = true; box.add(q); } }
  box.add(near); box.near = near; box.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); g.scene.add(box); box.updateMatrixWorld(true); box.top = top; box.road = road; box.out = world; return box;
}

// ------------------------------------------------------------- roofs and tree tops, for not flying into them
/** The highest thing over each square metre, drawn from the houses' own triangles, a little at a time, near the machine first */
function heights(list) {
  const T = 64, tiles = new Map(), cell = (i, j) => { const k = Math.floor(i / T) * 100000 + Math.floor(j / T); return tiles.get(k); }, wait = list.map(l => ({ ...l, done: false })); let job = null;
  function* draw({ g, n }) { const P = g.attributes.position.array, I = g.index.array, E = Math.min(n, I.length); for (let t = 0; t < E; t += 3) { if (!(t % 6000)) yield; const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az), L = Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - bx, cz - bz), Math.hypot(ax - cx, az - cz)); if (Math.abs(D) < .15 * L) continue; // upright faces, wires and rods
      const x0 = Math.ceil(Math.min(ax, bx, cx) - .5), x1 = Math.floor(Math.max(ax, bx, cx) - .5), z0 = Math.ceil(Math.min(az, bz, cz) - .5), z1 = Math.floor(Math.max(az, bz, cz) - .5); if (x1 - x0 > 600 || z1 - z0 > 600) continue;
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const x = i + .5, z = j + .5, u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D; if (u < -.001 || v < -.001 || u + v > 1.001) continue; const y = Math.round((P[a + 1] + (P[b + 1] - P[a + 1]) * u + (P[c + 1] - P[a + 1]) * v) * 50), k = Math.floor(i / T) * 100000 + Math.floor(j / T); let q = tiles.get(k); if (!q) tiles.set(k, q = new Int16Array(T * T).fill(-32000)); const o = (i - Math.floor(i / T) * T) * T + j - Math.floor(j / T) * T; if (y > q[o]) q[o] = y; } } }
  const far = (b, x, z) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z));
  return {
    at(x, z) { const i = Math.floor(x), j = Math.floor(z), q = cell(i, j); if (!q) return -99; const v = q[(i - Math.floor(i / T) * T) * T + j - Math.floor(j / T) * T]; return v < -30000 ? -99 : v / 50; },
    /** ms: how long it may take now */
    work(x, z, r, ms) { const t = performance.now(); for (;;) { if (!job) { let best = null, d = r; for (const w of wait) if (!w.done) { const e = far(w.b, x, z); if (e < d || (e === d && !best)) { d = e; best = w; } } if (!best) return true; best.done = true; job = draw(best); } while (!job.next().done) if (performance.now() - t > ms) return false; job = null; if (performance.now() - t > ms) return false; } },
  };
}
const TALL = [9.5, 8.2, 11, 7, 12.5, 11, 13, 10.5, 9.5], BROAD = [4.3, 3.6, 4.6, 3.1, 4, 3.2, 2.6, 2.2, 1.3]; // the kinds of trees in game.js

// ------------------------------------------------------------- flying
const TOPSPEED = 69.4, UP = 8.5, DOWN = 7, TILT = 17 * RAD; // 250 km/h; real climb 8 to 9 m/s
/** g: what it needs from the game (see game.js) */
export function makeHeli(g) {
  const { me, keys, camera, scene } = g, home = monument(g), $ = id => document.getElementById(id), grid = new Map(), key = (x, z) => Math.floor(x / 16) * 100000 + Math.floor(z / 16); for (const t of g.trees) { const k = key(t[0], t[1]); (grid.get(k) || grid.set(k, []).get(k)).push(t); }
  const known = new Set(g.detail.map(d => d.g)), roofs = heights([...g.detail.map(d => ({ g: d.g, b: d.b, n: d.n[2] ?? d.n[0] })), ...scene.children.filter(m => m.isMesh && m.castShadow && !m.matrixAutoUpdate && m.geometry.index && !known.has(m.geometry)).map(m => { m.geometry.computeBoundingBox(); return { g: m.geometry, b: m.geometry.boundingBox, n: m.geometry.index.count }; })]);
  // ---- put together
  const body = new THREE.Group(), side = sidePaint(), mats = { skin: new THREE.MeshStandardMaterial({ map: side, roughness: .56, metalness: .08 }), nose: new THREE.MeshStandardMaterial({ map: nosePaint(false), alphaTest: .5, roughness: .56, metalness: .08 }), part: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .08, side: THREE.DoubleSide }), glass: new THREE.MeshStandardMaterial({ map: glassPaint(), roughness: .1, metalness: 0 }), blade: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide, transparent: true }) }; mats.nose.shadowSide = THREE.DoubleSide;
  const HUB = V(0, 4.72, 0), TAIL = V(MAST - 18.3, 4.92, .56), sets = [1, 0].map(fine => {
    const q = new THREE.Group(), geo = airframe(fine), put = (ge, m, to = q, cast = true) => { const o = new THREE.Mesh(ge, m); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; }; put(geo.skin, mats.skin); put(geo.nose, mats.nose); put(geo.part, mats.part); put(geo.glass, mats.glass, q, false);
    const rotor = new THREE.Group(); rotor.position.copy(HUB); rotor.rotation.z = -4.5 * RAD; q.add(rotor); const spin = new THREE.Group(); rotor.add(spin); put(hubParts(fine), mats.part, spin); const bg = blade(fine), blades = Array.from({ length: 5 }, () => { const b = put(bg, mats.blade, spin); b.rotation.order = 'YZX'; return b; }), tail = put(tailRotor(fine), mats.part); tail.position.copy(TAIL);
    const mw = wheel(.4325, .29, fine), nw = wheel(.2975, .15, fine); for (const sd of [1, -1]) { const w = put(mw, mats.part); w.position.set(MAST - 6.68, .53, -2.3 * sd); w.rotation.x = -.09 * sd; } const leg = new THREE.Group(), lp = new Pile(); leg.position.set(MAST - 2.4, 0, 0); lp.bar([[0, 1.02, 0], [0, .62, 0], [0, .6, 0], [0, .3, 0]], [.06, .06, .042, .042], lin(86, 88, 84), 10); lp.bar([[0, .3, -.17], [0, .3, .17]], .035, STEEL, 8); lp.bar([[-.62, 1, 0], [0, .52, 0]], .028, STEEL, 8); put(lp.geo(), mats.part, leg); for (const sd of [1, -1]) put(nw, mats.part, leg).position.set(0, .2975, .17 * sd); q.add(leg); body.add(q); return { q, spin, blades, tail, leg };
  });
  const inner = cockpit(mats); inner.visible = false; body.add(inner);
  // a turning rotor is only a shimmer
  const haze = (r0, r1, col, arms) => new THREE.Mesh(new THREE.RingGeometry(r0, r1, 72, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: 0 }, c: { value: new THREE.Color(...lin(...col)) } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float a;uniform vec3 c;varying vec2 p;void main(){float r=length(p)/${r1.toFixed(2)},w=atan(p.y,p.x);float s=.5+.5*cos(w*${arms}.+r*1.4);gl_FragColor=vec4(c,a*(.10+.20*s*s*s)*mix(1.25,.75,r)*(1.-smoothstep(.985,1.,r)*.7)+a*.10*smoothstep(.95,.975,r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  const disc = haze(1.2, REACH, [70, 70, 66], 5), tilt = new THREE.Group(); disc.rotation.x = -Math.PI / 2; tilt.position.copy(HUB); tilt.rotation.z = -4.5 * RAD; const discSpin = new THREE.Group(); discSpin.add(disc); tilt.add(discSpin); const disc2 = haze(.3, 1.95, [110, 96, 88], 3); disc2.position.copy(TAIL); body.add(tilt, disc2);
  body.rotation.order = 'YZX'; scene.add(body);
  // how the blades hang on the monument: compass direction and height of each tip over the camera, from Street View
  const PARKED = [[136, 2.55], [52, 3], [353.5, 3.68], [258, 3.95], [186, 3.2]].map(([c, z]) => { const rel = (c - PAD.compass) * RAD; return { a: -rel, flap: Math.asin((z - 4.59) / REACH) + Math.asin(Math.sin(-PAD.nose + 4.5 * RAD) * Math.cos(rel)) + .034 }; });
  { const mean = PARKED.reduce((s, b, i) => s + Math.atan2(Math.sin(b.a - i * 72 * RAD), Math.cos(b.a - i * 72 * RAD)), 0) / 5; PARKED.forEach((b, i) => { b.lag = Math.atan2(Math.sin(b.a - i * 72 * RAD - mean), Math.cos(b.a - i * 72 * RAD - mean)); }); PARKED.turn = mean; }

  // ---- state
  const s = { x: PAD.x, y: home.road + PAD.lift, z: PAD.z, h: HEAD, pitch: PAD.nose, roll: 0, vx: 0, vy: 0, vz: 0, turn: 0, rpm: 0, phase: PARKED.turn, landed: true, perched: true, alt: 0, hit: 0, load: 0, water: false }; let on = false, leaving = false, shown = false, cells = null, blend = 0, back = 17, tip = 0, moved = true, scan = 0, guest = false, used = false; const from = V(), a = V(), b = V(), q1 = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YZX');
  const local = (u, w) => { const c = Math.cos(s.h), e = -Math.sin(s.h); return [s.x + u * c - w * e, s.z + u * e + w * c]; }, speed = () => Math.hypot(s.vx, s.vz), say = t => { const n = performance.now(); if (n > tip) { tip = n + 2500; g.say(t); } };
  const settle = () => { cells = s.perched ? null : g.block(...local(1.1, 0), s.h, 4.5, 1.2); }; g.block(PAD.x, PAD.z, -PAD.square * RAD, .6, .6);
  const inBox = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  /** What carries a wheel at this spot: the ground, or a roof that is not far above y */
  const under = (x, z, y) => { const t = roofs.at(x, z), l = g.level(x, z); return t > l + .12 && t < y + 1.1 ? t : l; };
  const WHEELS = [[MAST - 2.4, 0], [MAST - 6.68, -2.3], [MAST - 6.68, 2.3]];
  function floor() { // the height at which it stands, how it leans there, and whether it can
    const f = WHEELS.map(([u, w]) => under(...local(u, w), s.y)), m = (f[1] + f[2]) / 2, slope = (f[0] - m) / 4.28, wet = [[0, 0], [5, 0], [-4, 0], [-1, 2.3], [-1, -2.3]].some(([u, w]) => g.inside(g.shore, ...local(u, w))), r = { y: m + slope * 1.13, pitch: Math.atan(slope), roll: Math.atan((f[1] - f[2]) / 4.6), ok: true, roof: f.some((v, i) => v > g.level(...local(...WHEELS[i])) + 1.5) };
    if (wet) { r.y = Math.max(r.y, .9); r.pitch = r.roll = 0; r.ok = false; r.why = 'You can’t land on the lake'; } else if (Math.abs(r.pitch) > .22 || Math.abs(r.roll) > .22 || Math.max(...f) - Math.min(...f) > 1.4) { r.y = Math.max(...f) + .5; r.pitch = r.roll = 0; r.ok = false; r.why = 'Too uneven to land here'; }
    const dx = PAD.x - s.x, dz = PAD.z - s.z; if (Math.abs(dx) < 7 && Math.abs(dz) < 7) { const c = Math.cos(s.h), e = -Math.sin(s.h), u = dx * c + dz * e, w = -dx * e + dz * c; // over its pedestal
      if (u > -4.2 && u < 5.8 && Math.abs(w) < 1.6 && s.y > home.top - 1.6) { r.y = home.road + PAD.lift + .02; r.pitch = r.roll = 0; r.pad = Math.hypot(u, w) < 1.1; r.ok = r.pad; r.why = 'Bring the middle over the pedestal'; r.roof = false; } }
    return r; }
  let fl = { y: s.y, pitch: PAD.nose, roll: 0, ok: true, pad: true };

  // ---- not through walls, roofs and trees
  const BODY = [[5.2, 1.7, 0], [3, 1.3, 1.2], [3, 1.3, -1.2], [-1, 1.2, 1.5], [-1, 1.2, -1.5], [-4, 2, 0], [-8, 3.1, 0], [-12, 3.4, 0], [-12.8, 4.8, 0], [0, 4.6, 0]], RING = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * 8.8, 4.5, Math.sin(i / 6 * Math.PI) * 8.8]);
  function touch(dt) {
    let nx = 0, nz = 0, deep = 0, soft = false; const c = Math.cos(s.h), e = -Math.sin(s.h); eul.set(s.roll, s.h, s.pitch); q1.setFromEuler(eul);
    const push = (x, z, d) => { const l = Math.hypot(x, z) || 1; nx += x / l * d; nz += z / l * d; deep = Math.max(deep, d); };
    for (const [list, tree] of [[BODY, true], [RING, false]]) for (const p of list) { a.set(...p).applyQuaternion(q1); const x = s.x + a.x, y = s.y + a.y, z = s.z + a.z, t = roofs.at(x, z);
      if (t > y && t > g.H(x, z) + .8 && (tree ? t - y > .15 : t - y > .5)) { const gx = Math.min(t, roofs.at(x + 1.5, z)) - Math.min(t, roofs.at(x - 1.5, z)), gz = Math.min(t, roofs.at(x, z + 1.5)) - Math.min(t, roofs.at(x, z - 1.5)); if (Math.hypot(gx, gz) > .5) push(-clamp(gx, -20, 20), -clamp(gz, -20, 20), 1); else push(s.x - x || .01, s.z - z || .01, 1); }
      if (tree) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const w of grid.get(key(x + i * 8, z + j * 8)) || []) { const r = BROAD[w[2]] * w[3] * .72, d = Math.hypot(x - w[0], z - w[1]); if (d < r) { const g0 = g.H(w[0], w[1]), h = TALL[w[2]] * w[3]; if (y < g0 + h * (1 - .3 * (d / r) ** 2) && (y > g0 + h * .28 || d < .4)) { push(s.x - w[0], s.z - w[1], clamp(r - d, .1, .6)); soft = true; } } } }
    if (!deep) return 0; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const k = Math.min(deep, soft ? 2.2 * dt : .3); s.x += nx * k; s.z += nz * k; const into = s.vx * nx + s.vz * nz; if (into < 0) { const r = soft ? Math.min(1, dt * 7) : 1.22; s.vx -= nx * into * r; s.vz -= nz * into * r; s.turn *= .6; } return Math.max(-into, .01);
  }
  const AX = V(1, 0, 0);
  function fly(dt) {
    const press = (...k) => g.playing() && !leaving && k.some(c => keys[c]) ? 1 : 0, f = press('KeyW', 'ArrowUp') - press('KeyS', 'ArrowDown'), t = press('KeyD', 'ArrowRight') - press('KeyA', 'ArrowLeft'); let u = press('Space') - press('ShiftLeft', 'ShiftRight', 'KeyC'); if (leaving) u = s.landed ? 0 : -.5;
    s.rpm = Math.min(1, s.rpm + dt / 5 * (.4 + s.rpm)); const ready = s.rpm > .92; if (u > 0 && !ready && s.landed) { say('The rotor is still speeding up'); u = 0; }
    s.load += ((s.landed ? .15 + .85 * Math.max(0, u) : .55 + .4 * u + .15 * Math.abs(f)) - s.load) * Math.min(1, dt * 2);
    if (s.landed) { s.vx = s.vz = s.vy = s.turn = 0; if (u > 0 && ready) { s.landed = false; if (cells) { g.unblock(cells); cells = null; } s.vy = .3; } else return; }
    s.perched = false; const c = Math.cos(s.h), e = -Math.sin(s.h); let vf = s.vx * c + s.vz * e, vs = -s.vx * e + s.vz * c; const low = clamp(s.alt / 5, .12, 1);
    // nose down to go, nose up to slow; hands off, it levels out and slows down by itself
    const want = f ? -f * (f < 0 && vf < -9 ? .02 : TILT * (f < 0 ? .75 : 1)) * low : clamp(vf * .012, -.12, .14) * low; s.pitch += (want - s.pitch) * Math.min(1, dt * 1.9);
    vf += (-Math.tan(s.pitch) * 9.8 * 1.75 - vf * (.0766 + (vf < 0 ? .25 : 0))) * dt; if (!f && Math.abs(vf) < 1.2) vf *= Math.exp(-dt * 1.2);
    const rate = -t * mix(1.05, .5, clamp(Math.abs(vf) / 45, 0, 1)); s.turn += (rate - s.turn) * Math.min(1, dt * 2.4); s.h += s.turn * dt; const lean = clamp(Math.atan(-s.turn * vf / 9.8 * .95), -.62, .62) * low; s.roll += (lean - s.roll) * Math.min(1, dt * 2.6);
    { // turned: what is now sideways speed fades, most of it into forward speed, so a turn drifts a little and then bites
      const c2 = Math.cos(s.h), e2 = -Math.sin(s.h), X = c * vf - e * vs, Z = e * vf + c * vs, a = X * c2 + Z * e2, b = -X * e2 + Z * c2, b2 = b * Math.exp(-dt * (.8 + Math.abs(a) * .03)), f2 = a + (Math.hypot(a, b) - Math.hypot(a, b2)) * .93 * (a < 0 ? -1 : 1); s.vx = c2 * f2 - e2 * b2; s.vz = e2 * f2 + c2 * b2; }
    // up and down, softer near the ground, where the rotor's own wind carries it
    let vy = u > 0 ? UP * u : u * DOWN; if (u < 0 || !u) vy = Math.max(vy, -(.7 + Math.max(0, s.alt) * .75)); if (!u && s.alt < 6 && s.alt > .3) vy += .12 * Math.sin(performance.now() / 900); s.vy += (vy - s.vy) * Math.min(1, dt * 1.7);
    const n = Math.max(1, Math.ceil(speed() * dt / .7)), d = dt / n; let hit = 0; for (let i = 0; i < n; i++) { const x = s.x, y = s.y, z = s.z; s.x += s.vx * d; s.z += s.vz * d; s.y += s.vy * d; hit = Math.max(hit, touch(d)); const t = roofs.at(s.x, s.z); if (t > s.y + 1.6 && t > g.H(s.x, s.z) + 1) { s.x = x; s.z = z; s.y = y; s.vx *= -.25; s.vz *= -.25; s.vy = Math.max(s.vy, 1.5); hit = Math.max(hit, speed()); } }
    if (hit > .8) s.hit = Math.max(s.hit, hit); s.hit *= Math.exp(-dt * 4);
    const B = g.bounds, X = clamp(s.x, B[0], B[1]), Z = clamp(s.z, B[2], B[3]); if (X !== s.x || Z !== s.z) { if (X !== s.x) s.vx *= -.2; if (Z !== s.z) s.vz *= -.2; s.x = X; s.z = Z; say('The mapped area ends here'); } if (s.y > B[4]) { s.y = B[4]; s.vy = Math.min(0, s.vy); }
    fl = floor(); s.alt = s.y - fl.y;
    if (s.alt <= .03 && s.vy <= 0) { s.y = fl.y; s.alt = 0; const sp = speed();
      if (!fl.ok) { s.vy = 0; if (u < 0) say(fl.why); } else if (sp > 1.5) { const k = Math.exp(-dt * 2.2); s.vx *= k; s.vz *= k; s.vy = 0; s.pitch += (fl.pitch - s.pitch) * Math.min(1, dt * 4); s.roll += (fl.roll - s.roll) * Math.min(1, dt * 4); } // rolls out on its wheels
      else { s.landed = true; s.roof = fl.roof; if (fl.pad) { s.perched = true; const w = Math.atan2(Math.sin(HEAD - s.h), Math.cos(HEAD - s.h)); if (Math.abs(w) < .5) s.to = { x: PAD.x, z: PAD.z, h: s.h + w }; else s.to = { x: PAD.x, z: PAD.z, h: s.h }; } else s.to = null; s.vx = s.vy = s.vz = s.turn = 0; } }
  }
  function rest(dt) { // on its wheels or its stand
    const t = Math.min(1, dt * 5); if (s.perched) { if (s.to) { s.x += (s.to.x - s.x) * t; s.z += (s.to.z - s.z) * t; s.h += (s.to.h - s.h) * t; } s.y += (home.road + PAD.lift - s.y) * t; s.pitch += (PAD.nose - s.pitch) * t; s.roll += (0 - s.roll) * t; } else if (on) { s.y += (fl.y - s.y) * t; s.pitch += (fl.pitch - s.pitch) * t; s.roll += (fl.roll - s.roll) * t; } }
  function show(dt) {
    body.position.set(s.x, s.y, s.z); body.rotation.set(s.roll, s.h, s.pitch); const fast = s.rpm, d = camera.position.distanceTo(a.set(s.x, s.y + 2, s.z)), third = !on || g.third(), full = d < 85; s.phase -= fast * 20.1 * dt; if (fast > 0) moved = true; // 192 turns a minute
    sets[0].q.visible = full && d < 2600; sets[1].q.visible = !full && d < 2600; inner.visible = !third; const blur = clamp((fast - .38) / .3, 0, 1); disc.material.uniforms.a.value = blur; tilt.visible = disc2.visible = blur > 0 && d < 1500; disc2.material.uniforms.a.value = blur; discSpin.rotation.y = s.phase * .23; mats.blade.opacity = 1 - .72 * blur; mats.blade.depthWrite = blur < .5;
    const cone = ease(clamp(fast * 1.6, 0, 1)), q = sets[full ? 0 : 1]; q.spin.rotation.y = s.phase; q.blades.forEach((o, i) => { const p = PARKED[i]; o.rotation.y = i * 72 * RAD + p.lag * (1 - cone); o.rotation.z = mix(p.flap, .055 + .05 * s.load, cone); o.castShadow = blur < .6; }); q.tail.rotation.z = -s.phase * 5.8; q.tail.visible = blur < .9; const leg = s.landed && !s.perched ? 0 : -.2; q.leg.position.y += (leg - q.leg.position.y) * Math.min(1, dt * 6);
    if (moved || on) body.updateMatrixWorld(true); const m = Math.hypot(camera.position.x - 80, camera.position.z - clamp(camera.position.z, -540, -420), camera.position.y); home.visible = m < 700; home.near.visible = m < 220; }
  function look(dt, dh) {
    const third = g.third(), sp = speed(); if (!third) g.yaw(g.yaw() + dh); else if (g.idle() > 1.1 && (sp > 2 || Math.abs(s.turn) > .05 || blend > 0)) { let d = s.h - Math.PI / 2 - g.yaw(); d = Math.atan2(Math.sin(d), Math.cos(d)); const t = Math.min(1, dt * 2.4); g.yaw(g.yaw() + d * t); g.pitch(g.pitch() + (-.16 - g.pitch()) * t); }
    const yaw = g.yaw(), pitch = g.pitch(), cp = Math.cos(pitch), l = V(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp); camera.up.set(0, 1, 0);
    if (third) { const x = s.x - Math.cos(s.h) * 1.5, y = s.y + 3.4, z = s.z + Math.sin(s.h) * 1.5; let far = 18 + sp * .08; for (let d = 3; d <= far; d += 1) { const px = x - l.x * d, py = y - l.y * d + 1.2, pz = z - l.z * d; if (py < Math.max(roofs.at(px, pz), g.H(px, pz)) + .5 && roofs.at(px, pz) > py) { far = Math.max(5, d - 1); break; } } back = far < back ? mix(back, far, Math.min(1, dt * 8)) : mix(back, far, Math.min(1, dt * 2)); b.set(x - l.x * back, y + 1.2 - l.y * back, z - l.z * back); b.y = Math.max(b.y, g.H(b.x, b.z) + .6, g.inside(g.shore, b.x, b.z) ? -.3 : -99); }
    else { b.set(MAST - 1.86, 2.3, -.5); body.localToWorld(b); eul.set(s.roll, 0, s.pitch); q1.setFromEuler(eul); const Y = V(0, 1, 0); l.applyAxisAngle(Y, -s.h).applyQuaternion(q1).applyAxisAngle(Y, s.h); camera.up.set(0, 1, 0).applyQuaternion(q1).applyAxisAngle(Y, s.h); }
    if (s.hit > 1) { b.x += (Math.random() - .5) * .02 * s.hit; b.y += (Math.random() - .5) * .02 * s.hit; }
    if (blend > 0) { blend = Math.max(0, blend - dt * 1.3); b.lerp(from, ease(blend)); } camera.position.copy(b); camera.lookAt(b.x + l.x, b.y + l.y, b.z + l.z); camera.up.set(0, 1, 0);
    const fov = 65 + Math.min(10, sp * .16); if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  }
  const reach = () => { const c = Math.cos(s.h), e = -Math.sin(s.h), dx = me.x - s.x, dz = me.z - s.z, u = dx * c + dz * e, w = -dx * e + dz * c; return Math.hypot(Math.max(0, u - 5.5, -4.6 - u), Math.max(0, Math.abs(w) - 1.6)); }; // from the cabin
  const near = () => !on && !guest && reach() < (s.perched ? 6 : 3.2) && Math.abs(me.y - s.y) < 4;
  function hud(o) { const q = $('speed'); q.hidden = !o; q.lastElementChild.textContent = ' km/h'; }
  function enter() {
    if (on || !near()) return false; on = used = true; leaving = false; from.copy(camera.position); blend = 1; back = 17; g.body.visible = false; if (cells) { g.unblock(cells); cells = null; } fl = floor(); if (!g.third()) { g.yaw(s.h - Math.PI / 2); g.pitch(-.1); } hud(true); shown = false; $('use').hidden = true; g.changed(true);
    g.say('Space up, Shift down, W forward, S back and slow, A D turn, V cockpit, E get out after landing'); tip = performance.now() + 2500; return true; }
  function spot() { // where one can step out: open ground beside it, not inside the railing
    for (let r = 2.4; r < 16; r += .7) for (let i = 0, n = Math.ceil(r * 5); i < n; i++) { const w = i / n * 6.283 - s.h + Math.PI / 2 + Math.PI, x = s.x + Math.cos(w) * r, z = s.z + Math.sin(w) * r; if (g.free(x, z) && !inBox(x, z, home.out) && (s.perched ? x > 81.8 : Math.abs(g.level(x, z) - s.y) < 2.5)) return [x, z]; } return null; }
  function out() { const p = spot(); if (!p) { leaving = false; say(s.roof ? 'There is no way down from this roof. Land on the ground to get out' : 'You can only get out next to a street you can walk on. Try the map (M)'); return false; }
    on = leaving = false; me.x = p[0]; me.z = p[1]; me.y = g.level(p[0], p[1]); settle(); g.body.visible = true; camera.fov = 65; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); inner.visible = false; hud(false); g.yaw(Math.atan2(-(s.x - me.x), -(s.z - me.z))); g.pitch(-.04); g.changed(false); return true; }
  function exit(force) { if (!on) return true; if (force) { on = leaving = false; g.body.visible = true; camera.fov = 65; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); inner.visible = false; hud(false); g.changed(false); g.toGround(); return true; } if (s.landed) return out(); if (s.alt < 4 && speed() < 4 && fl.ok) { leaving = true; return false; } say(fl.why && !fl.ok ? fl.why : 'Land first: hold Shift to go down'); return false; }
  /** The map or a number key: the machine comes along, 30 m or more above the new place */
  function jump(x, z) { const up = Math.max(30, s.landed ? 0 : s.y - g.H(s.x, s.z)); if (cells) { g.unblock(cells); cells = null; } Object.assign(s, { x, z, vx: 0, vy: 0, vz: 0, turn: 0, pitch: 0, roll: 0, landed: false, perched: false, rpm: 1, to: null }); roofs.work(x, z, 60, 1500); let t = -99; for (let i = -10; i <= 10; i += 2) for (let j = -10; j <= 10; j += 2) t = Math.max(t, roofs.at(x + i, z + j)); s.y = Math.min(g.bounds[4], Math.max(g.H(x, z) + up, t + 8)); me.set(s.x, s.y + 1, s.z); fl = floor(); s.alt = s.y - fl.y; return 0; }
  show(0); body.traverse(o => { if (o.isMesh) o.frustumCulled = true; }); settle();
  return {
    enter, exit, jump, near, moved: () => used,
    /** For the others: where it is, how fast the rotor turns, whether it stands */
    pose: () => [s.x, s.y, s.z, s.h, s.pitch, s.roll, s.rpm, speed(), s.load, (s.landed ? 1 : 0) + (s.perched ? 2 : 0)],
    /** Someone else flies it (b), or has got out; c: where it stands then */
    guest(b, c) { if (b === guest) { if (!b && c && !on) { this.follow(c); s.vx = s.vy = s.vz = 0; if (!cells) settle(); } return; } guest = b; if (b) { used = true; if (cells) { g.unblock(cells); cells = null; } } else { if (c) this.follow(c); s.vx = s.vy = s.vz = 0; if (!on) { if (cells) g.unblock(cells); settle(); } } moved = true; },
    follow(c) { [s.x, s.y, s.z, s.h, s.pitch, s.roll, s.rpm, , s.load] = c; const l = Math.round(c[9]); s.landed = !!(l & 1); s.perched = !!(l & 2); s.to = null; s.hit = 0; moved = true; },
    /** Back on its stand, as at the start */
    home0() { if (on) return; if (cells) g.unblock(cells); Object.assign(s, { x: PAD.x, y: home.road + PAD.lift, z: PAD.z, h: HEAD, pitch: PAD.nose, roll: 0, rpm: 0, vx: 0, vy: 0, vz: 0, landed: true, perched: true, to: null, phase: PARKED.turn }); used = guest = false; settle(); moved = true; }, state: s, model: body, home, roofs, on: () => on, speed: () => Math.round(speed() * 3.6),
    /** Once per picture. True while one sits in it */
    step(dt) {
      if (guest) { show(dt); return false; } if (!on) { if (s.rpm > 0) { s.rpm = Math.max(0, s.rpm - dt / 9 * (.25 + s.rpm)); s.load *= Math.exp(-dt * 2); if (!s.rpm) { s.phase = PARKED.turn + Math.round((s.phase - PARKED.turn) / 1.2566) * 1.2566; } } rest(dt); show(dt); moved = false; return false; }
      if ((scan -= dt) < 0) { if (roofs.work(s.x, s.z, 260, 3)) scan = .4; } const h = s.h; fly(dt); if (s.landed) rest(dt); if (leaving && s.landed && speed() < .5 && out()) { show(dt); return false; } me.set(s.x, s.y + 1, s.z); show(dt); look(dt, s.h - h); return true; },
    /** The line of help at the bottom, and the speed; often */
    signs(car) { if (on) { const q = $('speed'); q.firstChild.data = Math.round(speed() * 3.6); q.lastElementChild.textContent = ` km/h · ${Math.max(0, Math.round(s.landed ? 0 : s.y - Math.max(g.H(s.x, s.z), -.95)))} m up`; return; } const w = !car && near() && g.may(); if (w !== shown) { shown = w; if (w) $('use').textContent = 'E: fly the helicopter'; if (w || !car) $('use').hidden = !w; } },
  };
}
