"""Twentieth batch: boss specials.

spawn portal, danger marker, doom ring, laser sweep, fire rain,
soul harvest, final explosion, dark shield.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in, splat, blur, jagged_path
from fxkit import flash, ring, radial_rays, star_burst, cel_volume, puff_field, stroke_mask, energy, Particles, draw_sparks
from registry import fx
from sprites import Canvas
from effects_sixteen import _loop_noise
from effects_eighteen import _blast
from shine import hot, comet, shock, rays, glint, taper_mask, Sub


# ================================================================ portal
@fx("boss_portal", "魔物傳送門", "boss", frames=44, fps=30, w=320, h=416, seed=2201,
    tags=("首領", "傳送門", "召喚", "暗"), anchor=(0.5, 0.9),
    desc="地上裂開一道紅光，接著往上撕開一個直立的橢圓傳送門，裡面是翻滾的紅黑漩渦，門框劈哩啪啦冒紅色電弧，最後從門裡噴出一陣火花再慢慢關上。")
def boss_portal(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.82
    op = ease_out(smooth(0.05, 0.35, t), 3) * (1 - ease_in(smooth(0.8, 1.0, t), 2))
    cy = gy + 0.75
    rx, ry = 0.08 + 0.42 * op, 0.05 + 0.68 * op
    X, Y = c.X / max(rx, 1e-3), (c.Y - cy) / max(ry, 1e-3)
    E = np.hypot(X, Y)
    A = np.arctan2(Y, X)
    sw = np.sin(A * 3 + E * 6 - t * TAU * 3)
    inside = smooth(1.0, 0.92, E)
    img = over(img, layer(hexc("#ff3a3a"), smooth(1.6, 1.0, E) * 0.35 * op))
    img = over(img, layer(hexc("#1a0410"), inside * op))
    img = over(img, layer(hexc("#a81a2a"), inside * smooth(0.2, 0.8, sw) * smooth(0.0, 0.8, E) * op))
    img = over(img, layer(hexc("#ff8a5a"), smooth(0.08, 0.0, np.abs(E - 1.0)) * op))
    img = over(img, layer(hexc("#ffe0c0"), smooth(0.03, 0.0, np.abs(E - 1.0)) * op))
    crack = smooth(0.0, 0.08, t) * (1 - smooth(0.3, 0.45, t))
    img = over(img, layer(hexc("#ff4a2a"), smooth(0.02, 0.0, np.abs(c.Y - gy)) * smooth(0.5, 0.2, np.abs(c.X)) * crack))
    rng = np.random.default_rng(c.seed + int(t * 44) // 3)
    if op > 0.5:
        for k in range(2):
            a0 = rng.uniform(0, TAU)
            p0 = (rx * math.cos(a0), cy + ry * math.sin(a0))
            p1 = (p0[0] * 1.35, cy + (p0[1] - cy) * 1.2)
            m = stroke_mask(c, [(jagged_path(rng, p0, p1, 4, 0.3), 1.0)], 0.012)
            img = over(img, energy(c, m, "#ffffff", "#ff6a6a", "#c81a2a", 4, 1.0, 1.0))
    if 0.55 < t < 0.85:
        q = (t - 0.55) / 0.3
        rng2 = np.random.default_rng(c.seed)
        P = st.setdefault("p", Particles(rng2, 30, (0, cy), (0.8, 1.6), (-0.6, 0.6), (0.01, 0.022), (0.5, 0.9), (0, 0.2), 2.0, (0, -1.0)))
        draw_sparks(img, c, P, q, "#ff7a3a", "#fff0c0", 0.04)
    return bloom(img, (2, 6, 16), 0.35, 0.8)


# ================================================================ danger marker
@fx("danger_marker", "危險預警圈", "boss", frames=40, fps=30, w=384, h=224, seed=2202,
    tags=("首領", "預警", "範圍", "警告", "介面"), anchor=(0.5, 0.6),
    desc="地上浮出一個紅色警告圓圈，外框一閃一閃，中間的紅色由外往內慢慢填滿，上方跳出三角形驚嘆號，填滿的瞬間整圈亮白一下，提示玩家快閃開。")
def danger_marker(c, t, st):
    img = c.blank()
    cy = -0.12
    X, Y = c.X, (c.Y - cy) / 0.35
    R = np.hypot(X, Y)
    app = ease_out(smooth(0.0, 0.12, t), 3) * (1 - smooth(0.9, 1.0, t))
    Rm = 0.85 * app
    blink = 0.6 + 0.4 * (math.sin(t * TAU * 6) > 0)
    img = over(img, layer(hexc("#ff2a2a"), smooth(0.04, 0.0, np.abs(R - Rm)) * blink * (Rm > 0.02)))
    img = over(img, layer(hexc("#ff4a4a"), smooth(Rm, Rm - 0.02, R) * 0.18 * app))
    fill = smooth(0.12, 0.8, t)
    rf = Rm * (1 - fill)
    img = over(img, layer(hexc("#ff3a3a"), smooth(Rm, Rm - 0.02, R) * smooth(rf - 0.02, rf, R) * 0.45 * app))
    img = over(img, layer(hexc("#ffffff"), smooth(Rm, Rm - 0.02, R) * smooth(0.8, 0.83, t) * (1 - smooth(0.83, 0.92, t))))
    hatch = smooth(0.3, 0.6, np.sin((c.X + c.Y) * 30 - t * 10)) * smooth(Rm, Rm - 0.02, R)
    img = over(img, layer(hexc("#ff8a8a"), hatch * 0.12 * app))
    if app > 0.3:
        cv = Canvas(c)
        bob = 0.03 * math.sin(t * TAU * 3)
        s = 0.2 * app
        cv.sprite([(0, 1), (0.95, -0.65), (-0.95, -0.65)], 0, cy + 0.42 + bob, s, 0, fill="#ffd23a", line="#7a1a0a", lw=0.14)
        cv.line(0, cy + 0.42 + bob + s * 0.55, 0, cy + 0.42 + bob - s * 0.05, 0.03, "#3a0a0a")
        cv.ellipse(0, cy + 0.42 + bob - s * 0.35, 0.018, fill="#3a0a0a")
        img = over(img, cv.layer())
    return bloom(img, (2, 6), 0.25, 0.85)


# ================================================================ doom ring
@fx("doom_ring", "末日之環", "boss", frames=40, fps=30, w=480, h=288, seed=2203,
    tags=("首領", "衝擊波", "暗", "火", "範圍"), anchor=(0.5, 0.72),
    desc="首領腳下炸開一道暗紅色的衝擊環，沿著地面往外擴散到整個畫面，環的邊緣一路燒起黑紅色火焰，地上留下一圈焦痕慢慢淡掉。")
def doom_ring(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.45
    sy = 0.25
    q = ease_out(smooth(0.05, 0.75, t), 2)
    Rr = 0.08 + 0.85 * q
    fade = 1 - smooth(0.65, 1.0, t)
    D = np.hypot(c.X, (c.Y - gy) / sy)
    img = add(img, flash(c, 0.5 * (1 - smooth(0.0, 0.2, t)) + 0.01, "#ff3a4a", 1.0, 0, gy), 0.8)
    scorch = smooth(Rr, Rr - 0.12, D) * 0.45 * (1 - smooth(0.7, 1.0, t))
    img = over(img, layer(hexc("#1a040c"), scorch))
    # glowing cracks inside the scorched circle
    cr = st.setdefault("cr", [jagged_path(np.random.default_rng(c.seed + k), (0, gy),
                                          (math.cos(k * 0.9) * 0.95, gy + math.sin(k * 0.9) * 0.95 * sy), 5, 0.12)
                              for k in range(7)])
    mk = stroke_mask(c, [(p, 1.0) for p in cr], 0.008) * smooth(Rr, Rr - 0.15, D)
    img = add(img, hot(c, mk, ("#ffd8b0", "#ff3a2a", "#8a0a2a"), sig=4, a=fade * 0.9), 0.6)
    # the ring itself: dark-red energy with a hot edge
    img = add(img, shock(c, 0, gy, Rr, 0.045, ("#ffb0a0", "#ff1a3a", "#a80a3a", "#3a0028"), sy=sy, a=fade, sig=8), 0.8)
    # flame tongues standing up all along the ring
    tongues = st.setdefault("tg", [(k / 40 * TAU + np.random.default_rng(k).uniform(-0.05, 0.05),
                                    np.random.default_rng(k + 99).uniform(0.6, 1.2)) for k in range(40)])
    m = np.zeros_like(c.X)
    fh = 0.32 * fade * (1 - q * 0.45)
    for k, (ang, hs) in enumerate(tongues):
        bx, by = Rr * math.cos(ang), gy + Rr * math.sin(ang) * sy
        h = fh * hs * (0.75 + 0.25 * math.sin(t * TAU * 5 + k * 1.7))
        if h < 0.02:
            continue
        sway = 0.04 * math.sin(t * TAU * 3 + k)
        m = np.maximum(m, taper_mask(c, bx, by + 0.03, bx + sway, by + h, 0.05 * (0.7 + 0.3 * hs), 1.5))
    img = add(img, hot(c, m, ("#ffc09a", "#e8141e", "#8a0a2a", "#4a0020"), sig=6, a=fade, hdr=1.0,
                       core_m=0.62), 0.9)
    # embers lifting off the ring
    rng = np.random.default_rng(c.seed)
    for i in range(46):
        ang = rng.uniform(0, TAU)
        ph = (t * 1.6 + rng.random()) % 1
        x = Rr * math.cos(ang) + 0.04 * math.sin(ph * 9 + i)
        y = gy + Rr * math.sin(ang) * sy + ph * 0.5
        splat(img, c, x, y, 0.009, hexc("#ff5a2a") * 1.4, fade * (1 - ph), core=hexc("#ffe0b0"))
    return img


# ================================================================ laser sweep
@fx("laser_sweep", "毀滅光束", "boss", frames=48, fps=30, w=544, h=320, seed=2204,
    tags=("首領", "雷射", "光束", "掃射"), anchor=(0.06, 0.4),
    desc="左邊先聚出一顆紅色能量球，接著射出一道又粗又亮的紅白光束，從上往下斜斜掃過整片地面，光束掃過的地方炸起一排火花，最後光束變細消失。")
def laser_sweep(c, t, st):
    img = c.blank()
    ox, oy = -0.88, c.ar * 0.2
    ch = smooth(0.0, 0.25, t) * (1 - smooth(0.85, 1.0, t))
    img = over(img, flash(c, 0.18 * ch + 0.01, "#ff4a5a", 0.8, ox, oy))
    img = over(img, flash(c, 0.07 * ch + 0.005, "#ffffff", 1.0, ox, oy, 0.5))
    if 0.25 < t < 0.9:
        q = (t - 0.25) / 0.65
        ang = math.radians(10 - 40 * ease_in(min(q / 0.85, 1), 1.5) * 1.0)
        thick = 0.08 * (1 - smooth(0.8, 1.0, q)) * smooth(0.0, 0.08, q) + 0.005
        dx, dy = math.cos(ang), math.sin(ang)
        u = (c.X - ox) * dx + (c.Y - oy) * dy
        v = -(c.X - ox) * dy + (c.Y - oy) * dx
        wob = 1 + 0.15 * np.sin(u * 40 - t * 120)
        beam = smooth(thick * wob, thick * 0.4, np.abs(v)) * (u > 0)
        img = over(img, layer(hexc("#ff2a3a"), blur(beam, 6) * 0.9))
        img = over(img, layer(hexc("#ff8a8a"), beam))
        img = over(img, layer(hexc("#ffffff"), smooth(thick * 0.5, thick * 0.15, np.abs(v)) * (u > 0)))
        gy = -c.ar * 0.8
        if dy < 0:
            hx = ox + (gy - oy) / dy * dx
            if -1 < hx < 1:
                img = over(img, flash(c, 0.15, "#ffb07a", 1.0, hx, gy))
                rng = np.random.default_rng(int(t * 1000))
                for k in range(6):
                    a = rng.uniform(0.3, math.pi - 0.3)
                    d = rng.uniform(0.05, 0.2)
                    splat(img, c, hx + d * math.cos(a), gy + d * math.sin(a), 0.01, hexc("#ffd08a"), 1.0,
                          tail=(hx, gy))
        hx0 = ox + (gy - oy) / dy * dx if dy < -1e-3 else 9.0
        dd = c.X - hx0
        wid = 0.018 * (0.7 + 0.6 * c.noise(9, 0, 0, 11))
        scar = smooth(wid, 0.0, np.abs(c.Y - gy - 0.006 * np.sin(c.X * 31))) * smooth(-0.01, 0.03, dd) * smooth(0.97, 0.7, c.X) * (dy < 0)
        heat = np.exp(-np.clip(dd, 0, None) / 0.35)
        img = over(img, layer(hexc("#5a140a"), scar * 0.55))
        img = add(img, layer(hexc("#ff6a2a"), blur(scar * heat, 3) * 0.9), 1.0)
        img = add(img, layer(hexc("#ffe0a0"), scar * heat ** 3 * 0.8), 1.0)
    return bloom(img, (3, 8, 20), 0.4, 0.8)


# ================================================================ fire rain
@fx("fire_rain", "天火雨", "boss", frames=48, fps=30, w=480, h=416, seed=2205,
    tags=("首領", "火", "火雨", "範圍"), anchor=(0.5, 0.88),
    desc="天上一顆接一顆的火球斜斜落下砸滿整片範圍，每顆落地都炸出一小團卡通火花和焦黑痕跡，越下越密，最後剩下零星火星。")
def fire_rain(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    rng = np.random.default_rng(c.seed)
    drops = st.setdefault("d", sorted([(rng.uniform(-0.82, 0.82), rng.uniform(0.0, 0.68), rng.uniform(0.85, 1.25))
                                       for _ in range(22)], key=lambda d: d[1]))
    env = smooth(0.0, 0.1, t) * (1 - smooth(0.85, 1.0, t))
    # sky burns red from the top while the rain lasts
    sky = smooth(-0.1, c.ar * 0.8, c.Y) * smooth(c.ar * 0.98, c.ar * 0.7, c.Y) * smooth(1.0, 0.55, np.abs(c.X)) \
        * (0.25 + 0.08 * math.sin(t * TAU * 5))
    img = add(img, layer(hexc("#ff3a1a") * 0.6, sky * env * 0.0), 0.5)
    # ground heat glow builds as more fire lands
    heat = sum(1 for _, t0, _ in drops if t > t0 + 0.18) / len(drops)
    gnd = smooth(0.35, 0.0, np.abs(c.Y - gy)) * smooth(1.0, 0.5, np.abs(c.X))
    img = add(img, layer(hexc("#ff5a1a") * 0.9, gnd * heat * 0.55 * (1 - smooth(0.8, 1.0, t))), 0.6)
    tf = 0.17
    for k, (x, t0, sz) in enumerate(drops):
        q = (t - t0) / tf
        if 0 <= q < 1:
            u = ease_in(q, 1.6)
            sx, sy = x + 0.5, c.ar + 0.1
            px, py = sx + (x - sx) * u, sy + (gy - sy) * u
            L = 0.22 + 0.25 * u
            tx, ty = px + 0.5 * L, py + (c.ar - gy) * L / 1.1
            s = Sub(c, px - 0.2, py - 0.2, tx + 0.2, ty + 0.2)
            o = add(comet(s, px, py, tx, ty, 0.05 * sz, ("#fffbe0", "#ffa02a", "#ff4a14", "#a8100a"), sig=5),
                    glint(s, px, py, 0.12 * sz, "#fff0c0", 0.8, rot=0.4 + k), 0.6)
            s.put(img, o, "add", 0.9)
        elif q >= 1:
            b = (t - t0 - tf) / 0.26
            s = Sub(c, x - 0.45, gy - 0.18, x + 0.45, gy + 0.5)
            o = s.blank()
            if b < 1:
                bb = ease_out(b, 3)
                o = add(o, flash(s, 0.16 * sz * (1 - smooth(0.0, 0.35, b)) + 0.01, "#ffe0a0", 0.8, x, gy + 0.02), 1.0)
                o = add(o, shock(s, x, gy, 0.05 + 0.3 * sz * bb, 0.018, ("#fff6d8", "#ffb03a", "#ff4a14"),
                                 sy=0.3, a=1 - b, sig=4), 0.8)
                d = 1 - np.hypot(s.X - x, (s.Y - gy - 0.09 * sz * bb) * 1.2) / (0.15 * sz * (0.4 + 0.6 * bb) + 0.01)
                d = d + (s.noise(7, k * 0.37, -b * 0.8, c.seed + k) - 0.5) * 0.7 - smooth(0.4, 1.0, b) * 1.1
                o = over(o, cel_volume(s, d, ("#a8180a", "#ff5a14", "#ffa82a", "#ffe08a"), depth=0.035,
                                       alpha=1 - smooth(0.75, 1.0, b)))
                o = add(o, rays(s, x, gy, 7, 0.03, 0.3 * sz, 10, c.seed + k, k, "#ffb85a", (1 - b) * 0.7), 0.5)
                P = st.setdefault(("p", k), Particles(np.random.default_rng(c.seed + 50 + k), 10, origin=(x, gy + 0.02),
                                                      speed=(0.6, 1.5), angle=(0.4, math.pi - 0.4), size=(0.006, 0.013),
                                                      life=(0.5, 1.0), drag=2.5, grav=(0, -3.0)))
                draw_sparks(o, s, P, b * 0.28, hexc("#ffb03a") * 1.3, core="#fff0b0", tail=0.04)
            scar = smooth(0.13, 0.03, np.hypot(s.X - x, (s.Y - gy) * 4)) * 0.4 * (1 - smooth(0.85, 1.0, t))
            o = over(layer(hexc("#2a0e08"), scar), o)
            ember = smooth(0.05, 0.0, np.hypot(s.X - x, (s.Y - gy) * 3)) * (0.5 + 0.5 * math.sin(t * TAU * 6 + k)) * \
                (1 - smooth(0.7, 1.0, t))
            o = add(o, layer(hexc("#ff5a14"), ember * 0.7), 0.5)
            s.put(img, o)
    return img


# ================================================================ soul harvest
@fx("soul_harvest", "靈魂收割", "boss", frames=48, fps=30, w=448, h=384, seed=2206,
    tags=("首領", "暗", "靈魂", "吸取", "回復"), anchor=(0.5, 0.7),
    desc="地上浮起一團團淡青色的小靈魂，拖著尾巴繞著螺旋被吸到中間一顆暗紫色的能量球裡，能量球越吸越大、越來越亮，最後一縮並噴出紫色光環。")
def soul_harvest(c, t, st):
    img = c.blank()
    cy = 0.15
    grow = smooth(0.1, 0.8, t)
    r = 0.07 + 0.13 * grow
    burst = smooth(0.8, 0.85, t)
    r = r * (1 - burst * 0.8)
    rng = np.random.default_rng(c.seed)
    souls = st.setdefault("s", [(rng.uniform(-0.85, 0.85), rng.uniform(0.0, 0.55), rng.uniform(-1, 1)) for _ in range(18)])
    R = np.hypot(c.X, c.Y - cy)
    # dark aura and swirling arms pulling inwards
    img = add(img, layer(hexc("#6a1aa8") * 0.8, smooth(r * 4, r, R) * 0.5 * (1 - smooth(0.85, 1.0, t))), 0.5)
    arms = (0.5 + 0.5 * np.sin(np.arctan2(c.Y - cy, c.X) * 3 + np.log(R + 0.05) * 6 + t * 18)) ** 6
    arms = arms * smooth(r * 4.5, r * 1.2, R) * smooth(r * 0.8, r * 1.3, R) * (1 - burst)
    img = add(img, hot(c, arms, ("#f0d0ff", "#b04aff", "#5a0aa8"), sig=5, a=0.8 * grow), 0.6)
    for k, (x0, t0, sp) in enumerate(souls):
        q = (t - t0) / 0.3
        if 0 < q < 1:
            u = ease_in(q, 2)
            pos = []
            for uu in (u, max(0.0, u - 0.12)):
                y0 = -c.ar * 0.75
                ang = sp * 2.5 * uu
                dx, dy = x0 * (1 - uu), (y0 - cy) * (1 - uu)
                pos.append((dx * math.cos(ang) - dy * math.sin(ang),
                            cy + dx * math.sin(ang) + dy * math.cos(ang) + 0.15 * math.sin(min(1, uu / 0.3) * math.pi * 0.5 + uu)))
            (x, y), (tx, ty) = pos
            a = smooth(0, 0.15, q)
            sb = Sub(c, min(x, tx) - 0.2, min(y, ty) - 0.2, max(x, tx) + 0.2, max(y, ty) + 0.2)
            o = comet(sb, x, y, tx - (x - tx) * 0.3, ty - (y - ty) * 0.3 - 0.03, 0.04 * (1 - u * 0.4),
                      ("#f0fffb", "#6affd8", "#1ab8c8", "#0a5a8a"), sig=4, a=a)
            sb.put(img, o, "add", 0.9)
            splat(img, c, x - 0.012, y + 0.008, 0.005, hexc("#0a3a4a"), a)
            splat(img, c, x + 0.012, y + 0.008, 0.005, hexc("#0a3a4a"), a)
    # the orb
    img = over(img, layer(hexc("#1a0628"), smooth(r, r * 0.85, R) * (1 - burst)))
    sw = 0.5 + 0.5 * np.sin(np.arctan2(c.Y - cy, c.X) * 3 - R * 30 + t * 20)
    img = add(img, hot(c, smooth(r, r * 0.6, R) * sw, ("#ffffff", "#d88aff", "#8a2ad8"), sig=4, a=0.9 * (1 - burst)), 0.6)
    img = add(img, shock(c, 0, cy, r, 0.012, ("#ffffff", "#d88aff", "#7a1ac8"), a=1 - burst, sig=5), 0.7)
    if t > 0.8:
        q = (t - 0.8) / 0.2
        img = add(img, flash(c, 0.4 * (1 - q) + 0.01, "#e8c0ff", 1 - q, 0, cy), 0.9)
        for k in range(2):
            img = add(img, shock(c, 0, cy, 0.1 + (0.85 - 0.25 * k) * ease_out(q, 2), 0.03,
                                 ("#ffffff", "#c87aff", "#6a0ab8"), a=(1 - q) ** (1 + k), sig=6), 0.8)
        img = add(img, rays(c, 0, cy, 10, 0.05, 1.0, 8, c.seed, q, "#e0a0ff", 1 - q), 0.5)
    return img


# ================================================================ final explosion
@fx("final_explosion", "首領倒下大爆炸", "boss", frames=56, fps=30, w=480, h=448, seed=2207,
    tags=("首領", "爆炸", "擊敗", "結尾"), anchor=(0.5, 0.8),
    desc="首領身上先東一下西一下炸出好幾團小爆炸，閃光越來越頻繁，接著中間一道白光爆開吞掉全畫面，炸出一大團火球和放射光線，最後剩下飄散的煙和火星。")
def final_explosion(c, t, st):
    img = c.blank()
    cy = -0.05
    rng = np.random.default_rng(c.seed)
    pops = st.setdefault("p", [(rng.uniform(-0.35, 0.35), cy + rng.uniform(-0.3, 0.35), 0.04 + k * 0.045) for k in range(9)])
    # the core swells and crackles before it goes
    pre = smooth(0.0, 0.45, t) * (1 - smooth(0.45, 0.5, t))
    if pre > 0.01:
        img = add(img, flash(c, 0.1 + 0.25 * pre, "#ff7a2a", 0.6 * pre, 0, cy), 0.5)
        for k in range(5):
            pts = jagged_path(np.random.default_rng(c.seed + k + int(t * 40) * 7), (0, cy),
                              (0.5 * math.cos(k * 1.3 + t * 9), cy + 0.5 * math.sin(k * 1.3 + t * 9)), 4, 0.3)
            m = stroke_mask(c, [(pts, 1.0)], 0.01)
            img = add(img, hot(c, m, ("#ffffff", "#ffd25a", "#ff6a1a"), sig=4, a=pre * 0.9), 0.6)
    for k, (x, y, t0) in enumerate(pops):
        q = (t - t0) / 0.16
        if 0 < q < 1:
            s = Sub(c, x - 0.45, y - 0.45, x + 0.45, y + 0.45)
            o = add(flash(s, 0.3 * ease_out(q, 2) + 0.02, "#ff8a2a", (1 - q) * 0.9, x, y),
                    flash(s, 0.13 * (1 - q) + 0.01, "#fff6d8", (1 - q) * 1.3, x, y, 0.5), 1.0)
            o = add(o, shock(s, x, y, 0.05 + 0.3 * ease_out(q, 2), 0.015, ("#fff6d8", "#ffb03a", "#ff4a14"),
                             a=1 - q, sig=4), 0.8)
            o = add(o, glint(s, x, y, 0.4 * (1 - q * 0.5), "#fff0c0", 1 - q, rot=k * 0.7), 0.7)
            s.put(img, o, "add", 0.9)
    tb = 0.45
    if t > tb:
        q = (t - tb) / (1 - tb)
        img = over(img, _blast(c, tb, t, 0, cy - 0.05, 0.7, c.seed))
        img = add(img, rays(c, 0, cy, 12, 0.1, 1.3, 8, c.seed, q, "#ffe0a0", 1 - smooth(0.1, 0.6, q)), 0.5)
        img = add(img, flash(c, 0.95 * (1 - smooth(0.0, 0.25, q)) + 0.01, "#fff4d8", 1.0, 0, cy, 0.95), 1.0)
        for k in range(2):
            img = add(img, shock(c, 0, cy, 0.1 + (0.95 - 0.25 * k) * ease_out(q, 2), 0.025,
                                 ("#fff6d8", "#ffb03a", "#ff4a14"), a=(1 - q) ** (1 + k), sig=7), 0.8)
        P = st.setdefault("sp", Particles(rng, 50, (0, cy), (1.0, 2.6), (0, TAU), (0.008, 0.02), (0.5, 1.0),
                                          (0, 0.05), 2.2, (0, -1.5)))
        draw_sparks(img, c, P, q, hexc("#ffa02a") * 1.3, "#fff2c0", 0.05)
    return img


# ================================================================ dark shield
@fx("dark_shield", "魔王護盾", "boss", frames=36, fps=24, loop=True, w=320, h=352, seed=2208,
    tags=("首領", "護盾", "無敵", "暗"), anchor=(0.5, 0.8),
    desc="首領被一顆黑紫色的半透明球體罩住，表面流動著暗紫色紋路，外面一圈尖刺符文慢慢轉，球面偶爾閃過紅色電光，一直循環表示首領暫時無敵。")
def dark_shield(c, t, st):
    img = c.blank()
    cy = -0.02
    R0 = 0.72
    R = np.hypot(c.X, (c.Y - cy) / 1.05)
    n = _loop_noise(c, 4, t, c.seed, speed=2)
    shell = smooth(R0, R0 - 0.02, R)
    fres = smooth(R0 * 0.25, R0, R) ** 2
    img = over(img, layer(hexc("#1a0628"), shell * 0.34))
    img = add(img, layer(hexc("#7a2ac8"), shell * fres * 0.5), 1.0)
    n1 = _loop_noise(c, 2.2, t, c.seed + 3, speed=1)
    n2 = _loop_noise(c, 3.2, t, c.seed + 5, speed=-1)
    veins = (smooth(0.045, 0.0, np.abs(n1 - 0.5)) + 0.6 * smooth(0.035, 0.0, np.abs(n2 - 0.5))) * shell * (0.35 + 0.65 * fres)
    img = add(img, hot(c, veins, ("#ffffff", "#e0b8ff", "#9a4aff", "#3a0a6a"), sig=3, a=0.75, hdr=1.0), 1.0)
    img = over(img, layer(hexc("#d8a8ff"), smooth(0.05, 0.0, np.abs(R - R0)) * 0.9))
    img = over(img, layer(hexc("#ffffff"), smooth(0.2, 0.0, np.hypot(c.X + 0.3, c.Y - cy - 0.35)) * 0.35))
    cv = Canvas(c)
    for i in range(8):
        a = i / 8 * TAU + t * TAU / 4
        x, y = (R0 + 0.12) * math.cos(a), cy + (R0 + 0.12) * 1.05 * math.sin(a)
        cv.sprite("diamond", x, y, 0.06, a, fill="#5a1a8a", line="#1a0a2a", hi="#c87aff", lw=0.14, sy=1.8)
    img = over(img, cv.layer())
    k = int(t * 36) % 12
    if k < 2:
        rng = np.random.default_rng(int(t * 36))
        a0 = rng.uniform(0, TAU)
        pts = jagged_path(rng, (R0 * math.cos(a0), cy + R0 * math.sin(a0)),
                          (R0 * math.cos(a0 + 0.8), cy + R0 * math.sin(a0 + 0.8)), 4, 0.25)
        img = over(img, energy(c, stroke_mask(c, [(pts, 1.0)], 0.012), "#ffffff", "#ff6a8a", "#c81a4a", 4, 1.0, 1.0))
    return bloom(img, (2, 6, 14), 0.3, 0.85)
