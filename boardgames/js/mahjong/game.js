// The table: wall, turns, claims, kongs, flowers, points and who deals next. A game is one plain object, so that it can be kept, sent or replayed.
// Only `view` may be shown to a player or handed to a computer player: it leaves out the wall and everybody else's tiles.
import { kindOf, countsOf, dice, isFlower } from './tiles.js';
import { wins, waits, readyBy } from './hand.js';
import { score, payments, flowerWin } from './score.js';
import { DEFAULTS } from './tai.js';

export const KEEP = 16; // the last tiles of the wall are never drawn
export const left = (s) => Math.max(0, s.wall.length - KEEP);
export const windOf = (s, seat) => (seat - s.dealer + 4) % 4;
const four = (f) => [0, 1, 2, 3].map(f), kinds = (ids) => ids.map(kindOf), sort = (l) => l.sort((a, b) => a - b), log = (s, e, seat, more) => s.log.push({ e, seat, ...more });
const inHand = (s, seat, k) => s.hands[seat].filter((t) => kindOf(t) === k), take = (s, seat, ids) => (s.hands[seat] = s.hands[seat].filter((t) => !ids.includes(t))), room = (s, seat) => 5 - s.melds[seat].length;

export function newMatch({ seed = Math.floor(Math.random() * 2 ** 32), rounds = 1, tai = {}, dealer = null } = {}) {
  const d = dice(seed), first = dealer ?? Math.floor(d.next() * 4), s = { v: 1, seed: d.seed, rounds, tai: { ...DEFAULTS, ...tai }, start: first, dealer: first, round: 0, streak: 0, no: 0, scores: [0, 0, 0, 0], won: [0, 0, 0, 0] }; return deal(s);
}
// One hand of a match in a room: `o` holds what went before (dealer, points), the wall comes from outside, `first` deals the first hand.
export function startHand({ rounds = 1, tai = {}, start, dealer, round = 0, streak = 0, no = 0, scores = [0, 0, 0, 0], won = [0, 0, 0, 0] }, wall, first = 0) {
  const d = dealer ?? first; return deal({ v: 1, seed: 1, rounds, tai: { ...DEFAULTS, ...tai }, start: start ?? d, dealer: d, round, streak, no, scores: scores.slice(), won: won.slice() }, wall);
}
function deal(s, wall = null) {
  const d = dice(s.seed); if (!wall) { wall = [...Array(144).keys()]; for (let i = 143; i > 0; i--) { const j = Math.floor(d.next() * (i + 1)); [wall[i], wall[j]] = [wall[j], wall[i]]; } }
  Object.assign(s, { seed: d.seed, no: s.no + 1, wall, hands: four(() => []), melds: four(() => []), flowers: four(() => []), river: four(() => []), draws: four(() => 0), throws: four(() => 0), ready: four(() => null), passed: four(() => false), moved: false, phase: 'play', turn: s.dealer, drawn: null, after: false, called: false, last: null, ask: {}, said: {}, result: null, log: [] });
  for (let i = 0; i < 4; i++) s.hands[(s.dealer + i) % 4] = s.wall.splice(0, 16);
  // Flowers of the first sixteen are replaced from the end of the wall, the dealer first.
  for (let i = 0; i < 4 && !s.result; i++) { const seat = (s.dealer + i) % 4; for (let f; !s.result && (f = s.hands[seat].filter((t) => isFlower(kindOf(t)))).length; ) { take(s, seat, f); for (const t of f) if (!s.result) { s.hands[seat].push(s.wall.pop()); flower(s, seat, t); } } sort(s.hands[seat]); }
  if (!s.result) draw(s, s.dealer); return s;
}
// A flower goes on the table. All eight win at once, and so do seven when somebody else has the last.
function flower(s, seat, t) {
  s.flowers[seat].push(t); log(s, 'flower', seat, { id: t }); const n = s.flowers.map((f) => f.length), all = n.findIndex((x) => x === 8), most = n.findIndex((x) => x === 7), one = n.findIndex((x) => x === 1);
  if (all >= 0 && s.tai.eightFlowers) return end(s, all, null, flowerWin('eightFlowers', s.tai), { flowers: true, self: true }); if (most >= 0 && one >= 0 && s.tai.sevenFlowers) end(s, most, one, flowerWin('sevenFlowers', s.tai), { flowers: true });
}
function draw(s, seat, back = false) {
  s.turn = seat; s.phase = 'play'; s.drawn = null; s.called = false; s.ask = {}; s.said = {};
  for (;;) {
    if (!left(s)) return over(s); const t = back ? s.wall.pop() : s.wall.shift(); if (!isFlower(kindOf(t))) { s.hands[seat].push(t); s.drawn = t; break; }
    flower(s, seat, t); if (s.result) return; back = true;
  }
  s.after = back; s.draws[seat]++; log(s, 'draw', seat);
}
function over(s) { s.phase = 'over'; s.result = { type: 'draw', change: [0, 0, 0, 0], waits: four((i) => waits(countsOf(kinds(s.hands[i].filter((t) => t !== s.drawn || i !== s.turn))), room(s, i))) }; log(s, 'over', s.dealer); }
function end(s, winner, from, r, more) {
  const payers = from == null ? [0, 1, 2, 3].filter((i) => i !== winner) : [from], p = payments({ winner, payers, total: r.total, dealer: s.dealer, streak: s.streak, tai: s.tai });
  s.phase = 'over'; s.scores = s.scores.map((x, i) => x + p.change[i]); s.won[winner]++; s.ask = {}; s.result = { type: 'win', winner, from, items: r.items, total: r.total, change: p.change, pay: p.detail, ...more }; log(s, 'win', winner, { from });
}
// The next hand: the dealer stays after a win or when nobody wins. Four new dealers make a round.
export function afterHand({ result, dealer, streak, round, start, rounds }) {
  if (result.type === 'draw' || result.winner === dealer) streak++; else { streak = 0; dealer = (dealer + 1) % 4; if (dealer === start) round++; } return { dealer, streak, round, done: round >= rounds };
}
export function nextHand(s) {
  if (s.phase !== 'over') return s; const { done, ...a } = afterHand(s); Object.assign(s, a); if (done) { s.phase = 'done'; return s; } return deal(s);
}
/* ---------- what a seat may do ---------- */
function winning(s, seat, t, how) {
  const hand = how.self ? s.hands[seat] : [...s.hands[seat], t]; if (!wins(countsOf(kinds(hand)), room(s, seat))) return null; const first = s.moved ? null : how.self && s.draws[seat] === 1 && !s.throws[seat] ? (seat === s.dealer ? 'heaven' : 'earth') : !how.self && !s.draws[seat] ? 'human' : null;
  return score({ hand: kinds(hand), melds: s.melds[seat], flowers: kinds(s.flowers[seat]), win: kindOf(t), self: how.self, rob: how.rob, after: how.self && s.after, last: !left(s), ready: s.ready[seat], first, seat: windOf(s, seat), round: s.round, tai: s.tai });
}
// light leaves out which discards make the hand ready, which is the slow part.
export function legal(s, seat, light = false) {
  if (s.phase === 'claim' || s.phase === 'rob') return s.ask[seat] && !s.said[seat] ? s.ask[seat] : null; if (s.phase !== 'play' || s.turn !== seat) return null;
  const hand = s.hands[seat], n = room(s, seat), c = countsOf(kinds(hand)), locked = s.ready[seat], out = { play: true, discard: locked ? [s.drawn] : hand.slice(), ready: [], win: false, hid: [], add: [] };
  if (!locked && !light) out.ready = [...readyBy(kinds(hand), n)].map(([k, w]) => ({ k, waits: w })); if (s.called) return out; out.win = wins(c, n); if (!left(s)) return out;
  const d = kindOf(s.drawn); for (let k = 0; k < 34; k++) if (c[k] === 4) { if (locked) { if (k !== d) continue; const a = c.slice(); a[k] = 3; const b = c.slice(); b[k] = 0; if (waits(a, n).join() !== waits(b, n - 1).join()) continue; } out.hid.push(k); }
  for (const m of s.melds[seat]) if (m.t === 'pon' && c[m.k] && (!locked || m.k === d)) out.add.push(m.k); return out;
}
function claims(s, seat, by, t) {
  const o = {}, k = kindOf(t), c = countsOf(kinds(s.hands[seat])); if (!s.passed[seat] && c[k] < 4) { c[k]++; if (wins(c, room(s, seat))) o.win = true; c[k]--; } if (s.phase === 'rob') return o.win ? o : null;
  if (left(s) && !s.ready[seat]) { if (c[k] >= 2) o.pon = true; if (c[k] === 3) o.kan = true; if (k < 27 && seat === (by + 1) % 4) { const r = k % 9, l = [-2, -1, 0].filter((d) => r + d >= 0 && r + d <= 6 && [0, 1, 2].every((i) => d + i === 0 || c[k + d + i])).map((d) => k + d); if (l.length) o.chi = l; } } return Object.keys(o).length ? o : null;
}
/* ---------- doing it ---------- */
// Returns false when the move is not allowed. a: discard {id, ready}, win, hid {k}, add {k}, pon, kan, chi {k}, pass.
export function act(s, seat, m) {
  const o = legal(s, seat, !m.ready); if (!o) return false; if (s.phase === 'claim' || s.phase === 'rob') { if (m.a !== 'pass' && !(m.a === 'chi' ? o.chi?.includes(m.k) : o[m.a])) return false; s.said[seat] = m; return settle(s); }
  if (m.a === 'win') { if (!o.win) return false; const t = s.drawn; end(s, seat, null, winning(s, seat, t, { self: true }), { id: t, self: true }); return true; }
  if (m.a === 'hid') { if (!o.hid.includes(m.k)) return false; const ids = inHand(s, seat, m.k); take(s, seat, ids); sort(s.hands[seat]); s.melds[seat].push({ t: 'hid', k: m.k, ids }); s.moved = true; log(s, 'hid', seat); draw(s, seat, true); return true; }
  if (m.a === 'add') { if (!o.add.includes(m.k)) return false; const t = inHand(s, seat, m.k)[0]; s.last = { seat, id: t }; s.phase = 'rob'; log(s, 'add', seat, { id: t }); return ask(s, seat, t); }
  if (m.a !== 'discard' || !o.discard.includes(m.id)) return false; const k = kindOf(m.id), says = m.ready && o.ready.some((r) => r.k === k);
  if (says) { s.ready[seat] = !s.moved && !s.throws[seat] ? (seat === s.dealer ? 'dealerReady' : 'earlyReady') : 'declared'; log(s, 'ready', seat); }
  take(s, seat, [m.id]); sort(s.hands[seat]); s.throws[seat]++; s.passed[seat] = false; s.river[seat].push({ id: m.id, ready: says || undefined }); s.last = { seat, id: m.id }; s.drawn = null; s.after = false; s.called = false; s.phase = 'claim'; log(s, 'discard', seat, { id: m.id }); return ask(s, seat, m.id);
}
function ask(s, by, t) { s.ask = {}; s.said = {}; for (let i = 1; i < 4; i++) { const seat = (by + i) % 4, o = claims(s, seat, by, t); if (o) s.ask[seat] = o; } return settle(s); }
// The first in turn order wins before anyone else; then triplets and kongs; then runs. Nobody waits for an answer that could change nothing.
function settle(s) {
  const by = s.last.seat, t = s.last.id, k = kindOf(t), near = (seat) => 20 - ((seat - by + 4) % 4), worth = (seat, a) => ({ win: near(seat), kan: 10, pon: 10, chi: 5 })[a] || 0; let best = null, top = 0, open = 0;
  for (const seat of Object.keys(s.ask).map(Number)) { const m = s.said[seat]; if (m) { const v = worth(seat, m.a); if (v > top) { top = v; best = { seat, m }; } } else open = Math.max(open, ...Object.keys(s.ask[seat]).map((a) => worth(seat, a))); }
  if (open > top) return true; const { ask, said, phase } = s; for (const seat in ask) if (ask[seat].win && said[seat] && said[seat].a !== 'win') s.passed[seat] = true; s.ask = {}; s.said = {};
  if (best?.m.a === 'win') { const rob = phase === 'rob', r = winning(s, best.seat, t, { rob }); if (!rob) s.river[by].at(-1).gone = true; end(s, best.seat, by, r, { id: t, rob }); return true; }
  if (phase === 'rob') { const m = s.melds[by].find((x) => x.t === 'pon' && x.k === k); take(s, by, [t]); sort(s.hands[by]); m.t = 'add'; m.ids.push(t); s.moved = true; draw(s, by, true); return true; }
  if (!best) { draw(s, (by + 1) % 4); return true; } const { seat, m } = best; let ids; s.moved = true; s.river[by].at(-1).gone = true;
  if (m.a === 'chi') ids = [0, 1, 2].filter((i) => m.k + i !== k).map((i) => inHand(s, seat, m.k + i)[0]); else ids = inHand(s, seat, k).slice(0, m.a === 'pon' ? 2 : 3); take(s, seat, ids); s.melds[seat].push({ t: m.a, k: m.a === 'chi' ? m.k : k, ids: sort([...ids, t]), got: t, from: by }); log(s, m.a, seat, { from: by, id: t });
  if (m.a === 'kan') draw(s, seat, true); else { s.turn = seat; s.phase = 'play'; s.called = true; s.drawn = null; s.after = false; } return true;
}
/* ---------- what a seat can see ---------- */
export function view(s, seat) {
  const open = s.phase === 'over' || s.phase === 'done', mask = (m, i) => (i === seat || open || m.t !== 'hid' ? m : { t: 'hid', k: null, ids: [] });
  return { seat, phase: s.phase, turn: s.turn, dealer: s.dealer, start: s.start, round: s.round, rounds: s.rounds, streak: s.streak, no: s.no, scores: s.scores, won: s.won, tai: s.tai, left: left(s), last: s.last, moved: s.moved, throws: s.throws, ready: s.ready, flowers: s.flowers, river: s.river, melds: s.melds.map((l, i) => l.map((m) => mask(m, i))), hand: s.hands[seat], drawn: s.turn === seat ? s.drawn : null, holds: s.hands.map((h) => h.length), drew: s.drawn != null, called: s.called, passed: s.passed[seat], legal: legal(s, seat), waiting: Object.keys(s.ask).map(Number).filter((i) => !s.said[i]), result: s.result, hands: open ? s.hands : null, log: s.log };
}
// How many of each kind this player cannot see: four, less those in the hand, in the open sets and thrown away.
export function unseen(v) {
  const n = new Int8Array(34).fill(4), seen = (t) => { const k = kindOf(t); if (k < 34) n[k]--; }; v.hand.forEach(seen); v.melds.forEach((l) => l.forEach((m) => m.ids.forEach(seen))); v.river.forEach((l) => l.forEach((x) => !x.gone && seen(x.id))); return n;
}
// Tests lay out a wall of their own.
export const dealFrom = (s, wall) => { s.no--; return deal(s, wall); };
export const roundName = (v) => '東南西北'[v.round] + '風' + '東南西北'[(v.dealer - v.start + 4) % 4] + '局';
