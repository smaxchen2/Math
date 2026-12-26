// What may happen in a two-player sudoku room: a race on two boards, or one board solved together. Used by room-logic.js, so by the page
// and the server alike. It knows no answers: each page checks digits against the puzzle bank.
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, n), no = (why) => ({ error: why }), CODE = /^[1-9]\d{6}$/, blank = (s) => { s.done = [0, 0]; s.fin = [null, null]; s.cells = {}; s.ended = null; s.ask = null; };
export function newSudoku({ mode, puzzle, host }) {
  if (!['race', 'team'].includes(mode)) return no('沒有這種玩法'); if (!CODE.test(puzzle)) return no('沒有這個題號');
  const s = { v: 1, kind: 'sudoku', mode, puzzle, opts: {}, seats: [{ id: host.id, name: text(host.name, 16) || '玩家', hero: text(host.hero, 20) }, null], moves: [], dead: null, ok: [], round: 1, n: 1 }; blank(s); return s;
}
export function stepSudoku(old, a, id) {
  const s = structuredClone(old), me = s.seats.findIndex((p) => p?.id === id), done = () => { s.n++; return s; }, size = { 1: 16, 2: 36 }[s.puzzle[0]] || 81, top = Math.sqrt(size);
  if (a.t === 'join') { if (me >= 0) return old; const free = s.seats.indexOf(null); if (free < 0) return no('這間房已經有兩個人了'); s.seats[free] = { id, name: text(a.name, 16) || '玩家', hero: text(a.hero, 20) }; return done(); }
  if (me < 0) return no('你不在這間房裡'); if (['done', 'fin', 'cell'].includes(a.t) && s.seats.includes(null)) return no('要等對手進來才能開始');
  switch (a.t) {
    case 'done': if (s.mode !== 'race' || s.ended || a.round !== s.round || !Number.isInteger(a.count) || a.count < 0 || a.count > size || a.count === s.done[me]) return old; s.done[me] = a.count; return done();
    case 'fin': if (s.ended || a.round !== s.round) return old; if (!Number.isInteger(a.ms) || a.ms < 0) return no('時間不對'); s.fin[me] = a.ms; s.ended = s.mode === 'race' ? { winner: me, why: '先填完' } : { winner: null, why: '一起完成' }; s.ask = null; return done();
    case 'cell': { if (s.mode !== 'team' || s.ended || a.round !== s.round) return old; if (!Number.isInteger(a.s) || a.s < 0 || a.s >= size || !Number.isInteger(a.d) || a.d < 0 || a.d > top) return no('看不懂這一格'); const had = s.cells[a.s]; if ((had?.[0] || 0) === a.d) return old; if (a.d) s.cells[a.s] = [a.d, me]; else delete s.cells[a.s]; return done(); }
    case 'resign': if (s.ended || s.mode !== 'race') return old; s.ended = { winner: 1 - me, why: '對方放棄' }; s.ask = null; return done();
    case 'ask': if (a.what !== 'again' || !CODE.test(a.puzzle)) return no('看不懂這個要求'); if (!s.ended && s.mode === 'race') return old; if (s.ask && s.ask.by !== me) return stepSudoku(old, { t: 'answer', yes: true }, id); s.ask = { by: me, what: 'again', puzzle: a.puzzle }; return done();
    case 'answer': { const q = s.ask; if (!q || q.by === me) return old; if (!a.yes) { s.ask = null; s.said = { to: q.by, n: s.n + 1 }; return done(); } s.puzzle = q.puzzle; blank(s); s.round++; return done(); }
    default: return no('看不懂這個動作');
  }
}
