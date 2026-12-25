"""Impacts, smoke, explosions."""
import math
import numpy as np
from core import (TAU, hexc, smooth, env, ease_out, ease_in, layer, over, add,
                  toon, bloom, blur)
from fxkit import (cel_volume, puff_field, Particles, draw_sparks, ring, flash,
                   star_burst, draw_rgba, rgb8, rock_poly, radial_rays)
from registry import fx
from effects_elements import FIRE, SMOKE_WARM, SMOKE_COOL, draw_rocks, draw_shards


# ================================================================== impacts
@fx("hit_spark", "打擊星芒", "impact", frames=14, seed=91,
    tags=("命中", "打擊", "通用", "小"), desc="動畫感的打擊星芒，尖刺一閃就收，配一圈衝擊環和火花。")
def hit_spark(c, t, st):
    img = c.blank()
    k = ease_out(t / 0.35, 2)
    a = 1 - smooth(0.25, 0.75, t)
    s_out = star_burst(c, 8, 0.05, 0.25 + 0.5 * k, 0.07 * (1 - t), rot=0.3, seed=c.seed, jitter=0.35)
    s_in = star_burst(c, 8, 0.03, (0.18 + 0.35 * k) * 0.8, 0.035 * (1 - t), rot=0.3, seed=c.seed, jitter=0.35)
    img = over(img, layer(hexc("#ff7a1a"), np.clip(blur(s_out, 2) * 1.6, 0, 1) * a))
    img = over(img, layer(hexc("#ffd04a"), s_out * a))
    img = over(img, layer(hexc("#fffdf0"), s_in * a))
    q = ease_out(t / 0.6, 2)
    img = add(img, layer(hexc("#ffe2a0"), ring(c, 0.12 + 0.7 * q, 0.03 * (1 - q) + 0.003) * (1 - q)), 0.9)
    if "sp" not in st:
        st["sp"] = Particles(np.random.default_rng(c.seed), 16, speed=(1.8, 3.6), size=(0.008, 0.016),
                             life=(0.4, 0.9), drag=4.0)
    draw_sparks(img, c, st["sp"], t * 0.6, hexc("#ffb030"), "#fffbe0", tail=0.06)
    # 12/25 細緻化:四道細長的十字閃光、中心白點,讓打擊點更利
    g = (1 - smooth(0.0, 0.45, t)) * smooth(0.0, 0.04, t)
    if g > 0.01:
        ang = np.arctan2(c.Y, c.X)
        for rot, ln, wd in ((0.3, 0.85, 0.012), (0.3 + math.pi / 4, 0.45, 0.008)):
            arm = np.abs(np.sin((ang - rot) * 2))
            m = smooth(wd / (c.R + 0.02) * 0.5 + 0.004, 0.0, arm * c.R) * smooth(ln * (0.6 + 0.4 * k), 0.0, c.R)
            img = add(img, layer(hexc("#fff6d8") * 1.2, m * g), 1.0)
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.08, 0.0, c.R) * g), 1.0)
    return bloom(img, (3, 8, 16), 0.45, 0.75)


@fx("hit_slash_x", "十字斬痕", "impact", frames=16, seed=92,
    tags=("命中", "斬擊", "暴擊", "通用"), desc="兩道斬痕交叉劃過，交點爆出白光，適合暴擊或刀劍類命中。")
