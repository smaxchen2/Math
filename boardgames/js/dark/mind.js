// The computer opponent for 暗棋. It knows what anyone at the board knows: the open pieces and which kinds are still face down.
// Moves are searched a few turns deep; for turning a piece over it weighs every kind that could appear.
import { movesOf, ix, W, H, beats } from './rules.js';
const BASE = { k: 60, a: 34, b: 17, r: 9, n: 6, c: 20, p: 5 }, low = (p) => p.toLowerCase(), red = (p) => p < 'a', near = (i) => { const x = i % W, r = []; if (x) r.push(i - 1); if (x < W - 1) r.push(i + 1); if (i >= W) r.push(i - W); if (i < W * (H - 1)) r.push(i + W); return r; }, NEAR = Array.from({ length: 32 }, (_, i) => near(i));
class Eye {
  constructor(v, end) { this.bd = v.bd.slice(); this.left = { ...v.left }; this.end = end; this.n = 0; }
  // What a piece is worth depends on what can still take it: a general is worth less while many soldiers live.
  worth(side) {
    const live = {}; for (const p of this.bd) if (p && p !== 'x') live[p] = (live[p] || 0) + 1; for (const [p, k] of Object.entries(this.left)) live[p] = (live[p] || 0) + k; const has = (p, r) => live[r ? p.toUpperCase() : p] || 0; let v = 0;
    const val = (p) => { const r = red(p), t = low(p); let x = BASE[t]; if (t === 'k') x = 62 - 6 * has('p', !r); if (t === 'p') x = has('k', !r) ? 9 : 3; if (t === 'a' && !has('k', !r)) x += 10; if (t === 'b' && !has('k', !r) && !has('a', !r)) x += 10; return x; };
    for (const [p, k] of Object.entries(live)) v += (red(p) === (side === 'r') ? 1 : -1) * k * val(p);
    // Leaning towards the enemy pieces one could take, and away from those that could take us, decides otherwise equal positions.
    const open = !this.bd.includes('x'); for (let i = 0; i < 32; i++) { const p = this.bd[i]; if (!p || p === 'x') continue; const s = red(p) === (side === 'r') ? 1 : -1; let best = 0; for (let j = 0; j < 32; j++) { const q = this.bd[j]; if (!q || q === 'x' || red(q) === red(p) || !beats(p, q)) continue; const d = Math.abs((i % W) - (j % W)) + Math.abs(((i / W) | 0) - ((j / W) | 0)), g = BASE[low(q)] / (d + 3); if (g > best) best = g; } v += s * best * (open ? 1.1 : 0.4); if (open) { let f = 0; for (const j of NEAR[i]) if (!this.bd[j]) f++; v += s * f * 0.25; } } return v;
  }
  list(side) { const l = movesOf(this.bd, side).filter((m) => m.length > 2), gain = (m) => { const q = this.bd[ix(m.slice(2))]; return q ? BASE[low(q)] : 0; }; return l.sort((a, b) => gain(b) - gain(a)); }
  dive(side, deep, a, z) {
    if ((++this.n & 63) === 0 && performance.now() > this.end) throw this; const l = this.list(side), shut = this.bd.includes('x'); if (!l.length && !shut) return -900 - deep; if (deep <= 0) { const calm = this.worth(side); if (calm >= z) return calm; let v = calm; for (const m of l) { const b = ix(m.slice(2)), q = this.bd[b]; if (!q) break; const i = ix(m), p = this.bd[i]; this.bd[b] = p; this.bd[i] = ''; let w; try { w = -this.dive(side === 'r' ? 'b' : 'r', -1, -z, -Math.max(a, v)); } finally { this.bd[i] = p; this.bd[b] = q; } if (w > v) v = w; if (v >= z) break; } return v; }
    let best = shut ? this.worth(side) - 2 : -999; if (best > a) a = best; if (a >= z) return best; // turning something over instead is about as good as standing still
    for (const m of l) { const v = this.step(m, () => -this.dive(side === 'r' ? 'b' : 'r', deep - 1, -z, -a)); if (v > best) best = v; if (v > a) a = v; if (a >= z) break; } return best;
  }
  step(m, f) { const i = ix(m), b = ix(m.slice(2)), p = this.bd[i], q = this.bd[b]; this.bd[b] = p; this.bd[i] = ''; try { return f(); } finally { this.bd[i] = p; this.bd[b] = q; } }
  // The average over everything that may lie here.
  turn(m, side, deep) { const i = ix(m); let sum = 0, all = 0; for (const [p, k] of Object.entries({ ...this.left })) { if (!k) continue; this.bd[i] = p; this.left[p]--; let v; try { v = -this.dive(side === 'r' ? 'b' : 'r', deep, -9999, 9999); } finally { this.left[p]++; this.bd[i] = 'x'; } sum += v * k; all += k; } return all ? sum / all : 0; }
}
export const LEVEL = { easy: { depth: 1, spread: 14, blind: 0.35 }, normal: { depth: 2, spread: 5, blind: 0 }, hard: { depth: 4, spread: 1.2 }, max: { depth: 9, spread: 0 } };
export function best(v, level = 'normal', ms = 900, rnd = Math.random) {
  const L = LEVEL[level] || LEVEL.normal, side = v.side[v.seat], all = movesOf(v.bd, side), t0 = performance.now(), E = new Eye(v, t0 + ms); if (!all.length) return null; const hid = all.filter((m) => m.length === 2), go = all.filter((m) => m.length > 2); if (!side) return { m: hid[Math.floor(rnd() * hid.length)] }; if (all.length === 1) return { m: all[0] };
  let marks = new Map(), base = E.worth(side); const other = side === 'r' ? 'b' : 'r', back = E.bd.slice();
  // Of the face-down pieces, look first at those next to open ones; the rest all count the same.
  const want = hid.map((m) => [m, NEAR[ix(m)].filter((j) => v.bd[j] && v.bd[j] !== 'x').length + (v.bd.some((p, j) => p && p !== 'x' && low(p) === 'c' && (j % W === ix(m) % W || ((j / W) | 0) === ((ix(m) / W) | 0))) ? 0.5 : 0) + rnd() * 0.2]).sort((a, b) => b[1] - a[1]), looked = want.slice(0, 7).map((x) => x[0]);
  for (const m of all) marks.set(m, base - 5);
  try { for (let d = 1; d <= L.depth; d++) { const got = new Map(); for (const m of go) got.set(m, E.step(m, () => -E.dive(other, d - 1, -9999, 9999))); for (const m of looked) got.set(m, E.turn(m, side, Math.min(d - 1, 1)) + 0.4); for (const [m, x] of got) marks.set(m, x); if (performance.now() > t0 + ms * 0.45) break; } } catch (e) { if (e !== E) throw e; E.bd = back; }
  let list = [...go, ...looked]; if (L.blind && rnd() < L.blind) list = hid.length && rnd() < 0.6 ? hid : list; const top = Math.max(...list.map((m) => marks.get(m))); if (!L.spread) { const l = list.filter((m) => marks.get(m) > top - 0.01); return { m: l[Math.floor(rnd() * l.length)], score: top }; }
  const w = list.map((m) => Math.exp((marks.get(m) - top) / L.spread)); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return { m: list[i], score: marks.get(list[i]) }; return { m: list[0], score: top };
}
