// The table fits every window: nothing outside it, nothing on top of something else, everything one presses big enough. And the rules that need a wall laid out by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, places, buttons, draw } from '../../js/mahjong/table.js';
import { newMatch, dealFrom, nextHand, act, legal, view, left, unseen, roundName } from '../../js/mahjong/game.js';
import { drawWide } from '../../js/mahjong/wide.js';
import { decide } from '../../js/mahjong/mind.js';
import { PALETTE } from '../../js/mahjong/art.js';
import { parse, kindOf } from '../../js/mahjong/tiles.js';

// Width and height of the window less the 46 to 50 of the bar at the top.
const SIZES = [[430, 694], [390, 614], [375, 504], [360, 594], [320, 520], [820, 1130], [1080, 700], [1180, 695], [1440, 850], [800, 314], [740, 310]];
test('the zones follow each other without touching, inside the window', () => {
  for (const [W, H] of SIZES) {
    const L = layout(W, H), at = `${W}x${H}`, end = L.hand.y + L.hand.rows * L.hand.th + (L.hand.rows - 1) * 5, col = L.cols[0];
    assert.ok(L.act.y + L.act.h <= H, at); assert.ok(end < L.act.y, at + ' hand on buttons'); assert.ok(L.tell.y + L.tell.h <= L.hand.y - 9, at + ' no room to lift a tile'); assert.ok(L.flat || L.me.y + L.me.h <= L.tell.y, at); assert.ok(L.cols.every((c) => c.riverY + L.river.rows * L.river.h <= (L.flat ? L.me.y : L.mine.y) + 0.01 && c.x >= 0 && c.x + c.w <= W), at + ' discards run into my row');
    assert.ok(col.riverY >= col.y + col.headH, at); assert.ok(L.act.h >= 44, at); assert.ok(L.hand.tw >= (W < 350 ? 31 : 35), `${at} tiles ${L.hand.tw}`); assert.ok(L.river.w >= 15, `${at} discards ${L.river.w}`); assert.ok(L.river.n * L.river.rows >= 18, `${at} room for ${L.river.n * L.river.rows}`); if (!L.flat) assert.ok(L.mid.h >= 34, `${at} middle ${L.mid.h}`);
  }
});
test('my tiles stay inside and apart, whatever is on the table', () => {
  for (const [W, H] of SIZES) for (let sets = 0; sets <= 5; sets++) for (const drawn of [false, true]) {
    const L = layout(W, H), melds = Array.from({ length: sets }, (_, i) => ({ t: i % 2 ? 'kan' : 'pon', ids: i % 2 ? [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3] : [i * 4, i * 4 + 1, i * 4 + 2] })), n = 16 - 3 * sets, ids = Array.from({ length: n + (drawn ? 1 : 0) }, (_, i) => 60 + i), p = places(L, melds, ids, drawn ? ids.at(-1) : null);
    assert.equal(p.length, 3 * sets + ids.length); for (const t of p) assert.ok(t.x >= 0 && t.x + L.hand.tw <= W + 0.1 && t.y >= L.hand.y - 0.1 && t.y + L.hand.th <= L.act.y, `${W}x${H} sets ${sets}`); const mine = p.filter((t) => t.id != null); for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) assert.ok(Math.abs(mine[i].x - mine[j].x) >= L.hand.tw - 0.2 || Math.abs(mine[i].y - mine[j].y) >= L.hand.th, 'tiles overlap');
  }
});
/* ---------- hands laid out by hand ---------- */
// Builds a wall so that seat 0 deals and holds `hands`, then draws come in the order of `then`; `back` are the last tiles, taken after a kong or a flower.
function table({ hands, then = '', back = '', tai = {} }) {
  const used = new Set(), get = (k) => { const l = k < 34 ? [0, 1, 2, 3].map((i) => k * 4 + i) : [k + 102], t = l.find((x) => !used.has(x)); assert.ok(t != null, 'too many of ' + k); used.add(t); return t; }, front = [...hands.flatMap((h) => parse(h).map(get)), ...parse(then).map(get)], tail = parse(back).map(get).reverse(), rest = [...Array(144).keys()].filter((t) => !used.has(t)), plain = rest.filter((t) => t < 136), flowers = rest.filter((t) => t >= 136);
  return dealFrom(newMatch({ seed: 1, dealer: 0, tai }), [...front, ...plain.slice(0, 40), ...flowers, ...plain.slice(40), ...tail]);
}
const JUNK = ['147m258p369s1234567z', '147m258p369s1234567z', '258m369p147s1234567z', '369m147p258s1234567z'], id = (s, seat, t) => { const k = parse(t)[0]; return s.hands[seat].find((x) => kindOf(x) === k); }, passAll = (s) => { for (let i = 0; i < 4; i++) if (s.phase === 'claim' && legal(s, i)) act(s, i, { a: 'pass' }); }, names = (s) => s.result.items.map((i) => i.id).sort();

