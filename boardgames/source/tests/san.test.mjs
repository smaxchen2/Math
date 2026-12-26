// 三國棋: the board with three halves, every kind of piece, falling, taking over an army, draws, the computer players, and rooms for three.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { at, half, left, right, NEAR, kind, from, owner, piece, setup, reach, movesOf, attackers, generalOf, label, SanGame } from '../../js/san/rules.js';
import { PLACE, W, H, spotOf } from '../../js/san/place.js';
import { best } from '../../js/san/mind.js';
import { dice } from '../../js/table/game.js';
import { newTable, stepTable, shown, gameOf, botDue } from '../../js/table/room.js';
import { bundle } from '../tools/build-minds.mjs';
const board = (...l) => { const b = Array(135).fill(0); for (const [s, r, f, k, h, o = h] of l) b[at(s, r, f)] = piece(k, h, o); return b; }, G = 0, GUARD = 1, ELE = 2, CAR = 3, HOR = 4, CAN = 5, SOL = 6;
const game = (bd, now = 0, alive = [true, true, true]) => { const g = new SanGame({ n: 3 }); g.bd = bd; g.now = now; g.alive = alive; alive.forEach((a, s) => a || g.fell.push(s)); g.seen.clear(); g.note(); return g; };
const goes = (b, s, r, f) => reach(b, at(s, r, f)).sort((x, y) => x - y), sorted = (...l) => l.map((x) => at(...x)).sort((x, y) => x - y);

// A second way to find the moves, written on its own: someone walks over the board with a heading (0 up to the river, 1 right, 2 down, 3 left, as seen in the half they are in).
const step = ([s, r, f], h) => {
  if (h === 1) return f < 8 ? [[s, r, f + 1, 1]] : []; if (h === 3) return f > 0 ? [[s, r, f - 1, 3]] : []; if (h === 2) return r > 0 ? [[s, r - 1, f, 2]] : []; if (r < 4) return [[s, r + 1, f, 0]];
  const l = []; if (f <= 4) l.push([(s + 2) % 3, 4, 8 - f, 2]); if (f >= 4) l.push([(s + 1) % 3, 4, 8 - f, 2]); return l;
};
const id = ([s, r, f]) => s * 45 + r * 9 + f, home = (p) => [(p / 45) | 0, ((p % 45) / 9) | 0, p % 9];
// A diagonal step after going on with heading h counts when it can be made both ways round: on and aside, or aside and on.
const slants = (p, h) => { const turn = (q, g) => step(q, g).map((n) => [n, q]), a = new Set(), b = new Set(); for (const q of step(p, h)) for (const side of [1, 3]) for (const [t] of turn(q, (q[3] + side) % 4)) a.add(id(t)); for (const side of [1, 3]) for (const q of step(p, (h + side) % 4)) { const on = (q[3] + (side === 1 ? 3 : 1)) % 4; for (const [t] of turn(q, on)) b.add(id(t)); } return [...a].filter((t) => b.has(t)); };
function slow(bd, p) {
  const c = bd[p], me = owner(c), k = kind(c), q = home(p), out = new Set(), free = (t) => !bd[t], add = (t) => { if (free(t) || owner(bd[t]) !== me) out.add(t); }, inside = ([, r, f]) => r < 3 && f > 2 && f < 6;
  if (k === G) { for (const h of [0, 1, 2, 3]) for (const n of step(q, h)) if (n[0] === q[0] && inside(n)) add(id(n)); }
  else if (k === GUARD) { for (const a of [-1, 1]) for (const b of [-1, 1]) { const n = [q[0], q[1] + a, q[2] + b]; if (n[1] >= 0 && inside(n)) add(id(n)); } }
  else if (k === ELE) { for (const a of [-1, 1]) for (const b of [-1, 1]) { const n = [q[0], q[1] + 2 * a, q[2] + 2 * b]; if (n[1] >= 0 && n[1] < 5 && n[2] >= 0 && n[2] < 9 && free(id([q[0], q[1] + a, q[2] + b]))) add(id(n)); } }
  else if (k === HOR) { for (const h of [0, 1, 2, 3]) for (const leg of step(q, h)) if (free(id(leg))) for (const t of slants(leg, leg[3])) add(t); }
  else if (k === SOL) { const away = q[0] !== from(c); for (const h of away ? [1, 2, 3] : [0]) for (const n of step(q, h)) add(id(n)); }
  else { const walk = (w, h, over) => { for (const n of step(w, h)) { const t = id(n); if (free(t)) { if (!over) out.add(t); walk(n, n[3], over); } else if (k === CAR || over) add(t); else walk(n, n[3], true); } }; for (const h of [0, 1, 2, 3]) walk(q, h, false); }
  return [...out].sort((a, b) => a - b);
}
const slowSafe = (bd, a, b) => { const n = bd.slice(), me = owner(n[a]); n[b] = n[a]; n[a] = 0; const g = generalOf(n, me); if (g < 0) return true; if (n.some((c, p) => c && owner(c) !== me && slow(n, p).includes(g))) return false; const open = (w, h) => step(w, h).some((x) => { const c = n[id(x)]; return c ? kind(c) === G && owner(c) !== me : open(x, x[3]); }); return ![0, 1, 2, 3].some((h) => open(home(g), h)); };

