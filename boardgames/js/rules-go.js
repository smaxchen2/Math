// 圍棋 rules: capture, no suicide, no repeated position, area counting.
const L = 'abcdefghijklmnopqrs';
export class GoGame {
  constructor(size = 9, komi = 7.5, setup = null, first = 0) {
    this.kind = 'go'; this.size = [size, size]; this.n = size; this.komi = komi; this.first = first; this.setup = setup;
    this.bd = new Uint8Array(size * size); if (setup) { for (const m of setup.b || []) this.bd[this.i(m)] = 1; for (const m of setup.w || []) this.bd[this.i(m)] = 2; }
    this.moves = []; this.past = []; this.caps = [0, 0]; this.seen = new Map([[this.key(), 1]]); this.end = null;
  }
  key() { return this.bd.join(''); }
  i(m) { return L.indexOf(m[1]) * this.n + L.indexOf(m[0]); }
  sq(x, y) { return L[x] + L[y]; }
  xy(m) { return [L.indexOf(m[0]), L.indexOf(m[1])]; }
  get turn() { return (this.first + this.moves.length) % 2; }
  near(p) { const n = this.n, x = p % n, r = []; if (x) r.push(p - 1); if (x < n - 1) r.push(p + 1); if (p >= n) r.push(p - n); if (p < n * n - n) r.push(p + n); return r; }
  group(bd, p) { const c = bd[p], s = [p], seen = new Set(s), libs = new Set(); while (s.length) for (const q of this.near(s.pop())) { if (!bd[q]) libs.add(q); else if (bd[q] === c && !seen.has(q)) { seen.add(q); s.push(q); } } return { stones: [...seen], libs }; }
  // Returns the board after the move, or a reason why it is not allowed.
  attempt(m) {
    if (m === 'pass') return { bd: this.bd, took: [] };
    const p = this.i(m), me = this.turn + 1; if (this.bd[p]) return { no: '這裡已經有棋子了' };
    const bd = this.bd.slice(), took = []; bd[p] = me;
    for (const q of this.near(p)) if (bd[q] === 3 - me) { const g = this.group(bd, q); if (!g.libs.size) for (const s of g.stones) { bd[s] = 0; took.push(s); } }
    if (!this.group(bd, p).libs.size) return { no: '下在這裡沒有氣，不能下' };
    if (this.seen.has(bd.join(''))) return { no: '打劫：要先在別的地方下一手' };
    return { bd, took };
  }
  why(m) { return this.attempt(m).no || ''; }
  legal() { if (this._l) return this._l; const r = []; for (let y = 0; y < this.n; y++) for (let x = 0; x < this.n; x++) { const m = this.sq(x, y); if (!this.bd[this.i(m)] && !this.attempt(m).no) r.push(m); } r.push('pass'); return (this._l = r); }
  play(m) {
    if (this.end || this.counting) return false; const a = this.attempt(m); if (a.no) return false;
    this.past.push({ bd: this.bd, caps: this.caps.slice() }); this.caps[this.turn] += a.took.length; this.bd = a.bd; this.moves.push(m); this._l = null;
    if (m !== 'pass') { const k = this.key(); this.seen.set(k, (this.seen.get(k) || 0) + 1); }
    this.lastTook = a.took.length; return true;
  }
  undo() {
    if (!this.moves.length) return false; const m = this.moves.pop();
    if (m !== 'pass') { const k = this.key(), c = this.seen.get(k); c > 1 ? this.seen.set(k, c - 1) : this.seen.delete(k); }
    const o = this.past.pop(); this.bd = o.bd; this.caps = o.caps; this._l = null; this.end = null; return true;
  }
  // Two passes in a row stop play, and counting starts.
  get counting() { const k = this.moves.length; return k > 1 && this.moves[k - 1] === 'pass' && this.moves[k - 2] === 'pass'; }
  cells() { const r = []; this.bd.forEach((v, i) => v && r.push({ x: i % this.n, y: (i / this.n) | 0, p: v === 1 ? 'B' : 'W' })); return r; }
  checked() { return null; }
  result() { return this.end; }
  get over() { return !!this.end; }
  // dead: Set of board indexes. Area counting: stones plus the points only they touch.
  score(dead = new Set()) {
    const bd = this.bd.map((v, i) => (dead.has(i) ? 0 : v)), own = new Int8Array(bd.length), seen = new Uint8Array(bd.length); let b = 0, w = 0, shared = 0;
    for (let p = 0; p < bd.length; p++) {
      if (bd[p]) { own[p] = bd[p]; bd[p] === 1 ? b++ : w++; continue; }
      if (seen[p]) continue; const s = [p], zone = [p]; seen[p] = 1; let t = 0;
      while (s.length) for (const q of this.near(s.pop())) { if (bd[q]) t |= bd[q]; else if (!seen[q]) { seen[q] = 1; s.push(q); zone.push(q); } }
      const o = t === 1 ? 1 : t === 2 ? 2 : 0; for (const z of zone) own[z] = o; if (o === 1) b += zone.length; else if (o === 2) w += zone.length; else shared += zone.length;
    }
    // points nobody owns are split
    const B = b + shared / 2, W = w + shared / 2 + this.komi; return { own, black: B, white: W, lead: B - W };
  }
  finish(dead) { const s = this.score(dead), d = Math.abs(s.lead); this.end = { winner: s.lead > 0 ? 0 : s.lead < 0 ? 1 : null, why: s.lead ? `贏 ${d} 目` : '剛好平手', score: s, dead: [...dead], sgf: s.lead > 0 ? 'B+' + d : s.lead < 0 ? 'W+' + d : '0' }; return this.end; }
  label(m) { if (m === 'pass') return '虛手'; const [x, y] = this.xy(m); return 'ABCDEFGHJKLMNOPQRST'[x] + (this.n - y); }
  free() {}
}
