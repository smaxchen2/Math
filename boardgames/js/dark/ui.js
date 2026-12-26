// The board of 暗棋: four rows of eight squares, with the pieces each side has taken above and below.
import { xiangqiPiece } from '../art/pieces.js';
import { back } from '../table/list.js';
import { men, spot } from '../table/men.js';
import { movesOf, ix, sq, nameOf, label } from './rules.js';
import { best } from './mind.js';
const M = 34, TOP = 96, W = 800 + 2 * M, H = 400 + 2 * M + 2 * TOP, MORE = 108, at = (i) => [M + 50 + (i % 8) * 100, TOP + M + 50 + ((i / 8) | 0) * 100], ORDER = 'kabrncp';
const LEFT = (c) => [...'KABRNCP', ...'kabrncp'].map((p) => [p, c[p] || 0]);
function ground(c) {
  const w = c.goWood || c.wood; let s = `<defs><radialGradient id="disc" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${c.disc[0]}"/><stop offset=".7" stop-color="${c.disc[1]}"/><stop offset="1" stop-color="${c.disc[2]}"/></radialGradient><linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">${w.map((x, i) => `<stop offset="${i / 2}" stop-color="${x}"/>`).join('')}</linearGradient></defs><rect y="${TOP}" width="${W}" height="${400 + 2 * M}" rx="14" fill="url(#wood)"/>`, d = ''; for (let i = 0; i < 9; i++) d += `M${M + i * 100} ${TOP + M}V${TOP + M + 400}`; for (let i = 0; i < 5; i++) d += `M${M} ${TOP + M + i * 100}H${W - M}`;
  return s + `<path d="${d}" stroke="${c.line}" stroke-width="4" fill="none"/><rect x="${M - 10}" y="${TOP + M - 10}" width="820" height="420" fill="none" stroke="${c.line}" stroke-width="6"/>`;
}
function draw(el, v, x) {
  const c = x.T.colors; if (el._look !== x.theme || !el.querySelector('.dk')) { el._look = x.theme; el.innerHTML = `<svg class="board dk" viewBox="0 0 ${W} ${H}" role="application" aria-label="暗棋棋盤"><g>${ground(c)}</g><g class="tray"></g><g class="under"></g><g class="men"></g><g class="over"></g></svg>`; }
  // Where the screen is higher than the board needs, the pieces that were taken are drawn big, in two rows.
  const st = el.parentNode, tall = st && st.clientHeight * W / (H + 2 * MORE) >= st.clientWidth && st.clientWidth > 0; if (el._tall !== tall) { el._tall = tall; el.querySelector('.dk').setAttribute('viewBox', tall ? `0 ${-MORE} ${W} ${H + 2 * MORE}` : `0 0 ${W} ${H}`); st?.style.setProperty('--ratio', W / (tall ? H + 2 * MORE : H)); }
  const q = (k) => el.querySelector('.' + k), want = new Map(); v.bd.forEach((p, i) => { if (p) { const [a, b] = at(i); want.set(sq(i), { x: a, y: b, id: p, art: p === 'x' ? back(c) : xiangqiPiece(p, c) }); } }); men(q('men'), want, x.ev === 'move' && v.last?.from ? { from: v.last.from, to: v.last.to } : null);
  const tray = (seat, y) => v.took[seat].slice().sort((a, b) => ORDER.indexOf(a.toLowerCase()) - ORDER.indexOf(b.toLowerCase())).map((p, i) => `<g transform="translate(${tall ? 84 + (i % 8) * 100 : 30 + i * 52} ${tall ? y + (i > 7 ? 92 : 0) : y}) scale(${tall ? 0.9 : 0.52})">${xiangqiPiece(p, c)}</g>`).join(''); q('tray').innerHTML = tray(1 - v.seat, tall ? TOP - 154 : TOP / 2 - 2) + tray(v.seat, tall ? H - TOP + 60 : H - TOP / 2 + 4);
  let u = '', o = ''; const ring = (i, col, r = 48, w = 7) => `<circle cx="${at(i)[0]}" cy="${at(i)[1]}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"/>`, box = (i, col, op) => `<rect x="${at(i)[0] - 48}" y="${at(i)[1] - 48}" width="96" height="96" rx="8" fill="${col}" opacity="${op}"/>`;
  if (v.last) for (const s of v.last.turned ? [v.last.turned] : [v.last.from, v.last.to]) u += box(ix(s), c.last, 0.6); if (x.u.sel != null) { o += ring(x.u.sel, c.pick); for (const m of movesOf(v.bd, v.side[x.seat]).filter((m) => m.length > 2 && ix(m) === x.u.sel)) { const t = ix(m.slice(2)); o += v.bd[t] ? ring(t, c.target, 48, 9) : `<circle cx="${at(t)[0]}" cy="${at(t)[1]}" r="17" fill="${c.target}" stroke="#fff" stroke-width="4"/>`; } }
  if (x.u.hint) { const h = x.u.hint; if (h.length === 2) o += ring(ix(h), c.hint, 44, 11); else { const [a, b] = at(ix(h)), [e, f] = at(ix(h.slice(2))), L = Math.hypot(e - a, f - b), i = (e - a) / L, j = (f - b) / L; o += `<path d="M${a} ${b}L${e - i * 34} ${f - j * 34}" stroke="${c.hint}" stroke-width="16" stroke-linecap="round" opacity=".85"/><path d="M${e} ${f}L${e - i * 46 - j * 27} ${f - j * 46 + i * 27}L${e - i * 46 + j * 27} ${f - j * 46 - i * 27}Z" fill="${c.hint}"/>`; } } q('under').innerHTML = u; q('over').innerHTML = o;
}
function tap(x, e, el) {
  const p = spot(el.querySelector('svg'), e); if (!p || !x.can) return; const a = Math.floor((p[0] - M) / 100), b = Math.floor((p[1] - TOP - M) / 100); if (a < 0 || b < 0 || a > 7 || b > 3) return; const i = b * 8 + a, v = x.view, side = v.side[x.seat], c = v.bd[i], own = c && c !== 'x' && side && (c < 'a') === (side === 'r'), all = movesOf(v.bd, side);
  if (x.u.sel != null) { const m = sq(x.u.sel) + sq(i); if (all.includes(m)) return x.send(m); if (c && c !== 'x' && !own) x.toast(`${nameOf(v.bd[x.u.sel])}不能這樣吃${nameOf(c)}`); } else if (c && c !== 'x' && !own) x.toast(side ? '這是對方的棋子' : '先翻一顆棋');
  if (c === 'x') { x.u.sel = null; return x.send(sq(i)); } x.u.hint = null; x.u.sel = own && x.u.sel !== i ? i : null; x.paint(); if (x.u.sel != null && !all.some((m) => m.length > 2 && ix(m) === i)) x.toast('這顆棋現在走不動');
}
const colour = (s) => (s === 'r' ? '紅棋' : s === 'b' ? '黑棋' : '還沒定');
export const def = {
  kind: 'dark', name: '暗棋', secret: true, hint: true, modes: { ai: '對電腦', two: '<span class="nb">兩人</span><span class="nb">同一台</span>', watch: '<span class="nb">看電腦</span><span class="nb">對電腦</span>', net: '連線對打' }, defaults: {},
  fields: [{ name: 'side', title: '誰先翻', options: { 0: '我先', 1: '對方先', r: '隨機' }, cls: '', when: (s) => s.mode === 'ai' || s.mode === 'net' }], level: (s) => (s.mode === 'ai' ? '對手' : s.mode === 'watch' ? '兩邊的程度' : ''), opts: () => ({}),
  stage: () => W / H, draw, tap, follow: false, think: async (v, level) => best(v, level, level === 'max' ? 900 : 500), pace: 650,
  info: (v, i) => `${colour(v.side[i])}・吃了 ${v.took[i].length} 顆`, chip: (v, i) => `<span class="chip" style="background:${v.side[i] === 'r' ? '#b3161f' : v.side[i] === 'b' ? '#14202b' : 'transparent'}"></span>`,
  say: (v, players) => (v.last ? `${players[v.last.seat].name}：${label(v.last)}` : ''), noise: (v) => ({ kind: 'xiangqi', took: !!v.last?.took }),
  tell: (v, x) => { const s = v.due[0], who = x.many ? `輪到${colour(v.side[s])}` : x.can ? '輪到你' : `等${x.esc(x.players[s].name)}`; return `<span>${v.last ? x.esc(`${x.players[v.last.seat].name}：${label(v.last)}。`) : ''}${v.moves ? who : '點一顆棋把它翻開，翻到什麼顏色就用什麼顏色'}</span>${v.calm > 39 ? `<span>再 ${60 - v.calm} 步沒吃沒翻就和棋</span>` : ''}`; },
  acts: () => act2('left', 'info', '還蓋著的'), on: { left: (x) => { const c = x.T.colors, l = LEFT(x.view.left); x.sheet(`<h2>還沒翻開的棋子</h2><svg viewBox="0 0 740 330" aria-hidden="true"><defs><radialGradient id="disc" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${c.disc[0]}"/><stop offset=".7" stop-color="${c.disc[1]}"/><stop offset="1" stop-color="${c.disc[2]}"/></radialGradient></defs>${l.map(([p, k], i) => `<g transform="translate(${60 + (i % 7) * 104} ${60 + ((i / 7) | 0) * 165})" opacity="${k ? 1 : 0.25}">${xiangqiPiece(p, c)}<text y="78" font-size="34" font-weight="700" text-anchor="middle" fill="currentColor">${k}</text></g>`).join('')}</svg><button class="btn go" data-do="shut">知道了</button>`); } },
  verdict: (e, p) => (e.winner == null ? `和棋：${e.why}` : `${p[e.winner].name}贏了：${e.why}`),
  rules: `<p>象棋的 32 顆棋子全部蓋著，擺在半張棋盤上。輪到你時，<b>翻一顆棋</b>，或<b>走一步自己的棋</b>。第一個人翻到什麼顏色，就用那個顏色。</p><ul><li><b>走法：</b>每顆棋都是上下左右走一格。</li><li><b>誰吃誰：</b>將、士、象、車、馬、包、卒，大的吃小的，一樣大也能吃。只有卒可以吃將，將不能吃卒。</li><li><b>包：</b>要隔一顆棋才能吃，多遠都可以，什麼都能吃。中間那顆蓋著的也算。</li><li><b>蓋著的棋</b>不能吃。</li><li><b>贏：</b>吃光對方的棋，或讓對方沒有棋可以走。</li><li><b>和棋：</b>同樣的盤面出現三次，或連續 60 步沒有人翻棋也沒有人吃棋。</li></ul>`,
};
const act2 = (what, icon, text) => `<button data-do="tb" data-go="${what}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01"/></svg>${text}</button>`;
