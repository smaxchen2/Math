#!/bin/sh
# Makes a copy of the server stand alone: puts the shared files it imports beside it and points the imports there.
# Usage: tools/server-files.sh /path/to/server/src  (a folder that already holds the files of server/src)
set -e
P="$(cd "$(dirname "$0")/.." && pwd)"
python3 -I - "$P/site/js" "$1" <<'PY'
import glob, os, re, shutil, sys
js, out = (os.path.abspath(a) for a in sys.argv[1:3])
todo = [os.path.join(js, m) for f in glob.glob(out + '/*.js') for m in re.findall(r"from '\.\./\.\./site/js/([^']+)'", open(f).read())]
done = set()
while todo:
    f = os.path.normpath(todo.pop())
    if f in done: continue
    done.add(f)
    todo += [os.path.join(os.path.dirname(f), m) for m in re.findall(r"(?:from|import\()\s*'(\.[^']+)'", open(f).read())]
for f in sorted(done):
    to = os.path.join(out, os.path.relpath(f, js)); os.makedirs(os.path.dirname(to), exist_ok=True); shutil.copyfile(f, to)
for f in glob.glob(out + '/*.js'):
    t = open(f).read(); u = t.replace("'../../site/js/", "'./")
    if u != t: open(f, 'w').write(u)
print('server files: ' + ' '.join(sorted(os.path.relpath(f, js) for f in done)))
PY
