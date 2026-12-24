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


BREW = ("#ffffff", "#f0fff0", "#c8f0d0", "#4a7060")
HEXC = ("#ffffff", "#f8f8ff", "#d8dcff", "#505878")


# ===================================================================== dot detonate (one-shot)
@fx("dot_detonate", "煉成引爆", "poison", frames=24, fps=30, loop=False, w=384, h=384, seed=5203, anchor=(0.5, 0.5),
    tags=("引爆", "持續傷害", "煉金", "爆炸", "可染色", "俯視"),
    desc="俯視的煉金引爆:怪身上的毒泡先鼓起來、表面冒出幾顆小泡,接著啪地炸開,一圈液滴往外濺、落地變成小水漬,中間一團淡淡的霧散掉。顏色偏白,遊戲裡染上被引爆的那種持續傷害的顏色")
def dot_detonate(c, t, st):
    img = c.blank()
    R = c.R
    if t < 0.28:
        k = ease_out(t / 0.28)
        r = 0.18 + 0.16 * k
        wob = 1 + 0.06 * np.sin(c.A * 5 + t * 30)
        ball = smooth(r * wob, r * wob - 0.03, R)
        img = over(img, layer(hexc("#d8f4e0"), ball * 0.55))
        img = add(img, hot(c, smooth(0.02, 0.0, np.abs(R - r * wob)), BREW, sig=3, a=0.9), 1.0)
        rng = np.random.default_rng(5203)
        for _ in range(5):
            a = rng.uniform(0, math.tau); s = rng.uniform(0.3, 0.8) * r
            img = add(img, hot(c, smooth(0.012, 0.0, np.abs(np.hypot(c.X - math.cos(a) * s, c.Y - math.sin(a) * s) - 0.03 * k)), BREW, sig=2, a=0.8), 1.0)
    u = np.clip((t - 0.25) / 0.75, 0, 1)
    if u > 0:
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.4, 0.0, R) * (1 - smooth(0.0, 0.3, u))), 1.0)
        img = add(img, layer(hexc("#c8f0d0"), smooth(0.7 * e + 0.1, 0.0, R) * 0.35 * (1 - u)), 1.0)
        img = add(img, hot(c, smooth(0.022, 0.0, np.abs(R - (0.3 + 0.62 * e))) * (1 - u), BREW, sig=3, a=0.7), 1.0)
        rng = np.random.default_rng(5213)
        for _ in range(18):
            a = rng.uniform(0, math.tau); s = rng.uniform(0.45, 1.0)
            r = 0.25 + 0.65 * s * e
            px, py = math.cos(a) * r, math.sin(a) * r
            sz = 0.055 * (1 - 0.4 * u) * rng.uniform(0.7, 1.3)
            drop = smooth(sz, sz * 0.4, np.hypot(c.X - px, c.Y - py))
            img = over(img, layer(hexc("#e0f8e8"), drop * (1 - smooth(0.6, 1.0, u))))
            img = add(img, hot(c, drop, BREW, sig=2, a=0.6 * (1 - u)), 1.0)
    return img


# ===================================================================== hex burst (one-shot)
@fx("hex_burst", "卦象爆發", "arcane", frames=24, fps=30, loop=False, w=384, h=384, seed=5204, anchor=(0.5, 0.5),
    tags=("卦象", "易經", "陰陽", "爆炸", "可染色", "俯視"),
    desc="俯視的卦象爆發:一圈八卦的爻線(長短橫條)繞著怪亮起、往內收,中間一個陰陽魚轉半圈,接著一下白閃,爻線往外炸成光條、一圈衝擊環散開。顏色偏白,遊戲裡染上陰或陽的顏色")
