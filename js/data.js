'use strict';
// Emberhollow - game data: skills, items, recipes, resources, monsters, shops, quests.
const TICK_MS = 600, INV_SIZE = 28;
const XP_RATE = 1;   // every xp reward is multiplied by this. 1 = slow and classic, higher = faster levelling.

const SKILLS = [
  ['attack', 'Attack'], ['strength', 'Strength'], ['defence', 'Defence'], ['ranged', 'Ranged'], ['prayer', 'Prayer'], ['hitpoints', 'Hitpoints'],
  ['woodcutting', 'Woodcutting'], ['mining', 'Mining'], ['fishing', 'Fishing'], ['cooking', 'Cooking'],
  ['smithing', 'Smithing'], ['leatherworking', 'Leatherworking'], ['firemaking', 'Firemaking'], ['fletching', 'Fletching'], ['thieving', 'Thieving'],
].map(([id, name]) => ({ id, name }));
const SKILL_NAME = {}; SKILLS.forEach(s => SKILL_NAME[s.id] = s.name);
// the plural of a name, for guide and tip lines: "fox" -> "foxes", "goose" -> "geese". It works on the last word, keeping case
function plural(name) {
  const s = String(name), m = /^(.*?)([A-Za-z]+)$/.exec(s); if (!m) return s;
  const [, head, w] = m, lw = w.toLowerCase();
  const SAME = { grouse: 1, sheep: 1, deer: 1, fish: 1, moose: 1, swine: 1, trout: 1, salmon: 1, cod: 1, bass: 1, pike: 1, carp: 1, shrimp: 1, squid: 1, elk: 1, bison: 1 };
  const ODD = { goose: 'geese', man: 'men', woman: 'women', mouse: 'mice', louse: 'lice', tooth: 'teeth', foot: 'feet', child: 'children', ox: 'oxen', fungus: 'fungi', cactus: 'cacti', octopus: 'octopuses' };
  let p;
  if (SAME[lw]) p = w;
  else if (ODD[lw]) p = ODD[lw];
  else if (/(wife|knife|life)$/i.test(w)) p = w.slice(0, -2) + 'ves';
  else if (/(shelf|wolf|calf|half|elf|leaf|loaf|thief)$/i.test(w)) p = w.slice(0, -1) + 'ves';
  else if (/man$/i.test(w) && !/(human|shaman|talisman|german)$/i.test(w)) p = w.slice(0, -3) + 'men';
  else if (/[^aeiou]y$/i.test(w)) p = w.slice(0, -1) + 'ies';
  else if (/(s|x|z|ch|sh)$/i.test(w)) p = w + 'es';
  else p = w + 's';
  if (ODD[lw] && w[0] !== lw[0]) p = p[0].toUpperCase() + p.slice(1);
  return head + p;
}
// a name for use inside a sentence: the first letter goes lower case ("The drop-off" -> "the drop-off"), unless the name holds a
// proper noun: a place word first ("Larkford ruins") or a capital further in ("Port Varrow old quay", "Drowned Deep gates")
// the mainland regions' short codes, as content files write them, and their names
const REGION_NAME = { SR: 'Southreach', SC: 'Saltcliff coast', CP: 'Cinderpeak', FM: 'Frostmere', SW: 'Starfall wastes', DD: 'Drowned Deep', EH: 'Emberhollow' };
const PLACE_WORDS = /^(Larkford|Port|Varrow|Ironhold|Cinderpeak|Frostmere|Starfall|Saltcliff|Southreach|Emberhollow|Mistfen|Pondside|Highland)\b/;
function nameCase(name) { const s = String(name); return PLACE_WORDS.test(s) || /[A-Z]/.test(s.slice(1)) ? s : s.charAt(0).toLowerCase() + s.slice(1); }
const SKILL_ICON = {
  attack: ['sword', '#cfd5dd'], strength: ['fist'], defence: ['shield', '#8b8f99'], hitpoints: ['heart'],
  woodcutting: ['axe', '#b87a3d'], mining: ['pickaxe', '#8b8f99'], fishing: ['fish', '#8fa7b8'],
  cooking: ['meat', '#a5602f'], smithing: ['bar', '#b87a3d'], leatherworking: ['needle'],
  ranged: ['bow', '#a06a34'], prayer: ['prayer'], firemaking: ['flame'], fletching: ['arrow', '#b87a3d'], thieving: ['mask'],
};

// Experience needed for each level (1-99). Each level takes about 10% more than the last.
const XP_TABLE = [0, 0];
{ let pts = 0; for (let l = 1; l < 99; l++) { pts += Math.floor(l + 300 * Math.pow(2, l / 7)); XP_TABLE[l + 1] = Math.floor(pts / 4); } }
function levelForXp(xp) { let l = 1; while (l < 99 && xp >= XP_TABLE[l + 1]) l++; return l; }

const TIERS = [
  { id: 'bronze', name: 'Bronze', col: '#b87a3d', lvl: 1, smith: 1, sxp: 12.5, bar: 16 },
  { id: 'iron', name: 'Iron', col: '#8b8f99', lvl: 10, smith: 15, sxp: 25, bar: 45 },
  { id: 'steel', name: 'Steel', col: '#cfd5dd', lvl: 20, smith: 30, sxp: 37.5, bar: 110 },
  { id: 'moonsilver', name: 'Moonsilver', col: '#7fd8ea', lvl: 40, smith: 50, sxp: 62.5, bar: 380 },
];

const ITEMS = {}, RECIPES = [];
function def(id, name, icon, value, extra) { ITEMS[id] = Object.assign({ id, name, icon, value: Math.round(value) }, extra); }

def('coins', 'Coins', ['coins'], 1, { stack: true, desc: 'Lovely money.' });
[['logs', 'Logs', '#a06a34', 4], ['oak_logs', 'Oak logs', '#b58445', 10], ['willow_logs', 'Willow logs', '#8f8a4a', 22],
 ['maple_logs', 'Maple logs', '#c06a30', 45], ['yew_logs', 'Yew logs', '#6a4030', 100]]
  .forEach(([id, n, c, v]) => def(id, n, ['log', c], v));
[['copper_ore', 'Copper ore', '#c8763a', 5], ['tin_ore', 'Tin ore', '#d5d5e0', 5], ['iron_ore', 'Iron ore', '#8a4f3c', 16],
 ['coal', 'Coal', '#2a2730', 28], ['moonsilver_ore', 'Moonsilver ore', '#7fd8ea', 90]]
  .forEach(([id, n, c, v]) => def(id, n, ['ore', c], v));
