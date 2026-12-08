// ===================== Fill: the woods (Woodcutting, Fletching, Firemaking, Ranged) =====================
// docs/PROGRESSION.md section 2 (woods ladder). New trees are definitions only: the phone map is just the tutorial
// island, so they carry a region code for when the mainland places them. Each new tree gives something besides
// logs (paperbark, hazel rods, mist sap, pine resin, rime shards, star sap, heart-amber) that other trades use,
// and ember oak logs smoulder so they light without a tinderbox.
// Ids from other groups used here: <metal>_limbs for emberite/tidesteel/starmetal/aetherite (metals), heartgem
// (crafts), salamander_hide and deepscale (adventure).

// ---------- logs ----------
[['birch_logs', 'Paperbark birch logs', '#d8cdb0', 7, 'Pale, papery logs. They catch fast and burn bright.'],
 ['hazel_logs', 'Hazel logs', '#a8804a', 30, 'Straight-grained hazel from a coppice. Bends without breaking.'],
 ['mistbark_logs', 'Mistbark logs', '#8a9aa0', 60, 'Grey logs that stay cold and damp. A thin mist curls off them.'],
 ['pine_logs', 'Pine logs', '#c49a5a', 38, 'Cheap, light and sticky with resin. Shipwrights buy them by the cartload.'],
 ['emberoak_logs', 'Ember oak logs', '#b0441e', 180, 'Warm to the touch. The heart of the wood is still smouldering.'],
 ['rimewood_logs', 'Rimewood logs', '#9cc8e0', 260, 'Frost-white wood from the Frostmere. It burns blue and slow.'],
 ['starwood_logs', 'Starwood logs', '#d8d0f0', 400, 'Glassy wood from a tree that grew from a fallen star. Faint lights drift in the grain.'],
 ['heartwood_logs', 'Heartwood logs', '#6a1e2a', 700, 'Dark red wood from the sunken grove. It beats, very slowly, like a heart.']]
  .forEach(([id, n, c, v, desc]) => { if (!ITEMS[id]) def(id, n, ['log', c], v, { desc }); });

// what else falls while you chop (see the gatherBonus hook below)
def('paperbark', 'Paperbark', ['paper', '#e8e0c8'], 3, { stack: true, desc: 'Curls of birch bark, thin as paper. Tinder, quiver lining, and scribes can press it into paper.' });
def('hazel_rod', 'Hazel rod', ['jshaft', '#a8804a'], 6, { stack: true, desc: 'A long springy hazel rod from the coppice. Good for light crossbows.' });
def('mist_sap', 'Mist sap', ['vial', '#b8c8d0'], 25, { desc: 'Cold sap that wept out of a mistbark cut. Staff-makers, brewers and herbalists all want it.' });
def('pine_resin', 'Pine resin', ['tallow', '#d8a040'], 8, { stack: true, desc: 'Sticky amber resin. Boil it with charcoal for pitch.' });
def('rime_shard', 'Rime shard', ['crystal_shard', '#cfeefa'], 40, { desc: 'A shard of frost that grew inside the wood. It never melts.' });
def('star_sap', 'Star sap', ['vial', '#e8e0ff'], 90, { desc: 'Sap that glows like a far-off star. Stargazers say it tracks the sky.' });
def('heart_amber', 'Heart-amber', ['gem', '#c0402a'], 250, { desc: 'A bead of old red amber from the heartwood. It is warm, and it pulses.' });

