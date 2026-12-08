'use strict';
// Emberhollow - fourteen more skills, all taught on the island's south shore:
// Glassblowing, Masonry, Weaving, Gemcutting, Tinkering, Scribing, Candlemaking (making things),
// Diving, Spelunking, Mycology, Astronomy, Performance, Warding and Merchanting.
// Like skills2.js and skills3.js, they call in through the hook tables in game.js; world.js puts their places on the map.

{
  const add = (id, name, icon) => { SKILLS.push({ id, name }); SKILL_NAME[id] = name; SKILL_ICON[id] = icon; };
  add('glassblowing', 'Glassblowing', ['glass', '#8fd0e0']);
  add('masonry', 'Masonry', ['block', '#b8b0a0']);
  add('weaving', 'Weaving', ['yarn', '#e8e0d0']);
  add('gemcutting', 'Gemcutting', ['gem', '#3b5fe0', 1]);
  add('tinkering', 'Tinkering', ['gear']);
  add('scribing', 'Scribing', ['quill']);
  add('candlemaking', 'Candlemaking', ['candle', '#f0e0b0']);
  add('diving', 'Diving', ['pearl']);
  add('spelunking', 'Spelunking', ['rope']);
  add('mycology', 'Mycology', ['shroom', '#c8a070']);
  add('astronomy', 'Astronomy', ['star']);
  add('performance', 'Performance', ['lute']);
  add('warding', 'Warding', ['ward', '#b8a0e8']);
  add('merchanting', 'Merchanting', ['crate', '#c9965a']);
}

// ============================== shared helpers ==============================
// Gathering: a kind of object on the map (t) whose sorts (k) each need a level and give an item and xp.
const NODES = {};
function gatherNode(t, spec) {
  NODES[t] = spec;
  XOBJ[t] = {
    name: o => spec.kinds[o.k].name,
    verb: o => o.dead ? null : spec.verb,
    desc: o => o.dead ? spec.dead : `${spec.kinds[o.k].desc} Needs ${SKILL_NAME[spec.skill]} level ${spec.kinds[o.k].lvl}.`,
    use: o => {
      const K = spec.kinds[o.k];
      if (o.dead) { msg(spec.dead); return; }
      if (spec.tool && !owns(spec.tool)) { msg(`You need ${an(ITEMS[spec.tool].name.toLowerCase())} for that.`); return; }
      if (spec.toolType && !bestTool(spec.toolType, 'mining')) { msg(`You need a ${spec.toolType} that you have the level to use.`); return; }
      if (lvl(spec.skill) < K.lvl) { msg(`You need ${an(SKILL_NAME[spec.skill])} level of ${K.lvl} to do that.`); return; }
      if (spec.can && !spec.can(o, K)) return;
      if (!invFree()) { msg('Your inventory is too full to hold any more.'); return; }
      face(P, o.x, o.y); P.action = { kind: 'node', obj: o, start: G.tick, n: 0 }; msg(spec.start, 'dim');
    },
  };
}
XACT.node = a => {
  const o = a.obj, S = NODES[o.t], K = S.kinds[o.k];
  if (o.dead) { nextResource(a); return; }
  if (!invFree()) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  if (S.tick && S.tick(a, o, K) === false) return;
  P.anim = G.tick; if ((G.tick - a.start) % 2 === 0) { if (S.sfx) Sfx.play(S.sfx); fx(o.x, o.y, S.fx || 'puff', 3, S.col); }
  const every = S.every || 4; if ((G.tick - a.start) % every !== every - 1) return;
  if (Math.random() >= Math.min(.8, K.base + (lvl(S.skill) - K.lvl) * .006)) return;
  const [id, n] = K.loot ? rollLoot(K.loot) : [K.item, 1];
  giveItem(id, n); addXp(S.skill, K.xp); Sfx.play('get'); fx(o.x, o.y, S.fx || 'puff', 8, S.col); maybeMote(S.skill, K.xp);
  msg(S.got ? S.got(id, n, K) : `You get ${n > 1 ? n + ' ' + (ITEMS[id].many || ITEMS[id].name.toLowerCase()) : ITEMS[id].one || an(ITEMS[id].name.toLowerCase())}.`, 'dim');
  if (S.after) S.after(o, K, id);
  if (Math.random() < (K.deplete != null ? K.deplete : .15)) { o.dead = G.tick + (K.respawn || 40); G.depleted.push(o); nextResource(a); }
};
// A workplace: open the make window for its own recipes.
function station(t, name, desc, title, check) {
  XOBJ[t] = { name: () => name, verb: () => 'Use', desc: () => desc,
    use: o => { if (check && !check()) return; face(P, o.x, o.y); UI.openMake({ t, x: o.x, y: o.y, title }); } };
}
// recipes in a compact form: [id, level, xp, ins, out count, ticks]
const recipes = (station, skill, verb, tool, list) => list.forEach(([out, l, xp, ins, n, ticks]) =>
  RECIPES.push({ id: station + '_' + out, station, skill, lvl: l, xp, in: ins, out: [out, n || 1], ticks: ticks || 3, tool, verb }));
const item = (id, name, icon, v, desc, extra) => def(id, name, icon, v, Object.assign({ desc }, extra));
// the light you carry into the dark: a lantern, or a candle (which may burn down)
const LIGHTS = ['lantern', 'glow_candle', 'storm_candle', 'beeswax_candle', 'tallow_candle'];
// XLIGHT: other things that light your way and are not carried candles (a caver's helmet, a glow; js/fill_hooks.js).
// They return an item id, or 'glow' for a light with no item.
const XLIGHT = [];
const lightHeld = () => LIGHTS.find(owns) || XLIGHT.reduce((a, f) => a || f(), null);

// ============================== GLASSBLOWING ==============================
// Dig sand on the dunes and gather seaweed on the shore. Burn the weed to soda ash, melt both into glass at
// the glassworks furnace, then blow the glass into beads, vials, lenses and finer things.
item('sand', 'Sand', ['ore', '#e0cc8c'], 2, 'A heap of clean dune sand. Melt it with soda ash to make glass.');
item('seaweed', 'Seaweed', ['herb', '#4a7a3a'], 2, 'Wet, salty and slippery. Burn it in the glassworks furnace for soda ash.');
item('soda_ash', 'Soda ash', ['ore', '#e8e4da'], 4, 'Burnt seaweed. It helps sand melt into glass.');
item('molten_glass', 'Molten glass', ['glass', '#ffb040'], 10, 'Glowing and slow. Blow it into shape at a glassblowing bench.');
item('blowpipe', 'Blowpipe', ['knife', '#7a7984'], 8, 'A long iron pipe for blowing glass.');
const GLASS = [
  ['glass_bead', 'Glass bead', 1, 17.5, 1, 'A string of bright glass beads.', '#6ab0c8'],
  ['vial', null, 6, 22, 1],
  ['glass_bottle', 'Glass bottle', 12, 27, 1, 'A clear bottle with a narrow neck.', '#a8d8e0'],
  ['glass_lens', 'Glass lens', 20, 34, 1, 'A thick round lens. Tinkers put them in lanterns.', '#cfeef4'],
  ['glass_float', 'Glass float', 28, 40, 1, 'A green glass float for a fishing net.', '#5ab080'],
  ['star_lens', 'Star lens', 36, 48, 2, 'A large, perfectly ground lens. Stargazers pay well for these.', '#e0f0ff'],
  ['glass_orb', 'Glass orb', 46, 56, 2, 'A flawless orb of glass. Wardens set them in their strongest wards.', '#b8e8f0'],
  ['stained_glass', 'Stained glass', 55, 66, 2, 'A panel of coloured glass in lead strips.', '#d85a8a'],
  ['crystal_vase', 'Crystal vase', 65, 82, 2, 'A vase of glass and cave crystal. It rings when you tap it.', '#d8f0ff'],
];
for (const [id, name, l, xp, n, desc, col] of GLASS) {
  if (name) item(id, name, ['glass', col], 8 + l * 4, desc);
  RECIPES.push({ id: 'blow_' + id, station: 'glassbench', skill: 'glassblowing', lvl: l, xp, in: id === 'crystal_vase' ? [['molten_glass', 2], ['crystal_shard', 1]] : [['molten_glass', n]], out: [id, 1], ticks: 3, tool: 'blowpipe', verb: 'blow' });
}
recipes('glassfurnace', 'glassblowing', 'make', null, [['soda_ash', 1, 4, [['seaweed', 1]]], ['molten_glass', 1, 20, [['sand', 1], ['soda_ash', 1]]]]);
station('glassfurnace', 'Glass furnace', 'A roaring brick furnace. Burn seaweed to ash here, then melt sand and ash into glass.', 'Glass furnace - what would you like to make?');
station('glassbench', 'Glassblowing bench', 'A bench with a rack of blowpipes and a bucket of water.', 'Glassblowing - what would you like to blow?');
gatherNode('sandpit', { skill: 'glassblowing', tool: 'spade', verb: 'Dig', start: 'You start digging sand.', dead: 'The sand here is dug out for now.', fx: 'rock', col: '#e0cc8c', sfx: 'chop', every: 3,
  kinds: { dune: { name: 'Sand pit', lvl: 1, xp: 2, item: 'sand', base: .7, deplete: .08, respawn: 20, desc: 'Clean, fine dune sand.' } } });
gatherNode('kelpbed', { skill: 'glassblowing', verb: 'Gather', start: 'You start pulling seaweed off the rocks.', dead: 'There is no more weed here for now.', fx: 'water', every: 3,
  kinds: { shore: { name: 'Seaweed', lvl: 1, xp: 3, item: 'seaweed', base: .6, deplete: .1, respawn: 25, desc: 'Brown weed washed up on the rocks.' } } });

// ============================== MASONRY ==============================
// Quarry stone in Tor Quarry with a pickaxe, then dress it with a chisel at a mason's bench.
const STONES = [['limestone', 'Limestone', 1, 10, '#d8d2c0', .5], ['sandstone', 'Sandstone', 15, 18, '#d8a870', .42], ['granite', 'Granite', 30, 30, '#8a8690', .35], ['marble', 'Marble', 50, 48, '#eeeae6', .28]];
const QKINDS = {};
for (const [id, name, l, xp, col, base] of STONES) {
  item(id, name, ['block', col], 6 + l, `A rough lump of ${name.toLowerCase()}. Dress it at a mason's bench.`);
  QKINDS[id] = { name: name + ' face', lvl: l, xp, item: id, base, deplete: .14, respawn: 30 + l, desc: `A quarry face of ${name.toLowerCase()}.` };
}
gatherNode('quarry', { skill: 'masonry', toolType: 'pickaxe', verb: 'Quarry', start: 'You start cutting stone.', dead: 'This face is worked out for now.', fx: 'rock', sfx: 'mine', kinds: QKINDS });
const MASON = [
  ['stone_brick', 'Limestone brick', 1, 12, [['limestone', 1]], '#d8d2c0'], ['chalk', 'Chalk', 5, 8, [['limestone', 1]], '#f4f0e8', 3],
  ['sandstone_block', 'Sandstone block', 15, 24, [['sandstone', 1]], '#d8a870'], ['millstone', 'Millstone', 22, 60, [['sandstone', 3]], '#c89860'],
  ['granite_slab', 'Granite slab', 30, 42, [['granite', 1]], '#8a8690'], ['stone_pillar', 'Carved pillar', 38, 92, [['granite', 2]], '#a09ca8'],
  ['marble_block', 'Marble block', 50, 66, [['marble', 1]], '#eeeae6'], ['marble_bust', 'Marble bust', 58, 140, [['marble', 2]], '#f4f0ec'],
  ['gargoyle', 'Gargoyle', 68, 190, [['granite', 2], ['marble', 1]], '#7a7684'],
];
for (const [id, name, l, xp, ins, col, n] of MASON) {
  item(id, name, ['block', col], 10 + l * 3 + (n ? -5 : 0), id === 'chalk' ? 'Soft white chalk. Wardens draw their wards with it.' : `${name}, dressed by hand. Builders and collectors buy it.`, n ? { stack: true } : {});
  RECIPES.push({ id: 'mason_' + id, station: 'masonbench', skill: 'masonry', lvl: l, xp, in: ins, out: [id, n || 1], ticks: 4, tool: 'chisel', verb: 'carve' });
}
station('masonbench', "Mason's bench", 'A heavy bench scarred by a thousand chisel blows.', "Mason's bench - what would you like to carve?");

