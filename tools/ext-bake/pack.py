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
 'meteor-strike': ('explosion', ['隕石', '火'], None), 'dark-pillar-burst': ('dark', ['光柱', '爆發'], None),
 'precision-sword-rain': ('ultimate', ['劍雨', '護盾'], None), 'starblade-explosion': ('explosion', ['星', '爆破'], None),
 'ice-pillar-skill': ('ice', ['冰柱', '突刺'], None), 'hellfire-pillar': ('fire', ['火柱', '獄炎'], None),
 'fireworks-bloom': ('reward', ['煙火', '慶祝'], None), 'celestial-arrow-rain': ('holy', ['箭雨', '星'], None),
 'rolling-fireburst': ('explosion', ['火', '翻滾'], None),
 'lightning-fire-tornado': ('fire', ['雷', '火', '龍捲'], None), 'colorful-big-explosion': ('explosion', ['爆炸', '彩色'], None),
 'thousand-slashes': ('impact', ['斬擊', '千刃'], None), 'energy-blade-flying-slash': ('impact', ['斬擊', '飛斬'], None),
 'dark-gravity-sphere': ('dark', ['重力', '黑洞', '法陣'], None), 'energy-sword-wave': ('impact', ['劍氣', '爆發'], None),
 'frost-wheel': ('projectile', ['冰', '投射物', '飛輪'], None), 'spiral-gale': ('projectile', ['風', '投射物', '螺旋'], None),
 'shadow-glaive': ('projectile', ['暗', '投射物', '迴旋刃'], None), 'smoke-column': ('smoke', ['煙', '煙柱'], None),
 'steam-jet': ('smoke', ['水', '蒸氣'], None), 'azure-sweep': ('impact', ['斬擊', '橫掃'], None),
 'rainbow-flame': ('fire', ['火', '彩虹', '法陣'], None),
 'rainbow-black-hole': ('arcane', ['黑洞', '彩虹', '吸入'], None),
 'plasma-bolt': ('projectile', ['雷', '投射物', '電漿'], None), 'arcane-missile': ('projectile', ['奧術', '投射物', '螺旋'], None),
 'electric-magic-arrow-strike': ('projectile', ['雷', '投射物', '箭'], None),
 'radiant-beam': ('holy', ['光束', '聖光', '直線'], None), 'venom-stream': ('poison', ['毒', '噴流', '直線'], None),
 'prism-parry': ('support', ['格擋', '水晶', '護盾'], None),
 'dimensional-rend': ('impact', ['斬擊', '裂空', '亂斬'], None), 'magma-fissure': ('earth', ['岩漿', '地裂', '直線'], None),
 'starblade-cataclysm': ('explosion', ['星屑', '金', '噴發'], None),
}
DIRS = {'lightning-fire-tornado': '/home/user/refbake/out30', 'colorful-big-explosion': '/home/user/refbake/out30',
        'thousand-slashes': '/home/user/refbake/out36b', 'energy-blade-flying-slash': '/home/user/refbake/out36b',
        'dark-gravity-sphere': '/home/user/refbake/out36b', 'energy-sword-wave': '/home/user/refbake/out36b',
        'frost-wheel': '/home/user/refbake/out12', 'spiral-gale': '/home/user/refbake/out12', 'shadow-glaive': '/home/user/refbake/out12',
        'smoke-column': '/home/user/refbake/out12', 'steam-jet': '/home/user/refbake/out12', 'azure-sweep': '/home/user/refbake/out30',
        'rainbow-flame': '/home/user/refbake/out30', 'rainbow-black-hole': '/home/user/refbake/out30',
        'plasma-bolt': '/home/user/refbake/out12', 'arcane-missile': '/home/user/refbake/out12', 'electric-magic-arrow-strike': '/home/user/refbake/out12',
        'dimensional-rend': '/home/user/refbake/out36', 'magma-fissure': '/home/user/refbake/out', 'starblade-cataclysm': '/home/user/refbake/out30'}
ALT = {'meteor-strike', 'dark-pillar-burst', 'precision-sword-rain', 'starblade-explosion', 'ice-pillar-skill', 'hellfire-pillar',
       'fireworks-bloom', 'darkchain-detonation', 'golden-chain-rain', 'sacred-relic-descent'}
items = []
for gid, (ourcat, tags, tint) in PICK.items():
    sd = DIRS.get(gid) or (SRC + '36' if gid in ALT else SRC)
    j = json.load(open(f'{sd}/{gid}.json')); im = Image.open(f'{sd}/{gid}.png').convert('RGBA')
    c = cat[gid]; nid = 'gd_' + gid.replace('-', '_')
    im.save(f'{DST}/{nid}.webp', 'WEBP', quality=78, method=4)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{DST}/half/{nid}.webp', 'WEBP', quality=70, method=4)
    items.append({'id': nid, 'source': gid, 'name': c['name']['zh'], 'en': c['name']['en'], 'category': ourcat,
                  'tags': tags + ['00GameDevs', '立體錄製'], 'tint': tint, 'frames': j['frames'], 'cols': j['cols'], 'rows': j['rows'],
                  'frameWidth': j['w'], 'frameHeight': j['h'], 'fps': j['fps'], 'page': c['pageUrls']['zh'], 'school': c.get('schools', [])})
json.dump({'credit': '00GameDevs VFX Library (MIT), Copyright (c) 2026 00GameDevs (@00vchannel)',
           'repo': 'https://github.com/00vchannel/00GameDevs-VFX-Library', 'license': 'LICENSE', 'items': items},
          open(f'{DST}/index.json', 'w'), ensure_ascii=False, indent=1)
print(len(items), 'packed', sum(os.path.getsize(f'{DST}/{i["id"]}.webp') for i in items) // 1024, 'KB full',
      sum(os.path.getsize(f'{DST}/half/{i["id"]}.webp') for i in items) // 1024, 'KB half')