def hit_slash_x(c, t, st):
    img = c.blank()
    for ang, dl in ((0.75, 0.0), (-0.75 + math.pi, 0.12)):
        q = np.clip((t - dl) / 0.22, 0, 1)
        if q <= 0:
            continue
        fade = 1 - smooth(0.35, 0.8, t - dl)
        ca, sa = math.cos(ang), math.sin(ang)
        u = c.X * ca + c.Y * sa
        v = -c.X * sa + c.Y * ca
        L = 0.85
        head = -L + 2 * L * ease_out(q, 3)
        along = np.clip((u + L) / (head + L + 1e-4), 0, 1)
        w = 0.07 * np.sin(along * math.pi) ** 0.8 * fade
        inside = (u > -L) & (u < head)
        d = np.where(inside, 1 - np.abs(v + 0.08 * (u / L) ** 2) / (w + 1e-4), -1)
        img = over(img, toon(d, [(0.0, "#7a1030"), (0.15, "#ff4d6a"), (0.45, "#ffd0d8"), (0.7, "#ffffff")]))
        # 12/25 細緻化:刀痕外側兩條很細的平行速度線,刀尖一點亮光
        for off, aa in ((0.11, 0.5), (-0.1, 0.35)):
            ln = np.where((u > -L * 0.9) & (u < head - 0.1), smooth(0.006, 0.0, np.abs(v + 0.08 * (u / L) ** 2 - off)), 0)
            img = add(img, layer(hexc("#ffc0cc"), ln * along * aa * fade), 1.0)
        if q < 1:
            hx, hy = ca * head, sa * head
            img = add(img, layer(hexc("#ffffff") * 1.2, smooth(0.07, 0.0, np.hypot(c.X - hx, c.Y - hy - 0.0)) * 0.9), 1.0)
    if "xs" not in st:
        st["xs"] = Particles(np.random.default_rng(c.seed + 7), 18, speed=(1.4, 3.0), size=(0.006, 0.013),
                             life=(0.3, 0.7), delay=(0.1, 0.2), drag=4.5)
    draw_sparks(img, c, st["xs"], t * 0.6, hexc("#ff7a9a"), "#fff0f4", tail=0.07)
    if t > 0.1:
        k = (t - 0.1) / 0.9
        img = add(img, flash(c, 0.25 * (1 - k) + 0.02, "#ffffff", (1 - k) ** 2), 1)
        img = add(img, layer(hexc("#ff9fb0"), ring(c, 0.1 + 0.6 * ease_out(k), 0.02 * (1 - k) + 0.003) * (1 - k)), 0.8)
    return bloom(img, (3, 8, 16), 0.4, 0.8)


@fx("hit_shock", "衝擊波", "impact", frames=18, seed=93,
    tags=("命中", "衝擊", "重擊", "地面"), desc="重擊落地的衝擊波：粗白環向外推開，環後跟著一圈塵土碎屑。")
def hit_shock(c, t, st):
    img = c.blank()
    k = ease_out(t, 2.5)
    r = 0.12 + 0.75 * k
    w = 0.1 * (1 - k) + 0.01
    n = c.noise(4, 0.3, t, 2)
    d = 1 - np.abs(c.R - r) / (w * (0.8 + 0.4 * n))
    d -= smooth(0.5, 1.0, t) * 1.2
    img = over(img, toon(d, [(0.0, "#4b5a78"), (0.2, "#a9c2e8"), (0.55, "#ffffff")]))
    # 12/25 細緻化:拿掉褐色土塊,改成第二道細環、放射速度線、往外飛的亮碎點
    from shine import hot as _hot
    k2 = ease_out(np.clip((t - 0.08) / 0.8, 0, 1), 2.2)
    r2 = 0.08 + 0.6 * k2
    img = add(img, layer(hexc("#cfe2ff"), smooth(0.012, 0.0, np.abs(c.R - r2)) * (1 - k2) * 0.8), 1.0)
    ang = np.arctan2(c.Y, c.X)
    rays = np.clip(np.cos(ang * 9 + 1.3) * np.cos(ang * 5 - 0.4), 0, 1) ** 6
    band = smooth(0.0, 0.05, c.R - r * 0.55) * smooth(0.05, 0.0, c.R - r * 1.05)
    img = add(img, layer(hexc("#e8f2ff"), rays * band * (1 - smooth(0.2, 0.6, t)) * 0.7), 1.0)
    rng = np.random.default_rng(93)
    for i in range(16):
        a0 = rng.uniform(0, math.tau); sp = rng.uniform(0.55, 1.05); dl = rng.uniform(0, 0.08)
        q = np.clip((t - dl) / 0.7, 0, 1)
        if 0 < q < 1:
            rr = 0.1 + sp * ease_out(q, 2.4)
            px, py = math.cos(a0) * rr, math.sin(a0) * rr - 0.12 * q * q
            dot = smooth(0.016 * (1 - q) + 0.004, 0.0, np.hypot(c.X - px, c.Y - py))
            img = add(img, layer(hexc("#ffffff") * 1.2, dot * (1 - q)), 1.0)
    if t < 0.2:
        img = add(img, flash(c, 0.3, "#ffffff", 1 - t / 0.2), 1)
    return bloom(img, (3, 8, 16), 0.3, 0.85)


# ==================================================================== smoke
@fx("smoke_puff", "煙霧團", "smoke", frames=24, seed=101,
    tags=("煙", "消失", "登場", "通用"), desc="卡通風的一團煙，鼓起再往上飄散，用在角色出現、消失或爆炸收尾。")