test('the dealer can win before anything is thrown', () => { const s = table({ hands: ['777p23m456m678s234p88s', ...JUNK.slice(1)], then: '1m' }); assert.ok(legal(s, 0).win); assert.ok(act(s, 0, { a: 'win' })); assert.deepEqual(names(s), ['heaven']); assert.deepEqual(s.scores, [84, -28, -28, -28]); assert.equal(nextHand(s).streak, 1); assert.equal(s.dealer, 0); });
test('a first draw that wins, and a first discard that is won', () => {
  const s = table({ hands: [JUNK[0], '777p23m456m678s234p88s', JUNK[2], JUNK[3]], then: '9p1m' }); act(s, 0, { a: 'discard', id: id(s, 0, '9p') }); passAll(s); assert.ok(act(s, 1, { a: 'win' })); assert.deepEqual(names(s), ['earth']); nextHand(s); assert.equal(s.dealer, 1);
  const t = table({ hands: ['147m258p369s1234567z', '258m369p147s1234567z', '777p23m456m678s234p88s', '369m147p258s1234567z'], then: '1m' }); act(t, 0, { a: 'discard', id: id(t, 0, '1m') }); assert.ok(act(t, 2, { a: 'win' })); assert.deepEqual(names(t), ['human']); assert.equal(t.scores[0], -12);
});
test('the player nearest to the discard wins when two could, and nobody has to wait for the other', () => {
  const s = table({ hands: ['147m258p369s1234567z', '777p23m456m678s234p88s', '555p23m456m789s234p99s', '369m147p25s11234567z'], then: '1m' }); act(s, 0, { a: 'discard', id: id(s, 0, '1m') }); assert.ok(legal(s, 1).win && legal(s, 2).win); act(s, 2, { a: 'win' }); assert.equal(s.phase, 'claim'); act(s, 1, { a: 'win' }); assert.equal(s.result.winner, 1);
});
test('letting a win go blocks winning on a discard until the next own discard', () => {
  const s = table({ hands: ['147m258p369s1234567z', JUNK[2], '777p23m456m678s234p88s', '369m147p258s1234567z'], then: '1m4m9p' }); act(s, 0, { a: 'discard', id: id(s, 0, '1m') }); act(s, 2, { a: 'pass' }); assert.ok(s.passed[2]); passAll(s); assert.equal(s.turn, 1); act(s, 1, { a: 'discard', id: id(s, 1, '4m') }); assert.ok(!legal(s, 2)?.win); passAll(s); assert.equal(s.turn, 2); assert.ok(!legal(s, 2).win); act(s, 2, { a: 'discard', id: s.drawn }); assert.ok(!s.passed[2]);
});
test('a kong added to a triplet can be robbed', () => {
  const s = table({ hands: ['149m258p369s1234567z', '4499m19p147s1234567z', '777p23m567m678s234p88s', '369m369p258s1234567z'], then: '1p2s3s5p4m' }), next = () => { act(s, s.turn, { a: 'discard', id: s.drawn }); passAll(s); };
  act(s, 0, { a: 'discard', id: id(s, 0, '4m') }); act(s, 2, { a: 'pass' }); assert.ok(act(s, 1, { a: 'pon' })); act(s, 1, { a: 'discard', id: id(s, 1, '9p') }); passAll(s); assert.equal(s.turn, 2); next(); next(); next(); assert.equal(s.turn, 1); assert.deepEqual(legal(s, 1).add, [3]);
  act(s, 1, { a: 'add', k: 3 }); assert.equal(s.phase, 'rob'); assert.deepEqual(legal(s, 2), { win: true }); act(s, 2, { a: 'win' }); assert.ok(names(s).includes('robKong')); assert.equal(s.result.from, 1); assert.ok(s.result.change[1] < 0 && s.result.change[0] === 0);
});
test('a hidden kong is not shown to the others, and draws from the end of the wall', () => {
  const s = table({ hands: ['1111m258p369s123456z', ...JUNK.slice(1).map((h) => h.replace('147m', '247m'))], then: '9p', back: '7z' }), n = s.wall.length, last = s.wall.at(-1); assert.deepEqual(legal(s, 0).hid, [0]); act(s, 0, { a: 'hid', k: 0 }); assert.equal(s.wall.length, n - 1); assert.equal(s.drawn, last); assert.equal(view(s, 1).melds[0][0].k, null); assert.equal(view(s, 1).melds[0][0].ids.length, 0); assert.equal(view(s, 0).melds[0][0].k, 0); assert.equal(unseen(view(s, 0))[0], 0); assert.ok(unseen(view(s, 1))[0] >= 3);
});
test('nobody is shown the wall or the tiles of another', () => {
  const s = newMatch({ seed: 5 }), v = view(s, 2), told = JSON.stringify({ ...v, hand: 0, drawn: 0, legal: 0 }); assert.equal(v.wall, undefined); assert.equal(v.seed, undefined); assert.equal(v.hands, null); assert.ok(!v.log.some((e) => e.e === 'draw' && e.id != null)); for (const seat of [0, 1, 3]) assert.ok(!told.includes(JSON.stringify(s.hands[seat]))); assert.equal(v.drawn, s.turn === 2 ? s.drawn : null);
});
test('eight flowers win by themselves; with 0 tai they do not', () => {
  const hands = [JUNK[0], '147m258p369s1234567z', '258m369p147s1234567z', '369m147p258s1234567z'].map((h, i) => (i ? h : '147m258p3s12345678f')), s = table({ hands, back: '6m7m8m9m6p7p8p9p' }); assert.equal(s.result?.winner, 0); assert.deepEqual(names(s), ['eightFlowers']); assert.equal(s.result.change[1], -12);
  assert.equal(table({ hands, back: '6m7m8m9m6p7p8p9p', tai: { eightFlowers: 0 } }).result, null);
});
test('the last sixteen tiles stay; then the hand is drawn and the dealer deals again', () => {
  const s = newMatch({ seed: 3, dealer: 2 }); for (let i = 0; i < 2000 && s.phase !== 'over'; i++) for (let k = 0; k < 4; k++) { const o = legal(s, k); if (o) { act(s, k, o.play ? { a: 'discard', id: o.discard[0] } : { a: 'pass' }); break; } } assert.equal(s.result.type, 'draw'); assert.equal(left(s), 0); assert.ok(s.wall.length === 16); nextHand(s); assert.equal(s.dealer, 2); assert.equal(s.streak, 1);
});
test('after declaring, only the drawn tile can go', () => {
  const s = table({ hands: ['777p23m456m678s234p8s9p', ...JUNK.slice(1)], then: '8s1z2z3z5z' }), o = legal(s, 0); assert.ok(o.ready.length); act(s, 0, { a: 'discard', id: id(s, 0, '9p'), ready: true }); assert.equal(s.ready[0], 'dealerReady'); passAll(s); while (s.phase !== 'over' && s.turn !== 0) { act(s, s.turn, { a: 'discard', id: s.drawn }); passAll(s); } if (s.phase !== 'over') assert.deepEqual(legal(s, 0).discard, [s.drawn]);
});
test('buttons for each situation', () => {
  const v = { phase: 'claim', legal: { chi: [2, 3], pon: true, win: true }, ready: [null], seat: 0 }; assert.deepEqual(buttons(v, {}).map((b) => b.go), ['pass', 'askchi', 'pon', 'win']); assert.deepEqual(buttons(v, { chi: true }).map((b) => b.go), ['nochi', 'chi', 'chi']); assert.deepEqual(buttons({ ...v, legal: null }, {}), []);
});
test('the yellow side of the compass lies under the letter of whoever plays, the same way at all four sides', () => {
  const s = table({ hands: ['19m19p19s1234567z147m', ...JUNK.slice(1)] }), people = [0, 1, 2, 3].map((i) => ({ name: '孫尚香', face: '0 0 400 460', bg: '#fff', img: 'x' + i })), near = (a, b) => Math.abs(a - b) < 0.25; for (const theme of ['sanguo', 'idol']) for (const [W, H] of [[740, 340], [667, 331], [932, 430], [740, 430], [1180, 745], [1440, 900]]) {
    const shapes = []; for (let me = 0; me < 4; me++) for (let off = 0; off < 4; off++) {
      const v = view(s, me); v.turn = (me + off) % 4; const at = `${theme} ${W}x${H} side ${off}`, svg = drawWide(v, { hint: true, shout: {} }, W, H, people, PALETTE[theme], '東風東局'), all = [...svg.matchAll(/<path class="mj-turn" transform="rotate\((-?\d+) ([\d.]+) ([\d.]+)\)" d="([^"]+)"/g)]; assert.equal(all.length, 1, at); const [, turn, cx, cy, d] = all[0]; assert.equal(+turn, -90 * off + 0, at);
      // The corners of the shape, turned to where they are seen.
      const a = (+turn * Math.PI) / 180, pts = [...d.replace(/A[\d.]+ [\d.]+ 0 0 0 /g, 'L').matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [+x - cx, +y - cy]).map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); assert.equal(pts.length, 6, at); if (!off) shapes[me] = d; assert.equal(d, shapes[me], at + ' has a shape of its own');
      const in1 = ([x, y]) => pts.reduce((n, [x1, y1], i) => { const [x2, y2] = pts[(i + 5) % 6]; return n !== (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1); }, false);
      const word = [...svg.slice(svg.indexOf('mj-turn')).matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([東南西北])<\/text>/g)][0]; assert.ok(word, at + ' no letter'); const [, tx, ty, size] = word.map(Number), mid = [tx - cx, ty - cy - size * 0.36], r = size * 0.46; assert.ok(off % 2 ? near(mid[1], 0) : near(mid[0], 0), at); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) assert.ok(in1([mid[0] + i * r, mid[1] + j * r]), `${at}: the letter sticks out of the yellow`);
    }
  }
});
test('white words stand on black plates, which lie on no tile and on no other plate, on both tables and in both looks', () => {
  const people = [0, 1, 2, 3].map((i) => ({ name: '孫尚香呀', face: '0 0 400 460', bg: '#fff', img: 'x' + i })), num = (m) => m.slice(1).map(Number), hit = ([x, y, w, h], [X, Y, W, H]) => Math.min(x + w, X + W) - Math.max(x, X) > 1.5 && Math.min(y + h, Y + H) - Math.max(y, Y) > 1.5;
  const light = (c) => { const [r, g, b] = [1, 3, 5].map((i) => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; for (const p of Object.values(PALETTE)) { assert.equal(p.panel, '#0b0b0b'); for (const c of [p.ink, p.soft]) for (const bg of [p.panel, p.deep]) assert.ok((light(c) + 0.05) / (light(bg) + 0.05) > 7, c + ' on ' + bg); }
  for (const [draws, W, H, z] of [[drawWide, 740, 340, [860, 480, 2.4]], [drawWide, 550, 375, [860, 480, 2.4]], [drawWide, 932, 430, [860, 480, 2.4]], [drawWide, 1180, 745, [860, 480, 2.4]], [draw, 430, 694, [560, 700, 2]], [draw, 375, 504, [560, 700, 2]], [draw, 320, 520, [560, 700, 2]], [draw, 820, 1130, [560, 700, 2]]]) {
    const zoom = Math.max(1, Math.min(z[2], W / z[0], H / z[1])), s = newMatch({ seed: W, rounds: 1 }), seen = new Set(); let from = 0, no = 0, hands = 0;
    while (s.phase !== 'done' && hands < 2) {
      const v = view(s, 0), at = `${draws.name} ${W}x${H} left ${v.left}`; if (v.no !== no) { no = v.no; from = 0; } const svg = draws(v, { hint: true, from, onSize: (t) => { if (v.phase !== 'over') from = draws === draw ? Math.max(from, t) : t; } }, W, H, people, PALETTE.idol, roundName(v) + '連一'); assert.ok(!/fill="#0b0b0b" fill-opacity/.test(svg), at);
      const plates = [...svg.matchAll(/class="mj-plate" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)].map(num), tiles = [...svg.matchAll(/<use href="#mj[fb]" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)].map(num); plates.forEach((a, i) => { assert.ok(a[0] > -0.5 && a[0] + a[2] < W / zoom + 0.5, `${at}: plate outside ${a}`); for (const b of tiles) assert.ok(!hit(a, b), `${at}: plate ${a} on tile ${b}`); for (let j = 0; j < i; j++) assert.ok(!hit(a, plates[j]), `${at}: plates ${a} and ${plates[j]}`); }); seen.add(plates.length);
      if (s.phase === 'over') { hands++; nextHand(s); continue; } for (let i = 0; i < 4; i++) if (legal(s, i)) { act(s, i, decide(view(s, i), 'normal', () => 0.99)); break; }
    }
    assert.ok(Math.max(...seen) >= 1, `${W}x${H} never drew a plate`);
  }
});
test('the four-sided table: nothing leaves the window or lies on something else, from the first tile to the last, at every size', () => {
  const people = [0, 1, 2, 3].map((i) => ({ name: '孫尚香', face: '0 0 400 460', bg: '#fff', img: 'x' + i }));
  for (const [W, H] of [[740, 430], [660, 390], [550, 375], [740, 330], [844, 390], [1180, 745]]) {
    const zoom = Math.max(1, Math.min(2.4, W / 860, H / 480)), s = newMatch({ seed: W + H, rounds: 1 }); let from = 0, no = 0;
    while (s.phase !== 'done') {
      const v = view(s, 0); if (v.no !== no) { no = v.no; from = 0; } const svg = drawWide(v, { hint: true, sel: v.legal?.discard?.[0] ?? null, from, turn: true, onSize: (t) => { if (v.phase !== 'over') { assert.ok(!from || t <= from, 'tiles never grow within a hand'); from = t; } } }, W, H, people, PALETTE.sanguo, roundName(v)); assert.ok(!/NaN|undefined|Infinity/.test(svg)); if (v.phase !== 'over') assert.ok(from >= 20, 'tiles stay readable: ' + from);
      const b = [...svg.matchAll(/<use href="#mj[fb]" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)].map((m) => m.slice(1).map(Number)), flowers = v.flowers[0].length;
      b.forEach(([x, y, w, h], i) => { assert.ok(x > -1 && y > -1 && x + w < W / zoom + 1 && y + h < H / zoom + 1, `outside at ${W}x${H}: ${b[i]}`); if (flowers <= 3) for (let j = 0; j < i; j++) { const [X, Y, w2, h2] = b[j], stacked = Math.abs(w - w2) < 0.2 && [0.3, 0.24].some((k) => Math.abs(Math.abs(y - Y) - w * k) < 1); assert.ok(stacked || Math.min(x + w, X + w2) - Math.max(x, X) < 2 || Math.min(y + h, Y + h2) - Math.max(y, Y) < 2, `on top of each other at ${W}x${H}: ${b[i]} and ${b[j]}`); } });
      if (s.phase === 'over') { nextHand(s); continue; } for (let i = 0; i < 4; i++) if (legal(s, i)) { act(s, i, decide(view(s, i), 'normal', () => 0.99)); break; }
    }
  }
});
