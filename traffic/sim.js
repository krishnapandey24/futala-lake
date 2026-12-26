// How the traffic drives. Knows nothing about pictures or networks: the game server runs it for everybody, and a browser that plays alone runs it by itself.
// Places are x, z in metres; a direction h points along (cos h, -sin h); q is metres to the left of the middle of a lane. People drive on the left.

// size: half length, half width (as in web/vehicles.js and web/drive.js); top in m/s; heavy ones keep to the large roads; share: how many of 100
const BIKE = { bike: true, acc: 2.3, gap: .9, wait: .75 }, CAR = { acc: 1.9, gap: 1.5, wait: 1.1 };
export const KINDS = {
  splendor: { ...BIKE, share: 14, size: [.88, .3], top: 15 }, shine: { ...BIKE, share: 8, size: [.88, .3], top: 15 }, pulsar: { ...BIKE, share: 5, size: [.88, .3], top: 18 }, fz: { ...BIKE, share: 4, size: [.98, .33], top: 18 }, bullet: { ...BIKE, share: 2, size: [1.05, .34], top: 16 }, hunter: { ...BIKE, share: 1.5, size: [1.0, .34], top: 17 },
  activa: { ...BIKE, share: 12, size: [.88, .3], top: 13 }, jupiter: { ...BIKE, share: 7, size: [.88, .3], top: 13 },
  auto: { share: 11, acc: 1.3, gap: 1.1, wait: .9, size: [1.3, .66], top: 11.5 },
  swift: { ...CAR, share: 4, size: [1.93, .87], top: 17 }, dzire: { ...CAR, share: 4, size: [1.99, .87], top: 17 }, wagonr: { ...CAR, share: 4, size: [1.84, .82], top: 16 }, alto: { ...CAR, share: 3.5, size: [1.71, .75], top: 15.5 }, creta: { ...CAR, share: 3, size: [2.15, .9], top: 18 }, nexon: { ...CAR, share: 2.5, size: [1.98, .88], top: 18 },
  brezza: { ...CAR, share: 2.5, size: [1.99, .88], top: 17 }, punch: { ...CAR, share: 2.5, size: [1.92, .87], top: 17 }, ertiga: { ...CAR, share: 2.5, size: [2.2, .87], top: 16 }, innova: { ...CAR, share: 2, size: [2.29, .89], top: 17 },
  eeco: { ...CAR, share: 2.5, acc: 1.5, size: [1.84, .76], top: 14 }, bolero: { ...CAR, share: 2.5, acc: 1.3, size: [2.7, .95], top: 13.5 }, ace: { ...CAR, share: 3, acc: 1.1, size: [1.89, .76], top: 12.5 },
  lorry: { share: 1.7, acc: .9, gap: 2, wait: 1.5, size: [3.36, 1.33], top: 12, heavy: true }, hauler: { share: .8, acc: .7, gap: 2.2, wait: 1.7, size: [4.31, 1.33], top: 11.5, heavy: true }, citybus: { share: 2.5, acc: .9, gap: 2, wait: 1.5, size: [4.65, 1.29], top: 12.5, heavy: true },
};
export const FIRST = 10000, SLOTS = 320; // numbers of the traffic's vehicles: FIRST .. FIRST + SLOTS - 1. A number is always the same vehicle in the same colour
export const FLAGS = { brake: 1, horn: 2, left: 4, right: 8 };
const random = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Which model each number is, and a number from 0 to 1 for its colour and the like */
export const FLEET = (() => { // any few of them in a row are a good mixture
  const l = Object.entries(KINDS), sum = l.reduce((a, [, k]) => a + k.share, 0), due = l.map(([, k], i) => (i * .37) % 1), r = random(5), out = [];
  for (let i = 0; i < SLOTS; i++) { l.forEach(([, k], j) => { due[j] += k.share / sum; }); let b = 0; due.forEach((d, j) => { if (d > due[b]) b = j; }); due[b]--; out.push({ file: l[b][0], kind: l[b][1], tint: r() }); } return out;
})();

