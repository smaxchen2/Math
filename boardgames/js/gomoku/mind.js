// The computer opponent for 五子棋, written for this game. It keeps, for every empty point and both colours, what a stone there would make
// in each of the four directions, looks for wins by one four after another, and otherwise searches a few good moves deep.
import { forbidden } from './rules.js';
// What a stone makes in one line: 0 nothing, 1 half open two, 2 open two, 3 half open three, 4 open three, 5 four, 6 straight four, 7 five.
const TABLE = [new Int8Array(59049).fill(-1), new Int8Array(59049).fill(-1)], P3 = Array.from({ length: 10 }, (_, i) => 3 ** i);
function classify(cells, exact) {
  // cells: 11 cells, own stone in the middle; 0 empty, 1 own, 2 blocked
  const len = (a) => { let l = 5, r = 5; while (l > 0 && a[l - 1] === 1) l--; while (r < 10 && a[r + 1] === 1) r++; return r - l + 1; }, is5 = (a) => { const k = len(a); return exact ? k === 5 : k >= 5; }, near = (a, i) => { const [x, y] = i < 5 ? [i, 5] : [5, i]; for (let k = x; k <= y; k++) if (a[k] !== 1) return false; return true; };
  if (is5(cells)) return 7; if (exact && len(cells) > 5) return 0;
  const wins = (a) => { let n = 0; for (let i = 1; i < 10; i++) if (!a[i]) { a[i] = 1; if (near(a, i) && is5(a)) n++; a[i] = 0; } return n; };
  const w = wins(cells); if (w > 1) return 6; if (w === 1) return 5; let best = 0;
  for (let i = 1; i < 10; i++) if (!cells[i]) { cells[i] = 1; const k = wins(cells); if (k > 1) best = 4; else if (k && best < 3) best = 3; cells[i] = 0; if (best === 4) return 4; } if (best) return best;
  for (let i = 1; i < 10; i++) if (!cells[i]) { cells[i] = 1; for (let j = i + 1; j < 10; j++) if (!cells[j]) { cells[j] = 1; const k = wins(cells); if (k > 1) best = 2; else if (k && !best) best = 1; cells[j] = 0; if (best === 2) break; } cells[i] = 0; if (best === 2) return 2; }
  return best;
}
const WORTH = [0, 2, 9, 11, 42, 48, 0, 0], WIN = 1e6;
export class Mind {
  constructor(n, renju) {
    this.n = n; this.renju = renju; const S = (this.S = n + 10); this.b = new Uint8Array(S * S).fill(3); this.pts = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = (y + 5) * S + x + 5; this.b[p] = 0; this.pts.push(p); }
    this.D = [1, S, S + 1, 1 - S]; this.k = [0, 1].map(() => new Uint8Array(S * S * 4)); this.v = [0, 1].map(() => new Int32Array(S * S)); this.sum = [0, 0]; this.near = new Uint8Array(S * S); this.count = 0; this.log = []; this.zob = Array.from({ length: S * S * 2 }, () => Math.floor(Math.random() * 2 ** 48)); this.h1 = 0; this.h2 = 0;
    for (const p of this.pts) for (let d = 0; d < 4; d++) this.look(p, d);
  }
  p(i) { return (((i / this.n) | 0) + 5) * this.S + (i % this.n) + 5; }
  i(p) { return (((p / this.S) | 0) - 5) * this.n + (p % this.S) - 5; }
  look(p, d) {
    const s = this.D[d], b = this.b; let x0 = 0, x1 = 0; for (let j = 0, q = p - 5 * s; j < 10; j++, q += s) { if (j === 5) q += s; const c = b[q]; if (c) { x0 += (c === 1 ? 1 : 2) * P3[j]; x1 += (c === 2 ? 1 : 2) * P3[j]; } }
    for (let c = 0; c < 2; c++) { const x = c ? x1 : x0, t = TABLE[this.renju && !c ? 1 : 0]; let k = t[x]; if (k < 0) { const a = Array(11); let y = x; for (let j = 0; j < 10; j++) { a[j < 5 ? j : j + 1] = y % 3; y = (y / 3) | 0; } a[5] = 1; k = t[x] = classify(a, !!(this.renju && !c)); } const at = p * 4 + d, was = this.k[c][at]; if (was !== k) { this.k[c][at] = k; const dv = WORTH[k] - WORTH[was]; this.v[c][p] += dv; if (!b[p]) this.sum[c] += dv; } }
  }
  put(p, c) { this.b[p] = c + 1; this.count++; this.sum[0] -= this.v[0][p]; this.sum[1] -= this.v[1][p]; this.log.push(p); const S = this.S; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) this.near[p + y * S + x]++; for (let d = 0; d < 4; d++) { const s = this.D[d]; for (let j = -5; j <= 5; j++) { const q = p + j * s; if (j && this.b[q] !== 3) this.look(q, d); } } }
  take() { const p = this.log.pop(); this.b[p] = 0; this.count--; this.sum[0] += this.v[0][p]; this.sum[1] += this.v[1][p]; const S = this.S; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) this.near[p + y * S + x]--; for (let d = 0; d < 4; d++) { const s = this.D[d]; for (let j = -5; j <= 5; j++) { const q = p + j * s; if (j && this.b[q] !== 3) this.look(q, d); } } }
  // The strongest thing a stone of colour c makes at p. 8: two fours, 6.5: a four and an open three, 5.5: two open threes.
  threat(p, c) { const k = this.k[c], a = p * 4; let top = 0, f = 0, t = 0; for (let d = 0; d < 4; d++) { const x = k[a + d]; if (x > top) top = x; if (x >= 5) f++; else if (x === 4) t++; } if (top === 7) return 9; if (this.renju && !c && (f > 1 || t > 1 || top === 6)) return this.bad(p) ? -1 : top === 6 ? 7 : f ? (t ? 6 : 5) : 5.5; if (top === 6 || f > 1) return 7; if (f && t) return 6; if (f) return 5; return t > 1 ? 4.5 : top; }
  bad(p) { const n = this.n; const bd = (this.tmp ??= new Uint8Array(n * n)); for (let i = 0; i < n * n; i++) bd[i] = this.b[this.p(i)]; if (bd[this.i(p)]) return true; return !!forbidden(bd, n, this.i(p)); }
  ok(p, c) { return !(this.renju && !c) || !this.risky(p) || !this.bad(p); }
  risky(p) { let f = 0, t = 0; const s = this.D; for (let d = 0; d < 4; d++) { const x = this.k[0][p * 4 + d]; if (x === 7) return false; if (x >= 5) f++; else if (x === 4) t++; if (x === 0) { let r = 1; for (let q = p + s[d]; this.b[q] === 1; q += s[d]) r++; for (let q = p - s[d]; this.b[q] === 1; q -= s[d]) r++; if (r > 5) return true; } if (x === 6) f++; } return f > 1 || t > 1; }
  // Can c win by playing a four every time? Returns the first move, or 0.
  vcf(c, deep, stop) {
    if (performance.now() > stop) return 0; const o = 1 - c, must = []; let mine = 0; for (const p of this.pts) if (!this.b[p] && this.near[p]) { const a = this.threat(p, c); if (a === 9) return p; if (a === 7) mine = mine || p; if (this.threat(p, o) === 9) must.push(p); }
    if (must.length > 1) return 0; if (mine && !must.length) return mine; if (deep <= 0) return 0;
    const list = must.length ? (this.threat(must[0], c) >= 5 ? must : []) : this.pts.filter((p) => !this.b[p] && this.near[p] && this.threat(p, c) >= 5); if (list.length > 1) list.sort((a, b) => this.v[c][b] - this.v[c][a]);
    for (const p of list) { this.put(p, c); let reply = 0, n = 0; for (const s of this.D) for (const g of [s, -s]) for (let j = 1, q = p + g; j <= 4; j++, q += g) { if (this.b[q] === c + 1) continue; if (!this.b[q] && this.threat(q, c) === 9 && q !== reply) { reply = q; n++; } break; } let win = n > 1; if (n === 1) { if (!this.ok(reply, o)) win = true; else { this.put(reply, o); win = this.five(reply, o) ? false : !!this.vcf(c, deep - 1, stop); this.take(); } } this.take(); if (win) return p; if (performance.now() > stop) return 0; }
    return 0;
  }
  five(p, c) { for (let d = 0; d < 4; d++) { let r = 1; const s = this.D[d]; for (let q = p + s; this.b[q] === c + 1; q += s) r++; for (let q = p - s; this.b[q] === c + 1; q -= s) r++; if (this.renju && !c ? r === 5 : r >= 5) return true; } return false; }
  // Moves worth looking at for c, best first. A lone entry is forced.
  moves(c, width) {
    const o = 1 - c, all = []; let five = 0, stop5 = 0, four = 0, danger = false;
    for (const p of this.pts) if (!this.b[p] && this.near[p]) { const a = this.threat(p, c), e = this.threat(p, o); if (a < 0) continue; if (a === 9) five = p; if (e === 9) stop5 = p; if (a >= 7) four = four || p; if (e >= 7) danger = true; all.push([p, a, e, this.v[c][p] * 1.15 + this.v[o][p] + (a >= 6 ? 400 : a === 4.5 ? 160 : 0) + (e >= 6 ? 300 : e === 4.5 ? 120 : 0)]); }
    if (five) return { win: 1, list: [five] }; if (stop5) return { list: [stop5] }; if (four) return { win: 3, list: [four] }; let l = all; if (danger) { const d = all.filter(([, a, e]) => a >= 5 || e >= 5); if (d.length) l = d; }
    l.sort((x, y) => y[3] - x[3]); return { list: l.slice(0, width).map((x) => x[0]), marks: l.slice(0, width).map((x) => x[3]) };
  }
  worth(c) { const o = 1 - c; return this.sum[c] * 1.3 - this.sum[o]; }
  dive(c, deep, a, b, ply, width, stop) {
    if ((++this.seen & 127) === 0 && performance.now() > stop) throw this; const m = this.moves(c, width); if (!m.list.length) return 0; if (m.win) return WIN - ply - m.win; if (deep <= 0 && m.list.length > 1) return this.worth(c);
    let best = -WIN; for (const p of m.list) { this.put(p, c); let v; try { v = -this.dive(1 - c, m.list.length === 1 ? deep : deep - 1, -b, -a, ply + 1, width, stop); } finally { this.take(); } if (v > best) best = v; if (v > a) a = v; if (a >= b) break; } return best;
  }
}
export const LEVEL = { easy: { depth: 0, blind: 0.45, spread: 26 }, normal: { depth: 2, width: 8, spread: 9 }, hard: { depth: 4, width: 11, vcf: 6, spread: 2 }, max: { depth: 12, width: 14, vcf: 14 } };
// q: {n, renju, moves: board indexes, level, ms}. Returns {move, score}.
export function best(q, rnd = Math.random) {
  const M = new Mind(q.n, q.renju), L = LEVEL[q.level] || LEVEL.normal, c = q.moves.length % 2, o = 1 - c, mid = (q.n * q.n - 1) / 2, t0 = performance.now(), end = t0 + (q.ms || 1200); q.moves.forEach((i, k) => M.put(M.p(i), k % 2)); M.seen = 0; const out = (p, score = 0) => ({ move: M.i(p), score });
  if (!q.moves.length) return { move: mid, score: 0 }; const first = q.moves[0], mx = mid % q.n, d = [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [1, 0], [0, -1], [-1, 0]];
  if (q.moves.length === 1) { const x = first % q.n, y = (first / q.n) | 0, l = d.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a > 1 && b > 1 && a < q.n - 2 && b < q.n - 2).sort((a, b) => Math.hypot(a[0] - mx, a[1] - mx) - Math.hypot(b[0] - mx, b[1] - mx)); const near = l.slice(0, q.level === 'max' ? 2 : 4), [a, b] = near[Math.floor(rnd() * near.length)] || [mx, mx]; return { move: b * q.n + a, score: 0 }; }
  const m = M.moves(c, L.width || 12); if (!m.list.length) { const l = M.pts.filter((p) => !M.b[p] && M.ok(p, c)); return l.length ? out(l[Math.floor(rnd() * l.length)]) : null; }
  if (m.win === 1) return out(m.list[0], WIN); const draw = (l, marks, t) => { const top = Math.max(...marks), w = marks.map((x) => Math.exp((x - top) / t)); let r = rnd() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l[0]; };
  if (m.list.length === 1 && !(q.level === 'easy' && !m.win && rnd() < 0.08)) return out(m.list[0], m.win ? WIN : 0);
  if (q.level === 'easy') { // sees its own fours and fives, often misses what the other side is up to
    const l = M.pts.filter((p) => !M.b[p] && M.near[p] && M.ok(p, c)), miss = rnd() < L.blind, marks = l.map((p) => { const e = M.threat(p, o); return M.v[c][p] + (miss ? 0.15 : 0.8) * M.v[o][p] + (e >= 7 && !miss ? 60 : 0); }); return out(draw(l, marks, L.spread)); }
  if (L.vcf) { const w = M.vcf(c, L.vcf, t0 + (end - t0) * 0.3); if (w) return out(w, WIN); }
  let pick = m.list[0], score = 0, marks = m.list.map(() => 0), list = m.list.slice();
  // When the other side could win by fours, keep only moves that stop it.
  if (L.vcf && list.length > 1) { const w = M.vcf(o, L.vcf, t0 + (end - t0) * 0.45); if (w) { const cand = [...new Set([...list, w, ...M.pts.filter((p) => !M.b[p] && M.near[p] && (M.threat(p, c) >= 5 || M.v[o][p] > 20) && M.ok(p, c))])].slice(0, 40), stops = cand.filter((p) => { if (!M.ok(p, c)) return false; M.put(p, c); const x = M.vcf(o, L.vcf, t0 + (end - t0) * 0.7); M.take(); return !x; }); if (stops.length) { list = stops.slice(0, L.width); marks = list.map(() => 0); pick = list[0]; } } }
  for (let depth = 1; depth <= L.depth; depth++) {
    const got = []; let a = -WIN; try { for (const p of list) { M.put(p, c); let v; try { v = -M.dive(o, depth - 1, -WIN, L.spread ? WIN : -a, 1, L.width, end); } finally { M.take(); } got.push([p, v]); if (v > a) a = v; } } catch (e) { if (e !== M) throw e; if (got.length) { const g = got.slice().sort((x, y) => y[1] - x[1])[0]; if (got[0][0] === list[0] && g[1] > got[0][1]) { pick = g[0]; score = g[1]; } } break; }
    got.sort((x, y) => y[1] - x[1]); list = got.map((x) => x[0]); marks = got.map((x) => x[1]); pick = list[0]; score = marks[0]; if (Math.abs(score) > WIN - 100 || performance.now() > t0 + (end - t0) * 0.6) break;
  }
  if (L.spread && Math.abs(score) < WIN - 100) { const top = marks[0], l = list.filter((_, i) => top - marks[i] < L.spread * 4); return out(draw(l, l.map((_, i) => marks[i]), L.spread), score); }
  return out(pick, score);
}
