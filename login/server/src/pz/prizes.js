/* 換獎品（代號 pz）。照 math-login/README.md「你們的程式怎麼接進來」的樣子寫：S 是 Store，每個小孩有自己的獎品和申請。
   分數不收網頁送來的總分：用伺服器上的帳本（S.doc(id, 'reward')，寫法在 ledger.js）一題一題加，每一題還要在作答記錄裡真的答對過才算。
   扣掉多少也不另外存一個數字，每次都把同意過的申請加起來，所以同一筆不會扣兩次；花掉的只在伺服器，備份檔裡沒有，還原舊備份也回不來。 */
import { slot, right, score, cleanBook, isO } from './ledger.js';
import { RULES } from './rules.js';

export const TABLES = `CREATE TABLE IF NOT EXISTS pz_item (i TEXT PRIMARY KEY, a TEXT NOT NULL, n TEXT NOT NULL, p INTEGER NOT NULL, t INTEGER NOT NULL, off INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS pz_item_a ON pz_item (a);
CREATE TABLE IF NOT EXISTS pz_ask (i TEXT PRIMARY KEY, a TEXT NOT NULL, item TEXT, n TEXT NOT NULL, p INTEGER NOT NULL, t INTEGER NOT NULL, s TEXT NOT NULL, t2 INTEGER, who TEXT);
CREATE INDEX IF NOT EXISTS pz_ask_a ON pz_ask (a, s);
CREATE TABLE IF NOT EXISTS pz_sum (a TEXT PRIMARY KEY, sig TEXT NOT NULL, d TEXT NOT NULL);`;

const MAXI = 30, MAXW = 10, MAXP = 99999, HEX = '0123456789abcdef';
const newId = () => 'z' + [...crypto.getRandomValues(new Uint8Array(9))].map(b => HEX[b >> 4] + HEX[b & 15]).join('');
const nameOf = s => Array.from(String(s == null ? '' : s).normalize('NFKC').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u2028-\u202e]/g, '').replace(/\s+/g, ' ').trim());

/* 這個小孩拿過多少分：all 累計，won 可以換獎品的（以前就答對的不算），how 各種答對各幾題，bad 帳本有、作答記錄沒有的題數 */
export function tally(book, docs) {
  const did = new Set(); for (const [k, d] of docs) if (isO(d) && isO(d.q)) for (const id in d.q) { if (!right(d.q[id])) continue; const s = slot(k.slice(2), id); if (s) did.add(s.join(' ')); }
  const B = cleanBook(book), how = { a: 0, b: 0, c: 0, d: 0, e: 0, u: 0 }; let bad = 0;
  const ok = (pg, u, i) => {
    if (i) { const y = did.has(pg + ' ' + u + ' ' + i), c = B.q[pg][u][i]; if (!y) bad++; else if (how[c] !== undefined) how[c]++; return y; }
    const x = B.q[pg][u]; let n = 0; for (let j = 1; j < x.length; j++) if (did.has(pg + ' ' + u + ' ' + j)) n++; const y = n >= 8 && n === x.length - 1; if (y) how.u++; return y;      // 整個單元：每一題都要有答對的記錄（最短的單元 8 題）
  };
  return { ...score(B, RULES, ok), how, bad };
}
function earned(S, id) {
  const sig = S.all("SELECT k, v FROM docs WHERE a = ? AND (k LIKE 'r.%' OR k = 'reward') ORDER BY k", id).map(x => x.k + ':' + x.v).join(' ') + '|' + JSON.stringify(RULES);
  const c = S.one('SELECT sig, d FROM pz_sum WHERE a = ?', id); if (c && c.sig === sig) return JSON.parse(c.d);
  const b = S.doc(id, 'reward'), r = b ? tally(b, S.docs(id).filter(k => k.startsWith('r.')).map(k => [k, S.doc(id, k)])) : { all: 0, won: 0, how: {}, bad: 0 };
  S.sql.exec('INSERT INTO pz_sum VALUES (?, ?, ?) ON CONFLICT (a) DO UPDATE SET sig = excluded.sig, d = excluded.d', id, sig, JSON.stringify(r)); return r;
}
const sum = (S, id, s) => (S.one('SELECT SUM(p) AS n FROM pz_ask WHERE a = ? AND s = ?', id, s) || {}).n || 0;
/* can：可以花的（拿過的減掉同意過的）；held：等同意的那幾筆，先留著不能再拿去換別的 */
function purse(S, id) { const e = earned(S, id), held = sum(S, id, 'ask'); return { can: Math.max(0, e.won - sum(S, id, 'ok')), held, all: e.all, how: e.how }; }
function list(S, id) {
  return { ...purse(S, id), items: S.all('SELECT i, n, p FROM pz_item WHERE a = ? AND off = 0 ORDER BY p, t', id),
    asks: S.all("SELECT i, n, p, t, s FROM pz_ask WHERE a = ? ORDER BY s = 'ask' DESC, COALESCE(t2, t) DESC LIMIT 60", id) };
}
const tell = (S, id, x) => { if (S.tell) S.tell(id, { k: 'pz', ...x }); };

