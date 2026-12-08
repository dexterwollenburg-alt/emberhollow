// ===================== Crafts: the fuller item lists for each trade (docs/CRAFTABLES.md) =====================
// Loaded after js/woodwork.js. Each batch adds one trade's items and recipes, at Old School levels and xp.

// ---------- the make menu only shows what is near your level ----------
// Recipes you can make, and locked ones up to 15 levels above you (greyed out). The rest stay hidden until you are close,
// so a bench with a hundred recipes does not show them all on day one.
const MAKE_AHEAD = 15;
const makeShown = r => !r.skill || !SKILL_NAME[r.skill] || lvl(r.skill) + MAKE_AHEAD >= r.lvl;

// ---------- Smithing: the rest of the anvil, for every metal ----------
// key, name, bars, level offset (from the metal's first smithing level), how many one go makes
const GEAR2 = [['mace', 'mace', 1, 2, 1], ['gauntlets', 'gauntlets', 1, 2, 1], ['bolt_tips', 'bolt tips', 1, 3, 10], ['sabatons', 'sabatons', 1, 3, 1],
  ['dart_tips', 'dart tips', 1, 4, 10], ['sabre', 'sabre', 2, 5, 1], ['spear', 'spear', 1, 5, 1], ['longsword', 'longsword', 2, 6, 1],
  ['limbs', 'crossbow limbs', 1, 6, 1], ['javelin_heads', 'javelin heads', 1, 6, 5], ['tknife', 'throwing knives', 1, 7, 5],
  ['warhammer', 'warhammer', 3, 9, 1], ['battleaxe', 'battleaxe', 3, 10, 1], ['plateskirt', 'plateskirt', 3, 11, 1], ['chainbody', 'chainbody', 3, 11, 1],
  ['kiteshield', 'kiteshield', 3, 12, 1], ['greatsword', 'greatsword', 3, 13, 1]];
// the icon each piece uses
const GEAR2_ICON = { mace: 'mace', gauntlets: 'gauntlets', bolt_tips: 'bolttips', sabatons: 'sabatons', dart_tips: 'darttips', sabre: 'sabre', spear: 'spear',
  longsword: 'longsword', limbs: 'limbs', javelin_heads: 'javheads', tknife: 'tknife', warhammer: 'warhammer', battleaxe: 'battleaxe', plateskirt: 'plateskirt',
  chainbody: 'chainbody', kiteshield: 'kiteshield', greatsword: 'greatsword' };
// melee weapons: attack and strength as a share of a sword of the same metal, and ticks between swings (a sword is 4).
// Slower weapons hit harder, so each does about as much over a fight; they differ in how often they land and how it feels.
const WEAPON2 = { mace: [.9, 1.05, 4], sabre: [1.1, 1.05, 4], spear: [1.1, 1.25, 5], longsword: [1.2, 1.25, 5],
  warhammer: [.9, 1.35, 5], battleaxe: [1.15, 1.45, 5], greatsword: [1.5, 1.65, 6] };
// armour: slot and defence as a multiple of the metal's defence step
const ARMOUR2 = { gauntlets: ['hands', 1], sabatons: ['feet', 1], plateskirt: ['legs', 6], chainbody: ['body', 6.5], kiteshield: ['shield', 6.5] };
// thrown weapons (in the ammo slot, thrown with empty hands): ticks between throws, reach, ranged strength and accuracy per metal
const THROWN = { dart: [3, 4, [2, 4, 6, 9], [3, 5, 8, 12]], javelin: [5, 5, [6, 10, 16, 22], [5, 8, 12, 17]], tknife: [3, 4, [3, 4, 7, 10], [4, 6, 9, 13]] };

TIERS.forEach((t, i) => {
  const D = T_DEF[i];
  GEAR2.forEach(([k, nm, bars, off, n]) => {
    const id = t.id + '_' + k, ex = { col: t.col };
    if (WEAPON2[k]) {
      const [a, s, speed] = WEAPON2[k];
      ex.equip = { slot: 'weapon', atk: Math.round(T_ATK[i] * a), str: Math.round(T_STR[i] * s), speed, req: { attack: t.lvl } };
      if (k === 'greatsword') { ex.equip.two = true; ex.desc = 'A great two-handed blade. You cannot hold a shield with it.'; }
    }
    if (ARMOUR2[k]) ex.equip = { slot: ARMOUR2[k][0], def: Math.max(1, Math.round(ARMOUR2[k][1] * D)), req: { defence: t.lvl } };
    if (k === 'tknife') {
      const [speed, range, rs, ra] = THROWN.tknife;
      Object.assign(ex, { stack: true, akind: 'thrown', equip: { slot: 'ammo', rng: ra[i], rstr: rs[i], req: { ranged: t.lvl } }, throw: { speed, range, long: false, thrown: true } });
    }
    if (n > 1 && k !== 'tknife') ex.stack = true;
    const val = bars * t.bar * 1.3 / n;
    def(id, t.name + ' ' + nm, [GEAR2_ICON[k], t.col], val, ex);
    RECIPES.push({ id: 'smith_' + id, station: 'anvil', skill: 'smithing', lvl: t.smith + off, xp: bars * t.sxp,
      in: k === 'spear' ? [[t.id + '_bar', 1], ['logs', 1]] : [[t.id + '_bar', bars]], out: [id, n], ticks: 5, verb: 'smith' });
  });

  // crossbows: a stock carved at the fletching bench, limbs from the anvil and a crossbow string
  const stock = ['cb_stock', 'oak_cb_stock', 'willow_cb_stock', 'maple_cb_stock'][i];
  def(t.id + '_crossbow', t.name + ' crossbow', ['crossbow', t.col, ITEMS[['logs', 'oak_logs', 'willow_logs', 'maple_logs'][i]].icon[1]], 40 + t.bar * 2.5,
    { col: t.col, equip: { slot: 'weapon', rng: [10, 18, 26, 40][i], req: { ranged: t.lvl } }, bow: { speed: 6, range: 8, long: false, xbow: true },
      desc: 'Slow to load, but its bolts hit hard.' });
  RECIPES.push({ id: 'fletch_' + t.id + '_crossbow', station: 'fletch', skill: 'fletching', lvl: [9, 39, 46, 54][i], xp: [18, 66, 81, 96][i],
    in: [[stock, 1], [t.id + '_limbs', 1], ['cb_string', 1]], out: [t.id + '_crossbow', 1], ticks: 4, verb: 'fletch' });
  // bolts: bolt tips and a feather
  def(t.id + '_bolts', t.name + ' bolts', ['bolts', t.col], t.bar / 7, { stack: true, akind: 'bolt', col: t.col, equip: { slot: 'ammo', rstr: [10, 16, 24, 34][i] } });
  RECIPES.push({ id: 'fletch_' + t.id + '_bolts', station: 'fletch', skill: 'fletching', lvl: [9, 39, 46, 54][i], xp: [.5, 1.5, 3.5, 5][i], batch: 10,
    in: [[t.id + '_bolt_tips', 1], ['feather', 1]], out: [t.id + '_bolts', 1], ticks: 3, verb: 'fletch' });
  // darts: dart tips and a feather
  {
    const [speed, range, rs, ra] = THROWN.dart;
    def(t.id + '_dart', t.name + ' darts', ['dart', t.col], t.bar / 9, { stack: true, akind: 'thrown', col: t.col,
      equip: { slot: 'ammo', rng: ra[i], rstr: rs[i], req: { ranged: t.lvl } }, throw: { speed, range, long: false, thrown: true }, desc: 'Thrown by hand, very quickly.' });
    RECIPES.push({ id: 'fletch_' + t.id + '_dart', station: 'fletch', skill: 'fletching', lvl: [10, 22, 37, 52][i], xp: [1.8, 3.8, 7.5, 11.2][i], batch: 10,
      in: [[t.id + '_dart_tips', 1], ['feather', 1]], out: [t.id + '_dart', 1], ticks: 3, verb: 'fletch' });
  }
  // javelins: a javelin shaft and a head
  {
    const [speed, range, rs, ra] = THROWN.javelin;
    def(t.id + '_javelin', t.name + ' javelins', ['javelin', t.col], t.bar / 4, { stack: true, akind: 'thrown', col: t.col,
      equip: { slot: 'ammo', rng: ra[i], rstr: rs[i], req: { ranged: t.lvl } }, throw: { speed, range, long: false, thrown: true }, desc: 'Heavy, slow to throw, and they hit hard.' });
    RECIPES.push({ id: 'fletch_' + t.id + '_javelin', station: 'fletch', skill: 'fletching', lvl: [3, 17, 32, 47][i], xp: [1, 2, 5, 8][i], batch: 5,
      in: [['javelin_shaft', 1], [t.id + '_javelin_heads', 1]], out: [t.id + '_javelin', 1], ticks: 3, verb: 'fletch' });
  }
});
// greatswords swing slowly with both hands; the description says so in the item's look-at
TIERS.forEach(t => ITEMS[t.id + '_greatsword'].desc = ITEMS[t.id + '_greatsword'].desc || 'A great two-handed blade.');

