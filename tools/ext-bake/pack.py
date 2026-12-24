"""Pack baked 00GameDevs effects into vfx-library/library/ext/00gamedevs (webp full + half) and write index.json."""
import json, os, sys
from PIL import Image
REF = '/home/user/ext/ref'; SRC = '/home/user/refbake/out'; DST = '/home/claude/vfx-library/library/ext/00gamedevs'
cat = {e['id']: e for e in json.load(open(f'{REF}/catalog.json'))['effects']}
# id: (our category, tags, tint hex or None, short use note)
PICK = {
 'fire-explosion': ('explosion', ['火', '爆炸'], None), 'energy-burst': ('lightning', ['雷', '爆炸'], None),
 'thunder-strike': ('lightning', ['雷', '落雷'], None), 'ice-shatter': ('ice', ['冰', '碎裂'], None),
 'revival-bloom': ('support', ['治療', '花'], None), 'shockwave': ('impact', ['震波', '塵土'], None),
 'tidal-surge': ('water', ['水', '浪'], None), 'flame-surge': ('fire', ['火', '火潮'], None),
 'healing-field': ('circle', ['治療', '法陣'], '#86e9b2'), 'burning-ground': ('fire', ['火', '地面'], '#ff914a'),
 'frost-field': ('ice', ['冰', '法陣'], '#9bdfff'), 'magic-barrier': ('circle', ['結界', '法陣'], '#bba3ff'),
 'arcane-matrix': ('arcane', ['符文', '矩陣'], None), 'binding-curse': ('dark', ['詛咒', '束縛'], None),
 'thorn-crown': ('nature', ['荊棘', '花'], None), 'quicksand-seal': ('earth', ['流沙', '咒印'], None),
 'venom-pool': ('poison', ['毒', '地面'], None), 'wind-vortex': ('wind', ['風', '旋風'], None),
 'fire-vortex': ('fire', ['火', '旋風'], None), 'energy-vortex': ('arcane', ['渦流', '符環'], None),
 'dust-devil': ('earth', ['砂', '旋風'], None), 'smoke-puff': ('smoke', ['煙'], None),
 'golden-chain-rain': ('holy', ['鎖鏈', '金'], None), 'darkchain-detonation': ('dark', ['鎖鏈', '爆炸'], None),
 'sacred-relic-descent': ('holy', ['聖', '降臨'], None),
}
items = []
for gid, (ourcat, tags, tint) in PICK.items():
    j = json.load(open(f'{SRC}/{gid}.json')); im = Image.open(f'{SRC}/{gid}.png').convert('RGBA')
    c = cat[gid]; nid = 'gd_' + gid.replace('-', '_')
    im.save(f'{DST}/{nid}.webp', 'WEBP', quality=80, method=6)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{DST}/half/{nid}.webp', 'WEBP', quality=72, method=6)
    items.append({'id': nid, 'source': gid, 'name': c['name']['zh'], 'en': c['name']['en'], 'category': ourcat,
                  'tags': tags + ['00GameDevs', '立體錄製'], 'tint': tint, 'frames': j['frames'], 'cols': j['cols'], 'rows': j['rows'],
                  'frameWidth': j['w'], 'frameHeight': j['h'], 'fps': j['fps'], 'page': c['pageUrls']['zh'], 'school': c.get('schools', [])})
json.dump({'credit': '00GameDevs VFX Library (MIT), Copyright (c) 2026 00GameDevs (@00vchannel)',
           'repo': 'https://github.com/00vchannel/00GameDevs-VFX-Library', 'license': 'LICENSE', 'items': items},
          open(f'{DST}/index.json', 'w'), ensure_ascii=False, indent=1)
print(len(items), 'packed', sum(os.path.getsize(f'{DST}/{i["id"]}.webp') for i in items) // 1024, 'KB full',
      sum(os.path.getsize(f'{DST}/half/{i["id"]}.webp') for i in items) // 1024, 'KB half')
