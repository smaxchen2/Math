/* 頭像照片（代號 av）。他 2026-12-31 說：「頭像能上傳圖片/照片 功能」「大家都能看見」「只能用自己上傳的跟系統有的」。
   照 math-login/README.md「你們的程式怎麼接進來」的樣子寫：S 是 Store。說明在 avatar/README.md。

   - 一個帳號一張，存在自己那一列。沒有「用別人那張」這種動作：av.put 只收照片本身，寫進登入的人自己的那一列；不收網址、不收照片代號。
   - 別人看照片用的是照片代號 f（亂數，每換一張、每次重新打開都不一樣），只有小鎮和聊天會給。關掉、移除、停用以後，舊的代號就拿不到東西。
   - 開關：自己家的小孩一開始就能用；同學的先關著，由他爸媽或管理者打開。管理者關掉的，爸媽打不開。
   - 收到的檔會再檢查一次：只收 JPEG、正方形、大小在上限內；拍攝地點、時間、手機型號這些附帶資料一律丟掉（網頁那邊縮小時就已經沒有了）。 */
export const TABLES = `
  CREATE TABLE IF NOT EXISTS av_pic (a TEXT PRIMARY KEY, f TEXT NOT NULL UNIQUE, big TEXT NOT NULL, sm TEXT NOT NULL, t INTEGER);
  CREATE TABLE IF NOT EXISTS av_set (a TEXT PRIMARY KEY, y INTEGER, x INTEGER DEFAULT 0, who TEXT DEFAULT '', home INTEGER DEFAULT 0, day INTEGER DEFAULT 0, n INTEGER DEFAULT 0);`;
export const LIMIT = { big: 45000, sm: 9000, bigPx: 320, smPx: 112, day: 30, ask: 30 };   // 位元組、邊長、一天換幾次、一次問幾張。改了，網頁那邊（face.js 的 PIC）要一起改
const ME = '*', DAY = 864e5, TPE = 288e5;

/* ---- 檢查照片。回傳乾淨的 base64；不是我們要的樣子就回 '' */
export function jpeg(text, max, px) {
  if (typeof text !== 'string' || text.length > Math.ceil(max / 3) * 4 + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(text)) return '';
  let s; try { s = atob(text); } catch (e) { return ''; }
  const n = s.length, at = i => s.charCodeAt(i), two = i => at(i) * 256 + at(i + 1), out = ['\xff\xd8']; let i = 2, size = 0, scan = 0;
  if (n > max || at(0) !== 0xff || at(1) !== 0xd8) return '';
  for (;;) {
    if (i + 2 > n || at(i) !== 0xff) return '';
    const m = at(i + 1); if (m === 0xff) { i++; continue; }
    if (m === 0xd9) { out.push('\xff\xd9'); break; }                                                  // 結尾；後面多接的東西不要
    if (i + 4 > n || m < 0xc0 || (m >= 0xd0 && m <= 0xd8)) return '';
    const l = two(i + 2), e = i + 2 + l; if (l < 2 || e > n) return '';
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { if (m > 0xc2 || size || l < 11) return ''; size = two(i + 5); if (size !== two(i + 7) || size < 32 || size > px) return ''; }
    const jfif = m === 0xe0 && l === 16 && s.substr(i + 4, 5) === 'JFIF\0' && !at(i + 16) && !at(i + 17), adobe = m === 0xee && l === 14 && s.substr(i + 4, 5) === 'Adobe';   // 顏色怎麼讀要靠這兩個；其他附帶資料（Exif、縮圖、說明）全部丟掉
    if (!(m >= 0xe0 && m <= 0xef) && m !== 0xfe || jfif || adobe) out.push(s.slice(i, e));
    i = e;
    if (m === 0xda) { if (!size) return ''; scan++; const b = i; while (i < n && !(at(i) === 0xff && at(i + 1) !== 0 && !(at(i + 1) >= 0xd0 && at(i + 1) <= 0xd7))) i++; if (i === b) return ''; out.push(s.slice(b, i)); }
  }
  return scan ? btoa(out.join('')) : '';
}
const token = () => [...crypto.getRandomValues(new Uint8Array(10))].map(x => x.toString(16).padStart(2, '0')).join('');

/* ---- 開關 */
const conf = (S, id) => S.one('SELECT * FROM av_set WHERE a = ?', id) || { y: null, x: 0, who: '', home: 0, day: 0, n: 0 };
const isMine = (S, id) => S.carers(id).includes(ME);
const can = (S, id, c = conf(S, id)) => !c.x && (c.y == null ? isMine(S, id) : !!c.y);
function put(S, id, o) { const c = { ...conf(S, id), ...o }; S.sql.exec('INSERT INTO av_set (a, y, x, who, home, day, n) VALUES (?,?,?,?,?,?,?) ON CONFLICT (a) DO UPDATE SET y = excluded.y, x = excluded.x, who = excluded.who, home = excluded.home, day = excluded.day, n = excluded.n', id, c.y, c.x, c.who, c.home, c.day, c.n); }
const row = (S, id) => S.one('SELECT f, t FROM av_pic WHERE a = ?', id);
/* 現在大家看得到的那一張的代號；沒有、關著、停用都是空的 */
export function photo(S, id) { const r = row(S, id); if (!r) return ''; const a = S.kid(id); return a && a.active && can(S, id) ? r.f : ''; }
/* 名單和這個小孩的頁要用的：y 能不能放、x 管理者關掉了、f 照片（關著也給，大人要看得到、能移除）、t 什麼時候放的 */
export function brief(S, id) { const c = conf(S, id), r = row(S, id); return { y: can(S, id, c), x: !!c.x, f: r ? r.f : '', t: r ? r.t : 0 }; }
const news = (S, id) => { const c = conf(S, id), y = can(S, id, c), r = row(S, id); return { can: y, lock: !!c.x, f: y && r ? r.f : '' }; };
/* 有變：他自己開著的每一頁、小鎮上的每一個人，馬上換 */
function changed(S, id) { S.tell(id, { k: 'av', ...news(S, id) }); S.gates(id); }
const fresh = (S, id) => S.sql.exec('UPDATE av_pic SET f = ? WHERE a = ?', token(), id);               // 換一個代號：別人手上的舊代號就沒用了

