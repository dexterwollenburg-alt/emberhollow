'use strict';
// Emberhollow - fill-out for the adventure skills, 1 to 99:
// Agility, Thieving, Hunter, Slayer, Sailing, Diving, Spelunking, Archaeology, Beastcraft, Performance, Merchanting.
// Everything here is a DEFINITION for the mainland: no creature, node, station or shop stock is placed in the world
// (the phone map is only Tutorial Island). Each thing carries a `region` (SR SC CP FM SW DD) so the mainland map can
// place it. Things the existing code already lists (prey, wrecks, dives, digs, beasts, instruments, stalls, recipes,
// gear with a skill requirement) are added to those tables; the rest is listed in the Skills tab through XUNLOCK.
// Not a copy of anyone's game: most things here carry a twist of their own (a side use, a cross-skill hook, or a
// regional quirk), noted in a `twist` field or the description. Fields such as `twist`, `perk`, `needs`, `spoils`
// are notes for hooks still to be written; nothing reads them yet.
// Global: ADVENTURE (the new tables that have no home in the old code yet).
const ADVENTURE = {};
{
  const X = (s, l, t) => (XUNLOCK[s] = XUNLOCK[s] || []).push([l, t]);
  const D = (id, name, icon, v, desc, extra) => def(id, name, icon, v, Object.assign({ desc }, extra || {}));
  const R = o => RECIPES.push(Object.assign({ ticks: 4 }, o));

  // ======================================================================================== AGILITY
  // Courses round the mainland, one a band. Each has its own quirk, so a lap is never quite the same run twice.
  ADVENTURE.courses = {
    boardwalk: { name: 'Mistfen Boardwalk', lvl: 10, region: 'SR', lap: 60, twist: 'one board in each lap has rotted through: it moves every lap, and stepping on it drops you in the bog',
      obs: [['Sagging boardwalk', 9], ['Reed-raft hop', 10], ['Rope over the eel ditch', 11], ['Willow-root ladder', 10], ['Rotten jetty', 12]] },
    rooftops: { name: 'Larkford Rooftops', lvl: 20, region: 'SR', lap: 95, twist: 'washing lines change between laps; snatch a shirt mid-run for a Thieving roll',
      obs: [['Water-butt climb', 12], ['Washing-line crossing', 15], ['Chimney stack', 14], ['Bell-tower gap', 17], ['Thatch slide', 14], ['Market awning drop', 13]] },
    quarry: { name: 'Highland Quarry Scramble', lvl: 30, region: 'SR', lap: 130, twist: 'blasting days: when the quarry horn sounds, the scree slope shifts and the route changes',
      obs: [['Scree slope', 20], ['Crane-arm swing', 24], ['Spoil-heap hop', 21], ['Cut-face traverse', 26], ['Bucket-chain ride', 22]] },
    ropes: { name: 'Saltcliff Ropes', lvl: 40, region: 'SC', lap: 175, twist: 'gulls nest on the ropes in spring: disturb one and it pecks you off the line',
      obs: [['Cliff ladder', 28], ['Gull-rope traverse', 32], ['Sea-stack leap', 35], ['Cargo-net climb', 30], ['Tide-cave zipline', 34]] },
    docks: { name: 'Port Varrow Docks', lvl: 50, region: 'SC', lap: 230, twist: 'cargo cranes swing loads across the course; a clean lap past a swinging crate gives a Merchanting tip-off',
      obs: [['Bollard run', 34], ['Crane-hook swing', 40], ['Mast climb', 44], ['Yardarm walk', 42], ['Rope ladder drop', 38], ['Fish-crate stack', 36]] },
    ashrun: { name: 'Cinderpeak Ash Run', lvl: 60, region: 'CP', lap: 300, twist: 'vents breathe in a rhythm: cross a vent on its out-breath and it throws you further (bonus xp), on its in-breath it scorches',
      obs: [['Pumice stepping stones', 46], ['Vent leap', 54], ['Obsidian ridge', 50], ['Lava-crust crawl', 56], ['Ash slide', 48]] },
    floes: { name: 'Frostmere Ice Floes', lvl: 70, region: 'FM', lap: 370, twist: 'the floes drift: the order of the obstacles changes with the wind, read the wind vane first',
      obs: [['Drifting floe hop', 58], ['Frozen waterfall climb', 66], ['Ice bridge', 62], ['Seal-hole jump', 64], ['Snow-cornice run', 60]] },
    crater: { name: 'Starfall Crater Run', lvl: 80, region: 'SW', lap: 450, twist: 'near the meteor the air is light: leaps carry twice as far, but landing on glass sand can slide you back a step',
      obs: [['Glass dune sprint', 70], ['Meteor-shard vault', 80], ['Crater-rim tightrope', 84], ['Star-iron scaffold', 76], ['Long leap of the Falling Star', 90]] },
    tide: { name: 'The Drowned Deep Tide Course', lvl: 90, region: 'DD', lap: 540, twist: 'only runnable at low tide; half the obstacles are under water at high tide and need Diving 70 to swim',
      obs: [['Kelp-rope climb', 86], ['Sunken arch swim', 94], ['Coral spire leap', 98], ['Palace-roof run', 92], ['Whirlpool rope swing', 104]] },
  };
  for (const k in ADVENTURE.courses) { const c = ADVENTURE.courses[k]; X('agility', c.lvl, `Course: ${c.name.replace(/ Course$/, '').replace(/^The /, 'the ')} (${c.obs.length} obstacles)`); }
  // shortcuts: one-off obstacles that save a walk
  ADVENTURE.shortcuts = [
    [3, 'SR', 'Stepping stones over Larkford brook'], [5, 'SR', 'Gap in the Mistfen hedge'], [8, 'SR', 'Fallen-oak bridge in the Mistfen'],
    [12, 'SR', 'Hollows grave-wall vault'], [16, 'SR', 'Lagoon reef-rock hop'], [22, 'SR', 'Highland Quarry chain ladder'],
    [27, 'SR', "Star Hill goat path"], [33, 'SC', 'Gullhaven harbour wall'], [37, 'SC', 'Ironhold mine-cart rails'],
    [44, 'SC', 'Saltcliff smugglers\' chimney'], [48, 'SC', 'Abbey bell-rope climb'], [53, 'SC', 'Millbrook weir crossing'],
    [57, 'CP', 'Ash-plain crust bridge'], [63, 'CP', 'Cinderpeak cooled-lava stair'], [67, 'FM', 'Frostmere frozen-lake run'],
    [73, 'FM', 'Observatory ice-ledge'], [77, 'SW', 'Glass-desert dune slide'], [83, 'SW', 'Crater-wall rope descent'],
    [86, 'DD', 'Drowned Deep kelp-curtain swim'], [93, 'DD', 'The palace\'s fallen spire'],
  ];
  for (const [l, r, n] of ADVENTURE.shortcuts) X('agility', l, `Shortcut: ${n} (${r})`);
  // Agility opens the world rather than handing you things: courses to train on, shortcuts that cut a walk short, and
  // ways into places you can't reach at all without it (a climb, a leap, a squeeze).
  ADVENTURE.access = [
    [15, 'SR', 'Climb the broken wall into the Hollows crypt'], [25, 'SC', "Squeeze down the old drift to Ironhold's lower seam"],
    [35, 'SC', "Rope down to the smugglers' cove under Saltcliff"], [45, 'SC', 'Scale the Abbey roof to the bell loft'],
    [55, 'CP', 'Leap the crevasse into the inner caldera of Cinderpeak'], [65, 'FM', "Cross the ice bridge to the hermit's island"],
    [75, 'FM', 'Climb the Frozen Falls to the upper glacier'], [85, 'SW', "Swing across the rift to the Fallen Star's heart"],
    [95, 'DD', 'Swim the flooded vaults under the drowned palace'],
  ];
  for (const [l, r, n] of ADVENTURE.access) X('agility', l, `Reach: ${n[0].toLowerCase() + n.slice(1)} (${r})`);
  X('agility', 1, 'Course: Pondside, on the island (5 obstacles)');
  // The Wayfarer's kit: gear for life out on the road, made by weavers and leatherworkers, worn by the light-footed.
  // Each piece eases a different part of a long journey; the whole kit makes the road itself a little kinder.
  const KIT = "Part of the wayfarer's kit. Wear all five and wild animals and road bandits weaker than you let you pass, and you can make camp by any road: a fire to cook on and rest beside.";
  [['wayfarer_hood', "Wayfarer's hood", 'hood', 'head', 20, 'loom', 'weaving', 24, [['wool_cloth', 2], ['linen_thread', 1]],
     'Rain, fog and snow never slow you on the road, and in thick fog your map still shows the way.', { weatherProof: 1 }],
   ['wayfarer_jerkin', "Wayfarer's jerkin", 'body', 'body', 30, 'leatherbench', 'leatherworking', 34, [['leather', 3], ['wool_cloth', 1]],
     'Deep pockets and a rolled blanket: rest beside any campfire and you heal twice as fast.', { campRest: 2 }],
   ['wayfarer_breeches', "Wayfarer's breeches", 'legs', 'legs', 40, 'loom', 'weaving', 44, [['cotton_cloth', 2], ['leather', 1]],
     'Run energy drains a third slower on roads and paths.', { roadDrain: .67 }],
   ['wayfarer_gloves', "Wayfarer's gloves", 'gloves', 'hands', 50, 'leatherbench', 'leatherworking', 52, [['hardened_leather', 1], ['rope', 1]],
     'A sure grip on rough stone and wet rope: you never slip on a shortcut.', { slipSave: 1 }],
   ['wayfarer_boots', "Wayfarer's boots", 'boots', 'feet', 60, 'leatherbench', 'leatherworking', 63, [['hardened_leather', 2], ['mohair', 1], ['tallow_dubbin', 1]],
     'Walking refills run energy as fast as standing still, and bog, sand and snow do not slow you.', { walkRegen: 1, roughGround: 1 }]]
    .forEach(([id, n, tpl, slot, l, st, sk, sl, ins, perk, f]) => {
      D(id, n, [tpl, '#7a6a4a'], 40 * l, `${perk} ${KIT}`, Object.assign({ equip: { slot, def: 1, req: { agility: l } }, col: '#7a6a4a', perk, wayfarer: 1 }, f));
      R({ id: 'make_' + id, station: st, skill: sk, lvl: sl, xp: sl * 2, in: ins, out: [id, 1], tool: sk === 'weaving' ? undefined : 'needle', verb: sk === 'weaving' ? 'weave' : 'stitch' });
    });
  // for the fastest feet: aetherite-soled boots that hardly touch the ground
  D('galestep_boots', 'Galestep boots', ['boots', '#9af0d8'], 6000, 'Frost-elk leather on aetherite soles. Run energy drains half as fast, and a sprint (double-tap) carries you further before you tire.',
    { equip: { slot: 'feet', def: 3, req: { agility: 80 } }, col: '#9af0d8', runDrain: .5, sprint: 1.25 });
  R({ id: 'make_galestep_boots', station: 'leatherbench', skill: 'leatherworking', lvl: 84, xp: 210, in: [['elk_hide', 2], ['aetherite_bar', 1]], out: ['galestep_boots', 1], tool: 'needle', verb: 'stitch' });

  // ======================================================================================== THIEVING
  // more market stalls (by awning colour, as the old ones are) for the mainland markets
  Object.assign(STALLS, {
    '#8a6a3a': { name: 'Nut stall', lvl: 3, xp: 12, item: 'hazelnuts', respawn: 5, region: 'SR' },
    '#4a7a9a': { name: "Fishmonger's stall", lvl: 12, xp: 22, item: 'raw_trout', respawn: 8, region: 'SR' },
    '#9a5a2a': { name: 'Fur stall', lvl: 16, xp: 34, item: 'fox_fur', respawn: 14, region: 'SR' },
    '#c84a2a': { name: 'Ember-root stall', lvl: 27, xp: 46, item: 'ember_root', respawn: 16, region: 'SR', twist: 'stolen ember root is still warm: hold three and it warms you against frost' },
    '#b8b8c8': { name: "Silversmith's stall", lvl: 31, xp: 54, item: 'silver_bar', respawn: 25, region: 'SC' },
    '#7a2a4a': { name: 'Wine stall', lvl: 46, xp: 72, item: 'bramble_wine', respawn: 25, region: 'SC' },
    '#3a2a2a': { name: 'Ash-market stall', lvl: 57, xp: 95, item: 'cinder_scale', respawn: 35, region: 'CP' },
    '#cfe8f4': { name: 'Frost-pearl stall', lvl: 72, xp: 128, item: 'frost_pearl', respawn: 45, region: 'FM' },
    '#2a2a5a': { name: 'Star-chart stall', lvl: 84, xp: 168, item: 'star_maps', respawn: 55, region: 'SW' },
  });
  // pockets on the mainland: whose, and what else besides coins may come out. (A twist each: what the pocket holds
  // says something about the person, and some need another skill to get at.)
  ADVENTURE.pockets = {
    fishwife: { name: 'Fishwife', lvl: 5, xp: 11, coins: 5, hit: 1, region: 'SR', loot: [['raw_shrimp', 1, 2, .2]] },
    drover: { name: 'Drover', lvl: 18, xp: 21, coins: 12, hit: 1, region: 'SR', loot: [['cowhide', 1, 1, .1], ['bread', 1, 1, .1]] },
    merchant: { name: 'Larkford merchant', lvl: 25, xp: 30, coins: 20, hit: 2, region: 'SR', loot: [['grain_sacks', 1, 1, .02]], twist: 'sometimes a bill of trade: hand it to a trading post for a free load' },
    eelcatcher: { name: 'Eel-catcher', lvl: 32, xp: 38, coins: 16, hit: 2, region: 'SR', loot: [['fen_eel_skin', 1, 1, .15]], twist: 'only when the fog is down; in clear weather they keep a hand on their purse' },
    sailor: { name: 'Sailor', lvl: 38, xp: 44, coins: 26, hit: 2, region: 'SC', loot: [['rope', 1, 1, .1], ['sea_chart_scrap', 1, 1, .05]] },
    foreman: { name: 'Ironhold foreman', lvl: 45, xp: 58, coins: 34, hit: 3, region: 'SC', loot: [['iron_bar', 1, 1, .1], ['steel_studs', 1, 1, .05]] },
    noble: { name: 'Varrow noble', lvl: 50, xp: 84, coins: 55, hit: 3, region: 'SC', loot: [['gold_ring', 1, 1, .02], ['sealed_letter', 1, 1, .05]] },
    tithe: { name: 'Abbey tithe-collector', lvl: 58, xp: 102, coins: 70, hit: 3, region: 'SC', twist: 'stealing from the tithe drains a prayer point; the abbey bell rings if you fail twice' },
    cultist: { name: 'Cinderpeak cultist', lvl: 65, xp: 124, coins: 60, hit: 4, region: 'CP', loot: [['ember_rune', 4, 10, .25], ['cinder_scale', 1, 1, .04]], twist: 'their pockets are hot: without velvet gloves each pick burns for 1' },
    caravaneer: { name: 'Ash-plains caravaneer', lvl: 70, xp: 140, coins: 90, hit: 4, region: 'CP', loot: [['ember_coal_sacks', 1, 1, .02]] },
    jarl: { name: 'Frostmere jarl', lvl: 75, xp: 162, coins: 120, hit: 5, region: 'FM', loot: [['frost_pearl', 1, 1, .03], ['uncut_sapphire', 1, 1, .03]] },
    rimeguard: { name: 'Rime-guard captain', lvl: 80, xp: 186, coins: 140, hit: 5, region: 'FM', loot: [['tidesteel_bar', 1, 1, .02]] },
    archivist: { name: 'Starfall archivist', lvl: 85, xp: 214, coins: 150, hit: 5, region: 'SW', loot: [['star_notes', 2, 5, .2], ['torn_star_page', 1, 1, .04]], twist: 'what you lift may be a page of the lost star atlas: Astronomy charts it for big xp' },
    courtier: { name: 'Drowned courtier', lvl: 90, xp: 252, coins: 200, hit: 6, region: 'DD', loot: [['black_pearl', 1, 1, .03], ['drowned_coin', 2, 6, .2]], twist: 'ghost pockets: you need a lit ward (Warding) in your pack or your hand passes straight through' },
  };
  for (const k in ADVENTURE.pockets) { const p = ADVENTURE.pockets[k]; X('thieving', p.lvl, `pickpocketing ${plural(nameCase(p.name))} (${p.region})`); }
  // locked chests to pick: lock level, xp, loot table (rolled once, like a casket), region
  ADVENTURE.chests = {
    tackle_box: { name: "Fisherman's tackle box", lvl: 7, xp: 18, region: 'SR' },
    counting_chest: { name: 'Larkford counting chest', lvl: 28, xp: 70, region: 'SR' },
    strongbox: { name: 'Port Varrow strongbox', lvl: 43, xp: 112, region: 'SC' },
    sea_chest: { name: "Smuggler's sea chest", lvl: 55, xp: 152, region: 'SC', twist: 'trapped: a missed pick sets off a pepper puff (blinded a few ticks) unless you carry a whisper pick' },
    reliquary: { name: 'Cult reliquary', lvl: 68, xp: 212, region: 'CP' },
    hoard_chest: { name: "Jarl's hoard-chest", lvl: 78, xp: 262, region: 'FM', twist: 'frozen shut: thaw the lock with an ember rune or a candle first' },
    archive_coffer: { name: 'Archive coffer', lvl: 86, xp: 322, region: 'SW' },
    drowned_vault: { name: 'Drowned treasure vault', lvl: 91, xp: 420, region: 'DD', twist: 'the capstone: a vault door with three locks, each opening only to a different skill (Thieving, Warding, Tinkering)' },
  };
  Object.assign(LOOT, {
    tackle_box: [['coins', 5, 30, 40], ['raw_trout', 1, 2, 20], ['feather', 10, 25, 20], ['small_net', 1, 1, 10], ['casket', 1, 1, 2]],
    counting_chest: [['coins', 40, 160, 55], ['uncut_sapphire', 1, 1, 10], ['silver_bar', 1, 1, 10], ['sealed_letter', 1, 1, 8], ['lockpick', 1, 1, 8]],
    strongbox: [['coins', 90, 300, 50], ['gold_bar', 1, 1, 10], ['uncut_emerald', 1, 1, 10], ['uncut_ruby', 1, 1, 5], ['sea_chart_scrap', 1, 1, 10]],
    sea_chest: [['coins', 120, 420, 45], ['black_pearl', 1, 1, 4], ['pearl', 1, 2, 12], ['fine_ale', 1, 1, 10], ['uncut_ruby', 1, 1, 8], ['whisper_pick', 1, 1, 1]],
    reliquary: [['coins', 200, 600, 45], ['ember_rune', 20, 50, 20], ['uncut_firegarnet', 1, 1, 8], ['emberite_bar', 1, 1, 8], ['uncut_diamond', 1, 1, 3]],
    hoard_chest: [['coins', 300, 800, 45], ['frost_pearl', 1, 2, 12], ['tidesteel_bar', 1, 2, 10], ['uncut_diamond', 1, 1, 5], ['gold_bar', 1, 3, 10]],
    archive_coffer: [['coins', 400, 1000, 40], ['torn_star_page', 1, 1, 15], ['star_notes', 5, 15, 20], ['uncut_voidstone', 1, 1, 5], ['starmetal_bar', 1, 1, 8]],
    drowned_vault: [['coins', 800, 2000, 40], ['drowned_coin', 10, 30, 20], ['black_pearl', 1, 2, 10], ['aetherite_bar', 1, 1, 6], ['uncut_heartgem', 1, 1, 3], ['drowned_signet', 1, 1, 1]],
  });
  for (const k in ADVENTURE.chests) { const c = ADVENTURE.chests[k]; X('thieving', c.lvl, `Picklock: ${nameCase(c.name)} (${c.region})`); }
  // thieves' kit, each with its own trick
  D('velvet_gloves', 'Velvet gloves', ['gloves', '#3a2a4a'], 900, 'Soft as a whisper. A failed pick stuns you for half as long, and hot pockets do not burn.', { equip: { slot: 'hands', def: 1, req: { thieving: 50 } }, col: '#3a2a4a', stunHalf: 1 });
  D('whisper_pick', 'Whisper pick', ['lockpick', '#7fd8ea'], 1200, 'A moonsilver lockpick that hums near a trap. Better than a lockpick, and chest traps never go off on you.', { tool: { type: 'lockpick', req: 45 }, pickBonus: .3 });
  D('smoke_pellet', 'Smoke pellet', ['pouch', '#5a5a5a'], 15, 'Coal dust and soda ash in a paper twist. Throw it when caught: you slip away without being stunned.', { stack: true });
  D('sea_chart_scrap', 'Sea-chart scrap', ['paper', '#d8c8a0'], 45, 'A torn corner of somebody\'s sea chart. Five of them make a whole chart of a hidden cove (Sailing).');
  D('sealed_letter', 'Sealed letter', ['scroll', '#c0392b'], 60, 'Somebody\'s private letter. Read it for a hint to a hidden chest, or sell it back to the noble for a reward and no questions.');
  D('torn_star_page', 'Torn star page', ['paper', '#3a3a6a'], 250, 'A page of the lost star atlas. An astronomer would chart it for a great deal of xp.');
  D('fen_eel_skin', 'Fen eel skin', ['hide', '#4a5a3a', '#2a3a2a'], 35, 'Slick and tough. Leatherworkers make purses that cannot be cut from it.');
  R({ id: 'thieve_smoke_pellet', station: 'workbench', skill: 'thieving', lvl: 22, xp: 12, in: [['coal', 1], ['soda_ash', 1], ['paper', 1]], out: ['smoke_pellet', 3], ticks: 3, verb: 'twist up' });
  R({ id: 'thieve_whisper_pick', station: 'anvil', skill: 'thieving', lvl: 45, xp: 90, in: [['moonsilver_bar', 1], ['lockpick', 1]], out: ['whisper_pick', 1], ticks: 5, verb: 'file' });
  R({ id: 'thieve_sea_chart', station: 'scribedesk', skill: 'thieving', lvl: 40, xp: 60, in: [['sea_chart_scrap', 5], ['paper', 1]], out: ['smugglers_chart', 1], ticks: 5, verb: 'piece together' });
  D('smugglers_chart', "Smuggler's chart", ['scroll', '#8a6a3a'], 300, 'Pieced from scraps: it marks a hidden cove with a smuggler\'s sea chest. Sailing takes you there.');

  // ======================================================================================== HUNTER
  // new ways to catch things. The existing snare and box trap stay as they are; every new creature uses a new method,
  // so nothing about the island's snares and boxes changes.
  Object.assign(TRAPS, {
    bugnet: { item: 'bug_net', lvl: 5, name: 'bug net' },
    net: { item: 'net_trap', lvl: 19, name: 'net trap' },
    deadfall: { item: 'deadfall_kit', lvl: 30, name: 'deadfall' },
    lure: { item: 'hawk_lure', lvl: 41, name: 'hawk lure' },
    pit: { item: 'pit_stakes', lvl: 50, name: 'ash pit' },
    glowjar: { item: 'glow_jar', lvl: 76, name: 'glow jar' },
    eelpot: { item: 'eel_pot', lvl: 88, name: 'eel pot' },
  });
  Object.assign(PREY, {
    moth: { name: 'Meadow moth', trap: 'bugnet', lvl: 5, xp: 22, loot: [['moth_wings', 1, 2]], col: '#d8d0b0', region: 'SR' },
    firefly: { name: 'Firefly swarm', trap: 'bugnet', lvl: 14, xp: 46, loot: [['fireflies', 1, 1]], col: '#e8f080', region: 'SR', twist: 'only at dusk; jar them for a light that never burns down' },
    vole: { name: 'Marsh vole', trap: 'net', lvl: 19, xp: 72, loot: [['vole_pelt', 1, 1], ['bones', 1, 1]], col: '#6a5a4a', region: 'SR' },
    newt: { name: 'Reed newt', trap: 'net', lvl: 25, xp: 92, loot: [['newt_tail', 1, 1]], col: '#c86a3a', region: 'SR', twist: 'drops its tail and grows it back: release it instead of keeping it and it may be caught again for half xp' },
    partridge: { name: 'Hill partridge', trap: 'net', lvl: 29, xp: 108, loot: [['raw_grouse', 1, 1], ['feather', 10, 20]], col: '#9a7a5a', region: 'SR' },
    boar: { name: 'Bristleboar', trap: 'deadfall', lvl: 33, xp: 140, loot: [['boar_hide', 1, 1], ['boar_bones', 1, 1], ['raw_beef', 1, 2]], col: '#5a3a2a', region: 'SR' },
    hawk: { name: 'Cliff hawk', trap: 'lure', lvl: 41, xp: 166, loot: [['hawk_talon', 1, 1], ['feather', 15, 30]], col: '#8a6a4a', region: 'SC', twist: 'caught on the glove, not in a trap: wear a hawking glove and swing the lure' },
    stag: { name: 'Moorland stag', trap: 'deadfall', lvl: 44, xp: 178, loot: [['stag_antler', 1, 1], ['leather', 2, 3], ['raw_beef', 1, 2]], col: '#7a5a3a', region: 'SC' },
    seaotter: { name: 'Sea otter', trap: 'net', lvl: 48, xp: 192, loot: [['otter_pelt', 1, 1], ['raw_salmon', 1, 1]], col: '#5a4030', region: 'SC' },
    ashlizard: { name: 'Ash lizard', trap: 'pit', lvl: 55, xp: 216, loot: [['ash_lizard_tail', 1, 1], ['ember_rune', 5, 12]], col: '#7a6a60', region: 'CP' },
    salamander2: { name: 'Lava salamander', trap: 'pit', lvl: 60, xp: 245, loot: [['salamander_hide', 1, 1], ['salamander_bones', 1, 1]], col: '#e8501a', region: 'CP', twist: 'the pit must be lined with wet clay, or it climbs out on the heat of its own body' },
    snowhare: { name: 'Snow hare', trap: 'net', lvl: 66, xp: 270, loot: [['snow_hare_pelt', 1, 1], ['raw_rabbit', 1, 1]], col: '#f0f0f4', region: 'FM' },
    elk: { name: 'Frost elk', trap: 'pit', lvl: 70, xp: 300, loot: [['elk_hide', 1, 1], ['elk_antlers', 1, 1], ['raw_beef', 2, 3]], col: '#a8a0a8', region: 'FM' },
    owl: { name: 'Ice owl', trap: 'lure', lvl: 74, xp: 322, loot: [['owl_down', 1, 2], ['feather', 20, 40]], col: '#e8f0f8', region: 'FM' },
    beetle: { name: 'Glass beetle', trap: 'glowjar', lvl: 78, xp: 345, loot: [['beetle_glass', 1, 1]], col: '#8fe0d0', region: 'SW' },
    starmoth: { name: 'Star moth', trap: 'glowjar', lvl: 85, xp: 380, loot: [['moth_cocoon', 1, 2]], col: '#d8d0ff', region: 'SW', twist: 'only under a clear night sky; on a night with a constellation you have charted, two come at once' },
    meteorhawk: { name: 'Meteor hawk', trap: 'lure', lvl: 88, xp: 402, loot: [['starfire_feather', 2, 5]], col: '#ff9a4a', region: 'SW' },
    drowned_eel: { name: 'Drowned eel', trap: 'eelpot', lvl: 91, xp: 445, loot: [['glow_gland', 1, 1], ['deepscale', 1, 1]], col: '#3a6a8a', region: 'DD' },
  });
  // what the new catches are, each useful to another skill
  D('moth_wings', 'Moth wings', ['feather', '#d8d0b0'], 6, 'Powdery, pale wings. Scribes grind them into ink that shimmers (a fancier scroll), and anglers tie them as lures.', { stack: true });
  D('fireflies', 'Fireflies', ['dust', '#e8f080'], 18, 'A buzzing handful of fireflies. Put them in a specimen jar for a light that never burns out.');
  D('firefly_lantern', 'Firefly lantern', ['jar', '#e8f080'], 60, 'A jar of fireflies. A soft green light that never burns down, though it is too dim for the very deepest caves.', { lasts: 1 });
  D('vole_pelt', 'Vole pelt', ['hide', '#6a5a4a', '#4a3a2a'], 14, 'A tiny brown pelt. Sewn together, they line gloves and hats against the fen damp.');
  D('newt_tail', 'Newt tail', ['root', '#c86a3a'], 20, 'Still wriggling. Herbalists use it in tonics that help a wound close.');
  D('boar_hide', 'Boar hide', ['hide', '#5a3a2a', '#3a2418'], 70, 'A bristly hide from a bristleboar. Tanned, it makes boarhide armour.');
  D('hawk_talon', 'Hawk talon', ['fang', '#3a3030'], 45, 'Hooked and sharp. Fletchers bind them into barbed arrowheads; a hunter can wear one as a charm.');
  D('stag_antler', 'Stag antler', ['fang', '#d8c8a8'], 55, 'A branch of moorland antler. Ground to meal, it is a rich compost; carved, it makes knife handles and buttons.');
  D('otter_pelt', 'Otter pelt', ['hide', '#5a4030', '#3a2818'], 120, 'Sleek and waterproof. A diver\'s hood lined with it keeps the cold out for longer dives.');
  D('ash_lizard_tail', 'Ash lizard tail', ['root', '#7a6a60'], 90, 'Grey, and warm as a coal. A smith drops one in the quench to temper ember steel.');
  D('salamander_hide', 'Salamander hide', ['hide', '#e8501a', '#a8300c'], 260, 'Glowing orange, warm, and nearly fireproof. Tanned, it makes salamander armour.');
  D('snow_hare_pelt', 'Snow hare pelt', ['hide', '#f0f0f4', '#c8c8d0'], 150, 'White as new snow. Worn on the Frostmere it hides you from creatures that hunt by sight.');
  D('elk_hide', 'Elk hide', ['hide', '#a8a0a8', '#6a6068'], 340, 'Thick grey hide from a frost elk. Tanned, it makes frost elk armour.');
  D('owl_down', 'Owl down', ['feather', '#e8f0f8'], 110, 'The softest down there is. Weavers quilt it into cloaks that keep a body warm on the ice.');
  D('beetle_glass', 'Beetle glass', ['gem', '#8fe0d0', 1], 220, 'A glass beetle\'s wing-case. Melted with sand, it tints glass the colour of the desert sky.');
  D('moth_cocoon', 'Moth cocoon', ['egg', '#d8d0ff'], 300, 'A star moth\'s cocoon, spun of silk that glows faintly. Weavers unwind it for star-silk.');
  D('starfire_feather', 'Starfire feather', ['feather', '#ff9a4a'], 95, 'It is warm and gives off light. Arrows fletched with it light up the creature they hit.', { stack: true });
  D('glow_gland', 'Glow gland', ['egg', '#5ad0e8'], 520, 'Cut from a drowned eel, still glowing blue. Chandlers make lamps of it that burn under water.');
  // trap-making at a trapper's bench (mainland); each takes another skill's work
  D('net_trap', 'Net trap', ['net', '#c8b080'], 40, 'A weighted net on a bent sapling. Lay it in long grass or reeds for small, quick creatures.');
  D('deadfall_kit', 'Deadfall kit', ['log', '#8a6a3a'], 70, 'A propped log and a trigger stick. It drops on anything big that nudges the bait.');
  D('hawk_lure', 'Hawk lure', ['feather', '#a87a4a'], 90, 'Feathers on a cord with a strip of meat. Swing it and a wild hawk may stoop to your glove.');
  D('hawking_glove', 'Hawking glove', ['gloves', '#8a5a30'], 400, 'A thick leather gauntlet. You need it on to take a hawk from the lure.', { equip: { slot: 'hands', def: 2, req: { hunter: 41 } }, col: '#8a5a30' });
  D('pit_stakes', 'Pit stakes', ['shaft', '#6a4a2a'], 120, 'Sharpened stakes and a lid of woven brush. Dig a pit (you need a spade), set these, and wait.');
  D('glow_jar', 'Glow jar', ['jar', '#a8f0e0'], 140, 'A specimen jar with a glowcap inside. On a dark night it draws beetles and moths to your net.');
  D('eel_pot', 'Eel pot', ['cage', '#4a6a7a'], 260, 'A long wicker-and-wire pot with a funnel mouth. Sunk in the Deep, drowned eels swim in and cannot find the way out.');
  station('trapbench', "Trapper's bench", 'A rough bench hung with cord, stakes and hooks, for making traps.', "Trapper's bench - what would you like to make?");
  R({ id: 'hunt_firefly_lantern', station: 'trapbench', skill: 'hunter', lvl: 14, xp: 20, in: [['fireflies', 1], ['specimen_jar', 1]], out: ['firefly_lantern', 1], ticks: 2, verb: 'jar' });
  R({ id: 'hunt_net_trap', station: 'trapbench', skill: 'hunter', lvl: 19, xp: 30, in: [['rope', 1], ['logs', 2]], out: ['net_trap', 1], verb: 'make' });
  R({ id: 'hunt_deadfall_kit', station: 'trapbench', skill: 'hunter', lvl: 30, xp: 45, in: [['oak_logs', 3], ['rope', 1]], out: ['deadfall_kit', 1], tool: 'knife', verb: 'make' });
  R({ id: 'hunt_hawk_lure', station: 'trapbench', skill: 'hunter', lvl: 41, xp: 60, in: [['feather', 20], ['leather', 1], ['raw_rabbit', 1]], out: ['hawk_lure', 1], verb: 'tie' });
  R({ id: 'hunt_hawking_glove', station: 'trapbench', skill: 'hunter', lvl: 41, xp: 70, in: [['leather', 3], ['hawk_talon', 1]], out: ['hawking_glove', 1], tool: 'needle', verb: 'stitch' });
  R({ id: 'hunt_pit_stakes', station: 'trapbench', skill: 'hunter', lvl: 50, xp: 80, in: [['maple_logs', 2], ['steel_bar', 1]], out: ['pit_stakes', 1], tool: 'knife', verb: 'sharpen' });
  R({ id: 'hunt_glow_jar', station: 'trapbench', skill: 'hunter', lvl: 76, xp: 70, in: [['specimen_jar', 1], ['glowcap', 1]], out: ['glow_jar', 1], ticks: 3, verb: 'seal' });
  R({ id: 'hunt_eel_pot', station: 'trapbench', skill: 'hunter', lvl: 88, xp: 110, in: [['willow_basket', 1], ['moonsilver_bar', 1], ['rope', 2]], out: ['eel_pot', 1], verb: 'make' });
  if (typeof LIGHTS !== 'undefined') LIGHTS.push('firefly_lantern');

  // ======================================================================================== SLAYER
  // monsters (definitions only, region tagged). Each has a quirk that needs another skill or a bit of thought.
  const mob = (id, name, lvl, slayer, hp, max, region, drops, desc, extra) => {
    MOBS[id] = Object.assign({ name, lvl, hp, att: Math.round(lvl * .9), def: Math.round(lvl * .85), max, speed: 4, wander: 3, respawn: 45, aggro: true, slayer, region, drops, desc }, extra || {});
  };
  mob('bog_leech', 'Bog leech', 7, 5, 12, 2, 'SR', [['coins', 2, 12, .5], ['herb_seed', 1, 1, .1], ['bog_leech_oil', 1, 1, .3]], 'Fat, black and hungry. Salt makes it let go.', { twist: 'it latches on and drains 1 hp a tick until you hit it or carry sea salt', aggro: false });
  mob('grave_moth', 'Grave moth', 12, 10, 18, 3, 'SR', [['moth_wings', 2, 5, .6], ['coins', 4, 20, .5], ['spirit_rune', 2, 6, .2]], 'A moth as wide as a shield, dusting the barrows with pale powder.', { twist: 'its dust puts out candles: fight it with a lantern' });
  mob('cave_lurker', 'Cave lurker', 31, 25, 44, 6, 'SR', [['bones', 1, 1, 1], ['coins', 10, 60, .6], ['uncut_opal', 1, 1, .06], ['uncut_jade', 1, 1, .04], ['lurker_eye', 1, 1, .15], ['iron_ore', 1, 3, .2]], 'It clings to the cave roof and drops on whoever walks beneath.', { twist: 'invisible in the dark: carry a light, or it gets a free first hit' });
  mob('barrow_ghoul', 'Barrow ghoul', 36, 30, 50, 7, 'SR', [['big_bones', 1, 1, 1], ['coins', 15, 80, .6], ['bronze_torc', 1, 1, .02], ['find_barrow', 1, 1, .1], ['spirit_rune', 4, 10, .3]], 'It digs in the barrows at night, looking for what was buried with the dead.', { twist: 'drops grave finds for Archaeology' });
  mob('fenlurker', 'Fenlurker', 42, 35, 58, 7, 'SR', [['bones', 1, 1, 1], ['fenlurker_scales', 1, 2, 1], ['coins', 20, 90, .5], ['wild_rune', 4, 12, .2], ['uncut_emerald', 1, 1, .05]], 'Scaled like a pike and long as a boat, it waits under the Mistfen mud.', { twist: 'it hides in the mud until a salt ward is set on the bank (Warding)' });
  mob('saltcliff_harpy', 'Saltcliff harpy', 48, 40, 64, 8, 'SC', [['bones', 1, 1, 1], ['feather', 20, 50, .8], ['coins', 20, 110, .6], ['harpy_quill', 1, 1, .2], ['gale_rune', 10, 25, .3]], 'Half gull, half nightmare, screaming from the cliffs.', { twist: 'out of reach on the cliff: ranged or magic only, or knock it down with a thrown net' });
  mob('ash_wraith', 'Ash wraith', 54, 45, 72, 9, 'CP', [['coins', 30, 150, .7], ['ash_wraith_cinders', 1, 1, .4], ['ember_rune', 10, 30, .4], ['soul_rune', 2, 6, .15], ['uncut_firegarnet', 1, 1, .03]], 'A shape of drifting ash with two coals for eyes.', { twist: 'weapons pass through it until a ghost ward is set (Warding); water douses it' });
  mob('rust_horror', 'Rust horror', 58, 50, 78, 9, 'SC', [['coins', 30, 160, .6], ['iron_ore', 3, 8, .5], ['coal', 2, 6, .4], ['steel_bar', 1, 2, .1], ['rust_heart', 1, 1, .1]], 'It lives in the old Ironhold workings and eats iron. Your iron.', { twist: 'each hit it lands rusts a metal piece you wear a little: fight it in leather' });
  mob('smoke_drake', 'Smoke drake', 66, 55, 88, 11, 'CP', [['wyrm_bones', 1, 1, 1], ['coins', 40, 200, .7], ['emberite_ore', 1, 3, .3], ['drake_scale', 1, 1, .25], ['uncut_ruby', 1, 1, .05], ['drake_egg', 1, 1, .004]], 'A small drake that hides in its own smoke.', { twist: 'it breathes smoke, not fire: a wet cloth over your face (Weaving) halves its damage' });
  mob('cinder_hound', 'Cinder hound', 70, 58, 92, 12, 'CP', [['bones', 1, 1, 1], ['coins', 40, 220, .7], ['ember_rune', 15, 40, .4], ['cinder_scale', 1, 1, .2], ['salamander_bones', 1, 1, .2]], 'A hound of cooling lava, still glowing in the cracks.', { twist: 'it runs in packs of three; kill the lead one first and the others flee' });
  mob('frost_hag', 'Frost hag', 76, 62, 100, 13, 'FM', [['bones', 1, 1, 1], ['coins', 60, 260, .7], ['hag_frost_charm', 1, 1, .05], ['soul_rune', 4, 10, .3], ['snow_lotus', 1, 2, .1], ['frost_pearl', 1, 1, .05]], 'She hums an old song, and the lake freezes behind her.', { twist: 'her song slows you: play a Performance song back at her to break it' });
  mob('rime_troll', 'Rime troll', 82, 66, 110, 14, 'FM', [['big_bones', 1, 1, 1], ['coins', 60, 300, .7], ['tidesteel_ore', 1, 3, .35], ['uncut_diamond', 1, 1, .04], ['rime_heart', 1, 1, .08]], 'A troll grown over with ice, slow and terribly strong.', { twist: 'its ice hide turns blades: blunt weapons or fire spells crack it first' });
  mob('glassback', 'Glassback', 88, 70, 120, 15, 'SW', [['bones', 1, 1, 1], ['glassback_shell', 1, 1, 1], ['coins', 80, 320, .7], ['starmetal_ore', 1, 2, .25], ['beetle_glass', 1, 1, .2]], 'A great crawling thing with a back of glass that drinks the sunlight.', { twist: 'it heals in sunlight: fight it at night, or in the shade of a crater wall' });
  mob('crystal_stalker', 'Crystal stalker', 93, 75, 128, 16, 'SW', [['bones', 1, 1, 1], ['coins', 90, 360, .7], ['crystal_shard', 2, 5, .6], ['uncut_voidstone', 1, 1, .04], ['star_rune', 3, 8, .3]], 'You see it only in reflections.', { twist: 'shows itself only in mirrors: carry a glass lens (Glassblowing) to see where it really is' });
  mob('tide_horror', 'Tide horror', 99, 80, 140, 18, 'DD', [['coins', 120, 450, .7], ['deep_rune', 2, 6, .3], ['black_pearl', 1, 1, .05], ['tide_horror_ink', 1, 2, .4], ['aetherite_ore', 1, 1, .1]], 'All arms and eyes, it rises with the tide.', { twist: 'it grows stronger as the tide comes in: strike at low tide' });
  mob('deepscale_serpent', 'Deepscale serpent', 106, 85, 155, 20, 'DD', [['wyrm_bones', 1, 1, 1], ['deepscale', 1, 2, 1], ['coins', 150, 500, .7], ['uncut_heartgem', 1, 1, .02], ['aetherite_ore', 1, 2, .15]], 'A sea serpent of the trench, scaled in deep blue.', { twist: 'it fights in the water: only from a deepship or in diving gear' });
  mob('drowned_knight', 'Drowned knight', 110, 88, 160, 21, 'DD', [['big_bones', 1, 1, 1], ['coins', 150, 550, .8], ['drowned_coin', 5, 20, .5], ['aetherite_bar', 1, 1, .08], ['drowned_signet', 1, 1, .01]], 'Still on guard, a hundred years after the kingdom sank.', { twist: 'it cannot be killed while its oath-banner stands in the hall: cut the banner down first' });
  mob('drowned_king', 'The Drowned King', 128, 91, 300, 28, 'DD', [['big_bones', 1, 1, 1], ['coins', 1000, 3000, 1], ['drowned_coin', 20, 60, 1], ['aetherite_bar', 2, 4, 1], ['drowned_crown', 1, 1, .1], ['uncut_heartgem', 1, 1, .2]], 'The last king of the sunken kingdom, crowned in coral.', { boss: 1, wander: 1, respawn: 300, twist: 'his court rises with him: each courtier left standing gives him a shield of water' });
  mob('heart_of_deep', 'The Heart of the Deep', 140, 95, 400, 32, 'DD', [['coins', 2000, 5000, 1], ['deep_rune', 20, 60, 1], ['heart_of_deep_shard', 1, 1, 1], ['uncut_heartgem', 1, 2, .5], ['aetherite_bar', 3, 6, 1]], 'A great beating light at the bottom of the trench. Everything down here grew from it.', { boss: 1, still: true, wander: 0, respawn: 600, twist: 'it does not attack: it pulls the light from your lamp, and when the dark is total it strikes. Keep lights burning (Candlemaking)' });
  // the drops that only slayer creatures give, each for another skill
  [['bog_leech_oil', 'Bog leech oil', ['vial', '#2a2a2a'], 12, 'Thin black oil. A chandler mixes it into tallow for a candle that will not gutter in wind.'],
   ['lurker_eye', 'Lurker eye', ['pearl', '#c8e0a0'], 60, 'It still looks at you. Herbalists use it in a draught that lets you see in the dark for a while.'],
   ['fenlurker_scales', 'Fenlurker scales', ['hide', '#5a7a5a', '#3a5a3a'], 110, 'Hard green scales, overlapping like roof tiles. They make fenlurker armour.'],
   ['harpy_quill', 'Harpy quill', ['feather', '#8a8a9a'], 80, 'Long and steel-grey. A scribe\'s quill of it never blots.'],
   ['ash_wraith_cinders', 'Wraith cinders', ['dust', '#7a6a60'], 95, 'What is left of an ash wraith. Wardens mix it into wards that hold the restless dead.'],
   ['rust_heart', 'Rust heart', ['ore', '#a8502a'], 150, 'A knot of rust that eats metal. A tinker can use it to strip old scrap back to clean iron.'],
   ['drake_scale', 'Drake scale', ['gem', '#c84a20', 1], 180, 'Smoky red and hot. Smiths set it in an ember shield.'],
   ['hag_frost_charm', "Hag's frost charm", ['amulet', '#bfe0f0'], 900, 'A charm of ice that never melts. Worn, it keeps the cold off and the hag\'s song from slowing you.', { equip: { slot: 'neck', def: 4, req: { slayer: 62 } } }],
   ['rime_heart', 'Rime heart', ['gem', '#bfe8ff', 1], 400, 'A troll\'s frozen heart. Drop it in a brew vat to make the frost mead keep for ever.'],
   ['glassback_shell', 'Glassback shell', ['gem', '#8fe0f0', 1], 450, 'A plate of living glass from a glassback. It makes glassback armour.'],
   ['tide_horror_ink', 'Tide horror ink', ['ink', '#1a2a4a'], 140, 'Ink as black as the trench. Scrolls written in it can be read under water.'],
   ['deepscale', 'Deepscale', ['hide', '#2a4a7a', '#1a2a5a'], 600, 'A scale from the deep trench serpents. It makes deepscale armour.'],
   ['drowned_coin', 'Drowned coin', ['coins', '#7aa8a0'], 25, 'Green with age and stamped with a drowned king. Collectors and the Deep\'s traders take them.', { stack: true }],
   ['drowned_signet', 'Drowned signet', ['ring', '#7aa8a0'], 6000, 'The seal of a drowned knight\'s house. While you wear it, the drowned dead take you for one of their own and do not attack first.', { equip: { slot: 'ring', def: 3, req: { slayer: 88 } } }],
   ['drowned_crown', 'Coral crown', ['crown', '#e86a5a'], 25000, 'The Drowned King\'s crown of living coral. It lets you breathe under water as long as you like.', { equip: { slot: 'head', def: 20, req: { defence: 70, slayer: 91 } }, col: '#e86a5a', breathe: 1 }],
   ['heart_of_deep_shard', 'Shard of the Deep\'s heart', ['gem', '#5ad0e8', 1], 30000, 'A piece of the light at the bottom of the world. Every master craftsman of every skill wants it.']]
    .forEach(([id, n, ic, v, d, ex]) => D(id, n, ic, v, d, ex));
  // the slayer helmet, upgraded twice
  D('ember_slayer_helm', 'Ember slayer helmet', ['helm', '#8a3a2a'], 6000, 'Vey\'s helmet, reforged with drake scales. Its eye-slits glow: it lights dark caves like a lantern while you are on task.', { equip: { slot: 'head', def: 18, req: { defence: 40, slayer: 55 } }, col: '#8a3a2a', slayhelm: true, light: 1 });
  D('deep_slayer_helm', 'Deep slayer helmet', ['helm', '#2a4a7a'], 30000, 'Sealed with deepscale and a glass visor: on task, it holds a breath of air for a long dive as well.', { equip: { slot: 'head', def: 32, req: { defence: 65, slayer: 80 } }, col: '#2a4a7a', slayhelm: true, light: 1, breath: 2 });
  R({ id: 'slay_ember_slayer_helm', station: 'anvil', skill: 'slayer', lvl: 55, xp: 400, in: [['slayer_helm', 1], ['drake_scale', 4], ['emberite_bar', 2]], out: ['ember_slayer_helm', 1], ticks: 6, verb: 'reforge' });
  R({ id: 'slay_deep_slayer_helm', station: 'anvil', skill: 'slayer', lvl: 80, xp: 1200, in: [['ember_slayer_helm', 1], ['deepscale', 3], ['glass_lens', 1], ['tidesteel_bar', 2]], out: ['deep_slayer_helm', 1], ticks: 6, verb: 'seal' });
  // tasks the new monsters can be (in TASK_BY so a task on them counts; NOT in TASKS, so Vey on the island never
  // hands them out) and the masters who give them
  const T = (id, name, mobs, cb, slayer, n) => { TASK_BY[id] = { id, name, mobs, cb, slayer, n }; return id; };
  ADVENTURE.slayerMasters = {
    vey: { name: 'Slayer Master Vey', region: 'EH', cb: 3, slayer: 1, tasks: TASKS.map(t => t.id).concat([T('bog_leech', 'bog leeches', ['bog_leech'], 5, 5, [10, 20]), T('grave_moth', 'grave moths', ['grave_moth'], 10, 10, [10, 20])]) },
    brask: { name: 'Slayer Master Brask', region: 'SC', cb: 40, slayer: 20, twist: 'pays in salt: double points if you bring back proof (a drop) from the task',
      tasks: [T('cave_lurker', 'cave lurkers', ['cave_lurker'], 30, 25, [20, 40]), T('barrow_ghoul', 'barrow ghouls', ['barrow_ghoul'], 35, 30, [20, 40]),
        T('fenlurker', 'fenlurkers', ['fenlurker'], 40, 35, [20, 40]), T('harpy', 'saltcliff harpies', ['saltcliff_harpy'], 45, 40, [20, 40]),
        T('rust_horror', 'rust horrors', ['rust_horror'], 55, 50, [15, 35]), 'skeleton', 'golem', 'crawler'] },
    ilse: { name: 'Ashen Mother Ilse', region: 'CP', cb: 70, slayer: 50, twist: 'sets a task with a twist now and then: kill them all with fire, or all without armour, for bonus points',
      tasks: [T('ash_wraith', 'ash wraiths', ['ash_wraith'], 60, 45, [25, 50]), T('smoke_drake', 'smoke drakes', ['smoke_drake'], 70, 55, [20, 40]),
        T('cinder_hound', 'cinder hounds', ['cinder_hound'], 72, 58, [25, 50]), T('frost_hag', 'frost hags', ['frost_hag'], 78, 62, [20, 40]),
        T('rime_troll', 'rime trolls', ['rime_troll'], 85, 66, [20, 40]), 'rust_horror', 'fenlurker'] },
    teague: { name: 'Drowned Warden Teague', region: 'DD', cb: 100, slayer: 70, twist: 'a ghost himself: his tasks are given in the dark, and a lantern must be lit to hear him',
      tasks: [T('glassback', 'glassbacks', ['glassback'], 90, 70, [30, 60]), T('crystal_stalker', 'crystal stalkers', ['crystal_stalker'], 95, 75, [25, 50]),
        T('tide_horror', 'tide horrors', ['tide_horror'], 100, 80, [25, 50]), T('deepscale', 'deepscale serpents', ['deepscale_serpent'], 105, 85, [20, 40]),
        T('drowned_knight', 'drowned knights', ['drowned_knight'], 110, 88, [20, 40]), T('drowned_king', 'the Drowned King', ['drowned_king'], 115, 91, [3, 6]),
        T('heart_of_deep', 'the Heart of the Deep', ['heart_of_deep'], 120, 95, [1, 3]), 'rime_troll', 'smoke_drake'] },
  };
  for (const id of ['bog_leech', 'grave_moth', 'cave_lurker', 'barrow_ghoul', 'fenlurker', 'saltcliff_harpy', 'ash_wraith', 'rust_horror', 'smoke_drake', 'cinder_hound', 'frost_hag', 'rime_troll', 'glassback', 'crystal_stalker', 'tide_horror', 'deepscale_serpent', 'drowned_knight', 'drowned_king', 'heart_of_deep'])
    X('slayer', MOBS[id].slayer, `${MOBS[id].boss ? MOBS[id].name + ', a boss' : plural(MOBS[id].name)} (${MOBS[id].region})`);
  X('slayer', 20, 'Slayer Master Brask, Port Varrow (combat 40)');
  X('slayer', 50, 'Ashen Mother Ilse, Cinderpeak (combat 70)');
  X('slayer', 70, 'Drowned Warden Teague, the Drowned Deep (combat 100)');

  // ======================================================================================== SAILING
  // three bigger boats, built at a mainland dry dock (not Odell's island slipway)
  BOATS.push(
    { name: 'Brig', lvl: 50, speed: 5, zone: 3, xp: 3200, mats: [['pine_plank', 30], ['nails', 100], ['moonsilver_bar', 4], ['sailcloth', 6], ['rope', 6]], region: 'SC' },
    { name: 'Galleon', lvl: 65, speed: 5, zone: 3, xp: 7500, mats: [['emberoak_plank', 40], ['nails', 160], ['emberite_bar', 8], ['sailcloth', 12], ['rope', 10]], region: 'CP', twist: 'room for a hold: carries three trade loads that do not take pack space' },
    { name: 'Deepship', lvl: 80, speed: 6, zone: 3, xp: 16000, mats: [['starwood_plank', 40], ['tidesteel_bar', 10], ['glass_lens', 4], ['sailcloth', 12], ['clockwork_bird', 1]], region: 'SW', twist: 'it can dive: a glass-domed hull that sinks to the Drowned Deep and lets you dive from it' });
  for (let t = 4; t < BOATS.length; t++) {
    const B = BOATS[t], id = 'boat_' + B.name.toLowerCase();
    D(id, B.name, ['boat_sloop', ['#6a4423', '#c9a23a', '#2a4a7a'][t - 4]], 0, `Your ${B.name.toLowerCase()}.${B.twist ? ' ' + cap(B.twist) + '.' : ''}`);
    R({ id: 'boat_' + t, station: 'drydock', skill: 'sailing', lvl: B.lvl, xp: B.xp, in: B.mats, out: [id, 1], btn: 'Build',
      can: () => boatTier() === t - 1 && lvl('sailing') >= B.lvl && B.mats.every(([i, n]) => ITEMS[i] && invCount(i) >= n),
      needsText: () => boatTier() >= t ? 'Built' : B.mats.map(([i, n]) => `<span class="${invCount(i) >= n ? '' : 'no'}">${n}× ${ITEMS[i] ? ITEMS[i].name : i}</span>`).join(', '),
      run: () => {
        if (boatTier() >= t) { msg(`You already have ${an(BOATS[boatTier()].name.toLowerCase())}.`); return; }
        if (boatTier() < t - 1) { msg(`You need ${an(BOATS[t - 1].name.toLowerCase())} first: a shipwright builds on what you already sail.`); return; }
        if (lvl('sailing') < B.lvl || !B.mats.every(([i, n]) => invCount(i) >= n)) { msg('You do not have the level or the materials.'); return; }
        UI.closeModal(); B.mats.forEach(([i, n]) => removeItem(i, n)); P.flags.boat = t; addXp('sailing', B.xp); Sfx.play('fanfare');
        questMsg(`You launch your new ${B.name.toLowerCase()}!`);
      } });
  }
  // more wrecks to salvage (worked like the old ones)
  const WR = {
    rowboat: [{ name: 'Swamped rowboat', lvl: 6, xp: 20, base: .4, respawn: 30, region: 'SR' }, '#9a7a5a', [['logs', 1, 2, 30], ['rope', 1, 1, 10], ['raw_shrimp', 1, 3, 20], ['coins', 5, 30, 25], ['small_net', 1, 1, 5]]],
    smack: [{ name: 'Fishing smack', lvl: 18, xp: 36, base: .34, respawn: 40, region: 'SR' }, '#7a6a5a', [['plank', 1, 3, 25], ['nails', 10, 25, 20], ['raw_salmon', 1, 2, 15], ['coins', 15, 70, 25], ['fishing_rod', 1, 1, 5], ['casket', 1, 1, 2]]],
    smuggler: [{ name: "Smuggler's cutter", lvl: 33, xp: 56, base: .28, respawn: 50, region: 'SC', twist: 'the false-bottomed hold can hide contraband for a Merchanting run' }, '#3a3030', [['coins', 50, 200, 30], ['fine_ale', 1, 1, 15], ['sea_chart_scrap', 1, 1, 12], ['silk', 1, 1, 10], ['uncut_emerald', 1, 1, 5], ['smoke_pellet', 2, 5, 8]]],
    navybrig: [{ name: 'Varrow navy brig', lvl: 48, xp: 80, base: .22, respawn: 65, region: 'SC' }, '#4a4a6a', [['steel_bar', 1, 2, 18], ['moonsilver_bar', 1, 1, 6], ['coins', 100, 320, 30], ['steel_arrow', 15, 40, 12], ['sailcloth', 1, 2, 12], ['casket', 1, 1, 3]]],
    ashbarge: [{ name: 'Cinderpeak ash barge', lvl: 62, xp: 110, base: .19, respawn: 80, region: 'CP', twist: 'still smouldering: salvage too fast and the hold catches fire' }, '#5a4a40', [['emberite_ore', 1, 3, 20], ['coal', 3, 8, 25], ['coins', 150, 450, 25], ['ember_rune', 15, 40, 15], ['cinder_scale', 1, 1, 4]]],
    whaler: [{ name: 'Icebound whaler', lvl: 70, xp: 130, base: .17, respawn: 90, region: 'FM' }, '#bfd8e8', [['tidesteel_ore', 1, 2, 18], ['coins', 200, 550, 30], ['tallow', 3, 8, 20], ['frost_pearl', 1, 1, 4], ['harpoon', 1, 1, 6], ['rope', 2, 4, 12]]],
    glasship: [{ name: 'Glass-hulled wreck', lvl: 78, xp: 155, base: .15, respawn: 100, region: 'SW' }, '#8fe0d0', [['beetle_glass', 1, 1, 10], ['crystal_shard', 2, 4, 20], ['starmetal_ore', 1, 2, 15], ['coins', 250, 700, 30], ['glass_lens', 1, 1, 10]]],
    flagship: [{ name: 'Drowned fleet flagship', lvl: 86, xp: 185, base: .13, respawn: 120, region: 'DD' }, '#2a5a5a', [['drowned_coin', 5, 15, 30], ['aetherite_ore', 1, 1, 10], ['coins', 400, 1000, 30], ['black_pearl', 1, 1, 5], ['deep_chest', 1, 1, 5], ['drowned_signet', 1, 1, .2]]],
    graveyard: [{ name: "Leviathan's graveyard", lvl: 94, xp: 230, base: .11, respawn: 150, region: 'DD', twist: 'the ribs of great sea beasts, with a hundred wrecks caught in them; the Leviathan itself may come back' }, '#e8e0d0', [['coins', 600, 1500, 30], ['leviathan_bone', 1, 1, 8], ['deep_chest', 1, 1, 10], ['aetherite_bar', 1, 1, 8], ['drowned_coin', 10, 30, 30], ['uncut_heartgem', 1, 1, 1]]],
  };
  for (const k in WR) {
    const [W, col, loot] = WR[k]; WRECKS[k] = W; LOOT['salvage_' + k] = loot;
    D('salvage_' + k, `Salvage (${W.name.toLowerCase()})`, ['salvage_drift', col], 4 + W.lvl, 'A soggy heap of things hauled up from a wreck. Sort through it to see what is worth keeping.', { open: 'Sort' });
  }
  D('leviathan_bone', 'Leviathan bone', ['big_bones', '#e8e0d0'], 3000, 'A vertebra the size of a cartwheel. Builders make the grandest arches of it; priests say it is the holiest of bones.');
  // sea routes, charting coasts, and the work out at sea
  ADVENTURE.seaRoutes = [[30, 'SC', 'Saltcliff Coast & Port Varrow', 'cutter'], [45, 'CP', 'Cinderpeak', 'sloop'], [55, 'FM', 'the Frostmere', 'brig'], [70, 'SW', 'Starfall Waste', 'galleon'], [80, 'DD', 'the Drowned Deep', 'deepship']];
  // (the Drowned Deep line says 'deep-hulled ship', not the boat's name, so the guide still shows the Deepship line at 80)
  for (const [l, r, n, b] of ADVENTURE.seaRoutes) X('sailing', l, r === 'DD' ? `Sea route to ${n}: needs a deep-hulled ship and Diving 70` : `Sea route to ${n} (needs a ${b} or better)`);
  ADVENTURE.seaCharts = { SR: [15, 6], SC: [32, 8], CP: [47, 7], FM: [57, 8], SW: [72, 7], DD: [82, 9] };
  for (const r in ADVENTURE.seaCharts) { const c = ADVENTURE.seaCharts[r], n = REGION_NAME[r].replace(/ coast$/, ''); X('sailing', c[0], r === 'SR' ? `Chart the ${n} coast: find its ${c[1]} sea marks for a coastal map that halves sailing time there` : `Chart the ${n} coast`); }
  ADVENTURE.seaWork = [
    [8, 'Ferrying passengers between the Southreach coves (pay and a tip, more if you play them a shanty)'],
    [50, 'Sea fishing: trawl from your boat with a drift net for deep-water fish'],
    [58, 'Sea-fog navigation: steer by compass and star (Astronomy) when the fog rolls in'],
    [65, 'Sea monsters: sea serpents and kraken-spawn attack boats in open water'],
    [75, 'Trade convoys: escort merchant ships between ports (Merchanting)'],
    [90, 'The Leviathan hunt (capstone)'],
  ];
  for (const [l, t] of ADVENTURE.seaWork) X('sailing', l, t);
  mob('kraken_spawn', 'Kraken spawn', 70, 0, 95, 12, 'SC', [['coins', 50, 250, .7], ['tide_horror_ink', 1, 1, .3], ['raw_lobster', 1, 3, .5]], 'A young kraken, already big enough to grab a rowboat.', { sea: 1 });
  mob('sea_serpent', 'Sea serpent', 84, 0, 120, 15, 'FM', [['wyrm_bones', 1, 1, 1], ['coins', 80, 350, .7], ['deepscale', 1, 1, .1], ['raw_swordfish', 1, 2, .5]], 'It coils round the hull and squeezes.', { sea: 1 });
  mob('leviathan', 'The Leviathan', 150, 0, 600, 35, 'DD', [['leviathan_bone', 2, 4, 1], ['coins', 3000, 8000, 1], ['deep_chest', 1, 2, 1], ['leviathan_scale', 1, 1, .2]], 'The great beast of the deep sea. Whole fleets have gone down to it.', { sea: 1, boss: 1, respawn: 900, twist: 'fought from a galleon or deepship: harpoon it from the deck, repair the hull between dives' });
  for (const id of ['kraken_spawn', 'sea_serpent', 'leviathan']) delete MOBS[id].slayer; // (sea creatures, not slayer ones)
  D('leviathan_scale', 'Leviathan scale', ['hide', '#2a3a4a', '#1a2030'], 40000, 'A scale as big as a door. Laid on a hull, nothing in the sea can hole it.');
  D('captains_tricorn', "Captain's tricorn", ['hat', '#2a2a3a'], 2500, 'A proper captain\'s hat. Crews row harder for you: your boat is a touch faster while you wear it.', { equip: { slot: 'head', def: 6, req: { sailing: 60 } }, col: '#2a2a3a', sailSpeed: 1.1 });
  D('storm_oilskin', 'Storm oilskin', ['body', '#e8c040'], 3000, 'A tarred yellow sea-coat. Storms at sea do not soak your pack or blow out your lantern.', { equip: { slot: 'body', def: 8, req: { sailing: 45 } }, col: '#e8c040' });
  R({ id: 'sail_captains_tricorn', station: 'drydock', skill: 'sailing', lvl: 60, xp: 200, in: [['leather', 3], ['silk_cloth', 1], ['gold_bar', 1]], out: ['captains_tricorn', 1], ticks: 4, tool: 'needle', verb: 'stitch' });
  R({ id: 'sail_storm_oilskin', station: 'drydock', skill: 'sailing', lvl: 45, xp: 150, in: [['sailcloth', 3], ['tallow', 4]], out: ['storm_oilskin', 1], ticks: 4, tool: 'needle', verb: 'tar and stitch' });

  // ======================================================================================== DIVING
  Object.assign(DIVES, {
    rockpool: { name: 'Rock pools', lvl: 5, xp: 15, base: .55, region: 'SR', desc: 'Warm pools left by the tide, full of crabs and shells.', loot: [['oyster', 1, 1, 25], ['seaweed', 1, 2, 35], ['sea_glass', 1, 1, 25], ['raw_shrimp', 1, 2, 15]] },
    harbour: { name: 'Harbour bed', lvl: 9, xp: 18, base: .5, region: 'SR', desc: 'Silt and lost things under the moored boats.', loot: [['coins', 2, 15, 30], ['oyster', 1, 1, 25], ['nails', 3, 10, 20], ['sea_glass', 1, 1, 15], ['iron_key', 1, 1, 2], ['casket', 1, 1, 1]] },
    lagoonwreck: { name: 'Lagoon wreck', lvl: 22, xp: 28, base: .46, region: 'SR', desc: 'A little trading boat on the lagoon floor, half buried in white sand.', loot: [['oyster', 1, 1, 30], ['sponge', 1, 1, 20], ['coins', 10, 40, 25], ['sunken_chest', 1, 1, 6], ['sea_silk', 1, 1, 6]] },
    kelpbeds: { name: 'Saltcliff kelp beds', lvl: 38, xp: 44, base: .42, region: 'SC', desc: 'A cold green forest roped to the cliffs.', loot: [['seaweed', 2, 4, 25], ['oyster', 1, 2, 30], ['sea_silk', 1, 1, 15], ['coral', 1, 1, 15], ['sunken_chest', 1, 1, 6]] },
    saltwrecks: { name: 'Saltcliff wrecks', lvl: 52, xp: 60, base: .38, helmet: 1, region: 'SC', desc: 'The rocks off Saltcliff have sunk a hundred ships.', loot: [['sunken_chest', 1, 1, 25], ['coins', 30, 120, 25], ['ships_bell', 1, 1, 1], ['sea_chart_scrap', 1, 1, 15], ['steel_bar', 1, 1, 12], ['oyster', 1, 2, 22]] },
    icehole: { name: 'Frostmere ice hole', lvl: 65, xp: 78, base: .34, region: 'FM', twist: 'a dive under the ice: lose sight of the hole and you have to find it again before your breath runs out', desc: 'A hole cut in the ice, black water below.', loot: [['frost_pearl', 1, 1, 18], ['oyster', 1, 2, 30], ['tidesteel_ore', 1, 1, 12], ['sea_glass', 1, 2, 20], ['find_icetomb', 1, 1, 6]] },
    ventfield: { name: 'Ember vent field', lvl: 70, xp: 85, base: .32, helmet: 1, region: 'CP', twist: 'warm water: you can stay down twice as long, but the vents scald if you linger by them', desc: 'Hot water shimmering up from cracks in the sea floor off Cinderpeak.', loot: [['cinder_scale', 1, 1, 6], ['vent_pearl', 1, 1, 14], ['emberite_ore', 1, 1, 18], ['coral', 1, 2, 30], ['sunken_chest', 1, 1, 12]] },
    greatreef: { name: 'The great reef', lvl: 75, xp: 92, base: .3, helmet: 1, region: 'SW', desc: 'Miles of coral under the glassy sea off Starfall.', loot: [['coral', 2, 3, 35], ['black_pearl', 1, 1, 5], ['oyster', 2, 3, 25], ['reef_star', 1, 1, 15], ['sunken_chest', 1, 1, 15]] },
    craterlake: { name: 'Crater lake', lvl: 80, xp: 100, base: .28, helmet: 1, region: 'SW', twist: 'the water is so clear you can dive at night by starlight, and starfall glass lies on the bottom', desc: 'A lake in a meteor crater, deep and impossibly clear.', loot: [['starmetal_ore', 1, 1, 18], ['beetle_glass', 1, 1, 10], ['crystal_shard', 1, 2, 30], ['star_geode', 1, 1, 6], ['oyster', 1, 2, 30]] },
    deepgates: { name: 'Drowned Deep gates', lvl: 85, xp: 112, base: .26, helmet: 1, region: 'DD', desc: 'The sea wall of the sunken kingdom, its gates long since burst.', loot: [['drowned_coin', 2, 8, 35], ['deep_chest', 1, 1, 15], ['black_pearl', 1, 1, 8], ['aetherite_ore', 1, 1, 10], ['find_palace', 1, 1, 10], ['sea_silk', 1, 2, 22]] },
    palace: { name: 'The sunken palace', lvl: 92, xp: 130, base: .24, helmet: 1, region: 'DD', desc: 'Throne rooms full of fish, and the dark below them.', loot: [['deep_chest', 1, 1, 25], ['drowned_coin', 5, 15, 30], ['black_pearl', 1, 1, 10], ['uncut_heartgem', 1, 1, 1], ['find_palace', 1, 1, 15], ['glow_gland', 1, 1, 4]] },
  });
  D('frost_pearl', 'Frost pearl', ['pearl', '#cfe8f4'], 450, 'A pearl from the Frostmere, cold enough to fog your breath. A gem cutter can polish it; set in a ring it slows a burning.');
  D('sea_silk', 'Sea silk', ['silk', '#c8a868'], 140, 'Golden threads spun by pen shells on the sea floor. Weavers make cloth of it that does not rot in salt water.');
  D('vent_pearl', 'Vent pearl', ['pearl', '#e8804a'], 380, 'A warm orange pearl grown by a vent. It glows a little in the dark.');
  D('reef_star', 'Reef star', ['coral', '#f0a040'], 160, 'A dried sea star. Ground into a draught, it helps a wound close; sailors hang one for luck.');
  D('star_geode', 'Star geode', ['stone', '#3a3a6a'], 700, 'A dull stone that rattles. Crack it with a chisel for what grew inside when the star fell.', { open: 'Crack' });
  D('deep_chest', 'Drowned chest', ['chest', '#2a5a5a'], 300, 'A chest from the drowned kingdom, sealed tight. Open it to see what was lost.', { open: 'Open' });
  Object.assign(LOOT, {
    star_geode: [['crystal_shard', 2, 4, 40], ['uncut_starstone', 1, 1, 25], ['uncut_voidstone', 1, 1, 10], ['starmetal_ore', 1, 2, 25]],
    deep_chest: [['coins', 500, 1500, 40], ['drowned_coin', 10, 25, 25], ['black_pearl', 1, 1, 10], ['aetherite_bar', 1, 1, 8], ['uncut_heartgem', 1, 1, 2], ['frost_pearl', 1, 1, 10], ['drowned_signet', 1, 1, .3]],
  });
  X('diving', 20, 'Dive with a lantern: lit dives turn up more chests');

  // ======================================================================================== SPELUNKING
  // cave systems for the mainland: their own table, as the old CAVES are laid out by the world builder
  ADVENTURE.caves = {
    smugglers: { name: "Smugglers' Hole", region: 'SR', obs: [['Sea-cave crawl', 5, 10], ['Barrel-stack climb', 7, 12], ['Tide-pool wade', 9, 14]], lap: 40, twist: 'a smuggler\'s stash appears somewhere new each loop' },
    sinkholes: { name: 'Mistfen sinkholes', region: 'SR', dark: 1, obs: [['Root ladder', 12, 18], ['Mud slide', 15, 20], ['Peat-cut squeeze', 17, 24]], lap: 60, twist: 'bog gas: an open flame here goes off with a bang; take a glass-shielded lantern' },
    workings: { name: 'Larkford old workings', region: 'SR', dark: 1, obs: [['Collapsed adit', 28, 30], ['Ladder shaft', 32, 36], ['Flooded gallery', 36, 42]], lap: 100, twist: 'an abandoned mine: rotten props give way under a heavy pack, so carry less and the shaft holds' },
    seacaves: { name: 'Saltcliff sea caves', region: 'SC', dark: 1, obs: [['Blowhole climb', 50, 56], ['Tide-flooded passage', 53, 62], ['Gull-ledge traverse', 57, 64]], lap: 160, twist: 'the tide fills them twice a day: get out in time or swim for it (Diving)' },
    lavatubes: { name: 'Cinderpeak lava tubes', region: 'CP', dark: 0, obs: [['Crust crawl', 60, 70], ['Lava-fall ledge', 63, 76], ['Glass-floor run', 67, 80]], lap: 210, twist: 'lit by the lava itself, but hot: carry frost candles, or you lose 1 hp every few steps' },
    icecaves: { name: 'Frostmere ice caves', region: 'FM', dark: 1, obs: [['Ice chimney', 70, 84], ['Frozen sump', 73, 90], ['Icicle gallery', 77, 94]], lap: 260, twist: 'a candle melts the walls: use a cold light (fireflies, glow gland) or the roof drips and drops icicles' },
    crystal: { name: 'Crystal caverns', region: 'SW', dark: 0, obs: [['Prism squeeze', 80, 100], ['Resonating bridge', 83, 108], ['Shard-forest crawl', 87, 114]], lap: 320, twist: 'the crystals ring when you touch them: hum the right note (Performance) and the hidden passage opens' },
    roots: { name: "The Deep's roots", region: 'DD', dark: 1, obs: [['Drowned stair', 90, 120], ['Air-pocket chain', 93, 128], ['The Heart\'s threshold', 96, 140]], lap: 400, twist: 'the capstone: dark, flooded and alive; the passages move a little between visits' },
  };
  for (const k in ADVENTURE.caves) { const c = ADVENTURE.caves[k]; X('spelunking', c.obs[0][1], `${c.name} (${c.region})`); c.obs.slice(1).forEach(([n, l]) => X('spelunking', l, `${c.name}: ${n.toLowerCase()}`)); }
  if (NODES.cavecrystal) Object.assign(NODES.cavecrystal.kinds, {
    dripstone: { name: 'Dripstone', lvl: 3, xp: 8, base: .5, deplete: .2, respawn: 50, region: 'SR', desc: 'Cave stone grown drop by drop.', loot: [['limestone', 1, 1, 80], ['cave_pearl', 1, 1, 20]] },
    flowstone: { name: 'Flowstone', lvl: 33, xp: 30, base: .4, deplete: .2, respawn: 90, region: 'SR', desc: 'Stone poured down the wall like frozen wax, with old ore seams showing through.', loot: [['limestone', 1, 1, 55], ['iron_ore', 1, 1, 25], ['cave_pearl', 1, 1, 15], ['uncut_sapphire', 1, 1, 5]] },
    seageode: { name: 'Sea-cave geode', lvl: 50, xp: 48, base: .34, deplete: .2, respawn: 120, region: 'SC', desc: 'A hollow rock, lined with blue crystal.', loot: [['crystal_shard', 1, 2, 60], ['cave_pearl', 1, 2, 30], ['uncut_sapphire', 1, 1, 10]] },
    lavaglass: { name: 'Lava glass', lvl: 60, xp: 58, base: .32, deplete: .2, respawn: 130, region: 'CP', desc: 'Black glass where lava cooled too fast.', loot: [['lava_glass', 1, 1, 80], ['uncut_firegarnet', 1, 1, 6], ['emberite_ore', 1, 1, 14]] },
    rimecrystal: { name: 'Rime crystal', lvl: 70, xp: 68, base: .3, deplete: .2, respawn: 140, region: 'FM', desc: 'Crystals of ice that never melt.', loot: [['rime_crystal', 1, 1, 80], ['frost_pearl', 1, 1, 5], ['tidesteel_ore', 1, 1, 15]] },
    stargeode: { name: 'Star-crystal cluster', lvl: 80, xp: 80, base: .28, deplete: .2, respawn: 160, region: 'SW', desc: 'Crystal that hums a single note.', loot: [['crystal_shard', 2, 3, 50], ['star_geode', 1, 1, 30], ['uncut_voidstone', 1, 1, 5], ['starmetal_ore', 1, 1, 15]] },
    heartroot: { name: 'Heartroot', lvl: 90, xp: 95, base: .25, deplete: .2, respawn: 200, region: 'DD', desc: 'Stone roots that glow with a slow pulse, like a heartbeat.', loot: [['heartroot_stone', 1, 1, 70], ['uncut_heartgem', 1, 1, 3], ['aetherite_ore', 1, 1, 27]] },
  });
  D('cave_pearl', 'Cave pearl', ['pearl', '#e8e0c8'], 40, 'A round white stone grown in a cave puddle. Masons polish them into inlay; a few make a lucky charm for cavers.');
  D('lava_glass', 'Lava glass', ['glass', '#2a2030'], 120, 'Black volcanic glass. Glassblowers melt it into smoked lenses; it holds the sharpest edge of anything for a knife.');
  D('rime_crystal', 'Rime crystal', ['gem', '#bfe8ff', 1], 200, 'A crystal of ice that never melts. Keeps food fresh in a larder, and a brew cold in a cask.');
  D('heartroot_stone', 'Heartroot stone', ['stone', '#5ad0e8'], 600, 'It beats. Slowly. Builders set it in a hearth that never goes out.');
  X('spelunking', 3, 'Chip dripstone for limestone and cave pearls (SR)');
  X('spelunking', 33, 'Chip flowstone for limestone, iron ore and the odd sapphire (SR)');
  for (const [k, l] of [['seageode', 50], ['lavaglass', 60], ['rimecrystal', 70], ['stargeode', 80], ['heartroot', 90]]) X('spelunking', l + 2, `Chip ${NODES.cavecrystal ? NODES.cavecrystal.kinds[k].name.toLowerCase() : k}`);
  D('caving_helmet', "Caver's helmet", ['helm', '#c8a040'], 800, 'A leather helmet with a candle-lantern on the brow. Hands free for climbing, and it counts as a light.', { equip: { slot: 'head', def: 3, req: { spelunking: 25 } }, col: '#c8a040', light: 1 });
  R({ id: 'spel_caving_helmet', station: 'workbench', skill: 'spelunking', lvl: 25, xp: 80, in: [['leather_cowl', 1], ['candle_lantern', 1], ['bronze_wire', 1]], out: ['caving_helmet', 1], ticks: 4, verb: 'fit' });

  // ======================================================================================== ARCHAEOLOGY
  // more dig sites (worked and cleaned like the old ones: the finds bench cleans any of them). Their relics go to
  // each region's own collection (ADVENTURE.collections), not to Antiquarian Fenn's island collection.
  const DG = {
    shellmidden: [{ name: 'Shell midden', lvl: 6, xp: 17, base: .4, respawn: 10, find: 'Shelly find', col: '#e8dcc8', region: 'SR' },
      [['shell_bead', 'Shell bead', ['gem', '#f0e8d8', 1], 22], ['fish_hook_bone', 'Bone fish-hook', ['fang', '#e8dcc8'], 26], ['net_weight', 'Clay net-weight', ['stone', '#a87a5a'], 18], ['carved_whistle', 'Carved bone whistle', ['panpipe', '#e8dcc8'], 40]]],
    bogpath: [{ name: 'Bog-path timbers', lvl: 22, xp: 30, base: .32, respawn: 14, find: 'Peaty find', col: '#4a3a2a', region: 'SR' },
      [['bog_butter', 'Bog butter', ['butter', '#c8b060'], 70], ['wooden_idol', 'Wooden idol', ['bust', '#5a4030'], 90], ['peat_sandal', 'Leather sandal', ['boots', '#6a4a2a'], 60], ['bog_sword', 'Bent bronze sword', ['sword', '#8a6a3a'], 110]]],
    ruins: [{ name: 'Larkford ruins', lvl: 30, xp: 38, base: .29, respawn: 16, find: 'Rubble find', col: '#9a9080', region: 'SR' },
      [['mosaic_tile', 'Mosaic tile', ['block', '#3a8ab0'], 120], ['lark_seal', 'Larkford town seal', ['coins', '#b87a3d'], 140], ['guild_token', 'Guild token', ['coins', '#8a8a9a'], 110], ['oil_lamp', 'Clay oil lamp', ['pot', '#b8703a'], 130]]],
    oldquay: [{ name: 'Port Varrow old quay', lvl: 45, xp: 56, base: .24, respawn: 20, find: 'Silted find', col: '#6a8a8a', region: 'SC' },
      [['customs_stamp', 'Customs stamp', ['rune_tablet', '#8a5a3a'], 240], ['amphora', 'Wine amphora', ['vase', '#c86a3a'], 260], ['anchor_charm', 'Anchor charm', ['amulet', '#5a5a6a'], 220], ['tally_stick', 'Tally stick', ['shaft', '#a8733a'], 200]]],
    undercroft: [{ name: 'Abbey undercroft', lvl: 52, xp: 64, base: .22, respawn: 22, find: 'Dusty find', col: '#c8c0a8', region: 'SC' },
      [['psalter_clasp', 'Psalter clasp', ['key', '#e8b923'], 300], ['reliquary_box', 'Little reliquary', ['casket', '#c9a23a'], 360], ['abbot_ring', "Abbot's ring", ['ring', '#c9a23a'], 320], ['bell_clapper', 'Bell clapper', ['ore', '#8a6a3a'], 280]]],
    temple: [{ name: 'Cinderpeak buried temple', lvl: 60, xp: 74, base: .2, respawn: 25, find: 'Ash-caked find', col: '#5a4a40', region: 'CP' },
      [['ember_censer', 'Ember censer', ['lantern', '#c84a20'], 420], ['fire_mask', 'Priest\'s fire mask', ['helm', '#c84a20'], 480], ['obsidian_mirror', 'Obsidian mirror', ['pane', '#2a2030'], 450], ['ash_tablet', 'Ash tablet', ['rune_tablet', '#7a6a60'], 400]]],
    icetomb: [{ name: 'Frostmere ice-tomb', lvl: 68, xp: 84, base: .19, respawn: 28, find: 'Frozen find', col: '#bfe0f0', region: 'FM' },
      [['jarl_war_horn', "Jarl's war horn", ['fang', '#e8dcc8'], 560], ['frozen_shield_boss', 'Shield boss', ['shield', '#8b8f99'], 520], ['rune_stave', 'Carved rune-stave', ['shaft', '#6a4a2a'], 500], ['ice_crown', 'Circlet of ice-silver', ['circlet', '#cfe8f4'], 620]]],
    craterCity: [{ name: 'Starfall crater city', lvl: 75, xp: 94, base: .17, respawn: 32, find: 'Glass-fused find', col: '#8fe0d0', region: 'SW' },
      [['crater_astrolabe', 'Crater-city astrolabe', ['gear', '#c9a23a'], 700], ['glass_scroll', 'Glass scroll', ['scroll', '#8fe0d0'], 680], ['meteor_idol', 'Meteor idol', ['bust', '#3a3a5a'], 740], ['skyward_coin', 'Skyward coin', ['coins', '#c8d0ff'], 640]]],
    firstobs: [{ name: 'Observatory of the First Watchers', lvl: 83, xp: 106, base: .15, respawn: 36, find: 'Star-dusted find', col: '#3a3a6a', region: 'SW' },
      [['brass_planisphere', 'Brass planisphere', ['orrery', '#c9a23a'], 900], ['lens_fragment', 'Great-lens fragment', ['lens', '#c8e8f0'], 850], ['watcher_log', "Watcher's logbook", ['book', '#3a3a6a'], 820], ['star_pin', 'Star brooch', ['amulet', '#c8d0ff'], 880]]],
    palace: [{ name: "Sunken palace vaults", lvl: 90, xp: 120, base: .13, respawn: 40, find: 'Coral-crusted find', col: '#2a5a5a', region: 'DD' },
      [['coral_throne_leg', 'Coral throne leg', ['coral', '#e86a5a'], 1200], ['drowned_sceptre', 'Drowned sceptre', ['oak_staff', '#7aa8a0'], 1400], ['tide_mosaic', 'Tide mosaic', ['block', '#2a6a8a'], 1100], ['royal_seal', 'Royal seal of the Deep', ['rune_tablet', '#7aa8a0'], 1300]]],
    firsthearth: [{ name: 'The First Hearth', lvl: 96, xp: 140, base: .12, respawn: 50, find: 'Ember-warm find', col: '#ff7a30', region: 'DD' },
      [['first_ember', 'The first ember', ['ember_rune', '#ff7a30'], 3000], ['hearth_stone', 'Hearthstone of the first settlers', ['stone', '#c84a20'], 2600], ['settler_map', "First settlers' map", ['scroll', '#c9a23a'], 2400], ['ember_key', 'Key of the Hollow', ['key', '#ff7a30'], 2800]]],
  };
  ADVENTURE.collections = {};
  for (const k in DG) {
    const [S, rel] = DG[k]; DIGS[k] = S; RELICS[k] = rel.map(r => r.slice(0, 4));
    D('find_' + k, S.find, ['find_midden', S.col], 2, 'Something old, caked in dirt. Clean it at a finds bench to see what it is.');
    for (const [id, name, icon, v] of rel) D(id, name, icon, v, `An old ${name.toLowerCase()}, from the ${S.name.toLowerCase()}. The ${S.region} museum would like it for its collection.`);
    ADVENTURE.collections[k] = { region: S.region, pieces: rel.map(r => r[0]) };
  }
  // relics with a second life, our own twist: a few still work
  Object.assign(ITEMS.carved_whistle, { desc: 'A little bone whistle from the shell midden. It still plays: a hunter blowing it calls birds to the net.' });
  Object.assign(ITEMS.jarl_war_horn, { desc: 'An old war horn from the ice-tomb. A bard can still play it, and creatures that hear it flee.' });
  Object.assign(ITEMS.ember_censer, { desc: 'A censer from the buried temple. Light it at an altar: prayers drain slower for a while.' });
  Object.assign(ITEMS.first_ember, { desc: 'A coal that has burned since the first settlers came. It cannot be put out. Every fire lit from it burns twice as long.' });
  // finishing a region's collection gives a trinket with a small perk
  [['shellmidden', 'tidewalker_charm', "Tidewalker's charm", 'Faster walking on sand and shallows.'], ['bogpath', 'bog_wanderer_charm', "Bog-wanderer's charm", 'Mud and bog do not slow you.'],
   ['ruins', 'larkford_medal', 'Larkford medal', 'Larkford traders give you better prices.'], ['oldquay', 'harbour_seal', 'Harbourmaster\'s seal', 'Mooring and dock fees waived; faster cargo runs.'],
   ['undercroft', 'abbey_rosary', 'Abbey rosary', 'Bones you bury give a little more Prayer xp.'], ['temple', 'cinder_idol', 'Cinder idol', 'Fires you light burn longer.'],
   ['icetomb', 'jarl_brooch', "Jarl's brooch", 'The cold of the Frostmere does not hurt you.'], ['craterCity', 'skyward_charm', 'Skyward charm', 'Constellations chart faster.'],
   ['firstobs', 'watcher_lens', "Watcher's lens", 'See hidden dig spots glint from further off.'], ['palace', 'tide_signet', 'Tide signet', 'Hold your breath longer under water.'],
   ['firsthearth', 'hollow_heart', 'Heart of the Hollow', 'The capstone: every skill\'s little glowing ember motes come twice as often.']]
    .forEach(([k, id, n, perk]) => {
      D(id, n, ['trinket', DIGS[k].col], 500 + DIGS[k].lvl * 50, `Given for completing the ${DIGS[k].name.toLowerCase()} collection. ${perk}`, { equip: { slot: 'trinket', def: 1 }, perk });
      ADVENTURE.collections[k].reward = id;
      X('archaeology', DIGS[k].lvl, `${DIGS[k].name}: collection reward, ${/^Heart of/.test(n) ? 'the ' + n : an(nameCase(n))} (${DIGS[k].region})`); // the guide's one line for the site
    });
  D('dig_brush', "Archaeologist's brush kit", ['chisel', '#c8a860'], 300, 'Soft brushes and fine picks. Cleaning a find with it gives more xp, and a fragile find never breaks.');
  R({ id: 'arch_dig_brush', station: 'workbench', skill: 'archaeology', lvl: 35, xp: 60, in: [['plank', 1], ['badger_fur', 1], ['steel_bar', 1]], out: ['dig_brush', 1], ticks: 4, verb: 'make' });

  // ======================================================================================== BEASTCRAFT
  // companions that help you (farm animals are Husbandry's). Each helps one skill in its own way.
  const BC = {
    hedgehog: [{ name: 'Hedgehog', lvl: 5, egg: 'hoglet', mins: 1, xp: 60, job: 'snuffles out an extra berry or nut while you forage', region: 'SR' }, 'Hoglet', ['egg', '#8a6a4a'], 60],
    lanternmoth: [{ name: 'Lantern moth', lvl: 16, egg: 'lantern_moth_cocoon', mins: 2, xp: 130, job: 'glows round your head in dark caves, so you need no candle', fly: true, region: 'SR' }, 'Lantern moth cocoon', ['egg', '#e8f080'], 250],
    packgoat: [{ name: 'Pack goat', lvl: 36, egg: 'goat_kid', mins: 3, xp: 320, job: 'carries one load of trade goods for you, so your pack stays free', region: 'SC' }, 'Goat kid', ['egg', '#d8d0c0'], 1200],
    heron: [{ name: 'Marsh heron', lvl: 46, egg: 'heron_egg', mins: 4, xp: 480, job: 'stands in the shallows and spears a fish for you now and then', fly: true, region: 'SR' }, 'Heron egg', ['egg', '#c8d8d8'], 1600],
    salamander: [{ name: 'Ember salamander', lvl: 60, egg: 'salamander_egg', mins: 6, xp: 900, job: 'keeps your fires and furnaces hot: a bar now and then smelts with no coal', region: 'CP' }, 'Salamander egg', ['egg', '#e8501a'], 3000],
    snowfox: [{ name: 'Snow fox', lvl: 68, egg: 'snow_fox_kit', mins: 6, xp: 1100, job: 'sniffs out prey: your traps catch a little sooner', region: 'FM' }, 'Snow fox kit', ['egg', '#f0f0f4'], 4000],
    glassbeetle: [{ name: 'Glass beetle', lvl: 76, egg: 'glass_beetle_grub', mins: 8, xp: 1400, job: 'polishes your glasswork: now and then a blown piece comes out flawless for extra xp', region: 'SW' }, 'Glass beetle grub', ['egg', '#8fe0d0'], 6000],
    starmoth: [{ name: 'Star moth', lvl: 85, egg: 'star_moth_cocoon', mins: 10, xp: 1900, job: 'flies up into the night and brings back star notes while you observe', fly: true, region: 'SW' }, 'Star moth chrysalis', ['egg', '#d8d0ff'], 9000],
    deepeel: [{ name: 'Deep eel', lvl: 92, egg: 'deep_eel_elver', mins: 12, xp: 2600, job: 'swims beside you under water, lighting the way and sharing its air: you stay down far longer', region: 'DD' }, 'Deep eel elver', ['egg', '#3a6a8a'], 15000],
  };
  for (const id in BC) {
    const [B, eggName, icon, v] = BC[id]; BEASTS[id] = B;
    D(B.egg, eggName, icon, v, `Raise it in a nest box. It grows into ${an(B.name.toLowerCase())}, which ${B.job}. Needs Beastcraft level ${B.lvl}.`);
    D('call_' + id, B.name, icon, 0);
    RECIPES.push({ id: 'call_' + id, station: 'kennel', skill: 'beastcraft', lvl: B.lvl, xp: 0, in: [], out: ['call_' + id, 1], btn: 'Call', hide: true,
      can: () => !!beasts()[id] && P.flags.pet !== id,
      needsText: () => !beasts()[id] ? '<span class="no">Not raised yet</span>' : P.flags.pet === id ? 'With you now' : grown(id) ? `Grown. It ${B.job}.` : `Young (fed ${beasts()[id].f} of ${GROWN}). It ${B.job}.`,
      run: () => { if (!beasts()[id]) return; UI.closeModal(); P.flags.pet = id; G.pet = null; Sfx.play('blip'); msg(`You call your ${petName(id)}. It comes to you.`, 'dim'); } });
  }
  // a few treats that do more than feed: our own twist on raising companions
  D('beast_treat', 'Beast treat', ['cake', '#a87a4a'], 30, 'Oats, honey and dried meat. A companion fed one works twice as hard for a few minutes.');
  D('bond_bell', 'Bond bell', ['trinket', '#c9a23a'], 1500, 'A little bell on a ribbon. Ring it and your companion comes to you from anywhere, even from the kennel.', { equip: { slot: 'trinket', def: 0, req: { beastcraft: 30 } } });
  R({ id: 'beast_treat', station: 'range', skill: 'beastcraft', lvl: 12, xp: 15, in: [['barley', 1], ['honeycomb', 1], ['raw_beef', 1]], out: ['beast_treat', 3], ticks: 3, verb: 'bake' });
  R({ id: 'beast_bond_bell', station: 'anvil', skill: 'beastcraft', lvl: 30, xp: 90, in: [['gold_bar', 1], ['silk_cloth', 1]], out: ['bond_bell', 1], ticks: 4, verb: 'cast' });
  X('beastcraft', 25, 'Keep two companions and swap them with a whistle');

  // ======================================================================================== PERFORMANCE
  // more instruments, put together at a luthier's bench (Performance) from other skills' work
  const IN = [
    ['tin_whistle', 'Tin whistle', 5, 1.15, 40, 'square', ['bronze_bar', '#d5d5e0'], 'A little whistle of rolled tin. Birds answer it.'],
    ['mist_pipes', 'Mist pipes', 22, 1.6, 300, 'sawtooth', ['panpipe', '#6a8a6a'], 'Mistfen bagpipes of reed and eel skin. Heard through fog, they draw a crowd from twice as far.'],
    ['squeezebox', 'Squeezebox', 38, 2.0, 900, 'square', ['musicbox', '#a8333a'], 'A sailor\'s bellows-box of keys. Played at sea, the crew rows harder.'],
    ['ember_drum', 'Ember drum', 55, 2.6, 2600, 'triangle', ['musicbox', '#c84a20'], 'A drum of salamander hide on an ember-oak shell. Its beat keeps a forge fire hot.'],
    ['tidesteel_horn', 'Tidesteel horn', 65, 2.9, 4500, 'sawtooth', ['fang', '#4a8ab0'], 'A long horn of tidesteel. Blown on the Frostmere, the ice answers in a long echo.'],
    ['starwood_flute', 'Starwood flute', 75, 3.2, 7000, 'sine', ['shaft', '#c8d0ff'], 'A flute of pale starwood. On a clear night, its notes seem to hang in the air.'],
    ['crystal_harp', 'Crystal harp', 85, 3.6, 12000, 'sine', ['harp', '#d8f0ff'], 'A harp strung across a crystal frame. The caverns sing along.'],
    ['singing_shell', 'Singing shell', 93, 4.0, 20000, 'sine', ['coral', '#5ad0e8'], 'A great shell from the Deep. Played, it sounds like the whole sea, and the drowned dead stop to listen.'],
  ];
  for (const [id, n, l, m, v, wave, icon, d] of IN) {
    INSTR.push([id, n, l, m, v, wave]);
    D(id, n, icon, v, `${d} You need Performance level ${l} to play it well.`);
    if (typeof INSTRUMENTS !== 'undefined') INSTRUMENTS.add(id);
  }
  station('luthier', "Luthier's bench", 'A bench of clamps, tuning forks and half-strung instruments.', "Luthier's bench - what would you like to put together?");
  const LU = (id, l, xp, ins) => R({ id: 'perf_' + id, station: 'luthier', skill: 'performance', lvl: l, xp, in: ins, out: [id, 1], ticks: 5, verb: 'put together' });
  LU('tin_whistle', 5, 20, [['bronze_bar', 1]]);
  LU('mist_pipes', 22, 70, [['reeds', 6], ['fen_eel_skin', 1], ['linen_thread', 2]]);
  LU('squeezebox', 38, 130, [['oak_plank', 2], ['leather', 2], ['spring', 2], ['bronze_wire', 2]]);
  LU('ember_drum', 55, 220, [['emberoak_plank', 2], ['salamander_hide', 1], ['rope', 1]]);
  LU('tidesteel_horn', 65, 300, [['tidesteel_bar', 2], ['frost_pearl', 1]]);
  LU('starwood_flute', 75, 380, [['starwood_logs', 1], ['silver_bar', 1]]);
  LU('crystal_harp', 85, 480, [['harp_frame', 1], ['crystal_shard', 6], ['silk_strings', 8], ['rime_crystal', 1]]);
  LU('singing_shell', 93, 650, [['glow_gland', 1], ['black_pearl', 1], ['coral', 4]]);
  TUNES.push([70, 'a frost-song of the Frostmere'], [80, 'the Starfall Nocturne'], [90, 'the Lay of the Drowned Kingdom'], [97, 'the Song of the First Hearth']);
  // songs that do something besides earn tips: learnt at levels, played on any instrument
  ADVENTURE.songs = [
    [3, 'Hearth song', 'fires you sit by burn twice as long'], [12, 'Rowing shanty', 'your boat sails a little faster while you play'],
    [26, 'Harvest reel', 'patches you play beside grow a touch quicker'], [35, 'Lullaby', 'a companion that hears it is fed as if you had fed it'],
    [48, 'Mist-calling', 'fog rolls in for a while, and thieves love fog'], [58, 'Anvil song', 'smithing in time with it gives a little more xp'],
    [68, 'Ember chant', 'hot places like Cinderpeak hurt you less'], [78, 'Star hymn', 'the night sky clears for Astronomy'],
    [88, 'Tide song', 'you hold your breath longer under water'], [95, 'Song of Waking', 'the drowned dead lay down their arms while it plays (the capstone)'],
  ];
  for (const [l, n, e] of ADVENTURE.songs) X('performance', l, `${n}: ${e}`);
  X('performance', 50, "The Bards' College in Port Varrow, and the bigger crowds of the port");
  X('performance', 60, 'Write a song of your own: a crowd remembers it and tips more next time');

  // ======================================================================================== MERCHANTING
  // trading posts round the mainland, with goods carried between pairs of them. Twist: many goods have a catch
  // (they spoil, they are fragile, they are contraband), so a run is a little more than walking.
  const PST = { mistfen: 'the Mistfen trading post, at the eel-catchers\' landing', highland: 'the Highland Quarry trading post', varrow: 'the Port Varrow trading post, on the long quay', ironhold: 'the Ironhold trading post, by the mine gate', cinderpeak: 'the Cinderpeak trading post, in the ash market', frostmere: 'the Frostmere trading post, in the jarl\'s hall', starfall: 'the Starfall trading post, at the crater rim', deepgate: 'the Deepgate trading post, in a sunken hall full of air' };
  Object.assign(POSTS, PST);
  const GD = [
    [5, 'mistfen', ['eel_pies', 'Eel pies', 'a basket of eel pies'], 'highland', ['slate_shingles', 'Slate shingles', 'a stack of slate shingles'], 50, 72, 35, { eel_pies: { spoils: 20 } }],
    [15, 'mistfen', ['myrtle_bundles', 'Bog myrtle bundles', 'a bundle of bog myrtle'], 'highland', ['quarry_lime', 'Quarry lime', 'a sack of quarry lime'], 140, 200, 70, {}],
    [26, 'varrow', ['salt_cod', 'Salt cod barrels', 'a barrel of salt cod'], 'ironhold', ['forged_hinges', 'Forged hinges', 'a crate of forged hinges'], 330, 440, 125, {}],
    [38, 'varrow', ['spiced_rum', 'Spiced rum casks', 'a cask of spiced rum'], 'ironhold', ['miners_lamps', "Miners' lamps", "a crate of miners' lamps"], 650, 840, 200, { spiced_rum: { contraband: 1 } }],
    [52, 'varrow', ['harbour_charts', 'Harbour charts', 'a case of harbour charts'], 'cinderpeak', ['obsidian_blades', 'Obsidian blades', 'a crate of obsidian blades'], 1300, 1650, 320, { obsidian_blades: { fragile: 1 } }],
    [64, 'cinderpeak', ['ember_coal_sacks', 'Ember coal', 'a sack of ember coal'], 'frostmere', ['frost_furs', 'Frost furs', 'a bale of frost furs'], 2200, 2800, 450, { ember_coal_sacks: { warm: 1 } }],
    [72, 'frostmere', ['ice_mead', 'Ice-cellar mead', 'a cask of ice-cellar mead'], 'starfall', ['meteor_glass', 'Meteor glass', 'a crate of meteor glass'], 3200, 4000, 560, { ice_mead: { spoils: 30 }, meteor_glass: { fragile: 1 } }],
    [82, 'starfall', ['star_silk_bolts', 'Star-silk bolts', 'a bolt of star-silk'], 'deepgate', ['pearl_strings', 'Pearl strings', 'a box of pearl strings'], 4800, 5900, 720, {}],
    [90, 'deepgate', ['drowned_silver', 'Drowned silver', 'a chest of drowned silver'], 'varrow', ['charter_seals', 'Charter seals', 'a case of charter seals'], 7000, 8600, 900, { drowned_silver: { cursed: 1 } }],
  ];
  const CATCH = { spoils: m => `They spoil: sell within ${m} minutes or they fetch half.`, contraband: () => 'Contraband: a guard who sees it takes it, but it sells for half as much again.', fragile: () => 'Fragile: running, or being hit, may break a load.', warm: () => 'Warm to carry: on the Frostmere it keeps you from the cold.', cursed: () => 'Cursed: while you carry it, the drowned dead follow you.' };
  for (const [l, a, [aid, an1, aone], b, [bid, bn, bone], cost, price, xp, extra] of GD) {
    for (const [id, name, one, from, to] of [[aid, an1, aone, a, b], [bid, bn, bone, b, a]]) {
      const ex = extra[id] || {}, k = Object.keys(ex)[0], note = k ? ' ' + CATCH[k](ex[k]) : '';
      D(id, name, ['cargo', from === a ? '#a8733a' : '#8a6a9a'], cost, `Trade goods from ${PST[from].split(',')[0].replace(/^the /, '')}. They sell for more at ${PST[to].split(',')[0]}.${note}`, ex);
      ITEMS[id].one = one;
      GOOD[id] = { lvl: l, from, to, cost, price, xp, name };
      LOAD[id] = one;
      R({ id: 'buy_' + id, station: 'trade_' + from, skill: 'merchanting', lvl: l, xp: 0, in: [['coins', cost]], out: [id, 1], btn: 'Buy',
        can: () => lvl('merchanting') >= l && invCount('coins') >= cost && invFree() > 0,
        run: () => { if (lvl('merchanting') < l) { msg(`You need a Merchanting level of ${l} to deal in ${name.toLowerCase()}.`); return; }
          if (invCount('coins') < cost) { msg('You cannot afford that.'); return; } if (!invFree()) { msg('You have no room to carry any more.'); return; }
          removeItem('coins', cost); addItem(id); Sfx.play('coin'); msg(`You buy ${one} for ${cost} coins. Sell it at ${PST[to]}.`, 'dim'); } });
    }
  }
  X('merchanting', 3, 'Haggling: every trading post pays a little more for each level');
  X('merchanting', 30, 'Bills of trade: a lifted bill (Thieving) buys one load free');
  X('merchanting', 60, "The Merchants' Exchange, Port Varrow: prices rise and fall with what other traders carry");
  X('merchanting', 70, 'Caravans: send loads overland without carrying them (they may be raided)');
  X('merchanting', 80, 'Sea convoys: ship loads by sea in your own galleon or deepship (Sailing)');
  X('merchanting', 90, 'The Grand Charter: your own trading house, with a cut of every post');

  // ======================================================================================== MASTERY CLOAKS
  // 99 in a skill: its mastery cloak (bought from its teacher later). Each has a small perk of its own.
  [['agility', 'Agility', '#6a8a8a', 'You never fail an obstacle, and you can run for ever on any course.'],
   ['thieving', 'Thieving', '#3a2a4a', 'Once a day, a stall restocks itself the moment you empty it.'],
   ['hunter', 'Hunter', '#6a7a3a', 'Your traps can never be stolen from, and one in ten catches two.'],
   ['slayer', 'Slayer', '#3a3a44', 'Rub the cloak to learn how many of your task are left, and where.'],
   ['sailing', 'Sailing', '#3b78c2', 'Once a day, a fair wind: sail anywhere you have charted in a moment.'],
   ['diving', 'Diving', '#2a6a8a', 'Breathe under water for as long as you like, in any water.'],
   ['spelunking', 'Spelunking', '#8a7a5a', 'It glows: you never need a light underground.'],
   ['archaeology', 'Archaeology', '#a8834a', 'A find never breaks while you clean it, and you see dig spots from afar.'],
   ['beastcraft', 'Beastcraft', '#c8b890', 'Two companions can follow you at once.'],
   ['performance', 'Performance', '#c9a23a', 'A crowd follows you from town to town, tipping as it goes.'],
   ['merchanting', 'Merchanting', '#c9965a', 'Sell trade goods at any post, not only the one that wants them, at full price.']]
    .forEach(([s, n, col, perk]) => {
      D(s + '_cape', n + ' mastery cloak', ['cloak', col], 99000, `The cloak of a master of ${n}. ${perk}`, { equip: { slot: 'cape', atk: 2, str: 2, def: 4 }, col, mastery: s, perk });
      X(s, 99, n + ' mastery cloak');
    });
}
