/* 由 math-login/tools/build.py 從 web/src 和 server/src/merge.js 產生，不要直接改這個檔 */
(() => {
'use strict';
const { newBook, mergeBook } = (() => {
/* 積分的帳本：哪一題算過、算幾分。網站（core.js）和登入伺服器（math-login/server/src/ledger.js，內容一樣）共用，只有計算，不碰畫面和儲存。

   一個人的資料 R = { v: 1, t: 從什麼時候開始算積分, q: { 頁: { 單元: 帳 } }, o: 開過幾個寶箱, s: 上次看到走了幾格, a: 頭像設定 }
   帳是一串字，第 0 個字是整個單元（'*' 全對過、'o' 開始算積分以前就全對、'-' 還沒），第 n 個字是第 n 題：
     a 第一次就答對　b 錯一次後訂正　c 錯兩次以上才對　d 先看解答才答對（c、d 只給 1 分）　e 錯一次、看了解答再訂正（3 分）
     o 開始算積分以前就答對　p 先看了解答、還沒答對　q 錯過才看解答、還沒答對　- 還沒
   每一題只有一格，所以同一題不會算兩次；兩份合起來時每一格取分數高的，分數只會多不會少。 */
const RANK = '-qpocdeba', LSTR = /^[-*o][-qpocdeba]{1,200}$/, LPG = /^[a-z0-9]{1,8}$/, LUN = /^[a-z0-9]{2,8}(-[a-z0-9]{1,6})?$/;
const isO = x => !!x && typeof x === 'object' && !Array.isArray(x), pos = x => (typeof x === 'number' && isFinite(x) && x > 0 && x < 1e16 ? Math.floor(x) : 0);

/* 題號 → [頁, 單元, 第幾題]。各校考題在年級頁和入學考頁都有，題號一樣，都記在入學考（wego）那一頁，兩邊做同一題只算一次 */
const OWNP = { wg: 's1', we: 's2', wc: 's3' };
function slot(page, qid) {
  const m = /^([a-z0-9]{2,8}(?:-[a-z0-9]{1,6})?)-(\d{1,3})(o?)$/.exec(qid); if (!m) return null;
  let u = m[1], pg = String(page); const n = +m[2]; if (n < 1 || n > 200) return null;
  if (pg !== 'wego' && !/^s\d-\d\d$/.test(u)) { pg = 'wego'; const w = /^(wg|we|wc)-(\d\d)$/.exec(u); if (w) u = OWNP[w[1]] + '-' + w[2]; }
  return [pg, u + m[3], n];
}
const newBook = t => ({ v: 1, t: t || 0, q: {}, o: 0, s: 0, a: {} });
const at = (R, s) => { const x = (R.q[s[0]] || {})[s[1]]; return (x && x[s[2]]) || '-'; };
function mark(R, s, ch) {                       // 把一格改成分數比較高的那個字；有變才回傳 true
  const p = R.q[s[0]] || (R.q[s[0]] = {}); let x = p[s[1]] || '-'; while (x.length <= s[2]) x += '-';
  if (RANK.indexOf(ch) <= RANK.indexOf(x[s[2]])) { if (!p[s[1]] && ch === '-') delete p[s[1]]; return false; }
  p[s[1]] = x.slice(0, s[2]) + ch + x.slice(s[2] + 1); return true;
}
/* 作答記錄的一筆 e（{ ok, w: 錯幾次, d: 第一次答對的時間, l: 最後改的時間 }）→ 該記哪個字；還沒答對過回 '' */
const right = e => isO(e) && (e.ok === true || pos(e.d) > 0);
function letter(e, since, was) { if (!right(e)) return ''; if (!pos(e.d) || e.d < since) return 'o'; return e.w >= 2 ? 'c' : was === 'p' ? 'd' : was === 'q' ? 'e' : e.w === 1 ? 'b' : 'a'; }
/* 單元的每一題都答對過 → 記一次全對。qn 是這個單元有幾題 */
function whole(R, page, unit, qn) {
  const p = R.q[page], x = p && p[unit]; if (!x || !qn || x[0] !== '-' || x.length <= qn) return false;
  const y = x.slice(1, qn + 1); if (/[-pq]/.test(y)) return false;
  p[unit] = (/[^o]/.test(y) ? '*' : 'o') + x.slice(1); return true;
}
/* 整個單元都答對過的加分。只拿 1 分的題目（c、d）超過 L.low 題就沒有（2026-12-30 他說「改嚴一點」：亂猜、抄解答拿不到高分） */
const bonus = (x, L) => x[0] === '*' && (x.slice(1).match(/[cd]/g) || []).length <= L.low;
/* 算分。all 是累計（小鎮的路和寶箱用），won 是開始算積分以後拿到的（換獎品用）。ok(頁, 單元, 第幾題或 0) 可以再檢查一次，伺服器用它對作答記錄 */
function score(R, L, ok) {
  let all = 0, won = 0;
  for (const pg in R.q) for (const u in R.q[pg]) {
    const x = R.q[pg][u];
    for (let i = 1; i < x.length; i++) { const v = L.points[x[i]] || 0; if (!v || (ok && !ok(pg, u, i))) continue; all += v; if (x[i] !== 'o') won += v; }
    if (bonus(x, L) && (!ok || ok(pg, u, 0))) { all += L.unit; won += L.unit; }
  }
  return { all, won };
}
/* 頭像設定：不認得的丟掉 */
function cleanLook(a) {
  const o = {}; if (!isO(a)) return o;
  if (/^[a-z]{2,12}$/.test(a.b || '')) o.b = a.b;
  if (a.c >= 0 && a.c <= 5) o.c = Math.floor(a.c);
  for (const k of ['h', 'w', 'p']) if (/^\d{1,2}\.[0-2]$/.test(a[k] || '')) o[k] = a[k];
  if (/^\d$/.test(a.r || '')) o.r = a.r;
  if (pos(a.m)) o.m = pos(a.m);
  return o;
}
function cleanBook(x) {
  const o = newBook(0); if (!isO(x)) return o; let n = 0;
  o.t = pos(x.t); o.o = Math.min(pos(x.o), 99999); o.s = Math.min(pos(x.s), 999999); o.a = cleanLook(x.a);
  if (isO(x.q)) for (const p in x.q) if (LPG.test(p) && isO(x.q[p])) for (const u in x.q[p]) if (LUN.test(u) && LSTR.test(x.q[p][u]) && n++ < 3000) (o.q[p] || (o.q[p] = {}))[u] = x.q[p][u];
  return o;
}
/* 兩份合成一份：每一格取分數高的，寶箱取開比較多的，頭像取比較晚改的。into 會被改，回傳有沒有變 */
function mergeBook(into, from) {
  const b = cleanBook(from); let ch = false;
  if (b.t && (!into.t || b.t < into.t)) { into.t = b.t; ch = true; }
  for (const p in b.q) for (const u in b.q[p]) {
    const y = b.q[p][u], q = into.q[p] || (into.q[p] = {}), x = q[u]; if (x === y) continue;
    if (!x) { q[u] = y; ch = true; continue; }
    const h = x[0] === '*' || y[0] === '*' ? '*' : x[0] === 'o' || y[0] === 'o' ? 'o' : '-'; let r = h;
    for (let i = 1; i < Math.max(x.length, y.length); i++) { const c = x[i] || '-', d = y[i] || '-'; r += RANK.indexOf(d) > RANK.indexOf(c) ? d : c; }
    if (r !== x) { q[u] = r; ch = true; }
  }
  for (const k of ['o', 's']) if (b[k] > into[k]) { into[k] = b[k]; ch = true; }
  if (pos(b.a.m) > pos(into.a.m)) { into.a = b.a; ch = true; }
  return ch;
}
/* 積分 → 走幾格、幾個寶箱、在第幾區。o 是開過幾個寶箱 */
function road(all, o, L) {
  const steps = Math.floor(all / L.cell), per = L.pieces * 2, len = per * L.cells, boxes = Math.floor(steps / L.cells), area = Math.floor(o / per);
  return { steps, boxes, wait: Math.max(0, boxes - o), per, len, area, here: Math.max(0, Math.min(len, steps - area * len)), pieces: Math.floor((o % per) / 2), left: L.cells - steps % L.cells };
}

return { newBook, mergeBook };
})();
/* 兩份練習記錄怎麼合起來。伺服器和網站（web/login.js）用同一份，規則和教材頁的 mergeRec 一樣：
   每一題看誰比較晚改，每天的次數和時間取大的。順便把不認得的東西丟掉。 */
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num0 = x => (typeof x === 'number' && isFinite(x) && x > 0 && x < 1e16 ? x : 0);
const cut = (s, n) => Array.from(String(s == null ? '' : s).slice(0, n * 2)).slice(0, n).join('');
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
/* 登入畫面。只管畫面和按鈕，不碰 localStorage；試用版也用同一份。
   loginView(根節點, { names: 這台裝置登入過的名字, keep: 記錄留幾天, msg: 要先顯示的話,
                       login: async (名字, 密碼) => {ok}|{err}, done: 登入成功後 }) */
const LOGIN_CSS = `
:host, .ml { --paper: #f6f7f2; --card: #fff; --ink: #1f2d2a; --muted: #55635f; --accent: #2c6e58; --onacc: #fff; --band: #f3c74f; --line: #b9c6bf; --bad: #a4402a; --soft: #d6ebe1;
  --kai: "LXGW WenKai TC", "BiauKai", "DFKai-SB", "Kaiti TC", serif; --sans: -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", "Heiti TC", sans-serif; }
.ml { box-sizing: border-box; min-height: 100%; background: var(--accent); color: var(--onacc); font: 17px/1.6 var(--sans); display: grid; align-content: center; justify-items: center; padding: 22px 18px; padding-top: max(22px, env(safe-area-inset-top)); padding-bottom: max(22px, env(safe-area-inset-bottom)); color-scheme: light; text-align: left; -webkit-text-size-adjust: 100%; }
.ml *, .ml *::before { box-sizing: border-box; min-width: 0; }
.ml [hidden] { display: none !important; }
.ml .book { width: 100%; max-width: 420px; }
.ml h1 { font: 700 46px/1.15 var(--kai); margin: 0; text-align: center; letter-spacing: .02em; }
.ml .sub { text-align: center; margin: 6px 0 18px; }
.ml .lab { position: relative; background: var(--card); color: var(--ink); border-radius: 10px; padding: 24px 20px 20px; border-top: 12px solid var(--band); }
.ml h2 { font: 700 26px/1.3 var(--kai); margin: 0 0 6px; }
.ml p { margin: 0; }
.ml label { display: grid; grid-template-columns: 3.2em 1fr; align-items: end; gap: 8px; font: 700 21px/1.4 var(--kai); margin-bottom: 14px; }
.ml input { width: 100%; min-height: 50px; padding: 4px 6px; border: 0; border-bottom: 2.5px solid var(--ink); border-radius: 0; background: none; color: inherit; font: 20px/1.4 var(--sans); }
.ml input:focus { outline: none; border-color: var(--accent); background: var(--soft); }
.ml .pw { display: grid; grid-template-columns: 1fr auto; }
.ml button { font: inherit; color: inherit; cursor: pointer; }
.ml .eye { border: 0; background: none; min-width: 52px; min-height: 48px; padding: 0 4px; font: 16px var(--sans); color: var(--muted); text-decoration: underline; text-underline-offset: 4px; }
.ml .go { width: 100%; min-height: 56px; border: 0; border-radius: 12px; background: var(--accent); color: var(--onacc); font: 700 23px var(--kai); margin-top: 6px; }
.ml .go:disabled { opacity: .6; }
.ml .go.alt { background: none; color: var(--accent); border: 2px solid var(--accent); }
.ml .er { color: var(--bad); font-weight: 700; min-height: 1.6em; margin: 4px 0 8px; }
.ml .nms { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.ml .nms button { min-height: 46px; padding: 4px 18px; border: 2px solid var(--line); border-radius: 999px; background: none; font: 19px var(--kai); }
.ml .nms button[aria-pressed=true] { border-color: var(--accent); background: var(--soft); font-weight: 700; }
.ml .old { display: grid; gap: 10px; margin: 14px 0; }
.ml .old button { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 60px; padding: 8px 16px; border: 2px solid var(--line); border-radius: 12px; background: none; text-align: left; }
.ml .old b { font: 700 21px var(--kai); } .ml .old span { color: var(--muted); font-size: 15px; text-align: right; }
.ml .note { font-size: 15px; margin-top: 16px; line-height: 1.6; }
.ml .two { display: grid; gap: 6px; margin-top: 16px; } .ml .two .lnk { border: 0; background: none; min-height: 48px; color: var(--muted); font-size: 16px; text-decoration: underline; text-underline-offset: 4px; }
.ml :focus-visible { outline: 3px solid var(--band); outline-offset: 2px; }
.ml .lab :focus-visible { outline-color: #2f6aa3; }
@media (prefers-color-scheme: dark) { :host(:not([data-theme=light])) .ml, :root:not([data-theme=light]) .ml { --card: #1d2c27; --ink: #eef2ea; --muted: #a5b3ac; --accent: #1f4a3b; --line: #4a6057; --bad: #f0a68e; --soft: #254a3c; color-scheme: dark; } :host(:not([data-theme=light])) .ml .go.alt, :root:not([data-theme=light]) .ml .go.alt { color: #8fd3b4; border-color: #8fd3b4; } }
:root[data-theme=dark] .ml { --card: #1d2c27; --ink: #eef2ea; --muted: #a5b3ac; --accent: #1f4a3b; --line: #4a6057; --bad: #f0a68e; --soft: #254a3c; color-scheme: dark; }
:root[data-theme=dark] .ml .go.alt { color: #8fd3b4; border-color: #8fd3b4; }
`;
const LOGIN_ERR = { bad: '名字或密碼不對，再試一次。', off: '這個帳號停用了，請找管理者。', lock: '錯太多次，先休息一下。', ip: '這個網路被管理者擋住了，請找管理者。', net: '連不上網路，等一下再試。', setup: '管理者還沒設定好，等一下再來。', par: '這是家長帳號，請到家長頁登入。' };
const h5 = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loginErr = r => (r.err === 'lock' && r.mins ? '錯太多次，' + (r.mins < 60 ? r.mins + ' 分鐘' : Math.ceil(r.mins / 60) + ' 小時') + '後再試，或請管理者解開。' : LOGIN_ERR[r.err] || '沒有成功，再試一次。');
const loginNote = keep => '管理者看得到你的登入時間、裝置、IP（含電信業者和大概的縣市）和練習記錄。登入記錄留 ' + (keep || 90) + ' 天。';
function loginView(root, o) {
  const names = (o.names || []).slice(0, 6);
  root.innerHTML = '<div class="ml"><div class="book"><h1>小學練功房</h1><p class="sub">登入後開始練習</p><form class="lab">'
    + (names.length ? '<div class="nms" role="group" aria-label="這台裝置登入過的人">' + names.map(n => '<button type="button" data-n="' + h5(n) + '" aria-pressed="false">' + h5(n) + '</button>').join('') + '</div>' : '')
    + '<label for="mlN">名字<input id="mlN" type="text" maxlength="10" autocomplete="username" autocapitalize="off" spellcheck="false"></label>'
    + '<label for="mlP">密碼<span class="pw"><input id="mlP" type="password" maxlength="64" autocomplete="current-password" autocapitalize="off" spellcheck="false"><button type="button" class="eye">顯示</button></span></label>'
    + '<p class="er" role="alert"></p><button class="go">登入</button></form><p class="note">沒有帳號？請管理者幫你開。<br>' + h5(loginNote(o.keep)) + '</p></div></div>';
  const $ = s => root.querySelector(s), er = $('.er'), go = $('.go'), N = $('#mlN'), P = $('#mlP');
  er.textContent = o.msg || '';
  const pick = n => { N.value = n; root.querySelectorAll('.nms button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.n === n))); P.focus(); };
  if (names.length === 1) { N.value = names[0]; root.querySelector('.nms button').setAttribute('aria-pressed', 'true'); }
  root.querySelectorAll('.nms button').forEach(b => { b.onclick = () => pick(b.dataset.n); });
  $('.eye').onclick = e => { const on = P.type === 'password'; P.type = on ? 'text' : 'password'; e.target.textContent = on ? '隱藏' : '顯示'; };
  $('form').onsubmit = async e => {
    e.preventDefault(); if (go.disabled) return;
    const n = N.value.trim(); if (!n || !P.value) { er.textContent = n ? '還沒打密碼。' : '還沒打名字。'; (n ? P : N).focus(); return; }
    go.disabled = true; go.textContent = '登入中…'; er.textContent = '';
    const r = await o.login(n, P.value);
    go.disabled = false; go.textContent = '登入';
    if (r.err) { er.textContent = loginErr(r); P.value = ''; P.focus(); return; }
    o.done(r);
  };
}
/* 第一次在這台裝置登入，而且裝置裡有以前的記錄：問哪一個是他的。list: [{ id, name, n: 答對幾題, note }] */
function oldView(root, me, list, pick) {
  root.innerHTML = '<div class="ml"><div class="book"><div class="lab"><h2>' + h5(me) + '，哪一個是你以前的記錄？</h2><p>會搬進你的帳號，這台裝置上原本的也會留著。</p><div class="old">'
    + list.map(p => '<button type="button" data-id="' + h5(p.id) + '"><b>' + h5(p.name) + '</b><span>答對 ' + p.n + ' 題' + (p.note ? '<br>筆記 ' + p.note + ' 筆' : '') + '</span></button>').join('')
    + '</div><button type="button" class="go alt">都不是我的</button></div></div></div>';
  root.querySelectorAll('.old button').forEach(b => { b.onclick = () => pick(b.dataset.id); });
  root.querySelector('.go').onclick = () => pick('');
}
function sayView(root, title, text, btn, fn) {
  root.innerHTML = '<div class="ml"><div class="book"><div class="lab"><h2>' + h5(title) + '</h2><p>' + h5(text) + '</p>' + (btn ? '<p style="margin-top:16px"><button type="button" class="go">' + h5(btn) + '</button></p>' : '') + '</div></div></div>';
  if (btn) root.querySelector('.go').onclick = fn;
}
/* 標題、一句話、最多兩顆大按鈕和一個小的。btns: [[字, 按了做什麼, 樣子]]，樣子：''、'alt'、'lnk' */
function askView(root, title, text, btns) {
  root.innerHTML = '<div class="ml"><div class="book"><div class="lab"><h2>' + h5(title) + '</h2><p>' + h5(text) + '</p><div class="two">' + btns.map(b => '<button type="button" class="' + (b[2] === 'lnk' ? 'lnk' : 'go' + (b[2] ? ' ' + b[2] : '')) + '">' + h5(b[0]) + '</button>').join('') + '</div></div></div></div>';
  root.querySelectorAll('.two button').forEach((b, i) => { b.onclick = btns[i][1]; });
}
/* 小學練功房：登入、把練習記錄存進帳號、管理者踢人時登出。放在每一頁 <head> 的最前面，比頁面自己的程式早跑。
   window.MATH_LOGIN = { api: 伺服器網址（和網站同一個網址時寫 'same'；空的 = 不開登入，網站照舊）,
                         area: 'learn' | 'typing' | 'boardgames', page: 這一頁在記錄裡的名字（'5'、'imc3'、'wego'；首頁是 'home'） }
   - 記錄照舊存在這台裝置的 localStorage，頁面的程式都不用改；登入的人有自己的使用者編號，另外存一份到帳號。
   - 教材頁、筆記本、打字夜市本來就會把記錄存到 window.claude 的 db（在 Claude 網頁裡用的那一套），這裡做一個一樣的，接到自己的伺服器。
   - 沒有網路：照樣能練，記錄在這台裝置；連上以後補傳。被踢掉或停用時，這台裝置上的記錄也都留著。 */
const C = window.MATH_LOGIN;
if (!C || !C.api || window.APP_CONFIG || window.claude) return;
const SAME = C.api === 'same', API = SAME ? location.origin : String(C.api).replace(/\/+$/, '');
const K = 'math-login-v1', SK = 'math-login-sync-v1', PK = 'math-people-v1', NK = 'math-notes-v1', TK = 'typing-market-v1', RK = 'math-reward-v1';
const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let mem = null;                                              // 瀏覽器不讓存的時候，至少這一頁有用
const state = () => { const j = mem || get(K); return isObj(j) ? j : {}; };
function save(patch) { const s = Object.assign(state(), patch); for (const k in s) if (s[k] == null) delete s[k]; mem = put(K, s) ? null : s; return s; }
const mine = () => { const s = state(); return s.t && isObj(s.me) && /^p[a-z0-9]{1,16}$/.test(s.me.id) ? s.me : null; };
let me = mine();
const needs = () => { const n = state().need; return !isObj(n) || n[C.area] !== false; };

/* ------------------------------------------------------------ 和伺服器說話。text/plain：瀏覽器不用先多問一次 */
async function call(op, b) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try {
    const text = JSON.stringify(Object.assign({ op, t: state().t || (SAME ? 'cookie' : undefined) }, b));
    const r = await fetch(API + '/api', { method: 'POST', body: text, signal: c.signal, credentials: SAME ? 'same-origin' : 'omit', keepalive: text.length < 2e4 });   // keepalive：正要離開這一頁也送得完
    const j = await r.json(); if (!isObj(j)) return { err: 'net' };
    if (isObj(j.need)) save({ need: j.need, keep: j.keep });
    if (op !== 'in' && op !== 'bye' && (j.err === 'ip' || (me && /^(out|off)$/.test(j.err || '')))) bye(j.err);
    return j;
  } catch (e) { return { err: 'net' }; } finally { clearTimeout(t); }
}

/* ------------------------------------------------------------ 蓋在頁面上的登入畫面 */
let host = null, root = null;
const hide = document.createElement('style'); hide.textContent = 'html.ml-on{overflow:hidden!important}html.ml-on>body{visibility:hidden!important}';
document.head.append(hide);
function cover() {
  document.documentElement.classList.add('ml-on'); if (host) return root;
  host = document.createElement('div'); host.id = 'math-login'; host.style.cssText = 'position:fixed;inset:0;top:0;left:0;right:0;bottom:0;z-index:2147483647;overflow:auto;visibility:visible';
  const s = host.attachShadow({ mode: 'open' }), st = document.createElement('style'); st.textContent = LOGIN_CSS + ':host{display:block}'; root = document.createElement('div'); root.style.height = '100%'; s.append(st, root);
  document.documentElement.append(host); return root;
}
function uncover() { document.documentElement.classList.remove('ml-on'); if (host) { host.remove(); host = root = null; } }
/* 整站搬到 Cloudflare 以後，舊網址（GitHub）放的是同一份網站，可是那裡沒有伺服器：不登入，只說搬家了，還是可以先在那裡練 */
const OLD = 'https://smaxchen2.github.io', OLD_AT = OLD + '/Math/', NEW = 'https://kids-dojo.smax-chen5.workers.dev';
if (SAME && location.origin === OLD) {
  delete window.MATH_LOGIN; const seen = () => { try { return sessionStorage.getItem('ml-moved'); } catch (e) { return ''; } };
  if (!seen()) askView(cover(), '小學練功房搬家了', '以後用新網址練。登入後按「帶過來」，以前的記錄就會在。', [
    ['去新網址', () => { location.href = NEW + location.pathname.replace(/^\/Math(?=\/)/, '') + location.hash; }],
    ['先在這裡練', () => { try { sessionStorage.setItem('ml-moved', '1'); } catch (e) { /* 下一頁會再問一次 */ } uncover(); }, 'alt'],
    ['我是按主畫面圖示進來的', () => { location.href = OLD_AT + 'move/'; }, 'lnk']]);
  return;
}
function gate(msg) {
  const s = state(), names = Array.isArray(s.names) ? s.names.filter(x => typeof x === 'string') : [];
  loginView(cover(), { names, keep: s.keep, msg, done: afterLogin, login: async (name, pw) => {
    const r = await call('in', { name, pw, touch: navigator.maxTouchPoints > 1 });
    if (!r.err) { me = r.me; save({ t: r.t, me, names: [me.name].concat(names.filter(n => n !== me.name)).slice(0, 6) }); }
    return r;
  } });
}
const WHY = { out: '你被登出了，再登入一次就好。做過的題目都還在。', off: '這個帳號停用了，請找管理者。做過的題目都還在。' };
let gone = false;
const noPhoto = () => { try { localStorage.removeItem('math-photo-v1'); } catch (e) { /* 本來就沒有 */ } };   // 頭像照片只留在登入的時候
function bye(why) {
  if (gone) return; gone = true; stopLine(); noPhoto();
  if (why === 'ip') { sayView(cover(), '這個網路不能用', '管理者擋住了這個網路，請找管理者。做過的題目都還在這台裝置。', '再試一次', () => location.reload()); return; }
  save({ t: null, msg: WHY[why] }); me = null; location.reload();   // 重新打開：頁面自己先把還沒存的存好，再換成登入畫面
}
async function signOut() {
  if (navigator.onLine !== false) await Promise.race([sweep(), wait(6000)]);
  await Promise.race([call('bye'), wait(4000)]); save({ t: null }); noPhoto(); stopLine(); location.reload();
}

/* ------------------------------------------------------------ 這台裝置的使用者名單：登入的人一定在裡面，而且是現在練習的人 */
function people() { const j = get(PK); return isObj(j) && Array.isArray(j.pf) ? j : { v: 1, cur: '', pf: [], gs: {} }; }
function seat() {
  const j = people(), was = JSON.stringify(j), t = Date.now(), p = j.pf.find(x => isObj(x) && x.id === me.id);
  if (!p) j.pf.push({ id: me.id, name: me.name, c: me.c | 0, t, m: t }); else if (p.name !== me.name || p.x) { p.name = me.name; p.m = t; delete p.x; }
  j.cur = me.id; if (JSON.stringify(j) !== was) put(PK, j);
}

/* ------------------------------------------------------------ 這台裝置上各種記錄的讀和寫。key 和伺服器用的一樣 */
const lsKey = p => 'g' + p + 'math-v2';
function local(key, id) {
  id = id || me.id;
  if (key === 'typing') return get(TK + '-' + id);
  if (key === 'reward') { const j = get(RK), r = isObj(j) && isObj(j.p) ? j.p[id] : null; return isObj(r) ? r : null; }
  if (key === 'note') { const j = get(NK), a = isObj(j) && isObj(j.n) ? j.n[id] : null; return Array.isArray(a) && a.length ? { v: 1, i: a } : null; }
  const j = get(lsKey(key.slice(2))), r = isObj(j) && isObj(j.recs) ? j.recs[id] : null; return isObj(r) ? r : null;
}
function store(key, add) {                                    // 合進這台裝置的記錄；規則和伺服器一樣，比較新的那一份留下
  const m = mergeDoc(key, local(key), add); if (!m || !m[1]) return;
  if (key === 'typing') return put(TK + '-' + me.id, m[0]);
  if (key === 'reward') { const j = get(RK), o = isObj(j) && isObj(j.p) ? j : { v: 1, p: {} }; o.p[me.id] = m[0]; return put(RK, o); }
  if (key === 'note') { const j = get(NK), o = isObj(j) && isObj(j.n) ? j : { v: 1, n: {} }; o.n[me.id] = m[0].i; return put(NK, o); }
  const k = lsKey(key.slice(2)), j = get(k), o = isObj(j) && j.v === 2 ? j : { v: 2, u: Date.now(), sem: 1, theme: null, cur: me.id, pf: people().pf, recs: {} };
  if (!isObj(o.recs)) o.recs = {}; o.recs[me.id] = m[0];
  /* 沒有 v2 但有很舊的 v1（還沒有使用者的時候）：先不要建 v2，不然頁面就不會去讀 v1 了；頁面自己打開時會拿 */
  if (!isObj(j) && get('g' + key.slice(2) + 'math-v1')) return; put(k, o);
}
const KEYS = PAGES.map(p => 'r.' + p).concat('note', 'typing', 'reward');
const hasAny = (key, d) => !!d && (key === 'note' ? d.i.length > 0 : key === 'typing' ? !!(d.st && Object.keys(d.st).length) : key === 'reward' ? !!d.t : Object.keys(d.q || {}).length + Object.keys(d.days || {}).length > 0);
function hash(s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return s.length + '.' + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const marks = () => { const j = get(SK); return isObj(j) && isObj(j[me.id]) ? j[me.id] : {}; };
function mark(key, v, text) { const j = get(SK), o = isObj(j) ? j : {}, m = o[me.id] || (o[me.id] = {}); m[key] = [v, text]; put(SK, o); }

/* 補傳：這台裝置有、上次存進帳號之後又變過的，整份送上去，伺服器一題一題合起來 */
let sweeping = null;
function sweep() { return sweeping || (sweeping = doSweep().finally(() => { sweeping = null; })); }
async function doSweep() {
  const id = me && me.id; let all = true;
  for (const key of KEYS) {
    if (!me || me.id !== id) return false;
    const d = local(key); if (!hasAny(key, d)) continue;
    const h = hash(JSON.stringify(d)), m = marks()[key]; if (m && m[1] === h) continue;
    const r = await call('put', { k: key, d }); if (r.err === 'net') return false; if (r.err) { all = false; continue; }
    if (!me || me.id !== id) return false;
    if (r.d && !busyHere(key)) { store(key, r.d); mark(key, r.v, hash(JSON.stringify(local(key)))); } else mark(key, r.d ? 0 : r.v, h);
  }
  return all;
}
/* 拿下來：別台裝置存進帳號的。這一頁自己開著的那一份不動（頁面會自己拿，見下面的 db） */
const busyHere = key => key === 'r.' + C.page || key === C.page;
async function fetchAll(fresh) {
  const l = await call('list'); if (l.err) return false; let ch = false; const m = marks();
  for (const key of KEYS) {
    /* 伺服器沒有新的，這台裝置也還是上次記下的那樣，才跳過。還原過舊備份的話內容會不一樣：拿下來合，不會蓋掉 */
    if (!l.v[key] || (!fresh && (busyHere(key) || (m[key] && m[key][0] === l.v[key] && m[key][1] === hash(JSON.stringify(local(key))))))) continue;
    const r = await call('get', { k: key }); if (r.err || !me) return false;
    if (r.d) { const same = hash(JSON.stringify(local(key))) === (m[key] || [])[1]; store(key, r.d); const now = JSON.stringify(local(key)); if (same || JSON.stringify(r.d) === now) mark(key, r.v, hash(now)); else mark(key, r.v, ''); ch = true; }
  }
  if (ch) { try { window.dispatchEvent(new StorageEvent('storage', { key: null })); } catch (e) { /* 舊瀏覽器：下次打開就會看到 */ } }
  return true;
}

/* ------------------------------------------------------------ 第一次登入：把這台裝置以前的記錄搬進帳號。原本的不刪 */
const accountIds = () => Object.keys(isObj(get(SK)) ? get(SK) : {}).concat(state().ids || []);
function legacy(p) { const o = get('g' + p + 'math-v1'); return isObj(o) ? legacyOf(o) : null; }
function legacyOf(o) {                                        // 還沒有使用者的時候存的 v1，算第一位「小朋友」的
  const r = newRec(), ok = isObj(o.ok) ? o.ok : {}, a = isObj(o.a) ? o.a : {};
  Object.keys(Object.assign({}, a, ok)).forEach(id => { if (a[id] || ok[id]) r.q[id] = { v: a[id], ok: ok[id] === true, n: 0, w: 0, f: 0, d: 0, l: 1 }; }); return r;
}
const oldRec = (p, id) => local('r.' + p, id) || (id === 'p1' && !isObj(get(lsKey(p))) ? legacy(p) : null);
function oldOnes() {
  const taken = isObj(state().imp) ? state().imp : {}, ids = accountIds(), ps = people().pf.filter(p => isObj(p) && !p.x && /^p[a-z0-9]{1,16}$/.test(p.id)).map(p => [p.id, String(p.name || '小朋友')]);
  if (!ps.some(p => p[0] === 'p1')) ps.push(['p1', '小朋友']);
  return ps.filter(p => p[0] !== me.id && !ids.includes(p[0]) && !taken[p[0]]).map(([id, name]) => {
    let n = 0, did = 0; PAGES.forEach(p => { const r = oldRec(p, id); if (r) for (const q in r.q) { did++; if (r.q[q].ok) n++; } });
    const note = local('note', id), ty = local('typing', id) || (id === 'p1' ? get(TK) : null);
    return { id, name, n, note: note ? note.i.filter(x => !x.x).length : 0, any: did > 0 || !!note || hasAny('typing', ty) };
  }).filter(p => p.any);
}
async function take(id) {
  PAGES.forEach(p => { const r = oldRec(p, id); if (!r) return; const had = isObj(get(lsKey(p))); if (!had) { const o = { v: 2, u: Date.now(), sem: 1, theme: null, cur: me.id, pf: people().pf, recs: { [id]: r } }; put(lsKey(p), o); } store('r.' + p, r); });
  const note = local('note', id); if (note) { store('note', note); await copyPics(id); }
  const ty = local('typing', id) || (id === 'p1' ? get(TK) : null); if (ty) store('typing', ty);
  const rw = local('reward', id); if (rw) store('reward', rw);
  const s = state(); save({ imp: Object.assign({}, s.imp, { [id]: me.id }) });
}
/* 筆記本的照片和題目的圖在 IndexedDB，鍵的前面是使用者編號 */
function copyPics(id) {
  return new Promise(res => {
    const end = setTimeout(res, 8000), fin = () => { clearTimeout(end); res(); };
    try {
      const q = indexedDB.open('math-notes', 1); q.onupgradeneeded = () => q.result.createObjectStore('x'); q.onerror = q.onblocked = fin;
      q.onsuccess = () => { const db = q.result, tx = db.transaction('x', 'readwrite'), st = tx.objectStore('x'), cur = st.openCursor(); tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); fin(); };
        cur.onsuccess = () => { const c = cur.result; if (!c) return; const k = String(c.key); if (k.startsWith(id + '/')) st.put(c.value, me.id + k.slice(id.length)); c.continue(); }; };
    } catch (e) { fin(); }
  });
}
/* 把舊網址的記錄帶過來：開舊網址的 move/ 那一頁，它把那台瀏覽器裡的記錄用 postMessage 送回這裡，不用打密碼，也不經過別的伺服器。
   內容和首頁的備份檔一樣，所以也收備份檔。一律用合的，不會蓋掉現在的；同一台再帶一次也沒關係 */
const OWNK = /^(math-people-v1|math-reward-v1|math-notes-v1|g[a-z0-9]*math-v[12]|typing-market-v1(-.*)?|qfds\..*)$/, NOTK = new Set(['qfds.pid', 'qfds.room', 'qfds.roomInfo', 'qfds.sd.room']);
const PID = /^p[a-z0-9]{1,16}$/, parse = t => { try { return JSON.parse(t); } catch (e) { return null; } };
const picOK = (k, v) => /^p[a-z0-9]{1,16}\/n[a-z0-9]{4,30}\/[ps]$/.test(k) && (k.endsWith('/p') ? typeof v === 'string' && v.length < 4e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) : isObj(v) && typeof v.f === 'string' && typeof v.b === 'string' && v.f.length + v.b.length < 4e5);
function putPics(o) {
  const ks = isObj(o) ? Object.keys(o).filter(k => picOK(k, o[k])) : []; if (!ks.length) return Promise.resolve();
  return new Promise(res => {
    const end = setTimeout(res, 20000), fin = () => { clearTimeout(end); res(); };
    try {
      const q = indexedDB.open('math-notes', 1); q.onupgradeneeded = () => q.result.createObjectStore('x'); q.onerror = q.onblocked = fin;
      q.onsuccess = () => { const db = q.result, tx = db.transaction('x', 'readwrite'), st = tx.objectStore('x'); tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); fin(); }; ks.forEach(k => st.put(o[k], k)); };
    } catch (e) { fin(); }
  });
}
/* 備份檔可能是別台裝置的，兩台的第一位小朋友編號都是 p1：檔案裡的人一律換新編號，才不會和這台的混在一起 */
function renumber(j) {
  const map = {}, id = p => (PID.test(p) ? map[p] || (map[p] = 'p' + Math.random().toString(36).slice(2, 10) + 'f') : p), re = o => Object.fromEntries(Object.entries(isObj(o) ? o : {}).map(([k, v]) => [id(k), v])), d = {};
  for (const k in j.data) {
    const a = parse(j.data[k]), v2 = /^g[a-z0-9]*math-v2$/.test(k), v1 = /^g([a-z0-9]*)math-v1$/.exec(k);
    if (k === PK && isObj(a)) d[k] = { ...a, cur: '', pf: (Array.isArray(a.pf) ? a.pf : []).filter(isObj).map(p => ({ ...p, id: id(p.id) })) };
    else if (v2 && isObj(a)) d[k] = { ...a, cur: '', pf: [], recs: re(a.recs) };
    else if (v1) { if (!j.data['g' + v1[1] + 'math-v2'] && isObj(a)) { const r = legacyOf(a); d['g' + v1[1] + 'math-v2'] = { v: 2, u: 0, sem: 1, theme: null, cur: '', pf: [], recs: { [id('p1')]: r } }; } }
    else if (k === NK && isObj(a)) d[k] = { ...a, n: re(a.n) };
    else if (k === RK && isObj(a)) d[k] = { ...a, p: re(a.p) };
    else if (k === TK) d[TK + '-' + id('p1')] = a;
    else if (k.startsWith(TK + '-')) d[TK + '-' + id(k.slice(TK.length + 1))] = a;
    else d[k] = a;
  }
  const pics = {}; if (isObj(j.pics)) for (const k in j.pics) pics[k.replace(/^p[a-z0-9]{1,16}/, id)] = j.pics[k];
  const ps = d[PK] || (d[PK] = { v: 1, cur: '', pf: [], gs: {} }); Object.keys(map).forEach(o => { if (!ps.pf.some(p => p.id === map[o])) ps.pf.push({ id: map[o], name: '小朋友', c: 0, t: 1, m: 1 }); });
  return { app: 'math-backup', data: Object.fromEntries(Object.entries(d).filter(([, v]) => v != null).map(([k, v]) => [k, JSON.stringify(v)])), pics, ids: Object.values(map) };
}
/* 回傳帶了幾項；不是我們的檔回 -1，這台放不下回 -2 */
async function bringIn(j) {
  if (!isObj(j) || j.app !== 'math-backup' || !isObj(j.data)) return -1; let n = 0, full = false;
  const each = (mine, theirs, how) => { const o = isObj(mine) ? mine : {}; if (isObj(theirs)) for (const id in theirs) if (PID.test(id)) { const v = how(o[id], theirs[id]); if (v) o[id] = v; } return o; };
  const doc = key => (a, b) => { if (!isObj(b)) return null; const m = mergeDoc(key, isObj(a) ? a : null, b); return m && m[0]; };
  for (const k in j.data) {
    if (!OWNK.test(k) || NOTK.has(k) || typeof j.data[k] !== 'string') continue; const a = parse(j.data[k]), b = get(k); if (a == null) continue; n++; let v = b;
    const g = /^g([a-z0-9]*)math-v2$/.exec(k);
    if (k === PK) { const o = people(); (Array.isArray(a.pf) ? a.pf : []).forEach(p => { if (isObj(p) && PID.test(p.id) && !p.x && !o.pf.some(x => x.id === p.id)) o.pf.push(p); }); v = o; }
    else if (g) { if (!isObj(a.recs)) continue; v = isObj(b) && b.v === 2 ? b : { ...a, cur: me.id, recs: {} }; v.recs = each(v.recs, a.recs, doc('r.' + g[1])); }
    else if (k === NK) { if (!isObj(a.n)) continue; v = isObj(b) && isObj(b.n) ? b : { v: 1, n: {} }; v.n = each(v.n, a.n, (x, y) => { const m = mergeDoc('note', Array.isArray(x) ? { v: 1, i: x } : null, { v: 1, i: y }); return m && m[0].i; }); }
    else if (k === RK) { if (!isObj(a.p)) continue; v = isObj(b) && isObj(b.p) ? b : { v: 1, p: {} }; v.p = each(v.p, a.p, doc('reward')); }
    else if (k.startsWith(TK)) v = mergeDoc('typing', b, a)[0];
    else if (Array.isArray(a) && (b == null || Array.isArray(b))) { const l = b || [], has = new Set(l.map(x => JSON.stringify(isObj(x) && x.id ? x.id : x))); v = l.concat(a.filter(x => !has.has(JSON.stringify(isObj(x) && x.id ? x.id : x)))); if (k === 'qfds.games') v = v.slice(0, 300); }   // 棋譜
    else if (b == null) v = a;                                                                                          // 其他設定：這裡已經有的就留這裡的
    if (!put(k, v)) full = true;
  }
  await putPics(j.pics); return full ? -2 : n;
}
const asked = () => { const a = state().asked; return Array.isArray(a) ? a : []; }, nomore = () => save({ asked: [...new Set(asked().concat(me.id))].slice(-40) });
const seated = async id => { if (id) { sayView(cover(), '搬進來了', '正在存進你的帳號…'); await take(id); } nomore(); await Promise.race([sweep(), wait(25000)]); go(); };
/* same：從舊網址帶來的（同一台、同一個瀏覽器），上次選過的那一位直接再合一次，不用再問 */
async function arrived(j, same) {
  sayView(cover(), '正在帶過來…', '記錄多的話要等一下。'); const x = same ? j : isObj(j) && isObj(j.data) && j.app === 'math-backup' ? renumber(j) : j, n = await bringIn(x);
  if (n === -1) return bring('這個檔案不是練功房的備份。'); if (n === -2) return bring('這個瀏覽器的空間不夠，沒有全部帶過來。');
  const imp = isObj(state().imp) ? state().imp : {}, again = same ? Object.keys(imp).filter(id => imp[id] === me.id) : []; for (const id of again) await take(id);
  const old = oldOnes().filter(p => same || x.ids.includes(p.id)); if (again.length) return seated(''); if (old.length) return oldView(cover(), me.name, old, seated);
  askView(cover(), '沒有找到記錄', '這個瀏覽器在舊網址沒有練習記錄。平常是按主畫面的圖示，或用別的瀏覽器練的話，要從那裡帶。', [['好，開始練習', go], ['改用備份檔', () => fileIn(), 'lnk']]);
}
function fileIn() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.className = 'ml-file'; f.hidden = true; document.documentElement.append(f);
  f.onchange = async () => { const x = f.files && f.files[0]; f.remove(); if (x) { let t = ''; try { t = await x.text(); } catch (e) { /* 讀不到就當成不對的檔 */ } arrived(parse(t), false); } }; f.click();
}
let coming = null;
function openOld() {
  if (coming) window.removeEventListener('message', coming); const w = window.open(OLD_AT + 'move/', 'math-move'); if (!w) return bring('這個瀏覽器不讓開新分頁。可以改用備份檔：到舊網址的首頁按「備份記錄」。');
  let got = false; coming = e => { if (e.origin !== OLD || got || !isObj(e.data) || e.data.app !== 'math-backup') return; got = true; window.removeEventListener('message', coming); coming = null; try { e.source.postMessage({ k: 'got' }, OLD); } catch (x) { /* 那一頁已經關了 */ } try { w.close(); window.focus(); } catch (x) { /* 沒關係 */ } arrived(e.data, true); };
  window.addEventListener('message', coming);
  askView(cover(), '正在帶過來…', '舊網址會開在新的分頁，帶好會自己關掉。沒有關掉的話，回到這一頁看看。', [['再試一次', openOld], ['改用備份檔', () => fileIn(), 'lnk'], ['先不用', leave, 'lnk']]);
}
const leave = async () => { nomore(); await Promise.race([sweep(), wait(15000)]); go(); };
function bring(msg, first) {
  askView(cover(), first ? '以前在舊網址練過嗎？' : '把舊網址的記錄帶過來', msg || '題目、筆記、照片和棋局都會一起過來，舊的也會留著。', [['帶過來', openOld], [first ? '沒有，直接開始' : '先不用', leave, 'alt'], ['改用備份檔', () => fileIn(), 'lnk']]);
}
async function afterLogin() {
  const s = state(); save({ ids: [...new Set((s.ids || []).concat(me.id))].slice(-40) }); seat();
  sayView(cover(), me.name + '，你好', '正在拿你的練習記錄…'); await Promise.race([fetchAll(true), wait(20000)]);
  const old = oldOnes(); if (old.length) return oldView(cover(), me.name, old, seated);
  if (SAME && !asked().includes(me.id)) return bring('', true);
  await Promise.race([sweep(), wait(15000)]); go();
}
const go = () => location.reload();

