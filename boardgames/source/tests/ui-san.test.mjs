// The real screens for 三國棋: three on one device, against the computer, being out, undo, replay, a room for three.
import test from 'node:test';
import assert from 'node:assert/strict';
import { errors, debug, tick, $, $$, w, text, press, act } from './page.mjs';
import { owner, movesOf, piece, at, kind } from '../../js/san/rules.js';
import { spotOf } from '../../js/san/place.js';
import { best } from '../../js/san/mind.js';
import { DbRooms } from '../../js/rooms.js';
globalThis.Worker = class { postMessage({ id, v, level }) { setTimeout(() => this.onmessage({ data: { id, r: best(v, level, 40) } }), 0); } };
const T = await debug.tables(), st = () => T.state, go = (g, x = '') => press(`[data-do=tb][data-go="${g}"]${x}`), set = (n, v) => go('set', `[data-name=${n}][data-v="${v}"]`), G = () => st().P.M.G, men = () => $$('.san .men .cell').length;
const open = async () => { while (!$('.home')) act('back'); press('.card[data-kind=san]'); await tick(5); };
// Taps point p, a little beside its middle.
const tapAt = (p, off = 0) => {
  const svg = $('.san'), [x0, y0, W, H] = svg.getAttribute('viewBox').split(' ').map(Number), [x, y] = spotOf(p, st().P.ctx.view.seat); svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H }); svg.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: x - x0 + off, clientY: y - y0 }));
};
const play = (m) => { const [a, b] = m.split('-').map(Number); tapAt(a, 12); assert.ok($$('.san .over circle').length > 1, 'the places to go light up'); tapAt(b, -12); };

test('three on one device: the board stays as it lies, wrong taps are explained, undo, the end, replay', async () => {
  await open(); assert.match($('.bar').textContent, /三國棋/); set('mode', 'two'); assert.ok(!$('[data-name=side]')); go('begin'); assert.equal(men(), 48); assert.match(text(), /點一顆自己的棋/); assert.match($('.side svg.chip, .side .chip').getAttribute('aria-label') || '', /國/);
  tapAt(at(1, 3, 4)); assert.match($('.toast').textContent, /別人的棋/); tapAt(at(0, 0, 0)); tapAt(at(0, 3, 4)); 
  let n = 0; while (!G().end && G().moves.length < 700) { const g = G(), k = g.moves.length, m = best(g.view(g.now), 'normal', 60, () => 0.5).m; if (n++ < 45) { assert.equal(st().P.ctx.seat, g.now); assert.equal(st().P.ctx.view.seat, 0); play(m); } else st().P.M.play(g.now, m); assert.equal(g.moves.length, k + 1, m); if (n === 9) { go('undo'); assert.equal(G().moves.length, 8); } assert.equal(men(), G().bd.filter(Boolean).length); }
  const e = G().end; assert.ok(e); await tick(750); assert.match($('#layer').textContent, e.winner == null ? /和棋/ : /統一三國/); act('shut'); go('review'); go('next'); assert.match($('.note').textContent, /第 1 步/); assert.equal(men(), 48); while (!$('.home')) act('back');
});
test('against the computer as 魏: the others move first and after me, a check is announced, a hint, leaving and going on', async () => {
  await open(); set('mode', 'ai'); set('side', '1'); set('level', 'easy'); go('begin'); assert.equal($$('.tb-seat').length, 2); const g = G(); for (let i = 0; i < 90 && g.now !== 1; i++) await tick(50); assert.equal(g.moves.length, 1); assert.match($('.tell').textContent, /蜀|：/); play(best(g.view(1), 'normal', 40).m); for (let i = 0; i < 120 && g.moves.length < 4; i++) await tick(50); assert.equal(g.moves.length, 4); assert.equal(g.now, 1); assert.match($('.tell').textContent, /輪到你/);
  assert.deepEqual($$('.tb-seat .chip').map((c) => c.getAttribute('aria-label')), ['蜀國', '吳國'], 'left and right as they sit at the board'); go('hint'); await tick(120); assert.ok($$('.san .over path').length); act('back'); assert.match($('.page').textContent, /接著玩上一盤/); go('resume'); assert.equal(G().moves.length, 4); act('back');
});
test('being checked says so, and being out leaves only looking on', async () => {
  await open(); set('mode', 'ai'); set('side', '0'); set('level', 'easy'); go('begin'); const M = st().P.M, g = G(); g.bd = Array(135).fill(0); const put = (s, r, f, k, h, o = h) => (g.bd[at(s, r, f)] = piece(k, h, o)); put(0, 0, 5, 0, 0); put(1, 0, 4, 0, 1); put(2, 0, 5, 0, 2); put(0, 1, 0, 3, 1); put(0, 4, 8, 3, 2); put(0, 3, 0, 6, 0); put(0, 2, 8, 3, 2);
  M.change?.('undo'); await tick(5); g.now = 1; M.think = () => new Promise(() => {}); assert.ok(g.play(1, `${at(0, 1, 0)}-${at(0, 0, 0)}`)); M.change('move'); assert.match($('.tell').textContent, /你被將軍/); assert.match($('.side small, .tell').textContent + text(), /被將軍/); 
  const l = movesOf(g.bd, 0); assert.ok(l.length); g.play(0, l[0].join('-')); for (let i = 0; i < 6 && g.alive[0]; i++) { const s = g.now; const take = movesOf(g.bd, s).find(([, b]) => g.bd[b] && owner(g.bd[b]) === 0 && kind(g.bd[b]) === 0); const m = take || (s === 0 ? movesOf(g.bd, 0)[0] : movesOf(g.bd, s)[0]); g.play(s, m.join('-')); } g.fell.length || g.fall(0, 1); if (g.now === 0) g.now = 1; M.change('move'); assert.match($('.tell').textContent, /你出局了|出局/); assert.ok($('[data-go=reallygive]') || g.end); while (!$('.home')) act('back');
});
const docs = new Map(), subs = new Map();
const doc = (p) => ({
  get: async () => { const v = docs.get(p); return { exists: !!v, data: () => structuredClone(v), metadata: { fromCache: false } }; },
  set: async (v) => { docs.set(p, structuredClone(v)); for (const f of subs.get(p) || []) setTimeout(() => f({ exists: true, data: () => structuredClone(docs.get(p)), metadata: {} }), 0); },
  onSnapshot: (f) => { const l = subs.get(p) || subs.set(p, new Set()).get(p); l.add(f); return () => l.delete(f); },
});
test('a room for three with one computer: everybody has their own state at the bottom', async () => {
  debug.net.rooms = new DbRooms({ doc }); const B = new DbRooms({ doc }); B.id = 'bbb'; await open(); set('mode', 'net'); set('side', '0'); go('host'); await tick(30);
  const code = $('.code').textContent; assert.equal($$('.tb-wait > div').length, 3); let s = null; const b = await B.open(code, { name: '小明', hero: 'lvbu' }, (x) => (s = x)); await tick(20); go('fill'); await tick(30);
  assert.equal(s.started, true); assert.equal(s.view.seat, 1); assert.equal(men(), 48); play(best(st().P.s.view, 'normal', 40).m); await tick(20); assert.equal(s.view.moves, 1);
  await b.act({ t: 'move', at: 1, m: best(s.view, 'normal', 40).m }); for (let i = 0; i < 60 && s.view.moves < 3; i++) await tick(50); assert.equal(s.view.moves, 3, 'the computer moved'); assert.match($('.tell').textContent, /輪到你/); b.leave(); while (!$('.home')) act('back');
});
test('nothing failed in the background', () => assert.deepEqual(errors, []));
