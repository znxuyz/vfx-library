"""Batch 31 (2026-12-23 night): one big crescent slash in four elements, all sharing a shape so a game can swap
element without changing timing. Each is a single swing drawn left-to-right over the target."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, blur
from fxkit import Particles, draw_sparks, lightning_tree, stroke_mask
from shine import hot, shock, glint, light_dots

TAU = math.tau


def _crescent(c, t, ang=0.6, span=2.7, r=0.62, th=0.16):
    """Mask of a crescent blade sweeping across `span` radians; returns (blade, trail, head xy, q)."""
    q = float(np.clip(t / 0.32, 0, 1))
    head = ease_out(q, 2.2)
    life = float(np.clip(t / 0.75, 0, 1))
    fade = 1 - smooth(0.45, 1.0, life)
    R = c.R
    rel = ((np.arctan2(c.Y, c.X) - ang + math.pi) % TAU) - math.pi
    s_ = (rel + span / 2) / span
    on = (s_ >= 0) & (s_ <= head)
    along = np.clip(s_ / (head + 1e-4), 0, 1)
    prof = np.sin(along ** 1.5 * math.pi) ** 0.6
    thk = th * prof * (0.5 + 0.5 * fade)
    off = R - r + 0.35 * thk
    blade = np.where(on, smooth(1.0, 0.0, np.abs(off) / (thk + 1e-4)), 0) ** 1.3 * fade
    trail = np.where(on, smooth(1.0, 0.0, np.abs(R - r - 0.05) / (th * 2.2 * prof + 1e-4)), 0) * (along ** 0.8) * fade
    ha = ang - span / 2 + span * head
    return blade, trail, (math.cos(ha) * r, math.sin(ha) * r), q, fade


def _slash(eid, name, tags, desc, cols, glow, seed, extra):
    @fx(eid, name, "impact", frames=24, fps=30, w=384, h=352, seed=seed, tags=tags, desc=desc, glam=0.5)
    def f(c, t, st):
        img = c.blank()
        blade, trail, (hx, hy), q, fade = _crescent(c, t)
        img = add(img, layer(hexc(glow), np.clip(blur(trail, 5) * 1.2, 0, 1) * 0.5), 1.0)
        img = add(img, layer(hexc(cols[2]), np.clip(blade * 2.0, 0, 1) * 0.85), 1.0)
        img = add(img, hot(c, blade, cols, sig=6, a=0.9, hdr=1.1), 1.0)
        # 12/25 細緻化:刀刃內緣一條很細的白熱線、外側一道淡淡的殘影弧、刀路上的速度細線、命中瞬間的閃光與小衝擊環
        edge, _, _, _, _ = _crescent(c, t, r=0.585, th=0.035)
        img = add(img, layer(hexc("#ffffff"), np.clip(edge * 1.2, 0, 1) * 0.4), 1.0)
        echo, _, _, _, _ = _crescent(c, max(0.0, t - 0.06), ang=0.66, span=2.5, r=0.7, th=0.06)
        img = add(img, layer(hexc(cols[2]), np.clip(echo, 0, 1) * 0.35), 1.0)
        rel = ((np.arctan2(c.Y, c.X) - 0.6 + math.pi) % TAU) - math.pi
        for k, (dr, ph) in enumerate(((0.47, 0.0), (0.74, 0.7), (0.54, 1.9), (0.8, 2.6))):
            streak = smooth(0.006, 0.0, np.abs(c.R - dr)) * (np.abs(rel) < 1.2) * smooth(0.0, 0.25, (rel + 1.2) / 2.4)
            img = add(img, layer(hexc(cols[1]), streak * 0.7 * fade * (0.6 + 0.4 * math.sin(t * 20 + ph))), 1.0)
        if 0.26 < t < 0.5:
            k = 1 - abs(t - 0.33) / 0.17
            fx_, fy_ = math.cos(0.6) * 0.62, math.sin(0.6) * 0.62
            img = add(img, glint(c, fx_, fy_, 0.28 * max(k, 0), cols[1], a=0.9 * max(k, 0), rot=0.6), 1.0)
        if 0.05 < q < 1:
            img = add(img, glint(c, hx, hy, 0.18, cols[1], a=0.9, rot=0.4), 1.0)
        img = extra(c, t, st, img, (hx, hy), q, fade)
        return img
    return f


def _fire_extra(c, t, st, img, head, q, fade):
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(31), 34, origin=(0.2, 0.25), speed=(0.6, 1.6), size=(0.006, 0.013),
                            life=(0.3, 0.7), delay=(0.05, 0.3), drag=1.8, grav=(0, 1.0), spread_r=0.5)
    draw_sparks(img, c, st["p"], t, hexc("#ff8a2a") * 1.3, "#fff0c0", tail=0.04)
    return img


def _ice_extra(c, t, st, img, head, q, fade):
    pts = []
    rng = np.random.default_rng(32)
    for i in range(14):
        a = 0.6 - 1.35 + 2.7 * rng.random()
        rr = 0.62 + rng.uniform(-0.12, 0.12)
        k = (t - 0.1 - i * 0.015) / 0.6
        if 0 < k < 1:
            pts.append((math.cos(a) * rr + 0.1 * k, math.sin(a) * rr - 0.25 * k * k, 0.01 * (1 - k) + 0.003))
    light_dots(img, c, pts, "#bfeaff", "#ffffff", a=0.9)
    return img


def _elec_extra(c, t, st, img, head, q, fade):
    if fade < 0.05:
        return img
    rng = np.random.default_rng(33 + int(t * 24))
    paths = []
    for i in range(4):
        a = 0.6 - 1.35 + 2.7 * rng.random() * max(q, 0.1)
        p0 = (math.cos(a) * 0.62, math.sin(a) * 0.62)
        b = a + rng.uniform(-0.6, 0.6)
        p1 = (p0[0] + math.cos(b) * 0.25, p0[1] + math.sin(b) * 0.25)
        paths += lightning_tree(rng, p0, p1, 4, 0.35, 1, 0.4)
    img = add(img, hot(c, stroke_mask(c, paths, 0.006), ("#ffffff", "#e0f4ff", "#7ab8ff", "#2a3a9a"), sig=3, a=0.9 * fade), 1.0)
    return img


def _dark_extra(c, t, st, img, head, q, fade):
    q2 = (t - 0.25) / 0.55
    if 0 < q2 < 1:
        # a second, thinner afterimage slash a beat later
        blade, trail, _, _, f2 = _crescent(c, max(0.0, t - 0.18), ang=0.75, span=2.4, r=0.5, th=0.08)
        img = add(img, hot(c, blade, ("#ffffff", "#e8c8ff", "#9a4aff", "#2a0a4a"), sig=4, a=0.8), 1.0)
    pts = []
    rng = np.random.default_rng(34)
    for i in range(12):
        a = 0.6 - 1.35 + 2.7 * rng.random()
        k = (t - 0.15 - i * 0.02) / 0.6
        if 0 < k < 1:
            rr = 0.62 + 0.15 * k
            pts.append((math.cos(a) * rr, math.sin(a) * rr + 0.1 * k, 0.009 * (1 - k) + 0.003))
    light_dots(img, c, pts, "#b88aff", "#f4e8ff", a=0.85)
    return img


_slash("slash_fire", "烈焰斬", ("斬擊", "火", "命中", "近戰"),
       "一道寬寬的橘紅色火焰月牙斬從左上劈到右下，刀光中心白熱、外圈燒著火光，刀尖閃一下，火星沿著刀路往外噴，適合火屬性的劍技或普攻。",
       ("#ffffff", "#ffe08a", "#ff6a1a", "#7a1a0a"), "#ff8a3a", 3101, _fire_extra)
_slash("slash_ice", "寒冰斬", ("斬擊", "冰", "命中", "減速"),
       "一道冷白帶藍的冰晶月牙斬劃過去，刀光銳利、邊緣透著冷光，冰屑沿著刀路往下灑，適合冰屬性的劍技或減速攻擊。",
       ("#ffffff", "#e8faff", "#5ac0ff", "#103a7a"), "#9adcff", 3102, _ice_extra)
_slash("slash_thunder", "雷光斬", ("斬擊", "雷", "命中", "麻痺"),
       "一道藍白色的雷光月牙斬劈過去，刀光上不停爆出分岔的小電弧，刀尖閃出亮光，適合雷屬性的劍技、居合或麻痺攻擊。",
       ("#ffffff", "#e0f4ff", "#6aa8ff", "#1a2a8a"), "#8ab8ff", 3103, _elec_extra)
_slash("slash_dark", "暗影雙斬", ("斬擊", "暗影", "命中", "連擊"),
       "一道黑紫色的月牙斬劈過去，緊接著一道細一點的殘影斬再補一刀，紫色光點沿著刀路往外飄散，適合暗屬性的刺客技、雙刀或背刺。",
       ("#ffffff", "#ecd8ff", "#9a4aff", "#24083a"), "#b070ff", 3104, _dark_extra)
