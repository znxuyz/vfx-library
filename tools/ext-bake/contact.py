import json, sys
from PIL import Image
ids = sys.argv[2:]; out = sys.argv[1]; row = []
for id in ids:
    j = json.load(open(f'/home/user/refbake/out/{id}.json')); im = Image.open(f'/home/user/refbake/out/{id}.png').convert('RGBA'); W, H = j['w'], j['h']
    n = j['frames']
    for f in (n // 6, n // 3, n // 2, n * 3 // 4):
        fr = im.crop(((f % j['cols']) * W, (f // j['cols']) * H, (f % j['cols']) * W + W, (f // j['cols']) * H + H))
        bg = Image.new('RGBA', (W, H), (60, 52, 70, 255)); bg.alpha_composite(fr); row.append(bg.resize((160, 160)))
cols = 8; rows = (len(row) + cols - 1) // cols
o = Image.new('RGBA', (160 * cols, 160 * rows), (0, 0, 0, 255))
for k, r in enumerate(row): o.paste(r, ((k % cols) * 160, (k // cols) * 160))
o.save(out)