// crossbow stocks, carved from logs with a knife (Old School levels: wooden 9, oak 24, willow 39, maple 54)
[['cb_stock', 'Crossbow stock', 'logs', 9, 6], ['oak_cb_stock', 'Oak crossbow stock', 'oak_logs', 24, 16], ['willow_cb_stock', 'Willow crossbow stock', 'willow_logs', 39, 22],
 ['maple_cb_stock', 'Maple crossbow stock', 'maple_logs', 54, 32]].forEach(([id, n, log, l, xp]) => {
  def(id, n, ['cbstock', ITEMS[log].icon[1]], 6 + ITEMS[log].value * 2);
  RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: l, xp, in: [[log, 1]], out: [id, 1], ticks: 3, verb: 'carve' });
});
def('javelin_shaft', 'Javelin shaft', ['jshaft'], 1, { stack: true });
RECIPES.push({ id: 'fletch_javelin_shafts', station: 'fletch', skill: 'fletching', lvl: 3, xp: 5, in: [['logs', 1]], out: ['javelin_shaft', 15], ticks: 3, verb: 'carve' });
// crossbow strings: sinew, dried over a fire from raw beef, then spun
def('sinew', 'Sinew', ['sinew'], 4, { desc: 'Dried animal sinew. It can be spun into a crossbow string.' });
def('cb_string', 'Crossbow string', ['cbstring'], 10, { desc: 'A tough string for a crossbow.' });
RECIPES.push({ id: 'cook_sinew', station: 'range', skill: 'cooking', lvl: 1, xp: 3, in: [['raw_beef', 1]], out: ['sinew', 1], ticks: 4, verb: 'dry' });
RECIPES.push({ id: 'spin_cb_string', station: 'spinwheel', skill: 'weaving', lvl: 10, xp: 15, in: [['sinew', 1]], out: ['cb_string', 1], ticks: 3, verb: 'spin' });

// ---------- Smithing: one-off pieces other trades use ----------
// (steel nails are the same nails as bronze and iron ones, just more of them from a bar)
[['bronze_wire', 'Bronze wire', 'wire', '#b87a3d', 'bronze', 5, 4, 'Thin bronze wire, for jewellery and traps.'],
 ['baking_tin', 'Baking tin', 'bakingtin', '#b87a3d', 'bronze', 8, 1, 'A tin for baking cakes in.'],
 ['roasting_spit', 'Roasting spit', 'spit', '#b87a3d', 'bronze', 9, 1, 'A bronze spit for roasting meat over a fire.'],
 ['lantern_frame', 'Lantern frame', 'lanternframe', '#8b8f99', 'iron', 26, 1, 'An iron frame. Glass and a wick make it a lantern.'],
 ['nails', 'Nails', 'nails', '#cfd5dd', 'steel', 34, 35, ''],
 ['steel_studs', 'Steel studs', 'studs', '#cfd5dd', 'steel', 36, 1, 'Steel studs, for studding leather armour.'],
 ['hooded_lantern_frame', 'Hooded lantern frame', 'hoodframe', '#cfd5dd', 'steel', 49, 1, 'A steel frame with a hood to shutter the light.']]
  .forEach(([id, n, ic, col, m, l, k, desc]) => {
    const t = TIERS.find(t => t.id === m);
    if (!ITEMS[id]) def(id, n, [ic, col], t.bar * 1.2 / k, { desc, stack: k > 1 || undefined });
    RECIPES.push({ id: 'smith_' + (id === 'nails' ? 'steel_nails' : id), station: 'anvil', skill: 'smithing', lvl: l, xp: t.sxp, in: [[m + '_bar', 1]], out: [id, k], ticks: 5, verb: 'smith' });
  });

// ---------- silver and gold ----------
// The island has one vein of each in the mine, too deep for island picks: the mining coach says what they are for,
// and the jeweller lends you a few bars to learn with. More waits on the mainland.
def('silver_ore', 'Silver ore', ['ore', '#d8dde6'], 30);
def('gold_ore', 'Gold ore', ['ore', '#f2c448'], 60);
def('silver_bar', 'Silver bar', ['bar', '#d8dde6'], 75, { desc: 'Soft, bright silver, for jewellery.' });
def('gold_bar', 'Gold bar', ['bar', '#f2c448'], 150, { desc: 'Heavy gold, for jewellery.' });
RECIPES.push({ id: 'smelt_silver', station: 'furnace', skill: 'smithing', lvl: 20, xp: 13.7, in: [['silver_ore', 1]], out: ['silver_bar', 1], ticks: 4, verb: 'smelt' });
RECIPES.push({ id: 'smelt_gold', station: 'furnace', skill: 'smithing', lvl: 40, xp: 22.5, in: [['gold_ore', 1]], out: ['gold_bar', 1], ticks: 4, verb: 'smelt' });
ROCKS.silver = { name: 'Silver rock', lvl: 20, xp: 40, item: 'silver_ore', base: 0.2, respawn: 50, col: '#d8dde6',
  locked: 'The silver runs too deep here for an island pick. Jewellers buy silver on the mainland.' };
ROCKS.gold = { name: 'Gold rock', lvl: 40, xp: 65, item: 'gold_ore', base: 0.15, respawn: 60, col: '#f2c448',
  locked: 'The gold is buried too deep for an island pick. You will find workable gold on the mainland.' };

// the mining coach says what the two veins are for
if (TEACH.mining && Array.isArray(TEACH.mining[0])) {
  const L = TEACH.mining[0];
  L[0] = L[0].replace('Every rock in this mine is copper or tin', 'Nearly every rock in this mine is copper or tin');
  const at = L.findIndex(s => typeof s === 'string' && /coal/i.test(s));
  L.splice(at < 0 ? L.length : at + 1, 0,
    'See the pale rock flecked with white, and the one with yellow glinting in it? That is silver and gold. Jewellers make rings, amulets and circlets from them.',
    'But those veins run too deep for island picks. You cannot mine them here: that waits until you reach the mainland.');
}

// ---------- the make menu: new armour pieces go under Armour ----------
{
  const base = makeTab;
  makeTab = function (r) {
    const id = r.out[0], e = ITEMS[id] && ITEMS[id].equip;
    if (e && e.def && /plateskirt|chainbody|kiteshield|gauntlets|sabatons/.test(id)) return 'Armour';
    return base(r);
  };
}

// ===================== Batch 2: Leatherworking =====================
// Old School levels and xp. Bracers and studded and cinderscale pieces help Ranged as well as Defence, like vambraces,
// studded leather and snakeskin; hardened leather is the tougher, heavier step between leather and metal.
const LW = (id, lvl, xp, inp, tool, verb = 'stitch') => RECIPES.push({ id: 'craft_' + id, station: 'leatherbench', skill: 'leatherworking', lvl, xp, in: inp, out: [id, 1], ticks: 4, tool, verb });
const HARD = '#6e4424', STUD = '#8a5a30', CINDER = '#b0482a';
def('hardened_leather', 'Hardened leather', ['hardleather', '#8a5028'], 30, { desc: 'Leather boiled in tallow until it is stiff as a board.' });
LW('hardened_leather', 25, 5, [['leather', 1], ['tallow', 1]], null, 'harden');
// id, name, icon, colour, level, xp, inputs, slot, defence, ranged, requirement, tool
[['leather_bracers', 'Leather bracers', 'bracers', LEATHER, 11, 22, [['leather', 1]], 'hands', 1, 4, null, 'needle'],
 ['hardleather_body', 'Hardened leather body', 'body', HARD, 28, 35, [['hardened_leather', 1]], 'body', 8, 0, { defence: 10 }, 'needle'],
 ['badger_gloves', 'Badger-fur gloves', 'gloves', '#6a6a6a', 33, 60, [['badger_fur', 2]], 'hands', 2, 1, null, 'needle'],
 ['hardleather_shield', 'Hardened leather shield', 'shield', HARD, 41, 70, [['hardened_leather', 2], ['wooden_shield', 1], ['nails', 15]], 'shield', 8, 0, { defence: 20 }, null],
 ['studded_body', 'Studded body', 'studded_body', STUD, 41, 40, [['leather_body', 1], ['steel_studs', 1]], 'body', 11, 8, { defence: 20, ranged: 20 }, null],
 ['studded_chaps', 'Studded chaps', 'studded_chaps', STUD, 44, 42, [['leather_chaps', 1], ['steel_studs', 1]], 'legs', 7, 6, { ranged: 20 }, null],
 ['cinder_boots', 'Cinderscale boots', 'boots', CINDER, 45, 30, [['cinder_scale', 6]], 'feet', 3, 3, { defence: 30, ranged: 30 }, 'needle'],
 ['cinder_bracers', 'Cinderscale bracers', 'bracers', CINDER, 47, 35, [['cinder_scale', 8]], 'hands', 2, 7, { defence: 30, ranged: 30 }, 'needle'],
 ['cinder_hood', 'Cinderscale hood', 'hood', CINDER, 48, 45, [['cinder_scale', 5]], 'head', 4, 4, { defence: 30, ranged: 30 }, 'needle'],
 ['cinder_chaps', 'Cinderscale chaps', 'legs', CINDER, 51, 50, [['cinder_scale', 12]], 'legs', 7, 6, { defence: 30, ranged: 30 }, 'needle'],
 ['cinder_body', 'Cinderscale body', 'body', CINDER, 53, 55, [['cinder_scale', 15]], 'body', 13, 9, { defence: 30, ranged: 30 }, 'needle'],
 ['cinder_shield', 'Cinderscale shield', 'shield', CINDER, 56, 100, [['cinder_scale', 2], ['wooden_shield', 1], ['nails', 15]], 'shield', 10, 4, { defence: 30, ranged: 30 }, null]]
  .forEach(([id, n, ic, col, l, xp, inp, slot, d, rng, req, tool]) => {
    const val = inp.reduce((v, [i, k]) => v + ITEMS[i].value * k, 0) * 1.2 + 10;
    const equip = { slot, def: d }; if (rng) equip.rng = rng; if (req) equip.req = req;
    def(id, n, [ic, col], val, { equip, col });
    LW(id, l, xp, inp, tool);
  });
