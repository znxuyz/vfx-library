"""Batch 39 (2026-12-23): a follower's bite, one hop of a chain lightning and a blinking powder
mine — for the walk-and-fight cast patterns (follow pet, chain bounce, mines dropped while walking)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add
from fxkit import Particles, draw_sparks, stroke_mask, lightning_tree
from shine import hot, shock, rays, glint

TAU = math.tau
MOON = ("#ffffff", "#f0ecff", "#a898ff", "#3a2a8a")
ARCB = ("#ffffff", "#e0f8ff", "#5ad0ff", "#1a58a8")
POWD = ("#ffffff", "#fff2c0", "#ffb83a", "#7a3a08")


# ===================================================================== follower bite
@fx("spirit_fox_bite", "靈狐撲咬", "impact", frames=18, fps=30, w=256, h=256, seed=3901, anchor=(0.5, 0.5),
    tags=("撲咬", "寵物", "召喚獸", "爪痕", "小型"),
    desc="兩道月光色的弧形咬痕從上下往中間一合,合起來的地方閃一顆星芒、噴幾點碎光。很短很小,適合跟隨寵物或召喚獸每一下的攻擊。")
def spirit_fox_bite(c, t, st):
    img = c.blank()
    close = ease_out(min(1.0, t / 0.35), 3)
    fade = 1 - smooth(0.4, 1.0, t)
    paths = []
    for s in (1, -1):
        y0 = s * (0.5 - 0.42 * close)
        pts = [(-0.45 + 0.9 * k / 8, y0 - s * 0.18 * math.sin(math.pi * k / 8)) for k in range(9)]
        paths.append((pts, 1.0))
        for k in range(1, 8, 2):
            x, y = pts[k]
            paths.append(([(x, y), (x + 0.03, y - s * 0.1 * close)], 0.6))
    img = add(img, hot(c, stroke_mask(c, paths, 0.03), MOON, sig=4, a=fade), 1.0)
    q = (t - 0.3) / 0.5
    if 0 < q < 1:
        img = add(img, glint(c, 0, 0, 0.55 * (1 - q), "#ffffff", a=1.0, rot=0.4), 1.0)
        img = add(img, shock(c, 0, 0, 0.1 + 0.4 * ease_out(q, 2), 0.02, MOON, a=(1 - q)), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(3902), 12, speed=(0.8, 1.6), size=(0.012, 0.022),
                            life=(0.3, 0.5), delay=(0.3, 0.33), drag=3.0)
    draw_sparks(img, c, st["p"], t, hexc("#c8bcff") * 1.3, "#ffffff", tail=0.05)
    return img


# ===================================================================== one chain-lightning hop
@fx("chain_lightning_hop", "連鎖閃電一跳", "lightning", frames=14, fps=30, w=512, h=192, seed=3903, anchor=(0.06, 0.5),
    tags=("連鎖", "閃電", "彈跳", "多目標", "雷"),
    desc="一道藍白色的閃電從左邊跳到右邊,兩端各有一團電光,右邊落點炸出小電環和火花。只是「一跳」,連鎖幾隻就照每一跳的方向和距離旋轉縮放、一段接一段播。")
def chain_lightning_hop(c, t, st):
    img = c.blank()
    a, b = (-0.88, 0.0), (0.84, 0.0)
    fade = 1 - smooth(0.35, 1.0, t)
    rng = np.random.default_rng(3903 + int(t * 14) // 2)
    pts = lightning_tree(rng, a, b, depth=5, rough=0.22, branches=2, blen=0.3)
    paths = pts
    img = add(img, hot(c, stroke_mask(c, paths, 0.014), ARCB, sig=5, a=fade), 1.0)
    for (x, y), r in ((a, 0.07), (b, 0.1)):
        img = add(img, hot(c, smooth(r * (1 - 0.5 * t) + 0.01, 0.0, np.hypot(c.X - x, c.Y - y)), ARCB, sig=6, a=fade), 1.0)
    q = t / 0.8
    if q < 1:
        img = add(img, shock(c, b[0], b[1], 0.04 + 0.22 * ease_out(q, 2), 0.012, ARCB, a=(1 - q)), 1.0)
        img = add(img, rays(c, b[0], b[1], 6, 0.03, 0.2, 8, 3904, q, "#cff4ff", a=(1 - q) * 0.8), 1.0)
    return img


# ===================================================================== powder mine (loop)
@fx("powder_mine", "爆裂粉地雷", "explosion", frames=24, fps=24, loop=True, w=192, h=192, seed=3905, anchor=(0.5, 0.6),
    tags=("地雷", "陷阱", "煉金", "閃爍", "循環"),
    desc="地上一顆小小的煉金粉包地雷,上面的引信火星一閃一閃、身邊一圈淡淡的警示光在呼吸。無縫循環,當「已經放好的地雷或陷阱」標記,踩到時接一個爆炸特效。")
def powder_mine(c, t, st):
    img = c.blank()
    ph = t * TAU
    gy = -0.15
    D = np.hypot(c.X, (c.Y - gy) / 0.45)
    img = add(img, hot(c, smooth(0.02, 0.0, np.abs(D - 0.62)), POWD, sig=4, a=0.35 + 0.25 * math.sin(ph)), 1.0)
    pouch = smooth(1.0, 0.85, np.hypot(c.X / 0.3, (c.Y - gy - 0.08) / 0.22))
    shade = np.clip(0.55 + (c.X * -0.8 + (c.Y - gy) * 1.2), 0.3, 1.1)
    img = add(img, layer(hexc("#6a4a26") * shade[..., None], pouch), 1.0)
    rope = stroke_mask(c, [([(0.0, gy + 0.28), (0.06, gy + 0.4), (0.03, gy + 0.5)], 1.0)], 0.02)
    img = add(img, layer(hexc("#c8a070"), rope), 1.0)
    blink = 0.5 + 0.5 * math.cos(ph * 3)
    img = add(img, hot(c, smooth(0.07, 0.0, np.hypot(c.X - 0.03, c.Y - gy - 0.52)), POWD, sig=5, a=0.6 + 0.4 * blink), 1.0)
    img = add(img, glint(c, 0.03, gy + 0.52, 0.18 * (0.5 + 0.5 * blink), "#fff2c0", a=0.9, rot=ph), 1.0)
    return img
