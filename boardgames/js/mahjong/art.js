// Tile faces, drawn here. A tile is 60 wide and 80 high. Every face is a <symbol>, so that a table full of tiles stays light.
import { GLYPH } from './glyphs.js';
import { NUM, HONORS, FLOWERS, nameOf } from './tiles.js';

const RED = '#c8202f', GREEN = '#157a4a', BLUE = '#1d4f9c', INK = '#1d2433';
const glyph = (c, x, y, size, fill) => `<path transform="translate(${x} ${y}) scale(${size / 100})" d="${GLYPH[c]}" fill="${fill}" stroke="${fill}" stroke-width="2.5"/>`;
const dot = (x, y, r, c, in2 = '#fffdf6') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.66}" fill="${in2}"/><circle cx="${x}" cy="${y}" r="${r * 0.38}" fill="${c}"/>`;
const at = (l, r) => l.map(([x, y, c]) => dot(x, y, r, c)).join('');
const B = BLUE, G = GREEN, R = RED, DOTS = [
  () => `<circle cx="30" cy="40" r="22" fill="${G}"/><circle cx="30" cy="40" r="18" fill="#fffdf6"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="30" cy="28.5" rx="3.6" ry="6" fill="${R}" transform="rotate(${a} 30 40)"/>`).join('')}<circle cx="30" cy="40" r="5" fill="${G}"/>`,
  () => at([[30, 23, G], [30, 57, B]], 12.5), () => at([[15, 18, B], [30, 40, R], [45, 62, G]], 10), () => at([[17, 23, B], [43, 23, G], [17, 57, G], [43, 57, B]], 11), () => at([[15, 19, B], [45, 19, G], [30, 40, R], [15, 61, G], [45, 61, B]], 9.6),
  () => at([[17, 17, G], [43, 17, G], [17, 41, R], [43, 41, R], [17, 63, R], [43, 63, R]], 9.6), () => at([[13, 14, G], [30, 21, G], [47, 28, G], [18, 46, R], [42, 46, R], [18, 65, R], [42, 65, R]], 8.2),
  () => at([14, 31.5, 49, 66].flatMap((y) => [[18, y, B], [42, y, B]]), 8), () => at([17, 40, 63].flatMap((y, i) => [12.5, 30, 47.5].map((x) => [x, y, [G, R, B][i]])), 8),
];
const stick = (x, y, h, c, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-3.6" y="${-h / 2}" width="7.2" height="${h}" rx="3.4" fill="${c}"/><path d="M-3.6 0H3.6" stroke="#fffdf6" stroke-width="2"/><path d="M0 ${-h / 2 + 4}V-3M0 3V${h / 2 - 4}" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></g>`;
const sticks = (l, h = 24) => l.map(([x, y, c, turn]) => stick(x, y, h, c, turn)).join('');
// One of bamboo is a bird on most sets. This one is a plump little finch on a cane.
const finch = `<path d="M8 66H52" stroke="${GREEN}" stroke-width="6" stroke-linecap="round"/><path d="M22 66V62M40 66V62" stroke="#0e5a36" stroke-width="2"/><path d="M16 46C5 50 3 58 4 63C11 62 18 58 23 53Z" fill="${BLUE}"/><path d="M14 40C14 26 24 17 35 17C46 17 52 25 51 33C50 47 42 58 29 58C19 58 14 50 14 40Z" fill="${GREEN}"/><path d="M33 58C43 56 50 46 51 34C44 33 34 40 33 58Z" fill="#f2c14e"/><path d="M17 40C22 34 31 36 32 43C31 51 24 54 18 51C16 48 16 43 17 40Z" fill="${RED}"/><path d="M50 26L58 30L50 33Z" fill="#e58a1f"/><circle cx="42" cy="26" r="4.4" fill="#fffdf6"/><circle cx="43" cy="26" r="2.4" fill="${INK}"/><path d="M27 58V64M34 57V64" stroke="#b8651a" stroke-width="2.4" stroke-linecap="round"/><path d="M33 17C32 11 37 9 40 11C38 12 38 15 39 17Z" fill="${RED}"/>`;
const BAMBOO = [
  () => finch, () => sticks([[30, 22, G], [30, 58, G]], 28), () => sticks([[30, 22, G], [17, 58, B], [43, 58, B]], 28), () => sticks([[17, 22, G], [43, 22, B], [17, 58, B], [43, 58, G]], 28), () => sticks([[13, 21, G], [47, 21, B], [30, 40, R], [13, 59, B], [47, 59, G]], 27),
  () => sticks([13, 30, 47].flatMap((x) => [[x, 22, G], [x, 58, B]]), 28), () => sticks([[30, 15, R], ...[13, 30, 47].flatMap((x) => [[x, 40, x === 30 ? B : G], [x, 65, x === 30 ? B : G]])], 21),
  () => sticks([[10, 22, G], [50, 22, G], [10, 58, B], [50, 58, B]], 28) + sticks([[22.5, 23, G, 28], [37.5, 23, G, -28], [22.5, 57, B, -28], [37.5, 57, B, 28]], 27), () => sticks([13, 30, 47].flatMap((x, i) => [15, 40, 65].map((y) => [x, y, [G, R, B][i]])), 21),
];
const petals = (n, x, y, r, rx, ry, c, mid) => `${Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - r}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${(360 / n) * i} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="${mid}"/>`;
const leaf = (x, y, turn, c = GREEN, s = 1) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" d="M0 0C6 -5 14 -5 20 0C14 5 6 5 0 0Z" fill="${c}"/>`;
const PICTURE = [
  `<path d="M12 70C20 56 34 52 46 38" stroke="#7a4a2a" stroke-width="3" fill="none" stroke-linecap="round"/>${petals(5, 40, 46, 6, 4.2, 5, '#f08aa8', '#f7d56b')}${petals(5, 20, 60, 5, 3.6, 4.4, '#f7b3c6', '#f7d56b')}${leaf(28, 54, 30, '#4aa564', 0.7)}`,
  `<circle cx="30" cy="54" r="9" fill="#f08a24"/>${Array.from({ length: 8 }, (_, i) => `<path d="M30 40V35" stroke="#f08a24" stroke-width="3.4" stroke-linecap="round" transform="rotate(${i * 45} 30 54)"/>`).join('')}`,
  `<path d="M30 36L34 45L43 42L40 50L49 54L40 58L41 66L33 62L30 72L27 62L19 66L20 58L11 54L20 50L17 42L26 45Z" fill="#cf4a1f"/><path d="M30 44V74M30 60L20 52M30 60L40 52" stroke="#8c2c10" stroke-width="1.8" fill="none"/>`,
  `<g stroke="#2d7fc4" stroke-width="3" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M30 37V71M30 43L25 38M30 43L35 38M30 65L25 70M30 65L35 70" fill="none" transform="rotate(${a} 30 54)"/>`).join('')}</g>`,
  `<path d="M10 72C18 60 30 60 50 40" stroke="#5a3826" stroke-width="3.4" fill="none" stroke-linecap="round"/>${petals(5, 27, 54, 7, 5, 6, RED, '#f7d56b')}<circle cx="46" cy="42" r="4" fill="${RED}"/>`,
  `<path d="M28 74C22 58 14 50 8 48M28 74C28 58 34 46 50 42M28 74C30 64 42 58 52 60" stroke="${GREEN}" stroke-width="3.2" fill="none" stroke-linecap="round"/>${petals(5, 28, 48, 7, 3.6, 6.6, '#8a4fb8', '#f7d56b')}`,
  `${stick(22, 54, 38, GREEN)}${stick(36, 56, 34, '#2c9a60')}${leaf(38, 44, -30, GREEN, 0.8)}${leaf(20, 42, 200, GREEN, 0.7)}${leaf(38, 58, 20, '#2c9a60', 0.7)}`,
  `${petals(12, 30, 54, 11, 3.4, 8, '#eda71d', '#b86d10')}${petals(8, 30, 54, 6, 3, 5.4, '#f8cf57', '#b86d10')}`,
];
const face = (k) => k < 9 ? glyph(NUM[k], 30, 23, k < 3 ? 34 : 33, INK) + glyph('萬', 30, 57, 34, RED) : k < 18 ? DOTS[k - 9]() : k < 27 ? BAMBOO[k - 18]()
  : k === 33 ? `<rect x="11" y="14" width="38" height="52" rx="5" fill="none" stroke="${BLUE}" stroke-width="4"/><rect x="18" y="21" width="24" height="38" rx="3" fill="none" stroke="${BLUE}" stroke-width="2"/>` : k < 34 ? glyph(HONORS[k - 27], 30, 40, 46, k === 31 ? RED : k === 32 ? GREEN : INK)
  : glyph(FLOWERS[k - 34], 40, 18, 25, k < 38 ? RED : BLUE) + `<text x="13" y="24" font-size="19" font-weight="700" font-family="system-ui, sans-serif" text-anchor="middle" fill="${k < 38 ? RED : BLUE}">${((k - 34) % 4) + 1}</text>` + PICTURE[k - 34];
// All faces and the back, once per page. p: colours of the look.
export const defs = (p) => `<defs>${Array.from({ length: 42 }, (_, k) => `<symbol id="mj${k}" viewBox="0 0 60 80">${face(k)}</symbol>`).join('')}<symbol id="mjb" viewBox="0 0 60 80"><rect x="1" y="1" width="58" height="78" rx="8" fill="${p.back2}"/><rect x="1" y="1" width="58" height="72" rx="8" fill="${p.back}"/><path d="M30 18L44 37L30 56L16 37Z" fill="none" stroke="${p.back3}" stroke-width="3.4"/><circle cx="30" cy="37" r="4.5" fill="${p.back3}"/></symbol><symbol id="mjf" viewBox="0 0 60 80"><rect x="1" y="1" width="58" height="78" rx="8" fill="${p.back}"/><rect x="1" y="1" width="58" height="74" rx="8" fill="#d8ceb6"/><rect x="1" y="1" width="58" height="71" rx="8" fill="#fffdf6"/></symbol></defs>`;
// One tile with its left top corner at (x, y), w wide. k null is the back.
export const tile = (k, x, y, w, more = '') => k == null ? `<use href="#mjb" x="${x}" y="${y}" width="${w}" height="${(w * 4) / 3}"${more}/>` : `<g${more}><use href="#mjf" x="${x}" y="${y}" width="${w}" height="${(w * 4) / 3}"/><use href="#mj${k}" x="${x + w * 0.06}" y="${y + w * 0.045}" width="${w * 0.88}" height="${(w * 0.88 * 4) / 3}"/></g>`;
// A row of tiles as a picture of its own, for lists and explanations. gaps: places where a small gap goes before the tile.
export function row(kinds, { w = 30, gaps = [], hot = null, label = '' } = {}) {
  let x = 0; const out = kinds.map((k, i) => { if (gaps.includes(i)) x += w * 0.35; const dim = hot && !hot[i], t = tile(k, x, 0, w, dim ? ' opacity=".38"' : ''); x += w; return t; }).join(''); return `<svg class="mj-row" width="${Math.round(x)}" height="${Math.round((w * 4) / 3)}" viewBox="0 0 ${x || 1} ${(w * 4) / 3}" role="img" aria-label="${label || kinds.map((k) => (k == null ? '蓋著的牌' : nameOf(k))).join('、')}">${out}</svg>`;
}
// White words stand on a black plate everywhere on the table (`panel`); `deep` is the box with the number of tiles inside the black compass.
export const PALETTE = {
  sanguo: { felt: ['#2f6f5b', '#1c4a3e'], line: '#d9ad55', back: '#a3262c', back2: '#6d1419', back3: '#f0c766', ink: '#fff3dc', soft: '#cfe3d2', panel: '#0b0b0b', deep: '#262626', main: '#f0bb4a', onmain: '#2b0c14', hot: '#ff8a6b', last: '#ffd84d' },
  idol: { felt: ['#8f7be0', '#6a55c4'], line: '#ffd9ee', back: '#ff6fa6', back2: '#c23a78', back3: '#fff2a8', ink: '#ffffff', soft: '#ece4ff', panel: '#0b0b0b', deep: '#262626', main: '#ffd84d', onmain: '#45183a', hot: '#ffc2d9', last: '#fff27a' },
};
