// Runs one game between two players of any kind. It has no screen: it calls `change` when something happened.
import { newGame } from './records.js';
export class Match {
  constructor({ id, kind, opts = {}, players, moves = [], at, title, movers, change = () => {}, pace = 350 }) {
    Object.assign(this, { id, kind, opts, players, at: at || Date.now(), title, movers, change, pace, thinking: false, error: null, ended: null, dead: null, turnNo: 0, notes: {} });
    this.g = newGame(kind, opts); for (const m of moves) if (!this.g.play(m)) throw new Error('不合規則的棋步：' + m);
  }
  get now() { return this.players[this.g.turn]; }
  get result() { return this.ended || this.g.result(); }
  get mine() { return !this.result && !this.g.counting && this.now.type === 'human'; }
  start() { this.change('start'); this.step(); return this; }
  async step() {
    const t = ++this.turnNo; this.thinking = false; this.error = null; if (this.result) return this.change('end');
    if (this.g.counting) { this.change('count'); this.dead ??= new Set(); if (this.movers.dead && !this.room) try { const d = await this.movers.dead(this.g); if (t === this.turnNo) { this.dead = d; this.change('count'); } } catch { /* the players can still mark dead stones by hand */ } if (t === this.turnNo && this.players.every((p) => p.type !== 'human')) this.count(); return; }
    if (this.limit && this.g.moves.length >= this.limit) { this.paused = true; return this.change('pause'); } this.paused = false;
    const p = this.now, mv = this.movers[p.type]; if (!mv) return this.change('turn'); this.thinking = true; this.change('turn');
    try {
      const began = Date.now(), r = await mv(this.g, p, this); if (t !== this.turnNo) return; const rest = this.pace - (Date.now() - began); if (rest > 0) await new Promise((k) => setTimeout(k, rest)); if (t !== this.turnNo) return;
      if (r?.resign) return this.resign(this.g.turn, r.why); if (!r || !this.g.play(r.move)) throw new Error('走出了不合規則的一步'); if (r.say) this.notes[this.g.moves.length] = r.say; this.thinking = false; this.change('move'); this.step();
    } catch (e) { if (t !== this.turnNo) return; this.thinking = false; this.error = e; this.change('error'); }
  }
  play(m) { if (!this.mine || !this.g.play(m)) return false; this.change('move'); this.local?.(m); this.step(); return true; }
  // Follow a move list that came from the other device: undo what differs, play what is new.
  sync(moves) { const g = this.g, n = g.moves.length; let i = 0; while (i < n && i < moves.length && g.moves[i] === moves[i]) i++; if (i === n && i === moves.length) return false; this.turnNo++; this.thinking = false; this.dead = null; while (g.moves.length > i) g.undo(); for (const m of moves.slice(i)) if (!g.play(m)) throw new Error('收到不合規則的一步：' + m); this.change(moves.length > n ? 'move' : 'undo'); this.step(); return true; }
  canUndo() { return !this.room && this.g.moves.length > (this.players[this.g.first ?? 0].type === 'human' ? 0 : 1); }
  undo() {
    if (!this.canUndo()) return false; this.turnNo++; this.thinking = false; this.ended = null; this.dead = null; this.g.undo();
    if (this.players.some((p) => p.type === 'human')) while (this.g.moves.length && (this.now.type !== 'human' || this.g.mustPass)) this.g.undo(); this.change('undo'); this.step(); return true;
  }
  resign(side = this.players.findIndex((p) => p.type === 'human'), why = '對方認輸') { if (this.result) return; this.turnNo++; this.thinking = false; this.ended = { winner: 1 - side, why }; this.change('end'); }
  toggle(sq) { const g = this.g, i = g.i(sq); if (!g.counting || !g.bd[i]) return; const s = g.group(g.bd, i).stones, on = !this.dead.has(i); s.forEach((k) => (on ? this.dead.add(k) : this.dead.delete(k))); this.turnNo++; this.change('count'); return this.dead; }
  count() { this.turnNo++; this.g.finish(this.dead || new Set()); this.change('end'); }
  goOn() { if (!this.g.counting) return; this.turnNo++; this.g.undo(); this.g.undo(); this.dead = null; this.change('undo'); this.step(); }
  more(n) { this.limit = this.g.moves.length + n; this.step(); }
  close() { this.turnNo++; this.thinking = false; }
  record() { return { id: this.id, kind: this.kind, opts: this.opts, moves: this.g.moves.slice(), names: this.players.map((p) => p.name), who: this.players.map(({ type, level, hero, model }) => ({ type, level, hero, model })), title: this.title || '', at: this.at, notes: this.notes, result: this.result }; }
}
