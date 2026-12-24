// The players: the figure one plays, and those of the others. All others together are six pictures for the graphics card, however many there are.
import * as THREE from 'three';
const DARK = 0x2b3038, SKIN = 0x9a6a4a, HAIR = 0x15110f, SHOE = 0x22201e, SHIRT = 0x2f5d8a, HIP = .9, HIPX = .095, THIGH = .42, SH = 1.39, SHX = .235, UPPER = .29;
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14), ball = (r, a = 24, b = 18) => new THREE.SphereGeometry(r, a, b), rod = (r, a) => cap(r, a - r);
// geometry, colour (null: the shirt), place, scale, turn about x
const TRUNK = () => [[cap(.165, .34), null, [0, 1.2, 0], [1.18, 1, .74]], [cap(.15, .08), DARK, [0, .93, 0], [1.1, 1, .8]], [cap(.055, .06), SKIN, [0, 1.49, 0]], [ball(.108), SKIN, [0, 1.64, 0], [.92, 1.16, 1]], [new THREE.SphereGeometry(.116, 24, 14, 0, 6.3, 0, 1.75), HAIR, [0, 1.665, .012], [.95, 1.12, 1.03], .28]];
const LIMB = { thigh: () => [[rod(.078, THIGH), DARK, [0, -THIGH / 2, 0]]], shank: () => [[rod(.078 * .82, .4 - .078 + .078 * .82), DARK, [0, -.2, 0]], [cap(.048, .15), SHOE, [0, -.42, -.06], [1, 1, 1], Math.PI / 2]], upper: () => [[rod(.05, UPPER), null, [0, -UPPER / 2, 0]]], fore: () => [[cap(.05 * .82, .25 - .05), SKIN, [0, -.125, 0]], [ball(.045, 12, 10), SKIN, [0, -.27, 0]]] };

/** The own figure: moved by game.js (walking), drive.js (sitting) and firstperson.js */
export function makeBody(scene) {
  const body = new THREE.Group(), parts = {}, shirts = [], add = (list, to) => { for (const [g, c, p, s, t] of list) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c ?? SHIRT, roughness: .8 })); m.position.set(...p); if (s) m.scale.set(...s); if (t) m.rotation.x = t; m.castShadow = true; to.add(m); if (c === null) shirts.push(m); } };
  const limb = (x, y, a, up, low) => { const j = new THREE.Group(), k = new THREE.Group(); j.position.set(x, y, 0); body.add(j); add(up(), j); k.position.y = -a; j.add(k); add(low(), k); return [j, k]; };
  add(TRUNK(), body); for (const [n, s] of [['l', -1], ['r', 1]]) parts[n] = limb(s * HIPX, HIP, THIGH, LIMB.thigh, LIMB.shank); for (const [n, s] of [['la', -1], ['ra', 1]]) parts[n] = limb(s * SHX, SH, UPPER, LIMB.upper, LIMB.fore);
  scene.add(body); return { body, parts, wear: c => { for (const m of shirts) m.material.color.set(c); } };
}
/** Bends arms and legs of the own figure as seats.js says */
export function bend(parts, [leg, apart, knee, arm, elbow, out]) { parts.l[0].rotation.set(leg, 0, -apart); parts.r[0].rotation.set(leg, 0, apart); parts.l[1].rotation.x = parts.r[1].rotation.x = knee; parts.la[0].rotation.set(arm, 0, -out); parts.ra[0].rotation.set(arm, 0, out); parts.la[1].rotation.x = parts.ra[1].rotation.x = elbow; }

function melt(list, shirt) { // several shapes as one, colours in the corners; shirt: only the pieces that take the player's colour, or only the others
  const P = [], N = [], K = [], M = new THREE.Matrix4(), c = new THREE.Color(); for (const [g, col, p, s, t] of list) { if ((col === null) !== shirt) continue; M.compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(t || 0, 0, 0)), new THREE.Vector3(...(s || [1, 1, 1]))); const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(M); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); c.set(col ?? 0xffffff); for (let i = 0; i < q.attributes.position.count; i++) K.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
