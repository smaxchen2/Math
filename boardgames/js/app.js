// Screens. Rules live in rules-*.js, the game loop in match.js, looks in themes.js.
import { THEMES } from './themes.js';
import { SCENES } from './scenes.js';
import { makeBoard, boardSvg } from './board.js';
import { loadFish } from './rules-fish.js';
import { newGame, rebuild, write, read } from './records.js';
import { Match } from './match.js';
import { think, advise, warm, engineFor, forget } from './engines.js';
import { load, save, games, keep, drop, newId } from './storage.js';
import { knock } from './sound.js';
import { chessPiece } from './art/pieces.js';

const $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), app = $('#app'), layer = $('#layer');
const GAMES = { go: '圍棋', xiangqi: '象棋', chess: '西洋棋' }, LEVEL = { easy: '簡單', normal: '普通', hard: '困難', max: '最強' }, SIDES = { go: ['黑', '白'], xiangqi: ['紅', '黑'], chess: ['白', '黑'] };
const ICON = { back: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12', hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z', flip: 'M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4', flag: 'M5 21V4M5 5c5-3 8 3 14 0v9c-6 3-9-3-14 0', pass: 'M4 12h16M14 6l6 6-6 6', first: 'M18 5l-8 7 8 7M6 5v14', prev: 'M15 5l-8 7 8 7', next: 'M9 5l8 7-8 7', last: 'M6 5l8 7-8 7M18 5v14', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', out: 'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', mine: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', look: 'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3a3 3 0 0 0 3-3c0-5-4-9-9-9zM7.5 11h.01M11 7.5h.01M15.5 8h.01', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01', more: 'M5 12h.01M12 12h.01M19 12h.01', ok: 'M5 13l5 5L20 6' };
const ic = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`, btn = (act, icon, text, x = '') => `<button data-do="${act}" ${x}>${ic(icon)}${text}</button>`;
let prefs = { theme: 'sanguo', sound: true, setup: {}, ...load('prefs', {}) }, T = THEMES[prefs.theme] || THEMES.sanguo, famous = null, M = null, board = null, ui = {}, R = null, screen = 'home', timer = 0;
const setPrefs = (p) => { prefs = { ...prefs, ...p }; save('prefs', prefs); };
const face = (id, cls = 'face') => T.cast(T.who[id] ? id : T.me[0], { box: T.box }).replace('<svg ', `<svg class="${cls}" `), bust = (id) => T.cast(T.who[id] ? id : T.me[0]);
const tell = (t) => ($('#say').textContent = t);
function toast(t) { document.querySelectorAll('.toast').forEach((e) => e.remove()); const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 3200); tell(t); }
const sheet = (html, cls = '') => { layer.innerHTML = `<div class="sheet"><div role="dialog" aria-modal="true" class="${cls}">${html}</div></div>`; $('button', layer)?.focus({ preventScroll: true }); }, shut = () => (layer.innerHTML = '');
const bar = (title, extra = '') => `<div class="bar"><button data-do="back" aria-label="返回">${ic('back')}</button><h2>${esc(title)}</h2>${extra}</div>`;
function show(name, html) { clearInterval(timer); screen = name; shut(); board = null; tell(''); app.innerHTML = html; app.scrollTop = 0; }

/* ---------- home ---------- */
const SAMPLE = { go: ['cg', 'gc', 'gg', 'cc', 'eg', 'ge', 'ee', 'fd', 'ed', 'ec'], xiangqi: ['h3e3', 'h10g8', 'h1g3', 'i10h10', 'i1h1', 'b10c8'], chess: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'] };
function mini(kind, moves, opts = {}, cls = 'mini') { const e = document.createElement('div'), g = newGame(kind, opts); for (const m of moves) g.play(m); makeBoard(e, { kind, n: g.n, colors: T.colors, still: 1 }).set({ cells: g.cells() }); g.free(); const s = e.firstChild; s.classList.remove('board'); s.classList.add(cls); s.removeAttribute('tabindex'); s.setAttribute('role', 'img'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); return s.outerHTML; }
function home() {
  M?.close(); M = null; const on = load('now', null), up = $('link[rel=up]');
  show('home', `<header class="hero">${SCENES[prefs.theme]()}<h1>棋逢對手</h1></header><main class="home"><div class="cards">${Object.keys(GAMES).map((k) => `<button class="card" data-do="setup" data-kind="${k}"><span class="thumb">${mini(k, SAMPLE[k])}</span><b>${GAMES[k]}</b></button>`).join('')}</div>
  ${on ? `<button class="btn go" data-do="resume">${ic('play')}接著下上一盤${GAMES[on.kind]}</button>` : ''}
  <nav class="links">${`<button class="btn" data-do="famous">${ic('book')}名局棋譜</button><button class="btn" data-do="mine">${ic('mine')}我的棋譜</button>${Object.keys(THEMES).length > 1 ? `<button class="btn" data-do="looks">${ic('look')}換畫面</button>` : ''}<button class="btn" data-do="about">${ic('info')}關於</button>${up ? `<a class="btn" href="${esc(up.getAttribute('href'))}">${ic('back')}${esc(up.title)}</a>` : ''}`}</nav></main>`);
}
/* ---------- setup ---------- */
const MODES = { ai: '對電腦', two: '兩人同一台', watch: '電腦對電腦' };
const picks = (name, all, v, cls = '') => `<div class="pick ${cls}">${Object.entries(all).map(([k, t]) => `<button data-do="set" data-name="${name}" data-v="${k}" aria-pressed="${String(v) === k}">${t}</button>`).join('')}</div>`;
const setupOf = (kind) => ({ mode: 'ai', level: 'easy', levelB: 'normal', side: '0', size: 9, me: T.me[0], ...prefs.setup[kind], kind });
function setup(kind, from = null) {
  const s = (ui = { ...setupOf(kind), from }), foes = (name) => picks(name, Object.fromEntries(Object.keys(LEVEL).map((l) => [l, bust(T.levels[l]) + `<span>${T.who[T.levels[l]].name}<small>${LEVEL[l]}</small></span>`])), s[name], 'foes');
  const draw = () => {
    show('setup', bar(from ? '從這裡接著下' : GAMES[kind]) + `<main class="page"><div class="field"><h3>怎麼玩</h3>${picks('mode', MODES, s.mode)}</div>` +
      (kind === 'go' && !from ? `<div class="field"><h3>棋盤大小</h3>${picks('size', { 9: '9 路<br>快', 13: '13 路', 19: '19 路<br>正式' }, s.size)}</div>` : '') +
      (s.mode === 'ai' ? `<div class="field"><h3>對手</h3>${foes('level')}<div class="say">${face(T.levels[s.level])}<p><b>${T.who[T.levels[s.level]].name}</b>${T.who[T.levels[s.level]].bio ? `<small>${T.who[T.levels[s.level]].bio}</small>` : ''}「${T.say[s.level]}」</p></div></div><div class="field"><h3>你下哪一邊</h3>${picks('side', { 0: SIDES[kind][0] + '（先下）', 1: SIDES[kind][1] + '（後下）', r: '隨機' }, s.side)}</div>` : '') +
      (s.mode === 'watch' ? `<div class="field"><h3>${SIDES[kind][0]}方</h3>${foes('level')}</div><div class="field"><h3>${SIDES[kind][1]}方</h3>${foes('levelB')}</div>` : '') + `<button class="btn go" data-do="begin">開始</button></main>`);
  }; ui.draw = draw; draw(); if (s.mode !== 'two') warm(kind).catch(() => {});
}
function begin() {
  const s = ui, kind = s.kind, ai = (level) => ({ type: 'engine', level, hero: T.levels[level], name: T.who[T.levels[level]].name }), man = (i, name) => ({ type: 'human', hero: T.me[i], name }); let players;
  if (s.mode === 'two') players = [man(0, SIDES[kind][0] + '方'), man(1, SIDES[kind][1] + '方')]; else if (s.mode === 'watch') players = [ai(s.level), ai(s.levelB)]; else { const side = s.side === 'r' ? (Math.random() < 0.5 ? 0 : 1) : +s.side; players = side ? [ai(s.level), man(0, '你')] : [man(0, '你'), ai(s.level)]; }
  setPrefs({ setup: { ...prefs.setup, [kind]: { mode: s.mode, level: s.level, levelB: s.levelB, side: s.side, size: +s.size } } });
  open({ id: newId(), kind, opts: s.from ? s.from.opts : kind === 'go' ? { size: +s.size, komi: 7.5 } : {}, moves: s.from?.moves || [], players });
}
/* ---------- playing ---------- */
const movers = { engine: (g, p) => think(g, p.level), dead: (g) => engineFor('go').dead(g) };
const store = () => save('now', M && !M.result && M.g.moves.length ? M.record() : null);
// Computer players take the current theme's name and face, also in a game saved under the other theme.
const cast = (p, i) => (p.type === 'engine' ? { ...p, hero: T.levels[p.level], name: T.who[T.levels[p.level]].name } : { ...p, hero: T.who[p.hero] ? p.hero : T.me[i] });
function open(o) { M?.close(); o.players = o.players.map(cast); play(); M = new Match({ ...o, movers, pace: o.players.every((p) => p.type !== 'human') ? 700 : 350, change: changed }); mount(); M.start(); }
function play() { ui = { sel: null, ghost: null, hint: null, flip: false }; show('play', ''); }
function mount() {
  const k = M.kind, two = M.players.filter((p) => p.type === 'human').length === 2; ui.view = M.players[1].type === 'human' && M.players[0].type !== 'human' ? 1 : 0; ui.flip = ui.view === 1 && k !== 'go'; ui.two = two; const B = boardSvg(k, M.g.n, T.colors);
  app.innerHTML = `<main class="play">${bar(GAMES[k], `<button data-do="sound" aria-label="聲音" aria-pressed="${prefs.sound}">${ic(prefs.sound ? 'sound' : 'mute')}</button><button data-do="menu" aria-label="更多">${ic('more')}</button>`)}<div class="side foe"></div><div class="stage" style="--ratio:${B.W / B.H}"><div></div></div><div class="side me"></div><div class="tell"></div><div class="acts"></div></main>`;
  board = makeBoard($('.stage > div'), { kind: k, n: M.g.n, colors: T.colors, onTap: tap }); board.set({ flip: ui.flip });
}
const lastOf = (g, i = g.moves.length) => { const m = g.moves[i - 1]; if (!m) return []; if (g.kind === 'go') return [m]; const s = g.split(m); return [s.from, s.to]; };
function changed(ev) {
  if (screen !== 'play' || !board) return; const g = M.g, r = M.result; if (ev === 'move' || ev === 'undo' || ev === 'start') { ui.sel = ui.ghost = ui.hint = null; } if (ev === 'move') { knock(prefs.sound, g.kind, g.lastTook); tell(`${M.players[1 - g.turn].name}：${nameLast(g)}`); }
  paint(); store(); if (ev === 'end' && !ui.ended) { ui.ended = true; keep(M.record()); knock(prefs.sound, 'end'); setTimeout(() => screen === 'play' && M?.result && finish(), 500); void r; } if (ev === 'undo') ui.ended = false;
}
const nameLast = (g) => { const m = g.moves.at(-1); if (!m) return ''; const p = g.kind === 'go' ? g : null; if (p) return p.label(m); g.undo(); const t = g.label(m); g.play(m); return t; };
function paint() {
  const g = M.g, t = ui.sel && g.kind !== 'go' ? g.legal().filter((m) => g.split(m).from === ui.sel).map((m) => g.split(m).to) : [], sc = g.counting && M.dead ? g.score(M.dead) : null;
  board.set({ cells: g.cells(), last: lastOf(g), sel: ui.sel, targets: t, check: g.checked(), hint: ui.hint, ghost: ui.ghost && { s: ui.ghost, p: g.turn ? 'W' : 'B' }, own: sc ? sc.own : null, dead: sc ? M.dead : null });
  const strip = (i) => { const p = M.players[i], on = !M.result && !g.counting && g.turn === i, cap = g.kind === 'go' ? `提 ${g.caps[i]} 子` : ''; return `${face(p.hero)}<div><b>${esc(p.name)}</b><small>${[p.level && LEVEL[p.level], cap].filter(Boolean).join('・') || (on ? '輪到你' : '')}</small></div>${on && M.thinking ? '<span class="dots" aria-label="思考中"><i></i><i></i><i></i></span>' : ''}<span class="chip" title="${SIDES[g.kind][i]}方" style="background:${{ go: ['#111', '#fff'], xiangqi: ['#b3161f', '#14202b'], chess: ['#fff', '#1b1924'] }[g.kind][i]}"></span>`; };
  const up = 1 - ui.view; for (const [c, i] of [['foe', up], ['me', ui.view]]) { const e = $('.side.' + c); e.innerHTML = strip(i); e.classList.toggle('on', !M.result && g.turn === i); }
  let msg = ''; const no = g.moves.length; if (M.error) msg = `<span>電腦沒有回應。</span><button class="btn" data-do="retry">再試一次</button>`; else if (M.result) msg = `<span>${esc(verdict(M))}</span>`; else if (g.counting) msg = sc ? `<span>黑 ${sc.black}　白 ${sc.white}。點一下死掉的棋可以改。</span>` : ''; else if (ui.ghost) msg = '<span>再點一次同一點，或按「下這裡」。</span>'; else msg = `<span>第 ${no + 1} 手，${SIDES[g.kind][g.turn]}方下${g.checked() ? '。<b>將軍！</b>' : ''}</span>${no ? `<span>上一手 ${esc(nameLast(g))}</span>` : ''}`; $('.tell').innerHTML = msg;
  const mine = M.mine, watch = M.players.every((p) => p.type !== 'human'); $('.acts').innerHTML = M.result ? btn('again', 'play', '再來一盤', 'class="go"') + btn('review', 'mine', '看棋譜') + btn('flip', 'flip', '翻面') : g.counting ? btn('count', 'ok', '確定', `class="go" ${sc ? '' : 'disabled'}`) + btn('goon', 'undo', '繼續下') : ui.ghost ? btn('drop', 'ok', '下這裡', 'class="go"') + btn('unghost', 'undo', '取消') : watch ? btn('flip', 'flip', '翻面') + btn('stop', 'flag', '停止') : btn('undo', 'undo', '悔棋', M.canUndo() ? '' : 'disabled') + btn('hint', 'hint', ui.asking ? '想一下…' : '提示', mine && !ui.asking ? '' : 'disabled') + (g.kind === 'go' ? btn('pass', 'pass', '虛手', mine ? '' : 'disabled') : btn('flip', 'flip', '翻面')) + btn('resign', 'flag', '認輸');
}
const verdict = (m) => { const r = m.result; return r.winner == null ? `和棋：${r.why}` : `${SIDES[m.kind][r.winner]}方勝：${r.why}`; };
function tap(s) {
  if (screen !== 'play' || !M) return; const g = M.g; if (g.counting && !M.result) return M.toggle(s); if (!M.mine) return;
  if (g.kind === 'go') { const why = g.why(s); if (why) { ui.ghost = null; paint(); return toast(why); } const touch = g.n > 9 || matchMedia('(pointer: coarse)').matches; if (touch && ui.ghost !== s) { ui.ghost = s; ui.hint = null; return paint(); } ui.ghost = null; return void M.play(s); }
  const legal = g.legal(), to = ui.sel ? legal.filter((m) => { const p = g.split(m); return p.from === ui.sel && p.to === s; }) : []; if (to.length === 1) return void M.play(to[0]); if (to.length > 1) return promote(to);
  const own = g.at(s), mineP = own && own < 'a' === (g.turn === 0); ui.sel = mineP && ui.sel !== s ? s : null; paint(); if (ui.sel && !legal.some((m) => g.split(m).from === s)) toast('這顆棋現在不能動');
}
function promote(list) { sheet(`<h2>升變成</h2><div class="row choose">${['q', 'r', 'b', 'n'].map((k) => list.find((m) => m.endsWith(k))).filter(Boolean).map((m) => `<button class="btn" data-do="promo" data-v="${m}" aria-label="${{ q: '后', r: '車', b: '象', n: '馬' }[m.slice(-1)]}"><svg viewBox="-50 -52 100 104">${chessPiece(M.g.turn ? m.slice(-1) : m.slice(-1).toUpperCase(), T.colors)}</svg></button>`).join('')}</div>`); }
function finish() { const r = M.result, p = r.winner == null ? null : M.players[r.winner], one = M.players.filter((q) => q.type === 'human').length === 1, won = p?.type === 'human'; sheet(`${bust((p || M.players[ui.view]).hero)}<div><h2>${r.winner == null ? '平手' : one ? (won ? '你贏了' : '再接再厲') : esc(p.name) + '勝'}</h2><p>${esc(verdict(M))}，共 ${M.g.moves.length} 手。</p></div><div class="row"><button class="btn go" data-do="again">再來一盤</button><button class="btn" data-do="review">看棋譜</button></div><button class="btn" data-do="shut">看棋盤</button>`, 'end'); }
async function hint() { const m = M, no = M.turnNo; ui.asking = true; paint(); try { const r = await advise(m.g); if (M === m && m.turnNo === no && screen === 'play') { const s = m.kind === 'go' ? [r.move] : (({ from, to }) => [from, to])(m.g.split(r.move)); ui.hint = s; if (r.move === 'pass') toast('可以虛手結束了'); } } catch { forget(m.kind); toast('電腦沒有回應，請再按一次'); } ui.asking = false; if (M === m && screen === 'play') paint(); }
/* ---------- replay ---------- */
function replay(rec, back) {
  M?.close(); M = null; R = { rec, back, g: newGame(rec.kind, rec.opts), i: 0, labels: [] }; const g = R.g; for (const m of rec.moves) { R.labels.push(g.label(m)); g.play(m); } while (g.undo()); const B = boardSvg(rec.kind, g.n, T.colors);
  show('replay', `<main class="play">${bar(rec.title || GAMES[rec.kind] + '棋譜', `<button data-do="export" aria-label="匯出">${ic('out')}</button>`)}<div class="side foe"></div><div class="stage" style="--ratio:${B.W / B.H}"><div></div></div><div class="note"></div><div class="tell"><div class="line"></div></div><div class="acts"></div></main>`);
  board = makeBoard($('.stage > div'), { kind: rec.kind, n: g.n, colors: T.colors }); $('.side.foe').innerHTML = `<div><b>${esc(rec.names[0])}（${SIDES[rec.kind][0]}）　${esc(rec.names[1])}（${SIDES[rec.kind][1]}）</b><small>${[rec.year && rec.year + ' 年', rec.src, rec.result && (rec.result.winner == null ? '和棋' : SIDES[rec.kind][rec.result.winner] + '方勝')].filter(Boolean).map(esc).join('・')}</small></div>`; go(0);
}
function go(i) {
  const n = R.rec.moves.length, g = R.g; i = Math.max(0, Math.min(n, i)); while (R.i < i) g.play(R.rec.moves[R.i++]); while (R.i > i) { g.undo(); R.i--; } R.hint = null; if (i >= n) halt(); view();
}
function view() {
  const { g, i, rec, labels } = R, n = rec.moves.length; board.set({ cells: g.cells(), last: lastOf(g), check: g.checked(), hint: R.hint }); const note = rec.notes?.[i];
  $('.note').innerHTML = `<b>${i ? `第 ${i} 手　${esc(labels[i - 1])}` : '開局'}</b><p>${esc(note || (i ? '' : rec.about || ''))}</p>`; const a = Math.max(0, i - 8), b = Math.min(n, i + 10); $('.tell .line').innerHTML = labels.slice(a, b).map((t, k) => `<button data-do="jump" data-v="${a + k + 1}" aria-current="${a + k + 1 === i}">${a + k + 1}. ${esc(t)}</button>`).join('');
  $('.acts').innerHTML = btn('first', 'first', '最前', i ? '' : 'disabled') + btn('prev', 'prev', '上一手', i ? '' : 'disabled') + btn('auto', timer ? 'pause' : 'play', timer ? '暫停' : '播放', 'class="go"') + btn('next', 'next', '下一手', i < n ? '' : 'disabled') + btn('fork', 'flag', '接著下', i < n || !rec.result || rec.result.why === '對方認輸' ? '' : 'disabled');
  const cur = $('.tell [aria-current=true]'); cur?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
}
function halt() { clearInterval(timer); timer = 0; }
/* ---------- lists ---------- */
const when = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const item = (r, k, sub, extra = '') => `<div class="item"><button class="open" data-do="open" data-v="${k}">${mini(r.kind, r.moves.slice(0, 60), r.opts)}<span><b>${esc(r.title || r.names.join(' 對 '))}</b><small>${sub}</small></span></button>${extra || '<span></span>'}</div>`;
async function famousList(kind = ui.fkind || 'xiangqi') { if (!famous) { show('famous', bar('名局棋譜') + '<p class="empty">棋譜載入中…</p>'); try { famous = (await (await fetch(new URL('../data/famous.json', import.meta.url))).json()).map((g) => ({ ...g, moves: g.moves.split(' ') })); } catch { return void (app.innerHTML = bar('名局棋譜') + '<p class="empty">棋譜沒有載入成功，請回上一頁再試一次。</p>'); } } ui = { fkind: kind, list: famous }; show('famous', bar('名局棋譜') + `<main class="page">${`<div class="pick">${Object.entries(GAMES).map(([k, t]) => `<button data-do="fkind" data-v="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>`}<div class="list">${famous.map((g, i) => (g.kind === kind ? item(g, i, `${esc(g.names.join(' 對 '))}・${g.year} 年・${g.moves.length} 手`) : '')).join('')}</div></main>`); }
function mineList() { const l = games(); ui = { list: l }; show('mine', bar('我的棋譜') + `<main class="page"><div class="row"><button class="btn" data-do="import">${ic('out')}匯入棋譜</button></div><div class="list">${l.map((g, i) => item(g, i, `${when(g.at)}・${g.moves.length} 手・${g.result ? (g.result.winner == null ? '和棋' : SIDES[g.kind][g.result.winner] + '方勝') : '沒下完'}`, `<button data-do="drop" data-v="${g.id}" aria-label="刪除這份棋譜">${ic('trash')}</button>`)).join('') || '<p class="empty">還沒有棋譜。下完一盤，就會自動存在這裡。</p>'}</div></main>`); }
async function exportRec(rec) { const text = write(rec), ext = rec.kind === 'go' ? 'sgf' : 'pgn', name = `${GAMES[rec.kind]}-${(rec.title || rec.names.join('對')).replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40)}.${ext}`; ui.text = text; const dl = await window.claude?.use?.('downloads').catch(() => null), own = !window.claude; ui.file = { name, dl }; sheet(`<h2>匯出棋譜</h2><p>${ext.toUpperCase()} 格式，別的棋類程式也能開。</p><textarea id="out" readonly aria-label="棋譜文字">${esc(text)}</textarea><div class="row"><button class="btn go" data-do="copy">複製</button>${dl || own ? '<button class="btn" data-do="file">存成檔案</button>' : ''}<button class="btn" data-do="shut">關閉</button></div>`); }
function looks() { show('looks', bar('換畫面') + `<main class="page"><div class="list">${Object.entries(THEMES).map(([k, t]) => `<div class="item"><button class="open" data-do="theme" data-v="${k}" aria-pressed="${k === prefs.theme}">${t.cast(t.me[0], { box: t.box }).replace('<svg ', '<svg class="mini" ')}<span><b>${t.name}</b><small>${k === prefs.theme ? '使用中' : '點一下換過去'}</small></span></button></div>`).join('')}</div></main>`); }
function about() { show('about', bar('關於') + `<main class="page"><p>人物、棋盤和棋子都是這個遊戲自己畫的。程式以 GPL-3.0 授權，用到的開放元件如下。</p><ul><li>象棋和西洋棋規則：Fairy-Stockfish 的 ffish（GPL-3.0）</li><li>西洋棋電腦：Stockfish 19（GPL-3.0）</li><li>象棋電腦：葵花魚 KuihuaFish，由皮卡魚修改而來（GPL-3.0），網路檔為 CC0</li><li>圍棋電腦：KataGo 的 g170 網路（CC0），盤面特徵程式出自 Web KaTrain（MIT）</li><li>字型：霞鶩文楷 TC（SIL OFL 1.1）</li></ul><p>象棋名局的棋步出自《橘中秘》和《梅花譜》，圍棋名局整理自 tasuki 的 vitwiki，每一步都用規則程式核對過。</p>${$('link[rel=code-repository]') ? `<p><a href="${esc($('link[rel=code-repository]').href)}">看原始碼和授權</a></p>` : ''}<p>下過的棋存在這台裝置的瀏覽器裡，清除瀏覽器資料就會不見。想留久一點，請匯出成檔案。</p></main>`); }
/* ---------- actions ---------- */
const DO = {
  setup: (d) => setup(d.kind), set: (d) => { ui[d.name] = d.v; const y = app.scrollTop; ui.draw(); app.scrollTop = y; if (d.name === 'mode' && d.v !== 'two') warm(ui.kind).catch(() => {}); }, begin, famous: () => famousList(), mine: mineList, looks, about, shut,
  resume: () => { const n = load('now', null); if (!n) return home(); open({ ...n, players: n.who.map((w, i) => ({ ...w, name: n.names[i] })) }); },
  back: () => { if (screen === 'replay') { halt(); return R.back ? R.back() : home(); } if (screen === 'setup' && ui.from) return replay(ui.from.rec, ui.from.back); if (screen === 'play' && M && !M.result && M.g.moves.length > 1) keep({ ...M.record() }); home(); },
  undo: () => M.undo(), hint, pass: () => M.play('pass'), flip: () => { ui.flip = !ui.flip; ui.view = 1 - ui.view; board.set({ flip: ui.flip && M.kind !== 'go' }); paint(); }, retry: () => { forget(M.kind); M.step(); },
  resign: () => sheet('<h2>要認輸嗎？</h2><p>這盤會記成對方勝。</p><div class="row"><button class="btn go" data-do="yesresign">認輸</button><button class="btn" data-do="shut">繼續下</button></div>'), yesresign: () => { shut(); M.resign(ui.two ? M.g.turn : undefined); }, stop: () => { keep(M.record()); replay(M.record(), home); },
  drop: (d) => { if (d.v) { sheet(`<h2>刪除這份棋譜？</h2><p>刪掉就救不回來。</p><div class="row"><button class="btn go" data-do="yesdrop" data-v="${esc(d.v)}">刪除</button><button class="btn" data-do="shut">留著</button></div>`); return; } const s = ui.ghost; ui.ghost = null; M.play(s); }, yesdrop: (d) => { drop(d.v); mineList(); }, unghost: () => { ui.ghost = null; paint(); }, promo: (d) => { shut(); M.play(d.v); }, count: () => M.count(), goon: () => M.goOn(),
  again: () => { const o = { kind: M.kind, opts: M.opts, players: M.players, id: newId() }; const one = o.players.filter((p) => p.type === 'human').length === 1; open({ ...o, players: one && ui.swap !== false ? o.players.slice().reverse() : o.players }); }, review: () => { const r = M.record(); replay(r, home); },
  sound: () => { setPrefs({ sound: !prefs.sound }); const b = $('[data-do=sound]'); b.setAttribute('aria-pressed', prefs.sound); b.innerHTML = ic(prefs.sound ? 'sound' : 'mute'); knock(prefs.sound, 'go'); }, menu: () => sheet(`<h2>${GAMES[M.kind]}</h2><button class="btn" data-do="flip2">${ic('flip')}翻面</button><button class="btn" data-do="exportnow">${ic('out')}匯出到目前為止的棋譜</button><button class="btn" data-do="shut">關閉</button>`), flip2: () => { shut(); DO.flip(); }, exportnow: () => exportRec(M.record()),
  first: () => go(0), prev: () => go(R.i - 1), next: () => go(R.i + 1), jump: (d) => go(+d.v), auto: () => { if (timer) halt(); else { if (R.i >= R.rec.moves.length) go(0); timer = setInterval(() => go(R.i + 1), 1200); } view(); }, export: () => exportRec(R.rec),
  fork: () => { halt(); setup(R.rec.kind, { rec: R.rec, back: R.back, opts: R.rec.opts, moves: R.rec.moves.slice(0, R.i) }); }, fkind: (d) => famousList(d.v), open: (d) => { const r = ui.list[+d.v], k = ui.fkind; replay(r, k ? () => famousList(k) : mineList); },
  import: () => sheet('<h2>匯入棋譜</h2><p>圍棋用 SGF，象棋和西洋棋用 PGN。象棋也可以直接貼「炮二平五」這種寫法。</p><textarea id="in" aria-label="貼上棋譜" placeholder="把棋譜貼在這裡"></textarea><input id="infile" type="file" accept=".sgf,.pgn,.txt" aria-label="選檔案"><p id="inerr" role="alert"></p><div class="row"><button class="btn go" data-do="doimport">匯入</button><button class="btn" data-do="shut">取消</button></div>'),
  doimport: () => { try { const r = read($('#in').value); const rec = { ...r, id: newId(), at: Date.now() }; keep(rec); replay(rec, mineList); } catch (e) { $('#inerr').textContent = e.message; } }, copy: async () => { try { await navigator.clipboard.writeText(ui.text); toast('複製好了'); } catch { $('#out').select(); toast('請長按選取的文字來複製'); } },
  file: async () => { const { name, dl } = ui.file; try { if (dl) await dl.save({ filename: name, data: ui.text }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ui.text], { type: 'text/plain' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } } catch { toast('沒有存成檔案，可以改用複製'); } }, theme: (d) => { setPrefs({ theme: d.v }); dress(); looks(); },
};
function dress() { T = THEMES[prefs.theme] || (prefs.theme = 'sanguo', THEMES.sanguo); document.documentElement.className = 'theme-' + prefs.theme; }
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-do]'); if (b && !b.disabled) DO[b.dataset.do]?.(b.dataset); else if (e.target.classList?.contains('sheet')) shut(); });
document.addEventListener('change', async (e) => { if (e.target.id === 'infile' && e.target.files[0]) { const b = await e.target.files[0].arrayBuffer(); let t = new TextDecoder('utf-8').decode(b); if (t.includes('\uFFFD')) try { t = new TextDecoder('gb18030').decode(b); } catch { /* keep the first reading */ } $('#in').value = t; } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && layer.innerHTML) return shut(); if (screen === 'replay' && !layer.innerHTML) { if (e.key === 'ArrowRight') go(R.i + 1); else if (e.key === 'ArrowLeft') go(R.i - 1); } });
export const debug = { get match() { return M; }, get replay() { return R; }, get board() { return board; }, movers, prefs: () => prefs };
async function start(old) { dress(); try { await loadFish(); } catch (e) { app.innerHTML = '<p class="boot">棋盤沒有載入成功，請重新整理再試一次。</p>'; console.error(e); return; } if (old?.now) save('now', old.now); if (old?.playing && load('now', null)) DO.resume(); else home(); }
window.claude?.hot?.snapshot?.(() => ({ now: load('now', null), playing: screen === 'play' }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