// the fox-fur cloak: warm and quiet; later it will help with Hunter catches (docs/CRAFTABLES.md)
def('fox_cloak', 'Fox-fur cloak', ['cloak', '#c8602a', '#5a4630'], 220, { equip: { slot: 'cape', def: 1 }, col: '#c8602a', desc: 'A soft fox-fur cloak. Animals barely hear you coming.' });
LW('fox_cloak', 26, 75, [['fox_fur', 3], ['wool_cloth', 1]], 'needle');

// ===================== Batch 3: Jewellery and gem bolt tips =====================
// At the jeweller's bench, on the Gemcutting skill. Silver takes the soft gems, gold the hard ones, as in Old School.
// Until Magic can enchant them, each piece gives a small bonus: rings strength, necklaces defence, bracelets (worn in
// the trinket slot) ranged accuracy, amulets a little of everything and some magic. Amulets are strung with yarn.
const SILVER = '#d8dde6', GOLD = '#f2c448';
const JW = (id, lvl, xp, inp, out = 1) => RECIPES.push({ id: 'jewel_' + id, station: 'jewelbench', skill: 'gemcutting', lvl, xp, in: inp, out: [id, out], ticks: 4, verb: 'make' });
// kind: icon with a gem, slot, icon without one
const JEWEL_KIND = { ring: ['ring', 'ring', 'ring_plain'], necklace: ['necklace', 'neck', 'necklace_plain'], bracelet: ['bracelet', 'trinket', 'bracelet_plain'], amulet: ['gemamulet', 'neck', 'amulet_plain'] };
function jewelStats(kind, t) {
  if (kind === 'ring') return { str: t };
  if (kind === 'necklace') return { def: t };
  if (kind === 'bracelet') return { rng: t };
  return { atk: t, str: Math.ceil(t / 2), def: Math.ceil(t / 2), mag: t };
}
// metal, gem (null: plain gold), strength of the piece, [ring, necklace, bracelet, amulet] levels and xp
[['silver', 'opal', 1, [1, 16, 22, 27], [10, 35, 45, 55]],
 ['silver', 'jade', 2, [13, 25, 29, 34], [32, 54, 60, 70]],
 ['silver', 'topaz', 3, [16, 32, 38, 45], [35, 70, 75, 80]],
 ['gold', null, 1, [5, 6, 7, 8], [15, 20, 25, 30]],
 ['gold', 'sapphire', 3, [20, 22, 23, 24], [40, 55, 60, 65]],
 ['gold', 'emerald', 4, [27, 29, 30, 31], [55, 60, 65, 70]],
 ['gold', 'ruby', 5, [34, 40, 42, 50], [70, 75, 80, 85]],
 ['gold', 'diamond', 6, [43, 56, 58, 70], [85, 90, 95, 100]],
 ['gold', 'starstone', 8, [55, 72, 74, 80], [100, 105, 110, 150]]]
  .forEach(([metal, gem, t, lv, xp]) => {
    const mcol = metal === 'silver' ? SILVER : GOLD, gcol = gem && ITEMS[gem].icon[1];
    ['ring', 'necklace', 'bracelet', 'amulet'].forEach((kind, k) => {
      const [ic, slot, plain] = JEWEL_KIND[kind], id = (gem || 'gold') + '_' + kind;
      const inp = [[metal + '_bar', 1]]; if (gem) inp.push([gem, 1]); if (kind === 'amulet') inp.push(['yarn', 1]);
      const name = gem ? ITEMS[gem].name + ' ' + kind : 'Gold ' + kind;
      def(id, name, gem ? [ic, mcol, gcol] : [plain, mcol], (ITEMS[metal + '_bar'].value + (gem ? ITEMS[gem].value : 0)) * 1.5,
        { equip: Object.assign({ slot }, jewelStats(kind, t)), desc: kind === 'amulet' ? 'Strung on a cord of yarn. One day a mage could enchant it.' : 'One day a mage could enchant it.' });
      JW(id, lv[k], xp[k], inp);
    });
  });
// silver, other
def('silver_sigil', 'Silver sigil', ['sigil', SILVER], 120, { equip: { slot: 'neck', def: 1 }, desc: 'A silver flame on a cord, the sign of the hearth. Priests will bless it, one day.' });
JW('silver_sigil', 16, 50, [['silver_bar', 1]]);
def('silver_sickle', 'Silver sickle', ['sickle', SILVER], 120, { desc: 'A bright silver sickle. Foragers swear by them.' });
JW('silver_sickle', 18, 50, [['silver_bar', 1]]);
def('silver_circlet', 'Silver circlet', ['circlet', SILVER, '#d0203a'], 120, { equip: { slot: 'head', def: 1, mag: 2 }, desc: 'A thin silver band. Runecrafters bind runes into circlets like this.' });
JW('silver_circlet', 23, 52.5, [['silver_bar', 1]]);
def('gold_circlet', 'Gold circlet', ['circlet', GOLD, '#d0203a'], 230, { equip: { slot: 'head', def: 1, mag: 4 }, desc: 'A heavy gold band, for the stronger rune circlets.' });
JW('gold_circlet', 42, 35, [['gold_bar', 1]]);
def('silver_bolt_tips', 'Silver bolt tips', ['bolttips', SILVER], 8, { stack: true });
JW('silver_bolt_tips', 21, 50, [['silver_bar', 1]], 10);
def('silver_bolts', 'Silver bolts', ['bolts', SILVER], 12, { stack: true, akind: 'bolt', col: SILVER, equip: { slot: 'ammo', rstr: 18 }, desc: 'The restless dead fear silver.' });
RECIPES.push({ id: 'fletch_silver_bolts', station: 'fletch', skill: 'fletching', lvl: 43, xp: 2.5, batch: 10, in: [['silver_bolt_tips', 1], ['feather', 1]], out: ['silver_bolts', 1], ticks: 3, verb: 'fletch' });

// gem bolt tips (cut at the gem bench: one gem gives 12) and gem-tipped bolts (base bolts + tips, at the fletching bench).
// gem, tips level and xp, base bolts, bolts level and xp, extra ranged strength
[['opal', 11, 1.5, 'bronze_bolts', 11, 1.6, 2], ['jade', 26, 2.4, 'iron_bolts', 26, 2.4, 3], ['topaz', 48, 3.9, 'steel_bolts', 48, 3.9, 4],
 ['sapphire', 56, 4, 'moonsilver_bolts', 56, 4.7, 4], ['emerald', 58, 5.5, 'moonsilver_bolts', 58, 5.5, 5]]
  .forEach(([gem, tl, tx, base, bl, bx, plus]) => {
    const gcol = ITEMS[gem].icon[1], gn = ITEMS[gem].name;
    def(gem + '_bolt_tips', gn + ' bolt tips', ['bolttips', gcol], ITEMS[gem].value / 10, { stack: true });
    RECIPES.push({ id: 'cut_' + gem + '_bolt_tips', station: 'gembench', skill: 'gemcutting', lvl: tl, xp: tx, in: [[gem, 1]], out: [gem + '_bolt_tips', 12], ticks: 4, tool: 'chisel', verb: 'cut' });
    const b = ITEMS[base];
    def(gem + '_bolts', gn + '-tipped bolts', ['gembolts', b.col, gcol], b.value + ITEMS[gem].value / 10, { stack: true, akind: 'bolt', col: b.col,
      equip: { slot: 'ammo', rstr: b.equip.rstr + plus }, desc: 'Gem-tipped bolts. An enchanter could wake the stone in them, one day.' });
    RECIPES.push({ id: 'fletch_' + gem + '_bolts', station: 'fletch', skill: 'fletching', lvl: bl, xp: bx, batch: 10, in: [[base, 1], [gem + '_bolt_tips', 1]], out: [gem + '_bolts', 1], ticks: 3, verb: 'fletch' });
  });

