/* 小鎮的資料，放在登入伺服器那一個 Durable Object 的 SQLite 裡。表名都是 ch_ 開頭，不動別的表。
   訊息的編號就是時間（毫秒），所以不用另外放時間，也不用時間的索引。 */
export const TABLES = `
  CREATE TABLE IF NOT EXISTS ch_kid (a TEXT PRIMARY KEY, pid INTEGER, mute INTEGER DEFAULT 0, nick TEXT DEFAULT '', av TEXT DEFAULT '', day INTEGER DEFAULT 0, n INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS ch_msg (i INTEGER PRIMARY KEY, a TEXT, k TEXT, x TEXT, st INTEGER, w TEXT);
  CREATE INDEX IF NOT EXISTS ch_msg_a ON ch_msg (a, i);
  CREATE TABLE IF NOT EXISTS ch_tell (i INTEGER PRIMARY KEY, a TEXT, w TEXT, m INTEGER, snap TEXT, hid INTEGER, done INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS ch_saw (a TEXT, i0 INTEGER, t1 INTEGER DEFAULT 0, PRIMARY KEY (a, i0)) WITHOUT ROWID;`;
export class SqlDb {
  constructor(sql, now) { this.sql = sql; this.now = now; this.kids = {}; }
  q(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  /* 每個人的狀態問得很頻繁，記在記憶體裡；改的時候兩邊一起改 */
  kid(a) { if (this.kids[a] === undefined) { const r = this.q('SELECT * FROM ch_kid WHERE a = ?', a)[0]; this.kids[a] = r ? { ...r } : null; } return this.kids[a]; }
  addKid(a) {
    let pid; do { pid = 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 999999999; } while (this.q('SELECT 1 AS x FROM ch_kid WHERE pid = ?', pid).length);   // 給別的小孩看的編號，和帳號編號沒有關係
    this.sql.exec('INSERT INTO ch_kid (a, pid) VALUES (?, ?)', a, pid); delete this.kids[a]; return this.kid(a);
  }
  kidSet(a, o) { const r = this.kid(a) || this.addKid(a), ks = ['mute', 'nick', 'av', 'day', 'n'].filter(k => k in o); this.sql.exec('UPDATE ch_kid SET ' + ks.map(k => k + ' = ?').join(', ') + ' WHERE a = ?', ...ks.map(k => o[k]), a); Object.assign(r, o); }
  count(a, day, n) { this.kidSet(a, { day, n }); }
  todayAll(day) { const r = this.q('SELECT SUM(n) AS n FROM ch_kid WHERE day = ?', day)[0]; return (r && r.n) || 0; }
  id(tab) { const r = this.q('SELECT MAX(i) AS i FROM ' + tab)[0]; return Math.max(this.now(), ((r && r.i) || 0) + 1); }
  addMsg(m) { const i = this.id('ch_msg'); this.sql.exec('INSERT INTO ch_msg VALUES (?,?,?,?,?,?)', i, m.a, m.k, m.x, m.st, m.w); return i; }
  msg(i) { return Number.isSafeInteger(i) ? this.q('SELECT * FROM ch_msg WHERE i = ?', i)[0] || null : null; }
  has(i) { return !!this.msg(i); }
  msgSet(i, st) { this.sql.exec('UPDATE ch_msg SET st = ? WHERE i = ?', st, i); }
  delMsg(i) { this.sql.exec('DELETE FROM ch_msg WHERE i = ?', i); }
  recent(from, n) { return this.q('SELECT * FROM ch_msg WHERE i >= ? AND st = 0 ORDER BY i DESC LIMIT ?', from, n).reverse(); }
  around(i, a, b) { return this.q('SELECT * FROM ch_msg WHERE i <= ? ORDER BY i DESC LIMIT ?', i, a + 1).reverse().concat(this.q('SELECT * FROM ch_msg WHERE i > ? ORDER BY i LIMIT ?', i, b)); }
  list({ who, only, before, n }) { const w = ['i < ?'], v = [before]; if (who) { w.push('a = ?'); v.push(who); } if (only === 'x') w.push('st = 1'); if (only === 'f') w.push("st <> 1 AND w <> ''"); return this.q('SELECT * FROM ch_msg WHERE ' + w.join(' AND ') + ' ORDER BY i DESC LIMIT ?', ...v, n); }
  /* 這個小孩看得到聊天室的時段：從他一進來看到的第一句，到他離開 */
  sawStart(a, i0) { if (!this.q('SELECT 1 AS x FROM ch_saw WHERE a = ? AND t1 = 0', a).length) this.sql.exec('INSERT OR IGNORE INTO ch_saw (a, i0) VALUES (?, ?)', a, i0), this.sql.exec('UPDATE ch_saw SET t1 = 0 WHERE a = ? AND i0 = ? AND t1 <> 0', a, i0); }
  sawEnd(a, t) { this.sql.exec('UPDATE ch_saw SET t1 = ? WHERE a = ? AND t1 = 0', t, a); }
  sawEndAll(t) { this.sql.exec('UPDATE ch_saw SET t1 = ? WHERE t1 = 0', t); }
  seen(a, before, n) { return this.q("SELECT * FROM ch_msg AS m WHERE i < ? AND w <> 'care' AND (a = ? OR (st <> 1 AND EXISTS (SELECT 1 FROM ch_saw AS s WHERE s.a = ? AND s.i0 <= m.i AND (s.t1 = 0 OR s.t1 >= m.i)))) ORDER BY i DESC LIMIT ?", before, a, a, n); }
  addTell(x) { this.sql.exec('INSERT INTO ch_tell (i, a, w, m, snap, hid) VALUES (?,?,?,?,?,?)', this.id('ch_tell'), x.a, x.w, x.m, x.snap, x.hid); }
  /* kid 給了，就是家長要看的：只要他的，不要只給管理者看的 */
  tells(done, kid) { return this.q('SELECT * FROM ch_tell WHERE done ' + (done ? '>' : '=') + ' 0' + (kid ? ' AND hid = 0 AND a = ?' : '') + ' ORDER BY i DESC LIMIT 60', ...(kid ? [kid] : [])); }
  tellsSince(a, t) { return this.q('SELECT COUNT(*) AS n FROM ch_tell WHERE i >= ? AND a = ?', t, a)[0].n; }
  tellDone(i, t) { this.sql.exec('UPDATE ch_tell SET done = ? WHERE i = ?', t, i); }
  prune(cut) { this.sql.exec('DELETE FROM ch_msg WHERE i < ?', cut); this.sql.exec('DELETE FROM ch_tell WHERE done > 0 AND done < ?', cut); this.sql.exec('DELETE FROM ch_saw WHERE t1 > 0 AND t1 < ?', cut); }
  forget(a) { for (const t of ['ch_msg', 'ch_tell', 'ch_saw', 'ch_kid']) this.sql.exec('DELETE FROM ' + t + ' WHERE a = ?', a); delete this.kids[a]; }
}
