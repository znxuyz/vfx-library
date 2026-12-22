"""Elemental recipes: fire, ice, lightning, holy, dark, wind, earth, water."""
import math
import numpy as np
from core import (F32, TAU, hexc, smooth, env, ease_out, ease_in, layer, over,
                  add, toon, bloom, blur, glow, splat, sample, fbm_tex,
                  worley_tex, jagged_path, mask_from_pil, rgba_from_pil, gradmag,
                  rotate_mask, lerp)
from fxkit import (shift, cel_volume, puff_field, Particles, draw_sparks, ring, draw_rgba, rgb8, shard_faces, rock_poly, lightning_tree, stroke_mask, energy,
                   radial_rays, flash, star_burst)
from registry import fx

FIRE = [(0.0, "#6a1024"), (0.05, "#c8261d"), (0.2, "#ff5418"),
        (0.4, "#ff9b22"), (0.6, "#ffd95c"), (0.8, "#fff8e0")]
SMOKE_WARM = ("#2a1b26", "#4b3440", "#735763", "#9b7f86")
SMOKE_COOL = ("#26283a", "#434a63", "#6d7894", "#a3aec6")


def smoke_mass(c, t, cx, cy, r, rise, seed, cols=SMOKE_WARM, erode=0.0,
               alpha=1.0, lumps=0.9):
    X = c.X - cx
    Y = c.Y - cy - rise
    d = puff_field(c, 0, 0, r, t * 0.35, seed, lumps, 2.6, X=X, Y=Y)
    d = d - erode
    return cel_volume(c, d * 0.6, cols, depth=0.045, alpha=alpha)


# ===================================================================== fire
@fx("fire_burst", "烈焰爆發", "fire", frames=32, seed=11,
    tags=("火", "爆發", "命中", "大招"),
    desc="中心炸開一團火，火舌向外翻捲，最後燒成暗紅煙散掉。")
def fire_burst(c, t, st):
    if "emb" not in st:
        st["emb"] = Particles(c.rng, 46, speed=(1.2, 3.2), size=(0.008, 0.022),
                              life=(0.35, 0.9), delay=(0.02, 0.12), drag=3.2,
                              grav=(0, 0.6))
    img = c.blank()
    X, Y, R = c.X, c.Y, c.R
    # smoke under the fire
    if t > 0.28:
        k = (t - 0.28) / 0.72
        from fxkit import dust_ring_puffs
        img = dust_ring_puffs(c, img, k, -0.1 + 0.2 * k, 5, sc=0.95, n=12, cols=SMOKE_WARM, rim="#1a0e16",
                              alpha=0.9, sy=0.8, disk=True)
    grow = ease_out(t / 0.42, 3)
    rad = 0.14 + 0.46 * grow
    zoom = 1 - 0.45 * grow
    dx, dy = X / (R + 1e-3), Y / (R + 1e-3)
    tongues = sample(fbm_tex(c.seed + 3, 3.2), dx * 0.16 + 0.1, dy * 0.16 + t * 0.08)
    n = c.warp_noise(2.4, 0.2, -t * 0.3, 1.2, 7, X=X * zoom, Y=Y * zoom - t * 0.4)
    q = R / rad
    d = 1 - q
    d += (tongues - 0.5) * 1.4 * smooth(0.25, 0.9, q)
    d += (n - 0.5) * 0.75
    e = ease_in((t - 0.12) / 0.88, 1.5)
    d -= e * (0.95 + 0.55 * (1 - np.clip(q, 0, 1)))
    v = d * (1 - 0.25 * t) + 0.12 * env(t, 0, 0.05, 0.1, 0.3)
    jit = c.noise(6, 0.3, 0.1, 9)
    fire = toon(v, FIRE, jitter=jit)
    img = over(img, fire)
    # opening flash + pressure ring
    if t < 0.3:
        img = add(img, flash(c, 0.18 + 0.5 * t, "#fff6d6", (1 - t / 0.3) ** 2 * 0.95), 1)
        rr = 0.15 + 0.72 * ease_out(t / 0.3, 2)
        img = add(img, layer(hexc("#ffd27a"), ring(c, rr, 0.03 * (1 - t / 0.3) + 0.004)
                             * (1 - t / 0.3)), 0.8)
    draw_sparks(img, c, st["emb"], t, hexc("#ff8a2a"), "#fff3b0", tail=0.06)
    return bloom(img, (3, 10, 26), 0.55, 0.72)


@fx("fire_loop", "持續燃燒", "fire", frames=32, loop=True, seed=12,
    tags=("火", "持續", "地面", "灼燒"),
    desc="可無縫循環的地面火焰，適合灼燒狀態或火焰地帶。", anchor=(0.5, 0.85))
def fire_loop(c, t, st):
    if "emb" not in st:
        r = c.rng
        st["emb"] = [(r.uniform(-0.35, 0.35), r.random(), r.uniform(0.006, 0.016),
                      float(r.integers(1, 3))) for _ in range(22)]
    X, Y = c.X, c.Y
    img = c.blank()
    h = (Y + 0.78) / 1.55
    width = 0.5 * np.clip(1 - h, 0, 1) ** 0.75 + 0.02
    base = 1 - np.abs(X) / width - h * 0.55
    # warp fields drift at 0.6x so they do not tile over one loop: cross-fade two samples one loop apart
    n1 = c.warp_noise(3.0, 0.11, -t * 1.0, 0.9, 3, X=X, Y=Y) * (1 - t) + c.warp_noise(3.0, 0.11, -(t - 1) * 1.0, 0.9, 3, X=X, Y=Y) * t
    n2 = c.noise(6.5, 0.4, -t * 2.0, 5)
    d = base + (n1 - 0.5) * 1.1 + (n2 - 0.5) * 0.45 - 0.08
    d = np.where(h < 0, base + (n1 - 0.5) * 0.6, d)
    # ground glow
    gl = layer(hexc("#ff7a2a"), smooth(0.55, 0.0, np.hypot(X * 0.9, (Y + 0.78) * 3.2)) * 0.55)
    img = add(img, gl, 0.5)
    img = over(img, toon(d * 0.9, FIRE, jitter=c.noise(5, 0.2, -t, 8)))
    for x0, ph, sz, sp in st["emb"]:
        a = (t * sp + ph) % 1
        y = -0.65 + a * 1.55
        x = x0 * (1 - a * 0.5) + 0.05 * math.sin(TAU * (a * 2 + ph))
        splat(img, c, x, y, sz * (1 - a * 0.5), hexc("#ffb040"), (1 - a) * 0.95,
              soft=0.4, tail=(x, y - 0.05), core=hexc("#fff4c0"))
    return bloom(img, (3, 9, 22), 0.5, 0.75)


