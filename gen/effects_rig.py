"""Seventh batch: rig-driven character effects for the demo character hero.

The slash sheets share the rig's frame (320x256) and anchor, so a game can
play the character (from library/rigs/hero.json, or the baked hero sheets)
and spawn each slash at the same point when the animation event fires.
"""
import math
import numpy as np
from PIL import Image, ImageDraw

from core import TAU, hexc, smooth, layer, over, add, toon, bloom, blur, ease_out
from fxkit import Particles, flash
from registry import fx
from sprites import Canvas
from hero import hero, HERO

FW, FH = HERO["frame"]["width"], HERO["frame"]["height"]
ANCHOR = HERO["frame"]["anchor"]
SS = 3
COMBO = HERO["anims"]["combo3"]
NC = COMBO["frames"]

# (start t, end t, palette, spark t, width scale)
HITS = {
    "a": (0.10, 0.20, ("#2f7dff", "#8fe6ff", "#ffffff"), 0.16, 1.0),
    "b": (0.28, 0.38, ("#2f7dff", "#8fe6ff", "#ffffff"), 0.33, 1.0),
    "c": (0.56, 0.64, ("#ff6a1a", "#ffcf3a", "#fff8dc"), None, 1.12),
}


def origin(fw=FW, fh=FH, anchor=ANCHOR):
    return (anchor[0] * fw, anchor[1] * fh)


def to_e(c, p, fw=FW):
    """frame px -> effect coords."""
    return (p[0] / fw * 2 - 1, (c.h / 2 - p[1]) / (fw / 2))


def world_at(anim, t, org):
    pose, root = hero.sample(anim, t)
    return hero.world(pose, root, org)


def char_layer(c, anim, t, org, tint=None, alpha=1.0):
    return hero.draw((c.w, c.h), c.ss, world_at(anim, t, org), tint=tint, alpha=alpha)


def trail(c, t, hit, org, Lt=0.085):
    ws, we, cols, _, wsc = HITS[hit]
    t1 = min(t, we)
    t0 = max(ws, t - Lt)
    if t1 <= t0 + 1e-4:
        return None
    K = 40
    taus = np.linspace(t0, t1, K)
    vs = [0.12, 0.3, 0.46, 0.6, 0.72, 0.82, 0.9, 0.96, 1.0]
    pts = []
    for tau in taus:
        w = world_at("combo3", tau, org)
        row = []
        for v in vs:
            lx = 16 + 56 * v * wsc
            row.append(hero.point(w, "sword", lx, 0))
        pts.append(row)
    im = Image.new("L", (c.W, c.H), 0)
    d = ImageDraw.Draw(im)
    s = c.ss
    for k in range(K - 1):
        fresh = ((k + 1) / (K - 1)) ** 0.8
        for j in range(len(vs) - 1):
            val = fresh * (0.35 + 0.65 * ((vs[j] + vs[j + 1]) / 2) ** 1.5)
            q = [pts[k][j], pts[k + 1][j], pts[k + 1][j + 1], pts[k][j + 1]]
            d.polygon([(x * s, y * s) for x, y in q], fill=int(val * 255))
    m = np.asarray(im, np.float32) / 255
    m = blur(m, 2.2 * s)
    fade = 1 - smooth(we, we + Lt, t) * 0.6
    m = m * fade
    from shine import hot, light_dots, glint
    far = "#a02a00" if hit == "c" else "#1a2a9a"
    img = hot(c, m * 1.25, (cols[2], cols[1], cols[0], far), sig=4.5 * s, a=1.0, hdr=1.35)
    img = over(img, toon(m, [(0.55, cols[1]), (0.8, cols[2])]))
    # sparkles shed from the blade's outer edge, a glint riding the tip
    rng = np.random.default_rng(int(t1 * 1000) % 997)
    for k in range(0, K - 1, 3):
        if rng.random() < 0.6:
            x, y = to_e(c, pts[k][-1])
            off = rng.uniform(0.0, 0.06)
            light_dots(img, c, [(x + off * rng.uniform(-1, 1), y + off * rng.uniform(-1, 1), 0.006 + 0.008 * rng.random())],
                       cols[1], a=fade * (k + 1) / K)
    if t <= we:
        x, y = to_e(c, pts[-1][-1])
        img = add(img, glint(c, x, y, 0.16 * wsc, "#ffffff", a=fade, rot=t * 9), 1.0)
    return img


