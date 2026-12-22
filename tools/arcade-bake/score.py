"""Rank baked skills by how much light they put on screen (weakest first) and flag washed-out ones.
python3 score.py <bake dir> [n]"""
import sys, os, glob, json
import numpy as np
from PIL import Image
d = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 25
rows = []
for f in glob.glob(os.path.join(d, 'sheets', '*.json')):
    m = json.load(open(f)); im = np.asarray(Image.open(f[:-5] + '.webp').convert('RGB'), np.float32)
    fw, fh, cols = m['frameWidth'], m['frameHeight'], m['cols']
    fr = [im[(k // cols) * fh:(k // cols + 1) * fh, (k % cols) * fw:(k % cols + 1) * fw] for k in range(m['frames'])]
    L = np.stack([x.mean(2) for x in fr])
    base = np.median(L[-4:], axis=0)                      # the scene once the effect is over
    lift = np.clip(L - base - 12, 0, None)                 # light the effect adds
    energy = lift.mean(axis=(1, 2))
    cover = (lift > 25).mean(axis=(1, 2))
    white = max((x.min(2) > 242).mean() for x in fr)
    rows.append((energy.sum(), cover.max(), white, m['id'], m.get('kind'), m.get('name')))
rows.sort()
print('weakest:')
for r in rows[:n]: print('  %7.1f cover %.3f white %.3f  %s %s %s' % r)
print('most washed out:')
for r in sorted(rows, key=lambda r: -r[2])[:8]: print('  %7.1f cover %.3f white %.3f  %s %s %s' % r)