/* ------------------------------------------------------------ window.claude 的替代品：頁面用 get / set 存記錄，這裡只送有變的題目 */
const seenDoc = {};                                           // key -> { v: 版本, d: 伺服器上的內容, at: 什麼時候問的 }
const off = () => Object.assign(new Error('offline'), { code: 'unavailable' });
const copy = x => JSON.parse(JSON.stringify(x));
function keyOf(path) {
  const m = /^data\/users\/[^/]+\/([a-z]+)(?:-(p[a-z0-9]{1,16}))?(?:-(n[a-z0-9]{4,30}))?$/.exec(path) || [], [, kind, pid, nid] = m;
  if (kind === 'typing') return 'typing'; if (!me || pid !== me.id) return '';
  return kind === 'rec' && PAGES.includes(C.page) ? 'r.' + C.page : kind === 'reward' ? 'reward' : kind === 'note' ? 'note' : kind === 'nsnap' && nid ? 'pic.' + nid : '';
}
function delta(key, was, now) {
  if (!/^r\./.test(key) || !was) return key === 'note' && was ? { v: 1, i: now.i.filter(x => { const o = was.i.find(y => y.id === x.id); return !o || JSON.stringify(o) !== JSON.stringify(x); }) } : now;
  const o = { u: now.u, q: {}, days: {}, un: {} }; for (const k of ['q', 'days', 'un']) for (const id in now[k]) if (JSON.stringify(now[k][id]) !== JSON.stringify((was[k] || {})[id])) o[k][id] = now[k][id]; return o;
}
async function readDoc(key) {
  const c = seenDoc[key]; if (c && line === 'on' && Date.now() - c.at < 20000) return c;
  const r = await call('get', { k: key, v: c ? c.v : 0 }); if (r.err || !me) throw off();
  return (seenDoc[key] = r.same ? { v: c.v, d: c.d, at: Date.now() } : { v: r.v, d: r.d || null, at: Date.now() });
}
function ref(path) {
  const key = keyOf(path), snap = d => ({ exists: !!d, data: () => copy(d), metadata: { fromCache: false, hasPendingWrites: false } });
  if (!key) return { get: async () => snap(/\/profiles$/.test(path) ? { v: 1, list: people().pf.filter(p => p.id === me.id) } : null), set: async () => {}, delete: async () => {}, onSnapshot: () => () => {} };
  const o = {
    get: async () => snap((await readDoc(key)).d),
    set: async d => {
      const c = seenDoc[key], x = delta(key, c && c.d, d), r = await call('put', { k: key, d: x, b: c ? c.v : 0 }); if (r.err || !me) throw off();
      seenDoc[key] = { v: r.v, d: r.d || copy(d), at: Date.now() }; if (KEYS.includes(key)) mark(key, r.v, hash(JSON.stringify(d)));
    },
    delete: async () => { delete seenDoc[key]; await call('del', { k: key }); },
    onSnapshot: (ok, no) => { let on = true; const look = () => o.get().then(s => on && ok(s), e => on && no && no(e)); look(); return () => { on = false; }; },
  };
  return o;
}
function shim() { window.claude = { use: async n => (n === 'user' ? { id: async () => me && me.id } : n === 'db' ? { doc: ref } : null) }; }

