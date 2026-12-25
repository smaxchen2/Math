// Rooms and language model players, without a screen: the shared logic, the shared-storage transport, the prompts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newRoom, step } from '../../js/room-logic.js';
import { loadFish } from '../../js/rules-fish.js';
import { newGame } from '../../js/records.js';
import { facts, prompt, answer, choose } from '../../js/llm.js';
await loadFish({ wasmBinary: fs.readFileSync(new URL('../../vendor/ffish/ffish.wasm', import.meta.url)) });
const room = (o = {}) => step(newRoom({ kind: 'xiangqi', side: 0, host: { id: 'A', name: '甲' }, ...o }), { t: 'join', name: '乙' }, 'B');
const mv = (s, m, id) => step(s, { t: 'move', ply: s.moves.length, m }, id);

test('seats: two players, a third is refused, coming back keeps the seat', () => {
  const s = room(); assert.deepEqual(s.seats.map((p) => p.id), ['A', 'B']);
  assert.match(step(s, { t: 'join' }, 'C').error, /兩個人/); assert.equal(step(s, { t: 'join' }, 'B'), s);
  assert.match(mv(s, 'h3e3', 'C').error, /不在/); assert.equal(room({ side: 1 }).seats[1].id, 'A');
  assert.match(mv(newRoom({ kind: 'chess', side: 0, host: { id: 'A' } }), 'e2e4', 'A').error, /等對手/);
  assert.ok(newRoom({ kind: 'go', size: 11, host: { id: 'A' } }).error); assert.ok(newRoom({ kind: 'x', host: { id: 'A' } }).error);
});
test('turns: only the player to move, only on the current position, only move-shaped text', () => {
  const s = room(); assert.match(mv(s, 'h8e8', 'B').error, /還沒輪到/); const t = mv(s, 'h3e3', 'A'); assert.deepEqual(t.moves, ['h3e3']); assert.deepEqual(s.moves, []);
  assert.match(mv(t, 'b3e3', 'A').error, /還沒輪到/); assert.match(step(t, { t: 'move', ply: 0, m: 'h8e8' }, 'B').error, /已經更新/);
  for (const bad of ['<b>', '', null, 5, 'z9z9', 'h3e3e3']) assert.ok(mv(s, bad, 'A').error, String(bad));
});
test('undo, draw, resign, play again', () => {
  let s = mv(mv(room(), 'h3e3', 'A'), 'h10g8', 'B'); assert.match(step(room(), { t: 'ask', what: 'undo' }, 'B').error, /還沒下過/);
  let u = step(step(s, { t: 'ask', what: 'undo' }, 'A'), { t: 'answer', yes: true }, 'B'); assert.deepEqual(u.moves, []);
  u = step(step(s, { t: 'ask', what: 'undo' }, 'B'), { t: 'answer', yes: true }, 'A'); assert.deepEqual(u.moves, ['h3e3']);
  const q = step(s, { t: 'ask', what: 'draw' }, 'A'); assert.equal(step(q, { t: 'answer', yes: true }, 'A'), q, 'you cannot answer yourself');
  const n = step(q, { t: 'answer', yes: false }, 'B'); assert.equal(n.ended, null); assert.deepEqual(n.said, { to: 0, n: n.n });
  assert.equal(step(q, { t: 'answer', yes: true }, 'B').ended.winner, null); assert.equal(step(q, { t: 'ask', what: 'draw' }, 'B').ended.winner, null, 'both asked');
  s = step(s, { t: 'resign' }, 'A'); assert.equal(s.ended.winner, 1); assert.match(mv(s, 'h1g3', 'A').error, /結束/);
  s = step(step(s, { t: 'ask', what: 'again' }, 'B'), { t: 'answer', yes: true }, 'A'); assert.deepEqual([s.round, s.moves.length, s.ended, s.seats[0].id], [2, 0, null, 'B']);
});
test('go: two passes stop play, dead stones need both to agree, playing on', () => {
  let s = room({ kind: 'go', size: 9 }); s = mv(s, 'cc', 'A'); s = mv(s, 'pass', 'B'); s = mv(s, 'pass', 'A'); assert.match(mv(s, 'dd', 'B').error, /數子/);
  assert.equal(step(s, { t: 'count' }, 'A'), s, 'nothing marked yet'); assert.ok(step(s, { t: 'dead', list: [99] }, 'A').error);
  s = step(step(s, { t: 'dead', list: [20, 20] }, 'A'), { t: 'count' }, 'A'); assert.deepEqual([s.dead, s.ok], [[20], [0]]); const c = step(s, { t: 'dead', list: [] }, 'B'); assert.deepEqual(c.ok, [], 'a change asks again');
  assert.deepEqual(step(s, { t: 'count' }, 'B').ok, [0, 1]); assert.deepEqual(step(s, { t: 'goon' }, 'B').moves, ['cc']);
});
test('text from the other side is cleaned and cut', () => { const s = room({ host: { id: 'A', name: '<img src=x>' + 'あ'.repeat(40) } }); assert.ok(!/[<>]/.test(s.seats[0].name)); assert.ok(s.seats[0].name.length <= 16); });

