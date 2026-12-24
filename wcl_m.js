// From Telankhedi temple to the headquarters of Western Coalfields: what runs along the whole road. Concrete slabs, median with kerbs, plants and lamps, outer kerbs and red footpaths up to the junction beside Shetkari Bhavan, its grey pavers, and all painted lines, patches, rumble strips and zebra crossings beyond it.
// Distances from Street View (stops 1300 to 1401), places from the satellite picture. s: metres along BASE (wcl_road.js), o: metres to the right (south) of a line.
import { fillRect } from './exact.js?423d292d';
import { NL, SL, MIDDLE, MEDIAN, KN, KS, L, R, BASE, SIDE } from './wcl_road.js?423d292d';
import { along, tools } from './wcl_tools.js?423d292d';

const RED = ['9C5046', '94493F', 'A2584C', '8C463E'], PAVE = ['757065', '7C776B', '6D695F', '827D71'], SLAB = ['ACA799', 'B2AD9F', 'A6A193', 'AFA99B'], DULL = ['86827C', '8C8882', '7F7B76', '898580'], OCHRE = ['B08A3C', 'A88238', 'BC9648', '9E7C3A', 'B4A078'], SOOT = ['3A3834', '44413C', '34322E', '5A564E'];
const GREEN = ['5E7E34', '6E8E3C', '4E6C2C', '7E9A46', '88A44E'], DRY = ['8A6E4E', '9A7E5A', '7A6246'], PINK = ['C8488A', 'B8347A', 'D86AA0'], GRASS = ['7E8A46', '6E7E3A', '94965A'], BABUL = ['86A444', '96B450', '7A963C', 'A4C05C'];

/** a line with its corners rounded off (Chaikin) */
const round = (p, n = 3) => { for (; n--;) p = [p[0], ...p.slice(1).flatMap((q, i) => [[p[i][0] * .75 + q[0] * .25, p[i][1] * .75 + q[1] * .25], [p[i][0] * .25 + q[0] * .75, p[i][1] * .25 + q[1] * .75]]), p.at(-1)]; return p; };