// ============================== WEAVING ==============================
// Shear the sheep in the Kettleby pastures and pull flax in the field beside them, spin it at the mill,
// then weave cloth, caps, sails and rugs at the loom.
item('shears', 'Shears', ['knife', '#b0b0b8'], 6, 'For shearing sheep.');
item('wool', 'Wool', ['yarn', '#f4f0e6'], 3, 'A fleece of raw wool. Spin it into yarn.');
item('flax', 'Flax', ['herb', '#8aa8d8'], 3, 'Tall stalks of flax. Spin them into linen thread.');
item('yarn', 'Ball of yarn', ['yarn', '#e8e0d0'], 6, 'Spun wool, ready for the loom.');
item('linen_thread', 'Linen thread', ['yarn', '#d8d0b0'], 7, 'Strong, fine thread spun from flax.');
recipes('spinwheel', 'weaving', 'spin', null, [['yarn', 1, 5, [['wool', 1]]], ['linen_thread', 10, 9, [['flax', 1]]]]);
const WEAVE = [
  ['wool_cloth', 'Wool cloth', 1, 14, [['yarn', 2]], '#d8cfc0'], ['wool_cap', 'Wool cap', 6, 22, [['yarn', 3]], '#a84a3a', { equip: { slot: 'head', def: 1 }, col: '#a84a3a', hat: true }],
  ['linen_cloth', 'Linen cloth', 12, 28, [['linen_thread', 3]], '#e8e0c8'], ['wool_scarf', 'Wool scarf', 18, 36, [['yarn', 4]], '#3a6a9a', { equip: { slot: 'neck', def: 1 }, col: '#3a6a9a' }],
  ['sailcloth', 'Sailcloth', 25, 48, [['linen_thread', 5]], '#f0ead8'], ['woven_rug', 'Woven rug', 33, 62, [['yarn', 6]], '#a85a3a'],
  ['linen_robe', 'Linen robe', 40, 80, [['linen_cloth', 2]], '#e0d8c0', { equip: { slot: 'body', def: 3, mag: 2 }, col: '#e0d8c0' }],
  ['tapestry', 'Tapestry', 52, 110, [['wool_cloth', 3], ['linen_cloth', 2]], '#7a3a5a'], ['silk_cloth', 'Silk cloth', 60, 130, [['silk', 3]], '#f0d8e8'],
];
for (const [id, name, l, xp, ins, col, ex] of WEAVE) {
  item(id, name, [ex && ex.equip ? (ex.equip.slot === 'head' ? 'hat' : ex.equip.slot === 'neck' ? 'amulet' : 'body') : 'cloth', col], 12 + l * 3, `${name}, woven at the loom.`, ex || {});
  RECIPES.push({ id: 'weave_' + id, station: 'loom', skill: 'weaving', lvl: l, xp, in: ins, out: [id, 1], ticks: 4, verb: 'weave' });
}
station('spinwheel', 'Spinning wheel', 'A wheel worn smooth by many hands.', 'Spinning wheel - what would you like to spin?');
station('loom', 'Loom', 'A big wooden loom, half a rug still on it.', 'Loom - what would you like to weave?');
gatherNode('flax', { skill: 'weaving', verb: 'Pick', start: 'You start pulling flax.', dead: 'This flax has been pulled. It will grow back.', fx: 'leaf', col: '#8aa8d8', every: 3,
  kinds: { field: { name: 'Flax', lvl: 1, xp: 2, loot: [['flax', 1, 1, 96], ['flax_seed', 1, 1, 4]], base: .75, deplete: .25, respawn: 30, desc: 'Flax in flower, blue as the sky.' } } });
// sheep: shear them for wool (they grow it back), or fight them like cows
MOBS.sheep = { name: 'Sheep', lvl: 1, hp: 6, att: 1, def: 1, max: 1, speed: 5, wander: 3, respawn: 30, drops: [['raw_beef', 1, 1, 1], ['bones', 1, 1, 1], ['wool', 1, 1, .5]], desc: 'Woolly, and not very bright.' };
function shear(m) {
  if (!owns('shears')) { msg('You need shears to shear a sheep. Weaver Maud sells them.'); return; }
  if (m.shorn && G.tick < m.shorn) { msg('This sheep has been shorn already. Give it time to grow back.'); return; }
  if (!invFree()) { msg('Your inventory is too full.'); return; }
  setGoal({ kind: 'mob', mob: m, shear: true });
}
{
  const oa = optionsAt;
  optionsAt = (tx, ty) => {
    const out = oa(tx, ty);
    for (const m of G.mobs) if (!m.dead && m.type === 'sheep' && m.x === tx && m.y === ty) out.unshift({ label: 'Shear', name: 'Sheep', col: '#ffe14a', fn: () => shear(m) });
    return out;
  };
}
// shearing goes through the ordinary walk-to-a-mob, then stops short of a fight
XATK.push(m => {
  if (!(P.goal && P.goal.shear) || m.type !== 'sheep') return true;
  P.goal = null; face(P, m.x, m.y); P.anim = G.tick;
  if (m.shorn && G.tick < m.shorn) { msg('This sheep has been shorn already.'); return false; }
  m.shorn = G.tick + 150; giveItem('wool'); addXp('husbandry', 4); Sfx.play('get'); fx(m.x, m.y, 'puff', 10, '#f4f0e6'); msg('You shear the sheep. Baa!', 'dim');
  return false;
});

// ============================== GEMCUTTING ==============================
// Gems are cut at a gem bench now, with a chisel. The gem veins in the highland quarry give the common stones;
// rarer ones still turn up while mining, and the brightest of all in the deepest caves.
GEMS.unshift(['opal', 'Opal', '#e8e0f0', 1, 15, 4, 12, 0], ['jade', 'Jade', '#5ab080', 8, 20, 8, 22, 0], ['topaz', 'Topaz', '#e8a040', 14, 25, 12, 35, 0]);
GEMS.push(['starstone', 'Starstone', '#c8e0ff', 55, 135, 400, 900, 0]);
for (const [k, n, c, l, xp, uv, cv] of GEMS) {
  if (!ITEMS['uncut_' + k]) { def('uncut_' + k, 'Uncut ' + n.toLowerCase(), ['gem', c], uv, {}); def(k, n, ['gem', c, 1], cv, { desc: `A cut ${n.toLowerCase()}, sparkling.` }); }
  ITEMS['uncut_' + k].desc = 'A rough gem. Cut it with a chisel at a gem bench.';
  const r = RECIPES.find(r => r.id === 'cut_' + k);
  if (r) { r.skill = 'gemcutting'; r.station = 'gembench'; r.lvl = l; }
  else RECIPES.push({ id: 'cut_' + k, station: 'gembench', skill: 'gemcutting', lvl: l, xp, in: [['uncut_' + k, 1]], out: [k, 1], ticks: 3, tool: 'chisel', verb: 'cut' });
}
// polishing a cut gem into a charm for a necklace
const CHARMS = [['opal', 10, 30], ['jade', 18, 40], ['topaz', 24, 52], ['sapphire', 30, 70], ['emerald', 38, 90], ['ruby', 46, 115], ['diamond', 52, 140], ['starstone', 62, 175]];
for (const [g, l, xp] of CHARMS) {
  const G2 = GEMS.find(x => x[0] === g);
  def(g + '_pendant', G2[1] + ' pendant', ['amulet', G2[2]], G2[6] * 2.2, { equip: { slot: 'neck', def: 1, mag: Math.ceil(l / 12) }, col: G2[2], desc: `A cut ${G2[1].toLowerCase()} on a fine cord.` });
  RECIPES.push({ id: 'pendant_' + g, station: 'gembench', skill: 'gemcutting', lvl: l, xp, in: [[g, 1], ['linen_thread', 1]], out: [g + '_pendant', 1], ticks: 4, tool: 'chisel', verb: 'set' });
}
station('gembench', 'Gem bench', 'A bench with a little vice, loupes and a polishing wheel.', 'Gem bench - what would you like to cut?');
gatherNode('gemrock', { skill: 'mining', toolType: 'pickaxe', verb: 'Mine', start: 'You start chipping at the gem vein.', dead: 'This vein is bare for now.', fx: 'rock', sfx: 'mine', every: 5,
  kinds: {
    low: { name: 'Gem vein', lvl: 5, xp: 22, base: .3, deplete: .2, respawn: 60, desc: 'Coloured flecks glitter in the rock.', loot: [['uncut_opal', 1, 1, 60], ['uncut_jade', 1, 1, 30], ['uncut_topaz', 1, 1, 10]] },
    high: { name: 'Rich gem vein', lvl: 25, xp: 40, base: .25, deplete: .2, respawn: 90, desc: 'Fat crystals glint in the rock.', loot: [['uncut_jade', 1, 1, 30], ['uncut_topaz', 1, 1, 35], ['uncut_sapphire', 1, 1, 20], ['uncut_emerald', 1, 1, 10], ['uncut_ruby', 1, 1, 5]] },
  } });

// ============================== TINKERING ==============================
// Pick through the scrap heaps behind the tinker's workshop for parts, then build clockwork at the bench.
item('tinker_tools', "Tinker's tools", ['gear', '#b8a060'], 10, 'Small pliers, tiny screwdrivers and a magnifier.');
item('scrap_metal', 'Scrap metal', ['bar', '#7a7672'], 3, 'Bent bits of old iron. Tinkers find a use for everything.');
item('cog', 'Cog', ['gear', '#c9a23a'], 8, 'A little brass cog.');
item('spring', 'Spring', ['gear', '#a0a0b0'], 9, 'A tightly wound steel spring.');
const TINKER = [
  ['cog', 1, 8, [['scrap_metal', 2]]], ['spring', 5, 11, [['scrap_metal', 2]]],
  ['clockwork_mouse', 'Clockwork mouse', 8, 24, [['cog', 2], ['spring', 1], ['plank', 1]], '#a0a0b0', 'A wind-up mouse. It scurries in circles.'],
  ['lantern', 'Lantern', 14, 32, [['iron_bar', 1], ['glass_lens', 1], ['tallow_candle', 1]], '#e8b040', 'A sturdy lantern. It never burns out, which cavers love.'],
  ['music_box', 'Music box', 22, 48, [['cog', 3], ['spring', 2], ['oak_plank', 1]], '#a8733a', 'Wind it up and it plays a little tune.'],
  ['spyglass', 'Spyglass', 30, 60, [['steel_bar', 1], ['star_lens', 1]], '#c9a23a', 'A brass spyglass. Stargazers see further with one.'],
  ['diving_helmet', 'Diving helmet', 36, 75, [['steel_bar', 3], ['glass_lens', 2]], '#c9a23a', 'A brass helmet with a glass window. You can stay down far longer in it.', { equip: { slot: 'head', def: 4 }, col: '#c9a23a' }],
  ['clockwork_bird', 'Clockwork bird', 45, 96, [['cog', 4], ['spring', 3], ['feather', 10], ['steel_bar', 1]], '#7fd8ea', 'A singing bird of brass and feathers.'],
  ['orrery', 'Orrery', 55, 130, [['moonsilver_bar', 1], ['cog', 6], ['star_lens', 1]], '#7fd8ea', 'The sun, the moons and the stars, turning on brass arms.'],
];
for (const [id, name, l, xp, ins, col, desc, ex] of TINKER) {
  if (typeof name === 'string') item(id, name, [id === 'lantern' ? 'lantern' : 'gear', col], 12 + l * 4, desc, ex || {});
  const [lv, x2, in2] = typeof name === 'string' ? [l, xp, ins] : [name, l, xp];
  RECIPES.push({ id: 'tinker_' + id, station: 'tinkerbench', skill: 'tinkering', lvl: lv, xp: x2, in: in2, out: [id, 1], ticks: 4, tool: 'tinker_tools', verb: 'build' });
}
station('tinkerbench', "Tinker's bench", 'Drawers of screws, springs and odd little parts.', "Tinker's bench - what would you like to build?");
gatherNode('scrapheap', { skill: 'tinkering', verb: 'Rummage', start: 'You start rummaging through the scrap.', dead: 'Nothing useful left in this heap. More will be thrown out.', fx: 'spark', sfx: 'clang', every: 4,
  kinds: { heap: { name: 'Scrap heap', lvl: 1, xp: 5, base: .55, deplete: .1, respawn: 40, desc: 'Old pots, broken locks and bent hinges.', loot: [['scrap_metal', 1, 2, 70], ['cog', 1, 1, 15], ['spring', 1, 1, 12], ['coins', 2, 12, 3]] } } });

