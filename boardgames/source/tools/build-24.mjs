// Sorts every four numbers from 1 to 13 that can make 24 into four levels and writes site/js/make24/pool.js. Takes a few seconds.
// How many ways there are, how big the numbers are, and whether division or fractions are needed decide the level.
import fs from 'node:fs';
import { solve } from '../../js/make24/rules.js';
const P = { easy: [], normal: [], hard: [], max: [] }, D = '0123456789abcd';
for (let a = 1; a < 14; a++) for (let b = a; b < 14; b++) for (let c = b; c < 14; c++) for (let d = c; d < 14; d++) {
  const w = solve([a, b, c, d]); if (!w.length) continue; const plain = w.filter((x) => !x.odd), kind = plain.filter((x) => !x.ops.includes('/'));
  (d < 10 && kind.length > 3 ? P.easy : d < 11 && plain.length > 1 && kind.length ? P.normal : plain.length > 1 ? P.hard : P.max).push([a, b, c, d].map((n) => D[n]).join(''));
}
fs.writeFileSync(new URL('../../js/make24/pool.js', import.meta.url), `// Made by tools/build-24.mjs: the four numbers of each puzzle as four letters, a = 10 to d = 13.\nexport const POOL = {\n${Object.entries(P).map(([k, l]) => `  ${k}: '${l.join('')}',`).join('\n')}\n};\n`);
console.log(Object.entries(P).map(([k, l]) => k + ' ' + l.length).join(', '));
