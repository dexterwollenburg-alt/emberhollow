'use strict';
// Emberhollow - four more skills: Farming, Herblore, Agility and Magic.
// Their data, their rules, and their teachers. The rest of the game calls in here through a few small hooks.

// ---------- the skills ----------
{
  const add = (id, name, icon, after) => { const i = after ? SKILLS.findIndex(s => s.id === after) + 1 : SKILLS.length; SKILLS.splice(i, 0, { id, name }); SKILL_NAME[id] = name; SKILL_ICON[id] = icon; };
  add('magic', 'Magic', ['staff', '#7fa8ff'], 'prayer');
  add('agility', 'Agility', ['boots', '#8a5a2b']);
  add('herblore', 'Herblore', ['vial', '#4cae48']);
  add('farming', 'Farming', ['sprout']);
}

// ============================== FARMING ==============================
// Plant seeds in garden patches. They grow in real time, even while the game is closed, and when they are ripe
// you pick a good handful from each one.
def('trowel', 'Gardening trowel', ['trowel'], 4, { desc: 'For planting seeds in a garden patch.' });
def('moonleaf', 'Moonleaf', ['herb', '#8ab0d8'], 45, { desc: 'A silvery herb whose leaves only open at night. Apothecaries use it.' });
def('bloodthistle', 'Bloodthistle', ['herb', '#b8304a'], 110, { desc: 'A prickly red herb, prized for the strongest potions.' });
SEEDS.push(['moonleaf_seed', 'Moonleaf seed', '#8ab0d8'], ['thistle_seed', 'Bloodthistle seed', '#b8304a']);
def('moonleaf_seed', 'Moonleaf seed', ['seed', '#8ab0d8'], 45, { stack: true });
def('thistle_seed', 'Bloodthistle seed', ['seed', '#b8304a'], 90, { stack: true });
for (const [id] of SEEDS) ITEMS[id].desc = 'A seed for planting in a garden patch. You need a trowel.';
// seed: farming level, xp for planting it, xp for each crop picked, what grows, minutes to grow, the crop's name, its colour
const FARM = {};
[['berry_seed', 1, 8, 9, 'berries', 10, 'Brambles', '#5a2a6a'], ['spore_cap', 5, 10, 11, 'wild_mushroom', 12, 'Mushrooms', '#c8382e'],
 ['herb_seed', 9, 11, 12.5, 'wild_herb', 20, 'Herbs', '#5fae48'], ['hazel_seed', 15, 15, 16, 'hazelnuts', 25, 'Hazel', '#a8733a'],
 ['flower_seed', 21, 20, 22, 'honeybloom', 25, 'Honeyblooms', '#f0c040'], ['moonleaf_seed', 26, 26, 29, 'moonleaf', 30, 'Moonleaf', '#a8c8f0'],
 ['apple_seed', 32, 33, 36, 'crab_apple', 40, 'Crab apples', '#c8302a'], ['thistle_seed', 38, 40, 45, 'bloodthistle', 40, 'Bloodthistle', '#c8304a'],
 ['ember_seed', 45, 55, 60, 'ember_root', 60, 'Emberroot', '#ff8a3a']]
  .forEach(([id, lvl, pxp, hxp, item, mins, name, col]) => FARM[id] = { id, lvl, pxp, hxp, item, mins, name, col });
Object.assign(OBJ_NAME, { patch: 'Garden patch', compost: 'Compost heap', herbtable: 'Mixing bench', potshelf: 'Potion shelf', herbbed: 'Herb bed', dryrack: 'Drying rack', brewpot: 'Cauldron' });
Object.assign(OBJ_DESC, { herbbed: 'A raised bed of herbs: sage, lavender, chamomile, mint. Sorrel keeps them for her own brews.', dryrack: 'Bunches of herbs hung upside down to dry. The whole garden smells of them.', brewpot: 'A little cauldron simmering over the coals. Something green and bubbling.' });
Object.assign(OBJ_DESC, { compost: 'A heap of compost, steaming gently. It smells like hard work.', herbtable: 'A bench for mixing potions, stained every colour there is.', potshelf: 'Rows of little bottles, every one labelled in tiny writing.' });

