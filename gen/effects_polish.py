"""Polish rounds (2026-12-22 night): stronger re-makes of effects that read weak
next to the rest of the library. Each @fx here replaces the earlier one with the
same id (this module is imported last in build.py); the old function stays in its
batch file for reference."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, over, add, blur, splat, bloom
from fxkit import Particles, draw_sparks, ring, flash, stroke_mask
from sprites import Canvas
from shine import hot, shock, rays, glint, comet

TAU = math.tau


def _ribbon(c, pts, width, prof=lambda u: math.sin(math.pi * u) ** 0.7, seg=10):
    """Tapered stroke along pts: width follows prof(u) from tail (0) to head (1)."""
    n = len(pts)
    paths = []
    for k in range(seg):
        a, b = int(k * (n - 1) / seg), int((k + 1) * (n - 1) / seg) + 1
        u = (k + 0.5) / seg
        w = prof(u)
        if w > 0.02:
            paths.append((pts[a:b], w))
    return stroke_mask(c, paths, width) if paths else np.zeros_like(c.X)


# ======================================================================= wind gust
@fx("wind_gust", "一陣風", "wind", frames=32, fps=30, w=448, h=224, seed=1807,
    tags=("風", "場景", "吹動", "線條"),
    desc="幾道發亮的青白風帶從左邊颳過來，頭粗尾細，有的會捲成一個小圈再往前，後面拖著淡淡的氣流和細沙，夾著葉子一起飛，最後從右邊散掉。",
    anchor=(0.05, 0.5), glam=0.9)
def wind_gust(c, t, st):
    if "w" not in st:
        r = np.random.default_rng(c.seed)
        st["w"] = [(r.uniform(-0.36, 0.36), r.uniform(0, 0.22), r.uniform(0.45, 0.75), i % 3 == 0, r.uniform(0.6, 1.2))
                   for i in range(7)]
        st["d"] = [(r.uniform(-1.2, -0.6), r.uniform(-0.4, 0.4), r.uniform(1.6, 2.6), r.uniform(0, 0.3), r.uniform(0.003, 0.006))
                   for _ in range(30)]
    img = c.blank()
    soft = np.zeros_like(c.X)
    mains = []
    for y0, dl, L, curl, wk in st["w"]:
        q = (t - dl) / 0.62
        if q <= 0 or q >= 1:
            continue
        head = -1.15 + 2.5 * ease_out(q, 1.3)
        tail = head - L * (1 - 0.5 * q)
        pts = []
        for j in range(40):
            u = j / 39
            x = tail + (head - tail) * u
            y = y0 + 0.035 * math.sin(x * 5 + y0 * 9)
            if curl and abs(x - 0.05) < 0.14:
                a = (x - 0.05 + 0.14) / 0.28 * TAU
                x = 0.05 + math.sin(a) * 0.07 + (x - 0.05) * 0.25
                y = y0 + 0.07 - math.cos(a) * 0.07
            pts.append((x, y))
        a = math.sin(q * math.pi) ** 0.8
        m = _ribbon(c, pts, 0.03 * wk, prof=lambda u: (u ** 1.4) * (1 - smooth(0.92, 1.0, u)) + 0.08)
        mains.append((m, a))
        soft += blur(_ribbon(c, pts, 0.11 * wk), 6) * a * 0.5
    img = add(img, layer(hexc("#9ae8ff"), np.clip(soft, 0, 1) * 0.32), 1.0)
    for m, a in mains:
        img = add(img, hot(c, m, ("#ffffff", "#dffaff", "#62d2ff", "#2a6aa8"), sig=4, a=a, hdr=1.2), 1.0)
    for x0, y0, sp, dl, r0 in st["d"]:
        q = (t - dl) / 0.7
        if 0 < q < 1:
            x = x0 + sp * q
            y = y0 + 0.05 * math.sin(q * 8 + y0 * 10)
            splat(img, c, x, y, r0, hexc("#cfeaff"), math.sin(q * math.pi) * 0.55, soft=0.5, tail=(x - 0.035, y))
    cv = Canvas(c)
    for i in range(5):
        q = (t - 0.05 - i * 0.07) / 0.72
        if 0 < q < 1:
            x = -1.05 + 2.3 * ease_out(q, 1.2)
            y = -0.25 + 0.13 * i + 0.1 * math.sin(q * 9 + i)
            cv.sprite("leaf", x, y, 0.055, ang=q * 14 + i, fill="#8ae070" if i % 2 else "#e8c04a",
                      line="#2a5a1a" if i % 2 else "#6a4a0a", lw=0.12, alpha=math.sin(q * math.pi) ** 0.5)
    return over(img, cv.layer())


# ------------------------------------------------------------------ upgrade helper
from registry import REG  # noqa: E402
from shine import light_dots  # noqa: E402


def upgrade(eid, **meta):
    """Re-register eid keeping its size/timing; new fn gets (c, t, st, old)."""
    e = dict(REG[eid])
    old = e["fn"]
    e.update(meta)

    def deco(fn):
        e["fn"] = lambda c, t, st: fn(c, t, st, old)
        REG[eid] = e
        return fn
    return deco


def aura(img, c, col, sig=6, k=1.2, a=1.0):
    """Coloured outer glow from the layer's own alpha, added under the shapes."""
    g = np.clip(blur(img[..., 3], sig) * k, 0, 1) * a
    return add(img, layer(hexc(col), g * (1 - img[..., 3] * 0.7)), 1.0)


