// 三國暗棋: dark chess for three on the points of half a xiangqi board. The 32 pieces lie face down in the four corners; the two generals with
// all ten soldiers are one side (0), the other red pieces the second (1), the other black pieces the third (2). No screens in here.
import { TableGame, shuffle } from '../table/game.js';
export const W = 9, H = 5, CALM = 20, NEED = [12, 10, 10], PTS = { k: 50, r: 50, n: 35, c: 35, p: 20, a: 15, b: 15 };
const SET = [...'kaabbrrnnccppppp'], ALL = [...SET, ...SET.map((c) => c.toUpperCase())], range = (n) => Array.from({ length: n }, (_, i) => i);
export const low = (p) => p.toLowerCase(), team = (p) => ('kKpP'.includes(p) ? 0 : p < 'a' ? 1 : 2), sq = (i) => 'abcdefghi'[i % W] + (((i / W) | 0) + 1), ix = (s) => 'abcdefghi'.indexOf(s[0]) + (s[1] - 1) * W;
export const SPOTS = range(45).filter((i) => i % W !== 4 && ((i / W) | 0) !== 2);
const go = (i, a, b) => { const x = (i % W) + a, y = ((i / W) | 0) + b; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; }, all = (l) => range(45).map((i) => l.map(([a, b]) => go(i, a, b)).filter((t) => t >= 0)), FOUR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const STEP = { p: all(FOUR), a: all([[1, 1], [1, -1], [-1, 1], [-1, -1]]), b: all([[2, 2], [2, -2], [-2, 2], [-2, -2]]), n: all([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) };
export const RAYS = range(45).map((i) => FOUR.map(([a, b]) => { const l = []; for (let t = go(i, a, b); t >= 0; t = go(t, a, b)) l.push(t); return l; }).filter((l) => l.length));
// Where the piece on i may go. bd: '' empty, 'x' face down, a letter for a piece (capital: red). Only open pieces of others can be taken.
export function reach(bd, i) {
  const p = bd[i], k = low(p), mine = team(p), r = [], foe = (q) => q !== 'x' && team(q) !== mine; if (STEP[k]) { for (const t of STEP[k][i]) if (!bd[t] || foe(bd[t])) r.push(t); return r; }
  for (const l of RAYS[i]) { let over = false; for (const t of l) { const q = bd[t]; if (!q) { if (!over) r.push(t); continue; } if (k === 'c' && !over) { over = true; continue; } if (foe(q)) r.push(t); break; } } return r;
}
// Everything a side may do: [from, to], or [point] for turning a piece over. side -1: not known yet, so turning over is all there is.
export function movesOf(bd, side) { const r = []; for (let i = 0; i < 45; i++) { const p = bd[i]; if (p === 'x') r.push([i]); else if (p && team(p) === side) for (const t of reach(bd, i)) r.push([i, t]); } return r; }
export const say = (m) => m.map(sq).join('');
export class Dark3Game extends TableGame {
  kind = 'dark3'; n = 3;
  deal(rnd) { const l = shuffle(ALL, rnd); this.hidden = Array(45).fill(''); this.bd = Array(45).fill(''); SPOTS.forEach((i, k) => { this.hidden[i] = l[k]; this.bd[i] = 'x'; }); Object.assign(this, { side: [-1, -1, -1], took: [[], [], []], done: [], fell: [], now: 0, calm: 0, seen: new Map(), last: null }); }
  due() { return this.end ? [] : [this.now]; }
  legal(s = this.now) { return this.end ? [] : movesOf(this.bd, this.side[s]).map(say); }
  why(s, m) { return typeof m === 'string' && this.legal(s).includes(m) ? '' : '這一步不能走'; }
  plays(s) { return !this.done.includes(s) && !this.fell.includes(s); }
  limit() { return CALM * [0, 1, 2].filter((s) => this.plays(s)).length; }
  // How many pieces of a side are still on the board, face down ones too.
  live(side) { let n = 0; this.bd.forEach((p, i) => { if (p && team(p === 'x' ? this.hidden[i] : p) === side) n++; }); return n; }
  points(s) { const lost = this.took.flat().filter((p) => team(p) === this.side[s]), sum = (l) => l.reduce((a, p) => a + PTS[low(p)], 0); return 300 - sum(lost) + sum(this.took[s]); }
  act(s, m) {
    const a = ix(m), l = (this.last = { seat: s, p: '', took: '', done: [], out: [], skip: [], got: [] }), fresh = () => { this.calm = 0; this.seen.clear(); }; this.calm++;
    if (m.length === 2) { const p = (l.p = this.bd[a] = this.hidden[a]), t = team(p); l.turned = m; fresh(); if (this.side[s] < 0 && !this.side.includes(t)) { this.side[s] = t; l.got.push(s); const rest = [0, 1, 2].filter((x) => this.side[x] < 0); if (rest.length === 1) { this.side[rest[0]] = [0, 1, 2].find((x) => !this.side.includes(x)); l.got.push(rest[0]); } } }
    else { const b = ix(m.slice(2)), q = this.bd[b]; l.p = this.bd[a]; l.from = sq(a); l.to = sq(b); this.bd[b] = l.p; this.bd[a] = ''; if (q) { l.took = q; this.took[s].push(q); fresh(); } }
    if (l.took) {
      if (this.took[s].length >= NEED[this.side[s]]) { this.done.push(s); l.done.push(s); if (this.opts.till !== 'first') this.bd = this.bd.map((p, i) => (p && team(p === 'x' ? this.hidden[i] : p) === this.side[s] ? '' : p)); }
      for (const x of [0, 1, 2]) if (this.plays(x) && this.side[x] >= 0 && !this.live(this.side[x])) { this.fell.unshift(x); l.out.push(x); }
      const left = [0, 1, 2].filter((x) => this.plays(x)); if (this.done.length && this.opts.till === 'first') return this.finish(`先吃滿 ${NEED[this.side[s]]} 顆`); if (left.length < 2) return this.finish(this.done.length ? `先吃滿 ${NEED[this.side[this.done[0]]]} 顆` : '另外兩國都被吃光', left);
    }
    // Whoever is still in and can do something goes on; the others are passed over.
    let next = -1; for (let k = 1; k < 4 && next < 0; k++) { const x = (s + k) % 3; if (!this.plays(x)) continue; if (movesOf(this.bd, this.side[x]).length) next = x; else l.skip.push(x); } if (next < 0) return this.finish('大家都沒有棋可以走，比分數'); this.now = next;
    const k = this.bd.join() + next, c = (this.seen.get(k) || 0) + 1; this.seen.set(k, c); if (c >= 3) this.finish('同樣的盤面出現三次，比分數'); else if (this.calm >= this.limit()) this.finish(`每人連走 ${CALM} 步都沒有翻棋也沒有吃棋，比分數`);
  }
  // Places: those who filled up, then the others who are still in by points, then those who lost everything.
  finish(why, still, last = []) {
    const pts = [0, 1, 2].map((s) => this.points(s)), rest = still || [0, 1, 2].filter((s) => this.plays(s) && !last.includes(s)).sort((a, b) => pts[b] - pts[a]), rank = [...this.done, ...rest, ...this.fell, ...last].filter((s, i, l) => l.indexOf(s) === i), tie = !this.done.length && rest.length > 1 && pts[rest[0]] === pts[rest[1]];
    this.end = { winner: tie ? null : rank[0], why, rank, pts };
  }
  give(s) { if (this.end) return; if (!this.plays(s)) return this.finish(this.done.length ? `先吃滿 ${NEED[this.side[this.done[0]]]} 顆` : '先結束，比分數'); this.finish('有人認輸，比分數', undefined, [s]); }
  // The same for every seat: nobody knows what lies face down. `left` counts the kinds that are still hidden.
  view(seat) { const left = {}; this.bd.forEach((p, i) => { if (p === 'x') left[this.hidden[i]] = (left[this.hidden[i]] || 0) + 1; }); return { kind: 'dark3', n: 3, seat, till: this.opts.till, bd: this.bd.slice(), side: this.side.slice(), took: this.took.map((t) => t.slice()), left: Object.fromEntries(Object.entries(left).sort()), done: this.done.slice(), fell: this.fell.slice(), due: this.due(), calm: this.calm, limit: this.limit(), last: this.last, moves: this.moves.length, end: this.end }; }
}
const NAME = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '包', p: '卒' };
export const nameOf = (p) => NAME[p];
export const label = (l) => (!l ? '' : l.turned ? `翻出${NAME[l.p]}` : `${NAME[l.p]}${l.took ? '吃' + NAME[l.took] : '走一步'}`);