// ---------- trees (definitions only; region for the mainland) ----------
Object.assign(TREES, {
  birch: { name: 'Paperbark birch', lvl: 7, xp: 32, item: 'birch_logs', base: 0.32, fell: .2, respawn: 16, region: 'SR', extra: ['paperbark', 1 / 6, 'Some paperbark peels away as you chop.'] },
  hazel: { name: 'Hazel coppice', lvl: 35, xp: 82, item: 'hazel_logs', base: 0.21, fell: .14, respawn: 30, region: 'SR', extra: ['hazel_rod', 1 / 5, 'You cut a long hazel rod from the coppice.'] },
  ivy: { name: 'Ivy-choked wall', lvl: 40, xp: 70, item: 'ivy_leaves', base: 0.3, fell: .1, respawn: 40, region: 'SR' },
  mistbark: { name: 'Mistbark tree', lvl: 50, xp: 125, item: 'mistbark_logs', base: 0.16, fell: .12, respawn: 60, region: 'SR', extra: ['mist_sap', 1 / 10, 'Cold sap weeps from the cut. You catch some.'] },
  pine: { name: 'Pine tree', lvl: 55, xp: 48, item: 'pine_logs', base: 0.3, fell: .04, respawn: 20, region: 'SC', extra: ['pine_resin', 1 / 4, 'You scrape off a lump of resin.'] },
  emberoak: { name: 'Ember oak', lvl: 70, xp: 205, item: 'emberoak_logs', base: 0.1, fell: .12, respawn: 110, region: 'CP' },
  rimewood: { name: 'Rimewood tree', lvl: 78, xp: 255, item: 'rimewood_logs', base: 0.085, fell: .12, respawn: 140, region: 'FM', extra: ['rime_shard', 1 / 12, 'A rime shard cracks out of the wood.'] },
  starwood: { name: 'Starwood tree', lvl: 85, xp: 320, item: 'starwood_logs', base: 0.07, fell: .1, respawn: 180, region: 'SW', extra: ['star_sap', 1 / 14, 'A drop of glowing sap runs down the bark.'] },
  heartwood: { name: 'Heartwood tree', lvl: 92, xp: 400, item: 'heartwood_logs', base: 0.05, fell: .06, respawn: 240, region: 'DD', extra: ['heart_amber', 1 / 30, 'A bead of heart-amber drops into your hand. It is warm.'] },
});
def('ivy_leaves', 'Ivy leaves', ['herb', '#3a7a30'], 4, { desc: 'A tangle of ivy cut from an old wall. It rots down into fine compost.' });
// a tree's extra find, now and then, on top of the logs
{
  const baseBonus = gatherBonus;
  gatherBonus = function (o, skill, xp) {
    baseBonus(o, skill, xp);
    const T = o && o.t === 'tree' && TREES[o.k];
    if (T && T.extra && Math.random() < T.extra[1]) { giveItem(T.extra[0]); msg(T.extra[2], 'dim'); }
  };
}
(XUNLOCK.woodcutting = XUNLOCK.woodcutting || []).push(
  [40, 'Cut ivy from old walls (compost for Farming)'], [50, 'Mistbark weeps mist sap as you chop'],
  [55, 'Pine gives resin for pitch (Firemaking) and caulking (Sailing)'], [60, "The Woodsmen's Lodge in Cinderpeak's ember oak grove"],
  [70, 'Ember oak logs smoulder: they light without a tinderbox'], [80, 'Storm-felled rimewood in the Frostmere storms'],
  [92, 'The sunken heartwood grove in the Drowned Deep'], [99, 'Woodcutting mastery cloak']);

// ---------- Firemaking ----------
Object.assign(FIRE_LOGS, { birch_logs: [7, 50], hazel_logs: [35, 105], mistbark_logs: [50, 150], pine_logs: [55, 120],
  emberoak_logs: [70, 270], rimewood_logs: [78, 315], starwood_logs: [85, 355], heartwood_logs: [92, 410] });
