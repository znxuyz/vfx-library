"""Batch 30 (2026-12-23 night): fire ring, lightning shield, shadow step, fireworks."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, over, add, blur, splat, toon
from fxkit import Particles, draw_sparks, cel_volume, puff_field, stroke_mask, lightning_tree
from sprites import Canvas
from shine import hot, shock, rays, glint, comet, light_dots

TAU = math.tau
FIRE = ("#ffffff", "#ffe08a", "#ff7a1a", "#8a1a0a")
ELEC = ("#ffffff", "#e0f4ff", "#7ab8ff", "#2a3a9a")
VOID = ("#ffffff", "#e8c8ff", "#9a4aff", "#2a0a4a")
FLAME = [(0.0, "#c8301a"), (0.3, "#ff7a2a"), (0.6, "#ffc84a"), (0.85, "#fff4c8")]


# ======================================================================= fire ring
@fx("fire_ring", "烈焰火環", "fire", frames=40, fps=30, w=384, h=320, seed=3001, anchor=(0.5, 0.62),
    tags=("火", "範圍", "圍困", "地面"),
    desc="地上先畫出一圈橘紅色的火線，接著一圈火牆從火線上竄起來把中間圍住，火舌一高一低地跳動、火星往上飄，最後火牆往下縮成一圈焦痕，適合火系圍困或範圍持續傷害。")
def fire_ring(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.2
    sy = 0.32
    R = 0.72
    D = np.hypot(c.X, (c.Y - gy) / sy)
    line_a = smooth(0.0, 0.12, t) * (1 - smooth(0.85, 1.0, t))
    draw = smooth(0.0, 0.18, t)
    A = (np.arctan2((c.Y - gy) / sy, c.X) + math.pi) / TAU
    drawn = A < draw
    img = add(img, hot(c, smooth(0.025, 0.0, np.abs(D - R)) * drawn, FIRE, sig=5, a=line_a), 1.0)
    img = add(img, layer(hexc("#ff4a1a"), smooth(R + 0.1, R - 0.3, D) * smooth(R - 0.6, R - 0.2, D) * 0.25 * line_a), 1.0)
    h = ease_out(smooth(0.15, 0.35, t), 2) * (1 - ease_in(smooth(0.72, 0.95, t), 2))
    if h > 0.01:
        # flames standing on the ellipse: back half first, then front half over everything else
        ang = np.arctan2((c.Y - gy) / sy, c.X)
        lift = c.Y - (gy + np.sin(ang) * 0)  # placeholder to keep shapes simple
        for front in (False, True):
            img_side = c.blank()
            tongues = 0.5 + 0.5 * np.sin(c.X * 22 + TAU * t * 3) * np.sin(c.X * 9 - TAU * t * 2)
            n = c.noise(4.0, 0, -t * 3, 31, X=c.X * 3, Y=c.Y * 2)
            for k in range(1):
                # height of the ring floor under each column
                xr = np.clip(c.X / R, -1, 1)
                base = gy + (np.sqrt(1 - xr ** 2) * R * sy) * (-1 if front else 1)
                up = c.Y - base
                fh = (0.22 + 0.22 * tongues) * h * (0.8 + 0.4 * n)
                v = 1 - up / np.maximum(fh, 1e-3) - (n - 0.5) * 0.4
                v = v - smooth(R * 0.85, R, np.abs(c.X)) * 2
                v = np.where((up > -0.02) & (np.abs(c.X) < R * 0.99), v, -1)
                img_side = over(img_side, toon(v * 0.9, FLAME))
            if front:
                img = over(img, img_side)
            else:
                img = over(img, layer(hexc("#ff7a2a"), np.clip(blur(img_side[..., 3], 6) * 0.6, 0, 1) * 0.4))
                img = over(img, img_side)
        img = add(img, layer(hexc("#ff8a2a"), smooth(R + 0.25, R, D) * smooth(R - 0.35, R, D) * 0.25 * h), 1.0)
    scorch = smooth(0.7, 0.95, t) * (1 - smooth(0.95, 1.0, t))
    img = over(img, layer(hexc("#2a120a"), smooth(0.04, 0.0, np.abs(D - R)) * scorch * 0.7))
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(0, TAU), r.uniform(0, 1), r.uniform(0.006, 0.012)) for _ in range(24)]
    pts = []
    for a, ph, s in st["p"]:
        q = (t * 2 + ph) % 1
        pts.append((math.cos(a) * R, gy + math.sin(a) * R * sy + 0.1 + q * 0.6, s * (1 - q)))
    light_dots(img, c, pts, "#ffa040", "#fff0c0", a=0.85 * h)
    return img


# ================================================================= lightning shield
@fx("lightning_shield", "雷光護身", "lightning", frames=32, fps=24, loop=True, w=288, h=352, seed=3002, anchor=(0.5, 0.82),
    tags=("雷", "護盾", "持續", "反擊", "循環"),
    desc="角色身邊三顆藍白色的電球繞著身體轉圈，電球之間不停拉出劈啪作響的電弧，外面罩著一層淡淡的藍色光殼，腳下一圈電環，可循環當雷系護盾或碰到就電人的反擊狀態。")
def lightning_shield(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    cy = gy + 0.62
    D = np.hypot(c.X / 0.5, (c.Y - cy) / 0.72)
    img = add(img, layer(hexc("#4a8aff"), smooth(1.0, 0.75, D) * smooth(0.5, 0.95, D) * 0.35), 1.0)
    img = add(img, shock(c, 0, cy, 0.5, 0.01, ELEC, sy=1.44, a=0.35 + 0.15 * math.sin(TAU * t * 4), sig=4), 1.0)
    img = add(img, shock(c, 0, gy, 0.42, 0.012, ELEC, sy=0.24, a=0.7 + 0.2 * math.sin(TAU * t * 4), sig=4), 1.0)
    frame = int(round(t * 32)) % 32
    rng = np.random.default_rng(c.seed + frame)
    orbs = []
    for i in range(3):
        a = TAU * (t * 2 + i / 3)
        x = math.cos(a) * 0.46
        y = cy + math.sin(a) * 0.12 + 0.18 * math.sin(TAU * t + i * 2)
        orbs.append((x, y, math.sin(a)))
    paths = []
    for i in range(3):
        a, b = orbs[i], orbs[(i + 1) % 3]
        paths += lightning_tree(rng, (a[0], a[1]), (b[0], b[1]), 5, 0.3, 1, 0.3)
    m = stroke_mask(c, paths, 0.011)
    img = add(img, hot(c, m, ELEC, sig=5, a=1.0, hdr=1.25), 1.0)
    for x, y, depth in sorted(orbs, key=lambda o: o[2]):
        a = 0.6 if depth < 0 else 1.0
        img = add(img, hot(c, smooth(0.1, 0.0, np.hypot(c.X - x, c.Y - y)), ELEC, sig=8, a=a), 1.0)
        img = add(img, glint(c, x, y, 0.14, "#f0f8ff", a=a * (0.6 + 0.4 * ((frame + int(x * 9)) % 3 == 0)), rot=0.3), 1.0)
    return img


# ====================================================================== shadow step
@fx("shadow_step", "暗影瞬步", "dark", frames=32, fps=30, w=480, h=288, seed=3003, anchor=(0.2, 0.75),
    tags=("暗影", "位移", "瞬移", "刺客"),
    desc="左邊的角色位置炸開一團黑紫色的煙，一道暗紫色的殘影拖著尾巴瞬間閃到右邊，右邊再冒出一團煙和一圈紫光，中間留下幾片慢慢散掉的暗影碎片，適合刺客瞬移、閃現或背刺。")
def shadow_step(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.5
    x0, x1 = -0.6, 0.6

    def poof(x, q, seed):
        if not (0 < q < 1):
            return
        nonlocal img
        d = puff_field(c, x, gy + 0.25 + q * 0.12, 0.12 + 0.18 * ease_out(q, 2), q * 0.6, seed, 0.5, 1.6) - ease_in(q, 1.5) * 1.2
        img = over(img, cel_volume(c, d * 0.7, ("#1a0e2a", "#3a2258", "#6a4a98", "#a888d8"), depth=0.04, soft=0.015, rim="#0a0414"))
        img = add(img, shock(c, x, gy, 0.08 + 0.32 * ease_out(q, 2), 0.012, VOID, sy=0.3, a=(1 - q) * 0.9, sig=4), 1.0)

    poof(x0, t / 0.55, 31)
    q = (t - 0.12) / 0.14
    if 0 < q < 1.6:
        hx = x0 + (x1 - x0) * ease_out(min(q, 1), 2)
        a = 1 - smooth(1.0, 1.6, q)
        img = add(img, comet(c, hx, gy + 0.3, x0, gy + 0.3, 0.09, VOID, sig=7, a=a), 1.0)
        img = add(img, comet(c, hx, gy + 0.5, x0 + 0.2, gy + 0.5, 0.05, VOID, sig=4, a=a * 0.7), 1.0)
        img = add(img, comet(c, hx, gy + 0.12, x0 + 0.15, gy + 0.12, 0.05, VOID, sig=4, a=a * 0.7), 1.0)
    poof(x1, (t - 0.24) / 0.6, 32)
    q = (t - 0.24) / 0.2
    if 0 < q < 1:
        img = add(img, glint(c, x1, gy + 0.3, 0.4, "#f0e0ff", a=1 - q, rot=0.4), 1.0)
    if "f" not in st:
        r = np.random.default_rng(c.seed)
        st["f"] = [(r.uniform(x0 + 0.15, x1 - 0.15), r.uniform(0.05, 0.55), r.uniform(0.02, 0.035), r.uniform(-4, 4)) for _ in range(10)]
    cv = Canvas(c)
    for x, y, s, sp in st["f"]:
        q = (t - 0.2) / 0.7
        if 0 < q < 1:
            cv.sprite("diamond", x + 0.05 * q, gy + y + 0.15 * q, s * (1 - q * 0.5), ang=sp * q, fill="#6a4a98", line="#1a0e2a",
                      alpha=(1 - q) ** 1.2, lw=0.15)
    return over(img, cv.layer())


# ======================================================================== fireworks
@fx("fireworks", "煙火慶祝", "reward", frames=48, fps=30, w=384, h=448, seed=3004, anchor=(0.5, 0.95),
    tags=("慶祝", "煙火", "獎勵", "過關"),
    desc="三發煙火拖著火光從下面往上衝，到頂一顆接一顆炸開成金色、粉紅、青色的大花，花瓣光點往外散開再慢慢往下飄、閃閃熄滅，適合過關、破紀錄或節慶活動。")
def fireworks(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.92
    shells = [(-0.4, 0.55, 0.0, ("#ffffff", "#fff0b0", "#ffc040", "#6a4a0a")),
              (0.45, 0.7, 0.14, ("#ffffff", "#ffd8f0", "#ff6ac8", "#5a0a3a")),
              (0.0, 0.95, 0.28, ("#ffffff", "#d8fff8", "#4ae8d8", "#0a4a4a"))]
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [[(i / 32 * TAU + r.uniform(-0.06, 0.06), r.uniform(0.7, 1.0)) for i in range(32)] for _ in shells]
    for k, (x, top, t0, cols) in enumerate(shells):
        q = (t - t0) / 0.22
        if 0 < q < 1:
            y = gy + (top - gy) * ease_out(q, 1.8)
            img = add(img, comet(c, x, y, x, max(gy, y - 0.4), 0.026, cols, sig=5, a=1.0), 1.0)
        b = (t - t0 - 0.22) / 0.6
        if 0 < b < 1:
            e = ease_out(b, 2.6)
            if b < 0.25:
                img = add(img, glint(c, x, top, 0.45, cols[1], a=1 - b / 0.25, rot=0.3 + k), 1.0)
                img = add(img, hot(c, smooth(0.08 * (1 - b / 0.25) + 0.02, 0.0, np.hypot(c.X - x, c.Y - top)), cols, sig=8, a=1 - b / 0.25), 1.0)
            pts = []
            R = 0.55 + 0.08 * k
            img = add(img, layer(hexc(cols[2]), smooth(R * e * 1.1, 0.0, np.hypot(c.X - x, c.Y - top)) * 0.18 * (1 - b)), 1.0)
            for a, s in st["s"][k]:
                rr = R * s * e
                px = x + math.cos(a) * rr
                py = top + math.sin(a) * rr - 0.18 * b * b
                pts.append((px, py, 0.014 * (1 - b) + 0.004))
                if b < 0.7:
                    img = add(img, comet(c, px, py, x + math.cos(a) * rr * 0.6, top + math.sin(a) * rr * 0.6 - 0.12 * b * b,
                                         0.013, cols, sig=4, a=(1 - b / 0.7) * 0.9), 1.0)
            tw = 0.6 + 0.4 * math.sin(b * 30 + k)
            light_dots(img, c, pts, cols[2], cols[0], a=(1 - b) ** 0.7 * tw)
    return img
