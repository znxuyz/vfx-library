"""Polish round 23 (2026-12-23 night): older effects that still read flat next to
the rest of the library get light, glow and motion layered on top."""
import math
import numpy as np
from core import smooth, ease_out, hexc, layer, over, add, blur, splat
from fxkit import Particles, draw_sparks, ring, stroke_mask
from shine import hot, shock, rays, glint, comet, light_dots
from effects_polish import upgrade, aura, glow_up, _ribbon

TAU = math.tau
CYAN = ("#ffffff", "#d8fff4", "#6fe0d0", "#1f6a70")
FIRE = ("#ffffff", "#ffe08a", "#ff7a1a", "#8a1a0a")
WATER = ("#ffffff", "#c9f3ff", "#4fb8f0", "#0d3a6e")
GHOST = ("#ffffff", "#e8dcff", "#a88aff", "#3a1a6a")
QI = ("#ffffff", "#e0f4ff", "#6ab8ff", "#1a3a8a")


# ===================================================================== tornado
@upgrade("tornado", glam=1.0,
         desc="一道上寬下窄的青白龍捲風一直旋轉，外圈有幾條發亮的氣流帶螺旋往上捲，碎石和光點繞著風柱打轉，腳下捲起一圈塵土和風環，可無縫循環，適合控場或持續傷害。")
def tornado(c, t, st, old):
    bot, top = -1.35, 1.3
    img = old(c, t, st)
    img = aura(img, c, "#7fe8d8", sig=7, k=0.9, a=0.55)
    back = np.zeros_like(c.X)
    front = []
    for k in range(4):
        pts_f, pts_b = [], []
        for j in range(48):
            h = j / 47
            y = bot + 0.05 + h * (top - bot - 0.15)
            w = 0.12 + 0.55 * h ** 1.4 + 0.06
            ph = TAU * (t * 2 + k / 4) + h * 7
            x = 0.08 * math.sin(h * 4 + TAU * t) + math.sin(ph) * w
            (pts_f if math.cos(ph) > 0 else pts_b).append((x, y + math.cos(ph) * 0.04))
        for pts, front_side in ((pts_f, True), (pts_b, False)):
            # split into contiguous runs so the ribbon never jumps across the funnel
            run = []
            for p in pts + [None]:
                if p is not None and (not run or abs(p[1] - run[-1][1]) < 0.12):
                    run.append(p)
                    continue
                if len(run) > 3:
                    m = _ribbon(c, run, 0.022, seg=6)
                    if front_side:
                        front.append(m)
                    else:
                        back += m
                run = [p] if p is not None else []
    img = add(img, layer(hexc("#9ff0e0"), np.clip(back, 0, 1) * 0.25), 1.0)
    for m in front:
        img = add(img, hot(c, m, CYAN, sig=4, a=0.85, hdr=1.15), 1.0)
    img = add(img, shock(c, 0, bot + 0.02, 0.32 + 0.03 * math.sin(TAU * t * 2), 0.016, CYAN, sy=0.25, a=0.7, sig=4), 1.0)
    img = add(img, shock(c, 0, bot + 0.02, 0.2 + 0.35 * (t * 2 % 1), 0.012, CYAN, sy=0.25, a=0.6 * (1 - t * 2 % 1), sig=3), 1.0)
    pts = []
    for i in range(14):
        a = TAU * (t * 3 + i / 14)
        hh = (i * 0.37) % 1
        if math.cos(a) <= 0:
            continue
        w = 0.12 + 0.55 * hh ** 1.4 + 0.12
        pts.append((math.sin(a) * w, bot + hh * (top - bot) * 0.9 + 0.1, 0.008 + 0.004 * (i % 3)))
    light_dots(img, c, pts, "#9ff0e0", "#ffffff", a=0.9)
    return img


# ==================================================================== campfire
@upgrade("campfire", glam=0.8,
         desc="交叉堆疊的木柴上燒著一團發亮的營火，火舌忽高忽低、外圈有暖橘色光暈，火星一顆顆往上飄、偶爾閃一下，地上一圈暖光跟著呼吸，頂上飄著淡淡的煙，原地循環，適合營地或休息點。")
def campfire(c, t, st, old):
    gy = -c.ar * 0.76
    img = c.blank()
    breath = 0.5 + 0.5 * math.sin(t * TAU * 3) * math.cos(t * TAU * 2)
    # soft smoke above the flame
    for i in range(4):
        q = (t + i / 4) % 1
        x = 0.05 * math.sin(q * TAU + i) + 0.06 * q
        y = gy + 0.95 + q * 0.85
        splat(img, c, x, y, 0.07 + 0.09 * q, hexc("#6a5a66"), 0.22 * math.sin(math.pi * q), soft=1.0)
    base = old(c, t, st)
    img = over(img, base)
    img = aura(img, c, "#ff8a2a", sig=9, k=0.7, a=0.45 + 0.15 * breath)
    img = add(img, shock(c, 0, gy, 0.5 + 0.04 * breath, 0.05, ("#ffd08a", "#ffb05a", "#ff7a2a", "#5a1a0a"),
                         sy=0.3, a=0.2, sig=8), 1.0)
    pts = []
    for i in range(10):
        u = (t * 2 + i / 10) % 1
        x = 0.18 * math.sin(i * 2.3) + 0.06 * math.sin(u * TAU * 2 + i)
        pts.append((x, gy + 0.45 + u * 1.2, 0.006 * (1 - u) + 0.003))
        if (i + int(t * 16)) % 7 == 0:
            img = add(img, glint(c, x, gy + 0.45 + u * 1.2, 0.06, "#fff0c0", a=0.7 * (1 - u)), 1.0)
    light_dots(img, c, pts, "#ffa03a", "#fff6c8", a=0.85)
    return img


# ===================================================================== qi aura
@upgrade("qi_aura", glam=1.1,
         desc="角色全身冒出白藍色的真氣，像火焰一樣一舌一舌往上竄，外緣發亮，兩道氣流光帶繞著身體螺旋往上，腳下一圈氣環跟著呼吸，光點一路往上飄，可循環，適合運功、蓄氣或開大前。")
def qi_aura(c, t, st, old):
    gy = -c.ar * 0.8
    img = c.blank()
    h = c.Y - gy
    w = 0.34 * (1 - 0.35 * np.clip(h / 1.3, 0, 1))
    tongues = 0.5 + 0.5 * np.sin(c.X * 14 + TAU * t * 2 + np.sin(h * 5 - TAU * t) * 1.5)
    n = c.noise(1, 0, -t * 2, 3, X=c.X * 3, Y=c.Y * 1.4)
    u = np.abs(c.X) / np.maximum(w, 1e-3)
    v = 1 - u - (n - 0.5) * 0.9 - smooth(0.05, 1.25, h) * (0.7 + 1.0 * tongues)
    v = np.where(h > 0, v, -1) - smooth(0.12, 0.0, h) * 0.6 - smooth(0.75, 1.0, h) * 2
    img = add(img, layer(hexc("#6ab8ff"), smooth(-0.1, 0.5, v) * 0.1), 1.0)
    rim = smooth(-0.02, 0.04, v) * smooth(0.18, 0.05, v)
    img = add(img, hot(c, rim, QI, sig=5, a=0.75, hdr=1.1), 1.0)
    inner = smooth(0.2, 0.6, v) * (0.4 + 0.6 * n)
    img = add(img, hot(c, inner * 0.6, QI, sig=6, a=0.35), 1.0)
    for k in range(2):
        pts = []
        for j in range(36):
            q = j / 35
            ph = TAU * (t * 2 + k / 2) - q * 6
            rr = 0.44 - 0.12 * q
            pts.append((math.sin(ph) * rr, gy + 0.08 + q * 1.15 + math.cos(ph) * 0.05))
        front = [p for p, j in zip(pts, range(36)) if math.cos(TAU * (t * 2 + k / 2) - j / 35 * 6) > -0.2]
        if len(front) > 3:
            img = add(img, hot(c, _ribbon(c, front, 0.016, seg=6), QI, sig=4, a=0.7), 1.0)
    br = 0.5 + 0.5 * math.sin(TAU * t * 2)
    img = add(img, shock(c, 0, gy + 0.02, 0.46 + 0.03 * br, 0.014, QI, sy=0.24, a=0.8, sig=4), 1.0)
    img = add(img, shock(c, 0, gy + 0.02, 0.25 + 0.3 * (t * 2 % 1), 0.01, QI, sy=0.24, a=0.6 * (1 - t * 2 % 1), sig=3), 1.0)
    pts = []
    for i in range(16):
        q = (t * (1 + i % 2) + i / 16) % 1
        x0 = 0.34 * math.sin(i * 2.7)
        pts.append((x0 * (1 - q * 0.3), gy + 0.1 + q * 1.2, 0.006 + 0.003 * (i % 3)))
    light_dots(img, c, pts, "#9fd8ff", "#ffffff", a=0.85)
    return img