def hex_burst(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    if t < 0.35:
        k = ease_out(t / 0.35)
        rr = 0.75 - 0.25 * k
        for i in range(8):
            a = i * math.tau / 8 + t * 2
            for j in range(3):
                r = rr - j * 0.07
                rel = np.angle(np.exp(1j * (A - a)))
                broken = (i + j) % 2
                bar = smooth(0.016, 0.0, np.abs(R - r)) * smooth(0.22, 0.18, np.abs(rel))
                if broken:
                    bar = bar * smooth(0.02, 0.05, np.abs(rel))
                img = add(img, hot(c, bar, HEXC, sig=2, a=0.85 * smooth(0.0, 0.1, t)), 1.0)
        rot = t * 6
        yy = smooth(0.18, 0.16, R)
        side = np.sin(A - rot)
        sm = np.hypot(c.X - 0.09 * np.cos(rot), c.Y - 0.09 * np.sin(rot))
        dark = yy * ((side > 0) * 1.0)
        img = over(img, layer(hexc("#ffffff"), yy * 0.7))
        img = over(img, layer(hexc("#303850"), dark * 0.8))
        img = add(img, hot(c, smooth(0.012, 0.0, np.abs(R - 0.17)), HEXC, sig=2, a=0.9), 1.0)
    u = np.clip((t - 0.3) / 0.7, 0, 1)
    if u > 0:
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.4, smooth(0.45, 0.0, R) * (1 - smooth(0.0, 0.3, u))), 1.0)
        for i in range(8):
            a = i * math.tau / 8 + 0.6
            rel = np.angle(np.exp(1j * (A - a)))
            ray = smooth(0.03, 0.0, np.abs(rel) * R) * smooth(0.95 * e + 0.05, 0.95 * e - 0.2, R) * smooth(0.95 * e - 0.45, 0.95 * e - 0.2, R)
            img = add(img, hot(c, ray, HEXC, sig=3, a=1.0 * (1 - u)), 1.0)
        img = add(img, hot(c, smooth(0.03, 0.0, np.abs(R - (0.2 + 0.75 * e))) * (1 - u), HEXC, sig=4, a=0.9), 1.0)
    return img


STAR = ("#ffffff", "#fffaf0", "#e0d0ff", "#605080")


def _star4(c, px, py, r, rot=0.0):
    """Mask of a thin four-point star centred at (px, py)."""
    dx, dy = c.X - px, c.Y - py
    a = np.arctan2(dy, dx) - rot
    rr = np.hypot(dx, dy)
    k = np.abs(np.cos(2 * a)) ** 8
    return smooth(r * (0.18 + 0.82 * k), r * (0.18 + 0.82 * k) * 0.6, rr)


# ===================================================================== star strike (one-shot)
@fx("star_strike", "星芒追擊", "holy", frames=20, fps=30, loop=False, w=384, h=384, seed=5205, anchor=(0.5, 0.5),
    tags=("占星", "追加攻擊", "星", "命中", "可染色", "俯視"),
    desc="俯視的占星追加攻擊:一顆四芒星從上方斜斜落下、越落越亮,碰到怪的那一下炸成一個大十字星芒,四周灑出小星點,一圈細環散開。顏色偏白,遊戲裡染上這一招屬性的顏色")
def star_strike(c, t, st):
    img = c.blank()
    R = c.R
    if t < 0.3:
        k = t / 0.3
        e = k * k
        px, py = -0.55 * (1 - e), -0.55 * (1 - e)
        img = add(img, hot(c, _star4(c, px, py, 0.12 + 0.06 * e, 0.4), STAR, sig=3, a=0.7 + 0.3 * e), 1.0)
        for j in range(1, 5):
            q = max(0.0, e - j * 0.06)
            tx, ty = -0.55 * (1 - q), -0.55 * (1 - q)
            img = add(img, layer(hexc("#e0d0ff"), smooth(0.03, 0.0, np.hypot(c.X - tx, c.Y - ty)) * (0.5 - j * 0.1)), 1.0)
    u = np.clip((t - 0.28) / 0.72, 0, 1)
    if u > 0:
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.4, smooth(0.35, 0.0, R) * (1 - smooth(0.0, 0.35, u))), 1.0)
        img = add(img, hot(c, _star4(c, 0, 0, 0.25 + 0.55 * e, 0.0), STAR, sig=4, a=1.0 * (1 - u)), 1.0)
        img = add(img, hot(c, _star4(c, 0, 0, 0.18 + 0.35 * e, math.pi / 4), STAR, sig=3, a=0.6 * (1 - u)), 1.0)
        img = add(img, hot(c, smooth(0.02, 0.0, np.abs(R - (0.15 + 0.7 * e))) * (1 - u), STAR, sig=3, a=0.8), 1.0)
        rng = np.random.default_rng(5205)
        for _ in range(16):
            a = rng.uniform(0, math.tau); s = rng.uniform(0.35, 1.0)
            r = 0.15 + 0.7 * s * e
            img = add(img, hot(c, _star4(c, math.cos(a) * r, math.sin(a) * r, 0.04 * (1 - u) + 0.01, a), STAR, sig=2, a=0.9 * (1 - u)), 1.0)
    return img


