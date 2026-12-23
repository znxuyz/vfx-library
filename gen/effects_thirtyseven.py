"""Batch 37 (2026-12-23): effects for the new auto-cast patterns in the casting preview —
mark-and-detonate rune, travelling knock-up spikes, a tether chain that tightens or snaps,
a global strike with its warning circle, a swap portal pair, a dash afterimage trail and a
snapping thorn trap. All are made to be reused by any project, not only the dungeon."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, add, over
from fxkit import Particles, draw_sparks, stroke_mask, ring, dust_ring_puffs
from shine import hot, shock, rays, glint, comet, taper_mask

TAU = math.tau
CURSE = ("#ffffff", "#f0d8ff", "#b060ff", "#4a1880")
EARTH = ("#ffffff", "#ffe8c0", "#d89a50", "#5a3410")
CHAIN = ("#ffffff", "#ffd0dc", "#ff4a7a", "#701030")
BOLT = ("#ffffff", "#e8f4ff", "#7ab8ff", "#2a48b0")
PORT = ("#ffffff", "#e8e0ff", "#9a7aff", "#30208a")
WIND = ("#ffffff", "#fff4d8", "#ffb84a", "#8a4010")
THORN = ("#ffffff", "#eaffc8", "#8ad050", "#2a5a10")


def _fade(t, a, b):
    return 1 - smooth(a, b, t)


# ===================================================================== mark then detonate
@fx("mark_rune_detonate", "印記引爆", "dark", frames=40, fps=30, w=384, h=384, seed=3701, anchor=(0.5, 0.5),
    tags=("印記", "詛咒", "引爆", "延遲", "標記"),
    desc="紫色詛咒符文圈繞著目標慢慢轉，外圈刻度一格一格亮起來，最後往中心一縮、炸成紫白色的爆光和一圈衝擊波。前半段可以拿來當「已標記」的狀態，整段用在「標記後引爆」的技能。")
def mark_rune_detonate(c, t, st):
    img = c.blank()
    tc = 0.55
    R = 0.62 * (1 - 0.85 * ease_in(smooth(tc - 0.12, tc, t), 2))
    fade_in = smooth(0.0, 0.12, t)
    if t < tc + 0.02:
        rot = t * 4.0
        m = ring(c, R, 0.018) + ring(c, R * 0.78, 0.008) * 0.8
        ang = np.arctan2(c.Y, c.X)
        lit = int(8 * smooth(0.05, tc - 0.12, t) + 0.001)
        ticks = np.zeros_like(c.X)
        for k in range(8):
            a = rot + k * TAU / 8
            d = np.abs(((ang - a + math.pi) % TAU) - math.pi)
            ticks += smooth(0.09, 0.03, d) * smooth(0.06, 0.0, np.abs(c.R - R * 0.89)) * (1.0 if k < lit else 0.3)
        # inner rune: a rotating triangle drawn as strokes
        pts = [(math.cos(-rot * 0.7 + k * TAU / 3) * R * 0.62, math.sin(-rot * 0.7 + k * TAU / 3) * R * 0.62) for k in range(4)]
        tri = stroke_mask(c, [(pts, 1.0)], 0.012)
        img = add(img, hot(c, np.clip(m + ticks + tri * 0.9, 0, 1), CURSE, sig=5, a=0.9 * fade_in), 1.0)
    # detonation
    q = (t - tc) / (1 - tc)
    if q > 0:
        img = add(img, hot(c, smooth(0.32 * (1 - q) ** 0.5 + 0.02, 0.0, c.R), CURSE, sig=10, a=(1 - q) ** 0.8), 1.0)
        img = add(img, shock(c, 0, 0, 0.08 + 0.78 * ease_out(q, 2.5), 0.025, CURSE, a=(1 - q) ** 1.3, sig=6), 1.0)
        img = add(img, rays(c, 0, 0, 9, 0.05, 0.2 + 0.6 * ease_out(q, 2), 10, 3701, q, "#e0b8ff", a=(1 - q) * 0.9), 1.0)
        if q < 0.25:
            img = add(img, glint(c, 0, 0, 0.6 * (1 - q * 3), "#ffffff", a=1.0), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(3702), 26, speed=(0.8, 1.8), size=(0.007, 0.014),
                            life=(0.25, 0.45), delay=(tc, tc + 0.03), drag=2.6)
    draw_sparks(img, c, st["p"], t, hexc("#c890ff") * 1.3, "#ffffff", tail=0.04)
    return img


# ===================================================================== travelling knock-up spikes
@fx("knockup_spikes", "地刺竄出擊飛", "earth", frames=40, fps=30, w=640, h=320, seed=3703, anchor=(0.06, 0.78),
    tags=("地刺", "擊飛", "直線", "土", "控場"),
    desc="一排尖石從左往右一節一節竄出地面，每一根冒出時帶起一小圈塵土和碎石，竄到盡頭最大的一根把東西頂上天。適合「直線前進、打到就擊飛」的技能。")
def knockup_spikes(c, t, st):
    img = c.blank()
    gy = -0.26
    n = 7
    for k in range(n):
        t0 = 0.05 + k * 0.07
        u = (t - t0) / 0.5
        if u <= 0:
            continue
        x = -0.86 + k * 0.27
        big = 1.0 + 0.6 * (k == n - 1)
        grow = ease_out(min(1.0, u / 0.25), 3) * (1 - 0.15 * smooth(0.25, 0.5, u))
        sink = smooth(0.6, 1.0, u)
        hgt = (0.34 + 0.05 * (k % 2)) * big * grow * (1 - sink)
        if hgt > 0.004:
            w = 0.06 * big
            m = taper_mask(c, x, gy, x + 0.03 * ((k % 3) - 1), gy + hgt, w, power=1.0)
            lit = np.where(c.X < x, 1.0, 0.55)
            col = (hexc("#a07448") * lit[..., None] + hexc("#ffe0b0") * (1 - lit[..., None]) * 0.0)
            body = layer(col, m)
            img = over(img, body)
            img = add(img, hot(c, m * smooth(gy + hgt * 0.5, gy + hgt, c.Y), EARTH, sig=3, a=0.5 * (1 - sink)), 1.0)
        if u < 0.6:
            img = dust_ring_puffs(c, img, u / 0.6, gy, 3703 + k, sc=0.2 * big, n=4, cx=x, alpha=0.7)
    # final upward flash at the last spike
    q = (t - (0.05 + (n - 1) * 0.07)) / 0.3
    if 0 < q < 1:
        x = -0.86 + (n - 1) * 0.27
        img = add(img, comet(c, x, gy + 0.2 + 0.25 * ease_out(q), x, gy + 0.05, 0.035, EARTH, sig=5, a=(1 - q)), 1.0)
    if "p" not in st:
        st["p"] = [Particles(np.random.default_rng(3710 + k), 6, origin=(-0.86 + k * 0.27, -0.26), speed=(0.5, 1.1),
                             angle=(0.4, math.pi - 0.4), size=(0.006, 0.012), life=(0.3, 0.5),
                             delay=(0.05 + k * 0.07, 0.07 + k * 0.07), drag=1.0, grav=(0, -3.0)) for k in range(n)]
    for P in st["p"]:
        draw_sparks(img, c, P, t, hexc("#c8a070"), "#fff0d0", tail=0.02)
    return img


# ===================================================================== tether chain
@fx("tether_chain", "鎖鏈連結", "dark", frames=44, fps=30, w=640, h=256, seed=3704, anchor=(0.08, 0.5),
    tags=("鎖鏈", "連結", "吸血", "收緊", "斷裂"),
    desc="一條紅色的光鏈從左邊甩出去扣住右邊，鏈節一閃一閃往左邊流（像在吸東西過來），接著整條繃緊變亮，最後在右端「啪」一聲收緊爆光。也可以只拿中段循環當「連住中」，或從中間斷開的那幾格當「鎖鏈斷了」。")
def tether_chain(c, t, st):
    img = c.blank()
    a, b = (-0.84, 0.0), (0.82, 0.0)
    reach = ease_out(min(1.0, t / 0.15), 3)
    tight = smooth(0.55, 0.78, t)
    end = b[0] * reach + a[0] * (1 - reach)
    sag = 0.1 * (1 - tight)
    n = 22
    links = []
    for k in range(n + 1):
        u = k / n
        x = a[0] + (end - a[0]) * u
        y = -sag * math.sin(math.pi * u) + 0.012 * math.sin(u * 30 + t * 40) * (1 - tight)
        links.append((x, y))
    fade = _fade(t, 0.84, 0.98)
    # dashed chain: alternate segments, phase flows toward the caster
    flow = t * 6.0
    segs = []
    for k in range(n):
        if (k + int(flow * 2)) % 2 == 0:
            segs.append(([links[k], links[k + 1]], 1.0))
    m = stroke_mask(c, segs, 0.022 + 0.012 * tight)
    img = add(img, hot(c, m, CHAIN, sig=4 + 3 * tight, a=(0.8 + 0.4 * tight) * fade), 1.0)
    # pulses running toward caster
    for j in range(3):
        u = 1 - ((t * 2.2 + j / 3) % 1)
        if reach > u:
            px, py = links[int(u * n)]
            img = add(img, glint(c, px, py, 0.08, "#ffd0e0", a=0.8 * fade), 1.0)
    # clasp at the far end
    img = add(img, hot(c, ring(c, 0.05, 0.012, cx=end, cy=0.0), CHAIN, sig=4, a=0.9 * fade), 1.0)
    q = (t - 0.78) / 0.22
    if 0 < q < 1:
        img = add(img, hot(c, smooth(0.14 * (1 - q) + 0.01, 0.0, np.hypot(c.X - b[0], c.Y - b[1])), CHAIN, sig=8, a=(1 - q) ** 0.7), 1.0)
        img = add(img, shock(c, b[0], b[1], 0.04 + 0.3 * ease_out(q, 2), 0.014, CHAIN, a=(1 - q) ** 1.2), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(3705), 18, origin=b, speed=(0.6, 1.4), size=(0.006, 0.012),
                            life=(0.2, 0.4), delay=(0.78, 0.8), drag=2.5)
    draw_sparks(img, c, st["p"], t, hexc("#ff6a9a") * 1.3, "#ffffff", tail=0.03)
    return img


# ===================================================================== global strike with warning
@fx("global_lightning_strike", "預警落雷", "lightning", frames=36, fps=30, w=320, h=512, seed=3706, anchor=(0.5, 0.86),
    tags=("落雷", "預警", "全場", "雷", "範圍"),
    desc="地上先出現一圈閃爍收縮的藍色雷圈（預警），圈縮到最小時一道粗雷從天上劈下來，地面爆白光、裂出一圈電弧。適合全場依序落雷，或任何「先預警、再打下來」的範圍技能。")
def global_lightning_strike(c, t, st):
    img = c.blank()
    gy = -0.98 * c.ar + 0.3
    th = 0.42
    if t < th + 0.05:
        k = smooth(0.0, th, t)
        r = 0.55 - 0.3 * k
        blink = 0.6 + 0.4 * (math.sin(t * 60) > 0)
        D = np.hypot(c.X, (c.Y - gy) / 0.35)
        m = smooth(0.02, 0.0, np.abs(D - r)) + smooth(r, r - 0.02, D) * 0.18 * k
        img = add(img, hot(c, m, BOLT, sig=4, a=0.8 * blink * smooth(0.0, 0.06, t)), 1.0)
    q = (t - th) / (1 - th)
    if q > 0:
        if "bolt" not in st:
            rng = np.random.default_rng(3706)
            pts = [(0.0, c.ar * 1.05)]
            ys = np.linspace(c.ar * 1.05, gy, 11)
            for y in ys[1:]:
                pts.append((rng.uniform(-0.12, 0.12) if y > gy + 0.05 else 0.0, float(y)))
            br = []
            for j in (3, 6):
                x0, y0 = pts[j]
                br.append([(x0, y0), (x0 + rng.choice([-1, 1]) * 0.25, y0 - 0.2), (x0 + rng.choice([-1, 1]) * 0.35, y0 - 0.38)])
            st["bolt"] = (pts, br)
        pts, br = st["bolt"]
        bf = (1 - smooth(0.0, 0.5, q)) * (1.0 if q > 0.2 or int(q * 40) % 2 == 0 else 0.6)
        m = stroke_mask(c, [(pts, 1.0)] + [(p, 0.5) for p in br], 0.03)
        img = add(img, hot(c, m, BOLT, sig=8, a=bf), 1.0)
        D = np.hypot(c.X, (c.Y - gy) / 0.4)
        img = add(img, hot(c, smooth(0.36 * (1 - q) ** 0.6 + 0.02, 0.0, D), BOLT, sig=10, a=(1 - q) ** 0.8), 1.0)
        img = add(img, shock(c, 0, gy, 0.08 + 0.6 * ease_out(q, 2), 0.02, BOLT, sy=0.4, a=(1 - q) ** 1.2), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(3707), 20, origin=(0.0, gy), speed=(0.6, 1.5), angle=(0.2, math.pi - 0.2),
                            size=(0.006, 0.012), life=(0.25, 0.45), delay=(th, th + 0.03), drag=2.0, grav=(0, -2.0))
    draw_sparks(img, c, st["p"], t, hexc("#9ad0ff") * 1.3, "#ffffff", tail=0.03)
    return img


# ===================================================================== swap portal pair
@fx("swap_portal", "換位傳送門", "arcane", frames=40, fps=30, w=640, h=320, seed=3708, anchor=(0.5, 0.6),
    tags=("換位", "傳送", "雙點", "奧術", "位移"),
    desc="左右兩邊同時張開紫色的漩渦門，兩團光點沿著上下兩條弧線交叉飛到對面，到達時兩扇門一起閃白光、收掉。適合「跟目標交換位置」或一進一出的傳送技能。")
def swap_portal(c, t, st):
    img = c.blank()
    P = [(-0.62, -0.05), (0.62, -0.05)]
    open_ = ease_out(min(1.0, t / 0.2), 3) * (1 - ease_in(smooth(0.72, 0.95, t), 2))
    for (x, y) in P:
        if open_ <= 0.01:
            continue
        D = np.hypot((c.X - x) / 0.55, c.Y - y)
        A = np.arctan2(c.Y - y, (c.X - x) / 0.55)
        swirl = 0.5 + 0.5 * np.cos(A * 3 - D * 30 + t * 30)
        r = 0.22 * open_
        fill = smooth(r, r * 0.3, D) * swirl * 0.45
        img = over(img, layer(hexc("#1a0f40"), smooth(r, r * 0.8, D) * 0.85))
        img = add(img, hot(c, np.clip(fill + smooth(0.014, 0.0, np.abs(D - r)) * 1.2, 0, 1), PORT, sig=4, a=0.85), 1.0)
    # crossing motes
    u = smooth(0.25, 0.6, t)
    if 0 < u < 1:
        for s, (a, b) in ((1, (P[0], P[1])), (-1, (P[1], P[0]))):
            x = a[0] + (b[0] - a[0]) * ease_in(u, 1.5)
            y = a[1] + s * 0.28 * math.sin(math.pi * u)
            dx = (b[0] - a[0]) * 0.18
            img = add(img, comet(c, x, y, x - dx, y - s * 0.06 * math.cos(math.pi * u), 0.04, PORT, sig=6), 1.0)
    q = (t - 0.6) / 0.25
    if 0 < q < 1:
        for (x, y) in P:
            img = add(img, hot(c, smooth(0.2 * (1 - q) + 0.01, 0.0, np.hypot(c.X - x, c.Y - y)), PORT, sig=8, a=(1 - q) ** 0.7), 1.0)
            img = add(img, glint(c, x, y, 0.3 * (1 - q), "#ffffff", a=1.0), 1.0)
    return img


# ===================================================================== dash afterimage trail
@fx("dash_afterimage_trail", "突進殘影", "impact", frames=30, fps=30, w=640, h=256, seed=3709, anchor=(0.06, 0.55),
    tags=("突進", "殘影", "衝刺", "速度線", "位移"),
    desc="角色形狀的金色殘影從左往右一個接一個留在路上、越後面越淡，周圍拉出一道道速度線，最前面衝到底時爆一小圈光。疊在任何衝刺、瞬移、連續突進的招式上都適合。")
def dash_afterimage_trail(c, t, st):
    img = c.blank()
    x0, x1 = -0.88, 0.78
    head = x0 + (x1 - x0) * ease_out(min(1.0, t / 0.4), 2.5)
    for k in range(6):
        u = k / 5
        x = x0 + (x1 - x0) * u * 0.92
        if x > head:
            continue
        born = 0.4 * u
        age = max(0.0, t - born)
        a = (0.25 + 0.55 * u) * (1 - smooth(0.0, 0.45, age))
        if a <= 0.01:
            continue
        # a simple figure: head circle + leaning body capsule
        m = smooth(0.06, 0.05, np.hypot(c.X - x - 0.02, c.Y - 0.13))
        body = stroke_mask(c, [([(x - 0.04, -0.2), (x + 0.0, 0.06)], 1.0)], 0.07)
        img = add(img, hot(c, np.clip(m + body, 0, 1), ("#fff4d8", "#ffcf7a", "#ff9a3a", "#8a4010"), sig=5, a=a * 0.55, hdr=1.0), 0.6)
    # speed lines
    rng = np.random.default_rng(3709)
    lines = []
    for j in range(12):
        y = rng.uniform(-0.3, 0.3)
        L = rng.uniform(0.2, 0.5)
        xe = head - rng.uniform(0.0, 0.3)
        lines.append(([(xe - L, y), (xe, y)], rng.uniform(0.4, 1.0)))
    img = add(img, hot(c, stroke_mask(c, lines, 0.006), WIND, sig=3, a=0.6 * (1 - smooth(0.4, 0.8, t))), 1.0)
    q = (t - 0.38) / 0.35
    if 0 < q < 1:
        img = add(img, hot(c, smooth(0.14 * (1 - q) + 0.01, 0.0, np.hypot(c.X - x1, c.Y)), WIND, sig=7, a=(1 - q) ** 0.8), 1.0)
        img = add(img, shock(c, x1, 0.0, 0.05 + 0.22 * ease_out(q, 2), 0.012, WIND, sy=1.3, a=(1 - q)), 1.0)
    return img


# ===================================================================== thorn trap snap
@fx("trap_snap", "荊棘陷阱觸發", "nature", frames=36, fps=30, w=384, h=384, seed=3711, anchor=(0.5, 0.62),
    tags=("陷阱", "荊棘", "纏繞", "自然", "觸發"),
    desc="地上一圈綠色虛線陷阱慢慢呼吸發光（待機），觸發時圈邊一整排荊棘猛地合起來往中間咬，綠光一閃、葉片碎片噴出，留下一圈纏住的藤蔓光。前段可以循環當「埋好的陷阱」。")
def trap_snap(c, t, st):
    img = c.blank()
    gy = -0.15
    snap = 0.42
    D = np.hypot(c.X, (c.Y - gy) / 0.42)
    A = np.arctan2((c.Y - gy) / 0.42, c.X)
    if t < snap + 0.1:
        breathe = 0.6 + 0.4 * math.sin(t * 14)
        dash = (np.cos(A * 16 + t * 4) > 0).astype(np.float32)
        m = smooth(0.015, 0.0, np.abs(D - 0.6)) * dash
        img = add(img, hot(c, m, THORN, sig=4, a=0.7 * breathe * (1 - smooth(snap, snap + 0.1, t))), 1.0)
    q = (t - snap) / (1 - snap)
    if q > 0:
        close = ease_out(min(1.0, q / 0.18), 3)
        paths = []
        for k in range(14):
            a = k * TAU / 14
            r0 = 0.62
            r1 = 0.62 - 0.42 * close
            bx, by = math.cos(a) * r0, gy + math.sin(a) * r0 * 0.42
            tip = (math.cos(a + 0.18) * r1, gy + math.sin(a + 0.18) * r1 * 0.42 + 0.18 * close)
            paths.append(([(bx, by), ((bx + tip[0]) / 2, (by + tip[1]) / 2 + 0.06), tip], 1.0))
        hold = 1 - smooth(0.55, 1.0, q)
        m = stroke_mask(c, paths, 0.02)
        img = over(img, layer(hexc("#3a6a20"), m * hold))
        img = add(img, hot(c, m, THORN, sig=3, a=0.6 * hold), 1.0)
        img = add(img, hot(c, smooth(0.25 * (1 - q) + 0.02, 0.0, D), THORN, sig=8, a=(1 - q) ** 1.0 * 0.9), 1.0)
        img = add(img, hot(c, smooth(0.02, 0.0, np.abs(D - 0.22)), THORN, sig=4, a=0.7 * hold), 1.0)
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(3712), 22, origin=(0.0, gy + 0.05), speed=(0.5, 1.2),
                            angle=(0.2, math.pi - 0.2), size=(0.007, 0.014), life=(0.3, 0.5),
                            delay=(snap, snap + 0.04), drag=1.5, grav=(0, -2.2))
    draw_sparks(img, c, st["p"], t, hexc("#9ae060"), "#f0ffd8", tail=0.02)
    return img
