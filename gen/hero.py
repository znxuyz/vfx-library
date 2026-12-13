"""The demo character "hero" (小劍士): bones, parts and animations.

Poses are authored in world angles (y down, degrees, clockwise positive:
0 = facing front/right, -90 = up, 90 = down, 180 = back) and stored as
angles relative to the parent bone.
"""
import os

from rig import Rig, rel_pose

BONES = [  # name, parent, x, y (in parent space), rest angle (relative), length
    ("root", None, 0, 0, 0, 0),
    ("pelvis", "root", 0, -58, -90, 10),
    ("chest", "pelvis", 10, 0, 0, 26),
    ("head", "chest", 26, 0, 0, 30),
    ("arm_b_up", "chest", 22, -2, 180, 18),
    ("arm_b_lo", "arm_b_up", 18, 0, 0, 16),
    ("thigh_b", "pelvis", 0, -3, 180, 28),
    ("shin_b", "thigh_b", 28, 0, 0, 28),
    ("thigh_f", "pelvis", 0, 3, 180, 28),
    ("shin_f", "thigh_f", 28, 0, 0, 28),
    ("arm_f_up", "chest", 22, 2, 180, 18),
    ("arm_f_lo", "arm_f_up", 18, 0, 0, 16),
    ("sword", "arm_f_lo", 17, 0, 0, 68),
]

SKIN, HAIR, TUNIC, TUNIC_D = "#ffd9b8", "#3a2a5a", "#3b6fd6", "#2f58ad"
PANTS, PANTS_D, BOOT, SCARF = "#2b2f4a", "#22263c", "#6a3f2a", "#ff6a5a"

PARTS = [
    # back limbs
    dict(bone="arm_b_up", shape="capsule", a=[0, 0], b=[18, 0], r=5, fill=TUNIC_D, z=1),
    dict(bone="arm_b_lo", shape="capsule", a=[0, 0], b=[15, 0], r=4.5, fill=TUNIC_D, z=2),
    dict(bone="arm_b_lo", shape="circle", at=[17, 0], r=5, fill=SKIN, z=3),
    dict(bone="thigh_b", shape="capsule", a=[0, 0], b=[28, 0], r=6.5, fill=PANTS_D, z=4),
    dict(bone="shin_b", shape="capsule", a=[0, 0], b=[24, 0], r=5.5, fill=PANTS_D, z=5),
    dict(bone="shin_b", shape="capsule", a=[25, 0], b=[27, -9], r=5, fill=BOOT, z=6),
    # body
    dict(bone="chest", shape="poly", pts=[[22, 6], [24, -14], [16, -26], [10, -22], [16, -6]], fill=SCARF, z=7),
    dict(bone="pelvis", shape="poly", pts=[[-4, -13], [-4, 14], [10, 15], [12, -14]], fill=TUNIC_D, z=8),
    dict(bone="chest", shape="capsule", a=[-6, 0], b=[18, 0], r=13, fill=TUNIC, z=9),
    dict(bone="chest", shape="capsule", a=[-8, -11], b=[-8, 11], r=2.5, fill="#ffcf3a", z=10),
    # front leg
    dict(bone="thigh_f", shape="capsule", a=[0, 0], b=[28, 0], r=6.5, fill=PANTS, z=11),
    dict(bone="shin_f", shape="capsule", a=[0, 0], b=[24, 0], r=5.5, fill=PANTS, z=12),
    dict(bone="shin_f", shape="capsule", a=[25, 0], b=[27, -9], r=5, fill=BOOT, z=13),
    # head
    dict(bone="chest", shape="capsule", a=[18, 0], b=[24, 0], r=8, fill=SCARF, z=14),
    dict(bone="head", shape="circle", at=[20, 0], r=24, fill=SKIN, z=15),
    dict(bone="head", shape="poly", pts=[[8, -25], [24, -29], [40, -24], [48, -10], [47, 6], [41, 18], [33, 25],
                                          [30, 15], [27, 23], [26, 9], [20, 13], [21, -4], [12, -6], [6, -16]],
         fill=HAIR, z=16),
    dict(bone="head", shape="ellipse", at=[17, 14], rx=3.8, ry=6, fill="#1b1730", outline=0, z=17),
    dict(bone="head", shape="circle", at=[20, 15], r=1.6, fill="#ffffff", outline=0, z=18),
    dict(bone="head", shape="capsule", a=[5, 18], b=[5, 21], r=0.9, fill="#1b1730", outline=0, z=18),
    dict(bone="head", shape="ellipse", at=[9, 13], rx=4, ry=2.2, fill="#ffaaa0", outline=0, z=18),
    # sword (in the front hand)
    dict(bone="sword", shape="capsule", a=[-9, 0], b=[5, 0], r=2.6, fill="#6a3a2a", z=19),
    dict(bone="sword", shape="poly", pts=[[9, -4.2], [56, -4], [69, 0], [56, 4], [9, 4.2]], fill="#e8f4ff", z=20),
    dict(bone="sword", shape="poly", pts=[[12, -0.6], [58, -0.6], [66, 0], [58, 0.6], [12, 0.6]], fill="#9fc4e8",
         outline=0, z=21),
    dict(bone="sword", shape="capsule", a=[6, -8], b=[6, 8], r=2.6, fill="#ffcf3a", z=22),
    # front arm over the grip
    dict(bone="arm_f_up", shape="capsule", a=[0, 0], b=[18, 0], r=5, fill=TUNIC, z=23),
    dict(bone="arm_f_lo", shape="capsule", a=[0, 0], b=[15, 0], r=4.5, fill=TUNIC, z=24),
    dict(bone="arm_f_lo", shape="circle", at=[17, 0], r=5.5, fill=SKIN, z=25),
]

