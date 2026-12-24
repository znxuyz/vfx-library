"""Batch 41 (2026-12-24): top-down looping ground effects drawn for three 干支 moves in the dungeon:
a patch of coiling dragon vines (乙木 纏龍藤), an abyss whirlpool (壬水 北冥) and a circle of
falling sweet rain (癸水 甘霖). Lay them flat on the ground; each loops seamlessly."""
import math
import numpy as np
from registry import fx
from core import smooth, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot, glint

TAU = math.tau
VINE = ("#ffffff", "#eaffd0", "#7ac850", "#1e4a14")
ABYSS = ("#ffffff", "#d8f4ff", "#3aa8f0", "#0a2a6a")
RAIN = ("#ffffff", "#e4f6ff", "#7ac8ff", "#1a4a8a")


# ===================================================================== coiling vines (loop)
@fx("vine_patch", "纏龍藤", "nature", frames=40, fps=30, loop=True, w=384, h=384, seed=4101, anchor=(0.5, 0.5),
    tags=("藤蔓", "纏繞", "減速", "地面", "循環", "俯視"),
    desc="俯視的一圈綠色藤蔓:五條粗藤從外圈往中心盤繞,藤上的葉子跟著扭動,藤身有一道道綠光往裡流,地上一層深綠的苔。平貼地上循環播,適合纏住、減速、毒藤區。")
def vine_patch(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    moss = smooth(0.85, 0.3, R) * (0.55 + 0.45 * c.noise(5, seed=3))
    img = over(img, layer(hexc("#1c3a14"), moss * 0.55))
    paths, leaves = [], []
    for k in range(5):
        a0 = k * TAU / 5
        pts = []
        for j in range(26):
            u = j / 25
            r = 0.82 * (1 - u) + 0.08
            a = a0 + u * 2.6 + 0.12 * math.sin(ph + u * 6 + k)
            pts.append((math.cos(a) * r, math.sin(a) * r))
            if j % 5 == 2:
                leaves.append((pts[-1], a + 1.2 + 0.4 * math.sin(ph * 2 + j + k)))
        paths.append((pts, 1.0))
    body = stroke_mask(c, paths, 0.05)
    img = over(img, layer(hexc("#3a7a24"), body))
    img = add(img, hot(c, stroke_mask(c, paths, 0.016), VINE, sig=3, a=0.55), 1.0)
    # light flowing inward along vines (periodic in t)
    flow = (0.5 + 0.5 * np.cos(R * 26 + ph * 2)) ** 10 * body
    img = add(img, layer(hexc("#d8ffb0") * 1.3, flow * 0.6), 1.0)
    for (x, y), a in leaves:
        lx, ly = x + math.cos(a) * 0.06, y + math.sin(a) * 0.06
        d = np.hypot((c.X - lx) * 1.0, (c.Y - ly) * 1.0)
        img = over(img, layer(hexc("#6ac840"), smooth(0.04, 0.025, d)))
    img = add(img, hot(c, smooth(0.012, 0.0, np.abs(R - 0.86)), VINE, sig=3, a=0.4 + 0.2 * math.sin(ph)), 1.0)
    return img


# ===================================================================== abyss whirlpool (loop)
@fx("abyss_whirlpool", "北冥漩渦", "water", frames=36, fps=30, loop=True, w=384, h=384, seed=4102, anchor=(0.5, 0.5),
    tags=("漩渦", "水", "吸入", "拉怪", "循環", "俯視"),
    desc="俯視的深藍色漩渦:一道道白色浪花沿著螺旋往中心捲,越靠近中心轉得越快、顏色越深,外圈一圈泡沫。平貼地上循環播,適合把怪吸到一處的水系技能。")
def abyss_whirlpool(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    deep = smooth(0.9, 0.0, R)
    img = over(img, layer(hexc("#0a2050") * 0.9, deep * 0.7))
    sw = A + 3.2 / (R + 0.25) - ph
    arms = (0.5 + 0.5 * np.cos(sw * 4)) ** 6 * smooth(0.85, 0.15, R) * smooth(0.04, 0.12, R)
    img = add(img, layer(hexc("#cfefff") * 1.2, arms * 0.75), 1.0)
    inner = (0.5 + 0.5 * np.cos(sw * 7 + R * 20)) ** 4 * smooth(0.45, 0.05, R)
    img = add(img, layer(hexc("#3aa8f0"), inner * 0.5), 1.0)
    img = over(img, layer(hexc("#020a20"), smooth(0.12, 0.0, R) * 0.8))
    foam = smooth(0.03, 0.0, np.abs(R - 0.84 - 0.02 * np.sin(A * 9 + ph * 2)))
    img = add(img, hot(c, foam, ABYSS, sig=4, a=0.8), 1.0)
    return img


# ===================================================================== sweet rain circle (loop)
@fx("rain_circle", "甘霖雨圈", "water", frames=30, fps=30, loop=True, w=384, h=384, seed=4103, anchor=(0.5, 0.5),
    tags=("雨", "水", "潮濕", "治療", "循環", "俯視"),
    desc="俯視的一圈甘霖:淡藍的雨圈邊上一圈水光,圈裡雨點一顆顆落下、在地上濺出小漣漪,此起彼落。平貼地上循環播,適合下雨、潮濕、持續回血的區域。")
def rain_circle(c, t, st):
    img = c.blank()
    ph = t * TAU
    R = c.R
    img = over(img, layer(hexc("#1a3a6a"), smooth(0.86, 0.3, R) * 0.35))
    img = add(img, hot(c, smooth(0.014, 0.0, np.abs(R - 0.86)), RAIN, sig=4, a=0.6 + 0.15 * math.sin(ph)), 1.0)
    if "drops" not in st:
        rng = np.random.default_rng(4103)
        ds = []
        while len(ds) < 26:
            x, y = rng.uniform(-0.8, 0.8, 2)
            if math.hypot(x, y) < 0.78:
                ds.append((x, y, rng.uniform(0, 1)))
        st["drops"] = ds
    for x, y, off in st["drops"]:
        u = (t + off) % 1.0
        d = np.hypot(c.X - x, c.Y - y)
        if u < 0.25:   # drop falling: a short bright streak landing
            k = u / 0.25
            img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.02, 0.0, d) * k), 1.0)
        else:          # ripple expanding
            k = (u - 0.25) / 0.75
            r = 0.02 + 0.12 * k
            img = add(img, layer(hexc("#bfe8ff") * 1.1, smooth(0.008, 0.0, np.abs(d - r)) * (1 - k)), 1.0)
    return img
