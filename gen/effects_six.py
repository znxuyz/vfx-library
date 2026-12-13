"""Sixth batch: shadow claw, coin rain, leaf whirl, meteor shower, time stop,
water geyser."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in, splat
from fxkit import flash, Particles, draw_sparks
from registry import fx
from sprites import Canvas
from effects_elements import DARK, WATER, FIRE, crescent


# ================================================================ shadow claw
@fx("shadow_claw", "暗影爪擊", "dark", frames=24, fps=30, w=256, seed=1001,
    tags=("暗", "爪", "命中", "斬擊"), desc="三道紫黑色的爪痕由右上往左下快速抓過，邊緣帶亮紫光，留下一點黑霧散開。")
def shadow_claw(c, t, st):
    img = c.blank()
    ang = math.radians(-35)
    field = None
    for i, off in enumerate((-0.2, 0.0, 0.2)):
        q = (t - i * 0.05) / 0.35
        prog = ease_out(np.clip(q, 0, 1), 2) * 1.5
        fade = 1 - smooth(0.45, 0.85, t)
        if q <= 0:
            continue
        nx, ny = -math.sin(math.radians(55)), math.cos(math.radians(55))
        d = crescent(c, 1.25 + off * 1.3 * nx, -1.05 + off * 1.3 * ny, 1.62, 0.1 - 0.02 * abs(i - 1), math.radians(140),
                     1.05, prog, 1.0)
        d = d - (1 - fade) * 1.4 * (0.6 + c.noise(3.0, 0, 0, 3 + i))
        field = d if field is None else np.maximum(field, d)
    if field is not None:
        img = over(img, layer(hexc("#b13cd6"), smooth(-0.6, 0.1, field) * 0.35 * (1 - smooth(0.5, 0.9, t))))
        img = over(img, toon(field, [(0.0, "#1a0826"), (0.25, "#5e1d7a"), (0.55, "#d466ff"), (0.85, "#ffd6ff")]))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 16, origin=(0.0, 0.0), speed=(0.8, 1.8),
                            angle=(math.radians(200), math.radians(250)), size=(0.01, 0.02), life=(0.4, 0.7),
                            delay=(0.08, 0.25), drag=2.5, spread_r=0.55)
    draw_sparks(img, c, st["p"], t, hexc("#d466ff"), "#ffd6ff", tail=0.05)
    return bloom(img, (3, 8, 18), 0.4, 0.75)


# =================================================================== coin rain
@fx("coin_rain", "金幣雨", "reward", frames=48, fps=24, loop=True, w=256, h=384, seed=1002,
    tags=("金幣", "獎勵", "掉落", "持續", "慶祝"), desc="金幣從上方一枚枚翻轉著落下，夾著閃光，可循環當寶箱打開、大獎或商店畫面的背景。")
def coin_rain(c, t, st):
    if "c" not in st:
        r = np.random.default_rng(c.seed)
        st["c"] = [(r.uniform(-0.75, 0.75), r.uniform(0, 1), int(r.choice([1, 1, 2])), r.uniform(0.07, 0.11),
                    r.uniform(0, 1), int(r.choice([1, 2, 3]))) for _ in range(16)]
    top, bot = c.ar + 0.15, -c.ar - 0.15
    cv = Canvas(c)
    sp = Canvas(c)
    for x, ph, k, sz, sph, spins in sorted(st["c"], key=lambda q: q[3]):
        u = (t * k + ph) % 1
        y = top - (top - bot) * u
        spin = math.cos(TAU * (t * spins + sph))
        sx = max(0.1, abs(spin))
        face = "#ffcf3a" if spin > 0 else "#e8a91c"
        xx = x + 0.04 * math.sin(TAU * (t * k + ph) * 2)
        cv.sprite("disc", xx, y, sz, fill=face, line="#8a4b00", hi="#fff2b0" if spin > 0 else None, sx=sx, lw=0.14)
        if sx > 0.4:
            cv.sprite("star5", xx, y, sz * 0.45, fill="#f0b020", line="#a8620a", sx=sx, lw=0.2)
        g = (t * 3 + sph) % 1
        if g < 0.25:
            sp.sprite("star4", xx + sz * 0.6, y + sz * 0.5, 0.05 * math.sin(g / 0.25 * math.pi) + 0.004,
                      fill="#fffbe0", line="#d08a00")
    img = over(cv.layer(), sp.layer())
    return bloom(img, (3, 8, 16), 0.25, 0.85)


# ================================================================== leaf whirl
LEAF_COLS = [("#7cc94a", "#2f6b1e"), ("#f2b23a", "#8a5a10"), ("#e8663a", "#7a2a12"), ("#a6d86a", "#3a6b1e")]


@fx("leaf_whirl", "落葉旋風", "wind", frames=48, fps=24, loop=True, w=256, h=320, seed=1003,
    tags=("風", "葉子", "旋轉", "持續"), desc="一陣小旋風捲著綠葉和秋葉繞圈往上飛，帶幾道淡淡的風痕，可循環當風系增益或秋天的場景裝飾。",
    anchor=(0.5, 0.85))
def leaf_whirl(c, t, st):
    if "l" not in st:
        r = np.random.default_rng(c.seed)
        st["l"] = [(r.uniform(0, 1), r.uniform(0, 1), int(r.choice([1, 2])), r.uniform(0.075, 0.105),
                    int(r.integers(0, 4)), r.uniform(0, TAU)) for _ in range(24)]
    gy = -c.ar * 0.8
    H = c.ar * 1.65
    back, front = Canvas(c), Canvas(c)
    # wind streaks: arcs of the whirl ellipse
    for j in range(5):
        u = (t + j / 5) % 1
        yy = gy + 0.1 + u * H * 0.9
        rx = 0.2 + 0.5 * u
        a0 = TAU * (t * 2 + j * 0.37)
        pts = [(math.cos(a0 + s) * rx, yy + math.sin(a0 + s) * rx * 0.22) for s in np.linspace(0, 1.6, 14)]
        al = 0.55 * math.sin(u * math.pi)
        back.polyline(pts, 0.016, "#bfe8d0", al * 1.3)
    for u0, ph, k, sz, ci, rot in st["l"]:
        u = (t + u0) % 1
        a = TAU * (t * k * 2 + ph)
        rx = 0.15 + 0.55 * u
        x = math.cos(a) * rx
        y = gy + 0.08 + u * H + math.sin(a) * rx * 0.22
        al = smooth(0.0, 0.1, u) * (1 - smooth(0.8, 1.0, u))
        fill, line = LEAF_COLS[ci]
        cvs = front if math.sin(a) < 0 else back
        cvs.sprite("leaf", x, y, sz, ang=rot + TAU * (t * k * 2), fill=fill, line=line, hi="#f6ffd8",
                   sx=0.55 + 0.45 * abs(math.cos(a)), alpha=al)
    img = over(back.layer(), front.layer())
    return img


# =============================================================== meteor shower
@fx("meteor_shower", "流星雨", "fire", frames=40, fps=30, w=320, h=384, seed=1004,
    tags=("火", "隕石", "範圍", "大招", "落下"), desc="幾顆燃燒的小隕石從左上斜斜砸下，一顆接一顆在地面炸出火光和碎石，適合範圍型大招。",
    anchor=(0.5, 0.8))
def meteor_shower(c, t, st):
    gy = -c.ar * 0.6
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(x, r.uniform(-0.04, 0.04) + i * 0.1, r.uniform(0.1, 0.13))
                   for i, x in enumerate(r.permutation([-0.6, -0.3, 0.0, 0.3, 0.6]))]
        st["d"] = [Particles(np.random.default_rng(c.seed + i), 8, origin=(0, 0), speed=(0.8, 1.6),
                             angle=(0.3, math.pi - 0.3), size=(0.012, 0.022), life=(0.5, 0.9), drag=1.5,
                             grav=(0, -3.0)) for i in range(5)]
    img = c.blank()
    cv = Canvas(c)
    dirx, diry = 0.55, -1.0
    n = math.hypot(dirx, diry)
    dirx, diry = dirx / n, diry / n
    for i, (x, t0, sz) in enumerate(st["m"]):
        fall = 0.28
        q = (t - t0) / fall
        if 0 < q < 1:
            dist = (1 - q) * 2.6
            mx, my = x - dirx * dist, gy - diry * dist
            tail = (mx - dirx * 0.55, my - diry * 0.55)
            splat(img, c, mx, my, sz * 1.6, hexc("#ff5418"), 0.6, soft=0.9, tail=tail)
            splat(img, c, mx, my, sz * 0.9, hexc("#ffb347"), 0.9, soft=0.5, tail=(mx - dirx * 0.3, my - diry * 0.3))
            cv.sprite("disc", mx, my, sz * 0.7, fill="#5a3226", line="#2a1414", hi="#ffd65a", lw=0.2)
        b = (t - t0 - fall) / 0.4
        if 0 <= b < 1:
            gx = np.hypot(c.X - x, (c.Y - gy) * 3.0)
            e = ease_out(b, 2)
            fb = (1 - gx / (0.45 * e + 0.12)) + (c.noise(5.0, i, b, 9) - 0.5) * 0.6 - b * 1.2
            img = over(img, toon(fb, FIRE))
            img = over(img, layer(hexc("#fff1c4"), smooth(0.03, 0.0, np.abs(gx - 0.35 * e)) * (1 - b)))
            img = over(img, flash(c, 0.22 * (1 - b) + 0.02, "#fff8e0", (1 - smooth(0, 0.3, b)), x, gy + 0.05))
            P = st["d"][i]
            P.x0[:] = x
            P.y0[:] = gy
            px, py, vx, vy, age, alive = P.at(b * 0.9)
            for j in np.nonzero(alive)[0]:
                cv.sprite("diamond", float(px[j]), float(py[j]), float(P.size[j] * 1.6), ang=float(P.r[j] * 6 + b * 6),
                          fill="#7a4a36", line="#2a1414", alpha=float(1 - age[j]))
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ==================================================================== time stop
@fx("time_stop", "時間暫停", "arcane", frames=48, fps=24, loop=True, w=256, seed=1005,
    tags=("時間", "時鐘", "暫停", "減速", "持續"), desc="一個金色時鐘法陣，指針一格一格走，外圈刻度慢慢反轉，中間有淡藍光一呼一吸，可循環當時間暫停或減速的狀態。")
def time_stop(c, t, st):
    img = c.blank()
    pulse = 0.5 + 0.5 * math.cos(TAU * t * 2)
    img = over(img, layer(hexc("#7fd0ff"), smooth(0.7, 0.0, c.R) * (0.18 + 0.12 * pulse)))
    img = over(img, layer(hexc("#bfe8ff"), smooth(0.02, 0.0, np.abs(c.R - (0.72 + 0.12 * ((t * 2) % 1)))) * (1 - (t * 2) % 1) * 0.8))
    cv = Canvas(c)
    gold, dark = "#ffd36b", "#8a5a10"
    cv.ellipse(0, 0, 0.66, line=dark, width=0.05)
    cv.ellipse(0, 0, 0.66, line=gold, width=0.03)
    cv.ellipse(0, 0, 0.52, line=gold, width=0.012, alpha=0.8)
    # outer rotating ticks (counter-rotation, one turn per 4 loops is not integer: use one per loop / 12)
    rot = -TAU * t / 12 * 1
    for i in range(48):
        a = rot + TAU * i / 48
        L = 0.07 if i % 4 == 0 else 0.035
        cv.line(math.cos(a) * 0.74, math.sin(a) * 0.74, math.cos(a) * (0.74 + L), math.sin(a) * (0.74 + L), 0.012, gold, 0.85)
    for i in range(12):
        a = math.pi / 2 - TAU * i / 12
        L = 0.09 if i % 3 == 0 else 0.05
        cv.line(math.cos(a) * 0.6, math.sin(a) * 0.6, math.cos(a) * (0.6 - L), math.sin(a) * (0.6 - L), 0.022, gold)
        if i % 3 == 0:
            cv.sprite("diamond", math.cos(a) * 0.44, math.sin(a) * 0.44, 0.04, fill="#fff1c4", line=dark)
    # hands: minute ticks in 12 steps per loop, hour hand sweeps one step
    step = math.floor(t * 12) + smooth(0.0, 0.25, (t * 12) % 1)
    am = math.pi / 2 - TAU * step / 12
    ah = math.pi / 2 - TAU * 2 / 12
    for a, L, w in ((ah, 0.3, 0.05), (am, 0.48, 0.035)):
        cv.line(0, 0, math.cos(a) * L, math.sin(a) * L, w + 0.02, dark)
        cv.line(0, 0, math.cos(a) * L, math.sin(a) * L, w, "#fff1c4")
    cv.ellipse(0, 0, 0.05, fill=gold, line=dark, width=0.015)
    img = over(img, cv.layer())
    return bloom(img, (3, 8, 18), 0.3, 0.8)


# ================================================================ water geyser
@fx("water_geyser", "水柱噴泉", "water", frames=36, fps=30, w=256, h=384, seed=1006,
    tags=("水", "噴發", "地面", "範圍"), desc="地面先冒泡，接著一道水柱往上衝，頂端炸開成水花，水滴灑落後水柱縮回地面。",
    anchor=(0.5, 0.88))
def water_geyser(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.8
    img = c.blank()
    up = ease_out(smooth(0.12, 0.35, t), 2) * (1 - ease_in(smooth(0.6, 0.9, t), 2))
    top = gy + 0.05 + up * 2.25
    u = (Y - gy) / max(top - gy, 0.05)
    n = c.noise(4.0, 0, -t * 4, 5)
    w = 0.16 + 0.06 * u + 0.04 * (1 - up)
    v = 1 - np.abs(X) / w + (n - 0.5) * 0.9
    v = np.where((u >= -0.02) & (u <= 1.0), v, -3) - smooth(0.85, 1.0, u) * 0.6
    # crown at top
    if up > 0.05:
        cr = np.hypot(X / 0.32, (Y - top) / 0.14) + (n - 0.5) * 0.5
        crown = (1 - cr) * 1.2 - (1 - smooth(0.15, 0.4, up)) * 3
        v = np.maximum(v, crown)
    # ground pool
    gx = np.hypot(X / 0.55, (Y - gy) / 0.12)
    pa = smooth(0.0, 0.12, t) * (1 - smooth(0.8, 1.0, t))
    pool = (1 - gx + (c.noise(5.0, 0, t, 6) - 0.5) * 0.4) - (1 - pa) * 3
    img = over(img, toon(pool, WATER[:4]))
    img = over(img, toon(v * 0.9, WATER))
    # bubbles before the burst
    cv = Canvas(c)
    if t < 0.2:
        rng = np.random.default_rng(3)
        for j in range(6):
            q = (t * 5 + rng.random()) % 1
            cv.ellipse(rng.uniform(-0.35, 0.35), gy + 0.04 + q * 0.1, 0.02 * (1 - q) + 0.008,
                       fill="#c9f3ff", line="#1f7fd0", width=0.008, alpha=1 - q)
    img = over(img, cv.layer())
    if "dr" not in st:
        st["dr"] = Particles(np.random.default_rng(c.seed), 30, origin=(0, 0), speed=(0.8, 1.8),
                             angle=(0.25, math.pi - 0.25), size=(0.016, 0.03), life=(0.5, 0.9),
                             delay=(0.0, 0.25), drag=0.8, grav=(0, -4.0))
    if t > 0.3:
        P = st["dr"]
        P.y0[:] = gy + 2.2
        px, py, vx, vy, age, alive = P.at((t - 0.3) * 1.2)
        for i in np.nonzero(alive)[0]:
            sz = P.size[i]
            a = 1 - smooth(0.7, 1.0, age[i])
            splat(img, c, px[i], py[i], sz * 1.15, hexc("#0d3a6e"), a, soft=0.2, tail=(px[i] - vx[i] * 0.03, py[i] - vy[i] * 0.03))
            splat(img, c, px[i], py[i], sz, hexc("#4fb8f0"), a, soft=0.2, tail=(px[i] - vx[i] * 0.03, py[i] - vy[i] * 0.03))
            splat(img, c, px[i] - sz * 0.3, py[i] + sz * 0.3, sz * 0.35, hexc("#ffffff"), a, soft=0.3)
    return bloom(img, (3, 8, 18), 0.3, 0.85)