// (patches on the mainland are kept apart from the island's: their keys start 'm:')
const patchKey = o => (World.land === 'island' ? '' : 'm:') + o.x + ',' + o.y;
// what is growing in a patch: the seed, how far grown (0 to 1), and whether it is ready
function patchState(o) {
  const s = P && P.farm && P.farm[patchKey(o)]; if (!s || !FARM[s.seed]) return null;
  const F = FARM[s.seed], mins = s.mins || F.mins, g = Math.min(1, (Date.now() - s.at) / (mins * 60000));
  return { s, F, g, mins, ripe: g >= 1 };
}
const minsLeft = st => Math.max(1, Math.ceil(st.mins * (1 - st.g)));
// on the island everything grows ten times as fast (a minute for brambles), so you can see a crop through to the end
const growMins = (F, o) => onIsland(o.x, o.y) ? Math.max(1, Math.round(F.mins / 10)) : F.mins;
const plantable = () => SEEDS.map(([id]) => id).filter(id => invCount(id) && lvl('farming') >= FARM[id].lvl);
function patchVerb(o) { const st = patchState(o); return !st ? 'Plant' : st.ripe ? 'Harvest' : 'Inspect'; }
function patchName(o) { const st = patchState(o); return st ? st.F.name + ' patch' : 'Garden patch'; }
function patchDesc(o) {
  const st = patchState(o);
  if (!st) return 'An empty garden patch, dug over and ready for planting.';
  return st.ripe ? `${st.F.name}, ready to harvest.` : `${st.F.name}, growing nicely. Ready in about ${minsLeft(st)} minute${minsLeft(st) > 1 ? 's' : ''}.`;
}
function startPlant(o, seed) {
  if (patchState(o)) { useFarmPatch(o); return; }
  if (!invCount('trowel')) { msg('You need a gardening trowel to plant seeds. Gardener Tamsin sells them, at the allotments on the farm.'); return; }
  seed = seed || plantable().sort((a, b) => FARM[b].lvl - FARM[a].lvl)[0];
  if (!seed) {
    const any = SEEDS.find(([id]) => invCount(id));
    msg(any ? `You need a Farming level of ${FARM[any[0]].lvl} to plant ${ITEMS[any[0]].name.toLowerCase()}s.` : 'You have no seeds to plant. Forage for them in the woods, or buy some from Gardener Tamsin.'); return;
  }
  if (lvl('farming') < FARM[seed].lvl) { msg(`You need a Farming level of ${FARM[seed].lvl} to plant that.`); return; }
  face(P, o.x, o.y);
  P.action = { kind: 'plant', obj: o, seed, cd: 3 };
  msg(`You dig a little hole for the ${ITEMS[seed].name.toLowerCase()}.`, 'dim');
}
function plantTick(a) {
  P.anim = G.tick; if (--a.cd > 0) return;
  P.action = null;
  if (patchState(a.obj) || !invCount(a.seed)) return;
  const F = FARM[a.seed];
  removeItem(a.seed, 1);
  const mins = growMins(F, a.obj);
  P.farm[patchKey(a.obj)] = { seed: a.seed, at: Date.now(), mins, left: 3 + Math.floor(Math.random() * 4) + Math.floor(lvl('farming') / 25) };
  addXp('farming', F.pxp); Sfx.play('get'); fx(a.obj.x, a.obj.y, 'leaf', 8); maybeMote('farming', F.pxp);
  msg(`You plant the seed. ${F.name} will be ready in about ${mins} minute${mins > 1 ? 's' : ''}, even if you leave the game.`, 'dim');
  lessonStep('farming', 'plant');
}
function useFarmPatch(o, seed) {
  const st = patchState(o);
  if (!st) { startPlant(o, seed); return; }
  if (!st.ripe) { msg(patchDesc(o)); return; }
  if (!canHold(st.F.item)) { msg('Your inventory is too full to hold any more.'); return; }
  face(P, o.x, o.y);
  P.action = { kind: 'harvest', obj: o, cd: 2 }; msg(`You begin to harvest the ${st.F.name.toLowerCase()}.`, 'dim');
}
function harvestTick(a) {
  const st = patchState(a.obj); if (!st || !st.ripe) { P.action = null; return; }
  P.anim = G.tick; if (--a.cd > 0) return; a.cd = 2;
  if (!canHold(st.F.item)) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  addItem(st.F.item, 1); addXp('farming', st.F.hxp); Sfx.play('get'); fx(a.obj.x, a.obj.y, 'leaf', 5); lessonStep('farming', 'harvest');
  { const nm = ITEMS[st.F.item].name.toLowerCase(); msg(`You pick ${nm.endsWith('s') ? 'some ' + nm : an(nm)}.`, 'dim'); } maybeMote('farming', st.F.hxp);
  if (Math.random() < 1 / 10) { giveItem(st.s.seed); msg(`A seed comes away in your hand: ${an(ITEMS[st.s.seed].name.toLowerCase())}.`, 'dim'); }
  if (--st.s.left <= 0) { delete P.farm[patchKey(a.obj)]; msg('The patch is bare now. Plant something new!', 'quest'); P.action = null; }
}

