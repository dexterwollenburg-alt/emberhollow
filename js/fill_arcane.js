'use strict';
// Emberhollow - skill fill-out, group E (arcane): Magic, Prayer, Runecrafting, Warding, Astronomy, 1 to 99.
// Definitions only: nothing here is placed in the world or stocked in an island shop. Higher content waits for the
// mainland; `region` says where it belongs (SR Southreach, SC Saltcliff, CP Cinderpeak, FM Frostmere, SW Starfall, DD Deep).
// Rule (user): Magic is attack spells, debuffs and utility only. Travel, recalls and transmutes are Prayer's.
// Rule (user): our own game, not a RuneScape copy: every tier gets a twist tied to our world.
{
  const XU = (s, lv, text) => (XUNLOCK[s] = XUNLOCK[s] || []).push([lv, text]);
  const D = (id, name, icon, v, extra) => { if (!ITEMS[id]) def(id, name, icon, v, extra); };

  // ============================== RUNES (Runecrafting owns the altars) ==============================
  // id, name, colour, value, RC level, xp per essence, levels per extra rune, region, altar, the altar's quirk
  const NEW_RUNES = [
    ['bind', 'Bind', '#8a6ad8', 30, 27, 8, 55, 'SR', 'the Knotted Stone, on the Southreach downs', 'Its sign is a knot; binding there ties the essence so tight it never chips.'],
    ['wild', 'Wild', '#c84a8a', 28, 35, 8.5, 74, 'SR', 'a drifting altar in the Mistfen', 'The Mistfen altar wanders: it is never in the same reedbed two days running.'],
    ['grove', 'Grove', '#4a9a3a', 60, 44, 9, 91, 'SC', 'a ring of living oaks in the Saltcliff pinewood', 'The grove altar is a living tree. Bind there in spring and it sometimes drops a seed.'],
    ['way', 'Way', '#d8c890', 80, 54, 9.5, 95, 'SC', 'the milestone altar on the old Varrow road', 'Way runes are the ink of Scribing\'s travel scrolls and of the Prayer recalls\' shrines; Magic never carries you.'],
    ['soul', 'Soul', '#d8e8f0', 95, 65, 10.5, 98, 'FM', 'a shrine sunk in the Frostmere ice', 'The ice altar takes a bone with every load: bring bones or it will not wake.'],
    ['star', 'Star', '#f0e08a', 130, 77, 17, 97, 'SW', 'the fallen star in Starfall Waste', 'The star altar only answers at night, and binds a little more under a charted sky.'],
    ['deep', 'Deep', '#2a7a8a', 170, 90, 25, 99, 'DD', 'a drowned altar on the floor of the Deep', 'Reached only by diving: hold your breath, bind, and swim.'],
  ];
  for (const [k, n, c, v, l, xp, step, region, where, quirk] of NEW_RUNES) {
    D(k + '_rune', n + ' rune', ['rune', c], v, { stack: true, region, desc: `A small stone carved with the ${n.toLowerCase()} sign. Used for casting spells.` });
    if (!RUNES.some(r => r[0] === k)) RUNES.push([k, n, c, v]);
    // definitions only: RC_AT is left alone, so world.js places none of these altars yet
    if (!RC[k]) RC[k] = { k, lvl: l, xp, step, rune: k + '_rune', name: n, col: c, region, where, quirk };
  }
  // circlets for the new altars (bound gold circlets; the existing Bind-circlet hook reads CIRCLETS at run time)
  [['bind', 27, 45], ['wild', 35, 50], ['grove', 44, 55], ['way', 54, 62], ['soul', 65, 70], ['star', 77, 85], ['deep', 90, 100]].forEach(([k, l, xp]) => {
    if (CIRCLETS.some(c => c[0] === k)) return;
    CIRCLETS.push([k, 'gold', l, xp]);
    const R = RC[k], base = ITEMS.gold_circlet;
    D(k + '_circlet', R.name + ' circlet', ['circlet', base.icon[1], R.col], base.value + 40 + l * 4, { equip: Object.assign({}, base.equip), rcCirclet: k,
      desc: `A gold circlet bound with the ${R.name.toLowerCase()} sign. Wear it while you bind ${R.name.toLowerCase()} runes and the altar now and then gives you one more.` });
  });
  // the rune bench: rune-chalk for Warding, a spirit lantern for the caves, and the two great staves
  D('rune_chalk', 'Rune-chalk', ['dust', '#c8b8f0'], 12, { stack: true, desc: 'Chalk ground with a gale rune. Wards drawn with it hold far stronger lights. Wardens buy it by the box.' });
  D('spirit_lantern', 'Spirit lantern', ['lantern', '#b080e0'], 160, { desc: 'A lantern with a spirit rune burning inside instead of oil. It never gutters underground, and restless lights shy from it.' });
  D('star_lens_staff', 'Star-lens staff', ['gale_staff', '#f0e08a'], 9000, { equip: { slot: 'weapon', atk: 6, str: 4, mag: 22, req: { magic: 80 } }, staff: true, col: '#f0e08a',
    desc: 'A starwood staff crowned with a ground star lens. The Tempest spells can only be aimed through it.' });
  D('tideheart_staff', 'Tideheart staff', ['gale_staff', '#2a7a8a'], 24000, { equip: { slot: 'weapon', atk: 7, str: 5, mag: 28, req: { magic: 90 } }, staff: true, rune: 'tide_rune', col: '#2a7a8a',
    desc: 'Heartwood around a heartgem, bound at the drowned altar. It beats like a slow tide, and you never run out of tide runes while you hold it.' });
  RECIPES.push(
    { id: 'rc_rune_chalk', station: 'runebench', skill: 'runecraft', lvl: 3, xp: 6, in: [['chalk', 3], ['gale_rune', 1]], out: ['rune_chalk', 3], ticks: 2, verb: 'grind' },
    { id: 'rc_spirit_lantern', station: 'runebench', skill: 'runecraft', lvl: 18, xp: 40, in: [['lantern', 1], ['spirit_rune', 10]], out: ['spirit_lantern', 1], ticks: 4, verb: 'kindle' },
    { id: 'rc_star_lens_staff', station: 'runebench', skill: 'runecraft', lvl: 78, xp: 260, in: [['starwood_staff', 1], ['star_lens', 1], ['star_rune', 40]], out: ['star_lens_staff', 1], ticks: 5, verb: 'charge' },
    { id: 'rc_tideheart_staff', station: 'runebench', skill: 'runecraft', lvl: 92, xp: 420, in: [['heartwood_staff', 1], ['heartgem', 1], ['deep_rune', 40], ['tide_rune', 200]], out: ['tideheart_staff', 1], ticks: 5, verb: 'charge' });
  XU('runecraft', 27, "Bind circlets (a gold circlet and an altar's rune)");
  XU('runecraft', 99, 'Runecrafting mastery cloak');

  // ============================== MAGIC ==============================
  // Combat tiers (pick it and attacking casts it). Each element's tier carries a twist in its desc for when it is wired:
  // gale pushes, tide soaks fire away, stone slows, ember burns.
  const T = (id, name, lvl, xp, max, runes, col, desc) => ({ id, name, lvl, xp, max, runes, col, desc });
  const COMBAT = [
    T('gale_burst', 'Gale Burst', 45, 28.5, 13, [['wild_rune', 1], ['gale_rune', 3]], '#e8f6ff', 'A burst of wind. Knocks a light foe back a step.'),
    T('tide_burst', 'Tide Burst', 50, 31.5, 14, [['wild_rune', 1], ['tide_rune', 3], ['gale_rune', 3]], '#4a9af0', 'Douses fire: ember creatures take extra.'),
    T('stone_burst', 'Stone Burst', 55, 34.5, 15, [['wild_rune', 1], ['stone_rune', 4], ['gale_rune', 3]], '#b8905a', 'Gravel clings to the foe and slows it.'),
    T('ember_burst', 'Ember Burst', 59, 37.5, 16, [['wild_rune', 1], ['ember_rune', 5], ['gale_rune', 4]], '#ff7a30', 'Leaves the foe smouldering for a few hits.'),
    T('gale_storm', 'Gale Storm', 62, 40, 17, [['soul_rune', 1], ['gale_rune', 5]], '#e8f6ff', 'A howling squall. Stronger on open ground and at sea.'),
    T('tide_storm', 'Tide Storm', 66, 42.5, 18, [['soul_rune', 1], ['tide_rune', 6], ['gale_rune', 5]], '#4a9af0', 'Rain falls round the foe: frost creatures freeze for a moment.'),
    T('stone_storm', 'Stone Storm', 70, 45, 19, [['soul_rune', 1], ['stone_rune', 7], ['gale_rune', 5]], '#b8905a', 'Hail of stone. Chips a little off the foe\'s defence.'),
    T('ember_storm', 'Ember Storm', 74, 47.5, 20, [['soul_rune', 1], ['ember_rune', 7], ['gale_rune', 6]], '#ff7a30', 'Ash and cinders. Burns longer in Cinderpeak.'),
    T('gale_tempest', 'Gale Tempest', 81, 75, 21, [['star_rune', 1], ['deep_rune', 1], ['gale_rune', 7]], '#e8f6ff', 'Needs the Star-lens staff. Starlight rides the wind.'),
    T('tide_tempest', 'Tide Tempest', 85, 80, 22, [['star_rune', 1], ['deep_rune', 1], ['tide_rune', 10], ['gale_rune', 7]], '#4a9af0', 'Needs the Star-lens staff. The sea of the Deep answers.'),
    T('stone_tempest', 'Stone Tempest', 89, 85, 23, [['star_rune', 1], ['deep_rune', 1], ['stone_rune', 10], ['gale_rune', 7]], '#b8905a', 'Needs the Star-lens staff. Meteor-stone falls on the foe.'),
    T('ember_tempest', 'Ember Tempest', 94, 90, 24, [['star_rune', 1], ['deep_rune', 2], ['ember_rune', 10], ['gale_rune', 7]], '#ff7a30', 'Needs the Star-lens staff. The mountain\'s heart breaks open.'),
  ].map(s => Object.assign(s, { needStaff: /tempest/.test(s.id) ? 'star_lens_staff' : undefined }));
  // Debuffs, utility and enchantments: max is null, so clickSpell ignores them and autocast never picks them; the Magic
  // tab shows their desc. Their effects wait for a hook (see `effect`).
  const U = (id, name, lvl, xp, kind, runes, col, desc, effect) => ({ id, name, lvl, xp, max: null, kind, runes, col, desc, effect });
  const OTHER = [
    U('mistveil', 'Mistveil', 3, 13, 'debuff', [['spirit_rune', 1], ['tide_rune', 2], ['gale_rune', 1]], '#c8d8e0', 'Wraps a foe in mist: its aim drops by a twentieth for a minute. In the Mistfen it lasts twice as long.', { stat: 'acc', amt: -.05, secs: 60 }),
    U('wisp_light', 'Wisp-light', 6, 9, 'utility', [['spirit_rune', 1], ['ember_rune', 1]], '#fff0a0', 'A little light that floats after you in the dark for five minutes. Restless lights mistake it for one of their own and drift closer.', { light: 300 }),
    U('kindle', 'Kindle', 11, 14, 'utility', [['spirit_rune', 1], ['ember_rune', 2]], '#ff9a40', 'Lights a log where it lies, no tinderbox. Gives a little Firemaking xp as well.', { firemaking: true }),
    U('rustbite', 'Rustbite', 16, 18, 'debuff', [['spirit_rune', 1], ['tide_rune', 2], ['stone_rune', 2]], '#a8603a', 'Rust creeps over a foe\'s armour: its defence drops by a twentieth. Foes in iron or steel lose twice that.', { stat: 'def', amt: -.05, secs: 60 }),
    U('dowse', 'Dowse', 21, 22, 'utility', [['spirit_rune', 1], ['stone_rune', 3]], '#c8a060', 'A forked twig of light points to the nearest dig spot or cave mouth. Archaeologists and cave-divers swear by it.', { point: ['digspot', 'cave'] }),
    U('rootbind', 'Rootbind', 25, 30, 'debuff', [['bind_rune', 1], ['stone_rune', 2], ['tide_rune', 2]], '#6a9a3a', 'Roots hold a foe where it stands for five seconds. It can still hit you if you are next to it.', { bind: 5 }),
    U('still_water', 'Still Water', 27, 28, 'utility', [['bind_rune', 1], ['tide_rune', 4]], '#6ab8f0', 'Calms a fishing spot: it will not move for five minutes, and the fish bite a little better.', { fishing: true }),
    U('glassbreath', 'Glassbreath', 33, 34, 'utility', [['bind_rune', 1], ['gale_rune', 4]], '#d8f0f8', 'A cold breath sets molten glass at once: your next glassblowing batch takes no cooling time.', { glassblowing: true }),
    U('lure_light', 'Lure-light', 39, 40, 'utility', [['wild_rune', 1], ['spirit_rune', 2]], '#f0d870', 'Hangs a soft glow over your traps: creatures wander into them faster for ten minutes.', { hunter: true }),
    U('forgeheart', 'Forgeheart', 43, 53, 'utility', [['grove_rune', 1], ['ember_rune', 4]], '#ff6a2a', 'Melts an ore in your hand into a bar, with full Smithing xp. Ember ores take no coal.', { superheat: true }),
    U('ember_brand', 'Ember Brand', 48, 48, 'debuff', [['wild_rune', 1], ['ember_rune', 4]], '#ff5a2a', 'Brands a foe: it burns for 1 damage every few seconds, and frost creatures twice as much.', { burn: 1 }),
    U('sounding', 'Sounding', 52, 55, 'utility', [['way_rune', 1], ['tide_rune', 5]], '#3a8ac0', 'A bubble of air sits round your head: your next dive lasts half again as long.', { diving: true }),
    U('thornbind', 'Thornbind', 58, 60, 'debuff', [['bind_rune', 2], ['grove_rune', 1]], '#3a7a2a', 'Thorned roots hold a foe for ten seconds and prick it each time it struggles.', { bind: 10 }),
    U('charge_orb', 'Charge Orb', 62, 66, 'utility', [['way_rune', 1], ['storm_rune', 3]], '#8a8ae8', 'Fills a glass orb with a caught storm, ready for an orb staff at the rune bench.', { orb: true }),
    U('starfall_mark', 'Starfall Mark', 64, 64, 'debuff', [['soul_rune', 1], ['way_rune', 1]], '#f0e08a', 'A star burns on the foe\'s brow: arrows and bolts hit it a tenth harder.', { stat: 'rngTaken', amt: .1, secs: 60 }),
    U('frostlock', 'Frostlock', 71, 72, 'debuff', [['soul_rune', 1], ['bind_rune', 2], ['tide_rune', 6]], '#bfe8ff', 'Ice locks a foe in place for fifteen seconds. Ember creatures shrug it off.', { bind: 15 }),
    U('hollow_hex', 'Hollow Hex', 76, 76, 'debuff', [['soul_rune', 2], ['wild_rune', 2]], '#8a6aa8', 'Hollows out a foe\'s ward against spells: its magic defence drops by a tenth.', { stat: 'mdef', amt: -.1, secs: 60 }),
    U('lantern_deep', 'Lantern of the Deep', 82, 82, 'utility', [['star_rune', 1], ['tide_rune', 8]], '#7ae8c8', 'A cold green light that burns under water. The trench fish follow it.', { light: 600, underwater: true }),
    U('deep_ward', 'Deep Ward', 90, 95, 'utility', [['deep_rune', 2], ['soul_rune', 2]], '#2a7a8a', 'Wards you against the crushing dark of the Deep: magic hits on you are softened by a quarter for a minute.', { mwardTaken: -.25, secs: 60 }),
    U('eclipse', 'Eclipse', 97, 110, 'debuff', [['star_rune', 2], ['deep_rune', 2], ['soul_rune', 2]], '#3a2a5a', 'Puts out a foe\'s light: its attack, strength and defence drop by a tenth while it stands in your shadow.', { stat: 'all', amt: -.1, secs: 45 }),
  ];
  // enchanting jewellery: one spell per gem, each charm our own
  const ENCH = [
    ['jade', 7, 17.5, [['spirit_rune', 1], ['tide_rune', 2]], '#5ab87a', 'Greenwood: a jade piece now and then gives an extra log.'],
    ['opal', 15, 24, [['spirit_rune', 2], ['gale_rune', 3]], '#e8e0f0', 'Mistglass: an opal piece shows restless lights through walls and fog.'],
    ['sapphire', 24, 30, [['bind_rune', 1], ['tide_rune', 3]], '#3b5fe0', 'Tidecall: a sapphire piece now and then hooks a second fish.'],
    ['emerald', 31, 37, [['bind_rune', 1], ['gale_rune', 4]], '#3ab85a', 'Thornguard: an emerald piece pricks whoever hits you.'],
    ['topaz', 38, 44, [['bind_rune', 1], ['ember_rune', 5]], '#e8a83a', 'Hearthglow: food you cook with a topaz piece on burns less.'],
    ['ruby', 46, 52, [['bind_rune', 1], ['ember_rune', 6]], '#d8203a', 'Emberblood: a ruby piece warms you, healing a point each time you fall below a third of your health.'],
    ['diamond', 56, 62, [['bind_rune', 1], ['stone_rune', 8]], '#e8f0f8', 'Clearstone: a diamond piece now and then turns up a gem while mining.'],
    ['starstone', 68, 75, [['bind_rune', 1], ['way_rune', 1], ['tide_rune', 10]], '#f0e08a', 'Starseeker: a starstone piece charts constellations faster.'],
    ['firegarnet', 74, 82, [['bind_rune', 2], ['ember_rune', 15]], '#c8382a', 'Forgeward: a firegarnet piece shields you from Cinderpeak\'s heat and the forge\'s.'],
    ['voidstone', 84, 95, [['bind_rune', 2], ['star_rune', 1], ['stone_rune', 15]], '#3a2a5a', 'Hollowing: a voidstone piece keeps one item out of every trip\'s weight.'],
    ['heartgem', 93, 110, [['bind_rune', 2], ['deep_rune', 1], ['tide_rune', 20]], '#e04a7a', 'Heartbeat: a heartgem piece wakes you once, with a little health, instead of falling.'],
  ].map(([g, l, xp, runes, col, what]) => U('enchant_' + g, 'Enchant ' + g, l, xp, 'enchant', runes, col, `Enchants a ${g} ring, necklace, bracelet or amulet. ${what}`, { gem: g }));
  for (const sp of [...COMBAT, ...OTHER, ...ENCH]) if (!SPELL_BY[sp.id]) { SPELLS.push(sp); SPELL_BY[sp.id] = sp; }
  SPELLS.sort((a, b) => a.lvl - b.lvl);
  XU('magic', 99, 'Magic mastery cloak');

  // ============================== PRAYER ==============================
  // Bones: bury anywhere, offer at an altar for twice the xp. Each new bone has its own twist (for when it is wired).
  D('boar_bones', 'Boar bones', ['bones', 'big'], 60, { bury: 22, region: 'SR', desc: 'Thick, tusked bones from a highland boar. Grind them and the dust feeds a hungry crop.' });
  D('salamander_bones', 'Salamander bones', ['bones'], 160, { bury: 40, region: 'CP', desc: 'Light bones that stay warm for days. Offered at an altar they sometimes leave an ember rune in the ash.' });
  D('elk_antlers', 'Frost-elk antlers', ['antler_charm'], 320, { bury: 62, region: 'FM', desc: 'A rack of frost-elk antlers, rimed even in summer. Lay them to rest, or grind them into antler meal.' });
  D('wyrm_bones', 'Wyrm bones', ['bones', 'big'], 900, { bury: 110, region: 'DD', desc: 'Long, sea-worn bones from a wyrm of the Deep. They hum when held to the ear.' });
  RECIPES.push(
    { id: 'grind_boar_bones', station: 'mix', skill: 'prayer', lvl: 20, xp: 4, in: [['boar_bones', 1]], out: ['bone_dust', 4], ticks: 2, tool: 'pestle', verb: 'grind' },
    { id: 'grind_salamander_bones', station: 'mix', skill: 'prayer', lvl: 40, xp: 7, in: [['salamander_bones', 1]], out: ['bone_dust', 6], ticks: 2, tool: 'pestle', verb: 'grind' },
    { id: 'grind_elk_antlers', station: 'mix', skill: 'prayer', lvl: 55, xp: 10, in: [['elk_antlers', 1]], out: ['bone_dust', 8], ticks: 2, tool: 'pestle', verb: 'grind' },
    { id: 'grind_wyrm_bones', station: 'mix', skill: 'prayer', lvl: 80, xp: 16, in: [['wyrm_bones', 1]], out: ['bone_dust', 12], ticks: 2, tool: 'pestle', verb: 'grind' });
  XU('prayer', 20, 'Boar bones: bury or offer them'); XU('prayer', 40, 'Salamander bones: bury or offer them'); XU('prayer', 55, 'Frost-elk antlers: bury or offer them'); XU('prayer', 80, 'Wyrm bones: bury or offer them');
  // prayers that already work: they use the stats pray() knows (atk/str/def/rng), so they go straight into PRAYERS
  [['swift_strength', 'Swift Strength', 46, 'str', .18, 12], ['swift_aim', 'Swift Aim', 49, 'rng', .18, 12], ['swift_guard', 'Swift Guard', 51, 'def', .2, 12]]
    .forEach(([id, name, lvl, stat, amt, every]) => { if (PRAYER_BY[id]) return; const p = { id, name, lvl, stat, amt, drain: 1 / every }; PRAYERS.push(p); PRAYER_BY[id] = p; });
  PRAYERS.sort((a, b) => a.lvl - b.lvl);
  // prayers that need a hook before they do anything. Kept OUT of PRAYERS so the Prayer tab never shows a toggle that
  // drains points and does nothing. `stat` names the effect each needs; `drain` is points per tick while on.
  const L = (id, name, lvl, stat, amt, every, desc) => ({ id, name, lvl, stat, amt, drain: every ? 1 / every : 0, desc });
  window.PRAYERS_LATER = [
    L('lantern_blessing', 'Lantern Blessing', 12, 'light', 1, 90, 'A soft glow round you underground. Spelunkers see the next passage sooner.'),
    L('light_pack', 'Light Pack', 24, 'weight', .5, 60, 'Your pack weighs half as much while it is on.'),
    L('tidebreath', 'Tidebreath', 33, 'breath', .25, 30, 'Your breath lasts a quarter longer under water.'),
    L('ward_magic', 'Ward from Magic', 37, 'protect_mag', .6, 10, 'Spells hit you for six tenths less. A ward, not a wall: a little still gets through.'),
    L('second_wind', 'Second Wind', 39, 'run', 1, 40, 'Run energy comes back twice as fast.'),
    L('ward_missiles', 'Ward from Missiles', 40, 'protect_rng', .6, 10, 'Arrows, bolts and thrown things hit you for six tenths less.'),
    L('ward_melee', 'Ward from Melee', 43, 'protect_mel', .6, 10, 'Close blows hit you for six tenths less, and the foe is pushed back a step now and then.'),
    L('harvest_blessing', 'Harvest Blessing', 47, 'farming', .1, 60, 'Blesses the soil you pick from: a tenth more crops, herbs and fruit.'),
    L('swift_mind', 'Swift Mind', 52, 'mag', .18, 12, '+18% Magic.'),
    L('hearthkeep', 'Hearthkeep', 55, 'keep', 1, 20, 'If you fall, you keep one more item.'),
    L('wardsong', 'Wardsong', 57, 'wardsave', .25, 30, 'A quarter of your wards are not used up when you banish a light.'),
    L('emberheart', 'Emberheart', 60, 'thorns', .1, 12, 'Fire answers every blow: whoever hits you takes a tenth of it back as burns.'),
    L('frost_vigil', 'Frost Vigil', 63, 'cold', 1, 30, 'The Frostmere cold cannot touch you.'),
    L('battle_hymn', 'Battle Hymn', 70, 'hymn_melee', .2, 6, '+20% Attack, +23% Strength and +15% Defence.'),
    L('eagle_hymn', 'Eagle Hymn', 74, 'hymn_rng', .2, 6, '+20% Ranged accuracy, +23% ranged damage and +15% Defence.'),
    L('owl_hymn', 'Owl Hymn', 77, 'hymn_mag', .25, 6, '+25% Magic and +15% Defence. Spells cost one fewer gale rune.'),
    L('starlit_grace', 'Starlit Grace', 80, 'nightdrain', .5, 0, 'Under a night sky your other prayers drain half as fast. Uses no points.'),
    L('soulsong', 'Soulsong', 85, 'leech', .1, 8, 'Each hit you land heals you a tenth of it, and gives back a sliver of prayer.'),
    L('second_life', 'Second Life', 92, 'revive', .25, 8, 'The first time you would fall, you rise again with a quarter of your health, and the prayer ends.'),
  ];
  // recalls: a prayer that carries you to a town's shrine, for points (no runes), with a level gate each
  window.RECALLS = [
    { id: 'recall_emberhollow', name: 'Hearth Recall', lvl: 0, pp: 4, xp: 12, to: 'Emberhollow chapel', region: 'EH' },
    { id: 'recall_larkford', name: 'Larkford Recall', lvl: 18, pp: 6, xp: 24, to: 'Larkford shrine', region: 'SR' },
    { id: 'recall_varrow', name: 'Port Varrow Recall', lvl: 45, pp: 10, xp: 48, to: 'Port Varrow abbey', region: 'SC' },
    { id: 'recall_slayer', name: 'Slayer Guild Recall', lvl: 50, pp: 10, xp: 52, to: 'the Slayer Guild', region: 'SC' },
    { id: 'recall_bank', name: 'Coffer Recall', lvl: 55, pp: 8, xp: 33, to: 'the nearest bank', region: 'any' },
    { id: 'recall_cinderpeak', name: 'Cinderpeak Recall', lvl: 60, pp: 12, xp: 64, to: 'the Cinderpeak fire shrine', region: 'CP' },
    { id: 'recall_frostmere', name: 'Frostmere Recall', lvl: 66, pp: 12, xp: 70, to: "the Wardens' Keep chapel", region: 'FM' },
    { id: 'recall_starfall', name: 'Starfall Recall', lvl: 72, pp: 14, xp: 78, to: 'the Starwatch', region: 'SW' },
    { id: 'recall_deep', name: 'Deep Recall', lvl: 88, pp: 18, xp: 96, to: 'the drowned chapel', needs: 'Diving 70', region: 'DD' },
  ];
  for (const p of PRAYERS_LATER) XU('prayer', p.lvl, p.name);
  for (const r of RECALLS) if (r.lvl > 0) XU('prayer', r.lvl, `${r.name} (to ${r.to}${r.needs ? '; needs ' + r.needs : ''})`);
  XU('prayer', 99, 'Prayer mastery cloak');

  // ============================== WARDING ==============================
  // [id, name, level, xp, inputs, colour, ward strength]; the banish code reads WARDS and ITEMS[id].ward at run time
  [['bone_ward', 'Bone ward', 6, 14, [['bones', 1], ['chalk', 1]], '#ece2c6', 1],
   ['barrow_ward', 'Barrow ward', 33, 40, [['bones', 2], ['rune_chalk', 1], ['tallow_candle', 1]], '#c8b890', 3],
   ['marsh_ward', 'Marsh ward', 18, 24, [['sea_salt', 1], ['rune_chalk', 1], ['paper', 1]], '#8ab89a', 2],
   ['silver_ward', 'Silver ward', 44, 55, [['silver_bar', 1], ['rune_chalk', 2]], '#d8dde6', 4],
   ['ash_ward', 'Ash ward', 55, 75, [['cinder_scale', 1], ['rune_chalk', 2], ['ember_rune', 5]], '#7a6a6a', 6],
   ['rime_ward', 'Rime ward', 65, 92, [['frost_pearl', 1], ['rune_chalk', 2], ['soul_rune', 2]], '#bfe8ff', 7],
   ['moonsilver_ward', 'Moonsilver ward', 70, 100, [['moonsilver_bar', 1], ['rune_chalk', 3], ['way_rune', 2]], '#c8d8f0', 7],
   ['star_ward', 'Star ward', 75, 115, [['starstone', 1], ['star_rune', 3], ['rune_chalk', 3]], '#f0e08a', 8],
   ['drowned_ward', 'Drowned ward', 85, 140, [['black_pearl', 1], ['deep_rune', 2], ['rune_chalk', 3]], '#2a7a8a', 9],
   ['heart_ward', 'Heart ward', 92, 175, [['heartgem', 1], ['aetherite_bar', 1], ['deep_rune', 5]], '#e04a7a', 10]]
    .forEach(([id, name, l, xp, ins, col, tier]) => {
      if (WARDS.some(w => w[0] === id)) return;
      WARDS.push([id, name, l, xp, ins, col]);
      D(id, name, ['ward', col], 6 + l * 3, { ward: tier, desc: `A ${name.toLowerCase()}. Hold it up to banish a restless light of its strength or less.` });
      RECIPES.push({ id: 'ward_' + id, station: 'wardtable', skill: 'warding', lvl: l, xp, in: ins, out: [id, 1], ticks: 3, verb: 'draw' });
    });
  // new lights and spirits: [level, ward strength, xp, name, region, twist]. Definitions only, none placed.
  Object.assign(WISPS, {
    marsh: [18, 2, 36, 'Marsh light', 'SR', 'Leads walkers into the Mistfen bog; banished, it sometimes leaves a wild rune.'],
    barrow: [30, 3, 52, 'Barrow light', 'SR', 'Hangs over the burial barrows and snuffs out your candle; it fades if you put your light away.'],
    ash: [55, 6, 105, 'Ash wraith', 'CP', 'Rises from cooling lava; it scatters if you pour water on its ash.'],
    frost: [65, 7, 130, 'Frost spirit', 'FM', 'Freezes the ground round it; walk the ice slowly or slip.'],
    star: [75, 8, 165, 'Star shade', 'SW', 'Only shows when its constellation is up; banished, it drops star notes.'],
    drowned: [85, 9, 215, 'Drowned soul', 'DD', 'Banished under water, while your breath lasts.'],
    lich: [95, 10, 320, 'Lich-light', 'DD', 'The Lich of the Deep\'s own flame, at the heart of the drowned kingdom. It takes three wards to put out.'],
  });
  XU('warding', 60, "Wardens' Keep (Frostmere): Warding guild, better tables and a ward shop");
  XU('warding', 99, 'Warding mastery cloak');

  // ============================== ASTRONOMY ==============================
  // [key, name, level, skill its light lifts]; observing picks from STARS at run time
  [['sickle', 'The Sickle', 4, 'farming'], ['lyre', 'The Lyre', 12, 'performance'], ['moth', 'The Lantern Moth', 20, 'mycology'], ['ship', 'The Long Ship', 28, 'sailing'],
   ['mortar', 'The Mortar', 36, 'herblore'], ['hound', 'The Hound', 44, 'slayer'], ['lampbearer', 'The Lamp-bearer', 52, 'spelunking'], ['elk', 'The White Elk', 60, 'warding'],
   ['pick', 'The Pick', 64, 'mining'], ['wheel', 'The Great Wheel', 70, 'runecraft'], ['bell', 'The Drowned Bell', 76, 'diving'], ['loom', 'The Loom', 82, 'weaving'],
   ['wyrm', 'The Wyrm', 88, 'defence'], ['hearthmother', 'The Hearth-mother', 93, 'prayer']]
    .forEach(s => { if (!STARS.some(x => x[0] === s[0])) STARS.push(s); });
  STARS.sort((a, b) => a[2] - b[2]);
  D('tide_table', 'Tide table', ['scroll', '#3b78c2'], 120, { desc: 'When the sea comes in and goes out, worked from the moons. Sailors pay well; divers stay down longer with one.' });
  D('moon_almanac', 'Moon almanac', ['map', '#c8c8a0'], 260, { desc: 'Which moon to plant under. Farmers swear their crops grow faster by it.' });
  D('comet_chart', 'Comet chart', ['map', '#8ab8e8'], 600, { desc: 'The path of a comet across a year. Scribes bind them into atlases.' });
  D('meteor_map', 'Meteor map', ['map', '#f0a040'], 1400, { desc: 'Where the falling stars came down last night. Take it to Starfall Waste and dig where it says: starmetal lies there.' });
  D('conjunction_chart', 'Great Conjunction chart', ['map', '#f0e08a'], 8000, { desc: 'Every constellation in one sky. Once in a lifetime; the Starwatch keeps a copy.' });
  RECIPES.push(
    { id: 'astro_tide_table', station: 'stardesk', skill: 'astronomy', lvl: 15, xp: 40, in: [['star_notes', 3], ['paper', 1], ['ink', 1]], out: ['tide_table', 1], ticks: 4, verb: 'work out' },
    { id: 'astro_moon_almanac', station: 'stardesk', skill: 'astronomy', lvl: 30, xp: 70, in: [['star_notes', 4], ['paper', 2], ['ink', 1]], out: ['moon_almanac', 1], ticks: 4, verb: 'write' },
    { id: 'astro_comet_chart', station: 'stardesk', skill: 'astronomy', lvl: 62, xp: 140, in: [['star_chart', 2], ['star_notes', 4], ['ink', 2]], out: ['comet_chart', 1], ticks: 5, verb: 'draw' },
    { id: 'astro_meteor_map', station: 'stardesk', skill: 'astronomy', lvl: 80, xp: 210, in: [['star_chart', 2], ['star_notes', 6], ['ink', 2]], out: ['meteor_map', 1], ticks: 5, verb: 'draw' },
    { id: 'astro_conjunction', station: 'stardesk', skill: 'astronomy', lvl: 95, xp: 600, in: [['comet_chart', 2], ['star_chart', 8], ['star_lens', 1], ['ink', 4]], out: ['conjunction_chart', 1], ticks: 6, verb: 'chart' });
  XU('astronomy', 70, 'The Starwatch (Starfall Waste): the great telescope and an astronomers\' guild');
  XU('astronomy', 80, 'Meteor tracking: meteor maps lead to starmetal in the craters');
  XU('astronomy', 99, 'Astronomy mastery cloak');

  // ============================== MASTERY CLOAKS (bought from each teacher later) ==============================
  [['magic', 'Magic', '#5a3a8a', 'Embroidered with all four elements. Spells cost one gale rune fewer while you wear it.'],
   ['prayer', 'Prayer', '#e8e0c8', 'White and gold, warm as a chapel. Prayer points drain a little slower while you wear it.'],
   ['runecraft', 'Runecrafting', '#b080e0', 'Stitched with every rune sign. Now and then an altar binds one essence twice.'],
   ['warding', 'Warding', '#b8a0e8', 'Grey as a ghost, hemmed with salt. Restless lights keep their distance from it.'],
   ['astronomy', 'Astronomy', '#1a2a5a', 'Night-blue and sewn with every constellation. You can chart the stars by day as well.']]
    .forEach(([s, n, col, perk]) => D(s + '_cape', n + ' mastery cloak', ['cape', col], 99000, { equip: { slot: 'cape', def: 9, mag: s === 'magic' ? 9 : 0 }, col, mastery: s, desc: `The cloak of a true master of ${n}. ${perk}` }));
}