# ================================================================ water splash
@upgrade("water_splash", glam=1.0,
         desc="水團一砸下去先亮白一下，炸開成一圈帶泡沫的浪花，外圈一道發亮的水環往外推，水珠帶高光甩出去、落地再濺小水花，最後留下兩圈漣漪，適合水系命中或落水。")
def water_splash(c, t, st, old):
    img = old(c, t, st)
    img = aura(img, c, "#5ac8ff", sig=6, k=0.9, a=0.6 * (1 - smooth(0.5, 1.0, t)))
    img = glow_up(c, img, WATER, sig=4, a=0.45, lo=0.7, hi=0.98)
    if t < 0.22:
        k = t / 0.22
        img = add(img, hot(c, smooth(0.22 * (1 - k) + 0.04, 0.0, c.R), WATER, sig=8, a=1 - k), 1.0)
        img = add(img, glint(c, 0, 0, 0.45, "#e8fbff", a=1 - k, rot=0.3), 1.0)
    q = t / 0.55
    if q < 1:
        img = add(img, shock(c, 0, 0, 0.15 + 0.75 * ease_out(q, 2), 0.02, WATER, a=(1 - q) ** 1.3, sig=5), 1.0)
    for i in range(7):
        a = TAU * i / 7 + 0.4
        q = (t - 0.3 - 0.03 * i) / 0.4
        if 0 < q < 1:
            rr = 0.72 + 0.06 * (i % 3)
            img = add(img, shock(c, math.cos(a) * rr, math.sin(a) * rr, 0.02 + 0.08 * ease_out(q, 2), 0.008, WATER,
                                 a=0.7 * (1 - q), sig=2), 1.0)
    return img


# ================================================================== ghost wail
def _ghost_pos(i, t):
    a0 = TAU * i / 5 + 0.4
    q = float(np.clip((t - 0.06 * i) / 0.8, 0, 1))
    rr = 0.08 + 0.62 * ease_out(q, 1.6)
    ang = a0 + 1.6 * q
    return q, math.cos(ang) * rr, math.sin(ang) * rr * 0.8 + 0.1 * q


@upgrade("ghost_wail", glam=1.1,
         desc="中間一團暗紫色的怨氣炸開，一圈圈發亮的扭曲音波往外擴散，幾隻小幽靈拖著淡紫色的尾巴一邊打轉一邊往外飄走，適合幽靈、亡靈系怪物的恐懼或沉默技能。")
def ghost_wail(c, t, st, old):
    img = c.blank()
    fade = math.sin(math.pi * t)
    core = smooth(0.45, 0.0, c.R) * (0.5 + 0.5 * c.noise(4, t, 0, 3))
    img = over(img, layer(hexc("#2a1440"), core * 0.55 * fade))
    for i in range(4):
        q = (t - i * 0.12) / 0.6
        if 0 < q < 1:
            r = 0.12 + 0.8 * ease_out(q, 2)
            D = c.R + 0.025 * np.sin(c.A * 9 + q * 8 + i)
            m = smooth(0.016, 0.0, np.abs(D - r))
            img = add(img, hot(c, m, GHOST, sig=4, a=(1 - q) ** 1.1 * 0.9), 1.0)
    for i in range(5):
        q, x, y = _ghost_pos(i, t)
        if 0.02 < q < 0.98:
            q2, x2, y2 = _ghost_pos(i, t - 0.09)
            img = add(img, comet(c, x, y, x2 - (x - x2) * 0.6, y2 - (y - y2) * 0.6, 0.045, GHOST, sig=5,
                                 a=0.55 * math.sin(math.pi * q) ** 0.6), 1.0)
    base = old(c, t, st)
    img = over(img, aura(base, c, "#b89aff", sig=5, k=0.9, a=0.6 * fade))
    q = t / 0.3
    if q < 1:
        img = add(img, hot(c, smooth(0.2 * (1 - q) + 0.03, 0.0, c.R), GHOST, sig=7, a=(1 - q) * 0.8), 1.0)
    return img


# ================================================================== spike trap
@upgrade("spike_trap", glam=1.0,
         desc="地面先亮起一道發紅的裂縫當作預警，接著一排尖石刺猛地從地裡竄出，衝出瞬間地面震出一圈衝擊環和碎石塵土，石刺尖端閃一下，停一下再縮回去，適合陷阱機關或土系怪物的範圍攻擊。")
def spike_trap(c, t, st, old):
    gy = -c.ar * 0.6
    img = c.blank()
    # warning crack glows before the spikes come up
    warn = smooth(0.0, 0.12, t) * (1 - smooth(0.2, 0.35, t))
    if warn > 0.01:
        if "cr" not in st:
            r = np.random.default_rng(c.seed + 7)
            pts = [(-0.75, gy)]
            for j in range(1, 13):
                pts.append((-0.75 + 1.5 * j / 12, gy + r.uniform(-0.018, 0.018)))
            st["cr"] = stroke_mask(c, [(pts, 1.0)], 0.008)
        img = add(img, hot(c, st["cr"], ("#ffffff", "#ffd08a", "#ff6a1a", "#5a1a0a"), sig=4, a=warn), 1.0)
    base = old(c, t, st)
    up = smooth(0.15, 0.27, t) * (1 - smooth(0.7, 0.95, t))
    base = aura(base, c, "#ffcf8a", sig=4, k=0.8, a=0.35 * up)
    img = over(img, base)
    q = (t - 0.16) / 0.4
    if 0 < q < 1:
        img = add(img, shock(c, 0, gy, 0.15 + 0.7 * ease_out(q, 2), 0.016, ("#ffffff", "#ffe8c0", "#d8a060", "#4a2a10"),
                             sy=0.2, a=(1 - q) ** 1.3 * 0.85, sig=4), 1.0)
    q = (t - 0.25) / 0.2
    if 0 < q < 1:
        for x, hh in ((-0.1, 0.95), (0.12, 0.85), (-0.32, 0.75)):
            img = add(img, glint(c, x, gy + hh, 0.12, "#fff4e0", a=math.sin(math.pi * q), rot=0.4 + x), 1.0)
    return img


# ================================================================== round 24
SCI = ("#ffffff", "#dff4ff", "#4aa8ff", "#10306a")
GOLD = ("#ffffff", "#fff0b0", "#ffc040", "#6a4a0a")


@upgrade("emp_pulse", glam=1.1,
         desc="中心先閃一道白藍電光，三圈帶六角格紋的電磁波一圈圈往外推，最外圈發亮還爬著細細的電弧，掃過的地方留下淡淡的格線再暗掉，適合科幻系的範圍麻痺或破盾。")
def emp_pulse(c, t, st, old):
    img = old(c, t, st)
    img = aura(img, c, "#4aa8ff", sig=7, k=0.9, a=0.6 * (1 - smooth(0.6, 1.0, t)))
    for i in range(3):
        tt = (t - i * 0.12) / 0.6
        if 0 < tt < 1:
            r = 0.05 + 0.9 * ease_out(tt, 2.2)
            img = add(img, shock(c, 0, 0, r, 0.014, SCI, a=(1 - tt) ** 0.9 * (1.0 if i == 0 else 0.6), sig=5), 1.0)
    if t < 0.2:
        k = t / 0.2
        img = add(img, glint(c, 0, 0, 0.5, "#e8f6ff", a=1 - k, rot=0.2), 1.0)
        img = add(img, rays(c, 0, 0, 10, 0.05, 0.6 * (0.4 + k), 14, c.seed, k, "#cfeaff", a=0.7 * (1 - k)), 1.0)
    return img


@upgrade("revive_feathers", glam=1.1,
         desc="天上一根根發亮的白金色羽毛旋轉著飄下來，地上兩圈金色光環亮起，一道金白色光柱從地面往上沖、四周射出光芒，最後頂端白光一閃，適合復活、大補或救援。")
def revive_feathers(c, t, st, old):
    gy = -c.ar * 0.8
    img = old(c, t, st)
    img = aura(img, c, "#ffd870", sig=7, k=0.6, a=0.35)
    cf = smooth(0.1, 0.3, t) * (1 - smooth(0.8, 1.0, t))
    img = add(img, shock(c, 0, gy, 0.55, 0.014, GOLD, sy=0.22, a=0.8 * cf, sig=4), 1.0)
    for k, t0 in enumerate((0.45, 0.6)):
        q = (t - t0) / 0.35
        if 0 < q < 1:
            img = add(img, shock(c, 0, gy, 0.25 + 0.6 * ease_out(q, 2), 0.014, GOLD, sy=0.22, a=(1 - q) ** 1.2, sig=4), 1.0)
    q = (t - 0.55) / 0.35
    if 0 < q < 1:
        img = add(img, rays(c, 0, gy + 0.6, 12, 0.15, 0.9, 12, c.seed, q, "#fff0c0", a=0.5 * math.sin(math.pi * q), hdr=1.1), 1.0)
    q = (t - 0.62) / 0.2
    if 0 < q < 1:
        img = add(img, glint(c, 0, gy + 0.6, 0.6, "#fffbe8", a=1 - q, rot=0.1), 1.0)
    return img


