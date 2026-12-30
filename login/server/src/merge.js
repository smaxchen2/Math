/* 兩份練習記錄怎麼合起來。伺服器和網站（web/login.js）用同一份，規則和教材頁的 mergeRec 一樣：
   每一題看誰比較晚改，每天的次數和時間取大的。順便把不認得的東西丟掉。 */
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num0 = x => (typeof x === 'number' && isFinite(x) && x > 0 && x < 1e16 ? x : 0);
const cut = (s, n) => Array.from(String(s == null ? '' : s).slice(0, n * 2)).slice(0, n).join('');
import { newBook, mergeBook } from './pz/ledger.js';
const PAGES = ['3', '4', '5', '6', 'chi3', 'chi4', 'chi5', 'chi6', 'eng3', 'eng4', 'eng5', 'eng6', 'imc3', 'imc4', 'imc5', 'imc6', 'wego'];
const QID = /^[a-z0-9]{2,8}(-[a-z0-9]{1,6}){1,3}$/i, UID = /^[a-z0-9]{2,8}(-[a-z0-9]{1,6})?$/i, DAY = /^\d{4}-\d\d-\d\d$/, NID = /^n[a-z0-9]{4,30}$/;

function cleanQ(e) {
  if (!isObj(e)) return null;
  const o = { ok: e.ok === true, n: num0(e.n), w: num0(e.w), f: num0(e.f), d: num0(e.d), l: num0(e.l) };
  if (Array.isArray(e.v) && e.v.length <= 12) o.v = e.v.map(x => (Array.isArray(x) ? x.slice(0, 3).map(y => cut(y, 40)) : typeof x === 'number' && isFinite(x) ? x : x == null ? null : cut(x, 80)));
  return o;
}
/* into 會被改；回傳有沒有變 */
function mergeRec(into, from) {
  const r = into; let ch = false, nq = Object.keys(r.q).length; if (!isObj(from)) return ch;
  if (isObj(from.q)) for (const id in from.q) {
    if (!QID.test(id)) continue; const b = cleanQ(from.q[id]), a = r.q[id]; if (!b) continue;
    if (!a) { if (nq >= 9000) continue; nq++; r.q[id] = b; ch = true; } else if (b.l > a.l || (b.l === a.l && b.ok && !a.ok)) { r.q[id] = b; ch = true; }
  }
  if (isObj(from.days)) for (const d in from.days) {
    if (!DAY.test(d) || !isObj(from.days[d])) continue; const a = r.days[d] || (r.days[d] = { n: 0, k: 0, s: 0 }), b = from.days[d];
    for (const k of ['n', 'k', 's']) if (num0(b[k]) > a[k]) { a[k] = num0(b[k]); ch = true; }
  }
  const ds = Object.keys(r.days); if (ds.length > 400) ds.sort().slice(0, -400).forEach(d => { delete r.days[d]; });
  if (isObj(from.un)) for (const u in from.un) {
    if (!UID.test(u) || !isObj(from.un[u])) continue; const a = r.un[u] || (r.un[u] = { s: 0, l: 0 }), b = from.un[u];
    for (const k of ['s', 'l']) if (num0(b[k]) > a[k]) { a[k] = num0(b[k]); ch = true; }
  }
  if (num0(from.u) > r.u) r.u = num0(from.u);
  return ch;
}
const newRec = () => ({ v: 1, u: 0, q: {}, days: {}, un: {} });

