"""Batch 38 (2026-12-23): effects for "walk and fight" auras — skills that follow the character
and hit what comes near (user 12/23: cards fire once, everything auto-aims, the character keeps
moving). Most loop seamlessly so a game can keep one playing for as long as the aura lasts."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add
from fxkit import Particles, draw_sparks, stroke_mask
from shine import hot, shock, rays, glint, comet

TAU = math.tau
WINDG = ("#ffffff", "#e8fff0", "#7ae8a8", "#1a6a48")
SUN = ("#ffffff", "#fff6c8", "#ffc840", "#8a4a08")
SULF = ("#ffffff", "#fff0b0", "#ffa030", "#7a2808")
VOLT = ("#ffffff", "#ece6ff", "#9a8aff", "#30248a")
SEA = ("#ffffff", "#dcf6ff", "#4ab8ff", "#14508a")


# ===================================================================== whirlwind aura (loop)
@fx("whirl_aura", "旋風護身圈", "wind", frames=36, fps=30, loop=True, w=384, h=384, seed=3801, anchor=(0.5, 0.55),
    tags=("光環", "旋風", "環繞", "循環", "邊走邊打"),
    desc="一圈綠白色的旋風繞著角色轉,幾道風刃沿著圈不停追逐,地上有一層淡淡的風壓光。整段可以無縫循環,適合「跟著角色走、圈裡的怪自動挨打」的光環技能。")
def whirl_aura(c, t, st):
    img = c.blank()
    ph = t * TAU
    sy = 0.55
    D = np.hypot(c.X, c.Y / sy)
    A = np.arctan2(c.Y / sy, c.X)
    base = smooth(0.03, 0.0, np.abs(D - 0.7)) * 0.35 + smooth(0.75, 0.2, D) * 0.08
    img = add(img, hot(c, base, WINDG, sig=6, a=0.8), 1.0)
    paths = []
    for k in range(5):
        a0 = ph * 2 + k * TAU / 5
        pts = []
        for j in range(9):
            a = a0 - j * 0.11
            r = 0.7 + 0.04 * math.sin(a * 3 + ph)
            pts.append((math.cos(a) * r, math.sin(a) * r * sy))
        paths.append((pts, 1.0))
    m = stroke_mask(c, paths, 0.02)
    img = add(img, hot(c, m, WINDG, sig=4, a=0.95), 1.0)
    for k in range(5):
        a = ph * 2 + k * TAU / 5
        img = add(img, glint(c, math.cos(a) * 0.7, math.sin(a) * 0.7 * sy, 0.08, "#eafff2", a=0.7, rot=a), 1.0)
    swirl = (0.5 + 0.5 * np.cos(A * 4 - ph * 2 + D * 8)) ** 4 * smooth(0.72, 0.4, D) * smooth(0.15, 0.35, D)
    img = add(img, layer(hexc("#bfffd8"), swirl * 0.35), 1.0)
    return img


# ===================================================================== orbiting sun runes (loop)
@fx("sun_runes_orbit", "環繞太陽符石", "holy", frames=40, fps=30, loop=True, w=384, h=384, seed=3802, anchor=(0.5, 0.55),
    tags=("環繞", "符文", "光", "循環", "邊走邊打"),
    desc="三顆金色的太陽符石繞著角色轉,每顆拖著一小段光尾、中間刻著符號,轉到前面時比較亮。整段無縫循環,適合環繞角色、碰到就傷害的技能。")
def sun_runes_orbit(c, t, st):
    img = c.blank()
    ph = t * TAU
    sy = 0.5
    ring = smooth(0.012, 0.0, np.abs(np.hypot(c.X, c.Y / sy) - 0.62))
    img = add(img, hot(c, ring, SUN, sig=3, a=0.35), 1.0)
    for k in range(3):
        a = ph + k * TAU / 3
        x, y = math.cos(a) * 0.62, math.sin(a) * 0.62 * sy
        front = 0.65 + 0.35 * (-math.sin(a))
        tx, ty = math.cos(a - 0.5) * 0.62, math.sin(a - 0.5) * 0.62 * sy
        img = add(img, comet(c, x, y, tx, ty, 0.06, SUN, sig=5, a=0.7 * front), 1.0)
        d = np.hypot(c.X - x, c.Y - y)
        img = add(img, hot(c, smooth(0.075, 0.06, d), SUN, sig=4, a=front), 1.0)
        # rune mark: a small cross + circle carved into the stone
        mark = stroke_mask(c, [([(x - 0.03, y), (x + 0.03, y)], 1.0), ([(x, y - 0.035), (x, y + 0.035)], 1.0)], 0.008)
        img = add(img, layer(hexc("#ffffff") * 1.4, mark * front), 1.0)
        img = add(img, glint(c, x, y, 0.14, "#fff6c8", a=0.6 * front, rot=ph), 1.0)
    return img


# ===================================================================== sulfur flames patch (loop)
@fx("sulfur_flames", "硫磺火路", "fire", frames=32, fps=24, loop=True, w=256, h=256, seed=3803, anchor=(0.5, 0.75),
    tags=("火", "地面", "足跡", "持續", "循環"),
    desc="地上一小塊黃橘色的硫磺火,幾簇矮矮的火苗一直往上竄、帶著細細的火星。無縫循環,一格一格鋪在角色走過的路上就是一條火路,也可以當一般的地面燃燒。")
def sulfur_flames(c, t, st):
    img = c.blank()
    ph = t * TAU
    gy = -0.45
    D = np.hypot(c.X, (c.Y - gy) / 0.35)
    img = add(img, hot(c, smooth(0.75, 0.2, D) * 0.5, SULF, sig=6, a=0.6, hdr=1.0), 1.0)
    for k in range(5):
        x = -0.5 + k * 0.25
        hh = 0.35 + 0.18 * math.sin(ph * 2 + k * 1.7) + 0.1 * (k % 2)
        y0 = gy + 0.05 * math.sin(k * 2.1)
        X = (c.X - x - 0.04 * np.sin((c.Y - y0) * 9 - ph * 3 + k)) / 0.11
        Yn = (c.Y - y0) / hh
        m = smooth(1.0, 0.6, np.hypot(X * (0.6 + Yn), Yn - 0.35) * 1.2) * (Yn > -0.15)
        img = add(img, hot(c, np.clip(m, 0, 1), SULF, sig=4, a=0.6, hdr=1.0, core_m=smooth(0.2, 0.0, Yn)), 1.0)
    if "p" not in st:
        rng = np.random.default_rng(3803)
        st["seeds"] = [(rng.uniform(-0.55, 0.55), rng.uniform(0, 1), float(rng.choice([1, 2]))) for _ in range(14)]
    for x0, off, sp in st["seeds"]:
        u = (t * sp + off) % 1.0
        x = x0 + 0.05 * math.sin(u * 9 + x0 * 7)
        y = gy + u * 1.1
        a = math.sin(u * math.pi)
        d = np.hypot(c.X - x, c.Y - y)
        img = add(img, layer(hexc("#ffd070") * 1.5, smooth(0.018, 0.0, d) * a), 1.0)
    st["p"] = True
    return img


# ===================================================================== thunder pulse ring
@fx("thunder_pulse", "雷圈脈衝", "lightning", frames=26, fps=30, w=448, h=448, seed=3804, anchor=(0.5, 0.55),
    tags=("雷", "範圍", "脈衝", "以自己為中心", "邊走邊打"),
    desc="以角色為中心「啪」地炸出一圈紫白色的電環,環上帶著一圈短電弧,中間閃一下白光、地上留一圈電痕慢慢淡掉。很短,適合連續好幾下的「身邊自動放電」技能。")
def thunder_pulse(c, t, st):
    img = c.blank()
    sy = 0.55
    R = 0.1 + 0.72 * ease_out(min(1.0, t / 0.45), 2.5)
    fade = 1 - smooth(0.35, 1.0, t)
    D = np.hypot(c.X, c.Y / sy)
    img = add(img, hot(c, smooth(0.025, 0.0, np.abs(D - R)), VOLT, sig=6, a=fade), 1.0)
    if "arcs" not in st:
        st["rng"] = 3804
    rng = np.random.default_rng(3804 + int(t * 26))
    paths = []
    for k in range(14):
        a = k * TAU / 14 + rng.uniform(-0.1, 0.1)
        pts = []
        for j in range(4):
            r = R + rng.uniform(-0.05, 0.05)
            aa = a + j * 0.05
            pts.append((math.cos(aa) * r, math.sin(aa) * r * sy))
        paths.append((pts, 1.0))
    img = add(img, hot(c, stroke_mask(c, paths, 0.008), VOLT, sig=3, a=fade * 0.9), 1.0)
    if t < 0.3:
        q = t / 0.3
        img = add(img, hot(c, smooth(0.22 * (1 - q) + 0.02, 0.0, D), VOLT, sig=8, a=1 - q), 1.0)
        img = add(img, rays(c, 0, 0, 8, 0.04, 0.35, 10, 3804, q, "#e6deff", a=(1 - q) * 0.8), 1.0)
    img = add(img, layer(hexc("#9a8aff"), smooth(0.012, 0.0, np.abs(D - R * 0.92)) * 0.4 * (1 - smooth(0.5, 1.0, t))), 1.0)
    return img


# ===================================================================== homing water fish (loop)
@fx("water_fish_bolt", "追蹤水魚", "water", frames=24, fps=30, loop=True, w=320, h=192, seed=3805, anchor=(0.72, 0.5),
    tags=("投射", "追蹤", "水", "循環", "小型"),
    desc="一條藍白色的小水魚往右游,尾巴一擺一擺,身後拖著一串小泡泡和水光。無縫循環,當追蹤小飛彈用,轉向時把整張圖跟著旋轉就好。")
def water_fish_bolt(c, t, st):
    img = c.blank()
    ph = t * TAU
    hx, hy = 0.42, 0.0
    wag = math.sin(ph * 2) * 0.06
    # body: an ellipse leaning slightly with the wag
    X, Y = c.X - hx + 0.12, c.Y - hy - wag * 0.3
    body = smooth(1.0, 0.75, np.hypot(X / 0.2, Y / 0.085))
    tail = stroke_mask(c, [([(hx - 0.3, hy + wag * 0.6), (hx - 0.48, hy + 0.09 + wag), (hx - 0.44, hy + wag * 0.8),
                              (hx - 0.48, hy - 0.09 + wag), (hx - 0.3, hy + wag * 0.6)], 1.0)], 0.02)
    img = add(img, hot(c, np.clip(body + tail, 0, 1), SEA, sig=5, a=0.95, core_m=smooth(0.6, 0.2, np.hypot(X / 0.2, Y / 0.085))), 1.0)
    img = add(img, layer(hexc("#0a2a4a"), smooth(0.016, 0.008, np.hypot(c.X - hx - 0.02, c.Y - hy - 0.025))), 1.0)
    # trail and bubbles
    img = add(img, comet(c, hx - 0.35, hy + wag * 0.5, hx - 0.95, hy, 0.05, SEA, sig=6, a=0.5), 1.0)
    for k in range(7):
        u = (k / 7 + t) % 1.0
        x = hx - 0.4 - u * 0.55
        y = hy + 0.08 * math.sin(k * 2.3 + u * 6)
        r = 0.012 + 0.012 * (1 - u)
        d = np.hypot(c.X - x, c.Y - y)
        img = add(img, layer(hexc("#dff6ff") * 1.2, smooth(0.006, 0.0, np.abs(d - r)) * (1 - u)), 1.0)
    return img