@upgrade("egg_hatch", glam=0.5,
         desc="一顆蛋左右搖晃、裂縫透出金光，最後蛋殼一炸開，金色光芒和星星往外射，地上一圈光環，蛋殼碎片飛出去，適合寵物孵化、抽到新夥伴或開禮物。")
def egg_hatch(c, t, st, old):
    img = old(c, t, st)
    img = aura(img, c, "#ffe08a", sig=6, k=0.8, a=0.25 + 0.45 * smooth(0.3, 0.6, t) * (1 - smooth(0.85, 1.0, t)))
    q = (t - 0.5) / 0.45
    if 0 < q < 1:
        gy = -c.ar * 0.45
        img = add(img, shock(c, 0, gy, 0.15 + 0.6 * ease_out(q, 2), 0.014, GOLD, sy=0.3, a=(1 - q) ** 1.2, sig=4), 1.0)
        img = add(img, rays(c, 0, 0.0, 9, 0.1, 0.8, 12, c.seed, q, "#fff0c0", a=0.55 * (1 - q), hdr=1.1), 1.0)
        if q < 0.4:
            img = add(img, glint(c, 0, 0.0, 0.55, "#fffbe8", a=1 - q / 0.4, rot=0.3), 1.0)
    return img


@upgrade("muzzle_flash", glam=1.0,
         desc="砲口一下子噴出星形白光和一道火舌，外圈帶橘紅光暈，接著留下一小團慢慢散開的灰煙和幾顆火星，適合槍、砲、炮台開火。")
def muzzle_flash(c, t, st, old):
    img = old(c, t, st)
    a = 1 - smooth(0.15, 0.45, t)
    if a > 0.01:
        img = aura(img, c, "#ff8a2a", sig=6, k=0.9, a=0.6 * a)
    return img


# ================================================================== round 25
from fxkit import cel_volume, puff_field, rock_poly  # noqa: E402
from core import jagged_path, ease_in  # noqa: E402
from sprites import Canvas  # noqa: E402

LAVA = ("#ffffff", "#ffe0a0", "#ff6a1a", "#6a1a0a")


@upgrade("earthquake_rift", glam=0.75,
         desc="一道噴著岩漿紅光的裂縫從左到右撕開地面，沿著裂縫一根根有立體光影的尖岩柱接連破土衝出、每一根都震出一圈衝擊環，碎石往上噴、塵土翻滾，裂縫裡的熔岩光一路亮到最後，岩柱再崩碎沉回地下。")
def earthquake_rift(c, t, st, old):
    img = c.blank()
    gy = -c.ar * 0.45
    if "path" not in st:
        rng = np.random.default_rng(c.seed)
        st["path"] = jagged_path(rng, (-0.95, gy), (0.95, gy), 6, 0.05)
        st["sp"] = [(x + rng.uniform(-0.05, 0.05), rng.uniform(0.4, 0.8) * (1.15 - 0.4 * abs(x)), rng.uniform(-0.3, 0.3),
                     rng.uniform(0.07, 0.11)) for x in np.linspace(-0.8, 0.8, 9)]
        st["rk"] = Particles(rng, 26, origin=(0, gy + 0.05), speed=(1.0, 2.2), angle=(0.35, math.pi - 0.35),
                             size=(0.02, 0.045), life=(0.5, 0.9), delay=(0.1, 0.4), drag=1.0, grav=(0, -4.0), spread_r=0.9)
        st["polys"] = [rock_poly(rng, 6, 0.35) for _ in range(26)]
        st["em"] = Particles(rng, 40, origin=(0, gy), speed=(0.6, 1.5), angle=(0.4, math.pi - 0.4), size=(0.006, 0.012),
                             life=(0.4, 0.8), delay=(0.05, 0.5), drag=2.0, grav=(0, 0.6), spread_r=0.9)
    fade = 1 - smooth(0.8, 1.0, t)
    reach = -0.95 + 1.9 * ease_out(smooth(0.0, 0.3, t), 2)
    vis = [p for p in st["path"] if p[0] <= reach]
    # scorched ground glow under the rift
    glow = smooth(0.3, 0.0, np.abs(c.Y - gy) / 0.45) * smooth(reach + 0.1, reach - 0.1, c.X) * smooth(1.0, 0.8, np.abs(c.X))
    img = add(img, layer(hexc("#ff4a1a") * 0.8, glow * 0.35 * fade), 1.0)
    lava = stroke_mask(c, [(vis, 1.0)], 0.03) if len(vis) > 1 else None
    # rock pillars as one shaded field
    D = np.full_like(c.X, -1.0)
    for k, (x, h, a, w) in enumerate(st["sp"]):
        t0 = 0.08 + (x + 0.8) / 1.6 * 0.25
        up = ease_out(smooth(t0, t0 + 0.07, t), 3) * (1 - ease_in(smooth(0.78, 0.95, t), 2))
        if up < 0.02:
            continue
        H = h * up
        dx, dy = c.X - x, c.Y - gy + 0.03
        ca, sa = math.cos(a), math.sin(a)
        along = dy * ca + dx * sa
        across = dx * ca - dy * sa
        u = np.clip(along / H, 0, 1)
        half = w * (1 - u) ** 0.8 + 0.008
        jag = (c.noise(16, 0, 0, c.seed + k) - 0.5) * 0.03
        d = (half - np.abs(across + jag)) / w
        d = np.where((along >= 0) & (along <= H), d, -1)
        D = np.maximum(D, d)
        q = (t - t0) / 0.35
        if 0 < q < 1:
            img = add(img, shock(c, x, gy, 0.05 + 0.3 * ease_out(q, 2), 0.012, LAVA, sy=0.3, a=(1 - q) * 0.7, sig=4), 1.0)
        q = (t - t0 - 0.05) / 0.15
        if 0 < q < 1:
            tx, ty = x + sa * H, gy + ca * H
            img = add(img, glint(c, tx, ty, 0.12, "#fff0d0", a=1 - q, rot=0.3 + k), 1.0)
    if D.max() > -1:
        img = over(img, cel_volume(c, D, ("#22160f", "#4a3528", "#7a5e46", "#b0926c"), depth=0.02, rim="#120a06"))
        lit = smooth(0.08, 0.0, c.Y - gy) * (c.Y > gy - 0.04) * smooth(-0.05, 0.1, D)
        img = add(img, layer(hexc("#ff7a2a"), lit * 0.45 * fade), 1.0)
    if lava is not None:
        img = add(img, hot(c, lava * (D < 0.0), LAVA, sig=6, a=fade, hdr=1.2), 1.0)
    dust = smooth(0.08, 0.3, t) * (1 - smooth(0.7, 1.0, t))
    d = puff_field(c, 0, gy - 0.06, 0.95, t * 2, c.seed, lumps=1.2, Y=(c.Y - gy) * 3.2 + gy)
    img = over(img, cel_volume(c, d - 0.4, ("#6a5a4e", "#988878", "#c8baa8"), depth=0.04, alpha=dust * 0.7))
    cv = Canvas(c)
    xs, ys, _, _, age, alive = st["rk"].at(t)
    for i in np.nonzero(alive)[0]:
        if ys[i] < gy - 0.1:
            continue
        cv.sprite(st["polys"][i], float(xs[i]), float(ys[i]), float(st["rk"].size[i]), ang=float(t * 9 + i), fill="#6a4e3c",
                  line="#120a06", hi="#c8a880", alpha=float(1 - age[i] ** 3), lw=0.14)
    img = over(img, cv.layer())
    draw_sparks(img, c, st["em"], t, hexc("#ff8a2a") * 1.3, "#fff0c0", tail=0.03)
    return img


# ================================================================== round 26
TOX = ("#ffffff", "#e8ffb0", "#8aff4a", "#3a1a5a")


@upgrade("poison_cloud", glam=0.6,
         desc="貼地翻滾的紫綠色毒霧，外圈透著一層發亮的毒綠光，霧裡一顆顆發光的毒泡泡冒出來再啵地破掉，幾縷綠煙往上飄，可循環當中毒狀態或毒沼地形。")
