"""Character classes (職業): five more rigged characters that share the hero's
skeleton, a shared set of casting animations, and the skill table that ties
library effects to each class (library/classes.json).

Every class uses the same 13 bones, so any animation works on any class.
The bone "sword" is the held-item bone (sword, staff, dagger, bow, talisman).
"""
import json
import os

from rig import Rig, rel_pose
from hero import BN, HERO, READY as HERO_READY, key

OUT = "#1b1730"
SKIN = "#ffd9b8"


# ------------------------------------------------------------------ bodies
def body(p, robe=False, hair=True):
    """Shared body parts. p = palette dict: hair, main, dark, legs, legs_d, boot, accent, belt."""
    parts = [
        dict(bone="arm_b_up", shape="capsule", a=[0, 0], b=[18, 0], r=5, fill=p["dark"], z=1),
        dict(bone="arm_b_lo", shape="capsule", a=[0, 0], b=[15, 0], r=4.5, fill=p["dark"], z=2),
        dict(bone="arm_b_lo", shape="circle", at=[17, 0], r=5, fill=SKIN, z=3),
        dict(bone="thigh_b", shape="capsule", a=[0, 0], b=[28, 0], r=6.5, fill=p["legs_d"], z=4),
        dict(bone="shin_b", shape="capsule", a=[0, 0], b=[24, 0], r=5.5, fill=p["legs_d"], z=5),
        dict(bone="shin_b", shape="capsule", a=[25, 0], b=[27, -9], r=5, fill=p["boot"], z=6),
        dict(bone="chest", shape="poly", pts=[[22, 6], [24, -14], [16, -26], [10, -22], [16, -6]], fill=p["accent"],
             z=7),
        dict(bone="pelvis", shape="poly", pts=[[-4, -13], [-4, 14], [10, 15], [12, -14]], fill=p["dark"], z=8),
        dict(bone="chest", shape="capsule", a=[-6, 0], b=[18, 0], r=13, fill=p["main"], z=9),
        dict(bone="chest", shape="capsule", a=[-8, -11], b=[-8, 11], r=2.5, fill=p["belt"], z=10),
        dict(bone="thigh_f", shape="capsule", a=[0, 0], b=[28, 0], r=6.5, fill=p["legs"], z=11),
        dict(bone="shin_f", shape="capsule", a=[0, 0], b=[24, 0], r=5.5, fill=p["legs"], z=12),
        dict(bone="shin_f", shape="capsule", a=[25, 0], b=[27, -9], r=5, fill=p["boot"], z=13),
        dict(bone="chest", shape="capsule", a=[18, 0], b=[24, 0], r=8, fill=p["accent"], z=14),
        dict(bone="head", shape="circle", at=[20, 0], r=24, fill=SKIN, z=15),
        dict(bone="head", shape="ellipse", at=[17, 14], rx=3.8, ry=6, fill=OUT, outline=0, z=17),
        dict(bone="head", shape="circle", at=[20, 15], r=1.6, fill="#ffffff", outline=0, z=18),
        dict(bone="head", shape="capsule", a=[5, 18], b=[5, 21], r=0.9, fill=OUT, outline=0, z=18),
        dict(bone="head", shape="ellipse", at=[9, 13], rx=4, ry=2.2, fill="#ffaaa0", outline=0, z=18),
        dict(bone="arm_f_up", shape="capsule", a=[0, 0], b=[18, 0], r=5, fill=p["main"], z=23),
        dict(bone="arm_f_lo", shape="capsule", a=[0, 0], b=[15, 0], r=4.5, fill=p["main"], z=24),
        dict(bone="arm_f_lo", shape="circle", at=[17, 0], r=5.5, fill=SKIN, z=25),
    ]
    if hair:
        parts.append(dict(bone="head", shape="poly",
                          pts=[[8, -25], [24, -29], [40, -24], [48, -10], [47, 6], [41, 18], [33, 25], [30, 15],
                               [27, 23], [26, 9], [20, 13], [21, -4], [12, -6], [6, -16]], fill=p["hair"], z=16))
    if robe:  # long skirt hanging from the waist, drawn over the thighs
        parts.append(dict(bone="pelvis", shape="poly",
                          pts=[[2, -15], [2, 15], [-34, 19], [-40, 12], [-40, -16], [-34, -19]], fill=p["main"],
                          z=13.5))
        parts.append(dict(bone="pelvis", shape="poly", outline=0,
                          pts=[[-34, -17], [-34, 17], [-39, 11], [-39, -15]], fill=p["trim"], z=13.6))
    return parts


