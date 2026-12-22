#!/bin/bash
# 把 live/arcade 的修改裝回地下城:對每支檔案做三方合併(地下城現在的版本 ← .base → 這裡的版本),
# 地下城那邊同時間的其他修改會保留。用法:install.sh <ClassroomSystem-plus 的資料夾>
set -e
here="$(cd "$(dirname "$0")" && pwd)"; dst="$1/js/arcade"; bad=0
for f in "$here"/*.js; do
  n=$(basename "$f")
  if cmp -s "$f" "$here/.base/$n"; then continue; fi
  if git merge-file -q "$dst/$n" "$here/.base/$n" "$f"; then echo "合併 $n"; else echo "衝突 $n"; bad=1; fi
done
exit $bad
