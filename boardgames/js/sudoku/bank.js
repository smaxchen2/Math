// Puzzles made and checked beforehand by tools/build-sudoku.mjs. A puzzle number has seven digits: the set, three for the puzzle in it,
// three for how it is reshuffled. The same number is the same puzzle on every device, so two people can race without a connection.
import { grid, dice, shuffled, answers } from './grid.js';
export const SETS = [
  { id: '1', n: 4, level: 'easy', name: '四宮', par: 60 }, { id: '2', n: 6, level: 'easy', name: '六宮', par: 180 },
  { id: '3', n: 9, level: 'easy', name: '九宮簡單', par: 420 }, { id: '4', n: 9, level: 'normal', name: '九宮普通', par: 660 }, { id: '5', n: 9, level: 'hard', name: '九宮困難', par: 1200 }, { id: '6', n: 9, level: 'max', name: '九宮最強', par: 1800 },
  { id: '7', n: 9, dia: true, level: 'easy', name: '對角線簡單', par: 420 }, { id: '8', n: 9, dia: true, level: 'normal', name: '對角線普通', par: 660 }, { id: '9', n: 9, dia: true, level: 'hard', name: '對角線困難', par: 1200 },
];
export const setOf = (code) => SETS.find((s) => s.id === String(code)[0]);
// 0 is a run of empty cells written as a letter: a is one, b is two.
export const pack = (cells) => cells.map((x) => x || ' ').join('').replace(/ {1,26}/g, (r) => String.fromCharCode(96 + r.length));
export const unpack = (t) => [...t].flatMap((c) => (c >= 'a' ? Array(c.charCodeAt(0) - 96).fill(0) : [+c]));
export function reshuffle(G, cells, seed) {
  const r = dice(seed), { n } = G, names = [0, ...shuffled([...Array(n).keys()].map((i) => i + 1), r)], seq = [...Array(n).keys()]; let rows = seq, cols = seq, turn = false;
  if (G.dia) { if (r() < 0.5) rows = seq.slice().reverse(); if (r() < 0.5) cols = seq.slice().reverse(); turn = r() < 0.5; }
  else { const mix = (step) => shuffled([...Array(n / step).keys()], r).flatMap((b) => shuffled([...Array(step).keys()], r).map((k) => b * step + k)); rows = mix(G.bh); cols = mix(G.bw); turn = G.bh === G.bw && r() < 0.5; }
  return seq.flatMap((y) => seq.map((x) => names[turn ? cells[cols[x] * n + rows[y]] : cells[rows[y] * n + cols[x]]]));
}
let data = null;
export const loadBank = async (url = new URL('../../data/sudoku.json?v=61225c42db', import.meta.url)) => (data ??= await (await fetch(url)).json());
export const useBank = (d) => (data = d);
export const cleanCode = (s) => String(s).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/\D/g, '').slice(0, 7);
export const known = (code) => /^[1-9]\d{6}$/.test(code) && +code.slice(1, 4) < (data?.sets[code[0]]?.length || 0);
const pad = (x) => String(x).padStart(3, '0');
export const codeOf = (set, i, k) => set + pad(i) + pad(k);
export function randomCode(set, avoid = [], rnd = Math.random) { const many = data.sets[set].length; let c; for (let i = 0; i < 30; i++) { c = codeOf(set, Math.floor(rnd() * many), Math.floor(rnd() * 1000)); if (!avoid.some((a) => a.slice(0, 4) === c.slice(0, 4))) break; } return c; }
export function puzzle(code) { if (!known(code)) throw new Error('沒有這個題號'); const set = setOf(code), G = grid(set.n, set.dia), base = unpack(data.sets[set.id][+code.slice(1, 4)]), given = code.endsWith('000') ? base : reshuffle(G, base, +code); return { code, set, G, given, sol: answers(G, given, 1)[0] }; }
export const lessonData = () => data.lessons;
// One puzzle a day, the same for everybody: a small one, and a big one that gets harder through the week.
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1).slice(1)}-${pad(d.getDate()).slice(1)}`;
export function daily(day, small = false) { const [y, m, d] = day.split('-').map(Number), r = dice(y * 10000 + m * 100 + d + (small ? 5e8 : 0)), set = small ? '2' : '7334455'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; for (let i = 0; i < 5; i++) r(); return randomCode(set, [], r); }