FLOW = ("#ffffff", "#fffdf0", "#e8e0c0", "#6a6040")


# ===================================================================== wuxing flow (one-shot)
@fx("wuxing_flow", "五行相生", "nature", frames=24, fps=30, loop=False, w=384, h=384, seed=5206, anchor=(0.5, 0.5),
    tags=("干支", "五行", "連擊", "相生", "腳下", "可染色", "俯視"),
    desc="俯視的五行相生:腳下五顆小光珠排成五角形一顆顆亮起,一道光沿著相生的順序繞一圈把它們連起來,繞完一下閃光,五顆珠往外飛散成星點,一圈細環散開。顏色偏白,遊戲裡染上這一招的五行顏色")
def wuxing_flow(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    rr = 0.55
    pts = [(math.cos(-math.pi / 2 + i * math.tau / 5) * rr, math.sin(-math.pi / 2 + i * math.tau / 5) * rr) for i in range(5)]
    k = min(1.0, t / 0.55)
    fade = 1 - smooth(0.7, 1.0, t)
    img = add(img, hot(c, smooth(0.012, 0.0, np.abs(R - rr)) * smooth(0.0, 0.15, t), FLOW, sig=2, a=0.5 * fade), 1.0)
    for i, (px, py) in enumerate(pts):
        on = smooth(i * 0.1, i * 0.1 + 0.06, t)
        if t < 0.62:
            img = add(img, hot(c, smooth(0.06, 0.03, np.hypot(c.X - px, c.Y - py)), FLOW, sig=3, a=0.9 * on), 1.0)
    head = k * math.tau
    rel = (A + math.pi / 2) % math.tau
    trail = (rel <= head) * np.clip(1 - (head - rel) / 2.2, 0, 1)
    if t < 0.62:
        img = add(img, hot(c, smooth(0.022, 0.0, np.abs(R - rr)) * trail, FLOW, sig=3, a=1.0), 1.0)
    u = np.clip((t - 0.55) / 0.45, 0, 1)
    if u > 0:
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.35, 0.0, R) * (1 - smooth(0.0, 0.35, u))), 1.0)
        for (px, py) in pts:
            qx, qy = px * (1 + 0.6 * e), py * (1 + 0.6 * e)
            img = add(img, hot(c, smooth(0.045 * (1 - u) + 0.01, 0.0, np.hypot(c.X - qx, c.Y - qy)), FLOW, sig=3, a=1.0 * (1 - u)), 1.0)
        img = add(img, hot(c, smooth(0.02, 0.0, np.abs(R - (rr + 0.35 * e))) * (1 - u), FLOW, sig=3, a=0.8), 1.0)
    return img


CARD = ("#ffffff", "#fff6ff", "#e8d0ff", "#604878")


# ===================================================================== fate slash (one-shot)
@fx("fate_slash", "命運連斬", "arcane", frames=24, fps=30, loop=False, w=384, h=384, seed=5207, anchor=(0.5, 0.5),
    tags=("塔羅", "多段", "爆擊", "斬擊", "命中", "可染色", "俯視"),
    desc="俯視的塔羅多段爆擊:一張牌的光框在怪身上翻一下亮起,接著四道細斬光一道接一道斜斜劃過牌面,最後牌框碎成幾片光片往外飛,一下白閃。顏色偏白,遊戲裡染上淡紫金色")
