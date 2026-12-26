// 象棋 and 西洋棋 rules, answered by ffish (Fairy-Stockfish compiled to WebAssembly).
let ff = null;
export async function loadFish(opts = {}) {
  if (ff) return ff;
  const mod = await import('../vendor/ffish/ffish.js');
  ff = await mod.default(opts.wasmBinary ? opts : { locateFile: (f) => new URL('../vendor/ffish/' + f, import.meta.url).href });
  return ff;
}
const START = {
  chess: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  xiangqi: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1',
};
export class FishGame {
  constructor(kind, fen) {
    this.kind = kind; this.start = fen || START[kind]; this.moves = []; this.checks = [];
    this.b = new ff.Board(kind, this.start); this.first = this.b.turn() ? 0 : 1; this.size = kind === 'chess' ? [8, 8] : [9, 10];
  }
  get turn() { return this.b.turn() ? 0 : 1; }
  fen() { return this.b.fen(); }
  legal() { return this._l ??= this.b.legalMoves().split(' ').filter(Boolean); }
  play(m) {
    if (this.over || !this.legal().includes(m)) return false;
    this.b.push(m); this.moves.push(m); this._l = this._c = this._r = undefined; this.checks.push(this.b.isCheck()); return true;
  }
  undo() { if (!this.moves.length) return false; this.b.pop(); this.moves.pop(); this.checks.pop(); this._l = this._c = this._r = undefined; return true; }
  get over() { return !!this.result(); }
  // squares as [{x,y,p}], y counted from the top for the first player
  cells() {
    if (this._c) return this._c;
    const out = []; this.fen().split(' ')[0].split('/').forEach((row, y) => {
      let x = 0; for (const t of row.match(/\d+|./g)) { if (/\d/.test(t)) x += +t; else out.push({ x: x++, y, p: t }); }
    });
    return (this._c = out);
  }
  at(sq) { const [x, y] = this.xy(sq); return this.cells().find((c) => c.x === x && c.y === y)?.p; }
  xy(sq) { return [sq.charCodeAt(0) - 97, this.size[1] - +sq.slice(1)]; }
  sq(x, y) { return String.fromCharCode(97 + x) + (this.size[1] - y); }
  split(m) { const r = m.match(/^([a-i]\d+)([a-i]\d+)(.?)$/); return { from: r[1], to: r[2], promo: r[3] }; }
  checked() { if (!this.b.isCheck()) return null; const k = this.turn ? 'k' : 'K'; const c = this.cells().find((e) => e.p === k); return c && this.sq(c.x, c.y); }
  result() {
    if (this._r !== undefined) return this._r;
    const none = !this.legal().length, half = this.b.halfmoveClock();
    let r = null;
    if (none) {
      const chk = this.b.isCheck();
      if (this.kind === 'chess' && !chk) r = { winner: null, why: '逼和' };
      else r = { winner: 1 - this.turn, why: chk ? '將死' : '困斃' };
    } else if (this.b.isInsufficientMaterial()) r = { winner: null, why: '雙方子力都不夠將死對方' };
    else if (this.b.isGameOver(true)) {
      const res = this.b.result(true);
      if (res === '1-0' || res === '0-1') {
        const w = res === '1-0' ? 0 : 1, last = this.checks.length - 1;
        // the loser made the move before the winner's; did each of the loser's last moves give check?
        const loserMovedLast = this.turn === w ? last : last - 1;
        const always = [0, 2, 4].every((d) => this.checks[loserMovedLast - d]);
        r = { winner: w, why: always ? '長將判負' : '長捉判負' };
      } else r = { winner: null, why: half >= (this.kind === 'chess' ? 100 : 120) ? (this.kind === 'chess' ? '五十步沒有吃子或動兵' : '太久沒有吃子') : '同樣的局面出現三次' };
    }
    return (this._r = r);
  }
  label(m) { return this.kind === 'chess' ? this.b.sanMove(m) : cnMove(this, m); }
  free() { this.b.delete(); }
}
const NUM = '一二三四五六七八九', ALL = { K: '帥', A: '仕', B: '相', R: '車', N: '馬', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '炮', p: '卒' };
export function cnMove(g, m) {
  const { from, to } = g.split(m), [x, y] = g.xy(from), [u, v] = g.xy(to), p = g.at(from), red = p < 'a', t = p.toUpperCase();
  const col = (c) => (red ? NUM[8 - c] : String(c + 1)), n = (k) => (red ? NUM[k - 1] : String(k)), ahead = (a) => (red ? a : -a);
  const mates = g.cells().filter((c) => c.p === p && c.x === x).sort((a, b) => ahead(a.y) - ahead(b.y));
  let head = ALL[p] + col(x);
  if (mates.length > 1 && !'AB'.includes(t)) {
    const i = mates.findIndex((c) => c.y === y), pos = mates.length === 2 ? '前後'[i] : mates.length === 3 ? '前中後'[i] : NUM[i];
    const files = t === 'P' ? new Set(g.cells().filter((c) => c.p === p && g.cells().filter((d) => d.p === p && d.x === c.x).length > 1).map((c) => c.x)) : new Set();
    head = pos + (files.size > 1 ? col(x) : ALL[p]);
  }
  const fwd = red ? v < y : v > y;
  if (v === y) return head + '平' + col(u);
  return head + (fwd ? '進' : '退') + ('NAB'.includes(t) ? col(u) : n(Math.abs(v - y)));
}
// Reads a written move by comparing it with what every legal move would be called.
const tidy = (s) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[俥车車]/g, '車').replace(/[傌马馬]/g, '馬').replace(/[砲包炮]/g, '炮').replace(/[帅帥将將]/g, '將').replace(/[仕士]/g, '士').replace(/[相象]/g, '象').replace(/[兵卒]/g, '兵').replace(/进/g, '進').replace(/后/g, '後').replace(/[１一]/g, '1').replace(/二/g, '2').replace(/三/g, '3').replace(/四/g, '4').replace(/五/g, '5').replace(/六/g, '6').replace(/七/g, '7').replace(/八/g, '8').replace(/九/g, '9');
export function readMove(g, text) {
  const t = text.trim(); if (!t) return null;
  if (g.kind === 'chess') {
    const clean = (s) => s.replace(/[+#!?]/g, '').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
    return g.legal().find((m) => m === t.toLowerCase()) || g.legal().find((m) => clean(g.label(m)) === clean(t)) || null;
  }
  const i = t.toUpperCase().match(/^([A-I])(\d)-?([A-I])(\d)$/);
  if (i) { const m = i[1].toLowerCase() + (+i[2] + 1) + i[3].toLowerCase() + (+i[4] + 1); return g.legal().includes(m) ? m : null; }
  if (/^[a-i]\d+[a-i]\d+$/.test(t) && g.legal().includes(t)) return t;
  if (/^[A-Z+\-]/i.test(t) && !/[\u4e00-\u9fff]/.test(t)) { const w = t.toUpperCase().replace(/^H/, 'H'); return g.legal().find((m) => { const s = g.b.sanMove(m, ff.Notation.XIANGQI_WXF).toUpperCase(); return s === w || s === w.replace('.', '='); }) || null; }
  const w = tidy(t); return g.legal().find((m) => tidy(g.label(m)) === w) || null;
}
export const iccs = (m) => { const r = m.match(/^([a-i])(\d+)([a-i])(\d+)$/); return (r[1] + (r[2] - 1) + '-' + r[3] + (r[4] - 1)).toUpperCase(); };
