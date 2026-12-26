// 跳棋 through the real server code: three people and a computer that one of the people's devices thinks for, whole game; six seats; leaving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { until, client } from './cloud.mjs';
import { best } from '../../js/star/mind.js';
test('three people and one computer play 跳棋 to the end, everybody sees the same board', async () => {
  const S = [], C = ['1', '2', '3'].map(client), code = await C[0].create({ kind: 'star', opts: { n: 4, till: 'first' }, side: 0 }, { name: '甲' }), R = [];
  for (const [i, c] of C.entries()) R.push(await c.open(code, { name: '甲乙丙'[i] }, (s) => (S[i] = s))); assert.equal(S[0].started, false); await assert.rejects(R[1].act({ t: 'start', level: 'easy' }), /開房間的人/); await R[0].act({ t: 'start', level: 'easy' }); await until(() => S.every((s) => s.started), 'the start'); assert.ok(S[0].seats[3].bot); assert.deepEqual(S.map((s) => s.my), [0, 1, 2]);
  await assert.rejects(R[1].act({ t: 'move', at: 0, m: '1-2' }), /還沒輪到/); let k = 0;
  while (!S[0].view.end && k < 1200) { const v = S[0].view, s = v.due[0], who = s === 3 ? 0 : s, m = best({ ...v, seat: s }, 'normal', 5).m; await R[who].act({ t: 'move', at: k, m, ...(s === 3 && { seat: 3 }) }); k++; await until(() => S.every((x) => x.view.moves === k), 'move ' + k); assert.deepEqual(S[1].view.bd, S[2].view.bd); if (k === 9) { await R[2].act({ t: 'resign' }); await until(() => S[0].seats[2].bot, 'the computer taking over'); const old = R[2]; old.leave(); R[2] = await C[2].open(code, { name: '丙' }, (x) => (S[2] = x)); await until(() => !S[0].seats[2].bot, 'coming back'); } }
  assert.ok(S[0].view.end, 'ended after ' + k); assert.deepEqual(S[0].ended, S[2].ended); assert.equal(S[2].moves.length, k); for (const r of R) r.leave();
});
test('six seats fill up and the seventh is refused', async () => {
  const C = [...'456789'].map(client), code = await C[0].create({ kind: 'star', opts: { n: 6 } }, { name: 'a' }), S = [], R = []; for (const [i, c] of C.entries()) R.push(await c.open(code, { name: 'p' + i }, (s) => (S[i] = s))); await until(() => S.every((s) => s.started), 'the start'); await assert.rejects(client('a').open(code, {}, () => {}), /已經開始/); for (let k = 0; k < 6; k++) { await R[k].act({ t: 'move', at: k, m: best({ ...S[k].view, seat: k }, 'normal', 5).m }); await until(() => S.every((x) => x.view.moves === k + 1), 'move'); } for (const r of R) r.leave();
});