def poison_cloud(c, t, st, old):
    img = old(c, t, st)
    img = aura(img, c, "#9aff4a", sig=8, k=0.7, a=0.35 + 0.08 * math.sin(TAU * t * 2))
    gy = -0.35
    for i in range(3):
        q = (t + i / 3) % 1
        x = -0.35 + 0.35 * i + 0.06 * math.sin(q * TAU + i)
        img = add(img, comet(c, x, gy + 0.2 + q * 0.75, x - 0.02, gy + 0.05 + q * 0.6, 0.035, TOX, sig=5,
                             a=0.35 * math.sin(math.pi * q)), 1.0)
    for i in range(6):
        q = (t * 2 + i / 6) % 1
        x = -0.5 + 0.2 * i + 0.03 * math.sin(i * 3)
        y = gy + 0.1 + 0.12 * (i % 2)
        if q < 0.8:
            r = 0.02 + 0.03 * (q / 0.8)
            img = add(img, shock(c, x, y + q * 0.12, r, 0.006, TOX, a=0.8 * (q / 0.8) ** 0.5, sig=2), 1.0)
        else:
            k = (q - 0.8) / 0.2
            img = add(img, shock(c, x, y + 0.1, 0.05 + 0.05 * k, 0.005, TOX, a=1 - k, sig=2), 1.0)
    return img


@upgrade("loot_beam", glam=1.1,
         desc="掉寶時從地面往上衝的一道光柱，中間白熱、外圈帶寬寬的金色光暈，地上一圈光環慢慢呼吸、往外送出波紋，光點和小星星沿著光柱往上飄，頂端一閃一閃，可循環。金色是傳說級，換色就能做紫色史詩、藍色稀有。")
def loot_beam(c, t, st, old):
    gy = -c.ar * 0.84
    img = old(c, t, st)
    br = 0.5 + 0.5 * math.sin(TAU * t * 2)
    col = smooth(0.06, 0.0, np.abs(c.X)) * smooth(gy - 0.02, gy + 0.1, c.Y) * smooth(c.ar * 0.95, c.ar * 0.3, c.Y)
    img = add(img, hot(c, col, GOLD, sig=7, a=0.55 + 0.15 * br, hdr=1.1), 1.0)
    img = add(img, shock(c, 0, gy, 0.3 + 0.03 * br, 0.014, GOLD, sy=0.25, a=0.8, sig=4), 1.0)
    q = t * 2 % 1
    img = add(img, shock(c, 0, gy, 0.12 + 0.5 * q, 0.01, GOLD, sy=0.25, a=0.7 * (1 - q), sig=3), 1.0)
    pts = []
    for i in range(12):
        u = (t * (1 + i % 2) + i / 12) % 1
        pts.append((0.08 * math.sin(i * 2.1 + u * TAU), gy + 0.1 + u * (c.ar * 1.6), 0.006 + 0.003 * (i % 3)))
    light_dots(img, c, pts, "#ffd870", "#ffffff", a=0.85)
    tw = 0.5 + 0.5 * math.sin(TAU * t * 4)
    img = add(img, glint(c, 0, c.ar * 0.55, 0.18, "#fff4d0", a=0.5 + 0.4 * tw, rot=TAU * t / 4), 1.0)
    return img


@upgrade("level_up", glam=1.1,
         desc="腳下金色光圈一亮，一道金白光柱往上衝，三圈光環一層層往上升，箭頭一層層往上飛，最後頂端炸出一大朵帶光芒的星星，適合升級、突破或成就達成。")
def level_up(c, t, st, old):
    gy = -c.ar * 0.8
    img = old(c, t, st)
    img = aura(img, c, "#ffd050", sig=7, k=0.8, a=0.5 * (1 - smooth(0.8, 1.0, t)))
    for k in range(3):
        q = (t - 0.12 - k * 0.1) / 0.45
        if 0 < q < 1:
            y = gy + 0.05 + ease_out(q, 1.6) * 1.2
            img = add(img, shock(c, 0, y, 0.32 - 0.1 * q, 0.012, GOLD, sy=0.25, a=math.sin(math.pi * q), sig=4), 1.0)
    q = (t - 0.62) / 0.3
    if 0 < q < 1:
        top = gy + 1.45
        img = add(img, rays(c, 0, top, 10, 0.05, 0.4 + 0.25 * q, 12, c.seed, q, "#fff0c0", a=0.7 * (1 - q), hdr=1.2), 1.0)
        img = add(img, glint(c, 0, top, 0.4, "#fffbe8", a=1 - q, rot=0.2), 1.0)
    return img


# ================================================================== round 28
BLUE = ("#ffffff", "#e0f4ff", "#5ab0ff", "#1a3a8a")


@upgrade("talisman_burn", glam=1.0,
         desc="黃色符紙浮起，紅字發光，火從下往上把符燒掉、燒焦的邊緣發著橘光、火星一路往上飄，燒完的瞬間化成一圈藍色光環和一道往上竄的藍光，適合道士施法、貼符或解除封印。")
def talisman_burn(c, t, st, old):
    img = old(c, t, st)
    burning = smooth(0.22, 0.3, t) * (1 - smooth(0.8, 0.88, t))
    if burning > 0.01:
        img = aura(img, c, "#ff8a2a", sig=7, k=0.8, a=0.45 * burning)
    pts = []
    for i in range(12):
        q = (t * 2.2 + i / 12) % 1
        x = 0.25 * math.sin(i * 2.7) + 0.05 * math.sin(q * 7 + i)
        pts.append((x, -0.2 + q * 1.0, 0.006 * (1 - q) + 0.002))
    light_dots(img, c, pts, "#ffa040", "#fff0c0", a=0.85 * burning)
    q = (t - 0.8) / 0.2
    if 0 < q < 1:
        img = add(img, shock(c, 0, -0.05, 0.08 + 0.55 * ease_out(q, 2), 0.014, BLUE, sy=0.4, a=(1 - q) ** 1.1, sig=4), 1.0)
        img = add(img, comet(c, 0, -0.05 + 1.0 * ease_out(q, 1.6), 0, -0.1, 0.04, BLUE, sig=6, a=(1 - q) ** 0.8), 1.0)
        if q < 0.4:
            img = add(img, glint(c, 0, -0.05, 0.4, "#e8f6ff", a=1 - q / 0.4, rot=0.3), 1.0)
    return img


# ================================================================== round 32
HEAL = ("#ffffff", "#d8ffe0", "#4adf6a", "#0a5a2a")


@upgrade("heal_aura", glam=1.0,
         desc="腳下一圈綠色光環慢慢呼吸、往上透出柔和的光柱，十字光點和葉片一顆顆往上飄、外圈帶著淡綠光暈，可循環當回血、治療區或祝福狀態。")
def heal_aura(c, t, st, old):
    gy = -c.ar * 0.72
    br = 0.5 + 0.5 * math.sin(TAU * t * 2)
    img = c.blank()
    col = smooth(0.4, 0.05, np.abs(c.X)) * smooth(gy - 0.05, gy + 0.1, c.Y) * smooth(gy + 1.4, gy + 0.3, c.Y)
    img = add(img, layer(hexc("#6aff8a"), col * (0.14 + 0.08 * br)), 1.0)
    img = add(img, shock(c, 0, gy, 0.5 + 0.03 * br, 0.016, HEAL, sy=0.22, a=0.85, sig=5), 1.0)
    q = t * 2 % 1
    img = add(img, shock(c, 0, gy, 0.15 + 0.4 * q, 0.01, HEAL, sy=0.22, a=0.6 * (1 - q), sig=3), 1.0)
    img = over(img, aura(old(c, t, st), c, "#6aff8a", sig=5, k=0.9, a=0.6))
    pts = []
    for i in range(14):
        p = (t * (1 + i % 2) + i / 14) % 1
        pts.append((0.32 * math.sin(i * 2.3) + 0.04 * math.sin(p * TAU + i), gy + 0.05 + p * 1.3,
                    (0.006 + 0.004 * (i % 3)) * math.sin(math.pi * p)))
    light_dots(img, c, pts, "#8aff9a", "#ffffff", a=0.9)
    return img


@upgrade("sleep_zzz", glam=1.0,
         desc="頭頂冒出一個個發著淡紫光的 Z 字，從小變大一邊左右搖擺一邊往右上飄走，旁邊還有小泡泡和一彎淡淡的月牙，一直循環表示睡著了。")
def sleep_zzz(c, t, st, old):
    img = old(c, t, st)
    img = aura(img, c, "#a88aff", sig=5, k=1.0, a=0.6)
    tw = 0.6 + 0.4 * math.sin(TAU * t)
    D = np.hypot(c.X + 0.35, c.Y - c.ar * 0.55)
    D2 = np.hypot(c.X + 0.31, c.Y - c.ar * 0.58)
    moon = smooth(0.1, 0.085, D) * smooth(0.08, 0.095, D2)
    img = add(img, hot(c, moon, ("#ffffff", "#fff4d0", "#ffd870", "#5a4a1a"), sig=4, a=0.8 * tw), 1.0)
    return img