def staff(wood, top):
    return [
        dict(bone="sword", shape="capsule", a=[-36, 0], b=[54, 0], r=3, fill=wood, z=19),
        dict(bone="sword", shape="circle", at=[62, 0], r=8, fill=top, z=20),
        dict(bone="sword", shape="circle", at=[64, -3], r=2.4, fill="#ffffff", outline=0, z=21),
        dict(bone="sword", shape="capsule", a=[52, -6], b=[52, 6], r=2.2, fill="#ffcf3a", z=21),
    ]


def holy_staff():
    return [
        dict(bone="sword", shape="capsule", a=[-36, 0], b=[66, 0], r=3, fill="#f3dfa0", z=19),
        dict(bone="sword", shape="capsule", a=[52, -10], b=[52, 10], r=2.8, fill="#ffcf3a", z=20),
        dict(bone="sword", shape="circle", at=[52, 0], r=4, fill="#5fb8ff", z=21),
    ]


def dagger():
    return [
        dict(bone="sword", shape="capsule", a=[-7, 0], b=[3, 0], r=2.4, fill="#3a2a3a", z=19),
        dict(bone="sword", shape="poly", pts=[[6, -3.6], [30, -2.6], [40, 0], [30, 2.6], [6, 3.6]], fill="#dfe8f6",
             z=20),
        dict(bone="sword", shape="capsule", a=[5, -6], b=[5, 6], r=2, fill="#b38cff", z=21),
    ]


def bow():
    pts = []
    for i in range(9):
        x = -40 + 80 * i / 8
        pts.append([x, 11 * (1 - (x / 40) ** 2)])
    parts = [dict(bone="sword", shape="capsule", a=[-40, 0], b=[40, 0], r=0.7, fill="#f4ecd8", outline=0, z=19)]
    for a, b in zip(pts, pts[1:]):
        parts.append(dict(bone="sword", shape="capsule", a=a, b=b, r=2.6, fill="#8a5a32", z=19.5))
    parts.append(dict(bone="sword", shape="capsule", a=[-5, 11], b=[5, 11], r=3.4, fill="#4a3424", z=20))
    return parts


def talisman():
    return [
        dict(bone="sword", shape="poly", pts=[[4, -6.5], [32, -6.5], [32, 6.5], [4, 6.5]], fill="#ffe27a", z=19),
        dict(bone="sword", shape="capsule", a=[10, 0], b=[27, 0], r=1.3, fill="#e0342a", outline=0, z=20),
        dict(bone="sword", shape="capsule", a=[13, -3], b=[13, 3], r=1.1, fill="#e0342a", outline=0, z=20),
        dict(bone="sword", shape="capsule", a=[20, -3], b=[20, 3], r=1.1, fill="#e0342a", outline=0, z=20),
    ]


def wizard_hat(c, band):
    return [
        dict(bone="head", shape="poly", pts=[[38, -24], [40, 22], [78, -30], [64, -16]], fill=c, z=16.5),
        dict(bone="head", shape="capsule", a=[37, -33], b=[37, 31], r=4.5, fill=c, z=16.6),
        dict(bone="head", shape="capsule", a=[42, -18], b=[42, 17], r=2.6, fill=band, outline=0, z=16.7),
    ]