TIERS.forEach(t => def(t.id + '_bar', t.name + ' bar', ['bar', t.col], t.bar));

// Food: key, name, icon template, raw colour, cooked colour, cooking level, xp, heals, level you stop burning it, value
const FOODS = [
  ['shrimp', 'shrimp', 'shrimp', '#e8958a', '#f0a070', 1, 30, 3, 30, 4],
  ['chicken', 'chicken', 'meat', '#e9b7a6', '#a5602f', 1, 30, 3, 30, 4],
  ['beef', 'beef', 'meat', '#c9544a', '#8a4a2a', 1, 30, 4, 30, 5],
  ['trout', 'trout', 'fish', '#8fa7b8', '#c98a4a', 15, 70, 7, 50, 18],
  ['salmon', 'salmon', 'fish', '#e08a70', '#d07a3a', 25, 90, 9, 58, 30],
  ['lobster', 'lobster', 'lobster', '#a8503e', '#e2552e', 40, 120, 12, 74, 70],
  ['swordfish', 'swordfish', 'swordfish', '#6f86b5', '#c9925a', 45, 140, 14, 86, 110],
];
FOODS.forEach(([k, n, tpl, rc, cc, lvl, xp, heal, stop, v]) => {
  def('raw_' + k, 'Raw ' + n, [tpl, rc], v);
  def('cooked_' + k, 'Cooked ' + n, [tpl, cc], v * 1.5, { heal });
  RECIPES.push({ id: 'cook_' + k, station: 'range', skill: 'cooking', lvl, xp, in: [['raw_' + k, 1]], out: ['cooked_' + k, 1], ticks: 4, stop, verb: 'cook' });
});
def('burnt_food', 'Burnt food', ['fish', '#2b2622'], 0, { desc: 'Oops.' });

def('cowhide', 'Cowhide', ['hide', '#e9e4da', '#3a3530'], 6);
def('leather', 'Leather', ['hide', '#a8703c', '#8f5c2e'], 12);
ITEMS.leather.one = 'a piece of leather'; ITEMS.leather.many = 'pieces of leather';
def('fang', 'Fang', ['fang'], 20, { desc: 'Sharp. A shopkeeper might want it.' });

// Smithed gear for every metal tier: key, name, bars, level offset
const GEAR = [['dagger', 'dagger', 1, 0], ['axe', 'axe', 1, 1], ['pickaxe', 'pickaxe', 2, 2], ['sword', 'sword', 2, 4],
              ['helm', 'helm', 2, 6], ['shield', 'shield', 3, 8], ['legs', 'platelegs', 3, 11], ['body', 'platebody', 5, 14]];
const T_ATK = [5, 10, 16, 25], T_STR = [4, 9, 15, 24], T_DEF = [1, 1.9, 2.9, 4.3];
TIERS.forEach((t, i) => {
  RECIPES.push({ id: 'smelt_' + t.id, station: 'furnace', skill: 'smithing', lvl: t.smith, xp: [6, 12.5, 17.5, 30][i],
    in: [[['copper_ore', 1], ['tin_ore', 1]], [['iron_ore', 1]], [['iron_ore', 1], ['coal', 2]], [['moonsilver_ore', 1], ['coal', 2]]][i],
    out: [t.id + '_bar', 1], ticks: 4, verb: 'smelt' });
  GEAR.forEach(([k, nm, bars, off]) => {
    const id = t.id + '_' + k, ex = {}, D = T_DEF[i];
    if (k === 'dagger') ex.equip = { slot: 'weapon', atk: Math.round(T_ATK[i] * .7), str: Math.round(T_STR[i] * .6), req: { attack: t.lvl } };
    if (k === 'sword') ex.equip = { slot: 'weapon', atk: T_ATK[i], str: T_STR[i], req: { attack: t.lvl } };
    if (k === 'helm') ex.equip = { slot: 'head', def: Math.round(3 * D), req: { defence: t.lvl } };
    if (k === 'shield') ex.equip = { slot: 'shield', def: Math.round(5 * D), req: { defence: t.lvl } };
    if (k === 'legs') ex.equip = { slot: 'legs', def: Math.round(6 * D), req: { defence: t.lvl } };
    if (k === 'body') ex.equip = { slot: 'body', def: Math.round(9 * D), req: { defence: t.lvl } };
    if (k === 'axe' || k === 'pickaxe') ex.tool = { type: k, tier: i, req: t.lvl };
    ex.col = t.col;
    def(id, t.name + ' ' + nm, [k, t.col], bars * t.bar * 1.3, ex);
    RECIPES.push({ id: 'smith_' + id, station: 'anvil', skill: 'smithing', lvl: t.smith + off, xp: bars * t.sxp, in: [[t.id + '_bar', bars]], out: [id, 1], ticks: 5, verb: 'smith' });
  });
  // arrowtips: one bar makes a set of 15, and they become arrows on a fletched shaft
  def(t.id + '_arrowtips', t.name + ' arrowtips', ['tips', t.col], t.bar / 12, { stack: true });
  RECIPES.push({ id: 'smith_' + t.id + '_arrowtips', station: 'anvil', skill: 'smithing', lvl: t.smith + 4, xp: t.sxp, in: [[t.id + '_bar', 1]], out: [t.id + '_arrowtips', 15], ticks: 5, verb: 'smith' });
  def(t.id + '_arrow', t.name + ' arrows', ['arrow', t.col], t.bar / 8, { stack: true, equip: { slot: 'ammo', rstr: [7, 10, 16, 22][i] }, col: t.col });
  RECIPES.push({ id: 'fletch_' + t.id + '_arrow', station: 'fletch', skill: 'fletching', lvl: [1, 15, 30, 45][i], xp: [1.3, 2.5, 5, 7.5][i], batch: 15, in: [['headless_arrow', 1], [t.id + '_arrowtips', 1]], out: [t.id + '_arrow', 1], ticks: 3, verb: 'fletch' });
});
const TOOL_MULT = [1, 1.2, 1.4, 1.7];

