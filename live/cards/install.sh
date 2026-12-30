#!/bin/bash
# 把 live/cards 的抽卡演出裝回守護獸學園:bash install.sh <ClassroomSystem-plus 的資料夾>
# 每一支跟 .base(上次裝回去時守護獸學園那一版)三方合併,不會蓋掉那邊同時間的其他修改。
set -e
here="$(cd "$(dirname "$0")" && pwd)"; dst="$1/js/arcade"; bad=0
for f in "$here"/*.js; do
  n=$(basename "$f")
  if [ ! -f "$here/.base/$n" ]; then
    if [ -f "$dst/$n" ] && ! cmp -s "$f" "$dst/$n"; then echo "衝突 $n(新檔,但那邊已經有不一樣的同名檔)"; bad=1; else cp "$f" "$dst/$n"; echo "新增 $n"; fi
    continue
  fi
  if cmp -s "$f" "$here/.base/$n"; then continue; fi
  if git merge-file -q "$dst/$n" "$here/.base/$n" "$f"; then echo "合併 $n"; else echo "衝突 $n"; bad=1; fi
done
[ $bad = 0 ] && cp "$here"/*.js "$here/.base/"
exit $bad
