// The pieces of 三國暗棋. The generals and soldiers of both colours are one side, so the colour of the wood alone would mislead:
// each side has a colour and an outline of its own. 帥方 green with six sides, 紅方 red and round, 黑方 black and square.
import { token, word, glyph } from '../san/man.js';
import { team, nameOf } from './rules.js';
export const SIDE = ['帥方', '紅方', '黑方'], INK = ['#1c7c46', '#c22a20', '#1d2733'], SHAPE = [2, 0, 1];
export const piece = (p) => { const t = team(p); return token(SHAPE[t], INK[t], 'url(#disc)', glyph(nameOf(p), INK[t])); };
// The small sign of a side; a question mark while nobody knows it.
export const sign = (t, ink = 'currentColor') => (t < 0 ? `<circle r="42" fill="none" stroke="${ink}" stroke-width="6" stroke-dasharray="16 10"/>${word('?', ink)}` : token(SHAPE[t], INK[t], '#fff8ea', word(SIDE[t][0], INK[t])));
// An empty place for a piece that has yet to be taken.
export const gap = (c) => `<circle r="38" fill="none" stroke="${c.text}" stroke-width="5" stroke-dasharray="13 11" opacity=".5"/>`;