// ============================== HERBLORE ==============================
// Mix potions: a vial of water, a herb and one more ingredient, ground together with a pestle and mortar.
// Mix them anywhere from your inventory, or at the mixing bench in the herb garden.
def('pestle', 'Pestle and mortar', ['pestle'], 4, { desc: 'For grinding herbs. You need one to mix potions.' });
def('vial', 'Vial of water', ['vial', '#9ad0f0'], 3, { desc: 'A glass vial of clean water. Every potion starts with one of these.' });
// level 1 is grinding, not potions: a wild herb ground to paste is the first thing an apothecary learns
def('herb_paste', 'Herb paste', ['dust', '#6a9a48'], 6, { desc: 'A wild herb ground to a green paste. It keeps until a potion needs it: berries and paste in a vial make a mending draught.' });
RECIPES.push({ id: 'grind_herb', station: 'mix', skill: 'herblore', lvl: 1, xp: 5, in: [['wild_herb', 1]], out: ['herb_paste', 1], ticks: 2, tool: 'pestle', verb: 'grind' });
// id, name, colour, herblore level, xp, herb, second ingredient, what it does
const POTIONS = [
  ['mend_draught', 'Mending draught', '#e04848', 15, 45, 'herb_paste', 'berries', { heal: 7 }],
  ['keen_tonic', 'Keen tonic', '#4aa8e0', 5, 37.5, 'wild_herb', 'wild_mushroom', { boost: ['attack'], b: 3, p: .1 }],
  ['ox_tonic', 'Ox tonic', '#d08a3a', 12, 50, 'wild_herb', 'hazelnuts', { boost: ['strength'], b: 3, p: .1 }],
  ['bark_tonic', 'Barkskin tonic', '#6a9a48', 20, 62.5, 'moonleaf', 'crab_apple', { boost: ['defence'], b: 3, p: .1 }],
  ['spirit_draught', 'Spirit draught', '#c8d8ff', 28, 70, 'moonleaf', 'bones', { pray: 7, pp: .25 }],
  ['hawk_tonic', 'Hawkeye tonic', '#e8c040', 34, 80, 'moonleaf', 'feather', { boost: ['ranged'], b: 4, p: .1 }],
  ['sage_tonic', 'Sage tonic', '#a070e0', 40, 90, 'bloodthistle', 'honeybloom', { boost: ['magic'], b: 4, p: .1 }],
  ['mend_brew', 'Mending brew', '#b02848', 47, 110, 'bloodthistle', 'berries', { heal: 15 }],
  ['ember_elixir', 'Ember elixir', '#ff8a3a', 55, 150, 'bloodthistle', 'ember_root', { boost: ['attack', 'strength', 'defence'], b: 5, p: .15 }],
];
POTIONS.forEach(([id, name, col, lvl, xp, herb, sec, d]) => {
  const what = d.heal ? `Heals ${d.heal}.` : d.pray ? 'Restores prayer points.' : `Raises your ${d.boost.map(s => SKILL_NAME[s]).join(', ').replace(/, ([^,]*)$/, ' and $1')} for a while.`;
  def(id, name, ['vial', col], 10 + lvl * 6, { drink: d, desc: `A potion. ${what}` });
  RECIPES.push({ id: 'mix_' + id, station: 'mix', skill: 'herblore', lvl, xp, in: [['vial', 1], [herb, 1], [sec, 1]], out: [id, 1], ticks: 2, tool: 'pestle', verb: 'mix' });
});
function drink(i) {
  const s = P.inv[i], it = ITEMS[s.id], d = it.drink;
  if (G.tick < P.eatAt) return;
  P.inv[i] = null; P.eatAt = G.tick + 3; P.atkCd = Math.max(P.atkCd, 2);
  const did = [];
  if (d.heal) { P.hp = Math.min(maxHp(), P.hp + d.heal); did.push('It heals some health.'); }
  if (d.energy) { P.energy = Math.min(100, (P.energy || 0) + d.energy); did.push('Your legs feel fresh again.'); }
  if (d.pray) { P.pp = Math.min(lvl('prayer'), P.pp + d.pray + Math.floor(lvl('prayer') * d.pp)); did.push('Your prayer points are restored.'); }
  if (d.boost) { for (const sk of d.boost) P.boost[sk] = Math.max(P.boost[sk] || 0, d.b + Math.floor(lvl(sk) * d.p)); did.push(`You feel your ${d.boost.map(s => SKILL_NAME[s]).join(', ')} rise.`); }
  msg(`You drink the ${it.name.toLowerCase()}. ${did.join(' ')}`); Sfx.play('eat'); fx(P.x, P.y, 'level', 8, it.icon[1]); UI.dirty = true;
}
// boosts wear off: one level a minute, like the classic game
function boostTick() {
  if (G.tick % 100 || !P.boost) return;
  for (const k in P.boost) { if (--P.boost[k] <= 0) { delete P.boost[k]; msg(`The boost to your ${SKILL_NAME[k]} has worn off.`, 'dim'); } UI.dirty = true; }
}
const boosted = s => baseLvl(s) + ((P.boost && P.boost[s]) || 0);

