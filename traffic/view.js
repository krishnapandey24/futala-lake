// Shows the traffic. Playing together the server says where everybody is; alone (or while the line is down) the same simulation runs here. Both arrive as the same message, see near() in sim.js.
// Every vehicle is a record like the parked ones (drive.js): one can walk up to it, get in, or run into it. From that moment it is `ours` and moves like any other vehicle, until the simulation takes it back.
import * as THREE from 'three';
import { FIRST, FLAGS, FLEET, KINDS, makeNet, makeTraffic, SLOTS } from './sim.js?876d625d';
import { drivable, lampsOf, MODELS, underneath } from '../vehicles.js?876d625d';
import { ride, seatFrame } from '../riding.js?876d625d';
import { modelOf } from '../seats.js?876d625d';
import { posture } from '../tumble.js?876d625d';
import { makeLights, shining } from './lights.js?876d625d';

const STEP = 75, FINE = 15, KEEP = 19, MIDDLE = 45, FAR = 330, CREW = 40, SILENT = 2500; // ms; up to where the finest, the middle and the last version of a vehicle is shown, and people as real figures (m)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), some = (l, u) => l[Math.floor(u * l.length) % l.length];
const MEN = ['shirt', 'formal', 'henley', 'sweater', 'dark', 'office', 'kurta', 'hoodie'], WOMEN = ['salwar', 'suit', 'scarf', 'tee'], CLOTH = [0xe8e6df, 0x9fb7cf, 0x35506f, 0x7b2a2e, 0x4d6b50, 0xc9b78e, 0x5a5d63, 0x2b2d31, 0xb8683a, 0x86a5a0].map(c => new THREE.Color(c)), BRIGHT = [0xa3203a, 0x1f6a55, 0xc7781f, 0x5b2a6b, 0x20588c, 0xc34f73, 0xd2b23c, 0x2e7f86].map(c => new THREE.Color(c));

