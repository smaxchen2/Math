// The table of 24 點: four number cards. Tap a card, a sign, another card, and the two become one. Four cards take three sums, so three
// lines with empty boxes stand above the cards: they fill up while one taps, and the box that comes next is lit.
import { calc, show, pretty, steps, LEVELS, count } from './rules.js';
import { best } from './mind.js';
const num = (v) => show(v).replace('-', '−');
const SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const fresh = (v) => ({ round: v.round, cards: v.nums.map((n, i) => ({ v: [n, 1], e: String(n), i })), sums: [], sel: null, op: null, back: [] });
const box = (v, cls = '') => (v == null ? `<span class="box ${cls}" aria-label="空格"></span>` : `<span class="box in ${cls} ${show(v).length > 3 ? 'small' : ''}">${num(v)}</span>`);
// sums: the lines that are done. now: the line one is working on, as {a, op}, or null.
function lines(sums, now) {
  return `<div class="m24-sums">${[0, 1, 2].map((i) => { const s = sums[i], me = !s && now && i === sums.length, a = s ? s[0] : me ? now.a : null, op = s ? s[1] : me ? now.op : null, next = me ? (a == null ? 0 : op ? 2 : 1) : -1, bad = i === 2 && s && show(s[3]) !== '24', good = i === 2 && s && !bad;
    return `<div class="m24-sum${me ? ' now' : s ? '' : ' later'}">${box(a, next === 0 ? 'next' : '')}<span class="sign${op ? '' : ' none'}${next === 1 ? ' next' : ''}">${op ? SIGN[op] : ''}</span>${box(s ? s[2] : null, next === 2 ? 'next' : '')}<span class="is">=</span>${box(s ? s[3] : null, bad ? 'bad' : good ? 'good' : '')}</div>`; }).join('')}</div>`;
}
function draw(el, v, x) {
  let h = x.u.h; if (!h || h.round !== v.round) h = x.u.h = fresh(v); const over = !v.open, still = over || x.replay, cards = still ? fresh(v).cards : h.cards, way = over ? v.expr || v.answers?.[0] || '' : '';
  el.innerHTML = `<div class="m24${over ? ' over' : ''}">${lines(over ? steps(way) : still ? [] : h.sums, over || h.sums.length > 2 ? null : { a: still ? null : h.cards[h.sel]?.v ?? null, op: still ? null : h.op })}<div class="m24-cards">${cards.map((c, i) => (c ? `<button ${on('pick', `data-v="${i}" aria-pressed="${h.sel === i && !still}"`)} class="${show(c.v).length > 3 ? 'small' : ''}" ${still || !x.can ? 'disabled' : ''}>${num(c.v)}</button>` : '<span></span>')).join('')}</div>
  ${over ? `<div class="m24-end"><b>${v.by == null ? '可以這樣算' : `${x.esc(x.players[v.by].name)}算出來了`}</b><p>${pretty(way)} = 24</p>${(v.answers || []).filter((e) => e !== way).slice(0, 2).map((e) => `<p class="soft">也可以：${pretty(e)} = 24</p>`).join('')}</div>` : `<div class="m24-ops">${Object.entries(SIGN).map(([o, s]) => `<button ${on('op', `data-v="${o}" aria-pressed="${h.op === o}" aria-label="${{ '+': '加', '-': '減', '*': '乘', '/': '除' }[o]}"`)} ${x.can ? '' : 'disabled'}>${s}</button>`).join('')}</div>`}</div>`;
}
const on = (go, x = '') => `data-do="tb" data-go="${go}" ${x}`;
function join(x, j) {
  const h = x.u.h, a = h.cards[h.sel], b = h.cards[j], r = calc(a.v, h.op, b.v); if (!r) return x.toast('不能除以 0'); h.back.push(h.cards.slice()); h.sums.push([a.v, h.op, b.v, r]); const e = (c) => (/^\d+$/.test(c.e) ? c.e : `(${c.e})`); h.cards = h.cards.slice(); h.cards[j] = { v: r, e: e(a) + h.op + e(b) }; h.cards[h.sel] = null; h.op = null; h.sel = j; h.own = false;
  const rest = h.cards.filter(Boolean); if (rest.length === 1) { h.sel = null; if (r[0] === 24 && r[1] === 1) return x.send(rest[0].e); } x.paint();
}
// One step back: first the sign, then the card one chose oneself, then a whole line.
const begun = (h) => !!h && (h.back.length > 0 || h.op != null || h.sel != null);
function undo(x) { const h = x.u.h; if (h.op) h.op = null; else if (h.sel != null && h.own) h.sel = null; else { h.cards = h.back.pop(); h.sums.pop(); h.sel = null; } x.paint(); }
export const def = {
  kind: 'make24', name: '24 點', records: '我的紀錄', keepSel: true, quiet: true, noReplay: true, keepSides: true, giveUp: '結束', giveAsk: '要結束嗎？', giveTip: (x) => (x.view.n > 1 ? '這一場會算對方贏。' : `這次答對 ${x.view.score[0]} 題。`), closeLabel: '關閉',
  modes: { solo: '自己練', ai: '<span class="nb">跟人物</span><span class="nb">比快</span>', net: '連線比快' }, defaults: { lv: 'easy', goal: '5', n: '2' },
  fields: [{ name: 'lv', title: '題目', options: () => LEVELS, cls: 'duo', tip: (s) => ({ easy: '1 到 9，用加、減、乘就算得出來。', normal: '1 到 10，有兩種以上的算法。', hard: '1 到 13，要多想一下。', max: '只有一種算法，或要用到分數。' }[s.lv] + `共 ${count(s.lv)} 題。`) }, { name: 'goal', title: '先拿幾分贏', options: { 3: '3 分', 5: '5 分', 10: '10 分' }, cls: '', when: (s) => s.mode !== 'solo' }, { name: 'n', title: '幾個人', options: { 2: '2 人', 3: '3 人', 4: '4 人' }, cls: '', when: (s) => s.mode === 'net' }],
  level: (s) => (s.mode === 'ai' ? '跟誰比' : ''), opts: (s) => ({ level: s.lv, goal: +s.goal, n: s.mode === 'net' ? +s.n : 2 }), alone: (o) => ({ ...o, n: 1 }),
  draw, think: async (v, level) => best(v, level), info: (v, i) => (v.n > 1 ? `${v.score[i]} 分` : `答對 ${v.score[i]} 題`) + (v.skip.includes(i) && v.open ? '・想不出來' : ''),
  tell: (v, x) => { if (!v.open) return `<span>第 ${v.round} 題結束。</span>`; const h = x.u.h, wrong = h?.sums[2]?.[3]; return `<span>${v.skip.includes(v.seat) ? '等別人。' : !x.can ? '' : wrong ? `算出來是 ${num(wrong)}，不是 24。按「退一步」或「重算」` : `第 ${v.round} 題：把四張牌算成 24`}</span>`; },
  acts: (v, x) => { const h = x.u.h, bt = (go, icon, text, dis, cls = '') => `<button class="${cls}" ${on(go)} ${dis ? 'disabled' : ''}>${x.ic(icon)}${text}</button>`; return v.open ? bt('back1', 'undo', '退一步', !begun(h)) + bt('clear', 'first', '重算', !begun(h)) + bt('skip', 'hint', v.n > 1 ? '想不出來' : '看答案', !x.can) : bt('next', 'next', '下一題', x.over, 'go'); },
  noGive: (v) => !v.open && v.n > 1, noise: (v) => ({ kind: v.open ? 'go' : 'end' }), say: (v, p) => (v.open ? `第 ${v.round} 題：${v.nums.join('、')}` : v.by == null ? '這題沒人算出來' : `${p[v.by].name}：${pretty(v.expr)}`),
  on: {
    pick: (x, d) => { const h = x.u.h, j = +d.v; if (h.sel != null && h.op && h.sel !== j) return join(x, j); h.sel = h.sel === j ? null : j; h.own = true; h.op = null; x.paint(); }, op: (x, d) => { const h = x.u.h; if (h.sel == null) return x.toast('先點一張牌'); h.op = h.op === d.v ? null : d.v; x.paint(); },
    back1: undo, clear: (x) => { x.u.h = fresh(x.view); x.paint(); }, skip: (x) => x.send('skip'), next: (x) => x.send('next'),
  },
  verdict: (e, p) => (e.winner == null ? '練完了' : `${p[e.winner].name}贏了：${e.why}`), brief: (g) => (g.names.length > 1 ? (g.result ? `${g.names[g.result.winner] ?? ''}贏` : '沒玩完') : `答對 ${g.moves.filter(([, m]) => m !== 'skip' && m !== 'next').length} 題`), score: (v, x) => v.score.map((s, i) => `<span>${x.esc(x.players[i].name)}<b>${s}</b></span>`).join(''),
  rules: '<p>用四張牌上的數字，加、減、乘、除算出 <b>24</b>。每張都要用到，而且只能用一次。</p><ul><li><b>怎麼按：</b>點一張牌，點 + − × ÷，再點另一張，兩張就合成一張。上面三行空格會跟著填，合到最後是 24 就答對了。</li><li><b>順序有差：</b>先點的在前面。點 8、−、3 就是 8 − 3。</li><li><b>比快：</b>先算出來的拿 1 分，先拿到講好的分數就贏。大家都按「想不出來」，就公布答案換下一題。</li><li>每一題都有答案。</li></ul>',
};
