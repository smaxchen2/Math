// The pieces of 三國棋. Whose piece it is shows in the colour and in the outline: 蜀 red and round, 魏 blue and square, 吳 green with six sides.
import { GLYPH } from '../art/glyphs.js';
import { label, owner } from './rules.js';
export const STATE = ['蜀', '魏', '吳'], TINT = ['#c22a20', '#2459b8', '#1c7c46'];
const hex = (r) => 'M' + [0, 1, 2, 3, 4, 5].map((i) => `${(Math.sin((i * Math.PI) / 3) * r).toFixed(1)} ${(-Math.cos((i * Math.PI) / 3) * r).toFixed(1)}`).join('L') + 'Z';
const OUT = [(r, a) => `<circle r="${r}" ${a}/>`, (r, a) => `<rect x="${-r * 0.93}" y="${-r * 0.93}" width="${r * 1.86}" height="${r * 1.86}" rx="${r * 0.3}" ${a}/>`, (r, a) => `<path d="${hex(r * 1.1)}" stroke-linejoin="round" ${a}/>`];
// One piece: the outline with number s in the colour `ink`, and what is written on it.
export const token = (s, ink, body, inner) => OUT[s](45, 'fill="#000" opacity=".28" transform="translate(1.5 5)"') + OUT[s](45, `fill="${ink}" stroke="${ink}" stroke-width="3"`) + OUT[s](38, `fill="${body}"`) + inner;
export const word = (t, ink) => `<text y="3" font-size="56" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${ink}" font-family="system-ui,sans-serif">${t}</text>`, glyph = (t, ink) => `<path transform="translate(-34 -36) scale(.68)" d="${GLYPH[t]}" fill="${ink}" stroke="${ink}" stroke-width="3.4"/>`;
// c: the colours of the theme, or null for the small sign of a state with its name on it.
export function man(k, c, name) { const s = owner(k), ink = TINT[s]; return token(s, ink, c ? 'url(#disc)' : '#fff8ea', name ? word(name, ink) : glyph(label(k), ink)); }
