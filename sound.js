// Everything you hear. The recordings are cut by scripts/sounds.py (sources in docs/sounds.md) and load after the game has started, so they never delay it.
// If sound is not possible (old browser, missing files) the game simply stays silent.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = l => l[Math.floor(Math.random() * l.length)], between = (a, b) => a + Math.random() * (b - a);
const VOLUME = { all: .9, engine: .85, street: .6, horns: .5, birds: .5, night: .55, water: .5, wind: .3, roll: .24, steps: .3, horn: 1, skid: .6, bump: .9, rotor: .8 };

// Engines. clips: loops of the same engine at different speeds; idle, max: how often it fires per second; gears: speed in m/s at the end of each gear (none: automatic scooter); shift: part of max at which one changes up; pitch: heavier engines sound lower
const SINGLE = { start: 'start_bike', wait: 1.1, idle: 11, max: 62, shift: .68, clips: ['bike0', 'com1', 'com2'] };
const ENGINES = {
  splendor: { ...SINGLE, gears: [7, 13, 19, 26] }, shine: { ...SINGLE, max: 64, gears: [7, 13, 19, 25, 31] },
  pulsar: { ...SINGLE, max: 76, shift: .72, gears: [8, 14, 20, 27, 35], clips: ['bike0', 'bike1', 'bike2'], loud: 1.15 },
  bullet: { ...SINGLE, idle: 8.7, max: 51, shift: .62, gears: [10, 15.5, 20.5, 26, 31.5], clips: ['bull0', 'bull1', 'bull2'], loud: 1.2 }, // a slow, heavy single
  scooter: { ...SINGLE, start: 'start_scooter', wait: .7, idle: 13, max: 62, gears: null, clips: ['bike0', 'scoot1', 'scoot2'], loud: .9 },
  auto: { start: 'start_auto', wait: 1.5, idle: 17, max: 66, shift: .78, gears: [3.6, 7, 11, 17], clips: ['auto0', 'auto1'], loud: 1.1 },
  car: { start: 'start_car', wait: 1.2, stop: 'stop_car', idle: 25, max: 200, shift: .5, gears: [12, 22, 32, 42, 54], clips: ['car0', 'car1', 'car2'], inside: ['car0', 'in1', 'in2'], loud: .8, door: true },
};
const HEAVY = { ...ENGINES.car, idle: 20, max: 95, shift: .75, gears: [5, 10, 16, 23, 34], pitch: .72, loud: 1.2 }; // van, pickup, truck, bus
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

