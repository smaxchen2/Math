// Computer players. They get exactly what `view` shows to their seat, so they cannot look at the wall or at anybody's hand.
import { kindOf, countsOf, isHonor, isNumber, suitOf, rank, flowerSeat, E, RED } from './tiles.js';
import { missing } from './hand.js';
import { score } from './score.js';
import { unseen, windOf } from './game.js';

// easy often throws just any tile that does no harm, and lets chances to call go by. normal does so now and then. hard never does; it also looks one tile further ahead and weighs what a discard could cost.
// Measured with tools/mahjong-levels.mjs, in points a hand against three normal players: see README.md.
const STYLE = { easy: { slip: 0.7 }, normal: { slip: 0.2 }, hard: { plan: true } };
export const LEVELS = Object.keys(STYLE), PAIRED = 2.2; // a tile that turns a pair into a triplet can be claimed from three players, so it counts for more

export function decide(v, level = 'normal', random = Math.random) {
  const o = v.legal, st = STYLE[level] || STYLE.normal; if (!o) return null; if (o.win) return { a: 'win' }; const me = setUp(v);
  if (!o.play) return claim(v, o, me, st, random); if (o.discard.length === 1 && v.ready[v.seat]) return kong(v, o, me, st) || { a: 'discard', id: o.discard[0] };
  return kong(v, o, me, st) || discard(v, o, me, st, random);
}
function setUp(v) { const kinds = v.hand.map(kindOf), rest = unseen(v); return { v, rest, counts: countsOf(kinds), melds: v.melds[v.seat], n: 5 - v.melds[v.seat].length, wind: windOf(v, v.seat) }; }
// Which kinds bring a hand of 3n + 1 tiles closer, and how many of them are out.
function helps(c, n, d, rest) { const out = []; let sum = 0; for (let k = 0; k < 34; k++) if (rest[k] > 0 && c[k] < 4) { c[k]++; if (missing(c, n) < d) { out.push(k); sum += rest[k]; } c[k]--; } return { out, sum }; }

function discard(v, o, me, st, random) {
  const { counts: c, n, rest } = me, list = [...new Set(o.discard.map(kindOf))].map((k) => { c[k]--; const d = missing(c, n); c[k]++; return { k, d }; }), best = Math.min(...list.map((x) => x.d)), near = list.filter((x) => x.d === best);
  for (const x of near) { c[x.k]--; Object.assign(x, useful(c, n, best, rest)); c[x.k]++; x.keep = worthKeeping(x.k, me); } const by = (f) => near.sort((a, b) => f(b) - f(a) || a.keep - b.keep); by((x) => x.u); let pick = near[0];
  if (st.slip && random() < st.slip) pick = near[Math.floor(random() * near.length)];
  if (st.plan) {
    const threat = dangers(v, me), rate = (x) => { c[x.k]--; x.score = outlook(c, n, me.melds, x, me) - threat[x.k]; c[x.k]++; }; near.forEach(rate); by((x) => x.score);
    if (best === 2 || best === 3) { for (const x of near.slice(0, 4)) { c[x.k]--; x.next = ahead(c, n, x, me); c[x.k]++; rate(x); } by((x) => x.score); } pick = near[0];
    // Nothing to win any more: throw what is safest.
    if (pick.score < -0.15) { const safe = list.slice().sort((a, b) => threat[a.k] - threat[b.k] || a.d - b.d)[0]; if (threat[pick.k] - threat[safe.k] > winChance(pick.d, pick.u, me) * 6) pick = safe; }
  }
  const r = o.ready.find((x) => x.k === pick.k); return { a: 'discard', id: o.discard.filter((t) => kindOf(t) === pick.k).at(-1), ready: !!r && r.waits.some((k) => rest[k] > 0) };
}
// Helpful kinds, with a weight for those that are easy to claim. When ready any player's discard will do, so all weigh the same.
function useful(c, n, d, rest) { const h = helps(c, n, d, rest); return { out: h.out, u: d > 1 ? h.out.reduce((a, k) => a + rest[k] * (c[k] >= 2 ? PAIRED : 1), 0) : h.sum }; }
// Single honors go first, then the ends of a suit; fives and useful honors go last.
function worthKeeping(k, me) { if (isHonor(k)) return (me.counts[k] > 1 ? 6 : 0) + (k >= RED || k === E + me.v.round || k === E + me.wind ? 1 : 0); return 2 + Math.min(rank(k), 8 - rank(k)); }

