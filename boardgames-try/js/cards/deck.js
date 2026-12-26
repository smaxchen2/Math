// Playing cards as numbers 0 to 51: face 1 (A) to 13 (K) and suit 0 ♣, 1 ♦, 2 ♥, 3 ♠. In a move every card is one letter. No screens in here.
import { shuffle } from '../table/game.js';
export const card = (face, suit) => (face - 1) * 4 + suit, face = (c) => (c >> 2) + 1, suit = (c) => c & 3;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const write = (l) => l.map((c) => ABC[c]).join('');
// Back to numbers, or null when a letter is wrong or comes twice.
export const read = (s) => { const l = [...s].map((x) => ABC.indexOf(x)); return l.includes(-1) || new Set(l).size !== l.length ? null : l; };
export const deck = (rnd) => shuffle(Array.from({ length: 52 }, (_, i) => i), rnd);
export const FACE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUIT = ['梅花', '方塊', '紅心', '黑桃'];
export const name = (c) => `${SUIT[suit(c)]} ${FACE[face(c)]}`;
// All ways to take k things out of a list.
export function* some(l, k, at = 0, got = []) { if (got.length === k) { yield got; return; } for (let i = at; i <= l.length - (k - got.length); i++) yield* some(l, k, i + 1, [...got, l[i]]); }
// A match goes over several hands. Each hand is a game of its own; what is carried over (which hand it is, the points so far, who begins) stands in the options.
export const HANDS = [1, 4, 8], start = (n) => ({ hand: 1, sum: Array(n).fill(0), lead: -1 });
export const carry = (o, G) => (o.hand >= o.of ? { ...o, ...start(o.sum.length) } : { ...o, hand: o.hand + 1, sum: G.end.sum, lead: G.end.lead ?? -1 });