// ============================== AGILITY ==============================
// Run laps of an obstacle course. Every obstacle gives xp, and finishing a whole lap in order gives a bonus.
// Higher Agility makes you a little quicker on your feet.
// Each obstacle: where it stands, its model, the tile you start from, then each step across it
// (x, y, and how high you are off the ground), and the xp it gives.
const COURSES = {
  pond: { name: 'Pondside Course', lvl: 1, lap: 30, obs: [
    { at: [30, 24], t: 'agilog', k: 'e5', name: 'Balance log', verb: 'Walk-across', xp: 7, from: [29, 24], path: [[30, 24, .32], [31, 24, .32], [32, 24, .32], [33, 24, .32], [34, 24, .32], [35, 24, 0]], say: 'You walk carefully along the log...' },
    { at: [36, 26], t: 'agilnet', name: 'Climbing net', verb: 'Climb-over', xp: 8, from: [36, 25], path: [[36, 25, .5], [36, 26, 1.35], [36, 26, 1.1], [36, 27, 0]], say: 'You climb up and over the net...' },
    { at: [35, 31], t: 'agilrope', name: 'Rope swing', verb: 'Swing-on', xp: 9, from: [33, 29], path: [[33, 30, 0], [33, 30, 0], [33, 31, 0], [33, 32, 0], [33, 33, 0], [33, 33, 0]], say: 'You grab the rope and swing out over the pond...' },
    { at: [30, 33], t: 'agilwall', name: 'Low wall', verb: 'Climb-over', xp: 6, from: [31, 33], path: [[31, 33, .25], [30, 33, .78], [29, 33, 0]], say: 'You scramble over the wall...' },
    { at: [29, 32], t: 'agilog', k: 'n5', name: 'Balance log', verb: 'Walk-across', xp: 7, from: [29, 33], path: [[29, 32, .32], [29, 31, .32], [29, 30, .32], [29, 29, .32], [29, 28, .32], [29, 27, 0]], say: 'You walk carefully along the log...' },
  ] },
};
for (const id in COURSES) COURSES[id].obs.forEach((ob, i) => { ob.c = COURSES[id]; ob.cid = id; ob.i = i; });
Object.assign(OBJ_DESC, { agilog: 'A log laid across the course. Mind your footing.', agilnet: 'A climbing net, strung tight between two posts.', agilrope: 'A rope hanging over the pond. Hold on tight.', agilwall: 'A low stone wall. Nothing a nimble person cannot get over.' });
const agilBusy = () => !!(P && P.action && P.action.kind === 'agil');
// the wall, the logs and the net can be crossed from either end: the same steps mirrored about the middle, starting
// from the far end. The rope swing too: from either bank across the pond.
function agilBack(ob) {
  if (ob.back !== undefined) return ob.back;
  const end = ob.path[ob.path.length - 1], cx = ob.from[0] + end[0], cy = ob.from[1] + end[1];
  return ob.back = Object.assign(Object.create(ob), { from: [end[0], end[1]], path: ob.path.map(([x, y, l]) => [cx - x, cy - y, l]), back: null });
}
// whichever end you are nearer to
function agilSide(ob) {
  const b = agilBack(ob); if (!b) return ob;
  const d = f => Math.hypot(f[0] - P.x, f[1] - P.y);
  return d(b.from) < d(ob.from) ? b : ob;
}
function startAgility(o) {
  const ob = o.agil && agilSide(o.agil); if (!ob) return;
  if (lvl('agility') < ob.c.lvl) { msg(`You need an Agility level of ${ob.c.lvl} to use the ${ob.c.name}.`); return; }
  if (P.x !== ob.from[0] || P.y !== ob.from[1]) { P.goal = { kind: 'obj', obj: o, at: ob.from }; return; }
  P.action = { kind: 'agil', ob, i: 0 }; P.agilBase = ob.from; P.anim = G.tick;
  msg(ob.say, 'dim');
}
function agilTick(a) {
  const ob = a.ob;
  if (a.i < ob.path.length) {
    const [x, y, l] = ob.path[a.i++];
    // the rope swing is drawn as one leap and swing (render3d.js), so the tile moves on without a walk to it
    if (x !== P.x || y !== P.y) { face(P, x, y); P.x = x; P.y = y; if (ob.t === 'agilrope') P.trail = [[x, y]]; else P.trail.push([x, y]); }
    P.lift = l; P.anim = G.tick; return;
  }
  P.action = null; P.lift = null;
  addXp('agility', ob.xp); Sfx.play('get'); maybeMote('agility', ob.xp);
  // laps: the obstacles must be done in order, starting from the first
  const lap = P.flags.lap && P.flags.lap.c === ob.cid ? P.flags.lap : { c: ob.cid, n: 0 };
  lap.n = ob.i === lap.n ? lap.n + 1 : ob.i === 0 ? 1 : 0;
  // in the lesson, say how far round you are, or that a lap must start from the first obstacle
  const N = ob.c.obs.length, lesson = P.lessons.agility === 1;
  if (lesson && lap.n > 0 && lap.n < N) setTimeout(() => questMsg(`Agility lesson: ${lap.n} of ${N} obstacles. On to the ${ob.c.obs[lap.n].name.toLowerCase()} next.`), 0);
  if (lesson && !lap.n) setTimeout(() => msg(`That one is out of order. A lap starts at the first ${ob.c.obs[0].name.toLowerCase()} and goes round in order.`, 'quest'), 0);
  if (lap.n >= N && lesson) setTimeout(() => lessonDone('agility'), 0);
  if (lap.n >= ob.c.obs.length) {
    lap.n = 0; addXp('agility', ob.c.lap); P.flags.laps = (P.flags.laps || 0) + 1; fx(P.x, P.y, 'level', 16); Sfx.play('chime');
    msg(`You finish a lap of the ${ob.c.name}!${onIsland(P.x, P.y) ? '' : ' Bonus xp.'} (${P.flags.laps} lap${P.flags.laps > 1 ? 's' : ''} so far)`, 'quest');
  } else msg('...and make it safely to the other side.', 'dim');
  P.flags.lap = lap;
}
// how much quicker you walk with the joystick: up to a quarter faster at level 99
const agilSpeed = () => 1 + (lvl('agility') - 1) * .0026;

