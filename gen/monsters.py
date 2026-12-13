"""Non-character entities (怪物、首領、寵物召喚獸、機關陷阱、道具寶物、場景環境).

Each entity is a small bone rig in the same "vfx-rig/1" format as the classes,
drawn facing right with its feet (or base) on y = 0. Bones and parts are
authored here in world pixels at the rest pose and converted to parent / bone
space, so the numbers below read like a drawing on graph paper.

Conventions the player relies on:
  * bone "pelvis" is the body; its x is where "self" points sit
  * bone "sword" is the business end (mouth, fist, barrel, wand, inside of a
    chest); "tip" = that bone + the entity's tip offset
  * rig field "center" = height of the body centre above the feet ("self")
"""
import math

from rig import Rig, rel_pose

OUT = "#1b1730"
SKIN = "#ffd9b8"
WHITE = "#ffffff"

GROUPS = [
    {"id": "class", "name": "職業"},
    {"id": "monster", "name": "怪物"},
    {"id": "boss", "name": "首領"},
    {"id": "pet", "name": "寵物召喚獸"},
    {"id": "trap", "name": "機關陷阱"},
    {"id": "item", "name": "道具寶物"},
    {"id": "scene", "name": "場景環境"},
]


class Ent:
    def __init__(self, eid, name, short, group, desc, center, tip, bones, palette, k=1.0):
        """k scales the drawing (bones, parts, tip, centre); poses and root moves stay as written."""
        self.id, self.name, self.short, self.group = eid, name, short, group
        self.k = k
        self.desc, self.center, self.tip = desc, round(center * k, 1), [round(tip[0] * k, 2), round(tip[1] * k, 2)]
        self.rest, self.pos, self.BN = {}, {}, []
        for n, p, x, y, a, L in bones:
            x, y, L = x * k, y * k, round(L * k, 2)
            self.rest[n], self.pos[n] = a, (x, y)
            if p is None:
                self.BN.append(dict(name=n, parent=None, x=x, y=y, angle=a, length=L))
                continue
            px, py = self.pos[p]
            r = math.radians(self.rest[p])
            dx, dy = x - px, y - py
            self.BN.append(dict(name=n, parent=p, x=round(dx * math.cos(r) + dy * math.sin(r), 2),
                                y=round(-dx * math.sin(r) + dy * math.cos(r), 2), angle=round(a - self.rest[p], 2),
                                length=L))
        self.pal = palette  # key -> (label, hex)
        self.parts, self.anims = [], {}

    def c(self, k):
        return self.pal[k][1]

    def loc(self, bone, pt):
        bx, by = self.pos[bone]
        r = math.radians(self.rest[bone])
        dx, dy = pt[0] * self.k - bx, pt[1] * self.k - by
        return [round(dx * math.cos(r) + dy * math.sin(r), 2), round(-dx * math.sin(r) + dy * math.cos(r), 2)]

    def part(self, bone, shape, fill, z, **kw):
        fill = self.pal[fill][1] if fill in self.pal else fill
        d = dict(bone=bone, shape=shape, fill=fill, z=z)
        for k in ("a", "b", "at"):
            if k in kw:
                d[k] = self.loc(bone, kw.pop(k))
        if "pts" in kw:
            d["pts"] = [self.loc(bone, p) for p in kw.pop("pts")]
        for k in ("r", "rx", "ry"):
            if k in kw:
                kw[k] = round(kw[k] * self.k, 2)
        d.update(kw)
        self.parts.append(d)

    def key(self, t, root=(0, 0), e="inout", **world):
        full = dict(self.rest)
        full.update(world)
        return {"t": t, "pose": rel_pose(self.BN, full), "root": list(root), "ease": e}

    def anim(self, name, label, frames, fps, keys, loop=False):
        self.anims[name] = {"name": label, "frames": frames, "fps": fps, "loop": loop, "keys": keys}

    def doc(self):
        return {
            "format": "vfx-rig/1", "id": self.id, "name": self.name, "description": self.desc,
            "group": self.group, "center": self.center,
            "units": "px, y down, degrees clockwise",
            "frame": {"width": 320, "height": 256, "anchor": [0.4, 0.92]},
            "outline": 2.5, "outlineColor": OUT,
            "palette": {k: {"label": v[0], "color": v[1]} for k, v in self.pal.items()},
            "bones": self.BN, "parts": sorted(self.parts, key=lambda p: p["z"]), "anims": self.anims,
        }


def star(cx, cy, r, n=5, inner=0.45, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n)
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def fx(eid, frame, at="target", dx=0, dy=0, scale=0.8, **kw):
    d = {"fx": eid, "frame": frame, "at": at, "dx": dx, "dy": dy, "scale": scale}
    d.update(kw)
    return d


ENTS = []
SKILLS = {}


# ================================================================== slime
def slime():
    e = Ent("slime", "史萊姆", "史萊姆", "monster", "軟綿綿的綠色史萊姆，會彈跳、咬人和噴酸液。", 22, [10, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -4, -90, 40),
        ("head", "pelvis", 0, -30, -90, 10),
        ("sword", "pelvis", 18, -16, 0, 8),
    ], {"main": ("身體", "#5fd07a"), "dark": ("暗面", "#3fa85c"), "light": ("亮面", "#c4f7cf"),
        "mouth": ("嘴巴", "#7a2a3a")}, k=1.35)
    e.part("pelvis", "poly", "main", 1, pts=[(-30, 0), (-32, -10), (-28, -26), (-18, -40), (-4, -47), (8, -46),
                                             (20, -38), (29, -24), (32, -10), (30, 0)])
    e.part("pelvis", "poly", "dark", 2, outline=0,
           pts=[(-29, -1), (-31, -8), (-12, -5), (12, -5), (31, -8), (29, -1)])
    e.part("head", "ellipse", "light", 3, outline=0, at=(-15, -32), rx=4.5, ry=7)
    e.part("head", "circle", "light", 3, outline=0, at=(-10, -42), r=2.2)
    e.part("head", "ellipse", OUT, 4, outline=0, at=(7, -27), rx=3.4, ry=5.6)
    e.part("head", "ellipse", OUT, 4, outline=0, at=(19, -26), rx=3, ry=5.2)
    e.part("head", "circle", WHITE, 5, outline=0, at=(8, -29.5), r=1.4)
    e.part("head", "circle", WHITE, 5, outline=0, at=(20, -28.5), r=1.2)
    e.part("head", "ellipse", "#ff9aa8", 5, outline=0, at=(26, -19), rx=3.4, ry=1.9)
    e.part("sword", "ellipse", "mouth", 6, at=(14, -16), rx=3, ry=2.4)
    R = dict(pelvis=-90, head=-90, sword=0)
    e.anim("idle", "待機", 30, 24, [e.key(0), e.key(0.5, (0, -2), pelvis=-86, head=-87), e.key(1)], loop=True)
    e.anim("bite", "撲咬", 24, 30, [e.key(0), e.key(0.3, (-4, 0), pelvis=-104, head=-102),
                                  e.key(0.5, (40, -6), "out", pelvis=-68, head=-72),
                                  e.key(0.75, (40, 0), "linear", pelvis=-74, head=-76), e.key(1)])
    e.anim("spit", "噴吐", 30, 30, [e.key(0), e.key(0.35, (-4, 0), pelvis=-102, head=-104),
                                  e.key(0.5, (6, 0), "out", pelvis=-78, head=-80),
                                  e.key(0.8, (6, 0), "linear", pelvis=-80, head=-82), e.key(1)])
    e.anim("jump", "彈跳", 36, 30, [e.key(0), e.key(0.18, (0, 2), pelvis=-96),
                                  e.key(0.45, (60, -80), "out", pelvis=-74, head=-74),
                                  e.key(0.72, (120, 0), "in", pelvis=-90),
                                  e.key(0.82, (120, 2), "out", pelvis=-96), e.key(1, (120, 0))])
    e.anim("hurt", "受傷倒下", 30, 30, [e.key(0), e.key(0.15, (-10, 0), "out", pelvis=-112, head=-114),
                                    e.key(0.5, (-8, 0), pelvis=-100, head=-100), e.key(1, (-8, 0), pelvis=-96)])
    SKILLS["slime"] = [
        dict(id="acid", name="酸液噴吐", anim="spit",
             fx=[fx("acid_spit", 15, at="tip", scale=0.5, travel={"to": "target", "speed": 520},
                    hit=fx("poison_cloud", 0, scale=0.6, dur=1.6))]),
        dict(id="bite", name="黏液咬擊", anim="bite",
             fx=[fx("monster_bite", 11, scale=0.6), fx("slime_splat", 13, scale=0.55)]),
        dict(id="jump", name="彈跳壓擊", anim="jump",
             fx=[fx("dust_ring", 26, at="self_ground", dy=-18, scale=0.7),
                 fx("hit_shock", 26, at="self_ground", dy=-14, scale=0.6, scaleY=0.55)]),
        dict(id="poof", name="倒下消散", anim="hurt",
             fx=[fx("hit_spark", 2, at="self", scale=0.45), fx("defeat_poof", 12, at="self", scale=0.75)]),
    ]
    return e


