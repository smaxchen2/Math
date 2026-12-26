// Made by tools/build-minds.mjs from js/dark3/. Change the files there, not this one.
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
return { TableGame, shuffle };
})();
const M_dark3_rules_js = (() => {
// 三國暗棋: dark chess for three on the points of half a xiangqi board. The 32 pieces lie face down in the four corners; the two generals with
// all ten soldiers are one side (0), the other red pieces the second (1), the other black pieces the third (2). No screens in here.
const { TableGame, shuffle } = M_table_game_js;
const W = 9, H = 5, CALM = 20, NEED = [12, 10, 10], PTS = { k: 50, r: 50, n: 35, c: 35, p: 20, a: 15, b: 15 };
const SET = [...'kaabbrrnnccppppp'], ALL = [...SET, ...SET.map((c) => c.toUpperCase())], range = (n) => Array.from({ length: n }, (_, i) => i);
const low = (p) => p.toLowerCase(), team = (p) => ('kKpP'.includes(p) ? 0 : p < 'a' ? 1 : 2), sq = (i) => 'abcdefghi'[i % W] + (((i / W) | 0) + 1), ix = (s) => 'abcdefghi'.indexOf(s[0]) + (s[1] - 1) * W;
const SPOTS = range(45).filter((i) => i % W !== 4 && ((i / W) | 0) !== 2);
const go = (i, a, b) => { const x = (i % W) + a, y = ((i / W) | 0) + b; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; }, all = (l) => range(45).map((i) => l.map(([a, b]) => go(i, a, b)).filter((t) => t >= 0)), FOUR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const STEP = { p: all(FOUR), a: all([[1, 1], [1, -1], [-1, 1], [-1, -1]]), b: all([[2, 2], [2, -2], [-2, 2], [-2, -2]]), n: all([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) };
const RAYS = range(45).map((i) => FOUR.map(([a, b]) => { const l = []; for (let t = go(i, a, b); t >= 0; t = go(t, a, b)) l.push(t); return l; }).filter((l) => l.length));
// Where the piece on i may go. bd: '' empty, 'x' face down, a letter for a piece (capital: red). Only open pieces of others can be taken.
function reach(bd, i) {
  const p = bd[i], k = low(p), mine = team(p), r = [], foe = (q) => q !== 'x' && team(q) !== mine; if (STEP[k]) { for (const t of STEP[k][i]) if (!bd[t] || foe(bd[t])) r.push(t); return r; }
  for (const l of RAYS[i]) { let over = false; for (const t of l) { const q = bd[t]; if (!q) { if (!over) r.push(t); continue; } if (k === 'c' && !over) { over = true; continue; } if (foe(q)) r.push(t); break; } } return r;
}
// Everything a side may do: [from, to], or [point] for turning a piece over. side -1: not known yet, so turning over is all there is.
function movesOf(bd, side) { const r = []; for (let i = 0; i < 45; i++) { const p = bd[i]; if (p === 'x') r.push([i]); else if (p && team(p) === side) for (const t of reach(bd, i)) r.push([i, t]); } return r; }
const say = (m) => m.map(sq).join('');
class Dark3Game extends TableGame {
  kind = 'dark3'; n = 3;
  deal(rnd) { const l = shuffle(ALL, rnd); this.hidden = Array(45).fill(''); this.bd = Array(45).fill(''); SPOTS.forEach((i, k) => { this.hidden[i] = l[k]; this.bd[i] = 'x'; }); Object.assign(this, { side: [-1, -1, -1], took: [[], [], []], done: [], fell: [], now: 0, calm: 0, seen: new Map(), last: null }); }
  due() { return this.end ? [] : [this.now]; }
  legal(s = this.now) { return this.end ? [] : movesOf(this.bd, this.side[s]).map(say); }
  why(s, m) { return typeof m === 'string' && this.legal(s).includes(m) ? '' : '這一步不能走'; }
  plays(s) { return !this.done.includes(s) && !this.fell.includes(s); }
  limit() { return CALM * [0, 1, 2].filter((s) => this.plays(s)).length; }
  // How many pieces of a side are still on the board, face down ones too.
  live(side) { let n = 0; this.bd.forEach((p, i) => { if (p && team(p === 'x' ? this.hidden[i] : p) === side) n++; }); return n; }
  points(s) { const lost = this.took.flat().filter((p) => team(p) === this.side[s]), sum = (l) => l.reduce((a, p) => a + PTS[low(p)], 0); return 300 - sum(lost) + sum(this.took[s]); }
  act(s, m) {
    const a = ix(m), l = (this.last = { seat: s, p: '', took: '', done: [], out: [], skip: [], got: [] }), fresh = () => { this.calm = 0; this.seen.clear(); }; this.calm++;
    if (m.length === 2) { const p = (l.p = this.bd[a] = this.hidden[a]), t = team(p); l.turned = m; fresh(); if (this.side[s] < 0 && !this.side.includes(t)) { this.side[s] = t; l.got.push(s); const rest = [0, 1, 2].filter((x) => this.side[x] < 0); if (rest.length === 1) { this.side[rest[0]] = [0, 1, 2].find((x) => !this.side.includes(x)); l.got.push(rest[0]); } } }
    else { const b = ix(m.slice(2)), q = this.bd[b]; l.p = this.bd[a]; l.from = sq(a); l.to = sq(b); this.bd[b] = l.p; this.bd[a] = ''; if (q) { l.took = q; this.took[s].push(q); fresh(); } }
    if (l.took) {
      if (this.took[s].length >= NEED[this.side[s]]) { this.done.push(s); l.done.push(s); if (this.opts.till !== 'first') this.bd = this.bd.map((p, i) => (p && team(p === 'x' ? this.hidden[i] : p) === this.side[s] ? '' : p)); }
      for (const x of [0, 1, 2]) if (this.plays(x) && this.side[x] >= 0 && !this.live(this.side[x])) { this.fell.unshift(x); l.out.push(x); }
      const left = [0, 1, 2].filter((x) => this.plays(x)); if (this.done.length && this.opts.till === 'first') return this.finish(`先吃滿 ${NEED[this.side[s]]} 顆`); if (left.length < 2) return this.finish(this.done.length ? `先吃滿 ${NEED[this.side[this.done[0]]]} 顆` : '另外兩國都被吃光', left);
    }
    // Whoever is still in and can do something goes on; the others are passed over.
    let next = -1; for (let k = 1; k < 4 && next < 0; k++) { const x = (s + k) % 3; if (!this.plays(x)) continue; if (movesOf(this.bd, this.side[x]).length) next = x; else l.skip.push(x); } if (next < 0) return this.finish('大家都沒有棋可以走，比分數'); this.now = next;
    const k = this.bd.join() + next, c = (this.seen.get(k) || 0) + 1; this.seen.set(k, c); if (c >= 3) this.finish('同樣的盤面出現三次，比分數'); else if (this.calm >= this.limit()) this.finish(`每人連走 ${CALM} 步都沒有翻棋也沒有吃棋，比分數`);
  }
  // Places: those who filled up, then the others who are still in by points, then those who lost everything.
  finish(why, still, last = []) {
    const pts = [0, 1, 2].map((s) => this.points(s)), rest = still || [0, 1, 2].filter((s) => this.plays(s) && !last.includes(s)).sort((a, b) => pts[b] - pts[a]), rank = [...this.done, ...rest, ...this.fell, ...last].filter((s, i, l) => l.indexOf(s) === i), tie = !this.done.length && rest.length > 1 && pts[rest[0]] === pts[rest[1]];
    this.end = { winner: tie ? null : rank[0], why, rank, pts };
  }
  give(s) { if (this.end) return; if (!this.plays(s)) return this.finish(this.done.length ? `先吃滿 ${NEED[this.side[this.done[0]]]} 顆` : '先結束，比分數'); this.finish('有人認輸，比分數', undefined, [s]); }
  // The same for every seat: nobody knows what lies face down. `left` counts the kinds that are still hidden.
  view(seat) { const left = {}; this.bd.forEach((p, i) => { if (p === 'x') left[this.hidden[i]] = (left[this.hidden[i]] || 0) + 1; }); return { kind: 'dark3', n: 3, seat, till: this.opts.till, bd: this.bd.slice(), side: this.side.slice(), took: this.took.map((t) => t.slice()), left: Object.fromEntries(Object.entries(left).sort()), done: this.done.slice(), fell: this.fell.slice(), due: this.due(), calm: this.calm, limit: this.limit(), last: this.last, moves: this.moves.length, end: this.end }; }
}
const NAME = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '包', p: '卒' };
const nameOf = (p) => NAME[p];
const label = (l) => (!l ? '' : l.turned ? `翻出${NAME[l.p]}` : `${NAME[l.p]}${l.took ? '吃' + NAME[l.took] : '走一步'}`);
return { movesOf, say, team, low, NEED, STEP, RAYS };
})();
const M_dark3_mind_js = (() => {
// The computer players of 三國暗棋. They know what everybody at the board knows: the open pieces, and which kinds are still face down.
// They search as if the other two worked together against them; for turning a piece over they weigh every kind that could appear.
const { movesOf, say, team, low, NEED, STEP, RAYS } = M_dark3_rules_js;
const KIND = { k: 1, r: 1, n: 2, c: 3, p: 4, a: 5, b: 6 }, WORTH = [0, 100, 70, 70, 40, 28, 26], SHUT = 63, WIN = 1e6, code = (p) => (!p ? 0 : p === 'x' ? SHUT : 1 + team(p) * 8 + KIND[low(p)]), kind = (c) => (c - 1) & 7, side = (c) => (c - 1) >> 3, WALK = [null, null, STEP.n, null, STEP.p, STEP.a, STEP.b];
// How near a side is to having taken enough: the last ones count more than the first.
const RUN = NEED.map((n) => Float64Array.from({ length: 34 }, (_, t) => 55 * t + (110 * t * t) / n));
class Mind {
  constructor(v, me, ms, cap) {
    this.bd = Int8Array.from(v.bd, code); this.me = me; this.took = v.took.map((t) => t.length); this.side = v.side.slice(); this.seat = [0, 1, 2].map((t) => v.side.indexOf(t)); this.in = [0, 1, 2].map((s) => !v.done.includes(s) && !v.fell.includes(s)); this.nodes = 0; this.cap = cap; this.end = performance.now() + ms;
    this.live = [0, 0, 0]; this.force = [0, 0, 0]; const add = (p, k) => { this.live[team(p)] += k; this.force[team(p)] += k * WORTH[KIND[low(p)]]; }; for (const p of v.bd) if (p && p !== 'x') add(p, 1); for (const [p, k] of Object.entries(v.left)) add(p, k); this.shut = v.bd.includes('x');
  }
  after(s) { let t = s; for (let k = 0; k < 3; k++) { t = (t + 1) % 3; if (this.in[t] && this.live[this.side[t]] !== 0) return t; } return s; }
  gen(s, caps) {
    const bd = this.bd, own = this.side[s], out = []; if (own < 0) return out; for (let i = 0; i < 45; i++) { const c = bd[i]; if (!c || c === SHUT || side(c) !== own) continue; const k = kind(c), w = WALK[k]; if (w) { for (const t of w[i]) { const q = bd[t]; if (q ? q !== SHUT && side(q) !== own : !caps) out.push(i * 45 + t); } continue; }
      for (const l of RAYS[i]) { let over = k !== 3; for (const t of l) { const q = bd[t]; if (!q) { if (!caps && (over ? k !== 3 : true)) out.push(i * 45 + t); continue; } if (!over) { over = true; continue; } if (q !== SHUT && side(q) !== own) out.push(i * 45 + t); break; } } } return out;
  }
  go(m, s) { const a = (m / 45) | 0, b = m % 45, bd = this.bd, q = bd[b]; bd[b] = bd[a]; bd[a] = 0; if (q) { this.took[s]++; this.live[side(q)]--; this.force[side(q)] -= WORTH[kind(q)]; } return q; }
  back(m, s, q) { const a = (m / 45) | 0, b = m % 45, bd = this.bd; bd[a] = bd[b]; bd[b] = q; if (q) { this.took[s]--; this.live[side(q)]++; this.force[side(q)] += WORTH[kind(q)]; } }
  // Freedom of the open pieces and what they aim at, for each side.
  aims() {
    const bd = this.bd, r = [0, 0, 0]; for (let i = 0; i < 45; i++) { const c = bd[i]; if (!c || c === SHUT) continue; const o = side(c), k = kind(c), w = WALK[k]; let free = 0, aim = 0; if (w) { for (const t of w[i]) { const q = bd[t]; if (!q) free++; else if (q !== SHUT && side(q) !== o) { const g = WORTH[kind(q)]; if (g > aim) aim = g; } } free *= 2; }
      else for (const l of RAYS[i]) { let over = k !== 3; for (const t of l) { const q = bd[t]; if (!q) { if (k !== 3 || !over) free++; continue; } if (!over) { over = true; continue; } if (q !== SHUT && side(q) !== o) { const g = WORTH[kind(q)]; if (g > aim) aim = g; } break; } } r[o] += free * FREE + (aim ? AIM * (aim + 55) : 0); } return r;
  }
  score() {
    const a = this.aims(), u = (s) => { const t = this.side[s]; return t < 0 ? 0 : RUN[t][this.took[s]] + this.force[t] * FORCE + a[t]; }, x = (this.me + 1) % 3, y = (this.me + 2) % 3; if (!this.in[x] || !this.live[this.side[x]]) return u(this.me) - u(y); if (!this.in[y] || !this.live[this.side[y]]) return u(this.me) - u(x); const p = u(x), q = u(y); return u(this.me) - (p > q ? LEAD * p + (1 - LEAD) * q : LEAD * q + (1 - LEAD) * p);
  }
  // Has the last capture decided anything? `s` made it.
  over(s, ply) { if (this.took[s] >= NEED[this.side[s]]) return s === this.me ? WIN - ply : -WIN + ply; if (this.live[this.side[this.me]] === 0) return -WIN + ply; let n = 0; for (let x = 0; x < 3; x++) if (this.in[x] && this.live[this.side[x]] !== 0) n++; return n === 1 ? WIN - ply : null; }
  tick() { if (++this.nodes > this.cap || ((this.nodes & 255) === 0 && performance.now() > this.end)) throw this; }
  // Only captures from here on. Whoever sees no good one lets it be; when two in a row do so, all is quiet.
  calm(s, lo, hi, left, rest, ply) {
    this.tick(); if (left <= 0) return this.score(); const up = s === this.me, next = this.after(s); let v = rest >= 1 || next === s ? this.score() : this.calm(next, lo, hi, left - 1, rest + 1, ply + 1); if (up) { if (v >= hi) return v; if (v > lo) lo = v; } else { if (v <= lo) return v; if (v < hi) hi = v; }
    const l = this.gen(s, true); if (l.length > 1) l.sort((a, b) => WORTH[kind(this.bd[b % 45])] - WORTH[kind(this.bd[a % 45])]);
    for (const m of l) { const q = this.go(m, s), r = this.over(s, ply) ?? this.calm(this.after(s), lo, hi, left - 1, 0, ply + 1); this.back(m, s, q); if (up) { if (r > v) v = r; if (v > lo) lo = v; } else { if (r < v) v = r; if (v < hi) hi = v; } if (lo >= hi) break; } return v;
  }
  look(s, deep, lo, hi, ply) {
    if (deep <= 0) return this.calm(s, lo, hi, 7, 0, ply); this.tick(); const up = s === this.me, bd = this.bd; let v = up ? -2 * WIN : 2 * WIN;
    // Turning something over instead is about as good as standing still.
    if (this.shut) { v = this.look(this.after(s), deep - 1, lo, hi, ply + 1); if (up) { if (v > lo) lo = v; } else if (v < hi) hi = v; if (lo >= hi) return v; }
    const hist = (this.hist ??= new Int32Array(2025)), l = this.gen(s, false).map((m) => { const q = bd[m % 45]; return [m, q ? 1e6 + 8 * WORTH[kind(q)] - WORTH[kind(bd[(m / 45) | 0])] : hist[m]]; }).sort((a, b) => b[1] - a[1]); if (!l.length && !this.shut) { const n = this.after(s); return n === s ? this.score() : this.look(n, deep - 1, lo, hi, ply + 1); }
    for (const [m] of l) { const q = this.go(m, s), r = (q ? this.over(s, ply) : null) ?? this.look(this.after(s), deep - 1, lo, hi, ply + 1); this.back(m, s, q); if (up) { if (r > v) v = r; if (v > lo) lo = v; } else { if (r < v) v = r; if (v < hi) hi = v; } if (lo >= hi) { if (!q) hist[m] = Math.min(9e5, hist[m] + deep * deep); break; } } return v;
  }
  // The average over everything that may lie here.
  turn(i, s, left, kinds) { let sum = 0, all = 0; for (const [c, k] of kinds) { this.bd[i] = c; let r; try { r = this.calm(this.after(s), -2 * WIN, 2 * WIN, left, 0, 1); } finally { this.bd[i] = SHUT; } sum += Math.max(-4000, Math.min(4000, r)) * k; all += k; } return sum / all; }
}
const FREE = 6, AIM = 0.35, FORCE = 2.5, LEAD = 0.5;
const LEVEL = { easy: { deep: 1, loose: 130, slip: 0.12, cells: 5 }, normal: { deep: 1, loose: 60, slip: 0.05, cells: 6 }, hard: { deep: 2, loose: 14, cells: 14 }, max: { deep: 9, loose: 0, cells: 32 } };
function best(v, level = 'normal', ms = 700, rnd = Math.random, cap = 1e9) {
  const L = LEVEL[level] || LEVEL.normal, s = v.due.includes(v.seat) ? v.seat : v.due[0], all = movesOf(v.bd, v.side[s]); if (!all.length) return null; const pick = (l) => ({ m: say(l[Math.floor(rnd() * l.length)]) }); if (v.side[s] < 0 || all.length === 1 || (L.slip && rnd() < L.slip)) return pick(all);
  const M = new Mind(v, s, ms, cap), t0 = performance.now(), kinds = Object.entries(Object.entries(v.left).reduce((o, [p, k]) => ((o[code(p)] = (o[code(p)] || 0) + k), o), {})).map(([c, k]) => [+c, k]), go = all.filter((m) => m.length > 1), shut = all.filter((m) => m.length === 1);
  // Of the face-down pieces, look first at those that open pieces can reach; the rest all count much the same.
  const hot = new Float64Array(45); v.bd.forEach((p, i) => { if (p && p !== 'x') { hot[i] = 1; for (const t of STEP.n[i].concat(STEP.p[i], STEP.a[i])) hot[t] += 1; for (const l of RAYS[i]) { const t = l.find((t) => v.bd[t]); if (t != null) hot[t] += 1; } } }); const want = shut.map(([i]) => [i, hot[i] + rnd()]).sort((a, b) => (L.cells > 6 ? b[1] - a[1] : 0)).slice(0, L.cells).map((x) => x[0]);
  let got = go.map(([a, b]) => [[a, b], v.bd[b] ? WORTH[KIND[low(v.bd[b])]] : 0]).sort((a, b) => b[1] - a[1]), turned = []; const back = M.bd.slice(), keep = [M.took.slice(), M.live.slice(), M.force.slice()], undo = () => { M.bd.set(back); [M.took, M.live, M.force] = keep.map((x) => x.slice()); };
  const base = M.score(); let done = null, still = null, less = 0;
  try {
    { const now = []; let lo = -2 * WIN; for (const [m] of got) { const c = m[0] * 45 + m[1], q = M.go(c, s), r = (q ? M.over(s, 1) : null) ?? M.calm(M.after(s), L.loose ? lo - 4 * L.loose : lo, 2 * WIN, 7, 0, 1); M.back(c, s, q); now.push([m, r]); if (r > lo) lo = r; } got = now.sort((a, b) => b[1] - a[1]); done = got; }
    for (const i of want) { turned.push([[i], M.turn(i, s, 5, kinds)]); if (performance.now() > t0 + ms * 0.4) break; }
    // Then deeper, for the moves; what a turned piece brings cannot be searched far.
    for (let d = 2; d <= L.deep && got.length; d++) { const now = []; let lo = -2 * WIN; for (const [m] of got) { const c = m[0] * 45 + m[1], q = M.go(c, s), r = (q ? M.over(s, 1) : null) ?? M.look(M.after(s), d - 1, L.loose ? lo - 4 * L.loose : lo, 2 * WIN, 1); M.back(c, s, q); now.push([m, r]); if (r > lo) lo = r; } got = now.sort((a, b) => b[1] - a[1]); done = got; M.deep = d;
      // The deeper the search, the gloomier it is about the other two. So that both can be compared, turning over moves down as far as standing still does.
      if (turned.length) { if (still == null) still = M.calm(M.after(s), -2 * WIN, 2 * WIN, 7, 0, 1); less = M.look(M.after(s), d - 1, -2 * WIN, 2 * WIN, 1) - still; if (Math.abs(less) > WIN / 2) less = Math.sign(less) * 3000; } if (Math.abs(got[0][1]) > WIN / 2 || performance.now() > M.end - ms * 0.5) break; }
  } catch (e) { if (e !== M) throw e; undo(); if (!done) done = got.map(([m, x]) => [m, base + x - 30]); }
  if (!turned.length && shut.length && !go.length) return pick(shut); const l = [...(done || got), ...turned.map(([m, x]) => [m, x + less])].sort((a, b) => b[1] - a[1]), top = l[0][1]; best.last = { nodes: M.nodes, deep: M.deep || 1, top, base }; if (!L.loose) return { m: say(l[0][0]), score: top };
  const w = l.map(([, x]) => (top - x > 4 * L.loose ? 0 : Math.exp((x - top) / L.loose))); let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return { m: say(l[i][0]), score: l[i][1] }; return { m: say(l[0][0]), score: top };
}
return { best };
})();
const M_dark3_worker_js = (() => {
const { best } = M_dark3_mind_js;
onmessage = (e) => { const { id, v, level, ms } = e.data; try { postMessage({ id, r: best(v, level, ms) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
return {  };
})();
})();
