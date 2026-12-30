/* 小鎮的規則：誰看得到誰、說話、告訴大人、管理者和家長看得到什麼。
   不碰資料庫也不碰網路：資料經過 db（db-sql.js 或試用版的 db-mem.js），連線和帳號經過 host。所以伺服器和試用版跑的是同一份規則。

   host：
     now()                 現在（毫秒）
     sockets()             [[連線, 附在連線上的資料], …]，只要登入過的；資料裡 a 是小孩的帳號編號
     keep(連線, 資料)       把資料存回連線（Durable Object 睡著也留著）
     alive(連線, 資料)      真的還連著
     send(連線, 物件)
     kid(id)               { id, name, c } 或 null（停用的、家長帳號，都給 null）
     kids()                全部小孩的帳號
     photo(id)             大家看得到的頭像照片的代號，沒有就是空的（可以不給）
     can(id)               聊天打開了沒有（家長開的和管理者關的，由登入那一邊管）
       kid 和 can 問得很頻繁，這裡會記十秒；帳號或開關有變時要叫 gate(id)，馬上生效
     set(), setSet(物件)    小鎮的設定
     note(代碼, 名字, 說明)  記進管理記錄

   一個開關管兩件事：聊天關著的帳號，在小鎮上看不到別人，別人也看不到他。 */
import { check, hideNum } from './filter.js';

export const STICKERS = { hi: '你好', good: '讚', go: '加油', hard: '好難', haha: '哈哈', thx: '謝謝', sorry: '對不起', bye: '掰掰' };
export const PHRASES = { p1: '你好！', p2: '一起練習', p3: '加油！', p4: '這題好難', p5: '我做完了', p6: '好厲害', p7: '等一下回來', p8: '掰掰' };
export const ROOMS = ['math', 'chi', 'eng', 'imc', 'wego', 'typing', 'board', 'sci', 'shop', 'book', 'home'];   // 在哪一間裡面。小鎮上是 'town'
export const TELL = ['mean', 'info', 'scared', 'other'];
export const KEEP = [7, 14, 30, 60, 90];
export const LIMIT = { len: 40, day: 300, all: 3000, tells: 5, move: 300 };                // 一句幾個字、一個人一天幾句、全部一天幾句（保護免費方案的額度，免得連登入都壞）、一小時告訴幾次、走路最快幾毫秒一次
const MIN = 6e4, HOUR = 36e5, DAY = 864e5, FOREVER = 9e15, PAGE = 40;
const SET0 = { see: true, chat: true, type: true, keep: 30 };
const int = (x, lo, hi) => (typeof x === 'number' && isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : lo);
const line = s => Array.from(String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u2028-\u202e\u2060\ufeff]/g, ' ').replace(/\s+/g, ' ').trim());
const AV = /^[a-z0-9._-]{1,80}$/i, has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const today = t => Math.floor((t + 8 * HOUR) / DAY);                                      // 台北的日期

export class Social {
  constructor(host, db) { this.host = host; this.db = db; this.mem = {}; this.swept = 0; this.memo = {}; this.cfg = null; this.memoAt = 0; }
  fresh() { const t = this.host.now(); if (t - this.memoAt > 10000) { this.memo = {}; this.cfg = null; this.memoAt = t; } }
  know(id) { this.fresh(); return this.memo[id] || (this.memo[id] = { a: this.host.kid(id), can: !!this.host.can(id), f: (this.host.photo && this.host.photo(id)) || '' }); }
  pic(id) { const f = this.know(id).f; return f ? { f } : {}; }
  acct(id) { return this.know(id).a; }
  set() { this.fresh(); return this.cfg || (this.cfg = { ...SET0, ...this.host.set() }); }
  row(id) { return this.db.kid(id) || this.db.addKid(id); }
  open(id) { return this.know(id).can && !!this.acct(id) && this.set().see; }
  nameOf(a, r) { return (r && r.nick) || a.name; }
  m(id) { return this.mem[id] || (this.mem[id] = { say: [], move: 0, last: '', same: 0 }); }

