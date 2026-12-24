// People in the streets. Everything is made here at start-up (nothing to download): four figures, three levels of detail each, one draw call per figure and level.
// The walking is done on the graphics chip: each point knows its limb, and gait = (phase, how much) moves the limbs. A figure's own frame: right +x, up +y, forward -z, as the player's.
import * as THREE from 'three';

// ------------------------------------------------------------- the figures. Slots: what colour a point takes
const SKIN = 0, TOP = 1, LOW = 2, HAIR = 3, SHOE = 4, TRIM = 5, LIP = 6;
const LEGL = 1, LEGR = 2, ARML = 3, ARMR = 4, SKIRT = 5; // limbs; 0 does not move
const HIP = .9, KNEE = .48, SHOULDER = 1.358, ELBOW = 1.085, HIPX = .085, SHX = .168;
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function builder(q) { // q: 0 finest, 1 middle, 2 far
  const P = [], R = [], I = [], round = n => q === 0 ? n : q === 1 ? Math.max(5, Math.round(n * .45)) : 4;
  const point = (x, y, z, limb, slot) => {
    let a = 0, b = 0; if (limb === LEGL || limb === LEGR) { a = 1; b = 1 - ease(KNEE - .05, KNEE + .05, y); } else if (limb === ARML || limb === ARMR) { a = 1; b = 1 - ease(ELBOW - .04, ELBOW + .04, y); } else if (limb === SKIRT) a = Math.max(0, HIP - y);
    P.push(x, y, z); R.push(limb, a, b, slot); return P.length / 3 - 1; };
  /** rings [along, cx, cother, rx, rother, slot]; axis y: along is the height; axis z: along is the depth */
  const loft = (rings, n, limb = 0, { axis = 'y', cap = true, ripple } = {}) => { if (rings.length < 2) return;
    if (q === 2 && rings.length > 4) { const keep = Math.ceil(rings.length / 4); rings = rings.filter((r, i) => i % keep === 0 || i === rings.length - 1 || r[5] !== rings[i - 1][5]); } else if (q === 1 && rings.length > 6) rings = rings.filter((r, i) => i % 2 === 0 || i === rings.length - 1 || r[5] !== rings[i - 1][5] || r[5] !== rings[i + 1][5]);
    n = round(n); let last = null, slot = -1, prev = null; const up = rings.at(-1)[0] > rings[0][0] ? 1 : -1, put = (r, s) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, k = ripple && q === 0 ? 1 + ripple(t, r[0]) : 1, u = r[1] + Math.sin(t) * r[3] * k, w = r[2] - Math.cos(t) * r[4] * k; return axis === 'y' ? point(u, r[0], w, limb, s) : point(u, w, r[0], limb, s); });
    const flip = (axis === 'y' ? up > 0 : up < 0), tri = (a, b, c) => flip ? I.push(a, b, c) : I.push(a, c, b);
    for (const r of rings) { if (prev && r[5] !== slot) last = put(prev, r[5]); const now = put(r, r[5]); if (last) for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(last[i], now[i], now[j]); tri(last[i], now[j], last[j]); } last = now; prev = r; slot = r[5]; }
    if (cap && q < 2) for (const [r, s] of [[rings[0], 1], [rings.at(-1), 0]]) { const e = put(r, r[5]), c = axis === 'y' ? point(r[1], r[0], r[2], limb, r[5]) : point(r[1], r[2], r[0], limb, r[5]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; s ? tri(c, e[i], e[j]) : tri(c, e[j], e[i]); } }
  };
  const ball = (x, y, z, rx, ry, rz, slot, n = 14, limb = 0, cut) => { n = round(n); const m = Math.max(3, Math.round(n * .6)), g = []; for (let j = 0; j <= m; j++) { const v = j / m * Math.PI, row = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, p = [x + Math.sin(t) * Math.sin(v) * rx, y + Math.cos(v) * ry, z - Math.cos(t) * Math.sin(v) * rz]; row.push(point(...(cut ? cut(p) : p), limb, slot)); } g.push(row); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; I.push(g[j][i], g[j + 1][k], g[j + 1][i], g[j][i], g[j][k], g[j + 1][k]); } };
  /** cloth lying on the body: two edges given as [angle from the front in degrees, positive to the left, height], on the shape `at(y)` = [rx, rz, cz] */
  const cloth = (A, B, at, slot, border, rows = 22, cols = 5, off = .012) => { if (q) { rows = q === 1 ? 10 : 6; cols = q === 1 ? 2 : 1; }
    const on = (E, t) => { const f = t * (E.length - 1), i = Math.min(E.length - 2, Math.floor(f)), k = f - i; return [E[i][0] + (E[i + 1][0] - E[i][0]) * k, E[i][1] + (E[i + 1][1] - E[i][1]) * k]; }, g = [];
    for (let r = 0; r <= rows; r++) { const a = on(A, r / rows), b = on(B, r / rows), row = []; for (let c = 0; c <= cols; c++) { const k = c / cols, d = (a[0] + (b[0] - a[0]) * k) * Math.PI / 180, y = a[1] + (b[1] - a[1]) * k, [rx, rz, cz] = at(y), o = off + (q ? .006 : Math.sin(k * 19 + r * .4) * .0035); row.push([-Math.sin(d) * (rx + o), y, cz - Math.cos(d) * (rz + o), c === 0 || c === cols]); } g.push(row); }
    const edge = border ? rows - (q ? 1 : 2) : rows; for (const [lo, hi, s] of border ? [[0, edge, slot], [edge, rows, TRIM]] : [[0, rows, slot]]) for (const back of [0, 1]) { const id = g.map((row, r) => r < lo || r > hi ? null : row.map(p => point(p[0], p[1], p[2], 0, s))); for (let r = lo; r < hi; r++) for (let c = 0; c < cols; c++) { const [a, b, d, e] = [id[r][c], id[r][c + 1], id[r + 1][c], id[r + 1][c + 1]]; back ? I.push(a, d, b, b, d, e) : I.push(a, b, d, b, e, d); } } };
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rig', new THREE.Float32BufferAttribute(R, 4)); g.setIndex(I); g.computeVertexNormals(); return g; };
  return { loft, ball, cloth, done, q };
}
const shapeAt = rings => y => { let i = 0; while (i < rings.length - 2 && (rings[i + 1][0] - y) * (rings[1][0] - rings[0][0]) < 0) i++; const a = rings[i], b = rings[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0] || 1))); return [a[3] + (b[3] - a[3]) * t, a[4] + (b[4] - a[4]) * t, a[2] + (b[2] - a[2]) * t]; };