@fx("fireball", "火球飛行", "fire", frames=24, loop=True, seed=13,
    tags=("火", "投射物", "飛行"), desc="向右飛的火球，尾焰可循環，旋轉方向即可改飛行方向。",
    anchor=(0.62, 0.5))
def fireball(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    hx = 0.32
    # tail: distance to the axis, widening toward the head
    u = np.clip((hx - X) / 1.25, 0, 1)
    w = 0.26 * (1 - u) ** 0.8 + 0.01
    body = 1 - np.hypot(np.maximum(X - hx, 0) / 0.26, Y / w)
    body = np.where(X > hx, 1 - np.hypot((X - hx) / 0.26, Y / 0.26), 1 - np.abs(Y) / w - u * 0.75)
    n = c.warp_noise(3.6, t * 2.0, 0.13, 0.9, 4)
    n2 = c.noise(7, t * 3.0, 0.5, 6)
    d = body + (n - 0.5) * 0.9 * (0.3 + u) + (n2 - 0.5) * 0.35
    img = over(img, toon(d, FIRE, jitter=n2))
    # bright heart
    img = add(img, flash(c, 0.2, "#fffbe8", 0.9, hx + 0.02, 0, 1.0), 1)
    if "sp" not in st:
        r = c.rng
        st["sp"] = [(r.random(), r.uniform(-0.18, 0.18), r.uniform(0.006, 0.015)) for _ in range(16)]
    for ph, y0, sz in st["sp"]:
        a = (t * 2 + ph) % 1
        x = hx - 0.1 - a * 1.1
        y = y0 * (1 + a * 1.5)
        splat(img, c, x, y, sz * (1 - a), hexc("#ff9a30"), 1 - a, soft=0.4,
              tail=(x + 0.07, y), core=hexc("#fff2b0"))
    return bloom(img, (3, 9, 22), 0.55, 0.72)


@fx("fire_pillar", "火柱噴發", "fire", frames=32, w=256, h=512, seed=14,
    tags=("火", "柱", "大招", "地面"), desc="從地面噴起的火柱，衝上去後從底部燒散。",
    anchor=(0.5, 0.9))
def fire_pillar(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    top = -1.75 + 3.6 * ease_out(t / 0.35, 3)
    gy = -1.75
    h = np.clip((Y - gy) / (top - gy + 1e-3), 0, 1.4)
    width = 0.34 * (1 - 0.35 * h) + 0.12 * smooth(0.2, 0.0, h)
    n = c.warp_noise(2.8, 0.17, -t * 3.0, 0.9, 3)
    n2 = c.noise(6, 0.3, -t * 5, 9)
    d = 1 - np.abs(X) / width - smooth(0.75, 1.15, h) * 1.2
    d = np.where(Y < gy, -1, d)
    d += (n - 0.5) * 1.0 + (n2 - 0.5) * 0.35
    e = ease_in((t - 0.4) / 0.6, 1.6)
    d -= e * (1.6 - 0.9 * np.clip((Y - gy) / 3.5, 0, 1))
    img = over(img, toon(d * 0.95, FIRE, jitter=n2))
    # ground burst ring
    if t < 0.5:
        k = t / 0.5
        Ry = np.hypot(X, (Y - gy) * 3.0)
        img = add(img, layer(hexc("#ffb347"), smooth(0.05, 0.0, np.abs(Ry - (0.2 + 0.8 * ease_out(k)))) * (1 - k)), 0.7)
    if "emb" not in st:
        st["emb"] = Particles(c.rng, 40, origin=(0, gy + 0.2), speed=(1.5, 4.0),
                              angle=(math.pi * 0.35, math.pi * 0.65), size=(0.01, 0.022),
                              life=(0.4, 0.9), delay=(0.05, 0.35), drag=1.2, grav=(0, -1.5),
                              spread_r=0.15)
    draw_sparks(img, c, st["emb"], t, hexc("#ff8a2a"), "#fff3b0", tail=0.05)
    return bloom(img, (3, 10, 28), 0.5, 0.72)


# ====================================================================== ice
ICE = ("#16386e", "#3f8fd6", "#9fe4ff", "#ffffff")
ICE_LINE = "#0f2a55"
FROST = ("#3a5f9a", "#8fb8e8", "#d8f2ff", "#ffffff")
LIGHT = np.array([-0.55, 0.8])


def draw_shards(c, shards, outline=ICE_LINE, cols=ICE, alpha=1.0):
    """shards: list of (cx, cy, ang, L, W, a). Two-tone faceted crystals."""
    def paint(d, P, s):
        for cx, cy, ang, L, W, a in shards:
            if a <= 0.01 or L <= 0.002:
                continue
            f1, f2, n, tip, tail = shard_faces(cx, cy, ang, L, W)
            lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] > 0
            ca = a * alpha
            ow = max(1, int(s * 0.012))
            d.polygon([P(*p) for p in f1 + [f2[2]]], fill=rgb8(outline, ca), outline=rgb8(outline, ca), width=ow)
            d.polygon([P(*p) for p in f1], fill=rgb8(cols[2] if lit else cols[0], ca))
            d.polygon([P(*p) for p in f2], fill=rgb8(cols[1] if lit else cols[2], ca))
            d.line([P(*tip), P(*tail)], fill=rgb8(cols[3], ca), width=max(1, int(s * 0.007)))
    return draw_rgba(c, paint)


def glints(c, img, pts, size, col="#ffffff", a=1.0):
    for x, y, k in pts:
        r = size * k
        for ang in (0, math.pi / 2):
            ca, sa = math.cos(ang), math.sin(ang)
            splat(img, c, x - ca * r, y - sa * r, r * 0.09, hexc(col), a,
                  soft=0.5, tail=(x + ca * r, y + sa * r))


@fx("ice_shatter", "冰晶碎裂", "ice", frames=28, seed=21,
    tags=("冰", "命中", "碎裂", "爆發"), desc="冰晶在中心凝結後炸開，碎片帶光面暗面向外飛散，留下一圈寒霧。")
def ice_shatter(c, t, st):
    rng = c.rng
    if "sh" not in st:
        n = 22
        n = 14
        st["sh"] = [(TAU * i / n + rng.uniform(-0.2, 0.2), rng.uniform(0.4, 0.85), rng.uniform(0.12, 0.24),
                     rng.uniform(0.26, 0.38), rng.uniform(-4, 4), rng.uniform(0.6, 1.0)) for i in range(n)]
        st["gl"] = [(rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), rng.uniform(0.5, 1.0), rng.random()) for _ in range(9)]
    img = c.blank()
    # frost mist ring
    if t > 0.12:
        k = (t - 0.12) / 0.88
        r = 0.25 + 0.5 * ease_out(k, 2)
        d = 1 - np.abs(c.R - r) / (0.1 + 0.08 * k)
        d += (c.warp_noise(2.4, k * 0.3, 0.2, 0.8, 4) - 0.5) * 1.1
        d -= 0.25 + ease_in(k, 1.4) * 1.2
        img = over(img, cel_volume(c, d * 0.5, FROST, depth=0.035, alpha=0.7))
    # forming crystal
    if t < 0.2:
        k = t / 0.2
        cs = [(0, 0, a + 0.3, 0.12 + 0.2 * ease_out(k), 0.055, 1.0) for a in np.linspace(0, TAU, 6, endpoint=False)]
        img = over(img, draw_shards(c, cs))
    else:
        k = (t - 0.2) / 0.8
        cs = []
        for ang, sp, L, W, spin, life in st["sh"]:
            q = min(1, k / life)
            dist = 0.08 + sp * ease_out(q, 3)
            a = 1 - smooth(0.6, 1.0, q)
            cs.append((math.cos(ang) * dist, math.sin(ang) * dist, ang + spin * q * 0.4,
                       L * (1 - 0.35 * q), L * W, a))
        img = over(img, draw_shards(c, cs))
    if t < 0.32:
        k = t / 0.32
        img = add(img, flash(c, 0.15 + 0.35 * k, "#e8fbff", (1 - k) ** 2), 1)
        img = add(img, layer(hexc("#bff2ff"), ring(c, 0.2 + 0.75 * ease_out(k), 0.025 * (1 - k) + 0.004) * (1 - k)), 0.9)
    gl = [(x, y, s * (0.5 + 0.5 * math.sin(TAU * (t * 2 + p)))) for x, y, s, p in st["gl"]]
    glints(c, img, gl, 0.06, a=env(t, 0.15, 0.3, 0.7, 1.0))
    return bloom(img, (3, 10, 24), 0.45, 0.8)


