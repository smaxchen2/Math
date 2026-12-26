// Counts the tai of a winning hand. Everything it needs is passed in; it knows nothing of the table.
import { TAI, DEFAULTS, BASE } from './tai.js';
import { countsOf, nameOf, isHonor, isNumber, suitOf, rank, flowerSeat, SUITS, WINDS, E, RED, FLOWER } from './tiles.js';
import { splits, waits } from './hand.js';

const three = (k) => [k, k, k], names = (ks) => ks.map(nameOf).join('、'), SEAT = ['東家', '南家', '西家', '北家'];
export const meldTiles = (m) => (m.t === 'chi' ? [m.k, m.k + 1, m.k + 2] : m.t === 'pon' ? three(m.k) : [m.k, m.k, m.k, m.k]);
const open = (m) => m.t !== 'hid';

// w: hand (kinds in the hand with the winning tile), melds [{t: chi|pon|kan|add|hid, k: lowest kind}], flowers, win, self, rob, after, last,
// ready (declared|dealerReady|earlyReady), first (heaven|earth|human), seat and round (0-3), tai (numbers the players chose).
export function score(w) {
  const tai = { ...DEFAULTS, ...w.tai }, melds = w.melds || [], n = 5 - melds.length, counts = countsOf(w.hand), rest = counts.slice(); rest[w.win]--;
  const waiting = waits(rest, n), flowers = (w.flowers || []).slice().sort((a, b) => a - b), all = [...w.hand, ...melds.flatMap(meldTiles)]; let best = null;
  // The same tiles can be cut in several ways, and the last tile can sit in several places: the best one counts.
  for (const cut of splits(counts, n)) {
    const spots = []; if (cut.pair === w.win) spots.push(-1); cut.sets.forEach(([k, same], i) => { if (same ? k === w.win : w.win >= k && w.win <= k + 2) spots.push(i); });
    for (const at of new Set(spots)) { const r = count(w, tai, melds, cut, at, waiting, flowers, all); if (!best || r.total > best.total) best = r; }
  }
  return best;
}
function count(w, tai, melds, cut, at, waiting, flowers, all) {
  const items = [], add = (id, why, tiles = [], times = 1) => { if (tai[id] > 0 && times) items.push({ id, name: TAI[id].name, n: tai[id] * times, why, tiles }); return tai[id] > 0 && times > 0; };
  const sets = [...cut.sets.map(([k, same], i) => ({ k, same: !!same, hidden: !!same && (w.self || i !== at) })), ...melds.map((m) => ({ k: m.k, same: m.t !== 'chi', hidden: m.t === 'hid', kong: m.t !== 'chi' && m.t !== 'pon' }))];
  const same = sets.filter((s) => s.same), hidden = same.filter((s) => s.hidden), has = (k) => same.some((s) => s.k === k), closed = !melds.some(open), tilesOf = (l) => l.flatMap((s) => three(s.k));
  const suits = new Set(all.filter(isNumber).map(suitOf)), honors = all.some(isHonor), pure = (l) => names(l.map((s) => s.k));

  // the shape of the hand
  if (!same.length && isNumber(cut.pair) && !flowers.length && !w.self && waiting.length > 1 && twoSided(cut.sets[at], w.win)) add('pinghu', `五組都是順子，眼睛是${nameOf(cut.pair)}，沒有字也沒有花，聽兩頭胡到${nameOf(w.win)}。`, all);
  const honorsOnly = !suits.size && add('allHonors', '每一張都是字牌。', all);
  if (same.length === 5 && !honorsOnly) add('allTriplets', `五組都是一樣的牌：${pure(same)}。`, tilesOf(same));
  if (suits.size === 1) { const name = SUITS[[...suits][0]]; if (honors) add('mixedSuit', `只有${name}子和字牌。`, all); else add('fullSuit', `每一張都是${name}子。`, all); }
  const five = hidden.length === 5; if (hidden.length >= 3) add(['threeHidden', 'fourHidden', 'fiveHidden'][hidden.length - 3], `${pure(hidden)}，這${'三四五'[hidden.length - 3]}組都是自己湊的。`, tilesOf(hidden));

  // honors
  const dragons = [0, 1, 2].filter((i) => has(RED + i)), winds = [0, 1, 2, 3].filter((i) => has(E + i)), three4 = (l, from) => l.flatMap((i) => three(from + i));
  const big = dragons.length === 3 && add('bigDragons', '紅中、青發、白板都有三張。', three4(dragons, RED)), small = dragons.length === 2 && cut.pair >= RED && cut.pair < FLOWER && add('smallDragons', `${names(dragons.map((i) => RED + i))}各三張，${nameOf(cut.pair)}當眼睛。`, [...three4(dragons, RED), cut.pair, cut.pair]);
  if (!big && !small) for (const i of dragons) add(['redTriplet', 'greenTriplet', 'whiteTriplet'][i], `有三張${nameOf(RED + i)}。`, three(RED + i));
  const allWinds = winds.length === 4 && add('bigWinds', '東、南、西、北都有三張。', three4(winds, E)); if (winds.length === 3 && cut.pair >= E && cut.pair < RED) add('smallWinds', `${names(winds.map((i) => E + i))}各三張，${nameOf(cut.pair)}當眼睛。`, [...three4(winds, E), cut.pair, cut.pair]);
  if (!allWinds) { if (has(E + w.round)) add('roundWind', `現在是${WINDS[w.round]}風圈，你有三張${nameOf(E + w.round)}。`, three(E + w.round)); if (has(E + w.seat)) add('seatWind', `你是${SEAT[w.seat]}，有三張${nameOf(E + w.seat)}。`, three(E + w.seat)); }

  // how it was won
  const first = w.first && add(w.first, { heaven: '莊家拿完牌就胡了。', earth: '第一次摸牌就胡了。', human: '自己還沒摸牌，就胡了別人打的牌。' }[w.first], [w.win]), ready = !(first && w.first !== 'human') && w.ready && add(w.ready, { declared: '你先宣告了聽牌。', dealerReady: '莊家打第一張牌就聽牌了。', earlyReady: '打第一張牌就聽牌了。' }[w.ready]);
  const drawn = first && w.first !== 'human'; if (!drawn) {
    const plain = closed && !five && !(ready && w.ready !== 'declared') && !first, begged = n0(melds) && melds.every(open);
    if (w.self) { if (!(plain && add('closedSelf', '沒有吃、碰、明槓，最後一張也是自己摸的。', [w.win]))) { add('selfDraw', `自己摸到${nameOf(w.win)}。`, [w.win]); if (plain) add('closed', '沒有吃、碰、明槓。'); } }
    else if (plain) add('closed', '沒有吃、碰、明槓。');
    const alone = begged && (w.self ? add('halfBegged', `五組都在桌上，手上只剩一張，自己摸到${nameOf(w.win)}。`, [w.win, w.win]) : add('allBegged', `五組都在桌上，手上只剩一張，胡別人的${nameOf(w.win)}。`, [w.win, w.win]));
    if (waiting.length === 1 && !alone) add('singleWait', `只有${nameOf(w.win)}能讓你胡。`, [w.win]);
  }
  if (w.rob) add('robKong', `別人加槓的${nameOf(w.win)}，被你搶過來。`, [w.win]); if (w.after && !drawn) add('afterKong', '槓牌或補花以後補到的牌，正好胡。', [w.win]);
  if (w.last) add(w.self ? 'lastDraw' : 'lastDiscard', w.self ? '摸到最後一張牌胡的。' : '胡了這一局最後打出來的牌。', [w.win]);
  addFlowers(add, tai, flowers, w.seat);
  return { items, total: items.reduce((a, b) => a + b.n, 0), cut, at };
}
const n0 = (melds) => melds.length === 5;
// The last tile finished a run that could have been finished at either end.
const twoSided = (set, k) => !!set && !set[1] && ((k === set[0] && rank(k) <= 5) || (k === set[0] + 2 && rank(set[0]) >= 1));
function addFlowers(add, tai, flowers, seat) {
  const sets = tai.flowerSet > 0 ? [0, 4].filter((f) => [0, 1, 2, 3].every((i) => flowers.includes(FLOWER + f + i))) : [];
  for (const f of sets) add('flowerSet', `${f ? '梅蘭竹菊' : '春夏秋冬'}四張都在你這裡。`, [0, 1, 2, 3].map((i) => FLOWER + f + i));
  const own = flowers.filter((k) => flowerSeat(k) === seat && !sets.includes(k - FLOWER < 4 ? 0 : 4)); add('ownFlower', `你是${SEAT[seat]}，${names(own)}是你的花。`, own, own.length);
}
// Winning with flowers counts only the flowers.
export const flowerWin = (id, tai = {}) => { const n = { ...DEFAULTS, ...tai }[id], items = n > 0 ? [{ id, name: TAI[id].name, n, why: id === 'eightFlowers' ? '八張花全部到齊。' : '你有七張花，最後一張在別人那裡。', tiles: [] }] : []; return { items, total: n }; };
// What the dealer adds, for the winner or for the one who pays.
export const dealerTai = (streak, tai = {}) => { const t = { ...DEFAULTS, ...tai }; return t.dealer + t.streak * Math.min(10, streak); };
// Points: a base for winning at all, and one for each tai. payers are the seats that pay.
export function payments({ winner, payers, total, dealer, streak, tai }) {
  const more = dealerTai(streak, tai), out = [0, 0, 0, 0], detail = payers.map((p) => { const extra = winner === dealer || p === dealer ? more : 0, points = BASE + total + extra; out[p] -= points; out[winner] += points; return { seat: p, extra, points }; });
  return { change: out, detail };
}
