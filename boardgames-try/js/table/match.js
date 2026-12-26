// Runs one game at a table on this device: asks the computer players, one or several at a time, and tells the screen what happened.
import { TableGame } from './game.js';
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
export class TableMatch {
  constructor({ id, kind, Game, opts, seed, moves = [], players, at, think, change = () => {}, pace = 700 }) { Object.assign(this, { id, kind, players, at: at || Date.now(), think, change, pace, no: 0, thinking: new Set(), error: null, plan: {} }); this.G = new Game(opts, seed); for (const [s, m] of moves) if (!this.G.play(s, m)) throw new Error('不合規則的一步：' + m); }
  start() { this.change('start'); this.step(); return this; }
  step() { const t = ++this.no; this.thinking = new Set(); this.error = null; if (this.G.end) return this.change('end'); for (const s of this.G.due()) if (this.players[s].type === 'bot') this.ponder(s, t); this.change('turn'); }
  async ponder(s, t) {
    this.thinking.add(s); try {
      // A plan with a waiting time, such as in a race, goes on running when somebody else does something in between.
      const v = this.G.view(s), key = v.round != null && v.skip ? `${v.round}/${v.skip.length}` : `m${v.moves}`; let p = this.plan[s]; if (p?.key !== key) { const began = Date.now(), r = await this.think(v, this.players[s].level, s); if (t !== this.no) return; if (!r) throw new Error('電腦沒有回答'); p = this.plan[s] = { key, m: r.m, at: began + (r.wait ?? this.pace) }; }
      const rest = p.at - Date.now(); if (rest > 0) await nap(rest); if (t !== this.no) return; if (!this.G.play(s, p.m)) throw new Error('走出了不合規則的一步'); this.change('move', s); this.step();
    } catch (e) { if (t !== this.no) return; console.error(e); this.no++; this.error = e; this.change('error'); }
  }
  play(s, m) { if (this.players[s]?.type !== 'human' || !this.G.play(s, m)) return false; this.change('move', s); this.step(); return true; }
  get canUndo() { return this.G.moves.some(([s]) => this.players[s].type === 'human'); }
  undo() { let k = this.G.moves.length; do k--; while (k >= 0 && this.players[this.G.moves[k][0]].type !== 'human'); if (k < 0) return false; this.G.rewind(k); this.plan = {}; this.change('undo'); this.step(); return true; }
  give(s) { if (this.G.end || !this.G.give) return; this.G.give(s); this.no++; this.change('end'); }
  close() { this.no++; this.thinking = new Set(); }
  record() { return { id: this.id, kind: this.kind, opts: this.G.opts, seed: this.G.seed, moves: this.G.moves.slice(), names: this.players.map((p) => p.name), who: this.players.map(({ type, level, hero }) => ({ type, level, hero })), at: this.at, result: this.G.end }; }
}
export { TableGame };