// Leather gear
const LEATHER = '#a8703c';
[['leather_gloves', 'Leather gloves', 'gloves', 'hands', 1, 1, 13.8], ['leather_boots', 'Leather boots', 'boots', 'feet', 1, 7, 16.3],
 ['leather_cowl', 'Leather cowl', 'helm', 'head', 2, 9, 18.5], ['leather_chaps', 'Leather chaps', 'legs', 'legs', 3, 14, 27],
 ['leather_body', 'Leather body', 'body', 'body', 5, 18, 35]]
  .forEach(([id, n, tpl, slot, d, lvl, xp]) => {
    def(id, n, [tpl, LEATHER], 20 + d * 8, { equip: { slot, def: d }, col: LEATHER });
    RECIPES.push({ id: 'craft_' + id, station: 'leatherbench', skill: 'leatherworking', lvl, xp, in: [['leather', 1]], out: [id, 1], ticks: 4, tool: 'needle', verb: 'stitch' });
  });

// Fletching: carve logs with a knife into arrow shafts and bows. Bows need Ranged to wield.
// key, log, name, shortbow level, longbow level, ranged level to wield, ranged accuracy, shortbow xp, longbow xp
// (carving a bow here gives the xp of carving and stringing it in one go)
const BOWS = [['', 'logs', '', 5, 10, 1, 8, 10, 20], ['oak_', 'oak_logs', 'Oak ', 20, 25, 5, 14, 33, 50], ['willow_', 'willow_logs', 'Willow ', 35, 40, 20, 20, 66.5, 83],
              ['maple_', 'maple_logs', 'Maple ', 50, 55, 30, 29, 100, 116.5], ['yew_', 'yew_logs', 'Yew ', 65, 70, 40, 47, 135, 150]];
def('arrow_shaft', 'Arrow shaft', ['shaft'], 1, { stack: true });
def('feather', 'Feather', ['feather'], 2, { stack: true });
def('headless_arrow', 'Headless arrow', ['arrow', null], 1, { stack: true, desc: 'A shaft with feathers. It needs an arrowtip.' });
RECIPES.push({ id: 'fletch_shafts', station: 'fletch', skill: 'fletching', lvl: 1, xp: 5, in: [['logs', 1]], out: ['arrow_shaft', 15], ticks: 3, verb: 'carve' });
RECIPES.push({ id: 'fletch_oak_shafts', station: 'fletch', skill: 'fletching', lvl: 15, xp: 10, in: [['oak_logs', 1]], out: ['arrow_shaft', 30], ticks: 3, verb: 'carve' });
RECIPES.push({ id: 'fletch_headless', station: 'fletch', skill: 'fletching', lvl: 1, xp: 1, batch: 15, in: [['arrow_shaft', 1], ['feather', 1]], out: ['headless_arrow', 1], ticks: 3, verb: 'fletch' });
BOWS.forEach(([k, log, nm, sl, ll, req, rng, sx, lx]) => {
  const col = ITEMS[log].icon[1];
  [['shortbow', 'shortbow', sl, 4, 7], ['longbow', 'longbow', ll, 5, 9]].forEach(([b, bn, fl, speed, range]) => {
    const id = k + b, long = b === 'longbow';
    def(id, nm + bn, ['bow', col, long ? 'long' : ''], (long ? 1.5 : 1) * (8 + ITEMS[log].value * 6), { equip: { slot: 'weapon', rng, req: { ranged: req } }, bow: { speed, range, long }, col });
    RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: fl, xp: long ? lx : sx, in: [[log, 1]], out: [id, 1], ticks: 3, verb: 'carve' });
  });
});
def('tinderbox', 'Tinderbox', ['tinderbox'], 1, { desc: 'Useful for lighting fires. Use it on logs.' });
def('knife', 'Knife', ['knife'], 1, { desc: 'For carving logs into shafts and bows.' });

// Firemaking: log, level, xp, how long the fire burns in ticks
const FIRE_LOGS = { logs: [1, 40], oak_logs: [15, 60], willow_logs: [30, 90], maple_logs: [45, 135], yew_logs: [60, 202.5] };

// Prayer: bury bones for xp, or offer them at an altar for more. Prayers cost prayer points, restored at an altar.
def('bones', 'Bones', ['bones'], 1, { bury: 4.5, desc: 'Bones are for burying.' });
def('big_bones', 'Big bones', ['bones', 'big'], 30, { bury: 15, desc: 'Ew, big bones.' });
const PRAYERS = [
  ['stoneskin', 'Stoneskin', 1, 'def', .05, 60], ['ember', 'Ember Strength', 4, 'str', .05, 60], ['keen', 'Keen Eye', 7, 'atk', .05, 60], ['steady', 'Steady Aim', 8, 'rng', .05, 60],
  ['ironhide', 'Ironhide', 10, 'def', .1, 30], ['bull', 'Bull Strength', 13, 'str', .1, 30], ['hawk', 'Hawk Eye', 16, 'atk', .1, 30], ['mend', 'Rapid Mend', 22, 'mend', 1, 60],
  ['falcon', 'Falcon Aim', 26, 'rng', .1, 30], ['stonewall', 'Stone Wall', 28, 'def', .15, 15], ['titan', 'Titan Strength', 31, 'str', .15, 15], ['eagle', 'Eagle Eye', 34, 'atk', .15, 15],
  ['ward', 'Ward of Iron', 43, 'ward', .5, 10], ['deadeye', 'Deadeye', 44, 'rng', .15, 15],
].map(([id, name, lvl, stat, amt, every]) => ({ id, name, lvl, stat, amt, drain: 1 / every }));
// the colour each kind of prayer glows: the ring and motes round you while it is on, and the prayer pill in the top bar
const PRAYER_COL = { def: '#9cc0ec', str: '#ff6e4a', atk: '#ffd45a', rng: '#96e06a', mend: '#ffb2cc', ward: '#78b8ff' };
const PRAYER_TEXT = { def: 'Defence', str: 'Strength', atk: 'Attack', rng: 'Ranged' };

// Thieving: market stalls (by their awning colour) and pockets
def('bread', 'Bread', ['bread'], 12, { heal: 5 });
def('apple', 'Apple', ['apple'], 4, { heal: 2 });
def('silk', 'Silk', ['silk'], 60, { desc: 'Fine cloth. A shopkeeper would pay well for it.' });
const STALLS = {
  '#3f7a5a': { name: 'Fruit stall', lvl: 1, xp: 10, item: 'apple', respawn: 4 },
  '#b8433a': { name: 'Bakery stall', lvl: 5, xp: 16, item: 'bread', respawn: 5 },
  '#3f6aa8': { name: 'Cloth stall', lvl: 20, xp: 24, item: 'silk', respawn: 10 },
};
const POCKETS = { villager: { lvl: 1, xp: 8, coins: 3, hit: 1 }, farmer: { lvl: 10, xp: 14.5, coins: 9, hit: 1 }, guard: { lvl: 40, xp: 46.8, coins: 30, hit: 2 } };