def fate_slash(c, t, st):
    img = c.blank()
    X, Y, R = c.X, c.Y, c.R
    flip = abs(math.cos(min(1.0, t / 0.2) * math.pi * 0.5 + math.pi * 0.5)) if t < 0.2 else 1.0
    w, h = 0.32 * max(0.15, flip if t < 0.2 else 1.0), 0.5
    box = np.maximum(np.abs(X) - w, np.abs(Y) - h)
    if t < 0.62:
        a = smooth(0.0, 0.1, t) * (1 - smooth(0.5, 0.62, t))
        img = add(img, hot(c, smooth(0.018, 0.0, np.abs(box)), CARD, sig=3, a=0.95 * a), 1.0)
        img = add(img, layer(hexc("#e8d0ff"), smooth(0.0, -0.3, box) * 0.18 * a), 1.0)
        img = add(img, hot(c, smooth(0.012, 0.0, np.abs(np.maximum(np.abs(X) - w * 0.75, np.abs(Y) - h * 0.85))), CARD, sig=2, a=0.5 * a), 1.0)
    for k in range(4):
        t0 = 0.18 + k * 0.08
        if t0 <= t < t0 + 0.2:
            u = (t - t0) / 0.2
            ang = (0.6 if k % 2 == 0 else -0.6) + k * 0.15
            ca, sa = math.cos(ang), math.sin(ang)
            along = X * ca + Y * sa
            across = -X * sa + Y * ca + (k - 1.5) * 0.12
            head = -0.9 + 1.9 * ease_out(min(1.0, u * 1.6))
            line = smooth(0.02, 0.0, np.abs(across)) * smooth(head + 0.02, head - 0.6, along) * smooth(-0.95, -0.7, along)
            img = add(img, hot(c, line, CARD, sig=3, a=1.1 * (1 - smooth(0.6, 1.0, u))), 1.0)
    u = np.clip((t - 0.55) / 0.45, 0, 1)
    if u > 0:
        e = ease_out(u)
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.4, 0.0, R) * (1 - smooth(0.0, 0.3, u))), 1.0)
        rng = np.random.default_rng(5207)
        for _ in range(10):
            a = rng.uniform(0, math.tau); s = rng.uniform(0.4, 1.0)
            r = 0.2 + 0.6 * s * e
            px, py = math.cos(a) * r, math.sin(a) * r
            rot = a + 3 * u
            dx, dy = X - px, Y - py
            uu = dx * math.cos(rot) + dy * math.sin(rot); vv = -dx * math.sin(rot) + dy * math.cos(rot)
            shard = smooth(0.01, 0.0, np.maximum(np.abs(uu) - 0.06 * (1 - u), np.abs(vv) - 0.015))
            img = add(img, hot(c, shard, CARD, sig=2, a=0.9 * (1 - u)), 1.0)
    return img


GAIN = ("#ffffff", "#fffbe8", "#ffe8a0", "#806020")


# ===================================================================== relic gain (one-shot, side view)
@fx("relic_gain", "獲得遺物", "reward", frames=30, fps=30, loop=False, w=384, h=384, seed=5208, anchor=(0.5, 0.85),
    tags=("遺物", "獲得", "升級", "光柱", "獎勵", "可染色", "側視"),
    desc="拿到遺物的那一下:腳下一圈光環亮起,一道光柱從地面往上衝,柱子裡有一顆菱形寶石往上浮、轉著發亮,四周一顆顆小光點往上飄,最後光柱變細消失、寶石閃一下。顏色偏白偏金,遊戲裡染上遺物的稀有度色")