def spark(c, t, hit, org, cv):
    ws, we, cols, ts, _ = HITS[hit]
    if ts is None:
        return
    q = (t - ts) / 0.12
    if not 0 <= q < 1:
        return
    w = world_at("combo3", ts, org)
    x, y = to_e(c, hero.point(w, "sword", 60, 0))
    s = 0.2 * (1 - ease_out(q, 2)) + 0.02
    from shine import shock, rays, glint
    st_img = cv.__dict__.setdefault("_glow", [])
    pal = ("#ffffff", cols[1], cols[0], "#1a2a9a")
    st_img.append(shock(c, x, y, 0.05 + 0.4 * ease_out(q, 2.5), 0.012, pal, a=(1 - q) * 1.2, sig=4))
    st_img.append(rays(c, x, y, 9, 0.04, 0.5 * (1 - q * 0.5), 8, 77, q * 2, cols[1], a=(1 - q)))
    st_img.append(glint(c, x, y, 0.4 * (1 - q * 0.6), "#ffffff", a=1 - q, rot=0.3))
    st_img.append(flash(c, 0.25 * (1 - q) + 0.02, "#ffffff", (1 - q) * 0.8, x, y))
    cv.sprite("star4", x, y, s * 1.4, ang=0.3, fill="#ffffff", line=cols[0], alpha=1 - q, lw=0.1)
    cv.sprite("star4", x, y, s * 0.9, ang=0.3 + math.pi / 4, fill=cols[1], line=cols[0], alpha=1 - q, lw=0.12)
    for j in range(6):
        a = TAU * j / 6 + 0.5
        r = 0.08 + 0.25 * ease_out(q, 2)
        cv.sprite("diamond", x + math.cos(a) * r, y + math.sin(a) * r, 0.03 * (1 - q) + 0.005, ang=a - math.pi / 2,
                  fill="#ffffff", line=cols[0], alpha=1 - q)


