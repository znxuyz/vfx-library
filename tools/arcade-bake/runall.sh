#!/bin/bash
# bake every school in its own process (keeps memory bounded): runall.sh <out> [--live dir] [extra args]
out=$1; shift
for s in rune tarot iching astro ganzhi alchemy; do
  xvfb-run -a -s "-screen 0 1280x720x24" node bake.mjs --schools $s --out "$out" "$@" > "$out-$s.log" 2>&1
  mv "$out/index.json" "$out/index-$s.json" 2>/dev/null
done
