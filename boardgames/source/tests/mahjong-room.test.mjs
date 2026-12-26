// Mahjong for four in a room: the rules as short strings, what each seat may see, a whole match from hand to hand, and the real server code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { until, client, wire, rooms } from './cloud.mjs';
import { MAHJONG, MahjongGame, read, write, cleanTai } from '../../js/mahjong/rules.js';
import { legal, view as local } from '../../js/mahjong/game.js';
import { decide } from '../../js/mahjong/mind.js';
import { dice } from '../../js/mahjong/tiles.js';

const seed = (n) => String(n).padStart(32, '0'), auto = (G, r) => { const i = G.due()[Math.floor(r.next() * G.due().length)], m = MAHJONG.bot(G.view(i), 'normal'); assert.ok(G.play(i, m), `${i} ${m}: ${G.why(i, m)}`); };
test('moves are short strings that read back as they were written', () => {
  const v = { phase: 'claim', last: { id: 77 } }, w = { phase: 'play', drawn: 9 }; for (const [m, at, t] of [[{ a: 'discard', id: 5 }, w, 'd5'], [{ a: 'discard', id: 5, ready: true }, w, 'r5'], [{ a: 'win' }, w, 'w9'], [{ a: 'win' }, v, 'w77'], [{ a: 'pass' }, v, 'x77'], [{ a: 'pon' }, v, 'p77'], [{ a: 'kan' }, v, 'k77'], [{ a: 'chi', k: 7 }, v, 'c7.77'], [{ a: 'hid', k: 3 }, w, 'h3'], [{ a: 'add', k: 33 }, w, 'a33']]) { assert.equal(write(m, at), t); assert.equal(read(t).a, m.a); }
  for (const t of ['', 'd', 'z5', 'd5x', 'd-1', 'c7', 'constructor', 'd1234', 'c7.', '{"a":"win"}']) assert.equal(read(t), null, t);
});
test('settings from outside: only known patterns, whole numbers, one round or four', () => { assert.deepEqual(MAHJONG.clean({ rounds: 9, tai: { allTriplets: 6, pinghu: 2, nope: 4, selfDraw: 'x', closed: -1, __proto__: { a: 1 } }, scores: [99, 0, 0, 0], dealer: 2 }), { rounds: 1, tai: { allTriplets: 6 } }); assert.equal(MAHJONG.clean({ rounds: '4' }).rounds, 4); assert.deepEqual(cleanTai(null), {}); });
test('forty hands by computers, from hand to hand: points add up, the dealer goes on, the same moves give the same hand', () => {
  const r = dice(11); let opts = MAHJONG.clean({ rounds: 1 }), matches = 0; for (let n = 0; n < 40; n++) {
    const G = new MahjongGame(opts, seed(n)); while (!G.end) auto(G, r); assert.equal(G.s.scores.reduce((a, b) => a + b), 0); const again = new MahjongGame(opts, seed(n)); for (const [i, m] of G.moves) assert.ok(again.play(i, m)); assert.deepEqual(again.s, G.s); assert.ok(G.moves.length < 400);
    const o = MAHJONG.next(opts, G); assert.equal(o.rounds, 1); if (G.end.last) { matches++; assert.equal(o.scores, undefined); } else { assert.deepEqual(o.scores, G.s.scores); assert.equal(o.dealer, G.end.winner == null || G.end.winner === G.s.dealer ? G.s.dealer : (G.s.dealer + 1) % 4); assert.equal(o.no, G.s.no); } opts = o;
  } assert.ok(matches >= 3, 'matches ' + matches);
});
test('what a seat is told does not depend on tiles it cannot see', () => {
  const r = dice(5); let looked = 0; for (let n = 0; n < 12; n++) { const G = new MahjongGame({ rounds: 1, tai: {} }, seed(500 + n)); while (!G.end) { auto(G, r); if (G.end || r.next() < 0.6) continue; const { s } = G;
    for (let me = 0; me < 4; me++) { const before = JSON.stringify(G.view(me)), keep = { hands: s.hands, wall: s.wall, ask: s.ask, said: s.said, passed: s.passed, melds: s.melds, drawn: s.drawn }; // Deal the others' tiles, the wall and their hidden kongs anew. Who is asked about a discard changes with that, so ask others at random.
      const pool = [...s.wall, ...s.hands.flatMap((h, i) => (i === me ? [] : h))].sort(() => r.next() - 0.5); s.hands = s.hands.map((h, i) => (i === me ? h : h.map(() => pool.pop()))); s.wall = pool; if (s.phase === 'claim' || s.phase === 'rob') { const mine = { ask: s.ask[me], said: s.said[me] }; s.ask = {}; s.said = {}; for (let i = 0; i < 4; i++) if (i !== me && i !== s.last.seat && r.next() < 0.5) s.ask[i] = { pon: true }; if (mine.ask) s.ask[me] = mine.ask; if (mine.said) s.said[me] = mine.said; }
      s.passed = s.passed.map((p, i) => (i === me ? p : r.next() < 0.5)); if (s.drawn != null && s.turn !== me) s.drawn = s.hands[s.turn][0]; assert.equal(JSON.stringify(G.view(me)), before, 'seat ' + me); Object.assign(s, keep); looked++; } } } assert.ok(looked > 500, 'looked ' + looked);
});
test('a late answer never touches the next tile, and nobody can do what is not theirs', () => {
  const r = dice(3); let late = 0; for (let n = 0; n < 30; n++) { const G = new MahjongGame({ rounds: 1, tai: {} }, seed(900 + n)); let old = null; while (!G.end) { if (old) for (let i = 0; i < 4; i++) for (const m of [`p${old}`, `x${old}`, `k${old}`, `w${old}`]) if (G.s.last?.id !== old && G.s.drawn !== old) { assert.ok(!G.due().includes(i) || G.why(i, m), m); late++; }
    const t = G.s.turn; if (G.s.phase === 'play') { const other = (t + 1) % 4; assert.ok(!G.play(other, 'd' + G.s.hands[other][0])); assert.ok(G.why(t, 'd' + G.s.hands[other][0])); } old = G.s.last?.id ?? null; auto(G, r); } } assert.ok(late > 1000);
});
/* ---------- the server ---------- */
const secrets = (S) => { const all = wire.join('\n'); assert.ok(!/"wall"|"waiting"|"ask"|"said"/.test(all)); return all; };
test('four people through the server: a whole hand, only their own tiles on the wire, the next hand keeps the points', async () => {
  const S = [], C = ['1', '2', '3', '4'].map(client), code = await C[0].create({ kind: 'mahjong', opts: { rounds: 1, tai: { allTriplets: 5 } }, side: 0 }, { name: '甲' }); wire.length = 0; const R = []; for (let i = 0; i < 4; i++) { R.push(await C[i].open(code, { name: '甲乙丙丁'[i] }, (s, on) => { S[i] = s; void on; })); if (i < 3) assert.equal(S[i].started, false); }
  await until(() => S.every((s) => s?.started), 'the start'); assert.deepEqual(S.map((s) => s.my), [0, 1, 2, 3]); assert.equal(S[0].opts.tai.allTriplets, 5); const room = [...rooms.values()].at(-1), full = async () => (await room.ctx.storage.get('s'));
  const hands = S.map((s) => s.view.hand); assert.equal(new Set(hands.flat()).size, hands.flat().length); let n = 0; while (!S[0].view.end && n < 500) { const i = S.findIndex((s) => s.view.legal); assert.ok(i >= 0, 'nobody can go on'); const at = S[i].view.moves; await R[i].act({ t: 'move', m: write(decide(S[i].view, 'normal'), S[i].view) }); await until(() => S.every((s) => s.view.moves > at), 'move ' + at); n++; } assert.ok(S[0].view.end);
  // Until the end nobody was sent what others hold.
  for (const line of wire.slice(0, -8)) { const d = JSON.parse(line), v = d.s?.view; if (v && !v.end) { assert.equal(v.hands, null); assert.ok(!v.log.some((e) => e.e === 'draw')); for (const l of v.melds) for (const m of l) if (m.t === 'hid') assert.ok(m.ids.length === 0 || v.melds[v.seat].includes(m)); } if (v && !v.end) assert.equal(d.s.seed, undefined); }
  const scores = S[0].view.scores; assert.equal(S[2].view.hands.length, 4); const s0 = await full(); assert.equal(s0.moves.length, n); for (const r of R) await r.act({ t: 'again' }); await until(() => S.every((s) => s.round === 2), 'the next hand'); if (!s0.opts.last) assert.deepEqual(S[1].view.scores, S[1].opts.scores ? scores : [0, 0, 0, 0]); assert.equal(S[0].view.moves, 0); assert.equal(S[0].view.end, null); R.forEach((r) => r.leave());
});
test('two people and two computers: the server plays the empty seats, and takes over for someone whose line is gone', async () => {
  MAHJONG.pace = 1; const S = [], on = [], A = client('5'), B = client('6'), code = await A.create({ kind: 'mahjong', opts: {}, side: 0 }, { name: '甲' }), a = await A.open(code, { name: '甲' }, (s, o) => { S[0] = s; if (o) on[0] = o; }), b = await B.open(code, { name: '乙' }, (s, o) => { S[1] = s; if (o) on[1] = o; }); await assert.rejects(b.act({ t: 'start' }), /開房間的人/); await a.act({ t: 'start', level: 'easy' }); await until(() => S[0].started && S[1].started, 'the start'); assert.deepEqual(S[0].seats.map((p) => p.bot || ''), ['', '', 'easy', 'easy']);
  const play = async (who, r) => { const v = S[who].view, at = v.moves; if (!v.legal) return; await r.act({ t: 'move', m: write(decide(v, 'normal'), v) }).catch((e) => assert.match(e.message, /還沒輪到|過了/)); await until(() => S[who].view.moves > at, 'my move'); };
  for (let i = 0; i < 4000 && !S[0].view.end && S[0].view.moves < 40; i++) { await play(0, a); await play(1, b); await new Promise((r) => setTimeout(r, 1)); } assert.ok(S[0].view.moves >= 40 || S[0].view.end); b.leave(); await until(() => on[0]?.[1] === false, 'the line going'); if (!S[0].view.end) { await a.act({ t: 'sub', seat: 1 }); assert.equal(S[0].seats[1].bot, 'normal'); }
  for (let i = 0; i < 8000 && !S[0].view.end; i++) { await play(0, a); await new Promise((r) => setTimeout(r, 1)); } assert.ok(S[0].view.end, 'the hand ends with one person'); await a.act({ t: 'again' }); await until(() => S[0].round === 2, 'the next hand starts without waiting for the computers'); const b2 = await B.open(code, { name: '乙' }, (s) => (S[1] = s)); assert.equal(S[1].seats[1].bot, undefined, 'back in the seat'); assert.equal(S[1].my, 1); assert.equal(S[1].view.hand.length >= 16, true); a.leave(); b2.leave(); secrets(S);
});
