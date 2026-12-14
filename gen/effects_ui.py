"""Projectiles (looping, flying right) and UI feedback pops."""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in
from fxkit import flash
from registry import fx
from sprites import Canvas


# ================================================================ projectiles
def _projectile(c, t, st, bands, glow, spark, spark_line, head_x=0.5, r=0.14, tail=1.25, seed=0, shape="star4"):
    X, Y = c.X, c.Y
    img = c.blank()
    u = (head_x - X) / tail  # 0 at head .. 1 at tail end
    flow = c.noise(1.0, t * 2, 0, seed, X=X * 2.2, Y=Y * 5.0)  # integer offset -> seamless
    flick = c.noise(1.0, t * 3, 0.5, seed + 1, X=X * 1.2, Y=Y * 2.0)
    w = r * np.clip(1 - u, 0, 1) ** 0.8 * 0.95
    tailv = np.where((u > 0) & (u < 1), 1 - np.abs(Y + 0.03 * np.sin(u * 7 - TAU * t * 2)) / np.maximum(w, 1e-3), -3.0)
    tailv = tailv + (flow - 0.5) * 1.1 - u * 0.6
    head = 1 - np.hypot(X - head_x, Y) / (r * (1 + 0.06 * math.sin(TAU * t * 3))) + (flick - 0.5) * 0.4
    v = np.maximum(tailv, head)
    img = over(img, layer(hexc(glow), smooth(-0.9, 0.3, v) * 0.3))
    img = over(img, toon(v, bands))
    if "sp" not in st:
        rng = np.random.default_rng(c.seed + seed)
        st["sp"] = [(rng.random(), int(rng.choice([1, 2])), rng.normal(0, 0.06), rng.uniform(0.02, 0.04),
                     rng.random()) for _ in range(14)]
    cv = Canvas(c)
    for ph, k, dy, sz, rr in st["sp"]:
        a = (t * k + ph) % 1
        x = head_x - 0.1 - a * tail * 1.05
        y = dy * (1 + a * 2) + 0.03 * math.sin(TAU * (a + rr))
        cv.sprite(shape, x, y, sz * (1 - a) + 0.006, ang=a * 4 + rr * 6, fill=spark, line=spark_line,
                  alpha=1 - a ** 1.5)
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.35, 0.8)


@fx("magic_missile", "魔法飛彈", "projectile", frames=24, fps=30, loop=True, w=320, h=160, seed=601,
    tags=("飛行道具", "魔法", "子彈", "持續"), desc="往右飛的紫色魔力彈，後面拖著流動的尾巴和小星光，原地循環，位置由程式移動。",
    anchor=(0.75, 0.5))
def magic_missile(c, t, st):
    return _projectile(c, t, st, [(0.0, "#5a2bd6"), (0.3, "#9d6dff"), (0.6, "#dcc8ff"), (0.82, "#ffffff")],
                       "#8a5cff", "#efe4ff", "#6d3df0", seed=3)


@fx("comet_fire", "火焰彗星", "projectile", frames=24, fps=30, loop=True, w=320, h=160, seed=602,
    tags=("飛行道具", "火", "流星", "持續"), desc="往右飛的火焰彗星，尾巴翻騰還會掉火星，原地循環，可當火球技能或流星。",
    anchor=(0.75, 0.5))
def comet_fire(c, t, st):
    return _projectile(c, t, st, [(0.0, "#c8321e"), (0.28, "#ff7a1f"), (0.55, "#ffc94a"), (0.8, "#fff6d0")],
                       "#ff6a1f", "#ffd27a", "#c8421e", r=0.15, tail=1.35, seed=7, shape="diamond")


@fx("frost_arrow", "冰晶箭", "projectile", frames=24, fps=30, loop=True, w=320, h=160, seed=603,
    tags=("飛行道具", "冰", "箭", "持續"), desc="往右飛的冰晶箭頭，後面拖著霜氣和小冰屑，原地循環。", anchor=(0.75, 0.5))
