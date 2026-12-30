/* 小學練功房的登入伺服器（Cloudflare Worker）。
   POST /api        學生：登入、登出、存取自己的練習記錄（網頁 login.js 用）
   GET  /ws         學生：開著頁面時的連線，管理者踢人時馬上通知
   GET  /admin      管理頁；POST /admin/api 管理頁的動作（只認管理者的 cookie）
   GET  /parent     家長頁；POST /parent/api 家長的動作（只認家長的 cookie，只碰得到自己的小孩）
   其他網址         有放網站檔案（ASSETS）時：先檢查登入才給檔案。沒有時：什麼都沒有
   資料都在一個 Durable Object（store.js）裡 */
import ADMIN from './admin.html';
import { Store } from './store.js';
export { Store };

const store = env => env.STORE.get(env.STORE.idFromName('main'));
const json = (x, h, status) => new Response(JSON.stringify(x), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, h) });
const cookie = (req, name) => { const m = new RegExp('(?:^|;\\s*)' + name + '=([^;]+)').exec(req.headers.get('cookie') || ''); return m ? m[1] : ''; };
const origins = env => String(env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const MAX = 3e6;

const TW = { TPE: '台北市', NWT: '新北市', TAO: '桃園市', TXG: '台中市', TNN: '台南市', KHH: '高雄市', KEE: '基隆市', HSZ: '新竹市', HSQ: '新竹縣', MIA: '苗栗縣', CHA: '彰化縣', NAN: '南投縣', YUN: '雲林縣', CYI: '嘉義市', CYQ: '嘉義縣', PIF: '屏東縣', ILA: '宜蘭縣', HUA: '花蓮縣', TTT: '台東縣', PEN: '澎湖縣', KIN: '金門縣', LIE: '連江縣' };
/* 從哪裡連進來：IP、電信業者、大概的縣市、裝置和瀏覽器的種類。整串 user agent 不留 */
function where(req, touch) {
  const cf = req.cf || {}, ua = req.headers.get('user-agent') || '', s = (x, n) => String(x || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
  const mac = /Macintosh/.test(ua);
  const dev = /iPhone|iPod/.test(ua) ? 'iphone' : /iPad/.test(ua) || (mac && touch) ? 'ipad' : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'android' : 'tablet') : /Windows/.test(ua) ? 'windows' : mac ? 'mac' : /CrOS/.test(ua) ? 'chromebook' : /Linux/.test(ua) ? 'linux' : 'other';
  const br = /\bLine\//i.test(ua) ? 'line' : /FBA[NV]|FB_IAB/.test(ua) ? 'facebook' : /Edg(e|A|iOS)?\//.test(ua) ? 'edge' : /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox|FxiOS/.test(ua) ? 'firefox' : /Chrome|CriOS/.test(ua) ? 'chrome' : /Safari|AppleWebKit/.test(ua) ? 'safari' : 'other';
  const city = cf.country === 'TW' ? TW[cf.regionCode] || s(cf.city || cf.region, 40) || '台灣' : [s(cf.city, 40), s(cf.country, 3)].filter(Boolean).join(' ');
  return { ip: s(req.headers.get('cf-connecting-ip') || '0.0.0.0', 45), isp: s(cf.asOrganization, 60), city, dev, br };
}
async function body(req) {
  if (+(req.headers.get('content-length') || 0) > MAX) return null;
  const t = await req.text(); if (t.length > MAX) return null;
  try { const j = JSON.parse(t); return j && typeof j === 'object' && !Array.isArray(j) && typeof j.op === 'string' ? j : null; } catch (e) { return null; }
}

/* ---- 放得到網站檔案時：先檢查登入 ---- */
const enc = new TextEncoder();
let key = null, need = null, needAt = 0;                       // 每個執行個體記一下，不用每個檔案都去問 Durable Object
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmac(env, text) {
  if (!key) key = await crypto.subtle.importKey('raw', enc.encode(await store(env).passKey()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
const PASS = 300;                                               // 通行證 5 分鐘：踢掉以後，直接打檔案網址最多還能用這麼久
const areaOf = p => (p.startsWith('/typing/') ? 'typing' : p.startsWith('/boardgames/') ? 'boardgames' : 'learn');
const OPEN = /^\/(login\/|icon-\d+\.png$|manifest\.webmanifest$|favicon\.ico$|robots\.txt$)/;
/* 瀏覽器可以自己留多久。每個檔案都算一次請求（免費方案一天 10 萬次），所以：網址有 ?v= 的，內容變了網址就會變，留一年；棋類的圖和引擎很少換，留一天。
   頁面本身和其他檔案每次都回來問，被踢掉的人打開任何一頁都只拿得到登入頁 */
function keepFor(p, url, r, h) {
  if (!r.ok && r.status !== 304 || /text\/html/.test(h.get('content-type') || '') || /\/$|\.html$/.test(p)) return 'private, no-cache';
  if (/^[0-9a-f]{6,64}$/.test(url.searchParams.get('v') || '')) return 'private, max-age=31536000, immutable';
  return /^\/boardgames\/(img|vendor)\//.test(p) ? 'private, max-age=86400' : 'private, no-cache';
}
async function site(req, env, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405 });
  const p = decodeURIComponent(url.pathname);
  if (OPEN.test(p)) { const r = await env.ASSETS.fetch(req), h = new Headers(r.headers), c = keepFor(p, url, r, h); if (!/no-cache/.test(c)) h.set('cache-control', c.replace('private', 'public')); else if (/\.(png|webmanifest|ico)$/.test(p)) h.set('cache-control', 'public, max-age=86400'); return new Response(r.body, { status: r.status, headers: h }); }
  if (!need || Date.now() - needAt > 60000) { need = await store(env).needs(); needAt = Date.now(); }
  let set = null, ok = !need[areaOf(p)];
  if (!ok) {
    const w = where(req), [a, exp, mac] = cookie(req, 'mlp').split('.');
    ok = !!mac && +exp > Date.now() / 1000 && mac === await hmac(env, a + '.' + exp + '.' + w.ip);
    if (!ok) {
      const r = await store(env).student({ op: 'hello', t: 'cookie' }, w, cookie(req, 'ml'));
      if (r.me) { ok = true; const e = Math.floor(Date.now() / 1000) + PASS; set = 'mlp=' + r.me.id + '.' + e + '.' + await hmac(env, r.me.id + '.' + e + '.' + w.ip) + '; Path=/; Max-Age=' + PASS + '; HttpOnly; Secure; SameSite=Lax'; }
    }
  }
  if (!ok) {
    if (!/\/$|\.html$/.test(p) && !/text\/html/.test(req.headers.get('accept') || '')) return new Response('', { status: 401, headers: { 'cache-control': 'no-store' } });
    const g = await env.ASSETS.fetch(new Request(new URL('/login/', url)));
    return new Response(g.body, { status: 401, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY' } });
  }
  const r = await env.ASSETS.fetch(req), h = new Headers(r.headers);
  h.set('cache-control', keepFor(p, url, r, h)); if (set) h.append('set-cookie', set);
  return new Response(r.body, { status: r.status, headers: h });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, from = req.headers.get('origin') || '', self = from === url.origin, okFrom = self || origins(env).includes(from);
    if (p === '/api') {
      const cors = okFrom ? { 'access-control-allow-origin': from, vary: 'origin' } : {};
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: Object.assign({ 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }, cors) });
      if (req.method !== 'POST' || !okFrom) return json({ err: 'no' }, cors, 403);
      const b = await body(req); if (!b) return json({ err: 'no' }, cors, 400);
      const r = await store(env).student(b, where(req, b.touch), self ? cookie(req, 'ml') : '');
      if (self && r.t) { cors['set-cookie'] = 'ml=' + r.t + '; Path=/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax'; r.t = 'cookie'; }
      if (self && b.op === 'bye') cors['set-cookie'] = 'ml=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
      return json(r, cors);
    }
    if (p === '/ws') {
      if (req.headers.get('upgrade') !== 'websocket' || !okFrom) return new Response('', { status: 403 });
      const w = where(req), h = new Headers({ upgrade: 'websocket', 'x-where': encodeURIComponent(JSON.stringify(w)) });
      if (self) h.set('x-ml', cookie(req, 'ml'));
      return store(env).fetch(new Request('https://store/ws', { headers: h }));
    }
    if (p === '/admin/api' || p === '/parent/api') {
      if (req.method !== 'POST' || !self) return json({ err: 'no' }, {}, 403);
      const b = await body(req), [who, ck, at] = p === '/admin/api' ? ['admin', 'mla', '/admin'] : ['parent', 'mlf', '/parent']; if (!b) return json({ err: 'no' }, {}, 400);
      const r = await store(env)[who](b, where(req, b.touch), cookie(req, ck)), h = {}, set = (v, age) => { h['set-cookie'] = ck + '=' + v + '; Path=' + at + '; Max-Age=' + age + '; HttpOnly; Secure; SameSite=Strict'; };
      if (who === 'admin' && b.op === 'set') need = null;
      if (r.t) { set(r.t, who === 'admin' ? 2592000 : 15552000); delete r.t; delete r.me; }
      if (b.op === 'bye') set('', 0);
      return json(r, h);
    }
    if (/^\/(admin|parent)\/?$/.test(p)) {
      if (p.endsWith('/')) return Response.redirect(url.origin + p.slice(0, -1), 302);
      const par = p === '/parent', units = env.ASSETS ? url.origin + '/login/units.json' : String(env.UNITS_URL || ''), n = b64(crypto.getRandomValues(new Uint8Array(16)));
      let uo = ''; try { uo = new URL(units).origin; } catch (e) { /* 沒設定：只顯示單元代號 */ }
      return new Response(ADMIN.replace('/*TITLE*/', par ? '練功房家長頁' : '練功房管理').replace('"/*ROLE*/"', par ? '"parent"' : '"admin"').replace('"/*UNITS*/"', () => JSON.stringify(units).replace(/</g, '\\u003c')).replace(/<script>/g, '<script nonce="' + n + '">'), { headers: {
        'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex',
        'content-security-policy': "default-src 'none'; script-src 'nonce-" + n + "'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; connect-src 'self' " + uo + "; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
    }
    if (env.ASSETS) return site(req, env, url);
    if (p === '/') return Response.redirect(url.origin + '/admin', 302);
    return new Response('', { status: 404 });
  },
};