// the make menu: jewellery tab for bracelets, circlets and sigils too; the sickle is a tool
{
  const base = makeTab;
  makeTab = function (r) {
    const id = r.out[0], e = ITEMS[id] && ITEMS[id].equip;
    if (e && /_ring$|_necklace$|_bracelet$|_amulet$|circlet|sigil/.test(id)) return 'Jewellery';
    if (id === 'silver_sickle') return 'Tools';
    return base(r);
  };
}

// Ottilie's lesson: a few silver and gold bars to learn jewellery with, once, and where more comes from
if (TEACH.gemcutting && Array.isArray(TEACH.gemcutting[0])) {
  TEACH.gemcutting[0].push(
    'Once you can cut a stone, you can set it. Take these few bars of silver and gold, and another rough opal. Cut it, and at my jeweller\'s bench a silver bar and a cut opal make an opal ring. I sell more opals if you want them.',
    'Look after them. No silver or gold is dug on this island: the veins in the mine run too deep. You will not get more until you reach the mainland.');
}
{
  const base = teach;
  teach = function (type) {
    base(type);
    if (type === 'gemcutter' && !P.flags.jewelBars) {
      P.flags.jewelBars = 1; giveItem('silver_bar', 3); giveItem('gold_bar', 2); giveItem('uncut_opal', 1);
      msg('Gemcutter Ottilie gives you 3 silver bars, 2 gold bars and an uncut opal.', 'quest');
    }
  };
}

// ===================== Batch 4: Cooking, with the water and pottery it needs =====================
// ---------- containers come back ----------
// A recipe's `back` list is handed back once it is made (or burnt): the pail the water was in, the pot the flour was in,
// the baking tin. Food's `after` is what is left in your hand when you eat it: half a pie, the next slice, the dish or bowl.
{
  const base = makeTick;
  makeTick = function (a) {
    const r = a.r, before = r.back && invCount(r.out[0]) + invCount('burnt_food');
    base(a);
    if (r.back) { const made = invCount(r.out[0]) + invCount('burnt_food') - before; if (made > 0) for (const [id, n] of r.back) giveItem(id, n * made / r.out[1]); }
  };
}
{
  const base = eat;
  eat = function (i) {
    const s = P.inv[i], it = s && ITEMS[s.id];
    base(i);
    if (!it || P.inv[i]) return; // (too soon after the last bite: nothing was eaten)
    if (it.after) P.inv[i] = { id: it.after, n: 1 };
    if (it.boostSkill) { P.boost[it.boostSkill] = Math.max(P.boost[it.boostSkill] || 0, it.boostAmt); msg(`You feel your ${SKILL_NAME[it.boostSkill]} rise.`, 'dim'); }
    UI.dirty = true;
  };
}

// ---------- well water ----------
// Wells are water sources: fill a pail or a bowl at one. Water goes into dough, soft clay and stews.
station('well', 'Well', 'A stone well with a bucket on a rope. The water is cold and clean.', 'Well - what would you like to fill?');
const WATER = '#5a9ad8';
def('water_pail', 'Pail of water', ['pail', WATER], 6, { desc: 'Cold well water.' });
def('bowl_of_water', 'Bowl of water', ['stew', WATER, '#b8643a'], 4, { desc: 'A bowl of well water, for a stew.' });
RECIPES.push({ id: 'fill_pail', station: 'well', skill: 'cooking', lvl: 1, xp: 0, in: [['pail', 1]], out: ['water_pail', 1], ticks: 2, verb: 'fill' },
  { id: 'fill_bowl', station: 'well', skill: 'cooking', lvl: 1, xp: 0, in: [['bowl', 1]], out: ['bowl_of_water', 1], ticks: 2, verb: 'fill' });

// ---------- pottery (Masonry, at the masonry bench) ----------
// Clay from the clay rocks in the island mine, softened with water, then shaped and fired in one go.
const CLAY = '#b8643a';
def('clay', 'Clay', ['clay', '#8a7a6a'], 2, { desc: 'Stiff grey clay. Work some water into it to soften it.' });
def('soft_clay', 'Soft clay', ['clay', '#a89480'], 4, { desc: 'Clay soft enough to shape.' });
ROCKS.clay = { name: 'Clay rock', lvl: 1, xp: 5, item: 'clay', base: 0.4, respawn: 3, col: '#a89480' };
RECIPES.push({ id: 'mason_soft_clay', station: 'masonbench', skill: 'masonry', lvl: 1, xp: 1, in: [['clay', 1], ['water_pail', 1]], out: ['soft_clay', 1], back: [['pail', 1]], ticks: 2, verb: 'soften' });
[['clay_pot', 'Clay pot', 'pot', 1, 12.6, 'For flour, among other things.'], ['clay_cup', 'Clay cup', 'cup', 3, 17, 'A plain fired cup.'],
 ['pie_dish', 'Pie dish', 'piedish', 7, 25, 'A shallow dish for baking pies.'], ['bowl', 'Bowl', 'bowl', 8, 33, 'A fired clay bowl, for stews and eggs.'],
 ['plant_pot', 'Plant pot', 'plantpot', 19, 37.5, 'A pot for growing saplings.'], ['pot_lid', 'Pot lid', 'potlid', 25, 40, 'A lid for a clay pot.'],
 ['clay_jug', 'Clay jug', 'jug', 32, 50, 'A jug with a good pouring lip.']]
  .forEach(([id, n, ic, l, xp, desc]) => {
    def(id, n, [ic, CLAY], 4 + l, { desc });
    RECIPES.push({ id: 'mason_' + id, station: 'masonbench', skill: 'masonry', lvl: l, xp, in: [['soft_clay', 1]], out: [id, 1], ticks: 4, verb: 'shape and fire' });
  });
def('roof_tile', 'Roof tile', ['relic', '#b8603a'], 12, { desc: 'A fired clay roof tile. Builders want them by the stack.' }); // its own item: Archaeology's old relic is relic_roof_tile
RECIPES.push({ id: 'mason_roof_tile', station: 'masonbench', skill: 'masonry', lvl: 40, xp: 60, in: [['soft_clay', 1]], out: ['roof_tile', 4], ticks: 4, verb: 'shape and fire' });

// ---------- kitchen basics (at the range: milling, dough, churning) ----------
// kitchen: 1 marks work done at a range's worktop (grinding, mixing, churning): a campfire does not offer it
const KR = (id, lvl, xp, inp, out, ex = {}) => RECIPES.push(Object.assign({ id: 'cook_' + id, station: 'range', skill: 'cooking', lvl, xp, in: inp, out, ticks: 4, verb: 'cook' }, ex));
def('pot_of_flour', 'Pot of flour', ['flour', '#f0ead8'], 10, { desc: 'Barley ground fine.' });
def('bread_dough', 'Bread dough', ['dough', '#ead6a8'], 8);
def('pie_shell', 'Pie shell', ['pieshell', '#e8c890', CLAY], 12, { desc: 'An empty pastry case in a pie dish.' });
def('cream', 'Cream', ['cream', '#f6f0e0', '#5a7ec0'], 10, { heal: 1 });
def('butter', 'Butter', ['butter', '#f4e070'], 14, { desc: 'A pat of butter.' });
def('cheese', 'Cheese', ['cheese', '#f0c850'], 18, { heal: 2 });
KR('flour', 1, 2, [['barley', 2], ['clay_pot', 1]], ['pot_of_flour', 1], { verb: 'grind', kitchen: 1 });
KR('dough', 1, 1, [['pot_of_flour', 1], ['water_pail', 1]], ['bread_dough', 1], { verb: 'mix', back: [['clay_pot', 1], ['pail', 1]], kitchen: 1 });
KR('bread', 1, 40, [['bread_dough', 1]], ['bread', 1], { stop: 35, verb: 'bake' });
KR('pie_shell', 7, 1, [['bread_dough', 1], ['pie_dish', 1]], ['pie_shell', 1], { verb: 'make', kitchen: 1 });
KR('cream', 21, 18, [['milk_pail', 1]], ['cream', 1], { verb: 'churn', back: [['pail', 1]], kitchen: 1 });
KR('butter', 38, 40.5, [['milk_pail', 1]], ['butter', 1], { verb: 'churn', back: [['pail', 1]], kitchen: 1 });
KR('cheese', 48, 64, [['milk_pail', 1]], ['cheese', 1], { verb: 'churn', back: [['pail', 1]], kitchen: 1 });

