"""Magic circles, one per school: a summon (draws itself in, flares, fades)
and a seamless loop (layers turn at speeds that land back on themselves).

Each circle is a stack of line-art layers drawn once with PIL, then turned
and lit every frame. Colours live in SCHOOLS so a circle can be re-tinted.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageChops
from core import TAU, hexc, smooth, ease_out, layer, over, add, bloom, blur, rotate_mask, scale_mask
from fxkit import energy, ring, flash
from registry import fx

FONT_SYM = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_SERIF = "/usr/share/fonts/truetype/freefont/FreeSerif.ttf"
FONT_CJK = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"
_FONTS = {}


def font(path, px):
    k = (path, px)
    if k not in _FONTS:
        _FONTS[k] = ImageFont.truetype(path, px)
    return _FONTS[k]


# ------------------------------------------------------------ drawing kit
class Pen:
    """Draws in circle units (radius 1 = frame half-width), y up."""

    def __init__(self, size):
        self.n = size
        self.s = size / 2
        self.im = Image.new("L", (size, size), 0)
        self.d = ImageDraw.Draw(self.im)

    def P(self, x, y):
        return (self.s + x * self.s, self.s - y * self.s)

    def w(self, w):
        return max(1, int(round(w * self.s)))

    def circle(self, r, w, cx=0.0, cy=0.0):
        x0, y0 = self.P(cx - r, cy + r)
        x1, y1 = self.P(cx + r, cy - r)
        self.d.ellipse([x0, y0, x1, y1], outline=255, width=self.w(w))

    def dot(self, x, y, r):
        x0, y0 = self.P(x - r, y + r)
        x1, y1 = self.P(x + r, y - r)
        self.d.ellipse([x0, y0, x1, y1], fill=255)

    def line(self, pts, w, closed=False):
        q = [self.P(*p) for p in pts]
        if closed:
            q.append(q[0])
        self.d.line(q, fill=255, width=self.w(w), joint="curve")
        r = self.w(w) / 2
        for x, y in (q[0], q[-1]):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=255)

    def arc(self, r, a0, a1, w, cx=0.0, cy=0.0, steps=64):
        pts = [(cx + r * math.cos(a0 + (a1 - a0) * i / steps), cy + r * math.sin(a0 + (a1 - a0) * i / steps))
               for i in range(steps + 1)]
        self.line(pts, w)

    def polygon(self, n, r, w, rot=math.pi / 2, step=1):
        g = math.gcd(n, step)
        for k in range(g):
            pts = [(r * math.cos(rot + TAU * (k + step * i) / n), r * math.sin(rot + TAU * (k + step * i) / n))
                   for i in range(n // g)]
            self.line(pts, w, closed=True)

    def ticks(self, n, r0, r1, w, rot=0.0):
        for i in range(n):
            a = rot + TAU * i / n
            self.line([(r0 * math.cos(a), r0 * math.sin(a)), (r1 * math.cos(a), r1 * math.sin(a))], w)

    def glyph_strokes(self, strokes, x, y, size, ang, w):
        """strokes in a unit box (0..1, y up), centred on (x, y), its up pointing along ang."""
        ca, sa = math.cos(ang - math.pi / 2), math.sin(ang - math.pi / 2)
        for st in strokes:
            pts = []
            for gx, gy in st:
                lx, ly = (gx - 0.5) * size * 0.75, (gy - 0.5) * size
                pts.append((x + lx * ca - ly * sa, y + lx * sa + ly * ca))
            self.line(pts, w)

    def text(self, s, x, y, size, ang, path=FONT_SYM, stroke=0):
        px = max(8, int(size * self.s))
        f = font(path, px)
        bb = f.getbbox(s, stroke_width=stroke)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        g = Image.new("L", (tw + 8, th + 8), 0)
        ImageDraw.Draw(g).text((4 - bb[0], 4 - bb[1]), s, font=f, fill=255, stroke_width=stroke, stroke_fill=255)
        g = g.rotate(math.degrees(ang - math.pi / 2), resample=Image.BICUBIC, expand=True)
        cx, cy = self.P(x, y)
        ox, oy = int(round(cx - g.width / 2)), int(round(cy - g.height / 2))
        region = self.im.crop((ox, oy, ox + g.width, oy + g.height))
        self.im.paste(ImageChops.lighter(region, g), (ox, oy))

    def ring_of(self, items, r, size, draw_one, rot=math.pi / 2):
        n = len(items)
        for i, it in enumerate(items):
            a = rot - TAU * i / n  # clockwise from the top
            draw_one(it, r * math.cos(a), r * math.sin(a), size, a)

    def mask(self):
        return np.asarray(self.im, np.float32) / 255


# ------------------------------------------------------------- the glyphs
RUNES = [  # Elder Futhark as straight strokes, unit box, y up
    [[(.35, 0), (.35, 1)], [(.35, .55), (.8, .85)], [(.35, .82), (.75, 1)]],          # fehu
    [[(.25, 0), (.25, 1), (.75, .7), (.75, 0)]],                                        # uruz
    [[(.35, 0), (.35, 1)], [(.35, .78), (.72, .5), (.35, .22)]],                        # thurisaz
    [[(.35, 0), (.35, 1)], [(.35, 1), (.72, .8)], [(.35, .75), (.72, .55)]],            # ansuz
    [[(.3, 0), (.3, 1), (.7, .78), (.3, .55), (.72, 0)]],                               # raido
    [[(.7, 1), (.3, .5), (.7, 0)]],                                                     # kenaz
    [[(.2, 0), (.8, 1)], [(.2, 1), (.8, 0)]],                                           # gebo
    [[(.35, 0), (.35, 1), (.72, .8), (.35, .6)]],                                       # wunjo
    [[(.25, 0), (.25, 1)], [(.75, 0), (.75, 1)], [(.25, .65), (.75, .35)]],             # hagalaz
    [[(.5, 0), (.5, 1)], [(.25, .65), (.75, .35)]],                                     # naudiz
    [[(.5, 0), (.5, 1)]],                                                               # isa
    [[(.45, .88), (.2, .62), (.45, .38)], [(.55, .62), (.8, .38), (.55, .12)]],         # jera
    [[(.5, 0), (.5, 1)], [(.5, 1), (.78, .8)], [(.5, 0), (.22, .2)]],                   # eihwaz
    [[(.3, 0), (.3, 1), (.7, .75)], [(.3, 0), (.7, .25)]],                              # perthro
    [[(.5, 0), (.5, 1)], [(.5, .6), (.18, 1)], [(.5, .6), (.82, 1)]],                   # algiz
    [[(.72, 1), (.3, .66), (.7, .36), (.28, 0)]],                                       # sowilo
    [[(.5, 0), (.5, 1)], [(.5, 1), (.18, .7)], [(.5, 1), (.82, .7)]],                   # tiwaz
    [[(.3, 0), (.3, 1), (.72, .75), (.3, .5), (.72, .25), (.3, 0)]],                    # berkano
    [[(.22, 0), (.22, 1), (.5, .7), (.78, 1), (.78, 0)]],                               # ehwaz
    [[(.25, 0), (.25, 1), (.75, .55)], [(.75, 0), (.75, 1), (.25, .55)]],               # mannaz
    [[(.38, 0), (.38, 1), (.75, .7)]],                                                  # laguz
    [[(.5, 1), (.8, .5), (.5, 0), (.2, .5), (.5, 1)]],                                  # ingwaz
    [[(.2, 0), (.2, 1), (.8, 0), (.8, 1), (.2, 0)]],                                    # dagaz
    [[(.18, 0), (.75, .58), (.5, .9), (.25, .58), (.82, 0)]],                           # othala
]

TRIGRAMS = ["111", "110", "101", "100", "011", "010", "001", "000"]  # Fu Xi order
ZODIAC = [chr(c) for c in range(0x2648, 0x2654)]
PLANETS = ["☉", "☽", "☿", "♀", "♂", "♃", "♄"]
STEMS = list("甲乙丙丁戊己庚辛壬癸")
BRANCHES = list("子丑寅卯辰巳午未申酉戌亥")
WUXING = list("木火土金水")
ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV",
         "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]


def star4(pen, x, y, r, w):
    pts = []
    for i in range(8):
        a = math.pi / 2 + TAU * i / 8
        rr = r if i % 2 == 0 else r * 0.32
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    pen.line(pts, w, closed=True)


def ray_star(pen, n, r_long, r_short, r_in, w):
    for i in range(n):
        a = math.pi / 2 + TAU * i / n
        rr = r_long if i % 2 == 0 else r_short
        b0, b1 = a - TAU / (2 * n), a + TAU / (2 * n)
        pen.line([(r_in * math.cos(b0), r_in * math.sin(b0)), (rr * math.cos(a), rr * math.sin(a)),
                  (r_in * math.cos(b1), r_in * math.sin(b1))], w)


# --------------------------------------------------------- school designs
# Each design returns layers (pen, spin, order). spin is degrees per loop and
# must be a whole multiple of the layer's symmetry angle so loops are
# seamless. order sets when the layer draws itself in during a summon; a
# negative order means "cut this out of what is already drawn".

def design_rune(new):
    L = []
    p = new()
    p.circle(0.93, 0.012)
    p.circle(0.79, 0.018)
    L.append((p, 0.0, 0))
    p = new()
    p.ring_of(RUNES, 0.86, 0.1, lambda g, x, y, s, a: p.glyph_strokes(g, x, y, s, a, 0.011))
    L.append((p, 360 / 24 * 2, 1))
    p = new()
    p.circle(0.64, 0.01)
    p.polygon(8, 0.64, 0.012, step=3)
    p.ticks(24, 0.64, 0.72, 0.008)
    L.append((p, -360 / 8, 2))
    p = new()
    p.circle(0.27, 0.014)
    for k in range(3):  # three interlocked triangles
        p.polygon(3, 0.2, 0.011, rot=math.pi / 2 + TAU * k / 9)
    L.append((p, 120.0, 3))
    return L


def design_tarot(new):
    L = []
    p = new()
    p.circle(0.94, 0.01)
    p.circle(0.89, 0.016)
    p.circle(0.7, 0.012)
    L.append((p, 0.0, 0))
    p = new()
    p.ring_of(ROMAN, 0.795, 0.075, lambda s, x, y, sz, a: p.text(s, x, y, sz, a, FONT_SERIF, stroke=1))
    L.append((p, -360 / 22 * 2, 1))
    p = new()
    ray_star(p, 16, 0.62, 0.44, 0.3, 0.009)
    for i in range(8):
        a = math.pi / 2 + TAU * (i + 0.5) / 8
        star4(p, 0.56 * math.cos(a), 0.56 * math.sin(a), 0.05, 0.007)
    L.append((p, 360 / 8, 2))
    p = new()
    p.circle(0.3, 0.012)
    p.arc(0.36, math.radians(212), math.radians(328), 0.012, cy=0.19)   # the eye
    p.arc(0.36, math.radians(32), math.radians(148), 0.012, cy=-0.19)
    p.circle(0.075, 0.012)
    p.dot(0, 0, 0.03)
    L.append((p, 0.0, 3))
    return L


def design_iching(new):
    L = []
    p = new()
    p.circle(0.94, 0.014)
    p.circle(0.88, 0.008)
    p.ticks(64, 0.88, 0.94, 0.006)
    L.append((p, 360 / 64 * 4, 0))
    p = new()
    p.polygon(8, 0.84, 0.012, rot=math.pi / 2 + TAU / 16)
    p.polygon(8, 0.54, 0.01, rot=math.pi / 2 + TAU / 16)

    def tri(code, x, y, s, a):
        # three bars, the first line nearest the centre; yin bars are broken
        ca, sa = math.cos(a), math.sin(a)
        tx, ty = -sa, ca
        for j, ch in enumerate(code):
            rr = 0.62 + j * 0.075
            cx, cy = rr * ca, rr * sa
            hw = 0.1 + j * 0.015
            if ch == "1":
                p.line([(cx - tx * hw, cy - ty * hw), (cx + tx * hw, cy + ty * hw)], 0.03)
            else:
                gp = 0.028
                p.line([(cx - tx * hw, cy - ty * hw), (cx - tx * gp, cy - ty * gp)], 0.03)
                p.line([(cx + tx * gp, cy + ty * gp), (cx + tx * hw, cy + ty * hw)], 0.03)

    p.ring_of(TRIGRAMS, 0.7, 0.1, tri)
    L.append((p, -360 / 8, 1))
    p = new()
    r = 0.3
    p.circle(r, 0.014)
    p.arc(r / 2, math.pi / 2, 3 * math.pi / 2, 0.012, cy=r / 2)
    p.arc(r / 2, -math.pi / 2, math.pi / 2, 0.012, cy=-r / 2)
    p.dot(0, r / 2, 0.045)
    p.circle(0.045, 0.012, cy=-r / 2)
    L.append((p, 360.0, 2))
    p = new()
    p.circle(0.42, 0.008)
    p.ticks(8, 0.42, 0.5, 0.008, rot=math.pi / 2)
    L.append((p, 0.0, 3))
    return L


def design_astro(new):
    L = []
    p = new()
    p.circle(0.94, 0.012)
    p.circle(0.86, 0.008)
    p.circle(0.68, 0.014)
    L.append((p, 0.0, 0))
    p = new()
    p.ticks(12, 0.68, 0.86, 0.008, rot=math.pi / 2 + TAU / 24)
    p.ring_of(ZODIAC, 0.77, 0.1, lambda s, x, y, sz, a: p.text(s, x, y, sz, a, FONT_SYM))
    p.ticks(72, 0.9, 0.94, 0.005)
    L.append((p, 360 / 12, 1))
    p = new()
    p.polygon(6, 0.62, 0.012, step=2)
    p.circle(0.36, 0.01)
    L.append((p, -360 / 6, 2))
    p = new()
    ray_star(p, 8, 0.3, 0.17, 0.06, 0.009)  # compass rose
    p.dot(0, 0, 0.03)
    L.append((p, 360 / 4, 3))
    p = new()
    rng = np.random.default_rng(7)
    for _ in range(26):  # star dust between the rings
        a, rr = rng.uniform(0, TAU), rng.uniform(0.4, 0.6)
        p.dot(rr * math.cos(a), rr * math.sin(a), rng.uniform(0.006, 0.014))
    L.append((p, 360.0, 3))
    return L


def design_ganzhi(new):
    L = []
    p = new()
    p.circle(0.94, 0.014)
    p.circle(0.66, 0.012)
    L.append((p, 0.0, 0))
    p = new()
    p.circle(0.88, 0.007)
    p.ticks(12, 0.68, 0.88, 0.006, rot=math.pi / 2 + TAU / 24)
    p.ring_of(BRANCHES, 0.78, 0.115, lambda s, x, y, sz, a: p.text(s, x, y, sz, a, FONT_CJK))
    L.append((p, -360 / 12, 1))
    p = new()
    p.ring_of(STEMS, 0.55, 0.085, lambda s, x, y, sz, a: p.text(s, x, y, sz, a, FONT_CJK))
    p.circle(0.45, 0.009)
    L.append((p, 360 / 10, 2))
    p = new()
    p.polygon(5, 0.33, 0.012)
    p.polygon(5, 0.33, 0.009, step=2)  # the controlling cycle
    p.ring_of(WUXING, 0.33, 0.07, lambda s, x, y, sz, a: (p.d.ellipse([*p.P(x - 0.085, y + 0.085), *p.P(x + 0.085, y - 0.085)], fill=0),
                                                         p.circle(0.085, 0.01, cx=x, cy=y),
                                                         p.text(s, x, y, 0.1, a, FONT_CJK)))
    L.append((p, 360 / 5, 3))
    return L


def design_alchemy(new):
    L = []
    p = new()
    p.circle(0.94, 0.01)
    p.circle(0.9, 0.006)
    p.circle(0.7, 0.014)
    L.append((p, 0.0, 0))
    p = new()
    p.ring_of(PLANETS, 0.8, 0.105, lambda s, x, y, sz, a: p.text(s, x, y, sz, a, FONT_SYM))
    for i in range(7):
        a = math.pi / 2 - TAU * (i + 0.5) / 7
        p.dot(0.8 * math.cos(a), 0.8 * math.sin(a), 0.014)
    L.append((p, 360 / 7, 1))
    p = new()  # squaring the circle: square, triangle, circle
    p.polygon(4, 0.7, 0.012, rot=math.pi / 4)
    s = 0.7 / math.sqrt(2)
    p.line([(-s, -s), (s, -s), (0, s)], 0.012, closed=True)
    ri = s * 2 / (1 + math.sqrt(5)) * 1.0
    p.circle(ri, 0.011, cy=-s + ri)
    L.append((p, 0.0, 2))
    p = new()

    def elem(k, x, y, sz, a):  # air, fire, water, earth triangles
        up = k in (0, 1)
        pts = [(x - sz, y - sz * 0.8), (x + sz, y - sz * 0.8), (x, y + sz)] if up else \
              [(x - sz, y + sz * 0.8), (x + sz, y + sz * 0.8), (x, y - sz)]
        p.line(pts, 0.008, closed=True)
        if k in (0, 3):
            p.line([(x - sz * 1.15, y), (x + sz * 1.15, y)], 0.008)

    p.ring_of([0, 1, 2, 3], 0.52, 0.065, elem, rot=math.pi / 4)
    L.append((p, -360 / 4, 3))
    p = new()
    p.circle(0.06, 0.01)
    p.dot(0, 0, 0.018)
    L.append((p, 0.0, 3))
    return L


SCHOOLS = {
    # id: (name, design, core, mid, outer, wash, desc)
    "rune": ("盧恩", design_rune, "#ffffff", "#a8f0ff", "#1f6fd0", "#2a7fe0",
             "冰藍色的北歐盧恩法陣：外圈 24 個古符文，內圈八芒星與三角結。"),
    "tarot": ("塔羅", design_tarot, "#fff6fb", "#ffb3ec", "#a2219c", "#c43ab8",
              "洋紅色的塔羅法陣：大阿爾克那 0 到 XXI 的羅馬數字環，光芒星與中央之眼。"),
    "iching": ("易經", design_iching, "#fffdf2", "#ffe39a", "#a5701a", "#c98a1f",
               "金色的易經法陣：六十四刻度、八卦環，中央太極緩緩轉動。"),
    "astro": ("占星", design_astro, "#ffffff", "#c8c4ff", "#3a2fb8", "#4a3fd0",
              "靛藍色的占星法陣：十二星座符號、六芒星與羅盤，周圍散著星塵。"),
    "ganzhi": ("干支", design_ganzhi, "#fff5e8", "#ffb27a", "#c22a1c", "#d8402a",
               "朱紅色的干支法陣：外圈十二地支、內圈十天干，中央五行相生相剋。"),
    "alchemy": ("鍊金", design_alchemy, "#f4fffc", "#8ff3dc", "#0c7a6e", "#13998a",
                "青綠色的鍊金法陣：七行星符號、方圓三角的「化圓為方」與四元素。"),
}


def build_layers(c, school):
    return [(pen.mask(), spin, order) for pen, spin, order in SCHOOLS[school][1](lambda: Pen(c.W))]


def angle01(c):
    """0 at the top, growing clockwise, 0..1."""
    return ((np.arctan2(c.X, c.Y)) % TAU) / TAU


def compose(c, st, school, spin_t, reveal=None):
    if "layers" not in st:
        st["layers"] = build_layers(c, school)
        st["ang"] = angle01(c)
    m = np.zeros((c.H, c.W), np.float32)
    head = np.zeros_like(m)
    for mask, spin, order in st["layers"]:
        mm = rotate_mask(mask, -spin * spin_t)
        if reveal is not None:
            p = reveal(abs(order))
            if p <= 0:
                continue
            if p < 1:
                head = np.maximum(head, mm * np.exp(-((st["ang"] - p) / 0.025) ** 2))
                mm = mm * smooth(p + 0.015, p - 0.015, st["ang"])
        m = np.clip(m - mm, 0, 1) if order < 0 else np.maximum(m, mm)
    return m, head


def shade(c, school, m, head, bright=1.0, wash=0.0, R=None):
    _, _, core, mid, outer, washc, _ = SCHOOLS[school]
    img = c.blank()
    if wash > 0:
        R = c.R if R is None else R
        w = smooth(0.97, 0.9, R) * (0.35 + 0.65 * smooth(0.2, 0.92, R)) * wash
        img = over(img, layer(hexc(washc), w * 0.22))
    img = over(img, energy(c, m, core, mid, outer, glow_sigma=7, glow_gain=0.9 * bright, a=min(1.0, bright)))
    if bright > 1:
        img = add(img, layer(hexc(core), np.clip(blur(m, 1.2), 0, 1) * (bright - 1)), 1)
    if head.max() > 0:
        img = add(img, layer(hexc(core), np.clip(blur(head, 2.5) * 2.2, 0, 1)), 1)
        img = add(img, layer(hexc(mid), np.clip(blur(head, 9) * 2.5, 0, 1)), 0.8)
    return img


def make_summon(school):
    name, _, core, mid, outer, washc, desc = SCHOOLS[school]

    @fx(f"circle_{school}", f"{name}法陣・召喚", "circle", frames=48, fps=30, w=320, seed=200,
        tags=("法陣", name, "召喚", "大招"), desc=desc + "這版會自己畫出來、亮一下再消散，當施法開場。")
    def summon(c, t, st):
        def reveal(order):
            return ease_out(float(np.clip((t - 0.02 - 0.08 * order) / 0.24, 0, 1)), 1.6)

        grow = 0.86 + 0.14 * ease_out(min(t / 0.35, 1.0), 2)
        out_ = float(smooth(0.78, 1.0, t))
        scale = grow * (1 + 0.12 * ease_out(out_, 2))
        m, head = compose(c, st, school, t * 0.5, reveal=reveal)
        if abs(scale - 1) > 1e-3:
            m, head = scale_mask(m, scale), scale_mask(head, scale)
        pulse = 1 + 0.6 * math.exp(-((t - 0.7) / 0.05) ** 2)
        fade = 1 - out_
        img = shade(c, school, m * fade, head * fade, bright=pulse * (0.4 + 0.6 * fade),
                    wash=float(smooth(0.1, 0.4, t)) * fade, R=c.R / scale)
        k = (t - 0.68) / 0.3
        if 0 < k < 1:
            img = add(img, layer(hexc(mid), ring(c, 0.5 + 0.55 * ease_out(k, 2), 0.03 * (1 - k) + 0.004) * (1 - k)), 0.9)
            img = add(img, flash(c, 0.9, core, 0.45 * (1 - k) ** 2), 0.8)
        return bloom(img, (3, 10, 24), 0.35, 0.8)

    return summon


def make_loop(school):
    name, _, core, mid, outer, washc, desc = SCHOOLS[school]

    @fx(f"circle_{school}_loop", f"{name}法陣・常駐", "circle", frames=48, fps=24, loop=True, w=320, seed=200,
        tags=("法陣", name, "循環", "持續"), desc=desc + "這版無縫循環，可以一直踩在腳下。")
    def loop(c, t, st):
        m, head = compose(c, st, school, t)
        m = m * (0.78 + 0.22 * np.cos(TAU * (st["ang"] - t)))  # a light wave running round
        bright = 1.0 + 0.12 * math.sin(TAU * t)
        img = shade(c, school, m, head, bright=bright, wash=0.9 + 0.1 * math.sin(TAU * t))
        return bloom(img, (3, 10, 24), 0.3, 0.82)

    return loop


for _s in SCHOOLS:
    make_summon(_s)
    make_loop(_s)
