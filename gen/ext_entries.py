"""外部素材庫的特效(先在雲端用 three.js 錄成序列圖)混進素材庫的 manifest。

00GameDevs VFX Library(MIT,Copyright (c) 2026 00GameDevs (@00vchannel)),使用者 12/24 給的參考,
作者說全開源可商用。原始程式是 three.js r187 的立體特效,這裡用遊戲的 three r147 在無頭 WebGL 錄成
遊戲鏡頭角度(仰角約 58°)的序列圖,適合當面向鏡頭的看板圖用。授權全文在 library/ext/00gamedevs/LICENSE。"""
import json, os

OUT = os.path.join(os.path.dirname(__file__), "..", "library")


def entries():
    p = os.path.join(OUT, "ext", "00gamedevs", "index.json")
    if not os.path.exists(p):
        return []
    J = json.load(open(p, encoding="utf8"))
    out = []
    for i in J["items"]:
        out.append({"id": i["id"], "name": i["name"], "category": i["category"], "tags": i["tags"],
                    "description": f"{i['name']}({i['en']}):00GameDevs VFX Library 的立體特效,用遊戲鏡頭角度錄成序列圖,適合面向鏡頭的看板圖。"
                                   + (f"原本顏色偏淡,用的時候可以染成 {i['tint']}。" if i.get("tint") else "")
                                   + "授權 MIT,請保留版權聲明。",
                    "frameWidth": i["frameWidth"], "frameHeight": i["frameHeight"], "frames": i["frames"], "cols": i["cols"], "rows": i["rows"],
                    "fps": i["fps"], "loop": False, "anchor": [0.5, 0.5], "blend": "normal",
                    "image": f"ext/00gamedevs/{i['id']}.webp", "imagePng": f"ext/00gamedevs/{i['id']}.webp", "imageHalf": f"ext/00gamedevs/half/{i['id']}.webp",
                    "billboard": True, "tint": i.get("tint"),
                    "credit": J["credit"], "license": "MIT", "licenseFile": "ext/00gamedevs/LICENSE", "source": J["repo"], "sourceId": i["source"]})
    return out


def merge(m):
    m["effects"] = [e for e in m["effects"] if not e["id"].startswith("gd_")] + entries()
    cats = {}
    for it in m["effects"]:
        cats.setdefault(it["category"], []).append(it["id"])
    m["categories"] = cats
    m["count"] = len(m["effects"])
    m["credits"] = [{"name": "00GameDevs VFX Library", "license": "MIT", "copyright": "Copyright (c) 2026 00GameDevs (@00vchannel)",
                     "url": "https://github.com/00vchannel/00GameDevs-VFX-Library", "file": "ext/00gamedevs/LICENSE"}]
    return m
