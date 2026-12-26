// Makes site/data/sudoku.json: puzzles for every level and positions for the lessons. Usage: node tools/build-sudoku.mjs
import fs from 'node:fs'; import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { grid, answers, dice, shuffled } from '../../js/sudoku/grid.js'; import { grade, find, open, next, WAYS } from '../../js/sudoku/teacher.js'; import { pack, unpack, SETS } from '../../js/sudoku/bank.js';
// How many, the fewest digits to leave, and the tiers of the teacher that fit.
const PLAN = { 1: [100, 7, [1]], 2: [200, 14, [1, 2]], 3: [500, 36, [1]], 4: [500, 30, [2]], 5: [500, 0, [3]], 6: [500, 0, [4]], 7: [150, 32, [1]], 8: [150, 24, [2]], 9: [150, 0, [3]] };
function make(G, r, [, keep, tiers], careful) {
  const sol = answers(G, Array(G.N).fill(0), 1, r)[0], p = sol.slice(), most = Math.max(...tiers); let left = G.N;
  for (const s of shuffled([...p.keys()], r)) { if (left <= keep) break; const k = p[s]; p[s] = 0; if (answers(G, p).length === 1 && (!careful || grade(G, p).tier <= most)) left--; else p[s] = k; }
  return tiers.includes(grade(G, p).tier) ? p : null;
}
if (!isMainThread) { const { id, seed, many } = workerData, set = SETS.find((s) => s.id === id), G = grid(set.n, set.dia), r = dice(seed), got = new Set(); while (got.size < many) { const p = make(G, r, PLAN[id], !!set.dia); if (p) got.add(pack(p)); } parentPort.postMessage([...got]); }
else {
  const cores = Math.max(1, os.cpus().length - 1), jobs = SETS.flatMap(({ id }) => Array.from({ length: PLAN[id][0] / 50 }, (_, i) => ({ id, seed: 20261225 + +id * 1000 + i, many: 50 }))), out = Object.fromEntries(SETS.map((s) => [s.id, []])), t0 = Date.now();
  let nth = 0; await Promise.all(Array.from({ length: cores }, async () => { while (nth < jobs.length) { const at = nth++, job = jobs[at]; (out[job.id])[at] = await new Promise((y, n) => new Worker(new URL(import.meta.url), { workerData: job }).on('message', y).on('error', n)); } }));
  const sets = Object.fromEntries(Object.entries(out).map(([k, l]) => [k, [...new Set(l.filter(Boolean).flat())]]));
  // Lessons: positions where this way works on the bare board, with nothing crossed out before. Small boards for the first two.
  const from = { last: '2', box: '2', line: '4', only: '4', lock: '5', pair: '5', hpair: '56', triple: '65', htriple: '65', xwing: '6', xywing: '6' }, lessons = {};
  for (const way of Object.keys(WAYS)) { const list = []; for (const id of from[way]) { const set = SETS.find((s) => s.id === id), G = grid(set.n); for (const p of sets[id]) { if (list.length >= 6) break; const v = unpack(p); for (let i = 0; i < G.N; i++) { const s = next(G, v); if (!s) break;
    if (s.off) { const [t] = WAYS[way].tier > 2 ? find(G, v, open(G, v), way) : []; if (t && t.off.length >= (WAYS[way].tier > 3 ? 1 : 2)) list.push(pack(v)); break; }
    if (s.way === way && (way !== 'last' || v.filter((x) => !x).length > 8)) { list.push(pack(v)); break; } v[s.at] = s.d; } } } lessons[way] = list; }
  const row = (l) => '[\n' + l.map((x) => JSON.stringify(x)).join(',\n') + ']'; fs.writeFileSync(new URL('../../data/sudoku.json', import.meta.url), `{"v":1,"sets":{${Object.entries(sets).map(([k, l]) => `"${k}":${row(l)}`).join(',\n')}},\n"lessons":{${Object.entries(lessons).map(([k, l]) => `"${k}":${row(l)}`).join(',\n')}}}\n`);
  console.log(Object.entries(sets).map(([k, l]) => k + ':' + l.length).join(' '), '|', Object.entries(lessons).map(([k, l]) => k + ':' + l.length).join(' '), '|', ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
