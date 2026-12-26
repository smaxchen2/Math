// Made by tools/build-minds.mjs from js/big2/. Change the files there, not this one.
(() => {
'use strict';
const M_table_game_js = (() => {
// What the games at a table have in common: seats, a list of [seat, move], dice that give the same result for the same seed,
// and `view(seat)`, which holds only what that seat may know. Screens, computer players and other people's phones get views, never the game.
class TableGame {
  constructor(opts = {}, seed = '') { this.opts = opts; this.seed = String(seed); this.begin(); }
  begin() { this.moves = []; this.end = null; this.deal(dice(this.seed)); }
  // Each game: deal(rnd), due() the seats that may act now, why(seat, move) '' or a reason, act(seat, move), view(seat).
  play(seat, m) { if (this.end || !this.due().includes(seat) || this.why(seat, m)) return false; this.moves.push([seat, m]); this.act(seat, m); return true; }
  rewind(k) { const old = this.moves.slice(0, Math.max(0, k)); this.begin(); for (const [s, m] of old) this.play(s, m); }
  get turn() { return this.due()[0] ?? -1; }
  result() { return this.end; }
}
// A random source from any text, for shuffles that every device can repeat.
function dice(text) {
  let h = 1779033703 ^ text.length; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  const word = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; let a = word(), b = word(), c = word(), d = word();
  const next = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; }; for (let i = 0; i < 12; i++) next(); return next;
}
function shuffle(list, rnd) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
const newSeed = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
return { shuffle, TableGame };
})();
const M_cards_deck_js = (() => {
// Playing cards as numbers 0 to 51: face 1 (A) to 13 (K) and suit 0 ♣, 1 ♦, 2 ♥, 3 ♠. In a move every card is one letter. No screens in here.
const { shuffle } = M_table_game_js;
const card = (face, suit) => (face - 1) * 4 + suit, face = (c) => (c >> 2) + 1, suit = (c) => c & 3;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const write = (l) => l.map((c) => ABC[c]).join('');
// Back to numbers, or null when a letter is wrong or comes twice.
const read = (s) => { const l = [...s].map((x) => ABC.indexOf(x)); return l.includes(-1) || new Set(l).size !== l.length ? null : l; };
const deck = (rnd) => shuffle(Array.from({ length: 52 }, (_, i) => i), rnd);
const FACE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['梅花', '方塊', '紅心', '黑桃'];
const name = (c) => `${SUIT[suit(c)]} ${FACE[face(c)]}`;
// All ways to take k things out of a list.
function* some(l, k, at = 0, got = []) { if (got.length === k) { yield got; return; } for (let i = at; i <= l.length - (k - got.length); i++) yield* some(l, k, i + 1, [...got, l[i]]); }
// A match goes over several hands. Each hand is a game of its own; what is carried over (which hand it is, the points so far, who begins) stands in the options.
const HANDS = [1, 4, 8], start = (n) => ({ hand: 1, sum: Array(n).fill(0), lead: -1 });
const carry = (o, G) => (o.hand >= o.of ? { ...o, ...start(o.sum.length) } : { ...o, hand: o.hand + 1, sum: G.end.sum, lead: G.end.lead ?? -1 });
return { face, suit, write, card, some, deck, read, FACE };
})();
const M_big2_rules_js = (() => {
// 大老二 as it is mostly played in Taiwan: 3 is low and 2 is high, ♣ < ♦ < ♥ < ♠; one card, a pair, a straight, a full house, four of a kind
// and a straight flush. No flush and no three of a kind on their own. No screens in here.
const { TableGame } = M_table_game_js;
const { deck, face, suit, read, card, FACE } = M_cards_deck_js;
// Where a card stands in the order of this game: 0 for ♣3 up to 51 for ♠2.
const high = (c) => ((face(c) + 10) % 13) * 4 + suit(c), tall = (c) => (face(c) + 10) % 13, sort = (l) => l.slice().sort((a, b) => high(a) - high(b));
// The straights from the lowest to the highest, by the face they begin with: 34567 … 10JQKA, then A2345 and 23456 on top.
const RUNS = [3, 4, 5, 6, 7, 8, 9, 10, 1, 2], RUN = new Map(RUNS.map((a, i) => [[0, 1, 2, 3, 4].map((k) => ((a + k - 1) % 13) + 1).sort((x, y) => x - y).join(), i]));
const NAME = { one: '單張', pair: '對子', run: '順子', full: '葫蘆', four: '鐵支', flush: '同花順' };
// What some cards are together: {t, v}, where a higher v beats a lower one of the same kind. Null when they are nothing.
function sortOf(l) {
  if (l.length === 1) return { t: 'one', v: high(l[0]) }; if (l.length === 2) return face(l[0]) === face(l[1]) ? { t: 'pair', v: Math.max(...l.map(high)) } : null; if (l.length !== 5) return null;
  const by = {}; for (const c of l) by[tall(c)] = (by[tall(c)] || 0) + 1; const e = Object.entries(by).sort((a, b) => b[1] - a[1]); if (e.length === 2) return { t: e[0][1] === 4 ? 'four' : 'full', v: +e[0][0] }; if (e.length < 5) return null;
  const r = RUN.get(l.map(face).sort((x, y) => x - y).join()); if (r == null) return null; return { t: l.every((c) => suit(c) === suit(l[0])) ? 'flush' : 'run', v: r * 4 + (Math.max(...l.map(high)) & 3) };
}
// Four of a kind may go on anything, a straight flush on that as well. Otherwise like goes on like.
const beats = (a, b) => !b || (a.t === b.t ? a.v > b.v : a.t === 'flush' || (a.t === 'four' && b.t !== 'flush'));
const label = (l) => { const k = sortOf(l); if (!k) return ''; const t = FACE[face(sort(l).at(-1))]; return k.t === 'one' ? t : k.t === 'pair' ? `一對 ${t}` : k.t === 'full' || k.t === 'four' ? `${NAME[k.t]} ${FACE[((k.v + 2) % 13) + 1]}` : `${NAME[k.t]} ${runOf(l)}`; };
const runOf = (l) => { const f = l.map(face), a = RUNS[RUN.get(f.slice().sort((x, y) => x - y).join())]; return `${FACE[a]} 到 ${FACE[((a + 3) % 13) + 1]}`; };
// What the cards that are left cost: one point each, more when there are many, and twice as much for every 2.
const cost = (l) => l.length * (l.length === 13 ? 4 : l.length > 9 ? 3 : l.length > 7 ? 2 : 1) * 2 ** l.filter((c) => face(c) === 2).length;
const FIRST = card(3, 0);
class Big2Game extends TableGame {
  deal(rnd) { const d = deck(rnd); this.hands = [0, 1, 2, 3].map((s) => sort(d.slice(s * 13, s * 13 + 13))); this.must = !(this.opts.lead >= 0); this.now = this.must ? this.hands.findIndex((h) => h.includes(FIRST)) : this.opts.lead; this.top = null; this.did = [null, null, null, null]; this.last = null; this.gone = []; }
  due() { return this.end ? [] : [this.now]; }
  // After "過": out for the rest of the round, unless the table lets people come back in.
  after(s) { for (let i = 1; i < 4; i++) { const t = (s + i) % 4; if (t === this.top.seat) return -1; if (this.opts.back || this.did[t] !== '-') return t; } return -1; }
  why(s, m) {
    if (m === '-') return this.top ? '' : '這一輪由你先出，不能過'; const l = read(m); if (!l || !l.length || l.some((c) => !this.hands[s].includes(c))) return '看不懂這一步'; const k = sortOf(l); if (!k) return '這幾張不是一種牌型'; if (this.must && !l.includes(FIRST)) return '第一手要有梅花 3';
    return beats(k, this.top?.k) ? '' : k.t === this.top.k.t ? '要比桌上的大' : `桌上是${NAME[this.top.k.t]}，要出一樣的牌型`;
  }
  act(s, m) {
    this.last = { seat: s, cards: m === '-' ? null : read(m) }; if (m === '-') this.did[s] = '-'; else { const l = sort(this.last.cards); this.hands[s] = this.hands[s].filter((c) => !l.includes(c)); this.gone.push(...l); this.must = false; this.top = { seat: s, cards: l, k: sortOf(l) }; this.did[s] = l; if (this.opts.back) this.did = this.did.map((d, i) => (i === s ? d : d === '-' ? null : d)); if (!this.hands[s].length) return this.finish(s); }
    const t = this.after(s); if (t < 0) { this.now = this.top.seat; this.top = null; this.did = [null, null, null, null]; } else { this.now = t; if (this.did[t] !== '-') this.did[t] = null; }
  }
  finish(s) { const pay = this.hands.map(cost), got = pay.map((p, i) => (i === s ? pay.reduce((a, b) => a + b, 0) : -p)), sum = this.opts.sum.map((x, i) => x + got[i]); this.end = { winner: s, why: '先把牌出完', got, sum, lead: s, last: this.opts.hand >= this.opts.of }; }
  view(seat, all) { const s = seat < 0 ? 0 : seat, o = this.opts; return { kind: 'big2', n: 4, seat: s, due: this.due(), moves: this.moves.length, end: this.end, hand: this.hands[s].slice(), left: this.hands.map((h) => h.length), top: this.top && { seat: this.top.seat, cards: this.top.cards, k: this.top.k }, did: this.did.slice(), last: this.last, must: this.must, gone: this.gone.slice(), back: !!o.back, no: o.hand, of: o.of, sum: this.end?.sum || o.sum, ...((this.end || all) && { hands: this.hands.map((h) => h.slice()) }) }; }
}
return { high, tall, sort, sortOf, beats, cost };
})();
const M_big2_mind_js = (() => {
// The computer players of 大老二. They sort the hand into groups that go out together and look for the play that leaves the best groups behind.
// The strongest one also deals the hidden cards out many times and plays each of those games to the end. It never sees anybody else's cards.
const { face, suit, write, card, some } = M_cards_deck_js;
const { high, tall, sort, sortOf, beats, cost } = M_big2_rules_js;
const byFace = (l) => { const m = Array.from({ length: 13 }, () => []); for (const c of l) m[tall(c)].push(c); return m; };
const RUNS = [3, 4, 5, 6, 7, 8, 9, 10, 1, 2].map((a) => [0, 1, 2, 3, 4].map((k) => (((a + k - 1) % 13) + 1 + 10) % 13));
// Five cards that go together: one or two choices for every straight (with low suits, and with the highest on top), full houses and fours with the cheapest extras.
function fives(l) {
  const m = byFace(l), out = []; for (const c of m) c.sort((a, b) => a - b);
  for (const r of RUNS) { if (!r.every((t) => m[t].length)) continue; const low = r.map((t) => m[t][0]), t = Math.max(...r), topmost = m[t].at(-1); out.push(low); if (topmost !== low[r.indexOf(t)]) out.push(r.map((x, i) => (x === t ? topmost : low[i]))); for (let s = 0; s < 4; s++) { const f = r.map((x) => m[x].find((c) => suit(c) === s)); if (f.every((c) => c != null) && f.some((c, i) => c !== low[i])) out.push(f); } }
  for (let t = 0; t < 13; t++) { if (m[t].length > 2) { const pairs = []; for (let p = 0; p < 13 && pairs.length < 3; p++) if (p !== t && m[p].length > 1) pairs.push(m[p].slice(0, 2)); for (const p of pairs) out.push([...m[t].slice(0, 3), ...p]); } if (m[t].length === 4) { const rest = sort(l.filter((c) => tall(c) !== t)); if (rest.length) out.push([...m[t], rest[0]]); } } return out;
}
// How much a group still costs: about one turn, less when nobody can easily beat it, because then the next turn is one's own again.
const WEIGHT = { one: (v) => (v >= 51 ? -0.35 : v >= 48 ? 0.05 : v >= 44 ? 0.55 : 1.12 - v * 0.0045), pair: (v) => (v >= 48 ? 0 : v >= 44 ? 0.4 : 0.98 - v * 0.006), run: (v) => 0.72 - v * 0.009, full: (v) => 0.6 - v * 0.03, four: () => -0.5, flush: () => -0.7 };
const weigh = (g) => { const k = sortOf(g); return WEIGHT[k.t](k.v); };
function small(l) { const out = []; for (const c of byFace(l)) { const n = c.length; if (n > 1) out.push(c.slice(-2)); if (n === 4) out.push(c.slice(0, 2)); else if (n % 2) out.push([c[0]]); } return out; }
const sum = (gs) => gs.reduce((a, g) => a + weigh(g), 0);
// The best way to sort a hand into groups: {w, gs}.
function plan(l, memo = new Map()) {
  const key = write(l); if (memo.has(key)) return memo.get(key); let gs = small(l), best = { w: sum(gs), gs }; if (l.length > 4) for (const f of fives(l)) { const rest = l.filter((c) => !f.includes(c)), p = plan(rest, memo), w = p.w + weigh(f); if (w < best.w - 1e-9) best = { w, gs: [f, ...p.gs] }; } memo.set(key, best); return best;
}
// Everything one may play now, without the many ways that only differ in small things.
function plays(v) {
  const m = byFace(v.hand), first = card(3, 0), top = v.top?.k, ok = (l) => (!v.must || l.includes(first)) && beats(sortOf(l), top), out = []; if (!top || top.t === 'one') for (const c of v.hand) out.push([c]); if (!top || top.t === 'pair') for (const l of m) if (l.length > 1) for (const p of some(l, 2)) out.push(p); if (v.hand.length > 4) { const f = fives(v.hand); if (v.must || !f.some(ok)) out.push(...more(v.hand, m)); out.push(...f); }
  const seen = new Set(); return out.filter((l) => { if (!ok(l)) return false; const k = write(sort(l)); if (seen.has(k)) return false; seen.add(k); return true; });
}
// The remaining ways to make a straight or a full house, for when only one particular card will do.
function more(l, m) { const out = []; for (const r of RUNS) if (r.every((t) => m[t].length)) { const t = Math.max(...r); for (const a of m[t]) for (const b of m[r.find((x) => x !== t)]) out.push(r.map((x) => (x === t ? a : x === r.find((y) => y !== t) ? b : m[x][0]))); } for (let t = 0; t < 13; t++) if (m[t].length > 2) for (let p = 0; p < 13; p++) if (p !== t && m[p].length > 1) for (const q of some(m[p], 2)) for (const z of some(m[t], 3)) out.push([...z, ...q]); return out; }
// A number for a play: what is left afterwards, and what is thrown away for it. Lower is better.
function rate(v, l, memo) {
  const rest = v.hand.filter((c) => !l.includes(c)); if (!rest.length) return -99; const k = sortOf(l), next = (v.seat + 1) % 4, near = Math.min(...v.left.filter((_, i) => i !== v.seat)), p = plan(rest, memo); let w = p.w; if (!v.top) w -= l.length * 0.035;
  // Somebody has one card left: no low single card, and rather the highest first.
  if (near < 3) { if (k.t === 'one') w += (v.left[next] === 1 || near === 1 ? 1.6 : 0.5) * (1 - k.v / 51); if (near === 2 && k.t === 'pair') w += 0.7 * (1 - k.v / 51); if (k.t !== 'one' && k.t !== 'pair') w -= 0.4; w -= l.length * 0.12; } return w;
}
const LEVEL = { easy: { loose: 0.9, blind: true, lazy: 0.18 }, normal: { loose: 0.25, blind: true, lazy: 0.05 }, hard: { loose: 0, lazy: 0 }, max: { loose: 0, lazy: 0, deal: true } };
const pass = { m: '-' };
// What it costs to sit still: the hand as it is, and a little more when somebody is about to finish.
const wait = (v, memo) => plan(v.hand, memo).w + (v.blind ? 0 : { 1: 1.2, 2: 0.6, 3: 0.3 }[Math.min(...v.left.filter((_, i) => i !== v.seat))] || 0) + 0.16;
function best(v, level = 'normal', ms = 600, rnd = Math.random) {
  const L = LEVEL[level] || LEVEL.normal, all = plays(v); if (!all.length) return pass; const memo = new Map(), w = { ...v, blind: L.blind, left: L.blind ? [9, 9, 9, 9] : v.left }, rated = all.map((l) => [l, rate(w, l, memo) + (L.loose ? rnd() * L.loose : 0)]).sort((a, b) => a[1] - b[1]); if (rated[0][1] === -99) return { m: write(rated[0][0]) };
  if (v.top && rnd() < L.lazy) return pass; const still = v.top ? wait(w, memo) : 99; if (L.deal) return deal(v, [...rated.slice(0, 6).map((r) => r[0]), ...(v.top ? [null] : [])], ms, rnd); return rated[0][1] <= still ? { m: write(rated[0][0]) } : pass;
}
// Deals the hidden cards at random, again and again, and plays every choice out against quick players. The better the result on average, the better the choice.
function deal(v, l, ms, rnd) {
  if (l.length === 1) return l[0] ? { m: write(l[0]) } : pass; const seen = new Set([...v.hand, ...v.gone]), rest = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) rest.push(c); const end = performance.now() + ms, sums = l.map(() => 0); let n = 0;
  while ((n < 12 || performance.now() < end) && n < 1500) { const d = rest.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } let at = 0; const gs = v.left.map((k, i) => (i === v.seat ? null : groups(d.slice(at, (at += k))))); l.forEach((x, i) => { sums[i] += out(v, x, gs); }); n++; if (n >= 12 && performance.now() > end) break; }
  let b = 0; for (let i = 1; i < l.length; i++) if (sums[i] > sums[b]) b = i; best.last = { n, sums: sums.map((x) => +(x / n).toFixed(2)) }; return l[b] ? { m: write(l[b]) } : pass;
}
// A quick player keeps to the groups it made at the start. Each group: its cards, its kind.
const groups = (l) => { const s = l.length > 7 ? quick(l) : plan(sort(l)).gs; return s.map((g) => ({ g, k: sortOf(g) })).sort((a, b) => rankOf(a) - rankOf(b)); }, rankOf = (x) => (x.k.t === 'one' ? x.k.v : x.k.t === 'pair' ? x.k.v - 8 : x.k.t === 'run' ? x.k.v - 14 : x.k.t === 'full' ? x.k.v * 3 - 12 : 60);
function quick(l) { const f = fives(l); let b = null, w = 99; for (const x of f) { const rest = l.filter((c) => !x.includes(c)), t = sum(small(rest)) + weigh(x); if (t < w) { w = t; b = [x, rest]; } } const s = small(l); if (!b || sum(s) <= w) return s; const again = b[1].length > 4 ? quick(b[1]) : small(b[1]); return [b[0], ...again]; }
// Plays one dealt game to its end and says what it brings to v.seat: points, and a win counts a little extra.
function out(v, x, gs0) {
  const me = v.seat, mine = v.hand.filter((c) => !x || !x.includes(c)); if (!mine.length) return 60; const gs = gs0.map((g, i) => (i === me ? (x ? groups(mine) : groups(v.hand)) : g.slice())), left = v.left.slice(); left[me] = mine.length; const passed = v.did.map((d) => d === '-'); let top = x ? { seat: me, k: sortOf(x) } : v.top, now = me; if (!x) passed[me] = true;
  for (let step = 0; step < 200; step++) {
    let t = -1; for (let i = 1; i < 4; i++) { const s = (now + i) % 4; if (s === top?.seat) break; if (!passed[s]) { t = s; break; } } if (t < 0) { now = top.seat; top = null; passed.fill(false); } else now = t;
    const h = gs[now], near = Math.min(...left.filter((_, i) => i !== now)); let j = -1;
    if (!top) { j = near === 1 ? h.findIndex((g) => g.k.t !== 'one') : 0; if (j < 0) j = h.length - 1; } else for (let i = 0; i < h.length; i++) if (beats(h[i].k, top.k)) { const bomb = h[i].k.t !== top.k.t; if (bomb && near > 3 && h.length > 2) continue; if (h[i].k.t === 'one' && h[i].k.v > 47 && near > 5 && h.length > 4) continue; j = i; break; }
    if (j < 0) { if (top?.k.t === 'one' && near < 3) { let b = null; for (const g of h) if (g.k.t === 'pair' && g.k.v > top.k.v && (!b || g.k.v < b.k.v)) b = g; if (b) { const c = sort(b.g); h.splice(h.indexOf(b), 1, { g: [c[0]], k: sortOf([c[0]]) }); top = { seat: now, k: sortOf([c[1]]) }; left[now]--; continue; } } passed[now] = true; continue; }
    const g = h.splice(j, 1)[0]; top = { seat: now, k: g.k }; left[now] -= g.g.length; if (!h.length) { if (now === me) return 12 + gs.reduce((a, q, i) => a + (i === me ? 0 : cost(q.flatMap((z) => z.g))), 0); return -cost(gs[me].flatMap((z) => z.g)); }
  } return 0;
}
return { best };
})();
const M_big2_worker_js = (() => {
const { best } = M_big2_mind_js;
onmessage = (e) => { const { id, v, level, ms } = e.data; try { postMessage({ id, r: best(v, level, ms) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
return {  };
})();
})();
