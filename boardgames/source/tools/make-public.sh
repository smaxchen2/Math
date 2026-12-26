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
cp "$P"/tools/* "$B/source/tools/"; cp "$P"/tests/*.mjs "$P"/tests/*.html "$B/source/tests/"; cp -r "$P/server/." "$B/source/server/"
sed -i 's#\.\./site/#../../#g' "$B"/source/tests/*.mjs "$B"/source/tests/*.html "$B"/source/tools/*.mjs "$B/source/go-engine/build.sh"
# The server folder must stand alone, because Cloudflare copies it into a repository of its own.
cp "$P/site/js/room-logic.js" "$P/site/js/room-sudoku.js" "$P/site/js/llm-prompt.js" "$B/source/server/src/"; cp "$P/LICENSE.txt" "$B/source/server/"
sed -i 's#\.\./\.\./site/js/#./#g' "$B"/source/server/src/*.js
sed -i 's#site/data/famous.json#data/famous.json#' "$B/source/tools/build-famous.mjs"
sed -i 's#(go-engine/ in the source)#(source/go-engine/)#; s#Loader modified 2026-12-25\.#Loader modified 2026-12-25 with source/tools/patch-ffish.mjs.#; s#^\( *\)art3d/#\1source/art3d/#' "$B/THIRD-PARTY.txt"
python3 -I - "$B/index.html" "$SERVER" <<'PY'
import re, sys
p, server = sys.argv[1], sys.argv[2]
s = open(p).read()
head = '''<meta name="description" content="圍棋、象棋、西洋棋和數獨：四級電腦對手、兩個人同一台輪流下或用房號連線、自動留棋譜，還有 21 盤名局。數獨有四宮、六宮、九宮和對角線，提示會分三步教。三國武將和韓風女團兩套畫面可以切換。">
<link rel="up" href="../" title="回小學練功房">
<link rel="code-repository" href="https://github.com/smaxchen2/Math/tree/main/boardgames">
<link rel="icon" type="image/png" href="../icon-180.png">
<link rel="apple-touch-icon" href="../icon-180.png">'''
if server: head += '\n<meta name="game-server" content="%s">' % server
s, n = re.subn(r'<meta name="claude:search"[^>]*>', lambda _: head, s)
assert n == 1
open(p, 'w').write(s)
PY
