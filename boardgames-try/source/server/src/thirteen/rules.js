// 十三支: thirteen cards laid out in three rows of 3, 5 and 5, each row at least as strong as the one in front of it. Everybody lays out at the
// same time, then every two players compare row by row. Points only. No screens in here.
import { TableGame } from '../table/game.js';
import { deck, face, suit, read, write } from '../cards/deck.js';
export const tall = (c) => (face(c) + 11) % 13, sort = (l) => l.slice().sort((a, b) => tall(b) - tall(a) || suit(b) - suit(a));
export const KIND = ['烏龍', '一對', '兩對', '三條', '順子', '同花', '葫蘆', '鐵支', '同花順'];
// The strength of a row as one number: the kind first, then the cards that decide, from the highest on. A 2 3 4 5 comes right below 10 J Q K A.
export function strength(l) {
  const n = l.length, t = l.map(tall).sort((a, b) => b - a), by = []; for (const x of t) { const e = by.find((y) => y[0] === x); if (e) e[1]++; else by.push([x, 1]); } by.sort((a, b) => b[1] - a[1] || b[0] - a[0]); let k = 0, key = by.map((x) => x[0]);
  if (by[0][1] === 4) k = 7; else if (by[0][1] === 3) k = by[1]?.[1] === 2 ? 6 : 3; else if (by[0][1] === 2) k = by[1]?.[1] === 2 ? 2 : 1;
  else if (n === 5) { const flush = l.every((c) => suit(c) === suit(l[0])), low = t[0] === 12 && t[1] === 3, run = t[0] - t[4] === 4 || low; if (run) key = [low ? 11.5 : t[0] === 12 ? 12 : t[0]]; k = run ? (flush ? 8 : 4) : flush ? 5 : 0; }
  let v = k; for (let i = 0; i < 5; i++) v = v * 14 + (key[i] != null ? key[i] + 1 : 0); return v;
}
const BASE = 14 ** 5; export const kindOf = (v) => Math.floor(v / BASE);
export const ROWS = [3, 5, 5], ROW = ['頭墩', '中墩', '尾墩'];
export const split = (l) => [l.slice(0, 3), l.slice(3, 8), l.slice(8)];
// The rows in order? '' or what is wrong.
export function fault(rows) { const [a, b, c] = rows.map(strength); return b > c ? '中墩比尾墩大，要換一下' : a > b ? '頭墩比中墩大，要換一下' : ''; }
// What winning a row brings: more for strong things in unusual places.
export const worth = (row, v) => { const k = kindOf(v); return row === 0 ? (k === 3 ? 3 : 1) : row === 1 ? { 6: 2, 7: 8, 8: 10 }[k] || 1 : { 7: 4, 8: 5 }[k] || 1; };
// Hands that win without comparing: name and points.
export const SPECIAL = { dragon2: ['清一色一條龍', 26], dragon: ['一條龍', 13], pairs: ['六對半', 4], runs: ['三順子', 4], suits: ['三同花', 4] };
export function special(l) {
  const by = Array(13).fill(0), su = Array(4).fill(0); for (const c of l) { by[tall(c)]++; su[suit(c)]++; } if (by.every((n) => n === 1)) return su.includes(13) ? 'dragon2' : 'dragon'; if (by.reduce((a, n) => a + (n >> 1), 0) === 6) return 'pairs'; if (threeSuits(su)) return 'suits'; return threeRuns(by) ? 'runs' : null;
}
const threeSuits = (su) => { const go = (left, s) => !left.length || su.some((n, i) => s[i] + left[0] <= n && ((s[i] += left[0]), go(left.slice(1), s) || ((s[i] -= left[0]), false))); return go([5, 5, 3], [0, 0, 0, 0]) && su.every((n) => [0, 3, 5, 8, 10, 13].includes(n)); };
// Runs of 5, 5 and 3 that use up all cards; A may stand below the 2 or above the K.
function threeRuns(by) { const go = (b, left) => { if (!left.length) return b.every((n) => !n); const k = left[0]; for (let a = -1; a + k <= 13; a++) { const r = Array.from({ length: k }, (_, i) => (a + i + 13) % 13); if (r.every((t) => b[t] > 0)) { const c = b.slice(); r.forEach((t) => c[t]--); if (go(c, left.slice(1))) return true; } } return false; }; return go(by, [5, 5, 3]); }
// Two players, seen from the first: points for each row, and what they come to. All three rows won counts twice.
export function meet(a, b) {
  if (a.sp || b.sp) { const x = a.sp ? SPECIAL[a.sp][1] : 0, y = b.sp ? SPECIAL[b.sp][1] : 0; return { rows: null, sum: x > y ? x : x < y ? -y : 0, shot: 0 }; }
  const rows = [0, 1, 2].map((i) => (a.v[i] > b.v[i] ? worth(i, a.v[i]) : a.v[i] < b.v[i] ? -worth(i, b.v[i]) : 0)), shot = rows.every((x) => x > 0) ? 1 : rows.every((x) => x < 0) ? -1 : 0; return { rows, sum: rows.reduce((x, y) => x + y, 0) * (shot ? 2 : 1), shot };
}
export class ThirteenGame extends TableGame {
  deal(rnd) { const d = deck(rnd), n = this.opts.sum.length; this.n = n; this.hands = Array.from({ length: n }, (_, s) => sort(d.slice(s * 13, s * 13 + 13))); this.laid = Array(n).fill(null); }
  due() { return this.end ? [] : this.laid.map((l, i) => (l ? -1 : i)).filter((i) => i >= 0); }
  // A move is the thirteen cards from front to back, or '!' and the cards for a special hand.
  why(s, m) { const sp = m[0] === '!', l = read(sp ? m.slice(1) : m); if (!l || l.length !== 13 || l.some((c) => !this.hands[s].includes(c))) return '看不懂這一步'; if (sp) return special(l) ? '' : '這不是特殊牌型'; return fault(split(l)); }
  act(s, m) { const sp = m[0] === '!', l = read(sp ? m.slice(1) : m), rows = split(l); this.laid[s] = { rows, v: rows.map(strength), sp: sp ? special(l) : null }; if (this.laid.every(Boolean)) this.finish(); }
  finish() {
    const n = this.n, got = Array(n).fill(0), rows = Array.from({ length: n }, () => [0, 0, 0]), shots = [], pair = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const r = meet(this.laid[a], this.laid[b]); pair.push([a, b, r]); if (r.shot) shots.push(r.shot > 0 ? [a, b] : [b, a]); r.rows?.forEach((x, i) => { rows[a][i] += x; rows[b][i] -= x; }); }
    // Shooting everybody else counts twice again; that needs at least three others.
    const all = n > 3 ? this.laid.findIndex((_, s) => shots.filter((x) => x[0] === s).length === n - 1) : -1; for (const [a, b, r] of pair) { const k = all === a || all === b ? 2 : 1; got[a] += r.sum * k; got[b] -= r.sum * k; }
    const top = Math.max(...got), first = got.filter((x) => x === top).length === 1 ? got.indexOf(top) : null; this.end = { winner: first, why: all >= 0 ? '全壘打' : '這一局分數最高', got, rows, shots, all, sum: this.opts.sum.map((x, i) => x + got[i]), last: this.opts.hand >= this.opts.of };
  }
  view(seat, open) { const s = seat < 0 ? 0 : seat, o = this.opts; return { kind: 'thirteen', n: this.n, seat: s, due: this.due(), moves: this.moves.length, end: this.end, hand: this.hands[s].slice(), ready: this.laid.map(Boolean), mine: this.laid[s], no: o.hand, of: o.of, sum: this.end?.sum || o.sum, ...((this.end || open) && { laid: this.laid.slice() }) }; }
}
// The cards of a row as one likes to see them: what belongs together first.
export function tidy(l) { const n = (c) => l.filter((x) => face(x) === face(c)).length, f = l.map(face), low = l.length === 5 && [4, 8].includes(kindOf(strength(l))) && f.includes(1) && f.includes(2); return l.slice().sort((a, b) => n(b) - n(a) || (low ? face(b) - face(a) : tall(b) - tall(a)) || suit(b) - suit(a)); }
export const lay = (rows) => write(rows.flat());
