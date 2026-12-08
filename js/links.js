'use strict';
// Emberhollow - how the skills feed each other.
// Most links are recipes that take what one skill makes into another skill's work. A few are small rules,
// noted where they live (some sit in skills4.js next to the skill they change):
//   Agility: crossing cave obstacles trains it too; every 10 levels you hold your breath longer when diving.
//   Warding: banishing a restless light gives a little Prayer xp.
//   Performance: a practised performer talks traders into better prices.
//   Astronomy: a newly charted constellation lifts a skill for a while (now true of every skill, not just combat).
//   Potions: herblore draughts can now lift skilling levels too, like the classic game.

const link = o => RECIPES.push(Object.assign({ ticks: 3 }, o));

// ---------- Diving and Mycology feed Cooking (and young animals) ----------
item('oyster_meat', 'Oyster meat', ['shell', '#d8b8a0'], 6, 'A raw oyster, out of its shell. Cook it, or feed it to a young animal.');
item('cooked_oyster', 'Cooked oyster', ['shell', '#c8905a'], 14, 'Smoky and rich.', { heal: 7 });
item('mushroom_skewer', 'Mushroom skewer', ['shroom', '#c8a070'], 12, 'Button mushrooms roasted on a stick.', { heal: 6 });
item('chanterelle_stew', 'Chanterelle stew', ['tankard', '#e8a040'], 30, 'Golden mushrooms stewed with beef. Very filling.', { heal: 16 });
link({ id: 'cook_oyster', station: 'range', skill: 'cooking', lvl: 12, xp: 40, in: [['oyster_meat', 1]], out: ['cooked_oyster', 1], verb: 'cook', stop: 34 });
link({ id: 'cook_skewer', station: 'range', skill: 'cooking', lvl: 6, xp: 30, in: [['button', 3]], out: ['mushroom_skewer', 1], verb: 'cook', stop: 26 });
link({ id: 'cook_stew', station: 'range', skill: 'cooking', lvl: 28, xp: 90, in: [['chanterelle', 2], ['raw_beef', 1]], out: ['chanterelle_stew', 1], verb: 'cook', stop: 52 });
// ---------- Foraging feeds Cooking: berries stewed on a range ----------
item('stewed_berries', 'Stewed berries', ['apple', '#7a2a4a'], 10, 'Three handfuls of berries, stewed down soft and sweet.', { heal: 6 });
link({ id: 'cook_berries', station: 'range', skill: 'cooking', lvl: 1, xp: 15, in: [['berries', 3]], out: ['stewed_berries', 1], verb: 'cook', stop: 20 });
if (typeof FEED !== 'undefined') Object.assign(FEED, { oyster_meat: 12, button: 4 });

// ---------- Diving feeds Firemaking, which feeds Glassblowing: burn seaweed down to soda ash on any fire ----------
link({ id: 'burn_seaweed', station: 'range', skill: 'firemaking', lvl: 1, xp: 14, in: [['seaweed', 3]], out: ['soda_ash', 2], verb: 'burn seaweed into' });

// ---------- Woodcutting feeds Scribing: pulp logs into paper ----------
link({ id: 'paperpress_logs', station: 'paperpress', skill: 'scribing', lvl: 12, xp: 14, in: [['logs', 1]], out: ['paper', 2], verb: 'press' });

// ---------- Archaeology and Astronomy feed Scribing ----------
item('dig_journal', 'Dig journal', ['book', '#5a7a3a'], 160, 'Careful drawings of an old find. The Larkford trading post pays well for them.');
item('star_atlas', 'Star atlas', ['book', '#2a3a7a'], 420, 'Every chart of the night sky, bound in leather. Sailors navigate by it.');
link({ id: 'scribe_dig_journal', station: 'scribedesk', skill: 'scribing', lvl: 22, xp: 55, in: [['paper', 2], ['ink', 1], ['painted_sherd', 1]], out: ['dig_journal', 1], verb: 'write up' });
link({ id: 'scribe_star_atlas', station: 'scribedesk', skill: 'scribing', lvl: 50, xp: 140, in: [['star_chart', 3], ['paper', 2], ['ink', 2], ['leather', 1]], out: ['star_atlas', 1], ticks: 5, verb: 'bind' });

