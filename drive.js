// Getting into the parked vehicles and driving them. A vehicle's nose points along its own +x, up is +y, its right side is +z.
import * as THREE from 'three';
import { bend } from './avatar.js?c113dec9';
import { eyeAt, poseOf, seatAt } from './seats.js?c113dec9';

// size: half length, half width; base: between the wheels; top speed in m/s; acc, brake in m/s2; lock: steering in radians; seat: x, y, z of the driver (who sits on the right in India); eye: the first-person view, over the bonnet while the car windows are solid; cam: distance and height of the camera
const CAR = { name: 'car', size: [1.95, .84], base: 2.45, top: 44, acc: 3.4, brake: 8.5, back: 6, lock: .62, grip: 7.5, seat: [-.1, .62, .36], eye: [.85, 1.3, 0], cam: [6, 1.55] };
const KINDS = {
  car: CAR,
  scooter: { name: 'scooter', bike: true, open: true, size: [.86, .3], base: 1.2, top: 23, acc: 2.7, brake: 6.5, back: 1.4, lock: .6, grip: 5.8, seat: [-.28, .8, 0], eye: [-.12, 1.5, 0], cam: [4.1, 1.45] },
  auto: { name: 'auto rickshaw', open: true, size: [1.25, .66], base: 1.76, top: 15, acc: 1.6, brake: 5.5, back: 2.5, lock: .7, grip: 6, seat: [.42, .72, 0], eye: [.5, 1.38, 0], cam: [5.2, 1.7] },
  van: { ...CAR, name: 'van', top: 33, acc: 2.3, brake: 7.5, seat: [.7, .8, .36], eye: [1.95, 1.4, 0], cam: [6.8, 2] },
  pickup: { ...CAR, name: 'pickup', top: 30, acc: 2.1, brake: 7.5, eye: [2, 1.4, 0], cam: [7, 2] },
  truck: { name: 'truck', size: [2.7, 1], base: 3.3, top: 24, acc: 1.3, brake: 5.5, back: 3.5, lock: .6, grip: 6, seat: [1.4, 1, .45], eye: [2.8, 1.75, 0], cam: [9, 2.6] },
  bus: { name: 'bus', size: [3.6, 1.05], base: 4.4, top: 24, acc: 1.2, brake: 5.5, back: 3.5, lock: .65, grip: 6, seat: [2.8, 1.1, .5], eye: [3.7, 2, 0], cam: [11, 3] },
};
export const kindOf = k => /^car[CD]$/.test(k) ? null : KINDS[k] || KINDS[k.replace(/[A-Z]$/, '')]; // carC and carD stand under a cloth cover