/** g: what the sounds need to know from the game (see game.js) */
export function makeSound(g) {
  const passing = new Map(); // engines of the vehicles others drive
  let ctx, out, info, clips = {}, started = false, on = true, awake = false, stepped = 0, loops = {}, ride = null, honk = null, hitBefore = 0, stride = 0, slow = 0, skid, roll, wind; const near = { road: 0, trees: 0, water: 0, high: 0 }, next = { crow: 6, koel: 14, bell: 5 };
  try { on = localStorage.getItem('sound') !== 'off'; } catch { }
  const to = (p, v, t = .08) => p.setTargetAtTime(v, ctx.currentTime, t), gain = (v, into = out) => { const n = ctx.createGain(); n.gain.value = v; n.connect(into); return n; };
  const spot = (x, y, z, ref, into = out) => { const p = new PannerNode(ctx, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: ref, rolloffFactor: 1, positionX: x, positionY: y, positionZ: z }); p.connect(into); return p; };
  function source(name, into, rate = 1) { const c = clips[name]; if (!c) return null; const s = ctx.createBufferSource(); s.buffer = c.buffer; s.playbackRate.value = rate; if (c.loop) { s.loop = true; [s.loopStart, s.loopEnd] = c.loop; } s.connect(into); return s; }
  function once(name, v, at, rate = 1, ref = 6) { // at: [x, y, z] or nothing for a sound right here
    if (!awake || !clips[name]) return; const p = at && spot(...at, ref), n = gain(v, p || out), s = source(name, n, rate); s.onended = () => { n.disconnect(); p?.disconnect(); }; s.start(); return s; }
  const loop = (name, into) => { const s = source(name, into); s?.start(ctx.currentTime, clips[name].loop[0] + Math.random() * (clips[name].loop[1] - clips[name].loop[0])); return s; };

  async function start() { // at the first click: browsers allow no sound before
    if (started) { return; } started = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.ratio.value = 8; limit.connect(ctx.destination); out = ctx.createGain(); out.gain.value = 0; out.connect(limit);
      info = JSON.parse(new TextDecoder().decode(await g.load('sounds.json'))); prepare();
      const names = Object.keys(info.clips); names.sort((a, b) => (/^(step|bike|bull|com|scoot|car|auto|in\d|start|horn$)/.test(b) ? 1 : 0) - (/^(step|bike|bull|com|scoot|car|auto|in\d|start|horn$)/.test(a) ? 1 : 0)); // what one uses first comes first
      const fetchOne = async n => { try { clips[n] = { buffer: await ctx.decodeAudioData(await g.load(n + '.mp3')), ...info.clips[n] }; } catch (e) { console.warn('sound', n, e.message); } };
      let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < names.length) await fetchOne(names[i++]); }));
      for (const n of ['street', 'horns', 'birds', 'night', 'water']) if (clips[n]) { const v = gain(0), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 16000; f.connect(v); loop(n, f); loops[n] = { v, f }; }
      if (clips.skid) { skid = gain(0); loop('skid', skid); }
      const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let k = 0, a = 0; k < len; k++) { a = a * .97 + (Math.random() * 2 - 1) * .22; d[k] = a; } for (let k = 0; k < 4000; k++) d[k] = d[k] * Math.sqrt(k / 4000) + d[len - 4000 + k] * Math.sqrt(1 - k / 4000); // wind and rolling tyres: plain noise, not a recording
      const noise = (type, f) => { const v = gain(0), q = ctx.createBiquadFilter(), s = ctx.createBufferSource(); q.type = type; q.frequency.value = f; q.connect(v); s.buffer = b; s.loop = true; s.loopEnd = (len - 4000) / ctx.sampleRate; s.connect(q); s.start(); return { v, q }; }; wind = noise('lowpass', 500); roll = noise('bandpass', 260);
      api.loaded = true;
    } catch (e) { console.warn('no sound:', e.message); ctx = null; }
  }
  // roads as short pieces, trees and shore for "how near is it"
  let pieces = [], woods = new Map(); const C = 40, at = (x, z) => Math.floor(x / C) * 5000 + Math.floor(z / C);
  function prepare() {
    for (const [size, p] of info.roads) for (let i = 1; i < p.length; i++) pieces.push([size, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]]);
    for (const t of g.trees) { const k = at(t[0], t[1]); let l = woods.get(k); if (!l) woods.set(k, l = []); l.push(t); }
  }
  const off = (x, z, a, b, c, d) => { const u = c - a, w = d - b, t = clamp(((x - a) * u + (z - b) * w) / (u * u + w * w || 1), 0, 1); return Math.hypot(x - a - u * t, z - b - w * t); };
  function around() { // four times a second
    const { x, y, z } = g.me, h = near.high = g.flying() ? Math.max(0, y - g.H(x, z)) : 0; let road = 0, water = 1e9, n = 0;
    for (const [size, a, b, c, d] of pieces) { if (Math.abs(x - a) > 600 && Math.abs(x - c) > 600) continue; const m = Math.hypot(off(x, z, a, b, c, d), h); road = Math.max(road, size * (m < 12 ? 1 : Math.exp(-(m - 12) / 75))); }
    for (let i = 0, s = g.shore; i < s.length; i++) { const q = s[(i + 1) % s.length]; water = Math.min(water, off(x, z, s[i][0], s[i][1], q[0], q[1])); }
    near.list = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = woods.get(at(x + i * C, z + j * C)); if (l) { n += l.length; near.list.push(l); } }
    near.road = road; near.trees = clamp(n / 60, 0, 1); near.water = Math.exp(-Math.hypot(Math.max(0, water - 2), h) / 14);
  }
  function places(dt) { // the surroundings
    if ((slow -= dt) <= 0) { slow = .25; around(); const dusk = g.sunset(), inCar = ride && !ride.o.k.open && !g.third(), hush = inCar ? .35 : 1, dim = inCar ? 900 : 16000, down = Math.exp(-near.high / 120);
      const want = { street: .1 + .9 * near.road, horns: .05 + .5 * near.road, birds: (.2 + .8 * near.trees) * (1 - .55 * near.road) * (dusk ? .3 : 1), night: dusk ? .35 + .5 * near.trees : 0, water: near.water };
      for (const [n, l] of Object.entries(loops)) { to(l.v.gain, want[n] * VOLUME[n] * hush * down, .6); to(l.f.frequency, dim, .2); } }
    const { me } = g, dusk = g.sunset(); if (near.high > 60) return;
    const tree = () => { const l = near.list?.length && pick(near.list), t = l && pick(l); return t && [t[0], g.H(t[0], t[1]) + 6, t[1]]; };
    if ((next.crow -= dt) < 0) { next.crow = between(9, 28) * (dusk ? 2.5 : 1); const p = tree() || [me.x + between(-40, 40), me.y + 9, me.z + between(-40, 40)]; once(pick(['crow1', 'crow2', 'crow3']), .4, p, between(.94, 1.06), 9); }
    if ((next.koel -= dt) < 0) { next.koel = between(35, 90); const p = !dusk && near.trees > .15 && tree(); if (p) once(pick(['koel1', 'koel2', 'koel3']), .32, p, between(.97, 1.03), 12); }
    if ((next.bell -= dt) < 0) { next.bell = between(18, 50); const t = info.temples.find(([x, z]) => Math.hypot(x - me.x, z - me.z) < 170); if (t) for (let i = 0, n = pick([1, 2, 3]); i < n; i++) setTimeout(() => once('bell', .45, [t[0], g.H(...t) + 3, t[1]], 1, 14), i * between(900, 1300)); }
  }
  function feet() { const n = Math.floor(g.phase() / Math.PI); if (n === stride) return; stride = n; const v = g.speed(); if (v < .4) return; const soft = !g.paved(g.me.x, g.me.z); once('step' + Math.floor(Math.random() * 8), VOLUME.steps * (v > 3 ? 1 : .55) * (soft ? .6 : 1), null, between(.9, 1.1) * (soft ? .72 : 1)); }

  // the vehicle one drives
  function hook(o) {
    const e = engineOf(o), p = spot(o.x, 0, o.z, Math.max(5, o.k.cam?.[0] || 5)), v = gain(0, p), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500; f.connect(v); const all = [...new Set([...e.clips, ...(e.inside || [])])].filter(n => clips[n]), parts = {};
    for (const n of all) { const w = gain(0, f); parts[n] = { w, s: loop(n, w), hz: clips[n].hz }; }
    return { o, e, p, v, f, parts, state: {}, t: 0, was: [o.x, o.z] };
  }
  function unhook(r) { to(r.v.gain, 0, .12); setTimeout(() => { for (const q of Object.values(r.parts)) { q.s?.stop(); q.w.disconnect(); } r.v.disconnect(); r.p.disconnect(); }, 900); }
  function mount(o) {
    ride = hook(o); const { e } = ride; hitBefore = 0; if (e.door) once('door', .5); setTimeout(() => ride?.o === o && once(e.start, .5), e.door ? 450 : 0); ride.wait = e.wait + (e.door ? .45 : 0);
  }
  function unmount() {
    const r = ride; ride = null; honkOff(); unhook(r); if (r.e.stop) once(r.e.stop, .4); if (r.e.door) setTimeout(() => once('door', .5), 500);
    for (const l of [skid, roll?.v]) if (l) to(l.gain, 0, .1);
  }
  function blow(r) { const e = r.e, heavy = e.pitch, notes = heavy ? [.62, .78] : e.door ? [.94, 1.18] : e === ENGINES.auto ? [.9] : [e.gears ? 1 : 1.06], v = gain(0, r.p); to(v.gain, VOLUME.horn / Math.sqrt(notes.length), .008); return { v, s: notes.map(r => { const s = source('horn', v, r); s?.start(0, .05); return s; }) }; }
  const honkOn = () => { honk = blow(ride); }, hush = h => { to(h.v.gain, 0, .02); setTimeout(() => { h.s.forEach(s => s?.stop()); h.v.disconnect(); }, 200); };
  function honkOff() { if (!honk) return; const h = honk; honk = null; hush(h); }
  /** One engine for one picture. y: its height; returns nothing */
  function turnOver(r, f, pull, inside, y, dt) {
    const { e, state, o } = r; r.t += dt;
    const hz = revs(e, state, f, pull, dt) * (e.idle && Math.abs(f) < .3 && !pull ? 1 + .012 * Math.sin(r.t * 5) : 1), use = (inside && !o.k.open && e.inside || e.clips).filter(n => r.parts[n]), w = {}; if (!use.length) return;
    // between which two loops is it? mix those two
    const l = use.map(n => [n, r.parts[n].hz * (e.pitch || 1)]); let i = l.findIndex(([, h]) => h > hz); if (i < 0) w[l.at(-1)[0]] = 1; else if (i === 0) w[l[0][0]] = 1; else { const t = Math.log(hz / l[i - 1][1]) / Math.log(l[i][1] / l[i - 1][1]), q = clamp((t - .1) / .5, 0, 1); w[l[i - 1][0]] = Math.cos(q * Math.PI / 2); w[l[i][0]] = Math.sin(q * Math.PI / 2); }
    for (const [n, q] of Object.entries(r.parts)) { to(q.w.gain, w[n] || 0, .04); if (q.s) to(q.s.playbackRate, clamp(hz / q.hz, .4, 3), .03); }
    state.load = (state.load ?? 0) + ((pull ? 1 : 0) - (state.load ?? 0)) * Math.min(1, dt * 7); const x = clamp((hz - e.idle) / (e.max - e.idle), 0, 1), closed = inside && !o.k.open, wait = r.wait || 0;
    to(r.v.gain, r.t < wait * .75 ? 0 : (e.loud || 1) * VOLUME.engine * (.5 + .35 * x + .35 * state.load) * (closed ? .75 : 1), r.t < wait * 1.6 ? .18 : .05); to(r.f.frequency, (closed ? 700 : 2200) + 7000 * x + (closed ? 900 : 5000) * state.load, .06);
    for (const [a, b] of [['positionX', o.x], ['positionY', y], ['positionZ', o.z]]) to(r.p[a], b, .02);
  }
  /** The vehicles others drive, as far as one hears them */
  function traffic(dt) {
    const L = g.camera.position, seen = new Set(), l = g.traffic().map(o => [Math.hypot(o.x - L.x, o.z - L.z), o]).filter(([d]) => d < 160).sort((a, b) => a[0] - b[0]).slice(0, 5);
    for (const [, o] of l) { if (!clips.bike0) break; seen.add(o); let r = passing.get(o); if (!r) passing.set(o, r = hook(o)); turnOver(r, o.f || 0, !!o.pull, false, o.mesh.position.y + .6, dt); if (o.horn && !r.honk) r.honk = blow(r); else if (!o.horn && r.honk) { hush(r.honk); r.honk = null; } }
    for (const [o, r] of passing) if (!seen.has(o)) { if (r.honk) hush(r.honk); unhook(r); passing.delete(o); }
  }
  function engine(dt) {
    const o = g.current(); if (ride && ride.o !== o) unmount(); if (o && !ride && clips.bike0) mount(o); if (!ride) return;
    const r = ride, s = g.drive(), k = s.rider ? {} : g.keys, gas = !!(k.KeyW || k.ArrowUp) && g.playing(), back = !!(k.KeyS || k.ArrowDown) && s.f < .3 && g.playing(), sp = Math.hypot(s.f, s.side); turnOver(r, s.f, s.rider ? !!s.pull : gas || back, !g.third(), g.me.y + .6, dt);
    const slip = Math.max(0, Math.abs(s.side) - 1.1) + (k.Space && sp > 6 && !o.k.bike ? 1.2 : 0); if (skid) to(skid.gain, sp > 3 ? clamp(slip * .3, 0, 1) * VOLUME.skid : 0, .05);
    to(roll.v.gain, clamp(sp / 28, 0, 1) * VOLUME.roll * (o.k.bike ? .6 : 1), .1); to(roll.q.frequency, 180 + sp * 14, .1);
    if (s.hit > hitBefore + .8) once('bump', clamp(s.hit / 9, .15, 1) * VOLUME.bump, null, between(.8, 1) * (o.k.bike ? 1.25 : 1)); hitBefore = s.hit;
    if (s.rider ? o.horn : k.KeyH && g.playing()) { if (!honk) honkOn(); } else honkOff();
  }
  // The helicopter: no recording, made here. One turn of the rotor is five beats (a soft thump and a rush of air each); two turbines whine above it
  let heli = null;
  function hoverSound() {
    const R = ctx.sampleRate, T = 60 / 192, n = Math.round(T * R), b = ctx.createBuffer(1, n, R), d = b.getChannelData(0); let a = 0, c = 0; // 192 turns a minute
    for (let i = 0; i < n * 2; i++) { const t = (i % n) / R, beat = t * 5 / T, u = beat - Math.floor(beat), hit = Math.exp(-u * 7) * Math.min(1, u * 40), w = Math.random() * 2 - 1; a = a * .86 + w * .14; c = c * .985 + w * .05; const s = Math.sin(6.2832 * (92 * u * .0625 - 14 * u * u * .0625)) * hit * .85 + a * (.16 + 1.1 * hit) + c * .5; d[i % n] = s * .55; }
    const v = gain(0), p = spot(0, 0, 0, 16, v), f = ctx.createBiquadFilter(), beat = ctx.createBufferSource(), whine = gain(0, p); f.type = 'lowpass'; f.connect(p); beat.buffer = b; beat.loop = true; beat.connect(f); beat.start();
    const tones = [[1, .5, 'sawtooth'], [1.013, .45, 'sawtooth'], [2.31, .22, 'sine'], [.262, .7, 'triangle']].map(([k, g0, type]) => { const o = ctx.createOscillator(), g1 = gain(g0, whine); o.type = type; o.connect(g1); o.start(); return { o, k }; });
    return { v, p, f, beat, whine, tones, stop() { beat.stop(); tones.forEach(q => q.o.stop()); setTimeout(() => v.disconnect(), 50); } };
  }
  function rotor() {
    const h = g.heli?.(), s = h?.state; if (!s) return; const far = Math.hypot(s.x - g.camera.position.x, s.y - g.camera.position.y, s.z - g.camera.position.z);
    if (s.rpm <= .01 || far > 1200) { if (heli) { const q = heli; heli = null; to(q.v.gain, 0, .1); setTimeout(() => q.stop(), 600); } return; } heli ??= hoverSound();
    const q = heli, r = s.rpm, inside = h.on() && !g.third(), l = s.load; for (const [a, b] of [['positionX', s.x], ['positionY', s.y + 4], ['positionZ', s.z]]) to(q.p[a], b, .03);
    to(q.beat.playbackRate, Math.max(.06, r) * (.98 + .04 * l), .05); to(q.v.gain, VOLUME.rotor * r ** 1.3 * (.62 + .5 * l) * (inside ? .75 : 1), .1); to(q.f.frequency, inside ? 520 : 400 + 5200 * Math.exp(-far / 160) * (.4 + .6 * r), .1); // far away only the thump is left
    to(q.whine.gain, .05 * Math.min(1, r * 1.6) * Math.exp(-far / 220) * (inside ? .8 : 1), .1); const hz = 260 + 980 * r ** .7 + 60 * l; for (const t of q.tones) to(t.o.frequency, hz * t.k, .08);
    if (s.hit > (q.hit || 0) + .8) once('bump', clamp(s.hit / 9, .2, 1) * VOLUME.bump, null, .7); q.hit = s.hit;
  }
  function air() { const v = g.flying() ? g.airspeed() : ride ? Math.abs(g.drive().f) : 0, open = !ride || ride.o.k.open; to(wind.v.gain, clamp(v / (g.flying() ? 55 : 30), 0, 1) ** 1.6 * VOLUME.wind * (g.flying() ? .5 : 1) * (open ? 1 : .3), .15); to(wind.q.frequency, 260 + v * (open ? 26 : 10), .15); }

  // Paused, another tab, or the browser has stopped drawing: fade out, then switch the sound off by the clock, because no more pictures may come
  function sleep() { if (!awake) return; awake = false; honkOff(); to(out.gain, 0, .12); setTimeout(() => { if (!awake && ctx.state === 'running') ctx.suspend(); }, 700); }
  document.addEventListener('visibilitychange', () => { if (ctx && document.hidden) sleep(); }); setInterval(() => { if (ctx && awake && performance.now() - stepped > 900) sleep(); }, 450);

  const api = {
    loaded: false, start,
    step(dt) { // once per picture
      if (!ctx || !out) return; const live = on && g.playing() && !document.hidden; if (live !== awake || (live && ctx.state === 'suspended')) { if (live) { ctx.resume?.(); awake = true; to(out.gain, VOLUME.all, .12); } else sleep(); }
      stepped = performance.now(); if (!live || !api.loaded) return;
      const c = g.camera, L = ctx.listener, m = c.matrixWorld.elements; if (L.positionX) { to(L.positionX, c.position.x, .02); to(L.positionY, c.position.y, .02); to(L.positionZ, c.position.z, .02); to(L.forwardX, -m[8], .02); to(L.forwardY, -m[9], .02); to(L.forwardZ, -m[10], .02); to(L.upX, m[4], .02); to(L.upY, m[5], .02); to(L.upZ, m[6], .02); } else { L.setPosition(c.position.x, c.position.y, c.position.z); L.setOrientation(-m[8], -m[9], -m[10], m[4], m[5], m[6]); } // Firefox knows only the old way
      engine(dt); traffic(dt); rotor(); places(dt); air(); if (!ride && !g.flying()) feet(); else stride = Math.floor(g.phase() / Math.PI);
    },
    toggle() { on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { } return on; },
    get: () => ({ heli, on, awake, ctx, out, near, clips, loops, ride, honk, next, skid, wind, roll }), // for tests
  };
  return api;
}
