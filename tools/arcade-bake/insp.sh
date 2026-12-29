#!/bin/bash
# 模型驗收出圖:insp.sh <out> [insp.mjs 參數]  (典藏層 + 驗收模式)
H=$(cd "$(dirname "$0")" && pwd); L=$H/../../live/arcade
OUT=$1; shift
echo "var ARC_LEGEND = true;" > /tmp/leg-on-i.js
FILES=/tmp/leg-on-i.js,$L/04t-vfx-director.js,$L/04t0-dir-props.js
for f in $L/04t[1-9]-dir-*.js $L/04u*.js; do [ -f "$f" ] && FILES=$FILES,$f; done
xvfb-run -a -s "-screen 0 1280x720x24" node $H/insp.mjs --root ${ROOT:-/home/claude/znxuyz/classroomsystem-plus} --add $FILES --out $OUT "$@"
