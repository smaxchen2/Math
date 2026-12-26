// The computer players of 三國棋. They think as if the other two worked together against them: careful, and quick to search.
import { LINES, HORSE, HORSE_FROM, GUARD, KING, PRIEST, SOLDIER, SOLDIER_FROM, kind, from, owner, half, rank, file, movesOf } from './rules.js';
const KIND = new Int8Array(64), OWN = new Int8Array(64), HOME = new Int8Array(64); for (let c = 1; c < 64; c++) { KIND[c] = kind(c); OWN[c] = owner(c); HOME[c] = from(c); } OWN[0] = -1;
const BASE = [0, 200, 200, 900, 400, 450, 100];
// What a piece is worth on a point, in hundredths of a soldier.
const VAL = Array.from({ length: 64 }, (_, c) => Int16Array.from({ length: 135 }, (_, p) => {
  if (!c) return 0; const k = kind(c), home = half(p) === from(c), own = owner(c) === from(c), r = rank(p), mid = 4 - Math.abs(file(p) - 4); let v = BASE[k];
  if (k === 0) return r ? -25 * r : mid === 4 ? 0 : -8; if (k === 1 || k === 2) return own ? v + (mid === 4 ? 6 : 0) : 25; if (k === 3) return v + (r ? 14 : home ? -14 : 24) + mid * 2; if (k === 4) return v + (home ? (r ? 0 : -35) : 25) + mid * 4 - (r === 0 && !home ? 30 : 0); if (k === 5) return v + (home ? (r === 2 ? mid * 5 : 0) : r === 0 ? 30 : 8) + mid;
  return home ? v + (r === 4 ? 25 + mid * 2 : mid * 2) : [115, 205, 215, 185, 160][r] + mid * 7;
}));
const RND = (() => { let x = 0x2545f491; const n = () => ((x ^= x << 13), (x ^= x >>> 17), (x ^= x << 5), x | 0); return [0, 1].map(() => Array.from({ length: 64 }, () => Int32Array.from({ length: 135 }, n))).concat([[Int32Array.from({ length: 3 }, n), Int32Array.from({ length: 3 }, n)]]); })();
const SIZE = 1 << 17, WIN = 1e6; let KEYS, INFO, SCORE, BEST;
class Mind {
  constructor(v, me) { this.bd = Int8Array.from(v.bd); this.me = me; this.alive = v.alive.slice(); this.sum = [0, 0, 0]; this.king = [-1, -1, -1]; this.a = 0; this.b = 0; this.nodes = 0; this.hist = new Int32Array(135 * 135); this.kill = Array.from({ length: 64 }, () => [0, 0]); this.bd.forEach((c, p) => { if (c) this.put(p, c); }); KEYS ??= new Int32Array(SIZE); INFO ??= new Int32Array(SIZE); SCORE ??= new Int32Array(SIZE); BEST ??= new Int32Array(SIZE); KEYS.fill(0); }
  put(p, c) { this.sum[OWN[c]] += VAL[c][p]; if (KIND[c] === 0) this.king[OWN[c]] = p; this.a ^= RND[0][c][p]; this.b ^= RND[1][c][p]; }
  drop(p, c) { this.sum[OWN[c]] -= VAL[c][p]; if (KIND[c] === 0) this.king[OWN[c]] = -1; this.a ^= RND[0][c][p]; this.b ^= RND[1][c][p]; }
  // Who else could take on p: -1 for nobody.
  hit(p, me) {
    const bd = this.bd; for (const [head, one, two] of LINES[p]) { let n = 0, stop = false; for (const t of head) { const c = bd[t]; if (!c) continue; n++; const o = OWN[c]; if (o !== me && (n === 1 ? KIND[c] === 3 || KIND[c] === 0 : KIND[c] === 5)) return o; if (n === 2) { stop = true; break; } } if (stop || !one) continue; for (const w of [one, two]) { let k = n; for (const t of w) { const c = bd[t]; if (!c) continue; k++; const o = OWN[c]; if (o !== me && (k === 1 ? KIND[c] === 3 || KIND[c] === 0 : KIND[c] === 5)) return o; if (k === 2) break; } } }
    for (const [q, leg] of HORSE_FROM[p]) if (!bd[leg]) { const c = bd[q]; if (c && KIND[c] === 4 && OWN[c] !== me) return OWN[c]; } for (const [q, h] of SOLDIER_FROM[p]) { const c = bd[q]; if (c && KIND[c] === 6 && HOME[c] === h && OWN[c] !== me) return OWN[c]; } return -1;
  }
  gen(s, caps) {
    const bd = this.bd, out = []; const add = (p, t) => { const c = bd[t]; if (c ? OWN[c] !== s : !caps) out.push(p * 135 + t); };
    for (let p = 0; p < 135; p++) { const c = bd[p]; if (!c || OWN[c] !== s) continue; const k = KIND[c];
      if (k === 6) for (const t of SOLDIER[HOME[c]][p]) add(p, t); else if (k === 4) { for (const [leg, t] of HORSE[p]) if (!bd[leg]) add(p, t); } else if (k === 0) for (const t of KING[p]) add(p, t); else if (k === 1) for (const t of GUARD[p]) add(p, t); else if (k === 2) { for (const [eye, t] of PRIEST[p]) if (!bd[eye]) add(p, t); }
      else { const gun = k === 5; for (const [head, one, two] of LINES[p]) { let n = 0, stop = false; const walk = (l) => { for (const t of l) { if (!bd[t]) { if (!n && !caps) out.push(p * 135 + t); continue; } if (gun && !n) { n = 1; continue; } add(p, t); return true; } return false; }; stop = walk(head); if (stop || !one) continue; const k0 = n; walk(one); n = k0; walk(two); } } } return out;
  }
  // Plays a move. Returns what is needed to take it back, or null when it leaves the own general open to capture.
  go(m, s) {
    const a = (m / 135) | 0, b = m % 135, bd = this.bd, c = bd[a], w = bd[b]; if (w) this.drop(b, w); this.drop(a, c); this.put(b, c); bd[b] = c; bd[a] = 0; const u = { a, b, c, w, fell: null }; if (w && KIND[w] === 0) u.fell = this.fall(OWN[w], s); if (this.hit(this.king[s], s) >= 0) { this.back(u); return null; } return u;
  }
  back(u) { if (u.fell) this.rise(u.fell); const { a, b, c, w } = u, bd = this.bd; this.drop(b, c); this.put(a, c); bd[a] = c; bd[b] = w; if (w) this.put(b, w); }
  fall(s, by) { const was = { bd: this.bd.slice(), sum: this.sum.slice(), king: this.king.slice(), a: this.a, b: this.b, s }; this.alive[s] = false; for (let p = 0; p < 135; p++) { const c = this.bd[p]; if (!c || OWN[c] !== s) continue; this.drop(p, c); if (KIND[c] === 0) { this.bd[p] = 0; continue; } const n = c + 21 * (by - s); this.bd[p] = n; this.put(p, n); } return was; }
  rise(f) { this.bd.set(f.bd); this.sum = f.sum; this.king = f.king; this.a = f.a; this.b = f.b; this.alive[f.s] = true; }
  after(s) { let t = s; do t = (t + 1) % 3; while (!this.alive[t]); return t; }
  score() { const { me, sum, alive } = this, x = (me + 1) % 3, y = (me + 2) % 3; return alive[x] && alive[y] ? 2 * sum[me] - sum[x] - sum[y] : 2 * (sum[me] - sum[x] - sum[y]); }
  over(ply) { if (!this.alive[this.me]) return -WIN + ply; return this.alive.filter(Boolean).length === 1 ? WIN - ply : null; }
  calm(s, lo, hi, left, ply) {
    if ((++this.nodes & 511) === 0 && performance.now() > this.end) throw this; const e = this.over(ply); if (e != null) return e; const up = s === this.me, now = this.score(); if (up) { if (now >= hi) return now; if (now > lo) lo = now; } else { if (now <= lo) return now; if (now < hi) hi = now; } if (!left) return now;
    const bd = this.bd, l = this.gen(s, true).map((m) => [m, KIND[bd[m % 135]] === 0 ? 1e5 : VAL[bd[m % 135]][m % 135] * 8 - BASE[KIND[bd[(m / 135) | 0]]]]).sort((a, b) => b[1] - a[1]); let v = now;
    for (const [m, g] of l) { const a = (m / 135) | 0, b = m % 135; if (g < 1e5 && BASE[KIND[bd[a]]] > BASE[KIND[bd[b]]] + 60 && this.held(b, s)) continue; const u = this.go(m, s); if (!u) continue; const r = this.calm(this.after(s), lo, hi, left - 1, ply + 1); this.back(u); if (up) { if (r > v) v = r; if (v > lo) lo = v; } else { if (r < v) v = r; if (v < hi) hi = v; } if (lo >= hi) break; } return v;
  }
  // Is the piece on b guarded by its owner or by the third player? Seen from the one who wants to take it.
  held(b, s) { return this.hit(b, s) >= 0; }
  look(s, deep, lo, hi, ply) {
    if ((++this.nodes & 511) === 0 && performance.now() > this.end) throw this; const e = this.over(ply); if (e != null) return e; const checked = this.hit(this.king[s], s); if (checked >= 0 && ply < 12) deep++; if (deep <= 0) return this.calm(s, lo, hi, 6, ply);
    const at = (this.a ^ RND[2][0][s]) & (SIZE - 1), key = this.b ^ RND[2][1][s] ^ (this.alive[0] ? 1 : 0) ^ (this.alive[1] ? 2 : 0) ^ (this.alive[2] ? 4 : 0) || 1; let first = 0; if (KEYS[at] === key) { first = BEST[at]; const i = INFO[at]; if (i >> 2 >= deep) { const v = SCORE[at], f = i & 3; if (f === 0 || (f === 1 && v >= hi) || (f === 2 && v <= lo)) return v; } }
    const bd = this.bd, up = s === this.me, k = this.kill[ply] || [0, 0], hist = this.hist, l = this.gen(s, false).map((m) => { const w = bd[m % 135]; return [m, m === first ? 1e9 : w ? (KIND[w] === 0 ? 1e8 : 1e6 + BASE[KIND[w]] * 8 - BASE[KIND[bd[(m / 135) | 0]]]) : m === k[0] ? 9e5 : m === k[1] ? 8e5 : hist[m]]; }).sort((a, b) => b[1] - a[1]);
    let v = up ? -2 * WIN : 2 * WIN, best = 0, n = 0; const lo0 = lo, hi0 = hi;
    for (const [m, g] of l) {
      const u = this.go(m, s); if (!u) continue; n++; const t = this.after(s), less = n > 6 && deep > 2 && g < 8e5 && checked < 0 ? 1 : 0; let r;
      if (n === 1) r = this.look(t, deep - 1, lo, hi, ply + 1); else { r = up ? this.look(t, deep - 1 - less, lo, lo + 1, ply + 1) : this.look(t, deep - 1 - less, hi - 1, hi, ply + 1); if (up ? r > lo : r < hi) if (less || (up ? r < hi : r > lo)) r = this.look(t, deep - 1, lo, hi, ply + 1); }
      this.back(u); if (up ? r > v : r < v) { v = r; best = m; } if (up) { if (v > lo) lo = v; } else if (v < hi) hi = v; if (lo >= hi) { if (g < 1e6) { if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hist[m] = Math.min(7e5, hist[m] + deep * deep); } break; }
    }
    if (!n) { const f = this.fall(s, checked >= 0 ? checked : (s + 2) % 3 !== s && this.alive[(s + 2) % 3] ? (s + 2) % 3 : (s + 1) % 3), r = this.over(ply) ?? this.look(this.after(s), deep - 1, lo0, hi0, ply + 1); this.rise(f); return r; }
    if (Math.abs(v) < WIN - 200) { KEYS[at] = key; BEST[at] = best; SCORE[at] = v; INFO[at] = (Math.max(0, deep) << 2) | (v <= lo0 ? 2 : v >= hi0 ? 1 : 0); } return v;
  }
}
export const LEVEL = { easy: { deep: 1, loose: 220, slip: 0.22 }, normal: { deep: 1, loose: 40 }, hard: { deep: 2, loose: 14 }, max: { deep: 9, loose: 0 } };
export function best(v, level = 'normal', ms = 1200, rnd = Math.random) {
  const L = LEVEL[level] || LEVEL.normal, s = v.due.includes(v.seat) ? v.seat : v.due[0], bd = v.bd, say = (m) => ({ m: `${(m / 135) | 0}-${m % 135}` }), ban = new Set(v.ban || []), tie = new Set(v.tie || []), M = new Mind(v, s); let list = movesOf(bd, s).map(([a, b]) => a * 135 + b).filter((m) => !ban.has(`${(m / 135) | 0}-${m % 135}`)); if (!list.length) list = movesOf(bd, s).map(([a, b]) => a * 135 + b); if (!list.length) return null; if (list.length === 1) return say(list[0]);
  if (L.slip && rnd() < L.slip) return say(list[Math.floor(rnd() * list.length)]);
  const drawn = v.alive.every(Boolean) ? -60 : v.by === s ? WIN / 2 : -WIN / 2; M.end = performance.now() + ms; let got = list.map((m) => [m, bd[m % 135] ? BASE[KIND[bd[m % 135]]] : 0]).sort((a, b) => b[1] - a[1]), done = null;
  try { for (let d = 1; d <= L.deep; d++) { const now = []; let lo = -2 * WIN; for (const [m] of got) { let r; if (tie.has(`${(m / 135) | 0}-${m % 135}`)) r = drawn; else { const u = M.go(m, s); if (!u) continue; const t = M.after(s); try { r = L.loose ? M.look(t, d - 1, lo - 3 * L.loose - 1, 2 * WIN, 1) : now.length ? M.look(t, d - 1, lo, lo + 1, 1) : M.look(t, d - 1, lo, 2 * WIN, 1); if (!L.loose && now.length && r > lo) r = M.look(t, d - 1, lo, 2 * WIN, 1); } finally { M.back(u); } } now.push([m, r]); if (r > lo) lo = r; } now.sort((a, b) => b[1] - a[1]); got = now; done = now; M.deep = d; if (Math.abs(now[0][1]) > WIN / 2 + 1 || performance.now() > M.end - ms * 0.45) break; } } catch (e) { if (e !== M) throw e; }
  best.last = { deep: M.deep, nodes: M.nodes, score: (done || got)[0][1] }; const l = done || got; if (!L.loose) return say(l[0][0]); const top = l[0][1], w = l.map(([, x]) => (top - x > 3 * L.loose ? 0 : Math.exp((x - top) / L.loose))); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return say(l[i][0]); return say(l[0][0]);
}
