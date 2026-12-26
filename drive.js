// Getting into the parked vehicles and driving them. A vehicle's nose points along its own +x, up is +y, its right side is +z.
import * as THREE from 'three';
import { eyeAt, modelOf, seatAt } from './seats.js?007f6083';
import { engineOf } from './engines.js?007f6083';
import { fresh, G, inertiaOf, massOf, move as roll_, springs } from './motion.js?007f6083';

// size: half length, half width; base: between the wheels; top speed in m/s; acc, brake in m/s2; lock: steering in radians; seat: x, y, z of the driver (who sits on the right in India); eye: the first-person view, over the bonnet while the car windows are solid; cam: distance and height of the camera; rear: driven at the back; tall: height of the middle of the weight; soft: how much it leans on its springs
const CAR = { name: 'car', size: [1.95, .84], base: 2.45, top: 44, acc: 3.4, brake: 8.5, back: 6, lock: .62, grip: 7.5, seat: [-.1, .62, .36], eye: [.85, 1.3, 0], cam: [6, 1.55] };
const KINDS = {
  car: CAR,
  scooter: { name: 'scooter', bike: true, open: true, size: [.86, .3], base: 1.2, top: 23, acc: 2.7, brake: 6.5, back: 1.4, lock: .6, grip: 5.8, seat: [-.28, .8, 0], eye: [-.12, 1.5, 0], cam: [4.1, 1.45] },
  auto: { name: 'auto rickshaw', open: true, rear: true, tall: .6, soft: 1.5, size: [1.25, .66], base: 1.76, top: 15, acc: 1.6, brake: 5.5, back: 2.5, lock: .7, grip: 6, seat: [.42, .72, 0], eye: [.5, 1.38, 0], cam: [5.2, 1.7] },
  van: { ...CAR, name: 'van', rear: true, tall: .68, soft: 1.25, top: 33, acc: 2.3, brake: 7.5, seat: [.7, .8, .36], eye: [1.95, 1.4, 0], cam: [6.8, 2] },
  pickup: { ...CAR, name: 'pickup', rear: true, tall: .62, soft: 1.15, top: 30, acc: 2.1, brake: 7.5, eye: [2, 1.4, 0], cam: [7, 2] },
  truck: { name: 'truck', rear: true, tall: 1, soft: 1.15, slow: .75, size: [2.7, 1], base: 3.3, top: 24, acc: 1.3, brake: 5.5, back: 3.5, lock: .6, grip: 6, seat: [1.4, 1, .45], eye: [2.8, 1.75, 0], cam: [9, 2.6] },
  bus: { name: 'bus', rear: true, tall: 1.1, soft: 1.3, slow: .7, size: [3.6, 1.05], base: 4.4, top: 24, acc: 1.2, brake: 5.5, back: 3.5, lock: .65, grip: 6, seat: [2.8, 1.1, .5], eye: [3.7, 2, 0], cam: [11, 3] },
};
export const kindOf = k => /^car[CD]$/.test(k) ? null : KINDS[k] || KINDS[k.replace(/[A-Z]$/, '')]; // carC and carD stand under a cloth cover