# ================================================================== bat
def bat():
    e = Ent("bat", "蝙蝠", "蝙蝠", "monster", "紫色的小蝙蝠，會俯衝咬人、吸血和發出超音波。", 100, [7, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -92, -90, 16),
        ("head", "pelvis", 2, -108, -90, 14),
        ("wing_b", "pelvis", -4, -104, -140, 44),
        ("wing_f", "pelvis", 6, -104, -40, 44),
        ("sword", "head", 12, -99, 0, 6),
    ], {"main": ("身體", "#6a4fa8"), "dark": ("後翅", "#3f2d70"), "wing": ("前翅", "#55408f"),
        "belly": ("肚子", "#a58ad6"), "eye": ("眼睛", "#ffdf5a")}, k=1.1)
    e.part("pelvis", "poly", "dark", 1, pts=[(-4, -104), (-20, -120), (-38, -134), (-46, -124), (-37, -118),
                                             (-40, -106), (-27, -104), (-22, -95), (-10, -97)])
    e.part("wing_f", "poly", "wing", 2, pts=[(6, -104), (22, -120), (40, -134), (48, -124), (39, -118), (42, -106),
                                             (29, -104), (24, -95), (12, -97)])
    e.part("head", "poly", "main", 2.5, pts=[(-8, -110), (-11, -128), (2, -116)])
    e.part("head", "poly", "main", 2.6, pts=[(6, -116), (9, -131), (15, -113)])
    e.part("pelvis", "capsule", "dark", 2.7, a=(-4, -88), b=(-5, -83), r=2)
    e.part("pelvis", "capsule", "dark", 2.7, a=(5, -88), b=(6, -83), r=2)
    e.part("pelvis", "circle", "main", 3, at=(0, -102), r=16)
    e.part("pelvis", "ellipse", "belly", 4, outline=0, at=(5, -95), rx=8, ry=8)
    e.part("head", "ellipse", "eye", 5, at=(5, -107), rx=3.2, ry=4)
    e.part("head", "ellipse", "eye", 5, at=(13, -106), rx=2.6, ry=3.6)
    e.part("head", "circle", OUT, 6, outline=0, at=(6.4, -106.5), r=1.7)
    e.part("head", "circle", OUT, 6, outline=0, at=(14, -105.5), r=1.4)
    e.part("sword", "poly", WHITE, 7, outline=1.5, pts=[(8, -100), (10, -95), (12, -100)])
    e.part("sword", "poly", WHITE, 7, outline=1.5, pts=[(13, -100), (15, -96), (17, -100)])
    up, dn = dict(wing_b=-125, wing_f=-55), dict(wing_b=-185, wing_f=5)
    e.anim("idle", "拍翅飛行", 16, 24, [e.key(0, **up), e.key(0.5, (0, -6), **dn), e.key(1, **up)], loop=True)
    e.anim("dive", "俯衝咬", 30, 30, [e.key(0, **up), e.key(0.25, (-10, -14), pelvis=-100, head=-104, **dn),
                                    e.key(0.5, (150, 40), "out", pelvis=-60, head=-62, wing_b=-150, wing_f=-30),
                                    e.key(0.7, (150, 40), "linear", pelvis=-66, head=-66, **dn),
                                    e.key(1, (0, 0), "inout", **up)])
    keys = [e.key(0, **up)]
    for i, t in enumerate((0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84)):
        keys.append(e.key(t, (0, -10), "linear", head=-118, **(dn if i % 2 == 0 else up)))
    keys.append(e.key(1, **up))
    e.anim("screech", "超音波尖叫", 36, 30, keys)
    SKILLS["bat"] = [
        dict(id="sonic", name="超音波", anim="screech",
             fx=[fx("roar_wave", 8, at="tip", dx=20, scale=0.55, look={"hue": 230, "sat": 1.2, "light": 1.0}),
                 fx("roar_wave", 18, at="tip", dx=60, scale=0.75, look={"hue": 230, "sat": 1.2, "light": 1.0})]),
        dict(id="drain", name="吸血咬", anim="dive",
             fx=[fx("monster_bite", 15, scale=0.55), fx("heart_pop", 24, at="self", scale=0.55)]),
        dict(id="claw", name="暗影俯衝", anim="dive", fx=[fx("shadow_claw", 15, scale=0.7)]),
        dict(id="swarm", name="蝙蝠群襲", anim="screech", fx=[fx("bat_swarm", 8, at="tip", dx=10, scale=0.8)]),
    ]
    return e


