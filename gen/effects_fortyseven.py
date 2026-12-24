"""Batch 47 (2026-12-24): top-down effects drawn for three 煉金 moves in the dungeon:
golden threads pulling everything to one point before a flash (結合), a heavy grey lead orb
that flies with the shot (鉛), and a puff of white vapour left where you blinked away (昇華)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from fxkit import stroke_mask
from shine import hot

TAU = math.tau
GOLD = ("#ffffff", "#fff2c0", "#f0c040", "#7a4a08")
LEAD = ("#ffffff", "#e8ecf4", "#8890a0", "#2a2e3a")
VAPOR = ("#ffffff", "#f4faff", "#c8dcf0", "#5a6a80")


# ===================================================================== conjoin pull (one-shot)
@fx("conjoin_pull", "結合金線", "light", frames=26, fps=30, loop=False, w=384, h=384, seed=4701, anchor=(0.5, 0.5),
    tags=("吸入", "拉怪", "金", "爆炸", "俯視"),
    desc="俯視的結合一擊:外圈一圈金色光點同時拉出金線,沿著弧線往中心收,收到中心時亮起一團金光並炸開一圈光環。平貼地上播一次,適合把怪拉到一起再打的招。")
def conjoin_pull(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    u = min(1.0, t / 0.5)
    k = ease_out(u, 2)
    paths = []
    for j in range(10):
        a0 = j * TAU / 10
        pts = []
        for s in np.linspace(0, 1, 12):
            r = 0.92 * (1 - s * k)
            a = a0 + 0.6 * s * k
            pts.append((math.cos(a) * r, math.sin(a) * r))
        paths.append((pts, 1.0))
    if t < 0.55:
        thr = stroke_mask(c, paths, 0.012)
        img = add(img, hot(c, thr, GOLD, sig=3, a=0.9), 1.0)
        for j in range(10):
            a = j * TAU / 10 + 0.6 * k
            r = 0.92 * (1 - k)
            d = np.hypot(c.X - math.cos(a) * r, c.Y - math.sin(a) * r)
            img = add(img, layer(hexc("#fff4c8") * 1.3, smooth(0.04, 0.0, d)), 1.0)
    v = np.clip((t - 0.45) / 0.55, 0, 1)
    if v > 0:
        e = ease_out(v)
        img = add(img, layer(hexc("#fff0b0") * 1.3, smooth(0.5 * e + 0.05, 0.0, R) * (1 - smooth(0.1, 0.6, v))), 1.0)
        img = add(img, hot(c, smooth(0.03, 0.0, np.abs(R - 0.85 * e)) * (1 - v), GOLD, sig=4, a=1.0), 1.0)
    return img


# ===================================================================== lead orb (loop)
@fx("lead_orb", "鉛球", "earth", frames=24, fps=30, loop=True, w=256, h=256, seed=4702, anchor=(0.5, 0.5),
    tags=("鉛", "減速", "重", "投射物", "循環", "俯視"),
    desc="俯視的一顆沉重的鉛灰色球:球面有一圈慢慢轉的鉛符紋,邊上一層暗灰的重壓光暈,底下拖著一圈緩慢擴散的灰色波紋,看起來很重。平貼跟著投射物飛、循環播,適合緩慢、減速的重型飛行招。")
def lead_orb(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    for k in range(2):
        u = (t + k * 0.5) % 1.0
        img = add(img, layer(hexc("#a8b0c0"), smooth(0.02, 0.0, np.abs(R - (0.45 + 0.5 * u))) * (1 - u) * 0.6), 1.0)
    img = over(img, layer(hexc("#2a2e3a"), smooth(0.62, 0.5, R) * 0.5))
    ball = smooth(0.46, 0.43, R)
    shade = 0.45 + 0.55 * np.clip(1 - np.hypot(c.X + 0.15, c.Y - 0.15) / 0.5, 0, 1)
    img = over(img, layer(hexc("#7a8294") * shade[..., None] if False else hexc("#7a8294"), ball))
    img = add(img, layer(hexc("#e8ecf4"), smooth(0.14, 0.0, np.hypot(c.X + 0.16, c.Y - 0.16)) * 0.7), 1.0)
    band = (0.5 + 0.5 * np.cos((A - ph / 2) * 6)) ** 6 * smooth(0.03, 0.0, np.abs(R - 0.32))
    img = add(img, hot(c, band, LEAD, sig=2, a=0.8), 1.0)
    img = add(img, layer(hexc("#c8d0e0"), smooth(0.02, 0.0, np.abs(R - 0.45)) * 0.7), 1.0)
    return img


# ===================================================================== sublime vapour (one-shot)
@fx("sublime_vapor", "昇華白霧", "wind", frames=26, fps=30, loop=False, w=384, h=384, seed=4703, anchor=(0.5, 0.5),
    tags=("瞬移", "閃現", "霧", "風", "俯視"),
    desc="俯視的昇華白霧:原地一聲輕響冒出一圈白色蒸氣往外散,霧團一團團往外翻滾變淡,中間留下幾點閃光和一圈淡淡的結晶紋。平貼地上播一次,適合閃現、瞬移後原地留下的一團霧。")
def sublime_vapor(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    e = ease_out(min(1.0, t / 0.6))
    fade = 1 - smooth(0.4, 1.0, t)
    if "puffs" not in st:
        rng = np.random.default_rng(4703)
        st["puffs"] = [(rng.uniform(0, TAU), rng.uniform(0.35, 0.8), rng.uniform(0.12, 0.22)) for _ in range(14)]
    for a, s, sz in st["puffs"]:
        px, py = math.cos(a) * s * e, math.sin(a) * s * e
        d = np.hypot(c.X - px, c.Y - py)
        img = over(img, layer(hexc("#eef4fc"), smooth(sz * (0.6 + 0.6 * e), 0.0, d) * 0.55 * fade * (0.7 + 0.3 * c.noise(5, seed=3))))
    img = add(img, hot(c, smooth(0.025, 0.0, np.abs(R - 0.9 * e)) * (1 - smooth(0.0, 0.5, t)), VAPOR, sig=4, a=0.9), 1.0)
    hexr = 0.3 * (math.cos(math.pi / 6) / np.cos(np.mod(A, TAU / 6) - math.pi / 6))
    img = add(img, layer(hexc("#ffffff"), smooth(0.01, 0.0, np.abs(R - hexr)) * smooth(0.0, 0.2, t) * fade * 0.7), 1.0)
    img = add(img, layer(hexc("#ffffff") * 1.3, smooth(0.25, 0.0, R) * (1 - smooth(0.0, 0.25, t))), 1.0)
    return img