/** g: scene, camera, sun, actors, me, H, level, gap, crossed, plain(name): geometry of the simple models, paint, kindOf, data: net.json, signals: list, post(x, z, r): something one cannot walk through, unpost, aloft(), playing() */
export function makeFlow(g) {
  const { scene, camera, sun, actors, me } = g, net = makeNet(g.data), lights = makeLights({ ...g, net }); let drive = null, linked = () => false, sim = null;
  const cars = FLEET.map((f, i) => {
    const m = MODELS.find(m => m.file === f.file), u = (i * .618034) % 1, bike = f.kind.bike, u2 = (i * .754877) % 1, u3 = (i * .569840) % 1, crew = []; // who sits in it: always the same people
    const dress = (list, k) => { const kind = some(list, (u * 7 + k * .37) % 1), c = some(WOMEN.includes(kind) || kind === 'saree' ? BRIGHT : CLOTH, (u2 * 11 + k * .53) % 1); return { kind, c, a: null, keep: {} }; };
    if (bike) { const she = u3 < (/activa|jupiter/.test(f.file) ? .3 : .02); crew.push(dress(she ? WOMEN : MEN, 0)); if (u2 < .36) crew.push(dress(u3 > .45 ? ['saree', 'salwar', 'suit'] : MEN, 1)); } else { crew.push(dress(['shirt', 'formal', 'henley', 'office', 'kurta'], 0)); if (m?.k.open && u2 < .5) crew.push(dress(u3 > .5 ? ['saree', 'salwar', 'suit'] : MEN, 1)); if (m?.of === 'bus') for (let k = crew.length; k < 5; k++) crew.push(dress(k % 2 ? ['saree', 'salwar', 'suit', 'scarf'] : MEN, k)); }
    const o = { id: FIRST + i, slot: i, flow: true, here: false, ours: false, x: 1e9, y: 0, z: 1e9, h: 0, f: 0, vx: 0, vz: 0, steer: 0, pull: false, horn: false, kind: m ? m.of : f.file, k: m ? m.k : g.kindOf(f.file), cells: null, who: null, gen: -1, heard: 0, l: [], M: new THREE.Matrix4(), crew, inside: true, tilt: 0, nose: 0, roll: 0, y1: null, d: 1e9 };
    if (m) o.real = { m, colour: new THREE.Color(m.colours[Math.floor(f.tint * m.colours.length)]), lean: 0, nose: 0, roll: 0 }; else o.set = { i: { geometry: g.plain(f.file) } };
    o.as = { k: o.k, real: o.real, kind: o.kind, mesh: { matrixWorld: o.M, bar: null } }; return o; // for the seats while it has no shape of its own
  });

  // ---- the pictures: one set for each model and distance
  const sets = [], mine = m => { m.onBeforeShadow = (r, o, c, light) => { m.count = light === sun.shadow.camera ? m.near ?? 1 : 0; }; m.onAfterShadow = () => { m.count = m.all ?? 1; }; return m; }; // the wide shadows are drawn only now and then: what moves is left out of them
  const many = (geo, mat, n, { shadow = true, order = 0, colour = false } = {}) => { const m = mine(new THREE.InstancedMesh(geo, mat, n)); m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; m.count = m.all = m.near = 0; m.visible = false; m.renderOrder = order; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (colour) m.setColorAt(0, new THREE.Color()); scene.add(m); sets.push(m); return m; };
  const shapes = {}; for (const file of Object.keys(KINDS)) { const n = cars.filter(o => modelOf(o) === file).length, m = MODELS.find(m => m.file === file); if (n) shapes[file] = m ? [many(m.geo.lod1, m.dress(m.geo.lod1), n, { colour: true }), many(m.geo.lod2, m.skin, n, { colour: true })] : [many(g.plain(file), g.paint, n)]; }
  const plane = underneath(MODELS[0]), under = many(plane.g, plane.mat, 160, { shadow: false, order: 1 });
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.22, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lamp = many(new THREE.PlaneGeometry(1, 1).rotateY(-Math.PI / 2), shining({ map: glow, add: true }), 700, { shadow: false, order: 3, colour: true }), RED = new THREE.Color(3, .22, .12), AMBER = new THREE.Color(3, 1.3, .1);
  const lampsAt = o => o.lamps ||= o.real ? lampsOf(o.real.m) : [[-o.k.size[0] - .02, .85, -o.k.size[1] * .75], [-o.k.size[0] - .02, .85, o.k.size[1] * .75]];
  // riders farther away: the same figures, holding still, as one shape
  const cloth = p => { const m = new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.folds, alphaTest: .38, roughness: .84, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.mean = { value: p.mean }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float mean;').replace('#include <color_fragment>', '{float top=texture2D(normalMap,vMapUv).b*.9,l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*clamp(l/mean,0.,1.9),top);}').replace('#include <normal_fragment_maps>', '{vec3 k=vec3(texture2D(normalMap,vNormalMapUv).xy*2.-1.,0.);k.z=sqrt(max(.05,1.-dot(k.xy,k.xy)));normal=normalize(tbn*k);}'); }; m.customProgramCacheKey = () => 'riders'; return m; }; // dyed as in characters.js
  const still = {}; function freeze() {
    const bike = cars.find(o => o.real?.m.file === 'splendor'), M = new THREE.Matrix4(); actors.begin();
    for (const [kind, seat] of [...MEN, 'salwar', 'scarf'].map(k => [k, 0]).concat([['saree', 1], ['salwar', 1], ['shirt', 1]])) {
      const a = actors.actor(kind, .4); actors.show(a, M, 5, .05, { seat: ride(bike.as, seat, seat + 1, { speed: 9 }), look: null }); if (a.row < 0) continue; const s = actors.sets[kind][2].m, geo = s.geometry, P = geo.attributes.position, I = geo.attributes.jointI, W = geo.attributes.jointW, N = geo.attributes.normal, p = new Float32Array(P.count * 3), q = new Float32Array(P.count * 3), T = actors.table, at = a.row * actors.bones().Q.length * 3;
      for (let i = 0; i < P.count; i++) for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; const b = at + I.getComponent(i, k) * 12, x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); for (let r = 0; r < 3; r++) { p[i * 3 + r] += w * (T[b + r * 4] * x + T[b + r * 4 + 1] * y + T[b + r * 4 + 2] * z + T[b + r * 4 + 3]); q[i * 3 + r] += w * (T[b + r * 4] * nx + T[b + r * 4 + 1] * ny + T[b + r * 4 + 2] * nz); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(q, 3)); G.setAttribute('uv', geo.attributes.uv); G.setIndex(geo.index); still[kind + seat] = many(G, cloth(a.who), 90, { colour: true }); actors.drop(a);
    }
    actors.begin(); actors.end();
  }
  const seated = (w, i) => still[w.kind + i] || still[(i ? WOMEN.includes(w.kind) || w.kind === 'saree' ? 'salwar' : 'shirt' : WOMEN.includes(w.kind) ? 'salwar' : 'shirt') + i];

  // ---- what is heard, and the moment that is shown
  let off = null, uneven = 0, behind = null, latest = 0, from = '', heardAt = -1e9, shownT = 0;
  function hear(m, source = 'server', now = performance.now()) {
    if (source !== from) { from = source; off = behind = null; uneven = 0; for (const o of cars) if (!o.ours) hide(o); } if (source === 'server') { heardAt = now; here = false; }
    const q = now - m.k; if (source !== 'server') off = q; else { if (off === null || q < off - 2000 || q > off + 5000) { off = q; behind = null; } uneven = Math.max(uneven * .97, q - off); off = q < off ? q : off + (q - off) * .01; } latest = m.k; const L = m.l;
    for (let i = 0; i < L.length; i += 7) {
      const o = cars[L[i]], n = L[i + 1]; if (!o) continue; if (o.ours) { if (o === drive.current() || (o.who || []).some(Boolean) || (n === o.gen && (now - o.since < SILENT || drive.adrift().has(o)))) continue; back(o); }
      if (n !== o.gen || !o.here) { o.l.length = 0; o.gen = n; o.here = true; o.y1 = null; o.tilt = 0; o.inside = true; } o.heard = m.k; o.l.push({ k: m.k, x: L[i + 2], z: L[i + 3], h: L[i + 4], v: L[i + 5], fl: L[i + 6] }); if (o.l.length > 8) o.l.shift();
    }
  }
  function hide(o) { o.here = false; o.l.length = 0; o.x = o.z = 1e9; o.d = 1e9; o.f = 0; if (o.mesh && !o.ours) unshape(o); for (const w of o.crew) if (w.a) { actors.drop(w.a); w.a = null; } }
  function shape(o) { const m = o.real ? drivable(o.real.m, o.real.colour) : new THREE.Group(); if (!o.real) { const i = new THREE.InstancedMesh(o.set.i.geometry, g.paint, 1); i.setMatrixAt(0, new THREE.Matrix4()); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; m.add(i); } m.traverse(q => { if (q.isInstancedMesh) mine(q); }); m.rotation.order = 'YZX'; m.position.set(o.x, o.y, o.z); m.rotation.set(o.tilt, o.h, o.nose); return m; }
  function unshape(o) { scene.remove(o.mesh); o.mesh.traverse(q => { if (q.isInstancedMesh) q.dispose(); }); o.mesh = null; }

  // ---- in other hands
  const walkers = [], near = []; // flowing within 45 m: these can be touched
  /** It is no longer driven by the simulation: pushed, or somebody gets in */
  function part(o) { o.ours = true; o.here = false; o.since = performance.now(); o.told = o.taken = false; const i = near.indexOf(o); if (i >= 0) near.splice(i, 1); }
  /** It drives on */
  function back(o) { drive.give(o); if (o.mesh) unshape(o); o.ours = false; o.x = o.z = 1e9; o.d = 1e9; o.who = null; o.down = 0; o.lies = 0; o.cells = null; o.last = null; o.closing = 0; o.here = false; for (let i = walkers.length; i--;) if (walkers[i].o === o) { actors.drop(walkers[i].a); walkers.splice(i, 1); } }
  /** Pushed or left somewhere, and nobody is near: one of the many again, but it stays there */
  function rests(o, [x, y, z, h, nose, tilt]) { Object.assign(o, { x, y, z, h, nose, tilt }); if (o.real) { o.real.nose = nose; o.real.roll = tilt; } o.lies = tilt; o.M.compose(P.set(x, y, z), Q.setFromEuler(E.set(tilt, h, nose)), ONE); return true; }

  // ---- alone: the simulation runs here
  let clock = 0, due = 0, odd = false, signals = g.signals, drove = null, here = false; const things = [];
  function alone(now, dt) {
    if (!sim) sim = makeTraffic(net, { seed: Math.floor(Math.random() * 1e6) }); if (!here) { here = true; sim.clear(); due = 0; clock = now; drove = null; for (const o of cars) if (o.ours) o.told = false; } clock += dt * 1000; due += dt * 1000; const cur = drive.current(), adrift = drive.adrift();
    while (due >= STEP) {
      due -= STEP; things.length = 0; if (!cur && !g.aloft()) things.push({ x: me.x, z: me.z, h: 0, L: .3, W: .3, v: 0, foot: true });
      for (const o of drive.all) { if (o.flow) { if (o.ours && (o === cur || o === drove || adrift.has(o) || !o.told)) { o.told = true; const p = drive.where(o); if (o === cur) p[7] = drive.state.f; else if (adrift.has(o)) p[7] = 0; sim.take(o.slot, p, o === cur); } } else if ((o.moved || o === cur) && Math.abs(o.x - me.x) + Math.abs(o.z - me.z) < 500) things.push({ x: o.x, z: o.z, h: o.h, L: o.k.size[0], W: o.down ? .46 : o.k.size[1], v: o === cur ? drive.state.f : 0, player: o === cur, loose: o !== cur }); }
      drove = cur; sim.step(STEP / 1000, (clock - due) / 1000, [{ id: 'me', x: me.x, z: me.z }], things); if (odd = !odd) hear({ k: clock - due, l: sim.near(me.x, me.z) }, 'here', now);
    }
  }

  // ---- once per picture: where everybody is
  const E = new THREE.Euler(0, 0, 0, 'YZX'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), F = new THREE.Vector3(); let frame = 0, then = 0;
  function step(now, dt) {
    frame++; if (!linked() || now - heardAt > SILENT) alone(now, dt); if (off === null) return;
    const want = off + (from === 'here' ? 165 : clamp(uneven + 90, 190, 420)), s = Math.min(100, now - then) * .08; then = now; behind = behind === null || Math.abs(want - behind) > 900 ? want : behind + clamp(want - behind, -s, s); const t = shownT = now - behind; near.length = 0;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (const o of cars) {
      if (o.ours) { if (o === drive.current() || (o.who || []).some(Boolean)) { o.taken = true; o.since = now; } else if (drive.adrift().has(o)) o.since = now; o.d = Math.hypot(o.x - cx, o.z - cz, o.y - cy); if (!o.mesh) { if (o.d < FINE) drive.fetch(o); else if (o.d > (o.taken ? 240 : 140) && now - o.since > (o.taken ? 5e4 : 14e3)) back(o); } continue; } // the simulation has forgotten it by now
      if (!o.here) continue; const l = o.l; if (latest - o.heard > 320 && t > o.heard - 40) { hide(o); continue; } while (l.length > 2 && l[1].k <= t) l.shift(); const a = l[0], b = l[1] || a, T = b.k - a.k, u = T ? clamp((t - a.k) / T, 0, 1 + 220 / T) : 0;
      o.x = a.x + (b.x - a.x) * u; o.z = a.z + (b.z - a.z) * u; const turn = wrap(b.h - a.h), v0 = o.f; o.h = a.h + turn * u; o.f = Math.max(0, a.v + (b.v - a.v) * u); o.vx = Math.cos(o.h) * o.f; o.vz = -Math.sin(o.h) * o.f; o.flags = b.fl; o.brake = !!(b.fl & FLAGS.brake); o.horn = !!(b.fl & FLAGS.horn); o.pull = b.v > a.v + .05; o.push = (o.push || 0) + (clamp((o.f - v0) / Math.max(dt, .004), -6, 4) - (o.push || 0)) * Math.min(1, dt * 5);
      const dx = o.x - cx, dz = o.z - cz, w = T ? turn / T * 1000 : 0, bike = o.k.bike; o.d = Math.hypot(dx, dz, o.y - cy); if (o.d < 45) near.push(o);
      if (o.y1 === null || o.d < 18 || (frame + o.slot) % (o.d < 60 ? 3 : o.d < 130 ? 6 : 14) === 0) { const [y, p, r] = drive.ground(o); if (o.y1 === null) { o.y = y; o.nose = p; o.roll = r; } o.y1 = y; o.p1 = p; o.r1 = r; } else o.y1 += Math.sin(o.p1) * o.f * dt; { const k = Math.min(1, dt * 12); o.y += (o.y1 - o.y) * Math.min(1, dt * 18); o.nose += (o.p1 - o.nose) * k; o.roll += (o.r1 - o.roll) * k; } // the ground is felt for less often farther away
      o.tilt += ((bike ? -Math.atan(clamp(o.f * w / 9.8, -.6, .6)) : o.roll + clamp(o.f * w * .008, -.05, .05)) - o.tilt) * Math.min(1, dt * 7); o.steer += ((o.f > .5 ? -clamp(Math.atan(o.k.base * w / o.f), -.55, .55) : o.steer) - o.steer) * Math.min(1, dt * 8);
      const nose = o.nose + (bike ? 0 : clamp(-o.push * .006, -.02, .03)); if (o.real) { o.real.nose = nose; o.real.roll = o.tilt; } o.M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.tilt, o.h, nose)), ONE);
      if (o.d < (o.mesh ? KEEP : FINE)) { if (!o.mesh) { o.mesh = shape(o); scene.add(o.mesh); } o.mesh.position.copy(P); o.mesh.quaternion.copy(Q); o.mesh.updateMatrixWorld(); o.mesh.stop?.(o.brake); o.mesh.turn?.(o.steer, o.f * dt); } else if (o.mesh) unshape(o);
    }
    draw(t); lights.step(t / 1000, dt);
  }
  function put(m, matrix, close) { // those that throw a shadow come first
    let i = m.all; if (i >= m.instanceMatrix.count) return -1; if (close && m.near < i) { const j = m.near; m.getMatrixAt(j, M); m.setMatrixAt(i, M); if (m.instanceColor) { m.getColorAt(j, C); m.setColorAt(i, C); } i = j; } if (close) m.near++; m.all++; m.setMatrixAt(i, matrix); return i;
  }
  const C = new THREE.Color(), C2 = new THREE.Color(), S = new THREE.Matrix4(), B = new THREE.Matrix4(), TURN = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
  function draw(t) {
    for (const m of sets) m.all = m.near = 0; camera.getWorldDirection(F); const c = camera.position, blink = Math.floor(t / 380) % 2;
    for (const o of cars) {
      const left = o.ours && !o.mesh; if (!left && (!o.here || !o.l.length) || o.d > FAR) continue; const ahead = (o.x - c.x) * F.x + (o.y - c.y) * F.y + (o.z - c.z) * F.z; if (o.d > 60 && ahead < o.d * .38) continue; const close = o.d < 72; // behind the viewer
      if (!o.mesh) { const l = shapes[modelOf(o)], m = l[o.d < MIDDLE ? 0 : l.length - 1], i = put(m, o.M, close); if (i >= 0 && o.real) m.setColorAt(i, o.real.colour); if (close) { const u = o.real ? underneath(o.real.m) : { s: [o.k.size[0] * 2.1, 1, o.k.size[1] * 2.35], x: 0 }; put(under, S.makeScale(...u.s).setPosition(u.x, .012, 0).premultiply(o.M), true); } }
      if (left) continue; if (o.k.bike && o.d > CREW && o.d < 260) o.crew.forEach((w, i) => { const m = seated(w, i); if (m) { const j = put(m, S.multiplyMatrices(o.M, TURN), close); if (j >= 0) m.setColorAt(j, C2.copy(w.c).multiplyScalar(.85)); } });
      const side = o.flags & FLAGS.left ? -1 : o.flags & FLAGS.right ? 1 : 0, on = side && blink; if (!(o.brake && !o.mesh) && !on || o.d > 240) continue; const size = (o.k.bike ? .42 : .6) * (1 + o.d * .006), L = lampsAt(o);
      if (o.brake && (!o.mesh || !o.real)) for (const [x, y, z] of L) { const i = put(lamp, S.makeScale(1, size, size).setPosition(x - .05, y, z).premultiply(o.M), true); if (i >= 0) lamp.setColorAt(i, RED); }
      if (on) for (const [x, k] of [[L[0][0] - .06, 1], [o.k.size[0] * .97, .8]]) { const i = put(lamp, S.makeScale(1, size * .8 * k, size * .8 * k).setPosition(x, L[0][1] + (o.k.bike ? .06 : 0), side * (o.k.bike ? .2 : o.k.size[1] * .86)).premultiply(o.M), true); if (i >= 0) lamp.setColorAt(i, AMBER); }
    }
    for (const m of sets) { m.count = m.all; m.visible = m.all > 0; if (m.all) for (const a of [m.instanceMatrix, m.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, m.all * a.itemSize); a.needsUpdate = true; } }
  }

  // ---- the people in it, and those who had to get out
  const frameOf = new THREE.Matrix4();
  const figure = w => { if (!w.a) { w.a = actors.actor(w.kind, .37 + w.c.r * .3); w.a.dye = [w.c.r * .85, w.c.g * .85, w.c.b * .85, .9]; } return w.a; };
  function out(o, thrown) { // everybody off: thrown to the ground, or stepping aside
    o.inside = false; const c = Math.cos(o.h), e = -Math.sin(o.h), near = (me.x - o.x) * -e + (me.z - o.z) * c > 0 ? -1 : 1, sat = o.crew.length; // not where the player stands
    o.crew.forEach((w, i) => { if (!o.k.open && i) return; const s = thrown ? (o.down || 1) : (i % 2 ? -near : near), W = thrown ? .35 : o.k.size[1] + .45, u = thrown ? -.3 * i : .1 - .5 * i, x = o.x + u * c - s * W * e, z = o.z + u * e + s * W * c, a = figure({ kind: w.kind, c: w.c, a: null }), b = thrown ? { vx: o.lastV?.[0] || 0, vz: o.lastV?.[1] || 0 } : { vx: -s * e * 1.2, vz: s * c * 1.2 }; walkers.push({ o, a, x, z, y: g.level(x, z), face: thrown ? o.h - Math.PI / 2 : Math.atan2(-b.vx, -b.vz), fall: thrown ? .25 : -1, t: 0, sat, ...b }); });
  }
  function people(dt) {
    let n = 0; const list = near.length > 24 ? [...near].sort((a, b) => a.d - b.d) : near; // the nearest first, so that the crowd in the picture stays bounded
    for (const o of list) { if (o.d > CREW || !o.l.length) continue; const cap = !o.k.bike && o.d > (o.kind === 'auto' || o.kind === 'bus' ? 32 : 20); if (cap || !o.k.open) continue; const as = o.mesh ? o : o.as, sits = Math.max(1, o.crew.length); seatFrame(as, frameOf); for (const [i, w] of o.crew.entries()) if (n++ < 46) actors.show(figure(w), frameOf, o.d, dt, { seat: ride(as, i, sits, { steer: o.steer, speed: o.f, dt, acc: o.push, keep: w.keep }), look: null }); }
    if (frame % 30 === 0) for (const o of cars) if ((o.d > CREW + 8 || !o.here) && !(o.ours && o.inside)) for (const w of o.crew) if (w.a) { actors.drop(w.a); w.a = null; }
    const cur = drive.current();
    for (const o of cars) { if (!o.ours || !o.inside || !o.mesh) continue; if (o === cur || (o.who || []).some(Boolean)) { out(o, false); continue; } const b = drive.adrift().get(o); if (b) o.lastV = [b.vx * .7, b.vz * .7]; if (o.k.bike && (o.down || Math.abs(o.mesh.rotation.x) > .55)) { out(o, true); continue; } const d = Math.hypot(o.x - camera.position.x, o.z - camera.position.z); if (o.k.open && d < 30) { seatFrame(o, frameOf); o.crew.forEach((w, i) => actors.show(figure(w), frameOf, d, dt, { seat: ride(o, i, o.crew.length, { dt, keep: w.keep }), look: null })); } }
    for (let i = walkers.length; i--;) {
      const w = walkers[i], d = Math.hypot(w.x - camera.position.x, w.z - camera.position.z); w.t += dt; if (d > 75 || w.t > 40) { actors.drop(w.a); walkers.splice(i, 1); continue; } let speed = 0; const go = () => { const x = w.x + w.vx * dt, z = w.z + w.vz * dt; if (g.gap(x, z) > .3 && !g.crossed(w.x, w.z, x, z)) { w.x = x; w.z = z; return true; } w.vx = w.vz = 0; return false; };
      if (w.fall >= 0) { w.fall += dt * (w.fall < 1 ? 1.9 : w.fall < 2 ? .75 : .7); if (w.fall < 1.5) { go(); const k = Math.exp(-dt * 2.4); w.vx *= k; w.vz *= k; } w.y = g.level(w.x, w.z); if (w.fall >= 3) { w.fall = -1; w.t = 0; const c = Math.cos(w.o.h), e = -Math.sin(w.o.h); w.vx = e * 1.2; w.vz = -c * 1.2; w.face = Math.atan2(-w.vx, -w.vz); } else { const [m, seat] = posture(w.fall, w.x, w.y, w.z, w.face); actors.show(w.a, m, d, dt, { seat, look: null }); continue; } }
      if (w.t < 2.4 && (w.vx || w.vz) && go()) speed = 1.2; else { const to = Math.atan2(w.x - w.o.x, w.z - w.o.z); w.face += wrap(to - w.face) * Math.min(1, dt * 3); } w.y += (g.level(w.x, w.z) - w.y) * Math.min(1, dt * 12); // then stands there and looks at the vehicle
      frameOf.compose(P.set(w.x, w.y, w.z), Q.setFromEuler(E.set(0, w.face, 0)), ONE); actors.show(w.a, frameOf, d, dt, { speed, turn: 0, act: w.t > 9 ? 'phone' : 'idle', look: null });
    }
  }

  const crossing = new Set(), spot = (x, z) => Math.round(x / 1.5) * 9000 + Math.round(z / 1.5); for (const n of net.nodes) for (const w of n.ways) w.x.forEach((x, i) => { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) crossing.add(spot(x + a, w.z[i] + b)); }); // the ways across the junctions
  const api = {
    cars, net, near: () => near, hear, step, people, part, rests, shape, lights, walkers, SLOTS,
    /** Joins it to the vehicles one can use */
    join(d, on) { drive = d; linked = on; for (const o of cars) d.all.push(o); freeze(); },
    back, time: () => shownT / 1000, from: () => from, sim: () => sim,
    /** Is this in the way of the traffic? People keep out of it */
    driven: (x, z) => net.under(x, z, 0).some(p => p.d < p.w - (p.r.big === 2 ? .35 : .8)) || crossing.has(spot(x, z)),
    /** A click on the map: takes the signal there away, or puts one up. near: how many metres a click may be off. Gives [the new list or null, what to tell] */
    change(x, z, near) {
      const at = signals.map(([a, b], i) => [Math.hypot(a - x, b - z), i]).sort((a, b) => a[0] - b[0])[0]; if (at && at[0] < Math.max(near, 12)) return [signals.filter((_, i) => i !== at[1]), 'Signal removed'];
      const n = net.nodes.filter(n => !n.gate && n.arms.length > 1).map(n => [Math.hypot(n.x - x, n.z - z), n]).sort((a, b) => a[0] - b[0])[0], round = v => Math.round(v * 10) / 10; let p = null; if (n && n[0] < 34) p = [round(n[1].x), round(n[1].z)]; else { const l = net.under(x, z, Math.max(9, near))[0]; if (l) { const { r, i, t } = l, x0 = r.x[i - 1] + (r.x[i] - r.x[i - 1]) * t, z0 = r.z[i - 1] + (r.z[i] - r.z[i - 1]) * t; p = [round(x0 - Math.sin(r.h[i]) * -(r.w[i] || 2)), round(z0 - Math.cos(r.h[i]) * -(r.w[i] || 2))]; } }
      if (!p) return [null, 'No traffic drives there, so a signal would do nothing']; if (signals.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 34)) return [null, 'There is already a signal at this junction']; return [[...signals, p], 'Signal added'];
    },
    signals(l) { if (!l) return signals; signals = l; net.setSignals(l); lights.build(); return l; },
    /** Once more: figures that hold still, for tests */
    still: () => still,
  };
  api.signals(signals); return api;
}