// ---------- Scribing's reeds, Construction's planks, Weaving's thread and Smithing's steel make instruments (Construction) for Performance ----------
link({ id: 'craft_reed_pipe', station: 'fletch', skill: 'fletching', lvl: 3, xp: 12, in: [['reeds', 3]], out: ['reed_pipe', 1], tool: 'knife', verb: 'carve' });
// an instrument is built from parts: strings spun on the wheel (Weaving), tuning pegs whittled from logs (Fletching),
// a body sawn from planks, then strung and tuned at the workbench (both Construction)
item('instrument_strings', 'Instrument strings', ['strings', '#e8e0c8'], 12, 'Fine, tightly spun strings for a lute, fiddle or harp.');
item('silk_strings', 'Silk strings', ['strings', '#f4f0ff'], 40, 'Silk strings. They ring like bells.');
item('tuning_pegs', 'Tuning pegs', ['pegs'], 2, 'Little wooden pegs that hold an instrument in tune.');
item('lute_body', 'Lute body', ['soundbox', '#a8733a'], 60, 'A round oak body and neck, waiting for strings.');
item('fiddle_body', 'Fiddle body', ['soundbox', '#8a4a2a'], 260, 'A waisted maple body with a scroll. It needs strings.');
item('harp_frame', 'Harp frame', ['harp', '#b89040'], 700, 'A tall maple harp frame with no strings yet.');
link({ id: 'spin_strings', station: 'spinwheel', skill: 'weaving', lvl: 14, xp: 16, in: [['linen_thread', 2]], out: ['instrument_strings', 1], verb: 'spin' });
link({ id: 'spin_silk_strings', station: 'spinwheel', skill: 'weaving', lvl: 42, xp: 40, in: [['silk', 1]], out: ['silk_strings', 2], verb: 'spin' });
link({ id: 'fletch_pegs', station: 'fletch', skill: 'fletching', lvl: 8, xp: 8, in: [['logs', 1]], out: ['tuning_pegs', 8], verb: 'whittle' });
link({ id: 'saw_lute_body', station: 'workbench', skill: 'construction', lvl: 14, xp: 50, in: [['oak_plank', 2]], out: ['lute_body', 1], tool: 'saw', verb: 'saw and shape', ticks: 4 });
link({ id: 'saw_fiddle_body', station: 'workbench', skill: 'construction', lvl: 28, xp: 90, in: [['maple_plank', 2]], out: ['fiddle_body', 1], tool: 'saw', verb: 'saw and shape', ticks: 4 });
link({ id: 'saw_harp_frame', station: 'workbench', skill: 'construction', lvl: 42, xp: 140, in: [['maple_plank', 4]], out: ['harp_frame', 1], tool: 'saw', verb: 'saw and shape', ticks: 5 });
link({ id: 'craft_lute', station: 'workbench', skill: 'construction', lvl: 18, xp: 60, in: [['lute_body', 1], ['instrument_strings', 4], ['tuning_pegs', 4]], out: ['lute', 1], tool: 'knife', verb: 'string', ticks: 4 });
link({ id: 'craft_fiddle', station: 'workbench', skill: 'construction', lvl: 32, xp: 95, in: [['fiddle_body', 1], ['instrument_strings', 4], ['tuning_pegs', 4], ['plank', 1]], out: ['fiddle', 1], tool: 'knife', verb: 'string', ticks: 4 });
link({ id: 'craft_harp', station: 'workbench', skill: 'construction', lvl: 48, xp: 150, in: [['harp_frame', 1], ['silk_strings', 8], ['tuning_pegs', 8], ['steel_bar', 1]], out: ['harp', 1], tool: 'knife', verb: 'string', ticks: 5 });

