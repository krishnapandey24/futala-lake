// Exact fronts: houses modelled one by one from measurements instead of from the house kit.
// A place (for example friendscolony.js) is a function that gets makePlace()'s tools and describes every wall, opening, column and
// sign in metres. Everything is built in the browser while loading, so a place costs a few kilobytes to download.
//
// Directions: u runs along the front from left to right as seen from the road, d comes out towards the viewer, z is up.
import * as THREE from 'three';

const DEVA = "'Kohinoor Devanagari','Noto Sans Devanagari','Nirmala UI','Devanagari Sangam MN',Mangal,sans-serif", LATIN = "'Helvetica Neue',Arial,sans-serif", SERIF = "Georgia,'Times New Roman',serif";
const srgb = v => v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
// colours are stored as square root and squared again in the shader (as in export_web.py)

/** One text line on a sign. x and y in centimetres from the sign's top left corner; w: longest it may get */
export function line(c, t, x, y, size, fill, { w, bold = 700, align = 'left', font, edge, slant } = {}) {
  c.save(); c.font = `${slant ? 'italic ' : ''}${bold} ${size}px ${font || (/[ऀ-ॿ]/.test(t) ? DEVA : LATIN)}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = fill;
  if (edge) { c.lineWidth = size * .16; c.lineJoin = 'round'; c.strokeStyle = edge; c.strokeText(t, x, y, w); } c.fillText(t, x, y, w); c.restore();
}
export { SERIF, DEVA };
export const fillRect = (c, f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };

// ---- leaves of the trees and creepers: cards with a drawn twig (left half of the picture) or a feathery rain-tree frond (right half)
function twigPicture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.lineCap = 'round'; let q = 7; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
  const leaf = (px, py, a, l, v, wide = .24) => { x.save(); x.translate(px, py); x.rotate(a); const w = R(); x.fillStyle = `rgb(${v * (.92 + w * .1)},${v},${v * (.8 + (1 - w) * .16)})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .4, -l * wide, l, 0); x.quadraticCurveTo(l * .4, l * wide, 0, 0); x.fill(); x.restore(); };
  for (let k = 0; k < 15; k++) { const n = 8 + Math.floor(R() * 4), len = 135 + R() * 80, bend = (R() - .5) * .9; let px = 256 + (R() - .5) * 60, py = 256 + (R() - .5) * 60, d = k * 2.4 + R();
    for (let i = 0; i < n; i++) { const nx = px + Math.cos(d) * len / n, ny = py + Math.sin(d) * len / n; x.strokeStyle = '#6b6248'; x.lineWidth = 3 - i * .2; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; d += bend / n; const v = 125 + k * 6 + R() * 40; for (const e of [-1, 1]) leaf(px, py, d + e * (.65 + R() * .5), 34 + R() * 18, v * (.85 + R() * .15)); } leaf(px, py, d, 40, 230); }
  const pinna = (px, py, d, l, v) => { x.strokeStyle = '#7c7c50'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(d) * l, py + Math.sin(d) * l); x.stroke(); const n = Math.round(l / 11); for (let i = 1; i <= n; i++) { const t = i / n, a = px + Math.cos(d) * l * t, b = py + Math.sin(d) * l * t, m = 25 * Math.min(1, .55 + t) * (t > .8 ? 1.5 - t * .75 : 1); for (const e of [-1, 1]) leaf(a, b, d + e * 1.15, m, v * (.86 + R() * .2), .34); } };
  x.strokeStyle = '#6b6248'; x.lineWidth = 5; x.beginPath(); x.moveTo(520, 256); x.lineTo(900, 256); x.stroke(); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) pinna(560 + i * 62, 256, e * (1.05 - i * .1), 215 - Math.abs(i - 1.5) * 22, 150 + i * 9 + R() * 30); pinna(890, 256, 0, 125, 215);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let twigs; const twigMat = () => { if (twigs) return twigs; twigs = new THREE.MeshLambertMaterial({ map: twigPicture(), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true });
  twigs.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*vColor.rgb*1.95;diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74);vec2 tw=vMapUv*vec2(1024.,512.);diffuseColor.a*=1.+.28*max(0.,.5*log2(max(dot(dFdx(tw),dFdx(tw)),dot(dFdy(tw),dFdy(tw)))));') // full crowns from afar as well
    .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 1\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.1,.7)*directLight.color*RECIPROCAL_PI*.3*pow(saturate(dot(-geometryViewDir,directLight.direction)*.5+.5),3.);\n#endif'); }; return twigs; };

