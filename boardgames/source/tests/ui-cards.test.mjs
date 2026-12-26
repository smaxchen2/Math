// The real screens of the card games 大老二 and 十三支: whole hands by taps, points carried on, records, rooms.
import test from 'node:test';
import assert from 'node:assert/strict';
import { errors, debug, tick, $, $$, press, act } from './page.mjs';
import { read } from '../../js/cards/deck.js';
import { best } from '../../js/big2/mind.js';
import { best as lay13 } from '../../js/thirteen/mind.js';
import { special, fault, split } from '../../js/thirteen/rules.js';
import { DbRooms } from '../../js/rooms.js';
globalThis.Worker = class { postMessage({ id, v, level }) { setTimeout(() => this.onmessage({ data: { id, r: best(v, level === 'max' ? 'hard' : level, 20) } }), 0); } };
for (const k of ['big2', 'thirteen']) (await import(`../../js/${k}/ui.js`)).def.pace = 20;
const T = await debug.tables(), st = () => T.state, go = (g, x = '') => press(`[data-do=tb][data-go="${g}"]${x}`), set = (n, v) => go('set', `[data-name=${n}][data-v="${v}"]`), ctx = () => st().P?.ctx, home = () => { while (!$('.home')) act('back'); }, tell = () => $('.tell').textContent;
const open = async (k) => { home(); press(`.card[data-kind=${k}]`); await tick(5); }, until = async (f, what) => { for (let i = 0; i < 400; i++) { if (f()) return; await tick(20); } throw new Error('waited in vain for ' + what); }, fast = () => { if (st().P.M) st().P.M.pace = 1; };
const pick = (c) => go('pick', `[data-v="${c}"]`), up = () => $$('.pc[aria-pressed=true]').length;
// One turn of 大老二 by taps.
const turn = () => { const v = ctx().view, m = best(v, 'normal').m; if (m === '-') { go('pass'); return; } assert.ok($('[data-go=play]').disabled); for (const c of read(m)) pick(c); assert.equal(up(), read(m).length); assert.match(tell(), /按「出牌」/); go('play'); };

