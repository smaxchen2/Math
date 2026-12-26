// 三國暗棋: the lay-out, who becomes which side, every kind of move (worked out a second way), filling up, places, points, nothing hidden given away, the computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Dark3Game, SPOTS, NEED, PTS, CALM, W, H, team, reach, movesOf, ix, sq, say, label } from '../../js/dark3/rules.js';
import { best } from '../../js/dark3/mind.js';
import { SIDE, piece, sign } from '../../js/dark3/man.js';
import { dice } from '../../js/table/game.js';
import { RULES } from '../../js/table/games.js';
import { newTable, stepTable, shown, gameOf } from '../../js/table/room.js';
const board = (o) => { const b = Array(45).fill(''); for (const [k, p] of Object.entries(o)) b[ix(k)] = p; return b; }, goes = (o, k) => reach(board(o), ix(k)).map(sq).sort();
// A game in the middle: the sides are known, nothing lies face down unless given in `shut`.
const game = (o, { side = [0, 1, 2], took = [[], [], []], now = 0, till = 'last', shut = {} } = {}) => { const g = new Dark3Game({ till }, 'x'); g.bd = board({ ...o, ...Object.fromEntries(Object.keys(shut).map((k) => [k, 'x'])) }); g.hidden = board(shut); g.side = side; g.took = took.map((t) => [...t]); g.now = now; return g; };