// ============================== SCRIBING ==============================
// Cut reeds in the fen and press them into paper; make ink from inkcap mushrooms. Then copy scrolls at a scribe's
// desk: teleport scrolls to places around the island, and fine work for collectors.
item('quill', 'Quill', ['feather', '#f4efe0'], 4, 'A sharpened feather for writing.');
item('reeds', 'Reeds', ['herb', '#b8a860'], 2, 'Long fen reeds. Pressed, they make paper.');
item('paper', 'Paper', ['scroll', '#f4efe0'], 5, 'A sheet of rough reed paper.', { stack: true });
item('ink', 'Ink', ['vial', '#1a1a2a'], 5, 'A pot of black ink.', { stack: true });
recipes('paperpress', 'scribing', 'press', null, [['paper', 1, 6, [['reeds', 2]]]]);
station('paperpress', 'Paper press', 'A screw press for squeezing pulped reeds into sheets.', 'Paper press - what would you like to make?');
const TELES = { village: ['Emberhollow', [56, 49]], larkford: ['Kettleby', [60, 108]], dock: ['the east dock', [100, 48]], dunes: ['the Sandkiln dunes', [95, 121]], highlands: ['Tor Quarry', [23, 127]], fen: ['the Reedmere', [30, 99]] };
const SCROLLS = [
  ['field_notes', 'Field notes', 1, 10, [['paper', 1], ['ink', 1]], null, 'Neat notes on island plants and animals. Collectors buy them.'],
  ['scroll_village', 'Emberhollow scroll', 8, 18, [['paper', 1], ['ink', 1]], 'village'], ['scroll_larkford', 'Kettleby scroll', 16, 26, [['paper', 1], ['ink', 1]], 'larkford'],
  ['scroll_dock', 'East dock scroll', 24, 34, [['paper', 1], ['ink', 2]], 'dock'], ['scroll_fen', 'Reedmere scroll', 30, 40, [['paper', 1], ['ink', 2]], 'fen'],
  ['scroll_dunes', 'Dunes scroll', 36, 46, [['paper', 1], ['ink', 2]], 'dunes'], ['illuminated_page', 'Illuminated page', 42, 70, [['paper', 2], ['ink', 2], ['topaz', 1]], null, 'A page painted with gold and gem colours.'],
  ['scroll_highlands', 'Tor Quarry scroll', 48, 60, [['paper', 1], ['ink', 3]], 'highlands'], ['bound_book', 'Bound book', 56, 110, [['paper', 8], ['ink', 4], ['leather', 1]], null, 'A whole book, bound in leather. Worth a good deal.'],
];
for (const [id, name, l, xp, ins, to, desc] of SCROLLS) {
  item(id, name, ['scroll', to ? '#c8a0e8' : '#e8d8a0'], 8 + l * 3, to ? `Read it to be taken to ${TELES[to][0]}. It crumbles to dust as you do.` : desc, to ? { tele: to } : {});
  RECIPES.push({ id: 'scribe_' + id, station: 'scribedesk', skill: 'scribing', lvl: l, xp, in: ins, out: [id, 1], ticks: 4, tool: 'quill', verb: 'write' });
}
station('scribedesk', "Scribe's desk", 'A sloped desk, with ink stains older than you.', "Scribe's desk - what would you like to write?");
XINV.push((s, i, out, nm) => { const to = ITEMS[s.id].tele; if (to) out.unshift({ label: 'Read', ...nm, fn: () => readScroll(s.id) }); });
function readScroll(id) {
  if (afloat()) { msg('You cannot read that out here on the water. The wind would take it.'); return; }
  if (World.land !== 'island') { msg('The words name places on Tutorial Island, far across the sea. They will not carry you that far.'); return; }
  const [name, at] = TELES[ITEMS[id].tele]; removeItem(id); clearActivity(); P.path = [];
  fx(P.x, P.y, 'level', 14, '#c8a0e8'); Sfx.play('chime'); teleport(at[0], at[1]); msg(`The words glow and fade, and you find yourself at ${name}.`);
}
gatherNode('reedbed', { skill: 'scribing', verb: 'Cut', start: 'You start cutting reeds.', dead: 'The reeds here are cut. They will grow back.', fx: 'leaf', col: '#b8a860', every: 3,
  kinds: { fen: { name: 'Reed bed', lvl: 1, xp: 3, item: 'reeds', base: .7, deplete: .12, respawn: 30, desc: 'Tall reeds rustling at the water.' } } });

// ============================== CANDLEMAKING ==============================
// Render tallow from raw beef and wax from honeycomb, then dip candles at the chandlery. Candles light the way in
// the caves, and the best of them are worth a lot.
item('tallow', 'Tallow', ['ore', '#f0e8c8'], 4, 'Rendered beef fat, for cheap candles.');
item('beeswax', 'Beeswax', ['ore', '#e8c060'], 9, 'A cake of golden beeswax.');
item('wick', 'Wick', ['yarn', '#f0ead8'], 1, 'A length of plaited candle wick.', { stack: true });
recipes('tallowpot', 'candlemaking', 'render', null, [['tallow', 1, 4, [['raw_beef', 1]], 2], ['beeswax', 12, 8, [['honeycomb', 1]], 2], ['wick', 5, 3, [['yarn', 1]], 4]]);
const CANDLES = [
  ['tallow_candle', 'Tallow candle', 1, 10, [['tallow', 1], ['wick', 1]], '#f0e8c8', 'A smoky tallow candle. It lights the way, for a while.'],
  ['beeswax_candle', 'Beeswax candle', 15, 20, [['beeswax', 1], ['wick', 1]], '#e8c060', 'A clean-burning beeswax candle.'],
  ['scented_candle', 'Scented candle', 25, 32, [['beeswax', 1], ['wick', 1], ['honeybloom', 1]], '#e8a0c0', 'It smells of summer meadows. Sells well in town.'],
  ['storm_candle', 'Storm candle', 35, 45, [['beeswax', 2], ['wick', 1]], '#d8b060', 'A thick candle in a glass collar. Hard to blow out.'],
  ['glow_candle', 'Glowcap candle', 45, 60, [['beeswax', 1], ['wick', 1], ['glowcap', 1]], '#7ae8c8', 'Wax mixed with glowcap. It burns cold and green and lasts for ages.'],
  ['altar_candle', 'Altar candle', 55, 82, [['beeswax', 3], ['wick', 1]], '#f4efe0', 'A tall white candle for a chapel altar.'],
];
for (const [id, name, l, xp, ins, col, desc] of CANDLES) {
  item(id, name, ['candle', col], 8 + l * 3, desc);
  RECIPES.push({ id: 'dip_' + id, station: 'dipvat', skill: 'candlemaking', lvl: l, xp, in: ins, out: [id, 1], ticks: 4, verb: 'dip' });
}
station('tallowpot', 'Rendering pot', 'A big iron pot over a low fire. It smells of hot fat.', 'Rendering pot - what would you like to make?');
station('dipvat', 'Dipping vat', 'A vat of warm wax, with wicks hanging over it to dip.', 'Dipping vat - what would you like to dip?');

// ============================== DIVING ==============================
// Dive from the Pearl Bay pier south-east of Kettleby. Deeper water needs more skill, and the deepest a diving helmet.
// You come up for a breath every so often; a helmet lets you stay down longer.
item('oyster', 'Oyster', ['shell', '#a8a098'], 10, 'A closed oyster. Open it with a knife: there may be a pearl inside.');
item('pearl', 'Pearl', ['pearl', '#f4f0f0'], 90, 'A lustrous white pearl.');
item('black_pearl', 'Black pearl', ['pearl', '#3a3a4a'], 320, 'A rare black pearl, shining like oil.');
item('coral', 'Coral', ['coral', '#e86a5a'], 25, 'A branch of red coral.');
item('sponge', 'Sea sponge', ['coral', '#d8b860'], 18, 'A soft sea sponge.');
item('sea_glass', 'Sea glass', ['gem', '#8fd0c0'], 12, 'A pebble of glass, worn smooth by the sea.');
item('sunken_chest', 'Sunken chest', ['casket', '#5a4a3a'], 60, 'Barnacled and locked. Open it to see what was lost.');
LOOT.sunken_chest = [['coins', 60, 300, 40], ['pearl', 1, 1, 15], ['uncut_sapphire', 1, 1, 12], ['uncut_emerald', 1, 1, 8], ['uncut_ruby', 1, 1, 5], ['black_pearl', 1, 1, 3]];
const DIVES = {
  shallows: { name: 'Shallows', lvl: 1, xp: 12, base: .55, desc: 'Sunlit sand and sea grass, not far down.', loot: [['oyster', 1, 1, 30], ['seaweed', 1, 2, 40], ['sea_glass', 1, 1, 20], ['sponge', 1, 1, 10]] },
  kelp: { name: 'Kelp forest', lvl: 15, xp: 22, base: .5, desc: 'Tall kelp swaying in green water.', loot: [['oyster', 1, 1, 40], ['seaweed', 2, 3, 20], ['sponge', 1, 1, 25], ['coral', 1, 1, 15]] },
  coral: { name: 'Coral garden', lvl: 30, xp: 34, base: .45, desc: 'Coral in every colour, and fish in every gap.', loot: [['coral', 1, 1, 45], ['oyster', 1, 1, 35], ['sponge', 1, 1, 15], ['sunken_chest', 1, 1, 5]] },
  dropoff: { name: 'The drop-off', lvl: 45, xp: 50, base: .4, helmet: 1, desc: 'The reef falls away into dark blue.', loot: [['oyster', 1, 1, 40], ['coral', 1, 1, 30], ['sunken_chest', 1, 1, 15], ['black_pearl', 1, 1, 2], ['sea_glass', 1, 1, 13]] },
  trench: { name: 'The trench', lvl: 60, xp: 70, base: .35, helmet: 1, desc: 'Cold, deep and very quiet.', loot: [['oyster', 2, 3, 35], ['sunken_chest', 1, 1, 30], ['black_pearl', 1, 1, 6], ['coral', 1, 2, 29]] },
};
gatherNode('divespot', { skill: 'diving', verb: 'Dive', start: 'You take a deep breath and dive.', dead: 'You have picked this spot clean for now.', fx: 'water', every: 4, kinds: DIVES,
  can: (o, K) => { if (K.helmet && P.equip.head !== 'diving_helmet') { msg('It is too deep to dive here without a diving helmet. A tinker can make you one.'); return false; } return true; },
  // breath: every few tries you must come up for air (a helmet triples how long you can stay down)
  tick: (a) => { if (a.up > 0) { a.up--; if (!a.up) msg('You dive down again.', 'dim'); return false; }
    if ((G.tick - a.start) % Math.round(((P.equip.head === 'diving_helmet' ? 36 : 12) + 2 * Math.floor(lvl('agility') / 10)) * (self.breathMult ? breathMult() : 1)) === 11) { a.up = 3; msg('You come up for a breath of air.', 'dim'); fx(a.obj.x, a.obj.y, 'water', 12); return false; } } });
// the Diving lesson ends when you open an oyster; the first one you bring up says how
LESSON_GATE.diving = () => !!P.flags.oysterOpened;
{ const ax = addXp; addXp = function (skill, amt) { const r = ax(skill, amt); if (skill === 'diving' && P.lessons.diving === 1 && owns('oyster') && !P.flags.oysterHint) { P.flags.oysterHint = 1; setTimeout(() => questMsg('Diving lesson: you have an oyster. Tap it in your pack and pick Open.'), 0); } return r; }; }
XINV.push((s, i, out, nm) => { if (s.id === 'oyster') out.unshift({ label: 'Open', ...nm, fn: () => {
  if (!owns('knife')) { msg('You need a knife to open an oyster.'); return; }
  removeItem('oyster'); P.flags.oysterOpened = 1; addXp('diving', 3); Sfx.play('make'); giveItem('oyster_meat');
  const r = Math.random(); if (r < .04) { giveItem('black_pearl'); questMsg('Inside is a black pearl!'); } else if (r < .3) { giveItem('pearl'); msg('There is a pearl inside!', 'quest'); } else msg('No pearl this time, just the oyster meat.', 'dim');
} }); });

