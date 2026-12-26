// How a sudoku looks in each theme, and the drawing of the board. Everything is drawn from what it is given.
import { digits, has } from './grid.js';
export const LOOK = {
  sanguo: { paper: '#f6e7c5', edge: '#4c1418', line: '#8a6a3c', thick: '#4a2414', given: '#241007', own: '#0b4f86', two: '#8a2f0c', note: '#5a4630', pick: '#f3c04e', near: '#ecd6a4', same: '#e0b765', bad: '#b3161f', badBg: '#f7c9bd', hint: '#0f7a62', hintBg: '#a9d8c4', ring: '#b3380f', dia: '#ecd9b0', on: '#ffffff' },
  idol: { paper: '#ffffff', edge: '#c23a78', line: '#e7a9c4', thick: '#a4527a', given: '#3a1431', own: '#2440c4', two: '#b0116a', note: '#7a4a68', pick: '#ffd84d', near: '#ffe9f1', same: '#ffc3da', bad: '#c40f4a', badBg: '#ffd3dc', hint: '#0b7f69', hintBg: '#b5ecdd', ring: '#c9480a', dia: '#fdeef5', on: '#ffffff' },
};
export const VOICE = {
  sanguo: { lead: ['且看這裡。', '道理在此。', '如此便可落筆。'], done: '一格不差，佩服。', first: '承讓了，你慢慢解完。' },
  idol: { lead: ['先看這邊！', '原因是這樣。', '就是這裡！'], done: '全部填對，太厲害了！', first: '我先填完囉，你也加油！' },
};
export const look = (theme) => LOOK[theme] || LOOK.sanguo, voice = (theme) => VOICE[theme] || VOICE.sanguo;
const cross = (G, list) => { const S = new Set(list), n = G.n, out = []; for (const s of S) { const r = Math.floor(s / n), c = s % n, x = c * 100, y = r * 100; if (!r || !S.has(s - n)) out.push(`M${x} ${y}h100`); if (r === n - 1 || !S.has(s + n)) out.push(`M${x} ${y + 100}h100`); if (!c || !S.has(s - 1)) out.push(`M${x} ${y}v100`); if (c === n - 1 || !S.has(s + 1)) out.push(`M${x + 100} ${y}v100`); } return out.join(''); };
// v: digits. given: which are printed. o: sel, focus digit, bad cells, notes, by (who wrote it), show (a part of a hint), cover.
export function boardSvg(G, v, given, C, o = {}) {
  const n = G.n, W = n * 100, X = (s) => (s % n) * 100, Y = (s) => Math.floor(s / n) * 100, sq = (s, fill, x = '') => `<rect x="${X(s)}" y="${Y(s)}" width="100" height="100" fill="${fill}" ${x}/>`, h = o.show || {}, off = new Map(h.off || []), set = (l) => new Set(l || []), bad = set(o.bad), out = [];
  const cols = n === 4 ? 2 : 3, rows = n === 9 ? 3 : 2, fs = n === 9 ? 29 : 32, inset = (x) => 50 + (x - 50) * 0.93, nx = (d) => inset((((d - 1) % cols) + 0.5) * (100 / cols)), ny = (d) => inset((Math.floor((d - 1) / cols) + 0.5) * (100 / rows));
  out.push(`<rect width="${W}" height="${W}" fill="${C.paper}"/>`); if (G.dia) for (const u of G.units) if (u.k === 'dia') for (const s of u.s) out.push(sq(s, C.dia));
  if (o.sel != null && !o.show) { for (const p of G.peers[o.sel]) out.push(sq(p, C.near)); }
  const d0 = o.digit || (o.sel != null && !o.show ? v[o.sel] : 0); if (d0 && !o.show) v.forEach((x, s) => x === d0 && out.push(sq(s, C.same)));
  if (o.sel != null && !o.show) out.push(sq(o.sel, C.pick)); for (const s of bad) out.push(sq(s, C.badBg)); for (const s of set(h.tint)) out.push(sq(s, C.hintBg)); for (const s of set(h.on)) out.push(sq(s, C.on)); if (h.at != null) out.push(sq(h.at, C.hint));
  let thin = '', thick = ''; for (let i = 1; i < n; i++) { if (i % G.bw) thin += `M${i * 100} 0V${W}`; else thick += `M${i * 100} 0V${W}`; if (i % G.bh) thin += `M0 ${i * 100}H${W}`; else thick += `M0 ${i * 100}H${W}`; }
  out.push(`<path d="${thin}" stroke="${C.line}" stroke-width="2" fill="none"/><path d="${thick}" stroke="${C.thick}" stroke-width="7" fill="none"/>`);
  if (G.dia) out.push(`<path d="M0 0L${W} ${W}M${W} 0L0 ${W}" stroke="${C.thick}" stroke-opacity=".28" stroke-width="4" fill="none"/>`);
  for (const s of set(h.on)) out.push(`<rect x="${X(s) + 5}" y="${Y(s) + 5}" width="90" height="90" rx="10" fill="none" stroke="${s === h.hub ? C.ring : C.hint}" stroke-width="8"/>`);
  v.forEach((x, s) => {
    const cx = X(s) + 50, cy = Y(s);
    if (h.at === s) return out.push(`<text x="${cx}" y="${cy + 73}" font-size="66" font-weight="700" fill="${C.on}">${h.d ?? ''}</text>`);
    if (x) { const g = given[s], by = o.by?.[s]; out.push(`<text x="${cx}" y="${cy + 73}" font-size="66" font-weight="${g ? 700 : 500}" fill="${bad.has(s) ? C.bad : g ? C.given : by === 1 ? C.two : C.own}">${x}</text>`); if (bad.has(s)) out.push(`<path d="M${X(s) + 76} ${cy + 10}l14 14m0 -14l-14 14" stroke="${C.bad}" stroke-width="6" stroke-linecap="round"/>`); return; }
    const m = (o.notes?.[s] || 0) | (off.get(s) || 0); for (const d of digits(m)) { const gone = has(off.get(s) || 0, d), px = X(s) + nx(d), py = cy + ny(d); out.push(`<text x="${px}" y="${py + fs * 0.36}" font-size="${fs}" font-weight="${gone || d === d0 ? 700 : 500}" fill="${gone ? C.bad : C.note}">${d}</text>`); if (gone) out.push(`<path d="M${px - 13} ${py + 13}L${px + 13} ${py - 13}" stroke="${C.bad}" stroke-width="5"/>`); }
  });
  for (const s of set(h.ring)) out.push(`<circle cx="${X(s) + 50}" cy="${Y(s) + 50}" r="42" fill="none" stroke="${C.ring}" stroke-width="7"/>`);
  if (h.zone) out.push(`<path d="${cross(G, h.zone)}" stroke="${C.hint}" stroke-width="13" stroke-linecap="square" fill="none"/>`);
  if (o.cover) { const size = String(o.cover).length === 1 ? W * 0.4 : W * 0.1; out.push(`<rect width="${W}" height="${W}" fill="${C.paper}"/><text x="${W / 2}" y="${W / 2 + size * 0.36}" font-size="${size}" font-weight="700" fill="${C.given}">${o.cover}</text>`); }
  return `<svg class="sdk" xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 ${W + 16} ${W + 16}" text-anchor="middle" ${o.still ? 'role="img"' : 'tabindex="0" role="application"'} aria-label="${o.label || '數獨盤面'}"><rect x="-8" y="-8" width="${W + 16}" height="${W + 16}" rx="12" fill="${C.edge}"/>${out.join('')}</svg>`;
}