def hood(c, mask):
    return [
        dict(bone="head", shape="poly",
             pts=[[6, -30], [26, -32], [44, -24], [50, -6], [48, 10], [42, 22], [34, 22], [30, 6], [20, 4],
                  [12, -8], [4, -20]], fill=c, z=16.5),
        dict(bone="head", shape="capsule", a=[7, 4], b=[7, 22], r=6.5, fill=mask, z=16.8),
    ]


def ranger_cap(c, feather):
    return [
        dict(bone="head", shape="poly", pts=[[34, -28], [46, -8], [44, 24], [36, 30], [40, 4], [30, -18]], fill=c,
             z=16.5),
        dict(bone="head", shape="poly", pts=[[44, -12], [66, -30], [70, -24], [48, -4]], fill=feather, z=16.4),
    ]


def taoist_cap(c):
    return [
        dict(bone="head", shape="poly", pts=[[38, -20], [38, 18], [54, 15], [54, -17]], fill=c, z=16.5),
        dict(bone="head", shape="capsule", a=[38, -22], b=[38, 20], r=2.4, fill=c, z=16.6),
    ]


def halo():
    return [dict(bone="head", shape="ellipse", at=[54, -4], rx=15, ry=4, fill="#ffe27a", z=0.5)]


# ------------------------------------------------------------------ poses
def mk(base, **kw):
    p = dict(base)
    p.update(kw)
    return p


