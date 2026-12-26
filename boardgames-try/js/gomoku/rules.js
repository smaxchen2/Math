// 五子棋 rules on a 15 by 15 board. Two ways to play: free (five or more in a row wins, for both sides), and renju,
// where black, who has the advantage of moving first, may not make a double three, a double four or six in a row.
const L = 'abcdefghijklmnopqrs', DIR = [[1, 0], [0, 1], [1, 1], [1, -1]];
export const WHY = { long: '禁手：這裡會連成六子以上', four: '禁手：這裡會同時做出兩個四', three: '禁手：這裡會同時做出兩個活三' };
// Runs of one colour through (x, y): how many in a row in one direction, the point itself counted.
export function run(bd, n, x, y, d, c) { const [a, b] = DIR[d]; let k = 1; for (const s of [1, -1]) for (let i = x + a * s, j = y + b * s; i >= 0 && j >= 0 && i < n && j < n && bd[j * n + i] === c; i += a * s, j += b * s) k++; return k; }
export function five(bd, n, p, c, exact) { const x = p % n, y = (p / n) | 0; for (let d = 0; d < 4; d++) { const k = run(bd, n, x, y, d, c); if (exact ? k === 5 : k >= 5) return d; } return -1; }
// Empty points of one line, up to `far` steps from p, that make exactly five with p when black plays there too.
function makes5(bd, n, p, d, far = 4) { const [a, b] = DIR[d], x = p % n, y = (p / n) | 0, r = []; for (const s of [1, -1]) for (let k = 1; k <= far; k++) { const i = x + a * s * k, j = y + b * s * k; if (i < 0 || j < 0 || i >= n || j >= n) break; const q = j * n + i; if (bd[q] === 1) continue; if (bd[q]) break; bd[q] = 1; const ok = run(bd, n, i, j, d, 1) === 5 && linked(bd, n, p, q, d); bd[q] = 0; if (ok) r.push(q); break; } return r; }
function linked(bd, n, p, q, d) { const [a, b] = DIR[d], step = b * n + a, lo = Math.min(p, q), hi = Math.max(p, q); for (let i = lo; i <= hi; i += Math.abs(step)) if (bd[i] !== 1) return false; return true; }
// How many fours black has through p in this direction: a straight four counts once, two separate fours in one line count twice.
function fours(bd, n, p, d) { const r = makes5(bd, n, p, d); if (r.length < 2) return r.length; return run(bd, n, p % n, (p / n) | 0, d, 1) === 4 ? 1 : 2; }
const straight = (bd, n, p, d) => run(bd, n, p % n, (p / n) | 0, d, 1) === 4 && makes5(bd, n, p, d).length === 2;
// An open three: one more black stone, at a point black may play, turns it into a straight four.
function three(bd, n, p, d, deep) { const [a, b] = DIR[d], x = p % n, y = (p / n) | 0; for (const s of [1, -1]) for (let k = 1; k <= 3; k++) { const i = x + a * s * k, j = y + b * s * k; if (i < 0 || j < 0 || i >= n || j >= n) break; const q = j * n + i; if (bd[q] === 1) continue; if (bd[q]) break; bd[q] = 1; const ok = linked(bd, n, p, q, d) && straight(bd, n, q, d); bd[q] = 0; if (ok && !(deep < 4 && forbidden(bd, n, q, deep + 1))) return true; break; } return false; }
// Why black may not play at p, or ''. The board is changed and put back.
export function forbidden(bd, n, p, deep = 0) {
  if (bd[p]) return ''; const x = p % n, y = (p / n) | 0; bd[p] = 1; let why = '', f = 0, t = 0, long = false, win = false;
  for (let d = 0; d < 4; d++) { const k = run(bd, n, x, y, d, 1); if (k === 5) win = true; else if (k > 5) long = true; }
  if (!win) { if (long) why = 'long'; else { for (let d = 0; d < 4; d++) f += fours(bd, n, p, d); if (f > 1) why = 'four'; else { for (let d = 0; d < 4; d++) if (three(bd, n, p, d, deep)) t++; if (t > 1) why = 'three'; } } }
  bd[p] = 0; return why;
}
export class GomokuGame {
  constructor(size = 15, rule = 'free') { this.kind = 'gomoku'; this.n = size; this.size = [size, size]; this.rule = rule === 'renju' ? 'renju' : 'free'; this.bd = new Uint8Array(size * size); this.moves = []; this.end = null; this.lastTook = 0; }
  i(m) { return L.indexOf(m[1]) * this.n + L.indexOf(m[0]); }
  sq(x, y) { return L[x] + L[y]; }
  ask() { return { n: this.n, renju: this.renju, moves: this.moves.map((m) => this.i(m)) }; }
  name(p) { return this.sq(p % this.n, (p / this.n) | 0); }
  get turn() { return this.moves.length % 2; }
  get renju() { return this.rule === 'renju'; }
  why(m) { const x = L.indexOf(m?.[0]), y = L.indexOf(m?.[1]); if (typeof m !== 'string' || m.length !== 2 || x < 0 || y < 0 || x >= this.n || y >= this.n) return '不在棋盤上'; const p = this.i(m); if (this.bd[p]) return '這裡已經有棋子了'; const f = this.renju && !this.turn && forbidden(this.bd, this.n, p); return f ? WHY[f] : ''; }
  legal() { if (this.end) return []; const r = []; for (let p = 0; p < this.bd.length; p++) if (!this.bd[p] && !(this.renju && !this.turn && forbidden(this.bd, this.n, p))) r.push(this.name(p)); return r; }
  // Points black may not play now, for the marks on the board.
  banned() { const r = []; if (this.renju && !this.turn && !this.end && this.moves.length > 5) for (let p = 0; p < this.bd.length; p++) if (!this.bd[p] && forbidden(this.bd, this.n, p)) r.push(this.name(p)); return r; }
  play(m) {
    if (this.end || this.why(m)) return false; const p = this.i(m), c = this.turn + 1, n = this.n; this.bd[p] = c; this.moves.push(m); const d = five(this.bd, n, p, c, this.renju && c === 1);
    if (d >= 0) { const [a, b] = DIR[d], line = [m]; for (const s of [1, -1]) for (let i = p % n + a * s, j = ((p / n) | 0) + b * s; i >= 0 && j >= 0 && i < n && j < n && this.bd[j * n + i] === c; i += a * s, j += b * s) line.push(this.sq(i, j)); this.end = { winner: c - 1, why: '連成五子', line }; }
    else if (this.moves.length === n * n) this.end = { winner: null, why: '棋盤下滿了' }; else if (this.renju && c === 2 && this.moves.length > n * n - 40 && !this.legal().length) this.end = { winner: null, why: '黑棋沒有地方可以下' };
    return true;
  }
  undo() { if (!this.moves.length) return false; this.bd[this.i(this.moves.pop())] = 0; this.end = null; return true; }
  cells() { const r = []; this.bd.forEach((v, i) => v && r.push({ x: i % this.n, y: (i / this.n) | 0, p: v === 1 ? 'B' : 'W' })); return r; }
  checked() { return null; }
  result() { return this.end; }
  get over() { return !!this.end; }
  label(m) { return 'ABCDEFGHIJKLMNOPQRS'[L.indexOf(m[0])] + (this.n - L.indexOf(m[1])); }
  free() {}
}
