// What may happen in a two-player room. One plain function, used by the page and by the server alike,
// so both always agree. It checks seats and turns; whether a move is legal is checked by the rules in each page.
import { newSudoku, stepSudoku } from './room-sudoku.js';
export const KINDS = ['go', 'xiangqi', 'chess', 'gomoku', 'othello'];
const MOVE = { gomoku: /^[a-o]{2}$/, othello: /^(pass|[a-h][1-8])$/, go: /^(pass|[a-s]{2})$/, xiangqi: /^[a-i]([1-9]|10)[a-i]([1-9]|10)$/, chess: /^[a-h][1-8][a-h][1-8][qrbn]?$/ };
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, n), no = (why) => ({ error: why });
export function newRoom({ kind, size, side, mode, puzzle, rule, host }) {
  if (kind === 'sudoku') return newSudoku({ mode, puzzle, host }); if (!KINDS.includes(kind)) return no('沒有這種棋'); if (kind === 'go' && ![9, 13, 19].includes(+size)) return no('棋盤大小不對'); const seat = side === 1 ? 1 : 0;
  const seats = [null, null]; seats[seat] = { id: host.id, name: text(host.name, 16) || '玩家', hero: text(host.hero, 20) };
  return { v: 1, kind, opts: kind === 'go' ? { size: +size, komi: 7.5 } : kind === 'gomoku' ? { size: 15, rule: rule === 'renju' ? 'renju' : 'free' } : {}, seats, moves: [], ended: null, dead: null, ok: [], ask: null, round: 1, n: 1 };
}
export const seatOf = (s, id) => s.seats.findIndex((p) => p?.id === id);
const passes = (s) => s.kind === 'go' && s.moves.length > 1 && s.moves.at(-1) === 'pass' && s.moves.at(-2) === 'pass';
// Returns the next state, or {error}. `id` is who sent it. The given state is never changed.
export function step(old, a, id) {
  if (old.kind === 'sudoku') return stepSudoku(old, a, id);
  const s = structuredClone(old), me = seatOf(s, id), turn = s.moves.length % 2, done = () => { s.n++; return s; };
  if (a.t === 'join') { if (me >= 0) return old; const free = s.seats.indexOf(null); if (free < 0) return no('這間房已經有兩個人了'); s.seats[free] = { id, name: text(a.name, 16) || '玩家', hero: text(a.hero, 20) }; return done(); }
  if (me < 0) return no('你不在這間房裡');
  switch (a.t) {
    case 'move': if (s.ended) return no('這盤已經結束'); if (s.seats.includes(null)) return no('要等對手進來才能開始'); if (passes(s)) return no('正在數子'); if (a.ply !== s.moves.length) return no('棋盤已經更新，請再下一次'); if (turn !== me) return no('還沒輪到你'); if (typeof a.m !== 'string' || !MOVE[s.kind].test(a.m)) return no('看不懂這一步'); if (s.moves.length >= 800) return no('這盤太長了'); s.moves.push(a.m); s.ask = null; s.dead = null; s.ok = []; return done();
    case 'over': if (s.ended || a.ply !== s.moves.length) return old; { const w = a.winner; if (![0, 1, null].includes(w)) return no('結果不對'); s.ended = { winner: w, why: text(a.why, 30) }; s.ask = null; return done(); }
    case 'resign': if (s.ended) return old; s.ended = { winner: 1 - me, why: '對方認輸' }; s.ask = null; return done();
    case 'ask': if (!['undo', 'draw', 'again'].includes(a.what)) return no('看不懂這個要求'); if (a.what === 'again' ? !s.ended : s.ended) return old; if (s.ask && s.ask.by !== me && s.ask.what === a.what) return step(old, { t: 'answer', yes: true }, id); if (a.what === 'undo' && !s.moves.some((_, i) => i % 2 === me)) return no('你還沒下過棋'); s.ask = { by: me, what: a.what }; return done();
    case 'answer': { const q = s.ask; if (!q || q.by === me) return old; s.ask = null; if (!a.yes) { s.said = { to: q.by, n: s.n + 1 }; return done(); } if (q.what === 'draw') s.ended = { winner: null, why: '雙方同意和棋' }; else if (q.what === 'undo') { let m; do m = s.moves.pop(); while (s.moves.length && (s.moves.length % 2 !== q.by || (m === 'pass' && s.kind === 'othello'))); s.dead = null; s.ok = []; } else { s.seats.reverse(); s.moves = []; s.ended = null; s.dead = null; s.ok = []; s.round++; } return done(); }
    case 'dead': if (!passes(s) || s.ended) return old; if (!Array.isArray(a.list) || a.list.length > 361 || a.list.some((i) => !Number.isInteger(i) || i < 0 || i >= s.opts.size ** 2)) return no('標記不對'); s.dead = [...new Set(a.list)].sort((x, y) => x - y); s.ok = []; return done();
    case 'count': if (!passes(s) || s.ended || !s.dead) return old; if (!s.ok.includes(me)) s.ok.push(me); return done();
    case 'goon': if (!passes(s) || s.ended) return old; s.moves.splice(-2); s.dead = null; s.ok = []; return done();
    default: return no('看不懂這個動作');
  }
}
export const counting = passes;