def frost_arrow(c, t, st):
    img = _projectile(c, t, st, [(0.0, "#2a7fd0"), (0.3, "#6fd0ff"), (0.6, "#d6f6ff"), (0.85, "#ffffff")],
                      "#5ac8ff", "#e8fbff", "#3b8fd8", head_x=0.42, r=0.09, tail=1.0, seed=11, shape="diamond")
    cv = Canvas(c)
    pts = [(1, 0), (-0.25, 0.42), (-0.05, 0), (-0.25, -0.42)]
    cv.sprite(pts, 0.56, 0.0, 0.2, fill="#bff0ff", line="#1d5fa8", hi="#ffffff", lw=0.12)
    return over(img, cv.layer())


# ======================================================================== UI
@fx("coin_pop", "金幣彈出", "ui", frames=32, fps=30, w=256, seed=611,
    tags=("金幣", "獎勵", "UI", "得分"), desc="金幣從下面跳出來，邊轉邊發亮，冒出小閃光後往上淡出，適合撿到錢或得分。")
def coin_pop(c, t, st):
    img = c.blank()
    a = min(1, t / 0.35)
    y = -0.6 + 0.85 * ease_out(a, 3) + 0.35 * ease_in(smooth(0.7, 1.0, t), 2)
    al = 1 - smooth(0.8, 1.0, t)
    spin = math.cos(TAU * t * 1.5)
    sx = max(0.08, abs(spin))
    face = "#ffcf3a" if spin > 0 else "#e8a91c"
    from shine import rays, shock, glint, light_dots, hot
    GOLD = ("#ffffff", "#ffe27a", "#ffaa1a", "#8a4a00")
    # gold light behind the coin
    gl = smooth(0.15, 0.35, t) * al
    img = add(img, layer(hexc("#ffb020"), smooth(0.6, 0.0, np.hypot(c.X, c.Y - y)) * 0.35 * gl), 1.0)
    img = add(img, rays(c, 0, y, 8, 0.2, 0.85, 7, c.seed, t * 3, "#ffd860", a=gl * 0.8), 1.0)
    rim = smooth(0.03, 0.0, np.abs(np.hypot(c.X / max(0.08, sx), c.Y - y) - 0.3)) * smooth(0.0, 0.1, t)
    img = add(img, hot(c, rim, GOLD, sig=5, a=al * 0.8), 1.0)
    pk = smooth(0.3, 0.36, t)
    if 0.3 < t < 0.75:
        q = (t - 0.3) / 0.45
        img = add(img, shock(c, 0, y, 0.3 + 0.5 * ease_out(q, 2.5), 0.012, GOLD, a=(1 - q) * pk, sig=4), 1.0)
    cv = Canvas(c)
    if 0.25 < t < 0.75:
        b = (t - 0.25) / 0.5
        img = over(img, layer(hexc("#fff1a8"), smooth(0.45, 0.0, np.hypot(c.X, c.Y - y)) * 0.35 * math.sin(math.pi * b)))
        for j in range(6):
            ang = TAU * j / 6 + 0.3
            d = 0.3 + 0.2 * ease_out(b, 2)
            cv.sprite("star4", math.cos(ang) * d, y + math.sin(ang) * d, 0.05 * math.sin(math.pi * b) + 0.005,
                      fill="#fffbe0", line="#d08a00", alpha=al)
    cv.sprite("disc", 0, y, 0.3, fill=face, line="#8a4b00", hi="#fff2b0" if spin > 0 else None, alpha=al, sx=sx, lw=0.1,
              shine=-0.4 + 1.4 * smooth(0.35, 0.6, t) if spin > 0 else None)
    if sx > 0.35:
        cv.sprite("star5", 0, y, 0.13, fill="#f0b020", line="#a8620a", alpha=al, sx=sx, lw=0.18)
    img = over(img, cv.layer())
    if spin > 0.6:
        img = add(img, glint(c, -0.1 * sx, y + 0.1, 0.25, "#ffffff", a=al * smooth(0.6, 0.95, spin), rot=0.3), 1.0)
    for i in range(14):
        ph = (t * 1.4 + i / 14) % 1.0
        if t > 0.2:
            x = 0.42 * math.sin(i * 2.4 + ph)
            light_dots(img, c, [(x, y - 0.3 + ph * 0.8, 0.008 + 0.005 * (i % 3))], "#ffd860",
                       a=al * smooth(0.2, 0.3, t) * math.sin(ph * math.pi))
    return img