// ---------- every tool a skill needs can be made by another skill ----------
// Smithing makes the metal tools, Masonry the mortar, Fletching rods, quills, snares and staves,
// Weaving nets and robes; Construction pots and traps; Leatherworking hats; Runecrafting charged staves.
[['knife', 2, [['bronze_bar', 1]]], ['needle', 1, [['bronze_bar', 1]]], ['chisel', 3, [['bronze_bar', 1]]], ['tinderbox', 4, [['bronze_bar', 1]]],
 ['trowel', 5, [['bronze_bar', 1]]], ['spade', 6, [['bronze_bar', 1], ['plank', 1]]], ['saw', 8, [['bronze_bar', 1], ['plank', 1]]],
 ['tinker_tools', 15, [['iron_bar', 1], ['bronze_bar', 1]]], ['shears', 16, [['iron_bar', 1]]], ['blowpipe', 17, [['iron_bar', 1]]],
 ['lockpick', 18, [['iron_bar', 1]], 3], ['harpoon', 20, [['iron_bar', 2], ['plank', 1]]]
].forEach(([id, l, inp, n]) => link({ id: 'smith_tool_' + id, station: 'anvil', skill: 'smithing', lvl: l, xp: 12 + l * 1.5, in: inp, out: [id, n || 1], ticks: 4, verb: 'smith' }));
link({ id: 'carve_pestle', station: 'masonbench', skill: 'masonry', lvl: 3, xp: 10, in: [['limestone', 2]], out: ['pestle', 1], tool: 'chisel', verb: 'carve' });
link({ id: 'fletch_quill', station: 'fletch', skill: 'fletching', lvl: 1, xp: 3, in: [['feather', 1]], out: ['quill', 1], verb: 'cut' });
link({ id: 'fletch_rod', station: 'fletch', skill: 'fletching', lvl: 5, xp: 12, in: [['logs', 1], ['linen_thread', 1]], out: ['fishing_rod', 1], verb: 'make' });
link({ id: 'fletch_snare', station: 'fletch', skill: 'fletching', lvl: 3, xp: 8, in: [['logs', 1], ['linen_thread', 1]], out: ['snare', 1], verb: 'make' });
link({ id: 'fletch_oak_staff', station: 'fletch', skill: 'fletching', lvl: 20, xp: 30, in: [['oak_logs', 1]], out: ['oak_staff', 1], verb: 'carve' });
link({ id: 'weave_small_net', station: 'loom', skill: 'weaving', lvl: 8, xp: 18, in: [['linen_thread', 4]], out: ['small_net', 1], verb: 'knot' });
link({ id: 'weave_mage_hat', station: 'loom', skill: 'weaving', lvl: 15, xp: 30, in: [['wool_cloth', 2]], out: ['mage_hat', 1], verb: 'sew' });
link({ id: 'weave_mage_skirt', station: 'loom', skill: 'weaving', lvl: 19, xp: 42, in: [['wool_cloth', 3]], out: ['mage_skirt', 1], verb: 'sew' });
link({ id: 'weave_mage_robe', station: 'loom', skill: 'weaving', lvl: 22, xp: 55, in: [['wool_cloth', 4]], out: ['mage_robe', 1], verb: 'sew' });
link({ id: 'weave_stargazer_hat', station: 'loom', skill: 'weaving', lvl: 45, xp: 90, in: [['silk_cloth', 1], ['wool_cloth', 1], ['star_notes', 2]], out: ['stargazer_hat', 1], verb: 'sew' });
link({ id: 'craft_lobster_cage', station: 'workbench', skill: 'construction', lvl: 20, xp: 40, in: [['willow_logs', 2], ['linen_thread', 2]], out: ['lobster_cage', 1], tool: 'knife', verb: 'weave', ticks: 4 });
link({ id: 'craft_box_trap', station: 'workbench', skill: 'construction', lvl: 24, xp: 45, in: [['plank', 2], ['nails', 4]], out: ['box_trap', 1], tool: 'saw', verb: 'make', ticks: 4 });
link({ id: 'craft_navigator_hat', station: 'leatherbench', skill: 'leatherworking', lvl: 35, xp: 70, in: [['leather', 2], ['sailcloth', 1]], out: ['navigator_hat', 1], tool: 'needle', verb: 'sew', ticks: 4 });
link({ id: 'craft_explorer_hat', station: 'leatherbench', skill: 'leatherworking', lvl: 40, xp: 80, in: [['leather', 3], ['painted_sherd', 1]], out: ['explorer_hat', 1], tool: 'needle', verb: 'sew', ticks: 4 });
link({ id: 'craft_gale_staff', station: 'workbench', skill: 'runecraft', lvl: 30, xp: 75, in: [['oak_staff', 1], ['gale_rune', 30], ['sapphire', 1]], out: ['gale_staff', 1], verb: 'charge', ticks: 4 });
link({ id: 'craft_ember_staff', station: 'workbench', skill: 'runecraft', lvl: 40, xp: 100, in: [['oak_staff', 1], ['ember_rune', 30], ['ruby', 1]], out: ['ember_staff', 1], verb: 'charge', ticks: 4 });

// ---------- Diving and Weaving feed Weaving and Gemcutting ----------
item('pearl_necklace', 'Pearl necklace', ['amulet', '#f4f0f0'], 260, 'Three pearls on linen thread.', { equip: { slot: 'neck', def: 2, mag: 3 } });
item('wool_gloves', 'Wool gloves', ['gloves', '#e8e0d0'], 20, 'Warm, if not very tough.', { equip: { slot: 'hands', def: 1 } });
link({ id: 'craft_wool_gloves', station: 'loom', skill: 'weaving', lvl: 6, xp: 22, in: [['wool_cloth', 1]], out: ['wool_gloves', 1], tool: 'needle', verb: 'sew' });
link({ id: 'craft_pearl_necklace', station: 'gembench', skill: 'gemcutting', lvl: 28, xp: 70, in: [['pearl', 3], ['linen_thread', 1]], out: ['pearl_necklace', 1], tool: 'needle', verb: 'string' });

// ---------- Masonry feeds Construction: stone furniture needs real stone ----------
[['build_stone_hearth', 'stone_brick', 4], ['build_oak_altar', 'sandstone_block', 2], ['build_iron_range', 'granite_slab', 2],
 ['build_maple_altar', 'stone_pillar', 1], ['build_pool', 'granite_slab', 3]].forEach(([id, stone, n]) => {
  const r = RECIPES.find(x => x.id === id); if (r && !r.in.some(([i]) => i === stone)) r.in.push([stone, n]);
});

// ---------- Weaving feeds Sailing: bigger boats need sails ----------
if (typeof BOATS !== 'undefined') { if (BOATS[2]) BOATS[2].mats.push(['sailcloth', 2]); if (BOATS[3]) BOATS[3].mats.push(['sailcloth', 4]); }