def smoke_puff(c, t, st):
    from shine import shock, glint, light_dots, hot
    img = c.blank()
    k = ease_out(t / 0.4, 2.5)
    erode = ease_in(np.clip((t - 0.25) / 0.75, 0, 1), 1.6) * 1.2
    # the "poof": a quick white pop and a ring before the cloud fills in
    pq = smooth(0.0, 0.05, t) * (1 - smooth(0.05, 0.25, t))
    img = add(img, flash(c, 0.5, "#ffffff", pq * 0.8, 0, 0), 1.0)
    rq = smooth(0.0, 0.4, t)
    if rq < 1:
        img = add(img, shock(c, 0, -0.05, 0.15 + 0.7 * ease_out(rq, 2.5), 0.02,
                             ("#ffffff", "#e6ecff", "#9aa8d0", "#4a5478"), sy=0.8, a=(1 - rq) * 0.9, sig=4), 1.0)
    # little puffs thrown sideways
    rng = np.random.default_rng(c.seed)
    for i in range(7):
        ang = rng.uniform(0, TAU)
        dist = (0.45 + rng.uniform(0, 0.3)) * ease_out(min(1, t / 0.5), 2.5)
        px, py = math.cos(ang) * dist, math.sin(ang) * dist * 0.7 + 0.2 * t
        rr = (0.07 + rng.uniform(0, 0.05)) * (1 - ease_in(t, 1.4))
        if rr > 0.01:
            d = puff_field(c, px, py, rr, t * 0.5 + i, 20 + i, 0.4, 1.6) - erode * 0.6
            img = over(img, cel_volume(c, d * 0.6, ("#5d6684", "#8c97b3", "#c4cce0", "#f4f6fb"),
                                       depth=0.08, soft=0.03, rim="#3a3f55"))
    for i, (cx, cy, rr) in enumerate(((0, 0, 0.42), (-0.28, -0.1, 0.28), (0.3, -0.06, 0.3), (0.05, 0.25, 0.3))):
        X = c.X - cx * (0.4 + 0.6 * k)
        Y = c.Y - cy * (0.4 + 0.6 * k) - 0.25 * t
        d = puff_field(c, 0, 0, rr * (0.3 + 0.7 * k), t * 0.3 + i, 3 + i, 0.45, 1.4, X=X, Y=Y) - erode
        img = over(img, cel_volume(c, d * 0.6, ("#5d6684", "#8c97b3", "#c4cce0", "#f4f6fb"),
                                   depth=0.1, soft=0.03, rim="#3a3f55"))
    # cartoon stars popping out of the cloud
    for i in range(6):
        q = (t - 0.08 - i * 0.05) / 0.45
        if 0 < q < 1:
            ang = i * 1.9 + 0.4
            r = 0.35 + 0.35 * ease_out(q, 2)
            x, y = math.cos(ang) * r, math.sin(ang) * r * 0.8 + 0.15
            a = smooth(0, 0.15, q) * (1 - smooth(0.6, 1, q))
            img = add(img, glint(c, x, y, 0.12 * (1 - 0.5 * q), "#ffffff", a=a, rot=q * 3), 1.0)
            light_dots(img, c, [(x, y, 0.012)], "#dfe6ff", a=a)
    return img


@fx("dust_ring", "落地揚塵", "smoke", frames=22, seed=102,
    tags=("煙", "塵土", "落地", "衝刺"), desc="俯視的一圈揚塵，往外推開後散掉，適合跳躍落地或衝刺起步。")
def dust_ring(c, t, st):
    from shine import shock, light_dots
    img = c.blank()
    k = ease_out(t, 2.2)
    r = 0.15 + 0.6 * k
    # impact: a warm ground shock and a short flash
    img = add(img, flash(c, 0.35, "#fff2d0", (1 - smooth(0.0, 0.2, t)) * 0.7, 0, 0), 1.0)
    sq = smooth(0.0, 0.5, t)
    if sq < 1:
        img = add(img, shock(c, 0, 0, 0.1 + 0.85 * ease_out(sq, 2.5), 0.016,
                             ("#ffffff", "#ffe2a8", "#c99a5a", "#5a3a1a"), sy=1.0, a=(1 - sq), sig=5), 1.0)
    n = c.warp_noise(1.6, t * 0.3, 0.2, 0.8, 4)
    d = 1 - np.abs(c.R - r) / (0.12 + 0.12 * k) + (n - 0.5) * 0.9 - 0.1 - ease_in(t, 1.5) * 1.3
    img = over(img, cel_volume(c, d * 0.5, ("#6e5a46", "#9c8466", "#c9b08a", "#f4e6c4"), depth=0.08, soft=0.025,
                               rim="#4a3a2a"))
    # puffs riding on the ring
    for i in range(10):
        ang = i * TAU / 10 + 0.3
        rr = r * (0.95 + 0.1 * math.sin(i * 3.1))
        s0 = (0.07 + 0.03 * math.sin(i * 1.7)) * (1 - ease_in(t, 1.3))
        if s0 > 0.01:
            pd = puff_field(c, math.cos(ang) * rr, math.sin(ang) * rr, s0, t * 0.4 + i, 40 + i, 0.4, 1.5)
            img = over(img, cel_volume(c, pd * 0.55, ("#6e5a46", "#9c8466", "#c9b08a", "#f4e6c4"),
                                       depth=0.06, soft=0.025, rim="#4a3a2a"))
    if "pb" not in st:
        st["pb"] = Particles(np.random.default_rng(c.seed), 26, speed=(0.8, 1.8), size=(0.008, 0.018),
                             life=(0.4, 0.9), drag=3.0, spread_r=0.1)
    draw_sparks(img, c, st["pb"], t, hexc("#9c8466"), "#f4e6c4", tail=0.03)
    # a few glinting pebbles
    for i in range(8):
        ang = i * 0.8 + 0.2
        q = min(1, t / 0.6)
        x, y = math.cos(ang) * (0.2 + 0.7 * ease_out(q, 2)), math.sin(ang) * (0.2 + 0.7 * ease_out(q, 2))
        light_dots(img, c, [(x, y, 0.008)], "#ffd890", a=(1 - q) * 0.9)
    return img


