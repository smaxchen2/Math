// Made by tools/build-minds.mjs from js/san/. Change the files there, not this one.
(() => {
'use strict';
const M_table_game_js = (() => {
// What the games at a table have in common: seats, a list of [seat, move], dice that give the same result for the same seed,
// and `view(seat)`, which holds only what that seat may know. Screens, computer players and other people's phones get views, never the game.
class TableGame {
  constructor(opts = {}, seed = '') { this.opts = opts; this.seed = String(seed); this.begin(); }
  begin() { this.moves = []; this.end = null; this.deal(dice(this.seed)); }
  // Each game: deal(rnd), due() the seats that may act now, why(seat, move) '' or a reason, act(seat, move), view(seat).
  play(seat, m) { if (this.end || !this.due().includes(seat) || this.why(seat, m)) return false; this.moves.push([seat, m]); this.act(seat, m); return true; }
  rewind(k) { const old = this.moves.slice(0, Math.max(0, k)); this.begin(); for (const [s, m] of old) this.play(s, m); }
  get turn() { return this.due()[0] ?? -1; }
  result() { return this.end; }
}
// A random source from any text, for shuffles that every device can repeat.
function dice(text) {
  let h = 1779033703 ^ text.length; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  const word = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; let a = word(), b = word(), c = word(), d = word();
  const next = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; }; for (let i = 0; i < 12; i++) next(); return next;
}
function shuffle(list, rnd) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
const newSeed = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
return { TableGame };
})();
const M_san_rules_js = (() => {
// 三國棋: Chinese chess for three. Three half boards of nine files and five ranks meet at a river with three arms. No screens in here.
// Point (s, r, f) belongs to half s; r is 0 at that player's back and 4 at the river, f runs from their left to their right. Seat s + 1 sits to the right of seat s.
const { TableGame } = M_table_game_js;
const at = (s, r, f) => s * 45 + r * 9 + f, half = (p) => (p / 45) | 0, rank = (p) => ((p % 45) / 9) | 0, file = (p) => p % 9, left = (s) => (s + 2) % 3, right = (s) => (s + 1) % 3;
// Across the river: files on one's left lead to the neighbour on the left, those on the right to the right, the middle one to both.
const across = (p) => { const s = half(p), f = file(p); if (rank(p) < 4) return []; return [...(f <= 4 ? [at(left(s), 4, 8 - f)] : []), ...(f >= 4 ? [at(right(s), 4, 8 - f)] : [])]; };
const NEAR = Array.from({ length: 135 }, (_, p) => { const s = half(p), r = rank(p), f = file(p); return [...(f > 0 ? [p - 1] : []), ...(f < 8 ? [p + 1] : []), ...(r > 0 ? [p - 9] : []), ...(r < 4 ? [p + 9] : across(p))]; });
// Straight lines from a point: each is [the points up to a fork, one way on, the other way on].
const down = (p) => { const l = []; for (let q = p; ; q -= 9) { l.push(q); if (rank(q) === 0) return l; } };
const LINES = Array.from({ length: 135 }, (_, p) => { const f = file(p), l = [], r = [], b = [], u = []; for (let i = 1; i <= f; i++) l.push(p - i); for (let i = 1; f + i < 9; i++) r.push(p + i); for (let q = p; rank(q) > 0; ) b.push((q -= 9)); let q = p; while (rank(q) < 4) u.push((q += 9)); const on = across(q).map(down); return [[l], [r], [b], on.length === 1 ? [[...u, ...on[0]]] : [u, ...on]].filter((x) => x.some((y) => y.length)); });
// The four-sided fields, to find what lies diagonally. The three middle points of the river make a triangle, which has no diagonal.
const FIELDS = []; for (let s = 0; s < 3; s++) { for (let r = 0; r < 4; r++) for (let f = 0; f < 8; f++) FIELDS.push([at(s, r, f), at(s, r, f + 1), at(s, r + 1, f + 1), at(s, r + 1, f)]); for (let f = 0; f < 4; f++) FIELDS.push([at(s, 4, f), at(s, 4, f + 1), at(left(s), 4, 7 - f), at(left(s), 4, 8 - f)]); }
const SLANT = Array.from({ length: 135 }, () => []); for (const q of FIELDS) q.forEach((p, i) => SLANT[p].push(q[(i + 2) % 4]));
const DIST = NEAR.map((_, p) => { const d = Array(135).fill(9); d[p] = 0; let edge = [p]; for (let k = 1; k < 5; k++) { const next = []; for (const q of edge) for (const n of NEAR[q]) if (d[n] === 9) { d[n] = k; next.push(n); } edge = next; } return d; });
// A horse goes one point along a line, which must be free, and then diagonally on, away from where it came. As [leg, target].
const HORSE = NEAR.map((l, p) => l.flatMap((leg) => SLANT[leg].filter((t) => DIST[p][t] === 3).map((t) => [leg, t])));
const HORSE_FROM = Array.from({ length: 135 }, () => []); HORSE.forEach((l, p) => l.forEach(([leg, t]) => HORSE_FROM[t].push([p, leg])));
const palace = (p) => rank(p) < 3 && file(p) > 2 && file(p) < 6;
const GUARD = NEAR.map((_, p) => (palace(p) ? SLANT[p].filter((t) => half(t) === half(p) && palace(t)) : [])), KING = NEAR.map((l, p) => (palace(p) ? l.filter((t) => half(t) === half(p) && palace(t)) : [])), PRIEST = NEAR.map((_, p) => { const s = half(p), r = rank(p), f = file(p), l = []; for (const a of [-1, 1]) for (const b of [-1, 1]) if (r + 2 * a >= 0 && r + 2 * a < 5 && f + 2 * b >= 0 && f + 2 * b < 9) l.push([at(s, r + a, f + b), at(s, r + 2 * a, f + 2 * b)]); return l; });
// A soldier from half h: forward only at home, then forward or sideways.
const SOLDIER = [0, 1, 2].map((h) => NEAR.map((_, p) => (half(p) === h ? (rank(p) < 4 ? [p + 9] : across(p)) : [...(rank(p) ? [p - 9] : []), ...(file(p) ? [p - 1] : []), ...(file(p) < 8 ? [p + 1] : [])])));
const SOLDIER_FROM = Array.from({ length: 135 }, () => []); SOLDIER.forEach((all, h) => all.forEach((l, p) => l.forEach((t) => SOLDIER_FROM[t].push([p, h]))));
// A piece is one number: 1 + kind + 7 × the half it began in + 21 × who owns it now. Kinds: general, guard, elephant, chariot, horse, cannon, soldier.
const kind = (c) => (c - 1) % 7, from = (c) => (((c - 1) % 21) / 7) | 0, owner = (c) => ((c - 1) / 21) | 0, piece = (k, h, o = h) => 1 + k + 7 * h + 21 * o;
const BACK = [3, 4, 2, 1, 0, 1, 2, 4, 3];
function setup() { const bd = Array(135).fill(0); for (let s = 0; s < 3; s++) { BACK.forEach((k, f) => (bd[at(s, 0, f)] = piece(k, s))); for (const f of [1, 7]) bd[at(s, 2, f)] = piece(5, s); for (const f of [0, 2, 4, 6, 8]) bd[at(s, 3, f)] = piece(6, s); } return bd; }
// Where the piece on p can go, without asking whether its general is safe afterwards.
function reach(bd, p) {
  const c = bd[p], me = owner(c), k = kind(c), out = [], add = (t) => { if (!bd[t] || owner(bd[t]) !== me) out.push(t); };
  if (k === 0) KING[p].forEach(add); else if (k === 1) GUARD[p].forEach(add); else if (k === 2) { for (const [eye, t] of PRIEST[p]) if (!bd[eye]) add(t); } else if (k === 4) { for (const [leg, t] of HORSE[p]) if (!bd[leg]) add(t); } else if (k === 6) SOLDIER[from(c)][p].forEach(add);
  else for (const [head, ...ways] of LINES[p]) { let jumped = false; const walk = (l) => { for (const t of l) { if (!bd[t]) { if (!jumped) out.push(t); continue; } if (k === 3) { add(t); return false; } if (!jumped) { jumped = true; continue; } add(t); return false; } return true; }; if (walk(head)) { const j = jumped; for (const w of ways) { jumped = j; walk(w); } } }
  return [...new Set(out)];
}
// Which other players could take what stands on p, a general of `me`. Generals also attack each other along an open line.
function attackers(bd, p, me) {
  const by = new Set(), other = (c) => c && owner(c) !== me; for (const [head, ...ways] of LINES[p]) { let n = 0; const walk = (l) => { for (const t of l) { const c = bd[t]; if (!c) continue; n++; if (n === 1 && other(c) && (kind(c) === 3 || kind(c) === 0)) by.add(owner(c)); if (n === 2) { if (other(c) && kind(c) === 5) by.add(owner(c)); return false; } } return true; }; if (walk(head)) { const k = n; for (const w of ways) { n = k; walk(w); } } }
  for (const [q, leg] of HORSE_FROM[p]) if (!bd[leg] && other(bd[q]) && kind(bd[q]) === 4) by.add(owner(bd[q])); for (const [q, h] of SOLDIER_FROM[p]) if (other(bd[q]) && kind(bd[q]) === 6 && from(bd[q]) === h) by.add(owner(bd[q])); return [...by];
}
const generalOf = (bd, s) => bd.indexOf(piece(0, s));
function safe(bd, a, b) { const c = bd[a], w = bd[b], me = owner(c); bd[b] = c; bd[a] = 0; const g = generalOf(bd, me), ok = g < 0 || !attackers(bd, g, me).length; bd[a] = c; bd[b] = w; return ok; }
function movesOf(bd, s) { const l = []; for (let p = 0; p < 135; p++) if (bd[p] && owner(bd[p]) === s) for (const t of reach(bd, p)) if (safe(bd, p, t)) l.push([p, t]); return l; }
const read = (m) => { const r = /^(\d{1,3})-(\d{1,3})$/.exec(m); return r && +r[1] < 135 && +r[2] < 135 ? [+r[1], +r[2]] : null; };
const NAMES = ['帥仕相俥傌炮兵', '將士象車馬包卒', '將士象車馬包卒'];
const label = (c) => NAMES[from(c)][kind(c)];
const WORTH = [0, 2, 2, 9, 4, 4.5, 1];
class SanGame extends TableGame {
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
return { LINES, HORSE, HORSE_FROM, GUARD, KING, PRIEST, SOLDIER, SOLDIER_FROM, kind, from, owner, half, rank, file, movesOf };
})();
const M_san_mind_js = (() => {
// The computer players of 三國棋. They think as if the other two worked together against them: careful, and quick to search.
const { LINES, HORSE, HORSE_FROM, GUARD, KING, PRIEST, SOLDIER, SOLDIER_FROM, kind, from, owner, half, rank, file, movesOf } = M_san_rules_js;
const KIND = new Int8Array(64), OWN = new Int8Array(64), HOME = new Int8Array(64); for (let c = 1; c < 64; c++) { KIND[c] = kind(c); OWN[c] = owner(c); HOME[c] = from(c); } OWN[0] = -1;
const BASE = [0, 200, 200, 900, 400, 450, 100];
// What a piece is worth on a point, in hundredths of a soldier.
const VAL = Array.from({ length: 64 }, (_, c) => Int16Array.from({ length: 135 }, (_, p) => {
  if (!c) return 0; const k = kind(c), home = half(p) === from(c), own = owner(c) === from(c), r = rank(p), mid = 4 - Math.abs(file(p) - 4); let v = BASE[k];
  if (k === 0) return r ? -25 * r : mid === 4 ? 0 : -8; if (k === 1 || k === 2) return own ? v + (mid === 4 ? 6 : 0) : 25; if (k === 3) return v + (r ? 14 : home ? -14 : 24) + mid * 2; if (k === 4) return v + (home ? (r ? 0 : -35) : 25) + mid * 4 - (r === 0 && !home ? 30 : 0); if (k === 5) return v + (home ? (r === 2 ? mid * 5 : 0) : r === 0 ? 30 : 8) + mid;
  return home ? v + (r === 4 ? 25 + mid * 2 : mid * 2) : [115, 205, 215, 185, 160][r] + mid * 7;
}));
const RND = (() => { let x = 0x2545f491; const n = () => ((x ^= x << 13), (x ^= x >>> 17), (x ^= x << 5), x | 0); return [0, 1].map(() => Array.from({ length: 64 }, () => Int32Array.from({ length: 135 }, n))).concat([[Int32Array.from({ length: 3 }, n), Int32Array.from({ length: 3 }, n)]]); })();
const SIZE = 1 << 17, WIN = 1e6; let KEYS, INFO, SCORE, BEST;
class Mind {
  constructor(v, me) { this.bd = Int8Array.from(v.bd); this.me = me; this.alive = v.alive.slice(); this.sum = [0, 0, 0]; this.king = [-1, -1, -1]; this.a = 0; this.b = 0; this.nodes = 0; this.hist = new Int32Array(135 * 135); this.kill = Array.from({ length: 64 }, () => [0, 0]); this.bd.forEach((c, p) => { if (c) this.put(p, c); }); KEYS ??= new Int32Array(SIZE); INFO ??= new Int32Array(SIZE); SCORE ??= new Int32Array(SIZE); BEST ??= new Int32Array(SIZE); KEYS.fill(0); }
  put(p, c) { this.sum[OWN[c]] += VAL[c][p]; if (KIND[c] === 0) this.king[OWN[c]] = p; this.a ^= RND[0][c][p]; this.b ^= RND[1][c][p]; }
  drop(p, c) { this.sum[OWN[c]] -= VAL[c][p]; if (KIND[c] === 0) this.king[OWN[c]] = -1; this.a ^= RND[0][c][p]; this.b ^= RND[1][c][p]; }
  // Who else could take on p: -1 for nobody.
  hit(p, me) {
    const bd = this.bd; for (const [head, one, two] of LINES[p]) { let n = 0, stop = false; for (const t of head) { const c = bd[t]; if (!c) continue; n++; const o = OWN[c]; if (o !== me && (n === 1 ? KIND[c] === 3 || KIND[c] === 0 : KIND[c] === 5)) return o; if (n === 2) { stop = true; break; } } if (stop || !one) continue; for (const w of [one, two]) { let k = n; for (const t of w) { const c = bd[t]; if (!c) continue; k++; const o = OWN[c]; if (o !== me && (k === 1 ? KIND[c] === 3 || KIND[c] === 0 : KIND[c] === 5)) return o; if (k === 2) break; } } }
    for (const [q, leg] of HORSE_FROM[p]) if (!bd[leg]) { const c = bd[q]; if (c && KIND[c] === 4 && OWN[c] !== me) return OWN[c]; } for (const [q, h] of SOLDIER_FROM[p]) { const c = bd[q]; if (c && KIND[c] === 6 && HOME[c] === h && OWN[c] !== me) return OWN[c]; } return -1;
  }
  gen(s, caps) {
    const bd = this.bd, out = []; const add = (p, t) => { const c = bd[t]; if (c ? OWN[c] !== s : !caps) out.push(p * 135 + t); };
    for (let p = 0; p < 135; p++) { const c = bd[p]; if (!c || OWN[c] !== s) continue; const k = KIND[c];
      if (k === 6) for (const t of SOLDIER[HOME[c]][p]) add(p, t); else if (k === 4) { for (const [leg, t] of HORSE[p]) if (!bd[leg]) add(p, t); } else if (k === 0) for (const t of KING[p]) add(p, t); else if (k === 1) for (const t of GUARD[p]) add(p, t); else if (k === 2) { for (const [eye, t] of PRIEST[p]) if (!bd[eye]) add(p, t); }
      else { const gun = k === 5; for (const [head, one, two] of LINES[p]) { let n = 0, stop = false; const walk = (l) => { for (const t of l) { if (!bd[t]) { if (!n && !caps) out.push(p * 135 + t); continue; } if (gun && !n) { n = 1; continue; } add(p, t); return true; } return false; }; stop = walk(head); if (stop || !one) continue; const k0 = n; walk(one); n = k0; walk(two); } } } return out;
  }
  // Plays a move. Returns what is needed to take it back, or null when it leaves the own general open to capture.
  go(m, s) {
    const a = (m / 135) | 0, b = m % 135, bd = this.bd, c = bd[a], w = bd[b]; if (w) this.drop(b, w); this.drop(a, c); this.put(b, c); bd[b] = c; bd[a] = 0; const u = { a, b, c, w, fell: null }; if (w && KIND[w] === 0) u.fell = this.fall(OWN[w], s); if (this.hit(this.king[s], s) >= 0) { this.back(u); return null; } return u;
  }
  back(u) { if (u.fell) this.rise(u.fell); const { a, b, c, w } = u, bd = this.bd; this.drop(b, c); this.put(a, c); bd[a] = c; bd[b] = w; if (w) this.put(b, w); }
  fall(s, by) { const was = { bd: this.bd.slice(), sum: this.sum.slice(), king: this.king.slice(), a: this.a, b: this.b, s }; this.alive[s] = false; for (let p = 0; p < 135; p++) { const c = this.bd[p]; if (!c || OWN[c] !== s) continue; this.drop(p, c); if (KIND[c] === 0) { this.bd[p] = 0; continue; } const n = c + 21 * (by - s); this.bd[p] = n; this.put(p, n); } return was; }
  rise(f) { this.bd.set(f.bd); this.sum = f.sum; this.king = f.king; this.a = f.a; this.b = f.b; this.alive[f.s] = true; }
  after(s) { let t = s; do t = (t + 1) % 3; while (!this.alive[t]); return t; }
  score() { const { me, sum, alive } = this, x = (me + 1) % 3, y = (me + 2) % 3; return alive[x] && alive[y] ? 2 * sum[me] - sum[x] - sum[y] : 2 * (sum[me] - sum[x] - sum[y]); }
  over(ply) { if (!this.alive[this.me]) return -WIN + ply; return this.alive.filter(Boolean).length === 1 ? WIN - ply : null; }
  calm(s, lo, hi, left, ply) {
    if ((++this.nodes & 511) === 0 && performance.now() > this.end) throw this; const e = this.over(ply); if (e != null) return e; const up = s === this.me, now = this.score(); if (up) { if (now >= hi) return now; if (now > lo) lo = now; } else { if (now <= lo) return now; if (now < hi) hi = now; } if (!left) return now;
    const bd = this.bd, l = this.gen(s, true).map((m) => [m, KIND[bd[m % 135]] === 0 ? 1e5 : VAL[bd[m % 135]][m % 135] * 8 - BASE[KIND[bd[(m / 135) | 0]]]]).sort((a, b) => b[1] - a[1]); let v = now;
    for (const [m, g] of l) { const a = (m / 135) | 0, b = m % 135; if (g < 1e5 && BASE[KIND[bd[a]]] > BASE[KIND[bd[b]]] + 60 && this.held(b, s)) continue; const u = this.go(m, s); if (!u) continue; const r = this.calm(this.after(s), lo, hi, left - 1, ply + 1); this.back(u); if (up) { if (r > v) v = r; if (v > lo) lo = v; } else { if (r < v) v = r; if (v < hi) hi = v; } if (lo >= hi) break; } return v;
  }
  // Is the piece on b guarded by its owner or by the third player? Seen from the one who wants to take it.
  held(b, s) { return this.hit(b, s) >= 0; }
  look(s, deep, lo, hi, ply) {
    if ((++this.nodes & 511) === 0 && performance.now() > this.end) throw this; const e = this.over(ply); if (e != null) return e; const checked = this.hit(this.king[s], s); if (checked >= 0 && ply < 12) deep++; if (deep <= 0) return this.calm(s, lo, hi, 6, ply);
    const at = (this.a ^ RND[2][0][s]) & (SIZE - 1), key = this.b ^ RND[2][1][s] ^ (this.alive[0] ? 1 : 0) ^ (this.alive[1] ? 2 : 0) ^ (this.alive[2] ? 4 : 0) || 1; let first = 0; if (KEYS[at] === key) { first = BEST[at]; const i = INFO[at]; if (i >> 2 >= deep) { const v = SCORE[at], f = i & 3; if (f === 0 || (f === 1 && v >= hi) || (f === 2 && v <= lo)) return v; } }
    const bd = this.bd, up = s === this.me, k = this.kill[ply] || [0, 0], hist = this.hist, l = this.gen(s, false).map((m) => { const w = bd[m % 135]; return [m, m === first ? 1e9 : w ? (KIND[w] === 0 ? 1e8 : 1e6 + BASE[KIND[w]] * 8 - BASE[KIND[bd[(m / 135) | 0]]]) : m === k[0] ? 9e5 : m === k[1] ? 8e5 : hist[m]]; }).sort((a, b) => b[1] - a[1]);
    let v = up ? -2 * WIN : 2 * WIN, best = 0, n = 0; const lo0 = lo, hi0 = hi;
    for (const [m, g] of l) {
      const u = this.go(m, s); if (!u) continue; n++; const t = this.after(s), less = n > 6 && deep > 2 && g < 8e5 && checked < 0 ? 1 : 0; let r;
      if (n === 1) r = this.look(t, deep - 1, lo, hi, ply + 1); else { r = up ? this.look(t, deep - 1 - less, lo, lo + 1, ply + 1) : this.look(t, deep - 1 - less, hi - 1, hi, ply + 1); if (up ? r > lo : r < hi) if (less || (up ? r < hi : r > lo)) r = this.look(t, deep - 1, lo, hi, ply + 1); }
      this.back(u); if (up ? r > v : r < v) { v = r; best = m; } if (up) { if (v > lo) lo = v; } else if (v < hi) hi = v; if (lo >= hi) { if (g < 1e6) { if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hist[m] = Math.min(7e5, hist[m] + deep * deep); } break; }
    }
    if (!n) { const f = this.fall(s, checked >= 0 ? checked : (s + 2) % 3 !== s && this.alive[(s + 2) % 3] ? (s + 2) % 3 : (s + 1) % 3), r = this.over(ply) ?? this.look(this.after(s), deep - 1, lo0, hi0, ply + 1); this.rise(f); return r; }
    if (Math.abs(v) < WIN - 200) { KEYS[at] = key; BEST[at] = best; SCORE[at] = v; INFO[at] = (Math.max(0, deep) << 2) | (v <= lo0 ? 2 : v >= hi0 ? 1 : 0); } return v;
  }
}
const LEVEL = { easy: { deep: 1, loose: 220, slip: 0.22 }, normal: { deep: 1, loose: 40 }, hard: { deep: 2, loose: 14 }, max: { deep: 9, loose: 0 } };
function best(v, level = 'normal', ms = 1200, rnd = Math.random) {
  const L = LEVEL[level] || LEVEL.normal, s = v.due.includes(v.seat) ? v.seat : v.due[0], bd = v.bd, say = (m) => ({ m: `${(m / 135) | 0}-${m % 135}` }), ban = new Set(v.ban || []), tie = new Set(v.tie || []), M = new Mind(v, s); let list = movesOf(bd, s).map(([a, b]) => a * 135 + b).filter((m) => !ban.has(`${(m / 135) | 0}-${m % 135}`)); if (!list.length) list = movesOf(bd, s).map(([a, b]) => a * 135 + b); if (!list.length) return null; if (list.length === 1) return say(list[0]);
  if (L.slip && rnd() < L.slip) return say(list[Math.floor(rnd() * list.length)]);
  const drawn = v.alive.every(Boolean) ? -60 : v.by === s ? WIN / 2 : -WIN / 2; M.end = performance.now() + ms; let got = list.map((m) => [m, bd[m % 135] ? BASE[KIND[bd[m % 135]]] : 0]).sort((a, b) => b[1] - a[1]), done = null;
  try { for (let d = 1; d <= L.deep; d++) { const now = []; let lo = -2 * WIN; for (const [m] of got) { let r; if (tie.has(`${(m / 135) | 0}-${m % 135}`)) r = drawn; else { const u = M.go(m, s); if (!u) continue; const t = M.after(s); try { r = L.loose ? M.look(t, d - 1, lo - 3 * L.loose - 1, 2 * WIN, 1) : now.length ? M.look(t, d - 1, lo, lo + 1, 1) : M.look(t, d - 1, lo, 2 * WIN, 1); if (!L.loose && now.length && r > lo) r = M.look(t, d - 1, lo, 2 * WIN, 1); } finally { M.back(u); } } now.push([m, r]); if (r > lo) lo = r; } now.sort((a, b) => b[1] - a[1]); got = now; done = now; M.deep = d; if (Math.abs(now[0][1]) > WIN / 2 + 1 || performance.now() > M.end - ms * 0.45) break; } } catch (e) { if (e !== M) throw e; }
  best.last = { deep: M.deep, nodes: M.nodes, score: (done || got)[0][1] }; const l = done || got; if (!L.loose) return say(l[0][0]); const top = l[0][1], w = l.map(([, x]) => (top - x > 3 * L.loose ? 0 : Math.exp((x - top) / L.loose))); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return say(l[i][0]); return say(l[0][0]);
}
return { best };
})();
const M_san_worker_js = (() => {
const { best } = M_san_mind_js;
onmessage = (e) => { const { id, v, level, ms } = e.data; try { postMessage({ id, r: best(v, level, ms) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
return {  };
})();
})();
