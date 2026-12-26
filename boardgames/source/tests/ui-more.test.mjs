// The second look, two devices in one room, and language model players, on the real screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { errors, debug, tick, $, $$, text, press, act, tapAt, start, online, setup, home, w } from './page.mjs';
import { DbRooms } from '../../js/rooms.js';

const docs = new Map(), subs = new Map(), clone = (v) => structuredClone(v);
const db = { doc: (p) => ({ get: async () => { const v = docs.get(p); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; }, set: async (v) => { docs.set(p, clone(v)); for (const f of subs.get(p) || []) setTimeout(() => f({ exists: true, data: () => docs.get(p), metadata: {} }), 0); }, onSnapshot: (f) => { const l = subs.get(p) || subs.set(p, new Set()).get(p); l.add(f); return () => l.delete(f); } }) };
const fill = (sel, v) => { const e = $(sel); assert.ok(e, sel); e.value = v; };

test('switching the look: every screen redraws, a saved game keeps going with the other cast', async () => {
  debug.movers.engine = async (g) => ({ move: g.legal()[0] });
  start('chess', { mode: 'ai', level: 'hard', side: '0' }); tapAt('e2'); tapAt('e4'); await tick(420); assert.match(text(), /關羽/); home();
  act('looks'); act('theme', '[data-v=idol]'); assert.equal(document.documentElement.className, 'theme-idol'); assert.match(text(), /棋星女團/); home();
  assert.ok($('.hero svg')); act('resume'); assert.match(text(), /阿飛/); assert.ok(!/關羽/.test(text())); assert.equal(debug.match.g.moves.length, 2); home();
  for (const k of ['go', 'xiangqi']) { start(k, { mode: 'ai', level: 'max', side: '0' }); assert.match(text(), /墨墨/); home(); }
  act('looks'); act('theme', '[data-v=sanguo]'); home();
});

test('without a connection there is no button for it, and the page says so', () => { setup('go'); assert.ok(!$('[data-v=net]')); assert.match($('[data-v=watch]').textContent, /^看電腦對電腦$/); home(); assert.ok(!$('[data-do=rooms]')); window.claude = {}; online('go'); assert.match(text(), /還沒接上連線服務/); assert.ok(!$('[data-do=begin]')); act('mine'); act('back'); home(); });

test('a room: open, wait, play, ask to undo, refuse a draw, resign, play again with sides swapped', async () => {
  debug.net.rooms = new DbRooms(db); const B = new DbRooms(db); B.id = 'friend';
  online('xiangqi'); assert.ok(!$('[data-name=size]')); assert.ok(!$('[data-do=begin]')); fill('#nick', '小明'); act('set', '[data-name=side][data-v="0"]'); assert.equal($('#nick').value, '小明'); act('host'); await tick(20);
  assert.match(text(), /進「象棋」，選「連線對打」，輸入房號/); const code = $('.code').textContent; assert.match(code, /^\d{6}$/); act('back'); assert.match($('.bar').textContent, /^象棋$/); act('reenter'); await tick(20); assert.equal($('.code').textContent, code); let seen; const b = await B.open(code, { name: '<b>小華</b>' }, (s) => (seen = s)); await tick(20);
  assert.ok($('.play')); assert.match(text(), /小華/); assert.ok(!$('.play b b')); assert.equal(seen.seats[0].name, '小明');
  tapAt('h3'); tapAt('e3'); await tick(10); assert.deepEqual(seen.moves, ['h3e3']); assert.match(text(), /對方在想/);
  tapAt('b3'); assert.equal(debug.match.g.moves.length, 1, 'not my turn'); await b.act({ t: 'move', ply: 1, m: 'h10g8' }); await tick(10); assert.deepEqual(debug.match.g.moves, ['h3e3', 'h10g8']);
  act('askundo'); await tick(10); assert.ok($('[data-do=askundo]').disabled); await b.act({ t: 'answer', yes: true }); await tick(10); assert.equal(debug.match.g.moves.length, 0);
  tapAt('h1'); tapAt('g3'); await tick(10); await b.act({ t: 'ask', what: 'draw' }); await tick(10); assert.match($('#layer').textContent, /想和棋/); act('nope'); await tick(10); assert.equal(seen.ended, null);
  act('resign'); act('yesresign'); await tick(560); assert.equal(seen.ended.winner, 1); assert.match($('#layer').textContent, /再接再厲/); act('again'); await tick(10); await b.act({ t: 'answer', yes: true }); await tick(20);
  assert.equal(debug.match.players[0].type, 'remote'); assert.equal(debug.match.g.moves.length, 0); assert.equal($('#layer').textContent, '');
  await b.act({ t: 'move', ply: 0, m: 'h3e3' }); await tick(10); act('flip'); tapAt('h10'); tapAt('g8'); await tick(10); assert.deepEqual(seen.moves, ['h3e3', 'h10g8']);
  home(); assert.match($('[data-do=reenter]').textContent, new RegExp('回到象棋房間 ' + code)); act('reenter'); await tick(20); assert.deepEqual(debug.match.g.moves, ['h3e3', 'h10g8']); act('resign'); act('yesresign'); await tick(560); act('shut'); home(); assert.ok(!$('[data-do=reenter]'), 'a finished room is not offered'); b.leave();
});

