// Which puzzles of each level have been finished on this device. A puzzle is known by its first four digits: reshuffled, it is still the
// same one. Kept as { level: { puzzle: [when, ms, hints, reshuffle, times, best ms] } }, some fifty characters each, so the whole bank fits.
import { codeOf, known, sizeOf } from './bank.js';
export function note(done, { code, ms, hints, at }) { const l = (done[code[0]] ??= {}), i = +code.slice(1, 4), was = l[i]; l[i] = [at, ms, hints || 0, +code.slice(4), (was?.[4] || 0) + 1, Math.min(ms, was?.[5] ?? ms)]; return done; }
// Games finished before this list existed, or in an older copy of the page, come from the log. Doing it twice changes nothing.
export function catchUp(done, log) { for (const g of log.slice().reverse()) if (known(g.code) && !(done[g.code[0]]?.[+g.code.slice(1, 4)]?.[0] >= g.at)) note(done, g); return done; }
export const finished = (done, set) => Object.entries(done[set] || {}).filter(([i]) => +i < sizeOf(set)).map(([i, [at, ms, hints, k, times, best]]) => ({ i: +i, code: codeOf(set, +i, k), at, ms, hints, times, best })).sort((a, b) => b.at - a.at);
// A new puzzle comes straight from those not done yet. When a level is all done, it comes from those done the fewest times, so they go round again.
// skip holds puzzles that are on the table already; they are only used when nothing else is left.
export function fresh(set, done, skip = [], rnd = Math.random) {
  const times = Array.from({ length: sizeOf(set) }, (_, i) => done[set]?.[i]?.[4] || 0), least = Math.min(...times), left = [...times.keys()].filter((i) => times[i] === least);
  const busy = new Set(skip.filter((c) => c?.[0] === set).map((c) => +c.slice(1, 4))), other = left.filter((i) => !busy.has(i)), from = other.length ? other : left; return codeOf(set, from[Math.floor(rnd() * from.length)], Math.floor(rnd() * 1000));
}