// ============================== SPELUNKING ==============================
// The caves under Tor Quarry. Squeeze, climb and wade through three loops of passages, each harder
// than the last; the deeper loops need a light. Crystals and glowcaps grow down there too.
// Each obstacle: where it stands, model, start tile, the steps across (x, y, height), level, xp, and whether you need a light.
const CAVE_IN = [152, 103], CAVE_OUT = [9, 127];
const CAVES = {
  upper: { name: 'Upper Passages', lvl: 1, lap: 30, obs: [
    { at: [160, 103], t: 'squeeze', name: 'Squeeze', verb: 'Squeeze-through', xp: 9, from: [159, 103], path: [[160, 103, -.15], [161, 103, -.15], [162, 103, 0]], say: 'You turn sideways and squeeze into the gap...' },
    { at: [166, 108], t: 'caveboulder', name: 'Fallen boulder', verb: 'Climb-over', xp: 11, from: [166, 106], path: [[166, 107, .3], [166, 108, .85], [166, 109, .3], [166, 110, 0]], say: 'You haul yourself up the boulder...' },
    { at: [160, 113], t: 'ledge', name: 'Narrow ledge', verb: 'Edge-along', xp: 13, from: [162, 113], path: [[161, 113, .35], [160, 113, .35], [159, 113, .35], [158, 113, 0]], say: 'You press your back to the wall and edge along...' },
  ] },
  lower: { name: 'Lower Passages', lvl: 20, lap: 70, dark: 1, obs: [
    { at: [154, 118], t: 'ropedrop', name: 'Rope', verb: 'Climb-down', xp: 20, from: [154, 116], path: [[154, 117, .1], [154, 118, -.4], [154, 119, -.2], [154, 120, 0]], say: 'You grip the rope and lower yourself into the dark...' },
    { at: [162, 124], t: 'squeeze', name: 'Tight crawl', verb: 'Crawl-through', xp: 26, from: [161, 124], path: [[162, 124, -.25], [163, 124, -.25], [164, 124, 0]], say: 'You crawl on your belly through the rock...' },
    { at: [168, 118], t: 'chimney', name: 'Rock chimney', verb: 'Climb-up', xp: 32, from: [168, 120], path: [[168, 119, .4], [168, 118, 1.1], [168, 117, .5], [168, 116, 0]], say: 'You brace your feet and climb the chimney...' },
  ] },
  deep: { name: 'Deep Passages', lvl: 40, lap: 130, dark: 1, obs: [
    { at: [174, 124], t: 'sump', name: 'Flooded sump', verb: 'Dive-through', xp: 40, from: [172, 124], path: [[173, 124, -.3], [174, 124, -.55], [175, 124, -.3], [176, 124, 0]], say: 'You take a breath and duck under the water...' },
    { at: [182, 116], t: 'chimney', name: 'High chimney', verb: 'Climb-up', xp: 47, from: [182, 118], path: [[182, 117, .5], [182, 116, 1.3], [182, 115, .6], [182, 114, 0]], say: 'You climb, and climb, and climb...' },
    { at: [173, 104], t: 'squeeze', name: 'Crystal crawl', verb: 'Crawl-through', xp: 54, from: [176, 104], path: [[175, 104, -.2], [174, 104, -.25], [173, 104, -.25], [172, 104, -.2], [171, 104, 0]], say: 'You crawl between crystals sharp as glass...' },
  ] },
};
// the Spelunking lesson: a whole loop of the upper passages
LESSON_GATE.spelunking = () => !!P.flags.caveLoop;
const CAVE_LVL = { upper: [1, 1, 1], lower: [20, 26, 32], deep: [40, 47, 54] };
for (const id in CAVES) CAVES[id].obs.forEach((ob, i) => { ob.c = CAVES[id]; ob.cid = id; ob.i = i; ob.lvl = CAVE_LVL[id][i]; });
for (const t of ['squeeze', 'caveboulder', 'ledge', 'ropedrop', 'chimney', 'sump']) XOBJ[t] = {
  name: o => o.cave.name, verb: o => o.cave.verb, desc: o => `${o.cave.name}. Needs Spelunking level ${o.cave.lvl}${o.cave.c.dark ? ', and a light' : ''}.`,
  use: o => startCave(o),
};
function startCave(o) {
  const ob = o.cave;
  if (lvl('spelunking') < ob.lvl) { msg(`You need a Spelunking level of ${ob.lvl} to get past that.`); return; }
  if (ob.c.dark && !lightHeld()) { msg('It is pitch black down there. You need a candle or a lantern.'); return; }
  if (P.x !== ob.from[0] || P.y !== ob.from[1]) { P.goal = { kind: 'obj', obj: o, at: ob.from }; return; }
  P.action = { kind: 'cave', ob, i: 0 }; msg(ob.say, 'dim');
}
XACT.cave = a => {
  const ob = a.ob;
  if (a.i < ob.path.length) { const [x, y, l] = ob.path[a.i++]; if (x !== P.x || y !== P.y) { face(P, x, y); P.x = x; P.y = y; P.trail.push([x, y]); } P.lift = l; P.anim = G.tick; return; }
  P.action = null; P.lift = null;
  addXp('spelunking', ob.xp); addXp('agility', ob.xp * .3); Sfx.play('get'); maybeMote('spelunking', ob.xp);
  // candles burn down in the deep places; lanterns and glowcap candles last
  const lt = ob.c.dark && lightHeld();
  if (lt && lt !== 'lantern' && lt !== 'glow_candle' && ITEMS[lt] && !ITEMS[lt].lasts && !ITEMS[lt].light && Math.random() < .12) { removeItem(lt); msg(`Your ${ITEMS[lt].name.toLowerCase()} gutters out. ${lightHeld() ? 'You light another.' : 'You will need another light to go deeper.'}`); }
  const lap = (P.flags.caveLap && P.flags.caveLap.c === ob.cid) ? P.flags.caveLap : { c: ob.cid, n: 0 };
  lap.n = ob.i === lap.n ? lap.n + 1 : ob.i === 0 ? 1 : 0;
  if (lap.n >= ob.c.obs.length) { lap.n = 0; P.flags.caveLoop = 1; addXp('spelunking', ob.c.lap); fx(P.x, P.y, 'level', 16); Sfx.play('chime'); msg(`You finish a loop of the ${ob.c.name}! Bonus xp.`, 'quest'); }
  else msg('...and come out the other side.', 'dim');
  P.flags.caveLap = lap;
};
// the way in, the way out, and a crawl back to the main cavern from every chamber (so nobody is ever stuck)
XOBJ.cavemouth = { name: () => 'Cave mouth', verb: () => 'Enter', desc: () => 'A dark crack in the quarry wall. Cold air breathes out of it.',
  use: o => { if (afloat()) return; teleport(CAVE_IN[0], CAVE_IN[1]); msg('You duck into the cave mouth and follow it down.'); } };
XOBJ.caverope = { name: () => 'Rope', verb: () => 'Climb-up', desc: () => 'A knotted rope up to the cave mouth and daylight.',
  use: o => { teleport(CAVE_OUT[0], CAVE_OUT[1]); msg('You climb back up into the daylight.'); } };
XOBJ.crawlback = { name: () => 'Low passage', verb: () => 'Crawl-back', desc: () => 'A low, easy passage back to the main cavern.',
  use: o => { teleport(CAVE_IN[0] + 2, CAVE_IN[1] + 2); msg('You crawl back to the main cavern.'); } };
item('crystal_shard', 'Crystal shard', ['gem', '#d8f0ff'], 30, 'A clear shard of cave crystal. Glassblowers set it in their finest work.');
gatherNode('cavecrystal', { skill: 'spelunking', toolType: 'pickaxe', verb: 'Chip', start: 'You start chipping at the crystals.', dead: 'Only stumps of crystal are left here.', fx: 'spark', col: '#d8f0ff', sfx: 'mine', every: 5,
  kinds: {
    clear: { name: 'Crystal cluster', lvl: 10, xp: 16, base: .4, deplete: .2, respawn: 80, desc: 'Clear crystals, glowing faintly.', loot: [['crystal_shard', 1, 1, 90], ['uncut_opal', 1, 1, 10]] },
    deep: { name: 'Deep crystal', lvl: 40, xp: 38, base: .35, deplete: .2, respawn: 120, desc: 'Great pale crystals, cold to the touch.', loot: [['crystal_shard', 1, 2, 80], ['uncut_topaz', 1, 1, 12], ['uncut_starstone', 1, 1, 3], ['uncut_diamond', 1, 1, 5]] },
  } });

// ============================== MYCOLOGY ==============================
// Pick wild mushrooms in the Reedmere (and glowcaps in the caves), keep the spores that sometimes come with them,
// and grow them in Mycologist Thistle's mushroom beds.
const FUNGI = [
  ['button', 'Button mushroom', 1, 8, '#e8dcc8', 'Little white mushrooms, good to eat.', { heal: 2 }],
  ['inkcap', 'Inkcap', 10, 14, '#4a4a58', 'Shaggy caps that melt into black ink. Scribes want them.'],
  ['chanterelle', 'Chanterelle', 20, 22, '#e8a040', 'Golden, frilly and delicious.', { heal: 5 }],
  ['ghostcap', 'Ghostcap', 32, 32, '#d8e0f0', 'Pale and almost see-through. Wardens use them against the restless dead.'],
  ['glowcap', 'Glowcap', 42, 45, '#7ae8c8', 'It glows a soft green in the dark.'],
  ['emberfungus', 'Ember fungus', 52, 58, '#e8602a', 'Warm as a coal, and it smells of smoke.', { heal: 8 }],
];
const FKINDS = {}, SPORE = {};
for (const [k, name, l, xp, col, desc, ex] of FUNGI) {
  item(k, name, ['shroom', col], 4 + l * 2, desc, ex || {});
  item(k + '_spores', name + ' spores', ['seed', col], 6 + l * 2, `Spores to grow ${name.toLowerCase()}s in a mushroom bed.`, { stack: true });
  FKINDS[k] = { name: name + 's', lvl: l, xp, item: k, base: .5, deplete: .25, respawn: 50 + l, desc: `${desc}` };
  SPORE[k + '_spores'] = { id: k, name, lvl: l, xp, mins: 2 + l / 10, col };
}
gatherNode('fungus', { skill: 'mycology', verb: 'Pick', start: 'You start picking mushrooms.', dead: 'Only stalks are left. More will come up.', fx: 'leaf', col: '#c8b8a0', every: 3, kinds: FKINDS,
  after: (o, K) => { P.flags.pickedShroom = 1; if (lessonReady('mycology')) lessonLater('mycology'); if (Math.random() < .15) { giveItem(o.k + '_spores'); msg('You shake some spores into a twist of paper.', 'dim'); } } });
// ink from inkcaps, at any scribe's desk
RECIPES.push({ id: 'scribe_ink', station: 'scribedesk', skill: 'scribing', lvl: 1, xp: 3, in: [['inkcap', 1]], out: ['ink', 4], ticks: 2, verb: 'make' });
// mushroom beds: sow spores, come back later, pick a crop
const beds = () => P.flags.beds || (P.flags.beds = {});
XOBJ.shroombed = {
  name: o => { const b = beds()[o.k]; return b ? `Mushroom bed (${SPORE[b.id].name.toLowerCase()}s)` : 'Mushroom bed'; },
  verb: o => { const b = beds()[o.k]; return !b ? 'Sow' : Date.now() >= b.at ? 'Pick' : 'Check'; },
  desc: () => 'A dark, damp bed of rotted wood and straw.',
  use: o => {
    const b = beds()[o.k];
    if (!b) {
      const s = Object.keys(SPORE).filter(owns).sort((u, v) => SPORE[v].lvl - SPORE[u].lvl).find(id => lvl('mycology') >= SPORE[id].lvl);
      if (!s) { msg('You have no spores you can grow. Pick wild mushrooms and keep the spores, or buy some from Mycologist Thistle.'); return; }
      P.flags.sowedBed = 1; const S = SPORE[s]; removeItem(s); beds()[o.k] = { id: s, at: Date.now() + S.mins * 60000 }; addXp('mycology', S.xp); face(P, o.x, o.y); P.anim = G.tick; Sfx.play('make'); UI.dirty = true;
      msg(`You sow ${S.name.toLowerCase()} spores. They should come up in about ${Math.ceil(S.mins)} minutes.`, 'dim'); return;
    }
    const S = SPORE[b.id];
    if (Date.now() < b.at) { const m = Math.ceil((b.at - Date.now()) / 60000); msg(`The ${S.name.toLowerCase()}s are still growing. About ${m} minute${m > 1 ? 's' : ''} to go.`); return; }
    const n = 5 + Math.floor(Math.random() * 4) + Math.floor(lvl('mycology') / 20);
    delete beds()[o.k]; giveItem(S.id, n); addXp('mycology', S.xp * n * .8); face(P, o.x, o.y); P.anim = G.tick; Sfx.play('get'); fx(o.x, o.y, 'leaf', 12, S.col); UI.dirty = true;
    msg(`You pick ${n} ${S.name.toLowerCase()}s from the bed.`, 'dim');
    if (Math.random() < .5) { giveItem(b.id); msg('And you keep some spores back for next time.', 'dim'); }
  },
};

// ============================== ASTRONOMY ==============================
// Watch the night sky through the telescopes on Gazer's Knoll and chart each constellation. In the day the telescopes
// can only show you the sun and moons, which teach you less. Turn your notes into star charts at the desk.
const STARS = [
  ['lantern', 'The Lantern', 1, 'woodcutting'], ['heron', 'The Heron', 8, 'fishing'], ['anvil', 'The Anvil', 16, 'smithing'], ['twinfish', 'The Twin Fish', 24, 'diving'],
  ['stag', 'The Crowned Stag', 32, 'hunter'], ['kettle', 'The Kettle', 40, 'cooking'], ['coil', "The Serpent's Coil", 48, 'agility'], ['crown', 'The Ember Crown', 56, 'magic'],
];
item('star_notes', 'Star notes', ['scroll', '#c8d8ff'], 8, 'Scribbled sightings of the night sky. Write them up at the star desk.', { stack: true });
item('star_chart', 'Star chart', ['map', '#3a4a8a'], 70, 'A chart of the stars, drawn by you. Navigators and scholars pay well.');
const stars = () => P.flags.stars || (P.flags.stars = {});
XOBJ.telescope = { name: () => 'Telescope', verb: () => 'Observe', desc: () => 'A brass telescope on a stand, pointing at the sky.',
  use: o => { face(P, o.x, o.y); P.action = { kind: 'observe', obj: o, start: G.tick }; msg(Render.night > .5 ? 'You put your eye to the telescope and search the stars.' : 'You fit the dark glass and look at the sky. The stars only come out at night.', 'dim'); } };