/* ------------------------------------------------------------ 開著頁面的連線：管理者一按踢掉，這裡馬上知道。連不上就每 30 秒問一次 */
const ears = {};
/* 練習頁只跟小鎮說「人在哪一館」，聊天的東西一律不收、不載入。首頁由小鎮自己說 */
const ROOM = /^[3-6]$/.test(C.page) ? 'math' : ((/^(chi|eng|imc)[3-6]$/.exec(C.page) || [])[1] || { wego: 'wego', typing: 'typing', boardgames: 'board', lab: 'sci' }[C.page] || '');
let line = 'off', ws = null, tries = 0, timer = 0, beat = 0, pong = 0;
function stopLine() { line = 'end'; clearTimeout(timer); clearInterval(beat); if (ws) { ws.onclose = null; try { ws.close(); } catch (e) { /* 已經關了 */ } ws = null; } }
function later(ms) { clearTimeout(timer); if (line !== 'end') timer = setTimeout(openLine, ms); }
function openLine() {
  if (!me || line === 'end' || ws || document.hidden) return;
  try { ws = new WebSocket(API.replace(/^http/, 'ws') + '/ws'); } catch (e) { return later(30000); }
  const w = ws, dead = setTimeout(() => w.close(), 12000);
  w.onopen = () => w.send(JSON.stringify({ t: state().t }));
  w.onmessage = e => {
    if (e.data === 'pong') { pong = Date.now(); return; }
    let j = null; try { j = JSON.parse(e.data); } catch (x) { return; }
    if (j.k === 'ok') { clearTimeout(dead); line = 'on'; tries = 0; pong = Date.now(); clearInterval(beat); beat = setInterval(() => { if (Date.now() - pong > 75000) return w.close(); try { w.send('ping'); } catch (x) { /* 等 onclose */ } }, 30000); if (!sweptOnce) startSweep(); if (ROOM) w.send(JSON.stringify({ k: 'ch', o: 'room', r: ROOM })); }
    else if (j.k === 'bye') bye(j.why);
    else if (isObj(j)) (ears[j.k] || []).slice().forEach(f => { try { f(j); } catch (x) { console.error(x); } });
  };
  w.onclose = () => { clearTimeout(dead); clearInterval(beat); if (ws === w) ws = null; if (line === 'end') return; line = 'off'; tries++; if (tries === 1 && !document.hidden) call('hello'); later(Math.min(30000, 2000 * 2 ** Math.min(4, tries))); };
}
let sweptOnce = false;
function startSweep() { sweptOnce = true; setTimeout(() => { if (me) sweep(); }, 5000); }

