# 舊版、新版縮圖上下疊成一張對照圖:python3 ab.py <old dir> <new dir> <out.jpg> [id...]
import sys, os
from PIL import Image, ImageDraw, ImageFont
o, n, out = sys.argv[1], sys.argv[2], sys.argv[3]
ids = sys.argv[4:] or sorted(f[:-4] for f in os.listdir(n) if f.endswith('.png'))
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 20)
except Exception: font = ImageFont.load_default()
rows = []
for i in ids:
  a = os.path.join(o, i + '.png'); b = os.path.join(n, i + '.png')
  if not os.path.exists(b): continue
  B = Image.open(b).convert('RGB'); A = Image.open(a).convert('RGB') if os.path.exists(a) else Image.new('RGB', B.size, (30, 20, 30))
  W, H = B.size; im = Image.new('RGB', (W, H * 2 + 34), (14, 11, 22)); d = ImageDraw.Draw(im)
  d.text((8, 4), i + '   top: old / bottom: new', fill=(255, 210, 120), font=font)
  im.paste(A, (0, 34)); im.paste(B, (0, 34 + H)); rows.append(im)
if rows:
  W = max(r.size[0] for r in rows); Ht = sum(r.size[1] for r in rows)
  big = Image.new('RGB', (W, Ht), (0, 0, 0)); y = 0
  for r in rows: big.paste(r, (0, y)); y += r.size[1]
  big.save(out, quality=82)
  print(out, big.size)