XACT.observe = a => {
  P.anim = G.tick; if ((G.tick - a.start) % 5 !== 4) return;
  const night = Render.night > .5, L = lvl('astronomy'), bonus = owns('spyglass') ? .12 : 0;
  if (Math.random() > .45 + bonus + L * .004) return;
  // (in the day you can still take notes on the sun and the pale moons, just less often and for less)
  if (!night) { addXp('astronomy', 4 + L * .25); if (Math.random() < .5) { giveItem('star_notes'); msg('You sketch the sun and the pale moons, and jot down a note.', 'dim'); } else msg('You watch the sun creep across the dark glass.', 'dim'); return; }
  const can = STARS.filter(s => L >= s[2]), [k, name, l, sk] = can[Math.floor(Math.random() * can.length)], xp = 10 + l * 1.4;
  addXp('astronomy', xp); maybeMote('astronomy', xp); giveItem('star_notes'); Sfx.play('get'); fx(P.x, P.y, 'level', 6, '#c8d8ff');
  if (!stars()[k]) {
    stars()[k] = 1; addXp('astronomy', xp * 6); questMsg(`You chart ${name} for the first time! Its light lifts your ${SKILL_NAME[sk]}.`); Sfx.play('chime');
    P.boost[sk] = Math.max(P.boost[sk] || 0, 2 + Math.floor(lvl(sk) * .05));
    if (STARS.slice(0, 8).every(s => stars()[s[0]]) && !P.flags.starsDone) { P.flags.starsDone = 1; giveItem('stargazer_hat'); questMsg('The eight home constellations charted! Stargazer Orrin sends you his old star-spangled hat.'); }
  } else msg(`You spot ${name} and jot it down.`, 'dim');
};
def('stargazer_hat', "Stargazer's hat", ['hat', '#3a4a8a'], 400, { equip: { slot: 'head', def: 2, mag: 4 }, col: '#3a4a8a', hat: true, desc: 'Pointed, dark blue and sewn with silver stars.' });
// a quick sketch of the sky from one page of notes: the first thing Orrin has you draw
item('sky_sketch', 'Sky sketch', ['map', '#6a7ab8'], 15, 'A rough sketch of the sky from your star notes.');
RECIPES.push({ id: 'sky_sketch', station: 'stardesk', skill: 'astronomy', lvl: 1, xp: 12, in: [['star_notes', 1], ['paper', 1], ['ink', 1]], out: ['sky_sketch', 1], ticks: 4, verb: 'draw' });
RECIPES.push({ id: 'star_chart', station: 'stardesk', skill: 'astronomy', lvl: 5, xp: 40, in: [['star_notes', 5], ['paper', 1], ['ink', 1]], out: ['star_chart', 1], ticks: 5, verb: 'draw' });
station('stardesk', 'Star desk', 'A wide desk under a round window, covered in charts.', 'Star desk - what would you like to draw?');

// ============================== PERFORMANCE ==============================
// Play for the crowds at the bandstand in Kettleby. Better instruments play better tunes, which earn more.
const INSTR = [['reed_pipe', 'Reed pipe', 1, 1, 15, 'triangle'], ['lute', 'Lute', 15, 1.4, 120, 'sawtooth'], ['fiddle', 'Fiddle', 30, 1.8, 600, 'sawtooth'], ['harp', 'Harp', 45, 2.3, 2000, 'sine']];
for (const [id, name, l, m, v] of INSTR) item(id, name, ['lute', ['#c8a860', '#a8733a', '#8a4a2a', '#c9a23a'][INSTR.findIndex(i => i[0] === id)]], v, `A ${name.toLowerCase()}. You need Performance level ${l} to play it well.`);
const TUNES = [[1, 'a simple jig'], [10, 'a fishing song'], [20, 'a slow ballad'], [30, 'a reel'], [40, 'the Ballad of the Ember King'], [50, 'a dazzling air'], [60, 'a song of your own']];
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659];
function bestInstr() { let b = null; for (const i of INSTR) if (owns(i[0]) && lvl('performance') >= i[2]) b = i; return b; }
XOBJ.bandstand = { name: () => 'Bandstand', verb: () => 'Perform', desc: () => 'A painted bandstand in the middle of Kettleby. A tune played here draws a crowd from all over the square.',
  use: o => startPerform(o) };
// you can play anywhere, but coins only come from people who hear you: they walk up and drop them in your hat
XINV.push((s, i, out, nm) => { const ins = INSTR.find(x => x[0] === s.id); if (ins) out.push({ label: 'Play', ...nm, fn: () => { if (agilBusy()) return; clearActivity(); P.path = []; startPerform(null, ins); } }); });
// press and hold on yourself: Play, for each instrument you carry (js/render3d.js asks for these)
function selfOptions() {
  const out = [];
  for (const ins of INSTR) if (invCount(ins[0])) out.push({ label: 'Play', name: ins[1], col: '#ffe080', fn: () => { if (agilBusy()) return; clearActivity(); P.path = []; startPerform(null, ins); } });
  return out;
}
function startPerform(o, pick) {
  const ins = pick && lvl('performance') >= pick[2] ? pick : bestInstr();
  if (!ins) { msg(pick ? `You need Performance level ${pick[2]} to play the ${pick[1].toLowerCase()} well.` : 'You need an instrument you can play. Bard Lirra sells them, or build one: strings, pegs and a body.'); return; }
  if (o) face(P, o.x, o.y);
  P.action = { kind: 'perform', ins, start: G.tick, obj: o || null, stage: !!o, tips: 0 };
  msg(`You strike up a tune on your ${ins[1].toLowerCase()}.`, 'dim');
  if (!audience(P.action).length) msg('Nobody is about to hear you. Play where people gather, like Kettleby square, and they will come over and tip.', 'dim');
}
const hearRange = a => a.stage ? 13 : 8;
// the townsfolk who can hear you: awake, out and about, not busy at a counter
function audience(a) { return G.npcs.filter(n => n.role && n.role !== 'trader' && n.role !== 'seller' && !n.sleep && !(n.target && n.target.sleep) && near(n, hearRange(a))); }
const playing = () => P.action && P.action.kind === 'perform' ? P.action : null;
// called when a townsperson picks their next errand: a tune nearby draws them over to listen
function listenTo(n) {
  const a = playing(); if (!a || !near(n, hearRange(a)) || near(n, 3) || Math.random() > (a.stage ? .75 : .55)) return false;
  for (let k = 0; k < 12; k++) {
    const x = P.x + rnd(-3, 3), y = P.y + rnd(-3, 3);
    if (Math.max(Math.abs(x - P.x), Math.abs(y - P.y)) < 2 || (a.obj && x === a.obj.x && y === a.obj.y) || !standable(x, y, n)) continue;
    if (goTo(n, [x, y])) { n.target = { linger: [12, 30], face: [P.x, P.y], listen: true }; return true; }
  }
  return false;
}
const TIP_SAY = ['Lovely tune!', 'Play another!', 'Here, for your hat.', 'That takes me back.', 'Bravo!', 'You play well.', 'Again, again!'];
// a listener has walked up to you: they drop coins in your hat if you are still playing
function tipPerformer(n) {
  const a = playing(); n.path = null;
  if (!a || !near(n, 1)) { if (Math.random() < .5) say(n, 'Oh, they stopped.'); n.wait = G.tick + rnd(2, 6); return; }
  face(n, P.x, P.y); const L = lvl('performance');
  const c = Math.max(1, Math.round((1 + Math.random() * (2 + L / 4)) * a.ins[3] * (a.stage ? 1.3 : 1)));
  giveItem('coins', c); Sfx.play('coin'); a.tips += c; qEvent('tip');
  // (the Performance lesson ends with your first tip at the bandstand)
  if (a.stage && !P.flags.firstTip) { P.flags.firstTip = 1; if (lessonReady('performance')) lessonLater('performance'); } say(n, TIP_SAY[Math.floor(Math.random() * TIP_SAY.length)]);
  msg(`${(NPCS[n.type] && NPCS[n.type].name) || 'Someone'} drops ${c} coin${c > 1 ? 's' : ''} in your hat.`, 'dim');
  n.tipped = G.tick; n.target = { linger: [6, 14], face: [P.x, P.y], listen: true }; n.wait = G.tick + rnd(6, 14);
  // step back into the crowd after a moment
  const t = [[2, 0], [0, 2], [-2, 0], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => [P.x + x, P.y + y]).find(([x, y]) => standable(x, y, n));
  if (t) setTimeout(() => { if (!n.path && !n.sleep) goTo(n, t); }, 1200);
}
LESSON_GATE.performance = () => !!P.flags.firstTip;
// the Warding lesson is done by banishing a light (drawing the ward is only the first half)
LESSON_GATE.warding = () => !!P.flags.banished;
// the Mycology lesson is picking a mushroom and sowing a bed
LESSON_GATE.mycology = () => !!(P.flags.pickedShroom && P.flags.sowedBed);
LESSON_GATE.merchanting = () => !!P.flags.soldBale; // the lesson is the bale run, not any sale
XACT.perform = a => {
  P.anim = G.tick; const ins = a.ins, t = G.tick - a.start;
  if (Sfx.on && Sfx.ctx && !G.fast) try { Sfx.tone(NOTES[(t * 3 + (t >> 2)) % NOTES.length] * (ins[0] === 'harp' ? 1 : .5), .35, ins[5], .025); } catch (e) {}
  if (t % 4 !== 3) return;
  const L = lvl('performance');
  if (Math.random() > .5 + L * .004) { if (Math.random() < .3) msg('You fumble a note. Someone winces.', 'dim'); return; }
  const crowd = audience(a);
  // xp for the playing; a little more with people listening
  const xp = (8 + L * .6) * ins[3] * (crowd.length ? 1.15 : 1); addXp('performance', xp); maybeMote('performance', xp); fx(P.x, P.y, 'level', 4, '#ffe080');
  if (!crowd.length) { if (t % 40 === 39) msg('You play to nobody. Coins only come from listeners.', 'dim'); return; }
  if (t % 24 === 3) msg(`You play ${TUNES.filter(x => L >= x[0]).pop()[1]}. ${crowd.length > 3 ? 'A crowd is gathering.' : crowd.length > 1 ? 'A few people stop to listen.' : 'Someone stops to listen.'}`, 'dim');
  // someone who has been listening a while walks up with a coin; the nearer and the more of them, the more often
  const chance = Math.min(.5, .1 + crowd.length * .035 + L * .002 + (a.stage ? .08 : 0));
  if (Math.random() > chance || G.npcs.some(n => n.target && n.target.tip)) return;
  const pick = shuffle(crowd.filter(n => !n.chat && !(n.tipped > G.tick - 40) && (!n.path || !n.path.length)))[0]; if (!pick) return;
  const spot = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => [P.x + x, P.y + y]).find(([x, y]) => standable(x, y, pick) && !(a.obj && x === a.obj.x && y === a.obj.y));
  if (near(pick, 1)) { tipPerformer(pick); return; }
  if (spot && goTo(pick, spot)) { pick.target = { tip: true }; pick.work = null; }
};

// ============================== WARDING ==============================
// Restless lights drift in Gloomdell south of the Reedmere. Draw wards at the warden's table and banish them.
// A ward is used up on banishing; stronger lights need stronger wards.
item('sea_salt', 'Sea salt', ['ore', '#f4f4f0'], 4, 'Coarse salt scraped from the pans on the dunes.');
const WARDS = [
  ['chalk_ward', 'Chalk ward', 1, 10, [['chalk', 2]], '#f4f0e8'], ['salt_ward', 'Salt ward', 12, 18, [['sea_salt', 2], ['paper', 1]], '#e8e8f0'],
  ['iron_ward', 'Iron ward', 25, 30, [['iron_bar', 1], ['ink', 1]], '#8b8f99'], ['ghost_ward', 'Ghost ward', 38, 46, [['ghostcap', 2], ['paper', 1], ['ink', 1]], '#d8e0f0'],
  ['orb_ward', 'Orb ward', 50, 64, [['glass_orb', 1], ['chalk', 2]], '#b8e8f0'],
];
WARDS.forEach(([id, name, l, xp, ins, col], i) => {
  item(id, name, ['ward', col], 6 + l * 3, `A ${name.toLowerCase()}. Hold it up to banish a restless light of its strength or less.`, { ward: i + 1 });
  RECIPES.push({ id: 'ward_' + id, station: 'wardtable', skill: 'warding', lvl: l, xp, in: ins, out: [id, 1], ticks: 3, verb: 'draw' });
});
station('wardtable', "Warden's table", 'A stone table carved with circles and signs.', "Warden's table - what would you like to draw?");
const WISPS = { faint: [1, 1, 16, 'Faint light'], restless: [12, 2, 28, 'Restless light'], wailing: [25, 3, 44, 'Wailing light'], grave: [38, 4, 62, 'Grave light'], dread: [50, 5, 85, 'Dread light'] };
XOBJ.wisp = {
  name: o => WISPS[o.k][3], verb: o => o.dead ? null : 'Banish',
  desc: o => o.dead ? 'Only cold air now. It will drift back.' : `A ${WISPS[o.k][3].toLowerCase()}, bobbing over the graves. Needs Warding level ${WISPS[o.k][0]} and a strong enough ward.`,
  use: o => {
    const [l, tier] = WISPS[o.k]; if (o.dead) return;
    if (lvl('warding') < l) { msg(`You need a Warding level of ${l} to banish that.`); return; }
    const w = WARDS.map(x => x[0]).filter(id => owns(id) && ITEMS[id].ward >= tier).sort((u, v) => ITEMS[u].ward - ITEMS[v].ward)[0];
    if (!w) { msg(`You need a ward strong enough for this light. Draw one at the warden's table.`); return; }
    face(P, o.x, o.y); P.action = { kind: 'banish', obj: o, ward: w, cd: 4 }; msg(`You hold up your ${ITEMS[w].name.toLowerCase()} and speak the words...`, 'dim');
  },
};
XACT.banish = a => {
  P.anim = G.tick; fx(a.obj.x, a.obj.y, 'level', 3, '#b8a0e8'); if (--a.cd > 0) return;
  P.action = null; const o = a.obj, [l, tier, xp] = WISPS[o.k]; if (o.dead || !owns(a.ward)) return;
  removeItem(a.ward); addXp('warding', xp); addXp('prayer', xp * .25); maybeMote('warding', xp); Sfx.play('zap'); fx(o.x, o.y, 'level', 20, '#b8a0e8');
  o.dead = G.tick + 60; G.depleted.push(o); msg('The light flickers, shrinks and is gone.', 'dim'); if (!P.flags.banished) { P.flags.banished = 1; if (lessonReady('warding')) lessonLater('warding'); }
  if (Math.random() < .15) { const c = 5 + Math.floor(Math.random() * l * 2); giveItem('coins', c); msg(`Where it was, ${c} old coins lie in the grass.`, 'dim'); }
};
gatherNode('saltpan', { skill: 'warding', verb: 'Scrape', start: 'You start scraping salt from the pan.', dead: 'The pan is scraped dry. The sea will fill it again.', fx: 'puff', col: '#f4f4f0', every: 3,
  kinds: { pan: { name: 'Salt pan', lvl: 1, xp: 2, item: 'sea_salt', base: .7, deplete: .1, respawn: 30, desc: 'A shallow pan where sea water dries to salt.' } } });

