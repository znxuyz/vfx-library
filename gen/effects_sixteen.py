"""Sixteenth batch: nature and scene ambience (mostly loops).

campfire, wall torch, fog drift, aurora, dust motes, falling leaves,
wind gust, god rays.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat, blur, add
from fxkit import flash, Particles, draw_sparks, ring
from registry import fx
from sprites import Canvas


def _loop_noise(c, s, t, seed, X=None, Y=None, speed=1.0):
    """Noise that loops over t in 0..1 (cross-fade of two offset samples)."""
    a = c.noise(s, 0, -t * speed, seed, X=X, Y=Y)
    b = c.noise(s, 0, -(t - 1) * speed, seed, X=X, Y=Y)
    return a * (1 - t) + b * t


def _flame(c, t, cx, base, h, w, seed, cols, flick=1.0):
    Y = c.Y - base
    X = c.X - cx
    hn = np.clip(Y / h, 0, 1.2)
    width = w * np.clip(1 - hn, 0, 1) ** 0.8 * (0.6 + 0.4 * np.sin(np.clip(hn, 0, 1) * math.pi + 0.6))
    sway = 0.05 * h * np.sin(hn * 5 - t * TAU * 2) * hn
    n = _loop_noise(c, 4.0, t, seed, X=X * 2.2, Y=Y * 1.4, speed=3.0)
    v = 1 - np.abs(X - sway) / np.maximum(width, 1e-3) + (n - 0.5) * 1.1 * flick * hn - hn * 0.35
    v = np.where((Y > -0.02 * h) & (hn < 0.98), v, -2)
    return toon(v, cols), v


# ==================================================================== campfire
@fx("campfire", "營火", "fire", frames=32, fps=20, loop=True, w=256, h=320, seed=1801,
    tags=("火", "場景", "營火", "溫暖", "循環"),
    desc="交叉堆疊的木柴上燒著一團營火，火舌忽高忽低，火星往上飄，地上有一圈暖光，原地循環，適合營地或休息點。",
    anchor=(0.5, 0.88))
def campfire(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.76
    img = over(img, layer(hexc("#ff9a3a"), smooth(0.85, 0.0, np.hypot(c.X, (c.Y - gy) / 0.45))
                          * (0.22 + 0.04 * math.sin(t * TAU * 3))))
    cv = Canvas(c)
    for ang, dx in ((0.35, -0.05), (-0.35, 0.05), (0.1, 0.0)):
        cv.sprite("rect", dx, gy + 0.05, 0.32, ang=ang, sy=0.22, fill="#8a5a2a", line="#3a200a", lw=0.05)
    for x in (-0.3, -0.18, 0.18, 0.3, 0.0):
        cv.ellipse(x, gy - 0.02, 0.07, fill="#7a7a86", line="#3a3a46", width=0.015, sy=0.7)
    img = over(img, cv.layer())
    fl, _ = _flame(c, t, 0, gy + 0.06, 0.95, 0.4, c.seed,
                   [(0.0, "#d8381a"), (0.3, "#ff8a2a"), (0.6, "#ffd04a"), (0.85, "#fff6c8")])
    img = over(img, fl)
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(-0.2, 0.2), r.uniform(0, 1), r.uniform(0.008, 0.016), r.uniform(0, TAU)) for _ in range(14)]
    for x0, ph, s, w in st["p"]:
        u = (t + ph) % 1
        x = x0 + 0.08 * math.sin(u * 6 + w)
        y = gy + 0.4 + u * 1.1
        splat(img, c, x, y, s * (1 - u * 0.5), hexc("#ffb03a"), 1 - u, soft=0.3, core=hexc("#fff6c8"))
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ====================================================================== torch
@fx("wall_torch", "牆上火把", "fire", frames=24, fps=20, loop=True, w=160, h=288, seed=1802,
    tags=("火", "場景", "火把", "地下城", "循環"),
    desc="一支木柄火把上面頂著細長的火焰，火焰搖曳時周圍的光暈跟著忽明忽暗，原地循環，適合地下城牆面或走廊照明。",
    anchor=(0.5, 0.9))
def wall_torch(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.82
    top = gy + 0.95
    glow = 0.25 + 0.06 * math.sin(t * TAU * 3) + 0.03 * math.sin(t * TAU * 7)
    img = over(img, layer(hexc("#ffa040"), smooth(1.0, 0.0, np.hypot(c.X, c.Y - top - 0.3)) * glow))
    cv = Canvas(c)
    cv.sprite([(-0.12, -1), (0.12, -1), (0.2, 1), (-0.2, 1)], 0, gy + 0.45, 0.5, fill="#7a4a1a", line="#2a1404",
              lw=0.04)
    cv.sprite("rect", 0, top - 0.02, 0.16, sy=0.4, fill="#5a5a66", line="#1a1a26", lw=0.06)
    img = over(img, cv.layer())
    fl, _ = _flame(c, t, 0, top + 0.02, 0.9, 0.2, c.seed,
                   [(0.0, "#d8381a"), (0.3, "#ff8a2a"), (0.6, "#ffd04a"), (0.85, "#fff6c8")])
    img = over(img, fl)
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ===================================================================== fog drift
@fx("fog_drift", "飄霧", "ambient", frames=48, fps=20, loop=True, w=480, h=224, seed=1803,
    tags=("場景", "霧", "氛圍", "神祕", "循環"),
    desc="一層低低的白霧由左往右慢慢飄過，霧團有濃有淡，上下邊緣柔柔地淡出，可以首尾相接重複播放，適合森林、墓地或沼澤。",
    anchor=(0.5, 0.7))
def fog_drift(c, t, st):
    img = c.blank()
    na = c.noise(0.9, 0, 0, c.seed, X=c.X - t * 0.8, Y=c.Y * 2.6)
    nb = c.noise(0.9, 0, 0, c.seed, X=c.X - (t - 1) * 0.8, Y=c.Y * 2.6)
    ma = c.noise(3.0, 0, 0, c.seed + 1, X=c.X - t * 1.2, Y=c.Y * 2.0)
    mb = c.noise(3.0, 0, 0, c.seed + 1, X=c.X - (t - 1) * 1.2, Y=c.Y * 2.0)
    n = blur((na * (1 - t) + nb * t) * 0.8 + (ma * (1 - t) + mb * t) * 0.2, 7)
    band = smooth(0.4, 0.02, np.abs(c.Y + 0.02))
    hz = smooth(1.0, 0.6, np.abs(c.X))
    d = smooth(0.28, 0.7, n)
    img = over(img, layer(hexc("#dfe6f0"), d * band * hz * 0.6))
    img = over(img, layer(hexc("#ffffff"), smooth(0.6, 0.85, n) * band * hz * 0.5))
    return img


# ======================================================================= aurora
@fx("aurora", "極光", "ambient", frames=48, fps=20, loop=True, w=480, h=288, seed=1804,
    tags=("場景", "極光", "夜空", "氛圍", "循環"),
    desc="夜空中一道綠紫色的極光簾幕緩緩波動，光簾底部亮、往上漸淡，有細細的直條紋理，原地循環，適合雪地或夜晚的天空。")
def aurora(c, t, st):
    img = c.blank()
    ph = t * TAU
    curve = 0.12 * np.sin(c.X * 2.5 + ph) + 0.06 * np.sin(c.X * 5.3 - ph * 2) - 0.05
    dy = c.Y - curve
    curtain = smooth(-0.05, 0.02, dy) * np.exp(-np.clip(dy, 0, None) / 0.35)
    stripes = 0.6 + 0.4 * np.sin(c.X * 40 + 2 * np.sin(c.X * 7 + ph)) ** 2
    hz = smooth(1.0, 0.6, np.abs(c.X))
    a = curtain * stripes * hz * smooth(c.ar, c.ar * 0.55, c.Y)
    green = layer(hexc("#5affa0"), np.clip(a * 1.1, 0, 1) * smooth(0.45, 0.0, dy))
    purple = layer(hexc("#b07aff"), np.clip(a * 0.9, 0, 1) * smooth(0.1, 0.5, dy))
    img = over(img, purple)
    img = over(img, green)
    img = over(img, layer(hexc("#e8fff0"), np.clip(a - 0.7, 0, 1) * smooth(0.1, 0.0, dy) * 1.5))
    return bloom(img, (3, 9, 22), 0.4, 0.6)


# =================================================================== dust motes
@fx("dust_motes", "光塵", "ambient", frames=60, fps=20, loop=True, w=320, h=320, seed=1805,
    tags=("場景", "灰塵", "光點", "室內", "循環"),
    desc="空氣中漂浮著一顆顆暖白色的小光塵，慢慢地繞圈漂動、忽明忽暗，原地循環，適合老房子、圖書館或陽光照進來的室內。")
def dust_motes(c, t, st):
    from shine import glint
    img = c.blank()
    # slanted sun shafts that breathe slowly (seamless loop)
    u = c.X * 0.8 + c.Y * 0.6
    for k, (off, w) in enumerate(((-0.45, 0.16), (0.05, 0.24), (0.5, 0.12))):
        br = 0.5 + 0.5 * math.sin(TAU * t + k * 2.1)
        sh = smooth(w, 0.0, np.abs(u - off)) * smooth(1.2, 0.2, np.abs(c.X * 0.6 - c.Y * 0.8))
        img = add(img, layer(hexc("#ffdca0"), sh * (0.12 + 0.1 * br)), 1.0)
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(r.uniform(-0.85, 0.85), r.uniform(-0.85, 0.85), r.uniform(0.05, 0.14), r.choice([1, 2]),
                    r.uniform(0, TAU), r.uniform(0.012, 0.022)) for _ in range(40)]
    for x0, y0, rad, k, ph, s in st["m"]:
        a = ph + TAU * t * k
        x = x0 + math.cos(a) * rad
        y = y0 + math.sin(a * 0.5 + ph) * rad * 0.6
        tw = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(TAU * t * 3 * k + ph))
        splat(img, c, x, y, s * 3.5, hexc("#ffd890") * 0.6, tw * 0.25, soft=1.0)
        splat(img, c, x, y, s, hexc("#fff0c8") * 1.2, tw * 0.95, soft=0.4, core=hexc("#ffffff") * 1.4)
        if tw > 0.95 and s > 0.018:
            img = add(img, glint(c, x, y, 0.1, "#fff6dc", a=(tw - 0.95) / 0.05, rot=ph), 1.0)
    return img


# ================================================================ falling leaves
@fx("falling_leaves", "落葉", "nature", frames=48, fps=20, loop=True, w=320, h=384, seed=1806,
    tags=("自然", "落葉", "秋天", "場景", "循環"),
    desc="橘黃紅色的楓葉從上方左右擺盪著飄落，邊落邊翻轉，數量不多很悠閒，原地循環可鋪滿畫面，適合秋天或森林場景。")
def falling_leaves(c, t, st):
    if "l" not in st:
        r = np.random.default_rng(c.seed)
        st["l"] = [(r.uniform(-0.8, 0.8), r.uniform(0, 1), r.uniform(0.05, 0.08), r.uniform(0, TAU), r.choice([1, 2]),
                    ("#ff9a2a", "#e85a2a", "#ffc83a", "#c0401a")[i % 4]) for i in range(12)]
    cv = Canvas(c)
    for x0, ph, s, w, k, col in st["l"]:
        u = (t * k + ph) % 1
        y = c.ar * 1.1 - u * c.ar * 2.2
        x = x0 + 0.15 * math.sin(u * TAU * 2 + w)
        flip = math.cos(u * TAU * 3 + w)
        ang = 0.6 * math.sin(u * TAU * 2 + w)
        cv.sprite("leaf", x, y, s, ang=ang, sx=max(abs(flip), 0.15), fill=col, line="#5a2a0a", lw=0.1,
                  shine=(-0.6 + 1.2 * (0.5 + 0.5 * flip)) if flip > 0 else None)
    from core import splat
    from shine import glint
    img = c.blank()
    # warm glow behind each leaf, a glint when a leaf turns its face to the light
    for x0, ph, s, w, k, col in st["l"]:
        u = (t * k + ph) % 1
        y = c.ar * 1.1 - u * c.ar * 2.2
        x = x0 + 0.15 * math.sin(u * TAU * 2 + w)
        flip = math.cos(u * TAU * 3 + w)
        splat(img, c, x, y, s * 2.4, hexc(col) * 0.8, 0.28, soft=1.0)
        if flip > 0.93:
            img = add(img, glint(c, x + s * 0.3, y + s * 0.3, 0.12, "#fff2c8", a=(flip - 0.93) / 0.07, rot=w), 1.0)
    img = over(img, cv.layer())
    # a few drifting golden specks
    for i in range(14):
        u = (t * (1 + i % 2) + i / 14) % 1
        x = -0.8 + 1.6 * ((i * 0.37) % 1) + 0.08 * math.sin(u * TAU * 2 + i)
        y = c.ar * 1.05 - u * c.ar * 2.1
        splat(img, c, x, y, 0.008, hexc("#ffd890") * 1.3, 0.8 * math.sin(u * math.pi), soft=0.5)
    return img


# ==================================================================== wind gust
@fx("wind_gust", "一陣風", "wind", frames=32, fps=30, w=448, h=224, seed=1807,
    tags=("風", "場景", "吹動", "線條"),
    desc="幾條白色的風線從左邊颳過來，有的會捲成一個小圈再往前，夾著兩三片小葉子一起飛，最後從右邊散掉。",
    anchor=(0.05, 0.5))
def wind_gust(c, t, st):
    cv = Canvas(c)
    if "w" not in st:
        r = np.random.default_rng(c.seed)
        st["w"] = [(r.uniform(-0.45, 0.45), r.uniform(0, 0.25), r.uniform(0.35, 0.6), i % 2 == 0) for i in range(6)]
    for y0, dl, L, curl in st["w"]:
        q = (t - dl) / 0.65
        if q <= 0 or q >= 1:
            continue
        head = -1.1 + 2.4 * ease_out(q, 1.3)
        tail = head - L * (1 - 0.6 * q)
        pts = []
        for j in range(30):
            u = j / 29
            x = tail + (head - tail) * u
            y = y0 + 0.03 * math.sin(x * 6)
            if curl and abs(x - 0.0) < 0.12:
                a = (x + 0.12) / 0.24 * TAU
                x = -0.0 + math.sin(a) * 0.06 + (x - 0.0) * 0.3
                y = y0 + 0.06 - math.cos(a) * 0.06
            pts.append((x, y))
        a = math.sin(q * math.pi)
        cv.polyline(pts, 0.018, "#ffffff", alpha=a * 0.9)
    for i in range(3):
        q = (t - 0.1 - i * 0.08) / 0.7
        if 0 < q < 1:
            x = -1.0 + 2.2 * q
            y = -0.1 + 0.2 * i + 0.12 * math.sin(q * 9 + i)
            cv.sprite("leaf", x, y, 0.05, ang=q * 12 + i, fill="#7ad86a", line="#2a5a1a", lw=0.12,
                      alpha=math.sin(q * math.pi) ** 0.5)
    return cv.layer()


# ===================================================================== god rays
@fx("god_rays", "林間光束", "ambient", frames=48, fps=20, loop=True, w=384, h=384, seed=1808,
    tags=("場景", "光", "森林", "神聖", "循環"),
    desc="從左上方斜斜照下來的幾道柔和光束，光束慢慢變寬變窄、亮度輕輕起伏，裡面有小光點飄浮，原地循環，適合森林或教堂。")
def god_rays(c, t, st):
    img = c.blank()
    ang = 0.35
    u = c.X * math.cos(ang) + c.Y * math.sin(ang)  # across the beams
    v = -c.X * math.sin(ang) + c.Y * math.cos(ang)  # along
    acc = np.zeros_like(c.X)
    for i, (off, w, ph) in enumerate(((-0.45, 0.08, 0.0), (-0.15, 0.12, 1.7), (0.2, 0.06, 3.1), (0.45, 0.1, 4.4))):
        ww = w * (0.8 + 0.25 * math.sin(t * TAU + ph))
        br = 0.6 + 0.4 * math.sin(t * TAU + ph * 1.3)
        acc += smooth(ww, 0.0, np.abs(u - off)) * br
    fall = smooth(-1.2, 0.9, v)
    img = over(img, layer(hexc("#fff4c8"), np.clip(acc * fall * 0.55, 0, 0.8) * smooth(1.0, 0.7, np.abs(c.X))))
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(r.uniform(-0.8, 0.8), r.uniform(-0.8, 0.8), r.uniform(0, TAU), r.uniform(0.006, 0.012))
                   for _ in range(20)]
    for x0, y0, ph, s in st["m"]:
        x = x0 + 0.05 * math.cos(t * TAU + ph)
        y = y0 - 0.08 * math.sin(t * TAU + ph)
        tw = 0.5 + 0.5 * math.sin(t * TAU * 2 + ph)
        splat(img, c, x, y, s, hexc("#fffbe0"), tw * 0.8, soft=0.5)
    return bloom(img, (3, 9), 0.25, 0.6)
