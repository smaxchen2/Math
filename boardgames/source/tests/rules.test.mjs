import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadFish, FishGame, cnMove, readMove, iccs } from '../../js/rules-fish.js'; import { GoGame } from '../../js/rules-go.js'; import { write, read, rebuild, newGame } from '../../js/records.js';
await loadFish({ wasmBinary: fs.readFileSync(new URL('../../vendor/ffish/ffish.wasm', import.meta.url)) });
const perft = (g, d) => { const l = g.legal(); if (d === 1) return l.length; let n = 0; for (const m of l) { g.play(m); n += perft(g, d - 1); g.undo(); } return n; };
const seq = (g, s) => { for (const m of s.split(' ')) assert.ok(g.play(m), m + ' refused in ' + g.fen?.()); return g; };
let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
test('move counts match the published numbers', () => {
  assert.deepEqual([1, 2, 3].map((d) => perft(new FishGame('xiangqi'), d)), [44, 1920, 79666]);
  assert.deepEqual([1, 2, 3].map((d) => perft(new FishGame('chess'), d)), [20, 400, 8902]);
  assert.equal(perft(new FishGame('chess', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'), 3), 97862);
});
test('chess: illegal moves refused, mate, stalemate, repetition, castling, en passant, promotion', () => {
  const g = new FishGame('chess'); assert.equal(g.play('e2e5'), false); assert.equal(g.moves.length, 0);
  assert.deepEqual(seq(new FishGame('chess'), 'f2f3 e7e5 g2g4 d8h4').result(), { winner: 1, why: '將死' });
  assert.equal(new FishGame('chess', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').result().why, '逼和');
  const r = seq(new FishGame('chess'), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'); assert.equal(r.result().winner, null); assert.equal(r.play('e2e4'), false);
  assert.ok(seq(new FishGame('chess'), 'e2e4 a7a6 e4e5 d7d5').legal().includes('e5d6'));
  assert.ok(seq(new FishGame('chess'), 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5').legal().includes('e1g1'));
  assert.deepEqual(new FishGame('chess', '7k/P7/8/8/8/8/8/K7 w - - 0 1').legal().filter((m) => m.startsWith('a7')).sort(), ['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r']);
  assert.equal(new FishGame('chess', '7k/8/6K1/8/8/8/8/6N1 b - - 0 1').result().winner, null);
});
test('xiangqi: blocked horse, facing generals, mate, stalemate loses, perpetual check and chase lose, quiet repeat draws', () => {
  const g = new FishGame('xiangqi'); assert.ok(!g.legal().includes('b1d2')); assert.equal(g.play('b1d2'), false); assert.ok(g.play('b1c3'));
  assert.ok(!new FishGame('xiangqi', '4k4/9/9/9/9/4R4/9/9/9/4K4 w - - 0 1').legal().includes('e5d5'), 'uncovering the generals must be refused');
  assert.deepEqual(new FishGame('xiangqi', '3k5/3P5/3K5/9/9/9/9/9/9/9 b - - 0 1').result()?.winner ?? 0, 0);
  const st = new FishGame('xiangqi', '3k5/4R4/9/9/9/9/9/9/9/3K5 b - - 0 1').result(); assert.equal(st.winner, 0); assert.equal(st.why, '困斃');
  assert.deepEqual(seq(new FishGame('xiangqi', '4k4/9/9/9/9/9/9/9/3R5/5K3 w - - 0 1'), 'd2e2 e10d10 e2d2 d10e10 d2e2 e10d10 e2d2 d10e10').result(), { winner: 1, why: '長將判負' });
  const ch = seq(new FishGame('xiangqi', '3k5/9/9/9/c8/9/9/8R/9/4K4 w - - 0 1'), 'i3i6 a6a7 i6i7 a7a6 i7i6 a6a7 i6i7 a7a6 i7i6'); assert.deepEqual(ch.result(), { winner: 1, why: '長捉判負' });
  assert.equal(seq(new FishGame('xiangqi', '3k5/9/9/9/9/9/9/9/8R/4K4 w - - 0 1'), 'i2i3 d10d9 i3i2 d9d10 i2i3 d10d9 i3i2 d9d10').result().winner, null);
});
test('xiangqi: Chinese names are unique and can be read back, in 200 random games', () => {
  const g0 = new FishGame('xiangqi'); assert.equal(cnMove(g0, 'h3e3'), '炮二平五'); assert.equal(cnMove(g0, 'h1g3'), '馬二進三'); g0.play('h3e3'); assert.equal(cnMove(g0, 'h10g8'), '馬8進7'); assert.equal(iccs('h10g8'), 'H9-G7');
  let n = 0; for (let k = 0; k < 200; k++) { const g = new FishGame('xiangqi'); for (let i = 0; i < 90 && !g.over; i++) { const l = g.legal(), names = l.map((m) => cnMove(g, m)); assert.equal(new Set(names).size, l.length, g.fen() + ' ' + names); if (i % 9 === 0) l.forEach((m, j) => { assert.equal(readMove(g, names[j]), m); assert.equal(readMove(g, iccs(m)), m); }); g.play(l[Math.floor(rnd() * l.length)]); n++; } g.free(); } assert.ok(n > 5000);
});
test('go: capture, suicide, ko, superko, undo', () => {
  const g = seq(new GoGame(9), 'ba aa ab'); assert.equal(g.bd[0], 0); assert.equal(g.caps[0], 1); assert.equal(g.why('aa'), '下在這裡沒有氣，不能下'); assert.equal(g.play('aa'), false);
  const k = new GoGame(9, 7.5, { b: ['cc', 'bd', 'ce', 'dd'].slice(0, 3), w: ['dc', 'ed', 'de', 'cd'] }, 0); assert.ok(k.play('dd')); assert.equal(k.caps[0], 1); assert.match(k.why('cd'), /打劫/); assert.ok(k.play('ii')); assert.ok(k.play('ih')); assert.ok(k.play('cd'));
  const before = k.key(); k.undo(); assert.notEqual(k.key(), before); assert.ok(k.play('cd')); assert.equal(k.key(), before); while (k.undo()); assert.equal(k.caps[0] + k.caps[1], 0); assert.equal(k.seen.size, 1);
});
test('go: two passes, dead stones and the count', () => {
  const g = new GoGame(9, 7.5, { b: [...'abcdefghi'].map((c) => 'e' + c), w: [...'abcdefghi'].map((c) => 'f' + c).concat(['bb']) }); g.play('pass'); assert.ok(!g.counting); g.play('pass'); assert.ok(g.counting); assert.equal(g.play('aa'), false);
  assert.equal(g.score().black, 9 + 0 + 35 / 2); const s = g.score(new Set([g.i('bb')])); assert.equal(s.black, 45); assert.equal(s.white, 36 + 7.5); assert.equal(g.finish(new Set([g.i('bb')])).winner, 0); assert.equal(g.result().why, '贏 1.5 目'); assert.equal(g.result().sgf, 'B+1.5');
});
test('records: written, read and rebuilt the same, 60 random games', () => {
  for (let k = 0; k < 60; k++) for (const kind of ['go', 'xiangqi', 'chess']) {
    const o = kind === 'go' ? { size: [9, 13, 19][k % 3], komi: 7.5 } : {}, g = newGame(kind, o); for (let i = 0; i < 80 && !g.over && !g.counting; i++) { const l = g.legal(); g.play(l[Math.floor(rnd() * l.length)]); }
    const rec = { kind, opts: o, moves: g.moves.slice(), names: ['甲 [一]', '乙\\二'], title: '測試', result: g.result(), notes: { 2: '好棋 ] \\ 一手' } }, back = read(write(rec)); assert.equal(back.kind, kind); assert.deepEqual(back.moves, rec.moves); if (kind === 'go') assert.deepEqual(back.names, rec.names);
    const h = rebuild(back); assert.equal(kind === 'go' ? h.key() : h.fen(), kind === 'go' ? g.key() : g.fen()); h.free(); g.free();
  }
});
test('records: other people\'s files, and bad ones', () => {
  assert.equal(read('1. e4 e5 2. Nf3 (2. f4 exf4) Nc6 {good} 3. Bb5 a6 1/2-1/2').moves.length, 6);
  assert.equal(read('1. 炮二平五 馬8進7\n2. 馬二進三 車9平8').moves.join(), 'h3e3,h10g8,h1g3,i10h10'); assert.equal(read('1. 炮二平五 马8进7 2. 马二进三 车9平8').moves.length, 4); assert.equal(read('[Game "Chinese Chess"]\n\n1. C2.5 H8+7').moves.length, 2);
  assert.throws(() => read('1. e4 e5 2. Ke3'), /第 3 步/); assert.throws(() => read('(;GM[1]SZ[9];B[aa];W[aa])'), /第 2 手/); assert.throws(() => read('')); assert.throws(() => read('hello there'));
  const s = read('(;GM[1]SZ[19]KM[6.5]PB[A]PW[B]RE[W+R](;B[pd]C[hi];W[dp](;B[pq])(;B[cc]))(;B[aa]))'); assert.equal(s.moves.join(), 'pd,dp,pq'); assert.equal(s.result.winner, 1); assert.equal(s.notes[1], 'hi');
});
