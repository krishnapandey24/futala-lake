// Smooth movement out of 15 updates a second. Others are shown a little in the past (130 ms, more when their updates arrive unevenly), sliding between two known places.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), BASE = 130, MOST = 280, AHEAD = 250;
/** turning: which numbers are directions and take the short way round */
export function makeTrack(turning = []) {
  let l = [], jump = null, off = null, uneven = 0, behind = null, then = 0; const turns = new Set(turning);
  return {
    clear() { l = []; jump = null; }, last: () => l.at(-1)?.d, get delay() { return behind === null ? 0 : behind - off; },
    /** k: the sender's clock when it was there; j: a new number means it did not walk there but jumped */
    push(k, d, j = 0, now = performance.now()) {
      const o = now - k; if (off === null || o < off - 2000 || o > off + 5000) { off = o; behind = null; l = []; } uneven = Math.max(uneven * .97, o - off); off = o < off ? o : off + (o - off) * .01; // the quickest message tells how far the two clocks are apart
      if (j !== jump) { l = []; jump = j; } const e = l.at(-1); if (e && k <= e.k) return; if (e && k - e.k > 220) l.push({ k: k - 66, d: e.d }); l.push({ k, d }); while (l.length > 30) l.shift(); // after standing still: it began to move only just now
    },
    /** Where it is to be shown now */
    at(now = performance.now()) {
      if (!l.length) return null; const want = off + Math.min(MOST, Math.max(BASE, uneven + 75)), step = Math.min(100, now - then) * .08; then = now; behind = behind === null ? want : behind + Math.max(-step, Math.min(step, want - behind));
      const t = now - behind; while (l.length > 2 && l[1].k <= t) l.shift(); const a = l[0], b = l[1]; if (!b) return a.d; if (t <= a.k) return a.d;
      const f = Math.min((t - a.k) / (b.k - a.k), 1 + AHEAD / (b.k - a.k)); return a.d.map((v, i) => v + (turns.has(i) ? wrap(b.d[i] - v) : b.d[i] - v) * f);
    },
  };
}
