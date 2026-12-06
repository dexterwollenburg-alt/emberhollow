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
Object.assign(OBJ_NAME, { patch: 'Garden patch', compost: 'Compost heap', herbtable: 'Mixing bench', potshelf: 'Potion shelf' });
Object.assign(OBJ_DESC, { compost: 'A heap of compost, steaming gently. It smells like hard work.', herbtable: 'A bench for mixing potions, stained every colour there is.', potshelf: 'Rows of little bottles, every one labelled in tiny writing.' });

const patchKey = o => o.x + ',' + o.y;
// what is growing in a patch: the seed, how far grown (0 to 1), and whether it is ready
function patchState(o) {
  const s = P && P.farm && P.farm[patchKey(o)]; if (!s || !FARM[s.seed]) return null;
  const F = FARM[s.seed], g = Math.min(1, (Date.now() - s.at) / (F.mins * 60000));
  return { s, F, g, ripe: g >= 1 };
}
const minsLeft = st => Math.max(1, Math.ceil(st.F.mins * (1 - st.g)));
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
  if (!invCount('trowel')) { msg('You need a gardening trowel to plant seeds. Gardener Tamsin sells them, east of the farm.'); return; }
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
  P.farm[patchKey(a.obj)] = { seed: a.seed, at: Date.now(), left: 3 + Math.floor(Math.random() * 4) + Math.floor(lvl('farming') / 25) };
  addXp('farming', F.pxp); Sfx.play('get'); fx(a.obj.x, a.obj.y, 'leaf', 8); maybeMote('farming', F.pxp);
  msg(`You plant the seed. ${F.name} will be ready in about ${F.mins} minutes, even if you leave the game.`, 'dim');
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
  addItem(st.F.item, 1); addXp('farming', st.F.hxp); Sfx.play('get'); fx(a.obj.x, a.obj.y, 'leaf', 5);
  { const nm = ITEMS[st.F.item].name.toLowerCase(); msg(`You pick ${nm.endsWith('s') ? 'some ' + nm : an(nm)}.`, 'dim'); } maybeMote('farming', st.F.hxp);
  if (Math.random() < 1 / 10) { giveItem(st.s.seed); msg(`A seed comes away in your hand: ${an(ITEMS[st.s.seed].name.toLowerCase())}.`, 'dim'); }
  if (--st.s.left <= 0) { delete P.farm[patchKey(a.obj)]; msg('The patch is bare now. Plant something new!', 'quest'); P.action = null; }
}

