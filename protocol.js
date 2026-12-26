// What the browser and the game server agree on. Both use this one file (server/ imports it), so they can never disagree.
export const VERSION = 3;
export const MOST = 10;            // players at once
export const HOLD = 30e3;          // ms a place and a seat are kept after the connection is lost
export const IDLE = 15 * 60e3;     // ms without moving or looking around after which one is logged out: a forgotten window would keep the server running
export const SEND = 66;            // ms between two updates of a moving player
export const ALIVE = 2000;         // ms between two updates of one who stands still
export const WORLD = { x: [-1570, 2390], y: [-60, 520], z: [-3890, 710] }; // metres; nobody can be outside
export const PUSHED = 8;            // vehicles one player can push about at once
export const MOVING = 2.2;         // m/s: faster than this nobody gets in or out

/** What not everybody may do. Which account may do what is kept with the accounts on the server (server/account.sh --allow NAME RIGHT) and never in the game's files. The words follow "You may now: " */
export const RIGHTS = {
  fly: 'fly',
  heli: 'use the helicopter',
};

/** Bodies a player can have (characters.js). Without a choice kept with the account (server/account.sh --look NAME BODY) everybody gets one of the first eight by the name */
export const LOOKS = ['kurta', 'henley', 'shirt', 'formal', 'sweater', 'dark', 'hoodie', 'office', 'jacket', 'scarf', 'tee', 'cardigan', 'saree', 'salwar', 'suit', 'maroon'];

/** Seats of each model, the driver's included. Two-wheelers carry three, as on the streets of Nagpur; cars what the real car has */
export const SEATS = {
  swift: 5, dzire: 5, creta: 5, nexon: 5, ertiga: 7, car: 5,
  splendor: 3, activa: 3, shine: 3, pulsar: 3, jupiter: 3, bullet: 3, scooter: 3,
  wagonr: 5, alto: 5, punch: 5, brezza: 5, innova: 7, eeco: 7, bolero: 3, ace: 2, lorry: 3, hauler: 3, citybus: 10, fz: 3, hunter: 3,
  auto: 4, van: 7, pickup: 3, truck: 3, bus: 10, heli: 1,
};
export const COLOURS = ['#2f5d8a', '#b5472f', '#3f7d4e', '#c08a2b', '#7a4a86', '#2f8a88', '#a33d5e', '#5d6b2f', '#4a4f9c', '#8a5a3a']; // shirts, one for each place

// The traffic (web/traffic/): its vehicles have numbers from 10000 on and are sat in and pushed like all others. The server drives them for everybody
// v {k: the server's clock in ms, l: seven numbers for each vehicle nearby, see near() in sim.js} · sig {l: places of the traffic signals [[x, z], …]}, also in welcome
// Each player is told of as {id, col, look: the body, if one was chosen, gone, s}; welcome has col and look of one's own
// Browser to server: hello {ver, token, world} · s (where I am, below) · sit {v, m, c} · swap · leave {c} · race {do: 'open' (to: which finish), 'join', 'start' or 'out'} · watch {id: whom I am looking at, or null}
// Server to browser: welcome {.., can: rights, race: as below and at: where I was} · can {can} when they change · join · left · gone · back · u (where the others are) · seats {v, m, who, n, c} · no {why} · bye {why}
//    race {phase: 'none', 'open' (who comes along?), 'run' or 'over', by, to, ms, left, l: [[name, 'in', 'done' or 'out', ms], …]} (rules.js) · put {p} a racer goes back to there, without p to the start · home {l} parked vehicles that stand where they belong again
// s: k time in ms, j jump number (a new one: appear there, do not slide), m mode (w walk, f fly, s in or on something), p feet [x, y, z], f direction of the body, l [yaw, pitch] of the view, a 1 when away
//    c only from the driver: the vehicle's place, numbers only. Cars and bikes [x, y, z, h, pitch, roll, steer, speed], helicopter [x, y, z, h, pitch, roll, rotor, speed, load, landed]; h 1 while the horn sounds
//    b parked vehicles this player has just pushed or knocked over, [[number, model, x, y, z, h, pitch, roll], …]; d how far along a fall is (0 to 3, tumble.js)
