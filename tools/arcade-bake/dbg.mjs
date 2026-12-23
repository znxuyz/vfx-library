import { bootArcade } from './vm.mjs';
const B = bootArcade({ root: '/tmp/dgw', live: '../../live/arcade', W: 640, H: 360 });
const { run } = B;
await run(`(async () => { ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' };
  await ArcGame.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) }); })()`);
await new Promise(r => setTimeout(r, 800));
console.log(run(`JSON.stringify({ tier: ArcVfx.tier, ok: ArcVfx.sheetFx('defeat_poof', 0, 1, -3, { size: 2 }), items: ArcVfx.items.length, cap: ArcVfx.itemCap })`));