def slam(c, t, org, st, img, cv):
    tl = HITS["c"][1]
    b = (t - tl) / 0.3
    if not 0 <= b < 1:
        return img
    w = world_at("combo3", tl, org)
    tip = hero.point(w, "sword", 66, 0)
    gx_px, gy_px = tip[0], org[1]
    x, y = to_e(c, (gx_px, gy_px))
    e = ease_out(b, 2)
    G = np.hypot(c.X - x, (c.Y - y) * 3.2)
    ring = smooth(0.045, 0.0, np.abs(G - (0.1 + 0.85 * e))) * (1 - b) ** 1.3
    img = over(img, layer(hexc("#ff8a2a"), smooth(0.6 * e + 0.12, 0.0, G) * (1 - b) ** 1.5 * 0.5))
    from shine import hot, rays, glint, light_dots
    GOLD = ("#ffffff", "#ffe27a", "#ff8a1a", "#8a2a00")
    img = add(img, hot(c, np.clip(ring * 1.4, 0, 1), GOLD, sig=4 * c.ss, a=1.0), 1.0)
    ring2 = smooth(0.03, 0.0, np.abs(G - (0.05 + 1.2 * ease_out(min(1, b * 1.4), 2)))) * (1 - min(1, b * 1.4))
    img = add(img, hot(c, ring2, GOLD, sig=3 * c.ss, a=0.8), 1.0)
    img = add(img, rays(c, x, y + 0.05, 10, 0.05, 0.75 * (1 - b * 0.6), 7, 33, b * 2, "#ffd060", a=(1 - b) ** 1.5), 1.0)
    img = add(img, glint(c, x, y + 0.06, 0.55 * (1 - b * 0.7), "#ffffff", a=(1 - smooth(0.0, 0.5, b)), rot=0.25), 1.0)
    for i in range(18):
        a = 0.2 + (math.pi - 0.4) * i / 17
        d = (0.15 + 0.75 * ease_out(b, 2)) * (0.6 + 0.4 * ((i * 7) % 5) / 4)
        hh = math.sin(a) * d * 0.55 - 1.2 * b * b
        light_dots(img, c, [(x + math.cos(a) * d * 1.2, y + 0.03 + hh, 0.007 + 0.004 * (i % 3))], "#ffc04a",
                   a=(1 - b))
    # light pillar rising from the impact
    pil = smooth(0.09 * (1 - b) + 0.01, 0.0, np.abs(c.X - x)) * smooth(-0.05, 0.05, c.Y - y) * \
        smooth(0.9 * (1 - b) + 0.1, 0.0, c.Y - y) * (1 - smooth(0.0, 0.6, b))
    img = add(img, layer(hexc("#ffe7a0"), pil), 0.7)
    img = add(img, flash(c, 0.3 * (1 - b) + 0.04, "#fff8dc", 1 - smooth(0, 0.35, b), x, y + 0.04), 0.8)
    if "rk" not in st:
        st["rk"] = Particles(np.random.default_rng(7), 14, origin=(x, y), speed=(0.9, 1.9),
                             angle=(0.35, math.pi - 0.35), size=(0.02, 0.036), life=(0.5, 0.9), drag=1.2,
                             grav=(0, -3.2))
    P = st["rk"]
    px, py, vx, vy, age, alive = P.at(b * 0.8)
    for i in np.nonzero(alive)[0]:
        cv.sprite("diamond", float(px[i]), float(py[i]), float(P.size[i] * 1.5), ang=float(P.r[i] * 6 + b * 5),
                  fill="#8a6a52", line="#2a1a14", alpha=float(1 - age[i]))
    for j, (dx, r0) in enumerate([(-0.3, 0.09), (0.3, 0.1), (-0.12, 0.08), (0.14, 0.08), (0.48, 0.06), (-0.46, 0.06)]):
        r = r0 * (0.6 + 0.9 * e)
        cv.ellipse(x + dx * (0.5 + 0.9 * e), y + 0.03 + 0.05 * e, r, fill="#e8d6bc", line="#8a6a4a", width=0.006,
                   alpha=(1 - b) ** 1.4 * 0.6)
    return img


def _fx_layers(c, t, st, hits, org):
    img = c.blank()
    cv = Canvas(c)
    for h in hits:
        tr = trail(c, t, h, org)
        if tr is not None:
            img = add(img, tr, 1.0)
        spark(c, t, h, org, cv)
        for g in cv.__dict__.pop("_glow", []):
            img = add(img, g, 1.0)
        if h == "c":
            img = slam(c, t, org, st, img, cv)
    return img, cv


# ---------------------------------------------------------------- sheets
@fx("hero_idle", "小劍士・待機", "character", frames=32, fps=24, loop=True, w=FW, h=FH, seed=1101, ss=SS,
    tags=("角色", "骨架", "待機", "劍士"), anchor=tuple(ANCHOR),
    desc="骨架做的 Q 版小劍士，拿劍站著輕輕呼吸。骨架檔在 library/rigs/hero.json，可以自己換衣服顏色或加動作。")
def hero_idle(c, t, st):
    return char_layer(c, "idle", t, origin())


@fx("sword_combo_3hit", "劍技三連擊（含角色）", "character", frames=NC, fps=30, w=FW, h=FH, seed=1102, ss=SS,
    tags=("角色", "劍", "三連擊", "斬擊", "大招"), anchor=tuple(ANCHOR),
    desc="小劍士橫斬、上挑，再跳起來重劈落地，三道刀光跟著劍尖畫出來，最後一擊震出碎石和塵土。角色和特效烘在同一張。")