@upgrade("spore_cloud", glam=0.9,
         desc="一團黃綠色的孢子雲鼓起來，外圈透著一層發亮的毒綠光，雲裡一顆顆發光的孢子飄出來、慢慢往上散開閃爍，最後雲散掉，適合蘑菇怪、毒系或沉睡粉。")
def spore_cloud(c, t, st, old):
    img = old(c, t, st)
    fade = 1 - smooth(0.7, 1.0, t)
    img = aura(img, c, "#c8ff5a", sig=7, k=0.8, a=0.45 * fade)
    if "sp" not in st:
        r = np.random.default_rng(c.seed + 9)
        st["sp"] = [(r.uniform(-0.45, 0.45), r.uniform(-0.25, 0.2), r.uniform(0.15, 0.5), r.uniform(0, TAU), r.uniform(0.006, 0.012))
                    for _ in range(26)]
    pts = []
    for x0, y0, up, ph, s in st["sp"]:
        k = smooth(0.08, 0.35, t)
        tw = 0.6 + 0.4 * math.sin(t * 14 + ph)
        pts.append((x0 * (0.6 + 0.6 * k) + 0.05 * math.sin(t * 5 + ph), y0 + up * t, s * k * tw))
    light_dots(img, c, pts, "#d8ff7a", "#ffffe0", a=0.85 * fade)
    return img


# ================================================================== round 34: soft glow on small decorative loops
for _eid, _col, _k in (("love_hearts", "#ff7ac8", 0.75), ("music_notes", "#c8a8ff", 0.7), ("sparkle_twinkle", "#ffe08a", 0.8),
                       ("stone_pillar", "#ffc87a", 0.4)):
    def _mk(eid, col, k):
        @upgrade(eid)
        def _fn(c, t, st, old):
            return aura(old(c, t, st), c, col, sig=6, k=0.9, a=k)
        return _fn
    _mk(_eid, _col, _k)


@upgrade("dragon_spirit", glam=1.0,
         desc="一條金色的東方神龍從地上盤旋往上竄，龍身一節節帶著鱗光、外圈罩著一層金色光暈，地上先震出金色光環，龍頭在頂端張口時射出光芒，四周飄著光點，最後化成金光散去。")
def dragon_spirit(c, t, st, old):
    img = old(c, t, st)
    fade = 1 - smooth(0.8, 1.0, t)
    img = aura(img, c, "#ffc840", sig=9, k=1.0, a=0.7 * fade)
    gy = -c.ar * 0.8
    q = t / 0.4
    if 0 < q < 1:
        img = add(img, shock(c, 0, gy, 0.15 + 0.6 * ease_out(q, 2), 0.014, GOLD, sy=0.28, a=(1 - q), sig=4), 1.0)
    q = (t - 0.55) / 0.3
    if 0 < q < 1:
        img = add(img, rays(c, 0.1, c.ar * 0.45, 12, 0.05, 0.6, 12, c.seed, q, "#fff0c0", a=0.6 * math.sin(math.pi * q), hdr=1.1), 1.0)
    pts = []
    for i in range(16):
        u = (t * 1.5 + i / 16) % 1
        pts.append((0.5 * math.sin(i * 2.4 + u * 3), gy + 0.1 + u * (c.ar * 1.6), 0.007 * math.sin(math.pi * u) + 0.002))
    light_dots(img, c, pts, "#ffd870", "#ffffff", a=0.8 * fade)
    return img


# ================================================================== round 35: tidal wave rewrite
WAVE = ("#ffffff", "#d8f6ff", "#4fb8f0", "#0d3a6e")


@upgrade("tidal_wave", glam=1.0,
         desc="一道高高捲起的大浪從左邊往右推過去，浪身是深藍到淺藍的漸層、帶著一條條水紋，浪頭捲出發亮的白色浪花和泡沫，水花一路往上噴，衝到右邊時碎成一大片水霧和水珠，適合水系直線衝撞或範圍推擊。")
def tidal_wave(c, t, st, old):
    img = c.blank()
    gy = -c.ar * 0.72
    push = ease_out(np.clip(t / 0.7, 0, 1), 1.4)
    front = -0.95 + 1.85 * push
    crash = smooth(0.62, 0.92, t)
    Hmax = 0.62 * (1 - 0.6 * crash)
    behind = front - c.X
    # wave height profile: rises steeply to the crest just behind the front, then tapers back
    n = c.noise(6, -t * 3, 0, 41, X=c.X * 3 - t * 4, Y=c.Y * 2)
    bh = behind + 0.05 * (c.noise(9, 0, -t * 6, 43) - 0.5)
    prof = np.where(bh >= -0.03, np.exp(-np.maximum(bh - 0.16, 0) / 0.55) * smooth(-0.03, 0.26, bh) ** 1.1 + 0.12 * smooth(1.6, 0.2, bh), 0)
    top = gy + Hmax * prof * (0.9 + 0.2 * n)
    body = smooth(0.0, 0.015, top - c.Y) * (c.Y > gy - 0.02) * smooth(0.005, 0.03, top - gy)
    depth = np.clip((top - c.Y) / np.maximum(top - gy, 0.02), 0, 1)
    col = (hexc("#1f7fd0")[None, None, :] * (1 - depth[..., None]) + hexc("#0d3a6e")[None, None, :] * depth[..., None])
    stripes = 0.5 + 0.5 * np.sin((c.Y - gy) * 40 + c.X * 6 - t * 30)
    col = col + (hexc("#58c4f5") - col) * (stripes[..., None] * 0.25 * (1 - depth[..., None]))
    a = body * (1 - smooth(0.75, 1.0, t))
    img[..., :3] = col * a[..., None]
    img[..., 3] = a
    foam = smooth(0.035, 0.0, np.abs(c.Y - top)) * (prof > 0.05) * (c.Y > gy)
    # white water churning down the front face
    face = smooth(0.12, 0.0, bh) * smooth(-0.04, 0.02, bh) * body * smooth(0.35, 0.7, n + 0.3 * depth)
    foam = np.maximum(foam, face * 0.8)
    img = add(img, hot(c, foam * (1 - smooth(0.8, 1.0, t)), WAVE, sig=4, a=0.9), 1.0)
    pts = []
    rng = np.random.default_rng(c.seed)
    for i in range(30):
        ph = rng.random()
        u = (t * 2.5 + ph) % 1
        x = front - 0.05 - rng.uniform(0, 0.3) + 0.25 * u
        y = gy + Hmax * 0.9 + 0.35 * u - 0.5 * u * u
        pts.append((x, y, (0.012 * (1 - u) + 0.003) * (1 - crash * 0.5)))
    light_dots(img, c, pts, "#bfeaff", "#ffffff", a=0.85 * (1 - smooth(0.85, 1.0, t)))
    if crash > 0:
        mist = smooth(0.6, 0.0, np.hypot((c.X - 0.75) / 1.2, (c.Y - gy - 0.25) / 0.7)) * math.sin(math.pi * crash)
        img = add(img, layer(hexc("#c9f3ff"), mist * 0.45), 1.0)
    return img * smooth(-1.0, -0.88, c.X)[..., None]


@upgrade("magma_eruption", glam=1.0,
         desc="地面先裂開冒出紅光，接著一道粗粗的岩漿柱往上噴發、外圈燒著橘紅光暈，噴出的瞬間地上震出一圈火環，岩漿塊和火星拋出去落下，最後留下一灘慢慢冷卻變暗的岩漿。")
def magma_eruption(c, t, st, old):
    gy = -c.ar * 0.76
    img = old(c, t, st)
    act = smooth(0.15, 0.3, t) * (1 - smooth(0.6, 0.85, t))
    img = aura(img, c, "#ff6a1a", sig=9, k=1.0, a=0.35 + 0.45 * act)
    col = smooth(0.2, 0.0, np.abs(c.X)) * smooth(gy - 0.02, gy + 0.1, c.Y) * smooth(gy + 1.3, gy + 0.4, c.Y)
    img = add(img, hot(c, col * act, FIRE, sig=8, a=0.45), 1.0)
    q = (t - 0.2) / 0.45
    if 0 < q < 1:
        img = add(img, shock(c, 0, gy, 0.1 + 0.65 * ease_out(q, 2), 0.016, FIRE, sy=0.28, a=(1 - q) ** 1.2, sig=5), 1.0)
    pts = []
    for i in range(18):
        u = (t * 2 + i / 18) % 1
        x = 0.35 * math.sin(i * 2.1) * u
        pts.append((x, gy + 0.2 + u * 1.1 - 0.6 * u * u, 0.008 * (1 - u) + 0.002))
    light_dots(img, c, pts, "#ffa040", "#fff0c0", a=0.85 * act)
    return img
