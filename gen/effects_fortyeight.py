"""Batch 48 (2026-12-24): top-down effects drawn for three dungeon moves:
a patch of living soil that heals you as it grows (干支 己土 息壤), the crater left by a falling
sky pillar (干支 戊土 天柱) and a quicksilver splash left where you blinked away (占星 水星)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
SOIL = ("#ffffff", "#fff4c8", "#d8b060", "#5a3a10")
STONE = ("#ffffff", "#fff0d0", "#e0b070", "#5a3a18")
MERC = ("#ffffff", "#eef6ff", "#a8c8e8", "#3a4a6a")


# ===================================================================== living soil (loop)
@fx("living_soil", "息壤", "earth", frames=40, fps=30, loop=True, w=384, h=384, seed=4801, anchor=(0.5, 0.5),
    tags=("土", "治療", "減速", "地面", "跟隨", "循環", "俯視"),
    desc="俯視的一片會自己長的神土:深褐色的土面一圈圈慢慢往外隆起,土上冒出一叢叢嫩芽,金色的光點從土裡一顆顆往上飄,邊緣一圈淡金色的光。平貼地上跟著角色循環播,適合持續回血、減速的地面區域。")
def living_soil(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    edge = 0.84 + 0.03 * np.sin(A * 6 + ph)
    soil = smooth(edge, edge - 0.1, R) * (0.7 + 0.3 * c.noise(6, seed=2))
    img = over(img, layer(hexc("#5a3a1a"), soil * 0.7))
    swell = (0.5 + 0.5 * np.cos(R * 16 - ph)) ** 4 * smooth(edge, 0.1, R)
    img = add(img, layer(hexc("#b08040"), swell * 0.3), 1.0)
    img = add(img, layer(hexc("#d8b060"), smooth(0.018, 0.0, np.abs(R - edge)) * 0.5), 1.0)
    if "sp" not in st:
        rng = np.random.default_rng(4801)
        sp = []
        while len(sp) < 16:
            x, y = rng.uniform(-0.7, 0.7, 2)
            if math.hypot(x, y) < 0.7:
                sp.append((x, y, rng.uniform(0, TAU)))
        st["sp"] = sp
    paths = []
    for x, y, a in st["sp"]:
        for k in (-1, 0, 1):
            b = a + k * 0.7 + 0.15 * math.sin(ph + x * 5)
            paths.append(([(x, y), (x + math.cos(b) * 0.06, y + math.sin(b) * 0.06)], 1.0))
    img = over(img, layer(hexc("#7ad04a"), stroke_mask(c, paths, 0.012)))
    rng = np.random.default_rng(4811)
    for _ in range(12):
        x, y = rng.uniform(-0.6, 0.6, 2); off = rng.uniform(0, 1)
        u = (t + off) % 1.0
        d = np.hypot(c.X - x, c.Y - (y + 0.15 * u))
        img = add(img, layer(hexc("#fff0a0") * 1.2, smooth(0.025, 0.0, d) * math.sin(math.pi * u)), 1.0)
    return img


# ===================================================================== sky pillar crater (one-shot)
@fx("pillar_crater", "天柱砸落", "earth", frames=26, fps=30, loop=False, w=384, h=384, seed=4802, anchor=(0.5, 0.5),
    tags=("砸落", "土", "暈眩", "隕坑", "範圍", "俯視"),
    desc="俯視的天柱砸落:一根巨柱的圓形底面重重壓下,中心一閃,地上壓出一個圓坑,坑邊一圈石塊往外崩開,一圈土色衝擊波推出去,塵土慢慢落下。平貼地上播一次,適合從天而降的重擊。")
def pillar_crater(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    pre = 1 - smooth(0.12, 0.2, t)
    shadow = smooth(0.5, 0.35, R) * smooth(0.0, 0.15, t) * pre
    img = over(img, layer(hexc("#1a1008"), shadow * 0.6))
    disk = smooth(0.42 + 0.3 * (1 - min(1, t / 0.15)), 0.38, R) * pre
    img = add(img, hot(c, smooth(0.02, 0.0, np.abs(R - (0.4 + 0.3 * (1 - min(1, t / 0.15))))) * pre, STONE, sig=3, a=0.8), 1.0)
    u = np.clip((t - 0.15) / 0.85, 0, 1)
    if u > 0:
        e = ease_out(u)
        fade = 1 - smooth(0.55, 1.0, u)
        crater = smooth(0.45, 0.3, R)
        img = over(img, layer(hexc("#3a2614"), crater * 0.75 * fade))
        img = add(img, layer(hexc("#e8c890"), smooth(0.03, 0.0, np.abs(R - 0.44)) * 0.7 * fade), 1.0)
        img = add(img, layer(hexc("#fff0c0") * 1.3, smooth(0.45, 0.0, R) * (1 - smooth(0.0, 0.2, u))), 1.0)
        img = add(img, hot(c, smooth(0.035, 0.0, np.abs(R - (0.45 + 0.5 * e))) * (1 - u), STONE, sig=4, a=1.0), 1.0)
        rng = np.random.default_rng(4802)
        for _ in range(14):
            a = rng.uniform(0, TAU); s = 0.45 + rng.uniform(0.05, 0.45) * e; sz = rng.uniform(0.03, 0.06)
            px, py = math.cos(a) * s, math.sin(a) * s
            img = over(img, layer(hexc("#8a6a44"), smooth(sz, sz - 0.012, np.hypot(c.X - px, c.Y - py)) * fade))
        dust = smooth(0.95, 0.4, R) * (0.5 + 0.5 * c.noise(5, seed=4)) * (1 - smooth(0.2, 1.0, u)) * smooth(0.0, 0.15, u)
        img = over(img, layer(hexc("#c8a878"), dust * 0.35))
    return img


# ===================================================================== quicksilver splash (one-shot)
@fx("quicksilver_splash", "水銀飛濺", "ice", frames=24, fps=30, loop=False, w=384, h=384, seed=4803, anchor=(0.5, 0.5),
    tags=("水銀", "閃現", "減速", "冰", "俯視"),
    desc="俯視的水銀飛濺:原地炸開一圈銀亮的液態金屬,一顆顆水銀珠往外滾開並拉出細細的亮線,地上留下一圈帶霜的銀色水痕,慢慢淡掉。平貼地上播一次,適合閃現後原地留下的減速範圍。")
def quicksilver_splash(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    e = ease_out(min(1.0, t / 0.5))
    fade = 1 - smooth(0.5, 1.0, t)
    img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.35, 0.0, R) * (1 - smooth(0.0, 0.2, t))), 1.0)
    ring = smooth(0.04, 0.0, np.abs(R - 0.9 * e)) * (1 - smooth(0.2, 0.7, t))
    img = add(img, hot(c, ring, MERC, sig=4, a=1.0), 1.0)
    stain = smooth(0.85 * e + 0.05, 0.6 * e, R) * (0.6 + 0.4 * c.noise(6, seed=7)) * fade
    img = add(img, layer(hexc("#c8dcf4"), stain * 0.35), 1.0)
    rng = np.random.default_rng(4803)
    for _ in range(16):
        a = rng.uniform(0, TAU); s = rng.uniform(0.4, 0.95); sz = rng.uniform(0.025, 0.05)
        r = s * e
        px, py = math.cos(a) * r, math.sin(a) * r
        d = np.hypot(c.X - px, c.Y - py)
        img = over(img, layer(hexc("#d8e4f0"), smooth(sz, sz - 0.01, d) * fade))
        img = add(img, layer(hexc("#ffffff"), smooth(0.012, 0.0, np.hypot(c.X - px + sz * 0.3, c.Y - py - sz * 0.3)) * fade), 1.0)
        streak = stroke_mask(c, [([(px * 0.55, py * 0.55), (px, py)], 1.0)], 0.006)
        img = add(img, layer(hexc("#e8f2ff"), streak * 0.6 * (1 - smooth(0.2, 0.6, t))), 1.0)
    return img