export const kid = {
  'pz.list': (S, me) => list(S, me.id),
  /* k 是網頁給這一次按的編號：網路慢按了兩下、或沒收到回覆又送一次，都是同一筆 */
  'pz.ask'(S, me, b) {
    const k = /^k[a-z0-9]{8,30}$/.test(b.k || '') ? b.k : newId(), had = S.one('SELECT a FROM pz_ask WHERE i = ?', k); if (had) return had.a === me.id ? {} : { err: 'no' };
    const x = S.one('SELECT i, n, p FROM pz_item WHERE i = ? AND a = ? AND off = 0', String(b.i || ''), me.id); if (!x) return { err: 'gone' };
    if (S.one("SELECT COUNT(*) AS n FROM pz_ask WHERE a = ? AND s = 'ask'", me.id).n >= MAXW) return { err: 'many' };
    const c = purse(S, me.id); if (x.p > c.can - c.held) return { err: 'low' };
    S.sql.exec("INSERT INTO pz_ask (i, a, item, n, p, t, s) VALUES (?, ?, ?, ?, ?, ?, 'ask')", k, me.id, x.i, x.n, x.p, Date.now()); return {};
  },
  'pz.quit'(S, me, b) { const x = S.one('SELECT s FROM pz_ask WHERE i = ? AND a = ?', String(b.i || ''), me.id); if (!x) return { err: 'gone' }; if (x.s !== 'ask') return { err: 'done' }; S.sql.exec("UPDATE pz_ask SET s = 'quit', t2 = ? WHERE i = ? AND s = 'ask'", Date.now(), b.i); return {}; },
};
function answer(S, kidId, b, by, to) {
  const x = S.one('SELECT i, n, p, s FROM pz_ask WHERE i = ? AND a = ?', String(b.i || ''), kidId); if (!x) return { err: 'gone' };
  if (x.s !== (to === 'back' ? 'ok' : 'ask')) return { err: 'done' };
  if (to === 'ok' && x.p > purse(S, kidId).can) return { err: 'low' };
  S.sql.exec('UPDATE pz_ask SET s = ?, t2 = ?, who = ? WHERE i = ? AND s = ?', to, Date.now(), String((by && by.id) || ''), x.i, x.s); tell(S, kidId, { s: to, n: x.n }); return {};
}
export const carer = {
  'pz.list': (S, kid) => list(S, kid.id),
  'pz.put'(S, kid, b) {
    const n = nameOf(b.n), p = b.p; if (!n.length || n.length > 20) return { err: 'pname' }; if (!Number.isInteger(p) || p < 1 || p > MAXP) return { err: 'pts' };
    if (b.i) { if (!S.one('SELECT 1 AS x FROM pz_item WHERE i = ? AND a = ? AND off = 0', String(b.i), kid.id)) return { err: 'gone' }; S.sql.exec('UPDATE pz_item SET n = ?, p = ? WHERE i = ?', n.join(''), p, String(b.i)); }
    else { if (S.one('SELECT COUNT(*) AS n FROM pz_item WHERE a = ? AND off = 0', kid.id).n >= MAXI) return { err: 'many' }; S.sql.exec('INSERT INTO pz_item (i, a, n, p, t) VALUES (?, ?, ?, ?, ?)', newId(), kid.id, n.join(''), p, Date.now()); }
    tell(S, kid.id, {}); return {};
  },
  'pz.del'(S, kid, b) { S.sql.exec('UPDATE pz_item SET off = 1 WHERE i = ? AND a = ?', String(b.i || ''), kid.id); tell(S, kid.id, {}); return {}; },
  'pz.ok': (S, kid, b, by) => answer(S, kid.id, b, by, 'ok'),
  'pz.no': (S, kid, b, by) => answer(S, kid.id, b, by, 'no'),
  'pz.back': (S, kid, b, by) => answer(S, kid.id, b, by, 'back'),            // 按錯了：把同意過的退回，分數還給他
};
export const brief = (S, id) => ({ can: purse(S, id).can, ask: S.one("SELECT COUNT(*) AS n FROM pz_ask WHERE a = ? AND s = 'ask'", id).n });
export const drop = (S, id) => { for (const t of ['pz_item', 'pz_ask', 'pz_sum']) S.sql.exec('DELETE FROM ' + t + ' WHERE a = ?', id); };
