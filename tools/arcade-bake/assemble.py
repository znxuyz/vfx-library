"""Pick a sample of baked dungeon skills (before / after) for the library preview page.
python3 assemble.py <before dir> <after dir> <library/arcade dir> [per-school cards combos ults]"""
import sys, json, os, shutil, glob
bef, aft, dst = sys.argv[1:4]
ALL = len(sys.argv) > 4 and sys.argv[4] == 'all'   # every baked skill, not a sample
nc, nb, nu = (3, 2, 1) if ALL or len(sys.argv) < 7 else (int(x) for x in sys.argv[4:7])
items = []
OLDP = os.path.join(dst, 'index.json')
OLD = {f"{x['school']}-{x['id']}": x for x in json.load(open(OLDP))['items']} if os.path.exists(OLDP) else {}
MODE = os.environ.get('PAIR_MODE', 'live-next')   # 左半 = 遊戲現在,右半 = 這一輪的提案(還沒裝)
for f in sorted(glob.glob(os.path.join(aft, 'index-*.json'))):
    idx = json.load(open(f))
    by = {'card': [], 'combo': [], 'ult': [], 'foe': [], 'boss': []}
    for it in idx:
        by[it['kind']].append(it)
    C = by['card']
    cards = [C[int(i * len(C) / nc)] for i in range(nc)] if C else []
    pick = C + by['combo'] + by['ult'] + by['foe'] + by['boss'] if ALL else cards + by['combo'][:nb] + by['ult'][:nu]
    if by.get('foe') is None: pass
    for it in pick:
        key = f"{it['school']}-{it['id']}"
        ok = all(os.path.exists(os.path.join(d, 'sheets', key + '.webp')) for d in (bef, aft))
        if not ok: continue
        # one picture per skill: before on the left half, after on the right half (same frame grid)
        from PIL import Image
        A = Image.open(os.path.join(bef, 'sheets', key + '.webp')); B = Image.open(os.path.join(aft, 'sheets', key + '.webp'))
        P = Image.new('RGB', (A.width + B.width, max(A.height, B.height)), (16, 14, 27))
        P.paste(A, (0, 0)); P.paste(B, (A.width, 0))
        os.makedirs(os.path.join(dst, 'pair'), exist_ok=True)
        P.save(os.path.join(dst, 'pair', key + '.webp'), quality=72, method=4)
        m = json.load(open(os.path.join(aft, 'sheets', key + '.json')))
        row = {'school': it['school'], 'id': it['id'], 'name': it['zh'], 'kind': it['kind'],
               'pair': f'library/arcade/pair/{key}.webp', 'half': A.width,
               'meta': {k: m[k] for k in ('frameWidth', 'frameHeight', 'frames', 'cols', 'rows', 'fps')}}
        o = OLD.get(key)
        if o:   # 從舊的 index 留下屬性、說明、畫質並排圖
            for k in ('elem', 'text', 'tiers', 'tierW'):
                if k in o: row[k] = o[k]
        items.append(row)
json.dump({'note': '秘儀地城的真招式和敵人,在雲端試招台錄的;pair 圖左半 = 遊戲現在,右半 = 這一輪 live/arcade 的提案(pairMode live-next)', 'pairMode': MODE, 'items': items},
          open(os.path.join(dst, 'index.json'), 'w'), ensure_ascii=False, indent=1)
print(len(items), 'skills')