def('small_net', 'Small fishing net', ['net'], 10);
def('fishing_rod', 'Fishing rod', ['rod'], 25);
def('lobster_cage', 'Lobster cage', ['cage'], 60);
def('harpoon', 'Harpoon', ['harpoon'], 120);
def('needle', 'Needle and thread', ['needle'], 5);
def('islander_sash', "Islander's sash", ['amulet', '#e0a83a'], 0, { equip: { slot: 'cape', atk: 1, str: 1, def: 1 }, sash: '#e0a83a', desc: "Sunset gold, with a little sea-blue anchor. Proof you passed the Islander's trial." });
def('amulet_vigor', 'Amulet of vigor', ['amulet', '#e04848'], 300, { equip: { slot: 'neck', atk: 3, str: 3, def: 1 }, desc: 'It hums with a warm energy.' });
def('hollow_crown', 'Hollow crown', ['crown'], 2500, { equip: { slot: 'head', atk: 4, str: 4, def: 14, req: { defence: 30 } }, col: '#e8b923', desc: 'The crown of a king who would not rest.' });

// cape (capes, cloaks and sashes), ring, belt and trinket are ready for things to come: only the Islander's sash uses one so far
const EQUIP_SLOTS = [['head', 'Head'], ['cape', 'Cape'], ['neck', 'Neck'], ['ammo', 'Ammo'], ['weapon', 'Weapon'], ['body', 'Body'], ['shield', 'Shield'], ['belt', 'Belt'], ['legs', 'Legs'], ['trinket', 'Trinket'], ['hands', 'Hands'], ['feet', 'Feet'], ['ring', 'Ring']];

// Gathering
const TREES = {
  tree: { name: 'Tree', lvl: 1, xp: 25, item: 'logs', base: 0.35, fell: .22, respawn: 14 },
  oak: { name: 'Oak tree', lvl: 15, xp: 37.5, item: 'oak_logs', base: 0.27, fell: .14, respawn: 22 },
  willow: { name: 'Willow tree', lvl: 30, xp: 67.5, item: 'willow_logs', base: 0.24, fell: .12, respawn: 22 },
  maple: { name: 'Maple tree', lvl: 45, xp: 100, item: 'maple_logs', base: 0.18, fell: .12, respawn: 50 },
  yew: { name: 'Yew tree', lvl: 60, xp: 175, item: 'yew_logs', base: 0.12, fell: .12, respawn: 90 },
};
const ROCKS = {
  copper: { name: 'Copper rock', lvl: 1, xp: 17.5, item: 'copper_ore', base: 0.35, respawn: 5, col: '#c8763a' },
  tin: { name: 'Tin rock', lvl: 1, xp: 17.5, item: 'tin_ore', base: 0.35, respawn: 5, col: '#d5d5e0' },
  iron: { name: 'Iron rock', lvl: 15, xp: 35, item: 'iron_ore', base: 0.28, respawn: 9, col: '#8a4f3c' },
  coal: { name: 'Coal rock', lvl: 30, xp: 50, item: 'coal', base: 0.18, respawn: 30, col: '#2a2730' },
  moonsilver: { name: 'Moonsilver rock', lvl: 50, xp: 80, item: 'moonsilver_ore', base: 0.12, respawn: 60, col: '#7fd8ea' },
};
const FISHING = {
  net: { act: 'Net', tool: 'small_net', base: .3, fish: [['raw_shrimp', 1, 10]] },
  rod: { act: 'Lure', tool: 'fishing_rod', base: .26, fish: [['raw_trout', 20, 50], ['raw_salmon', 30, 70]] },
  cage: { act: 'Cage', tool: 'lobster_cage', base: .2, fish: [['raw_lobster', 40, 90]] },
  harpoon: { act: 'Harpoon', tool: 'harpoon', base: .17, fish: [['raw_swordfish', 50, 100]] },
};

