// 三國棋: Chinese chess for three. Three half boards of nine files and five ranks meet at a river with three arms. No screens in here.
// Point (s, r, f) belongs to half s; r is 0 at that player's back and 4 at the river, f runs from their left to their right. Seat s + 1 sits to the right of seat s.
import { TableGame } from '../table/game.js';
export const at = (s, r, f) => s * 45 + r * 9 + f, half = (p) => (p / 45) | 0, rank = (p) => ((p % 45) / 9) | 0, file = (p) => p % 9, left = (s) => (s + 2) % 3, right = (s) => (s + 1) % 3;
// Across the river: files on one's left lead to the neighbour on the left, those on the right to the right, the middle one to both.
const across = (p) => { const s = half(p), f = file(p); if (rank(p) < 4) return []; return [...(f <= 4 ? [at(left(s), 4, 8 - f)] : []), ...(f >= 4 ? [at(right(s), 4, 8 - f)] : [])]; };
export const NEAR = Array.from({ length: 135 }, (_, p) => { const s = half(p), r = rank(p), f = file(p); return [...(f > 0 ? [p - 1] : []), ...(f < 8 ? [p + 1] : []), ...(r > 0 ? [p - 9] : []), ...(r < 4 ? [p + 9] : across(p))]; });
// Straight lines from a point: each is [the points up to a fork, one way on, the other way on].
const down = (p) => { const l = []; for (let q = p; ; q -= 9) { l.push(q); if (rank(q) === 0) return l; } };
export const LINES = Array.from({ length: 135 }, (_, p) => { const f = file(p), l = [], r = [], b = [], u = []; for (let i = 1; i <= f; i++) l.push(p - i); for (let i = 1; f + i < 9; i++) r.push(p + i); for (let q = p; rank(q) > 0; ) b.push((q -= 9)); let q = p; while (rank(q) < 4) u.push((q += 9)); const on = across(q).map(down); return [[l], [r], [b], on.length === 1 ? [[...u, ...on[0]]] : [u, ...on]].filter((x) => x.some((y) => y.length)); });
// The four-sided fields, to find what lies diagonally. The three middle points of the river make a triangle, which has no diagonal.
const FIELDS = []; for (let s = 0; s < 3; s++) { for (let r = 0; r < 4; r++) for (let f = 0; f < 8; f++) FIELDS.push([at(s, r, f), at(s, r, f + 1), at(s, r + 1, f + 1), at(s, r + 1, f)]); for (let f = 0; f < 4; f++) FIELDS.push([at(s, 4, f), at(s, 4, f + 1), at(left(s), 4, 7 - f), at(left(s), 4, 8 - f)]); }
const SLANT = Array.from({ length: 135 }, () => []); for (const q of FIELDS) q.forEach((p, i) => SLANT[p].push(q[(i + 2) % 4]));
const DIST = NEAR.map((_, p) => { const d = Array(135).fill(9); d[p] = 0; let edge = [p]; for (let k = 1; k < 5; k++) { const next = []; for (const q of edge) for (const n of NEAR[q]) if (d[n] === 9) { d[n] = k; next.push(n); } edge = next; } return d; });
// A horse goes one point along a line, which must be free, and then diagonally on, away from where it came. As [leg, target].
export const HORSE = NEAR.map((l, p) => l.flatMap((leg) => SLANT[leg].filter((t) => DIST[p][t] === 3).map((t) => [leg, t])));
export const HORSE_FROM = Array.from({ length: 135 }, () => []); HORSE.forEach((l, p) => l.forEach(([leg, t]) => HORSE_FROM[t].push([p, leg])));
const palace = (p) => rank(p) < 3 && file(p) > 2 && file(p) < 6;
export const GUARD = NEAR.map((_, p) => (palace(p) ? SLANT[p].filter((t) => half(t) === half(p) && palace(t)) : [])), KING = NEAR.map((l, p) => (palace(p) ? l.filter((t) => half(t) === half(p) && palace(t)) : [])), PRIEST = NEAR.map((_, p) => { const s = half(p), r = rank(p), f = file(p), l = []; for (const a of [-1, 1]) for (const b of [-1, 1]) if (r + 2 * a >= 0 && r + 2 * a < 5 && f + 2 * b >= 0 && f + 2 * b < 9) l.push([at(s, r + a, f + b), at(s, r + 2 * a, f + 2 * b)]); return l; });
// A soldier from half h: forward only at home, then forward or sideways.
export const SOLDIER = [0, 1, 2].map((h) => NEAR.map((_, p) => (half(p) === h ? (rank(p) < 4 ? [p + 9] : across(p)) : [...(rank(p) ? [p - 9] : []), ...(file(p) ? [p - 1] : []), ...(file(p) < 8 ? [p + 1] : [])])));
export const SOLDIER_FROM = Array.from({ length: 135 }, () => []); SOLDIER.forEach((all, h) => all.forEach((l, p) => l.forEach((t) => SOLDIER_FROM[t].push([p, h]))));
// A piece is one number: 1 + kind + 7 × the half it began in + 21 × who owns it now. Kinds: general, guard, elephant, chariot, horse, cannon, soldier.
export const kind = (c) => (c - 1) % 7, from = (c) => (((c - 1) % 21) / 7) | 0, owner = (c) => ((c - 1) / 21) | 0, piece = (k, h, o = h) => 1 + k + 7 * h + 21 * o;
const BACK = [3, 4, 2, 1, 0, 1, 2, 4, 3];
export function setup() { const bd = Array(135).fill(0); for (let s = 0; s < 3; s++) { BACK.forEach((k, f) => (bd[at(s, 0, f)] = piece(k, s))); for (const f of [1, 7]) bd[at(s, 2, f)] = piece(5, s); for (const f of [0, 2, 4, 6, 8]) bd[at(s, 3, f)] = piece(6, s); } return bd; }
// Where the piece on p can go, without asking whether its general is safe afterwards.
export function reach(bd, p) {
  const c = bd[p], me = owner(c), k = kind(c), out = [], add = (t) => { if (!bd[t] || owner(bd[t]) !== me) out.push(t); };
  if (k === 0) KING[p].forEach(add); else if (k === 1) GUARD[p].forEach(add); else if (k === 2) { for (const [eye, t] of PRIEST[p]) if (!bd[eye]) add(t); } else if (k === 4) { for (const [leg, t] of HORSE[p]) if (!bd[leg]) add(t); } else if (k === 6) SOLDIER[from(c)][p].forEach(add);
  else for (const [head, ...ways] of LINES[p]) { let jumped = false; const walk = (l) => { for (const t of l) { if (!bd[t]) { if (!jumped) out.push(t); continue; } if (k === 3) { add(t); return false; } if (!jumped) { jumped = true; continue; } add(t); return false; } return true; }; if (walk(head)) { const j = jumped; for (const w of ways) { jumped = j; walk(w); } } }
  return [...new Set(out)];
}
// Which other players could take what stands on p, a general of `me`. Generals also attack each other along an open line.
export function attackers(bd, p, me) {
  const by = new Set(), other = (c) => c && owner(c) !== me; for (const [head, ...ways] of LINES[p]) { let n = 0; const walk = (l) => { for (const t of l) { const c = bd[t]; if (!c) continue; n++; if (n === 1 && other(c) && (kind(c) === 3 || kind(c) === 0)) by.add(owner(c)); if (n === 2) { if (other(c) && kind(c) === 5) by.add(owner(c)); return false; } } return true; }; if (walk(head)) { const k = n; for (const w of ways) { n = k; walk(w); } } }
  for (const [q, leg] of HORSE_FROM[p]) if (!bd[leg] && other(bd[q]) && kind(bd[q]) === 4) by.add(owner(bd[q])); for (const [q, h] of SOLDIER_FROM[p]) if (other(bd[q]) && kind(bd[q]) === 6 && from(bd[q]) === h) by.add(owner(bd[q])); return [...by];
}
export const generalOf = (bd, s) => bd.indexOf(piece(0, s));
export function safe(bd, a, b) { const c = bd[a], w = bd[b], me = owner(c); bd[b] = c; bd[a] = 0; const g = generalOf(bd, me), ok = g < 0 || !attackers(bd, g, me).length; bd[a] = c; bd[b] = w; return ok; }
export function movesOf(bd, s) { const l = []; for (let p = 0; p < 135; p++) if (bd[p] && owner(bd[p]) === s) for (const t of reach(bd, p)) if (safe(bd, p, t)) l.push([p, t]); return l; }
export const read = (m) => { const r = /^(\d{1,3})-(\d{1,3})$/.exec(m); return r && +r[1] < 135 && +r[2] < 135 ? [+r[1], +r[2]] : null; };
const NAMES = ['帥仕相俥傌炮兵', '將士象車馬包卒', '將士象車馬包卒'];
export const label = (c) => NAMES[from(c)][kind(c)];
export const WORTH = [0, 2, 2, 9, 4, 4.5, 1];
export class SanGame extends TableGame {
  deal() { this.bd = setup(); this.now = 0; this.alive = [true, true, true]; this.fell = []; this.by = null; this.last = null; this.calm = 0; this.seen = new Map(); this.log = []; this.note(); }
  get n() { return 3; }
  due() { return this.end ? [] : [this.now]; }
  key(bd = this.bd, turn = this.now) { return String.fromCharCode(48 + turn, ...bd.map((c) => 48 + c)); }
  note() { const k = this.key(); this.seen.set(k, { n: (this.seen.get(k)?.n || 0) + 1, at: this.log.length }); }
  after(s) { let t = s; do t = (t + 1) % 3; while (!this.alive[t]); return t; }
  // What a move would do to the count of positions: 'draw' for the third time. Whoever gave check with every move since the last time has to
  // stop ('ban'); as long as somebody else is doing that, nobody who only steps out of the way ends the game with it.
  third([a, b]) { if (this.bd[b]) return ''; const bd = this.bd.slice(), me = this.now; bd[b] = bd[a]; bd[a] = 0; const old = this.seen.get(this.key(bd, this.after(me))); if (!old || old.n < 2) return ''; const round = [...this.log.slice(old.at), [me, this.hits(bd, me)]], always = round.map((x) => x[0]).filter((s) => round.every((x) => x[0] !== s || x[1])); return always.includes(me) ? 'ban' : always.length ? '' : 'draw'; }
  hits(bd, me) { return [0, 1, 2].some((s) => s !== me && this.alive[s] && generalOf(bd, s) >= 0 && attackers(bd, generalOf(bd, s), s).includes(me)); }
  checks(bd = this.bd) { return [0, 1, 2].filter((s) => this.alive[s] && generalOf(bd, s) >= 0 && attackers(bd, generalOf(bd, s), s).length); }
  why(s, m) { const r = read(m); if (!r) return '看不懂這一步'; const c = this.bd[r[0]]; if (!c || owner(c) !== s) return '這不是你的棋'; if (!reach(this.bd, r[0]).includes(r[1])) return `${label(c)}不能這樣走`; if (!safe(this.bd, r[0], r[1])) return '這樣走，自己的將帥會被吃掉'; return this.third(r) === 'ban' && movesOf(this.bd, s).some((x) => this.third(x) !== 'ban') ? '不能一直將軍，請換一步' : ''; }
  act(s, m) {
    const r = read(m), [a, b] = r, took = this.bd[b], third = this.third(r); this.last = { seat: s, from: a, to: b, c: this.bd[a], took, out: [] }; this.bd[b] = this.bd[a]; this.bd[a] = 0; this.log.push([s, this.hits(this.bd, s)]); this.calm = took ? 0 : this.calm + 1; if (took && kind(took) === 0) this.fall(owner(took), s);
    // Whoever has no move left when their turn comes is out as well.
    let t = s; for (;;) { if (this.alive.filter(Boolean).length === 1) return this.finish(this.alive.indexOf(true), '另外兩國都出局了'); t = this.after(t); if (movesOf(this.bd, t).length) break; const by = attackers(this.bd, generalOf(this.bd, t), t).filter((x) => this.alive[x]); this.fall(t, by.length === 1 ? by[0] : s); }
    this.now = t; if (this.last.out.length) this.seen.clear(); if (third && !this.last.out.length) return this.tie('同樣的盤面出現三次'); if (this.calm >= 90) return this.tie('連續 90 步沒有吃棋'); this.note();
  }
  // A player falls: the general leaves the board and the army goes over to the one who brought them down.
  fall(s, by) { this.by = by; this.alive[s] = false; this.fell.unshift(s); this.last.out.push({ seat: s, by }); this.bd = this.bd.map((c) => (!c || owner(c) !== s ? c : kind(c) === 0 ? 0 : piece(kind(c), from(c), by))); this.calm = 0; }
  army(s) { return this.bd.reduce((v, c) => v + (c && owner(c) === s ? WORTH[kind(c)] : 0), 0); }
  rank(first) { const rest = [0, 1, 2].filter((s) => s !== first && this.alive[s]).sort((a, b) => this.army(b) - this.army(a)); return [...(first == null ? [] : [first]), ...rest, ...this.fell.filter((s) => s !== first)]; }
  finish(winner, why) { this.end = { winner, why, rank: this.rank(winner) }; }
  // After one player has fallen, a draw is a win for the one who brought them down.
  tie(why) { if (this.fell.length) { if (this.by != null && this.alive[this.by]) return this.finish(this.by, `${why}，滅掉一國的贏`); } this.finish(null, why); }
  give(s) { const rest = [0, 1, 2].filter((x) => x !== s && this.alive[x]).sort((a, b) => this.army(b) - this.army(a)); if (!this.alive[s]) return this.finish(rest[0], '先結束，兵力多的贏'); this.alive[s] = false; this.fell.unshift(s); this.finish(rest[0], '有人認輸，兵力多的贏'); }
  view(seat) { const ban = [], tie = []; let free = false; if (!this.end) for (const m of movesOf(this.bd, this.now)) { const t = this.third(m); if (t === 'ban') ban.push(m.join('-')); else if (t) tie.push(m.join('-')); else free = true; } if (!free && !tie.length) ban.length = 0; return { kind: 'san', n: 3, seat: seat < 0 ? 0 : seat, due: this.due(), moves: this.moves.length, end: this.end, bd: this.bd.slice(), alive: this.alive.slice(), fell: this.fell.slice(), by: this.by, last: this.last, check: this.end ? [] : this.checks(), ban, tie, calm: this.calm, army: [0, 1, 2].map((s) => this.army(s)) }; }
}
