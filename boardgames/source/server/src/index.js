// The small server behind connected play and language model opponents. Rooms live in room.js, model calls in models.js.
import { newRoom } from './room-logic.js';
import { isTable, newTable } from './table/room.js';
import { ask, models, tidy } from './models.js';
export { Room } from './room.js';
export { Meter } from './meter.js';

const same = async (a, b) => { const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), [x, y] = [await h(String(a)), await h(String(b))]; let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return d === 0; };
async function body(req, max) { const t = await req.text(); if (t.length > max) return null; try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : null; } catch { return null; } }

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('origin'), ok = env.ORIGINS.split(',').map((s) => s.trim()).includes(origin);
    const head = { ...(ok && { 'access-control-allow-origin': origin }), vary: 'origin', 'access-control-allow-headers': 'content-type,x-pass', 'access-control-allow-methods': 'GET,POST', 'access-control-max-age': '86400', 'cache-control': 'no-store' };
    const send = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...head, 'content-type': 'application/json;charset=utf-8' } });
    if (!ok) return send({ error: '這個網站不能使用這個伺服器' }, 403);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    const ip = req.headers.get('cf-connecting-ip') || 'local', meter = (name) => env.METER.get(env.METER.idFromName(name));
    // The word that opens the language models. Thirty wrong tries from one address in a day, and it stops listening to that address.
    const pass = async () => { let given = ''; try { given = decodeURIComponent(req.headers.get('x-pass') || ''); } catch { /* not a word we sent */ } const wrong = meter('pass:' + ip); if (!env.PLAY_PASS || !given || (await wrong.count()) >= 30) return false; if (await same(given, env.PLAY_PASS)) return true; await wrong.take(1e9); return false; };
    try {
      if (url.pathname === '/rooms' && req.method === 'POST') {
        const o = await body(req, 1000); if (!o || typeof o.key !== 'string' || !/^[0-9a-f]{24}$/.test(o.key)) return send({ error: '看不懂這個要求' }, 400);
        if (!(await meter('rooms:' + ip).take(60))) return send({ error: '今天開太多房間了，明天再試' }, 429);
        const bad = isTable(o.kind) ? newTable({ kind: o.kind, opts: o.opts, side: o.side, host: { id: 'x' } }).error : newRoom({ kind: o.kind, size: o.size, side: o.side, mode: o.mode, puzzle: o.puzzle, rule: o.rule, host: { id: 'x' } }).error; if (bad) return send({ error: bad }, 400);
        for (let i = 0; i < 6; i++) { const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000)); if (await env.ROOM.get(env.ROOM.idFromName(code)).create(code, { kind: o.kind, size: o.size, side: isTable(o.kind) ? o.side : o.side === 1 ? 1 : 0, opts: isTable(o.kind) ? o.opts : undefined, mode: o.mode, puzzle: o.puzzle, rule: o.rule, key: o.key, name: o.name, hero: o.hero })) return send({ code }); }
        return send({ error: '房號都用完了，請再試一次' }, 503);
      }
      const m = url.pathname.match(/^\/rooms\/(\d{6})$/);
      if (m) { if (req.headers.get('upgrade') !== 'websocket') return send({ error: '要用連線方式打開' }, 426); if (!(await meter('join:' + ip).take(500))) return send({ error: '今天連線太多次了，明天再試' }, 429); return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req); }
      if (url.pathname === '/models' && req.method === 'GET') return send({ models: (await pass()) ? models(env) : [], pass: !!env.PLAY_PASS && models(env).length > 0 });
      if (url.pathname === '/move' && req.method === 'POST') {
        if (!(await pass())) return send({ error: '通關密語不對' }, 401);
        const o = await body(req, 12000), facts = o && tidy(o.facts), which = o && models(env).find((x) => x.id === o.model); if (!facts || !which) return send({ error: '看不懂這個要求' }, 400);
        if (!(await meter('moves').take(+env.DAILY_MOVES || 0))) return send({ error: '今天的 AI 步數用完了，明天再下' }, 429);
        return send({ text: await ask(env, which.id, facts, typeof o.bad === 'string' ? o.bad.replace(/[^\p{L}\p{N}+#=\-（）]/gu, '').slice(0, 24) : '') });
      }
      return send({ error: '沒有這個網址' }, 404);
    } catch (e) { console.error(e?.stack || e); return send({ error: e?.hint || '伺服器出了問題，請再試一次' }, e?.hint ? 502 : 500); }
  },
};