// Monsters. drops: [item, min, max, chance]
const MOBS = {
  chicken: { name: 'Chicken', lvl: 1, hp: 3, att: 1, def: 1, max: 1, speed: 4, wander: 3, respawn: 25, drops: [['raw_chicken', 1, 1, 1], ['bones', 1, 1, 1], ['feather', 5, 15, 1]], desc: 'Yep, definitely a chicken.' },
  rat: { name: 'Giant rat', lvl: 2, hp: 5, att: 2, def: 2, max: 1, speed: 4, wander: 4, respawn: 25, drops: [['bones', 1, 1, 1], ['coins', 1, 6, .5]], desc: 'Overgrown vermin.' },
  cow: { name: 'Cow', lvl: 2, hp: 8, att: 1, def: 1, max: 1, speed: 5, wander: 3, respawn: 30, drops: [['raw_beef', 1, 1, 1], ['cowhide', 1, 1, 1], ['bones', 1, 1, 1]], desc: 'Converts grass to beef.' },
  goblin: { name: 'Goblin', lvl: 4, hp: 10, att: 3, def: 3, max: 2, speed: 4, wander: 4, respawn: 35, drops: [['bones', 1, 1, 1], ['coins', 3, 18, .8], ['bronze_arrow', 4, 10, .1], ['bronze_dagger', 1, 1, .06], ['bronze_helm', 1, 1, .05], ['copper_ore', 1, 2, .12], ['cooked_chicken', 1, 1, .1]], desc: 'An ugly green creature.' },
  wolf: { name: 'Wolf', lvl: 14, hp: 22, att: 16, def: 12, max: 4, speed: 4, wander: 5, respawn: 40, aggro: true, drops: [['bones', 1, 1, 1], ['fang', 1, 1, .6], ['raw_beef', 1, 1, .4]], desc: 'It looks hungry.' },
  spider: { name: 'Cave spider', lvl: 16, hp: 20, att: 18, def: 12, max: 4, speed: 4, wander: 4, respawn: 40, aggro: true, drops: [['fang', 1, 2, .6], ['coins', 5, 25, .4]], desc: 'Far too many legs.' },
  bandit: { name: 'Bandit', lvl: 20, hp: 28, att: 22, def: 18, max: 5, speed: 4, wander: 4, respawn: 45, aggro: true, drops: [['bones', 1, 1, 1], ['coins', 10, 45, .9], ['iron_arrow', 5, 12, .12], ['oak_shortbow', 1, 1, .03], ['iron_dagger', 1, 1, .06], ['iron_sword', 1, 1, .03], ['cooked_trout', 1, 2, .25], ['iron_bar', 1, 1, .1]], desc: 'He would like your coins.' },
  skeleton: { name: 'Skeleton', lvl: 25, hp: 32, att: 28, def: 24, max: 6, speed: 4, wander: 4, respawn: 45, aggro: true, drops: [['bones', 1, 1, 1], ['coins', 10, 60, .8], ['iron_helm', 1, 1, .06], ['iron_shield', 1, 1, .05], ['steel_sword', 1, 1, .02], ['coal', 1, 2, .25]], desc: 'Rattling with malice.' },
  golem: { name: 'Stone golem', lvl: 42, hp: 55, att: 42, def: 46, max: 9, speed: 5, wander: 3, respawn: 60, aggro: true, drops: [['moonsilver_ore', 1, 2, .5], ['coal', 1, 3, .6], ['coins', 30, 120, .7], ['steel_bar', 1, 1, .1]], desc: 'Living rock, veined with moonsilver.' },
  // practice yard: they never fight back, and they stop teaching you once you reach level 10
  // (the sparring post swings its arm round in action combat, to practise rolling: js/combat.js; it never hurts)
  sparpost: { name: 'Sparring post', lvl: 0, hp: 30, att: 0, def: 1, max: 0, speed: 6, wander: 0, respawn: 2, still: true, spar: true, train: 'melee', cap: 10, drops: [], desc: 'A post with a log arm that swings round. When the red circle appears, roll out of it.' },
  dummy: { name: 'Training dummy', lvl: 0, hp: 30, att: 0, def: 1, max: 0, speed: 99, wander: 0, respawn: 2, still: true, train: 'melee', cap: 10, drops: [], desc: 'Straw and sacking. It has taken a lot of punishment.' },
  target: { name: 'Archery target', lvl: 0, hp: 30, att: 0, def: 1, max: 0, speed: 99, wander: 0, respawn: 2, still: true, train: 'ranged', cap: 10, drops: [], desc: 'Painted rings on a straw boss. Aim for the middle.' },
  king: { name: 'The Hollow King', lvl: 70, hp: 130, att: 58, def: 52, max: 14, speed: 4, wander: 2, respawn: 150, aggro: true, drops: [['big_bones', 1, 1, 1], ['coins', 300, 600, 1], ['moonsilver_bar', 2, 4, 1], ['hollow_crown', 1, 1, .25]], desc: 'A long-dead king who refuses to lie down.' },
};

const SHOPS = {
  general: { name: "Odd's General Store", stock: ['small_net', 'needle', 'tinderbox', 'knife', 'feather', 'bronze_axe', 'bronze_pickaxe', 'shortbow', 'bronze_arrow', 'cooked_shrimp'] },
  smith: { name: "Brenna's Forge", stock: ['bronze_dagger', 'bronze_sword', 'bronze_helm', 'bronze_shield', 'bronze_axe', 'bronze_pickaxe'] }, // island shops sell practice gear only: iron and steel are mainland goods
  fishing: { name: "Old Gil's Tackle", stock: ['small_net'] }, // rods, cages and harpoons are mainland gear: the island has only net spots
};

// the Adventurer's Handbook (Menu tab): how the game works, in short
const HANDBOOK = [
  ['Getting about', ['Tap the ground to walk there. Tap a thing to do its first action: chop a tree, talk to someone, open a door.',
    'Hold your finger on anything to see every option.', 'Drag the ground with one finger to turn the camera, pinch to zoom. The compass by the map turns you back to north.',
    'Tap the round map button on the corner of the little map for the world map. Teachers you still have lessons with are marked on it.', 'Walls on the Menu tab (or the C key) cuts walls away when you are indoors.',
    'Double-tap the ground to run. Running uses run energy, the yellow circle by your health. Walking slowly fills it again, and standing still fills it faster.']],
  ['Your bag and gear', ['Tap an item in your bag to use it: eat food, wield a weapon, wear armour. Hold it for more options, like Drop.',
    'Your bag holds 28 things. Anything you leave with a banker, or in a bank chest, is kept safe for good.', 'The Gear tab shows what you have on. Tap a piece to take it off.']],
  ['Skills', ['Every skill goes from level 1 to 99, at an old-school pace. The more you do a thing, the better you get at it.',
    'Higher levels open better trees, ores, fish, recipes and gear. The Skills tab says what each level brings.', 'Skills feed each other: ore becomes bars, bars become armour; logs feed fires, fires cook fish.',
    'On the mainland, a little glowing ember mote now and then rises while you work. Tap it quickly for extra xp.']],
  ['Fighting', ['Tap a creature to attack it. Fights go tick by tick, old-school style.',
    'Your combat style (Combat tab) picks the skill a fight trains: Accurate for Attack, Aggressive for Strength, Defensive for Defence. Hitpoints always grows.',
    "The level beside a creature's name is coloured: green is safe, yellow and orange are a stretch, red is far beyond you."]],
  ['Food, health and prayer', ['Cooked food heals you: tap it in your bag, even mid-fight. Raw food must be cooked on a range or a fire first.',
    'Prayers (Prayer tab) help in a fight but drain prayer points. Pray at an altar to fill them up again.']],
  ['Coins and trade', ['Shops buy almost anything, but they pay little for it, and never more than it would cost you to buy the makings.',
    'Once your Prayer is high enough, the Transmutes on the Prayer tab turn an item into coins for a few prayer points: Lesser pays 45% of its value, Greater 60%.',
    "For full price, take things where they are wanted. Each trading post buys the other land's crafts, brews and scrolls, and pays more the better your Merchanting, up to level 50."]],
  ['Tutorial Island', ['This island, with the Southreach round Larkford to the south, is Tutorial Island. Nothing done here counts towards your levels: it is for learning.',
    'Elder Maren in the square starts you off. Then every skill has a teacher with a lesson; your Quests tab lists them, and the map marks them.',
    'The task board in the square shows what is left to do. When it is all ticked, Harbourmaster Quint on the east dock sets you one last trial, then signs you off for the mainland.',
    'When you leave, you take the starter kit your teachers gave you. Everything else stays behind.']],
];
const QUESTS = [
  // Elder Maren's starter quest: how the game works (map, bank, gear, fighting, food, prayer); then the teachers.
  // Each step after the first finishes by itself when you do the thing (firstStep() in js/game.js)
  { id: 'first', name: 'First Steps', kind: 'tut', done: 8, text: [
    'Speak to Elder Maren in the village square to begin.',
    'Open the world map: tap the round map button on the corner of the minimap.',
    'Put something in the bank. It is the building with the coins sign, west of the square: talk to Banker Tolly or use a bank chest.',
    'Wield the bronze dagger from your bag: tap it (or hold your finger on it and choose Wield).',
    'Go to the Practice Yard west of the village. Pick a combat style on the Combat tab, then hit a training dummy.',
    'Fighting costs health. Eat one of the shrimp Elder Maren gave you: tap it in your bag.',
    'Pray at the altar in the chapel, north-west of the square, or turn on a prayer on the Prayer tab.',
    'Go back to Elder Maren in the village square.',
    'Complete! Reward: 150 coins and an Amulet of vigor. Next: find the teachers (see Island lessons above).'] },
  { id: 'king', name: 'The Hollow King', kind: 'side', done: 3, giver: 'captain', text: [
    'Speak to Captain Rhoswen at the mine, north of the village. (Dangerous: combat level 40+ recommended.)',
    'Climb down the ladder in the mine and slay the Hollow King in the deepest chamber.',
    'The Hollow King is slain. Return to Captain Rhoswen.',
    'Complete! Reward: 1,500 coins and a big helping of Attack, Strength and Defence xp.'] },
];

