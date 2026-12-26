// 暗棋 as it is played in Taiwan: 32 xiangqi pieces face down on half a board. A turn turns one piece over or moves one piece one step.
// 將 士 象 車 馬 包 卒 take their equals and everything below; 卒 takes 將 and 將 cannot take 卒; 包 takes any piece by jumping over exactly one.
import { TableGame, shuffle } from '../table/game.js';
export const RANK = { k: 7, a: 6, b: 5, r: 4, n: 3, c: 2, p: 1 }, W = 8, H = 4, CALM = 60;
const SET = [...'kaabbrrnnccppppp'], red = (p) => p < 'a', low = (p) => p.toLowerCase(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const sq = (i) => 'abcdefgh'[i % W] + (((i / W) | 0) + 1), ix = (s) => 'abcdefgh'.indexOf(s[0]) + (s[1] - 1) * W;
export const beats = (p, q) => { const a = low(p), b = low(q); return a === 'p' && b === 'k' ? true : a === 'k' && b === 'p' ? false : a !== 'c' && RANK[a] >= RANK[b]; };
// Moves on a board of 32 cells: '' empty, 'x' face down, a letter for a piece (capital: red). side: 'r', 'b' or '' while no colour is known.
export function movesOf(bd, side) {
  const r = []; for (let i = 0; i < 32; i++) {
    const p = bd[i]; if (!p) continue; if (p === 'x') { r.push(sq(i)); continue; } if (!side || red(p) !== (side === 'r')) continue; const x = i % W, y = (i / W) | 0, gun = low(p) === 'c';
    for (const [a, b] of D) { let u = x + a, v = y + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; const q = bd[v * W + u]; if (!q) r.push(sq(i) + sq(v * W + u)); else if (!gun && q !== 'x' && red(q) !== red(p) && beats(p, q)) r.push(sq(i) + sq(v * W + u)); if (gun) { let over = 0; for (; u >= 0 && v >= 0 && u < W && v < H; u += a, v += b) { const t = bd[v * W + u]; if (!t) continue; if (over) { if (t !== 'x' && red(t) !== red(p)) r.push(sq(i) + sq(v * W + u)); break; } over = 1; } } }
  } return r;
}
export class DarkGame extends TableGame {
  kind = 'dark'; n = 2;
  deal(rnd) { this.hidden = shuffle([...SET, ...SET.map((c) => c.toUpperCase())], rnd); this.bd = Array(32).fill('x'); this.side = ['', '']; this.took = [[], []]; this.calm = 0; this.seen = new Map(); this.last = null; }
  due() { return this.end ? [] : [this.moves.length % 2]; }
  legal(seat = this.moves.length % 2) { return this.end ? [] : movesOf(this.bd, this.side[seat]); }
  why(seat, m) { return typeof m === 'string' && this.legal(seat).includes(m) ? '' : '這一步不能走'; }
  act(seat, m) {
    const a = ix(m); this.calm++; if (m.length === 2) { const p = (this.bd[a] = this.hidden[a]); if (!this.side[0] && !this.side[1]) { this.side[seat] = red(p) ? 'r' : 'b'; this.side[1 - seat] = red(p) ? 'b' : 'r'; } this.calm = 0; this.seen.clear(); this.last = { seat, turned: m, p }; }
    else { const b = ix(m.slice(2)), p = this.bd[a], q = this.bd[b]; this.bd[b] = p; this.bd[a] = ''; if (q) { this.took[seat].push(q); this.calm = 0; this.seen.clear(); } this.last = { seat, from: sq(a), to: sq(b), p, took: q || '' }; }
    const next = 1 - seat, mine = this.side[next], k = this.bd.join(',') + next, c = (this.seen.get(k) || 0) + 1; this.seen.set(k, c);
    if (mine && this.took[seat].length === 16) this.end = { winner: seat, why: '吃光對方的棋子' }; else if (!movesOf(this.bd, mine).length) this.end = { winner: seat, why: '對方沒有棋可以走' }; else if (c >= 3) this.end = { winner: null, why: '同樣的盤面出現三次' }; else if (this.calm >= CALM) this.end = { winner: null, why: `連續 ${CALM} 步沒有翻棋也沒有吃棋` };
  }
  give(seat) { if (!this.end) this.end = { winner: 1 - seat, why: '對方認輸' }; }
  // The same for both seats: nobody knows what lies face down. `left` counts the kinds that are still hidden.
  view(seat) { const left = {}; this.bd.forEach((c, i) => c === 'x' && (left[this.hidden[i]] = (left[this.hidden[i]] || 0) + 1)); return { kind: 'dark', n: 2, seat, bd: this.bd.slice(), side: this.side.slice(), took: this.took.map((t) => t.slice()), left: Object.fromEntries(Object.entries(left).sort()), due: this.due(), calm: this.calm, last: this.last, moves: this.moves.length, end: this.end }; }
}
const NAME = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '包', p: '卒' }; export const nameOf = (p) => NAME[p];
export const label = (last) => (!last ? '' : last.turned ? `翻出${NAME[last.p]}` : `${NAME[last.p]}${last.took ? '吃' + NAME[last.took] : '走一步'}`);
