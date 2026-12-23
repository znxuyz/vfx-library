"""秘儀地城的招式(在雲端試招台錄的序列圖)混進素材庫的 manifest。

使用者 12/23:特效不用分「專案的」和「其他的」,全部混在一起、可以混搭,只要記得哪些是專案在用。
所以地下城的招式跟一般特效一樣放進各個分類(依屬性;大招放終極大招),每一筆帶 uses: ["秘儀地城"],
library/uses.json 另外列出每個專案用到哪些特效、程式在哪裡。

圖用 library/arcade/pair/ 的那張(左半 = 升級前,右半 = 現在遊戲裡),crop 只取右半;
tier/ 那張是同一招的高 / 中 / 低畫質並排(variants)。
clip: True = 遊戲畫面錄影(有地板、不透明),角色技能編輯器不拿它來疊。"""
import json, os

OUT = os.path.join(os.path.dirname(__file__), "..", "library")
SCHOOL = {"foe": "敵人", "rune": "盧恩", "tarot": "塔羅", "iching": "易經", "astro": "占星", "ganzhi": "干支", "alchemy": "煉金"}
KIND = {"card": "卡牌", "combo": "組合技", "ult": "大招", "foe": "敵人", "boss": "首領"}
ELEM = {"fire": ("fire", "火"), "ice": ("ice", "冰"), "thunder": ("lightning", "雷"), "holy": ("holy", "聖"),
        "dark": ("dark", "暗"), "wind": ("wind", "風"), "water": ("water", "水"), "poison": ("status", "毒"),
        "phys": ("impact", "物理"), "none": ("magic", "無屬性"), "gold": ("reward", "金"), "true": ("magic", "真傷")}
PROJECT = "秘儀地城"


def entries():
    p = os.path.join(OUT, "arcade", "index.json")
    if not os.path.exists(p):
        return []
    out = []
    J = json.load(open(p, encoding="utf8"))
    nxt = J.get("pairMode") == "live-next"   # 左半是遊戲現在、右半是這一輪的提案
    for i in J["items"]:
        m = i["meta"]
        cat, ez = ELEM.get(i.get("elem") or "none", ELEM["none"])
        if i["kind"] == "ult":
            cat = "ultimate"
        if i["kind"] in ("foe", "boss"):
            cat, ez = "enemy", "敵人"
        img = i["pair"].replace("library/", "", 1)
        w, h = m["cols"] * m["frameWidth"], m["rows"] * m["frameHeight"]
        e = {"id": f"dg_{i['school']}_{i['id']}", "name": i["name"], "category": cat,
             "tags": [ez, KIND[i["kind"]], "地下城"] if i["kind"] in ("foe", "boss") else [ez, SCHOOL[i["school"]], KIND[i["kind"]], "地下城"],
             "description": (f"秘儀地城的{i['name']}:出現預告、攻擊、子彈、被打和倒下(遊戲裡錄下來的)" if i["kind"] in ("foe", "boss") else
                             f"秘儀地城・{SCHOOL[i['school']]}{KIND[i['kind']]}:{i.get('text', '')}(遊戲裡真的招式錄下來的)"),
             "frameWidth": m["frameWidth"], "frameHeight": m["frameHeight"], "frames": m["frames"],
             "cols": m["cols"], "rows": m["rows"], "fps": m["fps"], "loop": False, "anchor": [0.5, 0.5], "blend": "normal",
             "image": img, "imagePng": img, "imageHalf": img, "crop": [0 if nxt else i["half"], 0, w, h],
             "uses": [PROJECT], "clip": True, "school": i["school"], "kind": i["kind"], "elem": i.get("elem")}
        v = [{"label": "這輪提案(還沒上線)", "image": img, "crop": [i["half"], 0, w, h]},
             {"label": "並排對照(左現在、右提案)", "image": img, "side": i["half"]}] if nxt else [{"label": "升級前", "image": img, "crop": [0, 0, w, h]},
             {"label": "並排對照(左升級前、右現在)", "image": img, "side": i["half"]}]
        if i.get("tiers"):
            t = i["tiers"].replace("library/", "", 1)
            v = v + [{"label": "中畫質", "image": t, "crop": [w, 0, w, h]}, {"label": "低畫質", "image": t, "crop": [2 * w, 0, w, h]}]
        e["variants"] = v
        out.append(e)
    return out


def uses(effects):
    """library/uses.json:每個專案用到哪些特效(改動那些特效前先看這一份)"""
    u = {PROJECT: {"repo": "znxuyz/ClassroomSystem-plus",
                   "how": "地下城的特效是程式即時畫的(live/arcade/*.js 用 install.sh 裝進 js/arcade/),這裡的序列圖是在遊戲裡錄下來的樣子",
                   "code": "live/arcade/", "effects": [e["id"] for e in effects if PROJECT in e.get("uses", [])]}}
    with open(os.path.join(OUT, "uses.json"), "w", encoding="utf8") as f:
        json.dump(u, f, ensure_ascii=False, indent=1)
    return u


def merge(m):
    """把地下城的招式放進 manifest dict(先拿掉舊的 dg_),重算分類和數量,寫 uses.json"""
    m["effects"] = [e for e in m["effects"] if not e["id"].startswith("dg_")] + entries()
    cats = {}
    for it in m["effects"]:
        cats.setdefault(it["category"], []).append(it["id"])
    m["categories"] = cats
    m["count"] = len(m["effects"])
    m["uses"] = "uses.json"
    uses(m["effects"])
    return m


if __name__ == "__main__":
    p = os.path.join(OUT, "manifest.json")
    m = merge(json.load(open(p, encoding="utf8")))
    with open(p, "w", encoding="utf8") as f:
        json.dump(m, f, ensure_ascii=False, indent=1)
    print("manifest:", m["count"], "effects")