// keep the logs in level order: feeding a bonfire burns the last one you can in this order
{ const E = Object.entries(FIRE_LOGS).sort((a, b) => a[1][0] - b[1][0]); for (const [k] of E) delete FIRE_LOGS[k]; for (const [k, v] of E) FIRE_LOGS[k] = v; }
// ember oak still smoulders: blow on it and it lights, tinderbox or not
ITEMS.emberoak_logs.selflight = true;
XINV.push((s, i, out, nm) => { if (ITEMS[s.id].selflight && !hasFireStarter()) out.push({ label: 'Light', ...nm, fn: () => lightFire(s.id) }); });
{
  const baseLight = lightFire;
  lightFire = function (id) {
    if (hasFireStarter() || !ITEMS[id] || !ITEMS[id].selflight) return baseLight(id);
    const [need] = FIRE_LOGS[id];
    if (lvl('firemaking') < need) { msg(`You need a Firemaking level of ${need} to burn ${ITEMS[id].name.toLowerCase()}.`); return; }
    if (!canBurn(P.x, P.y)) { msg("You can't light a fire here."); return; }
    clearActivity(); P.path = [];
    P.action = { kind: 'fire', log: id, start: G.tick };
    msg('You blow on the smouldering heart of the log.', 'dim');
  };
}
// charcoal and pitch: slow-burnt logs, and pine resin boiled down with charcoal
def('charcoal', 'Charcoal', ['coal', '#3a3430'], 12, { stack: true, desc: 'Logs burnt slow and starved of air. Smiths, glassblowers and scribes all have a use for it.' });
def('pitch', 'Pitch', ['tallow', '#2a2018'], 30, { desc: 'Black, sticky pine pitch. It waterproofs hulls and makes a torch burn for hours.' });
def('pitch_torch', 'Pitch torch', ['torch', '#f0a030'], 60, { lasts: 1, desc: 'A torch dipped in pine pitch. It burns for hours and no cave draught can put it out.' });
LIGHTS.push('pitch_torch');
RECIPES.push(
  { id: 'burn_charcoal', station: 'range', skill: 'firemaking', lvl: 10, xp: 22, in: [['logs', 2]], out: ['charcoal', 1], ticks: 4, verb: 'char' },
  { id: 'burn_oak_charcoal', station: 'range', skill: 'firemaking', lvl: 25, xp: 45, in: [['oak_logs', 1], ['paperbark', 1]], out: ['charcoal', 2], ticks: 4, verb: 'char' },
  { id: 'boil_pitch', station: 'range', skill: 'firemaking', lvl: 56, xp: 60, in: [['pine_resin', 3], ['charcoal', 1]], out: ['pitch', 1], ticks: 4, verb: 'boil' },
  { id: 'pyre_pitch_torch', station: 'tallowpot', skill: 'firemaking', lvl: 60, xp: 45, in: [['pine_logs', 1], ['pitch', 1]], out: ['pitch_torch', 1], ticks: 2, verb: 'dip' });
// pyre logs for every new wood (light them with bones in your pack: the bones burn for Prayer)
[['birch_pyre_logs', 'Paperbark pyre logs', 'birch_logs', 12, 60, '#e0d4b0'], ['hazel_pyre_logs', 'Hazel pyre logs', 'hazel_logs', 40, 125, '#b08a52'],
 ['mistbark_pyre_logs', 'Mistbark pyre logs', 'mistbark_logs', 54, 190, '#9aa8ae'], ['pine_pyre_logs', 'Pine pyre logs', 'pine_logs', 58, 150, '#d0a868'],
 ['emberoak_pyre_logs', 'Ember oak pyre logs', 'emberoak_logs', 74, 330, '#c0502a'], ['rimewood_pyre_logs', 'Rimewood pyre logs', 'rimewood_logs', 82, 370, '#aed4e8'],
 ['starwood_pyre_logs', 'Starwood pyre logs', 'starwood_logs', 88, 420, '#e0d8f4'], ['heartwood_pyre_logs', 'Heartwood pyre logs', 'heartwood_logs', 95, 500, '#7a2a34']]
  .forEach(([id, name, log, l, xp, col]) => {
    def(id, name, ['pyrelogs', col], 20 + l * 3, { pyre: [l, xp], desc: `Logs rubbed with tallow. Light them with bones in your pack and the bones burn for Prayer xp, as at an altar. Needs Firemaking ${l}.` });
    RECIPES.push({ id: 'pyre_' + id, station: 'tallowpot', skill: 'firemaking', lvl: l, xp: 0, in: [[log, 1], ['tallow', 1]], out: [id, 1], ticks: 2, verb: 'rub' });
  });
(XUNLOCK.firemaking = XUNLOCK.firemaking || []).push(
  [50, 'Light the beacon chain on the Saltcliff coast'], [70, 'Ember oak lights without a tinderbox'], [70, 'Cinderpeak signal fires'],
  [78, 'Rimewood fires: a slow blue flame that keeps the Frostmere cold off'], [85, 'Light the Starwatch braziers'], [99, 'Firemaking mastery cloak']);

