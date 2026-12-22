"""Put the same skill baked at high / mid / low side by side (one picture each) for the preview's quality buttons.
python3 assemble_tiers.py <high dir> <mid dir> <low dir> <library/arcade dir>
Adds 'tiers' (picture) and 'tierW' (width of one third) to the matching items of library/arcade/index.json."""
import sys, os, json, glob
from PIL import Image
hi, mi, lo, dst = sys.argv[1:5]
os.makedirs(os.path.join(dst, 'tier'), exist_ok=True)
idx = json.load(open(os.path.join(dst, 'index.json')))
by = {f"{x['school']}-{x['id']}": x for x in idx['items']}
n = 0
for f in sorted(glob.glob(os.path.join(hi, 'sheets', '*.webp'))):
    key = os.path.basename(f)[:-5]
    ims = [Image.open(os.path.join(d, 'sheets', key + '.webp')) for d in (hi, mi, lo) if os.path.exists(os.path.join(d, 'sheets', key + '.webp'))]
    if len(ims) < 3 or key not in by:
        continue
    w, h = ims[0].width, max(i.height for i in ims)
    P = Image.new('RGB', (w * 3, h), (16, 14, 27))
    for k, im in enumerate(ims):
        P.paste(im, (w * k, 0))
    P.save(os.path.join(dst, 'tier', key + '.webp'), quality=72, method=4)
    by[key]['tiers'] = f'library/arcade/tier/{key}.webp'
    by[key]['tierW'] = w
    n += 1
json.dump(idx, open(os.path.join(dst, 'index.json'), 'w'), ensure_ascii=False, indent=1)
print(n, 'skills with high / mid / low')
