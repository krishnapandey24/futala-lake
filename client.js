// The line to the game server: says who and where we are, passes on what the others do, and comes back by itself after an interruption. Knows nothing about the game's graphics.
import { ALIVE, SEND, VERSION } from './protocol.js?876d625d';
/** url, token, world: which version of the town this is; read(): where I am now, or null; on(message); state(text): 'on', 'lost' or 'off' */
export function connect({ url, token, world, read, on, state }) {
  let ws = null, live = false, over = false, tries = 0, last = '', sent = 0, again = 0;
  const say = m => { if (live && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  function open() {
    const w = ws = new WebSocket(url.replace(/^http/, 'ws') + '/play'); w.onopen = () => w.send(JSON.stringify({ t: 'hello', ver: VERSION, token, world }));
    w.onmessage = e => { if (w !== ws) return; const m = JSON.parse(e.data); if (m.t === 'welcome') { live = true; tries = 0; last = ''; state('on'); } if (m.t === 'bye') { stop(); state('off', m.why); return; } on(m); if (m.t === 'welcome') beat(); };
    w.onclose = () => { if (w !== ws || over) return; if (live) state('lost'); live = false; again = setTimeout(open, Math.min(5000, 400 * 2 ** tries++) * (.7 + .6 * Math.random())); };
  }
  function beat() { if (!live) return; const s = read(); if (!s) return; const { k, ...rest } = s, t = JSON.stringify(rest), n = performance.now(); if (t === last && n - sent < ALIVE) return; last = t; sent = n; say({ t: 's', ...s }); }
  const timer = setInterval(beat, SEND); // not once per picture: the browser stops drawing in a hidden window, the others still want to know
  function stop() { over = true; live = false; clearInterval(timer); clearTimeout(again); ws?.close(); }
  addEventListener('pagehide', () => { say({ t: 'quit' }); }); addEventListener('online', () => { if (!over && !live && ws.readyState > 1) { clearTimeout(again); tries = 0; open(); } });
  open(); return { say, beat, stop, live: () => live, cut: () => ws.close() };
}