// ============================== MAGIC ==============================
// Runes power spells. Pick a combat spell on the Magic tab and it becomes your attack until you pick it again.
// A staff adds to your magic, and an elemental staff gives you that rune for free.
const RUNES = [['gale', 'Gale', '#cfe4ee', 4], ['tide', 'Tide', '#3b78c2', 4], ['stone', 'Stone', '#9a7a52', 4], ['ember', 'Ember', '#e8602a', 4],
               ['spirit', 'Spirit', '#b080e0', 8], ['storm', 'Storm', '#5a5ad0', 40], ['weave', 'Weave', '#3aa870', 50]];
RUNES.forEach(([k, n, c, v]) => def(k + '_rune', n + ' rune', ['rune', c], v, { stack: true, desc: `A small stone carved with the ${n.toLowerCase()} sign. Used for casting spells.` }));
def('oak_staff', 'Oak staff', ['staff', '#b58445'], 45, { equip: { slot: 'weapon', atk: 2, str: 1, mag: 6 }, staff: true, col: '#b58445', desc: 'A plain oak staff. Spells come easier with one in hand.' });
def('gale_staff', 'Staff of gales', ['staff', '#cfe4ee'], 650, { equip: { slot: 'weapon', atk: 3, str: 2, mag: 10, req: { magic: 20 } }, staff: true, rune: 'gale_rune', col: '#cfe4ee', desc: 'A breeze curls around it. While you hold it, you never run out of gale runes.' });
def('ember_staff', 'Staff of embers', ['staff', '#e8602a'], 1100, { equip: { slot: 'weapon', atk: 4, str: 3, mag: 13, req: { magic: 35 } }, staff: true, rune: 'ember_rune', col: '#e8602a', desc: 'Warm to the touch. While you hold it, you never run out of ember runes.' });
def('mage_hat', 'Apprentice hat', ['hat', '#3e3e9a'], 60, { equip: { slot: 'head', mag: 2 }, col: '#3e3e9a', hat: true });
def('mage_robe', 'Apprentice robe', ['body', '#3e3e9a'], 120, { equip: { slot: 'body', mag: 3 }, col: '#3e3e9a' });
def('mage_skirt', 'Apprentice skirt', ['legs', '#34347e'], 80, { equip: { slot: 'legs', mag: 2 }, col: '#34347e' });
const SPELLS = [
  { id: 'gale_spark', name: 'Gale Spark', lvl: 1, xp: 5.5, max: 2, runes: [['spirit_rune', 1], ['gale_rune', 1]], col: '#e8f6ff' },
  { id: 'tide_spark', name: 'Tide Spark', lvl: 5, xp: 7.5, max: 4, runes: [['spirit_rune', 1], ['tide_rune', 1], ['gale_rune', 1]], col: '#4a9af0' },
  { id: 'stone_spark', name: 'Stone Spark', lvl: 9, xp: 9.5, max: 6, runes: [['spirit_rune', 1], ['stone_rune', 2], ['gale_rune', 1]], col: '#b8905a' },
  { id: 'ember_spark', name: 'Ember Spark', lvl: 13, xp: 11.5, max: 8, runes: [['spirit_rune', 1], ['ember_rune', 3], ['gale_rune', 2]], col: '#ff7a30' },
  { id: 'gale_bolt', name: 'Gale Bolt', lvl: 23, xp: 13.5, max: 9, runes: [['storm_rune', 1], ['gale_rune', 2]], col: '#e8f6ff' },
  { id: 'tide_bolt', name: 'Tide Bolt', lvl: 29, xp: 16.5, max: 10, runes: [['storm_rune', 1], ['tide_rune', 2], ['gale_rune', 2]], col: '#4a9af0' },
  { id: 'stone_bolt', name: 'Stone Bolt', lvl: 35, xp: 19.5, max: 11, runes: [['storm_rune', 1], ['stone_rune', 3], ['gale_rune', 2]], col: '#b8905a' },
  { id: 'ember_bolt', name: 'Ember Bolt', lvl: 41, xp: 22.5, max: 12, runes: [['storm_rune', 1], ['ember_rune', 4], ['gale_rune', 3]], col: '#ff7a30' },
];
const SPELL_BY = {}; SPELLS.forEach(s => SPELL_BY[s.id] = s);
MOBS.spellpost = { name: 'Warding post', lvl: 0, hp: 30, att: 0, def: 1, max: 0, speed: 99, wander: 0, respawn: 2, still: true, train: 'magic', cap: 10, drops: [], desc: 'A stone post carved with wards. It drinks up spells harmlessly.' };
MOBS.goblin_shaman.drops.push(['spirit_rune', 3, 8, .3], ['gale_rune', 4, 10, .25], ['moonleaf_seed', 1, 1, .05]);
MOBS.goblin_chief.drops.push(['storm_rune', 2, 5, .3]);

