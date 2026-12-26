// How a vehicle moves: tyres that hold up to a limit and then slide, an engine with gears, a body on springs. Plain numbers only, nothing about the picture or the town (that is drive.js).
// s: f forward, side to the right (m/s), w turning to the right (rad/s), steer (rad, right is plus). Everything is per kilogram, so a force is an acceleration.
import { revs } from './engines.js?007f6083';
export const G = 9.8; const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (v, to, k) => v + (to - v) * k, STEP = 1 / 120;
/** kg with one person in it */
const MASS = { swift: 960, dzire: 980, creta: 1300, nexon: 1300, ertiga: 1230, car: 1000, van: 1250, pickup: 1350, truck: 5200, bus: 8500, auto: 450, splendor: 180, activa: 175, shine: 182, pulsar: 215, jupiter: 175, bullet: 260, fz: 210, hunter: 255, wagonr: 890, alto: 810, punch: 1060, brezza: 1170, innova: 1640, eeco: 1000, bolero: 1750, ace: 950, lorry: 7500, hauler: 12500, citybus: 9500, scooter: 175 };
export const massOf = (model, k) => MASS[model] || (k.bike ? 180 : 1000);
/** How hard it is to turn, per kilogram */
export const inertiaOf = k => k.bike ? .42 : k.base * k.base / 4;
export const fresh = () => ({ f: 0, side: 0, w: 0, steer: 0, spin: 0, gas: 0, press: 0, gear: 0, hz: 0, since: 9, acc: 0, wait: 0, lean: 0, tip: 0, locked: 0, slip: 0, nose: 0, noseV: 0, sway: 0, swayV: 0, lift: 0, liftV: 0 });

/** Engine and brakes: what pushes forward (drive) and what holds back (hold), in m/s2 */
function pedals(s, k, e, i, env, dt) {
  s.gas = near(s.gas, i.gas, Math.min(1, dt * (i.gas ? 7 : 12))); s.press = near(s.press, i.stop, Math.min(1, dt * (i.stop ? 9 : 14))); if (!i.gas && s.gas < .02) s.gas = 0; if (!i.stop && s.press < .02) s.press = 0;
  const v = s.f, sp = Math.abs(v), before = s.gear; revs(e, s, v, i.gas || (i.stop && v < .3) ? 1 : 0, dt); if (v < -.2) s.gear = 0; const change = e.gears && s.since < (k.bike ? .14 : .2) && s.gear !== undefined && sp > 1 ? 0 : 1;
  const x = clamp(s.hz / e.max, 0, 1), drag = .0011 * v * v, pull = e.gears ? .93 + .22 * Math.sin(Math.PI * clamp(x * 1.05, 0, 1)) : 1.02; let drive = 0, hold = 0;
  if (i.stop && v <= .3) { s.wait += dt; } else s.wait = 0; // from braking into reverse there is a moment of standing still
  if (s.gas) { if (v < -.3) hold = k.brake * s.gas; else drive = s.gas * change * (k.acc * pull * Math.max(0, 1 - (Math.max(0, v) / k.top) ** 1.6) + (v < k.top ? drag : 0) + Math.max(0, env.slope) * .75); } // a little help uphill
  if (s.press) { if (v > .3) hold = k.brake * s.press; else if (s.wait > .22 && v > -k.back) drive = -Math.min(2.2, k.acc) * s.press; else if (v > 0) hold = k.brake; }
  const brakeOfEngine = i.gas || i.stop ? .08 : e.gears ? .4 + 1.1 * x * x * (1 - s.gear / e.gears.length * .7) : .55 + .3 * x; hold += Math.min(brakeOfEngine, 2) + drag + env.drag;
  return [drive, hold, before];
}
/** How far the wheels can be turned at this speed without asking for much more than the tyres can hold */
export const lockAt = (k, v, grip) => Math.min(k.lock, Math.atan(grip * k.base / Math.max(1, v * v)) + (k.bike ? .01 : .055 * clamp(Math.abs(v) / 8, 0, 1)));

