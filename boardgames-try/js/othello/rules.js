// 黑白棋 (Reversi) rules: a stone must close in at least one line of the other colour, and every closed line turns over.
// With nowhere to play a side passes; when neither can play, the side with more stones wins.
const A = 'abcdefgh', DIR = [-11, -10, -9, -1, 1, 9, 10, 11]; // a 10 by 10 field with a border
const at = (m) => (m.charCodeAt(1) - 48) * 10 + m.charCodeAt(0) - 96, nm = (p) => A[(p % 10) - 1] + ((p / 10) | 0);
export function turned(b, p, c) { if (b[p]) return []; const o = 3 - c, all = []; for (const d of DIR) { let q = p + d, k = 0; while (b[q] === o) { q += d; k++; } if (k && b[q] === c) for (let i = 1; i <= k; i++) all.push(p + i * d); } return all; }
export class OthelloGame {
  constructor() { this.kind = 'othello'; this.n = 8; this.size = [8, 8]; this.b = new Uint8Array(100).fill(3); for (let y = 1; y < 9; y++) for (let x = 1; x < 9; x++) this.b[y * 10 + x] = 0; this.b[44] = this.b[55] = 2; this.b[45] = this.b[54] = 1; this.moves = []; this.past = []; this.lastTook = 0; }
  get turn() { return this.moves.length % 2; }
  get count() { const r = [0, 0]; for (const v of this.b) if (v === 1 || v === 2) r[v - 1]++; return r; }
  spots(c) { const r = []; for (let p = 11; p < 89; p++) if (!this.b[p] && turned(this.b, p, c).length) r.push(p); return r; }
  legal() { if (this._l) return this._l; if (this.over) return []; const l = this.spots(this.turn + 1).map(nm); return (this._l = l.length ? l : ['pass']); }
  get mustPass() { return !this.over && this.legal()[0] === 'pass'; }
  get over() { return (this._o ??= !this.spots(1).length && !this.spots(2).length); }
  why(m) { if (this.over) return '這盤已經結束'; if (this.legal().includes(m)) return ''; if (m === 'pass') return '還有地方可以下，不能跳過'; return /^[a-h][1-8]$/.test(m) && this.b[at(m)] ? '這裡已經有棋子了' : '下在這裡夾不到對方的棋子'; }
  play(m) {
    if (this.why(m)) return false; const c = this.turn + 1; let t = []; if (m !== 'pass') { const p = at(m); t = turned(this.b, p, c); this.b[p] = c; for (const q of t) this.b[q] = c; }
    this.moves.push(m); this.past.push(t); this.lastTook = t.length; this._l = this._o = null; return true;
  }
  undo() { if (!this.moves.length) return false; const m = this.moves.pop(), t = this.past.pop(), c = this.turn + 1; if (m !== 'pass') { this.b[at(m)] = 0; for (const q of t) this.b[q] = 3 - c; } this._l = this._o = null; return true; }
  cells() { const r = []; for (let p = 11; p < 89; p++) if (this.b[p] === 1 || this.b[p] === 2) r.push({ x: (p % 10) - 1, y: ((p / 10) | 0) - 1, p: this.b[p] === 1 ? 'B' : 'W' }); return r; }
  checked() { return null; }
  result() { if (!this.over) return null; const [a, b] = this.count; return { winner: a > b ? 0 : b > a ? 1 : null, why: a === b ? `${a} 比 ${b}` : `${Math.max(a, b)} 比 ${Math.min(a, b)}` }; }
  label(m) { return m === 'pass' ? '沒地方下，換對方' : m.toUpperCase(); }
  ask() { return { b: [...this.b], turn: this.turn }; }
  name(p) { return p < 0 ? 'pass' : nm(p); }
  free() {}
}