_mk("freeze_encase", "#6ad0ff", 0.85)


# ================================================================== round 36: warmer halos on small effects that read flat
def _halo(eid, col, k, sig=6, flick=0.0):
    @upgrade(eid)
    def _fn(c, t, st, old):
        f = 1.0 + flick * (0.5 * math.sin(t * TAU * 3) + 0.3 * math.sin(t * TAU * 7 + 1.3))
        img = aura(old(c, t, st), c, col, sig=sig * 2.2, k=0.6, a=k * 0.55 * f)
        return aura(img, c, col, sig=sig, k=0.9, a=k * f)
    return _fn


for _eid, _col, _k, _s, _f in (("wall_torch", "#ff9a30", 0.8, 7, 0.18), ("slime_splat", "#7aff6a", 0.6, 5, 0.0),
                               ("seal_stamp", "#ff4a3a", 0.6, 6, 0.0), ("thunder_orb", "#7ac8ff", 0.6, 6, 0.12),
                               ("buff_arrows", "#ffd060", 0.5, 5, 0.0), ("debuff_arrows", "#9a7aff", 0.5, 5, 0.0)):
    _halo(_eid, _col, _k, _s, _f)


# ================================================================== round 37: more halos
for _eid, _col, _k, _s, _f in (("ice_spikes", "#8ae0ff", 0.7, 5, 0.0), ("mana_restore", "#5a9aff", 0.55, 6, 0.0),
                               ("frost_arrow", "#7ad0ff", 0.45, 5, 0.0), ("charm_hearts", "#ff5aa8", 0.5, 5, 0.0),
                               ("hit_slash_x", "#ff7aa8", 0.7, 5, 0.0), ("ice_shatter", "#8ae0ff", 0.6, 5, 0.0),
                               ("enrage_aura", "#ff3a20", 0.45, 7, 0.15)):
    _halo(_eid, _col, _k, _s, _f)


# ================================================================== round 38: palm_wave rewrite (glowing palm imprint)
GOLDP = ("#ffffff", "#fff0b0", "#ffb52a", "#8a4a08")


def _seg(c, x0, y0, x1, y1):
    dx, dy = x1 - x0, y1 - y0
    L2 = dx * dx + dy * dy
    h = np.clip(((c.X - x0) * dx + (c.Y - y0) * dy) / L2, 0, 1)
    return np.hypot(c.X - x0 - h * dx, c.Y - y0 - h * dy)


def _palm_mask(c, px, py, s):
    e = 0.012
    d = np.hypot((c.X - px) / (0.36 * s), (c.Y - py + 0.12 * s) / (0.4 * s)) - 1
    ee = e / (0.38 * s)
    m = smooth(ee, -ee, d)
    for fx_, top in ((-0.26, 0.72), (-0.09, 0.86), (0.09, 0.83), (0.26, 0.66)):
        r = 0.085 * s
        m = np.maximum(m, smooth(r + e, r - e, _seg(c, px + fx_ * s, py + 0.1 * s, px + fx_ * s * 1.08, py + top * s)))
    r = 0.095 * s
    m = np.maximum(m, smooth(r + e, r - e, _seg(c, px - 0.28 * s, py - 0.2 * s, px - 0.6 * s, py + 0.18 * s)))
    return m


@upgrade("palm_wave", glam=0.7,
         desc="一個發光的金色大手掌印往前推出，後面拖著兩道金色殘影和一條氣流，前方一圈圈氣浪往外推，打到底時炸開金光和放射光芒，火星四散。")
def palm_wave(c, t, st, old):
    img = c.blank()
    q = ease_out(np.clip(t / 0.4, 0, 1), 2.2)
    px = -0.62 + 1.0 * q
    burst = np.clip((t - 0.38) / 0.4, 0, 1)
    fade = 1 - smooth(0.65, 1.0, t)
    s = 0.42 * (0.55 + 0.45 * q) * (1 + 0.25 * burst)
    # qi trail
    if q > 0.05:
        img = add(img, comet(c, px - 0.05, 0.0, px - 0.85 * q - 0.1, 0.02 * math.sin(t * 9), 0.11 * (0.5 + 0.5 * q),
                             GOLDP, sig=6, a=0.55 * fade * (1 - burst * 0.5)), 1.0)
    # afterimages
    for k, (dx, a) in enumerate(((0.26, 0.22), (0.14, 0.38))):
        if q < 0.98:
            m = _palm_mask(c, px - dx * q, 0.0, s * (0.9 + 0.05 * k))
            img = add(img, layer(hexc("#ffb52a"), m * a * 0.6 * fade * (1 - q * 0.6)), 1.0)
    # pressure rings ahead of the palm
    for i in range(4):
        rq = np.clip((t - 0.05 - i * 0.08) / 0.45, 0, 1)
        if 0 < rq < 1:
            img = add(img, shock(c, px + 0.08 + 0.35 * rq, 0.0, 0.1 + 0.22 * rq, 0.012, GOLDP, sy=1.7,
                                 a=(1 - rq) ** 1.3 * 0.75 * fade, sig=4), 1.0)
    # the palm itself: translucent gold fill, bright rim
    m = _palm_mask(c, px, 0.0, s)
    inner = smooth(0.8, 0.98, blur(m, 3.0))
    pa = fade * (1 - burst * 0.75)
    img = over(img, layer(hexc("#ffc03a"), m * 0.55 * pa))
    img = add(img, layer(hexc("#fff0b0"), inner * smooth(0.35 * s, 0.0, np.hypot(c.X - px, c.Y + 0.1 * s)) * 0.6 * pa), 1.0)
    img = add(img, hot(c, m * (1 - inner), GOLDP, sig=6, a=pa, hdr=1.15), 1.0)
    if burst > 0:
        img = add(img, rays(c, px + 0.05, 0.0, 9, 0.05, 0.7 * ease_out(burst, 2), 6, 1402, burst * 0.6,
                            "#ffd25a", a=(1 - burst) * 0.85), 1.0)
        img = add(img, shock(c, px + 0.05, 0.0, 0.08 + 0.55 * ease_out(burst, 2), 0.02, GOLDP, a=(1 - burst) ** 1.2, sig=5), 1.0)
        img = add(img, hot(c, smooth(0.22 * (1 - burst) + 0.02, 0.0, np.hypot(c.X - px - 0.05, c.Y)), GOLDP, sig=8,
                           a=(1 - burst) ** 0.8), 1.0)
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 34, origin=(0.42, 0), speed=(0.8, 1.9),
                                angle=(-1.4, 1.4), size=(0.008, 0.018), life=(0.3, 0.55), delay=(0.38, 0.45), drag=2.0)
        draw_sparks(img, c, st["p"], t, "#ffd25a", core="#ffffff", tail=0.05)
    return img


# ================================================================== round 39: power_up without the muddy fill, hotter flames
@upgrade("power_up", glam=0.8,
         desc="腳下冒出紅橘色的氣焰往上竄，外圈罩著一層熱光，金色箭頭一層層往上推，火星往上飄，可循環掛在角色身上表示攻擊力提升。")