# ================================================================== golem
def golem():
    e = Ent("golem", "石巨人", "石巨人", "boss", "長滿青苔的石頭巨人首領，胸口有橘色核心，會捶地、丟石頭和咆哮。", 108, [6, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -60, -90, 20),
        ("chest", "pelvis", 0, -76, -90, 56),
        ("head", "chest", 6, -136, -90, 24),
        ("arm_b", "chest", -26, -120, 100, 34),
        ("arm_b_lo", "arm_b", -32, -86, 90, 30),
        ("arm_f", "chest", 28, -120, 80, 34),
        ("arm_f_lo", "arm_f", 34, -86, 90, 30),
        ("sword", "arm_f_lo", 34, -56, 90, 14),
        ("leg_b", "pelvis", -14, -56, 95, 50),
        ("leg_f", "pelvis", 14, -56, 85, 50),
    ], {"main": ("石頭", "#9a96aa"), "dark": ("石頭暗面", "#6d6a80"), "moss": ("青苔", "#6fae5a"),
        "core": ("核心", "#ffb43a")})
    e.part("arm_b", "capsule", "dark", 1, a=(-26, -120), b=(-30, -90), r=12)
    e.part("arm_b_lo", "capsule", "dark", 2, a=(-32, -86), b=(-32, -62), r=11)
    e.part("arm_b_lo", "circle", "dark", 3, at=(-32, -52), r=13)
    e.part("leg_b", "capsule", "dark", 4, a=(-14, -56), b=(-17, -18), r=13)
    e.part("leg_b", "poly", "dark", 5, pts=[(-33, -16), (-33, 0), (-3, 0), (-3, -16)])
    e.part("pelvis", "poly", "dark", 6, pts=[(-26, -72), (26, -72), (22, -48), (-22, -48)])
    e.part("chest", "poly", "main", 7, pts=[(-38, -130), (-12, -148), (18, -148), (42, -130), (38, -92), (22, -72),
                                            (-22, -72), (-40, -92)])
    e.part("chest", "poly", "moss", 8, outline=0, pts=[(-33, -132), (-12, -146), (18, -146), (33, -136), (12, -139),
                                                         (-6, -134), (-20, -136)])
    e.part("chest", "capsule", OUT, 8, outline=0, a=(-22, -112), b=(-13, -98), r=1.1)
    e.part("chest", "capsule", OUT, 8, outline=0, a=(-13, -98), b=(-16, -86), r=1.1)
    e.part("chest", "circle", "core", 8.5, at=(8, -104), r=8)
    e.part("chest", "circle", "#fff2c0", 8.6, outline=0, at=(9, -106), r=3.2)
    e.part("head", "poly", "main", 9, pts=[(-8, -136), (-10, -158), (4, -167), (20, -160), (23, -140), (10, -133)])
    e.part("head", "capsule", "core", 10, outline=0, a=(10, -151), b=(17, -150), r=2.3)
    e.part("leg_f", "capsule", "main", 11, a=(14, -56), b=(17, -18), r=13)
    e.part("leg_f", "poly", "main", 12, pts=[(2, -16), (2, 0), (33, 0), (33, -16)])
    e.part("arm_f", "capsule", "main", 13, a=(28, -120), b=(32, -90), r=12)
    e.part("arm_f", "circle", "moss", 13.5, at=(26, -124), r=8)
    e.part("arm_f_lo", "capsule", "main", 14, a=(34, -86), b=(34, -62), r=11)
    e.part("sword", "circle", "main", 15, at=(34, -50), r=14)
    e.part("sword", "capsule", "dark", 15.5, outline=0, a=(26, -46), b=(42, -46), r=1.2)
    e.anim("idle", "待機呼吸", 40, 24, [e.key(0), e.key(0.5, (0, 1), chest=-93, head=-94, arm_f=84, arm_b=96),
                                     e.key(1)], loop=True)
    wind = dict(chest=-100, head=-96, arm_f=-150, arm_f_lo=-120, sword=-120, arm_b=-155, arm_b_lo=-125)
    e.anim("smash", "雙拳捶地", 40, 30, [
        e.key(0), e.key(0.35, (-6, 0), **wind),
        e.key(0.5, (12, 6), "out", chest=-55, head=-70, arm_f=30, arm_f_lo=75, sword=85, arm_b=25, arm_b_lo=70,
              leg_f=70, leg_b=105),
        e.key(0.78, (12, 6), "linear", chest=-58, head=-72, arm_f=34, arm_f_lo=78, sword=88, arm_b=28, arm_b_lo=72,
              leg_f=70, leg_b=105), e.key(1)])
    e.anim("roar", "憤怒咆哮", 44, 30, [
        e.key(0), e.key(0.3, (-4, 0), chest=-104, head=-115, arm_f=-10, arm_f_lo=0, sword=0, arm_b=-170,
                        arm_b_lo=-180),
        e.key(0.45, (4, 0), "out", chest=-82, head=-72, arm_f=-35, arm_f_lo=-20, sword=-20, arm_b=-150,
              arm_b_lo=-160),
        e.key(0.82, (4, 0), "linear", chest=-84, head=-74, arm_f=-33, arm_f_lo=-18, sword=-18, arm_b=-152,
              arm_b_lo=-162), e.key(1)])
    e.anim("throw", "舉石投擲", 36, 30, [
        e.key(0), e.key(0.38, (-6, 0), chest=-102, head=-96, arm_f=-165, arm_f_lo=-150, sword=-150),
        e.key(0.52, (8, 0), "out", chest=-72, head=-80, arm_f=-15, arm_f_lo=-5, sword=-5),
        e.key(0.8, (8, 0), "linear", chest=-74, head=-82, arm_f=-12, arm_f_lo=0, sword=0), e.key(1)])
    e.anim("charge", "核心蓄力", 48, 30, [
        e.key(0), e.key(0.25, (0, 6), chest=-80, head=-84, arm_f=130, arm_f_lo=160, sword=170, arm_b=60,
                        arm_b_lo=20),
        e.key(0.4, (-1, 6), "linear", chest=-81, head=-85, arm_f=130, arm_f_lo=160, sword=170, arm_b=60,
              arm_b_lo=20),
        e.key(0.55, (1, 6), "linear", chest=-80, head=-84, arm_f=130, arm_f_lo=160, sword=170, arm_b=60,
              arm_b_lo=20),
        e.key(0.72, (0, -4), "out", chest=-100, head=-104, arm_f=-40, arm_f_lo=-30, sword=-30, arm_b=-140,
              arm_b_lo=-150),
        e.key(0.9, (0, -4), "linear", chest=-98, head=-102, arm_f=-38, arm_f_lo=-28, sword=-28, arm_b=-142,
              arm_b_lo=-152), e.key(1)])
    SKILLS["golem"] = [
        dict(id="quake", name="大地震擊", anim="smash",
             fx=[fx("ground_crack", 20, at="tip_ground", dx=10, dy=-10, scale=1.0, scaleY=0.5),
                 fx("rock_burst", 21, at="tip_ground", dy=-40, scale=0.8),
                 fx("dust_ring", 20, at="tip_ground", dy=-30, scale=1.0),
                 fx("spike_trap", 28, at="target_ground", scale=0.7)],
             screen=[{"screen": "shake", "frame": 20, "power": 10, "dur": 0.45}]),
        dict(id="boulder", name="巨石投擲", anim="throw",
             fx=[fx("comet_fire", 18, at="tip", scale=0.75, look={"hue": 0, "sat": 0.15, "light": 0.85},
                    travel={"to": "target", "speed": 520, "arc": 70},
                    hit=fx("rock_burst", 0, scale=0.75))]),
        dict(id="roar", name="憤怒咆哮", anim="roar",
             fx=[fx("roar_wave", 20, at="self", dx=40, dy=-55, scale=0.9),
                 fx("enrage_aura", 22, at="self_ground", dy=4, scale=1.1, dur=2.4)],
             screen=[{"screen": "shake", "frame": 20, "power": 5, "dur": 0.6}]),
        dict(id="core", name="核心爆發", anim="charge",
             fx=[fx("energy_charge", 6, at="self", dx=8, dy=6, scale=0.8, dur=1.0, look={"hue": -150}),
                 fx("explosion_big", 35, at="self", dx=8, scale=0.95), fx("hit_shock", 36, at="self", scale=0.9)],
             screen=[{"screen": "flash", "frame": 35, "color": "#ffe0a0", "alpha": 0.55, "dur": 0.25},
                     {"screen": "shake", "frame": 35, "power": 12, "dur": 0.5}]),
    ]
    return e