def _cyc(i, n, t, speed=1.0):
    return (t * speed + i / n) % 1.0


# ================================================================== regen leaves
@upgrade("regen_leaves", glam=1.0,
         desc="角色腳下一圈綠光環慢慢呼吸、往上透出柔和光柱，小綠葉、綠色十字和發亮的光點一顆顆從地上冒出來往上飄，可以一直循環當作持續回血的狀態。")
def regen_leaves(c, t, st, old):
    gy = -c.ar * 0.72
    br = 0.5 + 0.5 * math.sin(t * TAU)
    img = c.blank()
    col = smooth(0.42, 0.05, np.abs(c.X)) * smooth(gy - 0.05, gy + 0.1, c.Y) * smooth(gy + 1.45, gy + 0.3, c.Y)
    img = add(img, layer(hexc("#7aff9a"), col * (0.16 + 0.08 * br)), 1.0)
    img = add(img, shock(c, 0, gy, 0.52 + 0.03 * br, 0.018, ("#ffffff", "#c8ffd0", "#4adf6a", "#1a7a3a"), sy=0.22, a=0.85, sig=5), 1.0)
    img = add(img, shock(c, 0, gy, 0.3 + 0.25 * ((t * 2) % 1), 0.012, ("#e8ffe8", "#9affb0", "#3ac85a"), sy=0.22,
                         a=0.6 * (1 - (t * 2) % 1), sig=4), 1.0)
    img = over(img, aura(old(c, t, st), c, "#6aff8a", sig=5, k=1.0, a=0.7))
    pts = []
    rng = np.random.default_rng(c.seed + 3)
    for i in range(16):
        p = _cyc(i, 16, t, 1.0)
        x0 = rng.uniform(-0.4, 0.4)
        a = smooth(0, 0.12, p) * (1 - smooth(0.6, 1.0, p))
        if a > 0.02:
            pts.append((x0 + 0.05 * math.sin(p * TAU * 1.5 + i), gy + 0.05 + p * 1.35, 0.008 + 0.006 * (i % 3) * a))
    light_dots(img, c, pts, "#8aff9a", "#ffffff", a=0.9)
    return img


# ===================================================================== haste wind
@upgrade("haste_wind", glam=1.0,
         desc="角色身邊一條條發亮的青綠色速度線一直往後掠過，腳邊兩圈風環捲著光點旋轉，背後拖出淡淡的殘影帶，一直循環表示移動速度提升。")
def haste_wind(c, t, st, old):
    gy = -c.ar * 0.72
    img = aura(old(c, t, st), c, "#4affc0", sig=4, k=1.0, a=0.6)
    rng = np.random.default_rng(c.seed + 5)
    for i in range(9):
        p = _cyc(i, 9, t, 2)
        y = gy + 0.15 + rng.uniform(0, 1.0)
        x = 0.85 - p * 2.0
        L = rng.uniform(0.25, 0.45)
        a = smooth(0, 0.12, p) * (1 - smooth(0.65, 1.0, p))
        if a > 0.02:
            img = add(img, comet(c, x, y, x + L, y, 0.012, ("#ffffff", "#c8fff0", "#3ae8b0", "#1a8a6a"), sig=3, a=a), 1.0)
    for k, (R, sp) in enumerate(((0.45, 1), (0.3, -1))):
        A = np.arctan2((c.Y - gy - 0.04) / 0.2, c.X)
        Rr = np.hypot(c.X, (c.Y - gy - 0.04) / 0.2)
        sw = (0.5 + 0.5 * np.sin(A * 2 - sp * t * TAU * 2)) ** 3
        m = smooth(0.03, 0.0, np.abs(Rr - R)) * sw
        img = add(img, hot(c, m, ("#ffffff", "#c8fff0", "#3ae8b0", "#1a7a6a"), sig=4, a=0.9), 1.0)
        for j in range(3):
            aa = sp * t * TAU * 2 + j * TAU / 3 + k
            img = add(img, glint(c, math.cos(aa) * R, gy + 0.04 + math.sin(aa) * R * 0.2, 0.06, "#e8fff8",
                                 a=0.7 * (0.5 + 0.5 * math.sin(aa)), rot=0.4), 1.0)
    return img


# ================================================================== cleanse wave
@upgrade("cleanse_wave", glam=1.1,
         desc="角色身上黏著的紫黑色污漬被一道由下往上、發亮的清澈水光沖走，污漬碎成小點散掉，最後兩圈水藍色光環往外擴散、放出光芒和小亮星。")