def power_up(c, t, st, old):
    from core import toon, TAU
    from sprites import Canvas
    X, Y = c.X, c.Y
    gy = -c.ar * 0.75
    img = c.blank()
    hgt = 1.45
    u = (Y - gy) / hgt
    n = c.noise(3.2, 0, -t * 2.0, 7, X=X * 1.0, Y=Y)
    n2 = c.noise(5.5, 0.5 * math.sin(TAU * t), -t * 3.0, 8)
    width = 0.4 * (1 - np.clip(u, 0, 1) ** 3) + 0.06
    r = np.hypot(X / width, np.clip(u - 0.75, 0, None) * 2.2)
    body = 1 - np.abs(r - 0.92) / 0.3
    v = body + (n - 0.5) * 1.2 + (n2 - 0.5) * 0.5
    v = v * smooth(-0.05, 0.05, u) - (u > 1.0) * 2 - smooth(0.7, 1.0, u) * 1.2
    v = np.where(u < -0.05, -3, v)
    # soft warm glow inside instead of a flat fill
    inner = smooth(1.0, 0.2, r) * smooth(-0.05, 0.15, u) * (1 - smooth(0.4, 0.9, u))
    img = add(img, layer(hexc("#ffb050"), inner * 0.12), 1.0)
    fl = toon(v, [(0.0, "#d42a2a"), (0.25, "#ff6a26"), (0.55, "#ffc04a"), (0.85, "#fff4d0")])
    img = over(img, aura(fl, c, "#ff5a20", sig=7, k=0.9, a=0.8))
    img = add(img, hot(c, smooth(0.55, 0.95, v), FIRE, sig=5, a=0.55), 1.0)
    gx = np.hypot(X, (Y - gy) * 3.2)
    for ph in (0.0, 0.5):
        k = (t + ph) % 1
        img = add(img, shock(c, 0, gy, 0.2 + 0.4 * k, 0.014, FIRE, sy=1 / 3.2, a=(1 - k) * 0.9, sig=4), 1.0)
    cv = Canvas(c)
    for i, (x, ph) in enumerate([(-0.32, 0.0), (0.0, 0.33), (0.32, 0.66), (-0.16, 0.5), (0.18, 0.15)]):
        k = (t + ph) % 1
        a = smooth(0.0, 0.15, k) * (1 - smooth(0.7, 1.0, k))
        y = gy + 0.25 + k * 1.2
        sz = 0.15 if i < 3 else 0.11
        cv.sprite("chevron", x, y, sz, sy=0.7, fill="#fff4d0", line="#c42a1f", hi="#ffd166", alpha=a)
    ch = cv.layer()
    img = add(img, aura(ch, c, "#ffb040", sig=4, k=1.2, a=0.9), 1.0)
    pts = []
    for i in range(16):
        k = (t * (1 + (i % 3) * 0.5) + i / 16) % 1
        pts.append((0.38 * math.sin(i * 2.3), gy + 0.05 + k * 1.3, 0.008 * (1 - k) + 0.003))
    light_dots(img, c, pts, "#ff8a30", "#fff0c0", a=0.85)
    return img


# ================================================================== round 40: halos
for _eid, _col, _k, _s, _f in (("lightning_strike", "#8aa8ff", 0.7, 6, 0.2), ("water_geyser", "#4ac0ff", 0.6, 6, 0.0),
                               ("fire_tornado", "#ff6a1a", 0.55, 7, 0.1)):
    _halo(_eid, _col, _k, _s, _f)


# ================================================================== round 41: phoenix_rise rebuilt from feather plumes
@upgrade("phoenix_rise", glam=0.85,
         desc="地上燒起一圈火環，一隻由火焰組成的鳳凰從火中往上衝，頭頂有火焰冠羽，兩邊翅膀由一根根火羽排成、用力拍一下，三條長尾羽在下面擺動，四周火星往上飄，最後炸開成金色火羽四散飄落。")
def phoenix_rise(c, t, st, old):
    from shine import taper_mask
    from sprites import Canvas
    from core import TAU
    img = c.blank()
    gy = -c.ar * 0.7
    # ground ring of fire
    ringf = smooth(0.0, 0.15, t) * (1 - smooth(0.6, 0.85, t))
    if ringf > 0.01:
        img = add(img, shock(c, 0, gy, 0.5, 0.03, FIRE, sy=0.22, a=ringf * 0.9, sig=6), 1.0)
        Rr = np.hypot(c.X, (c.Y - gy) / 0.22)
        n0 = c.noise(7, 0, -t * 6, 31)
        tongue = smooth(0.12, 0.0, np.abs(Rr - 0.5)) * smooth(gy - 0.02, gy + 0.02, c.Y + 0.0) * 0 + \
            smooth(0.09, 0.0, np.abs(np.hypot(c.X, (c.Y - gy - 0.06) / 0.3) - 0.5)) * smooth(0.45, 0.8, n0)
        img = add(img, hot(c, tongue * ringf, FIRE, sig=5, a=0.8), 1.0)
    rise = ease_out(smooth(0.08, 0.42, t), 2)
    by = gy + 0.12 + 0.72 * rise
    spread = ease_out(smooth(0.25, 0.5, t), 3)
    flap = math.sin(smooth(0.5, 0.78, t) * math.pi)
    vis = smooth(0.06, 0.14, t) * (1 - smooth(0.76, 0.9, t))
    if vis > 0.01:
        m = np.zeros_like(c.X)
        sc = 0.55 + 0.45 * rise
        # body and head
        m = np.maximum(m, taper_mask(c, 0, by + 0.1 * sc, 0, by - 0.28 * sc, 0.075 * sc))
        hy = by + 0.2 * sc
        m = np.maximum(m, smooth(0.05 * sc, 0.035 * sc, np.hypot(c.X, c.Y - hy)))
        m = np.maximum(m, taper_mask(c, 0.04 * sc, hy - 0.005, 0.11 * sc, hy - 0.02, 0.018 * sc))  # beak
        for k, (dx, dy) in enumerate(((-0.05, 0.16), (-0.1, 0.13), (-0.14, 0.08))):
            sw = 0.015 * math.sin(t * 30 + k)
            m = np.maximum(m, taper_mask(c, -0.01 * sc, hy + 0.02 * sc, (dx + sw) * sc, hy + dy * sc, 0.02 * sc))
        # wings: an arm with a row of feather plumes hanging off it
        span = (0.18 + 0.52 * spread) * sc
        aw = math.radians(40 - 55 * flap)
        for s in (-1, 1):
            sx, sy_ = s * 0.05 * sc, by + 0.06 * sc
            wx, wy = sx + s * span * math.cos(aw), sy_ + span * math.sin(aw)
            m = np.maximum(m, taper_mask(c, sx, sy_, wx, wy, 0.06 * sc, power=1.2))
            ax, ay = (wx - sx) / span, (wy - sy_) / span
            for k in range(9):
                f = k / 8
                bx, by2 = sx + (wx - sx) * (0.15 + 0.85 * f), sy_ + (wy - sy_) * (0.15 + 0.85 * f)
                rot = math.radians(-(70 - 40 * f) - 10 * flap)
                dxx = ax * math.cos(rot * s) - ay * math.sin(rot * s)
                dyy = ax * math.sin(rot * s) + ay * math.cos(rot * s)
                L = (0.1 + 0.26 * f) * sc * (0.4 + 0.6 * spread) * (1 + 0.08 * math.sin(t * 40 + k * 1.7))
                m = np.maximum(m, taper_mask(c, bx, by2, bx + dxx * L, by2 + dyy * L, 0.032 * sc, power=0.9))
        # fan tail: overlapping flame plumes spreading downwards
        top = by - 0.16 * sc
        for k, (deg, ln) in enumerate(((0, 0.62), (-16, 0.55), (16, 0.55), (-32, 0.42), (32, 0.42))):
            ang = math.radians(-90 + deg * (0.6 + 0.4 * spread) + 6 * math.sin(t * 9 + k * 1.3))
            L = ln * (0.45 + 0.55 * spread) * sc
            m = np.maximum(m, taper_mask(c, 0, top, L * math.cos(ang), top + L * math.sin(ang), 0.075 * sc, power=1.1))
        n = c.noise(8, 0, -t * 5, 77)
        m = m * (0.75 + 0.5 * n)
        img = add(img, layer(hexc("#ff5a10"), np.clip(blur(m, 18) * 1.4, 0, 1) * 0.45 * vis), 1.0)
        far = smooth(0.12 * sc, 0.6 * sc, np.hypot(c.X, (c.Y - by) * 1.3))
        PHX = ("#fff6d8", "#ffb43a", "#ff4a12", "#7a1608")
        img = add(img, hot(c, m * vis * (1 - 0.45 * far), PHX, sig=7, a=1.0, hdr=1.05,
                           core_m=smooth(0.22 * sc, 0.0, np.hypot(c.X, c.Y - by - 0.05 * sc))), 1.0)
        img = add(img, layer(hexc("#ff3a10"), m * far * 0.55 * vis), 1.0)
    pts = []
    for i in range(22):
        k = (t * 1.4 + i / 22) % 1
        pts.append((0.7 * math.sin(i * 2.7) * (0.5 + 0.5 * k), gy + k * 1.2, 0.009 * (1 - k) + 0.003))
    light_dots(img, c, pts, "#ff8a30", "#fff0c0", a=0.8 * smooth(0.05, 0.2, t) * (1 - smooth(0.85, 1.0, t)))
    if t > 0.74:
        q = (t - 0.74) / 0.26
        img = add(img, shock(c, 0, by, 0.1 + 0.6 * ease_out(q, 2), 0.02, FIRE, a=(1 - q) ** 1.3, sig=6), 1.0)
        rng = np.random.default_rng(c.seed)
        cv = Canvas(c)
        for i in range(22):
            a = rng.uniform(0, TAU)
            d = 0.15 + 0.6 * ease_out(q, 2) * rng.uniform(0.5, 1.0)
            cv.sprite("leaf", d * math.cos(a), by + d * math.sin(a) - q * 0.35, 0.05, a + q * 4, fill="#ffd25a",
                      line="#d0601a", lw=0.12, alpha=1 - smooth(0.6, 1.0, q))
        img = add(img, aura(cv.layer(), c, "#ffb040", sig=4, k=1.0, a=0.8), 1.0)
    return img


