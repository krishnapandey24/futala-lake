// The map: every road, house and tree of the game drawn from above. Click a place to go there.
const NAMES = [ // the numbered places, in the order of PLACES in game.js: name, key
  ['Futala Lake promenade', '1'], ['Lakeside road', '2'], ['Houses behind the lake', '3'], ['Lake wall', '4'], ['Lake plaza', '5'],
  ['Seminary Hills Road, lake end', '6'], ['Seminary Hills Road, sharp bend', '7'], ['Veterinary College gate', '8'], ['Bal Udyan', '9'], ['Surendragarh, south entrance', '0'], ['Gittikhadan Road', 'G'], ['Katol Road, Gittikhadan Chowk', ''], ['Katol Naka toll', ''], ['Friends Colony Square', ''], ['Air Force helicopter (Mi-8)', ''], ['Surendragarh main street', ''], ['Surendragarh main road', ''], ['Surendragarh north-west lane', ''], ['MG Nagar road', ''], ['Seminary Hills Road, Veterinary Square', ''], ['Seminary Hills Road, L.A.D. Square', ''], ['Seminary Hills Road, lakeside stalls', ''], ['Telankhedi Hanuman Temple', ''], ['Futala Road, university gate', ''], ['Food stalls by Gajanan Maharaj temple', ''], ['Western Coalfields headquarters', ''], ['Ghat Road, Gurunanak market', ''], ['TV Tower Square', ''], ['Katol Road, Upasani temple', ''], ['Katol Road, Gittikhadan market', '']];
