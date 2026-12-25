// The login on the start screen. The town loads behind it meanwhile. Nobody gets past it without a right name and password; only when the server cannot be reached there is a way to play alone.
import { SERVER } from './config.js?596f5c8f';
import { everything, grant, recall } from './rights.js?596f5c8f';
const $ = id => document.getElementById(id), box = $('start'), form = $('login'), said = $('loginsay'), go = $('enter'), alone = $('alone');
export const player = { name: null, token: null, open: !SERVER }; // open: the game may start
let tell = () => { }; export const entered = new Promise(r => { tell = r; });
const WHY = { wrong: 'That name or password is not right.', often: 'Too many tries. Wait a minute, then try again.' };
function pass() { player.open = true; box.classList.add('in'); form.reset(); if (box.classList.contains('ready')) $('msg').textContent = ready(); tell(player); }
/** What the start screen says once the town is loaded */
export const ready = () => !player.open ? 'Log in to start' : player.name ? `Welcome, ${player.name}. Click to start walking` : 'Click to start walking';
/** After the server no longer accepts the login */
export function again(why) { Object.assign(player, { name: null, token: null, open: false }); box.classList.remove('in'); box.hidden = false; said.textContent = why; $('msg').textContent = ready(); $('user').focus(); }

form.addEventListener('click', e => e.stopPropagation()); // a click on the start screen would start the game
form.addEventListener('submit', async e => {
  e.preventDefault(); if (go.disabled) return; go.disabled = true; said.textContent = 'Checking…'; alone.hidden = true; let r = null, m = {};
  try { r = await fetch(SERVER + '/login', { method: 'POST', body: JSON.stringify({ user: $('user').value, password: $('password').value }), signal: AbortSignal.timeout(8000) }); m = await r.json(); } catch { }
  go.disabled = false; if (r?.ok && m.token) { player.name = m.name; player.token = m.token; grant(m.can); said.textContent = ''; pass(); return; }
  if (r && r.status < 500) { said.textContent = WHY[m.why] || 'That did not work. Try again.'; $('password').select(); } else { said.textContent = 'The game server cannot be reached. Try again, or play alone.'; alone.hidden = false; }
});
alone.addEventListener('click', () => { recall(); pass(); }); if (player.open) { everything(); pass(); } else { grant([], false); $('user').focus(); }
