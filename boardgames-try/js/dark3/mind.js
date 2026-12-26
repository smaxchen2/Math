// The computer players of 三國暗棋. They know what everybody at the board knows: the open pieces, and which kinds are still face down.
// They search as if the other two worked together against them; for turning a piece over they weigh every kind that could appear.
import { movesOf, say, team, low, NEED, STEP, RAYS } from './rules.js';
const KIND = { k: 1, r: 1, n: 2, c: 3, p: 4, a: 5, b: 6 }, WORTH = [0, 100, 70, 70, 40, 28, 26], SHUT = 63, WIN = 1e6, code = (p) => (!p ? 0 : p === 'x' ? SHUT : 1 + team(p) * 8 + KIND[low(p)]), kind = (c) => (c - 1) & 7, side = (c) => (c - 1) >> 3, WALK = [null, null, STEP.n, null, STEP.p, STEP.a, STEP.b];
// How near a side is to having taken enough: the last ones count more than the first.
const RUN = NEED.map((n) => Float64Array.from({ length: 34 }, (_, t) => 55 * t + (110 * t * t) / n));
class Mind {
  constructor(v, me, ms, cap) {
    this.bd = Int8Array.from(v.bd, code); this.me = me; this.took = v.took.map((t) => t.length); this.side = v.side.slice(); this.seat = [0, 1, 2].map((t) => v.side.indexOf(t)); this.in = [0, 1, 2].map((s) => !v.done.includes(s) && !v.fell.includes(s)); this.nodes = 0; this.cap = cap; this.end = performance.now() + ms;
    this.live = [0, 0, 0]; this.force = [0, 0, 0]; const add = (p, k) => { this.live[team(p)] += k; this.force[team(p)] += k * WORTH[KIND[low(p)]]; }; for (const p of v.bd) if (p && p !== 'x') add(p, 1); for (const [p, k] of Object.entries(v.left)) add(p, k); this.shut = v.bd.includes('x');
  }
  after(s) { let t = s; for (let k = 0; k < 3; k++) { t = (t + 1) % 3; if (this.in[t] && this.live[this.side[t]] !== 0) return t; } return s; }
  gen(s, caps) {
    const bd = this.bd, own = this.side[s], out = []; if (own < 0) return out; for (let i = 0; i < 45; i++) { const c = bd[i]; if (!c || c === SHUT || side(c) !== own) continue; const k = kind(c), w = WALK[k]; if (w) { for (const t of w[i]) { const q = bd[t]; if (q ? q !== SHUT && side(q) !== own : !caps) out.push(i * 45 + t); } continue; }
      for (const l of RAYS[i]) { let over = k !== 3; for (const t of l) { const q = bd[t]; if (!q) { if (!caps && (over ? k !== 3 : true)) out.push(i * 45 + t); continue; } if (!over) { over = true; continue; } if (q !== SHUT && side(q) !== own) out.push(i * 45 + t); break; } } } return out;
  }
  go(m, s) { const a = (m / 45) | 0, b = m % 45, bd = this.bd, q = bd[b]; bd[b] = bd[a]; bd[a] = 0; if (q) { this.took[s]++; this.live[side(q)]--; this.force[side(q)] -= WORTH[kind(q)]; } return q; }
  back(m, s, q) { const a = (m / 45) | 0, b = m % 45, bd = this.bd; bd[a] = bd[b]; bd[b] = q; if (q) { this.took[s]--; this.live[side(q)]++; this.force[side(q)] += WORTH[kind(q)]; } }
  // Freedom of the open pieces and what they aim at, for each side.
  aims() {
    const bd = this.bd, r = [0, 0, 0]; for (let i = 0; i < 45; i++) { const c = bd[i]; if (!c || c === SHUT) continue; const o = side(c), k = kind(c), w = WALK[k]; let free = 0, aim = 0; if (w) { for (const t of w[i]) { const q = bd[t]; if (!q) free++; else if (q !== SHUT && side(q) !== o) { const g = WORTH[kind(q)]; if (g > aim) aim = g; } } free *= 2; }
      else for (const l of RAYS[i]) { let over = k !== 3; for (const t of l) { const q = bd[t]; if (!q) { if (k !== 3 || !over) free++; continue; } if (!over) { over = true; continue; } if (q !== SHUT && side(q) !== o) { const g = WORTH[kind(q)]; if (g > aim) aim = g; } break; } } r[o] += free * FREE + (aim ? AIM * (aim + 55) : 0); } return r;
  }
  score() {
    const a = this.aims(), u = (s) => { const t = this.side[s]; return t < 0 ? 0 : RUN[t][this.took[s]] + this.force[t] * FORCE + a[t]; }, x = (this.me + 1) % 3, y = (this.me + 2) % 3; if (!this.in[x] || !this.live[this.side[x]]) return u(this.me) - u(y); if (!this.in[y] || !this.live[this.side[y]]) return u(this.me) - u(x); const p = u(x), q = u(y); return u(this.me) - (p > q ? LEAD * p + (1 - LEAD) * q : LEAD * q + (1 - LEAD) * p);
  }
  // Has the last capture decided anything? `s` made it.
  over(s, ply) { if (this.took[s] >= NEED[this.side[s]]) return s === this.me ? WIN - ply : -WIN + ply; if (this.live[this.side[this.me]] === 0) return -WIN + ply; let n = 0; for (let x = 0; x < 3; x++) if (this.in[x] && this.live[this.side[x]] !== 0) n++; return n === 1 ? WIN - ply : null; }
  tick() { if (++this.nodes > this.cap || ((this.nodes & 255) === 0 && performance.now() > this.end)) throw this; }
  // Only captures from here on. Whoever sees no good one lets it be; when two in a row do so, all is quiet.
  calm(s, lo, hi, left, rest, ply) {
    this.tick(); if (left <= 0) return this.score(); const up = s === this.me, next = this.after(s); let v = rest >= 1 || next === s ? this.score() : this.calm(next, lo, hi, left - 1, rest + 1, ply + 1); if (up) { if (v >= hi) return v; if (v > lo) lo = v; } else { if (v <= lo) return v; if (v < hi) hi = v; }
    const l = this.gen(s, true); if (l.length > 1) l.sort((a, b) => WORTH[kind(this.bd[b % 45])] - WORTH[kind(this.bd[a % 45])]);
    for (const m of l) { const q = this.go(m, s), r = this.over(s, ply) ?? this.calm(this.after(s), lo, hi, left - 1, 0, ply + 1); this.back(m, s, q); if (up) { if (r > v) v = r; if (v > lo) lo = v; } else { if (r < v) v = r; if (v < hi) hi = v; } if (lo >= hi) break; } return v;
  }
  look(s, deep, lo, hi, ply) {
    if (deep <= 0) return this.calm(s, lo, hi, 7, 0, ply); this.tick(); const up = s === this.me, bd = this.bd; let v = up ? -2 * WIN : 2 * WIN;
    // Turning something over instead is about as good as standing still.
    if (this.shut) { v = this.look(this.after(s), deep - 1, lo, hi, ply + 1); if (up) { if (v > lo) lo = v; } else if (v < hi) hi = v; if (lo >= hi) return v; }
    const hist = (this.hist ??= new Int32Array(2025)), l = this.gen(s, false).map((m) => { const q = bd[m % 45]; return [m, q ? 1e6 + 8 * WORTH[kind(q)] - WORTH[kind(bd[(m / 45) | 0])] : hist[m]]; }).sort((a, b) => b[1] - a[1]); if (!l.length && !this.shut) { const n = this.after(s); return n === s ? this.score() : this.look(n, deep - 1, lo, hi, ply + 1); }
    for (const [m] of l) { const q = this.go(m, s), r = (q ? this.over(s, ply) : null) ?? this.look(this.after(s), deep - 1, lo, hi, ply + 1); this.back(m, s, q); if (up) { if (r > v) v = r; if (v > lo) lo = v; } else { if (r < v) v = r; if (v < hi) hi = v; } if (lo >= hi) { if (!q) hist[m] = Math.min(9e5, hist[m] + deep * deep); break; } } return v;
  }
  // The average over everything that may lie here.
  turn(i, s, left, kinds) { let sum = 0, all = 0; for (const [c, k] of kinds) { this.bd[i] = c; let r; try { r = this.calm(this.after(s), -2 * WIN, 2 * WIN, left, 0, 1); } finally { this.bd[i] = SHUT; } sum += Math.max(-4000, Math.min(4000, r)) * k; all += k; } return sum / all; }
}
const FREE = 6, AIM = 0.35, FORCE = 2.5, LEAD = 0.5;
export const LEVEL = { easy: { deep: 1, loose: 130, slip: 0.12, cells: 5 }, normal: { deep: 1, loose: 60, slip: 0.05, cells: 6 }, hard: { deep: 2, loose: 14, cells: 14 }, max: { deep: 9, loose: 0, cells: 32 } };
export function best(v, level = 'normal', ms = 700, rnd = Math.random, cap = 1e9) {
  const L = LEVEL[level] || LEVEL.normal, s = v.due.includes(v.seat) ? v.seat : v.due[0], all = movesOf(v.bd, v.side[s]); if (!all.length) return null; const pick = (l) => ({ m: say(l[Math.floor(rnd() * l.length)]) }); if (v.side[s] < 0 || all.length === 1 || (L.slip && rnd() < L.slip)) return pick(all);
  const M = new Mind(v, s, ms, cap), t0 = performance.now(), kinds = Object.entries(Object.entries(v.left).reduce((o, [p, k]) => ((o[code(p)] = (o[code(p)] || 0) + k), o), {})).map(([c, k]) => [+c, k]), go = all.filter((m) => m.length > 1), shut = all.filter((m) => m.length === 1);
  // Of the face-down pieces, look first at those that open pieces can reach; the rest all count much the same.
  const hot = new Float64Array(45); v.bd.forEach((p, i) => { if (p && p !== 'x') { hot[i] = 1; for (const t of STEP.n[i].concat(STEP.p[i], STEP.a[i])) hot[t] += 1; for (const l of RAYS[i]) { const t = l.find((t) => v.bd[t]); if (t != null) hot[t] += 1; } } }); const want = shut.map(([i]) => [i, hot[i] + rnd()]).sort((a, b) => (L.cells > 6 ? b[1] - a[1] : 0)).slice(0, L.cells).map((x) => x[0]);
  let got = go.map(([a, b]) => [[a, b], v.bd[b] ? WORTH[KIND[low(v.bd[b])]] : 0]).sort((a, b) => b[1] - a[1]), turned = []; const back = M.bd.slice(), keep = [M.took.slice(), M.live.slice(), M.force.slice()], undo = () => { M.bd.set(back); [M.took, M.live, M.force] = keep.map((x) => x.slice()); };
  const base = M.score(); let done = null, still = null, less = 0;
  try {
    { const now = []; let lo = -2 * WIN; for (const [m] of got) { const c = m[0] * 45 + m[1], q = M.go(c, s), r = (q ? M.over(s, 1) : null) ?? M.calm(M.after(s), L.loose ? lo - 4 * L.loose : lo, 2 * WIN, 7, 0, 1); M.back(c, s, q); now.push([m, r]); if (r > lo) lo = r; } got = now.sort((a, b) => b[1] - a[1]); done = got; }
    for (const i of want) { turned.push([[i], M.turn(i, s, 5, kinds)]); if (performance.now() > t0 + ms * 0.4) break; }
    // Then deeper, for the moves; what a turned piece brings cannot be searched far.
    for (let d = 2; d <= L.deep && got.length; d++) { const now = []; let lo = -2 * WIN; for (const [m] of got) { const c = m[0] * 45 + m[1], q = M.go(c, s), r = (q ? M.over(s, 1) : null) ?? M.look(M.after(s), d - 1, L.loose ? lo - 4 * L.loose : lo, 2 * WIN, 1); M.back(c, s, q); now.push([m, r]); if (r > lo) lo = r; } got = now.sort((a, b) => b[1] - a[1]); done = got; M.deep = d;
      // The deeper the search, the gloomier it is about the other two. So that both can be compared, turning over moves down as far as standing still does.
      if (turned.length) { if (still == null) still = M.calm(M.after(s), -2 * WIN, 2 * WIN, 7, 0, 1); less = M.look(M.after(s), d - 1, -2 * WIN, 2 * WIN, 1) - still; if (Math.abs(less) > WIN / 2) less = Math.sign(less) * 3000; } if (Math.abs(got[0][1]) > WIN / 2 || performance.now() > M.end - ms * 0.5) break; }
  } catch (e) { if (e !== M) throw e; undo(); if (!done) done = got.map(([m, x]) => [m, base + x - 30]); }
  if (!turned.length && shut.length && !go.length) return pick(shut); const l = [...(done || got), ...turned.map(([m, x]) => [m, x + less])].sort((a, b) => b[1] - a[1]), top = l[0][1]; best.last = { nodes: M.nodes, deep: M.deep || 1, top, base }; if (!L.loose) return { m: say(l[0][0]), score: top };
  const w = l.map(([, x]) => (top - x > 4 * L.loose ? 0 : Math.exp((x - top) / L.loose))); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return { m: say(l[i][0]), score: l[i][1] }; return { m: say(l[0][0]), score: top };
}
