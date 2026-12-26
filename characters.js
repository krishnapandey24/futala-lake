// People with real bodies and real movements (Microsoft Rocketbox, MIT licence; made ready by scripts/characters).
// The bones of everybody in the picture lie in one table (a picture for the graphics chip): one line per person, three points per bone. A figure's own frame: right +x, up +y, forward -z, feet at 0.
import * as THREE from 'three';

export const CAST = ['sweater', 'henley', 'shirt', 'office', 'kurta', 'hoodie', 'dark', 'formal', 'guard', 'jacket', 'scarf', 'tee', 'cardigan', 'saree', 'salwar', 'suit', 'maroon'];
const B = 52, ROW = B * 4 + 4, SIDE = [6, 29], THIGH = 0, CALF = 1, FOOT = 2, TOE = 3, UPPER = 5, FORE = 6, HAND = 7, FINGER = 8, NECK = 4, HEAD = 5; // where the bones lie: six in the middle, then 23 for the left and 23 for the right side
const IDLES = ['idle1', 'idle2', 'idle3', 'idle4', 'breathe', 'look'], FADE = .55, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ------------------------------------------------------------- loading
const open = buf => { const n = new DataView(buf).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), 4 + n]; };
async function picture(buf, srgb, soft) { const t = new THREE.Texture(await createImageBitmap(new Blob([buf], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = soft; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
export async function loadCast(load, breathe = async () => { }) {
  const raw = await load('characters/clips.bin'), [head, at] = open(raw), clips = {}, parent = Int8Array.from(head.parent);
  for (const [k, c] of Object.entries(head.clips)) clips[k] = { d: new Int16Array(raw, at + c.at, c.n * ROW), n: c.n - 1, fps: c.fps, speed: c.speed, hip: c.hip, loop: c.loop, long: (c.n - 1) / c.fps, stride: c.speed * (c.n - 1) / c.fps };
  for (const s of 'mf') clips[s + '.sprint'] = sprint(clips[s + '.run']);
  const people = {}; await Promise.all(CAST.map(async name => {
    const [bin, col, nor] = await Promise.all(['.bin', '.webp', '_n.webp'].map(e => load(`characters/${name}${e}`))), [h, start] = open(bin); await breathe();
    const lods = h.lods.map(({ at: [p, n, u, j, w, i] }) => { const g = new THREE.BufferGeometry(), P = new Int16Array(bin, start + p[0], p[1]), pos = new Float32Array(p[1] / 4 * 3); for (let a = 0, b = 0; a < P.length; a += 4) { pos[b++] = P[a] / 16000; pos[b++] = P[a + 1] / 16000; pos[b++] = P[a + 2] / 16000; }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, start + n[0], n[1]), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, start + u[0], u[1]), 2, true)); g.setAttribute('jointI', new THREE.BufferAttribute(new Uint8Array(bin, start + j[0], j[1]), 4)); g.setAttribute('jointW', new THREE.BufferAttribute(new Uint8Array(bin, start + w[0], w[1]), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, start + i[0], i[1]), 1)); return g; });
    const q = Float32Array.from(h.q.flat()), back = q.map((v, i) => i % 4 === 3 ? v : -v), rest = new Float32Array(B * 4); for (let j = 0; j < B; j++) { const k = parent[j]; if (k < 0) for (let i = 0; i < 4; i++) rest[j * 4 + i] = q[j * 4 + i]; else times(back, k * 4, q, j * 4, rest, j * 4); }
    people[name] = { name, sex: h.sex, lods, map: await picture(col, true, 4), folds: await picture(nor, false, 2), rest, back, p: Float32Array.from(h.p.flat()), o: Float32Array.from(h.o.flat()), hip: h.p[0][1], mean: h.mean || .2, mean2: h.mean2 || .2, skirt: h.skirt || 0 };
  })); return { clips, parent, people };
}
function times(a, i, b, j, o, k) { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; }
/** A faster run than was recorded: the same movement with longer steps */
function sprint(run) {
  const d = Float32Array.from(run.d), n = run.n + 1, m = new Float32Array(4), i4 = new Float32Array(4), e = new Float32Array(4), r = new Float32Array(4);
  const more = (j, k) => { m.fill(0); for (let f = 0; f < n; f++) { const a = f * ROW + j * 4; for (let i = 0; i < 4; i++) m[i] += d[a + i]; } const l = Math.hypot(...m); for (let i = 0; i < 4; i++) { m[i] /= l; i4[i] = i < 3 ? -m[i] : m[i]; }
    for (let f = 0; f < n; f++) { const a = f * ROW + j * 4; for (let i = 0; i < 4; i++) r[i] = d[a + i] / 32767; times(i4, 0, r, 0, e, 0); const s = e[3] < 0 ? -1 : 1, t = Math.acos(clamp(e[3] * s, -1, 1)), u = Math.sin(t), g = u > 1e-5 ? Math.sin(t * k) / u : k; for (let i = 0; i < 3; i++) e[i] *= s * g; e[3] = Math.cos(t * k); times(m, 0, e, 0, r, 0); const q = r[0] * d[a] + r[1] * d[a + 1] + r[2] * d[a + 2] + r[3] * d[a + 3] < 0 ? -1 : 1; for (let i = 0; i < 4; i++) d[a + i] = r[i] * q * 32767; } };
  for (const s of SIDE) { more(s + THIGH, 1.5); more(s + CALF, 1.12); more(s + UPPER, 1.3); } const long = .66; return { ...run, d, fps: run.n / long, long, speed: 5.1, stride: 5.1 * long };
}

