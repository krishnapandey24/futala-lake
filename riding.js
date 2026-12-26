// How somebody sits in or on a vehicle: where the hips, hands and feet are. Measured places come from firstperson.js, so that the rider seen from outside holds the same bar.
import * as THREE from 'three';
import { FP } from './firstperson.js?007f6083';
import { modelOf, seatAt } from './seats.js?007f6083';
const v = new THREE.Vector3(), body = (x, y, z) => [z, y, -x]; // from the vehicle's frame (nose +x, right +z) to the figure's (right +x, forward -z)
const TURN = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
/** The figure's own frame when it sits in vehicle o: on the ground under the middle of the vehicle */
export const seatFrame = (o, out) => out.multiplyMatrices(o.mesh.matrixWorld, TURN);
const ROOF = { swift: 1.47, dzire: 1.5, creta: 1.59, ertiga: 1.67, wagonr: 1.58, alto: 1.43, punch: 1.56, brezza: 1.56, innova: 1.62, eeco: 1.74 }; // measured inside, over the front seats: nobody's head goes through it
/** Seat i of vehicle o, of whose seats the first n are taken. keep: remembers how far the foot is down; speed in m/s */
export function ride(o, i, n, { steer = 0, speed = 0, dt = 0, acc = 0, keep = {} } = {}) {
  const F = FP[modelOf(o)] || (o.k.bike ? FP.activa : FP.auto), [sx, sy, sz] = seatAt(o, i, n), bike = o.k.bike, top = (ROOF[modelOf(o)] || 9) - .93;
  if (i) { const hip = [sx, Math.min(top - .02, sy + (bike ? .05 : .04)), sz], feet = bike ? [-1, 1].map(s => body(sx + .17, .36 - .02 * i, s * .19)) : [-1, 1].map(s => body(sx + .44, F.low ? sy - .42 : .30, sz + s * .1)); return { hip: body(...hip), lean: bike ? .04 : top < 1 ? -.2 : -.12, feet: feet.map(f => [...f, bike ? .1 : 0]), knee: bike ? .55 : .12, kneeUp: bike ? .7 : 1, hands: null }; }
  if (F.wheel && !F.grip) { // a car: hands left and right on the rim, which turns a little under them; feet at the pedals
    const [[wx, wy, wz], R, tilt] = F.wheel, turn = Math.max(-.7, Math.min(.7, steer * 1.6)), hands = [-1, 1].map(s => { const a = s > 0 ? .3 - turn : Math.PI - .3 - turn, at = (c, u) => body(wx + Math.sin(tilt) * u, wy + Math.cos(tilt) * u, wz + c); const p = at(Math.cos(a) * R, Math.sin(a) * R), t = [-Math.sin(a) * s, Math.cos(a) * s]; return { at: p, thumb: body(Math.sin(tilt) * t[1], Math.cos(tilt) * t[1], t[0]) }; });
    return { hip: body(sx + .06, Math.min(top, sy + .05), sz), lean: -.2, feet: [-1, 1].map(s => [...body(sx + (F.reach || .66), .33 + (F.low || 0), sz + s * .1), .35]), knee: .14, kneeUp: 1, hands };
  }
  const [hx, hy] = F.hip || [sx, sy + .05], hip = [n > 1 ? sx - .04 : hx, hy + .02, sz], bar = o.mesh.bar; keep.down = (keep.down || 0) + ((bike && Math.abs(speed) < .7 ? 1 : 0) - (keep.down || 0)) * Math.min(1, dt * 6);
  const hands = F.grip && [-1, 1].map(s => { const [p, t] = F.grip, q = (x, turn) => { v.set(x[0], x[1], x[2] * s); if (bar) { if (!turn) v.sub(bar.position); v.applyQuaternion(bar.quaternion); if (!turn) v.add(bar.position); } return body(v.x, v.y, v.z); }; return { at: q(p), thumb: q(t, true) }; });
  let lean = bike ? .1 : .05; if (hands) for (; lean < .75; lean += .03) { const x = hip[0] + Math.sin(lean) * .53, y = hip[1] + Math.cos(lean) * .53, far = Math.max(...hands.map(h => Math.hypot(-h.at[2] - x, h.at[1] - y, Math.abs(h.at[0] - sz) - .2))); if (far < .57) break; }
  keep.lean = keep.lean === undefined ? lean : keep.lean + (lean - keep.lean) * Math.min(1, dt * 6);
  const feet = [-1, 1].map(s => { const f = body(F.foot[0], F.foot[1], sz + F.foot[2] * s); let pitch = F.toe === 0 ? -.05 : .12; if (F.down && s < 0) { const g = body(F.down[0], F.down[1] + .02, -F.down[2]); for (let k = 0; k < 3; k++) f[k] += (g[k] - f[k]) * keep.down; f[1] += .12 * keep.down * (1 - keep.down); pitch *= 1 - keep.down; } return [...f, pitch]; });
  const push = Math.max(-.09, Math.min(.05, -acc * .011)); // thrown forward on the brakes, back when pulling away
  return { hip: body(...hip), lean: keep.lean + (bike ? push : push * .6), feet, knee: bike ? .3 : .25, kneeUp: bike ? .6 : 1, hands };
}

/** Getting on: from standing beside a two-wheeler or a rickshaw into the seat, in half a second. pose: how it sits at last */
export function mount(o, i, pose, dt, keep) {
  if (!keep.on || keep.on.o !== o) keep.on = { o, i, t: o.k.open && (o.k.bike || !o.k.near) ? 0 : 1 }; const q = keep.on; if (q.t >= 1) return pose; q.t = Math.min(1, q.t + dt / .55); const e = q.t * q.t * (3 - 2 * q.t), side = pose.hip[0] < -.01 || o.k.bike ? -1 : 1, W = o.k.size[1] + .32, mix = (a, b, t = e) => a.map((v, k) => v + ((b[k] ?? 0) - v) * t);
  const hip = mix([side * W, .93, pose.hip[2] + .05], pose.hip); hip[1] += Math.sin(Math.PI * q.t) * .1; const foot = (f, k) => { const near = (k ? 1 : -1) === side, t = near ? Math.min(1, e * 1.25) : Math.max(0, e * 1.3 - .3), r = mix([side * W + (k ? .11 : -.11), .10, pose.hip[2] - .02, 0], f, t); if (!near || !o.k.bike) r[1] += Math.sin(Math.PI * t) * (o.k.bike ? .42 : .15); return r; }; // the far leg swings over the seat
  return { ...pose, hip, feet: pose.feet.map(foot), hands: pose.hands && pose.hands.map(h => ({ at: mix([hip[0] + (h.at[0] < pose.hip[0] ? -.24 : .24), .95, hip[2] - .2], h.at, Math.min(1, e * 1.5)), thumb: h.thumb })) };
}