/* ------------------------------------------------------------ 頁面上看到的：只剩自己，換人改成登出 */
const CSS = id => '.whorow:not([data-pid="' + id + '"]),.whoadd,.whof [data-act="manage"],.whobar [data-act="who"],.rectabs button:not([data-pid="' + id + '"]),#chips .chip:not([data-pid="' + id + '"]),#who>p:not(.ml-tip){display:none!important}'
  + '.ml-out{min-height:48px;padding:6px 18px;border-radius:999px;border:1.5px solid currentColor;background:none;font:inherit;cursor:pointer;color:inherit;opacity:.85}#who .chips{display:inline-flex;margin-right:10px;vertical-align:middle}#who>.ml-tip{margin:10px 0 0}';
function button(text, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ml-out'; b.textContent = text; b.onclick = fn; return b; }
function dress() {
  const st = document.createElement('style'); st.textContent = CSS(me.id); document.head.append(st);
  const w = document.getElementById('who'); if (!w) { const f = document.querySelector('.whof'); if (f) f.append(button('登出，換別人', signOut)); return; }
  const out = button('登出', async () => { out.disabled = true; out.textContent = '登出中…'; await signOut(); }); w.append(out);
  if (oldOnes().length) { const b = button('把以前的記錄搬進來', () => oldView(cover(), me.name, oldOnes(), id => (id ? seated(id) : go()))); b.style.marginLeft = '8px'; w.append(b); }
  if (SAME) { const b = button('把舊網址的記錄帶過來', () => bring()); b.style.marginLeft = '8px'; w.append(b); }
  const p = document.createElement('p'); p.className = 'ml-tip'; p.textContent = '記錄存在你的帳號裡，換裝置登入也看得到。' + loginNote(state().keep); w.append(p);
}

/* ------------------------------------------------------------ 開始 */
/* 給獎品屋、聊天用：call 問伺服器；on(代號, fn) 收伺服器送來的（回傳的函式叫一次就不收了）；send 走開著的連線，沒連上回 false */
window.MATH_LOGIN_API = { signOut, sweep, state: () => ({ me, line }), call: (op, b) => (me ? call(op, b) : Promise.resolve({ err: 'out' })),
  on: (k, f) => { (ears[k] || (ears[k] = [])).push(f); return () => { ears[k] = ears[k].filter(x => x !== f); }; },
  send: o => { if (line !== 'on' || !ws || ws.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; } };
const now0 = state().t || '';
window.addEventListener('storage', e => { if (e.key === K && (state().t || '') !== now0) location.reload(); });        // 別的分頁登入或登出了
if (!me) {
  const shut = needs(), msg = state().msg || ''; if (msg) save({ msg: null });
  /* 還沒登入：蓋住頁面，也叫教材頁和筆記本先不要存東西（它們看到這個名字就不存），免得和等一下登入的人混在一起 */
  if (shut) { window.MATH_PLAIN_STORE = true; gate(msg); }
  call('hello').then(r => {
    if (r.me) { save({ t: 'cookie', me: r.me }); return location.reload(); }                                              // 整站上鎖時：cookie 還在，只是這裡的記錄被瀏覽器清掉了
    if (!r.err && needs() !== shut) location.reload();                                                                    // 管理者改了哪些要登入
  });
  return;
}
seat(); shim();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dress); else dress();
call('hello').then(r => {
  if (!r.me || !me) return;
  if (C.page === 'gate') { let n = 0; try { n = +sessionStorage.getItem('ml-n') || 0; sessionStorage.setItem('ml-n', n + 1); } catch (e) { n = 9; } if (n < 3) location.reload(); else gate(''); return; }
  try { sessionStorage.removeItem('ml-n'); } catch (e) { /* 不能存就算了 */ }
  if (r.me.name !== me.name || r.me.c !== me.c) { me = r.me; save({ me }); seat(); }
  if (C.page === 'home') fetchAll(false);
  if (!sweptOnce) startSweep();
});
openLine();
window.addEventListener('online', () => { if (!me) return; tries = 0; if (ws) { try { ws.send('ping'); } catch (e) { /* 等 onclose */ } } else openLine(); call('hello').then(r => { if (r.me) sweep(); }); });   // 一連上就問一次：沒網路的時候有沒有被踢掉
document.addEventListener('visibilitychange', () => {
  if (!me || document.hidden) return;
  if (line === 'on' && ws && Date.now() - pong > 60000) ws.close(); else if (line !== 'on') { tries = 0; openLine(); }
  call('hello');
});
setInterval(() => { if (me && !document.hidden && line !== 'on') call('hello'); }, 30000);
setInterval(() => { if (me && !document.hidden) sweep(); }, 300000);
})();
