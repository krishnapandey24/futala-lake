// First person: your own arms, body and legs, hands on the real handlebar or wheel, and a simple cabin for vehicles whose model has none.
// The body's own frame: right is +x, up is +y, forward is -z, as the figure in game.js. A vehicle's frame: nose +x, up +y, right +z.
import * as THREE from 'three';
import { onlyShadow } from './vehicles.js?007f6083';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const SKIN = 0x9a6a4a, SHIRT = 0x2f5d8a, CLOTH = 0x2b3038, SHOE = 0x22201e; // the same as the figure seen in third person (game.js)

// Skin, cloth and dashboards are seen from very near: the scattered dots that soften the shadows elsewhere (look.js) would show, so here they stand still
const still = m => { m.onBeforeCompile = s => { const k = THREE.ShaderChunk, calm = t => t.replaceAll(/interleavedGradientNoise\( gl_FragCoord\.xy \)/g, '.3'); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', () => calm(k.lights_fragment_begin)).replace('#include <shadowmap_pars_fragment>', () => calm(k.shadowmap_pars_fragment)); }; m.customProgramCacheKey = () => 'near'; return m; };

// ------------------------------------------------------------- soft shapes: rounded pieces that flow into each other, turned into triangles
// prims: [ax, ay, az, bx, by, bz, ra, rb, flow]; the surface is found on a grid of `h` metres
function blob(prims, h, colour, bump) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of prims) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a] - p[6], p[a + 3] - p[7]); hi[a] = Math.max(hi[a], p[a] + p[6], p[a + 3] + p[7]); }
  const n = lo.map((v, a) => Math.ceil((hi[a] - v) / h) + 5), o = lo.map(v => v - h * 2), [nx, ny, nz] = n;
  const at = (x, y, z) => { let d = 1; for (const [ax, ay, az, bx, by, bz, ra, rb, k] of prims) { const ux = bx - ax, uy = by - ay, uz = bz - az, l = ux * ux + uy * uy + uz * uz, t = l ? clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / l, 0, 1) : 0, q = Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) - ra - (rb - ra) * t; if (d - q > k) d = q; else if (q - d < k) { const w = .5 + .5 * (d - q) / k; d = mix(d, q, w) - k * w * (1 - w); } } return bump ? d + bump(x, y, z) : d; };
  const F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = []; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let l = 0, i = j * nx + k * nx * ny; l < nx;) { const f = at(o[0] + l * h, o[1] + j * h, o[2] + k * h); let m = Math.max(1, Math.floor(Math.abs(f) / h - 1.5)); for (; m && l < nx; m--, l++) F[i++] = f; } // far from the surface several cells at once
  const S = [1, nx, nx * ny], C = [0, 1, nx, nx + 1, S[2], S[2] + 1, S[2] + nx, S[2] + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let l = 0; l < nx - 1; l++) { const i = l + j * nx + k * S[2]; let m = 0; for (let c = 0; c < 8; c++) if (F[i + C[c]] < 0) m |= 1 << c; if (!m || m === 255) continue; let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const f = F[i + C[a]], t = f / (f - F[i + C[b]]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); q++; } id[i] = P.length / 3; P.push(o[0] + (l + x / q) * h, o[1] + (j + y / q) * h, o[2] + (k + z / q) * h); }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let l = 1; l < nx - 1; l++) { const i = l + j * nx + k * S[2], f = F[i] < 0; for (let a = 0; a < 3; a++) if (f !== F[i + S[a]] < 0) { const u = S[(a + 1) % 3], w = S[(a + 2) % 3], q = [id[i], id[i - u], id[i - u - w], id[i - w]]; if (!f) q.reverse(); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const N = new Float32Array(P.length), K = new Float32Array(P.length), c = new THREE.Color(), e = h * .5;
  for (let i = 0; i < P.length; i += 3) { let nor; for (let r = 0; r < 2; r++) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], g = V(at(x + e, y, z) - at(x - e, y, z), at(x, y + e, z) - at(x, y - e, z), at(x, y, z + e) - at(x, y, z - e)), d = clamp(at(x, y, z), -h, h); nor = g.normalize(); if (!r) { P[i] -= nor.x * d; P[i + 1] -= nor.y * d; P[i + 2] -= nor.z * d; } }
    N.set([nor.x, nor.y, nor.z], i); colour(c, P[i], P[i + 1], P[i + 2], nor); K.set([c.r, c.g, c.b], i); }
  return shape(P, N, K, I);
}
function shape(P, N, K, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; }
const mirrored = g => { const m = g.clone(), p = m.attributes.position, n = m.attributes.normal, I = Array.from(m.index.array); for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; m.setIndex(I); return m; };

// ------------------------------------------------------------- the right hand: wrist at 0, fingers along -y, thumb at -z, palm towards -x
const FINGERS = [[-.030, -.088, [.042, .025, .020], .0092], [-.0095, -.093, [.046, .029, .021], .0095], [.011, -.088, [.042, .027, .021], .0089], [.030, -.079, [.033, .020, .018], .0078]];
const GRIP = V(-.034, -.082, 0); // the middle of the bar the closed hand holds
function hand(closed) {
  const P = [[0, .002, 0, 0, -.012, 0, .0245, .0238, .02], [0, .001, -.010, -.002, -.010, -.010, .0200, .0196, .02], [0, .001, .010, -.002, -.010, .010, .0200, .0196, .02]], nails = [], folds = [];
  FINGERS.forEach(([z, y, len, r], n) => {
    P.push([0, -.012, z * .55, 0, y, z, .0145, .0115, .013]); let x = 0, zz = z, a = 0; const bend = closed ? [1.05, 1.35, .85] : [.34 + n * .06, .46 + n * .05, .30];
    len.forEach((l, i) => { a += bend[i]; const spread = (closed ? -.02 : .10) * (n - 1.4) / 1.5, dx = -Math.sin(a), dy = -Math.cos(a), x1 = x + dx * l, y1 = y + dy * l, z1 = zz + spread * l; P.push([x, y, zz, x1, y1, z1, r * [1.02, .93, .87][i], r * [.93, .87, .76][i], i ? .003 : .009]); folds.push([x - dy * r * -1, y + dx * r * -1, zz, r]);
      if (i === 2) nails.push([x1 - dx * .003 + -dy * r * .75, y1 - dy * .003 + dx * r * .75, z1, r * .72]); x = x1; y = y1; zz = z1; });
  });
  const T = closed ? [[-.006, -.020, -.020], [-.020, -.050, -.044], [-.047, -.063, -.050], [-.060, -.085, -.047]] : [[-.006, -.020, -.020], [-.020, -.052, -.043], [-.027, -.083, -.052], [-.031, -.108, -.052]];
  [[.0165, .0125], [.0118, .0105], [.0105, .0085]].forEach(([a, b], i) => P.push([...T[i], ...T[i + 1], a, b, i ? .005 : .016])); P.push([-.004, -.035, .026, -.003, -.066, .029, .0135, .012, .012]); { const [a, b] = [T[2], T[3]], d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), up = V(0, 0, -1).addScaledVector(d, d.z).normalize(); nails.push([b[0] - d.x * .002 + up.x * .0075, b[1] - d.y * .002 + up.y * .0075, b[2] - d.z * .002 + up.z * .0075, .0068]); }
  const skin = new THREE.Color(SKIN), palm = new THREE.Color(0xb98a6a), nail = new THREE.Color(0xc79a80), dark = new THREE.Color(0x7d5238);
  return blob(P, .0036, (c, x, y, z, n) => { c.copy(skin).lerp(palm, clamp(-n.x * 1.2 - .15, 0, .75) * clamp(-y * 30, 0, 1)); for (const f of folds) { const d = Math.hypot(x - f[0], y - f[1], z - f[2]); if (d < f[3]) c.lerp(dark, .4 * (1 - d / f[3])); } for (const q of nails) if (Math.hypot(x - q[0], y - q[1], z - q[2]) < q[3]) c.copy(nail); });
}

