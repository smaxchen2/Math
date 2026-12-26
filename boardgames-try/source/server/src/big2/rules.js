// 大老二 as it is mostly played in Taiwan: 3 is low and 2 is high, ♣ < ♦ < ♥ < ♠; one card, a pair, a straight, a full house, four of a kind
// and a straight flush. No flush and no three of a kind on their own. No screens in here.
import { TableGame } from '../table/game.js';
import { deck, face, suit, read, card, FACE } from '../cards/deck.js';
// Where a card stands in the order of this game: 0 for ♣3 up to 51 for ♠2.
export const high = (c) => ((face(c) + 10) % 13) * 4 + suit(c), tall = (c) => (face(c) + 10) % 13, sort = (l) => l.slice().sort((a, b) => high(a) - high(b));
// The straights from the lowest to the highest, by the face they begin with: 34567 … 10JQKA, then A2345 and 23456 on top.
const RUNS = [3, 4, 5, 6, 7, 8, 9, 10, 1, 2], RUN = new Map(RUNS.map((a, i) => [[0, 1, 2, 3, 4].map((k) => ((a + k - 1) % 13) + 1).sort((x, y) => x - y).join(), i]));
export const NAME = { one: '單張', pair: '對子', run: '順子', full: '葫蘆', four: '鐵支', flush: '同花順' };
// What some cards are together: {t, v}, where a higher v beats a lower one of the same kind. Null when they are nothing.
export function sortOf(l) {
  if (l.length === 1) return { t: 'one', v: high(l[0]) }; if (l.length === 2) return face(l[0]) === face(l[1]) ? { t: 'pair', v: Math.max(...l.map(high)) } : null; if (l.length !== 5) return null;
  const by = {}; for (const c of l) by[tall(c)] = (by[tall(c)] || 0) + 1; const e = Object.entries(by).sort((a, b) => b[1] - a[1]); if (e.length === 2) return { t: e[0][1] === 4 ? 'four' : 'full', v: +e[0][0] }; if (e.length < 5) return null;
  const r = RUN.get(l.map(face).sort((x, y) => x - y).join()); if (r == null) return null; return { t: l.every((c) => suit(c) === suit(l[0])) ? 'flush' : 'run', v: r * 4 + (Math.max(...l.map(high)) & 3) };
}
// Four of a kind may go on anything, a straight flush on that as well. Otherwise like goes on like.
export const beats = (a, b) => !b || (a.t === b.t ? a.v > b.v : a.t === 'flush' || (a.t === 'four' && b.t !== 'flush'));
export const label = (l) => { const k = sortOf(l); if (!k) return ''; const t = FACE[face(sort(l).at(-1))]; return k.t === 'one' ? t : k.t === 'pair' ? `一對 ${t}` : k.t === 'full' || k.t === 'four' ? `${NAME[k.t]} ${FACE[((k.v + 2) % 13) + 1]}` : `${NAME[k.t]} ${runOf(l)}`; };
const runOf = (l) => { const f = l.map(face), a = RUNS[RUN.get(f.slice().sort((x, y) => x - y).join())]; return `${FACE[a]} 到 ${FACE[((a + 3) % 13) + 1]}`; };
// What the cards that are left cost: one point each, more when there are many, and twice as much for every 2.
export const cost = (l) => l.length * (l.length === 13 ? 4 : l.length > 9 ? 3 : l.length > 7 ? 2 : 1) * 2 ** l.filter((c) => face(c) === 2).length;
const FIRST = card(3, 0);
export class Big2Game extends TableGame {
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