// ============================== HERBLORE ==============================
// Mix potions: a vial of water, a herb and one more ingredient, ground together with a pestle and mortar.
// Mix them anywhere from your inventory, or at the mixing bench in the herb garden.
def('pestle', 'Pestle and mortar', ['pestle'], 4, { desc: 'For grinding herbs. You need one to mix potions.' });
def('vial', 'Vial of water', ['vial', '#9ad0f0'], 3, { desc: 'A glass vial of clean water. Every potion starts with one of these.' });
// id, name, colour, herblore level, xp, herb, second ingredient, what it does
const POTIONS = [
  ['mend_draught', 'Mending draught', '#e04848', 1, 25, 'wild_herb', 'berries', { heal: 7 }],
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
    { at: [35, 31], t: 'agilrope', name: 'Rope swing', verb: 'Swing-on', xp: 9, from: [36, 31], path: [[35, 31, .35], [34, 31, .75], [33, 31, .9], [32, 31, .75], [31, 31, 0]], say: 'You grab the rope and swing out over the pond...' },
    { at: [30, 33], t: 'agilwall', name: 'Low wall', verb: 'Climb-over', xp: 6, from: [31, 33], path: [[31, 33, .25], [30, 33, .78], [29, 33, 0]], say: 'You scramble over the wall...' },
    { at: [29, 32], t: 'agilog', k: 'n5', name: 'Balance log', verb: 'Walk-across', xp: 7, from: [29, 33], path: [[29, 32, .32], [29, 31, .32], [29, 30, .32], [29, 29, .32], [29, 28, .32], [29, 27, 0]], say: 'You walk carefully along the log...' },
  ] },
};
for (const id in COURSES) COURSES[id].obs.forEach((ob, i) => { ob.c = COURSES[id]; ob.cid = id; ob.i = i; });
Object.assign(OBJ_DESC, { agilog: 'A log laid across the course. Mind your footing.', agilnet: 'A climbing net, strung tight between two posts.', agilrope: 'A rope hanging over the pond. Hold on tight.', agilwall: 'A low stone wall. Nothing a nimble person cannot get over.' });
const agilBusy = () => !!(P && P.action && P.action.kind === 'agil');
function startAgility(o) {
  const ob = o.agil; if (!ob) return;
  if (lvl('agility') < ob.c.lvl) { msg(`You need an Agility level of ${ob.c.lvl} to use the ${ob.c.name}.`); return; }
  if (P.x !== ob.from[0] || P.y !== ob.from[1]) { P.goal = { kind: 'obj', obj: o, at: ob.from }; return; }
  P.action = { kind: 'agil', ob, i: 0 }; P.agilBase = ob.from;
  msg(ob.say, 'dim');
}
function agilTick(a) {
  const ob = a.ob;
  if (a.i < ob.path.length) {
    const [x, y, l] = ob.path[a.i++];
    if (x !== P.x || y !== P.y) { face(P, x, y); P.x = x; P.y = y; P.trail.push([x, y]); }
    P.lift = l; P.anim = G.tick; return;
  }
  P.action = null; P.lift = null;
  addXp('agility', ob.xp); Sfx.play('get'); maybeMote('agility', ob.xp);
  // laps: the obstacles must be done in order, starting from the first
  const lap = P.flags.lap && P.flags.lap.c === ob.cid ? P.flags.lap : { c: ob.cid, n: 0 };
  lap.n = ob.i === lap.n ? lap.n + 1 : ob.i === 0 ? 1 : 0;
  if (lap.n >= ob.c.obs.length) {
    lap.n = 0; addXp('agility', ob.c.lap); P.flags.laps = (P.flags.laps || 0) + 1; fx(P.x, P.y, 'level', 16); Sfx.play('chime');
    msg(`You finish a lap of the ${ob.c.name}! Bonus xp. (${P.flags.laps} lap${P.flags.laps > 1 ? 's' : ''} so far)`, 'quest');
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
  { id: 'hearth', name: 'Hearthward', lvl: 1, xp: 0, kind: 'home', runes: [], desc: 'Takes you home to the village square. Needs no runes, but must rest 10 minutes between casts.' },
  { id: 'lesser_transmute', name: 'Lesser Transmute', lvl: 21, xp: 31, kind: 'alch', mult: .6, runes: [['ember_rune', 3], ['weave_rune', 1]], desc: 'Turns an item into coins, worth over half its value.' },
  { id: 'gale_bolt', name: 'Gale Bolt', lvl: 23, xp: 13.5, max: 9, runes: [['storm_rune', 1], ['gale_rune', 2]], col: '#e8f6ff' },
  { id: 'tele_farm', name: 'Farmstead Teleport', lvl: 25, xp: 35, kind: 'tele', to: [83, 47], runes: [['weave_rune', 1], ['gale_rune', 3], ['tide_rune', 1]], desc: 'Takes you to the road by the farm.' },
  { id: 'tide_bolt', name: 'Tide Bolt', lvl: 29, xp: 16.5, max: 10, runes: [['storm_rune', 1], ['tide_rune', 2], ['gale_rune', 2]], col: '#4a9af0' },
  { id: 'tele_mine', name: 'Minehead Teleport', lvl: 31, xp: 41, kind: 'tele', to: [57, 25], runes: [['weave_rune', 1], ['gale_rune', 3], ['stone_rune', 1]], desc: 'Takes you to the road below the mine.' },
  { id: 'stone_bolt', name: 'Stone Bolt', lvl: 35, xp: 19.5, max: 11, runes: [['storm_rune', 1], ['stone_rune', 3], ['gale_rune', 2]], col: '#b8905a' },
  { id: 'tele_woods', name: "Woodsman's Teleport", lvl: 37, xp: 48, kind: 'tele', to: [19, 47], runes: [['weave_rune', 1], ['gale_rune', 3], ['ember_rune', 1]], desc: "Takes you to the Woodsman's Camp in the West Woods." },
  { id: 'ember_bolt', name: 'Ember Bolt', lvl: 41, xp: 22.5, max: 12, runes: [['storm_rune', 1], ['ember_rune', 4], ['gale_rune', 3]], col: '#ff7a30' },
  { id: 'greater_transmute', name: 'Greater Transmute', lvl: 55, xp: 65, kind: 'alch', mult: 1, runes: [['ember_rune', 5], ['weave_rune', 1]], desc: 'Turns an item into coins, worth its full value.' },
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
  const b = bonuses(), L = Math.floor(boosted('magic'));
  const xm = xMult(m), aRoll = (L + 8) * (b.mag + 64) * xm * (o.acc || 1), dRoll = (m.def.def + 9) * 64, hit = Math.random() < hitChance(aRoll, dRoll);
  let dmg = hit ? Math.floor(Math.random() * (Math.floor(sp.max * xm * (o.mul || 1)) + 1)) : 0;
  if (o.scale && dmg) dmg = sround(dmg * o.scale);
  dmg = Math.min(m.hp, dmg);
  const now = performance.now(), delay = o.fired ? 0 : 160 + Math.max(Math.abs(P.x - m.x), Math.abs(P.y - m.y)) * 80;
  if (!G.fast && !o.fired) G.shots.push({ a: P, b: m, t: now, dur: delay, col: sp.col, spell: true });
  m.hp -= dmg; m.target = !m.def.still; m.lastHit = G.tick; P.swing = now; if (dmg) m.hurtAt = now + delay; else m.blockAt = now + delay;
  splat(m, dmg, delay); Sfx.play('whoosh'); if (dmg) setTimeout(() => Sfx.play('hit'), delay);
  if (!G.fast) setTimeout(() => fx(m.x, m.y, hit ? 'level' : 'puff', 8, sp.col), delay);
  lessonStep('magic', 'spark');
  if (capped(m, 'magic')) capNote(m);
  else { const k = actXp(); addXp('magic', sp.xp * (o.castXp || 1) + dmg * 2 * k); if (dmg) addXp('hitpoints', dmg * 1.33 * k); }
  UI.dirty = true;
  if (m.def.still) { if (m.hp <= 0) m.hp = m.def.hp; return; }
  if (m.hp <= 0) { killMob(m); m.diedAt += delay; }
}
// the spellbook: combat spells switch autocast on and off; the others are cast at once (transmutes wait for an item)
function clickSpell(sp) {
  if (lvl('magic') < sp.lvl) { msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); return; }
  if (sp.max != null) {
    P.spell = P.spell === sp.id ? null : sp.id; UI.castItem = null;
    msg(P.spell ? `${sp.name} is now your attack. Attack anything to cast it. Pick it again to go back to your weapon.` : 'You go back to fighting with your weapon.');
    UI.dirty = true; Sfx.play('blip'); return;
  }
  if (sp.kind === 'alch') { UI.castItem = UI.castItem === sp.id ? null : sp.id; UI.tab = UI.castItem ? 'inv' : 'magic'; if (UI.castItem) msg(`Click an item in your inventory to transmute it.`); UI.dirty = true; return; }
  if (sp.kind === 'home' && Date.now() < (P.flags.hearthAt || 0)) { lessonStep('magic', 'home'); msg(`Hearthward is still recharging. Try again in ${Math.ceil(((P.flags.hearthAt) - Date.now()) / 60000)} minute(s).`); return; }
  if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); return; }
  if (agilBusy()) return;
  clearActivity(); P.path = [];
  P.action = { kind: 'tele', sp, cd: sp.kind === 'home' ? 6 : 3 }; fx(P.x, P.y, 'level', 14, '#9ab8ff'); Sfx.play('chime');
  if (sp.kind === 'home') msg('You close your eyes and think of home...', 'dim');
}
function teleTick(a) {
  P.anim = G.tick; if (--a.cd > 0) { if (a.cd % 2) fx(P.x, P.y, 'level', 6, '#9ab8ff'); return; }
  const sp = a.sp; P.action = null;
  if (sp.kind !== 'home') { if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); return; } useRunes(sp); addXp('magic', sp.xp); }
  else { P.flags.hearthAt = Date.now() + 10 * 60000; setTimeout(() => lessonStep('magic', 'home'), 0); }
  const [x, y] = sp.kind === 'home' ? [55, 49] : sp.to;
  for (const m of G.mobs) m.target = false;
  teleport(x, y); Sfx.play('zap'); fx(x, y, 'level', 24, '#9ab8ff');
  msg(sp.kind === 'home' ? 'You arrive back in the village square.' : `You arrive ${sp.desc.replace('Takes you to ', 'at ').replace(/\.$/, '')}.`, 'dim');
}
function castOnItem(i) {
  const sp = SPELL_BY[UI.castItem], s = P.inv[i]; if (!sp || !s) return;
  if (G.tick < (P.castCd || 0)) return;
  if (s.id === 'coins' || !ITEMS[s.id].value) { msg('You cannot transmute that.'); return; }
  if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); UI.castItem = null; UI.dirty = true; return; }
  // runes used up as the cost are kept back from the count, so you never melt down the runes you are casting with
  const it = ITEMS[s.id]; useRunes(sp);
  if (P.inv[i] && P.inv[i].id === s.id) { if (it.stack) removeItem(s.id, 1); else P.inv[i] = null; } else removeItem(s.id, 1);
  const coins = Math.max(1, Math.floor(it.value * sp.mult)); giveItem('coins', coins);
  addXp('magic', sp.xp); P.castCd = G.tick + 4; P.swing = performance.now();
  Sfx.play('coin'); fx(P.x, P.y, 'level', 12, '#e8b923'); msg(`The ${it.name.toLowerCase()} melts into ${coins} coins.`, 'dim');
  UI.castItem = hasRunes(sp) ? sp.id : null; UI.dirty = true;
}

