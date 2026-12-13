"""Eighteenth batch: ultimates (big, screen-filling finishers).

meteor impact, judgment sword, black hole, supernova, blizzard,
earthquake rift, thunder god, phoenix rise.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat, blur, jagged_path
from fxkit import flash, ring, radial_rays, star_burst, cel_volume, puff_field, stroke_mask, energy, Particles, draw_sparks
from registry import fx
from sprites import Canvas
from effects_sixteen import _loop_noise

FIRE = ("#8a2a0a", "#ff6a1a", "#ffc83a", "#fff6d0")
SMOKE = ("#3a3036", "#6a5a5a", "#9a8a84")


def _blast(c, t0, t, cx, cy, r, seed, cols=FIRE, smoke=SMOKE):
    """Cel-shaded fireball that swells then turns to smoke."""
    q = (t - t0) / (1 - t0)
    if q <= 0:
        return c.blank()
    g = ease_out(min(q / 0.35, 1), 3)
    rr = r * (0.3 + 0.7 * g)
    d = blur(puff_field(c, cx, cy + rr * 0.35 * q, rr, q * 1.5, seed, lumps=0.6, s=2.2), 2)
    fade = smooth(0.35, 0.75, q)
    d = d - smooth(0.7, 1.0, q) * 1.2
    img = cel_volume(c, d, smoke, depth=0.05, alpha=1 - smooth(0.85, 1.0, q))
    fire = cel_volume(c, d - fade * 0.6, cols, depth=0.05)
    return over(img, fire)


# ================================================================ meteor
@fx("meteor_impact", "巨型隕石", "ultimate", frames=48, fps=30, w=480, h=416, seed=2001,
    tags=("大招", "隕石", "火", "爆炸", "終極"), anchor=(0.5, 0.86),
    desc="天空右上角一顆拖著長長火尾的巨大隕石斜斜砸下來，落地瞬間白光一閃、衝擊波往兩側擴散，接著炸出一大團卡通火球再慢慢變成煙。")
def meteor_impact(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    tf = 0.32
    if t < tf:
        u = ease_in(t / tf, 2)
        x, y = 0.7 - 0.7 * u, c.ar * 0.75 - (c.ar * 0.75 - gy - 0.12) * u
        tx, ty = x + 0.4, y + 0.4
        trail = stroke_mask(c, [([(tx, ty), (x, y)], 1.0)], 0.16)
        img = over(img, energy(c, trail, "#fff6d0", "#ff8a2a", "#c8280e", 10, 1.0, 0.9))
        d = 1 - np.hypot(c.X - x, c.Y - y) / 0.13 + (c.noise(9, 0, 0, c.seed) - 0.5) * 0.5
        img = over(img, cel_volume(c, d, ("#3a2018", "#6a3a22", "#a8582a"), depth=0.03, rim="#1a0a04"))
        img = over(img, flash(c, 0.22, "#ffb03a", 0.5, x, y))
    else:
        q = (t - tf) / (1 - tf)
        img = over(img, flash(c, 1.6 * (1 - smooth(0.0, 0.25, q)) + 0.01, "#fff4d8", 0.9, 0, gy))
        sw = ease_out(q, 2)
        X, Y = c.X, (c.Y - gy) / 0.22
        Rr = np.hypot(X, Y)
        img = over(img, layer(hexc("#ffd8a0"), smooth(0.06, 0.0, np.abs(Rr - 0.2 - 0.8 * sw)) * (1 - q) * (c.Y > gy - 0.12)))
        img = over(img, _blast(c, tf, t, 0, gy + 0.38, 0.75, c.seed))
        rng = np.random.default_rng(c.seed)
        P = st.setdefault("p", Particles(rng, 36, (0, gy + 0.05), (1.0, 2.4), (0.25, math.pi - 0.25), (0.012, 0.03),
                                        (0.5, 0.9), (0, 0.05), 2.0, (0, -2.2)))
        draw_sparks(img, c, P, q, "#ffb03a", "#fff2c0", 0.04)
    return bloom(img, (3, 8, 20), 0.4, 0.8)


# ================================================================ judgment sword
@fx("judgment_sword", "天罰聖劍", "ultimate", frames=44, fps=30, w=384, h=480, seed=2002,
    tags=("大招", "神聖", "劍", "天罰", "終極"), anchor=(0.5, 0.9),
    desc="雲層打開一道金光，一把巨大的金色聖劍從天上直直插進地面，落地炸出十字形光芒和一圈金色衝擊波，地上浮出光柱，最後劍化成光點散掉。")
def judgment_sword(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    beam = smooth(0.0, 0.15, t) * (1 - smooth(0.7, 1.0, t))
    img = over(img, layer(hexc("#ffe8a0"), smooth(0.35, 0.05, np.abs(c.X)) * beam * 0.35))
    td = 0.3
    u = ease_in(min(t / td, 1), 3)
    tipy = c.ar * 1.3 - (c.ar * 1.3 - gy + 0.05) * u
    fade = 1 - smooth(0.75, 0.95, t)
    cv = Canvas(c)
    L = 1.45
    blade = [(0, 0), (0.12, 0.18), (0.1, L), (-0.1, L), (-0.12, 0.18)]
    s = 1.0
    cv.sprite([(x / s, y / s) for x, y in blade], 0, tipy, s, 0, fill="#fff6d8", line="#a8761a", hi="#ffffff", lw=0.03,
              alpha=fade, shine=(t - 0.3) * 3 - 0.5 if t > 0.3 else None)
    cv.sprite([(-0.4, 0), (0.4, 0), (0.32, 0.1), (-0.32, 0.1)], 0, tipy + L, 1.0, 0, fill="#ffd23a", line="#8a5a0a",
              lw=0.05, alpha=fade)
    cv.sprite([(-0.06, 0), (0.06, 0), (0.06, 0.32), (-0.06, 0.32)], 0, tipy + L + 0.1, 1.0, 0, fill="#c8761a",
              line="#6a3a0a", lw=0.08, alpha=fade)
    cv.ellipse(0, tipy + L + 0.46, 0.07, fill="#ffd23a", line="#8a5a0a", width=0.02, alpha=fade)
    if t > td:
        q = (t - td) / (1 - td)
        img = over(img, flash(c, 1.2 * (1 - smooth(0, 0.3, q)) + 0.01, "#fffbe0", 0.9, 0, gy))
        cross = (smooth(0.04, 0.0, np.abs(c.X)) + smooth(0.04, 0.0, np.abs(c.Y - gy - 0.15)) * smooth(0.9, 0.2, np.abs(c.X)))
        img = over(img, layer(hexc("#ffffff"), np.clip(cross, 0, 1) * (1 - smooth(0.0, 0.5, q))))
        sw = ease_out(q, 2)
        Rr = np.hypot(c.X, (c.Y - gy) / 0.2)
        img = over(img, layer(hexc("#ffd23a"), smooth(0.05, 0.0, np.abs(Rr - 0.15 - 0.85 * sw)) * (1 - q) * (c.Y > gy - 0.2)))
        for k, px in enumerate((-0.6, -0.3, 0.3, 0.6)):
            pq = smooth(0.1 + k * 0.05, 0.25 + k * 0.05, q) * (1 - smooth(0.6, 0.9, q))
            col = smooth(0.06, 0.0, np.abs(c.X - px)) * (c.Y > gy) * smooth(gy + 1.4 * pq + 0.1, gy + 1.4 * pq - 0.3, c.Y)
            img = over(img, layer(hexc("#fff0b0"), col * pq))
    img = over(img, cv.layer())
    if t > 0.75:
        rng = np.random.default_rng(c.seed)
        for i in range(24):
            pq = (t - 0.75) / 0.25
            x = rng.uniform(-0.15, 0.15)
            y0 = rng.uniform(gy, gy + 1.5)
            splat(img, c, x + rng.uniform(-0.3, 0.3) * pq, y0 + pq * 0.4, 0.015, hexc("#fff2a0"), 1 - pq)
    return bloom(img, (3, 8, 20), 0.4, 0.82)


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
        img = over(img, flash(c, 2.0 * (1 - smooth(0.0, 0.35, q)) + 0.01, "#fffbe8", 1.0))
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
    env = smooth(0.0, 0.15, t) * (1 - smooth(0.8, 1.0, t))
    n = _loop_noise(c, 2.5, t, c.seed, X=c.X - c.Y * 0.6, Y=c.Y * 1.5, speed=4.0)
    gust = smooth(0.45, 0.75, n) * smooth(gy - 0.05, gy + 0.2, c.Y) * smooth(c.ar * 0.95, c.ar * 0.5, c.Y)
    img = over(img, layer(hexc("#dff0ff"), blur(gust, 6) * env * 0.35))
    ice = smooth(0.0, 0.5, t) * (1 - smooth(0.85, 1.0, t))
    floor = smooth(0.07, 0.0, np.abs(c.Y - gy)) * smooth(0.95, 0.6, np.abs(c.X))
    img = over(img, layer(hexc("#a8dcff"), floor * ice))
    rng = np.random.default_rng(c.seed)
    for i in range(70):
        ph = (t * 2.2 + i / 70) % 1
        x0, y0 = rng.uniform(-0.6, 1.4), rng.uniform(gy, c.ar * 0.9)
        x = x0 - ph * 1.8
        y = y0 - ph * 0.6
        if -1 < x < 1 and y > gy:
            big = i % 7 == 0
            splat(img, c, x, y, 0.02 if big else 0.009, hexc("#ffffff"), env * 0.9, tail=(x + 0.08, y + 0.026))
    cv = Canvas(c)
    for i in range(8):
        ph = (t * 1.5 + i / 8) % 1
        x = 1.1 - ph * 2.2
        y = gy + 0.15 + (i % 4) * 0.15
        cv.sprite("flake", x, y, 0.05, ph * 8 + i, fill="#ffffff", line="#6aaee8", lw=0.1, alpha=env)
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.3, 0.85)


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
    d = puff_field(c, 0, top + 0.05, 1.1, t * 1.5, c.seed, lumps=1.0, Y=(c.Y - top) * 3.0 + top)
    img = over(img, cel_volume(c, d - 0.3, ("#1a1430", "#3a2e5a", "#5a4a8a"), depth=0.04, alpha=cl))
    rng = np.random.default_rng(c.seed)
    strikes = st.setdefault("s", [(x, 0.12 + k * 0.12, jagged_path(rng, (x + rng.uniform(-0.2, 0.2), top), (x, gy), 6, 0.22))
                                  for k, x in enumerate((-0.55, 0.45, -0.15, 0.7, 0.0))])
    for k, (x, ts, pts) in enumerate(strikes):
        q = (t - ts) / 0.12
        if 0 <= q <= 1:
            big = k == len(strikes) - 1
            a = 1 - smooth(0.4, 1.0, q)
            m = stroke_mask(c, [(pts, 1.0)], 0.05 if big else 0.025)
            img = over(img, energy(c, m, "#ffffff", "#8ad8ff", "#5a6aff", 10, 1.2, a))
            img = over(img, flash(c, 0.25 if not big else 0.5, "#c8ecff", a, x, gy))
    tb = strikes[-1][1]
    if t > tb:
        q = (t - tb) / (1 - tb)
        img = over(img, flash(c, 2.0 * (1 - smooth(0.0, 0.2, q)) + 0.01, "#eaf6ff", 0.8))
        Rr = np.hypot(c.X, (c.Y - gy) / 0.2)
        img = over(img, layer(hexc("#8ad8ff"), smooth(0.05, 0.0, np.abs(Rr - 0.1 - 0.8 * ease_out(q, 2))) * (1 - q) * (c.Y > gy - 0.2)))
    return bloom(img, (3, 8, 20), 0.4, 0.8)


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