function head(b, { hair = 'short', moustache = false } = {}) {
  b.loft([[1.43, 0, .012, .056, .054, SKIN], [1.50, 0, .004, .05, .052, SKIN], [1.54, 0, 0, .05, .05, SKIN]], 12);
  b.loft([[1.496, 0, -.05, .02, .02, SKIN], [1.505, 0, -.043, .036, .036, SKIN], [1.525, 0, -.03, .05, .054, SKIN], [1.555, 0, -.014, .061, .072, SKIN], [1.59, 0, -.006, .068, .083, SKIN], [1.625, 0, 0, .071, .088, SKIN], [1.66, 0, .004, .069, .086, SKIN], [1.69, 0, .008, .055, .068, SKIN], [1.708, 0, .01, .025, .03, SKIN]], 18);
  const cut = low => ([x, y, z]) => { const line = 1.66 - (z > -.02 ? ease(-.02, .05, z) * (1.66 - low) : 0); return y < line ? [x * .72, Math.max(y, line - .03), (z - .01) * .72 + .01] : [x, y, z]; };
  b.ball(0, 1.632, .014, .08, .096, .1, HAIR, 20, 0, cut(hair === 'short' ? 1.56 : 1.53));
  if (hair === 'bun') b.ball(0, 1.585, .115, .042, .04, .034, HAIR, 12); if (hair === 'plait') b.loft([[1.6, 0, .098, .026, .02, HAIR], [1.5, 0, .1, .023, .02, HAIR], [1.38, 0, .112, .02, .017, HAIR], [1.27, 0, .118, .016, .013, HAIR], [1.19, 0, .116, .006, .006, HAIR]], 8);
  if (b.q) return;
  b.loft([[1.612, 0, -.083, .007, .008, SKIN], [1.59, 0, -.088, .009, .013, SKIN], [1.573, 0, -.088, .015, .018, SKIN], [1.565, 0, -.082, .012, .012, SKIN]], 8);
  for (const s of [-1, 1]) { b.ball(s * .0715, 1.592, .006, .009, .027, .016, SKIN, 8); b.ball(s * .028, 1.606, -.0785, .011, .0052, .006, SHOE, 8); b.ball(s * .029, 1.622, -.08, .017, .0032, .006, HAIR, 8); }
  b.ball(0, 1.543, -.0835, .021, .0058, .006, LIP, 8); if (moustache) b.ball(0, 1.555, -.0855, .027, .0065, .008, HAIR, 10);
}
function arms(b, sleeve, slot = TOP, r = .051, sh = SHX) { // sleeve: how far down it goes
  for (const s of [-1, 1]) { const x = y => s * (sh + (SHOULDER - y) * .13), l = s < 0 ? ARML : ARMR, R0 = y => y > ELBOW ? .036 + (y - ELBOW) * .035 : .0245 + (y - .87) * .046, ring = [];
    for (const y of [SHOULDER + .042, SHOULDER + .036, SHOULDER + .022, SHOULDER, 1.31, 1.24, 1.16, ELBOW + .02, ELBOW - .02, 1.05, .97, .9, .87]) { const top = y > SHOULDER ? Math.sqrt(Math.max(.03, 1 - ((y - SHOULDER) / .043) ** 2)) : 1; if (y >= sleeve) ring.push([y, x(y), 0, Math.max(R0(y) + .012, r - (SHOULDER - y) * .03) * top, Math.max(R0(y) + .012, r - (SHOULDER - y) * .03) * top * 1.05, slot]); else ring.push([y, x(y), 0, R0(y), R0(y), SKIN]); }
    b.loft(ring, 10, l); b.loft([[.885, x(.88), 0, .021, .026, SKIN], [.845, x(.85), -.004, .019, .038, SKIN], [.80, x(.8), -.008, .017, .037, SKIN], [.76, x(.76), -.012, .014, .028, SKIN], [.735, x(.74), -.014, .008, .014, SKIN]], 8, l); }
}
function legs(b, from, slot, wide = 1, hem = .075) {
  for (const s of [-1, 1]) { const l = s < 0 ? LEGL : LEGR, x = y => s * (HIPX - (HIP - y) * .012), rings = [[HIP + .06, .04], [HIP + .03, .068], [HIP - .03, .083], [.76, .081], [.62, .072], [KNEE, .062], [.36, .061], [.22, .055], [hem, .054]].filter(r => r[0] <= from).map(([y, r]) => [y, x(y), y < .45 ? .008 : 0, r * wide, r * wide * 1.06, slot]);
    b.loft(rings, 12, l); b.loft([[.15, x(.15), .012, .03, .034, SKIN], [.055, x(.05), .012, .03, .036, SKIN]], 8, l);
    b.loft([[.075, x(0), .036, .024, .024, SHOE], [.055, x(0), .037, .034, .034, SHOE], [.0, x(0), .042, .036, .042, SHOE], [-.06, x(0) + s * .003, .034, .042, .033, SHOE], [-.12, x(0) + s * .005, .026, .042, .025, SHOE], [-.165, x(0) + s * .003, .02, .03, .018, SHOE], [-.18, x(0), .018, .014, .01, SHOE]], 10, l, { axis: 'z' }); }
}
const MAN = [[.79, 0, 0, .186, .146, TOP], [.88, 0, 0, .183, .138, TOP], [.98, 0, -.004, .168, .126, TOP], [1.08, 0, -.006, .162, .121, TOP], [1.2, 0, -.004, .172, .122, TOP], [1.31, 0, .002, .184, .118, TOP], [1.37, 0, .008, .186, .104, TOP], [1.408, 0, .012, .168, .086, TOP], [1.435, 0, .012, .118, .07, TOP], [1.455, 0, .012, .076, .062, TOP], [1.462, 0, .01, .064, .06, TOP]];
const WOMAN = [[.94, 0, 0, .16, .118, SKIN], [1.02, 0, 0, .137, .1, SKIN], [1.09, 0, 0, .13, .096, SKIN], [1.13, 0, 0, .134, .1, TOP], [1.22, 0, -.014, .147, .122, TOP], [1.29, 0, -.01, .155, .116, TOP], [1.355, 0, .004, .168, .096, TOP], [1.395, 0, .01, .15, .08, TOP], [1.425, 0, .012, .098, .064, SKIN], [1.45, 0, .01, .058, .056, SKIN]];
const KURTA = low => [[low, 0, 0, .205, .165, TOP], [.65, 0, 0, .198, .155, TOP], [.8, 0, 0, .186, .138, TOP], [.92, 0, 0, .172, .125, TOP], [1.03, 0, 0, .15, .11, TOP], [1.12, 0, -.004, .148, .11, TOP], [1.22, 0, -.012, .157, .122, TOP], [1.31, 0, -.004, .169, .112, TOP], [1.365, 0, .006, .172, .096, TOP], [1.402, 0, .012, .15, .08, TOP], [1.44, 0, .012, .08, .062, TOP], [1.455, 0, .01, .06, .058, TOP]];
const FIGURES = {
  man(b) { legs(b, 2, LOW); b.loft(MAN, 18); arms(b, 1.15); head(b, { moustache: true }); },
  saree(b) {
    const skirt = [[1.045, 0, 0, .136, .102, LOW], [1.0, 0, 0, .152, .114, LOW], [.92, 0, .004, .176, .134, LOW], [.8, 0, .006, .182, .144, LOW], [.6, 0, .004, .176, .146, LOW], [.4, 0, 0, .172, .15, LOW], [.2, 0, 0, .178, .158, LOW], [.115, 0, 0, .182, .164, LOW], [.05, 0, 0, .186, .168, TRIM]];
    legs(b, 0, LOW); b.loft(skirt, 26, SKIRT, { ripple: (t, y) => { const front = Math.max(0, Math.cos(t)); return .03 * front * Math.sin(t * 22) * ease(1, .7, y) + .012 * Math.sin(t * 9) * ease(.9, .2, y); } });
    b.loft(WOMAN, 18); arms(b, 1.24, TOP, .044, .152); const all = [...skirt.slice(1, 3).reverse(), ...WOMAN.slice(2)], at = shapeAt(all);
    b.cloth([[-95, 1.09], [-55, 1.15], [-15, 1.26], [30, 1.385], [62, 1.43], [100, 1.435], [135, 1.41], [158, 1.3], [165, 1.12], [168, .95], [170, .80]], [[-95, .97], [-40, .98], [20, 1.05], [64, 1.21], [80, 1.36], [96, 1.4], [108, 1.36], [112, 1.25], [115, 1.08], [116, .92], [117, .78]], at, LOW, true);
    head(b, { hair: 'bun' });
  },
  kurta(b) { legs(b, .75, LOW, 1.05); const k = KURTA(.52); b.loft(k, 22, SKIRT); arms(b, 1.12, TOP, .045, .156); const at = shapeAt(k);
    b.cloth([[170, .92], [165, 1.15], [150, 1.36], [95, 1.44], [40, 1.34], [0, 1.29], [-40, 1.34], [-95, 1.44], [-150, 1.36], [-165, 1.15], [-170, .92]], [[130, .9], [125, 1.12], [115, 1.32], [88, 1.4], [50, 1.22], [0, 1.13], [-50, 1.22], [-88, 1.4], [-115, 1.32], [-125, 1.12], [-130, .9]], at, TRIM, false, 26, 4);
    head(b, { hair: 'plait' }); },
  elder(b) { legs(b, .75, LOW, 1.15); b.loft(KURTA(.6).map(r => [r[0], r[1], r[2], r[3] * 1.03, r[4] * 1.06, TOP]), 20, SKIRT); arms(b, .93, TOP, .054); head(b, { moustache: true });
    b.loft([[1.655, 0, .006, .083, .106, TRIM], [1.71, 0, .006, .074, .108, TRIM], [1.745, 0, .006, .03, .102, TRIM]], 16); },
};

