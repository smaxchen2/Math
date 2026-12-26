// Mahjong for a room of four (js/table/room.js): one hand is one game, and what goes on from hand to hand travels in the settings.
// A move is a short string. Answers to a discard name the tile they are about, so that a late one can never touch the next tile:
// d12 throw, r12 throw and declare ready, w12 win, x12 pass, p12 three, k12 four, c7.12 a run from kind 7, h5 a hidden kong, a5 the fourth to a three.
import { TableGame, shuffle } from '../table/game.js';
import { startHand, afterHand, act, legal, view } from './game.js';
import { decide } from './mind.js';
import { DEFAULTS } from './tai.js';

const SHORT = { win: 'w', pass: 'x', pon: 'p', kan: 'k' }, LONG = { w: 'win', x: 'pass', p: 'pon', k: 'kan', h: 'hid', a: 'add' };
export const write = (m, v) => { const about = v.phase === 'play' ? v.drawn : v.last.id; return m.a === 'discard' ? (m.ready ? 'r' : 'd') + m.id : m.a === 'chi' ? `c${m.k}.${about}` : m.a === 'hid' ? 'h' + m.k : m.a === 'add' ? 'a' + m.k : SHORT[m.a] + about; };
export function read(t) { const c = /^c(\d{1,2})\.(\d{1,3})$/.exec(t); if (c) return { a: 'chi', k: +c[1], on: +c[2] }; const o = /^([drwxpkha])(\d{1,3})$/.exec(t); if (!o) return null; const n = +o[2]; return o[1] === 'd' || o[1] === 'r' ? { a: 'discard', id: n, ready: o[1] === 'r' } : o[1] === 'h' || o[1] === 'a' ? { a: LONG[o[1]], k: n } : { a: LONG[o[1]], on: n }; }

export class MahjongGame extends TableGame {
  deal(rnd) { const first = Math.floor(rnd() * 4); this.s = startHand(this.opts, shuffle([...Array(144).keys()], rnd), first); this.check(); }
  // Everyone who is asked about a discard may answer at the same time.
  due() { const { s } = this; return s.phase === 'play' ? [s.turn] : s.phase === 'over' ? [] : Object.keys(s.ask).map(Number).filter((i) => !s.said[i]); }
  why(seat, t) {
    const m = read(t), { s } = this; if (!m) return '看不懂這一步'; const o = legal(s, seat, !m.ready); if (!o) return '還沒輪到你';
    if (!o.play) return m.on !== s.last.id ? '那張牌已經過了' : m.a === 'pass' || (m.a === 'chi' ? o.chi?.includes(m.k) : o[m.a] === true) ? '' : '不能這樣拿';
    if (m.a === 'discard') return !o.discard.includes(m.id) ? (s.ready[seat] ? '聽牌以後只能打剛摸到的牌' : '你沒有這張牌') : m.ready && !o.ready.some((r) => r.k === m.id >> 2) ? '打這張還不能聽' : ''; if (m.a === 'win') return o.win && m.on === s.drawn ? '' : '還不能胡'; return o[m.a]?.includes?.(m.k) ? '' : '不能槓';
  }
  act(seat, t) { act(this.s, seat, read(t)); this.check(); }
  check() { const { s } = this; if (s.phase !== 'over') return; const r = s.result, w = r.type === 'draw' ? null : r.winner; this.last = afterHand(s).done; this.end = { winner: w, why: w == null ? '牌摸完了，沒有人胡' : r.from == null ? '自摸' : r.rob ? '搶槓' : '胡別人打的牌', last: this.last }; }
  // The settings of the next hand; after the last one a new match starts.
  next() { const { s } = this, { done, dealer, streak, round } = afterHand(s), o = { rounds: this.opts.rounds, tai: this.opts.tai }; return done ? o : { ...o, start: s.start, dealer, streak, round, no: s.no, scores: s.scores.slice(), won: s.won.slice() }; }
  // Who may claim a discard is a secret, because it tells what they hold. Others only learn that somebody is still thinking.
  view(seat, all = false) {
    const { s } = this, { waiting, log, ...v } = view(s, seat); void waiting; return { ...v, ...(all && { hands: s.hands }), kind: 'mahjong', n: 4, due: s.phase === 'claim' || s.phase === 'rob' ? [0, 1, 2, 3].filter((i) => i !== s.last.seat) : this.due(), moves: this.moves.length, end: this.end, final: !!this.end?.last, log: log.filter((e) => e.e !== 'draw') };
  }
}
export const cleanTai = (t) => Object.fromEntries(Object.entries(t && typeof t === 'object' ? t : {}).filter(([k, n]) => Object.hasOwn(DEFAULTS, k) && Number.isInteger(n) && n >= 0 && n <= 99 && n !== DEFAULTS[k]));
export const MAHJONG = { Game: MahjongGame, seats: () => 4, clean: (o) => ({ rounds: +o.rounds === 4 ? 4 : 1, tai: cleanTai(o.tai) }), free: true, pace: 650, bot: (v, level) => write(decide(v, level === 'max' ? 'hard' : level), v), next: (o, G) => G.next() };
