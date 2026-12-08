'use strict';
// ===================== Fill: metals (group A) =====================
// Mining, Smithing, Attack, Strength, Defence, Hitpoints from 1 to 99 (docs/PROGRESSION.md §2-5).
// Adds the four high metals (emberite 50, tidesteel 60, starmetal 70, aetherite 80) with every piece the first four
// metals get (data.js GEAR, crafts.js GEAR2, arrowtips, arrows, bolts, darts, javelins), plus a harpoon from emberite on.
// Each high metal has a trait of its own (ITEMS[id].trait, told in the look-at text) for combat to pick up later.
// Everything here is a definition only: no rocks or creatures are placed (the phone map is Tutorial Island).
// Loaded after crafts.js and places.js. Uses other groups' ids only inside recipes (in/out) and drops.

{
  const XU = (s, l, text) => (XUNLOCK[s] = XUNLOCK[s] || []).push([l, text]);
  const SIL = '#d8dde6', GLD = '#f2c448';

  // ---------- the four high metals ----------
  // id, name, colour, wield/wear level, first smithing level, smith xp per bar, bar value, ore value, coal per bar, smelt xp,
  // mining level, mining xp, chance per swing, respawn, region, trait, the trait in words
  const HIGH = [
    ['emberite', 'Emberite', '#e2582a', 50, 62, 75, 800, 180, 3, 37.5, 60, 95, .1, 90, 'CP', 'burn',
      'Emberite stays warm long after the forge: its blades can set a foe smouldering, and its plate shrugs off fire.'],
    ['tidesteel', 'Tidesteel', '#3f9aa8', 60, 72, 87.5, 1400, 320, 4, 50, 70, 110, .085, 150, 'FM', 'tide',
      'Tidesteel never rusts and does not drag you down in water: it is the armour divers trust. Its edge bites cold, slowing a foe.'],
    ['starmetal', 'Starmetal', '#c8c0ff', 70, 85, 100, 2400, 550, 6, 62, 80, 125, .07, 240, 'SW', 'star',
      'Starmetal glows faintly in the dark, lighting caves around you. Its edge finds the gaps in armour.'],
    ['aetherite', 'Aetherite', '#9af0d8', 80, 95, 112.5, 4000, 900, 8, 80, 92, 150, .055, 400, 'DD', 'aether',
      'Aetherite weighs almost nothing. Its weapons sometimes strike twice; its armour costs you no run energy.'],
  ];
  // stats carry on the curve of T_ATK [5,10,16,25], T_STR [4,9,15,24], T_DEF [1,1.9,2.9,4.3]
  T_ATK.push(36, 49, 64, 82); T_STR.push(35, 48, 63, 81); T_DEF.push(5.9, 7.7, 9.7, 12); TOOL_MULT.push(2, 2.3, 2.6, 3);
  const ARROW_RSTR = [30, 38, 48, 60], ARROW_FL = [[60, 10], [75, 12.5], [85, 15], [92, 17.5]];
  const BOLT_RSTR = [46, 58, 70, 84], BOLT_FL = [[61, 7], [69, 8.5], [77, 10], [86, 12]];
  const DART = [[13, 16], [17, 21], [22, 27], [28, 34]], DART_FL = [[62, 15], [72, 18.8], [81, 22.5], [90, 25]];
  const JAV = [[29, 22], [37, 28], [46, 35], [56, 43]], JAV_FL = [[57, 10], [67, 12.4], [77, 14], [87, 15]];
  const TKN = [[14, 17], [18, 22], [23, 28], [29, 35]];
  const COALIN = { emberite: [], tidesteel: [['rock_salt', 1]], starmetal: [], aetherite: [] }; // tidesteel is quenched in brine

  HIGH.forEach(([id, name, col, lvl, smith, sxp, bar, ore, coal, smx, mlv, mxp, base, respawn, region, trait, traitTxt], j) => {
    const i = 4 + j, t = { id, name, col, lvl, smith, sxp, bar };
    TIERS.push(t);
    // item levels step from the bar level up to +14 like the lower metals, squeezed to fit under 99
    const at = off => t.smith + Math.round(off * Math.min(1, (99 - t.smith) / 14));
    const D = T_DEF[i];
    def(id + '_ore', name + ' ore', ['ore', col], ore, { desc: { emberite: 'Ore from the ash slopes of Cinderpeak. It is warm to the touch.', tidesteel: 'Blue-grey ore cut from the Frostmere ice cliffs. Water beads off it.', starmetal: 'A lump of a fallen star, dug out of a Starfall crater. It hums faintly.', aetherite: 'Ore from the roots of the Drowned Deep, light as a feather.' }[id] });
    def(id + '_bar', name + ' bar', ['bar', col], bar, { desc: traitTxt });
    ROCKS[id] = { name: name + ' rock', lvl: mlv, xp: mxp, item: id + '_ore', base, respawn, col, region };
    RECIPES.push({ id: 'smelt_' + id, station: 'furnace', skill: 'smithing', lvl: smith, xp: smx, in: [[id + '_ore', 1], ['coal', coal], ...COALIN[id]], out: [id + '_bar', 1], ticks: 4, verb: 'smelt' });
    // mist quartz is a flux: it does the work of most of the coal
    RECIPES.push({ id: 'smelt_' + id + '_quartz', station: 'furnace', skill: 'smithing', lvl: smith + 2, xp: smx, in: [[id + '_ore', 1], ['coal', 1], ['mist_quartz', 1], ...COALIN[id]], out: [id + '_bar', 1], ticks: 4, verb: 'smelt' });

    const tag = e => { e.col = col; e.trait = trait; e.desc = e.desc || traitTxt; return e; };
    // data.js gear
    GEAR.forEach(([k, nm, bars, off]) => {
      const gid = id + '_' + k, ex = {};
      if (k === 'dagger') ex.equip = { slot: 'weapon', atk: Math.round(T_ATK[i] * .7), str: Math.round(T_STR[i] * .6), req: { attack: lvl } };
      if (k === 'sword') ex.equip = { slot: 'weapon', atk: T_ATK[i], str: T_STR[i], req: { attack: lvl } };
      if (k === 'helm') ex.equip = { slot: 'head', def: Math.round(3 * D), req: { defence: lvl } };
      if (k === 'shield') ex.equip = { slot: 'shield', def: Math.round(5 * D), req: { defence: lvl } };
      if (k === 'legs') ex.equip = { slot: 'legs', def: Math.round(6 * D), req: { defence: lvl } };
      if (k === 'body') ex.equip = { slot: 'body', def: Math.round(9 * D), req: { defence: lvl } };
      if (k === 'axe' || k === 'pickaxe') ex.tool = { type: k, tier: i, req: lvl };
      def(gid, name + ' ' + nm, [k, col], bars * bar * 1.3, tag(ex));
      RECIPES.push({ id: 'smith_' + gid, station: 'anvil', skill: 'smithing', lvl: at(off), xp: bars * sxp, in: [[id + '_bar', bars]], out: [gid, 1], ticks: 5, verb: 'smith' });
    });
    def(id + '_arrowtips', name + ' arrowtips', ['tips', col], bar / 12, { stack: true });
    RECIPES.push({ id: 'smith_' + id + '_arrowtips', station: 'anvil', skill: 'smithing', lvl: at(4), xp: sxp, in: [[id + '_bar', 1]], out: [id + '_arrowtips', 15], ticks: 5, verb: 'smith' });
    def(id + '_arrow', name + ' arrows', ['arrow', col], bar / 8, { stack: true, equip: { slot: 'ammo', rstr: ARROW_RSTR[j] }, col, trait });
    RECIPES.push({ id: 'fletch_' + id + '_arrow', station: 'fletch', skill: 'fletching', lvl: ARROW_FL[j][0], xp: ARROW_FL[j][1], batch: 15, in: [['headless_arrow', 1], [id + '_arrowtips', 1]], out: [id + '_arrow', 1], ticks: 3, verb: 'fletch' });

    // crafts.js gear
    GEAR2.forEach(([k, nm, bars, off, n]) => {
      const gid = id + '_' + k, ex = { col };
      if (WEAPON2[k]) {
        const [a, s, speed] = WEAPON2[k];
        ex.equip = { slot: 'weapon', atk: Math.round(T_ATK[i] * a), str: Math.round(T_STR[i] * s), speed, req: { attack: lvl } };
        // the heavy weapons of the high metals want a strong arm too (Strength 50 / 60 / 70 / 80)
        if (k === 'warhammer' || k === 'greatsword') ex.equip.req.strength = lvl;
        if (k === 'greatsword') { ex.equip.two = true; ex.desc = 'A great two-handed blade. You cannot hold a shield with it. ' + traitTxt; }
      }
      if (ARMOUR2[k]) ex.equip = { slot: ARMOUR2[k][0], def: Math.max(1, Math.round(ARMOUR2[k][1] * D)), req: { defence: lvl } };
      if (k === 'tknife') Object.assign(ex, { stack: true, akind: 'thrown', equip: { slot: 'ammo', rng: TKN[j][1], rstr: TKN[j][0], req: { ranged: lvl } }, throw: { speed: THROWN.tknife[0], range: THROWN.tknife[1], long: false, thrown: true } });
      if (n > 1 && k !== 'tknife') ex.stack = true;
      if (ex.equip) tag(ex);
      def(gid, name + ' ' + nm, [GEAR2_ICON[k], col], bars * bar * 1.3 / n, ex);
      RECIPES.push({ id: 'smith_' + gid, station: 'anvil', skill: 'smithing', lvl: at(off), xp: bars * sxp,
        in: k === 'spear' ? [[id + '_bar', 1], [['maple_logs', 'yew_logs', 'yew_logs', 'yew_logs'][j], 1]] : [[id + '_bar', bars]], out: [gid, n], ticks: 5, verb: 'smith' });
    });
    // bolts, darts and javelins (the crossbow itself is carved by the fletchers from these limbs: fill_woods.js)
    def(id + '_bolts', name + ' bolts', ['bolts', col], bar / 7, { stack: true, akind: 'bolt', col, trait, equip: { slot: 'ammo', rstr: BOLT_RSTR[j] } });
    RECIPES.push({ id: 'fletch_' + id + '_bolts', station: 'fletch', skill: 'fletching', lvl: BOLT_FL[j][0], xp: BOLT_FL[j][1], batch: 10, in: [[id + '_bolt_tips', 1], ['feather', 1]], out: [id + '_bolts', 1], ticks: 3, verb: 'fletch' });
    def(id + '_dart', name + ' darts', ['dart', col], bar / 9, { stack: true, akind: 'thrown', col, trait,
      equip: { slot: 'ammo', rng: DART[j][1], rstr: DART[j][0], req: { ranged: lvl } }, throw: { speed: THROWN.dart[0], range: THROWN.dart[1], long: false, thrown: true }, desc: 'Thrown by hand, very quickly. ' + traitTxt });
    RECIPES.push({ id: 'fletch_' + id + '_dart', station: 'fletch', skill: 'fletching', lvl: DART_FL[j][0], xp: DART_FL[j][1], batch: 10, in: [[id + '_dart_tips', 1], ['feather', 1]], out: [id + '_dart', 1], ticks: 3, verb: 'fletch' });
    def(id + '_javelin', name + ' javelins', ['javelin', col], bar / 4, { stack: true, akind: 'thrown', col, trait,
      equip: { slot: 'ammo', rng: JAV[j][1], rstr: JAV[j][0], req: { ranged: lvl } }, throw: { speed: THROWN.javelin[0], range: THROWN.javelin[1], long: false, thrown: true }, desc: 'Heavy, slow to throw, and they hit hard. ' + traitTxt });
    RECIPES.push({ id: 'fletch_' + id + '_javelin', station: 'fletch', skill: 'fletching', lvl: JAV_FL[j][0], xp: JAV_FL[j][1], batch: 5, in: [['javelin_shaft', 1], [id + '_javelin_heads', 1]], out: [id + '_javelin', 1], ticks: 3, verb: 'fletch' });
    // a harpoon of every high metal, for the big sea fish (Fishing level to use it)
    def(id + '_harpoon', name + ' harpoon', ['harpoon', col], 2 * bar * 1.3, { col, tool: { type: 'harpoon', tier: i, req: lvl }, desc: 'A heavy barbed harpoon. ' + traitTxt });
    RECIPES.push({ id: 'smith_' + id + '_harpoon', station: 'anvil', skill: 'smithing', lvl: at(5), xp: 2 * sxp, in: [[id + '_bar', 2], ['oak_plank', 1]], out: [id + '_harpoon', 1], ticks: 5, verb: 'smith' });
    ITEMS[id + '_greatsword'].desc = ITEMS[id + '_greatsword'].desc || 'A great two-handed blade.';
  });

  // ---------- Mining: new rocks and what they give (definitions only; region says where the mainland puts them) ----------
  def('flint', 'Flint', ['stone', '#4a4650'], 6, { desc: 'A knobbly flint. Strike it on steel and it throws sparks.' });
  def('mist_quartz', 'Mist quartz', ['gem', '#dfe8ee'], 25, { desc: 'Milky quartz with a wisp of mist caught inside. Smiths use it as a flux in place of coal; glassblowers melt it clear.' });
  def('rock_salt', 'Rock salt', ['stone', '#eadfd2'], 12, { desc: 'A pink-white lump of salt from an old sea bed. Good for curing, for salt wards, and tidesteel is quenched in its brine.' });
  def('pyrite', "Fool's gold", ['ore', '#d8b840'], 18, { desc: 'Pyrite: it glitters like gold and sparks like flint. Traders are not fooled; tinkerers love it.' });
  def('geode', 'Geode', ['ore', '#6a5a7a'], 60, { desc: 'A dull round stone that rattles. Crack it open: there may be gems inside.', open: 'Crack' });
  def('obsidian', 'Obsidian', ['stone', '#221c2c'], 90, { desc: 'Black volcanic glass from Cinderpeak. Sharper than any blade, and it holds heat.' });
  def('deep_salt', 'Deep salt', ['stone', '#6a8aa8'], 160, { desc: 'Blue salt from the floor of the Drowned Deep. A pinch keeps food from spoiling for a voyage.' });
  def('ember_heart', 'Ember heart', ['gem', '#ff6a2a'], 1200, { desc: 'A coal that never goes out. One smelts five bars of any metal without other fuel.' });
  LOOT.geode = [['uncut_opal', 1, 1, 30], ['uncut_jade', 1, 1, 25], ['uncut_topaz', 1, 1, 18], ['uncut_sapphire', 1, 1, 12], ['uncut_emerald', 1, 1, 7],
    ['uncut_ruby', 1, 1, 4], ['uncut_diamond', 1, 1, 1.5], ['mist_quartz', 1, 2, 20], ['crystal_shard', 1, 1, 2]];
  Object.assign(ROCKS, {
    flint: { name: 'Flint seam', lvl: 5, xp: 12, item: 'flint', base: .4, respawn: 6, col: '#4a4650', region: 'SR' },
    quartz: { name: 'Mist quartz rock', lvl: 10, xp: 22, item: 'mist_quartz', base: .32, respawn: 10, col: '#dfe8ee', region: 'SR' },
    salt: { name: 'Salt seam', lvl: 25, xp: 30, item: 'rock_salt', base: .3, respawn: 12, col: '#eadfd2', region: 'SR' },
    pyrite: { name: 'Pyrite rock', lvl: 35, xp: 45, item: 'pyrite', base: .25, respawn: 20, col: '#d8b840', region: 'SR' },
    geode: { name: 'Geode rock', lvl: 40, xp: 65, item: 'geode', base: .2, respawn: 45, col: '#6a5a7a', region: 'SR' },
    granite: { name: 'Granite seam', lvl: 55, xp: 60, item: 'granite', base: .22, respawn: 25, col: '#8a8690', region: 'SC' },
    obsidian: { name: 'Obsidian flow', lvl: 65, xp: 100, item: 'obsidian', base: .12, respawn: 80, col: '#221c2c', region: 'CP' },
    crystal: { name: 'Crystal vein', lvl: 75, xp: 115, item: 'crystal_shard', base: .1, respawn: 120, col: '#b8e8f8', region: 'SW' },
    deep_salt: { name: 'Deep salt pillar', lvl: 85, xp: 130, item: 'deep_salt', base: .08, respawn: 150, col: '#6a8aa8', region: 'DD' },
    ember_heart: { name: 'Ember heart seam', lvl: 96, xp: 260, item: 'ember_heart', base: .02, respawn: 900, col: '#ff6a2a', region: 'CP' },
  });
  // silver and gold are 'locked' on the island, so the Mining guide skips them: list them here
  XU('mining', 20, 'Silver rock (mainland)'); XU('mining', 40, 'Gold rock (mainland)');
  XU('mining', 30, 'Coal seams show a second layer: 1 in 10 swings gives two coal');
  XU('mining', 60, "Miners' Hall in Port Varrow");
  XU('mining', 99, 'Mining mastery cloak');
  // an ember heart smelts five bars with no coal (and no rock salt for tidesteel: the heart boils its own brine)
  HIGH.forEach(([id, name, , , smith, , , , , smx]) => RECIPES.push({ id: 'smelt_' + id + '_heart', station: 'furnace', skill: 'smithing', lvl: Math.max(smith, 96), xp: smx * 5,
    in: [[id + '_ore', 5], ['ember_heart', 1]], out: [id + '_bar', 5], ticks: 8, verb: 'smelt' }));
  // mist quartz eases steel and moonsilver too (Smithing 32 / 52)
  RECIPES.push({ id: 'smelt_steel_quartz', station: 'furnace', skill: 'smithing', lvl: 32, xp: 17.5, in: [['iron_ore', 1], ['mist_quartz', 1]], out: ['steel_bar', 1], ticks: 4, verb: 'smelt' },
    { id: 'smelt_moonsilver_quartz', station: 'furnace', skill: 'smithing', lvl: 52, xp: 30, in: [['moonsilver_ore', 1], ['coal', 1], ['mist_quartz', 1]], out: ['moonsilver_bar', 1], ticks: 4, verb: 'smelt' });

  // ---------- small helpers for one-off pieces ----------
  const ANV = (id, lvl, xp, inp, n = 1, skill = 'smithing', station = 'anvil', verb = 'smith') => RECIPES.push({ id: (station === 'anvil' ? 'smith_' : station + '_') + id, station, skill, lvl, xp, in: inp, out: [id, n], ticks: 5, verb });
  const W = (id, name, icon, val, equip, desc, more) => def(id, name, icon, val, Object.assign({ equip, col: icon[1], desc }, more || {}));

  // ---------- Smithing: tools and pieces for other trades (each with a twist) ----------
  W('flint_striker', 'Flint striker', ['tinderbox'], 15, undefined, 'A bronze striker and a flint. Lights a fire like a tinderbox, and a little faster.', { fire: 1.1 });
  ANV('flint_striker', 4, 10, [['bronze_bar', 1], ['flint', 1]]);
  W('pyrite_striker', 'Pyrite striker', ['tinderbox'], 60, undefined, 'Steel struck on fool\'s gold. Its fat sparks light fires faster still, even in the rain.', { fire: 1.25 });
  ANV('pyrite_striker', 36, 37.5, [['steel_bar', 1], ['pyrite', 1]]);
  W('ward_bell', 'Ward bell', ['scrap', '#b87a3d'], 40, undefined, 'A small bronze bell. Restless spirits do not like its ring (Warding).');
  ANV('ward_bell', 13, 25, [['bronze_bar', 2], ['plank', 1]]);
  W('dive_weights', 'Dive weights', ['scrap', '#8b8f99'], 90, { slot: 'belt', def: 1 }, 'Iron weights on a leather belt. You sink faster and waste less breath on the way down (Diving).');
  ANV('dive_weights', 18, 50, [['iron_bar', 2], ['leather', 1]]);
  W('climbing_spikes', 'Climbing spikes', ['sabatons', '#cfd5dd'], 160, { slot: 'feet', def: 2 }, 'Steel spikes strapped over your boots. Steep cave walls and icy slopes hold you (Spelunking, Agility).');
  ANV('climbing_spikes', 27, 75, [['steel_bar', 2], ['leather', 1]]);
  W('silver_wire', 'Silver wire', ['wire', SIL], 20, undefined, 'Fine silver wire, for jewellery, lute strings and silver-threaded cloth.', { stack: true });
  ANV('silver_wire', 22, 13.7, [['silver_bar', 1]], 4);
  W('gold_leaf', 'Gold leaf', ['scrap', GLD], 40, undefined, 'Gold beaten thinner than paper. Scribes gild their pages with it, builders their halls.', { stack: true });
  ANV('gold_leaf', 42, 22.5, [['gold_bar', 1]], 5);
  W('dowsing_rod', 'Moonsilver dowsing rod', ['wire', '#7fd8ea'], 600, undefined, 'It dips towards the richest rock nearby. Carry it while mining for a small chance of a second ore.', { mineLuck: .05 });
  ANV('dowsing_rod', 54, 62.5, [['moonsilver_bar', 1], ['oak_plank', 1]]);
  W('ember_brazier', 'Emberite brazier', ['scrap', '#e2582a'], 1600, undefined, 'A folding brazier that holds a fire for a long time. Set it down anywhere to cook or keep warm (Firemaking, Cooking).');
  ANV('ember_brazier', 66, 150, [['emberite_bar', 2], ['coal', 5]]);
  W('tide_anchor', 'Tidesteel anchor', ['scrap', '#3f9aa8'], 4000, undefined, 'A rust-proof anchor. A ship that carries one rides out storms without drifting (Sailing).');
  ANV('tide_anchor', 76, 262.5, [['tidesteel_bar', 3], ['rock_salt', 2]]);
  W('star_astrolabe', 'Starmetal astrolabe', ['wire', '#c8c0ff'], 5000, undefined, 'Starmetal rings that turn by themselves to follow the stars overhead (Astronomy).');
  ANV('star_astrolabe', 88, 200, [['starmetal_bar', 2], ['star_lens', 1]]);
  XU('smithing', 88, 'The Starforge in Starfall Waste: smith two bars at once');
  XU('smithing', 99, 'Smithing mastery cloak');

  // masterwork tools (Smithing 60+): a finished tool reworked with a fine handle; you can use one 5 levels after the plain tool. 10% faster, and a 1 in 20 chance of a second log or ore
  TOOL_MULT[3.5] = TOOL_MULT[3] * 1.1;
  [['moonsilver', 3, 60, 'maple_plank'], ['emberite', 4, 70, 'maple_plank'], ['tidesteel', 5, 80, 'maple_plank'], ['starmetal', 6, 90, 'maple_plank'], ['aetherite', 7, 98, 'maple_plank']]
    .forEach(([m, i, l, plank]) => {
      const t = TIERS[i], tier = i + .5; TOOL_MULT[tier] = TOOL_MULT[i] * 1.1;
      ['axe', 'pickaxe'].forEach(k => {
        const id = 'masterwork_' + m + '_' + k;
        def(id, 'Masterwork ' + t.name.toLowerCase() + ' ' + (k === 'axe' ? 'axe' : 'pickaxe'), [k, t.col], ITEMS[m + '_' + k].value * 1.8,
          { col: t.col, tool: { type: k, tier, req: t.lvl + 5 }, luck: .05, desc: 'Balanced and engraved by a master smith. It works a little faster, and now and then gives a second ' + (k === 'axe' ? 'log' : 'ore') + '.' });
        ANV(id, l, 2 * t.sxp + 40, [[m + '_' + k, 1], [m + '_bar', 1], [plank, 1]]);
      });
    });

  // ---------- belts: armour for the Hitpoints skill ----------
  // A belt of plates over a leather strap. It needs the Hitpoints to carry its weight, and gives a little health back as you fight.
  [['bronze', 11, 4], ['iron', 18, 17], ['steel', 25, 32], ['moonsilver', 45, 53], ['emberite', 55, 65], ['tidesteel', 65, 75], ['starmetal', 75, 87], ['aetherite', 85, 96]]
    .forEach(([m, hp, sl]) => {
      const t = TIERS.find(x => x.id === m), i = TIERS.indexOf(t), id = m + '_belt';
      def(id, t.name + ' war-belt', ['belt', t.col], t.bar * 2 * 1.3 + 15, { col: t.col, equip: { slot: 'belt', def: Math.max(1, Math.round(T_DEF[i] * 1.5)), str: Math.max(1, Math.round(T_STR[i] / 12)), req: { hitpoints: hp } },
        hpOnKill: 1 + Math.floor(i / 2), desc: 'Plates riveted to a broad leather belt. Each foe you defeat gives you back a little health.' });
      ANV(id, Math.min(99, sl), 2 * t.sxp, [[m + '_bar', 2], ['leather', 1]]);
    });

  // ---------- low-level and between-tier weapons ----------
  // id, name, icon, value, equip, desc, recipe [lvl, xp, inputs, skill, station]
  const ONE = [
    ['shod_club', 'Bronze-shod club', ['mace', '#8a6a3a'], 30, { slot: 'weapon', atk: 6, str: 7, speed: 5, req: { attack: 5, strength: 5 } },
      'A stout log with a bronze cap. Crude, but it knocks goblins flat.', [3, 15, [['logs', 1], ['bronze_bar', 1]]]],
    ['balanced_bronze_sword', 'Balanced bronze sword', ['sword', '#c88a4a'], 60, { slot: 'weapon', atk: 8, str: 6, speed: 4, req: { attack: 8 } },
      'A bronze sword with a leather-wrapped grip and a weighted pommel. Quick in the hand.', [9, 30, [['bronze_bar', 2], ['leather', 1]]]],
    ['silver_dagger', 'Silver dagger', ['dagger', SIL], 120, { slot: 'weapon', atk: 9, str: 7, speed: 4, req: { attack: 15 } },
      'Too soft for real fighting, but the restless dead flinch from it: it hits them twice as hard (Warding).', [22, 30, [['silver_bar', 1], ['leather', 1]]], { vsUndead: 2 }],
    ['iron_maul', 'Iron maul', ['warhammer', '#6f737c'], 140, { slot: 'weapon', atk: 8, str: 16, speed: 6, two: true, req: { attack: 10, strength: 15 } },
      'A lump of iron on a pole. Slow, two-handed, and it hits like a falling tree.', [22, 75, [['iron_bar', 3], ['oak_logs', 1]]]],
    ['quarterstaff', 'Steel-shod quarterstaff', ['spear', '#b58445'], 220, { slot: 'weapon', atk: 20, str: 16, def: 4, speed: 4, two: true, req: { attack: 25 } },
      'An oak staff capped with steel at both ends. Good for blocking as well as hitting.', [31, 40, [['oak_logs', 2], ['steel_bar', 1]], 'woodworking', 'workbench']],
    ['steel_maul', 'Steel maul', ['warhammer', '#b0b8c2'], 400, { slot: 'weapon', atk: 13, str: 26, speed: 6, two: true, req: { attack: 20, strength: 25 } },
      'A heavy steel maul. Two hands, a slow swing and a big hit.', [37, 112.5, [['steel_bar', 3], ['oak_logs', 1]]]],
    ['duelist_sabre', "Duellist's sabre", ['sabre', '#e0e4ea'], 700, { slot: 'weapon', atk: 22, str: 18, speed: 4, req: { attack: 30 } },
      'Steel with a silver basket hilt, the kind they carry in the Port Varrow ring. Light and very accurate.', [38, 100, [['steel_bar', 2], ['silver_bar', 1]]]],
    ['moonsilver_maul', 'Moonsilver maul', ['warhammer', '#7fd8ea'], 1800, { slot: 'weapon', atk: 20, str: 42, speed: 6, two: true, req: { attack: 40, strength: 45 } },
      'Moonsilver over an iron core. It glows faintly as it falls.', [58, 187.5, [['moonsilver_bar', 3], ['iron_bar', 1]]]],
    ['granite_maul', 'Granite maul', ['warhammer', '#8a8690'], 900, { slot: 'weapon', atk: 22, str: 46, speed: 6, two: true, req: { attack: 40, strength: 50 } },
      'A block of seam granite bound in steel bands. The stone-mace of the Saltcliff quarrymen: it can stagger a foe.', [56, 120, [['granite', 3], ['steel_bar', 2]]], { stagger: .1 }],
    ['gilded_longsword', 'Gilded longsword', ['longsword', GLD], 3200, { slot: 'weapon', atk: 38, str: 36, speed: 5, req: { attack: 55 } },
      'A moonsilver longsword chased in gold. The gold does nothing for the edge, but merchants and nobles treat you better (Merchanting).', [60, 160, [['moonsilver_bar', 2], ['gold_leaf', 3]]]],
    ['obsidian_maul', 'Obsidian maul', ['warhammer', '#221c2c'], 5500, { slot: 'weapon', atk: 32, str: 70, speed: 6, two: true, req: { attack: 55, strength: 65 } },
      'Black glass set in emberite. It holds the heat of the forge, so every hit scorches.', [70, 245, [['obsidian', 3], ['emberite_bar', 2]]], { trait: 'burn' }],
    ['drownstone_maul', 'Drownstone maul', ['warhammer', '#2a5a6a'], 26000, { slot: 'weapon', atk: 60, str: 112, speed: 6, two: true, req: { attack: 85, strength: 92 } },
      'Aetherite and deep salt, forged in the pressure of the Deep. It weighs nothing until it lands.', [97, 400, [['aetherite_bar', 3], ['deep_salt', 2], ['obsidian', 1]]], { trait: 'aether' }],
  ];
  ONE.forEach(([id, n, icon, v, equip, desc, rec, more]) => {
    W(id, n, icon, v, equip, desc, more);
    if (rec) { const [l, xp, inp, skill = 'smithing', station = 'anvil'] = rec; ANV(id, l, xp, inp, 1, skill, station); }
  });

  // ---------- low-level and between-tier armour ----------
  const ARM = [
    ['rimmed_shield', 'Bronze-rimmed shield', ['wooden_shield'], 40, { slot: 'shield', def: 4, req: { defence: 5 } },
      'A wooden shield with a bronze rim. The rim catches blades that would split plain wood.', [6, 12.5, [['wooden_shield', 1], ['bronze_bar', 1]]]],
    ['banded_body', 'Bronze-banded body', ['studded_body', '#a8703c'], 70, { slot: 'body', def: 7, req: { defence: 8 } },
      'Leather with bronze bands across the chest. Lighter than plate, tougher than leather.', [8, 25, [['leather_body', 1], ['bronze_bar', 2]]]],
    ['steel_buckler', 'Studded steel buckler', ['shield', '#cfd5dd'], 260, { slot: 'shield', def: 16, rng: 3, req: { defence: 25 } },
      'A small round shield on hardened leather. Light enough to shoot with.', [33, 50, [['steel_bar', 1], ['hardened_leather', 1]]]],
    ['silver_kiteshield', 'Silver-chased kiteshield', ['kiteshield', SIL], 700, { slot: 'shield', def: 21, req: { defence: 35 } },
      'A steel kiteshield chased with silver sigils. Ghostly blows glance off it (Warding).', [42, 80, [['steel_kiteshield', 1], ['silver_bar', 1]]], { vsUndead: 1.5 }],
    ['gilded_kiteshield', 'Gilded kiteshield', ['kiteshield', GLD], 2500, { slot: 'shield', def: 30, req: { defence: 45 } },
      'A moonsilver kiteshield edged in gold leaf. It catches the light and the eye of every trader.', [57, 90, [['moonsilver_kiteshield', 1], ['gold_leaf', 4]]]],
    ['granite_towershield', 'Granite tower shield', ['kiteshield', '#8a8690'], 3800, { slot: 'shield', def: 40, atk: -4, req: { defence: 55, strength: 40 } },
      'Granite slabs pinned to an emberite frame. Almost nothing gets through, but it is heavy to swing round.', [64, 175, [['granite', 4], ['emberite_bar', 1]]]],
    ['obsidian_shield', 'Obsidian ward', ['shield', '#221c2c'], 7000, { slot: 'shield', def: 50, req: { defence: 65 } },
      'A round of black glass in a tidesteel rim. Fire splits on it like water on a rock.', [74, 220, [['obsidian', 3], ['tidesteel_bar', 1]]], { trait: 'burn' }],
  ];
  ARM.forEach(([id, n, icon, v, equip, desc, rec, more]) => { W(id, n, icon, v, equip, desc, more); const [l, xp, inp] = rec; ANV(id, l, xp, inp); });

  // ---------- stonescale (Defence 30): granite plates, shaped by masons, stitched by leatherworkers ----------
  const SCALE = '#8a8690';
  def('stonescale_plate', 'Stonescale plates', ['block', SCALE], 45, { stack: true, desc: 'Thin overlapping plates of granite. A leatherworker can stitch them onto leather.' });
  RECIPES.push({ id: 'mason_stonescale_plate', station: 'masonbench', skill: 'masonry', lvl: 30, xp: 40, in: [['granite', 1]], out: ['stonescale_plate', 3], ticks: 4, tool: 'chisel', verb: 'split' });
  [['stonescale_coif', 'Stonescale coif', 'helm', 'head', 11, 30, 50, [['stonescale_plate', 3], ['leather', 1]]],
   ['stonescale_gloves', 'Stonescale gloves', 'gauntlets', 'hands', 4, 31, 40, [['stonescale_plate', 2], ['leather', 1]]],
   ['stonescale_boots', 'Stonescale boots', 'sabatons', 'feet', 4, 32, 40, [['stonescale_plate', 2], ['leather', 1]]],
   ['stonescale_legs', 'Stonescale legs', 'legs', 'legs', 21, 34, 75, [['stonescale_plate', 6], ['leather', 2]]],
   ['stonescale_shield', 'Stonescale shield', 'kiteshield', 'shield', 19, 35, 70, [['stonescale_plate', 5], ['wooden_shield', 1]]],
   ['stonescale_body', 'Stonescale body', 'body', 'body', 33, 37, 110, [['stonescale_plate', 9], ['leather', 3]]]]
    .forEach(([id, n, ic, slot, d, l, xp, inp]) => {
      def(id, n, [ic, SCALE], 60 + d * 12, { col: SCALE, equip: { slot, def: d, rng: slot === 'shield' ? 0 : 1, req: { defence: 30 } },
        desc: 'Granite scales on leather: nearly as tough as moonsilver against blunt blows, and it does not ring when you move (Thieving, Hunter).' });
      RECIPES.push({ id: 'craft_' + id, station: 'leatherbench', skill: 'leatherworking', lvl: l, xp, in: inp, out: [id, 1], ticks: 4, tool: 'needle', verb: 'stitch' });
    });

  // ---------- named weapons and armour (quest rewards and drops, no recipe) ----------
  [['ember_knight_blade', "Ember Knight's blade", ['longsword', '#ff7a3a'], 40000, { slot: 'weapon', atk: 54, str: 50, speed: 4, req: { attack: 65, strength: 55 } },
     'The blade of the last Ember Knight of Cinderpeak (quest reward). It burns brighter the longer a fight goes on.', { trait: 'burn' }],
   ['frostmere_warhammer', 'Frostmere warhammer', ['warhammer', '#bfe4f2'], 60000, { slot: 'weapon', atk: 48, str: 78, speed: 5, req: { attack: 75, strength: 70 } },
     'A tidesteel hammer rimed with ice that never melts (a rare drop in the Frostmere). Each hit slows a foe.', { trait: 'tide' }],
   ['tidebreaker', 'Tidebreaker greatsword', ['greatsword', '#2f8aa0'], 160000, { slot: 'weapon', atk: 112, str: 118, speed: 6, two: true, req: { attack: 88, strength: 85 } },
     'Pulled from the Drowned King\'s throne. Its swing drags the water with it, knocking back everything in front of you.', { trait: 'aether' }],
   ['wardrums_shield', 'Wardrums shield', ['kiteshield', '#6a3a2a'], 150000, { slot: 'shield', def: 92, str: 4, req: { defence: 90 } },
     'A drum-skin over aetherite, from the Deep\'s war-host. When struck it booms, and your allies nearby fight harder (Performance).'],
   ['drowned_plate', "Drowned King's plate", ['body', '#2a5a6a'], 200000, { slot: 'body', def: 118, req: { defence: 95, hitpoints: 90 } },
     'Coral-grown plate from the Drowned King\'s hoard. You can breathe a little longer underwater in it (Diving).'],
  ].forEach(([id, n, icon, v, equip, desc, more]) => W(id, n, icon, v, equip, desc, more));
  // a capstone the smith makes: the Hearthfather's hammer, a weapon and a smith's hammer at once
  W('hearthfather_hammer', "Hearthfather's hammer", ['warhammer', '#ffb84a'], 120000, { slot: 'weapon', atk: 80, str: 96, speed: 5, req: { attack: 80, strength: 80 } },
    'Aetherite on a heartwood haft, with an ember heart in the head. Smiths with it in hand waste no bars, and it never cools.', { trait: 'burn', smithSave: .1 });
  ANV('hearthfather_hammer', 93, 600, [['aetherite_bar', 3], ['ember_heart', 1], ['heartwood_logs', 1]]);

  // ---------- Attack, Strength, Defence, Hitpoints: the things that are not items ----------
  XU('attack', 45, 'Port Varrow duelling ring (mainland)');
  XU('attack', 99, 'Attack mastery cloak');
  XU('strength', 1, 'Bronze weapons hit harder as you grow stronger');
  XU('strength', 10, 'Shove aside the fallen trunk on the Southreach road (shortcut)');
  XU('strength', 30, 'Lift the Highland Quarry boulders (shortcut)');
  XU('strength', 50, 'Stone-mace weapons (granite maul)');
  XU('strength', 60, 'Haul a sunk cart out of the Mistfen mud (shortcut)');
  XU('strength', 75, 'Turn the great capstan at Port Varrow (raises the old harbour chain)');
  XU('strength', 99, 'Strength mastery cloak');
  XU('defence', 40, 'Brace: hold Defensive style 3 hits in a row to block the 4th');
  XU('defence', 99, 'Defence mastery cloak');
  // Hitpoints perks: natural healing speeds up (ticks between each point healed) and a few small extras
  const HP_PERKS = [[15, 'Hearty: cooked food heals 1 more'], [30, 'Natural healing 10% faster'], [40, 'Cold-blooded: poison and burns wear off faster'],
    [50, 'Natural healing 20% faster'], [60, 'Ember blood: lighting a fire heals 1'], [70, 'Natural healing 30% faster'],
    [80, 'Last stand: once a fight, falling under a tenth of your health heals 5'], [90, 'Natural healing 40% faster'], [99, 'Hitpoints mastery cloak: natural healing twice as fast']];
  HP_PERKS.forEach(([l, t]) => XU('hitpoints', l, t));
  // ticks between natural heals for a base interval (20, or 10 with Rapid Mend): for game.js to use
  self.hpRegenTicks = (base) => {
    const L = typeof lvl === 'function' && P ? lvl('hitpoints') : 1;
    let f = L >= 90 ? .6 : L >= 70 ? .7 : L >= 50 ? .8 : L >= 30 ? .9 : 1;
    if (P && P.equip && P.equip.cape === 'hitpoints_cape') f = Math.min(f, .5);
    return Math.max(1, Math.round(base * f));
  };

  // ---------- mastery cloaks (bought from the skill's teacher for 99,000 coins, later) ----------
  [['mining', 'Mining', '#8b8f99', '#c8763a', { def: 3 }, 'Ore you mine now and then turns straight into a bar, as if a furnace walked beside you.'],
   ['smithing', 'Smithing', '#b87a3d', '#e2582a', { def: 3 }, 'One bar in ten comes back to you when you smith at an anvil.'],
   ['attack', 'Attack', '#cfd5dd', '#982a22', { atk: 6, def: 3 }, 'Your first swing in every fight never misses.'],
   ['strength', 'Strength', '#e2483a', '#5a1a1a', { str: 6, def: 3 }, 'Carry heavy things (ore, logs, stone) without slowing your run.'],
   ['defence', 'Defence', '#8b8f99', '#3466b4', { def: 9 }, 'Once a day, a killing blow leaves you on 1 hitpoint instead.'],
   ['hitpoints', 'Hitpoints', '#e04848', '#f2a4b6', { def: 3 }, 'You heal naturally twice as fast.']]
    .forEach(([s, n, c1, c2, st, perk]) => {
      def(s + '_cape', n + ' mastery cloak', ['cloak', c1, c2], 99000, { col: c1, equip: Object.assign({ slot: 'cape' }, st), perk,
        desc: `The cloak of a true master of ${n}, sold only to those who reach level 99. ${perk}` });
    });
}