const OBJ_DESC = {
  furnace: 'A hot furnace for smelting ore into bars.', anvil: 'For hammering bars into shape.', range: 'A cooking range. Much better than an open fire.',
  bank: 'A sturdy bank chest. Your things are safe inside.', workbench: 'A woodworking bench, with a vice, a saw and a rack of chisels. Shields, tools, traps and instruments are made here.', leatherbench: 'A leatherworker\'s bench: a stitching clamp, an awl and a spool of waxed thread.', ladder: 'A ladder.',
  fence: 'A wooden fence.', crate: 'A wooden crate.', barrel: 'A barrel. Smells of apples.', well: 'The village well.', bush: 'A leafy bush.',
  fire: 'A crackling campfire.', bed: 'It looks comfy.', fish: 'I can see fish swimming in the water.',
  lamp: 'A lamp post. Someone lights it every evening.', sign: 'A signpost. All roads lead somewhere.', statue: 'A statue of the first settler of Emberhollow.',
  bench: 'A good place to rest your feet.', stall_empty: 'The stall is empty. The stallholder will restock it soon.', woodpile: 'Firewood, stacked for winter.', stall: 'A market stall. The stallholder keeps a close eye on this one.',
  cart: 'A sturdy wooden cart.', dummy: 'A straw training dummy, a little worse for wear.', target: 'An archery target.', rack: 'A rack of old practice weapons.',
  windmill: 'The farm windmill, grinding grain into flour.', crop: 'Vegetables, growing nicely.', scarecrow: 'He keeps the crows off the cabbages.',
  haybale: 'A bale of hay.', trough: 'A water trough for the cows.', coop: 'A hen house.', hive: 'A beehive. It hums gently.',
  lighthouse: 'The lighthouse keeps ships off the rocks at night.', netrack: 'Fishing nets, hung out to dry.', tent: 'A rough canvas tent.',
  table: 'A sturdy wooden table.', chair: 'A wooden chair.', shelf: 'Shelves, neatly stocked.', cupboard: 'A cupboard full of crockery.', fireplace: 'A warm, crackling fireplace.',
  pots: 'Clay pots of all sizes.', plant: 'A potted plant. Someone waters it every day.', chest: 'A heavy wooden chest. It is locked.', altar: 'A simple stone altar, lit by candles.',
  counter: 'A shop counter, worn smooth by years of trade.', hiderack: 'Hides stretched out to dry.', grindstone: 'For putting an edge on blades.', grave: 'Here lies a settler of Emberhollow. Rest well.',
  pew: 'A wooden pew.', ruin: 'What is left of an old watchtower.', fountain: 'The village fountain. Coins glint at the bottom.',
  menhir: 'An ancient standing stone, carved with worn spirals.', boulder: 'A big mossy boulder.', log: 'A fallen tree, slowly turning back into earth.',
};
const OBJ_NAME = { bunk: 'Bunk bed', stairpart: 'Staircase', hiderack: 'Drying rack', leatherbench: 'Leatherworking bench', ruin: 'Ruined wall', grave: 'Gravestone', bank: 'Bank chest', fish: 'Fishing spot', lamp: 'Lamp post', sign: 'Signpost', woodpile: 'Log pile', stall: 'Market stall', dummy: 'Training dummy', target: 'Archery target', rack: 'Weapon rack', crop: 'Vegetable patch', haybale: 'Hay bale', coop: 'Hen house', hive: 'Beehive', netrack: 'Drying nets', menhir: 'Standing stone', log: 'Fallen log' };

// ---------- extra depth for the skills ----------
// Gems turn up now and then while mining. Cut them with a chisel at a gem bench (Gemcutting, js/skills4.js).
// key, name, colour, crafting level, xp, uncut value, cut value, weight when found
const GEMS = [['sapphire', 'Sapphire', '#3b5fe0', 20, 50, 25, 50, 50], ['emerald', 'Emerald', '#2fb060', 27, 67.5, 50, 100, 30],
              ['ruby', 'Ruby', '#d8304a', 34, 85, 100, 200, 15], ['diamond', 'Diamond', '#e8f4ff', 43, 107.5, 200, 400, 5]];
