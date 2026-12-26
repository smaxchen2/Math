// Puts a step of the teacher into plain words, in three parts: where to look, why, and what to do. Also says which cells to light up.
import { digits } from './grid.js';
import { WAYS } from './teacher.js';
const NINE = ['左上', '中上', '右上', '左中', '正中間', '右中', '左下', '中下', '右下'], SIX = ['左上', '右上', '左邊中間', '右邊中間', '左下', '右下'], FOUR = ['左上', '右上', '左下', '右下'];
export const unitName = (G, u) => (u.k === 'row' ? `第 ${u.i + 1} 橫排` : u.k === 'col' ? `第 ${u.i + 1} 直排` : u.k === 'dia' ? (u.i ? '右上到左下的斜線' : '左上到右下的斜線') : { 9: NINE, 6: SIX, 4: FOUR }[G.n][u.i] + '這一宮');
export const cellName = (G, s) => `第 ${Math.floor(s / G.n) + 1} 橫排第 ${(s % G.n) + 1} 格`;
const list = (l, and = '和') => (l.length < 2 ? l.join('') : l.slice(0, -1).join('、') + and + l.at(-1)), nums = (ds, and = '和') => list(ds.map(String), ` ${and} `);
const tidy = (l) => l.sort((a, b) => a.u.id - b.u.id);
// The fewest rows, columns, boxes that already hold the digit and together block every other free cell of the unit.
function blockers(G, v, u, d, at) {
  let left = u.s.filter((s) => !v[s] && s !== at); const out = [];
  while (left.length) { let best = null, most = []; for (const w of G.units) { if (w === u) continue; const src = w.s.find((s) => v[s] === d); if (src == null) continue; const hit = left.filter((s) => w.s.includes(s)); if (hit.length > most.length) { best = { u: w, src }; most = hit; } } if (!best) return { out: tidy(out), rest: left }; out.push(best); left = left.filter((s) => !most.includes(s)); }
  return { out: tidy(out), rest: [] };
}
// parts: three sentences. show: for each part, zone = outlined unit, tint = soft colour, ring = circled digits, on = cells of the pattern, off = notes to cross out, at = the answer.
export function explain(G, v, C, s) {
  const nm = (u) => unitName(G, u), name = WAYS[s.way].name, all = `1 到 ${G.n}`;
  if (s.way === 'last') return { name, parts: [`看${nm(s.u)}，只剩一格是空的。`, `${all} 數一數，這裡只少了 ${s.d}。`, `這一格填 ${s.d}。`], show: [{ zone: s.u.s }, { zone: s.u.s, tint: s.u.s.filter((c) => v[c]) }, { zone: s.u.s, at: s.at }] };
  if (s.way === 'box' || s.way === 'line') {
    const b = blockers(G, v, s.u, s.d, s.at), tint = b.out.flatMap((x) => x.u.s), ring = b.out.map((x) => x.src), why = b.out.length ? `${list(b.out.map((x) => nm(x.u)))}已經有 ${s.d} 了，${b.rest.length ? '再加上劃掉的筆記，' : ''}所以其他空格都不能放。` : `照劃掉的筆記看，其他空格都不能放 ${s.d}。`;
    return { name, parts: [`看${nm(s.u)}，${s.d} 能放在哪一格？`, why, `只剩這一格，填 ${s.d}。`], show: [{ zone: s.u.s }, { zone: s.u.s, tint, ring }, { zone: s.u.s, tint, ring, at: s.at }] };
  }
  if (s.way === 'only') {
    const seen = new Map(); for (const p of G.peers[s.at]) if (v[p] && !seen.has(v[p])) seen.set(v[p], p); const ds = [...seen.keys()].sort((a, b) => a - b), short = ds.length < G.n - 1;
    return { name, parts: [`看${cellName(G, s.at)}，想想哪些數字不能填。`, `同一橫排、直排${G.of[s.at].length > 3 ? '、斜線' : ''}和這一宮，已經有 ${nums(ds)} 了。${short ? '再扣掉劃掉的筆記，就只剩一個數字。' : ''}`, `只剩 ${s.d} 能填。`], show: [{ on: [s.at] }, { on: [s.at], ring: [...seen.values()] }, { ring: [...seen.values()], at: s.at }] };
  }
  const off = s.off, do3 = (t) => t + '把這些筆記劃掉。';
  if (s.way === 'lock') return { name, parts: [`看${nm(s.u)}的 ${s.ds[0]}，它能放在哪幾格？`, `這幾格剛好都在${nm(s.to)}${s.to.k === 'box' ? '裡' : '上'}，所以${nm(s.to)}的 ${s.ds[0]} 一定在這幾格裡。`, do3(`${nm(s.to)}的其他格子就不會是 ${s.ds[0]}，`)], show: [{ zone: s.u.s, on: s.on }, { zone: s.u.s, on: s.on, tint: s.to.s }, { zone: s.u.s, on: s.on, tint: s.to.s, off }] };
  const many = { 2: '兩', 3: '三' }[s.ds.length];
  if (s.way === 'pair' || s.way === 'triple') return { name, parts: [`看${nm(s.u)}，有${many}格只會是 ${nums(s.ds, '或')}。`, `${many}格分${many}個數字，剛好分完，所以 ${nums(s.ds)} 一定都在這${many}格裡。`, do3(`${nm(s.u)}的其他格子就不會是 ${nums(s.ds, '或')}，`)], show: [{ zone: s.u.s, on: s.on }, { zone: s.u.s, on: s.on, tint: s.u.s }, { zone: s.u.s, on: s.on, off }] };
  if (s.way === 'hpair' || s.way === 'htriple') return { name, parts: [`看${nm(s.u)}，找找 ${nums(s.ds)} 能放在哪裡。`, `${nums(s.ds)} 都只能放在這${many}格，所以這${many}格會被它們占滿。`, do3(`這${many}格就不會是別的數字，`)], show: [{ zone: s.u.s }, { zone: s.u.s, on: s.on }, { zone: s.u.s, on: s.on, off }] };
  if (s.way === 'xwing') { const d = s.ds[0], us = s.us.flatMap((u) => u.s), to = s.tos.flatMap((u) => u.s); return { name, parts: [`看${list(s.us.map(nm))}的 ${d}。`, `這兩排的 ${d} 都只能放在${list(s.tos.map(nm))}，四個角裡一定有對角的兩個是 ${d}。`, do3(`${list(s.tos.map(nm))}的其他格子就不會是 ${d}，`)], show: [{ tint: us, on: s.on }, { tint: to, on: s.on }, { tint: to, on: s.on, off }] }; }
  const z = s.ds[0]; return { name, parts: [`看這三格，每一格都只剩兩個數字。`, `中間這格（${cellName(G, s.hub)}）不管是 ${nums(digits(C[s.hub]), '還是')}，另外兩格一定有一格是 ${z}。`, do3(`跟那兩格都同排或同宮的格子，就不會是 ${z}，`)], show: [{ on: s.on }, { on: s.on, hub: s.hub }, { on: s.on, hub: s.hub, off }] };
}
