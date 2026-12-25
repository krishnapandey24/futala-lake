// What driving leaves behind: black lines of sliding tyres, their smoke, dust from bare ground, sparks of a crash. A fixed number of each, the oldest go first.
import * as THREE from 'three';
const LINES = 700, LAST = 28, BITS = 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeEffects({ scene, camera, level, sunset }) {
  // ---- tyre lines: a ring of flat pieces on the road
  const P = new Float32Array(LINES * 12), A = new Float32Array(LINES * 8), I = new Uint16Array(LINES * 6), time = { value: 0 }; for (let i = 0; i < LINES; i++) I.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6); A.fill(-1e3);
  const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), aa = new THREE.BufferAttribute(A, 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('age', aa); g.setIndex(new THREE.BufferAttribute(I, 1));
  const lines = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: THREE.DoubleSide, uniforms: { time },
    vertexShader: `attribute vec2 age;uniform float time;varying float a;void main(){a=age.y*clamp((${LAST}.-(time-age.x))/9.,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);a*=clamp((130.-length(p.xyz))/50.,0.,1.);gl_Position=projectionMatrix*p;}`, fragmentShader: 'varying float a;void main(){if(a<.004)discard;gl_FragColor=vec4(.012,.012,.013,a);}' }));
  lines.frustumCulled = false; lines.renderOrder = 2; lines.visible = false; scene.add(lines); let n = 0, newest = -1e3; const lane = [];
  // ---- smoke, dust and sparks
  const B = Array.from({ length: BITS }, () => ({ t: 1, long: 0 })), bp = new Float32Array(BITS * 3), bd = new Float32Array(BITS * 3), bg = new THREE.BufferGeometry(), b1 = new THREE.BufferAttribute(bp, 3).setUsage(THREE.DynamicDrawUsage), b2 = new THREE.BufferAttribute(bd, 3).setUsage(THREE.DynamicDrawUsage); bg.setAttribute('position', b1); bg.setAttribute('look', b2);
  const scale = { value: 800 }, light = { value: 1 }, bits = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { scale, light },
    vertexShader: 'attribute vec3 look;uniform float scale;varying vec2 v;void main(){v=look.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(420.,look.x*scale/max(.3,-p.z));v.x*=clamp((-p.z-.5)*.8,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform float light;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float k=1.-r,a=v.x*(v.y>1.5?k:k*k);vec3 c=v.y>1.5?vec3(6.,2.6,.7):v.y>.5?vec3(.62,.46,.30)*light:vec3(.95,.95,.97)*light;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,v.y>1.5?0.:a);}` }));
  bits.frustumCulled = false; bits.renderOrder = 6; bits.visible = false; scene.add(bits); let next = 0, alive = 0, owe = 0;
  const bit = (kind, x, y, z, vx, vy, vz, long, size, grow, a) => { Object.assign(B[next], { kind, x, y, z, vx, vy, vz, t: 0, long, size, grow, a }); next = (next + 1) % BITS; alive = 1; }, r = k => (Math.random() - .5) * 2 * k, often = q => { owe += q; const m = Math.floor(owe); owe -= m; return Math.min(4, m); };
  return {
    /** One more piece of the line of wheel i; lift: the line ends here */
    skid(i, x, z, a, w) {
      const y = level(x, z) + .022, l = lane[i]; if (!l) { lane[i] = { x, y, z, L: null, a }; return; } const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < .22) return; if (d > 4 || Math.abs(y - l.y) > .5) { lane[i] = null; return; }
      const ux = -dz / d * w / 2, uz = dx / d * w / 2, R = [x + ux, y, z + uz, x - ux, y, z - uz], S = l.L || [l.x + ux, l.y, l.z + uz, l.x - ux, l.y, l.z - uz], q = clamp(a, 0, 1) * .62, k = n % LINES; P.set([...S, ...R], k * 12); A.set([time.value, l.L ? l.a : 0, time.value, l.L ? l.a : 0, time.value, q, time.value, q], k * 8); n++; newest = time.value; pa.addUpdateRange(k * 12, 12); aa.addUpdateRange(k * 8, 8); pa.needsUpdate = aa.needsUpdate = true; lane[i] = { x, y, z, L: R, a: q };
    },
    lift(i) { lane[i] = null; },
    smoke(x, y, z, s, c, e, q) { for (let m = often(q * 26); m > 0; m--) bit(0, x + r(.12), y, z + r(.12), (s.f * c - s.side * e) * .22 + r(.4), .5 + Math.random() * .5, (s.f * e + s.side * c) * .22 + r(.4), 1.1 + Math.random() * .7, .35, 1.5, .2); },
    dust(x, y, z, q, k) { for (let m = often(q * 22 * k); m > 0; m--) bit(1, x + r(.2), y, z + r(.2), r(.5), .35 + Math.random() * .5, r(.5), 1.2 + Math.random() * .8, .4 * k, 1.5 * k, .26); },
    /** A blow: hard 0 to 1 */
    crash(x, y, z, hard, vx = 0, vz = 0) { for (let m = 0; m < 4 + hard * 22; m++) bit(2, x, y, z, vx * .3 + r(3.2), 1 + Math.random() * 3 * (.4 + hard), vz * .3 + r(3.2), .25 + Math.random() * .4, .035 + Math.random() * .03, 0, 1); for (let m = 0; m < 2 + hard * 6; m++) bit(1, x + r(.3), y, z + r(.3), r(.9), .4 + Math.random() * .6, r(.9), .8 + Math.random() * .6, .4, 1.4, .22); },
    step(dt) {
      time.value += dt; lines.visible = time.value - newest < LAST; if (!alive) { bits.visible = false; return; } alive = 0; light.value = sunset() ? .42 : 1.1; scale.value = innerHeight * Math.min(devicePixelRatio, 1.5) / (2 * Math.tan(camera.fov * Math.PI / 360));
      B.forEach((b, i) => { if (b.t >= b.long) { bd[i * 3 + 1] = bd[i * 3] = 0; return; } alive++; b.t += dt; const k = Math.min(1, b.t / b.long); if (b.kind === 2) { b.vy -= 9.8 * dt; const f = level(b.x, b.z); if (b.y < f + .02 && b.vy < 0) { b.vy *= -.35; b.vx *= .6; b.vz *= .6; } } else { const f = Math.exp(-dt * 1.7); b.vx *= f; b.vz *= f; b.vy *= f; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; bp.set([b.x, b.y, b.z], i * 3); bd.set([(b.size + b.grow * Math.sqrt(k)) , b.a * (b.kind === 2 ? 1 - k * k : (1 - k) * Math.min(1, k * 9)), b.kind], i * 3); });
      b1.needsUpdate = b2.needsUpdate = true; bits.visible = alive > 0;
    },
    counts: () => ({ lines: Math.min(n, LINES), bits: alive }),
  };
}