const staffRune = () => P.equip.weapon && ITEMS[P.equip.weapon].rune;
const hasRunes = sp => sp.runes.every(([id, n]) => id === staffRune() || invCount(id) >= n);
const useRunes = sp => sp.runes.forEach(([id, n]) => { if (id !== staffRune()) removeItem(id, n); });
const autoSpell = () => P.spell && SPELL_BY[P.spell];
// o.fired: the spell was cast already (runes paid) and has just arrived (action combat); o.mul / o.acc: an ability's hit
function castAt(m, sp, o = {}) {
  if (!practiceOk(m, 'magic')) return;
  if (!o.fired) {
    if (lvl('magic') < sp.lvl) { msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); P.goal = null; return; }
    if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); P.goal = null; return; }
    useRunes(sp);
  }
  const b = bonuses(), L = Math.floor(boosted('magic') * pray('mag'));
  const xm = xMult(m), aRoll = (L + 8) * (b.mag + 64) * xm * (o.acc || 1), dRoll = (m.def.def + 9) * 64, hit = Math.random() < hitChance(aRoll, dRoll);
  let dmg = hit ? Math.floor(Math.random() * (Math.floor(sp.max * xm * (o.mul || 1)) + 1)) : 0;
  if (o.scale && dmg) dmg = sround(dmg * o.scale);
  dmg = Math.min(m.hp, dmg);
  const now = performance.now(), delay = o.fired ? 0 : 160 + Math.max(Math.abs(P.x - m.x), Math.abs(P.y - m.y)) * 80;
  if (!G.fast && !o.fired) G.shots.push({ a: P, b: m, t: now, dur: delay, col: sp.col, spell: true });
  m.hp -= dmg; m.target = !m.def.still; m.lastHit = G.tick; P.swing = now; if (dmg) m.hurtAt = now + delay; else m.blockAt = now + delay;
  splat(m, dmg, delay); Sfx.play('whoosh'); if (dmg) setTimeout(() => Sfx.play('hit'), delay);
  if (!G.fast) setTimeout(() => fx(m.x, m.y, hit ? 'level' : 'puff', 8, sp.col), delay);
  if (capped(m, 'magic')) capNote(m);
  else { const k = actXp(); addXp('magic', sp.xp * (o.castXp || 1) + dmg * 2 * k); if (dmg) addXp('hitpoints', dmg * 1.33 * k); }
  UI.dirty = true;
  if (m.def.still) { if (m.hp <= 0) m.hp = m.def.hp; return; }
  if (m.hp <= 0) { killMob(m); m.diedAt += delay; }
}
// the spellbook. Magic is for fighting (attack spells, and in time spells that weaken a foe) and for handy everyday
// spells (a light that follows you, and the like, later). It never carries you anywhere, and it never makes money:
// travel and transmutes belong to Prayer. Combat spells switch autocast on and off.
function clickSpell(sp) {
  if (lvl('magic') < sp.lvl) { msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); return; }
  if (sp.max != null) {
    P.spell = P.spell === sp.id ? null : sp.id; UI.castItem = null;
    msg(P.spell ? `${sp.name} is now your attack. Attack anything to cast it. Pick it again to go back to your weapon.` : 'You go back to fighting with your weapon.');
    UI.dirty = true; Sfx.play('blip'); return;
  }
}
// Transmutes are prayers, not spells: you pray over a thing and it turns to coins. They cost prayer points (no runes),
// train Prayer, and live on the Prayer tab. Pick one there, then click an item in your bag.
const TRANSMUTES = [
  { id: 'lesser_transmute', name: 'Lesser Transmute', lvl: 21, xp: 31, pp: 2, mult: .45, desc: 'Turns an item into coins, worth a little under half its value.' },
  { id: 'greater_transmute', name: 'Greater Transmute', lvl: 55, xp: 65, pp: 3, mult: .6, desc: 'Turns an item into coins, worth over half its value.' },
];
const TRANS_BY = {}; TRANSMUTES.forEach(t => TRANS_BY[t.id] = t);
function pickTransmute(t) {
  if (lvl('prayer') < t.lvl) { msg(`You need a Prayer level of ${t.lvl} to use ${t.name}.`); return; }
  UI.castItem = UI.castItem === t.id ? null : t.id; UI.tab = UI.castItem ? 'inv' : 'pray';
  if (UI.castItem) msg('Tap an item in your bag to transmute it.'); UI.dirty = true;
}
function castOnItem(i) {
  const sp = TRANS_BY[UI.castItem], s = P.inv[i]; if (!sp || !s) return;
  if (G.tick < (P.castCd || 0)) return;
  if (s.id === 'coins' || !ITEMS[s.id].value) { msg('You cannot transmute that.'); return; }
  if (P.pp < sp.pp) { msg('You do not have enough prayer points. Pray at an altar to recharge them.'); UI.castItem = null; UI.dirty = true; return; }
  const it = ITEMS[s.id]; P.pp -= sp.pp;
  if (P.inv[i] && P.inv[i].id === s.id) { if (it.stack) removeItem(s.id, 1); else P.inv[i] = null; } else removeItem(s.id, 1);
  const coins = payOut(s.id, sp.mult); giveItem('coins', coins);
  addXp('prayer', sp.xp); P.castCd = G.tick + 4; P.kneel = performance.now();
  Sfx.play('coin'); fx(P.x, P.y, 'level', 12, '#e8b923'); msg(`You pray over the ${it.name.toLowerCase()}, and it melts into ${coins} coins.`, 'dim');
  UI.castItem = P.pp >= sp.pp ? sp.id : null; UI.dirty = true;
}

