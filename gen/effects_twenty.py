"""Twentieth batch: boss specials.

spawn portal, danger marker, doom ring, laser sweep, fire rain,
soul harvest, final explosion, dark shield.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat, blur, jagged_path
from fxkit import flash, ring, radial_rays, star_burst, cel_volume, puff_field, stroke_mask, energy, Particles, draw_sparks
from registry import fx
from sprites import Canvas
from effects_sixteen import _loop_noise
from effects_eighteen import _blast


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
    X, Y = c.X, (c.Y - gy) / 0.25
    R = np.hypot(X, Y)
    q = ease_out(smooth(0.05, 0.75, t), 2)
    Rr = 0.08 + 0.85 * q
    fade = 1 - smooth(0.65, 1.0, t)
    img = over(img, flash(c, 0.4 * (1 - smooth(0.0, 0.2, t)) + 0.01, "#ff6a4a", 0.9, 0, gy))
    scorch = smooth(Rr, Rr - 0.1, R) * 0.35 * (1 - smooth(0.7, 1.0, t))
    img = over(img, layer(hexc("#2a0a10"), scorch))
    img = over(img, layer(hexc("#ff3a2a"), smooth(0.08, 0.0, np.abs(R - Rr)) * fade))
    img = over(img, layer(hexc("#ffd0a0"), smooth(0.025, 0.0, np.abs(R - Rr)) * fade))
    n = _loop_noise(c, 6, t, c.seed, speed=3)
    h = (c.Y - gy) - (Y * 0)
    fl = smooth(0.12, 0.0, np.abs(R - Rr)) * (c.Y > gy + Y * 0) * (n > 0.45)
    flame_h = 0.35 * fade * (1 - q * 0.5)
    lick = smooth(flame_h, 0.0, (c.Y - (gy + Y * 0.25)) * 1.0) * smooth(0.14, 0.0, np.abs(R - Rr))
    v = np.where(lick > 0.02, lick * 1.5 + (n - 0.5) * 0.8 - 0.3, -1.0)
    img = over(img, toon(v * fade, [(0.0, "#3a0a14"), (0.25, "#a81a1a"), (0.6, "#ff6a2a")]))
    del h, fl
    return bloom(img, (2, 6, 16), 0.35, 0.8)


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
        scar = smooth(0.03, 0.0, np.abs(c.Y - gy)) * (c.X > ox + (gy - oy) / max(-dy, 1e-3) * dx) * (dy < 0)
        img = over(img, layer(hexc("#ff6a2a"), scar * 0.6))
    return bloom(img, (3, 8, 20), 0.4, 0.8)


# ================================================================ fire rain
@fx("fire_rain", "天火雨", "boss", frames=48, fps=30, w=480, h=416, seed=2205,
    tags=("首領", "火", "火雨", "範圍"), anchor=(0.5, 0.88),
    desc="天上一顆接一顆的火球斜斜落下砸滿整片範圍，每顆落地都炸出一小團卡通火花和焦黑痕跡，越下越密，最後剩下零星火星。")
def fire_rain(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.8
    rng = np.random.default_rng(c.seed)
    drops = st.setdefault("d", [(rng.uniform(-0.8, 0.8), rng.uniform(0.0, 0.7)) for _ in range(16)])
    tf = 0.18
    for x, t0 in drops:
        q = (t - t0) / tf
        if 0 <= q < 1:
            u = ease_in(q, 2)
            sx, sy = x + 0.45, c.ar
            px, py = sx + (x - sx) * u, sy + (gy - sy) * u
            splat(img, c, px, py, 0.055, hexc("#ff4a1a"), 1.0, tail=(px + 0.1, py + 0.18), core=hexc("#ffc83a"))
        elif q >= 1:
            b = (t - t0 - tf) / 0.22
            if b < 1:
                bb = ease_out(b, 3)
                cxm = np.hypot(c.X - x, (c.Y - gy) * 1.5)
                img = over(img, layer(hexc("#ff6a1a"), smooth(0.3 * bb + 0.03, 0.1 * bb, cxm) * (1 - b)))
                img = over(img, layer(hexc("#ffd23a"), smooth(0.16 * bb + 0.02, 0.0, cxm) * (1 - b)))
            scar = smooth(0.12, 0.04, np.hypot(c.X - x, (c.Y - gy) * 4)) * 0.35 * (1 - smooth(0.85, 1.0, t))
            img = over(img, layer(hexc("#3a1a10"), scar))
    return bloom(img, (2, 6, 16), 0.35, 0.8)


# ================================================================ soul harvest
@fx("soul_harvest", "靈魂收割", "boss", frames=48, fps=30, w=448, h=384, seed=2206,
    tags=("首領", "暗", "靈魂", "吸取", "回復"), anchor=(0.5, 0.7),
    desc="地上浮起一團團淡青色的小靈魂，拖著尾巴繞著螺旋被吸到中間一顆暗紫色的能量球裡，能量球越吸越大、越來越亮，最後一縮並噴出紫色光環。")
def soul_harvest(c, t, st):
    img = c.blank()
    cy = 0.15
    grow = smooth(0.1, 0.8, t)
    r = 0.06 + 0.12 * grow
    burst = smooth(0.8, 0.85, t)
    r = r * (1 - burst * 0.8)
    rng = np.random.default_rng(c.seed)
    souls = st.setdefault("s", [(rng.uniform(-0.85, 0.85), rng.uniform(0.0, 0.55), rng.uniform(-1, 1)) for _ in range(14)])
    for x0, t0, sp in souls:
        q = (t - t0) / 0.3
        if 0 < q < 1:
            u = ease_in(q, 2)
            y0 = -c.ar * 0.75
            ang = sp * 2.5 * u
            dx, dy = x0 * (1 - u), (y0 - cy) * (1 - u)
            x = dx * math.cos(ang) - dy * math.sin(ang)
            y = cy + dx * math.sin(ang) + dy * math.cos(ang) + 0.15 * math.sin(q * math.pi)
            a = smooth(0, 0.15, q)
            splat(img, c, x, y, 0.04 * (1 - u * 0.5), hexc("#8affe0"), a * 0.8, tail=(x * 1.08, y - 0.08), core=hexc("#e8fff8"))
    R = np.hypot(c.X, c.Y - cy)
    img = over(img, layer(hexc("#5a1a8a"), smooth(r * 3, r, R) * 0.4 * (1 - smooth(0.85, 1.0, t))))
    img = over(img, layer(hexc("#2a0a3a"), smooth(r, r * 0.85, R) * (1 - burst)))
    sw = 0.5 + 0.5 * np.sin(np.arctan2(c.Y - cy, c.X) * 3 - R * 30 + t * 20)
    img = over(img, layer(hexc("#c87aff"), smooth(r, r * 0.6, R) * sw * 0.7 * (1 - burst)))
    if t > 0.8:
        q = (t - 0.8) / 0.2
        img = over(img, flash(c, 0.3 * (1 - q) + 0.01, "#e0b0ff", 1 - q, 0, cy))
        img = over(img, layer(hexc("#c87aff"), ring(c, 0.1 + 0.8 * ease_out(q, 2), 0.04, 0.7, 0, cy) * (1 - q)))
    return bloom(img, (2, 6, 16), 0.35, 0.8)


# ================================================================ final explosion
@fx("final_explosion", "首領倒下大爆炸", "boss", frames=56, fps=30, w=480, h=448, seed=2207,
    tags=("首領", "爆炸", "擊敗", "結尾"), anchor=(0.5, 0.8),
    desc="首領身上先東一下西一下炸出好幾團小爆炸，閃光越來越頻繁，接著中間一道白光爆開吞掉全畫面，炸出一大團火球和放射光線，最後剩下飄散的煙和火星。")
def final_explosion(c, t, st):
    img = c.blank()
    cy = -0.05
    rng = np.random.default_rng(c.seed)
    pops = st.setdefault("p", [(rng.uniform(-0.35, 0.35), cy + rng.uniform(-0.3, 0.35), 0.04 + k * 0.045) for k in range(9)])
    for x, y, t0 in pops:
        q = (t - t0) / 0.16
        if 0 < q < 1:
            img = over(img, flash(c, 0.3 * ease_out(q, 2) + 0.02, "#ffb05a", 1 - q, x, y))
            img = over(img, layer(hexc("#ffffff"), smooth(0.14 * (1 - q) + 0.01, 0.0, np.hypot(c.X - x, c.Y - y)) * (1 - q)))
    tb = 0.45
    if t > tb:
        q = (t - tb) / (1 - tb)
        img = over(img, _blast(c, tb, t, 0, cy - 0.05, 0.7, c.seed))
        rays = radial_rays(c, 12, 8, seed=c.seed, phase=q)
        img = over(img, layer(hexc("#ffe8b0"), rays * smooth(1.2, 0.2, np.hypot(c.X, c.Y - cy)) * (1 - smooth(0.1, 0.5, q))))
        img = over(img, flash(c, 2.2 * (1 - smooth(0.0, 0.25, q)) + 0.01, "#fffbe8", 1.0, 0, cy))
        img = over(img, layer(hexc("#fff0c0"), ring(c, 0.1 + 0.9 * ease_out(q, 2), 0.04, 0.7, 0, cy) * (1 - q)))
    return bloom(img, (3, 8, 20), 0.4, 0.8)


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
    img = over(img, layer(hexc("#2a0a3a"), shell * 0.28))
    img = over(img, layer(hexc("#8a3aca"), shell * smooth(0.55, 0.7, n) * 0.5))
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