# ================================================================== dragon
def dragon():
    e = Ent("dragon", "小火龍", "火龍", "boss", "紅色小火龍首領，會噴火、連發火球、咬人和召喚火雨。", 72, [6, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -50, 0, 30),
        ("neck", "pelvis", 24, -58, -60, 26),
        ("head", "neck", 37, -80, 0, 24),
        ("jaw", "head", 40, -74, 10, 22),
        ("sword", "head", 64, -79, 0, 4),
        ("tail", "pelvis", -22, -50, 170, 26),
        ("tail2", "tail", -48, -46, 160, 24),
        ("wing_b", "pelvis", -4, -66, -135, 44),
        ("wing", "pelvis", 2, -66, -120, 50),
        ("leg_b", "pelvis", -14, -40, 90, 36),
        ("leg_f", "pelvis", 18, -40, 90, 36),
    ], {"main": ("鱗片", "#e0533a"), "dark": ("暗鱗", "#a8352a"), "belly": ("肚子", "#ffd27a"),
        "wing": ("翅膜", "#ff9a5a"), "horn": ("角", "#fff1d0")}, k=1.35)
    e.part("wing_b", "poly", "dark", 0, pts=[(-4, -66), (-28, -104), (-40, -100), (-34, -90), (-36, -80), (-24, -76),
                                             (-18, -66)])
    e.part("tail2", "capsule", "main", 1, a=(-48, -46), b=(-70, -38), r=5)
    e.part("tail2", "poly", "dark", 1.5, pts=[(-67, -45), (-86, -40), (-69, -30)])
    e.part("tail", "capsule", "main", 2, a=(-22, -50), b=(-48, -46), r=8.5)
    e.part("leg_b", "capsule", "dark", 3, a=(-14, -40), b=(-14, -8), r=7)
    e.part("leg_b", "ellipse", "dark", 3.5, at=(-10, -4), rx=9, ry=4.5)
    e.part("pelvis", "ellipse", "main", 4, at=(2, -48), rx=30, ry=20)
    e.part("pelvis", "ellipse", "belly", 5, outline=0, at=(7, -39), rx=19, ry=9)
    e.part("neck", "capsule", "main", 6, a=(22, -56), b=(37, -80), r=9.5)
    e.part("leg_f", "capsule", "main", 7, a=(18, -40), b=(18, -8), r=8)
    e.part("leg_f", "ellipse", "main", 7.5, at=(22, -4), rx=10, ry=4.5)
    e.part("wing", "poly", "wing", 8, pts=[(2, -66), (-20, -112), (-6, -104), (4, -107), (10, -95), (22, -93),
                                           (14, -74)])
    e.part("wing", "capsule", "dark", 8.5, a=(2, -66), b=(-20, -112), r=3)
    e.part("head", "poly", "#5a1a2a", 8.8, outline=0, pts=[(40, -77), (61, -77), (55, -67), (40, -69)])
    e.part("jaw", "poly", "main", 9, pts=[(38, -75), (60, -73), (57, -68), (38, -68)])
    e.part("head", "poly", "horn", 9.5, pts=[(32, -90), (22, -106), (39, -94)])
    e.part("head", "poly", "main", 10, pts=[(30, -91), (45, -95), (59, -88), (66, -80), (64, -75), (40, -73),
                                            (29, -79)])
    e.part("head", "circle", WHITE, 11, at=(46, -86), r=3.6)
    e.part("head", "circle", OUT, 11.5, outline=0, at=(47.6, -86), r=1.9)
    e.part("head", "capsule", OUT, 11.5, outline=0, a=(59, -84), b=(60, -84), r=0.9)
    e.anim("idle", "待機", 40, 24, [e.key(0), e.key(0.5, (0, -1), wing=-100, wing_b=-120, neck=-55, head=4),
                                  e.key(1)], loop=True)
    e.anim("breath", "仰頭噴火", 44, 30, [
        e.key(0), e.key(0.3, (-6, 0), neck=-95, head=-30, jaw=-20, pelvis=-8, wing=-150, wing_b=-155),
        e.key(0.4, (6, 0), "out", neck=-28, head=8, jaw=40, pelvis=2, wing=-95, wing_b=-115),
        e.key(0.8, (6, 0), "linear", neck=-30, head=6, jaw=38, pelvis=2, wing=-100, wing_b=-118), e.key(1)])
    e.anim("bite", "猛咬", 26, 30, [
        e.key(0), e.key(0.35, (-4, 0), neck=-85, head=-25, jaw=35),
        e.key(0.55, (40, 0), "out", neck=-12, head=14, jaw=16),
        e.key(0.8, (40, 0), "linear", neck=-14, head=12, jaw=14), e.key(1)])
    e.anim("roar", "展翅咆哮", 40, 30, [
        e.key(0), e.key(0.3, (0, -2), neck=-100, head=-50, jaw=0, pelvis=-10, wing=-165, wing_b=-170),
        e.key(0.45, (0, 0), "out", neck=-82, head=-38, jaw=32, pelvis=-6, wing=-150, wing_b=-160),
        e.key(0.85, (0, 0), "linear", neck=-80, head=-36, jaw=30, pelvis=-6, wing=-148, wing_b=-158), e.key(1)])
    e.anim("fly", "飛起", 44, 30, [
        e.key(0), e.key(0.18, (0, -10), wing=-165, wing_b=-170),
        e.key(0.34, (0, -36), wing=-60, wing_b=-80, neck=-70, head=-10),
        e.key(0.5, (0, -44), wing=-165, wing_b=-170, neck=-75, head=-15),
        e.key(0.66, (0, -48), wing=-60, wing_b=-80, neck=-70, head=-10),
        e.key(0.85, (0, -10), wing=-140, wing_b=-150), e.key(1)])
    SKILLS["dragon"] = [
        dict(id="breath", name="烈焰龍息", anim="breath", fx=[fx("dragon_breath", 17, at="tip", scale=0.9)],
             screen=[{"screen": "shake", "frame": 18, "power": 3, "dur": 0.9}]),
        dict(id="frost", name="冰霜吐息", anim="breath", fx=[fx("frost_breath", 17, at="tip", scale=0.9)],
             screen=[{"screen": "flash", "frame": 18, "color": "#bfe8ff", "alpha": 0.25, "dur": 0.3}]),
        dict(id="fireballs", name="火球三連發", anim="breath",
             fx=[fx("fireball", f, at="tip", scale=0.45, travel={"to": "target", "speed": 600, "dy": d},
                    hit=fx("fire_burst", 0, scale=0.55)) for f, d in ((16, -20), (21, 0), (26, 16))]),
        dict(id="bite", name="猛咬", anim="bite", fx=[fx("monster_bite", 14, scale=0.8), fx("hit_spark", 16, scale=0.55)],
             screen=[{"screen": "slow", "frame": 14, "factor": 0.3, "dur": 0.15}]),
        dict(id="meteor", name="天降火雨", anim="fly", fx=[fx("meteor_shower", 20, at="target_ground", dy=10, scale=0.9)],
             screen=[{"screen": "shake", "frame": 30, "power": 6, "dur": 0.8}]),
        dict(id="rage", name="龍之怒", anim="roar",
             fx=[fx("roar_wave", 18, at="tip", dx=20, scale=0.8),
                 fx("enrage_aura", 18, at="self_ground", dy=4, scale=0.9, dur=2.4)]),
    ]
    return e


