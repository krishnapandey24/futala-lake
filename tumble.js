// Thrown off a two-wheeler: through the air, along the ground, a moment lying there, up again. The whole posture hangs on one number d, so that the others see the same:
// 0 to 1 in the air, 1 to 2 on the ground, 2 to 3 getting up
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HIP = .93;
// at d: how far tipped forward, height of the hips, left and right hand, left and right foot (right +x, up +y, forward -z, from the ground under the hips)
const KEYS = [
  [0, .35, .95, [-.28, 1.12, -.5], [.28, 1.12, -.5], [-.18, .32, .05], [.18, .32, .05]],
  [.45, 1.1, .8, [-.34, .95, -.9], [.3, 1.05, -.92], [-.2, .72, .7], [.22, .5, .72]],
  [1, 1.5, .15, [-.36, .07, -.84], [.38, .07, -.78], [-.22, .11, .8], [.2, .11, .82]],
  [1.7, 1.5, .14, [-.38, .06, -.72], [.36, .06, -.62], [-.2, .10, .82], [.2, .10, .8]],
  [2.0, 1.42, .17, [-.34, .06, -.55], [.34, .06, -.52], [-.18, .10, .74], [.18, .10, .74]],
  [2.38, 1.2, .5, [-.24, .07, -.6], [.24, .07, -.58], [-.14, .10, .42], [.14, .10, .42]],
  [2.7, .72, .56, [-.2, .42, -.5], [.24, .12, -.5], [-.14, .10, -.22], [.14, .11, .34]],
  [3, .05, HIP, [-.29, .82, -.04], [.29, .82, -.04], [-.1, .1, 0], [.1, .1, .02]],
];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
/** Posture at d for characters.js: [where the figure's frame is, how it holds itself] */
export function posture(d, x, y, z, face) {
  d = clamp(d, 0, 3); let i = 0; while (i < KEYS.length - 2 && d > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], u = clamp((d - a[0]) / (b[0] - a[0]), 0, 1), t = u * u * (3 - 2 * u), mix = (p, q) => p + (q - p) * t, tip = mix(a[1], b[1]), h = mix(a[2], b[2]), c = Math.cos(tip), s = Math.sin(tip);
  const turned = p => [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c], own = k => { const q = turned([0, 1, 2].map(j => mix(a[k][j], b[k][j]) - (j === 1 ? h : 0))); q[1] += HIP; return q; };
  M.makeTranslation(0, -HIP, 0).premultiply(new THREE.Matrix4().compose(P.set(x, y + h, z), Q.setFromEuler(E.set(-tip, face, 0)), ONE));
  return [M, { hip: [0, HIP, 0], lean: .05, feet: [own(5), own(6)].map(f => [...f, tip > 1 ? -.9 : .1]), knee: .2, kneeUp: .05, hands: [3, 4].map((k, j) => ({ at: own(k), thumb: turned([j ? -1 : 1, .15, -.5]) })) }];
}

/** g: what falling needs from the game (see game.js) */
export function makeTumble(g) {
  const { me, body, camera } = g, from = new THREE.Vector3(), to = new THREE.Vector3(), tgt = new THREE.Vector3(); let t = null, d = 0, blend = 0, far = 4;
  function stop() { if (!t) return; const f = t.face, x = me.x, z = me.z; t = null; for (let i = 0; i < 4; i++) g.shove(me, true); if (g.crossed(x, z, me.x, me.z) && !g.free(me.x, me.z)) { me.x = x; me.z = z; } /* never inside a vehicle that came to rest here */ me.y = g.level(me.x, me.z); g.up(f); }
  return {
    on: () => !!t, stop, at: () => t ? d : -1, face: () => t.face,
    /** s: x, y, z where the rider sat, up: height over the ground, vx, vz speed, face, x0, z0 a free place */
    start(s) { const v = Math.hypot(s.vx, s.vz); t = { ...s, vy: s.over ? 3.9 : clamp(1 + v * .16, 1, 3), h: s.up, lie: 0, ground: false }; d = 0; me.set(s.x, s.y, s.z); if (g.crossed(s.x0, s.z0, me.x, me.z)) { me.x = s.x0; me.z = s.z0; } from.copy(camera.position); blend = 1; far = 4; if (v > 2) t.want = Math.atan2(-s.vx, -s.vz); },
    step(dt) {
      if (!t) return; const v = Math.hypot(t.vx, t.vz), n = Math.max(1, Math.ceil(v * dt / .12)); if (t.want !== undefined) { const w = Math.atan2(Math.sin(t.want - t.face), Math.cos(t.want - t.face)); t.face += w * Math.min(1, dt * 5); }
      if (v > .02 && d < 2) for (let i = 0; i < n; i++) { const x = me.x, z = me.z; me.x += t.vx * dt / n; me.z += t.vz * dt / n; if (t.over && !t.ground) { if (g.walled(x, z, me.x, me.z)) { me.x = x; me.z = z; t.vx *= -.2; t.vz *= -.2; break; } g.keepIn(me); continue; } const ax = me.x, az = me.z; g.push(me); g.shove(me); g.keepIn(me); const q = Math.hypot(me.x - ax, me.z - az); if (q > .002) { t.vx *= .7; t.vz *= .7; } if (g.crossed(x, z, me.x, me.z) || g.gap(me.x, me.z) < .16) { me.x = x; me.z = z; t.vx *= -.2; t.vz *= -.2; break; } }
      const floor = g.level(me.x, me.z); if (!t.ground) { t.vy -= 9.8 * dt; t.h += t.vy * dt; d = Math.min(1, d + dt * (t.over ? 1.05 : 1.9)); if (t.h <= 0) { t.h = 0; t.ground = true; if (t.over) for (let i = 0; i < 4; i++) g.shove(me, true); } me.y = floor + t.h; }
      else { me.y += (floor - me.y) * Math.min(1, dt * 14); if (d < 1) d = Math.min(1, d + dt * 4.5); else if (d < 2) { const k = Math.min(1, 6.5 * dt / Math.max(.01, v)); t.vx -= t.vx * k; t.vz -= t.vz * k; if (v < .5) d += dt / (t.lie = .8); } else { t.vx = t.vz = 0; d += dt / 1.35; if (d >= 3) return stop(); } }
      body.position.copy(me); body.visible = true;
      const yaw = g.yaw(), pitch = Math.min(-.12, g.pitch()), cp = Math.cos(pitch), lx = -Math.sin(yaw) * cp, ly = Math.sin(pitch), lz = -Math.cos(yaw) * cp; let r = 4; for (let k = .5; k <= 4; k += .25) if (g.wall(me.x - lx * k, me.z - lz * k)) { r = Math.max(.9, k - .3); break; } far += (r - far) * Math.min(1, dt * (r < far ? 15 : 3)); const h = me.y + 1 + (d > 2 ? (d - 2) * .5 : 0);
      to.set(me.x - lx * far, Math.max(g.level(me.x - lx * far, me.z - lz * far) + .35, h - ly * far), me.z - lz * far); if (blend > 0) { blend = Math.max(0, blend - dt * 1.8); to.lerp(from, blend * blend * (3 - 2 * blend)); } camera.position.copy(to); camera.up.set(0, 1, 0); tgt.set(to.x + lx, to.y + ly, to.z + lz); camera.lookAt(tgt); if (Math.abs(camera.fov - 65) > .1) { camera.fov += (65 - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
    },
  };
}
