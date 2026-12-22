"""Batch 21 (2026-12-22 night): fills the thin categories (holy, explosion, earth, nature) with new effects
built on the shine kit, at the polish rounds' level."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, over, add, blur, splat, toon
from fxkit import Particles, draw_sparks, flash, cel_volume, puff_field, rock_poly
from sprites import Canvas
from shine import hot, shock, rays, glint, comet, light_dots

TAU = math.tau
HOLY = ("#ffffff", "#fff4c8", "#ffc84a", "#8a5a0a")
ICE = ("#ffffff", "#e0f8ff", "#6ad0ff", "#1a4a8a")
TOX = ("#f4ffe0", "#c8ff6a", "#5ad02a", "#1a4a0a")


# ======================================================================= holy cross
@fx("holy_cross", "聖十字審判", "holy", frames=36, fps=30, w=384, h=416, seed=2301, anchor=(0.5, 0.62),
    tags=("聖光", "十字", "命中", "淨化"),
    desc="目標身上先亮起一個小光點，接著一道金白色的大十字光柱從中心往四方展開，十字中心炸出光芒和兩圈聖光環，羽毛般的光點往上飄散，最後十字慢慢淡掉。")
def holy_cross(c, t, st):
    img = c.blank()
    k = ease_out(smooth(0.08, 0.32, t), 2)
    fade = 1 - smooth(0.6, 1.0, t)
    if t < 0.12:
        img = add(img, hot(c, smooth(0.04 + 0.1 * t / 0.12, 0.0, c.R), HOLY, sig=6, a=t / 0.12), 1.0)
    if k > 0:
        vlen, hlen = 0.95 * k, 0.55 * k
        wv = 0.07 * (1 - 0.4 * smooth(0.3, 1.0, t))
        v = smooth(wv, wv * 0.3, np.abs(c.X)) * smooth(vlen, vlen * 0.7, np.abs(c.Y - 0.05))
        h = smooth(wv * 0.9, wv * 0.25, np.abs(c.Y - 0.2)) * smooth(hlen, hlen * 0.65, np.abs(c.X))
        m = np.maximum(v, h)
        img = add(img, hot(c, m, HOLY, sig=10, a=fade), 1.0)
        img = add(img, layer(hexc("#ffe08a"), smooth(1.0, 0.0, np.hypot(c.X / 0.7, (c.Y - 0.1) / 0.9)) * 0.22 * fade), 1.0)
    q = (t - 0.2) / 0.5
    if 0 < q < 1:
        for j, d0 in enumerate((0.0, 0.12)):
            qq = q - d0
            if 0 < qq < 1:
                img = add(img, shock(c, 0, 0.2, 0.08 + 0.7 * ease_out(qq, 2), 0.018, HOLY, a=(1 - qq) ** 1.2, sig=6), 1.0)
        img = add(img, rays(c, 0, 0.2, 12, 0.08, 0.5 + 0.4 * q, 12, c.seed, q, "#fff4d0", a=0.7 * (1 - q)), 1.0)
        if q < 0.3:
            img = add(img, glint(c, 0, 0.2, 0.6, "#fffbe8", a=1 - q / 0.3, rot=0.0), 1.0)
    if "f" not in st:
        r = np.random.default_rng(c.seed)
        st["f"] = [(r.uniform(-0.45, 0.45), r.uniform(-0.3, 0.4), r.uniform(0.25, 0.6), r.uniform(0.5, 1.0), r.uniform(0, TAU)) for _ in range(18)]
    cv = Canvas(c)
    pts = []
    for x0, y0, d0, sp, ph in st["f"]:
        q = (t - d0) / 0.45
        if 0 < q < 1:
            x, y = x0 + 0.06 * math.sin(q * 6 + ph), y0 + q * 0.5 * sp
            cv.sprite("petal", x, y, 0.035, ang=ph + q * 3, fill="#fffbe8", line="#d8a83a", alpha=(1 - q) * 0.9, lw=0.1)
            pts.append((x, y, 0.006))
    img = over(img, cv.layer())
    light_dots(img, c, pts, "#ffd86a", "#ffffff", a=0.8)
    return img


# ==================================================================== frost explosion
@fx("explosion_frost", "寒冰爆裂", "explosion", frames=36, fps=30, w=384, seed=2302,
    tags=("冰", "爆炸", "範圍", "冰凍"),
    desc="中心一顆冰藍色光核往內收再猛然炸開：冰晶碎片向外噴射、白色冷霧翻滾擴散、地面結出一圈霜環，最後冰屑閃著光慢慢落下。")
def explosion_frost(c, t, st):
    img = c.blank()
    if t < 0.15:
        k = t / 0.15
        img = add(img, hot(c, smooth(0.16 * (1 - 0.6 * k), 0.0, c.R), ICE, sig=8, a=0.6 + 0.4 * k), 1.0)
        img = add(img, shock(c, 0, 0, 0.5 * (1 - k) + 0.1, 0.01, ICE, a=k, sig=4), 1.0)
        return img
    q = (t - 0.15) / 0.85
    e = ease_out(q, 2.4)
    # cold fog
    d = puff_field(c, 0, 0, 0.3 + 0.55 * e, q * 0.6, c.seed, 0.55, 1.4) - ease_in(q, 1.6) * 1.2
    img = over(img, cel_volume(c, d * 0.7, ("#4a6a9a", "#8ab8e0", "#d8f0ff", "#ffffff"), depth=0.03, soft=0.012,
                               alpha=0.8 * (1 - smooth(0.6, 1.0, q))))
    # frost ring on the ground plane
    img = add(img, shock(c, 0, -0.05, 0.15 + 0.75 * e, 0.025, ICE, sy=0.4, a=(1 - q) ** 1.1, sig=6), 1.0)
    img = add(img, shock(c, 0, 0, 0.1 + 0.9 * e, 0.012, ICE, a=(1 - q) ** 1.6, sig=4), 1.0)
    if q < 0.35:
        k = q / 0.35
        img = add(img, hot(c, smooth(0.25 * (1 - k) + 0.04, 0.0, c.R), ICE, sig=10, a=1 - k), 1.0)
        img = add(img, rays(c, 0, 0, 10, 0.06, 0.6 + 0.4 * k, 12, c.seed, k, "#e8fbff", a=0.8 * (1 - k)), 1.0)
        img = add(img, glint(c, 0, 0, 0.6, "#f0fbff", a=1 - k, rot=0.3), 1.0)
    # ice shards
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(r.uniform(0, TAU), r.uniform(0.9, 1.7), r.uniform(0.035, 0.065), r.uniform(-3, 3)) for _ in range(16)]
        st["p"] = Particles(r, 40, speed=(0.6, 1.8), size=(0.004, 0.009), life=(0.5, 1.0), drag=1.4, grav=(0, -0.6))
    cv = Canvas(c)
    for a0, sp, sz, spin in st["s"]:
        dd = sp * (1 - math.exp(-2.6 * q)) / 2.6 * 1.6
        x, y = math.cos(a0) * dd, math.sin(a0) * dd - 0.25 * q * q
        cv.sprite("diamond", x, y, sz * (1 - 0.5 * q), ang=a0 + spin * q, sx=0.45, fill="#d8f4ff", line="#3a7ab8", hi="#ffffff",
                  alpha=1 - smooth(0.6, 1.0, q), lw=0.12)
    img = over(img, cv.layer())
    draw_sparks(img, c, st["p"], q, hexc("#a8e4ff") * 1.3, "#ffffff", tail=0.03)
    return img


# =================================================================== toxic explosion
@fx("explosion_toxic", "劇毒爆裂", "explosion", frames=40, fps=30, w=384, seed=2303,
    tags=("毒", "爆炸", "範圍", "持續"),
    desc="一顆冒泡的綠色毒囊膨脹到破掉：螢光綠的毒液濺向四周、翻滾的毒霧往外推開，霧裡冒出一顆顆發光毒泡，最後沉成一攤冒泡的毒沼慢慢淡掉。")
def explosion_toxic(c, t, st):
    img = c.blank()
    if t < 0.18:
        k = ease_in(t / 0.18, 2)
        d = 1 - c.R / (0.1 + 0.12 * k) + (c.noise(6, 0, t, c.seed) - 0.5) * 0.35
        img = over(img, cel_volume(c, d, ("#1a4a0a", "#4aa82a", "#9aff4a", "#eaffc0"), depth=0.03, rim="#0a2a04"))
        img = add(img, layer(hexc("#8aff3a"), smooth(0.4, 0.0, c.R) * 0.25 * k), 1.0)
        return img
    q = (t - 0.18) / 0.82
    e = ease_out(q, 2.2)
    # pool on the ground
    pool = 1 - np.hypot(c.X / (0.55 * e + 0.1), (c.Y + 0.25) / (0.18 * e + 0.04)) + (c.noise(4, 1, 0, c.seed) - 0.5) * 0.4
    pl = toon(pool - (1 - smooth(0.0, 0.1, q)) * 2, [(0.0, "#1a3a0a"), (0.2, "#3a8a1a"), (0.55, "#7ae03a")])
    img = over(img, pl * (1 - smooth(0.6, 1.0, q)))
    # fog
    d = puff_field(c, 0, 0.05, 0.3 + 0.5 * e, q * 0.5, c.seed + 2, 0.6, 1.5) - ease_in(q, 1.5) * 1.3
    img = over(img, cel_volume(c, d * 0.6, ("#1e3a10", "#3e7a22", "#7ac83a", "#c8ff8a"), depth=0.03, soft=0.012, alpha=0.88))
    img = add(img, shock(c, 0, 0, 0.12 + 0.75 * e, 0.02, TOX, a=(1 - q) ** 1.3, sig=6), 1.0)
    if q < 0.3:
        k = q / 0.3
        img = add(img, hot(c, smooth(0.22 * (1 - k) + 0.03, 0.0, c.R), TOX, sig=9, a=1 - k), 1.0)
        img = add(img, glint(c, 0, 0, 0.45, "#f0ffd8", a=1 - k, rot=0.4), 1.0)
    # splashes and bubbles
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = Particles(r, 30, speed=(1.0, 2.2), size=(0.01, 0.02), life=(0.35, 0.7), drag=2.0, grav=(0, -2.5))
        st["b"] = [(r.uniform(-0.5, 0.5), r.uniform(-0.3, 0.2), r.uniform(0.1, 0.8), r.uniform(0.02, 0.04)) for _ in range(14)]
    draw_sparks(img, c, st["p"], q, hexc("#9aff4a") * 1.2, "#eaffc0", tail=0.06)
    pts = []
    for x, y, d0, s in st["b"]:
        b = (q - d0) / 0.25
        if 0 < b < 1:
            r_ = s * (0.4 + 0.6 * b)
            img = add(img, shock(c, x, y + 0.1 * b, r_, 0.006, TOX, a=1 - b * b, sig=2), 1.0)
            pts.append((x - r_ * 0.4, y + 0.1 * b + r_ * 0.4, 0.004))
    light_dots(img, c, pts, "#c8ff8a", "#ffffff", a=0.9)
    return img


# ======================================================================== stone pillar
@fx("stone_pillar", "破土石柱", "earth", frames=36, fps=30, w=320, h=416, seed=2304, anchor=(0.5, 0.82),
    tags=("土", "地面", "擊飛", "石頭"),
    desc="地面先裂出一圈發亮的裂縫，接著一根尖尖的岩柱猛然破土衝上來，碎石和塵土往四周噴，柱頂閃一下，停一會兒再崩成碎塊沉回地面。")
def stone_pillar(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.62
    # cracks glow
    if t < 0.6:
        a = smooth(0.0, 0.1, t) * (1 - smooth(0.4, 0.6, t))
        A = np.arctan2(c.Y - gy, c.X)
        crack = (0.5 + 0.5 * np.cos(A * 7 + (c.noise(5, 0, 0, c.seed) - 0.5) * 6)) ** 18
        D = np.hypot(c.X, (c.Y - gy) / 0.3)
        m = crack * smooth(0.55, 0.1, D) * (D > 0.05)
        img = add(img, hot(c, m, ("#fff0c0", "#ffb04a", "#c8501a", "#4a1a0a"), sig=4, a=a), 1.0)
    # pillar
    rise = ease_out(smooth(0.12, 0.3, t), 3) * (1 - ease_in(smooth(0.72, 0.95, t), 2))
    if rise > 0.01:
        H = 1.05 * rise
        u = np.clip((c.Y - gy) / max(H, 1e-3), 0, 1)
        half = 0.24 * (1 - u) ** 0.75 + 0.012
        jag = (c.noise(14, 0, 0, c.seed + 3) - 0.5) * 0.05
        d = (half - np.abs(c.X + jag)) / 0.24
        d = np.where((c.Y >= gy - 0.02) & (c.Y <= gy + H), d, -1)
        img = over(img, cel_volume(c, d, ("#3a2a22", "#6a5040", "#a88a6a", "#e0c8a0"), depth=0.02, rim="#1a0e08"))
        if 0.25 < t < 0.45:
            k = (t - 0.25) / 0.2
            img = add(img, glint(c, 0, gy + H, 0.3, "#fff0d0", a=1 - k, rot=0.3), 1.0)
    if 0.14 < t < 0.6:
        q = (t - 0.14) / 0.46
        img = add(img, shock(c, 0, gy, 0.1 + 0.6 * ease_out(q, 2), 0.02, ("#fff0d0", "#d8b08a", "#8a6a4a", "#3a2a1a"), sy=0.3,
                             a=(1 - q) * 0.8, sig=5), 1.0)
    # debris and dust
    if "r" not in st:
        r = np.random.default_rng(c.seed)
        st["r"] = Particles(r, 14, origin=(0, gy + 0.05), speed=(1.0, 2.2), angle=(0.3, math.pi - 0.3), size=(0.03, 0.06),
                            life=(0.6, 1.0), delay=(0.14, 0.2), drag=1.0, grav=(0, -4.0))
        st["polys"] = [rock_poly(r, 6, 0.35) for _ in range(14)]
        st["d"] = Particles(r, 30, origin=(0, gy), speed=(0.5, 1.2), angle=(0.1, math.pi - 0.1), size=(0.006, 0.012),
                            life=(0.4, 0.8), delay=(0.14, 0.22), drag=2.5)
    cv = Canvas(c)
    xs, ys, _, _, age, alive = st["r"].at(t)
    for i in np.nonzero(alive)[0]:
        if ys[i] < gy - 0.05:
            continue
        cv.sprite(st["polys"][i], float(xs[i]), float(ys[i]), float(st["r"].size[i]), ang=float(t * 9 + i), fill="#7a5a44",
                  line="#1a0e08", hi="#c8a880", alpha=float(1 - age[i] ** 3), lw=0.14)
    img = over(img, cv.layer())
    draw_sparks(img, c, st["d"], t, hexc("#d8c0a0"), None, tail=0.03)
    return img