# ================================================================== fairy
def fairy():
    e = Ent("fairy", "小精靈", "精靈", "pet", "跟在主人身邊的小精靈寵物，拿星星魔杖，會治療、祝福和發射星光。", 100, [24, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -86, -90, 12),
        ("head", "pelvis", 0, -100, -90, 20),
        ("wing_b", "pelvis", -4, -100, -150, 26),
        ("wing_f", "pelvis", -2, -98, -120, 28),
        ("arm_f", "pelvis", 6, -98, 60, 10),
        ("sword", "arm_f", 11, -89, -60, 22),
    ], {"main": ("洋裝", "#ff8ac4"), "hair": ("頭髮", "#ffe27a"), "wing": ("翅膀", "#c6f2ff"),
        "wand": ("魔杖", "#ffcf3a")}, k=1.1)
    e.part("wing_b", "poly", "wing", 1, pts=[(-4, -100), (-20, -114), (-31, -114), (-26, -102)])
    e.part("wing_b", "poly", "wing", 1.2, pts=[(-4, -98), (-16, -92), (-20, -84), (-10, -88)])
    e.part("wing_f", "poly", "wing", 1.5, pts=[(-2, -98), (-12, -122), (-4, -128), (3, -108)])
    e.part("pelvis", "capsule", SKIN, 2, a=(-3, -76), b=(-4, -66), r=2.5)
    e.part("pelvis", "capsule", SKIN, 2, a=(4, -76), b=(5, -66), r=2.5)
    e.part("pelvis", "poly", "main", 3, pts=[(-6, -99), (6, -99), (15, -74), (-13, -74)])
    e.part("head", "poly", "hair", 4, pts=[(-14, -104), (-12, -120), (2, -128), (15, -122), (18, -110), (-6, -96),
                                           (-14, -96)])
    e.part("head", "circle", SKIN, 5, at=(3, -110), r=13)
    e.part("head", "poly", "hair", 6, pts=[(-9, -118), (2, -125), (14, -120), (17, -110), (11, -115), (4, -112),
                                           (-2, -116), (-8, -110)])
    e.part("head", "ellipse", OUT, 7, outline=0, at=(9, -107), rx=1.9, ry=3)
    e.part("head", "ellipse", OUT, 7, outline=0, at=(14.5, -107), rx=1.6, ry=2.7)
    e.part("head", "ellipse", "#ffaaa0", 7, outline=0, at=(11, -101.5), rx=2.6, ry=1.4)
    e.part("sword", "capsule", "wand", 7.5, a=(11, -89), b=(22, -108), r=1.6)
    e.part("arm_f", "capsule", SKIN, 8, a=(6, -98), b=(11, -90), r=2.4)
    e.part("sword", "poly", "#fff1a0", 8.5, pts=star(23, -110.8, 7))
    rest = dict(wing_b=-150, wing_f=-120)
    flap = dict(wing_b=-132, wing_f=-138)
    e.anim("idle", "飄浮", 24, 24, [e.key(0), e.key(0.25, (0, -3), **flap), e.key(0.5, (0, -6), **rest),
                                  e.key(0.75, (0, -3), **flap), e.key(1)], loop=True)
    e.anim("cast_forward", "揮杖施法", 30, 30, [
        e.key(0), e.key(0.35, (-3, 0), arm_f=-60, sword=-120, head=-96, **flap),
        e.key(0.5, (5, -2), "out", arm_f=0, sword=0, head=-86, **rest),
        e.key(0.8, (5, -2), "linear", arm_f=4, sword=2, head=-86, **flap), e.key(1)])
    e.anim("cast_up", "舉杖施法", 34, 30, [
        e.key(0), e.key(0.35, (0, -2), arm_f=-20, sword=-60, head=-98, **flap),
        e.key(0.5, (0, -10), "out", arm_f=-70, sword=-90, head=-104, **rest),
        e.key(0.85, (0, -10), "linear", arm_f=-72, sword=-92, head=-104, **flap), e.key(1)])
    e.anim("buff", "旋轉祝福", 36, 30, [
        e.key(0), e.key(0.3, (0, -4), arm_f=-30, sword=-80, **flap),
        e.key(0.45, (0, -14), "out", arm_f=-80, sword=-90, wing_b=-175, wing_f=-95),
        e.key(0.85, (0, -14), "linear", arm_f=-82, sword=-92, wing_b=-170, wing_f=-100), e.key(1)])
    SKILLS["fairy"] = [
        dict(id="heal", name="治癒之光", anim="buff",
             fx=[fx("heal_bloom", 16, at="self", scale=0.6), fx("sparkle_twinkle", 18, at="self", scale=0.6)]),
        dict(id="stars", name="星光飛彈", anim="cast_forward",
             fx=[fx("magic_missile", f, at="tip", scale=0.38, look={"hue": 70, "sat": 1.1, "light": 1.1},
                    travel={"to": "target", "speed": 700, "dy": d, "arc": a},
                    hit=fx("reward_star", 0, scale=0.45)) for f, d, a in ((15, -14, 30), (19, 6, -20))]),
        dict(id="bless", name="妖精祝福", anim="cast_up",
             fx=[fx("power_up", 17, at="self_ground", scale=0.5, dur=2.0), fx("sparkle_twinkle", 17, at="self", scale=0.6)]),
        dict(id="warp", name="星光傳送", anim="buff", fx=[fx("teleport_beam", 16, at="self_ground", scale=0.55)]),
    ]
    return e


# ================================================================== fox
def fox():
    e = Ent("fox", "靈狐", "靈狐", "pet", "尾巴帶藍色狐火的白色靈狐寵物，會飛撲、放狐火和月下長嚎。", 32, [4, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -30, 0, 26),
        ("head", "pelvis", 22, -40, -10, 18),
        ("sword", "head", 42, -37, 0, 4),
        ("tail", "pelvis", -20, -34, -150, 30),
        ("tail2", "tail", -46, -49, -110, 20),
        ("leg_bb", "pelvis", -14, -24, 90, 20),
        ("leg_bf", "pelvis", -8, -24, 90, 20),
        ("leg_fb", "pelvis", 14, -24, 90, 20),
        ("leg_ff", "pelvis", 20, -24, 90, 20),
    ], {"main": ("毛色", "#f6f2ff"), "dark": ("暗毛", "#c9c2e6"), "flame": ("狐火", "#7fd0ff"),
        "ear": ("耳朵內", "#ff9ab0")}, k=1.25)
    e.part("leg_bb", "capsule", "dark", 1, a=(-14, -24), b=(-15, -4), r=3.5)
    e.part("leg_fb", "capsule", "dark", 1, a=(14, -24), b=(13, -4), r=3.5)
    e.part("tail", "poly", "main", 2, pts=[(-18, -32), (-30, -48), (-44, -54), (-52, -46), (-42, -38), (-30, -28)])
    e.part("tail2", "poly", "flame", 2.5, pts=[(-44, -54), (-54, -66), (-50, -80), (-42, -70), (-38, -62), (-40, -50),
                                               (-50, -46)])
    e.part("pelvis", "ellipse", "main", 3, at=(2, -30), rx=22, ry=12)
    e.part("leg_bf", "capsule", "main", 4, a=(-8, -24), b=(-8, -4), r=3.8)
    e.part("leg_ff", "capsule", "main", 4, a=(20, -24), b=(21, -4), r=3.8)
    e.part("head", "poly", "main", 4.5, pts=[(19, -48), (17, -64), (27, -52)])
    e.part("head", "poly", "main", 4.6, pts=[(26, -51), (31, -65), (35, -50)])
    e.part("head", "poly", "main", 5, pts=[(14, -41), (20, -52), (32, -51), (45, -40), (43, -34), (28, -30), (16, -32)])
    e.part("head", "poly", "ear", 5.5, outline=0, pts=[(20, -51), (19, -59), (24, -52)])
    e.part("head", "capsule", OUT, 6, outline=0, a=(31, -44), b=(35, -45), r=1.2)
    e.part("head", "circle", OUT, 6, outline=0, at=(45, -38.5), r=1.7)
    e.part("head", "capsule", "flame", 6, outline=0, a=(24, -48), b=(28, -46), r=1.1)
    e.part("pelvis", "capsule", "flame", 6, outline=0, a=(-10, -36), b=(-4, -38), r=1.1)
    e.anim("idle", "待機搖尾", 32, 24, [e.key(0), e.key(0.5, (0, -1), tail=-160, tail2=-92, head=-6), e.key(1)],
           loop=True)
    crouch = dict(pelvis=8, head=2, leg_bb=60, leg_bf=60, leg_fb=110, leg_ff=110)
    e.anim("pounce", "飛撲", 30, 30, [
        e.key(0), e.key(0.3, (-6, 4), **crouch),
        e.key(0.55, (110, -30), "out", pelvis=-15, head=-15, tail=-175, tail2=-150, leg_bb=150, leg_bf=150,
              leg_fb=30, leg_ff=30),
        e.key(0.75, (150, 0), "in", pelvis=4, head=0), e.key(1, (150, 0))])
    e.anim("howl", "仰天長嚎", 36, 30, [
        e.key(0), e.key(0.3, (0, 0), head=-60, pelvis=-18, tail=-170, leg_bb=100, leg_bf=100),
        e.key(0.45, (0, 0), "out", head=-72, pelvis=-22, tail=-175, tail2=-140, leg_bb=105, leg_bf=105),
        e.key(0.85, (0, 0), "linear", head=-70, pelvis=-22, tail=-172, tail2=-135, leg_bb=105, leg_bf=105), e.key(1)])
    e.anim("cast_forward", "甩尾施法", 30, 30, [
        e.key(0), e.key(0.35, (-4, 0), pelvis=-5, head=-22, tail=-100, tail2=-60),
        e.key(0.5, (6, 0), "out", head=2, tail=-130, tail2=-150),
        e.key(0.8, (6, 0), "linear", head=0, tail=-135, tail2=-140), e.key(1)])
    blue = {"hue": 175, "sat": 1.1, "light": 1.1}
    SKILLS["fox"] = [
        dict(id="foxfire", name="狐火", anim="cast_forward",
             fx=[fx("fireball", 15, at="tip", scale=0.42, look=blue, travel={"to": "target", "speed": 560},
                    hit=fx("fire_burst", 0, scale=0.55, look=blue))]),
        dict(id="pounce", name="飛撲", anim="pounce", fx=[fx("monster_bite", 17, scale=0.55), fx("hit_spark", 18, scale=0.45)]),
        dict(id="howl", name="月下長嚎", anim="howl",
             fx=[fx("holy_burst", 14, at="self", dy=-10, scale=0.6, look=blue),
                 fx("sparkle_twinkle", 16, at="self", dy=-20, scale=0.7)]),
        dict(id="illusion", name="狐影幻術", anim="cast_forward",
             fx=[fx("smoke_puff", 8, at="self", scale=0.55), fx("summon_flash", 16, at="target_ground", scale=0.6, look=blue),
                 fx("spirit_wisps", 18, scale=0.6, dur=1.6)]),
    ]
    return e


