// Engines and gearboxes: used by the driving (motion.js) and by the sound (sound.js), so that one hears the gear one drives in.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// clips: loops of the same engine at different speeds; idle, max: how often it fires per second; gears: speed in m/s at the end of each gear (none: automatic scooter); shift: part of max at which one changes up; pitch: heavier engines sound lower
const SINGLE = { start: 'start_bike', wait: 1.1, idle: 11, max: 62, shift: .68, clips: ['bike0', 'com1', 'com2'] };
export const ENGINES = {
  splendor: { ...SINGLE, gears: [7, 13, 19, 26] }, shine: { ...SINGLE, max: 64, gears: [7, 13, 19, 25, 31] },
  pulsar: { ...SINGLE, max: 76, shift: .72, gears: [8, 14, 20, 27, 35], clips: ['bike0', 'bike1', 'bike2'], loud: 1.15 },
  bullet: { ...SINGLE, idle: 8.7, max: 51, shift: .62, gears: [10, 15.5, 20.5, 26, 31.5], clips: ['bull0', 'bull1', 'bull2'], loud: 1.2 }, // a slow, heavy single
  scooter: { ...SINGLE, start: 'start_scooter', wait: .7, idle: 13, max: 62, gears: null, clips: ['bike0', 'scoot1', 'scoot2'], loud: .9 },
  auto: { start: 'start_auto', wait: 1.5, idle: 17, max: 66, shift: .78, gears: [3.6, 7, 11, 17], clips: ['auto0', 'auto1'], loud: 1.1 },
  car: { start: 'start_car', wait: 1.2, stop: 'stop_car', idle: 25, max: 200, shift: .5, gears: [12, 22, 32, 42, 54], clips: ['car0', 'car1', 'car2'], inside: ['car0', 'in1', 'in2'], loud: .8, door: true },
};
const HEAVY = { ...ENGINES.car, idle: 20, max: 95, shift: .75, gears: [5, 10, 16, 23, 34], pitch: .72, loud: 1.2 }; // van, pickup, truck, bus
Object.assign(ENGINES, { fz: { ...ENGINES.pulsar, max: 72 }, hunter: { ...ENGINES.bullet, idle: 9.3, max: 54 }, ace: { ...HEAVY, pitch: .82, gears: [4, 8, 13, 19, 26], loud: 1.1 }, lorry: { ...HEAVY, pitch: .62, loud: 1.3 }, hauler: { ...HEAVY, pitch: .56, loud: 1.35 } });
export function engineOf(o) { // o: a vehicle of the game
  const f = o.real?.m.file; if (ENGINES[f]) return ENGINES[f]; if (f === 'activa' || f === 'jupiter' || o.k.bike) return ENGINES.scooter; if (/auto/.test(o.k.name)) return ENGINES.auto; return /van|pickup|truck|bus/.test(o.k.name) ? HEAVY : ENGINES.car;
}
/** How fast the engine turns (fires per second) for this speed, gear and foot on the pedal. gear is remembered in s */
export function revs(e, s, speed, gas, dt) {
  speed = Math.abs(speed); let want;
  if (!e.gears) want = speed < .3 && !gas ? e.idle : Math.max(e.idle * 1.15, gas ? 30 + (e.max - 30) * clamp(speed / 23, 0, 1) ** .7 : 18 + (e.max - 24) * clamp(speed / 24, 0, 1)); // the belt lets the engine run up first
  else {
    const top = e.gears, n = top.length, at = g => e.max * speed / top[g], up = e.shift * (gas ? 1.12 : .85); s.gear ??= 0; s.since = (s.since ?? 9) + dt;
    if (s.since > .5) { if (s.gear < n - 1 && at(s.gear) > e.max * up) { s.gear++; s.since = 0; } else if (s.gear > 0 && at(s.gear - 1) < e.max * up * .72) { s.gear--; s.since = 0; } }
    want = Math.max(e.idle, at(s.gear)); if (gas && s.gear === 0) want = Math.max(want, e.idle + (e.max * .32 - e.idle) * clamp(1 - speed / top[0], 0, 1)); // clutch slips when pulling away
    if (s.since < .22 && gas) want *= .86;
  }
  s.hz = (s.hz ?? e.idle) + (Math.min(want, e.max) - (s.hz ?? e.idle)) * Math.min(1, dt * (want > (s.hz ?? 0) ? 7 : 5)); return s.hz;
}
