// Playing together: joins the server's world to the game. Who is here, where they are, and who sits in which vehicle. Without a server none of this does anything, and the game is played alone.
import * as THREE from 'three';
import { SERVER } from './config.js?876d625d';
import { player, again } from './login.js?876d625d';
import { grant, may, REFUSED, words } from './rights.js?876d625d';
import { MOVING, PUSHED } from './protocol.js?876d625d';
import { FIRST } from './traffic/sim.js?876d625d';
import { connect } from './client.js?876d625d';
import { makeTrack } from './track.js?876d625d';
import { makeAvatars } from './avatar.js?876d625d';
import { modelOf, seatAt, seatsOf } from './seats.js?876d625d';
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, FAST = 80; // m/s: quicker than anything here moves, so it was a jump

/** g: scene, camera, me, drive, heli, say, wear, spread, mode() → 'w' or 'f', face(), yaw(), pitch(), away(), horn(), third(), stays(): where one stands while one watches somebody */
export function makeTogether(g) {
  const { drive, heli, me } = g, all = drive.all, folk = new Map(), avatars = makeAvatars(g), $ = id => document.getElementById(id); let net = null, id = null, state = 'alone', asked = null, was = null, jump = 0, sent = null, stamp = performance.now(), listed = '', due = 0; all.forEach((o, i) => { o.id = i; });
  const H = { heli: true, who: [null], track: makeTrack([3]) }, flow = g.flow, find = v => v === 'heli' ? H : v >= FIRST ? flow?.cars[v - FIRST] : all[v], num = o => o === H ? 'heli' : o.id, model = o => o === H ? 'heli' : modelOf(o), mine = () => heli.on() ? H : drive.current(), poseNow = o => (o === H ? heli.pose() : drive.where(o)).map(r3);
  const world = () => { let h = 7; for (const o of all) h = (h * 31 + Math.round(o.x * 100) * 7 + Math.round(o.z * 100) + o.kind.length) | 0; return `${all.length}.${h}`; }, W = world(); // before anything has moved
  const names = (o, but) => (o.who || []).filter(w => w && w !== but), others = o => names(o, id).length > 0, full = o => names(o, id).length >= (o === H ? 1 : seatsOf(o));

  function read() { // where I am, for the others
    const o = mine(), at = o ? 's' : g.mode(), q = g.stays?.(), p = q ? q.p.map(r2) : [r2(me.x), r2(me.y - (at === 'f' ? 1.62 : 0)), r2(me.z)], t = performance.now(); if (sent && Math.hypot(p[0] - sent.p[0], p[1] - sent.p[1], p[2] - sent.p[2]) > 4 + FAST * (stamp - sent.k) / 1000) jump++; sent = { p, k: stamp };
    const s = { k: Math.round(stamp * 10) / 10, j: jump, m: at, p, f: r2(at === 'f' ? g.yaw() : g.face()), l: q ? [r2(q.yaw), r2(q.pitch)] : [r2(g.yaw()), r2(g.pitch())] }; if (g.away() || t - stamp > 700) { s.a = 1; s.k = Math.round(t); } // no pictures: the window is hidden or the map is open
    if (g.fall?.() >= 0) { s.d = r2(g.fall()); s.f = r2(g.falling()); } const b = drive.told().filter(q => !q.who?.[0] || q.who[0] === id).slice(0, PUSHED); if (b.length) s.b = b.map(q => [q.id, modelOf(q), ...drive.where(q).slice(0, 6).map(r3)]);
    if (o && (o === H || drive.seat() === 0)) { s.c = poseNow(o); if (s.a) s.c[7] = 0; if (g.horn() && o !== H) s.h = 1; } return s;
  }
  // ---- what the server says
  const on = {
    welcome(m) {
      id = m.you; grant(m.can); g.wear(m.col, id, m.look || null); const first = !was0; was0 = true; if (first) g.spread(); folk.clear(); for (const p of m.players) join(p); const cur = mine(), told = new Set();
      for (const c of m.cars) { const o = find(c.v); if (!o) continue; told.add(o); if (o === cur && !c.who.includes(id)) { Object.assign(o, { who: c.who, turns: c.n }); } else seats(c); }
      if (cur && !cur.who?.includes(id)) net.say({ t: 'sit', v: num(cur), m: model(cur), c: poseNow(cur) }); // I got in while the line was down
      if (m.sig) flow?.signals(m.sig); for (const o of [...all, H]) if (!told.has(o) && o !== cur) { if (o.flow) { if (o.ours) flow.back(o); continue; } o.who = o === H ? [null] : null; if (o === H) { if (heli.moved()) heli.home0(); } else if (o.home && o.moved !== false) drive.rest(o, o.home); } list(); g.races().welcome(m.race, first);
    },
    race(m) { g.races().hear(m); }, put({ p }) { g.put(p); }, home({ l }) { home(l.map(find).filter(Boolean)); },
    v(m) { flow?.hear(m); }, sig(m) { flow?.signals(m.l); },
    can(m) { const { more, less } = grant(m.can); g.say([more.length && `You may now: ${words(more)}`, less.length && `You may no longer: ${words(less)}`].filter(Boolean).join('. ')); },
    join(p) { join(p); g.say(`${p.id} joined`); list(); }, left({ id: q }) { folk.delete(q); g.say(`${q} left`); list(); },
    gone({ id: q }) { const p = folk.get(q); if (p) p.gone = true; list(); }, back({ id: q }) { const p = folk.get(q); if (p) p.gone = false; list(); },
    u({ l }) { const now = performance.now(); for (const [q, s] of l) { const p = folk.get(q); if (p) hear(p, s, now); } },
    seats, no({ v, why }) { const o = find(v); if (o && o === mine()) { if (why === 'full' || why === 'moving') g.say(why === 'full' ? 'No other seat is free' : 'Wait until it stands still'); if (!o.who?.includes(id)) leaveNow(o); } else g.say({ full: 'Every seat is taken', moving: 'Wait until it stops', rights: REFUSED, race: 'No helicopter during a race' }[why] || 'You cannot get in now'); asked = null; },
  }; let was0 = false;
  /** Parked vehicles back to where they belong */
  function home(l) { for (const o of l) { if (o === H || o.flow || !o.home || o === drive.current()) continue; o.who = null; o.closing = 0; drive.rest(o, o.home); } }
  const leaveNow = o => { if (o === H) heli.exit(true); else drive.exit(true); };
  function join(p) { folk.set(p.id, { id: p.id, col: p.col, body: p.look, gone: p.gone, track: makeTrack([3]), x: 0, y: 0, z: 0, face: 0 }); if (p.s) hear(folk.get(p.id), p.s, performance.now()); }
  function hear(p, s, now) { p.s = s; if (!s.k) return; p.track.push(s.k, [...s.p, s.f], s.j, now); if (s.c) for (const o of [...drive.held(), H]) if (o.who?.[0] === p.id) { (o.track ||= makeTrack([3])).push(s.k, s.c, s.j, now); o.horn = !!s.h; } if (s.b) shoved(p, s, now); }
  /** Somebody else pushes a parked vehicle: shown like a driven one until it has come to rest */
  function shoved(p, s, now) { for (const [v, , ...c] of s.b) { const o = find(v); if (!o || o === H || o.who?.[0] || o === mine() && drive.seat() === 0 || drive.adrift().has(o)) continue; if (!drive.held().has(o)) { (o.track ||= makeTrack([3])).clear(); drive.hold(o); } o.track.push(s.k, [...c, 0, 0], s.j, now); o.last = [...c, 0, 0]; o.closing = now + 700; } }
  function seats(m) { // who sits where in one vehicle
    const o = find(m.v); if (!o) return; const before = o.who?.[0], cur = mine(), i = m.who.indexOf(id), driver = m.who[0]; o.who = m.who; o.turns = m.n; if (driver !== before) { (o.track ||= makeTrack([3])).clear(); o.horn = false; } o.last = m.c;
    if (i >= 0) { if (cur === o) { if (o !== H && drive.seat() !== i) drive.sit(i); } else if (asked === o) { asked = null; if (o === H) { if (!heli.enter()) net.say({ t: 'leave' }); } else if (cur || !drive.enter(o, i)) net.say({ t: 'leave' }); } else net.say({ t: 'leave' }); } else if (cur === o) { was = null; leaveNow(o); }
    if (o === H) { heli.guest(driver && driver !== id ? true : false, driver ? null : m.c); return; }
    if (m.who.some(Boolean)) { o.closing = 0; if (!(mine() === o && drive.seat() === 0)) drive.hold(o); } else if (drive.held().has(o)) o.closing = performance.now() + 220; else if (mine() !== o && !drive.told().includes(o)) drive.rest(o, m.c); // shown a moment in the past: let it arrive first. What I have just pushed over myself I know better
    drive.reseat(); listed = '';
  }
  // ---- what the player does
  const link = () => net?.live();
  function use() { // E
    if (heli.on()) { heli.exit(); return; } if (drive.current()) { drive.exit(); return; } const o = drive.closest() || (heli.near() ? H : null); if (!o) return; if (o === H && !may('heli')) { g.say(REFUSED); return; } if (o === H && g.races().racing()) { g.say('No helicopter during a race'); return; }
    if (!link()) { if (o === H ? !others(H) : !others(o)) o === H ? heli.enter() : drive.enter(o); return; } if (full(o)) { g.say(o === H ? `${names(o)[0]} is flying it` : 'Every seat is taken'); return; }
    asked = o; net.say({ t: 'sit', v: num(o), m: model(o), c: poseNow(o) });
  }
  function swap() { const o = drive.current(); if (!o) return; if (Math.abs(drive.state.f) > MOVING / 2) { g.say('Wait until it stands still'); return; } if (link()) net.say({ t: 'swap' }); else { g.say('There is nobody to drive you'); } }

  const seated = o => { let n = 0; (o.who || []).forEach((w, i) => { if (w) n = i + 1; }); return n; }, M = new Map(), turn = new THREE.Matrix4().makeRotationY(-Math.PI / 2), T = new THREE.Matrix4();
  function list() { // names in the corner
    const l = state === 'alone' ? [] : [{ id, col: null, note: state === 'lost' ? 'connection lost, trying again' : 'you' }, ...[...folk.values()].map(p => ({ id: p.id, col: p.col, note: p.gone ? 'reconnecting' : p.s?.a ? 'away' : '' }))], t = JSON.stringify(l) + state; if (t === listed) return; listed = t; const box = $('who'); box.replaceChildren(...l.filter(p => p.id).map(p => { const e = document.createElement('li'), i = document.createElement('i'), n = document.createElement('small'); n.textContent = p.note ? ` ${p.note}` : ''; i.style.background = p.col || g.colour(); e.append(p.id, n, i); return e; }));
  }
  return {
    folk, world: W, seated, others, use, swap, home: () => home(all.filter(o => o.moved && !others(o))), net: () => net, state: () => state, self: () => id,
    /** At the first start of the game, once logged in */
    start() {
      if (net || !player.token) return; state = 'joining'; net = connect({ url: SERVER, token: player.token, world: W, read, on: m => on[m.t]?.(m), state(s, why) {
        if (s === 'on') { if (state === 'lost') g.say('Connected again'); state = 'on'; return; } if (s === 'lost') { state = 'lost'; asked = null; list(); g.say('Connection lost. You can go on playing, I keep trying to reconnect'); return; }
        state = 'alone'; asked = null; net = null; folk.clear(); for (const o of [...drive.held()]) drive.rest(o, drive.where(o)); if (heli.guest) heli.guest(false, null); for (const o of all) o.who = null; H.who = [null]; list(); g.races().alone();
        if (why === 'login' || why === 'idle') { g.pause(); again(why === 'idle' ? 'You were away for 15 minutes. Log in to go on.' : 'Please log in again.'); } else g.say({ newer: 'You are now playing in another window. This one goes on alone', full: 'The world is full (10 players). You are playing alone', version: 'The game has been updated. Reload the page to play together' }[why] || 'You are playing alone');
      } });
    },
    /** Before the own step: the vehicles others drive */
    before(now, dt) { for (const o of [...drive.held()]) { if (o.closing && now > o.closing) { o.closing = 0; if (!others(o)) { drive.rest(o, o.last); continue; } } const c = o.track?.at(now) || o.last, w = folk.get(o.who?.[0]); if (c) drive.follow(o, !c[7] || w && !w.gone ? c : [...c.slice(0, 7), 0], dt); } if (H.who[0] && H.who[0] !== id) { const c = H.track.at(now) || H.last; if (c) heli.follow(c); } },
    /** After it: the other players */
    after(now, dt) {
      stamp = now; const cur = mine(); if (was && was !== cur) { if (link()) net.say({ t: 'leave', c: poseNow(was) }); if (was.who) was.who = was.who.map(w => w === id ? null : w); } was = cur; if (state === 'alone') { if (avatars.tags.size) avatars.show([], dt); return; }
      const out = [], sits = new Map(); for (const o of new Set([...drive.held(), ...(drive.current() ? [drive.current()] : []), H])) (o.who || []).forEach((w, i) => { if (w && w !== id) sits.set(w, [o, i]); });
      for (const p of folk.values()) { if (!p.s) continue; const q = sits.get(p.id), v = { id: p.id, col: p.col, body: p.body, dim: p.gone || p.s.a, look: p.s.l };
        if (q) { const [o, i] = q; if (o === H) { const s = heli.state; Object.assign(v, { x: s.x, y: s.y, z: s.z, tag: 6 }); } else { const [x, y, z] = seatAt(o, i, seated(o)); T.makeTranslation(x, y - .93, z).multiply(turn).premultiply(o.mesh.matrixWorld); const m = M.get(p.id) || M.set(p.id, new THREE.Matrix4()).get(p.id); m.copy(T); if (o.k.open) v.sit = [o, i, seated(o)]; const e = m.elements; Object.assign(v, { x: e[12] + e[4] * .9, y: e[13], z: e[14] + e[6] * .9, tag: (o.k.bike ? 1.95 : 1.85) + .26 * i }); if (o === cur && !g.third()) v.tag = false; } p.x = v.x; p.y = v.y; p.z = v.z; p.speed = 0; }
        else { const d = p.track.at(now); if (!d) continue; const real = Math.min(9, Math.hypot(d[0] - p.x, d[2] - p.z) / Math.max(dt, .004)); [p.x, p.y, p.z, p.face] = d; const fly = p.s.m === 'f', go = fly || real < .05 ? 0 : real; p.speed = (p.speed || 0) + (go - (p.speed || 0)) * Math.min(1, dt * 10); Object.assign(v, { x: p.x, y: p.y, z: p.z, face: p.face, speed: p.speed, fall: p.s.d === undefined ? -1 : p.sd = Math.abs(p.s.d - (p.sd ?? 0)) > .8 ? p.s.d : p.sd + (p.s.d - p.sd) * Math.min(1, dt * 9), ...(fly ? { lean: .35 } : {}) }); }
        out.push(v); }
      avatars.show(out, dt); if (now > due) { due = now + 400; list(); }
    },
    /** The line at the bottom beside a vehicle */
    offer(o) { const l = names(o, id), n = seatsOf(o); if (!l.length) return o.k.bike ? `E: ride the ${o.k.name}` : `E: drive the ${o.k.name}`; if (full(o)) return `${o.k.name}: every seat is taken`; const who = o.who[0]; return who ? `E: ride along with ${who} (${n - l.length} of ${n} seats free)` : `E: drive the ${o.k.name}, ${l.join(' and ')} ${l.length > 1 ? 'are' : 'is'} inside`; },
    /** For one who looks over somebody's shoulder (watch.js): the server then sends the traffic there; and where that player is in this picture, o: the vehicle */
    watch(q) { if (link()) net.say({ t: 'watch', id: q }); },
    where(q, now) { const p = folk.get(q); if (!p?.s) return null; for (const o of drive.held()) if (o.mesh && (o.who || []).includes(q)) return { o, x: o.x, y: o.mesh.position.y, z: o.z }; const d = p.track.at(now); return d && { x: d[0], y: d[1], z: d[2], face: d[3] }; },
    key: o => o && (o.who || []).join(), riders: o => names(o, id).length,
    /** For the map */
    people: () => [...folk.values()].filter(p => p.s).map(p => { const c = [...drive.held(), H].find(o => o.who?.[0] === p.id && p.s.c); return { id: p.id, col: p.col, x: c ? p.s.c[0] : p.s.p[0], z: c ? p.s.c[2] : p.s.p[2] }; }),
  };
}