# ================================================================== turret
def turret():
    e = Ent("turret", "砲台", "砲台", "trap", "會轉頭的機械砲台，會發砲彈、冰凍彈、蓄力雷射和連發。", 30, [38, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -10, -90, 10),
        ("head", "pelvis", 0, -32, 0, 10),
        ("sword", "head", 6, -32, 0, 34),
    ], {"main": ("外殼", "#8592b0"), "dark": ("暗面", "#566180"), "accent": ("警示條", "#ffcf3a"),
        "lens": ("鏡頭", "#5fe0ff")}, k=1.15)
    e.part("pelvis", "poly", "dark", 1, pts=[(-26, -2), (-17, -18), (17, -18), (26, -2)])
    e.part("pelvis", "capsule", "dark", 1.5, a=(-28, -2), b=(28, -2), r=3)
    e.part("pelvis", "capsule", "accent", 1.6, outline=0, a=(-12, -10), b=(12, -10), r=1.6)
    e.part("pelvis", "capsule", "dark", 2, a=(0, -14), b=(0, -24), r=5)
    e.part("sword", "capsule", "main", 3, a=(6, -32), b=(37, -32), r=5)
    e.part("sword", "capsule", "dark", 3.5, a=(37, -37.5), b=(37, -26.5), r=2.6)
    e.part("sword", "capsule", "accent", 3.6, outline=0, a=(22, -36), b=(22, -28), r=1.5)
    e.part("head", "poly", "dark", 3.8, pts=[(-14, -36), (-8, -49), (8, -49), (14, -36)])
    e.part("head", "circle", "main", 4, at=(0, -32), r=15)
    e.part("head", "circle", "lens", 5, at=(6, -34), r=5)
    e.part("head", "circle", WHITE, 6, outline=0, at=(7.6, -35.6), r=1.6)
    e.part("head", "capsule", "dark", 6, outline=0, a=(-9, -24), b=(-3, -22), r=1.3)
    e.anim("idle", "左右掃描", 48, 24, [e.key(0), e.key(0.5, head=-9), e.key(1)], loop=True)
    e.anim("fire", "開砲後座", 20, 30, [e.key(0), e.key(0.12, (-6, 0), "out", head=-4),
                                    e.key(0.6, (0, 0), head=0), e.key(1)])
    keys = [e.key(0), e.key(0.1, head=-3)]
    for i, t in enumerate((0.2, 0.3, 0.4, 0.5, 0.6)):
        keys.append(e.key(t, (-1 if i % 2 == 0 else 1, 0), "linear", head=-3))
    keys += [e.key(0.7, (-7, 0), "out", head=-3), e.key(0.86, (-5, 0), "linear", head=-3), e.key(1)]
    e.anim("charge", "蓄力發射", 48, 30, keys)
    keys = [e.key(0)]
    for i, t in enumerate((0.05, 0.25, 0.45, 0.65)):
        keys += [e.key(t, (-5, 0), "out", head=-2 - 4 * i), e.key(t + 0.14, (0, 0), head=-2 - 4 * i)]
    keys.append(e.key(1))
    e.anim("barrage", "連續開砲", 40, 30, keys)
    SKILLS["turret"] = [
        dict(id="cannon", name="砲擊", anim="fire",
             fx=[fx("muzzle_flash", 2, at="tip", scale=0.45),
                 fx("comet_fire", 2, at="tip", scale=0.45, travel={"to": "target", "speed": 900},
                    hit=fx("explosion_big", 0, scale=0.45))]),
        dict(id="laser", name="蓄力雷射", anim="charge",
             fx=[fx("energy_charge", 3, at="tip", scale=0.42, dur=1.0),
                 fx("laser_beam", 33, at="tip", scale=0.48, dur=0.9),
                 fx("hit_spark", 34, scale=0.5), fx("hit_spark", 44, scale=0.4)],
             screen=[{"screen": "flash", "frame": 33, "color": "#c8f4ff", "alpha": 0.35, "dur": 0.2}]),
        dict(id="frost", name="冰凍彈", anim="fire",
             fx=[fx("muzzle_flash", 2, at="tip", scale=0.4, look={"hue": 170}),
                 fx("frost_arrow", 2, at="tip", scale=0.45, travel={"to": "target", "speed": 900},
                    hit=fx("frost_nova", 0, scale=0.55))]),
        dict(id="barrage", name="連發砲火", anim="barrage",
             fx=[f for fr, d in ((2, -14), (10, 8), (18, -24), (26, 2)) for f in (
                 fx("muzzle_flash", fr, at="tip", scale=0.38),
                 fx("comet_fire", fr, at="tip", scale=0.34, travel={"to": "target", "speed": 950, "dy": d},
                    hit=fx("hit_spark", 0, scale=0.45)))]),
    ]
    return e


