/* 小孩在小鎮上看到的：別人的頭像、對話泡泡、對話窗。只放在小鎮那一頁；練習頁不載入這個檔，所以做題時不會有聊天。
   TownChat({ layer, dock, send, me, pos, av, face, room, spot, seen }) → { up(), got(msg), moved(x, y), hide(), stop() }
     layer  蓋在地圖上的一層（position: relative 或 absolute）。座標 0 到 1000，左上角是 0,0
     dock   放聊天按鈕和對話窗的地方（position: relative，和畫面一樣大）
     send(物件) → 送到伺服器（MATH_LOGIN_API.send，k 是 'ch'），沒連上回 false
     me     { name }；pos() 現在的位置 { x, y }；av() 頭像的代號
     face(人, 'body' | 'head') → 頭像的 SVG 文字。人：{ n 名字, c 顏色 0–5, v 頭像代號 }；TownChat.look(人.v) 換回積分那邊的 look
     pic(代號 f) → 頭像照片（data: 網址），還沒拿到或沒有就是空的；拿到以後叫 pics()
     room(代號) → 那一間門口的位置 { x, y }
     seen   { get(), set(物件) } 記住看過規則沒有、看到哪一句；沒給就只記這一次
     peers  3D 小鎮給的 handle.peers（town-3d/INTERFACE.md 第 6 節）。給了就由 3D 畫別人和泡泡，不用 layer、face 的全身、room、me_
     stage  自己的頭像也由這裡畫：true（試看頁用）。小鎮自己畫主角的話不用給
     back() 切到別的 App 再回來時叫；沒給就當成回到小鎮
     onShow(高度) 對話窗打開（幾像素高）或關上（0）時叫，小鎮可以把地圖往上移
     me_    主角的元素（stage 不是 true 時），泡泡會放在它上面 */
