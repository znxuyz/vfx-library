REG = {}


def fx(eid, name, cat, frames=32, fps=30, loop=False, w=256, h=None, seed=1,
       tags=(), blend="normal", anchor=(0.5, 0.5), desc="", ss=2, glam=None):
    """Register an effect. fn(ctx, t, state) -> premultiplied RGBA float layer."""
    def deco(fn):
        REG[eid] = dict(fn=fn, name=name, cat=cat, frames=frames, fps=fps, loop=loop,
                        w=w, h=h or w, seed=seed, tags=tags, blend=blend,
                        anchor=anchor, desc=desc, ss=ss, glam=glam)
        return fn
    return deco