/* 筆記本：一筆一筆看誰比較晚改；刪掉的留一個記號，別台才知道要刪 */
function cleanNote(x) {
  if (!isObj(x) || !NID.test(x.id)) return null;
  if (num0(x.x)) return { id: x.id, x: num0(x.x), m: num0(x.m) || num0(x.x) };
  const o = { id: x.id, k: x.k === 'w' ? 'w' : 'q', sub: /^[mceosh]$/.test(x.sub) ? x.sub : 'o', t: num0(x.t), m: num0(x.m), ok: x.ok === true, r: num0(x.r), l: num0(x.l) };
  if (/^[a-z0-9]{1,8}$/.test(x.pg || '') && /^[a-z0-9-]{4,12}-\d{1,3}$/i.test(x.qid || '')) { o.pg = x.pg; o.qid = x.qid; }
  for (const [k, n] of [['at', 60], ['s', 800], ['w', 80], ['zh', 160], ['ex', 240], ['n', 1500]]) if (x[k]) o[k] = cut(x[k], n);
  if (x.p) o.p = 1;
  return o;
}
function mergeNotes(a, theirs) {
  let ch = false; const at = {}; a.forEach((x, i) => { at[x.id] = i; });
  (Array.isArray(theirs) ? theirs : []).slice(0, 5000).forEach(x => {
    const b = cleanNote(x); if (!b) return;
    if (!(b.id in at)) { if (a.length < 5000) { at[b.id] = a.length; a.push(b); ch = true; } } else if (b.m > a[at[b.id]].m) { a[at[b.id]] = b; ch = true; }
  });
  return ch;
}

/* 打字夜市：每一關取最好的成績，設定跟著比較新的那份 */
function mergeTyping(a, b) {
  const n = (x, m) => (typeof x === 'number' && x >= 0 && x <= m ? x : 0), A = isObj(a) ? a : {}, B = isObj(b) ? b : {};
  const newer = n(B.t, 1e15) > n(A.t, 1e15) ? B : A, pref = n(B.pt, 1e15) > n(A.pt, 1e15) ? B : A;
  const o = { v: 1, t: Math.max(n(A.t, 1e15), n(B.t, 1e15)), pt: Math.max(n(A.pt, 1e15), n(B.pt, 1e15)), lang: pref.lang === 'en' ? 'en' : 'zh', snd: pref.snd !== false, hint: pref.hint !== false, st: {}, hi: {}, miss: {} };
  for (const L of ['en', 'zh']) {
    o.hi[L] = Math.max(n((A.hi || {})[L], 1e6), n((B.hi || {})[L], 1e6)); o.miss[L] = {};
    const m = (newer.miss || {})[L]; if (isObj(m)) for (const c of Object.keys(m).slice(0, 80)) if (/^[A-Za-z0-9]{1,16}$/.test(c)) o.miss[L][c] = n(m[c], 999);
    for (let i = 1; i <= 40; i++) { const id = L + i, x = (A.st || {})[id], y = (B.st || {})[id]; if (isObj(x) || isObj(y)) { const X = x || {}, Y = y || {}; o.st[id] = { s: Math.max(n(X.s, 3), n(Y.s, 3)), a: Math.max(n(X.a, 100), n(Y.a, 100)), k: Math.max(n(X.k, 1e6), n(Y.k, 1e6)), n: Math.max(n(X.n, 1e6), n(Y.n, 1e6)) }; } }
  }
  return o;
}

/* 一種資料一個鍵：r.<頁>（作答）、note（筆記本）、typing（打字）、reward（積分）、pic.<筆記編號>（筆記本裡題目的圖）。
   回傳 [合好的, 有沒有變]；不認得的鍵回 null */
function mergeDoc(key, old, add) {
  if (/^r\./.test(key)) { if (!PAGES.includes(key.slice(2))) return null; const r = old || newRec(), ch = mergeRec(r, add); return [r, ch || !old]; }
  if (key === 'note') { const a = old && Array.isArray(old.i) ? old.i : [], ch = mergeNotes(a, isObj(add) ? add.i : []); return [{ v: 1, i: a }, ch || !old]; }
  if (key === 'reward') { const o = old || newBook(0), ch = mergeBook(o, add); return [o, ch || !old]; }      // 積分的帳本：每題一格，取分數高的
  if (key === 'typing') { const o = mergeTyping(old, add); return [o, JSON.stringify(o) !== JSON.stringify(old)]; }
  if (/^pic\./.test(key)) { if (!NID.test(key.slice(4)) || !isObj(add) || typeof add.f !== 'string' || typeof add.b !== 'string') return null; const o = { f: add.f, b: add.b }; return [o, JSON.stringify(o) !== JSON.stringify(old)]; }
  return null;
}
export { PAGES, isObj, num0, newRec, mergeRec, mergeNotes, mergeTyping, mergeDoc };
