// Position handling and a small tree search around the network. Board helpers and
// input features come from Web KaTrain (MIT); see THIRD-PARTY.md.
import { setBoardSize, playMove, computeLibertyMap, PASS_MOVE, BOARD_SIZE, BOARD_AREA } from '@wk/engine/katago/fastBoard';
import { fillInputsV7FastForPosition } from '@wk/engine/katago/positionInputsV7';
import type { GoNet, NetOut } from './net';

export type Req = { size: number; komi: number; moves: number[]; setup?: number[]; first?: 1 | 2; level: string; ms: number; seed?: number };
type Node = { move: number; prior: number; n: number; w: number; kids: Node[] | null };
const other = (c: number) => (c === 1 ? 2 : 1) as 1 | 2;
const keyOf = (s: Uint8Array) => String.fromCharCode(...s);

export class Position {
  stones: Uint8Array; ko = -1; seen = new Set<string>(); hist: { s: Uint8Array }[] = []; moves: { move: number; c: 1 | 2 }[] = []; turn: 1 | 2;
  constructor(public size: number, public komi: number, setup?: number[], first: 1 | 2 = 1) {
    setBoardSize(size); this.stones = new Uint8Array(BOARD_AREA); if (setup) this.stones.set(setup);
    this.turn = first; this.seen.add(keyOf(this.stones));
  }
  play(move: number): boolean {
    const before = this.stones.slice();
    const pos = { stones: this.stones, koPoint: this.ko };
    if (move !== PASS_MOVE) {
      try { playMove(pos, move, this.turn, []); } catch { this.stones.set(before); return false; }
      if (this.seen.has(keyOf(this.stones))) { this.stones.set(before); return false; }
      this.seen.add(keyOf(this.stones));
    } else pos.koPoint = -1;
    this.ko = pos.koPoint; this.hist.push({ s: before }); this.moves.push({ move, c: this.turn }); this.turn = other(this.turn);
    return true;
  }
  clone(): Position {
    const p = Object.create(Position.prototype) as Position;
    Object.assign(p, { size: this.size, komi: this.komi, stones: this.stones.slice(), ko: this.ko, seen: new Set(this.seen), hist: this.hist.slice(-3), moves: this.moves.slice(-6), turn: this.turn });
    return p;
  }
}
const rows = (s: Uint8Array) => Array.from({ length: BOARD_SIZE }, (_, y) => Array.from({ length: BOARD_SIZE }, (_, x) => { const v = s[y * BOARD_SIZE + x]; return v === 1 ? 'black' : v === 2 ? 'white' : null; })) as any;

export function evaluate(net: GoNet, p: Position): NetOut {
  const sp = new Float32Array(BOARD_AREA * 22), gl = new Float32Array(19), h = p.hist;
  fillInputsV7FastForPosition({
    board: rows(p.stones), previousBoard: h.length ? rows(h[h.length - 1].s) : undefined, previousPreviousBoard: h.length > 1 ? rows(h[h.length - 2].s) : undefined,
    currentPlayer: p.turn === 1 ? 'black' : 'white', komi: p.komi, rules: 'chinese', conservativePassAndIsRoot: false,
    moveHistory: p.moves.map((m) => ({ x: m.move === PASS_MOVE ? -1 : m.move % BOARD_SIZE, y: m.move === PASS_MOVE ? -1 : Math.floor(m.move / BOARD_SIZE), player: m.c === 1 ? 'black' : 'white' })) as any,
    outSpatial: sp, outGlobal: gl,
  });
  return net.run(sp, gl, BOARD_SIZE);
}
// A point whose filling only hurts the owner: every neighbour is the owner's and no neighbour group is in atari.
export function ownEye(p: Position, move: number, c: number): boolean {
  const N = BOARD_SIZE, x = move % N, y = (move / N) | 0, libs = computeLibertyMap(p.stones);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue;
    const q = b * N + a; if (p.stones[q] !== c || libs[q] === 1) return false;
  }
  return true;
}
export function legalPriors(p: Position, o: NetOut, temp = 1): { move: number; prior: number }[] {
  const out: { move: number; l: number }[] = [];
  for (let m = 0; m < BOARD_AREA; m++) {
    if (p.stones[m] || m === p.ko || ownEye(p, m, p.turn)) continue;
    const s = p.stones.slice(); let ok = true;
    try { playMove({ stones: s, koPoint: p.ko }, m, p.turn, []); } catch { ok = false; }
    if (ok && !p.seen.has(keyOf(s))) out.push({ move: m, l: o.policy[m] });
  }
  out.push({ move: PASS_MOVE, l: o.pass });
  const mx = Math.max(...out.map((e) => e.l)); let sum = 0;
  const r = out.map((e) => { const v = Math.exp((e.l - mx) / temp); sum += v; return { move: e.move, prior: v }; });
  r.forEach((e) => (e.prior /= sum)); return r.sort((a, b) => b.prior - a.prior);
}
// Value for the player to move, winning first and points second.
const util = (o: NetOut) => 0.85 * (o.win - o.loss) + 0.15 * Math.tanh(o.lead / 12);

