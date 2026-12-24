// Futala Road from the lake to Telankhedi temple: what runs along the whole road. Concrete slabs and their lines, the median with its painted kerbs, plants, ball-shaped trees and lamps, the outer kerbs, grey pavers and the red footpaths.
// Distances from Street View (stops 1200 to 1245), places from the satellite picture. s: metres along the middle of the median, o: metres to the south of it.
import { fillRect } from './exact.js?b189b400';
import { L, MID, MID2, R2, HALF, SOUTH, KN, KS } from './tel_road.js?b189b400';

const YEL = ['C4982C', 'BA8E2A', 'C89F38', 'B4882A'], OCHRE = ['B08A3C', 'A88238', 'BC9648', '9E7C3A', 'B4A078'], SOOT = ['3A3834', '44413C', '34322E', '5A564E'], BLK = ['2B2B2B', '343332', '262626', '3A3836'], GREEN = ['5E7E34', '6E8E3C', '4E6C2C', '7E9A46', '88A44E'], BALL = ['4E6A2E', '5E7A36', '6C8640', '7E9448'], DRY = ['8A6E4E', '9A7E5A', '7A6246'], RED = ['9C5046', '94493F', 'A2584C', '8C463E'], PAVE = ['757065', '7C776B', '6D695F', '827D71'], SAND = ['A88C6C', 'B09474', '9E8464'];