const LIMIT = [7.6, 11.5, 14.2], SIDE = 2.1; // m/s on small, middle and large roads; how hard one goes round a bend, m/s2
const AMBER = 3, CLEAR = 1.6; // seconds of amber, and of red for all
export const VIEW = 330; // metres around a player in which the traffic is told of
const NEAR = 215, FAR = 420, GONE = 480; // new vehicles appear between NEAR and FAR from every player, and go beyond GONE
const DENSE = [1 / 62, 1 / 36, 1 / 24]; // vehicles for each metre of one direction, on small, middle and large roads
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ------------------------------------------------------------- the streets
/** Makes the streets out of net.json: lanes, the ways across each junction, and which of these get in each other's way */
export function makeNet(data) {
  const line = (x, z, w, extra) => { // x, z: points; w: half the free width at each
    const n = x.length, S = [0], h = []; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); h.push(Math.atan2(-(z[b] - z[a]), x[b] - x[a])); }
    return { x, z, w, S, h, len: S[n - 1], ...extra };
  };
  const roads = data.roads.map((r, i) => { const x = [], z = [], w = []; for (let k = 0; k < r.p.length; k += 3) { x.push(r.p[k]); z.push(r.p[k + 1]); w.push(r.p[k + 2]); } return line(x, z, w, { i, name: r.name, a: r.a, b: r.b, big: r.big, ways: [], into: [], on: [], stops: [] }); });
  const nodes = data.nodes.map((n, i) => ({ ...n, i, arms: [], ways: [], on: [] }));
  for (const r of roads) {
    nodes[r.b].arms.push(r); r.twin = roads.find(o => o !== r && o.a === r.b && o.b === r.a && o.name === r.name) || null;
    if (r.big < 2) { r.tight = []; let t = null; r.w.forEach((w, i) => { if (w >= 1.05) return; if (t && r.S[i] - t.b < 14) { t.b = r.S[i]; t.w = Math.min(t.w, w); } else r.tight.push(t = { a: r.S[i], b: r.S[i], w }); }); } // too narrow for two
    const v = r.x.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(r.x.length - 1, i + 2), bend = Math.abs(wrap(r.h[b] - r.h[a])) / Math.max(1, r.S[b] - r.S[a]); return Math.min(LIMIT[r.big], Math.sqrt(SIDE / Math.max(bend, 1e-4)), r.w[i] < 1 ? 6 : 99); });
    for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 1.5 * (r.S[i + 1] - r.S[i]))); r.v = v;
  }
  for (const n of nodes) {
    for (const a of n.arms) for (const b of roads) {
      if (b.a !== n.i || b === a.twin && !n.gate && n.arms.length > 1) continue; const e = a.x.length - 1, x0 = a.x[e], z0 = a.z[e], x1 = b.x[0], z1 = b.z[0], h0 = a.h[e], h1 = b.h[0], d = Math.hypot(x1 - x0, z1 - z0), back = b === a.twin, k = back ? Math.max(5, d * 1.3) : d * .4, m = Math.max(8, Math.round(d / 1.5)), X = [], Z = [], W = [];
      for (let i = 0; i <= m; i++) { const t = i / m, u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], p = (a0, a1, d0, d1) => c[0] * a0 + c[1] * (a0 + d0 * k) + c[2] * (a1 - d1 * k) + c[3] * a1; X.push(p(x0, x1, Math.cos(h0), Math.cos(h1))); Z.push(p(z0, z1, -Math.sin(h0), -Math.sin(h1))); W.push(a.w[e] + (b.w[0] - a.w[e]) * t); }
      const turn = wrap(h1 - h0), w = line(X, Z, W, { way: true, from: a, to: b, node: n, turn, on: [], hurts: new Set(), i: n.ways.length }); let v = LIMIT[Math.max(a.big, b.big)]; for (let i = 2; i < w.h.length - 2; i++) v = Math.min(v, Math.sqrt(SIDE / Math.max(1e-3, Math.abs(wrap(w.h[i + 2] - w.h[i - 2])) / (w.S[i + 2] - w.S[i - 2])))); w.v = w.x.map(() => Math.max(2.4, v)); a.ways.push(w); b.into.push(w); n.ways.push(w);
    }
    for (const p of n.ways) for (const q of n.ways) if (p !== q && p.from !== q.from && (p.to === q.to || p.x.some((x, i) => q.x.some((u, j) => Math.hypot(u - x, q.z[j] - p.z[i]) < 2.3)))) p.hurts.add(q);
    n.arms.sort((a, b) => a.h.at(-1) - b.h.at(-1)); n.arms.forEach((r, i) => { r.arm = i; });
  }
  // squares of 16 m, to find the road under a place
  const cells = new Map(), key = (x, z) => Math.floor(x / 16) * 4000 + Math.floor(z / 16); for (const r of roads) r.x.forEach((x, i) => { const k = key(x, r.z[i]), c = cells.get(k) || cells.set(k, []).get(k); if (!c.includes(r)) c.push(r); });
  /** Where on road r a place is: metres along and to the left of its middle */
  function on(r, x, z) { let b = null; for (let i = 1; i < r.x.length; i++) { const ax = r.x[i - 1], az = r.z[i - 1], dx = r.x[i] - ax, dz = r.z[i] - az, l = r.S[i] - r.S[i - 1], t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (!b || d < b.d) b = { r, d, s: r.S[i - 1] + l * t, q: ((x - ax) * dz - (z - az) * dx) / l, i, t }; } b.w = r.w[b.i - 1] + (r.w[b.i] - r.w[b.i - 1]) * b.t; b.h = r.h[b.i]; return b; }
  /** All lanes at a place */
  function under(x, z, far) { const l = new Set(); for (const a of [-16, 0, 16]) for (const b of [-16, 0, 16]) for (const r of cells.get(key(x + a, z + b)) || []) l.add(r); return [...l].map(r => on(r, x, z)).filter(p => p.d < p.w + far).sort((a, b) => a.d - b.d); }
  const net = { nodes, roads, under, on, signals: [] };

  // ---- signals
  /** list: places [x, z]. At a junction every arm gets its turn; along a road, where a side street or a crossing is, both directions go and stop together */
  net.setSignals = list => {
    for (const r of roads) r.stops = []; net.signals = []; const used = new Set();
    for (const [x, z] of list) {
      const n = nodes.filter(n => !n.gate).map(n => [Math.hypot(n.x - x, n.z - z), n]).sort((a, b) => a[0] - b[0])[0];
      if (n && n[0] < 34) { if (used.has(n[1])) continue; used.add(n[1]); const m = n[1], g = { x: m.x, z: m.z, node: m, arms: [], long: 0, shift: (m.i * 13) % 40 }; if (m.arms.length < 3) { for (const r of m.arms) { g.arms.push({ r, s: r.len, from: 0, green: 24 }); } g.long = 24 + AMBER + 11; } else for (const r of m.arms) { const green = r.big === 2 ? 17 : r.big ? 12 : 10; g.arms.push({ r, s: r.len, from: g.long, green }); g.long += green + AMBER + CLEAR; } net.signals.push(g); }
      else { const l = under(x, z, 9), g = { x, z, arms: [], long: 24 + AMBER + 11, shift: Math.abs(Math.round(x * 3 + z)) % 38 }; for (const p of l) if (!g.arms.some(a => a.r === p.r)) g.arms.push({ r: p.r, s: Math.max(2, p.s - 7), from: 0, green: 24 }); if (g.arms.length) { [g.x, g.z] = [x, z]; net.signals.push(g); } }
    }
    for (const g of net.signals) for (const a of g.arms) { a.g = g; a.r.stops.push(a); a.r.stops.sort((p, q) => p.s - q.s); } return net.signals;
  };
  return net;
}
/** What one arm of a signal shows at the time t (seconds): colour 'g', 'a' or 'r', and the seconds until it changes */
export function light(a, t) { const g = a.g, u = ((t + g.shift - a.from) % g.long + g.long) % g.long; return u < a.green ? ['g', a.green - u] : u < a.green + AMBER ? ['a', a.green + AMBER - u] : ['r', g.long - u]; }