/** signals: { list(): [[x, z], …], change(x, z, near): [new list or null, what to tell], set(list), streets(): [{x: [], z: []}, …] with traffic } */
export function makeMap({ signals = null, people = () => [], meta, edge, places, here, jump, closed }) {
  const box = document.createElement('div'); box.id = 'map'; box.hidden = true;
  box.innerHTML = `<canvas tabindex="0" aria-label="Map. Click a place to go there."></canvas><div id="mapside"><h2>Map</h2><p id="maphelp">Click anywhere to go there. Drag to move, scroll to zoom.</p><div id="mapfolk"></div><div id="mapsignals" hidden><button aria-pressed="false">Change signals</button><p hidden>Click an orange street to add a traffic signal. Click a signal to remove it. Every change is saved.</p></div><div id="maplist"></div><p id="mapkey"><i style="background:#c9825a"></i>House fronts from Street View<br><i style="background:#cfc9bd"></i>Other mapped buildings<br><i style="background:#fff"></i>Streets you can walk<br><i style="background:#dcd7cb"></i>Other roads (fly there)<br><i style="background:#26302e"></i>Traffic signal</p></div>
  <div id="mapzoom"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="Show where I am">◎</button></div><button id="mapx" aria-label="Close the map">✕</button><div id="maptip" role="status"></div>`;
  const css = document.createElement('style'); css.textContent = `
#map{position:fixed;inset:0;background:#e9e5da;color:#26302e;z-index:5}#map[hidden]{display:none}#map canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none}
#map button{font:inherit;color:inherit;border:0;background:#fff;cursor:pointer}#map button:hover{background:#f1e6da}#map button:focus-visible{outline:2px solid #a8552a;outline-offset:1px}
#mapside{position:absolute;left:14px;top:14px;width:248px;max-height:calc(100% - 28px);overflow:auto;box-sizing:border-box;padding:14px;background:#fffffff2;border-radius:10px;box-shadow:0 2px 14px #0003;font-size:13px;line-height:1.45}
#mapside h2{margin:0;font-size:19px;font-weight:650}#mapside p{margin:4px 0 10px;color:#55605c}#mapfolk:not(:empty){margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #e2ded3}#mapfolk i{display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%}#mapfolk button,#maplist button{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:6px 8px;border-radius:6px;background:none}#maplist b{font-weight:600;color:#8a8f88}
#mapsignals:not([hidden]){margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #e2ded3}#mapsignals button{width:100%;padding:8px;border-radius:7px;background:#f1ece1;font-weight:600}#mapsignals button[aria-pressed=true]{background:#a8552a;color:#fff}#mapsignals p{margin:7px 0 0}
#mapkey{margin:10px 0 0!important;padding-top:10px;border-top:1px solid #e2ded3}#mapkey i{display:inline-block;width:11px;height:11px;margin-right:7px;border:1px solid #0003;border-radius:2px;vertical-align:-1px}
#mapzoom{position:absolute;right:14px;bottom:22px;display:grid;gap:6px}#mapzoom button,#mapx{width:38px;height:38px;border-radius:9px;font-size:19px!important;box-shadow:0 1px 6px #0004}#mapx{position:absolute;right:14px;top:14px}
#maptip{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:5px 12px;border-radius:7px;background:#26302ee6;color:#fff;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none}#maptip:empty{display:none}
@media(max-width:700px){#mapside{width:auto;right:62px;max-height:40%}#mapkey{display:none}}`;
  document.head.append(css); document.body.append(box);
  const c = box.querySelector('canvas'), x = c.getContext('2d'), tip = box.querySelector('#maptip'), dpr = Math.min(devicePixelRatio, 2);
  let s = .5, cx = 0, cz = 0, W = 1, Hh = 1, open = false, due = false, editing = false; // pixels per metre, middle of the view
  const poly = rings => { const p = new Path2D(); for (const r of rings) { r.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath(); } return p; };
  const TILE = 220, bins = new Map(); // houses and trees in squares, so only what is in view is drawn
  const bin = (a, b) => { const k = Math.floor(a / TILE) + ',' + Math.floor(b / TILE); return bins.get(k) || bins.set(k, { x: Math.floor(a / TILE) * TILE, z: Math.floor(b / TILE) * TILE, seen: [], plain: [], trees: [] }).get(k); };
  let ready = false;
  function prepare() {
    ready = true; const n = meta.seen ? meta.seen.length : 0;
    meta.solids.slice(0, n || undefined).forEach((r, i) => bin(...r[0])[n && meta.seen[i] ? 'seen' : 'plain'].push(r)); (meta.far || []).forEach(r => bin(...r[0]).plain.push(r));
    meta.trees.forEach(t => bin(t[0], t[1]).trees.push(t));
    for (const b of bins.values()) { b.seenP = poly(b.seen); b.plainP = poly(b.plain); b.treeP = new Path2D(); for (const t of b.trees) { const r = 2.6 * t[3]; b.treeP.moveTo(t[0] + r, t[1]); b.treeP.arc(t[0], t[1], r, 0, 6.29); } }
    prepare.roads = meta.roads.map(poly); prepare.paths = meta.paths.map(poly); prepare.water = poly([meta.shore]); prepare.prom = poly([...meta.prom, ...meta.plaza]);
    prepare.walk = new Path2D(); for (const w of meta.walk) w.forEach(([a, b], i) => i ? prepare.walk.lineTo(a, b) : prepare.walk.moveTo(a, b));
  }
  const X = a => (a - cx) * s + W / 2, Z = b => (b - cz) * s + Hh / 2;
  function draw() {
    due = false; if (!open) return; const w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } W = w; Hh = h;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#e9e5da'; x.fillRect(0, 0, W, Hh);
    x.setTransform(dpr * s, 0, 0, dpr * s, dpr * X(0), dpr * Z(0)); x.lineJoin = x.lineCap = 'round';
    const x0 = cx - W / 2 / s - 40, x1 = cx + W / 2 / s + 40, z0 = cz - Hh / 2 / s - 40, z1 = cz + Hh / 2 / s + 40, vis = [...bins.values()].filter(b => b.x < x1 && b.x + TILE > x0 && b.z < z1 && b.z + TILE > z0);
    x.fillStyle = '#9cc4d4'; x.fill(prepare.water); x.fillStyle = '#ddd5c2'; for (const p of prepare.paths) x.fill(p, 'evenodd'); x.fill(prepare.prom);
    x.fillStyle = '#dcd7cb'; x.strokeStyle = '#c3bcac'; x.lineWidth = 1 / s; for (const p of prepare.roads) { x.fill(p, 'evenodd'); if (s > .3) x.stroke(p); }
    x.save(); x.beginPath(); x.rect(-edge, -edge, edge * 2, edge * 2); x.clip(); x.fillStyle = '#fff'; for (const p of prepare.roads) x.fill(p, 'evenodd'); x.restore(); // the first square can be walked everywhere
    x.strokeStyle = '#fff'; x.lineWidth = Math.max(3.2, 2.2 / s); x.stroke(prepare.walk);
    if (editing) { x.strokeStyle = '#f0a05a'; x.lineWidth = Math.max(5, 4 / s); x.beginPath(); for (const r of signals.streets()) r.x.forEach((a, i) => i ? x.lineTo(a, r.z[i]) : x.moveTo(a, r.z[i])); x.stroke(); } // where there is traffic
    x.fillStyle = s < .25 ? '#a9c08c66' : '#8fae6e80'; for (const b of vis) x.fill(b.treeP);
    x.lineWidth = .8 / s; x.strokeStyle = '#a49c8b'; x.fillStyle = '#cfc9bd'; for (const b of vis) { x.fill(b.plainP); if (s > .7) x.stroke(b.plainP); }
    x.strokeStyle = '#8f5637'; x.fillStyle = '#c9825a'; for (const b of vis) { x.fill(b.seenP); if (s > .7) x.stroke(b.seenP); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.font = '600 12px -apple-system,system-ui,sans-serif'; x.textBaseline = 'middle';
    const boxes = []; places.forEach((p, i) => { if (i > 0 && i < 5 && s < 1) return; const a = X(p[0]), b = Z(p[1]); x.beginPath(); x.arc(a, b, 5, 0, 6.29); x.fillStyle = '#26302e'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke();
      const t = NAMES[i][0], tw = x.measureText(t).width, q = [a + 9, b - 8, a + 9 + tw, b + 8]; if (boxes.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1])) return; boxes.push(q); x.lineWidth = 4; x.strokeStyle = '#fffd'; x.strokeText(t, a + 9, b); x.fillText(t, a + 9, b); });
    for (const [q, r] of signals?.list() || []) { const a = X(q), b = Z(r), k = editing ? 1.35 : Math.max(.62, Math.min(1, s * 1.6)); if (a < -20 || a > W + 20 || b < -20 || b > Hh + 20) continue; x.beginPath(); x.roundRect(a - 5.5 * k, b - 12 * k, 11 * k, 24 * k, 3.5 * k); x.fillStyle = '#26302e'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#fff'; x.stroke(); ['#ff4d3a', '#ffb224', '#35d07f'].forEach((c, i) => { x.beginPath(); x.arc(a, b + (i - 1) * 7 * k, 2.6 * k, 0, 6.29); x.fillStyle = c; x.fill(); }); }
    for (const p of people()) { const a = X(p.x), b = Z(p.z); x.beginPath(); x.arc(a, b, 8, 0, 6.29); x.fillStyle = p.col; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#fffd'; x.strokeText(p.id, a + 13, b); x.fillStyle = '#26302e'; x.fillText(p.id, a + 13, b); }
    const m = here(); x.save(); x.translate(X(m.x), Z(m.z)); x.rotate(-m.yaw); x.beginPath(); x.moveTo(0, -13); x.lineTo(8.5, 9); x.lineTo(0, 4.5); x.lineTo(-8.5, 9); x.closePath(); x.fillStyle = '#1a66d6'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke(); x.fill(); x.restore();
    const step = [10, 20, 50, 100, 200, 500, 1000].find(v => v * s > 60) || 1000, r = W - 70; x.fillStyle = '#26302e'; x.fillRect(r - step * s, Hh - 26, step * s, 3); x.textAlign = 'right'; x.fillText(step + ' m', r, Hh - 38); x.textAlign = 'left';
  }
  const redraw = () => { if (!due) { due = true; requestAnimationFrame(draw); } };
  const at = e => [(e.clientX - W / 2) / s + cx, (e.clientY - Hh / 2) / s + cz];
  const zoom = (k, px = W / 2, py = Hh / 2) => { const a = (px - W / 2) / s + cx, b = (py - Hh / 2) / s + cz; s = Math.max(.08, Math.min(8, s * k)); cx = a - (px - W / 2) / s; cz = b - (py - Hh / 2) / s; redraw(); };
  let down = null, moved = false;
  c.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; moved = false; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (down) { const dx = e.clientX - down[0], dy = e.clientY - down[1]; if (moved || Math.hypot(dx, dy) > 4) { moved = true; cx -= dx / s; cz -= dy / s; down = [e.clientX, e.clientY]; c.style.cursor = 'grabbing'; redraw(); } return; }
    const [a, b] = at(e), [la, lo] = meta.origin; if (editing) { c.style.cursor = 'pointer'; return; } tip.textContent = `${(la - b / 110740).toFixed(5)}, ${(lo + a / 103800).toFixed(5)}`;
  });
  c.addEventListener('pointerup', e => { const click = down && !moved; down = null; c.style.cursor = ''; if (!click) return; if (editing) { change(e); return; } const far = jump(...at(e)); if (far === false) { tip.textContent = 'That is outside the built area.'; return; } hide(); closed(far); });
  c.addEventListener('pointercancel', () => { down = null; c.style.cursor = ''; });
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006), e.clientX, e.clientY); }, { passive: false });
  const list = box.querySelector('#maplist'); places.forEach((p, i) => { const b = document.createElement('button'); b.innerHTML = `<span></span><b></b>`; b.firstChild.textContent = NAMES[i][0]; b.lastChild.textContent = NAMES[i][1]; b.onclick = () => { jump(null, i); hide(); closed(0); }; list.append(b); });
  const centre = () => { const m = here(); cx = m.x; cz = m.z; }, [zi, zo, me] = box.querySelectorAll('#mapzoom button'); zi.onclick = () => zoom(1.5); zo.onclick = () => zoom(1 / 1.5); me.onclick = () => { centre(); redraw(); };
  box.querySelector('#mapx').onclick = () => { hide(); closed(0); }; addEventListener('resize', redraw);
  // ---- traffic signals: only where the files of the game lie (scripts/serve.py), nobody on the public page can change them
  const FILE = 'traffic/signals.json', panel = box.querySelector('#mapsignals'), [button, help] = panel.children; let busy = false; if (signals && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) fetch(FILE, { method: 'HEAD', cache: 'no-store' }).then(r => { panel.hidden = r.headers.get('x-can-change') !== 'yes'; }).catch(() => { });
  const edit = b => { editing = b; button.setAttribute('aria-pressed', b); button.textContent = b ? 'Done' : 'Change signals'; help.hidden = !b; box.querySelector('#maphelp').hidden = b; tip.textContent = ''; redraw(); }; button.onclick = () => edit(!editing);
  async function change(e) {
    if (busy) return; const [l, text] = signals.change(...at(e), 14 / s); if (!l) { tip.textContent = text; return; } busy = true;
    try { const r = await fetch(FILE, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(l) }); if (!r.ok) throw new Error(r.status); signals.set(l); tip.textContent = text; } catch { tip.textContent = 'Could not save it. Is the game still running on this Mac?'; } busy = false; redraw();
  }
  let folk = '', clock = 0; // the other players: always where they are now
  function others() { const l = people(), t = l.map(p => p.id + p.col).join(); if (t !== folk) { folk = t; box.querySelector('#mapfolk').replaceChildren(...l.map(p => { const b = document.createElement('button'), s = document.createElement('span'), i = document.createElement('i'); i.style.background = p.col; s.append(i, `Go to ${p.id}`); b.append(s); b.onclick = () => { const q = people().find(o => o.id === p.id); if (!q) return; const far = jump(q.x, q.z); if (far === false) { tip.textContent = 'That is outside the built area.'; return; } hide(); closed(0); }; return b; })); } if (l.length) redraw(); }
  function show() { others(); clearInterval(clock); clock = setInterval(others, 250); if (!ready) prepare(); open = true; box.hidden = false; tip.textContent = ''; centre(); redraw(); c.focus({ preventScroll: true }); }
  function hide() { if (editing) edit(false); clearInterval(clock); open = false; box.hidden = true; }
  return { show, hide, isOpen: () => open, view: (a, b, k) => { cx = a; cz = b; s = k; draw(); } };
}
