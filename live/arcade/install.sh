#!/bin/bash
# 把 live/arcade 的特效裝回地下城:bash install.sh <ClassroomSystem-plus 的資料夾>
# 每一支跟 .base(上次裝的時候地下城那一版)三方合併,不會蓋掉地下城同時間的其他修改。
# .base 裡沒有的檔案是新檔:地下城還沒有就直接複製(新檔要記得在 index.html 加 <script>,見 README)。
# assets/ 底下的圖(特效庫的序列圖)照路徑複製到地下城的 assets/。
set -e
here="$(cd "$(dirname "$0")" && pwd)"; dst="$1/js/arcade"; bad=0
for f in "$here"/*.js; do
  n=$(basename "$f")
  if [ ! -f "$here/.base/$n" ]; then
    if [ -f "$dst/$n" ] && ! cmp -s "$f" "$dst/$n"; then echo "衝突 $n(新檔,但地下城已經有不一樣的同名檔)"; bad=1; else cp "$f" "$dst/$n"; echo "新增 $n"; fi
    continue
  fi
  if cmp -s "$f" "$here/.base/$n"; then continue; fi
  if git merge-file -q "$dst/$n" "$here/.base/$n" "$f"; then echo "合併 $n"; else echo "衝突 $n"; bad=1; fi
done
if [ -d "$here/assets" ]; then
  (cd "$here/assets" && find . -type f) | while read -r a; do mkdir -p "$1/assets/$(dirname "$a")"; cp "$here/assets/$a" "$1/assets/$a"; done
  echo "複製 assets/"
fi
exit $bad