def cleanse_wave(c, t, st, old):
    gy = -c.ar * 0.78
    img = old(c, t, st)
    lvl = gy + 1.5 * ease_out(smooth(0.15, 0.6, t), 2)
    if 0.15 < t < 0.65:
        band = smooth(0.035, 0.0, np.abs(c.Y - lvl)) * smooth(0.5, 0.3, np.abs(c.X))
        img = add(img, hot(c, band, ("#ffffff", "#d8f8ff", "#5ad0ff", "#1a6aa8"), sig=7, a=1.0), 1.0)
        img = add(img, layer(hexc("#8ae8ff"), smooth(lvl - 0.6, lvl, c.Y) * (c.Y < lvl) * smooth(0.45, 0.2, np.abs(c.X)) * 0.18), 1.0)
        rng = np.random.default_rng(c.seed + 4)
        pts = [(rng.uniform(-0.35, 0.35), lvl - rng.uniform(0, 0.4), rng.uniform(0.006, 0.014)) for _ in range(12)]
        light_dots(img, c, pts, "#7ae0ff", "#ffffff", a=0.9)
    if t > 0.58:
        q = (t - 0.58) / 0.42
        for k in range(2):
            qq = q - k * 0.15
            if 0 < qq < 1:
                img = add(img, shock(c, 0, gy + 0.6, 0.15 + 0.8 * ease_out(qq, 2), 0.02, ("#ffffff", "#c8f4ff", "#4ac8ff", "#1a5a9a"),
                                     a=(1 - qq) ** 1.2, sig=6), 1.0)
        img = add(img, rays(c, 0, gy + 0.6, 9, 0.15, 0.4 + 0.5 * q, 10, c.seed, q, "#d8f8ff", a=0.6 * (1 - q)), 1.0)
        if q < 0.25:
            img = add(img, glint(c, 0, gy + 0.6, 0.45, "#e8fbff", a=1 - q / 0.25), 1.0)
    return img


# ===================================================================== bubble pop
@upgrade("bubble_pop", glam=1.0,
         desc="幾顆發著淡光的透明泡泡從下面冒出來搖搖晃晃往上飄，表面有彩虹反光，飄到上面一顆顆啵一聲閃光破掉，噴出亮晶晶的小水滴。")
def bubble_pop(c, t, st, old):
    img = aura(old(c, t, st), c, "#8ad8ff", sig=6, k=1.4, a=0.8)
    bot = -c.ar * 0.9
    for x0, d0, r, ph, life in st["b"]:
        u = (t - d0) / life
        if 1 <= u < 1.35:
            q = (u - 1) / 0.35
            x = x0 + 0.06 * math.sin(8 + ph)
            y = bot + r + (c.ar * 1.55) * (0.7 + 0.3 * r / 0.15)
            img = add(img, shock(c, x, y, r * (1 + 0.9 * ease_out(q, 2)), 0.01, ("#ffffff", "#e0f4ff", "#7ad0ff"), a=(1 - q) ** 1.3, sig=3), 1.0)
            if q < 0.4:
                img = add(img, glint(c, x, y, r * 1.6, "#ffffff", a=1 - q / 0.4, rot=ph), 1.0)
            pts = [(x + math.cos(ph + k * 1.1) * r * (1 + 1.4 * q), y + math.sin(ph + k * 1.1) * r * (1 + 1.4 * q) - 0.2 * q * q,
                    0.008 * (1 - q) + 0.002) for k in range(7)]
            light_dots(img, c, pts, "#9fdcff", "#ffffff", a=1 - q)
    return img


# ====================================================================== vine whip
@upgrade("vine_whip", glam=0.9,
         desc="一條帶刺、泛著綠光的藤蔓從左邊長出來，往右甩一鞭，末端炸開亮綠色衝擊環、光芒和一圈葉片，然後縮回去，左邊對準手或地面。")
def vine_whip(c, t, st, old):
    img = aura(old(c, t, st), c, "#7aff5a", sig=5, k=1.0, a=0.55)
    hit = np.clip((t - 0.43) / 0.4, 0, 1)
    if 0 < hit < 1 and "tip" in st:
        hx, hy = st["tip"]
        img = add(img, shock(c, hx, hy, 0.06 + 0.36 * ease_out(hit, 2), 0.02, ("#ffffff", "#eaffb0", "#7ae04a", "#2a7a1a"), sy=0.8,
                             a=(1 - hit) ** 1.1, sig=5), 1.0)
        img = add(img, rays(c, hx, hy, 8, 0.03, 0.2 + 0.25 * hit, 12, c.seed, hit, "#f0ffc8", a=0.8 * (1 - hit)), 1.0)
        if hit < 0.3:
            img = add(img, glint(c, hx, hy, 0.3, "#f4ffe0", a=1 - hit / 0.3, rot=0.3), 1.0)
            img = add(img, hot(c, smooth(0.07, 0.0, np.hypot(c.X - hx, c.Y - hy)), ("#ffffff", "#eaffb0", "#8ae04a"), sig=6,
                               a=1 - hit / 0.3), 1.0)
        if "sp" not in st:
            st["sp"] = Particles(np.random.default_rng(c.seed), 18, origin=(hx, hy), speed=(0.8, 1.8), size=(0.006, 0.012),
                                 life=(0.4, 0.8), drag=2.5)
        draw_sparks(img, c, st["sp"], hit * 0.4 * 30 / 12, hexc("#b0ff6a") * 1.2, "#ffffff", tail=0.05)
    return img


# ====================================================================== dark burst
@upgrade("dark_burst", glam=1.1,
         desc="黑紫色荊棘從地面向外刺出，中心先炸一團紫色強光和衝擊環，荊棘泛著紫光，暗煙裡飄出紫色火星，最後枯萎散去。")
