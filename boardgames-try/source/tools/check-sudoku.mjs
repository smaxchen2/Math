// A second, separate check of the puzzle bank. It shares no code with the game: rules are written out again and solved as an exact cover.
// Usage: node tools/check-sudoku.mjs [site/data/sudoku.json]
import fs from 'node:fs';
const file = process.argv[2] || new URL('../../data/sudoku.json', import.meta.url), bank = JSON.parse(fs.readFileSync(file, 'utf8'));
const shape = { 1: [4, 2, 2, 0], 2: [6, 2, 3, 0], 3: [9, 3, 3, 0], 4: [9, 3, 3, 0], 5: [9, 3, 3, 0], 6: [9, 3, 3, 0], 7: [9, 3, 3, 1], 8: [9, 3, 3, 1], 9: [9, 3, 3, 1] };
export function solutions(text, [n, bh, bw, dia], stopAt = 2) {
  // Every way to place a digit covers four things: its cell, and the digit in its row, column and box. The diagonals may be covered once.
  const cols = new Map(), opts = new Map(), chosen = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const ch = text[r * n + c]; for (let d = 1; d <= n; d++) { const id = `${r},${c},${d}`, b = `${Math.floor(r / bh)}:${Math.floor(c / bw)}`, must = [`cell ${r},${c}`, `row ${r} ${d}`, `col ${c} ${d}`, `box ${b} ${d}`]; if (dia && r === c) must.push(`down ${d}`); if (dia && r + c === n - 1) must.push(`up ${d}`); opts.set(id, must); for (const m of must) { if (!cols.has(m)) cols.set(m, new Set()); cols.get(m).add(id); } } if (ch !== '.') chosen.push(`${r},${c},${ch}`); }
  const take = (id) => { const gone = []; for (const j of opts.get(id)) { for (const i of cols.get(j)) for (const k of opts.get(i)) if (k !== j) cols.get(k).delete(i); gone.push([j, cols.get(j)]); cols.delete(j); } return gone; };
  const undo = (gone) => { for (const [j, s] of gone.reverse()) { cols.set(j, s); for (const i of s) for (const k of opts.get(i)) if (k !== j) cols.get(k).add(i); } };
  for (const id of chosen) { if (opts.get(id).some((j) => !cols.has(j) || !cols.get(j).has(id))) return 0; take(id); }
  let found = 0; const walk = () => { if (!cols.size) return ++found >= stopAt; let best = null; for (const s of cols.values()) if (!best || s.size < best.size) best = s; for (const id of [...best]) { const g = take(id), stop = walk(); undo(g); if (stop) return true; } return false; }; walk(); return found;
}
const plain = (t) => t.replace(/[a-z]/g, (c) => '.'.repeat(c.charCodeAt(0) - 96));
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { let bad = 0, seen = new Set(), n = 0; for (const [k, list] of Object.entries(bank.sets)) { let few = 99, many = 0; for (const p of list) { const t = plain(p), c = t.replace(/\./g, '').length; n++; few = Math.min(few, c); many = Math.max(many, c); if (t.length !== shape[k][0] ** 2 || solutions(t, shape[k]) !== 1) { bad++; console.log('bad', k, p); } if (seen.has(p)) { bad++; console.log('twice', k, p); } seen.add(p); } console.log(`set ${k}: ${list.length} puzzles, ${few} to ${many} digits given`); } console.log(n, 'checked,', bad, 'bad'); process.exit(bad ? 1 : 0); }