export function telMid(front, { rnd, between, ground }) {
  const G = front([0, 0], [1, 0], 0), pick = l => l[Math.floor(rnd() * l.length)], q = (x, y, z) => [x, ground(x, y) + z, -y], lerp = (a, b, t) => a + (b - a) * t;
  const table = (T, s) => { for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T.at(-1)[1]; };
  /** a line of points with lengths: at(s, o) = point s metres along it, o metres to its right */
  const way = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = S.at(-1);
    const p = c => { let i = 1; while (i < S.length - 1 && S[i] < c) i++; const t = (c - S[i - 1]) / (S[i] - S[i - 1]); return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]; };
    const at = (s, o = 0) => { const a = p(s - 2), b = p(s + 2), m = p(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [m[0] + (b[1] - a[1]) / l * o, m[1] - (b[0] - a[0]) / l * o]; };
    const near = (x, y) => { let g = [1e9, 0]; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = S[i] - S[i - 1] || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l / l)), d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < g[0]) g = [d, S[i - 1] + l * t]; } return g; };
    return { at, len, near }; };
  const M = way(MID), E = way(MID2), N = way(L), S = way(KS), K = way(KN), W = way(R2), half = s => table(HALF, s), south = s => table(SOUTH, s), G0 = M.near(228.3, 719.2)[1], G1 = M.near(243.2, 731.1)[1];
  const face = (k, c, p) => G.face(k, c, p.map(v => q(...v)));
  /** flat ground between two ways of going along: a(t), b(t) for t from t0 to t1; a is on the left */
  const band = (k, cs, a, b, t0, t1, z, step, m = 1) => { const n = Math.max(1, Math.round((t1 - t0) / step)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = t0 + (t1 - t0) * i / n, v = t0 + (t1 - t0) * (i + 1) / n, A = a(u), B = b(u), C = b(v), D = a(v), f = (p, r, t) => [lerp(p[0], r[0], t), lerp(p[1], r[1], t), z]; face(k, pick(cs), [f(A, B, (j + 1) / m), f(D, C, (j + 1) / m), f(D, C, j / m), f(A, B, j / m)]); } };
  /** bevelled kerb stones along w at o metres to the right of it; out: +1 shows its face to the right, -1 to the left */
  const kerb = (w, o, out, s0, s1, { h = .42, wd = .24, len = .46, bev = .11, worn = 0, cs = [YEL, BLK] } = {}) => { const n = Math.max(1, Math.round((s1 - s0) / len)), O = typeof o === 'function' ? o : () => o;
    for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n - .012, c = rnd() < worn ? pick(['8E8A80', '9A958A']) : pick(cs[i % 2]), P = (s, d, z) => [...w.at(s, O(s) + out * d), z];
      const r = [[0, -.1], [-.02, h - bev], [-.02 - bev * .8, h], [-wd, h], [-wd, h - .16]];
      for (let j = 1; j < r.length; j++) { const f = [P(a, ...r[j - 1]), P(b, ...r[j - 1]), P(b, ...r[j]), P(a, ...r[j])]; face('paint', c, out > 0 ? f : f.reverse()); }
      if (i % 40 === 0 || i === n - 1) for (const [s, e] of [[a, 1], [b, -1]]) { const f = r.map(v => P(s, ...v)); face('paint', c, out * e > 0 ? f : f.reverse()); } } };
  /** walkable raised strip from o0 (left) to o1 (right) of w */
  const raised = (k, cs, w, o0, o1, s0, s1, z, step = 4) => { const n = Math.max(1, Math.round((s1 - s0) / step)); for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, A = w.at(a), B = w.at(b), f = front(A, B, ground((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)), l = Math.hypot(B[0] - A[0], B[1] - A[1]); f.ramp(k, pick(cs), -.04, l + .04, o1, z, o0, z, { skirt: .02 }); } };
  const line = (w, o, s0, s1, wd = .11, on, gap) => { const O = typeof o === 'function' ? o : () => o, st = on ? on + gap : 4; for (let s = s0; s < s1 - .5; s += st) band('paint', ['D8D6CC', 'CFCDC2'], t => w.at(t, O(t) - wd / 2), t => w.at(t, O(t) + wd / 2), s, Math.min(s1, s + (on || 4)), .062, on || 4); };

  { // ---- concrete slabs, pale before the university, darker behind it
    const pale = ['A29F95', 'A8A59B', '9C998F', 'A5A197'], dull = ['86827C', '8C8882', '7F7B76', '898580'], nd = s => N.near(...M.at(s))[0];
    for (let s = -9; s < M.len + 1; s += 4.5) { const cs = s < 218 ? pale : dull, e = Math.min(M.len + 2, s + 4.47), mid = s > G0 - 4 && s < G1 || s < 0; band('concrete', cs, t => M.at(t, mid ? 0 : half(t) - .1), t => M.at(t, south(t)), s, e, .045, 4.5, 2); band('concrete', cs, t => M.at(t, -nd(t)), t => M.at(t, mid ? 0 : -half(t) + .1), s, e, .045, 4.5, 2); }
    for (const [a, b] of [[2, G0 - 1], [G1 + 1, M.len - 1]]) { line(M, s => half(s) + .22, a, b); line(M, s => -half(s) - .22, a, b); line(M, s => (half(s) + south(s)) / 2 + .1, a + 3, b, .11, 3, 6); line(M, s => -(half(s) + nd(s)) / 2, a + 3, b, .11, 3, 6); }
    line(M, s => south(s) - .12, 2, M.len - 3); line(M, s => -nd(s) + .14, 2, G0 - 26); line(M, s => -nd(s) + .14, G1 + 1, 322);
  }
  { // ---- crossing below the temple: slabs, pavers in the mouths of the two side roads
    const grid = (k, cs, a, b, n, m) => { const A = way(a), B = way(b); band(k, cs, t => A.at(t * A.len), t => B.at(t * B.len), 0, 1, .045, 1 / n, m); };
    grid('concrete', ['86827C', '8C8882', '7F7B76'], [[442.6, 753.2], [449, 755], [461.5, 759.1], [471.7, 764.3], [480, 770], [487.4, 773.8]], [[445.8, 739.9], [455, 740.6], [464, 742.6], [474, 746.4], [483, 752.6], [483.4, 759.6]], 10, 4);
    grid('pavers', PAVE, [[463.7, 737], [465.6, 728.7], [465, 712], [464.6, 700]].map(([x, y]) => [x + 13 - (y < 725 ? 3.2 + (725 - y) * .13 : 0), y]), [[463.7, 742.4], [465.6, 728.7], [465, 712], [464.6, 700]], 12, 4);
    grid('pavers', PAVE, [[482.8, 752.3], [493.8, 749.4], [510, 746.2]], [[476.6, 738], [493.8, 735.8], [509.4, 737.2]], 8, 4);
    for (let s = 0; s < E.len; s += 4.5) { const cs = ['86827C', '8C8882', '7F7B76'], e = Math.min(E.len, s + 4.47), nd = t => N.near(...E.at(t))[0], sd = t => W.near(...E.at(t))[0]; band('concrete', cs, t => E.at(t, .5), t => E.at(t, sd(t)), s, e, .045, 4.5, 2); band('concrete', cs, t => E.at(t, -nd(t)), t => E.at(t, -.5), s, e, .045, 4.5, 2); }
    line(E, .85, 1, E.len); line(E, -.85, 1, E.len); line(E, 4.2, 4, E.len, .11, 3, 6); line(E, -4, 4, E.len, .11, 3, 6); line(W, -.1, 12, W.len);
    // zebra strips west of the temple gate, dashes where the lanes give way
    for (const [a, b, n] of [[[444.4, 748.6], [441.4, 752.6], 4], [[445, 746.4], [447.6, 740.6], 5]]) for (let i = 0; i < n; i++) { const x = lerp(a[0], b[0], (i + .5) / n), y = lerp(a[1], b[1], (i + .5) / n); face('paint', 'CFCDC2', [[x - 1.5, y - .72, .064], [x + 1.4, y + .1, .064], [x + 1.4, y + .56, .064], [x - 1.5, y - .26, .064]]); }
    for (const [a, b] of [[[446, 748.2], [470, 753]], [[449, 752.2], [482, 764.6]]]) line(way([a, b]), 0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), .14, .6, .9);
  }
  // ---- the median: kerbs on both sides, round ends, earth between them
  const ends = (w, h, s, dir) => { const n = 7, c = w.at(s), f = w.at(s + dir), dx = f[0] - c[0], dy = f[1] - c[1], r = h; let k = 0; const p = i => { const a = -Math.PI / 2 + Math.PI * i / n, u = Math.cos(a) * r, v = Math.sin(a) * r; return [c[0] + dx * u - dy * v, c[1] + dy * u + dx * v]; };
    for (let i = 0; i < n; i++) { const A = p(i), B = p(i + 1), m = (P, t) => [lerp(c[0], P[0], t), lerp(c[1], P[1], t)], col = pick([YEL, BLK][k++ % 2]); face('paint', col, [[...A, -.1], [...B, -.1], [...B, .31], [...A, .31]]); face('paint', col, [[...A, .31], [...B, .31], [...m(B, .8), .42], [...m(A, .8), .42]]); face('dust', pick(SAND), [[...m(A, .8), .42], [...m(B, .8), .42], [...c, .4]]); } };
  { // ---- lake to the university
    kerb(M, half, 1, 0, G0, { worn: .07, cs: [OCHRE, SOOT] }); kerb(M, s => -half(s), -1, 0, G0, { worn: .07, cs: [OCHRE, SOOT] }); ends(M, half(0), 0, -1); ends(M, half(G0), G0, 1); raised('dust', ['8C7A5E', '84745A', '948264'], M, -.74, .74, 0, G0, .34);
  }
  { // ---- university to the crossing
    kerb(M, half, 1, G1, M.len); kerb(M, s => -half(s), -1, G1, M.len); ends(M, half(G1), G1, -1); ends(M, half(M.len), M.len, 1); raised('dust', SAND, M, -.42, .42, G1, M.len, .35);
  }
  { // ---- beyond the crossing
    kerb(E, .55, 1, 0, E.len); kerb(E, -.55, -1, 0, E.len); ends(E, .55, 0, -1); raised('dust', SAND, E, -.42, .42, 0, E.len, .35);
  }
  { // ---- outer kerbs, grey pavers in front of them, red footpaths behind them
    const nx = (w, x, y) => w.near(x, y)[1], foot = (w, sd, s0, s1, wide = 2) => { kerb(w, 0, -sd, s0, s1, { h: .21, wd: .15, bev: .03, len: .5, worn: .3 }); raised('pavers', RED, w, sd > 0 ? .12 : -wide, sd > 0 ? wide : -.12, s0, s1, .2); };
    const m = p => M.near(...p)[1], sp = t => south(t) + .02, pav = (s0, s1, o0, o1, cs = PAVE) => band('pavers', cs, t => M.at(t, o0(t)), t => M.at(t, o1(t)), s0, s1, .05, 3, 2), ks = t => S.near(...M.at(t))[0], kn = t => K.near(...M.at(t))[0], nd = t => N.near(...M.at(t))[0];
    // south
    for (const [a, b] of [[[108, 545], [174.6, 590]], [[182.6, 600], [296.4, 727]], [[301.6, 727], [312, 726]], [[355.4, 725], [418, 730]]]) foot(S, 1, Math.max(0, nx(S, ...a)), nx(S, ...b));
    pav(0, m([313, 736]), sp, ks); pav(m([313, 736]), m([348, 736]), sp, () => 7.5, ['7E705C', '857763', '776A57', '8B7D69']); pav(m([346, 736]), m([419, 740]), sp, ks);
    // north: only dusty pavers at road level up to the university, kerb and footpath along the long wall behind it
    band('pavers', ['85786A', '8C8072', '7C7064', '91836F'], t => N.at(t, -2), t => N.at(t, 0), 18, nx(N, 208, 699), .05, 3); foot(K, -1, nx(K, 243, 740), nx(K, 331, 743)); pav(m([245, 733]), m([331, 736]), t => -Math.max(kn(t), nd(t) + .02), t => -nd(t));
    { // parked vehicles stand on a strip 3.4 m wide between the white line and the kerb of the shops beyond the crossing
      const F = way(L.filter(p => p[0] >= 471)), wide = s => 3.4 * Math.max(0, Math.min(1, (s - 5) / 6)), pts = []; for (let s = 5; s <= 74; s += 2) pts.push(F.at(s, -wide(s)));
      band('concrete', ['86827C', '8C8882', '7F7B76', '898580'], t => F.at(t, -wide(t) - .1), t => F.at(t, .1), 5, 74, .045, 4.5, 2); const Q = way(pts); foot(Q, -1, 0, Q.len, 2.4); }
    // south, beyond the crossing
    const T = way(R2.map(([x, y]) => [x + 1.2, y - 2.3])); foot(T, 1, 26, T.len, 2.4); band('pavers', PAVE, t => W.at(t, 0), t => W.at(t, 2.5), 22, W.len - 1, .05, 3);
  }
  { // ---- lamps: steel pole with two arms on a painted concrete foot; rings on every second one before the university
    const lamp = (w, s, ring) => { const [x, y] = w.at(s), a = w.at(s, 1), f = front([x, y], [a[0], a[1]], ground(x, y)), C = 'A9ADAE'; // u: to the south
      f.box('paint', 'D06A2A', -.26, .26, .3, .52, -.26, .26).box('paint', '4E8A3C', -.2, .2, .52, .64, -.2, .2).rod('plain', C, [[0, .6, 0], [0, 4.4, 0], [0, 8.9, 0]], [.095, .075, .05], 9).box('plain', '8E9294', -.09, .09, 1.1, 1.55, -.1, .1);
      for (const e of [-1, 1]) { f.rod('plain', C, [[0, 8.3, 0], [e * .7, 8.62, 0], [e * 1.75, 8.86, 0]], [.035, .03, .028], 6).rod('plain', C, [[0, 7.55, 0], [e * .34, 7.75, 0], [e * .5, 8.15, 0], [e * .34, 8.42, 0]], .016, 5).box('plain', 'C9CCCB', Math.min(e * 1.7, e * 2.4), Math.max(e * 1.7, e * 2.4), 8.83, 8.92, -.12, .12).box('plain', 'E9E7DA', Math.min(e * 1.8, e * 2.36), Math.max(e * 1.8, e * 2.36), 8.815, 8.832, -.09, .09); }
      f.post(0, 0);
      if (ring) { const draw = (c, W, H) => { const r = H / 2, D = (col, k, a = 0, b = 7) => { c.fillStyle = col; c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, r * k, a, b); c.fill(); }; D('#c8432c', .98, Math.PI, 2 * Math.PI); D('#2e7a48', .98, 0, Math.PI); D('#e8e6dc', .66); D('#e8e6dc', .66, 0, 7); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H * .27}px sans-serif`; c.fillStyle = '#d0762e'; c.fillText('G2', W * .43, H * .51); c.fillStyle = '#2e6a9a'; c.fillText('0', W * .67, H * .51); c.strokeStyle = 'rgba(245,240,225,.75)'; c.lineWidth = H * .035; c.setLineDash([H * .03, H * .025]); c.beginPath(); c.arc(W / 2, H / 2, r * .82, 0, 7); c.stroke(); };
        f.sign(.12, 1.12, 4.1, 5.1, 0, draw, { clear: true, both: true, res: 2 }).rod('plain', C, [[0, 4.35, 0], [.16, 4.35, 0]], .02, 5).rod('plain', C, [[0, 4.85, 0], [.16, 4.85, 0]], .02, 5); } };
    [2.8, 24, 46.5, 68.5, 90.3, 115, 139.8, 164.5, 189].forEach((s, i) => lamp(M, s, i % 2 === 0 && i));
    for (const s of [230.4, 252.8, 277.3, 301.8, 326, 351.9, 376.9, 401.8, 427]) lamp(M, s); for (const s of [2, 26, 50]) lamp(E, s);
  }
  { // ---- signs at the two ends beside the university gate
    for (const [s, h] of [[G1 + 1.2, .75], [G1 + 2.6, 1.05], [G0 - 1.2, .95]]) { const [x, y] = M.at(s), a = M.at(s, 1), f = front([x, y], a, ground(x, y) + .34); f.box('paint', '2E2C2A', -.05, .05, 0, h * .5, -.02, .02).box('paint', '34302C', -.13, .13, h * .45, h, -.025, .025).box('paint', 'C49A2E', -.1, .1, h * .62, h * .7, .025, .03); f.post(0, 0); }
  }
  { // ---- plants: hedges, weeds and thin dry trees before the university; ball-shaped trees with twisted stems, reflectors and sand behind it
    const spot = (w, s, o) => { const [x, y] = w.at(s, o), a = w.at(s + .5, o); return front([x, y], a, ground(x, y) + .34); };
    const shrub = (w, s, o, r, h, cs = GREEN, n = 60, sz = .13) => spot(w, s, o).leaves(cs, [0, h * .5, 0], [r, h * .55, Math.min(r, .7)], n, sz, .7);
    const ball = (w, s, o, h, R, n = 260) => { const r = R * .5, f = spot(w, s, o), l = between(-.07, .07); for (let i = 0; i < 4; i++) { const p = [], t0 = i * 1.57 + rnd(); for (let j = 0; j <= 6; j++) { const t = j / 6; p.push([l * t + Math.cos(t0 + t * 4) * .055 * (1.1 - t * .3), -.05 + (h - r * .6) * t, Math.sin(t0 + t * 4) * .055 * (1.1 - t * .3)]); } f.rod('plain', pick(['75614A', '685540', '806C50']), p, .02, 5, false); } f.leaves(BALL, [l, h, 0], [r, r * 1.1, r], n, .11, .75).leaves(BALL, [l, h, 0], [r * .55, r * .7, r * .55], n * .3, .16, .6); f.post(0, 0); };
    const thin = (w, s, o, h, dry) => { const f = spot(w, s, o), l = between(-.2, .2); f.rod('plain', '6E5C48', [[0, -.05, 0], [l * .4, h * .5, 0], [l, h * .72, 0]], [.05, .04, .028], 6, false); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = between(.25, .7), z = h * between(.72, 1.05); f.rod('plain', '7A6650', [[l * .8, h * between(.5, .72), 0], [l + Math.cos(a) * r, z, Math.sin(a) * r * .7]], .012, 4, false); } f.leaves(dry ? DRY : GREEN, [l, h * .88, 0], [.62, h * .2, .5], dry ? 90 : 220, dry ? .1 : .15, .6); f.post(0, 0); };
    for (let s = 8; s < G0 - 3; s += between(1.1, 2.6)) shrub(M, s, between(-.45, .45), between(.2, .5), between(.12, .35), rnd() < .3 ? DRY : GREEN, 46, .085);
    for (const [a, b, h] of [[62, 84, .75], [85, 98, .55], [104, 116, .6], [122, 134, .5]]) for (let s = a; s < b; s += .85) shrub(M, s, between(-.2, .2), .72, h * between(.8, 1.15), GREEN, 95, .14);
    for (const [s, h, d] of [[13, 2.9, 1], [29, 1.4, 0], [40, 2.3, 1], [46, 3.3, 1], [51.5, 2.6, 1], [56, 3.4, 0], [100, 2.6, 1], [112, 2.6, 1], [119, 2.5, 1], [126, 2.6, 1], [141, 2.7, 1], [154, 2.4, 1], [166, 1.6, 0], [175, 2.6, 1], [186, 1.5, 0], [198, 1.4, 0]]) thin(M, s, between(-.2, .2), h, d);
    for (const [s, h, r] of [[233.8, 2.1, .3], [237, 2.3, .42], [240.1, 2.1, .32], [258.6, 2.2, .46], [261.1, 2.5, .44], [263.9, 2.1, .3], [329.9, 2.7, .5], [332.5, 2.8, .52], [335.1, 2.6, .52], [338, 2.5, .44], [355.8, 2.4, .42], [358.2, 2.5, .48], [360.4, 2.2, .3], [363.3, 2.6, .5], [385.4, 2.4, .5], [388.2, 2.4, .42], [407, 2.4, .5], [410, 2.3, .36], [412.6, 2.6, .5]]) ball(M, s, between(-.12, .12), h, r);
    for (let s = G1 + 2; s < M.len - 2; s += between(3, 7)) shrub(M, s, between(-.3, .3), between(.15, .3), between(.1, .3), rnd() < .5 ? DRY : GREEN, 34, .08);
    for (let s = 418; s < M.len - 1; s += .8) shrub(M, s, between(-.15, .15), between(.4, .6), between(.5, 1), GREEN, 70, .13);
    for (const s of [4.6, 7, 8.8, 11.7, 14.4, 39, 48, 57]) ball(E, s, 0, between(2.2, 2.6), between(.42, .55), 220);
    for (let s = 20; s < E.len; s += .9) { shrub(E, s, between(-.15, .15), .5, between(.4, .9), GREEN, 60, .13); if (rnd() < .45) shrub(E, s, between(-.3, .3), .4, 1, ['B8347A', 'C8488A', 'A82C6A'], 16, .09); }
    // yellow reflectors on the kerbs
    for (const [w, h, a, b] of [[M, half, G1 + 2, M.len - 1], [E, () => .55, 1, E.len]]) for (let s = a, i = 0; s < b; s += 1.75, i++) { const o = (i % 2 ? 1 : -1) * (h(s) - .14), f = spot(w, s, o), t = between(-.3, .3); for (const e of [1, -1]) { const p = [[0, .06, 0], [e * .07, .16, t * .05], [e * .05, .27, t * .08], [0, .32, t * .1], [-e * .05, .27, t * .08], [-e * .07, .16, t * .05]]; f.face('paint', 'E8B021', p); } f.rod('plain', '2A2A2A', [[0, 0, 0], [0, .08, 0]], .014, 4); }
  }
}