  /* ---- 小鎮上有誰 ---- */
  here() {                                                       // 帳號 → 最近動過的那一條連線。在小鎮上的優先，其次才是在練習頁的
    const o = {};
    for (const [s, at] of this.host.sockets()) { if (!at.p || !this.host.alive(s, at)) continue; const x = o[at.a], v = (at.p.r === 'town' ? FOREVER : 0) + at.p.t; if (!x || v > x.v) o[at.a] = { v, p: at.p }; }
    return o;
  }
  face(id, p) { const a = this.acct(id), r = this.row(id); return { p: r.pid, n: this.nameOf(a, r), c: a.c | 0, v: r.av || '', ...this.pic(id), r: p.r, ...(p.r === 'town' ? { x: p.x, y: p.y } : {}) }; }
  others(id) { const h = this.here(); return Object.keys(h).filter(x => x !== id && this.open(x)).map(x => this.face(x, h[x].p)); }
  tell(o, not) { for (const [s, at] of this.host.sockets()) if (s !== not && at.p && at.p.r === 'town' && this.open(at.a)) this.host.send(s, o); }   // 只送給人在小鎮上、而且開著的；練習頁收不到
  place(id, not) {                                               // 這個人現在在哪，告訴小鎮上的人；順便記他什麼時候看得到聊天室（家長看對話用）
    const h = this.here()[id], r = this.row(id), ok = !!h && this.open(id);
    if (!ok || h.p.r !== 'town') this.db.sawEnd(id, this.host.now());
    if (ok) this.tell({ o: 'p', p: this.face(id, h.p) }, not); else this.tell({ o: 'gone', p: r.pid }, not);
  }
  sweep() {                                                      // 突然斷網的連線：沒有人說再見，過一陣子才知道
    const t = this.host.now(); if (t - this.swept < 20000) return; this.swept = t;
    for (const [s, at] of this.host.sockets()) if (at.p && !this.host.alive(s, at)) { delete at.p; this.host.keep(s, at); this.place(at.a); }
  }
  left(id) { if (this.db.kid(id)) this.place(id); }                                                   // 那一條連線已經不在 sockets() 裡了
  again() { for (const [s, at] of this.host.sockets()) if (at.p && at.p.r === 'town') this.host.send(s, { o: 'again' }); }   // 開關變了：叫每個人重新進一次小鎮
  gate(id) {                                                     // 帳號、名字、聊天開關有變
    this.memo = {}; if (!this.db.kid(id)) return;
    if (!this.open(id)) for (const [s, at] of this.host.sockets()) if (at.a === id && at.p && at.p.r === 'town') this.host.send(s, { o: 'town', on: false });
    this.place(id); this.again();
  }
  forget(id) { this.db.forget(id); delete this.mem[id]; this.memo = {}; this.again(); }                // 刪除帳號
  prune() { this.db.prune(this.host.now() - this.set().keep * DAY); }                                  // 每天一次：過期的對話刪掉；處理好的「告訴大人」同樣留這麼多天

  /* ---- 小孩的連線傳來的：{ o: 'in' | 'room' | 'go' | 'av' | 'out' | 'who' | 'say' | 'tell', … } ---- */
  message(s, at, j) { if (j && typeof j === 'object' && has(KID, j.o) && this.acct(at.a)) KID[j.o].call(this, s, at, j); }
  hello(s, at) {
    const id = at.a, set = this.set(), t = this.host.now(); if (!this.open(id)) return this.host.send(s, { o: 'town', on: false });
    const r = this.row(id), ms = set.chat ? this.db.recent(t - DAY, 30) : []; if (set.chat) this.db.sawStart(id, ms.length ? ms[0].i : t);
    this.host.send(s, { o: 'town', on: true, me: r.pid, chat: set.chat, type: set.type, mute: r.mute > t ? r.mute : 0, ppl: this.others(id), msgs: ms.map(m => this.pub(m)) });
  }
  pub(m) { const a = this.acct(m.a), r = this.db.kid(m.a); return { i: m.i, p: r ? r.pid : 0, n: a ? this.nameOf(a, r) : '', c: a ? a.c | 0 : 0, v: (r && r.av) || '', ...(a ? this.pic(m.a) : {}), k: m.k, x: m.x }; }
  say(s, at, j) {
    const id = at.a, t = this.host.now(), set = this.set(), no = (w, o) => this.host.send(s, { o: 'no', w, ...o });
    if (!at.p || at.p.r !== 'town' || !set.chat || !this.open(id)) return no('off');
    const r = this.row(id); if (r.mute > t) return no('mute', { t: r.mute });
    const m = this.m(id); m.say = m.say.filter(x => t - x.t < 5 * MIN);
    if (m.say.filter(x => t - x.t < 10000).length >= 4 || m.say.filter(x => t - x.t < MIN).length >= 12) return no('fast');
    const d = today(t), n = r.day === d ? r.n : 0; if (n >= LIMIT.day || this.db.todayAll(d) >= LIMIT.all) return no('day');
    let k = j.s ? 's' : j.q ? 'q' : 't', x = '';
    if (k === 's') { if (!has(STICKERS, j.s)) return; x = j.s; }
    else if (k === 'q') { if (!has(PHRASES, j.q)) return; x = PHRASES[j.q]; }
    else { if (typeof j.t !== 'string') return; if (!set.type) return no('type'); const c = line(j.t); if (!c.length) return; if (c.length > LIMIT.len) return no('long'); x = c.join(''); }
    m.same = k + x === m.last ? m.same + 1 : 0; m.last = k + x; if (m.same >= 3) return no('fast');
    const v = k === 't' ? check(x, m.say.filter(y => y.k === 't' && y.ok).map(y => y.x)) : { w: '' };
    m.say.push({ t, k, x, ok: !v.w }); this.db.count(id, d, n + 1);
    const i = this.db.addMsg({ a: id, k, x: v.w === 'info' ? hideNum(x) : x, st: v.w ? 1 : 0, w: v.w || v.f || '' });
    if (v.w) { no(v.w); if (v.w === 'sad') this.report(id, 'sad', i); return; }
    this.tell({ o: 'say', m: this.pub({ i, a: id, k, x }) });
    if (v.f === 'care') { this.report(id, 'care', i); this.host.send(s, { o: 'care' }); }
  }
  report(id, w, i) {                                              // 連同前後幾句抄一份下來，之後對話過期、被刪，這一份還在，直到處理好
    const near = this.db.around(i || FOREVER, 4, 2).filter(m => m.st !== 1 || m.a === id).map(m => ({ i: m.i, n: this.pub(m).n, me: m.a === id ? 1 : 0, k: m.k, x: m.x, st: m.st, ...(m.w === 'care' ? { h: 1 } : {}) }));
    this.db.addTell({ a: id, w, m: i || 0, snap: JSON.stringify(near), hid: w === 'care' ? 1 : 0 });
  }
  told(x) { const a = this.acct(x.a); return { i: x.i, a: x.a, name: a ? a.name : '', w: x.w, m: x.m, snap: JSON.parse(x.snap), done: x.done, hid: x.hid }; }

