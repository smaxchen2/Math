// The rules of every game at a table, for the referee: the server, or the page itself where there is no server. No screens in here.
// clean() turns settings from outside into settings that are allowed. open: nothing is hidden, so a player's own device may think for a
// computer seat. free: several seats may act at the same time. bot(): the computer player of a game with hidden cards, quick enough for the server.
import { DarkGame } from '../dark/rules.js';
import { Make24, LEVELS } from '../make24/rules.js';
import { StarGame } from '../star/rules.js';
import { SanGame } from '../san/rules.js';
import { Dark3Game } from '../dark3/rules.js';
import { best as dark3 } from '../dark3/mind.js';
import { Big2Game } from '../big2/rules.js';
import { best as big2 } from '../big2/mind.js';
import { ThirteenGame } from '../thirteen/rules.js';
import { best as thirteen } from '../thirteen/mind.js';
import { HANDS, start, carry } from '../cards/deck.js';
import { MAHJONG } from '../mahjong/rules.js';
const one = (v, all, d) => (all.includes(v) ? v : d);
export const RULES = {
  dark: { Game: DarkGame, seats: () => 2, clean: () => ({}) },
  make24: { Game: Make24, seats: (o) => o.n, clean: (o) => ({ n: one(+o.n, [2, 3, 4], 2), level: one(o.level, Object.keys(LEVELS), 'normal'), goal: one(+o.goal, [3, 5, 10], 5) }), free: true },
  san: { Game: SanGame, seats: () => 3, clean: () => ({}), open: true },
  // Counted in positions, not in time: the server gives a move only a few thousandths of a second.
  dark3: { Game: Dark3Game, seats: () => 3, clean: (o) => ({ till: one(o.till, ['last', 'first'], 'last') }), bot: (v, level) => dark3(v, level, 1e6, Math.random, 2500).m },
  star: { Game: StarGame, seats: (o) => o.n, clean: (o) => ({ n: one(+o.n, [2, 3, 4, 6], 2), till: one(o.till, ['first', 'last'], 'first') }), open: true },
  big2: { Game: Big2Game, seats: () => 4, clean: (o) => ({ of: one(+o.of, HANDS, 4), back: +o.back ? 1 : 0, ...start(4) }), bot: (v, level) => big2(v, level === 'max' ? 'hard' : level).m, next: carry },
  thirteen: { Game: ThirteenGame, seats: () => 4, clean: (o) => ({ of: one(+o.of, HANDS, 4), ...start(4) }), free: true, bot: (v, level) => thirteen(v, level).m, next: carry },
  mahjong: MAHJONG,
};
