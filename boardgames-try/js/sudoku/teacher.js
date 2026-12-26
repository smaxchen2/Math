// Solves the way a person does, one reason at a time. The same teacher grades every puzzle and gives every hint,
// so a puzzle in the bank can always be explained to the end without a guess.
import { bit, size, digits, has } from './grid.js';
// tier: which level of puzzle may need it.
export const WAYS = {
  last: { tier: 1, name: '只剩一格' }, box: { tier: 1, name: '宮裡找位置' }, line: { tier: 2, name: '橫排直排找位置' }, only: { tier: 2, name: '只剩一個數字' },
  lock: { tier: 3, name: '排成一線' }, pair: { tier: 3, name: '兩個一組' }, hpair: { tier: 3, name: '藏起來的兩個一組' },
  triple: { tier: 4, name: '三個一組' }, htriple: { tier: 4, name: '藏起來的三個一組' }, xwing: { tier: 4, name: '四角對照' }, xywing: { tier: 4, name: '三格連動' },
};
// What each empty cell can still hold. `cut` is what earlier steps have crossed out.
export function open(G, v, cut = null) { return v.map((x, s) => { if (x) return 0; let m = G.full; for (const p of G.peers[s]) if (v[p]) m &= ~bit(v[p]); return cut ? m & ~cut[s] : m; }); }
const choose = (list, k, test, from = 0, got = []) => { if (got.length === k) return test(got); for (let i = from; i <= list.length - (k - got.length); i++) if (choose(list, k, test, i + 1, [...got, list[i]])) return true; return false; };
const FIND = {
  last(G, v, C, add) { for (const u of G.units) { const e = u.s.filter((s) => !v[s]); if (e.length === 1 && size(C[e[0]]) === 1 && add({ at: e[0], d: digits(C[e[0]])[0], u })) return; } },
  box(G, v, C, add) { return FIND.line(G, v, C, add, (k) => k === 'box'); },
  line(G, v, C, add, want = (k) => k !== 'box') { for (const u of G.units) if (want(u.k)) for (let d = 1; d <= G.n; d++) { const can = u.s.filter((s) => has(C[s], d)); if (can.length === 1 && !u.s.some((s) => v[s] === d) && add({ at: can[0], d, u })) return; } },
  only(G, v, C, add) { for (let s = 0; s < G.N; s++) if (!v[s] && size(C[s]) === 1 && add({ at: s, d: digits(C[s])[0] })) return; },
  lock(G, v, C, add) { for (const u of [...G.units.filter((x) => x.k === 'box'), ...G.units.filter((x) => x.k !== 'box')]) for (let d = 1; d <= G.n; d++) { const can = u.s.filter((s) => has(C[s], d)); if (can.length < 2 || can.length > 3) continue; for (const w of G.of[can[0]]) if (w !== u.id && can.every((s) => G.of[s].includes(w)) && (u.k === 'box' || G.units[w].k === 'box') && add({ ds: [d], u, to: G.units[w], on: can, off: G.units[w].s.filter((s) => !can.includes(s) && has(C[s], d)).map((s) => [s, bit(d)]) })) return; } },
  pair: (G, v, C, add) => naked(G, v, C, add, 2), triple: (G, v, C, add) => naked(G, v, C, add, 3), hpair: (G, v, C, add) => hidden(G, v, C, add, 2), htriple: (G, v, C, add) => hidden(G, v, C, add, 3),
  xwing(G, v, C, add) {
    for (const [a, b] of [['row', 'col'], ['col', 'row']]) for (let d = 1; d <= G.n; d++) {
      const L = G.units.filter((u) => u.k === a).map((u) => ({ u, p: u.s.map((s, i) => (has(C[s], d) ? i : -1)).filter((i) => i >= 0) })).filter((l) => l.p.length === 2);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].p.join() === L[j].p.join()) { const on = [...L[i].p.map((k) => L[i].u.s[k]), ...L[j].p.map((k) => L[j].u.s[k])], to = L[i].p.map((k) => G.units.find((u) => u.k === b && u.i === k)); if (add({ ds: [d], us: [L[i].u, L[j].u], tos: to, on, off: to.flatMap((u) => u.s).filter((s) => !on.includes(s) && has(C[s], d)).map((s) => [s, bit(d)]) })) return; }
    }
  },
  xywing(G, v, C, add) {
    for (let s = 0; s < G.N; s++) if (size(C[s]) === 2) { const near = G.peers[s].filter((p) => size(C[p]) === 2 && size(C[p] & C[s]) === 1);
      for (const a of near) for (const b of near) if (a < b && (C[a] & C[s]) !== (C[b] & C[s])) { const z = C[a] & C[b]; if (size(z) !== 1 || z & C[s]) continue; if (add({ ds: digits(z), hub: s, on: [s, a, b], ends: [a, b], off: G.peers[a].filter((p) => p !== s && G.peers[b].includes(p) && C[p] & z).map((p) => [p, z]) })) return; } }
  },
};
function naked(G, v, C, add, k) { for (const u of G.units) { const e = u.s.filter((s) => !v[s] && size(C[s]) <= k); if (choose(e, k, (on) => { const m = on.reduce((a, s) => a | C[s], 0); return size(m) === k && add({ ds: digits(m), u, on, off: u.s.filter((s) => !v[s] && !on.includes(s) && C[s] & m).map((s) => [s, C[s] & m]) }); })) return; } }
function hidden(G, v, C, add, k) { for (const u of G.units) { const free = []; for (let d = 1; d <= G.n; d++) { const c = u.s.filter((s) => has(C[s], d)).length; if (c && c <= k) free.push(d); } if (choose(free, k, (ds) => { const m = ds.reduce((a, d) => a | bit(d), 0), on = u.s.filter((s) => C[s] & m); return on.length === k && add({ ds, u, on, off: on.filter((s) => C[s] & ~m).map((s) => [s, C[s] & ~m]) }); })) return; } }
// Steps of one kind that change something. `all` lists every one, otherwise the first is enough.
export function find(G, v, C, way, all = false) { const l = []; FIND[way](G, v, C, (s) => { if (s.off && !s.off.length) return false; l.push({ way, ...s }); return !all; }); return l; }
const placing = ['last', 'box', 'line', 'only'], single = (G, v, C) => placing.some((w) => find(G, v, C, w)[0]);
// The easiest next step. For a step that only crosses out, one that opens a cell at once comes first.
export function next(G, v, cut = null, most = 4) {
  const C = open(G, v, cut); for (const way of Object.keys(WAYS)) { if (WAYS[way].tier > most) break; if (placing.includes(way)) { const [s] = find(G, v, C, way); if (s) return s; continue; }
    const all = find(G, v, C, way, true); if (all.length) return all.find((s) => { const D = C.slice(); for (const [c, m] of s.off) D[c] &= ~m; return single(G, v, D); }) || all[0]; }
  return null;
}
// Solves a whole puzzle quickly and says which ways it took. tier 5 means the teacher got stuck.
export function grade(G, given) {
  const v = given.slice(), C = open(G, v), took = {}; let left = v.filter((x) => !x).length, tier = 0;
  outer: while (left) { for (const way of Object.keys(WAYS)) { const [s] = find(G, v, C, way); if (!s) continue; took[way] = (took[way] || 0) + 1; tier = Math.max(tier, WAYS[way].tier); if (s.off) for (const [c, m] of s.off) C[c] &= ~m; else { v[s.at] = s.d; C[s.at] = 0; left--; for (const p of G.peers[s.at]) C[p] &= ~bit(s.d); } continue outer; } return { tier: 5, took, v }; }
  return { tier, took, v };
}
