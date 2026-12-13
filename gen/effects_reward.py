"""Reward and celebration effects: level up, star pop, confetti, sparkles."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in
from fxkit import radial_rays, flash
from registry import fx
from sprites import Canvas

GOLD = ("#a8560a", "#f0a823", "#ffd95a", "#fff6c4")
CONFETTI = ("#ff5d73", "#ffb648", "#ffe45c", "#5fd68a", "#4fb6ff", "#9b7bff", "#ff8ad8")


def _shade(h, k):
    v = np.clip(hexc(h) * k, 0, 1)
    return "#%02x%02x%02x" % tuple(int(x * 255) for x in v)


# =================================================================== level up
@fx("level_up", "升級光柱", "reward", frames=40, fps=30, w=256, h=384, seed=401,
    tags=("升級", "獎勵", "成就", "光柱"), desc="腳下金色光圈一亮，光柱往上衝，箭頭一層層往上飛，最後炸出星星。",
    anchor=(0.5, 0.9))
def level_up(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.86
    img = c.blank()
    rise = ease_out(min(1, t / 0.3), 3)
    fade = 1 - smooth(0.7, 1.0, t)
    top = gy + rise * (1.72 * c.ar)
    wcol = 0.26 * (1 - 0.4 * smooth(0.4, 1.0, t))
    streak = c.noise(2.5, 0, -t * 3, 7, X=X * 6, Y=Y * 0.5)
    hf = np.clip((top - Y) / max(top - gy, 0.08), 0, 1) ** 0.6 * smooth(gy - 0.02, gy + 0.06, Y)
    outer = smooth(wcol, wcol * 0.1, np.abs(X)) * hf * fade
    img = over(img, layer(hexc("#ffb21f"), outer * 0.42 * (0.7 + 0.5 * streak)))
    core = smooth(wcol * 0.55, 0.0, np.abs(X)) * hf * fade * (0.7 + 0.5 * streak)
    img = over(img, toon(core, [(0.18, GOLD[1]), (0.42, GOLD[2]), (0.72, GOLD[3])]))
    # ground ring
    gx = np.hypot(X, (Y - gy) * 3.2)
    rr = 0.3 + 0.38 * ease_out(min(1, t / 0.35), 3)
    ra = (1 - smooth(0.5, 0.95, t))
    img = over(img, layer(hexc("#ffcf3d"), smooth(0.05, 0.0, np.abs(gx - rr)) * ra))
    img = over(img, layer(hexc("#fff6c4"), smooth(0.02, 0.0, np.abs(gx - rr)) * ra))
    img = over(img, layer(hexc("#ffb21f"), smooth(rr, rr * 0.4, gx) * 0.35 * ra))
    cv = Canvas(c)
    for i in range(6):
        t0 = 0.08 + i * 0.07
        a = (t - t0) / 0.42
        if 0 < a < 1:
            y = gy + 0.15 + ease_out(a, 2) * 1.5 * c.ar
            al = smooth(0, 0.1, a) * (1 - smooth(0.7, 1.0, a))
            cv.sprite("chevron", 0, y, 0.2 - 0.012 * i, fill=GOLD[2], line=GOLD[0], hi=GOLD[3], alpha=al, sy=0.6)
    # final star burst at the column top
    b = (t - 0.55) / 0.45
    if b > 0:
        cy = gy + 1.45 * c.ar
        rng = np.random.default_rng(5)
        for j in range(10):
            ang = TAU * j / 10 + rng.uniform(-0.2, 0.2)
            d = ease_out(b, 3) * rng.uniform(0.35, 0.6)
            sz = 0.07 * (1 - b) + 0.02
            cv.sprite("star5", math.cos(ang) * d, cy + math.sin(ang) * d - 0.2 * b * b, sz, ang=b * 3 + j,
                      fill=GOLD[2], line=GOLD[0], hi=GOLD[3], alpha=1 - smooth(0.6, 1.0, b))
        img = over(img, flash(c, 0.35 * ease_out(min(1, b * 3), 2), "#fff6c4", a=(1 - min(1, b * 2.5)), cy=cy))
    img = over(img, cv.layer())
    return bloom(img, (3, 10, 24), 0.35, 0.8)


# ================================================================ reward star
@fx("reward_star", "獎勵星星", "reward", frames=36, fps=30, w=256, seed=402,
    tags=("獎勵", "得分", "成就", "UI"), desc="一顆金色大星星彈出來，光芒旋轉、亮面掃過，周圍跳出小星星後往上飄走。")
def reward_star(c, t, st):
    img = c.blank()
    if t < 0.4:
        a = t / 0.4
        s = 1 + 1.6 * math.exp(-6 * a) * math.sin(a * 9 - 1.2) * -0.35 if a > 0.05 else 0
        s = max(0, min(1.25, ease_out(min(1, a * 1.8), 3) * (1 + 0.25 * math.exp(-5 * a) * math.sin(a * 14))))
    else:
        s = 1.0
    lift = ease_in(smooth(0.72, 1.0, t), 2) * 0.9
    al = 1 - smooth(0.82, 1.0, t)
    cy = lift
    rays = radial_rays(c, 12, 5, seed=3, phase=t * 0.8)
    rr = np.hypot(c.X, c.Y - cy)
    rv = rays * smooth(0.95, 0.25, rr) * smooth(0.12, 0.3, t) * al
    img = over(img, layer(hexc("#ffe27a"), np.clip(rv, 0, 1) * 0.55))
    img = over(img, layer(hexc("#fff3b0"), smooth(0.55, 0.0, rr) * 0.3 * min(1, t * 6) * al))
    cv = Canvas(c)
    rng = np.random.default_rng(9)
    for j in range(7):
        a = (t - 0.15 - j * 0.02) / 0.6
        if 0 < a < 1:
            ang = TAU * j / 7 + 0.4
            d = 0.35 + 0.35 * ease_out(a, 3)
            cv.sprite("star4", math.cos(ang) * d, cy + math.sin(ang) * d, 0.06 * math.sin(math.pi * a) + 0.01,
                      fill="#fffbe0", line="#d08a00", alpha=al, ang=a * 2)
    shine = -0.6 + 2.0 * smooth(0.3, 0.6, t)
    cv.sprite("star5", 0, cy, 0.42 * s, ang=0.15 * math.sin(TAU * t), fill="#ffd23a", line="#8a4300",
              hi="#fff3b4", alpha=al, lw=0.13, shine=shine)
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 22), 0.3, 0.85)


# ================================================================== confetti
@fx("confetti_burst", "彩帶爆發", "reward", frames=48, fps=30, w=320, seed=403,
    tags=("慶祝", "獎勵", "派對", "勝利"), desc="一聲爆開噴出彩色紙片，紙片翻轉、飄落，適合過關或得獎。")
def confetti_burst(c, t, st):
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        n = 64
        st["p"] = dict(ang=r.normal(math.pi / 2, 0.55, n), v=r.uniform(2.6, 4.4, n),
                       col=r.integers(0, len(CONFETTI), n), spin=r.uniform(4, 12, n) * r.choice([-1, 1], n),
                       flip=r.uniform(3, 8, n), ph=r.random(n), shape=r.random(n), sz=r.uniform(0.045, 0.07, n),
                       sway=r.uniform(0.05, 0.14, n))
    p = st["p"]
    T = t * 1.6  # seconds of sim time
    img = c.blank()
    if t < 0.15:
        b = t / 0.15
        img = over(img, flash(c, 0.25 + 0.3 * b, "#fff6d6", a=1 - b, cy=-0.55))
    cv = Canvas(c)
    drag = 2.6
    for i in range(len(p["v"])):
        vx = math.cos(p["ang"][i]) * p["v"][i]
        vy = math.sin(p["ang"][i]) * p["v"][i]
        k = (1 - math.exp(-drag * T)) / drag
        x = vx * k * 1.1 + p["sway"][i] * math.sin(TAU * (T * 0.8 + p["ph"][i])) * smooth(0.1, 0.5, T)
        y = -0.62 + vy * k - 0.42 * max(0.0, T - 0.35)
        al = 1 - smooth(0.82, 1.0, t)
        col = CONFETTI[p["col"][i]]
        fl = math.cos(TAU * (T * p["flip"][i] * 0.3 + p["ph"][i]))
        face = col if fl > 0 else _shade(col, 0.72)
        shape = "rect" if p["shape"][i] < 0.6 else ("disc" if p["shape"][i] < 0.8 else "star4")
        sz = p["sz"][i] * (0.9 if shape != "rect" else 1.0)
        cv.sprite(shape, x, y, sz, ang=p["spin"][i] * T * 0.3 + p["ph"][i] * 6, fill=face, line=_shade(col, 0.45),
                  alpha=al, sy=max(0.12, abs(fl)), lw=0.2)
    img = over(img, cv.layer())
    return img


# ================================================================== sparkles
@fx("sparkle_twinkle", "閃閃發亮", "reward", frames=32, fps=24, loop=True, w=256, seed=404,
    tags=("閃亮", "稀有", "裝飾", "持續"), desc="一群四角星光輪流閃爍，可疊在寶物、稀有道具或角色身上循環播放。")
def sparkle_twinkle(c, t, st):
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        pts = []
        while len(pts) < 11:
            x, y = r.uniform(-0.72, 0.72), r.uniform(-0.72, 0.72)
            if all(math.hypot(x - a, y - b) > 0.28 for a, b, *_ in pts):
                pts.append((x, y, r.random(), int(r.choice([1, 2])), r.uniform(0.07, 0.15)))
        st["p"] = pts
    img = c.blank()
    cv = Canvas(c)
    for x, y, ph, k, sz in st["p"]:
        a = (t * k + ph) % 1
        v = max(0.0, math.sin(math.pi * min(1, a / 0.45))) if a < 0.45 else 0.0
        if v <= 0.02:
            continue
        img = over(img, layer(hexc("#fff3c8"), smooth(sz * 1.2 * v, 0, np.hypot(c.X - x, c.Y - y)) * 0.35 * v))
        cv.sprite("star4", x, y, 1.3 * sz * (0.35 + 0.65 * v), ang=a * 1.2, fill="#fff4c2", line="#d99a12",
                  hi="#ffffff", alpha=min(1, v * 1.4), lw=0.2)
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.3, 0.85)
