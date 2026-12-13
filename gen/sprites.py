"""Small cel-shaded vector sprites (stars, leaves, petals, confetti...) drawn
with PIL onto an RGBA canvas: dark outline, flat fill, offset highlight.
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from core import hexc, rgba_from_pil

TAU = math.tau


def _star(n, inner):
    pts = []
    for i in range(n * 2):
        a = math.pi / 2 + math.pi * i / n
        r = 1.0 if i % 2 == 0 else inner
        pts.append((r * math.cos(a), r * math.sin(a)))
    return pts


def _ring_shape(k=24):
    return [(math.cos(TAU * i / k), math.sin(TAU * i / k)) for i in range(k)]


def _heart(k=40):
    pts = []
    for i in range(k):
        a = TAU * i / k
        x = 16 * math.sin(a) ** 3
        y = 13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)
        pts.append((x / 17, (y + 2.5) / 17))
    return pts


SHAPES = {
    "star5": _star(5, 0.48),
    "star4": _star(4, 0.22),
    "plus": [(-.32, 1), (.32, 1), (.32, .32), (1, .32), (1, -.32), (.32, -.32), (.32, -1), (-.32, -1),
             (-.32, -.32), (-1, -.32), (-1, .32), (-.32, .32)],
    "leaf": [(0, 1), (.3, .72), (.46, .3), (.42, -.2), (.25, -.62), (0, -1), (-.25, -.62), (-.42, -.2),
             (-.46, .3), (-.3, .72)],
    "petal": [(0, -1), (.42, -.62), (.62, -.05), (.55, .5), (.3, .95), (0, .72), (-.3, .95), (-.55, .5),
              (-.62, -.05), (-.42, -.62)],
    "rect": [(-1, -.45), (1, -.45), (1, .45), (-1, .45)],
    "chevron": [(0, 1), (1, .05), (1, -.45), (0, .45), (-1, -.45), (-1, .05)],
    "disc": _ring_shape(),
    "diamond": [(0, 1), (.62, 0), (0, -1), (-.62, 0)],
    "heart": _heart(),
    "star6": _star(6, 0.4),
    "flake": _star(6, 0.22),
}


class Canvas:
    """RGBA canvas in effect space; composite sprites, then .layer()."""

    def __init__(self, c):
        self.c = c
        self.im = Image.new("RGBA", (c.W, c.H), (0, 0, 0, 0))

    def sprite(self, shape, x, y, size, ang=0.0, fill="#ffffff", line="#000000", hi=None,
               alpha=1.0, sx=1.0, sy=1.0, lw=0.16, shine=None):
        if alpha <= 0.01 or size <= 0:
            return
        pts = SHAPES[shape] if isinstance(shape, str) else shape
        S = size * self.c.W / 2
        N = int(S * 2.6) + 6
        im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        ca, sa = math.cos(ang), math.sin(ang)

        def tr(k, ox=0.0, oy=0.0):
            out = []
            for u, v in pts:
                u, v = (u * k + ox) * sx, (v * k + oy) * sy
                px, py = u * ca - v * sa, u * sa + v * ca
                out.append((N / 2 + px * S, N / 2 - py * S))
            return out

        line_px = max(1.5, S * lw)
        d.polygon(tr(1.0), fill=_rgb(line))
        k_in = max(0.05, 1 - lw * 1.15 / max(min(abs(sx), abs(sy)), 0.15))
        d.polygon(tr(k_in), fill=_rgb(fill))
        if hi:
            d.polygon(tr(k_in * 0.5, -0.16, 0.18), fill=_rgb(hi))
        if shine is not None:  # diagonal light band sweeping across the shape
            a = np.asarray(im, np.float32)
            yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N
            band = np.exp(-(((xx - yy) - shine) / 0.07) ** 2)
            inside = (a[..., 3] > 0) & (np.asarray(_mask(tr(k_in), N)) > 0)
            for ch in range(3):
                a[..., ch] = np.where(inside, a[..., ch] + (255 - a[..., ch]) * band * 0.9, a[..., ch])
            im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
        if alpha < 1:
            r, g, b, al = im.split()
            al = al.point(lambda v: int(v * alpha))
            im = Image.merge("RGBA", (r, g, b, al))
        cx, cy = self.c.to_px(x, y)
        ox, oy = int(round(cx - N / 2)), int(round(cy - N / 2))
        self._paste(im, ox, oy)
        del line_px

    def ellipse(self, x, y, r, fill=None, line=None, width=0.0, alpha=1.0, sy=1.0):
        S = r * self.c.W / 2
        N = int(S * 2 + 6 + width * self.c.W)
        im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        box = [N / 2 - S, N / 2 - S * sy, N / 2 + S, N / 2 + S * sy]
        d.ellipse(box, fill=_rgb(fill, alpha) if fill else None,
                  outline=_rgb(line, alpha) if line else None,
                  width=max(1, int(width * self.c.W / 2)) if line else 0)
        cx, cy = self.c.to_px(x, y)
        self._paste(im, int(round(cx - N / 2)), int(round(cy - N / 2)))

    def line(self, x0, y0, x1, y1, width, col, alpha=1.0):
        a = self.c.to_px(x0, y0)
        b = self.c.to_px(x1, y1)
        lay = Image.new("RGBA", self.im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).line([a, b], fill=_rgb(col, alpha), width=max(1, int(width * self.c.W / 2)))
        self.im.alpha_composite(lay)

    def polyline(self, pts, width, col, alpha=1.0):
        px = [self.c.to_px(x, y) for x, y in pts]
        lay = Image.new("RGBA", self.im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).line(px, fill=_rgb(col, alpha), width=max(1, int(width * self.c.W / 2)), joint="curve")
        self.im.alpha_composite(lay)

    def _paste(self, im, ox, oy):
        W, H = self.im.size
        x0, y0 = max(0, ox), max(0, oy)
        x1, y1 = min(W, ox + im.width), min(H, oy + im.height)
        if x0 >= x1 or y0 >= y1:
            return
        part = im.crop((x0 - ox, y0 - oy, x1 - ox, y1 - oy))
        self.im.alpha_composite(part, (x0, y0))

    def layer(self):
        return rgba_from_pil(self.im)


def _rgb(h, a=1.0):
    v = hexc(h)
    return tuple(int(round(min(1, x) * 255)) for x in v) + (int(a * 255),)


def _mask(pts, N):
    m = Image.new("L", (N, N), 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m
