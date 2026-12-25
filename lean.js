// Less work for the graphics chip, the same picture: things standing behind the viewer are left out, wide ground is cut into tiles.
import * as THREE from 'three';

/** Trees, vehicles and objects that share one shape. Each set has them in the order: in view, not in view but able to throw a shadow into it, the rest.
 *  The picture draws the first part, the nearby sun shadows the first two, the wide shadows all. sun: the light with the nearby shadows. */
export function makeLean({ camera, sun, heavy = 100 }) {
  const wide = new THREE.PerspectiveCamera(), F = new THREE.Frustum(), P = new THREE.Matrix4(), S = new THREE.Sphere(), was = { p: new THREE.Vector3(1e9, 0, 0), q: new THREE.Quaternion(), t: new THREE.Vector3(1e9, 0, 0), r: 0, f: 0, a: 0 }, pos = new THREE.Vector3(), quat = new THREE.Quaternion(), right = new THREE.Vector3(), up = new THREE.Vector3(), all = [];
  const SLACK = 7, WAY = 3, LIGHT = 10; // turning (degrees), walking and shadow box (m) that the last sorting still covers
  function sort(s) {
    const n = s.pick.length, A = [], B = [], C = [], e = s.i.geometry.boundingSphere, r = was.r + LIGHT;
    for (const k of s.pick) { const m = s.m[k], a = m.elements, size = Math.max(Math.hypot(a[0], a[1], a[2]), Math.hypot(a[4], a[5], a[6]), Math.hypot(a[8], a[9], a[10])); S.center.copy(e.center).applyMatrix4(m); S.radius = e.radius * size + WAY + 1;
      if (!s.ghost && F.intersectsSphere(S)) A.push(k); else { S.center.sub(was.t); (s.i.castShadow && Math.abs(S.center.dot(right)) < r + S.radius && Math.abs(S.center.dot(up)) < r + S.radius ? B : C).push(k); } }
    let j = 0; for (const l of [A, B, C]) for (const k of l) { if (s.list[k][6]) s.i.setColorAt(j, s.list[k][6]); s.i.setMatrixAt(j++, s.m[k]); }
    s.seen = A.length; s.near = A.length + B.length; s.n = n; s.i.count = n; s.i.visible = n > 0; s.late = false;
    if (n) for (const a of [s.i.instanceMatrix, s.i.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  return {
    /** takes a set over; false if its shape is so simple that sorting costs more than drawing */
    add(s, ghost = false) {
      const g = s.i.geometry; if (!ghost && (g.index ? g.index.count : g.attributes.position.count) / 3 < heavy) return false; if (!g.boundingSphere) g.computeBoundingSphere(); s.pick = []; s.ghost = ghost; s.lean = true; s.seen = s.near = s.n = 0; all.push(s);
      s.i.onBeforeRender = () => { s.i.count = s.seen; }; s.i.onAfterRender = () => { s.i.count = s.n; };
      s.i.onBeforeShadow = (r, o, c, light) => { s.i.count = light === sun.shadow.camera ? s.near : s.n; }; s.i.onAfterShadow = () => { s.i.count = s.n; }; return true;
    },
    /** just before every picture, once the camera is in place */
    look() {
      camera.updateMatrixWorld(); camera.getWorldPosition(pos); camera.getWorldQuaternion(quat); const r = sun.shadow.camera.right, t = sun.target.position;
      const turned = was.f !== camera.fov || was.a !== camera.aspect || was.r !== r || pos.distanceToSquared(was.p) > (WAY * .9) ** 2 || quat.angleTo(was.q) * 57.2958 > SLACK * .9 || t.distanceToSquared(was.t) > (LIGHT * .6) ** 2;
      if (turned) {
        was.f = camera.fov; was.a = camera.aspect; was.r = r; was.p.copy(pos); was.q.copy(quat); was.t.copy(t); const h = Math.tan(camera.fov / 114.5916), d = Math.min(1.5, Math.hypot(Math.atan(h), Math.atan(h * camera.aspect)) + SLACK / 57.2958) - Math.hypot(Math.atan(h), Math.atan(h * camera.aspect));
        wide.near = .05; wide.far = camera.far; const v = Math.min(1.45, Math.atan(h) + d * 1.3), w = Math.min(1.5, Math.atan(h * camera.aspect) + d * 1.3); wide.fov = v * 114.5916; wide.aspect = Math.tan(w) / Math.tan(v); wide.updateProjectionMatrix(); wide.position.copy(pos); wide.quaternion.copy(quat); wide.updateMatrixWorld(true); F.setFromProjectionMatrix(P.multiplyMatrices(wide.projectionMatrix, wide.matrixWorldInverse));
        const z = right.copy(sun.position).sub(t).normalize().clone(); right.set(0, 1, 0).cross(z).normalize(); up.copy(z).cross(right);
      }
      for (const s of all) if (s.late || (turned && s.pick.length)) sort(s);
    },
  };
}