function TownChat(o) {
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const send = m => o.send(Object.assign({ k: 'ch' }, m));
  let mem = {}; const seen = o.seen || { get: () => mem, set: x => { mem = x; } }, keep = x => seen.set(Object.assign({}, seen.get(), x));
  let on = false, set = {}, ppl = {}, msgs = [], me = 0, open = false, unread = 0, mute = 0, wait = null, timer = 0;

  /* ---- 地圖上的人 ---- */
  const P3 = o.peers || null, people = el('div', 'tc tc-ppl'); if (!P3) o.layer.append(people);
  const one = q => ({ id: q.p, n: q.n, c: q.c, look: TownChat.look(q.v), pic: o.pic ? o.pic(q.f) : '', x: q.x, y: q.y, in: q.r === 'town' ? null : q.r });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function put(p, x, y, walk) {
    const e = p.el, d = p.x == null ? 0 : dist(p, { x, y }), ms = walk ? Math.min(6000, Math.max(300, d * 6)) : 0;
    e.style.transition = ms ? 'left ' + ms + 'ms linear, top ' + ms + 'ms linear' : 'none'; if (p.x != null && Math.abs(x - p.x) > 4) e.classList.toggle('left', x < p.x);
    e.style.left = x / 10 + '%'; e.style.top = y / 10 + '%'; e.style.zIndex = 10 + Math.round(y); p.x = x; p.y = y;
    clearTimeout(p.w); e.classList.toggle('walk', ms > 0); if (ms) p.w = setTimeout(() => e.classList.remove('walk'), ms); return ms;
  }
  function draw(p) {
    if (P3) { const q = ppl[p.p] || (ppl[p.p] = {}); Object.assign(q, { p: p.p, n: p.n, c: p.c, v: p.v, f: p.f, r: p.r }); if (p.x != null) { q.x = p.x; q.y = p.y; } if (q.up || Object.values(ppl).filter(z => z.up).length < 20) { q.up = 1; P3.put(one(q)); } return; }
    let q = ppl[p.p]; if (!q) { q = ppl[p.p] = { el: el('div', 'tc-p') }; people.append(q.el); }
    Object.assign(q, { p: p.p, n: p.n, c: p.c, v: p.v }); const inside = p.r !== 'town', was = q.r; q.r = p.r;
    q.el.classList.toggle('in', inside); q.el.innerHTML = '<div class="tc-b"></div><div class="tc-f">' + o.face(p, inside ? 'head' : 'body') + '</div><div class="tc-n">' + esc(p.n) + '</div>';
    if (inside) rooms(); else { put(q, p.x, p.y, was === 'town' && q.x != null); if (was && was !== 'town') rooms(); }
  }
  function rooms() {                                              // 在屋子裡練習的人：頭排在門口旁邊
    const by = {}; Object.values(ppl).filter(p => p.r && p.r !== 'town').forEach(p => (by[p.r] || (by[p.r] = [])).push(p));
    for (const r in by) by[r].forEach((p, i) => { const d = o.room(r); if (d) put(p, Math.min(970, d.x + 62 + i * 58), d.y - 6, false); });
  }
  function gone(id) { const p = ppl[id]; if (!p) return; if (P3) { delete ppl[id]; if (p.up) { P3.drop(id); const q = Object.values(ppl).find(z => !z.up); if (q) { q.up = 1; P3.put(one(q)); } } return; } clearTimeout(p.w); clearTimeout(p.t); p.el.remove(); delete ppl[id]; if (p.r !== 'town') rooms(); }
  function clear() { Object.keys(ppl).forEach(gone); }
  function bubble(m) {                                            // 頭上的泡泡：貼圖，或前十四個字
    if (P3) { const c = Array.from(m.x); if (m.p === me || (ppl[m.p] && ppl[m.p].up)) P3.say(m.p === me ? 'me' : m.p, m.k === 's' ? { svg: TownChat.sticker(m.x) } : { t: c.slice(0, 14).join('') + (c.length > 14 ? '…' : '') }, 5000); return; }
    const p = m.p === me ? mine : ppl[m.p]; if (!p) return; const b = p.el.querySelector('.tc-b'); if (!b) return; const c = Array.from(m.x);
    b.className = 'tc-b on' + (m.k === 's' ? ' s' : ''); b.innerHTML = m.k === 's' ? TownChat.sticker(m.x) : esc(c.slice(0, 14).join('') + (c.length > 14 ? '…' : '')); clearTimeout(p.t); p.t = setTimeout(() => { b.className = 'tc-b'; }, 5000);
  }
  let mine = null;
  if (o.stage) { mine = { el: el('div', 'tc-p me', '<div class="tc-b"></div><div class="tc-f">' + o.face(o.me, 'body') + '</div><div class="tc-n">' + esc(o.me.n) + '</div>') }; people.append(mine.el); const q = o.pos(); put(mine, q.x, q.y, false); } else if (o.me_) { o.me_.append(el('div', 'tc-b')); mine = { el: o.me_ }; }

  /* ---- 對話窗 ---- */
  const I = TownChat.icons, dock = el('div', 'tc tc-dock');
  dock.innerHTML = '<button type="button" class="tc-open" hidden>' + I.chat + '<span>聊天</span><i hidden></i></button>'
    + '<section class="tc-win" role="dialog" aria-label="聊天" hidden><header><span class="tc-eye">' + I.eye + '大人看得到每一句</span><button type="button" class="tc-help">' + I.hand + '告訴大人</button><button type="button" class="tc-x" aria-label="關上聊天">' + I.x + '</button></header>'
    + '<div class="tc-list" role="log" aria-live="polite" tabindex="0" aria-label="大家說的話"></div>'
    + '<div class="tc-low"><div class="tc-quick" role="group" aria-label="一按就說">' + Object.entries(TownChat.phrases).map(x => '<button type="button" data-q="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>'
    + '<div class="tc-tray" role="group" aria-label="貼圖" hidden>' + Object.entries(TownChat.stickers).map(x => '<button type="button" data-s="' + x[0] + '" aria-label="貼圖：' + x[1] + '">' + TownChat.sticker(x[0]) + '</button>').join('') + '</div>'
    + '<form><button type="button" class="tc-st" aria-expanded="false" aria-label="貼圖">' + I.smile + '</button><input id="tcSay" type="text" maxlength="40" autocomplete="off" enterkeyhint="send" placeholder="說句話" aria-label="說句話"><button class="tc-go" aria-label="送出">' + I.send + '</button></form>'
    + '<p class="tc-mute" hidden></p></div><div class="tc-card" hidden></div></section>';
  o.dock.append(dock);
  const $ = s => dock.querySelector(s), win = $('.tc-win'), btn = $('.tc-open'), list = $('.tc-list'), input = $('input'), card = $('.tc-card'), tray = $('.tc-tray');
  const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const row = (m, i) => {
    const my = m.p === me, first = !i || msgs[i - 1].p !== m.p || m.note || msgs[i - 1].note;
    if (m.note) return '<p class="tc-note">' + (m.icon ? I[m.icon] : '') + esc(m.note) + '</p>';
    const b = m.k === 's' ? '<span class="tc-stk">' + TownChat.sticker(m.x) + '</span>' : '<span class="tc-say">' + esc(m.x) + '</span>';
    return '<div class="tc-m' + (my ? ' my' : '') + (first ? ' first' : '') + '">' + (my ? b : '<span class="tc-h">' + (first ? o.face(m, 'head') : '') + '</span><div>' + (first ? '<b>' + esc(m.n) + '</b>' : '') + '<button type="button" class="tc-pick" data-i="' + m.i + '" aria-label="' + esc(m.n + '：' + (m.k === 's' ? '貼圖' : m.x)) + '，按一下告訴大人">' + b + '</button></div>') + '</div>';
  };
  function paint(stay) {
    const end = !stay || list.scrollHeight - list.scrollTop - list.clientHeight < 80; list.innerHTML = msgs.length ? msgs.map(row).join('') : '<p class="tc-note">還沒有人說話，先打個招呼吧</p>'; if (end) list.scrollTop = list.scrollHeight;
  }
  function badge() { const i = btn.querySelector('i'); i.hidden = !unread; i.textContent = unread > 9 ? '9+' : unread; btn.setAttribute('aria-label', '聊天' + (unread ? '，' + unread + ' 句還沒看' : '')); }
  const last = () => msgs.reduce((a, m) => (m.i > a ? m.i : a), 0);
  function show(x) {
    open = x && set.chat; win.hidden = !open; btn.hidden = !set.chat || open; dock.classList.toggle('open', open); if (o.onShow) o.onShow(open ? win.offsetHeight : 0); if (!open) { closeCard(); tray.hidden = true; $('.tc-st').setAttribute('aria-expanded', 'false'); return; }
    unread = 0; badge(); keep({ last: last() }); paint(); if (!seen.get().rules) rules(); else if (innerWidth > 860) input.focus();
  }
  function lock() {                                               // 禁言、只能用現成的句子
    const t = Date.now(), shut = mute > t; $('form').hidden = shut; $('.tc-quick').hidden = shut; if (shut) tray.hidden = true; const m = $('.tc-mute'); m.hidden = !shut; if (shut) m.innerHTML = I.moon + (mute > t + 2 * 864e5 ? '先休息，不能說話' : '先休息，' + hm(mute) + ' 再聊');
    input.hidden = !set.type; $('.tc-go').hidden = !set.type; $('form').classList.toggle('only', !set.type); clearTimeout(timer); if (shut && mute - t < 864e5) timer = setTimeout(lock, mute - t + 500);
  }
  function note(text, icon) { msgs.push({ i: 0, p: 0, note: text, icon }); if (open) paint(); }
  function closeCard() { card.hidden = true; card.innerHTML = ''; win.classList.remove('dim'); }
  function openCard(html) { card.innerHTML = '<div>' + html + '</div>'; card.hidden = false; win.classList.add('dim'); const b = card.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  function rules() { openCard('<ul class="tc-rules"><li>' + I.eye + '<b>大人看得到</b>每一句話</li><li>' + I.home + '<b>不要說</b>電話、地址、學校</li><li>' + I.heart + '<b>好好說話</b>不罵人</li></ul><button type="button" class="tc-ok" data-c="rules">知道了</button>'); }
  let about = 0;
  function help(i) {
    about = i || 0; const m = msgs.find(x => x.i === about);
    openCard('<h3>告訴大人</h3>' + (m ? '<p class="tc-q">' + esc(m.n) + '：' + (m.k === 's' ? '（貼圖）' : esc(m.x)) + '</p>' : '') + '<div class="tc-why">' + [['mean', 'angry', '有人罵人'], ['info', 'home', '有人問我家在哪'], ['scared', 'scared', '我覺得怕怕的'], ['other', 'dots', '別的事']].map(x => '<button type="button" data-w="' + x[0] + '">' + I[x[1]] + x[2] + '</button>').join('') + '</div><button type="button" class="tc-no" data-c="close">沒事</button>');
  }
  const lines = '<p class="tc-tel"><b>1925</b>安心專線</p><p class="tc-tel"><b>113</b>保護專線</p><p>整天都有人接。</p>';
  const NO = { bad: ['換個說法，好好說話', 'heart'], info: ['電話、地址、學校、密碼不要說', 'home'], link: ['連結和帳號不能傳', 'home'], out: ['這件事先問爸媽', 'hand'], long: ['太長了，短一點'], fast: ['說太快了，等一下再說'], day: ['今天說很多了，明天再聊'], type: ['現在只能用貼圖，和上面的句子'], off: ['聊天關起來了'], net: ['還沒連上，等一下再按'] };

  /* ---- 按鈕 ---- */
  const say = m => { if (!send(Object.assign({ o: 'say' }, m))) note(...NO.net); };
  dock.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b === btn) show(true); else if (b.classList.contains('tc-x')) show(false); else if (b.classList.contains('tc-help')) help(0); else if (b.classList.contains('tc-pick')) help(+d.i);
    else if (b.classList.contains('tc-st')) { tray.hidden = !tray.hidden; b.setAttribute('aria-expanded', String(!tray.hidden)); if (open) list.scrollTop = list.scrollHeight; }
    else if (d.s) { say({ s: d.s }); tray.hidden = true; $('.tc-st').setAttribute('aria-expanded', 'false'); } else if (d.q) say({ q: d.q });
    else if (d.w) { if (send({ o: 'tell', w: d.w, i: about })) openCard('<h3>正在告訴大人…</h3>'); else { closeCard(); note(...NO.net); } }
    else if (d.c === 'rules') { keep({ rules: 1 }); closeCard(); } else if (d.c === 'close') closeCard();
  });
  dock.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; wait = t; say({ t }); });
  dock.addEventListener('keydown', e => { if (e.key !== 'Escape' || !open) return; if (!card.hidden && seen.get().rules) closeCard(); else if (card.hidden) { show(false); btn.focus(); } });
  /* 手機的鍵盤蓋住下半部時，把對話窗往上推 */
  const vv = window.visualViewport, fit = () => { const k = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; dock.style.setProperty('--kb', (k > 80 ? k : 0) + 'px'); if (open) list.scrollTop = list.scrollHeight; };
  if (vv) vv.addEventListener('resize', fit);

  /* ---- 伺服器傳來的 ---- */
  function enter() { const p = o.pos(); send({ o: 'in', x: Math.round(p.x), y: Math.round(p.y), v: o.av ? o.av() : '' }); }
  const GOT = {
    town(m) {
      on = m.on; if (!m.on) { clear(); set = {}; msgs = []; show(false); btn.hidden = true; return; }
      set = { chat: m.chat, type: m.type }; me = m.me; mute = m.mute; const keepIds = {}; m.ppl.forEach(p => { keepIds[p.p] = 1; draw(p); }); Object.keys(ppl).forEach(p => { if (!keepIds[p]) gone(p); });
      msgs = m.msgs; const l = seen.get().last || 0; unread = msgs.filter(x => x.i > l && x.p !== me).length; badge(); if (!set.chat && open) show(false); btn.hidden = !set.chat || open; lock(); if (open) { unread = 0; badge(); paint(); }
    },
    again() { enter(); },
    p(m) { if (!on) return; if (m.p.p !== me) draw(m.p); const old = msgs.filter(x => x.p === m.p.p && (x.f || '') !== (m.p.f || '')); if (old.length) { old.forEach(x => { x.f = m.p.f; }); if (open) paint(true); } },
    go(m) { const p = ppl[m.p]; if (!p || p.r !== 'town') return; if (P3) { p.x = m.x; p.y = m.y; if (p.up) P3.put(one(p)); } else put(p, m.x, m.y, true); },
    gone(m) { gone(m.p); },
    ppl(m) { const k = {}; m.ppl.forEach(p => { k[p.p] = 1; const q = ppl[p.p]; if (!q || q.r !== p.r || q.n !== p.n || q.v !== p.v || (q.f || '') !== (p.f || '')) draw(p); }); Object.keys(ppl).forEach(p => { if (!k[p]) gone(p); }); },
    say(m) {
      msgs.push(m.m); if (msgs.length > 120) msgs = msgs.slice(-100); bubble(m.m); if (m.m.p === me) { if (m.m.k === 't' && wait != null) { input.value = ''; wait = null; } } else if (!open) { unread++; badge(); }
      if (open) { keep({ last: m.m.i }); paint(m.m.p !== me); }
    },
    del(m) { msgs = msgs.filter(x => x.i !== m.i); if (open) paint(true); },
    mute(m) { mute = m.t; lock(); },
    no(m) { wait = null; if (m.w === 'mute') { mute = m.t; return lock(); } if (m.w === 'sad') { input.value = ''; return openCard('<h3>' + I.heart + '你還好嗎？</h3><p>現在就去跟爸媽或老師說。</p>' + lines + '<button type="button" class="tc-ok" data-c="close">好</button>'); } const x = NO[m.w] || ['沒有送出去']; note(x[0], x[1] || 'dots'); },
    care() { openCard('<h3>' + I.heart + '有人打你嗎？</h3><p>跟你相信的大人說，像老師。</p>' + lines + '<button type="button" class="tc-ok" data-c="close">好</button>'); },
    told() { openCard('<h3>' + I.hand + '告訴大人了</h3><p>他們晚一點才看得到。<br>很急的話，先找身邊的大人。</p><button type="button" class="tc-ok" data-c="close">好</button>'); },
  };
  const beat = setInterval(() => { if (on && !document.hidden && Object.keys(ppl).length) send({ o: 'who' }); }, 60000);
  const vis = () => { if (document.hidden) send({ o: 'out' }); else if (o.back) o.back(); else enter(); }; document.addEventListener('visibilitychange', vis);
  return {
    up: enter, got(m) { if (m.o && Object.prototype.hasOwnProperty.call(GOT, m.o)) GOT[m.o](m); else if (m.on === false || m.on === true) enter(); },
    moved(x, y) { let ms = 0; if (o.stage) ms = put(mine, x, y, true); send({ o: 'go', x: Math.round(x), y: Math.round(y) }); return ms; },
    pics() { if (P3) Object.values(ppl).forEach(q => { if (q.up && q.f) P3.put(one(q)); }); if (open) paint(true); },   // 有照片拿到了
    hide() { show(false); }, isOpen: () => open,
    stop() { clearInterval(beat); clearTimeout(timer); document.removeEventListener('visibilitychange', vis); if (vv) vv.removeEventListener('resize', fit); people.remove(); dock.remove(); try { clear(); } catch (e) { ppl = {}; /* 3D 已經拆掉了 */ } },
  };
}
/* 積分那邊的頭像 look（{ b, c, h, w, p, r }）和伺服器收的代號互換：av: () => TownChat.code(W.get().look) */
TownChat.code = l => (l && l.b ? ['b', 'c', 'h', 'w', 'p', 'r'].filter(k => l[k] != null && l[k] !== '').map(k => k + l[k]).join('-') : '');
TownChat.look = v => { const l = {}; String(v || '').split('-').forEach(x => { const k = x[0], y = x.slice(1); if (y && 'bchwpr'.includes(k)) l[k] = k === 'c' ? +y || 0 : y; }); return l.b ? l : null; };
TownChat.phrases = { p1: '你好！', p2: '一起練習', p3: '加油！', p4: '這題好難', p5: '我做完了', p6: '好厲害', p7: '等一下回來', p8: '掰掰' };
TownChat.stickers = { hi: '你好', good: '讚', go: '加油', hard: '好難', haha: '哈哈', thx: '謝謝', sorry: '對不起', bye: '掰掰' };
{ const s = (d, f) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="' + (f || 'none') + '" stroke="' + (f ? 'none' : 'currentColor') + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  TownChat.icons = {
    chat: s('<path d="M4 5h16v11h-8l-5 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>'), eye: s('<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>'),
    hand: s('<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V13V9a1.5 1.5 0 0 1 3 0v6c0 4-2.6 6-6 6-3 0-4.4-1.2-5.8-3.6L4.3 13.500a1.500 1.500 0 0 1 2.700-1.300z"/>'), x: s('<path d="M6 6l12 12M18 6L6 18"/>'), smile: s('<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.700 2.400 2.500 4 2.500s3-.8 4-2.500M9 9.500h.01M15 9.500h.01"/>'),
    send: s('<path d="M3 11.500L21 3l-6 18-3.500-7.500z"/><path d="M11.500 13.500L21 3"/>'), home: s('<path d="M4 11l8-7 8 7v9h-5v-5H9v5H4z"/>'), heart: s('<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z"/>'), moon: s('<path d="M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z"/>'),
    angry: s('<circle cx="12" cy="12" r="9"/><path d="M7.500 8.500l3 1.500M16.500 8.500l-3 1.500M8.500 16.500c1-1.300 2.200-1.900 3.500-1.900s2.500.6 3.500 1.900M9.500 11.500h.01M14.500 11.500h.01"/>'), scared: s('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="16" r="1.700"/><path d="M9 10.500h.01M15 10.500h.01M7.500 7.500l2-1M16.500 7.500l-2-1"/>'), dots: s('<path d="M6 12h.01M12 12h.01M18 12h.01"/>'),
  }; }