def anims_for(R, kind):
    """Shared animation set built on a class's ready pose R."""
    a = {}
    breathe = mk(R, chest=R["chest"] - 3, head=R["head"] - 3, arm_f_up=R["arm_f_up"] + 4,
                 arm_b_up=R["arm_b_up"] + 4, thigh_f=R["thigh_f"] + 2, thigh_b=R["thigh_b"] - 2,
                 shin_f=R["shin_f"] + 3, shin_b=R["shin_b"] + 4)
    a["idle"] = {"frames": 32, "fps": 24, "loop": True,
                 "keys": [key(0, R), key(0.5, breathe, (0, 2)), key(1, R)]}
    windup = mk(R, chest=-96, head=-95, arm_f_up=-150, arm_f_lo=-160, sword=-130, arm_b_up=55, arm_b_lo=5,
                thigh_f=70, thigh_b=108)
    release = mk(R, chest=-78, head=-82, arm_f_up=-10, arm_f_lo=-15, sword=-25, arm_b_up=150, arm_b_lo=130,
                 thigh_f=55, shin_f=88, thigh_b=115, shin_b=112)
    a["cast_forward"] = {"frames": 36, "fps": 30, "loop": False,
                         "keys": [key(0, R), key(0.25, windup, (-6, 0)), key(0.42, release, (10, 0), "out"),
                                  key(0.75, release, (10, 0), "linear"), key(1, R)]}
    crouch = mk(R, chest=-84, head=-86, arm_f_up=40, arm_f_lo=0, sword=-60, thigh_f=68, shin_f=112, thigh_b=114,
                shin_b=120)
    raised = mk(R, chest=-96, head=-102, arm_f_up=-95, arm_f_lo=-92, sword=-92, arm_b_up=-70, arm_b_lo=-82,
                thigh_f=82, shin_f=88, thigh_b=98, shin_b=92)
    a["cast_up"] = {"frames": 40, "fps": 30, "loop": False,
                    "keys": [key(0, R), key(0.3, crouch, (0, 4)), key(0.48, raised, (0, -4), "out"),
                             key(0.78, raised, (0, -4), "linear"), key(1, R)]}
    high = mk(raised, sword=-105, arm_f_up=-105, arm_f_lo=-110)
    slam = mk(R, chest=-70, head=-74, pelvis=-86, arm_f_up=40, arm_f_lo=70, sword=86, arm_b_up=60, arm_b_lo=90,
              thigh_f=45, shin_f=100, thigh_b=125, shin_b=100)
    a["cast_ground"] = {"frames": 36, "fps": 30, "loop": False,
                        "keys": [key(0, R), key(0.3, high, (0, -6)), key(0.46, slam, (6, 6), "out"),
                                 key(0.78, slam, (6, 6), "linear"), key(1, R)]}
    gather = mk(R, chest=-92, head=-96, arm_f_up=20, arm_f_lo=-60, sword=-90, arm_b_up=30, arm_b_lo=-50)
    pulse = mk(gather, chest=-98, head=-106, arm_b_up=-40, arm_b_lo=-62)
    a["buff"] = {"frames": 40, "fps": 30, "loop": False,
                 "keys": [key(0, R), key(0.3, gather), key(0.45, pulse, (0, -6), "out"),
                          key(0.8, pulse, (0, -6), "linear"), key(1, R)]}
    sw = mk(R, chest=-96, head=-94, arm_f_up=-125, arm_f_lo=-150, sword=-150, arm_b_up=95, thigh_f=72,
            thigh_b=104)
    strike = mk(R, chest=-78, head=-84, arm_f_up=15, arm_f_lo=5, sword=25, arm_b_up=140, arm_b_lo=120,
                thigh_f=58, shin_f=88, thigh_b=112, shin_b=118)
    a["slash"] = {"frames": 24, "fps": 30, "loop": False,
                  "keys": [key(0, R), key(0.3, sw, (-4, 0)), key(0.55, strike, (14, 0), "out"),
                           key(0.8, strike, (14, 0), "linear"), key(1, R)]}
    if kind == "bow":
        aim = mk(R, chest=-90, head=-90, arm_f_up=-4, arm_f_lo=-4, sword=-90, arm_b_up=-6, arm_b_lo=-6,
                 thigh_f=66, shin_f=92, thigh_b=112, shin_b=104)
        draw = mk(aim, chest=-86, arm_b_up=-14, arm_b_lo=172)
        loose = mk(aim, chest=-88, arm_b_up=-28, arm_b_lo=190, arm_f_up=-8)
        a["shoot"] = {"frames": 36, "fps": 30, "loop": False,
                      "keys": [key(0, R), key(0.22, aim), key(0.45, draw, (-2, 0)), key(0.53, loose, (-6, 0), "out"),
                               key(0.8, loose, (-6, 0), "linear"), key(1, R)]}
    lunge = mk(R, chest=-70, head=-76, arm_f_up=160, arm_f_lo=175, sword=172, arm_b_up=20, arm_b_lo=-10,
               pelvis=-82, thigh_f=40, shin_f=95, thigh_b=140, shin_b=150)
    a["dash"] = {"frames": 28, "fps": 30, "loop": False,
                 "keys": [key(0.0, R, (-120, 0)),
                          key(0.14, mk(R, chest=-80, head=-84, thigh_f=60, thigh_b=110, shin_b=130), (-128, 4)),
                          key(0.45, lunge, (110, 2), "out"), key(0.7, lunge, (112, 2), "linear"),
                          key(1.0, R, (110, 0))]}
    return a


BASE = dict(root=0, pelvis=-90, chest=-88, head=-90, arm_b_up=110, arm_b_lo=70, thigh_b=100, shin_b=95,
            thigh_f=78, shin_f=92)
STAFF_READY = mk(BASE, arm_f_up=75, arm_f_lo=-30, sword=-95)
DAGGER_READY = mk(BASE, chest=-82, head=-86, arm_f_up=70, arm_f_lo=15, sword=5, thigh_f=68, shin_f=104,
                  thigh_b=112, shin_b=104)
BOW_READY = mk(BASE, arm_f_up=82, arm_f_lo=62, sword=-80)
TALISMAN_READY = mk(BASE, arm_f_up=40, arm_f_lo=-40, sword=-70)