def dark_burst(c, t, st, old):
    img = old(c, t, st)
    img = aura(img, c, "#a040ff", sig=6, k=0.9, a=0.6 * (1 - smooth(0.5, 0.95, t)))
    if t < 0.35:
        k = t / 0.35
        img = add(img, hot(c, smooth(0.18 * (1 - k) + 0.03, 0.0, c.R), ("#ffffff", "#f0b0ff", "#a033ff", "#3a0a6a"), sig=8,
                           a=(1 - k) ** 1.5), 1.0)
        img = add(img, shock(c, 0, 0, 0.1 + 0.85 * ease_out(k, 2), 0.025, ("#ffe0ff", "#d07aff", "#7a1ad0", "#2a0a4a"),
                             a=(1 - k), sig=6), 1.0)
        img = add(img, rays(c, 0, 0, 9, 0.08, 0.5 + 0.4 * k, 12, c.seed, k, "#e8a8ff", a=0.7 * (1 - k)), 1.0)
    if t < 0.1:
        img = add(img, glint(c, 0, 0, 0.55, "#f4d8ff", a=1 - t / 0.1, rot=0.2), 1.0)
    if "em" not in st:
        st["em"] = Particles(np.random.default_rng(c.seed + 1), 30, speed=(0.4, 1.0), size=(0.006, 0.013), life=(0.5, 0.9),
                             delay=(0.05, 0.4), drag=1.5, grav=(0, 0.5), spread_r=0.3)
    draw_sparks(img, c, st["em"], t, hexc("#c060ff") * 1.3, "#ffe8ff", tail=0.04)
    return img


# ================================================================== round 8
from core import toon, ease_in  # noqa: E402
from effects_elements import FIRE  # noqa: E402
from effects_more import GHOST  # noqa: E402

FIRE_HOT = ("#ffffff", "#ffe08a", "#ff6a1a", "#8a1a0a")


@fx("meteor_shower", "流星雨", "fire", frames=44, fps=30, w=320, h=384, seed=1004,
    tags=("火", "隕石", "範圍", "大招", "落下"),
    desc="五顆拖著長長火尾的燃燒隕石從左上斜斜砸下，一顆接一顆在地面炸出火球、衝擊環和火星，地面留下發紅的焦痕，適合範圍型大招。",
    anchor=(0.5, 0.8), glam=1.1)
def meteor_shower(c, t, st):
    gy = -c.ar * 0.6
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(x, r.uniform(-0.03, 0.03) + i * 0.1, r.uniform(0.07, 0.1))
                   for i, x in enumerate(r.permutation([-0.55, -0.27, 0.0, 0.27, 0.55]))]
        st["d"] = [Particles(np.random.default_rng(c.seed + i), 22, origin=(0, 0), speed=(0.9, 2.0),
                             angle=(0.25, math.pi - 0.25), size=(0.006, 0.014), life=(0.4, 0.8), drag=1.6,
                             grav=(0, -2.6)) for i in range(5)]
    img = c.blank()
    dx, dy = 0.5, -1.0
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    scorch = np.zeros_like(c.X)
    fall = 0.26
    for i, (x, t0, sz) in enumerate(st["m"]):
        b = (t - t0 - fall) / 0.45
        if b > 0:
            gx = np.hypot(c.X - x, (c.Y - gy) * 3.2)
            scorch = np.maximum(scorch, smooth(0.22, 0.0, gx) * (1 - smooth(0.6, 1.0, t)))
    img = add(img, layer(hexc("#ff5a1a"), scorch * 0.5), 1.0)
    for i, (x, t0, sz) in enumerate(st["m"]):
        q = (t - t0) / fall
        if 0 < q < 1:
            dist = (1 - q) * 2.4
            mx, my = x - dx * dist, gy - dy * dist
            L = 0.55 + 0.2 * q
            img = add(img, comet(c, mx, my, mx - dx * L * 1.4, my - dy * L * 1.4, sz * 1.9, ("#ffd07a", "#ff7a2a", "#c8261d", "#5a0a14"),
                                 sig=8, a=0.55), 1.0)
            img = add(img, comet(c, mx, my, mx - dx * L, my - dy * L, sz, FIRE_HOT, sig=5, a=1.0), 1.0)
            splat(img, c, mx, my, sz * 0.55, hexc("#5a2a1a"), 0.9, soft=0.3, core=hexc("#ffcf6a"))
        b = (t - t0 - fall) / 0.45
        if 0 <= b < 1:
            gx = np.hypot(c.X - x, (c.Y - gy) * 2.6)
            e = ease_out(b, 2)
            fb = (1 - gx / (0.42 * e + 0.12)) + (c.noise(5.0, i, b, 9) - 0.5) * 0.6 - b * 1.3
            img = over(img, toon(fb, FIRE))
            img = add(img, shock(c, x, gy, 0.06 + 0.42 * e, 0.018, FIRE_HOT, sy=0.35, a=(1 - b) ** 1.2, sig=5), 1.0)
            if b < 0.35:
                k = b / 0.35
                img = add(img, hot(c, smooth(0.13 * (1 - k) + 0.03, 0.0, np.hypot(c.X - x, (c.Y - gy - 0.05) * 1.4)), FIRE_HOT,
                                   sig=9, a=1 - k), 1.0)
                img = add(img, rays(c, x, gy + 0.05, 7, 0.04, 0.35 + 0.2 * k, 12, c.seed + i, k, "#fff0c0", a=0.8 * (1 - k)), 1.0)
                img = add(img, glint(c, x, gy + 0.05, 0.3, "#fff4d8", a=1 - k, rot=0.2 + i), 1.0)
            P = st["d"][i]
            P.x0[:] = x
            P.y0[:] = gy
            draw_sparks(img, c, P, b * 0.9, hexc("#ff8a2a") * 1.3, "#fff2c0", tail=0.05)
    return img