export function wclMid(front, { rnd, between, ground }) {
  const { pick, lerp, way, face, band, kerb, raised, line, ends } = along(front, { rnd, ground }), T = tools(front, { rnd, between, ground }, L);
  const B = way(BASE), N = way(NL), S = way(SL), M = way(MIDDLE), D = way(MEDIAN), E = way(KN), F = way(KS), EN = way(L), ES = way(R);
  /** the point of line w that lies across from s, d metres to the right of it */
  const on = (w, d = 0) => s => w.at(w.near(...B.at(s))[1], d), of = (w, s) => w.near(...B.at(s))[1];
  const nose = D.len;

  { // ---- concrete slabs on both sides of the median
    for (let s = 44.6; s < 150; s += 4.5) { const e = Math.min(150, s + 4.47); band('concrete', s < 60 ? DULL : SLAB, on(EN), on(D, -.9), s, e, .045, 4.5, 2); if (s < 141) band('concrete', s < 60 ? DULL : SLAB, on(D, .9), on(ES), s, Math.min(e, 141), .045, 4.5, 2); }
    line(D, .98, 1, nose); line(D, -.98, 1, nose); line(N, 0, of(N, 48), of(N, 184)); line(S, 0, of(S, 50), of(S, 146)); line(D, -4.2, 3, nose, .11, 3, 6); line(D, 3.7, 3, nose - 6, .11, 3, 6);
  }
  { // ---- grey pavers over the whole junction beside Shetkari Bhavan, and in the mouth of its road
    band('pavers', PAVE, on(D, .9), on(ES), 141, 159.6, .045, 2.2, 3); band('pavers', PAVE, on(EN), on(D, -.9), 150, 159.6, .045, 2.2, 3); band('pavers', PAVE, on(EN), on(ES), 159.6, 189.3, .045, 2.2, 7);
    const W = way([[640, 840.4], [649, 841.6], [654, 838.4], [656.6, 833], [658, 825], [660.4, 812], [662.6, 805]]), O = way([[656, 850], [671.9, 853.6], [672, 849.8], [670.4, 838.6], [670.2, 826], [672.2, 812], [673, 805]]); band('pavers', PAVE, t => W.at(t * W.len), t => O.at(t * O.len), 0, 1, .042, .05, 5);
    for (let s = 161; s < 171; s += 1.15) { const a = B.at(s, 1.5), b = B.at(s + 1.5, -.5 + (s - 161) * .02); line(way([a, b]), 0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), .16); }
    { const p = (s, o) => [...B.at(s, o), .066], c = 'CFCDC2'; face('paint', c, [p(140, -4.9), p(142.6, -4.9), p(142.6, -4.72), p(140, -4.72)]); face('paint', c, [p(142.6, -5.15), p(144, -4.8), p(142.6, -4.45)]); }
  }
  { // ---- the median: worn yellow and black kerbs, round nose, earth
    const cs = [OCHRE, SOOT]; kerb(D, .95, 1, 0, nose, { h: .3, len: .6, bev: .06, worn: .22, cs }); kerb(D, -.95, -1, 0, nose, { h: .3, len: .6, bev: .06, worn: .22, cs }); raised('concrete', ['66703E', '5C6838', '707648', '7A7650', '606A3A'], D, -.74, .74, 0, nose, .24, 1.3);
    const c = D.at(nose), u = D.at(nose + 1), n = 9, p = (i, r, z) => { const a = -Math.PI / 2 + Math.PI * i / n, X = u[0] - c[0], Y = u[1] - c[1], l = Math.hypot(X, Y) || 1, v = [D.at(nose)[0] - D.at(nose - 2)[0], D.at(nose)[1] - D.at(nose - 2)[1]], m = Math.hypot(...v), x = v[0] / m, y = v[1] / m; return [c[0] + (x * Math.cos(a) - y * Math.sin(a)) * r, c[1] + (y * Math.cos(a) + x * Math.sin(a)) * r, z]; };
    for (let i = 0; i < n; i++) { const k = pick(cs[i % 2]); face('paint', k, [p(i, .95, -.1), p(i + 1, .95, -.1), p(i + 1, .95, .24), p(i, .95, .24)]); face('paint', k, [p(i, .95, .24), p(i + 1, .95, .24), p(i + 1, .72, .3), p(i, .72, .3)]); face('dust', 'A88C6C', [p(i, .74, .27), p(i + 1, .74, .27), [c[0], c[1], .26]]); }
  }
  { // ---- outer kerbs and red footpaths, broken and buried in earth in the north between the stalls and the fence
    const cs = [OCHRE, SOOT], foot = (w, sd, s0, s1, wide, worn, gaps = []) => { kerb(w, 0, -sd, s0, s1, { h: .19, wd: .15, bev: .03, len: .5, worn, cs }); let a = s0; for (const [g0, g1] of [...gaps.map(g => g.map(s => of(w, s))), [s1, s1]]) { const b = Math.min(s1, g0); if (b - a > .4) raised('pavers', RED, w, sd > 0 ? .12 : -wide, sd > 0 ? wide : -.12, a, b, .18); a = Math.max(a, g1); } }, ownRed = [[66, 99], [153, 176.5]]; // the last ones are laid in wcl_a.js
    foot(F, 1, 1, F.len, 2.5, .4); foot(E, -1, 1, 27, 2.6, .5, ownRed); foot(E, -1, 60, 116, 2.5, .6, ownRed); foot(E, -1, 122, E.len, 2.3, .5, ownRed);
    band('pavers', ['85786A', '8C8072', '7C7064', '91836F'], on(E, .02), on(EN), 44, 168, .048, 3, 1); band('pavers', PAVE, on(ES), on(F, -.02), 46, 146, .048, 3, 1);
    for (let s = 28; s < 60; s += 1.4) if (rnd() < .5) { const [x, y] = E.at(s, between(-1.5, .6)); T.bush(x, y, between(.3, .7), between(.1, .25), GRASS, 26, .1); }
  }
  { // ---- lamps in the median: two arms, orange and green foot, G20 rings on the first ones
    const lamp = (s, ring) => { const [x, y] = D.at(s), a = D.at(s, 1), f = front([x, y], a, ground(x, y)), C = 'A9ADAE'; f.box('paint', 'C06A34', -.3, .3, .2, .46, -.3, .3).box('paint', '6E8E5C', -.24, .24, .46, .58, -.24, .24).rod('plain', C, [[0, .5, 0], [0, 4.8, 0], [0, 9.6, 0]], [.095, .075, .05], 9).box('plain', '8E9294', -.09, .09, 1.1, 1.55, -.1, .1);
      for (const e of [-1, 1]) { f.rod('plain', C, [[0, 8.9, 0], [e * .7, 9.3, 0], [e * 1.85, 9.52, 0]], [.035, .03, .028], 6).rod('plain', C, [[0, 8.1, 0], [e * .34, 8.3, 0], [e * .5, 8.7, 0], [e * .34, 8.98, 0]], .016, 5).box('plain', 'C9CCCB', Math.min(e * 1.8, e * 2.5), Math.max(e * 1.8, e * 2.5), 9.49, 9.58, -.12, .12).box('plain', 'E9E7DA', Math.min(e * 1.9, e * 2.46), Math.max(e * 1.9, e * 2.46), 9.475, 9.492, -.09, .09); }
      f.post(0, 0); if (!ring) return;
      const draw = (c, W, H) => { const r = H / 2, G = (col, k, a = 0, b = 7) => { c.fillStyle = col; c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, r * k, a, b); c.fill(); }; G('#b8452e', .98, Math.PI, 2 * Math.PI); G('#3a7a5c', .98, 0, Math.PI); G('#e8e6dc', .7, 0, 7); fillRect(c, '#f1efe6', W * .02, H * .38, W * .96, H * .26); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H * .24}px sans-serif`; c.fillStyle = '#d0762e'; c.fillText('G2', W * .43, H * .52); c.fillStyle = '#2e6a9a'; c.fillText('0', W * .66, H * .52); };
      f.sign(.12, 1.12, 4.1, 5.1, 0, draw, { clear: true, both: true, res: 2 }).rod('plain', C, [[0, 4.35, 0], [.16, 4.35, 0]], .02, 5).rod('plain', C, [[0, 4.85, 0], [.16, 4.85, 0]], .02, 5); };
    lamp(9.9, true); lamp(37.6, true); lamp(61.4, true); lamp(87.4); lamp(112);
  }
  { // ---- plants in the median: grass, low shrubs, bougainvillea, thin young babul trees, a small fig near the end; heart-shaped yellow reflectors
    const spot = (s, o) => { const [x, y] = D.at(s, o), a = D.at(s + .5, o); return front([x, y], a, ground(x, y) + .24); }, shrub = (s, o, r, h, cs = GREEN, n = 60, sz = .13) => spot(s, o).leaves(cs, [0, h * .5, 0], [r, h * .55, Math.min(r, .7)], n, sz, .7);
    /** young babul: several thin stems from the ground, a wide loose crown of small leaves */
    const babul = (s, h, w = h * .55, dry) => { const f = spot(s, between(-.15, .15)); for (let i = 0; i < 5; i++) { const a = i * 1.26 + rnd(), r = w * between(.5, .95), z = h * between(.7, 1); f.rod('plain', pick(['5E4E3E', '6E5C48']), [[Math.cos(a) * .05, -.05, Math.sin(a) * .05], [Math.cos(a) * r * .35, z * .5, Math.sin(a) * r * .3], [Math.cos(a) * r, z, Math.sin(a) * r * .75]], [.032, .022, .008], 5, false).leaves(BABUL, [Math.cos(a) * r * .8, z * .9, Math.sin(a) * r * .6], [w * .55, h * .24, w * .45], dry ? 7 : 46, .14, .6); } f.leaves(BABUL, [0, h * .72, 0], [w * .8, h * .28, w * .6], dry ? 9 : 66, .14, .6).post(0, 0); };
    /** a big-leaved milkweed: a few upright stems with pairs of pale leaves */
    const milk = (s, h) => { const f = spot(s, .1); for (let i = 0; i < 4; i++) { const a = i * 1.6 + s, r = h * .16; f.rod('plain', '7A8A5E', [[Math.cos(a) * .04, 0, Math.sin(a) * .04], [Math.cos(a) * r, h * .9, Math.sin(a) * r]], .016, 4, false).leaves(['8CA868', '9CB676', '7C9A5C'], [Math.cos(a) * r, h * .62, Math.sin(a) * r], [h * .16, h * .38, h * .16], 16, .24, .8); } };
    /** a small fig: several stems from the ground, a narrow dark crown from 1.6 m up */
    const fig = (s, h, w, stems = 5, cs = ['4E6632', '5E7638', '465A2C', '6E7A44']) => { const f = spot(s, 0); for (let i = 0; i < stems; i++) { const a = i * 1.26 + 1, r = .06; f.rod('plain', pick(['6A5A48', '7A6A56']), [[Math.cos(a) * r, -.05, Math.sin(a) * r], [Math.cos(a) * r * 1.3, h * .45, Math.sin(a) * r * 1.3], [Math.cos(a) * w * .5, h * .85, Math.sin(a) * w * .4]], [.045, .035, .015], 5, false); } f.leaves(cs, [0, h * .7, 0], [w, h * .3, w * .75], stems > 4 ? 330 : 150, .15, .75).post(0, 0); };
    for (let s = .6; s < nose - .5; s += .5) for (const o of [between(-.62, -.1), between(.1, .62)]) shrub(s, o, between(.2, .4), between(.05, .16), rnd() < .3 ? GRASS : GREEN, 34, .06);          // grass and creeping weeds
    for (const [s, r, h, n = 110] of [[4.7, .4, .6, 50], [6.3, 1.2, 1.4, 260], [8.3, 1.1, .85, 190], [26.6, .8, 1.1, 130], [28.3, .8, .95], [29.8, .8, .9], [31.5, .3, .7, 40], [33, .65, 1.2, 130], [44, .7, .9], [51.8, .9, 1.7, 200], [52.9, 1.1, 2.1, 330], [54, .8, 1.6, 180], [55.2, .55, 1.2], [58.7, 1.2, 1.55, 260], [66.6, .8, .7, 90], [72.9, .3, .4, 40], [76.3, .75, 1.5, 200], [82.3, .62, 1.25, 150], [84.8, .7, 1.2, 150], [86.2, .4, .95, 60], [101, .7, .9], [105, .7, 1], [106.8, .4, 1, 50], [110.6, .75, 1.6, 190]]) shrub(s, 0, r, h, GREEN, n, .13);
    for (const s of [55.3, 53.2, 30.2]) shrub(s, 0, .5, 1.3, PINK, 14, .09);
    for (const [s, h, w, d] of [[-.9, 2.6, 1], [6.4, 2.9, 1.1], [15.4, 2.3, .8, 1], [22.2, 3, 1.35], [42, 2, 1], [63.7, 1.9, .95, 1], [88.6, 2.6, 1.1], [98, 2.3, 1], [113.6, 2.45, 1.3]]) babul(s, h, w, d);
    for (const s of [112.9, 114.3]) spot(s, .2).rod('plain', '3A3630', [[0, -.05, 0], [0, .95, 0]], .035, 5); milk(49.3, 2.3); milk(92, 1.8); fig(93.5, 4.1, .9); fig(96.4, 4.6, 1.2, 4, BABUL);
    for (let s = 1, i = 0; s < nose; s += 2, i++) { const o = (i % 2 ? 1 : -1) * .84, f = spot(s, o), t = between(-.3, .3); for (const e of [1, -1]) f.face('paint', 'E0A822', [[0, .06, 0], [e * .07, .16, t * .05], [e * .05, .27, t * .08], [0, .32, t * .1], [-e * .05, .27, t * .08], [-e * .07, .16, t * .05]]); f.rod('plain', '2A2A2A', [[0, 0, 0], [0, .08, 0]], .014, 4); }
  }
  { // ---- asphalt beyond the junction, greyer and less dusty than the roads of the map; paler and darker patches, the overlay strip on the right
    const TAR = ['848990', '868B92', '82878E'], sheet = (a, b, n, m = 14) => { const A = way(round(a)), Z = way(round(b)); band('concrete', TAR, t => A.at(t * A.len), t => Z.at(t * Z.len), 0, 1, .04, 1 / n, m); }; band('concrete', TAR, on(EN, .05), on(ES, -.05), 189.3, 1262, .045, 4, 3);
    sheet([[1200, 1086.2], [1206, 1087.6], [1214, 1084], [1222.5, 1077.6], [1234, 1063.5], [1243.5, 1050.5]].reverse(), [[1222, 1112], [1231.5, 1112.5], [1229.6, 1108], [1229.1, 1103], [1229.3, 1098], [1230.8, 1092], [1234.5, 1086], [1241.8, 1078], [1248.4, 1069], [1253.5, 1055.5]].reverse(), 18);
    sheet([[1628, 1189.6], [1634.5, 1194.5], [1638.5, 1201], [1640.8, 1214], [1640, 1236]], [[1674, 1186], [1667, 1190.6], [1658.5, 1200.5], [1650, 1216.5], [1644.4, 1236]], 18);
    const patch = (cs, s0, s1, o0, o1, step = 2.5, w = way(MIDDLE)) => { const a = of(w, s0), b = of(w, s1), g = t => between(-.12, .12); band('concrete', cs, t => w.at(t, o0 + g()), t => w.at(t, o1 + g()), a, b, .053, step, 1); };
    const PALE = ['92939A', '8F9096', '95969B'], DARK = ['75777D', '787A80', '727479'];
    for (const [s0, s1, o0, o1] of [[204, 214, -1, 2.4], [246, 258, .4, 3], [291, 297, -3, -.6], [318, 332, 1.2, 3.1], [372, 402, 1.6, 3.6], [404, 440, 1.6, 3.4], [452, 494, 1.5, 3.4], [512, 522, -3, .2], [590, 604, .4, 3], [668, 676, -2.6, 0], [735, 744, -1, 2.6], [842, 852, .2, 3.4], [935, 946, -2.8, .4], [1050, 1066, .4, 3.2], [1140, 1150, -3, -.4], [1206, 1216, 0, 3]]) patch(PALE, s0, s1, o0, o1);
    for (const [s0, s1, o0, o1] of [[222, 230, .6, 2.6], [268, 274, -2.8, -1], [340, 352, -2.6, .4], [428, 436, -3, -.8], [540, 556, -2.6, 1.4], [628, 640, .3, 2.6], [704, 716, -3, -.4], [866, 876, -2, 1.2], [980, 992, .4, 3], [1092, 1104, -2.8, 0], [1172, 1186, .2, 3]]) patch(DARK, s0, s1, o0, o1);
  }
  { // ---- brown-grey earth under everything beside the tarmac, where the map has its orange dust
    const S = ['877967', '8C7E6B', '827462', '91836F'], under = (w, k, s0, s1, d, z = .034) => band('concrete', S, t => w.at(t, k > 0 ? -.3 : -d), t => w.at(t, k > 0 ? d : .3), of(w, s0), of(w, s1), z, 3, 4);
    under(EN, -1, 489, 895, 7.4); under(EN, -1, 895, 1250, 12.5); under(ES, 1, 489, 768, 7.4); under(ES, 1, 806, 895, 7); under(ES, 1, 895, 1262, 12.5);
    for (const [l, d] of [[[[1628, 1189.6], [1634.5, 1194.5], [1638.5, 1201], [1640.8, 1214], [1640, 1236]], -9], [[[1674, 1186], [1667, 1190.6], [1658.5, 1200.5], [1650, 1216.5], [1644.4, 1236]], 5]]) { const w = way(round(l)); band('concrete', S, t => w.at(t, d < 0 ? d : -.3), t => w.at(t, d < 0 ? .3 : d), 0, w.len, .034, 3, 3); }
  }
  { // ---- ragged edges: earth washed over the tarmac on both sides
    const side = (w, k, cs, s0, s1, most) => { const a = of(w, s0), b = of(w, s1); let u = .2; for (let s = a; s < b; s += 1.5) { const v = Math.max(.02, Math.min(most, u + between(-.4, .42))), e = Math.min(b, s + 1.5), P = [w.at(s, -k * .4), w.at(e, -k * .4), w.at(e, k * v), w.at(s, k * u)].map(q => [...q, .049]); face('concrete', pick(cs), k > 0 ? [P[3], P[2], P[1], P[0]] : P); u = v; } };
    const E = ['877967', '8B7D6B', '827463', '8E806C'], G = ['7A756B', '817C72', '726D64', '868177']; side(EN, 1, E, 489, 1098, .9); side(ES, -1, G, 489, 768, 1); side(ES, -1, G, 806, 1240, 1);
  }
  { // ---- painted lines on the asphalt, as far as they are left
    const FADE = ['C2C0B7', 'B6B5AE', 'AAAAA6', 'A09FA0', 'BCBAB1'], bit = (w, o, wd, s, e, z = .062) => band('paint', [pick(FADE)], t => w.at(t, o - wd / 2 + between(0, .012)), t => w.at(t, o + wd / 2 - between(0, .012)), s, e, z, 9);
    const worn = (w, s0, s1, share, wd = .11) => { const a = of(w, s0), b = of(w, s1); for (let s = a; s < b;) { const e = Math.min(b, s + between(.7, 2.6)); if (rnd() < share) bit(w, 0, wd, s, e); s = e + (rnd() < .4 ? between(.05, .35) : 0); } };
    const dash = (s0, s1, share) => { const a = of(M, s0), b = of(M, s1); for (let s = a; s < b; s += 6) if (rnd() < share) { const e = s + 3.1; for (let q = s + between(0, .5); q < e;) { const u = Math.min(e, q + between(.5, 1.7)); if (rnd() < .82) bit(M, 0, .11, q, u); q = u + (rnd() < .5 ? between(.04, .3) : 0); } } };
    worn(S, 190, 378, .85); worn(S, 378, 480, .3); worn(S, 480, 770, .72); worn(S, 806, 1016, .85); worn(S, 1016, 1232, .1); worn(N, 190, 330, .15); worn(N, 404, 428, .8); worn(N, 480, 770, .75); worn(N, 797, 975, .75); worn(N, 1026, 1061, .8); worn(N, 1104, 1236, .7);
    dash(190, 340, .75); dash(340, 500, .85); dash(500, 772, .8); dash(796, 1040, .9); dash(1040, 1262, .8);
    const c = way(round([[1233.5, 1116.4], [1230, 1111.5], [1228.3, 1107], [1228, 1102.5], [1228.2, 1098], [1229.6, 1091.5], [1233.2, 1085.5], [1240, 1077], [1246.2, 1069]])); line(c, 0, 0, c.len, .11);          // round the corner into Telankhedi Road
    // six rumble strips in the right lane after the junction
    for (let i = 0; i < 6; i++) { const s = 194.9 + i * 1.08; band('paint', ['A09F9A', '9A9994', 'A6A5A0'], t => M.at(of(M, t), .05), t => S.at(of(S, t), -.1), s, s + .18, .06, .5); }
    // zebra crossings
    const zebra = (s, share, left) => { for (let o = -3.3; o < 3.4; o += .98) if (rnd() < share) for (let u = 0; u < 3; u += .5) for (const q of [0, .25]) if (rnd() < left) band('paint', [pick(left < .8 ? ['A3A3A0', 'ACABA5', '9C9C9B', 'B4B2AA'] : FADE)], t => M.at(of(M, t), o + q), t => M.at(of(M, t), o + q + .25), s + u, s + u + .5, .064, 3); }; zebra(879.6, 1, .6); zebra(908.3, 1, .95);          // the first one is nearly worn away
  }
  { // ---- paver parking in front of the mural wall of Western Coalfields, flush edge stone along it
    const lot = (s0, s1) => { band('pavers', ['8A7E70', '91857A', '837768', '968A7C'], on(EN, -6.6), on(EN, -.2), s0, s1, .05, 2.6, 3); band('concrete', ['A8A59B', 'B0ADA3', '9E9B91'], on(EN, -.24), on(EN, .04), s0, s1, .058, 1.2, 1); }; lot(1102, 1158); lot(1172, 1236);
  }
}
