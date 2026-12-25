// From Telankhedi temple to the headquarters of Western Coalfields: what the sections share. tools: frames, walls along points, trees, lamps, stalls; along: kerbs, paving, slabs and painted lines that follow the road.
import { fillRect, line } from './exact.js?10730b49';
import { L, beside } from './wcl_road.js?10730b49';

const K = '1C1C1E', BAMBOO = ['9A8668', 'A89272', '8A7658'], BARK = '5A4A3E', CREEP = ['5E7A34', '6E8A3A', '4A6428', '86984A'], WEED = ['6E8A3C', '7E9A46', '5A7430', '94A450'];
const YEL = ['C4982C', 'BA8E2A', 'C89F38', 'B4882A'], BLK = ['2B2B2B', '343332', '262626', '3A3836'], SAND = ['A88C6C', 'B09474', '9E8464'];
/** what both sides share; P: the edge of the tarmac on this side; another road (web/tvt_road.js) gives its own beside and left edge */
export const tools = (front, { rnd, between, ground }, P, { beside: beside_ = beside, left = L } = {}) => {
  const isL = P === left, pick = l => l[Math.floor(rnd() * l.length)], lerp = (a, b, t) => a + (b - a) * t;
  const out = (x, y) => { const a = beside_(P, x, y, 0), b = beside_(P, x, y, 1); return [b[0] - a[0], b[1] - a[1]]; }; // direction away from the road
  /** frame of a thing standing at (x, y): u to the right as seen from the road, d towards the road, height 0 = the ground there */
  const fr = (x, y, turn = 0, up = 0) => { const n = out(x, y), c = Math.cos(turn), s = Math.sin(turn), e = [n[1], -n[0]], q = [e[0] * c - n[0] * s, e[1] * c - n[1] * s]; return front([x, y], [x + q[0], y + q[1]], ground(x, y) + up); };
  /** height of the ground at (u, d) in front of f */
  const lie = (f, u, d) => ground(...f.xy(u, d)) - f.base;
  /** walk along points (left to right as seen from the road): cb(frame, length, rise of the ground, index, share of the way at both ends) */
  const run = (pts, cb) => { const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], f = front(a, b, ground(...a)); cb(f, l[i] - l[i - 1], ground(...b) - ground(...a), i - 1, l[i - 1] / l.at(-1), l[i] / l.at(-1)); } };
  /** the same points, set at most step metres apart */
  const fine = (pts, step) => { const p = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 1; j <= n; j++) p.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); } return p; };
  /** four-cornered patch of ground given in points of the map, counted round */
  const lay = (k, c, [a, b, p, q], lift = .06, n = 4, m = 3) => { const G = front([0, 0], [1, 0], 0), cs = [c].flat(), at = (s, t) => { const x = lerp(lerp(a[0], b[0], s), lerp(q[0], p[0], s), t), y = lerp(lerp(a[1], b[1], s), lerp(q[1], p[1], s), t); return [x, ground(x, y) + lift, -y]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) G.face(k, cs[(i * 5 + j * 3) % cs.length], [at(i / n, j / m), at((i + 1) / n, j / m), at((i + 1) / n, (j + 1) / m), at(i / n, (j + 1) / m)]); };
  /** striped iron tube round a young tree */
  const guard = (x, y, h = 1.55, { c = ['5FA08A', 'E2E4DC', '3E7A66', 'D8DAD2'], r = .055, lean = [0, 0], sapling = 0, turn = 0 } = {}) => { const f = fr(x, y), n = Math.round(h / .17), at = i => [lean[0] * i / n, -.05 + (h + .05) * i / n, lean[1] * i / n]; for (let i = 0; i < n; i++) f.rod('plain', c[(i + turn) % c.length], [at(i), at(i + 1)], r, 6, false); f.rod('plain', c[1], [at(n), at(n).map((v, i) => v + (i === 1 ? .015 : 0))], r * .96, 6).post(0, 0);
    if (sapling) { f.rod('plain', '7A6A4A', [at(n), [lean[0] + .05, h + sapling, .04]], .014, 4, false); f.leaves(WEED, [lean[0] + .05, h + sapling, .04], [.34, .22, .34], 22, .15, .7); } return f; };
  /** tree in the frame of its foot. trunk: [[u, z, d, radius] ...]; limbs: [[u, z, d, radius at its root, size of its leaf cloud (0: bare)] ...] grow from the top of the trunk */
  const tree = (x, y, trunk, limbs, cs, { c = BARK, n = 170, s = .3, flat = .62, seg = 9, bend = .16, block = true, sub = 2 } = {}) => { const f = fr(x, y), T = trunk.at(-1); f.rod('plain', c, trunk.map(p => p.slice(0, 3)), trunk.map(p => p[3]), seg, false);
    for (const [u, z, d, r, q = 1.6] of limbs) { const m = [lerp(T[0], u, .45), lerp(T[1], z, .45) + bend * Math.hypot(u - T[0], d - T[2]), lerp(T[2], d, .45)], m2 = [lerp(m[0], u, .5), lerp(m[1], z, .5) + bend * .4, lerp(m[2], d, .5)]; f.rod('plain', c, [T.slice(0, 3), m, m2, [u, z, d]], [r, r * .75, r * .5, r * .18], 6, false);
      for (let i = 0; i < sub; i++) { const a = rnd() * 6.283, e = [u + Math.cos(a) * q * 1.1, z + between(.1, .7) * q, d + Math.sin(a) * q * 1.1]; f.rod('plain', c, [m2, [lerp(m2[0], e[0], .5), lerp(m2[1], e[1], .5) + .15, lerp(m2[2], e[2], .5)], e], [r * .4, r * .25, .012], 4, false); if (q) f.leaves(cs, e, [q * .8, q * .8 * flat, q * .8], Math.round(n * .45), s, .7); }
      if (q) f.leaves(cs, [u, z + q * .15, d], [q, q * flat, q], n, s, .75); }
    if (block) f.post(trunk[0][0], trunk[0][2]); return f; };
  /** ground cover and shrubs: clouds of leaves standing on the ground at (x, y), rx wide, h high */
  const bush = (x, y, rx, h, cs = CREEP, n = 60, s = .22, { rd = rx * .8, z = 0 } = {}) => { const f = fr(x, y, 0, z); f.leaves(cs, [0, h * .48, 0], [rx, h * .52, rd], n, s, .7); return f; };
  // ---- what the food stalls are made of
  const DISH = ['#c8842e', '#b5462a', '#e0c070', '#7a9a3e', '#d8b48a', '#8a3a22', '#e8dcc0', '#5a3a26'];
  /** photographs of dishes: rows and columns of plates on dark tiles inside the box x, y, w, h (shares) */
  const plates = (x, y, w, h, n, m, seed = 3, ground_ = '#3a2c24') => (c, W, H) => { let q = seed * 7919 + 1; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = (x + w * (i + .04) / n) * W, b = (y + h * (j + .05) / m) * H, l = w / n * .92 * W, t = h / m * .8 * H; fillRect(c, r() > .4 ? ground_ : '#d8cbb0', a, b, l, t); c.fillStyle = '#efeae0'; c.beginPath(); c.ellipse(a + l / 2, b + t / 2, l * .42, t * .42, 0, 0, 7); c.fill(); for (let k = 0; k < 7; k++) { c.fillStyle = DISH[Math.floor(r() * 8)]; c.beginPath(); c.ellipse(a + l * (.3 + .4 * r()), b + t * (.3 + .4 * r()), l * .13, t * .14, r() * 3, 0, 7); c.fill(); } fillRect(c, 'rgba(70,40,20,.55)', a + l * .2, b + t * 1.06, l * .6, t * .1); } };
  const txt = (t, x, y, s, f, o = {}) => (c, w, h) => line(c, t, x * w, y * h, s * h, f, { align: 'center', ...o, w: (o.w ?? .94) * w });
  const board = (bg, ...l) => (c, w, h) => { if (bg) fillRect(c, bg, 0, 0, w, h); for (const q of l) q(c, w, h); };
  const band = (f, x, y, w, h) => (c, W, H) => fillRect(c, f, x * W, y * H, w * W, h * H);
  const wheel = (f, u, z, d, r, { spokes = 0, c = K, w = .06 } = {}) => { if (!spokes) { f.rod('plain', c, [[u, z, d - w], [u, z, d + w]], r, 14).rod('plain', '8A5A3E', [[u, z, d + w], [u, z, d + w + .015]], r * .5, 8); return; } const p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.2832; p.push([u + Math.cos(a) * r, z + Math.sin(a) * r, d]); } f.rod('plain', c, p, .024, 5, false).rod('plain', c, [[u, z, d - .06], [u, z, d + .07]], .06, 7); for (let i = 0; i < spokes; i++) { const a = i / spokes * 6.2832; f.rod('plain', c, [[u, z, d], [u + Math.cos(a) * r, z + Math.sin(a) * r, d]], .012, 4, false); } };
  /** bamboo pole */
  const cane = (f, u, d, h, lean = [0, 0], c = pick(BAMBOO)) => { f.rod('plain', c, [[u, lie(f, u, d) - .1, d], [u + lean[0], h, d + lean[1]]], [.034, .026], 6, false); f.post(u, d); return f; };
  /** sagging tarpaulin between points [u, z, d]; lower side a shade darker */
  const tarp = (f, c, a, b, p, q, sag = .22, { under = '2A2A28', n = 12, m = 6, wave = .05 } = {}) => { f.cloth(c, [a, b, p, q], n, m, sag, wave); f.cloth(under, [a, b, p, q].map(([u, z, d]) => [u, z - .02, d]), n, m, sag, wave); return f; };
    /** painted rings on a trunk: pts [[u, z, d, radius] ...] as given to tree; rings [[z0, z1, colour] ...] */
  const rings = (f, trunk, list) => { const p = z => { let i = 1; while (i < trunk.length - 1 && trunk[i][1] < z) i++; const [a, b] = [trunk[i - 1], trunk[i]], t = Math.max(0, Math.min(1, (z - a[1]) / (b[1] - a[1] || 1e-9))); return a.map((v, j) => lerp(v, b[j], t)); }; for (const [z0, z1, c] of list) { const q = [p(z0), p((z0 + z1) / 2), p(z1)]; f.rod('paint', c, q.map(v => v.slice(0, 3)), q.map(v => v[3] * 1.03 + .008), 11, false); } return f; };
  /** the street lamp of this road at (x, y): grey pole on a concrete foot, one arm over the road (arms: 2 = one each way along u), flat LED head, black band with a number */
  const lamp = (x, y, { h = 9.4, arm = 2.1, arms = 1, turn = 0, c = 'A3A8AA', band: b = true, foot = [.34, .34, .3], lean = 0, fc = '9A968C' } = {}) => { const f = fr(x, y, turn); if (foot) f.box('concrete', fc, -foot[0], foot[0], -.2, foot[1], -foot[2], foot[2]); f.rod('plain', c, [[0, 0, 0], [lean * .5, h * .5, 0], [lean, h, 0]], [.085, .068, .045], 8);
    if (b) f.rod('plain', '1E1E20', [[lean * .2, 1.75, 0], [lean * .24, 2.1, 0]], .088, 8, false); for (const e of arms === 2 ? [-1, 1] : [0]) { const q = (r, z) => e ? [lean + e * r, z, 0] : [lean, z, r]; f.rod('plain', c, [q(0, h - .15), q(arm * .45, h + .18), q(arm, h + .3)], [.036, .032, .028], 6).rod('plain', c, [q(0, h - .8), q(arm * .3, h - .1)], .016, 5); const A = arm - .05, B = arm + .6; e ? f.box('plain', 'C9CCCB', lean + Math.min(e * A, e * B), lean + Math.max(e * A, e * B), h + .27, h + .35, -.12, .12).box('plain', 'E9E7DA', lean + Math.min(e * (A + .1), e * (B - .05)), lean + Math.max(e * (A + .1), e * (B - .05)), h + .255, h + .272, -.09, .09) : f.box('plain', 'C9CCCB', lean - .12, lean + .12, h + .27, h + .35, A, B).box('plain', 'E9E7DA', lean - .09, lean + .09, h + .255, h + .272, A + .1, B - .05); }
    f.post(0, 0); return f; };
  /** high mast with floodlights round its head */
  const mast = (x, y, { h = 16, n = 6, c = 'A8ADAE', r = .2 } = {}) => { const f = fr(x, y); f.box('concrete', '9A968C', -.6, .6, -.2, .35, -.6, .6).rod('plain', c, [[0, .3, 0], [0, h * .5, 0], [0, h, 0]], [r, r * .72, r * .42], 12).rod('plain', c, [[0, h, 0], [0, h + 1.3, 0]], .018, 5); const p = i => { const a = i / 12 * 6.2832; return [Math.cos(a) * .95, h - .15, Math.sin(a) * .95]; }; f.rod('plain', '7E8486', Array.from({ length: 13 }, (_, i) => p(i)), .035, 5, false); for (let i = 0; i < 12; i += 3) f.rod('plain', '7E8486', [[0, h - .15, 0], p(i)], .025, 5, false);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + .3, g = f.turned(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0, h - .55); g.box('plain', '4A4E50', -.24, .24, 0, .36, -.14, .14).box('plain', 'E9E7DA', -.2, .2, -.012, 0, -.11, .11); } f.post(0, 0); return f; };
  return { isL, pick, lerp, fr, lie, run, fine, lay, tree, rings, bush, guard, plates, txt, board, band, wheel, cane, tarp, lamp, mast };
};

