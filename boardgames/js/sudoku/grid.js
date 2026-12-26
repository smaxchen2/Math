// The board itself: 4, 6 or 9 a side, with or without the two diagonals. Digits are 1..n and 0 is empty; a set of digits is a bit mask.
const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }, made = {};
export const bit = (d) => 1 << (d - 1), has = (m, d) => (m >> (d - 1)) & 1;
export const size = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
export const digits = (m) => { const l = []; for (let d = 1; m; d++, m >>= 1) if (m & 1) l.push(d); return l; };
export function grid(n, dia = false) {
  const key = n + (dia ? 'x' : ''); if (made[key]) return made[key];
  const [bh, bw] = BOX[n], N = n * n, across = n / bw, seq = [...Array(n).keys()], units = [];
  for (const i of seq) units.push({ k: 'row', i, s: seq.map((c) => i * n + c) });
  for (const i of seq) units.push({ k: 'col', i, s: seq.map((r) => r * n + i) });
  for (const i of seq) units.push({ k: 'box', i, s: seq.map((j) => (Math.floor(i / across) * bh + Math.floor(j / bw)) * n + (i % across) * bw + (j % bw)) });
  if (dia) units.push({ k: 'dia', i: 0, s: seq.map((i) => i * n + i) }, { k: 'dia', i: 1, s: seq.map((i) => i * n + n - 1 - i) });
  const of = Array.from({ length: N }, () => []); units.forEach((u, i) => { u.id = i; u.s.forEach((s) => of[s].push(i)); });
  const peers = of.map((us, s) => [...new Set(us.flatMap((u) => units[u].s))].filter((x) => x !== s).sort((a, b) => a - b));
  return (made[key] = { n, dia, N, bh, bw, across, units, of, peers, full: (1 << n) - 1 });
}
// Up to `limit` full answers of a board. Two answers are enough to know that a puzzle is no puzzle.
export function answers(G, cells, limit = 2, pick = null) {
  const used = new Int32Array(G.units.length), a = cells.slice(), out = [];
  for (let s = 0; s < G.N; s++) if (a[s]) for (const u of G.of[s]) { if (used[u] & bit(a[s])) return out; used[u] |= bit(a[s]); }
  const go = () => {
    let at = -1, free = 0, few = 99;
    for (let s = 0; s < G.N; s++) if (!a[s]) { let m = 0; for (const u of G.of[s]) m |= used[u]; m = G.full & ~m; const c = size(m); if (c < few) { few = c; at = s; free = m; if (c < 2) break; } }
    if (at < 0) { out.push(a.slice()); return out.length >= limit; }
    const list = digits(free); if (pick) for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(pick() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    for (const d of list) { a[at] = d; for (const u of G.of[at]) used[u] ^= bit(d); const stop = go(); a[at] = 0; for (const u of G.of[at]) used[u] ^= bit(d); if (stop) return true; }
    return false;
  };
  go(); return out;
}
// The same numbers from the same seed on every device.
export function dice(seed) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
export const shuffled = (list, rnd) => { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
