"""Batch 44 (2026-12-24): top-down effects drawn for three 盧恩 moves in the dungeon:
a three-stage hailstorm (ᚺ 冰雹), a wind crescent that flies with the shot (ᚨ 信使)
and a glowing rune wall strip (ᛉ 保護). Lay them flat on the ground."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
ICE = ("#ffffff", "#e8f8ff", "#8ad0ff", "#1a4a8a")
WIND = ("#ffffff", "#eafff4", "#90e8c0", "#1a5a4a")
RUNE = ("#ffffff", "#fff4c8", "#ffd060", "#7a4a10")


# ===================================================================== three-stage hailstorm (one-shot)
@fx("hail_burst", "三段冰雹", "ice", frames=36, fps=30, loop=False, w=384, h=384, seed=4401, anchor=(0.5, 0.5),
    tags=("冰", "冰雹", "三段", "範圍", "俯視"),
    desc="俯視的冰雹落點:地上先結一層霜圈,接著冰雹分三次砸下來,一次比一次大、每次在地上炸開一圈冰渣和碎冰,最後剩一圈霜慢慢淡掉。平貼地上播一次,三次砸落大約在 0.35、0.65、0.95 秒。")
def hail_burst(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    T = t * 1.2                      # seconds
    frost = smooth(0.95, 0.4, R) * (0.5 + 0.5 * c.noise(5, seed=9)) * smooth(0.0, 0.3, T) * (1 - smooth(0.95, 1.0, t))
    img = over(img, layer(hexc("#bfe4ff"), frost * 0.25))
    hits = [(0.35, 0.55), (0.65, 0.72), (0.95, 0.98)]
    rng = np.random.default_rng(4401)
    for k, (th, rr) in enumerate(hits):
        if T < th - 0.15:
            ring = smooth(0.012, 0.0, np.abs(R - rr)) * smooth(th - 0.3, th - 0.15, T)
            img = add(img, layer(hexc("#cfeaff"), ring * 0.4), 1.0)
            continue
        if T < th:      # stones falling: bright points converging
            u = (T - th + 0.15) / 0.15
            for j in range(5 + k * 3):
                a = rng.uniform(0, TAU); s = rng.uniform(0, rr * 0.8)
                px, py = math.cos(a) * s, math.sin(a) * s + 0.25 * (1 - u)
                d = np.hypot(c.X - px, c.Y - py)
                img = add(img, layer(hexc("#ffffff") * 1.2, smooth(0.03, 0.0, d) * u), 1.0)
            continue
        u = min(1.0, (T - th) / 0.35)
        e = ease_out(u)
        shock = smooth(0.03, 0.0, np.abs(R - rr * (0.3 + 0.7 * e))) * (1 - u)
        img = add(img, hot(c, shock, ICE, sig=4, a=1.0), 1.0)
        flash = smooth(rr * 0.8, 0.0, R) * (1 - smooth(0.0, 0.4, u))
        img = add(img, layer(hexc("#e8f8ff"), flash * 0.6), 1.0)
        for j in range(8 + k * 4):
            a = j / (8 + k * 4) * TAU + k
            s = rr * (0.2 + 0.8 * e) * (0.7 + 0.3 * math.sin(j * 3.1))
            px, py = math.cos(a) * s, math.sin(a) * s
            d = np.hypot(c.X - px, c.Y - py)
            img = add(img, layer(hexc("#ffffff"), smooth(0.022, 0.0, d) * (1 - u)), 1.0)
        settled = smooth(0.02, 0.0, np.abs(R - rr)) * 0.35 * (1 - smooth(0.85, 1.0, t))
        img = add(img, layer(hexc("#bfe8ff"), settled), 1.0)
    return img


# ===================================================================== wind crescent (loop, travels along +x)
@fx("wind_crescent", "信使風刃", "wind", frames=24, fps=30, loop=True, w=384, h=256, seed=4402, anchor=(0.5, 0.5),
    tags=("風", "風刃", "穿透", "擊退", "投射物", "循環", "俯視"),
    desc="俯視的一道淡綠色風刃往右推進:前緣一彎亮白的弧,弧後面捲著好幾道風絲往後拉,邊上幾片葉子跟著轉。平貼地上跟著投射物走、循環播,適合穿透擊退的風系飛行招。")
def wind_crescent(c, t, st):
    img = c.blank()
    ph = t * TAU
    X, Y = c.X, c.Y / c.ar
    front = 0.6 - 0.75 * Y ** 2
    d = X - front
    edge = smooth(0.045, 0.0, np.abs(d)) * smooth(1.0, 0.7, np.abs(Y))
    img = add(img, hot(c, edge, WIND, sig=4, a=1.0), 1.0)
    for k in range(6):
        yy = -0.75 + k * 0.3
        wav = Y - yy - 0.08 * np.sin(X * 5 - ph * 2 + k * 1.3)
        streak = smooth(0.025, 0.0, np.abs(wav)) * smooth(0.0, -0.2, d) * smooth(-1.0, -0.4, X - front + 0.2)
        streak = streak * (0.5 + 0.5 * np.cos(X * 9 - ph * 3 + k)) ** 2
        img = add(img, layer(hexc("#dfffee") * 1.1, streak * 0.7), 1.0)
    haze = smooth(0.0, -0.6, d) * smooth(-1.0, -0.3, d) * smooth(1.0, 0.6, np.abs(Y))
    img = add(img, layer(hexc("#6ad8a8"), haze * 0.25), 1.0)
    for k in range(3):
        a = ph + k * TAU / 3
        lx, ly = 0.05 + 0.25 * math.cos(a), 0.55 * math.sin(a)
        dd = np.hypot((c.X - lx) * 1.6, (Y - ly))
        img = over(img, layer(hexc("#8ae070"), smooth(0.06, 0.035, dd) * 0.9))
    return img


# ===================================================================== rune wall strip (loop, lies along the wall)
@fx("rune_wall", "保護符文牆", "light", frames=30, fps=30, loop=True, w=512, h=128, seed=4403, anchor=(0.5, 0.5),
    tags=("盧恩", "牆", "擋子彈", "防禦", "循環", "俯視"),
    desc="俯視的一道金色符文牆:長條形的光帶,上面一排盧恩符文一個接一個亮起,兩端各有一個發光的樁,光帶上有細細的光往兩頭流。平貼在牆的位置、沿著牆的方向循環播,適合擋子彈的護牆、結界。")
def rune_wall(c, t, st):
    img = c.blank()
    ph = t * TAU
    X, Y = c.X, c.Y / c.ar
    band = smooth(0.5, 0.25, np.abs(Y)) * smooth(0.98, 0.9, np.abs(X))
    img = over(img, layer(hexc("#5a3a10"), band * 0.45))
    for yy in (-0.38, 0.38):
        line = smooth(0.06, 0.0, np.abs(Y - yy)) * smooth(0.96, 0.9, np.abs(X))
        img = add(img, hot(c, line, RUNE, sig=3, a=0.8), 1.0)
    flow = (0.5 + 0.5 * np.cos(np.abs(X) * 30 - ph * 2)) ** 8 * band
    img = add(img, layer(hexc("#ffe8a0"), flow * 0.35), 1.0)
    glyphs = [[(-0.5, -0.6), (-0.5, 0.6), (0.4, 0.2)], [(0.0, -0.6), (0.0, 0.6), (-0.4, 0.1), (0.0, 0.6), (0.4, 0.1)],
              [(-0.4, 0.6), (0.4, -0.6)], [(-0.4, -0.6), (0.0, 0.6), (0.4, -0.6)]]
    n = 7
    for k in range(n):
        cx = -0.78 + k * (1.56 / (n - 1))
        pts = glyphs[k % len(glyphs)]
        path = [(cx + x * 0.05, y * 0.3 * c.ar) for x, y in pts]
        m = stroke_mask(c, [(path, 1.0)], 0.012)
        lit = 0.4 + 0.6 * (0.5 + 0.5 * math.cos(ph - k * TAU / n)) ** 3
        img = add(img, hot(c, m, RUNE, sig=3, a=lit), 1.0)
    for ex in (-0.95, 0.95):
        post = smooth(0.08, 0.0, np.hypot((X - ex) * 1.0, Y * 0.25))
        img = add(img, hot(c, post, RUNE, sig=4, a=0.9 + 0.1 * math.sin(ph * 2)), 1.0)
    return img