@upgrade("xp_orbs", glam=1.1,
         desc="打倒敵人後周圍噴出一把發亮的綠色經驗光球，停一下後全部拖著光尾、繞著弧線被吸向中心，吸到時中心爆出綠光、衝擊環和光芒，適合拿經驗或吸收能量。")
def xp_orbs(c, t, st, old):
    img = aura(old(c, t, st), c, "#5aff7a", sig=6, k=1.6, a=0.8)
    for a0, d0, dl, s, sg in st["o"]:
        q1 = np.clip(t / 0.25, 0, 1)
        q2 = np.clip((t - 0.35 - dl) / 0.3, 0, 1)
        if 0 < q2 < 1:
            d = d0 * ease_out(q1, 2) * (1 - ease_in(q2, 2))
            a = a0 + sg * 1.6 * q2
            x, y = math.cos(a) * d, math.sin(a) * d
            a2 = a0 + sg * 1.6 * max(0, q2 - 0.18)
            d2 = d0 * (1 - ease_in(max(0, q2 - 0.18), 2))
            img = add(img, comet(c, x, y, math.cos(a2) * d2, math.sin(a2) * d2, s * 0.8, ("#ffffff", "#c8ffb0", "#3ae85a", "#1a7a2a"),
                                 sig=3, a=0.9), 1.0)
    tt = np.clip((t - 0.6) / 0.35, 0, 1)
    if 0 < tt < 1:
        img = add(img, shock(c, 0, 0, 0.1 + 0.6 * ease_out(tt, 2), 0.02, ("#ffffff", "#c8ffb0", "#3ae85a", "#1a6a2a"), a=1 - tt, sig=6), 1.0)
        img = add(img, rays(c, 0, 0, 10, 0.05, 0.3 + 0.4 * tt, 12, c.seed, tt, "#e0ffd0", a=0.8 * (1 - tt)), 1.0)
        img = add(img, hot(c, smooth(0.12 * (1 - tt) + 0.02, 0.0, c.R), ("#ffffff", "#d8ffc8", "#5aff7a"), sig=8, a=(1 - tt) ** 1.5), 1.0)
        if tt < 0.3:
            img = add(img, glint(c, 0, 0, 0.45, "#f0ffe8", a=1 - tt / 0.3, rot=0.3), 1.0)
    return img


@upgrade("ground_crack", glam=1.0,
         desc="中心一震，地面一路裂開，裂縫裡透出發亮的熔岩光並噴出火星和塵土，邊緣翹起碎石後慢慢冷卻。")
def ground_crack(c, t, st, old):
    img = old(c, t, st)
    cool = smooth(0.5, 1.0, t)
    img = aura(img, c, "#ff6a1a", sig=7, k=0.8, a=0.7 * (1 - cool))
    if t < 0.3:
        k = t / 0.3
        img = add(img, shock(c, 0, 0, 0.08 + 0.75 * ease_out(k, 2), 0.03, ("#fff0d0", "#ffb070", "#c8502a", "#4a1a0a"), a=(1 - k) * 0.8, sig=6), 1.0)
        img = add(img, hot(c, smooth(0.12 * (1 - k) + 0.02, 0.0, c.R), FIRE_HOT, sig=8, a=(1 - k) ** 1.4), 1.0)
    if t < 0.1:
        img = add(img, glint(c, 0, 0, 0.45, "#fff0d0", a=1 - t / 0.1, rot=0.3), 1.0)
    if "em" not in st:
        r = np.random.default_rng(c.seed + 2)
        pts = [p[j] for p in st["cr"] for j in range(1, len(p), 2)]
        o = [pts[k] for k in r.integers(0, len(pts), 26)]
        st["em"] = [(float(x), float(y), r.uniform(0.1, 0.5), r.uniform(0.25, 0.6), r.uniform(0.005, 0.011)) for x, y in o]
    pts = []
    for x, y, d0, L, s in st["em"]:
        q = (t - d0) / L
        if 0 < q < 1:
            pts.append((x + 0.04 * math.sin(q * 7 + x * 9), y + 0.35 * q, s * (1 - q * 0.6)))
    light_dots(img, c, pts, "#ff8a2a", "#fff0c0", a=0.9 * (1 - cool * 0.5))
    return img


@upgrade("shadow_claw", glam=1.2,
         desc="三道帶紫色強光的爪痕由右上往左下快速抓過，爪尖拖著發亮的紫光，抓過的地方爆出紫色火花和光芒，留下一點黑霧散開。")
