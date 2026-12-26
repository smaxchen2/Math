// The rules of every game at a table, for the referee: the server, or the page itself where there is no server. No screens in here.
// clean() turns settings from outside into settings that are allowed. open: nothing is hidden, so a player's own device may think for a
// computer seat. free: several seats may act at the same time. bot(): the computer player of a game with hidden cards, quick enough for the server.
import { DarkGame } from '../dark/rules.js';
import { Make24, LEVELS } from '../make24/rules.js';
import { StarGame } from '../star/rules.js';
import { MAHJONG } from '../mahjong/rules.js';
const one = (v, all, d) => (all.includes(v) ? v : d);
export const RULES = {
  dark: { Game: DarkGame, seats: () => 2, clean: () => ({}) },
  make24: { Game: Make24, seats: (o) => o.n, clean: (o) => ({ n: one(+o.n, [2, 3, 4], 2), level: one(o.level, Object.keys(LEVELS), 'normal'), goal: one(+o.goal, [3, 5, 10], 5) }), free: true },
  star: { Game: StarGame, seats: (o) => o.n, clean: (o) => ({ n: one(+o.n, [2, 3, 4, 6], 2), till: one(o.till, ['first', 'last'], 'first') }), open: true },
  mahjong: MAHJONG,
};
