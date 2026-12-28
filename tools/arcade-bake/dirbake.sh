#!/bin/bash
# 用導演層錄招:dirbake.sh <out> [其他 bake.mjs 參數]
H=$(cd "$(dirname "$0")" && pwd); L=$H/../../live/arcade
OUT=$1; shift
FILES=$H/dir-on.js,$L/04t-vfx-director.js,$L/04t0-dir-props.js
[ -n "$REVIEW" ] && { echo "var ARC_DIR_HIDESYS = true;" > /tmp/dir-review.js; FILES=/tmp/dir-review.js,$FILES; }
for f in $L/04t[1-9]-dir-*.js; do [ -f "$f" ] && FILES=$FILES,$f; done
xvfb-run -a -s "-screen 0 1280x720x24" node $H/bake.mjs --root ${ROOT:-/home/claude/znxuyz/classroomsystem-plus} --add $FILES --out $OUT "$@"
