#!/bin/bash
# 多招同時放:stress.sh <out> [leg|old] [stress.mjs 參數]
H=$(cd "$(dirname "$0")" && pwd); L=$H/../../live/arcade
OUT=$1; MODE=$2; shift 2
if [ "$MODE" = "leg" ]; then
  echo "var ARC_LEGEND = true;" > /tmp/leg-on.js
  FILES=/tmp/leg-on.js,$L/04t-vfx-director.js,$L/04t0-dir-props.js
  for f in $L/04t[1-9]-dir-*.js $L/04u*.js; do [ -f "$f" ] && FILES=$FILES,$f; done
  ADD="--add $FILES"
fi
xvfb-run -a -s "-screen 0 1280x720x24" node $H/stress.mjs --root ${ROOT:-/home/claude/znxuyz/classroomsystem-plus} $ADD --out $OUT "$@"
