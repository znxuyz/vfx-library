"""Eleventh batch: advanced elemental skills.

fire tornado, ice spikes, chain lightning, magma eruption, tidal wave,
sandstorm (loop), vine whip, thunder orb (loop projectile).
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat, jagged_path
from fxkit import flash, Particles, draw_sparks, ring, cel_volume, puff_field, stroke_mask, energy, shard_faces
from registry import fx
from sprites import Canvas


# ================================================================ fire tornado
@fx("fire_tornado", "火焰龍捲", "fire", frames=40, fps=30, w=320, h=384, seed=1301,
    tags=("火", "龍捲風", "範圍", "持續"),
    desc="地上捲起一道橘紅色的火焰龍捲風，越往上越寬，裡面火舌一圈圈旋轉，火星往外甩，最後縮小散掉。",
    anchor=(0.5, 0.92))
def fire_tornado(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.84
    h = (c.Y - gy)  # height above ground
    grow = ease_out(np.clip(t / 0.3, 0, 1), 2)
    die = smooth(0.7, 1.0, t)
    top = 1.45 * grow
    hn = np.clip(h / 1.45, 0, 1)
    width = (0.05 + 0.55 * hn ** 1.6) * (1 - 0.5 * die)
    sway = 0.06 * np.sin(h * 3 - t * 6)
    u = (c.X - sway) / np.maximum(width, 1e-3)
    swirl = c.noise(1.0, t * 3, 0, 3, X=u * 1.6 + h * 1.2, Y=h * 2.2 - t * 6)
    band = 0.5 + 0.5 * np.sin(u * 3.0 + h * 11 - t * 30)
    v = 1 - np.abs(u) ** 1.5 + (swirl - 0.5) * 0.8 + band * 0.45 - 0.3
    v = np.where((h > -0.02) & (h < top), v, -2) - smooth(top - 0.25, top, h) * 1.5 - die * 1.3
    img = over(img, layer(hexc("#ff7a2a"), smooth(-0.8, 0.2, v) * 0.35 * (1 - die)))
    img = over(img, toon(v, [(0.0, "#c2321a"), (0.3, "#ff7a2a"), (0.6, "#ffc23a"), (0.85, "#fff4c0")]))
    base = 1 - np.hypot(c.X / (0.5 * grow + 0.01), (c.Y - gy) / 0.07) + (c.noise(5, t, 0, 4) - 0.5) * 0.5
    img = over(img, toon(base - die, [(0.0, "#c2321a"), (0.4, "#ff9a3a")]))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 50, origin=(0, gy + 0.6), speed=(0.8, 1.8),
                            angle=(0, TAU), size=(0.008, 0.018), life=(0.3, 0.6), delay=(0.1, 0.75), drag=1.5,
                            grav=(0, 0.8), spread_r=0.4)
    draw_sparks(img, c, st["p"], t, "#ffb02a", core="#fff6c8", tail=0.05)
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ================================================================== ice spikes
@fx("ice_spikes", "冰刺突襲", "ice", frames=32, fps=30, w=448, h=256, seed=1302,
    tags=("冰", "地面", "突刺", "直線"),
    desc="一排冰刺從左到右依序從地面刺出來，越後面越高，停一下後裂開碎掉，適合冰系地面直線攻擊。",
    anchor=(0.1, 0.86))
def ice_spikes(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(-0.75 + i * 0.27 + r.uniform(-0.03, 0.03), 0.18 + i * 0.05 + r.uniform(0, 0.05),
                    r.uniform(-0.25, 0.25), r.uniform(0.04, 0.06)) for i in range(7)]
    cv = Canvas(c)
    frost = np.zeros_like(c.X)
    for i, (x, L, tilt, w) in enumerate(st["s"]):
        t0 = 0.04 + i * 0.05
        q = np.clip((t - t0) / 0.12, 0, 1)
        if q <= 0:
            continue
        brk = np.clip((t - 0.62 - i * 0.025) / 0.2, 0, 1)
        frost = np.maximum(frost, 1 - np.hypot((c.X - x) / 0.16, (c.Y - gy) / 0.035))
        if brk >= 1:
            continue
        hh = L * ease_out(q, 3) * (1 - 0.3 * brk)
        ang = math.pi / 2 + tilt
        tipx, tipy = x + math.cos(ang) * hh, gy + math.sin(ang) * hh
        nx, ny = -math.sin(ang), math.cos(ang)
        a = 1 - brk
        cv.sprite([(x - nx * w, gy - ny * w), (tipx, tipy), (x + nx * w, gy + ny * w)], 0, 0, 1,
                  fill="#7fd0ff", line="#1e5fa8", alpha=a, lw=0.012)
        cv.sprite([(x - nx * w * 0.1, gy), (tipx, tipy), (x + nx * w, gy + ny * w)], 0, 0, 1,
                  fill="#d8f6ff", alpha=a * 0.9)
        cv.sprite([(x + nx * w * 0.2, gy + 0.02), (x + (tipx - x) * 0.55 + nx * w * 0.2, gy + (tipy - gy) * 0.55),
                   (x + nx * w * 0.55, gy + 0.02)], 0, 0, 1, fill="#ffffff", alpha=a * 0.8)
        if brk > 0:
            rng = np.random.default_rng(i + 7)
            for k in range(5):
                ka = rng.uniform(0.3, math.pi - 0.3)
                d = brk * rng.uniform(0.15, 0.35)
                px = x + (tipx - x) * rng.uniform(0.2, 0.9) + math.cos(ka) * d
                py = gy + (tipy - gy) * rng.uniform(0.2, 0.9) + math.sin(ka) * d - brk * brk * 0.3
                cv.sprite("diamond", px, py, 0.025 * (1 - brk * 0.5), ang=brk * 6 + k, fill="#bfeaff", line="#1e5fa8",
                          alpha=1 - brk)
    fade = 1 - smooth(0.75, 1.0, t)
    img = over(img, layer(hexc("#bfeaff"), smooth(0.0, 0.3, frost) * 0.7 * fade))
    img = over(img, cv.layer())
    if t < 0.5:
        for i, (x, L, tilt, w) in enumerate(st["s"]):
            q = (t - 0.04 - i * 0.05) / 0.12
            if 0 < q < 1:
                img = over(img, flash(c, 0.12, "#e8fbff", (1 - q) * 0.8, cx=x, cy=gy + 0.05))
    return bloom(img, (3, 8, 18), 0.3, 0.8)


# ============================================================= chain lightning
@fx("chain_lightning", "連鎖閃電", "lightning", frames=30, fps=30, w=512, h=256, seed=1303,
    tags=("雷", "連鎖", "多目標", "跳躍"),
    desc="從左邊放出的閃電依序跳到三個目標上，每跳一下目標就亮一個電光球，最後全部一起閃爍後消失，左邊對準手或法杖。",
    anchor=(0.06, 0.5))
def chain_lightning(c, t, st):
    img = c.blank()
    nodes = [(-0.88, 0.0), (-0.28, -0.12), (0.28, 0.14), (0.82, -0.06)]
    rng = np.random.default_rng(c.seed + int(t * 30 / 2))
    paths = []
    for i in range(3):
        t0 = 0.05 + i * 0.12
        if t < t0:
            continue
        q = np.clip((t - t0) / 0.06, 0, 1)
        a, b = nodes[i], nodes[i + 1]
        e = (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)
        paths.append((jagged_path(rng, a, e, 6, 0.22), 1.0))
        if rng.random() < 0.7:
            paths.append((jagged_path(rng, a, e, 5, 0.3), 0.45))
    fade = 1 - smooth(0.72, 1.0, t)
    flick = 0.75 + 0.25 * math.sin(t * 90)
    if paths:
        m = stroke_mask(c, paths, 0.014)
        img = over(img, energy(c, m, "#ffffff", "#9fd8ff", "#3a7aff", glow_sigma=10, a=fade * flick))
    for i in range(1, 4):
        t0 = 0.05 + (i - 1) * 0.12 + 0.06
        q = (t - t0) / 0.5
        if q <= 0:
            continue
        a = (1 - smooth(0.6, 1.0, q)) * fade
        x, y = nodes[i]
        img = over(img, flash(c, 0.16 * (1.4 - 0.4 * min(q * 4, 1)), "#9fd8ff", 0.6 * a, cx=x, cy=y))
        img = over(img, flash(c, 0.06, "#ffffff", a, cx=x, cy=y, soft=0.5))
        img = over(img, layer(hexc("#cfeaff"), ring(c, 0.05 + 0.2 * min(q * 3, 1), 0.012, cx=x, cy=y) *
                              (1 - min(q * 3, 1)) * fade))
    img = over(img, flash(c, 0.1, "#cfeaff", fade * 0.8 * (1 - smooth(0.3, 0.6, t)), cx=nodes[0][0], cy=nodes[0][1]))
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ============================================================= magma eruption
@fx("magma_eruption", "岩漿噴發", "fire", frames=40, fps=30, w=320, h=352, seed=1304,
    tags=("火", "土", "岩漿", "地面", "範圍"),
    desc="地面先裂開冒出紅光，接著岩漿柱往上噴發，岩漿塊拋出去落下，最後留下一灘慢慢冷卻變暗的岩漿。",
    anchor=(0.5, 0.88))
def magma_eruption(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.76
    if "cr" not in st:
        r = np.random.default_rng(c.seed)
        st["cr"] = [jagged_path(r, (0, gy), (math.cos(a) * 0.55, gy + math.sin(a) * 0.08), 5, 0.25)
                    for a in np.linspace(0.2, math.pi - 0.2, 5)] + \
                   [jagged_path(r, (0, gy), (math.cos(a) * 0.45, gy - 0.05), 5, 0.25) for a in (0.1, math.pi - 0.1)]
    crack = ease_out(np.clip(t / 0.2, 0, 1), 2)
    cool = smooth(0.55, 1.0, t)
    pool = 1 - np.hypot(c.X / 0.52, (c.Y - gy) / 0.1) + (c.noise(4, t * 0.3, 0, 2) - 0.5) * 0.4
    pk = smooth(0.15, 0.3, t)
    img = over(img, toon(pool - (1 - pk) * 3, [(0.0, "#3a1a10"), (0.15, "#b0281a" if cool < 0.6 else "#5a2a1a"),
                                       (0.5, "#ff7a1a" if cool < 0.8 else "#8a3a1a")]))
    m = stroke_mask(c, [(p, 1.0) for p in st["cr"]], 0.02 * crack)
    img = over(img, energy(c, m, "#fff0a0", "#ff8a1a", "#ff3a10", glow_sigma=6, a=crack * (1 - cool * 0.8)))
    q = np.clip((t - 0.18) / 0.5, 0, 1)
    if 0 < q < 1:
        hgt = 1.3 * math.sin(math.pi * q) ** 0.7
        w = 0.09 + 0.06 * q
        n = c.noise(1, 0, -t * 5, 6, X=c.X * 4, Y=c.Y * 2)
        col = 1 - np.abs(c.X + 0.03 * np.sin(c.Y * 8 + t * 20)) / (w * (1 + (c.Y - gy) * 0.4)) + (n - 0.5) * 0.7
        col = np.where((c.Y > gy - 0.05) & (c.Y < gy + hgt), col, -2) - smooth(gy + hgt - 0.15, gy + hgt, c.Y) * 1.2
        img = over(img, layer(hexc("#ff5a1a"), smooth(-0.6, 0.3, col) * 0.4))
        img = over(img, toon(col, [(0.0, "#c2281a"), (0.35, "#ff7a1a"), (0.7, "#ffd25a")]))
    if "b" not in st:
        st["b"] = Particles(np.random.default_rng(c.seed + 1), 14, origin=(0, gy + 0.3), speed=(1.4, 2.6),
                            angle=(0.9, math.pi - 0.9), size=(0.03, 0.055), life=(0.6, 0.9), delay=(0.2, 0.45),
                            drag=0.3, grav=(0, -4.0))
    x, y, vx, vy, age, alive = st["b"].at(t)
    cv = Canvas(c)
    for i in np.nonzero(alive)[0]:
        if y[i] < gy:
            continue
        hot = 1 - age[i]
        cv.sprite("disc", x[i], y[i], st["b"].size[i], fill="#ff8a2a" if hot > 0.4 else "#b0381a", line="#3a1208",
                  hi="#ffe07a", lw=0.18)
    img = over(img, cv.layer())
    if "s" not in st:
        st["s"] = Particles(np.random.default_rng(c.seed + 2), 30, origin=(0, gy + 0.2), speed=(0.6, 1.8),
                            angle=(0.5, math.pi - 0.5), size=(0.007, 0.014), life=(0.3, 0.6), delay=(0.18, 0.6),
                            drag=1.0, grav=(0, -1.5))
    draw_sparks(img, c, st["s"], t, "#ffb02a", core="#fff6c8", tail=0.04)
    return bloom(img, (3, 9, 20), 0.35, 0.75)


# ================================================================= tidal wave
@fx("tidal_wave", "巨浪衝擊", "water", frames=36, fps=30, w=512, h=256, seed=1305,
    tags=("水", "波浪", "直線", "範圍", "衝撞"),
    desc="一道捲著白色浪花的大浪從左邊往右推過去，浪頭有水花和泡沫，衝到最右邊時碎成一片水花。",
    anchor=(0.1, 0.86))
def tidal_wave(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    front = -0.95 + 1.95 * ease_out(np.clip(t / 0.7, 0, 1), 1.4)
    crash = smooth(0.62, 0.9, t)
    H = 0.55 * (1 - 0.6 * crash) * smooth(-1.0, -0.6, front)
    d = front - c.X  # distance behind the crest
    prof = np.where(d > 0, H * np.exp(-d * 1.6) + 0.06 * (1 - np.exp(-d * 3)), H * np.exp(d * 18))
    prof = prof * (1 - smooth(0.8, 1.0, t)) + 0.0
    hgt = c.Y - gy
    n = c.noise(1, -t * 3, 0, 5, X=c.X * 3, Y=c.Y * 3)
    v = (prof - hgt) / np.maximum(prof, 0.06) + (n - 0.5) * 0.4
    v = np.where(hgt > -0.03, v, -2) - smooth(0.75, 1.0, t) * 2
    v = np.where(c.X < front + 0.08, v, -2)
    img = over(img, toon(v, [(0.0, "#1a5fb4"), (0.25, "#2f8ae0"), (0.55, "#6cc4ff"), (0.85, "#d8f2ff")]))
    foam = smooth(0.05, 0.0, np.abs(c.Y - gy - prof)) * smooth(-0.6, 0.0, -d) * (d > -0.06)
    foam = foam * smooth(0.3, 0.7, n + 0.3) * (1 - smooth(0.75, 1.0, t)) * (hgt > -0.03)
    img = over(img, layer(hexc("#ffffff"), np.clip(foam * 1.4, 0, 1)))
    # curling lip
    cx, cy = front - 0.02, gy + prof.max() if np.ndim(prof) else gy
    cy = gy + H * 0.98
    lip = 1 - np.hypot((c.X - cx) / 0.09, (c.Y - cy) / 0.06) + (n - 0.5) * 0.5
    img = over(img, toon(lip - crash * 3, [(0.0, "#6cc4ff"), (0.4, "#ffffff")]))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 40, speed=(0.6, 1.6), angle=(0.4, 2.2),
                            size=(0.012, 0.026), life=(0.3, 0.6), delay=(0.05, 0.85), drag=1.0, grav=(0, -3.0))
    P = st["p"]
    x, y, vx, vy, age, alive = P.at(t)
    for i in np.nonzero(alive)[0]:
        born = P.delay[i]
        fx_ = -0.95 + 1.95 * ease_out(min(born / 0.7, 1), 1.4)
        Hb = 0.55 * (1 - 0.6 * smooth(0.62, 0.9, born))
        px, py = fx_ + x[i], gy + Hb + y[i]
        splat(img, c, px, py, P.size[i] * (1 - age[i] * 0.5), hexc("#bfe8ff"), 1 - age[i], soft=0.3,
              core=hexc("#ffffff"))
    return bloom(img, (3, 8, 18), 0.25, 0.85)


# ================================================================== sandstorm
@fx("sandstorm", "沙塵暴", "wind", frames=40, fps=24, loop=True, w=384, h=256, seed=1306,
    tags=("風", "沙", "土", "持續", "循環", "場景"),
    desc="黃褐色的沙塵一層層從左往右刮過去，夾著小石子和捲起的沙渦，可循環，適合沙漠場景或沙系範圍技。")
def sandstorm(c, t, st):
    img = c.blank()
    for i, (sp, a0, col) in enumerate(((1, 0.35, "#b8925a"), (2, 0.45, "#d6b27a"), (3, 0.5, "#f0d6a0"))):
        n = c.warp_noise(1.0, -t * sp, 0, 0.8, 40 + i, X=c.X * (0.8 + i * 0.3), Y=c.Y * (7 + i * 2))
        lo, hi = np.percentile(n, (78 - i * 4, 96))
        streak = smooth(lo, hi, n)
        swirl = 0.5 + 0.5 * np.sin(c.X * 5 - TAU * t * sp + c.Y * 9 + i)
        box = smooth(1.0, 0.7, np.abs(c.X)) * smooth(c.ar, c.ar * 0.55, np.abs(c.Y))
        img = over(img, layer(hexc(col), streak * (0.4 + 0.6 * swirl) * a0 * 1.3 * c.edge_fade * box))
    if "g" not in st:
        r = np.random.default_rng(c.seed)
        st["g"] = [(r.uniform(-1, 1), r.uniform(-0.45, 0.45), r.uniform(0.008, 0.02), int(r.integers(1, 4)),
                    r.random()) for _ in range(45)]
    cv = Canvas(c)
    for x0, y0, s, k, ph in st["g"]:
        x = ((x0 + 1 + t * k * 2) % 2) - 1
        y = y0 + 0.04 * math.sin(TAU * (t * k + ph))
        cv.sprite("diamond", x, y, s, ang=TAU * t * k + ph * 6, fill="#8a6a3a", line="#4a3418", alpha=0.9 * smooth(1.0, 0.75, abs(x)), lw=0.2)
    img = over(img, cv.layer())
    return img


# ================================================================== vine whip
@fx("vine_whip", "藤蔓鞭擊", "nature", frames=30, fps=30, w=448, h=256, seed=1307,
    tags=("草", "植物", "鞭擊", "近戰"),
    desc="一條帶刺的綠色藤蔓從左邊長出來，往右甩一鞭，末端打出一圈葉片和衝擊，然後縮回去，左邊對準手或地面。",
    anchor=(0.08, 0.6))
def vine_whip(c, t, st):
    img = c.blank()
    grow = ease_out(np.clip(t / 0.35, 0, 1), 2) * (1 - ease_in(np.clip((t - 0.65) / 0.3, 0, 1), 2))
    swing = math.sin(np.clip((t - 0.2) / 0.3, 0, 1) * math.pi * 0.5)
    pts = []
    N = 40
    for i in range(N + 1):
        s = i / N * grow
        ang = 1.1 - 1.6 * swing * s + 0.3 * math.sin(s * 5 - t * 8) * (1 - swing)
        if i == 0:
            x, y = -0.88, -0.12
        else:
            x += math.cos(ang) * 1.75 / N * grow
            y += math.sin(ang) * 1.75 / N * grow
        pts.append((x, y))
    if grow > 0.02:
        pts = np.array(pts)
        segs = [(pts[i:i + 2], 1.0 - 0.7 * i / N) for i in range(N)]
        m = stroke_mask(c, segs, 0.09)
        from core import blur
        img = over(img, cel_volume(c, m - 0.5, ("#2a6a2a", "#4aa84a", "#9ae07a"), depth=0.02, rim="#123a14"))
        cv = Canvas(c)
        for i in range(3, N, 4):
            p, q = pts[i], pts[i + 1]
            a = math.atan2(q[1] - p[1], q[0] - p[0])
            side = 1 if (i // 4) % 2 else -1
            w = 0.04 * (1 - i / N * 0.6)
            cv.sprite([(0, 0), (0.5, side * 1.4), (1, 0)], p[0], p[1], w, ang=a, fill="#d8e070", line="#3a4a14", lw=0.15)
            if i % 8 == 3:
                cv.sprite("leaf", p[0], p[1], 0.04, ang=a + side * 1.0, fill="#6cd05a", line="#1e5a1e", lw=0.12)
        img = over(img, cv.layer())
        st["tip"] = (float(pts[-1][0]), float(pts[-1][1]))
    hit = np.clip((t - 0.45) / 0.35, 0, 1)
    if 0 < hit < 1 and grow > 0.2:
        hx, hy = st.get("tip", (0.72, -0.12))
        img = over(img, layer(hexc("#e8ffb0"), ring(c, 0.05 + 0.3 * ease_out(hit, 2), 0.02, cx=hx, cy=hy) * (1 - hit)))
        cv = Canvas(c)
        for k in range(8):
            a = TAU * k / 8 + 0.3
            d = 0.06 + 0.3 * ease_out(hit, 2)
            cv.sprite("leaf", hx + math.cos(a) * d, hy + math.sin(a) * d * 0.8, 0.035, ang=a + hit * 4,
                      fill="#8ae06a", line="#1e5a1e", alpha=1 - hit, lw=0.12)
        img = over(img, cv.layer())
        img = over(img, flash(c, 0.1, "#ffffff", (1 - hit) ** 2, cx=hx, cy=hy))
    return img


# ================================================================= thunder orb
@fx("thunder_orb", "雷電球", "projectile", frames=24, fps=30, loop=True, w=256, h=256, seed=1308,
    tags=("雷", "飛行道具", "球", "持續", "循環"),
    desc="一顆藍白色的電光球，表面有細電弧不停竄動，周圍繞著兩圈小電環，原地循環，位置由程式移動，適合當雷系飛行道具。")
def thunder_orb(c, t, st):
    img = c.blank()
    pulse = 1 + 0.06 * math.sin(TAU * t * 2)
    img = over(img, flash(c, 0.5 * pulse, "#3a7aff", 0.35))
    core = 1 - c.R / (0.24 * pulse) + (c.noise(3, math.cos(TAU * t) * 0.5, math.sin(TAU * t) * 0.5, 2) - 0.5) * 0.4
    img = over(img, toon(core, [(0.0, "#2f6ae0"), (0.3, "#7fc8ff"), (0.65, "#e8f8ff"), (0.85, "#ffffff")]))
    for k in range(2):
        ang = TAU * t * (1 if k else -1) + k
        rx, ry = 0.38, 0.12
        X = c.X * math.cos(ang + k * 1.2) + c.Y * math.sin(ang + k * 1.2)
        Y = -c.X * math.sin(ang + k * 1.2) + c.Y * math.cos(ang + k * 1.2)
        e = np.abs(np.hypot(X / rx, Y / ry) - 1)
        img = over(img, layer(hexc("#bfe6ff"), smooth(0.08, 0.02, e) * 0.8))
    rng = np.random.default_rng(int(t * 24) * 7 + 3)
    paths = []
    for _ in range(4):
        a = rng.uniform(0, TAU)
        b = a + rng.uniform(0.8, 1.6)
        r1, r2 = rng.uniform(0.15, 0.25), rng.uniform(0.3, 0.46)
        paths.append((jagged_path(rng, (math.cos(a) * r1, math.sin(a) * r1), (math.cos(b) * r2, math.sin(b) * r2),
                                  4, 0.3), 1.0))
    img = over(img, energy(c, stroke_mask(c, paths, 0.012), "#ffffff", "#9fd8ff", "#3a7aff", glow_sigma=6, a=0.9))
    return bloom(img, (3, 8, 18), 0.4, 0.75)