/** what follows a line of points; w = way(points) */
export const along = (front, { rnd, ground }) => {
  const G = front([0, 0], [1, 0], 0), pick = l => l[Math.floor(rnd() * l.length)], q = (x, y, z) => [x, ground(x, y) + z, -y], lerp = (a, b, t) => a + (b - a) * t;
  const table = (T, s) => { for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T.at(-1)[1]; };
  /** a line of points with lengths: at(s, o) = point s metres along it, o metres to its right */
  const way = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = S.at(-1);
    const p = c => { let i = 1; while (i < S.length - 1 && S[i] < c) i++; const t = (c - S[i - 1]) / (S[i] - S[i - 1]); return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]; };
    const at = (s, o = 0) => { const a = p(s - 2), b = p(s + 2), m = p(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [m[0] + (b[1] - a[1]) / l * o, m[1] - (b[0] - a[0]) / l * o]; };
    const near = (x, y) => { let g = [1e9, 0]; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = S[i] - S[i - 1] || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l / l)), d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < g[0]) g = [d, S[i - 1] + l * t]; } return g; };
    return { at, len, near }; };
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
  const stripe = (w, o, s0, s1, wd = .11, on, gap) => { const O = typeof o === 'function' ? o : () => o, st = on ? on + gap : 4; for (let s = s0; s < s1 - .5; s += st) band('paint', ['D8D6CC', 'CFCDC2'], t => w.at(t, O(t) - wd / 2), t => w.at(t, O(t) + wd / 2), s, Math.min(s1, s + (on || 4)), .062, on || 4); };
  const ends = (w, h, s, dir) => { const n = 7, c = w.at(s), f = w.at(s + dir), dx = f[0] - c[0], dy = f[1] - c[1], r = h; let k = 0; const p = i => { const a = -Math.PI / 2 + Math.PI * i / n, u = Math.cos(a) * r, v = Math.sin(a) * r; return [c[0] + dx * u - dy * v, c[1] + dy * u + dx * v]; };
    for (let i = 0; i < n; i++) { const A = p(i), B = p(i + 1), m = (P, t) => [lerp(c[0], P[0], t), lerp(c[1], P[1], t)], col = pick([YEL, BLK][k++ % 2]); face('paint', col, [[...A, -.1], [...B, -.1], [...B, .31], [...A, .31]]); face('paint', col, [[...A, .31], [...B, .31], [...m(B, .8), .42], [...m(A, .8), .42]]); face('dust', pick(SAND), [[...m(A, .8), .42], [...m(B, .8), .42], [...c, .4]]); } };
  return { G, pick, q, lerp, table, way, face, band, kerb, raised, line: stripe, ends };
};
