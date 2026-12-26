// One object for each room code. It alone writes the room, so two players can never overwrite each other.
import { DurableObject } from 'cloudflare:workers';
import { newRoom, step } from './room-logic.js';
const DAY = 864e5, clip = (s) => String(s ?? '').slice(0, 40);
export class Room extends DurableObject {
  // A player's key stays secret: the other side sees only this short mark made from it.
  async mark(code, key) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code + ':' + key))); return [...b.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async create(code, o) {
    if (await this.ctx.storage.get('s')) return false; const s = newRoom({ ...o, host: { id: await this.mark(code, o.key), name: clip(o.name), hero: clip(o.hero) } });
    await this.ctx.storage.put({ s, code }); await this.ctx.storage.setAlarm(Date.now() + DAY); return true;
  }
  fetch() { const [mine, theirs] = Object.values(new WebSocketPair()); if (this.ctx.getWebSockets().length >= 8) { theirs.accept(); theirs.send(JSON.stringify({ fatal: '這間房的連線太多了' })); theirs.close(1013); } else this.ctx.acceptWebSocket(theirs); return new Response(null, { status: 101, webSocket: mine }); }
  online(s, gone) { const on = new Set(this.ctx.getWebSockets().filter((w) => w !== gone && w.readyState === 1).map((w) => w.deserializeAttachment()?.id)); return s.seats.map((p) => !!p && on.has(p.id)); }
  tell(s, gone) { const t = JSON.stringify({ s, online: this.online(s, gone) }); for (const w of this.ctx.getWebSockets()) if (w !== gone && w.deserializeAttachment()?.id) try { w.send(t); } catch { /* that side is gone */ } }
  async webSocketMessage(ws, data) {
    const bye = (why) => { ws.send(JSON.stringify({ fatal: why })); ws.close(1008); }; if (typeof data !== 'string' || data.length > 4096) return bye('訊息太長了'); let d; try { d = JSON.parse(data); } catch { return bye('看不懂這個訊息'); }
    const { s, code } = Object.fromEntries(await this.ctx.storage.get(['s', 'code'])), who = ws.deserializeAttachment()?.id; if (!s) return bye('找不到這間房');
    if (!who) {
      if (typeof d?.hello !== 'string' || !/^[0-9a-f]{24}$/.test(d.hello)) return bye('看不懂這個訊息'); const id = await this.mark(code, d.hello), next = step(s, { t: 'join', name: clip(d.name), hero: clip(d.hero) }, id); if (next.error) return bye(next.error);
      ws.serializeAttachment({ id }); if (next !== s) await this.keep(next); ws.send(JSON.stringify({ id, s: next, online: this.online(next) })); return this.tell(next);
    }
    if (!d || typeof d !== 'object' || !d.a || typeof d.a !== 'object') return bye('看不懂這個訊息'); if (d.a.t === 'join') return; const next = step(s, d.a, who); if (next.error) return ws.send(JSON.stringify({ k: d.k, error: next.error }));
    if (next.n !== s.n) { await this.keep(next); this.tell(next); } ws.send(JSON.stringify({ k: d.k, s: next }));
  }
  async keep(s) { await this.ctx.storage.put('s', s); await this.ctx.storage.setAlarm(Date.now() + DAY); }
  async webSocketClose(ws) { const s = await this.ctx.storage.get('s'); if (s) this.tell(s, ws); }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  // A day without a move ends the room.
  async alarm() { for (const w of this.ctx.getWebSockets()) { try { w.send(JSON.stringify({ fatal: '這間房放太久，已經關閉' })); w.close(1000); } catch { /* already closed */ } } await this.ctx.storage.deleteAll(); }
}
