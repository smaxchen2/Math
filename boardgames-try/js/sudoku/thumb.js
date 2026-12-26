// The small board on the first screen. Kept apart so that the first screen need not load the whole game.
import { grid } from './grid.js';
import { boardSvg, look } from './look.js';
const V = [5, 0, 8, 0, 3, 0, 0, 1, 6, 0, 4, 0, 2, 0, 9, 0, 7, 0, 3, 0, 1, 6, 0, 5, 9, 0, 2, 0, 8, 0, 0, 5, 0, 1, 0, 7, 7, 0, 5, 9, 0, 3, 0, 2, 0, 0, 3, 0, 0, 4, 0, 8, 0, 5, 8, 0, 3, 4, 0, 2, 0, 9, 1, 0, 5, 0, 0, 9, 0, 6, 0, 0, 1, 0, 9, 0, 6, 0, 2, 5, 0];
export const thumb = (theme) => boardSvg(grid(9), V, V.map((x, i) => x && i % 4 !== 1), look(theme), { still: 1, label: '數獨' }).replace('viewBox="-8 -8 916 916"', 'viewBox="0 0 600 600"');