function label(name, col) { // name over the head, seen through walls so that one finds each other
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = '600 44px -apple-system,system-ui,sans-serif'; x.font = F; c.width = Math.ceil(x.measureText(name).width) + 74; c.height = 68; x.font = F; x.fillStyle = 'rgba(18,24,26,.72)'; x.beginPath(); x.roundRect(0, 0, c.width, 68, 20); x.fill(); x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(32, 34, 11, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(name, 54, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false })); s.renderOrder = 50; s.center.set(.5, 0); s.wide = c.width / 68; s.visible = false; return s;
}
export function makeAvatars({ scene, camera }, most = 10) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), set = (g, n, dyed) => { const m = new THREE.InstancedMesh(g, mat, most * n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; if (dyed) m.setColorAt(0, new THREE.Color()); scene.add(m); return m; };
  const S = { shirt: set(melt(TRUNK(), true), 1, true), trunk: set(melt(TRUNK(), false), 1), thigh: set(melt(LIMB.thigh(), false), 2), shank: set(melt(LIMB.shank(), false), 2), upper: set(melt(LIMB.upper(), true), 2, true), fore: set(melt(LIMB.fore(), false), 2) }, tags = new Map();
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), J = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const joint = (from, x, y, rx, rz, to) => { J.makeRotationFromEuler(E.set(rx, 0, rz)); J.setPosition(x, y, 0); return to.multiplyMatrices(from, J); };
  /** l, r: thigh and knee of each side; a, b: the arms */
  function put(n, M, colour, { l, r, a, b, apart = 0, out = .09 }) {
    col.set(colour); S.shirt.setMatrixAt(n, M); S.shirt.setColorAt(n, col); S.trunk.setMatrixAt(n, M);
    for (const [i, s, q] of [[0, -1, l], [1, 1, r]]) { S.thigh.setMatrixAt(n * 2 + i, joint(M, s * HIPX, HIP, q[0], s * apart, A)); S.shank.setMatrixAt(n * 2 + i, joint(A, 0, -THIGH, q[1], 0, B)); }
    for (const [i, s, q] of [[0, -1, a], [1, 1, b]]) { S.upper.setMatrixAt(n * 2 + i, joint(M, s * SHX, SH, q[0], s * out, A)); S.upper.setColorAt(n * 2 + i, col); S.fore.setMatrixAt(n * 2 + i, joint(A, 0, -UPPER, q[1], 0, B)); }
  }
  const M = new THREE.Matrix4();
  return {
    sets: S, tags,
    /** list: {id, col, x, y, z, face, phase, amount, run} on foot, or {id, col, sit: {matrix, pose}}, or nothing but a name at {x, y, z}; tag: height of the name over y, false for none */
    show(list) {
      let n = 0; for (const p of list) {
        if (p.sit) { const [leg, apart, knee, arm, elbow, out] = p.sit.pose; put(n++, p.sit.matrix, p.col, { l: [leg, knee], r: [leg, knee], a: [arm, elbow], b: [arm, elbow], apart, out }); }
        else if (p.phase !== undefined) { const { phase: f, amount: g, run } = p, sw = Math.sin(f), k = g * (.46 + run * .42), low = v => -g * (.12 + (.55 + run * .75) * Math.max(0, v)), e = .18 + run * 1.25; // the same steps as the own figure in game.js
          M.compose(P.set(p.x, p.y + Math.abs(Math.cos(f)) * g * (.025 + run * .03) - .02, p.z), Q.setFromEuler(E.set(-(p.lean ?? run * .12), p.face, 0, 'YXZ')), ONE); E.order = 'XYZ'; put(n++, M, p.col, { l: [sw * k, low(Math.cos(f))], r: [-sw * k, low(-Math.cos(f))], a: [-sw * k * .85, e], b: [sw * k * .85, e] }); }
        let t = tags.get(p.id); if (!t || t.col !== p.col) { if (t) { scene.remove(t); t.material.map.dispose(); t.material.dispose(); } t = label(p.id, p.col); t.col = p.col; tags.set(p.id, t); scene.add(t); }
        const d = Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z), h = Math.max(.2, d * .028); t.visible = p.tag !== false && d < 900; t.position.set(p.x, p.y + (p.tag || 1.95), p.z); t.scale.set(h * t.wide, h, 1); t.material.opacity = (p.dim ? .5 : 1) * Math.min(1, 1.25 - d / 900);
      }
      for (const [k, t] of tags) if (!list.some(p => p.id === k)) { scene.remove(t); t.material.map.dispose(); t.material.dispose(); tags.delete(k); }
      for (const [k, m] of Object.entries(S)) { m.count = n * (k === 'shirt' || k === 'trunk' ? 1 : 2); m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    },
  };
}
