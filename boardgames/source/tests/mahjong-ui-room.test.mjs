// A mahjong room on the real page: this page on one side, a second person without a screen, and computers in the empty seats.
import test from 'node:test';
import assert from 'node:assert/strict';
import { $, $$, act, press, tick, text, errors, debug, home } from './page.mjs';
import { DbRooms } from '../../js/rooms.js';
import { HELD } from '../../js/held.js';
import { write } from '../../js/mahjong/rules.js';
import { decide } from '../../js/mahjong/mind.js';
import { dice } from '../../js/mahjong/tiles.js';

const luck = dice(+(process.env.SEED || 1)); Math.random = () => luck.next();
// The page's clock can be moved on, because buttons ignore presses in their first moment. Its timers run at once.
const clock = performance.now.bind(performance); let skip = 0; performance.now = () => clock() + skip;
const quick = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => quick(f, ms === 1200 ? 40 : Math.min(ms || 0, 2), ...a); // the wait before the counting stays longer than an answer takes
const go = (g, x = '') => { skip += 1000; press(`[data-do="mj"][data-go="${g}"]${x}`); };
const until = async (f, what) => { for (let i = 0; i < 3000; i++) { if (await f()) return; await tick(1); } throw new Error('waited in vain for ' + what + ': ' + text().slice(0, 200)); };
// One shared storage for both sides, as on the trial page.
const docs = new Map(), heard = [];
const db = { doc: (p) => ({
  get: async () => { const v = docs.get(p); return { exists: !!v, data: () => structuredClone(v), metadata: { fromCache: false } }; },
  set: async (v) => { docs.set(p, structuredClone(v)); for (const h of heard) if (h.p === p && h.on) quick(() => h.on && h.f({ exists: true, data: () => structuredClone(docs.get(p)), metadata: {} }), 0); },
  onSnapshot: (f) => { const h = { p, f, on: true }; heard.push(h); return () => { h.on = false; }; },
}) };
debug.net.rooms = new DbRooms(db); const B = new DbRooms(db); B.id = 'bbb'; let s = null, b = null, code = '', M = null;
const R = () => M.state.R, view = () => R().s.view;
// The other person answers like a computer whenever it is asked.
let busy = false; const other = async () => { if (busy || !s?.view?.legal) return; busy = true; try { await b.act({ t: 'move', m: write(decide(s.view, 'normal'), s.view) }); } catch (e) { assert.match(e.message, /還沒輪到|過了|結束/); } busy = false; };
// One step of mine, with the buttons of the page.
const mine = () => {
  const v = view(), o = v.legal; if (!o || R().n.sending) return; if ($('.mj-sheet')) act('shut'); const m = decide(v, 'normal');
  if (m.a === 'discard') { if (v.ready[v.seat] && !o.win && !o.hid.length && !o.add.length) return; if ($('[data-go=tile][aria-pressed=true]')?.dataset.v !== String(m.id)) go('tile', `[data-v="${m.id}"]`); go(m.ready ? 'ready' : 'throw'); if ($('[data-go=reallythrow]')) go('reallythrow'); }
  else if (m.a === 'chi') { if (o.chi.length > 1) go('askchi'); go('chi', `[data-v="${m.k}"]`); } else if (m.a === 'hid' || m.a === 'add') go(m.a, `[data-v="${m.k}"]`); else { go(m.a); if ($('[data-go=reallypass]')) go('reallypass'); }
};