@fx("frost_nova", "寒霜新星", "ice", frames=32, seed=22,
    tags=("冰", "範圍", "地面", "大招"), desc="地面結霜擴散，外圈冰刺依序冒出再碎掉，適合俯視角的範圍招。")
def frost_nova(c, t, st):
    rng = c.rng
    if "sp" not in st:
        n = 18
        st["sp"] = [(TAU * i / n + rng.uniform(-0.08, 0.08), rng.uniform(0.85, 1.15),
                     rng.uniform(0.0, 0.12)) for i in range(n)]
        st["sp2"] = [(TAU * (i + 0.5) / n + rng.uniform(-0.1, 0.1), rng.uniform(0.6, 0.85),
                      rng.uniform(0.05, 0.18)) for i in range(n)]
    img = c.blank()
    grow = ease_out(t / 0.35, 3)
    R0 = 0.72 * grow
    # frozen ground disc with cracked-ice cells
    f1, f2 = worley_tex(c.seed, 7)
    u, v = c.X * 0.32 + 0.5, c.Y * 0.32 + 0.5
    edge = sample(f2, u, v) - sample(f1, u, v)
    fade = 1 - smooth(0.65, 1.0, t)
    d = 1 - c.R / max(R0, 1e-3) + (c.noise(4, 0.1, 0.4, 3) - 0.5) * 0.5
    disc = cel_volume(c, d * 0.4, ("#4f7fbd", "#8cc1ec", "#cdeeff"), depth=0.03, alpha=0.55 * fade)
    img = over(img, disc)
    cracks = smooth(0.07, 0.02, edge) * smooth(-0.02, 0.05, d) * fade
    img = add(img, layer(hexc("#eaffff"), cracks * 0.8), 0.5)
    shards = []
    for lst, rad in ((st["sp2"], 0.45), (st["sp"], 0.62)):
        for ang, h, dl in lst:
            q = np.clip((t - 0.1 - dl) / 0.22, 0, 1)
            if q <= 0:
                continue
            L = 0.17 * h * ease_out(q, 2) * (1 - smooth(0.7, 0.95, t) * 0.6)
            a = 1 - smooth(0.78, 0.98, t)
            r = rad * grow
            shards.append((math.cos(ang) * r, math.sin(ang) * r, ang, L, L * 0.33, a))
    img = over(img, draw_shards(c, shards))
    if t > 0.75:
        if "bits" not in st:
            st["bits"] = Particles(rng, 40, speed=(0.3, 1.0), size=(0.006, 0.014),
                                   life=(0.5, 1.0), drag=2.0, spread_r=0.6, grav=(0, -0.2))
        draw_sparks(img, c, st["bits"], (t - 0.75) * 3, hexc("#cfefff"), "#ffffff", tail=0.02)
    if t < 0.3:
        k = t / 0.3
        img = add(img, layer(hexc("#dffaff"), ring(c, 0.1 + 0.8 * ease_out(k), 0.03 * (1 - k) + 0.004) * (1 - k)), 0.9)
    return bloom(img, (3, 9, 22), 0.4, 0.8)


# ================================================================ lightning
BOLT = ("#ffffff", "#8fc6ff", "#4b3fd6")


@fx("lightning_strike", "落雷", "lightning", frames=28, w=256, h=512, seed=31,
    tags=("雷", "落下", "大招", "命中"), desc="雷從天上劈下，先有細細的前導，再一道粗雷閃三下，地面炸出電光。",
    anchor=(0.5, 0.9))