// ---------- Farming feeds Weaving: grow flax (seeds turn up while picking it) ----------
def('flax_seed', 'Flax seed', ['seed', '#8a7a4a'], 3, { desc: 'Plant it in a garden patch to grow flax.' });
SEEDS.push(['flax_seed', 'Flax seed', '#8aa8d8']);
FARM.flax_seed = { id: 'flax_seed', lvl: 7, pxp: 9, hxp: 10, item: 'flax', mins: 12, name: 'Flax', col: '#8aa8d8' };
// (flax seed needs Farming 7, so Maud does not sell it on the island; the flax field drops it now and then)

// ---------- Candlemaking feeds Prayer: light a candle at any altar ----------
const CANDLE_PRAYER = { altar_candle: 60, beeswax_candle: 16, scented_candle: 24 };
const candleFor = () => Object.keys(CANDLE_PRAYER).sort((a, b) => CANDLE_PRAYER[b] - CANDLE_PRAYER[a]).find(id => invCount(id));
{
  const before = optionsAt;
  optionsAt = (tx, ty) => {
    const out = before(tx, ty); let o = World.obj(tx, ty); if (o && o.part) o = o.part;
    if (o && (o.t === 'altar' || o.t === 'shrine') && candleFor()) out.splice(1, 0, { label: 'Light-candle', name: objName(o), col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o, opt: 'candle' }) });
    return out;
  };
  const pray0 = prayAt;
  prayAt = (o, opt) => {
    if (opt !== 'candle') return pray0(o, opt);
    const c = candleFor(); if (!c) return;
    face(P, o.x, o.y); removeItem(c); P.kneel = performance.now();
    addXp('prayer', CANDLE_PRAYER[c]); maybeMote('prayer', CANDLE_PRAYER[c]); Sfx.play('chime'); fx(o.x, o.y, 'level', 14, '#ffd070');
    msg(`You light ${an(ITEMS[c].name.toLowerCase())} on the altar and say a prayer.`, 'dim');
  };
}

// ---------- Mycology, Diving and Foraging feed Herblore, whose draughts lift skilling levels ----------
[['green_thumb', "Green-thumb tonic", '#6ac048', 10, 40, 'wild_herb', 'button', ['farming', 'foraging'], 2, .05],
 ['steady_tonic', 'Steady-hand tonic', '#e8a040', 14, 45, 'wild_herb', 'chanterelle', ['gemcutting', 'tinkering', 'masonry'], 2, .05],
 ['nimble_tonic', 'Nimble tonic', '#e8d060', 18, 52, 'wild_herb', 'honeybloom', ['agility', 'thieving'], 3, .05],
 ['clear_eye', 'Clear-eye draught', '#4a4a7a', 24, 60, 'moonleaf', 'inkcap', ['scribing', 'astronomy'], 3, .05],
 ['deep_breath', 'Deep-breath tonic', '#e86a5a', 32, 72, 'moonleaf', 'coral', ['diving'], 3, .08],
 ['delvers_draught', "Delver's draught", '#7ae8c8', 38, 85, 'bloodthistle', 'ghostcap', ['spelunking', 'mycology'], 3, .06],
 ['silver_tongue', 'Silver-tongue tonic', '#d8d8e8', 44, 100, 'bloodthistle', 'pearl', ['merchanting', 'performance'], 4, .06]]
  .forEach(([id, name, col, l, xp, herb, sec, boost, b, p]) => {
    def(id, name, ['vial', col], 10 + l * 6, { drink: { boost, b, p }, desc: `A potion. Raises your ${boost.map(s => SKILL_NAME[s]).join(', ').replace(/, ([^,]*)$/, ' and $1')} for a while.` });
    RECIPES.push({ id: 'mix_' + id, station: 'mix', skill: 'herblore', lvl: l, xp, in: [['vial', 1], [herb, 1], [sec, 1]], out: [id, 1], ticks: 2, tool: 'pestle', verb: 'mix' });
    MIX_ITEMS.add(sec);
  });

