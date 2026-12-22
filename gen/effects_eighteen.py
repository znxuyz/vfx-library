"""Eighteenth batch: ultimates (big, screen-filling finishers).

meteor impact, judgment sword, black hole, supernova, blizzard,
earthquake rift, thunder god, phoenix rise.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in, splat, blur, jagged_path
from fxkit import flash, ring, radial_rays, star_burst, cel_volume, puff_field, stroke_mask, energy, Particles, draw_sparks
from registry import fx
from sprites import Canvas
from effects_sixteen import _loop_noise
from shine import hot, comet, shock, rays, glint, light_dots, Sub

FIRE = ("#8a2a0a", "#ff6a1a", "#ffc83a", "#fff6d0")
SMOKE = ("#3a3036", "#6a5a5a", "#9a8a84")


def _blast(c, t0, t, cx, cy, r, seed, cols=FIRE, smoke=SMOKE):
    """Cel-shaded fireball that swells, burns white-hot inside, then turns
    to smoke."""
    q = (t - t0) / (1 - t0)
    if q <= 0:
        return c.blank()
    g = ease_out(min(q / 0.3, 1), 3)
    rr = r * (0.3 + 0.7 * g)
    s = Sub(c, cx - rr * 1.6, cy - rr * 1.6, cx + rr * 1.6, cy + rr * 2.0)
    d = blur(puff_field(s, cx, cy + rr * 0.35 * q, rr, q * 1.5, seed, lumps=0.45, s=2.6), 3)
    fade = smooth(0.3, 0.75, q)
    d = d - smooth(0.7, 1.0, q) * 1.2
    # smoke: a cluster of soft cel puffs drawn back to front (one big noisy blob read as blocky)
    o = s.blank()
    sa = (1 - smooth(0.6, 1.0, q)) * 0.92
    puffs = [(0.0, 0.18, 0.36), (-0.36, 0.05, 0.26), (0.38, 0.08, 0.27), (-0.18, 0.4, 0.25), (0.22, 0.42, 0.24),
             (-0.5, 0.3, 0.18), (0.52, 0.32, 0.18), (0.02, 0.6, 0.2)]
    if sa > 0.01:
        for i, (px, py, pr) in sorted(enumerate(puffs), key=lambda e: -e[1][1]):
            x = cx + px * rr * 1.4 * (0.5 + 0.5 * g)
            y = cy + py * rr * 1.0 + rr * 0.3 * q
            pr2 = pr * rr * 1.6 * (0.6 + 0.4 * g) * (1 - 0.35 * smooth(0.7, 1.0, q))
            dd = puff_field(s, x, y, pr2, q * 0.8 + i, seed + i, 0.4, 1.6) - smooth(0.75, 1.0, q) * 0.8
            o = over(o, cel_volume(s, dd * 0.6, ("#2e2428", "#54444a", "#86726e", "#c4ae9e"), depth=0.08, soft=0.03,
                                   rim="#1e1418", alpha=sa))
    fire = cel_volume(s, d - fade * 0.6, cols, depth=0.05)
    o = over(o, fire)
    # white-hot heart glowing out through the fire
    heat = smooth(0.15, 0.6, d - fade * 0.9) * (1 - smooth(0.4, 0.8, q))
    o = add(o, hot(s, heat, ("#fffbe8", "#ffd25a", "#ff7a1a", "#c8300a"), sig=10, a=1.0), 0.8)
    out = c.blank()
    s.put(out, o)
    return out


# ================================================================ meteor
@fx("meteor_impact", "巨型隕石", "ultimate", frames=48, fps=30, w=480, h=416, seed=2001,
    tags=("大招", "隕石", "火", "爆炸", "終極"), anchor=(0.5, 0.86),
    desc="天空右上角一顆拖著長長火尾的巨大隕石斜斜砸下來，落地瞬間白光一閃、衝擊波往兩側擴散，接著炸出一大團卡通火球再慢慢變成煙。")
def meteor_impact(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    tf = 0.32
    rng = np.random.default_rng(c.seed)
    if t < tf:
        u = ease_in(t / tf, 2)
        x, y = 0.7 - 0.7 * u, c.ar * 0.75 - (c.ar * 0.75 - gy - 0.12) * u
        sky = smooth(0.8, 0.0, np.hypot(c.X - x, c.Y - y)) * (0.15 + 0.35 * u)
        img = add(img, layer(hexc("#ff4a14") * 0.7, sky), 0.4)
        img = add(img, comet(c, x, y, x + 0.75, y + 0.75, 0.17, ("#fffbe0", "#ffb03a", "#ff4a14", "#8a1008"), sig=12), 0.9)
        Pt = st.setdefault("pt", Particles(rng, 40, (0, 0), (0.2, 0.6), (0.4, 1.2), (0.006, 0.015), (0.08, 0.2),
                                           (0, tf), 1.0, (0, 0)))
        xs, ys, _, _, age, alive = Pt.at(t)
        for i in np.nonzero(alive)[0]:
            ox = 0.7 - 0.7 * ease_in(Pt.delay[i] / tf, 2)
            oy = c.ar * 0.75 - (c.ar * 0.75 - gy - 0.12) * ease_in(Pt.delay[i] / tf, 2)
            px, py = ox + xs[i], oy + ys[i]
            splat(img, c, px, py, Pt.size[i], hexc("#ffb03a") * 1.3, 1 - age[i], tail=(px + 0.04, py + 0.04),
                  core=hexc("#fff4c0"))
        d = 1 - np.hypot(c.X - x, c.Y - y) / 0.12 + (c.noise(9, 0, 0, c.seed) - 0.5) * 0.45
        img = over(img, cel_volume(c, d, ("#4a1a10", "#8a3a1a", "#ff8a2a", "#ffe08a"), depth=0.03, rim="#2a0a04"))
        img = add(img, glint(c, x - 0.05, y - 0.05, 0.4, "#fff0c0", 0.9, rot=0.3), 0.6)
    else:
        q = (t - tf) / (1 - tf)
        img = add(img, flash(c, 1.8 * (1 - smooth(0.0, 0.25, q)) + 0.01, "#fff0c8", 1.0, 0, gy), 0.9)
        # light pillar from the impact
        pil = smooth(0.25 * (1 - q) + 0.01, 0.0, np.abs(c.X)) * smooth(gy - 0.05, gy + 0.02, c.Y)
        img = add(img, hot(c, pil, ("#ffffff", "#ffe08a", "#ff8a2a"), sig=8, a=1 - smooth(0.0, 0.35, q)), 0.6)
        sw = ease_out(q, 2)
        for k, (d0, sp) in enumerate(((0.15, 1.0), (0.05, 0.7))):
            img = add(img, shock(c, 0, gy, d0 + 1.0 * sw * sp, 0.03, ("#fff6d8", "#ffb03a", "#ff4a14"), sy=0.22,
                                 a=(1 - q) ** (1 + k), sig=6), 0.8)
        img = add(img, rays(c, 0, gy + 0.2, 14, 0.1, 1.4, 9, c.seed, q * 0.5, "#ffd27a", 1 - smooth(0.0, 0.5, q)), 0.5)
        img = over(img, _blast(c, tf, t, 0, gy + 0.38, 0.75, c.seed))
        P = st.setdefault("p", Particles(rng, 60, (0, gy + 0.05), (1.0, 2.6), (0.2, math.pi - 0.2), (0.008, 0.024),
                                        (0.5, 0.9), (0, 0.05), 2.0, (0, -2.2)))
        draw_sparks(img, c, P, q, hexc("#ffa02a") * 1.3, "#fff2c0", 0.05)
        R = st.setdefault("r", Particles(rng, 12, (0, gy + 0.1), (0.9, 1.8), (0.4, math.pi - 0.4), (0.03, 0.05),
                                        (0.6, 1.0), (0, 0.03), 1.2, (0, -3.2)))
        xs, ys, _, _, age, alive = R.at(q)
        cv = Canvas(c)
        for i in np.nonzero(alive)[0]:
            cv.sprite("diamond", xs[i], ys[i], R.size[i], ang=q * 8 + i, sx=0.8, fill="#6a3a22", line="#2a0a04",
                      hi="#ff8a2a", lw=0.1, alpha=1 - age[i] ** 3)
        img = over(img, cv.layer())
    return img


# ================================================================ judgment sword
@fx("judgment_sword", "天罰聖劍", "ultimate", frames=44, fps=30, w=384, h=480, seed=2002,
    tags=("大招", "神聖", "劍", "天罰", "終極"), anchor=(0.5, 0.9),
    desc="雲層打開一道金光，一把巨大的金色聖劍從天上直直插進地面，落地炸出十字形光芒和一圈金色衝擊波，地上浮出光柱，最後劍化成光點散掉。")
def judgment_sword(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    td = 0.3
    # heavens part: golden light pillar and sky glow
    beam = smooth(0.0, 0.15, t) * (1 - smooth(0.7, 1.0, t))
    img = add(img, layer(hexc("#ffcf6a"), smooth(c.ar * 1.4, 0, c.ar - c.Y) * smooth(0.9, 0.0, np.abs(c.X)) * 0.25 * beam), 1.0)
    img = add(img, hot(c, smooth(0.28, 0.0, np.abs(c.X)) * smooth(gy - 0.1, gy + 0.3, c.Y) * beam * 0.55,
                       ("#fffbe8", "#ffe08a", "#ffb02a", "#8a5a0a"), sig=10, a=0.8, hdr=1.0, core_m=0.3), 1.0)
    # holy circle on the ground
    cq = smooth(0.0, 0.25, t) * (1 - smooth(0.8, 1.0, t))
    for k, (rr, w) in enumerate(((0.62, 0.012), (0.5, 0.008))):
        img = add(img, shock(c, 0, gy, rr, w, ("#ffffff", "#ffe08a", "#ff9a1a", "#6a3a00"), sy=0.24, a=cq, sig=4), 1.0)
    A = np.arctan2((c.Y - gy) / 0.24, c.X)
    D = np.hypot(c.X, (c.Y - gy) / 0.24)
    tick = (0.5 + 0.5 * np.cos(A * 16 + t * 4)) ** 10 * smooth(0.04, 0.0, np.abs(D - 0.56))
    img = add(img, hot(c, tick * cq, ("#ffffff", "#ffe08a", "#ff9a1a"), sig=3, a=0.9), 1.0)
    # the sword falls, trailing light
    u = ease_in(min(t / td, 1), 3)
    tipy = c.ar * 1.3 - (c.ar * 1.3 - gy + 0.05) * u
    fade = 1 - smooth(0.75, 0.95, t)
    L = 1.45
    if t < td:
        tr = smooth(tipy + L + 1.3 * u + 0.2, tipy + 0.2, c.Y) * smooth(tipy - 0.05, tipy + 0.2, c.Y) * smooth(0.13, 0.0, np.abs(c.X))
        img = add(img, hot(c, tr * u, ("#ffffff", "#fff0b0", "#ffc03a", "#a8600a"), sig=8, a=0.9), 1.0)
    # blade glow
    blade_m = smooth(0.0, 0.18, c.Y - tipy) * smooth(0.01, -0.01, np.abs(c.X) - 0.12 * np.clip((c.Y - tipy) / 0.18, 0, 1)) \
        * smooth(tipy + L + 0.02, tipy + L - 0.02, c.Y)
    img = add(img, hot(c, blade_m * fade, ("#ffffff", "#fff0b0", "#ffb02a", "#a8600a"), sig=12, a=0.45, hdr=0.9, core_m=0.0), 1.0)
    cv = Canvas(c)
    blade = [(0, 0), (0.12, 0.18), (0.1, L), (-0.1, L), (-0.12, 0.18)]
    cv.sprite(blade, 0, tipy, 1.0, 0, fill="#ffeeb8", line="#b07a10", hi=None, lw=0.03,
              alpha=fade, shine=(t - 0.3) * 3 - 0.5 if t > 0.3 else None)
    cv.sprite([(-0.015, 0.2), (0.015, 0.2), (0.015, L - 0.05), (-0.015, L - 0.05)], 0, tipy, 1.0, 0, fill="#e0a83a",
              line="#e0a83a", lw=0.01, alpha=fade * 0.8)
    cv.sprite([(-0.4, 0), (0.4, 0), (0.32, 0.1), (-0.32, 0.1)], 0, tipy + L, 1.0, 0, fill="#ffd23a", line="#8a5a0a",
              lw=0.05, alpha=fade)
    cv.sprite([(-0.06, 0), (0.06, 0), (0.06, 0.32), (-0.06, 0.32)], 0, tipy + L + 0.1, 1.0, 0, fill="#e0a02a",
              line="#6a3a0a", lw=0.08, alpha=fade)
    cv.ellipse(0, tipy + L + 0.46, 0.07, fill="#ffe23a", line="#8a5a0a", width=0.02, alpha=fade)
    # gem in the guard
    img = add(img, glint(c, 0, tipy + L + 0.05, 0.2, "#fff6d0", a=fade * (0.6 + 0.4 * math.sin(t * 20)), rot=t * 3), 1.0)
    if t > td:
        q = (t - td) / (1 - td)
        img = add(img, flash(c, 0.95 * (1 - smooth(0, 0.3, q)) + 0.01, "#fff4c8", 0.9, 0, gy, soft=0.95), 1.0)
        # cross of light
        cross = np.clip(smooth(0.035, 0.0, np.abs(c.X)) * smooth(gy - 0.1, gy + 0.05, c.Y)
                        + smooth(0.03, 0.0, np.abs(c.Y - gy - 0.15)) * smooth(1.0, 0.1, np.abs(c.X)), 0, 1)
        img = add(img, hot(c, cross * (1 - smooth(0.0, 0.55, q)), ("#ffffff", "#fff0b0", "#ffb02a", "#8a5a0a"), sig=9), 1.0)
        img = add(img, rays(c, 0, gy + 0.15, 11, 0.1, 1.2, 8, c.seed, q, "#ffe8a0", a=(1 - smooth(0.0, 0.6, q)) * 0.8), 1.0)
        for k in range(2):
            qq = smooth(0.0 + k * 0.1, 0.6 + k * 0.1, q)
            if 0 < qq < 1:
                img = add(img, shock(c, 0, gy, 0.12 + 0.95 * ease_out(qq, 2), 0.025 * (1 - qq) + 0.006,
                                     ("#ffffff", "#ffe08a", "#ff9a1a", "#6a3a00"), sy=0.24, a=1 - qq, sig=6), 1.0)
        # light columns erupt
        for k, px in enumerate((-0.7, -0.4, 0.4, 0.7)):
            pq = smooth(0.1 + k * 0.05, 0.25 + k * 0.05, q) * (1 - smooth(0.6, 0.9, q))
            if pq > 0.01:
                col = smooth(0.045, 0.0, np.abs(c.X - px)) * (c.Y > gy) * smooth(gy + 1.5 * pq + 0.1, gy + 1.5 * pq - 0.4, c.Y)
                img = add(img, hot(c, col * pq, ("#ffffff", "#fff0b0", "#ffc03a", "#8a5a0a"), sig=7, hdr=1.1), 1.0)
                img = add(img, glint(c, px, gy + 1.5 * pq, 0.14, "#fff6d0", a=pq), 1.0)
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 50, origin=(0, gy + 0.05), speed=(1.0, 2.4),
                                angle=(0.15, math.pi - 0.15), size=(0.008, 0.02), life=(0.3, 0.8), drag=2.0)
        draw_sparks(img, c, st["p"], q, hexc("#ffc83a") * 1.3, "#fffbe0", 0.05)
    img = over(img, cv.layer())
    if t > 0.72:
        rng = np.random.default_rng(c.seed)
        pq = (t - 0.72) / 0.28
        pts = []
        for i in range(40):
            x = rng.uniform(-0.15, 0.15)
            y0 = rng.uniform(gy, gy + 1.5)
            pts.append((x + rng.uniform(-0.4, 0.4) * pq, y0 + pq * 0.5, 0.012))
        light_dots(img, c, pts, "#ffd23a", "#fffbe0", a=1 - pq)
    return img


# ================================================================ black hole
@fx("black_hole", "黑洞", "ultimate", frames=48, fps=30, w=416, h=416, seed=2003,
    tags=("大招", "黑洞", "暗", "重力", "終極"),
    desc="中間撕開一個漆黑的洞，外面一圈紫藍色吸積盤高速旋轉，周圍的光點和碎塊被螺旋吸進去，最後黑洞一縮、炸出一圈白紫色的光環。")
def black_hole(c, t, st):
    img = c.blank()
    grow = ease_out(smooth(0.0, 0.25, t), 3)
    col = smooth(0.78, 0.88, t)
    r = 0.2 * grow * (1 - col)
    X, Y = c.X, c.Y
    R = np.hypot(X, Y * 1.0)
    A = np.arctan2(Y, X)
    sw = A + 4.0 / (R + 0.15) - t * TAU * 2
    arms = 0.5 + 0.5 * np.sin(sw * 3)
    disk = smooth(r * 3.2 + 0.05, r * 1.1, R) * smooth(r * 0.95, r * 1.15, R)
    img = over(img, layer(hexc("#3a1a8a"), smooth(r * 4.5 + 0.1, r, R) * 0.45 * grow * (1 - col)))
    img = over(img, layer(hexc("#8a5aff"), disk * (0.4 + 0.6 * arms)))
    img = over(img, layer(hexc("#e0d0ff"), disk * smooth(0.7, 0.95, arms) * smooth(r * 2, r * 1.15, R)))
    if r > 0.01:
        img = over(img, layer(hexc("#000000"), smooth(r, r * 0.9, R)))
        img = over(img, layer(hexc("#c8a8ff"), smooth(0.015, 0.0, np.abs(R - r))))
    rng = np.random.default_rng(c.seed)
    for i in range(40):
        a0, r0 = rng.uniform(0, TAU), rng.uniform(0.5, 0.95)
        ph = (t * 1.3 + i / 40) % 1
        rr = r0 * (1 - ease_in(ph, 2)) + r * 0.9
        aa = a0 + ph * 5
        if t < 0.8:
            splat(img, c, rr * math.cos(aa), rr * math.sin(aa), 0.012 * (0.4 + rr), hexc("#d8c8ff"), smooth(0, 0.2, ph) * (1 - smooth(0.85, 1, ph)))
    if t > 0.85:
        q = (t - 0.85) / 0.15
        img = over(img, flash(c, 0.5 * (1 - q) + 0.01, "#ffffff", 1 - q))
        img = over(img, layer(hexc("#d8b8ff"), ring(c, 0.1 + 0.8 * ease_out(q, 2), 0.05, 0.7) * (1 - q)))
    return bloom(img, (3, 8, 20), 0.4, 0.8)


# ================================================================ supernova
@fx("supernova", "超新星", "ultimate", frames=44, fps=30, w=448, h=448, seed=2004,
    tags=("大招", "爆炸", "星", "光", "終極"),
    desc="先聚成一顆越縮越亮的小星，抖兩下之後整個炸開，白金色光芒和放射光束一路衝到畫面外，三圈彩色衝擊環接連擴散，最後灑下星屑。")
def supernova(c, t, st):
    img = c.blank()
    tc = 0.3
    if t < tc:
        q = t / tc
        r = 0.25 - 0.17 * ease_in(q, 2)
        jit = 0.01 * math.sin(t * 300) * q
        img = over(img, flash(c, r * 3, "#ffcf6a", 0.4 * q, jit, 0))
        img = over(img, flash(c, r, "#ffffff", 1.0, jit, 0, 0.5))
        rng = np.random.default_rng(c.seed)
        for i in range(24):
            a, d0 = rng.uniform(0, TAU), rng.uniform(0.4, 0.9)
            ph = (q * 2 + i / 24) % 1
            d = d0 * (1 - ph)
            splat(img, c, d * math.cos(a), d * math.sin(a), 0.012, hexc("#ffe8a0"), ph, tail=(d * 1.2 * math.cos(a), d * 1.2 * math.sin(a)))
    else:
        q = (t - tc) / (1 - tc)
        img = add(img, flash(c, 0.9 * (1 - smooth(0.0, 0.35, q)) + 0.01, "#fff4d0", 1.0, 0, 0, 0.95), 0.9)
        rays = radial_rays(c, 14, 10, seed=c.seed, phase=q)
        img = over(img, layer(hexc("#ffe08a"), rays * smooth(1.2, 0.1, c.R) * (1 - smooth(0.2, 0.7, q))))
        for k, colr in enumerate(("#ffffff", "#ffb84a", "#8ad8ff")):
            rq = smooth(k * 0.08, k * 0.08 + 0.6, q)
            if 0 < rq < 1:
                img = over(img, layer(hexc(colr), ring(c, 0.1 + 0.85 * ease_out(rq, 2), 0.04 - k * 0.008, 0.7) * (1 - rq)))
        core = 0.35 * (1 - smooth(0.0, 0.6, q))
        img = over(img, flash(c, core + 0.01, "#ffffff", 1.0, 0, 0, 0.6))
        rng = np.random.default_rng(c.seed + 1)
        cv = Canvas(c)
        for i in range(18):
            a, sp = rng.uniform(0, TAU), rng.uniform(0.5, 0.95)
            d = sp * ease_out(q, 2)
            al = smooth(0.15, 0.3, q) * (1 - smooth(0.75, 1.0, q))
            cv.sprite("star4", d * math.cos(a), d * math.sin(a) - q * 0.1, 0.05 * (1 - q * 0.5), q * 3 + i,
                      fill="#fff6c0", line="#d89a2a", lw=0.12, alpha=al)
        img = over(img, cv.layer())
    return bloom(img, (3, 8, 20), 0.4, 0.8)


# ================================================================ blizzard
@fx("blizzard_storm", "暴風雪", "ultimate", frames=48, fps=24, w=480, h=352, seed=2005,
    tags=("大招", "冰", "雪", "暴風", "終極"), anchor=(0.5, 0.85),
    desc="一大片白藍色風雪斜斜橫掃整個範圍，雪片和冰晶高速飛過，地上漸漸結成一層冰，中間還有一團一團的寒氣捲著轉，最後風停雪散。")
def blizzard_storm(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.75
    env = smooth(0.0, 0.12, t) * (1 - smooth(0.8, 1.0, t))
    rng = np.random.default_rng(c.seed)
    # cold air: a deep blue haze low over the ground and a pale sky wash
    haze = smooth(0.55, 0.0, c.Y - gy) * smooth(1.0, 0.6, np.abs(c.X))
    img = add(img, layer(hexc("#2a7ad8") * 0.7, haze * env * 0.55), 0.6)
    # wind ribbons sweeping right to left
    rib = st.setdefault("rib", [(rng.uniform(gy + 0.12, c.ar * 0.7), rng.uniform(0, 1), rng.uniform(2.5, 4.5),
                                 rng.uniform(0.03, 0.07)) for _ in range(7)])
    xs = np.linspace(-1.15, 1.15, 40)
    for k, (y0, ph, fq, amp) in enumerate(rib):
        head = 1.4 - ((t * 1.6 + ph) % 1) * 3.0
        pts = [(x, y0 + 0.18 * x + amp * math.sin(fq * x + k + t * TAU)) for x in xs]
        m = stroke_mask(c, [(pts, 1.0)], 0.022)
        win = smooth(head - 0.05, head + 0.1, c.X) * smooth(head + 1.1, head + 0.5, c.X)
        img = add(img, hot(c, m * win, ("#ffffff", "#9ae4ff", "#3aa8ff", "#1a5ad8"), sig=6, a=env * 0.8), 0.6)
    # ice spreads over the ground
    ice = smooth(0.05, 0.5, t) * (1 - smooth(0.85, 1.0, t))
    span = 0.2 + 0.8 * ease_out(smooth(0.05, 0.5, t), 2)
    floor = smooth(0.035, 0.0, np.abs(c.Y - gy)) * smooth(span, span - 0.2, np.abs(c.X))
    img = add(img, hot(c, floor, ("#eafaff", "#7ad4ff", "#2a8ae8"), sig=7, a=ice * 0.75, hdr=1.0), 0.6)
    # crystal spikes burst up out of the ice
    spikes = st.setdefault("sp", sorted([(rng.uniform(-0.85, 0.85), rng.uniform(0.1, 0.55), rng.uniform(0.12, 0.3),
                                          rng.uniform(-0.35, 0.35)) for _ in range(11)], key=lambda p: -p[2]))
    cv = Canvas(c)
    for x, t0, hgt, lean in spikes:
        g = ease_out(smooth(t0, t0 + 0.08, t), 3) * (1 - smooth(0.82, 0.95, t))
        if g > 0.01:
            cv.sprite("diamond", x + lean * hgt * 0.5, gy + hgt * 0.5 * g, hgt * g, ang=-lean,
                      sx=0.35, sy=1.0, fill="#bfeaff", line="#2a6ac8", hi="#ffffff", lw=0.06, shine=True)
    img = over(img, cv.layer())
    for k, (x, t0, hgt, lean) in enumerate(spikes):
        g = smooth(t0 + 0.05, t0 + 0.12, t) * (1 - smooth(t0 + 0.15, t0 + 0.3, t))
        if g > 0.01:
            img = add(img, glint(c, x + lean * hgt, gy + hgt, 0.18, "#e8fbff", g, rot=k * 0.3), 0.7)
    # snow: glowing streaks driven by the wind
    for i in range(110):
        ph = (t * 2.4 + i / 110) % 1
        x0, y0 = rng.uniform(-0.4, 1.6), rng.uniform(gy, c.ar * 1.1)
        x = x0 - ph * 2.0
        y = y0 - ph * 0.55
        if -1 < x < 1 and y > gy:
            big = i % 6 == 0
            r = 0.016 if big else 0.007
            splat(img, c, x, y, r * 2.4, hexc("#6ac8ff") * 0.8, env * 0.35, soft=1.0, tail=(x + 0.1, y + 0.03))
            splat(img, c, x, y, r, hexc("#ffffff") * 1.2, env, tail=(x + 0.07, y + 0.02))
    # flying ice shards
    cv = Canvas(c)
    for i in range(10):
        ph = (t * 1.3 + i / 10) % 1
        x = 1.15 - ph * 2.3
        y = gy + 0.18 + (i % 5) * 0.12 + 0.05 * math.sin(ph * 9 + i)
        cv.sprite("flake" if i % 2 else "diamond", x, y, 0.06 + 0.02 * (i % 3), ph * 10 + i,
                  fill="#eaf8ff", line="#3a8ae0", hi="#ffffff", lw=0.08, alpha=env, sx=1.0 if i % 2 else 0.45)
    img = over(img, cv.layer())
    img = add(img, flash(c, 1.2 * (1 - smooth(0.0, 0.12, t)) + 0.01, "#bfe8ff", 0.5, 0.6, c.ar * 0.5), 0.5)
    return img


# ================================================================ earthquake rift
@fx("earthquake_rift", "天崩地裂", "ultimate", frames=44, fps=30, w=480, h=320, seed=2006,
    tags=("大招", "大地", "地震", "岩石", "終極"), anchor=(0.5, 0.75),
    desc="一道發著岩漿紅光的裂縫從左到右撕開地面，沿著裂縫一根根尖岩柱接連衝出來，碎石往上噴、灰塵翻滾，最後岩柱碎掉沉回地下。")
def earthquake_rift(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.45
    rng = np.random.default_rng(c.seed)
    path = st.setdefault("path", jagged_path(rng, (-0.95, gy), (0.95, gy), 6, 0.06))
    reach = -0.95 + 1.9 * ease_out(smooth(0.0, 0.3, t), 2)
    vis = [p for p in path if p[0] <= reach]
    fade = 1 - smooth(0.8, 1.0, t)
    if len(vis) > 1:
        m = stroke_mask(c, [(vis, 1.0)], 0.035)
        img = over(img, energy(c, m, "#fff2c0", "#ff6a1a", "#a8200a", 6, 1.0, fade))
    spikes = st.setdefault("sp", [(x, rng.uniform(0.35, 0.75), rng.uniform(-0.25, 0.25)) for x in np.linspace(-0.8, 0.8, 9)])
    cv = Canvas(c)
    for k, (x, h, a) in enumerate(spikes):
        t0 = 0.08 + (x + 0.8) / 1.6 * 0.25
        up = ease_out(smooth(t0, t0 + 0.08, t), 3) * (1 - smooth(0.78, 0.95, t))
        if up < 0.02:
            continue
        hh = h * up
        cv.sprite([(-0.5, 0), (0.5, 0), (0.15, 1.0), (-0.1, 0.85)], x, gy - 0.02, hh, a,
                  fill="#8a6a4a", line="#3a2a1a", hi="#b89870", lw=0.1)
    img = over(img, cv.layer())
    dust = smooth(0.05, 0.3, t) * (1 - smooth(0.7, 1.0, t))
    d = puff_field(c, 0, gy - 0.05, 0.9, t * 2, c.seed, lumps=1.2, Y=(c.Y - gy) * 3 + gy)
    img = over(img, cel_volume(c, d - 0.35, ("#7a6a5a", "#a8988a", "#cfc2b2"), depth=0.04, alpha=dust * 0.85))
    P = st.setdefault("p", Particles(rng, 40, (0, gy), (0.8, 1.8), (0.4, math.pi - 0.4), (0.012, 0.03), (0.4, 0.8),
                                    (0, 0.4), 1.5, (0, -2.5), spread_r=0.9))
    draw_sparks(img, c, P, t, "#6a5a4a", "#a89070", 0.0)
    return bloom(img, (2, 6, 14), 0.3, 0.82)


# ================================================================ thunder god
@fx("thunder_god", "雷神降臨", "ultimate", frames=48, fps=30, w=480, h=448, seed=2007,
    tags=("大招", "雷", "閃電", "終極", "範圍"), anchor=(0.5, 0.9),
    desc="天空先壓下一片黑紫色雷雲，接著五道粗大的閃電一道接一道劈在不同位置，每一下都在地上炸出藍白火花，最後一道最粗的正中劈下，全畫面閃白。")
def thunder_god(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.82
    top = c.ar * 0.78
    cl = smooth(0.0, 0.15, t) * (1 - smooth(0.85, 1.0, t))
    # dark sky and storm cloud lit from inside
    img = over(img, layer(hexc("#0a0820"), smooth(top - 1.0, top + 0.2, c.Y) * 0.45 * cl))
    d = puff_field(c, 0, top + 0.05, 1.1, t * 1.5, c.seed, lumps=1.0, Y=(c.Y - top) * 3.0 + top)
    img = over(img, cel_volume(c, d - 0.3, ("#1a1430", "#3a2e5a", "#6a5aa8"), depth=0.04, alpha=cl))
    rng = np.random.default_rng(c.seed)
    for k in range(6):
        fx_, ft = rng.uniform(-0.8, 0.8), rng.uniform(0.05, 0.85)
        fq = max(0.0, 1 - abs(t - ft) / 0.04)
        if fq > 0:
            img = add(img, layer(hexc("#8a9aff"), smooth(0.5, 0.0, np.hypot(c.X - fx_, (c.Y - top) * 2)) * (d > 0.25) * fq * 0.7), 1.0)
    strikes = st.setdefault("s", [(x, 0.12 + k * 0.12, jagged_path(rng, (x + rng.uniform(-0.2, 0.2), top), (x, gy), 6, 0.22),
                                   [jagged_path(rng, (x + rng.uniform(-0.15, 0.15), top - rng.uniform(0.3, 0.9)),
                                                (x + rng.uniform(-0.5, 0.5), top - rng.uniform(0.9, 1.4)), 5, 0.3)
                                    for _ in range(3)])
                                  for k, x in enumerate((-0.55, 0.45, -0.15, 0.7, 0.0))])
    BOLT = ("#ffffff", "#c8f0ff", "#4a8aff", "#3a1a9a")
    for k, (x, ts, pts, branches) in enumerate(strikes):
        q = (t - ts) / 0.14
        big = k == len(strikes) - 1
        if 0 <= q <= 1:
            flick = 1.0 if (int(q * 9) % 3) else 0.6
            a = (1 - smooth(0.45, 1.0, q)) * flick
            m = stroke_mask(c, [(pts, 1.0)] + [(b, 0.5) for b in branches], 0.06 if big else 0.03)
            img = add(img, hot(c, m, BOLT, sig=12 if big else 8, a=a, hdr=1.3), 1.0)
            img = add(img, flash(c, 0.35 if not big else 0.6, "#a8d8ff", a * 0.8, x, gy), 1.0)
            img = add(img, glint(c, x, gy + 0.03, 0.35 if not big else 0.6, "#e0f4ff", a=a, rot=0.2 * k), 1.0)
        # each impact leaves a ring, sparks and crawling arcs
        qi = (t - ts) / 0.45
        if 0 < qi < 1 and not big:
            img = add(img, shock(c, x, gy, 0.05 + 0.4 * ease_out(qi, 2), 0.012, BOLT, sy=0.25, a=1 - qi, sig=4), 1.0)
            P = st.setdefault(("p", k), Particles(np.random.default_rng(c.seed + k), 18, origin=(x, gy + 0.02),
                                                   speed=(0.8, 1.8), angle=(0.2, math.pi - 0.2), size=(0.006, 0.014),
                                                   life=(0.2, 0.5), drag=2.0, grav=(0, -3)))
            draw_sparks(img, c, P, qi * 0.45, hexc("#8ad8ff") * 1.3, "#ffffff", 0.05)
            if qi < 0.6:
                r2 = np.random.default_rng(c.seed + k * 7 + int(qi * 12))
                arcs = [(jagged_path(r2, (x, gy + 0.02), (x + s * r2.uniform(0.15, 0.35), gy + r2.uniform(-0.02, 0.05)), 4, 0.4), 1.0)
                        for s in (-1, 1)]
                img = add(img, hot(c, stroke_mask(c, arcs, 0.01), BOLT, sig=4, a=1 - qi / 0.6), 1.0)
    tb = strikes[-1][1]
    if t > tb:
        q = (t - tb) / (1 - tb)
        img = add(img, flash(c, 0.95 * (1 - smooth(0.0, 0.25, q)) + 0.01, "#eaf6ff", 0.95, 0, gy + 0.4, soft=0.95), 1.0)
        img = add(img, rays(c, 0, gy, 13, 0.1, 1.3, 8, c.seed, q, "#a8e0ff", a=(1 - smooth(0.0, 0.5, q)) * 0.9), 1.0)
        for k in range(2):
            qq = smooth(0.0 + k * 0.1, 0.65 + k * 0.1, q)
            if 0 < qq < 1:
                img = add(img, shock(c, 0, gy, 0.1 + 1.0 * ease_out(qq, 2), 0.03 * (1 - qq) + 0.006, BOLT,
                                     sy=0.22, a=1 - qq, sig=6), 1.0)
        P = st.setdefault("pb", Particles(np.random.default_rng(c.seed + 99), 60, origin=(0, gy + 0.03), speed=(1.0, 2.8),
                                           angle=(0.1, math.pi - 0.1), size=(0.008, 0.02), life=(0.3, 0.8), drag=2.0,
                                           grav=(0, -2)))
        draw_sparks(img, c, P, q, hexc("#8ad8ff") * 1.3, "#ffffff", 0.06)
        # lingering ground arcs
        if q < 0.8:
            r2 = np.random.default_rng(c.seed + int(q * 20))
            arcs = [(jagged_path(r2, (0, gy + 0.03), (r2.uniform(-0.9, 0.9), gy + r2.uniform(-0.05, 0.08)), 5, 0.35), 1.0)
                    for _ in range(5)]
            img = add(img, hot(c, stroke_mask(c, arcs, 0.012), BOLT, sig=5, a=1 - q / 0.8), 1.0)
    return img


# ================================================================ phoenix
@fx("phoenix_rise", "鳳凰涅槃", "ultimate", frames=48, fps=30, w=448, h=448, seed=2008,
    tags=("大招", "火", "鳳凰", "復活", "終極"), anchor=(0.5, 0.82),
    desc="地上燒起一圈火，一隻由火焰組成的鳳凰從火中往上衝，張開大大的火焰翅膀拍一下，尾羽拖出長長火線，最後化成金色火羽四散飄落。")
def phoenix_rise(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.7
    ringf = smooth(0.0, 0.15, t) * (1 - smooth(0.6, 0.85, t))
    Rr = np.hypot(c.X, (c.Y - gy) / 0.22)
    n = _loop_noise(c, 6, t, c.seed, speed=3)
    img = over(img, layer(hexc("#ff6a1a"), smooth(0.1, 0.0, np.abs(Rr - 0.55)) * ringf * smooth(0.3, 0.6, n)))
    rise = ease_out(smooth(0.1, 0.45, t), 2)
    by = gy + 0.15 + 0.75 * rise
    spread = ease_out(smooth(0.3, 0.55, t), 3)
    flap = math.sin(smooth(0.5, 0.8, t) * math.pi) * 0.35
    vis = smooth(0.08, 0.15, t) * (1 - smooth(0.78, 0.92, t))
    if vis > 0.01:
        X, Y = c.X, c.Y - by
        body = 1 - np.hypot(X / 0.12, (Y + 0.05) / 0.28)
        head = 1 - np.hypot(X / 0.08, (Y - 0.27) / 0.08)
        fields = [body, head]
        for s in (-1, 1):
            ang = (0.35 + 0.5 * spread - flap) * s
            ca, sa = math.cos(ang), math.sin(ang)
            u = (X * s) * ca * s + Y * sa * s if False else X * s
            v = Y
            span = 0.15 + 0.7 * spread
            lift = 0.2 + 0.4 * spread - flap * 0.6
            wy = v - lift * (u / max(span, 0.1)) ** 1.5 * (u > 0)
            wing = 1 - np.abs(wy) / (0.16 * np.clip(1 - u / max(span, 0.1), 0, 1) + 0.02)
            fields.append(np.where((u > 0.02) & (u < span), wing, -1))
        tail = 1 - np.abs(X + 0.04 * np.sin(Y * 8 + t * 20)) / (0.07 * np.clip(1 + (Y + 0.2) * 1.2, 0, 1) + 1e-3)
        tail = np.where((Y < -0.2) & (Y > -0.2 - 0.6 * spread - 0.1), tail, -1)
        fields.append(tail)
        f = np.maximum.reduce(fields) + (n - 0.5) * 0.6
        img = over(img, toon(f * 3, [(-0.2, "#c8280e"), (0.3, "#ff7a1a"), (0.9, "#ffc83a"), (1.6, "#fff6d0")]) * vis)
        img = over(img, flash(c, 0.6, "#ff8a2a", 0.35 * vis, 0, by))
    if t > 0.75:
        q = (t - 0.75) / 0.25
        rng = np.random.default_rng(c.seed)
        cv = Canvas(c)
        for i in range(16):
            a = rng.uniform(0, TAU)
            d = 0.2 + 0.6 * ease_out(q, 2) * rng.uniform(0.6, 1.0)
            cv.sprite("leaf", d * math.cos(a), by + d * math.sin(a) - q * 0.4, 0.06, a + q * 4, fill="#ffc83a",
                      line="#c8501a", lw=0.12, alpha=1 - smooth(0.6, 1.0, q))
        img = over(img, cv.layer())
    return bloom(img, (3, 8, 20), 0.4, 0.8)
