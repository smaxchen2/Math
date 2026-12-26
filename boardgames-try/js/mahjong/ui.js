// Mahjong screens. app.js opens this file the first time someone goes to mahjong, and hands over its shared parts as `kit`.
import { TAI, GROUPS, DEFAULTS, BASE } from './tai.js';
import { kindOf, nameOf, isFlower } from './tiles.js';
import { newMatch, nextHand, act, legal, view, roundName, windOf } from './game.js';
import { decide } from './mind.js';
import { score, meldTiles, dealerTai } from './score.js';
import { draw, buttons, advice } from './table.js';
import { drawWide } from './wide.js';
import { defs, row, PALETTE } from './art.js';
import { lessons, pattern, TABS } from './learn.js';
import { CSS } from './style.js';
import { write } from './rules.js';
import { cleanCode } from '../rooms.js';
import { HELD } from '../held.js';

const PATH = { book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', more: 'M5 12h.01M12 12h.01M19 12h.01', play: 'M7 4l13 8-13 8z', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1', sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4' };
const ic = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[k]}"/></svg>`, go = (what, x = '') => `data-do="mj" data-go="${what}" ${x}`, btn = (what, text, cls = 'btn', x = '') => `<button class="${cls}" ${go(what, x)}>${text}</button>`;
const LEVEL = { easy: '簡單', normal: '普通', hard: '困難' }, ROUNDS = { 1: '一圈', 4: '四圈' }, PACE = { 1100: '慢', 700: '普通', 350: '快' }, ME = 0, CALL = { chi: '吃！', pon: '碰！', kan: '槓！', hid: '槓！', add: '槓！', ready: '聽！', win: '胡！', flower: '補花' };
// G is a match on this device, R a hand in a room: { n: the connection, s: what the room told this seat, on: who is connected }. Never both.
let K, G = null, R = null, ui = {}, clock = 0, helper = 0, seen = 0, tab = 'play';
const $ = (s) => document.querySelector(s), opt = () => ({ level: 'easy', rounds: 1, hint: true, pace: 700, turn: true, tai: {}, ...K.prefs.mj }), setOpt = (o) => K.setPrefs({ mj: { ...opt(), ...o } }), pal = () => PALETTE[K.prefs.theme] || PALETTE.sanguo;
const now = () => (R ? R.s.view : view(G.s, ME)), my = () => (R ? R.s.my : ME), playing = () => !!(G || R?.s.started);
const saved = () => { const g = K.load('mj.now', null); return g?.s?.v === 1 && g.s.phase !== 'done' ? g : null; }, keep = () => K.save('mj.now', G && G.s.phase !== 'done' ? G : null);
// Across sits the character of the level, and two others beside it.
function heroes() {
  const T = K.T, me = T.me[0]; if (R) { const used = new Set([me]), all = Object.keys(T.who); return R.s.seats.map((q, i) => { if (i === R.s.my) return me; const id = [q?.hero, T.levels[q?.bot], ...T.ai, ...all].find((h) => T.who[h] && !used.has(h)) || all[i]; used.add(id); return id; }); }
  const lead = T.levels[G?.level] || T.levels.easy, rest = [...new Set([...T.ai, ...Object.values(T.levels)])].filter((x) => x !== me && x !== lead); return [me, rest[0], lead, rest[1]];
}
// Names come from other people's devices: short enough for the table, and never as markup. `off` says that the line to them is gone.
const short = (t) => { let w = 0, o = ''; for (const c of t) { w += c.charCodeAt(0) > 0x2000 ? 1 : 0.6; if (w > 3.4) return o + '…'; o += c; } return o; }, named = (i, id) => R?.s.seats[i]?.name || K.T.who[id].name;
const people = () => heroes().map((id, i) => ({ ...K.T.who[id], name: K.esc(short(named(i, id))), off: !!R && i !== R.s.my && !R.s.seats[i]?.bot && R.on?.[i] === false }));
const spoken = (seat) => (seat === my() ? '你' : named(seat, heroes()[seat])), called = (seat) => (seat === my() ? '你' : people()[seat].name), sheet = (html) => { const [head, rest] = html.startsWith('<div class="mj-head">') || html.startsWith('<div class="mj-tabs">') ? cut(html, '<!--mid-->') : ['', html], [mid, foot] = cut(rest, '<div class="mj-foot">'); K.sheet(`${head}<div class="mj-mid">${mid}</div>${foot ? '<div class="mj-foot">' + foot : ''}`, 'mj-sheet'); }, covered = () => !!K.layer.innerHTML;
const cut = (t, at) => { const i = t.lastIndexOf(at); return i < 0 ? [at === '<!--mid-->' ? '' : t, at === '<!--mid-->' ? t : ''] : [t.slice(0, i), t.slice(i + at.length)]; };
const choice = (name, all, v, cls = '') => `<div class="pick ${cls}">${Object.entries(all).map(([k, t]) => `<button ${go('set', `data-name="${name}" data-v="${k}" aria-pressed="${String(v) === k}"`)}>${t}</button>`).join('')}</div>`;