// ---------- Merchanting buys from everyone: each trading post wants the other land's crafts ----------
// Long-press the trading post: a "Sell" line for each wanted thing you carry, for a good price and Merchanting xp.
const WANTS = {
  // Emberhollow wants what the Southreach makes
  emberhollow: ['wool_cloth', 'linen_cloth', 'woven_rug', 'tapestry', 'silk_cloth', 'tallow_candle', 'beeswax_candle', 'scented_candle', 'glass_bottle', 'stained_glass',
    'crystal_vase', 'stone_brick', 'millstone', 'marble_bust', 'gargoyle', 'star_chart', 'star_atlas', 'bound_book', 'illuminated_page', 'music_box', 'clockwork_mouse',
    'clockwork_bird', 'pearl', 'black_pearl', 'coral', 'sea_glass', 'sponge', 'chanterelle', 'ghostcap'],
  // Larkford wants what the old island makes
  larkford: ['plank', 'oak_plank', 'maple_plank', 'iron_bar', 'steel_bar', 'cooked_trout', 'cooked_salmon', 'cooked_lobster', 'cooked_swordfish', 'barley_ale', 'bramble_wine',
    'honey_mead', 'apple_cider', 'hop_bitter', 'dark_stout', 'moon_brandy', 'ember_porter', 'scroll_village', 'scroll_larkford', 'scroll_dock', 'scroll_fen',
    'scroll_dunes', 'scroll_highlands', 'leather', 'sapphire', 'emerald', 'ruby', 'diamond', 'hazelnuts', 'honeybloom', 'bronze_torc', 'burial_urn', 'carved_figure', 'ships_bell',
    'brass_compass', 'dig_journal', 'fox_fur', 'badger_fur', 'yew_logs', 'maple_logs'],
};
// anything a shop sells is left out, or you could buy it and sell it straight back for a profit
const SHOP_STOCK = new Set(Object.values(SHOPS).flatMap(sh => (sh.stock || []).map(x => Array.isArray(x) ? x[0] : x)));
for (const k in WANTS) WANTS[k] = WANTS[k].filter(id => ITEMS[id] && !SHOP_STOCK.has(id));
const wantedHere = o => [...new Set(P.inv.filter(s => s && WANTS[o.k] && WANTS[o.k].includes(s.id)).map(s => s.id))];
// A trading post pays well for what its town wants, but only as well as you know the trade: a beginner gets no more
// than the goods cost to make from shop wares (payOut), and Merchanting lifts that towards the full price, all of it
// by level 50. That is where brews, scrolls and the rest really earn: made yourself and taken where they are wanted.
const wareCoins = id => {
  const m = 1.5 + lvl('merchanting') * .004 + lvl('performance') * .002, full = Math.round((ITEMS[id].value || 1) * m), low = Math.min(full, payOut(id, m));
  return Math.max(1, Math.round(low + (full - low) * Math.min(1, (lvl('merchanting') - 1) / 49)));
};
// you pick each kind of thing to sell from the trading post's menu, so nothing you meant to keep goes by accident
function sellWares(o, id) {
  const n = invCount(id); if (!n || !wantedHere(o).includes(id)) { msg('You have none of that to sell here.'); return; }
  const coins = wareCoins(id) * n, xp = Math.max(2, (ITEMS[id].value || 1) / 6) * n;
  removeItem(id, n); giveItem('coins', coins); addXp('merchanting', xp); maybeMote('merchanting', xp); Sfx.play('coin'); fx(P.x, P.y, 'level', 10, '#e8b923');
  msg(`You sell ${n > 1 ? n + ' ' + (ITEMS[id].many || ITEMS[id].name.toLowerCase()) : an(ITEMS[id].name.toLowerCase())} for ${coins} coins.`, 'quest');
}
{
  const T = XOBJ.tradepost;
  T.more = (o, out) => { wantedHere(o).slice(0, 8).forEach((id, i) => out.splice(1 + i, 0, { label: 'Sell', name: `${ITEMS[id].name} (${invCount(id)})`, sub: ` for ${wareCoins(id)} each`, col: '#ffa94a', fn: () => setGoal({ kind: 'obj', obj: o, opt: 'wares', id }) })); };
  const use0 = T.use;
  T.use = (o, g) => { if (g && g.opt === 'wares') { face(P, o.x, o.y); sellWares(o, g.id); } else use0(o, g); };
  const desc0 = T.desc;
  T.desc = o => `${desc0(o)} They also buy ${o.k === 'larkford' ? 'planks, bars, cooked fish, drink, cut gems and old finds' : 'cloth, candles, glass, cut stone, books, clockwork and pearls'} for a good price.`;
}