# ------------------------------------------------------------------ classes
def rig_doc(cid, name, desc, parts, R, kind, palette):
    return {
        "format": "vfx-rig/1", "id": cid, "name": name, "description": desc,
        "units": "px, y down, degrees clockwise",
        "frame": {"width": 320, "height": 256, "anchor": [0.4, 0.92]},
        "outline": 2.5, "outlineColor": OUT,
        "palette": palette,
        "bones": BN, "parts": sorted(parts, key=lambda p: p["z"]), "anims": anims_for(R, kind),
    }


PAL = {
    "mage": dict(hair="#f2c46a", main="#7a4fd6", dark="#5d3aa8", legs="#2b2f4a", legs_d="#22263c", boot="#5a3a2a",
                 accent="#ffcf3a", belt="#ffcf3a", trim="#ffcf3a", hat="#5d3aa8"),
    "priest": dict(hair="#8a5a3a", main="#f4efe2", dark="#d9d0bc", legs="#c9bfa8", legs_d="#b3a990",
                   boot="#8a6a4a", accent="#5fb8ff", belt="#ffcf3a", trim="#ffcf3a"),
    "rogue": dict(hair="#2a2238", main="#3a3550", dark="#2a2640", legs="#2a2640", legs_d="#201d30",
                  boot="#1b1724", accent="#9b5cff", belt="#9b5cff", trim="#9b5cff", hood="#2a2640"),
    "archer": dict(hair="#c2652e", main="#3f9b5a", dark="#2f7a46", legs="#5a4630", legs_d="#463624",
                   boot="#6a3f2a", accent="#f4d27a", belt="#8a5a32", trim="#f4d27a", cap="#2f7a46"),
    "taoist": dict(hair="#1b1724", main="#e8f0ff", dark="#c8d4ee", legs="#3a5fa0", legs_d="#2e4c82",
                   boot="#1b1724", accent="#3a5fa0", belt="#3a5fa0", trim="#3a5fa0", cap="#1b1724"),
}
PAL_LABELS = dict(hair="頭髮", main="衣服", dark="衣服暗面", legs="褲子", legs_d="褲子暗面", boot="鞋子",
                  accent="點綴色", belt="腰帶", trim="衣襬", hat="帽子", hood="兜帽", cap="帽子")

CLASS_DEFS = [
    ("mage", "小法師", "紫色長袍、尖帽子、拿水晶法杖，擅長火、冰、雷和法陣。",
     body(PAL["mage"], robe=True) + wizard_hat(PAL["mage"]["hat"], "#ffcf3a") + staff("#8a5a3a", "#7fe0ff"),
     STAFF_READY, "staff", [62, 0]),
    ("priest", "小牧師", "白色長袍、頭上有光環、拿十字杖，負責治療、護盾和聖光。",
     body(PAL["priest"], robe=True) + halo() + holy_staff(), STAFF_READY, "staff", [58, 0]),
    ("rogue", "小刺客", "深紫兜帽、蒙面、拿短刀，擅長暗影、毒和快速衝刺。",
     body(PAL["rogue"], hair=False) + hood(PAL["rogue"]["hood"], "#2a2238") + dagger(), DAGGER_READY, "dagger",
     [38, 0]),
    ("archer", "小弓手", "綠色獵裝、羽毛帽、拿長弓，用各種屬性的箭攻擊遠方。",
     body(PAL["archer"]) + ranger_cap(PAL["archer"]["cap"], "#ff6a5a") + bow(), BOW_READY, "bow", [0, 0]),
    ("taoist", "小道士", "淺藍道袍、黑色道冠、手拿符咒，擅長符咒、水墨和東方法陣。",
     body(PAL["taoist"], robe=True) + taoist_cap(PAL["taoist"]["cap"]) + talisman(), TALISMAN_READY, "talisman",
     [30, 0]),
]

