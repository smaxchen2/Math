// The real screens for 五子棋 and 黑白棋, with a scripted opponent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { errors, debug, tick, $, $$, text, act, tapAt, start, setup, home } from './page.mjs';

// On a board this fine the first tap shows the stone and the second one plays it.
const put = (m) => { tapAt(m); tapAt(m); };

test('gomoku: rules can be chosen, two people on one device, the winning five is marked, the record is kept', async () => {
  setup('gomoku'); assert.match(text(), /自由/); assert.match(text(), /禁手/); assert.ok(!$('[data-do=famous]')); assert.ok($('[data-do=mine]')); assert.equal($$('[data-name=level]').length, 4); home();
  start('gomoku', { mode: 'two' }); for (const m of ['hh', 'hi', 'ih', 'ii', 'jh', 'ji', 'kh', 'ki', 'lh']) put(m); assert.equal(debug.match.result.why, '連成五子'); await tick(560); assert.match($('#layer').textContent, /黑方勝：連成五子/); act('shut'); assert.ok($$('.over circle').length >= 5);
  act('review'); act('jump', '[data-v="9"]'); assert.match($('.note').textContent, /第 9 手　L8/); home(); setup('gomoku'); act('mine'); assert.equal($$('.item').length, 1); act('back'); home();
});
test('gomoku: black is told why a point is closed, the points are marked, and the choice is remembered', () => {
  start('gomoku', { mode: 'two', rule: 'renju' }); for (const m of ['fh', 'aa', 'gh', 'oo', 'hf', 'ao', 'hg', 'oa']) put(m); assert.ok($$('.under path').length >= 1, 'a cross on the board'); tapAt('hh'); assert.equal(debug.match.g.moves.length, 8); assert.match($('.toast').textContent, /禁手/); act('menu'); assert.match($('#layer').textContent, /三三/); act('shut'); home(); setup('gomoku'); assert.equal($('[data-name=rule][data-v=renju]').getAttribute('aria-pressed'), 'true'); home();
});
test('gomoku against the computer: it answers, taking back takes both moves', async () => {
  debug.movers.engine = async (g) => ({ move: g.legal()[0] }); start('gomoku', { mode: 'ai', level: 'normal', side: '0', rule: 'free' }); assert.match(text(), /趙雲/); tapAt('hh'); assert.equal(debug.match.g.moves.length, 0); assert.ok($('[data-do=drop]')); act('drop'); await tick(420); assert.equal(debug.match.g.moves.length, 2); assert.ok($('[data-do=undo]')); assert.ok(!$('.acts [data-do=flip]')); act('undo'); assert.equal(debug.match.g.moves.length, 0); home();
});
test('reversi: only closing moves work, the count shows, a side with nowhere to play passes by itself', async () => {
  start('othello', { mode: 'two' }); assert.equal($$('.over circle').length, 4, 'four places to start'); tapAt('a1'); assert.match($('.toast').textContent, /夾不到/); tapAt('f5'); assert.deepEqual(debug.match.g.moves, ['f5']); assert.match($('.play').textContent, /4 子/); assert.match($('.play').textContent, /1 子/); assert.equal($$('.men .cell').length, 5); home();
  let seen = 0; for (let k = 1; k < 12 && !seen; k++) {
    start('othello', { mode: 'two' }); const g = debug.match.g; let seed = k * 7919, i = 0; while (!g.mustPass && !g.over && i++ < 60) { const l = g.legal(); seed = (seed * 16807) % 2147483647; tapAt(l[seed % l.length]); }
    if (g.mustPass) { seen++; const n = g.moves.length; assert.match($('.toast').textContent, /沒有地方可以下/); await tick(1400); assert.equal(g.moves[n], 'pass'); assert.match($('.tell').textContent, /換對方/); } home();
  } assert.ok(seen, 'a pass came up');
});
test('reversi: export and import', async () => {
  start('othello', { mode: 'two' }); for (const m of ['f5', 'd6', 'c3', 'd3']) tapAt(m); act('menu'); act('exportnow'); await tick(10); assert.match($('#out').value, /F5D6C3D3/); const t = $('#out').value; act('shut'); home(); setup('othello'); act('mine'); act('import'); $('#in').value = t; act('doimport'); assert.match($('.note').textContent, /開局/); assert.equal(debug.replay.rec.moves.length, 4); home();
});
test('nothing failed in the background', () => assert.deepEqual(errors, []));