export function open(kit) { K = kit; const css = document.createElement('style'); css.textContent = CSS; document.head.append(css); const d = document.createElement('div'); d.id = 'mjdefs'; d.setAttribute('aria-hidden', 'true'); document.body.append(d); window.addEventListener('resize', () => K.screen === 'mj-play' && paint()); document.addEventListener('keydown', key); return { menu, back, resume, do: (o) => DO[o.go]?.(o), room, redraw: () => (K.screen === 'mj' ? menu() : null), get state() { return { G, R, ui }; } }; }
function dress() { const d = $('#mjdefs'); if (d.dataset.look === K.prefs.theme) return; d.dataset.look = K.prefs.theme; d.innerHTML = `<svg width="0" height="0" style="position:absolute">${defs(pal())}</svg>`; }

/* ---------- first page ---------- */
// The way into rooms stays shut on a copy of the site whose HOLD-GAMES.txt says mahjong-rooms.
const online = () => !HELD.includes('mahjong-rooms') && !!(K.net.rooms || K.net.server || window.claude);
function menu() {
  stop(); G = R = null; const code = K.screen === 'mj' && $('#code') ? $('#code').value : ''; if (K.screen === 'mj' && $('#nick')) K.me(); dress(); level(); const o = opt(), old = saved(), T = K.T, net = o.mode === 'net' && online(), back = K.room(); if (!LEVEL[o.level]) o.level = 'easy';
  const pair = `<div class="mj-pair"><div class="field"><h3>打多久</h3>${choice('rounds', ROUNDS, o.rounds, 'duo')}</div><div class="field"><h3>聽牌提示</h3>${choice('hint', { true: '開', false: '關' }, o.hint, 'duo')}</div></div>`;
  K.show('mj', K.bar('麻將') + `<main class="page set">${!net && old ? `<button class="btn go" ${go('resume')}>${ic('play')}接著打，${roundName(view(old.s, ME))}，你 ${old.s.scores[ME]} 分</button>` : ''}${net && back?.kind === 'mahjong' ? `<button class="btn go" data-do="reenter">${ic('play')}回到房間 ${K.esc(back.code)}</button>` : ''}
  ${online() ? `<div class="field"><h3>怎麼玩</h3>${choice('mode', { ai: '跟電腦打', net: '用房號一起打' }, net ? 'net' : 'ai', 'duo')}</div>` : ''}
  ${!net ? `<div class="field"><h3>對手</h3>${choice('level', Object.fromEntries(Object.keys(LEVEL).map((l) => [l, K.bust(T.levels[l]) + `<span>${T.who[T.levels[l]].name}<small>${LEVEL[l]}</small></span>`])), o.level, 'foes mj-three')}</div>${pair}<button class="btn go start" ${go('begin')}>開始</button>`
    : !K.net.rooms ? '<p class="empty">這裡還沒接上連線服務。請從 Claude 裡登入後打開這一頁再試。</p>'
    : `<div class="field"><h3>朋友給了房號</h3><div class="join"><input id="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="六位數房號" aria-label="房號" value="${K.esc(code)}"><button class="btn go" ${go('enter')}>進房</button></div></div><div class="field"><h3>我的名字</h3><input id="nick" maxlength="16" autocomplete="off" placeholder="別人會看到的名字" aria-label="我的名字" value="${K.esc(K.prefs.name || '')}"></div>${pair}<button class="btn go start" ${go('host')}>開房間</button>`}
  <nav class="links">${btn('learn', ic('book') + '教學')}${btn('tai', ic('gear') + '台數設定')}</nav>${net && back?.kind === 'mahjong' ? '' : `<p class="tip">${!net ? '台灣 16 張，你和三個電腦打，只算台數和分數。' : K.net.server ? '四個人一桌，缺人就給電腦坐。台數照開房間的人設定的算。' : '試玩頁的房號只給你自己的兩台裝置試，兩台都要登入你的 Claude 帳號。'}</p>`}</main>`);
}
function begin() { const o = opt(); G = { level: o.level, s: newMatch({ rounds: +o.rounds, tai: o.tai }) }; keep(); play(); }
function resume() { G = saved(); if (!G) return menu(); play(); }
/* ---------- the table ---------- */
function play() {
  ui = { sel: null, chi: false, shout: {}, since: 0, tap: 0 }; dress(); seen = now().log.length; frame(mode()); paint(); step(); if (mode().turned && !opt().told) { setOpt({ told: true }); K.toast('把手機轉橫來打。想直著打，按「直的」。'); }
}
// A window that is wider than high shows the table with four sides. An upright phone shows the same picture turned on its side, unless one prefers it upright.
const mode = () => { const w = K.app.clientWidth || 390, h = K.app.clientHeight || 694, can = h > w * 1.1 && w < 620, turned = can && opt().turn; return { W: turned ? h : w, H: turned ? w : h, can, turned, wide: turned || w >= h * 1.15 }; };
function level(m = null) { const { classList: c, style } = document.documentElement; c.toggle('mj-turned', !!m?.turned); c.toggle('mj-low', !!m?.wide && m.H < 520); if (m) { style.setProperty('--mjw', m.W + 'px'); style.setProperty('--mjh', m.H + 'px'); } }
function frame(m) {
  level(m); const kind = m.turned ? 'wide turned' : m.wide ? 'wide' : m.can ? 'up can' : 'up'; if (ui.kind === kind && $('.mj-stage')) return; ui.kind = kind;
  K.show('mj-play', `<main class="mj ${kind}">${m.wide ? '' : K.bar('麻將', `${m.can ? `<button ${go('turn', 'aria-label="換成橫的牌桌"')}><b>橫的</b></button>` : ''}<button ${go('learn', 'aria-label="教學"')}>${ic('book')}</button><button ${go('sound')}></button><button ${go('more', 'aria-label="更多"')}>${ic('more')}</button>`)}<div class="mj-stage"></div></main>`); $('.mj').style.background = pal().felt[1];
}
const stop = () => { clearTimeout(clock); clock = 0; }, soon = (f, ms) => { stop(); const g = G, n = R?.n; clock = setTimeout(() => { if (G !== g || R?.n !== n || K.screen !== 'mj-play') return; if (covered() || document.hidden) return soon(f, 250); f(); }, ms); };
function paint() {
  if (!playing() || !$('.mj-stage')) return; const m = mode(); frame(m); const e = $('.mj-stage'), v = now(), W = m.wide ? m.W : Math.round(e.clientWidth || 390), H = m.wide ? m.H : Math.round(e.clientHeight || 648), had = document.activeElement?.dataset, was = had?.do === 'mj' ? `[data-go="${had.go}"]${had.v ? `[data-v="${had.v}"]` : ''}` : '';
  if (ui.sel != null && !v.legal?.discard?.includes(ui.sel)) ui.sel = null; if (!v.legal?.chi) ui.chi = false; const l = buttons(v, { ...ui, ...roomSays(v) }).map((b) => b.go + (b.v ?? '') + (b.off ? 1 : '')).join(); if (l !== ui.keys) { ui.keys = l; ui.since = performance.now(); }
  if (ui.sized !== v.no + ':' + W + ':' + H) { ui.sized = v.no + ':' + W + ':' + H; ui.from = 0; }
  const more = { ...ui, ...roomSays(v), hint: opt().hint, turn: m.turned, onSize: (n) => { if (v.phase !== 'over') ui.from = m.wide ? n : Math.max(ui.from, n); } }, round = roundName(v), again = v.streak ? `連${'一二三四五六七八九十'[Math.min(v.streak, 10) - 1]}` : '';
  e.innerHTML = m.wide ? drawWide(v, more, W, H, people(), pal(), round + again) : draw(v, more, W, H, people(), pal()); if (was) e.querySelector(was)?.focus({ preventScroll: true });
  if (m.wide) return; $('.mj .bar h2').innerHTML = `${round}${again ? `<small>${again}</small>` : ''}`; const s = $('.mj .bar [data-go=sound]'); s.innerHTML = ic(K.prefs.sound ? 'sound' : 'mute'); s.setAttribute('aria-label', K.prefs.sound ? '關掉聲音' : '打開聲音');
}
// After every move: sounds and words for what is new, then the picture, then whoever is next.
function moved() {
  const l = now().log, fresh = l.slice(seen > l.length ? 0 : seen); seen = l.length; ui.shout = {}; for (const x of fresh) { if (x.e === 'discard') { K.knock(K.prefs.sound, 'xiangqi'); K.tell(`${spoken(x.seat)}打出${nameOf(kindOf(x.id))}`); } else if (CALL[x.e]) { if (x.e !== 'win') K.knock(K.prefs.sound, 'go'); ui.shout[x.seat] = CALL[x.e]; K.tell(spoken(x.seat) + CALL[x.e]); } }
  if (G) keep(); paint(); if (Object.keys(ui.shout).length) { const mark = (ui.shoutNo = (ui.shoutNo || 0) + 1); setTimeout(() => { if (ui.shoutNo === mark && K.screen === 'mj-play') { ui.shout = {}; paint(); } }, 1100); } step();
}
function step() {
  if (R) return roomStep(); const { s } = G, pace = +opt().pace; if (s.phase === 'over') return counted(); ui.shown = false;
  const mine = legal(s, ME); if (mine?.play && s.ready[ME] && !mine.win && !mine.hid.length && !mine.add.length) return soon(() => { act(s, ME, { a: 'discard', id: s.drawn }); moved(); }, pace);
  const who = [1, 2, 3].filter((i) => legal(s, i)); if (!who.length) return; const asked = s.phase === 'claim' || s.phase === 'rob';
  soon(() => { for (const i of who) if (legal(s, i)) { act(s, i, decide(view(s, i), G.level)); if (!asked) break; } moved(); }, asked ? Math.max(350, pace * 0.7) : pace + (Object.keys(ui.shout).length ? 500 : 0));
}
// The counting opens by itself once. In a room every message starts the wait again, so it counts as shown only when it stands there.
function counted() { if (!ui.shown) soon(() => { if (ui.shown) return; K.knock(K.prefs.sound, 'end'); result(); }, 1200); }
function mine(m) { if (R) return send(m); ui.sel = null; ui.chi = false; if (act(G.s, ME, m)) moved(); }
// A press right after the buttons changed was meant for what stood there before.
const early = () => performance.now() - ui.since < 350;
function throwIt(ready = false) { const v = now(), o = v.legal; if (!o?.play) return; if (o.win && !ui.sure) return sheet(`<h2>你已經胡了</h2><p>打出去這一次就不算胡，要再等下一次。</p><div class="mj-foot">${btn('win', '胡', 'btn go')}${btn('reallythrow', '還是打出去')}</div>`); ui.sure = false; const id = ui.sel ?? (v.ready[v.seat] ? v.drawn : null); if (id != null) mine({ a: 'discard', id, ready }); }

/* ---------- counting ---------- */
const sorted = (l) => l.slice().sort((a, b) => a - b), signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
function winningHand(s, r) { const w = r.winner, hand = sorted(s.hands[w].filter((t) => t !== r.id)).map(kindOf), melds = s.melds[w], cuts = []; let n = 0; for (const m of melds) { cuts.push(n); n += meldTiles(m).length; } const part = (cap, ks, gaps = []) => (ks.length ? `<span><small>${cap}</small>${row(ks, { w: 23, gaps })}</span>` : ''); return `<div class="mj-tiles mj-won">${part('桌上的', melds.flatMap(meldTiles), cuts.slice(1))}${r.id == null ? '' : part('手上的', hand) + part(r.self ? '自摸' : r.rob ? '搶槓' : `${called(r.from)}打的`, [kindOf(r.id)])}${part('花牌', sorted(s.flowers[w].map(kindOf)))}</div>`; }
function result() {
  const s = now(), r = s.result; if (!r) return; ui.shown = true; const says = roomSays(s), foot = `<div class="mj-foot">${btn('look', '看牌桌')}${btn('next', says.next || '下一局', 'btn go', says.waits ? 'disabled' : '')}</div>`, scores = `<div class="mj-pay">${[0, 1, 2, 3].map((i) => `<div>${called(i)}<b class="${r.change[i] > 0 ? 'up' : ''}">${signed(r.change[i])}</b><small>共 ${signed(s.scores[i]).replace('+', '')} 分</small></div>`).join('')}</div>`;
  if (r.type === 'draw') { const l = [0, 1, 2, 3].filter((i) => r.waits[i].length); return sheet(`<h2>流局</h2><p>牌摸完了，沒有人胡。${called(s.dealer)}繼續做莊。</p>${l.length ? '<div class="mj-waits">' : ''}${l.map((i) => `<div class="mj-tiles"><span><small>${called(i)}在聽</small>${row(r.waits[i], { w: 28 })}</span></div>`).join('')}${l.length ? '</div>' : ''}${scores}${foot}`); }
  const w = r.winner, isDealer = w === s.dealer, items = r.items.map((i) => ({ ...i, why: w === my() ? i.why : i.why.replace('你這裡', '你那裡').replaceAll('你', () => called(w)) })), t = s.tai; if (isDealer) { if (t.dealer) items.push({ id: 'dealer', name: '莊家', n: t.dealer, why: `${called(w)}是莊家。` }); if (s.streak && t.streak) items.push({ id: 'streak', name: `連莊（連${s.streak}）`, n: t.streak * Math.min(10, s.streak), why: `連了 ${s.streak} 次莊，每次 ${t.streak} 台。` }); }
  const total = items.reduce((a, b) => a + b.n, 0), extra = r.pay.find((p) => p.extra && !isDealer), how = r.self ? '自摸，三家都給分' : `${called(r.from)}${r.rob ? '加槓被搶' : r.flowers ? '拿著最後一張花' : '打出來的'}，由${called(r.from)}給分`;
  sheet(`<div class="mj-head">${K.face(heroes()[w])}<div><h2>${called(w)}胡了，${total} 台</h2><small>${how}</small></div></div><!--mid-->${winningHand(s, r)}
  <div class="mj-tais mj-many">${items.length ? items.map((i) => `<button ${go('about', `data-v="${i.id}"`)}><b>${i.name}</b><em>${i.n} 台</em><small>${i.why}</small></button>`).join('') : '<p>這一把沒有台，只拿底分。</p>'}</div>
  <div class="mj-sum"><span>${total} 台＋底 ${BASE} 分</span><span>${total + BASE} 分</span>${extra ? `<small class="mj-extra">${called(s.dealer)}是莊家${s.streak ? `（連${s.streak}）` : ''}，要多給 ${extra.extra} 台，給 ${extra.points} 分。</small>` : ''}</div>${scores}${foot}`);
}
function final() { const s = now(), l = [0, 1, 2, 3].sort((a, b) => s.scores[b] - s.scores[a]), place = l.indexOf(my()) + 1; stop(); if (G) keep(); paint(); K.knock(K.prefs.sound, 'end'); sheet(`<h2>${place === 1 ? '你是第一名！' : `打完了，你是第 ${place} 名`}</h2><div class="mj-tais">${l.map((i, n) => `<div class="mj-sum" style="border:0;padding:4px 6px"><span>${n + 1}. ${called(i)}<small>　胡 ${s.won[i]} 次</small></span><span>${s.scores[i]} 分</span></div>`).join('')}</div><div class="mj-foot">${R ? btn('look', '看牌桌') + btn('again', '再打一場', 'btn go') : btn('menu', '回麻將') + btn('begin', '再打一場', 'btn go')}</div>`); }
// What I wait for, how many are left, and what each would bring.
function waitSheet() {
  const v = now(), at = v.seat, a = advice(v), k = ui.sel == null ? null : kindOf(ui.sel), list = v.legal?.play ? a?.ready.get(k) : a?.waits; if (!list?.length) return; const hand = v.hand.filter((t) => t !== ui.sel).map(kindOf), base = { melds: v.melds[at], flowers: v.flowers[at].map(kindOf).filter(isFlower), seat: windOf(v, at), round: v.round, ready: v.ready[at], tai: v.tai }, extra = v.dealer === at ? dealerTai(v.streak, v.tai) : 0;
  const tell = (win, self) => { const r = score({ ...base, hand: [...hand, win], win, self }); return `${r.total + extra} 台${r.items.length || extra ? `（${[...r.items.map((i) => i.name), ...(extra ? ['莊家'] : [])].join('、')}）` : ''}`; }, sum = list.reduce((x, y) => x + y.n, 0);
  sheet(`<h2>${v.legal?.play ? `打${nameOf(k)}，就聽這${list.length > 1 ? '些' : '張'}` : '你在聽'}</h2><p>${list.length === 1 ? '只有一種牌能胡，叫獨聽，多 1 台，可是比較難等。' : `有 ${list.length} 種牌能胡。`}從你看得到的牌來算，外面還有 ${sum} 張。</p>${list.map((x) => `<div class="mj-wait">${row([x.k], { w: 44 })}<div><b>${nameOf(x.k)}，還剩 ${x.n} 張</b><p>別人打：${tell(x.k, false)}</p><p>自己摸：${tell(x.k, true)}</p></div></div>`).join('')}${v.passed ? '<p>剛才能胡沒有胡，要先自己打一張牌，才能胡別人的。</p>' : ''}<div class="mj-foot">${btn('lesson', '看聽牌教學', 'btn', 'data-v="wait"')}<button class="btn go" data-do="shut">知道了</button></div>`);
}
function who(seat) { const v = now(), q = people()[seat], l = v.river[seat].filter((t) => !t.gone).map((t) => kindOf(t.id)), melds = v.melds[seat], part = (cap, ks, gaps = []) => `<span><small>${cap}</small>${row(ks, { w: 34, gaps })}</span>`; sheet(`<div class="mj-head">${K.face(heroes()[seat])}<div><h2>${K.esc(spoken(seat))}</h2><small>${'東南西北'[windOf(v, seat)]}家${seat === v.dealer ? '，莊家' : ''}，${v.scores[seat]} 分，手上 ${v.holds[seat]} 張${v.ready[seat] ? '，已經聽牌' : ''}${q.off ? '，離線了' : ''}</small></div></div><!--mid--><div class="mj-tiles">${melds.map((m) => part({ chi: '吃', pon: '碰', kan: '明槓', add: '加槓', hid: '暗槓' }[m.t], m.ids.length ? m.ids.map(kindOf) : [null, null, null, null])).join('') || '<small>還沒有吃碰。</small>'}</div>${v.flowers[seat].length ? `<div class="mj-tiles">${part('花牌', v.flowers[seat].map(kindOf))}</div>` : ''}${l.length ? `<div class="mj-tiles">${part('打過的牌', l.slice(0, 11)).replace('</span>', `${l.length > 11 ? row(l.slice(11), { w: 34 }) : ''}</span>`)}</div>` : ''}<div class="mj-foot">${q.off ? btn('sub', '請電腦先代打', 'btn', `data-v="${seat}"`) : ''}<button class="btn go" data-do="shut">關閉</button></div>`); }
/* ---------- a room of four ---------- */
// What the buttons and the line of words say in a room: who has not pressed on yet, who is gone.
function roomSays(v) {
  if (!R) return {}; const { seats, ok, my: me } = R.s, q = people(), gone = q.findIndex((p) => p.off); if (v.phase !== 'over') return gone >= 0 ? { gone, goneName: q[gone].name } : {};
  const left = seats.map((p, i) => (p.bot || ok.includes(i) || q[i].off ? null : i)).filter((i) => i != null); return ok.includes(me) ? { next: '等別人…', waits: true, line: `等${left.map((i) => called(i)).join('、')}按下一局。` } : { next: v.final ? '看名次' : '下一局' };
}
const roomDo = (a) => R?.n.room?.act(a).catch((e) => K.toast(e.message));
// One move at a time: the next has to wait for the answer to the last.
function send(m) { const v = now(), { n } = R; if (n.sending || !v.legal) return; n.sending = true; ui.sel = null; ui.chi = false; n.room.act({ t: 'move', at: v.moves, m: write(m, v) }).catch((e) => K.toast(e.message)).finally(() => { n.sending = false; if (R?.n === n) { paint(); roomStep(); } }); }
function room(n, s, on) {
  const old = R?.n === n ? R : null; if (s.my < 0) return; stop(); G = null; R = { n, s, on: on || old?.on }; dress(); if (!s.started) return waiting();
  const v = s.view, first = !old || !old.s.started || K.screen !== 'mj-play', again = !first && old.s.round !== s.round; if (first) { play(); if (old && !old.s.started) K.knock(K.prefs.sound, 'go'); return; }
  if (again) { K.shut(); seen = 0; ui.sel = null; ui.shown = false; ui.shout = {}; return moved(); }
  if (v.moves !== old.s.view.moves || v.phase !== old.s.view.phase) { if (v.legal && !old.s.view.legal && covered()) K.toast(v.legal.play ? '輪到你了' : `${spoken(v.last.seat)}打${nameOf(kindOf(v.last.id))}，你要嗎？`); return moved(); }
  paint(); if (v.phase === 'over' && $('.mj-sheet [data-go=next]')) result(); roomStep();
}
function roomStep() {
  const v = now(), pace = Math.max(500, +opt().pace); help(); if (v.phase === 'over') return counted(); ui.shown = false;
  const o = v.legal; if (o?.play && v.ready[v.seat] && !o.win && !o.hid.length && !o.add.length) soon(() => send({ a: 'discard', id: now().drawn }), pace);
}
// Where no server plays the empty seats, such as on the trial page, the first person who is connected asks for their moves.
function help() {
  clearTimeout(helper); if (!R?.s.view || !K.screen.startsWith('mj')) return; const { n, s, on } = R, v = s.view; if (n.room?.referee || v.end || !v.due.some((i) => s.seats[i].bot)) return; if (s.seats.findIndex((p, i) => !p.bot && (i === s.my || on?.[i] !== false)) !== s.my) return;
  helper = setTimeout(() => { if (R?.n === n && n.room) n.room.act({ t: 'bot', at: v.moves }).catch((e) => { console.error(e); if (R?.n === n) helper = setTimeout(help, 2500); }); }, 650);
}
function waiting() {
  const { n, s } = R, host = s.host === n.room?.me, left = s.seats.filter((p) => !p).length, ids = heroes(); level(); K.show('mj-room', K.bar('等人進來') + `<main class="page wait"><p>請別人打開這一頁，進「麻將」，選「用房號一起打」，輸入房號</p><b class="code">${K.esc(n.code)}</b><div class="tb-wait mj-seats">${s.seats.map((p, i) => `<div class="${p ? 'in' : ''}">${p ? K.face(ids[i]) : '<span class="hole"></span>'}<b>${p ? K.esc(p.name) + (i === s.my ? '（你）' : '') : '還空著'}</b></div>`).join('')}</div>${host ? btn('fill', left === 3 ? '不等了，跟三個電腦打' : `剩下 ${left} 個位子給電腦，開始`, 'btn go') : `<p>還差 ${left} 個人，或等開房間的人按開始</p>`}</main>`);
}
/* ---------- lessons and settings ---------- */
const taiNow = () => (playing() ? now().tai : { ...DEFAULTS, ...opt().tai });
function learn(which = tab, open = '') { dress(); tab = which; sheet(`<div class="mj-tabs">${Object.entries(TABS).map(([k, t]) => `<button ${go('lesson', `data-v="${k}" aria-pressed="${k === tab}"`)}>${t}</button>`).join('')}</div><!--mid-->${lessons(tab, taiNow(), open)}<div class="mj-foot"><button class="btn go" data-do="shut">${playing() ? '回牌桌' : '關閉'}</button></div>`); if (open) document.getElementById('mj-' + open)?.scrollIntoView?.({ block: 'center' }); }
function taiPage(y = 0) {
  level(); const now = { ...DEFAULTS, ...opt().tai }, changed = Object.keys(DEFAULTS).some((k) => now[k] !== DEFAULTS[k]); K.show('mj-tai', K.bar('台數設定') + `<main class="page"><p class="tip">預設是台灣常見的台數，照你們家的打法改就好，下一場開始用。改成 0 就是不算這一項。</p>${changed ? btn('taireset', '全部改回預設') : ''}${Object.entries(GROUPS).map(([g, name]) => `<div class="field"><h3>${name}</h3><div class="mj-set">${Object.entries(TAI).filter(([, t]) => t.g === g).map(([id, t]) => `<div><span><b>${t.name}</b><small>${t.each ? '每個' : ''}一般 ${t.n} 台</small></span><span class="mj-step"><button ${go('step', `data-v="${id}" data-n="-1" aria-label="${t.name}少一台"`)}>−</button><span class="${now[id] ? (now[id] !== t.n ? 'new' : '') : 'off'}">${now[id] || '不算'}</span><button ${go('step', `data-v="${id}" data-n="1" aria-label="${t.name}多一台"`)}>＋</button></span></div>`).join('')}</div></div>`).join('')}</main>`); K.app.scrollTop = y;
}
const more = () => { const o = opt(), m = mode(); sheet(`<h2>麻將</h2><div class="mj-two"><div class="field"><h3>聽牌提示</h3>${choice('hint', { true: '打開', false: '關掉' }, o.hint, 'duo')}</div><div class="field"><h3>聲音</h3>${choice('sound', { true: '打開', false: '關掉' }, K.prefs.sound, 'duo')}</div>${R ? '' : `<div class="field"><h3>電腦出牌</h3>${choice('pace', PACE, o.pace, 'mj-three')}</div>`}${m.can ? `<div class="field"><h3>牌桌</h3>${choice('turn', { true: '橫的', false: '直的' }, o.turn, 'duo')}</div>` : ''}</div>${R ? '' : btn('askover', '這一場不打了，重新開始')}<div class="mj-foot"><button class="btn go" data-do="shut">回牌桌</button></div>`); };
const DO = {
  menu: () => { K.shut(); menu(); }, resume, begin: () => { K.shut(); if (saved() && !G) return sheet(`<h2>還有一場沒打完</h2><p>開新的一場，原來那場就不見了。</p><div class="mj-foot">${btn('reallybegin', '開新的')}${btn('resume', '接著打', 'btn go')}</div>`); begin(); }, reallybegin: () => { K.shut(); begin(); },
  set: (d) => { const v = d.v === 'true' || (d.v === 'false' ? false : d.name === 'level' || d.name === 'mode' ? d.v : +d.v); if (d.name === 'sound') K.setPrefs({ sound: v }); else setOpt({ [d.name]: v }); if (K.screen === 'mj') { const y = K.app.scrollTop; menu(); K.app.scrollTop = y; } else { paint(); more(); } },
  tile: (d) => { const id = +d.v, now = performance.now(); if (ui.sel === id) { if (now - ui.tap < 250) return; return throwIt(); } ui.sel = id; ui.tap = now; paint(); },
  throw: () => early() || throwIt(), reallythrow: () => { K.shut(); ui.sure = true; throwIt(); }, ready: () => early() || throwIt(true), win: () => { if (!covered() && early()) return; K.shut(); mine({ a: 'win' }); }, hid: (d) => early() || mine({ a: 'hid', k: +d.v }), add: (d) => early() || mine({ a: 'add', k: +d.v }),
  pass: () => { if (early()) return; if (now().legal?.win) return sheet(`<h2>真的不胡嗎？</h2><p>這叫過水。要等你自己打出下一張牌，才能再胡別人的。</p><div class="mj-foot">${btn('win', '胡', 'btn go')}${btn('reallypass', '不胡')}</div>`); mine({ a: 'pass' }); }, reallypass: () => { K.shut(); mine({ a: 'pass' }); },
  pon: () => early() || mine({ a: 'pon' }), kan: () => early() || mine({ a: 'kan' }), chi: (d) => early() || mine({ a: 'chi', k: +d.v }), askchi: () => { if (early()) return; ui.chi = true; paint(); }, nochi: () => { if (early()) return; ui.chi = false; paint(); },
  host: async () => { const me = K.me(), o = opt(); try { K.enter(await K.net.rooms.create({ kind: 'mahjong', opts: { rounds: +o.rounds, tai: o.tai }, side: 0 }, me)); } catch (e) { K.toast(e.message); } }, enter: () => K.enter(cleanCode($('#code').value)), fill: () => roomDo({ t: 'start', level: opt().level }), sub: (d) => { K.shut(); roomDo({ t: 'sub', seat: +d.v }); }, again: () => { K.shut(); roomDo({ t: 'again' }); },
  turn: () => { if (early()) return; setOpt({ turn: !opt().turn }); paint(); },
  waits: waitSheet, who: (d) => who(+d.v), result, look: () => K.shut(), next: () => { if (!covered() && early()) return; K.shut(); if (R) { const v = now(); if (v.phase !== 'over') return; return v.final && !R.s.ok.includes(my()) ? final() : DO.again(); } if (G.s.phase !== 'over') return; nextHand(G.s); if (G.s.phase === 'done') return final(); seen = 0; ui.sel = null; moved(); },
  about: (d) => sheet(`<h2>${TAI[d.v].name}，${taiNow()[d.v]} 台</h2>${pattern(d.v, taiNow())}<div class="mj-foot">${btn('result', '回算台', 'btn go')}</div>`), learn: () => learn(playing() ? tab : 'play'), lesson: (d) => learn(d.v),
  sound: () => { K.setPrefs({ sound: !K.prefs.sound }); K.knock(K.prefs.sound, 'go'); paint(); }, more, askover: () => sheet(`<h2>重新開始嗎？</h2><p>這一場的分數會清掉。</p><div class="mj-foot">${btn('look', '繼續打', 'btn go')}${btn('restart', '重新開始')}</div>`), restart: () => { K.shut(); begin(); },
  tai: () => taiPage(), step: (d) => { const now = { ...DEFAULTS, ...opt().tai }, n = Math.min(99, Math.max(0, now[d.v] + +d.n)), t = { ...opt().tai, [d.v]: n }; if (n === DEFAULTS[d.v]) delete t[d.v]; setOpt({ tai: t }); taiPage(K.app.scrollTop); }, taireset: () => { setOpt({ tai: {} }); taiPage(); },
};
// Keys work too: Enter or space on what is marked.
function key(e) { if (K.screen !== 'mj-play' || covered() || (e.key !== 'Enter' && e.key !== ' ')) return; const b = document.activeElement; if (b?.dataset?.do === 'mj' && b.tagName.toLowerCase() === 'g') { e.preventDefault(); DO[b.dataset.go]?.(b.dataset); } else if (b?.dataset?.do === 'back' && b.tagName.toLowerCase() === 'g') { e.preventDefault(); back(); } }
function back() { if (K.screen === 'mj') { stop(); return K.home(); } if (R) { stop(); clearTimeout(helper); R = null; K.leave(); return menu(); } if (K.screen === 'mj-play') { stop(); keep(); } menu(); }