// The chance to win after a discard, by how many tiles are missing (d), how many tiles would help (u) and how much of the wall is left.
// Fitted to 2,800 hands that the normal level played against itself. next: helpful tiles one step later, when that was looked up.
const FIT = [null, [-4.005, 1.384, 0.481, -0.021], [-5.757, 0.841, 0.723, -0.019], [-6.458, 0.411, 1.051, -0.041], [-9.7, 0.258, 2.352, -0.174], [-13.447, 0.358, 3.301, -0.25], [-26.087, 0.834, 6.778, -0.55], [-39.173, 2.309, 8.457, -0.664]], USUAL = [0, 5.5, 14, 25, 38];
function winChance(d, u, me, next = 0) { if (d < 1) return 1; if (!u) return 0; const L = me.v.left / 10, f = FIT[Math.min(7, d)], x = f[0] + f[1] * Math.log(u + 1) + f[2] * L + f[3] * L * L + (next && d <= 4 ? [0, 0, 0.95, 0.6, 0.4][d] * Math.log((next + 1) / (USUAL[d - 1] + 1)) : 0); return 1 / (1 + Math.exp(-x)); }
// What a win would bring, about: the base, the tai that are already sure and those that look likely.
function worth(c, n, melds, x, me) {
  const { v, wind } = me, tai = v.tai, closed = melds.every((m) => m.t === 'hid'); let t = v.flowers[v.seat].map(kindOf).filter((k) => flowerSeat(k) === wind).length * tai.ownFlower;
  if (x.d === 1) { // ready: count it
    let sum = 0, all = 0; for (const k of x.out) { const hand = []; c[k]++; for (let i = 0; i < 34; i++) for (let j = 0; j < c[i]; j++) hand.push(i); c[k]--; const r = score({ hand, melds, flowers: v.flowers[v.seat].map(kindOf), win: k, self: false, seat: wind, round: v.round, tai }); const w = me.rest[k]; if (r) { sum += r.total * w; all += w; } } if (all) t = sum / all + 0.3;
  } else {
    const has = (k) => c[k] + (melds.some((m) => m.t !== 'chi' && m.k === k) ? 3 : 0); for (const [k, id] of [[RED, 'redTriplet'], [RED + 1, 'greenTriplet'], [RED + 2, 'whiteTriplet'], [E + v.round, 'roundWind'], [E + wind, 'seatWind']]) t += tai[id] * (has(k) >= 3 ? 1 : has(k) === 2 ? 0.35 : 0);
    if (closed) t += tai.closed * 0.9; const suits = [0, 0, 0]; let honors = 0; for (let k = 0; k < 34; k++) if (c[k]) { if (isNumber(k)) suits[suitOf(k)] += c[k]; else honors += c[k]; } for (const m of melds) if (m.k == null || isHonor(m.k)) honors += 3; else suits[suitOf(m.k)] += 3;
    const off = suits.reduce((a, b) => a + b, 0) - Math.max(...suits); if (off === 0) t += honors ? tai.mixedSuit : tai.fullSuit; else if (off <= 2) t += tai.mixedSuit * 0.4; let pairs = 0; for (let k = 0; k < 34; k++) if (c[k] >= 2) pairs++; if (melds.every((m) => m.t !== 'chi') && pairs + melds.length >= 5) t += tai.allTriplets * 0.45;
  }
  return 3 + t + (v.seat === v.dealer ? 1 + 2 * v.streak : 0.4);
}
const outlook = (c, n, melds, x, me) => winChance(x.d, x.u, me, x.next) * worth(c, n, melds, x, me) * 1.45;
// The average number of helpful tiles after the next helpful tile has come.
function ahead(c, n, x, me) {
  let sum = 0, all = 0; for (const k of x.out) { c[k]++; me.rest[k]--; let best = 0; for (let j = 0; j < 34; j++) if (c[j]) { c[j]--; if (missing(c, n) === x.d - 1) best = Math.max(best, helps(c, n, x.d - 1, me.rest).sum); c[j]++; } me.rest[k]++; c[k]--; sum += best * me.rest[k]; all += me.rest[k]; } return all ? sum / all : 0;
}
// How many points a discard is likely to cost: is somebody ready, could this tile be the one, and what would it be worth.
function dangers(v, me) {
  const out = new Float64Array(34); for (let o = 0; o < 4; o++) if (o !== v.seat) {
    const m = v.melds[o].length, late = 1 - v.left / 60, p = v.ready[o] ? 1 : Math.max(0, late) ** 2 * [0.2, 0.25, 0.35, 0.5, 0.6, 0.6][m] + [0, 0, 0, 0, 0.25, 0.4][m], safe = safeFrom(v, o), open = v.melds[o].filter((x) => x.k != null), one = open.length >= 2 && new Set(open.filter((x) => isNumber(x.k)).map((x) => suitOf(x.k))).size <= 1;
    let price = 5 + open.filter((x) => x.t !== 'chi' && isHonor(x.k)).length + (one ? 1.5 : 0) + (o === v.dealer || v.seat === v.dealer ? 1 + 2 * v.streak : 0); if (v.ready[o]) price += 1;
    for (let k = 0; k < 34; k++) { if (safe.has(k)) continue; const r = me.rest; let w; if (isHonor(k)) w = [0, 0.002, 0.012, 0.037, 0.04][Math.max(0, r[k])]; else { const at = (d) => (rank(k) + d >= 0 && rank(k) + d <= 8 ? Math.max(0, r[k + d]) : 0); w = Math.max(0.002, -0.007 + 0.018 * Math.max(0, r[k]) + (at(1) * at(2) + at(-1) * at(-2)) * 0.002 + at(1) * at(-1) * 0.0026); if (one && open.some((x) => isNumber(x.k) && suitOf(x.k) !== suitOf(k))) w *= 0.45; } out[k] += p * w * price; }
  }
  return out;
}
// Tiles this player let pass since it last threw one, and all tiles since it declared, cannot be what it waits for.
function safeFrom(v, o) { const s = new Set(); let fresh = true; for (let i = v.log.length - 1; i >= 0; i--) { const e = v.log[i]; if (e.e === 'discard') { if (fresh) s.add(kindOf(e.id)); if (e.seat === o && !v.ready[o]) break; } if (e.e === 'ready' && e.seat === o) fresh = false; } return s; }

