// Made by tools/build-minds.mjs from js/star/. Change the files there, not this one.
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
return { TableGame, dice, shuffle, newSeed };
})();
const M_star_rules_js = (() => {
// 跳棋 on the six-pointed star: 121 holes, ten marbles each, two, three, four or six players. No screens in here.
const { TableGame } = M_table_game_js;
// A hole has three coordinates that add up to 0. Corner k is where the k-th of these six is above 4; they go round clockwise, starting at the bottom, and k + 3 lies opposite.
const AXIS = [(h) => h[2], (h) => -h[0], (h) => h[1], (h) => -h[2], (h) => h[0], (h) => -h[1]];
const HOLES = [];
for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) { const y = -x - z; if ((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4)) HOLES.push([x, y, z]); }
const at = new Map(HOLES.map((h, i) => [h.join(), i])), DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
const STEP = HOLES.map((h) => DIRS.map((d) => at.get([h[0] + d[0], h[1] + d[1], h[2] + d[2]].join()) ?? -1));
const CORNER = HOLES.map((h) => AXIS.findIndex((f) => f(h) > 4)), CELLS = AXIS.map((_, k) => HOLES.map((_, i) => i).filter((i) => CORNER[i] === k));
const PLACES = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
const homeOf = (n, seat) => PLACES[n][seat], goalOf = (n, seat) => (PLACES[n][seat] + 3) % 6;
// How far hole i is from the tip of corner k: 0 at the tip, 16 at the other end of the board.
const FAR = AXIS.map((f) => HOLES.map((h) => 8 - f(h)));
// Where the marble in hole i may go: a Map from the hole it stops in to the way there. bd holds seats, -1 for an empty hole.
function reach(bd, n, i) {
  const s = bd[i], goal = goalOf(n, s), home = homeOf(n, s), inside = CORNER[i] === goal, out = new Map();
  // When every hole of the goal is taken, one's own marbles among them, a marble of someone else that stands in the way changes places.
  const trade = CELLS[goal].every((c) => bd[c] >= 0) && CELLS[goal].some((c) => bd[c] === s), other = (c) => trade && CORNER[c] === goal && bd[c] !== s, stop = (c) => (CORNER[c] < 0 || CORNER[c] === goal || CORNER[c] === home) && (!inside || CORNER[c] === goal);
  for (const c of STEP[i]) if (c >= 0 && (bd[c] < 0 || other(c)) && stop(c)) out.set(c, [i, c]);
  const way = new Map([[i, [i]]]), line = [i]; for (let k = 0; k < line.length; k++) for (let d = 0; d < 6; d++) { const o = STEP[line[k]][d]; if (o < 0 || bd[o] < 0 || o === i) continue; const c = STEP[o][d]; if (c < 0 || way.has(c)) continue; if (bd[c] >= 0) { if (other(c) && !out.has(c)) out.set(c, [...way.get(line[k]), c]); continue; } const w = [...way.get(line[k]), c]; way.set(c, w); line.push(c); if (stop(c) && !out.has(c)) out.set(c, w); }
  return out;
}
const movesOf = (bd, n, seat) => { const l = []; for (let i = 0; i < 121; i++) if (bd[i] === seat) for (const c of reach(bd, n, i).keys()) l.push([i, c]); return l; };
const read = (m) => { const r = /^(\d{1,3})-(\d{1,3})$/.exec(m); return r && +r[1] < 121 && +r[2] < 121 ? [+r[1], +r[2]] : null; };
class StarGame extends TableGame {
  deal() { this.n = this.opts.n || 2; this.bd = Array(121).fill(-1); for (let s = 0; s < this.n; s++) for (const c of CELLS[homeOf(this.n, s)]) this.bd[c] = s; this.now = 0; this.done = []; this.last = null; this.before = Array(this.n).fill(null); }
  due() { return this.end ? [] : [this.now]; }
  why(s, m) { const r = read(m); if (!r) return '看不懂這一步'; if (this.bd[r[0]] !== s) return '這不是你的棋'; return reach(this.bd, this.n, r[0]).has(r[1]) ? '' : '這顆棋到不了那裡'; }
  act(s, m) {
    const [a, b] = read(m), path = reach(this.bd, this.n, a).get(b), was = this.bd[b]; this.bd[b] = s; this.bd[a] = was; this.last = { seat: s, path, traded: was >= 0 }; this.before[s] = [a, b];
    for (const k of was >= 0 ? [s, was] : [s]) if (!this.done.includes(k) && this.inGoal(k) === 10) this.done.push(k);
    if (this.done.length && (this.opts.till !== 'last' || this.done.length >= this.n - 1)) return this.finish('十顆棋都到對面了');
    if (this.moves.length >= this.n * 250) return this.finish('走太久了，算誰離終點最近'); for (let k = 1; k <= this.n; k++) { const t = (s + k) % this.n; if (!this.done.includes(t) && this.can(t)) { this.now = t; return; } } this.finish('大家都走不動了');
  }
  can(s) { for (let i = 0; i < 121; i++) if (this.bd[i] === s && reach(this.bd, this.n, i).size) return true; return false; }
  inGoal(s) { const g = goalOf(this.n, s); let k = 0; for (const c of CELLS[g]) if (this.bd[c] === s) k++; return k; }
  // Steps still to go: 30 is what ten marbles in their places add up to.
  left(s) { const f = FAR[goalOf(this.n, s)]; let k = -20; for (let i = 0; i < 121; i++) if (this.bd[i] === s) k += f[i]; return Math.max(0, k); }
  finish(why) { const rest = Array.from({ length: this.n }, (_, i) => i).filter((i) => !this.done.includes(i)).sort((a, b) => this.left(a) - this.left(b)), rank = [...this.done, ...rest]; this.end = { winner: rank[0], why, rank }; }
  give(s) { const rest = Array.from({ length: this.n }, (_, i) => i).filter((i) => i !== s && !this.done.includes(i)).sort((a, b) => this.left(a) - this.left(b)), rank = [...this.done.filter((i) => i !== s), ...rest, s]; this.end = { winner: rank[0], why: '對方不玩了', rank }; }
  view(seat) { return { kind: 'star', n: this.n, seat: seat < 0 ? 0 : seat, due: this.due(), moves: this.moves.length, end: this.end, bd: this.bd.slice(), last: this.last, before: this.before.slice(), done: this.done.slice(), home: Array.from({ length: this.n }, (_, i) => this.inGoal(i)), left: Array.from({ length: this.n }, (_, i) => this.left(i)) }; }
}
return { AXIS, HOLES, STEP, CORNER, PLACES, homeOf, FAR, reach, movesOf, read, StarGame };
})();
const M_star_mind_js = (() => {
// The computer players of 跳棋. A position is worth the way that is still to go, with more weight on marbles that lag behind.
// The better levels look a few of their own turns ahead and let everybody else answer with the move that brings them on most.
const { HOLES, STEP, CORNER, CELLS, FAR, AXIS, homeOf, goalOf } = M_star_rules_js;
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
const LEVEL = { easy: { spread: 5, slip: 0.25 }, normal: { spread: 1.1 }, hard: { deep: 2, wide: [0, 1, 10, 14], first: 14 }, max: { deep: 5, wide: [0, 1, 6, 8, 10, 12], first: 20 } };
function best(v, level = 'normal', ms = 800, rnd = Math.random) {
  const L = LEVEL[level] || LEVEL.normal, s = v.due.includes(v.seat) ? v.seat : v.due[0], M = new Mind(v.bd, v.n), all = M.list(s), say = (m) => ({ m: `${m[0]}-${m[1]}` }); if (!all.length) return null; for (const m of all) m[2] += rnd() * 0.01;
  // Standing in the other's way is worth something in the middle of the game, but not once the race home is on.
  M.near = Math.min(...M.men.map((_, k) => M.cost(k))) > 45 ? 0.4 : 0.12; const was = v.before?.[s]; if (was) for (const m of all) if (m[0] === was[1] && (m[1] === was[0] || m[2] < 0.5)) m[2] -= 2;
  const win = all.find(([a, b]) => { const w = M.go(s, a, b), r = M.won(s); M.back(s, a, b, w); return r; }); if (win && level !== 'easy') return say(win);
  if (!L.deep) { let l = all; if (!(L.slip && rnd() < L.slip)) { const g = Math.max(...all.map((m) => m[2])); l = all.filter((m) => m[2] >= Math.min(0, g)); } const g = Math.max(...l.map((m) => m[2])), w = l.map((m) => Math.exp((m[2] - g) / L.spread)); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return say(l[i]); return say(l[0]); }
  const end = performance.now() + ms, rest = []; for (let k = 1; k < v.n; k++) { const t = (s + k) % v.n; if (!v.done.includes(t)) rest.push(t); } let list = top(all, L.first), pick = list[0];
  for (let d = 2; d <= L.deep; d++) { const got = []; for (const m of list) { if (performance.now() > end) break; const w = M.go(s, m[0], m[1]); got.push([m, after(M, s, rest, d - 1, L.wide, end) + SOON * m[2] * d - (m[2] < 0.5 ? 0.8 : 0) + rnd() * 0.02]); M.back(s, m[0], m[1], w); } if (got.length < list.length && d > 2) break; got.sort((a, b) => b[1] - a[1]); list = got.map((g) => g[0]); pick = list[0]; }
  return say(pick);
}
return { LEVEL, best };
})();
const M_star_worker_js = (() => {
const { best } = M_star_mind_js;
onmessage = (e) => { const { id, v, level, ms } = e.data; try { postMessage({ id, r: best(v, level, ms) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
return {  };
})();
})();
