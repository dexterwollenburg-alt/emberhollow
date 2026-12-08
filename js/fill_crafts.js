'use strict';
// Emberhollow - fill-out for the crafts (group D): Leatherworking, Weaving, Gemcutting, Glassblowing, Masonry,
// Candlemaking, Tinkering, Scribing, Woodworking and Construction, each from level 1 to 99 (docs/PROGRESSION.md).
// Every trade keeps its own bench. Higher tiers take the new metals, woods, hides and crops of the other trades:
// those items are defined in fill_metals / fill_woods / fill_food / fill_arcane / fill_adventure and only named here.
// Nothing here is placed in the world: the new quarry faces and recipes wait for the mainland map.
// Loaded after crafts.js and the other fill files.
{
  // ---------- helpers ----------
  const has = id => !!ITEMS[id];
  // define an item only if nobody has yet
  const D = (id, name, icon, v, extra) => { if (!has(id)) def(id, name, icon, v, extra); };
  const R = (id, station, skill, lvl, xp, inp, out, n, ex) => RECIPES.push(Object.assign({ id, station, skill, lvl, xp, in: inp, out: [out, n || 1], ticks: 4 }, ex || {}));
  const U = (s, l, t) => (XUNLOCK[s] = XUNLOCK[s] || []).push([l, t]);
  const val = inp => inp.reduce((v, [i, k]) => v + (ITEMS[i] ? ITEMS[i].value : 20) * k, 0);

  // ===================== Leatherworking =====================
  // below 10: a belt and a pouch; then the hide sets of the mainland, worn with Ranged and Defence.
  D('leather_belt', 'Leather belt', ['belt', '#8f5c2e'], 24, { equip: { slot: 'belt', def: 1 }, col: '#8f5c2e', desc: 'A plain belt with a bronze buckle. Somewhere to hang a knife.' });
  R('craft_leather_belt', 'leatherbench', 'leatherworking', 3, 12, [['leather', 1], ['bronze_wire', 1]], 'leather_belt', 1, { tool: 'needle', verb: 'stitch' });
  D('forager_satchel', "Forager's satchel", ['pouch', '#a8703c'], 40, { equip: { slot: 'belt', def: 1 }, col: '#a8703c', desc: 'A soft satchel with a dozen little pockets. Herbs and mushrooms stay fresh in it.' });
  R('craft_forager_satchel', 'leatherbench', 'leatherworking', 5, 15, [['leather', 1], ['linen_thread', 1]], 'forager_satchel', 1, { tool: 'needle', verb: 'stitch' });
  D('tallow_dubbin', 'Dubbin', ['tallow', '#c8a868'], 8, { stack: true, desc: 'Tallow and beeswax worked together. Rubbed into hide it keeps the wet out.' });
  R('craft_tallow_dubbin', 'leatherbench', 'leatherworking', 8, 6, [['tallow', 1], ['beeswax', 1]], 'tallow_dubbin', 3, { verb: 'work' });
  D('quiver', 'Hunting quiver', ['pouch', '#6e4426'], 120, { equip: { slot: 'belt', rng: 2 }, col: '#6e4426', desc: 'Hip quiver of hardened leather. Arrows come to hand a little cleaner.' });
  R('craft_quiver', 'leatherbench', 'leatherworking', 30, 60, [['hardened_leather', 1], ['rope', 1]], 'quiver', 1, { tool: 'needle', verb: 'stitch' });

  // hide sets: key, name, hide, colour, colour 2, craft level, wear level, xp per hide, body def, body rng, extra on every piece, twist
  const HIDES = [
    ['boarhide', 'Boarhide', 'boar_hide', '#7a5432', '#4a3020', 38, 30, 48, 15, 10, { str: 1 }, 'Bristly and tough. Boarhide lends a little weight behind a blow.'],
    ['fenlurker', 'Fenlurker', 'fenlurker_scales', '#4a6a5a', '#2a3a34', 48, 40, 62, 19, 13, { mag: 1 }, 'Scales from the Mistfen, still slick with mist. Spells slide off them a little.'],
    ['salamander', 'Salamander', 'salamander_hide', '#c8502a', '#6a2a1a', 60, 55, 78, 25, 17, { rstr: 1 }, 'Warm to the touch, always. Arrows loosed in it seem to fly hotter.'],
    ['frostelk', 'Frost elk', 'elk_hide', '#d8d0c0', '#7a6a5a', 70, 65, 90, 30, 21, { def: 2 }, 'Thick winter hide. Cold never reaches you, and neither do many blows.'],
    ['glassback', 'Glassback', 'glassback_shell', '#a8d8e0', '#4a7a8a', 80, 75, 105, 35, 25, { mag: 2 }, 'Plates of beetle shell, clear as starglass. They catch the light and throw spells wide.'],
    ['deepscale', 'Deepscale', 'deepscale', '#2a4a6a', '#121e2e', 88, 82, 120, 40, 29, { rstr: 2 }, 'Scales from the Drowned Deep. Heavy and dark, and they never quite dry.'],
  ];
  // piece, name, icon, slot, hides, level offset, def share, rng share
  const PIECES_LW = [['bracers', 'bracers', 'bracers', 'hands', 1, 0, .15, .75], ['boots', 'boots', 'boots', 'feet', 1, 1, .25, .3],
    ['hood', 'hood', 'hood', 'head', 1, 2, .3, .35], ['chaps', 'chaps', 'legs', 'legs', 2, 3, .6, .6], ['body', 'body', 'body', 'body', 3, 5, 1, 1]];
  for (const [k, nm, hide, col, col2, L, W, xpH, bd, br, extra, twist] of HIDES) {
    for (const [p, pn, ic, slot, n, off, ds, rs] of PIECES_LW) {
      const id = k + '_' + p, equip = Object.assign({ slot, def: Math.max(1, Math.round(bd * ds)), rng: Math.max(1, Math.round(br * rs)), req: { ranged: W, defence: W } }, extra);
      D(id, nm + ' ' + pn, [ic, col, col2], 60 + W * 12 * n, { equip, col, desc: twist });
      R('craft_' + id, 'leatherbench', 'leatherworking', L + off, xpH * n, [[hide, n], ['linen_thread', 1]], id, 1, { tool: 'needle', verb: 'stitch' });
    }
  }
  // the two capstone pieces: a shield of deepscale on a heartwood frame, and the glassback mantle
  D('glassback_mantle', 'Glassback mantle', ['cloak', '#a8d8e0', '#4a7a8a'], 4200, { equip: { slot: 'cape', def: 4, rng: 3, mag: 3, req: { ranged: 75 } }, col: '#a8d8e0', desc: 'A short cape of overlapping shell plates. It chimes when you run.' });
  R('craft_glassback_mantle', 'leatherbench', 'leatherworking', 84, 260, [['glassback_shell', 2], ['star_silk', 1]], 'glassback_mantle', 1, { tool: 'needle', verb: 'stitch' });
  D('deepscale_shield', 'Deepscale shield', ['shield', '#2a4a6a', '#121e2e'], 9000, { equip: { slot: 'shield', def: 30, rng: 6, req: { ranged: 82, defence: 82 } }, col: '#2a4a6a', desc: 'Deepscale stretched over a heartwood frame. Water runs off it as if afraid.' });
  R('craft_deepscale_shield', 'leatherbench', 'leatherworking', 92, 360, [['deepscale', 3], ['heartwood_plank', 1], ['nails', 15]], 'deepscale_shield', 1, { verb: 'build' });

  // ===================== Weaving =====================
  D('wool_socks', 'Wool socks', ['boots', '#d8cfc0'], 14, { equip: { slot: 'feet', def: 0 }, col: '#d8cfc0', desc: 'Thick and itchy. Run energy seems to last a step longer in them.' });
  R('weave_wool_socks', 'loom', 'weaving', 3, 10, [['yarn', 2]], 'wool_socks', 1, { verb: 'knit' });
  D('linen_hood', 'Linen hood', ['mage_hat', '#e0d8c0'], 90, { equip: { slot: 'head', def: 1, mag: 2, req: { magic: 20 } }, col: '#e0d8c0', hat: true, desc: 'A pale linen hood, part of a linen robe set.' });
  D('linen_skirt', 'Linen skirt', ['mage_skirt', '#d8d0b4'], 120, { equip: { slot: 'legs', def: 2, mag: 2, req: { magic: 20 } }, col: '#d8d0b4', desc: 'A long linen skirt, part of a linen robe set.' });
  R('weave_linen_hood', 'loom', 'weaving', 36, 60, [['linen_cloth', 1]], 'linen_hood', 1, { verb: 'sew' });
  R('weave_linen_skirt', 'loom', 'weaving', 38, 70, [['linen_cloth', 2]], 'linen_skirt', 1, { verb: 'sew' });
  if (ITEMS.linen_robe && ITEMS.linen_robe.equip && !ITEMS.linen_robe.equip.req) ITEMS.linen_robe.equip.req = { magic: 20 };
  // cotton (Farming): bandages and cotton sails
  D('cotton_thread', 'Cotton thread', ['linen_thread', '#f4f0f0'], 9, { desc: 'Soft white thread spun from cotton bolls.' });
  D('cotton_cloth', 'Cotton cloth', ['cloth', '#f4f0f0'], 30, { desc: 'Light, soft cloth. Healers and sailmakers both want it.' });
  D('bandage', 'Bandage', ['cloth', '#f0e8e0'], 20, { heal: 6, desc: 'A clean cotton bandage, boiled with a sprig of herb. Heals 6, and you can bind it even mid-fight.' });
  R('spin_cotton_thread', 'spinwheel', 'weaving', 30, 12, [['cotton', 1]], 'cotton_thread', 1, { ticks: 3, verb: 'spin' });
  R('weave_cotton_cloth', 'loom', 'weaving', 32, 40, [['cotton_thread', 3]], 'cotton_cloth', 1, { verb: 'weave' });
  R('weave_bandage', 'loom', 'weaving', 34, 30, [['cotton_cloth', 1], ['wild_herb', 1]], 'bandage', 3, { verb: 'cut and fold' });
  D('storm_sail', 'Storm sail', ['sailcloth', '#e8e4dc'], 400, { desc: 'Cotton and sailcloth doubled, with rope sewn into every edge. It holds in a gale that would tear a plain sail. Shipwrights want it.' });
  R('weave_storm_sail', 'loom', 'weaving', 46, 120, [['sailcloth', 2], ['cotton_cloth', 2], ['rope', 2]], 'storm_sail', 1, { verb: 'weave' });

  // robe sets with Magic: cloth, Weaving level of the hat, Magic to wear, xp per cloth, mag on the robe, twist, colours, thread recipe
  D('mist_thread', 'Mist thread', ['linen_thread', '#9ab0b8'], 40, { desc: 'Fibre teased from mistbark and spun. It is cool and faintly damp, whatever the weather.' });
  D('mistweave_cloth', 'Mistweave cloth', ['cloth', '#9ab0b8'], 260, { desc: 'Cloth that seems to drift at the edges, like fog.' });
  D('star_silk_thread', 'Star-silk thread', ['linen_thread', '#d8d8ff'], 90, { desc: 'Unwound from a star moth cocoon. It glitters in the dark.' });
  D('star_silk', 'Star-silk', ['cloth', '#d8d8ff'], 520, { desc: 'Silk spun by the star moths of the Starfall Waste. It holds a faint glow.' });
  D('kelp_thread', 'Kelp-silk thread', ['linen_thread', '#4a8a7a'], 120, { desc: 'Fine thread drawn from deep kelp. It never rots.' });
  D('tidecloth', 'Tidecloth', ['cloth', '#3a7a8a'], 800, { desc: 'Cloth woven from kelp-silk. Water beads off it and it moves like a current.' });
  R('spin_mist_thread', 'spinwheel', 'weaving', 63, 30, [['mistbark_logs', 1]], 'mist_thread', 2, { ticks: 3, verb: 'tease and spin' });
  R('weave_mistweave_cloth', 'loom', 'weaving', 65, 140, [['mist_thread', 3]], 'mistweave_cloth', 1, { verb: 'weave' });
  R('spin_star_silk_thread', 'spinwheel', 'weaving', 70, 40, [['moth_cocoon', 1]], 'star_silk_thread', 2, { ticks: 3, verb: 'unwind' });
  R('weave_star_silk', 'loom', 'weaving', 72, 170, [['star_silk_thread', 3]], 'star_silk', 1, { verb: 'weave' });
  R('spin_kelp_thread', 'spinwheel', 'weaving', 78, 50, [['kelp', 2]], 'kelp_thread', 1, { ticks: 3, verb: 'draw' });
  R('weave_tidecloth', 'loom', 'weaving', 80, 200, [['kelp_thread', 3]], 'tidecloth', 1, { verb: 'weave' });
  const ROBES = [
    ['silk', 'Silk', 'silk_cloth', 61, 40, 50, 8, {}, '#f0d8e8', '#a07890', 'Fine silk. It whispers when you cast.'],
    ['mistweave', 'Mistweave', 'mistweave_cloth', 66, 55, 62, 10, { def: 1 }, '#9ab0b8', '#52646a', 'Mistweave blurs your outline: blows that should land slide past.'],
    ['starsilk', 'Star-silk', 'star_silk', 73, 70, 75, 13, { rng: 1 }, '#d8d8ff', '#6a6ab0', 'Star-silk glows faintly at night. Astronomers swear it sharpens the eye.'],
    ['tidecloth', 'Tidecloth', 'tidecloth', 81, 80, 88, 16, { def: 2 }, '#3a7a8a', '#1a3a4a', 'Tidecloth never gets wet. Divers of the Deep wear it under their gear.'],
  ];
  // piece, icon, slot, cloth, level offset, mag share, def
  const RP4 = [['hood', 'mage_hat', 'head', 1, 0, .45, 1], ['gloves', 'gloves', 'hands', 1, 1, .25, 1], ['skirt', 'mage_skirt', 'legs', 2, 2, .75, 2], ['robe', 'mage_robe', 'body', 3, 3, 1, 3]];
  for (const [k, nm, cloth, L, M, xpC, mag, extra, col, col2, twist] of ROBES) {
    for (const [p, ic, slot, n, off, ms, d] of RP4) {
      const id = k + '_' + p, equip = Object.assign({ slot, def: d, mag: Math.max(1, Math.round(mag * ms)), req: { magic: M } }, extra);
      D(id, nm + ' ' + p, [ic, col, col2], 80 + M * 10 * n, Object.assign({ equip, col, desc: twist }, p === 'hood' ? { hat: true } : {}));
      R('weave_' + id, 'loom', 'weaving', L + off, xpC * n, [[cloth, n]], id, 1, { verb: 'sew' });
    }
  }
  D('weavers_tapestry', "The Weaver's Tapestry", ['tapestry', '#7a3a5a'], 25000, { desc: 'Every cloth of the world in one hanging: wool, linen, silk, mist, star and tide. Hang it in your great hall and the room seems to breathe.' });
  R('weave_weavers_tapestry', 'loom', 'weaving', 90, 600, [['tapestry', 1], ['silk_cloth', 2], ['mistweave_cloth', 2], ['star_silk', 2], ['tidecloth', 2]], 'weavers_tapestry', 1, { ticks: 6, verb: 'weave' });
  D('tide_net', 'Tide net', ['driftnet', '#3a7a8a'], 900, { desc: 'A kelp-silk net that never tangles. Divers leave it in deep water for trench shrimp.' });
  R('weave_tide_net', 'loom', 'weaving', 85, 240, [['kelp_thread', 4], ['rope', 2]], 'tide_net', 1, { verb: 'knot' });

  // ===================== Gemcutting =====================
  // the new stones: uncut found in Cinderpeak, the Starfall craters and the Deep; frost pearls come up with divers
  const NG = [['firegarnet', 'Firegarnet', '#e0402a', 62, 150, 500, 1100, 'Found in cooling lava. A cut firegarnet is warm for hours.'],
    ['voidstone', 'Voidstone', '#3a2a5a', 80, 190, 1200, 2600, 'Dark as the space between stars. Light seems to fall into it.'],
    ['heartgem', 'Heartgem', '#e8406a', 90, 230, 3000, 7000, 'It beats, very slowly, like something asleep.']];
  for (const [k, n, c, l, xp, uv, cv, desc] of NG) {
    D('uncut_' + k, 'Uncut ' + n.toLowerCase(), ['gem', c], uv, { desc: 'A rough gem. Cut it with a chisel at a gem bench.' });
    D(k, n, ['diamond', c], cv, { desc });
    R('cut_' + k, 'gembench', 'gemcutting', l, xp, [['uncut_' + k, 1]], k, 1, { ticks: 3, tool: 'chisel', verb: 'cut' });
  }
  D('polished_frost_pearl', 'Polished frost pearl', ['pearl', '#e0f0ff'], 1800, { desc: 'A frost pearl, polished until it holds the cold like a held breath.' });
  R('cut_polished_frost_pearl', 'gembench', 'gemcutting', 68, 165, [['frost_pearl', 1]], 'polished_frost_pearl', 1, { ticks: 3, tool: 'chisel', verb: 'polish' });
  // below 10: tumbled stones and a silver ring
  D('tumbled_stones', 'Tumbled stones', ['gem', '#b8b0a8'], 6, { stack: true, desc: 'Pebbles and gem chips, polished smooth. Children and wardens both collect them.' });
  R('cut_tumbled_stones', 'gembench', 'gemcutting', 3, 6, [['uncut_opal', 1]], 'tumbled_stones', 4, { ticks: 3, tool: 'chisel', verb: 'tumble' });
  D('silver_ring', 'Silver ring', ['ring_plain', '#d8dde6'], 110, { equip: { slot: 'ring', def: 1 }, desc: 'A plain silver band. A gem would sit well in it.' });
  R('jewel_silver_ring', 'jewelbench', 'gemcutting', 4, 12, [['silver_bar', 1]], 'silver_ring', 1, { verb: 'make' });
  D('gem_loupe', "Gem loupe", ['lens', '#cfeef4'], 60, { desc: 'A little lens in a bronze ring. Gem veins give up a cleaner stone when you can see the flaws.' });
  R('jewel_gem_loupe', 'jewelbench', 'gemcutting', 9, 20, [['glass_lens', 1], ['bronze_wire', 1]], 'gem_loupe', 1, { verb: 'make' });
  // the new jewellery: not every gem takes every shape, and each piece does its own thing
  const JEWELS = [
    ['firegarnet_ring', 'Firegarnet ring', ['ring', '#f2c448', '#e0402a'], 64, 110, [['gold_bar', 1], ['firegarnet', 1]], { slot: 'ring', str: 7, atk: 2 }, 'Your hand is never cold in it. Blows land a touch harder.'],
    ['ember_torc', 'Ember torc', ['necklace', '#e0602a', '#e0402a'], 66, 130, [['emberite_bar', 1], ['firegarnet', 1]], { slot: 'neck', str: 5, def: 4, mag: 3 }, 'A twisted emberite collar set with a firegarnet. It glows when you are hurt.'],
    ['firegarnet_bolt_tips', 'Firegarnet bolt tips', ['bolttips', '#e0402a'], 63, 7, [['firegarnet', 1]], null, null, 12, 'gembench'],
    ['frost_pearl_diadem', 'Frost pearl diadem', ['circlet', '#d8dde6', '#e0f0ff'], 70, 140, [['silver_bar', 2], ['polished_frost_pearl', 1]], { slot: 'head', def: 3, mag: 7 }, 'Cool on the brow. Thoughts come clear in it, and spells with them.'],
    ['frost_pearl_necklace', 'Frost pearl necklace', ['necklace', '#d8dde6', '#e0f0ff'], 72, 150, [['silver_bar', 1], ['polished_frost_pearl', 1], ['silk_strings', 1]], { slot: 'neck', def: 6, mag: 4 }, 'Divers wear these for luck. The cold never gets in.'],
    ['voidstone_ring', 'Voidstone ring', ['ring', '#c8ccd8', '#3a2a5a'], 82, 170, [['starmetal_bar', 1], ['voidstone', 1]], { slot: 'ring', mag: 6, rng: 6 }, 'Look into the stone and the room seems further away.'],
    ['void_lens', 'Void lens', ['lens', '#3a2a5a'], 84, 180, [['voidstone', 1], ['starglass_lens', 1], ['gold_bar', 1]], { slot: 'trinket', rng: 9, mag: 4 }, 'A voidstone ground into a lens. Through it, far things are near.'],
    ['voidstone_bolt_tips', 'Voidstone bolt tips', ['bolttips', '#3a2a5a'], 81, 9, [['voidstone', 1]], null, null, 12, 'gembench'],
    ['heartgem_ring', 'Heartgem ring', ['ring', '#f2c448', '#e8406a'], 91, 220, [['gold_bar', 1], ['heartgem', 1]], { slot: 'ring', str: 8, def: 4, atk: 4 }, 'It beats in time with you.'],
    ['heartgem_amulet', 'Heartgem amulet', ['gemamulet', '#c8f0ff', '#e8406a'], 92, 300, [['aetherite_bar', 1], ['heartgem', 1], ['star_silk_thread', 1]], { slot: 'neck', atk: 10, str: 8, def: 8, mag: 10, rng: 6 }, 'The finest piece a jeweller can make. It beats with you, and you fight as if two hearts drove you.'],
  ];
  for (const [id, name, icon, l, xp, inp, eq, desc, n, st] of JEWELS) {
    if (eq) D(id, name, icon, val(inp) * 1.5, { equip: eq, desc });
    else D(id, name, icon, val(inp) / 10, { stack: true });
    R((st ? 'cut_' : 'jewel_') + id, st || 'jewelbench', 'gemcutting', l, xp, inp, id, n || 1, st ? { tool: 'chisel', verb: 'cut' } : { verb: 'make' });
  }
  // gem-tipped bolts on the new metals (made at the fletching bench)
  [['firegarnet', 'emberite_bolts', 66, 7, 6, '#c8502a'], ['voidstone', 'starmetal_bolts', 84, 10, 8, '#c8ccd8']].forEach(([g, base, l, xp, rs, bc]) => {
    D(g + '_bolts', ITEMS[g].name + '-tipped bolts', ['gembolts', bc, ITEMS[g].icon[1]], ITEMS[g].value / 9, { stack: true, akind: 'bolt', col: bc, equip: { slot: 'ammo', rstr: 40 + rs * 3 },
      desc: g === 'firegarnet' ? 'They hiss when they strike, and leave a smell of hot stone.' : 'They make no sound at all in flight.' });
    R('fletch_' + g + '_bolts', 'fletch', 'fletching', l, xp, [[base, 1], [g + '_bolt_tips', 1]], g + '_bolts', 1, { ticks: 3, batch: 10, verb: 'fletch' });
  });

  // ===================== Glassblowing =====================
  const GL = (id, name, icon, l, xp, inp, desc, ex, st, n) => { D(id, name, icon, Math.max(8, val(inp) * 1.3), Object.assign({ desc }, ex || {})); R((st === 'glassfurnace' ? 'melt_' : 'blow_') + id, st || 'glassbench', 'glassblowing', l, xp, inp, id, n || 1, st === 'glassfurnace' ? { verb: 'melt' } : { tool: 'blowpipe', verb: 'blow', ticks: 3 }); };
  GL('glass_marbles', 'Glass marbles', ['glass_bead', '#8ac8e8'], 3, 18, [['molten_glass', 1]], 'A bag of swirled marbles. Every child on the island wants them; Merchants find they sell anywhere.', { stack: true }, null, 5);
  GL('lamp_chimney', 'Lamp chimney', ['glass', '#d8eef4'], 9, 21, [['molten_glass', 1]], 'A glass chimney for an oil lamp. The chandler fits it.');
  GL('sea_glass_charm', 'Sea-glass charm', ['sea_glass', '#7ac8b0'], 30, 42, [['molten_glass', 1], ['sea_salt', 1]], 'Glass rolled in sea salt and frosted like a beach find. Sailors hang them on the mast.', { equip: { slot: 'trinket', def: 1 } });
  GL('potion_flask', 'Potion flask', ['vial', '#c8e8f0'], 33, 38, [['molten_glass', 2]], 'A wide flask, for brews that need room to settle.');
  GL('ward_globe', 'Ward globe', ['orb', '#b8a0e8'], 52, 70, [['molten_glass', 2], ['chalk', 1]], 'A hollow globe with chalk signs inside the glass. Wardens trap faint lights in them.');
  GL('obsidian_glass', 'Obsidian glass', ['molten', '#2a2030'], 58, 30, [['obsidian', 1], ['soda_ash', 1]], 'Black volcanic glass, melted clean. It takes a wicked edge.', {}, 'glassfurnace');
  GL('emberglass_vial', 'Emberglass vial', ['vial', '#e06a3a'], 60, 75, [['obsidian_glass', 1], ['molten_glass', 1]], 'Dark glass that holds heat. Potions in it stay warm for a day.');
  GL('obsidian_mirror', 'Obsidian mirror', ['pane', '#2a2030'], 64, 90, [['obsidian_glass', 2], ['silver_bar', 1]], 'A black mirror. Wardens use them to see lights that hide from plain eyes.');
  GL('starglass', 'Starglass', ['molten', '#e0e8ff'], 68, 40, [['molten_glass', 1], ['star_moss', 1]], 'Glass melted with star moss. It glows faintly in the dark.', {}, 'glassfurnace');
  GL('starglass_lens', 'Starglass lens', ['lens', '#e0e8ff'], 70, 95, [['starglass', 1]], 'A lens that gathers starlight. Through it, faint stars come out of hiding.');
  GL('frost_bell', 'Frost bell', ['vase', '#d8f0ff'], 75, 110, [['molten_glass', 2], ['polished_frost_pearl', 1]], 'A glass bell with a frost pearl for a clapper. Its note carries across ice for miles.');
  GL('crystal_orb', 'Crystal orb', ['orb', '#d8f0ff'], 80, 125, [['molten_glass', 2], ['crystal_shard', 2]], 'Glass and cave crystal, fused into an orb. Staves of the far lands are crowned with these.');
  GL('storm_globe', 'Storm globe', ['orb', '#8a9ad8'], 84, 140, [['crystal_orb', 1], ['storm_rune', 10]], 'A tiny storm turns inside the glass. Hold it and your hair stands up.');
  GL('deepglass_lantern', 'Deepglass lantern', ['hoodlantern', '#3a8aa0'], 87, 150, [['starglass', 2], ['tidesteel_bar', 1], ['emberwax', 1]], 'Sealed tight with tidesteel. It burns on even under water.', { lasts: 1 });
  GL('great_lens', 'The Great Lens', ['star_lens', '#fff4d8'], 90, 400, [['starglass', 6], ['voidstone', 1], ['aetherite_bar', 1]], 'A lens as wide as a cartwheel, ground without a flaw. The Starwatch has waited a hundred years for it.', {}, null);
  if (typeof LIGHTS !== 'undefined') LIGHTS.unshift('deepglass_lantern');

  // ===================== Masonry =====================
  // two more quarry faces (definitions only: placed when the mainland map comes)
  [['basalt', 'Basalt', 60, 56, '#4a4648', .26, 'CP'], ['frostmarble', 'Frostmarble', 75, 70, '#e8f4ff', .22, 'FM']].forEach(([id, name, l, xp, col, base, region]) => {
    D(id, name, ['block', col], 6 + l, `A rough lump of ${name.toLowerCase()}. Dress it at a mason's bench.`);
    if (typeof QKINDS !== 'undefined') QKINDS[id] = { name: name + ' face', lvl: l, xp, item: id, base, deplete: .14, respawn: 30 + l, region, desc: `A quarry face of ${name.toLowerCase()}.` };
    if (typeof STONES !== 'undefined') STONES.push([id, name, l, xp, col, base]);
  });
  const MS = (id, name, icon, l, xp, inp, desc, n, ex) => { D(id, name, icon, Math.max(6, val(inp) * 1.4 / (n || 1)), Object.assign({ desc }, n > 1 ? { stack: true } : {}, ex || {})); R('mason_' + id, 'masonbench', 'masonry', l, xp, inp, id, n || 1, { tool: 'chisel', verb: 'carve' }); };
  MS('fired_brick', 'Fired brick', ['bricks', '#b8643a'], 10, 18, [['soft_clay', 1]], 'A red fired brick. Builders lay them for hearths and ovens.', 2);
  MS('lime_mortar', 'Lime mortar', ['dust', '#e8e4d8'], 12, 14, [['limestone', 1], ['sand', 1]], 'Burnt lime and sand. It holds a stone wall together for a hundred years.', 3);
  MS('whetstone', 'Whetstone', ['stone', '#a8a4a0'], 18, 30, [['sandstone', 1]], 'A fine sandstone whetstone. Smiths and woodsmen both keep one.');
  MS('sandstone_basin', 'Sandstone basin', ['bowl', '#d8a870'], 26, 55, [['sandstone', 2]], 'A deep stone basin. Fill it at a well and birds come to bathe.');
  MS('waystone', 'Waystone', ['pillar', '#a09ca8'], 34, 80, [['granite', 2], ['ink', 1]], 'A carved road marker. Walkers on a road with waystones never quite lose their way.');
  MS('granite_hearthstone', 'Hearthstone', ['granite_slab', '#7a7680'], 44, 90, [['granite', 2], ['fired_brick', 4]], 'A great slab to set a fire on. Builders lay one under every stone hearth.');
  MS('marble_tiles', 'Marble tiles', ['block', '#eeeae6'], 54, 40, [['marble', 1]], 'Thin polished squares, for a fine floor.', 4);
  MS('ward_stone', 'Ward stone', ['stone', '#b8a0e8'], 62, 120, [['basalt', 2], ['chalk', 2]], 'A basalt boulder cut with warding signs. Restless lights will not cross a line of them.');
  MS('basalt_block', 'Basalt block', ['block', '#4a4648'], 61, 72, [['basalt', 1]], 'A dense black block from the ash plains.');
  MS('obsidian_block', 'Obsidian block', ['block', '#2a2030'], 70, 86, [['obsidian', 1]], 'Volcanic glass cut into a block. It shines like a black mirror.');
  MS('obsidian_idol', 'Obsidian idol', ['bust', '#2a2030'], 74, 160, [['obsidian', 2], ['firegarnet', 1]], 'A squat idol of the old fire-keepers, with a firegarnet eye.');
  MS('frostmarble_block', 'Frostmarble block', ['block', '#e8f4ff'], 78, 95, [['frostmarble', 1]], 'Marble with frost locked in its veins. It is always cold.');
  MS('frost_fountain', 'Frost fountain', ['vase', '#e8f4ff'], 82, 230, [['frostmarble', 3], ['polished_frost_pearl', 1]], 'A fountain whose water never freezes and never warms.');
  MS('starstone_pillar', 'Starstone pillar', ['pillar', '#c8e0ff'], 85, 260, [['marble', 2], ['starstone', 1]], 'A marble pillar set with starstone. At night it throws a faint ring of light.');
  MS('obsidian_obelisk', 'Obsidian obelisk', ['pillar', '#2a2030'], 88, 300, [['obsidian', 4], ['basalt', 2]], 'Taller than a man and black as a moonless night. Astronomers sight stars along its edge.');
  MS('aetherite_statue', 'Aetherite-inlaid statue', ['bust', '#c8f0ff'], 92, 480, [['frostmarble', 3], ['aetherite_bar', 2]], 'A frostmarble figure with aetherite veins that glow in the dark. The finest work a mason can do.');

  // ===================== Candlemaking =====================
  const CM = (id, name, icon, l, xp, inp, desc, st, ex, n) => { D(id, name, icon, Math.max(4, val(inp) * 1.4 / (n || 1)), Object.assign({ desc }, ex || {})); R((st === 'tallowpot' ? 'render_' : 'dip_') + id, st || 'dipvat', 'candlemaking', l, xp, inp, id, n || 1, { verb: st === 'tallowpot' ? 'render' : 'make' }); };
  CM('rushlight', 'Rushlight', ['candle', '#c8b070'], 3, 7, [['reeds', 1], ['tallow', 1]], 'A reed dipped in tallow. Cheap, smoky, and it lights a cave passage for a while.');
  CM('soap', 'Soap', ['tallow', '#e8e4d0'], 8, 12, [['tallow', 1], ['soda_ash', 1]], 'Tallow soap. Wash with it and Thieves say the guards forget your face sooner.', 'tallowpot');
  CM('clay_lamp', 'Clay lamp', ['bowl', '#b8643a'], 20, 30, [['bowl', 1], ['tallow', 2], ['wick', 1]], 'A clay bowl of fat and a wick. It burns all night on a windowsill.');
  CM('fish_oil', 'Fish oil', ['vial', '#c8a050'], 28, 14, [['raw_trout', 1]], 'Oil rendered from fish. Lamps burn it cleanly.', 'tallowpot', { stack: true }, 2);
  CM('hanging_lamp', 'Hanging lamp', ['oillantern', '#c8a050'], 40, 60, [['fish_oil', 2], ['lamp_chimney', 1], ['iron_bar', 1]], 'An iron lamp with a glass chimney. Hung in a mine it lights the face for a whole shift.', null, { lasts: 1 });
  CM('candelabra', 'Silver candelabra', ['candle', '#d8dde6'], 50, 95, [['silver_bar', 1], ['beeswax_candle', 3]], 'Three candles on a silver branch. Chapels and great halls want them.');
  CM('salamander_oil', 'Salamander oil', ['vial', '#e0602a'], 58, 30, [['salamander_hide', 1]], 'Scraped and rendered from salamander skin. It catches at the faintest spark.', 'tallowpot', { stack: true }, 3);
  CM('salamander_lamp', 'Salamander-oil lamp', ['oillantern', '#e0602a'], 60, 110, [['salamander_oil', 2], ['lamp_chimney', 1], ['emberite_bar', 1]], 'Burns hot and bright. Wild things of the cold lands keep their distance from it.', null, { lasts: 1 });
  CM('emberwax', 'Emberwax', ['beeswax', '#e07a3a'], 65, 34, [['beeswax', 1], ['ember_root', 1]], 'Wax worked with emberroot. A candle of it lights itself if you breathe on the wick.', 'tallowpot', {}, 2);
  CM('frost_candle', 'Frost candle', ['candle', '#d8f0ff'], 70, 120, [['emberwax', 1], ['snow_lotus', 1], ['wick', 1]], 'A blue flame that burns even under water. Divers carry them into wrecks.');
  CM('mourning_candle', 'Mourning candle', ['altar_candle', '#3a3a4a'], 75, 135, [['beeswax', 3], ['bone_dust', 2], ['wick', 1]], 'Grey wax with bone dust worked in. Lit on a grave, the restless go quiet.');
  CM('starlight_lantern', 'Starlight lantern', ['lantern', '#e0e8ff'], 80, 170, [['starglass_lens', 1], ['starmetal_bar', 1], ['emberwax', 1]], 'Pale light, like a full sky. Shades of the Starfall Waste will not come near it.', null, { lasts: 1 });
  CM('deep_candle', 'Deep candle', ['candle', '#3a8aa0'], 85, 190, [['emberwax', 2], ['kelp', 1], ['wick', 1]], 'Green-blue and quiet. In the Deep, it shows the way back up.');
  CM('everflame', 'The Everflame', ['lantern', '#ff9a2c'], 90, 420, [['salamander_oil', 3], ['heartgem', 1], ['aetherite_bar', 1], ['starglass_lens', 1]], 'A flame in a cage of aetherite, fed by a heartgem. It has never gone out, and never will.', null, { lasts: 1 });
  if (typeof LIGHTS !== 'undefined') LIGHTS.unshift('everflame', 'starlight_lantern', 'salamander_lamp', 'hanging_lamp');
  if (typeof LIGHTS !== 'undefined') LIGHTS.push('frost_candle', 'deep_candle', 'rushlight');

  // ===================== Tinkering =====================
  const TK = (id, name, icon, l, xp, inp, desc, ex) => { D(id, name, icon, Math.max(8, val(inp) * 1.4), Object.assign({ desc }, ex || {})); R('tinker_' + id, 'tinkerbench', 'tinkering', l, xp, inp, id, 1, { tool: 'tinker_tools', verb: 'build' }); };
  TK('tin_whistle', 'Tin whistle', ['gear', '#d5d5e0'], 3, 10, [['scrap_metal', 1]], 'One shrill note. Dogs and Beastcraft companions come running to it.');
  TK('wind_up_top', 'Wind-up top', ['gear', '#c9a23a'], 6, 14, [['cog', 1], ['spring', 1]], 'It spins for a whole minute. Sells well at a fair.');
  TK('rat_trap', 'Rat trap', ['boxtrap', '#8a6a3a'], 11, 26, [['plank', 1], ['spring', 1]], 'Spring-loaded. Farmers and millers pay for them.');
  TK('padlock', 'Padlock', ['iron_key', '#8b8f99'], 18, 36, [['iron_bar', 1], ['spring', 1], ['cog', 1]], 'A sturdy lock. Thieves who have built one know how to beat one.');
  TK('pocket_watch', 'Pocket watch', ['gear', '#d8dde6'], 26, 52, [['silver_bar', 1], ['cog', 2], ['spring', 1], ['glass_lens', 1]], 'It keeps the game hour exactly. Astronomers and sailors both rely on one.', { equip: { slot: 'trinket' } });
  TK('wind_up_soldier', 'Wind-up soldier', ['gear', '#b84a3a'], 40, 80, [['steel_bar', 1], ['cog', 3], ['spring', 2]], 'Marches, salutes, falls over. Collectors love them.');
  TK('clockwork_lockpick', 'Clockwork lockpick', ['lockpick', '#c9a23a'], 50, 100, [['lockpick', 1], ['cog', 2], ['spring', 2]], 'A lockpick that turns its own tumblers. Thieves pay a fortune.');
  TK('clockwork_reel', 'Clockwork reel', ['gear', '#c8502a'], 60, 120, [['emberite_bar', 1], ['cog', 4], ['spring', 2]], 'A self-winding reel for a fishing rod. Fish come in before they can throw the hook.');
  TK('ember_cog', 'Ember cog', ['gear', '#e0602a'], 63, 40, [['emberite_bar', 1]], 'An emberite cog. It never wears, and it never needs oil.');
  TK('ships_compass', "Ship's compass", ['brass_compass'], 68, 140, [['tidesteel_bar', 1], ['glass_lens', 1], ['ember_cog', 1]], 'A compass in a tidesteel bowl. Sailors steer truer with one aboard.');
  TK('automaton_helper', 'Automaton helper', ['bird', '#c9a23a'], 75, 180, [['tidesteel_bar', 2], ['ember_cog', 4], ['spring', 4], ['crystal_shard', 1]], 'A knee-high brass helper. It carries planks and hands you nails, and Construction goes quicker.');
  TK('clockwork_owl', 'Clockwork owl', ['bird', '#e0e8ff'], 80, 200, [['starmetal_bar', 1], ['ember_cog', 3], ['starglass_lens', 2]], 'Its glass eyes see in the dark. Perched on your shoulder it watches the sky for you.');
  TK('grand_orrery', 'Grand orrery', ['orrery'], 85, 260, [['starmetal_bar', 2], ['ember_cog', 8], ['starglass_lens', 1], ['voidstone', 1]], 'Every sun, moon and wandering star, in starmetal. It predicts meteor falls days ahead.');
  TK('diving_bell', 'Diving bell', ['divehelm', '#3a8aa0'], 88, 300, [['tidesteel_bar', 4], ['starglass', 2], ['ember_cog', 4]], 'A whole bell of air to sink in. Built for the Drowned Deep.');
  TK('clockwork_heart', 'The Clockwork Heart', ['gear', '#e8406a'], 92, 500, [['aetherite_bar', 2], ['heartgem', 1], ['ember_cog', 10], ['spring', 6]], 'A beating heart of aetherite and gears. Tinkers say an automaton given one would wake.');

  // ===================== Scribing =====================
  const SB = (id, name, icon, l, xp, inp, desc, st, ex, n) => { D(id, name, icon, Math.max(6, val(inp) * 1.5 / (n || 1)), Object.assign({ desc }, ex || {})); R((st === 'paperpress' ? 'press_' : 'scribe_') + id, st || 'scribedesk', 'scribing', l, xp, inp, id, n || 1, st === 'paperpress' ? { verb: 'press' } : { tool: 'quill', verb: 'write' }); };
  SB('trail_map', 'Trail map', ['scroll', '#e8d8a0'], 4, 12, [['paper', 1], ['ink', 1]], 'A rough map of the island paths. New arrivals buy them.');
  SB('price_ledger', 'Price ledger', ['book', '#6a5a3a'], 20, 40, [['paper', 3], ['ink', 2]], 'A ledger of what sells where. Merchants who carry one get a better feel for the trade.');
  SB('gold_ink', 'Gold ink', ['ink', '#f2c448'], 38, 30, [['ink', 2], ['gold_bar', 1]], 'Ink with gold leaf ground into it.', null, { stack: true }, 4);
  SB('vellum', 'Vellum', ['paper', '#f0e0c0'], 44, 25, [['leather', 1]], 'Leather scraped thin and pressed. Scrolls on vellum last forever.', 'paperpress', { stack: true }, 2);
  SB('ward_scroll', 'Ward scroll', ['sealed_scroll', '#b8a0e8'], 46, 70, [['vellum', 1], ['ink', 1], ['chalk', 1]], 'A ward written out ahead of time. A Warden can read it aloud instead of drawing one.');
  SB('sea_chart', 'Sea chart', ['star_chart', '#5a9ad8'], 52, 90, [['vellum', 1], ['ink', 2], ['brass_compass', 1]], 'The coast of Saltcliff, every rock and shoal. Sailing is safer with one aboard.');
  SB('ash_map', 'Ash-plains map', ['scroll', '#c8502a'], 62, 110, [['vellum', 1], ['gold_ink', 1]], 'A map of Cinderpeak, marked with buried temples. Archaeologists want them.');
  SB('ice_map', 'Frostmere map', ['scroll', '#d8f0ff'], 70, 130, [['vellum', 1], ['gold_ink', 1], ['snow_lotus', 1]], 'Drawn on vellum rubbed with lotus so the ink never freezes. It marks the safe ice.');
  SB('star_map', 'Starfall map', ['star_chart', '#e0e8ff'], 78, 160, [['vellum', 2], ['gold_ink', 2], ['star_moss', 1]], 'A map of the craters, drawn by starlight. Fallen starmetal is marked in silver.');
  SB('runic_scroll', 'Runic scroll', ['sealed_scroll', '#c8a0e8'], 80, 180, [['vellum', 1], ['gold_ink', 1], ['weave_rune', 5], ['storm_rune', 5]], 'A spell written into the vellum itself. One day a mage will be able to read the spell off it instead of casting it.');
  SB('deep_chart', 'Chart of the Deep', ['star_chart', '#2a4a6a'], 88, 220, [['vellum', 2], ['gold_ink', 2], ['tidecloth', 1]], 'Drawn on tidecloth-backed vellum so it survives the water. The sunken roads, all of them.');
  SB('great_atlas', 'The Great Atlas', ['book', '#7a2a2a'], 90, 450, [['bound_book', 1], ['sea_chart', 1], ['ash_map', 1], ['ice_map', 1], ['star_map', 1], ['deep_chart', 1]], 'Every land from the Isle to the Deep, bound in one book. Scholars cross the sea just to see it.');

  // ===================== Woodworking =====================
  const WW = (id, name, icon, l, xp, inp, desc, ex, tool) => { D(id, name, icon, Math.max(8, val(inp) * 1.4), Object.assign({ desc }, ex || {})); R('wood_' + id, 'workbench', 'woodworking', l, xp, inp, id, 1, { tool: tool || 'knife', verb: 'make' }); };
  WW('wooden_spoon', 'Wooden spoon', ['knife', '#c9965a'], 5, 10, [['logs', 1]], 'A carved spoon. Stir a stew with it and the Cook swears it tastes better.');
  WW('wooden_mallet', 'Wooden mallet', ['warhammer', '#a06a34'], 9, 16, [['logs', 2]], 'For tapping pegs and chisels. Masons prefer wood to iron on fine work.', {}, 'saw');
  WW('oak_cask', 'Oak cask', ['chest', '#a8733a', '#5a5a64'], 30, 60, [['oak_logs', 3], ['iron_bar', 1]], 'An iron-hooped oak cask. Ale aged in it comes out richer.', {}, 'saw');
  WW('hazel_hurdle', 'Hazel hurdle', ['basket', '#a87a4a'], 37, 64, [['hazel_logs', 3]], 'Woven hazel fence panel. Farmers pen sheep with them.');
  WW('carved_mask', 'Carved mask', ['bust', '#9ab0b8'], 52, 90, [['mistbark_logs', 2]], 'A mistbark festival mask. Performers wearing one draw a bigger crowd.', { equip: { slot: 'head', def: 1 } });
  WW('pine_shield', 'Pine shield', ['shield', '#c8a870'], 54, 96, [['pine_logs', 3]], 'Light pine planks on a frame. Cheap, and easy to replace.', { equip: { slot: 'shield', def: 5, req: { defence: 25 } }, col: '#c8a870' }, 'saw');
  WW('pine_cask', 'Pine cask', ['chest', '#c8a870', '#8b8f99'], 58, 80, [['pine_logs', 3], ['steel_bar', 1]], 'A big pine cask. Brewers store ten pints for every one in an oak cask.', {}, 'saw');
  WW('yew_figurine', 'Yew figurine', ['carved_figure', '#7a4a2a'], 64, 110, [['yew_logs', 2]], 'A little carved figure of a hero. Collectors in every port buy them.');
  WW('starwood_flute', 'Starwood flute', ['panpipe', '#e0d8ff'], 76, 150, [['starwood_logs', 1], ['silver_bar', 1]], 'A flute of pale starwood. Its notes hang in the air like stars.');
  WW('emberoak_shield', 'Ember oak shield', ['shield', '#b04a2a'], 78, 165, [['emberoak_logs', 3]], 'It smoulders faintly at the rim. Fire-breathing things hit it and flinch.', { equip: { slot: 'shield', def: 10, req: { defence: 50 } }, col: '#b04a2a' }, 'saw');
  WW('rimewood_shield', 'Rimewood shield', ['shield', '#b8d8e8'], 83, 185, [['rimewood_logs', 3]], 'Pale and always cold. Blows seem to numb before they land.', { equip: { slot: 'shield', def: 12, req: { defence: 60 } }, col: '#b8d8e8' }, 'saw');
  WW('rimewood_sled', 'Rimewood sled', ['plank', '#b8d8e8'], 86, 200, [['rimewood_logs', 4], ['rope', 2]], 'A sled for hauling over the Frostmere ice. Hunters bring back twice the hides on one.', {}, 'saw');
  WW('starwood_shield', 'Starwood shield', ['shield', '#e0d8ff'], 89, 220, [['starwood_logs', 3], ['starmetal_bar', 1]], 'Light as a breath. It shines brighter the closer danger comes.', { equip: { slot: 'shield', def: 14, mag: 2, req: { defence: 70 } }, col: '#e0d8ff' }, 'saw');
  WW('heartwood_shield', 'Heartwood shield', ['shield', '#7a2a3a'], 94, 300, [['heartwood_logs', 3], ['aetherite_bar', 1]], 'Wood from the sunken grove, red as heart-blood. The finest shield ever carved from a tree.', { equip: { slot: 'shield', def: 17, str: 2, req: { defence: 80 } }, col: '#7a2a3a' }, 'saw');

  // ===================== Construction =====================
  // planks from the new woods, at any sawhorse
  [['hazel_plank', 'Hazel plank', 'hazel_logs', 35, 22, '#b8905a', 90], ['pine_plank', 'Pine plank', 'pine_logs', 50, 28, '#d8b880', 120],
   ['emberoak_plank', 'Ember oak plank', 'emberoak_logs', 70, 50, '#b04a2a', 400], ['rimewood_plank', 'Rimewood plank', 'rimewood_logs', 78, 60, '#b8d8e8', 600],
   ['starwood_plank', 'Starwood plank', 'starwood_logs', 85, 72, '#e0d8ff', 900], ['heartwood_plank', 'Heartwood plank', 'heartwood_logs', 92, 90, '#7a2a3a', 1500]]
    .forEach(([id, name, log, l, xp, col, v]) => { D(id, name, ['plank', col], v, { desc: `A ${name.toLowerCase()}, sawn from ${log.replace('_logs', '').replace('emberoak', 'ember oak')} logs.` });
      R('saw_' + id, 'sawhorse', 'construction', l, xp, [[log, 1]], id, 1, { tool: 'saw', ticks: 3, verb: 'saw' }); });
  // pieces for the building yard; family drawn by the yard renderer (or the plain box), room tab
  const F = (id, name, l, xp, inp, room, look, desc, use) => {
    D(id, name, [look ? ({ armour_stand: 'armourstand', tool_rack: 'toolrack', repair_stand: 'repairstand' }[look[0]] || look[0]) : 'chest', look ? look[1] : '#9a6a3a', look ? look[2] : '#6b4423'], 0, { desc: (desc || 'Furniture for your building yard.') + ' Set it down on the paving.' });
    R('furn_' + id.slice(2), 'craftbench', 'construction', l, xp, inp, id, 1, { tool: 'saw', ticks: 5, verb: 'build' });
    if (typeof PIECES !== 'undefined') PIECES[id] = use || { verb: null };
    if (typeof FURN_ROOM !== 'undefined') FURN_ROOM[id] = room;
    if (look && typeof YARD_LOOK !== 'undefined') YARD_LOOK[id] = look;
  };
  const W = { pl: ['#c9965a', '#8a5a2b'], hz: ['#b8905a', '#7a5a34'], pn: ['#d8b880', '#a0804a'], em: ['#b04a2a', '#5a2418'], ri: ['#b8d8e8', '#6a8aa0'], st: ['#e0d8ff', '#8a80c0'], ht: ['#7a2a3a', '#3a1018'] };
  // below 10
  F('f_stool', 'Three-legged stool', 3, 35, [['plank', 1], ['nails', 1]], 'Parlour', null, 'A milking stool. Sit on it for a short rest.', { verb: 'Rest', heal: 1 });
  F('f_crate', 'Storage crate', 7, 45, [['plank', 2], ['nails', 2]], 'Workshop', ['chest', ...W.pl], 'A plain crate with a lid.');
  // stone and brick from Masonry
  F('f_stone_bench', 'Stone bench', 21, 110, [['stone_brick', 4], ['lime_mortar', 2]], 'Parlour', null, 'A limestone bench. It never rots.', { verb: 'Rest', heal: 2 });
  F('f_brick_oven', 'Brick bread oven', 36, 220, [['fired_brick', 10], ['lime_mortar', 3], ['granite_slab', 1]], 'Workshop', null, 'A domed oven. Bakers say bread from it never burns.');
  // the new woods in the old families
  F('f_hazel_bookcase', 'Hazel bookcase', 37, 4 * 45, [['hazel_plank', 4], ['nails', 4]], 'Study', ['bookcase', ...W.hz]);
  F('f_hazel_chest', 'Hazel chest', 39, 2 * 45 + 40, [['hazel_plank', 2], ['nails', 2], ['iron_bar', 1]], 'Workshop', ['chest', ...W.hz]);
  F('f_pine_bed', 'Pine bed', 52, 3 * 70 + 60, [['pine_plank', 3], ['nails', 3], ['cotton_cloth', 2]], 'Bedroom', ['bed', ...W.pn], 'You can lie down on it for a rest.', { verb: 'Rest', heal: 4 });
  F('f_pine_wardrobe', 'Pine wardrobe', 56, 3 * 70, [['pine_plank', 3], ['nails', 3]], 'Bedroom', ['wardrobe', ...W.pn]);
  F('f_pine_tool_rack', 'Pine tool rack', 59, 2 * 70 + 20, [['pine_plank', 2], ['nails', 2], ['whetstone', 1]], 'Workshop', ['tool_rack', ...W.pn]);
  F('f_marble_hearth', 'Marble hearth', 62, 420, [['marble_block', 2], ['granite_hearthstone', 1], ['fired_brick', 6]], 'Parlour', null, 'A fine hearth of marble and brick. Warm yourself by it for a slow rest.', { verb: 'Rest', heal: 3 });
  // rooms from the plan: bard's hall 65, menagerie 70, observatory 75, boathouse 85, great hall 92
  F('f_music_stand', 'Music stand', 65, 300, [['pine_plank', 2], ['steel_bar', 1], ['paper', 4]], "Bard's hall", ['lectern', ...W.pn], 'Performers practise at home here, and their tunes come easier.');
  F('f_bard_stage', 'Bard stage', 67, 480, [['emberoak_plank', 3], ['nails', 6], ['cotton_cloth', 4]], "Bard's hall", ['curtains', ...W.em], 'A little stage with a curtain. Guests gather when you play here.');
  F('f_feeding_trough', 'Feeding trough', 70, 400, [['emberoak_plank', 3], ['nails', 4]], 'Menagerie', ['chest', ...W.em], 'Your Beastcraft companions eat here and come back keener.');
  F('f_beast_pen', 'Beast pen', 72, 520, [['emberoak_plank', 4], ['hazel_hurdle', 2], ['nails', 6]], 'Menagerie', ['tool_rack', ...W.em], 'A pen for a companion to rest in while you are away.');
  F('f_emberoak_bed', 'Ember oak bed', 74, 3 * 140 + 120, [['emberoak_plank', 3], ['nails', 3], ['silk_cloth', 2]], 'Bedroom', ['bed', ...W.em], 'Always warm. You can lie down on it for a rest.', { verb: 'Rest', heal: 6 });
  F('f_star_desk', 'Star desk', 75, 600, [['rimewood_plank', 3], ['starglass_lens', 1], ['ink', 3]], 'Observatory', ['lectern', ...W.ri], 'Draw your star charts at home.');
  F('f_home_telescope', 'Home telescope', 77, 700, [['rimewood_plank', 2], ['starglass_lens', 2], ['steel_bar', 2]], 'Observatory', ['armour_stand', ...W.ri], 'A brass telescope on a rimewood tripod. Chart the stars without leaving home.');
  F('f_rimewood_wardrobe', 'Rimewood wardrobe', 80, 3 * 170, [['rimewood_plank', 3], ['nails', 3]], 'Bedroom', ['wardrobe', ...W.ri], 'Clothes kept in it never moth.');
  F('f_rimewood_bookcase', 'Rimewood bookcase', 82, 4 * 170, [['rimewood_plank', 4], ['nails', 4]], 'Study', ['bookcase', ...W.ri]);
  F('f_boat_rack', 'Boat rack', 85, 800, [['starwood_plank', 3], ['rope', 4], ['tidesteel_bar', 1]], 'Boathouse', ['tool_rack', ...W.st], 'Hang your boat here and it is always shipshape.');
  F('f_chart_table', 'Chart table', 87, 900, [['starwood_plank', 3], ['sea_chart', 1], ['nails', 4]], 'Boathouse', ['repair_stand', ...W.st], 'Plan your voyages here.');
  F('f_starwood_lectern', 'Starwood lectern', 88, 950, [['starwood_plank', 4], ['gold_ink', 2]], 'Study', ['lectern', ...W.st]);
  F('f_great_table', 'Great table', 92, 1600, [['heartwood_plank', 6], ['aetherite_bar', 1], ['nails', 8]], 'Great hall', ['repair_stand', ...W.ht], 'Long enough for every teacher you ever had.');
  F('f_heartwood_throne', 'Heartwood throne', 94, 2000, [['heartwood_plank', 6], ['heartgem', 1], ['silk_cloth', 4]], 'Great hall', ['armour_stand', ...W.ht], 'Sit in it and you feel every skill you have ever learned. A long, full rest.', { verb: 'Rest', heal: 10 });
  F('f_heartwood_bookcase', 'Heartwood bookcase', 96, 4 * 300, [['heartwood_plank', 4], ['great_atlas', 1]], 'Great hall', ['bookcase', ...W.ht], 'Holds the Great Atlas and everything you have written.');
  if (typeof MAKE_TABS !== 'undefined') ["Bard's hall", 'Menagerie', 'Observatory', 'Boathouse', 'Great hall'].forEach(t => { if (!MAKE_TABS.includes(t)) MAKE_TABS.push(t); });
  // Construction rooms (the plan's milestones), for the Skills tab
  U('construction', 65, "Bard's hall room (music stand, stage)"); U('construction', 70, 'Menagerie room (trough, beast pen)');
  U('construction', 75, 'Observatory room (star desk, telescope)'); U('construction', 85, 'Boathouse room (boat rack, chart table)'); U('construction', 92, 'Great hall room (great table, throne)');
  U('masonry', 60, 'Quarry basalt (Cinderpeak)'); U('masonry', 75, 'Quarry frostmarble (Frostmere)');

  // ===================== mastery cloaks =====================
  [['leatherworking', '#8f5c2e', 'Stitched from every hide you ever tanned.'], ['weaving', '#e8e0d0', 'Woven in one piece, with no seam anywhere.'],
   ['gemcutting', '#3b5fe0', 'Its hem is sewn with a chip of every stone.'], ['glassblowing', '#8fd0e0', 'Shot through with threads of spun glass.'],
   ['masonry', '#b8b0a0', 'Heavy as stone, and it hangs as straight as a plumb line.'], ['candlemaking', '#f0e0b0', 'It glows faintly, like a candle behind a curtain.'],
   ['tinkering', '#c9a23a', 'A tiny brass gear turns at the collar, forever.'], ['scribing', '#e8d8a0', 'Lined with your own handwriting.'],
   ['woodworking', '#9a6a3a', 'Smells of fresh shavings, always.'], ['construction', '#7d5230', 'The cloak of one who has built a great hall.']]
    .forEach(([s, col, flav]) => {
      D(s + '_cape', SKILL_NAME[s] + ' mastery cloak', ['cape', col], 99000, { equip: { slot: 'cape', def: 2 }, col, desc: `The mark of a master: ${SKILL_NAME[s]} level 99. ${flav}` });
      U(s, 99, SKILL_NAME[s] + ' mastery cloak');
    });

  // make-menu tabs: the new tools and lights
  if (typeof makeTab === 'function') {
    const base = makeTab;
    makeTab = function (r) {
      const id = r.out[0];
      if (/^(tide_net|rat_trap|padlock|clockwork_lockpick|clockwork_reel|gem_loupe|whetstone|wooden_mallet|tin_whistle|rimewood_sled)$/.test(id)) return 'Tools';
      if (/torc|diadem|void_lens|heartgem_amulet|silver_ring/.test(id)) return 'Jewellery';
      return base(r);
    };
  }
}