// ============================== MERCHANTING ==============================
// Buy goods at one trading post and sell them at the other: Kettleby's goods sell in Emberhollow, and
// Emberhollow's in Kettleby. Better goods cost more, earn more, and need more skill to deal in.
const GOODS = [
  // level, goods from Emberhollow (sold in Kettleby), goods from Kettleby (sold in Emberhollow), cost, price, xp
  [1, ['grain_sacks', 'Sacks of grain'], ['wool_bales', 'Bales of wool'], 30, 45, 25],
  [10, ['smoked_fish', 'Smoked fish'], ['candle_boxes', 'Box of candles'], 90, 130, 55],
  [20, ['iron_tools', 'Iron tools'], ['glassware', 'Glassware'], 220, 300, 100],
  [32, ['fine_ale', 'Casks of ale'], ['dyed_cloth', 'Dyed cloth'], 480, 630, 170],
  [45, ['cheese_wheels', 'Cheese wheels'], ['marble_goods', 'Marble goods'], 900, 1150, 260],
  [58, ['village_lace', 'Village lace'], ['star_maps', 'Star maps'], 1700, 2150, 380],
];
const GOOD = {};
for (const [l, [nid, nn], [sid, sn], cost, price, xp] of GOODS) {
  for (const [id, name, from, to] of [[nid, nn, 'emberhollow', 'larkford'], [sid, sn, 'larkford', 'emberhollow']]) {
    item(id, name, ['crate', from === 'emberhollow' ? '#a8733a' : '#8a6a9a'], cost, `Trade goods from ${from === 'emberhollow' ? 'Emberhollow' : 'Kettleby'}. They sell for more at the ${to === 'larkford' ? 'Kettleby' : 'Emberhollow'} trading post.`);
    GOOD[id] = { lvl: l, from, to, cost, price, xp, name };
  }
}
// how one load of each is spoken of
const LOAD = { grain_sacks: 'a sack of grain', wool_bales: 'a bale of wool', smoked_fish: 'a crate of smoked fish', candle_boxes: 'a box of candles', iron_tools: 'a crate of iron tools',
  glassware: 'a crate of glassware', fine_ale: 'a cask of ale', dyed_cloth: 'a bolt of dyed cloth', cheese_wheels: 'a cheese wheel', marble_goods: 'a crate of marble goods', village_lace: 'a box of village lace', star_maps: 'a case of star maps' };
for (const id in LOAD) if (ITEMS[id]) ITEMS[id].one = LOAD[id];
const POSTS = { emberhollow: 'the Emberhollow trading post, on the village square by the market', larkford: "the Kettleby trading post, at Factor Quill's counter" };
function tradePost(o) {
  const here = o.k, N = 'Trading post';
  const sell = P.inv.filter(s => s && GOOD[s.id] && GOOD[s.id].to === here);
  if (sell.length) {
    let coins = 0, xp = 0; const bonus = 1 + lvl('merchanting') * .003 + lvl('performance') * .002;
    for (const s of sell) { const g = GOOD[s.id]; coins += Math.round(g.price * bonus); xp += g.xp; removeItem(s.id); if (s.id === 'wool_bales') P.flags.soldBale = 1; }
    giveItem('coins', coins); addXp('merchanting', xp); Sfx.play('coin'); fx(P.x, P.y, 'level', 10, '#e8b923');
    msg(`You sell ${sell.length} load${sell.length > 1 ? 's' : ''} of goods for ${coins} coins.`, 'quest'); return;
  }
  // Quill stakes you your first bale: in the lesson, short of the price of one, he tops you up to it
  if (here === 'larkford' && P.lessons.merchanting === 1 && !invCount('wool_bales') && invCount('coins') < GOOD.wool_bales.cost) {
    const n = GOOD.wool_bales.cost - invCount('coins'); giveItem('coins', n); msg(`Factor Quill stakes you ${n} coins for your first load. "Pay me back in trade."`, 'quest');
  }
  UI.openMake({ t: 'trade_' + here, x: o.x, y: o.y, title: `${here === 'larkford' ? 'Kettleby' : 'Emberhollow'} trading post - buy goods to carry to ${here === 'larkford' ? 'Emberhollow' : 'Kettleby'}` });
}
for (const id in GOOD) {
  const g = GOOD[id];
  RECIPES.push({ id: 'buy_' + id, station: 'trade_' + g.from, skill: 'merchanting', lvl: g.lvl, xp: 0, in: [['coins', g.cost]], out: [id, 1], btn: 'Buy',
    can: () => lvl('merchanting') >= g.lvl && invCount('coins') >= g.cost && invFree() > 0,
    run: () => { if (lvl('merchanting') < g.lvl) { msg(`You need a Merchanting level of ${g.lvl} to deal in ${g.name.toLowerCase()}.`); return; }
      if (invCount('coins') < g.cost) { msg('You cannot afford that.'); return; } if (!invFree()) { msg('You have no room to carry any more.'); return; }
      removeItem('coins', g.cost); addItem(id); Sfx.play('coin'); msg(`You buy ${LOAD[id] || g.name.toLowerCase()} for ${g.cost} coins. Sell them at ${POSTS[g.to]}.`, 'dim'); } });
}
XOBJ.tradepost = { name: () => 'Trading post', verb: () => 'Trade', desc: o => `The trading counter of ${POSTS[o.k]}. Buy goods here to sell at the other post, or sell what you have brought.`, use: o => { face(P, o.x, o.y); tradePost(o); } };

