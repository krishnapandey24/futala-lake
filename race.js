// The race as the player sees it: the panel (R), the countdown, the clock, the ring at the finish and the results. The rules are in rules.js; with a server they run there, for a single player here.
import * as THREE from 'three';
import { FINISHES, clock, makeRace, place } from './rules.js?876d625d';
const NONE = { phase: 'none', by: null, to: 0, ms: 0, left: 0, l: [] }, BEST = 'best';
const best = () => { try { return JSON.parse(localStorage.getItem(BEST)) || {}; } catch { return {}; } };

/** g: scene, level, team(), say, put([x, y, z] or null, n: which of the places at the start), home(): every parked vehicle back where it belongs, tip(): the line in the corner is out of date, begin(): the mouse to the game again, pause(), beep(pitch, s), watch(): see watch.js */
export function makeRaces(g) {
  let v = NONE, got = 0, t = performance.now(), open = false, to = 0, count = '', shown = null, until = 0, ring = null, gave = false; // v: the last word about the race; t: the time of the picture
  const team = () => g.team(), live = () => !!team()?.net()?.live(), self = () => team()?.self() || 'you', mine = () => v.l.find(q => q[0] === self()), lost = () => team()?.state() === 'lost';
  const local = makeRace({ now: () => t, told: () => hear(local.view()), ready: () => g.home(), put: (id, p) => g.put(p, 0) }), alone = () => local.phase() !== 'none' && !live();
  const ms = () => v.phase !== 'run' ? 0 : alone() ? local.view().ms : v.ms + performance.now() - got, left = () => v.left - (ms() - v.ms), racing = () => v.phase === 'run' && mine()?.[1] === 'in', name = q => q === self() ? 'You' : q, rank = q => v.l.filter(o => o[1] === 'done').findIndex(o => o[0] === q) + 1;
  function act(what, n) { if (live()) team().net().say({ t: 'race', do: what, to: n }); else if (lost()) g.say('No connection to the others at the moment'); else local[what]('you', n); }

  /** Whom one may watch now: those on the way, once one is not (or no longer) racing oneself */
  const watchable = () => v.phase === 'run' && live() && !racing() ? v.l.filter(q => q[1] === 'in' && q[0] !== self()).map(q => q[0]) : [];
  // ---- what is on the screen
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
  const css = make('style', `
#racebar,#racebig,#racecard{position:fixed;left:50%;transform:translateX(-50%);pointer-events:none;text-align:center;color:#fff}#racebar[hidden],#racebig[hidden],#racecard[hidden],#race[hidden]{display:none}#start:not([hidden])~#racebar,#start:not([hidden])~#racebig,#start:not([hidden])~#racecard{display:none}
#racebar{top:12px;max-width:44vw;padding:8px 18px;border-radius:10px;background:rgba(18,24,26,.72);line-height:1.35}#racebar b{display:block;font-size:25px;font-weight:650;font-variant-numeric:tabular-nums}#racebar b:empty,#racebar small:empty{display:none}#racebar span{font-weight:600}#racebar small{display:block;font-size:13px;opacity:.88}
#racebig{top:26vh;font-size:min(17vh,150px);line-height:1;font-weight:700;text-shadow:0 3px 18px #000a}#racebig.words{font-size:min(8vh,64px)}
#racecard{top:112px;min-width:280px;padding:16px 22px;border-radius:12px;background:rgba(18,24,26,.86);text-align:left}
#race{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;width:min(440px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow:auto;box-sizing:border-box;padding:22px;border-radius:12px;background:#fffffff7;color:#26302e;box-shadow:0 6px 40px #0006;font-size:14px;line-height:1.45}
#race h2,#racecard h2{margin:0 0 6px;font-size:22px;line-height:1.2;font-weight:650}#racecard h2{font-size:30px}#racecard p{margin:0 0 8px;opacity:.88}#race p{margin:0 0 14px;color:#55605c}#race h3{margin:0 0 6px;font-size:14px;font-weight:650}
#race button{font:inherit;color:inherit;border:0;border-radius:8px;cursor:pointer}#race button:focus-visible{outline:2px solid #a8552a;outline-offset:2px}
#race .to{display:grid;gap:5px;margin:0 0 16px}#race .to button{display:grid;grid-template-columns:1fr auto;gap:0 12px;padding:8px 12px;text-align:left;background:#f1ece1}#race .to button:hover{background:#eadfce}#race .to b{font-weight:600}#race .to small{grid-column:1;color:#55605c}#race .to i{grid-column:2;grid-row:1/3;align-self:center;font-style:normal;font-size:13px;font-variant-numeric:tabular-nums}
#race .to button[aria-pressed=true]{background:#a8552a;color:#fff}#race .to button[aria-pressed=true] small{color:#fff}
.racers{list-style:none;margin:0 0 16px;padding:0}#racecard .racers{margin:0}.racers li{display:grid;grid-template-columns:2.6em 1fr auto;gap:8px;padding:4px 0;font-variant-numeric:tabular-nums}.racers li.me{font-weight:650}.racers button{grid-column:4;margin:-3px 0;padding:3px 12px;background:#a8552a!important;color:#fff!important;font-weight:600!important}.racers button[aria-pressed=true]{background:#55605c!important}.watching #use{display:none}
#race .do{display:flex;gap:8px;flex-wrap:wrap}#race .do button{padding:10px 18px;font-weight:600;background:#f1ece1}#race .do button:hover{background:#eadfce}#race .do button.main{background:#a8552a;color:#fff}#race .do button.main:hover{background:#934822}`);
  const bar = make('div'), big = make('div'), card = make('div'), box = make('div'), [word, time, more] = [make('span'), make('b'), make('small')]; bar.id = 'racebar'; big.id = 'racebig'; card.id = 'racecard'; box.id = 'race'; bar.append(word, time, more); big.setAttribute('role', 'status'); card.setAttribute('role', 'status'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Race'); for (const e of [bar, big, card, box]) e.hidden = true; document.head.append(css); document.body.append(bar, big, card, box);
  function people(choose) { const can = choose ? watchable() : [], l = make('ul', undefined, 'racers'); for (const [q, s, m] of v.l) { const e = make('li', undefined, q === self() ? 'me' : ''), n = rank(q); e.append(make('span', n ? place(n) : ''), make('span', name(q)), make('span', s === 'done' ? clock(m, 2) : s === 'out' ? 'did not arrive' : v.phase === 'run' ? 'on the way' : '')); if (can.includes(q)) { const b = make('button', g.watch().who() === q ? 'Watching' : 'Watch'); b.setAttribute('aria-pressed', g.watch().who() === q); b.setAttribute('aria-label', `Watch ${q}`); b.onclick = () => { hide(); g.watch().start(q); }; e.append(b); } l.append(e); } return l; }
  function panel() {
    if (!open) return; const F = FINISHES[v.to], buttons = make('div', undefined, 'do'), button = (text, f, main) => { const b = make('button', text, main ? 'main' : ''); b.onclick = f; buttons.append(b); return b; }, l = [], me = mine(), others = team()?.folk.size || 0; let first = null;
    if (v.phase === 'open') { l.push(make('h2', `Race to ${F.name}`), make('p', F.about), people()); if (!me) first = button('Join', () => act('join'), true); else if (v.by === self()) first = button(v.l.length > 1 ? `Start with ${v.l.length} players` : 'Start alone', () => act('start'), true); if (me) button(v.l.length === 1 ? 'Cancel' : 'Leave', () => act('out')); if (me && v.by !== self()) l.push(make('p', `${v.by} starts the race.`)); }
    else if (v.phase === 'run') { l.push(make('h2', `Race to ${F.name}`), people(true)); if (me?.[1] === 'in') { first = button('Go on', () => hide(), true); button('Give up', () => { gave = true; act('out'); hide(); }); } else { l.push(make('p', 'A new race can start when this one is over.')); if (g.watch().on()) button('Stop watching', () => { hide(); g.watch().stop(); }); } }
    else {
      if (v.phase === 'over') l.push(make('h3', `Last race: ${F.name}`), people()); l.push(make('h2', 'New race'), make('p', 'Everybody starts on foot at Futala Lake and finds their own way. Run, or take any vehicle you find. No map and no flying. Whoever arrives first wins.')); const list = make('div', undefined, 'to'), b = best();
      FINISHES.forEach((f, i) => { const e = make('button'), s = b[f.name]; e.setAttribute('aria-pressed', i === to); e.append(make('b', f.name), make('small', f.about)); if (s) e.append(make('i', `Your best ${clock(s)}`)); e.onclick = () => { to = i; [...list.children].forEach((c, k) => c.setAttribute('aria-pressed', k === i)); }; list.append(e); }); l.push(list);
      first = others && live() ? button('Invite the others', () => act('open', to), true) : button('Start', () => { act('open', to); act('start'); }, true);
    }
    if (!racing()) button('Close', () => hide()); box.replaceChildren(...l, buttons); (first || buttons.lastChild).focus({ preventScroll: true });
  }
  function show() { open = true; box.hidden = false; g.pause(); panel(); }
  function hide() { if (!open) return; open = false; box.hidden = true; g.begin(); }
  function flash(text, secs, words) { big.textContent = text; big.className = words ? 'words' : ''; big.hidden = false; until = performance.now() + secs * 1000; }
  function results(head) { card.replaceChildren(make('h2', head), make('p', `${v.phase === 'over' ? 'Race to' : 'So far, race to'} ${FINISHES[v.to].name}`), people()); card.hidden = false; card.until = performance.now() + 14e3; }

  // ---- the finish: a low chequered ring that follows the ground
  function mark(on) {
    if (ring) { g.scene.remove(ring); ring.geometry.dispose(); ring.material.map.dispose(); ring.material.dispose(); ring = null; } if (!on) return; const { x, z, r } = FINISHES[v.to], N = 72, P = [], U = [], I = [], c = document.createElement('canvas'); c.width = c.height = 2; const p = c.getContext('2d'); p.fillStyle = '#fff'; p.fillRect(0, 0, 2, 2); p.fillStyle = '#16191a'; p.fillRect(0, 0, 1, 1); p.fillRect(1, 1, 1, 1);
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = g.level(px, pz); P.push(px, y, pz, px, y + 1.3, pz); U.push(i, 0, i, 1); if (i < N) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); }
    const G = new THREE.BufferGeometry(), m = new THREE.CanvasTexture(c); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.magFilter = m.minFilter = THREE.NearestFilter; m.generateMipmaps = false; m.colorSpace = THREE.SRGBColorSpace;
    ring = new THREE.Mesh(G, new THREE.MeshLambertMaterial({ map: m, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .5, side: THREE.DoubleSide, transparent: true, opacity: .85, depthWrite: false })); g.scene.add(ring); // look.js has changed the shaders: only materials with light work
  }

  // ---- what happens
  function hear(m) {
    const old = v, was = old.l.find(q => q[0] === self()); v = m; got = performance.now(); const me = mine(), F = FINISHES[v.to], fresh = v.phase === 'run' && old.phase !== 'run'; let head = '';
    if (fresh) { gave = false; mark(true); card.hidden = true; count = ''; if (me?.[1] === 'in') { g.put(null, v.l.findIndex(q => q[0] === self())); if (open) hide(); else g.begin(); } }
    if (v.phase === 'open' && old.phase !== 'open' && !me) g.say(`${v.by} is getting a race to ${F.name} ready. Press R to join`);
    if (old.phase === 'run') for (const [q, s, m] of v.l) { if (s === old.l.find(o => o[0] === q)?.[1]) continue;
      if (q !== self()) g.say(s === 'done' ? `${q} arrived ${place(rank(q))}, ${clock(m)}` : `${q} is out of the race`);
      else if (s === 'done') { const b = best(), r = b[F.name]; head = v.l.length > 1 ? `You arrived ${place(rank(q))}` : 'You arrived'; g.beep(1320, .5); if (!r || m < r) { try { localStorage.setItem(BEST, JSON.stringify({ ...b, [F.name]: Math.round(m) })); } catch { } if (r) g.say(`Your best time to ${F.name}, ${clock(r - m)} faster than before`); } }
      else { head = gave ? 'You gave up' : 'Time is up'; gave = false; } }
    if (head || v.phase === 'over' && old.phase === 'run' && was) results(head || 'The race is over'); if (v.phase !== 'run') mark(false); shown = null; g.tip(); panel();
  }
  function lines() { // the bar at the top: what, the clock, the rest
    const F = FINISHES[v.to].name, me = mine(), done = v.l.filter(q => q[1] === 'done'), on = v.l.filter(q => q[1] === 'in' && q[0] !== self()).map(q => q[0]), rest = clock(left(), 0);
    if (v.phase === 'open') return me ? [`Race to ${F}`, '', v.by === self() ? `${v.l.length > 1 ? `${v.l.map(q => name(q[0])).join(', ')}. ` : 'Waiting for the others. '}R to start` : `Waiting for ${v.by} to start`] : [`${v.by}: race to ${F}`, '', 'R to join']; if (v.phase !== 'run') return null;
    if (me?.[1] === 'in') return [`To ${F}`, clock(ms()), done.length ? `${done[0][0]} has arrived. ${rest} left` : left() < 5 * 60e3 ? `${rest} left` : '']; if (!on.length) return null;
    const seen = g.watch().who(); if (seen) return [`Watching ${seen}`, '', `${on.includes(seen) ? '' : `${v.l.find(q => q[0] === seen)?.[1] === 'done' ? `Arrived ${place(rank(seen))}` : 'Out of the race'}. `}${done.length ? `${rest} left. ` : ''}${on.length > 1 ? 'A and D for the others, ' : ''}Q to stop`];
    return [me?.[1] === 'done' ? `You arrived ${place(rank(self()))}, ${clock(me[2])}` : `Race to ${F}`, '', `Still racing: ${on.join(', ')}. ${done.length ? `${rest} left. ` : ''}Q to watch`];
  }
  return {
    hear, show, hide, racing, watchable, quiet: () => { card.hidden = true; }, isOpen: () => open, view: () => v, ms,
    /** Before "Go" nobody moves */
    held: () => racing() && ms() < 0,
    /** The server's welcome. first: this window has just been opened, so a race one was in goes on where one was */
    welcome(m, first) { if (local.phase() !== 'none') local.clear(); if (!m) return; const { at, ...r } = m; v = NONE; if (r.phase === 'run') { v = { ...r, phase: 'run' }; got = performance.now(); mark(true); const i = r.l.findIndex(q => q[0] === self()); if (first && i >= 0 && r.l[i][1] === 'in') { g.put(at, i); if (at) g.say('The race goes on'); } } hear(r); },
    /** No longer with the others: their race is not mine any more */
    alone() { if (local.phase() === 'none') hear(NONE); },
    /** Once per picture */
    step(now) {
      t = Math.max(t, now); if (alone()) { local.tick(); if (racing()) local.at('you', g.here()); } const p = performance.now();
      if (racing()) { const n = -ms(), w = n > 3000 ? 'Get ready' : n > 0 ? String(Math.ceil(n / 1000)) : n > -1000 ? 'Go!' : ''; if (w !== count) { count = w; if (w) flash(w, w === 'Go!' ? 1 : 9, w === 'Get ready'); else big.hidden = true; if (w && w !== 'Get ready') g.beep(w === 'Go!' ? 1175 : 587, w === 'Go!' ? .6 : .18); } }
      if (!big.hidden && p > until) big.hidden = true; if (!card.hidden && p > card.until) card.hidden = true;
      const l = lines(), s = l ? l.join('|') : ''; if (s !== shown) { shown = s; bar.hidden = !l; if (l) [word.textContent, time.textContent, more.textContent] = l; }
    },
  };
}
