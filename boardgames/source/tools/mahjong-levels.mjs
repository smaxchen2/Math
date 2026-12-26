// Lets the levels play each other: node tools/mahjong-levels.mjs hard normal 200 seats one `hard` against three `normal` for 200 hands, in every seat.
import { newMatch, nextHand, act, legal, view } from '../../js/mahjong/game.js';
import { decide } from '../../js/mahjong/mind.js';
import { dice } from '../../js/mahjong/tiles.js';
const [a, b, n = 200, from = 1] = process.argv.slice(2), r = dice(+from * 77), got = { pts: 0, win: 0, pay: 0, hands: 0, draws: 0, self: 0, tai: 0, wins: 0, sq: 0 }; let slow = 0, calls = 0, spent = 0;
for (let g = 0; got.hands < +n; g++) {
  const s = newMatch({ seed: +from * 100000 + g, rounds: 1 }), me = g % 4; let before = [0, 0, 0, 0];
  while (s.phase !== 'done') {
    if (s.phase === 'over') { const x = s.scores[me] - before[me]; got.pts += x; got.sq += x * x; got.hands++; before = s.scores.slice(); if (s.result.type === 'draw') got.draws++; else { got.wins++; got.tai += s.result.total; if (s.result.self) got.self++; if (s.result.winner === me) got.win++; if (s.result.from === me) got.pay++; } nextHand(s); continue; }
    for (let i = 0; i < 4; i++) if (legal(s, i)) { const t = performance.now(), m = decide(view(s, i), i === me ? a : b, r.next), d = performance.now() - t; slow = Math.max(slow, d); spent += d; calls++; if (!act(s, i, m)) throw new Error(JSON.stringify(m)); break; }
  }
}
const h = got.hands, p = got.pts / h; console.log(JSON.stringify({ a, b, hands: h, pointsPerHand: +p.toFixed(2), error: +(Math.sqrt(got.sq / h - p * p) / Math.sqrt(h)).toFixed(2), wins: +(got.win / h).toFixed(3), pays: +(got.pay / h).toFixed(3), draws: +(got.draws / h).toFixed(3), selfDrawn: +(got.self / got.wins).toFixed(2), meanTai: +(got.tai / got.wins).toFixed(2), slowestMs: Math.round(slow), meanMs: +(spent / calls).toFixed(2) }));
