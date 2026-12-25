// What stands completely behind houses and trees is not drawn. The graphics chip itself says what that is: after every picture it is asked,
// for a box round each group of still things, whether any dot of the box would show. The answer comes one or two pictures later, so the boxes are
// larger than the things (more so the faster the viewer moves), and whatever is in doubt is drawn. Shadows are not touched.
import * as THREE from 'three';

export function makeHidden({ renderer, scene, camera, size = 240 }) {
  const gl = renderer.getContext(), groups = [], byKey = new Map(), boxes = new THREE.Scene(), cube = new THREE.BoxGeometry(1, 1, 1), F = new THREE.Frustum(), P = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), last = new THREE.Vector3(1e9, 0, 0), B = new THREE.Box3(), S = new THREE.Sphere();
  const ask = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  let off = [], quick = 0, rush = false, then = performance.now(), pace = 0, rise = 0, frame = 0, on = true, lag = 0; boxes.matrixWorldAutoUpdate = false;
  const shadows = renderer.shadowMap, plain = shadows.render; if (typeof plain !== 'function') throw new Error('three.js changed: hidden.js needs a look');
  shadows.render = function (...a) { back(); return plain.apply(this, a); }; // by now it is settled what the picture shows; shadows need everything again
  function back() { for (const m of off) m.visible = true; off = []; }
  const inside = b => { for (let i = 0; i < 4; i++) { const p = F.planes[i], x = p.normal.x > 0 ? b.min.x : b.max.x, y = p.normal.y > 0 ? b.min.y : b.max.y, z = p.normal.z > 0 ? b.min.z : b.max.z; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < 0) return false; } return true; };
  return {
    /** m: a mesh that never moves, b: its box; things with the same key are asked about together */
    add(m, b, key) {
      const w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); if (w > 1200) return; const k = `${key ?? ''}|${Math.floor((b.min.x + b.max.x) / 2 / size)},${Math.floor((b.min.z + b.max.z) / 2 / size)}|${w > size * 1.5}`; let q = byKey.get(k);
      if (!q) { const c = new THREE.Mesh(cube, ask); c.frustumCulled = false; c.matrixAutoUpdate = false; q = { n: groups.length, b: new THREE.Box3(), l: [], c, q: null, asked: false, gone: false, at: new THREE.Vector3(), way: new THREE.Quaternion(), frame: -9, whole: false }; c.onBeforeRender = () => gl.beginQuery(gl.ANY_SAMPLES_PASSED, q.q); c.onAfterRender = () => { gl.endQuery(gl.ANY_SAMPLES_PASSED); }; byKey.set(k, q); groups.push(q); }
      q.b.union(b); q.l.push(m);
    },
    /** before the picture: reads the answers that have come and leaves out what is hidden */
    before() {
      frame++; camera.updateMatrixWorld(); camera.getWorldPosition(pos); camera.getWorldQuaternion(quat); const d = Math.min(3, pos.distanceTo(last)), now = performance.now(), gap = Math.max(1, now - then); then = now; if (d < 3) quick += (d / gap * 1000 - quick) * Math.min(1, gap / 250); if (quick > 11) rush = true; else if (quick < 8) rush = false; // m/s: riding fast, the boxes must be so large that asking costs more time than it saves (measured), so everything is drawn
      pace = Math.max(d, pace * .9); rise = Math.max(Math.min(3, Math.abs(pos.y - last.y)), rise * .9); last.copy(pos); if (!on || rush) return;
      for (const q of groups) {
        if (q.asked && frame - q.frame2 > lag && gl.getQueryParameter(q.q, gl.QUERY_RESULT_AVAILABLE)) { q.asked = false; q.gone = !gl.getQueryParameter(q.q, gl.QUERY_RESULT); q.at.copy(q.at2); q.way.copy(q.way2); q.frame = q.frame2; q.whole = q.whole2; q.slack = q.slack2; }
        if (!q.gone || frame - q.frame > 6 || pos.distanceTo(q.at) > q.slack || (!q.whole && quat.angleTo(q.way) > .004)) continue;
        for (const m of q.l) if (m.visible && m.frustumCulled) { m.visible = false; off.push(m); } // pieces on their way to the chip (far.js) are left alone
      }
    },
    /** after the picture, while its depth is still there: asks again */
    after() {
      back(); if (!on || rush) return; F.setFromProjectionMatrix(P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); boxes.clear(); const turn = .03 + Math.min(.4, pace * .5);
      for (const q of groups) {
        if (q.asked || !q.l.some(m => m.visible)) { if (!q.asked) q.gone = false; continue; } if (!F.intersectsBox(q.b)) { q.gone = false; continue; }
        const r = q.b.distanceToPoint(pos), g = 3 + pace * 3 + r * turn, h = 1 + pace + rise * 6 + r * (turn * .25 + Math.min(.6, rise * 1.5)); B.copy(q.b); B.min.x -= g; B.max.x += g; B.min.z -= g; B.max.z += g; B.min.y -= h; B.max.y += h; if (B.distanceToPoint(pos) < 1) { q.gone = false; continue; }
        if ((frame + q.n) % (q.gone ? 2 : 4)) continue; // in turns; what shows less often
        q.q ??= gl.createQuery(); (q.at2 ??= new THREE.Vector3()).copy(pos); (q.way2 ??= new THREE.Quaternion()).copy(quat); q.frame2 = frame; q.whole2 = inside(B); q.slack2 = .15 + pace * 4; q.asked = true; B.getCenter(q.c.position); B.getSize(q.c.scale); q.c.updateMatrix(); q.c.matrixWorld.copy(q.c.matrix); boxes.children.push(q.c);
      }
      if (!boxes.children.length) return; const a = renderer.autoClear, i = renderer.info.autoReset; renderer.autoClear = false; renderer.info.autoReset = false; const u = shadows.autoUpdate; renderer.render(boxes, camera); renderer.autoClear = a; renderer.info.autoReset = i; boxes.children.length = 0;
    },
    get on() { return on; }, set on(v) { on = v; for (const q of groups) q.gone = false; },
    get rush() { return rush; },
    set lag(v) { lag = v; }, // for tests: answers that come this many pictures later
    stats: () => ({ groups: groups.length, gone: groups.filter(q => q.gone).length, asked: groups.filter(q => q.asked).length, meshes: groups.reduce((s, q) => s + (q.gone ? q.l.filter(m => m.visible).length : 0), 0) }),
  };
}