test('大老二 against the computer: picking, wrong picks are explained, a whole hand, the points go on to the next', async () => {
  await open('big2'); assert.match($('.page').textContent, /打幾局/); assert.ok(!/錢|賭|籌碼|元/.test($('.page').textContent)); set('mode', 'ai'); set('of', '4'); set('level', 'easy'); go('begin'); fast(); assert.equal($$('.tb-seat').length, 3); assert.equal($$('.b2-hand .pc').length, 13); let n = 0;
  while (!ctx().view.end) { await until(() => ctx().can || ctx().view.end, 'my turn'); if (ctx().view.end) break; if (n === 0) { const v = ctx().view, h = v.hand, odd = h.find((c) => c >> 2 !== h[0] >> 2); pick(h[0]); pick(odd); assert.match(tell(), /不是一對/); assert.ok($('[data-go=play]').disabled); pick(h[0]); pick(odd); assert.equal(up(), 0); go('hint'); await until(() => up() || $('.toast')?.textContent, 'the hint'); ctx().u.sel = []; ctx().paint(); } turn(); fast(); n++; assert.ok(n < 60); }
  assert.equal($$('.b2-left').length, 4); const e = ctx().view.end; assert.equal(e.got.reduce((a, b) => a + b, 0), 0); await until(() => $('#layer h2'), 'the result'); assert.equal($$('#layer .tb-score span').length, 4); assert.match($('#layer').textContent, /下一局/); go('again', ''); assert.equal(st().P.M.G.opts.hand, 2); assert.deepEqual(st().P.M.G.opts.sum, e.sum); fast(); assert.equal(st().P.M.G.now, e.winner); assert.match($('.me').textContent, /分/);
  go('give'); assert.match($('#layer').textContent, /要結束嗎/); go('reallygive'); assert.ok($('.set')); go('mine'); assert.match($('.list').textContent, /第 1 局/); go('open'); go('next'); assert.match($('.note').textContent, /第 1 步/); assert.ok($$('.b2-hand .pc').length > 0); home();
});
test('大老二 watching four computers to the end', async () => { await open('big2'); set('mode', 'watch'); set('of', '1'); go('begin'); fast(); await until(() => { fast(); return ctx().view.end; }, 'the end'); assert.match(tell(), /先把牌出完/); await until(() => $('#layer h2'), 'the result'); assert.match($('#layer').textContent, /再來一場/); act('shut'); home(); });
test('十三支: swapping, sorting, laying out by itself, wrong order cannot go out, a whole hand and the next', async () => {
  await open('thirteen'); set('mode', 'ai'); set('level', 'easy'); go('begin'); assert.equal($$('.t13-row').length, 3); assert.equal($$('.t13-row .pc').length, 13); const v = ctx().view, all = () => $$('.t13-row .pc').map((b) => +b.dataset.v), before = all(); pick(before[0]); assert.equal(up(), 1); pick(before[12]); assert.equal(up(), 0); assert.equal(all()[0], before[12]); assert.equal(all()[12], before[0]); assert.deepEqual(all().sort((a, b) => a - b), v.hand.slice().sort((a, b) => a - b)); assert.equal($('[data-go=done]').disabled, !!fault(split(all())));
  if (!special(v.hand)) { go('order'); go('order'); } go('auto13'); assert.ok(!$('[data-go=done]').disabled); const one = all().join(); go('auto13'); assert.notEqual(all().join(), one); go('auto13'); go('done'); assert.ok(ctx().view.ready[0]); assert.ok(!$('.t13-row button')); fast(); await until(() => ctx().view.end, 'the others'); assert.equal($$('.t13-one').length, 4); const e = ctx().view.end; await until(() => $('#layer h2'), 'the result'); go('again'); assert.equal(st().P.M.G.opts.hand, 2); assert.deepEqual(st().P.M.G.opts.sum, e.sum); assert.equal($$('.t13-row .pc').length, 13); home(); go; await open('thirteen'); go('mine'); assert.match($('.list').textContent, /第 1 局/); home();
});
const docs = new Map(), subs = new Map();
const doc = (p) => ({
  get: async () => { const v = docs.get(p); return { exists: !!v, data: () => structuredClone(v), metadata: { fromCache: false } }; },
  set: async (v) => { docs.set(p, structuredClone(v)); for (const f of subs.get(p) || []) setTimeout(() => f({ exists: true, data: () => structuredClone(docs.get(p)), metadata: {} }), 0); },
  onSnapshot: (f) => { const l = subs.get(p) || subs.set(p, new Set()).get(p); l.add(f); return () => l.delete(f); },
});
const join = async (kind) => { debug.net.rooms = new DbRooms({ doc }); const B = new DbRooms({ doc }); B.id = 'bbb'; await open(kind); set('mode', 'net'); set('of', '4'); go('host'); await tick(30); const code = $('.code').textContent; assert.equal($$('.tb-wait > div').length, 4); const o = {}; o.b = await B.open(code, { name: '小明', hero: 'lvbu' }, (x) => (o.s = x)); await tick(20); go('fill'); await tick(30); assert.equal(o.s.started, true); assert.equal(o.s.view.seat, 1); return o; };
test('大老二 in a room: two people and two computers, a whole hand, then the next one', async () => {
  const o = await join('big2'); let n = 0; while (!o.s.view.end) { await until(() => o.s.view.end || (st().P.s.view.moves === o.s.view.moves && (ctx().can || o.s.view.due[0] === 1)), 'a turn'); if (o.s.view.end) break; const k = o.s.view.moves; if (ctx().can) turn(); else await o.b.act({ t: 'move', at: k, m: best(o.s.view, 'normal').m }); await until(() => o.s.view.moves > k, 'the move'); assert.equal(o.s.view.hands === undefined, !o.s.view.end); assert.ok(n++ < 80); }
  await until(() => $('#layer h2'), 'the result'); const e = o.s.view.end; go('again'); await tick(30); assert.equal(o.s.round, 1); await o.b.act({ t: 'again' }); await until(() => o.s.round === 2 && ctx()?.view.no === 2, 'the next hand'); assert.deepEqual(o.s.view.sum, e.sum); o.b.leave(); home();
});
test('十三支 in a room: both lay out at the same time', async () => {
  const o = await join('thirteen'); await o.b.act({ t: 'move', at: 0, m: lay13(o.s.view, 'max').m }); await tick(20); assert.match($('.foe').textContent, /小明排好了/); assert.equal(o.s.view.laid, undefined); go('auto13'); go('done'); await until(() => o.s.view.end, 'the computers'); assert.equal($$('.t13-one').length, 4); await until(() => $('#layer h2'), 'the result'); act('shut'); o.b.leave(); home();
});
test('nothing failed in the background', () => assert.deepEqual(errors, []));
