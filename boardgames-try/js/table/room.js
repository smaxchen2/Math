// What may happen in a room of a game at a table: two to six seats, some of them for the computer. One plain function for the server and the page.
// The full state holds the seed, and with it every hidden card. `shown` makes what one player may see; only that leaves the server.
import { RULES } from './games.js';
import { newSeed } from './game.js';
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, n), no = (why) => ({ error: why }), LEVELS = ['easy', 'normal', 'hard', 'max'], person = (p) => ({ id: p.id, name: text(p.name, 16) || '玩家', hero: text(p.hero, 20) });
export const isTable = (kind) => typeof kind === 'string' && Object.hasOwn(RULES, kind);
export const canBot = (kind) => !!(RULES[kind].open || RULES[kind].bot);
export function newTable({ kind, opts, side, host }) {
  if (!isTable(kind)) return no('沒有這種遊戲'); const R = RULES[kind], o = R.clean(opts && typeof opts === 'object' ? opts : {}), seats = Array(R.seats(o)).fill(null); seats[Number.isInteger(side) && side >= 0 && side < seats.length ? side : 0] = person(host);
  return { v: 2, kind, opts: o, host: host.id, seats, seed: newSeed(), moves: [], gave: null, started: false, round: 1, ok: [], n: 1 };
}
export const seatOf = (s, id) => s.seats.findIndex((p) => p?.id === id);
export function gameOf(s) { const G = new RULES[s.kind].Game(s.opts, s.seed); for (const [seat, m] of s.moves) G.play(seat, m); if (s.gave != null) G.give(s.gave); return G; }
export const botDue = (s, G = s.started && gameOf(s)) => (G && !G.end ? G.due().find((i) => s.seats[i]?.bot) ?? -1 : -1);
// Returns the next state, the same object when nothing changes, or {error}. `on` says which seats are connected, where that is known.
export function stepTable(old, a, id, on = null) {
  const s = structuredClone(old), R = RULES[s.kind], me = seatOf(s, id), done = () => { s.n++; return s; }, begin = () => { s.started = true; return done(); };
  if (a.t === 'join') { if (me >= 0) { if (!s.seats[me].bot) return old; delete s.seats[me].bot; return done(); } const free = s.seats.indexOf(null); if (free < 0) return no(s.started ? '這一桌已經開始了' : '這間房已經坐滿了'); s.seats[free] = person({ ...a, id }); return s.seats.includes(null) ? done() : begin(); }
  if (a.t === 'bot') { const G = s.started && gameOf(s), i = G ? botDue(s, G) : -1; if (i < 0 || !R.bot || (a.at != null && a.at !== s.moves.length)) return old; const m = R.bot(G.view(i), s.seats[i].bot, s.opts); if (!G.play(i, m)) return no('電腦走錯了'); s.moves.push([i, m]); return done(); }
  if (me < 0) return no('你不在這間房裡');
  switch (a.t) {
    case 'start': { if (s.started) return old; if (id !== s.host) return no('要由開房間的人開始'); if (!canBot(s.kind)) return no('要等人到齊'); const level = LEVELS.includes(a.level) ? a.level : 'normal'; s.seats = s.seats.map((p) => p || { id: '', name: '', hero: '', bot: level }); return begin(); }
    case 'move': {
      if (!s.started) return no('要等人到齊才能開始'); const seat = a.seat ?? me; if (seat !== me && !(R.open && s.seats[seat]?.bot)) return no('這不是你的位子'); if (!R.free && a.at !== s.moves.length) return seat === me ? no('盤面已經更新，請再走一次') : old;
      const G = gameOf(s); if (G.end) return no('這盤已經結束'); if (typeof a.m !== 'string' || a.m.length > 200) return no('看不懂這一步'); if (!G.due().includes(seat)) return seat === me ? no('還沒輪到你') : old; const why = G.why(seat, a.m); if (why) return no(why); if (s.moves.length >= 3000) return no('這盤太長了'); G.play(seat, a.m); s.moves.push([seat, a.m]); return done();
    }
    case 'resign': if (!s.started || gameOf(s).end) return old; if (s.seats.length === 2) s.gave = me; else if (canBot(s.kind)) s.seats[me].bot = 'normal'; else return no('這個遊戲不能認輸'); return done();
    // The computer plays on for someone whose connection is gone. They get the seat back when they return.
    case 'sub': { const p = s.seats[a.seat]; if (!s.started || !p || p.bot || a.seat === me) return old; if (!canBot(s.kind)) return no('這個遊戲不能請電腦代打'); if (on?.[a.seat]) return no('他還在線上'); p.bot = 'normal'; return done(); }
    case 'again': { if (!s.started) return old; const G = gameOf(s); if (!G.end) return old; if (!s.ok.includes(me)) s.ok.push(me); if (!s.seats.every((p, i) => p.bot || s.ok.includes(i) || on?.[i] === false)) return done(); if (R.next) s.opts = R.next(s.opts, G); else if (s.seats.length === 2) s.seats.reverse(); s.seed = newSeed(); s.moves = []; s.gave = null; s.ok = []; s.round++; return done(); }
    default: return no('看不懂這個動作');
  }
}
export function shown(s, id) {
  const my = seatOf(s, id), G = s.started ? gameOf(s) : null; return { v: 2, kind: s.kind, opts: s.opts, host: s.host, seats: s.seats.map((p) => p && { id: p.id, name: p.name, hero: p.hero, bot: p.bot }), started: s.started, round: s.round, ok: s.ok, n: s.n, my, view: G ? G.view(my) : null, ended: G?.end || null, ...(G?.end && { seed: s.seed, moves: s.moves }) };
}
