#!/bin/bash
# 每派、每個畫質檔各量一次;base = 遊戲現在的特效檔(live/arcade/.base)
out=${1:-/tmp/perf.jsonl}; : > $out
L=/home/claude/vfx-library/live/arcade
for s in rune tarot iching astro ganzhi alchemy; do
  for t in base high mid low; do
    if [ $t = base ]; then a="--live $L/.base --tier none"; else a="--live $L --tier $t"; fi
    xvfb-run -a -s "-screen 0 1280x720x24" node perf.mjs $a --school $s --secs 10 2>/dev/null | tail -1 | sed "s/^{/{\"run\":\"$t\",/" >> $out
  done
done
echo DONE >> $out.done
