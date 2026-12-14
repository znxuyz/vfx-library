"""Fourteenth batch: pets and summons.

egg hatch, paw prints, evolve cocoon, bubble pop, music notes (loop),
rainbow arc, love hearts (loop), star dash trail.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, toon, bloom, ease_out, ease_in, splat
from fxkit import flash, Particles, draw_sparks, ring, stroke_mask, energy, radial_rays
from registry import fx
from sprites import Canvas


def _egg_pts(k=40, top=1.0, bot=0.8):
    pts = []
    for i in range(k):
        a = TAU * i / k
        y = math.sin(a)
        x = math.cos(a) * 0.74 * (1 - 0.12 * y)
        pts.append((x, y * (top if y > 0 else bot)))
    return pts


EGG = _egg_pts()


# ==================================================================== egg hatch
@fx("egg_hatch", "孵蛋", "pet", frames=48, fps=30, w=256, h=320, seed=1601,
    tags=("寵物", "孵化", "出場", "驚喜"),
    desc="一顆帶花紋的蛋左右搖晃，表面裂出鋸齒裂痕，上半殼彈飛，中間爆出一圈暖光和星星，適合寵物孵化或開箱。",
    anchor=(0.5, 0.88))
def egg_hatch(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.78
    ex, ey, es = 0.0, gy + 0.42, 0.4
    shake = math.sin(t * 70) * 0.18 * smooth(0.05, 0.2, t) * (1 - smooth(0.42, 0.5, t))
    crack = smooth(0.18, 0.48, t)
    pop = (t - 0.5) / 0.5
    cv = Canvas(c)
    cv.ellipse(0, gy + 0.03, 0.3, fill="#000000", alpha=0.18, sy=0.18)
    if pop < 0:
        cv.sprite(EGG, ex, ey, es, ang=shake, fill="#fff4dc", line="#8a5a2a", hi="#ffffff", lw=0.06)
        for dx, dy, r in ((-0.12, 0.05, 0.07), (0.14, -0.12, 0.06), (0.02, 0.22, 0.05)):
            cs, sn = math.cos(shake), math.sin(shake)
            cv.ellipse(ex + dx * cs - dy * sn, ey + dx * sn + dy * cs, r, fill="#7ad0ff", alpha=0.9)
        img = over(img, cv.layer())
        if crack > 0:
            n = max(2, int(8 * crack))
            xs = np.linspace(-0.27, 0.27, 9)[:n + 1]
            pts = [(x, ey + 0.06 + (0.05 if i % 2 else -0.04)) for i, x in enumerate(xs)]
            cv2 = Canvas(c)
            cv2.polyline(pts, 0.018, "#5a3410")
            img = over(img, cv2.layer())
            img = over(img, flash(c, 0.35 * crack, "#ffe6a0", a=0.25 * crack, cx=ex, cy=ey))
    else:
        # bottom shell stays, top flies up and spins away
        bot = [(x, y) for x, y in EGG if y < 0.12] + [(0.7, 0.12), (0.45, 0.2), (0.2, 0.08), (-0.05, 0.2),
                                                       (-0.3, 0.08), (-0.55, 0.2), (-0.7, 0.12)]
        topp = [(x, y) for x, y in EGG if y >= 0.12]
        topp = [(0.7, 0.12)] + topp + [(-0.7, 0.12), (-0.55, 0.2), (-0.3, 0.08), (-0.05, 0.2), (0.2, 0.08),
                                       (0.45, 0.2)]
        fl = ease_out(min(pop / 0.5, 1), 2)
        fade = 1 - smooth(0.6, 1.0, pop)
        img = over(img, layer(hexc("#ffe08a"), smooth(0.9 * fl, 0, np.hypot(c.X - ex, c.Y - ey)) * 0.5 * fade))
        img = over(img, layer(hexc("#fff2c0"), radial_rays(c, 9, 8, seed=c.seed) *
                              smooth(0.8 * fl, 0.1, np.hypot(c.X - ex, c.Y - ey - 0.1)) * 0.8 * fade))
        cv.sprite(bot, ex, ey, es, fill="#fff4dc", line="#8a5a2a", lw=0.06, alpha=fade ** 0.3)
        cv.sprite(topp, ex + 0.3 * fl, ey + 0.55 * fl - 0.4 * fl * fl, es, ang=-2.0 * fl,
                  fill="#fff4dc", line="#8a5a2a", lw=0.06, alpha=fade)
        rng = np.random.default_rng(c.seed)
        for i in range(9):
            a = math.pi * (0.15 + 0.7 * i / 8) + rng.uniform(-0.1, 0.1)
            d = 0.15 + 0.5 * fl * rng.uniform(0.7, 1.1)
            cv.sprite("star5", ex + math.cos(a) * d, ey + 0.1 + math.sin(a) * d, 0.05 * (1 - 0.4 * fl),
                      ang=fl * 3 + i, fill="#ffd84a", line="#a86a00", hi="#fff6c0", alpha=fade)
        img = over(img, cv.layer())
        img = over(img, layer(hexc("#ffffff"), ring(c, 0.1 + 0.5 * fl, 0.02, cx=ex, cy=ey + 0.05) * (1 - fl)))
    return bloom(img, (3, 8, 16), 0.3, 0.85)


# ================================================================== paw prints
@fx("paw_prints", "腳印足跡", "pet", frames=36, fps=24, w=448, h=192, seed=1602,
    tags=("寵物", "足跡", "移動", "可愛"),
    desc="一串粉紅色的小貓腳印從左到右一左一右依序蓋出來，每個腳印彈一下，前面的慢慢淡掉，適合寵物走路或追蹤線索。",
    anchor=(0.05, 0.5))
def paw_prints(c, t, st):
    cv = Canvas(c)
    n = 7
    for i in range(n):
        t0 = 0.04 + i * 0.09
        q = (t - t0) / 0.1
        if q <= 0:
            continue
        x = -0.82 + i * 0.27
        y = 0.12 if i % 2 else -0.12
        s = ease_out(min(q, 1), 3) * (1 + 0.2 * math.sin(min(q, 1) * math.pi))
        fade = 1 - smooth(0.0, 1.0, (t - t0 - 0.3) / 0.4)
        if fade <= 0:
            continue
        ang = -0.25 if i % 2 else 0.25
        sz = 0.085 * s
        cv.ellipse(x, y - 0.02, sz, fill="#ff86ae", alpha=fade, sy=0.82)
        for k, (dx, dy) in enumerate(((-0.95, 0.75), (-0.35, 1.25), (0.35, 1.25), (0.95, 0.75))):
            ca, sa = math.cos(ang), math.sin(ang)
            px, py = dx * sz * 0.85, dy * sz
            cv.ellipse(x + px * ca - py * sa, y + px * sa + py * ca, sz * 0.36, fill="#ff86ae", alpha=fade, sy=1.2)
    from core import add, splat
    from shine import shock, glint, light_dots
    PINK = ("#ffffff", "#ffc8dc", "#ff5a9a", "#8a1a4a")
    img = c.blank()
    for i in range(n):
        t0 = 0.04 + i * 0.09
        q = (t - t0) / 0.1
        if q <= 0:
            continue
        x = -0.82 + i * 0.27
        y = 0.12 if i % 2 else -0.12
        fade = 1 - smooth(0.0, 1.0, (t - t0 - 0.3) / 0.4)
        if fade <= 0:
            continue
        splat(img, c, x, y + 0.03, 0.2, hexc("#ff6aa0") * 0.8, 0.35 * fade, soft=1.0)
        pq = min(1.0, q / 2.5)
        if pq < 1:
            img = add(img, shock(c, x, y + 0.02, 0.06 + 0.18 * ease_out(pq, 2.5), 0.008, PINK, a=(1 - pq) * 1.1, sig=3), 1.0)
            img = add(img, glint(c, x + 0.08, y + 0.12, 0.12 * (1 - pq), "#ffffff", a=1 - pq, rot=0.3), 1.0)
            for j in range(4):
                a = j * TAU / 4 + i
                d = 0.1 + 0.12 * ease_out(pq, 2)
                light_dots(img, c, [(x + math.cos(a) * d, y + 0.03 + math.sin(a) * d * 0.8, 0.008)], "#ff9ac0",
                           a=1 - pq)
    img = over(img, cv.layer())
    return img


# ================================================================ evolve cocoon
@fx("evolve_glow", "進化光繭", "pet", frames=52, fps=30, w=288, h=384, seed=1603,
    tags=("寵物", "進化", "變身", "光", "升級"),
    desc="幾條彩色光帶繞著角色往上纏，包成一顆白色光繭，光繭越來越亮然後炸開，噴出光環和彩色碎光，適合寵物進化或變身。",
    anchor=(0.5, 0.9))
def evolve_glow(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.82
    cy = gy + 0.62
    wrap = smooth(0.0, 0.45, t)
    burst = (t - 0.62) / 0.38
    cols = ("#ff7ad8", "#7ad8ff", "#ffe07a")
    if burst < 0:
        paths = []
        for k in range(3):
            pts = []
            hmax = 1.25 * wrap
            for j in range(60):
                u = j / 59
                h = u * hmax
                if h < 0.02:
                    continue
                rad = 0.42 * math.sin(math.pi * min(h / 1.25, 1)) ** 0.7 * (1 - 0.6 * smooth(0.4, 0.6, t))
                a = h * 7 + t * 14 + k * TAU / 3
                pts.append((math.cos(a) * rad, gy + h + math.sin(a) * rad * 0.15))
            if len(pts) > 2:
                img = over(img, energy(c, stroke_mask(c, [(pts, 1.0)], 0.03), "#ffffff", cols[k], cols[k],
                                       glow_sigma=5, a=0.9))
        coc = smooth(0.3, 0.6, t)
        if coc > 0:
            d = 1 - np.hypot(c.X / 0.33, (c.Y - cy) / 0.6)
            pulse = 0.15 * math.sin(t * 40) * smooth(0.45, 0.6, t)
            img = over(img, layer(hexc("#ffffff"), smooth(-0.6, 0.3, d + pulse) * 0.5 * coc))
            img = over(img, toon(d - (1 - coc) * 1.5, [(0.0, "#ffe0f6"), (0.3, "#ffffff")]))
    else:
        b = ease_out(min(burst / 0.35, 1), 2)
        fade = 1 - smooth(0.3, 1.0, burst)
        img = over(img, flash(c, 0.9 * (1 - burst) + 0.05, "#ffffff", a=1 - burst, cx=0, cy=cy))
        for k, col in enumerate(cols):
            img = over(img, layer(hexc(col), ring(c, 0.12 + (0.5 + k * 0.1) * b, 0.025, cx=0, cy=cy) * fade))
    if "p" not in st:
        st["p"] = [Particles(np.random.default_rng(c.seed + k), 16, origin=(0, cy), speed=(0.6, 1.4),
                             angle=(0, TAU), size=(0.012, 0.022), life=(0.3, 0.55), delay=(0.62, 0.7), drag=2.0,
                             grav=(0, -0.3), spread_r=0.15) for k in range(3)]
    for k, P in enumerate(st["p"]):
        draw_sparks(img, c, P, t, cols[k], core="#ffffff", tail=0.03)
    return bloom(img, (3, 9, 22), 0.4, 0.8)


# ================================================================== bubble pop
@fx("bubble_pop", "泡泡破裂", "pet", frames=48, fps=30, w=256, h=320, seed=1604,
    tags=("寵物", "水", "泡泡", "可愛", "治癒"),
    desc="幾顆透明泡泡從下面冒出來搖搖晃晃往上飄，表面有彩虹反光，飄到上面一顆顆啵一聲破掉，噴出小水滴。")
def bubble_pop(c, t, st):
    if "b" not in st:
        r = np.random.default_rng(c.seed)
        st["b"] = [(r.uniform(-0.5, 0.5), r.uniform(0.0, 0.35), r.uniform(0.07, 0.15), r.uniform(0, TAU),
                    r.uniform(0.35, 0.6)) for _ in range(9)]
    cv = Canvas(c)
    img = c.blank()
    bot = -c.ar * 0.9
    for x0, d0, r, ph, life in st["b"]:
        u = (t - d0) / life
        if u <= 0:
            continue
        if u < 1:
            x = x0 + 0.06 * math.sin(u * 8 + ph)
            y = bot + r + (c.ar * 1.55) * u * (0.7 + 0.3 * r / 0.15)
            s = r * min(1, u * 5)
            m = smooth(0.012, 0.0, np.abs(np.hypot(c.X - x, c.Y - y) - s) - 0.006)
            hue = np.arctan2(c.Y - y, c.X - x)
            rim = layer(np.stack([0.6 + 0.4 * np.sin(hue), 0.75 + 0.25 * np.sin(hue + 2.1),
                                  0.9 + 0.1 * np.sin(hue + 4.2)], -1).astype(np.float32), m * 0.9)
            img = over(img, layer(hexc("#bfe8ff"), smooth(s, s * 0.3, np.hypot(c.X - x, c.Y - y)) * 0.2))
            img = over(img, rim)
            cv.ellipse(x - s * 0.4, y + s * 0.4, s * 0.22, fill="#ffffff", alpha=0.9, sy=0.7)
        else:
            q = (u - 1) / 0.25
            if q > 1:
                continue
            x = x0 + 0.06 * math.sin(8 + ph)
            y = bot + r + (c.ar * 1.55) * (0.7 + 0.3 * r / 0.15)
            img = over(img, layer(hexc("#e6f6ff"), ring(c, r * (1 + 0.6 * q), 0.012, cx=x, cy=y) * (1 - q)))
            for k in range(6):
                a = TAU * k / 6 + ph
                dd = r * (1 + 0.9 * q)
                cv.ellipse(x + math.cos(a) * dd, y + math.sin(a) * dd, 0.012 * (1 - q), fill="#9fdcff", alpha=1 - q)
    img = over(img, cv.layer())
    return bloom(img, (2, 6), 0.2, 0.85)


# ================================================================= music notes
def _note(cv, x, y, s, col, a, double=False):
    cv.ellipse(x, y, s, fill=col, alpha=a, sy=0.75)
    cv.line(x + s * 0.9, y, x + s * 0.9, y + s * 3.2, s * 0.35, col, a)
    if double:
        cv.ellipse(x + s * 2.4, y + s * 0.5, s, fill=col, alpha=a, sy=0.75)
        cv.line(x + s * 3.3, y + s * 0.5, x + s * 3.3, y + s * 3.7, s * 0.35, col, a)
        cv.line(x + s * 0.9, y + s * 3.1, x + s * 3.3, y + s * 3.6, s * 0.6, col, a)
    else:
        cv.line(x + s * 0.9, y + s * 3.1, x + s * 2.0, y + s * 2.3, s * 0.45, col, a)


@fx("music_notes", "音符飄揚", "pet", frames=48, fps=24, loop=True, w=256, h=320, seed=1605,
    tags=("寵物", "音樂", "唱歌", "開心", "循環"),
    desc="彩色的單音符和雙音符從下方輪流冒出來，左右搖擺往上飄再淡掉，原地循環，適合唱歌、跳舞或心情很好。",
    anchor=(0.5, 0.75))
def music_notes(c, t, st):
    cv = Canvas(c)
    cols = ("#ff6aa8", "#6ac0ff", "#ffc23a", "#7ad87a", "#b27aff")
    n = 6
    for i in range(n):
        u = (t + i / n) % 1
        x = -0.35 + 0.7 * ((i * 0.618) % 1) + 0.12 * math.sin(u * TAU * 1.5 + i)
        y = -c.ar * 0.55 + u * c.ar * 1.4
        a = smooth(0.0, 0.15, u) * (1 - smooth(0.7, 1.0, u))
        s = 0.055 * (0.8 + 0.4 * smooth(0.0, 0.3, u))
        col = cols[i % len(cols)]
        dark = Canvas(c)
        _note(dark, x + 0.008, y - 0.008, s * 1.12, "#3a2a4a", a * 0.9, double=(i % 3 == 1))
        cv.im.alpha_composite(dark.im)
        _note(cv, x, y, s, col, a, double=(i % 3 == 1))
    return bloom(cv.layer(), (2, 6), 0.15, 0.9)


# ================================================================= rainbow arc
@fx("rainbow_arc", "彩虹橋", "pet", frames=48, fps=30, w=448, h=256, seed=1606,
    tags=("寵物", "彩虹", "祝福", "治癒", "可愛"),
    desc="一道七色彩虹從左邊畫到右邊，兩端各冒出一朵小白雲，彩虹上閃著小星星，停一會兒後由左往右淡掉。",
    anchor=(0.5, 0.85))
def rainbow_arc(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.7
    R = np.hypot(c.X, (c.Y - gy) * 1.0)
    ang = np.arctan2(c.Y - gy, -c.X) / math.pi  # 0 at left, 1 at right
    draw = ease_out(np.clip(t / 0.4, 0, 1), 2)
    erase = smooth(0.7, 1.0, t)
    vis = (ang >= 0) & (ang <= draw) & (ang >= erase * 1.05) & (c.Y > gy)
    cols = ("#ff4a4a", "#ff9a3a", "#ffe04a", "#5ad86a", "#4aa8ff", "#5a6aff", "#a85aff")
    r0, bw = 0.78, 0.045
    for i, col in enumerate(cols):
        rr = r0 - i * bw
        m = smooth(bw * 0.5 + 0.004, bw * 0.5 - 0.004, np.abs(R - rr)) * vis
        img = over(img, layer(hexc(col), m * 0.95))
    cv = Canvas(c)
    cl = smooth(0.0, 0.15, t) * (1 - smooth(0.85, 1.0, t))
    for sx in (-1, 1):
        x = sx * (r0 - 3 * bw)
        if sx == 1 and t < 0.38:
            continue
        for dx, dy, r in ((-0.09, 0.0, 0.07), (0.0, 0.04, 0.09), (0.1, 0.0, 0.07), (0.0, -0.02, 0.08)):
            cv.ellipse(x + dx, gy + 0.05 + dy, r, fill="#ffffff", line="#9fb8d8", width=0.012, alpha=cl)
    for i in range(6):
        u = ((t * 1.3 + i / 6) % 1)
        a_ = 0.1 + 0.8 * (i / 6)
        if a_ > draw or a_ < erase:
            continue
        rr = r0 - 3 * bw
        x, y = -math.cos(a_ * math.pi) * rr, gy + math.sin(a_ * math.pi) * rr
        tw = max(0, math.sin(u * math.pi))
        cv.sprite("star4", x, y, 0.06 * tw, fill="#ffffff", line="#ffffff", lw=0.01, alpha=tw)
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.25, 0.85)


# ================================================================= love hearts
@fx("love_hearts", "愛心環繞", "pet", frames=40, fps=24, loop=True, w=288, h=256, seed=1607,
    tags=("寵物", "愛心", "好感", "魅力", "循環"),
    desc="五顆粉紅色小愛心繞著中心轉圈，轉到前面時變大、到後面時變小變淡，中間有淡淡的粉光，原地循環，適合好感度或親密。")
def love_hearts(c, t, st):
    img = c.blank()
    img = over(img, layer(hexc("#ffb3d0"), smooth(0.7, 0.0, np.hypot(c.X, c.Y / 0.6)) * 0.18))
    items = []
    n = 5
    for i in range(n):
        a = TAU * (t + i / n)
        x = math.cos(a) * 0.62
        z = math.sin(a)
        y = z * 0.16 + 0.04 * math.sin(TAU * t * 2 + i)
        items.append((z, x, y))
    cv = Canvas(c)
    for z, x, y in sorted(items):
        s = 0.1 * (0.75 + 0.35 * (-z + 1) / 2)
        a = 0.55 + 0.45 * (-z + 1) / 2
        cv.sprite("heart", x, -y, s, ang=0.2 * x, fill="#ff5a8e", line="#a3194a", hi="#ffd0de", alpha=a)
    img = over(img, cv.layer())
    return bloom(img, (2, 6), 0.15, 0.9)


# ================================================================== star dash
@fx("star_dash", "星光衝刺", "pet", frames=28, fps=30, w=480, h=192, seed=1608,
    tags=("寵物", "衝刺", "星星", "拖尾", "移動"),
    desc="一顆亮黃色的星星從左往右快速衝過去，自己邊轉邊發光，後面掉下一串會閃爍的小星星和彩色光尾。",
    anchor=(0.05, 0.5))
def star_dash(c, t, st):
    img = c.blank()
    q = ease_out(np.clip(t / 0.6, 0, 1), 1.4)
    hx = -0.9 + 1.75 * q
    fade = 1 - smooth(0.65, 1.0, t)
    tail = np.clip((hx - c.X) / 0.9, 0, 1) * (c.X < hx)
    band = smooth(0.08 * (1 - tail) + 0.005, 0.0, np.abs(c.Y - 0.03 * np.sin(c.X * 9))) * (1 - tail) ** 1.5 * (c.X < hx)
    hue = (c.X - hx) * 3
    rgb = np.stack([0.75 + 0.25 * np.sin(hue), 0.75 + 0.25 * np.sin(hue + 2.1), 0.75 + 0.25 * np.sin(hue + 4.2)],
                   -1).astype(np.float32)
    img = over(img, layer(rgb, band * 0.8 * fade))
    cv = Canvas(c)
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(r.uniform(0, 1), r.uniform(-0.15, 0.15), r.uniform(0.025, 0.045), r.uniform(0, TAU))
                   for _ in range(16)]
    for u, dy, s, ph in st["s"]:
        x = -0.9 + 1.75 * u
        tu = t - u * 0.6 * 0.6
        if x > hx or tu < 0:
            continue
        a = (1 - smooth(0.1, 0.5, tu)) * fade
        tw = 0.6 + 0.4 * math.sin(t * 40 + ph)
        cv.sprite("star4", x, dy - tu * 0.2, s * tw, fill="#fff4a0", line="#ffd23a", lw=0.05, alpha=a)
    cv.sprite("star5", hx, 0, 0.13, ang=-t * 12, fill="#ffd84a", line="#a86a00", hi="#fff6c0", alpha=fade, lw=0.1)
    img = over(img, flash(c, 0.25, "#fff2a0", a=0.4 * fade, cx=hx, cy=0))
    img = over(img, cv.layer())
    return bloom(img, (2, 6, 14), 0.3, 0.85)