test('a room of go: both mark dead stones and agree; a wrong code explains itself', async () => {
  debug.movers.dead = async () => new Set(); const B = new DbRooms(db); B.id = 'friend'; let seen; const code = await B.create({ kind: 'go', size: 9, side: 1 }, { name: '乙' }), b = await B.open(code, { name: '乙' }, (s) => (seen = s));
  online('chess'); fill('#code', '999999'); act('enter'); await tick(20); assert.match(document.body.textContent, /找不到這間房/); assert.equal($('#code').value, '999999'); assert.match($('.bar').textContent, /^西洋棋$/); fill('#code', '１２'); act('enter'); assert.match(document.body.textContent, /六位數字/);
  fill('#code', code); act('enter'); await tick(20); assert.equal(debug.match.kind, 'go', 'a room of go from the page of chess'); tapAt('ee'); await tick(10); await b.act({ t: 'move', ply: 1, m: 'aa' }); await tick(10); act('pass'); await tick(10); await b.act({ t: 'move', ply: 3, m: 'pass' }); await tick(30);
  assert.ok(debug.match.g.counting); assert.ok(Array.isArray(seen.dead)); tapAt('aa'); await tick(10); assert.deepEqual(seen.dead, seen.dead.length ? [0] : []); if (!seen.dead.length) { tapAt('aa'); await tick(10); } assert.deepEqual(seen.dead, [0]);
  act('okcount'); await tick(10); assert.ok(!debug.match.result); await b.act({ t: 'count' }); await tick(560); assert.equal(debug.match.result.winner, 0); assert.equal(seen.ended.winner, 0); assert.match($('#layer').textContent, /你贏了/); act('shut'); b.leave(); home();
});

test('the size and side chosen for a room count; a record cannot go on over the internet', async () => {
  online('go'); act('set', '[data-name=size][data-v="13"]'); act('set', '[data-name=side][data-v=r]'); act('host'); await tick(20); assert.equal(debug.room.s.opts.size, 13); assert.equal(debug.room.s.seats.filter(Boolean).length, 1); act('back'); assert.equal($('[data-name=mode][aria-pressed=true]').dataset.v, 'net'); home();
  setup('xiangqi'); act('famous'); await tick(20); press($$('.item .open')[0]); act('next'); act('fork'); assert.ok(!$('[data-v=net]')); assert.ok(!$('[data-do=famous]')); assert.ok($('[data-do=begin]')); act('back'); act('back'); act('back'); home();
});

test('Claude as opponent: asked with legal moves, wrong answers corrected, a refusal explained', async () => {
  const asked = []; let mode = 'ok';
  debug.net.sample = async (t, o) => { asked.push([t, o]); if (mode === 'no') throw { code: 'not_granted' }; if (mode === 'bad') return { text: '{"move":"Ke6"}' }; return { text: '{"move":"e5","say":"搶佔中心"}' }; };
  start('chess', { mode: 'ai', level: 'c:default', side: '0' }); assert.match(text(), /Claude・平衡/); tapAt('e2'); tapAt('e4'); await tick(420);
  assert.deepEqual(debug.match.g.moves, ['e2e4', 'e7e5']); assert.match($('.tell').textContent, /搶佔中心/); assert.match(asked[0][0], /Nf6/); assert.equal(asked[0][1].modelTier, 'default');
  mode = 'no'; tapAt('g1'); tapAt('f3'); await tick(420); assert.match($('.tell').textContent, /沒有允許/); mode = 'bad'; debug.movers.engine = null; asked.length = 0; act('retry'); await tick(500); assert.equal(asked.length, 3); assert.match(asked[1][0], /「Ke6」/); home();
});

test('Claude against Claude: three wrong answers lose, long games pause', async () => {
  debug.net.sample = async (t) => ({ text: /白（大寫）/.test(t) ? JSON.stringify({ move: t.match(/照抄寫法：\n([^\n]+)/)[1].split('、')[0] }) : '{"move":"x"}' });
  start('chess', { mode: 'watch', level: 'c:quick', levelB: 'c:complex' }); debug.match.pace = 1; await tick(900); assert.deepEqual(debug.match.result, { winner: 0, why: '連續三次走錯' }); act('shut'); home();
  debug.net.sample = async (t) => { const l = t.match(/照抄寫法：\n([^\n]+)/)[1].split('、'); return { text: JSON.stringify({ move: l[Math.floor(Math.random() * l.length)] }) }; };
  start('xiangqi', { mode: 'watch', level: 'c:quick', levelB: 'c:quick' }); debug.match.pace = 1; debug.match.limit = 6; await tick(1200); assert.equal(debug.match.g.moves.length, 6); assert.match($('.tell').textContent, /先停一下/); act('more'); await tick(200); assert.ok(debug.match.g.moves.length > 6); home();
});

test('nothing failed in the background', () => assert.deepEqual(errors, []));