// ---------- pies: two bites each; the skill pies give a small boost ----------
// key, name, filling colour, level, xp, heal per bite, burn-stop level, filling, boost skill and amount
[['bramble', 'Bramble pie', '#7a2a5a', 10, 78, 5, 38, [['berries', 1]]],
 ['beef', 'Beef pie', '#8a4a2a', 20, 110, 6, 50, [['cooked_beef', 1]]],
 ['crab_apple', 'Crab-apple pie', '#c8a040', 30, 130, 7, 58, [['crab_apple', 1]]],
 ['hedgerow', 'Hedgerow pie', '#7a8a3a', 34, 138, 6, 62, [['hazelnuts', 1], ['berries', 1], ['crab_apple', 1]], 'farming', 3],
 ['fisher', "Fisher's pie", '#d8b080', 47, 164, 6, 72, [['cooked_trout', 1], ['cooked_salmon', 1]], 'fishing', 3],
 ['moonleaf', 'Moonleaf pie', '#6a9aa0', 52, 180, 6, 76, [['moonleaf', 1], ['honeybloom', 1]], 'herblore', 4],
 ['chanterelle', 'Chanterelle pie', '#d89a40', 60, 200, 8, 84, [['chanterelle', 1], ['butter', 1]], 'leatherworking', 4],
 ['ember', 'Ember pie', '#e0502a', 73, 220, 10, 94, [['ember_root', 1], ['emberfungus', 1]], 'fletching', 4]]
  .forEach(([k, n, col, l, xp, heal, stop, fill, sk, amt]) => {
    const id = k + '_pie', half = 'half_' + id, bo = sk ? { boostSkill: sk, boostAmt: amt } : {};
    def(half, 'Half a ' + n.toLowerCase(), ['pie', col, CLAY], 8 + l, Object.assign({ heal, after: 'pie_dish' }, bo));
    def(id, n, ['pie', col, CLAY], 16 + l * 2, Object.assign({ heal, after: half, desc: 'Two good bites, and you keep the dish.' }, bo));
    KR(id, l, xp, [['pie_shell', 1], ...fill], [id, 1], { stop, verb: 'bake' });
  });

// ---------- stews, bakes, flatbreads and cakes ----------
def('scrambled_eggs', 'Scrambled eggs', ['scrambled', '#f4d040'], 20, { heal: 5, after: 'bowl' });
KR('scrambled_eggs', 13, 50, [['egg', 2], ['bowl', 1]], ['scrambled_eggs', 1], { stop: 40 });
def('hearty_stew', 'Hearty stew', ['stew', '#8a4a2a', CLAY], 30, { heal: 11, after: 'bowl' });
KR('hearty_stew', 25, 117, [['cooked_beef', 1], ['wild_mushroom', 1], ['bowl_of_water', 1]], ['hearty_stew', 1], { stop: 58 });
def('fishcake', 'Fishcake', ['fishcake', '#d09040'], 30, { heal: 11 });
KR('fishcake', 31, 100, [['cooked_trout', 1], ['pot_of_flour', 1], ['egg', 1]], ['fishcake', 1], { stop: 60, back: [['clay_pot', 1]] });
def('ember_curry', 'Ember curry', ['stew', '#d8502a', CLAY], 60, { heal: 19, after: 'bowl' });
KR('ember_curry', 60, 280, [['cooked_beef', 1], ['ember_root', 1], ['bowl_of_water', 1]], ['ember_curry', 1], { stop: 84 });
// flatbreads: two halves each
[['cheese_flatbread', 'Cheese flatbread', '#e8c048', 35, 143, 7, [['bread_dough', 1], ['cheese', 1]], 68],
 ['beef_flatbread', 'Beef flatbread', '#a8502a', 45, 26, 8, [['cheese_flatbread', 1], ['cooked_beef', 1]]],
 ['oyster_flatbread', 'Oyster flatbread', '#c8a890', 55, 39, 9, [['cheese_flatbread', 1], ['cooked_oyster', 1]]],
 ['orchard_flatbread', 'Orchard flatbread', '#d8b040', 65, 45, 11, [['cheese_flatbread', 1], ['crab_apple', 1], ['honeycomb', 1]]]]
  .forEach(([id, n, col, l, xp, heal, inp, stop]) => {
    def('half_' + id, 'Half a ' + n.toLowerCase(), ['flatbread', col], 6 + l, { heal });
    def(id, n, ['flatbread', col], 12 + l * 2, { heal, after: 'half_' + id });
    KR(id, l, xp, inp, [id, 1], stop ? { stop, verb: 'bake' } : { verb: 'top' });
  });
// cakes: three slices each, and the baking tin comes back
[['honey_cake', 'Honey cake', '#f0e0c0', 40, 180, 4, [['pot_of_flour', 1], ['egg', 1], ['milk_pail', 1], ['baking_tin', 1]], [['clay_pot', 1], ['pail', 1], ['baking_tin', 1]], 70],
 ['glazed_cake', 'Honey-glazed cake', '#d89a40', 50, 30, 5, [['honey_cake', 1], ['honeycomb', 1]], null]]
  .forEach(([id, n, col, l, xp, heal, inp, back, stop]) => {
    def(id + '_slice', 'Slice of ' + n.toLowerCase(), ['cake', col], 4 + l / 2, { heal });
    def(id + '_2', '2/3 ' + n.toLowerCase(), ['cake', col], 8 + l, { heal, after: id + '_slice' });
    def(id, n, ['cake', col], 12 + l * 2, { heal, after: id + '_2', desc: 'Three good slices.' });
    KR(id, l, xp, inp, [id, 1], Object.assign(stop ? { stop, verb: 'bake' } : { verb: 'glaze' }, back ? { back } : {}));
  });
// roast hare: a rabbit turned on a roasting spit
def('roast_hare', 'Roast hare', ['meat', '#8a5a2a'], 20, { heal: 7 });
KR('roast_hare', 16, 70, [['raw_rabbit', 1]], ['roast_hare', 1], { stop: 50, tool: 'roasting_spit', verb: 'roast' });
// ---------- Batch 5: Herblore ----------
// two new secondaries: ground fang (crush a fang with the pestle) and spider eggs (cave spiders drop them)
def('ground_fang', 'Ground fang', ['dust', '#e8e0c8'], 24, { desc: 'A crushed fang. Mix it into a battle tonic.' });
def('spider_eggs', 'Spider eggs', ['eggs', '#c8d0a0'], 30, { desc: 'A sticky clutch from a cave spider. Mix it into a restoring draught.' });
RECIPES.push({ id: 'grind_fang', station: 'mix', skill: 'herblore', lvl: 1, xp: 1, in: [['fang', 1]], out: ['ground_fang', 1], ticks: 2, tool: 'pestle', verb: 'grind' });
if (MOBS.spider && !MOBS.spider.drops.some(d => d[0] === 'spider_eggs')) MOBS.spider.drops.push(['spider_eggs', 1, 1, .3]);
MIX_ITEMS.add('fang'); MIX_ITEMS.add('ground_fang'); MIX_ITEMS.add('herb_paste'); MIX_ITEMS.add('spider_eggs');
// drinks can now also give run energy back and clear lowered stats
const baseDrink = drink;
drink = function (i) {
  const s = P.inv[i], d = s && ITEMS[s.id] && ITEMS[s.id].drink;
  if (!d || G.tick < P.eatAt || !(d.energy || d.restore)) return baseDrink(i);
  const name = ITEMS[s.id].name.toLowerCase(), col = ITEMS[s.id].icon[1];
  if (!d.heal && !d.boost && !d.pray) {
    P.inv[i] = null; P.eatAt = G.tick + 3; P.atkCd = Math.max(P.atkCd, 2);
  } else baseDrink(i);
  const did = [];
  if (d.energy) { P.energy = Math.min(100, (P.energy == null ? 100 : P.energy) + d.energy); P.tiredSaid = false; did.push('You get your breath back.'); }
  if (d.restore) { let n = 0; for (const k in P.boost || {}) if (P.boost[k] < 0) { delete P.boost[k]; n++; } did.push(n ? 'Your weakened skills come back.' : 'You feel clear-headed.'); }
  if (!d.heal && !d.boost && !d.pray) { msg(`You drink the ${name}. ${did.join(' ')}`); Sfx.play('eat'); fx(P.x, P.y, 'level', 8, col); }
  else msg(did.join(' '));
  UI.dirty = true;
};
[['hearthleaf_tea', 'Hearthleaf tea', '#a8c060', 8, 40, 'wild_herb', 'apple', { energy: 30 }, 'A warm cup. It heals nothing, but it chases the tiredness out of your legs: run energy comes back.', null],
 ['restoring_draught', 'Restoring draught', '#e07aa0', 22, 62.5, 'moonleaf', 'spider_eggs', { restore: 1 }, 'A potion. Brings back skills that have been lowered.'],
 ['second_wind', 'Second-wind tonic', '#e8c870', 26, 67.5, 'moonleaf', 'honeycomb', { energy: 15 }, 'A potion. Gives back some run energy.'],
 ['battle_tonic', 'Battle tonic', '#c8a040', 36, 84, 'moonleaf', 'ground_fang', { boost: ['attack', 'strength'], b: 3, p: .1 }],
 ['greater_keen', 'Greater keen tonic', '#2a78d0', 45, 100, 'bloodthistle', 'wild_mushroom', { boost: ['attack'], b: 5, p: .15 }],
 ['anglers_tonic', "Angler's tonic", '#40b0b0', 50, 112.5, 'bloodthistle', 'seaweed', { boost: ['fishing'], b: 3, p: 0 }],
 ['greater_second_wind', 'Greater second wind', '#f0a840', 52, 117.5, 'bloodthistle', 'honeycomb', { energy: 20 }, 'A potion. Gives back a good deal of run energy.'],
 ['trackers_tonic', "Tracker's tonic", '#a06a3a', 53, 120, 'bloodthistle', 'fox_fur', { boost: ['hunter'], b: 3, p: 0 }],
 ['greater_ox', 'Greater ox tonic', '#b0601a', 55, 125, 'bloodthistle', 'hazelnuts', { boost: ['strength'], b: 5, p: .15 }]]
  .forEach(([id, name, col, l, xp, herb, sec, d, desc, tool]) => {
    const what = desc || `A potion. Raises your ${d.boost.map(k => SKILL_NAME[k]).join(' and ')} for a while.`;
    def(id, name, [tool === null ? 'cup' : 'vial', col], 10 + l * 6, { drink: d, desc: what });
    RECIPES.push({ id: 'mix_' + id, station: 'mix', skill: 'herblore', lvl: l, xp, in: [['vial', 1], [herb, 1], [sec, 1]], out: [id, 1], ticks: 2, tool: tool === null ? undefined : 'pestle', verb: tool === null ? 'brew' : 'mix' });
    MIX_ITEMS.add(sec);
  });
