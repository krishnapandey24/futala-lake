// The rules of a race. No tracks and no checkpoints: everybody starts at the same place and has to find the way to the finish, with whatever moves; whoever arrives first wins.
// Knows nothing of networks or pictures. The server runs one for everybody (server/src/room.js); without a server the game runs one for the single player (race.js).
export const START = [29, -36, -.12]; // x, z, yaw: the promenade at Futala Lake
/** Where a race can end: name, where that is for those who do not know it, middle x and z, radius in metres */
export const FINISHES = [
  { name: 'TV Tower Square', about: 'Seminary Hills, about 3 km by road', x: 912, z: -1727, r: 22 },
  { name: 'Telankhedi Hanuman Temple', about: 'Futala Road, about 1 km by road', x: 444, z: -749, r: 18 },
  { name: 'Western Coalfields headquarters', about: 'Far end of Futala Road, about 2 km by road', x: 1474, z: -1201, r: 20 },
  { name: 'Friends Colony Square', about: 'Katol Road, about 4.2 km by road', x: 33, z: -3019, r: 20 },
  { name: 'Gittikhadan Chowk', about: 'Katol Road, about 4.1 km by road', x: 1216, z: -2550, r: 20 },
];
export const READY = 6e3;        // ms between being put at the start and "Go"
export const AFTER = 3 * 60e3;   // ms the others still have once the first has arrived
export const LONGEST = 30 * 60e3; // ms after which a race ends in any case
const NEAR = 40, FAST = 80, SLACK = 25; // metres from the start that still count as the start; m/s, faster than anything moves; metres on top
/** 83450 → "1:23.4" */
export const clock = (ms, digits = 1) => { const u = 10 ** digits, n = Math.floor(Math.max(0, ms) / 1000 * u), s = n / u; return `${Math.floor(s / 60)}:${(s % 60).toFixed(digits).padStart(digits ? 3 + digits : 2, '0')}`; };
export const place = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

/** told(): something changed, view() is new; ready(names): these are about to be put at the start; put(name, [x, y, z] or null): back to there, or to the start */
export function makeRace({ now = Date.now, told = () => { }, ready = () => { }, put = () => { } } = {}) {
  let phase = 'none', by = null, to = 0, at = 0, end = 0, first = 0, all = new Map(); // all: name → { s: 'in', 'done' or 'out', ms, p, t, asked }
  const racing = () => [...all.values()].filter(r => r.s === 'in').length, clear = () => { phase = 'none'; by = null; all = new Map(); };
  const settle = () => { if (phase === 'run' && !racing()) phase = 'over'; };
  const api = {
    /** Is this one racing now? Then: no map, no flying, no helicopter */
    on: id => phase === 'run' && all.get(id)?.s === 'in', phase: () => phase,
    /** What everybody is told. ms: the race's clock, below 0 before "Go"; left: ms until it ends */
    view: () => ({ phase, by, to, ms: phase === 'run' ? now() - at : 0, left: phase === 'run' ? end - now() : 0, l: [...all].map(([id, r]) => [id, r.s, r.ms]).sort((a, b) => (a[2] ?? 1e12) - (b[2] ?? 1e12)) }),
    /** Where a racer was last, for one who comes back with an empty window */
    where: id => api.on(id) ? all.get(id).p : null,
    open(id, n) { if (phase === 'run' || !Number.isInteger(n) || !FINISHES[n]) return; if (phase === 'open') { if (id !== by || n === to) return; to = n; told(); return; } clear(); phase = 'open'; by = id; to = n; all.set(id, { s: 'in', ms: null }); told(); },
    join(id) { if (phase !== 'open' || all.has(id)) return; all.set(id, { s: 'in', ms: null }); told(); },
    start(id) { if (phase !== 'open' || id !== by) return; phase = 'run'; at = now() + READY; end = at + LONGEST; first = 0; for (const r of all.values()) Object.assign(r, { p: null, t: 0, asked: now() }); ready([...all.keys()]); told(); },
    /** Not taking part after all, giving up, or gone from the game */
    out(id) {
      const r = all.get(id); if (!r) return; if (phase === 'open') { all.delete(id); if (!all.size) clear(); else if (by === id) by = all.keys().next().value; told(); return; }
      if (phase === 'run' && r.s === 'in') { r.s = 'out'; settle(); told(); }
    },
    /** Where a racer is now. Returns false when that cannot be: then it does not count */
    at(id, p) {
      if (!api.on(id)) return true; const r = all.get(id), t = now(), far = (x, z) => Math.hypot(p[0] - x, p[2] - z);
      const no = () => { if (t - r.asked > 1500) { r.asked = t; put(id, r.p); } return false; }; // what was sent before one heard of the start arrives a little later: no reason to ask at once
      if (!r.p ? far(START[0], START[1]) > NEAR : t < at ? far(START[0], START[1]) > NEAR : far(r.p[0], r.p[2]) > SLACK + FAST * (t - r.t) / 1000) return no();
      r.p = p; r.t = t; const f = FINISHES[to]; if (t < at || far(f.x, f.z) > f.r) return true;
      r.s = 'done'; r.ms = t - at; if (!first) { first = t; end = Math.min(end, t + AFTER); } settle(); told(); return true;
    },
    tick() { if (phase === 'run' && now() >= end) { for (const r of all.values()) if (r.s === 'in') r.s = 'out'; settle(); told(); } },
    clear,
  };
  return api;
}
