"""Batch 51 (2026-12-24): three top-down effects for dungeon combos. The ideas (chains raining down,
a tear in space, a black hole that bends the floor grid) came from the effect names the user's
reference library (00GameDevs VFX Library) shows; everything here is drawn from scratch.
- gallows_chains: 塔羅組合 絞刑台 — chains drop around you and snap tight.
- doom_rift: 塔羅組合 末日審判 — a jagged tear in space opens, then slams shut.
- gravity_lens: 易經組合 重力 — a black hole that bends a floor grid toward it."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over, jagged_path
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
CHAIN = ("#ffffff", "#f0e8ff", "#b0a0ff", "#3a2a7a")
RIFT = ("#ffffff", "#e8e0ff", "#9a80ff", "#1a0a40")
LENS = ("#ffffff", "#f0ffd8", "#9be060", "#2a4a10")


def _links(c, a, r0, r1, n, w):
    """Mask of a chain of n oval links along the ray at angle a from radius r0 to r1."""
    m = np.zeros_like(c.X)
    ca, sa = math.cos(a), math.sin(a)
    for k in range(n):
        r = r0 + (r1 - r0) * (k + 0.5) / n
        cx, cy = ca * r, sa * r
        dx, dy = c.X - cx, c.Y - cy
        u = dx * ca + dy * sa
        v = -dx * sa + dy * ca
        L = (r1 - r0) / n * 0.55
        if k % 2:
            u, v = v * 1.8, u / 1.8
        e = np.hypot(u / L, v / (L * 0.55))
        m = np.maximum(m, smooth(0.25, 0.0, np.abs(e - 1.0)))
    return m


# ===================================================================== gallows chains (one-shot)
@fx("gallows_chains", "絞刑鎖鏈", "dark", frames=28, fps=30, loop=False, w=384, h=384, seed=5101, anchor=(0.5, 0.5),
    tags=("鎖鏈", "暈眩", "處決", "暗", "範圍", "俯視"),
    desc="俯視的絞刑台:八條紫金色鎖鏈從外圈一節一節往內落下圍成一圈,扣住時閃一下,接著四道十字刃光往外劈出,鎖鏈一起收緊、碎成光點。平貼地上、以角色為中心播一次,先暈眩、0.6 秒後處決的範圍招。")
def gallows_chains(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    T = t * 0.93
    drop = ease_out(min(1.0, T / 0.4))
    snap = T >= 0.6
    fade = 1 - smooth(0.75, 0.93, T)
    ring = smooth(0.02, 0.0, np.abs(R - 0.92)) * smooth(0.0, 0.15, T)
    img = add(img, hot(c, ring, CHAIN, sig=3, a=0.7 * fade), 1.0)
    if not snap or T < 0.72:
        tight = 1.0 if not snap else 1 - (T - 0.6) / 0.12
        for k in range(8):
            a = k * TAU / 8 + 0.2
            r1 = 0.92
            r0 = 0.92 - 0.55 * drop * (0.6 + 0.4 * tight)
            m = _links(c, a, r0, r1, 6, 0.02)
            img = over(img, layer(hexc("#4a3a8a"), m * 0.8 * fade))
            img = add(img, hot(c, m, CHAIN, sig=2, a=0.8 * fade), 1.0)
    if 0.4 <= T < 0.5:
        img = add(img, layer(hexc("#e8e0ff"), smooth(0.92, 0.0, R) * 0.25), 1.0)
    if snap:
        u = (T - 0.6) / 0.33
        e = ease_out(min(1.0, u * 1.5))
        for k in range(4):
            a = k * TAU / 4
            rel = np.angle(np.exp(1j * (A - a)))
            blade = smooth(0.045, 0.0, np.abs(rel) * R) * smooth(e * 0.95 + 0.02, e * 0.95 - 0.1, R)
            img = add(img, hot(c, blade, CHAIN, sig=4, a=1.0 * (1 - u)), 1.0)
        img = add(img, layer(hexc("#ffffff") * 1.2, smooth(0.4, 0.0, R) * (1 - smooth(0.0, 0.3, u))), 1.0)
        rng = np.random.default_rng(5101)
        for _ in range(20):
            a = rng.uniform(0, TAU); s = rng.uniform(0.4, 0.95) * (1 + 0.15 * u)
            px, py = math.cos(a) * s, math.sin(a) * s
            img = add(img, layer(hexc("#d8ccff"), smooth(0.02, 0.0, np.hypot(c.X - px, c.Y - py)) * (1 - u)), 1.0)
    return img


# ===================================================================== doom rift (one-shot)
@fx("doom_rift", "末日裂隙", "dark", frames=28, fps=30, loop=False, w=384, h=384, seed=5102, anchor=(0.5, 0.5),
    tags=("裂隙", "空間", "暗", "處決", "爆炸", "俯視"),
    desc="俯視的末日裂隙:一道鋸齒狀的裂縫從中間撕開,裂縫邊緣燒著紫白色的光,裡面是一片黑色星空;撐開一會兒後猛地合上,合上的那一刻炸出一圈白光。平貼地上播一次,適合倒數後一起結算的大招。")
def doom_rift(c, t, st):
    img = c.blank()
    R, X, Y = c.R, c.X, c.Y
    if "f" not in st:
        rng = np.random.default_rng(5102)
        ks = [(rng.uniform(3, 9), rng.uniform(0, TAU), rng.uniform(0.008, 0.02)) for _ in range(4)]
        st["f"] = ks
    f = sum(a * np.sin(X * k + p) for k, p, a in st["f"]) + 0.25 * X + 0.07 * (np.abs(((X * 3.3 + 0.2) % 1.0) - 0.5) - 0.25)
    open_ = ease_out(min(1.0, t / 0.35)) * (1 - smooth(0.5, 0.6, t))
    span = smooth(0.95, 0.75, np.abs(X))
    w = (0.2 * open_ + 0.004) * np.clip(1 - X ** 2, 0, 1) ** 0.7
    d = np.abs(Y - f)
    inside = smooth(w, w * 0.6, d) * span
    edge = smooth(0.03, 0.0, np.abs(d - w)) * span
    if open_ > 0.01:
        img = add(img, layer(hexc("#6a50c0"), smooth(0.7, 0.0, R) * 0.25 * open_), 1.0)
        img = over(img, layer(hexc("#05020e"), inside))
        rng = np.random.default_rng(5112)
        stars = np.zeros_like(X)
        for _ in range(45):
            x, y = rng.uniform(-0.8, 0.8), rng.uniform(-0.35, 0.35)
            stars = np.maximum(stars, smooth(0.012, 0.0, np.hypot(X - x, Y - y - 0.25 * x)))
        img = add(img, layer(hexc("#d8ccff"), stars * inside), 1.0)
        img = add(img, hot(c, edge, RIFT, sig=4, a=1.0), 1.0)
    u = np.clip((t - 0.55) / 0.45, 0, 1)
    if u > 0:
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.4, smooth(0.03, 0.0, d) * span * (1 - smooth(0.0, 0.3, u))), 1.0)
        img = add(img, hot(c, smooth(0.04, 0.0, np.abs(R - 0.95 * e)) * (1 - u), RIFT, sig=4, a=1.0), 1.0)
        img = add(img, layer(hexc("#fff2d0"), smooth(0.6, 0.0, R) * (1 - smooth(0.0, 0.4, u)) * 0.6), 1.0)
    return img


# ===================================================================== gravity lens (loop)
@fx("gravity_lens", "重力透鏡", "earth", frames=36, fps=30, loop=True, w=384, h=384, seed=5103, anchor=(0.5, 0.5),
    tags=("黑洞", "重力", "減速", "毒", "地面", "循環", "俯視"),
    desc="俯視的一個小黑洞:地上一層淡綠色的方格線被往中心拉彎,越靠近中心彎得越厲害,中間一團全黑的核心,外面一圈綠白色的吸積光環慢慢轉,碎光被吸進去。平貼地上循環播,適合重力場、減速區。")
def gravity_lens(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    warp = 1.0 / (1.0 + 0.35 / (R + 0.05) ** 1.5)
    wx, wy = c.X * warp, c.Y * warp
    rot = 0.4 * smooth(0.9, 0.1, R) * math.sin(ph) * 0 + ph * 0.0
    gx = np.abs(((wx * 5 + 0.5) % 1.0) - 0.5)
    gy = np.abs(((wy * 5 + 0.5) % 1.0) - 0.5)
    grid = np.maximum(smooth(0.06, 0.0, gx), smooth(0.06, 0.0, gy)) * smooth(0.95, 0.7, R) * smooth(0.12, 0.3, R)
    img = add(img, layer(hexc("#9be060"), grid * 0.45), 1.0)
    acc = (0.6 + 0.4 * np.cos(A * 3 - ph * 2)) * smooth(0.06, 0.0, np.abs(R - 0.24))
    img = add(img, hot(c, acc, LENS, sig=4, a=0.9), 1.0)
    img = over(img, layer(hexc("#000000"), smooth(0.2, 0.15, R)))
    rng = np.random.default_rng(5103)
    for _ in range(14):
        a0 = rng.uniform(0, TAU); off = rng.uniform(0, 1)
        u = (t + off) % 1.0
        r = 0.9 * (1 - u) + 0.2 * u
        a = a0 + 2.5 * u
        img = add(img, layer(hexc("#e0ffc0"), smooth(0.018, 0.0, np.hypot(c.X - math.cos(a) * r, c.Y - math.sin(a) * r)) * (1 - u) * 0.9), 1.0)
    img = add(img, layer(hexc("#9be060"), smooth(0.015, 0.0, np.abs(R - 0.93)) * 0.4), 1.0)
    return img