// Calls when that brings the hand closer, and for useful honors also when it does not set it back.
function claim(v, o, me, st, random) {
  const { counts: c, n, rest } = me, k = kindOf(v.last.id), d = missing(c, n), prized = isHonor(k) && (k >= RED || k === E + v.round || k === E + me.wind); let best = null;
  const options = [...(o.chi || []).map((f) => [{ a: 'chi', k: f }, [f, f + 1, f + 2].filter((x) => x !== k)]), ...(o.pon ? [[{ a: 'pon' }, [k, k]]] : []), ...(o.kan ? [[{ a: 'kan' }, [k, k, k]]] : [])];
  for (const [m, use] of options) {
    for (const x of use) c[x]--; let to = { d: 99, u: 0 }; if (m.a === 'kan') { to.d = missing(c, n - 1); to.u = helps(c, n - 1, to.d, rest).sum; } else for (let j = 0; j < 34; j++) if (c[j]) { c[j]--; const e = missing(c, n - 1); if (e <= to.d) { const u = helps(c, n - 1, e, rest).sum; if (e < to.d || u > to.u) to = { d: e, u }; } c[j]++; }
    for (const x of use) c[x]++; const good = to.d < d ? 1 + to.u / 100 : m.a === 'pon' && to.d === d && prized ? 0.5 : 0; if (good && (!best || good > best.good)) best = { m, good };
  }
  return !best || (st.slip && random() < st.slip / 2) ? { a: 'pass' } : best.m;
}
function kong(v, o, me, st) {
  const { counts: c, n } = me; for (const k of [...o.hid, ...o.add]) { const add = !o.hid.includes(k), was = c[k]; c[k]--; const before = missing(c, n); c[k] = add ? was - 1 : 0; const after = missing(c, add ? n : n - 1); c[k] = was; if (after <= before && !(add && st.plan && v.ready.some((r, i) => r && i !== v.seat) && before > 1)) return { a: add ? 'add' : 'hid', k }; } return null;
}

