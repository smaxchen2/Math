// The mahjong screens in the real page: menu, table, claims, results, lessons, the scoring page, leaving and coming back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { $, $$, act, press, tick, text, errors, debug, home } from './page.mjs';
import { legal, view } from '../../js/mahjong/game.js';
import { decide } from '../../js/mahjong/mind.js';
import { dice } from '../../js/mahjong/tiles.js';
import { PALETTE } from '../../js/mahjong/art.js';
import { rim } from '../../js/mahjong/style.js';

// The page's clock can be moved on, because buttons ignore presses in their first moment. Its timers run at once.
// The same tiles every time; SEED=n deals others.
const luck = dice(+(process.env.SEED || 1)); Math.random = () => luck.next();
const clock = performance.now.bind(performance); let skip = 0; performance.now = () => clock() + skip;
const wait = () => { skip += 1000; }, quick = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => quick(f, Math.min(ms || 0, 1), ...a);
const go = (g, x = '') => { wait(); press(`[data-do="mj"][data-go="${g}"]${x}`); }, state = async () => (await debug.mahjong()).state;
const until = async (f) => { for (let i = 0; i < 4000; i++) { if (await f()) return; await tick(1); } throw new Error('waited in vain: ' + text().slice(0, 200)); };

// Waits for my turn, and lets every claim on the way go.
const myTurn = (s) => until(() => { const o = legal(s, 0); if (o && !o.play) { go('pass'); if ($('[data-go=reallypass]')) go('reallypass'); } return o?.play; });