export function makePlaces({ scene, H, normals, mat, detail, solids, posts, floors, ramps = [], anisotropy = 8 }) {
  const ground = (x, y) => H(x, -y);
  /** describe(front, tools) builds one place; its parts become one mesh per material */
  return function place(name, describe, { gain = [1, 1, 1], shutter = 'rib', gloss = .6 } = {}) {   // gain: makes the colours of a place lighter or darker, for the side of the street that lies in the shade or the sun
    const bags = new Map(), signs = []; let random = 1; const rnd = () => (random = random * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * rnd();
    const tones = new Map(), tone = h => tones.get(h) || tones.set(h, (q => q.map(v => Math.round(Math.sqrt(srgb(v / Math.max(1, ...q))) * 255)))([0, 2, 4].map((i, j) => parseInt(h.substr(i, 2), 16) / 255 * gain[j]))).get(h); // too bright: scaled down as a whole, so that the tint stays
    const bag = k => bags.get(k) || bags.set(k, { P: [], C: [], I: [] }).get(k);
    const poly = (k, c, pts) => { const b = bag(k), o = b.P.length / 3, q = tone(c); for (const p of pts) { b.P.push(p[0], p[1], p[2]); b.C.push(q[0], q[1], q[2], 0); } return [b, o]; };

    /** A front: at = its left end on the ground (metres east and north), along = where its right end lies (a point), base = height of its floor; size: everything on it drawn larger or smaller */
    function front(at, along, base, size = 1) {
      const l = Math.hypot(along[0] - at[0], along[1] - at[1]), ex = (along[0] - at[0]) / l, ey = (along[1] - at[1]) / l; base ??= ground(...at);
      const xy = (u, d) => [at[0] + (ex * u + ey * d) * size, at[1] + (ey * u - ex * d) * size], W = (u, z, d) => { const q = xy(u, d); return [q[0], base + z * size, -q[1]]; };
      const f = {
        W, xy, base,
        /** another front, turned: 'right' = the side wall going back from (u, d) on the right, 'left' = the one on the left, coming forward to (u, d), 'back' */
        side(way, u, d, len = 10) { const p = way === 'left' ? xy(u, d - len) : xy(u, d), q = way === 'left' ? xy(u, d) : way === 'right' ? xy(u, d - len) : xy(u - len, d); return front(p, q, base); },
        /** where a point of the map (metres east, north) lies in front of this wall: [u, d] */
        loc: ([x, y]) => [(x - at[0]) * ex + (y - at[1]) * ey, (x - at[0]) * ey - (y - at[1]) * ex],
        moved: (u, d, z = 0) => front(xy(u, d), xy(u + 1, d), base + z * size, size),
        turned(u, d, a, z = 0) { const c = Math.cos(a), s = Math.sin(a); return front(xy(u, d), xy(u + c, d + s), base + z * size, size); },
        /** flat face with any number of corners [u, z, d] */
        face(k, c, pts) { const [b, o] = poly(k, c, pts.map(p => W(...p))); for (let i = 2; i < pts.length; i++) b.I.push(o, o + i - 1, o + i); return f; },
        quad(k, c, u0, u1, z0, z1, d) { return f.face(k, c, [[u0, z0, d], [u1, z0, d], [u1, z1, d], [u0, z1, d]]); },
        box(k, c, u0, u1, z0, z1, d0, d1) {
          const p = [[u0, z0, d1], [u1, z0, d1], [u1, z1, d1], [u0, z1, d1], [u0, z0, d0], [u1, z0, d0], [u1, z1, d0], [u0, z1, d0]]; if (d1 < d0) return f.box(k, c, u0, u1, z0, z1, d1, d0);
          for (const q of [[0, 1, 2, 3], [5, 4, 7, 6], [3, 2, 6, 7], [1, 0, 4, 5], [4, 0, 3, 7], [1, 5, 6, 2]]) f.face(k, c, q.map(i => p[i])); return f;
        },
        /** outline in u and z, given a thickness from d0 to d1 */
        prism(k, c, pts, d0, d1) {
          const t = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []);
          for (const d of [d1, d0]) { const [b, o] = poly(k, c, pts.map(p => W(p[0], p[1], d))); for (const q of t) b.I.push(...(d === d1 ? q : [q[0], q[2], q[1]]).map(i => o + i)); }
          pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; f.face(k, c, [[p[0], p[1], d1], [p[0], p[1], d0], [q[0], q[1], d0], [q[0], q[1], d1]]); }); return f;
        },
        /** outline in u and d, given a height */
        slab(k, c, pts, z0, z1) {
          const t = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []);
          for (const z of [z1, z0]) { const [b, o] = poly(k, c, pts.map(p => W(p[0], z, p[1]))); for (const q of t) b.I.push(...(z === z1 ? [q[0], q[2], q[1]] : q).map(i => o + i)); }
          pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; f.face(k, c, [[p[0], z0, p[1]], [p[0], z1, p[1]], [q[0], z1, q[1]], [q[0], z0, q[1]]]); }); return f;
        },
        /** paving that lies on the ground, whatever its slope */
        drape(k, c, u0, u1, d0, d1, lift = .04) { const n = Math.ceil((u1 - u0) / 2), m = Math.ceil((d1 - d0) / 2), z = (u, d) => ground(...xy(u, d)) - base + lift, at = (i, j) => { const u = u0 + (u1 - u0) * i / n, d = d0 + (d1 - d0) * j / m; return [u, z(u, d), d]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.face(k, c, [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]); return f; },
        /** round bar through points [u, z, d]; r is one radius or one for each point */
        rod(k, c, pts, r, seg = 6, cap = true) {
          const p = pts.map(q => new THREE.Vector3(...W(...q))), b = bag(k), q = tone(c), o = b.P.length / 3, x = new THREE.Vector3(), y = new THREE.Vector3(), t = new THREE.Vector3(); let first = true;
          p.forEach((v, i) => {
            t.subVectors(p[Math.min(i + 1, p.length - 1)], p[Math.max(i - 1, 0)]).normalize(); if (first) { x.set(Math.abs(t.y) > .9 ? 1 : 0, Math.abs(t.y) > .9 ? 0 : 1, 0); first = false; } x.addScaledVector(t, -x.dot(t)).normalize(); y.crossVectors(t, x); const w = (Array.isArray(r) ? r[i] : r) * size;
            for (let j = 0; j < seg; j++) { const a = j / seg * 6.2832 + .3927, g = Math.cos(a) * w, h = Math.sin(a) * w; b.P.push(v.x + x.x * g + y.x * h, v.y + x.y * g + y.y * h, v.z + x.z * g + y.z * h); b.C.push(q[0], q[1], q[2], 0); }
          });
          for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * seg + j, e = o + i * seg + (j + 1) % seg; b.I.push(a, e, e + seg, a, e + seg, a + seg); }
          if (cap) for (const i of [0, p.length - 1]) for (let j = 2; j < seg; j++) b.I.push(o + i * seg, o + i * seg + j - 1, o + i * seg + j); return f;
        },
        /** wall with real openings. holes: [u0, u1, z0, z1, what, options]; what is 'win', 'door', 'room', 'glass', 'shutter' or 'open' */
        wall(k, c, u0, u1, z0, z1, d, holes = [], t = .22) {
          const hs = holes.filter(h => h[1] > u0 && h[0] < u1), us = [...new Set([u0, u1, ...hs.flatMap(h => [Math.max(u0, h[0]), Math.min(u1, h[1])])])].sort((a, b) => a - b), zs = [...new Set([z0, z1, ...hs.flatMap(h => [Math.max(z0, h[2]), Math.min(z1, h[3])])])].sort((a, b) => a - b);
          for (let j = 0; j < zs.length - 1; j++) { let from = null; for (let i = 0; i <= us.length - 1; i++) { const solid = i < us.length - 1 && !hs.some(h => us[i] >= h[0] - 1e-6 && us[i + 1] <= h[1] + 1e-6 && zs[j] >= h[2] - 1e-6 && zs[j + 1] <= h[3] + 1e-6); if (solid && from === null) from = us[i]; if (!solid && from !== null) { f.quad(k, c, from, us[i], zs[j], zs[j + 1], d); from = null; } } }
          for (const [a, b, y, z, what, o = {}] of hs) {
            const deep = o.deep ?? t; f.face(k, c, [[a, y, d], [a, y, d - deep], [a, z, d - deep], [a, z, d]]); f.face(k, c, [[b, y, d], [b, y, d - deep], [b, z, d - deep], [b, z, d]]); f.face(k, c, [[a, z, d], [a, z, d - deep], [b, z, d - deep], [b, z, d]]); f.face(k, c, [[a, y, d], [a, y, d - deep], [b, y, d - deep], [b, y, d]]);
            f.opening(a, b, y, z, d - deep, what, o);
          } return f;
        },
        opening(a, b, y, z, d, what, { frame = '2A2624', n = 2, bars, colour: c = '6A4A34', sill, shade, cross } = {}) {
          const w = .05, bar = (u0, u1, z0, z1, d0 = d, d1 = d + .06) => f.box('plain', frame, u0, u1, z0, z1, d0, d1);
          if (what === 'win' || what === 'glass') {
            f.quad('glass', '26333A', a, b, y, z, d + .01); bar(a, b, y, y + w); bar(a, b, z - w, z); bar(a, a + w, y, z); bar(b - w, b, y, z); for (let i = 1; i < n; i++) bar(a + (b - a) * i / n - w / 2, a + (b - a) * i / n + w / 2, y, z);
            if (cross) bar(a, b, y + (z - y) * cross - w / 2, y + (z - y) * cross + w / 2);
          } else if (what === 'door') { f.box('plain', c, a, b, y, z, d - .02, d + .02); bar(a, a + .07, y, z); bar(b - .07, b, y, z); bar(a, b, z - .07, z); for (let i = 1; i < n; i++) bar(a + (b - a) * i / n - .01, a + (b - a) * i / n + .01, y, z, d + .02, d + .03); }
          else if (what === 'room') f.quad('room', '15161A', a, b, y, z, d);
          else if (what === 'shutter') { f.quad(shutter, c, a, b, y, z, d); f.box('plain', frame, a, b, y, y + .08, d, d + .04); }
          if (bars) for (let i = 1; i < bars; i++) f.rod('plain', frame, [[a + (b - a) * i / bars, y, d + .12], [a + (b - a) * i / bars, z, d + .12]], .008, 4, false);
          if (sill) f.box('plain', sill, a - .08, b + .08, y - .08, y, d, d + .34); if (shade) f.box('wall', shade, a - .12, b + .12, z + .02, z + .1, d, d + .65); return f;
        },
        /** railing along points [u, d] at height z: posts, a top rail and thinner bars between */
        rail(c, path, z, h = 1, { rows = 3, upright = 0, step = 1.4, r = .022, kind = 'plain' } = {}) {
          for (let i = 1; i < path.length; i++) { const [a, da] = path[i - 1], [b, db] = path[i], l = Math.hypot(b - a, db - da), n = Math.max(1, Math.round(l / step)), at = t => [a + (b - a) * t, da + (db - da) * t];
            f.rod(kind, c, [[a, z + h, da], [b, z + h, db]], r * 1.25, 6); for (let j = 1; j <= rows; j++) f.rod(kind, c, [[a, z + h * j / (rows + 1), da], [b, z + h * j / (rows + 1), db]], r * .6, 4, false);
            for (let j = 0; j <= n; j++) { const q = at(j / n); f.rod(kind, c, [[q[0], z, q[1]], [q[0], z + h, q[1]]], r, 5, false); }
            if (upright) for (let j = 1, m = Math.round(l / upright); j < m; j++) { const q = at(j / m); f.rod(kind, c, [[q[0], z, q[1]], [q[0], z + h, q[1]]], r * .45, 4, false); } } return f;
        },
        /** steel frame of angle bars: n fields by m, with diagonals, standing in the plane d */
        lattice(c, u0, u1, z0, z1, d, n, m, r = .035, both = false) {
          for (let i = 0; i <= n; i++) f.rod('plain', c, [[u0 + (u1 - u0) * i / n, z0, d], [u0 + (u1 - u0) * i / n, z1, d]], r, 4, false); for (let j = 0; j <= m; j++) f.rod('plain', c, [[u0, z0 + (z1 - z0) * j / m, d], [u1, z0 + (z1 - z0) * j / m, d]], r, 4, false);
          for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, y = z0 + (z1 - z0) * j / m, z = z0 + (z1 - z0) * (j + 1) / m; if ((i + j) % 2 || both) f.rod('plain', c, [[a, y, d], [b, z, d]], r * .7, 4, false); if (!((i + j) % 2) || both) f.rod('plain', c, [[a, z, d], [b, y, d]], r * .7, 4, false); } return f;
        },
        /** sign board; draw(c, w, h) paints it, in centimetres. back: colour of its edges and rear, deep: thickness, clear: what is not painted is cut out */
        sign(u0, u1, z0, z1, d, draw, { back = '8A8A88', deep = .06, res = 1, both, clear } = {}) {
          if (deep && !clear) f.box('plain', back, u0, u1, z0, z1, d - deep, d - .004); signs.push({ q: [W(u0, z0, d), W(u1, z0, d), W(u1, z1, d), W(u0, z1, d)], w: (u1 - u0) * 100, h: (z1 - z0) * 100, draw, res, clear });
          if (both) signs.push({ q: [W(u1, z0, d - deep - .004), W(u0, z0, d - deep - .004), W(u0, z1, d - deep - .004), W(u1, z1, d - deep - .004)], w: (u1 - u0) * 100, h: (z1 - z0) * 100, draw, res, clear }); return f;
        },
        /** a painted surface lying any way: its corners [u, z, d] (bottom left, bottom right, top right, top left as the picture is read); draw(c, w, h) paints it, in centimetres */
        painted(q, draw, { res = 1, clear } = {}) { const l = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) * 100; signs.push({ q: q.map(p => W(...p)), w: l(q[0], q[1]), h: l(q[0], q[3]), draw, res, clear }); return f; },
        /** cloth: corners [u, z, d] of a sheet, hanging and waving a little */
        cloth(c, [A, B, C, D], n = 8, m = 5, sag = .15, wave = .08) {
          const at = (s, t) => { const m3 = i => (A[i] * (1 - s) + B[i] * s) * (1 - t) + (D[i] * (1 - s) + C[i] * s) * t; return [m3(0), m3(1) - sag * 4 * s * (1 - s) * (1 - t * .3) - sag * t * (1 - t), m3(2) + wave * Math.sin(s * 9 + t * 4) * (.3 + t)]; }, b = bag('plain'), q = tone(c), o = b.P.length / 3;
          for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { b.P.push(...W(...at(i / n, j / m))); b.C.push(q[0], q[1], q[2], 0); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; b.I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } return f;
        },
