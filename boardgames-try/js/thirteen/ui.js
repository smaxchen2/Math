// The table of 十三支: the thirteen cards always lie in the three rows. Tap one card and then another, and they change places.
import { show, art, felt } from '../cards/face.js';
import { name, face, FACE, write } from '../cards/deck.js';
import { sign, MATCH } from '../cards/match.js';
import { act } from '../table/ui.js';
import { strength, kindOf, split, fault, worth, special, tidy, lay, sort, KIND, ROW, SPECIAL } from './rules.js';
import { best, ideas } from './mind.js';
const said = (l) => { const k = kindOf(strength(l)), t = tidy(l); return k === 0 ? `${KIND[0]} ${FACE[face(t[0])]}` : k === 1 || k === 3 || k === 6 || k === 7 ? `${KIND[k]} ${FACE[face(t[0])]}` : KIND[k]; };
const from = (v) => split(sort(v.hand).reverse());
const mine = (x) => (x.u.rows ??= from(x.view));
const pcs = (l, sel, off) => l.map((c) => (off ? show(c) : `<button class="pc" data-do="tb" data-go="pick" data-v="${c}" aria-pressed="${sel === c}" aria-label="${name(c)}">${art(c)}</button>`)).join('');
function draw(el, v, x) {
  if (v.end || (x.replay && v.laid?.some(Boolean))) { el.innerHTML = result(v, x); return; }
  const done = v.ready[v.seat], rows = done ? v.mine.rows : mine(x), bad = done || x.replay ? '' : fault(rows), sp = done ? v.mine.sp : null;
  el.innerHTML = `<div class="t13" style="${felt(x.theme)}">${sp ? `<p class="t13-sp">報到：${SPECIAL[sp][0]}</p>` : ''}${rows.map((l, i) => `<div class="t13-row${bad && ((i === 1 && bad.startsWith('中')) || (i === 0 && bad.startsWith('頭'))) ? ' bad' : ''}"><p><b>${ROW[i]}</b>${said(l)}${worth(i, strength(l)) > 1 ? `<i>贏了算 ${worth(i, strength(l))} 分</i>` : ''}</p><div style="--k:5">${pcs(l, x.u.sel, done || x.replay)}</div></div>`).join('')}</div>`;
}
function result(v, x) {
  const e = v.end; return `<div class="t13-all">${v.laid.map((l, s) => `<div class="t13-one${e?.winner === s ? ' won' : ''}"><p><b>${x.esc(x.players[s].name)}</b>${e ? `<span>${sign(e.got[s])} 分</span>` : ''}</p>${!l ? '<em>還沒排好</em>' : l.rows.map((r, i) => `<div style="--k:5">${tidy(r).map((c) => show(c)).join('')}${e && !l.sp ? `<i class="${e.rows[s][i] > 0 ? 'up' : e.rows[s][i] < 0 ? 'down' : ''}">${sign(e.rows[s][i])}</i>` : ''}</div>`).join('')}${l?.sp ? `<em>報到：${SPECIAL[l.sp][0]}</em>` : ''}</div>`).join('')}</div>`;
}
// Who shot whom, in words.
const shots = (e, p) => p.map((q, s) => { const l = e.shots.filter((x) => x[0] === s).map((x) => p[x[1]].name); return l.length ? (e.all === s ? `${q.name}全壘打` : `${q.name}打槍${l.join('和')}`) : ''; }).filter(Boolean).join('，');
export const def = {
  ...MATCH, kind: 'thirteen', name: '十三支', quiet: true, endWait: 3200, pace: 700, replayPace: 1300, defaults: { of: '4' },
  fields: [{ ...MATCH.fields[0], tip: '四個人玩，只算分數。照台灣常見的打法：每墩 1 分，三墩全贏算打槍，分數加倍。' }], opts: (s) => ({ of: +s.of }),
  draw, think: async (v, level) => best(v, level), info: (v, i) => (v.end ? `${sign(v.end.got[i])} 分` : v.ready[i] ? '排好了' : '在排'),
  say: (v, p) => (v.end ? shots(v.end, p) || '大家都排好了' : `${v.ready.filter(Boolean).length} 個人排好了`), noise: () => ({ kind: 'go' }),
  tell: (v, x) => { const n = v.of > 1 ? `第 ${v.no} 局，共 ${v.of} 局。` : ''; if (!x.can) return `<span>${n}等別人排好</span>`; const bad = fault(mine(x)), sp = special(v.hand); return `<span>${bad || (x.u.sel != null ? '再點一張，兩張就對調' : sp ? `${SPECIAL[sp][0]}！按「報到」直接拿 ${SPECIAL[sp][1]} 分` : `${n}點兩張牌對調，排好按「排好了」`)}</span>`; },
  acts: (v, x) => { const sp = x.can && special(v.hand), off = x.can ? '' : 'disabled'; return act('auto13', 'hint', '自動排', off) + (sp ? act('sp', 'play', '報到', '', 'go') : act('order', 'first', x.u.by === 'suit' ? '照大小' : '照花色', off)) + act('done', 'play', '排好了', x.can && !fault(mine(x)) ? '' : 'disabled', sp ? '' : 'go'); },
  on: {
    pick: (x, d) => { const c = +d.v, a = x.u.sel; if (!x.can) return; if (a == null || a === c) x.u.sel = a === c ? null : c; else { x.u.rows = mine(x).map((r) => r.map((k) => (k === a ? c : k === c ? a : k))); x.u.sel = null; } x.paint(); },
    // The good ways one after another, the best one first.
    auto13: (x) => { x.u.ideas ??= ideas(x.view.hand); x.u.at = ((x.u.at ?? -1) + 1) % x.u.ideas.length; x.u.rows = x.u.ideas[x.u.at].map((r) => r.slice()); x.u.sel = null; x.paint(); if (x.u.at === 1) x.toast('再按一次，換另一種排法'); },
    order: (x) => { x.u.by = x.u.by === 'suit' ? 'size' : 'suit'; const l = x.view.hand.slice(); x.u.rows = x.u.by === 'suit' ? split(l.sort((a, b) => (a & 3) - (b & 3) || sort([a, b]).indexOf(a) - 0.5)) : from(x.view); x.u.sel = null; x.paint(); },
    done: (x) => x.send(lay(mine(x).map(tidy))), sp: (x) => x.send('!' + write(x.view.hand)),
  },
  drawTitle: '沒有分出高下', verdict: (e, p) => { const s = shots(e, p); return (e.winner == null ? '這一局有人同分' : `${p[e.winner].name}這一局分數最高`) + (s ? `，${s}` : '') + MATCH.whole(e, p); }, brief: (g) => `第 ${g.opts.hand} 局・` + (g.result ? (g.result.winner == null ? '同分' : `${g.names[g.result.winner]}最高`) : '沒打完'),
  rules: '<p>四個人，每人 13 張，排成三墩：前面 3 張、中間 5 張、後面 5 張。後面要比中間大，中間要比前面大。大家排好，再一墩一墩比。</p><ul><li><b>牌型由大到小：</b>同花順、鐵支、葫蘆、同花、順子、三條、兩對、一對、烏龍（什麼都沒有）。一樣的牌型比數字，A 最大，2 最小，不比花色。順子 10 J Q K A 最大，再來是 A 2 3 4 5。</li><li><b>頭墩</b>只有 3 張，只看三條、一對和烏龍。</li><li><b>算分：</b>跟另外三個人各比一次，贏一墩得 1 分，輸一墩扣 1 分，一樣大不算。</li><li><b>加分：</b>頭墩三條算 3 分。中墩葫蘆算 2 分、鐵支 8 分、同花順 10 分。尾墩鐵支算 4 分、同花順 5 分。</li><li><b>打槍：</b>三墩都贏同一個人，分數加倍。<b>全壘打：</b>一次打槍三個人，再加倍。</li><li><b>報到：</b>拿到特別的牌可以不用比，直接跟每個人拿分。六對半、三順子、三同花 4 分，一條龍 13 分，清一色一條龍 26 分。</li></ul>',
};
