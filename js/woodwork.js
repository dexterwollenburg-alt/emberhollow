'use strict';
// Emberhollow - Woodworking, and the benches that each trade works at.
// The old catch-all "workbench" is now the woodworking bench: wooden shields, instruments and wooden tools are made
// there, and they train Woodworking (Fletching keeps bows and arrows, carved with a knife). Every other trade has its
// own place to work: leather at the leatherworking bench (Leatherworking), metal tools at the anvil (Smithing),
// charged staves at the runic workbench (Runecrafting), jewellery at the jeweller's bench (Gemcutting) and cloth
// at the loom (Weaving). What a bench makes is sorted into tabs by kind: weapons, armour, clothing, tools and so on.

// ---------- the skill ----------
{
  const i = SKILLS.findIndex(s => s.id === 'fletching') + 1;
  SKILLS.splice(i, 0, { id: 'woodworking', name: 'Woodworking' }); SKILL_NAME.woodworking = 'Woodworking'; SKILL_ICON.woodworking = ['workbench', '#9a6a3a'];
}
def('wooden_shield', 'Wooden shield', ['shield', '#8a5a2b'], 18, { equip: { slot: 'shield', def: 1 }, col: '#8a5a2b', desc: 'Two logs split, planed and pegged into a round shield. It will turn a blow or two.' });
OBJ_NAME.workbench = 'Woodworking bench';

// ---------- moving each recipe to the bench and the skill it belongs to ----------
const rehome = (id, station, skill, extra) => { const r = RECIPES.find(r => r.id === id); if (r) Object.assign(r, { station, skill }, extra || {}); };
RECIPES.push({ id: 'wood_wooden_shield', station: 'workbench', skill: 'woodworking', lvl: 1, xp: 15, in: [['logs', 2]], out: ['wooden_shield', 1], ticks: 4, tool: 'saw', verb: 'make' });
rehome('craft_reed_pipe', 'workbench', 'woodworking', { lvl: 3 });
for (const id of ['saw_lute_body', 'saw_fiddle_body', 'saw_harp_frame', 'craft_lute', 'craft_fiddle', 'craft_harp', 'craft_box_trap']) rehome(id, 'workbench', 'woodworking');
// a lobster cage is a cage of iron wire: hammered out at the anvil
rehome('craft_lobster_cage', 'anvil', 'smithing', { in: [['iron_bar', 1]], tool: null, verb: 'smith' });
rehome('craft_gale_staff', 'runebench', 'runecraft'); rehome('craft_ember_staff', 'runebench', 'runecraft');
rehome('craft_pearl_necklace', 'jewelbench', 'gemcutting');
for (const r of RECIPES) if (/^pendant_/.test(r.id)) { r.station = 'jewelbench'; r.tool = null; }
station('runebench', 'Runic workbench', 'A dark stone bench cut with glowing signs. Staves are charged here with runes.', 'Runic workbench - what would you like to charge?');
station('jewelbench', "Jeweller's bench", 'A bench with a pin vice, fine pliers and spools of cord, for setting gems into jewellery.', "Jeweller's bench - what would you like to make?");

// ---------- tabs: what kind of thing a recipe makes ----------
const MAKE_TABS = ['Weapons', 'Armour', 'Clothing', 'Jewellery', 'Tools', 'Instruments', 'Food', 'Potions', 'Materials'];
const INSTRUMENTS = new Set(['reed_pipe', 'lute', 'fiddle', 'harp', 'lute_body', 'fiddle_body', 'harp_frame']);
function makeTab(r) {
  const id = r.out[0], it = ITEMS[id] || {}, e = it.equip;
  if (INSTRUMENTS.has(id)) return 'Instruments';
  if (e && (e.slot === 'neck' || e.slot === 'ring') && /pendant|necklace|amulet|ring|charm/.test(id)) return 'Jewellery';
  if (e && (e.slot === 'weapon' || e.slot === 'ammo') || /arrow|bow$|_bow|staff/.test(id)) return 'Weapons';
  if (e && e.def) return /wool|cloth|robe|hat|scarf|cap|skirt/.test(id) && !/leather|fur|badger/.test(id) ? 'Clothing' : 'Armour';
  if (e) return 'Clothing';
  if ((typeof KIT_TOOLS !== 'undefined' && KIT_TOOLS.has(id)) || RECIPES.some(x => x.tool === id) || /cage|trap|net|rod|harpoon|tools|pickaxe|axe$/.test(id)) return 'Tools';
  if (it.heal) return /draught|brew|potion|tonic/.test(id) || r.skill === 'herblore' ? 'Potions' : 'Food';
  return 'Materials';
}

// ---------- the teacher: Joiner Rowan's bench at the Woodsman's Camp ----------
LESSONS.push(['woodworking', 'joiner', "Woodsman's Camp, West Woods", 'Make a wooden shield at the woodworking bench.']);
TEACH.woodworking = [['Logs are good for more than burning. With a saw and a steady hand they become shields, tools, traps and instruments.',
  'Tap my woodworking bench, pick Make, and choose Wooden shield. Two logs is all it takes. Then bring it to me.',
  'The bench sorts what you can make into tabs: weapons, armour, tools, instruments. Lutes and fiddles take sawn bodies, strings and pegs, once you have the skill.',
  'Bows and arrows are the bowyer\'s trade, carved with a knife. Mine is the saw.'], [['saw', 1], ['logs', 2]]];
NPCS.joiner = { name: 'Joiner Rowan', opts: ['Learn', 'Talk-to'], desc: 'Curls of wood shavings are caught in the joiner\'s sleeves.',
  act: [() => teach('joiner'), () => UI.talk('Joiner Rowan', ['Measure twice, saw once. And never saw towards your thumb.', 'Oak makes better lute bodies, maple better fiddles. Pine is for practice and for burning.'])] };
