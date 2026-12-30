/* 所有資料都在這一個 Durable Object 裡：一次只處理一件事，所以兩台裝置同時存，也是一件一件合起來，不會互相蓋掉。
   只用它自己的 SQLite，不用 D1 或別的服務。 */
import { DurableObject } from 'cloudflare:workers';
import { isObj, num0, mergeDoc } from './merge.js';
import * as pz from './pz/prizes.js';                             // 換獎品，從 prizes/ 抄來的（tools/build.py 會抄）
import * as av from './av/avatar.js';                             // 頭像照片，從 avatar/ 抄來的
import * as ch from './ch/social.js';                             // 小鎮看到彼此和聊天，從 social/ 抄來的

/* 另外寫的功能（獎品、聊天）都照 README「你們的程式怎麼接進來」的樣子，掛在這裡就好 */
const MODS = [pz, ch, av];
const modOf = (part, op) => { for (const m of MODS) if (m[part] && Object.prototype.hasOwnProperty.call(m[part], op)) return m[part][op]; return null; };

const MIN = 6e4, DAYMS = 864e5, enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const PBKDF2 = 100000;                                          // Workers 最多只給 100,000 次
async function stretch(pw, salt, rounds) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: +rounds || PBKDF2 }, k, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const cleanName = s => Array.from(String(s == null ? '' : s).normalize('NFKC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u2028-\u202e]/g, '').replace(/\s+/g, ' ').trim());
const nameKey = s => cleanName(s).join('').toLowerCase();
/* IPv6 每一家分到的是一整段（/64），裝置會一直換後半段，所以用前半段來擋 */
function ipKey(ip) {
  if (!ip.includes(':')) return ip;
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip); if (v4) return v4[1];
  const [a, b] = ip.split('::'), x = a.split(':').filter(Boolean), y = (b || '').split(':').filter(Boolean);
  while (x.length + y.length < 8) x.push('0');
  return x.concat(y).slice(0, 4).map(h => h.replace(/^0+(?=.)/, '').toLowerCase()).join(':') + '::/64';
}
const okIp = s => typeof s === 'string' && (/^(\d{1,3}\.){3}\d{1,3}$/.test(s) || /^(?=.*:)[0-9a-f:]{2,45}(\/64)?$/i.test(s));
const AREAS = ['learn', 'typing', 'boardgames'], KEEP = [30, 60, 90, 180, 365], MAXA = 200, MAXKIDS = 8;
const ME = '*';                                                  // 管理者自己也是家長：kin 裡 p 寫 '*'
const DOC = 15e5, PICS = 300, TOTAL = 3e7;                      // 一份記錄、一個人的圖、一個人全部的上限

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.busy = {};
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`
        CREATE TABLE IF NOT EXISTS accts (id TEXT PRIMARY KEY, name TEXT NOT NULL, nk TEXT NOT NULL UNIQUE, c INTEGER, active INTEGER, t INTEGER, pw TEXT, seen INTEGER DEFAULT 0, last TEXT);
        CREATE TABLE IF NOT EXISTS sess (h TEXT PRIMARY KEY, a TEXT, t INTEGER, seen INTEGER);
        CREATE INDEX IF NOT EXISTS sess_a ON sess (a);
        CREATE TABLE IF NOT EXISTS log (i INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, k TEXT, who TEXT, name TEXT, dev TEXT, br TEXT, ip TEXT, isp TEXT, city TEXT, n INTEGER DEFAULT 1, x TEXT);
        CREATE INDEX IF NOT EXISTS log_who ON log (who, i);
        CREATE TABLE IF NOT EXISTS docs (a TEXT, k TEXT, v INTEGER, d TEXT, r INTEGER, t INTEGER, PRIMARY KEY (a, k));
        CREATE TABLE IF NOT EXISTS act (a TEXT, day TEXT, p TEXT, n INTEGER, k INTEGER, s INTEGER, PRIMARY KEY (a, day, p));
        CREATE TABLE IF NOT EXISTS blocks (ip TEXT PRIMARY KEY, t INTEGER);
        CREATE TABLE IF NOT EXISTS fails (k TEXT PRIMARY KEY, n INTEGER, t INTEGER, until INTEGER);
        CREATE TABLE IF NOT EXISTS conf (k TEXT PRIMARY KEY, v TEXT);
        CREATE TABLE IF NOT EXISTS kin (p TEXT, k TEXT, t INTEGER, PRIMARY KEY (p, k));
        CREATE INDEX IF NOT EXISTS kin_k ON kin (k);`);
      if (!this.conf('salt')) { this.setConf('salt', rand(16)); this.setConf('pass', rand(32)); }
      /* 2026-12-28 放上去的第一版沒有家長：補欄位，原本開好的帳號都是小孩，先當成管理者家裡的 */
      const has = new Set(this.all('PRAGMA table_info(accts)').map(x => x.name));
      if (!has.has('r')) { this.sql.exec("ALTER TABLE accts ADD COLUMN r TEXT NOT NULL DEFAULT 'kid'"); this.sql.exec("INSERT OR IGNORE INTO kin SELECT '*', id, t FROM accts"); }
      for (const [k, d] of [['chat', 'INTEGER NOT NULL DEFAULT 0'], ['chatx', 'INTEGER NOT NULL DEFAULT 0'], ['chatby', "TEXT NOT NULL DEFAULT ''"]]) if (!has.has(k)) this.sql.exec('ALTER TABLE accts ADD COLUMN ' + k + ' ' + d);
      for (const m of MODS) if (m.TABLES) this.sql.exec(m.TABLES);
      if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + DAYMS);
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));   // 回 pong 不用叫醒這裡
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  conf(k) { const r = this.one('SELECT v FROM conf WHERE k = ?', k); return r ? r.v : null; }
  setConf(k, v) { this.sql.exec('INSERT INTO conf VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, String(v)); }
  passKey() { return this.conf('pass'); }

  /* ---- 給獎品、聊天用的 ---- */
  doc(id, k) { const d = this.one('SELECT d FROM docs WHERE a = ? AND k = ?', id, k); return d ? JSON.parse(d.d) : null; }
  docs(id) { return this.all('SELECT k FROM docs WHERE a = ?', id).map(x => x.k); }
  tell(id, o) { const t = JSON.stringify(o); let n = 0; this.sockets().forEach(([s, at]) => { if (at.a === id) { try { s.send(t); n++; } catch (e) { /* 已經斷了 */ } } }); return n; }
  carers(id) { return this.all('SELECT p FROM kin WHERE k = ? ORDER BY t', id).map(x => x.p); }          // 管這個小孩的人，'*' 是管理者
  canChat(id) { const a = this.one('SELECT active, chat, chatx FROM accts WHERE id = ?', id); return !!a && !!a.active && !!a.chat && !a.chatx; }
  note(k, a, x) { this.log(k, {}, a, x); }
  kid(id) { return this.one("SELECT id, name, c, active, chat, chatx, chatby FROM accts WHERE id = ? AND r = 'kid'", String(id || '')); }
  kidList(x) { return (Array.isArray(x) ? [...new Set(x)] : []).slice(0, MAXKIDS).map(k => this.kid(k)).filter(Boolean); }
  link(p, ks) {                                                                                       // 這個家長的小孩改成這幾個
    const was = this.all('SELECT k FROM kin WHERE p = ?', p).map(x => x.k), now = ks.map(k => k.id);
    this.ctx.storage.transactionSync(() => { was.filter(k => !now.includes(k)).forEach(k => this.sql.exec('DELETE FROM kin WHERE p = ? AND k = ?', p, k)); now.filter(k => !was.includes(k)).forEach(k => this.sql.exec('INSERT INTO kin VALUES (?, ?, ?)', p, k, Date.now())); });
    was.filter(k => !now.includes(k)).forEach(k => this.recheck(k));
  }
  /* 誰管哪個小孩變了：打開聊天的那個人不再管他，聊天就關掉，等現在管他的人自己打開 */
  recheck(id) { const a = this.kid(id); if (a && a.chat && !this.carers(id).includes(a.chatby)) { this.sql.exec("UPDATE accts SET chat = 0, chatby = '' WHERE id = ?", id); this.chatNow(id); } if (a) av.recheck(this, id); }
  photo(id) { return av.photo(this, id); }                                                               // 大家看得到的那一張照片的代號，小鎮和聊天用
  setChat(a, on, by) { this.sql.exec('UPDATE accts SET chat = ?, chatby = ? WHERE id = ?', on ? 1 : 0, on ? by : '', a.id); this.chatNow(a.id); }
  chatNow(id) { this.gates(id); this.tell(id, { k: 'ch', on: this.canChat(id) }); }                                  // 小孩人已經在小鎮那一頁：馬上進去或收起來
  gates(id) { for (const m of MODS) if (m.gate) m.gate(this, id); }                                       // 聊天開關、名字、停用有變：小鎮上馬上生效
  needs() { const n = JSON.parse(this.conf('need') || '{}'), o = {}; AREAS.forEach(a => { o[a] = n[a] !== false; }); return o; }
  keep() { return +(this.conf('keep') || 90); }

  /* ---- 登入記錄 ---- */
  /* 同一個人、同一個 IP 連著打錯，十分鐘內記成一筆「打錯 n 次」 */
  log(k, w, acct, x) {
    const t = Date.now(), who = acct ? acct.id : '', last = /^(no|none|off|admno|ipno|lock)$/.test(k) ? this.one('SELECT i, t FROM log WHERE k = ? AND who = ? AND ip = ? ORDER BY i DESC LIMIT 1', k, who, w.ip) : null;
    if (last && t - last.t < 10 * MIN) this.sql.exec('UPDATE log SET n = n + 1 WHERE i = ?', last.i);
    else this.sql.exec('INSERT INTO log (t, k, who, name, dev, br, ip, isp, city, x) VALUES (?,?,?,?,?,?,?,?,?,?)', t, k, who, acct ? acct.name : '', w.dev || '', w.br || '', w.ip || '', w.isp || '', w.city || '', x || '');
    if (acct && (k === 'in' || k === 'back')) this.sql.exec('UPDATE accts SET last = ? WHERE id = ?', JSON.stringify({ t, dev: w.dev, br: w.br, ip: w.ip, isp: w.isp, city: w.city }), acct.id);
  }
  did(k, x) { this.log('a:' + k, {}, null, x); }
  prune() {
    const cut = Date.now() - this.keep() * DAYMS;
    this.sql.exec('DELETE FROM log WHERE t < ?', cut);
    this.sql.exec('DELETE FROM log WHERE i <= (SELECT MAX(i) FROM log) - 50000');
    this.sql.exec("UPDATE accts SET last = NULL WHERE last IS NOT NULL AND CAST(json_extract(last, '$.t') AS INTEGER) < ?", cut);
    this.sql.exec('DELETE FROM sess WHERE seen < ?', Date.now() - 180 * DAYMS);
    this.sql.exec('DELETE FROM fails WHERE t < ? AND until < ?', Date.now() - DAYMS, Date.now());
    for (const m of MODS) if (m.prune) m.prune(this, Date.now());
  }
  async alarm() { this.prune(); await this.ctx.storage.setAlarm(Date.now() + DAYMS); }

  /* ---- 錯太多次：5 次鎖 15 分鐘，之後每多錯 5 次加倍，最久一天 ---- */
  locked(k) { const f = this.one('SELECT until FROM fails WHERE k = ?', k), m = f ? f.until - Date.now() : 0; return m > 0 ? Math.ceil(m / MIN) : 0; }
  miss(k, per, base) {
    const f = this.one('SELECT n, t FROM fails WHERE k = ?', k), t = Date.now(), n = (f && t - f.t < DAYMS ? f.n : 0) + 1, hit = n % per === 0;
    this.sql.exec('INSERT INTO fails VALUES (?,?,?,?) ON CONFLICT (k) DO UPDATE SET n = excluded.n, t = excluded.t, until = excluded.until', k, n, t, hit ? t + Math.min(DAYMS, base * MIN * 2 ** (n / per - 1)) : 0);
    return hit;
  }
  hitClear(k) { this.sql.exec('DELETE FROM fails WHERE k = ?', k); }

  /* ---- 學生 ---- */
  blocked(ip) { return !!this.one('SELECT 1 AS x FROM blocks WHERE ip = ?', ipKey(ip)); }
  async who(token, w) {
    if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return { err: 'out' };
    return this.whoH(await sha(token), w);
  }
  whoH(h, w) {
    const s = this.one('SELECT * FROM sess WHERE h = ?', h), a = s && this.one('SELECT id, name, c, active, r FROM accts WHERE id = ?', s.a);
    if (!a) return { err: 'out' };
    if (!a.active) return { err: 'off' };
    if (this.blocked(w.ip)) return { err: 'ip' };
    const t = Date.now();
    if (t - s.seen > 30 * MIN) this.log('back', w, a);                    // 隔了半小時以上再打開：記一筆「回來練習」
    if (t - s.seen > MIN) { this.sql.exec('UPDATE sess SET seen = ? WHERE h = ?', t, h); this.sql.exec('UPDATE accts SET seen = ? WHERE id = ?', t, a.id); }
    return { a, h };
  }
  me(a) { return { id: a.id, name: a.name, c: a.c }; }
  async student(b, w, ck) {
    const base = { need: this.needs(), keep: this.keep() };
    if (b.op === 'in') return this.signIn(b, w, base);
    const token = b.t === 'cookie' ? ck : b.t;
    if (b.op === 'hello' && !token) return this.blocked(w.ip) ? { err: 'ip', ...base } : base;
    const r = await this.who(token, w);
    if (r.err || r.a.r !== 'kid') return { err: r.err || 'out', ...base };
    const id = r.a.id;
    if (b.op === 'hello') return { me: this.me(r.a), ...base };
    if (b.op === 'bye') { this.sql.exec('DELETE FROM sess WHERE h = ?', r.h); this.kick(x => x.h === r.h, 'out'); return {}; }
    if (b.op === 'list') { const v = {}; this.all('SELECT k, v FROM docs WHERE a = ?', id).forEach(x => { v[x.k] = x.v; }); return { v }; }
    const f = modOf('kid', b.op); if (f) return (await f(this, this.me(r.a), b)) || {};
    if (typeof b.k !== 'string' || b.k.length > 40) return { err: 'no' };
    const d = this.one('SELECT v, d FROM docs WHERE a = ? AND k = ?', id, b.k);
    if (b.op === 'get') return !d ? { v: 0 } : b.v === d.v ? { v: d.v, same: true } : { v: d.v, d: JSON.parse(d.d) };
    if (b.op === 'del') { if (/^pic\./.test(b.k)) this.sql.exec('DELETE FROM docs WHERE a = ? AND k = ?', id, b.k); return {}; }
    if (b.op === 'put') return this.put(id, b, d);
    return { err: 'no' };
  }
  put(id, b, d) {
    const m = mergeDoc(b.k, d ? JSON.parse(d.d) : null, b.d); if (!m) return { err: 'no' };
    const [doc, ch] = m; let v = d ? d.v : 0;
    if (ch) {
      const text = JSON.stringify(doc), pic = b.k.startsWith('pic.');
      if (text.length > DOC) return { err: 'big' };
      const u = this.one('SELECT SUM(LENGTH(d)) AS n, SUM(k LIKE ?) AS p FROM docs WHERE a = ?', 'pic.%', id);
      if ((u.n || 0) - (d ? d.d.length : 0) + text.length > TOTAL || (pic && !d && u.p >= PICS)) return { err: 'big' };
      v++; let r = 0;
      if (b.k.startsWith('r.')) {
        for (const q in doc.q) if (doc.q[q].ok) r++;
        const p = b.k.slice(2), was = {}; this.all('SELECT day, n, k, s FROM act WHERE a = ? AND p = ?', id, p).forEach(x => { was[x.day] = x; });
        for (const day in isObj(b.d.days) ? b.d.days : {}) { const x = doc.days[day], y = was[day]; if (x && !(y && y.n === x.n && y.k === x.k && y.s === x.s)) this.sql.exec('INSERT INTO act VALUES (?,?,?,?,?,?) ON CONFLICT (a, day, p) DO UPDATE SET n = excluded.n, k = excluded.k, s = excluded.s', id, day, p, x.n, x.k, x.s); }
      } else if (b.k === 'typing') for (const q in doc.st) if (doc.st[q].s > 0) r++;
      this.sql.exec('INSERT INTO docs VALUES (?,?,?,?,?,?) ON CONFLICT (a, k) DO UPDATE SET v = excluded.v, d = excluded.d, r = excluded.r, t = excluded.t', id, b.k, v, text, r, Date.now());
    }
    return b.b === (d ? d.v : 0) ? { v } : { v, d: doc };                  // 送來的人手上不是最新的：把合好的整份還給他
  }
  /* 算密碼要一點時間：同一個名字或 IP 一次最多算兩個，免得有人一次丟幾百個，在鎖住之前全部試完 */
  async oneByOne(k, f) { if ((this.busy[k] || 0) >= 2) return { err: 'lock', mins: 1 }; this.busy[k] = (this.busy[k] || 0) + 1; try { return await f(); } finally { if (!--this.busy[k]) delete this.busy[k]; } }
  async signIn(b, w, base, role) { const r = await this.oneByOne('i' + ipKey(w.ip), () => this.oneByOne('n' + nameKey(b.name), () => this.signIn1(b, w, base, role || 'kid'))); return r.need ? r : { ...r, ...base }; }
  async signIn1(b, w, base, role) {
    if (this.blocked(w.ip)) { this.log('ipno', w); return { err: 'ip', ...base }; }
    const nk = nameKey(b.name), pw = typeof b.pw === 'string' ? b.pw.slice(0, 200) : '', fk = 'n:' + await sha(nk + this.conf('salt')), ik = 'i:' + ipKey(w.ip);
    if (!nk || !pw) return { err: 'bad', ...base };
    const mins = this.locked(fk) || this.locked(ik); if (mins) return { err: 'lock', mins, ...base };
    const a0 = this.one('SELECT id, pw FROM accts WHERE nk = ?', nk), [rounds, salt, hash] = a0 ? a0.pw.split('$') : [PBKDF2, '0', '0'.repeat(64)];   // 次數和雜湊存在一起，以後要改次數，舊密碼照樣能用
    const got = await stretch(pw, salt, rounds);                                    // 沒有這個帳號也照樣算一次，時間一樣長
    const a = a0 && this.one('SELECT id, name, c, active, pw, r FROM accts WHERE id = ?', a0.id);
    if (!a || a.pw !== a0.pw || !same(got, hash)) {
      this.log(a ? 'no' : 'none', w, a); const hit = this.miss(fk, 5, 15); this.miss(ik, 30, 60);
      if (hit) { if (a) this.log('lock', w, a); return { err: 'lock', mins: this.locked(fk), ...base }; }
      return { err: 'bad', ...base };
    }
    if (!a.active) { this.log('off', w, a); return { err: 'off', ...base }; }
    this.hitClear(fk);
    if (a.r !== role) return { err: a.r, ...base };                                   // 密碼對，但是走錯地方：'par' 家長到練功房登入，'kid' 小孩到家長頁登入
    const t = rand(32), now = Date.now();
    this.sql.exec('INSERT INTO sess VALUES (?,?,?,?)', await sha(t), a.id, now, now);
    this.sql.exec('DELETE FROM sess WHERE a = ? AND h NOT IN (SELECT h FROM sess WHERE a = ? ORDER BY seen DESC LIMIT 20)', a.id, a.id);
    this.sql.exec('UPDATE accts SET seen = ? WHERE id = ?', now, a.id); this.log('in', w, a);
    return { t, me: this.me(a), ...base };
  }

  /* ---- 開著頁面的連線：踢人時馬上通知 ---- */
  async fetch(req) {
    const w = JSON.parse(decodeURIComponent(req.headers.get('x-where') || '%7B%7D')), ck = req.headers.get('x-ml') || '';
    if (this.ctx.getWebSockets().length > 2000) return new Response('', { status: 503 });
    const [c, s] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(s);
    s.serializeAttachment({ w, ck: ck ? await sha(ck) : '' });
    return new Response(null, { status: 101, webSocket: c });
  }
  async webSocketMessage(s, m) {
    const at = s.deserializeAttachment() || {}; let j = null; try { j = typeof m === 'string' && m.length < 2000 ? JSON.parse(m) : null; } catch (e) { /* 看不懂就關掉 */ }
    if (!isObj(j)) return s.close(4000, 'no');
    if (at.a) {                                                                        // 已經登入的連線：聊天、走路
      const g = MODS.find(x => x.onMsg && x.KIND === j.k), a = g && this.one("SELECT id, name, c FROM accts WHERE id = ? AND active = 1 AND r = 'kid'", at.a);
      return a ? g.onMsg(this, s, this.me(a), j) : g ? undefined : s.close(4000, 'no');
    }
    const r = j.t === 'cookie' ? (at.ck ? this.whoH(at.ck, at.w) : { err: 'out' }) : await this.who(j.t, at.w);
    if (!r.err && r.a.r !== 'kid') r.err = 'out';
    if (r.err) { s.send(JSON.stringify({ k: 'bye', why: r.err })); return s.close(4001, r.err); }
    s.serializeAttachment({ a: r.a.id, h: r.h, ip: ipKey(at.w.ip || ''), t: Date.now() }); s.send('{"k":"ok"}');
    for (const g of MODS) if (g.onJoin) g.onJoin(this, s, this.me(r.a));
  }
  webSocketClose(s) { this.left(s); }
  webSocketError(s) { this.left(s); }
  left(s) { const at = s.deserializeAttachment() || {}; if (!at.a) return; this.sql.exec('UPDATE accts SET seen = ? WHERE id = ?', Date.now(), at.a); for (const g of MODS) if (g.onLeave) g.onLeave(this, s, at.a); }
  sockets() { return this.ctx.getWebSockets().filter(s => s.readyState === 1).map(s => [s, s.deserializeAttachment() || {}]).filter(x => x[1].a); }
  /* 真的還在線上：網頁每 30 秒會 ping 一次。突然斷網的連線會留一陣子，不能算 */
  alive(s, at) { const p = this.ctx.getWebSocketAutoResponseTimestamp(s); return Date.now() - Math.max(p ? +p : 0, at.t || 0) < 100000; }
  kick(test, why) { let n = 0; this.sockets().forEach(([s, at]) => { if (test(at)) { n++; try { s.send(JSON.stringify({ k: 'bye', why })); s.close(4001, why); } catch (e) { /* 已經斷了 */ } this.left(s); } }); return n; }

  /* ---- 管理者 ---- */
  async tag() { return (await sha('admin|' + this.conf('salt') + '|' + this.env.ADMIN_PASSWORD)).slice(0, 32); }
  admin(b, w, ck) { return b.op === 'login' ? this.oneByOne('a' + ipKey(w.ip), () => this.admin1(b, w, ck)) : this.admin1(b, w, ck); }
  async admin1(b, w, ck) {
    const pw = this.env.ADMIN_PASSWORD;
    if (typeof pw !== 'string' || Array.from(pw).length < 10) { await stretch('0', '0'); return { err: 'setup' }; }   // 還沒設密碼時算一次：看得到這個畫面，就知道這個方案算得動密碼
    if (b.op === 'login') {
      const k = 'a:' + ipKey(w.ip), mins = this.locked(k); if (mins) return { err: 'lock', mins };
      const salt = this.conf('salt');
      if (!same(await sha(salt + String(b.pw || '')), await sha(salt + pw))) { this.log('admno', w); return this.miss(k, 5, 15) ? { err: 'lock', mins: this.locked(k) } : { err: 'pw' }; }
      this.hitClear(k); const t = rand(32); this.log('adm', w);
      this.sql.exec('INSERT INTO sess VALUES (?,?,?,?)', await sha(t), '*' + await this.tag(), Date.now(), Date.now());
      return { t };
    }
    const h = /^[0-9a-f]{64}$/.test(ck || '') ? await sha(ck) : '', s = h && this.one('SELECT a, seen FROM sess WHERE h = ?', h);
    if (!s || s.a !== '*' + await this.tag() || Date.now() - s.seen > 30 * DAYMS) return { err: 'auth' };
    if (Date.now() - s.seen > 10 * MIN) this.sql.exec('UPDATE sess SET seen = ? WHERE h = ?', Date.now(), h);
    const f = Object.prototype.hasOwnProperty.call(OPS, b.op) ? OPS[b.op] : null; if (!f) return this.more(b, { id: ME, name: '管理者' });
    let a = null;
    if (NEEDA[b.op]) { a = this.one('SELECT * FROM accts WHERE id = ?', String(b.id)); if (!a) return { err: 'gone' }; }
    return (await f.call(this, b, w, a, h)) || {};
  }
  /* 獎品、聊天的動作。管小孩的：管理者只能管自己家的，家長只能管自己的 */
  async more(b, by) {
    const g = by.id === ME && modOf('admin', b.op); if (g) return (await g(this, b)) || {};
    const f = modOf('carer', b.op); if (!f) return { err: 'no' };
    const a = this.kid(b.id); if (!a || (by.id !== ME && !this.carers(a.id).includes(by.id))) return { err: 'gone' };
    if (!this.carers(a.id).includes(by.id)) return { err: 'par' };
    return (await f(this, a, b, by)) || {};
  }

  /* ---- 家長 ---- */
  async parent(b, w, ck) {
    if (b.op === 'login') return this.signIn(b, w, {}, 'par');
    const r = await this.who(ck, w); if (r.err || r.a.r !== 'par') return { err: r.err === 'off' || r.err === 'ip' ? r.err : 'auth' };
    if (b.op === 'bye') { this.sql.exec('DELETE FROM sess WHERE h = ?', r.h); return {}; }
    const f = Object.prototype.hasOwnProperty.call(PAR, b.op) ? PAR[b.op] : null; if (!f) return this.more(b, { id: r.a.id, name: r.a.name });
    let a = null; if (b.op !== 'state') { a = this.kid(b.id); if (!a || !this.carers(a.id).includes(r.a.id)) return { err: 'gone' }; }
    return (await f.call(this, b, r.a, a)) || {};
  }
  /* 一個小孩練了什麼。管理頁和家長頁都用 */
  pages(id) {
    const pages = [];
    this.all("SELECT k, d, r FROM docs WHERE a = ? AND (k LIKE 'r.%' OR k = 'typing') ORDER BY t DESC", id).forEach(x => {
      if (x.k === 'typing') { if (x.r) pages.push({ p: 'typing', right: x.r, units: [] }); return; }
      const d = JSON.parse(x.d), u = {}, at = id => u[id] || (u[id] = [id, 0, 0, 0, 0]);
      for (const q in d.q) { const e = d.q[q], y = at(q.replace(/-[^-]*$/, '')); if (e.ok) y[1]++; if (e.w) y[2]++; if (e.l > y[4]) y[4] = e.l; }
      for (const id in d.un) { const y = at(id); y[3] = d.un[id].s; if (d.un[id].l > y[4]) y[4] = d.un[id].l; }
      const units = Object.values(u); if (units.length) pages.push({ p: x.k.slice(2), right: x.r, units });
    });
    return pages;
  }
  /* 這一週每天新答對幾題、一共答對幾題。logs：把「有登入但沒作答」的日子也算進來（只給管理者，家長看不到登入） */
  week(now, tz, logs) {
    const wk = {}, right = {}, cell = (id, d) => { const x = wk[id] || (wk[id] = {}); return x[d] || (x[d] = { k: 0, s: 0 }); };
    if (logs) this.all("SELECT who, t FROM log WHERE t > ? AND k IN ('in', 'back')", now - 8 * DAYMS).forEach(x => cell(x.who, new Date(x.t + tz).toISOString().slice(0, 10)));
    this.all('SELECT a, day, SUM(n) AS n, SUM(k) AS k, SUM(s) AS s FROM act WHERE day >= ? GROUP BY a, day', new Date(now + tz - 7 * DAYMS).toISOString().slice(0, 10)).forEach(x => { if (!x.n && !x.k && !x.s) return; const c = cell(x.a, x.day); c.k = x.k; c.s = x.s; });
    this.all("SELECT a, SUM(r) AS r FROM docs WHERE k LIKE 'r.%' GROUP BY a").forEach(x => { right[x.a] = x.r; });
    return { wk, right };
  }
}
const tzOf = b => Math.max(-840, Math.min(840, +b.tz || 0)) * MIN;
/* 家長的動作。給出去的東西一樣一樣寫明，不要整筆帳號丟出去：家長看不到 IP、裝置、登入時間、在不在線上 */
const PAR = {
  state(b, me) {
    const now = Date.now(), { wk, right } = this.week(now, tzOf(b), false);
    const accts = this.all("SELECT a.id, a.name, a.c, a.active, a.chat, a.chatx FROM kin JOIN accts a ON a.id = kin.k WHERE kin.p = ? AND a.r = 'kid' ORDER BY a.t", me.id)
      .map(a => ({ id: a.id, name: a.name, c: a.c, r: 'kid', on: !!a.active, wk: wk[a.id] || {}, right: right[a.id] || 0, par: [], chat: !!a.chat, chatx: !!a.chatx, av: av.brief(this, a.id), pz: pz.brief(this, a.id), tells: ch.carer['ch.care'](this, a, {}).tells.length }));
    return { now, me: { name: me.name }, accts, set: { keep: this.keep() } };
  },
  acct(b, me, a) { return { pages: this.pages(a.id), pz: pz.carer['pz.list'](this, a, b, me) }; },
  chat(b, me, a) { if (b.on && a.chatx) return { err: 'shut' }; this.setChat(a, !!b.on, me.id); this.note('p:chat', me, a.name + (b.on ? '，打開' : '，關掉')); },
};

const NEEDA = { acct: 1, pw: 1, name: 1, on: 1, out: 1, unlock: 1, del: 1, kin: 1, mine: 1, chat: 1, chatx: 1 };
const okPw = p => typeof p === 'string' && Array.from(p.trim()).length >= 6 && p.length <= 64;
const hashPw = async p => { const s = rand(16); return PBKDF2 + '$' + s + '$' + await stretch(p, s); };
const fk = async (S, name) => 'n:' + await sha(nameKey(name) + S.conf('salt'));
const OPS = {
  bye(b, w, a, h) { this.sql.exec('DELETE FROM sess WHERE h = ?', h); },
  async state(b) {
    const now = Date.now(), live = {}, kin = {}, { wk, right } = this.week(now, tzOf(b), true);
    this.sockets().filter(x => this.alive(...x)).forEach(([, at]) => { live[at.a] = (live[at.a] || 0) + 1; });
    this.all('SELECT p, k FROM kin ORDER BY t').forEach(x => { (kin['p' + x.p] || (kin['p' + x.p] = [])).push(x.k); (kin['k' + x.k] || (kin['k' + x.k] = [])).push(x.p); });
    const accts = [];
    for (const a of this.all('SELECT id, name, c, active, t, seen, last, r, chat, chatx FROM accts ORDER BY t')) {
      const f = this.one('SELECT until FROM fails WHERE k = ?', await fk(this, a.name)), o = { id: a.id, name: a.name, c: a.c, r: a.r, on: !!a.active, t: a.t, seen: live[a.id] ? now : a.seen, last: a.last ? JSON.parse(a.last) : null, lock: f ? f.until : 0 };
      if (a.r === 'par') o.kids = kin['p' + a.id] || [];
      else { const c = kin['k' + a.id] || []; Object.assign(o, { live: live[a.id] || 0, wk: wk[a.id] || {}, right: right[a.id] || 0, mine: c.includes(ME), par: c.filter(p => p !== ME), chat: !!a.chat, chatx: !!a.chatx, av: av.brief(this, a.id), pz: c.includes(ME) ? pz.brief(this, a.id) : { can: 0, ask: 0 } }); }
      accts.push(o);
    }
    return { now, accts, tells: ch.admin['ch.told'](this, {}).tells.length, set: { need: this.needs(), keep: this.keep() }, blocks: this.all('SELECT ip, t FROM blocks ORDER BY t DESC') };
  },
  log(b) {
    const who = String(b.who || ''), before = num0(b.before) || 9e15;
    const cond = who === '' ? '1 = 1' : who === 'bad' ? "k IN ('no', 'lock', 'off', 'none', 'admno', 'ipno')" : who === 'adm' ? "k LIKE 'a:%'" : 'who = ?';
    const rows = this.all('SELECT * FROM log WHERE i < ? AND ' + cond + ' ORDER BY i DESC LIMIT 41', before, ...(cond === 'who = ?' ? [who] : []));
    return { rows: rows.slice(0, 40), more: rows.length > 40 };
  },
  acct(b, w, a) {
    const o = { pages: a.r === 'par' ? [] : this.pages(a.id), log: this.all('SELECT * FROM log WHERE who = ? ORDER BY i DESC LIMIT 6', a.id) };
    if (a.r === 'kid' && this.carers(a.id).includes(ME)) o.pz = pz.carer['pz.list'](this, a, b, { id: ME });
    return o;
  },
  async add(b) {
    const n = cleanName(b.name), nk = nameKey(b.name); if (!n.length || n.length > 10) return { err: 'name' };
    if (!okPw(b.pw)) return { err: 'short' };
    const par = b.r === 'par', ks = par ? this.kidList(b.kids) : []; if (par && !ks.length) return { err: 'pick' };
    if (this.one('SELECT COUNT(*) AS n FROM accts').n >= MAXA) return { err: 'full' };
    const pw = await hashPw(b.pw); if (this.one('SELECT 1 AS x FROM accts WHERE nk = ?', nk)) return { err: 'dup' };
    const used = this.all('SELECT c FROM accts WHERE r = ?', par ? 'par' : 'kid').map(x => x.c); let c = 0; while (used.includes(c) && c < 5) c++;
    const id = 'p' + rand(6); this.sql.exec('INSERT INTO accts (id, name, nk, c, active, t, pw, r) VALUES (?,?,?,?,1,?,?,?)', id, n.join(''), nk, c, Date.now(), pw, par ? 'par' : 'kid');
    if (par) this.link(id, ks); else if (b.mine !== false) this.sql.exec('INSERT INTO kin VALUES (?, ?, ?)', ME, id, Date.now());
    this.hitClear(await fk(this, b.name)); this.did(par ? 'addp' : 'add', n.join('') + (par ? '（' + ks.map(k => k.name).join('、') + '）' : b.mine === false ? '（同學）' : '')); return { id };
  },
  kin(b, w, a) { if (a.r !== 'par') return { err: 'no' }; const ks = this.kidList(b.kids); if (!ks.length) return { err: 'pick' }; this.link(a.id, ks); this.did('kin', a.name + '：' + ks.map(k => k.name).join('、')); },
  mine(b, w, a) {
    if (a.r !== 'kid') return { err: 'no' };
    if (b.on) this.sql.exec('INSERT OR IGNORE INTO kin VALUES (?, ?, ?)', ME, a.id, Date.now()); else this.sql.exec('DELETE FROM kin WHERE p = ? AND k = ?', ME, a.id);
    this.recheck(a.id); this.did('mine', a.name + (b.on ? '是我家的' : '是同學'));
  },
  chat(b, w, a) { if (a.r !== 'kid') return { err: 'no' }; if (!this.carers(a.id).includes(ME)) return { err: 'par' }; if (b.on) this.sql.exec('UPDATE accts SET chatx = 0 WHERE id = ?', a.id); this.setChat(a, !!b.on, ME); this.did('chat', a.name + (b.on ? '，打開' : '，關掉')); },
  chatx(b, w, a) { if (a.r !== 'kid') return { err: 'no' }; this.sql.exec('UPDATE accts SET chatx = ? WHERE id = ?', b.on ? 0 : 1, a.id); this.chatNow(a.id); this.did('chat', a.name + (b.on ? '，准許' : '，關掉')); },
  async pw(b, w, a) {
    if (!okPw(b.pw)) return { err: 'short' };
    this.sql.exec('UPDATE accts SET pw = ? WHERE id = ?', await hashPw(b.pw), a.id);
    this.sql.exec('DELETE FROM sess WHERE a = ?', a.id); this.kick(x => x.a === a.id, 'out'); this.hitClear(await fk(this, a.name)); this.did('pw', a.name);
  },
  name(b, w, a) {
    const n = cleanName(b.name), nk = nameKey(b.name); if (!n.length || n.length > 10) return { err: 'name' };
    if (this.one('SELECT 1 AS x FROM accts WHERE nk = ? AND id <> ?', nk, a.id)) return { err: 'dup' };
    this.sql.exec('UPDATE accts SET name = ?, nk = ? WHERE id = ?', n.join(''), nk, a.id); this.sql.exec('UPDATE log SET name = ? WHERE who = ?', n.join(''), a.id);
    this.did('name', a.name + ' → ' + n.join('')); this.gates(a.id);
  },
  on(b, w, a) {
    this.sql.exec('UPDATE accts SET active = ? WHERE id = ?', b.on ? 1 : 0, a.id);
    if (!b.on) this.kick(x => x.a === a.id, 'off');                       // 憑證留著：下次連上時才知道是「停用」，不是「登出」；停用時什麼都做不了
    else this.sql.exec('DELETE FROM sess WHERE a = ?', a.id);               // 重新啟用後要再登入一次
    this.did(b.on ? 'on' : 'off', a.name); this.gates(a.id);
  },
  out(b, w, a) { this.sql.exec('DELETE FROM sess WHERE a = ?', a.id); const n = this.kick(x => x.a === a.id, 'out'); this.did('out', a.name); return { n }; },
  async unlock(b, w, a) { this.hitClear(await fk(this, a.name)); this.did('unlock', a.name); },
  del(b, w, a) {
    this.kick(x => x.a === a.id, 'out');
    const ks = a.r === 'par' ? this.all('SELECT k FROM kin WHERE p = ?', a.id).map(x => x.k) : [];
    this.ctx.storage.transactionSync(() => {
      for (const q of ['accts WHERE id', 'sess WHERE a', 'docs WHERE a', 'act WHERE a', 'log WHERE who', 'kin WHERE p', 'kin WHERE k']) this.sql.exec('DELETE FROM ' + q + ' = ?', a.id);
      if (a.r === 'kid') for (const m of MODS) if (m.drop) m.drop(this, a.id);
    });
    ks.forEach(k => this.recheck(k)); this.did('del', a.name);
  },
  ipwho(b, w) {
    if (!okIp(b.ip)) return { err: 'ip' }; const k = ipKey(b.ip);
    const names = new Set(this.all("SELECT DISTINCT ip, name FROM log WHERE name <> '' AND ip <> ''").filter(x => ipKey(x.ip) === k).map(x => x.name));
    return { self: ipKey(w.ip) === k, names: [...names] };
  },
  block(b, w) {
    if (!okIp(b.ip)) return { err: 'ip' }; const k = ipKey(b.ip); if (ipKey(w.ip) === k) return { err: 'self' };
    this.sql.exec('INSERT INTO blocks VALUES (?, ?) ON CONFLICT (ip) DO NOTHING', k, Date.now()); this.kick(x => x.ip === k, 'ip'); this.did('block', k);
  },
  free(b) { this.sql.exec('DELETE FROM blocks WHERE ip = ?', String(b.ip)); this.did('free', String(b.ip).slice(0, 50)); },
  set(b) {
    if (isObj(b.need)) { const n = {}; AREAS.forEach(a => { n[a] = b.need[a] !== false; }); this.setConf('need', JSON.stringify(n)); this.did('set', '要登入：' + (AREAS.filter(a => n[a]).map(a => ({ learn: '教材', typing: '打字夜市', boardgames: '棋逢對手' }[a])).join('、') || '都不用')); }
    if (KEEP.includes(b.keep)) { this.setConf('keep', b.keep); this.prune(); this.did('set', '登入記錄留 ' + b.keep + ' 天'); }
  },
};
