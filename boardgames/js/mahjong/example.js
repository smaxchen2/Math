// Turns a written example (see tai.js) into the hand that score.js counts and the screen draws.
import { parse } from './tiles.js';
const meld = (t) => { const hid = t[0] === 'h', ks = parse(hid ? t.slice(1) : t); return { t: hid ? 'hid' : ks[0] !== ks[1] ? 'chi' : ks.length === 4 ? 'kan' : 'pon', k: Math.min(...ks) }; };
export const fromExample = (ex) => ({ hand: [...parse(ex.in || ''), ...parse(ex.win || '')], melds: (ex.on || []).map(meld), flowers: parse(ex.f || ''), win: parse(ex.win || '')[0], self: !!ex.self, rob: !!ex.rob, after: !!ex.after, last: !!ex.last, ready: ex.ready || null, first: ex.first || null, seat: ex.seat ?? 2, round: ex.round ?? 0, tai: ex.tai || {} });