test('shared storage: two devices play, a race settles on one state', async () => {
  const docs = new Map(), subs = new Map(), lag = () => new Promise((r) => setTimeout(r, 1 + Math.random() * 3));
  const db = { doc: (p) => ({ get: async () => { await lag(); const v = docs.get(p); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; }, set: async (v) => { await lag(); docs.set(p, structuredClone(v)); for (const f of subs.get(p) || []) setTimeout(() => f({ exists: true, data: () => docs.get(p), metadata: {} }), 1); }, onSnapshot: (f) => { const l = subs.get(p) || subs.set(p, new Set()).get(p); l.add(f); return () => l.delete(f); } }) };
  const { DbRooms } = await import('../../js/rooms.js'); const A = new DbRooms(db), B = new DbRooms(db), C = new DbRooms(db); A.id = 'A'; B.id = 'B'; C.id = 'C';
  const code = await A.create({ kind: 'chess', side: 0 }, { name: '甲' }); assert.match(code, /^\d{6}$/); const seen = { a: null, b: null };
  const a = await A.open(code, { name: '甲' }, (s) => (seen.a = s)), b = await B.open(code, { name: '乙' }, (s) => (seen.b = s)); await assert.rejects(C.open(code, {}, () => {}), /兩個人/); await assert.rejects(C.open('000000', {}, () => {}), /找不到/);
  const seq = ['e2e4', 'e7e5', 'g1f3', 'b8c6']; for (let i = 0; i < 4; i++) { await (i % 2 ? b : a).act({ t: 'move', ply: i, m: seq[i] }); await new Promise((r) => setTimeout(r, 8)); } assert.deepEqual(seen.a.moves, seq); assert.deepEqual(seen.b.moves, seq);
  await Promise.allSettled([a.act({ t: 'move', ply: 4, m: 'f1c4' }), b.act({ t: 'ask', what: 'draw' })]); await new Promise((r) => setTimeout(r, 30)); assert.deepEqual(seen.a, seen.b, 'both show what is stored'); a.leave(); b.leave();
});

test('questions for a model: board, side, legal moves, forbidden points', () => {
  const c = newGame('chess', {}); c.play('e2e4'); const f = facts(c, {}); assert.equal(f.side, 1); assert.equal(f.legal.length, 20); assert.deepEqual(f.history, ['e4']); const p = prompt(f); assert.match(p, /黑（小寫）/); assert.match(p, /Nf6/); assert.match(p, / 8 r n b q k b n r/);
  const x = newGame('xiangqi', {}); assert.match(prompt(facts(x, {})), /炮二平五/); assert.match(prompt(facts(x, {})), /俥傌相仕帥仕相傌俥/); assert.match(prompt(facts(x, {}), '炮五平六'), /炮五平六/);
  const g = newGame('go', { size: 9, komi: 7.5 }); for (const m of ['ab', 'ii', 'ba']) g.play(m); const q = facts(g, { size: 9, komi: 7.5 }); assert.deepEqual(q.ban, ['A9']); assert.equal(q.legal.length, 0); assert.match(prompt(q), /不行：A9/);
  assert.ok(JSON.stringify(f).length < 4000);
});
test('answers from a model: read, checked, retried, rescued', async () => {
  const c = newGame('chess', {}), x = newGame('xiangqi', {}), g = newGame('go', { size: 9, komi: 7.5 });
  assert.equal(answer('{"move":"e4","say":"佔中"}', c).move, 'e2e4'); assert.equal(answer('我想…\n```json\n{"move":"Nf3","say":"<b>好</b>"}\n```', c).move, 'g1f3'); assert.ok(!/</.test(answer('{"move":"e4","say":"<b>"}', c).say));
  assert.equal(answer('{"move":"Ke2"}', c).move, null); assert.equal(answer('炮二平五', x).move, null); assert.equal(answer('{"move":"炮二平五"}', x).move, 'h3e3');
  assert.equal(answer('{"move":"D4"}', g).move, 'df'); assert.equal(answer('{"move":"I4"}', g).move, null); assert.equal(answer('{"move":"pass"}', g).move, 'pass'); assert.equal(answer('{"move":"Z99"}', g).move, null);
  let n = 0; const r = await choose(c, {}, async (t, _, bad) => { n++; if (n === 2) assert.match(t, /Ke2/); if (n === 2) assert.equal(bad, 'Ke2'); return n < 3 ? '{"move":"Ke2"}' : '{"move":"d4","say":"好"}'; }, () => assert.fail()); assert.deepEqual(r, { move: 'd2d4', say: '好' }); assert.equal(n, 3);
  assert.equal(await choose(c, {}, async () => 'x', () => 'rescued'), 'rescued'); assert.equal(await choose(c, {}, async () => '{"move":"e4"}', () => 1, () => false), null);
});
