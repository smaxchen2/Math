// The board of 跳棋: a six-pointed star with one's own corner at the bottom.
import { men, spot } from '../table/men.js';
import { ask } from '../table/think.js';
import { HOLES, PLACES, homeOf, goalOf, reach, read } from './rules.js';
import { marble, COLOR, NAME } from './marble.js';
const W = 1330, H = 1520, S = Math.sqrt(3) / 2;
// Where hole i lies when corner k is at the bottom.
const place = (i, k) => { const [x, , z] = HOLES[i], a = (x + z / 2) * 100, b = z * S * 100, t = (-Math.PI / 3) * k, c = Math.cos(t), s = Math.sin(t); return [Math.round((a * c - b * s) * 10) / 10, Math.round((a * s + b * c) * 10) / 10]; };
const TIP = [0, 1, 2].map((j) => { const t = Math.PI / 2 + (j * 2 * Math.PI) / 3; return [Math.cos(t) * 770, Math.sin(t) * 770]; }), tri = (f) => `M${TIP.map(([x, y]) => `${(x * f).toFixed(1)} ${(y * f).toFixed(1)}`).join('L')}Z`;
const wedge = (j) => { const pt = (r, d) => { const t = Math.PI / 2 + (j * Math.PI) / 3 + d; return `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; }; return `M${pt(770, 0)}L${pt(444.6, Math.PI / 6)}L${pt(444.6, -Math.PI / 6)}Z`; };
function ground(c, n, k, goal, many) {
  const w = c.goWood || c.wood; let s = `<defs><linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">${w.map((x, i) => `<stop offset="${i / 2}" stop-color="${x}"/>`).join('')}</linearGradient></defs><g fill="url(#wood)" stroke="${c.line}" stroke-width="14" stroke-linejoin="round"><path d="${tri(1)}"/><path d="${tri(-1)}"/></g><path d="${tri(1)}" fill="${w[1]}"/><path d="${tri(-1)}" fill="${w[1]}"/>`;
  PLACES[n].forEach((q, seat) => { s += `<path d="${wedge((q - k + 6) % 6)}" fill="${COLOR[seat][1]}" opacity=".32"/>`; }); if (goal != null) s += `<path d="${wedge((goalOf(n, goal) - k + 6) % 6)}" fill="none" stroke="${COLOR[goal][1]}" stroke-width="12" stroke-linejoin="round" stroke-dasharray="26 18"/>`;
  s += HOLES.map((_, i) => { const [x, y] = place(i, k); return `<circle cx="${x}" cy="${y}" r="27" fill="${c.line}" opacity=".55"/><circle cx="${x}" cy="${y + 3}" r="22" fill="#000" opacity=".22"/>`; }).join('');
  return s + (many || goal == null ? '' : `<text x="-640" y="-640" font-size="58" font-weight="700" style="fill:var(--ink)" font-family="system-ui,sans-serif">你的終點 →</text>`);
}
function draw(el, v, x) {
  const c = x.T.colors, k = homeOf(v.n, v.seat), key = [x.theme, v.n, k, !!x.many].join(); if (el._look !== key || !el.querySelector('.st')) { el._look = key; el.innerHTML = `<svg class="board st" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" role="application" aria-label="跳棋棋盤"><g>${ground(c, v.n, k, x.many || x.replay ? null : v.seat, x.many)}</g><g class="under"></g><g class="men"></g><g class="over"></g></svg>`; }
  const q = (s) => el.querySelector('.' + s), at = (i) => place(i, k), want = new Map(); v.bd.forEach((s, i) => { if (s >= 0) { const [a, b] = at(i); want.set(String(i), { x: a, y: b, id: s, art: marble(s) }); } }); const l = v.last;
  men(q('men'), want, x.ev === 'move' && l ? { from: String(l.path[0]), to: String(l.path.at(-1)), path: l.path.map(at) } : null);
  const line = (p, col, w, op) => `<path d="M${p.map((i) => at(i).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${op}"/>`, ring = (i, col, r, w) => `<circle cx="${at(i)[0]}" cy="${at(i)[1]}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"/>`; let u = '', o = '';
  if (l) u += line(l.path, c.lastLine || c.last, 20, 0.6) + ring(l.path[0], c.lastLine || c.last, 34, 9); if (x.u.sel != null && v.bd[x.u.sel] === x.seat) { o += ring(x.u.sel, c.pick, 49, 11); for (const t of reach(v.bd, v.n, x.u.sel).keys()) o += v.bd[t] >= 0 ? ring(t, c.target, 49, 11) : `<circle cx="${at(t)[0]}" cy="${at(t)[1]}" r="25" fill="${c.target}" stroke="#fff" stroke-width="6"/>`; }
  if (x.u.hint) { const [a, b] = read(x.u.hint), p = reach(v.bd, v.n, a).get(b); if (p) o += line(p, c.hint, 18, 0.9) + ring(a, c.hint, 49, 12) + `<circle cx="${at(b)[0]}" cy="${at(b)[1]}" r="26" fill="${c.hint}" stroke="#fff" stroke-width="6"/>`; } q('under').innerHTML = u; q('over').innerHTML = o;
}
// A finger is wider than a hole, so a tap goes to the nearest hole that means something: a place to go, or a marble that can move.
function tap(x, e, el) {
  const p = spot(el.querySelector('svg'), e), v = x.view; if (!p || !x.can) return; const k = homeOf(v.n, v.seat), go = x.u.sel != null ? reach(v.bd, v.n, x.u.sel) : new Map(), near = HOLES.map((_, i) => { const [a, b] = place(i, k); return [i, Math.hypot(a - p[0], b - p[1])]; }).filter((h) => h[1] < 95).sort((a, b) => a[1] - b[1]); if (!near.length) return;
  const own = (i) => v.bd[i] === x.seat, hit = near[0][1] < 48 && (own(near[0][0]) || go.has(near[0][0])) ? near[0][0] : (near.find(([i]) => go.has(i) || own(i)) || near[0])[0]; if (go.has(hit)) return x.send(`${x.u.sel}-${hit}`);
  if (own(hit)) { x.u.hint = null; x.u.sel = x.u.sel === hit ? null : hit; x.paint(); if (x.u.sel != null && !reach(v.bd, v.n, hit).size) x.toast('這顆棋現在走不動'); } else if (v.bd[near[0][0]] >= 0) x.toast('這是別人的棋'); else if (x.u.sel != null) x.toast('這顆棋到不了那裡'); else x.toast('先點一顆自己的棋');
}
const hops = (l) => (l.traded ? '跟擋路的棋交換位置' : l.path.length === 2 && !far(l.path) ? '走一步' : `連跳 ${l.path.length - 1} 下`.replace('連跳 1 下', '跳一下')), far = ([a, b]) => { const p = HOLES[a], q = HOLES[b]; return Math.max(...p.map((x, i) => Math.abs(x - q[i]))) > 1; };
const placeNo = (v, i) => (v.end ? v.end.rank.indexOf(i) + 1 : v.done.indexOf(i) + 1);
export const def = {
  kind: 'star', name: '跳棋', hint: true, undo: true, modes: { ai: '對電腦', two: '<span class="nb">大家</span><span class="nb">同一台</span>', watch: '<span class="nb">看電腦</span><span class="nb">對電腦</span>', net: '連線對打' }, defaults: { n: '2', till: 'first' },
  fields: [{ name: 'n', title: '幾個人', options: { 2: '2 人', 3: '3 人', 4: '4 人', 6: '6 人' }, tip: (s) => (s.mode === 'ai' ? '其他位子由電腦來玩。' : s.mode === 'net' ? '人不夠時，可以把空位給電腦。' : '') }, { name: 'till', title: '玩到什麼時候', options: { first: '有人先到就結束', last: '排完名次' }, when: (s) => +s.n > 2 }],
  level: (s) => (s.mode === 'ai' ? '對手' : s.mode === 'watch' ? '電腦的程度' : ''), opts: (s) => ({ n: +s.n, till: s.till }), stage: () => W / H, draw, tap, think: (v, level) => ask('star', v, level, level === 'max' ? 800 : 250), pace: 550, replayPace: 900,
  info: (v, i) => (placeNo(v, i) ? `第 ${placeNo(v, i)} 名` : `到了 ${v.home[i]} 顆`), chip: (v, i) => `<svg class="chip st-chip" viewBox="-50 -50 100 100" aria-label="${NAME[i]}">${marble(i)}</svg>`, seatName: (i) => NAME[i],
  say: (v, p) => (v.last ? `${p[v.last.seat].name}：${hops(v.last)}` : ''), noise: (v) => ({ kind: 'go', took: v.last?.path.length > 2 }),
  tell: (v, x) => { const s = v.due[0], who = x.many ? `輪到${x.esc(x.players[s].name)}` : x.can ? (x.u.sel != null ? '點亮起來的洞' : '輪到你') : `等${x.esc(x.players[s].name)}`; return `<span>${v.last ? x.esc(`${x.players[v.last.seat].name}：${hops(v.last)}。`) : ''}${v.moves || !x.can ? who : '點一顆自己的棋，再點亮起來的洞'}</span>`; },
  verdict: (e, p) => `${p[e.winner].name}第一名：${e.why}`, brief: (g) => (g.result ? `${g.names[g.result.winner]}第一名` : '沒玩完'), score: (v, x) => (v.n > 2 ? v.end.rank.map((s, i) => `<span>第 ${i + 1} 名<b class="st-name">${x.esc(x.players[s].name)}</b></span>`).join('') : ''),
  giveTip: (x) => (x.view.n > 2 ? '這盤到這裡結束，你算最後一名。' : '這盤會記成對方贏。'),
  rules: '<p>每個人有十顆棋，從自己的角落走到<b>正對面的角落</b>，十顆先全部到的人贏。</p><ul><li><b>走一步：</b>往旁邊相連的空洞走一格。</li><li><b>跳：</b>隔壁有棋（誰的都可以）、棋的後面是空洞，就能跳過去。還能跳就可以一直接著跳，跳過的棋不會被吃掉。</li><li><b>停的地方：</b>可以經過別人的角落，但不能停在裡面。</li><li><b>到了就不出來：</b>進了終點角落的棋，只能在裡面移動。</li><li><b>有人擋在終點：</b>終點的洞都滿了、裡面有別人的棋時，可以走到那顆棋的位置，跟它交換。</li></ul><p>點一顆自己的棋，能去的洞會亮起來，再點那個洞就好。</p>',
};
