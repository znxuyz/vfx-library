"""Twelfth batch: Eastern wuxia.

sword qi, palm wave, golden bell, flying swords, lotus bloom, seal stamp,
qi aura (loop), dragon spirit.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat, blur
from fxkit import flash, Particles, draw_sparks, ring, cel_volume, stroke_mask, energy
from registry import fx
from sprites import Canvas


def _sword(cv, x, y, s, ang, alpha=1.0, blade="#e8f4ff", edge="#4a6a9a", guard="#ffcf3a"):
    """Small straight jian pointing along ang (radians), centred on the blade."""
    pts = [(-0.55, -0.07), (0.85, -0.07), (1.0, 0.0), (0.85, 0.07), (-0.55, 0.07)]
    cv.sprite(pts, x, y, s, ang=ang, fill=blade, line=edge, alpha=alpha, lw=0.05)
    gx, gy = x + math.cos(ang) * -0.55 * s, y + math.sin(ang) * -0.55 * s
    cv.sprite([(-0.05, -0.22), (0.05, -0.22), (0.05, 0.22), (-0.05, 0.22)], gx, gy, s, ang=ang,
              fill=guard, line="#6a4a10", alpha=alpha, lw=0.05)
    hx, hy = x + math.cos(ang) * -0.75 * s, y + math.sin(ang) * -0.75 * s
    cv.sprite([(-0.2, -0.05), (0.2, -0.05), (0.2, 0.05), (-0.2, 0.05)], hx, hy, s, ang=ang,
              fill="#7a3a2a", line="#3a1a10", alpha=alpha, lw=0.05)


# ==================================================================== sword qi
@fx("sword_qi", "劍氣", "oriental", frames=28, fps=30, w=512, h=256, seed=1401,
    tags=("武俠", "劍", "飛行", "斬擊", "直線"),
    desc="一道藍白色的月牙形劍氣從左邊揮出往右飛，後面拖著殘影和細碎光點，飛到右邊散成光絲，左邊對準劍。",
    anchor=(0.1, 0.5))
def sword_qi(c, t, st):
    img = c.blank()
    q = ease_out(np.clip(t / 0.75, 0, 1), 1.3)
    hx = -0.75 + 1.6 * q
    fade = 1 - smooth(0.7, 1.0, t)
    for k, (lag, a) in enumerate(((0.0, 1.0), (0.12, 0.45), (0.24, 0.2))):
        cx = hx - lag
        R = np.hypot((c.X - cx + 0.32) * 1.0, c.Y * 1.0)
        cres = 1 - np.abs(R - 0.34) / (0.07 * (1 - np.clip(np.abs(c.Y) / 0.36, 0, 1)) ** 0.7 + 1e-3)
        cres = np.where(c.X > cx - 0.12, cres, -2) - smooth(0.3, 0.38, np.abs(c.Y)) * 2
        n = c.noise(2, -t * 3, 0, 4 + k)
        cres = cres + (n - 0.5) * 0.4
        if k == 0:
            img = over(img, layer(hexc("#6ab0ff"), smooth(-1.2, 0.2, cres) * 0.35 * fade))
            img = over(img, toon(cres - (1 - fade) * 2, [(0.0, "#3a7ae0"), (0.3, "#9fd8ff"), (0.65, "#ffffff")]))
        else:
            img = over(img, layer(hexc("#9fd8ff"), smooth(0.0, 0.4, cres) * a * fade))
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(-0.3, 0.3), r.uniform(0, 1), r.uniform(0.006, 0.014)) for _ in range(30)]
    for y0, ph, s in st["p"]:
        lag = ph * 0.6
        x = hx - 0.15 - lag
        if x < -0.95:
            continue
        a = (1 - ph) * fade
        splat(img, c, x, y0 * (1 - ph * 0.3), s, hexc("#cfeaff"), a, soft=0.4, tail=(x - 0.05, y0), core=hexc("#ffffff"))
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ================================================================== palm wave
@fx("palm_wave", "降龍掌風", "oriental", frames=30, fps=30, w=384, h=256, seed=1402,
    tags=("武俠", "掌", "衝擊", "近戰"),
    desc="一個金色的大手掌印往前推出，四周一圈圈氣浪擴散，掌印後面帶著龍形的氣流，打到底時炸開金光。",
    anchor=(0.15, 0.5))
def palm_wave(c, t, st):
    img = c.blank()
    q = ease_out(np.clip(t / 0.4, 0, 1), 2.2)
    px = -0.65 + 1.05 * q
    burst = np.clip((t - 0.38) / 0.4, 0, 1)
    fade = 1 - smooth(0.7, 1.0, t)
    s = 0.22 * (0.5 + 0.5 * q) * (1 + 0.4 * burst)
    for i in range(4):
        rq = np.clip((t - i * 0.08) / 0.5, 0, 1)
        if 0 < rq < 1:
            rr = 0.1 + 0.5 * ease_out(rq, 2)
            img = over(img, layer(hexc("#ffe08a"), ring(c, rr, 0.02, cx=px - 0.05, cy=0) * (1 - rq) * 0.8 *
                                  smooth(px - 0.1, px - 0.5, c.X)))
    trail = 1 - np.abs(c.Y + 0.05 * np.sin(c.X * 10 - t * 20)) / 0.16 + (c.noise(2, -t * 4, 0, 3) - 0.5) * 0.6
    trail = np.where((c.X < px) & (c.X > px - 0.9 * q), trail, -2) - smooth(px - 0.2, px - 0.9, c.X) * 1.2
    img = over(img, toon(trail - (1 - fade) * 2, [(0.0, "#e0a02a"), (0.35, "#ffd25a"), (0.7, "#fff4c0")]))
    cv = Canvas(c)
    palm = [(-0.55, -0.6), (-0.6, 0.2), (-0.75, 0.55), (-0.62, 0.62), (-0.45, 0.32), (-0.42, 0.9), (-0.28, 0.95),
            (-0.22, 0.42), (-0.12, 1.0), (0.02, 1.0), (0.04, 0.42), (0.16, 0.92), (0.3, 0.88), (0.24, 0.3),
            (0.42, 0.68), (0.55, 0.6), (0.4, -0.1), (0.3, -0.6)]
    a = fade * (1 - burst * 0.6)
    cv.sprite(palm, px + 0.06, 0.0, s * 1.25, ang=-math.pi / 2, fill="#ffd25a", line="#a8641a", hi="#fff4c0", alpha=a, lw=0.08)
    img = over(img, cv.layer())
    if burst > 0:
        img = over(img, flash(c, 0.4 * ease_out(burst, 2), "#fff2b0", (1 - burst) * 0.9, cx=px + 0.1))
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 30, origin=(0.5, 0), speed=(0.8, 1.8),
                                angle=(-1.3, 1.3), size=(0.01, 0.02), life=(0.3, 0.55), delay=(0.38, 0.45), drag=2.0)
        draw_sparks(img, c, st["p"], t, "#ffd25a", core="#ffffff", tail=0.05)
    return bloom(img, (3, 9, 20), 0.4, 0.75)


# ================================================================ golden bell
@fx("golden_bell", "金鐘罩", "oriental", frames=40, fps=30, w=320, h=352, seed=1403,
    tags=("武俠", "防禦", "護盾", "金", "自身"),
    desc="一口半透明的金色大鐘從上方罩下來把角色蓋住，落地時噹一聲震出波紋，鐘面有一圈圈花紋，最後慢慢淡掉。",
    anchor=(0.5, 0.9))
def golden_bell(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    drop = ease_in(np.clip(t / 0.22, 0, 1), 2)
    by = gy + 0.9 * (1 - drop)
    land = np.clip((t - 0.22) / 0.4, 0, 1)
    wob = 0.03 * math.sin(land * 30) * (1 - land)
    fade = 1 - smooth(0.75, 1.0, t)
    X, Y = c.X / (1 + wob), c.Y - by
    hb = 0.95
    w = 0.34 + 0.06 * (Y / hb) ** 2 * 0
    prof = np.where(Y < 0.18, 0.4 - 0.05 * np.clip(Y / 0.18, 0, 1), 0.4 - 0.1 * ((Y - 0.18) / 0.62) ** 1.6 -
                    0.2 * smooth(0.6, 0.8, Y))
    top = 1 - np.hypot(X / 0.22, (Y - 0.78) / 0.14)
    inside = np.maximum(1 - np.abs(X) / np.maximum(prof, 1e-3), top)
    inside = np.where((Y > 0) & (Y < 0.95), inside, -1)
    m = smooth(0.0, 0.03, inside)
    edge = smooth(0.0, 0.04, inside) * smooth(0.18, 0.04, inside)
    sh = 0.5 + 0.5 * np.cos(X / 0.4 * 2.2 + 0.6)
    a = fade * smooth(0, 0.05, t)
    img = over(img, layer(hexc("#ffd860"), m * (0.08 + 0.16 * sh) * a))
    bands = sum(smooth(0.012, 0.004, np.abs(Y - yy)) for yy in (0.08, 0.14, 0.5, 0.56)) * m
    img = over(img, layer(hexc("#ffe58a"), np.clip(bands, 0, 1) * 0.8 * a))
    dots = smooth(0.03, 0.02, np.hypot(((X + 0.25) % 0.125) - 0.0625, Y - 0.32)) * m
    img = over(img, layer(hexc("#fff4c0"), dots * 0.8 * a))
    img = over(img, layer(hexc("#ffe070"), edge * a))
    img = over(img, layer(hexc("#ffffff"), smooth(0.05, 0.0, np.abs(X + 0.22)) * m * 0.5 * a))
    if land > 0:
        for i in range(3):
            rq = np.clip(land * 1.4 - i * 0.18, 0, 1)
            if 0 < rq < 1:
                img = over(img, layer(hexc("#ffe58a"), ring(c, 0.4 + 0.5 * rq, 0.02, cx=0, cy=gy + 0.4) *
                                      (1 - rq) * 0.7))
        img = over(img, flash(c, 0.5, "#fff2b0", (1 - land) ** 3 * 0.6, cx=0, cy=gy))
    return bloom(img, (3, 9, 20), 0.35, 0.75)


# ============================================================== flying swords
@fx("flying_swords", "萬劍歸宗", "oriental", frames=40, fps=30, w=320, h=384, seed=1404,
    tags=("武俠", "劍", "範圍", "從天而降", "大招"),
    desc="空中先浮現一圈發光的飛劍，劍尖朝下停一下，再一把接一把插向地面中心，每插一把冒出一點光，最後一起碎成光點。",
    anchor=(0.5, 0.9))
def flying_swords(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(r.uniform(-0.75, 0.75), r.uniform(0.55, 1.05), r.uniform(-0.28, 0.28), 0.25 + i * 0.035,
                    r.uniform(0.18, 0.24)) for i in range(14)]
    cv = Canvas(c)
    hits = []
    fade = 1 - smooth(0.82, 1.0, t)
    for i, (x0, y0, xe, t0, s) in enumerate(st["s"]):
        appear = smooth(0.02 + i * 0.008, 0.12 + i * 0.008, t)
        if appear <= 0:
            continue
        hover = 0.02 * math.sin(t * 20 + i)
        q = np.clip((t - t0) / 0.08, 0, 1)
        ex, ey = xe, gy + 0.12
        x = x0 + (ex - x0) * ease_in(q, 2)
        y = y0 + hover + (ey - (y0 + hover)) * ease_in(q, 2)
        ang = math.atan2(ey - y0, ex - x0)
        if q >= 1:
            hits.append((ex, t - t0 - 0.08))
        cv.sprite("disc", x, y, s * 0.35, fill="#9fd8ff", alpha=0.25 * appear * fade * (1 - q))
        _sword(cv, x, y, s, ang, alpha=appear * fade)
    img = over(img, layer(hexc("#9fd8ff"), smooth(0.0, 1.0, 1 - np.hypot(c.X / 0.9, (c.Y - 0.8) / 0.4)) * 0.25 *
                          smooth(0.0, 0.15, t) * (1 - smooth(0.5, 0.7, t))))
    for ex, dt in hits:
        k = np.clip(dt / 0.25, 0, 1)
        img = over(img, flash(c, 0.12 * (1 + k), "#e8f6ff", (1 - k) * 0.8, cx=ex, cy=gy + 0.02))
    img = over(img, cv.layer())
    if t > 0.75:
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed + 1), 40, origin=(0, gy + 0.2), speed=(0.4, 1.2),
                                angle=(0.3, math.pi - 0.3), size=(0.008, 0.016), life=(0.3, 0.6), delay=(0.78, 0.85),
                                drag=1.5, spread_r=0.4)
        draw_sparks(img, c, st["p"], t, "#bfe8ff", core="#ffffff", tail=0.03)
    return bloom(img, (3, 9, 20), 0.35, 0.8)


# ================================================================ lotus bloom
@fx("lotus_bloom", "蓮花綻放", "oriental", frames=40, fps=30, w=320, h=288, seed=1405,
    tags=("佛", "蓮花", "治療", "淨化", "地面"),
    desc="地上一朵粉白色的蓮花從花苞一層層打開，中間升起柔和的金光和光點，最後花瓣慢慢合起淡掉，適合治療或淨化。",
    anchor=(0.5, 0.78))
def lotus_bloom(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.56
    op = ease_out(np.clip(t / 0.4, 0, 1), 2) * (1 - ease_in(np.clip((t - 0.75) / 0.25, 0, 1), 2))
    fade = 1 - smooth(0.85, 1.0, t)
    img = over(img, layer(hexc("#ffe8a0"), smooth(1.0, 0.0, np.hypot(c.X / 0.7, (c.Y - gy) / 0.18)) * 0.4 * op))
    cv = Canvas(c)
    for i in range(7):  # leaf pad
        a = math.pi * (i / 6)
        cv.sprite("leaf", math.cos(a) * 0.42 * op, gy - 0.02, 0.1 * op + 0.001, ang=a, fill="#4aa86a",
                  line="#1e5a34", alpha=fade, sy=0.5, lw=0.1)
    for layer_i, (n, L, col, spread) in enumerate(((7, 0.3, "#f49ac0", 0.95), (5, 0.27, "#ffc4dc", 0.6),
                                                   (3, 0.22, "#fff0f4", 0.3))):
        for k in range(n):
            u = (k + 0.5) / n
            ang = math.pi * (0.5 + (u - 0.5) * spread * (0.25 + 0.75 * op))
            cv.sprite("petal", math.cos(ang) * 0.03, gy + 0.02 + layer_i * 0.01, L * (0.5 + 0.5 * op),
                      ang=ang - math.pi / 2, fill=col, line="#b0507a", hi="#ffffff", alpha=fade, lw=0.06, sx=0.95)
    img = over(img, cv.layer())
    rise = np.clip((t - 0.3) / 0.6, 0, 1)
    if rise > 0:
        beam = smooth(0.18, 0.0, np.abs(c.X)) * smooth(gy, gy + 0.1, c.Y) * smooth(gy + 0.9, gy + 0.2, c.Y)
        img = over(img, layer(hexc("#fff0b0"), beam * 0.5 * math.sin(math.pi * rise)))
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 30, origin=(0, gy + 0.1), speed=(0.2, 0.5),
                                angle=(1.2, 1.95), size=(0.008, 0.016), life=(0.5, 0.8), delay=(0.3, 0.7), drag=0.5,
                                spread_r=0.15)
        draw_sparks(img, c, st["p"], t, "#ffe58a", core="#ffffff", tail=0.0)
    return bloom(img, (3, 8, 18), 0.3, 0.8)


# ================================================================= seal stamp
@fx("seal_stamp", "封印印記", "oriental", frames=32, fps=30, w=320, h=320, seed=1406,
    tags=("封印", "印章", "定身", "道術", "狀態"),
    desc="一個朱紅色的方形大印章從上面蓋下來，啪地印出一個紅色的方框花紋，四周濺出墨點，花紋發光後淡掉，適合封印或定身。")
def seal_stamp(c, t, st):
    img = c.blank()
    down = ease_in(np.clip(t / 0.18, 0, 1), 2.5)
    hit = np.clip((t - 0.18) / 0.5, 0, 1)
    fade = 1 - smooth(0.7, 1.0, t)
    S = 0.42 * (1.6 - 0.6 * down)
    ax, ay = np.abs(c.X) / S, np.abs(c.Y) / S
    box = np.maximum(ax, ay)
    rough = (c.noise(6, 0, 0, 3) - 0.5) * 0.06
    frame_ = smooth(0.05, 0.03, np.abs(box - 0.92) + rough)
    inner = smooth(0.04, 0.025, np.abs(box - 0.74) + rough)
    glyph = 0
    for yy in (-0.4, 0.0, 0.4):
        glyph = np.maximum(glyph, smooth(0.07, 0.05, np.abs(c.Y / S - yy)) * (ax < 0.5))
    glyph = np.maximum(glyph, smooth(0.07, 0.05, np.abs(c.X / S)) * (ay < 0.55))
    glyph = np.maximum(glyph, smooth(0.07, 0.05, np.abs(np.hypot(c.X / S, c.Y / S) - 0.28)))
    glyph = glyph * (1 - smooth(0.0, 0.2, rough * 6))
    pat = np.clip(frame_ + inner + glyph * (box < 0.6), 0, 1)
    if hit == 0:
        img = over(img, layer(hexc("#d8303a"), smooth(1.0, 0.97, box) * 0.35 * down))
        img = over(img, layer(hexc("#d8303a"), pat * down * 0.6))
    else:
        glow = (1 - hit) ** 2
        img = over(img, layer(hexc("#ff5a4a"), np.clip(blur(pat, 6) * 2, 0, 1) * 0.6 * glow * fade))
        img = over(img, layer(hexc("#c8202a"), pat * fade))
        img = over(img, layer(hexc("#ffd0a0"), pat * glow * 0.8 * fade))
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 22, speed=(1.0, 2.0), size=(0.01, 0.025),
                                life=(0.2, 0.4), delay=(0.18, 0.2), drag=4, spread_r=0.4)
        x, y, vx, vy, age, alive = st["p"].at(t)
        for i in range(st["p"].n):
            if t >= st["p"].delay[i]:
                k = min(age[i], 1)
                splat(img, c, x[i], y[i], st["p"].size[i], hexc("#c8202a"), fade * (1 if k < 1 else 1), soft=0.1)
    return img


# =================================================================== qi aura
@fx("qi_aura", "真氣護體", "oriental", frames=40, fps=24, loop=True, w=256, h=320, seed=1407,
    tags=("武俠", "氣", "增益", "持續", "循環", "自身"),
    desc="角色身上冒出白藍色的真氣，像火焰一樣往上竄，周圍有氣流繞圈和往上飄的光點，可循環，適合運功或開大前的蓄氣。",
    anchor=(0.5, 0.9))
def qi_aura(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    h = c.Y - gy
    w = 0.42 * (1 - 0.25 * np.clip(h / 1.4, 0, 1))
    n = c.noise(1, 0, -t * 2, 3, X=c.X * 3, Y=c.Y * 1.6)
    u = np.abs(c.X) / np.maximum(w, 1e-3)
    v = 1 - u - (n - 0.5) * 1.1 - smooth(0.3, 1.5, h) * (0.9 + n)
    v = np.where(h > 0, v, -1) - smooth(0.12, 0.0, h) * 0.6
    img = over(img, layer(hexc("#9fd8ff"), smooth(-0.3, 0.3, v) * 0.08))
    rim = smooth(0.0, 0.08, v) * smooth(0.3, 0.1, v)
    img = over(img, layer(hexc("#6ab8ff"), smooth(0.0, 0.06, v) * smooth(0.5, 0.2, v) * 0.5))
    img = over(img, layer(hexc("#e8f6ff"), rim * 0.9))
    for k in range(2):
        ph = TAU * (t + k * 0.5)
        yy = 0.2 + 0.5 * ((t + k * 0.5) % 1)
        e = np.abs(np.hypot(c.X / 0.42, (c.Y - gy - yy) / 0.08) - 1)
        side = np.cos(np.arctan2(c.Y - gy - yy, c.X) + ph)
        img = over(img, layer(hexc("#cfeaff"), smooth(0.12, 0.0, e) * (0.4 + 0.6 * (side > 0)) * 0.6 *
                              math.sin(math.pi * ((t + k * 0.5) % 1))))
    if "d" not in st:
        r = np.random.default_rng(c.seed)
        st["d"] = [(r.uniform(-0.35, 0.35), r.random(), r.uniform(0.008, 0.016), int(r.integers(1, 3)))
                   for _ in range(18)]
    for x0, ph, s, k in st["d"]:
        q = (t * k + ph) % 1
        splat(img, c, x0 * (1 - q * 0.3), gy + 0.1 + q * 1.1, s, hexc("#cfeaff"), math.sin(math.pi * q), soft=0.4,
              core=hexc("#ffffff"))
    return bloom(img, (3, 8, 18), 0.3, 0.8)


# ============================================================== dragon spirit
@fx("dragon_spirit", "龍魂現身", "oriental", frames=44, fps=30, w=384, h=384, seed=1408,
    tags=("武俠", "龍", "召喚", "大招", "金"),
    desc="一條金色的東方神龍從地上盤旋往上竄，身體一節節帶著鱗光，龍頭在頂端張口，四周飄著祥雲光點，最後化成金光散去。",
    anchor=(0.5, 0.88))
def dragon_spirit(c, t, st):
    img = c.blank()
    gy = -0.76
    head_s = ease_out(np.clip(t / 0.55, 0, 1), 1.6)
    fade = 1 - smooth(0.78, 1.0, t)
    N = 34
    pts = []
    for i in range(N):
        s = head_s - i * 0.02
        if s < 0:
            break
        ang = s * 9.0 + 0.6
        rr = 0.42 * (1 - 0.35 * s)
        pts.append((math.cos(ang) * rr, gy + 0.05 + s * 1.35, math.sin(ang), i))
    cv = Canvas(c)
    order = sorted(pts, key=lambda p: p[2])
    for x, y, depth, i in order:
        r = 0.085 * (1 - i / N * 0.6)
        a = fade
        col = "#ffcf3a" if depth > 0 else "#d8a02a"
        cv.sprite("disc", x, y, r, fill=col, line="#8a5a10", hi="#fff4c0", alpha=a, lw=0.12)
        if i % 3 == 0:
            cv.sprite("chevron", x, y + r * 0.6, r * 0.7, ang=math.pi / 2, fill="#ff8a3a", line="#8a3a10", alpha=a, lw=0.1)
    if pts:
        x, y, depth, _ = pts[0]
        x2, y2 = pts[1][:2] if len(pts) > 1 else (x - 0.05, y - 0.05)
        ang = math.atan2(y - y2, x - x2)
        head = [(-0.4, -0.35), (0.3, -0.38), (0.75, -0.2), (0.95, -0.35), (0.8, 0.0), (1.0, 0.1), (0.6, 0.3),
                (0.2, 0.45), (0.0, 0.8), (-0.15, 0.45), (-0.5, 0.35)]
        cv.sprite(head, x, y, 0.21, ang=ang, fill="#ffcf3a", line="#8a5a10", hi="#fff4c0", alpha=fade, lw=0.08)
        ex, ey = x + 0.04 * math.cos(ang + 0.7), y + 0.04 * math.sin(ang + 0.7)
        cv.ellipse(ex, ey, 0.015, fill="#c8202a", alpha=fade)
        for side in (-1, 1):
            wa = ang + 2.6 * side
            cv.line(x, y, x + 0.22 * math.cos(wa), y + 0.22 * math.sin(wa) + 0.05, 0.006, "#fff4c0", alpha=fade)
    glow = layer(hexc("#ffd25a"), smooth(0.9, 0.0, np.hypot(c.X / 0.6, (c.Y + 0.1) / 0.8)) * 0.25 * fade *
                 smooth(0, 0.2, t))
    img = over(img, glow)
    img = over(img, cv.layer())
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 40, origin=(0, -0.2), speed=(0.2, 0.7),
                            size=(0.008, 0.016), life=(0.4, 0.8), delay=(0.1, 0.9), drag=0.8, spread_r=0.6,
                            grav=(0, 0.4))
    draw_sparks(img, c, st["p"], t, "#ffe58a", core="#ffffff", tail=0.0)
    if t > 0.78:
        img = over(img, flash(c, 0.8, "#fff2b0", (1 - smooth(0.78, 1.0, t)) * 0.4 * smooth(0.78, 0.82, t)))
    return bloom(img, (3, 9, 22), 0.4, 0.75)
