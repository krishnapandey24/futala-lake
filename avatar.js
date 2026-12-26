// The players: which body each one has, how it moves on foot and sits in a vehicle, and the names over the heads. The bodies themselves are in characters.js.
import * as THREE from 'three';
import { mount, ride, seatFrame } from './riding.js?007f6083';
import { posture } from './tumble.js?007f6083';
import { LOOKS } from './protocol.js?007f6083';
const PLAYERS = LOOKS.slice(0, 8), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** The body chosen with the account, otherwise by the name: the same name always has the same body, on every computer */
export const bodyOf = (id, look) => { if (LOOKS.includes(look)) return look; let h = 5; for (const c of id || '') h = (h * 33 + c.charCodeAt(0)) >>> 0; return id ? PLAYERS[h % PLAYERS.length] : 'hoodie'; };
const dye = (a, col) => { const c = new THREE.Color(col), g = c.r * .3 + c.g * .59 + c.b * .11; a.dye = [c.r, c.g, c.b].map(v => (g + (v - g) * .8) * .62).concat(.9); };

/** One player's figure. on foot: walk(); in a vehicle: sit() */
function makePlayer(actors, id, col, body) {
  const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), keep = {}; let a, face = null, turn = 0, v = 0, tilt = 0, roll = 0;
  const wear = (i, c, b) => { if (a) actors.drop(a); a = actors.actor(bodyOf(i, b), .37); if (c) dye(a, c); }; wear(id, col, body);
  return {
    wear, drop: () => actors.drop(a),
    /** at: x, y, z; speed in m/s; to: where the head looks [yaw, pitch] in the world; lean: tipped forward (flying) */
    walk(dt, x, y, z, f, speed, to, d, lean = 0) {
      if (face === null) face = f; const w = wrap(f - face) / Math.max(dt, .004), k = Math.min(1, dt * 8), acc = (speed - v) / Math.max(dt, .004); face = f; v = speed; keep.on = null; turn += (w - turn) * k; tilt += (lean - THREE.MathUtils.clamp(acc * .012, -.1, .12) - tilt) * k; roll += (THREE.MathUtils.clamp(turn * speed * .018, -.16, .16) - roll) * k;
      let look = null; if (to) { const u = wrap(to[0] - f); if (Math.abs(u) < 2) look = [u, to[1]]; } M.compose(P.set(x, y, z), Q.setFromEuler(E.set(-tilt, f, roll)), ONE); keep.lean = undefined; actors.show(a, M, d, dt, { speed, turn, look });
    },
    /** In seat i of vehicle o, whose first n seats are taken */
    sit(dt, o, i, n, how, to, d) { face = null; v = 0; let look = null; if (to) { const u = wrap(to[0] - (o.h - Math.PI / 2)); if (Math.abs(u) < 2) look = [u, to[1]]; } actors.show(a, seatFrame(o, M), d, dt, { seat: mount(o, i, ride(o, i, n, { ...how, dt, keep }), dt, keep), look }); },
    /** Thrown off, see tumble.js */
    down(dt, x, y, z, f, k, d) { face = null; v = 0; keep.on = null; const [m, seat] = posture(k, x, y, z, f); actors.show(a, m, d, dt, { seat, look: null }); },
  };
}
/** The own figure. body is an empty place holder that game.js, drive.js, heli.js and firstperson.js move, show and hide; show() puts the person there */
export function makeBody({ scene, camera, actors }) {
  const body = new THREE.Group(), p = makePlayer(actors, null, '#2f5d8a'); let who = null, col = '#2f5d8a', like, wide = null; scene.add(body);
  return {
    body, wear: (c, id = who, look = like) => { if (id !== who || c !== col || look !== like) p.wear(id, c, look); who = id; col = c; like = look; },
    show(dt, { drive, seated, face, speed, look, fall }) { if (!body.visible) { wide = null; return; } const o = drive.current(), d = camera.position.distanceTo(body.position) * .4; if (fall && !o) p.down(dt, body.position.x, body.position.y, body.position.z, fall[1], fall[0], d); else if (o) { if (o.k.open) p.sit(dt, o, drive.seat(), Math.max(seated(o), drive.seat() + 1), { steer: drive.state.steer, speed: drive.state.f, acc: drive.state.acc }, look, d); } else p.walk(dt, body.position.x, body.position.y, body.position.z, face, speed, look, d); },
  };
}

function label(name, col) { // name over the head, seen through walls so that one finds each other
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '600 44px -apple-system,system-ui,sans-serif'; x.font = F; c.width = Math.ceil(x.measureText(name).width) + 74; c.height = 68; x.font = F; x.fillStyle = 'rgba(18,24,26,.72)'; x.beginPath(); x.roundRect(0, 0, c.width, 68, 20); x.fill(); x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(32, 34, 11, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(name, 54, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false })); s.renderOrder = 50; s.center.set(.5, 0); s.wide = c.width / 68; s.visible = false; return s;
}
/** The others */
export function makeAvatars({ scene, camera, actors }) {
  const tags = new Map(), folk = new Map();
  return {
    folk, tags,
    /** list: {id, col, body, x, y, z} and either face, speed[, lean] on foot, or sit: [vehicle, seat, seats taken], or nothing but the name; look: [yaw, pitch]; tag: height of the name over y, false for none */
    show(list, dt) {
      for (const p of list) {
        let f = folk.get(p.id); if (!f || f.col !== p.col || f.body !== p.body) { f?.p.drop(); f = { p: makePlayer(actors, p.id, p.col, p.body), col: p.col, body: p.body }; folk.set(p.id, f); }
        const d = Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z), near = d * camera.fov / 65;
        if (p.sit) { const [o, i, n] = p.sit; f.p.sit(dt, o, i, n, { steer: o.steer || 0, speed: o.f || 0 }, p.look, near); } else if (p.fall >= 0) f.p.down(dt, p.x, p.y, p.z, p.face, p.fall, near); else if (p.speed !== undefined) f.p.walk(dt, p.x, p.y, p.z, p.face, p.speed, p.look, near, p.lean);
        let t = tags.get(p.id); if (!t || t.col !== p.col) { if (t) { scene.remove(t); t.material.map.dispose(); t.material.dispose(); } t = label(p.id, p.col); t.col = p.col; tags.set(p.id, t); scene.add(t); }
        const h = Math.max(.09, d * .028); t.visible = p.tag !== false && d < 900; t.position.set(p.x, p.y + (p.tag || 1.95), p.z); t.scale.set(h * t.wide, h, 1); t.material.opacity = (p.dim ? .5 : 1) * Math.min(1, 1.25 - d / 900);
      }
      for (const [k, t] of tags) if (!list.some(p => p.id === k)) { scene.remove(t); t.material.map.dispose(); t.material.dispose(); tags.delete(k); folk.get(k)?.p.drop(); folk.delete(k); }
    },
  };
}