def lightning_strike(c, t, st):
    rng = np.random.default_rng(c.seed * 100 + int(t * 9))
    img = c.blank()
    top, gy = 1.95, -1.65
    if t < 0.1:
        k = t / 0.1
        path = lightning_tree(np.random.default_rng(c.seed), (0.05, top), (0, gy), 7, 0.25, 4, 0.35)
        pts, _ = path[0]
        cut = max(2, int(len(pts) * k))
        m = stroke_mask(c, [(pts[:cut], 1)], 0.012)
        img = over(img, energy(c, m, "#ffffff", "#bfe4ff", "#6c7dff", 6, 1.0, 0.8))
    else:
        k = (t - 0.1) / 0.9
        flick = 1.0 if (int(t * 28) % 3) != 1 else 0.55
        a = (1 - smooth(0.35, 0.8, k)) * flick
        if a > 0.01:
            path = lightning_tree(rng, (rng.uniform(-0.1, 0.1), top), (0, gy), 7, 0.22, 5, 0.4)
            m = stroke_mask(c, path, 0.05 * (1 - 0.6 * k))
            img = over(img, energy(c, m, *BOLT, glow_sigma=14, glow_gain=1.4, a=a))
        # ground impact
        gx = np.hypot(c.X, (c.Y - gy) * 2.6)
        q = ease_out(k / 0.6, 2)
        img = add(img, layer(hexc("#d6ecff"), smooth(0.5 * (1 - k), 0, gx) * (1 - k) ** 1.5), 1)
        img = add(img, layer(hexc("#8fb5ff"), smooth(0.035, 0, np.abs(gx - (0.15 + 0.85 * q))) * (1 - q)), 0.8)
        if k < 0.6:
            arcs = []
            for i in range(5):
                ang = rng.uniform(0.1, math.pi - 0.1)
                L = rng.uniform(0.25, 0.6)
                arcs.append((jagged_path(rng, (0, gy), (math.cos(ang) * L * 1.3, gy + math.sin(ang) * L * 0.45), 4, 0.35), 0.6))
            m = stroke_mask(c, arcs, 0.012)
            img = over(img, energy(c, m, *BOLT, glow_sigma=6, a=1 - k / 0.6))
        if "sp" not in st:
            st["sp"] = Particles(np.random.default_rng(c.seed), 30, origin=(0, gy), speed=(1.2, 3.0),
                                 angle=(0.2, math.pi - 0.2), size=(0.006, 0.014), life=(0.3, 0.7),
                                 drag=2.5, grav=(0, -3.0))
        draw_sparks(img, c, st["sp"], k, hexc("#cfe6ff"), "#ffffff", tail=0.05)
    return bloom(img, (3, 10, 26), 0.55, 0.7)


@fx("lightning_burst", "雷爆", "lightning", frames=24, seed=32,
    tags=("雷", "範圍", "爆發", "俯視"), desc="中心雷球爆開，十道閃電向四周劈出並閃爍，適合俯視角範圍傷害。")
def lightning_burst(c, t, st):
    rng = np.random.default_rng(c.seed * 100 + int(t * 12))
    img = c.blank()
    a = 1 - smooth(0.45, 0.9, t)
    grow = ease_out(t / 0.2, 2)
    paths = []
    for i in range(10):
        ang = TAU * i / 10 + rng.uniform(-0.2, 0.2)
        L = (0.55 + rng.uniform(0, 0.35)) * grow
        paths += lightning_tree(rng, (0, 0), (math.cos(ang) * L, math.sin(ang) * L), 5, 0.28, 1, 0.4)
    if a > 0.01:
        m = stroke_mask(c, paths, 0.022)
        img = over(img, energy(c, m, *BOLT, glow_sigma=10, glow_gain=1.3, a=a))
    orb = 0.16 * (1 + 0.25 * math.sin(t * 40)) * (1 - t)
    img = add(img, flash(c, orb * 1.6, "#9db4ff", 0.8 * (1 - t)), 1)
    img = add(img, flash(c, orb, "#ffffff", 1 - t), 1)
    q = ease_out(t / 0.4, 2)
    img = add(img, layer(hexc("#a9c4ff"), ring(c, 0.15 + 0.8 * q, 0.03 * (1 - q) + 0.004) * (1 - q)), 0.9)
    return bloom(img, (3, 10, 24), 0.55, 0.7)


@fx("lightning_arc", "電弧", "lightning", frames=16, loop=True, w=384, h=128, seed=33,
    tags=("雷", "連鎖", "光束", "持續"), desc="左到右的電弧，可拉伸當連鎖閃電或電流光束。")