def sword_combo_3hit(c, t, st):
    org = origin()
    fxl, cv = _fx_layers(c, t, st, "abc", org)
    fxl = bloom(over(fxl, cv.layer()), (3, 9, 20), 0.3, 0.85)
    return over(char_layer(c, "combo3", t, org), fxl)


def _slash_sheet(hit, n):
    s0 = COMBO["events"]["abc".index(hit)]["frame"]

    def fn(c, t, st):
        # sheet frame j == combo frame s0 + j
        tt = (s0 + t * (n - 1)) / (NC - 1)
        fxl, cv = _fx_layers(c, tt, st, hit, origin())
        return bloom(over(fxl, cv.layer()), (3, 9, 20), 0.3, 0.85)
    return fn


for _h, _n, _nm, _d in [
    ("a", 10, "劍光・橫斬", "劍技三連擊的第一刀：由後上方往前下方的藍白刀光，打中的位置爆出星芒。"),
    ("b", 10, "劍光・上挑", "劍技三連擊的第二刀：由下往上挑起的藍白刀光，帶星芒。"),
    ("c", 19, "劍光・重劈落地", "劍技三連擊的最後一擊：金色的大刀光從頭頂劈到地上，震出光圈、碎石和塵土。"),
]:
    fx(f"sword_slash_{_h}", _nm, "character", frames=_n, fps=30, w=FW, h=FH, seed=1110, ss=2,
       tags=("劍", "斬擊", "骨架", "刀光"), anchor=tuple(ANCHOR),
       desc=_d + "跟小劍士同框同錨點，在動作事件的那一格播放就會對準劍。")(_slash_sheet(_h, _n))


@fx("hero_dash", "小劍士・衝刺殘影", "character", frames=28, fps=30, w=384, h=256, seed=1103, ss=SS,
    tags=("角色", "衝刺", "殘影", "位移"), anchor=(0.5, 0.92),
    desc="小劍士壓低身子往前衝，身後拖著三個淡藍殘影和速度線，衝完收回站姿。角色位移已經畫在圖裡。")
def hero_dash(c, t, st):
    org = origin(384, 256, (0.5, 0.92))
    img = c.blank()
    # speed lines
    cv = Canvas(c)
    if 0.12 < t < 0.6:
        q = (t - 0.12) / 0.48
        w = world_at("dash", t, org)
        cx, cy = to_e(c, (w["pelvis"][0], w["pelvis"][1]), 384)
        rng = np.random.default_rng(3)
        for j in range(7):
            yy = cy + rng.uniform(-0.28, 0.3)
            L = rng.uniform(0.3, 0.6)
            x0 = cx - 0.15 - rng.uniform(0, 0.25)
            cv.line(x0 - L, yy, x0, yy, 0.012, "#7fc8ff", math.sin(q * math.pi))
    img = over(img, cv.layer())
    for k, lag in ((3, 0.12), (2, 0.08), (1, 0.04)):
        tg = t - lag
        if tg > 0.1 and t < 0.75:
            a = 0.62 * (1 - k / 4.5) * (1 - smooth(0.5, 0.75, t))
            img = over(img, char_layer(c, "dash", tg, org, tint=("#7fd0ff", 0.75), alpha=a))
    img = over(img, char_layer(c, "dash", t, org))
    # take-off dust
    cv = Canvas(c)
    q = (t - 0.1) / 0.4
    if 0 <= q < 1:
        x, y = to_e(c, (org[0] - 120, org[1]), 384)
        for dx, r0 in ((-0.06, 0.05), (0.02, 0.06), (-0.14, 0.04)):
            cv.ellipse(x + dx - 0.1 * q, y + 0.02 + 0.04 * q, r0 * (0.6 + q), fill="#d9c7b0", line="#6a4f3a",
                       width=0.005, alpha=(1 - q) * 0.8)
    img = over(img, cv.layer())
    return img
