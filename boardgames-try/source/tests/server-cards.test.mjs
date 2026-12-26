// The card games through the real server code: whole hands with two people and two computers, and not one hidden card on the wire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { until, client, wire, rooms } from './cloud.mjs';
import { best } from '../../js/big2/mind.js';
import { best as lay13 } from '../../js/thirteen/mind.js';
import { RULES } from '../../js/table/games.js';
import { read } from '../../js/cards/deck.js';
RULES.big2.pace = RULES.thirteen.pace = 4; // the computers wait a moment in a real room
const sit = async (kind, ids, opts) => { const S = [], C = ids.map(client), code = await C[0].create({ kind, opts, side: 0 }, { name: '甲' }), R = []; for (const [i, c] of C.entries()) R.push(await c.open(code, { name: '甲乙丙丁'[i] }, (s) => (S[i] = s))); if (ids.length < 4) await R[0].act({ t: 'start', level: 'hard' }); await until(() => S.every((s) => s.started), 'the start'); return { S, R, C, code }; };
// Every message, read again: before the end a player may get their own hand and nothing else.
const clean = (kind) => { let n = 0; for (const t of wire) { const d = JSON.parse(t), v = d.s?.view; if (!v || v.kind !== kind) continue; n++; if (v.end) continue; assert.equal(d.s.seed, undefined); assert.equal(d.s.moves, undefined); assert.equal(v.hands, undefined); assert.equal(v.laid, undefined); const { hand, gone, top, last, did, mine, ...rest } = v; void hand; void gone; void top; void last; void did; void mine; assert.ok(!/cards|rows|\[(\d+,){4,}/.test(JSON.stringify(rest)), JSON.stringify(rest)); } return n; };
test('大老二 with two people and two computers of the server, two hands', async () => {
  wire.length = 0; const { S, R } = await sit('big2', ['1', '2'], { of: 4 }); assert.ok(R[0].referee); assert.deepEqual(S.map((s) => s.my), [0, 1]);
  for (let hand = 1; hand < 3; hand++) { let k = 0; while (!S[0].view.end) { await until(() => S[0].view.end || (S[0].view.due[0] < 2 && S.every((s) => s.view.moves === S[0].view.moves)), 'a turn'); if (S[0].view.end) break; const s = S[0].view.due[0], at = S[s].view.moves; if (k === 0) await assert.rejects(R[1 - s].act({ t: 'move', at, m: '-' }), /還沒輪到/); await R[s].act({ t: 'move', at, m: best(S[s].view, 'normal').m }); await until(() => S.every((x) => x.view.moves > at), 'the move'); assert.ok(k++ < 60); }
    await until(() => S.every((s) => s.view.end), 'the end'); assert.deepEqual(S[0].view.end, S[1].view.end); assert.equal(S[0].view.end.got.reduce((a, b) => a + b, 0), 0); const e = S[0].view.end; await R[0].act({ t: 'again' }); await R[1].act({ t: 'again' }); await until(() => S.every((s) => s.round === hand + 1), 'the next hand'); assert.deepEqual(S[1].view.sum, e.sum); }
  const n = clean('big2'); assert.ok(n > 40, String(n)); const kept = [...rooms.values()][0], state = await kept.ctx.storage.get('s'); assert.ok(!wire.join('').includes(state.seed)); for (const r of R) r.leave();
});
test('a player cannot play cards of somebody else', async () => { const { S, R } = await sit('big2', ['3', '4', '5', '6'], {}); const s = S[0].view.due[0], other = S[(s + 1) % 4].view.hand[0]; await assert.rejects(R[s].act({ t: 'move', at: 0, m: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[other] }), /看不懂/); assert.equal(read('A').length, 1); for (const r of R) r.leave(); });
test('十三支: four people at the same time, then two people and two computers', async () => {
  wire.length = 0; const { S, R } = await sit('thirteen', ['7', '8', '9', 'a'], { of: 1 }); await Promise.all(R.map((r, i) => r.act({ t: 'move', at: 0, m: lay13(S[i].view, 'max').m }))); await until(() => S.every((s) => s.view.end), 'the end'); assert.equal(S[3].view.laid.length, 4); assert.deepEqual(S[0].view.end, S[3].view.end); for (const r of R) r.leave();
  const x = await sit('thirteen', ['b', 'c'], { of: 4 }); await x.R[1].act({ t: 'move', at: 0, m: lay13(x.S[1].view, 'max').m }); await until(() => x.S[0].view.ready[1], 'the other one'); assert.equal(x.S[0].view.laid, undefined); await x.R[0].act({ t: 'move', at: 0, m: lay13(x.S[0].view, 'max').m }); await until(() => x.S.every((s) => s.view.end), 'the computers'); assert.ok(clean('thirteen') > 10); for (const r of x.R) r.leave();
});
