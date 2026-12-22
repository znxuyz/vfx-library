"""Batch 33 (2026-12-23 night): a signature hit for each of the six dungeon schools, in the school's circle colours,
so a 2D game can give every school its own impact."""
import math
import numpy as np
from PIL import ImageFont
from registry import fx
from core import smooth, ease_out, hexc, layer, add, blur, mask_from_pil
from fxkit import Particles, draw_sparks, stroke_mask
from shine import hot, shock, rays, glint, light_dots
from effects_circles import SCHOOLS

TAU = math.tau
FONTS = {"sym": "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "cjk": "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
         "serif": "/usr/share/fonts/truetype/freefont/FreeSerif.ttf"}
GLYPH = {"tarot": ("XXI", "serif"), "iching": ("☯", "sym"), "astro": ("♃", "sym"), "ganzhi": ("龍", "cjk"),
         "alchemy": ("☿", "sym")}
NAMES = {"rune": "盧恩符印擊", "tarot": "塔羅命運擊", "iching": "太極陰陽擊", "astro": "星辰印記擊", "ganzhi": "龍印朱砂擊",
         "alchemy": "鍊金元素擊"}


def _glyph_mask(c, school, size):
    if school == "rune":
        # Tiwaz-like rune drawn as strokes (no font here carries runes)
        s = size
        paths = [([(0, -s), (0, s)], 1.0), ([(-0.6 * s, 0.45 * s), (0, s), (0.6 * s, 0.45 * s)], 1.0),
                 ([(-0.45 * s, -0.25 * s), (0.45 * s, 0.15 * s)], 1.0)]
        return stroke_mask(c, paths, size * 0.12)
    ch, fk = GLYPH[school]
    px = max(8, int(size * 2 * c.W / 2 * (0.6 if len(ch) > 1 else 1.0)))
    font = ImageFont.truetype(FONTS[fk], px)

    def draw(d, P, half):
        x, y = P(0, 0)
        d.text((x, y), ch, fill=255, font=font, anchor="mm")
    return mask_from_pil(c, draw)


def _school_hit(school):
    name, _, core, mid, outer, wash, _d = SCHOOLS[school]
    cols = (core, mid, outer, wash)

    @fx("sigil_" + school, NAMES[school], "circle", frames=32, fps=30, w=320, h=320, seed=3300 + len(school),
        tags=("流派", name, "命中", "符印"),
        desc=f"{name}流派的招牌命中：目標身上先浮出一個發光的{name}符印、亮到最亮時炸開，兩圈{name}色的光環擴散，中間射出光芒，符印碎成光點往外飄散。顏色跟{name}法陣同一套。")
    def f(c, t, st):
        img = c.blank()
        if "g" not in st:
            st["g"] = _glyph_mask(c, school, 0.32)
        g = st["g"]
        grow = ease_out(smooth(0.0, 0.25, t), 2.2)
        fade = 1 - smooth(0.4, 0.7, t)
        if fade > 0.01:
            # glyph grows in from a smaller copy (cheap zoom: blend a blurred halo while it fades in)
            img = add(img, hot(c, g * grow, cols, sig=6, a=fade, hdr=1.2), 1.0)
            img = add(img, layer(hexc(wash), np.clip(blur(g, 10) * 1.5, 0, 1) * 0.5 * grow * fade), 1.0)
        img = add(img, shock(c, 0, 0, 0.42 + 0.03 * math.sin(t * 20), 0.012, cols, a=grow * fade * 0.8, sig=4), 1.0)
        q = (t - 0.3) / 0.6
        if 0 < q < 1:
            for k, d0 in enumerate((0.0, 0.1)):
                qq = q - d0
                if 0 < qq < 1:
                    img = add(img, shock(c, 0, 0, 0.1 + 0.8 * ease_out(qq, 2.2), 0.018 * (1 - qq) + 0.005, cols, a=(1 - qq) ** 1.2, sig=5), 1.0)
            if q < 0.35:
                k = q / 0.35
                img = add(img, glint(c, 0, 0, 0.65, core, a=1 - k, rot=0.35), 1.0)
                img = add(img, rays(c, 0, 0, 12, 0.05, 0.75, 12, c.seed, k, mid, a=0.8 * (1 - k)), 1.0)
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 36, speed=(0.5, 1.5), size=(0.006, 0.012), life=(0.4, 0.8),
                                delay=(0.0, 0.1), drag=2.0, spread_r=0.25)
        draw_sparks(img, c, st["p"], max(0.0, (t - 0.3) / 0.7), hexc(mid) * 1.3, core, tail=0.04)
        return img
    return f


for _s in SCHOOLS:
    _school_hit(_s)