// ---------- the Skills tab says how each skill links to others ----------
const LINKS = {
  glassblowing: 'Vials for Herblore, lenses for Tinkering and Astronomy. Soda ash can be burnt from seaweed on any fire (Firemaking).',
  masonry: 'Bricks, blocks and slabs for Construction; chalk for Warding.',
  weaving: 'Strings for instruments, nets and mage robes. Thread for instruments (Construction) and jewellery (Gemcutting), sailcloth for bigger boats (Sailing), wicks for Candlemaking. Grow flax with Farming.',
  gemcutting: 'Gems from Mining, Spelunking and Archaeology; cut gems for Construction, Runecrafting staves, pearl necklaces and the Larkford trading post.',
  tinkering: 'Takes bars from Smithing, lenses from Glassblowing and candles. Makes the diving helmet, lantern and spyglass.',
  scribing: 'Reeds from the fen or logs from Woodcutting make paper; ink from Mycology. Write up finds (Archaeology) and star charts (Astronomy).',
  candlemaking: 'Light for Spelunking; light candles at an altar for Prayer.',
  diving: 'Oysters for Cooking and young animals, pearls for Gemcutting, seaweed for Glassblowing, coral for Herblore. Agility lets you stay down longer.',
  spelunking: 'Crystal for Glassblowing and Gemcutting; trains Agility too. Needs light from Candlemaking or Tinkering.',
  mycology: 'Mushrooms for Cooking, Herblore and Scribing ink; glowcaps for candles; ghostcaps for wards.',
  astronomy: 'Each new constellation lifts a skill for a while. Star charts go to Scribing for a star atlas.',
  performance: 'Instruments are built from strings (Weaving), pegs (Fletching) and a sawn body (Construction), then strung at a workbench (Construction). Townsfolk walk up and tip you, so play where people are. A good performer gets better prices from traders (Merchanting).',
  warding: 'Banishing lights also trains Prayer.',
  merchanting: "Each trading post also buys the other land's crafts, brews and scrolls: long-press the post to sell them. It pays more as your Merchanting rises, up to level 50.",
};
{ const tips0 = UI.skillTips; UI.skillTips = function (s) { const t = tips0.call(this, s); return LINKS[s] ? `${t} ${LINKS[s]}` : t; }; }

// ---------- the level a thing in the world needs (Tutorial Island keeps only level-1 things) ----------
function objLevel(o) {
  const t = o.t, k = o.k;
  if (t === 'tree') return TREES[k] ? TREES[k].lvl : 1;
  if (t === 'rock') return ROCKS[k] ? ROCKS[k].lvl : 1;
  if (FORAGE[t]) return FORAGE[t].lvl;
  if (t === 'fish') return FISHING[k] ? Math.min(...FISHING[k].fish.map(f => f[1])) : 1;
  if (t === 'stall') return STALLS[k] ? STALLS[k].lvl : 1;
  if (t === 'gob_chest') return CHEST_LVL;
  if (t === 'runealtar') return RC[k] ? RC[k].lvl : 1;
  if (t === 'digspot') return DIGS[k] ? DIGS[k].lvl : 1;
  if (t === 'wreck') return WRECKS[k] ? WRECKS[k].lvl : 1;
  if (t === 'seamark') return CHARTS[k] ? CHARTS[k].lvl : 1;
  if (t === 'cargodrop' || t === 'berth') return ISLES[k] ? ZONES[ISLES[k].zone].lvl : 1;
  if (t === 'zonebuoy') return 1;
  if (t === 'wisp') return WISPS[k] ? WISPS[k][0] : 1;
  if (t === 'hotspot') return HOUSE[k] ? HOUSE[k].tiers[0].lvl : 1;
  if (NODES[t] && NODES[t].kinds[k]) return NODES[t].kinds[k].lvl;
  if (o.agil) return o.agil.c.lvl;
  if (o.cave) return o.cave.c.lvl;
  return 1;
}

// ---------- linked-skill lessons: three little quests on Tutorial Island where one skill feeds the next ----------
// Each is a list of steps; a step finishes when its event happens (qEvent, called from addItem, equipItem, eat, the
// fire catching and a busking tip). They open once First Steps is done, from the giver's Talk-to.
QUESTS.push({ id: 'grad', name: "The Islander's trial", kind: 'tut', done: 3, text: ['Finish the island task board, then speak to Harbourmaster Quint on the east dock.',
  'Beat the goblin chief at his hut in Redfang Camp, in the hills to the north-east. Bring food!', 'Bring Harbourmaster Quint something cooked to eat, a bronze bar and some logs.', "Complete! Reward: the Islander's sash, and a place on the first ship to the mainland."] });