def shadow_claw(c, t, st, old):
    img = old(c, t, st)
    m = smooth(0.15, 0.6, img[..., :3].max(axis=2)) * img[..., 3]
    img = add(img, hot(c, m, ("#ffffff", "#f0c0ff", "#b03cff", "#3a0a6a"), sig=6, a=1 - smooth(0.4, 0.8, t)), 1.0)
    img = aura(img, c, "#9a2aff", sig=8, k=0.9, a=0.6 * (1 - smooth(0.5, 0.9, t)))
    k = (t - 0.12) / 0.4
    if 0 < k < 1:
        img = add(img, rays(c, 0.03, -0.02, 8, 0.05, 0.35 + 0.3 * k, 12, c.seed, k, "#ecc0ff", a=0.7 * (1 - k)), 1.0)
        img = add(img, shock(c, 0.03, -0.02, 0.08 + 0.4 * ease_out(k, 2), 0.015, ("#ffffff", "#e0a0ff", "#8a2ad0"), a=(1 - k) * 0.8, sig=4), 1.0)
        if k < 0.3:
            img = add(img, glint(c, 0.03, -0.02, 0.4, "#f4e0ff", a=1 - k / 0.3, rot=0.6), 1.0)
    return img


@upgrade("lotus_bloom", glam=0.9,
         desc="地上一朵粉白色的蓮花從花苞一層層打開，腳下浮出金色光環，中間升起一道柔和金色光柱、放出光芒和光點，最後花瓣慢慢合起淡掉，適合治療或淨化。")
def lotus_bloom(c, t, st, old):
    gy = -c.ar * 0.56
    op = ease_out(np.clip(t / 0.4, 0, 1), 2) * (1 - ease_in(np.clip((t - 0.75) / 0.25, 0, 1), 2))
    img = c.blank()
    img = add(img, shock(c, 0, gy, 0.15 + 0.4 * op, 0.016, ("#ffffff", "#fff0b0", "#ffb84a", "#8a5a1a"), sy=0.25, a=op, sig=5), 1.0)
    img = add(img, shock(c, 0, gy, 0.35 + 0.4 * op, 0.01, ("#fff8e0", "#ffd8a0", "#ff9ac0"), sy=0.25, a=op * 0.6, sig=4), 1.0)
    img = over(img, aura(old(c, t, st), c, "#ffb0d0", sig=6, k=0.6, a=0.4 * op))
    rise = np.clip((t - 0.3) / 0.6, 0, 1)
    if rise > 0:
        s = math.sin(math.pi * rise)
        beam = smooth(0.12, 0.0, np.abs(c.X)) * smooth(gy, gy + 0.1, c.Y) * smooth(gy + 1.3, gy + 0.2, c.Y)
        img = add(img, hot(c, beam * 0.7, ("#fff8e0", "#ffe8a0", "#ffc84a", "#8a5a1a"), sig=6, a=0.5 * s, hdr=1.0), 1.0)
        img = add(img, rays(c, 0, gy + 0.15, 10, 0.12, 0.5 + 0.2 * rise, 10, c.seed, rise, "#fff0c0", a=0.3 * s, hdr=1.0), 1.0)
        img = add(img, glint(c, 0, gy + 0.3, 0.22 * s + 0.01, "#fff8e8", a=0.6 * s, rot=0.4 + rise, hdr=1.1), 1.0)
    return img


@fx("soul_rise", "靈魂升天", "dark", frames=40, fps=30, w=256, h=320, seed=806,
    tags=("靈魂", "陣亡", "幽靈", "消失"),
    desc="地上冒出一團暗紫煙和一圈淡藍光，一個發著冷光的半透明幽靈搖搖晃晃往上飄，身後拖著光尾和光點，越飄越淡，適合角色倒下或召喚幽靈。",
    anchor=(0.5, 0.85), glam=1.1)
