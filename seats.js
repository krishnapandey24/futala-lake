// Where everybody sits. How many seats a model has is in protocol.js, because the server must know it too.
import { SEATS } from './protocol.js?876d625d';
export const modelOf = o => o.real ? o.real.m.file : o.kind.replace(/[A-Z]$/, '');
export const seatsOf = o => SEATS[modelOf(o)] ?? 1;
// middle of the hips, measured on the models: x to the front, y up. rows: [x, y, how far to the side the outer two sit, how many]
const CARS = { swift: [[-.86, .59, .43, 3]], dzire: [[-.9, .62, .43, 3]], creta: [[-.9, .72, .45, 3]], nexon: [[-.9, .66, .44, 3]], ertiga: [[-.8, .74, .45, 3], [-1.62, .72, .3, 2]], wagonr: [[-.86, .71, .4, 3]], alto: [[-.78, .57, .38, 3]], punch: [[-.96, .66, .43, 3]], brezza: [[-.86, .70, .44, 3]], innova: [[-.84, .69, .45, 3], [-1.75, .73, .42, 2]], eeco: [[-.42, .85, .4, 3], [-1.25, .81, .4, 2]],
  citybus: [[2.83, 1.53, .95, 2], [2.08, 1.53, .95, 2], [2.83, 1.53, .5, 2], [1.36, 1.53, .95, 2], [2.08, 1.53, .5, 2]], car: [[-.9, .6, .43, 3]], van: [[-.5, .8, .42, 3], [-1.4, .8, .35, 2]], auto: [[-.66, .62, .36, 3]] };
// two-wheelers: height of the seat at .20, .45 and .72 m behind the middle
const BIKES = { splendor: [.78, .82, .86], activa: [.76, .81, .86], shine: [.80, .84, .88], pulsar: [.82, .86, .91], jupiter: [.81, .85, .88], bullet: [.84, .86, .88], fz: [.81, .86, .92], hunter: [.81, .84, .88], scooter: [.8, .84, .88] };
/** Seat i of vehicle o while its last taken seat is number n - 1: [x, y, z]. Three on a motorbike move up */
export function seatAt(o, i, n = 1) {
  const k = o.k, [x, y, z] = k.seat, m = modelOf(o);
  if (k.bike) { if (n < 2) return k.seat; const [p, gap] = n < 3 ? [x + .05, .3] : [Math.max(x + .1, -.19), .265], q = p - gap * i, t = BIKES[m] || BIKES.scooter, u = Math.max(0, Math.min(1.999, q > -.45 ? (-.2 - q) / .25 : 1 + (-.45 - q) / .27)), a = Math.floor(u); return i ? [q, t[a] + (t[a + 1] - t[a]) * (u - a) + .02, 0] : [p, y, 0]; }
  if (!i) return k.seat; let r = i; if (m === 'citybus') r--; /* beside the driver is the door */ else if (z) { if (r === 1) return [x, y, -z]; r -= 2; } else r--; // beside the driver, then the rows behind
  if (m === 'bus') return [1.2 - .8 * (r >> 2), y, [.62, -.62, .32, -.32][r & 3]]; if (/^(pickup|truck|bolero|ace|lorry|hauler)$/.test(m)) return [x, y, 0]; for (const [rx, ry, side, many] of CARS[m] || []) { if (r < many) return [rx, ry, many === 3 ? [-side, side, 0][r] : [-side, side][r]]; r -= many; } return [x - .8 - .5 * (r >> 2), y, [.3, -.3, .7, -.7][r & 3]];
}
const CLOSED = { nexon: [-.13, 1.265, .36], van: [.66, 1.4, .34], pickup: [.86, 1.38, .34], truck: [1.48, 1.74, .45], bus: [2.36, 1.8, .5], bolero: [.04, 1.45, .36], ace: [.98, 1.36, .32], lorry: [1.92, 2.40, .62], hauler: [2.865, 2.40, .62] }; // the driver's eyes in the cabins of firstperson.js
/** Eyes of one who rides along */
export function eyeAt(o, i, n) { const c = CLOSED[modelOf(o)]; if (!i || !o.k.open && !c) return o.k.eye; const [x, y, z] = seatAt(o, i, n); if (c) return i === 1 ? [c[0], c[1], -c[2]] : [x + (x === o.k.seat[0] ? c[0] - x : .08), c[1], z]; return o.k.bike ? [x + .02, y + 1.02, i % 2 ? .17 : -.17] : /* over the shoulder of the one in front */ [x + .05, y + .66, z]; }