// ============================== shops, teachers and the hooks ==============================
SHOPS.magic = { name: "Ilse's Rune Shop", stock: ['gale_rune', 'spirit_rune', 'oak_staff', 'mage_hat', 'mage_robe', 'mage_skirt'] };
// practice goods only: vials, a pestle and the herbs. No ready-made potions; you mix your own
SHOPS.apothecary = { name: "Sorrel's Apothecary", stock: ['vial', 'pestle', 'wild_herb'] };
SHOPS.seeds = { name: "Tamsin's Seeds", stock: ['trowel', 'berry_seed'] }; // only what Farming 1 can plant
SHOPS.general.stock.push('vial', 'trowel');

LESSONS.push(
  ['magic', 'mage', 'Practice Yard, west of the village', 'Cast Gale Spark at a warding post (pick it on the Magic tab).'],
  ['agility', 'runner', 'Pondside Course, west of the chapel', 'Run one whole lap of the course, starting at the balance log.'],
  ['herblore', 'apothecary', 'Herb garden, beside the chapel', 'Grind a wild herb into herb paste.'],
  ['farming', 'gardener', 'The allotments, inside the farm off the main road', 'Plant a seed in a garden patch, then harvest what grows.'],
);
TEACH.magic = [['Magic is a third way to fight, and a handful of useful tricks besides. Every spell burns runes: each Gale Spark costs one gale rune and one spirit rune.', 'Open the Magic tab and pick Gale Spark. From then on, attacking casts it instead of swinging your weapon. Pick it again to go back to your weapon.', 'Try it on the warding posts here. They swallow spells harmlessly.', 'A staff helps your aim, and an elemental staff gives you its rune for free. I sell a plain oak staff and the runes you need here; the elemental staves are mainland work. Later on you will learn spells that weaken a foe, and handy ones too, like a little light to follow you about. Magic never carries you anywhere, though: prayers that take you home belong to Brother Oswin and his chapel.'], [['gale_rune', 30], ['spirit_rune', 30]]];
TEACH.agility = [['This is the Pondside Course. Walk the log, climb the net, swing over the pond, hop the wall, walk the last log, and you are back where you started.', 'Start at the balance log just north of here: tap it and pick Walk-across. Then the next obstacle, and the next, in order.', 'Run me one whole lap and you have the way of it. Out in the world every obstacle gives you xp, and a lap done in order gives a bonus on top.', 'Better Agility makes you quicker on your feet, and opens harder courses with better rewards.'], []];
TEACH.herblore = [['Before any potion comes the grinding. A herb has to be worked to a paste before it gives up anything at all. Here is a pestle and mortar and a wild herb.',
  'Tap my mixing bench and pick Mix, or work anywhere you like: tap the herb in your pack and choose Mix, then Grind. Bring me the paste when it is done.',
  'Potions come with practice. A keen tonic for your aim is the first you will manage, and a mending draught, paste and berries in a vial, takes a good deal more skill.',
  'To use a potion, tap it in your pack and pick Drink. Mending draughts heal. Tonics lift a skill for a while and then wear off: some your fighting, some your trades, like a steady hand for cutting gems.',
  'Wild herbs grow out on the mainland, and a good farmer there can grow them from herb seeds. Moonleaf and bloodthistle make the stronger potions.'], [['pestle', 1], ['wild_herb', 1]]];
