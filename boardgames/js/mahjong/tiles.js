// Tiles of a Taiwanese set: 144 of them. A kind is a number: 0-8 characters, 9-17 dots, 18-26 bamboo, 27-30 winds, 31-33 dragons, 34-41 flowers.
// A tile is a number from 0 to 143, so that four tiles of one kind can be told apart.
export const NUM = '一二三四五六七八九', SUITS = ['萬', '筒', '條'], HONORS = '東南西北中發白', WINDS = '東南西北', FLOWERS = '春夏秋冬梅蘭竹菊';
export const E = 27, RED = 31, FLOWER = 34;
export const kindOf = (t) => (t < 136 ? t >> 2 : t - 102), isFlower = (k) => k >= 34, isHonor = (k) => k >= 27 && k < 34, isNumber = (k) => k < 27, suitOf = (k) => (k < 27 ? Math.floor(k / 9) : 3), rank = (k) => k % 9;
export const nameOf = (k) => (k < 27 ? NUM[k % 9] + SUITS[Math.floor(k / 9)] : k < 34 ? ['東風', '南風', '西風', '北風', '紅中', '青發', '白板'][k - 27] : FLOWERS[k - 34]);
// Which seat (0 east, 1 south, 2 west, 3 north) a flower belongs to: spring and plum east, summer and orchid south, autumn and bamboo west, winter and chrysanthemum north.
export const flowerSeat = (k) => (k - 34) % 4;
export const countsOf = (kinds) => { const c = new Uint8Array(34); for (const k of kinds) if (k < 34) c[k]++; return c; };
// Short notation for examples and tests: 123m characters, p dots, s bamboo, z winds 1-4 and dragons 5 red 6 green 7 white, f flowers 1-8.
export function parse(text) {
  const out = []; for (const [, digits, c] of text.matchAll(/([1-9]+)([mpszf])/g)) for (const d of digits) out.push({ m: 0, p: 9, s: 18, z: 27, f: 34 }[c] + +d - 1); return out;
}
// The same random numbers for the same seed, so that a game can be replayed in a test.
export function dice(seed) { let a = seed >>> 0; return { next() { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, get seed() { return a; } }; }
