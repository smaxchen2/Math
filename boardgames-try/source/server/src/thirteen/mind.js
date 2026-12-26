// The computer players of 十三支. Every way to lay the thirteen cards out is looked at; the chances of each row come from hands that were laid out before.
import { some } from '../cards/deck.js';
import { strength, kindOf, worth, special, SPECIAL, tidy, lay } from './rules.js';
import { ODDS } from './odds.js';
// How often a row of this strength wins against one other player, from a table of what people lay there.
function chance(row, v) { const t = ODDS[row]; let a = 0, b = t.length; while (a < b) { const m = (a + b) >> 1; if (t[m] < v) a = m + 1; else b = m; } let c = a; while (c < t.length && t[c] === v) c++; return (a + c) / 2 / t.length; }
// All sensible ways: five of the thirteen for the last row, five of the other eight for the middle one. Calls f(front, middle, back, strengths);
// a row is a number with one bit for each card.
const BITS = (n, k) => [...some(Array.from({ length: n }, (_, i) => i), k)], FIVE = BITS(13, 5), THREE = BITS(13, 3), OF8 = BITS(8, 5), V = new Float64Array(1 << 13), FULL = (1 << 13) - 1;
function ways(hand, f) {
  const bits = (l) => l.reduce((a, i) => a | (1 << i), 0), five = FIVE.map((l) => { const m = bits(l); V[m] = strength(l.map((i) => hand[i])); return m; }); for (const l of THREE) V[bits(l)] = strength(l.map((i) => hand[i]));
  for (const b of five) { const vb = V[b], rest = []; for (let i = 0; i < 13; i++) if (!(b & (1 << i))) rest.push(1 << i); for (const o of OF8) { const m = rest[o[0]] | rest[o[1]] | rest[o[2]] | rest[o[3]] | rest[o[4]], vm = V[m]; if (vm > vb) continue; const a = FULL ^ b ^ m, va = V[a]; if (va <= vm) f(a, m, b, va, vm, vb); } }
}
const cards = (hand, m) => hand.filter((_, i) => m & (1 << i));
// The most points one can expect against each other player.
export function layout(hand, how = 'sharp', rnd = Math.random, loose = 0) {
  let best = null, top = -1e9; const memo = [new Map(), new Map(), new Map()], P = (r, v) => { let x = memo[r].get(v); if (x == null) memo[r].set(v, (x = [chance(r, v), worth(r, v)])); return x; };
  ways(hand, (a, m, b, va, vm, vb) => {
    let s; if (how === 'back') s = vb * 1e6 + vm + va / 1e6; else { const [pa, wa] = P(0, va), [pm, wm] = P(1, vm), [pb, wb] = P(2, vb); if (how === 'even') s = pa + pm + pb; else { const win = pa * pm * pb, lose = (1 - pa) * (1 - pm) * (1 - pb); s = pa * wa - (1 - pa) * 1.05 + pm * wm - (1 - pm) * 1.1 + pb * wb - (1 - pb) * 1.05 + win * (wa + wm + wb) * 1.25 - lose * 3.9; } if (loose) s += rnd() * loose; } if (s > top) { top = s; best = [a, m, b]; }
  });
  return best.map((m) => tidy(cards(hand, m)));
}
const LEVEL = { easy: ['back', 0], normal: ['even', 0.8], hard: ['sharp', 0.5], max: ['sharp', 0] };
export function best(v, level = 'normal', ms = 0, rnd = Math.random) {
  const [how, loose] = LEVEL[level] || LEVEL.normal, sp = special(v.hand), rows = sp ? null : layout(v.hand, how, rnd, loose); void ms; if (sp && (level !== 'easy' || SPECIAL[sp][1] > 4)) return { m: '!' + lay([v.hand]) }; return { m: lay(rows || layout(v.hand, how, rnd, loose)) };
}
// Several good ways for the button that lays out by itself: the best one, then others with other kinds.
export function ideas(hand, n = 4) { const out = [], seen = new Set(), all = []; const P = (r, v) => chance(r, v) * worth(r, v) - (1 - chance(r, v)); ways(hand, (a, m, b, va, vm, vb) => { const k = kindOf(va) * 100 + kindOf(vm) * 10 + kindOf(vb), old = all[k], s = P(0, va) + P(1, vm) + P(2, vb); if (!old || s > old[0]) all[k] = [s, a, m, b]; }); const first = layout(hand); out.push(first); seen.add(lay(first)); for (const [, a, m, b] of all.filter(Boolean).sort((x, y) => y[0] - x[0])) { if (out.length >= n) break; const r = [a, m, b].map((q) => tidy(cards(hand, q))), key = lay(r); if (!seen.has(key)) { seen.add(key); out.push(r); } } return out; }
