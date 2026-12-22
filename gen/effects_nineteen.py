"""Nineteenth batch: healing and support.

revive, regen, mana restore, cleanse, haste, barrier dome, stat up, stat down.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, bloom, ease_out, ease_in, splat, blur
from fxkit import flash, ring, radial_rays
from registry import fx
from sprites import Canvas
from effects_sixteen import _loop_noise


def _cyc(i, n, t, speed=1.0):
    return (t * speed + i / n) % 1.0


ARROW = [(0, 1.0), (0.6, 0.35), (0.25, 0.35), (0.25, -0.8), (-0.25, -0.8), (-0.25, 0.35), (-0.6, 0.35)]


# ================================================================ revive
@fx("revive_feathers", "復活之羽", "support", frames=48, fps=30, w=288, h=416, seed=2101,
    tags=("輔助", "復活", "神聖", "羽毛"), anchor=(0.5, 0.88),
    desc="天上灑下一道溫暖的金光，白色羽毛一片片旋轉飄落，地上展開一個光圈，接著一股光往上捲起，角色被白光包住後閃一下站起來。")
def revive_feathers(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    beam = smooth(0.0, 0.2, t) * (1 - smooth(0.75, 1.0, t))
    # soft light shaft: widest at the ground, fading out towards the top
    shaft = smooth(0.34 - 0.12 * np.clip((c.Y + c.ar) / (2 * c.ar), 0, 1), 0.02, np.abs(c.X)) * smooth(c.ar, c.ar * 0.2, c.Y)
    img = over(img, layer(hexc("#fff0b8"), shaft * beam * 0.5))
    Rr = np.hypot(c.X, (c.Y - gy) / 0.22)
    cf = smooth(0.1, 0.3, t) * (1 - smooth(0.8, 1.0, t))
    img = over(img, layer(hexc("#ffe08a"), (smooth(0.03, 0.0, np.abs(Rr - 0.55)) + smooth(0.02, 0.0, np.abs(Rr - 0.45))) * cf))
    up = smooth(0.45, 0.7, t) * (1 - smooth(0.8, 1.0, t))
    sw = 0.5 + 0.5 * np.sin(c.Y * 10 - c.X * 6 - t * 30)
    img = over(img, layer(hexc("#ffffff"), smooth(0.35, 0.1, np.abs(c.X)) * (c.Y > gy) * smooth(gy + 1.8 * up + 0.1, gy + 1.8 * up - 0.4, c.Y) * up * (0.4 + 0.4 * sw)))
    img = over(img, flash(c, 1.0 * smooth(0.62, 0.7, t) * (1 - smooth(0.7, 0.85, t)) + 0.01, "#fffbe8", 0.9, 0, gy + 0.6))
    cv = Canvas(c)
    rng = np.random.default_rng(c.seed)
    for i in range(10):
        d0 = rng.uniform(0, 0.5)
        q = (t - d0 * 0.5) / 0.6
        if 0 < q < 1:
            x = rng.uniform(-0.5, 0.5) + 0.12 * math.sin(q * TAU * 1.5 + i)
            y = c.ar * 0.95 - q * (c.ar * 0.95 - gy - 0.1)
            cv.sprite("leaf", x, y, 0.13, 0.6 * math.sin(q * TAU * 2 + i), fill="#ffffff", line="#c8b07a", hi="#fff6e0",
                      lw=0.1, alpha=smooth(0, 0.1, q) * (1 - smooth(0.85, 1.0, q)), sx=0.6)
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 16), 0.35, 0.82)


# ================================================================ regen
@fx("regen_leaves", "持續回復", "support", frames=36, fps=24, loop=True, w=256, h=320, seed=2102,
    tags=("輔助", "回復", "自然", "持續"), anchor=(0.5, 0.85),
    desc="角色腳下一圈淡綠色光暈慢慢呼吸，小綠葉和綠色十字光點一顆顆從地上冒出來往上飄，可以一直循環當作持續回血的狀態。")
def regen_leaves(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    br = 0.5 + 0.5 * math.sin(t * TAU)
    Rr = np.hypot(c.X, (c.Y - gy) / 0.22)
    img = over(img, layer(hexc("#7aef8a"), smooth(0.62, 0.2, Rr) * (0.25 + 0.15 * br)))
    img = over(img, layer(hexc("#c8ffd0"), smooth(0.025, 0.0, np.abs(Rr - 0.55 - 0.03 * br)) * 0.7))
    cv = Canvas(c)
    rng = np.random.default_rng(c.seed)
    for i in range(12):
        p = _cyc(i, 12, t)
        x = rng.uniform(-0.45, 0.45) + 0.06 * math.sin(p * TAU + i)
        y = gy + p * 1.3
        a = smooth(0, 0.15, p) * (1 - smooth(0.7, 1.0, p))
        if i % 3 == 0:
            cv.sprite("plus", x, y, 0.07, 0, fill="#c8ffd0", line="#2a9a4a", lw=0.18, alpha=a)
        else:
            cv.sprite("leaf", x, y, 0.06, p * 5 + i, fill="#7ae07a", line="#2a7a3a", hi="#c8ffb0", lw=0.12, alpha=a)
    img = over(img, cv.layer())
    return bloom(img, (2, 6), 0.25, 0.85)


# ================================================================ mana restore
@fx("mana_restore", "魔力回復", "support", frames=36, fps=30, w=256, h=352, seed=2103,
    tags=("輔助", "魔力", "MP", "回復"), anchor=(0.5, 0.85),
    desc="一圈藍色光點從四周繞著螺旋往角色身上吸進去，身體亮起一層藍光往上掃，最後頭頂冒出一顆藍色水滴閃一下，表示魔力補滿。")
def mana_restore(c, t, st):
    from shine import hot, shock, rays, glint, light_dots
    from core import add
    img = c.blank()
    gy = -c.ar * 0.75
    # cool blue haze that builds up around the body
    hz = smooth(0.0, 0.3, t) * (1 - smooth(0.85, 1.0, t))
    Rb = np.hypot(c.X / 0.45, (c.Y - gy - 0.6) / 0.85)
    img = add(img, layer(hexc("#2a7aff"), smooth(1.2, 0.1, Rb) * 0.35 * hz), 1.0)
    # ground rune ring
    rq = smooth(0.0, 0.2, t) * (1 - smooth(0.85, 1.0, t))
    img = add(img, shock(c, 0, gy, 0.42 + 0.03 * math.sin(t * TAU * 3), 0.012,
                         ("#ffffff", "#7ad8ff", "#2a6aff", "#10208a"), sy=0.28, a=rq, sig=5), 1.0)
    # spiralling motes with short trails
    rng = np.random.default_rng(c.seed)
    for i in range(34):
        a0, r0 = rng.uniform(0, TAU), rng.uniform(0.55, 0.95)
        d0 = rng.uniform(0, 0.3)
        pts = []
        for k in range(5):
            q = (t - d0 - k * 0.018) / 0.45
            if 0 < q < 1:
                rr = r0 * (1 - ease_in(q, 2))
                aa = a0 + q * 4
                cy = gy + 0.4 + 0.45 * q
                pts.append((rr * math.cos(aa), cy + rr * math.sin(aa) * 0.6, 0.016 * (1 - k * 0.17)))
        if pts:
            q = (t - d0) / 0.45
            light_dots(img, c, pts, "#5ab8ff", "#f0fbff", a=smooth(0, 0.12, q) * (1 - smooth(0.85, 1, q)))
    # bright sweep up the body
    sw = smooth(0.4, 0.75, t)
    if 0.4 < t < 0.8:
        yb = gy + sw * 1.25
        band = smooth(0.07, 0.0, np.abs(c.Y - yb)) * smooth(0.38, 0.18, np.abs(c.X))
        img = add(img, hot(c, band, ("#ffffff", "#8ae0ff", "#2a8aff", "#1030a0"), sig=8,
                           a=1 - smooth(0.7, 0.8, t)), 1.0)
    # rising sparkles after the sweep
    for i in range(16):
        ph = (t * 1.6 + i / 16) % 1.0
        if t > 0.45:
            x = 0.32 * math.sin(i * 2.3 + ph * 4)
            y = gy + 0.1 + ph * 1.4
            light_dots(img, c, [(x, y, 0.01)], "#8ad8ff", a=smooth(0.45, 0.55, t) * (1 - ph) * (1 - smooth(0.9, 1, t)))
    # mana drop pops over the head
    q = smooth(0.65, 0.8, t) * (1 - smooth(0.9, 1.0, t))
    if q > 0.01:
        hy = gy + 1.38
        cv = Canvas(c)
        drop = [(0, 1)] + [(0.6 * math.cos(a), -0.1 + 0.6 * math.sin(a)) for a in np.linspace(0.3, math.pi - 0.3 - TAU, 18)]
        s = 0.2 * (0.7 + 0.3 * ease_out(q, 3))
        img = add(img, flash(c, 0.35, "#6ac0ff", q * 0.6, 0, hy), 1.0)
        img = add(img, rays(c, 0, hy, 7, 0.08, 0.42, 6, c.seed + 3, t * 2, "#9ae0ff", a=q * 0.8), 1.0)
        cv.sprite(drop, 0, hy, s, 0, fill="#3a9aff", line="#0a3a9a", hi="#e0f6ff", lw=0.12, alpha=q, shine=-0.6 + 1.4 * smooth(0.7, 0.9, t))
        img = over(img, cv.layer())
        img = add(img, glint(c, -0.05, hy + 0.06, 0.16, "#ffffff", a=q, rot=t * 2), 1.0)
        pk = smooth(0.65, 0.72, t) * (1 - smooth(0.72, 0.85, t))
        img = add(img, shock(c, 0, hy, 0.1 + 0.45 * smooth(0.65, 0.88, t), 0.012,
                             ("#ffffff", "#8ae0ff", "#2a6aff"), a=pk * 1.5 + 0.0, sig=4), 1.0)
    return img


# ================================================================ cleanse
@fx("cleanse_wave", "淨化", "support", frames=32, fps=30, w=320, h=352, seed=2104,
    tags=("輔助", "淨化", "解除狀態", "水"), anchor=(0.5, 0.85),
    desc="角色身上黏著的紫黑色污漬被一道由下往上的清澈水光沖走，污漬碎成小點散掉，最後一圈水藍色光環往外擴散、閃出小亮星。")
def cleanse_wave(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.78
    lvl = gy + 1.5 * ease_out(smooth(0.15, 0.6, t), 2)
    rng0 = np.random.default_rng(c.seed + 9)
    gone = 1 - smooth(0.6, 0.7, t)
    for i in range(14):
        x, y = rng0.uniform(-0.3, 0.3), gy + rng0.uniform(0.25, 1.1)
        if y > lvl:
            splat(img, c, x, y, rng0.uniform(0.05, 0.09), hexc("#4a1a6a"), 0.75 * gone, soft=0.3)
    wave = smooth(0.1, 0.0, np.abs(c.Y - lvl)) * smooth(0.5, 0.3, np.abs(c.X)) * (0.15 < t < 0.65)
    img = over(img, layer(hexc("#8ae8ff"), wave))
    img = over(img, layer(hexc("#ffffff"), smooth(0.03, 0.0, np.abs(c.Y - lvl)) * smooth(0.45, 0.3, np.abs(c.X)) * (0.15 < t < 0.65)))
    rng = np.random.default_rng(c.seed)
    for i in range(16):
        x, y0 = rng.uniform(-0.35, 0.35), rng.uniform(gy + 0.2, gy + 1.4)
        q = (lvl - y0) / 0.6
        if 0 < q < 1:
            splat(img, c, x + rng.uniform(-0.3, 0.3) * q, y0 + q * 0.3, 0.02 * (1 - q), hexc("#6a2a8a"), 1 - q)
    if t > 0.6:
        q = (t - 0.6) / 0.4
        img = over(img, layer(hexc("#8ae8ff"), ring(c, 0.15 + 0.7 * ease_out(q, 2), 0.035, 0.7, 0, gy + 0.6) * (1 - q)))
        cv = Canvas(c)
        for i in range(6):
            a = i / 6 * TAU + 0.3
            d = 0.25 + 0.45 * ease_out(q, 2)
            cv.sprite("star4", d * math.cos(a), gy + 0.6 + d * math.sin(a), 0.06 * (1 - q), q * 3, fill="#ffffff",
                      line="#6ac8e8", lw=0.12)
        img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.3, 0.85)


# ================================================================ haste
@fx("haste_wind", "加速", "support", frames=24, fps=24, loop=True, w=320, h=288, seed=2105,
    tags=("輔助", "加速", "風", "速度"), anchor=(0.5, 0.85),
    desc="角色身邊一條條青綠色的速度線一直往後掠過，腳邊捲起小小的風圈，背後拖出淡淡的殘影帶，一直循環表示移動速度提升。")
def haste_wind(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    rng = np.random.default_rng(c.seed)
    for i in range(14):
        p = _cyc(i, 14, t, 2)
        y = gy + 0.1 + rng.uniform(0, 1.1)
        x = 0.8 - p * 1.9
        L = rng.uniform(0.15, 0.35)
        splat(img, c, x, y, 0.012, hexc("#9affd8"), smooth(0, 0.15, p) * (1 - smooth(0.7, 1.0, p)), tail=(x + L, y))
    X, Y = c.X, (c.Y - gy - 0.04) / 0.2
    A = np.arctan2(Y, X)
    R = np.hypot(X, Y)
    sw = 0.5 + 0.5 * np.sin(A * 2 - t * TAU * 2)
    img = over(img, layer(hexc("#6affc0"), smooth(0.04, 0.0, np.abs(R - 0.45)) * smooth(0.5, 0.9, sw) * 0.85))
    img = over(img, layer(hexc("#c8fff0"), smooth(0.03, 0.0, np.abs(R - 0.32)) * smooth(0.5, 0.9, 1 - sw) * 0.7))
    # soft afterimage glow behind the body (was a hard-edged box)
    trail = smooth(0.55, 0.0, np.hypot((c.X - 0.25) / 1.6, (c.Y - gy - 0.5) / 0.9)) * 0.14
    img = over(img, layer(hexc("#9affd8"), trail))
    return bloom(img, (2, 6), 0.25, 0.85)


# ================================================================ barrier dome
@fx("barrier_dome", "守護結界", "support", frames=40, fps=30, w=416, h=320, seed=2106,
    tags=("輔助", "結界", "防禦", "護盾", "範圍"), anchor=(0.5, 0.88),
    desc="地上先畫出一圈六角形光紋，接著一個淡金色的半球結界從地面往上長出來罩住隊伍，表面的六角格一格一格亮過，最後穩定成半透明的罩子。")
def barrier_dome(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.78
    R0 = 0.85
    grow = ease_out(smooth(0.15, 0.55, t), 3)
    X, Y = c.X, c.Y - gy
    Rr = np.hypot(X, Y / 0.2)
    base = smooth(0.0, 0.15, t)
    img = over(img, layer(hexc("#ffd86a"), smooth(0.03, 0.0, np.abs(Rr - R0)) * base))
    D = np.hypot(X, Y)
    top = gy + R0 * grow
    inside = (D < R0) & (Y > -0.02) & (c.Y < top)
    u = X * 9
    v = Y * 9 / 0.866
    hexg = np.abs(np.sin(u * math.pi / 2)) + np.abs(np.sin((u * 0.5 + v * 0.866) * math.pi / 2)) + np.abs(np.sin((u * 0.5 - v * 0.866) * math.pi / 2))
    grid = smooth(0.4, 0.15, np.abs(hexg - 1.5)) * 0
    cell = np.sin(X * 11 + Y * 7) * np.sin(X * 7 - Y * 11)
    edge = smooth(0.06, 0.0, np.abs(cell)) * 0.5
    rim = smooth(0.05, 0.0, np.abs(D - R0))
    shine = smooth(0.15, 0.0, np.abs(c.Y - (gy + (t * 2 % 1) * R0))) * (t > 0.55)
    fill = inside * (0.18 + edge + shine * 0.3)
    img = over(img, layer(hexc("#ffe8a0"), np.clip(fill, 0, 1)))
    img = over(img, layer(hexc("#fff6d0"), rim * inside.astype(np.float32) + rim * (Y > 0) * (c.Y < top)))
    img = over(img, flash(c, 0.6 * smooth(0.5, 0.55, t) * (1 - smooth(0.55, 0.7, t)) + 0.01, "#fff6d0", 0.5, 0, top))
    del grid
    return bloom(img, (2, 6, 14), 0.3, 0.85)


# ================================================================ stat up / down
def _stat_arrows(c, t, up, fill, line, glow, cols):
    """Stat up / down: glowing arrows that shoot up (or sink down) through a
    pulsing ground ring, with light columns, comet trails and sparkles."""
    from shine import hot, comet, shock, glint, light_dots
    from fxkit import stroke_mask
    from core import add
    img = c.blank()
    gy = -c.ar * 0.72
    pulse = smooth(0.0, 0.15, t) * (1 - smooth(0.8, 1.0, t))
    # ground pool and rings
    Rr = np.hypot(c.X, (c.Y - gy) / 0.26)
    img = add(img, layer(hexc(glow), smooth(0.75, 0.05, Rr) * 0.45 * pulse), 1.0)
    img = add(img, shock(c, 0, gy, 0.46 + 0.03 * math.sin(t * TAU * 4), 0.014, cols, sy=0.26, a=pulse, sig=5), 1.0)
    q0 = smooth(0.0, 0.35, t)
    if q0 < 1:
        img = add(img, shock(c, 0, gy, 0.1 + 0.75 * ease_out(q0, 2), 0.012, cols, sy=0.26, a=(1 - q0) * 1.2, sig=4), 1.0)
    # soft light columns behind the arrows
    for x in (-0.35, 0.0, 0.35):
        col = smooth(0.11, 0.0, np.abs(c.X - x)) * smooth(gy - 0.05, gy + 0.1, c.Y) * smooth(gy + 1.55, gy + 0.4, c.Y)
        img = add(img, layer(hexc(cols[2]), col * 0.28 * pulse * (0.7 + 0.3 * math.sin(t * TAU * 2 + x * 5))), 1.0)
    cv = Canvas(c)
    outline = []
    for k, (x, d) in enumerate([(-0.35, 0.0), (0.0, 0.12), (0.35, 0.24), (-0.18, 0.36), (0.2, 0.48)]):
        q = (t - d) / 0.45
        if not 0 < q < 1:
            continue
        a = smooth(0, 0.12, q) * (1 - smooth(0.75, 1.0, q))
        sz = 0.22 * (0.8 + 0.2 * ease_out(min(1, q * 3), 3))
        if up:
            y = gy + 0.2 + ease_out(q, 2) * 1.0
            ang, sg = 0, 1
        else:
            y = gy + 1.2 - ease_in(q, 2) * 1.0
            ang, sg = math.pi, -1
        # comet trail behind the arrow
        tl = 0.45 * (1 - q) + 0.1
        img = add(img, comet(c, x, y - sg * 0.15, x, y - sg * (0.15 + tl), 0.06, cols, sig=5, a=a * 0.9), 1.0)
        pts = [(x + px * sz * sg, y + py * sz * sg) for px, py in ARROW]
        outline.append((pts + [pts[0]], 1.0, a))
        cv.sprite(ARROW, x, y, sz, ang, fill=fill, line=line, hi=None, lw=0.1, alpha=a,
                  shine=-0.8 + 1.8 * ((q * 1.6) % 1.0))
        if q < 0.25:
            img = add(img, glint(c, x, y + sg * sz, 0.22, "#ffffff", a=(1 - q / 0.25), rot=0.3), 1.0)
    for pts, ws, a in outline:
        img = add(img, hot(c, stroke_mask(c, [(pts, ws)], 0.03), cols, sig=6, a=a), 1.0)
    img = over(img, cv.layer())
    # sparkles drifting the same way as the arrows
    for i in range(22):
        ph = (t * 1.3 + i / 22) % 1.0
        x = 0.55 * math.sin(i * 2.7)
        y = gy + (0.05 + ph * 1.4 if up else 1.45 - ph * 1.4)
        light_dots(img, c, [(x, y, 0.009 + 0.006 * (i % 3))], cols[1], a=pulse * math.sin(ph * math.pi))
    return img


@fx("buff_arrows", "能力提升", "support", frames=30, fps=30, w=256, h=320, seed=2107,
    tags=("輔助", "增益", "攻擊提升", "箭頭"), anchor=(0.5, 0.85),
    desc="腳下亮起紅橘光圈，五個紅橘色的粗箭頭一個接一個從地上往上衝，越衝越淡，表示攻擊力或能力值提升。")
def buff_arrows(c, t, st):
    return _stat_arrows(c, t, True, "#ff7a3a", "#8a2a0a", "#ff8a3a", ("#ffffff", "#ffc27a", "#ff5a1a", "#8a1a00"))


@fx("debuff_arrows", "能力下降", "support", frames=30, fps=30, w=256, h=320, seed=2108,
    tags=("輔助", "減益", "防禦下降", "箭頭"), anchor=(0.5, 0.85),
    desc="頭頂冒出五個藍紫色的粗箭頭一個接一個往下沉進角色身體，腳下一圈暗藍色光暈，表示防禦或能力值被削弱。")
def debuff_arrows(c, t, st):
    return _stat_arrows(c, t, False, "#6a7aff", "#1a1a6a", "#4a4ad8", ("#ffffff", "#aab4ff", "#4a5aff", "#20107a"))
