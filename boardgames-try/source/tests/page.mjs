// The real page in jsdom, with helpers to press buttons and tap the board. Set JSDOM_FROM if jsdom is installed elsewhere.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const { JSDOM } = createRequire(process.env.JSDOM_FROM || import.meta.url)('jsdom');
const S = new URL('../../', import.meta.url);
const html = fs.readFileSync(new URL('index.html', S), 'utf8').replace(/<script[^]*?<\/script>/g, '').replace(/<link[^>]*>/g, '');
const dom = new JSDOM(html, { url: 'https://example.test/', pretendToBeVisual: true });
const w = dom.window;
w.matchMedia = () => ({ matches: false });
w.scrollTo = () => {};
export const errors = [];
process.on('unhandledRejection', (e) => errors.push(e));
for (const k of ['window', 'document', 'localStorage', 'matchMedia']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(u), 'utf8')) });
globalThis.Worker = class { postMessage() {} };

const { loadFish } = await import('../../js/rules-fish.js');
await loadFish({ wasmBinary: fs.readFileSync(new URL('vendor/ffish/ffish.wasm', S)) });
export const { debug } = await import('../../js/app.js');
export const { read } = await import('../../js/records.js');
export const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
await tick(20);
export { w };

export const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], text = () => document.body.textContent;
export const press = (sel) => { const b = typeof sel === 'string' ? $(sel) : sel; assert.ok(b, 'no button ' + sel); assert.ok(!b.disabled, 'disabled ' + sel); b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
export const act = (a, x = '') => press(`[data-do="${a}"]${x}`);
export function tapAt(sq) {
  const svg = $('.stage svg'), [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number), kind = debug.match.kind;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W / 4, height: H / 4 });
  const stones = kind === 'go' || kind === 'gomoku', x = sq.charCodeAt(0) - 97, y = stones ? sq.charCodeAt(1) - 97 : kind === 'othello' ? +sq[1] - 1 : (kind === 'chess' ? 8 : 10) - +sq.slice(1), M = stones ? 78 : 90;
  svg.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: (M + x * 100) / 4, clientY: (M + y * 100) / 4 }));
}
export function start(kind, sets = {}) {
  act('setup', `[data-kind=${kind}]`);
  for (const [k, v] of Object.entries(sets)) act('set', `[data-name=${k}][data-v="${v}"]`);
  act('begin');
}
export const setup = (kind) => act('setup', `[data-kind=${kind}]`), online = (kind) => { setup(kind); act('set', '[data-name=mode][data-v=net]'); };
export const home = () => { while (!$('.home')) act('back'); };

