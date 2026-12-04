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

// ---------- Scribing's reeds, Construction's planks, Weaving's thread and Smithing's steel make instruments (Crafting) for Performance ----------
link({ id: 'craft_reed_pipe', station: 'workbench', skill: 'crafting', lvl: 3, xp: 12, in: [['reeds', 3]], out: ['reed_pipe', 1], tool: 'knife', verb: 'carve' });
link({ id: 'craft_lute', station: 'workbench', skill: 'crafting', lvl: 18, xp: 60, in: [['oak_plank', 2], ['linen_thread', 2]], out: ['lute', 1], tool: 'knife', verb: 'make', ticks: 4 });
link({ id: 'craft_fiddle', station: 'workbench', skill: 'crafting', lvl: 32, xp: 95, in: [['maple_plank', 2], ['linen_thread', 3]], out: ['fiddle', 1], tool: 'knife', verb: 'make', ticks: 4 });
link({ id: 'craft_harp', station: 'workbench', skill: 'crafting', lvl: 48, xp: 150, in: [['maple_plank', 3], ['linen_thread', 4], ['steel_bar', 1]], out: ['harp', 1], tool: 'knife', verb: 'make', ticks: 5 });

// ---------- Diving and Weaving feed Crafting ----------
item('pearl_necklace', 'Pearl necklace', ['amulet', '#f4f0f0'], 260, 'Three pearls on linen thread.', { equip: { slot: 'neck', def: 2, mag: 3 } });
item('wool_gloves', 'Wool gloves', ['gloves', '#e8e0d0'], 20, 'Warm, if not very tough.', { equip: { slot: 'hands', def: 1 } });
link({ id: 'craft_wool_gloves', station: 'workbench', skill: 'crafting', lvl: 6, xp: 22, in: [['wool_cloth', 1]], out: ['wool_gloves', 1], tool: 'needle', verb: 'sew' });
link({ id: 'craft_pearl_necklace', station: 'workbench', skill: 'crafting', lvl: 28, xp: 70, in: [['pearl', 3], ['linen_thread', 1]], out: ['pearl_necklace', 1], tool: 'needle', verb: 'string' });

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
if (SHOPS.weave && !SHOPS.weave.stock.includes('flax_seed')) SHOPS.weave.stock.push('flax_seed');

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
    'honey_mead', 'apple_cider', 'leather', 'sapphire', 'emerald', 'ruby', 'diamond', 'hazelnuts', 'honeybloom', 'bronze_torc', 'burial_urn', 'carved_figure', 'ships_bell',
    'brass_compass', 'dig_journal', 'fox_fur', 'badger_fur', 'yew_logs', 'maple_logs'],
};
// anything a shop sells is left out, or you could buy it and sell it straight back for a profit
const SHOP_STOCK = new Set(Object.values(SHOPS).flatMap(sh => (sh.stock || []).map(x => Array.isArray(x) ? x[0] : x)));
for (const k in WANTS) WANTS[k] = WANTS[k].filter(id => ITEMS[id] && !SHOP_STOCK.has(id));
const wantedHere = o => [...new Set(P.inv.filter(s => s && WANTS[o.k] && WANTS[o.k].includes(s.id)).map(s => s.id))];
const wareCoins = id => Math.round((ITEMS[id].value || 1) * (1.5 + lvl('merchanting') * .004 + lvl('performance') * .002));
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
  weaving: 'Thread for instruments and jewellery (Crafting), sailcloth for bigger boats (Sailing), wicks for Candlemaking. Grow flax with Farming.',
  gemcutting: 'Gems from Mining, Spelunking and Archaeology; cut gems for Construction, Crafting and the Larkford trading post.',
  tinkering: 'Takes bars from Smithing, lenses from Glassblowing and candles. Makes the diving helmet, lantern and spyglass.',
  scribing: 'Reeds from the fen or logs from Woodcutting make paper; ink from Mycology. Write up finds (Archaeology) and star charts (Astronomy).',
  candlemaking: 'Light for Spelunking; light candles at an altar for Prayer.',
  diving: 'Oysters for Cooking and young animals, pearls for Crafting, seaweed for Glassblowing, coral for Herblore. Agility lets you stay down longer.',
  spelunking: 'Crystal for Glassblowing and Gemcutting; trains Agility too. Needs light from Candlemaking or Tinkering.',
  mycology: 'Mushrooms for Cooking, Herblore and Scribing ink; glowcaps for candles; ghostcaps for wards.',
  astronomy: 'Each new constellation lifts a skill for a while. Star charts go to Scribing for a star atlas.',
  performance: 'Instruments come from Crafting. A good performer gets better prices from traders (Merchanting).',
  warding: 'Banishing lights also trains Prayer.',
  merchanting: "Each trading post also buys the other land's crafts: long-press the post to sell them.",
};
{ const tips0 = UI.skillTips; UI.skillTips = function (s) { const t = tips0.call(this, s); return LINKS[s] ? `${t} ${LINKS[s]}` : t; }; }