// ============================== shops, teachers and the hooks ==============================
Object.assign(SHOPS, {
  glass: { name: "Ione's Sandkilns", stock: ['blowpipe', 'spade', 'sand', 'seaweed', 'soda_ash'] },
  mason: { name: "Gorran's Yard", stock: ['chisel', 'bronze_pickaxe', 'limestone', 'pail'] },
  weave: { name: "Maud's Mill", stock: ['shears', 'wool'] },
  gemcut: { name: "Ottilie's Gems", stock: ['chisel', 'uncut_opal'] },
  tinker: { name: "Nodd's Bits and Bobs", stock: ['tinker_tools', 'scrap_metal'] },
  scribe: { name: "Aldous's Stationery", stock: ['quill', 'reeds', 'inkcap', 'paper', 'ink'] },
  candles: { name: "Bess's Chandlery", stock: ['wick', 'raw_beef', 'tallow', 'honeycomb'] },
  dive: { name: "Marisol's Dive Shed", stock: ['knife', 'cooked_trout'] },
  caves: { name: "Dunstan's Caving Gear", stock: ['tallow_candle', 'beeswax_candle', 'bronze_pickaxe', 'bread'] },
  shrooms: { name: "Thistle's Spores", stock: ['button_spores'] },
  bard: { name: "Lirra's Instruments", stock: ['reed_pipe', 'bread'] },
  stars: { name: "Orrin's Star Supplies", stock: ['paper', 'ink', 'star_notes'] },
  wards: { name: "Sefa's Wards", stock: ['chalk'] },
});
LESSONS.push(
  ['glassblowing', 'glassblower', 'The Sandkilns, on the dunes of the south shore', 'Dig sand and gather seaweed, burn the weed to soda ash and melt glass at the furnace, then blow a glass bead at the bench.'],
  ['masonry', 'mason', 'Tor Quarry, south-west of Kettleby', "Quarry some limestone, then carve it into a limestone brick at the mason's bench."],
  ['weaving', 'weaver', "Maud's Mill, by the Kettleby pastures", 'Spin your wool into yarn at the spinning wheel, then weave the yarn into wool cloth on the loom.'],
  ['gemcutting', 'gemcutter', 'The gem cutter\'s hut, above Tor Quarry', 'Cut your rough opal with a chisel at the gem bench, then show Ottilie the cut stone.'],
  ['tinkering', 'tinker', "The tinker's workshop, Kettleby", 'Build a cog at the tinker\'s bench.'],
  ['scribing', 'scribe', 'The scriptorium, Kettleby', 'Press reeds into paper, make ink from an inkcap at a scribe\'s desk, then write some field notes there.'],
  ['candlemaking', 'chandler', 'The chandlery, Kettleby', 'Render raw beef into tallow in the rendering pot, then dip a tallow candle at the dipping vat.'],
  ['diving', 'diver', 'The Pearl Bay pier, past the Sandkilns', 'Dive in the shallows off the pier until you bring up an oyster, then open it with your knife.'],
  ['spelunking', 'caver', 'The cave mouth, in Tor Quarry', 'Go down into the caves and make a whole loop of the upper passages: the squeeze, the boulder and the ledge.'],
  ['mycology', 'mycologist', 'Thistle\'s hut, in the Reedmere', 'Pick some button mushrooms, then sow spores in one of the mushroom beds by her hut.'],
  ['astronomy', 'stargazer', "The observatory on Gazer's Knoll, east of Kettleby", 'Observe through a telescope until you have a star note, then draw a sky sketch at the star desk.'],
  ['performance', 'bard', 'The bandstand, Kettleby square', 'Play your reed pipe at the bandstand until someone in the crowd tips you.'],
  ['warding', 'warden', "The warden's hut, at the edge of Gloomdell", "Draw a chalk ward at the warden's table, then banish a faint light with it."],
  ['merchanting', 'factor', 'The trading post, Kettleby', 'Buy a bale of wool from Factor Quill in Kettleby, carry it to the trading post on Emberhollow square and sell it there.'],
);
Object.assign(TEACH, {
  glassblowing: [['Sand, weed and fire, that is all glass is.',
    'Tap a sand pit on the dunes and pick Dig: you need this spade. Then tap the seaweed on the rocks down by the water and pick Gather.',
    'Tap my furnace and pick Use. Burn the seaweed to soda ash first, then melt a heap of sand with a lump of ash into molten glass.',
    'Then tap a glassblowing bench, pick Use, and blow the glass with your blowpipe. Beads are the easiest. Bring me your first bead, so I can see it.',
    'After beads come vials, bottles and lenses. Lenses go to the tinkers and stargazers, and the finest pieces need crystal from the deep caves.'], [['blowpipe', 1], ['spade', 1]]],
  masonry: [['Every wall on this island came out of a quarry like this one. Limestone first; sandstone, granite and marble as your arm gets stronger.',
    'Tap a pale limestone face in the pit and pick Quarry. Any pickaxe will do; here is one, if you have none of your own.',
    "Then tap my mason's bench, pick Use, and carve the lump into a limestone brick with this chisel. Bring me your first brick, so I can check its corners.",
    'After bricks come blocks, millstones, pillars and statues. Builders want the bricks and blocks for hearths and altars.',
    'Limestone makes chalk too. Warden Sefa can never get enough of it.'], [['chisel', 1], ['bronze_pickaxe', 1]]],
  weaving: [['Sheep give wool and the field gives flax, and neither is any use until it is spun.',
    'Here is a little wool to start. Tap my spinning wheel and pick Spin, then choose yarn. One fleece spins one ball.',
    'Two balls of yarn make a length of wool cloth. Tap the loom, pick Weave and choose wool cloth.',
    'Bring the cloth to me and I will see how even your weave is.',
    'For more wool, shear a sheep in the pasture with those shears; Hester at the farm will tell you all about the sheep. Pull flax in the field to the east, and spin it into linen thread.',
    'Later come caps and scarves, linen and sailcloth, rugs, robes and tapestries. And bring me silk, if you ever find any.'], [['shears', 1], ['wool', 2]]],
  gemcutting: [['A rough gem looks like gravel. A cut one is worth ten times as much.',
    'Here is a rough opal and a chisel. Tap my gem bench, pick Use and choose the opal. The vice holds it, the chisel takes off the dull rind, the wheel brings up the fire.',
    'Bring the cut stone back and let me look at it through the loupe.',
    'Opals first, then jade and topaz, and sapphires, emeralds, rubies and diamonds as your hand steadies.',
    'No gems are dug on this island: buy rough opals from me. On the mainland the quarry gem veins give the common stones, and the deep caves hide starstones.',
    'A cut gem on a linen cord makes a pendant. Maud spins the thread. With silver or gold, the bench beside it makes rings and more.'], [['chisel', 1], ['uncut_opal', 1]]],
  tinkering: [['Nothing is ever really broken. It is just waiting for a tinker.',
    "Here are two bits of scrap. Tap my bench, pick Use and choose Cog: two bits of scrap make one. Tinker's tools work straight from your bag.",
    'Bring the cog back to me and I will see if it turns true.',
    'When you run out of scrap, rummage through the heaps out back, behind the workshop. Tap a heap and pick Rummage. Mostly scrap, and now and then a cog or a spring.',
    'Cogs first, then springs. Later come clockwork mice, lanterns, music boxes, spyglasses, and diving helmets for the divers.'], [['tinker_tools', 1], ['scrap_metal', 2]]],
  scribing: [['A scroll written well can carry you across the island in a breath.',
    'First, paper. Tap the paper press at the back and pick Press: two reeds make a sheet.',
    'Then ink. Tap either desk and make ink: one inkcap mushroom gives four pots.',
    'Now write. With your quill in your pack, use a desk again and write field notes: a sheet of paper and a pot of ink. Bring them to me.',
    'Reeds grow in the Reedmere to the west, and inkcaps come up in the damp there too. Or buy them here.',
    'Later come the travel scrolls: Emberhollow, Kettleby, the dock and further. Read one and off you go, but each is only good once.'], [['quill', 1], ['reeds', 2], ['inkcap', 1]]],
  candlemaking: [['A good candle is a little piece of the sun you can carry into the dark. The cavers buy all I make.',
    'Tap my rendering pot, pick Use, and render this raw beef down into tallow.',
    'Then tap the dipping vat, pick Use, and dip a tallow candle: a lump of tallow and a wick. Bring me your first candle, so I can see it burn.',
    'Beeswax comes from honeycomb, and burns cleaner. Later you can plait your own wicks from yarn, in the pot.',
    'Scented candles sell well. Storm candles and glowcap candles last longest in the caves.'], [['raw_beef', 1], ['wick', 2]]],
  diving: [['Pearl Bay is the best diving on the island, if you can hold your breath.',
    'Walk out along the pier, tap the shallows beside it and pick Dive. You keep diving until you stop or your pack is full.',
    'You will come up for air now and then, and dive again by yourself. Sand, weed, sea glass and sponges come up, and oysters.',
    'When you bring up an oyster, tap it in your pack and pick Open, with this knife. Sometimes there is a pearl inside. Open one for me.',
    'Further out are the kelp, the coral, the drop-off and the trench. The deepest two need a diving helmet.'], [['knife', 1]]],
  spelunking: [['Down there it is cold, tight and dark, and I love every inch of it.',
    'The cave mouth is just here: tap it and pick Enter. The upper passages are a loop. Tap the squeeze and pick Squeeze-through, climb over the fallen boulder, then edge along the narrow ledge.',
    'Do all three in a row and you have made a loop. Loops are where the real learning is. Make one for me.',
    'Every chamber has a low passage back to the main cavern, if you get stuck, and the knotted rope there takes you back up to daylight.',
    'The lower and deep passages are dark, so carry a light: here are two candles. Candles gutter out down there; a lantern lasts. Watch for crystals in the walls, and glowcaps.'], [['tallow_candle', 2]]],
  mycology: [['The Reedmere is the best mushroom ground on the island. Damp, dark and rotten, just how they like it.',
    'Button mushrooms grow in the grass just west of my hut. Tap a clump and pick Pick.',
    'Now and then you shake loose some spores. Here are two twists of button spores to start you off.',
    'Then tap one of my mushroom beds, the dark beds beside the hut, and pick Sow. Come back in a few minutes and pick a whole crop.',
    'Out in the wider world there are inkcaps for ink, golden chanterelles, ghostcaps where the dead walk, glowcaps in the caves and ember fungus deeper still.'], [['button_spores', 2]]],
  astronomy: [['The sky is a map, if you know how to read it.',
    'Tap one of my telescopes and pick Observe. Keep looking: every so often you will spot something worth writing down, and you get a star note.',
    'At night you will find the constellations. The first time you chart one, its light lifts one of your skills for a while. The Lantern is the first; the rest need a sharper eye.',
    'In the day there is only the sun and the pale moons to study through the dark glass. You will get notes now and then, but fewer.',
    'Once you have a note, take it to my desk with this paper and ink and draw a sky sketch. Bring the sketch to me.',
    'Later, five notes make a proper star chart, and a spyglass from the tinkers helps you see further.'], [['paper', 1], ['ink', 1]]],
  performance: [['Folk will pay for a good tune. Folk will pay you to stop a bad one, too.',
    'Tap the bandstand and pick Perform. Up there the whole square can hear you, and folk come over from further off.',
    'Keep playing. Now and then you will fumble a note; do not stop, just carry on. The people listening drift closer, and when one has heard enough they walk up and drop a coin in your hat.',
    'Earn one tip up there and I will call you a musician. You can play anywhere, too: press and hold on yourself (or tap your instrument in your bag) and pick Play. But coins only come from people who can hear you.',
    'This reed pipe is all you need to start. Later come the lute, the fiddle and the harp, each sweeter and better paid. The joiners make the pipes and lute bodies, and the tinkers string them.',
    'Practise, practise, practise.'], [['reed_pipe', 1]]],
  warding: [['Lights drift over Gloomdell. Old islanders, they say, who never went to their rest.',
    'Here are four sticks of chalk. Tap my table, pick Use and choose Chalk ward: two sticks draw one ward.',
    'Then walk out to the faint lights, just west of the hut among the graves. Tap one and pick Banish, and hold your ward up to it.',
    'Each ward is used up when you banish with it, and the light drifts back after a while. Draw another and send it off again.',
    'Out in the world the lights grow stronger: restless, wailing, grave and dread lights. Those want salt, iron, ghost and orb wards.'], [['chalk', 4]]],
  merchanting: [['Buy where it is cheap, sell where it is dear. That is the whole of trade.',
    'Pick Trade-goods with me, or tap my trading post, and buy a bale of wool. Thirty coins here; it fetches forty-five in Emberhollow.',
    'Carry it down the road to the trading post on Emberhollow square, by the market stalls, and tap it. Anything you have brought from here, it buys off you.',
    'Then buy their grain there and bring it back to me. Each load fills a space in your pack, so the more room you keep, the more you can carry in one trip.',
    'Better goods cost more and pay more: fish and candles, tools and glass, ale and cloth, all the way up to lace and star maps. You need a sharper head for those.'], []],
});
Object.assign(NPCS, {
  glassblower: { name: 'Glassblower Ione', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Her cheeks are puffed from years of blowing glass.',
    act: [() => teach('glassblower'), () => UI.openShop('glass'), () => UI.talk('Glassblower Ione', ['Sand pits on the dunes, weed on the rocks. Burn, melt, blow.', 'Mind the furnace. Molten glass is hotter than anything in a smithy.', 'A pit runs out after a while, and the weed needs time to wash up again. Move along the dunes.', 'Herbalists want vials, the fishers want floats, Tinker Nodd wants lenses. A glassblower is never short of work.', 'Bring me crystal shards from the caves if you want to make something really special.'])] },
  mason: { name: 'Mason Gorran', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Covered in stone dust from head to toe.',
    act: [() => teach('mason'), () => UI.openShop('mason'), () => UI.talk('Mason Gorran', ['This quarry gives limestone. Sandstone, granite and marble wait in the mainland quarries.', 'Potting is mason work too: clay from the mine, a pail of well water to soften it, then shape it at my bench. Pim wants every pot and pie dish you can make.', 'A face gives out after a while. Move on to the next, and it will be ready again by the time you come back.', 'Square corners and a flat face. That is all a good brick is, and it takes years to get right.', 'Mind the edge of the pit.'])] },
  weaver: { name: 'Weaver Maud', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'She knits while she talks, and talks a great deal.',
    act: [() => teach('weaver'), () => UI.openShop('weave'), () => UI.talk('Weaver Maud', ['The sheep are in the pasture, the flax is in the field to the east.', 'A sheep needs a while to grow its wool back. Be patient with them.', 'Chandler Bess plaits her wicks from my yarn. Ottilie strings her pendants on my linen thread.', 'The shipwrights will want sailcloth by the bolt, once you can weave it.', 'Keep your tension even and your cloth will be even. Rush it and it puckers.'])] },
  gemcutter: { name: 'Gemcutter Ottilie', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'A jeweller\'s loupe is screwed into one eye.',
    act: [() => teach('gemcutter'), () => UI.openShop('gemcut'), () => UI.talk('Gemcutter Ottilie', ['On the mainland the gem veins lie in the quarry. Here the mine gives up the odd gem, and my opals do for practice.', 'They say starstones fall from the sky and work their way down into the deep caves.', 'Never rush a cut. A slipped chisel turns a ruby into gravel.', 'Aldous grinds my topaz for the gold on his illuminated pages.', 'Hold a cut opal to the light. See the fire move? That is what folk pay for.'])] },
  tinker: { name: 'Tinker Nodd', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Half a clock is sticking out of his pocket.',
    act: [() => teach('tinker'), () => UI.openShop('tinker'), () => UI.talk('Tinker Nodd', ['The scrap heaps fill up again. People throw out the most wonderful things.', 'A lantern needs a glass lens from Glassblower Ione on the dunes, and a candle from Chandler Bess.', 'The big work wants proper bars from a smith: iron for a lantern, steel for a spyglass or a diving helmet.', "Marisol's divers can only go so deep without one of my helmets.", 'Orrin wants a spyglass. I keep telling him to find me a star lens first.', 'Lose your tools and I will sell you another set. Scrap too, if the heaps are picked clean.'])] },
  scribe: { name: 'Scribe Aldous', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Ink on his fingers, ink on his nose, ink everywhere.',
    act: [() => teach('scribe'), () => UI.openShop('scribe'), () => UI.talk('Scribe Aldous', ['Reeds from the pools in the Reedmere. Inkcaps I keep on my shelf, if you need one. Paper in the press, ink at the desk.', 'A teleport scroll is only good once. Write plenty.', 'Collectors pay for neat field notes. Smudge them and they pay for nothing.', 'Out in the world, mycologists grow inkcaps in their beds. Thistle can tell you about that.', 'One day you may bind a whole book: leather from the tanner, and gold and gem colours for the pages.', 'Star charts from Orrin, scrolls from me. Between us we could map the whole world.'])] },
  chandler: { name: 'Chandler Bess', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'She smells of warm wax and honey.',
    act: [() => teach('chandler'), () => UI.openShop('candles'), () => UI.talk('Chandler Bess', ['Raw beef from the cows, honeycomb from the hives at the farm. Wicks from yarn.', 'Tallow smokes and smells, but it is cheap. Beeswax is what the chapel wants.', 'Dip slowly. Too fast and the wax runs off before it sets.', 'The cavers will thank you for a good candle.'])] },
  diver: { name: 'Diver Marisol', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Salt in her hair and a shell on a string round her neck.',
    act: [() => teach('diver'), () => UI.openShop('dive'), () => UI.talk('Diver Marisol', ['These are all shallows. The deep dives are off the mainland coast.', 'A strong swimmer stays down longer. Agility helps your breath, they say.', 'Oyster meat cooks up nicely, and a pearl is worth a good deal to a jeweller.', 'Tinker Nodd makes diving helmets. You will want one for the drop-off.'])] },
  caver: { name: 'Caver Dunstan', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Muddy from boots to helmet, and grinning.',
    act: [() => teach('caver'), () => UI.openShop('caves'), () => UI.talk('Caver Dunstan', ['If you get stuck down there, look for a low passage back to the main cavern. There is always one.', 'Squeezing and climbing work your legs as much as your nerve. You will find your Agility comes along too.', 'Chip the crystal clusters with a pickaxe. Glassblower Ione sets the clear shards in her finest work.', 'On the mainland the caves go much deeper, past sumps and down to the lower caverns. Bring a good light.'])] },
  mycologist: { name: 'Mycologist Thistle', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'A tiny, mossy person with a basket of mushrooms.',
    act: [() => teach('mycologist'), () => UI.openShop('shrooms'), () => UI.talk('Mycologist Thistle', ['My beds are beside the hut. Sow, wait, pick. Mushrooms are patient things.', 'On the mainland, ghostcaps grow where the dead walk. Do not linger there after dark.', 'Keep back a few spores from every crop. Then you never have to go looking again.', 'Aldous makes his ink from my inkcaps. Bess wants glowcaps for her lanterns, and the wardens want ghostcaps.', 'A button mushroom on a stick, roasted over a fire. Nothing better on a wet fen evening.', 'Mind the pools. The fen looks like grass right up until it is water.'])] },
  stargazer: { name: 'Stargazer Orrin', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'He squints at you as if you were very far away.',
    act: [() => teach('stargazer'), () => UI.openShop('stars'), () => UI.talk('Stargazer Orrin', [`You have charted ${Object.keys(stars()).length} of ${STARS.length} constellations.`, 'Come back at night. The sky is wasted on the daytime.', 'Each constellation looks after a trade: the Heron for fishers, the Anvil for smiths, the Kettle for cooks. Chart one and it lends you a little of its luck.', 'Star charts go to the scribes. They bind them into atlases.', 'A clear-eye draught from the herbalist sharpens your sight for the stars. Scribes swear by it too.'])] },
  bard: { name: 'Bard Lirra', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'She hums constantly, and always in tune.',
    act: [() => teach('bard'), () => UI.openShop('bard'), () => UI.talk('Bard Lirra', ['The bandstand is yours whenever I am resting my fingers.', 'A harp, now. A harp will make them weep.', 'Play where people are. A tune in an empty field earns you nothing but sore lips.', 'The better you get, the better the tune: a jig first, then a fishing song, a ballad, a reel. One day, a song of your own.', 'Lose that pipe and I will sell you another. Out in the world the joiners carve them from reeds.', 'A good crowd tips more at the bandstand than anywhere else. Folk like a stage.'])] },
  warden: { name: 'Warden Sefa', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Pale, calm, and wrapped in a grey cloak.',
    act: [() => teach('warden'), () => UI.openShop('wards'), () => UI.talk('Warden Sefa', ['The faint lights are just west of the hut, among the graves. Nothing stronger wanders here.', 'They come back. They always come back.', 'Speaking the words is a kind of prayer. Banish enough lights and you will find your Prayer comes along too.', 'Mason Gorran cuts my chalk from limestone. I buy all he will sell me.', 'Salt wards want sea salt from the pans on the dunes, and paper from Aldous.', 'Now and then a light leaves a few old coins behind, where it was. Whoever it was, they paid their way.'])] },
  factor: { name: 'Factor Quill', opts: ['Learn', 'Trade-goods', 'Talk-to'], desc: 'A ledger under one arm, a pen behind each ear.',
    act: [() => teach('factor'), () => tradePost({ k: 'larkford', x: P.x, y: P.y }), () => UI.talk('Factor Quill', ['Goods from here sell in Emberhollow, at the trading post on the square. Their goods sell here.', 'The better you are at this, the better price you get.', 'Never walk back empty-handed. Sell, buy, and carry the next load home.', 'A good tune softens a buyer. Folk who know you from the bandstand pay a little more.', 'Out on the mainland there are ports and caravans. Bigger roads, bigger profits, bigger risks.'])] },
});
Object.assign(OBJ_NAME, { glassworks: 'Glassworks', haypile: 'Hay', gravestone: 'Grave', reeds: 'Reeds', dune: 'Dune grass' });

