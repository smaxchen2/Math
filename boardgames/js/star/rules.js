// 跳棋 on the six-pointed star: 121 holes, ten marbles each, two, three, four or six players. No screens in here.
import { TableGame } from '../table/game.js';
// A hole has three coordinates that add up to 0. Corner k is where the k-th of these six is above 4; they go round clockwise, starting at the bottom, and k + 3 lies opposite.
export const AXIS = [(h) => h[2], (h) => -h[0], (h) => h[1], (h) => -h[2], (h) => h[0], (h) => -h[1]];
export const HOLES = [];
for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) { const y = -x - z; if ((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4)) HOLES.push([x, y, z]); }
const at = new Map(HOLES.map((h, i) => [h.join(), i])), DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
export const STEP = HOLES.map((h) => DIRS.map((d) => at.get([h[0] + d[0], h[1] + d[1], h[2] + d[2]].join()) ?? -1));
export const CORNER = HOLES.map((h) => AXIS.findIndex((f) => f(h) > 4)), CELLS = AXIS.map((_, k) => HOLES.map((_, i) => i).filter((i) => CORNER[i] === k));
export const PLACES = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
export const homeOf = (n, seat) => PLACES[n][seat], goalOf = (n, seat) => (PLACES[n][seat] + 3) % 6;
// How far hole i is from the tip of corner k: 0 at the tip, 16 at the other end of the board.
export const FAR = AXIS.map((f) => HOLES.map((h) => 8 - f(h)));
// Where the marble in hole i may go: a Map from the hole it stops in to the way there. bd holds seats, -1 for an empty hole.
export function reach(bd, n, i) {
  const s = bd[i], goal = goalOf(n, s), home = homeOf(n, s), inside = CORNER[i] === goal, out = new Map();
  // When every hole of the goal is taken, one's own marbles among them, a marble of someone else that stands in the way changes places.
  const trade = CELLS[goal].every((c) => bd[c] >= 0) && CELLS[goal].some((c) => bd[c] === s), other = (c) => trade && CORNER[c] === goal && bd[c] !== s, stop = (c) => (CORNER[c] < 0 || CORNER[c] === goal || CORNER[c] === home) && (!inside || CORNER[c] === goal);
  for (const c of STEP[i]) if (c >= 0 && (bd[c] < 0 || other(c)) && stop(c)) out.set(c, [i, c]);
  const way = new Map([[i, [i]]]), line = [i]; for (let k = 0; k < line.length; k++) for (let d = 0; d < 6; d++) { const o = STEP[line[k]][d]; if (o < 0 || bd[o] < 0 || o === i) continue; const c = STEP[o][d]; if (c < 0 || way.has(c)) continue; if (bd[c] >= 0) { if (other(c) && !out.has(c)) out.set(c, [...way.get(line[k]), c]); continue; } const w = [...way.get(line[k]), c]; way.set(c, w); line.push(c); if (stop(c) && !out.has(c)) out.set(c, w); }
  return out;
}
export const movesOf = (bd, n, seat) => { const l = []; for (let i = 0; i < 121; i++) if (bd[i] === seat) for (const c of reach(bd, n, i).keys()) l.push([i, c]); return l; };
export const read = (m) => { const r = /^(\d{1,3})-(\d{1,3})$/.exec(m); return r && +r[1] < 121 && +r[2] < 121 ? [+r[1], +r[2]] : null; };
export class StarGame extends TableGame {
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