export type Result = { move: number; winrate: number; lead: number; visits: number; top: { move: number; n: number; prior: number }[] };
export function choose(net: GoNet, q: Req, now: () => number, rnd: () => number): Result {
  const root = new Position(q.size, q.komi, q.setup, q.first ?? 1);
  for (const m of q.moves) if (!root.play(m)) throw new Error('bad history at ' + m);
  const o = evaluate(net, root), pri = legalPriors(root, o);
  const last = root.moves[root.moves.length - 1], opened = root.moves.length;
  const res = (move: number, visits = 1): Result => ({ move, winrate: o.win, lead: o.lead, visits, top: pri.slice(0, 5).map((e) => ({ move: e.move, n: 0, prior: e.prior })) });
  // The other side passed and nothing on the board changes the winner: end the game.
  if (last?.move === PASS_MOVE && (o.lead > 0 || pri[0].move === PASS_MOVE)) return res(PASS_MOVE);
  if (q.level === 'easy' || q.level === 'normal') {
    const T = q.level === 'easy' ? 2.2 : 0.9, keep = q.level === 'easy' ? 14 : 4;
    if (pri[0].move === PASS_MOVE && pri[0].prior > 0.5) return res(PASS_MOVE);
    let list = legalPriors(root, o, T).filter((e) => e.move !== PASS_MOVE).slice(0, keep);
    if (!list.length) return res(PASS_MOVE);
    if (q.level === 'normal') list = list.filter((e) => e.prior > list[0].prior * 0.15);
    let r = rnd() * list.reduce((a, e) => a + e.prior, 0);
    for (const e of list) if ((r -= e.prior) <= 0) return res(e.move);
    return res(list[0].move);
  }
  const tree: Node = { move: -1, prior: 1, n: 0, w: 0, kids: pri.map((e) => ({ ...e, n: 0, w: 0, kids: null })) };
  const end = now() + q.ms, rootU = util(o); let visits = 0;
  while ((now() < end && visits < 1600) || visits < 2) {
    const p = root.clone(), path = [tree]; let node = tree, u = 0, sign = 1;
    for (;;) {
      if (!node.kids) {
        const l = p.moves.length, over = l > 1 && p.moves[l - 1].move === PASS_MOVE && p.moves[l - 2].move === PASS_MOVE;
        const e = evaluate(net, p); u = util(e);
        if (!over) node.kids = legalPriors(p, e).slice(0, 40).map((k) => ({ ...k, n: 0, w: 0, kids: null }));
        else node.kids = null;
        break;
      }
      const parentQ = node === tree ? rootU : -node.w / Math.max(1, node.n), sq = Math.sqrt(node.n + 1);
      let best: Node | null = null, bs = -1e9;
      for (const k of node.kids) {
        const qv = k.n ? k.w / k.n : parentQ - 0.2, s = qv + 1.2 * k.prior * sq / (1 + k.n);
        if (s > bs) { bs = s; best = k; }
      }
      if (!p.play(best!.move)) { node.kids = node.kids.filter((k) => k !== best); if (!node.kids.length) { u = 0; break; } continue; }
      node = best!; path.push(node);
    }
    // u is for the player to move at the leaf; a node's w is for the player who moved into it.
    let v = -u; for (let i = path.length - 1; i >= 0; i--) { path[i].n++; path[i].w += v; v = -v; }
    visits++;
  }
  const kids = tree.kids!.slice().sort((a, b) => b.n - a.n || b.prior - a.prior), b = kids[0];
  void opened; void last;
  return { move: b.move, winrate: (b.w / Math.max(1, b.n) + 1) / 2, lead: o.lead, visits, top: kids.slice(0, 5).map((k) => ({ move: k.move, n: k.n, prior: k.prior })) };
}
export function ownership(net: GoNet, q: Req): { own: number[]; lead: number } {
  const p = new Position(q.size, q.komi, q.setup, q.first ?? 1);
  for (const m of q.moves) p.play(m);
  while (p.moves.length && p.moves[p.moves.length - 1].move === PASS_MOVE) { const s = p.hist.pop()!; p.stones = s.s; p.moves.pop(); p.turn = other(p.turn); }
  const o = evaluate(net, p), sgn = p.turn === 1 ? 1 : -1;
  return { own: Array.from(o.own, (v) => v * sgn), lead: o.lead * sgn }; // + is black
}