// ---------- Batch 6: Glassblowing, Weaving, Woodworking ----------
const RP = (id, station, skill, lvl, xp, inp, out, tool, verb, extra) => RECIPES.push(Object.assign({ id, station, skill, lvl, xp, in: inp, out, ticks: 3, tool, verb }, extra || {}));
// glass: a drinking glass, jars, a fishbowl and three lanterns that never burn out
def('drinking_glass', 'Drinking glass', ['drinkglass', '#c8e8f0'], 8, { desc: 'A plain glass. A pint served in one sells for more.' });
def('specimen_jar', 'Specimen jar', ['jar', '#c8e8f0'], 20, { desc: 'A glass jar with a stopper. Hunters keep caught bugs in them.' });
def('fishbowl', 'Fishbowl', ['fishbowl', '#a8d8f0'], 45, { desc: 'A round glass bowl. It would look nice on a shelf with a minnow in it.' });
def('candle_lantern', 'Candle lantern', ['candlelantern', '#f0d890'], 30, { lasts: 1, desc: 'A candle behind glass. The draught cannot get at it, so it never gutters out.' });
def('oil_lantern', 'Oil lantern', ['oillantern', '#e8b040'], 90, { lasts: 1, desc: 'An iron lantern with a tallow wick. Brighter than a candle, and it lasts.' });
def('hooded_lantern', 'Hooded lantern', ['hoodlantern', '#f0c060'], 160, { lasts: 1, desc: 'A steel lantern with a lens and a hood: it throws a beam into dark caves.' });
LIGHTS.unshift('hooded_lantern', 'oil_lantern', 'candle_lantern');
RP('blow_drinking_glass', 'glassbench', 'glassblowing', 1, 17.5, [['molten_glass', 1]], ['drinking_glass', 1], 'blowpipe', 'blow');
RP('blow_candle_lantern', 'glassbench', 'glassblowing', 4, 19, [['molten_glass', 1], ['tallow_candle', 1]], ['candle_lantern', 1], 'blowpipe', 'blow');
RP('blow_specimen_jar', 'glassbench', 'glassblowing', 16, 30, [['molten_glass', 1]], ['specimen_jar', 1], 'blowpipe', 'blow');
RP('blow_oil_lantern', 'glassbench', 'glassblowing', 26, 50, [['molten_glass', 1], ['lantern_frame', 1], ['tallow', 1]], ['oil_lantern', 1], 'blowpipe', 'blow');
RP('blow_fishbowl', 'glassbench', 'glassblowing', 42, 42.5, [['molten_glass', 1]], ['fishbowl', 1], 'blowpipe', 'blow');
RP('blow_hooded_lantern', 'glassbench', 'glassblowing', 49, 55, [['glass_lens', 1], ['hooded_lantern_frame', 1], ['tallow', 1]], ['hooded_lantern', 1], 'blowpipe', 'fit');
// weaving: rope and a sack at the wheel and loom, and nets for bugs and diving
def('rope', 'Rope', ['rope', '#c8a868'], 18, { desc: 'Three threads twisted tight. Sailors, climbers and cavers all want rope.' });
def('sack', 'Sack', ['sack', '#c8b080'], 12, { desc: 'An empty linen sack. Farmers fill them with produce.' });
def('bug_net', 'Bug net', ['bugnet', '#e8e0c8'], 30, { desc: 'A fine net on a pole, for catching bugs and moths.' });
def('drift_net', 'Drift net', ['driftnet', '#a8c0c8'], 60, { desc: 'A long net that drifts with the tide. Divers leave them out to catch shrimp.' });
RP('spin_rope', 'spinwheel', 'weaving', 20, 25, [['linen_thread', 3]], ['rope', 1], undefined, 'twist');
RP('weave_sack', 'loom', 'weaving', 21, 38, [['linen_thread', 4]], ['sack', 1], undefined, 'weave');
RP('weave_bug_net', 'loom', 'weaving', 24, 30, [['linen_thread', 3], ['logs', 1]], ['bug_net', 1], undefined, 'knot');
RP('weave_drift_net', 'loom', 'weaving', 26, 55, [['linen_cloth', 2]], ['drift_net', 1], undefined, 'weave');
// woodworking: hunter sticks, a basket and a shield from each wood
def('noose_pole', 'Noose pole', ['noosepole', '#8a6a3a'], 20, { desc: 'A pole with a running loop of thread. Hunters slip it over small beasts.' });
def('teasing_stick', 'Teasing stick', ['teasestick', '#9a7a4a'], 8, { desc: 'A long thin stick for poking burrows and teasing things out.' });
def('willow_basket', 'Willow basket', ['basket', '#b89a5a'], 40, { desc: 'Woven willow. Farmers carry fruit in them.' });
RP('wood_teasing_stick', 'workbench', 'woodworking', 14, 10, [['logs', 1]], ['teasing_stick', 1], 'knife', 'whittle');
RP('wood_noose_pole', 'workbench', 'woodworking', 12, 20, [['logs', 1], ['linen_thread', 1]], ['noose_pole', 1], 'knife', 'make');
RP('wood_willow_basket', 'workbench', 'woodworking', 36, 56, [['willow_logs', 3]], ['willow_basket', 1], 'knife', 'weave');
[['oak', '#a87a42', 27, 50, 3, 10], ['willow', '#c0a060', 42, 83, 4, 20], ['maple', '#c8803a', 57, 116.5, 6, 30], ['yew', '#7a4a2a', 72, 150, 8, 40]]
  .forEach(([w, col, l, xp, d, req]) => {
    def(w + '_shield', w[0].toUpperCase() + w.slice(1) + ' shield', ['shield', col], 10 + l * 3, { equip: { slot: 'shield', def: d, req: { defence: req } }, col, desc: `Two ${w} logs planed and pegged into a round shield.` });
    RP('wood_' + w + '_shield', 'workbench', 'woodworking', l, xp, [[w + '_logs', 2]], [w + '_shield', 1], 'saw', 'make');
  });
// make menu: potions under Potions; lanterns, jars, nets, rope, sacks and baskets under Tools
{
  const base = makeTab;
  makeTab = function (r) {
    const id = r.out[0], it = ITEMS[id] || {};
    if (it.drink && r.skill === 'herblore') return 'Potions';
    if (it.lasts || /^(specimen_jar|rope|sack|bug_net|drift_net|willow_basket|noose_pole|teasing_stick)$/.test(id)) return 'Tools';
    return base(r);
  };
}
// ---------- Batch 7: Fletching ----------
// better logs give more arrow shafts per log, like OSRS
[['willow', 30, 15, 45], ['maple', 45, 20, 60], ['yew', 60, 25, 75]].forEach(([w, l, xp, n]) =>
  RECIPES.push({ id: 'fletch_' + w + '_shafts', station: 'fletch', skill: 'fletching', lvl: l, xp, in: [[w + '_logs', 1]], out: ['arrow_shaft', n], ticks: 3, verb: 'carve' }));
