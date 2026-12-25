// Fewer pieces in the distance, and nothing sent to the graphics chip at the last moment. The picture stays the same.
import * as THREE from 'three';

/** Hand-built places (exact.js) that lie wholly beyond `from` metres show only their large triangles. Those are copied here into one mesh for
 *  each material and stretch of road, instead of a dozen for each place. Returns groups { places: [mesh], far: [mesh], b: box, near }. */
export function farPieces({ scene, detail, span = 1100, thick = .6 }) {
  const roads = new Map(), groups = [];
  for (const d of detail) if (!d.sq && d.place) { const road = d.place.split(',')[0]; if (!roads.has(road)) roads.set(road, new Map()); const l = roads.get(road); if (!l.has(d.place)) l.set(d.place, []); l.get(d.place).push(d); }
  for (const places of roads.values()) {
    const open = []; // stretches of this road, none longer than `span`
    for (const l of places.values()) { const b = new THREE.Box3(); for (const d of l) b.union(d.b);
      let q = open.find(o => { const u = o.b.clone().union(b); return Math.hypot(u.max.x - u.min.x, u.max.z - u.min.z) < span; }); if (!q) open.push(q = { b: new THREE.Box3(), list: [], far: [], near: true }); q.b.union(b); q.list.push(...l); }
    groups.push(...open);
  }
  for (const q of groups) {
    const kinds = new Map(); for (const d of q.list) { d.group = q; if (d.n[3]) (kinds.get(d.m.material) || kinds.set(d.m.material, []).get(d.m.material)).push(d); }
    for (const [mat, l] of kinds) {
      const uv = !!l[0].g.attributes.uv, take = l.map(d => { const ix = d.g.index.array.subarray(0, d.n[3]), to = new Int32Array(d.g.attributes.position.count).fill(-1); let n = 0; for (const i of ix) if (to[i] < 0) to[i] = n++; return { d, ix, to, n }; });
      const V = take.reduce((s, t) => s + t.n, 0), T = take.reduce((s, t) => s + t.ix.length, 0), P = new Float32Array(V * 3), C = new Uint8Array(V * 4), N = new Int8Array(V * 4), U = uv && new Float32Array(V * 2), I = V < 65536 ? new Uint16Array(T) : new Uint32Array(T); let v = 0, t = 0;
      for (const { d, ix, to, n } of take) { const a = d.g.attributes, p = a.position.array, c = a.color.array, m = a.normal.array; for (let i = 0; i < to.length; i++) { const k = to[i]; if (k < 0) continue; const o = v + k; for (let j = 0; j < 3; j++) P[o * 3 + j] = p[i * 3 + j]; for (let j = 0; j < 4; j++) { C[o * 4 + j] = c[i * 4 + j]; N[o * 4 + j] = m[i * 4 + j]; } if (uv) { U[o * 2] = a.uv.array[i * 2]; U[o * 2 + 1] = a.uv.array[i * 2 + 1]; } } for (const i of ix) I[t++] = to[i] + v; v += n; }
      const big = [], small = []; for (let i = 0; i < T; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], e = [[a, b], [b, c], [c, a]].map(([p, q]) => [P[q] - P[p], P[q + 1] - P[p + 1], P[q + 2] - P[p + 2]]), [u, w] = e; (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / Math.max(1e-6, ...e.map(q => Math.hypot(...q))) >= thick ? big : small).push(I[i], I[i + 1], I[i + 2]); } I.set(big); I.set(small, big.length); // the thick ones first: from 900 m only those, the others are far thinner than a dot on the screen
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.name = 'far pieces'; m.userData.n = [T, big.length]; m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); q.far.push(m);
    }
  }
  return groups;
}

/** Sends geometry and pictures of signs to the graphics chip ahead of time, the nearest first and only a little with each picture, so that nothing stops when a street comes into view.
 *  list(): meshes that are or will soon be in use. Call before(), draw, then after(). */
export function sendAhead({ list, bytes = 1.5e6 }) {
  const sent = new WeakSet(), known = new WeakSet(); let queue = [], held = [], rest = 0;
  const watch = m => { const a = m.geometry.attributes.position; if (known.has(a)) return; known.add(a); a.onUpload(() => sent.add(a)); }, open = m => !sent.has(m.geometry.attributes.position), size = m => Object.values(m.geometry.attributes).reduce((s, a) => s + a.array.byteLength, m.geometry.index?.array.byteLength || 0);
  return {
    watch, left: () => queue.length,
    plan() { queue = list().filter(q => open(q.m)).sort((a, b) => a.r - b.r).map(q => q.m); },
    before() {
      if (rest > 0) { rest--; return; } let n = 0;
      while (queue.length && n < bytes && held.length < 12) { const m = queue[0]; if (!open(m)) { queue.shift(); continue; } const picture = !!m.material.map?.isCanvasTexture && m.name.endsWith(' signs'); if (picture && held.length) break; queue.shift(); const d = m.geometry.drawRange; held.push([m, m.visible, m.frustumCulled, d.start, d.count]); if (!m.visible) m.geometry.setDrawRange(0, 0); m.visible = true; m.frustumCulled = false; n += picture ? bytes : size(m); if (picture) rest = 3; } // hidden ones are drawn with no triangles: only sent
    },
    after() { for (const [m, v, f, s, c] of held) { m.visible = v; m.frustumCulled = f; m.geometry.setDrawRange(s, c); } held = []; },
  };
}