  /* ---- 管理者 ---- */
  admin(op, b) { return has(ADM, op) ? ADM[op].call(this, b) || {} : null; }
  /* ---- 管這個小孩的人（家長，或管理者自己家的） ---- */
  carer(op, id, b) { return has(CARE, op) ? CARE[op].call(this, id, b) || {} : null; }
}

const KID = {
  in(s, at, j) {                                                  // 進到小鎮
    if (AV.test(j.v || '') && j.v !== this.row(at.a).av) this.db.kidSet(at.a, { av: j.v });
    at.p = { r: 'town', x: int(j.x, 0, 1000), y: int(j.y, 0, 1000), t: this.host.now() }; this.host.keep(s, at);
    this.sweep(); this.hello(s, at); if (this.open(at.a)) this.place(at.a, s);
  },
  room(s, at, j) { if (!ROOMS.includes(j.r)) return; at.p = { r: j.r, t: this.host.now() }; this.host.keep(s, at); if (this.open(at.a)) this.place(at.a, s); },   // 練習頁一打開說一聲在哪一間，之後什麼都不收
  go(s, at, j) {
    const t = this.host.now(), m = this.m(at.a); if (!at.p || at.p.r !== 'town' || t - m.move < LIMIT.move) return; m.move = t;
    at.p = { r: 'town', x: int(j.x, 0, 1000), y: int(j.y, 0, 1000), t }; this.host.keep(s, at);
    if (this.open(at.a)) this.tell({ o: 'go', p: this.row(at.a).pid, x: at.p.x, y: at.p.y }, s);
  },
  av(s, at, j) { const m = this.m(at.a), t = this.host.now(); if (!AV.test(j.v || '') || j.v === this.row(at.a).av || t - (m.av || 0) < 2000) return; m.av = t; this.db.kidSet(at.a, { av: j.v }); if (this.open(at.a)) this.place(at.a, s); },
  out(s, at) { if (!at.p) return; delete at.p; this.host.keep(s, at); this.place(at.a, s); },
  who(s, at) { if (!at.p || at.p.r !== 'town' || !this.open(at.a)) return; this.sweep(); this.host.send(s, { o: 'ppl', ppl: this.others(at.a) }); },
  say(s, at, j) { this.say(s, at, j); },
  tell(s, at, j) {                                                // 告訴大人。被禁言的時候也能用
    if (!TELL.includes(j.w) || !this.know(at.a).can) return;
    if (this.db.tellsSince(at.a, this.host.now() - HOUR) < LIMIT.tells) this.report(at.a, j.w, this.db.has(j.i) ? j.i : 0);   // 太多次：一樣跟他說收到了，但不再多記
    this.host.send(s, { o: 'told' });
  },
};

