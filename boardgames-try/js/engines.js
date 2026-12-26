// One way to ask any of the three engines for a move. Each engine runs in its own worker, started on first use.
const here = (p) => new URL(p, import.meta.url).href;
export const LEVELS = ['easy', 'normal', 'hard', 'max'];
// Weaker levels look at several good moves and pick one at random, more often a good one.
const UCI = {
  chess: { easy: { depth: 3, multi: 10, t: 130, cut: 320, ms: 400 }, normal: { depth: 6, multi: 5, t: 45, cut: 110, ms: 600 }, hard: { depth: 11, multi: 3, t: 10, cut: 30, ms: 900 }, max: { ms: 1500 } },
  xiangqi: { easy: { depth: 2, multi: 10, t: 130, cut: 320, ms: 400 }, normal: { depth: 5, multi: 5, t: 45, cut: 110, ms: 600 }, hard: { depth: 10, multi: 3, t: 10, cut: 30, ms: 900 }, max: { ms: 1500 } },
};
const down = (m) => m.replace(/([a-i])(\d+)/g, (_, f, r) => f + (r - 1)), up = (m) => m.replace(/([a-i])(\d)/g, (_, f, r) => f + (+r + 1));
export class UciEngine {
  constructor(kind, io) { this.kind = kind; this.io = io; this.on = null; this.chain = Promise.resolve(); this.dead = null; io.listen((l) => { if (l.startsWith('fatal')) { this.dead = new Error(l.slice(6)); this.fail?.(this.dead); } this.on?.(l); }); }
  wait(send, until, ms = 60000) {
    return new Promise((ok, no) => {
      if (this.dead) return no(this.dead); const lines = [], t = setTimeout(() => end(no, new Error('引擎沒有回應')), ms), end = (f, v) => { clearTimeout(t); this.on = this.fail = null; f(v); };
      this.fail = (e) => end(no, e); this.on = (l) => { lines.push(l); if (l.startsWith(until)) end(ok, lines); }; send.forEach((s) => this.io.send(s));
    });
  }
  ready() { return (this.boot ??= this.wait(['uci', 'setoption name Hash value 16', 'isready'], 'readyok')); }
  // Returns {move, cp, mate, lines:[{move, cp, mate, pv}]}; scores are for the side to move.
  search(q, lim) {
    const run = async () => {
      await this.ready(); const xq = this.kind === 'xiangqi', mv = xq ? q.moves.map(down) : q.moves;
      const pos = 'position ' + (q.fen ? 'fen ' + q.fen : 'startpos') + (mv.length ? ' moves ' + mv.join(' ') : '');
      const out = await this.wait([`setoption name MultiPV value ${lim.multi || 1}`, pos, 'go' + (lim.depth ? ' depth ' + lim.depth : '') + ' movetime ' + lim.ms], 'bestmove', lim.ms + 20000);
      const best = out[out.length - 1].split(/\s+/)[1], by = new Map();
      for (const l of out) { const m = l.match(/^info .*?\bdepth (\d+).*?(?:\bmultipv (\d+))?.*?\bscore (cp|mate) (-?\d+)(?! *(?:lower|upper)bound).*?\bpv (.+)$/); if (!m || /bound/.test(l)) continue; const k = +(l.match(/\bmultipv (\d+)/)?.[1] || 1), pv = m[5].trim().split(/\s+/).map((x) => (xq ? up(x) : x)); by.set(k, { depth: +m[1], cp: m[3] === 'cp' ? +m[4] : (m[4] > 0 ? 30000 - m[4] : -30000 - m[4]), mate: m[3] === 'mate' ? +m[4] : null, move: pv[0], pv }); }
      const lines = [...by.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]), b = xq ? up(best) : best, l0 = lines.find((l) => l.move === b) || lines[0];
      return { move: b, cp: l0?.cp ?? 0, mate: l0?.mate ?? null, lines };
    };
    const p = this.chain.then(run, run); this.chain = p.catch(() => {}); return p;
  }
  async move(q, level, rnd = Math.random) {
    const c = UCI[this.kind][level], r = await this.search(q, c); if (!c.t || r.lines.length < 2) return r;
    const top = Math.max(...r.lines.map((l) => l.cp)), pool = r.lines.filter((l) => top - l.cp <= c.cut), w = pool.map((l) => Math.exp((l.cp - top) / c.t)); let x = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) if ((x -= w[i]) <= 0) return { ...r, move: pool[i].move, cp: pool[i].cp, mate: pool[i].mate };
    return r;
  }
  stop() { this.io.send('stop'); }
}
export class GoEngine {
  constructor(worker) { this.w = worker; this.n = 0; this.open = new Map(); worker.onmessage = (e) => { const p = this.open.get(e.data.id); this.open.delete(e.data.id); e.data.error ? p?.no(new Error(e.data.error)) : p?.ok(e.data.r); }; worker.onerror = (e) => { for (const p of this.open.values()) p.no(new Error(e.message || '引擎載入失敗')); this.open.clear(); }; }
  ask(op, q) { return new Promise((ok, no) => { const id = ++this.n; this.open.set(id, { ok, no }); this.w.postMessage({ id, op, q }); }); }
  static q(g, extra = {}) {
    const n = g.n, o = { size: n, komi: g.komi, moves: g.moves.map((m) => (m === 'pass' ? n * n : g.i(m))), first: g.first + 1, ...extra };
    if (g.setup) { o.setup = Array(n * n).fill(0); for (const m of g.setup.b || []) o.setup[g.i(m)] = 1; for (const m of g.setup.w || []) o.setup[g.i(m)] = 2; } return o;
  }
  name(g, i) { return i >= g.n * g.n ? 'pass' : g.sq(i % g.n, Math.floor(i / g.n)); }
  async move(g, level) { const r = await this.ask('move', GoEngine.q(g, { level, ms: level === 'max' ? 2000 : 250 })); return { move: this.name(g, r.move), win: r.winrate, lead: r.lead }; }
  async dead(g) { const { own } = await this.ask('own', GoEngine.q(g)), d = new Set(), done = new Set(); g.bd.forEach((v, i) => { if (!v || done.has(i)) return; const gr = g.group(g.bd, i).stones; gr.forEach((s) => done.add(s)); const a = gr.reduce((t, s) => t + own[s], 0) / gr.length; if (v === 1 ? a < -0.4 : a > 0.4) gr.forEach((s) => d.add(s)); }); return d; }
}
// The opponents written for this game: a plain worker that answers one question at a time.
export class OwnMind {
  constructor(worker) { this.go = new GoEngine(worker); }
  ask(op, q) { return this.go.ask(op, q); }
  async move(g, level) { const r = await this.ask('move', { ...g.ask(), level, ms: level === 'max' ? 1400 : 700 }); return { move: g.name(r.move), score: r.score }; }
}
const OWN = { gomoku: () => new Worker(here('workers/gomoku.js?v=11564c0d56')), othello: () => new Worker(here('workers/othello.js?v=bf313138a1')) }, made = {};
function uci(kind) {
  const f = kind === 'chess' ? here('workers/stockfish.js?v=630b9ccdc5') + '#' + encodeURIComponent(here('../vendor/stockfish/stockfish-19-lite-single.wasm')) : here('workers/kuihuafish.js?v=bbe7728818');
  const w = new Worker(f); return new UciEngine(kind, { send: (s) => w.postMessage(s), listen: (f2) => { w.onmessage = (e) => typeof e.data === 'string' && f2(e.data); w.onerror = (e) => f2('fatal ' + (e.message || '引擎載入失敗')); } });
}
export function engineFor(kind) { return (made[kind] ??= OWN[kind] ? new OwnMind(OWN[kind]()) : kind === 'go' ? new GoEngine(new Worker(here('../vendor/go/go-worker.js'))) : uci(kind)); }
export function forget(kind) { delete made[kind]; }
export async function warm(kind) { const e = engineFor(kind); return kind === 'go' || OWN[kind] ? e.ask('load') : e.ready(); }
// Ask for a move in a running game, whatever the game is.
export async function think(g, level) { const e = engineFor(g.kind); return g.kind === 'go' || OWN[g.kind] ? e.move(g, level) : e.move({ fen: g.start, moves: g.moves.slice() }, level); }
export async function advise(g) { const e = engineFor(g.kind); if (g.kind === 'go' || OWN[g.kind]) return e.move(g, 'max'); return e.search({ fen: g.start, moves: g.moves.slice() }, { ms: 900 }); }
