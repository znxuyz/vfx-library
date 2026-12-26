"""12/26 細緻化:在 00GameDevs 錄下來的序列圖上逐格疊細節(不加新款,格數和大小不變)。
原始錄製留在 tools/ext-bake/raw/,這支每次都從原始檔重新疊,重跑結果一樣。
用法: python3 fine.py [gd_id ...]"""
import math, os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(HERE, '..', '..', 'library', 'ext', '00gamedevs')


def sm(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


def eo(x, p=2.0):
    x = float(np.clip(x, 0, 1))
    return 1 - (1 - x) ** p


def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def blur(a, r):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def vnoise(n, scale, seed):
    r = np.random.default_rng(seed).random((scale, scale)).astype(np.float32)
    im = Image.fromarray((r * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)
    return np.asarray(im, np.float32) / 255


class F:
    """One frame, premultiplied float RGBA in [0,1], with coords X right / Y up in [-1,1]."""
    def __init__(self, im):
        a = np.asarray(im, np.float32) / 255
        self.a = a[..., 3].copy()
        self.rgb = a[..., :3] * self.a[..., None]
        n = a.shape[0]
        ys, xs = np.mgrid[0:n, 0:n].astype(np.float32)
        self.X = (xs + 0.5) / n * 2 - 1
        self.Y = 1 - (ys + 0.5) / n * 2
        self.R = np.hypot(self.X, self.Y)
        self.A = np.arctan2(self.Y, self.X)

    def glow(self, mask, col, k=1.0):
        """Additive light: brightens and adds a little coverage so it shows on dark floors."""
        m = np.clip(mask * k, 0, 1.5)
        self.rgb += hexc(col) * m[..., None]
        self.a = np.clip(self.a + np.clip(m, 0, 1) * 0.85 * (1 - self.a), 0, 1)

    def over(self, mask, col):
        m = np.clip(mask, 0, 1)
        self.rgb = self.rgb * (1 - m[..., None]) + hexc(col) * m[..., None]
        self.a = self.a * (1 - m) + m

    def image(self):
        a = np.clip(self.a, 0, 1)
        rgb = np.clip(self.rgb / np.maximum(a[..., None], 1e-4), 0, 1)
        return Image.fromarray((np.dstack([rgb, a]) * 255 + 0.5).astype(np.uint8), 'RGBA')


def shockwave(f, t, i, st):
    # 白光一閃 → 兩道往外推的亮環 → 環後的放射塵線 → 地面一圈淡淡的壓痕
    if t < 0.12:
        k = t / 0.12
        f.glow(sm(0.35 * (1 - k) + 0.05, 0.0, f.R) * (1 - k) ** 1.2, '#fff6e0', 1.2)
    for dl, sp, w, col, a in ((0.03, 0.42, 0.035, '#fff2d0', 1.0), (0.1, 0.55, 0.018, '#ffd9a0', 0.7)):
        q = (t - dl) / sp
        if 0 < q < 1:
            r = 0.1 + 0.85 * eo(q, 2.4)
            ww = w * (1 - 0.6 * q) + 0.006
            f.glow(sm(ww, 0.0, np.abs(f.R - r)) * (1 - q) ** 1.3, col, a)
            f.glow(blur(sm(ww * 2.5, 0.0, np.abs(f.R - r)), 4) * (1 - q) * 0.5, '#ffb86a', a)
    q = (t - 0.04) / 0.36
    if 0 < q < 1:
        r = 0.1 + 0.8 * eo(q, 2.2)
        rays = np.clip(np.cos(f.A * 11 + 0.6) * np.cos(f.A * 7 - 1.1), 0, 1) ** 8
        band = sm(r * 0.45, r * 0.8, f.R) * sm(r + 0.02, r * 0.85, f.R)
        f.glow(rays * band * (1 - q), '#ffe6c0', 0.8)
    q = (t - 0.08) / 0.8
    if 0 < q < 1:
        f.over(sm(0.05, 0.0, np.abs(f.R - 0.72 * eo(q, 1.6))) * 0.25 * (1 - q), '#6a5040')
    if 'p' not in st:
        r = np.random.default_rng(21)
        st['p'] = [(r.uniform(0, math.tau), r.uniform(0.5, 1.0), r.uniform(0.0, 0.08), r.uniform(0.008, 0.018)) for _ in range(26)]
    for a0, sp, dl, sz in st['p']:
        q = (t - dl) / 0.5
        if 0 < q < 1:
            rr = 0.12 + sp * 0.85 * eo(q, 2.5)
            x, y = math.cos(a0) * rr, math.sin(a0) * rr
            f.glow(sm(sz * (1 - 0.5 * q) + 0.004, 0.0, np.hypot(f.X - x, f.Y - y)) * (1 - q), '#fff4dc', 1.2)


def smoke_puff(f, t, i, st):
    # 原本錄下來的煙是一塊方方的霧,這款整個重畫:三十多顆柔煙一顆顆往外鼓、往上飄,
    # 每顆上緣受光、下緣偏暗,疊起來是一團有層次的煙,最後慢慢變薄散掉
    if 'pf' not in st:
        r = np.random.default_rng(34)
        pf = []
        for j in range(34):
            a0 = r.uniform(0, math.tau); d0 = r.uniform(0.0, 1.0) ** 0.7
            pf.append((math.cos(a0) * d0, math.sin(a0) * d0 * 0.8, r.uniform(0.09, 0.17), r.uniform(0.0, 0.1), r.uniform(0.85, 1.1)))
        pf.sort(key=lambda p: -p[1])
        st['pf'] = pf
    f.a = np.zeros_like(f.R)
    f.rgb = np.zeros(f.R.shape + (3,), np.float32)
    fade = 1 - sm(0.3, 1.0, t)
    lo, hi = hexc('#737b94'), hexc('#f0f2fa')
    for x0, y0, r0, dl, br in st['pf']:
        q = eo((t - dl) / 0.5, 2.2)
        if q <= 0:
            continue
        spread = 0.18 + 0.42 * q
        cx = x0 * spread; cy = y0 * spread + 0.22 * t
        rr = r0 * (0.5 + 0.9 * q) * (1 + 0.25 * t)
        d = np.hypot(f.X - cx, f.Y - cy) / rr
        m = sm(1.0, 0.35, d) * (0.75 * fade * (1 - 0.4 * sm(0.4, 1.0, t)))
        if m.max() <= 0.002:
            continue
        lit = np.clip(0.55 + 0.55 * (f.Y - cy) / rr + 0.12 * (f.X - cx) / rr, 0, 1)
        col = lo[None, None, :] * (1 - lit[..., None]) + hi[None, None, :] * lit[..., None]
        col = col * br
        f.rgb = f.rgb * (1 - m[..., None]) + col * m[..., None]
        f.a = f.a * (1 - m) + m
    if t < 0.12:
        k = t / 0.12
        f.glow(sm(0.012, 0.0, np.abs(f.R - (0.15 + 0.6 * eo(k, 2)))) * (1 - k), '#f4f6ff', 0.8)


def magic_barrier(f, t, i, st):
    # 線條外面多一層柔光、法陣上方一層淡淡的半透明護罩(邊緣亮)、外圈繞著轉的亮點、一陣一陣的流光
    lines = f.a.copy()
    on = sm(0.0, 0.12, t) * (1 - sm(0.88, 1.0, t))
    f.glow(blur(lines, 3) * 0.9 * on, '#e8dcff', 0.9)
    f.glow(blur(lines, 9) * 0.6 * on, '#b89cff', 0.8)
    sy = 0.87
    Re = np.hypot(f.X, f.Y / sy)
    grow = eo(t / 0.3, 2.5)
    edge = 0.55 + 0.37 * grow
    dome = sm(edge, edge - 0.04, Re) * sm(edge * 0.55, edge, Re) ** 2
    f.glow(dome * on * (0.12 + 0.04 * math.sin(t * 18)), '#cdb8ff', 1.0)
    f.glow(sm(0.012, 0.0, np.abs(Re - edge)) * on * 0.5, '#efe6ff', 1.0)
    sweep = np.cos(np.arctan2(f.Y / sy, f.X) - t * 7.0) * 0.5 + 0.5
    f.glow((sweep ** 16) * sm(edge + 0.02, edge - 0.08, Re) * sm(edge - 0.3, edge - 0.05, Re) * on, '#ffffff', 0.35)
    for j in range(6):
        a = j * math.tau / 6 + t * 3.0
        x, y = math.cos(a) * edge, math.sin(a) * edge * sy
        tw = 0.6 + 0.4 * math.sin(t * 25 + j * 1.7)
        d = np.hypot(f.X - x, f.Y - y)
        f.glow((sm(0.035, 0.0, d) + 0.4 * sm(0.09, 0.0, d)) * on * tw, '#ffffff', 1.0)
    if t < 0.15:
        k = t / 0.15
        f.glow(sm(0.015, 0.0, np.abs(f.R - (0.2 + 0.7 * eo(k, 2)))) * (1 - k), '#ffffff', 1.0)


def edge_fade(f, m=0.12):
    """錄製時超出畫框的部分會被切成一條直線,這裡把畫框邊緣淡掉,看不出切口。"""
    e = np.minimum(1 - np.abs(f.X), 1 - np.abs(f.Y))
    k = sm(0.0, m, e)
    f.a *= k
    f.rgb *= k[..., None]


def bright(f, lo=0.55):
    lum = (f.rgb[..., 0] * 0.3 + f.rgb[..., 1] * 0.55 + f.rgb[..., 2] * 0.15)
    return sm(lo, 1.0, lum)


def sparks(f, st, key, t, n, seed, col, speed=(0.5, 1.0), delay=(0.0, 0.15), life=0.5, size=(0.008, 0.016), grav=0.0, origin=(0, 0), up=0.0):
    if key not in st:
        r = np.random.default_rng(seed)
        st[key] = [(r.uniform(0, math.tau), r.uniform(*speed), r.uniform(*delay), r.uniform(*size)) for _ in range(n)]
    for a0, sp, dl, sz in st[key]:
        q = (t - dl) / life
        if 0 < q < 1:
            rr = sp * eo(q, 2.2)
            x = origin[0] + math.cos(a0) * rr
            y = origin[1] + math.sin(a0) * rr * 0.85 + up * q - grav * q * q
            d = np.hypot(f.X - x, f.Y - y)
            f.glow(sm(sz * (1 - 0.5 * q) + 0.004, 0.0, d) * (1 - q) ** 0.8, col, 1.3)


def fire_explosion(f, t, i, st):
    # 火光邊緣多一圈橘色光暈、炸開瞬間白光和熱浪環、火星往外噴再往上飄、黑煙裡留幾點餘燼
    edge_fade(f)
    hot = bright(f, 0.45)
    f.glow(blur(hot, 6) * 0.7 * (1 - sm(0.3, 0.6, t)), '#ff8a2a', 1.0)
    if t < 0.1:
        k = t / 0.1
        f.glow(sm(0.45 * (1 - k) + 0.1, 0.0, f.R) * (1 - k), '#fff4d8', 1.2)
    q = (t - 0.02) / 0.35
    if 0 < q < 1:
        f.glow(sm(0.02 * (1 - q) + 0.005, 0.0, np.abs(f.R - (0.25 + 0.7 * eo(q, 2.3)))) * (1 - q), '#ffc070', 1.0)
    sparks(f, st, 'sp', t, 30, 51, '#ffb040', speed=(0.5, 0.95), delay=(0.0, 0.08), life=0.45, grav=0.35, size=(0.014, 0.026))
    sparks(f, st, 'em', t, 18, 52, '#ff7a20', speed=(0.1, 0.35), delay=(0.25, 0.6), life=0.4, up=0.45, size=(0.012, 0.02))


def tidal_surge(f, t, i, st):
    # 浪頭多一層亮邊與水光、浪前緣噴出細水花、浪上一閃一閃的反光、浪退時留一層薄霧
    edge_fade(f)
    hl = bright(f, 0.6)
    f.glow(blur(hl, 2) * 0.5, '#e8fbff', 0.9)
    f.glow(blur(f.a, 7) * 0.35 * (1 - sm(0.6, 1.0, t)), '#5ad0ff', 0.8)
    if 'tw' not in st:
        r = np.random.default_rng(61)
        st['tw'] = r.random(f.R.shape).astype(np.float32)
    tw = st['tw']
    sparkle = (tw > 0.995) * f.a * (0.5 + 0.5 * np.sin(t * 40 + tw * 100))
    f.glow(blur(sparkle.astype(np.float32), 1.2) * 3.0, '#ffffff', 1.0)
    sparks(f, st, 'sp', t, 34, 62, '#d8f6ff', speed=(0.3, 0.8), delay=(0.1, 0.5), life=0.4, grav=0.5, origin=(0, -0.2), up=0.4, size=(0.007, 0.014))
    mist = blur(f.a, 10) * sm(0.45, 0.8, t) * (1 - sm(0.85, 1.0, t))
    f.over(mist * 0.25, '#bfe8ff')


def fireworks_bloom(f, t, i, st):
    # 煙火上緣原本被畫框切平,改成淡出;每朵煙火多一層柔光,空中多一些一閃一閃的小星點
    edge_fade(f, 0.12)
    k = sm(1.0, 0.5, f.Y) * 0.65 + 0.35
    k = np.where(f.Y > 0.5, k, 1.0)
    f.a *= k; f.rgb *= k[..., None]
    hot = bright(f, 0.5)
    f.glow(blur(hot, 4) * 0.6, '#ffd8f0', 0.9)
    if 'tw' not in st:
        r = np.random.default_rng(71)
        st['tw'] = [(r.uniform(-0.8, 0.8), r.uniform(-0.3, 0.8), r.uniform(0.25, 0.9), r.uniform(0, math.tau)) for _ in range(22)]
    for x, y, dl, ph in st['tw']:
        q = (t - dl) / 0.25
        if 0 < q < 1:
            d = np.hypot(f.X - x, f.Y - y)
            k = math.sin(math.pi * q) * (0.6 + 0.4 * math.sin(ph + t * 30))
            cross = sm(0.006, 0.0, np.minimum(np.abs(f.X - x), np.abs(f.Y - y))) * sm(0.06, 0.0, d)
            f.glow((sm(0.014, 0.0, d) + cross * 0.8) * k, '#fff6e0', 1.2)


def wind_vortex(f, t, i, st):
    # 旋風外面多幾條繞著轉的細風痕,還有被捲起來繞圈的小葉片和塵點
    edge_fade(f)
    on = sm(0.0, 0.08, t) * (1 - sm(0.85, 1.0, t))
    ang = np.arctan2(f.Y / 0.8, f.X)
    Re = np.hypot(f.X, f.Y / 0.8)
    for j, (r0, sp, w) in enumerate(((0.55, 9.0, 0.012), (0.72, 7.0, 0.009), (0.4, 12.0, 0.01))):
        ph = ang + t * sp + j * 2.1
        arc = np.clip(np.cos(ph), 0, 1) ** 3
        f.glow(sm(w, 0.0, np.abs(Re - r0 - 0.04 * np.sin(ph * 2))) * arc * on * 0.8, '#e6fff6', 1.0)
    if 'lf' not in st:
        r = np.random.default_rng(81)
        st['lf'] = [(r.uniform(0.3, 0.8), r.uniform(0, math.tau), r.uniform(5, 10), r.uniform(-0.3, 0.5), r.uniform(0.008, 0.016)) for _ in range(20)]
    for rr, a0, sp, y0, sz in st['lf']:
        a = a0 + t * sp
        x, y = math.cos(a) * rr, math.sin(a) * rr * 0.55 + y0 * 0.4 + 0.3 * t
        d = np.hypot(f.X - x, f.Y - y)
        f.glow(sm(sz, 0.0, d) * on * (0.6 + 0.4 * math.sin(a * 3)), '#d0ffe8', 1.1)


def venom_pool(f, t, i, st):
    # 毒池多一層綠色光暈、表面一顆顆冒出又破掉的小泡泡、往上飄的毒氣
    edge_fade(f)
    on = sm(0.0, 0.1, t) * (1 - sm(0.9, 1.0, t))
    f.glow(blur(f.a, 8) * 0.35 * on, '#9aff4a', 0.9)
    if 'bb' not in st:
        r = np.random.default_rng(91)
        st['bb'] = [(r.uniform(-0.55, 0.55), r.uniform(-0.45, 0.4), r.uniform(0.1, 0.9), r.uniform(0.02, 0.04)) for _ in range(16)]
    for x, y, dl, sz in st['bb']:
        q = (t - dl) / 0.12
        if 0 < q < 1:
            d = np.hypot(f.X - x, f.Y - y)
            rr = sz * (0.4 + 0.8 * q)
            f.glow(sm(0.006, 0.0, np.abs(d - rr)) * (1 - q * 0.5) * on, '#eaffb0', 1.2)
            if q > 0.8:
                f.glow(sm(rr * 1.6, 0.0, d) * on * 0.6, '#f6ffd8', 1.0)
    if 'fm' not in st:
        r = np.random.default_rng(92)
        st['fm'] = [(r.uniform(-0.5, 0.5), r.uniform(-0.3, 0.2), r.uniform(0.15, 0.85), r.uniform(0, math.tau)) for _ in range(14)]
    for x0, y0, dl, ph in st['fm']:
        q = (t - dl) / 0.35
        if 0 < q < 1:
            x = x0 + 0.05 * math.sin(ph + q * 6); y = y0 + 0.4 * q
            d = np.hypot(f.X - x, f.Y - y)
            f.over(sm(0.08 * (1 + q), 0.01, d) * math.sin(math.pi * q) * 0.25 * on, '#8adc5a')


def ice_shatter(f, t, i, st):
    # 碎裂瞬間白光一閃、冰片上一閃一閃的亮點、外圈一層冷霧、飛散的細冰屑
    edge_fade(f)
    if t < 0.1:
        k = t / 0.1
        f.glow(sm(0.4 * (1 - k) + 0.08, 0.0, f.R) * (1 - k), '#f0fbff', 1.2)
    hl = bright(f, 0.55)
    if 'tw' not in st:
        r = np.random.default_rng(101)
        st['tw'] = r.random(f.R.shape).astype(np.float32)
    tw = st['tw']
    spark = hl * (tw > 0.985) * (0.5 + 0.5 * np.sin(t * 50 + tw * 80))
    f.glow(blur(spark.astype(np.float32), 1.5) * 4.0, '#ffffff', 1.0)
    q = (t - 0.03) / 0.5
    if 0 < q < 1:
        f.glow(sm(0.015, 0.0, np.abs(f.R - (0.2 + 0.65 * eo(q, 2.2)))) * (1 - q), '#cfefff', 0.9)
    mist = blur(f.a, 9) * sm(0.1, 0.4, t) * (1 - sm(0.7, 1.0, t))
    f.over(mist * 0.2, '#d8f2ff')
    sparks(f, st, 'sp', t, 30, 102, '#e8f8ff', speed=(0.4, 0.9), delay=(0.02, 0.1), life=0.5, grav=0.25, size=(0.012, 0.02))


def line_glow(f, c1, c2, k1=0.9, k2=0.6, on=1.0):
    lines = f.a.copy()
    f.glow(blur(lines, 2.5) * k1 * on, c1, 0.9)
    f.glow(blur(lines, 8) * k2 * on, c2, 0.8)


def thunder_strike(f, t, i, st):
    # 雷電外面多一層藍白電光、落地點一圈焦痕與亮環、四濺的電火花、雷擊後地面殘留一下餘光
    edge_fade(f)
    line_glow(f, '#d8f4ff', '#4aa8ff', 1.0, 0.7)
    if t < 0.08:
        f.glow(sm(0.5, 0.0, f.R) * (1 - t / 0.08) * 0.3, '#e8f6ff', 1.0)
    q = (t - 0.02) / 0.3
    if 0 < q < 1:
        f.glow(sm(0.02 * (1 - q) + 0.005, 0.0, np.abs(np.hypot(f.X, (f.Y + 0.25) * 1.6) - (0.15 + 0.6 * eo(q, 2.4)))) * (1 - q), '#bfe6ff', 1.0)
    q = (t - 0.05) / 0.8
    if 0 < q < 1:
        f.over(sm(0.3, 0.05, np.hypot(f.X, (f.Y + 0.25) * 1.6)) * 0.3 * (1 - q), '#1a2a4a')
    sparks(f, st, 'sp', t, 26, 111, '#e8f8ff', speed=(0.3, 0.8), delay=(0.02, 0.12), life=0.35, grav=0.4, origin=(0, -0.25), up=0.3, size=(0.01, 0.018))


def energy_burst(f, t, i, st):
    # 電光外面多一層光暈、中心先一團白光、一道往外推的電環、往外噴的電火花
    edge_fade(f)
    line_glow(f, '#e0f8ff', '#40b0ff', 0.9, 0.6)
    if t < 0.12:
        k = t / 0.12
        f.glow(sm(0.35 * (1 - k) + 0.08, 0.0, f.R) * (1 - k), '#f0fbff', 1.2)
    q = (t - 0.02) / 0.35
    if 0 < q < 1:
        f.glow(sm(0.016 * (1 - q) + 0.004, 0.0, np.abs(f.R - (0.15 + 0.8 * eo(q, 2.3)))) * (1 - q), '#c8ecff', 1.0)
    sparks(f, st, 'sp', t, 30, 121, '#e8faff', speed=(0.5, 1.0), delay=(0.0, 0.1), life=0.4, grav=0.1, size=(0.01, 0.018))


def quicksand_seal(f, t, i, st):
    # 咒印邊緣原本被畫框切掉,改成淡出;金線多一層柔光,沙粒沿著咒印繞圈流動
    edge_fade(f, 0.2)
    on = sm(0.0, 0.08, t) * (1 - sm(0.88, 1.0, t))
    line_glow(f, '#ffe8b0', '#d8a040', 0.25, 0.25, on)
    if 'sd' not in st:
        r = np.random.default_rng(131)
        st['sd'] = [(r.uniform(0.15, 0.7), r.uniform(0, math.tau), r.uniform(2.0, 5.0), r.uniform(0.007, 0.013)) for _ in range(40)]
    for rr, a0, sp, sz in st['sd']:
        a = a0 + t * sp
        x, y = math.cos(a) * rr, math.sin(a) * rr * 0.85
        f.glow(sm(sz, 0.0, np.hypot(f.X - x, f.Y - y)) * on * 0.9, '#ffe2a0', 1.0)


def arcane_matrix(f, t, i, st):
    # 矩陣邊緣淡出、格線多一層紫光、一道掃過去的亮光、符文上方往上飄的小光點
    edge_fade(f, 0.15)
    on = sm(0.0, 0.08, t) * (1 - sm(0.88, 1.0, t))
    line_glow(f, '#efe0ff', '#9a6aff', 0.4, 0.35, on)
    band = sm(0.12, 0.0, np.abs(f.X + f.Y * 0.3 - (-1.2 + 2.6 * ((t * 1.6) % 1))))
    f.glow(band * f.a * on * 1.2, '#ffffff', 1.0)
    if 'mo' not in st:
        r = np.random.default_rng(141)
        st['mo'] = [(r.uniform(-0.7, 0.7), r.uniform(-0.7, 0.5), r.uniform(0.0, 0.85), r.uniform(0.008, 0.014)) for _ in range(24)]
    for x, y0, dl, sz in st['mo']:
        q = ((t - dl) / 0.3)
        if 0 < q < 1:
            y = y0 + 0.3 * q
            f.glow(sm(sz, 0.0, np.hypot(f.X - x, f.Y - y)) * math.sin(math.pi * q) * on, '#e8d8ff', 1.1)


def top_fade(f, y0=0.35, y1=1.0):
    k = np.where(f.Y > y0, sm(y1, y0, f.Y), 1.0)
    f.a *= k
    f.rgb *= k[..., None]


def hellfire_pillar(f, t, i, st):
    # 火柱頂端原本被畫框切平,改成往上淡出;火焰外面多一層紅橘光暈,往上竄的火星
    edge_fade(f)
    top_fade(f, 0.3, 0.74)
    hot = bright(f, 0.45)
    f.glow(blur(hot, 6) * 0.6, '#ff6a20', 1.0)
    f.glow(blur(f.a, 10) * 0.25 * sm(0.3, 0.5, t), '#ff3a10', 0.8)
    if 'em' not in st:
        r = np.random.default_rng(151)
        st['em'] = [(r.uniform(-0.4, 0.4), r.uniform(-0.5, 0.0), r.uniform(0.3, 0.9), r.uniform(0.6, 1.2), r.uniform(0.01, 0.018), r.uniform(0, math.tau)) for _ in range(30)]
    for x0, y0, dl, sp, sz, ph in st['em']:
        q = (t - dl) / 0.3
        if 0 < q < 1:
            x = x0 + 0.06 * math.sin(ph + q * 8); y = y0 + sp * q
            f.glow(sm(sz, 0.0, np.hypot(f.X - x, f.Y - y)) * (1 - q), '#ffb040', 1.3)


def frost_field(f, t, i, st):
    # 冰霜法陣的線條多一層冷光、法陣上一閃一閃的冰晶亮點、貼地飄著一層冷霧
    edge_fade(f)
    on = sm(0.0, 0.1, t) * (1 - sm(0.88, 1.0, t))
    line_glow(f, '#e8f8ff', '#6ac8ff', 0.6, 0.45, on)
    if 'tw' not in st:
        r = np.random.default_rng(161)
        st['tw'] = [(r.uniform(0, math.tau), r.uniform(0.1, 0.85), r.uniform(0, math.tau), r.uniform(0.012, 0.02)) for _ in range(20)]
    for a0, rr, ph, sz in st['tw']:
        x, y = math.cos(a0) * rr, math.sin(a0) * rr * 0.85
        k = max(0.0, math.sin(t * 14 + ph)) ** 3
        d = np.hypot(f.X - x, f.Y - y)
        cross = sm(0.005, 0.0, np.minimum(np.abs(f.X - x), np.abs(f.Y - y))) * sm(0.05, 0.0, d)
        f.glow((sm(sz, 0.0, d) + cross) * k * on, '#ffffff', 1.1)
    if 'n' not in st:
        st['n'] = vnoise(f.R.shape[0], 7, 162)
    mist = st['n'] * sm(0.95, 0.6, np.hypot(f.X, f.Y / 0.85)) * on * np.clip(blur(f.a, 12) * 4, 0, 1)
    f.over(mist * 0.18, '#d0f0ff')


def flame_surge(f, t, i, st):
    # 火潮多一層亮邊與光暈、火面上流動的亮紋、往上飄的火星(原本的星點換成更亮)
    edge_fade(f)
    hot = bright(f, 0.5)
    f.glow(blur(f.a, 7) * 0.35, '#ff7a20', 0.9)
    f.glow(blur(hot, 2) * 0.5, '#fff0b0', 1.0)
    flow = np.clip(np.sin(f.X * 14 - t * 20 + np.sin(f.Y * 9) * 1.5), 0, 1) ** 6
    f.glow(flow * f.a * 0.35, '#ffe08a', 1.0)
    if 'em' not in st:
        r = np.random.default_rng(171)
        st['em'] = [(r.uniform(-0.6, 0.6), r.uniform(-0.2, 0.1), r.uniform(0.05, 0.9), r.uniform(0.5, 0.9), r.uniform(0.01, 0.018)) for _ in range(28)]
    for x0, y0, dl, sp, sz in st['em']:
        q = (t - dl) / 0.3
        if 0 < q < 1:
            x = x0 + 0.04 * math.sin(q * 9 + x0 * 7); y = y0 + sp * q
            f.glow(sm(sz, 0.0, np.hypot(f.X - x, f.Y - y)) * (1 - q), '#ffb040', 1.3)


def sacred_relic_descent(f, t, i, st):
    # 聖物落下時從上方照下一道光柱、法陣多一層金白光暈、落地時放射光芒與一圈亮環
    edge_fade(f)
    line_glow(f, '#fff6d8', '#ffd060', 0.7, 0.5)
    cx, cy = 0.08, -0.42
    X, Y = f.X - cx, f.Y - cy
    R = np.hypot(X, Y * 1.15); A = np.arctan2(Y, X)
    beam = sm(0.1, 0.0, np.abs(X)) * sm(0.0, 0.2, Y) * (0.4 + 0.6 * sm(1.4, 0.3, Y))
    f.glow(beam * sm(0.25, 0.4, t) * (1 - sm(0.6, 0.8, t)) * 0.6, '#fff2c0', 1.0)
    q = (t - 0.55) / 0.35
    if 0 < q < 1:
        rays = np.clip(np.cos(A * 12), 0, 1) ** 10 * sm(0.1, 0.2, R) * sm(0.2 + 0.45 * eo(q), 0.1, R)
        f.glow(rays * (1 - q), '#fff0c0', 0.9)
        f.glow(sm(0.015, 0.0, np.abs(R - (0.15 + 0.4 * eo(q, 2)))) * (1 - q), '#ffffff', 1.0)
    if 'mo' not in st:
        r = np.random.default_rng(181)
        st['mo'] = [(r.uniform(-0.3, 0.45), r.uniform(-0.6, -0.3), r.uniform(0.5, 0.9), r.uniform(0.01, 0.016)) for _ in range(18)]
    for x, y0, dl, sz in st['mo']:
        q = (t - dl) / 0.3
        if 0 < q < 1:
            f.glow(sm(sz, 0.0, np.hypot(f.X - x, f.Y - (y0 + 0.4 * q))) * math.sin(math.pi * q), '#fff4d0', 1.2)


def revival_bloom(f, t, i, st):
    # 蓮花多一層粉金光暈、花瓣邊緣亮線、花心往上飄的光點與小花瓣
    edge_fade(f)
    f.glow(blur(f.a, 8) * 0.2 * (1 - sm(0.85, 1.0, t)), '#ffb8d8', 0.9)
    edge = np.clip(f.a - blur(f.a, 1.5), 0, 1)
    f.glow(edge * 0.5, '#fff0f6', 1.0)
    if 'mo' not in st:
        r = np.random.default_rng(191)
        st['mo'] = [(r.uniform(-0.35, 0.35), r.uniform(-0.2, 0.1), r.uniform(0.3, 0.85), r.uniform(0.012, 0.02), r.uniform(0, math.tau)) for _ in range(22)]
    for x0, y0, dl, sz, ph in st['mo']:
        q = (t - dl) / 0.3
        if 0 < q < 1:
            x = x0 * (1 + 0.6 * q) + 0.05 * math.sin(ph + q * 6); y = y0 + 0.55 * q
            f.glow(sm(sz, 0.0, np.hypot(f.X - x, f.Y - y)) * math.sin(math.pi * q), '#fff2d8' if ph < 3 else '#ffc0dc', 1.2)


def healing_field(f, t, i, st):
    # 治療法陣多一層綠光、地面往上冒的光點和小十字、一圈一圈往外擴的柔光環
    edge_fade(f)
    on = sm(0.0, 0.1, t) * (1 - sm(0.88, 1.0, t))
    line_glow(f, '#eaffef', '#5ae08a', 0.6, 0.45, on)
    for j in range(3):
        q = ((t * 2.2 + j / 3) % 1)
        f.glow(sm(0.012, 0.0, np.abs(np.hypot(f.X, f.Y / 0.85) - (0.2 + 0.7 * q))) * (1 - q) * on * 0.6, '#c8ffd8', 1.0)
    if 'mo' not in st:
        r = np.random.default_rng(201)
        st['mo'] = [(r.uniform(-0.7, 0.7), r.uniform(-0.55, 0.45), r.uniform(0.0, 0.85), r.uniform(0.012, 0.02)) for _ in range(26)]
    for x, y0, dl, sz in st['mo']:
        q = (t - dl) / 0.25
        if 0 < q < 1:
            y = y0 + 0.3 * q
            d = np.hypot(f.X - x, f.Y - y)
            cross = (sm(0.006, 0.0, np.abs(f.X - x)) * sm(0.03, 0.025, np.abs(f.Y - y)) + sm(0.006, 0.0, np.abs(f.Y - y)) * sm(0.03, 0.025, np.abs(f.X - x)))
            f.glow((sm(sz, 0.0, d) * 0.6 + cross) * math.sin(math.pi * q) * on, '#e0ffe8', 1.2)


def steam_jet(f, t, i, st):
    # 蒸氣外緣原本一塊塊的,改成一縷縷往上散:邊緣柔化、上緣淡出、加幾絲細蒸氣與水滴亮點
    edge_fade(f, 0.15)
    top_fade(f, 0.2, 0.95)
    f.glow(blur(f.a, 6) * 0.25, '#e8f6ff', 0.8)
    if 'w' not in st:
        r = np.random.default_rng(211)
        st['w'] = [(r.uniform(-0.3, 0.3), r.uniform(-0.6, -0.2), r.uniform(0.0, 0.8), r.uniform(0.6, 1.1), r.uniform(0, math.tau)) for _ in range(14)]
    for x0, y0, dl, sp, ph in st['w']:
        q = (t - dl) / 0.3
        if 0 < q < 1:
            x = x0 + 0.08 * math.sin(ph + q * 5); y = y0 + sp * q
            d = np.hypot((f.X - x) * 1.6, f.Y - y)
            f.over(sm(0.12, 0.02, d) * math.sin(math.pi * q) * 0.3, '#dcecf8')
    sparks(f, st, 'sp', t, 18, 212, '#ffffff', speed=(0.2, 0.5), delay=(0.0, 0.7), life=0.3, grav=0.6, origin=(0, -0.5), up=0.6, size=(0.008, 0.013))


FX = {'gd_shockwave': shockwave, 'gd_smoke_puff': smoke_puff, 'gd_magic_barrier': magic_barrier,
      'gd_fire_explosion': fire_explosion, 'gd_tidal_surge': tidal_surge, 'gd_fireworks_bloom': fireworks_bloom,
      'gd_wind_vortex': wind_vortex, 'gd_venom_pool': venom_pool, 'gd_ice_shatter': ice_shatter,
      'gd_thunder_strike': thunder_strike, 'gd_energy_burst': energy_burst, 'gd_quicksand_seal': quicksand_seal, 'gd_arcane_matrix': arcane_matrix,
      'gd_hellfire_pillar': hellfire_pillar, 'gd_frost_field': frost_field, 'gd_flame_surge': flame_surge, 'gd_sacred_relic_descent': sacred_relic_descent,
      'gd_revival_bloom': revival_bloom, 'gd_healing_field': healing_field, 'gd_steam_jet': steam_jet}
FRAMES = {k: 48 for k in FX}
FRAMES['gd_revival_bloom'] = 44


def run(gid, cols=7, rows=7):
    src = Image.open(os.path.join(HERE, 'raw', gid + '.webp')).convert('RGBA')
    W, H = src.width // cols, src.height // rows
    out = Image.new('RGBA', src.size, (0, 0, 0, 0))
    n = FRAMES[gid]; st = {}
    for i in range(n):
        box = ((i % cols) * W, (i // cols) * H, (i % cols) * W + W, (i // cols) * H + H)
        f = F(src.crop(box))
        FX[gid](f, i / (n - 1), i, st)
        out.paste(f.image(), box[:2])
    out.save(os.path.join(DST, gid + '.webp'), 'WEBP', quality=78, method=4)
    out.resize((out.width // 2, out.height // 2), Image.LANCZOS).save(os.path.join(DST, 'half', gid + '.webp'), 'WEBP', quality=70, method=4)
    print(gid, 'ok')


if __name__ == '__main__':
    for g in (sys.argv[1:] or list(FX)):
        run(g)
