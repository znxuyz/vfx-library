"""Batch 42 (2026-12-24): top-down effects drawn for three dungeon moves:
a travelling trident wave front (占星 海王星), a sunflower opening on the ground (塔羅 女皇)
and a death brand that burns under a marked enemy (占星 冥王星). Lay them flat on the ground."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
SEA = ("#ffffff", "#d8f6ff", "#40b8f0", "#0a3a80")
SUN = ("#ffffff", "#fff2b0", "#ffc030", "#a05010")
PLUTO = ("#ffffff", "#f0d0ff", "#a050e0", "#30104a")


# ===================================================================== trident wave front (loop, travels along +x)
@fx("trident_wave", "海王三叉浪", "water", frames=24, fps=30, loop=True, w=384, h=256, seed=4201, anchor=(0.5, 0.5),
    tags=("浪", "水", "穿透", "擊退", "投射物", "循環", "俯視"),
    desc="俯視的一道弧形浪頭往右推進:前緣白色浪花翻捲,後面拖著一片漸淡的藍色水面和三道三叉戟的水痕,浪花一直在翻。平貼地上跟著投射物走、循環播,適合穿透擊退的水系飛行招。")
def trident_wave(c, t, st):
    img = c.blank()
    ph = t * TAU
    X, Y = c.X, c.Y / c.ar          # Y now in [-1, 1]
    front = 0.55 - 0.55 * Y ** 2     # crescent bulging forward (+x)
    d = X - front
    body = smooth(-1.0, -0.1, d) * smooth(0.04, -0.02, d) * smooth(1.0, 0.7, np.abs(Y))
    swirl = 0.6 + 0.4 * np.cos((X * 7 - ph) + Y * 3 + 2 * np.sin(Y * 5 + ph))
    img = over(img, layer(hexc("#1460b0"), body * 0.55 * swirl))
    lip = smooth(0.05, 0.0, np.abs(d + 0.02 * np.sin(Y * 14 + ph * 2))) * smooth(1.0, 0.75, np.abs(Y))
    img = add(img, hot(c, lip, SEA, sig=4, a=1.0), 1.0)
    foam = (0.5 + 0.5 * np.cos(Y * 22 - ph * 2 + X * 6)) ** 6 * smooth(0.0, -0.25, d) * smooth(-0.45, -0.1, d)
    img = add(img, layer(hexc("#e8fbff") * 1.2, foam * smooth(0.9, 0.6, np.abs(Y)) * 0.8), 1.0)
    for k, yy in enumerate((-0.42, 0.0, 0.42)):
        trail = smooth(0.035, 0.0, np.abs(Y - yy - 0.03 * np.sin(X * 6 - ph + k))) * smooth(-0.02, -0.25, X - front)
        img = add(img, layer(hexc("#bfeaff"), trail * 0.5 * smooth(-1.0, -0.55, X)), 1.0)
    return img


# ===================================================================== sunflower opening (one-shot)
@fx("sunflower_bloom", "向日葵綻放", "nature", frames=30, fps=30, loop=False, w=256, h=256, seed=4202, anchor=(0.5, 0.5),
    tags=("花", "治療", "愛心", "地面", "俯視"),
    desc="俯視的一朵向日葵從地面綻開:先冒出一圈綠葉,金色花瓣一片片往外打開,花心亮起一圈光,最後輕輕收成柔光。平貼地上播一次,適合種花、補血、祝福。")
def sunflower_bloom(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    g = ease_out(min(1.0, t / 0.35))
    fade = 1.0 - smooth(0.75, 1.0, t)
    leaf = (0.5 + 0.5 * np.cos(A * 6)) ** 2 * smooth(0.95 * g, 0.5 * g, R) * smooth(0.2, 0.4, R)
    img = over(img, layer(hexc("#3a8a2a"), leaf * 0.85 * fade))
    op = ease_out(np.clip((t - 0.12) / 0.45, 0, 1))
    pet = (0.5 + 0.5 * np.cos(A * 16 + 0.2)) ** 0.5
    pr = 0.25 + 0.55 * op
    edge = 0.2 + (pr - 0.2) * pet
    petal = smooth(edge, edge - 0.07, R) * smooth(0.16, 0.24, R) * smooth(0.05, 0.25, pet)
    img = over(img, layer(hexc("#ffc030"), petal * fade))
    img = add(img, layer(hexc("#fff0a0"), petal * smooth(pr - 0.05, 0.2, R) * 0.4 * fade), 1.0)
    core = smooth(0.24, 0.18, R)
    seeds = 0.6 + 0.4 * np.cos(A * 34 + R * 80)
    img = over(img, layer(hexc("#6a3a10"), core * seeds * fade))
    glow = smooth(0.05, 0.0, np.abs(R - 0.25)) * smooth(0.25, 0.45, t) * (1 - smooth(0.6, 1.0, t))
    img = add(img, hot(c, glow, SUN, sig=4, a=0.9), 1.0)
    burst = smooth(0.9, 0.0, R) * smooth(0.3, 0.45, t) * (1 - smooth(0.45, 0.7, t))
    img = add(img, layer(hexc("#fff4c0"), burst * 0.35), 1.0)
    return img


# ===================================================================== death brand (loop, under a marked enemy)
@fx("death_brand", "冥王死印", "dark", frames=30, fps=30, loop=True, w=256, h=256, seed=4203, anchor=(0.5, 0.5),
    tags=("印記", "暗", "屍爆", "標記", "循環", "俯視"),
    desc="俯視的紫黑色死印:一圈缺口慢慢轉的符文環,中間一個像冥王星符號的十字鉤,一圈紫焰往上竄,一閃一閃的。平貼在被標記的怪腳下循環播,適合死了就爆、標記倒數這類印記。")
def death_brand(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    img = over(img, layer(hexc("#1a0628"), smooth(0.9, 0.3, R) * 0.55))
    rot = ph / 3
    gap = (0.5 + 0.5 * np.cos((A - rot) * 3)) ** 0.3
    ring = smooth(0.025, 0.0, np.abs(R - 0.78)) * gap
    img = add(img, hot(c, ring, PLUTO, sig=4, a=0.9), 1.0)
    ticks = (0.5 + 0.5 * np.cos((A + rot) * 18)) ** 12 * smooth(0.04, 0.0, np.abs(R - 0.66))
    img = add(img, layer(hexc("#c070ff"), ticks * 0.8), 1.0)
    # pluto glyph: circle above a cross, inside an open crescent
    X, Y = c.X, c.Y
    paths = [([(-0.28, 0.2), (-0.26, 0.38), (-0.12, 0.5), (0.12, 0.5), (0.26, 0.38), (0.28, 0.2)], 1.0),
             ([(0.0, 0.18), (0.0, -0.5)], 1.0), ([(-0.2, -0.22), (0.2, -0.22)], 1.0)]
    glyph = stroke_mask(c, paths, 0.035)
    dot = smooth(0.1, 0.07, np.hypot(X, Y - 0.32))
    pulse = 0.75 + 0.25 * math.sin(ph * 2)
    img = add(img, hot(c, np.maximum(glyph, dot), PLUTO, sig=4, a=pulse), 1.0)
    flame = (0.5 + 0.5 * np.cos(A * 9 + c.noise(4, seed=5) * 6 - ph)) ** 3 * smooth(0.95, 0.8, R) * smooth(0.72, 0.82, R)
    img = add(img, layer(hexc("#9040e0"), flame * 0.7), 1.0)
    return img
