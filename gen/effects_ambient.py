"""Ambient weather loops: rain, snow, fireflies."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, bloom
from registry import fx
from sprites import Canvas


@fx("rain_splash", "雨滴水花", "ambient", frames=32, fps=30, loop=True, w=256, seed=701,
    tags=("天氣", "雨", "氛圍", "持續"), desc="斜斜的雨絲落下，地上濺起一圈圈小水花，可循環鋪滿場景。")
def rain_splash(c, t, st):
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = dict(
            streak=[(r.uniform(-1.1, 1.0), r.random(), int(r.choice([2, 3])), r.uniform(0.6, 1.0)) for _ in range(26)],
            splash=[(r.uniform(-0.8, 0.8), r.uniform(-0.85, -0.45), r.random(), int(r.choice([1, 2])))
                    for _ in range(12)])
    p = st["p"]
    cv = Canvas(c)
    for x, ph, k, br in p["streak"]:
        a = (t * k + ph) % 1
        y = 1.1 - a * 2.4
        xx = x + a * 0.35
        cv.line(xx, y, xx - 0.05, y + 0.22, 0.012, "#5d86c9" if br < 0.8 else "#9cc4ff", alpha=0.75 * br)
    for x, y, ph, k in p["splash"]:
        a = (t * k + ph) % 1
        if a < 0.55:
            b = a / 0.55
            rr = 0.04 + 0.14 * b
            al = 1 - b
            cv.ellipse(x, y, rr, line="#6f9fe0", width=0.012, alpha=al, sy=0.3)
            for j in range(4):
                ang = math.pi * (0.2 + 0.2 * j)
                d = 0.03 + 0.1 * b
                h = 0.12 * math.sin(math.pi * b)
                cv.ellipse(x + math.cos(ang) * d * 1.3, y + h * (0.6 + 0.4 * math.sin(ang)), 0.012 * (1 - b * 0.5),
                           fill="#a9d0ff", alpha=al)
    from core import add
    from shine import hot, light_dots, glint
    img = c.blank()
    # glowing rain lines behind the crisp ones
    m = np.zeros_like(c.X)
    from fxkit import stroke_mask
    paths = []
    for x, ph, k, br in p["streak"]:
        a = (t * k + ph) % 1
        y = 1.1 - a * 2.4
        xx = x + a * 0.35
        if br > 0.75:
            paths.append(([(xx, y), (xx - 0.05, y + 0.22)], 1.0))
    if paths:
        img = add(img, hot(c, stroke_mask(c, paths, 0.012), ("#ffffff", "#bfe0ff", "#4a8aff", "#1a2a6a"), sig=4, a=0.85), 1.0)
    img = over(img, cv.layer())
    for x, y, ph, k in p["splash"]:
        a = (t * k + ph) % 1
        if a < 0.55:
            b = a / 0.55
            ring_m = smooth(0.012, 0.0, np.abs(np.hypot(c.X - x, (c.Y - y) / 0.3) - (0.04 + 0.14 * b)))
            img = add(img, layer(hexc("#bfe0ff") * 1.2, ring_m * (1 - b) * 0.6), 1.0)
            if b < 0.25:
                light_dots(img, c, [(x, y + 0.01, 0.014)], "#cfe8ff", a=1 - b / 0.25)
                img = add(img, glint(c, x, y + 0.02, 0.09, "#ffffff", a=(1 - b / 0.25) * 0.9), 1.0)
    return img


@fx("snowfall", "飄雪", "ambient", frames=48, fps=24, loop=True, w=256, seed=702,
    tags=("天氣", "雪", "冬天", "持續"), desc="大小不一的雪花慢慢飄落、左右搖擺，近的大、遠的小，可循環鋪滿場景。")
def snowfall(c, t, st):
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(-0.95, 0.95), r.random(), r.random(), r.uniform(0.3, 1.0)) for _ in range(34)]
    cv = Canvas(c)
    for x, ph, sw, depth in sorted(st["p"], key=lambda q: q[3]):
        a = (t + ph) % 1  # one fall per loop
        y = 1.1 - a * 2.2
        xx = x + 0.06 * math.sin(TAU * (t * 2 + sw)) * depth
        if depth > 0.7:
            cv.sprite("flake", xx, y, 0.085 * depth, ang=TAU * (t + sw) / 6, fill="#ffffff", line="#4f7fbf",
                      hi=None, lw=0.22)
        else:
            cv.ellipse(xx, y, 0.018 + 0.02 * depth, fill="#ffffff", line="#5f8cc8", width=0.006,
                       alpha=0.6 + 0.4 * depth)
    return cv.layer()


@fx("fireflies", "螢火蟲", "ambient", frames=48, fps=24, loop=True, w=256, seed=703,
    tags=("氛圍", "夜晚", "森林", "持續"), desc="一群黃綠色的螢火蟲慢慢飛、一明一滅，可循環當夜晚或森林場景的氣氛。")
def fireflies(c, t, st):
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(-0.6, 0.6), r.uniform(-0.6, 0.6), int(r.choice([1, 2])), int(r.choice([1, 2])),
                    r.random(), r.random(), r.uniform(0.12, 0.25)) for _ in range(12)]
    from core import add, splat
    from shine import glint, light_dots
    img = c.blank()
    pos = lambda x0, y0, kx, ky, px, amp, tt: (x0 + amp * math.sin(TAU * (tt * kx + px)),
                                               y0 + amp * 0.7 * math.sin(TAU * (tt * ky + px * 1.7) + 1.0))
    for x0, y0, kx, ky, px, pb, amp in st["p"]:
        x, y = pos(x0, y0, kx, ky, px, amp, t)
        blink = 0.5 + 0.5 * math.cos(TAU * (t * 2 + pb))
        v = blink ** 2
        # wide soft glow, then a faint trail of where it just flew
        splat(img, c, x, y, 0.2, hexc("#9aff3a") * 0.7, 0.35 * v, soft=1.0)
        trail = [pos(x0, y0, kx, ky, px, amp, t - k * 0.012) + (0.01 * (1 - k / 7),) for k in range(1, 7)]
        light_dots(img, c, trail, "#c8ff5a", "#f6ffc0", a=0.35 * v)
        light_dots(img, c, [(x, y, 0.016 + 0.01 * v)], "#d8ff5a", "#ffffe8", a=0.35 + 0.65 * v)
        if v > 0.85:
            img = add(img, glint(c, x, y, 0.13 * v, "#f6ffc0", a=(v - 0.85) / 0.15, rot=px * 6), 1.0)
    return img
