#!/bin/bash
# 用典藏層錄招:legbake.sh <out> [其他 bake.mjs 參數]  (原本的特效照畫,典藏層疊在上面)
H=$(cd "$(dirname "$0")" && pwd); L=$H/../../live/arcade
OUT=$1; shift
echo "var ARC_LEGEND = true; ${SOLO:+var ARC_LEG_SOLO = true;}" > /tmp/leg-on.js
FILES=/tmp/leg-on.js,$L/04t-vfx-director.js,$L/04t0-dir-props.js
for f in $L/04t[1-9]-dir-*.js $L/04u*.js; do [ -f "$f" ] && FILES=$FILES,$f; done
xvfb-run -a -s "-screen 0 1280x720x24" node $H/bake.mjs --root ${ROOT:-/home/claude/znxuyz/classroomsystem-plus} --add $FILES --out $OUT "$@"