# ================================================================== totem
def totem():
    e = Ent("totem", "圖騰柱", "圖騰", "trap", "會施法的木頭圖騰柱機關，放毒霧、治療光環、落雷和地刺。", 70, [6, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -4, -90, 44),
        ("chest", "pelvis", 0, -48, -90, 40),
        ("head", "chest", 0, -88, -90, 34),
        ("wing_b", "head", -14, -100, -160, 26),
        ("wing_f", "head", 14, -100, -20, 26),
        ("sword", "head", 0, -128, -90, 6),
    ], {"main": ("木頭", "#b8803e"), "dark": ("暗木", "#7a5228"), "paint": ("彩繪", "#3fb8a8"),
        "eye": ("眼睛", "#ffdf5a"), "feather": ("羽毛", "#e0533a")})
    e.part("pelvis", "poly", "dark", 1, pts=[(-20, 0), (-22, -48), (22, -48), (20, 0)])
    e.part("pelvis", "capsule", OUT, 2, outline=0, a=(-11, -34), b=(-4, -34), r=2)
    e.part("pelvis", "capsule", OUT, 2, outline=0, a=(5, -34), b=(12, -34), r=2)
    e.part("pelvis", "poly", OUT, 2, outline=0, pts=[(-8, -22), (9, -22), (7, -13), (-6, -13)])
    e.part("pelvis", "capsule", "paint", 2, outline=0, a=(-18, -6), b=(18, -6), r=2)
    e.part("head", "poly", "feather", 2.5, pts=[(-14, -100), (-40, -114), (-46, -106), (-37, -99), (-42, -92),
                                                (-18, -92)])
    e.part("head", "poly", "feather", 2.6, pts=[(14, -100), (40, -114), (46, -106), (37, -99), (42, -92), (18, -92)])
    e.part("chest", "poly", "main", 3, pts=[(-18, -47), (-20, -88), (20, -88), (18, -47)])
    e.part("chest", "ellipse", "eye", 4, at=(-7, -74), rx=4, ry=5)
    e.part("chest", "ellipse", "eye", 4, at=(9, -74), rx=4, ry=5)
    e.part("chest", "circle", OUT, 4.5, outline=0, at=(-6, -74), r=1.9)
    e.part("chest", "circle", OUT, 4.5, outline=0, at=(10, -74), r=1.9)
    e.part("chest", "poly", WHITE, 4, pts=[(-9, -61), (11, -61), (9, -54), (-7, -54)])
    e.part("chest", "capsule", "paint", 4, outline=0, a=(-16, -84), b=(16, -84), r=2)
    e.part("head", "poly", "main", 5, pts=[(-16, -88), (-12, -122), (0, -130), (12, -122), (16, -88)])
    e.part("head", "poly", "#ffcf3a", 6, pts=[(6, -109), (21, -104), (6, -98)])
    e.part("head", "circle", "eye", 6, at=(0, -112), r=4)
    e.part("head", "circle", OUT, 6.5, outline=0, at=(1, -112), r=2)
    e.part("sword", "circle", "paint", 6, at=(0, -134), r=4)
    e.anim("idle", "待機", 48, 24, [e.key(0), e.key(0.5, wing_b=-150, wing_f=-30, head=-88, chest=-91), e.key(1)],
           loop=True)
    e.anim("pulse", "展翅施法", 36, 30, [
        e.key(0), e.key(0.3, (0, -4), wing_b=-130, wing_f=-50),
        e.key(0.45, (0, 0), "out", wing_b=-178, wing_f=-2),
        e.key(0.85, (0, 0), "linear", wing_b=-175, wing_f=-5), e.key(1)])
    e.anim("slam", "跳起重壓", 36, 30, [
        e.key(0), e.key(0.35, (0, -26), wing_b=-125, wing_f=-55),
        e.key(0.5, (0, 2), "in", wing_b=-178, wing_f=-2), e.key(0.62, (0, 0), "out"), e.key(1)])
    SKILLS["totem"] = [
        dict(id="poison", name="毒霧圖騰", anim="pulse", fx=[fx("poison_cloud", 16, scale=0.8, dur=2.0)]),
        dict(id="heal", name="治療圖騰", anim="pulse",
             fx=[fx("heal_aura", 16, at="self_ground", dy=6, scale=0.8, dur=2.5), fx("heal_bloom", 20, at="self", scale=0.5)]),
        dict(id="thunder", name="雷擊圖騰", anim="pulse",
             fx=[fx("energy_charge", 4, at="tip", scale=0.35, dur=0.6, look={"hue": 160}),
                 fx("lightning_strike", 16, at="target_ground", scale=0.7)],
             screen=[{"screen": "flash", "frame": 16, "color": "#e8f4ff", "alpha": 0.45, "dur": 0.15}]),
        dict(id="curse", name="詛咒漩渦", anim="pulse",
             fx=[fx("dark_burst", 16, scale=0.7), fx("void_vortex", 20, scale=0.7, dur=1.8)]),
        dict(id="spikes", name="地刺陷阱", anim="slam",
             fx=[fx("dust_ring", 18, at="self_ground", dy=-20, scale=0.6), fx("spike_trap", 20, at="target_ground", scale=0.8)],
             screen=[{"screen": "shake", "frame": 18, "power": 6, "dur": 0.3}]),
    ]
    return e


# ================================================================== chest
def chest():
    e = Ent("chest", "寶箱", "寶箱", "item", "木頭寶箱道具，可以開箱噴金幣、掉稀有寶物，也能變成會咬人的寶箱怪。", 22, [10, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -4, -90, 20),
        ("head", "pelvis", -26, -30, 0, 52),
        ("sword", "pelvis", 0, -30, -90, 10),
    ], {"main": ("木頭", "#c8823a"), "dark": ("內部", "#3a1f2a"), "metal": ("金邊", "#ffcf3a"),
        "gem": ("寶石", "#5fd0ff")}, k=1.2)
    e.part("pelvis", "poly", "dark", 0.5, pts=[(-26, -30), (-22, -40), (22, -40), (26, -30)])
    e.part("pelvis", "poly", "main", 2, pts=[(-28, 0), (-28, -30), (28, -30), (28, 0)])
    e.part("pelvis", "capsule", "metal", 3, a=(-28, -15), b=(28, -15), r=2)
    e.part("pelvis", "capsule", "metal", 3, a=(-24, -30), b=(-24, 0), r=2.2)
    e.part("pelvis", "capsule", "metal", 3, a=(24, -30), b=(24, 0), r=2.2)
    e.part("pelvis", "poly", "metal", 4, pts=[(-5, -26), (5, -26), (5, -13), (-5, -13)])
    e.part("pelvis", "circle", OUT, 5, outline=0, at=(0, -20), r=1.6)
    e.part("head", "poly", "main", 6, pts=[(-28, -30), (-28, -40), (-22, -48), (22, -48), (28, -40), (28, -30)])
    e.part("head", "capsule", "metal", 7, a=(-28, -36), b=(28, -36), r=2)
    e.part("head", "circle", "gem", 7.5, at=(0, -42), r=3.4)
    e.anim("idle", "待機", 48, 24, [e.key(0), e.key(0.5, (0, 0), head=-3), e.key(1)], loop=True)
    e.anim("open", "打開", 40, 30, [
        e.key(0), e.key(0.12, (-2, 0), "linear"), e.key(0.22, (2, 0), "linear"), e.key(0.32, (0, 0), head=-8),
        e.key(0.48, (0, -3), "out", head=-112), e.key(0.6, (0, 0), head=-94), e.key(0.72, (0, 0), head=-102),
        e.key(1, (0, 0), head=-100)])
    keys = [e.key(0)]
    for i, t in enumerate((0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7)):
        keys.append(e.key(t, (-2 if i % 2 == 0 else 2, 0), "linear", head=-12 if i % 2 == 0 else -2))
    keys.append(e.key(1))
    e.anim("shake", "搖晃", 30, 30, keys)
    e.anim("bite", "寶箱怪咬", 30, 30, [
        e.key(0), e.key(0.3, (-4, 0), head=-70), e.key(0.5, (40, -10), "out", head=0),
        e.key(0.65, (40, 0), "in", head=-40), e.key(0.8, (40, 0), head=0), e.key(1, (0, 0))])
    purple = {"hue": -110, "sat": 1.1, "light": 1.0}
    SKILLS["chest"] = [
        dict(id="open", name="開啟寶箱", anim="open",
             fx=[fx("chest_burst", 19, at="tip", dy=10, scale=0.6), fx("coin_pop", 21, at="tip", scale=0.55),
                 fx("loot_beam", 23, at="self_ground", scale=0.55, dur=2.4)]),
        dict(id="rare", name="稀有掉落", anim="open",
             fx=[fx("chest_burst", 19, at="tip", dy=10, scale=0.6, look=purple),
                 fx("sparkle_twinkle", 21, at="tip", dy=-20, scale=0.6),
                 fx("loot_beam", 23, at="self_ground", scale=0.6, dur=2.6, look=purple)],
             screen=[{"screen": "flash", "frame": 19, "color": "#e8d0ff", "alpha": 0.35, "dur": 0.2}]),
        dict(id="mimic", name="寶箱怪咬人", anim="bite", fx=[fx("monster_bite", 15, scale=0.65), fx("hit_spark", 16, scale=0.45)]),
        dict(id="trap", name="毒氣陷阱", anim="shake",
             fx=[fx("stun_stars", 4, at="tip", dy=-20, scale=0.4, dur=0.8), fx("poison_cloud", 16, at="tip", dy=-20,
                                                                            scale=0.65, dur=1.6)]),
    ]
    return e


