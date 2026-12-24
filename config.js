// Where the game server is. On this computer: the one started with "node server/main.js". Anywhere else: ONLINE, the one in Mumbai (server/deploy.sh). To try that one from here, open http://online.localhost:8123.
const ONLINE = 'https://game-server-87458718249.asia-south1.run.app', here = location.hostname;
export const SERVER = here === 'localhost' || here === '127.0.0.1' ? `http://${here}:8140` : ONLINE;
