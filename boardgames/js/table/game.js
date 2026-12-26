// What the games at a table have in common: seats, a list of [seat, move], dice that give the same result for the same seed,
// and `view(seat)`, which holds only what that seat may know. Screens, computer players and other people's phones get views, never the game.
export class TableGame {
  constructor(opts = {}, seed = '') { this.opts = opts; this.seed = String(seed); this.begin(); }
  begin() { this.moves = []; this.end = null; this.deal(dice(this.seed)); }
  // Each game: deal(rnd), due() the seats that may act now, why(seat, move) '' or a reason, act(seat, move), view(seat).
  play(seat, m) { if (this.end || !this.due().includes(seat) || this.why(seat, m)) return false; this.moves.push([seat, m]); this.act(seat, m); return true; }
  rewind(k) { const old = this.moves.slice(0, Math.max(0, k)); this.begin(); for (const [s, m] of old) this.play(s, m); }
  get turn() { return this.due()[0] ?? -1; }
  result() { return this.end; }
}
// A random source from any text, for shuffles that every device can repeat.
export function dice(text) {
  let h = 1779033703 ^ text.length; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  const word = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; let a = word(), b = word(), c = word(), d = word();
  const next = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; }; for (let i = 0; i < 12; i++) next(); return next;
}
export function shuffle(list, rnd) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
export const newSeed = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