export const kid = {
  'av.me'(S, me, b) { const o = news(S, me.id); if (o.f && o.f !== b.f) o.d = S.one('SELECT big FROM av_pic WHERE a = ?', me.id).big; return o; },
  'av.put'(S, me, b) {
    if (!can(S, me.id)) return { err: 'avoff' };
    const c = conf(S, me.id), d = Math.floor((Date.now() + TPE) / DAY), n = c.day === d ? c.n : 0; if (n >= LIMIT.day) return { err: 'avday' };
    const big = jpeg(b.big, LIMIT.big, LIMIT.bigPx), sm = jpeg(b.sm, LIMIT.sm, LIMIT.smPx); if (!big || !sm) return { err: 'avpic' };
    const f = token(); S.sql.exec('INSERT INTO av_pic VALUES (?,?,?,?,?) ON CONFLICT (a) DO UPDATE SET f = excluded.f, big = excluded.big, sm = excluded.sm, t = excluded.t', me.id, f, big, sm, Date.now()); put(S, me.id, { day: d, n: n + 1 });
    changed(S, me.id); return { f };
  },
  'av.del'(S, me) { if (!row(S, me.id)) return {}; S.sql.exec('DELETE FROM av_pic WHERE a = ?', me.id); changed(S, me.id); return {}; },
  /* 別人的小張照片。只認代號，不認帳號；關掉、停用的不給 */
  'av.of'(S, me, b) {
    const p = {}; for (const f of (Array.isArray(b.f) ? [...new Set(b.f)] : []).slice(0, LIMIT.ask)) { const r = typeof f === 'string' && /^[0-9a-f]{20}$/.test(f) && S.one('SELECT a, sm FROM av_pic WHERE f = ?', f); if (r && photo(S, r.a) === f) p[f] = r.sm; }
    return { p };
  },
};
/* 大人：看照片、開關、移除。by 是誰按的 */
const see = (S, id) => { const r = S.one('SELECT f, big, t FROM av_pic WHERE a = ?', id); return r ? { f: r.f, d: r.big, at: r.t } : { f: '' }; };      // 不能叫 t：index.js 把回傳的 t 當成登入憑證
function turn(S, a, on, by) {
  const boss = by === ME, c = conf(S, a.id); if (!boss && on && c.x) return { err: 'shut' };
  const was = can(S, a.id, c); put(S, a.id, { y: on ? 1 : 0, x: boss ? (on ? 0 : 1) : c.x, who: by, home: boss && isMine(S, a.id) ? 1 : 0 }); if (on && !was) fresh(S, a.id); changed(S, a.id); return null;
}
function rid(S, a) { if (!row(S, a.id)) return false; S.sql.exec('DELETE FROM av_pic WHERE a = ?', a.id); changed(S, a.id); return true; }
export const carer = {
  'av.see': (S, a) => see(S, a.id),
  'av.on'(S, a, b, by) { const r = turn(S, a, !!b.on, by.id); if (!r) S.note('p:av', by, a.name + (b.on ? '，打開' : '，關掉')); return r || {}; },
  'av.rm'(S, a, b, by) { if (rid(S, a)) S.note('p:av', by, a.name + '，移除照片'); return {}; },
};
export const admin = {
  'av.see'(S, b) { const a = S.kid(b.id); return a ? see(S, a.id) : { err: 'gone' }; },
  'av.on'(S, b) { const a = S.kid(b.id); if (!a) return { err: 'gone' }; turn(S, a, !!b.on, ME); S.did('av', a.name + (b.on ? '，打開' : '，關掉')); return {}; },
  'av.rm'(S, b) { const a = S.kid(b.id); if (!a) return { err: 'gone' }; if (rid(S, a)) S.did('av', a.name + '，移除'); return {}; },
};
/* 頁面連上時說一聲：斷線的時候大人移除了、關掉了，一連上就換 */
export const onJoin = (S, ws, me) => { try { ws.send(JSON.stringify({ k: 'av', ...news(S, me.id) })); } catch (e) { /* 已經斷了 */ } };
/* 誰管這個小孩變了：打開的那個人不再管他，就回到原本的（自己家的可以用、同學的先關著）。管理者替同學打開的留著 */
export function recheck(S, id) {
  const c = conf(S, id); if (c.y === 1 && (c.who === ME ? c.home && !isMine(S, id) : !S.carers(id).includes(c.who))) put(S, id, { y: null, who: '', home: 0 });
  if (row(S, id) || c.y != null) changed(S, id); else S.tell(id, { k: 'av', ...news(S, id) });
}
export const drop = (S, id) => { S.sql.exec('DELETE FROM av_pic WHERE a = ?', id); S.sql.exec('DELETE FROM av_set WHERE a = ?', id); };
