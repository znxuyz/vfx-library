"""Oriental theme: ink brush slash, burning talisman, spirit wisps, sakura storm."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, blur, ease_out, ease_in, mask_from_pil
from fxkit import cel_volume, flash
from registry import fx
from sprites import Canvas

FONT_CJK = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
INK = "#15131c"
VERMILION = "#d8392b"


# ================================================================ ink slash
@fx("ink_slash", "水墨斬", "oriental", frames=28, fps=30, w=320, seed=501,
    tags=("水墨", "斬擊", "東方", "武俠"), desc="一筆黑色毛筆弧線劃過，邊緣有飛白和墨點，夾幾滴朱紅，最後像墨被吸乾一樣散掉。")
def ink_slash(c, t, st):
    X, Y = c.X, c.Y
    cx, cy, r = -0.12, -0.32, 0.86
    a0, a1 = math.radians(150), math.radians(10)
    R = np.hypot(X - cx, Y - cy)
    A = np.arctan2(Y - cy, X - cx)
    s = (a0 - A) / (a0 - a1)  # 0..1 along the stroke
    across = (R - r)
    reveal = ease_out(min(1, t / 0.32), 3)
    thick = 0.11 * np.clip(np.sin(np.clip(s, 0, 1) * math.pi), 0, 1) ** 0.6 * (1 - 0.35 * s)
    bristle = c.noise(1.0, 0, 0, 11, X=s * 3.0, Y=across * 40)
    dry = c.noise(1.0, 0.5, 0, 12, X=s * 14, Y=across * 70)
    erode = smooth(0.4, 1.0, t)
    body = 1 - np.abs(across) / np.maximum(thick, 1e-3)
    body = body - (bristle - 0.5) * 0.9 - smooth(0.55, 0.95, s) * (dry - 0.35) * 1.4
    body = body - erode * (1.3 * c.noise(2.0, 0, 0, 13) + 0.2)
    head = smooth(reveal + 0.02, reveal - 0.03, s) * smooth(-0.02, 0.02, s)
    v = np.where((s > -0.05) & (s < 1.05), body, -1.0) - (1 - head) * 3
    img = c.blank()
    halo = blur(np.clip(v + 0.3, 0, 1), 4 * c.ss)
    img = over(img, layer(hexc("#ece3d2"), np.clip(halo * 2.2, 0, 1) * 0.5 * (1 - smooth(0.5, 0.95, t))))
    img = over(img, toon(v, [(0.0, "#3a3546"), (0.18, INK)]))
    # splatter
    if "sp" not in st:
        rng = np.random.default_rng(c.seed)
        st["sp"] = [(rng.uniform(0.15, 0.95), rng.normal(0, 0.12), rng.uniform(0.008, 0.03),
                     rng.random() < 0.18) for _ in range(34)]
    cv = Canvas(c)
    for ss, off, rad, red in st["sp"]:
        if ss > reveal:
            continue
        ang = a0 - ss * (a0 - a1)
        k = r + off + np.sign(off) * 0.08 * ease_out(min(1, (t - ss * 0.32) / 0.3), 2)
        al = 1 - smooth(0.55, 0.95, t)
        cv.ellipse(cx + math.cos(ang) * k, cy + math.sin(ang) * k, rad * (1 - 0.5 * erode),
                   fill=VERMILION if red else INK, alpha=al)
    img = over(img, cv.layer())
    return img


# =========================================================== talisman burn
def _talisman_art(W, H):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pw, ph = int(W * 0.42), int(H * 0.72)
    x0, y0 = (W - pw) // 2, int(H * 0.1)
    d.rectangle([x0, y0, x0 + pw, y0 + ph], fill=(244, 214, 92, 255), outline=(150, 92, 20, 255),
                width=max(2, W // 160))
    m = pw * 0.08
    d.rectangle([x0 + m, y0 + m, x0 + pw - m, y0 + ph - m], outline=(200, 40, 30, 255), width=max(2, W // 110))
    font = ImageFont.truetype(FONT_CJK, int(pw * 0.5))
    for i, ch in enumerate("敕令"):
        bb = d.textbbox((0, 0), ch, font=font)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        d.text((W / 2 - tw / 2 - bb[0], y0 + ph * (0.14 + 0.3 * i) - bb[1]), ch, font=font, fill=(200, 30, 26, 255))
    # squiggle tail
    pts = []
    for k in range(40):
        u = k / 39
        pts.append((W / 2 + math.sin(u * 13) * pw * 0.16 * (1 - u * 0.5), y0 + ph * (0.74 + 0.2 * u)))
    d.line(pts, fill=(200, 30, 26, 255), width=max(2, W // 90))
    return np.asarray(im, np.float32) / 255.0, (x0, y0, pw, ph)


@fx("talisman_burn", "符咒燃燒", "oriental", frames=40, fps=30, w=256, h=320, seed=502,
    tags=("符咒", "東方", "法術", "燃燒"), desc="黃色符紙浮起，紅字發光，火從下往上把符燒掉，留下火星，最後化成一道藍光。")
def talisman_burn(c, t, st):
    if "art" not in st:
        st["art"] = _talisman_art(c.W, c.H)
    art, (x0, y0, pw, ph) = st["art"]
    H = c.H
    bob = int(math.sin(TAU * t * 0.8) * 0.012 * H)
    rows = (np.arange(H)[:, None] - bob) / H  # 0 top .. 1 bottom (paper space)
    top_f, bot_f = y0 / H, (y0 + ph) / H
    burn = top_f + (bot_f - top_f) * (1 - smooth(0.25, 0.8, t)) * 1.0  # front y in paper space
    burn = bot_f - (bot_f - top_f + 0.04) * smooth(0.25, 0.8, t)
    n = c.noise(4.0, 0, t * 0.6, 21)
    front = rows - (burn + (n - 0.5) * 0.08)  # >0 below the front = burnt
    keep = smooth(0.006, -0.006, front)
    a = np.roll(art, bob, axis=0)
    img = np.zeros_like(c.blank())
    rgb = a[..., :3]
    glow_txt = (a[..., 0] > 0.6) & (a[..., 1] < 0.3)
    g = smooth(0.08, 0.3, t) * (0.45 + 0.25 * math.sin(TAU * t * 3))
    rgb = np.where(glow_txt[..., None], rgb + (np.array([1.0, 0.33, 0.12]) - rgb) * g, rgb)
    char = smooth(0.03, 0.0, -front) * (front < 0.002)
    rgb = rgb * (1 - char[..., None] * 0.8) + char[..., None] * np.array([0.25, 0.08, 0.04]) * 0.8
    al = a[..., 3] * keep
    img[..., :3] = rgb * al[..., None]
    img[..., 3] = al
    # glowing edge + flames along the front, only where paper was
    paper = a[..., 3] > 0.5
    edge = smooth(0.03, 0.0, np.abs(front)) * paper * (t > 0.24) * (t < 0.83)
    flame_n = c.noise(3.0, 0, -t * 5, 22)
    fl = (smooth(0.0, 0.1, -front + (flame_n - 0.5) * 0.12) * smooth(-0.14, -0.0, front)
          * np.roll(paper, -int(0.04 * H), axis=0) * (t > 0.24) * (t < 0.85))
    tg = blur(glow_txt.astype(np.float32) * a[..., 3] * keep, 4 * c.ss)
    img = over(img, layer(hexc("#ff5a1f"), np.clip(tg * 1.5, 0, 1) * (1 - a[..., 3] * keep) * g * 0.8))
    img = over(img, layer(hexc("#ffcf4a"), edge))
    flame = toon(fl * (0.5 + flame_n), [(0.25, "#e0461f"), (0.55, "#ff9b2e"), (0.85, "#ffe38a")])
    img = over(img, flame)
    cv = Canvas(c)
    if "emb" not in st:
        rng = np.random.default_rng(c.seed)
        st["emb"] = [(rng.uniform(-0.38, 0.38), rng.uniform(0.25, 0.85), rng.uniform(0.004, 0.012),
                      rng.uniform(0.5, 1.2)) for _ in range(30)]
    for ex, et, er, sp in st["emb"]:
        a_ = (t - et * 0.8) / 0.35
        if 0 < a_ < 1:
            fy = c.ar - 2 * c.ar * (burn)
            cv.ellipse(ex + 0.05 * math.sin(a_ * 7 + ex * 9), fy + a_ * sp * 0.7, er * (1 - a_) + 0.003,
                       fill="#ffd27a" if a_ < 0.5 else "#ff7a2e", alpha=1 - a_)
    img = over(img, cv.layer())
    b = (t - 0.8) / 0.2
    if b > 0:
        cy = c.ar - 2 * c.ar * ((top_f + bot_f) / 2)
        rr = np.hypot(c.X, c.Y - cy)
        R0 = 0.12 + 0.6 * ease_out(b, 3)
        ringv = 1 - np.abs(rr - R0) / (0.07 * (1 - b) + 0.01)
        img = over(img, toon(ringv, [(0.0, "#2f7fe0"), (0.45, "#7fd8ff"), (0.8, "#effcff")]))
        img = over(img, flash(c, 0.1 + 0.25 * b, "#bff0ff", a=(1 - b) * 0.9, cy=cy))
    return bloom(img, (3, 9, 20), 0.3, 0.8)


# ============================================================ spirit wisps
def _teardrop(c, x, y, size, ang, t_noise, seed):
    """Flame-shaped field: round bottom, tail pointing along ang."""
    X, Y = c.X - x, c.Y - y
    ca, sa = math.cos(ang), math.sin(ang)
    u = X * ca + Y * sa  # along tail
    v = -X * sa + Y * ca
    rad = size * (1 - smooth(-size * 0.2, size * 3.6, u) * 0.9)
    ox, oy = 0.5 * math.cos(t_noise), 0.5 * math.sin(t_noise)
    wob = c.noise(3.0, ox, oy, seed, X=X, Y=Y) - 0.5
    lick = c.noise(6.0, oy, ox - u.mean() * 0, seed + 7, X=X * 0.6, Y=u * 2.5) - 0.5
    d = 1 - np.hypot(np.minimum(u, 0), v + lick * size * 1.4 * smooth(0, size * 2.5, u)) / np.maximum(rad, 1e-3)
    return d + wob * 0.35 - smooth(size * 2.6, size * 3.8, u) * 2.0


@fx("spirit_wisps", "幽冥鬼火", "oriental", frames=40, fps=24, loop=True, w=256, seed=503,
    tags=("鬼火", "靈魂", "東方", "持續"), desc="三團藍白色的鬼火繞圈飄，火尾往後拖，可循環當招魂或靈體狀態。")
def spirit_wisps(c, t, st):
    img = c.blank()
    items = []
    for i in range(3):
        a = TAU * (t + i / 3)
        depth = -math.sin(a)
        x, y = 0.48 * math.cos(a), 0.2 * math.sin(a) + 0.08 * math.sin(TAU * (t * 2 + i / 3))
        items.append((depth, x, y, a, i))
    for depth, x, y, a, i in sorted(items):
        k = 0.8 + 0.3 * (depth + 1) / 2
        tail = math.pi / 2 + 0.75 * math.sin(a)  # flames rise and lean away from motion
        v = _teardrop(c, x, y, 0.11 * k, tail, TAU * (t * 2) + i * 2.1, 31 + i)
        img = over(img, layer(hexc("#3f7dff"), smooth(-1.2, 0.3, v) * 0.22))
        img = over(img, toon(v, [(0.0, "#2f4fc8"), (0.25, "#4f9dff"), (0.55, "#a8ecff"), (0.8, "#ffffff")]))
    return bloom(img, (3, 9, 20), 0.35, 0.75)


# ============================================================ sakura storm
@fx("sakura_storm", "櫻花旋風", "oriental", frames=48, fps=24, loop=True, w=320, seed=504,
    tags=("櫻花", "東方", "風", "持續"), desc="粉紅花瓣捲成斜斜的旋風，花瓣翻轉時看得到背面，可循環當場景或技能氣氛。")
def sakura_storm(c, t, st):
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        n = 56
        st["p"] = dict(h=r.uniform(-0.85, 0.85, n), ph=r.random(n), k=r.choice([1, 2], n), rad=r.uniform(0.25, 0.8, n),
                       flip=r.choice([1, 2, 3], n), sz=r.uniform(0.05, 0.08, n), fp=r.random(n),
                       col=r.integers(0, 3, n))
    p = st["p"]
    img = c.blank()
    # faint wind band
    swirl = np.abs(np.sin(c.A * 2 - TAU * t + c.R * 4))
    img = over(img, layer(hexc("#f59ac0"), smooth(0.92, 1.0, swirl) * smooth(0.85, 0.2, c.R) * smooth(0.0, 0.15, c.R) * 0.3))
    cv = Canvas(c)
    tilt = 0.35
    pts = []
    for i in range(len(p["h"])):
        a = TAU * (t * p["k"][i] + p["ph"][i])
        rad = p["rad"][i] * (0.55 + 0.45 * (p["h"][i] + 1) / 2)
        x = rad * math.cos(a)
        z = rad * math.sin(a)
        y = p["h"][i] * 0.7 + z * tilt
        x += p["h"][i] * 0.12
        pts.append((z, i, x, y, a))
    fronts = ("#ffb7cf", "#ff9fc0", "#ffd1e0")
    for z, i, x, y, a in sorted(pts, key=lambda q: q[0]):
        depth = 0.75 + 0.35 * (z + 0.8) / 1.6
        fl = math.cos(TAU * (t * p["flip"][i] + p["fp"][i]))
        face = fronts[p["col"][i]] if fl > 0 else "#f07aa3"
        cv.sprite("petal", x, y, p["sz"][i] * depth, ang=a + p["fp"][i] * 6, fill=face, line="#b2406e",
                  hi="#fff0f6" if fl > 0 else None, alpha=0.5 + 0.5 * min(1, depth), sy=max(0.15, abs(fl)), lw=0.14)
    img = over(img, cv.layer())
    return img