const ADM = {
  state() {
    const h = this.here(), t = this.host.now(), d = today(t);
    return { now: t, set: this.set(), town: Object.keys(h).filter(x => this.open(x)), tells: this.db.tells(false).map(x => this.told(x)),
      kids: this.host.kids().map(a => { const r = this.db.kid(a.id) || {}; return { id: a.id, name: a.name, c: a.c | 0, can: this.know(a.id).can, nick: r.nick || '', mute: r.mute > t ? r.mute : 0, n: r.day === d ? r.n : 0 }; }) };
  },
  log(b) {                                                        // 全部看得到。who：某個人；only：'x' 擋下的、'f' 有標記的
    const rows = this.db.list({ who: b.who ? String(b.who) : '', only: b.only === 'x' || b.only === 'f' ? b.only : '', before: +b.before || FOREVER, n: PAGE + 1 });
    return { rows: rows.slice(0, PAGE).map(m => ({ ...this.pub(m), a: m.a, st: m.st, w: m.w })), more: rows.length > PAGE };
  },
  mute(b) {
    const a = this.acct(String(b.id)); if (!a) return { err: 'gone' }; const m = b.mins === -1 ? FOREVER : b.mins > 0 ? this.host.now() + Math.min(+b.mins, 43200) * MIN : 0;
    this.row(a.id); this.db.kidSet(a.id, { mute: m }); for (const [s, at] of this.host.sockets()) if (at.a === a.id && at.p && at.p.r === 'town') this.host.send(s, { o: 'mute', t: m });
    this.host.note(m ? 'chmute' : 'chunmute', a.name, '');
  },
  nick(b) { const a = this.acct(String(b.id)); if (!a) return { err: 'gone' }; const n = line(b.nick); if (n.length > 8) return { err: 'nick' }; this.row(a.id); this.db.kidSet(a.id, { nick: n.join('') }); this.place(a.id); this.again(); this.host.note('chnick', a.name, n.join('')); },
  del(b) {                                                        // 第一次：小孩和家長那邊拿掉，管理頁還看得到。hard：這裡也刪掉
    const m = this.db.msg(+b.i); if (!m) return; if (b.hard) this.db.delMsg(m.i); else if (m.st === 0) this.db.msgSet(m.i, 2); else return;
    this.tell({ o: 'del', i: m.i }); if (!b.hard) this.host.note('chdel', (this.acct(m.a) || { name: '' }).name, '');
  },
  told(b) { if (b.done) this.db.tellDone(+b.i, this.host.now()); return { tells: this.db.tells(!!b.old).map(x => this.told(x)) }; },
  set(b) {
    const s = this.set(), n = {}; for (const k of ['see', 'chat', 'type']) if (typeof b[k] === 'boolean') n[k] = b[k]; if (KEEP.includes(b.keep)) n.keep = b.keep;
    if (!Object.keys(n).length) return; this.host.setSet({ ...s, ...n }); this.cfg = null; if (n.keep) this.prune();
    if ('see' in n || 'chat' in n || 'type' in n) { if (n.see === false || n.chat === false) this.db.sawEndAll(this.host.now()); this.again(); }
    const T = { see: '看到彼此', chat: '對話窗', type: '打字' }; this.host.note('chset', '', Object.keys(n).map(k => (k === 'keep' ? '對話留 ' + n.keep + ' 天' : T[k] + (n[k] ? '打開' : '關掉'))).join('、'));
  },
};

/* 管這個小孩的人看得到的，和他小孩看得到的一樣多：小孩人在小鎮上的那段時間，大家說的話（加上他一進來就看得到的那幾句）。
   他自己被擋下的話也看得到。管理者拿掉的，只留「拿掉了」。
   小孩說「有人打他」這類的話（care）不在這裡，只給管理者先看過：打他的人可能就是看這一頁的人。 */
const CARE = {
  said(id, b) {
    const rows = this.db.seen(id, +b.before || FOREVER, PAGE + 1);
    return { rows: rows.slice(0, PAGE).map(m => { const p = this.pub(m), me = m.a === id; const hid = m.st === 2 && !me, x = hid ? '' : m.x; return { ...p, a: me ? id : p.p, t: m.i, x, m: hid ? '（管理者拿掉了）' : (m.st === 1 ? '（沒有送出去）' : '') + (m.k === 's' ? '（貼圖）' + (STICKERS[x] || '') : x), me: me ? 1 : 0, st: m.st, w: m.st === 1 ? m.w : '' }; }), more: rows.length > PAGE };
  },
  care(id) {
    const s = this.set(), t = this.host.now(), r = this.db.kid(id) || {}; return { now: t, set: { see: s.see, chat: s.chat, type: s.type, keep: s.keep }, mute: r.mute > t ? r.mute : 0, n: r.day === today(t) ? r.n : 0,
      tells: this.db.tells(false, id).map(x => { const o = this.told(x); o.snap = o.snap.filter(m => !m.h); return o; }) };
  },
};
