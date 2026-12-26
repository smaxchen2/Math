// One object for each room code. It alone writes the room, so two players can never overwrite each other.
import { DurableObject } from 'cloudflare:workers';
import { newRoom, step } from './room-logic.js';
import { isTable, newTable, stepTable, shown, botDue } from './table/room.js';
import { RULES } from './table/games.js';
// Games at a table keep hidden cards here: every player is sent only their own view, and the computer seats think here.
const next = (s, a, id, on) => (isTable(s.kind) ? stepTable(s, a, id, on) : step(s, a, id)), view = (s, id) => (isTable(s.kind) ? shown(s, id) : s);
const DAY = 864e5, clip = (s) => String(s ?? '').slice(0, 40);
export class Room extends DurableObject {
  // A player's key stays secret: the other side sees only this short mark made from it.
  async mark(code, key) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code + ':' + key))); return [...b.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async create(code, o) {
    if (await this.ctx.storage.get('s')) return false; const s = (isTable(o.kind) ? newTable : newRoom)({ ...o, host: { id: await this.mark(code, o.key), name: clip(o.name), hero: clip(o.hero) } });
    await this.ctx.storage.put({ s, code }); await this.ctx.storage.setAlarm(Date.now() + DAY); return true;
  }
  fetch() { const [mine, theirs] = Object.values(new WebSocketPair()); if (this.ctx.getWebSockets().length >= 8) { theirs.accept(); theirs.send(JSON.stringify({ fatal: '這間房的連線太多了' })); theirs.close(1013); } else this.ctx.acceptWebSocket(theirs); return new Response(null, { status: 101, webSocket: mine }); }
  online(s, gone) { const on = new Set(this.ctx.getWebSockets().filter((w) => w !== gone && w.readyState === 1).map((w) => w.deserializeAttachment()?.id)); return s.seats.map((p) => !!p && on.has(p.id)); }
  tell(s, gone) { const online = this.online(s, gone); for (const w of this.ctx.getWebSockets()) { const id = w !== gone && w.deserializeAttachment()?.id; if (id) try { w.send(JSON.stringify({ s: view(s, id), online })); } catch { /* that side is gone */ } } this.think(s); }
  // The computer's turn comes after a moment. When nobody is connected it waits until someone returns.
  think(s) { if (!isTable(s.kind) || !RULES[s.kind].bot || this.busy || !this.online(s).some(Boolean) || botDue(s) < 0) return; this.busy = setTimeout(() => this.ctx.blockConcurrencyWhile(async () => { this.busy = 0; const cur = await this.ctx.storage.get('s'); if (!cur) return; const n = stepTable(cur, { t: 'bot' }, ''); if (n.error) return console.error(n.error); if (n.n !== cur.n) { await this.keep(n); this.tell(n); } }), RULES[s.kind].pace || 900); }
  async webSocketMessage(ws, data) {
    const bye = (why) => { ws.send(JSON.stringify({ fatal: why })); ws.close(1008); }; if (typeof data !== 'string' || data.length > 4096) return bye('訊息太長了'); let d; try { d = JSON.parse(data); } catch { return bye('看不懂這個訊息'); }
    const { s, code } = Object.fromEntries(await this.ctx.storage.get(['s', 'code'])), who = ws.deserializeAttachment()?.id; if (!s) return bye('找不到這間房');
    if (!who) {
      if (typeof d?.hello !== 'string' || !/^[0-9a-f]{24}$/.test(d.hello)) return bye('看不懂這個訊息'); if (isTable(s.kind) && d.can !== 2) return bye('這一頁是舊的，請重新整理再進房'); const id = await this.mark(code, d.hello), now = next(s, { t: 'join', name: clip(d.name), hero: clip(d.hero) }, id); if (now.error) return bye(now.error);
      ws.serializeAttachment({ id }); if (now !== s) await this.keep(now); ws.send(JSON.stringify({ id, s: view(now, id), online: this.online(now) })); return this.tell(now);
    }
    if (!d || typeof d !== 'object' || !d.a || typeof d.a !== 'object') return bye('看不懂這個訊息'); if (d.a.t === 'join' || d.a.t === 'bot') return; const now = next(s, d.a, who, this.online(s)); if (now.error) return ws.send(JSON.stringify({ k: d.k, error: now.error }));
    if (now.n !== s.n) { await this.keep(now); this.tell(now); } ws.send(JSON.stringify({ k: d.k, s: view(now, who) }));
  }
  async keep(s) { await this.ctx.storage.put('s', s); await this.ctx.storage.setAlarm(Date.now() + DAY); }
  async webSocketClose(ws) { const s = await this.ctx.storage.get('s'); if (s) this.tell(s, ws); }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  // A day without a move ends the room.
  async alarm() { for (const w of this.ctx.getWebSockets()) { try { w.send(JSON.stringify({ fatal: '這間房放太久，已經關閉' })); w.close(1000); } catch { /* already closed */ } } await this.ctx.storage.deleteAll(); }
}