# =============================================================== explosions
@fx("explosion_big", "大爆炸", "explosion", frames=40, w=320, seed=111,
    tags=("爆炸", "火", "大招", "範圍"), desc="白光一閃後火球膨脹，碎石飛出，暗煙捲上來慢慢散開的大爆炸。")
def explosion_big(c, t, st):
    rng = np.random.default_rng(c.seed)
    if "rk" not in st:
        st["rk"] = [(rng.uniform(0, TAU), rng.uniform(0.55, 0.95), rng.uniform(0.03, 0.06), rng.uniform(-6, 6),
                     rock_poly(rng), rng.uniform(0.5, 0.9)) for _ in range(12)]
        st["emb"] = Particles(rng, 50, speed=(1.6, 3.6), size=(0.007, 0.018), life=(0.4, 1.0),
                              delay=(0.02, 0.1), drag=2.8, grav=(0, 0.4))
    img = c.blank()
    X, Y, R = c.X, c.Y, c.R
    if t > 0.15:
        k = (t - 0.15) / 0.85
        from fxkit import dust_ring_puffs
        img = dust_ring_puffs(c, img, k, -0.05 + 0.3 * k, 11, sc=1.0, n=13, cols=("#2a1e22", "#4a3638", "#705656", "#9a7a70"),
                              rim="#140c10", alpha=0.92, sy=0.85, disk=True)
    grow = ease_out(t / 0.35, 3)
    rad = 0.12 + 0.48 * grow
    n = c.warp_noise(2.2, 0.2, -t * 0.3, 1.2, 7, X=X * (1 - 0.4 * grow), Y=Y * (1 - 0.4 * grow) - t * 0.3)
    q = R / rad
    d = 1 - q + (n - 0.5) * 0.9
    d -= ease_in((t - 0.1) / 0.75, 1.5) * (1.0 + 0.5 * (1 - np.clip(q, 0, 1)))
    img = over(img, toon(d * (1 - 0.3 * t) + 0.15 * env(t, 0, 0.04, 0.1, 0.3), FIRE, jitter=c.noise(6, 0.1, 0.4, 9)))
    rocks = []
    for ang, sp, sz, spin, poly, life in st["rk"]:
        qq = np.clip((t - 0.05) / life, 0, 1)
        if qq <= 0:
            continue
        dist = sp * ease_out(qq, 2)
        h = 0.3 * math.sin(math.pi * qq) * sp
        rocks.append((math.cos(ang) * dist, math.sin(ang) * dist + h, sz * (1 + h), spin * qq, poly,
                      1 - smooth(0.8, 1.0, qq)))
    img = over(img, draw_rocks(c, rocks))
    draw_sparks(img, c, st["emb"], t, hexc("#ff8a2a"), "#fff3b0", tail=0.06)
    if t < 0.25:
        k = t / 0.25
        img = add(img, flash(c, 0.35 + 0.4 * k, "#fffbe8", (1 - k) ** 1.5), 1)
        img = add(img, layer(hexc("#ffe0a0"), ring(c, 0.2 + 0.75 * ease_out(k), 0.04 * (1 - k) + 0.004) * (1 - k)), 0.9)
    # 12/26 細緻化:第二道熱浪細環、煙裡往上飄的火星、火球中心白熱
    if 0.08 < t < 0.6:
        k = (t - 0.08) / 0.52
        img = add(img, layer(hexc("#ffb060"), ring(c, 0.15 + 0.9 * ease_out(k, 2), 0.012 * (1 - k) + 0.003) * (1 - k) * 0.7), 1.0)
    if t < 0.4:
        img = add(img, layer(hexc("#fff8e0") * 1.2, smooth(0.16 * (1 - t / 0.4) + 0.02, 0.0, R) * (1 - t / 0.4)), 1.0)
    if "mo" not in st:
        st["mo"] = [(rng.uniform(-0.45, 0.45), rng.uniform(-0.1, 0.2), rng.uniform(0.35, 0.65), rng.uniform(0.25, 0.55), rng.uniform(0, TAU)) for _ in range(22)]
    for x0, y0, sp, dl, ph in st["mo"]:
        qq = (t - dl) / 0.45
        if 0 < qq < 1:
            px = x0 + 0.05 * math.sin(ph + qq * 6); py = y0 + sp * qq
            dot = smooth(0.02 * (1 - qq) + 0.007, 0.0, np.hypot(X - px, Y - py))
            img = add(img, layer(hexc("#ffb04a") * 1.3, dot * math.sin(math.pi * qq)), 1.0)
    return bloom(img, (3, 10, 28), 0.55, 0.72)


