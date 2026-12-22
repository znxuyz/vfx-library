"""Batch 35 (2026-12-23 night): effects made for the new skill proposals — a lock-on mark (審判帳本),
a chain tether (羈絆鎖鏈), a crystal seal that shatters (封存結算) and an orbiting rock ring (星環收束)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, add, over, blur
from fxkit import Particles, draw_sparks, stroke_mask, rock_poly
from sprites import Canvas
from shine import hot, shock, rays, glint, light_dots

TAU = math.tau
GOLD = ("#ffffff", "#fff0b0", "#ffc040", "#6a4a0a")
CHAIN = ("#ffffff", "#e0f4ff", "#7ad0ff", "#1a3a6a")
PINK = ("#ffffff", "#ffe0f4", "#ff9ad8", "#6a1a4a")
ROCK = ("#ffffff", "#fff0d0", "#d8c090", "#4a3a1a")


# ===================================================================== target mark
@fx("target_mark", "鎖定印記", "status", frames=32, fps=24, loop=True, w=256, h=256, seed=3501,
    tags=("狀態", "鎖定", "標記", "記帳", "循環"),
    desc="目標身上套著一個金色的鎖定準星：外圈四個角括號慢慢往內收、內圈刻度環反向轉，中心一個發亮的菱形一閃一閃，可循環當被鎖定、記帳、懸賞或易傷的標記。")
def target_mark(c, t, st):
    img = c.blank()
    pulse = 0.5 + 0.5 * math.sin(TAU * t * 2)
    r = 0.62 - 0.06 * pulse
    paths = []
    for k in range(4):
        a = k * TAU / 4 + TAU / 8 + TAU * t * 0.25
        ca, sa = math.cos(a), math.sin(a)
        corner = (ca * r, sa * r)
        for d in (1, -1):
            b = a + d * 0.32
            paths.append(([corner, (math.cos(b) * r * 0.86, math.sin(b) * r * 0.86)], 1.0))
    img = add(img, hot(c, stroke_mask(c, paths, 0.022), GOLD, sig=4, a=0.95), 1.0)
    A = np.arctan2(c.Y, c.X) - TAU * t * 0.5
    ticks = (np.cos(A * 24) > 0.7) * smooth(0.02, 0.0, np.abs(c.R - 0.4))
    img = add(img, hot(c, ticks + smooth(0.006, 0.0, np.abs(c.R - 0.36)), GOLD, sig=3, a=0.75), 1.0)
    dm = smooth(0.1 + 0.02 * pulse, 0.08, np.abs(c.X) + np.abs(c.Y))
    img = add(img, hot(c, dm, GOLD, sig=5, a=0.7 + 0.3 * pulse), 1.0)
    img = add(img, glint(c, 0, 0, 0.22, "#fff8e0", a=0.4 + 0.5 * pulse, rot=TAU * t / 8), 1.0)
    return img


# ===================================================================== chain tether
@fx("chain_tether", "羈絆鎖鏈", "status", frames=24, fps=24, loop=True, w=512, h=160, seed=3502,
    tags=("鎖鏈", "連結", "分傷", "控制", "循環"),
    desc="一條發著冰藍光的鎖鏈從左拉到右，一節一節的鏈環輕輕晃動，鏈身上有光一段段流過去，兩端各有一個扣環光點，可循環；在遊戲裡把左右兩端對準兩個目標拉長就是連結、分攤傷害或束縛。",
    anchor=(0.05, 0.5))
def chain_tether(c, t, st):
    img = c.blank()
    x0, x1 = -0.9, 0.9
    n = 22
    sag = 0.06 * math.sin(TAU * t)
    links = []
    for i in range(n):
        u = (i + 0.5) / n
        x = x0 + (x1 - x0) * u
        y = -sag * math.sin(math.pi * u) + 0.012 * math.sin(TAU * (t * 2 + u * 3))
        links.append((x, y, i % 2))
    cv = Canvas(c)
    L = (x1 - x0) / n * 0.62
    for x, y, flat in links:
        if flat:
            cv.ellipse(x, y, L * 0.55, fill=None, line="#cfeaff", width=0.012, sy=0.35)
        else:
            cv.ellipse(x, y, L * 0.55, fill=None, line="#9ad8ff", width=0.014, sy=0.8)
    img = over(img, cv.layer())
    m = img[..., 3].copy()
    img = add(img, hot(c, m * 0.6, CHAIN, sig=4, a=0.6), 1.0)
    flow = (t * 2) % 1
    for k in range(2):
        f = (flow + k * 0.5) % 1
        fx_ = x0 + (x1 - x0) * f
        img = add(img, hot(c, smooth(0.08, 0.0, np.hypot(c.X - fx_, c.Y + sag * math.sin(math.pi * f))) * 0.8, CHAIN, sig=5, a=0.8), 1.0)
    for x in (x0, x1):
        img = add(img, hot(c, smooth(0.05, 0.0, np.hypot(c.X - x, c.Y)), CHAIN, sig=5, a=0.9), 1.0)
    return img


# ===================================================================== crystal seal
@fx("crystal_seal", "結晶封存", "status", frames=40, fps=30, w=288, h=352, seed=3503, anchor=(0.5, 0.85),
    tags=("封印", "定身", "結晶", "爆發"),
    desc="粉紫色的結晶一片片從地上長出來把目標封住，結晶裡有光一閃一閃地累積，最後結晶整個碎開，碎片和粉色光芒往外炸，地上一圈光環，適合封印、定身後再一次結算傷害。")
def crystal_seal(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.72
    grow = ease_out(smooth(0.0, 0.3, t), 2)
    hold = 1 - smooth(0.62, 0.66, t)
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(r.uniform(-0.3, 0.3), r.uniform(0.6, 1.2), r.uniform(-0.35, 0.35), r.uniform(0.09, 0.15)) for _ in range(9)]
    if hold > 0.01:
        cv = Canvas(c)
        for x, h, ang, w in sorted(st["s"], key=lambda s: -abs(s[0])):
            H = h * grow
            if H < 0.02:
                continue
            pts = [(-w / H, 0), (-w * 0.7 / H, 0.75), (0, 1.0), (w * 0.7 / H, 0.75), (w / H, 0)]
            cv.sprite(pts, x, gy, H, ang=ang, fill="#f0b8e8", line="#7a2a6a", hi="#fff0fb", lw=0.03 / H, alpha=0.78 * hold)
        img = over(img, cv.layer())
        charge = smooth(0.25, 0.6, t)
        flick = 0.6 + 0.4 * math.sin(t * 60)
        img = add(img, hot(c, smooth(0.25, 0.0, np.hypot(c.X, (c.Y - gy - 0.45) / 1.6)) * charge * flick, PINK, sig=8, a=0.6 * hold), 1.0)
        img = add(img, shock(c, 0, gy, 0.4, 0.012, PINK, sy=0.25, a=0.7 * grow * hold, sig=4), 1.0)
    q = (t - 0.63) / 0.37
    if 0 < q < 1:
        e = ease_out(q, 2.4)
        img = add(img, shock(c, 0, gy + 0.4, 0.1 + 0.6 * e, 0.016, PINK, sy=0.9, a=(1 - q) ** 1.2, sig=5), 1.0)
        img = add(img, shock(c, 0, gy, 0.3 + 0.5 * e, 0.012, PINK, sy=0.25, a=(1 - q), sig=4), 1.0)
        if q < 0.3:
            img = add(img, glint(c, 0, gy + 0.45, 0.6, "#fff0fb", a=1 - q / 0.3, rot=0.3), 1.0)
            img = add(img, rays(c, 0, gy + 0.45, 12, 0.05, 0.7, 12, c.seed, q, "#ffd8f0", a=0.7 * (1 - q / 0.3)), 1.0)
        if "sh" not in st:
            r = np.random.default_rng(c.seed + 1)
            st["sh"] = Particles(r, 22, origin=(0, gy + 0.45), speed=(0.5, 1.3), size=(0.06, 0.1), life=(0.6, 1.0),
                                 drag=1.2, grav=(0, -1.6), spread_r=0.2)
            st["poly"] = [rock_poly(r, 4, 0.5) for _ in range(22)]
        cv = Canvas(c)
        xs, ys, _, _, age, alive = st["sh"].at(q)
        for i in np.nonzero(alive)[0]:
            cv.sprite(st["poly"][i], float(xs[i]), float(ys[i]), float(st["sh"].size[i]), ang=float(q * 10 + i), fill="#f0b8e8",
                      line="#7a2a6a", hi="#ffffff", alpha=float(1 - age[i] ** 2), lw=0.15)
        sh = cv.layer()
        g = np.clip(blur(sh[..., 3], 6) * 1.2, 0, 1) * 0.7
        img = add(img, layer(hexc("#ff9ad8"), g), 1.0)
        img = over(img, sh)
    return img


# ====================================================================== orbit rocks
@fx("orbit_rocks", "隕石星環", "earth", frames=36, fps=24, loop=True, w=384, h=320, seed=3504, anchor=(0.5, 0.6),
    tags=("土", "環繞", "護身", "持續", "循環"),
    desc="四顆燒著淡金光的小隕石繞著角色轉圈，後面拖著發亮的光尾，轉到後面時變暗變小、轉到前面時變亮變大，地上有一圈淡淡的星環，可循環當環繞護身、星環或衛星攻擊。")
def orbit_rocks(c, t, st):
    img = c.blank()
    sy = 0.42
    R = 0.62
    img = add(img, shock(c, 0, 0, R, 0.008, ROCK, sy=sy, a=0.45, sig=4), 1.0)
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [rock_poly(r, 7, 0.3) for _ in range(4)]
    items = []
    for i in range(4):
        a = TAU * (t + i / 4)
        x, y = math.cos(a) * R, math.sin(a) * R * sy
        depth = math.sin(a)
        items.append((depth, i, a, x, y))
    for depth, i, a, x, y in sorted(items):
        front = depth < 0
        k = 1.0 if front else 0.6
        for j in range(8):
            b = a - (j + 1) * 0.07
            tx, ty = math.cos(b) * R, math.sin(b) * R * sy
            img = add(img, hot(c, smooth(0.05 * (1 - j / 8), 0.0, np.hypot(c.X - tx, c.Y - ty)), ROCK, sig=3, a=0.5 * k * (1 - j / 8)), 1.0)
        img = add(img, hot(c, smooth(0.16 * k, 0.0, np.hypot(c.X - x, c.Y - y)), ROCK, sig=7, a=0.6 * k), 1.0)
        cv = Canvas(c)
        cv.sprite(st["p"][i], x, y, 0.1 * (0.75 + 0.35 * k), ang=TAU * t * 2 + i, fill="#8a6a48", line="#2a1a0e", hi="#f0d8a8",
                  lw=0.14, alpha=0.95)
        img = over(img, cv.layer())
    return img
