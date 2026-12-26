// Works out js/thirteen/odds.js: how strong the front, middle and last rows are that good players lay out. Starts from plain layouts, then lets the
// computer play against its own table a few times. node tools/thirteen-odds.mjs [hands]
import fs from 'node:fs';
import { deck } from '../../js/cards/deck.js'; import { dice } from '../../js/table/game.js'; import { strength, special } from '../../js/thirteen/rules.js'; import { ODDS } from '../../js/thirteen/odds.js'; import { layout } from '../../js/thirteen/mind.js';
const N = +process.argv[2] || 1500, STEPS = 160, ROUNDS = 4;
for (let k = 0; k < ROUNDS; k++) { const got = [[], [], []], r = dice('odds' + k); for (let i = 0; i < N; i++) { const h = deck(r).slice(0, 13); if (special(h)) continue; layout(h, k ? 'sharp' : 'back').forEach((l, j) => got[j].push(strength(l))); } got.forEach((l, j) => { l.sort((a, b) => a - b); ODDS[j] = Array.from({ length: STEPS }, (_, i) => l[Math.floor(((i + 0.5) * l.length) / STEPS)]); }); }
fs.writeFileSync(new URL('../../js/thirteen/odds.js', import.meta.url), `// Made by tools/thirteen-odds.mjs: how strong the front, middle and last rows of good players are, in ${STEPS} even steps from weak to strong.\nexport const ODDS = ${JSON.stringify(ODDS)};\n`);