// ---------- Fletching: bows ----------
// key, log, name, shortbow level, longbow level (0: none), ranged to wield, accuracy, xp short, xp long, extra input, speed
// Paperbark bows are quick and light; the heartwood bow is a single long war-bow with heart-amber in the grip.
const BOWS2 = [['birch_', 'birch_logs', 'Paperbark ', 7, 0, 3, 10, 16, 0, null],
  ['emberoak_', 'emberoak_logs', 'Ember oak ', 75, 78, 50, 62, 170, 185, ['cb_string', 1]],
  ['starwood_', 'starwood_logs', 'Starwood ', 85, 88, 60, 76, 205, 222, ['cb_string', 1]]];
BOWS2.forEach(([k, log, nm, sl, ll, req, rng, sx, lx, extra]) => {
  const col = ITEMS[log].icon[1];
  [['shortbow', sl, sx, k === 'birch_' ? 3 : 4, 7], ['longbow', ll, lx, 5, 9]].forEach(([b, fl, xp, speed, range]) => {
    if (!fl) return;
    const id = k + b, long = b === 'longbow', ex = { equip: { slot: 'weapon', rng, req: { ranged: req } }, bow: { speed, range, long }, col };
    if (k === 'birch_') ex.desc = 'A whippy little bow of paperbark birch. It looses very quickly, but not very hard.';
    if (k === 'emberoak_') ex.desc = 'The ember oak still smoulders in the limbs: arrows leave it trailing sparks.';
    if (k === 'starwood_') ex.desc = 'Faint lights drift along the limbs. It never misses the sky.';
    def(id, nm + b, ['bow', col, long ? 'long' : ''], (long ? 1.5 : 1) * (8 + ITEMS[log].value * 6), ex);
    RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: fl, xp, in: extra ? [[log, long ? 2 : 1], extra] : [[log, 1]], out: [id, 1], ticks: 3, verb: 'carve' });
  });
  BOWS.push([k, log, nm, sl, ll || sl, req, rng, sx, lx || sx]); // so the Ranged tip names them
});
def('heartwood_bow', 'Heartwood bow', ['bow', '#6a1e2a', 'long'], 9000, { equip: { slot: 'weapon', rng: 92, rstr: 4, req: { ranged: 75 } }, bow: { speed: 4, range: 9, long: true }, col: '#6a1e2a',
  desc: 'A long war-bow of living heartwood, with heart-amber set in the grip. It shoots as fast as a shortbow.' });
RECIPES.push({ id: 'fletch_heartwood_bow', station: 'fletch', skill: 'fletching', lvl: 92, xp: 260, in: [['heartwood_logs', 2], ['heart_amber', 1], ['heartgem', 1], ['cb_string', 1]], out: ['heartwood_bow', 1], ticks: 4, verb: 'carve' });
BOWS.push(['heartwood_', 'heartwood_logs', 'Heartwood ', 92, 92, 75, 92, 260, 260]);

// ---------- Fletching: shafts ----------
RECIPES.push(
  { id: 'fletch_birch_shafts', station: 'fletch', skill: 'fletching', lvl: 7, xp: 7, in: [['birch_logs', 1]], out: ['arrow_shaft', 20], ticks: 3, verb: 'carve' },
  { id: 'fletch_pine_jshafts', station: 'fletch', skill: 'fletching', lvl: 56, xp: 25, in: [['pine_logs', 1]], out: ['javelin_shaft', 40], ticks: 3, verb: 'carve' },
  { id: 'fletch_emberoak_shafts', station: 'fletch', skill: 'fletching', lvl: 72, xp: 22, in: [['emberoak_logs', 1]], out: ['arrow_shaft', 75], ticks: 3, verb: 'carve' },
  { id: 'fletch_starwood_shafts', station: 'fletch', skill: 'fletching', lvl: 86, xp: 26, in: [['starwood_logs', 1]], out: ['arrow_shaft', 90], ticks: 3, verb: 'carve' });

