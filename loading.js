// The loading screen: what is happening now, how far it is, and what to do when it fails. The steps are listed in index.html.
import { ready } from './login.js?876d625d';
const $ = id => document.getElementById(id), steps = [...document.querySelectorAll('#steps li')], mb = b => (b / 1e6).toFixed(1);
const SHARE = [.60, .12, .13, .10, .05]; // how much of the bar each step gets: download, unpack, streets and houses, trees and shops, light
const part = SHARE.map(() => 0); let shown = 0, over = false;
const note = (i, t) => { const e = steps[i].lastElementChild; if (e.textContent !== t) e.textContent = t; };
function bar() { shown = Math.max(shown, part.reduce((a, p, i) => a + p * SHARE[i], 0)); $('fill').style.transform = `scaleX(${shown})`; const n = Math.min(99, Math.floor(shown * 100)); $('pct').textContent = n + '%'; $('bar').setAttribute('aria-valuenow', n); }

// step i is done for the fraction p; text says how much in words
export function step(i, p, text) {
  if (over) return; part[i] = Math.max(part[i], Math.min(1, p)); if (text !== undefined) note(i, text);
  steps.forEach((s, k) => { const c = part[k] >= 1 ? 'done' : part[k] > 0 || (k === i) ? 'now' : ''; if (s.className !== c) s.className = c; }); bar();
}

// bytes that have arrived, with the speed of the last seconds
const seen = []; let got = 0, all = 0, watch = 0;
function left() {
  const t = performance.now(); while (seen.length > 2 && t - seen[0][0] > 6000) seen.shift(); const [t0, b0] = seen[0] || [t, got], speed = (got - b0) / Math.max(t - t0, 1) * 1000;
  if (t - (seen.at(-1)?.[0] ?? t) > 5000) return ' · waiting for your internet connection'; if (t - t0 < 1500 || speed < 1) return '';
  const s = (all - got) / speed; return ` · ${s < 8 ? 'a few seconds left' : s < 90 ? `about ${Math.ceil(s / 5) * 5} seconds left` : `about ${Math.round(s / 60)} minutes left`}`;
}
const tell = () => { if (!over && got < all) step(0, got / all, `${mb(got)} of ${mb(all)} MB${left()}`); };
export function bytes(now, total) {
  got = now; all = total; const t = performance.now(); if (!seen.length || t - seen.at(-1)[0] > 150) seen.push([t, now]); watch ||= setInterval(tell, 500);
  if (now >= total) { clearInterval(watch); step(0, 1, `${mb(total)} MB`); } else if (seen.length < 3) tell();
}

// let the browser draw the page, but only when we have kept it busy for a while
let since = performance.now();
export async function breathe(busy = 50) {
  if (performance.now() - since < busy) return;
  await new Promise(r => { if (document.hidden) { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); } else { setTimeout(r, 120); requestAnimationFrame(() => setTimeout(r)); } });
  since = performance.now();
}
export function done() { if (over) return; over = true; clearInterval(watch); $('start').classList.add('ready'); $('msg').textContent = ready(); }
export function fail(text) { if (over) return; over = true; clearInterval(watch); $('start').classList.add('failed'); $('msg').textContent = text; }