// ---------- Batch 8: Construction ----------
// ten furniture families in three woods, made at your crafting bench and set down in the building yard
RECIPES.push({ id: 'saw_maple_plank', station: 'sawhorse', skill: 'construction', lvl: 40, xp: 24, in: [['maple_logs', 1]], out: ['maple_plank', 1], tool: 'saw', ticks: 3, verb: 'saw' });
const WOODS3 = [['plank', '', '#c9965a', '#8a5a2b', 30], ['oak_plank', 'Oak ', '#a8733a', '#6b4423', 62], ['maple_plank', 'Maple ', '#d8a860', '#9a6a3a', 105]];
const FURN_ROOM = {}, YARD_LOOK = {};
// family, names per tier, levels, icon, room tab, planks, extra materials per tier, xp for the extras, what it does
[['bookcase', ['Wooden bookcase', 'Oak bookcase', 'Maple bookcase'], [4, 29, 45], 'bookcase', 'Study', 4, [[['nails', 4]], [['nails', 4]], [['nails', 4]]], 0],
 ['bed', ['Wooden bed', 'Oak bed', 'Maple bed'], [20, 30, 40], 'bed', 'Bedroom', 3, [[['nails', 3], ['wool_cloth', 2]], [['nails', 3], ['wool_cloth', 2]], [['nails', 3], ['linen_cloth', 2], ['wool_cloth', 2]]], 30, { verb: 'Rest' }],
 ['wardrobe', ['Wooden wardrobe', 'Oak wardrobe', 'Maple wardrobe'], [27, 39, 51], 'wardrobe', 'Bedroom', 3, [[['nails', 3]], [['nails', 3]], [['nails', 3]]], 0],
 ['chest', ['Wooden chest', 'Oak chest', 'Maple chest'], [10, 25, 46], 'chest', 'Workshop', 2, [[['nails', 2], ['bronze_bar', 1]], [['nails', 2], ['iron_bar', 1]], [['nails', 2], ['steel_bar', 1]]], 20],
 ['curtains', ['Linen curtains', 'Oak-railed curtains', 'Maple-railed curtains'], [18, 38, 54], 'curtains', 'Bedroom', 3, [[['linen_cloth', 2]], [['linen_cloth', 2]], [['wool_cloth', 2], ['linen_cloth', 2]]], 40],
 ['lectern', ['Wooden lectern', 'Oak lectern', 'Maple lectern'], [40, 47, 57], 'lectern', 'Study', 5, [[['nails', 2], ['ink', 1]], [['nails', 2], ['ink', 1]], [['nails', 2], ['ink', 2]]], 20],
 ['armour_stand', ['Wooden armour stand', 'Oak armour stand', 'Maple armour stand'], [28, 44, 55], 'armourstand', 'Workshop', 3, [[['iron_bar', 2]], [['steel_bar', 2]], [['steel_bar', 2]]], 40],
 ['tool_rack', ['Wooden tool rack', 'Oak tool rack', 'Maple tool rack'], [15, 35, 50], 'toolrack', 'Workshop', 2, [[['nails', 2]], [['nails', 2]], [['nails', 2]]], 0],
 ['repair_stand', ['Wooden repair stand', 'Oak repair stand', 'Maple repair stand'], [45, 52, 60], 'repairstand', 'Workshop', 3, [[['iron_bar', 2]], [['iron_bar', 2]], [['steel_bar', 2]]], 40]]
  .forEach(([fam, names, lvls, icon, room, planks, extra, exXp, use]) => WOODS3.forEach(([pl, pre, col, col2, per], i) => {
    const id = 'f_' + (i ? pl.replace('_plank', '_') : '') + fam;
    def(id, names[i], [icon, col, col2], 0, { desc: `Furniture for your building yard. Set it down on the paving.${use ? ' You can lie down on it for a rest.' : ''}` });
    RECIPES.push({ id: 'furn_' + id.slice(2), station: 'craftbench', skill: 'construction', lvl: lvls[i], xp: planks * per + exXp * (i + 1), in: [[pl, planks]].concat(extra[i]), out: [id, 1], tool: 'saw', ticks: 5, verb: 'build' });
    PIECES[id] = use ? { verb: use.verb, heal: i + 2 } : { verb: null };
    FURN_ROOM[id] = room; YARD_LOOK[id] = [fam, col, col2];
  }));
// rugs are woven, not sawn: three of them, still made at the bench
[['f_rug', 'Rag rug', 13, 60, [['wool_cloth', 3]], '#b04a3a', '#e8c070'],
 ['f_fringed_rug', 'Fringed rug', 33, 150, [['woven_rug', 2], ['wool_cloth', 2]], '#3a6ab0', '#e8e0c8'],
 ['f_grand_rug', 'Grand rug', 53, 360, [['woven_rug', 2], ['silk_cloth', 1]], '#7a2a6a', '#e8b923']]
  .forEach(([id, name, l, xp, inp, col, col2]) => {
    def(id, name, ['rug', col, col2], 0, { desc: 'A rug for your building yard. Set it down on the paving.' });
    RECIPES.push({ id: 'furn_' + id.slice(2), station: 'craftbench', skill: 'construction', lvl: l, xp, in: inp, out: [id, 1], tool: 'saw', ticks: 5, verb: 'lay out' });
    PIECES[id] = { verb: null }; FURN_ROOM[id] = 'Parlour'; YARD_LOOK[id] = ['rug', col, col2];
  });
['f_bench', 'f_chair', 'f_nightstand'].forEach(id => FURN_ROOM[id] = id === 'f_nightstand' ? 'Bedroom' : 'Parlour');
// the crafting bench's menu gets one tab per room
['Parlour', 'Bedroom', 'Study', 'Workshop'].forEach(t => { if (!MAKE_TABS.includes(t)) MAKE_TABS.push(t); });
{
  const base = makeTab;
  makeTab = function (r) { return FURN_ROOM[r.out[0]] || base(r); };
}
// ---------- Batch 9: Runecraft, Firemaking, Prayer, Farming, Hunter ----------
// Runecraft: circlets bound at an altar. Wear one while binding there and the altar now and then gives a rune more.
const CIRCLETS = [['gale', 'silver', 1, 25], ['spirit', 'silver', 2, 27.5], ['tide', 'silver', 5, 30], ['stone', 'silver', 9, 32.5], ['ember', 'silver', 14, 35], ['storm', 'gold', 27, 45], ['weave', 'gold', 44, 52.5]];
CIRCLETS.forEach(([k, metal, l, xp]) => {
  const R = RC[k], base = ITEMS[metal + '_circlet'];
  def(k + '_circlet', R.name + ' circlet', ['circlet', base.icon[1], R.col], base.value + 40 + l * 4, { equip: Object.assign({}, base.equip), rcCirclet: k,
    desc: `A ${metal} circlet bound with the ${R.name.toLowerCase()} sign. Wear it while you bind ${R.name.toLowerCase()} runes and the altar now and then gives you one more.` });
});
XOBJ.runealtar.more = (o, out, name) => {
  const C = CIRCLETS.find(c => c[0] === o.k); if (!C) return;
  if (!invCount(C[1] + '_circlet')) return;
  out.push({ label: 'Bind-circlet', name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o, opt: 'circlet' }) });
};
{
  const baseUse = XOBJ.runealtar.use;
  XOBJ.runealtar.use = (o, g) => {
    if (!(g && g.opt === 'circlet')) return baseUse(o, g);
    const [k, metal, l, xp] = CIRCLETS.find(c => c[0] === o.k), R = RC[k];
    if (lvl('runecraft') < l) { msg(`You need a Runecrafting level of ${l} to bind a ${R.name.toLowerCase()} circlet.`); return; }
    if (!invCount(metal + '_circlet')) { msg(`You need a ${metal} circlet.`); return; }
    if (!invCount(R.rune)) { msg(`You need a ${R.name.toLowerCase()} rune to bind into the circlet.`); return; }
    face(P, o.x, o.y); removeItem(metal + '_circlet', 1); removeItem(R.rune, 1); giveItem(k + '_circlet');
    addXp('runecraft', xp); Sfx.play('zap'); fx(o.x, o.y, 'level', 16, R.col); maybeMote('runecraft', xp);
    msg(`You bind the ${R.name.toLowerCase()} sign into the circlet.`, 'dim'); UI.dirty = true;
  };
  const baseBind = XACT.bind;
  XACT.bind = a => {
    const n = invCount('rune_essence'), R = RC[a.obj.k], head = P.equip.head && ITEMS[P.equip.head];
    baseBind(a);
    if (P.action || !n || invCount('rune_essence') || !head || head.rcCirclet !== a.obj.k) return;
    const extra = Math.floor(n / 8) + (Math.random() < (n % 8) / 8 ? 1 : 0);
    if (extra) { giveItem(R.rune, extra); msg(`Your circlet hums: ${extra} more ${R.name.toLowerCase()} rune${extra > 1 ? 's' : ''}.`, 'dim'); }
  };
}
// Runecraft: two more charged staves, and orb staves on a new maple staff (Fletching 45)
def('maple_staff', 'Maple staff', ['oak_staff', '#d8a860'], 120, { equip: { slot: 'weapon', atk: 3, str: 1, mag: 8, req: { magic: 15 } }, staff: true, col: '#d8a860', desc: 'A long pale maple staff. An orb would sit well on top of it.' });
RECIPES.push({ id: 'fletch_maple_staff', station: 'fletch', skill: 'fletching', lvl: 45, xp: 45, in: [['maple_logs', 1]], out: ['maple_staff', 1], ticks: 3, verb: 'carve' });
[['tide_staff', 'Staff of tides', 'tide', 34, 85, [['oak_staff', 1], ['tide_rune', 30], ['pearl', 1]], { atk: 3, str: 2, mag: 11, req: { magic: 25 } }, 800, 'Cool and damp. While you hold it, you never run out of tide runes.'],
 ['stone_staff', 'Staff of stones', 'stone', 37, 90, [['oak_staff', 1], ['stone_rune', 30], ['jade', 1]], { atk: 4, str: 3, mag: 11, req: { magic: 28 } }, 900, 'Heavy as a rock. While you hold it, you never run out of stone runes.'],
 ['storm_orb_staff', 'Storm orb staff', 'storm', 54, 112.5, [['maple_staff', 1], ['glass_orb', 1], ['storm_rune', 20]], { atk: 4, str: 3, mag: 15, req: { magic: 40 } }, 1500, 'A glass orb with a storm caught inside. You never run out of storm runes while you hold it.'],
 ['weave_orb_staff', 'Weave orb staff', 'weave', 62, 125, [['maple_staff', 1], ['glass_orb', 1], ['weave_rune', 20]], { atk: 5, str: 3, mag: 17, req: { magic: 45 } }, 2000, 'Threads of light wind round the orb. You never run out of weave runes while you hold it.']]
  .forEach(([id, name, k, l, xp, inp, eq, v, desc]) => {
    const col = RC[k].col;
    def(id, name, ['gale_staff', col], v, { equip: Object.assign({ slot: 'weapon' }, eq), staff: true, rune: k + '_rune', col, desc });
    RECIPES.push({ id: 'craft_' + id, station: 'runebench', skill: 'runecraft', lvl: l, xp, in: inp, out: [id, 1], verb: 'charge', ticks: 4 });
  });
