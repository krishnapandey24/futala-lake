// Watching the others: whoever has arrived (or is not in the race) looks over the shoulder of one who is still on the way, and changes from one to the next.
// Everything that is only drawn near the player follows `me`, so `me` goes along with the one who is watched; for everybody else one keeps standing where one was (stays()).
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LINGER = 3500; // ms one goes on looking at somebody who has just arrived

/** g: me, camera, body, face(), yaw(), pitch(), idle(): seconds since the mouse moved, wall(x, z), H(x, z), team(), races(), busy(): why it is not possible now, or nothing; seated(): in a vehicle oneself; out(): on one's own feet; moved(): somewhere else at once; say, tip() */
export function makeWatch(g) {
  const { me, camera, body } = g; let id = null, home = null, fresh = true, gone = 0, back = 4, high = 1.6; const list = () => g.races().watchable();
  function pick(q) { if (q === id) return; id = q; fresh = true; gone = 0; g.team().watch(q); }
  /** The first who is still racing, or a certain one */
  function start(q) {
    const l = list(); if (!l.length) return; q = l.includes(q) ? q : l[0]; if (id) { pick(q); return; } const why = g.busy(); if (why) { g.say(why); return; }
    g.out(); home = { p: [me.x, me.y, me.z], face: g.face(), yaw: g.yaw(), pitch: g.pitch() }; document.body.classList.add('watching'); g.races().quiet(); pick(q); g.tip();
  }
  function next(by) { const l = list(); if (!id || !l.length) return; const i = l.indexOf(id); pick(l[i < 0 ? 0 : (i + by + l.length) % l.length]); }
  /** stay: do not go back to where one was, because one is put somewhere else */
  function stop(stay = false) {
    if (!id) return; id = null; document.body.classList.remove('watching'); g.team().watch(null); camera.fov = 65; camera.updateProjectionMatrix(); if (!stay) { me.set(...home.p); g.yaw(home.yaw); g.pitch(home.pitch); } home = null; g.moved(); g.tip();
  }
  function step(dt, now) {
    if (g.team().state() !== 'on') { stop(); return; } if (g.seated()) g.out(); /* asked for a seat just before */ const l = list(); if (l.includes(id)) gone = 0; else if (!gone) gone = now + LINGER; else if (now > gone) { if (l.length) pick(l[0]); else { stop(); return; } }
    const p = g.team().where(id, now); body.position.set(...home.p); body.rotation.set(0, home.face, 0); body.visible = true; if (!p) return; const o = p.o, ahead = o ? o.h - Math.PI / 2 + (o.f < -1 ? Math.PI : 0) : p.face, sp = o ? Math.abs(o.f || 0) : 0; // one's own figure stays to be seen
    if (Math.hypot(p.x - me.x, p.z - me.z) > 40) g.moved(); me.set(p.x, p.y, p.z); const far0 = o ? o.k.cam[0] + Math.min(1.6, sp * .05) : 3.8, up = o ? o.k.cam[1] : 1.78, tilt = o ? -.14 : -.06;
    if (fresh) { g.yaw(ahead); g.pitch(tilt); back = far0; high = up; fresh = false; } else if (g.idle() > 1.1) { const t = Math.min(1, dt * 3.2); g.yaw(g.yaw() + wrap(ahead - g.yaw()) * t); g.pitch(g.pitch() + (tilt - g.pitch()) * t); }
    const yaw = g.yaw(), pitch = g.pitch(), cp = Math.cos(pitch), lx = -Math.sin(yaw) * cp, ly = Math.sin(pitch), lz = -Math.cos(yaw) * cp; let far = far0; for (let d = .6; d <= far; d += .25) if (g.wall(p.x - lx * d, p.z - lz * d)) { far = Math.max(1.2, d - .35); break; }
    back = far < back ? far : back + (far - back) * Math.min(1, dt * 3); high += (up - high) * Math.min(1, dt * 4); const x = p.x - lx * back, z = p.z - lz * back; camera.position.set(x, Math.max(p.y + high - ly * back, g.H(x, z) + .35), z); camera.up.set(0, 1, 0); camera.lookAt(camera.position.x + lx, camera.position.y + ly, camera.position.z + lz);
    const fov = 65 + Math.min(12, sp * .4); if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * clamp(dt * 4, 0, 1); camera.updateProjectionMatrix(); }
  }
  return { start, next, stop, step, on: () => !!id, who: () => id, stays: () => id ? home : null };
}
