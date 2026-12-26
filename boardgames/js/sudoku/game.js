// One sudoku in progress: what is written where, notes, undo, mistakes, time. It has no screen.
import { bit, digits, has } from './grid.js';
import { puzzle } from './bank.js';
import { next, open } from './teacher.js';
export class Sudoku {
  constructor(code, saved = null) {
    const p = puzzle(code); Object.assign(this, { code, set: p.set, G: p.G, given: p.given, sol: p.sol }); const N = p.G.N, ok = (l) => Array.isArray(l) && l.length === N;
    this.v = ok(saved?.v) ? saved.v.map((x, i) => p.given[i] || (x > 0 && x <= p.G.n ? x : 0)) : p.given.slice(); this.note = ok(saved?.note) ? saved.note.slice() : Array(N).fill(0); this.cut = ok(saved?.cut) ? saved.cut.slice() : Array(N).fill(0);
    this.ms = saved?.ms || 0; this.miss = saved?.miss || 0; this.hints = saved?.hints || 0; this.back = Array.isArray(saved?.back) ? saved.back : []; this.at = saved?.at || Date.now(); this.by = {};
  }
  save() { return { code: this.code, v: this.v, note: this.note, cut: this.cut, ms: Math.round(this.ms), miss: this.miss, hints: this.hints, back: this.back.slice(-120), at: this.at }; }
  get left() { return this.v.filter((x) => !x).length; }
  get solved() { return this.v.every((x, i) => x === this.sol[i]); }
  get wrong() { return this.v.flatMap((x, i) => (x && x !== this.sol[i] ? [i] : [])); }
  get right() { return this.v.filter((x, i) => x && !this.given[i] && x === this.sol[i]).length; }
  get blanks() { return this.given.filter((x) => !x).length; }
  // Cells that hold a digit which another cell in the same row, column, box or diagonal holds too.
  get clash() { return this.v.flatMap((x, i) => (x && this.G.peers[i].some((p) => this.v[p] === x) ? [i] : [])); }
  // How many of a digit are still to be written.
  todo(d) { return this.G.n - this.v.filter((x) => x === d).length; }
  change(cells, f) { const old = cells.map((s) => [s, this.v[s], this.note[s], this.cut[s]]); f(); if (cells.every((s, i) => this.v[s] === old[i][1] && this.note[s] === old[i][2] && this.cut[s] === old[i][3])) return false; this.back.push(old); return true; }
  // Writes a digit, or takes it away when it is there already. Notes in the way are cleared. Says whether it was right.
  put(s, d) {
    if (this.given[s]) return null; if (this.v[s] === d) { this.erase(s); return null; } const near = this.G.peers[s].filter((p) => has(this.note[p], d));
    this.change([s, ...near], () => { this.v[s] = d; this.note[s] = 0; for (const p of near) this.note[p] &= ~bit(d); }); const ok = d === this.sol[s]; if (!ok) this.miss++; return ok;
  }
  mark(s, d) { if (this.given[s] || this.v[s]) return false; return this.change([s], () => (this.note[s] ^= bit(d))); }
  erase(s) { if (this.given[s]) return false; return this.change([s], () => { this.v[s] = 0; this.note[s] = 0; }); }
  undo() { const old = this.back.pop(); if (!old) return false; for (const [s, v, n, c] of old) { this.v[s] = v; this.note[s] = n; this.cut[s] = c; } return true; }
  get can() { return open(this.G, this.v, this.cut); }
  fillNotes() { const C = this.can, free = [...this.v.keys()].filter((s) => !this.v[s]); return this.change(free, () => free.forEach((s) => (this.note[s] = C[s]))); }
  // A wrong digit first, because no reasoning holds on top of it. Otherwise the easiest next step.
  hint() { const w = this.wrong; if (w.length) return { wrong: w[0] }; return next(this.G, this.v, this.cut) || next(this.G, this.v) || this.plain(); }
  plain() { const s = this.v.indexOf(0); return s < 0 ? null : { way: 'only', at: s, d: this.sol[s] }; }
  follow(h) { if (h.wrong != null) return this.erase(h.wrong); if (!h.off) return this.put(h.at, h.d); const C = this.can, cells = [...new Set([...h.off.map(([s]) => s), ...(h.on || [])])]; return this.change(cells, () => { for (const s of cells) if (!this.note[s]) this.note[s] = C[s]; for (const [s, m] of h.off) { this.cut[s] |= m; this.note[s] &= ~m; } }); }
}
export const clock = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
export { digits };
