// Small drawing kit shared by every character: tapered hair locks, mirrored shapes, cel shading.
const f1 = (n) => Math.round(n * 10) / 10;
export const INK = '#1d1620';
let uid = 0; export const id = (p = 'g') => p + (++uid).toString(36);
export const P = (d, fill, o = {}) => `<path d="${d}" fill="${fill}"${o.s === 0 ? '' : ` stroke="${o.c || INK}" stroke-width="${o.s ?? 2.6}" stroke-linejoin="round" stroke-linecap="round"`}${o.x ? ' ' + o.x : ''}/>`;
export const L = (d, c = INK, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const G = (s, x = '') => `<g ${x}>${s}</g>`;
export const mirror = (s, cx = 200) => `<g transform="matrix(-1 0 0 1 ${2 * cx} 0)">${s}</g>`;
export const both = (s, cx = 200) => s + mirror(s, cx);
export const clip = (d, s) => { const i = id('c'); return `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${s}</g>`; };
export const grad = (stops, a = [0, 0, 0, 1]) => { const i = id('l'); return [`<linearGradient id="${i}" x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}">${stops.map(([o, c, q]) => `<stop offset="${o}" stop-color="${c}"${q != null ? ` stop-opacity="${q}"` : ''}/>`).join('')}</linearGradient>`, `url(#${i})`]; };
// A lock of hair along a curve: starts w wide, swells a little, ends in a point.
export function lock(p, w, o = {}) {
  const [a, b, c, d] = p, n = 16, l = [], r = [], base = o.base ?? 0.7;
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
    let dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]), dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]); const h = Math.hypot(dx, dy) || 1; dx /= h; dy /= h;
    const k = (w / 2) * (t < 0.35 ? base + (1 - base) * Math.sin((t / 0.35) * Math.PI / 2) : Math.pow((1 - t) / 0.65, o.sharp ?? 0.8)); l.push([x - dy * k, y + dx * k]); r.push([x + dy * k, y - dx * k]);
  }
  const pts = l.concat(r.reverse()); return 'M' + pts.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'Z';
}
// Paint a list of locks: outline and base first, then a shadow strand and a light strand inside each.
export function hair(list, col, o = {}) {
  return list.map(([p, w, q = {}]) => {
    const mid = (k) => p.map(([x, y], i) => { const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(3, i + 1)], h = Math.hypot(bx - ax, by - ay) || 1; return [x - ((by - ay) / h) * w * k, y + ((bx - ax) / h) * w * k]; });
    return P(lock(p, w, q), q.fill || col.base, { s: o.s ?? 2.2, c: col.line || INK }) + P(lock(mid(q.flip ? -0.2 : 0.2), w * 0.46, q), col.dark, { s: 0 }) + (q.light === 0 ? '' : L('M' + mid(q.flip ? 0.17 : -0.17).slice(0, 4).map((e, i) => (i === 1 ? 'C' : '') + f1(e[0]) + ' ' + f1(e[1])).join(' '), col.light, w * 0.07 + 0.8, 'stroke-dasharray="26 300" stroke-dashoffset="-16" opacity=".85"'));
  }).join('');
}