RIGS = {}
TIPS = {"hero": [66, 0]}
for cid, nm, desc, parts, R, kind, tip in CLASS_DEFS:
    RIGS[cid] = Rig(rig_doc(cid, nm, desc, parts, R, kind,
                            {k: {"label": PAL_LABELS.get(k, k), "color": v} for k, v in PAL[cid].items()}))
    TIPS[cid] = tip

# the hero gets the shared casting set too (its own combo3 and dash stay)
for k, v in anims_for(HERO_READY, "sword").items():
    if k not in ("idle", "dash"):
        HERO["anims"].setdefault(k, v)
HERO.setdefault("palette", {
    "hair": {"label": "頭髮", "color": "#3a2a5a"}, "main": {"label": "衣服", "color": "#3b6fd6"},
    "dark": {"label": "衣服暗面", "color": "#2f58ad"}, "legs": {"label": "褲子", "color": "#2b2f4a"},
    "legs_d": {"label": "褲子暗面", "color": "#22263c"}, "boot": {"label": "鞋子", "color": "#6a3f2a"},
    "accent": {"label": "圍巾", "color": "#ff6a5a"}})


# ------------------------------------------------------------------ skills
def fx(eid, frame, at="target", dx=0, dy=0, scale=0.8, **kw):
    d = {"fx": eid, "frame": frame, "at": at, "dx": dx, "dy": dy, "scale": scale}
    d.update(kw)
    return d


F_FWD, F_UP, F_GND, F_BUFF, F_SLASH, F_SHOOT = 15, 19, 16, 17, 10, 19