test('135 points, every neighbour the other way round too, the middle file leads to both others', () => {
  NEAR.forEach((l, p) => { assert.equal(new Set(l).size, l.length); l.forEach((q) => assert.ok(NEAR[q].includes(p))); const w = [0, 1, 2, 3].flatMap((h) => step(home(p), h).map(id)).sort((a, b) => a - b); assert.deepEqual([...l].sort((a, b) => a - b), w); });
  assert.deepEqual(goes(board([0, 4, 4, SOL, 0]), 0, 4, 4), sorted([1, 4, 4], [2, 4, 4])); assert.deepEqual(goes(board([0, 4, 2, SOL, 0]), 0, 4, 2), sorted([2, 4, 6])); assert.deepEqual(goes(board([0, 4, 7, SOL, 0]), 0, 4, 7), sorted([1, 4, 1])); assert.equal(left(0), 2); assert.equal(right(0), 1);
});
test('the drawing: every point has its own place on the picture, none closer than two pieces need', () => {
  assert.equal(PLACE.length, 270); let near = 1e9; for (let p = 0; p < 135; p++) { const [x, y] = spotOf(p, 0); assert.ok(Math.abs(x) <= W / 2 - 29 && Math.abs(y) <= H / 2 - 29, `${p} at ${x} ${y}`); for (let q = 0; q < p; q++) near = Math.min(near, Math.hypot(x - spotOf(q, 0)[0], y - spotOf(q, 0)[1])); } assert.ok(near >= 51, 'closest ' + near);
  for (let s = 0; s < 3; s++) assert.deepEqual(spotOf(at(s, 0, 4), s), spotOf(at(0, 0, 4), 0), 'one\'s own general is at the bottom');
});
test('the beginning: 16 pieces each, 蜀 moves first, the same number of moves for everyone, 帥 and 將 behind their own pieces', () => {
  const b = setup(); for (const s of [0, 1, 2]) { assert.equal(b.filter((c) => c && owner(c) === s).length, 16); assert.equal(movesOf(b, s).length, movesOf(b, 0).length); assert.equal(attackers(b, generalOf(b, s), s).length, 0); } const g = new SanGame({ n: 3 }); assert.deepEqual(g.due(), [0]); assert.equal(label(b[at(0, 0, 4)]), '帥'); assert.equal(label(b[at(1, 0, 4)]), '將'); assert.match(g.why(0, `${at(1, 3, 0)}-${at(1, 4, 0)}`), /不是你的棋/); assert.match(g.why(0, 'x'), /看不懂/);
});
test('each kind of piece: legs, eyes, the palace, over the river', () => {
  assert.equal(goes(board([0, 1, 1, HOR, 0]), 0, 1, 1).length, 4); assert.deepEqual(goes(board([0, 1, 1, HOR, 0], [0, 2, 1, SOL, 0]), 0, 1, 1), sorted([0, 0, 3], [0, 2, 3])); assert.deepEqual(goes(board([0, 4, 1, HOR, 0]), 0, 4, 1), sorted([0, 2, 0], [0, 2, 2], [0, 3, 3], [2, 4, 5], [2, 3, 6], [2, 3, 8]));
  assert.deepEqual(goes(board([0, 0, 2, ELE, 0]), 0, 0, 2), sorted([0, 2, 0], [0, 2, 4])); assert.deepEqual(goes(board([0, 0, 2, ELE, 0], [0, 1, 1, CAR, 1]), 0, 0, 2), sorted([0, 2, 4])); assert.equal(goes(board([0, 2, 4, ELE, 0]), 0, 2, 4).length, 4); assert.ok(goes(board([0, 4, 2, ELE, 0]), 0, 4, 2).every((p) => half(p) === 0));
  assert.deepEqual(goes(board([0, 0, 3, GUARD, 0]), 0, 0, 3), sorted([0, 1, 4])); assert.equal(goes(board([0, 1, 4, GUARD, 0]), 0, 1, 4).length, 4); assert.equal(goes(board([0, 2, 4, G, 0]), 0, 2, 4).length, 3);
  assert.equal(goes(board([0, 0, 4, CAR, 0]), 0, 0, 4).length, 8 + 4 + 5 + 5, 'the middle file goes on into both other halves'); assert.equal(goes(board([0, 0, 0, CAR, 0]), 0, 0, 0).length, 8 + 9);
  const c = board([0, 2, 4, CAN, 0], [0, 4, 4, SOL, 0], [1, 0, 4, G, 1], [2, 0, 4, G, 2]), r = goes(c, 0, 2, 4); assert.ok(r.includes(at(1, 0, 4)) && r.includes(at(2, 0, 4)), 'one screen for both ways on'); assert.ok(!r.includes(at(1, 4, 4))); assert.deepEqual(attackers(c, at(1, 0, 4), 1).sort(), [0, 2]);
  assert.equal(goes(board([1, 2, 2, SOL, 0]), 1, 2, 2).length, 3); assert.equal(goes(board([1, 0, 0, SOL, 0]), 1, 0, 0).length, 1); assert.equal(goes(board([1, 2, 2, SOL, 1]), 1, 2, 2).length, 1);
});
test('generals may not look at each other, whichever way the middle file goes', () => {
  const b = board([0, 0, 4, G, 0], [1, 0, 4, G, 1], [2, 0, 4, G, 2], [0, 2, 4, SOL, 0], [2, 2, 4, SOL, 2]); assert.equal(attackers(b, at(0, 0, 4), 0).length, 0); const g = game(b, 2); assert.ok(g.why(2, `${at(2, 2, 4)}-${at(2, 3, 4)}`) === ''); const l = board([0, 0, 4, G, 0], [1, 0, 4, G, 1], [2, 0, 4, G, 2], [0, 2, 4, CAR, 0], [2, 2, 4, SOL, 2]); assert.match(game(l, 0).why(0, `${at(0, 2, 4)}-${at(0, 2, 0)}`), /自己的將帥/); assert.equal(game(l, 0).why(0, `${at(0, 2, 4)}-${at(1, 3, 4)}`), '');
});
test('the same moves as the second way to work them out, in 36 games at random', () => {
  let seen = 0, legal = 0; for (let k = 0; k < 36; k++) { const g = new SanGame({ n: 3 }), r = dice('s' + k); for (let j = 0; j < 150 && !g.end; j++) { for (let p = 0; p < 135; p++) if (g.bd[p]) { const a = reach(g.bd, p).sort((x, y) => x - y); assert.deepEqual(a, slow(g.bd, p), `game ${k} move ${j}: ${label(g.bd[p])} on ${home(p)}`); seen += a.length; } const l = movesOf(g.bd, g.now); if (j % 3 === 0) { const all = []; for (let p = 0; p < 135; p++) if (g.bd[p] && owner(g.bd[p]) === g.now) for (const t of slow(g.bd, p)) if (slowSafe(g.bd, p, t)) all.push([p, t]); const flat = (x) => x.map((m) => m.join('-')).sort(); assert.deepEqual(flat(l), flat(all)); legal += all.length; } const takes = l.filter(([, b]) => g.bd[b]), from2 = takes.length && r() < 0.5 ? takes : l, m = from2[Math.floor(r() * from2.length)]; if (g.why(g.now, m.join('-'))) break; assert.ok(g.play(g.now, m.join('-'))); } } assert.ok(seen > 200000 && legal > 20000, `${seen} ${legal}`);
});
test('taking a general, or leaving somebody without a move: out, and the army changes hands', () => {
  // 蜀 checks 吳; 魏 comes first and may take the general of 吳 itself.
  const a = game(board([0, 0, 5, G, 0], [1, 0, 4, G, 1], [2, 0, 5, G, 2], [2, 2, 0, CAR, 0], [2, 1, 8, HOR, 2], [0, 3, 0, SOL, 2], [2, 0, 0, CAR, 1], [2, 3, 3, CAN, 2])); assert.equal(attackers(a.bd, at(2, 0, 5), 2).join(), '1'); a.now = 1; assert.ok(a.play(1, `${at(2, 0, 0)}-${at(2, 0, 5)}`)); assert.deepEqual(a.alive, [true, true, false]); assert.deepEqual(a.last.out, [{ seat: 2, by: 1 }]); assert.equal(owner(a.bd[at(2, 1, 8)]), 1); assert.equal(from(a.bd[at(2, 1, 8)]), 2); assert.equal(generalOf(a.bd, 2), -1); assert.equal(a.now, 0); assert.equal(a.view(0).army[1], 9 + 4 + 1 + 4.5);
  assert.deepEqual(goes(a.bd, 0, 3, 0), sorted([0, 2, 0], [0, 3, 1]), 'a soldier keeps the way it faced');
  // Two chariots close in: no move left for 魏.
  const m = game(board([0, 0, 5, G, 0], [1, 0, 4, G, 1], [2, 0, 5, G, 2], [1, 1, 0, CAR, 0], [1, 3, 8, CAR, 0], [1, 4, 1, SOL, 1])); assert.ok(m.play(0, `${at(1, 3, 8)}-${at(1, 0, 8)}`)); assert.deepEqual(m.alive, [true, false, true]); assert.deepEqual(m.last.out, [{ seat: 1, by: 0 }]); assert.equal(m.now, 2); assert.equal(owner(m.bd[at(1, 4, 1)]), 0);
  // No check, but no move either: whoever moved last gets the army.
  const s = game(board([0, 0, 5, G, 0], [1, 0, 4, G, 1], [2, 0, 5, G, 2], [1, 1, 0, CAR, 0], [1, 3, 3, CAR, 0], [1, 4, 6, CAR, 2]), 2); assert.equal(movesOf(s.bd, 1).length > 0, true); assert.ok(s.play(2, `${at(1, 4, 6)}-${at(1, 4, 5)}`)); assert.equal(s.alive[1], true); assert.equal(s.now, 0); assert.equal(movesOf(s.bd, 1).length, 0); assert.deepEqual(attackers(s.bd, at(1, 0, 4), 1), []); assert.ok(s.play(0, `${at(1, 3, 3)}-${at(1, 2, 3)}`)); assert.equal(s.alive[1], false); assert.deepEqual(s.last.out, [{ seat: 1, by: 0 }]);
});
test('the last one standing wins; the ranking runs from there back to the first who fell', () => {
  const g = game(board([0, 0, 5, G, 0], [2, 0, 5, G, 2], [2, 1, 0, CAR, 0], [2, 3, 8, CAR, 0]), 0, [true, false, true]); assert.ok(g.play(0, `${at(2, 3, 8)}-${at(2, 0, 8)}`)); assert.equal(g.end.winner, 0); assert.deepEqual(g.end.rank, [0, 2, 1]); assert.match(g.end.why, /都出局/);
});
test('three times the same position is a draw, checking for ever is not allowed, 90 quiet moves end the game', () => {
  const quiet = () => board([0, 0, 5, G, 0], [1, 0, 4, G, 1], [2, 0, 5, G, 2], [0, 1, 0, CAR, 0], [1, 1, 0, CAR, 1], [2, 1, 0, CAR, 2]), there = [[0, `${at(0, 1, 0)}-${at(0, 1, 1)}`], [1, `${at(1, 1, 0)}-${at(1, 1, 1)}`], [2, `${at(2, 1, 0)}-${at(2, 1, 1)}`]], back = there.map(([s, m]) => [s, m.split('-').reverse().join('-')]);
  const g = game(quiet()); for (const [s, m] of [...there, ...back, ...there, ...back.slice(0, 2)]) assert.ok(g.play(s, m)); assert.ok(g.view(2).tie.includes(back[2][1])); assert.ok(g.play(...back[2])); assert.equal(g.end.winner, null); assert.match(g.end.why, /出現三次/);
  const h = game(quiet()); h.by = 0; h.alive[1] = false; h.fell = [1]; h.bd = h.bd.map((c) => (c && owner(c) === 1 ? (kind(c) === G ? 0 : piece(kind(c), 1, 0)) : c)); h.seen.clear(); h.note(); for (const [s, m] of [there[0], there[2], back[0], back[2], there[0], there[2], back[0], back[2]]) assert.ok(h.play(s, m)); assert.equal(h.end.winner, 0, 'the one who brought a player down wins the draw');
});
test('a check that would come for the third time is refused as long as there is another move', () => {
  // 蜀 checks from rank to rank, 吳 steps aside and back, 魏 waits.
  const c = game(board([0, 0, 5, G, 0], [1, 0, 4, G, 1], [2, 0, 5, G, 2], [2, 1, 0, CAR, 0], [1, 1, 0, CAR, 1])), S = [[0, [2, 1, 0], [2, 0, 0]], [1, [1, 1, 0], [1, 1, 1]], [2, [2, 0, 5], [2, 1, 5]], [0, [2, 0, 0], [2, 1, 0]], [1, [1, 1, 1], [1, 1, 0]], [2, [2, 1, 5], [2, 0, 5]]].map(([s, a, b]) => [s, `${at(...a)}-${at(...b)}`]); let i = 0, no = ''; while (i < 30 && !c.end) { const [s, m] = S[i % 6]; no = c.why(s, m); if (no) break; c.play(s, m); i++; } assert.match(no, /不能一直將軍/); assert.equal(i, 12); assert.equal(c.now, 0); assert.ok(c.view(0).ban.length); assert.ok(c.play(0, `${at(0, 0, 5)}-${at(0, 1, 5)}`)); assert.equal(c.end, null);
  const q = game(board([0, 0, 5, G, 0], [1, 0, 4, G, 1], [2, 0, 5, G, 2], [0, 1, 0, CAR, 0], [1, 1, 0, CAR, 1], [2, 1, 0, CAR, 2])), r = dice('calm'); while (!q.end) { const l = movesOf(q.bd, q.now).filter(([a, b]) => !q.bd[b] && !q.third([a, b])), m = l[Math.floor(r() * l.length)]; q.play(q.now, m.join('-')); if (q.last.took) q.calm = 0; assert.ok(q.moves.length < 400); } assert.ok(q.calm === 90 ? /90 步/.test(q.end.why) : true, q.end.why);
});
test('giving up: the stronger of the others wins; the others go on without someone who is out', () => {
  const g = new SanGame({ n: 3 }); g.bd[at(1, 0, 0)] = 0; g.give(0); assert.equal(g.end.winner, 2); assert.deepEqual(g.end.rank, [2, 1, 0]);
  const o = game(board([0, 0, 5, G, 0], [2, 0, 5, G, 2], [2, 1, 0, CAR, 0]), 0, [true, false, true]); o.give(1); assert.equal(o.end.winner, 0);
});
test('whole games between the computer players, played back and taken back', () => {
  let ended = 0; for (const [k, lv] of [['a', 'easy'], ['b', 'normal'], ['c', 'normal']]) { const g = new SanGame({ n: 3 }), r = dice(k); while (!g.end && g.moves.length < 700) { const m = best(g.view(g.now), lv, 60, r).m; assert.equal(g.why(g.now, m), '', m); assert.ok(g.play(g.now, m)); } if (g.end) { ended++; assert.equal(new Set(g.end.rank).size, 3); } const h = new SanGame({ n: 3 }); for (const [s, m] of g.moves) assert.ok(h.play(s, m)); assert.deepEqual(h.view(1), g.view(1)); g.rewind(7); assert.equal(g.moves.length, 7); assert.equal(g.end, null); const f = new SanGame({ n: 3 }); for (const [s, m] of g.moves) f.play(s, m); assert.deepEqual(f.view(0), g.view(0)); } assert.equal(ended, 3);
});
test('normal beats two easy ones more often than not', () => { let w = 0; for (let k = 0; k < 9; k++) { const g = new SanGame({ n: 3 }), me = k % 3, r = dice('lv' + k); while (!g.end && g.moves.length < 700) g.play(g.now, best(g.view(g.now), g.now === me ? 'normal' : 'easy', 60, r).m); if (g.end?.winner === me) w++; } assert.ok(w >= 5, `${w} of 9`); });
test('a room for three with one computer; someone who leaves is replaced', () => {
  let s = newTable({ kind: 'san', opts: {}, side: 0, host: { id: 'a', name: '甲' } }); assert.equal(s.seats.length, 3); s = stepTable(s, { t: 'join', name: '乙' }, 'b'); assert.equal(s.started, false); s = stepTable(s, { t: 'start', level: 'normal' }, 'a'); assert.ok(s.started); const say = (a, id) => { const r = stepTable(s, a, id); assert.ok(!r.error, r.error); s = r; };
  for (let i = 0; i < 18; i++) { const g = gameOf(s), t = g.now, m = best(g.view(t), 'normal', 40).m, bot = botDue(s, g); if (bot >= 0) { assert.equal(bot, t); say({ t: 'move', seat: t, at: i, m }, 'a'); } else { const me = t === 0 ? 'a' : 'b'; assert.ok(stepTable(s, { t: 'move', at: i, m }, t === 0 ? 'b' : 'a').error); say({ t: 'move', at: i, m }, me); } }
  say({ t: 'resign' }, 'b'); assert.ok(s.seats[1].bot); assert.equal(gameOf(s).end, null); assert.equal(shown(s, 'a').view.seat, 0); assert.equal(newTable({ kind: 'san', opts: { n: 9 }, host: { id: 'a' } }).seats.length, 3);
});
test('the worker file is up to date', () => assert.equal(fs.readFileSync(new URL('../../js/workers/san.js', import.meta.url), 'utf8'), bundle('san')));