test('the way in, the menu and its choices', async () => {
  home(); act('mahjong'); await until(() => $('.mj-three')); assert.ok($('[data-go=begin]')); assert.equal($$('.mj-three button').length, 3);
  go('set', '[data-v="4"]'); assert.equal(debug.prefs().mj.rounds, 4); go('set', '[data-v="1"]'); go('set', '[data-v=hard]'); assert.equal(debug.prefs().mj.level, 'hard'); go('set', '[data-v=easy]');
});
test('the scoring page changes a number, keeps it and puts it back', () => {
  go('tai'); go('step', '[data-v=allTriplets][data-n="1"]'); go('step', '[data-v=allTriplets][data-n="1"]'); assert.equal(debug.prefs().mj.tai.allTriplets, 6);
  go('step', '[data-v=declared][data-n="-1"]'); assert.ok(text().includes('不算')); go('taireset'); assert.deepEqual(debug.prefs().mj.tai, {}); act('back'); assert.ok($('[data-go=begin]'));
});
test('lessons open from the menu, every part of them', () => {
  go('learn'); for (const v of ['play', 'wait', 'tai', 'rules']) { go('lesson', `[data-v=${v}]`); assert.ok($('.mj-learn').textContent.length > 200, v); } assert.ok(text().includes('平胡')); act('shut');
});
test('a tile takes two presses; the first only lifts it, and another can still be chosen', async () => {
  go('begin'); const { G } = await state(), s = G.s; await myTurn(s); const ids = $$('[data-go=tile]').map((e) => e.dataset.v), up = () => $('[data-go=tile][aria-pressed=true]').dataset.v, n = s.throws[0]; assert.ok(ids.length >= 14);
  go('tile', `[data-v="${ids[2]}"]`); assert.equal(up(), ids[2]); go('tile', `[data-v="${ids[4]}"]`); assert.equal(up(), ids[4]); press(`[data-go=tile][data-v="${ids[4]}"]`); assert.equal(s.throws[0], n, 'a double tap does not throw'); go('tile', `[data-v="${ids[4]}"]`); assert.equal(s.throws[0], n + 1);
});
test('buttons do nothing in the first moment after they appear', async () => {
  const { G } = await state(); await myTurn(G.s); const n = G.s.throws[0]; go('tile', `[data-v="${$('[data-go=tile]').dataset.v}"]`); press('[data-go=throw]'); assert.equal(G.s.throws[0], n); go('throw'); assert.equal(G.s.throws[0], n + 1);
});
test('lessons during a hand stop the clock and leave the hand alone', async () => {
  const { G } = await state(); await myTurn(G.s); go('learn'); const before = JSON.stringify(G.s); for (let i = 0; i < 40; i++) await tick(1); assert.equal(JSON.stringify(G.s), before); act('shut'); assert.ok($('.mj-table'));
});
// The size of the window, which the page asks its root for.
const size = (w, h) => { const a = $('#app'); for (const [k, v] of [['clientWidth', w], ['clientHeight', h]]) Object.defineProperty(a, k, { configurable: true, get: () => v }); globalThis.window.dispatchEvent(new globalThis.window.Event('resize')); };
test('an upright phone shows the table on its side, and it can be put upright', async () => {
  const root = document.documentElement, { G } = await state(), hand = G.s.hands[0].length; size(430, 740); assert.ok($('.mj.wide.turned')); assert.ok(root.classList.contains('mj-turned')); assert.equal($('.mj-table').getAttribute('width'), '740'); assert.equal($('.mj-table').getAttribute('height'), '430'); assert.equal($$('.mj-table [data-go=who]').length, 3); assert.ok($('.mj-table [data-do=back]')); assert.ok(!$('.bar'));
  go('turn'); assert.ok(!$('.mj.wide')); assert.ok($('.bar [data-go=turn]')); assert.ok(!root.classList.contains('mj-turned')); assert.equal(debug.prefs().mj.turn, false); assert.equal(G.s.hands[0].length, hand); await myTurn(G.s); const id = $('[data-go=tile]').dataset.v; go('tile', `[data-v="${id}"]`); go('throw'); assert.ok($('.mj-table')); go('turn'); assert.ok($('.mj.turned'));
  size(740, 380); assert.ok($('.mj.wide:not(.turned)')); assert.ok(!root.classList.contains('mj-turned')); assert.ok(!$('[data-go=turn]'), 'a phone held sideways needs no button'); size(820, 1180); assert.ok(!$('.mj.wide'), 'a tablet stays as it is held'); assert.ok(!$('[data-go=turn]')); size(1180, 745); assert.ok($('.mj.wide')); assert.ok(!root.classList.contains('mj-low')); size(430, 740); go('more'); go('set', '[data-name=turn][data-v=false]'); assert.ok(!$('.mj.wide')); go('set', '[data-name=turn][data-v=true]'); assert.ok($('.mj.turned')); go('set', '[data-name=sound][data-v=false]'); assert.equal(debug.prefs().sound, false); go('set', '[data-name=sound][data-v=true]'); act('shut');
  act('back'); assert.ok(!root.classList.contains('mj-turned')); assert.ok(!root.classList.contains('mj-low')); go('resume'); assert.ok(root.classList.contains('mj-turned'));
});
test('leaving and coming back goes on with the same hand', async () => {
  const { G } = await state(), hand = G.s.hands[0].join(); act('back'); assert.ok(text().includes('接著打')); go('resume'); const again = (await state()).G; assert.equal(again.s.hands[0].join(), hand); assert.equal(again.s.no, G.s.no);
});
test('a whole game with every button, to the final standings', async () => {
  const seen = new Set(), { G } = await state(); let hands = 0;
  for (let i = 0; i < 20000 && !text().includes('再打一場'); i++) {
    const s = G.s;
    if ($('.mj-sheet')) {
      if ($('.mj-sheet [data-go=next]')) {
        hands++; if (s.result.type === 'win') { seen.add('won by ' + (s.result.winner ? 'others' : 'me')); const more = s.result.winner === s.dealer ? 1 + (s.streak ? 1 : 0) : 0; assert.equal($$('.mj-tais button').length, s.result.items.length + more); if ($('.mj-tais button')) { press('.mj-tais button'); assert.ok($('[data-go=result]')); go('result'); } } else seen.add('draw');
        go('next'); if (!text().includes('再打一場')) go('turn'); // the other way up for every hand
      } else if ($('.mj-sheet [data-go=win]')) go('win');
      await tick(0); continue;
    }
    const o = legal(s, 0); if (!o || (s.ready[0] && o.play && !o.win && !o.hid.length && !o.add.length)) { await tick(0); continue; } const m = decide(view(s, 0), 'normal'); seen.add(m.a);
    if (m.a === 'discard') { go('tile', `[data-v="${m.id}"]`); if ($('[data-go=waits]')) { go('waits'); assert.ok($('.mj-wait')); act('shut'); seen.add('waits'); } if (m.ready) seen.add('ready'); go(m.ready ? 'ready' : 'throw'); }
    else if (m.a === 'chi') { if (o.chi.length > 1) { go('askchi'); seen.add('askchi'); } go('chi', `[data-v="${m.k}"]`); } else if (m.a === 'hid' || m.a === 'add') go(m.a, `[data-v="${m.k}"]`); else go(m.a);
  }
  assert.ok(text().includes('再打一場'), 'stuck: ' + JSON.stringify([G.s.phase, G.s.turn, legal(G.s, 0)]) + text().slice(0, 300)); assert.ok(hands >= 4); for (const a of ['discard', 'chi', 'pon']) assert.ok(seen.has(a), a + ' never came up'); go('menu'); assert.ok(!text().includes('接著打')); console.log('hands', hands, [...seen].join(', '));
});
test('the first screen has the card, and both looks draw', async () => {
  act('back'); assert.ok($('[data-do=mahjong]')); act('looks'); act('theme', '[data-v=idol]'); home(); act('mahjong'); await until(() => $('[data-go=begin]')); go('begin'); assert.ok($('.mj-table').outerHTML.includes('img/')); act('back'); act('back');
});
test('beside the camera of a phone held sideways the page has the colour of the table, only while the table is open', async () => {
  const bare = () => { assert.ok(!$('main.mj')); }, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), far = (a, b) => Math.max(...rgb(a).map((x, i) => Math.abs(x - rgb(b)[i]))); home(); bare(); act('mahjong'); await until(() => $('[data-go=begin]')); bare(); go('tai'); bare(); act('back'); go($('[data-go=resume]') ? 'resume' : 'begin'); assert.ok($('#app > main.mj'), text().slice(0, 200)); go('learn'); assert.ok($('body .sheet')); act('shut'); assert.ok(!$('.sheet')); act('back'); bare(); act('back'); bare();
  const css = [...document.querySelectorAll('style')].map((e) => e.textContent).join('\n'); for (const [look, p] of Object.entries(PALETTE)) {
    const [, open] = css.match(new RegExp(`\\.theme-${look} body:has\\(main\\.mj\\) \\{ background: (#[0-9a-f]{6}); \\}`)), [, dim] = css.match(new RegExp(`\\.theme-${look} body:has\\(main\\.mj\\):has\\(\\.sheet\\) \\{ background: (#[0-9a-f]{6}); \\}`)); assert.equal(open, rim(p)); assert.ok(far(open, p.felt[1]) <= 12, look); assert.ok(rgb(dim).every((x, i) => x < rgb(open)[i]), look);
  }
});
test('nothing went wrong on the way', () => assert.deepEqual(errors, []));
