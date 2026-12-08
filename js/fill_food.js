'use strict';
// Emberhollow - group C (food): Fishing, Cooking, Foraging, Farming, Brewing, Herblore, Mycology, Animal Husbandry
// filled out from 1 to 99 (docs/PROGRESSION.md). Everything here is a definition only: nothing is placed in the world,
// and no island shop stocks it. Nodes, spots and animals carry a region code ('SR','SC','CP','FM','SW','DD') so the
// mainland map can place them later. Ids from other groups' files appear only as recipe inputs and crop yields.
// Our own twists throughout: fish with side uses (eel oil, glassfin scales), potions that ward off frost and fire or
// light your way underground, brews aged in heartwood casks, pigs that root truffles for Mycology, frost yaks and
// starfleece sheep, compost grown from glowing fungus.
{
const ADD = (s, l, t) => (XUNLOCK[s] = XUNLOCK[s] || []).push([l, t]);
const once = (id, ...a) => { if (!ITEMS[id]) def(id, ...a); };
const CLAYC = '#b8643a';

// ============================== FISHING ==============================
// key, name, icon, raw colour, cooked colour, Cooking level, cook xp, heals, stop-burning level, value, desc of the cooked fish, extras
const FISH = [
  ['sprats', 'sprats', 'shrimp', '#a8c0d0', '#d8a060', 3, 35, 4, 32, 5, 'A handful of little fried sprats, crisp to the tail.'],
  ['perch', 'perch', 'fish', '#7a9a5a', '#c89a50', 10, 45, 5, 40, 10, 'Striped lake perch, pan-fried.'],
  ['crayfish', 'crayfish', 'lobster', '#7a4a3a', '#d8603a', 12, 50, 5, 42, 12, 'Fen crayfish, boiled pink. Fiddly, but sweet.'],
  ['eel', 'eel', 'fish', '#4a5a3a', '#8a6a3a', 22, 80, 8, 55, 24, 'A fat Mistfen eel, smoked over the coals.'],
  ['mackerel', 'mackerel', 'fish', '#4a7aa8', '#b88a4a', 32, 100, 10, 64, 40, 'Oily blue mackerel off the Saltcliff banks.'],
  ['halibut', 'halibut', 'fish', '#b8b0a0', '#e0c090', 50, 160, 16, 82, 150, 'A thick white halibut steak. One of the best eats on the coast.'],
  ['pikecarp', 'pike-carp', 'fish', '#6a8a6a', '#a8884a', 54, 150, 15, 86, 130, 'Frostmere lake fish: all teeth when raw, all flake when cooked.'],
  ['icecod', 'ice cod', 'fish', '#c8e0f0', '#e8d0a0', 66, 190, 18, 92, 210, 'Cod from under the Frostmere ice. It stays cool on the hottest day.', { cool: 1 }],
  ['embereel', 'ember eel', 'fish', '#c8402a', '#ff8a3a', 75, 215, 20, 96, 300, 'An eel from the lava vents, still faintly glowing. Warms you right through.', { warm: 1 }],
  ['marlin', 'marlin', 'swordfish', '#3a5a9a', '#c88a5a', 82, 230, 22, 99, 420, 'A deep-sea marlin steak, as long as your forearm.'],
  ['glassfin', 'glassfin', 'fish', '#c8f0f0', '#e8e0c8', 88, 240, 23, 99, 520, 'Crater-lake glassfin: you can see the bones through it before it cooks.'],
  ['trench_angler', 'trench angler', 'fish', '#2a2a4a', '#8a7ab0', 94, 260, 25, 99, 700, 'The lure on its head still glows a little. The best food there is.', { glow: 1 }],
];
for (const [k, n, tpl, rc, cc, l, xp, heal, stop, v, desc, ex] of FISH) {
  once('raw_' + k, 'Raw ' + n, [tpl, rc], v, { desc: 'Raw ' + n + '. Cook it before you eat it.' });
  once('cooked_' + k, 'Cooked ' + n, [tpl, cc], v * 1.5, Object.assign({ heal, desc: desc + ` Heals ${heal}.` }, ex || {}));
  RECIPES.push({ id: 'cook_' + k, station: 'range', skill: 'cooking', lvl: l, xp, in: [['raw_' + k, 1]], out: ['cooked_' + k, 1], ticks: 4, stop, verb: 'cook' });
}
// fishing gear for the far waters (sold by the Anglers' Lodge and the regional tackle shops later)
once('big_net', 'Big net', ['net', '#8a7a5a'], 40, { desc: 'A wide weighted net for shoals of mackerel. Two people\'s worth of net, if you ask the fish.' });
once('ice_rod', 'Ice rod', ['rod', '#a8d0e8'], 180, { desc: 'A short stiff rod and an ice auger. For fishing through a hole in the Frostmere ice.' });
once('emberproof_rod', 'Emberproof rod', ['rod', '#c8502a'], 320, { desc: 'Iron-ringed, with a line of drawn wire. Lava does not burn through it. Usually.' });
once('glass_net', 'Glass-thread net', ['net', '#c8f0f0'], 400, { desc: 'Woven from fine glass thread, so the glassfin cannot see it coming.' });
once('deep_harpoon', 'Deep harpoon', ['harpoon', '#3a4a7a'], 600, { desc: 'A weighted harpoon with a long line, for the trenches of the Drowned Deep.' });
// new kinds of fishing spot (o.t 'fish', o.k = the key). Not placed: the mainland map will put them out by region.
Object.assign(FISHING, {
  shoal: { act: 'Net', tool: 'small_net', base: .3, region: 'SR', fish: [['raw_sprats', 5, 15], ['raw_shrimp', 1, 10]] },
  bait: { act: 'Bait', tool: 'fishing_rod', base: .27, region: 'SR', fish: [['raw_perch', 10, 30], ['raw_eel', 25, 60]] },
  fencage: { act: 'Cage', tool: 'lobster_cage', base: .25, region: 'SR', fish: [['raw_crayfish', 15, 35]] },
  bignet: { act: 'Big-net', tool: 'big_net', base: .22, region: 'SC', fish: [['raw_mackerel', 35, 70], ['raw_sprats', 5, 15]] },
  lakerod: { act: 'Rod', tool: 'fishing_rod', base: .17, region: 'FM', fish: [['raw_pikecarp', 55, 110]] },
  cliffharpoon: { act: 'Harpoon', tool: 'harpoon', base: .15, region: 'SC', fish: [['raw_halibut', 62, 118]] },
  icehole: { act: 'Ice-fish', tool: 'ice_rod', base: .14, region: 'FM', fish: [['raw_icecod', 68, 125]] },
  lavavent: { act: 'Fish', tool: 'emberproof_rod', base: .12, region: 'CP', fish: [['raw_embereel', 74, 135]] },
  deepsea: { act: 'Harpoon', tool: 'harpoon', base: .11, region: 'SC', sea: true, fish: [['raw_marlin', 80, 140]] },
  craterlake: { act: 'Net', tool: 'glass_net', base: .1, region: 'SW', fish: [['raw_glassfin', 86, 145]] },
  trench: { act: 'Harpoon', tool: 'deep_harpoon', base: .08, region: 'DD', fish: [['raw_trench_angler', 92, 160]] },
});
ADD('fishing', 35, 'Use a big net'); ADD('fishing', 60, "Anglers' Lodge (Port Varrow)"); ADD('fishing', 68, 'Use an ice rod');
ADD('fishing', 74, 'Use an emberproof rod'); ADD('fishing', 99, 'Fishing mastery cloak'); ADD('fishing', 86, 'Use a glass-thread net'); ADD('fishing', 92, 'Use a deep harpoon');
// companions can eat the new catch
if (typeof FEED !== 'undefined') Object.assign(FEED, { raw_sprats: 7, raw_perch: 10, raw_crayfish: 12, raw_eel: 18, raw_mackerel: 24, raw_pikecarp: 36, raw_halibut: 42, raw_icecod: 46, raw_embereel: 50, raw_marlin: 56, raw_glassfin: 60, raw_trench_angler: 70 });
// side uses of the catch (our own twist): eel oil for lamps, glassfin scales for glassblowers, crayfish shell grit for the soil
once('eel_oil', 'Eel oil', ['jar', '#a8902a'], 20, { desc: 'Rendered from Mistfen eels. Lamp-makers and candlemakers swear by it: it burns clean and long.' });
once('glassfin_scales', 'Glassfin scales', ['dust', '#d8f8f8'], 90, { desc: 'Scraped from a raw glassfin. Melted into glass, they give a lens a faint shimmer.' });
once('shell_grit', 'Shell grit', ['dust', '#e8d0c0'], 6, { desc: 'Crushed crayfish shell. Worked into compost, it sweetens the soil.' });

// ============================== FARM ANIMALS: meat, milk, eggs, wool (Animal Husbandry) ==============================
once('raw_mutton', 'Raw mutton', ['meat', '#c87a6a'], 6, { desc: 'From the farm\'s old ewes.' });
once('cooked_mutton', 'Cooked mutton', ['meat', '#8a5030'], 10, { heal: 5 });
once('raw_goose', 'Raw goose', ['meat', '#e8c0a8'], 14, { desc: 'A plump Mistfen goose.' });
once('cooked_goose', 'Roast goose', ['meat', '#b87a3a'], 22, { heal: 8 });
once('raw_pork', 'Raw pork', ['meat', '#e8a0a0'], 18, {});
once('cooked_pork', 'Cooked pork', ['meat', '#b8704a'], 28, { heal: 10 });
RECIPES.push({ id: 'cook_mutton', station: 'range', skill: 'cooking', lvl: 8, xp: 40, in: [['raw_mutton', 1]], out: ['cooked_mutton', 1], ticks: 4, stop: 36, verb: 'cook' });
RECIPES.push({ id: 'cook_goose', station: 'range', skill: 'cooking', lvl: 20, xp: 70, in: [['raw_goose', 1]], out: ['cooked_goose', 1], ticks: 4, stop: 52, verb: 'roast' });
RECIPES.push({ id: 'cook_pork', station: 'range', skill: 'cooking', lvl: 32, xp: 95, in: [['raw_pork', 1]], out: ['cooked_pork', 1], ticks: 4, stop: 62, verb: 'cook' });
once('goose_egg', 'Goose egg', ['egg', '#f0ece0'], 12, { desc: 'Twice the size of a hen egg, and twice the temper behind it.' });
once('ember_egg', 'Ember egg', ['egg', '#e8803a'], 60, { desc: 'Laid by a Cinderpeak ember hen. It never goes cold, so it cooks itself in the pan.' });
once('goat_milk', 'Goat milk', ['pail', '#f8f4e8'], 12, { drink: { heal: 4 }, desc: 'Rich goat milk. Heals 4, and you keep the pail.' });
once('yak_milk', 'Yak milk', ['pail', '#f0e8d0'], 40, { drink: { heal: 6 }, desc: 'Thick, faintly sweet milk from a frost yak. Heals 6.' });
once('deep_cream', 'Deep cream', ['cream', '#d8f0f0', '#3a6a8a'], 150, { heal: 6, desc: 'Cream from the kelp-fed sea cows of the Drowned Deep. It tastes of salt and starlight.' });
once('goat_cheese', 'Goat cheese', ['cheese', '#f4f0e0'], 40, { heal: 4, desc: 'Crumbly white goat cheese.' });
once('yak_butter', 'Yak butter', ['butter', '#f0d890'], 70, { heal: 3, desc: 'Yellow yak butter. Frostmere folk put it in their tea.' });
once('fine_wool', 'Fine wool', ['wool', '#fffaf0'], 30, { desc: 'The softest fleece from a well-fed sheep, sorted by hand.' });
once('mohair', 'Highland mohair', ['wool', '#e8dcc0'], 80, { desc: 'Long silky hair from Saltcliff highland goats. Weavers pay well for it.' });
once('goose_down', 'Goose down', ['feather', '#f8f8f0'], 45, { desc: 'Soft down from Mistfen geese. Fills a pillow, or a sea-cloak.' });
once('frost_wool', 'Frost wool', ['wool', '#c8e0f0'], 180, { desc: 'Frost yak wool. Snow will not settle on cloth woven from it.' });
once('star_fleece', 'Star fleece', ['wool', '#e8e0ff'], 400, { desc: 'From the starfleece sheep of the Waste. It glitters in the dark.' });
once('truffle', 'Earth truffle', ['shroom', '#4a3a2a'], 120, { heal: 3, desc: 'Rooted up by a pig. Cooks and mycologists both want it.' });
// feed, mixed at a feed bin (station 'feedbin', not placed yet)
once('chicken_feed', 'Chicken feed', ['flour', '#d8c070'], 3, { desc: 'Cracked barley. Well-fed hens lay more often.' });
once('cattle_mash', 'Cattle mash', ['flour', '#a8905a'], 8, { desc: 'Barley and apple mash. A cow fed on it gives cream-rich milk.' });
once('pig_swill', 'Pig swill', ['stew', '#6a5a3a', CLAYC], 4, { desc: 'Burnt food scraped into a bucket. The pigs think it is a feast.' });
once('goat_browse', 'Goat browse', ['herb', '#7a8a4a'], 6, { desc: 'Bark and herbs, bundled. Goats prefer it to grass, and to your sleeves.' });
once('ember_feed', 'Ember feed', ['flour', '#e8702a'], 60, { desc: 'Barley warmed with emberroot. Ember hens will not lay without it.' });
once('yak_fodder', 'Yak fodder', ['flour', '#c8d8e0'], 90, { desc: 'Barley and snowcap, pressed into a block. Frost yaks graze on nothing else in winter.' });
once('kelp_bale', 'Kelp bale', ['herb', '#3a6a4a'], 120, { desc: 'Kelp bound into a bale, for the sea cows of the Deep.' });
once('chick', 'Chick', ['egg', '#f8e060'], 15, { desc: 'A fluffy chick. Put it in a hen house of your own and it grows into a layer.' });
once('prize_ribbon', 'Prize ribbon', ['amulet', '#3a6ad8'], 500, { desc: 'Best in Show, from the Varrow county fair. Hang it in your farmstead.' });
const FB = (id, l, xp, ins, out, verb) => RECIPES.push({ id: 'husb_' + id, station: 'feedbin', skill: 'husbandry', lvl: l, xp, in: ins, out, ticks: 3, verb: verb || 'mix' });
FB('chicken_feed', 2, 5, [['barley', 2]], ['chicken_feed', 4], 'crack');
FB('hatch_chick', 5, 14, [['egg', 1], ['chicken_feed', 2]], ['chick', 1], 'hatch');
RECIPES[RECIPES.length - 1].hide = true; ADD('husbandry', 5, 'Hatch chicks from eggs'); // the guide shows the line, not a bare 'Chick'
FB('cattle_mash', 10, 12, [['barley', 2], ['crab_apple', 1]], ['cattle_mash', 3]);
FB('pig_swill', 13, 8, [['burnt_food', 2]], ['pig_swill', 1], 'scrape');
FB('goat_browse', 18, 16, [['logs', 1], ['wild_herb', 1]], ['goat_browse', 3], 'bundle');
FB('fine_wool', 30, 25, [['wool', 3]], ['fine_wool', 1], 'sort');
FB('ember_feed', 46, 45, [['ember_root', 1], ['barley', 2]], ['ember_feed', 4], 'warm');
FB('yak_fodder', 66, 70, [['snowcap', 1], ['barley', 3]], ['yak_fodder', 4], 'press');
FB('kelp_bale', 86, 95, [['kelp', 4]], ['kelp_bale', 2], 'bale');
FB('prize_ribbon', 94, 400, [['fine_wool', 2], ['star_fleece', 1], ['deep_cream', 1], ['goose_down', 1]], ['prize_ribbon', 1], 'show your stock for');
// the farm animals of the mainland (definitions for the mainland map and a Husbandry pen system to come)
// key: name, Husbandry level, region, feed it eats, what it gives (on the rest timer), xp, the twist
const HUSB_ANIMALS = {
  hen: { name: 'Hen', lvl: 1, region: 'EH', feed: 'chicken_feed', gives: [['egg', 1]], xp: 6, note: 'Fed hens lay a second egg more often.' },
  cow: { name: 'Cow', lvl: 1, region: 'EH', feed: 'cattle_mash', gives: [['milk_pail', 1]], xp: 8, note: 'Mash-fed cows give milk that churns into cream at a lower Cooking level.' },
  sheep: { name: 'Sheep', lvl: 1, region: 'EH', feed: null, gives: [['wool', 1]], xp: 4, note: 'Old ewes give mutton.' },
  goose: { name: 'Mistfen goose', lvl: 8, region: 'SR', feed: 'chicken_feed', gives: [['goose_egg', 1], ['goose_down', 1]], xp: 14, note: 'Honks at strangers: a goose in your pen warns of thieves.' },
  pig: { name: 'Pig', lvl: 13, region: 'SR', feed: 'pig_swill', gives: [['raw_pork', 1], ['truffle', 1]], xp: 18, note: 'Walk a pig through woodland and it roots up earth truffles for Mycology.' },
  goat: { name: 'Goat', lvl: 18, region: 'SR', feed: 'goat_browse', gives: [['goat_milk', 1]], xp: 22, note: 'Goats climb: they graze ledges nothing else can reach.' },
  highland_goat: { name: 'Highland goat', lvl: 38, region: 'SC', feed: 'goat_browse', gives: [['mohair', 1], ['goat_milk', 1]], xp: 46, note: 'Brushed, not shorn: mohair comes away in a comb.' },
  ember_hen: { name: 'Ember hen', lvl: 46, region: 'CP', feed: 'ember_feed', gives: [['ember_egg', 1]], xp: 58, note: 'Her nest box must sit on warm stone.' },
  frost_yak: { name: 'Frost yak', lvl: 66, region: 'FM', feed: 'yak_fodder', gives: [['yak_milk', 1], ['frost_wool', 1]], xp: 84, note: 'A yak at your farmstead keeps the snow off your patches.' },
  starfleece: { name: 'Starfleece sheep', lvl: 76, region: 'SW', feed: 'cattle_mash', gives: [['star_fleece', 1]], xp: 110, note: 'Only shearable at night, when the fleece glows.' },
  sea_cow: { name: 'Sea cow', lvl: 86, region: 'DD', feed: 'kelp_bale', gives: [['deep_cream', 1]], xp: 140, note: 'Milked from a diving bell. Hold your breath.' },
};
for (const k in HUSB_ANIMALS) { const A = HUSB_ANIMALS[k]; if (A.lvl > 1) ADD('husbandry', A.lvl, plural(A.name) + ' (' + A.gives.map(g => ITEMS[g[0]].name.toLowerCase()).join(', ') + ')'); }
[[1, 'Hen houses (eggs)'], [1, 'Milk cows'], [1, 'Shear sheep'], [4, 'Fed hens lay more eggs'], [22, 'Raise calves into your own cows'],
 [26, 'Tend beehives (more honeycomb, fewer stings)'], [34, 'Mash-fed cows give cream-rich milk'], [50, 'A farmstead of your own (with Construction)'],
 [58, 'Breed pigs that find two truffles at a time'], [72, 'Yaks keep frost off your farming patches'], [82, 'Animals need feeding half as often'],
 [99, 'Animal Husbandry mastery cloak']].forEach(([l, t]) => ADD('husbandry', l, t));
// the dairy at the range
const KR2 = (id, l, xp, inp, out, ex) => RECIPES.push(Object.assign({ id: 'cook_' + id, station: 'range', skill: 'cooking', lvl: l, xp, in: inp, out, ticks: 4, verb: 'cook' }, ex || {}));
KR2('goat_cheese', 42, 55, [['goat_milk', 1]], ['goat_cheese', 1], { verb: 'churn', back: [['pail', 1]], kitchen: 1 });
KR2('yak_butter', 68, 80, [['yak_milk', 1]], ['yak_butter', 1], { verb: 'churn', back: [['pail', 1]], kitchen: 1 });
KR2('eel_oil', 24, 12, [['raw_eel', 1]], ['eel_oil', 1], { verb: 'render', kitchen: 1 });
KR2('glassfin_scales', 87, 30, [['raw_glassfin', 1]], ['glassfin_scales', 1], { verb: 'scale', kitchen: 1 });
KR2('shell_grit', 14, 6, [['raw_crayfish', 2]], ['shell_grit', 1], { verb: 'shell and crush', kitchen: 1 });

// ============================== FORAGING ==============================
// new wild plants: item id, name, icon, value, heals, desc
const PLANTS = [
  ['nettles', 'Nettles', ['herb', '#4a8a3a'], 3, 0, 'Picked with care. Brewed, they lose their sting.'],
  ['rosehips', 'Rosehips', ['berries', '#d83a2a'], 6, 2, 'Bright red hips from the dog-rose.'],
  ['wild_garlic', 'Wild garlic', ['herb', '#8ac870'], 9, 1, 'Broad leaves that smell of garlic a field away. Cooks love it.'],
  ['bog_myrtle', 'Bog myrtle', ['herb', '#6a8a4a'], 14, 0, 'A resinous fen shrub. Old brewers used it before hops, and midges hate it.'],
  ['sloes', 'Sloes', ['berries', '#3a3a6a'], 16, 2, 'Blue-black and mouth-puckeringly sour until the first frost.'],
  ['samphire', 'Samphire', ['herb', '#5aa858'], 22, 3, 'Salty green shoots from the Saltcliff marshes.'],
  ['kelp', 'Kelp', ['seaweed', '#3a6a3a'], 18, 0, 'Long brown kelp. Brewers, cooks and sea-cow keepers all want it.'],
  ['mistbloom', 'Mistbloom', ['bloom', '#c8d0e8'], 55, 0, 'A pale flower that only opens in the Mistfen fog. Herblore\'s quiet favourite.'],
  ['lanternwort', 'Lanternwort', ['bloom', '#e8e070'], 70, 0, 'A cave flower that glows yellow. Candlemakers steep it in wax.'],
  ['fire_lily', 'Fire lily', ['bloom', '#ff6a2a'], 95, 0, 'It grows from the warm ash of Cinderpeak. The petals are hot to touch.'],
  ['ashcress', 'Ashcress', ['herb', '#8a8a7a'], 80, 4, 'Peppery cress from the ash plains.'],
  ['snowcap', 'Snowcap', ['bloom', '#f0f8ff'], 120, 0, 'A white bloom that grows through Frostmere snow. Cold enough to cool a fever.'],
  ['frostberries', 'Frostberries', ['berries', '#9ad0f0'], 90, 6, 'Pale blue berries frozen on the bush. They crunch.'],
  ['star_moss', 'Star moss', ['herb', '#b8c8ff'], 160, 0, 'Moss from fallen stars in the Waste. It sparkles when crushed.'],
  ['glasspetal', 'Glasspetal', ['bloom', '#d8ffff'], 200, 0, 'A crater flower with petals as thin and clear as glass.'],
  ['coral_bloom', 'Coral bloom', ['coral', '#ff7a9a'], 260, 0, 'A soft coral flower from the Deep. It wilts in air within the hour, unless brewed.'],
  ['heartbloom', 'Heartbloom', ['bloom', '#e8304a'], 400, 8, 'It grows only at the foot of a heartwood. It beats, faintly.'],
];
for (const [id, n, ic, v, heal, desc] of PLANTS) once(id, n, ic, v, Object.assign({ desc }, heal ? { heal } : {}));
// seeds for them and for new crops: id, name, colour
const NEW_SEEDS = [['nettle_seed', 'Nettle seed', '#4a8a3a'], ['rosehip_seed', 'Rosehip seed', '#d83a2a'], ['garlic_seed', 'Garlic bulb', '#c8e0b0'],
  ['myrtle_seed', 'Bog myrtle seed', '#6a8a4a'], ['sloe_seed', 'Sloe stone', '#3a3a6a'], ['samphire_seed', 'Samphire seed', '#5aa858'],
  ['mistbloom_seed', 'Mistbloom seed', '#c8d0e8'], ['lanternwort_seed', 'Lanternwort seed', '#e8e070'], ['fire_lily_seed', 'Fire lily bulb', '#ff6a2a'],
  ['ashcress_seed', 'Ashcress seed', '#8a8a7a'], ['frostberry_seed', 'Frostberry seed', '#9ad0f0'], ['glasspetal_seed', 'Glasspetal seed', '#d8ffff'],
  ['heartbloom_seed', 'Heartbloom seed', '#e8304a'],
  ['turnip_seed', 'Turnip seed', '#e8d8e8'], ['leek_seed', 'Leek seed', '#8ab868'], ['redbeet_seed', 'Redbeet seed', '#a83050'],
  ['duskwort_seed', 'Duskwort seed', '#5a4a8a'], ['cotton_seed', 'Cotton seed', '#f4f4f0'], ['ember_chili_seed', 'Ember chili seed', '#e8402a'],
  ['snow_lotus_seed', 'Snow lotus seed', '#e8f0ff'], ['starflower_seed', 'Starflower seed', '#f0e070'],
  ['acorn', 'Acorn', '#a87a3a'], ['willow_cutting', 'Willow cutting', '#8f8a4a'], ['maple_seed', 'Maple key', '#c06a30'], ['yew_seed', 'Yew berry seed', '#6a4030'],
  ['emberoak_seed', 'Ember acorn', '#d8603a'], ['rimewood_seed', 'Rimewood cone', '#a8d0e8'], ['starwood_seed', 'Starwood seed', '#c8c8ff'], ['heartwood_seed', 'Heartwood seed', '#a8304a'],
  ['plum_seed', 'Plum stone', '#7a3a8a'], ['quince_seed', 'Quince pip', '#e8d060'], ['pear_seed', 'Pear pip', '#b8c860'], ['ember_fig_seed', 'Ember fig seed', '#c8502a'],
  ['rime_apple_seed', 'Rime apple pip', '#c8e8f0'], ['sunfruit_seed', 'Sunfruit seed', '#ffc030'], ['waytree_seed', 'Waytree seed', '#7ae8c8']];
for (const [id, n, c] of NEW_SEEDS) {
  once(id, n, ['seed', c], 4, { stack: true, desc: 'A seed for planting in a garden patch. You need a trowel.' });
  if (id !== 'waytree_seed') SEEDS.push([id, n, c]);
}
ITEMS.waytree_seed.desc = 'The seed of a waytree. Planted and grown, it links to every other waytree you have grown. (Planting it comes with the mainland.)';
// object type: name, level, xp, item, chance, picked-clean chance, regrow ticks, seed, verb, pose, region
const WILD = [
  ['nettlepatch', 'Nettle patch', 3, 15, 'nettles', .44, .3, 30, 'nettle_seed', 'Pick', 'kneel', 'SR', 'You pick some nettles, carefully.'],
  ['rosebush', 'Dog-rose', 9, 22, 'rosehips', .42, .3, 35, 'rosehip_seed', 'Pick', 'reach', 'SR', 'You pick a handful of rosehips.'],
  ['garlicbed', 'Wild garlic', 16, 31, 'wild_garlic', .38, .3, 45, 'garlic_seed', 'Gather', 'kneel', 'SR', 'You gather some wild garlic.'],
  ['myrtlebush', 'Bog myrtle', 24, 42, 'bog_myrtle', .34, .28, 50, 'myrtle_seed', 'Pick', 'reach', 'SR', 'You strip a sprig of bog myrtle.'],
  ['sloebush', 'Blackthorn', 32, 55, 'sloes', .3, .25, 60, 'sloe_seed', 'Pick', 'reach', 'SR', 'You pick some sloes, minding the thorns.'],
  ['samphirebed', 'Samphire marsh', 40, 68, 'samphire', .3, .25, 60, 'samphire_seed', 'Gather', 'kneel', 'SC', 'You cut a bunch of samphire.'],
  ['kelpbed', 'Kelp bed', 42, 72, 'kelp', .3, .25, 60, 'seaweed', 'Cut', 'kneel', 'SC', 'You cut a length of kelp from the rocks.'],
  ['mistbloompatch', 'Mistblooms', 50, 95, 'mistbloom', .26, .3, 80, 'mistbloom_seed', 'Gather', 'kneel', 'SR', 'You find a mistbloom in the fog.'],
  ['lanternwortpatch', 'Lanternwort', 55, 105, 'lanternwort', .25, .3, 90, 'lanternwort_seed', 'Pick', 'kneel', 'SC', 'You pick a glowing lanternwort.'],
  ['firelilypatch', 'Fire lilies', 60, 120, 'fire_lily', .23, .35, 100, 'fire_lily_seed', 'Gather', 'kneel', 'CP', 'You gather a fire lily with a gloved hand.'],
  ['ashcresspatch', 'Ashcress', 65, 132, 'ashcress', .23, .3, 100, 'ashcress_seed', 'Gather', 'kneel', 'CP', 'You cut some ashcress.'],
  ['snowcappatch', 'Snowcaps', 70, 145, 'snowcap', .21, .35, 110, 'snow_lotus_seed', 'Gather', 'kneel', 'FM', 'You dig a snowcap out of the drift.'],
  ['frostberrybush', 'Frostberry bush', 75, 160, 'frostberries', .2, .3, 110, 'frostberry_seed', 'Pick', 'reach', 'FM', 'You pick some frozen frostberries.'],
  ['starmosspatch', 'Star moss', 80, 175, 'star_moss', .19, .35, 120, 'starflower_seed', 'Scrape', 'kneel', 'SW', 'You scrape up some star moss. It sparkles.'],
  ['glasspetalpatch', 'Glasspetals', 85, 192, 'glasspetal', .17, .35, 130, 'glasspetal_seed', 'Pick', 'kneel', 'SW', 'You pick a glasspetal without cracking it.'],
  ['coralbloombed', 'Coral blooms', 90, 210, 'coral_bloom', .16, .4, 140, 'pearl', 'Pick', 'kneel', 'DD', 'You ease a coral bloom off the reef.'],
  ['heartbloompatch', 'Heartbloom', 95, 240, 'heartbloom', .14, .5, 200, 'heartbloom_seed', 'Pick', 'kneel', 'DD', 'You pick a heartbloom. It beats once in your hand.'],
];
for (const [t, name, l, xp, it, base, fell, respawn, seed, act, pose, region, m] of WILD) {
  FORAGE[t] = { name, lvl: l, xp, item: it, base, fell, respawn, seed, act, pose, region, msg: m };
  OBJ_NAME[t] = name; OBJ_DESC[t] = ITEMS[it].desc;
}
ADD('foraging', 99, 'Foraging mastery cloak');

// ============================== FARMING ==============================
// seed: level, plant xp, harvest xp, crop, minutes to grow, name, colour
const CROPS = [
  ['turnip_seed', 2, 8, 9, 'turnip', 10, 'Turnips', '#e8d8e8'], ['nettle_seed', 4, 9, 10, 'nettles', 10, 'Nettles', '#4a8a3a'],
  ['leek_seed', 6, 10, 11, 'leek', 12, 'Leeks', '#8ab868'], ['rosehip_seed', 10, 12, 13, 'rosehips', 15, 'Dog-roses', '#d83a2a'],
  ['redbeet_seed', 11, 12, 14, 'redbeet', 15, 'Redbeets', '#a83050'], ['garlic_seed', 17, 17, 19, 'wild_garlic', 20, 'Garlic', '#c8e0b0'],
  ['myrtle_seed', 25, 24, 27, 'bog_myrtle', 25, 'Bog myrtle', '#6a8a4a'], ['sloe_seed', 33, 34, 37, 'sloes', 35, 'Blackthorn', '#3a3a6a'],
  ['cotton_seed', 40, 42, 46, 'cotton', 40, 'Cotton', '#f4f4f0'], ['samphire_seed', 41, 43, 47, 'samphire', 40, 'Samphire', '#5aa858'],
  ['mistbloom_seed', 52, 58, 64, 'mistbloom', 50, 'Mistbloom', '#c8d0e8'], ['duskwort_seed', 56, 64, 70, 'duskwort', 55, 'Duskwort', '#5a4a8a'],
  ['lanternwort_seed', 57, 66, 72, 'lanternwort', 55, 'Lanternwort', '#e8e070'], ['ember_chili_seed', 60, 70, 78, 'ember_chili', 60, 'Ember chilis', '#e8402a'],
  ['fire_lily_seed', 63, 75, 82, 'fire_lily', 60, 'Fire lilies', '#ff6a2a'], ['ashcress_seed', 66, 80, 88, 'ashcress', 60, 'Ashcress', '#8a8a7a'],
  ['snow_lotus_seed', 72, 92, 101, 'snow_lotus', 80, 'Snow lotus', '#e8f0ff'], ['frostberry_seed', 76, 100, 110, 'frostberries', 80, 'Frostberries', '#9ad0f0'],
  ['starflower_seed', 85, 125, 138, 'starflower', 100, 'Starflowers', '#f0e070'], ['glasspetal_seed', 87, 132, 145, 'glasspetal', 100, 'Glasspetals', '#d8ffff'],
  ['heartbloom_seed', 96, 170, 190, 'heartbloom', 160, 'Heartbloom', '#e8304a'],
  // tree patches: you coppice them for logs
  ['acorn', 15, 30, 14, 'oak_logs', 60, 'Oak sapling', '#a87a3a'], ['willow_cutting', 30, 48, 25, 'willow_logs', 90, 'Willow sapling', '#8f8a4a'],
  ['maple_seed', 45, 75, 40, 'maple_logs', 120, 'Maple sapling', '#c06a30'], ['yew_seed', 60, 120, 70, 'yew_logs', 200, 'Yew sapling', '#6a4030'],
  ['emberoak_seed', 70, 160, 95, 'emberoak_logs', 240, 'Ember oak sapling', '#d8603a'], ['rimewood_seed', 80, 210, 120, 'rimewood_logs', 300, 'Rimewood sapling', '#a8d0e8'],
  ['starwood_seed', 88, 260, 150, 'starwood_logs', 360, 'Starwood sapling', '#c8c8ff'], ['heartwood_seed', 90, 300, 175, 'heartwood_logs', 480, 'Heartwood sapling', '#a8304a'],
  // fruit trees
  ['plum_seed', 27, 40, 22, 'plums', 120, 'Plum tree', '#7a3a8a'], ['quince_seed', 37, 55, 30, 'quinces', 150, 'Quince tree', '#e8d060'],
  ['pear_seed', 48, 75, 42, 'pears', 180, 'Pear tree', '#b8c860'], ['ember_fig_seed', 59, 100, 58, 'ember_figs', 220, 'Ember fig tree', '#c8502a'],
  ['rime_apple_seed', 69, 130, 74, 'rime_apples', 260, 'Rime apple tree', '#c8e8f0'], ['sunfruit_seed', 80, 170, 95, 'sunfruit', 300, 'Sunfruit tree', '#ffc030'],
];
for (const [id, l, pxp, hxp, it, mins, name, col] of CROPS) FARM[id] = { id, lvl: l, pxp, hxp, item: it, mins, name, col };
// the new crops themselves
[['turnip', 'Turnip', ['root', '#e8d8e8'], 3, 2, 'A purple-topped turnip.'], ['leek', 'Leek', ['herb', '#8ab868'], 5, 2, 'A long white leek.'],
 ['redbeet', 'Redbeet', ['root', '#a83050'], 7, 3, 'A deep red beet. Stains everything it touches.'],
 ['duskwort', 'Duskwort', ['herb', '#5a4a8a'], 70, 0, 'A violet herb that only grows well in shade. It steadies the mind.'],
 ['cotton', 'Cotton', ['wool', '#f4f4f0'], 30, 0, 'Fluffy cotton bolls. Weavers spin it into fine thread.'],
 ['ember_chili', 'Ember chili', ['root', '#e8402a'], 70, 1, 'A Cinderpeak chili. It glows when you bite it, and so do you.'],
 ['snow_lotus', 'Snow lotus', ['bloom', '#e8f0ff'], 130, 0, 'A lotus that floats on Frostmere meltwater. Calming, and very cold.'],
 ['starflower', 'Starflower', ['bloom', '#f0e070'], 190, 0, 'Its petals open toward whichever star is brightest.'],
 ['plums', 'Plums', ['apple', '#7a3a8a'], 12, 4, 'Ripe purple plums.'], ['quinces', 'Quinces', ['apple', '#e8d060'], 18, 3, 'Hard and fragrant. Better cooked or brewed.'],
 ['pears', 'Pears', ['apple', '#b8c860'], 26, 6, 'Juicy green pears.'], ['ember_figs', 'Ember figs', ['apple', '#c8502a'], 45, 8, 'Figs from the ash slopes, warm from the sun and the ground.'],
 ['rime_apples', 'Rime apples', ['apple', '#c8e8f0'], 60, 9, 'Apples with frost on the skin that never melts.'],
 ['sunfruit', 'Sunfruit', ['apple', '#ffc030'], 90, 11, 'A golden fruit of the Waste, full of light.']]
  .forEach(([id, n, ic, v, heal, desc]) => once(id, n, ic, v, Object.assign({ desc }, heal ? { heal } : {})));
// compost with a twist: grown from fungus, grit and the sea
once('glow_compost', 'Glowing compost', ['dust', '#3a6a5a'], 40, { compost: 5, desc: 'Compost worked through with glowcap. It glows faintly; the patch gives five more harvests.' });
once('deep_compost', 'Deep silt compost', ['dust', '#2a3a4a'], 90, { compost: 7, desc: 'Compost of kelp and Deep silt. The patch gives seven more harvests.' });
RECIPES.push({ id: 'compost_grit', station: 'compost', skill: 'farming', lvl: 20, xp: 7, in: [['compost', 1], ['shell_grit', 2]], out: ['rich_compost', 1], ticks: 3, verb: 'work in' });
RECIPES.push({ id: 'compost_glow', station: 'compost', skill: 'farming', lvl: 50, xp: 14, in: [['rich_compost', 1], ['glowcap', 2]], out: ['glow_compost', 1], ticks: 3, verb: 'work in' });
RECIPES.push({ id: 'compost_deep', station: 'compost', skill: 'farming', lvl: 82, xp: 26, in: [['glow_compost', 1], ['kelp', 3]], out: ['deep_compost', 1], ticks: 3, verb: 'work in' });
ADD('farming', 83, 'Grow a waytree (travel between your grown waytrees)'); ADD('farming', 99, 'Farming mastery cloak');

// ============================== COOKING ==============================
const KR = (id, l, xp, inp, out, ex) => RECIPES.push(Object.assign({ id: 'cook_' + id, station: 'range', skill: 'cooking', lvl: l, xp, in: inp, out, ticks: 4, verb: 'cook' }, ex || {}));
// simple dishes: id, name, icon, level, xp, heals, burn-stop (0 = no fire), ins, extras
const DISH = [
  ['turnip_mash', 'Turnip mash', ['stew', '#e8d8a8', CLAYC], 2, 25, 4, 30, [['turnip', 2], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['nettle_soup', 'Nettle soup', ['stew', '#4a8a3a', CLAYC], 4, 30, 5, 32, [['nettles', 2], ['bowl_of_water', 1]], { after: 'bowl', desc: 'Green and grassy. Heals 5, and a mouthful brings back a little run energy.' }],
  ['sprat_fritters', 'Sprat fritters', ['fishcake', '#d8a060'], 9, 42, 6, 38, [['cooked_sprats', 2], ['egg', 1]], {}],
  ['leek_broth', 'Leek and barley broth', ['stew', '#b8c890', CLAYC], 11, 48, 7, 42, [['leek', 1], ['barley', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['nut_loaf', 'Nut loaf', ['bread', '#b8864a'], 14, 55, 7, 44, [['bread_dough', 1], ['hazelnuts', 1]], {}],
  ['shroom_omelette', 'Mushroom omelette', ['scrambled', '#e8c050'], 17, 62, 8, 47, [['egg', 2], ['wild_mushroom', 1], ['bowl', 1]], { after: 'bowl' }],
  ['rabbit_stew', 'Rabbit and garlic stew', ['stew', '#a8704a', CLAYC], 19, 70, 9, 50, [['cooked_rabbit', 1], ['wild_garlic', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['crayfish_boil', 'Crayfish boil', ['stew', '#d8603a', CLAYC], 23, 80, 9, 52, [['raw_crayfish', 2], ['redbeet', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['honey_loaf', 'Honey loaf', ['bread', '#d8a040'], 24, 82, 9, 54, [['bread_dough', 1], ['honeycomb', 1]], {}],
  ['smoked_eel_roll', 'Smoked eel roll', ['flatbread', '#8a6a3a'], 27, 30, 10, 0, [['bread', 1], ['cooked_eel', 1], ['wild_garlic', 1]], { kitchen: 1, verb: 'roll' }],
  ['goose_roast', 'Goose with plum sauce', ['meat', '#a8603a'], 33, 105, 11, 64, [['cooked_goose', 1], ['plums', 1]], {}],
  ['mutton_stew', 'Fenland mutton stew', ['stew', '#8a5030', CLAYC], 37, 115, 13, 66, [['cooked_mutton', 1], ['turnip', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['herbed_mackerel', 'Herbed mackerel', ['fish', '#a89a4a'], 41, 40, 13, 0, [['cooked_mackerel', 1], ['wild_herb', 1], ['samphire', 1]], { kitchen: 1, verb: 'dress' }],
  ['pork_apple_stew', 'Pork and quince stew', ['stew', '#b8804a', CLAYC], 44, 135, 14, 72, [['cooked_pork', 1], ['quinces', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['truffle_risotto', 'Truffle barley risotto', ['stew', '#c8b080', CLAYC], 53, 165, 15, 80, [['truffle', 1], ['barley', 2], ['butter', 1], ['bowl_of_water', 1]], { after: 'bowl', desc: 'Pig-found truffle stirred into barley. Heals 15; mycologists swear it sharpens the nose (Mycology +3).', boostSkill: 'mycology', boostAmt: 3 }],
  ['goat_cheese_tart', 'Goat cheese and leek tart', ['flatbread', '#f0e8c0'], 57, 175, 16, 82, [['bread_dough', 1], ['goat_cheese', 1], ['leek', 1]], {}],
  ['saltcliff_chowder', 'Saltcliff chowder', ['stew', '#e8e0c0', CLAYC], 61, 190, 18, 86, [['cooked_mackerel', 1], ['cooked_crayfish', 1], ['cream', 1], ['bowl_of_water', 1]], { after: 'bowl', desc: 'A fisherman\'s chowder from Port Varrow. Heals 18.' }],
  ['chili_bread', 'Ember chili bread', ['bread', '#d8603a'], 63, 195, 12, 86, [['bread_dough', 1], ['ember_chili', 1]], { desc: 'Spiced bread that keeps your hands warm in the Frostmere. Heals 12.', warm: 1 }],
  ['ember_egg_bake', 'Ember egg bake', ['scrambled', '#e8803a'], 67, 205, 19, 0, [['ember_egg', 2], ['ashcress', 1], ['bowl', 1]], { after: 'bowl', kitchen: 1, verb: 'crack', desc: 'Ember eggs cook in their own heat: no fire needed. Heals 19.' }],
  ['chili_goose', 'Chili goose stew', ['stew', '#c8402a', CLAYC], 71, 220, 21, 92, [['cooked_goose', 1], ['ember_chili', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['lotus_bun', 'Snow lotus bun', ['bread', '#e8f0ff'], 73, 225, 15, 92, [['bread_dough', 1], ['snow_lotus', 1], ['honeycomb', 1]], { desc: 'A cold, sweet bun. Heals 15 and keeps you cool on the ash plains.', cool: 1 }],
  ['frostmere_stew', 'Frostmere fish stew', ['stew', '#c8d8e0', CLAYC], 78, 235, 23, 96, [['cooked_icecod', 1], ['yak_butter', 1], ['leek', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['starflower_loaf', 'Starflower loaf', ['bread', '#f0e070'], 84, 245, 17, 98, [['bread_dough', 1], ['starflower', 1], ['sunfruit', 1]], { desc: 'It glitters when you tear it. Heals 17, and lights your way a little in the dark.', glow: 1 }],
  ['marlin_broth', 'Marlin and starflower broth', ['stew', '#d8c070', CLAYC], 86, 250, 25, 99, [['cooked_marlin', 1], ['starflower', 1], ['bowl_of_water', 1]], { after: 'bowl' }],
  ['sunken_feast', 'Sunken feast', ['stew', '#8a7ab0', CLAYC], 96, 320, 30, 99, [['cooked_trench_angler', 1], ['cooked_glassfin', 1], ['coral_bloom', 1], ['deep_cream', 1], ['bowl_of_water', 1]], { after: 'bowl', desc: 'A feast fit for the drowned kings. Heals 30.' }],
];
for (const [id, n, ic, l, xp, heal, stop, ins, ex] of DISH) {
  const e = Object.assign({}, ex), recEx = {};
  if (e.kitchen) { recEx.kitchen = 1; delete e.kitchen; }
  if (e.verb) { recEx.verb = e.verb; delete e.verb; }
  if (stop) recEx.stop = stop;
  if (ins.some(([i]) => i === 'bowl_of_water') && !e.after) e.after = 'bowl';
  once(id, n, ic, 10 + l * 1.6, Object.assign({ heal, desc: `Heals ${heal}.` }, e));
  KR(id, l, xp, ins, [id, 1], recEx);
}
// pies: two bites, the dish comes back; some lift a skill
[['mushroom', 'Mushroom pie', '#b8864a', 18, 85, 5, 48, [['wild_mushroom', 2]]],
 ['eel', 'Eel and leek pie', '#6a6a3a', 26, 100, 6, 56, [['cooked_eel', 1], ['leek', 1]], 'fishing', 3],
 ['plum', 'Plum pie', '#7a3a8a', 29, 110, 6, 58, [['plums', 2]]],
 ['pork', 'Pork pie', '#c89060', 42, 150, 8, 70, [['cooked_pork', 1], ['wild_garlic', 1]]],
 ['halibut', 'Halibut and samphire pie', '#e0d0a0', 56, 185, 9, 80, [['cooked_halibut', 1], ['samphire', 1]], 'diving', 4],
 ['fig', 'Ember fig pie', '#c8502a', 62, 200, 10, 86, [['ember_figs', 2], ['honeycomb', 1]], 'smithing', 4],
 ['rimeapple', 'Rime apple pie', '#c8e8f0', 69, 215, 10, 90, [['rime_apples', 2]], 'woodcutting', 5],
 ['lotus', 'Snow lotus pie', '#dce8f8', 74, 225, 11, 92, [['snow_lotus', 1], ['frostberries', 1]], 'herblore', 5],
 ['starfruit', 'Sunfruit tart', '#ffc030', 81, 240, 12, 96, [['sunfruit', 2], ['cream', 1]], 'astronomy', 5],
 ['abyss', 'Angler\'s pie', '#5a5a8a', 92, 270, 14, 99, [['cooked_trench_angler', 1], ['cooked_pork', 1], ['goat_cheese', 1]], 'sailing', 6]]
  .forEach(([k, n, col, l, xp, heal, stop, fill, sk, amt]) => {
    const id = k + '_pie', half = 'half_' + id, bo = sk ? { boostSkill: sk, boostAmt: amt } : {};
    once(half, 'Half a ' + n.toLowerCase(), ['pie', col, CLAYC], 8 + l, Object.assign({ heal, after: 'pie_dish' }, bo));
    once(id, n, ['pie', col, CLAYC], 16 + l * 2, Object.assign({ heal, after: half, desc: 'Two good bites, and you keep the dish.' + (sk ? ` Each bite lifts your ${SKILL_NAME[sk] || sk} a little.` : '') }, bo));
    KR(id, l, xp, [['pie_shell', 1], ...fill], [id, 1], { stop, verb: 'bake' });
  });
ADD('cooking', 50, "Cooks' Kitchen (Port Varrow)"); ADD('cooking', 99, 'Cooking mastery cloak');

// ============================== BREWING ==============================
// id, name, level, ins, minutes, xp per drink, colour, what it does
const NEW_BREWS = [
  ['nettle_beer', 'Nettle beer', 4, [['nettles', 3], ['barley', 1]], 1, 14, '#8aa840', { heal: 2, boost: ['agility'], b: 1, p: .04 }],
  ['rosehip_cordial', 'Rosehip cordial', 12, [['rosehips', 4], ['honeycomb', 1]], 1.5, 20, '#d84a3a', { heal: 3, boost: ['hitpoints', 'prayer'], b: 1, p: .03 }],
  ['myrtle_gruit', 'Bog-myrtle gruit', 20, [['barley', 2], ['bog_myrtle', 2]], 2, 29, '#8a8a4a', { heal: 3, boost: ['hunter', 'foraging'], b: 2, p: .05 }],
  ['plum_wine', 'Plum wine', 28, [['plums', 4]], 2.5, 38, '#6a2a6a', { heal: 4, boost: ['performance', 'merchanting'], b: 2, p: .05 }],
  ['sloe_wine', 'Sloe and honey wine', 36, [['sloes', 3], ['honeycomb', 1]], 3, 48, '#3a2a5a', { heal: 5, boost: ['thieving', 'agility'], b: 2, p: .06 }],
  ['quince_mead', 'Quince mead', 44, [['quinces', 2], ['honeycomb', 2]], 3, 58, '#d8c050', { heal: 5, boost: ['weaving', 'gemcutting'], b: 3, p: .06 }],
  ['mistwine', 'Mistwine', 52, [['mistbloom', 2], ['pears', 2]], 4, 72, '#c8d0e8', { heal: 6, boost: ['herblore', 'mycology'], b: 3, p: .07 }],
  ['ember_ale', 'Ember ale', 60, [['ember_chili', 1], ['barley', 3], ['hops', 2]], 5, 88, '#d8502a', { heal: 7, boost: ['firemaking', 'smithing'], b: 4, p: .08, warm: 1 }],
  ['cinder_fig_wine', 'Cinder fig wine', 64, [['ember_figs', 4]], 5, 96, '#8a2a1a', { heal: 7, boost: ['masonry', 'glassblowing'], b: 4, p: .08 }],
  ['frost_mead', 'Frost mead', 68, [['snow_lotus', 1], ['frostberries', 2], ['honeycomb', 2]], 6, 104, '#a8d8f0', { heal: 8, boost: ['warding', 'defence'], b: 4, p: .08, cool: 1 }],
  ['lantern_stout', 'Lantern stout', 72, [['lanternwort', 1], ['barley', 3], ['hops', 2]], 6, 112, '#c8a030', { heal: 8, boost: ['spelunking', 'mining'], b: 4, p: .08, glow: 1 }],
  ['star_wine', 'Star wine', 76, [['starflower', 2], ['sunfruit', 2]], 7, 122, '#f0e070', { heal: 9, boost: ['astronomy', 'magic'], b: 5, p: .08 }],
  ['rime_cider', 'Rime cider', 80, [['rime_apples', 4]], 7, 130, '#c8e8f0', { heal: 9, boost: ['woodcutting', 'fletching', 'construction'], b: 5, p: .08 }],
  ['kelp_brandy', 'Deep kelp brandy', 85, [['kelp', 3], ['coral_bloom', 1]], 8, 142, '#3a6a5a', { heal: 10, boost: ['diving', 'sailing'], b: 5, p: .08 }],
  ['heartwood_ale', 'Heartwood-aged ale', 88, [['barley', 3], ['hops', 2], ['heartwood_logs', 1]], 9, 150, '#a8504a', { heal: 11, boost: ['strength', 'attack', 'woodworking'], b: 5, p: .09 }],
  ['brewmasters_reserve', "Brewmaster's Reserve", 92, [['ember_chili', 1], ['snow_lotus', 1], ['starflower', 1], ['heartbloom', 1], ['barley', 2]], 12, 170, '#e8b030', { heal: 14, boost: ['brewing', 'cooking', 'farming', 'foraging', 'fishing', 'herblore'], b: 6, p: .06 }],
];
for (const [id, name, l, ins, mins, xp, col, d] of NEW_BREWS) {
  if (BREW[id]) continue;
  BREWS.push([id, name, l, ins, mins, xp, col, d]);
  BREW[id] = { id, name, lvl: l, ins, mins, xp, col };
  const sk = d.boost.map(s => SKILL_NAME[s] || s).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const extra = d.warm ? ' Keeps the Frostmere cold off you.' : d.cool ? ' Keeps the Cinderpeak heat off you.' : d.glow ? ' You glow a little: enough to see by underground.' : '';
  once(id, name, ['tankard', col], 12 + l * 4, { drink: d, desc: `A tankard of ${name.toLowerCase()}. Heals ${d.heal}, and lifts your ${sk} for a while.${extra}` });
  RECIPES.push({ id: 'brew_' + id, station: 'vat', skill: 'brewing', lvl: l, xp: xp * BREW_N, in: ins, out: [id, BREW_N], btn: 'Brew', run: (r, o) => startBrew(o.obj || o, BREW[id]) });
}
ADD('brewing', 99, 'Brewing mastery cloak');

// ============================== MYCOLOGY ==============================
// k, name, level, xp, colour, desc, extras, region
const NEW_FUNGI = [
  ['puffball', 'Puffball', 5, 11, '#f0ece0', 'Squeeze it and it puffs spores. Beekeepers use the smoke to calm a hive.', { heal: 2 }, 'SR'],
  ['bracket', 'Tinder bracket', 15, 18, '#a8783a', 'A hard shelf fungus. Dried, it catches a spark better than anything.', null, 'SR'],
  ['earth_truffle', 'Wild truffle', 26, 27, '#4a3a2a', 'Found by smell. A pig finds them faster.', { heal: 4 }, 'SR'],
  ['bloodcap', 'Bloodcap', 37, 38, '#a82a2a', 'It bleeds red when cut. Herbalists use it in strength tonics.', null, 'SR'],
  ['mistcap', 'Mistcap', 47, 50, '#c8d0e0', 'A pale cap that breathes out fog at night.', null, 'SR'],
  ['ash_truffle', 'Ash truffle', 56, 63, '#5a5a5a', 'A black truffle from under the ash. Expensive and smoky.', { heal: 7 }, 'CP'],
  ['ember_morel', 'Ember morel', 60, 70, '#d8603a', 'A honeycombed cap that smoulders. Cook it and it heals well.', { heal: 9 }, 'CP'],
  ['cinder_puffball', 'Cinder puffball', 64, 76, '#8a3a2a', 'Puffs hot ash instead of spores. Do not squeeze it near your face.', null, 'CP'],
  ['frostcap', 'Frostcap', 68, 84, '#c8e8f8', 'Rimed with ice even in summer.', null, 'FM'],
  ['rimeshelf', 'Rimeshelf', 72, 92, '#a8c8e0', 'A bracket fungus that grows on rimewood. Its spores freeze water.', null, 'FM'],
  ['starcap', 'Starcap', 76, 100, '#c8c8ff', 'It grows on fallen star-rock and twinkles at dusk.', null, 'SW'],
  ['crystal_stalk', 'Crystal stalk', 80, 110, '#d8f0ff', 'Half mushroom, half crystal. Glassblowers grind it for colour.', null, 'SW'],
  ['deep_glowcap', 'Deep glowcap', 85, 122, '#3ae8c8', 'Glows so brightly in the Deep that fish swim to it.', null, 'DD'],
  ['drowned_bell', 'Drowned bell', 89, 134, '#5a7ab0', 'A bell-shaped cap that rings faintly underwater.', null, 'DD'],
  ['old_mother_cap', 'Old Mother cap', 92, 150, '#e8c8a0', 'Cut from the Old Mother, the great fungus under the Deep. She grows back. She always has.', null, 'DD'],
];
for (const [k, name, l, xp, col, desc, ex, region] of NEW_FUNGI) {
  if (FKINDS[k]) continue;
  FUNGI.push([k, name, l, xp, col, desc, ex || undefined]);
  once(k, name, ['shroom', col], 4 + l * 2, Object.assign({ desc }, ex || {}));
  once(k + '_spores', name + ' spores', ['seed', col], 6 + l * 2, { stack: true, desc: `Spores to grow ${name.toLowerCase()}s in a mushroom bed.` });
  FKINDS[k] = { name: name + 's', lvl: l, xp, item: k, base: .5, deplete: .25, respawn: 50 + l, desc, region };
  SPORE[k + '_spores'] = { id: k, name, lvl: l, xp, mins: 2 + l / 10, col };
}
// fungi in the kitchen
once('cooked_morel', 'Cooked ember morel', ['shroom', '#a8402a'], 80, { heal: 16, desc: 'Heals 16. It stays warm for hours.', warm: 1 });
KR('cooked_morel', 62, 180, [['ember_morel', 1]], ['cooked_morel', 1], { stop: 88 });
once('truffle_butter', 'Truffle butter', ['butter', '#c8b070'], 160, { heal: 4, desc: 'Butter worked with ash truffle. Cooks in Port Varrow would trade a boat for a crock.' });
KR('truffle_butter', 58, 60, [['butter', 1], ['ash_truffle', 1]], ['truffle_butter', 1], { verb: 'work', kitchen: 1 });
ADD('mycology', 99, 'Mycology mastery cloak');

// ============================== HERBLORE ==============================
// id, name, colour, level, xp, herb, second, effect, desc, ins override (no vial), tool null = a cup of tea
const NEW_POTIONS = [
  ['nettle_tea', 'Nettle tea', '#8ac060', 3, 30, 'nettles', 'honeycomb', { energy: 15 }, 'A cup of nettle tea. It heals nothing, but it puts some spring back in your step: run energy comes back.', null, null],
  ['hearthsmoke_tonic', 'Hearthsmoke tonic', '#c8803a', 16, 55, 'wild_herb', 'wild_garlic', { boost: ['cooking', 'firemaking'], b: 3, p: .04 }],
  ['rootfinder_tonic', 'Rootfinder tonic', '#8a6a3a', 30, 75, 'moonleaf', 'rosehips', { boost: ['foraging', 'mycology'], b: 3, p: .04 }],
  ['eelskin_draught', 'Eelskin draught', '#4a6a4a', 42, 95, 'moonleaf', 'eel_oil', { boost: ['agility', 'thieving'], b: 3, p: .05 }, 'A potion. You go slippery as an eel: Agility and Thieving rise.'],
  ['sporewine_tonic', 'Sporewine tonic', '#7ab8a0', 49, 108, 'bloodthistle', 'glowcap', { boost: ['mycology', 'farming'], b: 4, p: .05 }],
  ['mistwalker_draught', 'Mistwalker draught', '#c8d0e8', 58, 130, 'mistbloom', 'chanterelle', { boost: ['attack', 'ranged'], b: 5, p: .12 }, 'A potion. The mist sharpens your eye: Attack and Ranged rise.'],
  ['bloodcap_tonic', 'Bloodcap tonic', '#a82a2a', 61, 138, 'mistbloom', 'bloodcap', { boost: ['strength'], b: 5, p: .15, heal: 4 }, 'A potion. Strength rises, and the bloodcap closes small cuts (heals 4).'],
  ['duskwort_draught', 'Duskwort draught', '#5a4a8a', 63, 142, 'duskwort', 'goat_milk', { restore: 1, pray: 8, pp: .2 }, 'A potion. Brings back lowered skills and restores prayer points.'],
  ['frost_ward', 'Frost ward', '#ff8a4a', 66, 150, 'fire_lily', 'ember_chili', { heal: 3, boost: ['defence'], b: 3, p: .05, ward: 'frost' }, 'A potion of fire lily and chili. The Frostmere cold cannot touch you for a while, and Defence rises a little.'],
  ['fire_ward', 'Fire ward', '#8ad0f0', 70, 158, 'snowcap', 'raw_icecod', { heal: 3, boost: ['defence'], b: 3, p: .05, ward: 'fire' }, 'A potion of snowcap and ice cod. Lava heat and fire breath hurt you far less for a while.'],
  ['lanternlight_draught', 'Lanternlight draught', '#e8e070', 72, 162, 'lanternwort', 'glowcap', { boost: ['spelunking', 'archaeology'], b: 5, p: 0, glow: 1 }, 'A potion. You glow from within: no lantern needed underground, and Spelunking and Archaeology rise.'],
  ['deepwater_draught', 'Deepwater draught', '#3a8aa8', 74, 166, 'snowcap', 'kelp', { boost: ['diving', 'sailing'], b: 5, p: 0, breath: 1 }, 'A potion. You hold your breath far longer, and Diving and Sailing rise.'],
  ['stargazers_tincture', "Stargazer's tincture", '#5a5ac8', 76, 170, 'snow_lotus', 'inkcap', { boost: ['astronomy', 'magic', 'runecraft'], b: 5, p: .05 }],
  ['artisans_elixir', "Artisan's elixir", '#d8a040', 78, 175, 'snow_lotus', 'honeybloom', { boost: ['smithing', 'fletching', 'leatherworking', 'cooking', 'masonry', 'glassblowing', 'weaving', 'tinkering'], b: 5, p: 0 }],
  ['gatherers_elixir', "Gatherer's elixir", '#5aa858', 80, 180, 'star_moss', 'raw_pikecarp', { boost: ['woodcutting', 'mining', 'fishing', 'foraging', 'hunter'], b: 5, p: 0 }],
  ['cinderpeak_wrath', 'Wrath of Cinderpeak', '#e8402a', 82, 190, 'star_moss', 'emberfungus', { boost: ['attack', 'strength', 'defence', 'ranged', 'magic'], b: 6, p: .16 }, 'A potion. Every fighting skill rises high, and you smell of smoke.', [['ember_elixir', 1], ['star_moss', 1], ['emberfungus', 1]]],
  ['tideheart_draught', 'Tideheart draught', '#3a6ad8', 85, 200, 'starflower', 'cooked_halibut', { heal: 22, pray: 6, pp: .15 }, 'A potion. Heals 22 and restores some prayer points.'],
  ['antivenom', 'Antivenom', '#4ae84a', 88, 210, 'starflower', 'ground_fang', { restore: 1, heal: 6, cure: 'venom' }, 'A potion. Cures venom and brings back lowered skills.'],
  ['elixir_of_ages', 'Elixir of Ages', '#f0e0a0', 92, 260, 'coral_bloom', 'old_mother_cap', { boost: SKILLS.map(s => s.id).filter(s => s !== 'hitpoints'), b: 3, p: 0 }, 'A potion. Every skill you have rises by 3 for a while. The Old Mother remembers everything.', [['vial', 1], ['coral_bloom', 1], ['old_mother_cap', 1], ['heartbloom', 1]]],
];
for (const [id, name, col, l, xp, herb, sec, d, desc, ins, tool] of NEW_POTIONS) {
  if (ITEMS[id]) continue;
  const cup = tool === null;
  const what = desc || `A potion. Raises your ${d.boost.map(k => SKILL_NAME[k] || k).join(', ').replace(/, ([^,]*)$/, ' and $1')} for a while.`;
  def(id, name, [cup ? 'cup' : 'vial', col], 10 + l * 6, { drink: d, desc: what });
  const inp = ins || [['vial', 1], [herb, 1], [sec, 1]];
  RECIPES.push({ id: 'mix_' + id, station: 'mix', skill: 'herblore', lvl: l, xp, in: inp, out: [id, 1], ticks: 2, tool: cup ? undefined : 'pestle', verb: cup ? 'brew' : 'mix' });
  for (const [i] of inp) if (i !== 'vial') MIX_ITEMS.add(i);
}
ADD('herblore', 99, 'Herblore mastery cloak');

// ============================== MASTERY CLOAKS ==============================
[['fishing', 'Fishing', '#3a6ab8', 'Embroidered with a leaping trench angler. Now and then a catch is sent to your bank by itself.'],
 ['cooking', 'Cooking', '#e8e0d0', 'Spotless white, with a copper pan on the back. Nothing you cook ever burns.'],
 ['foraging', 'Foraging', '#5a7a3a', 'Moss-green, its pockets always full of seeds.'],
 ['farming', 'Farming', '#8a6a3a', 'Earth-brown, stitched with a sprouting waytree.'],
 ['brewing', 'Brewing', '#c8902a', 'Barley-gold, smelling faintly of malt. Brews in your vats work a little faster.'],
 ['herblore', 'Herblore', '#3a8a5a', 'Deep green, with a vial worked in silver thread. Potions you mix sometimes come out doubled.'],
 ['mycology', 'Mycology', '#7a5a8a', 'Its hem glows faintly, like a ring of glowcaps.'],
 ['husbandry', 'Animal Husbandry', '#d8c8a0', 'Woolly and warm, with a hen, a goat and a yak along the hem. Animals follow you about.']]
  .forEach(([s, n, col, desc]) => {
    once(s + '_cape', n + ' mastery cloak', ['cape', col], 99000, { equip: { slot: 'cape', def: 4 }, col, desc: `The mark of a master of ${n}. ${desc}` });

  });
}
