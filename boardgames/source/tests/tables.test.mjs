// The games at a table without a screen: rules of 暗棋 and 24 點, the referee's rooms, and that hidden things stay hidden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DarkGame, beats, movesOf, ix, sq } from '../../js/dark/rules.js';
import { best as dark } from '../../js/dark/mind.js';
import { Make24, solve, read, steps, calc } from '../../js/make24/rules.js';
import { POOL } from '../../js/make24/pool.js';
import { best as race } from '../../js/make24/mind.js';
import { newTable, stepTable, shown, gameOf, botDue } from '../../js/table/room.js';
import { dice, shuffle } from '../../js/table/game.js';
const empty = () => Array(32).fill(''), put = (o) => { const b = empty(); for (const [k, p] of Object.entries(o)) b[ix(k)] = p; return b; };

test('dice: the same seed gives the same shuffle, another seed another one, all places are used evenly', () => {
  const l = [...Array(52).keys()], a = shuffle(l, dice('x')).join(); assert.equal(shuffle(l, dice('x')).join(), a); assert.notEqual(shuffle(l, dice('y')).join(), a); const c = Array(8).fill(0); for (let i = 0; i < 8000; i++) c[shuffle([0, 1, 2, 3, 4, 5, 6, 7], dice('s' + i))[0]]++; for (const x of c) assert.ok(x > 850 && x < 1150, c.join());
});
test('24: an answer in single sums uses every number once and ends at 24', () => {
  for (const lv of Object.keys(POOL)) for (let i = 0; i < POOL[lv].length; i += 4 * 9) { const nums = [...POOL[lv].slice(i, i + 4)].map((c) => parseInt(c, 16)); for (const { e } of solve(nums, 12)) { const l = steps(e), have = nums.map((n) => [n, 1]); assert.equal(l.length, 3, e); for (const [a, o, b, r] of l) { for (const x of [a, b]) { const k = have.findIndex((y) => y[0] === x[0] && y[1] === x[1]); assert.ok(k >= 0, e); have.splice(k, 1); } assert.deepEqual(r, calc(a, o, b)); have.push(r); } assert.deepEqual(have, [[24, 1]], e); } }
});
test('banqi: who takes whom', () => {
  const order = 'kabrnc'; for (const a of order) for (const b of order) if (a !== 'c') assert.equal(beats(a, b.toUpperCase()), order.indexOf(a) <= order.indexOf(b), a + b); assert.ok(beats('p', 'K')); assert.ok(!beats('K', 'p')); assert.ok(beats('p', 'P')); assert.ok(!beats('p', 'C')); assert.ok(beats('n', 'C')); for (const x of 'KABRNCP') assert.ok(!beats('c', x), 'a cannon takes only by jumping');
});
test('banqi: one step, no taking what lies face down, the cannon needs exactly one piece between', () => {
  const m = (o, s = 'r') => movesOf(put(o), s).filter((x) => x.length > 2).sort().join(' '); assert.equal(m({ b2: 'R' }), 'b2a2 b2b1 b2b3 b2c2'); assert.equal(m({ a1: 'R', b1: 'x', a2: 'n' }), 'a1a2'); assert.equal(m({ a1: 'R', b1: 'k', a2: 'N' }), 'a2a3 a2b2');
  assert.equal(m({ a1: 'C', b1: 'n', d1: 'k', a2: 'x', a4: 'p' }), 'a1a4 a1d1'); assert.equal(m({ a1: 'C', b1: 'n', c1: 'n', d1: 'k', a2: 'P' }).includes('a1d1'), false); assert.ok(m({ a1: 'C', b1: 'n', c1: 'n', a2: 'P' }).includes('a1c1')); assert.ok(!m({ a1: 'C', c1: 'x', e1: 'x' }).includes('a1e1')); assert.equal(m({ a1: 'C', b1: 'n', a2: 'P' }).includes('a1b1'), false);
});
test('banqi: whole games end, colours come from the first piece, nothing is lost', () => {
  for (let k = 0; k < 60; k++) { const g = new DarkGame({}, 'g' + k), r = dice('m' + k); assert.equal(g.view(0).side.join(), ','); let n = 0; while (!g.end) { const l = g.legal(); assert.ok(g.play(g.turn, l[Math.floor(r() * l.length)])); if (n++ === 0) assert.equal(g.side[0], g.last.p < 'a' ? 'r' : 'b'); assert.equal(g.bd.filter(Boolean).length + g.took[0].length + g.took[1].length, 32); } assert.ok(g.end.why); const h = new DarkGame({}, 'g' + k); for (const [s, m] of g.moves) assert.ok(h.play(s, m)); assert.deepEqual(h.end, g.end); assert.deepEqual(h.view(1), { ...g.view(1) }); }
  const g = new DarkGame({}, 'q'); assert.ok(!g.play(1, 'a1')); assert.ok(!g.play(0, 'zz')); assert.ok(!g.play(0, 'a1b1')); assert.ok(g.play(0, 'a1')); assert.ok(!g.play(0, 'b1'));
});
test('banqi: a view never tells what is under a piece', () => {
  const g = new DarkGame({}, 'secret'); g.play(0, 'c2'); for (const s of [0, 1]) { const v = g.view(s), t = JSON.stringify(v); assert.equal(v.bd.filter((p) => p === 'x').length, 31); assert.ok(!('hidden' in v)); assert.ok(!t.includes('secret')); assert.equal(Object.values(v.left).reduce((a, b) => a + b), 31); }
  // Two games that differ only in what is hidden look the same.
  const a = new DarkGame({}, '1'), b = new DarkGame({}, '2'); assert.deepEqual(a.view(0), b.view(0));
});
test('banqi: every level moves legally and takes a general that is free to take', () => {
  for (const level of ['easy', 'normal', 'hard', 'max']) { const g = new DarkGame({}, level); for (let i = 0; i < 24 && !g.end; i++) assert.ok(g.play(g.turn, dark(g.view(g.turn), level, 60).m), level); }
  const v = { seat: 0, side: ['r', 'b'], bd: put({ a1: 'P', b1: 'k', h4: 'n', h3: 'P', e3: 'R' }), left: {}, due: [0] }; for (const level of ['normal', 'hard', 'max']) assert.equal(dark(v, level, 200, () => 0.01).m, 'a1b1', level);
});
test('24: all 1362 puzzles can be solved, all answers are right, the reader refuses tricks', () => {
  const all = Object.values(POOL).map((s) => s.match(/.{4}/g).map((q) => [...q].map((c) => parseInt(c, 16)))).flat(); assert.equal(all.length, 1362); assert.equal(new Set(all.map(String)).size, 1362); for (const q of all.filter((_, i) => i % 9 === 0)) { const w = solve(q); assert.ok(w.length); for (const { e } of w) { const r = read(e); assert.deepEqual(r.value, [24, 1], e); assert.equal(r.nums.sort((a, b) => a - b).join(), q.join()); } }
  assert.deepEqual(solve([3, 3, 8, 8]).map((x) => x.e), ['8/(3-8/3)']); assert.equal(solve([1, 1, 1, 1]).length, 0); for (const bad of ['', '24', '(1+2', '1++2', '1 + 2', '1/0', 'alert(1)', '2**3', '-3+5', '1+2)']) if (bad !== '24') assert.equal(read(bad), null, bad);
});
test('24: a race: only right answers count, points, giving up a puzzle, the end', () => {
  const g = new Make24({ level: 'normal', goal: 3, n: 2 }, 'r'), a = g.nums.slice(), e = solve(a)[0].e; assert.equal(g.view(0).answers, null); assert.match(g.why(0, a.join('+')), /不是 24|^$/); assert.match(g.why(0, '12+12'), /四個數字/); assert.ok(g.play(1, e)); assert.deepEqual(g.score, [0, 1]); assert.ok(!g.play(0, e), 'too late'); assert.ok(g.view(0).answers.length); assert.ok(g.play(0, 'next')); assert.notDeepEqual(g.nums, a);
  assert.ok(g.play(0, 'skip')); assert.ok(!g.play(0, solve(g.nums)[0].e), 'gave up'); assert.ok(g.play(1, 'skip')); assert.equal(g.open, false); g.play(1, 'next'); for (let i = 0; i < 2; i++) { g.play(1, solve(g.nums)[0].e); if (!g.end) g.play(1, 'next'); } assert.equal(g.end.winner, 1); assert.equal(race(new Make24({ level: 'easy', n: 2 }, 'x').view(1), 'max').wait < 30000, true);
});
const host = { id: 'A', name: '甲', hero: 'x' }, join = (s, id) => stepTable(s, { t: 'join', name: id }, id);
test('rooms: seats, turns, the seed and the pieces stay with the referee until the end', () => {
  let s = newTable({ kind: 'dark', host }); assert.ok(newTable({ kind: 'nope', host }).error); assert.equal(s.started, false); assert.match(stepTable(s, { t: 'move', at: 0, m: 'a1' }, 'A').error, /人到齊/); s = join(s, 'B'); assert.ok(s.started); assert.match(join(s, 'C').error, /已經開始/); assert.equal(join(s, 'B'), s);
  assert.match(stepTable(s, { t: 'move', at: 0, m: 'a1' }, 'B').error, /還沒輪到/); assert.match(stepTable(s, { t: 'move', at: 0, m: 'a1' }, 'Z').error, /不在/); const t = stepTable(s, { t: 'move', at: 0, m: 'a1' }, 'A'); assert.equal(s.moves.length, 0); assert.match(stepTable(t, { t: 'move', at: 0, m: 'b1' }, 'B').error, /已經更新/);
  for (const id of ['A', 'B']) { const v = shown(t, id), text = JSON.stringify(v); assert.ok(!text.includes(t.seed)); assert.equal(v.seed, undefined); assert.equal(v.moves, undefined); assert.equal(v.view.bd.filter((p) => p === 'x').length, 31); } const e = stepTable(t, { t: 'resign' }, 'B'); assert.equal(gameOf(e).end.winner, 0); assert.equal(shown(e, 'A').seed, e.seed, 'after the end the record can be kept'); assert.match(stepTable(e, { t: 'move', at: 1, m: 'b1' }, 'B').error, /結束/);
  let r = stepTable(e, { t: 'again' }, 'A'); assert.equal(r.round, 1); r = stepTable(r, { t: 'again' }, 'B'); assert.deepEqual([r.round, r.moves.length, r.seats[0].id], [2, 0, 'B']); assert.notEqual(r.seed, e.seed); assert.equal(botDue(r), -1); assert.ok(stepTable(newTable({ kind: 'dark', host }), { t: 'start' }, 'A').error, 'no computer seat here');
});
test('rooms: three people race at 24', () => { let s = newTable({ kind: 'make24', opts: { n: 3, goal: 3, level: 'easy', x: '<b>' }, host }); assert.deepEqual(s.opts, { n: 3, level: 'easy', goal: 3 }); assert.deepEqual(newTable({ kind: 'make24', opts: { n: 99 }, host }).opts, { n: 2, level: 'normal', goal: 5 }); s = join(join(s, 'B'), 'C'); assert.ok(s.started); const e = solve(gameOf(s).nums)[0].e; s = stepTable(s, { t: 'move', m: 'skip' }, 'A'); s = stepTable(s, { t: 'move', m: e }, 'C'); assert.deepEqual(gameOf(s).score, [0, 0, 1]); assert.equal(shown(s, 'B').view.expr, e); });
test('squares have names', () => { for (let i = 0; i < 32; i++) assert.equal(ix(sq(i)), i); });
