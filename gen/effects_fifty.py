"""Batch 50 (2026-12-24): top-down effects drawn for three dungeon moves:
a falling star that warns then strikes (塔羅 星星), a golden sun-crow flame that flies with a homing
fireball (干支 丙火 三足金烏) and a pink ribbon bolt that flies with a piercing shot (占星 金星)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
STAR = ("#ffffff", "#e8f8ff", "#7fd8ff", "#1a4a80")
SUNF = ("#ffffff", "#fff0b0", "#ffb040", "#8a2a00")
VENUS = ("#ffffff", "#ffe8f4", "#ff9ac8", "#7a1a4a")


# ===================================================================== falling star (one-shot)
@fx("falling_star", "星星墜落", "light", frames=30, fps=30, loop=False, w=384, h=384, seed=5001, anchor=(0.5, 0.5),
    tags=("流星", "星", "預警", "爆炸", "聖", "俯視"),
    desc="俯視的星星墜落:地上先亮出一圈淡藍的星形預警,一顆星光從上方斜斜落下拉著長尾,大約 0.45 秒時砸中中心,炸開一圈藍白色光環和一圈星屑往外飛。平貼地上播一次,適合先預警後砸落的範圍招。")
def falling_star(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    T = t * 1.0
    hit = 0.45
    if T < hit:
        k = T / hit
        star = (0.5 + 0.5 * np.cos(A * 5 + math.pi / 2)) ** 3
        rr = 0.55 + 0.25 * star
        mark = smooth(0.02, 0.0, np.abs(R - rr * (0.75 + 0.25 * k)))
        img = add(img, hot(c, mark, STAR, sig=3, a=0.4 + 0.5 * k), 1.0)
        img = add(img, layer(hexc("#bfe8ff"), smooth(0.015, 0.0, np.abs(R - 0.92)) * 0.5 * k), 1.0)
        hx, hy = -0.8 * (1 - k), 0.8 * (1 - k)
        head = smooth(0.09, 0.0, np.hypot(c.X - hx, c.Y - hy))
        tail = stroke_mask(c, [([(hx, hy), (hx - 0.5, hy + 0.5)], 1.0)], 0.035) * k
        img = add(img, hot(c, np.maximum(head, tail * 0.7), STAR, sig=4, a=1.0), 1.0)
    else:
        u = (T - hit) / (1.0 - hit)
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.4, smooth(0.5, 0.0, R) * (1 - smooth(0.0, 0.25, u))), 1.0)
        img = add(img, hot(c, smooth(0.035, 0.0, np.abs(R - 0.92 * e)) * (1 - u), STAR, sig=4, a=1.0), 1.0)
        rng = np.random.default_rng(5001)
        for _ in range(18):
            a = rng.uniform(0, TAU); s = rng.uniform(0.4, 1.0)
            px, py = math.cos(a) * s * e, math.sin(a) * s * e
            sp = (0.5 + 0.5 * np.cos(np.arctan2(c.Y - py, c.X - px) * 4)) ** 8
            d = np.hypot(c.X - px, c.Y - py)
            img = add(img, layer(hexc("#e8f8ff") * 1.2, (smooth(0.05, 0.0, d) * sp + smooth(0.015, 0.0, d)) * (1 - u)), 1.0)
        img = add(img, layer(hexc("#7fd8ff"), smooth(0.6, 0.2, R) * 0.3 * (1 - smooth(0.3, 1.0, u))), 1.0)
    return img


# ===================================================================== sun-crow flame (loop, flies along +x)
@fx("sun_crow_flame", "三足金烏", "fire", frames=24, fps=30, loop=True, w=320, h=256, seed=5002, anchor=(0.6, 0.5),
    tags=("火", "追蹤", "火鳥", "投射物", "循環", "俯視"),
    desc="俯視的一隻金色火鳥往右飛:中間一團白金色的火核,兩邊火焰翅膀一張一合拍動,身後拖著三道火尾和一串火星。平貼跟著追蹤火球飛、循環播,適合火鳥、追蹤火球。")
def sun_crow_flame(c, t, st):
    img = c.blank()
    ph = t * TAU
    X, Y = c.X - 0.2, c.Y / c.ar
    flap = 0.5 + 0.5 * math.sin(ph * 2)
    for s in (-1, 1):
        sY = s * Y
        lobe = np.hypot((X + 0.1 + 0.25 * sY) * 1.5, (sY - (0.3 + 0.15 * flap)) * 1.3)
        wing = smooth(0.0, 0.12, sY) * smooth(0.6, 0.15, lobe)
        wing = wing * (0.55 + 0.45 * np.cos(sY * 10 - ph * 2 + X * 5))
        img = add(img, layer(hexc("#ff9a30"), wing * 0.8), 1.0)
    for k, yy in enumerate((-0.18, 0.0, 0.18)):
        wav = Y - yy - 0.06 * np.sin(X * 8 + ph * 2 + k)
        tail = smooth(0.06, 0.0, np.abs(wav)) * smooth(0.05, -0.15, X) * smooth(-1.2, -0.5, X)
        img = add(img, layer(hexc("#ffb040"), tail * 0.85), 1.0)
    core = smooth(0.24, 0.0, np.hypot(X * 1.3, Y))
    img = add(img, hot(c, core, SUNF, sig=4, a=1.0), 1.0)
    rng = np.random.default_rng(5002)
    for _ in range(10):
        x0 = rng.uniform(-1.1, -0.3); y0 = rng.uniform(-0.3, 0.3); off = rng.uniform(0, 1)
        u = (t + off) % 1.0
        px, py = x0 - 0.3 * u, y0 * (1 + u)
        img = add(img, layer(hexc("#fff0b0") * 1.2, smooth(0.03, 0.0, np.hypot(X - px, Y - py)) * (1 - u)), 1.0)
    return img


# ===================================================================== venus ribbon bolt (loop, flies along +x)
@fx("venus_ribbon", "金星緞帶", "light", frames=20, fps=30, loop=True, w=384, h=128, seed=5003, anchor=(0.7, 0.5),
    tags=("聖", "穿透", "虛弱", "愛心", "投射物", "循環", "俯視"),
    desc="俯視的一道粉紅色光束往右飛:前端一顆小愛心形的亮光,後面拖著兩條互相纏繞的粉色緞帶,緞帶上灑著細細的亮粉。平貼跟著穿透光彈飛、循環播,適合穿透、虛弱、魅惑的聖系飛行招。")
def venus_ribbon(c, t, st):
    img = c.blank()
    ph = t * TAU
    X, Y = c.X - 0.4, c.Y / c.ar
    for s in (-1, 1):
        wav = Y - s * 0.28 * np.sin(X * 6 - ph * 2) * smooth(0.1, -0.6, X)
        rib = smooth(0.08, 0.0, np.abs(wav)) * smooth(0.05, -0.1, X) * smooth(-1.4, -0.7, X)
        img = add(img, layer(hexc("#ff9ac8") * (1.1 if s > 0 else 0.9), rib * 0.85), 1.0)
    hx, hy = X / 0.9, Y / 0.9
    heart = (hx ** 2 + (hy * 1.1 - np.sqrt(np.abs(hx) + 1e-6) * 0.5) ** 2) / 0.04
    img = add(img, hot(c, smooth(1.0, 0.5, heart), VENUS, sig=4, a=1.0), 1.0)
    rng = np.random.default_rng(5003)
    for _ in range(12):
        x0 = rng.uniform(-1.3, -0.1); y0 = rng.uniform(-0.4, 0.4); off = rng.uniform(0, 1)
        tw = 0.5 + 0.5 * math.sin((t + off) * TAU * 2)
        img = add(img, layer(hexc("#ffffff"), smooth(0.02, 0.0, np.hypot(X - x0, Y - y0)) * tw), 1.0)
    return img
