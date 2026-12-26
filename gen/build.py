"""Bake every registered effect into sprite sheets + JSON + manifest.

usage: python3 gen/build.py [ids...] [--review] [--jobs N]
"""
import json
import math
import os
import sys
import time
from multiprocessing import Pool

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from core import Ctx, downsample, finish  # noqa: E402
import glam  # noqa: E402
from registry import REG  # noqa: E402
import effects_elements  # noqa: F401,E402
import effects_misc  # noqa: F401,E402
import effects_circles  # noqa: F401,E402
import effects_status  # noqa: F401,E402
import effects_reward  # noqa: F401,E402
import effects_oriental  # noqa: F401,E402
import effects_ui  # noqa: F401,E402
import effects_ambient  # noqa: F401,E402
import effects_more  # noqa: F401,E402
import effects_five  # noqa: F401,E402
import effects_six  # noqa: F401,E402
import effects_rig  # noqa: F401,E402
import effects_nine  # noqa: F401,E402
import effects_ten  # noqa: F401,E402
import effects_eleven  # noqa: F401,E402
import effects_twelve  # noqa: F401,E402
import effects_thirteen  # noqa: F401,E402
import effects_fourteen  # noqa: F401,E402
import effects_fifteen  # noqa: F401,E402
import effects_sixteen  # noqa: F401,E402
import effects_seventeen  # noqa: F401,E402
import effects_eighteen  # noqa: F401,E402
import effects_nineteen  # noqa: F401,E402
import effects_twenty  # noqa: F401,E402
import effects_twentyone  # noqa: F401,E402
import effects_twentyseven  # noqa: F401,E402
import effects_twentynine  # noqa: F401,E402
import effects_thirty  # noqa: F401,E402
import effects_thirtyone  # noqa: F401,E402
import effects_thirtythree  # noqa: F401,E402
import effects_thirtyfour  # noqa: F401,E402
import effects_thirtyfive  # noqa: F401,E402
import effects_thirtysix  # noqa: F401,E402
import effects_thirtyseven  # noqa: F401,E402
import effects_thirtyeight  # noqa: F401,E402
import effects_thirtynine  # noqa: F401,E402
import effects_forty  # noqa: F401,E402
import effects_fortyone  # noqa: F401,E402
import effects_fortytwo  # noqa: F401,E402
import effects_fortythree  # noqa: F401,E402
import effects_fortyfour  # noqa: F401,E402
import effects_fortyfive  # noqa: F401,E402
import effects_fortysix  # noqa: F401,E402
import effects_fortyseven  # noqa: F401,E402
import effects_fortyeight  # noqa: F401,E402
import effects_fortynine  # noqa: F401,E402
import effects_fifty  # noqa: F401,E402
import effects_fiftyone  # noqa: F401,E402
import effects_fiftytwo  # noqa: F401,E402
import effects_polish  # noqa: F401,E402  (polish rounds replace weak effects by id)
import effects_polish2  # noqa: F401,E402
import effects_fine  # noqa: F401,E402  (12/26 細緻化,疊在原本上面)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "library")
LIB_VERSION = "0.68.0"


