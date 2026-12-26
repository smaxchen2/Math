// The board of 三國棋: three half boards that meet at a river with three arms, one's own half at the bottom.
import { men, spot } from '../table/men.js';
import { ask } from '../table/think.js';
import { act } from '../table/ui.js';
import { NEAR, at, half, owner, reach, safe, read, label, generalOf } from './rules.js';
import { W, H, spotOf } from './place.js';
import { man, STATE, TINT } from './man.js';
const R = 26, P = (p, s) => spotOf(p, s).join(' ');
function ground(c, seat) {
  const wood = c.goWood || c.wood, path = (l) => 'M' + l.map((p) => P(p, seat)).join('L'), edge = [], land = []; for (let s = 0; s < 3; s++) {
    const rim = [0, 1, 2, 3].map((r) => at(s, r, 0)).reverse(), out = [at(s, 4, 0), ...rim, ...[1, 2, 3, 4, 5, 6, 7, 8].map((f) => at(s, 0, f)), ...[1, 2, 3, 4].map((r) => at(s, r, 8))]; edge.push(...out); land.push([s, [...out, ...[7, 6, 5, 4, 3, 2, 1].map((f) => at(s, 4, f))]]);
  }
  let lines = '', cross = ''; for (let p = 0; p < 135; p++) for (const q of NEAR[p]) if (q > p) (half(p) === half(q) ? (lines += `M${P(p, seat)}L${P(q, seat)}`) : (cross += `M${P(p, seat)}L${P(q, seat)}`)); for (let s = 0; s < 3; s++) lines += `M${P(at(s, 0, 3), seat)}L${P(at(s, 1, 4), seat)}L${P(at(s, 2, 5), seat)}M${P(at(s, 0, 5), seat)}L${P(at(s, 1, 4), seat)}L${P(at(s, 2, 3), seat)}`;
  const shape = path(edge) + 'Z';
  return `<defs><radialGradient id="disc" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${c.disc[0]}"/><stop offset=".7" stop-color="${c.disc[1]}"/><stop offset="1" stop-color="${c.disc[2]}"/></radialGradient><linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">${wood.map((x, i) => `<stop offset="${i / 2}" stop-color="${x}"/>`).join('')}</linearGradient></defs>`
    + `<path d="${shape}" fill="none" stroke="${c.line}" stroke-width="66" stroke-linejoin="round"/><path d="${shape}" fill="url(#wood)" stroke="url(#wood)" stroke-width="58" stroke-linejoin="round"/><path d="${shape}" fill="#8fc3d6" opacity=".75"/>`
    + land.map(([s, l]) => `<path d="${path(l)}Z" fill="url(#wood)"/><path d="${path(l)}Z" fill="${TINT[s]}" opacity=".16" stroke="${TINT[s]}" stroke-width="5" stroke-opacity="1"/>`).join('') + `<path d="${cross}" stroke="${c.line}" stroke-width="2.4" stroke-dasharray="7 7" fill="none" opacity=".75"/><path d="${lines}" stroke="${c.line}" stroke-width="2.8" fill="none"/>`;
}
function draw(el, v, x) {
  const c = x.T.colors, key = x.theme + v.seat; if (el._look !== key || !el.querySelector('.san')) { el._look = key; el.innerHTML = `<svg class="board san" viewBox="${-W / 2} ${-H / 2} ${W} ${H}" role="application" aria-label="三國棋棋盤"><g>${ground(c, v.seat)}</g><g class="under"></g><g class="men"></g><g class="over"></g></svg>`; }
  const q = (s) => el.querySelector('.' + s), xy = (p) => spotOf(p, v.seat), want = new Map(), l = v.last; v.bd.forEach((k, p) => { if (k) { const [a, b] = xy(p); want.set(String(p), { x: a, y: b, id: k, art: `<g transform="scale(${R / 45})">${man(k, c)}</g>` }); } });
  const same = l && !l.out.some((o) => o.seat === l.seat); men(q('men'), want, x.ev === 'move' && same ? { from: String(l.from), to: String(l.to) } : null);
  const ring = (p, col, r, w, more = '') => `<circle cx="${xy(p)[0]}" cy="${xy(p)[1]}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" ${more}/>`, dot = (p, col, r = 14) => `<circle cx="${xy(p)[0]}" cy="${xy(p)[1]}" r="${r}" fill="${col}" stroke="#fff" stroke-width="4"/>`; let u = '', o = '';
  if (l) u += ring(l.from, c.lastLine || c.last, 15, 6) + `<circle cx="${xy(l.to)[0]}" cy="${xy(l.to)[1]}" r="${R + 9}" fill="${c.last}" opacity=".85"/>`; for (const s of v.check) { const g = generalOf(v.bd, s); if (g >= 0) o += ring(g, '#e02a1d', R + 6, 6, 'stroke-dasharray="14 8"'); }
  if (x.u.sel != null && v.bd[x.u.sel] && owner(v.bd[x.u.sel]) === x.seat) { o += ring(x.u.sel, c.pick, R + 5, 7); for (const t of goes(v, x.u.sel)) o += v.bd[t] ? ring(t, c.target, R + 5, 8) : dot(t, c.target); }
  if (x.u.hint) { const [a, b] = read(x.u.hint), [e, f] = xy(a), [g, h] = xy(b), L = Math.hypot(g - e, h - f) || 1, i = (g - e) / L, j = (h - f) / L; o += ring(a, c.hint, R + 5, 7) + `<path d="M${e + i * 30} ${f + j * 30}L${g - i * 24} ${h - j * 24}" stroke="${c.hint}" stroke-width="10" stroke-linecap="round"/><path d="M${g} ${h}L${g - i * 30 - j * 17} ${h - j * 30 + i * 17}L${g - i * 30 + j * 17} ${h - j * 30 - i * 17}Z" fill="${c.hint}"/>`; } q('under').innerHTML = u; q('over').innerHTML = o;
}
const goes = (v, p) => reach(v.bd, p).filter((t) => safe(v.bd, p, t) && !v.ban.includes(`${p}-${t}`));
// The points lie close together, so a tap goes to the nearest point that means something: a place to go, or a piece of one's own.
function tap(x, e, el) {
  const p = spot(el.querySelector('svg'), e), v = x.view; if (!p || !x.can) return; const go = x.u.sel != null ? goes(v, x.u.sel) : [], own = (i) => v.bd[i] && owner(v.bd[i]) === x.seat, near = v.bd.map((_, i) => { const [a, b] = spotOf(i, v.seat); return [i, Math.hypot(a - p[0], b - p[1])]; }).filter((h) => h[1] < 66).sort((a, b) => a[1] - b[1]); if (!near.length) return;
  const first = near[0][0], hit = go.includes(first) || own(first) ? first : near.find(([i]) => go.includes(i))?.[0] ?? (v.bd[first] ? first : near.find(([i]) => own(i))?.[0] ?? first);
  if (go.includes(hit)) return x.send(`${x.u.sel}-${hit}`); if (own(hit)) { x.u.hint = null; x.u.sel = x.u.sel === hit ? null : hit; x.paint(); if (x.u.sel != null && !goes(v, hit).length) x.toast(`這顆${label(v.bd[hit])}現在走不動`); return; }
  if (x.u.sel != null) { const c = v.bd[x.u.sel]; x.toast(v.ban.includes(`${x.u.sel}-${hit}`) ? '不能一直將軍，請換一步' : reach(v.bd, x.u.sel).includes(hit) ? '這樣走，自己的將帥會被吃掉' : `${label(c)}不能走到那裡`); } else x.toast(v.bd[hit] ? '這是別人的棋' : '先點一顆自己的棋');
}
const who = (v, p, s) => p[s].name, moved = (l) => `${label(l.c)}${l.took ? `吃${label(l.took)}` : '走一步'}`;
// `me`: the one player whose screen this is, or nothing when several share it.
const news = (v, p, me) => { const l = v.last, nat = (s) => (s === me ? '你' : `${STATE[s]}國`); if (!l) return ''; return [`${who(v, p, l.seat)}：${moved(l)}`, ...l.out.map((o) => `${nat(o.seat)}出局，棋子歸${nat(o.by)}`), ...(v.end ? [] : v.check.map((s) => `${nat(s)}被將軍`))].join('。'); };
export const def = {
  kind: 'san', name: '三國棋', hint: true, undo: true, modes: { ai: '對電腦', two: '<span class="nb">三人</span><span class="nb">同一台</span>', watch: '<span class="nb">看電腦</span><span class="nb">對電腦</span>', net: '連線對打' }, defaults: { side: '0' },
  fields: [{ name: 'side', title: '你當哪一國', options: { 0: '蜀・先走', 1: '魏', 2: '吳', r: '隨機' }, cls: 'duo', tip: (s) => (s.mode === 'net' ? '人不夠時，可以把空位給電腦。' : '另外兩國由電腦來下。'), when: (s) => s.mode === 'ai' || s.mode === 'net' }], level: (s) => (s.mode === 'ai' ? '對手' : s.mode === 'watch' ? '電腦的程度' : ''), opts: () => ({}),
  stage: () => W / H, draw, tap, think: (v, level) => ask('san', v, level, level === 'max' ? 1500 : level === 'hard' ? 700 : 300), pace: 600, replayPace: 1000, order: (v, rest) => rest.slice().reverse(), out: (v, i) => !v.alive[i],
  info: (v, i) => (!v.alive[i] ? '出局了' : v.check.includes(i) ? '被將軍' : `${v.bd.filter((c) => c && owner(c) === i).length} 顆棋`), chip: (v, i) => `<svg class="chip san-chip" viewBox="-50 -50 100 100" aria-label="${STATE[i]}國">${man(1 + 21 * i + 7 * i, null, STATE[i])}</svg>`, seatName: (i) => STATE[i] + '國',
  say: (v, p) => news(v, p), noise: (v) => ({ kind: 'xiangqi', took: !!v.last?.took }),
  tell: (v, x) => { const s = v.due[0], turn = x.many ? `輪到${STATE[s]}國` : x.can ? (x.u.sel != null ? '點亮起來的地方' : '輪到你') : `等${x.esc(x.players[s].name)}`, gone = !x.many && !x.room && x.players[v.seat].type === 'human' && !v.alive[v.seat]; return `<span>${v.last ? x.esc(news(v, x.players, x.many ? null : v.seat)) + '。' : ''}${v.moves || !x.can ? (gone ? '你出局了，可以看他們下完。' : turn) : '點一顆自己的棋，再點亮起來的地方'}</span>${v.calm > 69 ? `<span>再 ${90 - v.calm} 步沒有吃棋就結束</span>` : ''}`; },
  noGive: (v) => !v.alive[v.seat], acts: (v, x) => (v.alive[v.seat] || x.room ? '' : act('reallygive', 'flag', '先結束')), giveTip: (x) => (x.room ? '電腦會接著幫你下。' : '這盤到這裡結束，剩下的人裡兵力多的贏。'),
  verdict: (e, p) => (e.winner == null ? `和棋：${e.why}` : `${p[e.winner].name}統一三國：${e.why}`), brief: (g) => (g.result ? (g.result.winner == null ? '和棋' : `${g.names[g.result.winner]}贏`) : '沒玩完'), score: (v, x) => v.end.rank.map((s, i) => `<span>第 ${i + 1} 名<b class="st-name">${x.esc(x.players[s].name)}・${STATE[s]}</b></span>`).join(''),
  rules: '<p>三個人下的象棋。蜀、魏、吳各有一隊象棋，中間隔著三條河。蜀先走，再來是魏、吳。</p><ul><li><b>走法跟象棋一樣：</b>馬走日、象走田、車走直線，炮要隔一顆棋才能吃。象和士不能離開自己的國家。</li><li><b>過河：</b>左半邊的直線通到左邊那一國，右半邊的通到右邊那一國。中間那條線兩國都能去。</li><li><b>兵：</b>在自己的國家只能往前走，過了河可以往前或往旁邊走。</li><li><b>將和帥</b>不能在同一條直線上面對面，中間要有棋擋著。</li><li><b>出局：</b>將帥被吃掉，或輪到他卻沒有棋可以走，就出局。他剩下的棋都歸打敗他的人，下一次就能用。</li><li><b>贏：</b>最後剩下的那一國贏。</li><li><b>和棋：</b>同樣的盤面出現三次，或連續 90 步沒有人吃棋。這時如果已經有一國出局，算滅掉它的人贏。不能一直將軍。</li></ul><p>圓的紅棋是蜀，方的藍棋是魏，六角的綠棋是吳。棋子換了主人，形狀和顏色也會跟著換。</p>',
};
