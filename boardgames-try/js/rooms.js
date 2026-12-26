// Two ways to reach the same room: this page's own shared storage, or our small server. Both give {act, leave} and call `on`.
import { newRoom, step } from './room-logic.js';
import { load, save } from './storage.js';
// Games at a table have rules of their own for a room; that file loads when a room needs it.
const TWO = { newRoom, step, shown: (s) => s, same: null }, ALL = ['go', 'xiangqi', 'chess', 'gomoku', 'othello', 'sudoku'];
const logic = async (kind) => { if (ALL.includes(kind)) return TWO; const t = await import('./table/room.js'); return { newRoom: (o) => t.newTable(o), step: t.stepTable, shown: t.shown }; };
export const myId = () => { let i = load('pid', null); if (!i) { i = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); save('pid', i); } return i; };
const same = (a, b) => a.moves.join() === b.moves.join() && ['ended', 'ask', 'dead', 'ok', 'round', 'done', 'cells'].every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k])) && a.seats.every((p, i) => p?.id === b.seats[i]?.id);
const code6 = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
export const cleanCode = (s) => String(s).replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/\D/g, '').slice(0, 6);
// Shared storage of a Claude artifact: one document for each room. For devices that can open this same page.
export class DbRooms {
  constructor(db) { this.db = db; this.id = myId(); }
  async create(o, me) { for (let i = 0; i < 5; i++) { const code = code6(), ref = this.db.doc('rooms/' + code), had = await ref.get(); if (had.exists && Date.now() - (had.data().at || 0) < 864e5) continue; const s = (await logic(o.kind)).newRoom({ ...o, host: { ...me, id: this.id } }); if (s.error) throw new Error(s.error); await ref.set({ s, at: Date.now() }); return code; } throw new Error('房號都用完了，請再試一次'); }
  async open(code, me, on, lost) {
    const ref = this.db.doc('rooms/' + code); let now = null, chain = Promise.resolve(), closed = false, L = TWO;
    // A read may come from an old local copy, so never build on anything older than what was already seen.
    const latest = async () => { for (let i = 0; ; i++) { const snap = await ref.get(), s = snap.exists ? snap.data().s : null; if (now && (!s || now.n > s.n)) return now; if (s && (now || !snap.metadata?.fromCache || i > 4)) return s; if (!s && (!snap.metadata?.fromCache || i > 4)) throw new Error('找不到這間房'); await new Promise((r) => setTimeout(r, 400)); } };
    const act = (a) => { const run = async () => { const cur = await latest(); if (cur.v === 2 && L === TWO) L = await logic(cur.kind); const s = L.step(cur, a, this.id); if (s.error) throw new Error(s.error); if (s.n !== cur.n) await ref.set({ s, at: Date.now() }); see(s); return s; }; const p = chain.then(run, run); chain = p.catch(() => {}); return p; };
    const see = (s) => { if (closed || (now && (s.n < now.n || (s.n === now.n && (s.v === 2 ? JSON.stringify(s) === JSON.stringify(now) : same(s, now)))))) return; now = s; on(L.shown(s, this.id)); };
    await act({ t: 'join', ...me }); const off = ref.onSnapshot((snap) => { if (snap.exists) see(snap.data().s); }, () => !closed && lost?.('連線中斷了')); return { code, me: this.id, act, leave() { closed = true; off(); } };
  }
}
// Our server: a WebSocket for each room. Comes back by itself after a dropped connection.
export class ServerRooms {
  constructor(base) { this.base = base.replace(/\/$/, ''); this.key = myId(); }
  async create(o, me) { const r = await fetch(this.base + '/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...o, key: this.key, name: me.name, hero: me.hero }) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || '開房失敗，請再試一次'); return j.code; }
  open(code, me, on, lost) {
    return new Promise((ok, no) => {
      let ws, id = null, now = null, closed = false, tries = 0, seq = 0, started = false; const wait = new Map();
      const room = { code, referee: true, get me() { return id; }, act: (a) => new Promise((y, n) => { if (ws?.readyState !== 1) return n(new Error('連線中斷，正在重新連線')); const k = ++seq; wait.set(k, { y, n }); ws.send(JSON.stringify({ k, a })); setTimeout(() => wait.delete(k) && n(new Error('對方的伺服器沒有回應')), 8000); }), leave() { closed = true; ws?.close(); } };
      const dial = () => {
        ws = new WebSocket(this.base.replace(/^http/, 'ws') + '/rooms/' + code); ws.onopen = () => ws.send(JSON.stringify({ hello: this.key, name: me.name, hero: me.hero, can: 2 }));
        ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.fatal) { closed = true; ws.close(); const er = new Error(d.fatal); return started ? lost?.(d.fatal) : no(er); } if (d.id) { id = d.id; tries = 0; } if (d.k) { const w = wait.get(d.k); wait.delete(d.k); d.error ? w?.n(new Error(d.error)) : w?.y(d.s); } if (d.s && (!now || d.s.n >= now.n)) { now = d.s; on(d.s, d.online); } if (!started && id && now) { started = true; ok(room); } };
        ws.onclose = () => { wait.forEach((w) => w.n(new Error('連線中斷'))); wait.clear(); if (closed) return; if (!started && tries > 2) return no(new Error('連不上伺服器')); lost?.('連線中斷，正在重新連線'); setTimeout(dial, Math.min(8000, 500 * 2 ** tries++)); };
      }; dial();
    });
  }
}
