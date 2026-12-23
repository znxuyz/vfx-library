#!/bin/bash
# 預覽頁用的一支合併檔(預覽頁的檔案數有上限):改了 player/ 底下任何一支都要再跑一次
cd "$(dirname "$0")/.."
{ echo "/* 自動產生(tools/bundle.sh):player/ 六支合在一起。不要直接改這一支,改原本那幾支再跑一次 bundle.sh */"
  for f in vfx-sprite vfx-look-ui vfx-rig mech-demo moba-demo stress-demo; do echo ";/* ── player/$f.js ── */"; cat player/$f.js; echo; done; } > player/bundle.js
echo "player/bundle.js $(wc -c < player/bundle.js) bytes"

# every rig in one file, so a host with a file-count limit can skip library/rigs/*.json
python3 - "$PWD" <<'PY'
import json, os, sys
root = sys.argv[1]
doc = json.load(open(os.path.join(root, "library/classes.json")))
pack = {c["rig"]: json.load(open(os.path.join(root, "library", c["rig"]))) for c in doc["classes"]}
json.dump(pack, open(os.path.join(root, "library/rigs.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print("library/rigs.json", len(pack), "rigs")
PY