def relic_gain(c, t, st):
    img = c.blank()
    X, Y = c.X, c.Y
    base_y = -0.7
    rise = ease_out(min(1.0, t / 0.3))
    fade = 1 - smooth(0.7, 1.0, t)
    ell = np.hypot(X / 0.62, (Y - base_y) / 0.16)
    img = add(img, hot(c, smooth(0.06, 0.0, np.abs(ell - (0.6 + 0.4 * rise))), GAIN, sig=3, a=0.9 * fade), 1.0)
    top = base_y + 1.7 * rise
    wid = 0.09 * (1 - 0.6 * smooth(0.5, 1.0, t)) + 0.01
    col = smooth(wid, 0.0, np.abs(X)) * smooth(top + 0.05, top - 0.15, Y) * smooth(base_y - 0.05, base_y + 0.05, Y)
    img = add(img, hot(c, col, GAIN, sig=5, a=0.7 * fade), 1.0)
    gy = base_y + 0.35 + 0.55 * ease_out(min(1.0, t / 0.6))
    spin = math.cos(t * 12)
    gw = 0.16 * (0.35 + 0.65 * abs(spin))
    dd = np.abs(X) / max(gw, 1e-3) + np.abs(Y - gy) / 0.24
    img = over(img, layer(hexc("#fff4d0"), smooth(1.0, 0.92, dd) * smooth(0.0, 0.1, t) * fade))
    img = add(img, hot(c, smooth(0.08, 0.0, np.abs(dd - 1.0)), GAIN, sig=3, a=1.0 * fade), 1.0)
    if 0.55 < t < 0.8:
        k = 1 - abs(t - 0.67) / 0.13
        star = (np.abs(X) < 0.012) * smooth(0.45, 0.0, np.abs(Y - gy)) + (np.abs(Y - gy) < 0.012) * smooth(0.45, 0.0, np.abs(X))
        img = add(img, hot(c, star.astype(float), GAIN, sig=3, a=k), 1.0)
    rng = np.random.default_rng(5208)
    for _ in range(18):
        x0 = rng.uniform(-0.5, 0.5); off = rng.uniform(0, 0.6); sp = rng.uniform(0.8, 1.5)
        u = (t - off * 0.5) * sp
        if u <= 0 or u >= 1:
            continue
        y = base_y + 1.4 * u
        img = add(img, layer(hexc("#fff2c0"), smooth(0.02, 0.0, np.hypot(X - x0 * (1 - 0.3 * u), Y - y)) * (1 - u)), 1.0)
    return img


HEAL = ("#ffffff", "#f0fff4", "#a8f0c0", "#2a6a40")
SHLD = ("#ffffff", "#eef8ff", "#a8d8ff", "#2a5080")


# ===================================================================== heal rise (one-shot, side view)
@fx("heal_rise", "回復光點", "support", frames=24, fps=30, loop=False, w=384, h=384, seed=5209, anchor=(0.5, 0.8),
    tags=("治療", "回復", "補血", "十字", "側視"),
    desc="補血的那一下:腳下一圈淡綠光環往外散,幾個綠白色的小十字和光點從身上往上飄、慢慢變淡,身體周圍有一層柔柔的綠光一亮就退")
def heal_rise(c, t, st):
    img = c.blank()
    X, Y = c.X, c.Y
    base = -0.6
    fade = 1 - smooth(0.6, 1.0, t)
    e = ease_out(min(1.0, t / 0.5))
    ell = np.hypot(X / 0.6, (Y - base) / 0.15)
    img = add(img, hot(c, smooth(0.07, 0.0, np.abs(ell - (0.4 + 0.6 * e))) * (1 - smooth(0.3, 0.8, t)), HEAL, sig=3, a=0.9), 1.0)
    glow = smooth(0.55, 0.0, np.hypot(X / 0.7, (Y - 0.05) / 1.0)) * (1 - smooth(0.0, 0.45, t)) * smooth(0.0, 0.08, t)
    img = add(img, layer(hexc("#a8f0c0"), glow * 0.35), 1.0)
    rng = np.random.default_rng(5209)
    for k in range(9):
        x0 = rng.uniform(-0.45, 0.45); off = rng.uniform(0, 0.35); sp = rng.uniform(0.9, 1.3)
        u = (t - off) * sp / 0.8
        if u <= 0 or u >= 1:
            continue
        y = base + 0.2 + 1.3 * ease_out(u)
        s = 0.06 * (1.0 if k % 2 == 0 else 0.6)
        dx, dy = np.abs(X - x0), np.abs(Y - y)
        cross = np.maximum((dx < s * 0.3) * (dy < s), (dy < s * 0.3) * (dx < s)).astype(float)
        img = add(img, hot(c, cross, HEAL, sig=2, a=1.0 * (1 - u)), 1.0)
    for _ in range(14):
        x0 = rng.uniform(-0.55, 0.55); off = rng.uniform(0, 0.5)
        u = (t - off) / 0.6
        if u <= 0 or u >= 1:
            continue
        y = base + 1.4 * u
        img = add(img, layer(hexc("#e0ffe8"), smooth(0.018, 0.0, np.hypot(X - x0, Y - y)) * (1 - u)), 1.0)
    return img * fade if False else img


