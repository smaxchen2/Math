// Turning a position into a question for a language model, and its answer back into a checked move.
// `facts` holds only short, plain fields, so our server can check them and build the same prompt itself.
import { readMove } from './rules-fish.js';
import { rebuild } from './records.js';
import { prompt } from './llm-prompt.js';
export { prompt };
const XQ = { K: '帥', A: '仕', B: '相', R: '俥', N: '傌', C: '炮', P: '兵', k: '將', a: '士', b: '象', r: '車', n: '馬', c: '包', p: '卒' };
function picture(g) {
  const [w, h] = g.size, at = new Map(g.cells().map((c) => [c.x + ',' + c.y, c.p])), rows = [];
  for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) { const p = at.get(x + ',' + y); r += (g.kind === 'go' ? (p ? (p === 'B' ? 'X' : 'O') : '.') : g.kind === 'xiangqi' ? (p ? XQ[p] : '．') : p || '.') + (g.kind === 'xiangqi' ? '' : ' '); } rows.push(String(h - y).padStart(2) + ' ' + r.trimEnd()); }
  rows.push('   ' + (g.kind === 'go' ? 'ABCDEFGHJKLMNOPQRST'.slice(0, w) : 'abcdefghi'.slice(0, w)).split('').join(g.kind === 'xiangqi' ? '　' : ' ')); return rows.join('\n');
}
export function facts(g, opts) {
  const labels = [], r = rebuild({ kind: g.kind, opts, moves: [] }); for (const m of g.moves) { labels.push(r.label(m)); r.play(m); } r.free(); const legal = g.legal().map((m) => g.label(m));
  return { kind: g.kind, side: g.turn, board: picture(g), history: labels.slice(-60), ply: g.moves.length, legal: g.kind === 'go' ? [] : legal, ban: g.kind === 'go' ? banned(g) : [], check: !!g.checked(), ...(g.kind === 'go' && { komi: g.komi }) };
}
const banned = (g) => { const ok = new Set(g.legal()), out = []; for (let y = 0; y < g.n; y++) for (let x = 0; x < g.n; x++) { const m = g.sq(x, y); if (!g.bd[g.i(m)] && !ok.has(m)) out.push(g.label(m)); } return out.slice(0, 60); };
export function answer(text, g) {
  let o = null; const t = String(text); for (const c of [t, t.match(/```(?:json)?([^]*?)```/)?.[1], t.slice(t.lastIndexOf('{'), t.lastIndexOf('}') + 1)]) { if (!c) continue; try { o = JSON.parse(c); break; } catch { /* try the next reading */ } }
  const raw = String(o?.move ?? '').trim().slice(0, 24), say = String(o?.say ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 60); let m = null;
  if (g.kind === 'go') { if (/^(pass|虛手|停一手)$/i.test(raw)) m = 'pass'; else { const c = raw.toUpperCase().match(/^([A-HJ-T])(\d{1,2})$/), x = c ? 'ABCDEFGHJKLMNOPQRST'.indexOf(c[1]) : -1, y = c ? g.n - +c[2] : -1; if (c && x < g.n && y >= 0 && y < g.n) m = g.sq(x, y); } if (m && !g.legal().includes(m)) m = null; } else if (raw) m = readMove(g, raw);
  return { move: m, say, raw };
}
// Ask up to three times. `call(prompt, facts, bad)` returns text. After three bad answers, `rescue` decides.
export async function choose(g, opts, call, rescue, still = () => true) {
  const f = facts(g, opts); let bad = ''; for (let i = 0; i < 3; i++) { const r = answer(await call(prompt(f, bad), f, bad), g); if (!still()) return null; if (r.move) return { move: r.move, say: r.say }; bad = r.raw || '（沒有棋步）'; } return rescue();
}
