"""Seventeenth batch: status ailments (loops that sit on a character).

burn, freeze encase, sleep, charm, confusion, silence, slow, curse.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, splat, blur
from fxkit import flash, ring, radial_rays
from registry import fx
from sprites import Canvas
from effects_sixteen import _flame, _loop_noise


def _cyc(i, n, t, speed=1.0):
    """Phase 0..1 of the i-th of n staggered looping items."""
    return (t * speed + i / n) % 1.0


def _seg_path(cv, pts, x, y, s, ang, width, col, alpha=1.0):
    ca, sa = math.cos(ang), math.sin(ang)
    out = [(x + (u * ca - v * sa) * s, y + (u * sa + v * ca) * s) for u, v in pts]
    cv.polyline(out, width, col, alpha)


Z_PTS = [(-0.5, 0.5), (0.5, 0.5), (-0.5, -0.5), (0.5, -0.5)]
Q_PTS = [(-0.45, 0.45)] + [(0.45 * math.cos(a), 0.3 + 0.45 * math.sin(a)) for a in np.linspace(math.pi * 0.95, -math.pi * 0.45, 12)] + [(0.0, -0.25), (0.0, -0.45)]


# ================================================================ burn
@fx("burn_status", "燃燒狀態", "status", frames=24, fps=24, loop=True, w=256, h=288, seed=1901,
    tags=("狀態", "燃燒", "火", "持續傷害"), anchor=(0.5, 0.85),
    desc="角色身上冒出三簇小火苗輪流竄高，火星一路往上飄，底下一圈暗紅熱氣，可以一直循環當作燃燒中的持續傷害。")
def burn_status(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.7
    heat = smooth(0.9, 0.2, np.hypot(c.X / 0.75, (c.Y - gy) / 0.3))
    img = over(img, layer(hexc("#ff4a1a"), heat * 0.28))
    cols = [(0.0, "#c8280e"), (0.25, "#ff7a1a"), (0.55, "#ffd23a"), (0.8, "#fff6d0")]
    for i, (cx, h) in enumerate([(-0.35, 0.75), (0.0, 1.05), (0.33, 0.8)]):
        ph = 0.85 + 0.15 * math.sin((t + i * 0.37) * TAU)
        fl, _ = _flame(c, (t + i * 0.31) % 1, cx, gy, h * ph, 0.22, c.seed + i, cols)
        img = over(img, fl)
    rng = np.random.default_rng(c.seed)
    for i in range(14):
        p = _cyc(i, 14, t, 1)
        x0 = rng.uniform(-0.45, 0.45)
        x = x0 + 0.08 * math.sin(p * TAU * 1.5 + i)
        y = gy + 0.3 + p * 1.5
        splat(img, c, x, y, 0.018 * (1 - p * 0.6), hexc("#ffb03a"), a=(1 - p) * smooth(0, 0.1, p), core=hexc("#fff2c0"))
    return bloom(img, (2, 6, 14), 0.35, 0.8)


# ================================================================ freeze encase
@fx("freeze_encase", "冰封", "status", frames=32, fps=30, w=288, h=320, seed=1902,
    tags=("狀態", "冰凍", "冰封", "定身"), anchor=(0.5, 0.88),
    desc="地上先結一圈白霜，接著一根根冰晶從腳邊往上長，合成一座藍色冰柱把角色封住，表面一道亮光掃過，最後閃幾顆冰星。")
def freeze_encase(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.78
    fr = smooth(0.0, 0.25, t)
    frost = smooth(0.9 * fr, 0.6 * fr, np.hypot(c.X, (c.Y - gy) / 0.22)) * (fr > 0.01)
    img = over(img, layer(hexc("#e6f6ff"), frost * 0.8))
    cv = Canvas(c)
    rng = np.random.default_rng(c.seed)
    shards = [(-0.42, 0.55, 0.35), (0.42, 0.6, -0.3), (-0.22, 0.95, 0.15), (0.24, 0.9, -0.12), (0.0, 1.25, 0.0),
              (-0.55, 0.35, 0.6), (0.56, 0.38, -0.55)]
    order = sorted(range(len(shards)), key=lambda k: shards[k][1])
    for rank, k in enumerate(order):
        x, L, a = shards[k]
        g = ease_out(smooth(0.1 + rank * 0.05, 0.3 + rank * 0.05, t), 3)
        if g <= 0.01:
            continue
        Lg = L * g
        pts = [(-0.2, 0), (0.2, 0), (0.12, 0.8), (0, 1.0), (-0.12, 0.8)]
        pts = [(u * 0.9, v) for u, v in pts]
        ca, sa = math.cos(a), math.sin(a)
        poly = [(x + (u * Lg * 0.55) * ca - (v * Lg) * sa, gy + (u * Lg * 0.55) * sa + (v * Lg) * ca) for u, v in pts]
        cv.sprite([((px - x) / 0.5, (py - gy) / 0.5) for px, py in poly], x, gy, 0.5, 0,
                  fill="#8fd8ff", line="#2a6fb8", hi="#e8f8ff", lw=0.06,
                  shine=(t - 0.55) * 4 - 1 if t > 0.5 else None)
    img = over(img, cv.layer())
    for i in range(6):
        q = smooth(0.6 + i * 0.05, 0.75 + i * 0.05, t) * (1 - smooth(0.85 + i * 0.02, 1.0, t))
        if q > 0.01:
            x, y = rng.uniform(-0.5, 0.5), gy + rng.uniform(0.3, 1.2)
            cv2 = Canvas(c)
            cv2.sprite("star4", x, y, 0.09 * q, 0.3, fill="#ffffff", line="#9fdcff", lw=0.12)
            img = over(img, cv2.layer())
    img = over(img, flash(c, 0.6 * smooth(0.3, 0.45, t) * (1 - smooth(0.45, 0.6, t)) + 0.01, "#dff4ff", 0.6, 0, gy + 0.5))
    return bloom(img, (2, 6, 14), 0.3, 0.85)


# ================================================================ sleep
@fx("sleep_zzz", "睡眠", "status", frames=36, fps=20, loop=True, w=224, h=256, seed=1903,
    tags=("狀態", "睡眠", "催眠", "Zzz"), anchor=(0.3, 0.85),
    desc="頭頂冒出一個個藍紫色的 Z 字，從小變大一邊左右搖擺一邊往右上飄走，旁邊還有小泡泡，一直循環表示睡著了。")
def sleep_zzz(c, t, st):
    img = c.blank()
    cv = Canvas(c)
    n = 3
    for i in range(n):
        p = _cyc(i, n, t)
        x = -0.45 + p * 0.85 + 0.08 * math.sin(p * TAU)
        y = -c.ar * 0.6 + p * c.ar * 1.35
        s = 0.1 + 0.18 * ease_out(p, 2)
        a = smooth(0, 0.15, p) * (1 - smooth(0.75, 1.0, p))
        ang = 0.25 * math.sin(p * TAU + i)
        _seg_path(cv, Z_PTS, x, y, s, ang, 0.075 * s / 0.2 + 0.03, "#3a2f8a", a)
        _seg_path(cv, Z_PTS, x, y, s, ang, 0.04 * s / 0.2 + 0.015, "#bfb8ff", a)
    for i in range(4):
        p = _cyc(i, 4, t, 1)
        x = -0.55 + 0.25 * i + 0.05 * math.sin(p * 9)
        y = -c.ar * 0.7 + p * c.ar * 1.0
        cv.ellipse(x, y, 0.025 + 0.02 * p, line="#c8d6ff", width=0.012, alpha=(1 - p) * smooth(0, 0.15, p))
    img = over(img, cv.layer())
    return img


# ================================================================ charm
@fx("charm_hearts", "魅惑", "status", frames=36, fps=24, loop=True, w=288, h=224, seed=1904,
    tags=("狀態", "魅惑", "愛心", "混亂"), anchor=(0.5, 0.75),
    desc="頭上一圈粉紅愛心像光環一樣斜斜繞著轉，前面的大、後面的小，中間一團淡粉紅的心形霧氣一跳一跳，表示被迷住了。")
def charm_hearts(c, t, st):
    img = c.blank()
    beat = 0.5 + 0.5 * math.sin(t * TAU * 3)
    haze = smooth(0.55, 0.0, np.hypot(c.X / 0.9, (c.Y + 0.05) / 0.35))
    img = over(img, layer(hexc("#ff8ac8"), haze * (0.15 + 0.12 * beat)))
    items = []
    n = 5
    for i in range(n):
        a = (t + i / n) * TAU
        x, y, z = 0.62 * math.cos(a), 0.16 * math.sin(a), math.sin(a)
        items.append((z, x, y))
    for z, x, y in sorted(items):
        cv = Canvas(c)
        s = 0.17 + 0.07 * (-z)
        cv.sprite("heart", x, y - 0.0, s * (1 + 0.1 * beat), 0, fill="#ff5fa8" if z < 0 else "#e04a92",
                  line="#8a1450", hi="#ffd0e8", lw=0.14, alpha=0.65 + 0.35 * (-z * 0.5 + 0.5))
        img = over(img, cv.layer())
    return bloom(img, (2, 6), 0.25, 0.85)


# ================================================================ confusion
@fx("confusion_swirl", "混亂", "status", frames=32, fps=24, loop=True, w=256, h=224, seed=1905,
    tags=("狀態", "混亂", "暈眩", "問號"), anchor=(0.5, 0.8),
    desc="頭頂一個彩色螺旋不停打轉，三個黃色問號繞著它晃來晃去、忽大忽小，表示角色混亂、搞不清楚方向。")
def confusion_swirl(c, t, st):
    img = c.blank()
    X, Y = c.X, (c.Y + 0.05) / 0.45
    R = np.hypot(X, Y)
    ang = np.arctan2(Y, X)
    spiral = np.sin(ang * 1 - R * 22 + t * TAU * 2)
    m = smooth(0.4, 0.8, spiral) * smooth(0.55, 0.45, R) * smooth(0.02, 0.06, R)
    hue = R * 8 - t * TAU
    rgb = np.stack([0.6 + 0.4 * np.sin(hue), 0.6 + 0.4 * np.sin(hue + 2.1), 0.6 + 0.4 * np.sin(hue + 4.2)], -1).astype(np.float32)
    img = over(img, layer(rgb, m * 0.9))
    for i in range(3):
        a = (t + i / 3) * TAU
        x, y = 0.68 * math.cos(a), 0.2 * math.sin(a) + 0.05
        s = 0.19 * (1 + 0.2 * math.sin(t * TAU * 2 + i * 2))
        cv = Canvas(c)
        tilt = 0.3 * math.sin(t * TAU * 2 + i)
        _seg_path(cv, Q_PTS[:-1], x, y, s, tilt, 0.07, "#6a4a00")
        _seg_path(cv, Q_PTS[:-1], x, y, s, tilt, 0.035, "#ffd23a")
        dx, dy = Q_PTS[-1]
        ca, sa = math.cos(tilt), math.sin(tilt)
        cv.ellipse(x + (dx * ca - dy * sa) * s, y + (dx * sa + dy * ca) * s - 0.03, 0.03, fill="#ffd23a", line="#6a4a00", width=0.015)
        img = over(img, cv.layer())
    return img


# ================================================================ silence
@fx("silence_seal", "沉默封印", "status", frames=32, fps=24, loop=True, w=256, h=256, seed=1906,
    tags=("狀態", "沉默", "封印", "禁止施法"), anchor=(0.5, 0.7),
    desc="角色面前浮著一圈慢慢轉的紫色符文環，中間是一個被打叉的對話框，外圈一閃一閃，表示被封住不能施法。")
def silence_seal(c, t, st):
    img = c.blank()
    pulse = 0.5 + 0.5 * math.sin(t * TAU * 2)
    ang = np.arctan2(c.Y, c.X) + t * TAU
    ticks = (np.sin(ang * 12) > 0.3) * 1.0
    m = ring(c, 0.68, 0.03, 0.6) + ring(c, 0.58, 0.015, 0.6) * ticks
    img = over(img, layer(hexc("#b05aff"), np.clip(m, 0, 1) * (0.7 + 0.3 * pulse)))
    img = over(img, layer(hexc("#5a1a9a"), smooth(0.6, 0.2, c.R) * 0.3))
    cv = Canvas(c)
    bub = [(math.cos(a) * 0.85, math.sin(a) * 0.62 + 0.1) for a in np.linspace(0, TAU, 28, endpoint=False)]
    bub = bub[:20] + [(-0.45, -0.7)] + bub[21:]
    cv.sprite(bub, 0, 0.0, 0.42, 0, fill="#ffffff", line="#3a1a6a", lw=0.1)
    k = 0.22
    cv.line(-k, -k + 0.04, k, k + 0.04, 0.07, "#e02a4a")
    cv.line(-k, k + 0.04, k, -k + 0.04, 0.07, "#e02a4a")
    img = over(img, cv.layer())
    return bloom(img, (2, 6), 0.3, 0.85)


# ================================================================ slow
@fx("slow_clock", "緩速", "status", frames=48, fps=24, loop=True, w=256, h=288, seed=1907,
    tags=("狀態", "緩速", "時間", "減速"), anchor=(0.5, 0.75),
    desc="角色背後浮出半透明的藍色時鐘，指針慢慢轉一圈，外圈一節節的刻度在閃，下面掉落細細的沙粒，表示動作被拖慢。")
def slow_clock(c, t, st):
    from shine import hot, shock, glint, light_dots
    from fxkit import stroke_mask
    from core import add
    TIME = ("#ffffff", "#bfe8ff", "#3a9aff", "#14206a")
    img = c.blank()
    cy = 0.08
    R = np.hypot(c.X, c.Y - cy)
    ang = np.arctan2(c.Y - cy, c.X)
    # deep blue face with a slow shimmer
    sh = 0.5 + 0.5 * np.cos(ang * 2 - t * TAU)
    img = over(img, layer(hexc("#0e2a6a"), smooth(0.62, 0.5, R) * (0.35 + 0.1 * sh)))
    # ripples of slowed time spreading out (seamless: two staggered rings)
    for k in range(2):
        q = (t * 2 + k * 0.5) % 1.0
        img = add(img, shock(c, 0, cy, 0.62 + 0.35 * q, 0.01, TIME, a=(1 - q) * 0.7, sig=4), 1.0)
    # rim and an inner gear ring that turns one tooth per loop
    img = add(img, hot(c, smooth(0.02, 0.0, np.abs(R - 0.6)), TIME, sig=6, a=1.0), 1.0)
    teeth = 24
    gear = smooth(0.012, 0.0, np.abs(R - 0.36)) + smooth(0.6, 0.9, np.cos((ang - t * TAU / teeth) * teeth)) * \
        smooth(0.33, 0.35, R) * smooth(0.41, 0.39, R)
    img = add(img, hot(c, np.clip(gear, 0, 1), ("#e8f6ff", "#7ac8ff", "#2a6ad8", "#0a1a5a"), sig=3, a=0.55), 1.0)
    # 12 ticks lighting up in turn
    lit = (t * 12) % 12
    for i in range(12):
        a0 = math.pi / 2 - i * TAU / 12
        on = max(0.0, 1 - ((lit - i) % 12) / 3.0)
        x0, y0, x1, y1 = 0.47 * math.cos(a0), cy + 0.47 * math.sin(a0), 0.55 * math.cos(a0), cy + 0.55 * math.sin(a0)
        m = stroke_mask(c, [([(x0, y0), (x1, y1)], 1.0)], 0.018 if i % 3 else 0.03)
        img = add(img, hot(c, m, TIME, sig=3, a=0.45 + 0.55 * on), 1.0)
        if on > 0.9:
            img = add(img, glint(c, x1, y1, 0.14, "#ffffff", a=on, rot=0.3), 1.0)
    # glowing hands
    a1 = math.pi / 2 - t * TAU
    a2 = math.pi / 2 - t * TAU / 12 - 1.0
    hm = stroke_mask(c, [([(0, cy), (0.44 * math.cos(a1), cy + 0.44 * math.sin(a1))], 1.0),
                         ([(0, cy), (0.3 * math.cos(a2), cy + 0.3 * math.sin(a2))], 1.6)], 0.028)
    img = add(img, hot(c, hm, TIME, sig=5, a=1.0), 1.0)
    cv = Canvas(c)
    cv.ellipse(0, cy, 0.05, fill="#ffffff", line="#3a7ac8", width=0.02)
    img = over(img, cv.layer())
    light_dots(img, c, [(0.44 * math.cos(a1), cy + 0.44 * math.sin(a1), 0.018)], "#9ad8ff")
    # glowing sand falling slowly below the clock
    rng = np.random.default_rng(c.seed)
    for i in range(20):
        p = _cyc(i, 20, t, 2)
        x = rng.uniform(-0.4, 0.4)
        light_dots(img, c, [(x, cy - 0.6 - p * 0.55, 0.008 + 0.005 * (i % 3))], "#9ad8ff",
                   a=(1 - p) * smooth(0, 0.1, p))
    return img


# ================================================================ curse
@fx("curse_mark", "詛咒印記", "status", frames=36, fps=24, loop=True, w=256, h=288, seed=1908,
    tags=("狀態", "詛咒", "暗", "印記"), anchor=(0.5, 0.75),
    desc="角色頭上浮著一個暗紫色的骷髏符印，跟心跳一樣一縮一脹，周圍冒出黑紫色的煙絲往上飄，表示中了詛咒。")
def curse_mark(c, t, st):
    from shine import hot, shock, glint, light_dots
    from fxkit import stroke_mask
    from core import add
    img = c.blank()
    beat = max(0.0, math.sin(t * TAU * 2)) ** 3
    cy = 0.2
    R = np.hypot(c.X, (c.Y - cy) * 0.8)
    # dark miasma pool behind the sigil
    n = _loop_noise(c, 2.2, t, c.seed, X=c.X * 1.2, Y=c.Y * 1.2, speed=1.0)
    img = over(img, layer(hexc("#1a0628"), smooth(0.85, 0.2, R) * (0.35 + 0.35 * n)))
    # sinuous smoke tendrils curling upward (loop seamlessly)
    paths = []
    for i in range(7):
        ph = (t + i / 7) % 1.0
        x0 = (i / 6 - 0.5) * 0.5
        pts = []
        for k in range(16):
            u = k / 15
            y = cy + 0.1 + u * 0.75 + ph * 0.2
            x = x0 * (1 + u * 1.4) + 0.1 * u * math.sin(u * 7 - ph * TAU * 2 + i * 1.7)
            pts.append((x, y))
        paths.append((pts, 1.0 - 0.5 * ph))
    tm = stroke_mask(c, paths, 0.02)
    fade = smooth(cy + 0.95, cy + 0.35, c.Y) * smooth(cy + 0.1, cy + 0.3, c.Y)
    img = add(img, hot(c, tm * fade, ("#ff9aff", "#b03aff", "#5a0a9a", "#20042e"), sig=6, a=0.75, hdr=1.0,
                       core_m=0.35), 1.0)
    # pulsing aura and rune ring
    s = 0.36 * (1 + 0.12 * beat)
    img = add(img, layer(hexc("#b04aff"), smooth(s * 1.7, s * 0.3, R) * (0.25 + 0.35 * beat)), 1.0)
    rr = s * 1.45
    R = np.hypot(c.X, c.Y - cy)
    ang = np.arctan2(c.Y - cy, c.X)
    tick = (0.5 + 0.5 * np.cos(ang * 12 + t * TAU)) ** 8
    ringm = smooth(0.012, 0.0, np.abs(R - rr)) + smooth(0.03, 0.0, np.abs(R - rr - 0.03)) * tick
    img = add(img, hot(c, np.clip(ringm, 0, 1), ("#ffd0ff", "#c04aff", "#5a0a9a"), sig=5,
                       a=0.6 + 0.4 * beat, hdr=1.0), 1.0)
    cv = Canvas(c)
    skull = [(math.cos(a) * 0.8, math.sin(a) * 0.7 + 0.15) for a in np.linspace(math.pi * 1.25, -math.pi * 0.25, 20)]
    skull += [(0.45, -0.45), (0.45, -0.75), (-0.45, -0.75), (-0.45, -0.45)]
    cv.sprite(skull, 0, cy, s, 0, fill="#e9d8ff", line="#3a0a5a", lw=0.1)
    for ex in (-0.3, 0.3):
        cv.ellipse(ex * s, cy + 0.08 * s, 0.2 * s, fill="#3a0a5a")
    cv.sprite([(0, 0.15), (0.12, -0.12), (-0.12, -0.12)], 0, cy - 0.22 * s, s, 0, fill="#3a0a5a", line="#3a0a5a", lw=0.1)
    img = over(img, cv.layer())
    # glowing eyes
    for ex in (-0.3, 0.3):
        light_dots(img, c, [(ex * s, cy + 0.08 * s, 0.03 + 0.015 * beat)], "#ff3aff", "#ffe0ff", a=0.7 + 0.3 * beat)
    if beat > 0.3:
        img = add(img, glint(c, 0.3 * s, cy + 0.08 * s, 0.12 * beat, "#ffc0ff", a=beat, rot=0.4), 1.0)
    # drifting cursed embers (loop)
    rng = np.random.default_rng(c.seed)
    pts = []
    for i in range(18):
        p = _cyc(i, 18, t, 1)
        x = rng.uniform(-0.45, 0.45) + 0.05 * math.sin(p * TAU + i)
        pts.append((x, cy - 0.45 + p * 1.0, 0.012 * (1 - p * 0.6)))
    for (x, y, r), i in zip(pts, range(18)):
        p = _cyc(i, 18, t, 1)
        light_dots(img, c, [(x, y, r)], "#c04aff", "#ffd0ff", a=smooth(0, 0.15, p) * (1 - p))
    return img