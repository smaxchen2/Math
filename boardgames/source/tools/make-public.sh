#!/bin/sh
# Copies the game into the boardgames/ folder of the learning site. Usage: tools/make-public.sh /path/to/Math [server address]
# It rewrites only boardgames/, and keeps that folder's README.md.
set -e
P="$(cd "$(dirname "$0")/.." && pwd)"; B="${1:?path to the site}/boardgames"; SERVER="$2"
[ -f "$B/README.md" ] || { echo "no $B" >&2; exit 1; }
cp -r "$P/site/." "$B/"
# Files that the game no longer has go from the copy too. Everything else in boardgames/ belongs to the copy itself.
for d in js css img data; do [ -d "$B/$d" ] && (cd "$B" && find "$d" -type f) | while read -r f; do [ -e "$P/site/$f" ] || rm -- "$B/$f"; done; done
rm -rf "$B/source/art3d"; mkdir -p "$B/source/art3d"; cp "$P"/art3d/q*.py "$P/art3d/README.md" "$B/source/art3d/"
mkdir -p "$B/source/go-engine" "$B/source/tools" "$B/source/tests" "$B/source/server"
(cd "$P/go-engine" && cp build.sh check.ts net.c net.ts search.ts worker.ts "$B/source/go-engine/")
cp "$P"/tools/* "$B/source/tools/"; cp "$P"/tests/*.mjs "$B/source/tests/"; cp -r "$P/server/." "$B/source/server/"
sed -i 's#\.\./site/#../../#g' "$B"/source/tests/*.mjs "$B"/source/tools/*.mjs "$B/source/go-engine/build.sh"
# The server folder must stand alone, because Cloudflare copies it into a repository of its own.
cp "$P/site/js/room-logic.js" "$P/site/js/room-sudoku.js" "$P/site/js/llm-prompt.js" "$B/source/server/src/"; cp "$P/LICENSE.txt" "$B/source/server/"
sed -i 's#\.\./\.\./site/js/#./#g' "$B"/source/server/src/*.js
sed -i 's#site/data/famous.json#data/famous.json#' "$B/source/tools/build-famous.mjs"
sed -i 's#(go-engine/ in the source)#(source/go-engine/)#; s#Loader modified 2026-12-25\.#Loader modified 2026-12-25 with source/tools/patch-ffish.mjs.#; s#^\( *\)art3d/#\1source/art3d/#' "$B/THIRD-PARTY.txt"
python3 -I - "$B/index.html" "$SERVER" <<'PY'
import glob, hashlib, json, os, re, sys
p, server = os.path.abspath(sys.argv[1]), sys.argv[2]
s = open(p).read()
head = '''<meta name="description" content="圍棋、象棋、西洋棋和數獨：四級電腦對手、兩個人同一台輪流下或用房號連線、自動留棋譜，還有 21 盤名局。數獨有四宮、六宮、九宮和對角線，提示會分三步教。三國武將和韓風女團兩套畫面可以切換。">
<link rel="up" href="../" title="回小學練功房">
<link rel="code-repository" href="https://github.com/smaxchen2/Math/tree/main/boardgames">
<link rel="icon" type="image/png" href="../icon-180.png">
<link rel="apple-touch-icon" href="../icon-180.png">'''
if server: head += '\n<meta name="game-server" content="%s">' % server
s, n = re.subn(r'<meta name="claude:search"[^>]*>', lambda _: head, s)
assert n == 1
# Phones keep files for ten minutes, so an update could mix a new page with old scripts. In the copy, each script, style sheet,
# picture and data file therefore has its own fingerprint in its address, and a page that is itself out of date finds that out
# from version.json and opens again. vendor/ stays as it is, because it is large: give a changed engine file a new name.
os.chdir(os.path.dirname(p))
mark = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:10]
js = sorted(f for f in glob.glob('js/**/*.js', recursive=True))
for f in js:
    t = open(f).read()
    t = re.sub(r"(')((?:\.\./)*)((?:img|data|workers)/[\w./-]+\.(?:webp|json|js))(')", lambda m: m[1] + m[2] + m[3] + '?v=' + mark(('js/' if m[3].startswith('workers/') else '') + m[3]) + m[4], t)
    open(f, 'w').write(t)
mods = {'./' + f: './%s?v=%s' % (f, mark(f)) for f in js if not f.startswith('js/workers/')}
s, n = re.subn(r'(<link rel="stylesheet" href=")(css/[\w-]+\.css)"', lambda m: '%s%s?v=%s"' % (m[1], m[2], mark(m[2])), s)
assert n == 2
v = hashlib.sha256((s + json.dumps(mods)).encode()).hexdigest()[:10]
check = """<script>
(() => {
  const mine = '%s', began = Date.now(), calm = () => Date.now() - began < 4000 || document.querySelector('#app .boot, #app .hero');
  const look = async () => {
    try {
      const { v } = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
      if (v && v !== mine && new URLSearchParams(location.search).get('v') !== v && calm()) location.replace(location.pathname + '?v=' + v + location.hash);
    } catch { /* offline: go on with this one */ }
  };
  look(); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
})();
</script>""" % v
s = s.replace('</head>', '<script type="importmap">%s</script>\n%s\n</head>' % (json.dumps({'imports': mods}, separators=(',', ':')), check), 1)
a = '<script type="module" src="js/app.js">'
assert s.count(a) == 1
s = s.replace(a, '<script type="module" src="%s">' % mods['./js/app.js'])
open('version.json', 'w').write(json.dumps({'v': v}) + '\n')
open(p, 'w').write(s)
PY
