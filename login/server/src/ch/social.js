/* 小鎮看到彼此和聊天（代號 ch）。照 math-login/README.md「你們的程式怎麼接進來」的樣子寫：S 是 Store。
   規則在 core.js，資料在 db-sql.js，擋話在 filter.js。接的人要做的事在 social/README.md。 */
import { Social } from './core.js';
import { SqlDb, TABLES } from './db-sql.js';
export { TABLES };
export const KIND = 'ch';                                        // 網頁和伺服器說話時的 k

const made = new WeakMap();
function soc(S) {
  let x = made.get(S); if (x) return x;
  x = new Social({
    now: () => Date.now(), sockets: () => S.sockets(), alive: (ws, at) => (S.alive ? S.alive(ws, at) : true),
    keep: (ws, at) => { try { ws.serializeAttachment(at); } catch (e) { /* 已經斷了 */ } },
    send: (ws, o) => { try { ws.send(JSON.stringify({ k: 'ch', ...o })); } catch (e) { /* 已經斷了 */ } },
    kid: id => S.one("SELECT id, name, c FROM accts WHERE id = ? AND active = 1 AND COALESCE(r, 'kid') = 'kid'", id),
    kids: () => S.all("SELECT id, name, c FROM accts WHERE active = 1 AND COALESCE(r, 'kid') = 'kid' ORDER BY t"),
    photo: id => (S.photo ? S.photo(id) : ''), can: id => S.canChat(id), set: () => { try { return JSON.parse(S.conf('ch.set') || '{}'); } catch (e) { return {}; } }, setSet: o => S.setConf('ch.set', JSON.stringify(o)),
    note: (code, name, text) => { S.did(code, [name, text].filter(Boolean).join('：')); },
  }, new SqlDb(S.sql, () => Date.now()));
  made.set(S, x); return x;
}
export const onMsg = (S, ws, me, j) => { const at = ws.deserializeAttachment(); if (at && at.a === me.id) soc(S).message(ws, at, j); };     // 人在哪裡記在這條連線的附帶資料（at.p），其他欄位不動
export const onJoin = (S, ws) => { try { ws.send(JSON.stringify({ k: 'ch', on: S.canChat(ws.deserializeAttachment().a) })); } catch (e) { /* 已經斷了 */ } };   // 連上了：小鎮那一頁收到就會自己進來，練習頁不理
export const onLeave = (S, ws, id) => soc(S).left(id);
export const gate = (S, id) => soc(S).gate(id);                    // 聊天開關、名字、停用有變時叫一次，馬上生效
export const drop = (S, id) => soc(S).forget(id);
export const prune = S => soc(S).prune();
export const admin = Object.fromEntries(['state', 'log', 'mute', 'nick', 'del', 'told', 'set'].map(op => ['ch.' + op, (S, b) => soc(S).admin(op, b)]));
export const carer = Object.fromEntries(['said', 'care'].map(op => ['ch.' + op, (S, kid, b) => soc(S).carer(op, kid.id, b)]));