// ------------------------------------------------------------- the vehicles
const place = (l, s, hint) => { let i = hint || 1; const S = l.S, n = S.length - 1; if (i > n) i = n; while (i < n && S[i] < s) i++; while (i > 1 && S[i - 1] > s) i--; return i; };
/** net: from makeNet; most: vehicles at once; seed: any number */
export function makeTraffic(net, { most = 260, seed = 1 } = {}) {
  const R = random(seed), cars = Array.from(FLEET, (f, i) => ({ i, k: f.kind, L: f.kind.size[0], W: f.kind.size[1], state: 0, n: 0, x: 0, z: 0, h: 0, v: 0 })); // state 0: not there, 1: drives, 2: somebody has pushed or taken it
  let time = 0, sorted = 0, things = [], viewers = [], count = 0, want = 0, busy = 1, clock = 0;
  const spots = []; for (const r of net.roads) for (let i = 2; i < r.x.length - 2; i++) spots.push({ r, i, x: r.x[i], z: r.z[i], share: (r.S[i + 1] - r.S[i]) * DENSE[r.big] });

  function set(c) { // where it is, from where it is on its lane
    const l = c.l, i = c.at = place(l, c.s, c.at), t = clamp((c.s - l.S[i - 1]) / (l.S[i] - l.S[i - 1]), 0, 1), h0 = l.h[i - 1], h = h0 + wrap(l.h[i] - h0) * t; c.w = l.w[i - 1] + (l.w[i] - l.w[i - 1]) * t; c.limit = l.v[i - 1] + (l.v[i] - l.v[i - 1]) * t;
    const q = c.q - (l.twin && l.big < 2 ? Math.max(0, c.W + .15 - c.w) : 0); // where two do not fit beside each other it comes over to the middle
    c.x = l.x[i - 1] + (l.x[i] - l.x[i - 1]) * t - Math.sin(h) * q; c.z = l.z[i - 1] + (l.z[i] - l.z[i - 1]) * t - Math.cos(h) * q; c.h = h + c.slip + c.off;
    if (c.L > 2.4) c.across = c.W + Math.min(1, c.L * c.L * Math.abs(wrap(l.h[Math.min(i + 1, l.h.length - 1)] - l.h[Math.max(0, i - 2)])) / (l.S[Math.min(i + 1, l.S.length - 1)] - l.S[Math.max(0, i - 2)]) / 2); // in a bend the ends of a long one stick out
  }
  const leave = c => { if (c.l) { const o = c.l.on, i = o.indexOf(c); if (i >= 0) o.splice(i, 1); } c.l = null; };
  function enter(c, l, s) { leave(c); c.l = l; c.s = s; c.at = 1; l.on.push(c); }
  function route(c) { // the next way, chosen when it comes onto a road: large roads more often, heavy ones only there
    const l = c.l.ways; if (!l.length) return null; let sum = 0; const w = l.map(o => { let k = o.to === c.l.twin ? .001 : [1, 2.2, 4][o.to.big] * (Math.abs(o.turn) < .5 ? 2 : 1); if (c.k.heavy && !o.to.big) k *= .01; sum += k; return k; }); let r = R() * sum; for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l.at(-1);
  }
  const room = c => { const l = c.l, w = l ? l.w[Math.min(l.w.length - 1, place(l, Math.min(l.len, c.s + c.L + 2 + c.v * 1.8), c.at))] : c.w; return Math.max(0, Math.min(c.w, w) - c.W); }; // how far to each side it may go in its lane, here and a little further on
  function habits(c) { const b = c.k.bike; c.pace = b ? .86 + R() * .36 : c.k.heavy ? .8 + R() * .15 : .85 + R() * .27; c.like = b ? (R() < .72 ? .25 + R() * .7 : -.6 + R() * .6) : c.k.heavy || c.k === KINDS.auto ? .1 + R() * .5 : -.75 + R() * .9; c.nerve = R(); } // like: where in the lane, 1 is far left

  function start(c, r, s) { Object.assign(c, { state: 1, v: 0, q: 0, qt: 0, slip: 0, off: 0, stuck: 0, push: 0, block: null, think: R() * .4, flags: 0, honk: 0, l: null, came: null, a: 0 }); c.n = c.n + 1 & 255; habits(c); enter(c, r, s); set(c); c.v = c.limit * c.pace * .8; c.q = c.qt = clamp(c.like, -1, 1) * room(c); c.next = route(c); set(c); }
  const remove = c => { leave(c); c.state = 0; c.held = false; };

  /** New ones where nobody sees them appear, old ones away */
  function fill() {
    const near = (x, z) => { let d = 1e9; for (const v of viewers) d = Math.min(d, Math.abs(v.x - x) + Math.abs(v.z - z) > 900 ? 900 : Math.hypot(v.x - x, v.z - z)); return d; }; count = 0;
    for (const c of cars) if (c.state === 1) { const d = near(c.x, c.z); if (d > GONE || c.stuck > 100 && d > 50 && !(c.l.stops || []).some(a => a.s > c.s && a.s - c.s < 60)) remove(c); else count++; }          // also one that is stuck for good, where nobody stands
    if (!viewers.length) return; const fresh = new Set(viewers.filter(v => v.fresh > 0)); want = 0; const pick = [], n = 10; let sum = 0, all = 0;
    for (const p of spots) { const d = near(p.x, p.z); if (d > FAR) continue; want += p.share; const ok = d > NEAR || fresh.size && d > 24 && viewers.every(v => fresh.has(v) || Math.hypot(v.x - p.x, v.z - p.z) > NEAR); if (!ok) continue; all++; sum += p.share; if (pick.length < n) pick.push(p); else if (R() * sum < p.share * n) pick[Math.floor(R() * n)] = p; }
    want = Math.min(most, Math.round(want * busy)); let miss = want - count, at = Math.floor(R() * SLOTS); if (miss <= 0) return; const rate = fresh.size ? 10 : 2;
    for (const p of pick.sort(() => R() - .5)) { if (miss <= 0 || miss > 0 && want - count - miss >= rate) break; const s = p.r.S[p.i]; for (let t = 0; t < SLOTS; t++) { const c = cars[(at + t) % SLOTS]; if (c.state || c.k.heavy && p.r.big < 1 + (R() < .6 ? 1 : 0) || c.W > p.r.w[p.i] + .1) continue; if (p.r.on.some(o => Math.abs(o.s - s) < 7 + c.L + o.L) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 12)) break; start(c, p.r, s); miss--; at += t + 1; break; } }
  }

  // ---- what is ahead
  /** Calls f(gap, speed, thing) for all that may be in the way in front, nearest lanes first; q: where in the lane it would be */
  function ahead(c, reach, f) {
    const l = c.l; for (const o of l.on) if (o !== c && o.s > c.s && o.s - c.s < reach) f(o.s - o.L - c.s - c.L, o.v, o, o.q, o.s - c.s); for (const o of l.things || []) if (o.s > c.s - (c.stuck > 3 ? 0 : .5) && o.s - c.s < reach) f(o.s - o.o.L - c.s - c.L, o.v, o.o, o.q, o.s - c.s);
    const w = l.way ? null : c.next, d = l.len - c.s; if (w && d < reach) { for (const o of w.on) f(d + o.s - o.L - c.L, o.v, o, null, d + o.s); for (const y of l.ways) if (y !== w) for (const o of y.on) if (o.s < 7 + o.L) f(d + o.s - o.L - c.L, o.v, o, o.q, d + o.s); } const b = l.way ? l.to : w?.to, e = l.way ? d : d + (w?.len || 0); if (b && e < reach) { for (const o of b.on) if (o.s < 30) f(e + o.s - o.L - c.L, o.v, o, o.q, e + o.s); for (const o of b.things || []) if (o.s < 30) f(e + o.s - o.o.L - c.L, o.v, o.o, o.q, e + o.s); }
  }
  const PATIENCE = 14, passed = (c, o) => o.loose && c.push > 0; // no way round after so many seconds: it squeezes past what somebody has left there, at walking pace
  const overlap = (c, q, o, p) => passed(c, o) ? false : p === null || Math.abs(q - p) < (c.across || c.W) + (o.across || o.W) + (o.foot ? .45 : o.loose && c.stuck > 3 ? .04 : c.k.bike && (o.k?.bike) ? .12 : .24);

  /** A thing as seen from a vehicle: how far ahead, how far to the right, half its length and width in that direction */
  const beside_ = (c, o) => { const dx = o.x - c.x, dz = o.z - c.z, co = Math.cos(c.h), si = Math.sin(c.h), a = o.h - c.h, k = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)); return [dx * co - dz * si, dx * si + dz * co, o.L * k + o.W * n, o.W * k + o.L * n]; };

  /** Where in the lane it wants to be */
  function choose(c) {
    const r = room(c), l = c.l, seen = []; ahead(c, 16 + c.v * 2.6, (gap, v, o, q, ds) => { if (q !== null) seen.push([gap, v, o, q, ds]); }); if (l.way) for (const o of things) { const [u, w, L, W] = beside_(c, o); if (u > -c.L - L && u < 14 + c.v * 2) seen.push([u - c.L - L, 0, { W, foot: o.foot, loose: o.loose }, c.q - w, u]); } const top = c.limit * c.pace; let like = clamp(c.like, -1, 1) * r; const end = l.len - c.s; if (!l.way && c.next && end < 45 && r > 1 && Math.abs(c.next.turn) > .5) like = (c.next.turn > 0 ? .75 : -.75) * r;
    const step = c.k.bike ? .55 : .7, m = Math.max(1, Math.ceil(r / step)); let best = -1e9, q1 = c.q; const block = c.block, over = c.stuck > 3.5 && block && !l.way && l.big < 2 && l.twin ? 2.8 : 0; // past something that stands there: also over the middle, if nobody comes
    const beside = l.on.filter(o => o !== c && o.s - c.s < o.L + c.L + .6 && c.s - o.s < o.L + c.L + .7 + Math.max(0, o.v - c.v) * 1.3);
    for (let i = -m - Math.ceil(over / step); i <= m; i++) {
      const q = i < -m ? -r + (i + m) * step : i / m * r; if (i < -m && !open(c, 14 + c.v * 3)) continue; let v = top; for (const [gap, u, o, p] of seen) if (overlap(c, q, o, p)) v = Math.min(v, Math.max(0, u * .95 + Math.max(0, gap - c.k.gap) * .45));
      const a = Math.min(q, c.q), b = Math.max(q, c.q); if (Math.abs(q - c.q) > .15 && beside.some(o => o.q > a - c.W - o.W - .14 && o.q < b + c.W + o.W + .14 && !(Math.abs(o.q - c.q) > Math.abs(o.q - q) ? false : Math.abs(o.q - q) > Math.abs(o.q - c.q)))) continue;
      const u = v - .55 * Math.abs(q - like) - .4 * Math.abs(q - c.qt) - (i < -m ? 1 : 0); if (u > best) { best = u; q1 = q; }
    }
    c.qt = q1;
  }
  /** Nobody comes the other way for a while */
  const open = (c, far) => { const t = c.l.twin, s = t.len * (1 - c.s / c.l.len); return !t.on.some(o => o.s < s + 6 && o.s > s - far - o.v * 3); };

  /** May it cross the junction now? */
  function mayGo(c, w, dist) {
    const n = w.node; if (n.arms.length < 2 || !w.hurts.size) return clearWay(c, w); for (const o of w.hurts) if (o.on.length || o.to.on.some(b => b.came === o && b.s < b.L + .8)) return false; if (!clearWay(c, w)) return false;
    if (n.lit) return true; const mine = rank(w, c), t0 = dist / Math.max(2, c.v); for (const a of n.arms) { if (a === c.l) continue; let f = null; for (const o of a.on) if (!f || o.s > f.s) f = o; if (!f || !f.next || !w.hurts.has(f.next)) continue; const d = a.len - f.s, t = d / Math.max(1.5, f.v); if (f.stuck > 2 && f.v < .3 && d > 6) continue; const r = rank(f.next, f); if (r > mine ? t < 3.4 + t0 * .5 : r === mine && t < t0 - .15) return c.stuck > 6 + c.nerve * 4 ? t > 1.6 || f.v < .5 : false; } return true;
  }
  const rank = (w, c) => w.from.big * 10 + (Math.abs(w.turn) < .5 ? 4 : w.turn > 0 ? 2 : 0) + Math.min(9, Math.floor(c.stuck / 5));
  const clearWay = (c, w) => !w.to.on.some(o => o.s < o.L + c.L * 2 + 2.5 && o.v < 1.5 && Math.abs(o.q) < o.W + c.W + 1);

  /** Where two do not fit beside each other: who is in it already goes on, then the one that is nearer or has waited longer */
  function passes(c, l, t, d) {
    const u = l.len / l.twin.len, score = (o, d) => d - o.stuck * 1.5; let first = null, far = 0; for (const o of l.twin.on) { const s = l.len - o.s * u; if (s + o.L < t.a || c.W + o.W + .25 < 2 * t.w) continue; if (s - o.L < t.b) return false; const e = s - o.L - t.b; if (e < 7 + o.v * 3 && (!first || e < far)) { first = o; far = e; } }
    if (!first || l.on.some(o => o !== c && o.s > c.s && o.s - o.L < t.b)) return true; const a = score(c, d), b = score(first, far); return a < b || a === b && c.i < first.i;
  }

  // ---- one step
  function drive(c, dt) {
    if (c.push > 0) c.push -= dt; else if (c.stuck > PATIENCE && c.block?.loose) c.push = 9; const l = c.l, k = c.k, top = Math.min(c.push > 0 ? 1.8 : k.top, c.limit * c.pace); if ((c.think -= dt) < 0) { c.think = .3 + R() * .15; choose(c); }
    const b = 2.4; let acc = k.acc * (1 - (c.v / Math.max(.5, top)) ** 4), first = null; if (c.v > top + .3) acc = -Math.min(2.5, (c.v - top) * 1.2);
    const follow = (gap, v, o) => { const s = k.gap + (o?.foot ? 1 : 0) + Math.max(0, c.v * k.wait + c.v * (c.v - v) / (2 * Math.sqrt(k.acc * b))), a = gap <= .05 ? -8 : k.acc * (1 - (c.v / Math.max(.5, top)) ** 4 - (s / gap) ** 2); if (a < acc) { acc = a; first = o; } };
    ahead(c, 18 + c.v * 3.4, (gap, v, o, q, ds) => { if (overlap(c, c.q, o, q) || Math.abs(c.qt - c.q) > .2 && overlap(c, c.qt, o, q)) { if (gap < -.6 && ds < c.L) { const a = (v * .8 - .15 - c.v) * 1.5; if (a < acc) { acc = a; first = o; } return; } follow(Math.max(.05, gap), v, o); } });
    if (l.way) for (const o of things) { const [u, w, L, W] = beside_(c, o); if (!passed(c, o) && u > 0 && u < 11 + c.v && Math.abs(w) < c.W + W + (c.stuck > 3 ? .15 : .3)) follow(Math.max(.05, u - c.L - L), Math.max(0, o.v * Math.cos(o.h - c.h)), o); }
    if (l.way) for (const y of l.node.ways) if (y !== l) for (const o of y.on) meet(c, o, follow); if (l.way || c.s < 12) for (const y of (l.way ? l.to : l).into) if (y !== l) for (const o of y.on) meet(c, o, follow);
    let hold = null; if (!l.way) {
      for (const a of l.stops) { const d = a.s - c.s - c.L; if (d < -c.L * .8 || d > 60) continue; const [col, left] = light(a, time); if (col === 'g' || col === 'r' && k.bike && left < .9) continue; if (col === 'a' && d < c.v * c.v / 5.2) continue; if (d > -.9) hold = Math.min(hold ?? 99, Math.max(.05, d)); }
      const d = l.len - c.s - c.L, w = c.next; if (w && d < 40) { if (c.v > w.v[0]) acc = Math.min(acc, (w.v[0] ** 2 - c.v ** 2) / (2 * Math.max(1, d + c.L))); if (d < c.v * c.v / 4 + 7 && !mayGo(c, w, Math.max(0, d))) hold = Math.min(hold ?? 99, Math.max(.05, d)); }
      for (const t of l.tight || []) { const d = t.a - c.s - c.L; if (d > -.5 && d < 7 + c.v * 3 && !passes(c, l, t, d)) hold = Math.min(hold ?? 99, Math.max(.05, d)); }
      if (hold !== null) follow(hold + k.gap - .25, 0, null);
    }
    acc = clamp(acc, -8, k.acc); c.a += (acc - c.a) * Math.min(1, dt * 9); if (acc < c.a) c.a = acc; c.why = hold !== null ? hold : first; c.block = first && (first.loose || first.foot || first.player) ? first : null; c.v = Math.max(0, c.v + c.a * dt); if (c.v < .06 && acc < .1) c.v = 0;
    c.stuck = c.v < .4 ? c.stuck + dt : Math.max(0, c.stuck - dt * 3);
    const dq = c.qt - c.q, side = Math.min(k.bike ? 1.5 : 1.15, Math.max(c.stuck > 3 && c.block ? .5 : 0, c.v * (k.bike ? .32 : .24))), would = clamp(dq, -side * dt, side * dt), move = would && l.on.some(o => o !== c && Math.abs(o.s - c.s) < o.L + c.L + .25 && Math.abs(c.q + would - o.q) < o.W + c.W + .1 && (o.q - c.q) * would > 0) ? 0 : would; c.q += move; const slip = c.v > .3 ? Math.atan2(move / dt, c.v) : 0; c.slip += (slip - c.slip) * Math.min(1, dt * 5); c.off *= Math.exp(-dt * Math.min(2, c.v * .7));
    if (first && !hold && c.v < 1 && c.stuck > 2 + c.nerve * 3 && (first.foot || first.loose || first.player)) { if ((c.honk -= dt) < -1.2 - c.nerve * 2) c.honk = .35 + R() * .5; } else if (first && c.a < -3.5 && c.v > 5 && first.player && c.honk <= 0) c.honk = .5; else c.honk = Math.max(0, c.honk - dt);
    c.flags = (c.a < -.7 && c.v > .2 || c.v < .2 && (hold !== null || first) ? FLAGS.brake : 0) | (c.honk > 0 ? FLAGS.horn : 0); const w = l.way ? l : c.next; if (w && Math.abs(w.turn) > .5 && c.nerve < .75 && (l.way || l.len - c.s < 45)) c.flags |= w.turn > 0 ? FLAGS.left : FLAGS.right;
    c.s += c.v * dt; if (c.s >= l.len) onward(c); if (c.state === 1) set(c);
  }
  /** Two on different ways across a junction: the one behind gives way, and never both */
  function meet(c, o, follow) {
    const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 16) return; const see = (a, b, x, z) => { const co = Math.cos(a.h), si = Math.sin(a.h), u = x * co - z * si, w = x * si + z * co, t = b.h - a.h, cc = Math.abs(Math.cos(t)), ss = Math.abs(Math.sin(t)), L = b.L * cc + b.W * ss, W = b.W * cc + b.L * ss; return u > 0 && Math.abs(w) < a.W + W + .22 ? u - a.L - L : null; };
    const g = see(c, o, dx, dz); if (g === null || g > 3 + c.v * 1.4) return; const back = see(o, c, -dx, -dz); if (back !== null && (back > g + .05 || Math.abs(back - g) <= .05 && c.i < o.i) || c.stuck > 20 + c.nerve * 10 && g > .3) return; follow(Math.max(.05, g), Math.max(0, o.v * Math.cos(o.h - c.h)), o);
  }
  function onward(c) {
    const l = c.l, over = c.s - l.len; if (l.way) { enter(c, l.to, over); c.came = l; c.next = route(c); c.w = l.to.w[0]; c.q = clamp(c.q, -Math.max(room(c), Math.abs(c.q) - .2), Math.max(room(c), Math.abs(c.q) - .2)); c.think = 0; return; }
    if (!c.next) { remove(c); return; } if (l.ways.length && net.nodes[l.b].gate && !viewers.some(v => Math.hypot(v.x - c.x, v.z - c.z) < 230)) { remove(c); return; } enter(c, c.next, over);
  }

  /** Somebody has pushed it or got in: from now on it is a thing like any other */
  function take(i, c8, held) { const c = cars[i]; if (!c) return false; if (c.state === 1 || c.state === 0) { leave(c); c.taken = false; c.since = time; } if (held) c.taken = true; c.state = 2; c.held = !!held; c.since = time; [c.x, , c.z, c.h] = c8; c.v = held ? c8[7] || 0 : 0; c.lies = Math.abs(c8[5] || 0) > .7; return true; }
  /** Back into the traffic, or away when nobody looks. A vehicle that a player has driven stays where it was left */
  function loose(c) {
    if (c.held) return; let near = 1e9; for (const v of viewers) near = Math.min(near, Math.hypot(v.x - c.x, v.z - c.z)); const t = time - c.since;
    if (near > (c.taken ? 230 : 130) && t > (c.taken ? 45 : 12)) { remove(c); c.n = c.n + 1 & 255; return; }
    if (c.taken || t < (c.lies ? 11 : 3.5) + (c.i % 5) * .6 || near < 3.4) return; const p = net.under(c.x, c.z, 2.2)[0]; if (!p || p.s > p.r.len - (c.k.bike ? .3 : 3) || Math.abs(wrap(c.h - p.h)) > 1) return; const keep = [c.h, c.x, c.z]; if (things.some(o => { if (o === c.thing) return false; if (!c.lies) return Math.hypot(o.x - c.x, o.z - c.z) < o.L + c.L + .5; const [u, w, L, W] = beside_(c, o); return Math.abs(u) < c.L + L - .1 && Math.abs(w) < c.W + W - .1; }) /* two that lie beside each other do not wait for one another */ || p.r.on.some(o => Math.abs(o.s - p.s) < o.L + c.L + .4 && Math.abs(o.q - p.q) < o.W + c.W + .2)) return;
    start(c, p.r, p.s); c.v = 0; c.q = c.qt = p.q; set(c); c.off = wrap(keep[0] - c.h); c.honk = .4; set(c);
  }

  /** dt in seconds; now: seconds of the clock the signals follow; who: [{id, x, z}] everybody who plays; other: [{x, z, h, L, W, v, foot, player}] all that can be in the way */
  function step(dt, now, who, other) {
    time = now; clock += dt; const old = new Map(viewers.map(v => [v.id, v])); viewers = who.map(p => { const v = old.get(p.id); return { id: p.id, x: p.x, z: p.z, fresh: !v || Math.hypot(v.x - p.x, v.z - p.z) > 60 ? 2.5 : v.fresh - dt }; });
    if (!viewers.length && !count) return; things = other.slice(); for (const c of cars) if (c.state === 2) { c.thing = { x: c.x, z: c.z, h: c.h, L: c.L, W: c.lies ? .46 : c.W, v: c.v, loose: !c.held, player: c.held }; things.push(c.thing); }
    for (const n of net.nodes) n.lit = false; for (const g of net.signals) if (g.node) g.node.lit = true;
    for (const r of net.roads) r.things = null; for (const o of things) for (const p of net.under(o.x, o.z, o.W + .6)) { const a = wrap(o.h - p.h), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); (p.r.things ||= []).push({ o: { ...o, L: o.L * c + o.W * s, W: o.W * c + o.L * s }, s: p.s, q: p.q, v: Math.max(0, o.v * Math.cos(a)) }); }
    for (const r of net.roads) if (r.twin && r.big < 2) for (const c of r.on) if (c.q < -c.w - .3) (r.twin.things ||= []).push({ o: { L: c.L, W: c.W, v: 0, loose: true }, s: r.twin.len * (1 - c.s / r.len), q: -c.q - 2 * c.w, v: 0 }); // who has come over to this side
    for (const c of cars) if (c.state === 1) drive(c, dt); if ((sorted += dt) > .25) { sorted = 0; fill(); for (const c of cars) if (c.state === 2) loose(c); }
  }
  return {
    cars, step, take, net, set busy(v) { busy = v; }, count: () => [count, want], signals: l => net.setSignals(l),
    /** Seven numbers for each vehicle near a place: number, how often it has started anew, x, z, h, speed, flags */
    near(x, z, far = VIEW) { const out = []; for (const c of cars) if (c.state === 1 && Math.abs(c.x - x) < far && Math.abs(c.z - z) < far && Math.hypot(c.x - x, c.z - z) < far) out.push(c.i, c.n, Math.round(c.x * 100) / 100, Math.round(c.z * 100) / 100, Math.round(wrap(c.h) * 1000) / 1000, Math.round(c.v * 10) / 10, c.flags); return out; },
    clear() { for (const c of cars) if (c.state) { remove(c); c.n = c.n + 1 & 255; } viewers = []; },
  };
}
