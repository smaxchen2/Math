// Pieces and stones, 100 units square around (0,0). Chess shapes are original drawings.
import { GLYPH } from './glyphs.js';
const XQ = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '包', p: '卒' };
const foot = 'M-29 41C-29 31 -24 27 -17 26H17C24 27 29 31 29 41Z';
const SHAPE = {
  P: ['M0 -36A14.5 14.5 0 0 1 10 -11C14 -9 16 -6 16 -2H9C10 11 13 19 19 27H-19C-13 19 -10 11 -9 -2H-16C-16 -6 -14 -9 -10 -11A14.5 14.5 0 0 1 0 -36Z', 'M-9 -2H9'],
  R: ['M-25 -36H-13V-27H-6V-36H6V-27H13V-36H25V-16L16 -9L19 27H-19L-16 -9L-25 -16Z', 'M-22 -16H22M-16 -8H16'],
  N: ['M-22 27C-23 8 -7 1 -5 -10C-11 -4 -17 0 -25 -2C-33 -4 -33 -13 -29 -18C-22 -26 -14 -31 -9 -36L-7 -45L3 -37C27 -32 31 -2 24 27Z', 'M4 -29C16 -22 20 -4 17 20M-27 -11L-22 -13'],
  B: ['M0 -45A6 6 0 0 1 4.5 -35C14 -26 19 -18 19 -8C19 0 15 6 9 9L13 27H-13L-9 9C-15 6 -19 0 -19 -8C-19 -18 -14 -26 -4.5 -35A6 6 0 0 1 0 -45Z', 'M0 -24V-6M-8 -16H8M-10 10H10'],
  Q: ['M-32 -23L-17 -5L-15 -34L-4 -9L0 -38L4 -9L15 -34L17 -5L32 -23L21 27H-21Z', 'M-22 12C-8 17 8 17 22 12', [[-32, -25], [-15, -37], [0, -41], [15, -37], [32, -25]]],
  K: ['M-4 -47H4V-40H11V-32H4V-24C20 -31 33 -21 29 -5C26 7 20 11 17 27H-17C-20 11 -26 7 -29 -5C-33 -21 -20 -31 -4 -24V-32H-11V-40H-4Z', 'M0 -20V11M-22 12C-8 17 8 17 22 12'],
};
export function chessPiece(p, c) {
  const w = p < 'a', [a, b, line, hi] = w ? c.white : c.black, [d, detail, dots] = SHAPE[p.toUpperCase()], sh = `<ellipse cx="2" cy="41" rx="31" ry="7" fill="#000" opacity=".28"/>`;
  return sh + `<path d="${foot}" fill="${b}" stroke="${line}" stroke-width="3.4" stroke-linejoin="round"/><path d="${d}" fill="${a}" stroke="${line}" stroke-width="3.4" stroke-linejoin="round"/>` + (dots || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.8" fill="${hi}" stroke="${line}" stroke-width="2.6"/>`).join('') + `<path d="${detail}" fill="none" stroke="${w ? b : hi}" stroke-width="3.2" stroke-linecap="round"/><path d="M-20 35H20" stroke="${hi}" stroke-width="3" stroke-linecap="round"/>`;
}
export function xiangqiPiece(p, c) {
  const red = p < 'a', ink = red ? c.red : c.ink, g = GLYPH[XQ[p]];
  return `<circle cx="1.5" cy="5" r="45" fill="#000" opacity=".32"/><circle r="45" fill="${c.edge}"/><circle cy="-2.5" r="44" fill="url(#disc)" stroke="${c.rim}" stroke-width="1.6"/><circle cy="-2.5" r="37" fill="none" stroke="${ink}" stroke-width="2.6"/><path transform="translate(-32 -36) scale(.64)" d="${g}" fill="${ink}" stroke="${ink}" stroke-width="2.4"/>`;
}
export const stone = (p) => `<circle cx="2.5" cy="5" r="46" fill="#000" opacity=".3"/><circle r="46.5" fill="url(#${p === 'B' ? 'sb' : 'sw'})"/>`;
export const pieceName = (kind, p) => (kind === 'xiangqi' ? (p < 'a' ? '紅' : '黑') + XQ[p] : kind === 'go' ? (p === 'B' ? '黑子' : '白子') : (p < 'a' ? '白' : '黑') + { K: '王', Q: '后', R: '車', B: '象', N: '馬', P: '兵' }[p.toUpperCase()]);
