// Two whole pages, each in a process and with a memory of its own, play each other through the real room server on this machine.
// JSDOM_FROM and WRANGLER_FROM say where jsdom and wrangler are installed: node tests/two-pages.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fork, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const site = 'http://localhost:5555', self = fileURLToPath(import.meta.url), req = createRequire(process.env.WRANGLER_FROM || new URL('../server/package.json', import.meta.url));

if (process.argv[2] === 'page') {
  const url = process.argv[3], { WebSocket: WS } = createRequire(createRequire(req.resolve('wrangler/package.json')).resolve('miniflare'))('undici');
  const p = await import('./page.mjs'), real = (await import('undici').catch(() => null))?.fetch, own = globalThis.fetch;
  globalThis.WebSocket = class extends WS { constructor(u) { super(u, { headers: { origin: site } }); } };
  const net = createRequire(createRequire(req.resolve('wrangler/package.json')).resolve('miniflare'))('undici').fetch;
  globalThis.fetch = (u, o = {}) => (String(u).startsWith(url) ? (real || net)(u, { ...o, headers: { origin: site, ...o.headers } }) : own(u, o));
  p.debug.movers.dead = async () => new Set(); p.debug.net.server = url; await p.debug.connect();
  const sd = (go, x = '') => p.press(`[data-do="sd"][data-go="${go}"]${x}`), fill = (sel, v) => { p.$(sel).value = v; };
  const until = async (f, what) => { for (let i = 0; i < 300; i++) { if (f()) return; await p.tick(20); } throw new Error('waited for ' + what + ' on ' + p.text().slice(0, 200)); };
  const S = async () => (await p.debug.sudoku()).state.S;
  process.on('message', async ({ id, code }) => { try { const f = new (Object.getPrototypeOf(async () => {}).constructor)('p', 'sd', 'fill', 'until', 'S', `const { $, $$, act, tapAt, tick, text, home, setup, online, debug, press, w } = p; ${code}`); process.send({ id, ok: (await f(p, sd, fill, until, S)) ?? null }); } catch (e) { process.send({ id, bad: e.stack }); } });
  process.send({ ready: true });
} else {
  const port = 18000 + Math.floor(Math.random() * 1000), U = 'http://127.0.0.1:' + port, state = fs.mkdtempSync('/tmp/qfds-'), WR = path.join(path.dirname(req.resolve('wrangler/package.json')), 'bin/wrangler.js');
  const dev = spawn(process.execPath, [WR, 'dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(port + 1000), '--persist-to', state, '--show-interactive-dev-session=false', '--var', `ORIGINS:${site}`], { cwd: fileURLToPath(new URL('../server/', import.meta.url)), env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  let log = ''; dev.stdout.on('data', (d) => (log += d)); dev.stderr.on('data', (d) => (log += d));
  const kids = [], stop = (n) => { kids.forEach((k) => k.kill()); dev.kill('SIGTERM'); process.exitCode = n; setTimeout(() => process.exit(n), 300); };
  const page = async () => { const k = fork(self, ['page', U]), wait = new Map(); let n = 0; kids.push(k); await new Promise((ok, no) => { k.on('message', (m) => { if (m.ready) return ok(); const w = wait.get(m.id); wait.delete(m.id); m.bad ? w.no(new Error(m.bad)) : w.ok(m.ok); }); k.on('exit', () => no(new Error('page stopped'))); }); return (code) => new Promise((ok, no) => { wait.set(++n, { ok, no }); k.send({ id: n, code }); }); };
  const step = (t) => console.log('ok  ' + t);
  try {
    for (let i = 0; ; i++) { try { await fetch(U); break; } catch { if (i > 200) throw new Error('did not start\n' + log); await new Promise((r) => setTimeout(r, 200)); } }
    const [A, B] = await Promise.all([page(), page()]);

    // Go: opened on the page of go, joined from the page of sudoku.
    const go = await A(`home(); online('go'); fill('#nick', '爸爸'); act('set', '[data-name=size][data-v="9"]'); act('set', '[data-name=side][data-v="0"]'); act('host'); await until(() => $('.code'), 'the number'); return [$('.code').textContent, text()];`);
    assert.match(go[0], /^\d{6}$/); assert.match(go[1], /進「圍棋」，選「連線對打」，輸入房號/); step('圍棋頁開房間，拿到房號');
    await B(`home(); act('sudoku'); await until(() => $('.sd-menu'), 'sudoku'); sd('set', '[data-name="mode"][data-v="net"]'); fill('#nick', '小孩'); fill('#code', '${go[0]}'); sd('enter'); await until(() => $('.play') && debug.match, 'the board');`);
    await A(`await until(() => $('.play') && debug.match, 'the board'); assert_(text().includes('小孩'));`.replace('assert_(', '((x) => { if (!x) throw new Error("name"); })('));
    step('另一邊從數獨頁輸入圍棋的房號，直接進到那盤圍棋');
    const black = ['ee', 'cc', 'gg', 'eb', 'ec', 'ed', 'ef', 'eg', 'eh', 'ei', 'ea'], white = ['gc', 'fc', 'fd', 'fe', 'ff', 'fb', 'fa', 'fg', 'fh', 'fi', 'hh'];
    let n = 0; for (let i = 0; i < black.length; i++) for (const [P, m] of [[A, black[i]], [B, white[i]]]) { await P(`await until(() => debug.match.g.moves.length === ${n}, 'turn ${n}'); tapAt('${m}'); await until(() => debug.match.g.moves.length === ${n + 1}, 'my move ${m}');`); n++; }
    step(`輪流下了 ${n} 手，兩邊都收到`);
    const back = await A(`home(); const b = $('[data-do=reenter]').textContent; act('reenter'); await until(() => debug.match?.g.moves.length === ${n}, 'all moves'); return b;`); assert.match(back, new RegExp('回到圍棋房間 ' + go[0])); step('回首頁再按「回到圍棋房間」，棋都還在');
    await A(`act('pass'); await until(() => debug.match.g.moves.length === ${n + 1}, 'pass');`); await B(`await until(() => debug.match.g.moves.length === ${n + 1}, 'pass'); act('pass'); await until(() => $('[data-do=okcount]') && !$('[data-do=okcount]').disabled, 'counting'); act('okcount');`);
    await A(`await until(() => $('[data-do=okcount]') && !$('[data-do=okcount]').disabled, 'counting'); act('okcount');`);
    const ends = await Promise.all([A, B].map((P) => P(`await until(() => debug.match.result && $('#layer').textContent, 'the end'); const r = [debug.match.result, $('#layer').textContent]; act('shut'); home(); return [...r, !!$('[data-do=reenter]')];`)));
    assert.deepEqual(ends[0][0], ends[1][0]); assert.notEqual(/你贏了/.test(ends[0][1]), /你贏了/.test(ends[1][1])); assert.deepEqual([ends[0][2], ends[1][2]], [false, false]); step(`數完目，兩邊結果一樣：${ends[0][0].why}；下完的房間不再出現在首頁`);

    // Sudoku: opened on the page of sudoku, joined from the page of chess.
    const su = await B(`act('sudoku'); await until(() => $('.sd-menu'), 'sudoku'); sd('set', '[data-name="mode"][data-v="net"]'); sd('set', '[data-v="4"]'); sd('host'); await until(() => $('.code'), 'the number'); return [$('.code').textContent, text()];`);
    assert.match(su[1], /進「數獨」，選「連線對打」，輸入房號/); assert.match(su[1], /四宮，比快/);
    await A(`online('chess'); fill('#code', '${su[0]}'); act('enter'); await until(() => $('.sd.n4'), 'the grid');`); step('數獨頁開房間，另一邊從西洋棋頁輸入房號，直接進到那題數獨');
    const solve = (part) => `await until(() => !$('.sd-keys button').disabled, 'the start'); const g = await S(), e = g.v.flatMap((x, i) => (x ? [] : [i])), cells = e.slice(0, Math.ceil(e.length * ${part})); for (const s of cells) { const v = $('.sdk'), box = $('.sd-board > div'); v.getBoundingClientRect = () => ({ left: 0, top: 0, width: 416, height: 416 }); box.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: 8 + (s % 4) * 100 + 50, clientY: 8 + Math.floor(s / 4) * 100 + 50 })); sd('key', '[data-v="' + g.sol[s] + '"]'); await tick(10); } return [g.code, cells.length, e.length];`;
    const [sa, sb] = await Promise.all([A(solve(1)), B(solve(0.5))]); assert.equal(sa[0], sb[0]); assert.ok(sb[1] < sb[2]);
    const fin = await Promise.all([A, B].map((P) => P(`await until(() => /贏|先填完|快一步|再接再厲/.test($('#layer').textContent), 'the end'); const t = $('#layer').textContent; act('shut'); act('back'); await tick(50); act('back'); await until(() => $('.home'), 'home'); return [t, !!$('[data-do=reenter]')];`)));
    step(`同一題比快，先填完的贏：一邊「${fin[0][0].slice(0, 24)}」，另一邊「${fin[1][0].slice(0, 24)}」`); assert.deepEqual([fin[0][1], fin[1][1]], [false, false]);
    for (const P of [A, B]) assert.deepEqual(await P('return p.errors.map(String);'), []); step('兩邊背景都沒有出錯'); stop(0);
  } catch (e) { console.error(e); if (process.env.SHOW) console.error(log); stop(1); }
}
