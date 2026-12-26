// People in the streets: who they are, where they stand and walk, and how they make room. Their bodies and movements come from characters.js.
import * as THREE from 'three';

// ------------------------------------------------------------- who wears what. Everyday colours, by hand
const hex = (...l) => l.map(c => new THREE.Color(c)), SHIRT = hex(0xe8e6df, 0x9fb7cf, 0x35506f, 0x7b2a2e, 0x4d6b50, 0xc9b78e, 0x5a5d63, 0xd9c7c9, 0x2b2d31, 0xb8683a, 0x86a5a0, 0x6d5a86), TROUSER = hex(0x23262c, 0x3a3f49, 0x54493c, 0x2d3b55, 0x7a6f5c, 0x1b1c1f, 0x46536b),
  SAREE = hex(0xa3203a, 0x1f6a55, 0xc7781f, 0x5b2a6b, 0x20588c, 0xc34f73, 0xd2b23c, 0x7d1f22, 0x2e7f86, 0x9aa83a, 0xb23a1e), GOLD = hex(0xb08a3a, 0xc9a24c, 0x7a1f2a, 0x1f3f6a, 0x2b5a3a), PRINT = hex(0xc84b63, 0x2f7f8f, 0xd6963a, 0x6a4a94, 0x3f7a4c, 0xd8c9b0, 0x27406e, 0xa62f2f, 0xe0a7b5), PALE = hex(0xe9e6dc, 0xdedccf, 0xe7dfc8, 0xcfd6d8);
const REACH = 130;
// how often each of the cast is met, and the colours it wears: [share, top, second colour, how strongly the cloth is dyed]
const MIX = { shirt: [.14, SHIRT], formal: [.11, SHIRT], henley: [.07, SHIRT], sweater: [.05, SHIRT], office: [.09, SHIRT], dark: [.05, SHIRT], kurta: [.06, PALE], guard: [.01], saree: [.17, SAREE, [...SAREE, ...GOLD]], salwar: [.09, PRINT, [...PALE, ...TROUSER, ...PRINT]], suit: [.06, PRINT, [...PALE, ...PRINT]], scarf: [.03, [...PRINT, ...TROUSER]], tee: [.02, SHIRT], jacket: [.01, SHIRT], cardigan: [.01, SHIRT] };
const WOMEN = new Set(['saree', 'salwar', 'suit', 'scarf', 'tee', 'jacket', 'cardigan']);