// the Skills tab explains the new skills
{
  const tips = UI.skillTips;
  UI.skillTips = function (s) {
    const L = lvl(s), nx = UI.nx(L);
    const rec = st => RECIPES.filter(r => r.station === st && r.skill === s).map(r => [r.lvl, ITEMS[r.out[0]].name.toLowerCase()]);
    switch (s) {
      case 'glassblowing': return 'Dig sand and gather seaweed on the dunes, make glass at the Sandkilns furnace and blow it at the bench. ' + nx(rec('glassbench'));
      case 'masonry': return 'Quarry stone in Tor Quarry and dress it at the mason\'s bench with a chisel. Mine clay in the island mine, soften it with a pail of water from a well, and shape it into pots, bowls and pie dishes for the kitchen. ' + nx([...STONES.map(s => [s[2], s[1].toLowerCase()]), ...rec('masonbench')]);
      case 'weaving': return 'Shear sheep and pull flax by the Kettleby pastures, spin thread, rope and crossbow string at the wheel, and weave at the loom. ' + nx([...rec('spinwheel'), ...rec('loom')]);
      case 'gemcutting': return 'Cut gems with a chisel at a gem bench. At a jeweller\'s bench, set them in silver and gold: rings, necklaces, amulets, circlets and bolt tips. ' + nx([...rec('gembench'), ...rec('jewelbench')]);
      case 'tinkering': return 'Rummage the scrap heaps and build clockwork at the tinker\'s bench in Kettleby. ' + nx(rec('tinkerbench'));
      case 'scribing': return 'Press reed paper, make ink from inkcaps, and write scrolls at a scribe\'s desk. Read a teleport scroll to travel. ' + nx(rec('scribedesk'));
      case 'candlemaking': return 'Render tallow and wax and dip candles at the Kettleby chandlery. Candles light the caves. ' + nx(rec('dipvat'));
      case 'diving': return 'Dive from the Pearl Bay pier past the Sandkilns. ' + nx((() => { const firstHelm = Math.min(...Object.values(DIVES).filter(d => d.helmet).map(d => d.lvl)); return Object.values(DIVES).map(d => [d.lvl, nameCase(d.name) + (d.helmet && d.lvl === firstHelm ? ' (from here on, sites need a diving helmet)' : '')]); })());
      case 'spelunking': return 'Squeeze, climb and wade through the caves under Tor Quarry. The lower and deep passages need a light. ' + nx(Object.values(CAVES).map(c => [c.lvl, c.name.toLowerCase()]));
      case 'mycology': return 'Pick mushrooms in the Reedmere and grow them from spores in Thistle\'s beds. ' + nx(FUNGI.map(f => [f[2], plural(nameCase(f[1]))]));
      case 'astronomy': return `Observe the night sky from the telescopes on Gazer's Knoll. ${Object.keys(stars()).length} of ${STARS.length} constellations charted. ` + nx(STARS.map(s => [s[2], s[1]]));
      case 'performance': return 'Play at the bandstand in Kettleby square for xp and tips. ' + nx(INSTR.map(i => [i[2], 'the ' + i[1].toLowerCase()]));
      case 'warding': return 'Draw wards at the warden\'s table and banish the lights in Gloomdell. ' + nx(Object.values(WISPS).map(w => [w[0], w[3].toLowerCase() + 's']));
      case 'merchanting': return 'Carry goods between the Kettleby and Emberhollow trading posts. ' + nx(GOODS.map(g => [g[0], g[1][1].toLowerCase() + ' and ' + g[2][1].toLowerCase()]));
    }
    return tips.call(this, s);
  };
  ONGOING.push(() => Object.keys(stars()).length && { on: false, title: 'The night sky', small: `${Object.keys(stars()).length} / ${STARS.length} charted`, text: "Observe the stars from Gazer's Knoll, at night." });
}

// how a batch of these reads in messages ("You render 2 lumps of tallow.")
Object.entries({ wool: 'fleeces of wool', flax: 'bundles of flax', wool_cloth: 'lengths of wool cloth', linen_cloth: 'lengths of linen cloth', sailcloth: 'bolts of sailcloth', silk_cloth: 'lengths of silk cloth', tallow: 'lumps of tallow', beeswax: 'cakes of beeswax', chalk: 'sticks of chalk', paper: 'sheets of paper', ink: 'pots of ink', sea_salt: 'handfuls of sea salt', sand: 'heaps of sand', molten_glass: 'gobs of molten glass', soda_ash: 'lumps of soda ash', seaweed: 'clumps of seaweed', limestone: 'lumps of limestone', sandstone: 'lumps of sandstone', granite: 'lumps of granite', marble: 'lumps of marble' })
  .forEach(([id, s]) => { if (ITEMS[id]) { ITEMS[id].many = s; ITEMS[id].one = an(s.replace(/^(\w+)s /, '$1 ')); } });
if (ITEMS.shears) ITEMS.shears.one = 'a pair of shears'; // and one of them: "a heap of sand"
if (ITEMS.tinker_tools) ITEMS.tinker_tools.one = "a set of tinker's tools"; if (ITEMS.scrap_metal) { ITEMS.scrap_metal.one = 'a bit of scrap metal'; ITEMS.scrap_metal.many = 'bits of scrap metal'; }

// ============================== ICON PASS ==============================
// Items that used to share one picture each get their own.
(() => {
  const set = (id, ic) => { if (ITEMS[id]) ITEMS[id].icon = ic; };
  Object.entries({
    crowned_coin: ['crowncoin'], cooked_rabbit: ['meat', '#b87a4a'], antler_charm: ['antler'], bone_comb: ['comb'],
    rune_tablet: ['tablet', '#b080e0'], task_skip: ['scroll', '#7a4ab0'], smugglers_ledger: ['book', '#3a3a44'], sealed_scroll: ['scroll', '#c0392b'],
    moon_chalice: ['chalice', '#c8d8e8'],
    // furniture kits for your house
    f_bench: ['bench', '#c9965a'], f_oak_bench: ['bench', '#a8733a'], f_maple_settle: ['bench', '#d8a860', 1],
    f_table: ['table', '#c9965a'], f_oak_table: ['table', '#a8733a'], f_maple_table: ['table', '#d8a860'],
    f_firepit: ['hearth', '#8b8a94'], f_stone_hearth: ['hearth', '#b0aba4'], f_iron_range: ['hearth', '#55525a'],
    f_workbench: ['workbench', '#8a5a2b'], f_oak_workbench: ['workbench', '#a8733a'],
    f_larder: ['larder', '#8a5a2b'], f_oak_larder: ['larder', '#a8733a'], f_maple_larder: ['larder', '#d8a860'],
    f_oak_altar: ['altar', '#d8d2c4'], f_maple_altar: ['altar', '#f4e8c8'], f_portal: ['portal', '#7fa8ff'], f_grand_portal: ['portal', '#c890ff'],
    // trade goods: their wares with a shipping tag
    grain_sacks: ['tagged', 'sack', '#d8c08a'], smoked_fish: ['tagged', 'fish', '#a86a3a'], iron_tools: ['tagged', 'pickaxe', '#8b8f99'],
    fine_ale: ['tagged', 'tankard', '#e8a020'], cheese_wheels: ['tagged', 'cheese'], village_lace: ['tagged', 'cloth', '#f4f0f0'],
    wool_bales: ['tagged', 'yarn', '#f0ead8'], candle_boxes: ['tagged', 'candle', '#f0e0b0'], glassware: ['tagged', 'glass', '#8fd0e0'],
    dyed_cloth: ['tagged', 'cloth', '#c04a6a'], marble_goods: ['tagged', 'block', '#eeeae6'], star_maps: ['tagged', 'map'],
    // rough stone and what is cut from it
    limestone: ['stone', '#d8d2c0'], sandstone: ['stone', '#d8a870'], granite: ['stone', '#8a8690'], marble: ['stone', '#eeeae6'], stone_brick: ['bricks', '#d8d2c0'],
    // tinkers' work
    cog: ['gear', '#c9a23a'], spring: ['spring', '#a0a0b0'], spyglass: ['spyglass'], diving_helmet: ['divehelm'],
    clockwork_mouse: ['mouse', '#a0a0b0'], clockwork_bird: ['bird', '#7fd8ea'], orrery: ['orrery'],
    // paper, notes and books; each teleport scroll has its own coloured seal
    paper: ['paper'], field_notes: ['notes'], star_notes: ['notes', '#5a70c0'], illuminated_page: ['page'], bound_book: ['book', '#8a3a2a'],
    scroll_village: ['scroll', '#e8a020'], scroll_larkford: ['scroll', '#6a9ae8'], scroll_dock: ['scroll', '#2a6ab0'],
    scroll_fen: ['scroll', '#4c8a3a'], scroll_dunes: ['scroll', '#d8b060'], scroll_highlands: ['scroll', '#8a8690'],
  }).forEach(([id, ic]) => set(id, ic));
  // glass and carved stone each get their own shape, keeping their colour
  const keep = (id, shape, extra) => { if (ITEMS[id]) ITEMS[id].icon = [shape, ITEMS[id].icon[1] || '#c8d8e8'].concat(extra || []); };
  keep('glass_bead', 'beads'); keep('glass_lens', 'lens'); keep('star_lens', 'lens', [1]); keep('glass_float', 'floatball'); keep('glass_orb', 'orb'); keep('crystal_vase', 'vase');
  keep('millstone', 'millstone'); keep('stone_pillar', 'pillar'); keep('marble_bust', 'bust'); keep('gargoyle', 'gargoyle');
  keep('fiddle', 'fiddle'); keep('harp', 'harp'); keep('woven_rug', 'rug'); keep('tapestry', 'tapestry'); keep('wool_scarf', 'scarf');
  set('reed_pipe', ['panpipe']); set('music_box', ['musicbox']); set('scrap_metal', ['scrap']); set('crystal_shard', ['shard', '#d8f0ff']);
  set('stained_glass', ['pane']); set('molten_glass', ['molten']); set('shears', ['shears']); set('f_pool', ['pool']);
  // a beast's calling whistle, in the colour of its egg or kit
  for (const id in ITEMS) if (id.startsWith('call_')) ITEMS[id].icon = ['whistle', ITEMS[id].icon[1] || '#a8733a'];
})();
