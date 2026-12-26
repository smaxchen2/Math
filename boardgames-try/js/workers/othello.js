// Made by tools/build-minds.mjs from js/othello/. Change the files there, not this one.
(() => {
'use strict';
const M_othello_mind_js = (() => {
// The computer opponent for 黑白棋: looks ahead with alpha-beta, values corners, safe edges and room to move, and plays the end exactly.
const DIR = [-11, -10, -9, -1, 1, 9, 10, 11], CORNER = [[11, 1, 10], [18, -1, 10], [81, 1, -10], [88, -1, -10]];
const PLACE = (() => { const t = [100, -20, 10, 5, -20, -45, -2, -2, 10, -2, 4, 1, 5, -2, 1, 0], w = new Int16Array(100); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) w[(y + 1) * 10 + x + 1] = t[Math.min(y, 7 - y) * 4 + Math.min(x, 7 - x)]; return w; })();
const SPOTS = []; for (let p = 11; p < 89; p++) if (PLACE[p] || (p % 10 > 0 && p % 10 < 9)) SPOTS.push(p); SPOTS.sort((a, b) => PLACE[b] - PLACE[a]);
class Look {
  constructor(b, stop) { this.b = Uint8Array.from(b); this.stop = stop; this.n = 0; this.f = new Uint8Array(60 * 20); this.top = 0; }
  can(p, c) { const b = this.b, o = 3 - c; for (const d of DIR) { let q = p + d; if (b[q] !== o) continue; do q += d; while (b[q] === o); if (b[q] === c) return true; } return false; }
  put(p, c) { const b = this.b, o = 3 - c, s = this.top; for (const d of DIR) { let q = p + d; if (b[q] !== o) continue; do q += d; while (b[q] === o); if (b[q] === c) for (q -= d; q !== p; q -= d) { this.f[this.top++] = q; b[q] = c; } } b[p] = c; return s; }
  back(p, c, s) { const b = this.b, o = 3 - c; while (this.top > s) b[this.f[--this.top]] = o; b[p] = 0; }
  list(c) { const r = []; for (const p of SPOTS) if (!this.b[p] && this.can(p, c)) r.push(p); return r; }
  diff(c) { let k = 0; for (const p of SPOTS) { const v = this.b[p]; if (v) k += v === c ? 1 : -1; } return k; }
  worth(c) {
    const b = this.b, o = 3 - c; let v = 0, m = 0, w = 0, open = 0; for (const p of SPOTS) { const x = b[p]; if (x) { v += x === c ? PLACE[p] : -PLACE[p]; for (const d of DIR) if (!b[p + d]) open += x === c ? -1 : 1; } else { if (this.can(p, c)) m++; if (this.can(p, o)) w++; } }
    for (const [k, s, t] of CORNER) { const x = b[k]; if (!x) continue; const g = x === c ? 1 : -1; for (const d of [s, t]) for (let q = k + d, i = 0; i < 6 && b[q] === x; q += d, i++) v += g * (28 - Math.min(0, PLACE[q])); v += g * (b[k + s + t] === x ? 45 : 0); }
    return v + 9 * (m - w) + 2 * open;
  }
  dive(c, deep, a, z, end, passed = false) {
    if ((++this.n & 255) === 0 && performance.now() > this.stop) throw this; if (deep <= 0 && !end) return this.worth(c); let best = -1e9; const l = this.list(c); if (!l.length) { if (passed) { const d = this.diff(c); return end ? d : d * 1e4; } return -this.dive(3 - c, end ? deep : deep - 1, -z, -a, end, true); }
    if (deep > 3 || (end && l.length > 2 && deep > 4)) { const mv = new Map(); for (const p of l) { const s = this.put(p, c); let k = 0; for (const q of SPOTS) if (!this.b[q] && this.can(q, 3 - c)) k++; this.back(p, c, s); mv.set(p, k * 10 - PLACE[p]); } l.sort((x, y) => mv.get(x) - mv.get(y)); }
    for (const p of l) { const s = this.put(p, c); let v; try { v = -this.dive(3 - c, deep - 1, -z, -a, end); } finally { this.back(p, c, s); } if (v > best) best = v; if (v > a) a = v; if (a >= z) break; } return best;
  }
}
const LEVEL = { easy: { depth: 1, spread: 45, end: 0 }, normal: { depth: 2, spread: 14, end: 6 }, hard: { depth: 4, spread: 3, end: 10 }, max: { depth: 12, spread: 0, end: 14 } };
function best(q, rnd = Math.random) {
  const L = LEVEL[q.level] || LEVEL.normal, c = q.turn + 1, t0 = performance.now(), stop = t0 + (q.ms || 1200), S = new Look(q.b, stop); let l = S.list(c); if (!l.length) return { move: -1, score: 0 }; if (l.length === 1) return { move: l[0], score: 0 };
  const empty = SPOTS.reduce((k, p) => k + !S.b[p], 0), b0 = S.b.slice(); let marks = l.map(() => 0);
  // The easy level mostly likes to turn many stones over, as beginners do.
  if (q.level === 'easy') marks = l.map((p) => { const s = S.put(p, c), k = S.top - s; S.back(p, c, s); return k * 12 + PLACE[p] * 0.35; });
  else {
    const search = (deep, end) => { const got = []; let a = -1e9; for (const p of l) { const s = S.put(p, c); let v; try { v = -S.dive(3 - c, deep - 1, -1e9, L.spread && !end ? 1e9 : -a, end); } finally { S.back(p, c, s); } got.push([p, v]); if (v > a) a = v; } got.sort((x, y) => y[1] - x[1]); l = got.map((x) => x[0]); marks = got.map((x) => x[1]); };
    try { for (let d = 1; d <= L.depth; d++) { search(d, false); if (performance.now() > t0 + (stop - t0) * (empty <= L.end ? 0.15 : 0.5)) break; } if (empty <= L.end) { search(empty, true); return { move: l[0], score: marks[0] }; } } catch (e) { if (e !== S) throw e; S.b.set(b0); S.top = 0; }
  }
  if (!L.spread) return { move: l[0], score: marks[0] }; const top = Math.max(...marks), w = marks.map((x) => Math.exp((x - top) / L.spread)); let r = rnd() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return { move: l[i], score: marks[i] }; return { move: l[0], score: marks[0] };
}
return { LEVEL, best };
})();
const M_othello_worker_js = (() => {
const { best } = M_othello_mind_js;
onmessage = (e) => { const { id, op, q } = e.data; try { postMessage({ id, r: op === 'load' ? true : best(q) }); } catch (er) { postMessage({ id, error: String(er?.message || er) }); } };
return {  };
})();
})();