# ===================================================================== shield up (one-shot)
@fx("shield_up", "護盾展開", "support", frames=24, fps=30, loop=False, w=384, h=384, seed=5210, anchor=(0.5, 0.5),
    tags=("護盾", "防禦", "六角", "泡泡", "可染色"),
    desc="得到護盾的那一下:一顆淡藍的泡泡從身上張開,表面浮出一格格六角形的光紋由下往上掃過,邊緣亮一圈,最後六角紋淡掉、只留一層薄薄的泡泡邊慢慢消失")
def shield_up(c, t, st):
    img = c.blank()
    X, Y, R = c.X, c.Y, c.R
    e = ease_out(min(1.0, t / 0.25))
    r = 0.35 + 0.5 * e
    fade = 1 - smooth(0.55, 1.0, t)
    inside = smooth(r, r - 0.02, R)
    rim = smooth(0.03, 0.0, np.abs(R - r))
    img = add(img, layer(hexc("#a8d8ff"), inside * (0.12 + 0.25 * smooth(r * 0.3, r, R)) * fade), 1.0)
    img = add(img, hot(c, rim, SHLD, sig=4, a=1.0 * fade), 1.0)
    s = 0.12
    q = X / (s * 1.5)
    rr = Y / (s * math.sqrt(3)) - 0.5 * np.round(q) % 1
    hx = np.abs(q - np.round(q)) * 1.5
    hy = np.abs(Y / (s * math.sqrt(3)) - np.round(Y / (s * math.sqrt(3)) - 0.5 * (np.round(q) % 2)) - 0.5 * (np.round(q) % 2))
    edge = np.maximum(hx * 0.0 + np.abs(hy) * 2, hx * 1.1 + np.abs(hy)) 
    grid = smooth(0.08, 0.0, np.abs(edge - 0.95))
    sweep = smooth(0.22, 0.0, np.abs(Y - (-r + 2 * r * min(1.0, t / 0.55))))
    img = add(img, hot(c, grid * inside * (0.25 + sweep) * (1 - smooth(0.4, 0.8, t)), SHLD, sig=2, a=0.9), 1.0)
    if t < 0.2:
        img = add(img, layer(hexc("#ffffff") * 1.2, smooth(0.4, 0.0, R) * (1 - t / 0.2)), 1.0)
    return img


READY = ("#ffffff", "#fff8e8", "#ffd080", "#804010")


# ===================================================================== ult ready (one-shot, side view)
@fx("ult_ready", "大招就緒", "ultimate", frames=24, fps=30, loop=False, w=384, h=384, seed=5211, anchor=(0.5, 0.8),
    tags=("大招", "能量", "就緒", "光環", "提示", "側視", "可染色"),
    desc="能量集滿、可以放大招的那一下:腳下一圈金光往外一震,身體四周一道道細光條往上竄、像火苗一樣抖動,頭頂閃一下十字星,最後光條往上散成光點。顏色偏金,遊戲裡可染上流派色")
