"""Batch 34 (2026-12-23 night): shield block, arrow rain, teleport in."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, add, blur
from fxkit import Particles, draw_sparks, stroke_mask
from sprites import Canvas
from shine import hot, shock, rays, glint, comet, light_dots

TAU = math.tau
STEEL = ("#ffffff", "#e8f4ff", "#8ac8ff", "#1a3a6a")
GOLD = ("#ffffff", "#fff0b0", "#ffc040", "#6a4a0a")
ARC = ("#ffffff", "#f0d8ff", "#c070ff", "#3a1a7a")


# ===================================================================== shield block
@fx("shield_block", "盾牌格擋", "impact", frames=24, fps=30, w=320, h=320, seed=3401,
    tags=("防禦", "格擋", "命中", "盾"),
    desc="角色前面瞬間撐起一面發亮的六角形能量盾，攻擊打上來的那一點炸出白色火花和一圈波紋，盾面一格格亮起再淡掉，適合格擋成功、完美防禦或護盾吸收傷害。")
def shield_block(c, t, st):
    img = c.blank()
    up = ease_out(smooth(0.0, 0.12, t), 2) * (1 - smooth(0.6, 1.0, t))
    # a curved shield face seen from the side: a tall ellipse arc on the right
    sx, sy = 0.15, 0.0
    D = np.hypot((c.X - sx) / 0.32, (c.Y - sy) / 0.72)
    face = smooth(1.0, 0.92, D) * (c.X > sx - 0.05)
    q = c.X * 9, c.Y * 9
    hx = np.abs(((q[0] + q[1] * 0.577) % 2) - 1)
    hy = np.abs(((q[1] * 1.155) % 2) - 1)
    hz = np.abs(((q[0] - q[1] * 0.577) % 2) - 1)
    hexm = smooth(0.14, 0.0, np.minimum(np.minimum(hx, hy), hz))
    wave = (t - 0.08) / 0.5
    hitx, hity = 0.42, 0.1
    rr = np.hypot(c.X - hitx, c.Y - hity)
    lit = smooth(0.12, 0.0, np.abs(rr - wave * 0.8)) if 0 < wave < 1 else 0
    img = add(img, layer(hexc("#5aa8ff"), face * 0.22 * up), 1.0)
    img = add(img, hot(c, hexm * face * (0.35 + 1.2 * lit) * up, STEEL, sig=3, a=0.8), 1.0)
    rim = smooth(0.06, 0.0, np.abs(D - 0.96)) * (c.X > sx - 0.05)
    img = add(img, hot(c, rim * up, STEEL, sig=4, a=0.9), 1.0)
    k = (t - 0.06) / 0.22
    if 0 < k < 1:
        img = add(img, glint(c, hitx, hity, 0.45 * (1 - 0.4 * k), "#ffffff", a=1 - k, rot=0.3), 1.0)
        img = add(img, rays(c, hitx, hity, 8, 0.02, 0.35, 12, c.seed, k, "#e8f4ff", a=0.8 * (1 - k)), 1.0)
    if 0 < wave < 1:
        img = add(img, shock(c, hitx, hity, 0.05 + 0.3 * ease_out(wave, 2), 0.01, STEEL, sy=1.6, a=(1 - wave) * 0.8, sig=3), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 22, origin=(hitx, hity), speed=(1.0, 2.4), angle=(-1.2, 1.2),
                            size=(0.005, 0.01), life=(0.2, 0.5), delay=(0.06, 0.1), drag=2.5, grav=(0, -2.0))
    draw_sparks(img, c, st["p"], t, hexc("#ffe8b0") * 1.4, "#ffffff", tail=0.05)
    return img


# ======================================================================= arrow rain
@fx("arrow_rain", "箭雨", "projectile", frames=40, fps=30, w=448, h=384, seed=3402, anchor=(0.5, 0.85),
    tags=("弓箭", "範圍", "落下", "物理"),
    desc="天上一陣箭雨斜斜落下來，每支箭拖著淡淡的白色光尾，扎進地上時閃一下、濺起一點塵土，箭一支支插滿範圍，最後連同地上的瞄準圈一起淡掉，適合弓手的範圍技或箭塔。")
def arrow_rain(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.7
    area = smooth(0.0, 0.1, t) * (1 - smooth(0.82, 1.0, t))
    img = add(img, shock(c, 0, gy, 0.75, 0.012, ("#ffffff", "#ffe8c0", "#d8a060", "#4a2a10"), sy=0.25, a=0.6 * area, sig=4), 1.0)
    img = add(img, layer(hexc("#d8a060"), smooth(0.78, 0.2, np.hypot(c.X, (c.Y - gy) / 0.25)) * 0.12 * area), 1.0)
    if "a" not in st:
        r = np.random.default_rng(c.seed)
        st["a"] = sorted([(r.uniform(-0.68, 0.68), r.uniform(-0.12, 0.12), r.uniform(0.0, 0.55)) for _ in range(26)], key=lambda a: -a[1])
    dx, dy = 0.35, -1.0
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    cv = Canvas(c)
    for x, yo, t0 in st["a"]:
        ty = gy + yo * 0.25
        q = (t - t0) / 0.14
        if 0 < q < 1:
            dist = (1 - q) * 1.6
            hx, hy = x - dx * dist, ty - dy * dist
            img = add(img, comet(c, hx, hy, hx - dx * 0.4, hy - dy * 0.4, 0.008, ("#ffffff", "#f0f4ff", "#a8c0e0", "#2a3a5a"),
                                 sig=3, a=0.9), 1.0)
        if q >= 1:
            stay = 1 - smooth(0.82, 1.0, t)
            L = 0.16
            cv.line(x, ty, x - dx * L, ty - dy * L, 0.012, "#6a4a2a", alpha=stay)
            cv.line(x - dx * L * 0.85, ty - dy * L * 0.85, x - dx * L, ty - dy * L, 0.022, "#f0f0f0", alpha=stay)
            k = (q - 1) * 0.14 / 0.12
            if k < 1:
                img = add(img, glint(c, x, ty, 0.08, "#fff4e0", a=1 - k, rot=0.3), 1.0)
                img = add(img, shock(c, x, ty, 0.02 + 0.06 * k, 0.006, ("#ffffff", "#ffe8c0", "#c8a070", "#4a2a10"), sy=0.4,
                                     a=(1 - k) * 0.8, sig=2), 1.0)
    from core import over
    return over(img, cv.layer())


# ====================================================================== teleport in
@fx("teleport_in", "傳送現身", "arcane", frames=32, fps=30, w=288, h=384, seed=3403, anchor=(0.5, 0.85),
    tags=("傳送", "登場", "魔法", "位移"),
    desc="地上先亮起一個紫色的傳送圈，一道細細的光柱從天上落下、越變越粗，光點從四周往中間吸，光柱最亮時閃一下，再收細消失，留下一圈慢慢散開的光環，適合角色或怪物傳送登場。")
def teleport_in(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    ring_a = smooth(0.0, 0.1, t) * (1 - smooth(0.75, 1.0, t))
    img = add(img, shock(c, 0, gy, 0.4, 0.014, ARC, sy=0.25, a=ring_a, sig=4), 1.0)
    img = add(img, shock(c, 0, gy, 0.28, 0.008, ARC, sy=0.25, a=ring_a * 0.7, sig=3), 1.0)
    w = 0.02 + 0.16 * math.sin(math.pi * smooth(0.12, 0.7, t))
    beam = smooth(w, w * 0.2, np.abs(c.X)) * (c.Y > gy - 0.02) * smooth(gy - 0.05, gy + 0.05, c.Y)
    drop = smooth(0.08, 0.2, t)
    top = c.ar - (c.ar - gy) * (1 - drop)
    beam = beam * (c.Y < c.ar + 1) * smooth(top + 0.05, top - 0.05, -c.Y + 2 * 0) * 1.0
    beam = beam * (c.Y > c.ar - (c.ar - gy) * drop - 0.02)
    a = smooth(0.08, 0.15, t) * (1 - smooth(0.7, 0.85, t))
    img = add(img, hot(c, beam, ARC, sig=7, a=a, hdr=1.2), 1.0)
    k = (t - 0.4) / 0.2
    if 0 < k < 1:
        img = add(img, glint(c, 0, gy + 0.6, 0.6, "#f4e8ff", a=1 - k, rot=0.2), 1.0)
        img = add(img, rays(c, 0, gy + 0.5, 10, 0.05, 0.7, 12, c.seed, k, "#e8d0ff", a=0.6 * (1 - k)), 1.0)
    q = (t - 0.7) / 0.3
    if 0 < q < 1:
        img = add(img, shock(c, 0, gy, 0.3 + 0.5 * ease_out(q, 2), 0.012, ARC, sy=0.25, a=1 - q, sig=4), 1.0)
    pts = []
    for i in range(16):
        u = (t * 2.2 + i / 16) % 1
        ang = i / 16 * TAU
        rr = 0.5 * (1 - u)
        pts.append((math.cos(ang) * rr, gy + 0.3 + 0.6 * (i % 4) / 4 + math.sin(ang) * rr * 0.3, 0.008 * u * (1 - u) * 4))
    light_dots(img, c, pts, "#d0a8ff", "#ffffff", a=0.9 * a)
    return img
