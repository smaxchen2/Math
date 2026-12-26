#!/bin/sh
# Rebuilds the Go engine. Needs clang 18 with a wasm32 target, esbuild, and a clone of Sir-Teo/web-katrain (MIT) at $WK.
# The network file comes from tools/mkweights.ts: bundle it with the same --alias, then run it on KataGo's g170-b6c96 file.
set -e
cd "$(dirname "$0")"; : "${WK:?path to web-katrain}"; : "${OUT:=../../vendor/go}"; mkdir -p "$OUT"
F="--target=wasm32 -O3 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export=__heap_base"
(cd "$OUT"; clang $F -msimd128 -o net-simd.wasm "$OLDPWD/net.c"; clang $F -o net-plain.wasm "$OLDPWD/net.c")
esbuild worker.ts --bundle --format=iife --alias:@wk="$WK/src" --outfile="$OUT/go-worker.js" --log-level=warning
sed -i "s#// .*/web-katrain/src/#// web-katrain/src/#" "$OUT/go-worker.js"