def ult_ready(c, t, st):
    img = c.blank()
    X, Y = c.X, c.Y
    base = -0.6
    e = ease_out(min(1.0, t / 0.35))
    fade = 1 - smooth(0.6, 1.0, t)
    ell = np.hypot(X / 0.62, (Y - base) / 0.16)
    img = add(img, hot(c, smooth(0.08, 0.0, np.abs(ell - (0.3 + 0.75 * e))) * (1 - smooth(0.3, 0.75, t)), READY, sig=4, a=1.0), 1.0)
    img = add(img, hot(c, smooth(0.05, 0.0, np.abs(ell - 0.55)) * fade, READY, sig=3, a=0.6), 1.0)
    rng = np.random.default_rng(5211)
    for k in range(12):
        a = k / 12 * math.tau + rng.uniform(-0.2, 0.2)
        x0 = math.cos(a) * 0.38
        front = math.sin(a) > 0
        h = rng.uniform(0.6, 1.1) * e
        y0 = base + (0.05 if front else -0.02)
        wob = 0.025 * np.sin(Y * 18 + t * 40 + k)
        streak = smooth(0.018, 0.0, np.abs(X - x0 - wob)) * smooth(y0 - 0.02, y0 + 0.08, Y) * smooth(y0 + h + 0.05, y0 + h - 0.25, Y)
        img = add(img, hot(c, streak, READY, sig=3, a=(0.9 if front else 0.55) * fade), 1.0)
    if 0.3 < t < 0.6:
        k = 1 - abs(t - 0.42) / 0.18
        sy = base + 1.25
        star = smooth(0.012, 0.0, np.abs(X)) * smooth(0.3, 0.0, np.abs(Y - sy)) + smooth(0.012, 0.0, np.abs(Y - sy)) * smooth(0.3, 0.0, np.abs(X))
        img = add(img, hot(c, star, READY, sig=3, a=k), 1.0)
    for _ in range(16):
        x0 = rng.uniform(-0.5, 0.5); off = rng.uniform(0.2, 0.6)
        u = (t - off) / 0.4
        if u <= 0 or u >= 1:
            continue
        y = base + 0.6 + 0.9 * u
        img = add(img, layer(hexc("#fff0c0"), smooth(0.018, 0.0, np.hypot(X - x0, Y - y)) * (1 - u)), 1.0)
    return img


ARRIVE = ("#ffffff", "#eefcff", "#a0e8ff", "#205070")


# ===================================================================== arrive (one-shot, side view)
@fx("arrive_warp", "進房傳送光", "arcane", frames=20, fps=30, loop=False, w=384, h=384, seed=5212, anchor=(0.5, 0.8),
    tags=("傳送", "進場", "出現", "光柱", "側視", "可染色"),
    desc="走進新房間時:幾道細光從上方落下、往角色身上收攏,腳下一圈淡藍光環縮小又彈開,最後一陣小光點往外散。很短(0.6 秒),用在角色出現或傳送到的位置")
def arrive_warp(c, t, st):
    img = c.blank()
    X, Y = c.X, c.Y
    base = -0.6
    fade = 1 - smooth(0.6, 1.0, t)
    rng = np.random.default_rng(5212)
    k = min(1.0, t / 0.4)
    for i in range(7):
        x0 = rng.uniform(-0.45, 0.45)
        x = x0 * (1 - ease_out(k))
        head = 1.0 - 1.6 * ease_out(k)
        line = smooth(0.016, 0.0, np.abs(X - x)) * smooth(head - 0.02, head + 0.05, Y) * smooth(head + 0.6, head + 0.1, Y)
        img = add(img, hot(c, line, ARRIVE, sig=3, a=0.9 * (1 - smooth(0.35, 0.5, t))), 1.0)
    r = 0.7 - 0.5 * ease_out(k) + 0.6 * ease_out(np.clip((t - 0.4) / 0.6, 0, 1))
    ell = np.hypot(X / 0.62, (Y - base) / 0.16)
    img = add(img, hot(c, smooth(0.07, 0.0, np.abs(ell - r)), ARRIVE, sig=3, a=0.9 * fade), 1.0)
    if 0.35 < t < 0.6:
        q = 1 - abs(t - 0.45) / 0.15
        img = add(img, layer(hexc("#ffffff") * 1.2, smooth(0.5, 0.0, np.hypot(X / 0.4, (Y - base - 0.45) / 0.7)) * q), 1.0)
    u = np.clip((t - 0.42) / 0.58, 0, 1)
    if u > 0:
        for _ in range(14):
            a = rng.uniform(0, math.tau); s = rng.uniform(0.4, 1.0)
            px = math.cos(a) * 0.65 * s * ease_out(u); py = base + 0.2 + math.sin(a) * 0.35 * s * ease_out(u) + 0.3 * u
            img = add(img, layer(hexc("#e0f8ff"), smooth(0.018, 0.0, np.hypot(X - px, Y - py)) * (1 - u)), 1.0)
    return img