# ================================================================== round 43: blizzard_storm with a soft oval footprint
@upgrade("blizzard_storm")
def blizzard_storm(c, t, st, old):
    img = old(c, t, st)
    cy = -c.ar * 0.2
    R = np.hypot(c.X / 1.02, (c.Y - cy) / (c.ar * 1.05))
    fade = smooth(1.0, 0.62, R)
    img = img * fade[..., None]
    return aura(img, c, "#6ac8ff", sig=7, k=0.7, a=0.35)


# ================================================================== round 44: breaths that ran into the frame edge now thin out
def _soft_edges(eid, right=None, bottom=None, top=None, left=None):
    @upgrade(eid)
    def _fn(c, t, st, old):
        img = old(c, t, st)
        f = np.ones_like(c.X)
        if right is not None:
            f = f * smooth(1.0, right, c.X)
        if left is not None:
            f = f * smooth(-1.0, -left, c.X)
        if bottom is not None:
            f = f * smooth(-c.ar, -c.ar * bottom, c.Y)
        if top is not None:
            f = f * smooth(c.ar, c.ar * top, c.Y)
        return img * f[..., None]
    return _fn


_soft_edges("frost_breath", right=0.7, top=0.55, bottom=0.55)
_soft_edges("dragon_breath", right=0.7, top=0.55, bottom=0.55)


# ================================================================== round 45: lava_pool with big drifting crust plates and glowing seams
@upgrade("lava_pool", glam=0.6,
         desc="一攤發光的岩漿池，表面浮著一大片一片的黑色硬殼慢慢漂動，硬殼之間的裂縫透出橘紅亮光，泡泡冒起來啵一聲破掉，上方飄著熱氣和火星，可循環當陷阱或地形。")
def lava_pool(c, t, st, old):
    from core import toon, TAU
    from sprites import Canvas
    X, Y = c.X, c.Y
    img = c.blank()
    ox, oy = 0.25 * math.cos(TAU * t), 0.25 * math.sin(TAU * t)
    n = c.warp_noise(4.2, ox, oy, 0.5, 11)
    n2 = c.noise(11.0, ox * 2, oy * 2, 13)
    edge_n = c.noise(4.0, 0.1 * math.cos(TAU * t), 0.1 * math.sin(TAU * t), 12)
    R = np.hypot(X / 0.86, (Y + 0.05) / 0.4)
    d = 1 - R + (edge_n - 0.5) * 0.16
    inside = smooth(-0.01, 0.01, d)
    # scorched rim
    img = over(img, layer(hexc("#2a1a18"), smooth(-0.1, -0.06, d) * 0.95))
    img = over(img, layer(hexc("#4a2c24"), smooth(-0.08, -0.05, d) * (1 - smooth(0.0, 0.03, d))))
    # molten body, hotter towards the middle
    heat = 0.5 + 0.45 * smooth(0.0, 0.6, d) + (n2 - 0.5) * 0.15
    img = over(img, toon(heat * inside, [(0.05, "#a01c14"), (0.4, "#e8461a"), (0.8, "#ff9a24"), (1.08, "#ffe07a")]))
    # crust plates: high noise, shrinking away from the hot middle
    k = n + (n2 - 0.5) * 0.05 - 0.06 * smooth(0.0, 0.5, d)
    plate = smooth(0.43, 0.46, k) * inside
    seam = smooth(0.4, 0.43, k) * (1 - smooth(0.43, 0.46, k)) * inside
    img = over(img, layer(hexc("#231214"), plate * 0.95))
    img = over(img, layer(hexc("#43221e"), smooth(0.52, 0.56, k) * plate * 0.9))
    img = add(img, hot(c, seam, FIRE, sig=3, a=0.9), 1.0)
    # heat glow over the pool
    img = add(img, layer(hexc("#ff6a1a"), smooth(0.4, 0.0, np.hypot(X / 1.0, (Y - 0.05) / 0.55)) * 0.18), 1.0)
    if "b" not in st:
        r = np.random.default_rng(c.seed)
        st["b"] = [(r.uniform(-0.55, 0.55), r.uniform(-0.25, 0.12), r.uniform(0, 1), r.uniform(0.04, 0.07)) for _ in range(7)]
    cv = Canvas(c)
    for bx, by, ph, sz in st["b"]:
        if (bx / 0.86) ** 2 + ((by + 0.05) / 0.4) ** 2 > 0.6:
            continue
        kk = (t * 2 + ph) % 1
        if kk < 0.7:
            s = sz * ease_out(kk / 0.7, 2)
            cv.ellipse(bx, by + s * 0.4, s, fill="#ffb347", line="#8a1418", width=0.012, alpha=1.0)
            cv.ellipse(bx - s * 0.3, by + s * 0.65, s * 0.3, fill="#fff1c4", alpha=0.9)
        elif kk < 0.85:
            q = (kk - 0.7) / 0.15
            for j in range(5):
                a = math.pi * (0.15 + 0.7 * j / 4)
                cv.ellipse(bx + math.cos(a) * (sz + 0.08 * q), by + 0.02 + math.sin(a) * (sz * 0.8 + 0.14 * q),
                           0.012 * (1 - q) + 0.004, fill="#ffd65a", line="#8a1418", width=0.004, alpha=1 - q)
    img = over(img, cv.layer())
    pts = []
    for i in range(14):
        kk = (t + i / 14) % 1
        pts.append((0.7 * math.sin(i * 2.9), -0.05 + kk * 0.5, 0.008 * (1 - kk) + 0.002))
    light_dots(img, c, pts, "#ff7a2a", "#fff0c0", a=0.8)
    return img
_soft_edges("laser_grid", right=0.72, left=0.72)
for _eid, _col, _k, _s, _f in (("dark_shield", "#a060ff", 0.6, 6, 0.1), ("boss_portal", "#ff3048", 0.6, 7, 0.12),
                               ("portal_loop", "#b080ff", 0.55, 6, 0.0)):
    _halo(_eid, _col, _k, _s, _f)


# ================================================================== round 47: halos
for _eid, _col, _k, _s, _f in (("sakura_storm", "#ff8ac8", 0.6, 5, 0.0), ("holy_pillar", "#ffd04a", 0.55, 7, 0.1),
                               ("frost_nova", "#7ad8ff", 0.55, 6, 0.0), ("ice_wall", "#7ad8ff", 0.5, 6, 0.0),
                               ("wind_slash", "#5affd0", 0.55, 5, 0.0)):
    _halo(_eid, _col, _k, _s, _f)


# ================================================================== round 50: stone pillar bursts out through a dust ring
@upgrade("stone_pillar")
def stone_pillar(c, t, st, old):
    from fxkit import dust_ring_puffs
    img = c.blank()
    gy = -c.ar * 0.62
    q = (t - 0.12) / 0.6
    if 0 < q < 1:
        img = dust_ring_puffs(c, img, q, gy - 0.02, c.seed + 9, sc=1.05, n=9)
    img = over(img, old(c, t, st))
    if 0 < q < 1:
        front = dust_ring_puffs(c, c.blank(), q, gy - 0.1, c.seed + 19, sc=0.85, n=5, alpha=0.8)
        img = over(img, front)
    return img


_halo("water_ripple", "#4ab8ff", 0.6, 6, 0.0)
_halo("fire_loop", "#ff6a1a", 0.6, 7, 0.15)


# ================================================================== round 52: one-shots that ended with a pop now fade out
def _end_fade(eid, start):
    @upgrade(eid)
    def _fn(c, t, st, old):
        return old(c, t, st) * (1 - smooth(start, 1.0, t))
    return _fn


for _eid, _s in (("bat_swarm", 0.8), ("magma_eruption", 0.78), ("ink_slash", 0.75), ("paw_prints", 0.8)):
    _end_fade(_eid, _s)
for _eid, _col, _k, _s, _f in (("holo_scan", "#3affc0", 0.5, 5, 0.0), ("flying_swords", "#8ad0ff", 0.6, 5, 0.0),
                               ("bubble_pop", "#7ad8ff", 0.5, 4, 0.0)):
    _halo(_eid, _col, _k, _s, _f)
_soft_edges("haste_wind", right=0.7, left=0.7)
_soft_edges("thunder_god", right=0.8, left=0.8)
_halo("coin_rain", "#ffc83a", 0.6, 4, 0.0)
_halo("xp_orbs", "#5aff8a", 0.5, 4, 0.0)
_halo("wind_barrier", "#5affd0", 0.55, 5, 0.0)
_soft_edges("enrage_aura", top=0.55)
_soft_edges("vine_whip", top=0.7)
