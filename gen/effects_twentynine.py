"""Batch 29 (2026-12-23 night): water, dark, arcane, impact and wind additions."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, over, add, blur, splat
from fxkit import Particles, draw_sparks, cel_volume, puff_field, stroke_mask, rock_poly
from sprites import Canvas
from shine import hot, shock, rays, glint, comet, light_dots

TAU = math.tau
WATER = ("#ffffff", "#c9f3ff", "#4fb8f0", "#0d3a6e")
VOID = ("#ffffff", "#e8c8ff", "#9a4aff", "#2a0a4a")
ARC = ("#ffffff", "#f0d8ff", "#c070ff", "#3a1a7a")
DUST = ("#fff0d0", "#e0c8a0", "#a0805a", "#3a2a1a")
WIND = ("#ffffff", "#e0fff4", "#7ae8c8", "#1a6a5a")


# ====================================================================== whirlpool
@fx("whirlpool", "漩渦水流", "water", frames=40, fps=24, loop=True, w=352, h=288, seed=2901, anchor=(0.5, 0.55),
    tags=("水", "漩渦", "控制", "持續", "循環"),
    desc="地上一個藍色大漩渦一直往中心捲，水流一圈圈帶著白色浪花和高光旋轉，中心是深藍的洞，外圈有水珠被甩出來，可循環當吸怪的水系控場或水域地形。")
def whirlpool(c, t, st):
    img = c.blank()
    sy = 0.55
    X, Y = c.X, c.Y / sy
    R = np.hypot(X, Y)
    A = np.arctan2(Y, X)
    edge = smooth(0.9, 0.75, R)
    img = over(img, layer(hexc("#0d3a6e"), smooth(0.9, 0.0, R) * 0.55 * edge))
    spiral = A + np.log(R + 0.05) * 3.0 + TAU * t * 2
    arms = (0.5 + 0.5 * np.cos(spiral * 3)) ** 3
    body = arms * smooth(0.06, 0.2, R) * edge
    img = add(img, layer(hexc("#2a8fd6"), body * 0.6), 1.0)
    foam = (0.5 + 0.5 * np.cos(spiral * 3 + 0.6)) ** 14 * smooth(0.1, 0.3, R) * edge
    img = add(img, hot(c, foam, WATER, sig=3, a=0.85, hdr=1.1), 1.0)
    img = over(img, layer(hexc("#061a36"), smooth(0.16, 0.04, R) * 0.9))
    img = add(img, shock(c, 0, 0, 0.82, 0.012, WATER, sy=sy, a=0.5 + 0.2 * math.sin(TAU * t * 2), sig=4), 1.0)
    pts = []
    for i in range(14):
        a = TAU * (i / 14 - t * 2)
        rr = 0.78 + 0.06 * math.sin(i * 2.1 + TAU * t)
        pts.append((math.cos(a) * rr, math.sin(a) * rr * sy, 0.008 + 0.004 * (i % 3)))
    light_dots(img, c, pts, "#9fe2ff", "#ffffff", a=0.8)
    return img


# ======================================================================== void orb
@fx("void_orb", "虛空暗球", "dark", frames=24, fps=30, loop=True, w=384, h=192, seed=2902, anchor=(0.5, 0.5),
    tags=("暗影", "投射物", "飛行", "詛咒"),
    desc="一顆黑紫色的虛空球往右飛，球心是黑洞般的暗核、外圈一圈發亮的紫邊，幾條暗影觸鬚繞著球轉，後面拖著一條紫黑色的煙尾和小光點，可循環當飛行中的暗系投射物。")
def void_orb(c, t, st):
    img = c.blank()
    hx = 0.45
    r = 0.2
    from shine import taper_mask
    tm = taper_mask(c, hx, 0, hx - 1.25, 0.0, r * 1.1)
    u = np.clip((hx - c.X) / 1.25, 0, 1)
    n = c.noise(6, t * 2, 0, 9, X=c.X * 2 - t * 4, Y=c.Y * 3)
    smoke = np.clip(blur(tm, 6) * (1 - u) ** 1.3 * (0.55 + 0.6 * n), 0, 1)
    img = add(img, layer(hexc("#7a3ad8"), smoke * 0.75), 1.0)
    img = add(img, layer(hexc("#c8a0ff"), np.clip(smoke - 0.45, 0, 1) * 0.8), 1.0)
    D = np.hypot(c.X - hx, c.Y)
    img = add(img, hot(c, smooth(r * 1.15, r * 0.9, D) * smooth(r * 0.6, r * 0.95, D), VOID, sig=6, a=1.0, hdr=1.2), 1.0)
    img = over(img, layer(hexc("#0a0412"), smooth(r * 0.85, r * 0.6, D)))
    for k in range(3):
        pts = []
        for j in range(20):
            u = j / 19
            a = TAU * (t * 2 + k / 3) + u * 2.5
            rr = r * (1.05 + 0.7 * u)
            pts.append((hx + math.cos(a) * rr - u * 0.35, math.sin(a) * rr * 0.75))
        m = stroke_mask(c, [(pts[j:j + 2], 1 - j / 20) for j in range(19)], 0.018)
        img = add(img, hot(c, m, VOID, sig=3, a=0.7), 1.0)
    pts = []
    for i in range(12):
        q = (t * 2 + i / 12) % 1
        pts.append((hx - 0.25 - q * 1.0, 0.12 * math.sin(i * 2.3 + q * 5), 0.007 * (1 - q) + 0.002))
    light_dots(img, c, pts, "#b88aff", "#ffffff", a=0.8)
    return img


# ======================================================================= mana burst
@fx("mana_burst", "法力迸裂", "arcane", frames=32, fps=30, w=352, seed=2903,
    tags=("奧術", "魔法", "爆發", "命中"),
    desc="一個紫色的魔法符印先在中心亮起、轉一圈縮緊，接著碎成一片片發光的符文碎片往外飛射，兩圈紫色光環擴散，中間閃出星芒，適合奧術系命中或法力爆發。")
def mana_burst(c, t, st):
    img = c.blank()
    if t < 0.3:
        k = t / 0.3
        r = 0.42 * (1 - 0.55 * ease_in(k, 2))
        img = add(img, shock(c, 0, 0, r, 0.012, ARC, a=0.5 + 0.5 * k, sig=4), 1.0)
        A = np.arctan2(c.Y, c.X) + k * 3
        R = c.R
        star = smooth(0.02, 0.0, np.abs(R - r * (0.6 + 0.4 * np.abs(np.cos(A * 2.5))))) * smooth(r * 1.05, r * 0.2, R)
        img = add(img, hot(c, star, ARC, sig=3, a=0.8), 1.0)
        img = add(img, hot(c, smooth(0.04 + 0.08 * k, 0.0, R), ARC, sig=6, a=k), 1.0)
        return img
    q = (t - 0.3) / 0.7
    e = ease_out(q, 2.4)
    for k, d0 in enumerate((0.0, 0.1)):
        qq = q - d0
        if 0 < qq < 1:
            img = add(img, shock(c, 0, 0, 0.06 + 0.8 * ease_out(qq, 2.2), 0.016 * (1 - qq) + 0.005, ARC, a=(1 - qq) ** 1.2, sig=5), 1.0)
    if "sh" not in st:
        r = np.random.default_rng(c.seed)
        st["sh"] = [(i / 14 * TAU + r.uniform(-0.15, 0.15), r.uniform(0.5, 0.85), r.uniform(0.05, 0.08), r.uniform(-6, 6)) for i in range(14)]
    cv = Canvas(c)
    for a, L, s, spin in st["sh"]:
        rr = 0.05 + L * e
        x, y = math.cos(a) * rr, math.sin(a) * rr
        al = (1 - q) ** 0.8
        img = add(img, comet(c, x, y, x - math.cos(a) * 0.2, y - math.sin(a) * 0.2, s * 0.6, ARC, sig=4, a=al * 0.85), 1.0)
        cv.sprite("diamond", x, y, s, ang=spin * q + a, fill="#f0d8ff", line="#7a3ad8", alpha=al, lw=0.15)
    img = over(img, cv.layer())
    if q < 0.3:
        k = q / 0.3
        img = add(img, glint(c, 0, 0, 0.55, "#f4e8ff", a=1 - k, rot=0.4), 1.0)
        img = add(img, rays(c, 0, 0, 10, 0.05, 0.6, 12, c.seed, k, "#e8d0ff", a=0.7 * (1 - k)), 1.0)
    return img


# ====================================================================== heavy smash
@fx("heavy_smash", "重擊落地", "impact", frames=32, fps=30, w=448, h=320, seed=2904, anchor=(0.5, 0.62),
    tags=("打擊", "地面", "重擊", "暈眩"),
    desc="重武器砸到地上的瞬間：白色衝擊星芒一閃，地面炸出一圈衝擊環和放射狀裂痕，碎石和塵土往兩邊噴，塵土慢慢落下散開，適合巨人、錘子、大劍的重擊。")
def heavy_smash(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.25
    if t < 0.18:
        k = t / 0.18
        img = add(img, glint(c, 0, gy + 0.05, 0.75 * (1 - 0.4 * k), "#ffffff", a=1 - k, rot=0.0), 1.0)
        img = add(img, hot(c, smooth(0.25 * (1 - k) + 0.03, 0.0, np.hypot(c.X, (c.Y - gy) / 0.5)), DUST, sig=8, a=1 - k), 1.0)
    for k, d0 in enumerate((0.0, 0.08)):
        q = (t - d0) / 0.55
        if 0 < q < 1:
            img = add(img, shock(c, 0, gy, 0.08 + 0.9 * ease_out(q, 2.2), 0.02 * (1 - q) + 0.006, DUST, sy=0.3, a=(1 - q) ** 1.2, sig=5), 1.0)
    if t < 0.55:
        a = 1 - smooth(0.2, 0.55, t)
        A = np.arctan2((c.Y - gy) / 0.3, c.X)
        D = np.hypot(c.X, (c.Y - gy) / 0.3)
        crack = (0.5 + 0.5 * np.cos(A * 8 + (c.noise(6, 0, 0, c.seed) - 0.5) * 4)) ** 26 * smooth(0.7, 0.08, D) * smooth(0.0, 0.06, D)
        img = add(img, hot(c, crack, ("#fff4d8", "#ffd08a", "#c87a3a", "#3a1a0a"), sig=3, a=a), 1.0)
    d = puff_field(c, 0, gy + 0.08, 0.3 + 0.55 * ease_out(t, 2), t * 0.5, c.seed, 0.6, 1.6, Y=(c.Y - gy) / 0.5 + gy) - ease_in(t, 1.5) * 1.3
    img = over(img, cel_volume(c, d * 0.7, ("#5a4a3a", "#8a7058", "#bca07e", "#e8d4b4"), depth=0.03, soft=0.01, alpha=0.8))
    if "r" not in st:
        r = np.random.default_rng(c.seed)
        st["r"] = Particles(r, 18, origin=(0, gy), speed=(1.0, 2.2), angle=(0.3, math.pi - 0.3), size=(0.02, 0.04),
                            life=(0.5, 0.85), drag=0.8, grav=(0, -4.5))
        st["polys"] = [rock_poly(r, 6, 0.35) for _ in range(18)]
    cv = Canvas(c)
    xs, ys, _, _, age, alive = st["r"].at(t)
    for i in np.nonzero(alive)[0]:
        y = max(float(ys[i]), gy - 0.02)
        cv.sprite(st["polys"][i], float(xs[i]), y, float(st["r"].size[i]), ang=float(t * 8 + i), fill="#7a5a44", line="#1a0e08",
                  hi="#c8a880", alpha=float(1 - age[i] ** 3), lw=0.14)
    return over(img, cv.layer())


# ===================================================================== wind barrier
@fx("wind_barrier", "旋風護壁", "wind", frames=36, fps=24, loop=True, w=320, h=352, seed=2905, anchor=(0.5, 0.82),
    tags=("風", "護盾", "持續", "反彈", "循環"),
    desc="角色周圍捲起一圈半透明的青色旋風牆，好幾條發亮的風帶一前一後繞著身體往上轉，夾著葉片和光點，腳下有風環，可循環當擋飛行道具的風盾或閃避提升。")
def wind_barrier(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.7
    H = 1.35
    back_m = np.zeros_like(c.X)
    fronts = []
    for k in range(7):
        pts_f, pts_b = [], []
        h0 = 0.05 + (k * 0.41 % 1) * 0.95
        for j in range(30):
            u = j / 29
            ph = TAU * (t * 2 + k * 0.37) + u * TAU * 0.5
            y = gy + h0 + u * 0.38
            rr = 0.38 + 0.08 * math.sin(k * 1.7)
            p = (math.cos(ph) * rr, y + math.sin(ph) * rr * 0.22)
            (pts_f if math.sin(ph) < 0 else pts_b).append(p)
        for pts, front in ((pts_f, True), (pts_b, False)):
            run = []
            for p in pts + [None]:
                if p is not None and (not run or math.hypot(p[0] - run[-1][0], p[1] - run[-1][1]) < 0.1):
                    run.append(p)
                    continue
                if len(run) > 3:
                    m = stroke_mask(c, [(run[i:i + 2], math.sin(math.pi * (i + 0.5) / len(run)) ** 0.7) for i in range(len(run) - 1)], 0.02)
                    (fronts.append(m) if front else None)
                    if not front:
                        back_m += m
                run = [p] if p is not None else []
    shell = smooth(0.5, 0.2, np.abs(c.X)) * smooth(gy - 0.05, gy + 0.15, c.Y) * smooth(gy + H + 0.1, gy + H - 0.5, c.Y)
    img = add(img, layer(hexc("#7ae8c8"), shell * 0.1), 1.0)
    img = add(img, layer(hexc("#9ff0e0"), np.clip(back_m, 0, 1) * 0.3), 1.0)
    for m in fronts:
        img = add(img, hot(c, m, WIND, sig=4, a=0.85), 1.0)
    img = add(img, shock(c, 0, gy, 0.46, 0.014, WIND, sy=0.22, a=0.7, sig=4), 1.0)
    cv = Canvas(c)
    for i in range(6):
        ph = TAU * (t * 2 + i / 6)
        y = gy + 0.2 + (i * 0.37 % 1) * 1.0
        x = math.cos(ph) * 0.44
        if math.sin(ph) < 0:
            cv.sprite("leaf", x, y + math.sin(ph) * 0.09, 0.045, ang=ph * 2, fill="#8ae070", line="#2a5a1a", lw=0.12, alpha=0.9)
    img = over(img, cv.layer())
    pts = []
    for i in range(12):
        ph = TAU * (t * 3 + i / 12)
        if math.sin(ph) < 0:
            pts.append((math.cos(ph) * 0.45, gy + 0.1 + (i * 0.29 % 1) * 1.2 + math.sin(ph) * 0.1, 0.007))
    light_dots(img, c, pts, "#b8ffe8", "#ffffff", a=0.85)
    return img