// ------------------------------------------------------------- the rest of the body. Every limb hangs from 0 along -y
const ARM = [.285, .255], LEG = [.42, .40], SHOULDER = .188, HIP = .095, NECK = .105, UP = .245; // eyes: NECK in front of and UP above the middle between the shoulders
function pieces() {
  const one = hex => { const c = new THREE.Color(hex); return to => to.copy(c); }, wrinkle = (k, f) => (x, y, z) => k * Math.sin(y * f + Math.sin(x * 23) * 1.3 + z * 19) * Math.sin(x * 17 + z * 21 + y * 9), hem = new THREE.Color(0x244a70), shirt = new THREE.Color(SHIRT), cloth = new THREE.Color(CLOTH), shoe = new THREE.Color(SHOE), sole = new THREE.Color(0x4a4742);
  const upper = blob([[0, .012, 0, 0, -.14, .004, .064, .056, .02], [0, -.14, .004, 0, -.262, 0, .056, .053, .02]], .009, (c, x, y) => c.copy(y < -.292 ? hem : shirt), wrinkle(.0022, 62));
  const fore = blob([[0, .0, 0, 0, -.075, .003, .0385, .0405, .02], [0, -.075, .003, 0, -.20, 0, .0405, .0275, .02], [0, -.20, 0, 0, -.257, 0, .0275, .0245, .02], [0, -.215, .010, 0, -.255, .010, .020, .020, .02], [0, -.215, -.010, 0, -.255, -.010, .020, .020, .02]], .0075, one(SKIN));
  const thigh = blob([[0, .02, 0, 0, -.2, -.006, .088, .080, .03], [0, -.2, -.006, 0, -.42, -.004, .080, .064, .03]], .012, one(CLOTH), wrinkle(.003, 41));
  const shank = blob([[0, 0, -.004, 0, -.14, .010, .064, .062, .03], [0, -.14, .010, 0, -.37, .004, .062, .056, .03]], .011, (c, x, y) => c.copy(cloth).multiplyScalar(y < -.405 ? .8 : 1), wrinkle(.0028, 47));
  const foot = blob([[0, -.012, .022, 0, -.022, -.05, .040, .040, .03], [-.004, -.034, -.05, -.006, -.043, -.135, .039, .032, .03], [-.018, -.046, -.12, -.016, -.048, -.165, .026, .023, .02], [.012, -.046, -.11, .010, -.048, -.150, .026, .022, .02], [0, -.045, .04, 0, -.045, .045, .033, .033, .02]], .0065, (c, x, y, z) => c.copy(y < -.064 ? sole : shoe).multiplyScalar(y > -.012 && z > -.04 && z < .06 ? .7 : 1), (x, y) => Math.max(0, -.074 - y) * 3);
  // chest and belly from the shoulders (0) down to the hips (-.49)
  const trunk = blob([[-.165, -.015, .012, .165, -.015, .012, .062, .062, .05], [-.085, -.14, .008, .085, -.14, .008, .102, .102, .07], [-.07, -.28, .004, .07, -.28, .004, .098, .098, .07], [-.06, -.41, .004, .06, -.41, .004, .106, .106, .06], [0, .03, .015, 0, .06, .012, .055, .050, .04]], .015, (c, x, y, z) => { c.copy(y > .058 ? hem : shirt); if (z < 0 && Math.abs(x) < .012) c.lerp(hem, .5); }, wrinkle(.0022, 29));
  const hips = blob([[-.07, -.45, 0, .07, -.45, 0, .100, .100, .05], [-.085, -.52, 0, .085, -.52, 0, .085, .085, .05]], .016, one(CLOTH));
  return { upper, fore, thigh, shank, foot, trunk, hips, open: hand(false), shut: hand(true) };
}

/** Clothes of the bodies that differ from the ordinary one: sleeves down to the wrist, trousers, how tall (1: the ordinary one) and how slender the limbs are */
const DRESS = { maroon: { top: 0x70101a, legs: 0x9ea8b2, hand: 0xae7754, tall: .945, slim: .84 } };
/** Colours the parts anew; without a dress they get their first colours back */
function dye(own, d) {
  const old = { top: new THREE.Color(SHIRT), legs: new THREE.Color(CLOTH), hand: new THREE.Color(SKIN) }, grey = c => c.r * .3 + c.g * .59 + c.b * .11, to = new THREE.Color();
  const paint = (o, what, where = () => 1) => { const g = o.geometry, c = g.attributes.color, p = g.attributes.position, first = g.userData.first ||= c.array.slice(); c.array.set(first); if (d) { to.set(d[what]); const l0 = grey(old[what === 'sleeve' ? 'top' : what]); for (let i = 0; i < c.count; i++) { if (!where(p.getY(i))) continue; const l = Math.min(1.5, Math.max(.35, (first[i * 3] * .3 + first[i * 3 + 1] * .59 + first[i * 3 + 2] * .11) / l0)); c.setXYZ(i, to.r * l, to.g * l, to.b * l); } } c.needsUpdate = true; };
  for (const s of [own.L, own.R]) { paint(s.upper, 'top'); paint(s.fore, 'hand'); if (d) { const c = s.fore.geometry.attributes.color, p = s.fore.geometry.attributes.position; to.set(d.top); for (let i = 0; i < c.count; i++) if (p.getY(i) > -.225) { const k = p.getY(i) < -.215 ? .55 : .93 + .1 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 22); c.setXYZ(i, to.r * k, to.g * k, to.b * k); } } paint(s.open, 'hand'); paint(s.shut, 'hand'); paint(s.thigh, 'legs'); paint(s.shank, 'legs'); const w = d ? d.slim : 1; for (const o of [s.upper, s.fore, s.thigh, s.shank]) { o.scale.x = o.scale.z = w; } for (const o of [s.open, s.shut]) o.scale.setScalar(d ? .9 : 1); }
  paint(own.trunk, 'top'); paint(own.hips, 'legs'); own.trunk.scale.x = own.hips.scale.x = d ? .9 : 1; own.tall = d ? d.tall : 1;
}

/** The whole body without a head. Its joints are set by place() */
function makeBody() {
  const G = pieces(), group = new THREE.Group(), mat = r => still(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r })), skin = mat(.62), cloth = mat(.92), leather = mat(.6), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; group.add(o); return o; };
  const side = s => { const f = g => s > 0 ? g : mirrored(g); return { s, upper: add(G.upper, cloth), fore: add(G.fore, skin), open: add(f(G.open), skin), shut: add(f(G.shut), skin), thigh: add(G.thigh, cloth), shank: add(G.shank, cloth), foot: add(f(G.foot), leather) }; };
  const L = side(-1), R = side(1), trunk = add(G.trunk, cloth), hips = add(G.hips, cloth), head = add(new THREE.SphereGeometry(.112, 16, 12), onlyShadow); head.receiveShadow = false; head.scale.y = 1.2; group.visible = false;
  const x = V(), y = V(), z = V(), m = new THREE.Matrix4(), a = V(), b = V(), t1 = V();
  /** A limb from p to q; `front` tells which way its front looks */
  const lay = (o, p, q, front) => { o.position.copy(p); y.subVectors(p, q).normalize(); z.copy(front).negate().addScaledVector(y, front.dot(y)).normalize(); x.crossVectors(y, z); o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z)); };
  /** Where the elbow or knee is when a limb of two lengths reaches from p to q; out: the reached end, if q is too far */
  const joint = (p, q, [l1, l2], pole, out) => { a.subVectors(q, p); let d = a.length(); a.normalize(); const max = (l1 + l2) * .997; if (d > max) { d = max; out.copy(p).addScaledVector(a, d); } else out.copy(q); const u = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)); b.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); return V().copy(p).addScaledVector(a, u).addScaledVector(b, h); };
  return {
    group, L, R, trunk, hips, head, lay, joint,
    /** chest: from the middle between the shoulders (s) to the middle between the hips (h); r: which way is right */
    core(s, h, r) { y.subVectors(s, h).normalize(); z.crossVectors(r, y).normalize(); x.crossVectors(y, z); for (const o of [trunk, hips]) { o.position.copy(s); o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z)); } trunk.scale.y = hips.scale.y = s.distanceTo(h) / .49; head.position.copy(s).addScaledVector(y, .24).addScaledVector(z, -.02); },
    arm(o, shoulder, elbow, wrist) { t1.subVectors(wrist, elbow); this.lay(o.upper, shoulder, elbow, a.set(0, 0, -1)); this.lay(o.fore, elbow, wrist, a.set(0, 1, -.3)); },
    /** The hand: w wrist, f where the fingers point, t where the thumb points */
    palm(o, w, f, t, closed) { const h = closed ? o.shut : o.open; o.open.visible = !closed; o.shut.visible = closed; y.copy(f).negate().normalize(); z.copy(t).negate().addScaledVector(y, t.dot(y)).normalize(); x.crossVectors(y, z); h.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z)); h.position.copy(w); return h; },
    leg(o, hip, knee, ankle, toe, up) { this.lay(o.thigh, hip, knee, a.set(0, .2, -1)); this.lay(o.shank, knee, ankle, a.set(0, .2, -1)); y.copy(up).normalize(); z.copy(toe).negate().addScaledVector(y, toe.dot(y)).normalize(); x.crossVectors(y, z); o.foot.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z)); o.foot.position.copy(ankle); },
  };
}

