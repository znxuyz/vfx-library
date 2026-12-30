#!/bin/bash
# 把地下城複製到暫存資料夾,裝上特效庫 live/arcade 的版本(含還沒進地下城的新檔),給覆蓋率檢查與出圖用。
# prep.sh <ClassroomSystem-plus 的資料夾> <暫存資料夾>
set -e
SRC=$1; DST=$2; H=$(cd "$(dirname "$0")" && pwd); L=$H/../../live/arcade
rm -rf "$DST"; mkdir -p "$DST"
(cd "$SRC" && tar cf - --exclude=.git --exclude=node_modules .) | (cd "$DST" && tar xf -)
for f in "$L"/*.js; do n=$(basename "$f"); [ "$n" = 04uZ-inspect.js ] && continue; cp "$f" "$DST/js/arcade/$n"; done
# 新檔:地下城 index.html 還沒有的,加在 04uY 後面
python3 - "$DST" "$L" <<'P'
import sys,os,re
d,l=sys.argv[1],sys.argv[2]
p=os.path.join(d,'index.html'); s=open(p,encoding='utf8').read()
have=set(re.findall(r'js/arcade/([^"?]+)',s))
new=sorted(f for f in os.listdir(l) if f.endswith('.js') and f.startswith('04w') and f not in have)
if new:
  ms=list(re.finditer(r'(<script[^>]*js/arcade/04w[^"]*"[^>]*></script>)',s)) or list(re.finditer(r'(<script[^>]*js/arcade/04uY-vfx-v2-guard\.js[^>]*></script>)',s))
  m=ms[-1]
  tag=''.join('\n<script src="js/arcade/%s?v=fx3"></script>'%f for f in new)
  s=s[:m.end()]+tag+s[m.end():]
  open(p,'w',encoding='utf8').write(s)
print('new files:',new)
P