// ============================== shops, teachers and the hooks ==============================
SHOPS.magic = { name: "Ilse's Rune Shop", stock: ['gale_rune', 'tide_rune', 'stone_rune', 'ember_rune', 'spirit_rune', 'storm_rune', 'weave_rune', 'oak_staff', 'gale_staff', 'ember_staff', 'mage_hat', 'mage_robe', 'mage_skirt'] };
SHOPS.apothecary = { name: "Sorrel's Apothecary", stock: ['vial', 'pestle', 'wild_herb', 'moonleaf', 'bloodthistle', 'mend_draught'] };
SHOPS.seeds = { name: "Tamsin's Seeds", stock: ['trowel', 'berry_seed', 'spore_cap', 'herb_seed', 'hazel_seed', 'flower_seed', 'moonleaf_seed', 'thistle_seed'] };
SHOPS.general.stock.push('vial', 'trowel');

LESSONS.push(
  ['magic', 'mage', 'Practice Yard, west of the village', 'Cast Gale Spark at a warding post (pick it on the Magic tab), then cast Hearthward to go home.'],
  ['agility', 'runner', 'Pondside Course, west of the chapel', 'Get across any obstacle on the course.'],
  ['herblore', 'apothecary', 'Herb garden, beside the chapel', 'Mix a mending draught.'],
  ['farming', 'gardener', 'The allotments, east of the farm', 'Plant a seed in a garden patch.'],
);
TEACH.magic = [['Magic is a third way to fight, and a handful of useful tricks besides. Every spell burns runes: each Gale Spark costs one gale rune and one spirit rune.', 'Open the Magic tab and pick Gale Spark. From then on, attacking casts it instead of swinging your weapon. Pick it again to go back to your weapon.', 'Try it on the warding posts here. They swallow spells harmlessly.', 'Then cast Hearthward from the Magic tab. It takes you home to the village square for nothing at all, but it must rest ten minutes between casts.', 'A staff helps your aim, and an elemental staff gives you its rune for free. I sell both, and runes besides. Later on you will learn to teleport about, and to turn spare things into coins.'], [['gale_rune', 30], ['spirit_rune', 30]]];
TEACH.agility = [['This is the Pondside Course. Walk the log, climb the net, swing over the pond, hop the wall, walk the last log, and you are back where you started.', 'Every obstacle gives you xp, and a whole lap done in order gives a bonus on top.', 'The better your Agility, the quicker you get about the island on foot.'], []];
TEACH.herblore = [['A potion needs three things: a vial of water, a herb, and something to give it its strength. And a pestle and mortar to grind them.', 'Use the bench here, or mix anywhere from your pack: right-click a herb or a vial and choose Mix.', 'Mending draughts heal. Tonics raise your fighting for a while. Better potions need moonleaf and bloodthistle, which I sell, or which you can grow yourself.'], [['pestle', 1], ['vial', 1], ['wild_herb', 1], ['berries', 1]]];
TEACH.farming = [['Every seed you forage can be planted. Dig it into one of these patches with a trowel, and it grows on its own, even while you are away.', 'Come back when it is ripe and harvest a good handful. Herbs for the apothecary, berries, nuts, flowers, all sorts.', 'Better seeds need more skill. Moonleaf and bloodthistle make the strongest potions, and emberroot is the finest crop of all.'], [['trowel', 1], ['berry_seed', 3]]];
Object.assign(NPCS, {
  mage: { name: 'Magus Ilse', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Her robes crackle faintly when she moves.',
    act: [() => teach('mage'), () => UI.openShop('magic'), () => UI.talk('Magus Ilse', ['Runes, staffs, robes. Everything a young mage needs, at prices only slightly outrageous.', 'Out on the mainland, goblin shamans carry runes too, if you would rather fight for them.'])] },
  runner: { name: 'Coach Pell', opts: ['Learn', 'Talk-to'], desc: 'She has never once been seen sitting down.',
    act: [() => teach('runner'), () => UI.talk('Coach Pell', ['Again! From the top! The log, the net, the rope, the wall, the log.', `You have run ${P.flags.laps || 0} lap${P.flags.laps === 1 ? '' : 's'} so far. Keep at it!`])] },
  apothecary: { name: 'Apothecary Sorrel', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Smells of mint, and of something stronger underneath.',
    act: [() => teach('apothecary'), () => UI.openShop('apothecary'), () => UI.talk('Apothecary Sorrel', ['Vials, pestles, and the rarer herbs. Bring me a steady hand and I will make an apothecary of you yet.'])] },
  gardener: { name: 'Gardener Tamsin', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'There is soil under every one of her fingernails.',
    act: [() => teach('gardener'), () => UI.openShop('seeds'), () => UI.talk('Gardener Tamsin', ['These patches are free for anyone who will tend them. Plant, wait, harvest. That is all there is to it.', 'Seeds turn up when you forage. I sell the commoner ones, and a trowel if you need one.'])] },
});
// a herb, a vial or a second ingredient in your pack can be mixed into a potion anywhere
const MIX_ITEMS = new Set(); RECIPES.filter(r => r.station === 'mix').forEach(r => r.in.forEach(([id]) => { if (['vial', 'wild_herb', 'moonleaf', 'bloodthistle'].includes(id)) MIX_ITEMS.add(id); })); MIX_ITEMS.add('pestle');

// the Magic lesson in two parts (js/game.js LESSON_STEPS): a spark at a warding post, and Hearthward home
LESSON_STEPS.magic = { f: 'mg_', steps: [['spark', 'cast Gale Spark at a warding post (pick it on the Magic tab, then attack the post)'], ['home', 'cast Hearthward on the Magic tab to go home']] };
LESSON_GATE.magic = () => false;
// done, with a spell still set as your attack: say how to put it away, so the next fight does not burn runes by surprise
LESSON_NEXT.magic = () => P.spell && `Magus Ilse: ${SPELL_BY[P.spell].name} is still your attack, and every hit burns runes. Pick it again on the Magic tab when you want your weapon back.`;
