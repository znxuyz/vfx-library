"""Status effects: heal, shield, poison, stun. All loop seamlessly."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, blur, splat
from fxkit import cel_volume
from registry import fx
from sprites import Canvas


def phases(seed, n, cycles=(1, 2)):
    r = np.random.default_rng(seed)
    return [(r.uniform(-1, 1), r.random(), int(r.choice(cycles)), r.random()) for _ in range(n)]


def loop_noise(c, s, t, seed, rad=0.35, X=None, Y=None, warp=0.0):
    ox, oy = rad * math.cos(TAU * t), rad * math.sin(TAU * t)
    if warp:
        return c.warp_noise(s, ox, oy, warp, seed, X=X, Y=Y)
    return c.noise(s, ox, oy, seed, X=X, Y=Y)


# ======================================================================= heal
@fx("heal_aura", "治癒光環", "status", frames=40, fps=24, loop=True, w=256, h=320, seed=301,
    tags=("治療", "回復", "增益", "持續"), desc="腳下亮起綠色光環，十字光點和葉片慢慢往上飄，可循環當回血狀態。",
    anchor=(0.5, 0.85))
def heal_aura(c, t, st):
    X, Y = c.X, c.Y
    gy = -0.95
    img = c.blank()
    gx = np.hypot(X, (Y - gy) * 3.0)
    breathe = 0.5 + 0.5 * math.sin(TAU * t)
    streak = loop_noise(c, 3.0, t, 3, X=X * 5, Y=Y * 0.4 - 0)
    col = smooth(0.62, 0.1, np.abs(X)) * smooth(gy - 0.05, gy + 0.25, Y) * smooth(1.25, -0.2, Y)
    img = over(img, layer(hexc("#58e08a"), col * (0.18 + 0.22 * smooth(0.45, 0.8, streak))))
    img = over(img, layer(hexc("#2fbf6a"), smooth(0.66, 0.5, gx) * (0.28 + 0.08 * breathe)))
    for rr, w, cc in ((0.62, 0.035, "#1d8a4c"), (0.62, 0.018, "#c9ffd9"), (0.42 + 0.04 * breathe, 0.012, "#9dffc0")):
        img = over(img, layer(hexc(cc), smooth(w, w * 0.3, np.abs(gx - rr))))
    cv = Canvas(c)
    if "p" not in st:
        st["p"] = phases(c.seed, 18)
    items = []
    for i, (x0, ph, k, r) in enumerate(st["p"]):
        a = (t * k + ph) % 1
        y = gy + 0.05 + a * 2.0
        x = x0 * 0.48 + 0.05 * math.sin(TAU * (a * 2 + r))
        al = math.sin(math.pi * a) ** 0.8
        items.append((y, i, x, a, al, r))
    for y, i, x, a, al, r in sorted(items, key=lambda q: -q[0]):
        if i % 3 == 0:
            cv.sprite("leaf", x, y, 0.075, ang=0.6 * math.sin(TAU * (a * 2 + r)), fill="#6fe08a", line="#1d7a44",
                      hi="#c9ffd5", alpha=al)
        else:
            cv.sprite("plus", x, y, 0.06 + 0.03 * r, fill="#d6ffe2", line="#1f9a55", hi="#ffffff", alpha=al, lw=0.22)
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.3, 0.82)


# ===================================================================== shield
def hex_edges(x, y, scale):
    x, y = x * scale, y * scale
    r = (1.0, math.sqrt(3))
    ax, ay = np.mod(x, r[0]) - 0.5, np.mod(y, r[1]) - r[1] / 2
    bx, by = np.mod(x - 0.5, r[0]) - 0.5, np.mod(y - r[1] / 2, r[1]) - r[1] / 2
    use_a = ax * ax + ay * ay < bx * bx + by * by
    gx, gy = np.where(use_a, ax, bx), np.where(use_a, ay, by)
    e = np.maximum(np.abs(gx), np.abs(gx) * 0.5 + np.abs(gy) * 0.866)
    return 0.5 - e  # 0 on the cell edge


@fx("shield_bubble", "護盾泡泡", "status", frames=40, fps=24, loop=True, w=256, seed=302,
    tags=("防禦", "護盾", "增益", "持續"), desc="把角色包住的藍色能量護盾，表面有六角紋，光帶從上往下掃過。")
def shield_bubble(c, t, st):
    X, Y = c.X, c.Y
    r = 0.82 * (1 + 0.012 * math.sin(TAU * t * 2))
    q = c.R / r
    inside = q < 1
    z = np.sqrt(np.clip(1 - q * q, 0, 1))
    k = 1 / (z + 0.35)
    he = hex_edges(X * k + 0.2 * math.sin(TAU * t), Y * k, 4.2)
    lines = smooth(0.06, 0.015, he) * inside
    p = -1.4 + 2.8 * t
    wave = np.exp(-((Y / r - p) / 0.22) ** 2)
    fres = (1 - z) ** 2.2
    img = c.blank()
    img = over(img, layer(hexc("#2f86e8"), inside * (0.16 + 0.22 * fres)))
    img = over(img, layer(hexc("#2a78d8"), lines * (0.22 + 0.3 * wave + 0.2 * fres)))
    img = over(img, layer(hexc("#d4f6ff"), lines * (0.55 * wave + 0.15 * fres)))
    rim = toon(1 - np.abs(q - 0.985) / 0.05, [(0.0, "#1a5fb0"), (0.35, "#6fd0ff"), (0.7, "#e8fbff")])
    img = over(img, rim)
    img = add(img, layer(hexc("#7fd8ff"), np.clip(fres * inside * 0.8, 0, 1)), 0.5)
    hl = 1 - np.hypot((X + 0.33 * r) / 0.2, (Y - 0.42 * r) / 0.1)
    img = over(img, toon(hl * 0.6, [(0.0, "#e9fbff"), (0.4, "#ffffff")]))
    img = over(img, layer(hexc("#ffffff"), smooth(0.035, 0, np.hypot(X - 0.42 * r, Y + 0.5 * r)) * 0.8))
    return bloom(img, (3, 9, 20), 0.3, 0.8)


# ===================================================================== poison
@fx("poison_cloud", "毒霧", "status", frames=40, fps=24, loop=True, w=256, seed=303,
    tags=("毒", "減益", "持續", "範圍"), desc="貼地翻滾的紫綠色毒霧，冒出一顆顆泡泡再破掉，可循環當中毒或毒沼。")
def poison_cloud(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    ox, oy = 0.3 * math.cos(TAU * t), 0.3 * math.sin(TAU * t)
    rows = (
        (("#2c1838", "#4f2766", "#7a3f93", "#a768b8"), [(-0.45, -0.12, 0.3), (0.0, -0.02, 0.36), (0.45, -0.1, 0.3)], 0),
        (("#3b1f4d", "#6e3a86", "#86cf4c", "#d8ff8f"), [(-0.6, -0.36, 0.26), (-0.2, -0.3, 0.33), (0.22, -0.32, 0.32),
                                                       (0.6, -0.38, 0.25)], 1),
    )
    for cols, puffs, ri in rows:
        d = None
        for i, (px, py, pr) in enumerate(puffs):
            ph = (i * 0.37 + ri * 0.21)
            rr = pr * (1 + 0.1 * math.sin(TAU * (t + ph)))
            yy = py + 0.03 * math.sin(TAU * (t + ph + 0.25))
            n = c.warp_noise(1.5, ox + i * 1.7, oy + ri * 2.3, 0.7, 40 + i + ri * 10)
            di = 1 - np.hypot(X - px, (Y - yy) * 1.15) / rr + (n - 0.5) * 0.55
            d = di if d is None else np.maximum(d, di)
        d = d - smooth(-0.35, -0.6, Y) * 1.5  # flat-ish bottom
        img = over(img, cel_volume(c, d * 0.55, cols, depth=0.045, soft=0.09, rim="#3a2048",
                                   lit_lo=0.0, lit_hi=0.05, alpha=0.82))
    cv = Canvas(c)
    if "b" not in st:
        st["b"] = phases(c.seed + 1, 11, (1, 2))
    for x0, ph, k, r in st["b"]:
        a = (t * k + ph) % 1
        x = x0 * 0.55
        y = -0.05 + a * 0.7
        rad = 0.035 + 0.035 * r
        if a < 0.82:
            al = smooth(0.0, 0.12, a)
            cv.ellipse(x, y, rad * (0.6 + 0.4 * a), fill="#9be35a", alpha=0.55 * al)
            cv.ellipse(x, y, rad * (0.6 + 0.4 * a), line="#3b1f4d", width=0.012, alpha=al)
            cv.ellipse(x - rad * 0.3, y + rad * 0.3, rad * 0.22, fill="#f4ffd8", alpha=al)
        else:
            q = (a - 0.82) / 0.18
            for j in range(5):
                ang = TAU * j / 5 + r
                cv.ellipse(x + math.cos(ang) * rad * (1 + 1.6 * q), y + math.sin(ang) * rad * (1 + 1.6 * q),
                           0.012 * (1 - q), fill="#b6f06a", alpha=1 - q)
    img = over(img, cv.layer())
    return img


# ======================================================================= stun
@fx("stun_stars", "暈眩星星", "status", frames=32, fps=30, loop=True, w=256, seed=304,
    tags=("暈眩", "控制", "減益", "持續"), desc="頭頂繞圈的五顆黃色星星，前大後小有景深，可循環當暈眩狀態。")
def stun_stars(c, t, st):
    img = c.blank()
    rx, ry, cy = 0.72, 0.24, 0.0
    orbit = np.hypot(c.X / rx, (c.Y - cy) / ry)
    img = over(img, layer(hexc("#fff2a8"), smooth(0.04, 0.0, np.abs(orbit - 1)) * 0.35))
    cv = Canvas(c)
    items = []
    for i in range(5):
        a = TAU * (t + i / 5)
        depth = -math.sin(a)  # 1 = front
        x, y = rx * math.cos(a), cy + ry * math.sin(a)
        items.append((depth, x, y, a, i))
    for depth, x, y, a, i in sorted(items):
        k = 0.75 + 0.3 * (depth + 1) / 2
        for j, lag in enumerate((0.05, 0.1, 0.15)):
            b = a - lag * 2.2
            cv.sprite("star4", rx * math.cos(b), cy + ry * math.sin(b), 0.045 * (1 - j * 0.25),
                      fill="#fffbe0", line="#e0a800", alpha=(0.7 - j * 0.2) * k)
        cv.sprite("star5", x, y, 0.16 * k, ang=a * 0.5 + i, fill="#ffe14a", line="#a85d00", hi="#fff8c8",
                  alpha=0.55 + 0.45 * (depth + 1) / 2)
    img = over(img, cv.layer())
    return bloom(img, (3, 8, 16), 0.25, 0.85)