/** g: actors, me, level, walk (road lines), gap, crossed, paved, built(x, z): how built-up a place is, 0 to 1, drive, height above ground, busy: [x, z, r, how much] */
export function makePeople(g) {
  const { actors, me } = g, seeded = n => { let s = (n * 2654435761 >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; };
  // ---- stretches of roadside to walk on, worked out only when the viewer comes near, a little per frame
  const parts = new Map(), PIECE = 60; g.walk.forEach((w, n) => { let at = 0, cur = [w[0]], k = 0; const close = () => { if (cur.length > 1 && at > 10) { const m = cur[cur.length >> 1]; for (const s of [-1, 1]) parts.set(`${n}.${k}.${s}`, { line: cur, side: s, x: m[0], z: m[1], id: n * 977 + k * 31 + (s > 0 ? 7 : 0), long: at }); k++; } };
    for (let i = 1; i < w.length; i++) { let a = w[i - 1]; const b = w[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (at + d > PIECE) { const t = (PIECE - at) / d, m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; cur.push(m); at = PIECE; close(); cur = [m]; at = 0; a = m; d = Math.hypot(b[0] - a[0], b[1] - a[1]); } cur.push(b); at += d; } close(); });
  function* survey(p) { // the line the people keep to: along the edge of the tarmac, where nothing stands
    const pts = [], run = [], L = p.line; let lead = 0; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], d = Math.hypot(bx - ax, bz - az); if (d < 1e-3) continue; for (; lead <= d; lead += 2) pts.push([ax + (bx - ax) * lead / d, az + (bz - az) * lead / d, -(bz - az) / d * p.side, (bx - ax) / d * p.side]); lead -= d; }
    for (const [x, z, nx, nz] of pts) { let best = 0, wide = 8; for (let d = .8; d <= wide; d += .45) { const u = x + nx * d, w = z + nz * d; if (!g.paved(u, w) || g.crossed(x, z, u, w)) break; if (g.driven?.(u, w)) { wide = 15; best = 0; } else if (g.gap(u, w) > .4) best = d; } /* beyond the lanes of the traffic */ run.push(best); yield; }
    p.runs = []; let cur = null; run.forEach((d, i) => { let k = 0, m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(run.length - 1, i + 2); j++) if (run[j] > 0) { k += run[j]; m++; } const u = Math.min(d, m ? k / m : 0) - .15, [x, z, nx, nz] = pts[i], ok = d > .9 && u > .7 && g.gap(x + nx * u, z + nz * u) > .3; if (ok) (cur ??= []).push([x + nx * u, z + nz * u, nx, nz]); else { if (cur?.length > 5) p.runs.push(cur); cur = null; } }); if (cur?.length > 5) p.runs.push(cur);
    let busy = .12 + .88 * g.built(p.x, p.z); for (const [x, z, r, k] of g.busy || []) if (Math.hypot(p.x - x, p.z - z) < r) busy = Math.max(busy, k); p.busy = busy; p.folk = populate(p); p.ready = true;
  }
  let crowd = 1; const pick = (l, r) => l[Math.floor(r() * l.length)];
  function person(r) {
    let u = r() * Object.values(MIX).reduce((a, m) => a + m[0], 0), kind = 'shirt'; for (const k in MIX) if ((u -= MIX[k][0]) < 0) { kind = k; break; } const [, top, low, k = .92] = MIX[kind], she = WOMEN.has(kind), old = kind === 'office' || kind === 'kurta';
    const o = { kind, tall: (she ? .9 : .95) * (.965 + r() * .07), wide: .97 + r() * .09, pace: (old ? .8 : kind === 'saree' ? .78 : 1.05) + r() * .3, wait: 0, dx: 0, dz: 0, seed: r(), act: 'idle' }; if (top) { const c = pick(top, r), d = pick(low || top, r); o.dye = [c.r * .85, c.g * .85, c.b * .85, k]; o.dye2 = [d.r * .85, d.g * .85, d.b * .85]; } return o;
  }
  const hold = (o, r) => { const v = r(); o.act = v < .3 ? 'phone' : v < .6 ? 'wait' : 'idle'; }; // on the phone, waiting, or just standing
  function populate(p) {
    const r = seeded(p.id + 1), out = []; for (const run of p.runs) { const want = run.length * 2 / 100 * 7 * p.busy * crowd; let n = Math.floor(want + r());
      while (n-- > 0) { const o = person(r); o.run = run; o.s = r() * (run.length - 1.01); o.dir = r() < .5 ? 1 : -1; o.off = (r() - .7) * .5;
        if (r() < .34 && n > 0) { n--; let q = person(r); for (let n = 0; n < 6 && (q.kind === o.kind || q.dye?.join() === o.dye?.join()); n++) q = person(r); const i = Math.floor(o.s), [x, z, nx, nz] = run[i], mate = [x - nx * .1, z - nz * .1]; q.run = run; for (const [a, k] of [[o, -.42], [q, .42]]) { a.stay = true; a.x = mate[0] - nz * k; a.z = mate[1] + nx * k; a.face = Math.atan2(-nz * k, nx * k); } o.mate = q; q.mate = o; if (g.gap(o.x, o.z) > .2 && g.gap(q.x, q.z) > .2) { out.push(o, q); } } // two talking
        else if (r() < .18) { const [x, z, nx, nz] = run[Math.floor(o.s)]; o.stay = true; o.x = x; o.z = z; o.face = Math.atan2(nx, nz) + (r() - .5); hold(o, r); out.push(o); } else out.push(o); } }
    return out;
  }
  let active = [], work = null, sx = 1e9, sz = 1e9, shown = 0; const queue = [];
  function around() { sx = me.x; sz = me.z; active = []; queue.length = 0; for (const p of parts.values()) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < REACH + PIECE / 2) p.ready ? active.push(p) : queue.push([d, p]); } queue.sort((a, b) => a[0] - b[0]); }

  const M = new THREE.Matrix4(), how = { speed: 0, turn: 0, act: 'idle', look: null }, turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); }; let frame = 0, clock = 0;
  function put(o, d, dt, speed) {
    if (!o.actor) { o.actor = actors.actor(o.kind, o.seed); if (o.dye) { o.actor.dye = o.dye; o.actor.dye2 = o.dye2; } } const c = Math.cos(o.face), s = Math.sin(o.face), w = o.tall * o.wide; M.set(c * w, 0, s * w, o.x, 0, o.tall, 0, o.y, -s * w, 0, c * w, o.z, 0, 0, 0, 1);
    how.speed = speed / o.tall; how.turn = o.seen === undefined ? 0 : Math.atan2(Math.sin(o.face - o.seen), Math.cos(o.face - o.seen)) / Math.max(dt, .004); o.seen = o.face; how.act = o.mate ? (Math.floor(clock / 7 + o.run.length) % 2 === (o.seed > o.mate.seed ? 1 : 0) ? 'talk' : 'listen') : o.act;
    how.look = null; if (d < 4 && !speed && !o.mate) { const u = Math.atan2(o.x - me.x, o.z - me.z) - o.face, v = Math.atan2(Math.sin(u), Math.cos(u)); if (Math.abs(v) < 1.3) how.look = [v, 0]; } // looks at who comes close
    actors.show(o.actor, M, d, dt, how); shown++;
  }
  function step(dt) {
    frame++; clock += dt; const high = g.up(); shown = 0;
    if (high < 90 && crowd > 0) {
      if (Math.hypot(me.x - sx, me.z - sz) > 12) around();
      const end = performance.now() + 2; while (performance.now() < end) { if (!work) { const n = queue.shift(); if (!n) break; work = [survey(n[1]), n[1]]; } if (work[0].next().done) { active.push(work[1]); work = null; } }
      const mine = g.drive?.current(), cars = (g.drive?.traffic() || []).map(({ o, f }) => ({ v: o, vs: f, vc: Math.cos(o.h), vn: -Math.sin(o.h) }));
      for (const p of active) for (const o of p.folk) {
        const run = o.run; let speed = 0;
        if (!o.stay) {
          if (o.wait > 0) o.wait -= dt; else { speed = o.pace; o.s += o.dir * o.pace * dt / 2; if (o.s <= 0 || o.s >= run.length - 1.01) { o.s = Math.max(0, Math.min(run.length - 1.01, o.s)); o.dir = -o.dir; o.wait = 1 + o.seed * 4; } }
          const i = Math.floor(o.s), t = o.s - i, a = run[i], b = run[Math.min(run.length - 1, i + 1)], x = a[0] + (b[0] - a[0]) * t + a[2] * o.off, z = a[1] + (b[1] - a[1]) * t + a[3] * o.off; o.hx = x; o.hz = z; if (o.face === undefined) o.face = Math.atan2(-(b[0] - a[0]) * o.dir, -(b[1] - a[1]) * o.dir); if (speed) o.face = turn(o.face, Math.atan2(-(b[0] - a[0]) * o.dir, -(b[1] - a[1]) * o.dir), dt * 5);
        } else { o.hx ??= o.x; o.hz ??= o.z; }
        const d = Math.hypot(o.hx + o.dx - me.x, o.hz + o.dz - me.z); if (d > REACH) continue;
        // make room: for the player on foot, and in good time for the vehicle the player drives
        let px = 0, pz = 0; for (const { v, vs, vc, vn } of cars) { const rx = o.hx + o.dx - v.x, rz = o.hz + o.dz - v.z; if (Math.abs(rx) + Math.abs(rz) > 90) continue; const along = rx * vc + rz * vn, across = -rx * vn + rz * vc, W = v.k.size[1] + .55, L = v.k.size[0] + .5, look = Math.max(2, Math.abs(vs) * 1.3), a = vs < 0 ? -along : along; if (a > -L && a < L + look && Math.abs(across) < W + .5) { const k = across < 0 ? -1 : 1, q = W + .6 - Math.abs(across); px = -vn * k * q; pz = vc * k * q; if (Math.abs(along) < L && Math.abs(across) < W) { o.dx += -vn * k * (W - Math.abs(across)); o.dz += vc * k * (W - Math.abs(across)); } } }
        if (!px && !pz && !mine && d < .75 && high < 2) { const k = (.75 - d) / Math.max(d, .05); px = (o.hx + o.dx - me.x) * k; pz = (o.hz + o.dz - me.z) * k; }
        if (px || pz) { o.dx += px * Math.min(1, dt * 6); o.dz += pz * Math.min(1, dt * 6); speed = Math.max(speed * .6, .8); } else if (o.dx || o.dz) { const back = Math.exp(-dt * .9); o.dx *= back; o.dz *= back; if (Math.abs(o.dx) + Math.abs(o.dz) < .02) o.dx = o.dz = 0; }
        o.x = o.hx + o.dx; o.z = o.hz + o.dz; if (o.y === undefined || d < 30 || (frame + (o.seed * 50 | 0)) % 8 === 0) o.y = g.level(o.x, o.z);
        put(o, Math.hypot(d, high), dt, speed);
      }
    }
  }
  /** Nobody can be walked through */
  function push(p) { if (g.up() > 2) return; for (const q of active) if (Math.abs(q.x - p.x) < 60 && Math.abs(q.z - p.z) < 60) for (const o of q.folk) { const dx = p.x - o.x, dz = p.z - o.z, d = dx * dx + dz * dz; if (d < .1764 && d > 1e-6) { const k = Math.sqrt(d); p.x += dx / k * (.42 - k); p.z += dz / k * (.42 - k); } } }
  return { step, push, shown: () => shown, waiting: () => queue.length + (work ? 1 : 0), crowd: n => { crowd = n; for (const p of parts.values()) if (p.ready) p.folk = populate(p); }, near: () => active.flatMap(p => p.folk).filter(o => o.x !== undefined).map(o => ({ o, d: Math.hypot(o.x - me.x, o.z - me.z) })).sort((a, b) => a.d - b.d) };
}