TEACH.farming = [['Bramble seeds grow in any patch here. The other seeds you find want more Farming than the island can teach you. Here is a trowel and a few bramble seeds to start you off.',
  'Tap one of these patches and pick Plant. It grows on its own, even while you are away from the game. Tap it again to see how it is coming along.',
  'Here on the island my patches grow quick, a minute or so. Out on the mainland a crop takes real time: ten minutes for brambles, an hour for the best of them. When it is ripe, tap it and pick Harvest. You get a good handful, and now and then a seed back.',
  'Herbs go to Sorrel for her potions, berries to Pim for the pot. Better seeds need more skill: moonleaf and bloodthistle make the strongest potions, and emberroot is the finest crop of all.'], [['trowel', 1], ['berry_seed', 3]]];
LESSON_STEPS.farming = { f: 'fa_', steps: [['plant', 'plant a bramble seed in a garden patch (tap the patch, pick Plant)'], ['harvest', 'wait a minute for it to ripen, then pick it (tap the patch, pick Harvest)']] };
LESSON_GATE.farming = () => false;
Object.assign(NPCS, {
  mage: { name: 'Magus Ilse', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Her robes crackle faintly when she moves.',
    act: [() => teach('mage'), () => UI.openShop('magic'), () => UI.talk('Magus Ilse', ['Runes, staffs, robes. Everything a young mage needs, at prices only slightly outrageous.', 'Out on the mainland, goblin shamans carry runes too, if you would rather fight for them.'])] },
  runner: { name: 'Coach Pell', opts: ['Learn', 'Talk-to'], desc: 'She has never once been seen sitting down.',
    act: [() => teach('runner'), () => UI.talk('Coach Pell', ['Again! From the top! The log, the net, the rope, the wall, the log.', `You have run ${P.flags.laps || 0} lap${P.flags.laps === 1 ? '' : 's'} so far. Keep at it!`])] },
  apothecary: { name: 'Apothecary Sorrel', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Smells of mint, and of something stronger underneath.',
    act: [() => teach('apothecary'), () => UI.openShop('apothecary'), () => UI.talk('Apothecary Sorrel', ['Vials, pestles, and the rarer herbs. Bring me a steady hand and I will make an apothecary of you yet.', 'The herbs in my garden here are for my own brews. Buy what you need from me. On the mainland you can grow your own from herb seeds.', 'Every potion is the same three things: water, a herb, and something to wake it up. A mushroom for a keen eye, hazelnuts for strength, and paste and berries for mending, once you are good enough.', 'A tonic will not last. Your skill creeps back down, a level a minute, so drink it just before you need it.'])] },
  gardener: { name: 'Gardener Tamsin', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'There is soil under every one of her fingernails.',
    act: [() => teach('gardener'), () => UI.openShop('seeds'), () => UI.talk('Gardener Tamsin', ['These patches are free for anyone who will tend them. Plant, wait, harvest. That is all there is to it.', 'Seeds turn up when you forage. I sell the commoner ones, and a trowel if you need one.', 'A patch gives you a few pickings and then it is bare. Dig it over and plant again.', 'Bramble seeds are what this soil is good for. Herbs, hazel and the rest want a better farmer, and better ground on the mainland.'])] },
});
// a herb, a vial or a second ingredient in your pack can be mixed into a potion anywhere
const MIX_ITEMS = new Set(); RECIPES.filter(r => r.station === 'mix').forEach(r => r.in.forEach(([id]) => { if (['vial', 'wild_herb', 'moonleaf', 'bloodthistle'].includes(id)) MIX_ITEMS.add(id); })); MIX_ITEMS.add('pestle');

// done, with a spell still set as your attack: say how to put it away, so the next fight does not burn runes by surprise
LESSON_NEXT.magic = () => P.spell && `Magus Ilse: ${SPELL_BY[P.spell].name} is still your attack, and every hit burns runes. Pick it again on the Magic tab when you want your weapon back.`;

// the Agility lesson is one whole lap (finished in agilTick)
LESSON_GATE.agility = () => false;

// ---------- field gates: tap to open, tap again to shut ----------
XOBJ.gate = { name: () => 'Gate', verb: o => o.open ? 'Close' : 'Open', desc: o => o.open ? 'A field gate, standing open.' : 'A field gate, latched shut to keep the animals in.',
  use: o => { o.open = !o.open; face(P, o.x, o.y); P.anim = G.tick; Sfx.play('thud'); msg(o.open ? 'You lift the latch and swing the gate open.' : 'You swing the gate shut and drop the latch.', 'dim'); } };
