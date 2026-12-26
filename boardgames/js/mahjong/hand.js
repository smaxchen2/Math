// What a hand is made of, how far it is from winning and which tiles it waits for. A winning hand is five sets and a pair; sets on the table count.
import { countsOf } from './tiles.js';

// Every way to cut the tiles into n sets and one pair. A set is [kind, 1] for three alike or [kind, 0] for a run that starts there.
export function splits(counts, n) {
  const c = counts.slice(), out = [];
  const sets = (k, left, pair, got) => {
    while (k < 34 && !c[k]) k++;
    if (k === 34) { if (!left && pair >= 0) out.push({ pair, sets: got.slice() }); return; }
    if (pair < 0 && c[k] >= 2) { c[k] -= 2; sets(k, left, k, got); c[k] += 2; }
    if (!left) return;
    if (c[k] >= 3) { c[k] -= 3; got.push([k, 1]); sets(k, left - 1, pair, got); got.pop(); c[k] += 3; }
    if (k < 27 && k % 9 < 7 && c[k + 1] && c[k + 2]) { c[k]--; c[k + 1]--; c[k + 2]--; got.push([k, 0]); sets(k, left - 1, pair, got); got.pop(); c[k]++; c[k + 1]++; c[k + 2]++; }
  };
  sets(0, n, -1, []); const seen = new Set();
  return out.filter((s) => { const id = s.pair + ':' + s.sets.map((x) => x.join('.')).sort().join(); return !seen.has(id) && seen.add(id); });
}

// For one suit: the fewest tiles still missing to have s sets (0-5) without a pair [s] and with one [6 + s].
const memo = new Map(), FAR = 99;
function runSuit(h) {
  // From the lowest number up. a and b are the runs begun one and two numbers earlier, which need this number too.
  let now = new Map([[0, 0]]); const id = (a, b, s, p) => a + b * 5 + s * 25 + p * 150;
  for (let i = 0; i < 9; i++) {
    const next = new Map();
    for (const [key, cost] of now) {
      const p = Math.floor(key / 150), s = Math.floor(key / 25) % 6, b = Math.floor(key / 5) % 5, a = key % 5;
      for (let r = 0; r <= (i < 7 ? Math.min(4 - a - b, 5 - s) : 0); r++) for (let t = 0; t <= (s + r < 5 ? 1 : 0); t++) for (let q = 0; q <= 1 - p; q++) {
        const need = a + b + r + t * 3 + q * 2; if (need > 4) continue;
        const k = id(r, a, s + r + t, p + q), v = cost + Math.max(0, need - h[i]); if (!(next.get(k) <= v)) next.set(k, v);
      }
    }
    now = next;
  }
  const out = new Uint8Array(12).fill(FAR); for (let p = 0; p < 2; p++) for (let s = 0; s < 6; s++) out[p * 6 + s] = now.get(id(0, 0, s, p)) ?? FAR; return out;
}
function honorSuit(h) {
  let now = new Uint8Array(12).fill(FAR); now[0] = 0;
  for (let i = 0; i < 7; i++) { const next = now.slice(); for (let p = 0; p < 2; p++) for (let s = 0; s < 6; s++) { const v = now[p * 6 + s]; if (v === FAR) continue; if (s < 5) next[p * 6 + s + 1] = Math.min(next[p * 6 + s + 1], v + Math.max(0, 3 - h[i])); if (!p) next[6 + s] = Math.min(next[6 + s], v + Math.max(0, 2 - h[i])); } now = next; }
  return now;
}
function suit(c, from, size) {
  let key = size === 7 ? 1 : 0; for (let i = 0; i < size; i++) key = key * 5 + c[from + i]; if (size === 7) key += 1e7;
  let t = memo.get(key); if (!t) { if (memo.size > 60000) memo.clear(); memo.set(key, (t = size === 9 ? runSuit(c.subarray(from, from + 9)) : honorSuit(c.subarray(from, from + 7)))); } return t;
}
// How many tiles are still missing for n sets and a pair. 0 is a winning hand, 1 is ready.
export function missing(counts, n) {
  let best = suit(counts, 0, 9);
  for (const t of [suit(counts, 9, 9), suit(counts, 18, 9), suit(counts, 27, 7)]) {
    const mix = new Uint8Array(12).fill(FAR);
    for (let s = 0; s <= n; s++) for (let u = 0; s + u <= n; u++) { mix[s + u] = Math.min(mix[s + u], best[s] + t[u]); mix[6 + s + u] = Math.min(mix[6 + s + u], best[6 + s] + t[u], best[s] + t[6 + u]); }
    best = mix;
  }
  return best[6 + n];
}
// The kinds that complete a hand of 3n + 1 tiles.
export function waits(counts, n) {
  if (missing(counts, n) !== 1) return []; const out = [];
  for (let k = 0; k < 34; k++) if (counts[k] < 4) { counts[k]++; if (!missing(counts, n)) out.push(k); counts[k]--; } return out;
}
export const wins = (counts, n) => missing(counts, n) === 0;
// For a hand with one tile too many: each kind that can go so that the rest is ready, with what it then waits for.
export function readyBy(kinds, n) { const c = countsOf(kinds), out = new Map(); if (missing(c, n) > 1) return out; for (let k = 0; k < 34; k++) if (c[k]) { c[k]--; const w = waits(c, n); if (w.length) out.set(k, w); c[k]++; } return out; }
