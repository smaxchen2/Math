// Counting tai and waits, checked against examples printed on the pages where the usual rules were looked up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, countsOf, dice, FLOWER } from '../../js/mahjong/tiles.js';
import { splits, missing, waits, readyBy } from '../../js/mahjong/hand.js';
import { score, payments, dealerTai, flowerWin } from '../../js/mahjong/score.js';
import { TAI, DEFAULTS } from '../../js/mahjong/tai.js';
import { fromExample } from '../../js/mahjong/example.js';

const list = (r) => Object.fromEntries(r.items.map((i) => [i.id, i.n]));
const hand = (ex) => score(fromExample({ seat: 2, round: 0, ...ex }));
const same = (ex, want) => { const r = hand(ex); assert.deepEqual(list(r), want); assert.equal(r.total, Object.values(want).reduce((a, b) => a + b, 0)); };

test('waits: hands printed by Kuo Chun-I in The News Lens', () => {
  const w = (t, n = 5) => waits(countsOf(parse(t + 'm')), n).map((k) => k + 1).join('');
  assert.equal(w('3456667888', 3), '256789');
  for (const t of ['1122233345678999', '1112345667788999', '1112345666777888', '1112345566778999', '1112344556678999']) assert.equal(w(t), '123456789', t);
});
test('waits: the plain shapes', () => {
  const w = (t) => waits(countsOf(parse(t + '777z888s')), 3).join(); // two sets are done, one more set and the pair to go
  assert.equal(w('4599p'), parse('36p').join()); assert.equal(w('4699p'), parse('5p').join()); assert.equal(w('1299p'), parse('3p').join()); assert.equal(w('8911p'), parse('7p').join());
  assert.equal(w('4499p'), parse('49p').join()); assert.equal(w('4567p'), parse('47p').join()); assert.equal(w('4445p'), parse('356p').join());
});
test('the distance to a win agrees with cutting the hand, on random hands', () => {
  const r = dice(11); let won = 0;
  for (let i = 0; i < 1500; i++) {
    // half the hands are built from sets, with at most one tile changed
    const c = new Uint8Array(34); let left = 5; while (left) { const k = Math.floor(r.next() * 34), run = r.next() < 0.6 && k < 27 && k % 9 < 7; if (run && c[k] < 4 && c[k + 1] < 4 && c[k + 2] < 4) { c[k]++; c[k + 1]++; c[k + 2]++; left--; } else if (!run && c[k] < 2) { c[k] += 3; left--; } }
    let p; do p = Math.floor(r.next() * 34); while (c[p] > 2); c[p] += 2; if (i % 2) { let a, b; do a = Math.floor(r.next() * 34); while (!c[a]); c[a]--; do b = Math.floor(r.next() * 34); while (c[b] > 3); c[b]++; }
    const cut = splits(c, 5).length > 0; assert.equal(missing(c, 5) === 0, cut); assert.ok(missing(c, 5) <= 1); if (cut) won++;
  }
  assert.ok(won > 750);
});
test('ready hands: what to throw and what then wins', () => { const r = readyBy(parse('123456m789p23499s5z45s'), 5); assert.deepEqual([...r.keys()], parse('5z')); assert.deepEqual(r.get(31), parse('36s')); assert.equal(readyBy(parse('147m258p369s1234567z1m'), 5).size, 0); });

// The five worked examples of 一元麻將.
test('example 1: closed and self-drawn, 3', () => same({ on: [], in: '234m678m333p567p45s88s', win: '6s', self: 1 }, { closedSelf: 3 }));
test('example 2: 平胡 with a chow, 2; self-drawn it is only 自摸, 1', () => {
  const ex = { on: ['123m'], in: '456m234p678p56s99s', win: '7s' }; same(ex, { pinghu: 2 }); same({ ...ex, self: 1 }, { selfDraw: 1 });
});
test('example 3: dealer on the first repeat, self-drawn, red dragon, 5 in all', () => {
  const ex = { on: ['555z'], in: '234m456p789p23s66s', win: '4s', self: 1, seat: 0, round: 1 }; same(ex, { redTriplet: 1, selfDraw: 1 }); assert.equal(hand(ex).total + dealerTai(1), 5);
});
test('example 4: one suit with honors, seat wind, one own flower, 6', () => same({ on: ['222z'], in: '123p456p789p23p44z', win: '4p', f: '23f', seat: 1 }, { mixedSuit: 4, seatWind: 1, ownFlower: 1 }));
test('example 5: all triplets, three of them hidden, 7; on a discard only 4', () => {
  const ex = { on: ['333m', '888p'], in: '555s999m77s22p', win: '7s', self: 1 }; same(ex, { allTriplets: 4, threeHidden: 2, selfDraw: 1 }); same({ ...ex, self: 0 }, { allTriplets: 4 });
});
// Totals printed by uptogo, madestudio and toolmaple.
test('closed with a dragon and an own flower, 3', () => same({ on: [], in: '555z234m678m45p789s22s', win: '6p', f: '3f' }, { closed: 1, redTriplet: 1, ownFlower: 1 }));
test('three dragons, all triplets, single wait, 13', () => same({ on: ['555z', '666z', '777z', '222m'], in: '444p9s', win: '9s' }, { bigDragons: 8, allTriplets: 4, singleWait: 1 }));
test('closed 平胡 on a discard, 3; self-drawn also 3', () => { const ex = { on: [], in: '123m456m234p678p56s99s', win: '7s' }; same(ex, { pinghu: 2, closed: 1 }); same({ ...ex, self: 1 }, { closedSelf: 3 }); });

