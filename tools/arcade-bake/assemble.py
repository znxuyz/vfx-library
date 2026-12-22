"""Pick a sample of baked dungeon skills (before / after) for the library preview page.
python3 assemble.py <before dir> <after dir> <library/arcade dir> [per-school cards combos ults]"""
import sys, json, os, shutil, glob
bef, aft, dst = sys.argv[1:4]
nc, nb, nu = (int(x) for x in (sys.argv[4:7] if len(sys.argv) >= 7 else (3, 2, 1)))
items = []
for f in sorted(glob.glob(os.path.join(aft, 'index-*.json'))):
    idx = json.load(open(f))
    by = {'card': [], 'combo': [], 'ult': []}
    for it in idx:
        by[it['kind']].append(it)
    C = by['card']
    cards = [C[int(i * len(C) / nc)] for i in range(nc)] if C else []
    pick = cards + by['combo'][:nb] + by['ult'][:nu]
    for it in pick:
        key = f"{it['school']}-{it['id']}"
        ok = all(os.path.exists(os.path.join(d, 'sheets', key + '.webp')) for d in (bef, aft))
        if not ok: continue
        for d, tag in ((bef, 'before'), (aft, 'after')):
            os.makedirs(os.path.join(dst, tag), exist_ok=True)
            shutil.copy(os.path.join(d, 'sheets', key + '.webp'), os.path.join(dst, tag, key + '.webp'))
        m = json.load(open(os.path.join(aft, 'sheets', key + '.json')))
        items.append({'school': it['school'], 'id': it['id'], 'name': it['zh'], 'kind': it['kind'],
                      'before': f'library/arcade/before/{key}.webp', 'after': f'library/arcade/after/{key}.webp',
                      'meta': {k: m[k] for k in ('frameWidth', 'frameHeight', 'frames', 'cols', 'rows', 'fps')}})
json.dump({'note': '秘儀地城的真招式,在雲端試招台錄的;before = 遊戲現在,after = live/arcade 升級後', 'items': items},
          open(os.path.join(dst, 'index.json'), 'w'), ensure_ascii=False, indent=1)
print(len(items), 'skills')