// ------------------------------------------------------------- what each vehicle needs. All places in the vehicle's own frame, measured on the models
// eye: the driver's eyes; hip; grip: right hand on the bar [middle, where the thumb points], the left hand mirrors it; foot: right ankle; down: left foot on the ground when standing still
// wheel: [centre, radius of the rim, how far it leans], cut: how the piece that turns is found in the model, dial: [centre, radius, lean, angle at 0, angle at the end, km/h at the end]
const BIKE = { eye: [-.22, 1.47, 0], hip: [-.32, .83], foot: [.02, .30, .17], down: [-.22, .085, .33], toe: .25, knee: .55 };
export const FP = {
  splendor: { ...BIKE, grip: [[.226, .990, .230], [.64, .12, -.76]] },
  shine: { ...BIKE, eye: [-.24, 1.49, 0], grip: [[.241, 1.012, .240], [.55, .13, -.82]] },
  pulsar: { ...BIKE, eye: [-.26, 1.49, 0], grip: [[.160, 1.032, .312], [.56, 0, -.83]] },
  bullet: { ...BIKE, eye: [-.27, 1.50, 0], hip: [-.36, .84], grip: [[.207, 1.111, .320], [.31, .07, -.95]], foot: [-.06, .37, .205] },
  fz: { ...BIKE, eye: [-.25, 1.49, 0], grip: [[.250, 1.03, .215], [.42, 0, -.91]] },
  hunter: { ...BIKE, eye: [-.26, 1.49, 0], hip: [-.34, .83], grip: [[.342, 1.01, .270], [.02, 0, -1]] },
  activa: { ...BIKE, eye: [-.20, 1.45, 0], hip: [-.29, .79], foot: [.16, .29, .12], grip: [[.238, .954, .232], [.52, .14, -.84]], toe: 0 },
  jupiter: { ...BIKE, eye: [-.19, 1.48, 0], hip: [-.29, .82], foot: [.16, .29, .12], grip: [[.291, 1.027, .285], [.15, 0, -.99]], toe: 0, cut: { above: .935, at: [.42, 1, 0], axis: [-.36, .93, 0] } },
  auto: { eye: [.10, 1.36, 0], hip: [.14, .69], foot: [.50, .30, .17], grip: [[.505, .985, .225], [.55, .05, -.83]], toe: 0, knee: .5, cut: { whole: [.45, .90, -.45, .70, 1.06, .45], at: [.60, 1, 0], axis: [-.3, .95, 0] } },
  swift: { wheel: [[.377, .927, .330], .166, .46] },
  dzire: { wheel: [[.378, .967, .329], .166, .55] },
  creta: { wheel: [[.458, .929, .408], .172, .45] },
  ertiga: { wheel: [[.580, 1.012, .331], .172, .58] },
  wagonr: { wheel: [[.435, .971, .301], .178, .46] },
  alto: { wheel: [[.367, .901, .287], .169, .46] },
  punch: { wheel: [[.362, 1.015, .330], .168, .48] },
  brezza: { wheel: [[.322, 1.045, .339], .174, .46] },
  innova: { wheel: [[.729, .997, .460], .19, .40] },
  eeco: { wheel: [[.693, 1.157, .303], .182, .62], low: .12 },
  citybus: { wheel: [[4.255, 1.55, .68], .222, 1.12], low: .58, reach: .5 },
};

const around = (geo, pick, tris) => { // takes the picked triangles out of a model: [the rest, the piece]
  const I = geo.index.array, rest = I.slice(), part = []; for (let i = 0; i < geo.solid; i += 3) if (tris ? pick(I[i], I[i + 1], I[i + 2]) : pick(I[i])) { part.push(I[i], I[i + 1], I[i + 2]); rest[i] = rest[i + 1] = rest[i + 2] = I[0]; }
  return [rest, new Uint32Array(part)].map((ix, n) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(ix, 1)); if (!n) for (const q of geo.groups) g.addGroup(q.start, q.count, q.materialIndex); return g; });
};
/** Whole connected pieces of a model of which every corner passes `inside` */
function connected(geo, near, inside) {
  const P = geo.attributes.position.array, I = geo.index.array, root = new Map(), same = new Map(), bad = new Set(), find = a => { let r = a; while (root.get(r) !== r) r = root.get(r); while (root.get(a) !== r) { const n = root.get(a); root.set(a, r); a = n; } return r; };
  const id = v => { const k = `${Math.round(P[v * 3] * 2e3)},${Math.round(P[v * 3 + 1] * 2e3)},${Math.round(P[v * 3 + 2] * 2e3)}`; let i = same.get(k); if (i === undefined) { same.set(k, i = v); root.set(v, v); if (!inside(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])) bad.add(v); } return i; }, close = v => near(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), of = new Map();
  for (let i = 0; i < geo.solid; i += 3) if (close(I[i]) || close(I[i + 1]) || close(I[i + 2])) { const a = id(I[i]), b = id(I[i + 1]), c = id(I[i + 2]); root.set(find(a), find(b)); root.set(find(b), find(c)); of.set(I[i], a); }
  const out = new Set(); for (const v of bad) out.add(find(v)); return v => { const a = of.get(v); return a !== undefined && !out.has(find(a)); };
}

// ------------------------------------------------------------- a cabin for vehicles whose model is a closed shell
// ws: windscreen, foot and top [x, y, half width]; roof, floor, belt: heights; wide: half widths at the floor, the belt and the roof; post: x of the pillar behind the driver; back: x of the rear wall; rows: x of the seats behind
const LONG = .945, LORRY = { ws: [[2.72, 1.98, 1.14], [2.52, 2.72, 1.08]], roof: 2.9, floor: 1.15, belt: [2.0, 2.0], wide: [1.16, 1.18, 1.12], post: 1.75, back: 1.36, eye: [1.92, 2.40, .62], wheel: [[2.34, 1.98, .62], .23, 1.05], dash: 2.50, rows: [], seat: [0x4d2f24, 0x5b382b], trim: [0x3a3a38, 0x6a665c, 0xb3a888], garland: true, side: 1.34, bed: true };
const CABINS = {
  nexon: { ws: [[1.12, 1.03, .70], [.24, 1.49, .53]], roof: 1.565, floor: .30, belt: [1.045, 1.16], wide: [.70, .74, .60], post: -.36, back: -1.45, eye: [-.13, 1.265, .36], wheel: [[.36, .930, .36], .175, .45], dash: .56, rows: [-1.0], seat: [0x2b2d31, 0x33363b], trim: [0x2a2c30, 0x4b4e53, 0xb4afa4], boot: true, screen: true },
  van: { ws: [[1.68, 1.0, .68], [1.20, 1.66, .60]], roof: 1.72, floor: .42, belt: [1.0, 1.0], wide: [.70, .72, .64], post: .42, back: -1.75, eye: [.66, 1.40, .34], wheel: [[1.10, 1.04, .34], .185, .95], dash: 1.26, rows: [-.35, -1.15], seat: [0x4a3b30, 0x55463a], trim: [0x2a2b2d, 0x55544f, 0xa9a598] },
  pickup: { ws: [[1.80, 1.0, .68], [1.34, 1.64, .60]], roof: 1.70, floor: .42, belt: [1.0, 1.0], wide: [.70, .72, .64], post: .74, back: .66, eye: [.86, 1.38, .34], wheel: [[1.28, 1.02, .34], .185, .95], dash: 1.42, rows: [], seat: [0x3c3a38, 0x474441], trim: [0x2a2b2d, 0x4c4d4e, 0xa9a598] },
  truck: { ws: [[2.50, 1.22, .92], [2.06, 2.0, .84]], roof: 2.07, floor: .62, belt: [1.24, 1.24], wide: [.93, .95, .88], post: 1.18, back: .98, eye: [1.48, 1.74, .45], wheel: [[1.96, 1.33, .45], .225, 1.05], dash: 2.12, rows: [], seat: [0x4d2f24, 0x5b382b], trim: [0x3a3a38, 0x6a665c, 0xb3a888], garland: true },
  bolero: { ws: [[.86, 1.16, .76], [.63, 1.64, .70]], roof: 1.76, floor: .56, belt: [1.20, 1.20], wide: [.80, .82, .74], post: -.02, back: -.17, eye: [.04, 1.45, .36], wheel: [[.47, 1.12, .36], .19, .7], dash: .60, rows: [], seat: [0x3c3a38, 0x474441], trim: [0x2a2b2d, 0x4c4d4e, 0xa9a598], side: .9, bed: true },
  ace: { ws: [[1.79, 1.17, .62], [1.50, 1.66, .58]], roof: 1.76, floor: .42, belt: [1.17, 1.17], wide: [.66, .69, .62], post: .82, back: .62, eye: [.98, 1.36, .32], wheel: [[1.40, 1.02, .32], .18, .9], dash: 1.54, rows: [], seat: [0x3c3a38, 0x474441], trim: [0x2a2b2d, 0x4c4d4e, 0xa9a598], side: 1.05, bed: true, any: true },
  lorry: { ...LORRY },
  hauler: { ...LORRY, ws: LORRY.ws.map(([x, ...q]) => [x + LONG, ...q]), post: LORRY.post + LONG, back: LORRY.back + LONG, eye: [LORRY.eye[0] + LONG, ...LORRY.eye.slice(1)], wheel: [[LORRY.wheel[0][0] + LONG, ...LORRY.wheel[0].slice(1)], ...LORRY.wheel.slice(1)], dash: LORRY.dash + LONG },
  bus: { ws: [[3.46, 1.22, .98], [3.10, 2.36, .90]], roof: 2.46, floor: .62, belt: [1.26, 1.26], wide: [.99, 1.0, .94], post: 1.95, back: -3.45, eye: [2.36, 1.80, .5], wheel: [[2.86, 1.38, .5], .235, 1.1], dash: 3.04, rows: [1.2, .4, -.4, -1.2, -2.0, -2.8], seat: [0x27406b, 0x2f4c7d], trim: [0x35373a, 0x6b6c6c, 0xb9b4a6], aisle: true },
};
const DIAL = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#0b0c0e'; x.fillRect(0, 0, 512, 256); x.textAlign = 'center'; x.textBaseline = 'middle';
  const dial = (cx, r, n, step, by, label) => { x.strokeStyle = '#59616a'; x.lineWidth = 3; x.beginPath(); x.arc(cx, 128, r, 0, 7); x.stroke(); for (let i = 0; i <= n * 2; i++) { const a = 2.36 + i / n / 2 * 4.71, l = i % 2 ? 7 : 14; x.strokeStyle = '#e8ecef'; x.lineWidth = i % 2 ? 2 : 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r - 6), 128 + Math.sin(a) * (r - 6)); x.lineTo(cx + Math.cos(a) * (r - 6 - l), 128 + Math.sin(a) * (r - 6 - l)); x.stroke(); if (!(i % (2 * by))) { x.fillStyle = '#e8ecef'; x.font = '600 17px sans-serif'; x.fillText(i / 2 * step, cx + Math.cos(a) * (r - 36), 128 + Math.sin(a) * (r - 36)); } } x.font = '14px sans-serif'; x.fillStyle = '#aab2ba'; x.fillText(label, cx, 128 + r * .52); };
  dial(130, 112, 8, 20, 1, 'km/h'); dial(382, 112, 8, 1, 1, 'x1000'); x.fillStyle = '#7fd0ff'; x.font = '600 18px sans-serif'; x.fillText('18:20', 256, 226); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }; })();
