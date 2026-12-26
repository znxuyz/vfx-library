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


FX = {'gd_shockwave': shockwave, 'gd_smoke_puff': smoke_puff, 'gd_magic_barrier': magic_barrier}
FRAMES = {'gd_shockwave': 48, 'gd_smoke_puff': 48, 'gd_magic_barrier': 48}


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