def lightning_arc(c, t, st):
    rng = np.random.default_rng(c.seed * 100 + int(round(t * 16)) // 2)
    img = c.blank()
    paths = []
    for j in range(2):
        p = jagged_path(rng, (-0.92, 0), (0.92, 0), 6, 0.12)
        paths.append((p, 1.0 if j == 0 else 0.45))
    m = stroke_mask(c, paths, 0.03)
    img = over(img, energy(c, m, *BOLT, glow_sigma=8, glow_gain=1.3))
    for x in (-0.92, 0.92):
        img = add(img, flash(c, 0.1, "#ffffff", 0.9, x, 0), 1)
    return bloom(img, (3, 8, 18), 0.5, 0.7)


# ===================================================================== holy
HOLY = [(0.0, "#c98a2a"), (0.1, "#ffcf5a"), (0.35, "#ffeaa0"), (0.65, "#fffbe8")]


def motes(c, img, st, key, t, n, area, col, rise=0.8, size=(0.008, 0.02), loop=False):
    if key not in st:
        r = np.random.default_rng(c.seed + len(key))
        st[key] = [(r.uniform(-area[0], area[0]), r.uniform(-area[1], area[1]), r.random(),
                    r.uniform(*size), r.uniform(0.6, 1.4)) for _ in range(n)]
    for x0, y0, ph, sz, sp in st[key]:
        if loop:
            sp = max(1, round(sp))  # whole cycles per loop keeps it seamless
        a = (t * sp + ph) % 1 if loop else np.clip(t * sp * 1.5 - ph * 0.5, 0, 1)
        if a <= 0 or a >= 1:
            continue
        y = y0 + a * rise
        x = x0 + 0.03 * math.sin(TAU * (a * 2 + ph))
        tw = math.sin(math.pi * a)
        splat(img, c, x, y, sz * (0.5 + 0.5 * tw), hexc(col), tw, soft=0.6, core=hexc("#ffffff"))


@fx("holy_pillar", "聖光柱", "holy", frames=32, w=256, h=512, seed=41,
    tags=("光", "聖", "柱", "大招", "治療"), desc="天上降下的金色光柱，地面亮起光環，光粒往上飄。", anchor=(0.5, 0.9))
def holy_pillar(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    gy = -1.65
    open_ = ease_out(t / 0.18, 3)
    close = 1 - smooth(0.6, 0.95, t)
    width = (0.05 + 0.2 * open_) * (0.35 + 0.65 * close)
    n = c.noise(2.0, 0.3, t * 2.0, 4, X=X * 4, Y=Y * 0.35)
    streak = c.noise(3.0, 0.7, t * 3.0, 6, X=X * 9, Y=Y * 0.25)
    bulge = 1 + 0.12 * np.sin(Y * 7 + t * 40)
    d = 1 - np.abs(X) / (width * bulge) + (n - 0.5) * 0.55
    d = d * 0.85 + (streak - 0.5) * 0.45 * smooth(0.1, 0.6, d)
    d = np.where(Y < gy, d - (gy - Y) * 8, d)
    rays = radial_rays(c, 9, 4, 3, t * 1.5)
    img = add(img, layer(hexc("#ffd36b"), smooth(-0.6, 0.6, d) * 0.4 * close), 0.6)
    img = over(img, toon(d * 0.9 * close + (close - 1) * 0.5,
                         [(0.0, "#a8601a"), (0.08, "#f0a830"), (0.25, "#ffd25a"), (0.5, "#ffeaa0"), (0.72, "#fff8e0"), (0.88, "#ffffff")]))
    # light rings sliding down the beam
    for i in range(4):
        q = (t * 2.2 + i / 4) % 1
        yy = 1.9 - q * (1.9 - gy)
        e_ = np.hypot(X / (width * 1.9 + 1e-3), (Y - yy) / 0.05)
        img = add(img, layer(hexc("#fff0b8"), smooth(0.18, 0.0, np.abs(e_ - 1)) * close * math.sin(math.pi * q)), 0.8)
    # ground halo (ellipse, top-down-ish)
    gx = np.hypot(X, (Y - gy) * 3.2)
    for rr, w in ((0.35 + 0.2 * open_, 0.025), (0.55 + 0.25 * open_, 0.012)):
        img = add(img, layer(hexc("#ffe08a"), smooth(w, 0, np.abs(gx - rr)) * close), 0.9)
    img = add(img, layer(hexc("#fff1c4"), smooth(0.6, 0, gx) * 0.5 * close), 0.6)
    if t < 0.25:
        img = add(img, layer(hexc("#ffffff"), smooth(0.9, 0, np.abs(X) * 4) * (1 - t / 0.25)), 1)
    motes(c, img, st, "m", t, 26, (0.35, 0.3), "#ffe9a8", rise=1.6)
    for i in range(len(st["m"])):
        pass
    return bloom(img, (4, 12, 30), 0.35, 0.8)


@fx("holy_burst", "聖光綻放", "holy", frames=28, seed=42,
    tags=("光", "聖", "爆發", "命中", "治療"), desc="金白色光芒從中心綻放，雙層光環與十字閃光，光粒緩緩落下。")
def holy_burst(c, t, st):
    img = c.blank()
    k = ease_out(t / 0.4, 3)
    a = 1 - smooth(0.5, 1.0, t)
    rays = radial_rays(c, 12, 5, c.seed, 0.3 * t)
    reach = 0.25 + 0.7 * k
    rv = rays * smooth(reach, reach * 0.2, c.R) * a
    img = add(img, layer(hexc("#ffd968"), rv * 0.9), 0.7)
    d = 1 - c.R / (0.18 + 0.12 * k) + (c.noise(3, 0.1, t, 5) - 0.5) * 0.3
    img = over(img, toon(d * a - (1 - a) * 0.6, HOLY))
    for rr, w, cc in ((0.3 + 0.45 * k, 0.02, "#ffe9a6"), (0.2 + 0.62 * k, 0.008, "#fff8de")):
        img = add(img, layer(hexc(cc), smooth(w, 0, np.abs(c.R - rr)) * a), 0.9)
    # cross sparkle
    s = star_burst(c, 4, 0.03, 0.5 * (1 - t) + 0.05, 0.03, rot=math.pi / 4 * 0 + 0.0, seed=1, jitter=0.0)
    img = add(img, layer(hexc("#ffffff"), s * env(t, 0, 0.06, 0.25, 0.5)), 1)
    motes(c, img, st, "m", t, 22, (0.7, 0.7), "#ffe9a8", rise=-0.3)
    return bloom(img, (4, 12, 28), 0.5, 0.72)


# ===================================================================== dark
DARK = [(0.0, "#0e0614"), (0.12, "#2b0f3d"), (0.35, "#5e1d7a"), (0.6, "#b13cd6"), (0.82, "#ff9cf5")]


@fx("void_vortex", "虛空漩渦", "dark", frames=32, loop=True, seed=51,
    tags=("暗", "持續", "漩渦", "吸入"), desc="紫黑色的旋轉漩渦，中心是吞光的黑洞，可循環當吸入或詛咒地帶。")
def void_vortex(c, t, st):
    R, A = c.R + 1e-4, c.A
    img = c.blank()
    arms = 3
    tw = A + 2.4 * np.log(R + 0.05) - TAU * t / arms * 1
    # sample noise in spiral-aligned coordinates so it swirls and loops
    u = np.cos(tw) * (0.3 + R)
    v = np.sin(tw) * (0.3 + R)
    tw2 = tw + TAU / arms  # the same spiral one loop earlier; cross-fade so the noise also loops
    n = c.noise(2.4, 0, 0, 7, X=u, Y=v) * (1 - t) + c.noise(2.4, 0, 0, 7, X=np.cos(tw2) * (0.3 + R), Y=np.sin(tw2) * (0.3 + R)) * t
    band = 0.5 + 0.5 * np.cos(arms * tw)
    d = (band * 0.8 + (n - 0.5) * 0.9) * smooth(0.95, 0.35, R) * smooth(0.06, 0.22, R)
    img = over(img, toon(d * 1.25 - 0.05, DARK, jitter=n))
    hole = smooth(0.2, 0.15, R)
    img = over(img, layer(hexc("#050208"), hole))
    img = add(img, layer(hexc("#d45cff"), smooth(0.03, 0, np.abs(R - 0.2)) * 0.9), 0.8)
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(r.uniform(0.3, 0.9), r.uniform(0, TAU), r.random(), r.uniform(0.006, 0.014)) for _ in range(20)]
    for r0, a0, ph, sz in st["m"]:
        q = (t + ph) % 1
        rr = r0 * (1 - q) + 0.2 * q
        aa = a0 + q * 3.0
        splat(img, c, rr * math.cos(aa), rr * math.sin(aa), sz, hexc("#e48bff"), math.sin(math.pi * q),
              soft=0.5, core=hexc("#ffffff"))
    return bloom(img, (3, 9, 22), 0.45, 0.65)


@fx("dark_burst", "暗影荊棘", "dark", frames=30, seed=52,
    tags=("暗", "爆發", "命中", "荊棘"), desc="黑紫色荊棘從地面向外刺出，伴隨暗煙，最後枯萎散去。")
def dark_burst(c, t, st):
    rng = np.random.default_rng(c.seed)
    if "th" not in st:
        st["th"] = [(TAU * i / 9 + rng.uniform(-0.25, 0.25), rng.uniform(0.6, 1.0), rng.uniform(0.07, 0.11),
                     rng.uniform(-1.2, 1.2)) for i in range(9)]
    img = c.blank()
    R, A = c.R, c.A
    grow = ease_out(t / 0.25, 3)
    wither = smooth(0.45, 0.95, t)
    # smoke under
    if t > 0.1:
        k = (t - 0.1) / 0.9
        d = puff_field(c, 0, 0, 0.35 + 0.4 * k, k * 0.4, 9, 1.0, 2.4) - ease_in(k, 1.4) * 1.3
        img = over(img, cel_volume(c, d * 0.6, ("#140a1c", "#2e1840", "#563070", "#8a55a8"), alpha=0.95))
    field = np.full_like(R, -1.0)
    for ang, L, w, curl in st["th"]:
        aa = A - ang - curl * R  # curved thorn
        aa = (aa + math.pi) % TAU - math.pi
        Lr = L * 0.85 * grow
        prof = np.clip(1 - R / max(Lr, 1e-3), 0, 1)
        width = w * prof ** 0.9 * (1 - wither * 0.7)
        across = np.abs(aa) * R
        field = np.maximum(field, 1 - across / (width + 1e-4) - (R > Lr) * 2)
    field -= wither * 0.6
    img = over(img, toon(field * 0.8, [(0.0, "#0a0410"), (0.25, "#3b1252"), (0.6, "#9b33c4"), (0.85, "#f39bff")]))
    if t < 0.3:
        k = t / 0.3
        img = add(img, layer(hexc("#c053ff"), ring(c, 0.1 + 0.8 * ease_out(k), 0.03 * (1 - k) + 0.004) * (1 - k)), 0.8)
        img = over(img, layer(hexc("#090310"), smooth(0.16 * (1 - k) + 0.02, 0, R)))
    return bloom(img, (3, 9, 22), 0.45, 0.7)


# ===================================================================== wind
WIND = ("#1f6f73", "#59c9b4", "#c9fff0", "#ffffff")


def crescent(c, cx, cy, r, thick, ang, span, prog, fade):
    """Sweeping crescent blade: reveal along its arc as prog goes 0..1."""
    X, Y = c.X - cx, c.Y - cy
    R = np.hypot(X, Y)
    A = np.arctan2(Y, X)
    rel = ((A - ang + math.pi) % TAU) - math.pi
    s = (rel + span / 2) / span  # 0..1 along arc
    head = prog
    tail = prog - 0.75
    along = np.clip((s - tail) / (head - tail + 1e-4), 0, 1)
    th = thick * np.sin(np.clip(along, 0, 1) * math.pi) ** 0.7
    inside = (s >= tail) & (s <= head) & (s >= 0) & (s <= 1)
    d = 1 - np.abs(R - r) / (th + 1e-4)
    return np.where(inside, d, -1) * fade


@fx("wind_slash", "風刃三連", "wind", frames=20, seed=61,
    tags=("風", "斬擊", "命中", "連段"), desc="三道月牙形風刃接連劃過，刃後拖著半透明氣流，帶速度線。")
def wind_slash(c, t, st):
    img = c.blank()
    blades = [(-0.05, 0.05, 0.6, 0.2, 2.3, 2.6, 0.0), (0.08, -0.08, 0.55, 0.17, -0.7, 2.5, 0.13),
              (0.0, 0.0, 0.7, 0.15, 0.85, 2.8, 0.26)]
    for cx, cy, r, th, ang, span, dl in blades:
        q = np.clip((t - dl) / 0.28, 0, 1)
        if q <= 0:
            continue
        life = np.clip((t - dl) / 0.7, 0, 1)
        fade = 1 - smooth(0.45, 1.0, life)
        X, Y = c.X - cx, c.Y - cy
        R = np.hypot(X, Y)
        rel = ((np.arctan2(Y, X) - ang + math.pi) % TAU) - math.pi
        s_ = (rel + span / 2) / span
        head = ease_out(q, 2)
        along = np.clip(s_ / (head + 1e-4), 0, 1)
        on = (s_ >= 0) & (s_ <= head)
        prof = np.sin(np.clip(along, 0, 1) ** 1.6 * math.pi) ** 0.6  # thick near the head, sharp tip
        thk = th * prof * (0.55 + 0.45 * fade)
        off = R - r + 0.35 * thk  # crescent: inner edge curves more
        d = np.where(on, 1 - np.abs(off) / (thk + 1e-4), -1)
        d = d - (1 - fade) * 0.9 - (1 - along) * 0.5 * life
        # airy trail behind the blade
        tr = np.where(on, 1 - np.abs(R - r - 0.06) / (th * 1.8 * prof + 1e-4), -1) - (1 - along) * 0.8
        img = over(img, layer(hexc("#bff7ea"), smooth(0.0, 0.5, tr) * 0.35 * fade))
        img = over(img, toon(d, [(0.0, WIND[0]), (0.12, WIND[1]), (0.42, WIND[2]), (0.72, WIND[3])]))
        # speed lines riding the arc
        for j, dr in enumerate((-0.16, 0.14, 0.22)):
            sl = np.where(on & (along > 0.35 + 0.15 * j), smooth(0.012, 0.0, np.abs(R - r - dr)), 0)
            img = add(img, layer(hexc("#e6fff8"), sl * fade * (along - 0.3)), 0.8)
    if "sp" not in st:
        st["sp"] = Particles(np.random.default_rng(c.seed), 24, speed=(1.0, 2.4), size=(0.006, 0.013),
                             life=(0.3, 0.7), delay=(0.05, 0.35), drag=2.5, spread_r=0.4)
    draw_sparks(img, c, st["sp"], t, hexc("#7fe0c8"), "#ffffff", tail=0.08)
    return bloom(img, (3, 8, 18), 0.3, 0.8)


@fx("tornado", "龍捲風", "wind", frames=32, loop=True, w=256, h=384, seed=62,
    tags=("風", "持續", "龍捲", "控制"), desc="可循環的龍捲風，上寬下窄，帶旋轉的氣流層與繞圈的碎屑。", anchor=(0.5, 0.9))
def tornado(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    bot, top = -1.35, 1.3
    h = np.clip((Y - bot) / (top - bot), 0, 1)
    sway = 0.08 * np.sin(h * 4 + TAU * t)
    width = 0.12 + 0.55 * h ** 1.4
    xx = (X - sway) / width
    inside = 1 - np.abs(xx)
    ang = np.arcsin(np.clip(xx, -1, 1))
    u = ang / math.pi + t * 2  # integer per loop -> seamless
    stripes = sample(fbm_tex(c.seed, 3.0), u * 0.5, h * 1.2 - t)
    bands = 0.5 + 0.5 * np.sin(TAU * (h * 6 - ang / math.pi * 1.2 - 2 * t))
    d = inside * 0.9 - 0.12 + (bands - 0.5) * 0.75 * np.clip(inside, 0, 1) ** 0.4 + (stripes - 0.5) * 0.35
    d = np.where((Y < bot) | (Y > top), -1, d - smooth(0.92, 1.0, h) * 1.5)
    shade = np.clip(0.55 + 0.45 * xx * -1, 0, 1)
    col = toon(d * 0.8, [(0.0, "#2c5b66"), (0.2, "#6fb8b0"), (0.5, "#c8f2e6"), (0.78, "#ffffff")])
    img = over(img, col)
    # ground dust
    gx = np.hypot(X, (Y - bot) * 3)
    dd = 1 - gx / 0.55 + (c.noise(3, t, 0, 4) - 0.5) * 0.6
    img = over(img, cel_volume(c, dd * 0.4, ("#5b5148", "#8a7f70", "#bfb3a0"), alpha=0.8))
    if "deb" not in st:
        r = np.random.default_rng(c.seed)
        st["deb"] = [(r.random(), r.uniform(0.1, 0.9), r.uniform(0.008, 0.018)) for _ in range(14)]
    for ph, hh, sz in st["deb"]:
        a = TAU * (t * 2 + ph)
        w = 0.12 + 0.55 * hh ** 1.4 + 0.08
        x = math.sin(a) * w
        y = bot + hh * (top - bot) + math.cos(a) * 0.05
        if math.cos(a) < 0:
            continue
        splat(img, c, x, y, sz, hexc("#3c4a44"), 1.0, soft=0.3)
    return img


# ==================================================================== earth
ROCK = ("#3a2a20", "#6e5038", "#a8865e", "#e0c898")
DUST = ("#5c4a3a", "#8c745a", "#bba07a", "#e2cfa6")


def draw_rocks(c, rocks):
    """rocks: (x, y, size, rot, poly, a) cel-shaded chunks lit from top-left."""
    def paint(d, P, s):
        for x, y, sz, rot, poly, a in rocks:
            if a <= 0.01 or sz <= 0.002:
                continue
            cr, sr = math.cos(rot), math.sin(rot)
            pts = [(x + (px * cr - py * sr) * sz, y + (px * sr + py * cr) * sz) for px, py in poly]
            d.polygon([P(*p) for p in pts], fill=rgb8(ROCK[0], a), outline=rgb8("#1d140f", a),
                      width=max(1, int(s * 0.01)))
            for k, col, off in ((0.78, ROCK[1], 0.12), (0.5, ROCK[2], 0.26), (0.22, ROCK[3], 0.38)):
                ox, oy = LIGHT[0] * off * sz, LIGHT[1] * off * sz
                d.polygon([P(x + ox + (px * cr - py * sr) * sz * k, y + oy + (px * sr + py * cr) * sz * k)
                           for px, py in poly], fill=rgb8(col, a))
    return draw_rgba(c, paint)


def crack_paths(rng, n, reach, depth=5):
    paths = []
    for i in range(n):
        ang = TAU * i / n + rng.uniform(-0.25, 0.25)
        L = reach * rng.uniform(0.7, 1.0)
        main = jagged_path(rng, (0, 0), (math.cos(ang) * L, math.sin(ang) * L), depth, 0.22)
        paths.append(main)
        j = rng.integers(len(main) // 3, len(main) * 2 // 3)
        a2 = ang + rng.choice([-1, 1]) * rng.uniform(0.4, 0.9)
        p = main[j]
        paths.append(jagged_path(rng, p, (p[0] + math.cos(a2) * L * 0.35, p[1] + math.sin(a2) * L * 0.35), depth - 1, 0.25))
    return paths


@fx("rock_burst", "岩石崩裂", "earth", frames=30, seed=71,
    tags=("土", "爆發", "命中", "碎石"), desc="地面裂開，石塊帶三層光影向外彈飛再落下，揚起一圈沙塵。")
def rock_burst(c, t, st):
    rng = np.random.default_rng(c.seed)
    if "rk" not in st:
        st["rk"] = [(rng.uniform(0, TAU), rng.uniform(0.35, 0.8), rng.uniform(0.05, 0.1), rng.uniform(-5, 5),
                     rock_poly(rng), rng.uniform(0.5, 1.0)) for _ in range(14)]
        st["cr"] = crack_paths(rng, 7, 0.6)
    img = c.blank()
    # dust ring
    if t > 0.08:
        k = (t - 0.08) / 0.92
        r = 0.2 + 0.55 * ease_out(k, 2)
        d = 1 - np.abs(c.R - r) / (0.16 + 0.1 * k) + (c.warp_noise(2.6, k * 0.3, 0.1, 0.8, 3) - 0.5) * 1.2
        d -= 0.15 + ease_in(k, 1.5) * 1.3
        img = over(img, cel_volume(c, d * 0.5, DUST, depth=0.04, alpha=0.85))
    # glowing cracks
    k = ease_out(t / 0.2, 2)
    paths = [(p[: max(2, int(len(p) * k))], 1.0) for p in st["cr"]]
    m = stroke_mask(c, paths, 0.016)
    ca = 1 - smooth(0.4, 0.8, t)
    img = over(img, layer(hexc("#2a1a10"), blur(m, 2) * 1.5 * (1 - smooth(0.6, 1.0, t))))
    img = over(img, energy(c, m * ca, "#fff1c0", "#ffb04a", "#c4541c", 5, 1.0, ca))
    rocks = []
    for ang, sp, sz, spin, poly, life in st["rk"]:
        q = np.clip((t - 0.04) / (0.9 * life), 0, 1)
        if q <= 0:
            continue
        dist = sp * ease_out(q, 2)
        hgt = 0.35 * math.sin(math.pi * min(q, 1)) * sp
        scale = 1 + 0.5 * hgt
        a = 1 - smooth(0.85, 1.0, q)
        rocks.append((math.cos(ang) * dist, math.sin(ang) * dist + hgt, sz * scale, spin * q, poly, a))
    img = over(img, draw_rocks(c, rocks))
    return img


@fx("ground_crack", "大地裂痕", "earth", frames=32, seed=72,
    tags=("土", "地面", "範圍", "岩漿"), desc="地面一路裂開，裂縫裡透出熔岩光，邊緣翹起碎石後慢慢冷卻。")
def ground_crack(c, t, st):
    rng = np.random.default_rng(c.seed)
    if "cr" not in st:
        st["cr"] = crack_paths(rng, 5, 0.85, 6)
        st["rk"] = []
        for p in st["cr"][::2]:
            for j in range(2, len(p), max(2, len(p) // 5)):
                st["rk"].append((p[j][0] + rng.uniform(-0.04, 0.04), p[j][1] + rng.uniform(-0.04, 0.04),
                                 rng.uniform(0.04, 0.075), rng.uniform(0, TAU), rock_poly(rng, 6, 0.3),
                                 j / len(p)))
    img = c.blank()
    k = ease_out(t / 0.4, 2)
    paths = [(p[: max(2, int(len(p) * k))], 1.0) for p in st["cr"]]
    m = stroke_mask(c, paths, 0.016)
    m2 = stroke_mask(c, paths, 0.05)
    cool = smooth(0.5, 1.0, t)
    img = over(img, layer(hexc("#24170f"), blur(m2, 1.5) * (1 - cool)))
    hot = "#ffe7a0", "#ff8a2a", "#b8321a"
    img = over(img, energy(c, m, *hot, glow_sigma=8, glow_gain=1.0, a=1 - cool))
    img = over(img, layer(hexc("#4a3426"), m * cool * (1 - smooth(0.85, 1.0, t))))
    rocks = [(x, y, s * ease_out(np.clip((k - f) * 4, 0, 1)), r, poly, 1 - smooth(0.85, 1.0, t))
             for x, y, s, r, poly, f in st["rk"]]
    img = over(img, draw_rocks(c, rocks))
    return bloom(img, (3, 8, 18), 0.35, 0.8)


# ==================================================================== water
WATER = [(0.0, "#0d3a6e"), (0.12, "#1f7fd0"), (0.4, "#58c4f5"), (0.68, "#c9f3ff"), (0.86, "#ffffff")]


@fx("water_splash", "水花爆濺", "water", frames=26, seed=81,
    tags=("水", "爆發", "命中", "俯視"), desc="水團炸開成一圈浪花，水珠帶高光向外甩出，最後留下漣漪。")
def water_splash(c, t, st):
    rng = np.random.default_rng(c.seed)
    img = c.blank()
    R = c.R
    k = ease_out(t / 0.5, 2.5)
    r = 0.12 + 0.55 * k
    fade = smooth(0.35, 1.0, t)
    n = c.warp_noise(3.0, 0.2, t * 0.4, 0.6, 5)
    lobes = 0.5 + 0.5 * np.cos(c.A * 9 + (n - 0.5) * 4)
    d = 1 - np.abs(R - r) / (0.09 + 0.1 * (1 - k) + 0.05 * lobes) + (n - 0.5) * 0.6 - fade * 1.4
    if t < 0.25:
        d = np.maximum(d, 1 - R / (0.25 * (1 - t / 0.25) + 0.02) + (n - 0.5) * 0.4)
    img = over(img, toon(d * 0.9, WATER))
    # ripples
    for i, dl in enumerate((0.3, 0.5)):
        q = np.clip((t - dl) / (1 - dl), 0, 1)
        if q > 0:
            img = over(img, layer(hexc("#9fe2ff"), ring(c, 0.3 + 0.55 * q, 0.012) * (1 - q) * 0.9))
    if "dr" not in st:
        st["dr"] = Particles(rng, 30, speed=(1.4, 2.6), size=(0.014, 0.03), life=(0.45, 0.9),
                             delay=(0.0, 0.1), drag=3.0)
    x, y, vx, vy, age, alive = st["dr"].at(t)
    for i in np.nonzero(alive)[0]:
        a = 1 - smooth(0.7, 1.0, age[i])
        sz = st["dr"].size[i] * (1 - 0.5 * age[i])
        splat(img, c, x[i], y[i], sz * 1.15, hexc("#0d3a6e"), a, soft=0.2,
              tail=(x[i] - vx[i] * 0.04, y[i] - vy[i] * 0.04))
        splat(img, c, x[i], y[i], sz, hexc("#4fb8f0"), a, soft=0.2,
              tail=(x[i] - vx[i] * 0.04, y[i] - vy[i] * 0.04))
        splat(img, c, x[i] - sz * 0.3, y[i] + sz * 0.3, sz * 0.35, hexc("#ffffff"), a, soft=0.3)
    return bloom(img, (3, 8, 18), 0.3, 0.85)


@fx("water_ripple", "水波漣漪", "water", frames=32, loop=True, seed=82,
    tags=("水", "持續", "地面", "治療"), desc="一圈圈往外擴散的水波，地面積水或治療泉水可用，無縫循環。")
def water_ripple(c, t, st):
    img = c.blank()
    R = c.R
    pool = 1 - R / 0.82 + (c.noise(2.5, 0.2, 0.1, 3) - 0.5) * 0.3
    img = over(img, layer(hexc("#2e8fd6"), smooth(0.0, 0.08, pool) * 0.18))
    f1, f2 = worley_tex(c.seed, 6)
    ox, oy = math.cos(TAU * t) * 0.03, math.sin(TAU * t) * 0.03
    e = sample(f2, c.X * 0.3 + 0.5 + ox, c.Y * 0.3 + 0.5 + oy) - sample(f1, c.X * 0.3 + 0.5 + ox, c.Y * 0.3 + 0.5 + oy)
    caust = smooth(0.08, 0.02, e) * smooth(0.0, 0.2, pool)
    img = over(img, layer(hexc("#bff0ff"), caust * 0.3))
    for i in range(3):
        q = (t + i / 3) % 1
        rr = 0.1 + 0.68 * q
        w = 0.018 * (1 - q) + 0.006
        a = math.sin(math.pi * q) * smooth(0.0, 0.05, pool + 0.05)
        img = over(img, layer(hexc("#1b5fa0"), ring(c, rr + w * 0.8, w * 0.8) * a * 0.6))
        img = over(img, layer(hexc("#e8fbff"), ring(c, rr, w) * a))
    return img