// ---------- Fletching: crossbow stocks and crossbows for the new metals ----------
// limbs come from the anvil (<metal>_limbs, Smithing); colours below are the metals' look in the icon
[['yew_cb_stock', 'Yew crossbow stock', 'yew_logs', 62, 50], ['emberoak_cb_stock', 'Ember oak crossbow stock', 'emberoak_logs', 71, 62],
 ['rimewood_cb_stock', 'Rimewood crossbow stock', 'rimewood_logs', 79, 72], ['starwood_cb_stock', 'Starwood crossbow stock', 'starwood_logs', 86, 82]]
  .forEach(([id, n, log, l, xp]) => {
    def(id, n, ['cbstock', ITEMS[log].icon[1]], 6 + ITEMS[log].value * 2);
    RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: l, xp, in: [[log, 1]], out: [id, 1], ticks: 3, verb: 'carve' });
  });
[['emberite', 'Emberite', '#e2582a', 'yew_cb_stock', 'yew_logs', 64, 120, 50, 54, 'Its limbs glow dull red after every shot.'],
 ['tidesteel', 'Tidesteel', '#3f9aa8', 'emberoak_cb_stock', 'emberoak_logs', 74, 140, 60, 66, 'Sea-blue limbs that never rust, even in the spray.'],
 ['starmetal', 'Starmetal', '#c8c0ff', 'rimewood_cb_stock', 'rimewood_logs', 82, 165, 70, 80, 'Cold, pale and terribly strong. The string hums.'],
 ['aetherite', 'Aetherite', '#9af0d8', 'starwood_cb_stock', 'starwood_logs', 90, 190, 80, 95, 'Light as air. The bolt is gone before you hear the string.']]
  .forEach(([m, nm, col, stock, log, l, xp, req, rng, desc]) => {
    const id = m + '_crossbow';
    if (ITEMS[id]) return; // the metals file may make it already
    def(id, nm + ' crossbow', ['crossbow', col, ITEMS[log].icon[1]], 40 + ITEMS[log].value * 4 + req * 30,
      { col, equip: { slot: 'weapon', rng, req: { ranged: req } }, bow: { speed: 6, range: 8, long: false, xbow: true }, desc });
    RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: l, xp, in: [[stock, 1], [m + '_limbs', 1], ['cb_string', 1]], out: [id, 1], ticks: 4, verb: 'fletch' });
  });
// the hazel light crossbow: a springy hazel-rod bow on a steel stirrup. Weaker than a steel crossbow, but it reloads fast
def('hazel_crossbow', 'Hazel light crossbow', ['crossbow', '#cfd5dd', '#a8804a'], 420, { col: '#a8804a', equip: { slot: 'weapon', rng: 30, req: { ranged: 33 } },
  bow: { speed: 4, range: 7, long: false, xbow: true }, desc: 'Hazel rods bent into a light bow on a steel stirrup. It reloads nearly as fast as a shortbow.' });
RECIPES.push({ id: 'fletch_hazel_crossbow', station: 'fletch', skill: 'fletching', lvl: 36, xp: 70, in: [['hazel_logs', 1], ['hazel_rod', 3], ['steel_limbs', 1], ['cb_string', 1]], out: ['hazel_crossbow', 1], ticks: 4, verb: 'fletch' });

// ---------- Fletching: staffs for Magic ----------
// id, name, colour, fletching level, xp, inputs, magic bonus, magic level, value, description
[['hazel_staff', 'Hazel staff', '#a8804a', 35, 40, [['hazel_logs', 1]], 7, 10, 90, 'A straight hazel staff. Dowsers swear it twitches near water.'],
 ['mistbark_staff', 'Mistbark staff', '#8a9aa0', 52, 70, [['mistbark_logs', 1], ['mist_sap', 1]], 13, 40, 700, 'Mist curls off it. Spells cast through it are hard to see coming.'],
 ['rimewood_staff', 'Rimewood staff', '#9cc8e0', 78, 120, [['rimewood_logs', 1], ['rime_shard', 1], ['silver_bar', 1]], 19, 60, 4000, 'Frost-white with a silver ferrule. The air round it is always cold.'],
 ['starwood_staff', 'Starwood staff', '#d8d0f0', 86, 150, [['starwood_logs', 1], ['star_sap', 1], ['gold_bar', 1]], 22, 70, 7000, 'Lights drift up the grain toward the tip, like stars rising.'],
 ['heartwood_staff', 'Heartwood staff', '#6a1e2a', 94, 200, [['heartwood_logs', 2], ['heart_amber', 1]], 26, 80, 12000, 'It beats in your hand. The deep remembers whoever carries it.']]
  .forEach(([id, n, col, l, xp, inp, mag, mreq, v, desc]) => {
    def(id, n, ['oak_staff', col], v, { equip: { slot: 'weapon', atk: Math.round(mag / 4), str: Math.round(mag / 6), mag, req: { magic: mreq } }, staff: true, col, desc });
    RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: l, xp, in: inp, out: [id, 1], ticks: 3, verb: 'carve' });
  });

