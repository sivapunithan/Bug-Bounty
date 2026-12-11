import { randomBytes } from 'node:crypto';
import { createGame } from './game.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST_KEY = process.env.HOST_KEY || randomBytes(4).toString('hex');

createGame(HOST_KEY).http.listen(PORT, () => {
  console.log(`Join:  http://localhost:${PORT}`);
  console.log(`Host:  http://localhost:${PORT}/host`);
  console.log(`Host key: ${HOST_KEY}`);
});