def('chisel', 'Chisel', ['chisel'], 3, { desc: 'For cutting gems.' });
GEMS.forEach(([k, n, c, lvl, xp, uv, cv]) => {
  def('uncut_' + k, 'Uncut ' + n.toLowerCase(), ['gem', c], uv, { desc: 'A rough gem. Cut it with a chisel at a workbench.' });
  def(k, n, ['gem', c, 'cut'], cv, { desc: 'A beautifully cut gem. Traders love these.' });
  RECIPES.push({ id: 'cut_' + k, station: 'gembench', skill: 'gemcutting', lvl, xp, in: [['uncut_' + k, 1]], out: [k, 1], ticks: 3, tool: 'chisel', verb: 'cut' });
});
function rollGem() { let t = 0; for (const g of GEMS) t += g[7]; let r = Math.random() * t; for (const g of GEMS) { r -= g[7]; if (r < 0) return 'uncut_' + g[0]; } return 'uncut_sapphire'; }
// birds nest in the trees, and now and then a nest falls while you chop; a casket can come up in a net or on a line
def('bird_nest', "Bird's nest", ['nest'], 20, { desc: 'It fell out of a tree. Something glints inside.', open: 'Search' });
def('casket', 'Casket', ['casket'], 40, { desc: 'A little casket, crusted with weed. Open it!', open: 'Open' });
def('lockpick', 'Lockpick', ['lockpick'], 20, { desc: 'Makes picking locks a lot easier.' });
// what is inside: [item, min, max, weight]
const LOOT = {
  bird_nest: [['feather', 10, 30, 30], ['coins', 15, 60, 30], ['uncut_sapphire', 1, 1, 12], ['uncut_emerald', 1, 1, 7], ['uncut_ruby', 1, 1, 3], ['apple', 1, 2, 18]],
  casket: [['coins', 30, 160, 45], ['uncut_sapphire', 1, 1, 18], ['uncut_emerald', 1, 1, 12], ['uncut_ruby', 1, 1, 6], ['uncut_diamond', 1, 1, 2], ['cooked_lobster', 1, 2, 17]],
  gob_chest: [['coins', 20, 90, 55], ['bronze_arrow', 10, 25, 15], ['iron_arrow', 5, 15, 8], ['uncut_sapphire', 1, 1, 9], ['uncut_emerald', 1, 1, 5], ['iron_bar', 1, 2, 8]],
};
STALLS['#7a3a8a'] = { name: 'Gem stall', lvl: 35, xp: 60, item: 'gem', respawn: 30 };
MOBS.goblin_brute = { name: 'Goblin brute', lvl: 11, hp: 20, att: 10, def: 9, max: 3, speed: 5, wander: 3, respawn: 40, drops: [['bones', 1, 1, 1], ['coins', 8, 30, .8], ['iron_dagger', 1, 1, .04], ['bronze_shield', 1, 1, .05], ['bronze_arrow', 6, 14, .15], ['uncut_sapphire', 1, 1, .02], ['cooked_beef', 1, 1, .15]], desc: 'A goblin the size of a door, and about as clever.' };
MOBS.goblin_shaman = { name: 'Goblin shaman', lvl: 9, hp: 14, att: 9, def: 6, max: 3, speed: 4, wander: 3, respawn: 40, drops: [['bones', 1, 1, 1], ['coins', 5, 25, .8], ['feather', 5, 15, .3], ['uncut_sapphire', 1, 1, .04], ['uncut_emerald', 1, 1, .02], ['apple', 1, 2, .2]], desc: 'He mutters at the sky and rattles his bones.' };
MOBS.goblin_chief = { name: 'Goblin chief', lvl: 18, hp: 34, att: 16, def: 14, max: 4, speed: 4, wander: 2, respawn: 90, aggro: true, drops: [['big_bones', 1, 1, 1], ['coins', 40, 120, 1], ['iron_sword', 1, 1, .08], ['iron_helm', 1, 1, .08], ['lockpick', 1, 1, .2], ['uncut_emerald', 1, 1, .1], ['uncut_ruby', 1, 1, .04]], desc: 'He wears a crown of bent tin, and he is very proud of it.' };
MOBS.goblin.drops.push(['lockpick', 1, 1, .01], ['uncut_sapphire', 1, 1, .01]);
SHOPS.general.stock.push('chisel');
SHOPS.gems = { name: "Della's Gems", stock: ['chisel', 'uncut_sapphire'], buysAll: true };
Object.assign(OBJ_DESC, {
  stake: 'Sharpened logs, lashed together into a wall. Goblin work.', gobtower: 'A rickety goblin lookout. It leans more than it should.', totem: 'A goblin totem, hung with bones and feathers.',
  spit: 'Something is roasting on the spit. Best not to ask what.', cage: 'A rough wooden cage. It is empty, thankfully.', gobhut: 'The goblin chief\'s hut, stitched from hides.',
  gob_chest: 'A goblin loot chest. It has a cheap lock.', banner: 'A banner flapping in the wind.', bonepile: 'A heap of gnawed bones.', drum: 'A goblin war drum, made from a barrel and a cowhide.',
  hedge: 'A neatly clipped hedge.', planter: 'A flower box, bright with blooms.', washline: 'Washing hung out to dry.', toolboard: 'The toolmaker board: where every tool comes from, and which skill makes it.', taskboard: 'The island task board: everything a newcomer must do before the harbourmaster will sign them off.', noticeboard: 'The village notice board. Folk pin up news and odd jobs.',
  bunting: 'Strings of little flags, left up from the last festival.', pond: 'A still woodland pond.', den: 'An old wolf den, dug in under the rocks. The wolves are long gone, but it still smells awful.',
  shrine: 'An old stone shrine in the heart of the grove. It feels peaceful here.', stump: 'An old tree stump.', mushrooms: 'A ring of toadstools.', berrybush: 'A bramble heavy with dark berries.',
  hunterhut: 'An old hunter\'s lean-to of branches and hide.', trap: 'A rusty old snare. Best not to step in it.', rockpile: 'A pile of loose rocks.', wagon: 'A covered wagon, its wheels sunk in the mud.',
  sacks: 'Sacks of grain and flour, tied off with twine.', bucket: 'A wooden bucket of water.', chopblock: 'A chopping block. Somebody left their axe in it.',
  sawhorse: 'A sawhorse with a log half sawn through.', orepile: 'A heap of ore, waiting to be carted to the furnace.', picks: 'Old pickaxes, leant against a crate.',
  minelamp: 'A lantern on a post, to see the rock face by.', waylantern: 'A lantern hung out over the road, for those travelling after dark.', quench: 'A trough of water for cooling hot metal. It hisses when the smith uses it.',
  fishcrate: 'A crate of the morning catch, packed on wet straw.', lobsterpot: 'A wicker pot for catching lobsters.', candles: 'Candles left burning for the dead.',
  beehives: 'Beehives.', gemstall: 'A stall of glittering stones.', well: 'The village well.', flowerbed: 'A bed of flowers.',
});
Object.assign(OBJ_NAME, { stake: 'Stake wall', gobtower: 'Lookout tower', totem: 'Goblin totem', spit: 'Roasting spit', cage: 'Cage', gobhut: "Chief's hut", gob_chest: 'Loot chest', banner: 'Banner', bonepile: 'Bone pile', drum: 'War drum',
  hedge: 'Hedge', planter: 'Flower box', washline: 'Washing line', noticeboard: 'Notice board', taskboard: 'Island task board', toolboard: 'Toolmaker board', bunting: 'Bunting', pond: 'Pond', den: 'Wolf den', shrine: 'Grove shrine', stump: 'Tree stump', mushrooms: 'Toadstools', berrybush: 'Bramble', hunterhut: "Hunter's lean-to", trap: 'Old snare', rockpile: 'Rock pile', wagon: 'Covered wagon',
  sacks: 'Grain sacks', bucket: 'Bucket', chopblock: 'Chopping block', sawhorse: 'Sawhorse', orepile: 'Ore heap', picks: 'Pickaxes', minelamp: 'Mine lantern', waylantern: 'Lantern post', quench: 'Quenching trough', fishcrate: 'Fish crate', lobsterpot: 'Lobster pot', candles: 'Candles' });