/** g: what driving needs from the game (see game.js) */
export function makeDrive(g) {
  const { scene, camera, me, body, parts, keys } = g, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const all = g.vehicles; // {x, z, h, kind, k, set, n, cells, mesh}
  const live = new Set(), wide = []; // vehicles that others drive or sit in: they are no longer part of the fixed surroundings
  let place = 0, lastH = 0; // the seat one has taken: 0 is the driver's
  let v = null, near = null, leaving = false, back = 3.5, since = 0, blend = 0; const s = { f: 0, side: 0, steer: 0, y: 0, pitch: 0, roll: 0, spin: 0, hit: 0 }, from = V(), a = V(), b = V(), turnBody = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2);

  // ---- vehicles in other people's hands
  const fetch_ = o => { if (o.mesh) return; o.mesh = g.take(o); o.mesh.rotation.order = 'YZX'; scene.add(o.mesh); o.home = where(o); }, where = o => o.mesh ? [o.x, o.mesh.position.y, o.z, o.h, o.mesh.rotation.z, o.mesh.rotation.x, o === v && !place ? s.steer : 0, o === v && !place ? s.f : 0] : [o.x, o.y, o.z, o.h, 0, 0, 0, 0];
  const loose = o => { if (o.cells) g.unblock(o.cells); o.cells = null; o.moved = true; };
  function put(o, c) { [o.x, , o.z, o.h] = c; o.mesh.position.set(c[0], c[1], c[2]); o.mesh.rotation.set(c[5], c[3], c[4]); o.mesh.updateMatrixWorld(); }
  /** Someone else sits in it */
  function hold(o) { fetch_(o); loose(o); live.add(o); }
  /** Where another driver has it now */
  function follow(o, c, dt) { put(o, c); const f = c[7] || 0; o.steer = c[6] || 0; o.pull = f > .5 && f - (o.f || 0) > -.4 * dt; o.f = f; o.mesh.turn?.(o.steer, f * dt); }
  /** Everybody has got out */
  function rest(o, c) { live.delete(o); if (o === v) return; fetch_(o); if (o.cells) g.unblock(o.cells); put(o, c); o.f = 0; o.cells = g.block(o); o.moved = c !== o.home; }
  const corners = o => { const c = Math.cos(o.h), e = -Math.sin(o.h), [L, W] = o.k.size, l = L - .06, w = W - (W < .5 ? .1 : 0), P = [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => [o.x + a * c - b * e, o.z + a * e + b * c]); return P.map((p, i) => ({ a: p, b: P[(i + 1) % 4] })); };
  function around(x, z, r, f) { g.around(x, z, r, f); for (const o of live) if (o !== v && Math.abs(o.x - x) < 6 && Math.abs(o.z - z) < 6) corners(o).forEach(f); }
  /** Nobody on foot stands inside a vehicle that someone drives */
  function shove(p) { for (const o of live) { if (o === v || Math.abs(o.x - p.x) > 6 || Math.abs(o.z - p.z) > 6) continue; const c = Math.cos(o.h), e = -Math.sin(o.h), dx = p.x - o.x, dz = p.z - o.z, a = dx * c + dz * e, b = -dx * e + dz * c, L = o.k.size[0] + .34 - Math.abs(a), W = o.k.size[1] + .34 - Math.abs(b); if (L <= 0 || W <= 0) continue; const along = L < W ? Math.sign(a || 1) * L : 0, across = L < W ? 0 : Math.sign(b || 1) * W; p.x += c * along - e * across; p.z += e * along + c * across; } }
  const others = o => (o.who || []).some(w => w && w !== g.self()), riders = o => { let n = place + 1; (o.who || []).forEach((w, i) => { if (w) n = Math.max(n, i + 1); }); return n; };

  const reach = (o, x, z) => { const c = Math.cos(o.h), n = -Math.sin(o.h), dx = x - o.x, dz = z - o.z, u = dx * c + dz * n, w = -dx * n + dz * c; return Math.hypot(Math.max(0, Math.abs(u) - o.k.size[0]), Math.max(0, Math.abs(w) - o.k.size[1])); };
  function closest() { let best = null, d = 2.3; for (const o of all) if (Math.abs(o.x - me.x) < 7 && Math.abs(o.z - me.z) < 7) { const r = reach(o, me.x, me.z); if (r < d) { d = r; best = o; } } return best; }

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
    if (v || !o) return false; v = o; place = seat; lastH = o.h; leaving = false; o.from = [me.x, me.z, o.x, o.z]; loose(o); roll = seat || others(o) ? null : wayOut(o); fetch_(o); if (seat) live.add(o); else live.delete(o); s.rider = !!seat;
    Object.assign(s, { f: 0, side: 0, steer: 0, y: o.mesh.position.y, pitch: o.mesh.rotation.z, roll: o.mesh.rotation.x, spin: 0, hit: 0 }); from.copy(camera.position); blend = 1; since = 0; back = 3.5; if (!g.third()) { g.yaw(o.h - Math.PI / 2); g.pitch(o.k.bike ? -.17 : -.08); } pose(true); g.changed(o); return true;
  }
  function exit(force) { // step off beside the vehicle: from a car on the driver's side, from a bike on the left
    if (!v) return true; if (!force && Math.abs(s.f) > 1) { if (place) g.say('Wait until it stops'); else leaving = true; return false; }
    const o = v, c = Math.cos(o.h), n = -Math.sin(o.h), [L, W] = o.k.size, sat = seatAt(o, place, riders(o)), q = o.k.bike || sat[2] < 0 ? -1 : 1, x0 = me.x, z0 = me.z; let spot = null;
    for (const [u, w] of [[sat[0], q * (W + .5)], [sat[0], -q * (W + .5)], [-L * .7, q * (W + .5)], [-L * .7, -q * (W + .5)], [L * .7, q * (W + .5)], [L * .7, -q * (W + .5)], [-L - .55, 0], [L + .55, 0]]) {
      const x = o.x + u * c - w * n, z = o.z + u * n + w * c; if (g.free(x, z) && !g.crossed(o.x, o.z, x, z)) { spot = [x, z]; break; } }
    const stays = others(o), drove = !place; v = null; place = 0; s.rider = false; leaving = false; roll = null; s.f = s.side = 0; if (drove) o.f = 0; if (stays) { o.last = where(o); live.add(o); } else { live.delete(o); if (o.k.bike) { s.roll = .12; o.mesh.rotation.x = -.12; } /* on its stand */ o.cells = g.block(o); } if (spot) { me.x = spot[0]; me.z = spot[1]; } else if (Math.hypot(o.x - o.from[2], o.z - o.from[3]) < 1.5) { me.x = o.from[0]; me.z = o.from[1]; } else if (!g.land()) { me.x = x0; me.z = z0; } // boxed in: back to where one got on
    me.y = g.level(me.x, me.z); pose(false); camera.fov = 65; camera.updateProjectionMatrix(); g.changed(null); return true;
  }
  /** Another seat of the same vehicle */
  function sit(i) { if (!v || i === place) return; place = i; s.rider = !!i; s.f = s.side = s.steer = s.spin = 0; lastH = v.h; if (i) live.add(v); else live.delete(v); leaving = false; blend = 1; from.copy(camera.position); pose(true); g.changed(v); }
  function pose(on) { const sit = on && v.k.open; body.visible = !on || !!sit; if (!sit) { for (const p of [parts.l, parts.r]) { p[0].rotation.set(0, 0, 0); p[1].rotation.x = 0; } return; }
    bend(parts, poseOf(v, place)); }

  // push the vehicle out of what it touches. It is a row of circles; a touch at the nose or tail also turns it
  function collide(o) {
    const [L, W] = o.k.size, m = Math.max(0, L - W), inertia = (L * L + W * W) / 3; let hit = 0;
    for (const u of m > W * 1.6 ? [m, m / 3, -m / 3, -m] : [m, 0, -m]) for (let n = 0; n < 2; n++) {
      const c = Math.cos(o.h), e = -Math.sin(o.h), rx = u * c, rz = u * e, x = o.x + rx, z = o.z + rz; let deep = 0, nx = 0, nz = 0;
      around(x, z, W, q => { const [px, pz, r] = g.nearest(q, x, z), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), k = r + W - d; if (k > deep && d > 1e-6) { deep = k; nx = dx / d; nz = dz / d; } });
      if (!deep) break;
      const t = rx * nz - rz * nx, q = Math.min(deep, .08) / (1 + t * t / inertia); o.x += nx * q; o.z += nz * q; o.h -= t / inertia * q;
      const vx = s.f * c - s.side * e, vz = s.f * e + s.side * c, into = vx * nx + vz * nz; // speed against the wall is lost, speed along it stays
      if (into < 0) { const j = -into * 1.15 / (1 + t * t / inertia), ax = vx + nx * j, az = vz + nz * j; s.f = (ax * c + az * e) * (1 - .02); s.side = -ax * e + az * c; s.spin -= clamp(t / inertia * j, -2, 2) * .5; hit = Math.max(hit, -into); }
    }
    return hit;
  }
  function move(dt) {
    const o = v, k = o.k, on = (...c) => g.playing() && !leaving && c.some(q => keys[q]) ? 1 : 0, gas = on('KeyW', 'ArrowUp'), stop = on('KeyS', 'ArrowDown'), hand = on('Space') || (leaving ? 1 : 0), want = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    if (roll) { roll.t = Math.min(1, roll.t + dt / roll.len); const t = roll.t * roll.t * (3 - 2 * roll.t); o.x = roll.x0 + (roll.x - roll.x0) * t; o.z = roll.z0 + (roll.z - roll.z0) * t; o.h = roll.h0 + (roll.h - roll.h0) * t; s.f = s.side = 0; if (roll.t === 1) roll = null; return stand(o, 0, 0, dt); }
    const sp = Math.abs(s.f), slope = Math.sin(s.pitch) * 9.8; let acc = 0;
    if (gas) acc = s.f < -.3 ? k.brake : k.acc * Math.max(0, 1 - (Math.max(0, s.f) / k.top) ** 1.6) + Math.max(0, slope) * .75; // a little help uphill
    if (stop) acc = s.f > .3 ? -k.brake : s.f > -k.back ? -Math.min(2.2, k.acc) : 0;
    s.f += acc * dt; if (gas || stop || sp > .4) s.f -= slope * .55 * dt;
    const slow = (hand ? k.brake * .75 : 0) + (gas || stop ? .1 : .7) + .0011 * s.f * s.f; s.f -= Math.sign(s.f) * Math.min(Math.abs(s.f), slow * dt);
    if (!gas && !stop && Math.abs(s.f) < .15) s.f = 0;
    const lim = Math.min(k.lock, Math.atan(k.grip * k.base / Math.max(1, s.f * s.f))); s.steer += clamp(want * lim - s.steer, -1, 1) * Math.min(1, dt * (want ? 5 : 8)); // less steering at speed, as a real driver would
    const rate = s.f / k.base * Math.tan(s.steer) * (hand && sp > 5 ? 1.7 : 1), steps = Math.max(1, Math.ceil(Math.hypot(s.f, s.side) * dt / .12)), d = dt / steps, h0 = o.h; let hit = 0;
    s.spin *= Math.exp(-dt * 6); s.side += rate * s.f * dt * (hand && sp > 5 ? .8 : .1); s.side *= Math.exp(-dt * (hand ? 2.2 : 11));
    for (let i = 0; i < steps; i++) {
      const x = o.x, z = o.z, h = o.h; o.h += (s.spin - rate) * d; const c = Math.cos(o.h), e = -Math.sin(o.h); o.x += (s.f * c - s.side * e) * d; o.z += (s.f * e + s.side * c) * d;
      if (s.f || s.side || s.spin) hit = Math.max(hit, collide(o));
      const q = Math.max(0, k.size[0] - k.size[1]), c2 = Math.cos(o.h), e2 = -Math.sin(o.h), c1 = Math.cos(h), e1 = -Math.sin(h), p = { x: o.x, z: o.z }; g.keepIn(p);
      if (p.x !== o.x || p.z !== o.z || [-q, 0, q].some(u => g.crossed(x + u * c1, z + u * e1, o.x + u * c2, o.z + u * e2))) { o.x = x; o.z = z; o.h = h; hit = Math.max(hit, Math.abs(s.f)); s.f *= -.1; s.side = s.spin = 0; break; }
    }
    s.hit = Math.max(hit, s.hit * Math.exp(-dt * 5));
    o.mesh.turn?.(s.steer, s.f * dt); stand(o, acc, (o.h - h0) / dt, dt); return o.h - h0;
  }
  /** Riding along: the vehicle has been put where its driver has it */
  function ride() { const o = v, dh = o.h - lastH; lastH = o.h; Object.assign(s, { f: o.f || 0, side: 0, steer: o.steer || 0, y: o.mesh.position.y, pitch: o.mesh.rotation.z, roll: o.mesh.rotation.x, hit: 0, pull: o.pull }); me.set(o.x, s.y, o.z); return Math.atan2(Math.sin(dh), Math.cos(dh)); }
  function stand(o, acc, turned, dt) {
    // stand on the ground: front and back wheels, and for wide vehicles left and right
    const k = o.k, c = Math.cos(o.h), e = -Math.sin(o.h), r = k.base / 2, y1 = g.level(o.x + c * r, o.z + e * r), y0 = g.level(o.x - c * r, o.z - e * r), W = k.size[1];
    const tilt = k.bike ? clamp(Math.atan(-s.f * turned / 9.8) * 1.05, -.75, .75) : Math.atan2(g.H(o.x + e * W, o.z - c * W) - g.H(o.x - e * W, o.z + c * W), 2 * W) - clamp(-s.f * turned * .006, -.05, .05), t = Math.min(1, dt * 11);
    s.y += ((y0 + y1) / 2 - s.y) * Math.min(1, dt * 16); s.pitch += (Math.atan2(y1 - y0, k.base) + (k.bike ? 0 : clamp(acc * .0045, -.035, .02)) - s.pitch) * t; s.roll += (tilt - s.roll) * Math.min(1, dt * 7);
    o.mesh.position.set(o.x, s.y, o.z); o.mesh.rotation.set(s.roll, o.h, s.pitch); o.mesh.updateMatrixWorld(); me.set(o.x, s.y, o.z); return 0;
  }
  function look(dt, dh) {
    const k = v.k, third = g.third(), sp = Math.abs(s.f); since += dt;
    if (!third) g.yaw(g.yaw() + dh); else if (g.idle() > 1.1 && (sp > .8 || since < 1.6)) { let d = v.h - Math.PI / 2 + (s.f < -1 ? Math.PI : 0) - g.yaw(); d = Math.atan2(Math.sin(d), Math.cos(d)); const t = Math.min(1, dt * 3.2); g.yaw(g.yaw() + d * t); g.pitch(g.pitch() + (-.14 - g.pitch()) * t); }
    const yaw = g.yaw(), pitch = g.pitch(), cp = Math.cos(pitch), lx = -Math.sin(yaw) * cp, ly = Math.sin(pitch), lz = -Math.cos(yaw) * cp;
    v.mesh.within?.(!third);
    if (k.open) { const q = seatAt(v, place, riders(v)); a.set(q[0], q[1] - .93, q[2]); v.mesh.localToWorld(a); body.position.copy(a); body.quaternion.copy(v.mesh.quaternion).multiply(turnBody); body.visible = third; }
    if (third) {
      let far = k.cam[0] + Math.min(1.6, sp * .05); const x = me.x, z = me.z; for (let d = .6; d <= far; d += .25) if (g.wall(x - lx * d, z - lz * d)) { far = Math.max(1.2, d - .35); break; }
      back = far < back ? far : back + (far - back) * Math.min(1, dt * 3); b.set(x - lx * back, s.y + k.cam[1] - ly * back, z - lz * back); b.y = Math.max(b.y, g.H(b.x, b.z) + .35);
    } else { b.set(...eyeAt(v, place, riders(v))); v.mesh.localToWorld(b); }
    if (blend > 0) { blend = Math.max(0, blend - dt * 2.2); b.lerp(from, blend * blend * (3 - 2 * blend)); }
    camera.position.copy(b); camera.up.set(0, 1, 0); if (!third && k.bike) camera.up.set(0, 1, 0).applyAxisAngle(a.set(lx, ly, lz).normalize(), s.roll * .5);
    camera.lookAt(b.x + lx, b.y + ly, b.z + lz); camera.up.set(0, 1, 0);
    const fov = 65 + Math.min(12, sp * .4); if (g.third() && Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  }
  return {
    all, enter, exit, sit, closest, hold, follow, rest, shove, where, reseat: () => { if (v) pose(true); }, held: () => live, seat: () => place, state: s, current: () => v,
    /** Everything that is being driven near the viewer, for sounds and for people who step aside */
    traffic: () => [...(v ? [{ o: v, f: s.f }] : []), ...[...live].filter(o => o !== v).map(o => ({ o, f: o.f || 0 }))], speed: () => Math.round(Math.hypot(s.f, s.side) * 3.6),
    step(dt) { const dh = place ? ride() : move(dt); if (leaving && Math.abs(s.f) < 1 && exit(true)) return false; look(dt, dh); return true; },
    offer() { const o = v ? null : closest(), k = o && `${all.indexOf(o)} ${o.who || ''}`; if (k === near) return undefined; near = k; return o; },
  };
}