const LINKED = [
  { id: 'ore', name: 'Ore to armour', giver: 'smith', where: 'at the smithy', reward: [['bronze_shield', 1], ['coins', 60]],
    hello: ['Want to see a rock become a helmet? It takes three trades: mining, smelting and smithing.', 'Bring the ore up from the mine, make a bar at my furnace, and hammer it into something at my anvil. Then put it on.'],
    steps: [
      ['get', id => id === 'copper_ore', 'Mine a copper ore at the mine, north of the village.'],
      ['get', id => id === 'tin_ore', 'Mine a tin ore at the mine.'],
      ['get', id => id === 'bronze_bar', 'Smelt the copper and tin into a bronze bar at the furnace in the smithy.'],
      ['get', id => /^bronze_/.test(id) && !!ITEMS[id].equip, 'Hammer the bar into something you can wear or wield at the anvil in the smithy.'],
      ['wear', id => /^bronze_/.test(id), 'Wear or wield the bronze piece you made.']] },
  { id: 'song', name: 'A song for supper', giver: 'cook', where: 'in the inn kitchen', reward: [['cooked_chicken', 3], ['coins', 40]],
    hello: ['Hungry? In this village a tune buys a meal. Get yourself an instrument, play for the folk at the bandstand in Larkford, and see what they give you.', 'Then cook yourself a proper supper and eat it. Music, money, food: that is how a wanderer gets by.'],
    steps: [
      ['get', id => ['reed_pipe', 'lute', 'fiddle', 'harp'].includes(id), 'Get an instrument. Bard Lirra in Larkford sells them.'],
      ['tip', () => true, 'Play at the bandstand in Larkford until someone drops a coin in your hat.'],
      ['get', isCookedFood, 'Cook something to eat, on a range or a fire.'],
      ['eat', () => true, 'Eat your supper.']] },
  { id: 'land', name: 'Living off the land', giver: 'forager', where: "in the Forager's Glade", reward: [['berry_seed', 3], ['coins', 30]],
    hello: ['Out in the wilds there is no inn. You pick what grows, burn what falls, and catch what swims.', 'Pick some berries, chop logs and light your own fire, then catch a shrimp and cook it on that fire. Eat well.'],
    steps: [
      ['get', id => id === 'berries', "Pick berries from a bramble in the Forager's Glade."],
      ['get', id => id === 'logs', 'Chop some logs from a tree.'],
      ['fire', () => true, 'Light a fire: use your tinderbox on the logs in your bag.'],
      ['get', id => id === 'raw_shrimp', 'Net a shrimp. Old Gil at the lake can lend you a net.'],
      ['get', id => id === 'cooked_shrimp', 'Cook the shrimp on your fire.'],
      ['eat', () => true, 'Eat it.']] },
  { id: 'trade', name: 'Buying and selling', giver: 'shopkeeper', where: 'in the general store', reward: [['coins', 50]],
    hello: ['Coins make the world go round. Every shop buys as well as sells, but a shop pays less than it charges, so do not sell what you will want back.', 'Things that took skill to make fetch more than things you just picked up. Sell me something, then buy something. Anything.'],
    steps: [
      ['sell', () => true, 'Sell something to a shop: open the shop, then tap an item in your bag.'],
      ['buy', () => true, 'Buy something from any shop.']] },
  { id: 'pit', name: 'A taste of danger', giver: 'slayer', where: 'at the Practice Yard', reward: [['cooked_shrimp', 3], ['coins', 40]],
    hello: ['Out in the world some beasts will not wait for you to swing first. Better to learn that here.', 'The practice pit, just west of the yard, is full of rats that bite first. Beat one, then eat to heal up. If they knock you out, you lose nothing in there.'],
    steps: [
      ['kill', m => m.def && m.def.pit, 'Beat a pit rat in the practice pit, west of the Practice Yard. They attack first!'],
      ['eat', () => true, 'Eat something to heal up.']] },
];
for (const L of LINKED) {
  const who = NPCS[L.giver].name, rw = L.reward.map(([id, n]) => `${n > 1 ? n + ' ' : ''}${ITEMS[id].name.toLowerCase()}`).join(' and ');
  // states: 0 not started, 1..n on step n, n+1 go back to the giver, n+2 done
  QUESTS.push({ id: L.id, name: L.name, kind: 'tut', done: L.steps.length + 2, linked: L,
    text: [`Speak to ${who} ${L.where} to begin (after First Steps).`, ...L.steps.map(s => s[2]), `Go back to ${who} ${L.where}.`, `Complete! Reward: ${rw}.`] });
  // the giver's Talk-to offers the quest, reminds you of the step you're on, and hands over the reward
  const d = NPCS[L.giver], ti = d.opts.indexOf('Talk-to'), talk0 = d.act[ti];
  d.act[ti] = (...a) => {
    const q = P.quests[L.id] || 0, N = who;
    if ((P.quests.first || 0) < 8 || q === L.steps.length + 2) return talk0(...a);
    if (q === 0) UI.talk(N, L.hello, () => { P.quests[L.id] = 1; questMsg(`Quest started: ${L.name}. ${L.steps[0][2]}`); qHeld(L); });
    else if (q > L.steps.length) UI.talk(N, ['There, you did it. That is how one trade feeds the next.'], () => { for (const [id, n] of L.reward) giveItem(id, n); P.quests[L.id] = L.steps.length + 2; questMsg(`Quest complete: ${L.name}!`); if (!G.fast) Sfx.play('level'); });
    else UI.talk(N, ['Keep at it.', L.steps[q - 1][2]]);
  };
}
// day and night: the first dusk and the first dawn each bring a tip
setInterval(() => {
  if (typeof P === 'undefined' || !P || G.paused || typeof Render === 'undefined' || !Render.renderer || P.x >= 141) return; // (no sky underground)
  if (Render.night > .6 && !P.flags.tipNight) { P.flags.tipNight = 1; msg('Night is falling. Lamps along the paths light the way, and a fire gives light and warmth. A whole day and night pass in about twenty minutes.', 'quest'); }
  else if (Render.night < .15 && P.flags.tipNight && !P.flags.tipDay) { P.flags.tipDay = 1; msg('The sun is up again. Nothing on the island stops at night: work by lamplight, or wait for the day if you like to see far.', 'quest'); }
}, 3000);
// something happened that a lesson step might be waiting for: 'get' (an item came into your bag), 'wear', 'eat', 'fire', 'tip', 'sell', 'buy', 'kill'
// a 'get' step you can already meet (the thing is in your bag or worn) ticks itself straight away
function qHeld(L) {
  const has = f => P.inv.some(s => s && f(s.id)) || Object.values(P.equip).some(e => e && f(e));
  for (let q = P.quests[L.id] || 0, s = L.steps[q - 1]; s && s[0] === 'get' && has(s[1]); q = P.quests[L.id], s = L.steps[q - 1]) {
    P.quests[L.id] = q + 1; questMsg(q + 1 > L.steps.length ? `${L.name}: done! Go back to ${NPCS[L.giver].name} ${L.where}.` : `${L.name}: done! Next: ${L.steps[q][2]}`);
  }
}
function qEvent(ev, id) {
  if (ev === 'kill' && P.quests.grad === 1 && id && id.type === 'goblin_chief') { P.quests.grad = 2; if (!G.fast) Sfx.play('chime'); questMsg("The Islander's trial: the goblin chief is beaten! Now bring Harbourmaster Quint something cooked, a bronze bar and some logs."); }
  for (const L of LINKED) {
    const q = P.quests[L.id] || 0, s = L.steps[q - 1]; if (!s || s[0] !== ev || !s[1](id)) { if (s && s[0] === 'get') qHeld(L); continue; } // (older saves stuck on a step they already meet catch up)
    P.quests[L.id] = q + 1; if (!G.fast) Sfx.play('chime');
    questMsg(q + 1 > L.steps.length ? `${L.name}: done! Go back to ${NPCS[L.giver].name} ${L.where}.` : `${L.name}: done! Next: ${L.steps[q][2]}`);
    qHeld(L);
  }
}