def grid(n, fw, fh):
    cols = max(1, min(n, 2560 // fw))
    rows = math.ceil(n / cols)
    while rows * fh > 4096 and cols * fw < 4096:
        cols += 1
        rows = math.ceil(n / cols)
    return cols, rows


GLAM_ON = os.environ.get("VFX_GLAM", "1") != "0"


def glam_strength(e):
    g = e.get("glam")
    return glam.CAT_GLAM.get(e["cat"], 0.7) if g is None else g


def render(eid):
    e = REG[eid]
    t0 = time.time()
    ctx = Ctx(e["w"], e["h"], ss=e["ss"], seed=e["seed"])
    n = e["frames"]
    st = {}
    frames = []
    for i in range(n):
        t = i / n if e["loop"] else i / max(1, n - 1)
        img = e["fn"](ctx, t, st)
        if GLAM_ON:
            img = glam.glam(img, ctx, i, glam_strength(e))
        img = img * ctx.edge_fade[..., None]
        frames.append(finish(downsample(img, ctx.ss)))
    fw, fh = e["w"], e["h"]
    cols, rows = grid(n, fw, fh)
    sheet = Image.new("RGBA", (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(Image.fromarray(f, "RGBA"), ((i % cols) * fw, (i // cols) * fh))
    sd = os.path.join(OUT, "sheets")
    os.makedirs(os.path.join(sd, "half"), exist_ok=True)
    sheet.save(os.path.join(sd, f"{eid}.png"), optimize=True)
    sheet.save(os.path.join(sd, f"{eid}.webp"), quality=90, alpha_quality=95, method=6)
    half = sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS)
    half.save(os.path.join(sd, "half", f"{eid}.webp"), quality=88, alpha_quality=92, method=6)
    meta = {
        "id": eid,
        "name": e["name"],
        "category": e["cat"],
        "tags": list(e["tags"]),
        "description": e["desc"],
        "frameWidth": fw,
        "frameHeight": fh,
        "frames": n,
        "cols": cols,
        "rows": rows,
        "fps": e["fps"],
        "loop": e["loop"],
        "anchor": list(e["anchor"]),
        "blend": e["blend"],
        "image": f"sheets/{eid}.webp",
        "imagePng": f"sheets/{eid}.png",
        "imageHalf": f"sheets/half/{eid}.webp",
        "seed": e["seed"],
        "bytes": os.path.getsize(os.path.join(sd, f"{eid}.webp")),
    }
    with open(os.path.join(sd, f"{eid}.json"), "w", encoding="utf8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    if "--review" in sys.argv:
        review(eid, frames, fw, fh)
    return eid, time.time() - t0


def review(eid, frames, fw, fh):
    """Contact strip of 8 frames over dark, lavender and white grounds."""
    rd = os.path.join(ROOT, "_review")
    os.makedirs(rd, exist_ok=True)
    idx = np.linspace(0, len(frames) - 1, 8).round().astype(int)
    grounds = [(18, 16, 28), (205, 196, 228), (250, 250, 250)]
    strip = Image.new("RGB", (8 * fw, len(grounds) * fh))
    for r, g in enumerate(grounds):
        for c, i in enumerate(idx):
            bg = Image.new("RGBA", (fw, fh), g + (255,))
            bg.alpha_composite(Image.fromarray(frames[i], "RGBA"))
            strip.paste(bg.convert("RGB"), (c * fw, r * fh))
    if strip.width > 1600:
        s = 1600 / strip.width
        strip = strip.resize((1600, int(strip.height * s)), Image.LANCZOS)
    strip.save(os.path.join(rd, f"{eid}.png"))


def manifest():
    sd = os.path.join(OUT, "sheets")
    items = []
    for eid, e in REG.items():
        p = os.path.join(sd, f"{eid}.json")
        if os.path.exists(p):
            items.append(json.load(open(p, encoding="utf8")))
    cats = {}
    for it in items:
        cats.setdefault(it["category"], []).append(it["id"])
    from hero import hero
    import classes
    hero.export(os.path.join(OUT, "rigs", "hero.json"))
    classes.export(OUT)
    rigs = []
    import monsters
    for r in [hero] + list(classes.RIGS.values()) + list(monsters.RIGS.values()):
        rigs.append({"id": r.d["id"], "name": r.d["name"], "file": f"rigs/{r.d['id']}.json", "format": r.d["format"],
                     "frame": r.d["frame"],
                     "anims": {k: {"frames": a["frames"], "fps": a["fps"], "loop": a.get("loop", False),
                                   "events": a.get("events", [])} for k, a in r.anims.items()}})
    m = {"name": "vfx-library", "version": LIB_VERSION, "count": len(items),
         "categories": cats, "rigs": rigs, "classes": "classes.json", "effects": items}
    import arcade_entries   # 秘儀地城的招式混進一般分類(帶 uses),寫 uses.json
    arcade_entries.merge(m)
    import ext_entries   # 外部素材庫(00GameDevs,MIT)錄下來的立體特效
    ext_entries.merge(m)
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf8") as f:
        json.dump(m, f, ensure_ascii=False, indent=1)
    return m


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    jobs = 4
    if "--jobs" in sys.argv:
        jobs = int(sys.argv[sys.argv.index("--jobs") + 1])
        args = [a for a in args if a != str(jobs)]
    ids = args or list(REG)
    bad = [i for i in ids if i not in REG]
    if bad:
        sys.exit(f"unknown: {bad}")
    with Pool(jobs) as pool:
        for eid, dt in pool.imap_unordered(render, ids):
            print(f"{eid:28s} {dt:6.1f}s", flush=True)
    m = manifest()
    print("manifest:", m["count"], "effects")
