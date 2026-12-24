"""Batch 49 (2026-12-24): top-down effects drawn for two 干支 metal moves in the dungeon:
a sweeping sword-arc slash and a forward sword thrust (庚金 干將三段劍), and a spinning flying
sword (辛金 莫邪). Lay them flat on the ground; the slash and thrust point along +x."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
STEEL = ("#ffffff", "#f0f6ff", "#b8c8e0", "#3a4a6a")


# ===================================================================== sword arc slash (one-shot, fan toward +x)
@fx("sword_arc_slash", "干將劍弧", "metal", frames=14, fps=30, loop=False, w=384, h=384, seed=4901, anchor=(0.5, 0.5),
    tags=("劍", "斬擊", "扇形", "金屬", "俯視"),
    desc="俯視的一記橫斬:以中心為圓心,一道銀白色的劍弧從一側往另一側掃過前方約 130 度,刀鋒最亮、後面拖著漸淡的劍光,掃完留下幾點火花。平貼地上、刀弧朝 +x 方向播一次,適合近身扇形斬擊。")
def sword_arc_slash(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    half = math.radians(65)
    sweep = -half + 2 * half * ease_out(min(1.0, t / 0.55))
    rel = np.angle(np.exp(1j * A))           # -pi..pi, 0 toward +x
    behind = sweep - rel                      # >0 where the blade has passed
    trail = smooth(1.2, 0.0, behind) * (behind > 0) * smooth(-half - 0.05, -half + 0.1, rel)
    band = smooth(0.95, 0.85, R) * smooth(0.35, 0.55, R)
    fade = 1 - smooth(0.6, 1.0, t)
    img = add(img, layer(hexc("#c8d8f0"), trail * band * 0.55 * fade), 1.0)
    edge = smooth(0.06, 0.0, np.abs(behind)) * band
    img = add(img, hot(c, edge, STEEL, sig=4, a=1.0 * (1 - smooth(0.55, 0.8, t))), 1.0)
    rim = smooth(0.02, 0.0, np.abs(R - 0.9)) * trail
    img = add(img, layer(hexc("#ffffff"), rim * 0.8 * fade), 1.0)
    rng = np.random.default_rng(4901)
    for _ in range(8):
        a = rng.uniform(-half, half); s = rng.uniform(0.6, 0.95)
        if a > sweep:
            continue
        px, py = math.cos(a) * s, math.sin(a) * s
        img = add(img, layer(hexc("#fff4d0") * 1.2, smooth(0.02, 0.0, np.hypot(c.X - px, c.Y - py)) * fade), 1.0)
    return img


# ===================================================================== sword thrust (one-shot strip, along +x)
@fx("sword_thrust", "干將突刺", "metal", frames=16, fps=30, loop=False, w=512, h=128, seed=4902, anchor=(0.03, 0.5),
    tags=("劍", "突刺", "直線", "擊退", "金屬", "俯視"),
    desc="俯視的一記往前突刺:一道細長的銀白劍氣從起點一瞬間刺到最前端,尖端一點強光,劍氣兩側拉出細細的風痕,刺完收成一條亮線淡掉。平貼地上沿著直線播一次,適合最後一段往前突刺。")
def sword_thrust(c, t, st):
    img = c.blank()
    X, Y = c.X, c.Y / c.ar
    reach = -0.94 + 1.88 * ease_out(min(1.0, t / 0.3))
    along = smooth(reach + 0.01, reach - 0.05, X) * smooth(-0.98, -0.9, X)
    taper = np.clip((X + 0.94) / 1.9, 0, 1)
    width = (0.32 - 0.22 * taper) * (1 - smooth(0.3, 0.8, t)) + 0.04
    blade = smooth(width, 0.0, np.abs(Y)) * along
    img = add(img, hot(c, blade, STEEL, sig=4, a=1.0 * (1 - smooth(0.6, 1.0, t))), 1.0)
    tip = smooth(0.3, 0.0, np.hypot((X - reach) * 3, Y)) * (1 - smooth(0.25, 0.5, t))
    img = add(img, layer(hexc("#ffffff") * 1.4, tip), 1.0)
    for s in (-1, 1):
        wind = smooth(0.03, 0.0, np.abs(Y - s * (0.5 - 0.25 * taper))) * along * (0.5 + 0.5 * np.cos(X * 20 - t * 30)) ** 2
        img = add(img, layer(hexc("#dde8f8"), wind * 0.5 * (1 - smooth(0.2, 0.7, t))), 1.0)
    return img


# ===================================================================== spinning flying sword (loop)
@fx("spinning_sword", "莫邪飛劍", "metal", frames=16, fps=30, loop=True, w=256, h=256, seed=4903, anchor=(0.5, 0.5),
    tags=("劍", "飛劍", "迴旋", "投射物", "循環", "俯視"),
    desc="俯視的一把飛速旋轉的銀劍:劍身繞著中心一直轉,轉過的地方拖出一圈半透明的銀白光輪,劍鍔和劍尖各有一點亮光。平貼跟著投射物飛、循環播,適合迴旋飛劍、飛出去再飛回來的招。")
def spinning_sword(c, t, st):
    img = c.blank()
    ang = t * TAU * 2
    R, A = c.R, c.A
    rel = np.mod(ang - A, TAU)
    for base in (0.0, math.pi):
        r2 = np.mod(rel - base, TAU)
        wheel = smooth(1.6, 0.0, r2) * smooth(0.82, 0.7, R) * smooth(0.1, 0.3, R)
        img = add(img, layer(hexc("#c8d8f0"), wheel * 0.35), 1.0)
    ca, sa = math.cos(ang), math.sin(ang)
    blade = [([(-0.75 * ca, -0.75 * sa), (0.78 * ca, 0.78 * sa)], 1.0)]
    guard = [([(-0.2 * ca - 0.14 * sa, -0.2 * sa + 0.14 * ca), (-0.2 * ca + 0.14 * sa, -0.2 * sa - 0.14 * ca)], 1.0)]
    img = over(img, layer(hexc("#e8eef8"), stroke_mask(c, blade, 0.05)))
    img = add(img, hot(c, stroke_mask(c, blade, 0.018), STEEL, sig=3, a=0.9), 1.0)
    img = over(img, layer(hexc("#c8a050"), stroke_mask(c, guard, 0.035)))
    for px, py in ((0.78 * ca, 0.78 * sa), (-0.2 * ca, -0.2 * sa)):
        img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.07, 0.0, np.hypot(c.X - px, c.Y - py))), 1.0)
    return img
