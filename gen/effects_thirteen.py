"""Thirteenth batch: sci-fi.

plasma bolt (loop projectile), EMP pulse, hex shield (loop), warp in,
missile strike, holo scan, glitch burst, laser grid.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat, jagged_path, blur, add
from fxkit import flash, Particles, draw_sparks, ring, puff_field, cel_volume, stroke_mask, energy
from registry import fx
from sprites import Canvas


# ================================================================= plasma bolt
@fx("plasma_bolt", "電漿彈", "scifi", frames=16, fps=30, loop=True, w=320, h=160, seed=1501,
    tags=("科幻", "飛行道具", "能量", "循環"),
    desc="一顆青綠色電漿彈頭往右飛，後面拖著抖動的能量尾巴和細電弧，原地循環，位置由程式移動。",
    anchor=(0.75, 0.5))
def plasma_bolt(c, t, st):
    img = c.blank()
    hx = 0.5
    ph = t * TAU
    X, Y = c.X - hx, c.Y
    wob = 0.025 * np.sin(X * 14 + ph * 2)
    tail = np.clip(-X / 1.3, 0, 1)
    width = 0.13 * (1 - tail) ** 1.3 + 0.004
    n = c.noise(4, -t * 8 * 1.0, 0, 5)
    v = 1 - np.abs(Y - wob * tail) / width + (n - 0.5) * 0.7 * tail
    v = np.where(X < 0.14, v, -2)
    head = 1 - np.hypot(X / 0.17, Y / 0.13) + (c.noise(8, t * 4, 0, 6) - 0.5) * 0.3
    v = np.maximum(v - tail * 0.6, head * 1.6)
    img = over(img, layer(hexc("#3affc8"), smooth(-1.5, 0.3, v) * 0.4))
    img = over(img, toon(v, [(0.0, "#109a8a"), (0.35, "#3affc8"), (0.75, "#c8fff0"), (1.1, "#ffffff")]))
    rng = np.random.default_rng(c.seed + int(t * 16) % 16)
    paths = []
    for k in range(2):
        a = (hx + 0.05, rng.uniform(-0.05, 0.05))
        b = (hx - rng.uniform(0.4, 0.8), rng.uniform(-0.18, 0.18))
        paths.append((jagged_path(rng, a, b, 4, 0.3), 0.5))
    img = over(img, energy(c, stroke_mask(c, paths, 0.012), "#ffffff", "#7affd8", "#1ad0a8", glow_sigma=4, a=0.8))
    return bloom(img, (3, 8, 18), 0.45, 0.7)


# =================================================================== EMP pulse
@fx("emp_pulse", "電磁脈衝", "scifi", frames=32, fps=30, w=352, h=352, seed=1502,
    tags=("科幻", "範圍", "電", "爆發", "癱瘓"),
    desc="中心一閃，藍色電磁波環一圈圈往外擴，環上爬著細電弧，最後留下一圈淡淡的六角格紋後消失。")
def emp_pulse(c, t, st):
    img = c.blank()
    img = over(img, flash(c, 0.35 * smooth(0.0, 0.08, t) * (1 - smooth(0.08, 0.25, t)) + 0.01,
                          "#dff4ff", a=1 - smooth(0.1, 0.3, t)))
    fade = 1 - smooth(0.7, 1.0, t)
    # faint hex lattice where the wave has passed
    q = c.X * 9, c.Y * 9
    hx = np.abs(((q[0] + q[1] * 0.577) % 2) - 1)
    hy = np.abs(((q[1] * 1.155) % 2) - 1)
    hz = np.abs(((q[0] - q[1] * 0.577) % 2) - 1)
    hexm = smooth(0.12, 0.0, np.minimum(np.minimum(hx, hy), hz))
    for i in range(3):
        tt = np.clip((t - i * 0.12) / 0.6, 0, 1)
        if tt <= 0:
            continue
        r = 0.05 + 0.9 * ease_out(tt, 2.2)
        a = (1 - tt) ** 0.8
        R = c.R
        img = over(img, layer(hexc("#4aa8ff"), smooth(r, r - 0.25, R) * smooth(r - 0.5, r - 0.2, R) * 0.25 * a))
        img = over(img, layer(hexc("#9fdcff"), hexm * smooth(r + 0.02, r - 0.05, R) * smooth(r - 0.4, r - 0.15, R) * 0.5 * a))
        m = ring(c, r, 0.03 * (1 - tt * 0.5), soft=0.6)
        img = over(img, layer(hexc("#6ac0ff"), m * a))
        img = over(img, layer(hexc("#ffffff"), ring(c, r, 0.01, soft=0.5) * a))
        if i == 0 and 0.05 < tt < 0.9:
            rng = np.random.default_rng(c.seed + int(t * 32))
            paths = []
            for k in range(7):
                a0 = rng.uniform(0, TAU)
                a1 = a0 + rng.uniform(0.25, 0.5)
                pa = (math.cos(a0) * r, math.sin(a0) * r)
                pb = (math.cos(a1) * r, math.sin(a1) * r)
                paths.append((jagged_path(rng, pa, pb, 4, 0.35), 0.6))
            img = over(img, energy(c, stroke_mask(c, paths, 0.012), "#ffffff", "#9fdcff", "#3a8aff",
                                   glow_sigma=4, a=a * fade))
    return bloom(img, (3, 9, 22), 0.4, 0.7)


# ================================================================== hex shield
@fx("hex_shield", "六角能量盾", "scifi", frames=32, fps=24, loop=True, w=320, h=320, seed=1503,
    tags=("科幻", "護盾", "防禦", "持續", "循環"),
    desc="一顆由六角格子組成的淡藍色能量護罩，邊緣發亮，一條掃描光帶由下往上掃過，格子會隨機閃一下，原地循環。")
def hex_shield(c, t, st):
    img = c.blank()
    R = c.R / 0.86
    inside = R < 1
    z = np.sqrt(np.clip(1 - R ** 2, 0, 1))
    # sphere-ish projected hex lattice
    sx, sy = c.X / (0.86 * (0.4 + 0.6 * z)), c.Y / (0.86 * (0.4 + 0.6 * z))
    q0, q1 = sx * 5.5, sy * 5.5
    f = q1 * 1.155
    row = np.floor(f)
    off = np.where(row % 2 == 0, 0.0, 0.5)
    col = np.floor(q0 + off)
    cx = q0 + off - col - 0.5
    cy = f - row - 0.5
    d = np.maximum(np.abs(cx) * 1.0, np.abs(cx) * 0.5 + np.abs(cy) * 0.866)
    edge = smooth(0.38, 0.47, d)
    cell_id = (col * 13.7 + row * 7.3) % 1
    blink = np.clip(1 - np.abs(((t + cell_id * 3.1) % 1) - 0.5) * 12, 0, 1)
    scan = np.exp(-((c.Y - (-0.9 + 1.8 * ((t * 1.0) % 1))) / 0.08) ** 2)
    fres = smooth(0.55, 1.0, R)
    a_fill = (0.08 + 0.25 * fres + 0.3 * blink + 0.3 * scan) * inside
    a_line = (0.25 + 0.55 * fres + 0.6 * scan) * edge * inside
    img = over(img, layer(hexc("#2a7aff"), a_fill * 0.6))
    img = over(img, layer(hexc("#7ac8ff"), np.clip(a_line, 0, 1)))
    img = over(img, layer(hexc("#ffffff"), blink * 0.5 * inside * (1 - edge) * smooth(0.3, 0.9, fres + 0.4)))
    img = over(img, layer(hexc("#bfe6ff"), ring(c, 0.86, 0.025, soft=0.6)))
    img = over(img, layer(hexc("#ffffff"), ring(c, 0.86, 0.008, soft=0.5)))
    return bloom(img, (3, 8, 18), 0.35, 0.7)


# ===================================================================== warp in
@fx("warp_in", "傳送降落", "scifi", frames=36, fps=30, w=256, h=384, seed=1504,
    tags=("科幻", "傳送", "出場", "光柱"),
    desc="一道細光柱從天上打下來，地上展開圓形傳送環，光柱變寬時有橫向掃描線，最後收成一點光，碎光往上飄。",
    anchor=(0.5, 0.92))
def warp_in(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.84
    drop = ease_in(np.clip(t / 0.15, 0, 1), 2)
    top = c.ar * 1.05
    bot = top - (top - gy) * drop
    wide = smooth(0.12, 0.3, t) * (1 - smooth(0.55, 0.75, t))
    w = 0.03 + 0.22 * wide
    v = 1 - np.abs(c.X) / w
    v = np.where((c.Y > bot) & (c.Y < top), v, -2) - smooth(0.6, 0.78, t) * 2
    lines = 0.5 + 0.5 * np.sin(c.Y * 60 - t * 80)
    img = over(img, layer(hexc("#5ad8ff"), smooth(-1.5, 0.3, v) * 0.35))
    img = over(img, toon(v + lines * 0.25 * wide, [(0.0, "#2a9ae0"), (0.35, "#8fe8ff"), (0.75, "#ffffff")]))
    # ground ring
    rt = np.clip((t - 0.12) / 0.3, 0, 1)
    if rt > 0:
        rr = 0.55 * ease_out(rt, 2)
        rf = 1 - smooth(0.6, 0.85, t)
        X, Y = c.X, (c.Y - gy) / 0.25
        m = smooth(0.03, 0.01, np.abs(np.hypot(X, Y) - rr))
        m2 = smooth(0.02, 0.005, np.abs(np.hypot(X, Y) - rr * 0.7))
        dash = (np.sin(np.arctan2(Y, X) * 12 - t * 20) > 0) * 1.0
        img = over(img, layer(hexc("#5ad8ff"), (m + m2 * dash) * rf))
        img = over(img, layer(hexc("#5ad8ff"), smooth(rr, 0, np.hypot(X, Y)) * 0.25 * rf))
    # collapse point
    img = over(img, flash(c, 0.25 * smooth(0.55, 0.65, t) * (1 - smooth(0.65, 0.8, t)) + 0.01, "#ffffff",
                          cy=gy + 0.5))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 36, origin=(0, gy + 0.3), speed=(0.1, 0.4),
                            angle=(math.pi * 0.35, math.pi * 0.65), size=(0.008, 0.016), life=(0.35, 0.6),
                            delay=(0.55, 0.75), drag=0.5, grav=(0, 0.6), spread_r=0.25)
    draw_sparks(img, c, st["p"], t, "#8fe8ff", core="#ffffff", tail=0.04)
    return bloom(img, (3, 9, 22), 0.4, 0.7)


# =============================================================== missile strike
@fx("missile_strike", "飛彈攻擊", "scifi", frames=40, fps=30, w=512, h=288, seed=1505,
    tags=("科幻", "飛彈", "爆炸", "拋物線"),
    desc="一枚小飛彈從左邊發射，畫出弧線飛到右邊，後面留下一串白煙，落地時爆出橘紅色火球和衝擊環。",
    anchor=(0.08, 0.6))
def missile_strike(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.7
    T = 0.55

    def path(u):
        x = -0.85 + 1.4 * u
        y = -0.1 + 0.55 * math.sin(u * math.pi) * (1 - u * 0.3) + (gy + 0.1) * u * u
        return x, y
    # smoke trail
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(i / 90, r.uniform(-0.015, 0.015), r.uniform(0.8, 1.2)) for i in range(90)]
    u_now = min(t / T, 1.0)
    for u, j, k in st["s"]:
        if u > u_now:
            break
        x, y = path(u)
        age = (t - u * T) / 0.6
        if age > 1:
            continue
        rr = (0.03 + 0.06 * age) * k
        a = (1 - age) ** 1.5 * 0.45
        splat(img, c, x + j, y + j + age * 0.05, rr, hexc("#d8dde6"), a, soft=0.9)
    cv = Canvas(c)
    if t < T:
        x, y = path(u_now)
        x2, y2 = path(min(u_now + 0.01, 1))
        ang = math.atan2(y2 - y, x2 - x)
        img = over(img, flash(c, 0.07, "#ffb040", cx=x - math.cos(ang) * 0.07, cy=y - math.sin(ang) * 0.07))
        cv.sprite([(-1, -0.25), (0.6, -0.25), (1, 0), (0.6, 0.25), (-1, 0.25), (-1.25, 0.5), (-1.25, -0.5)],
                  x, y, 0.06, ang=ang, fill="#e6ebf2", line="#3a4a5e", hi="#ffffff", lw=0.12)
        cv.sprite([(0.55, -0.25), (0.85, -0.13), (0.85, 0.13), (0.55, 0.25)], x, y, 0.06, ang=ang,
                  fill="#ff5a3a", line="#3a4a5e", lw=0.12)
        img = over(img, cv.layer())
    # explosion
    et = (t - T) / (1 - T)
    if et > 0:
        ex, ey = path(1.0)
        ey += 0.12
        rb = 0.32 * ease_out(min(et / 0.3, 1), 2)
        d = puff_field(c, ex, ey + et * 0.12, rb, t * 2, seed=c.seed, lumps=0.5) - smooth(0.4, 1.0, et) * 1.3
        img = over(img, flash(c, 0.28 * (1 - et), "#ffd08a", a=(1 - et) * 0.7, cx=ex, cy=ey))
        img = over(img, toon(d, [(0.0, "#b02a1a"), (0.2, "#ff6a2a"), (0.45, "#ffb43a"), (0.75, "#fff2c0")]))
        from shine import shock
        img = add(img, shock(c, ex, ey - 0.05, 0.08 + 0.3 * ease_out(et, 2), 0.012, ("#ffffff", "#ffe0b0", "#ff8a3a", "#5a1a0a"),
                             sy=0.4, a=(1 - et), sig=4), 1.0)
    return bloom(img, (3, 9, 22), 0.4, 0.75)


# ================================================================== holo scan
@fx("holo_scan", "全息掃描", "scifi", frames=40, fps=30, w=256, h=352, seed=1506,
    tags=("科幻", "掃描", "介面", "鎖定"),
    desc="目標四周出現綠色的鎖定框角，一片半透明掃描光幕由上往下再往上掃過，帶著網格線和小數字條，最後框角收合閃一下。",
    anchor=(0.5, 0.9))
def holo_scan(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    top = c.ar * 0.7
    on = smooth(0.0, 0.12, t)
    off = 1 - smooth(0.85, 1.0, t)
    u = np.clip((t - 0.1) / 0.7, 0, 1)
    sy = top - (top - gy) * (0.5 - 0.5 * math.cos(u * TAU))
    band = np.exp(-((c.Y - sy) / 0.03) ** 2)
    behind = smooth(0.0, 0.25, np.abs(c.Y - sy)) * 0
    inbox = (np.abs(c.X) < 0.7) & (c.Y > gy) & (c.Y < top)
    grid = (smooth(0.012, 0.0, np.abs((c.X * 6) % 1 - 0.5) / 6 - 0.075)
            + smooth(0.012, 0.0, np.abs((c.Y * 6) % 1 - 0.5) / 6 - 0.075))
    near = np.exp(-((c.Y - sy) / 0.25) ** 2)
    img = over(img, layer(hexc("#3aff9a"), np.clip(grid, 0, 1) * near * 0.35 * inbox * off * (u > 0)))
    img = over(img, layer(hexc("#3aff9a"), near * 0.12 * inbox * off * (u > 0)))
    img = over(img, layer(hexc("#c8ffe0"), band * inbox * off * (u > 0)))
    del behind
    cv = Canvas(c)
    k = 0.7 + 0.3 * (1 - on) - 0.08 * smooth(0.8, 0.9, t)
    L = 0.18
    for sxn in (-1, 1):
        for syn, yy in ((1, top), (-1, gy)):
            x0 = sxn * 0.72 * k
            y0 = (yy - (top + gy) / 2) * k + (top + gy) / 2
            cv.polyline([(x0, y0 - syn * L), (x0, y0), (x0 - sxn * L, y0)], 0.025, "#3aff9a", alpha=on * off)
    if u > 0:
        for i in range(4):
            yy = top - 0.1 - i * 0.07
            ln = 0.1 + 0.25 * ((math.sin(t * 25 + i * 2.1) + 1) / 2)
            cv.line(0.78, yy, 0.78 + ln * 0.25, yy, 0.02, "#3aff9a", alpha=0.8 * off)
    img = over(img, cv.layer())
    img = over(img, flash(c, 0.6 * smooth(0.8, 0.86, t) * (1 - smooth(0.86, 0.95, t)) + 0.01, "#c8ffe0",
                          a=0.5, cy=(top + gy) / 2))
    return bloom(img, (2, 6, 14), 0.35, 0.7)


# =============================================================== glitch burst
@fx("glitch_burst", "故障干擾", "scifi", frames=24, fps=24, w=288, h=288, seed=1507,
    tags=("科幻", "故障", "數位", "干擾", "命中"),
    desc="一團洋紅和青色的數位方塊突然炸開，色版錯位、橫向雜訊條亂跳，最後碎成像素點消失，適合駭客或數位系命中。")
def glitch_burst(c, t, st):
    img = c.blank()
    rng = np.random.default_rng(c.seed + int(t * 24))
    grow = ease_out(min(t / 0.2, 1), 2)
    die = smooth(0.55, 1.0, t)
    cv_m, cv_c, cv_w = Canvas(c), Canvas(c), Canvas(c)
    n = 18
    for i in range(n):
        r0 = np.random.default_rng(c.seed * 7 + i)
        ang = r0.uniform(0, TAU)
        dist = r0.uniform(0, 0.55) * grow * (1 + die * 0.6)
        x, y = math.cos(ang) * dist, math.sin(ang) * dist
        w = r0.uniform(0.06, 0.22) * (1 - die * 0.8)
        h = r0.uniform(0.02, 0.08) * (1 - die * 0.8)
        jx = rng.uniform(-0.06, 0.06)
        if rng.random() < die * 0.7:
            continue
        rect = [(-w, -h), (w, -h), (w, h), (-w, h)]
        cv_m.sprite(rect, x + jx - 0.025, y, 1, fill="#ff2ad8", line="#ff2ad8", lw=0.001, alpha=0.85)
        cv_c.sprite(rect, x + jx + 0.025, y, 1, fill="#2affff", line="#2affff", lw=0.001, alpha=0.85)
        cv_w.sprite(rect, x + jx, y, 1, fill="#ffffff", line="#ffffff", lw=0.001, alpha=0.9)
    img = over(img, cv_m.layer())
    img = over(img, cv_c.layer())
    img = over(img, cv_w.layer())
    # scan bars
    for k in range(4):
        yy = rng.uniform(-0.6, 0.6)
        m = smooth(0.012, 0.004, np.abs(c.Y - yy)) * smooth(0.7 * grow, 0.6 * grow, np.abs(c.X - rng.uniform(-0.2, 0.2)))
        img = over(img, layer(hexc("#2affff" if k % 2 else "#ff2ad8"), m * (1 - die)))
    # pixels flying out
    if die > 0:
        for i in range(30):
            r0 = np.random.default_rng(c.seed * 3 + i)
            ang = r0.uniform(0, TAU)
            dist = (0.3 + r0.uniform(0, 0.5)) * (0.6 + die)
            s = 0.018
            x, y = math.cos(ang) * dist, math.sin(ang) * dist
            img = over(img, layer(hexc("#ffffff" if i % 3 else "#2affff"),
                                  ((np.abs(c.X - x) < s) & (np.abs(c.Y - y) < s)) * (1 - die)))
    img = over(img, flash(c, 0.4 * (1 - smooth(0, 0.15, t)) + 0.01, "#ffffff", a=0.8))
    return bloom(img, (2, 6, 14), 0.35, 0.75)


# ================================================================= laser grid
@fx("laser_grid", "雷射網陣", "scifi", frames=40, fps=30, w=416, h=256, seed=1508,
    tags=("科幻", "雷射", "陷阱", "地面", "範圍"),
    desc="地面上紅色雷射線從兩側掃進來交叉成一張網，網格閃爍充能，最後整片一亮炸開，適合陷阱或科技範圍攻擊。",
    anchor=(0.5, 0.75))
def laser_grid(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.45
    Yp = (c.Y - gy) / 0.32       # flatten to a ground plane
    X = c.X
    paths = []
    sweep = ease_out(np.clip(t / 0.35, 0, 1), 2)
    fire = smooth(0.7, 0.78, t)
    die = smooth(0.78, 1.0, t)
    n = 5
    for i in range(n):
        k = -1 + 2 * (i + 0.5) / n
        # lines from left going diagonal "/" and from right going "\"
        x0 = -1.0 + 2.0 * sweep
        a_ = (-1.0, gy + (k - 1) * 0.32 * 0.5)
        paths.append(([(-1.0, gy + k * 0.3 - 0.35), (x0, gy + k * 0.3 - 0.35 + (x0 + 1) * 0.35)], 1))
        paths.append(([(1.0, gy + k * 0.3 - 0.35), (-x0, gy + k * 0.3 - 0.35 + (x0 + 1) * 0.35)], 1))
        del a_
    m = stroke_mask(c, paths, 0.012)
    plane = (np.abs(Yp) < 1) & (np.abs(X) < 0.95)
    m = m * plane
    pulse = 0.7 + 0.3 * math.sin(t * 60)
    img = over(img, layer(hexc("#ff2a4a"), smooth(1, 0.0, np.hypot(X / 0.95, Yp)) * 0.18 * sweep * (1 - die)))
    img = over(img, energy(c, m, "#ffffff", "#ff5a6a", "#ff1a3a", glow_sigma=5, a=pulse * (1 - die)))
    if fire > 0:
        d = (1 - np.hypot(X / (0.95 * (0.6 + 0.4 * fire)), Yp)) + (c.noise(5, t, 0, 3) - 0.5) * 0.6
        d = d - die * 1.6
        img = over(img, toon(d, [(0.0, "#c0102a"), (0.3, "#ff4a5a"), (0.6, "#ffc0c8"), (0.85, "#ffffff")]))
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 40, origin=(0, gy), speed=(0.5, 1.3),
                                angle=(math.pi * 0.2, math.pi * 0.8), size=(0.008, 0.016), life=(0.2, 0.4),
                                delay=(0.72, 0.8), drag=1.2, grav=(0, -1.5), spread_r=0.6)
        draw_sparks(img, c, st["p"], t, "#ff6a7a", core="#ffffff", tail=0.04)
    return bloom(img, (3, 9, 22), 0.45, 0.75)