/** One small step of a vehicle with three or more wheels */
function car(s, k, e, i, env, dt) {
  const [drive, hold] = pedals(s, k, e, i, env, dt), l = k.base / 2, I = l * l, mu = k.grip * 1.06 * env.grip, high = k.tall || .5, v = s.f, sp = Math.hypot(s.f, s.side);
  // the wheels follow the way the car really goes (as a steering wheel does that slips through the hands); the keys add to that
  const lim = lockAt(k, v, mu), away = v > 4 ? clamp(Math.atan2(s.side + s.w * l, v), -.7, .7) * clamp((v - 4) / 5, 0, 1) : 0, slide = Math.abs(Math.atan2(s.side - s.w * l, Math.max(3, Math.abs(v)))), aim = clamp(i.turn * lim + away * clamp((slide - .04) * 9, 0, .85), -k.lock, k.lock);
  s.steer += clamp(aim - s.steer, -1, 1) * Math.min(1, dt * (i.turn ? 6.5 : 9) * (k.slow || 1));
  const shift = clamp(s.acc * high / k.base, -.3 * G, .3 * G), Nf = (G / 2 - shift) / G, Nr = 1 - Nf, ca = Math.cos(s.steer), sa = Math.sin(s.steer), slow = Math.max(1.5, Math.abs(v)), dir = Math.sign(v) || Math.sign(drive);
  // along: driven at the front (most cars) or the back, brakes on both, handbrake only at the back
  let Ff = k.rear ? 0 : drive, Fr = k.rear ? drive : 0; const most = Math.max(k.brake * env.grip, mu), stopF = Math.min(hold * .62, most * Nf * 1.05), stopR = Math.min(hold * .38, most * Nr * 1.05); Ff = clamp(Ff, -mu * Nf, mu * Nf); Fr = clamp(Fr, -mu * Nr, mu * Nr);
  // across: how much sideways push a wheel gives for this slip, never more than its grip
  const push = (vs, N, used, limit) => { const free = Math.sqrt(Math.max(.2, 1 - (used / (limit + .01)) ** 2)) * mu * N, want = -vs * .5 * (1 - Math.exp(-2 * dt * 10.5 * G * N / slow)) / dt; return free * Math.tanh(want / free) * (Math.abs(want) > free * 2 ? .9 : 1); };
  const vf = (s.side + s.w * l) * ca - v * sa, vr = s.side - s.w * l, Yf = push(vf, Nf, stopF, most * Nf * 1.05) * .985; let Yr, Lr; s.locked = i.hand && sp > .3 ? Math.min(1, s.locked + dt * 9) : Math.max(0, s.locked - dt * 6);
  const roll = push(vr, Nr, stopR + Math.abs(Fr) * .6, most * Nr * 1.05), len = Math.hypot(v, vr) || 1, scrub = Math.min(mu * Nr * .86, len * .5 / dt); Yr = roll + (-scrub * vr / len - roll) * s.locked; Lr = Fr * (1 - s.locked * .7) - dir * stopR * (1 - s.locked) - scrub * v / len * s.locked;
  const Lf = Ff - dir * stopF, ax = Lf * ca - Yf * sa + Lr - env.slope * .55 * (sp > .4 || drive ? 1 : 0), ay = Yf * ca + Lf * sa + Yr;
  let f = s.f + ax * dt, side = s.side + ay * dt; if (dir && Math.sign(f) === -dir && !drive) f = 0; s.w += (l * (Yf * ca + Lf * sa) - l * Yr) / I * dt; s.w *= Math.exp(-dt * .5);
  const c = Math.cos(s.w * dt), n = Math.sin(s.w * dt); s.f = f * c + side * n; s.side = side * c - f * n; // the car turns under its own movement
  if (!drive && !i.gas && Math.abs(s.f) < .12 && Math.abs(s.side) < .12) { s.f = 0; s.side *= .8; s.w *= .8; }
  s.acc = near(s.acc, clamp(ax, -12, 8), Math.min(1, dt * 12)); s.slip = Math.max(Math.abs(vr) > .8 ? clamp((slide - .1) * 4, 0, 1) * clamp(sp / 5, 0, 1) : 0, s.locked * clamp(sp / 4, 0, 1), hold > 8 && sp > 6 ? .25 * s.press : 0);
  return ay;
}
/** One small step of a two-wheeler: slowly it goes where the bar points, faster it goes where it leans */
function bike(s, k, e, i, env, dt) {
  const [drive, hold] = pedals(s, k, e, i, env, dt), mu = k.grip * 1.04 * env.grip, v = s.f, sp = Math.abs(v), dir = Math.sign(v) || Math.sign(drive), fast = clamp((sp - 2.5) / 5, 0, 1), lim = lockAt(k, v, mu); s.locked = i.hand && sp > .3 ? Math.min(1, s.locked + dt * 8) : Math.max(0, s.locked - dt * 7);
  s.steer += (i.turn * lim - s.steer) * Math.min(1, dt * (i.turn ? 6.5 : 8));
  const deep = Math.atan(mu * .93 / G) * (1 - .2 * s.press), turnSlow = v / k.base * Math.tan(s.steer), goal = fast * i.turn * deep + (1 - fast) * clamp(Math.atan(v * turnSlow / G), -deep, deep); // the rider lays it over; on the brakes a little less
  s.tip += ((goal - s.lean) * 62 - s.tip * 13.5) * dt; s.lean = clamp(s.lean + s.tip * dt, -.85, .85);
  s.w = (1 - fast) * turnSlow + fast * G * Math.tan(s.lean) / Math.max(2, sp) * (dir || 1) * (1 + s.locked * .5); s.spin *= Math.exp(-dt * 5);
  if (fast > .5) s.steer = near(s.steer, clamp(Math.atan(s.w * k.base / Math.max(2, sp)) - s.tip * .025 * fast, -k.lock, k.lock), Math.min(1, dt * 14)); // a short push the other way starts the lean
  const ax = clamp(drive, -mu, mu) - dir * (Math.min(hold, Math.max(k.brake, mu) * env.grip) * (1 - s.locked * .3) + s.locked * mu * .45) - env.slope * .55 * (sp > .4 || drive ? 1 : 0); let f = s.f + ax * dt; if (dir && Math.sign(f) === -dir && !drive) f = 0; s.f = f;
  s.side += -s.w * s.f * dt * (.03 + s.locked * .5); s.side *= Math.exp(-dt * (9 - s.locked * 6.5) * env.grip); if (!drive && !i.gas && Math.abs(s.f) < .12) s.f = 0;
  s.acc = near(s.acc, clamp(ax, -10, 8), Math.min(1, dt * 12)); s.slip = Math.max(s.locked * clamp(sp / 4, 0, 1), clamp((Math.abs(s.side) - .9) * .5, 0, 1)); return s.w * s.f;
}
/** i: gas, stop, hand (0 or 1), turn (-1 to 1); env: slope (m/s2 along the vehicle, uphill plus), grip (1 dry road), drag. place(dt) is called after each small step to move the vehicle and look for contacts */
export function move(s, k, e, i, env, dt, place) {
  const n = Math.max(1, Math.ceil(dt / STEP - .01), Math.ceil(Math.hypot(s.f, s.side) * dt / .12)), d = dt / n; let ay = 0; for (let q = 0; q < n; q++) { ay = (k.bike ? bike : car)(s, k, e, i, env, d); if (place(d) === false) break; } return ay;
}
/** The body on its springs. up: how fast the ground under it rises (m/s); ay: sideways push. Gives nose, sway (rad) and lift (m) against the wheels */
export function springs(s, k, ay, up, dt) {
  const soft = k.soft || 1, n = Math.max(1, Math.ceil(dt / STEP - .01)), d = dt / n, goalN = k.bike ? clamp(s.acc * .0035, -.032, .014) : clamp(s.acc * .0052 * soft, -.05, .03), goalS = k.bike ? 0 : clamp(-ay * .0068 * soft, -.07, .07);
  for (let q = 0; q < n; q++) { s.noseV += ((goalN - s.nose) * 88 - s.noseV * 7.6) * d; s.nose += s.noseV * d; s.swayV += ((goalS - s.sway) * 80 - s.swayV * 7) * d; s.sway += s.swayV * d; s.liftV += (-s.lift * 130 - s.liftV * 8.5) * d; s.lift += s.liftV * d; }
  s.liftV -= clamp(up, -1.6, 1.6); s.lift = clamp(s.lift, -.055, .06); s.nose = clamp(s.nose, -.08, .06); s.sway = clamp(s.sway, -.1, .1);
}