flag(c, u, z, d, h = 1.1, w = .5, lean = .15) { const t = z + h + .9, at = k => u + lean * k; f.rod('plain', '6A5240', [[u, z, d], [u + lean, t, d]], .018, 5); return f.cloth(c, [[at(.3), z + h * .28, d + .02], [at(1), t - .03, d], [at(1) + w * .55, z + h * .75, d + .08], [at(.55) + w, z + h * .12, d + .1]], 6, 5, .03, .07); }, // a pennant hanging down
        /** a card with a twig (what 0) or a feathery frond (what 1, its foot at m - A): middle, half of its length and of its width as [u, z, d], and the way the crown looks there */
        twig(c, m, A, B, look, what = 0) { const b = bag('twig'), q = tone(c), o = b.P.length / 3, l = 127 / (Math.hypot(...look) || 1), N = [ex * look[0] + ey * look[2], look[1], ex * look[2] - ey * look[0]].map(v => Math.round(v * l)); b.U ??= []; b.N ??= [];
          for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.P.push(...W(m[0] + A[0] * i + B[0] * j, m[1] + A[1] * i + B[1] * j, m[2] + A[2] * i + B[2] * j)); b.C.push(q[0], q[1], q[2], 0); b.U.push(what / 2 + (i + 1) / 4, (j + 1) / 2); b.N.push(N[0], N[1], N[2], 0); } b.I.push(o, o + 1, o + 2, o, o + 2, o + 3); return f; },
        /** loose leaves in an egg-shaped cloud: centre [u, z, d], half sizes [u, z, d], n leaves of size s */
        leaves(cs, [cu, cz, cd], [ru, rz, rd], n, s, fill = .55) {
          const big = n > 150 && Math.max(ru, rz) > .75, m = big ? Math.round(7 + Math.min(14, n / 130)) : 0, tone = big ? cs.slice().sort((a, b) => parseInt(a.substr(2, 2), 16) - parseInt(b.substr(2, 2), 16)) : cs; // a crown is made of clumps, light on top
          const clumps = Array.from({ length: m }, (_, i) => { const h = 1 - 2 * (i + .5) / m, a = i * 2.39996 + rnd() * .7, q = Math.sqrt(1 - h * h), k = between(.5, .82), e = between(.3, .5); return [Math.cos(a) * q * k, h * k * .95, Math.sin(a) * q * k, e]; });
          for (let i = 0; i < n; i++) { const h = big ? 1 - 2 * rnd() : 1 - 2 * (i + .5) / n, a = i * 2.39996 + rnd(), q = Math.sqrt(1 - h * h), k = 1 - fill * rnd() ** 2, C = big ? clumps[i % m] : null, X = C ? C[0] + Math.cos(a) * q * k * C[3] : Math.cos(a) * q * k, Y = C ? C[1] + h * k * C[3] * .8 : h * k, D = C ? C[2] + Math.sin(a) * q * k * C[3] : Math.sin(a) * q * k, x = cu + X * ru, z = cz + Y * rz, d = cd + D * rd, p = rnd() * 6.283, t = rnd() * 1.4 - .7, w = s * between(.7, 1.3), A = [Math.cos(p) * w, t * w, Math.sin(p) * w], B = [-Math.sin(p) * w * .55, between(-.5, .5) * w, Math.cos(p) * w * .55];
            const leaf = big ? tone[Math.max(0, Math.min(cs.length - 1, Math.floor((.5 + Y * .3 + h * .25 + between(-.3, .3)) * cs.length)))] : cs[Math.floor(rnd() * cs.length)]; if (s >= .13) { const j = 1.15, o = 1.15 / Math.hypot(...B) * w; f.twig(leaf, [x, z, d], A.map(v => v * j), B.map(v => v * o), [X, Y + .45, D]); } else f.face('plain', leaf, [[x - A[0], z - A[1], d - A[2]], [x + B[0], z + B[1], d + B[2]], [x + A[0], z + A[1], d + A[2]], [x - B[0], z - B[1], d - B[2]]]); } return f;
        },
        /** a small goods carrier (Tata Ace size), its rear at u, its middle at d, driving along u */
        ace(u, d, { body = 'E6DDBE', cab = body, tarp, open, long = 0 } = {}) { // long: metres added to the bed
          const v = f.moved(u, d), c = f.moved(u + long, d), K = '1C1C1E', W = .74; v.box('plain', '2A2A2C', .1, 3.6 + long, .36, .5, -.55, .55).box('plain', '3A3A3C', -.02, .1, .4, .52, -.7, .7);
          for (const x of [.72, 3.02 + long]) for (const s of [-1, 1]) v.rod('plain', K, [[x, .29, s * .76], [x, .29, s * .56]], .29, 18).rod('plain', 'B9BCBE', [[x, .29, s * .775], [x, .29, s * .6]], .15, 12);
          const side = [[2.55, .42], [2.76, .42], [2.76, .6], [3.28, .6], [3.28, .42], [3.74, .42], [3.8, .8], [3.7, 1.06], [3.3, 1.76], [3.16, 1.84], [2.6, 1.86]]; c.prism('plain', cab, side, -W, W);
          c.face('glass', '26333A', [[3.725, 1.1, -.64], [3.725, 1.1, .64], [3.34, 1.74, .6], [3.34, 1.74, -.6]].map(([a, b, c]) => [a + .012, b + .012, c])); for (const s of [-1, 1]) c.face('glass', '26333A', [[2.78, 1.12, s * (W + .006)], [3.52, 1.12, s * (W + .006)], [3.24, 1.68, s * (W + .006)], [2.78, 1.7, s * (W + .006)]]).box('plain', K, 2.8, 2.98, .98, 1.01, s * W, s * (W + .02)).box('plain', '9A9A98', 2.72, 2.73, .55, 1.74, s * W, s * (W + .008)).rod('plain', K, [[3.56, 1.3, s * W], [3.62, 1.34, s * (W + .16)]], .012, 4).box('plain', K, 3.6, 3.64, 1.2, 1.42, s * (W + .1), s * (W + .24)).box('plain', 'F2EFE2', 3.76, 3.81, .66, .8, s * .42, s * .66).box('plain', 'E08A2A', 3.75, 3.8, .58, .64, s * .5, s * .68).box('plain', 'B0281E', -.025 - long, .1 - long, .6, .78, s * .58, s * .7);
          c.box('plain', K, 3.7, 3.86, .4, .54, -.7, .7).box('plain', K, 3.78, 3.81, .7, .84, -.34, .34);
          const z1 = open ? 1.25 : tarp ? 1.75 : 1.7; v.box('plain', body, .08, 2.48 + long, .6, .68, -.76, .76); for (const s of [-1, 1]) { v.box('plain', body, .08, 2.48 + long, .68, z1, s * .72, s * .76); for (let i = 0; i < 11; i++) v.box('plain', body, .1 + i * (.234 + long / 10.5), .15 + i * (.234 + long / 10.5), .62, z1 + .02, s * .76, s * .79); for (const z of [.72, 1.02, 1.36, z1]) v.box('plain', 'C9BF9E', .06, 2.5 + long, z - .02, z + .03, s * .76, s * .8); }
          v.box('plain', body, 2.44 + long, 2.48 + long, .68, z1 + .15, -.76, .76); if (!tarp || !open) v.box('plain', body, .06, .1, .68, open ? z1 : 1.15, -.76, .76);
          if (tarp) { const top = [[-.8, 1.3], [-.79, 2.12], [-.62, 2.3], [0, 2.38], [.62, 2.3], [.79, 2.12], [.8, 1.3]]; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const a = top[i], b = top[i + 1], x0 = .02 + j * .308, x1 = x0 + .308, w = q => 1 + .025 * Math.sin(q * 5.3 + i), dz = q => (i > 0 && i < 5 ? .035 * Math.sin(q * 7 + i) : 0); v.face('plain', tarp, [[x0, a[1] + dz(x0), a[0] * w(x0)], [x1, a[1] + dz(x1), a[0] * w(x1)], [x1, b[1] + dz(x1), b[0] * w(x1)], [x0, b[1] + dz(x0), b[0] * w(x0)]]); } v.slab('plain', tarp, [[2.46, -.8], [2.5, -.8], [2.5, .8], [2.46, .8]], 1.3, 2.2); if (!open) v.face('plain', tarp, [[.02, 1.1, -.8], [.02, 1.1, .8], [.02, 2.12, .79], [.02, 2.36, 0], [.02, 2.12, -.79]]); else v.face('plain', '2A2C28', [[2.42, .7, .7], [2.42, .7, -.7], [2.42, 2.2, -.7], [2.42, 2.2, .7]]).box('plain', '8A6A44', 1.2, 2.2, .68, 1.2, -.6, .1).box('plain', '5A6A7A', 1.6, 2.3, .68, 1.05, .15, .6); for (let j = 0; j < 8; j++) v.rod('plain', '2A2622', top.map(q => [.16 + j * .31, q[1] + .03, q[0] * 1.035]), .011, 4, false); }
          return v.solid([[0, -.78], [3.85 + long, -.78], [3.85 + long, .78], [0, .78]]);
        },
        /** what you cannot walk through: outline in [u, d] */
        solid(pts) { if (pts.length > 2) solids.push(pts.map(p => { const q = xy(...p); return [q[0], -q[1]]; })); return f; },
        block: (u0, u1, d0, d1) => f.solid([[u0, d0], [u1, d0], [u1, d1], [u0, d1]]),
        post(u, d) { const q = xy(u, d); posts.push([q[0], -q[1]]); return f; },
        /** a low step you can walk on (15 cm) */
        /** ground that rises (or a flat raised floor, or a flight of steps with steps: n) from height z0 at d0 to z1 at d1; one walks on it at that height */
        ramp(k, c, u0, u1, d0, z0, d1, z1, { steps = 0, skirt = .6, lip } = {}) {
          const P = (u, z, d) => [u, z, d], at = (d, z) => { const q = xy(u0, d), w = xy(u1, d); return [[q[0], -q[1], base + z], [w[0], -w[1], base + z]]; };
          if (steps) for (let i = 0; i < steps; i++) { const z = Math.min(z0, z1) + Math.abs(z1 - z0) * (i + 1) / steps, up = z1 > z0 ? 1 : -1, s = Math.abs(d1 - d0) / steps, lo = up > 0 ? d0 : d1, e = up > 0 ? lo + (lo < d1 ? 1 : -1) * s * i : lo + (lo < d0 ? 1 : -1) * s * i, far = up > 0 ? d1 : d0; f.box(k, c, u0, u1, Math.min(z0, z1) - skirt, z, Math.min(e, far), Math.max(e, far)); if (lip) f.box('plain', lip, u0 - .01, u1 + .01, z - .03, z + .008, Math.min(e, far) - .01, Math.max(e, far) + .01); }
          else { const a = [P(u0, z0, d0), P(u1, z0, d0), P(u1, z1, d1), P(u0, z1, d1)]; f.face(k, c, a); a.forEach((p, i) => { const q = a[(i + 1) % 4]; f.face(k, c, [p, q, [q[0], Math.min(z0, z1) - skirt, q[2]], [p[0], Math.min(z0, z1) - skirt, p[2]]]); }); }
          const [p, q] = at(d0, z0), [s, t] = at(d1, z1); ramps.push({ p: [p, q, t, s].map(v => [v[0], v[1]]), o: [p[0], p[1]], v: [(s[0] - p[0]) / (d1 - d0) ** 2, (s[1] - p[1]) / (d1 - d0) ** 2], y0: base + z0, y1: base + z1 }); return f;
        },
        floor(pts) { const r = pts.map(p => { const q = xy(...p); return [q[0], -q[1]]; }); floors.push([r]); return f; },
        /** someone standing (or sitting, on a seat of height sit) */
        person(u, d, turn, shirt, legs = '2A2C38', { h = 1.68, sit, hair = '1A1614', skin = '8A5A40', sari } = {}) {
          const p = f.turned(u, d, turn), k = h / 1.7, y = sit ? sit - .82 * k : 0, z = v => y + v * k;
          if (sari) p.rod('plain', legs, [[0, 0.02, 0], [0, z(.5), 0], [0, z(.95), 0]], [.24, .19, .15], 10);
          else for (const s of [-1, 1]) sit ? p.rod('plain', legs, [[s * .1, z(.88), 0], [s * .11, sit + .06, .42], [s * .11, .06, .46]], [.09, .075, .055], 8) : p.rod('plain', legs, [[s * .09, z(.9), 0], [s * .1, z(.48), .02], [s * .1, 0.05, -.02]], [.095, .072, .055], 8);
          p.rod('plain', shirt, [[0, z(.8), 0], [0, z(.98), 0], [0, z(1.24), .01], [0, z(1.4), 0], [0, z(1.46), 0]], [.15, .155, .18, .17, .06], 10);
          for (const s of [-1, 1]) { p.rod('plain', shirt, [[s * .17, z(1.4), 0], [s * .23, z(1.12), 0]], [.06, .05], 7); p.rod('plain', skin, [[s * .23, z(1.14), 0], [s * .2, z(.9), .14]], [.042, .032], 6); }
          p.rod('plain', skin, [[0, z(1.42), 0], [0, z(1.5), .01], [0, z(1.6), .015], [0, z(1.67), .01]], [.05, .08, .09, .05], 9); p.rod('plain', hair, [[0, z(1.57), -.03], [0, z(1.66), -.015], [0, z(1.71), 0]], [.09, .094, .045], 9); return f;
        },
      };
      return f;
    }
    describe(front, { rnd, between, ground });

    // ---- one mesh for each material, thin triangles last so that they can be left out far away (as in export_web.py)
    const lay = new Map(), parts = [];
    for (const [k, b] of bags) {
      const P = new Float32Array(b.P), n = P.length / 3, C = new Uint8Array(b.C), T = b.I.length / 3, size = new Float32Array(T), order = Array.from({ length: T }, (_, i) => i);
      for (let v = 0; v < n; v++) { const y = (P[v * 3 + 1] - H(P[v * 3], P[v * 3 + 2])) * 20; C[v * 4 + 3] = y < 0 ? 0 : y > 255 ? 255 : y; }
      for (let i = 0; i < T; i++) { const p = [0, 1, 2].map(j => b.I[i * 3 + j] * 3), e = [[0, 1], [1, 2], [2, 0]].map(([a, c]) => [0, 1, 2].map(x => P[p[c] + x] - P[p[a] + x])), cr = [e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]]; size[i] = Math.hypot(...cr) / Math.max(1e-6, ...e.map(q => Math.hypot(...q))); }
      const lv = i => size[i] >= .3 ? 3 : size[i] >= .13 ? 2 : size[i] >= .06 ? 1 : 0; order.sort((a, c) => lv(c) - lv(a)); const I = new Uint32Array(T * 3), counts = [0, 0, 0, 0]; order.forEach((t, i) => { I.set(b.I.slice(t * 3, t * 3 + 3), i * 3); for (let q = 0; q <= lv(t); q++) counts[q] += 3; });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(b.N ? new Int8Array(b.N) : normals(P, I), 4, true)); if (b.U) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, k === 'twig' ? twigMat() : mat(k)); m.name = `${name} ${k}`; m.receiveShadow = m.castShadow = true; m.matrixAutoUpdate = false; scene.add(m); parts.push(m); detail.push({ m, g, b: g.boundingBox, n: [T * 3, counts[1], counts[2], counts[3]], now: 0, place: name });
    }

    for (const b of bags.values()) b.P = b.C = b.I = b.N = b.U = null; bags.clear(); // the signs are kept and would keep these too

    // ---- all signs of the place share one picture, drawn here
    if (signs.length) {
      const S = 2048, G = 6; let px = 92, rows; // pixels per metre, as many as fit
      const pack = () => { const l = signs.map(s => ({ s, w: Math.ceil(s.w / 100 * px * s.res), h: Math.ceil(s.h / 100 * px * s.res) })).sort((a, b) => b.h - a.h); let x = G, y = G, row = 0; for (const q of l) { if (q.w + 2 * G > S) return null; if (x + q.w + G > S) { x = G; y += row + G; row = 0; } if (y + q.h + G > S) return null; q.x = x; q.y = y; x += q.w + G; row = Math.max(row, q.h); } return l; };
      while (!(rows = pack())) px *= .96;
      const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), P = [], U = [], N = [], I = []; c.fillStyle = '#888'; c.fillRect(0, 0, S, S);
      for (const { s, w, h, x, y } of rows) {
        c.save(); c.beginPath(); c.rect(x - G / 2, y - G / 2, w + G, h + G); c.clip(); if (s.clear) c.clearRect(x - G, y - G, w + 2 * G, h + 2 * G); c.translate(x, y); c.scale(w / s.w, h / s.h); s.draw(c, s.w, s.h); c.restore();
        const o = P.length / 3, a = new THREE.Vector3(...s.q[0]), n = new THREE.Vector3(...s.q[1]).sub(a).cross(new THREE.Vector3(...s.q[3]).sub(a)).normalize(); for (const p of s.q) { P.push(...p); N.push(n.x, n.y, n.z); } U.push(x / S, 1 - (y + h) / S, (x + w) / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S, x / S, 1 - y / S); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingBox();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: gloss, color: 0xe0e0e0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .16, alphaTest: .5, side: THREE.DoubleSide })); m.name = `${name} signs`; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); parts.push(m); lay.set('px', px);
    }
    return { parts, px: lay.get('px'), triangles: parts.reduce((s, m) => s + m.geometry.index.count / 3, 0) };
  };
}
