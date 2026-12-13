"""Fifth batch: summon flash, power up, lava pool, thunder cloud, heal bloom,
ice wall."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in, jagged_path
from fxkit import (flash, star_burst, radial_rays, Particles, draw_sparks, cel_volume, puff_field,
                   lightning_tree, stroke_mask, energy)
from registry import fx
from sprites import Canvas
from effects_elements import FIRE, BOLT, draw_shards, glints


# ================================================================ summon flash
@fx("summon_flash", "召喚閃光", "arcane", frames=30, fps=30, w=256, h=320, seed=901,
    tags=("召喚", "出現", "登場", "閃光"), desc="地上的光圈一收一放，中間爆出十字星芒和光芒，角色或怪物就在這一閃之後出場。",
    anchor=(0.5, 0.8))
def summon_flash(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.6
    img = c.blank()
    # ground ring: shrinks in, then blasts out
    gx = np.hypot(X, (Y - gy) * 3.0)
    q1 = smooth(0.0, 0.3, t)
    q2 = ease_out(smooth(0.3, 0.75, t), 2)
    rr = 0.75 - 0.5 * q1 + 0.7 * q2
    ra = smooth(0.0, 0.08, t) * (1 - smooth(0.5, 0.8, t))
    img = over(img, layer(hexc("#ffd36b"), smooth(0.04, 0.0, np.abs(gx - rr)) * ra))
    img = over(img, layer(hexc("#ff9e3d"), smooth(rr, rr * 0.2, gx) * 0.25 * ra))
    # converging motes before the burst
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(r.uniform(0, TAU), r.uniform(0.5, 0.9), r.uniform(0.0, 0.12)) for _ in range(18)]
    cv = Canvas(c)
    for a0, R0, d0 in st["m"]:
        k = (t - d0) / 0.25
        if 0 < k < 1:
            R = R0 * (1 - ease_in(k, 2))
            cv.sprite("star4", math.cos(a0) * R, gy + 0.45 + math.sin(a0) * R * 0.8, 0.035 * (1 - 0.5 * k),
                      fill="#fff1b0", line="#c77a1a", alpha=k)
    img = over(img, cv.layer())
    # burst at t=0.3
    cy = gy + 0.45
    b = (t - 0.3) / 0.7
    if b > 0:
        e = ease_out(min(b / 0.35, 1), 3)
        fade = 1 - smooth(0.25, 0.85, b)
        cx_, cy_ = c.X, c.Y - cy
        R = np.hypot(cx_, cy_)
        A = np.arctan2(cy_, cx_)
        rays = radial_rays(c, 9, 5.0, 3, b * 1.5)
        rays = np.roll(rays, 0)
        rm = smooth(1.1 * e, 0.1, R) * rays * fade
        img = over(img, layer(hexc("#f0a020"), smooth(0.15, 0.5, rm) * 0.55))
        img = add(img, layer(hexc("#ffe08a"), rm * 0.8), 0.7)
        # cross star
        cross = np.maximum(smooth(0.03 * (1 - b), 0, np.abs(cy_)) * smooth(0.95 * e, 0, np.abs(cx_)),
                           smooth(0.03 * (1 - b), 0, np.abs(cx_)) * smooth(1.25 * e, 0, np.abs(cy_)))
        img = over(img, layer(hexc("#e8961e"), smooth(0.05, 0.4, cross) * fade * 0.8))
        img = add(img, layer(hexc("#fff8d8"), cross * fade), 1.0)
        img = over(img, flash(c, 0.45 * e + 0.05, "#ffffff", (1 - smooth(0.0, 0.45, b)), 0, cy, 0.95))
        if "sp" not in st:
            st["sp"] = Particles(np.random.default_rng(c.seed + 1), 26, origin=(0, cy), speed=(1.2, 2.6),
                                 size=(0.012, 0.024), life=(0.4, 0.8), drag=3.0, grav=(0, -0.8))
        draw_sparks(img, c, st["sp"], b * 0.9, hexc("#ffd36b"), "#ffffff", tail=0.04)
    return bloom(img, (3, 10, 24), 0.45, 0.75)


# ===================================================================== power up
@fx("power_up", "攻擊提升", "status", frames=32, fps=24, loop=True, w=256, h=320, seed=902,
    tags=("增益", "攻擊", "怒氣", "持續"), desc="腳下冒出紅橘色的氣焰往上竄，箭頭一層層往上推，可循環掛在角色身上表示攻擊力提升。",
    anchor=(0.5, 0.85))
def power_up(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.75
    img = c.blank()
    # aura flames: noise scrolling upward, envelope tapering to the top
    hgt = 1.45
    u = (Y - gy) / hgt
    n = c.noise(3.2, 0, -t * 2.0, 7, X=X * 1.0, Y=Y)  # integer shift over loop
    n2 = c.noise(5.5, 0.5 * math.sin(TAU * t), -t * 3.0, 8)
    width = 0.4 * (1 - np.clip(u, 0, 1) ** 3) + 0.06
    r = np.hypot(X / width, np.clip(u - 0.75, 0, None) * 2.2)
    body = 1 - np.abs(r - 0.92) / 0.3
    v = body + (n - 0.5) * 1.2 + (n2 - 0.5) * 0.5
    v = v * smooth(-0.05, 0.05, u) - (u > 1.0) * 2 - smooth(0.7, 1.0, u) * 1.2
    v = np.where(u < -0.05, -3, v)
    inner = smooth(1.05, 0.5, r) * smooth(-0.05, 0.1, u) * (1 - smooth(0.6, 0.9, u))
    img = add(img, layer(hexc("#ff7a3a"), inner * 0.18), 0.4)
    img = over(img, toon(v, [(0.0, "#c41f2a"), (0.25, "#ff5a26"), (0.55, "#ffb347"), (0.85, "#fff1c4")]))
    # ground ring pulse
    gx = np.hypot(X, (Y - gy) * 3.2)
    for ph in (0.0, 0.5):
        k = (t + ph) % 1
        r = 0.2 + 0.4 * k
        img = over(img, layer(hexc("#ff8a3d"), smooth(0.03, 0.0, np.abs(gx - r)) * (1 - k) * 0.9))
    # rising chevrons
    cv = Canvas(c)
    for i, (x, ph) in enumerate([(-0.32, 0.0), (0.0, 0.33), (0.32, 0.66), (-0.16, 0.5), (0.18, 0.15)]):
        k = (t * 1 + ph) % 1
        a = smooth(0.0, 0.15, k) * (1 - smooth(0.7, 1.0, k))
        y = gy + 0.25 + k * 1.2
        sz = 0.09 if i < 3 else 0.065
        cv.sprite("chevron", x, y, sz, sy=0.7, fill="#fff1c4", line="#b3201f", hi="#ffd166", alpha=a)
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.35, 0.8)


# ==================================================================== lava pool
@fx("lava_pool", "岩漿池", "fire", frames=48, fps=24, loop=True, w=320, h=192, seed=903,
    tags=("火", "岩漿", "陷阱", "地面", "持續"), desc="一攤發光的岩漿，表面有黑色硬殼慢慢流動，泡泡冒起來啵一聲破掉，可循環當陷阱或地形。")
def lava_pool(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    ox, oy = 0.35 * math.cos(TAU * t), 0.35 * math.sin(TAU * t)
    n = c.warp_noise(10.0, ox, oy, 0.4, 11)
    n3 = c.noise(9.0, ox * 2, oy * 2, 13)
    edge_n = c.noise(4.0, 0.1 * math.cos(TAU * t), 0.1 * math.sin(TAU * t), 12)
    R = np.hypot(X / 0.92, (Y + 0.05) / 0.42)
    d = 1 - R + (edge_n - 0.5) * 0.18
    inside = smooth(-0.01, 0.01, d)
    # rocky rim
    rim = smooth(-0.09, -0.06, d) * (1 - smooth(0.0, 0.03, d))
    img = over(img, layer(hexc("#3a2420"), smooth(-0.1, -0.07, d)))
    img = over(img, layer(hexc("#5c3a2e"), rim * smooth(0.0, 0.2, Y + 0.05 - (-0.42) * 0 + 0.3)))
    # lava body: glow bands, darker crust where noise is high
    heat = (0.5 - n) * 4.0 + (n3 - 0.5) * 0.4 + 0.25
    lava = toon(np.clip(heat, 0.06, 2) * inside, [(0.05, "#9a1a18"), (0.4, "#e8401a"), (0.75, "#ff8a1f"), (1.05, "#ffd65a")])
    img = over(img, lava)
    crust = smooth(0.5, 0.53, n + (n3 - 0.5) * 0.1) * inside * smooth(0.0, 0.08, d)
    img = over(img, layer(hexc("#2a1414"), crust * 0.92))
    img = over(img, layer(hexc("#5a2a22"), smooth(0.6, 0.63, n) * crust * 0.8))
    # bubbles
    if "b" not in st:
        r = np.random.default_rng(c.seed)
        st["b"] = [(r.uniform(-0.6, 0.6), r.uniform(-0.25, 0.15), r.uniform(0, 1), r.uniform(0.04, 0.07)) for _ in range(7)]
    cv = Canvas(c)
    for bx, by, ph, sz in st["b"]:
        if (bx / 0.92) ** 2 + ((by + 0.05) / 0.42) ** 2 > 0.6:
            continue
        k = (t * 2 + ph) % 1
        if k < 0.7:
            s = sz * ease_out(k / 0.7, 2)
            cv.ellipse(bx, by + s * 0.4, s, fill="#ffb347", line="#8a1418", width=0.012, alpha=1.0)
            cv.ellipse(bx - s * 0.3, by + s * 0.65, s * 0.3, fill="#fff1c4", alpha=0.9)
        elif k < 0.85:
            q = (k - 0.7) / 0.15
            for j in range(5):
                a = math.pi * (0.15 + 0.7 * j / 4)
                cv.ellipse(bx + math.cos(a) * (sz + 0.08 * q), by + 0.02 + math.sin(a) * (sz * 0.8 + 0.14 * q),
                           0.012 * (1 - q) + 0.004, fill="#ffd65a", line="#8a1418", width=0.004, alpha=1 - q)
    img = over(img, cv.layer())
    # heat haze glow above surface
    glow = layer(hexc("#ff6a2a"), smooth(1.25, 0.6, R) * 0.35)
    out = over(glow, img)
    return bloom(out, (3, 9, 20), 0.3, 0.75)


# ================================================================ thunder cloud
@fx("thunder_cloud", "雷雲", "lightning", frames=48, fps=24, loop=True, w=256, h=384, seed=904,
    tags=("雷", "烏雲", "天氣", "持續", "範圍"), desc="一朵翻滾的烏雲在頭頂盤旋，雲裡偶爾閃電光，兩次劈下落雷，可循環當持續傷害區域或暴風雨天氣。",
    anchor=(0.5, 0.9))
def thunder_cloud(c, t, st):
    X, Y = c.X, c.Y
    cy = c.ar * 0.5
    gy = -c.ar * 0.86
    img = c.blank()
    ox, oy = 0.3 * math.cos(TAU * t), 0.3 * math.sin(TAU * t)
    strikes = [(0.15, -0.12, 11), (0.62, 0.15, 12)]
    lit = 0.0
    for t0, bx, sd in strikes:
        k = (t - t0) / 0.12
        if 0 <= k < 1:
            lit = max(lit, 1 - k)
    # inner flicker
    lit = max(lit, 0.45 * max(0, math.sin(TAU * t * 5 + 1)) ** 8)
    d = np.maximum.reduce([
        puff_field(c, -0.35, cy - 0.02, 0.32, 0, 1, 0.5, 3, X=X + ox * 0.2, Y=Y + oy * 0.1),
        puff_field(c, 0.0, cy + 0.1, 0.42, 0, 2, 0.5, 3, X=X + ox * 0.2, Y=Y + oy * 0.1),
        puff_field(c, 0.36, cy, 0.34, 0, 3, 0.5, 3, X=X + ox * 0.2, Y=Y + oy * 0.1),
        puff_field(c, 0.0, cy - 0.15, 0.36, 0, 4, 0.45, 3, X=X + ox * 0.2, Y=Y + oy * 0.1),
    ])
    d = d * np.where(np.abs(Y - cy) < 0.6, 1, 0) - (np.abs(Y - cy) >= 0.6) * 1
    cols = ("#1c1a30", "#33325a", "#565a8a", "#8c95c8") if lit < 0.3 else ("#2a2f6a", "#5560b8", "#a6b4ff", "#eef2ff")
    img = over(img, cel_volume(c, d, cols, light=(-0.4, 0.9), depth=0.06, rim="#0c0b18"))
    if lit > 0.01:
        img = add(img, layer(hexc("#c9d6ff"), smooth(0.0, 0.5, d) * lit * 0.5), 0.3)
    for t0, bx, sd in strikes:
        k = (t - t0) / 0.18
        if 0 <= k < 1:
            rng = np.random.default_rng(c.seed * 10 + sd + int(k * 4))
            path = lightning_tree(rng, (bx * 0.6, cy - 0.25), (bx, gy), 6, 0.25, 3, 0.35)
            m = stroke_mask(c, path, 0.035 * (1 - 0.5 * k))
            fl = 1.0 if int(k * 6) % 2 == 0 else 0.6
            img = over(img, energy(c, m, *BOLT, glow_sigma=12, glow_gain=1.3, a=(1 - k) * fl))
            gx = np.hypot(X - bx, (Y - gy) * 3)
            img = add(img, layer(hexc("#d6ecff"), smooth(0.35, 0, gx) * (1 - k)), 0.9)
    # rain streaks
    if "r" not in st:
        r = np.random.default_rng(c.seed)
        st["r"] = [(r.uniform(-0.55, 0.55), r.uniform(0, 1), r.uniform(0.8, 1.0)) for _ in range(22)]
    cv = Canvas(c)
    for rx, ph, ln in st["r"]:
        k = (t * 3 + ph) % 1
        y0 = cy - 0.25 - k * (cy - 0.25 - gy)
        cv.line(rx - 0.03 * k, y0, rx - 0.03 * k - 0.015, y0 - 0.09 * ln, 0.008, "#9fb3e8", 0.7 * smooth(0, 0.1, k) * (1 - smooth(0.85, 1, k)))
    img = over(cv.layer(), img)
    return bloom(img, (3, 9, 22), 0.4, 0.8)


# =================================================================== heal bloom
@fx("heal_bloom", "治癒綻放", "status", frames=36, fps=30, w=256, seed=905,
    tags=("治療", "花", "回復", "爆發"), desc="一朵翠綠的光之花在腳邊綻開，花心放出柔光，十字和葉片往上飄，適合單次大補血。")
def heal_bloom(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    open_ = ease_out(smooth(0.0, 0.4, t), 3)
    fade = 1 - smooth(0.7, 1.0, t)
    cv = Canvas(c)
    # outer petals then inner petals
    for ring_i, (n, L, rot, col, line) in enumerate([(8, 0.62, 0.0, "#7fe08a", "#1f7a3a"),
                                                     (6, 0.42, math.pi / 6, "#c8f7a8", "#2f8f45")]):
        o = smooth(ring_i * 0.1, 0.4 + ring_i * 0.1, t)
        o = ease_out(o, 3)
        for i in range(n):
            a = rot + TAU * i / n + 0.15 * t
            r = L * 0.5 * o
            cv.sprite("petal", math.cos(a) * r, math.sin(a) * r, L * 0.5 * (0.3 + 0.7 * o),
                      ang=a - math.pi / 2, fill=col, line=line, hi="#f2ffe0", alpha=fade * smooth(0, 0.1, t))
    img = over(img, cv.layer())
    # flower heart glow
    img = add(img, layer(hexc("#e8ffb0"), smooth(0.2 * open_ + 0.02, 0.0, c.R) * fade * 0.6), 0.5)
    img = over(img, flash(c, 0.45 * smooth(0.3, 0.5, t) + 0.01, "#f4ffe0", 0.7 * (1 - smooth(0.35, 0.55, t)) * smooth(0.3, 0.35, t), soft=0.95))
    # expanding soft ring
    k = smooth(0.3, 0.85, t)
    img = over(img, layer(hexc("#9cf2a8"), smooth(0.03, 0.0, np.abs(c.R - (0.2 + 0.75 * ease_out(k, 2)))) * (1 - k) * (k > 0)))
    # rising plus / leaves
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(-0.55, 0.55), r.uniform(-0.3, 0.1), r.uniform(0.3, 0.6), r.uniform(0.045, 0.08),
                    r.choice(["plus", "leaf", "plus"])) for _ in range(14)]
    cv = Canvas(c)
    for x, y0, t0, sz, sh in st["p"]:
        q = (t - t0) / 0.45
        if 0 < q < 1:
            cv.sprite(sh, x + 0.05 * math.sin(q * 6 + x * 9), y0 + q * 0.8, sz * (1 - 0.3 * q),
                      ang=0 if sh == "plus" else 0.6 * math.sin(q * 5),
                      fill="#eaffd8" if sh == "plus" else "#8fe39a", line="#1f7a3a", alpha=smooth(0, 0.15, q) * (1 - q))
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.35, 0.8)


# ==================================================================== ice wall
@fx("ice_wall", "冰牆", "ice", frames=40, fps=30, w=384, h=256, seed=906,
    tags=("冰", "防禦", "屏障", "地面"), desc="一排冰晶從地面由中間往兩邊竄出結成冰牆，停一下後碎裂崩落，可當防禦技能或擋路的機關。",
    anchor=(0.5, 0.85))
def ice_wall(c, t, st):
    gy = -c.ar * 0.7
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        sh = []
        for i in range(17):
            x = -0.8 + 1.6 * i / 16 + r.uniform(-0.03, 0.03)
            L = (0.55 + 0.25 * r.random()) * (1 - 0.45 * abs(x) / 0.8)
            ang = math.pi / 2 + r.uniform(-0.25, 0.25) - x * 0.25
            W = r.uniform(0.07, 0.1)
            sh.append((x, L, ang, W, abs(x) * 0.25 + r.uniform(0, 0.04)))
        # small front shards
        for i in range(10):
            x = r.uniform(-0.75, 0.75)
            sh.append((x, r.uniform(0.18, 0.3), math.pi / 2 + r.uniform(-0.6, 0.6), r.uniform(0.05, 0.07),
                       abs(x) * 0.25 + 0.05))
        st["s"] = sh
        st["f"] = Particles(np.random.default_rng(c.seed + 1), 34, origin=(0, gy + 0.3), speed=(0.6, 1.6),
                            angle=(0.3, math.pi - 0.3), size=(0.02, 0.04), life=(0.5, 1.0), drag=1.0,
                            grav=(0, -3.2), spread_r=0.5)
    img = c.blank()
    # frost on ground
    gx = np.hypot(c.X / 1.0, (c.Y - gy) * 4)
    fa = smooth(0.0, 0.2, t) * (1 - smooth(0.75, 1.0, t))
    img = over(img, layer(hexc("#cfefff"), smooth(0.95, 0.3, gx) * 0.55 * fa))
    shards = []
    brk = smooth(0.62, 0.72, t)
    for x, L, ang, W, d0 in st["s"]:
        g = ease_out(smooth(d0, d0 + 0.12, t), 3)
        a = 1 - smooth(0.62, 0.8, t)
        drop = ease_in(brk, 2) * 0.25
        shards.append((x, gy - drop + 0.01, ang + brk * 0.3 * (1 if x > 0 else -1), L * g, W * (0.5 + 0.5 * g), a))
    shards.sort(key=lambda s: -s[3])
    img = over(img, draw_shards(c, shards))
    if 0.15 < t < 0.6:
        g = (t - 0.15) / 0.45
        pts = [(x + math.cos(ang) * L * 0.8, gy + math.sin(ang) * L * 0.8, 0.8)
               for x, L, ang, W, d0 in st["s"][1:17:5]]
        glints(c, img, pts, 0.07, a=math.sin(g * math.pi))
    if t > 0.62:
        P = st["f"]
        x, y, vx, vy, age, alive = P.at((t - 0.62) / 0.38 * 0.9)
        cv = Canvas(c)
        for i in np.nonzero(alive)[0]:
            cv.sprite("diamond", float(x[i]), float(y[i]), float(P.size[i]), ang=float(P.r[i] * 6 + t * 8),
                      fill="#bfefff", line="#0f2a55", hi="#ffffff", alpha=float(1 - age[i]))
        img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.3, 0.85)