# world-angle poses ---------------------------------------------------------
READY = dict(root=0, pelvis=-90, chest=-88, head=-90, arm_b_up=110, arm_b_lo=70, thigh_b=100, shin_b=95,
             thigh_f=78, shin_f=92, arm_f_up=60, arm_f_lo=-10, sword=-45)


def W(**kw):
    p = dict(READY)
    p.update(kw)
    return p


BN = [dict(name=n, parent=p, x=x, y=y, angle=a, length=L) for n, p, x, y, a, L in BONES]


def key(t, world, root=(0, 0), e="inout"):
    return {"t": t, "pose": rel_pose(BN, world), "root": list(root), "ease": e}


COMBO_N = 48
IDLE = {
    "frames": 32, "fps": 24, "loop": True,
    "keys": [key(0.0, READY, (0, 0)),
             key(0.5, W(chest=-91, head=-93, arm_f_up=64, arm_f_lo=-6, sword=-42, arm_b_up=114, thigh_f=80,
                        thigh_b=98, shin_f=95, shin_b=99), (0, 2)),
             key(1.0, READY, (0, 0))],
}
STRIKE_A = W(chest=-78, head=-84, arm_f_up=15, arm_f_lo=5, sword=25, arm_b_up=140, arm_b_lo=120,
             thigh_f=58, shin_f=88, thigh_b=112, shin_b=118)
STRIKE_B = W(chest=-96, head=-98, arm_f_up=-62, arm_f_lo=-72, sword=-84, arm_b_up=120, arm_b_lo=90,
             thigh_f=70, shin_f=96, thigh_b=108, shin_b=112)
SLAM = W(chest=-66, head=-72, arm_f_up=28, arm_f_lo=38, sword=46, arm_b_up=150, arm_b_lo=150,
         pelvis=-84, thigh_f=40, shin_f=100, thigh_b=128, shin_b=96)
COMBO = {
    "frames": COMBO_N, "fps": 30, "loop": False,
    "keys": [
        key(0.00, READY),
        key(0.10, W(chest=-96, head=-94, arm_f_up=-125, arm_f_lo=-150, sword=-150, arm_b_up=95, thigh_f=72,
                    thigh_b=104), (-4, 0)),
        key(0.20, STRIKE_A, (14, 0), "out"),
        key(0.28, W(chest=-84, head=-86, arm_f_up=100, arm_f_lo=125, sword=150, arm_b_up=120, thigh_f=64,
                    shin_f=90, thigh_b=110, shin_b=112), (16, 0)),
        key(0.38, STRIKE_B, (24, -6), "out"),
        key(0.46, W(chest=-94, head=-96, arm_f_up=-80, arm_f_lo=-95, sword=-110), (24, 0)),
        key(0.56, W(chest=-102, head=-100, arm_f_up=-112, arm_f_lo=-135, sword=-162, arm_b_up=80, arm_b_lo=40,
                    thigh_f=35, shin_f=105, thigh_b=125, shin_b=150), (30, -38)),
        key(0.64, SLAM, (40, 6), "out"),
        key(0.80, SLAM, (40, 6), "linear"),
        key(1.00, READY, (0, 0)),
    ],
    "events": [  # the fx sheets below share this rig's frame and anchor
        {"fx": "sword_slash_a", "t": 0.10, "frame": 5},
        {"fx": "sword_slash_b", "t": 0.28, "frame": 13},
        {"fx": "sword_slash_c", "t": 0.56, "frame": 26},
    ],
}
LUNGE = W(chest=-70, head=-76, arm_f_up=160, arm_f_lo=175, sword=172, arm_b_up=20, arm_b_lo=-10,
          pelvis=-82, thigh_f=40, shin_f=95, thigh_b=140, shin_b=150)
DASH = {
    "frames": 28, "fps": 30, "loop": False,
    "keys": [key(0.0, READY, (-120, 0)),
             key(0.14, W(chest=-80, head=-84, sword=-20, thigh_f=60, thigh_b=110, shin_b=130), (-128, 4)),
             key(0.45, LUNGE, (110, 2), "out"),
             key(0.7, LUNGE, (112, 2), "linear"),
             key(1.0, READY, (110, 0))],
}

HERO = {
    "format": "vfx-rig/1",
    "id": "hero",
    "name": "小劍士",
    "description": "Q 版側面小劍士，面向右邊，右手拿劍。骨架 13 根骨頭，附待機、劍技三連擊和衝刺三段動作。",
    "units": "px, y down, degrees clockwise",
    "frame": {"width": 320, "height": 256, "anchor": [0.4, 0.92]},
    "outline": 2.5,
    "outlineColor": "#1b1730",
    "bones": BN,
    "parts": PARTS,
    "anims": {"idle": IDLE, "combo3": COMBO, "dash": DASH},
}

hero = Rig(HERO)


def export(root):
    hero.export(os.path.join(root, "library", "rigs", "hero.json"))
