// Joins the computer opponent of each of our own games with what it needs into one plain script for a worker: js/<game>/worker.js becomes
// js/workers/<game>.js. Run it after a change in those files; tests/minds.test.mjs fails when the two differ. No package is needed.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const S = new URL('../../js/', import.meta.url), GAMES = ['gomoku', 'othello', 'dark', 'star', 'san', 'mahjong'].filter((g) => fs.existsSync(new URL(g + '/worker.js', S)));
export function bundle(game) {
  const done = new Map(), order = [], id = (u) => 'M_' + u.pathname.split('/site/js/')[1].replace(/\W/g, '_');
  const add = (u) => {
    if (done.has(u.href)) return; done.set(u.href, 1); let t = fs.readFileSync(u, 'utf8'); const names = [];
    t = t.replace(/^import \{([^}]*)\} from '([^']+)';?[ \t]*$/gm, (_, what, from) => { const v = new URL(from, u); add(v); return `const {${what.replace(/(\w+) as (\w+)/g, '$1: $2')}} = ${id(v)};`; });
    t = t.replace(/^export (async function|function|class|const|let) (\w+)/gm, (_, k, n) => { names.push(n); return `${k} ${n}`; }); if (/^\s*(import|export)\b/m.test(t)) throw new Error('this file uses an import or export this tool cannot join: ' + u.pathname);
    order.push(`const ${id(u)} = (() => {\n${t.trim()}\nreturn { ${names.join(', ')} };\n})();`);
  };
  add(new URL(game + '/worker.js', S)); return `// Made by tools/build-minds.mjs from js/${game}/. Change the files there, not this one.\n(() => {\n'use strict';\n${order.join('\n')}\n})();\n`;
}
export { GAMES };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const g of GAMES) { fs.writeFileSync(new URL(`workers/${g}.js`, S), bundle(g)); console.log(g); }
