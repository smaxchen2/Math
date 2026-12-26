// The real screens for 跳棋: several people on one device, against the computer, six seats, undo, replay, a room for three.
import test from 'node:test';
import assert from 'node:assert/strict';
import { errors, debug, tick, $, $$, w, text, press, act } from './page.mjs';
import { HOLES, homeOf } from '../../js/star/rules.js';
import { best } from '../../js/star/mind.js';
import { DbRooms } from '../../js/rooms.js';
globalThis.Worker = class { postMessage({ id, v, level }) { setTimeout(() => this.onmessage({ data: { id, r: best(v, level, 40) } }), 0); } };
const T = await debug.tables(), st = () => T.state, go = (g, x = '') => press(`[data-do=tb][data-go="${g}"]${x}`), set = (n, v) => go('set', `[data-name=${n}][data-v="${v}"]`), G = () => st().P.M.G;
const open = async () => { while (!$('.home')) act('back'); press('.card[data-kind=star]'); await tick(5); };
// Taps hole i, a little beside its middle.
const tapAt = (i, off = 0) => {
  const svg = $('.st'), [x0, y0, W, H] = svg.getAttribute('viewBox').split(' ').map(Number), v = st().P.ctx.view, k = homeOf(v.n, v.seat), [x, , z] = HOLES[i], a = (x + z / 2) * 100, b = z * Math.sqrt(3) * 50, t = (-Math.PI / 3) * k;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H });
  svg.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: a * Math.cos(t) - b * Math.sin(t) - x0 + off, clientY: a * Math.sin(t) + b * Math.cos(t) - y0 }));
};
const play = (m) => { const [a, b] = m.split('-').map(Number); tapAt(a, 20); assert.ok($$('.st .over circle').length > 1); tapAt(b, -20); };

test('two on one device: tapping beside the middle works, the other colour is refused, undo, the end, replay', async () => {
  await open(); assert.match($('.bar').textContent, /跳棋/); set('mode', 'two'); set('n', '2'); assert.ok(!$('[data-name=till]')); go('begin');
  assert.equal($$('.st .men .cell').length, 20); assert.match(text(), /點一顆自己的棋/); tapAt(G().bd.indexOf(1)); assert.match($('.toast').textContent, /別人的棋/);
  let n = 0; while (!G().end) { const g = G(), k = g.moves.length, m = best(g.view(g.now), 'normal').m; if (n++ < 60) play(m); else st().P.M.play(g.now, m); assert.equal(g.moves.length, k + 1, m); if (n === 7) { go('undo'); assert.equal(G().moves.length, 6); } assert.equal($$('.st .men .cell').length, 20); }
  await tick(750); assert.match($('#layer').textContent, /第一名：十顆棋都到對面了/); act('shut'); go('review'); go('next'); assert.match($('.note').textContent, /第 1 步/); assert.equal($$('.st .men .cell').length, 20); while (!$('.home')) act('back');
});
test('against the computer with six seats: everyone moves in turn, names differ, leaving and going on', async () => {
  await open(); set('mode', 'ai'); set('n', '6'); set('till', 'last'); set('level', 'easy'); go('begin'); assert.equal($$('.tb-seat').length, 5); assert.equal(new Set($$('.tb-seat b').map((b) => b.textContent)).size, 5);
  const g = G(); play(best(g.view(0), 'normal').m); for (let i = 0; i < 90 && g.moves.length < 6; i++) await tick(50); assert.equal(g.moves.length, 6); assert.equal(g.now, 0); assert.match($('.tell').textContent, /輪到你/);
  go('hint'); await tick(90); assert.ok($$('.st .over path').length); act('back'); assert.match($('.page').textContent, /接著玩上一盤/); go('resume'); assert.equal(G().moves.length, 6); act('back');
});
const docs = new Map(), subs = new Map();
const doc = (p) => ({
  get: async () => { const v = docs.get(p); return { exists: !!v, data: () => structuredClone(v), metadata: { fromCache: false } }; },
  set: async (v) => { docs.set(p, structuredClone(v)); for (const f of subs.get(p) || []) setTimeout(() => f({ exists: true, data: () => structuredClone(docs.get(p)), metadata: {} }), 0); },
  onSnapshot: (f) => { const l = subs.get(p) || subs.set(p, new Set()).get(p); l.add(f); return () => l.delete(f); },
});
test('a room for three with one computer: every person has their own corner at the bottom', async () => {
  debug.net.rooms = new DbRooms({ doc }); const B = new DbRooms({ doc }); B.id = 'bbb'; await open(); set('mode', 'net'); set('n', '3'); go('host'); await tick(30);
  const code = $('.code').textContent; assert.equal($$(".tb-wait > div").length, 3); let s = null; const b = await B.open(code, { name: '小明', hero: 'lvbu' }, (x) => (s = x)); await tick(20); go('fill'); await tick(30);
  assert.equal(s.started, true); assert.equal(s.view.seat, 1); assert.equal($$('.st .men .cell').length, 30); play(best(st().P.s.view, 'normal').m); await tick(20); assert.equal(s.view.moves, 1);
  await b.act({ t: 'move', at: 1, m: best(s.view, 'normal').m }); for (let i = 0; i < 60 && s.view.moves < 3; i++) await tick(50); assert.equal(s.view.moves, 3, 'the computer moved'); assert.match($('.tell').textContent, /輪到你/); b.leave(); while (!$('.home')) act('back');
});
test('nothing failed in the background', () => assert.deepEqual(errors, []));