SKILLS = {
    "hero": [
        dict(id="combo3", name="劍技三連擊", anim="combo3", fx=[]),
        dict(id="wind_blade", name="風刃三連", anim="slash", fx=[fx("wind_slash", F_SLASH, dx=-60, scale=0.8)]),
        dict(id="cross_cut", name="十字斬", anim="slash",
             fx=[fx("hit_slash_x", F_SLASH + 2, dx=-80, scale=1.0), fx("hit_spark", F_SLASH + 4, dx=-80, scale=0.75)]),
        dict(id="bamboo", name="竹葉斬", anim="slash", fx=[fx("bamboo_slash", F_SLASH, dx=-50, scale=0.7)]),
        dict(id="quake", name="大地重擊", anim="cast_ground",
             fx=[fx("ground_crack", F_GND, at="tip_ground", dx=45, dy=-10, scale=0.8, scaleY=0.5),
                 fx("rock_burst", F_GND + 2, at="tip_ground", dx=45, dy=-40, scale=0.7),
                 fx("dust_ring", F_GND, at="tip_ground", dx=45, dy=-30, scale=0.8)]),
        dict(id="dash", name="衝刺", anim="dash", afterimages=3,
             fx=[fx("dust_ring", 4, at="self_ground", dy=-30, scale=0.6)]),
    ],
    "mage": [
        dict(id="fireball", name="火球術", anim="cast_forward",
             fx=[fx("fireball", F_FWD, at="tip", scale=0.55, travel={"to": "target", "speed": 520},
                    hit=fx("fire_burst", 0, scale=0.75))]),
        dict(id="frost_nova", name="冰霜新星", anim="cast_ground",
             fx=[fx("frost_nova", F_GND, at="self", scale=1.1), fx("ice_shatter", F_GND + 6, at="target", scale=0.7)]),
        dict(id="thunder", name="落雷", anim="cast_up",
             fx=[fx("thunder_cloud", F_UP - 6, at="target_ground", dy=-150, scale=0.7, dur=1.3),
                 fx("lightning_strike", F_UP + 6, at="target_ground", scale=0.75)]),
        dict(id="meteor", name="流星雨", anim="cast_up",
             fx=[fx("meteor_shower", F_UP, at="target_ground", dy=10, scale=0.9)]),
        dict(id="dragon", name="龍息", anim="cast_forward",
             fx=[fx("dragon_breath", F_FWD, at="tip", scale=0.85)]),
        dict(id="arcane", name="奧術飛彈", anim="cast_forward",
             fx=[fx("magic_missile", F_FWD, at="tip", scale=0.5, travel={"to": "target", "speed": 640},
                    hit=fx("explosion_arcane", 0, scale=0.7))]),
        dict(id="summon", name="占星召喚", anim="cast_up",
             fx=[fx("circle_astro", F_UP - 10, at="self_ground", dy=-4, scale=0.8, scaleY=0.42),
                 fx("summon_flash", F_UP + 8, at="target_ground", scale=0.75)]),
        dict(id="time_stop", name="時間暫停", anim="buff", fx=[fx("time_stop", F_BUFF, at="target", scale=0.9, dur=2.2)]),
    ],
    "priest": [
        dict(id="heal", name="治癒綻放", anim="buff", fx=[fx("heal_bloom", F_BUFF, at="self", scale=0.8)]),
        dict(id="heal_aura", name="治癒光環", anim="buff",
             fx=[fx("heal_aura", F_BUFF, at="self_ground", dy=8, scale=0.75, dur=2.5)]),
        dict(id="holy_pillar", name="聖光柱", anim="cast_up",
             fx=[fx("holy_pillar", F_UP, at="target_ground", scale=0.75)]),
        dict(id="holy_burst", name="聖光綻放", anim="cast_forward", fx=[fx("holy_burst", F_FWD + 3, at="target", scale=0.8)]),
        dict(id="shield", name="守護護盾", anim="buff", fx=[fx("shield_bubble", F_BUFF, at="self", scale=0.75, dur=2.5)]),
        dict(id="power_up", name="攻擊提升", anim="buff",
             fx=[fx("power_up", F_BUFF, at="self_ground", dy=8, scale=0.7, dur=2.2)]),
        dict(id="level_up", name="升級祝福", anim="cast_up", fx=[fx("level_up", F_UP, at="self_ground", dy=6, scale=0.7)]),
    ],
    "rogue": [
        dict(id="claw", name="暗影爪擊", anim="slash", fx=[fx("shadow_claw", F_SLASH + 1, dx=-40, scale=0.75)]),
        dict(id="thorns", name="暗影荊棘", anim="cast_ground", fx=[fx("dark_burst", F_GND + 2, at="target", scale=0.8)]),
        dict(id="vortex", name="虛空漩渦", anim="cast_forward",
             fx=[fx("void_vortex", F_FWD + 2, at="target", scale=0.8, dur=2.0)]),
        dict(id="poison", name="毒霧", anim="cast_forward", fx=[fx("poison_cloud", F_FWD + 2, at="target", scale=0.85, dur=2.2)]),
        dict(id="reap", name="靈魂收割", anim="slash",
             fx=[fx("hit_spark", F_SLASH + 3, dx=-60, scale=0.6), fx("soul_rise", F_SLASH + 6, at="target_ground", scale=0.7)]),
        dict(id="shadow_step", name="影步", anim="dash", afterimages=3,
             fx=[fx("smoke_puff", 3, at="self", scale=0.6), fx("smoke_puff", 14, at="self", scale=0.5)]),
    ],
    "archer": [
        dict(id="frost_arrow", name="冰晶箭", anim="shoot",
             fx=[fx("frost_arrow", F_SHOOT, at="tip", scale=0.55, travel={"to": "target", "speed": 900},
                    hit=fx("ice_shatter", 0, scale=0.7))]),
        dict(id="comet", name="火焰彗星", anim="shoot",
             fx=[fx("comet_fire", F_SHOOT, at="tip", scale=0.6, travel={"to": "target", "speed": 760},
                    hit=fx("explosion_big", 0, scale=0.55))]),
        dict(id="thunder_arrow", name="雷光箭", anim="shoot",
             fx=[fx("frost_arrow", F_SHOOT, at="tip", scale=0.55, look={"hue": -150, "sat": 1.3, "light": 1.1},
                    travel={"to": "target", "speed": 1000}, hit=fx("lightning_burst", 0, scale=0.7))]),
        dict(id="gale", name="龍捲之矢", anim="shoot",
             fx=[fx("magic_missile", F_SHOOT, at="tip", scale=0.45, look={"hue": 70, "sat": 0.9, "light": 1.05},
                    travel={"to": "target", "speed": 800},
                    hit=fx("tornado", 0, at="target_ground", scale=0.6, dur=1.8))]),
        dict(id="leaf", name="落葉旋風", anim="buff",
             fx=[fx("leaf_whirl", F_BUFF, at="self_ground", dy=8, scale=0.75, dur=2.2)]),
    ],
    "taoist": [
        dict(id="talisman", name="符咒燃燒", anim="cast_forward", fx=[fx("talisman_burn", F_FWD + 2, at="target", scale=0.7)]),
        dict(id="ink", name="水墨斬", anim="slash", fx=[fx("ink_slash", F_SLASH + 1, dx=-50, scale=0.65)]),
        dict(id="sakura", name="櫻花旋風", anim="buff", fx=[fx("sakura_storm", F_BUFF, at="self", scale=0.85, dur=2.4)]),
        dict(id="ganzhi", name="干支法陣", anim="cast_ground",
             fx=[fx("circle_ganzhi", F_GND - 4, at="self_ground", dy=-4, scale=0.8, scaleY=0.42),
                 fx("spirit_wisps", F_GND + 4, at="target", scale=0.7, dur=1.8)]),
        dict(id="iching", name="易經法陣", anim="cast_up",
             fx=[fx("circle_iching", F_UP - 6, at="target_ground", dy=-4, scale=0.8, scaleY=0.42),
                 fx("lightning_burst", F_UP + 12, at="target", scale=0.6)]),
        dict(id="clouds", name="祥雲護體", anim="buff",
             fx=[fx("auspicious_clouds", F_BUFF, at="self_ground", dy=-10, scale=0.8, dur=2.4)]),
    ],
}

