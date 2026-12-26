// Runs the joined worker scripts in real threads, as the browser does. Usage: node tests/minds.mjs
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { GomokuGame } from '../../js/gomoku/rules.js';
import { OthelloGame } from '../../js/othello/rules.js';

const ask = (w, m) => new Promise((ok, no) => {
  w.once('message', (r) => (r.error ? no(new Error(r.error)) : ok(r.r)));
  w.once('error', no);
  w.postMessage(m);
});
const SHIM = `const { parentPort } = require('node:worker_threads');
globalThis.postMessage = (m) => parentPort.postMessage(m);
Object.defineProperty(globalThis, 'onmessage', { set(f) { parentPort.on('message', (data) => f({ data })); } });
`;
for (const [k, G] of [['gomoku', GomokuGame], ['othello', OthelloGame]]) {
  const file = fileURLToPath(new URL(`../../js/workers/${k}.js`, import.meta.url));
  const w = new Worker(SHIM + `require(${JSON.stringify(file)});`, { eval: true });
  await ask(w, { id: 1, op: 'load' });
  const g = new G();
  for (const level of ['easy', 'normal', 'hard', 'max', 'easy', 'normal', 'hard', 'max']) {
    const t = performance.now(), r = await ask(w, { id: 2, op: 'move', q: { ...g.ask(), level, ms: 1400 } });
    if (!g.play(g.name(r.move))) throw new Error(k + ' ' + level + ' played an illegal move');
    console.log(k, level, g.label(g.moves.at(-1)), Math.round(performance.now() - t) + ' ms');
  }
  await w.terminate();
}
