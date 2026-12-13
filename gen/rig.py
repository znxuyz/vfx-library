"""Tiny 2D bone rig: data model, forward kinematics, keyframe sampling,
a PIL renderer and the JSON exporter (format "vfx-rig/1").

Coordinates are reference-frame pixels, y down, angles in degrees with
positive = clockwise on screen. A bone's local x axis runs along the bone;
its local y axis is the x axis turned +90 degrees. For a bone pointing up
(world -90) local +y faces the front (screen right); for a bone pointing
down (world 90) local +y faces the back.
"""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw

from core import hexc, rgba_from_pil

OUTLINE = "#1b1730"


class Rig:
    def __init__(self, data):
        self.d = data
        self.bones = data["bones"]
        self.by = {b["name"]: b for b in self.bones}
        self.anims = data["anims"]

    # ------------------------------------------------------------ sampling
    def sample(self, anim, t):
        """t in 0..1 along the animation -> (pose dict of relative angles, root (x, y))."""
        a = self.anims[anim]
        keys = a["keys"]
        if a.get("loop"):
            t = t % 1.0
        if t <= keys[0]["t"]:
            return self._key(keys[0])
        for k0, k1 in zip(keys, keys[1:]):
            if t <= k1["t"]:
                u = (t - k0["t"]) / max(k1["t"] - k0["t"], 1e-6)
                u = ease(u, k1.get("ease", "inout"))
                p0, r0 = self._key(k0)
                p1, r1 = self._key(k1)
                pose = {n: p0[n] + (p1[n] - p0[n]) * u for n in p0}
                return pose, (r0[0] + (r1[0] - r0[0]) * u, r0[1] + (r1[1] - r0[1]) * u)
        return self._key(keys[-1])

    def _key(self, k):
        pose = {b["name"]: b["angle"] for b in self.bones}
        pose.update(k.get("pose", {}))
        r = k.get("root", [0, 0])
        return pose, (r[0], r[1])

    # ------------------------------------------------------- kinematics
    def world(self, pose, root, origin):
        """-> {bone: (x, y, angle_deg)} in frame pixels."""
        out = {}
        for b in self.bones:
            a = pose.get(b["name"], b["angle"])
            if b["parent"] is None:
                out[b["name"]] = (origin[0] + root[0] + b["x"], origin[1] + root[1] + b["y"], a)
                continue
            px, py, pa = out[b["parent"]]
            r = math.radians(pa)
            ca, sa = math.cos(r), math.sin(r)
            x = px + b["x"] * ca - b["y"] * sa
            y = py + b["x"] * sa + b["y"] * ca
            out[b["name"]] = (x, y, pa + a)
        return out

    @staticmethod
    def point(w, bone, lx, ly):
        x, y, a = w[bone]
        r = math.radians(a)
        return (x + lx * math.cos(r) - ly * math.sin(r), y + lx * math.sin(r) + ly * math.cos(r))

    # --------------------------------------------------------- rendering
    def draw(self, size, ss, w, tint=None, alpha=1.0):
        """Draw the character into a premultiplied float layer (H*ss, W*ss)."""
        W, H = size[0] * ss, size[1] * ss
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        ol = self.d.get("outline", 2.5)
        oc = self.d.get("outlineColor", OUTLINE)

        def col(h):
            v = hexc(h)
            if tint is not None:
                v = v * (1 - tint[1]) + hexc(tint[0]) * tint[1]
            return tuple(int(round(min(1, x) * 255)) for x in v) + (255,)

        def P(p):
            return (p[0] * ss, p[1] * ss)

        for part in sorted(self.d["parts"], key=lambda p: p["z"]):
            b = part["bone"]
            fill = col(part["fill"])
            line = col(part.get("line", oc))
            o = part.get("outline", ol)
            s = part["shape"]
            if s == "capsule":
                a = P(self.point(w, b, *part["a"]))
                c = P(self.point(w, b, *part["b"]))
                for r, cc in ((part["r"] + o, line), (part["r"], fill)):
                    if r <= 0:
                        continue
                    rr = r * ss
                    d.line([a, c], fill=cc, width=max(1, int(round(rr * 2))))
                    for q in (a, c):
                        d.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], fill=cc)
            elif s == "circle" or s == "ellipse":
                q = P(self.point(w, b, *part["at"]))
                rx = part.get("rx", part.get("r"))
                ry = part.get("ry", part.get("r"))
                for k, cc in ((o, line), (0, fill)):
                    if k == o and o <= 0:
                        continue
                    ex, ey = (rx + k) * ss, (ry + k) * ss
                    d.ellipse([q[0] - ex, q[1] - ey, q[0] + ex, q[1] + ey], fill=cc)
            elif s == "poly":
                pts = [P(self.point(w, b, *p)) for p in part["pts"]]
                if o > 0:
                    rr = o * ss
                    d.polygon(pts, fill=line)
                    d.line(pts + [pts[0]], fill=line, width=max(1, int(round(rr * 2))), joint="curve")
                    for q in pts:
                        d.ellipse([q[0] - rr, q[1] - rr, q[0] + rr, q[1] + rr], fill=line)
                d.polygon(pts, fill=fill)
        lay = rgba_from_pil(im)
        if alpha < 1:
            lay = lay * alpha
        return lay

    def export(self, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf8") as f:
            json.dump(self.d, f, ensure_ascii=False, indent=1)


def ease(u, kind):
    u = min(1.0, max(0.0, u))
    if kind == "linear":
        return u
    if kind == "out":  # fast start: strikes
        return 1 - (1 - u) ** 3
    if kind == "in":
        return u ** 3
    if kind == "hold":
        return 0.0 if u < 1 else 1.0
    return u * u * (3 - 2 * u)


def rel_pose(rig_bones, world_angles):
    """Author poses in world angles; convert to angles relative to the parent
    (a bone whose parent is missing from world_angles is taken as relative to 0)."""
    by = {b["name"]: b for b in rig_bones}
    return {n: round(wa - world_angles.get(by[n]["parent"], 0.0), 2) for n, wa in world_angles.items()}
