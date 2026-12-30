#!/usr/bin/env python3
"""遺物特效相似度:拿 relic-audit.mjs 的差異圖(feat.json)兩兩比
   python3 relic-sim.py <feat.json> [--out sim.json] [--names relics.json]
   · 每件遺物 = 6 格 × 48×27 的「這件遺物自己畫出來的亮度差」(跟顏色無關),先做 3×3 模糊(容許位置差一點點)
   · 相似度 = 兩件遺物整段(位置 + 時間)的餘弦相似度;另外算「不管時間」(6 格加起來)的版本,取兩者較高的
   · ≥ 0.90 高度相似(同一套核心演出、只換顏色或參數)、0.80~0.90 相似(要人看)
   · 輸出:每件最像的那一件與相似度、超過 0.80 的所有配對(由高到低)、≥ 0.90 連起來的群組"""
import json, sys, math
import base64
W, H = 64, 40
def blur(m):
    o = [0.0] * (W * H)
    for y in range(H):
        for x in range(W):
            s = 0.0; n = 0
            for dy in (-1, 0, 1):
                yy = y + dy
                if yy < 0 or yy >= H: continue
                for dx in (-1, 0, 1):
                    xx = x + dx
                    if xx < 0 or xx >= W: continue
                    s += m[yy * W + xx]; n += 1
            o[y * W + x] = s / n
    return o
def norm(v):
    n = math.sqrt(sum(a * a for a in v)) or 1e-9
    return [a / n for a in v]
def main():
    feat = json.load(open(sys.argv[1]))
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    ids = sorted(feat)
    full, spat, energy = {}, {}, {}
    dec = lambda s: list(base64.b64decode(s))
    for i in ids:
        D = [blur(dec(f[0])) for f in feat[i]]; E = [blur(dec(f[1])) for f in feat[i]]
        v = [a for f in D for a in f] + [a * 1.3 for f in E for a in f]
        energy[i] = sum(v) / 1000
        full[i] = norm(v)
        spat[i] = norm([sum(f[k] for f in D) for k in range(W * H)] + [1.3 * sum(f[k] for f in E) for k in range(W * H)])
    dot = lambda a, b: sum(x * y for x, y in zip(a, b))
    pairs = []
    best = {i: (None, -1) for i in ids}
    for a in range(len(ids)):
        for b in range(a + 1, len(ids)):
            i, j = ids[a], ids[b]
            s = max(dot(full[i], full[j]), dot(spat[i], spat[j]) * 0.97)
            s = round(s, 3)
            if s > best[i][1]: best[i] = (j, s)
            if s > best[j][1]: best[j] = (i, s)
            if s >= 0.8: pairs.append([i, j, s])
    pairs.sort(key=lambda p: -p[2])
    par = {i: i for i in ids}
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for i, j, s in pairs:
        if s >= 0.9: par[f(i)] = f(j)
    groups = {}
    for i in ids: groups.setdefault(f(i), []).append(i)
    groups = sorted([g for g in groups.values() if len(g) > 1], key=lambda g: -len(g))
    res = { 'n': len(ids), 'high': sum(1 for p in pairs if p[2] >= 0.9), 'mid': sum(1 for p in pairs if 0.8 <= p[2] < 0.9),
            'nearest': {i: {'id': best[i][0], 'sim': best[i][1], 'energy': round(energy[i], 2)} for i in ids}, 'pairs': pairs[:400], 'groups': groups }
    if out: json.dump(res, open(out, 'w'), ensure_ascii=False)
    print('遺物', len(ids), '高度相似配對(≥0.90)', res['high'], '相似配對(0.80~0.90)', res['mid'], '群組', [len(g) for g in groups][:10])
    sims = sorted(best[i][1] for i in ids)
    print('每件最像那件的相似度:中位數', sims[len(sims) // 2], '最高', sims[-1], '最低', sims[0])
    return res
main()
