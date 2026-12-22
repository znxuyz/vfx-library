"""Fourth batch: auspicious clouds, dragon breath, bamboo slash, portal,
teleport beam, soul rise."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in
from fxkit import flash
from registry import fx
from sprites import Canvas
from effects_elements import FIRE, crescent


# ============================================================ auspicious clouds
def _spiral(cx, cy, r, turns=1.6, k=40, flip=1):
    pts = []
    for i in range(k):
        u = i / (k - 1)
        a = flip * TAU * turns * u + math.pi / 2
        rr = r * (1 - u * 0.85)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    return pts


CLOUD = [  # lobes: (dx, dy, r)
    (-0.22, 0.0, 0.11), (-0.08, 0.06, 0.14), (0.09, 0.04, 0.12), (0.22, -0.01, 0.09), (0.0, -0.05, 0.1),
]


def _draw_cloud(cv, x, y, s, alpha, flip):
    line, fill, hi = "#b3561e", "#fff3d6", "#ffd98a"
    for dx, dy, r in CLOUD:
        cv.ellipse(x + dx * s * flip, y + dy * s, r * s + 0.012, fill=line, alpha=alpha)
    for dx, dy, r in CLOUD:
        cv.ellipse(x + dx * s * flip, y + dy * s, r * s, fill=fill, alpha=alpha)
    for dx, dy, r in CLOUD:
        cv.ellipse(x + (dx + r * 0.25) * s * flip, y + (dy - r * 0.3) * s, r * s * 0.55, fill=hi, alpha=alpha * 0.8)
    for dx, dy, r in CLOUD[:4]:
        cv.polyline(_spiral(x + dx * s * flip, y + dy * s, r * s * 0.7, flip=flip), 0.01, line, alpha)
    # trailing curl tail
    tail = [(x + (0.3 + 0.25 * u) * s * flip, y + (-0.03 - 0.05 * math.sin(u * math.pi)) * s) for u in np.linspace(0, 1, 12)]
    cv.polyline(tail, 0.016, line, alpha)


@fx("auspicious_clouds", "祥雲", "oriental", frames=48, fps=24, loop=True, w=320, h=192, seed=801,
    tags=("祥雲", "東方", "仙氣", "持續"), desc="幾朵帶捲紋的金邊祥雲左右緩緩飄動，可循環當仙境背景、登場底座或稱號裝飾。")
def auspicious_clouds(c, t, st):
    cv = Canvas(c)
    clouds = [(-0.35, 0.18, 1.0, 1, 0.0), (0.35, -0.12, 1.25, -1, 0.33), (-0.1, -0.35, 0.8, 1, 0.66)]
    for x0, y0, s, flip, ph in sorted(clouds, key=lambda q: q[2]):
        x = x0 + 0.12 * math.sin(TAU * (t + ph)) * flip
        y = y0 + 0.03 * math.sin(TAU * (t * 2 + ph))
        _draw_cloud(cv, x, y, s, 1.0, flip)
    img = cv.layer()
    glow = c.blank()
    glow = over(glow, layer(hexc("#ffe6a8"), smooth(0.9, 0.2, np.hypot(c.X * 0.8, c.Y * 1.6)) * 0.25))
    return over(glow, img)


# ================================================================ dragon breath
@fx("dragon_breath", "龍息火焰", "fire", frames=40, fps=30, w=384, h=192, seed=802,
    tags=("火", "龍", "噴射", "大招"), desc="從左邊噴向右邊的錐形火焰，越遠越寬、翻滾著往前推，最後收細熄掉並留下火星。",
    anchor=(0.06, 0.5))
def dragon_breath(c, t, st):
    X, Y = c.X, c.Y
    x0 = -0.92
    u = (X - x0) / 1.8  # 0 at mouth .. 1 at far end
    reach = ease_out(min(1, t / 0.35), 2)
    stop = -0.2 + 1.3 * smooth(0.55, 0.95, t)  # tail end leaves the mouth
    w = 0.05 + 0.36 * np.clip(u, 0, 1) ** 0.85
    n = c.warp_noise(2.2, -t * 3, 0.0, 0.7, 5)
    body = 1 - np.abs(Y + 0.04 * np.sin(u * 6 - t * 20)) / w
    v = body * 0.8 + (n - 0.5) * 1.1
    v = v - smooth(reach - 0.12, reach + 0.06, u + (n - 0.5) * 0.3) * 3 - smooth(stop + 0.1, stop - 0.1, u) * 3
    v = v * (u > -0.02) - (u <= -0.02) * 3 - smooth(0.6, 1.0, u) * 0.5
    v = v - smooth(0.8, 1.0, t) * 0.8
    img = c.blank()
    img = over(img, layer(hexc("#ff6a1f"), smooth(-0.6, 0.3, v) * 0.25))
    img = over(img, toon(v, [(th, col) for th, col in FIRE[1:]]))
    if "e" not in st:
        r = np.random.default_rng(c.seed)
        st["e"] = [(r.uniform(0.05, 0.85), r.uniform(-1, 1), r.uniform(0.006, 0.014), r.uniform(0.6, 1.2)) for _ in range(40)]
    cv = Canvas(c)
    for t0, side, sz, sp in st["e"]:
        a = (t - t0) / 0.35
        if 0 < a < 1:
            x = x0 + (0.2 + 1.5 * a * sp) * (1.8 / 1.8)
            uu = (x - x0) / 1.8
            y = side * (0.05 + 0.36 * uu) * 1.1 + 0.15 * a * a
            cv.ellipse(x, y, sz * (1 - a) + 0.003, fill="#ffd27a" if a < 0.5 else "#ff7a2e", alpha=1 - a)
    img = over(img, cv.layer())
    return bloom(img, (3, 10, 24), 0.35, 0.8)


# ================================================================ bamboo slash
@fx("bamboo_slash", "竹葉斬", "oriental", frames=28, fps=30, w=320, seed=803,
    tags=("竹", "斬擊", "東方", "風"), desc="一道翠綠刀光斜劈過去，帶起一陣竹葉打轉飄落，武俠感的斬擊。")
def bamboo_slash(c, t, st):
    img = c.blank()
    q = min(1, t / 0.3)
    fade = 1 - smooth(0.35, 0.65, t)
    if fade > 0:
        d = crescent(c, -0.1, -0.15, 0.75, 0.13, math.radians(60), 2.6, ease_out(q, 2) * 1.1, 1.0)
        d = d - (1 - fade) * 1.2 * (0.6 + c.noise(3.0, 0, 0, 4))
        img = over(img, layer(hexc("#7fe09a"), smooth(-0.6, 0.2, d) * 0.35 * fade))
        img = over(img, toon(d, [(0.0, "#1f8a4c"), (0.35, "#7fe0a0"), (0.7, "#f2fff4")]))
    if "lv" not in st:
        r = np.random.default_rng(c.seed)
        st["lv"] = [(r.uniform(0.05, 0.95), r.normal(0, 0.12), r.uniform(0.5, 1.2), r.uniform(3, 9) * r.choice([-1, 1]),
                     r.uniform(0.05, 0.08), r.random()) for _ in range(16)]
    cv = Canvas(c)
    a0, a1 = math.radians(60) + 1.3, math.radians(60) - 1.3
    for s_, off, sp, spin, sz, ph in st["lv"]:
        b = (t - 0.1 - s_ * 0.2) / 0.75
        if b <= 0 or b >= 1:
            continue
        ang = a0 - s_ * (a0 - a1)
        r0 = 0.75 + off
        x = -0.1 + math.cos(ang) * r0 + 0.35 * b * math.cos(ang - 1.2) * sp
        y = -0.15 + math.sin(ang) * r0 + 0.2 * b * sp - 0.6 * b * b
        fl = math.cos(TAU * (b * 2 + ph))
        cv.sprite("leaf", x, y, sz, ang=spin * b + ph * 6, fill="#5cc46a" if fl > 0 else "#2f8a44",
                  line="#145a2a", hi="#c9f5b8" if fl > 0 else None, alpha=1 - smooth(0.7, 1.0, b), sx=0.55,
                  sy=max(0.2, abs(fl)))
    img = over(img, cv.layer())
    return bloom(img, (3, 8, 18), 0.25, 0.85)


# ======================================================================= portal
@fx("portal_loop", "傳送門", "arcane", frames=40, fps=24, loop=True, w=256, h=320, seed=804,
    tags=("傳送", "門", "魔法", "持續"), desc="直立的紫藍色漩渦傳送門，邊框發光、裡面螺旋一直往中心轉，可循環。")
def portal_loop(c, t, st):
    X, Y = c.X, c.Y
    rx, ry = 0.62, 0.95
    q = np.hypot(X / rx, Y / ry)
    A = np.arctan2(Y / ry, X / rx)
    swirl = np.sin(A * 3 + np.log(q + 0.05) * 5 + TAU * t * 1)
    n = c.noise(1.0, 0.4 * math.cos(TAU * t), 0.4 * math.sin(TAU * t), 9, X=X * 2, Y=Y * 2)
    inside = q < 1
    img = c.blank()
    img = over(img, layer(hexc("#1b0d33"), inside * 0.92))
    v = (swirl * 0.5 + 0.5) * smooth(0.0, 0.9, q) + (n - 0.5) * 0.4
    bands = toon(np.where(inside, v, -1), [(0.45, "#4a2a9a"), (0.62, "#7a4cff"), (0.8, "#5fd6ff")])
    img = over(img, bands)
    img = over(img, layer(hexc("#e8d8ff"), smooth(0.35, 0.0, q) * 0.0))
    rim = 1 - np.abs(q - 1) / 0.07 + (n - 0.5) * 0.6
    img = over(img, layer(hexc("#9b6bff"), smooth(1.25, 0.95, q) * smooth(0.9, 1.0, q) * 0.45))
    img = over(img, toon(rim, [(0.0, "#5a2bd6"), (0.4, "#b48cff"), (0.75, "#f2eaff")]))
    cv = Canvas(c)
    if "m" not in st:
        r = np.random.default_rng(c.seed)
        st["m"] = [(r.random(), r.random(), int(r.choice([1, 2]))) for _ in range(16)]
    for ph, ang0, k in st["m"]:
        a = (t * k + ph) % 1
        rr = 1.25 - a * 1.1
        ang = TAU * ang0 + a * 2.5
        cv.sprite("star4", math.cos(ang) * rx * rr, math.sin(ang) * ry * rr, 0.035 * (1 - a) + 0.008,
                  fill="#efe4ff", line="#6d3df0", alpha=math.sin(math.pi * a))
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 22), 0.35, 0.8)


# =============================================================== teleport beam
@fx("teleport_beam", "傳送光柱", "arcane", frames=32, fps=30, w=256, h=384, seed=805,
    tags=("傳送", "瞬移", "出現", "消失"), desc="腳下藍色光圈亮起，光柱一閃把角色包住，方塊光點往上飄散，最後縮成一條線消失。",
    anchor=(0.5, 0.9))
def teleport_beam(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.86
    img = c.blank()
    gx = np.hypot(X, (Y - gy) * 3.2)
    ring_a = smooth(0.0, 0.12, t) * (1 - smooth(0.75, 1.0, t))
    rr = 0.5 - 0.15 * smooth(0.6, 0.9, t)
    img = over(img, layer(hexc("#2fa8ff"), smooth(rr, rr * 0.3, gx) * 0.3 * ring_a))
    img = over(img, layer(hexc("#bff0ff"), smooth(0.025, 0.0, np.abs(gx - rr)) * ring_a))
    up = ease_out(smooth(0.1, 0.3, t), 2)
    w = 0.24 * up * (1 - ease_in(smooth(0.55, 0.85, t), 2)) + 0.004 * (t < 0.9) + 1e-4
    top = gy + up * 1.75 * c.ar
    hf = np.clip((top - Y) / max(top - gy, 0.08), 0, 1) ** 0.5 * smooth(gy - 0.02, gy + 0.05, Y)
    core = smooth(w, w * 0.15, np.abs(X)) * hf * (1 - smooth(0.85, 0.95, t))
    scan = smooth(0.92, 1.0, np.sin(Y * 40 - t * 50)) * smooth(w * 1.05, w * 0.5, np.abs(X)) * hf
    img = over(img, layer(hexc("#2f9bff"), smooth(w * 1.6, w * 0.4, np.abs(X)) * hf * 0.35 * (1 - smooth(0.8, 0.95, t))))
    img = over(img, toon(core, [(0.12, "#3aa0ff"), (0.4, "#9be4ff"), (0.75, "#ffffff")]))
    img = over(img, layer(hexc("#e8fbff"), scan * 0.7 * (1 - smooth(0.8, 0.9, t))))
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(-0.3, 0.3), r.uniform(0.15, 0.75), r.uniform(0.6, 1.3), r.uniform(0.025, 0.045))
                   for _ in range(26)]
    cv = Canvas(c)
    for x, t0, sp, sz in st["p"]:
        a = (t - t0) / 0.35
        if 0 < a < 1:
            cv.sprite("rect", x * (1 + 0.5 * a), gy + 0.3 + a * sp * 1.3, sz * (1 - 0.5 * a), sx=0.5, sy=1.1,
                      fill="#bff0ff", line="#1f6fd0", alpha=1 - a)
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 22), 0.35, 0.8)


# =================================================================== soul rise
GHOST = [(-0.6, -0.55), (-0.62, 0.1), (-0.5, 0.55), (-0.2, 0.85), (0.2, 0.85), (0.5, 0.55), (0.62, 0.1), (0.6, -0.55),
         (0.42, -0.85), (0.3, -0.6), (0.12, -0.9), (0.0, -0.62), (-0.12, -0.9), (-0.3, -0.6), (-0.42, -0.85)]


@fx("soul_rise", "靈魂升天", "dark", frames=40, fps=30, w=256, h=320, seed=806,
    tags=("靈魂", "陣亡", "幽靈", "消失"), desc="地上冒出一團暗紫煙，一個半透明的小幽靈搖搖晃晃往上飄，越飄越淡，適合角色倒下或召喚幽靈。",
    anchor=(0.5, 0.85))
def soul_rise(c, t, st):
    X, Y = c.X, c.Y
    gy = -c.ar * 0.8
    img = c.blank()
    pa = smooth(0.0, 0.15, t) * (1 - smooth(0.4, 0.8, t))
    n = c.warp_noise(2.0, 0, t * 0.6, 0.6, 3)
    d = 1 - np.hypot(X / 0.5, (Y - gy) / 0.16) + (n - 0.5) * 0.8
    img = over(img, toon(d * pa, [(0.02, "#2c1838"), (0.25, "#5a2f73"), (0.5, "#8a5aa8")]))
    a = smooth(0.05, 0.95, t)
    y = gy + 0.25 + a * 1.35 * c.ar
    x = 0.12 * math.sin(TAU * t * 1.5)
    al = smooth(0.05, 0.2, t) * (1 - smooth(0.6, 1.0, t))
    img = over(img, layer(hexc("#bff6ff"), smooth(0.35, 0.0, np.hypot(X - x, Y - y)) * 0.35 * al))
    cv = Canvas(c)
    wob = [(px + 0.06 * math.sin(TAU * t * 3 + py * 3) * (py < -0.4), py) for px, py in GHOST]
    cv.sprite(wob, x, y, 0.3, ang=0.12 * math.sin(TAU * t * 1.5 + 1), fill="#e6fbff", line="#5a8fb8", hi="#ffffff",
              alpha=al * 0.9, lw=0.08)
    for ex in (-0.22, 0.22):
        cv.ellipse(x + ex * 0.3, y + 0.09, 0.03, fill="#2b3a5a", alpha=al)
    if "w" not in st:
        r = np.random.default_rng(c.seed)
        st["w"] = [(r.uniform(-0.35, 0.35), r.uniform(0.1, 0.7), r.uniform(0.008, 0.016)) for _ in range(14)]
    for wx, t0, sz in st["w"]:
        b = (t - t0) / 0.4
        if 0 < b < 1:
            cv.ellipse(wx + 0.05 * math.sin(b * 8), gy + 0.1 + b * 0.9, sz * (1 - b) + 0.004, fill="#cdb8ff", alpha=1 - b)
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.3, 0.85)
