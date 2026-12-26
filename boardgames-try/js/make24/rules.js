// 24 點: four numbers, each used once, with + − × ÷ and brackets to make 24. Alone, or a race to a number of points.
import { TableGame } from '../table/game.js';
import { POOL } from './pool.js';
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a)), fr = (a, b) => { const g = gcd(a, b) || 1; return b < 0 ? [-a / g, -b / g] : [a / g, b / g]; };
// Fractions as [top, bottom], so that 8 ÷ (3 − 8 ÷ 3) is exact.
export const calc = (x, o, y) => (o === '+' ? fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]) : o === '-' ? fr(x[0] * y[1] - y[0] * x[1], x[1] * y[1]) : o === '*' ? fr(x[0] * y[0], x[1] * y[1]) : y[0] ? fr(x[0] * y[1], x[1] * y[0]) : null);
export const show = (v) => (v[1] === 1 ? String(v[0]) : `${v[0]}/${v[1]}`), pretty = (e) => e.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − ');
// Reads an expression: numbers, + - * / and brackets. Returns {value, nums} or null.
export function read(text) {
  const t = String(text).match(/\d+|[-+*/()]/g); if (!t || t.join('') !== String(text) || t.length > 24) return null; let i = 0; const nums = [];
  const atom = () => { const k = t[i++]; if (k === '(') { const v = sum(); if (t[i++] !== ')') throw 0; return v; } if (!/^\d+$/.test(k || '')) throw 0; nums.push(+k); return [+k, 1]; }, many = (next, ops) => { let v = next(); while (ops.includes(t[i])) { const o = t[i++], w = next(); v = calc(v, o, w); if (!v) throw 0; } return v; }, term = () => many(atom, ['*', '/']), sum = () => many(term, ['+', '-']);
  try { const value = sum(); return i === t.length ? { value, nums } : null; } catch { return null; }
}
// The same expression as single sums, in the order one does them: [first, sign, second, result], all but the sign as fractions.
export function steps(text) {
  const t = String(text).match(/\d+|[-+*/()]/g) || [], out = []; let i = 0; const atom = () => { const k = t[i++]; if (k === '(') { const v = sum(); i++; return v; } return [+k, 1]; }, many = (next, ops) => { let v = next(); while (ops.includes(t[i])) { const o = t[i++], w = next(), r = calc(v, o, w); out.push([v, o, w, r]); v = r; } return v; }, term = () => many(atom, ['*', '/']), sum = () => many(term, ['+', '-']); sum(); return out;
}
const wrap = (e, tight) => (/^\d+$/.test(e) || (tight && !/[-+]/.test(e.replace(/\([^()]*\)/g, ''))) ? e : `(${e})`);
// All ways to 24, without the ones that only swap sides. Also says whether a way needs fractions, or numbers below zero.
export function solve(nums, enough = 1e9) {
  const out = new Map();
  const go = (l, odd, ops) => {
    if (out.size >= enough) return; if (l.length === 1) { if (l[0].v[0] === 24 && l[0].v[1] === 1 && !out.has(l[0].k)) out.set(l[0].k, { e: l[0].e, odd, ops }); return; }
    for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) { if (i === j) continue; const x = l[i], y = l[j], rest = l.filter((_, k) => k !== i && k !== j); for (const o of '+-*/') { if ((o === '+' || o === '*') && i > j) continue; const v = calc(x.v, o, y.v); if (!v) continue; const two = [x.k, y.k]; if (o === '+' || o === '*') two.sort();
      const a = o === '*' || o === '/' ? wrap(x.e, true) : x.e, b = o === '+' ? y.e : o === '-' ? (/^\d+$/.test(y.e) || !/[-+]/.test(y.e.replace(/\([^()]*\)/g, '').replace(/\([^()]*\)/g, '')) ? y.e : `(${y.e})`) : o === '*' ? wrap(y.e, true) : wrap(y.e, false); go([...rest, { v, e: a + o + b, k: `(${two.join(o)})` }], odd || v[1] !== 1 || v[0] < 0, ops + o); } }
  }; go(nums.map((n) => ({ v: [n, 1], e: String(n), k: String(n) })), false, ''); return [...out.values()];
}
export const LEVELS = { easy: '簡單', normal: '普通', hard: '困難', max: '大挑戰' };
const at = (k, i) => [...POOL[k].slice(i * 4, i * 4 + 4)].map((c) => parseInt(c, 16));
export const count = (level) => (POOL[level] || POOL.normal).length / 4;
export class Make24 extends TableGame {
  kind = 'make24';
  get n() { return this.opts.n || 1; }
  get goal() { return this.n > 1 ? this.opts.goal || 5 : Infinity; }
  deal(rnd) { this.rnd = rnd; this.score = Array(this.n).fill(0); this.round = 0; this.used = new Set(); this.next(); }
  next() { const level = POOL[this.opts.level] ? this.opts.level : 'normal', all = count(level); if (this.used.size > all * 0.8) this.used.clear(); let k; do k = Math.floor(this.rnd() * all); while (this.used.has(k)); this.used.add(k); const q = at(level, k); for (let i = 3; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } this.nums = q; this.round++; this.open = true; this.skip = []; this.by = null; this.expr = ''; }
  due() { return this.end ? [] : this.open ? [...Array(this.n).keys()].filter((s) => !this.skip.includes(s)) : [...Array(this.n).keys()]; }
  why(seat, m) {
    if (typeof m !== 'string' || m.length > 60) return '看不懂這個算式'; if (m === 'next') return this.open ? '這一題還沒結束' : ''; if (!this.open) return '這一題已經結束'; if (m === 'skip') return ''; const r = read(m); if (!r) return '看不懂這個算式';
    if (r.nums.slice().sort((a, b) => a - b).join() !== this.nums.slice().sort((a, b) => a - b).join()) return '四個數字都要用到，而且只能用一次'; return r.value[0] === 24 && r.value[1] === 1 ? '' : `算出來是 ${show(r.value)}，不是 24`;
  }
  act(seat, m) { if (m === 'next') return this.next(); if (m === 'skip') { this.skip.push(seat); if (this.skip.length === this.n) this.open = false; } else { this.open = false; this.by = seat; this.expr = m; this.score[seat]++; if (this.score[seat] >= this.goal) this.end = { winner: seat, why: `先拿到 ${this.goal} 分` }; } }
  give(seat) { if (this.end) return; const rest = this.score.map((x, i) => (i === seat ? -1 : x)), top = Math.max(...rest); this.end = { winner: this.n > 1 ? rest.indexOf(top) : null, why: '對方認輸' }; }
  view(seat) { return { kind: 'make24', n: this.n, seat, nums: this.nums.slice(), round: this.round, open: this.open, by: this.by, expr: this.expr, answers: this.open ? null : solve(this.nums, 60).sort((a, b) => a.odd - b.odd || a.e.length - b.e.length).slice(0, 3).map((x) => x.e), skip: this.skip.slice(), score: this.score.slice(), goal: this.n > 1 ? this.goal : 0, due: this.due(), moves: this.moves.length, end: this.end }; }
}