@fx("heart_pop", "愛心彈出", "ui", frames=32, fps=30, w=256, seed=612,
    tags=("愛心", "回血", "UI", "好感"), desc="大愛心彈一下，旁邊飄出幾顆小愛心，最後縮小消失，適合回血、按讚或好感度上升。")
def heart_pop(c, t, st):
    img = c.blank()
    a = t / 0.3
    if a < 1:
        s = ease_out(a, 3) * (1 + 0.25 * math.sin(a * math.pi))
    else:
        s = 1 + 0.06 * math.sin(TAU * (t - 0.3) * 3) * (1 - smooth(0.3, 0.7, t))
    s *= 1 - ease_in(smooth(0.78, 1.0, t), 2)
    cv = Canvas(c)
    rng = np.random.default_rng(4)
    for j in range(7):
        b = (t - 0.18 - 0.03 * j) / 0.6
        if 0 < b < 1:
            ang = math.pi / 2 + rng.uniform(-1.3, 1.3)
            d = 0.25 + 0.45 * ease_out(b, 2)
            cv.sprite("heart", math.cos(ang) * d, math.sin(ang) * d + 0.15 * b, 0.07 * (1 - b * 0.5),
                      ang=rng.uniform(-0.4, 0.4), fill="#ff7aa2", line="#a3194a", hi="#ffd0de", alpha=1 - b ** 2)
    img = over(img, layer(hexc("#ffb3c8"), smooth(0.6 * max(s, 0.01), 0, c.R) * 0.3 * min(1, s)))
    cv.sprite("heart", 0, 0, 0.42 * s, fill="#ff4d7d", line="#8f0f3c", hi="#ffc2d3", lw=0.11,
              shine=-0.4 + 1.6 * smooth(0.3, 0.6, t))
    img = over(img, cv.layer())
    return bloom(img, (3, 8, 16), 0.2, 0.88)


def _burst_poly(rng, n, jit):
    pts = []
    for i in range(n * 2):
        a = math.pi / 2 + math.pi * i / n + rng.uniform(-0.08, 0.08)
        r = (1.0 + rng.uniform(-jit, jit * 0.5)) if i % 2 == 0 else 0.62 + rng.uniform(-0.06, 0.06)
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


@fx("combo_burst", "連擊爆框", "ui", frames=24, fps=30, w=256, seed=613,
    tags=("連擊", "打擊", "漫畫", "UI"), desc="漫畫風的鋸齒爆炸框一下彈開，加上放射速度線，可以在上面疊連擊數字或文字。")
def combo_burst(c, t, st):
    if "p" not in st:
        rng = np.random.default_rng(c.seed)
        st["p"] = (_burst_poly(rng, 13, 0.3), _burst_poly(rng, 11, 0.25))
    outer, inner = st["p"]
    img = c.blank()
    a = min(1, t / 0.22)
    s = ease_out(a, 3) * (1 + 0.18 * math.exp(-4 * a) * math.sin(a * 12))
    s *= 1 - ease_in(smooth(0.75, 1.0, t), 3)
    rot = 0.08 * t
    cv = Canvas(c)
    # speed lines
    rng = np.random.default_rng(3)
    for j in range(16):
        ang = TAU * j / 16 + rng.uniform(-0.1, 0.1)
        r0 = 0.55 + 0.3 * ease_out(t, 2)
        L = 0.2 * (1 - smooth(0.4, 0.9, t)) * rng.uniform(0.6, 1.2)
        if L > 0.01:
            cv.line(math.cos(ang) * r0, math.sin(ang) * r0, math.cos(ang) * (r0 + L), math.sin(ang) * (r0 + L),
                    0.02, "#3a1a10", alpha=min(1, a * 2))
    cv.sprite(outer, 0, 0, 0.62 * s, ang=rot, fill="#ff6a2a", line="#3a1a10", lw=0.06)
    cv.sprite(inner, 0, 0, 0.46 * s, ang=-rot * 2, fill="#ffd23a", line="#c24a10", hi="#fff6c8", lw=0.05)
    img = over(img, cv.layer())
    return img
