"""Batch 52 (2026-12-24): break effects for the dungeon's toughness bar, drawn from scratch.
- tough_break: 擊破 — a hexagonal armour shell cracks, then its plates fly apart. Pale so the game
  can tint it with the breaking element's colour.
- super_break: 盧恩 超擊破 — a golden X-shaped crack tears open with a hard white flash.
Both are small (384px, 24 frames) so they stay cheap on tablets."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from shine import hot

TAU = math.tau
PALE = ("#ffffff", "#f4f8ff", "#c8d8ff", "#5a6aa0")
GOLD = ("#ffffff", "#fff4c8", "#ffc840", "#a05a10")


def _hex_d(c, s):
    """Distance-like value to a hexagon of 'radius' s (flat sides)."""
    A = np.abs(np.angle(np.exp(1j * (c.A * 1.0))))
    sector = (c.A % (TAU / 6)) - TAU / 12
    return c.R * np.cos(sector) - s


# ===================================================================== tough break (one-shot)
@fx("tough_break", "護甲擊破", "impact", frames=24, fps=30, loop=False, w=384, h=384, seed=5201, anchor=(0.5, 0.5),
    tags=("擊破", "破甲", "碎片", "命中", "可染色", "俯視"),
    desc="俯視的擊破:一層六角形的護甲殼先亮一下、裂出六道縫,接著六塊甲片往外飛散、轉著變小,中間一陣白光和一圈衝擊環。顏色偏白,遊戲裡會染上擊破屬性的顏色")
def tough_break(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    crack = t < 0.3
    u = np.clip((t - 0.22) / 0.78, 0, 1)
    if t < 0.3:
        k = smooth(0.0, 0.18, t)
        shell = smooth(0.025, 0.0, np.abs(_hex_d(c, 0.42)))
        img = add(img, hot(c, shell, PALE, sig=3, a=0.9), 1.0)
        img = add(img, layer(hexc("#c8d8ff"), smooth(0.0, -0.4, _hex_d(c, 0.42)) * 0.25), 1.0)
        for i in range(6):
            a = i * TAU / 6 + TAU / 12
            rel = np.angle(np.exp(1j * (A - a)))
            line = smooth(0.02, 0.0, np.abs(rel) * R) * smooth(0.42 * k + 0.02, 0.42 * k - 0.05, R)
            img = add(img, hot(c, line, PALE, sig=2, a=1.0), 1.0)
    if u > 0:
        e = ease_out(u)
        fade = 1 - smooth(0.55, 1.0, u)
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.45, 0.0, R) * (1 - smooth(0.0, 0.35, u))), 1.0)
        img = add(img, hot(c, smooth(0.035, 0.0, np.abs(R - (0.25 + 0.7 * e))) * (1 - u), PALE, sig=4, a=1.0), 1.0)
        for i in range(6):
            a = i * TAU / 6 + 0.25 * u * (1 if i % 2 else -1)
            d = 0.28 + 0.6 * e
            px, py = math.cos(a) * d, math.sin(a) * d
            dx, dy = c.X - px, c.Y - py
            sp = 0.17 * (1 - 0.5 * u)
            rr = np.hypot(dx, dy)
            aa = np.arctan2(dy, dx) - a + 4 * u
            sec = (aa % (TAU / 3)) - TAU / 6
            plate = smooth(0.015, 0.0, rr * np.cos(sec) - sp * 0.6)
            img = over(img, layer(hexc("#dce6ff"), plate * 0.85 * fade))
            img = add(img, hot(c, smooth(0.012, 0.0, np.abs(rr * np.cos(sec) - sp * 0.6)), PALE, sig=2, a=0.9 * fade), 1.0)
        rng = np.random.default_rng(5201)
        for _ in range(26):
            a = rng.uniform(0, TAU); s = rng.uniform(0.3, 1.0)
            r = (0.2 + 0.75 * s) * e
            px, py = math.cos(a) * r, math.sin(a) * r
            img = add(img, layer(hexc("#ffffff"), smooth(0.016, 0.0, np.hypot(c.X - px, c.Y - py)) * (1 - u)), 1.0)
    return img


# ===================================================================== super break (one-shot)
@fx("super_break", "超擊破金裂", "impact", frames=24, fps=30, loop=False, w=384, h=384, seed=5202, anchor=(0.5, 0.5),
    tags=("超擊破", "擊破", "真實傷害", "金", "命中", "俯視"),
    desc="俯視的超擊破:一道金色的 X 形裂痕瞬間撕開,裂縫裡透出白熱的光,接著一下很硬的白閃和放射光芒,金色碎屑往四周噴,最後裂痕慢慢暗掉")
def super_break(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    o = ease_out(min(1.0, t / 0.18))
    fade = 1 - smooth(0.55, 1.0, t)
    for a in (TAU / 8, 3 * TAU / 8):
        for s in (0, math.pi):
            rel = np.angle(np.exp(1j * (A - a - s)))
            w = 0.03 * (1 - 0.7 * R) + 0.004
            crack = smooth(w, 0.0, np.abs(rel) * R + 0.01 * np.sin(R * 40)) * smooth(0.9 * o + 0.02, 0.9 * o - 0.08, R)
            img = add(img, hot(c, crack, GOLD, sig=4, a=1.1 * fade), 1.0)
    if 0.12 < t < 0.5:
        k = 1 - smooth(0.12, 0.5, t)
        img = add(img, layer(hexc("#ffffff") * 1.5, smooth(0.5, 0.0, R) * k), 1.0)
        rays = (0.5 + 0.5 * np.cos(A * 8)) ** 6 * smooth(0.95, 0.1, R)
        img = add(img, hot(c, rays, GOLD, sig=3, a=0.8 * k), 1.0)
    u = np.clip((t - 0.15) / 0.85, 0, 1)
    if u > 0:
        e = ease_out(u)
        rng = np.random.default_rng(5202)
        for _ in range(30):
            a = rng.uniform(0, TAU); s = rng.uniform(0.35, 1.0)
            r = 0.1 + 0.85 * s * e
            px, py = math.cos(a) * r, math.sin(a) * r
            img = add(img, layer(hexc("#ffe08a"), smooth(0.018, 0.0, np.hypot(c.X - px, c.Y - py)) * (1 - u)), 1.0)
        img = add(img, hot(c, smooth(0.03, 0.0, np.abs(R - (0.2 + 0.75 * e))) * (1 - u), GOLD, sig=4, a=0.9), 1.0)
    return img