function makeCabin(c) {
  const P = [], N = [], K = [], I = [], col = new THREE.Color(), m = new THREE.Matrix4(), [dark, mid, light] = c.trim, put = (g, hex, M) => { if (M) g.applyMatrix4(M); const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3; col.set(hex); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); K.push(col.r, col.g, col.b); } if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o); };
  /** A box with soft edges: middle, size, colour, radius, and how it is turned about z (nose up) and y */
  const box = (x, y, z, l, h, w, hex, r = .012, rz = 0, ry = 0) => { r = Math.min(r, l / 2, h / 2, w / 2) * .999; const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, H = [l / 2, h / 2, w / 2], q = [0, 0, 0], e = [-1, -.8, -.3, .3, .8, 1];
    for (let i = 0; i < p.count; i++) { const s = [p.getX(i), p.getY(i), p.getZ(i)].map((v, a) => { const k = Math.round((v + .5) * 5), f = e[k]; return Math.abs(f) === 1 ? f * H[a] : Math.sign(f) * (Math.abs(f) > .5 ? H[a] - r * .35 : H[a] - r); }), d = V(...s.map((v, a) => v - clamp(v, r - H[a], H[a] - r))).normalize(); s.forEach((v, a) => q[a] = clamp(v, r - H[a], H[a] - r) + d.getComponent(a) * r); p.setXYZ(i, ...q); n.setXYZ(i, d.x, d.y, d.z); }
    put(g, hex, m.makeRotationY(ry).multiply(new THREE.Matrix4().makeRotationZ(rz)).setPosition(x, y, z)); };
  const quad = (a, b, d, e, hex) => { const u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = u.cross(V(e[0] - a[0], e[1] - a[1], e[2] - a[2])).normalize(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d, ...e], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([n, n, n, n].flatMap(v => [v.x, v.y, v.z]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); put(g, hex); };
  /** A rail from a to b: d deep, w wide (along z) */
  const rail = (a, b, d, w, hex, r = .02) => { const A = V(...a), B = V(...b), l = A.distanceTo(B), u = B.sub(A).divideScalar(l), s = Math.abs(u.z) > .9 ? V(1, 0, 0) : V(0, 0, 1).addScaledVector(u, -u.z).normalize(), t = V().crossVectors(s, u); const k = P.length; box(0, 0, 0, l + d * .5, d, w, hex, r); const M = new THREE.Matrix4().makeBasis(u, t, s).setPosition(A.x + u.x * l / 2, A.y + u.y * l / 2, A.z + u.z * l / 2), q = V(); for (let i = k; i < P.length; i += 3) { q.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(M); P[i] = q.x; P[i + 1] = q.y; P[i + 2] = q.z; q.set(N[i], N[i + 1], N[i + 2]).transformDirection(M); N[i] = q.x; N[i + 1] = q.y; N[i + 2] = q.z; } };
  /** An outline in x and y drawn out along z, with soft shading */
  const prism = (pts, z0, z1, hex) => { for (let i = 0; i + 1 < pts.length; i++) { const nor = j => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)]; return V(-(b[1] - a[1]), b[0] - a[0], 0).normalize(); }, a = pts[i], b = pts[i + 1], n0 = nor(i), n1 = nor(i + 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, a[0], a[1], z1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([n0, n1, n1, n0].flatMap(v => [v.x, v.y, v.z]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); put(g, pts[i][2] ?? hex); } };

  const [[fx, fy, fw], [tx, ty, tw]] = c.ws, [wf, wb, wr] = c.wide, [b0, b1] = c.belt, fl = c.floor, belt = x => mix(b0, b1, clamp((fx - x) / (fx - c.back), 0, 1)), [ex, ey, ez] = c.eye, [[wx, wy, wz], wR] = c.wheel, xd = c.dash;
  // floor, roof, header and the wall under the windscreen
  quad([fx, fl, -wf], [fx, fl, wf], [c.back, fl, wf], [c.back, fl, -wf], 0x2a2a2b); quad([fx, fl, -wf], [fx, fl, wf], [fx, fy, fw], [fx, fy, -fw], dark);
  { const n = 8, top = (x, z) => { const u = (tx - x) / (tx - c.back); return mix(ty, c.roof, Math.min(1, Math.sin(Math.min(1, u * 2.2) * 1.57))) - (c.boot ? .16 * Math.max(0, u - .55) ** 1.3 : 0) - .05 * (z / wr) ** 4; }; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const x0 = mix(tx, c.back, i / n), x1 = mix(tx, c.back, (i + 1) / n), w = x => mix(tw, wr, Math.min(1, (tx - x) / .25)), z = (x, k) => (k / 3 - 1) * w(x), v = (x, k) => [x, top(x, z(x, k)), z(x, k)]; quad(v(x0, j), v(x0, j + 1), v(x1, j + 1), v(x1, j), light); }
    c.top = top; }
  rail([tx + .02, ty - .005, -tw], [tx + .02, ty - .005, tw], .05, .06, light);
  for (const s of [-1, 1]) {
    const roofAt = x => c.top(x, wr) - .012; rail([fx, fy - .03, s * fw], [tx, ty, s * tw], .055, .05, c.boot ? dark : light); rail([tx, ty, s * tw], [tx - .25, roofAt(tx - .25), s * wr], .05, .05, light); rail([tx - .25, roofAt(tx - .25), s * wr], [c.back, roofAt(c.back), s * wr], .05, .05, light);
    // the door: lower panel, window sill, armrest, handle, pocket; the pillar behind the driver
    const zb = s * wb, x1 = c.back; quad([fx, fl, s * wf], [x1, fl, s * wf], [x1, belt(x1), zb], [fx, belt(fx), zb], mid); rail([fx, belt(fx) - .02, zb], [x1, belt(x1) - .02, zb], .06, .055, dark);
    if (fx - tx > .6) rail([tx + (fx - tx) * .62, belt(tx) - .02, zb], [tx + (fx - tx) * .52, fy + (ty - fy) * .42, s * (fw - .02)], .035, .03, dark); // quarter window
    const a = c.post, len = xd - a - .22, xm = (xd + a) / 2 - .02; box(xm, belt(xm) - .22, s * (wb - .035), len, .05, .075, dark, .02); box(xm + len * .15, belt(xm) - .13, s * (wb - .015), len * .8, .11, .03, c.boot ? dark : mid, .012); box(xm + len * .34, belt(xm) - .115, s * (wb - .034), .10, .022, .018, 0xa5a8ab, .008); box(xm, fl + .14, s * (wf - .005), len * .9, .13, .06, dark, .02); if (s > 0) for (let i = 0; i < 4; i++) box(xm + len * .3 - i * .036, belt(xm) - .192, s * (wb - .04), .024, .012, .03, 0x111214, .004);
    rail([a, belt(a) - .02, zb], [a - .05, roofAt(a - .05), s * wr], .11, .045, light); box(a, (fl + belt(a)) / 2, s * (wb - .02), .12, belt(a) - fl, .05, mid, .02);
    if (c.boot) { rail([x1 + .42, belt(x1) - .02, zb], [x1 + .16, roofAt(x1 + .16), s * wr], .14, .05, light); quad([x1 + .42, belt(x1), zb], [x1, belt(x1), zb], [x1, roofAt(x1), s * wr], [x1 + .16, roofAt(x1 + .16), s * wr], light); }
    else if (x1 < a - 1) for (let x = a - .95; x > x1 + .3; x -= .95) rail([x, belt(x) - .02, zb], [x, roofAt(x), s * wr], .06, .04, light);
    // the outside mirror
    if (!c.boot) { const mx = fx - .10, mz = s * (fw + .17), my = belt(fx) + .26; rail([fx - .06, my - .22, s * fw], [mx, my, mz], .018, .018, 0x141414, .008); box(mx, my, mz, .035, .26, .15, 0x141414, .015); box(mx - .019, my, mz, .004, .235, .128, 0x9fb0bd, .002); }
  }
  // the rear wall, with its window
  { const y0 = belt(c.back), y1 = c.top(c.back, 0) - .01, h = c.boot ? 0 : (y1 - y0) * .25; quad([c.back, fl, -wf], [c.back, fl, wf], [c.back, y0 + h, wb], [c.back, y0 + h, -wb], mid); rail([c.back, y1 - .03, -wr], [c.back, y1 - .03, wr], .09, .05, light); rail([c.back, y0 + h, -wb], [c.back, y0 + h, wb], .05, .05, dark); if (!c.boot) for (const s of [-1, 1]) quad([c.back, y0, s * wb], [c.back, y0, s * wb * .55], [c.back, y1, s * wb * .55], [c.back, y1, s * wr], mid); }
  // the dashboard, its lower half in the second colour
  const yd = Math.min(fy + .005, wy + .055), zw = wb - .03; prism([[fx, fy - .02], [mix(fx, xd, .35), yd + .035], [mix(fx, xd, .7), yd + .035], [xd + .045, yd + .022], [xd + .012, yd - .004], [xd, yd - .035], [xd + .008, yd - .085, mid], [xd + .035, yd - .10, mid], [xd + .03, yd - .20, mid], [xd + .06, yd - .27, dark], [xd + .17, yd - .36], [xd + .30, yd - .40], [xd + .36, fl]], -zw, zw, dark);
  prism([[xd - .006, yd - .088], [xd - .006, yd - .097]], -zw, zw, c.boot ? 0xb9bdc0 : 0x8b8778);
  const vent = z => { box(xd + .004, yd - .052, z, .03, .055, .135, 0x0c0d0e, .012); for (let i = -1; i < 2; i++) box(xd - .012, yd - .052 + i * .015, z, .006, .004, .115, 0x55585b, .002); }; vent(-zw + .11); vent(zw - .09); vent(c.screen ? -.10 : -.07); vent(c.screen ? .07 : .09);
  box(xd + .022, yd - .17, -zw * .56, .02, .13, .36, mid, .012); box(xd + .008, yd - .125, -zw * .56, .012, .014, .07, dark, .005); // glove box
  if (c.screen) { box(xd - .012, yd + .055, -.02, .018, .145, .25, 0x0a0b0d, .008, -.12); box(xd - .0225, yd + .055, -.02, .003, .125, .23, 0x16202b, .001, -.12); for (let i = 0; i < 3; i++) box(xd - .0245, yd + .075 - i * .034, .055, .002, .022, .05, [0x2f6ea8, 0x3f8a5a, 0xa8662f][i], .001, -.12); box(xd - .0245, yd + .056, -.055, .002, .085, .13, 0x24384a, .001, -.12); }
  else { box(xd + .004, yd - .15, -.02, .02, .055, .18, 0x0e0f11, .006); box(xd - .008, yd - .145, -.02, .004, .02, .10, 0x28475a, .002); }
  for (let i = 0; i < 3; i++) { const g = new THREE.CylinderGeometry(.018, .02, .02, 18).rotateZ(Math.PI / 2); put(g, 0x1a1b1d, m.makeTranslation(xd + .004, yd - .215, -.085 + i * .065)); }
  // instruments under their hood
  const [, , lean] = c.wheel, ix = xd - .035, rx = wx + Math.sin(lean) * wR, iy = Math.min(yd + .045, ey + (wy + Math.cos(lean) * wR - ey) * (ix - ex) / (rx - ex) - .072); /* seen through the wheel */ box(ix + (c.boot ? .03 : .085), iy + .062, wz, .15, .022, .36, dark, .011, .10); for (const s of [-1, 1]) box(ix + .035, iy + .01, wz + s * .175, .13, .11, .02, dark, .01, .10); box(ix + .062, iy - .002, wz, .03, .13, .34, 0x0b0c0e, .01, -.25);
  // steering column and stalks
  const n = V(-Math.cos(lean), Math.sin(lean), 0), u = V(Math.sin(lean), Math.cos(lean), 0); rail([wx - n.x * .05, wy - n.y * .05, wz], [xd + .08, wy - n.y * (xd + .08 - wx) / Math.max(.2, -n.x) * .8 , wz], .085, .085, dark, .03); for (const s of [-1, 1]) rail([wx - n.x * .055, wy - n.y * .055, wz + s * .04], [wx - n.x * .06 + u.x * .02, wy - n.y * .06 + u.y * .02, wz + s * .15], .014, .014, 0x141516, .006);
  // gear lever, handbrake, box between the seats
  const gx = xd - .20; if (c.boot) { box((gx + c.post) / 2 + .05, fl + .13, 0, xd - c.post, .26, .19, dark, .03); box(gx, fl + .265, 0, .17, .012, .12, 0x35383b, .005); box(c.post + .16, fl + .33, 0, .26, .10, .16, mid, .03); }
  { const y0 = c.boot ? fl + .26 : fl, y1 = c.boot ? y0 + .13 : wy - .26; rail([gx, y0, 0], [gx - .03, y1, 0], .018, .018, 0x4b4e50, .009); const k = new THREE.SphereGeometry(.027, 16, 12); put(k, 0x101112, m.makeTranslation(gx - .033, y1 + .02, 0)); const s = new THREE.ConeGeometry(.055, .08, 18, 1, true); put(s, 0x17181a, m.makeTranslation(gx - .002, y0 + .035, 0)); }
  box(c.boot ? c.post + .30 : gx - .22, c.boot ? fl + .31 : fl + .16, c.boot ? .055 : .05, .20, .028, .03, 0x17181a, .013, .35);
  // pedals
  for (const [z, w] of [[-.10, .055], [0, .06], [.10, .045]]) { box(xd + .10, fl + .15, wz + z, .02, z > .05 ? .13 : .06, w, 0x18191a, .008, -.5); rail([xd + .11, fl + .17, wz + z], [xd + .20, fl + .36, wz + z], .014, .014, 0x333537, .006); }
  // seats: cushion, back, side pieces, head rest
  const [s1, s2] = c.seat, seat = (x, y, z, w, up = .58, back = .22, head = true) => { box(x + .22, y - .07, z, .50, .15, w, s1, .05, .10); box(x + .23, y + .008, z, .40, .02, w * .56, s2, .01, .10); for (const s of [-1, 1]) box(x + .23, y - .02, z + s * w * .41, .42, .08, w * .16, s1, .035, .10); box(x - .08 - up * .5 * Math.sin(back), y + up * .47, z, .12, up, w * .96, s1, .045, back); box(x - .012 - up * .5 * Math.sin(back), y + up * .47, z, .02, up * .8, w * .54, s2, .01, back); if (head) box(x - .09 - (up + .10) * Math.sin(back), y + up + .09, z, .085, .17, w * .5, s1, .04, back * .6); };
  const sx = ex - .20, sy = ey - .73, sw = Math.min(.5, wb * .64); seat(sx, sy, ez, sw); if (!c.aisle) seat(sx, sy, -ez, c.boot ? sw : sw * 1.25);
  for (const x of c.rows) { if (c.aisle) for (const s of [-1, 1]) seat(x, sy - .10, s * (wb - .36), .66, .62, .2, false); else seat(x, sy - .02, 0, wb * 1.75, .55, .3, false); }
  // the mirror inside, sun visors, a tax sticker; on a truck a garland and lemon and chillies against the evil eye
  { const mx = tx + (fx - tx) * .13, my = ty + (fy - ty) * .13 - .055; rail([mx + .02, my + .05, 0], [mx, my, 0], .014, .014, 0x111213, .006); box(mx, my, 0, .025, .062, .23, 0x111213, .012, .12, -.16); box(mx - .0135, my - .001, .002, .003, .05, .212, 0x93a6b3, .001, .12, -.16); }
  for (const s of [-1, 1]) box(tx - .06, ty - .008 + (c.roof - ty) * .15, s * tw * .52, .15, .016, tw * .72, light, .008, -.10);
  if (c.garland) { for (let i = 0; i <= 40; i++) { const t = i / 40, z = mix(-tw * .86, tw * .86, t), y = ty - .045 - .09 * Math.abs(Math.sin(t * Math.PI * 4)), g = new THREE.SphereGeometry(.017, 8, 6); put(g, i % 3 ? 0xd9780f : 0xd6a816, m.makeTranslation(mix(fx, tx, (y - fy) / (ty - fy)) - .05, y, z)); } }

  const mat = still(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74, side: THREE.DoubleSide })), group = new THREE.Group(), mesh = new THREE.Mesh(shape(P, N, K, I), mat); mesh.castShadow = false; mesh.receiveShadow = true; group.add(mesh);
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(.25, .125), new THREE.MeshStandardMaterial({ map: DIAL(), emissive: 0xffffff, emissiveMap: DIAL(), emissiveIntensity: .55, roughness: .3 })); f.rotation.set(0, -Math.PI / 2, 0); const t = new THREE.Group(); t.position.set(ix + .036, iy + .0, wz); t.rotation.z = -.25; t.add(f); group.add(t); f.receiveShadow = true;
    const pin = (z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(.002, .046, .0032).translate(0, .016, 0), new THREE.MeshStandardMaterial({ color: 0x200603, emissive: 0xff3a1c, emissiveIntensity: 1.6 })); o.position.set(-.004, 0, z); t.add(o); return o; }; c.pins = [pin(-.0615), pin(.0615)]; }
  // the wheel
  const wheel = new THREE.Group(), W = [], keep = [P.length, I.length]; P.length = N.length = K.length = I.length = 0; put(new THREE.TorusGeometry(wR, c.boot ? .0165 : .0155, 14, 56), 0x141517); { const g = new THREE.SphereGeometry(1, 24, 14); g.scale(wR * .36, wR * .30, .024); g.computeVertexNormals(); put(g, 0x1a1b1e, m.makeTranslation(0, -.006, -.022)); } for (const [a, w] of c.boot ? [[0, .036], [Math.PI, .036], [-Math.PI / 2, .046]] : [[.25, .026], [Math.PI - .25, .026], [-Math.PI / 2, .03]]) { const g = new THREE.BoxGeometry(wR * .72, w, .014, 4, 1, 1); g.translate(wR * .62, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - .020 * clamp(1 - (p.getX(i) - wR * .3) / (wR * .6), 0, 1)); put(g, c.boot ? 0x2a2c30 : 0x202123, m.makeRotationZ(a)); }
  { const g = new THREE.CylinderGeometry(.021, .021, .004, 24).rotateX(Math.PI / 2); put(g, c.boot ? 0xc3c7ca : 0x55585b, m.makeTranslation(0, -.004, .003)); }
  const wm = new THREE.Mesh(shape(P, N, K, I), still(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }))); wm.receiveShadow = wm.castShadow = true; wheel.add(wm); wheel.position.set(wx, wy, wz); const base = new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(V(0, 0, 1), u, n)); wheel.quaternion.copy(base); group.add(wheel);
  group.traverse(o => { o.frustumCulled = false; }); return { group, wheel, base, pins: c.pins };
}

