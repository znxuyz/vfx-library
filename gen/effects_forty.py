"""Batch 40 (2026-12-24): effects drawn for specific dungeon moves, made top-down so a game can lay
them flat on the ground (no perspective squash): a gravity well (易經 艮), a ring of salt crystals
(煉金 結晶鹽) and a looping frost beam (盧恩 冰射線). All loop seamlessly."""
import math
import numpy as np
from registry import fx
from core import smooth, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot, glint

TAU = math.tau
EARTHG = ("#ffffff", "#fff0c8", "#d0a860", "#5a3a14")
SALT = ("#ffffff", "#f4faff", "#b8d8ff", "#4a6a9a")
FROST = ("#ffffff", "#e8faff", "#7ad8ff", "#1a5ab0")


# ===================================================================== gravity well (loop)
@fx("gravity_well", "重力井", "earth", frames=40, fps=30, loop=True, w=384, h=384, seed=4001, anchor=(0.5, 0.5),
    tags=("重力", "減速", "地面", "循環", "俯視"),
    desc="俯視的一圈土金色重力井:外圈是一圈慢慢轉的山形刻紋,裡面一道道塵土光痕往中心捲進去,中心一點暗暗的重心在呼吸。平貼地上循環播,適合減速、拉怪、壓制區域。")
def gravity_well(c, t, st):
    img = c.blank()
    ph = t * TAU
    R = c.R
    A = c.A
    # outer carved ring with mountain notches (☶-like steps)
    ring = smooth(0.02, 0.0, np.abs(R - 0.78)) + smooth(0.012, 0.0, np.abs(R - 0.66)) * 0.7
    notch = (0.5 + 0.5 * np.cos(A * 8 + ph)) ** 6 * smooth(0.08, 0.0, np.abs(R - 0.72))
    img = add(img, hot(c, np.clip(ring + notch, 0, 1), EARTHG, sig=4, a=0.9), 1.0)
    # inward spiral streaks
    sp = (0.5 + 0.5 * np.cos(A * 5 + np.log(R + 0.05) * 6 + ph * 2)) ** 5 * smooth(0.7, 0.2, R) * smooth(0.06, 0.18, R)
    img = add(img, layer(hexc("#e8c888") * 1.2, sp * 0.75), 1.0)
    # dark core breathing
    core = smooth(0.2 + 0.03 * math.sin(ph * 2), 0.0, R)
    img = over(img, layer(hexc("#2a1a08"), core * 0.55))
    img = add(img, hot(c, smooth(0.015, 0.0, np.abs(R - (0.16 + 0.03 * math.sin(ph * 2)))), EARTHG, sig=3, a=0.8), 1.0)
    # dust motes falling inward (periodic)
    for k in range(16):
        u = (k / 16 + t) % 1.0
        a = k * 2.399 + u * 2.2
        r = 0.75 * (1 - u) + 0.15
        x, y = math.cos(a) * r, math.sin(a) * r
        d = np.hypot(c.X - x, c.Y - y)
        img = add(img, layer(hexc("#fff0c8") * 1.3, smooth(0.016, 0.0, d) * math.sin(u * math.pi)), 1.0)
    return img


# ===================================================================== salt crystal ring (loop)
@fx("salt_crystal_ring", "結晶鹽圈", "ice", frames=40, fps=30, loop=True, w=384, h=384, seed=4002, anchor=(0.5, 0.5),
    tags=("結晶", "鹽", "護盾", "減速", "循環", "俯視"),
    desc="俯視的一圈白藍色鹽結晶:十二根尖尖的晶柱圍成一圈慢慢轉,晶面一閃一閃,地上有一層淡淡的結晶霜。平貼地上循環播,適合跟著角色的護身圈或減速區。")
