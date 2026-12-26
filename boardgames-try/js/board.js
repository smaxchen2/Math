// Draws any of the three boards as one SVG and reports taps as squares. It knows no rules.
import { chessPiece, xiangqiPiece, stone, pieceName } from './art/pieces.js';
import { GLYPH } from './art/glyphs.js';
const DEFS = (c, kind, w = (kind === 'go' && c.goWood) || c.wood) => `<defs><radialGradient id="sb" cx=".34" cy=".28" r=".8"><stop offset="0" stop-color="${c.stoneB[0]}"/><stop offset=".45" stop-color="${c.stoneB[1]}"/><stop offset="1" stop-color="${c.stoneB[2]}"/></radialGradient><radialGradient id="sw" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="${c.stoneW[0]}"/><stop offset=".6" stop-color="${c.stoneW[1]}"/><stop offset="1" stop-color="${c.stoneW[2]}"/></radialGradient><radialGradient id="disc" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${c.disc[0]}"/><stop offset=".7" stop-color="${c.disc[1]}"/><stop offset="1" stop-color="${c.disc[2]}"/></radialGradient><linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${w[0]}"/><stop offset=".5" stop-color="${w[1]}"/><stop offset="1" stop-color="${w[2]}"/></linearGradient></defs>`;
const grain = (w, h, c) => { let s = ''; for (let i = 0; i < 16; i++) { const y = (h / 16) * i + ((i * 37) % 23); s += `<path d="M0 ${y}C${w * 0.3} ${y + ((i * 13) % 30) - 15} ${w * 0.6} ${y + ((i * 29) % 34) - 12} ${w} ${y + ((i * 7) % 26) - 10}"/>`; } return `<g fill="none" stroke="${c}" stroke-width="3" opacity=".16">${s}</g>`; };
export function boardSvg(kind, n, c, coords = true) {
  if (kind === 'go' || kind === 'gomoku') {
    const M = 78, W = (n - 1) * 100 + 2 * M, stars = n === 15 ? [3, 7, 11] : n === 19 ? [3, 9, 15] : n === 13 ? [3, 6, 9] : [2, 4, 6]; let s = `<rect width="${W}" height="${W}" fill="url(#wood)"/>${grain(W, W, c.line)}`, d = '';
    for (let i = 0; i < n; i++) d += `M${M} ${M + i * 100}H${W - M}M${M + i * 100} ${M}V${W - M}`;
    s += `<path d="${d}" stroke="${c.line}" stroke-width="${n > 13 ? 3.4 : 2.6}"/><rect x="${M}" y="${M}" width="${W - 2 * M}" height="${W - 2 * M}" fill="none" stroke="${c.line}" stroke-width="6"/>`;
    for (const x of stars) for (const y of stars) if (n > 15 || (x === stars[1]) === (y === stars[1])) s += `<circle cx="${M + x * 100}" cy="${M + y * 100}" r="${n > 13 ? 12 : 9}" fill="${c.line}"/>`;
    return { W, H: W, M, s };
  }
  if (kind === 'xiangqi') {
    const M = 90, W = 800 + 2 * M, H = 900 + 2 * M, X = (x) => M + x * 100, Y = (y) => M + y * 100; let d = '';
    for (let y = 0; y < 10; y++) d += `M${X(0)} ${Y(y)}H${X(8)}`; for (let x = 0; x < 9; x++) d += x % 8 ? `M${X(x)} ${Y(0)}V${Y(4)}M${X(x)} ${Y(5)}V${Y(9)}` : `M${X(x)} ${Y(0)}V${Y(9)}`;
    d += `M${X(3)} ${Y(0)}L${X(5)} ${Y(2)}M${X(5)} ${Y(0)}L${X(3)} ${Y(2)}M${X(3)} ${Y(9)}L${X(5)} ${Y(7)}M${X(5)} ${Y(9)}L${X(3)} ${Y(7)}`; let t = '';
    for (const [x, y] of [[1, 2], [7, 2], [1, 7], [7, 7], ...[0, 2, 4, 6, 8].flatMap((q) => [[q, 3], [q, 6]])]) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (x + a >= 0 && x + a <= 8) t += `M${X(x) + a * 9} ${Y(y) + b * 25}V${Y(y) + b * 9}H${X(x) + a * 25}`;
    const g = (ch, x) => `<path transform="translate(${x - 34} ${Y(4) + 16}) scale(.68)" d="${GLYPH[ch]}" fill="${c.line}" opacity=".72"/>`;
    return { W, H, M, s: `<rect width="${W}" height="${H}" fill="url(#wood)"/>${grain(W, H, c.line)}<path d="${d}" stroke="${c.line}" stroke-width="3"/><path d="${t}" fill="none" stroke="${c.line}" stroke-width="3"/><rect x="${M - 13}" y="${M - 13}" width="826" height="926" fill="none" stroke="${c.line}" stroke-width="6"/>` + g('楚', X(1.5)) + g('河', X(2.5)) + g('漢', X(5.5)) + g('界', X(6.5)) };
  }
  if (kind === 'othello') { const M = 40, W = 800 + 2 * M; let d = ''; for (let i = 1; i < 8; i++) d += `M${M} ${M + i * 100}H${W - M}M${M + i * 100} ${M}V${W - M}`; const [f, g] = c.felt || ['#2f9463', '#1f7049']; return { W, H: W, M, s: `<rect width="${W}" height="${W}" fill="${c.frame}"/><rect x="${M}" y="${M}" width="800" height="800" fill="${f}"/><path d="${d}" stroke="${g}" stroke-width="5"/>${[2, 6].flatMap((x) => [2, 6].map((y) => `<circle cx="${M + x * 100}" cy="${M + y * 100}" r="9" fill="${g}"/>`)).join('')}<rect x="${M}" y="${M}" width="800" height="800" fill="none" stroke="${c.gold}" stroke-width="4"/>` }; }
  const M = 40, W = 800 + 2 * M; let s = `<rect width="${W}" height="${W}" fill="${c.frame}"/>`; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += `<rect x="${M + x * 100}" y="${M + y * 100}" width="100" height="100" fill="${(x + y) % 2 ? c.dark : c.light}"/>`;
  return { W, H: W, M, s: s + `<rect x="${M}" y="${M}" width="800" height="800" fill="none" stroke="${c.gold}" stroke-width="4"/>` };
}
export function makeBoard(el, { kind, n = 9, colors: c, onTap, still }) {
  const five = kind === 'gomoku'; if (five) kind = 'go'; const COL = five ? 'ABCDEFGHIJKLMNOPQRS' : 'ABCDEFGHJKLMNOPQRST';
  const [nx, ny] = kind === 'go' ? [n, n] : kind === 'chess' || kind === 'othello' ? [8, 8] : [9, 10], B = boardSvg(kind, n, c), rev = kind === 'othello', off = kind === 'chess' || rev ? 50 : 0, S = (x, y) => rev ? 'abcdefgh'[x] + (y + 1) : (kind === 'go' ? COL[x] && 'abcdefghijklmnopqrs'[x] + 'abcdefghijklmnopqrs'[y] : 'abcdefghi'[x] + (ny - y));
  el.innerHTML = `<svg class="board" viewBox="0 0 ${B.W} ${B.H}" tabindex="0" role="application" aria-label="棋盤">${DEFS(c, kind)}<g class="ground">${B.s}</g><g class="names"></g><g class="under"></g><g class="men"></g><g class="over"></g></svg>`;
  const svg = el.firstChild, q = (k) => svg.querySelector('.' + k), men = q('men'), under = q('under'), over = q('over'), names = q('names'); let flip = false, nodes = new Map(), st = {}, cur = null, keyed = false;
  const at = (x, y) => [B.M + off + (flip ? nx - 1 - x : x) * 100, B.M + off + (flip ? ny - 1 - y : y) * 100], xy = (s) => rev ? [s.charCodeAt(0) - 97, +s[1] - 1] : (kind === 'go' ? ['abcdefghijklmnopqrs'.indexOf(s[0]), 'abcdefghijklmnopqrs'.indexOf(s[1])] : [s.charCodeAt(0) - 97, ny - +s.slice(1)]), pos = (s) => at(...xy(s));
  const draw = (p) => (rev ? `<g transform="scale(.86)">${stone(p)}</g>` : kind === 'go' ? stone(p) : kind === 'chess' ? chessPiece(p, c) : xiangqiPiece(p, c));
  const label = () => { let s = ''; const f = kind === 'go' ? (n > 13 ? 30 : 26) : 24, put = (x, y, t) => (s += `<text x="${x}" y="${y}" font-size="${f}" text-anchor="middle" dominant-baseline="central">${t}</text>`); if (kind === 'xiangqi') { for (let i = 0; i < 9; i++) { put(at(i, 0)[0], flip ? B.H - 20 : 20, i + 1); put(at(i, 0)[0], flip ? 20 : B.H - 20, '九八七六五四三二一'[i]); } } else for (let i = 0; i < nx; i++) { const e = kind === 'go' ? 27 : 20; put(at(i, 0)[0], B.H - e, kind === 'go' ? COL[i] : 'abcdefgh'[i]); put(e, at(0, i)[1], rev ? i + 1 : ny - i); } names.innerHTML = `<g fill="${off ? c.gold : c.line}" font-weight="700" opacity="${off ? 1 : 0.75}">${s}</g>`; };
  label();
  const ring = (s, col, r = 48, w = 6) => { const [x, y] = pos(s); return kind === 'chess' ? `<rect x="${x - 47}" y="${y - 47}" width="94" height="94" rx="8" fill="none" stroke="${col}" stroke-width="${w}"/>` : `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"/>`; };
  const corner = (s, col) => { const [x, y] = pos(s); return `<path d="${[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `M${x + a * 44} ${y + b * 26}V${y + b * 44}H${x + a * 26}`).join('')}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round"/>`; };
  const api = {
    svg, tap: (s) => onTap?.(s),
    set(s) {
      if (s.flip !== undefined && s.flip !== flip) { flip = s.flip; label(); nodes.forEach((o) => place(o)); } st = { ...st, ...s };
      if (s.cells) {
        const want = new Map(s.cells.map((e) => [S(e.x, e.y), e.p])), free = []; const last = st.last || [];
        for (const [k, o] of nodes) if (want.get(k) === o.p) want.delete(k); else { free.push(o); nodes.delete(k); }
        for (const [k, p] of want) { let i = kind === 'go' || rev ? -1 : free.findIndex((o) => o.p === p && o.s === last[0]); if (i < 0 && kind !== 'go' && !rev) i = free.findIndex((o) => o.p === p); let o; if (i >= 0) { o = free.splice(i, 1)[0]; o.s = k; men.appendChild(o.g); } else { o = { p, s: k, g: document.createElementNS('http://www.w3.org/2000/svg', 'g') }; o.g.innerHTML = `<g class="man">${draw(p)}</g>`; o.g.setAttribute('class', 'cell' + (still ? '' : rev && free.some((f) => f.s === k) ? ' turned' : ' fresh')); men.appendChild(o.g); } nodes.set(k, o); place(o); }
        free.forEach((o) => o.g.remove());
      }
      paint();
    },
    keys(e) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); keyed = true; cur ??= [nx >> 1, ny >> 1];
      if (d) { const f = flip ? -1 : 1; cur = [Math.min(nx - 1, Math.max(0, cur[0] + d[0] * f)), Math.min(ny - 1, Math.max(0, cur[1] + d[1] * f))]; paint(); } else onTap?.(S(...cur));
    },
    name(s) { const [x, y] = xy(s), o = nodes.get(s); return (kind === 'go' ? COL[x] + (n - y) : s) + (o ? ' ' + pieceName(rev ? 'go' : kind, o.p) : ''); },
  };
  const place = (o) => { const [x, y] = pos(o.s); o.g.style.transform = `translate(${x}px,${y}px)`; o.g.setAttribute('transform', `translate(${x} ${y})`); };
  const paint = () => {
    let u = '', o = ''; const last = st.last || [], lm = last[last.length - 1];
    if (kind === 'chess') { for (const s of last) { const [x, y] = pos(s); u += `<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="${c.last}" opacity=".5"/>`; } if (st.sel) { const [x, y] = pos(st.sel); u += `<rect x="${x - 50}" y="${y - 50}" width="100" height="100" fill="${c.pick}" opacity=".6"/>`; } } else if (kind === 'xiangqi') { if (last[0]) u += corner(last[0], c.lastLine); if (lm) o += corner(lm, c.lastLine); if (st.sel) o += ring(st.sel, c.pick, 49, 7); } else if (lm && lm !== 'pass') { const [x, y] = pos(lm), k = nodes.get(lm); o += `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="${k?.p === 'B' ? '#fff' : '#111'}" stroke-width="6"/>`; }
    if (st.check) { const [x, y] = pos(st.check); u += `<circle cx="${x}" cy="${y}" r="${kind === 'chess' ? 48 : 58}" fill="#e02222" opacity=".62"/>`; }
    for (const s of st.targets || []) { const [x, y] = pos(s); o += nodes.has(s) ? ring(s, c.target, 49, 8) : `<circle cx="${x}" cy="${y}" r="15" fill="${c.target}" stroke="#fff" stroke-width="3" opacity=".92"/>`; }
    if (st.hint) { const h = st.hint; if (h.length > 1) { const [a, b] = pos(h[0]), [x, y] = pos(h[1]), L = Math.hypot(x - a, y - b) || 1, i = (x - a) / L, j = (y - b) / L; o += `<path d="M${a + i * 20} ${b + j * 20}L${x - i * 40} ${y - j * 40}" stroke="${c.hint}" stroke-width="16" stroke-linecap="round" opacity=".85"/><path d="M${x} ${y}L${x - i * 48 - j * 27} ${y - j * 48 + i * 27}L${x - i * 48 + j * 27} ${y - j * 48 - i * 27}Z" fill="${c.hint}" opacity=".9"/>`; } else if (h[0] !== 'pass') { const [x, y] = pos(h[0]); o += `<circle cx="${x}" cy="${y}" r="34" fill="${c.hint}" opacity=".45"/><circle cx="${x}" cy="${y}" r="34" fill="none" stroke="${c.hint}" stroke-width="8"/>`; } }
    for (const s of st.ban || []) { const [x, y] = pos(s); u += `<path d="M${x - 20} ${y - 20}L${x + 20} ${y + 20}M${x + 20} ${y - 20}L${x - 20} ${y + 20}" stroke="#c2181f" stroke-width="9" stroke-linecap="round"/>`; }
    for (const s of st.win || []) o += ring(s, c.last, 40, 11);
    if (st.ghost) { const [x, y] = pos(st.ghost.s); o += `<g transform="translate(${x} ${y})" opacity=".62">${stone(st.ghost.p)}</g><circle cx="${x}" cy="${y}" r="52" fill="none" stroke="${c.pick}" stroke-width="7"/>`; }
    if (st.own) st.own.forEach((v, i) => { if (!v) return; const x = i % n, y = Math.floor(i / n), k = nodes.get(S(x, y)), dead = st.dead?.has(i); if (k && !dead) return; const [a, b] = at(x, y); o += `<rect x="${a - 15}" y="${b - 15}" width="30" height="30" rx="4" fill="${v === 1 ? '#111' : '#fff'}" stroke="${v === 1 ? '#fff' : '#111'}" stroke-width="3"/>`; });
    if (cur && keyed && document.activeElement === svg) o += ring(S(...cur), c.pick, 54, 5);
    under.innerHTML = u; over.innerHTML = o; nodes.forEach((e) => { const d = kind === 'go' && st.dead?.has(xy(e.s)[1] * n + xy(e.s)[0]); e.g.style.opacity = d ? 0.45 : ''; });
  };
  svg.addEventListener('click', (e) => { const r = svg.getBoundingClientRect(); if (!r.width) return; let x = Math.round(((e.clientX - r.left) / r.width * B.W - B.M - off) / 100), y = Math.round(((e.clientY - r.top) / r.height * B.H - B.M - off) / 100); if (x < 0 || y < 0 || x >= nx || y >= ny) return; if (flip) { x = nx - 1 - x; y = ny - 1 - y; } cur = [x, y]; keyed = false; onTap?.(S(x, y)); });
  svg.addEventListener('keydown', api.keys); svg.addEventListener('blur', () => paint());
  return api;
}