test('平胡 needs no flower, a number pair and two sides', () => {
  const ex = { on: ['123m'], in: '456m234p678p56s99s', win: '7s' };
  assert.ok(!list(hand({ ...ex, f: '1f' })).pinghu); assert.ok(!list(hand({ ...ex, in: '456m234p678p56s22z' })).pinghu); assert.ok(!list(hand({ ...ex, in: '456m234p678p57s99s', win: '6s' })).pinghu); assert.ok(!list(hand({ ...ex, in: '456m234p678p89s22s', win: '7s' })).pinghu);
});
test('waiting for the pair at two ends is neither 平胡 nor a single wait', () => same({ on: ['123m'], in: '456m234p678p3456s', win: '3s' }, {}));
test('a kong in the hand keeps it closed and counts as a hidden triplet', () => same({ on: ['h222m'], in: '999m444p678s34s55p', win: '5s' }, { threeHidden: 2, closed: 1 }));
test('五暗刻 also counts 碰碰胡, but not 門清', () => same({ on: [], in: '111m333p777s111z444z9p', win: '9p', seat: 2, round: 2 }, { allTriplets: 4, fiveHidden: 8, singleWait: 1 }));
test('四喜: the small one adds the winds, the big one does not', () => {
  same({ on: ['111z', '333z'], in: '444z22z12m678p', win: '3m', seat: 2, round: 0 }, { smallWinds: 8, roundWind: 1, seatWind: 1, singleWait: 1 }); same({ on: ['111z', '222z', '333z'], in: '444z12m55p', win: '3m', seat: 2, round: 0 }, { bigWinds: 16, singleWait: 1 });
});
test('the same wind for round and seat counts twice', () => same({ on: ['111z'], in: '456m123p789s67m55p', win: '8m', seat: 0, round: 0 }, { roundWind: 1, seatWind: 1 }));
test('字一色 does not add 碰碰胡 or 混一色', () => { const l = list(hand({ ...TAI.allHonors.ex })); assert.ok(l.allHonors && !l.allTriplets && !l.mixedSuit); });
test('five sets on the table', () => { const ex = { on: ['123m', '444p', '678s', '555s', '234p'], in: '8s', win: '8s' }; same(ex, { allBegged: 2 }); same({ ...ex, self: 1 }, { selfDraw: 1, halfBegged: 1 }); });
test('a set of four flowers takes its own flower along', () => { const ex = { on: ['123m'], in: '456m234p678p56s99s', win: '7s', seat: 1 }; same({ ...ex, f: '1234f' }, { flowerSet: 2 }); same({ ...ex, f: '12346f' }, { flowerSet: 2, ownFlower: 1 }); });
test('winning at the very start', () => {
  const ex = { on: [], in: '777p23m456m678s234p88s', win: '1m' }; same({ ...ex, self: 1, first: 'heaven' }, { heaven: 24 }); same({ ...ex, self: 1, first: 'earth' }, { earth: 16 }); same({ ...ex, first: 'human' }, { human: 8 });
  same({ ...ex, ready: 'dealerReady' }, { dealerReady: 8 }); same({ ...ex, ready: 'earlyReady', self: 1 }, { earlyReady: 4, selfDraw: 1 }); same({ ...ex, ready: 'declared' }, { declared: 1, closed: 1 });
});
test('the players choose the numbers: 0 leaves a pattern out and gives its parts back', () => {
  const tai = { closedSelf: 0, smallDragons: 0 }; same({ on: [], in: '234m678m333p567p45s88s', win: '6s', self: 1, tai }, { selfDraw: 1, closed: 1 }); same({ ...TAI.smallDragons.ex, tai }, { redTriplet: 1, greenTriplet: 1 });
  same({ on: ['333m', '888p'], in: '555s999m77s22p', win: '7s', tai: { allTriplets: 2 } }, { allTriplets: 2 });
});
test('every pattern has an example that wins and shows it', () => {
  for (const [id, t] of Object.entries(TAI)) { if (!t.ex) { assert.equal(t.g, 'dealer'); continue; } if (!t.ex.in) continue; const e = fromExample(t.ex); assert.equal(e.hand.length + 3 * e.melds.length, 17, id); const c = countsOf([...e.hand, ...e.melds.flatMap((m) => (m.t === 'chi' ? [m.k, m.k + 1, m.k + 2] : Array(m.t === 'pon' ? 3 : 4).fill(m.k)))]); assert.ok(c.every((x) => x <= 4), id + ' has five of a kind'); const r = score(e); assert.ok(r, id + ' does not win'); assert.ok(r.items.some((i) => i.id === id), `${id}: ${r.items.map((i) => i.name)}`); }
});
test('points', () => {
  assert.deepEqual(payments({ winner: 2, payers: [1], total: 3, dealer: 0, streak: 0 }).change, [0, -6, 6, 0]); // the dealer has no part in it
  assert.deepEqual(payments({ winner: 2, payers: [0, 1, 3], total: 3, dealer: 0, streak: 1 }).change, [-9, -6, 21, -6]); // the dealer pays 3 tai more on the first repeat
  assert.deepEqual(payments({ winner: 0, payers: [1, 2, 3], total: 5, dealer: 0, streak: 2 }).change, [39, -13, -13, -13]); // 5 + 5
  assert.equal(dealerTai(0), 1); assert.equal(dealerTai(2), 5); assert.equal(dealerTai(12), 21); assert.equal(flowerWin('eightFlowers').total, 8); assert.equal(DEFAULTS.heaven, 24); assert.equal(FLOWER, 34);
});
