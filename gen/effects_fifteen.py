"""Fifteenth batch: rewards and UI feedback.

critical hit, gacha glow, gem sparkle, XP orbs, quest check, unlock,
medal drop, star rating.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat
from fxkit import flash, Particles, draw_sparks, ring, radial_rays, star_burst
from registry import fx
from sprites import Canvas


def _pop(q, over_=0.25):
    q = min(max(q, 0.0), 1.0)
    return ease_out(q, 3) * (1 + over_ * math.sin(q * math.pi))


# ================================================================ critical hit
@fx("crit_flash", "暴擊", "ui", frames=24, fps=30, w=320, h=288, seed=1701,
    tags=("介面", "暴擊", "命中", "爆擊"),
    desc="命中點炸出一個紅黃相間的尖刺爆星，中間跳出一個大驚嘆號抖一下，周圍斜線往外射，最後縮小淡掉，適合爆擊或弱點命中。")
def crit_flash(c, t, st):
    img = c.blank()
    s = max(_pop(t / 0.22, 0.3), 0.05)
    die = smooth(0.65, 1.0, t)
    img = over(img, flash(c, 0.5 * (1 - smooth(0, 0.2, t)) + 0.02, "#fff6d0"))
    m1 = star_burst(c, 12, 0.1 * s, 0.72 * s * (1 - die * 0.3), 0.16, rot=0.2, seed=c.seed)
    m2 = star_burst(c, 12, 0.08 * s, 0.52 * s * (1 - die * 0.3), 0.13, rot=0.2, seed=c.seed)
    img = over(img, layer(hexc("#d81a1a"), m1 * (1 - die)))
    img = over(img, layer(hexc("#ffd23a"), m2 * (1 - die)))
    # speed lines
    rays = radial_rays(c, 10, 30, seed=c.seed, phase=0.3)
    rl = rays * smooth(0.45 * s, 0.6 * s, c.R) * smooth(1.0, 0.8, c.R) * (1 - smooth(0.2, 0.6, t))
    img = over(img, layer(hexc("#ffffff"), rl))
    cv = Canvas(c)
    js = 0.03 * math.sin(t * 90) * (1 - smooth(0.2, 0.4, t))
    k = s * (1 - die)
    cv.sprite([(-0.35, 1), (0.35, 1), (0.18, -0.35), (-0.18, -0.35)], js, -0.02 * k, 0.28 * k,
              fill="#ffffff", line="#7a0a0a", lw=0.12)
    cv.ellipse(js, -0.24 * k, 0.06 * k, fill="#ffffff", line="#7a0a0a", width=0.025 * k)
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.3, 0.85)


# ================================================================== gacha glow
@fx("gacha_glow", "稀有抽卡光", "reward", frames=56, fps=30, w=320, h=416, seed=1702,
    tags=("獎勵", "抽卡", "稀有", "SSR", "彩虹"),
    desc="地上的魔法陣先轉起來，接著一道彩虹光柱沖天，一張發光卡片從光裡翻轉落下停在中間，背後放射金光和彩色碎星。",
    anchor=(0.5, 0.9))
def gacha_glow(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.82
    pil = smooth(0.12, 0.25, t) * (1 - smooth(0.5, 0.7, t))
    hue = c.Y * 2.5 - t * 8
    rgb = np.stack([0.65 + 0.35 * np.sin(hue), 0.65 + 0.35 * np.sin(hue + 2.1), 0.65 + 0.35 * np.sin(hue + 4.2)],
                   -1).astype(np.float32)
    w = 0.12 + 0.18 * pil
    img = over(img, layer(rgb, smooth(w, w * 0.2, np.abs(c.X)) * (c.Y > gy) * pil * 0.85))
    img = over(img, layer(hexc("#ffffff"), smooth(w * 0.4, 0.0, np.abs(c.X)) * (c.Y > gy) * pil))
    # ground circle
    cf = smooth(0.0, 0.1, t) * (1 - smooth(0.85, 1.0, t))
    X, Y = c.X, (c.Y - gy) / 0.25
    Rg = np.hypot(X, Y)
    ang = np.arctan2(Y, X)
    tick = (np.sin(ang * 16 + t * 12) > 0.4) * 1.0
    gm = smooth(0.02, 0.008, np.abs(Rg - 0.6)) + smooth(0.02, 0.008, np.abs(Rg - 0.5)) * tick
    img = over(img, layer(hexc("#ffd84a"), gm * cf))
    # card
    cq = (t - 0.4) / 0.25
    if cq > 0:
        cy = gy + 0.95 + 0.6 * (1 - ease_out(min(cq, 1), 2))
        flip = math.cos(min(cq, 1) * math.pi * 3)
        sx = max(abs(flip), 0.05)
        back = flip < 0 and cq < 1
        rays = radial_rays(c, 12, 6, seed=c.seed, phase=t * 2)
        glow = smooth(0.85, 0.15, np.hypot(c.X, c.Y - cy)) * min(cq, 1) * (1 - smooth(0.85, 1.0, t))
        img = over(img, layer(hexc("#ffe08a"), rays * glow * 0.8))
        img = over(img, layer(hexc("#fff2c0"), glow * 0.35))
        cv = Canvas(c)
        a = 1 - smooth(0.88, 1.0, t)
        rect = [(-0.62, -1), (0.62, -1), (0.62, 1), (-0.62, 1)]
        if back:
            cv.sprite(rect, 0, cy, 0.3, fill="#5a3aa8", line="#ffd84a", lw=0.06, sx=sx, alpha=a)
            cv.sprite("star4", 0, cy, 0.12, fill="#ffd84a", line="#ffd84a", sx=sx, alpha=a)
        else:
            cv.sprite(rect, 0, cy, 0.3, fill="#fff8e6", line="#ffb020", lw=0.06, sx=sx, alpha=a,
                      shine=-0.6 + 2.0 * smooth(0.7, 0.85, t))
            cv.sprite("star5", 0, cy + 0.05, 0.13, fill="#ffd84a", line="#a86a00", hi="#fff6c0", sx=sx, alpha=a)
            for i in range(3):
                cv.sprite("star5", (-0.08 + 0.08 * i) * sx, cy - 0.19, 0.035, fill="#ff5a8e", line="#8a0a3a", alpha=a)
        img = over(img, cv.layer())
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 50, origin=(0, gy + 0.95), speed=(0.5, 1.3),
                            angle=(0, TAU), size=(0.01, 0.02), life=(0.4, 0.7), delay=(0.62, 0.72), drag=2,
                            grav=(0, -0.4), spread_r=0.2)
    x, y, vx, vy, age, alive = st["p"].at(t)
    cols = ("#ff6a8a", "#6ac0ff", "#ffd84a", "#7ad87a", "#c07aff")
    for i in np.nonzero(alive)[0]:
        splat(img, c, x[i], y[i], st["p"].size[i] * (1 - age[i] * 0.5), hexc(cols[i % 5]), 1 - age[i], soft=0.3,
              core=hexc("#ffffff"))
    return bloom(img, (3, 9, 22), 0.35, 0.8)


# ================================================================= gem sparkle
@fx("gem_sparkle", "寶石閃耀", "reward", frames=36, fps=24, loop=True, w=224, h=224, seed=1703,
    tags=("獎勵", "寶石", "鑽石", "閃光", "循環"),
    desc="一顆藍色切面寶石上下輕輕浮動，光澤從左上掃到右下，旁邊不時冒出十字閃光，原地循環，適合寶石、鑽石或稀有道具。")
def gem_sparkle(c, t, st):
    img = c.blank()
    y0 = 0.04 * math.sin(t * TAU)
    img = over(img, layer(hexc("#6ac8ff"), smooth(0.6, 0.0, np.hypot(c.X, c.Y - y0)) * 0.22))
    cv = Canvas(c)
    s = 0.42
    outline = [(-0.9, 0.35), (-0.5, 0.75), (0.5, 0.75), (0.9, 0.35), (0, -0.85)]
    cv.sprite(outline, 0, y0, s, fill="#3a9aff", line="#0a2a6a", lw=0.07,
              shine=-0.6 + 2.2 * ((t * 1.0) % 1))
    facets = [([(-0.5, 0.75), (-0.25, 0.35), (-0.9, 0.35)], "#7ac8ff"),
              ([(-0.5, 0.75), (0.5, 0.75), (0.25, 0.35), (-0.25, 0.35)], "#b8e6ff"),
              ([(0.5, 0.75), (0.9, 0.35), (0.25, 0.35)], "#5ab0ff"),
              ([(-0.9, 0.35), (-0.25, 0.35), (0, -0.85)], "#2a7ae0"),
              ([(-0.25, 0.35), (0.25, 0.35), (0, -0.85)], "#5ab8ff"),
              ([(0.25, 0.35), (0.9, 0.35), (0, -0.85)], "#1a5ac0")]
    for pts, col in facets:
        cv.sprite([(x * s * 0.9, y * s * 0.9) for x, y in pts], 0, y0, 1, fill=col, line=col, lw=0.001, alpha=0.85)
    for i, (x, y, ph) in enumerate(((-0.42, 0.32, 0.0), (0.4, 0.12, 0.35), (0.1, 0.48, 0.65), (-0.2, -0.38, 0.85))):
        u = (t + ph) % 1
        tw = max(0, math.sin(u * TAU)) ** 2
        cv.sprite("star4", x, y + y0, 0.11 * tw, ang=0.3 * i, fill="#ffffff", line="#ffffff", lw=0.01, alpha=tw)
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.3, 0.85)


# ===================================================================== xp orbs
@fx("xp_orbs", "經驗值吸收", "reward", frames=40, fps=30, w=320, h=320, seed=1704,
    tags=("獎勵", "經驗值", "吸收", "光球"),
    desc="打倒敵人後周圍噴出一把綠色經驗光球，停一下後全部繞著弧線被吸向中心，吸到時中心閃一圈綠光，適合拿經驗或吸收能量。")
def xp_orbs(c, t, st):
    img = c.blank()
    if "o" not in st:
        r = np.random.default_rng(c.seed)
        st["o"] = [(r.uniform(0, TAU), r.uniform(0.35, 0.75), r.uniform(0.0, 0.15), r.uniform(0.018, 0.032),
                    r.choice([-1, 1])) for _ in range(22)]
    hit = 0.0
    for a0, d0, dl, s, sg in st["o"]:
        q1 = np.clip(t / 0.25, 0, 1)
        q2 = np.clip((t - 0.35 - dl) / 0.3, 0, 1)
        d = d0 * ease_out(q1, 2) * (1 - ease_in(q2, 2))
        a = a0 + sg * 1.6 * q2
        x, y = math.cos(a) * d, math.sin(a) * d + 0.06 * math.sin(t * 9 + a0) * (1 - q2)
        if q2 >= 1:
            hit = max(hit, 1 - (t - 0.65 - dl) / 0.2)
            continue
        tx = x + math.cos(a) * 0.05 * q2 * 1.5
        ty = y + math.sin(a) * 0.05 * q2 * 1.5
        splat(img, c, x, y, s, hexc("#5aff7a"), 1.0, soft=0.35, tail=(tx, ty) if q2 > 0 else None,
              core=hexc("#eaffd8"))
    tt = np.clip((t - 0.6) / 0.35, 0, 1)
    if tt > 0:
        img = over(img, flash(c, 0.2 + 0.1 * tt, "#bfffb0", a=(1 - tt) * 0.8))
        img = over(img, layer(hexc("#7aff8a"), ring(c, 0.1 + 0.5 * ease_out(tt, 2), 0.02) * (1 - tt)))
    del hit
    return bloom(img, (2, 6, 14), 0.5, 0.65)


# ================================================================= quest check
@fx("quest_check", "任務完成", "ui", frames=40, fps=30, w=256, h=256, seed=1705,
    tags=("介面", "任務", "完成", "打勾", "成功"),
    desc="綠色圓章彈出來，裡面一筆畫出白色勾勾，外圍光環擴散，四周彈出小彩紙，最後輕輕縮小淡掉，適合任務完成或答對。")
def quest_check(c, t, st):
    img = c.blank()
    s = _pop(t / 0.25, 0.2) * (1 - ease_in(smooth(0.8, 1.0, t), 2))
    cv = Canvas(c)
    cv.ellipse(0, -0.02, 0.5 * s, fill="#0f6a3a")
    cv.ellipse(0, 0, 0.5 * s, fill="#2ac86a", line="#0f6a3a", width=0.04 * s)
    cv.ellipse(-0.12 * s, 0.14 * s, 0.22 * s, fill="#6ae89a", alpha=0.5, sy=0.6)
    img = over(img, cv.layer())
    dq = np.clip((t - 0.2) / 0.2, 0, 1)
    if dq > 0 and s > 0.02:
        p0, p1, p2 = (-0.22 * s, 0.0), (-0.06 * s, -0.17 * s), (0.25 * s, 0.2 * s)
        pts = [p0]
        if dq < 0.35:
            u = dq / 0.35
            pts.append((p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u))
        else:
            u = (dq - 0.35) / 0.65
            pts += [p1, (p1[0] + (p2[0] - p1[0]) * u, p1[1] + (p2[1] - p1[1]) * u)]
        cv2 = Canvas(c)
        cv2.polyline(pts, 0.1 * s, "#ffffff")
        for x, y in pts:
            cv2.ellipse(x, y, 0.05 * s, fill="#ffffff")
        img = over(img, cv2.layer())
    rq = np.clip((t - 0.4) / 0.4, 0, 1)
    if rq > 0:
        img = over(img, layer(hexc("#9affc0"), ring(c, 0.5 + 0.4 * ease_out(rq, 2), 0.02) * (1 - rq)))
        cv3 = Canvas(c)
        cols = ("#ffd23a", "#ff6a8a", "#6ac0ff", "#7ad87a")
        for i in range(12):
            a = TAU * i / 12 + 0.2
            d = 0.55 + 0.35 * ease_out(rq, 2)
            cv3.sprite("rect", math.cos(a) * d, math.sin(a) * d - 0.15 * rq * rq, 0.035, ang=a + rq * 6,
                       fill=cols[i % 4], line=cols[i % 4], lw=0.01, alpha=1 - rq)
        img = over(img, cv3.layer())
    return bloom(img, (2, 6), 0.15, 0.9)


# ================================================================= unlock lock
@fx("unlock_burst", "解鎖", "ui", frames=40, fps=30, w=256, h=288, seed=1706,
    tags=("介面", "解鎖", "開啟", "新功能"),
    desc="一個金色大鎖頭抖兩下，鎖環彈開往上翹，鎖頭發光後碎成光點往外散，留下一圈金光，適合解鎖新關卡或新功能。")
def unlock_burst(c, t, st):
    img = c.blank()
    shake = math.sin(t * 80) * 0.15 * smooth(0.05, 0.12, t) * (1 - smooth(0.3, 0.35, t))
    open_ = ease_out(np.clip((t - 0.35) / 0.12, 0, 1), 3)
    brk = np.clip((t - 0.6) / 0.4, 0, 1)
    cv = Canvas(c)
    a = 1 - smooth(0.0, 0.15, brk)
    if a > 0:
        cx, cy = 0.0, -0.12
        ca, sa = math.cos(shake), math.sin(shake)
        # shackle: an arch, lifted and rotated when open
        lift = 0.12 * open_
        pts = []
        for i in range(13):
            ang = math.pi * i / 12
            pts.append((math.cos(ang) * 0.2, 0.18 + math.sin(ang) * 0.22 + lift))
        pts = [(-0.2, 0.05 + lift * (0 if open_ < 0.5 else 1))] + pts[::-1] + [(0.2, 0.05)]
        pts = pts[::-1]
        if open_ > 0:
            piv = (0.2, 0.05)
            rot = 0.6 * open_
            cr, sr = math.cos(rot), math.sin(rot)
            pts = [(piv[0] + (x - piv[0]) * cr - (y - piv[1]) * sr, piv[1] + (x - piv[0]) * sr + (y - piv[1]) * cr)
                   for x, y in pts]
        pts = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]
        cv.polyline(pts, 0.09, "#6a4a10", alpha=a)
        cv.polyline(pts, 0.055, "#e6e9ef", alpha=a)
        body = [(-0.34, -0.3), (0.34, -0.3), (0.34, 0.12), (-0.34, 0.12)]
        cv.sprite(body, cx, cy, 1, ang=shake, fill="#ffc83a", line="#6a4a10", hi=None, lw=0.04, alpha=a,
                  shine=-0.5 + 2 * smooth(0.45, 0.6, t))
        cv.ellipse(cx + 0.0, cy - 0.05, 0.06, fill="#6a4a10", alpha=a)
        cv.sprite([(-0.25, 0), (0.25, 0), (0.12, -1), (-0.12, -1)], cx, cy - 0.08, 0.12, ang=shake,
                  fill="#6a4a10", line="#6a4a10", lw=0.01, alpha=a)
    img = over(img, cv.layer())
    gl = smooth(0.45, 0.6, t) * (1 - smooth(0.7, 1.0, t))
    img = over(img, flash(c, 0.6, "#ffe08a", a=gl * 0.5, cy=-0.12))
    if brk > 0:
        img = over(img, layer(hexc("#ffe08a"), ring(c, 0.2 + 0.6 * ease_out(brk, 2), 0.025, cy=-0.12) * (1 - brk)))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 40, origin=(0, -0.12), speed=(0.6, 1.4),
                            angle=(0, TAU), size=(0.012, 0.024), life=(0.3, 0.5), delay=(0.6, 0.66), drag=2.0,
                            grav=(0, -0.5), spread_r=0.3)
    draw_sparks(img, c, st["p"], t, "#ffd23a", core="#ffffff", tail=0.03)
    return bloom(img, (2, 6, 14), 0.3, 0.8)


# =================================================================== medal drop
@fx("medal_drop", "獲得獎牌", "reward", frames=48, fps=30, w=256, h=320, seed=1707,
    tags=("獎勵", "獎牌", "成就", "第一名"),
    desc="一面掛著紅藍緞帶的金牌從上面掉下來彈兩下，停住後牌面閃過一道亮光，背後轉出金色光芒，適合成就解鎖或第一名。",
    anchor=(0.5, 0.5))
def medal_drop(c, t, st):
    img = c.blank()
    q = np.clip(t / 0.35, 0, 1)
    # bounce
    if q < 1:
        y = 1.0 * (1 - ease_in(min(q / 0.55, 1), 2)) if q < 0.55 else 0.12 * math.sin((q - 0.55) / 0.45 * math.pi)
    else:
        y = 0.0
    y += -0.05
    die = smooth(0.85, 1.0, t)
    rays = radial_rays(c, 10, 6, seed=c.seed, phase=t * 3)
    rg = smooth(0.35, 0.5, t) * (1 - die)
    img = over(img, layer(hexc("#ffe08a"), rays * smooth(0.8, 0.2, np.hypot(c.X, c.Y - y + 0.15)) * rg * 0.7))
    cv = Canvas(c)
    a = 1 - die
    cv.sprite([(-0.5, 1), (-0.1, 1), (0.25, -0.2), (-0.1, -0.2)], -0.05, y + 0.25, 0.3, fill="#d83a3a",
              line="#5a0a0a", lw=0.05, alpha=a)
    cv.sprite([(0.1, 1), (0.5, 1), (0.1, -0.2), (-0.25, -0.2)], 0.05, y + 0.25, 0.3, fill="#3a6ad8",
              line="#0a1a5a", lw=0.05, alpha=a)
    cv.ellipse(0, y - 0.17, 0.27, fill="#a86a00", alpha=a)
    cv.sprite("disc", 0, y - 0.15, 0.26, fill="#ffc83a", line="#6a4a10", lw=0.06, alpha=a,
              shine=-0.6 + 2.2 * smooth(0.45, 0.65, t))
    cv.sprite("star5", 0, y - 0.15, 0.14, fill="#fff0a0", line="#a86a00", lw=0.08, alpha=a)
    img = over(img, cv.layer())
    if 0.3 < t < 0.5:
        img = over(img, layer(hexc("#ffffff"), ring(c, 0.3 + (t - 0.3) * 2.5, 0.015, cy=y - 0.15) * (0.5 - t) * 5))
    return bloom(img, (2, 6, 14), 0.25, 0.85)


# ================================================================= star rating
@fx("star_rating", "三星評價", "ui", frames=48, fps=30, w=384, h=224, seed=1708,
    tags=("介面", "評價", "星星", "過關", "結算"),
    desc="三顆空的星框排成一列，金色星星從左到右一顆顆砰地填進去，每顆都彈一下並噴小光點，中間那顆比較大，適合關卡結算。")
def star_rating(c, t, st):
    img = c.blank()
    cv = Canvas(c)
    slots = ((-0.55, -0.02, 0.2), (0.0, 0.08, 0.26), (0.55, -0.02, 0.2))
    die = smooth(0.88, 1.0, t)
    for i, (x, y, s) in enumerate(slots):
        cv.sprite("star5", x, y, s, fill="#3a3550", line="#1a1528", lw=0.08, alpha=1 - die)
    for i, (x, y, s) in enumerate(slots):
        q = (t - 0.12 - i * 0.18) / 0.15
        if q <= 0:
            continue
        k = _pop(q, 0.35)
        cv.sprite("star5", x, y, s * k, ang=(1 - min(q, 1)) * -1.2, fill="#ffd23a", line="#a86a00", hi="#fff6c0",
                  lw=0.08, alpha=1 - die, shine=-0.6 + 2.2 * smooth(0.6, 0.8, t))
        if q < 2.5:
            rq = min(q / 2.5, 1)
            img = over(img, layer(hexc("#fff2a0"), ring(c, s * (0.8 + 0.8 * rq), 0.015, cx=x, cy=y) * (1 - rq)))
            for k2 in range(8):
                a = TAU * k2 / 8 + i
                d = s * (0.9 + 0.9 * ease_out(rq, 2))
                splat(img, c, x + math.cos(a) * d, y + math.sin(a) * d, 0.012 * (1 - rq), hexc("#ffd23a"), 1 - rq,
                      soft=0.3, core=hexc("#ffffff"))
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.25, 0.85)