test('the way in: choosing the room, a name, a number to pass on, the empty seats', async () => {
  home(); act('mahjong'); await until(() => $('.mj-three'), 'the menu'); M = await debug.mahjong(); go('set', '[data-name=mode][data-v=net]'); assert.ok($('#code')); assert.ok(!$('.mj-three'));
  $('#nick').value = '阿宏'; go('set', '[data-name=rounds][data-v="4"]'); assert.equal($('#nick').value, '阿宏', 'the name stays'); go('host'); await until(() => $('.code'), 'the number'); code = $('.code').textContent; assert.match(code, /^\d{6}$/); assert.equal($$('.tb-wait > div').length, 4); assert.match(text(), /不等了，跟三個電腦打/);
  b = await B.open(code, { name: '"明" onload=1&2', hero: 'lvbu' }, (x) => { s = x; }); await until(() => /剩下 2 個位子/.test(text()), 'the second person'); assert.equal(s.my, 1); assert.equal(s.opts.rounds, 4); assert.equal(s.view, null);
  go('fill'); await until(() => $('.mj-table'), 'the table'); assert.equal(R().s.my, 0); assert.equal($$('[onload]').length, 0, 'a name is never markup'); assert.ok($('.mj-table').textContent.includes('"明"'));
});
test('a whole hand with the buttons of the page, against a person and two computers', async () => {
  let n = 0; while (!view().end) { assert.ok(n++ < 6000, 'stuck at ' + JSON.stringify([view().phase, view().due, view().moves])); assert.equal(view().hands, null); mine(); await other(); await tick(1); if ($('.toast')) assert.doesNotMatch($('.toast').textContent, /看不懂|不能/); }
  // Whoever makes the last move hears of the end twice, once with everybody and once as the answer. The counting must still open.
  assert.ok(!$('.mj-sheet')); M.room(R().n, structuredClone(R().s));
  await until(() => $('.mj-sheet [data-go=next]'), 'the counting'); if (view().result.winner > 0) for (const x of $$('.mj-tais small')) assert.doesNotMatch(x.textContent, /你/, 'the words are about the winner'); assert.match($('.mj-sheet').textContent, /胡了|流局/); assert.equal($$('.mj-pay > div').length, 4); assert.ok($$('.mj-table [data-go=who]').length === 3);
});
test('the next hand waits for the other person, and the points go on', async () => {
  const { scores } = view(), { round } = R().s; go('next'); await until(() => R().s.ok.includes(0), 'my word'); await until(() => /等.*按下一局/.test($('.mj-table').textContent), 'who is still looking'); assert.equal(R().s.round, round); go('result'); assert.ok($('.mj-sheet [data-go=next]').disabled); go('look');
  await b.act({ t: 'again' }); await until(() => R().s.round === round + 1 && $('.mj-table'), 'the next hand'); assert.deepEqual(view().scores, scores); assert.ok(!$('.mj-sheet')); assert.equal(view().no, 2);
});
test('leaving, the way back from the menu and the first screen, and the same hand', async () => {
  for (let i = 0; i < 600 && view().moves < 6; i++) { mine(); await other(); await tick(1); } go('learn'); assert.ok($('.mj-learn')); act('shut'); await until(async () => { await other(); return view().legal?.play; }, 'my turn').catch(async () => { for (let i = 0; i < 600 && !view().legal?.play; i++) { mine(); await other(); await tick(1); } });
  const hand = view().hand.join(); act('back'); assert.ok($('#code')); assert.equal(M.state.R, null); assert.match(text(), new RegExp('回到房間 ' + code)); assert.ok(!document.documentElement.classList.contains('mj-turned')); act('back'); assert.match($('.again').textContent, /回到麻將房間/);
  press('[data-do=reenter]'); await until(() => $('.mj-table'), 'the table again'); assert.equal(view().hand.join(), hand);
});
test('a wrong number says so and stays on the page; the computers are still there to play', async () => {
  act('back'); $('#code').value = '１２'; go('enter'); assert.match($('.toast').textContent, /六位數字/); $('#code').value = '999999'; go('enter'); await until(() => /找不到/.test($('#say').textContent), 'the answer'); assert.ok($('#code'));
  go('set', '[data-name=mode][data-v=ai]'); assert.ok($('.mj-three')); go('begin'); assert.ok($('.mj-table')); assert.equal(M.state.R, null); act('back'); b.leave();
});
test('a copy of the site that holds the rooms back shows only the computers', async () => {
  const had = debug.prefs().mj; go('set', '[data-name=mode][data-v=net]'); assert.ok($('#code')); HELD.push('mahjong-rooms'); act('back'); act('mahjong'); await until(() => $('[data-go=begin]'), 'the menu'); assert.ok(!$('[data-name=mode]')); assert.ok(!$('#code')); assert.ok($('[data-go=begin]')); assert.ok($('.mj-three')); HELD.pop(); act('back'); act('mahjong'); await until(() => $('#code'), 'the rooms again'); assert.ok(had);
});
test('nothing went wrong on the way', () => assert.deepEqual(errors, []));