// ------------------------------------------------------------- the view itself
const KEEP = 'view', BLEND = .34; // seconds from one view to the other
export const remembered = () => { try { return localStorage.getItem(KEEP) !== 'first'; } catch { return true; } }; // true: third person
/** g: scene, camera, me, body (the figure of the third person), drive, third, yaw, pitch, gap, crossed */
export function makeView(g) {
  const { scene, camera, me, body, drive } = g, own = makeBody(), { group } = own, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), toBody = (x, y, z, o = V()) => o.set(z, y, -x); scene.add(group);
  const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2), was = V(), off = V(), eye = V(), a = V(), b = V(), c = V(), S = V(), H = V(), W = V(), Y = V(0, 1, 0), RIGHT = V(1, 0, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), l = V(), f = V(), th = V(), hold = V();
  let blend = 0, dYaw = 0, lastYaw = 0, facing = 0, turning = false, step = 0, room = 1, ride = null, stood = 0, lag = 0, lastF = 0, cab = null, first = !g.third(), lift = 0, reach = 0;
  /** Eyes from the neck: looking down moves the head forward, as it really does */
  const head = (neck, yaw, pitch, fwd, o) => { const n = NECK * fwd * Math.cos(pitch) - .13 * Math.sin(pitch) * (pitch < 0 ? fwd : .4), y = .13 * Math.cos(pitch) + NECK * Math.sin(pitch) * .8; return o.set(neck.x - Math.sin(yaw) * n, neck.y + y, neck.z - Math.cos(yaw) * n); };

  // on foot --------------------------------------------------------
  function foot(dt, w) {
    const yaw = g.yaw(), pitch = g.pitch(), { phase, amount: k, run } = w, moving = k > .05; let d = wrap(yaw - facing); if (moving || Math.abs(d) > .75) turning = true; if (turning) { facing += d * Math.min(1, dt * (moving ? 12 : 6)); step += dt * 11; if (!moving && Math.abs(d) < .04) turning = false; } else step = 0; d = wrap(yaw - facing); if (Math.abs(d) > 1.1) facing = yaw - Math.sign(d) * 1.1;
    // which way the legs go: sideways steps turn the hips, walking backwards runs the steps backwards
    const fw = -w.x * Math.sin(facing) - w.z * Math.cos(facing), sd = w.x * Math.cos(facing) - w.z * Math.sin(facing), back = fw < -.25 * Math.hypot(fw, sd) - .02 ? -1 : 1, twist = moving ? clamp(Math.atan2(sd * back, Math.abs(fw)), -1, 1) : 0; stood += (twist - stood) * Math.min(1, dt * 9);
    let near = 1; for (const t of [.45, .62, .8]) if (g.crossed(me.x, me.z, me.x - Math.sin(yaw) * t, me.z - Math.cos(yaw) * t)) { near = t < .5 ? 0 : t < .7 ? .35 : .7; break; } room += (near - room) * Math.min(1, dt * 9); // arms stay down at a wall
    const amp = k * (.016 + run * .026), bob = amp * Math.cos(phase * 2), sway = k * (.011 + run * .006) * Math.sin(phase), breath = .0025 * Math.sin(w.time * 1.5) * (1 - k);
    const T = own.tall || 1; group.position.copy(me); group.rotation.set(0, facing, 0, 'YXZ'); group.scale.setScalar(T);
    // legs: as the figure's, and the lower foot always stands on the ground
    const sw = Math.sin(phase) * back, A = k * (.46 + run * .42), D = c.set(Math.sin(stood), 0, -Math.cos(stood)).clone(), P = []; let low = 9;
    for (const [o, s] of [[own.L, 1], [own.R, -1]]) { const h = V(o.s * HIP * Math.cos(stood), 0, o.s * HIP * Math.sin(stood) * .6), shuffle = moving || !turning ? 0 : Math.max(0, Math.sin(step) * s) * .28, a1 = s * sw * A + shuffle, a2 = a1 - k * (.12 + (.55 + run * .75) * Math.max(0, Math.cos(phase) * s * back)) - shuffle * 1.7, kn = h.clone().addScaledVector(Y, -LEG[0] * Math.cos(a1)).addScaledVector(D, LEG[0] * Math.sin(a1)), an = kn.clone().addScaledVector(Y, -LEG[1] * Math.cos(a2)).addScaledVector(D, LEG[1] * Math.sin(a2)); P.push([o, h, kn, an, a2]); low = Math.min(low, an.y + Math.min(0, a2) * .06); }
    const up = .082 - low + run * k * .02 * (1 + Math.cos(phase * 2)); H.set(0, up, .02); for (const [o, h, kn, an, a2] of P) { for (const p of [h, kn, an]) p.y += up; const tilt = a2 < 0 ? a2 * .72 : a2 * .5, toe = V(D.x * Math.cos(tilt) + o.s * .13, Math.sin(tilt), D.z * Math.cos(tilt)).normalize(); own.leg(o, h, kn, an, toe, V(0, Math.cos(tilt), 0).addScaledVector(D, -Math.sin(tilt))); }
    // chest and arms; walking, the hands swing into the lower corners of the picture
    S.set(sway * .6, 1.62 - UP + bob, .012 - run * k * .05); H.y = up + .0; own.core(S, H, RIGHT); const on = k * (.35 + .65 * room) * (1 - .62 * clamp((-pitch - .2) / .5, 0, 1)), sh = .02 * sw * A;
    for (const o of [own.L, own.R]) { const s = o === own.L ? -1 : 1, p = V(o.s * SHOULDER, S.y - .012 + on * (.17 - run * .03), S.z + s * sh - on * (.05 + run * .03)), a1 = (s * sw * A * (.8 - run * .12) * mix(.7, 1, on) + on * (.20 + run * .16)) * mix(.25, 1, room) - .02, a2 = a1 + .20 + on * (.98 + run * .54), out = .10 - on * .03, inn = on * .22;
      const el = V(p.x + o.s * ARM[0] * Math.sin(out), p.y - ARM[0] * Math.cos(a1), p.z - ARM[0] * Math.sin(a1)), wr = V(el.x + o.s * ARM[1] * (.04 - inn), el.y - ARM[1] * Math.cos(a2), el.z - ARM[1] * Math.sin(a2)); own.arm(o, p, el, wr); f.subVectors(wr, el).normalize(); f.y -= .10 * (1 - on); th.set(-o.s * (.25 + .15 * on), .35 * on + .15, -1); own.palm(o, wr, f, th, run * k > .55); }
    const y = me.y + 1.49 * T + bob + breath; b.set(me.x + Math.cos(yaw) * sway, y, me.z - Math.sin(yaw) * sway); head(b, yaw, pitch, mix(.55, 1, Math.min(1, room * 2)), eye); l.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    camera.up.set(Math.cos(yaw) * sway * -.22, 1, -Math.sin(yaw) * sway * -.22).normalize();
  }

  // in or on a vehicle ---------------------------------------------
  const info = o => o.real ? FP[o.real.m.file] : FP[o.kind.replace(/[A-Z]$/, '')], body0 = o => o.mesh.children.find(m => m.isInstancedMesh);
  /** Shows what only the driver sees; undone by leave() */
  function enter(o) {
    const file = o.real ? o.real.m.file : o.kind.replace(/[A-Z]$/, ''), F = FP[file] || {}, C = CABINS[file], undo = [], mesh = o.mesh; /* kept: the vehicle may be put away first */ cab = { o, F, undo, eye: F.eye || o.k.eye, wheel: F.wheel, bar: mesh.bar, drop: drive.current };
    const piece = (geo, make, at) => { const m = o.real.m, main = body0(o); if (!m.ready) return null; m.fp ||= make(m.geo.body); const old = main.geometry; main.geometry = m.fp[0]; undo.push(() => { main.geometry = old; }); if (!m.fp[1].index.count) return null; const pivot = new THREE.Group(), i = new THREE.InstancedMesh(m.fp[1], Array.isArray(main.material) ? main.material[0] : main.material, 1); i.setMatrixAt(0, new THREE.Matrix4()); i.instanceColor = main.instanceColor; i.castShadow = i.receiveShadow = true; i.frustumCulled = false; pivot.position.set(...at); i.position.set(-at[0], -at[1], -at[2]); pivot.add(i); mesh.add(pivot); undo.push(() => { mesh.remove(pivot); }); return pivot; };
    if (F.wheel) { const [p, R, lean] = F.wheel, n = V(-Math.cos(lean), Math.sin(lean), 0); cab.pivot = piece(0, geo => { const [, ,] = p, inside = (x, y, z) => { const dx = x - p[0], dy = y - p[1], dz = z - p[2], u = dx * n.x + dy * n.y; return u > -.085 && u < .09 && Math.hypot(dx - n.x * u, dy - n.y * u, dz) < R + .035; }; return around(geo, connected(geo, (x, y, z) => Math.hypot(x - p[0], y - p[1], z - p[2]) < R + .1, inside)); }, p); cab.n = n; }
    if (F.cut) { const { above, whole, at, axis } = F.cut; cab.pivot = piece(0, geo => { const P = geo.attributes.position.array; return above ? around(geo, (i, j, k) => P[i * 3 + 1] + P[j * 3 + 1] + P[k * 3 + 1] > above * 3 && P[i * 3] > .1, true) : around(geo, connected(geo, (x, y, z) => x > whole[0] && y > whole[1] && Math.abs(z) < whole[5] && x < whole[3] && y < whole[4], (x, y, z) => x > whole[0] && y > whole[1] && z > whole[2] && x < whole[3] && y < whole[4] && z < whole[5])); }, at); cab.axis = V(...axis).normalize(); }
    if (C) { const k = C.built ||= makeCabin(C); cab.eye = C.eye; cab.wheel = C.wheel; cab.built = k; mesh.add(k.group); undo.push(() => mesh.remove(k.group));
      if (o.real) { const m = o.real.m, main = body0(o), old = main.geometry, P = old.attributes.position.array, [[fx, fy]] = C.ws, out = (x, y, z) => y > C.belt[0] - .02 && x < fx + .22 && !(C.bed && x < C.back - .12) && Math.abs(z) < (C.side || .80) && !(x > fx - .12 && y < fy + .10 && Math.abs(z) > .6) || C.bed && x > C.back && x < fx - (C.any ? 0 : .12) && y > C.floor && Math.abs(z) < (C.any ? C.side : C.wide[1] + .005), gone = i => out(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]),
        off = (i, j, k) => gone(i) && gone(j) && gone(k) || C.any && (gone(i) || gone(j) || gone(k)) || C.bed && (gone(i) || gone(j) || gone(k)) && out(...[0, 1, 2].map(a => (P[i * 3 + a] + P[j * 3 + a] + P[k * 3 + a]) / 3)) /* large panes of glass reach beyond the frame */; const fp = m.ready && m.fp || around(old, off, true); if (m.ready) m.fp = fp; main.geometry = fp[0]; undo.push(() => { main.geometry = old; }); }
      else { const old = mesh.material; mesh.material = onlyShadow; undo.push(() => { mesh.material = old; }); } }
  }
  function leave() { if (!cab) return; for (const f of cab.undo) f(); cab = null; }

  /** A hand round a bar: middle, where the thumb points, where the fingers point (all in the body's frame) */
  function grip(o, G, thumb, fingers, shoulder, drop) {
    const pole = V(o.s * .38, -1, drop); let h, el; // twice: the hand follows the forearm, so that the wrist stays nearly straight
    for (let i = 0; i < 3; i++) { h = own.palm(o, G, fingers, thumb, true); hold.set(o.s * GRIP.x, GRIP.y, GRIP.z).applyQuaternion(h.quaternion); W.copy(G).sub(hold); el = own.joint(shoulder, W, ARM, pole, b); if (i < 2) { a.subVectors(b, el).normalize(); if (!i) thumb.normalize().addScaledVector(a, -.62 * thumb.dot(a)).normalize(); fingers.multiplyScalar(.3).add(a); fingers.addScaledVector(thumb, -fingers.dot(thumb)).normalize(); } }
    h.position.copy(b); own.arm(o, shoulder, el, b.clone());
  }
  function seat(dt, o) {
    const s = drive.state, k = o.k, { F, eye: E, wheel } = cab, yaw = g.yaw(), pitch = g.pitch(), rel = wrap(yaw - (o.h - Math.PI / 2)), sp = Math.abs(s.f), acc = clamp((s.f - lastF) / Math.max(dt, .004), -12, 12); lastF = s.f; lag += (acc - lag) * Math.min(1, dt * 4);
    group.scale.setScalar(1); group.position.copy(o.mesh.position); group.quaternion.copy(o.mesh.quaternion).multiply(turn);
    // the head, in the frame of the body
    const shake = Math.min(1, sp / 12) * (k.bike ? .0016 : .0009), t = performance.now() / 1000, sway = clamp(-lag * .0035, -.03, .03); toBody(E[0] - NECK + sway, E[1] - .13 + shake * Math.sin(t * 31) * Math.sin(t * 7.3), E[2], c); if (s.hit > 1) c.y += Math.sin(t * 90) * .004 * Math.min(5, s.hit); if (!k.open || !k.bike && wheel) { const t = ease(clamp((Math.abs(rel) - 1.5) / .9, 0, 1)); c.x -= Math.min(.30, E[2]) * t; c.z -= .10 * t; } const neck = c.clone(); head(neck, rel, pitch, k.bike ? 1 : .75, eye);
    S.set(E[2], E[1] - UP, NECK - E[0] - sway); const hip = F.hip || [E[0] - .22, E[1] - .53]; toBody(hip[0], hip[1], E[2], H); H.x = S.x;
    // hands: on the bar, or on the wheel
    const grips = [];
    if (F.grip) { const [p, thumb] = F.grip, pivot = cab.bar || cab.pivot, axis = cab.axis; if (cab.pivot) cab.pivot.quaternion.setFromAxisAngle(axis, -s.steer); for (const o of [own.L, own.R]) { b.set(p[0], p[1], p[2] * o.s); f.set(thumb[0], thumb[1], thumb[2] * o.s); if (pivot) { b.sub(pivot.position).applyQuaternion(pivot.quaternion).add(pivot.position); f.applyQuaternion(pivot.quaternion); } grips.push([o, toBody(b.x, b.y, b.z), toBody(f.x, f.y, f.z), null]); } }
    else if (wheel) { const [p, R, lean] = wheel, turned = s.steer * 3.1, held = Math.sign(turned) * 1.25 * Math.tanh(Math.abs(turned) / 1.25), n = f.set(-Math.cos(lean), Math.sin(lean), 0).clone(), u = V(Math.sin(lean), Math.cos(lean), 0); if (cab.pivot) cab.pivot.quaternion.setFromAxisAngle(n, -turned); if (cab.built) cab.built.wheel.quaternion.copy(q.setFromAxisAngle(n, -turned)).multiply(cab.built.base);
      for (const o of [own.L, own.R]) { const w = (o.s > 0 ? .38 : Math.PI - .38) - held, z = Math.cos(w), v = Math.sin(w), at = V(p[0] + u.x * R * v, p[1] + u.y * R * v, p[2] + R * z), tan = V(u.x * z, u.y * z, -v).multiplyScalar(o.s); const flat = clamp(.28 + (lean - .6) * 1.4, .22, .75), e = 1 - flat; /* on a flat truck wheel the hands lie over the rim */ grips.push([o, toBody(at.x, at.y, at.z), toBody(tan.x * e - u.x * v * flat, tan.y * e - u.y * v * flat, tan.z * e - z * flat), toBody(-n.x * e + flat, -n.y * e, 0)]); } }
    if (cab.built) { const v = clamp(Math.hypot(s.f, s.side) * 3.6 / 160, 0, 1), rev = clamp(.1 + ((sp * 3.6 % 34) / 34) * .32 + sp * .002, .1, .8); cab.built.pins.forEach((p, i) => { const x = -2.35 + 4.71 * (i ? rev : v); p.rotation.x += (x - p.rotation.x) * Math.min(1, dt * 7); }); }
    { let far = 0; for (const [o, G] of grips) far = Math.max(far, a.set(S.x + o.s * SHOULDER, S.y, S.z).distanceTo(G) - .615); reach += (Math.max(0, far) - reach) * Math.min(1, dt * 10); if (far > 0 && grips[0]) { a.copy(grips[0][1]).add(grips[1][1]).multiplyScalar(.5).sub(S).normalize(); S.addScaledVector(a, Math.min(.22, reach)); } } // lean forward when the bar is far
    own.core(S, H, RIGHT);
    for (const [o, G, thumb, dir] of grips) { const p = V(S.x + o.s * SHOULDER, S.y - .01, S.z); a.subVectors(G, p).normalize(); const fingers = dir ? dir.multiplyScalar(1).addScaledVector(a, .55) : a.clone().add(V(0, .12, 0)); fingers.addScaledVector(thumb, -fingers.dot(thumb) / thumb.lengthSq()).normalize(); grip(o, G, thumb, fingers, p, .25); }
    // legs: on the pegs, the footboard or the pedals; a rider puts the left foot down when standing still
    lift += ((k.bike && sp < .7 ? 1 : 0) - lift) * Math.min(1, dt * 6); const gas = g.keys.KeyW || g.keys.ArrowUp ? 1 : 0, brake = g.keys.KeyS || g.keys.ArrowDown ? 1 : 0;
    for (const o of [own.L, own.R]) { const h = V(H.x + o.s * HIP, H.y, H.z), an = V(), toe = V(o.s * .12, F.toe !== undefined ? -.12 : .42 - (o.s > 0 ? .22 * Math.max(gas, brake) : 0), -1);
      if (F.foot) { toBody(F.foot[0], F.foot[1], F.foot[2] * o.s, an); if (F.down && o.s < 0) { toBody(F.down[0], F.down[1], -F.down[2], b); an.lerp(b, lift); toe.y *= 1 - lift; } } else { const x = cab.built ? CABINS[o0(cab.o)].dash + .02 : wheel[0][0] + .16, y = cab.built ? CABINS[o0(cab.o)].floor + .10 : (wheel[0][1] - .60); toBody(x, y, E[2] + (o.s > 0 ? (brake ? .03 : .10) : -.15), an); }
      const kn = own.joint(h, an, LEG, V(o.s * (F.knee ?? .30) * (k.bike ? .35 : 1), k.bike ? .55 : 1, -1), b); own.leg(o, h, kn, b.clone(), toe.normalize(), V(0, 1, .2 * toe.y)); }
    // back to the world, leaning with the vehicle
    group.updateMatrixWorld(); group.localToWorld(eye); q.setFromAxisAngle(Y, o.h).invert().premultiply(o.mesh.quaternion); if (k.bike) q.slerp(q2.identity(), .35); l.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).applyQuaternion(q); camera.up.set(0, 1, 0).applyQuaternion(q);
    const fov = (k.bike ? 74 : 67) + Math.min(k.bike ? 8 : 6, sp * .3); if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  }
  const o0 = o => o.real ? o.real.m.file : o.kind.replace(/[A-Z]$/, '');

  return {
    own, seated: () => cab,
    /** The same clothes as the body others see (LOOKS in protocol.js) */
    dress: look => dye(own, DRESS[look]),
    /** After every step of the game. w: how the walk goes; null while flying */
    step(dt, w) {
      const third = g.third(), o = drive.current(); if (!w) { leave(); group.visible = false; blend = 0; ride = null; first = !third; was.copy(camera.position); lastYaw = g.yaw(); return; }
      if (third === first || (!third && o !== ride)) { off.copy(was).sub(me); blend = off.length() < 14 ? 1 : 0; dYaw = third === first ? 0 : wrap(lastYaw - g.yaw()); if (!third && !o) facing = g.yaw(); lastF = drive.state.f; } first = !third; ride = o;
      if (third || cab && cab.o !== o) leave(); if (!third && o && !cab) enter(o);
      if (!third) { if (o) seat(dt, o); else foot(dt, w); camera.position.copy(eye); } else if (blend > 0) eye.set(me.x, me.y + (o ? 1.2 : 1.6), me.z);
      if (blend > 0) { blend = Math.max(0, blend - dt / BLEND); const t = ease(blend); camera.position.lerp(a.copy(me).add(off), t); if (!third) l.applyAxisAngle(Y, dYaw * t); }
      const close = camera.position.distanceTo(eye) < .7; if (!third) { camera.lookAt(a.copy(camera.position).add(l)); camera.up.set(0, 1, 0); group.visible = close; body.visible = !close && (!o || !!o.k.open); } else { group.visible = false; if (blend > 0 && close) body.visible = false; }
      was.copy(camera.position); lastYaw = g.yaw();
    },
    /** Riding along: no wheel or handlebar in one's hands, only the view that drive.js has set, in the same cabin as the driver's */
    ride() { const o = drive.current(); if (cab && (g.third() || cab.o !== o)) leave(); if (!g.third() && !cab && !o.k.open) enter(o); group.visible = false; blend = 0; ride = o; first = !g.third(); was.copy(camera.position); lastYaw = g.yaw(); },
    remember() { try { localStorage.setItem(KEEP, g.third() ? 'third' : 'first'); } catch { } },
    /** A moving vehicle's own shadow must be new in every picture: one sits inside it */
    fresh: () => !!cab && Math.abs(drive.state.f) > .3,
  };
}
