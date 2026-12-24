// Tracing houses from Street View: everything is written down in picture coordinates (1280 x 800) and turned into metres here.
// const v = view(lat, lon, heading); const f = v.line([x, y], [x, y]) is a wall through two points of its foot, or v.plane(distance, turn).
// Then f.wall('plain', 'EEEEEE', [left, top, right, bottom], d, holes) and so on; d is how far a thing stands out from that wall (towards the viewer).
const HC = 2.35, RAD = Math.PI / 180, SHIFT = [-1.8, -.4]; // height of the camera, and from Street View's positions to the map (measured on the satellite picture)

export const makeView = (front, ground) => (lat, lon, h, { p = 4, f = 85, cx = 640, shift = SHIFT, up = 0, hc = HC - up } = {}) => { // up: how much higher than the road the ground is there
  const C = [(lon - 79.045) * 103800 + shift[0], (lat - 21.1514) * 110740 + shift[1]], base = ground(...C) + up, F = 400 / Math.tan(f / 2 * RAD), cp = Math.cos(p * RAD), sp = Math.sin(p * RAD);
  const ray = (x, y) => { const fw = F * cp - (400 - y) * sp, up = (400 - y) * cp + F * sp, a = Math.atan2(x - cx, fw); return [a, up / Math.hypot(x - cx, fw)]; }; // direction, and rise for each metre along the ground
  const foot = (x, y, z = 0) => { const [a, s] = ray(x, y), r = (z - hc) / s, b = h * RAD + a; return [C[0] + Math.sin(b) * r, C[1] + Math.cos(b) * r]; };
  const v = { C, base, ray, foot,
    line(a, b, z = 0) { const p0 = foot(a[0], a[1], a[2] ?? z), p1 = foot(b[0], b[1], b[2] ?? z), dir = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) - Math.PI / 2, D = (p0[0] - C[0]) * Math.sin(dir) + (p0[1] - C[1]) * Math.cos(dir); return v.plane(D, dir / RAD - h, (a[0] + b[0]) / 2); },
    /** a wall through two points of the map */
    through(p0, p1, mid) { const dir = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) - Math.PI / 2; return v.plane((p0[0] - C[0]) * Math.sin(dir) + (p0[1] - C[1]) * Math.cos(dir), dir / RAD - h, mid); },
    plane(D, turn = 0, mid = cx) {
      const t = turn * RAD, n = [Math.sin(h * RAD + t), Math.cos(h * RAD + t)], O = [C[0] + n[0] * D, C[1] + n[1] * D], f = front(O, [O[0] + n[1], O[1] - n[0]], base);
      const U = (x, d = 0, y = 400) => (D - d) * Math.tan(ray(x, y)[0] - t), Z = (y, d = 0, x = mid) => { const [a, s] = ray(x, y); return hc + s * (D - d) / Math.cos(a - t); };
      const R = ([x0, y0, x1, y1], d = 0) => { const xm = (x0 + x1) / 2, a = y0 ?? 200, b = y1 ?? 600, ym = (a + b) / 2; return [U(x0, d, ym), U(x1, d, ym), y1 == null ? -.9 : Z(y1, d, xm), Z(a, d, xm)]; };
      const on = (x, y) => { const q = foot(x, y); return [(q[0] - O[0]) * n[1] - (q[1] - O[1]) * n[0], -((q[0] - O[0]) * n[0] + (q[1] - O[1]) * n[1])]; };
      const S = (u, z, d) => [u, z, d], g = {
        f, D, U, Z, R, on, P: (x, y, d = 0) => S(U(x, d, y), Z(y, d, x), d),
        wall(k, c, r, d = 0, holes = [], th = .2) { const [a, b, z0, z1] = R(r, d); f.wall(k, c, a, b, z0, z1, d, holes.map(([x0, y0, x1, y1, what, o]) => { const q = R([x0, y0, x1, y1], d); return [Math.max(a, q[0]), Math.min(b, q[1]), Math.max(z0, y1 == null ? z0 : q[2]), Math.min(z1, q[3]), what, o]; }), th); return g; },
        box(k, c, r, d0, d1) { const [a, b, z0, z1] = R(r, Math.max(d0, d1)); f.box(k, c, a, b, z0, z1, d0, d1); return g; },
        quad(k, c, r, d = 0) { const [a, b, z0, z1] = R(r, d); f.quad(k, c, a, b, z0, z1, d); return g; },
        sign(r, d, draw, o) { const [a, b, z0, z1] = R(r, d); f.sign(a, b, z0, z1, d, draw, o); return g; },
        rod(k, c, pts, r, seg = 6) { f.rod(k, c, pts.map(p => g.P(...p)), r, seg); return g; },
        /** the house behind the front: a plain box with a roof, from the wall back; also stops walkers */
        body(k, c, x0, x1, top, deep, { d = -.22, y = 480, lip = 0, block = true } = {}) { const a = U(x0, d, y), b = U(x1, d, y), z = Z(top, 0, (x0 + x1) / 2); f.box(k, c, a, b, -.9, z, d - deep, d); if (lip) f.box(k, c, a - lip, b + lip, z, z + .1, d - deep - lip, d + lip); if (block) f.block(a, b, d - deep, d + .2); return g; },
        /** a sheet or slab roof sloping from the back edge [y, d] to the front edge [y, d] */
        sheet(k, c, x0, x1, [y0, d0], [y1, d1], th = .035) { const xm = (x0 + x1) / 2, a = U(x0, d1, y1), b = U(x1, d1, y1), z0 = Z(y0, d0, xm), z1 = Z(y1, d1, xm); return g.slope(k, c, a, b, z0, d0, z1, d1, th); },
        slope(k, c, a, b, z0, d0, z1, d1, th = .035) { const p = [[a, z0, d0], [b, z0, d0], [b, z1, d1], [a, z1, d1]], q = p.map(([u, z, d]) => [u, z - th, d]); f.face(k, c, [p[3], p[2], p[1], p[0]]).face(k, c, q); f.face(k, c, [q[3], q[2], p[2], p[3]]).face(k, c, [q[0], q[3], p[3], p[0]]).face(k, c, [q[2], q[1], p[1], p[2]]); return g; },
        cloth(c, pts, n, m, sag, wave) { f.cloth(c, pts.map(p => g.P(...p)), n, m, sag, wave); return g; },
        flag(c, x, y, d, ...o) { const q = g.P(x, y, d); f.flag(c, q[0], q[1], d, ...o); return g; },
        leaves(cs, [x, y, d], r, n, s, fill) { const k = s >= .1 ? .5 : 1; f.leaves(cs, g.P(x, y, d), r, Math.round(n / k / k), s * k, fill); return g; },
        /** iron gate or grille with upright bars; tip: spikes in this colour, plate: closed lower part */
        gate(c, r, d, { n = 9, rows = 2, tip, plate, w = .035, arch = 0 } = {}) { const [a, b, z0, z1] = R(r, d); return g.bars(c, a, b, z0, z1, d, { n, rows, tip, plate, w, arch }); },
        bars(c, a, b, z0, z1, d, { n = 9, rows = 2, tip, plate, w = .035, arch = 0 } = {}) {
          for (const u of [a, b - w]) f.box('plain', c, u, u + w, z0, z1 + arch * .3, d - .02, d + .02); for (let j = 0; j < rows; j++) { const z = z0 + .06 + (z1 - z0 - .12) * j / Math.max(1, rows - 1); f.box('plain', c, a, b, z - .02, z + .02, d - .015, d + .015); }
          for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n, z = z1 + arch * Math.sin(Math.PI * i / n); f.rod('plain', c, [[u, z0, d], [u, z, d]], .009, 4, false); if (tip) f.rod('plain', tip, [[u, z, d], [u, z + .11, d]], [.017, .002], 5, false); }
          if (plate) f.box('plain', plate[0], a, b, z0, z0 + (z1 - z0) * plate[1], d - .012, d + .012); return g; },
        /** turned balusters between two rails */
        balusters(c, r, d, n, { rail = c, r: rr = .05, deep = .16 } = {}) { const [a, b, z0, z1] = R(r, d), h = z1 - z0; f.box('plain', rail, a, b, z1 - .06, z1, d - deep, d).box('plain', rail, a, b, z0, z0 + .05, d - deep, d); for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + .5) / n; f.rod('plain', c, [0, .2, .45, .7, 1].map(t => [u, z0 + .05 + (h - .11) * t, d - deep / 2]), [.7, .5, 1.1, .5, .7].map(q => q * rr), 6, false); } return g; },
        /** criss-cross window grille */
        grille(c, r, d, n = 5, m = 4, both = true) { const [a, b, z0, z1] = R(r, d); f.lattice(c, a, b, z0, z1, d, n, m, .008, both); return g; },
        /** round thing standing at the picture point (x, y) of its foot */
        drum(c, x, y, r, h, { k = 'plain', lid, seg = 16 } = {}) { const [u, d] = on(x, y); f.rod(k, c, [[u, -.05, d - r], [u, h, d - r]], r, seg); if (lid) f.rod('plain', lid, [[u, h, d - r], [u, h + .04, d - r]], r * 1.05, seg); return g; },
        /** black or white roof water tank */
        tank(x, y, d, { c = '1E1F21', r = .55, h = 1.1 } = {}) { const [u, z] = g.P(x, y, d); f.rod('plain', c, [[u, z, d], [u, z + h * .82, d], [u, z + h * .95, d], [u, z + h, d], [u, z + h + .08, d]], [r, r, r * .7, r * .3, r * .28], 18); for (let i = 1; i < 5; i++) f.rod('plain', c, [[u, z + h * .17 * i, d], [u, z + h * .17 * i + .05, d]], r * 1.03, 18, false); return g; },
        /** a pole whose foot is at the picture point (x, y): h metres high, leaning [right, towards us] at its top */
        pole(c, x, y, h, r = .07, { lean = [0, 0], arms = [], box, base } = {}) { const [u, d] = on(x, y), at = z => [u + lean[0] * z / h, z, d + lean[1] * z / h]; f.rod('plain', c, [at(-.4), at(h)], r, 8); if (base) f.box('concrete', base === true ? 'B0A898' : base, u - .28, u + .28, -.3, .45, d - .28, d + .28);
          for (const [z, w, side = 0] of arms) { const q = at(z); f.box('plain', c, q[0] - w / 2 + side, q[0] + w / 2 + side, z - .04, z + .04, q[2] - .04, q[2] + .04); for (const s of [-1, -.35, .35, 1]) f.rod('plain', 'D8D4C8', [[q[0] + side + s * w * .45, z + .04, q[2]], [q[0] + side + s * w * .45, z + .16, q[2]]], [.04, .02], 6); } if (box) { const q = at(box[0]); f.box('plain', box[1], q[0] - .15, q[0] + .15, box[0] - .2, box[0] + .2, q[2], q[2] + .22); } f.post(u, d); const q = at(arms[0]?.[0] ?? h); if (arms.length) POLES.push(f.W(q[0], q[1] + .15, q[2])); return g; },
        /** a goat, cow or dog standing at the picture point (x, y), s times as big as a goat; low: head down, grazing */
        beast(x, y, s, turn, c, { low, legs = c, long = 1, tail = .5, fat = s > 1.3 ? 1.55 : 1 } = {}) { const [u, d] = on(x, y), q = f.turned(u, d, turn), k = s * long, r = (p, w) => q.rod('plain', c, p, w, 10);
          r([[-.36 * k, .54 * s, 0], [-.31 * k, .55 * s, 0], [-.05 * k, .52 * s, 0], [.2 * k, .54 * s, 0], [.32 * k, .58 * s, 0], [.36 * k, .58 * s, 0]], [.05, .125, .15, .14, .11, .05].map(v => v * s * fat)); const hz = low ? .16 : .64; r([[.29 * k, .6 * s, 0], [.42 * k, (hz + .66) / 2 * s, 0], [.5 * k, hz * s, 0]], [.09, .065, .06].map(v => v * s)); r([[.45 * k, (hz + .05) * s, 0], [.53 * k, hz * s, 0], [.64 * k, (hz - .09) * s, 0]], [.055, .07, .035].map(v => v * s));
          for (const e of [-1, 1]) r([[.47 * k, (hz + .05) * s, e * .05 * s], [.44 * k, (hz + .02) * s, e * .15 * s]], [.03 * s, .012 * s]); r([[-.36 * k, .6 * s, 0], [-.41 * k, .5 * s, 0], [-.42 * k, (.6 - tail) * s, 0]], [.02 * s, .014 * s, .018 * s]); for (const [a, b] of [[-.28, -.075], [-.25, .075], [.24, -.075], [.28, .075]]) q.rod('plain', legs, [[a * k, .5 * s, b * s], [a * k - .01, .24 * s, b * s], [a * k, 0, b * s]], [.055 * s, .026 * s, .024 * s], 7); return g; },
        /** Piaggio Ape goods three-wheeler, its near rear corner at the picture point, nose along u (dir -1: to the left) */
        ape(x, y, c, dir = 1) { const [u0, d0] = on(x, y), q = dir > 0 ? f.moved(u0, d0 - .7) : f.turned(u0, d0 - .7, Math.PI), D = '2A2A2C', W = .7, G = '26333A'; q.box('plain', D, .1, 2.9, .34, .44, -.3, .3);
          for (const [a, b] of [[.55, .62], [.55, -.62], [2.72, 0]]) q.rod('plain', '1C1C1E', [[a, .24, b - .06], [a, .24, b + .06]], .24, 16).rod('plain', 'B9BCBE', [[a, .24, b - .07], [a, .24, b + .07]], .11, 10); q.box('plain', c, 0, 1.85, .5, .56, -W, W); for (const e of [-1, 1]) q.box('plain', c, 0, 1.85, .56, .9, e * W, e * (W - .035)).box('plain', 'D8A83A', .05, 1.8, .62, .67, e * W, e * (W + .006)); q.box('plain', c, 0, .035, .56, .9, -W, W).box('plain', c, 1.81, 1.85, .56, .98, -W, W);
          q.prism('plain', c, [[1.9, .34], [2.75, .34], [3.02, .52], [3, .92], [2.72, 1.6], [2.6, 1.7], [1.92, 1.72], [1.9, 1.7]], -.58, .58).face('glass', G, [[3.005, .98, -.48], [3.005, .98, .48], [2.76, 1.55, .46], [2.76, 1.55, -.46]]); for (const e of [-1, 1]) q.face('glass', G, [[2.02, 1, e * .587], [2.86, 1, e * .587], [2.64, 1.54, e * .587], [2.02, 1.56, e * .587]]).box('plain', D, 2, 2.02, .5, 1.6, e * .58, e * .586); q.rod('plain', 'E4E4DC', [[3, .72, 0], [3.05, .72, 0]], .09, 12).prism('plain', c, [[2.45, .28], [2.98, .28], [2.98, .42], [2.45, .42]], -.2, .2); q.solid([[0, -W], [3.02, -W], [3.02, W], [0, W]]); return g; },
        person(x, y, ...o) { const [u, d] = on(x, y); f.person(u, d, ...o); return g; },
        /** paving from the wall to the road that follows the ground */
        apron(k, c, x0, x1, d1, d0 = -.1, lift = .05, y = 600) { f.drape(k, c, U(x0, 0, y), U(x1, 0, y), d0, d1, lift); return g; },
        /** sacks, stones, bricks: [x, y, wide, high, deep, colour, kind] with (x, y) the middle of the foot */
        things(l) { for (const [x, y, w, hh, dd, c, k = 'plain', z = 0] of l) { const [u, d] = on(x, y); if (k !== 'dust' && k !== 'rock') { f.box(k, c, u - w / 2, u + w / 2, z - .03, z + hh, d - dd, d); continue; } const r = Math.max(hh, dd * .8) / 2, j = i => .82 + .3 * Math.abs(Math.sin(x * 12.9 + y * 7.3 + i * 2.1)); // stones and heaps are round
          f.rod('concrete', c, [-1, -.8, -.3, .25, .75, 1].map((t, i) => [u + t * w / 2, z + hh - r + (j(i) - .97) * r * .5, d - dd / 2 + (j(i + 3) - .97) * r]), [.3, .72, .98, 1, .7, .25].map((t, i) => t * r * j(i + 6)), 7); } return g; },
        block(x0, x1, d0, d1, y = 500) { f.block(U(x0, 0, y), U(x1, 0, y), d0, d1); return g; },
      }; return g;
    } }; return v;
};
/** hanging wire between two points of the world [x, y, z] */
/** tops of all poles that carry wires, in the game's directions */
export const POLES = [];
/** a sagging wire between two points in the game's directions */
export const span = (front, a, b, sag = .5, r = .009, c = '1C1C1E') => { const f = front([a[0], -a[2]], [b[0], -b[2]], 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]); f.rod('plain', c, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [l * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), 0]; }), r, 3, false); };
export const wire = (f, a, b, sag = .5, c = '1C1C1E') => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } return f.rod('plain', c, p, .009, 3, false); };