/** g: what driving needs from the game (see game.js) */
export function makeDrive(g) {
  const { scene, camera, me, body, keys } = g, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const all = g.vehicles; // {x, z, h, kind, k, set, n, cells, mesh}
  const live = new Set(), adrift = new Map(), own = new Set(); // live: vehicles that others drive or sit in; adrift: pushed or knocked over, still moving; own: those with a picture of their own
  let place = 0, lastH = 0; // the seat one has taken: 0 is the driver's
  let v = null, near = null, leaving = false, back = 3.5, since = 0, blend = 0, engine = null; const s = { ...fresh(), y: 0, pitch: 0, roll: 0, hit: 0, shake: 0, gy: 0, gp: 0, gr: 0 }, from = V(), a = V(), b = V(), turnBody = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2);

  // ---- vehicles in other people's hands
  const fetch_ = o => { if (o.flow) { const p = where(o); if (!o.ours) g.flow().part(o); if (!o.mesh) { [o.x, o.y, o.z, o.h] = p; o.mesh = g.flow().shape(o); scene.add(o.mesh); } own.add(o); return; } if (o.mesh) return; const p = where(o); o.mesh = g.take(o); o.mesh.rotation.order = 'YZX'; scene.add(o.mesh); own.add(o); o.home ||= p; };
  const where = o => o.mesh ? [o.x, o.mesh.position.y, o.z, o.h, o.mesh.rotation.z, o.mesh.rotation.x, o === v && !place ? s.steer : 0, o === v && !place ? s.f : 0] : [o.x, o.y, o.z, o.h, o.real?.nose || 0, o.real ? o.real.lean + o.real.roll : o.lies || 0, 0, 0];
  /** A vehicle of the traffic (traffic/view.js) that is driven by the simulation again */
  function give(o) { if (o.cells) g.unblock(o.cells); o.cells = null; live.delete(o); adrift.delete(o); own.delete(o); told.delete(o); }
  const loose = o => { if (o.cells) g.unblock(o.cells); o.cells = null; o.moved = true; }, flat = r => Math.abs(r) > .7 ? Math.sign(r) : 0; // which side a two-wheeler lies on
  function put(o, c) { [o.x, , o.z, o.h] = c; o.mesh.position.set(c[0], c[1], c[2]); o.mesh.rotation.set(c[5], c[3], c[4]); o.mesh.updateMatrixWorld(); if (o.k.bike) o.down = flat(c[5]); }
  /** Someone else sits in it */
  function hold(o) { fetch_(o); adrift.delete(o); loose(o); live.add(o); }
  /** Where another driver has it now */
  function follow(o, c, dt) { put(o, c); const f = c[7] || 0; o.steer = c[6] || 0; o.pull = f > .5 && f - (o.f || 0) > -.4 * dt; o.brake = f > .5 && f - (o.last7 ?? f) < -2.5 * dt || f > .5 && o.brake && f <= (o.last7 ?? f); o.last7 = f; o.f = f; o.mesh.stop?.(o.brake); o.mesh.turn?.(o.steer, f * dt); }
  /** Everybody has got out */
  function rest(o, c) { live.delete(o); if (o === v) return; adrift.delete(o); fetch_(o); o.mesh.stop?.(false); if (o.cells) g.unblock(o.cells); put(o, c); o.f = 0; o.cells = g.block(o); o.moved = c !== o.home; }
  const corners = o => { const c = Math.cos(o.h), e = -Math.sin(o.h), L = o.k.size[0], W = broad(o), l = L - .06, w = W - (W < .5 ? .1 : 0), P = [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => [o.x + a * c - b * e, o.z + a * e + b * c]); return P.map((p, i) => ({ a: p, b: P[(i + 1) % 4], car: o })); }, broad = o => o.down ? .46 : o.k.size[1]; // lying down it is wider
  function around(x, z, r, f, me_ = v) { g.around(x, z, r, f); for (const l of [live, adrift.keys(), g.flow()?.near() || []]) for (const o of l) if (o !== me_ && Math.abs(o.x - x) < 7 && Math.abs(o.z - z) < 7) corners(o).forEach(f); }
  // what a pushed vehicle and one's own do to each other is settled in the own movement, so that no push counts twice
  /** Nobody on foot stands inside a vehicle that someone drives */
  function shove(p, every) { for (const l of every ? [all] : [live, adrift.keys(), g.flow()?.near() || []]) for (const o of l) { if (o === v || Math.abs(o.x - p.x) > 6 || Math.abs(o.z - p.z) > 6) continue; const c = Math.cos(o.h), e = -Math.sin(o.h), dx = p.x - o.x, dz = p.z - o.z, a = dx * c + dz * e, b = -dx * e + dz * c, L = o.k.size[0] + .34 - Math.abs(a), W = broad(o) + .34 - Math.abs(b); if (L <= 0 || W <= 0) continue; const along = L < W ? Math.sign(a || 1) * L : 0, across = L < W ? 0 : Math.sign(b || 1) * W; p.x += c * along - e * across; p.z += e * along + c * across; } }
  const others = o => (o.who || []).some(w => w && w !== g.self()), riders = o => { let n = place + 1; (o.who || []).forEach((w, i) => { if (w) n = Math.max(n, i + 1); }); return n; };

  const reach = (o, x, z) => { const c = Math.cos(o.h), n = -Math.sin(o.h), dx = x - o.x, dz = z - o.z, u = dx * c + dz * n, w = -dx * n + dz * c; return Math.hypot(Math.max(0, Math.abs(u) - o.k.size[0]), Math.max(0, Math.abs(w) - o.k.size[1])); };
  function closest() { let best = null, d = 2.3; for (const o of all) if (!(o.flow && !o.ours && o.f > 2) && Math.abs(o.x - me.x) < 7 && Math.abs(o.z - me.z) < 7) { const r = reach(o, me.x, me.z); if (r < d) { d = r; best = o; } } return best; }

  // many stand with the nose at a wall and something behind. Like a real rider, first roll it to the nearest place it can leave from
  const row = (k, f) => { const m = Math.max(0, k.size[0] - k.size[1]); return f(m) && f(0) && f(-m); };
  const clear = (k, x, z, h) => { const c = Math.cos(h), e = -Math.sin(h); return row(k, u => { const px = x + u * c, pz = z + u * e; let ok = g.allowed(px, pz); if (ok) around(px, pz, k.size[1], q => { if (ok) { const [nx, nz, r] = g.nearest(q, px, pz); if (Math.hypot(px - nx, pz - nz) < r + k.size[1]) ok = false; } }); return ok; }); };
  const leaves = (k, x, z, h) => [1, -1].some(d => [0, .5, 1, 1.5, 2].every(t => clear(k, x + Math.cos(h) * t * d, z - Math.sin(h) * t * d, h)));
  const TRIES = []; for (let u = -3; u <= 3; u += .5) for (let w = -3; w <= 3; w += .5) for (const t of [0, .35, -.35, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) TRIES.push([u, w, t, Math.hypot(u, w * 1.2) + Math.abs(t) * .7]); TRIES.sort((a, b) => a[3] - b[3]);
  function wayOut(o) {
    if (leaves(o.k, o.x, o.z, o.h)) return null; const c = Math.cos(o.h), e = -Math.sin(o.h);
    for (const [u, w, t] of TRIES) { const x = o.x + u * c - w * e, z = o.z + u * e + w * c, h = o.h + t; if (leaves(o.k, x, z, h) && !g.crossed(me.x, me.z, x, z)) return { x, z, h, x0: o.x, z0: o.z, h0: o.h, t: 0, len: .35 + .25 * Math.hypot(u, w) }; }
    return null;
  }
  let roll = null;
  function enter(o = closest(), seat = 0) {
    if (v || !o || adrift.has(o) && Math.hypot(adrift.get(o).vx, adrift.get(o).vz) > 1) return false; adrift.delete(o); v = o; place = seat; lastH = o.h; leaving = false; o.from = [me.x, me.z, o.x, o.z]; loose(o); const lying = o.down ? where(o)[5] : 0; roll = seat || others(o) || o.flow && !o.ours ? null : wayOut(o); if (o.flow) fetch_(o); if (lying && !seat) roll = { ...(roll || { x: o.x, z: o.z, h: o.h, x0: o.x, z0: o.z, h0: o.h, t: 0, len: 0 }), lying }; if (roll && lying) roll.len = Math.max(1, roll.len); o.down = 0; fetch_(o); engine = engineOf(o); if (seat) live.add(o); else live.delete(o); s.rider = !!seat;
    Object.assign(s, fresh(), { y: o.mesh.position.y, pitch: o.mesh.rotation.z, roll: o.mesh.rotation.x, hit: 0, shake: 0, gy: o.mesh.position.y, gp: o.mesh.rotation.z, gr: o.k.bike ? 0 : o.mesh.rotation.x, lean: o.k.bike ? o.mesh.rotation.x : 0, hz: engine.idle }); from.copy(camera.position); blend = 1; since = 0; back = 3.5; if (!g.third()) { g.yaw(o.h - Math.PI / 2); g.pitch(o.k.bike ? -.17 : -.08); } pose(true); g.changed(o); return true;
  }
  function exit(force) { // step off beside the vehicle: from a car on the driver's side, from a bike on the left
    if (!v) return true; if (!force && Math.abs(s.f) > 1) { if (place) g.say('Wait until it stops'); else leaving = true; return false; }
    const o = v, c = Math.cos(o.h), n = -Math.sin(o.h), [L, W] = o.k.size, sat = seatAt(o, place, riders(o)), q = o.k.bike || sat[2] < 0 ? -1 : 1, x0 = me.x, z0 = me.z; let spot = null;
    for (const [u, w] of [[sat[0], q * (W + .5)], [sat[0], -q * (W + .5)], [-L * .7, q * (W + .5)], [-L * .7, -q * (W + .5)], [L * .7, q * (W + .5)], [L * .7, -q * (W + .5)], [-L - .55, 0], [L + .55, 0]]) {
      const x = o.x + u * c - w * n, z = o.z + u * n + w * c; if (g.free(x, z) && !g.crossed(o.x, o.z, x, z)) { spot = [x, z]; break; } }
    const stays = others(o), drove = !place; v = null; place = 0; s.rider = false; leaving = false; roll = null; s.f = s.side = 0; o.mesh.stop?.(false); if (drove) o.f = 0; if (stays) { o.last = where(o); live.add(o); } else { live.delete(o); if (o.k.bike) { s.roll = .12; o.mesh.rotation.x = -.12; } /* on its stand */ o.cells = g.block(o); } if (spot) { me.x = spot[0]; me.z = spot[1]; } else if (Math.hypot(o.x - o.from[2], o.z - o.from[3]) < 1.5) { me.x = o.from[0]; me.z = o.from[1]; } else if (!g.land()) { me.x = x0; me.z = z0; } // boxed in: back to where one got on
    me.y = g.level(me.x, me.z); pose(false); camera.fov = 65; camera.updateProjectionMatrix(); g.changed(null); return true;
  }
  /** Another seat of the same vehicle */
  function sit(i) { if (!v || i === place) return; place = i; s.rider = !!i; Object.assign(s, fresh(), { hz: engine.idle, lean: v.k.bike ? s.roll : 0 }); lastH = v.h; if (i) live.add(v); else live.delete(v); leaving = false; blend = 1; from.copy(camera.position); pose(true); g.changed(v); }
  const pose = on => { body.visible = !on || !!v.k.open; }; // how one sits is in riding.js

  // ---- touching things
  const spot = (o, h = o.h) => [Math.cos(h), -Math.sin(h)], sizeOf = o => o.weight ||= { m: massOf(modelOf(o), o.k), I: o.k.bike ? .3 : inertiaOf(o.k) };
  /** How another vehicle moves at this moment, and how heavy it is; nothing: it does not move at all */
  function other(o, hard, nx, nz) { if (adrift.has(o)) { const b = adrift.get(o); return b; } if (o.flow && !o.ours) { const [vx, vz] = [o.vx, o.vz]; if (hard + vx * nx + vz * nz < .8) return { o, vx, vz, w: 0, ...sizeOf(o), read: true }; const b = wake(o); b.vx = vx; b.vz = vz; return b; } if (live.has(o)) { const [c, e] = spot(o), f = o.f || 0; return { o, vx: f * c, vz: f * e, w: 0, ...sizeOf(o), read: true }; } return hard > .04 ? wake(o) : null; }
  /** A parked vehicle that has been hit is no longer fixed, one of the traffic no longer driven */
  function wake(o) { fetch_(o); loose(o); const b = { o, vx: 0, vz: 0, w: 0, ...sizeOf(o), ...fresh(), w: 0, still: 0, fall: 0, tipped: o.k.bike ? o.mesh.rotation.x : 0, tipV: 0, gy: o.mesh.position.y, gp: o.mesh.rotation.z, gr: o.k.bike ? 0 : o.mesh.rotation.x }; adrift.set(o, b); return b; }
  /** p: a moving vehicle {o, vx, vz, w, m, I}. It is a row of circles; what it touches pushes back, and gets pushed itself if it can move. Adds up in p.jolt how much its own speed changed, returns how hard it hit */
  function collide(p) {
    const o = p.o, L = o.k.size[0], W = broad(o), m = Math.max(0, L - W); let hard = 0;
    for (const u of m > W * 1.6 ? [m, m / 3, -m / 3, -m] : [m, 0, -m]) for (let n = 0; n < 2; n++) {
      const [c, e] = spot(o), x = o.x + u * c, z = o.z + u * e; let deep = 0, nx = 0, nz = 0, px = 0, pz = 0, what = null;
      around(x, z, W, q => { const [ax, az, r] = g.nearest(q, x, z), dx = x - ax, dz = z - az, d = Math.hypot(dx, dz), k = r + W - d; if (k > deep && d > 1e-6) { deep = k; nx = dx / d; nz = dz / d; px = ax + nx * r; pz = az + nz * r; what = q; } }, o);
      if (!deep) break;
      const rx = px - o.x, rz = pz - o.z, t = rx * nz - rz * nx, own_ = 1 / p.m, spin = own_ / p.I, vn0 = (p.vx - p.w * rz) * nx + (p.vz + p.w * rx) * nz, q = what.car ? other(what.car, -vn0, nx, nz) : null, qx = q ? px - q.o.x : 0, qz = q ? pz - q.o.z : 0, t2 = qx * nz - qz * nx, w2 = q ? 1 / q.m : 0, spin2 = q ? w2 / q.I : 0;
      const kn = own_ + t * t * spin + w2 + t2 * t2 * spin2, mine = q ? own_ + t * t * spin : kn; // apart again: the lighter one gives way
      { const f = q?.read ? 1 : mine / kn, D = q && !q.read ? Math.min(Math.max(0, deep - .006) * .4, .05) : Math.min(deep, .08), a = D * f / (1 + t * t / p.I); o.x += nx * a; o.z += nz * a; o.h -= t / p.I * a; if (q && !q.read) { const a2 = D * (1 - f); q.o.x -= nx * a2; q.o.z -= nz * a2; } }
      const vx = p.vx - p.w * rz - (q ? q.vx - q.w * qz : 0), vz = p.vz + p.w * rx - (q ? q.vz + q.w * qx : 0), vn = vx * nx + vz * nz; if (vn >= 0) continue;
      const j = -(1 + (vn < -2 ? .12 : 0)) * vn / kn, tx = -nz, tz = nx, vt = vx * tx + vz * tz, ut = rx * tz - rz * tx, ut2 = qx * tz - qz * tx, jt = clamp(-vt / (own_ + ut * ut * spin + w2 + ut2 * ut2 * spin2), -j * .3, j * .3), jx = nx * j + tx * jt, jz = nz * j + tz * jt;
      p.vx += jx * own_; p.vz += jz * own_; p.w += (rx * jz - rz * jx) * spin; (p.jolt ||= [0, 0]); p.jolt[0] += jx * own_; p.jolt[1] += jz * own_;
      if (q && !q.read) { q.vx -= jx * w2; q.vz -= jz * w2; q.w = clamp(q.w - (qx * jz - qz * jx) * spin2, -5, 5); q.still = 0; if (q.o.k.bike && !q.fall && Math.hypot(jx, jz) * w2 > .8) { const [a, b] = spot(q.o); q.fall = Math.sign(jx * b - jz * a) || 1; } }
      const dent = -vn * Math.min(1, .35 + j * own_ / 6); if (dent > hard) { hard = dent; p.at = [px, pz, what.car && !/auto|van|truck|bus/.test(what.car.k.name || '') ? 1 : 0]; /* low enough to fly over */ }
    }
    return hard;
  }
  /** Never through a wall, never out of the town: true if it had to be put back */
  function stopped(o, x, z, h) {
    const q = Math.max(0, o.k.size[0] - o.k.size[1]), [c1, e1] = spot(o, h), through = () => { const [c2, e2] = spot(o); return [-q, 0, q].some(u => g.crossed(x + u * c1, z + u * e1, o.x + u * c2, o.z + u * e2)); }, off = (x, z) => { const p = { x, z }; g.keepIn(p); return Math.hypot(p.x - x, p.z - z); };
    const out = off(o.x, o.z), gone = out > 0 && !(out < off(x, z)); // some are parked outside: from there it may come nearer
    if (!gone && !through()) return false; if (!gone && o.h !== h) { o.h = h; if (!through()) return false; } // turning would put its end through the wall: then without turning
    o.x = x; o.z = z; o.h = h; return true;
  }
  /** How the ground lies under it: height, nose up, tilt to the side */
  function ground(o) { const k = o.k, [c, e] = spot(o), r = k.base / 2, W = k.size[1], y1 = g.level(o.x + c * r, o.z + e * r), y0 = g.level(o.x - c * r, o.z - e * r); return [(y0 + y1) / 2, Math.atan2(y1 - y0, k.base), k.bike ? 0 : Math.atan2(g.H(o.x + e * W, o.z - c * W) - g.H(o.x - e * W, o.z + c * W), 2 * W)]; }

  // ---- vehicles that were pushed: they slide, turn and come to rest; two-wheelers fall over
  const LIE = 1.2;
  function slide(dt) {
    for (const [o, b] of [...adrift]) {
      const k = o.k, n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vz) * dt / .1)), d = dt / n; let ay = 0;
      for (let i = 0; i < n; i++) {
        const x = o.x, z = o.z, h = o.h, [c, e] = spot(o); let f = b.vx * c + b.vz * e, side = -b.vx * e + b.vz * c; const lying = Math.abs(b.tipped) > .7, along = lying ? 4.6 : k.bike ? 1.4 : 2.1, across = lying ? 4.6 : 6; ay = -Math.sign(side) * Math.min(Math.abs(side) / d, across);
        f -= Math.sign(f) * Math.min(Math.abs(f), along * d); side -= Math.sign(side) * Math.min(Math.abs(side), across * d); b.w -= Math.sign(b.w) * Math.min(Math.abs(b.w), (lying ? 5 : 4.2) / Math.max(.8, k.base / 2) * d); b.vx = f * c - side * e; b.vz = f * e + side * c;
        o.x += b.vx * d; o.z += b.vz * d; o.h -= b.w * d; collide(b); if (stopped(o, x, z, h)) { b.vx *= -.15; b.vz *= -.15; b.w = 0; break; }
      }
      if (b.fall) { b.tipV += b.fall * (1.6 + 9 * Math.sin(Math.min(1.4, Math.abs(b.tipped)))) * dt; b.tipped += b.tipV * dt; if (b.tipped * b.fall > LIE) { b.tipped = LIE * b.fall; if (Math.abs(b.tipV) > 1.2) { g.fx?.crash(o.x, o.mesh.position.y + .2, o.z, .25); near_(o, Math.abs(b.tipV) * .7); } b.tipV *= Math.abs(b.tipV) > .6 ? -.18 : 0; } o.down = flat(b.tipped); }
      const [y, p, r] = ground(o); b.gy += (y - b.gy) * Math.min(1, dt * 16); b.gp += (p - b.gp) * Math.min(1, dt * 11); b.gr += (r - b.gr) * Math.min(1, dt * 11); if (!k.bike) springs(b, k, ay, 0, dt);
      o.mesh.position.set(o.x, b.gy + b.lift + Math.abs(Math.sin(b.tipped)) * (k.bike ? .17 : 0), o.z); o.mesh.rotation.set(k.bike ? b.tipped : b.gr + b.sway, o.h, b.gp + b.nose); o.mesh.ride?.(b.nose, b.sway, b.lift); o.mesh.updateMatrixWorld(); const [c, e] = spot(o), f = b.vx * c + b.vz * e; o.mesh.turn?.(0, Math.abs(b.tipped) > .7 ? 0 : f * dt);
      b.still = Math.hypot(b.vx, b.vz) < .05 && Math.abs(b.w) < .05 && (!b.fall || b.tipped * b.fall >= LIE - .01) && Math.abs(b.swayV) < .02 ? b.still + dt : 0; if (b.still > .3) settle(o);
    }
  }
  function settle(o) { adrift.delete(o); o.mesh.ride?.(0, 0, 0); o.cells = g.block(o); o.moved = true; o.told = performance.now() + 900; told.add(o); }
  const told = new Set(), near_ = (o, k) => { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d < 30) s.hit = Math.max(s.hit, k * (1 - d / 30)); };
  let tidy = 0;
  /** What goes on whether one sits in a vehicle or not */
  function world(dt) {
    if (!v) { s.hit *= Math.exp(-dt * 5); s.shake = 0; } slide(dt); if ((tidy += dt) < .7) return; tidy = 0; const l = [...own].filter(o => o !== v && !live.has(o) && !adrift.has(o)); // far away and at rest it becomes one of the many again
    for (const [i, o] of l.entries()) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d < 45 && !(l.length - i > 8 && d > 14)) continue; if (!o.cells) continue; if (g.stow(o, where(o))) { scene.remove(o.mesh); o.mesh.traverse(m => { if (m.isInstancedMesh) m.dispose(); }); o.mesh = null; own.delete(o); } }
  }

  const sparks = (p, hard) => { if (hard > 2 && p.at) g.fx?.crash(p.at[0], s.y + .45, p.at[1], clamp(hard / 12, .1, 1), p.vx, p.vz); };
  /** A hard blow on two wheels: the rider goes over the bar, the vehicle falls */
  function throwOff(vx, vz, jx, jz, over) {
    const o = v, [c, e] = spot(o), b = wakeOwn(o), at = V(...seatAt(o, 0, 1)); o.mesh.localToWorld(at); b.fall = Math.sign(-(jx * -e + jz * c)) || (s.lean < 0 ? -1 : 1); const x = me.x, y = me.y, z = me.z, head = o.h; leave_(o); g.thrown({ x: at.x, y, z: at.z, up: Math.max(.2, at.y - .9 - y), vx: vx * .72, vz: vz * .72, face: head - Math.PI / 2, x0: x, z0: z, over: over && Math.hypot(vx, vz) > 6 }); g.changed(null);
  }
  const wakeOwn = o => { const [c, e] = spot(o), b = { o, vx: (s.f * c - s.side * e) * .8, vz: (s.f * e + s.side * c) * .8, ...sizeOf(o), ...fresh(), w: clamp(s.w + s.spin, -4, 4), still: 0, fall: 0, tipped: s.roll, tipV: 0, gy: s.gy, gp: s.gp, gr: s.gr }; adrift.set(o, b); return b; };
  /** Off the vehicle without choosing a place beside it */
  function leave_(o) { const stays = others(o); v = null; place = 0; s.rider = false; leaving = false; roll = null; s.f = s.side = 0; o.f = 0; o.mesh.stop?.(false); if (stays) o.last = where(o); body.visible = true; camera.fov = 65; camera.updateProjectionMatrix(); }

  const hands = { gas: 0, stop: 0, hand: 0, turn: 0 }, env = { slope: 0, grip: 1, drag: 0 }; let road = true, look_ = 0;
  function move(dt) {
    const o = v, k = o.k, on = (...c) => g.playing() && !leaving && c.some(q => keys[q]) ? 1 : 0; hands.gas = on('KeyW', 'ArrowUp'); hands.stop = on('KeyS', 'ArrowDown') || (leaving ? 1 : 0); if (leaving && s.f < .3) hands.stop = 0; hands.hand = on('Space'); hands.turn = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    if (roll) { roll.t = Math.min(1, roll.t + dt / roll.len); const t = roll.t * roll.t * (3 - 2 * roll.t); o.x = roll.x0 + (roll.x - roll.x0) * t; o.z = roll.z0 + (roll.z - roll.z0) * t; o.h = roll.h0 + (roll.h - roll.h0) * t; s.f = s.side = 0; if (roll.lying) s.lean = roll.lying * (1 - t); if (roll.t === 1) { roll = null; s.tip = 0; } stand(o, 0, dt); return 0; }
    if ((look_ += dt) > .1) { look_ = 0; s.road = road = !g.paved || g.paved(o.x, o.z); } const speed = Math.hypot(s.f, s.side); env.slope = Math.sin(s.gp) * G; env.grip = road ? 1 : .74; env.drag = road ? 0 : .35 + speed * .02;
    const size = sizeOf(o), h0 = o.h, P = { o, m: size.m, I: size.I, vx: 0, vz: 0, w: 0 }; let hit = 0, before = null;
    const ay = roll_(s, k, engine, hands, env, dt, d => {
      const x = o.x, z = o.z, h = o.h; o.h -= (s.w - s.spin) * d; const [c, e] = spot(o); o.x += (s.f * c - s.side * e) * d; o.z += (s.f * e + s.side * c) * d;
      if (s.f || s.side || s.w || s.spin || live.size || adrift.size) {
        P.vx = s.f * c - s.side * e; P.vz = s.f * e + s.side * c; P.w = k.bike ? s.w - s.spin : s.w; const w0 = P.w, vx = P.vx, vz = P.vz; P.jolt = null; const hard = collide(P);
        if (P.jolt) { const [a, b] = spot(o); before ||= [vx, vz, 0, 0]; before[2] += P.jolt[0]; before[3] += P.jolt[1]; s.f = P.vx * a + P.vz * b; s.side = -P.vx * b + P.vz * a; if (k.bike) s.spin = clamp(s.spin - (P.w - w0) * .5, -2.5, 2.5); else s.w = clamp(P.w, -4, 4); hit = Math.max(hit, hard); }
      }
      if (stopped(o, x, z, h)) { hit = Math.max(hit, Math.abs(s.f)); { const [a, b] = spot(o), vx = s.f * a - s.side * b, vz = s.f * b + s.side * a; before ||= [vx, vz, 0, 0]; before[2] -= vx; before[3] -= vz; P.at ||= [o.x + a * k.size[0] * Math.sign(s.f), o.z + b * k.size[0] * Math.sign(s.f), 0]; P.vx = P.vz = 0; } s.f *= -.1; s.side = s.w = s.spin = 0; return false; }
    });
    if (hit > s.hit + .5) { s.shake = Math.min(1, s.shake + hit * .055); sparks(P, hit); } s.hit = Math.max(hit, s.hit * Math.exp(-dt * 5));
    stand(o, ay, dt); trail(o, k, dt, speed); o.mesh.turn?.(s.steer, s.locked > .5 ? s.f * dt * .5 : s.f * dt); o.mesh.stop?.(s.f > .3 && hands.stop || (hands.hand && s.f > .3) ? true : false);
    if (k.bike && before && Math.hypot(before[2], before[3]) > 5.2) { throwOff(before[0], before[1], before[2], before[3], !!P.at?.[2]); return null; }
    return o.h - h0;
  }
  /** Black lines of sliding tyres, smoke, dust from the bare ground */
  function trail(o, k, dt, speed) {
    if (!g.fx) return; const [c, e] = spot(o), r = k.base / 2, W = k.bike ? 0 : k.size[1] - .12, slip = speed > 2 ? s.slip : 0, y = s.gy;
    for (const [i, q] of (W ? [-1, 1] : [0]).entries()) { const x = o.x - c * r - e * W * q, z = o.z - e * r + c * W * q; if (road && slip > .3) { g.fx.skid(i, x, z, slip, k.bike ? .09 : .16); if (slip > .5) g.fx.smoke(x, y + .1, z, s, c, e, slip * dt); } else g.fx.lift(i); if (!road && speed > 3) g.fx.dust(x, y + .1, z, Math.min(1, speed / 14) * dt, k.bike ? .6 : 1); }
  }
  /** Riding along: the vehicle has been put where its driver has it */
  function ride() { const o = v, dh = o.h - lastH; lastH = o.h; Object.assign(s, { f: o.f || 0, side: 0, steer: o.steer || 0, y: o.mesh.position.y, pitch: o.mesh.rotation.z, roll: o.mesh.rotation.x, lean: o.k.bike ? o.mesh.rotation.x : 0, pull: o.pull }); s.hit *= .9; if (o.k.bike && Math.abs(s.roll) > .95) { const [c, e] = spot(o), a_ = V(...seatAt(o, place, riders(o))); o.mesh.localToWorld(a_); leave_(o); live.add(o); g.thrown({ x: a_.x, y: s.y, z: a_.z, up: .3, vx: s.f * c * .6, vz: s.f * e * .6, face: o.h - Math.PI / 2, x0: o.x, z0: o.z }); g.changed(null); return null; } me.set(o.x, s.y, o.z); return Math.atan2(Math.sin(dh), Math.cos(dh)); }
  /** On the ground and on its springs */
  function stand(o, ay, dt) {
    const k = o.k, [y, p, r] = ground(o), was = s.gy, t = Math.min(1, dt * 11); s.gy += (y - s.gy) * Math.min(1, dt * 18); s.gp += (p - s.gp) * t; s.gr += (r - s.gr) * Math.min(1, dt * 9); const speed = Math.abs(s.f); let bump = clamp(s.gy - was - s.f * Math.sin(s.gp) * dt, -.03, .03) * (k.bike ? .35 : .6); if (!road && speed > 2) bump += (Math.random() - .5) * .007 * Math.min(1, speed / 9);
    springs(s, k, ay, bump, dt); s.y = s.gy + s.lift + (k.bike && Math.abs(s.lean) > .7 ? (Math.abs(s.lean) - .7) * .3 : 0); s.pitch = s.gp + s.nose; s.roll = k.bike ? s.lean : s.gr + s.sway;
    o.mesh.position.set(o.x, s.y, o.z); o.mesh.rotation.set(s.roll, o.h, s.pitch); o.mesh.ride?.(s.nose, s.sway, s.lift); o.mesh.updateMatrixWorld(); me.set(o.x, s.gy, o.z);
  }
  function look(dt, dh) {
    const k = v.k, third = g.third(), sp = Math.abs(s.f); since += dt;
    if (!third) g.yaw(g.yaw() + dh); else if (g.idle() > 1.1 && (sp > .8 || since < 1.6)) { let d = v.h - Math.PI / 2 + (s.f < -1 ? Math.PI : 0) - (s.f > 3 ? clamp(Math.atan2(s.side, s.f), -.6, .6) * .55 : 0) - g.yaw(); // in a slide it looks where one goes, not where the nose points
      d = Math.atan2(Math.sin(d), Math.cos(d)); const t = Math.min(1, dt * 3.2); g.yaw(g.yaw() + d * t); g.pitch(g.pitch() + (-.14 - g.pitch()) * t); }
    const yaw = g.yaw(), pitch = g.pitch(), cp = Math.cos(pitch), lx = -Math.sin(yaw) * cp, ly = Math.sin(pitch), lz = -Math.cos(yaw) * cp;
    v.mesh.within?.(!third);
    if (k.open) { const q = seatAt(v, place, riders(v)); a.set(q[0], q[1] - .93, q[2]); v.mesh.localToWorld(a); body.position.copy(a); body.quaternion.copy(v.mesh.quaternion).multiply(turnBody); body.visible = third; }
    if (third) {
      let far = k.cam[0] + Math.min(1.6, sp * .05); const x = me.x, z = me.z; for (let d = .6; d <= far; d += .25) if (g.wall(x - lx * d, z - lz * d)) { far = Math.max(1.2, d - .35); break; }
      back = far < back ? far : back + (far - back) * Math.min(1, dt * 3); b.set(x - lx * back, s.y + k.cam[1] - ly * back, z - lz * back); b.y = Math.max(b.y, g.H(b.x, b.z) + .35);
    } else { b.set(...eyeAt(v, place, riders(v))); v.mesh.localToWorld(b); }
    if (blend > 0) { blend = Math.max(0, blend - dt * 2.2); b.lerp(from, blend * blend * (3 - 2 * blend)); }
    if ((s.shake *= Math.exp(-dt * 4.5)) > .01) { const t = since * 47, q = s.shake * s.shake * (third ? .28 : .09); b.x += Math.sin(t) * q; b.y += Math.sin(t * 1.31 + 1) * q * .8; b.z += Math.cos(t * .87) * q; }
    camera.position.copy(b); camera.up.set(0, 1, 0); if (!third && k.bike) camera.up.set(0, 1, 0).applyAxisAngle(a.set(lx, ly, lz).normalize(), s.roll * .5);
    camera.lookAt(b.x + lx, b.y + ly, b.z + lz); camera.up.set(0, 1, 0);
    const fov = 65 + Math.min(12, sp * .4); if (g.third() && Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  }
  return {
    all, enter, exit, sit, closest, world, give, ground, fetch: fetch_, adrift: () => adrift, told: () => { const l = [...adrift.keys()], now = performance.now(); for (const o of told) if (o.told < now || !o.mesh) told.delete(o); else if (!adrift.has(o)) l.push(o); return l; }, gear: () => !v || place || !engine?.gears ? '' : s.f < -.2 ? 'R' : String((s.gear || 0) + 1), hold, follow, rest, shove, where, reseat: () => { if (v) pose(true); }, held: () => live, seat: () => place, state: s, current: () => v,
    /** Everything that is being driven near the viewer, for sounds and for people who step aside */
    traffic: () => [...(v ? [{ o: v, f: s.f }] : []), ...[...live, ...(g.flow()?.near() || [])].filter(o => o !== v).map(o => ({ o, f: o.f || 0 }))], speed: () => Math.round(Math.hypot(s.f, s.side) * 3.6),
    step(dt) { const dh = place ? ride() : move(dt); if (dh === null) return false; if (leaving && Math.abs(s.f) < 1 && exit(true)) return false; look(dt, dh); return true; },
    offer() { const o = v ? null : closest(), k = o && `${all.indexOf(o)} ${o.who || ''}`; if (k === near) return undefined; near = k; return o; },
  };
}
