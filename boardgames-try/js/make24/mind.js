// A character that races at 24 點: it knows the answer, and takes about as long as a person of its level would.
import { solve } from './rules.js';
const PACE = { easy: 55, normal: 32, hard: 18, max: 9 };
export function best(v, level, rnd = Math.random) {
  if (!v.open) return null; if (v.skip.length === v.n - 1) return { m: 'skip', wait: 300 }; const l = solve(v.nums, 40).sort((a, b) => a.odd - b.odd || a.e.length - b.e.length); return { m: l[0].e, wait: PACE[level] * 1000 * (0.55 + rnd() * 0.9) * (l[0].odd ? 1.4 : l.length > 5 ? 0.8 : 1.1) };
}