# ================================================================== crystal
def crystal():
    e = Ent("crystal", "魔法水晶", "水晶", "item", "飄在空中的魔法水晶，兩旁有碎片上下浮動，會爆發、結界和開傳送門。", 70, [4, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -70, -90, 30),
        ("wing_b", "pelvis", 0, -70, 0, 30),
        ("wing_f", "pelvis", 0, -70, 180, 26),
        ("sword", "pelvis", 0, -104, -90, 4),
    ], {"main": ("水晶", "#7fb8ff"), "light": ("亮面", "#dff2ff"), "dark": ("暗面", "#4a7ad6")})
    e.part("pelvis", "poly", "main", 4, pts=[(0, -102), (14, -78), (10, -52), (0, -42), (-10, -52), (-14, -78)])
    e.part("pelvis", "poly", "light", 5, outline=0, pts=[(0, -100), (-12, -78), (-4, -74), (0, -95)])
    e.part("pelvis", "poly", "dark", 5, outline=0, pts=[(0, -45), (8, -53), (12, -77), (4, -72)])
    e.part("wing_b", "poly", "light", 6, pts=[(25, -70), (30, -79), (35, -70), (30, -61)])
    e.part("wing_f", "poly", "main", 6, pts=[(-22, -70), (-26, -77), (-30, -70), (-26, -63)])
    e.anim("idle", "飄浮", 48, 24, [
        e.key(0), e.key(0.25, (0, -3), wing_b=-12, wing_f=168), e.key(0.5, (0, -5), wing_b=0, wing_f=180),
        e.key(0.75, (0, -3), wing_b=12, wing_f=192), e.key(1)], loop=True)
    e.anim("pulse", "共鳴發光", 36, 30, [
        e.key(0), e.key(0.3, (0, -10), wing_b=-24, wing_f=204),
        e.key(0.45, (0, -4), "out", wing_b=10, wing_f=170),
        e.key(0.65, (0, -6), wing_b=-10, wing_f=190), e.key(0.85, (0, -4), wing_b=6, wing_f=174), e.key(1)])
    blue = {"hue": 175, "sat": 1.0, "light": 1.1}
    SKILLS["crystal"] = [
        dict(id="burst", name="水晶爆發", anim="pulse", fx=[fx("holy_burst", 16, at="self", scale=0.7, look=blue)],
             screen=[{"screen": "flash", "frame": 16, "color": "#d8f0ff", "alpha": 0.3, "dur": 0.2}]),
        dict(id="shards", name="結晶飛彈", anim="pulse",
             fx=[fx("magic_missile", f, at="tip", scale=0.36, look={"hue": -40, "sat": 0.9, "light": 1.15},
                    travel={"to": "target", "speed": 720, "dy": d, "arc": a}, hit=fx("ice_shatter", 0, scale=0.45))
                 for f, d, a in ((14, -10, 40), (18, 10, -30), (22, 0, 60))]),
        dict(id="barrier", name="水晶結界", anim="pulse", fx=[fx("shield_bubble", 16, at="self", scale=0.8, dur=2.5)]),
        dict(id="portal", name="開啟傳送門", anim="pulse", fx=[fx("portal_loop", 16, scale=0.6, dur=2.5)]),
    ]
    return e


# ================================================================== scene
def scene():
    e = Ent("scene", "場景環境", "場景", "scene", "看不見的場景控制器，用來播放天氣和地形特效。", 60, [0, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -60, -90, 10),
        ("sword", "pelvis", 0, -60, 0, 1),
    ], {})
    e.anim("idle", "待機", 30, 24, [e.key(0), e.key(1)], loop=True)
    e.anim("cast", "播放", 90, 30, [e.key(0), e.key(1)])
    mid = dict(at="target_ground", dx=-115)
    SKILLS["scene"] = [
        dict(id="rain", name="下雨", anim="cast", fx=[fx("rain_splash", 0, dy=-110, scale=1.2, dur=3.0, **mid)]),
        dict(id="snow", name="下雪", anim="cast", fx=[fx("snowfall", 0, dy=-110, scale=1.2, dur=3.0, **mid)]),
        dict(id="fireflies", name="螢火蟲之夜", anim="cast", fx=[fx("fireflies", 0, dy=-90, scale=1.1, dur=3.0, **mid)]),
        dict(id="storm", name="雷雨", anim="cast",
             fx=[fx("thunder_cloud", 0, at="target_ground", dy=-150, scale=0.75, dur=2.8),
                 fx("rain_splash", 0, dy=-110, scale=1.2, dur=2.8, **mid),
                 fx("lightning_strike", 24, at="target_ground", scale=0.75),
                 fx("lightning_strike", 60, at="target_ground", dx=-60, scale=0.6)],
             screen=[{"screen": "flash", "frame": 24, "color": "#eef4ff", "alpha": 0.5, "dur": 0.15},
                     {"screen": "flash", "frame": 60, "color": "#eef4ff", "alpha": 0.4, "dur": 0.12}]),
        dict(id="lava", name="熔岩地帶", anim="cast", fx=[fx("lava_pool", 0, at="target_ground", dy=-10, scale=0.8, dur=3.0)]),
        dict(id="sakura", name="櫻吹雪", anim="cast", fx=[fx("sakura_storm", 0, dy=-110, scale=1.1, dur=3.0, **mid)]),
        dict(id="coins", name="金幣雨", anim="cast", fx=[fx("coin_rain", 0, dy=-130, scale=0.9, **mid)]),
        dict(id="geyser", name="間歇泉", anim="cast", fx=[fx("water_geyser", 6, at="target_ground", scale=0.8)],
             screen=[{"screen": "shake", "frame": 8, "power": 4, "dur": 0.5}]),
        dict(id="timestop", name="時間停止", anim="cast",
             fx=[fx("time_stop", 0, dy=-90, scale=1.1, dur=2.6, **mid)],
             screen=[{"screen": "slow", "frame": 4, "factor": 0.4, "dur": 1.2}]),
    ]
    return e


from monsters_more import MAKERS as _MORE  # noqa: E402

for _mk in (slime, bat, golem, dragon, fairy, fox, turret, totem, chest, crystal, scene, *_MORE):
    ENTS.append(_mk())
from monsters_more import HOOKS as _HOOKS  # noqa: E402
for _h in _HOOKS:
    _h()

RIGS = {e.id: Rig(e.doc()) for e in ENTS}


def entries():
    return [{"id": e.id, "name": e.short, "group": e.group, "rig": f"rigs/{e.id}.json", "tip": e.tip,
             "skills": SKILLS[e.id]} for e in ENTS]