// ------------------------------------------------------------- the material
const MOVE = `
attribute vec4 rig;attribute vec2 gait;attribute vec4 pose;
vec2 turnBy(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void walk(inout vec3 p,inout vec3 n){
  float s=sin(gait.x),c=cos(gait.x),g=gait.y,A=.44*min(g,1.);int l=int(rig.x+.5);
  if(l==5){float k=clamp(p.x/.12,-1.,1.);p.z+=k*s*A*rig.y*1.02;}
  else if(l>0){bool leg=l<3;float d=(l==1||l==4)?1.:-1.;
    float up=leg?d*s*A:d*s*A*.8+(l==4?pose.x:pose.z),low=leg?-g*(.12+.62*max(0.,d*c)):.16+(l==4?pose.y:pose.w);
    vec2 o=leg?vec2(${HIP},0.):vec2(${SHOULDER},0.),k=leg?vec2(${KNEE},0.):vec2(${ELBOW},0.);
    p.yz=turnBy(p.yz-k,low*rig.z)+k;n.yz=turnBy(n.yz,low*rig.z);p.yz=turnBy(p.yz-o,up*rig.y)+o;n.yz=turnBy(n.yz,up*rig.y);}
  p.y+=abs(c)*g*.022-.012*g;
}`;
function cloths() {
  const m = new THREE.MeshStandardMaterial({ roughness: .86, metalness: 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${MOVE}\nattribute vec3 cTop;attribute vec3 cLow;attribute vec3 cTrim;attribute vec4 look;varying vec3 vC;varying vec3 vB;flat varying vec2 vPat;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal,moved=position;walk(moved,objectNormal);')
      .replace('#include <begin_vertex>', `vec3 transformed=moved;{int k=int(rig.w+.5);vec3 skin=mix(vec3(.36,.19,.105),vec3(.13,.062,.034),look.x),hair=mix(vec3(.009,.008,.0075),vec3(.42,.41,.39),look.y);
 vC=k==0?skin:k==1?cTop:k==2?cLow:k==3?hair:k==4?vec3(.035,.026,.02):k==5?cTrim:skin*vec3(.72,.5,.5);vB=position;vPat=vec2(k==1?look.z:k==2&&(look.w>.5&&look.w<1.5||look.w>2.5)?3.:0.,k==2&&look.w>1.5||k==5&&look.w<-.5?2.:0.);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;varying vec3 vB;flat varying vec2 vPat;')
      .replace('#include <color_fragment>', `{vec3 c=vC;float a=atan(vB.x,-vB.z)*.17,w=max(fwidth(a),fwidth(vB.y))*1.5,fade=1.-smoothstep(.004,.014,w);
 if(vPat.x>.5&&vPat.x<1.5)c*=1.-.42*fade*smoothstep(.62,.75,abs(fract(a/.026)*2.-1.));                       // stripes
 else if(vPat.x>1.5&&vPat.x<2.5)c*=1.-.3*fade*(smoothstep(.6,.72,abs(fract(a/.045)*2.-1.))+smoothstep(.6,.72,abs(fract(vB.y/.045)*2.-1.))); // checks
 else if(vPat.x>2.5){vec2 q=vec2(a,vB.y)/.055;q.x+=.5*mod(floor(q.y),2.);c=mix(c,c*.35+.32,.55*fade*(1.-smoothstep(.15,.24,length(fract(q)-.5))));} // small print
 if(vPat.y>1.5){float f=vB.y>1.03?sin((vB.y*.8+vB.x)*95.):sin(a*(150.+60.*step(abs(a),.12)))*smoothstep(1.05,.75,vB.y);c*=1.+.2*f*fade*(vB.y>1.03?.6:1.);}
 c*=.8+.2*smoothstep(.0,.9,vB.y);float grey=dot(c,vec3(.3,.59,.11));c=mix(vec3(grey),c,.8)*.82;diffuseColor.rgb=c;}`);
  };
  m.customProgramCacheKey = () => 'people'; return m;
}
function shade() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <begin_vertex>', 'vec3 transformed=position;{vec3 n=vec3(0.,1.,0.);walk(transformed,n);}'); }; m.customProgramCacheKey = () => 'people shade'; return m; }

// ------------------------------------------------------------- who wears what. Everyday colours, by hand
const hex = (...l) => l.map(c => new THREE.Color(c)), SHIRT = hex(0xe8e6df, 0x9fb7cf, 0x35506f, 0x7b2a2e, 0x4d6b50, 0xc9b78e, 0x5a5d63, 0xd9c7c9, 0x2b2d31, 0xb8683a, 0x86a5a0, 0x6d5a86), TROUSER = hex(0x23262c, 0x3a3f49, 0x54493c, 0x2d3b55, 0x7a6f5c, 0x1b1c1f, 0x46536b),
  SAREE = hex(0xa3203a, 0x1f6a55, 0xc7781f, 0x5b2a6b, 0x20588c, 0xc34f73, 0xd2b23c, 0x7d1f22, 0x2e7f86, 0x9aa83a, 0xb23a1e), GOLD = hex(0xb08a3a, 0xc9a24c, 0x7a1f2a, 0x1f3f6a, 0x2b5a3a), PRINT = hex(0xc84b63, 0x2f7f8f, 0xd6963a, 0x6a4a94, 0x3f7a4c, 0xd8c9b0, 0x27406e, 0xa62f2f, 0xe0a7b5), PALE = hex(0xe9e6dc, 0xdedccf, 0xe7dfc8, 0xcfd6d8);
const NEAR = 14, MID = 45, REACH = 130;

/** g: scene, me, level, walk (road lines), gap, crossed, paved, built(x, z): how built-up a place is, 0 to 1, drive, height above ground, busy: [x, z, r, how much] */
export function makePeople(g) {
  const { scene, me } = g, seeded = n => { let s = (n * 2654435761 >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; };
  const CAP = 260, skin = cloths(), dark = shade(), kinds = Object.keys(FIGURES), sets = {}; let tris = {};
  for (const k of kinds) { sets[k] = [0, 1, 2].map(q => { const b = builder(q); FIGURES[k](b); const geo = b.done(), m = new THREE.InstancedMesh(geo, skin, CAP); m.customDepthMaterial = dark; m.castShadow = q < 2; m.receiveShadow = q < 2; m.frustumCulled = false; m.count = 0; m.name = `people ${k} ${q}`;
      const own = {}; for (const [n, s] of [['gait', 2], ['pose', 4], ['cTop', 3], ['cLow', 3], ['cTrim', 3], ['look', 4]]) { own[n] = new THREE.InstancedBufferAttribute(new Float32Array(CAP * s), s); own[n].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, own[n]); } m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return { m, own }; }); tris[k] = sets[k].map(s => s.m.geometry.index.count / 3); }

  // ---- stretches of roadside to walk on, worked out only when the viewer comes near, a little per frame
  const parts = new Map(), PIECE = 60; g.walk.forEach((w, n) => { let at = 0, cur = [w[0]], k = 0; const close = () => { if (cur.length > 1 && at > 10) { const m = cur[cur.length >> 1]; for (const s of [-1, 1]) parts.set(`${n}.${k}.${s}`, { line: cur, side: s, x: m[0], z: m[1], id: n * 977 + k * 31 + (s > 0 ? 7 : 0), long: at }); k++; } };
    for (let i = 1; i < w.length; i++) { let a = w[i - 1]; const b = w[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (at + d > PIECE) { const t = (PIECE - at) / d, m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; cur.push(m); at = PIECE; close(); cur = [m]; at = 0; a = m; d = Math.hypot(b[0] - a[0], b[1] - a[1]); } cur.push(b); at += d; } close(); });
  function* survey(p) { // the line the people keep to: along the edge of the tarmac, where nothing stands
    const pts = [], run = [], L = p.line; let lead = 0; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], d = Math.hypot(bx - ax, bz - az); if (d < 1e-3) continue; for (; lead <= d; lead += 2) pts.push([ax + (bx - ax) * lead / d, az + (bz - az) * lead / d, -(bz - az) / d * p.side, (bx - ax) / d * p.side]); lead -= d; }
    for (const [x, z, nx, nz] of pts) { let best = 0; for (let d = .8; d <= 8; d += .45) { const u = x + nx * d, w = z + nz * d; if (!g.paved(u, w) || g.crossed(x, z, u, w)) break; if (g.gap(u, w) > .4) best = d; } run.push(best); yield; }
    p.runs = []; let cur = null; run.forEach((d, i) => { let k = 0, m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(run.length - 1, i + 2); j++) if (run[j] > 0) { k += run[j]; m++; } const u = Math.min(d, m ? k / m : 0) - .15, [x, z, nx, nz] = pts[i], ok = d > .9 && u > .7 && g.gap(x + nx * u, z + nz * u) > .3; if (ok) (cur ??= []).push([x + nx * u, z + nz * u, nx, nz]); else { if (cur?.length > 5) p.runs.push(cur); cur = null; } }); if (cur?.length > 5) p.runs.push(cur);
    let busy = .12 + .88 * g.built(p.x, p.z); for (const [x, z, r, k] of g.busy || []) if (Math.hypot(p.x - x, p.z - z) < r) busy = Math.max(busy, k); p.busy = busy; p.folk = populate(p); p.ready = true;
  }
  let crowd = 1; const pick = (l, r) => l[Math.floor(r() * l.length)];
  function person(r) {
    const u = r(), kind = u < .52 ? 'man' : u < .73 ? 'saree' : u < .9 ? 'kurta' : 'elder', young = kind === 'man' && r() < .14, o = { kind, tall: (kind === 'man' ? .98 : kind === 'elder' ? .95 : .915) * (young ? .8 : 1) * (.96 + r() * .08), wide: .93 + r() * .16, pace: (kind === 'elder' ? .75 : kind === 'saree' ? .95 : 1.1) + r() * .3, phase: r() * 6.28, amount: 0, wait: 0, dx: 0, dz: 0, pose: [0, 0, 0, 0] };
    const grey = kind === 'elder' ? .75 + r() * .25 : r() < .15 ? .35 : 0; o.look = [r(), grey, 0, 0];
    if (kind === 'man') { o.top = pick(SHIRT, r); o.low = pick(TROUSER, r); o.trim = o.top; const v = r(); o.look[2] = v < .2 ? 1 : v < .42 ? 2 : 0; if (young) { o.top = SHIRT[0]; o.low = TROUSER[3]; o.look[2] = 0; } } else if (kind === 'saree') { o.low = pick(SAREE, r); o.top = pick(SAREE, r); o.trim = pick(GOLD, r); o.look[3] = r() < .5 ? 3 : 2; } else if (kind === 'kurta') { o.top = pick(PRINT, r); o.low = r() < .5 ? pick(PALE, r) : pick(TROUSER, r); o.trim = pick(PRINT, r); o.look[2] = r() < .6 ? 3 : 0; o.look[3] = -1; } else { o.top = pick(PALE, r); o.low = PALE[0]; o.trim = PALE[0]; }
    return o;
  }
  const hold = (o, r) => { const v = r(); o.pose = v < .3 ? [.35, 1.55, 0, 0] : v < .45 ? [-.35, .1, -.35, .1] : v < .6 ? [.25, 1.3, .3, 1.35] : [0, 0, 0, 0]; }; // looks at a phone, hands behind the back, arms folded, or just stands
  function populate(p) {
    const r = seeded(p.id + 1), out = []; for (const run of p.runs) { const want = run.length * 2 / 100 * 7 * p.busy * crowd; let n = Math.floor(want + r());
      while (n-- > 0) { const o = person(r); o.run = run; o.s = r() * (run.length - 1.01); o.dir = r() < .5 ? 1 : -1; o.off = (r() - .7) * .5;
        if (r() < .34 && n > 0) { n--; const q = person(r), i = Math.floor(o.s), [x, z, nx, nz] = run[i], mate = [x - nx * .1, z - nz * .1]; q.run = run; for (const [a, k] of [[o, -.42], [q, .42]]) { a.stay = true; a.x = mate[0] - nz * k; a.z = mate[1] + nx * k; a.face = Math.atan2(nz * k, -nx * k); hold(a, r); } if (g.gap(o.x, o.z) > .2 && g.gap(q.x, q.z) > .2) { out.push(o, q); } } // two talking
        else if (r() < .18) { const [x, z, nx, nz] = run[Math.floor(o.s)]; o.stay = true; o.x = x; o.z = z; o.face = Math.atan2(nx, nz) + (r() - .5); hold(o, r); out.push(o); } else out.push(o); } }
    return out;
  }
  let active = [], work = null, sx = 1e9, sz = 1e9, shown = 0; const queue = [];
  function around() { sx = me.x; sz = me.z; active = []; queue.length = 0; for (const p of parts.values()) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < REACH + PIECE / 2) p.ready ? active.push(p) : queue.push([d, p]); } queue.sort((a, b) => a[0] - b[0]); }

  const M = new THREE.Matrix4(), turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); }; let frame = 0;
  function put(o, d) { const q = d < NEAR ? 0 : d < MID ? 1 : 2, t = sets[o.kind][q], n = t.m.count; if (n >= CAP) return; t.m.count = n + 1; const c = Math.cos(o.face), s = Math.sin(o.face), w = o.tall * o.wide; M.set(c * w, 0, s * w, o.x, 0, o.tall, 0, o.y, -s * w, 0, c * w, o.z, 0, 0, 0, 1); t.m.setMatrixAt(n, M);
    const a = t.own; a.gait.setXY(n, o.phase, o.amount); a.pose.setXYZW(n, ...o.pose); a.cTop.setXYZ(n, o.top.r, o.top.g, o.top.b); a.cLow.setXYZ(n, o.low.r, o.low.g, o.low.b); a.cTrim.setXYZ(n, o.trim.r, o.trim.g, o.trim.b); a.look.setXYZW(n, ...o.look); shown++; }
  function step(dt) {
    frame++; const high = g.up(); for (const k of kinds) for (const t of sets[k]) t.m.count = 0; shown = 0;
    if (high < 90 && crowd > 0) {
      if (Math.hypot(me.x - sx, me.z - sz) > 12) around();
      const end = performance.now() + 2; while (performance.now() < end) { if (!work) { const n = queue.shift(); if (!n) break; work = [survey(n[1]), n[1]]; } if (work[0].next().done) { active.push(work[1]); work = null; } }
      const mine = g.drive?.current(), cars = (g.drive?.traffic() || []).map(({ o, f }) => ({ v: o, vs: f, vc: Math.cos(o.h), vn: -Math.sin(o.h) }));
      for (const p of active) for (const o of p.folk) {
        const run = o.run; let speed = 0;
        if (!o.stay) {
          if (o.wait > 0) o.wait -= dt; else { speed = o.pace; o.s += o.dir * o.pace * dt / 2; if (o.s <= 0 || o.s >= run.length - 1.01) { o.s = Math.max(0, Math.min(run.length - 1.01, o.s)); o.dir = -o.dir; o.wait = 1 + (o.phase % 1) * 4; } }
          const i = Math.floor(o.s), t = o.s - i, a = run[i], b = run[Math.min(run.length - 1, i + 1)], x = a[0] + (b[0] - a[0]) * t + a[2] * o.off, z = a[1] + (b[1] - a[1]) * t + a[3] * o.off; o.hx = x; o.hz = z; if (o.face === undefined) o.face = Math.atan2(-(b[0] - a[0]) * o.dir, -(b[1] - a[1]) * o.dir); if (speed) o.face = turn(o.face, Math.atan2(-(b[0] - a[0]) * o.dir, -(b[1] - a[1]) * o.dir), dt * 5);
        } else { o.hx ??= o.x; o.hz ??= o.z; }
        const d = Math.hypot(o.hx + o.dx - me.x, o.hz + o.dz - me.z); if (d > REACH) continue;
        // make room: for the player on foot, and in good time for the vehicle the player drives
        let px = 0, pz = 0; for (const { v, vs, vc, vn } of cars) { const rx = o.hx + o.dx - v.x, rz = o.hz + o.dz - v.z; if (Math.abs(rx) + Math.abs(rz) > 90) continue; const along = rx * vc + rz * vn, across = -rx * vn + rz * vc, W = v.k.size[1] + .55, L = v.k.size[0] + .5, look = Math.max(2, Math.abs(vs) * 1.3), a = vs < 0 ? -along : along; if (a > -L && a < L + look && Math.abs(across) < W + .5) { const k = across < 0 ? -1 : 1, q = W + .6 - Math.abs(across); px = -vn * k * q; pz = vc * k * q; if (Math.abs(along) < L && Math.abs(across) < W) { o.dx += -vn * k * (W - Math.abs(across)); o.dz += vc * k * (W - Math.abs(across)); } } }
        if (!px && !pz && !mine && d < .75 && high < 2) { const k = (.75 - d) / Math.max(d, .05); px = (o.hx + o.dx - me.x) * k; pz = (o.hz + o.dz - me.z) * k; }
        if (px || pz) { o.dx += px * Math.min(1, dt * 6); o.dz += pz * Math.min(1, dt * 6); speed = Math.max(speed * .6, .8); } else if (o.dx || o.dz) { const back = Math.exp(-dt * .9); o.dx *= back; o.dz *= back; if (Math.abs(o.dx) + Math.abs(o.dz) < .02) o.dx = o.dz = 0; }
        o.x = o.hx + o.dx; o.z = o.hz + o.dz; if (o.y === undefined || d < 30 || (frame + (o.phase * 10 | 0)) % 8 === 0) o.y = g.level(o.x, o.z);
        o.amount += ((speed ? Math.min(1, speed / 1.15) * (o.kind === 'saree' ? .62 : 1) : 0) - o.amount) * Math.min(1, dt * 6); o.phase += (speed || .0) * dt * (o.kind === 'saree' ? 6 : 4.45) / o.tall; put(o, Math.hypot(d, high));
      }
    }
    for (const k of kinds) for (const t of sets[k]) { t.m.visible = t.m.count > 0; if (t.m.visible) { t.m.instanceMatrix.needsUpdate = true; for (const a of Object.values(t.own)) a.needsUpdate = true; } }
  }
  /** Nobody can be walked through */
  function push(p) { if (g.up() > 2) return; for (const q of active) if (Math.abs(q.x - p.x) < 60 && Math.abs(q.z - p.z) < 60) for (const o of q.folk) { const dx = p.x - o.x, dz = p.z - o.z, d = dx * dx + dz * dz; if (d < .1764 && d > 1e-6) { const k = Math.sqrt(d); p.x += dx / k * (.42 - k); p.z += dz / k * (.42 - k); } } }
  return { step, push, tris, shown: () => shown, waiting: () => queue.length + (work ? 1 : 0), crowd: n => { crowd = n; for (const p of parts.values()) if (p.ready) p.folk = populate(p); }, near: () => active.flatMap(p => p.folk).filter(o => o.x !== undefined).map(o => ({ o, d: Math.hypot(o.x - me.x, o.z - me.z) })).sort((a, b) => a.d - b.d), sets };
}
