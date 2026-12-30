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
export { slot, newBook, at, mark, right, letter, whole, bonus, score, cleanLook, cleanBook, mergeBook, road, isO, pos };