// ---------- the job board in the town square: a goblin bounty you can take again and again ----------
// Something to earn coins with on the island, to try out the shops. It is not part of any lesson or the trial, and
// nothing on the task board needs it. Take the job, kill the goblins (any goblin counts), come back and collect.
const BOUNTY = { n: 5, coins: 60 };
const bounty = () => P.flags.bounty; // null, or { left } while a job is on (left 0: done, waiting to be paid)
XKILL.push(m => {
  const b = bounty(); if (!b || !b.left || !/^goblin/.test(m.type)) return;
  b.left--; msg(b.left ? `Goblin bounty: ${b.left} more to go.` : 'Goblin bounty: that is all of them. Collect your coins at the job board in the town square.', 'quest');
});
XOBJ.noticeboard = {
  name: () => 'Job board', verb: () => bounty() && !bounty().left ? 'Collect-bounty' : 'Read',
  desc: () => 'The town job board, with notices pinned all over it. Someone always wants goblins dealt with.',
  use: (o, g) => {
    const b = bounty(); if (g.opt == null && b && !b.left) g = { opt: 'collect' };
    if (g.opt === 'take') { if (b) { msg('You already have the goblin bounty.'); return; } P.flags.bounty = { left: BOUNTY.n }; Sfx.play('blip');
      UI.talk('Job board', [`GOBLIN BOUNTY. ${BOUNTY.n} goblins, ${BOUNTY.coins} coins, paid at this board. Any goblin will do: Redfang Camp to the north-east, or Mudfoot Camp to the south-east.`, 'You take a tally slip from the board. (You can take the job again as often as you like.)']); return; }
    if (g.opt === 'collect') { if (!b || b.left) return; P.flags.bounty = null; giveItem('coins', BOUNTY.coins); Sfx.play('coin'); fx(o.x, o.y, 'level', 8, '#e8b923');
      P.flags.bountyN = (P.flags.bountyN || 0) + 1; msg(`You hand in your tally slip and collect ${BOUNTY.coins} coins. (Bounties done: ${P.flags.bountyN}.)`, 'quest'); UI.dirty = true; return; }
    const i = Math.floor(Math.random() * NOTICES.length);
    UI.talk('Job board', [b ? (b.left ? `Your goblin bounty: ${b.left} of ${BOUNTY.n} goblins still to go.` : 'Your goblin bounty is done. Collect your coins here.') : `GOBLIN BOUNTY: ${BOUNTY.n} goblins for ${BOUNTY.coins} coins. Take the job from the board whenever you like.`, NOTICES[i]]);
  },
  more: (o, out, name) => {
    const b = bounty(), go = opt => () => setGoal({ kind: 'obj', obj: o, opt });
    if (!b) out.push({ label: 'Take-bounty', name, col: '#6fe0e8', fn: go('take') });
    else if (!b.left) out.push({ label: 'Read', name, col: '#6fe0e8', fn: go('read') });
  },
};
