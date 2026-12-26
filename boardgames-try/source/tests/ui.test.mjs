// Drives the real screens with a scripted opponent in place of the engines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { errors, debug, read, tick, $, $$, text, press, act, tapAt, start, setup, home } from './page.mjs';

test('home shows every game and the opening picture', () => {
  for (const name of ['圍棋', '象棋', '西洋棋', '數獨']) assert.ok($$('.card b').some((b) => b.textContent === name), name);
  assert.ok($('.hero svg.scene'));
  assert.match(text(), /棋逢對手/);
});

test('xiangqi on one device: legal and illegal taps, undo, notation', () => {
  start('xiangqi', { mode: 'two' });
  tapAt('h3');
  assert.ok($$('.over circle').length > 5);
  tapAt('h5');
  assert.deepEqual(debug.match.g.moves, ['h3h5']);
  act('undo');
  assert.equal(debug.match.g.moves.length, 0);
  tapAt('b1'); tapAt('d2');
  assert.equal(debug.match.g.moves.length, 0, 'blocked horse');
  tapAt('h3'); tapAt('e3');
  assert.deepEqual(debug.match.g.moves, ['h3e3']);
  assert.match($('.tell').textContent, /炮二平五/);
  assert.match($('.tell').textContent, /黑方下/);
  assert.equal($$('.men .cell').length, 32);
  home();
});