ARC = [(0.0, "#1b0f4a"), (0.08, "#5a2bd1"), (0.28, "#9b5cff"), (0.5, "#5fd8ff"), (0.7, "#d8fbff"), (0.85, "#ffffff")]


@fx("explosion_arcane", "奧術爆裂", "explosion", frames=32, seed=112,
    tags=("爆炸", "魔法", "命中", "大招"), desc="紫藍色的魔力爆裂：符文環一閃、能量團炸開、碎晶與光點四散。")
def explosion_arcane(c, t, st):
    rng = np.random.default_rng(c.seed)
    if "sh" not in st:
        st["sh"] = [(TAU * i / 10 + rng.uniform(-0.2, 0.2), rng.uniform(0.45, 0.85), rng.uniform(0.08, 0.15),
                     rng.uniform(0.25, 0.38), rng.uniform(0.6, 1.0)) for i in range(10)]
        st["mt"] = Particles(rng, 36, speed=(0.8, 2.6), size=(0.008, 0.016), life=(0.5, 1.0),
                             delay=(0.05, 0.2), drag=2.6)
    img = c.blank()
    R, A = c.R, c.A
    rk = env(t, 0.0, 0.08, 0.3, 0.6)
    if rk > 0.01:
        rr = 0.55 + 0.1 * t
        tick = (np.cos(A * 24 + t * 6) > 0.6) * smooth(0.03, 0.0, np.abs(R - rr - 0.05))
        m = np.maximum(ring(c, rr, 0.012), ring(c, rr + 0.1, 0.006)) + tick
        img = add(img, layer(hexc("#b98cff"), np.clip(blur(m, 3) * 2, 0, 1) * rk * 0.8), 0.6)
        img = add(img, layer(hexc("#e8dcff"), np.clip(m, 0, 1) * rk), 0.9)
    grow = ease_out(t / 0.35, 3)
    rad = 0.12 + 0.45 * grow
    n = c.warp_noise(2.6, t * 0.2, 0.3, 1.1, 5)
    d = 1 - R / rad + (n - 0.5) * 0.85
    d -= ease_in((t - 0.15) / 0.8, 1.5) * (1.0 + 0.5 * np.clip(1 - R / rad, 0, 1))
    img = over(img, toon(d * 0.95, ARC, jitter=c.noise(6, 0.3, 0.2, 4)))
    sh = []
    for ang, sp, L, W, life in st["sh"]:
        q = np.clip((t - 0.08) / life, 0, 1)
        if q <= 0:
            continue
        dist = 0.1 + sp * ease_out(q, 3)
        sh.append((math.cos(ang) * dist, math.sin(ang) * dist, ang, L * (1 - 0.4 * q), L * W, 1 - smooth(0.6, 1.0, q)))
    img = over(img, draw_shards(c, sh, outline="#1b0f4a", cols=("#3a1d8a", "#7a4dff", "#bfe8ff", "#ffffff")))
    draw_sparks(img, c, st["mt"], t, hexc("#9fd8ff"), "#ffffff", tail=0.03)
    if t < 0.22:
        k = t / 0.22
        img = add(img, flash(c, 0.3 + 0.3 * k, "#f0e6ff", (1 - k) ** 1.5), 1)
    return bloom(img, (3, 10, 26), 0.55, 0.7)
