// The real server code with small stand-ins for what Cloudflare provides, so that no account and no extra package is needed.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const fake = { 'cloudflare:workers': 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', '@anthropic-ai/sdk': 'export default class {}' };
registerHooks({ resolve: (s, c, n) => (s in fake ? { url: 'data:text/javascript,' + encodeURIComponent(fake[s]), shortCircuit: true } : n(s, c)) });
const R0 = Response; globalThis.Response = class extends R0 { constructor(b, o = {}) { super(b, o.status === 101 ? { status: 200 } : o); if (o.status === 101) { this.up = true; this.webSocket = o.webSocket; } } };
// Everything that went over any connection, to look for things that should not be there.
export const wire = [];
class End { readyState = 1; peer = null; tag = null; inbox = null; send(t) { wire.push(t); const p = this.peer; queueMicrotask(() => p.readyState === 1 && p.inbox?.(t)); } close() { setTimeout(() => { if (this.readyState !== 1) return; this.readyState = 3; this.peer.readyState = 3; this.peer.shut?.(); this.shut?.(); }); } accept() {} serializeAttachment(v) { this.tag = structuredClone(v); } deserializeAttachment() { return this.tag; } }
globalThis.WebSocketPair = class { constructor() { this[0] = new End(); this[1] = new End(); this[0].peer = this[1]; this[1].peer = this[0]; } };
const { default: app, Room } = await import('../server/src/index.js');
export const rooms = new Map();
const site = 'https://play.test', counts = new Map();
const env = { ORIGINS: site, DAILY_MOVES: '1', METER: { idFromName: (n) => n, get: (n) => ({ take: async (max) => { const c = (counts.get(n) || 0) + 1; counts.set(n, c); return c <= max; }, count: async () => counts.get(n) || 0 }) }, ROOM: { idFromName: (n) => n, get: (n) => { if (!rooms.has(n)) { const kept = new Map(), socks = []; let line = Promise.resolve(); // Cloudflare lets no other message in while storage is being read or written, hence one line per room.
 const ctx = { storage: { get: async (k) => (Array.isArray(k) ? new Map(k.map((x) => [x, structuredClone(kept.get(x))])) : structuredClone(kept.get(k))), put: async (k, v) => { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) kept.set(a, structuredClone(b)); else kept.set(k, structuredClone(v)); }, setAlarm: async () => {}, deleteAll: async () => kept.clear() }, blockConcurrencyWhile: (f) => (line = line.then(f)), getWebSockets: () => socks.filter((s) => s.readyState === 1), acceptWebSocket: (s) => { socks.push(s); s.inbox = (t) => (line = line.then(() => room.webSocketMessage(s, t))); s.shut = () => room.webSocketClose(s); } }; const room = new Room(ctx, env); rooms.set(n, room); } return rooms.get(n); } } };
const call = (path, o = {}) => app.fetch(new Request('https://srv.test' + path, { ...o, headers: { origin: site, ...o.headers } }), env);
globalThis.fetch = async (u, o) => call(u.replace('https://srv.test', ''), o); globalThis.WebSocket = class { constructor(u) { call(u.replace('wss://srv.test', ''), { headers: { upgrade: 'websocket' } }).then((r) => { this.s = r.webSocket; this.s.inbox = (data) => this.onmessage({ data }); this.s.shut = () => this.onclose?.(); this.onopen(); }); } get readyState() { return this.s?.readyState ?? 0; } send(t) { this.s.send(t); } close() { this.s?.close(); } };
const { ServerRooms } = await import('../../js/rooms.js');
export const until = async (f, what) => { for (let i = 0; i < 100; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 5)); } assert.fail('waited for ' + what); }, client = (k) => { const c = new ServerRooms('https://srv.test'); c.key = k.repeat(24); return c; };