def soul_rise(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.8
    img = c.blank()
    pa = smooth(0.0, 0.15, t) * (1 - smooth(0.4, 0.8, t))
    n = c.warp_noise(2.0, 0, t * 0.6, 0.6, 3)
    d = 1 - np.hypot(X / 0.55, (Y - gy) / 0.17) + (n - 0.5) * 0.8
    img = over(img, toon(d * pa, [(0.02, "#2c1838"), (0.25, "#5a2f73"), (0.5, "#8a5aa8")]))
    img = add(img, shock(c, 0, gy, 0.2 + 0.4 * ease_out(min(1, t / 0.5), 2), 0.016, ("#ffffff", "#c8f4ff", "#6ab8ff", "#2a3a8a"),
                         sy=0.3, a=pa, sig=5), 1.0)
    a = smooth(0.05, 0.95, t)
    y = gy + 0.32 + a * 1.25 * c.ar
    x = 0.12 * math.sin(TAU * t * 1.5)
    al = smooth(0.05, 0.2, t) * (1 - smooth(0.6, 1.0, t))
    col = smooth(0.25, 0.0, np.abs(X)) * smooth(gy, gy + 0.2, Y) * smooth(y + 0.3, y - 0.2, Y)
    img = add(img, layer(hexc("#9ad8ff"), col * 0.25 * al), 1.0)
    y2 = y - 0.35
    x2 = 0.12 * math.sin(TAU * (t - 0.08) * 1.5)
    img = add(img, comet(c, x, y - 0.1, x2, y2 - 0.25, 0.11, ("#e8fbff", "#a8e0ff", "#5a7ad8", "#2a2a6a"), sig=7, a=0.6 * al), 1.0)
    img = add(img, hot(c, smooth(0.3, 0.0, np.hypot(X - x, Y - y)), ("#ffffff", "#d8f6ff", "#6ab8ff", "#2a3a8a"), sig=10, a=0.35 * al), 1.0)
    cv = Canvas(c)
    wob = [(px + 0.06 * math.sin(TAU * t * 3 + py * 3) * (py < -0.4), py) for px, py in GHOST]
    cv.sprite(wob, x, y, 0.42, ang=0.12 * math.sin(TAU * t * 1.5 + 1), fill="#e6fbff", line="#5a8fb8", hi="#ffffff",
              alpha=al * 0.92, lw=0.07)
    for ex in (-0.22, 0.22):
        cv.ellipse(x + ex * 0.42, y + 0.12, 0.04, fill="#2b3a5a", alpha=al)
    if "w" not in st:
        r = np.random.default_rng(c.seed)
        st["w"] = [(r.uniform(-0.35, 0.35), r.uniform(0.1, 0.7), r.uniform(0.008, 0.016)) for _ in range(18)]
    img = over(img, cv.layer())
    pts = []
    for wx, t0, sz in st["w"]:
        b = (t - t0) / 0.4
        if 0 < b < 1:
            pts.append((wx + 0.05 * math.sin(b * 8), gy + 0.1 + b * 0.9, sz * (1 - b) + 0.004))
    light_dots(img, c, pts, "#a8c8ff", "#ffffff", a=0.9)
    if t < 0.12:
        img = add(img, glint(c, 0, gy + 0.1, 0.35, "#e8f4ff", a=1 - t / 0.12), 1.0)
    return img


# ================================================================== round 9
def glow_up(c, img, cols, sig=5, a=1.0, lo=0.35, hi=0.8):
    """Make the bright strokes of a layer read as light: hot core + coloured halo on its brightest parts."""
    m = smooth(lo, hi, img[..., :3].max(axis=2) / np.maximum(img[..., 3], 1e-3)) * img[..., 3]
    return add(img, hot(c, m, cols, sig=sig, a=a), 1.0)


@upgrade("web_shot", glam=1.0,
         desc="一團發著紫光的蛛絲射出去攤開成一張大網，絲線帶著冷光、交叉點閃著小亮點，最後慢慢淡掉，適合定身、減速或纏住目標。")
def web_shot(c, t, st, old):
    img = old(c, t, st)
    fade = 1 - smooth(0.7, 1.0, t)
    img = glow_up(c, img, ("#ffffff", "#ecdcff", "#a070ff", "#3a1a6a"), sig=4, a=0.8 * fade)
    img = aura(img, c, "#b48aff", sig=6, k=0.7, a=0.6 * fade)
    if 0.25 < t < 0.75:
        rng = np.random.default_rng(c.seed + int(t * 40))
        for k in range(5):
            a0, r0 = rng.uniform(0, TAU), rng.uniform(0.1, 0.55)
            img = add(img, glint(c, math.cos(a0) * r0, math.sin(a0) * r0, 0.07, "#f4ecff", a=0.8, rot=a0), 1.0)
    if t < 0.12:
        img = add(img, glint(c, 0, 0, 0.35, "#f4ecff", a=1 - t / 0.12), 1.0)
    return img


@upgrade("holo_scan", glam=1.1,
         desc="一個發亮的綠色全息掃描框鎖住目標，掃描光帶上下來回掃，邊角閃著光點和讀取數字，最後閃一下確認，適合科幻偵測、鎖定或分析。")
def holo_scan(c, t, st, old):
    img = old(c, t, st)
    img = glow_up(c, img, ("#e8fff4", "#9affd8", "#2ae8a0", "#0a5a3a"), sig=4, a=0.35, lo=0.55, hi=0.95)
    img = aura(img, c, "#3affb0", sig=6, k=0.7, a=0.45)
    return img


@upgrade("ink_slash", glam=0.9,
         desc="一筆黑色水墨刀痕劃過，墨跡邊緣透出朱紅和金色的光，濺出墨點和火星，最後墨色化開淡掉；深色背景上也看得清楚。")
def ink_slash(c, t, st, old):
    img = old(c, t, st)
    fade = 1 - smooth(0.55, 0.95, t)
    edge = np.clip(blur(img[..., 3], 3) - img[..., 3] * 0.6, 0, 1)
    img = over(layer(hexc("#ff4a2a"), np.clip(edge * 1.8, 0, 1) * 0.8 * fade), img)
    img = aura(img, c, "#ffb04a", sig=8, k=0.5, a=0.5 * fade)
    if "em" not in st:
        st["em"] = Particles(np.random.default_rng(c.seed + 3), 22, speed=(0.5, 1.4), size=(0.005, 0.011), life=(0.3, 0.7),
                             delay=(0.05, 0.3), drag=2.0, spread_r=0.45)
    draw_sparks(img, c, st["em"], t, hexc("#ff8a3a") * 1.3, "#fff0c0", tail=0.04)
    return img


@upgrade("spirit_wisps", glam=1.1,
         desc="幾團藍白色的鬼火在空中飄來飄去，發著冷光、拖出淡淡光尾，偶爾閃一下，可以一直循環，適合墓地、靈體或東方氣氛。")
def spirit_wisps(c, t, st, old):
    img = old(c, t, st)
    img = glow_up(c, img, ("#ffffff", "#d8f4ff", "#5ab8ff", "#1a3a8a"), sig=6, a=0.4, lo=0.6, hi=0.95)
    return aura(img, c, "#6ac8ff", sig=9, k=0.7, a=0.5)


@upgrade("water_ripple", glam=1.0,
         desc="一圈圈往外擴散、波峰發亮的水波，水面有流動的光紋和一閃一閃的反光點，中心偶爾滴下一滴水；地面積水或治療泉水可用，無縫循環。")
def water_ripple(c, t, st, old):
    img = old(c, t, st)
    for i in range(3):
        q = (t + i / 3) % 1
        img = add(img, shock(c, 0, 0, 0.1 + 0.68 * q, 0.012 * (1 - q) + 0.004, ("#ffffff", "#c8f4ff", "#3aa8ff", "#0a3a7a"),
                             a=math.sin(math.pi * q) * 0.75, sig=4), 1.0)
    rng = np.random.default_rng(c.seed * 31 + int(round(t * 32)) % 32)
    for k in range(4):
        a0, r0 = rng.uniform(0, TAU), rng.uniform(0.1, 0.7)
        img = add(img, glint(c, math.cos(a0) * r0, math.sin(a0) * r0, 0.05 + 0.04 * rng.random(), "#e8fbff", a=0.7, rot=0.4), 1.0)
    d = (t * 3) % 1
    if d < 0.25:
        img = add(img, hot(c, smooth(0.05 * (1 - d / 0.25) + 0.01, 0.0, c.R), ("#ffffff", "#d8f8ff", "#5ac8ff"), sig=5, a=1 - d / 0.25), 1.0)
    return img


# ================================================================== round 10: light pass on effects that only lacked glow
# (id, aura colour, glow_up colours or None, aura strength, extra desc tail or None)
_LIGHT = [
    ("shadow_tendrils", "#a040ff", ("#ffffff", "#f0c0ff", "#a033ff", "#2a0a4a"), 0.7),
    ("poison_bubbles", "#7aff3a", None, 0.5),
    ("bamboo_slash", "#5aff8a", ("#ffffff", "#e0ffe0", "#4ae06a", "#0a4a1a"), 0.6),
    ("flying_swords", "#8ad0ff", ("#ffffff", "#e0f4ff", "#6ab8ff", "#1a3a7a"), 0.6),
    ("sword_qi", "#7ad8ff", None, 0.6),
    ("bat_swarm", "#b06aff", None, 0.45),
    ("confusion_swirl", "#ffd06a", None, 0.5),
    ("star_dash", "#ffe08a", None, 0.5),
    ("stun_stars", "#ffe08a", None, 0.55),
    ("leaf_whirl", "#9aff7a", None, 0.45),
    ("coin_rain", "#ffd04a", None, 0.5),
    ("confetti_burst", "#ffffff", None, 0.35),
]


def _light_pass(eid, col, cols, k):
    @upgrade(eid)
    def _fn(c, t, st, old):
        img = old(c, t, st)
        if cols:
            img = glow_up(c, img, cols, sig=4, a=0.45, lo=0.55, hi=0.95)
        return aura(img, c, col, sig=6, k=0.8, a=k)
    return _fn


for _e in _LIGHT:
    _light_pass(*_e)


# ================================================================== round 11
@upgrade("golden_bell", glam=1.1,
         desc="一口半透明的金色大鐘罩從天而降罩住角色，鐘身發著金光、刻紋閃亮，落地時噹一聲震出金色光環和光芒，最後慢慢淡掉；適合金鐘罩、護體或無敵。")
def golden_bell(c, t, st, old):
    img = old(c, t, st)
    fade = 1 - smooth(0.8, 1.0, t)
    img = glow_up(c, img, ("#ffffff", "#fff0b0", "#ffc030", "#6a4a0a"), sig=5, a=0.6 * fade, lo=0.45)
    img = aura(img, c, "#ffd050", sig=8, k=0.8, a=0.55 * fade)
    for k, t0 in enumerate((0.22, 0.42)):
        q = (t - t0) / 0.45
        if 0 < q < 1:
            img = add(img, shock(c, 0, -c.ar * 0.55, 0.2 + 0.75 * ease_out(q, 2), 0.016, ("#ffffff", "#fff0b0", "#ffb020", "#6a4a0a"),
                                 sy=0.32, a=(1 - q) ** 1.2, sig=5), 1.0)
    q = (t - 0.22) / 0.35
    if 0 < q < 1:
        img = add(img, rays(c, 0, 0.0, 12, 0.3, 0.75 + 0.2 * q, 12, c.seed, q, "#fff0c0", a=0.4 * (1 - q), hdr=1.1), 1.0)
    return img