// ------------------------------------------------------------- the material: bends the body as the bones say
const BEND = `
attribute vec4 jointI;attribute vec4 jointW;attribute float row;uniform highp sampler2D bones;
mat4 bent(){int y=int(row+.5);vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);for(int i=0;i<4;i++){float w=jointW[i];if(w>0.){int x=int(jointI[i]+.5)*3;a+=w*texelFetch(bones,ivec2(x,y),0);b+=w*texelFetch(bones,ivec2(x+1,y),0);c+=w*texelFetch(bones,ivec2(x+2,y),0);}}return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}`;
function clothes(p, bones) {
  const m = new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.folds, roughness: .84, alphaTest: .38, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.bones = bones; s.uniforms.mean = { value: new THREE.Vector2(p.mean, p.mean2) };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}\nattribute vec4 dye;attribute vec3 dye2;varying vec4 vDye;varying vec3 vDye2;`).replace('#include <beginnormal_vertex>', 'mat4 bend=bent();vec3 objectNormal=mat3(bend)*normal;vDye=dye;vDye2=dye2;').replace('#include <begin_vertex>', 'vec3 transformed=(bend*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vDye;varying vec3 vDye2;uniform vec2 mean;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{vec2 top=texture2D(normalMap,vMapUv).ba;top=vec2(top.x,min(1.,(1.-top.y)*1.64))*vDye.a;float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vDye.rgb*clamp(l/mean.x,0.,1.9),top.x);diffuseColor.rgb=mix(diffuseColor.rgb,vDye2*clamp(l/mean.y,0.,1.9),top.y);}`)
      .replace('#include <normal_fragment_maps>', '{vec3 k=vec3(texture2D(normalMap,vNormalMapUv).xy*2.-1.,0.);k.z=sqrt(max(.05,1.-dot(k.xy,k.xy)));normal=normalize(tbn*k);}'); };
  m.customProgramCacheKey = () => 'characters'; return m;
}
function shade(p, bones) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: p.map, alphaTest: .5, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.bones = bones; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <begin_vertex>', 'vec3 transformed=(bent()*vec4(position,1.)).xyz;'); }; m.customProgramCacheKey = () => 'characters shade'; return m; }

