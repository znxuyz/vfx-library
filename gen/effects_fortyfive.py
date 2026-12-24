"""Batch 45 (2026-12-24): top-down effects drawn for three 塔羅 moves in the dungeon:
the emperor's leap slam cracking the ground (IV 皇帝), a holy seal that pins a target (V 教皇)
and a long blade of judgement laid along a line (VIII 正義). Lay them flat on the ground."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
GOLD = ("#ffffff", "#fff2c0", "#f2c85a", "#7a4a10")
HOLY = ("#ffffff", "#fffbe0", "#fff2a0", "#a08020")


# ===================================================================== emperor slam (one-shot)
@fx("emperor_slam", "皇帝砸地", "earth", frames=26, fps=30, loop=False, w=384, h=384, seed=4501, anchor=(0.5, 0.5),
    tags=("砸地", "跳躍", "裂地", "擊退", "金", "俯視"),
    desc="俯視的砸地落點:一落地中心金光一閃,地面往外裂出八道放射狀裂縫,裂縫裡透出金光,一圈金色塵浪往外推開,石屑往四周飛,最後裂縫慢慢暗下去。平貼地上播一次,適合跳起砸地、震地的招。")
def emperor_slam(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    e = ease_out(min(1.0, t / 0.45))
    fade = 1 - smooth(0.6, 1.0, t)
    if "cr" not in st:
        rng = np.random.default_rng(4501)
        paths = []
        for k in range(8):
            a = k * TAU / 8 + rng.uniform(-0.15, 0.15)
            pts = [(0.0, 0.0)]
            for j in range(1, 7):
                r = j / 6 * 0.85
                a2 = a + rng.uniform(-0.12, 0.12)
                pts.append((math.cos(a2) * r, math.sin(a2) * r))
            paths.append(pts)
        st["cr"] = paths
    grow = [(p[:max(2, int(round(len(p) * e)))], 1.0) for p in st["cr"]]
    crack = stroke_mask(c, grow, 0.018)
    img = over(img, layer(hexc("#2a1a08"), stroke_mask(c, grow, 0.04) * 0.7 * fade))
    img = add(img, hot(c, crack, GOLD, sig=3, a=0.9 * fade), 1.0)
    dust = smooth(0.08, 0.0, np.abs(R - 0.9 * e)) * (1 - smooth(0.3, 0.8, t))
    img = add(img, layer(hexc("#e8c880"), dust * 0.6 * (0.6 + 0.4 * c.noise(6, seed=2))), 1.0)
    shock = smooth(0.025, 0.0, np.abs(R - 0.95 * ease_out(min(1, t / 0.3)))) * (1 - smooth(0.1, 0.35, t))
    img = add(img, hot(c, shock, GOLD, sig=4, a=1.0), 1.0)
    flash = smooth(0.4, 0.0, R) * (1 - smooth(0.0, 0.2, t))
    img = add(img, layer(hexc("#fff4c0") * 1.3, flash * 0.9), 1.0)
    rng = np.random.default_rng(4511)
    for _ in range(16):
        a = rng.uniform(0, TAU); s = rng.uniform(0.4, 1.0)
        px, py = math.cos(a) * s * e, math.sin(a) * s * e
        img = over(img, layer(hexc("#8a6a3a"), smooth(0.025, 0.012, np.hypot(c.X - px, c.Y - py)) * (1 - smooth(0.4, 0.9, t))))
    return img


# ===================================================================== hierophant seal (loop, on a pinned target)
@fx("papal_seal", "教皇封印", "light", frames=30, fps=30, loop=True, w=256, h=256, seed=4502, anchor=(0.5, 0.5),
    tags=("封印", "暈眩", "聖", "標記", "循環", "俯視"),
    desc="俯視的金白色封印:兩圈刻著紋路的光環一正一反慢慢轉,中間一個十字鑰匙形的聖印發光,四根光釘從外圈往內釘住。平貼在被定住的怪腳下循環播,適合暈眩、定身、倒數引爆的聖光標記。")
def papal_seal(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    img = add(img, layer(hexc("#fff2a0"), smooth(0.85, 0.2, R) * 0.12), 1.0)
    r1 = smooth(0.02, 0.0, np.abs(R - 0.82)) * (0.6 + 0.4 * (0.5 + 0.5 * np.cos((A - ph / 3) * 20)) ** 4)
    r2 = smooth(0.018, 0.0, np.abs(R - 0.62)) * (0.6 + 0.4 * (0.5 + 0.5 * np.cos((A + ph / 3) * 14)) ** 4)
    img = add(img, hot(c, r1 + r2, HOLY, sig=4, a=0.9), 1.0)
    paths = [([(0.0, -0.4), (0.0, 0.42)], 1.0), ([(-0.26, 0.15), (0.26, 0.15)], 1.0),
             ([(-0.16, 0.32), (0.16, 0.32)], 1.0)]
    glyph = stroke_mask(c, paths, 0.035)
    img = add(img, hot(c, glyph, HOLY, sig=3, a=0.85 + 0.15 * math.sin(ph * 2)), 1.0)
    for k in range(4):
        a = k * TAU / 4 + TAU / 8
        tip = 0.5 + 0.05 * math.sin(ph * 2 + k)
        path = [(math.cos(a) * 0.92, math.sin(a) * 0.92), (math.cos(a) * tip, math.sin(a) * tip)]
        img = add(img, hot(c, stroke_mask(c, [(path, 1.0)], 0.022), GOLD, sig=3, a=0.9), 1.0)
    return img


# ===================================================================== justice blade line (one-shot strip, along +x)
@fx("justice_blade", "正義審判之刃", "light", frames=20, fps=30, loop=False, w=640, h=128, seed=4503, anchor=(0.03, 0.5),
    tags=("光束", "直線", "聖", "反傷", "俯視"),
    desc="俯視的一道長條審判之刃:從左邊起點一瞬間往右劈出一道金白色的光刃,刃身兩側噴出細光屑,接著光刃收窄,只剩一道細線和幾點光屑慢慢淡掉。平貼地上沿著直線播一次,適合直線一擊、穿透整排的招。")
def justice_blade(c, t, st):
    img = c.blank()
    X, Y = c.X, c.Y / c.ar
    reach = -0.94 + 1.9 * ease_out(min(1.0, t / 0.2))
    along = smooth(reach + 0.02, reach - 0.08, X) * smooth(-0.98, -0.9, X)
    width = 0.5 * (1 - smooth(0.15, 0.7, t)) + 0.08
    blade = smooth(width, 0.0, np.abs(Y)) * along
    img = add(img, hot(c, blade, HOLY, sig=4, a=1.0 * (1 - smooth(0.6, 1.0, t))), 1.0)
    core = smooth(0.12, 0.0, np.abs(Y)) * along * (1 - smooth(0.7, 1.0, t))
    img = add(img, layer(hexc("#ffffff") * 1.3, core), 1.0)
    tipg = smooth(0.25, 0.0, np.hypot((X - reach) * 2.5, Y)) * (1 - smooth(0.15, 0.35, t))
    img = add(img, layer(hexc("#fff6c8") * 1.4, tipg), 1.0)
    rng = np.random.default_rng(4503)
    for _ in range(26):
        x0 = rng.uniform(-0.9, 0.95); side = rng.choice([-1, 1]); sp = rng.uniform(0.2, 0.8)
        born = (x0 + 0.94) / 1.9 * 0.2
        u = (t - born) / 0.6
        if u <= 0 or u >= 1:
            continue
        px, py = x0 + 0.05 * u, side * sp * ease_out(u)
        img = add(img, layer(hexc("#fff2a0") * 1.2, smooth(0.04, 0.0, np.hypot((X - px) * 4, Y - py)) * (1 - u)), 1.0)
    return img
