// What this player may do. The server decides it for each account and says so at login and whenever it changes; the game only asks may('fly').
// A new right: add it to RIGHTS in protocol.js, ask may('its name') where the game does the thing, and check p.can in server/src/room.js where others would notice it.
import { RIGHTS } from './protocol.js?10730b49';
const KEY = 'rights', told = []; let can = new Set();
export const may = r => can.has(r), REFUSED = 'You do not have permission for that';
/** The server's word, or what is right without any server. keep: remember it in this browser for playing alone while the server cannot be reached. Returns what is new and what is gone */
export function grant(list, keep = true) { const old = can; can = new Set((Array.isArray(list) ? list : []).filter(r => Object.hasOwn(RIGHTS, r))); if (keep) try { localStorage.setItem(KEY, JSON.stringify([...can])); } catch { } for (const e of document.querySelectorAll('[data-right]')) e.hidden = !may(e.dataset.right); for (const f of told) f(); return { more: [...can].filter(r => !old.has(r)), less: [...old].filter(r => !can.has(r)) }; }
export const words = l => l.map(r => RIGHTS[r]).join(', ');
/** Playing alone: what whoever logged in last in this browser may do */
export function recall() { let l = []; try { l = JSON.parse(localStorage.getItem(KEY)); } catch { } grant(l, false); }
export const everything = () => grant(Object.keys(RIGHTS), false);
/** f is called at every change */
export const onRights = f => { told.push(f); };
