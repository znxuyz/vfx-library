"""Batch 27 (2026-12-23 night): more effects for the thin categories (smoke, nature, ice, lightning, holy)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, over, add, blur, splat
from fxkit import Particles, draw_sparks, cel_volume, puff_field, stroke_mask, lightning_tree
from sprites import Canvas
from shine import hot, shock, rays, glint, comet, light_dots

TAU = math.tau
HOLY = ("#ffffff", "#fff4c8", "#ffc84a", "#8a5a0a")
ICE = ("#ffffff", "#e0f8ff", "#6ad0ff", "#1a4a8a")
ELEC = ("#ffffff", "#e0f4ff", "#7ab8ff", "#2a3a9a")
LEAF = ("#f0ffd8", "#b8ff8a", "#4ac83a", "#0a4a1a")


# ===================================================================== smoke bomb
@fx("smoke_bomb", "煙霧彈", "smoke", frames=36, fps=30, w=384, h=320, seed=2701, anchor=(0.5, 0.65),
    tags=("煙", "忍者", "隱身", "逃脫"),
    desc="一顆小彈丸落地先白光一閃，接著炸出一大團翻滾的灰紫色煙霧往外鼓開、把中間整個蓋住，煙裡夾著幾顆火星，最後煙慢慢往上散開變淡，適合忍者隱身、逃脫或換位。")
def smoke_bomb(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.3
    if t < 0.12:
        k = t / 0.12
        img = add(img, hot(c, smooth(0.05 + 0.12 * k, 0.0, np.hypot(c.X, c.Y - gy)), ("#ffffff", "#fff0d8", "#ffb070", "#6a3a1a"),
                           sig=7, a=1.0), 1.0)
        img = add(img, glint(c, 0, gy, 0.35, "#fff6e8", a=1 - k * 0.5, rot=0.4), 1.0)
    q = smooth(0.04, 1.0, t)
    grow = ease_out(smooth(0.04, 0.4, t), 2.2)
    r = 0.18 + 0.42 * grow
    rise = 0.25 * ease_in(q, 1.5)
    shrink = ease_in(smooth(0.4, 1.0, t), 1.6)
    puffs = [(0.0, 0.18, 0.36), (-0.36, 0.05, 0.26), (0.38, 0.08, 0.27), (-0.18, 0.4, 0.25), (0.22, 0.42, 0.24),
             (-0.5, 0.3, 0.18), (0.52, 0.32, 0.18), (0.02, 0.6, 0.2)]
    d_all = np.zeros_like(c.X)
    for i, (px, py, pr) in sorted(enumerate(puffs), key=lambda e: -e[1][1]):
        x = px * (0.35 + 0.65 * grow)
        y = gy + py * (0.35 + 0.65 * grow) + rise
        rr = pr * (0.3 + 0.7 * grow) * (1 - 0.5 * shrink)
        d = puff_field(c, x, y, rr, t * 0.5 + i, 40 + i, 0.4, 1.6) - shrink * 0.7
        d_all = np.maximum(d_all, d)
        img = over(img, cel_volume(c, d * 0.6, ("#3a3450", "#5e5676", "#928aaa", "#dcd6ea"), depth=0.08, soft=0.03, rim="#221c30"))
    d = d_all
    img = add(img, layer(hexc("#a898d8"), np.clip(blur(np.clip(d, 0, 1), 8) * 0.8, 0, 1) * 0.25 * (1 - smooth(0.5, 1.0, t))), 1.0)
    img = add(img, shock(c, 0, gy, 0.15 + 0.8 * ease_out(smooth(0.03, 0.4, t), 2), 0.014,
                         ("#ffffff", "#e8e0ff", "#a898d8", "#3a2a5a"), sy=0.35, a=(1 - smooth(0.05, 0.45, t)) * 0.8, sig=5), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 18, origin=(0, gy + 0.1), speed=(0.6, 1.4), size=(0.005, 0.01),
                            life=(0.3, 0.6), delay=(0.04, 0.12), drag=2.0, grav=(0, -0.6))
    draw_sparks(img, c, st["p"], t, hexc("#ffa04a") * 1.3, "#fff0c0", tail=0.03)
    return img


# ===================================================================== root snare
@fx("root_snare", "樹根纏縛", "nature", frames=40, fps=30, w=320, h=352, seed=2702, anchor=(0.5, 0.8),
    tags=("草", "樹根", "定身", "纏繞"),
    desc="地面先亮起一圈綠色符紋，幾根粗樹根從地裡鑽出來，一邊往上長一邊螺旋纏住中間，纏緊的瞬間閃一下綠光，葉片和光點往上飄，最後樹根枯萎沉回地裡，適合定身或束縛。")
def root_snare(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.62
    ring_a = smooth(0.0, 0.1, t) * (1 - smooth(0.75, 1.0, t))
    img = add(img, shock(c, 0, gy, 0.42, 0.016, LEAF, sy=0.3, a=ring_a, sig=5), 1.0)
    img = add(img, layer(hexc("#5aff6a"), smooth(0.5, 0.0, np.hypot(c.X, (c.Y - gy) / 0.3)) * 0.18 * ring_a), 1.0)
    grow = ease_out(smooth(0.1, 0.45, t), 2) * (1 - ease_in(smooth(0.78, 0.98, t), 2))
    back, front = [], []
    for k in range(4):
        ph0 = k / 4 * TAU + 0.3
        pts_b, pts_f = [], []
        n = 30
        for j in range(n):
            u = j / (n - 1) * grow
            if u <= 0:
                continue
            ang = ph0 + u * 4.2
            rr = 0.46 * (1 - u * 0.6)
            x = math.cos(ang) * rr
            y = gy + u * 1.3 + math.sin(ang) * rr * 0.28
            w = 1.0 - 0.8 * u
            (pts_f if math.sin(ang) < 0 else pts_b).append(((x, y), w))
        for lst, out in ((pts_b, back), (pts_f, front)):
            run = []
            for p in lst + [None]:
                if p is not None and (not run or abs(p[0][1] - run[-1][0][1]) < 0.08):
                    run.append(p)
                    continue
                for a, b in zip(run, run[1:]):
                    out.append(([a[0], b[0]], (a[1] + b[1]) / 2))
                run = [p] if p is not None else []
    cols = ("#2a1a0e", "#5a3a20", "#8a6438", "#c89a5a")
    for segs, dim in ((back, 0.55), (front, 1.0)):
        if segs:
            m = stroke_mask(c, segs, 0.09)
            img = over(img, cel_volume(c, m - 0.5, cols, depth=0.012, rim="#140a04", alpha=dim))
            img = add(img, layer(hexc("#7aff6a"), np.clip(blur(m, 4) - m, 0, 1) * 0.35 * dim * grow), 1.0)
    q = (t - 0.42) / 0.2
    if 0 < q < 1:
        img = add(img, hot(c, smooth(0.3, 0.0, np.hypot(c.X, (c.Y - gy - 0.5) / 1.4)), LEAF, sig=8, a=0.6 * (1 - q)), 1.0)
        img = add(img, glint(c, 0, gy + 0.55, 0.35, "#f0ffd8", a=1 - q, rot=0.3), 1.0)
    cv = Canvas(c)
    for i in range(7):
        q = (t - 0.35 - i * 0.04) / 0.55
        if 0 < q < 1:
            x = math.sin(i * 2.3) * 0.3 + 0.08 * math.sin(q * 6 + i)
            cv.sprite("leaf", x, gy + 0.3 + q * 0.9, 0.05, ang=q * 8 + i, fill="#8ae070", line="#2a5a1a", lw=0.12,
                      alpha=math.sin(math.pi * q))
    img = over(img, cv.layer())
    pts = []
    for i in range(10):
        q = (t * 1.5 + i / 10) % 1
        pts.append((math.sin(i * 1.9) * 0.3, gy + 0.05 + q * 1.1, 0.006 * ring_a))
    light_dots(img, c, pts, "#9aff6a", "#f0ffd8", a=0.8 * ring_a)
    return img


# ====================================================================== ice lance
@fx("ice_lance", "冰晶長槍", "ice", frames=24, fps=30, loop=True, w=448, h=160, seed=2703, anchor=(0.5, 0.5),
    tags=("冰", "投射物", "穿透", "飛行"),
    desc="一根尖銳的冰晶長槍往右飛，槍身半透明帶稜角和高光，尖端發著冷白光，後面拖著一條冰霧尾巴和一路掉落的冰屑雪花，可循環當飛行中的投射物。")
def ice_lance(c, t, st):
    img = c.blank()
    hx = 0.55
    L = 1.05
    # frost trail
    tail = np.clip((hx - c.X) / 1.6, 0, 1)
    wob = 0.03 * np.sin(c.X * 10 + TAU * t * 2)
    trail = smooth(0.12 * (1 - tail) + 0.01, 0.0, np.abs(c.Y - wob * tail)) * (c.X < hx - 0.2) * (1 - tail) ** 1.2
    img = add(img, layer(hexc("#9adcff"), np.clip(blur(trail, 5) * 1.4, 0, 1) * 0.5), 1.0)
    # lance body: long diamond, faceted
    u = (c.X - (hx - L)) / L
    half = 0.075 * np.where(u < 0.75, u / 0.75, (1 - u) / 0.25) ** 0.9
    d = (half - np.abs(c.Y)) / 0.075
    d = np.where((u > 0) & (u < 1), d, -1)
    body = smooth(-0.02, 0.15, d)
    upper = (c.Y > 0) * body
    img = over(img, layer(hexc("#5ab0e8"), body * 0.75))
    img = over(img, layer(hexc("#c8f0ff"), upper * 0.65))
    edge = smooth(0.0, 0.08, d) * smooth(0.3, 0.1, d)
    img = add(img, hot(c, edge, ICE, sig=3, a=0.7), 1.0)
    img = add(img, hot(c, smooth(0.05, 0.0, np.hypot(c.X - hx, c.Y)), ICE, sig=6, a=1.0), 1.0)
    img = add(img, glint(c, hx, 0, 0.22, "#f0fbff", a=0.6 + 0.3 * math.sin(TAU * t * 2), rot=0.0), 1.0)
    # falling ice chips and snow behind
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(r.random(), r.uniform(-0.06, 0.06), r.uniform(0.006, 0.014)) for _ in range(16)]
    pts = []
    for ph, y0, s in st["s"]:
        q = (t * 2 + ph) % 1
        pts.append((hx - 0.4 - q * 1.2, y0 - q * q * 0.25, s * (1 - q * 0.6)))
    light_dots(img, c, pts, "#bfeaff", "#ffffff", a=0.85)
    return img


# =================================================================== static field
@fx("static_field", "靜電力場", "lightning", frames=32, fps=24, loop=True, w=320, h=320, seed=2704,
    tags=("雷", "持續", "範圍", "麻痺", "循環"),
    desc="地上一圈藍白色的電場一直劈啪作響，邊緣的電環發亮跳動，圈裡不斷冒出細小的分岔電弧在地面亂竄，偶爾閃一下，可循環當麻痺區、電網陷阱或雷系持續技。")
def static_field(c, t, st):
    img = c.blank()
    sy = 0.5
    D = np.hypot(c.X, c.Y / sy)
    R = 0.8
    pulse = 0.5 + 0.5 * math.sin(TAU * t * 4)
    img = add(img, layer(hexc("#4a8aff"), smooth(R, R * 0.2, D) * (0.14 + 0.04 * pulse)), 1.0)
    img = add(img, shock(c, 0, 0, R, 0.014, ELEC, sy=sy, a=0.75 + 0.2 * pulse, sig=5), 1.0)
    q = t * 2 % 1
    img = add(img, shock(c, 0, 0, R * (0.2 + 0.8 * q), 0.008, ELEC, sy=sy, a=0.5 * (1 - q), sig=3), 1.0)
    frame = int(round(t * 32)) % 32
    rng = np.random.default_rng(c.seed + frame)
    paths = []
    for j in range(8):
        a = rng.uniform(0, TAU)
        r0 = rng.uniform(0.05, 0.55)
        x0, y0 = math.cos(a) * r0, math.sin(a) * r0 * sy
        b = a + rng.uniform(-1.2, 1.2)
        L = rng.uniform(0.2, 0.4)
        x1, y1 = x0 + math.cos(b) * L, y0 + math.sin(b) * L * sy
        if math.hypot(x1, y1 / sy) > R * 0.95:
            continue
        paths += lightning_tree(rng, (x0, y0), (x1, y1), 4, 0.35, 1, 0.4)
    # edge arcs jumping along the ring
    for j in range(3):
        a0 = rng.uniform(0, TAU)
        a1 = a0 + rng.uniform(0.3, 0.6)
        paths += lightning_tree(rng, (math.cos(a0) * R, math.sin(a0) * R * sy), (math.cos(a1) * R, math.sin(a1) * R * sy), 4, 0.4, 0)
    if paths:
        img = add(img, hot(c, stroke_mask(c, paths, 0.01), ELEC, sig=4, a=1.0, hdr=1.3), 1.0)
    if frame % 8 == 3:
        img = add(img, hot(c, smooth(R, 0.0, D) * 0.5, ELEC, sig=8, a=0.35), 1.0)
    pts = []
    for i in range(12):
        a = TAU * (i / 12 + t)
        pts.append((math.cos(a) * R, math.sin(a) * R * sy, 0.006 + 0.004 * ((i + frame) % 3 == 0)))
    light_dots(img, c, pts, "#9ad0ff", "#ffffff", a=0.8)
    return img


# ====================================================================== holy nova
@fx("holy_nova", "聖光新星", "holy", frames=36, fps=30, w=384, seed=2705,
    tags=("聖光", "範圍", "治療", "爆發"),
    desc="角色身上先聚起一團金白光，接著往四面八方炸開成一圈聖光環，光環上帶著羽毛般的光刃往外飛，中間射出光芒，整片範圍閃一下暖光，適合範圍治療、驅散或聖光爆發。")
def holy_nova(c, t, st):
    img = c.blank()
    if t < 0.22:
        k = t / 0.22
        img = add(img, hot(c, smooth(0.04 + 0.14 * k, 0.0, c.R), HOLY, sig=7, a=0.5 + 0.5 * k), 1.0)
        pts = []
        for i in range(10):
            a = i / 10 * TAU + t * 6
            rr = 0.55 * (1 - k)
            pts.append((math.cos(a) * rr, math.sin(a) * rr, 0.008))
        light_dots(img, c, pts, "#ffe08a", "#ffffff", a=0.9)
        return img
    q = (t - 0.22) / 0.78
    e = ease_out(q, 2.4)
    img = add(img, layer(hexc("#ffe08a"), smooth(0.95 * e + 0.05, 0.0, c.R) * 0.22 * (1 - q) ** 1.5), 1.0)
    img = add(img, shock(c, 0, 0, 0.08 + 0.82 * e, 0.024 * (1 - q) + 0.006, HOLY, a=(1 - q) ** 1.1, sig=6), 1.0)
    if q > 0.08:
        img = add(img, shock(c, 0, 0, 0.05 + 0.6 * ease_out(q - 0.08, 2.4), 0.012, HOLY, a=(1 - q) ** 1.4 * 0.7, sig=4), 1.0)
    rr = 0.08 + 0.82 * e
    for i in range(12):
        a = i / 12 * TAU + 0.13
        x, y = math.cos(a) * rr, math.sin(a) * rr
        tx, ty = math.cos(a) * (rr - 0.18), math.sin(a) * (rr - 0.18)
        img = add(img, comet(c, x, y, tx, ty, 0.022, HOLY, sig=4, a=(1 - q) ** 0.9), 1.0)
    if q < 0.3:
        k = q / 0.3
        img = add(img, rays(c, 0, 0, 12, 0.05, 0.75, 12, c.seed, k, "#fff0c0", a=0.8 * (1 - k)), 1.0)
        img = add(img, glint(c, 0, 0, 0.6, "#fffbe8", a=1 - k, rot=0.2), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 30, speed=(0.5, 1.4), size=(0.005, 0.011), life=(0.4, 0.9), drag=2.0,
                            grav=(0, 0.5))
    draw_sparks(img, c, st["p"], q, hexc("#ffd870") * 1.3, "#fffbe8", tail=0.03)
    return img