// Firemaking: pyre logs (logs rubbed with tallow) burn a bone for Prayer, as if offered at an altar; torches light caves
const PYRE = [['pyre_logs', 'Pyre logs', 'logs', 5, 50.5, '#c9965a'], ['oak_pyre_logs', 'Oak pyre logs', 'oak_logs', 20, 70, '#a8733a'], ['willow_pyre_logs', 'Willow pyre logs', 'willow_logs', 35, 100, '#c0a060'],
  ['maple_pyre_logs', 'Maple pyre logs', 'maple_logs', 50, 175, '#d8a860'], ['yew_pyre_logs', 'Yew pyre logs', 'yew_logs', 65, 225, '#7a4a2a']];
PYRE.forEach(([id, name, log, l, xp, col]) => {
  def(id, name, ['pyrelogs', col], 20 + l * 3, { pyre: [l, xp], desc: `Logs rubbed with tallow. Light them with bones in your pack and the bones burn for Prayer xp, as at an altar. Needs Firemaking ${l}.` });
  RECIPES.push({ id: 'pyre_' + id, station: 'tallowpot', skill: 'firemaking', lvl: l, xp: 0, in: [[log, 1], ['tallow', 1]], out: [id, 1], ticks: 2, verb: 'rub' });
});
def('torch', 'Torch', ['torch', '#e8a040'], 6, { desc: 'A stick wrapped in tallow-soaked rag. A light for caves, but it burns down.' });
RECIPES.push({ id: 'pyre_torch', station: 'tallowpot', skill: 'firemaking', lvl: 1, xp: 0, in: [['logs', 1], ['tallow', 1]], out: ['torch', 2], ticks: 2, verb: 'wrap' });
LIGHTS.push('torch');
const pyreBone = () => bestBone();
XINV.push((s, i, out, nm) => { if (ITEMS[s.id].pyre) out.push({ label: 'Light-pyre', ...nm, fn: () => lightPyre(s.id) }); });
function lightPyre(id) {
  const [l] = ITEMS[id].pyre;
  if (!hasFireStarter()) { msg('You need a tinderbox to light a pyre.'); return; }
  if (lvl('firemaking') < l) { msg(`You need a Firemaking level of ${l} to light ${ITEMS[id].name.toLowerCase()}.`); return; }
  if (!pyreBone()) { msg('A pyre is for laying bones to rest. Bring some bones.'); return; }
  if (!canBurn(P.x, P.y)) { msg("You can't light a pyre here."); return; }
  clearActivity(); P.path = []; P.action = { kind: 'pyre', log: id, cd: 4 }; msg('You stack the pyre and lay the bones on it.', 'dim');
}
XACT.pyre = a => {
  P.anim = G.tick; if (--a.cd > 0) return; P.action = null;
  const bone = pyreBone(); if (!invCount(a.log) || !bone || !canBurn(P.x, P.y)) return;
  const [, xp] = ITEMS[a.log].pyre;
  removeItem(a.log, 1); removeItem(bone, 1);
  const o = { x: P.x, y: P.y, t: 'fire', k: 'lit', dead: 0, lit: true, until: G.tick + 40 };
  World.objs[World.idx(o.x, o.y)] = o; G.fires.push(o);
  addXp('firemaking', xp); addXp('prayer', ITEMS[bone].bury * 2); Sfx.play('chime'); fx(o.x, o.y, 'spark', 16); maybeMote('firemaking', xp);
  msg(`The pyre flares up and the ${ITEMS[bone].name.toLowerCase()} burn to ash.`, 'dim');
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const nx = P.x + dx, ny = P.y + dy; if (!World.blocked(nx, ny)) { face(P, nx, ny); P.x = nx; P.y = ny; P.trail.push([nx, ny]); break; } }
};
// Prayer: bone dust, ground with the pestle. Scatter it for a little Prayer, or dig it into compost.
def('bone_dust', 'Bone dust', ['dust', '#e8e4d8'], 4, { scatter: 2.25, desc: 'Ground bones. Scatter it for a little Prayer xp, or mix it into rich compost.' });
RECIPES.push({ id: 'grind_bones', station: 'mix', skill: 'prayer', lvl: 1, xp: 1, in: [['bones', 1]], out: ['bone_dust', 1], ticks: 2, tool: 'pestle', verb: 'grind' },
  { id: 'grind_big_bones', station: 'mix', skill: 'prayer', lvl: 1, xp: 3, in: [['big_bones', 1]], out: ['bone_dust', 3], ticks: 2, tool: 'pestle', verb: 'grind' });
MIX_ITEMS.add('bones'); MIX_ITEMS.add('big_bones');
XINV.push((s, i, out, nm) => { if (s.id === 'bone_dust') out.push({ label: 'Scatter', ...nm, fn: () => {
  if (P.inv[i] !== s) return; removeItem('bone_dust', 1); addXp('prayer', ITEMS.bone_dust.scatter); Sfx.play('get'); fx(P.x, P.y, 'puff', 6); msg('You scatter the bone dust on the wind.', 'dim'); UI.dirty = true; } }); });
// Farming: compost from the compost heap. Carry some when you plant and it is dug in: the patch gives more harvests.
def('compost', 'Compost', ['dust', '#5a4a2a'], 6, { compost: 2, desc: 'Rotted-down greenery. Carry it when you plant and it is dug in: the patch gives two more harvests.' });
def('rich_compost', 'Rich compost', ['dust', '#3a2a18'], 20, { compost: 4, desc: 'Compost with bone dust and a bird\'s nest worked in. Dug in as you plant, the patch gives four more harvests.' });
station('compost', 'Compost heap', 'A heap of compost, steaming gently. Throw greenery on and take compost off.', 'Compost heap - what will you rot down?');
[['berries', 3], ['seaweed', 3], ['wild_mushroom', 3]].forEach(([id, n]) =>
  RECIPES.push({ id: 'compost_' + id, station: 'compost', skill: 'farming', lvl: 1, xp: 4.5, in: [[id, n]], out: ['compost', 1], ticks: 3, verb: 'rot down' }));
RECIPES.push({ id: 'compost_rich', station: 'compost', skill: 'farming', lvl: 25, xp: 8.5, in: [['compost', 1], ['bone_dust', 2], ['bird_nest', 1]], out: ['rich_compost', 1], ticks: 3, verb: 'work in' });
{
  const basePlant = plantTick;
  plantTick = function (a) {
    const k = a.obj && patchKey(a.obj), before = k && P.farm[k];
    basePlant(a);
    const s = k && P.farm[k]; if (!s || s === before) return;
    const c = ['rich_compost', 'compost'].find(id => invCount(id)); if (!c) return;
    removeItem(c, 1); s.left += ITEMS[c].compost; msg(`You dig in the ${ITEMS[c].name.toLowerCase()}: the patch will give more.`, 'dim');
  };
}
// Farming: a scarecrow for the building yard (Woodworking)
def('f_scarecrow', 'Scarecrow', ['scarecrow', '#c8a050'], 0, { desc: 'Sticks, straw and an old cap. Set it down in the building yard.' });
RECIPES.push({ id: 'wood_scarecrow', station: 'workbench', skill: 'woodworking', lvl: 23, xp: 25, in: [['logs', 2], ['barley', 3], ['wool_cap', 1]], out: ['f_scarecrow', 1], tool: 'knife', ticks: 4, verb: 'make' });
PIECES.f_scarecrow = { verb: null }; YARD_LOOK.f_scarecrow = ['scarecrow', '#c8a050', '#8a5a2b'];
