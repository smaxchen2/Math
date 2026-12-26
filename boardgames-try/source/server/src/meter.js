// Counts one thing for one day (UTC), so that a cap holds across every visitor.
import { DurableObject } from 'cloudflare:workers';
export class Meter extends DurableObject {
  async count() { const c = await this.ctx.storage.get('c'); return c?.day === new Date().toISOString().slice(0, 10) ? c.n : 0; }
  async take(cap) { const day = new Date().toISOString().slice(0, 10), n = await this.count(); if (n >= cap) return false; await this.ctx.storage.put('c', { day, n: n + 1 }); await this.ctx.storage.setAlarm(Date.now() + 1728e5); return true; }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