from skills_more import EXTRA as _EXTRA  # noqa: E402

for _cid, _sk in _EXTRA.items():
    SKILLS[_cid].extend(_sk)

CLASS_LIST = [("hero", "劍士", "rigs/hero.json")] + [(c[0], {"mage": "法師", "priest": "牧師", "rogue": "刺客",
                                                             "archer": "弓手", "taoist": "道士"}[c[0]],
                                                     f"rigs/{c[0]}.json") for c in CLASS_DEFS]

POINTS_DOC = {
    "tip": "武器尖端（法杖頂、刀尖、弓、符咒），在特效出現那一格的位置",
    "tip_ground": "武器尖端正下方的地面",
    "self": "角色身體中央",
    "self_ground": "角色腳下",
    "target": "目標身體中央（預設在角色前方 230 像素）",
    "target_ground": "目標腳下",
}


def classes_doc():
    import monsters
    return {
        "format": "vfx-classes/1",
        "units": "rig px at scale 1; +x is the way the character faces",
        "target": {"dx": 230, "height": 60},
        "points": POINTS_DOC,
        "groups": monsters.GROUPS,
        "classes": [{"id": cid, "name": nm, "group": "class", "rig": f, "tip": TIPS[cid], "skills": SKILLS[cid]}
                    for cid, nm, f in CLASS_LIST] + monsters.entries(),
    }


def export(lib_dir):
    import monsters
    for cid, r in list(RIGS.items()) + list(monsters.RIGS.items()):
        r.export(os.path.join(lib_dir, "rigs", f"{cid}.json"))
    with open(os.path.join(lib_dir, "classes.json"), "w", encoding="utf8") as f:
        json.dump(classes_doc(), f, ensure_ascii=False, indent=1)
