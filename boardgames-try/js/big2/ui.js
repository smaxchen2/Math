// The table of 大老二: what lies there now, and one's own cards below. Tap cards to pick them out, then 出牌.
import { show, art, felt } from '../cards/face.js';
import { name, read, write } from '../cards/deck.js';
import { sign, MATCH } from '../cards/match.js';
import { ask } from '../table/think.js';
import { act } from '../table/ui.js';
import { sort, sortOf, beats, label, high, NAME } from './rules.js';
import { plays } from './mind.js';
const picked = (v, x) => (x.u.sel || []).filter((c) => v.hand.includes(c));
const rows = (l) => (l.length > 7 ? [l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.ceil(l.length / 2))] : [l]);
function draw(el, v, x) {
  if (v.end) { el.innerHTML = `<div class="b2 b2-over">${v.hands.map((h, i) => `<div class="b2-left${i === v.end.winner ? ' won' : ''}"><b>${x.esc(x.players[i].name)}</b><span class="b2-got">${sign(v.end.got[i])} 分</span><div class="b2-mini" style="--k:${Math.max(7, h.length)}">${h.length ? h.map((c) => show(c)).join('') : '<em>出完了</em>'}</div></div>`).join('')}</div>`; return; }
  const sel = picked(v, x), t = v.top;
  el.innerHTML = `<div class="b2"><div class="b2-table" style="${felt(x.theme)}">${t ? `<p>${x.esc(x.players[t.seat].name)}出的：<b>${label(t.cards)}</b></p><div class="b2-top" style="--k:${t.cards.length}">${sort(t.cards).map((c) => show(c)).join('')}</div>` : `<p class="b2-free">${v.moves ? '桌上清空了，' : ''}${x.esc(x.players[v.due[0]].name)}先出${v.must ? '，要有梅花 3' : ''}</p>`}</div>
  <div class="b2-hand">${rows(v.hand).map((r) => `<div class="b2-row" style="--k:${Math.max(2, r.length)}">${r.map((c) => `<button class="pc" ${x.replay ? 'disabled' : ''} data-do="tb" data-go="pick" data-v="${c}" aria-pressed="${sel.includes(c)}" aria-label="${name(c)}">${art(c)}</button>`).join('')}</div>`).join('')}</div></div>`;
}
// Why the picked cards cannot go out, or nothing.
const wrong = (v, l) => { const k = sortOf(l); if (!k) return l.length < 2 ? '' : l.length === 2 ? '這兩張不是一對' : l.length === 5 ? '這五張不是順子、葫蘆、鐵支或同花順' : `${l.length} 張不能一起出，再選 ${l.length < 5 ? 5 - l.length + ' 張，或' : ''}少選幾張`; if (v.must && !l.some((c) => high(c) === 0)) return '第一手要有梅花 3'; return beats(k, v.top?.k) ? '' : k.t === v.top.k.t ? `${label(l)}不夠大` : `桌上是${NAME[v.top.k.t]}，要出一樣的牌型`; };
const news = (v, p) => { const l = v.last; return l ? `${p[l.seat].name}：${l.cards ? label(l.cards) : '過'}` : ''; };
export const def = {
  ...MATCH, kind: 'big2', name: '大老二', hint: true, endWait: 1500, pace: 1000, replayPace: 1300, defaults: { of: '4', back: '0' },
  fields: [...MATCH.fields, { name: 'back', title: '按了「過」以後', options: { 0: '這一輪不能再出', 1: '輪到還能出' }, cls: 'duo', tip: '照台灣常見的打法：沒有同花，三條不能單獨出，鐵支和同花順可以壓任何牌。' }],
  opts: (s) => ({ of: +s.of, back: +s.back }),
  draw, think: (v, level) => ask('big2', v, level, level === 'max' ? 700 : 100), info: (v, i) => (v.end ? `${sign(v.end.got[i])} 分` : `${v.left[i]} 張${v.did[i] === '-' ? '・過' : ''}`), out: (v, i) => !v.end && v.did[i] === '-',
  say: news, noise: (v) => ({ kind: 'go', took: false, quiet: !v.last?.cards }),
  tell: (v, x) => { const l = picked(v, x), n = v.of > 1 ? `第 ${v.no} 局，共 ${v.of} 局。` : '', gone = v.last ? x.esc(news(v, x.players)) + '。' : n; if (!x.can) return `<span>${gone}等${x.esc(x.players[v.due[0]].name)}</span>`; const bad = l.length ? wrong(v, l) : ''; return `<span>${l.length ? bad || `要出${label(l)}嗎？按「出牌」` : `${gone}${!v.top ? '輪到你先出' : plays(v).length ? '輪到你，點要出的牌' : '你沒有牌比得過，按「過」'}`}</span>`; },
  acts: (v, x) => { const l = picked(v, x); return act('pass', 'next', '過', x.can && v.top ? '' : 'disabled') + act('play', 'play', '出牌', x.can && l.length && !wrong(v, l) && sortOf(l) ? '' : 'disabled', 'go'); },
  on: {
    pick: (x, d) => { const c = +d.v, s = picked(x.view, x); x.u.sel = s.includes(c) ? s.filter((k) => k !== c) : [...s, c]; x.paint(); }, pass: (x) => { x.u.sel = []; x.send('-'); }, play: (x) => { const l = picked(x.view, x); x.u.sel = []; x.send(write(sort(l))); },
  },
  hinted: (x, m) => { x.u.hint = null; if (m === '-') { x.u.sel = []; x.toast('建議先過，把牌留著'); } else x.u.sel = read(m); },
  verdict: (e, p) => `${p[e.winner].name}先把牌出完${MATCH.whole(e, p)}`, brief: (g) => `第 ${g.opts.hand} 局・` + (g.result ? `${g.names[g.result.winner]}先出完` : '沒打完'),
  rules: '<p>四個人，每人 13 張。先把手上的牌出完就贏。</p><ul><li><b>大小：</b>2 最大，再來 A、K、Q、J、10 一直到 3。一樣的數字比花色：♠ 最大，再來 ♥、♦、♣。</li><li><b>能出的牌：</b>單張、對子、順子（五張連號）、葫蘆（三張一樣加一對）、鐵支（四張一樣加一張）、同花順（同花色的順子）。沒有同花，三條不能單獨出。</li><li><b>輪流出：</b>有梅花 3 的人先出，第一手要有梅花 3。下一個人要出一樣的牌型，而且要更大。不出就按「過」。其他人都過了，最後出牌的人可以重新出。</li><li><b>鐵支和同花順</b>可以壓任何牌，同花順又比鐵支大。</li><li><b>順子：</b>2 3 4 5 6 最大，再來 A 2 3 4 5，再來 10 J Q K A，最小是 3 4 5 6 7。</li><li><b>算分：</b>沒出完的人，每剩一張扣 1 分。剩 8、9 張算兩倍，10 到 12 張算三倍，13 張都在算四倍。手上每留一張 2，再加倍。扣的分都給贏的人。</li><li>下一局由上一局贏的人先出。</li></ul>',
};