def('berries', 'Berries', ['apple', '#5a2a6a'], 3, { heal: 2, desc: 'Sweet, dark and a little squashed.' });

// ---------- Foraging ----------
// Pick what grows wild: berries, mushrooms, herbs, nuts, flowers, and the rare glowing emberroot of the Old Grove.
// Now and then a seed comes away too. Seeds keep for planting.
SKILLS.push({ id: 'foraging', name: 'Foraging' }); SKILL_NAME.foraging = 'Foraging'; SKILL_ICON.foraging = ['apple', '#5a2a6a'];
def('wild_mushroom', 'Wild mushroom', ['shroom', '#b8864a'], 6, { heal: 1, desc: 'Edible, probably. Better cooked.' });
def('cooked_mushroom', 'Cooked mushroom', ['shroom', '#8a5a2b'], 14, { heal: 4 });
RECIPES.push({ id: 'cook_mushroom', station: 'range', skill: 'cooking', lvl: 5, xp: 25, in: [['wild_mushroom', 1]], out: ['cooked_mushroom', 1], ticks: 4, stop: 35, verb: 'cook' });
def('wild_herb', 'Wild herb', ['herb', '#4c9a3a'], 18, { desc: 'A fragrant green herb. Healers and cooks pay well for it.' });
def('hazelnuts', 'Hazelnuts', ['nuts'], 10, { heal: 3, desc: 'A handful of hazelnuts.' });
def('honeybloom', 'Honeybloom', ['bloom', '#f0c040'], 40, { desc: 'A golden flower that smells of honey. Valued by perfumers.' });
def('crab_apple', 'Crab apple', ['apple', null], 8, { heal: 4, desc: 'Small and sour, but filling.' });
def('ember_root', 'Emberroot', ['root'], 150, { heal: 8, desc: 'A root that glows faintly from within. Chewing it warms you right through.' });
const SEEDS = [['berry_seed', 'Bramble seed', '#5a2a6a'], ['spore_cap', 'Mushroom spores', '#b8864a'], ['herb_seed', 'Herb seed', '#4c9a3a'], ['hazel_seed', 'Hazel seed', '#8a5a2b'],
               ['flower_seed', 'Honeybloom seed', '#f0c040'], ['apple_seed', 'Apple seed', '#c8302a'], ['ember_seed', 'Emberroot seed', '#ff8a3a']];
SEEDS.forEach(([id, n, c], i) => def(id, n, ['seed', c], 3 + i * i * 4, { stack: true, desc: 'A seed for planting. The farmers say a patch of your own is coming one day.' }));
// object type: name, level, xp, what you get, chance per try, chance it is picked clean, regrow ticks, seed, verb, pose
const FORAGE = {
  berrybush: { name: 'Bramble', lvl: 1, xp: 12, item: 'berries', base: .45, fell: .3, respawn: 30, seed: 'berry_seed', act: 'Pick', pose: 'reach', msg: 'You pick a handful of berries.' },
  mushrooms: { name: 'Toadstool ring', lvl: 5, xp: 18, item: 'wild_mushroom', base: .4, fell: .35, respawn: 40, seed: 'spore_cap', act: 'Pick', pose: 'kneel', msg: 'You pick a wild mushroom.' },
  herbpatch: { name: 'Wild herbs', lvl: 12, xp: 27, item: 'wild_herb', base: .36, fell: .3, respawn: 45, seed: 'herb_seed', act: 'Gather', pose: 'kneel', msg: 'You gather a bunch of herbs.' },
  nutbush: { name: 'Hazel bush', lvl: 20, xp: 36, item: 'hazelnuts', base: .32, fell: .25, respawn: 55, seed: 'hazel_seed', act: 'Pick', pose: 'reach', msg: 'You pick some hazelnuts.' },
  flowerpatch: { name: 'Honeyblooms', lvl: 28, xp: 48, item: 'honeybloom', base: .3, fell: .3, respawn: 60, seed: 'flower_seed', act: 'Gather', pose: 'kneel', msg: 'You gather a honeybloom.' },
  crabtree: { name: 'Crab apple tree', lvl: 36, xp: 62, item: 'crab_apple', base: .28, fell: .2, respawn: 70, seed: 'apple_seed', act: 'Pick', pose: 'reach', msg: 'You pick a crab apple.' },
  emberroot: { name: 'Emberroot', lvl: 45, xp: 85, item: 'ember_root', base: .22, fell: .5, respawn: 120, seed: 'ember_seed', act: 'Dig-up', pose: 'kneel', msg: 'You ease an emberroot out of the soil. It is warm in your hand.' },
};
Object.assign(OBJ_NAME, { herbpatch: 'Wild herbs', nutbush: 'Hazel bush', flowerpatch: 'Honeyblooms', crabtree: 'Crab apple tree', emberroot: 'Emberroot' });
Object.assign(OBJ_DESC, { herbpatch: 'A patch of wild herbs.', nutbush: 'A hazel bush, hung with nuts.', flowerpatch: 'Golden honeyblooms. Bees love them.', crabtree: 'A small, crooked crab apple tree.',
  emberroot: 'Something glows warmly in the soil here.', basket: "Forager Wren's basket, piled with the day's finds.", mushrooms: 'A ring of wild mushrooms.' });
OBJ_NAME.basket = 'Basket';
