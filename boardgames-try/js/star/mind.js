// The computer players of 跳棋. A position is worth the way that is still to go, with more weight on marbles that lag behind.
// The better levels look a few of their own turns ahead and let everybody else answer with the move that brings them on most.
import { HOLES, STEP, CORNER, CELLS, FAR, AXIS, homeOf, goalOf } from './rules.js';
// What a marble in hole i still costs when corner k is its goal: the way to the tip, more for the ones far behind, a little for being off the middle line.
const COST = AXIS.map((f, k) => HOLES.map((h, i) => { const d = FAR[k][i], [a, b] = [0, 1, 2].filter((j) => j !== [2, 0, 1][k % 3]).map((j) => h[j]), side = Math.abs(a - b) / 2; return d + d * d * 0.055 + (CORNER[i] === k ? side * 0.02 : side * 0.32); }));
const REST = CELLS.map((c, k) => c.reduce((a, i) => a + COST[k][i], 0));
class Mind {
  constructor(bd, n) { this.bd = Int8Array.from(bd); this.n = n; this.men = Array.from({ length: n }, () => []); bd.forEach((s, i) => { if (s >= 0) this.men[s].push(i); }); this.goal = this.men.map((_, s) => goalOf(n, s)); this.home = this.men.map((_, s) => homeOf(n, s)); this.seen = new Int32Array(121); this.tick = 0; this.line = new Int16Array(121); }
  cost(s) { const c = COST[this.goal[s]]; let v = 0; for (const i of this.men[s]) v += c[i]; return v - REST[this.goal[s]]; }
  // All moves of a seat as [from, to, what it gains].
  list(s) {
    const { bd, seen, line } = this, goal = this.goal[s], home = this.home[s], c = COST[goal], out = []; let full = true, mine = false; for (const i of CELLS[goal]) { if (bd[i] < 0) full = false; else if (bd[i] === s) mine = true; } const trade = full && mine;
    for (const i of this.men[s]) {
      const inside = CORNER[i] === goal, t = ++this.tick; seen[i] = t; const stop = (x) => { const k = CORNER[x]; return k === goal || (!inside && (k < 0 || k === home)); };
      for (let d = 0; d < 6; d++) { const x = STEP[i][d]; if (x >= 0 && (bd[x] < 0 || (trade && CORNER[x] === goal && bd[x] !== s)) && stop(x)) out.push([i, x, c[i] - c[x]]); }
      let e = 1; line[0] = i; for (let k = 0; k < e; k++) for (let d = 0; d < 6; d++) { const o = STEP[line[k]][d]; if (o < 0 || bd[o] < 0 || o === i) continue; const x = STEP[o][d]; if (x < 0 || seen[x] === t) continue; if (bd[x] >= 0) { if (trade && CORNER[x] === goal && bd[x] !== s) { seen[x] = t; out.push([i, x, c[i] - c[x]]); } continue; } seen[x] = t; line[e++] = x; if (stop(x)) out.push([i, x, c[i] - c[x]]); }
    } return out;
  }
  go(s, a, b) { const w = this.bd[b]; this.bd[b] = s; this.bd[a] = w; const m = this.men[s]; m[m.indexOf(a)] = b; if (w >= 0) { const o = this.men[w]; o[o.indexOf(b)] = a; } return w; }
  back(s, a, b, w) { this.bd[a] = s; this.bd[b] = w; const m = this.men[s]; m[m.indexOf(b)] = a; if (w >= 0) { const o = this.men[w]; o[o.indexOf(a)] = b; } }
  won(s) { for (const i of this.men[s]) if (CORNER[i] !== this.goal[s]) return false; return true; }
}
// Getting on now is a little better than the same thing later. Without this a player that is almost home would step to and fro.
const SOON = 0.06;
const top = (l, k) => l.sort((a, b) => b[2] - a[2]).slice(0, k);
// The best that seat s can get in `deep` more turns of its own. Between them the others make their own best single move.
function ahead(M, s, rest, deep, wide, end) {
  if (M.won(s)) return 60 + deep * 25; const l = top(M.list(s), wide[deep] || 6); if (!l.length) return -M.cost(s) - 5; if (deep <= 1) { let v = -999; for (const m of l.slice(0, 1)) v = m[2] - M.cost(s); return v; }
  let best = -9999; for (const [a, b, g] of l) { if (performance.now() > end) break; const w = M.go(s, a, b), v = (M.won(s) ? 60 + (deep - 1) * 25 : after(M, s, rest, deep - 1, wide, end)) + SOON * g * deep; M.back(s, a, b, w); if (v > best) best = v; } return best > -9999 ? best : l[0][2] - M.cost(s);
}
function after(M, s, rest, deep, wide, end) {
  const did = []; let bad = 0; for (const o of rest) { if (M.won(o)) { bad += 40; continue; } let g = null; for (const m of M.list(o)) if (!g || m[2] > g[2]) g = m; if (g) did.push([o, g[0], g[1], M.go(o, g[0], g[1])]); if (M.won(o)) bad += 40 + deep * 20; }
  let v = ahead(M, s, rest, deep, wide, end); if (rest.length === 1) v += M.near * M.cost(rest[0]); else for (const o of rest) v += (0.25 / rest.length) * M.cost(o); while (did.length) M.back(...did.pop()); return v - bad;
}
export const LEVEL = { easy: { spread: 5, slip: 0.25 }, normal: { spread: 1.1 }, hard: { deep: 2, wide: [0, 1, 10, 14], first: 14 }, max: { deep: 5, wide: [0, 1, 6, 8, 10, 12], first: 20 } };
export function best(v, level = 'normal', ms = 800, rnd = Math.random) {
  const L = LEVEL[level] || LEVEL.normal, s = v.due.includes(v.seat) ? v.seat : v.due[0], M = new Mind(v.bd, v.n), all = M.list(s), say = (m) => ({ m: `${m[0]}-${m[1]}` }); if (!all.length) return null; for (const m of all) m[2] += rnd() * 0.01;
  // Standing in the other's way is worth something in the middle of the game, but not once the race home is on.
  M.near = Math.min(...M.men.map((_, k) => M.cost(k))) > 45 ? 0.4 : 0.12; const was = v.before?.[s]; if (was) for (const m of all) if (m[0] === was[1] && (m[1] === was[0] || m[2] < 0.5)) m[2] -= 2;
  const win = all.find(([a, b]) => { const w = M.go(s, a, b), r = M.won(s); M.back(s, a, b, w); return r; }); if (win && level !== 'easy') return say(win);
  if (!L.deep) { let l = all; if (!(L.slip && rnd() < L.slip)) { const g = Math.max(...all.map((m) => m[2])); l = all.filter((m) => m[2] >= Math.min(0, g)); } const g = Math.max(...l.map((m) => m[2])), w = l.map((m) => Math.exp((m[2] - g) / L.spread)); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return say(l[i]); return say(l[0]); }
  const end = performance.now() + ms, rest = []; for (let k = 1; k < v.n; k++) { const t = (s + k) % v.n; if (!v.done.includes(t)) rest.push(t); } let list = top(all, L.first), pick = list[0];
  for (let d = 2; d <= L.deep; d++) { const got = []; for (const m of list) { if (performance.now() > end) break; const w = M.go(s, m[0], m[1]); got.push([m, after(M, s, rest, d - 1, L.wide, end) + SOON * m[2] * d - (m[2] < 0.5 ? 0.8 : 0) + rnd() * 0.02]); M.back(s, m[0], m[1], w); } if (got.length < list.length && d > 2) break; got.sort((a, b) => b[1] - a[1]); list = got.map((g) => g[0]); pick = list[0]; }
  return say(pick);
}
