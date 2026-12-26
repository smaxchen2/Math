// 跳棋: the star, moves, corners, changing places, the end, the computer players, and rooms for up to six.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HOLES, STEP, CELLS, CORNER, FAR, PLACES, homeOf, goalOf, reach, movesOf, StarGame } from '../../js/star/rules.js';
import { best } from '../../js/star/mind.js';
import { dice } from '../../js/table/game.js';
import { newTable, stepTable, shown, gameOf, botDue } from '../../js/table/room.js';
import { bundle } from '../tools/build-minds.mjs';
const at = (x, y, z) => HOLES.findIndex((h) => h.join() === [x, y, z].join()), clear = () => Array(121).fill(-1);
// A second way to find where a marble may go, written without looking at the first: walk with plain coordinates.
function slow(bd, n, i) {
  const s = bd[i], g = goalOf(n, s), h = homeOf(n, s), key = (p) => p.join(), map = new Map(HOLES.map((p, k) => [key(p), k])), D = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) if ((x || y) && Math.abs(x + y) < 2) D.push([x, y, -x - y]); const add = (p, d) => p.map((v, k) => v + d[k]), full = CELLS[g].every((c) => bd[c] !== -1) && CELLS[g].some((c) => bd[c] === s), ok = (c) => { const k = CORNER[c]; if (CORNER[i] === g) return k === g; return k === -1 || k === g || k === h; }, res = new Set(), swap = (c) => full && CORNER[c] === g && bd[c] !== s && bd[c] !== -1;
  for (const d of D) { const c = map.get(key(add(HOLES[i], d))); if (c != null && (bd[c] === -1 || swap(c)) && ok(c)) res.add(c); }
  const seen = new Set([i]), go = (c0) => { for (const d of D) { const o = add(HOLES[c0], d), m = map.get(key(o)), c = map.get(key(add(o, d))); if (m == null || m === i || bd[m] === -1 || c == null || seen.has(c)) continue; if (swap(c)) { res.add(c); continue; } if (bd[c] !== -1) continue; seen.add(c); if (ok(c)) res.add(c); go(c); } }; go(i); return [...res].sort((a, b) => a - b);
}
test('the star: 121 holes, six corners of ten, every neighbour the other way round too', () => {
  assert.equal(HOLES.length, 121); for (const c of CELLS) assert.equal(c.length, 10); assert.equal(STEP.flat().filter((x) => x >= 0).length, 624); STEP.forEach((l, i) => l.forEach((j) => j >= 0 && assert.ok(STEP[j].includes(i)))); for (let k = 0; k < 6; k++) { assert.equal(Math.max(...CELLS[(k + 3) % 6].map((i) => FAR[k][i])), 16); assert.equal(Math.min(...CELLS[k].map((i) => FAR[k][i])), 0); }
});
test('fourteen ways to begin, for any number of players', () => { for (const n of [2, 3, 4, 6]) { const g = new StarGame({ n }); assert.equal(g.bd.filter((s) => s >= 0).length, n * 10); for (let s = 0; s < n; s++) assert.equal(movesOf(g.bd, n, s).length, 14); assert.equal(new Set(PLACES[n]).size, n); } });
test('steps and chains of jumps, through a corner of somebody else but not into it', () => {
  const b = clear(), m = at(0, 0, 0); b[m] = 0; assert.equal(reach(b, 2, m).size, 6); b[at(1, -1, 0)] = 1; b[at(3, -3, 0)] = 0; const r = reach(b, 2, m); assert.ok(r.has(at(2, -2, 0))); assert.deepEqual(r.get(at(4, -4, 0)), [m, at(2, -2, 0), at(4, -4, 0)]); assert.ok(!r.has(at(1, -1, 0)));
  const e = clear(), i = at(4, -3, -1); e[i] = 0; for (const j of STEP[i]) if (j >= 0 && CORNER[j] >= 0) assert.ok(!reach(e, 2, i).has(j), 'an empty side corner is closed'); assert.ok(reach(e, 2, i).size > 0);
});
test('once in the last corner a marble stays, and a blocked corner lets one change places', () => {
  const g = goalOf(2, 0), inn = CELLS[g], b = clear(); for (const c of inn) b[c] = 1; const out = HOLES.findIndex((_, i) => CORNER[i] < 0 && STEP[i].some((j) => inn.includes(j))); b[out] = 0; assert.ok(![...reach(b, 2, out).keys()].some((c) => inn.includes(c)), 'not at the start, when all of them are at home');
  const [p, q] = STEP[out].filter((j) => inn.includes(j)); b[p] = 0; const r = reach(b, 2, out); if (q != null) assert.ok(r.has(q)); assert.ok(!r.has(p)); assert.ok([...reach(b, 2, p).keys()].every((c) => CORNER[c] === g)); const G = new StarGame({ n: 2 }); G.bd = b; const t = [...r.keys()].find((c) => b[c] === 1); if (t != null) { assert.ok(G.play(0, `${out}-${t}`)); assert.equal(G.bd[out], 1); assert.equal(G.bd[t], 0); assert.ok(G.last.traded); }
});
test('the same moves as a second way to work them out, in 40 games at random', () => {
  let seen = 0; for (let k = 0; k < 40; k++) { const n = [2, 3, 4, 6][k % 4], g = new StarGame({ n, till: k % 3 ? 'first' : 'last' }), r = dice('r' + k); for (let j = 0; j < 130 && !g.end; j++) { const l = []; for (let i = 0; i < 121; i++) if (g.bd[i] === g.now) { const a = [...reach(g.bd, n, i)], ks = a.map((x) => x[0]).sort((x, y) => x - y); assert.deepEqual(ks, slow(g.bd, n, i)); for (const [c, way] of a) { assert.equal(way[0], i); assert.equal(way.at(-1), c); l.push([i, c]); seen++; } } l.sort((x, y) => FAR[goalOf(n, g.now)][x[1]] - FAR[goalOf(n, g.now)][x[0]] - (FAR[goalOf(n, g.now)][y[1]] - FAR[goalOf(n, g.now)][y[0]])); const m = l[Math.floor(r() * r() * l.length)]; assert.ok(g.play(g.now, m.join('-'))); assert.equal(g.bd.filter((s) => s >= 0).length, n * 10); } } assert.ok(seen > 50000);
});
test('whole games between computer players end with everyone in place; the ranking holds each seat once', () => {
  for (const [n, till] of [[2, 'first'], [3, 'first'], [4, 'last'], [6, 'last']]) for (const lv of ['easy', 'normal', 'hard']) { const g = new StarGame({ n, till }); while (!g.end) { const r = best(g.view(g.now), lv, 50); assert.ok(g.play(g.now, r.m), r.m); } assert.equal(g.end.why, '十顆棋都到對面了', `${n} ${lv} ${g.moves.length}`); assert.equal(g.inGoal(g.end.winner), 10); assert.equal(g.left(g.end.winner), 0); assert.deepEqual(g.end.rank.slice().sort(), [...Array(n).keys()]); if (till === 'last') assert.equal(g.done.length, n - 1); const h = new StarGame({ n, till }); for (const [s, m] of g.moves) assert.ok(h.play(s, m)); assert.deepEqual(h.view(0), g.view(0)); g.rewind(5); assert.equal(g.moves.length, 5); assert.equal(g.end, null); }
});
test('each level beats the one below it', () => { for (const [a, b] of [['normal', 'easy'], ['hard', 'normal']]) { let w = 0; for (let k = 0; k < 12; k++) { const g = new StarGame({ n: 2 }), me = k % 2; while (!g.end) g.play(g.now, best(g.view(g.now), g.now === me ? a : b, 60).m); if (g.end.winner === me) w++; } assert.ok(w >= 10, `${a} against ${b}: ${w} of 12`); } });
test('a room for four with two computers; someone who leaves is replaced', () => {
  let s = newTable({ kind: 'star', opts: { n: 4, till: 'x' }, side: 0, host: { id: 'a', name: '甲' } }); assert.deepEqual(s.opts, { n: 4, till: 'first' }); s = stepTable(s, { t: 'join', name: '乙' }, 'b'); assert.equal(s.started, false); s = stepTable(s, { t: 'start', level: 'normal' }, 'a'); assert.ok(s.started); const say = (a, id) => { const r = stepTable(s, a, id); assert.ok(!r.error, r.error); s = r; };
  for (let i = 0; i < 24; i++) { const G = gameOf(s), t = G.now, m = best(G.view(t), 'normal').m, bot = botDue(s, G); if (bot >= 0) { assert.equal(bot, t); say({ t: 'move', seat: t, at: i, m }, 'a'); } else { const id = t === 0 ? 'a' : 'b', o = t === 0 ? 'b' : 'a'; assert.ok(stepTable(s, { t: 'move', at: i, m }, o).error); say({ t: 'move', at: i, m }, id); } }
  say({ t: 'resign' }, 'b'); assert.equal(s.seats[1].bot, 'normal'); assert.equal(gameOf(s).end, null); assert.equal(shown(s, 'a').view.n, 4); assert.equal(newTable({ kind: 'star', opts: { n: 5 }, host: { id: 'a' } }).opts.n, 2);
});
test('the worker file is up to date', () => assert.equal(fs.readFileSync(new URL('../../js/workers/star.js', import.meta.url), 'utf8'), bundle('star')));
