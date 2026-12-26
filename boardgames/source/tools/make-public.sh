#!/bin/sh
# Copies the game into the boardgames/ folder of the learning site. Usage: tools/make-public.sh /path/to/Math [server address]
# It rewrites only boardgames/, and keeps that folder's README.md.
set -e
P="$(cd "$(dirname "$0")/.." && pwd)"; B="${1:?path to the site}/boardgames"; SERVER="$2"
[ -f "$B/README.md" ] || { echo "no $B" >&2; exit 1; }
cp -r "$P/site/." "$B/"
# Files that the game no longer has go from the copy too. Everything else in boardgames/ belongs to the copy itself.
for d in js css img data; do [ -d "$B/$d" ] && (cd "$B" && find "$d" -type f) | while read -r f; do [ -e "$P/site/$f" ] || rm -- "$B/$f"; done; done
# Games the user has not said yes to stay hidden: their names stand in HOLD-GAMES.txt.
HELD="$(cat "$P/HOLD-GAMES.txt" 2>/dev/null || true)"; { echo "// Games that are not open on this copy of the site."; echo "export const HELD = [$(for g in $HELD; do printf "'%s', " "$g"; done)];"; } > "$B/js/held.js"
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
head = '''<meta name="description" content="圍棋、象棋、西洋棋、五子棋、黑白棋和數獨：四級電腦對手、兩個人同一台輪流下或用房號連線、自動留棋譜，還有 21 盤名局。數獨有四宮、六宮、九宮和對角線，提示會分三步教。三國武將和韓風女團兩套畫面可以切換。">
<link rel="up" href="../" title="回小學練功房">
<link rel="code-repository" href="source.html">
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
# The page behind "看原始碼和授權" and its download. Players stay on the site: the source is offered in the same place as the game
# (GPL-3.0, section 6d). Do not link to the GitHub project from the game.
python3 -I - "$P" "$B" <<'PY'
import glob, os, sys, zipfile
root, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.chdir(root)
want = ['README.md', 'LICENSE.txt', 'art3d/README.md'] + glob.glob('art3d/q*.py') + ['go-engine/' + f for f in ('build.sh', 'check.ts', 'net.c', 'net.ts', 'search.ts', 'worker.ts')]
for d in ('site', 'server', 'tools', 'tests'): want += glob.glob(d + '/**/*', recursive=True)
want = sorted(f for f in set(want) if os.path.isfile(f) and 'node_modules' not in f and not f.startswith('site/img/') and (not f.startswith('site/vendor/') or f.endswith('.txt')))
note = """棋逢對手的原始碼，GPL-3.0，全文見 LICENSE.txt。

這份壓縮檔沒有放兩樣大的東西，都在遊戲網站的同名資料夾裡：
- site/vendor/ 的電腦對手引擎檔，來源和版本見 site/THIRD-PARTY.txt
- site/img/ 的圖片，由 art3d/ 裡的程式畫出來

從 README.md 開始看。
"""
with zipfile.ZipFile(out + '/source.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    def add(name, data):
        i = zipfile.ZipInfo('qi-feng-dui-shou/' + name, (2026, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16
        z.writestr(i, data)
    add('READ-ME-FIRST.txt', note.encode())
    for f in want:
        b = open(f, 'rb').read()
        if f == 'server/README.md': b = ''.join('（部署按鈕：把這個資料夾放進自己的 GitHub 專案，再照 Cloudflare 的 Deploy to Cloudflare 說明做一個。）\n' if 'deploy.workers.cloudflare.com' in l else l for l in b.decode().splitlines(True)).encode()
        add(f, b)
kb = round(os.path.getsize(out + '/source.zip') / 1024)
t = open('tools/source-page.html').read()
assert t.count('__SIZE__') == 1
open(out + '/source.html', 'w').write(t.replace('__SIZE__', '%d KB' % kb))
print('source.zip: %d files, %d KB' % (len(want) + 1, kb))
PY