test('chess: the opponent answers, undo, mate, replay, go on from a move', async () => {
  debug.movers.engine = async (g) => ({ move: g.legal()[0] });
  start('chess', { mode: 'ai', level: 'hard', side: '0' });
  assert.match(text(), /關羽/);
  tapAt('e2'); tapAt('e4');
  await tick(420);
  assert.equal(debug.match.g.moves.length, 2);
  act('undo');
  assert.equal(debug.match.g.moves.length, 0);
  home();
  start('chess', { mode: 'two' });
  for (const [a, b] of [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6'], ['h5', 'f7']]) { tapAt(a); tapAt(b); }
  assert.equal(debug.match.result.why, '將死');
  await tick(560);
  assert.match($('#layer').textContent, /白方勝：將死/);
  act('review');
  assert.match($('.note').textContent, /開局/);
  act('jump', '[data-v="7"]');
  assert.match($('.note').textContent, /Qxf7#/);
  act('prev');
  assert.equal(debug.replay.i, 6);
  act('fork');
  assert.match($('.bar').textContent, /從這裡接著下/);
  act('set', '[data-name=mode][data-v=two]');
  act('begin');
  assert.equal(debug.match.g.moves.length, 6);
  home(); assert.match(text(), /接著下上一盤西洋棋/); setup('go'); assert.ok(!$('[data-do=resume]')); home(); setup('chess'); assert.match($('[data-do=resume]').textContent, /下了 6 手/);
  act('mine'); assert.match($('.bar').textContent, /我的西洋棋棋譜/);
  assert.ok($$('.item').length >= 1); act('back'); assert.match($('.bar').textContent, /^西洋棋$/);
  home(); setup('go'); act('mine'); const go = $$('.item').length; assert.ok(go || /還沒有圍棋棋譜。下完一盤圍棋/.test(text()));
  home();
});

test('chess promotion asks which piece', () => {
  setup('chess'); act('mine'); act('import');
  $('#in').value = '[SetUp "1"]\n[FEN "7k/P7/8/8/8/8/8/K7 w - - 0 1"]\n\n*';
  act('doimport'); act('fork');
  act('set', '[data-name=mode][data-v=two]');
  act('begin');
  tapAt('a7'); tapAt('a8');
  assert.equal($$('#layer [data-do=promo]').length, 4);
  act('promo', '[data-v=a7a8n]');
  assert.deepEqual(debug.match.g.moves, ['a7a8n']);
  home();
});

test('resigning, and playing again swaps sides', async () => {
  start('xiangqi', { mode: 'ai', level: 'easy', side: '0' });
  act('resign'); act('yesresign');
  assert.equal(debug.match.result.winner, 1);
  await tick(560);
  act('again');
  assert.equal(debug.match.players[0].type, 'engine');
  await tick(420);
  assert.equal(debug.match.g.moves.length, 1);
  home();
});

test('go: no-liberty move refused, two passes, dead stones, count', async () => {
  debug.movers.dead = async (g) => new Set([g.i('aa')]);
  start('go', { mode: 'two', size: 9 });
  for (const m of ['ab', 'ii', 'ba']) tapAt(m);
  tapAt('aa');
  assert.match(text(), /沒有氣/);
  assert.equal(debug.match.g.moves.length, 3);
  act('undo');
  tapAt('bb'); tapAt('aa');
  assert.equal(debug.match.g.moves.length, 4);
  act('pass'); act('pass');
  assert.ok(debug.match.g.counting);
  await tick(20);
  assert.match($('.tell').textContent, /黑 .*白/);
  tapAt('aa');
  act('count');
  assert.ok(debug.match.result.sgf);
  await tick(560);
  assert.match($('#layer').textContent, /勝：贏/);
  act('shut');
  home();
});

test('computer against computer runs by itself', async () => {
  let n = 0;
  debug.movers.engine = async (g) => { n++; const l = g.legal(); return { move: l[(n * 7) % l.length] }; };
  start('xiangqi', { mode: 'watch' });
  debug.match.pace = 1;
  for (let i = 0; i < 300 && n <= 5; i++) await tick(10);
  assert.ok(n > 5, String(n));
  act('stop');
  home();
});

test('a failed engine says so and can be retried; an unfinished game can be resumed', async () => {
  let bad = true;
  debug.movers.engine = async (g) => { if (bad) throw new Error('x'); return { move: g.legal()[0] }; };
  start('chess', { mode: 'ai', level: 'easy', side: '1' });
  await tick(30);
  assert.match($('.tell').textContent, /沒有回應/);
  bad = false;
  act('retry');
  await tick(420);
  assert.equal(debug.match.g.moves.length, 1);
  home();
  act('resume');
  assert.equal(debug.match.g.moves.length, 1);
  home();
});

test('famous games: all open and step to the end', async () => {
  let seen = 0;
  for (const k of ['go', 'xiangqi', 'chess']) {
    setup(k); act('famous'); await tick(20); assert.ok(!$('[data-do=fkind]'));
    const c = $$('.item .open').length;
    for (let i = 0; i < c; i++) {
      press($$('.item .open')[i]);
      const r = debug.replay; assert.equal(r.rec.kind, k);
      act('jump', `[data-v="${Math.min(10, r.rec.moves.length)}"]`);
      while (r.i < r.rec.moves.length) act('next');
      act('first');
      assert.equal(r.i, 0);
      act('back');
      seen++;
    }
    act('back'); assert.ok($('[data-name=mode]'), 'back on the page of that game'); home();
  }
  assert.equal(seen, 21);
  home();
});

test('exported text reads back; a bad import explains itself; a record can be removed', async () => {
  setup('xiangqi'); act('famous');
  await tick(5);
  press($$('.item .open')[0]);
  const rec = debug.replay.rec;
  act('export');
  await tick(5);
  assert.deepEqual(read($('#out').value).moves, rec.moves);
  act('shut'); home();
  setup('chess'); act('mine'); const before = $$('.item').length; act('import');
  $('#in').value = '1. e4 e5 2. Ke3';
  act('doimport');
  assert.match($('#inerr').textContent, /第 3 步/);
  $('#in').value = '1. 炮二平五 炮8平5';
  act('doimport'); assert.match($('#layer').textContent, /這是一份象棋棋譜.*從首頁進「象棋」，按「我的棋譜」/); assert.equal($$('.item').length, before, 'not in the chess list'); act('seeother');
  assert.equal(debug.replay.rec.moves.length, 2);
  act('back'); assert.match($('.bar').textContent, /我的象棋棋譜/);
  const n = $$('.item').length;
  act('drop'); act('yesdrop');
  assert.equal($$('.item').length, n - 1); assert.match($('.bar').textContent, /我的象棋棋譜/);
  home();
});

test('nothing failed in the background', () => assert.deepEqual(errors, []));