test('32 pieces in four corners of eight, 12 against 10 against 10, 300 points each', () => {
  const g = new Dark3Game({}, 'a'); assert.equal(SPOTS.length, 32); for (const i of SPOTS) assert.ok(i % W !== 4 && ((i / W) | 0) !== 2); assert.equal(H * W, 45); assert.equal(g.bd.filter((p) => p === 'x').length, 32); const n = [0, 0, 0], v = [0, 0, 0]; for (const p of g.hidden) if (p) { n[team(p)]++; v[team(p)] += PTS[p.toLowerCase()]; } assert.deepEqual(n, NEED); assert.deepEqual(v, [300, 300, 300]);
  assert.deepEqual(new Dark3Game({}, 'a').hidden, g.hidden); assert.notDeepEqual(new Dark3Game({}, 'b').hidden, g.hidden); assert.equal(g.legal().length, 32);
});
test('who turns over what decides the sides: somebody else’s kind does not count, the third gets what is left', () => {
  const g = new Dark3Game({ till: 'last' }, 's'); const lay = (k, p) => { const i = ix(k), j = g.hidden.findIndex((q, n) => q === p && n > i); if (g.hidden[i] !== p) { g.hidden[j] = g.hidden[i]; g.hidden[i] = p; } }; lay('a1', 'P'); lay('b1', 'k'); lay('c1', 'R'); lay('d1', 'N'); lay('f1', 'a');
  assert.ok(g.play(0, 'a1')); assert.deepEqual(g.side, [0, -1, -1]); assert.deepEqual(g.last.got, [0]); assert.ok(g.play(1, 'b1')); assert.deepEqual(g.side, [0, -1, -1], 'a general belongs to the first player'); assert.equal(g.now, 2); assert.ok(g.play(2, 'c1')); assert.deepEqual(g.side, [0, 2, 1]); assert.deepEqual(g.last.got, [2, 1]); assert.equal(g.play(1, 'd1'), false, 'not his turn');
  assert.ok(g.legal(0).includes('a1a2') === false && g.legal(1).every((m) => m.length === 2 || team(g.bd[ix(m)]) === 2));
});
test('each kind of piece moves as the page says: no palace, no river, nothing in the way of 馬 and 象', () => {
  assert.deepEqual(goes({ e3: 'K' }, 'e3'), ['a3', 'b3', 'c3', 'd3', 'e1', 'e2', 'e4', 'e5', 'f3', 'g3', 'h3', 'i3']); assert.deepEqual(goes({ e3: 'a' }, 'e3'), ['d2', 'd4', 'f2', 'f4']); assert.deepEqual(goes({ e3: 'B', d2: 'p', f4: 'x' }, 'e3'), ['c1', 'c5', 'g1', 'g5']); assert.deepEqual(goes({ e3: 'n', e2: 'p', d3: 'x' }, 'e3'), ['c2', 'c4', 'd1', 'd5', 'f1', 'f5', 'g2', 'g4']); assert.deepEqual(goes({ e3: 'P' }, 'e3'), ['d3', 'e2', 'e4', 'f3']); assert.deepEqual(goes({ a1: 'p' }, 'a1'), ['a2', 'b1']);
  assert.deepEqual(goes({ a1: 'R', a3: 'r', c1: 'x' }, 'a1'), ['a2', 'a3', 'b1'], 'takes what is open, stops before what is shut'); assert.deepEqual(goes({ a1: 'c', c1: 'x', f1: 'R', a2: 'P', a5: 'r' }, 'a1'), ['b1', 'f1'], 'jumps over exactly one, open or not, and not onto its own'); assert.deepEqual(goes({ a1: 'c', c1: 'x', f1: 'x', h1: 'R' }, 'a1'), ['a2', 'a3', 'a4', 'a5', 'b1']); assert.deepEqual(goes({ a1: 'c', b1: 'R' }, 'a1'), ['a2', 'a3', 'a4', 'a5'], 'a neighbour cannot be taken');
  assert.ok(goes({ a1: 'P', a2: 'R' }, 'a1').includes('a2'), 'size does not matter'); assert.ok(!goes({ a1: 'P', a2: 'k' }, 'a1').includes('a2'), 'the black general is on the side of the red soldiers'); assert.ok(goes({ a1: 'R', a2: 'K' }, 'a1').includes('a2'), 'and the red general an enemy of the red chariots');
});
test('the moves agree with a second way of finding them, over whole games', () => {
  const slow = (bd, i) => { const p = bd[i], k = p.toLowerCase(), x = i % 9, y = (i / 9) | 0, r = []; for (let t = 0; t < 45; t++) { if (t === i) continue; const q = bd[t]; if (q === 'x' || (q && team(q) === team(p))) continue; const u = Math.abs((t % 9) - x), v = Math.abs(((t / 9) | 0) - y), line = !u || !v; let n = 0; if (line) for (let j = Math.min(i, t) + (u ? 1 : 9); j < Math.max(i, t); j += u ? 1 : 9) if (bd[j]) n++; if ({ k: line && !n, r: line && !n, c: line && (q ? n === 1 : !n), n: u * v === 2, a: u === 1 && v === 1, b: u === 2 && v === 2, p: u + v === 1 }[k]) r.push(t); } return r; };
  for (let g = 0; g < 40; g++) { const G = new Dark3Game({ till: g % 2 ? 'first' : 'last' }, 'm' + g), r = dice('r' + g); while (!G.end) { G.bd.forEach((p, i) => { if (p && p !== 'x') assert.deepEqual(reach(G.bd, i).sort((a, b) => a - b), slow(G.bd, i)); }); const l = G.legal(), caps = l.filter((m) => m[2] && G.bd[ix(m.slice(2))]), m = caps.length && r() < 0.6 ? caps[Math.floor(r() * caps.length)] : l[Math.floor(r() * l.length)]; assert.ok(G.play(G.now, m)); }
    const e = G.end; assert.equal(new Set(e.rank).size, 3); assert.equal(G.took.flat().length + G.bd.filter(Boolean).length <= 32, true); if (e.winner != null) assert.equal(e.rank[0], e.winner); const H2 = new Dark3Game(G.opts, G.seed); for (const [s, m] of G.moves) assert.ok(H2.play(s, m)); assert.deepEqual(H2.end, e); }
});
test('filling up comes first; then his pieces leave and the other two go on for the second place', () => {
  const ten = [...'KPPPPPkpp']; const g = game({ a1: 'R', a2: 'p', e5: 'p', i5: 'r', i1: 'a' }, { side: [1, 0, 2], took: [ten, ['r'], ['P']], shut: { b4: 'N', c4: 'c' } }); assert.ok(g.play(0, 'a1a2')); assert.deepEqual(g.done, [0]); assert.equal(g.end, null); assert.equal(g.bd[ix('a2')], ''); assert.equal(g.bd[ix('b4')], '', 'face down ones of his too'); assert.equal(g.bd[ix('c4')], 'x'); assert.equal(g.now, 1); assert.deepEqual(g.last.done, [0]);
  g.play(1, 'e5e4'); assert.equal(g.now, 2, 'he is not asked again'); g.play(2, 'i5e5'); g.play(1, 'e4d4'); g.play(2, 'e5e4'); g.play(1, 'd4d5'); g.play(2, 'e4e5'); g.play(1, 'd5d4'); assert.equal(g.end, null); g.play(2, 'e5d5'); g.play(1, 'd4d5'); assert.equal(g.end, null); assert.ok(g.live(2)); 
  const f = game({ a1: 'R', a2: 'p', i5: 'r' }, { side: [1, 0, 2], took: [ten, [], []], till: 'first' }); f.play(0, 'a1a2'); assert.equal(f.end.winner, 0); assert.match(f.end.why, /先吃滿 10 顆/); assert.equal(f.bd[ix('a2')], 'R', 'the board stays to look at');
});
test('losing everything: last place; taking the last piece of both others wins', () => {
  const g = game({ a1: 'K', a2: 'R', a5: 'r' }, { took: [['n'], [], []] }); g.play(0, 'a1a2'); assert.deepEqual(g.fell, [1]); assert.deepEqual(g.last.out, [1]); assert.equal(g.now, 2); g.play(2, 'a5a4'); g.play(0, 'a2a4'); assert.equal(g.end.winner, 0); assert.deepEqual(g.end.rank, [0, 2, 1]); assert.match(g.end.why, /吃光/);
  const h = game({ a1: 'R', a2: 'p', i5: 'r' }, { side: [1, 0, 2], took: [[...'KPPPPPkpp'], [], []] }); h.play(0, 'a1a2'); assert.deepEqual(h.end.rank, [0, 2, 1], 'full with the last piece of the second: the third is second'); const lone = game({ a1: 'K', a2: 'R', i5: 'r' }, { shut: { e1: 'N' } }); lone.play(0, 'a1a2'); assert.deepEqual(lone.fell, [], 'one of his still lies face down');
});
test('nobody can be stuck: who has no move is passed over, and when the board stands still the points decide', () => {
  // The only red piece is a cannon in the corner with a soldier on either side and nothing behind them.
  const g = game({ a1: 'C', a2: 'P', b1: 'P', e3: 'p', i5: 'r' }); assert.ok(g.play(0, 'e3d3')); assert.equal(g.now, 2); assert.deepEqual(g.last.skip, [1]); assert.ok(g.play(2, 'i5i4')); assert.ok(g.play(0, 'b1c1')); assert.equal(g.now, 1); assert.deepEqual(g.legal(), ['a1b1']);
  const c = game({ a1: 'K', i5: 'R', e3: 'a' }, { took: [['R'], [], ['P']] }); let k = 0; const r = dice('calm'); while (!c.end && k++ < 200) { const l = c.legal().filter((m) => !c.bd[ix(m.slice(2))]); c.play(c.now, l[Math.floor(r() * l.length)]); } assert.match(c.end.why, /比分數/); assert.ok(c.moves.length <= 3 * CALM); const p = c.end.pts; assert.deepEqual(p, [300 - 20 + 50, 300 - 50, 300 + 20]); assert.deepEqual(c.end.rank, [0, 2, 1]); assert.equal(c.limit(), 3 * CALM);
  const t = game({ a1: 'K', i5: 'R', e3: 'a' }); for (const m of ['a1a2', 'i5i4', 'e3d2', 'a2a1', 'i4i5', 'd2e3', 'a1a2', 'i5i4', 'e3d2', 'a2a1', 'i4i5', 'd2e3', 'a1a2']) t.play(t.now, m); assert.match(t.end.why, /三次/); assert.equal(t.end.winner, null, 'all have 300 points');
});
test('giving up: last place; leaving after one is done or out ends it by points', () => {
  const g = game({ a1: 'K', i5: 'R', e3: 'a' }, { took: [['R'], [], []] }); g.give(0); assert.deepEqual(g.end.rank, [2, 1, 0]); assert.equal(g.end.winner, 2); const h = game({ a1: 'K', a2: 'R', a5: 'r', e5: 'P' }); h.play(0, 'a1a2'); h.give(1); assert.deepEqual(h.end.rank, [0, 2, 1]); assert.match(h.end.why, /先結束/);
});
test('views say the same to everybody and never what lies face down', () => {
  const g = new Dark3Game({ till: 'last' }, 'v'); for (let i = 0; i < 9; i++) g.play(g.now, best(g.view(g.now), 'normal', 100, dice('v' + i)).m); const v = [0, 1, 2].map((s) => g.view(s)); for (const x of v) { const { seat, ...rest } = x; assert.deepEqual(rest, (({ seat: _, ...o }) => o)(v[0])); void seat; assert.ok(!('hidden' in x)); assert.equal(Object.values(x.left).reduce((a, b) => a + b, 0), x.bd.filter((p) => p === 'x').length); }
  assert.deepEqual(RULES.dark3.clean({ till: 'zz', n: 9 }), { till: 'last' }); assert.equal(RULES.dark3.seats({}), 3); assert.equal(label({ turned: 'a1', p: 'K' }), '翻出帥'); assert.deepEqual(movesOf(board({ a1: 'x', b1: 'P' }), 0).map(say).sort(), ['a1', 'b1b2', 'b1c1']);
});
test('the three sides differ in outline and colour', () => { const p = ['K', 'R', 'r'].map((x) => piece(x)); assert.match(p[0], /<path d="M/); assert.match(p[1], /<circle r="45"/); assert.match(p[2], /<rect/); assert.equal(new Set([0, 1, 2, -1].map((t) => sign(t))).size, 4); assert.equal(piece('p').includes('#1c7c46'), true); assert.equal(SIDE.length, 3); });
test('the computer: takes what is free, saves what is in danger, finishes when it can', () => {
  const at = (g, lv = 'hard') => best(g.view(g.now), lv, 400, () => 0.5).m; assert.equal(at(game({ a1: 'K', a4: 'r', e5: 'R', i1: 'n' })), 'a1a4'); const m = at(game({ a1: 'K', a4: 'r', e3: 'P', i2: 'N', g5: 'p' }, { side: [1, 0, 2], now: 0, shut: { c5: 'R' } }), 'max'); assert.ok(m);
  const w = game({ a1: 'R', a2: 'p', e1: 'k', i5: 'r', i3: 'P' }, { side: [1, 0, 2], took: [[...'KPPPPPpp'], [], []], till: 'first' }); w.took[0].push('p'); for (const lv of ['normal', 'hard', 'max']) { const x = at(w, lv); assert.ok(['a1a2', 'a1e1'].includes(x), `${lv} ${x}`); }
  const first = new Dark3Game({}, 'z'); assert.equal(at(first).length, 2, 'without a side all it can do is turn one over');
});
test('levels: each beats two of the level below more often than one in three', () => {
  const race = (a, b, n, cap) => { let won = 0; for (let g = 0; g < n; g++) { const me = g % 3, G = new Dark3Game({ till: 'first' }, 'l' + ((g / 3) | 0)), r = dice(a + g); while (!G.end) G.play(G.now, best(G.view(G.now), G.now === me ? a : b, 1e6, r, cap).m); if (G.end.rank[0] === me) won++; } return won / n; };
  const x = race('normal', 'easy', 36, 1500), y = race('hard', 'normal', 45, 1500); assert.ok(x > 0.5, `normal ${x}`); assert.ok(y > 0.42, `hard ${y}`);
});
test('a room: the server’s computers move, nobody else sees the seed, leaving hands the seat to a computer', () => {
  let s = newTable({ kind: 'dark3', opts: { till: 'first' }, side: 1, host: { id: 'a', name: '甲' } }); assert.equal(s.seats.indexOf(null), 0); s = stepTable(s, { t: 'start', level: 'max' }, 'a'); assert.deepEqual(s.seats.map((p) => !!p.bot), [true, false, true]); let n = 0, slow = 0;
  while (!gameOf(s).end && n++ < 400) { const G = gameOf(s), v = shown(s, 'a'); assert.equal(v.seed, undefined); assert.equal(v.moves, undefined); if (G.now === 1 && !s.seats[1].bot) { s = stepTable(s, { t: 'move', at: s.moves.length, m: best(v.view, 'easy', 50).m }, 'a'); if (n > 25) s = stepTable(s, { t: 'resign' }, 'a'); } else { const t = performance.now(); s = stepTable(s, { t: 'bot', at: s.moves.length }, ''); slow = Math.max(slow, performance.now() - t); } assert.ok(!s.error, s.error); } assert.ok(gameOf(s).end); assert.ok(shown(s, 'a').seed); assert.ok(s.seats[1].bot); console.log('  slowest move of the server’s computer:', slow.toFixed(1), 'ms');
  s = stepTable(s, { t: 'again' }, 'a'); assert.equal(s.round, 2); assert.equal(s.opts.till, 'first');
});