// ------------------------------------------------------------- everybody in the picture
/** most: how many can be in the picture at once */
export function makeActors({ scene, camera, cast, most = 220 }) {
  const { clips, parent, people } = cast, table = new Float32Array(B * 3 * 4 * most), tex = new THREE.DataTexture(table, B * 3, most, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; const bones = { value: tex };
  const sets = {}; let drawn = 0, posed = 0, frame = 0; const free = Array.from({ length: most }, (_, i) => most - 1 - i), holders = new Set();
  const room = (geo, n) => { const own = { row: 1, dye: 4, dye2: 3 }; for (const k in own) { own[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * own[k]), own[k]); own[k].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, own[k]); } return own; };
  for (const p of Object.values(people)) { const mat = clothes(p, bones), dark = shade(p, bones); sets[p.name] = p.lods.map((geo, q) => { const n = [16, 40, 60][q], m = new THREE.InstancedMesh(geo, mat, n); m.customDepthMaterial = dark; m.castShadow = q < 2; m.receiveShadow = q < 2; m.frustumCulled = false; m.count = 0; m.visible = false; m.name = `${p.name} ${q}`; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return { m, own: room(geo, n), most: n }; }); }

  const phones = new THREE.InstancedMesh(new THREE.BoxGeometry(.145, .009, .07), new THREE.MeshStandardMaterial({ color: 0x101114, roughness: .3 }), 40); phones.frustumCulled = false; phones.count = 0; phones.visible = false; scene.add(phones);
  // ---- working out a pose
  const Q = new Float32Array(B * 4), G = new Float32Array(B * 4), P = new Float32Array(B * 3), hip = new Float32Array(3); let total = 0;
  const clear = () => { Q.fill(0); hip.fill(0); total = 0; };
  function add(c, at, w) { // a moment of a movement, mixed in with weight w
    const D = c.d, i = Math.min(c.n - 1, at | 0), f = at - i, a = i * ROW, b = a + ROW, u = w * (1 - f) / 32767, v = w * f / 32767;
    for (let k = 0; k < B * 4; k += 4) { const x = D[a + k] * u + D[b + k] * v, y = D[a + k + 1] * u + D[b + k + 1] * v, z = D[a + k + 2] * u + D[b + k + 2] * v, q = D[a + k + 3] * u + D[b + k + 3] * v, s = x * Q[k] + y * Q[k + 1] + z * Q[k + 2] + q * Q[k + 3] < 0 ? -1 : 1; Q[k] += x * s; Q[k + 1] += y * s; Q[k + 2] += z * s; Q[k + 3] += q * s; }
    const h = B * 4, g = 32767 / 16000 / c.hip; hip[0] += (D[a + h] * u + D[b + h] * v) * g; hip[1] += (D[a + h + 1] * u + D[b + h + 1] * v) * g; hip[2] += (D[a + h + 2] * u + D[b + h + 2] * v) * g; total += w;
  }
  const settle = () => { for (let k = 0; k < B * 4; k += 4) { const l = 1 / Math.sqrt(Q[k] * Q[k] + Q[k + 1] * Q[k + 1] + Q[k + 2] * Q[k + 2] + Q[k + 3] * Q[k + 3] || 1); Q[k] *= l; Q[k + 1] *= l; Q[k + 2] *= l; Q[k + 3] *= l; } if (total) for (let i = 0; i < 3; i++) hip[i] /= total; };
  const t4 = new Float32Array(4), t5 = new Float32Array(4);
  const before = (x, y, z, w, j) => { t4[0] = x; t4[1] = y; t4[2] = z; t4[3] = w; times(t4, 0, G, j * 4, t5, 0); G.set(t5, j * 4); }; // turns a bone in the figure's frame
  /** From the pelvis outward: where every bone is and how it is turned */
  function reach(who, from, to, look) {
    const o = who.o; for (let j = from; j < to; j++) { const k = parent[j], a = j * 4, c = j * 3; if (k < 0) { G[a] = Q[a]; G[a + 1] = Q[a + 1]; G[a + 2] = Q[a + 2]; G[a + 3] = Q[a + 3]; continue; }
      const b = k * 4, x = G[b], y = G[b + 1], z = G[b + 2], w = G[b + 3], ox = o[c], oy = o[c + 1], oz = o[c + 2], tx = 2 * (y * oz - z * oy), ty = 2 * (z * ox - x * oz), tz = 2 * (x * oy - y * ox); P[c] = P[k * 3] + ox + w * tx + y * tz - z * ty; P[c + 1] = P[k * 3 + 1] + oy + w * ty + z * tx - x * tz; P[c + 2] = P[k * 3 + 2] + oz + w * tz + x * ty - y * tx; times(G, b, Q, a, G, a);
      if (look) { if (j > 0 && j < 4 && look[2]) before(-Math.sin(look[2] / 6), 0, 0, Math.cos(look[2] / 6), j); if (j === NECK || j === HEAD) { const u = look[0] * .25, v = look[1] * .25; before(0, Math.sin(u), 0, Math.cos(u), j); before(Math.cos(look[0]) * Math.sin(v), 0, -Math.sin(look[0]) * Math.sin(v), Math.cos(v), j); } } }
  }
  // a bone from the way it points (x) and the hinge (z)
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), MM = new THREE.Matrix4(), qq = new THREE.Quaternion();
  const point = (j, x, z) => { X.copy(x).normalize(); Z.copy(z).addScaledVector(X, -z.dot(X)).normalize(); Y.crossVectors(Z, X); MM.makeBasis(X, Y, Z); qq.setFromRotationMatrix(MM); G[j * 4] = qq.x; G[j * 4 + 1] = qq.y; G[j * 4 + 2] = qq.z; G[j * 4 + 3] = qq.w; };
  const S = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), E = new THREE.Vector3(), N = new THREE.Vector3(), W = new THREE.Vector3(), A1 = new THREE.Vector3(), H1 = new THREE.Vector3();
  const get = (j, v) => v.set(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]), set = (j, v) => { P[j * 3] = v.x; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z; };
  /** Arm or leg: bone a and b reach so that the end is at `to`; the elbow or knee goes towards `pole` */
  function stretch(who, a, to, pole) { const b = a + 1, c = a + 2, l1 = Math.hypot(who.o[b * 3], who.o[b * 3 + 1], who.o[b * 3 + 2]), l2 = Math.hypot(who.o[c * 3], who.o[c * 3 + 1], who.o[c * 3 + 2]); get(a, S); D.subVectors(to, S); const d = clamp(D.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .002); D.normalize(); U.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); E.copy(S).addScaledVector(D, x).addScaledVector(U, h); N.crossVectors(D, U); W.copy(S).addScaledVector(D, d);
    point(a, A1.subVectors(E, S), N); point(b, A1.subVectors(W, E), N); set(b, E); set(c, W); return W; }
  const curl = (who, s, k, deep) => { for (let f = 0; f < 5; f++) for (let i = 0; i < 3; i++) { const j = s + FINGER + f * 3 + i, a = (f ? [.95, 1.25, .8][i] : [.15, .45, .55][i]) * k * deep, r = who.rest; t4[0] = r[j * 4]; t4[1] = r[j * 4 + 1]; t4[2] = r[j * 4 + 2]; t4[3] = r[j * 4 + 3]; t5[0] = t5[1] = 0; t5[2] = Math.sin(a / 2); t5[3] = Math.cos(a / 2); times(t4, 0, t5, 0, Q, j * 4); } };
  /** Sitting: legs to the pegs or the floor, hands to the bar or on the thighs. All places in the figure's frame */
  function sit(who, z) {
    for (const [i, s] of SIDE.entries()) { const k = i ? 1 : -1, foot = z.feet[i]; stretch(who, s + THIGH, H1.set(foot[0], foot[1], foot[2]), A1.clone().set(k * z.knee, z.kneeUp, -1)); const t = foot[3] || 0; point(s + FOOT, H1.set(0, -Math.cos(t), Math.sin(t)), N.set(1, 0, k * .2)); reach(who, s + TOE, s + TOE + 1); }
    for (const [i, s] of SIDE.entries()) { const k = i ? 1 : -1, g = z.hands?.[i], p = s + HAND; reach(who, s + TOE + 1, s + UPPER + 1); const fingers = new THREE.Vector3(), thumb = new THREE.Vector3(), at = new THREE.Vector3(), palm = new THREE.Vector3();
      if (g) { curl(who, s, 1, 1); thumb.set(...g.thumb).normalize(); at.set(...g.at); get(s + UPPER, fingers).sub(at).negate().normalize(); fingers.y += .1; }
      else { get(s + THIGH, fingers); get(s + CALF, at); const l = .74; palm.set(at.x - fingers.x, at.y - fingers.y, at.z - fingers.z); at.set(fingers.x + palm.x * l - k * .01, fingers.y + palm.y * l + .085, fingers.z + palm.z * l); fingers.copy(palm).normalize(); thumb.set(-k, .1, 0); }
      for (let n = 0; n < 3; n++) { fingers.addScaledVector(thumb, -fingers.dot(thumb)).normalize(); palm.crossVectors(thumb, fingers).multiplyScalar(k); // the hand: x along the fingers, y out of the palm
        W.copy(at).addScaledVector(fingers, g ? -.088 : -.06).addScaledVector(palm, g ? -.032 : 0); H1.copy(W); stretch(who, s + UPPER, H1, A1.clone().set(k * (g ? .55 : .8), -1, g ? .35 : .5)); if (g && n < 2) { A1.subVectors(W, E).normalize(); fingers.multiplyScalar(.35).add(A1); if (!n) thumb.addScaledVector(A1, -.5 * thumb.dot(A1)).normalize(); } }
      N.copy(thumb).multiplyScalar(k); point(p, fingers, N); reach(who, s + FINGER, s + 23); }
  }
  function write(who, row, fine) { // the pose as twelve numbers per bone
    let o = row * B * 12; const { back: b, p } = who; for (let j = 0; j < B; j++, o += 12) { const g = j >= 6 && (j - 6) % 23 >= FINGER && !fine ? (j < 29 ? SIDE[0] : SIDE[1]) + HAND : j, a = g * 4; times(G, a, b, a, t4, 0); const x = t4[0], y = t4[1], z = t4[2], w = t4[3], r0 = 1 - 2 * (y * y + z * z), r1 = 2 * (x * y - z * w), r2 = 2 * (x * z + y * w), r3 = 2 * (x * y + z * w), r4 = 1 - 2 * (x * x + z * z), r5 = 2 * (y * z - x * w), r6 = 2 * (x * z - y * w), r7 = 2 * (y * z + x * w), r8 = 1 - 2 * (x * x + y * y), c = g * 3, u = p[c], v = p[c + 1], q = p[c + 2];
      table[o] = r0; table[o + 1] = r1; table[o + 2] = r2; table[o + 3] = P[c] - r0 * u - r1 * v - r2 * q; table[o + 4] = r3; table[o + 5] = r4; table[o + 6] = r5; table[o + 7] = P[c + 1] - r3 * u - r4 * v - r5 * q; table[o + 8] = r6; table[o + 9] = r7; table[o + 10] = r8; table[o + 11] = P[c + 2] - r6 * u - r7 * v - r8 * q; }
  }

  // ---- one person
  /** name: who of the cast; seed: makes the same one stand and walk the same way each time */
  function actor(name, seed = Math.random()) {
    const who = people[name], x = who.sex, walk = x === 'm' ? ['walk1', 'walk2', 'walk3'][Math.floor(seed * 2.999)] : ['walk1', 'walk2'][Math.floor(seed * 1.999)], gaits = ['stroll', walk, 'fast', 'jog', 'run', 'sprint'].map(k => clips[`${x}.${k}`]).sort((a, b) => a.speed - b.speed);
    return { who, gaits, act: 'idle', phase: seed, v: 0, w: 0, clip: null, t: 0, old: null, ot: 0, fade: 0, row: -1, seen: -1, late: 0, look: [0, 0, 0], turned: 0, seed, dye: [1, 1, 1, 0], dye2: [1, 1, 1], tilt: 0, roll: 0 };
  }
  const next = a => { const x = a.who.sex, l = a.act === 'idle' ? IDLES : a.act === 'sit' ? ['sit', 'sit', 'sitlook'] : [a.act]; a.seed = a.seed * 9301.7 % 1; return clips[`${x}.${l[Math.floor(a.seed * l.length)]}`]; };
  /** how: { speed, turn: how fast it turns (rad/s), act, look: [yaw, pitch] of the head against the body, seat } */
  function pose(a, dt, how, fine) {
    const { who } = a, act = how.seat ? 'sit' : how.act || 'idle'; if (act !== a.act || !a.clip) { a.act = act; const c = next(a); if (a.clip) { a.old = a.clip; a.ot = a.t; a.fade = FADE; } a.clip = c; a.t = a.old ? 0 : a.seed * c.long * .8; }
    a.t += dt; if (a.t > a.clip.long - FADE) { a.old = a.clip; a.ot = a.t; a.fade = FADE; a.clip = next(a); a.t = 0; } if (a.old) { a.ot = Math.min(a.old.long, a.ot + dt); a.fade -= dt; if (a.fade <= 0) a.old = null; }
    clear(); const speed = how.seat ? 0 : how.speed || 0, spin = Math.abs(how.turn || 0), goal = speed > .12 ? 1 : spin > .7 ? .45 : 0; a.w += (goal - a.w) * (1 - Math.exp(-dt * (goal ? 9 : 6))); if (a.w < .01 && !goal) a.w = 0; if (a.w > .99) a.w = 1; if (how.seat) a.w = 0; a.v += (speed - a.v) * Math.min(1, dt * 9);
    const e = a.old ? a.fade / FADE : 0, m = e * e * (3 - 2 * e), still = 1 - a.w; if (still > 0) { add(a.clip, a.t * a.clip.fps, still * (1 - m)); if (a.old) add(a.old, a.ot * a.old.fps, still * m); }
    if (a.w > 0) { const L = a.gaits, big = who.hip / L[0].hip, v = Math.max(a.v, .35) / big; let i = 0; while (i < L.length - 2 && v > L[i + 1].speed) i++; const g = L[i], h = L[i + 1], k = clamp((v - g.speed) / (h.speed - g.speed), 0, 1), stride = (g.stride + (h.stride - g.stride) * k) * big; a.phase = (a.phase + dt * Math.max(a.v / stride, goal === 1 ? 0 : .75)) % 1; if (k < 1) add(g, a.phase * g.n, a.w * (1 - k)); if (k > 0) add(h, a.phase * h.n, a.w * k); }
    settle(); if (who.skirt) for (const s of SIDE) { const k = (s + CALF) * 4; for (let i = 0; i < 3; i++) Q[k + i] *= who.skirt; Q[k + 3] = Math.sqrt(1 - Math.min(1, Q[k] ** 2 + Q[k + 1] ** 2 + Q[k + 2] ** 2)) * (Q[k + 3] < 0 ? -1 : 1); } // shorter steps in a long skirt
    P[0] = hip[0] * who.hip; P[1] = hip[1] * who.hip; P[2] = hip[2] * who.hip;
    const l = a.look, r = Math.min(1, dt * 5), want = how.look; l[0] += ((want ? clamp(wrap(want[0]), -1.15, 1.15) : 0) - l[0]) * r; l[1] += ((want ? clamp(want[1], -.6, .5) : 0) - l[1]) * r; l[2] = how.seat ? how.seat.lean : 0; const z = how.seat; if (z) { P[0] = z.hip[0]; P[1] = z.hip[1]; P[2] = z.hip[2]; }
    if (z) { reach(who, 0, 6, l); for (const s of SIDE) reach(who, s, s + 1); sit(who, z); }
    else { reach(who, 0, B, l); let low = 9; for (const s of SIDE) low = Math.min(low, P[(s + FOOT) * 3 + 1] - .1, P[(s + TOE) * 3 + 1] - .004); const up = low < 0 ? -low : -Math.max(0, low - .02 - clamp((a.v - 2) * .02, 0, .06) * a.w); if (up) for (let j = 0; j < B; j++) P[j * 3 + 1] += up; }
    if (act === 'phone') { const h = SIDE[1] + HAND, k = h * 4; qq.set(G[k], G[k + 1], G[k + 2], G[k + 3]); (a.phone ||= new THREE.Matrix4()).makeRotationFromQuaternion(qq).setPosition(A1.set(.085, .03, 0).applyQuaternion(qq).add(get(h, H1))); } else a.phone = null;
    write(who, a.row, fine); posed++;
  }
  const M = new THREE.Matrix4(), view = new THREE.Frustum(), VP = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.3);
  return {
    actor, sets, table, bones: () => ({ P, G, Q }), counts: () => ({ drawn, posed, held: holders.size }), clips,
    begin() { frame++; drawn = posed = phones.count = 0; for (const k in sets) for (const s of sets[k]) s.m.count = 0; view.setFromProjectionMatrix(VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); },
    /** Puts someone into the picture: matrix: where; d: how far from the viewer; how: see pose() */
    show(a, matrix, d, dt, how) {
      const e = matrix.elements; ball.center.set(e[12], e[13] + 1, e[14]); a.late += dt; if (d > 18 && !view.intersectsSphere(ball)) return; const q = d < 11 ? 0 : d < 32 ? 1 : 2;
      if (a.row < 0) { if (!free.length) { let old = null; for (const o of holders) if (o.seen < frame - 1 && (!old || o.seen < old.seen)) old = o; if (!old) return; free.push(old.row); old.row = -1; holders.delete(old); } a.row = free.pop(); holders.add(a); a.seen = -1; }
      const every = d < 22 ? 1 : d < 48 ? 2 : 4; if (a.seen < frame - 8 || (frame + a.row) % every === 0) { pose(a, Math.min(a.late, .25), how, q === 0); a.late = 0; } a.seen = frame;
      const s = sets[a.who.name][q], n = s.m.count; if (n >= s.most) return; s.m.count = n + 1; s.m.setMatrixAt(n, matrix); s.own.row.array[n] = a.row; s.own.dye.array.set(a.dye, n * 4); s.own.dye2.array.set(a.dye2, n * 3); drawn++; if (a.phone && q < 2 && phones.count < 40) phones.setMatrixAt(phones.count++, VP.multiplyMatrices(matrix, a.phone));
    },
    end() { for (const k in sets) for (const s of sets[k]) { s.m.visible = s.m.count > 0; if (s.m.visible) { s.m.instanceMatrix.needsUpdate = true; s.own.row.needsUpdate = s.own.dye.needsUpdate = s.own.dye2.needsUpdate = true; } } phones.visible = phones.count > 0; phones.instanceMatrix.needsUpdate = true; if (posed) tex.needsUpdate = true; },
    drop(a) { if (a.row >= 0) { free.push(a.row); holders.delete(a); a.row = -1; } },
  };
}
