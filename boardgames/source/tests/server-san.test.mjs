// 三國棋 through the real server code: two people and a computer that one of the people's devices thinks for, to the end; leaving and coming back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { until, client } from './cloud.mjs';
import { best } from '../../js/san/mind.js';
test('two people and one computer play 三國棋 to the end, everybody sees the same board', async () => {
  const S = [], C = ['1', '2'].map(client), code = await C[0].create({ kind: 'san', opts: {}, side: 0 }, { name: '甲' }), R = []; for (const [i, c] of C.entries()) R.push(await c.open(code, { name: '甲乙'[i] }, (s) => (S[i] = s)));
  assert.equal(S[0].started, false); await R[0].act({ t: 'start', level: 'easy' }); await until(() => S.every((s) => s.started), 'the start'); assert.ok(S[0].seats[2].bot); assert.deepEqual(S.map((s) => s.my), [0, 1]); await assert.rejects(R[1].act({ t: 'move', at: 0, m: '1-2' }), /還沒輪到/); await assert.rejects(R[0].act({ t: 'move', at: 0, m: '0-134' }), /不能這樣走/);
  let k = 0; while (!S[0].view.end && k < 700) { const v = S[0].view, s = v.due[0], who = s === 2 ? 0 : s, m = best({ ...v, seat: s }, 'normal', 20, () => 0.5).m; await R[who].act({ t: 'move', at: k, m, ...(s === 2 && { seat: 2 }) }); k++; await until(() => S.every((x) => x.view.moves === k), 'move ' + k); assert.deepEqual(S[0].view.bd, S[1].view.bd); if (k === 9) { await R[1].act({ t: 'resign' }); await until(() => S[0].seats[1].bot, 'the computer taking over'); R[1].leave(); R[1] = await C[1].open(code, { name: '乙' }, (x) => (S[1] = x)); await until(() => !S[0].seats[1].bot, 'coming back'); } }
  assert.ok(S[0].view.end, 'ended after ' + k); assert.deepEqual(S[0].ended, S[1].ended); assert.equal(S[1].moves.length, k); for (const r of R) r.leave();
});
test('three people fill the room and the fourth is refused', async () => {
  const C = [...'456'].map(client), code = await C[0].create({ kind: 'san', opts: {} }, { name: 'a' }), S = [], R = []; for (const [i, c] of C.entries()) R.push(await c.open(code, { name: 'p' + i }, (s) => (S[i] = s))); await until(() => S.every((s) => s.started), 'the start'); await assert.rejects(client('a').open(code, {}, () => {}), /已經開始/); for (let k = 0; k < 6; k++) { const s = k % 3, who = S.findIndex((x) => x.my === s); await R[who].act({ t: 'move', at: k, m: best({ ...S[who].view, seat: s }, 'normal', 20).m }); await until(() => S.every((x) => x.view.moves === k + 1), 'move'); } for (const r of R) r.leave();
});
