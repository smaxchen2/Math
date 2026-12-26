// Runs each joined worker script as a browser would, as a plain script with nothing but a worker's own names, and lets it answer once.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAMES, bundle } from '../tools/build-minds.mjs';
import { RULES } from '../../js/table/games.js';
const load = (g) => fs.readFileSync(new URL(`../../js/workers/${g}.js`, import.meta.url), 'utf8');
for (const g of GAMES) test(`${g}: the file is up to date and starts`, () => { assert.equal(load(g), bundle(g), 'run node tools/build-minds.mjs'); const c = vm.createContext({ performance, postMessage() {}, addEventListener() {} }); c.self = c; vm.runInContext(load(g), c); assert.equal(typeof c.onmessage, 'function'); });
for (const g of GAMES.filter((k) => RULES[k])) test(`${g}: the computer in the worker plays a legal move at every level`, () => {
  const said = [], c = vm.createContext({ performance, postMessage: (m) => said.push(m) }); vm.runInContext(load(g), c); const R = RULES[g], o = R.clean({}), G = new R.Game(o, 'seed'); let id = 0;
  for (let k = 0; k < 12; k++) { const s = G.due()[0], level = ['easy', 'normal', 'hard', 'max'][k % 4]; c.onmessage({ data: structuredClone({ id: ++id, v: G.view(s), level, ms: 60 }) }); const a = said.at(-1); assert.equal(a.id, id); assert.ok(!a.error, a.error); assert.ok(G.play(s, a.r.m), level); }
});
