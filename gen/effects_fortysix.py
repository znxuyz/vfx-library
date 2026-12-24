"""Batch 46 (2026-12-24): top-down effects drawn for three dungeon moves:
a violet storm vortex that pulls enemies in (占星 天王星), a bubbling acid pool (煉金 溶解)
and a golden burst that sets into crystal (煉金 凝結). Lay them flat on the ground."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import lightning_tree, stroke_mask
from shine import hot

TAU = math.tau
STORM = ("#ffffff", "#e8dcff", "#9a70f0", "#2a1050")
ACID = ("#ffffff", "#f0ffc8", "#b0e050", "#3a5a10")
AMBER = ("#ffffff", "#fff0c0", "#f0c040", "#7a4a08")


# ===================================================================== uranus storm vortex (loop)
@fx("storm_vortex", "天王風暴漩渦", "thunder", frames=32, fps=30, loop=True, w=384, h=384, seed=4601, anchor=(0.5, 0.5),
    tags=("漩渦", "吸入", "拉怪", "雷", "風", "循環", "俯視"),
    desc="俯視的紫色風暴漩渦:四道紫白色氣流沿著螺旋往中心捲,中心一點亮光,漩渦裡不時劈出細細的紫色電弧,外圈一圈碎雲跟著轉。平貼地上循環播,適合把怪往中心吸的風雷招。")
def storm_vortex(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    img = over(img, layer(hexc("#1a0a38"), smooth(0.95, 0.2, R) * 0.55))
    sw = A + 2.6 / (R + 0.3) - ph * 2
    arms = (0.5 + 0.5 * np.cos(sw * 4)) ** 5 * smooth(0.92, 0.2, R) * smooth(0.03, 0.15, R)
    img = add(img, layer(hexc("#c8b0ff") * 1.1, arms * 0.75), 1.0)
    cloud = (0.5 + 0.5 * np.cos((A - ph) * 7 + c.noise(4, seed=6) * 5)) ** 3 * smooth(0.98, 0.85, R) * smooth(0.7, 0.85, R)
    img = add(img, layer(hexc("#8a70d0"), cloud * 0.6), 1.0)
    img = add(img, hot(c, smooth(0.12, 0.0, R), STORM, sig=4, a=0.9), 1.0)
    k = int(t * 32) % 4
    if k in (0, 2):
        rng = np.random.default_rng(4601 + int(t * 32))
        a = rng.uniform(0, TAU)
        p0 = (math.cos(a) * 0.15, math.sin(a) * 0.15)
        p1 = (math.cos(a + 1.2) * 0.8, math.sin(a + 1.2) * 0.8)
        bolt = stroke_mask(c, lightning_tree(rng, p0, p1, depth=5, rough=0.3, branches=2, blen=0.35), 0.011)
        img = add(img, hot(c, bolt, STORM, sig=3, a=1.0), 1.0)
    return img


# ===================================================================== acid pool (loop)
@fx("acid_pool", "溶解酸池", "poison", frames=36, fps=30, loop=True, w=384, h=384, seed=4602, anchor=(0.5, 0.5),
    tags=("酸", "毒", "易傷", "地面", "循環", "俯視"),
    desc="俯視的一池亮黃綠色酸液:表面一層層往外擴的波紋,邊緣冒著淡淡的白煙,酸泡冒出來破掉時噴出一小圈飛沫。平貼地上循環播,適合溶解、腐蝕、易傷的地面區域。")
def acid_pool(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    edge = 0.84 + 0.03 * np.sin(A * 7 + ph)
    pool = smooth(edge, edge - 0.06, R)
    img = over(img, layer(hexc("#7a8a12"), pool * 0.55))
    rip = (0.5 + 0.5 * np.cos(R * 22 + c.noise(3, seed=11) * 7 - ph * 3)) ** 8 * pool
    img = add(img, layer(hexc("#e0ff80"), rip * 0.25), 1.0)
    img = add(img, layer(hexc("#d8f060"), smooth(0.015, 0.0, np.abs(R - edge + 0.01)) * 0.6), 1.0)
    fume = smooth(1.0, edge, R) * smooth(edge - 0.05, edge + 0.02, R) * (0.5 + 0.5 * np.cos(A * 9 + ph + c.noise(3, seed=8) * 4))
    img = add(img, layer(hexc("#e8f8d8"), fume * 0.3), 1.0)
    rng = np.random.default_rng(4602)
    for _ in range(14):
        a = rng.uniform(0, TAU); s = rng.uniform(0.05, 0.7); off = rng.uniform(0, 1)
        x, y = math.cos(a) * s, math.sin(a) * s
        u = (t + off) % 1.0
        d = np.hypot(c.X - x, c.Y - y)
        if u < 0.75:
            r = 0.045 * ease_out(u / 0.75)
            img = add(img, layer(hexc("#f4ffb0"), smooth(0.008, 0.0, np.abs(d - r)) * 0.9), 1.0)
        else:
            k = (u - 0.75) / 0.25
            for j in range(5):
                b = j * TAU / 5
                px, py = x + math.cos(b) * 0.08 * k, y + math.sin(b) * 0.08 * k
                img = add(img, layer(hexc("#f4ffb0"), smooth(0.012, 0.0, np.hypot(c.X - px, c.Y - py)) * (1 - k)), 1.0)
    return img


# ===================================================================== coagulate burst (one-shot)
@fx("amber_set", "凝結琥珀", "light", frames=28, fps=30, loop=False, w=384, h=384, seed=4603, anchor=(0.5, 0.5),
    tags=("凝結", "暈眩", "結晶", "金", "爆炸", "俯視"),
    desc="俯視的凝結一擊:中心一團金色光炸開成一圈,接著地上一塊塊多角形的琥珀結晶從外往內凝固起來,結晶邊閃著金光,最後慢慢淡掉。平貼地上播一次,適合凝固、定身、結晶化的範圍招。")
def amber_set(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    e = ease_out(min(1.0, t / 0.3))
    flash = smooth(0.7 * e + 0.05, 0.0, R) * (1 - smooth(0.1, 0.4, t))
    img = add(img, layer(hexc("#fff0b0") * 1.3, flash * 0.8), 1.0)
    shock = smooth(0.03, 0.0, np.abs(R - 0.95 * e)) * (1 - smooth(0.2, 0.5, t))
    img = add(img, hot(c, shock, AMBER, sig=4, a=1.0), 1.0)
    if "cells" not in st:
        rng = np.random.default_rng(4603)
        cells = []
        for _ in range(26):
            a = rng.uniform(0, TAU); s = math.sqrt(rng.uniform(0.02, 0.8))
            cells.append((math.cos(a) * s, math.sin(a) * s, rng.uniform(0.07, 0.13), rng.uniform(0, TAU), s))
        st["cells"] = cells
    fade = 1 - smooth(0.75, 1.0, t)
    for x, y, sz, rot, s in st["cells"]:
        born = 0.2 + (1 - s) * 0.3
        u = np.clip((t - born) / 0.15, 0, 1)
        if u <= 0:
            continue
        dx, dy = c.X - x, c.Y - y
        ang = np.arctan2(dy, dx) - rot
        hexr = sz * u * (math.cos(math.pi / 6) / np.cos((np.mod(ang, TAU / 6)) - math.pi / 6))
        d = np.hypot(dx, dy)
        body = smooth(hexr, hexr - 0.01, d)
        img = over(img, layer(hexc("#c88a20"), body * 0.6 * fade))
        img = add(img, hot(c, smooth(0.008, 0.0, np.abs(d - hexr)) * (d < hexr + 0.02), AMBER, sig=2, a=0.8 * fade), 1.0)
    return img