def salt_crystal_ring(c, t, st):
    img = c.blank()
    ph = t * TAU
    R = c.R
    frost = smooth(0.85, 0.35, R) * smooth(0.3, 0.6, R) * (0.5 + 0.5 * c.noise(6, seed=7)) * 0.18
    img = add(img, layer(hexc("#dceeff"), frost), 1.0)
    img = add(img, hot(c, smooth(0.012, 0.0, np.abs(R - 0.7)), SALT, sig=3, a=0.5), 1.0)
    rot = ph / 12 * 2   # one twelfth per loop x2 -> seamless (12-fold symmetry)
    for k in range(12):
        a = rot + k * TAU / 12
        bx, by = math.cos(a) * 0.55, math.sin(a) * 0.55
        tx, ty = math.cos(a) * 0.92, math.sin(a) * 0.92
        nx, ny = -math.sin(a) * 0.09, math.cos(a) * 0.09
        poly = [(bx + nx, by + ny), (tx, ty), (bx - nx, by - ny)]
        m = stroke_mask(c, [(poly + [poly[0]], 1.0)], 0.012)
        # filled crystal: distance to segment base->tip, tapering
        X, Y = c.X - bx, c.Y - by
        vx, vy = tx - bx, ty - by
        L2 = vx * vx + vy * vy
        s = np.clip((X * vx + Y * vy) / L2, 0, 1)
        d = np.hypot(X - vx * s, Y - vy * s)
        fill = smooth(0.09 * (1 - s) + 0.004, 0.0, d)
        lit = 0.55 + 0.45 * math.cos(ph * 2 + k * 1.3)
        img = over(img, layer(hexc("#cfe6ff") * (0.7 + 0.5 * lit), fill * 0.85))
        img = add(img, hot(c, m, SALT, sig=2, a=0.6 * lit), 1.0)
        if lit > 0.92:
            img = add(img, glint(c, (bx + tx) / 2, (by + ty) / 2, 0.12, "#ffffff", a=(lit - 0.92) * 12, rot=a), 1.0)
    return img


# ===================================================================== frost beam (loop)
@fx("frost_beam", "寒冰射線", "ice", frames=24, fps=30, loop=True, w=640, h=160, seed=4003, anchor=(0.03, 0.5),
    tags=("光束", "冰", "持續", "循環", "穿透"),
    desc="一道從左往右射出去的寒冰光束:白色的芯、淡藍的外光,束身上冰霜一節一節往前流,周圍飄著細小的冰晶,出口有一團冷光。無縫循環,拉長、旋轉後鋪在持續光束上。")
def frost_beam(c, t, st):
    img = c.blank()
    ph = t * TAU
    x0, x1 = -0.94, 0.96
    inx = smooth(x0 - 0.02, x0 + 0.04, c.X) * smooth(x1 + 0.02, x1 - 0.06, c.X)
    wob = 0.012 * np.sin(c.X * 14 - ph * 3)
    w = 0.05 + 0.012 * np.sin(c.X * 9 - ph * 2)
    body = smooth(w, w * 0.2, np.abs(c.Y - wob)) * inx
    img = add(img, hot(c, body, FROST, sig=6, a=0.95, core_m=smooth(w * 0.6, 0.0, np.abs(c.Y - wob))), 1.0)
    # frost segments flowing forward
    seg = (0.5 + 0.5 * np.cos(c.X * 22 - ph * 4)) ** 8 * smooth(0.11, 0.03, np.abs(c.Y)) * inx
    img = add(img, layer(hexc("#e8faff") * 1.2, seg * 0.6), 1.0)
    # origin glow
    img = add(img, hot(c, smooth(0.09, 0.0, np.hypot(c.X - x0 - 0.02, c.Y)), FROST, sig=6, a=0.9), 1.0)
    # crystals drifting along (periodic)
    for k in range(12):
        u = (k / 12 + t) % 1.0
        x = x0 + u * (x1 - x0)
        y = 0.12 * math.sin(k * 2.7 + u * 6)
        d = np.hypot(c.X - x, c.Y - y)
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.012, 0.0, d) * math.sin(u * math.pi)), 1.0)
    return img