/* 貼圖：練功房自己的橡皮擦。身體一樣，換表情和手 */
TownChat.sticker = (() => {
  const line = '#4a2b28', eye = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="3" ry="4" fill="' + line + '"/>', st = (d, w) => '<path d="' + d + '" fill="none" stroke="' + line + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>', arm = d => '<path d="' + d + '" fill="none" stroke="#f2a191" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
  const dots = eye(41, 40) + eye(59, 40), happy = st('M36 41q5-6 10 0M54 41q5-6 10 0'), cheek = '<circle cx="34" cy="48" r="4" fill="#ef8878"/><circle cx="66" cy="48" r="4" fill="#ef8878"/>', drop = (x, y) => '<path d="M' + x + ' ' + y + 'q-6 9 0 12q6-3 0-12z" fill="#6fb6e8"/>';
  const F = {
    hi: [arm('M74 56Q88 48 86 30') + arm('M26 58Q16 66 18 74'), dots + cheek + '<path d="M43 48q7 11 14 0z" fill="' + line + '"/>', st('M92 22l5-6M96 32h6', 3)],
    good: [arm('M74 58q12 0 12-14') + arm('M26 58Q16 66 18 74'), eye(41, 40) + st('M54 41q5-6 10 0') + cheek + st('M43 49q7 6 14 0'), '<path d="M80 44v-14q5-4 7 2v6h8q3 3 1 12l-3 5H80z" fill="#f7b9ac" stroke="' + line + '" stroke-width="2.5" stroke-linejoin="round"/>'],
    go: [arm('M74 56Q90 44 84 24') + arm('M26 56Q10 44 16 24'), st('M35 33l10 4M65 33l-10 4') + dots + '<path d="M42 49h16v5q-8 5-16 0z" fill="' + line + '"/>', '<path d="M24 25l52-5v7l-52 5z" fill="#f3c74f"/>'],
    hard: [arm('M74 60Q84 50 70 40') + arm('M26 60Q14 66 16 76'), st('M36 36l9 4-9 4M64 36l-9 4 9 4', 2.8) + st('M42 53q4-5 8 0t8 0'), drop(28, 16) + st('M84 14q8-6 10 2 0 5-6 7v5M88 36h.01', 3.4)],
    haha: [arm('M74 58Q88 62 84 74') + arm('M26 58Q12 62 16 74'), happy + '<path d="M39 46h22q-1 14-11 14t-11-14z" fill="' + line + '"/><path d="M44 57q6-5 12 0-6 4-12 0z" fill="#ef6f5e"/>', drop(27, 38) + drop(73, 38)],
    thx: [arm('M74 60Q72 70 58 70') + arm('M26 60Q28 70 42 70'), happy + cheek + st('M44 49q6 5 12 0'), '<path d="M50 84S34 74 34 65a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 9-16 19-16 19z" fill="#e2574c"/>'],
    sorry: [arm('M74 60Q74 74 62 76') + arm('M26 60Q26 74 38 76'), st('M35 36q5-4 9-3M65 36q-5-4-9-3') + st('M37 43h8M55 43h8') + st('M44 54q6-5 12 0'), drop(78, 20)],
    bye: [arm('M26 56Q12 48 14 30') + arm('M74 58Q84 66 82 74'), happy + cheek + st('M44 49q6 5 12 0'), '<path d="M90 26a10 10 0 1 1-12-13 8 8 0 0 0 12 13z" fill="#f3c74f"/>' + st('M6 24l-3-6M2 34h-5', 3)],
  };
  return id => { const f = F[id]; if (!f) return ''; const tilt = id === 'sorry' ? 14 : id === 'hard' ? -7 : id === 'go' ? 0 : 5;
    return '<svg viewBox="-6 0 112 104" aria-hidden="true"><ellipse cx="50" cy="98" rx="28" ry="4" fill="#000" opacity=".13"/>' + f[0] + '<g transform="rotate(' + tilt + ' 50 90)"><path d="M26 28q0-10 10-10h28q10 0 10 10v34H26z" fill="#f7b9ac"/><path d="M66 18q8 1 8 10v34h-9z" fill="#ec9a8b"/><path d="M26 62h48v26q0 7-7 7H33q-7 0-7-7z" fill="#2f6aa3"/><path d="M65 62h9v26q0 7-7 7h-2z" fill="#245584"/><path d="M26 70h48v7H26z" fill="#fff"/>' + f[1] + '</g>' + f[2] + '</svg>'; };
})();
