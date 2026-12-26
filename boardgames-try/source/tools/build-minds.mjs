// Joins the computer opponent of each of our own games with what it needs into one plain script for a worker: js/<game>/worker.js becomes
// js/workers/<game>.js. Run it after a change in those files; tests/minds.test.mjs fails when the two differ. No package is needed.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const S = new URL('../../js/', import.meta.url), GAMES = ['gomoku', 'othello', 'dark', 'star', 'san', 'dark3', 'big2', 'mahjong'].filter((g) => fs.existsSync(new URL(g + '/worker.js', S)));
export function bundle(game) {
  const want = new Map(), order = [], id = (u) => 'M_' + u.pathname.split('/site/js/')[1].replace(/\W/g, '_');
  // Each file hands on exactly the names that the others ask for, however its export lines are written.
  const add = (u) => {
    if (want.has(u.href)) return want.get(u.href); const names = new Set(); want.set(u.href, names); let t = fs.readFileSync(u, 'utf8');
    t = t.replace(/^import \{([^}]*)\} from '([^']+)';?[ \t]*$/gm, (_, what, from) => { const v = new URL(from, u), ask = add(v); for (const n of what.matchAll(/(\w+)(?: as \w+)?/g)) ask.add(n[1]); return `const {${what.replace(/(\w+) as (\w+)/g, '$1: $2')}} = ${id(v)};`; });
    t = t.replace(/^export (async function|function\*?|class|const|let) (\w+)/gm, '$1 $2'); if (/(^|[;}])\s*(import|export)\s+[\w{*]/m.test(t)) throw new Error('this file uses an import or export this tool cannot join: ' + u.pathname);
    order.push(() => `const ${id(u)} = (() => {\n${t.trim()}\nreturn { ${[...names].join(', ')} };\n})();`); return names;
  };
  add(new URL(game + '/worker.js', S)); return `// Made by tools/build-minds.mjs from js/${game}/. Change the files there, not this one.\n(() => {\n'use strict';\n${order.map((f) => f()).join('\n')}\n})();\n`;
}
export { GAMES };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const g of GAMES) { fs.writeFileSync(new URL(`workers/${g}.js`, S), bundle(g)); console.log(g); }