// ---------- Fletching / Ranged: quivers (belt slot) ----------
// id, name, colour, fletching level, xp, inputs, ranged accuracy, ranged strength, ranged level, value, description
[['bark_quiver', 'Paperbark quiver', '#d8cdb0', 8, 15, [['leather', 1], ['paperbark', 2]], 2, 0, 7, 40, 'A leather quiver lined with paperbark. The arrows come out clean and quiet.'],
 ['hazel_quiver', 'Hazel quiver', '#a8804a', 38, 55, [['hardened_leather', 1], ['hazel_rod', 2]], 4, 1, 35, 300, 'Hardened leather on a hazel frame. It holds its shape at a run.'],
 ['emberoak_quiver', 'Ember oak quiver', '#b0441e', 74, 110, [['salamander_hide', 1], ['emberoak_logs', 1]], 6, 2, 55, 2500, 'Salamander hide on smouldering ember oak: arrows drawn from it come out warm.'],
 ['starwood_quiver', 'Starwood quiver', '#d8d0f0', 89, 160, [['silk_cloth', 2], ['starwood_logs', 1], ['star_sap', 1]], 8, 3, 75, 6000, 'Silk over starwood. It glows faintly, so you can always find the next arrow.'],
 ['heartwood_quiver', 'Heartwood quiver', '#6a1e2a', 96, 220, [['deepscale', 2], ['heartwood_logs', 1], ['heart_amber', 1]], 10, 5, 90, 15000, 'Deepscale and heartwood. Your hand finds the arrow before you think of it.']]
  .forEach(([id, n, col, l, xp, inp, rng, rstr, req, v, desc]) => {
    def(id, n, ['pouch', col], v, { equip: { slot: 'belt', rng, rstr, req: { ranged: req } }, col, desc });
    RECIPES.push({ id: 'fletch_' + id, station: 'fletch', skill: 'fletching', lvl: l, xp, in: inp, out: [id, 1], ticks: 4, tool: 'needle', verb: 'make' });
  });
(XUNLOCK.fletching = XUNLOCK.fletching || []).push([99, 'Fletching mastery cloak']);
(XUNLOCK.ranged = XUNLOCK.ranged || []).push([99, 'Ranged mastery cloak']);

// ---------- mastery cloaks (bought from the skill's teacher later) ----------
[['woodcutting_cape', 'Woodcutting', '#4a7a30', '#a06a34', 'Bark-brown and leaf-green. Trees seem to lean toward you.'],
 ['fletching_cape', 'Fletching', '#2f6a5a', '#e8e0c8', 'Trimmed with a fan of feathers. Your knife never slips.'],
 ['firemaking_cape', 'Firemaking', '#c84a1a', '#f0c040', 'It smells of woodsmoke and never feels cold.'],
 ['ranged_cape', 'Ranged', '#3a5a2a', '#c8b070', 'Cut short at the shoulder, so nothing catches the bowstring.']]
  .forEach(([id, sk, col, col2, desc]) => def(id, sk + ' mastery cloak', ['cloak', col, col2], 99000,
    { equip: { slot: 'cape', def: 3, rng: sk === 'Ranged' ? 3 : 0 }, col, desc: desc + ` Proof of 99 ${sk}.` }));
