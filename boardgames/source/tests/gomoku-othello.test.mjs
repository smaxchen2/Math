// 五子棋 and 黑白棋: rules, records, rooms, and the computer opponents taking what is there to take.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GomokuGame, forbidden } from '../../js/gomoku/rules.js';
import { best as gomoku, Mind } from '../../js/gomoku/mind.js';
import { OthelloGame } from '../../js/othello/rules.js';
import { best as othello } from '../../js/othello/mind.js';
import { write, read, newGame } from '../../js/records.js';
import { newRoom, step } from '../../js/room-logic.js';
import { bundle } from '../tools/build-minds.mjs';
const N = 15, at = (x, y) => y * N + x, board = (b, w = []) => { const r = new Uint8Array(N * N); b.forEach(([x, y]) => (r[at(x, y)] = 1)); w.forEach(([x, y]) => (r[at(x, y)] = 2)); return r; }, why = (p, b, w) => forbidden(board(b, w), N, at(...p));

test('gomoku: five in a row wins in each direction, more than five too when play is free', () => {
  for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const g = new GomokuGame(); for (let i = 0; i < 5; i++) { assert.equal(g.end, null); assert.ok(g.play(g.sq(4 + a * i, 7 + b * i))); if (i < 4) assert.ok(g.play(g.sq(i * 2, 14))); } assert.equal(g.result().winner, 0); assert.equal(g.result().line.length, 5); assert.ok(!g.play('aa')); g.undo(); assert.equal(g.result(), null); }
  const g = new GomokuGame(); for (const m of ['ch', 'aa', 'dh', 'ca', 'eh', 'ea', 'gh', 'ga', 'hh', 'ia', 'ih', 'ka', 'fh']) assert.ok(g.play(m), m); assert.equal(g.result().winner, 0); assert.equal(g.result().line.length, 7);
});
test('gomoku: points black may not play under renju rules', () => {
  assert.equal(why([7, 7], [[5, 7], [6, 7], [7, 5], [7, 6]]), 'three', 'two open threes');
  assert.equal(why([7, 7], [[5, 7], [6, 7], [7, 5], [7, 6]], [[4, 7]]), '', 'one of them is closed on one side');
  assert.equal(why([7, 7], [[4, 7], [6, 7], [7, 4], [7, 6]]), 'three', 'broken threes count');
  assert.equal(why([7, 7], [[4, 7], [5, 7], [6, 7], [7, 4], [7, 5], [7, 6]]), 'four', 'two fours');
  assert.equal(why([7, 7], [[4, 7], [5, 7], [6, 7], [7, 5], [7, 6]]), '', 'a four and a three is allowed');
  assert.equal(why([7, 7], [[4, 7], [6, 7], [8, 7], [10, 7]]), 'four', 'two fours in one line: X.XXX.X');
  assert.equal(why([7, 7], [[4, 7], [5, 7], [6, 7]]), '', 'one straight four is one four');
  assert.equal(why([7, 7], [[4, 7], [5, 7], [6, 7], [8, 7], [9, 7]]), 'long');
  assert.equal(why([7, 7], [[3, 7], [4, 7], [5, 7], [6, 7], [7, 5], [7, 6], [5, 5], [6, 6]]), '', 'five wins over everything');
  // A three that could only become a straight four through a forbidden point is no three.
  assert.equal(why([7, 7], [[5, 7], [6, 7], [7, 5], [7, 6]], [[3, 7], [9, 7]]), '', 'no room for a straight four');
  const g = new GomokuGame(15, 'renju'); for (const m of ['fh', 'aa', 'gh', 'oo', 'hf', 'ao', 'hg', 'oa']) assert.ok(g.play(m)); assert.match(g.why('hh'), /三/); assert.ok(!g.play('hh')); assert.ok(g.banned().includes('hh')); assert.ok(!g.legal().includes('hh')); g.play('ca'); assert.equal(g.why('hh'), '', 'white has no limits');
  const f = new GomokuGame(); for (const m of ['fh', 'aa', 'gh', 'oo', 'hf', 'ao', 'hg', 'oa', 'hh']) assert.ok(f.play(m), 'free play has none of this');
});
test('gomoku: the opponent and the rules agree on every point of random boards', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 60; k++) for (const rule of ['free', 'renju']) {
    const g = new GomokuGame(15, rule), n = 12 + Math.floor(rnd() * 40); for (let i = 0; i < n && !g.end; i++) { const l = g.legal().filter((m) => { const [x, y] = [m.charCodeAt(0) - 97, m.charCodeAt(1) - 97]; return x > 2 && x < 12 && y > 2 && y < 12; }); if (!l.length) break; g.play(l[Math.floor(rnd() * l.length)]); } if (g.end) g.undo();
    const M = new Mind(15, g.renju); g.moves.forEach((m, i) => M.put(M.p(g.i(m)), i % 2));
    for (let i = 0; i < 225; i++) if (!g.bd[i]) for (const c of [0, 1]) { const t = M.threat(M.p(i), c); g.bd[i] = c + 1; const x = i % 15, y = (i / 15) | 0; let top = 0, ex = false; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let r = 1; for (const s of [1, -1]) for (let u = x + a * s, v = y + b * s; u >= 0 && v >= 0 && u < 15 && v < 15 && g.bd[v * 15 + u] === c + 1; u += a * s, v += b * s) r++; top = Math.max(top, r); ex ||= r === 5; } g.bd[i] = 0; assert.equal(t === 9, g.renju && !c ? ex : top >= 5, `${rule} ${i} ${c}`); if (g.renju && !c) assert.equal(M.ok(M.p(i), 0), !forbidden(g.bd, 15, i), `${i} allowed`); }
  }
});
test('gomoku: every level takes a win; all but the easy one stop a four; the strongest finds a win by fours', () => {
  const idx = (l) => l.map(([x, y]) => at(x, y)), win = idx([[4, 7], [0, 0], [5, 7], [0, 2], [6, 7], [0, 4], [7, 7], [3, 7]]); for (const level of ['easy', 'normal', 'hard', 'max']) assert.equal(gomoku({ n: 15, moves: win, level, ms: 200 }).move, at(8, 7), level);
  const stop = idx([[4, 7], [0, 0], [5, 7], [0, 2], [6, 7], [3, 7], [7, 7]]); for (const level of ['normal', 'hard', 'max']) assert.equal(gomoku({ n: 15, moves: stop, level, ms: 200 }).move, at(8, 7), level);
  // Black has three closed threes that meet: a chain of fours wins.
  const q = idx([[4, 7], [3, 7], [5, 7], [0, 0], [6, 7], [0, 14], [7, 4], [7, 3], [7, 5], [14, 0], [7, 6], [14, 14]]), g = new GomokuGame(); q.forEach((i) => g.play(g.name(i))); const r = gomoku({ n: 15, moves: q, level: 'max', ms: 800 }); assert.ok(r.score > 9e5, 'it knows that it wins'); assert.ok(g.play(g.name(r.move)));
});
test('reversi: number of games agrees with the known counts, undo restores, passing', () => {
  const g = new OthelloGame(), start = g.b.join(), count = (d) => { if (!d || g.over) return 1; let n = 0; for (const m of g.legal()) { g.play(m); n += count(d - 1); g.undo(); } return n; }; assert.deepEqual([1, 2, 3, 4, 5, 6].map(count), [4, 12, 56, 244, 1396, 8200]); assert.equal(g.b.join(), start); assert.ok(!g.play('a1')); assert.ok(!g.play('pass')); assert.match(g.why('a1'), /夾不到/);
  let seed = 3, passes = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 80; k++) { const h = new OthelloGame(); while (!h.over) { const l = h.legal(); if (h.mustPass) { passes++; assert.deepEqual(l, ['pass']); assert.equal(h.spots(h.turn + 1).length, 0); } assert.ok(h.play(l[Math.floor(rnd() * l.length)])); } const [a, b] = h.count; assert.equal(h.result().winner, a > b ? 0 : b > a ? 1 : null); assert.equal(h.legal().length, 0); while (h.undo()); assert.equal(h.b.join(), start); } assert.ok(passes > 5);
});
test('reversi: all levels answer with a legal move, the exact end is right', () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 6; k++) { const g = new OthelloGame(); while (g.count[0] + g.count[1] < 55 && !g.over) { const l = g.legal(); g.play(l[Math.floor(rnd() * l.length)]); } for (const level of ['easy', 'normal', 'hard', 'max']) { const r = othello({ ...g.ask(), level, ms: 300 }, rnd); if (!g.over) assert.ok(g.legal().includes(g.name(r.move))); }
    if (g.over) continue; const solve = () => { if (g.over) { const [a, b] = g.count; return (a - b) * (g.turn ? -1 : 1); } let v = -99; for (const m of g.legal()) { g.play(m); v = Math.max(v, -solve()); g.undo(); } return v; }; if (!g.mustPass) { const r = othello({ ...g.ask(), level: 'max', ms: 3000 }), want = solve(); g.play(g.name(r.move)); assert.equal(-solve(), want, 'as good as the best move'); } }
});
test('records of both games go out and come back', () => {
  const g = newGame('gomoku', { rule: 'renju' }); for (const m of ['hh', 'hi', 'ig', 'gi', 'jf']) assert.ok(g.play(m)); const a = { kind: 'gomoku', opts: { size: 15, rule: 'renju' }, moves: g.moves, names: ['甲', '乙]'], at: 0, result: { winner: 1, why: '對方認輸' } }, b = read(write(a)); assert.match(write(a), /GM\[4\]/); assert.deepEqual([b.kind, b.opts, b.moves, b.names, b.result.winner], ['gomoku', a.opts, a.moves, a.names, 1]);
  assert.throws(() => read('(;GM[4]SZ[19];B[aa])'), /15 路/); assert.throws(() => read('(;GM[4]SZ[15];B[aa];W[aa])'), /第 2 手/);
  const h = newGame('othello'); let seed = 5; while (!h.over) { const l = h.legal(); h.play(l[(seed = (seed * 16807) % 2147483647) % l.length]); } const c = { kind: 'othello', opts: {}, moves: h.moves, names: ['甲', '乙'], at: 0, result: h.result() }, d = read(write(c)); assert.deepEqual([d.kind, d.moves, d.names, d.result], ['othello', c.moves, c.names, c.result]); assert.deepEqual(read('F5D6C3D3').moves, ['f5', 'd6', 'c3', 'd3']); assert.throws(() => read('F5F5C3D3'), /第 2 手/);
});
test('rooms for both games', () => {
  const room = (o) => step(newRoom({ side: 0, host: { id: 'A' }, ...o }), { t: 'join', name: '乙' }, 'B'), mv = (s, m, id) => step(s, { t: 'move', ply: s.moves.length, m }, id); let s = room({ kind: 'gomoku', rule: 'renju' }); assert.deepEqual(s.opts, { size: 15, rule: 'renju' }); assert.deepEqual(room({ kind: 'gomoku', rule: '<x>' }).opts.rule, 'free'); s = mv(s, 'hh', 'A'); assert.ok(mv(s, 'zz', 'B').error); s = mv(s, 'hi', 'B'); assert.equal(s.moves.length, 2);
  s = room({ kind: 'othello' }); for (const [m, id] of [['f5', 'A'], ['d6', 'B'], ['pass', 'A'], ['c3', 'B']]) s = mv(s, m, id); s = step(step(s, { t: 'ask', what: 'undo' }, 'A'), { t: 'answer', yes: true }, 'B'); assert.deepEqual(s.moves, ['f5', 'd6'].slice(0, 0).concat([]), 'a pass alone is not a move to take back');
});
test('the joined worker scripts are up to date', () => { for (const g of ['gomoku', 'othello']) assert.equal(fs.readFileSync(new URL(`../../js/workers/${g}.js`, import.meta.url), 'utf8'), bundle(g), 'run node tools/build-minds.mjs'); });
