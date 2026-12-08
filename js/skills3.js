'use strict';
// Emberhollow - five more skills: Sailing, Archaeology, Brewing, Beastcraft and Animal Husbandry.
// Their data, their rules, and their teachers. Like skills2.js, they call in through the hook tables in game.js.

{
  const add = (id, name, icon, after) => { const i = after ? SKILLS.findIndex(s => s.id === after) + 1 : SKILLS.length; SKILLS.splice(i, 0, { id, name }); SKILL_NAME[id] = name; SKILL_ICON[id] = icon; };
  add('sailing', 'Sailing', ['boat', '#3b78c2']);
  add('archaeology', 'Archaeology', ['spade']);
  add('brewing', 'Brewing', ['tankard', '#d8a040']);
  add('beastcraft', 'Beastcraft', ['egg', '#e8dcc0']);
  add('husbandry', 'Animal Husbandry', ['pail', '#f4f0e6']);
}
const owns = id => invCount(id) > 0;

// ============================== SAILING ==============================
// Odell the shipwright lends you a skiff at the east dock. Board it at a mooring and the sea is yours: salvage wrecks,
// chart the waters, carry cargo out to the islets. Better boats are faster and can go further out.
// boats: name, Sailing level to build, tiles a tick, which waters it can reach, xp for building it, and what it takes
const BOATS = [null,
  { name: 'Skiff', lvl: 1, speed: 2, zone: 1 },
  { name: 'Cutter', lvl: 20, speed: 3, zone: 2, xp: 450, mats: [['oak_plank', 20], ['nails', 40], ['iron_bar', 4]] },
  { name: 'Sloop', lvl: 40, speed: 4, zone: 3, xp: 1400, mats: [['maple_plank', 24], ['nails', 60], ['steel_bar', 6]] }];
// the sea east of the island in three bands: the coast, the outer waters and the far reaches
const ZONES = [null, { name: 'the coastal waters', lvl: 1, boat: 1 }, { name: 'the outer waters', lvl: 20, boat: 2 }, { name: 'the far reaches', lvl: 40, boat: 3 }];
const ZONE_X = [0, 0, 116, 127];
const seaZone = x => x >= ZONE_X[3] ? 3 : x >= ZONE_X[2] ? 2 : 1;
const boatTier = () => P.flags.boat || 0;
const zoneOk = z => lvl('sailing') >= ZONES[z].lvl && boatTier() >= ZONES[z].boat;
const afloat = () => !!(P && P.flags.afloat);
// while you are afloat, the sea is your floor and the land your wall
function seaBlocked(x, y) { return x < 0 || y < 0 || x >= World.LW || y >= World.H || World.get(x, y) !== World.T.WATER || !!World.obj(x, y) || !zoneOk(seaZone(x)); }
{
  const sea = f => function (...a) { if (!afloat()) return f.apply(this, a); World.setSea(seaBlocked); try { return f.apply(this, a); } finally { World.setSea(null); } };
  playerTick = sea(playerTick); freeMove = sea(freeMove);
  const walk = sea(walkTo);
  walkTo = (x, y) => {
    if (afloat() && World.get(x, y) === World.T.WATER && x < World.LW && !zoneOk(seaZone(x))) {
      const z = ZONES[seaZone(x)]; msg(`The swell out in ${z.name} is too much for your ${BOATS[boatTier()].name.toLowerCase()}. You need Sailing level ${z.lvl} and ${an(BOATS[z.boat].name.toLowerCase())} or better.`); return;
    }
    walk(x, y);
  };
  stepsPerTick = () => afloat() ? BOATS[boatTier()].speed : 2;
  const tp = teleport;
  // teleporting away from your boat leaves it tied up where it was
  teleport = (x, y) => { tp(x, y); if (afloat() && World.get(x, y) !== World.T.WATER) { P.flags.afloat = 0; msg('You leave your boat tied up. It will be waiting at its mooring.', 'dim'); } };
}
// moorings: where you board and where you tie up. The world fills in each one's land and sea side.
const BERTHS = {};
// the islets out east, each with a jetty store that takes cargo
const ISLES = {
  gull: { name: 'Gull Isle', at: [114, 20], r: [3.4, 2.6], zone: 1, xp: 90, coins: 45 },
  tern: { name: 'Tern Isle', at: [123, 72], r: [3.8, 2.8], zone: 2, xp: 220, coins: 100 },
  lantern: { name: 'Lantern Isle', at: [133, 40], r: [4, 3.2], zone: 3, xp: 460, coins: 180 },
};
function board(o) {
  const B = BERTHS[o.k];
  if (afloat()) {
    clearActivity(); P.flags.afloat = 0; P.flags.moored = o.k; teleport(B.land[0], B.land[1]);
    Sfx.play('thud'); msg(`You tie up at ${B.name} and step ashore.`, 'dim'); return;
  }
  if (!boatTier()) { msg('You have no boat. Shipwright Odell, by the east dock, will lend you his old skiff.'); return; }
  clearActivity(); P.flags.afloat = 1; P.flags.moored = o.k; teleport(B.sea[0], B.sea[1]); P.flags.seaAt = [P.x, P.y];
  Sfx.play('whoosh'); fx(P.x, P.y, 'water', 12);
  msg(`You climb into your ${BOATS[boatTier()].name.toLowerCase()} and cast off. Tap the water to sail, and a mooring post to come ashore.`, 'dim');
}
XOBJ.berth = {
  name: o => BERTHS[o.k].name + ' mooring',
  verb: () => afloat() ? 'Moor' : 'Board',
  desc: o => afloat() ? 'A mooring post. Tie up here to go ashore.' : boatTier() ? `A mooring post. Your ${BOATS[boatTier()].name.toLowerCase()} can be launched from here.` : 'A mooring post. Shipwright Odell lends boats to those who learn from him.',
  use: o => board(o),
};
// salvage: wrecks out at sea, worked from your boat; what comes up is sorted later for planks, metal, coins and finer things
const WRECKS = {
  drift: { name: 'Driftwood tangle', lvl: 1, xp: 15, base: .42, respawn: 25 },
  sunk: { name: 'Sunken skiff', lvl: 12, xp: 27, base: .36, respawn: 35 },
  merchant: { name: 'Merchant wreck', lvl: 24, xp: 44, base: .3, respawn: 45 },
  warship: { name: 'Warship wreck', lvl: 42, xp: 68, base: .24, respawn: 60 },
  galleon: { name: 'Treasure galleon', lvl: 55, xp: 98, base: .19, respawn: 80 },
};
Object.assign(LOOT, {
  salvage_drift: [['logs', 1, 2, 30], ['plank', 1, 2, 20], ['nails', 5, 15, 20], ['coins', 5, 25, 20], ['raw_shrimp', 1, 3, 10], ['feather', 5, 15, 8]],
  salvage_sunk: [['oak_logs', 1, 2, 18], ['plank', 2, 3, 20], ['nails', 10, 25, 20], ['coins', 15, 60, 20], ['bronze_bar', 1, 1, 10], ['iron_bar', 1, 1, 6], ['raw_trout', 1, 2, 10], ['uncut_sapphire', 1, 1, 3], ['casket', 1, 1, 1]],
  salvage_merchant: [['oak_plank', 1, 3, 20], ['nails', 20, 40, 15], ['coins', 40, 140, 25], ['iron_bar', 1, 2, 12], ['raw_lobster', 1, 2, 8], ['tide_rune', 5, 15, 10], ['uncut_sapphire', 1, 1, 5], ['uncut_emerald', 1, 1, 3]],
  salvage_warship: [['maple_plank', 1, 2, 15], ['steel_bar', 1, 2, 12], ['coins', 80, 250, 25], ['iron_arrow', 10, 30, 10], ['storm_rune', 3, 8, 10], ['raw_swordfish', 1, 1, 8], ['uncut_emerald', 1, 1, 5], ['uncut_ruby', 1, 1, 4], ['casket', 1, 1, 2]],
  salvage_galleon: [['coins', 200, 600, 30], ['maple_plank', 2, 4, 15], ['steel_bar', 2, 3, 12], ['weave_rune', 3, 8, 10], ['casket', 1, 2, 6], ['uncut_ruby', 1, 1, 6], ['moonsilver_bar', 1, 1, 4], ['uncut_diamond', 1, 1, 2], ['drake_egg', 1, 1, .6]],
});
for (const k in WRECKS) def('salvage_' + k, `Salvage (${WRECKS[k].name.toLowerCase()})`, ['crate', ['#a8733a', '#8a6a4a', '#6b4423', '#5a5a6a', '#c9a23a'][Object.keys(WRECKS).indexOf(k)]], 4 + WRECKS[k].lvl,
  { open: 'Sort', desc: 'A soggy heap of things hauled up from a wreck. Sort through it to see what is worth keeping.' });
XOBJ.wreck = {
  name: o => WRECKS[o.k].name,
  verb: o => o.dead ? null : 'Salvage',
  desc: o => o.dead ? 'Picked clean, for now. The sea will turn up more.' : `${WRECKS[o.k].name}. Work it from your boat for salvage. Needs Sailing level ${WRECKS[o.k].lvl}.`,
  use: o => {
    const W = WRECKS[o.k];
    if (o.dead) { msg('There is nothing left on this wreck for now.'); return; }
    if (!afloat()) { msg('You need to be in a boat to get at the wreck.'); return; }
    if (lvl('sailing') < W.lvl) { msg(`You need a Sailing level of ${W.lvl} to salvage this wreck.`); return; }
    if (!invFree()) { msg('Your inventory is too full to hold any more.'); return; }
    face(P, o.x, o.y); P.action = { kind: 'salvage', obj: o, start: G.tick }; msg('You start hauling at the wreck with a boathook.', 'dim');
  },
};
XACT.salvage = a => {
  const o = a.obj, W = WRECKS[o.k];
  if (o.dead || !afloat()) { P.action = null; return; }
  if (!invFree()) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  P.anim = G.tick; if ((G.tick - a.start) % 2 === 0) fx(o.x, o.y, 'water', 3);
  if ((G.tick - a.start) % 4 !== 3) return;
  if (Math.random() >= Math.min(.75, W.base + (lvl('sailing') - W.lvl) * .005)) return;
  addItem('salvage_' + o.k); P.flags.salvaged = 1; addXp('sailing', W.xp); Sfx.play('get'); fx(o.x, o.y, 'water', 10); maybeMote('sailing', W.xp);
  msg(`You haul up some salvage.`, 'dim');
  if (petIs('eagle') && Math.random() < petPower(.2) && invFree()) { addItem('salvage_' + o.k); addXp('beastcraft', 15); msg('Your sea eagle spots more salvage bobbing nearby and fetches it.', 'dim'); }
  if (Math.random() < .14) { o.dead = G.tick + W.respawn; G.depleted.push(o); P.action = null; msg('The wreck is picked clean, for now.', 'dim'); }
};
// charting: marks out at sea and cairns on the islets, each charted once
const CHARTS = {
  seal: { name: 'Seal Rocks buoy', lvl: 1, xp: 120 }, narrows: { name: 'South Narrows buoy', lvl: 6, xp: 150 },
  gull: { name: 'Gull Isle cairn', lvl: 10, xp: 220 }, whale: { name: "Whale's Back buoy", lvl: 22, xp: 380 },
  tern: { name: 'Tern Isle cairn', lvl: 26, xp: 450 }, north: { name: 'North Reach buoy', lvl: 42, xp: 800 },
  lantern: { name: 'Lantern Isle cairn', lvl: 45, xp: 900 }, shoal: { name: 'Far Shoal buoy', lvl: 50, xp: 1100 },
};
const charts = () => P.flags.charts || (P.flags.charts = {});
XOBJ.seamark = {
  name: o => CHARTS[o.k].name,
  verb: o => charts()[o.k] ? null : 'Chart',
  desc: o => charts()[o.k] ? 'You have charted this one already.' : `A mark for sailors. Chart it for your sea map. Needs Sailing level ${CHARTS[o.k].lvl}.`,
  use: o => {
    const C = CHARTS[o.k];
    if (charts()[o.k]) { msg('You have already charted this.'); return; }
    if (lvl('sailing') < C.lvl) { msg(`You need a Sailing level of ${C.lvl} to chart this properly.`); return; }
    face(P, o.x, o.y); P.action = { kind: 'chart', obj: o, cd: 4 }; msg('You take bearings and sketch the mark into your sea chart...', 'dim');
  },
};
XACT.chart = a => {
  P.anim = G.tick; if (--a.cd > 0) return;
  P.action = null; const o = a.obj, C = CHARTS[o.k]; if (charts()[o.k]) return;
  charts()[o.k] = 1; addXp('sailing', C.xp); Sfx.play('chime'); fx(o.x, o.y, 'level', 16, '#6aa5e2');
  const n = Object.keys(charts()).length, all = Object.keys(CHARTS).length;
  questMsg(`You chart the ${C.name}. (${n} of ${all} charted)`);
  if (n === all && !P.flags.chartsDone) { P.flags.chartsDone = 1; giveItem('navigator_hat'); questMsg('Your sea chart is complete! A navigator\'s hat appears in your pack, with Odell\'s compliments.'); Sfx.play('fanfare'); }
};
def('navigator_hat', "Navigator's hat", ['hat', '#2a3a5a'], 300, { equip: { slot: 'head', def: 4 }, col: '#2a3a5a', desc: 'Worn by those who have charted every mark in these waters.' });
// cargo runs: Odell sends a crate out to one of the islets
def('cargo', 'Cargo crate', ['crate', '#8a5a2b'], 0, { desc: 'A crate for one of the islets. The label says where.' });
function cargoRun() {
  const N = 'Shipwright Odell';
  if (!boatTier()) { UI.talk(N, ['Learn the ropes from me first, and I will lend you a boat.']); return; }
  if (owns('cargo')) { UI.talk(N, [`That crate is for ${ISLES[P.flags.cargo].name}. Off you go.`]); return; }
  const ok = Object.keys(ISLES).filter(k => zoneOk(ISLES[k].zone));
  if (!invFree()) { UI.talk(N, ['You need a free space in your pack for the crate.']); return; }
  const k = ok[ok.length - 1 - Math.floor(Math.random() * Math.min(2, ok.length))];
  P.flags.cargo = k; giveItem('cargo');
  UI.talk(N, [`Take this crate out to ${ISLES[k].name}. There is a jetty store by the mooring.`, ok.length < 3 ? 'Better boats and more skill, and I can send you further out, for better pay.' : 'Mind the far reaches.']);
}
XOBJ.cargodrop = {
  name: o => `${ISLES[o.k].name} store`,
  verb: () => 'Deliver',
  desc: o => `The jetty store on ${ISLES[o.k].name}. Shipwright Odell sends cargo out here.`,
  use: o => {
    const I = ISLES[o.k];
    if (!owns('cargo')) { msg('You have no cargo for this store. Shipwright Odell, at the east dock, hands out cargo runs.'); return; }
    if (P.flags.cargo !== o.k) { msg(`Your crate is marked for ${ISLES[P.flags.cargo] ? ISLES[P.flags.cargo].name : 'somewhere else'}.`); return; }
    removeItem('cargo'); delete P.flags.cargo; addXp('sailing', I.xp); giveItem('coins', I.coins); Sfx.play('coin'); fx(o.x, o.y, 'level', 12);
    questMsg(`You deliver the crate to ${I.name} and are paid ${I.coins} coins.`);
  },
};
// building better boats at Odell's slipway
def('boat_cutter', 'Cutter', ['boat', '#a8733a'], 0); def('boat_sloop', 'Sloop', ['boat', '#e8e4d8'], 0);
[2, 3].forEach(t => {
  const B = BOATS[t];
  RECIPES.push({ id: 'boat_' + t, station: 'shipyard', skill: 'sailing', lvl: B.lvl, xp: B.xp, in: B.mats, out: ['boat_' + B.name.toLowerCase(), 1], btn: 'Build',
    can: () => boatTier() < t && lvl('sailing') >= B.lvl && B.mats.every(([id, n]) => invCount(id) >= n),
    needsText: () => boatTier() >= t ? 'Built' : B.mats.map(([id, n]) => `<span class="${invCount(id) >= n ? '' : 'no'}">${n}× ${ITEMS[id].name}</span>`).join(', '),
    run: () => {
      if (boatTier() >= t) { msg(`You already have ${an(BOATS[boatTier()].name.toLowerCase())}.`); return; }
      if (lvl('sailing') < B.lvl) { msg(`You need a Sailing level of ${B.lvl} to build ${an(B.name.toLowerCase())}.`); return; }
      if (!B.mats.every(([id, n]) => invCount(id) >= n)) { msg('You do not have the materials.'); return; }
      UI.closeModal(); B.mats.forEach(([id, n]) => removeItem(id, n)); P.flags.boat = t; addXp('sailing', B.xp); Sfx.play('fanfare'); fx(P.x, P.y, 'level', 24, '#6aa5e2');
      questMsg(`With Odell's help you build a ${B.name.toLowerCase()}! It is faster, and can reach ${ZONES[B.zone].name}.`);
    } });
});
// a little xp for the miles you sail, and you are put back in your boat if you closed the game at sea
function sailTick() {
  if (!G.sailInit) {
    G.sailInit = true;
    // (boats and their berths are on the island: a boat is never out on the mainland's water)
    if (P.flags.afloat && World.land !== 'island') P.flags.afloat = 0;
    if (P.flags.afloat) { const s = P.flags.seaAt; if (s && World.get(s[0], s[1]) === World.T.WATER && !World.obj(s[0], s[1])) teleport(s[0], s[1]); else P.flags.afloat = 0; }
  }
  if (!afloat()) return;
  const s = P.flags.seaAt || [P.x, P.y], d = Math.max(Math.abs(P.x - s[0]), Math.abs(P.y - s[1]));
  if (d && d < 6) { P.flags.sailed = (P.flags.sailed || 0) + d; if (P.flags.sailed >= 5) { addXp('sailing', P.flags.sailed * .2 * boatTier()); P.flags.sailed = 0; } }
  P.flags.seaAt = [P.x, P.y];
}
XTICK.push(sailTick);
LESSON_GATE.sailing = () => !!P.flags.salvaged || Object.keys(charts()).length > 0;
// no fighting from a rocking boat
XATK.push(() => { if (afloat()) { msg('You cannot fight from your boat.'); return false; } return true; });

// ============================== ARCHAEOLOGY ==============================
// Excavate the barrow field south-west of the village with a spade. Finds come up caked in dirt: clean them at the
// finds bench, and give what you uncover to Antiquarian Fenn for her collection.
def('spade', 'Spade', ['spade'], 6, { desc: 'For digging. You need one to excavate.' });
const DIGS = {
  midden: { name: 'Old midden', lvl: 1, xp: 12, base: .42, respawn: 8, find: 'Muddy find', col: '#7a5a3a' },
  footings: { name: 'Wall footings', lvl: 15, xp: 23, base: .34, respawn: 12, find: 'Crusted find', col: '#8b8a94' },
  barrow: { name: 'Burial barrow', lvl: 30, xp: 38, base: .28, respawn: 16, find: 'Grave find', col: '#c9c1a8' },
  cache: { name: "Wreckers' cache", lvl: 38, xp: 50, base: .25, respawn: 18, find: 'Salt-crusted find', col: '#6aa5e2' },
  vault: { name: 'Sunken vault', lvl: 48, xp: 62, base: .21, respawn: 22, find: 'Vault find', col: '#7fd8ea' },
};
// what each kind of find can turn out to be: id, name, icon, value
const RELICS = {
  midden: [['clay_pipe', 'Clay pipe', ['relic', '#e8dcc8'], 18], ['bone_comb', 'Bone comb', ['bones'], 20], ['glass_bead', 'Glass bead', ['gem', '#6ab0c8', 1], 24], ['copper_ring', 'Copper ring', ['amulet', '#c8763a'], 30]],
  footings: [['relic_roof_tile', 'Old roof tile', ['relic', '#b8603a'], 40], ['iron_key', 'Iron key', ['key', '#7d7a80'], 55], ['painted_sherd', 'Painted sherd', ['relic', '#c8a03a'], 60], ['door_hinge', 'Door hinge', ['key', '#5a5a6a'], 45]],
  barrow: [['bronze_torc', 'Bronze torc', ['amulet', '#b87a3d'], 120], ['burial_urn', 'Burial urn', ['relic', '#8a6a4a'], 140], ['antler_charm', 'Antler charm', ['fang'], 110], ['carved_figure', 'Carved figure', ['relic', '#5a4a3a'], 160]],
  cache: [['ships_bell', "Ship's bell", ['relic', '#c9a23a'], 220], ['brass_compass', 'Brass compass', ['gear'], 240], ['smugglers_ledger', "Smuggler's ledger", ['scroll'], 200], ['gilded_spyglass', 'Gilded spyglass', ['key', '#e8b923'], 300]],
  vault: [['moon_chalice', 'Moonsilver chalice', ['relic', '#7fd8ea'], 380], ['sealed_scroll', 'Sealed scroll', ['scroll'], 300], ['crowned_coin', 'Crowned coin', ['coins'], 260], ['rune_tablet', 'Rune tablet', ['rune', '#b080e0'], 420]],
};
const RELIC = {};
for (const k in DIGS) {
  const D = DIGS[k];
  def('find_' + k, D.find, ['relic', D.col], 2, { desc: 'Something old, caked in dirt. Clean it at a finds bench to see what it is.' });
  for (const [id, name, icon, v] of RELICS[k]) { def(id, name, icon, v, { desc: `An old ${name.toLowerCase()}, from the ${D.name.toLowerCase()}. Antiquarian Fenn would love it for her collection.` }); RELIC[id] = k; }
}
XOBJ.digspot = {
  name: o => DIGS[o.k].name,
  verb: o => o.dead ? null : 'Excavate',
  desc: o => o.dead ? 'Dug over. Give the earth time to settle and there will be more to find.' : `${DIGS[o.k].name}. Dig here for finds. Needs Archaeology level ${DIGS[o.k].lvl}.`,
  use: o => {
    const D = DIGS[o.k];
    if (o.dead) { msg('This spot is dug over for now.'); return; }
    if (!owns('spade')) { msg('You need a spade to excavate. Antiquarian Fenn sells them.'); return; }
    if (lvl('archaeology') < D.lvl) { msg(`You need an Archaeology level of ${D.lvl} to excavate here.`); return; }
    if (!invFree()) { msg('Your inventory is too full to hold any more.'); return; }
    face(P, o.x, o.y); P.action = { kind: 'dig', obj: o, start: G.tick }; msg('You start to dig, carefully.', 'dim');
  },
};
XACT.dig = a => {
  const o = a.obj, D = DIGS[o.k];
  if (o.dead) { nextResource(a); return; }
  if (!invFree()) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  P.anim = G.tick; if ((G.tick - a.start) % 2 === 0) { Sfx.play('chop'); fx(o.x, o.y, 'rock', 3, '#7a5a3a'); }
  if ((G.tick - a.start) % 4 !== 3) return;
  if (Math.random() >= Math.min(.75, D.base + (lvl('archaeology') - D.lvl) * .005)) return;
  addItem('find_' + o.k); addXp('archaeology', D.xp); Sfx.play('get'); fx(o.x, o.y, 'rock', 8, '#7a5a3a'); maybeMote('archaeology', D.xp);
  msg(`You unearth ${an(D.find.toLowerCase())}.`, 'dim');
  if (petIs('mole') && Math.random() < petPower(.2) && invFree()) { addItem('find_' + o.k); addXp('beastcraft', 10); msg('Your mole snuffles up another find!', 'dim'); }
  if (Math.random() < .03) { const g = ['coins', 5 + Math.floor(Math.random() * 30)]; giveItem(g[0], g[1]); msg(`You also turn up ${g[1]} old coins, still spendable.`, 'dim'); }
  if (Math.random() < .12) { o.dead = G.tick + D.respawn; G.depleted.push(o); nextResource(a); }
};
// the finds bench: clean finds one after another
XOBJ.findbench = {
  name: () => 'Finds bench', verb: () => 'Clean-finds',
  desc: () => 'Brushes, picks and bowls of water, for cleaning up what comes out of the ground.',
  use: o => {
    if (!Object.keys(DIGS).some(k => owns('find_' + k))) { msg('You have no finds to clean. Dig some up first.'); return; }
    face(P, o.x, o.y); P.action = { kind: 'clean', obj: o, cd: 3 }; msg('You start brushing the dirt off your finds.', 'dim');
  },
};
XACT.clean = a => {
  P.anim = G.tick; if (--a.cd > 0) return;
  const k = Object.keys(DIGS).find(k => owns('find_' + k)); if (!k) { P.action = null; msg('You have cleaned all your finds.', 'dim'); return; }
  removeItem('find_' + k); a.cd = 3;
  const D = DIGS[k];
  // now and then an egg, of all things, turns up in the vault
  if (k === 'vault' && Math.random() < 1 / 40) { giveItem('drake_egg'); questMsg('Inside the find is a warm, scaly egg! An ember drake egg. Beastkeeper Wren would know what to do with it.'); Sfx.play('chime'); }
  else { const r = RELICS[k][Math.floor(Math.random() * 4)]; giveItem(r[0]); msg(`You clean the find: ${an(r[1].toLowerCase())}.`, museum()[r[0]] ? 'dim' : 'quest'); }
  addXp('archaeology', D.xp * .7); Sfx.play('make'); fx(a.obj.x, a.obj.y, 'puff', 6);
};
// (the old roof tile relic was once the id 'roof_tile', which Masonry makes: a save that gave Fenn one keeps it as the relic)
const museum = () => { const m = P.flags.museum || (P.flags.museum = {}); if (m.roof_tile) { m.relic_roof_tile = 1; delete m.roof_tile; } return m; };
LESSON_GATE.archaeology = () => Object.keys(museum()).length > 0;
def('explorer_hat', "Explorer's hat", ['hat', '#a8834a'], 400, { equip: { slot: 'head', def: 4 }, col: '#a8834a', desc: 'Antiquarian Fenn gave you this for completing her collection.' });
function donate() {
  const N = 'Antiquarian Fenn', got = [], sold = []; let coins = 0;
  for (const s of [...P.inv]) {
    if (!s || !RELIC[s.id]) continue;
    const k = RELIC[s.id], v = ITEMS[s.id].value;
    if (!museum()[s.id]) { museum()[s.id] = 1; removeItem(s.id, 1); got.push(ITEMS[s.id].name.toLowerCase()); addXp('archaeology', DIGS[k].xp * 5); coins += v; }
    while (invCount(s.id)) { removeItem(s.id, 1); sold.push(s.id); coins += Math.ceil(v * .6); }
  }
  if (!got.length && !sold.length) { UI.talk(N, ['You have nothing for me. Clean up your finds at the bench and bring me what you find.', `My collection has ${Object.keys(museum()).length} of ${Object.keys(RELIC).length} pieces so far.`]); return; }
  giveItem('coins', coins); Sfx.play('coin');
  const lines = [];
  if (got.length) lines.push(`For the collection: ${got.join(', ')}. Wonderful! Here is something for your trouble.`);
  if (sold.length) lines.push(`I have those already, but I will buy the spares.`);
  lines.push(`That is ${coins} coins. The collection now has ${Object.keys(museum()).length} of ${Object.keys(RELIC).length} pieces.`);
  for (const k in RELICS) if (RELICS[k].every(r => museum()[r[0]]) && !(P.flags.setDone || {})[k]) {
    (P.flags.setDone = P.flags.setDone || {})[k] = 1; addXp('archaeology', DIGS[k].xp * 25); giveItem('coins', 100 + DIGS[k].lvl * 20);
    lines.push(`And that completes the ${DIGS[k].name.toLowerCase()} display! A bonus, with my thanks.`);
  }
  if (Object.keys(RELIC).every(id => museum()[id]) && !P.flags.relicsDone) { P.flags.relicsDone = 1; giveItem('explorer_hat'); lines.push('The whole collection, complete! Take my old explorer\'s hat. It has seen more digs than I have.'); }
  UI.talk(N, lines);
}

// ============================== BREWING ==============================
// Grow or buy barley and hops, gather honey from the farm's hives, and brew in the vats at the brewhouse north of
// the chapel. A brew takes a few minutes to work. Drinks heal a little and lift your skills for a while.
SEEDS.push(['barley_seed', 'Barley seed', '#d8b860'], ['hop_seed', 'Hop seed', '#6aa848']);
def('barley_seed', 'Barley seed', ['seed', '#d8b860'], 4, { stack: true, desc: 'A seed for planting in a garden patch. You need a trowel.' });
def('hop_seed', 'Hop seed', ['seed', '#6aa848'], 18, { stack: true, desc: 'A seed for planting in a garden patch. You need a trowel.' });
FARM.barley_seed = { id: 'barley_seed', lvl: 3, pxp: 9, hxp: 10, item: 'barley', mins: 12, name: 'Barley', col: '#d8b860' };
FARM.hop_seed = { id: 'hop_seed', lvl: 16, pxp: 17, hxp: 19, item: 'hops', mins: 20, name: 'Hops', col: '#7ab858' };
def('barley', 'Barley', ['herb', '#d8b860'], 4, { desc: 'A sheaf of barley. The heart of any ale.' });
def('hops', 'Hops', ['herb', '#7ab858'], 9, { desc: 'Papery green hop flowers. They make ale bitter, and keep it.' });
def('honeycomb', 'Honeycomb', ['bread', null], 20, { heal: 3, desc: 'Sticky and golden. Bees made it, you took it.' });
// id, name, Brewing level, what goes in, minutes to brew, xp for each drink, colour, what it does
const BREWS = [
  ['barley_ale', 'Barley ale', 1, [['barley', 2]], 1, 11, '#d8a040', { heal: 2, boost: ['fishing', 'cooking'], b: 1, p: .04 }],
  ['bramble_wine', 'Bramble wine', 8, [['berries', 4]], 1.5, 17, '#8a2a5a', { heal: 3, boost: ['foraging', 'farming'], b: 2, p: .04 }],
  ['hop_bitter', 'Hop bitter', 16, [['barley', 2], ['hops', 2]], 2, 25, '#c8a030', { heal: 3, boost: ['mining', 'smithing'], b: 2, p: .05 }],
  ['apple_cider', 'Crab-apple cider', 24, [['crab_apple', 3]], 2, 33, '#e8c060', { heal: 4, boost: ['woodcutting', 'fletching'], b: 2, p: .06 }],
  ['honey_mead', 'Honey mead', 32, [['honeycomb', 2], ['barley', 1]], 3, 43, '#e8b030', { heal: 5, boost: ['leatherworking', 'construction'], b: 2, p: .06 }],
  ['dark_stout', 'Dark stout', 40, [['barley', 3], ['hops', 2]], 3, 54, '#4a2a18', { heal: 6, boost: ['strength'], b: 3, p: .08 }],
  ['moon_brandy', 'Moonleaf brandy', 48, [['moonleaf', 2], ['crab_apple', 2]], 4, 66, '#9ab0e0', { heal: 4, boost: ['magic', 'runecraft'], b: 3, p: .08 }],
  ['ember_porter', 'Ember porter', 56, [['ember_root', 1], ['barley', 3], ['hops', 2]], 5, 82, '#a8401a', { heal: 8, boost: ['attack', 'strength', 'smithing'], b: 4, p: .08 }],
];
const BREW = {};
const BREW_N = 4; // drinks in a vat
for (const [id, name, l, ins, mins, xp, col, d] of BREWS) {
  BREW[id] = { id, name, lvl: l, ins, mins, xp, col };
  const what = `Heals ${d.heal}, and lifts your ${d.boost.map(s => SKILL_NAME[s]).join(', ').replace(/, ([^,]*)$/, ' and $1')} for a while.`;
  def(id, name, ['tankard', col], 12 + l * 4, { drink: d, desc: `A tankard of ${name.toLowerCase()}. ${what}` });
  RECIPES.push({ id: 'brew_' + id, station: 'vat', skill: 'brewing', lvl: l, xp: xp * BREW_N, in: ins, out: [id, BREW_N], btn: 'Brew', run: (r, o) => startBrew(o.obj || o, BREW[id]) });
}
const vats = () => P.flags.vats || (P.flags.vats = {});
const vatOf = o => { const v = vats()[o.k]; return v && BREW[v.id] ? v : null; };
const vatReady = v => Date.now() >= v.at;
function startBrew(o, B) {
  if (vatOf(o)) { msg('That vat is already full.'); return; }
  if (lvl('brewing') < B.lvl) { msg(`You need a Brewing level of ${B.lvl} to brew that.`); return; }
  if (!B.ins.every(([id, n]) => invCount(id) >= n)) { msg('You do not have what that brew needs.'); return; }
  UI.closeModal(); face(P, o.x, o.y); P.action = { kind: 'brew', obj: o, B, cd: 3 }; msg(`You start filling the vat for ${B.name.toLowerCase()}.`, 'dim');
}
XACT.brew = a => {
  P.anim = G.tick; if (--a.cd > 0) { fx(a.obj.x, a.obj.y, 'water', 2, a.B.col); return; }
  P.action = null; const B = a.B;
  if (!B.ins.every(([id, n]) => invCount(id) >= n) || vatOf(a.obj)) return;
  B.ins.forEach(([id, n]) => removeItem(id, n)); vats()[a.obj.k] = { id: B.id, at: Date.now() + B.mins * 60000 };
  addXp('brewing', B.xp); Sfx.play('make'); fx(a.obj.x, a.obj.y, 'water', 10, B.col); UI.dirty = true;
  msg(`You seal the vat. The ${B.name.toLowerCase()} will be ready in about ${B.mins < 1.5 ? 'a minute' : Math.ceil(B.mins) + ' minutes'}.`, 'dim');
};
function tapVat(o) {
  const v = vatOf(o), B = BREW[v.id];
  if (!vatReady(v)) { const m = Math.ceil((v.at - Date.now()) / 60000); msg(`The ${B.name.toLowerCase()} is still working. About ${m} minute${m > 1 ? 's' : ''} to go.`); return; }
  if (invFree() < BREW_N) { msg(`You need ${BREW_N} free spaces to fill your tankards.`); return; }
  delete vats()[o.k]; giveItem(B.id, BREW_N); addXp('brewing', B.xp * (BREW_N - 1)); Sfx.play('get'); fx(o.x, o.y, 'water', 12, B.col); UI.dirty = true;
  msg(`You fill ${BREW_N} tankards of ${B.name.toLowerCase()}.`, 'dim');
}
XOBJ.vat = {
  name: o => { const v = vatOf(o); return v ? `Vat (${BREW[v.id].name.toLowerCase()})` : 'Brewing vat'; },
  verb: o => { const v = vatOf(o); return !v ? 'Brew' : vatReady(v) ? 'Fill-tankards' : 'Check'; },
  desc: o => { const v = vatOf(o); if (!v) return 'A big oak vat, scrubbed clean and ready for a brew.'; const B = BREW[v.id]; return vatReady(v) ? `The ${B.name.toLowerCase()} is ready to draw off.` : `${B.name} is working away in here. It smells wonderful.`; },
  use: o => { const v = vatOf(o); if (!v) UI.openMake({ t: 'vat', x: o.x, y: o.y, obj: o, title: 'Brew - what goes in the vat?' }); else tapVat(o); },
  more: (o, out, name) => { if (vatOf(o)) out.push({ label: 'Empty', name, col: '#6fe0e8', fn: () => { delete vats()[o.k]; Sfx.play('thud'); msg('You tip the brew out down the drain.', 'dim'); } }); },
};
// the farm's beehives give honeycomb, if you do not mind a sting or two
XOBJ.hive = {
  name: () => 'Beehive', verb: o => o.dead ? null : 'Take-honey',
  desc: () => 'A straw beehive, humming busily. The bees make honeycomb, and object to your taking it.',
  use: o => {
    if (o.dead) { msg('The bees have not made any more honeycomb yet.'); return; }
    if (!canHold('honeycomb')) { msg('Your inventory is too full.'); return; }
    face(P, o.x, o.y); P.anim = G.tick; o.dead = G.tick + 60; G.depleted.push(o); giveItem('honeycomb'); Sfx.play('get'); fx(o.x, o.y, 'leaf', 6, '#e8b030');
    if (Math.random() < Math.max(.08, .5 - lvl('brewing') * .008)) { const d = 1 + Math.floor(Math.random() * 2); P.hp = Math.max(1, P.hp - d); splat(P, d); Sfx.play('hurt'); msg('You take some honeycomb, and get stung for your trouble! Ow.'); }
    else msg('You ease out a piece of honeycomb without getting stung.', 'dim');
    UI.dirty = true;
  },
};
// hop vines climb the poles beside the brewhouse
XOBJ.hopvine = {
  name: () => 'Hop vine', verb: o => o.dead ? null : 'Pick',
  desc: o => o.dead ? 'Picked bare. The hops will come again.' : 'Hop vines twined up a tall pole, heavy with green flowers.',
  use: o => {
    if (o.dead) { msg('There are no hops left on this vine yet.'); return; }
    if (!canHold('hops')) { msg('Your inventory is too full.'); return; }
    face(P, o.x, o.y); P.anim = G.tick; giveItem('hops'); addXp('foraging', 6); Sfx.play('get'); fx(o.x, o.y, 'leaf', 5);
    msg('You pick some hops.', 'dim');
    if (Math.random() < .3) { o.dead = G.tick + 40; G.depleted.push(o); }
  },
};

// ============================== BEASTCRAFT ==============================
// Raise animals from eggs and young at Beastkeeper Wren's pens on the eastern meadows. One companion follows you at a
// time and helps in its own way. Feed it raw meat and fish to train it; well fed, it grows up and helps more.
const BEASTS = {
  hound: { name: 'Hearth hound', lvl: 1, egg: 'hound_pup', mins: 1, xp: 40, job: 'fights beside you, biting whatever you attack' },
  magpie: { name: 'Magpie', lvl: 10, egg: 'magpie_egg', mins: 2, xp: 90, job: 'finds shiny things as you go about your day' },
  otter: { name: 'River otter', lvl: 22, egg: 'otter_kit', mins: 3, xp: 180, job: 'catches an extra fish now and then while you fish' },
  mole: { name: 'Mole', lvl: 30, egg: 'mole_kit', mins: 3, xp: 260, job: 'turns up extra ore while you mine, and extra finds while you dig' },
  eagle: { name: 'Sea eagle', lvl: 40, egg: 'eagle_egg', mins: 4, xp: 420, job: 'spots extra salvage while you work a wreck', fly: true },
  drake: { name: 'Ember drake', lvl: 52, egg: 'drake_egg', mins: 6, xp: 700, job: 'fights beside you with fire, far harder than a hound' },
};
const GROWN = 20; // feeds until a young animal is grown
def('hound_pup', 'Hound pup', ['paw', '#a8703c'], 30, { desc: 'A sleepy pup. Take it to the nest box at the beast pens to raise it.' });
def('magpie_egg', 'Magpie egg', ['egg', '#a8c8d8'], 150, { desc: 'A speckled blue-green egg. Hatch it in the nest box at the beast pens.' });
def('otter_kit', 'Otter kit', ['paw', '#6a4a30'], 500, { desc: 'A tiny, sleek otter. Take it to the nest box at the beast pens to raise it.' });
def('mole_kit', 'Mole kit', ['paw', '#3a3438'], 900, { desc: 'A tiny velvet mole, blinking. Take it to the nest box at the beast pens.' });
def('eagle_egg', 'Sea eagle egg', ['egg', '#e8e0c8'], 600, { desc: 'A big pale egg from a nest on Gull Isle. Hatch it in the nest box at the beast pens.' });
def('drake_egg', 'Ember drake egg', ['egg', '#c84a20'], 1500, { desc: 'Warm to the touch, and scaly. Hatch it in the nest box at the beast pens.' });
// raw food a companion will eat, and the Beastcraft xp for each
const FEED = { raw_shrimp: 6, raw_chicken: 8, raw_beef: 8, raw_rabbit: 12, raw_trout: 14, raw_grouse: 18, raw_salmon: 20, raw_lobster: 30, raw_swordfish: 40 };
const beasts = () => P.flags.beasts || (P.flags.beasts = {});
const petIs = id => !!P && P.flags.pet === id && !!beasts()[id] && !!G.pet;
const grown = id => (beasts()[id] && beasts()[id].f || 0) >= GROWN;
const petPower = (p) => p * (grown(P.flags.pet) ? 1.5 : 1) * (1 + lvl('beastcraft') / 200);
const petName = id => (grown(id) ? '' : 'young ') + BEASTS[id].name.toLowerCase();
// the nest box: put an egg or a young animal in, wait, and it is yours
function useNest(o) {
  const h = P.flags.hatch;
  if (h) {
    const B = BEASTS[h.id];
    if (Date.now() < h.at) { const m = Math.ceil((h.at - Date.now()) / 60000); msg(`Your ${B.name.toLowerCase()} is not ready yet. About ${m} minute${m > 1 ? 's' : ''} to go.`); return; }
    delete P.flags.hatch; beasts()[h.id] = beasts()[h.id] || { f: 0 }; addXp('beastcraft', B.xp); Sfx.play('chime'); fx(o.x, o.y, 'level', 16, '#e8dcc0');
    if (!P.flags.pet) { P.flags.pet = h.id; questMsg(`Your ${B.name.toLowerCase()} is ready, and follows you out of the pen! It ${B.job}.`); if (P.lessons.beastcraft === 1) setTimeout(() => questMsg(`Beastcraft lesson: now tap your ${B.name.toLowerCase()} and pick Feed.`), 0); }
    else questMsg(`Your ${B.name.toLowerCase()} is ready! It waits in the kennel until you call it.`);
    return;
  }
  const egg = Object.keys(BEASTS).reverse().find(id => owns(BEASTS[id].egg) && lvl('beastcraft') >= BEASTS[id].lvl);
  if (!egg) {
    const any = Object.keys(BEASTS).find(id => owns(BEASTS[id].egg));
    msg(any ? `You need a Beastcraft level of ${BEASTS[any].lvl} to raise ${an(BEASTS[any].name.toLowerCase())}.` : 'You have no eggs or young animals to raise. Beastkeeper Wren sells some.'); return;
  }
  const B = BEASTS[egg]; removeItem(B.egg); P.flags.hatch = { id: egg, at: Date.now() + B.mins * 60000 }; Sfx.play('make'); fx(o.x, o.y, 'leaf', 6);
  msg(`You settle the ${ITEMS[B.egg].name.toLowerCase()} into the warm straw. Come back in about ${B.mins} minute${B.mins > 1 ? 's' : ''}.`, 'dim');
}
XOBJ.nestbox = {
  name: () => 'Nest box', verb: () => P.flags.hatch ? (Date.now() >= P.flags.hatch.at ? 'Collect' : 'Check') : 'Raise',
  desc: () => P.flags.hatch ? `A ${ITEMS[BEASTS[P.flags.hatch.id].egg].name.toLowerCase()} is settled in the straw.` : 'A warm box of straw under a lamp, for hatching eggs and raising young animals.',
  use: o => useNest(o),
};
// the kennel: call out any companion you have raised
Object.keys(BEASTS).forEach(id => {
  const B = BEASTS[id];
  def('call_' + id, B.name, B.egg.endsWith('egg') ? ['egg', ITEMS[B.egg].icon[1]] : ['paw', ITEMS[B.egg].icon[1]], 0);
  RECIPES.push({ id: 'call_' + id, station: 'kennel', skill: 'beastcraft', lvl: B.lvl, xp: 0, in: [], out: ['call_' + id, 1], btn: 'Call',
    can: () => !!beasts()[id] && P.flags.pet !== id,
    needsText: () => !beasts()[id] ? '<span class="no">Not raised yet</span>' : P.flags.pet === id ? 'With you now' : grown(id) ? `Grown. It ${B.job}.` : `Young (fed ${beasts()[id].f} of ${GROWN}). It ${B.job}.`,
    run: () => { if (!beasts()[id]) return; UI.closeModal(); P.flags.pet = id; G.pet = null; Sfx.play('blip'); msg(`You call your ${petName(id)}. It trots over to you.`, 'dim'); } });
});
XOBJ.kennel = {
  name: () => 'Kennel', verb: () => 'Call-companion',
  desc: () => 'Warm stalls where your companions rest while they are not out with you.',
  use: o => UI.openMake({ t: 'kennel', x: o.x, y: o.y, obj: o, title: 'Your companions' }),
};
// the companion itself: it follows you about, a tile or two behind
function makePet(id) {
  const s = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1]].map(([a, b]) => [P.x + a, P.y + b]).find(([x, y]) => !World.blocked(x, y)) || [P.x, P.y];
  return { type: id, beast: id, x: s[0], y: s[1], trail: [s], dir: P.dir, pet: true, def: { name: BEASTS[id].name, pet: true }, fly: BEASTS[id].fly, bite: 0 };
}
function petStep(p, tx, ty) {
  const opts = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [p.x + a, p.y + b])
    .filter(([x, y]) => !World.blocked(x, y) && !(x === P.x && y === P.y) && !G.mobs.some(m => !m.dead && m.x === x && m.y === y))
    .sort((u, v) => Math.hypot(u[0] - tx, u[1] - ty) - Math.hypot(v[0] - tx, v[1] - ty));
  const n = opts[0]; if (!n || Math.hypot(n[0] - tx, n[1] - ty) >= Math.hypot(p.x - tx, p.y - ty)) return false;
  face(p, n[0], n[1]); p.x = n[0]; p.y = n[1]; p.trail.push([n[0], n[1]]); return true;
}
function petTick() {
  const id = P.flags.pet;
  if (!id || !beasts()[id]) { G.pet = null; return; }
  if (!G.pet || G.pet.beast !== id) G.pet = makePet(id);
  const p = G.pet; p.trail = [[p.x, p.y]];
  if (afloat()) { p.x = P.x; p.y = P.y; return; }
  const d = Math.max(Math.abs(p.x - P.x), Math.abs(p.y - P.y));
  const g = fightTarget();
  if (d > 8 || World.blocked(p.x, p.y)) { G.pet = makePet(id); return; }
  // a fighting companion goes for whatever you are fighting
  if (g && (id === 'hound' || id === 'drake') && d < 6) {
    const md = Math.max(Math.abs(p.x - g.x), Math.abs(p.y - g.y));
    if (md > 1 && !(id === 'drake' && md <= 4)) { petStep(p, g.x, g.y); if (p.trail.length < 2) petStep(p, g.x, g.y); }
    else if (G.tick >= p.bite && g.lastHit > G.tick - 8) { face(p, g.x, g.y); petBite(p, g, id); p.bite = G.tick + 4; }
    return;
  }
  if (d > 1) { petStep(p, P.x, P.y); if (d > 3) petStep(p, P.x, P.y); }
  else if (!P.path.length && Math.random() < .04) petStep(p, P.x + Math.round(Math.random() * 4 - 2), P.y + Math.round(Math.random() * 4 - 2));
  // the magpie brings you shiny things now and then
  if (id === 'magpie' && G.tick % 50 === 0 && (P.action || P.path.length) && Math.random() < petPower(.35)) {
    if (Math.random() < 1 / 15) { const g2 = rollGem(); giveItem(g2); msg(`Your magpie drops ${an(ITEMS[g2].name.toLowerCase())} at your feet!`, 'quest'); }
    else { const n = 3 + Math.floor(Math.random() * 23); giveItem('coins', n); msg(`Your magpie brings you ${n} shiny coins.`, 'dim'); }
    addXp('beastcraft', 8); Sfx.play('coin');
  }
}
function petBite(p, m, id) {
  const bc = lvl('beastcraft'), max = id === 'drake' ? 3 + Math.floor(bc / 12) : 1 + Math.floor(bc / 15);
  const hit = Math.random() < (id === 'drake' ? .7 : .6);
  let dmg = hit ? Math.ceil(Math.random() * max * (grown(id) ? 1.25 : 1)) : 0; dmg = Math.min(dmg, m.hp);
  if (m.def.still) dmg = 0;
  const xpd = dmg; dmg = Math.min(m.hp, dmg * mobMaxHp(m) / m.def.hp); // as hard against action combat's tougher monsters
  m.hp -= dmg; m.hurtAt = dmg ? performance.now() : m.hurtAt; p.swing = performance.now(); splat(m, dmg, 120);
  if (id === 'drake') fx(m.x, m.y, 'level', 6, '#ff7a30');
  if (xpd) addXp('beastcraft', xpd * 2);
  if (m.hp <= 0) killMob(m);
}
XTICK.push(petTick);
// feeding: right-click your companion
function feedPet() {
  if (!Object.keys(FEED).some(owns)) { msg('Your companion eats raw meat and raw fish. You have none.'); return; }
  clearActivity(); P.path = []; P.action = { kind: 'feedpet', cd: 2 };
}
XACT.feedpet = a => {
  const p = G.pet; if (!p) { P.action = null; return; }
  face(P, p.x, p.y); P.anim = G.tick; if (--a.cd > 0) return;
  const food = Object.keys(FEED).sort((u, v) => FEED[v] - FEED[u]).find(owns); if (!food) { P.action = null; msg('Your companion licks its lips. That is all the food you have.', 'dim'); return; }
  const id = p.beast, b = beasts()[id], was = grown(id);
  removeItem(food); b.f = (b.f || 0) + 1; addXp('beastcraft', FEED[food]); Sfx.play('eat'); fx(p.x, p.y, 'leaf', 4, '#e8dcc0'); a.cd = 2;
  if (!was && grown(id)) { questMsg(`Your ${BEASTS[id].name.toLowerCase()} is fully grown! It is better at its work now.`); Sfx.play('chime'); fx(p.x, p.y, 'level', 18); }
  UI.dirty = true;
};
{
  const oa = optionsAt;
  optionsAt = (tx, ty) => {
    const out = oa(tx, ty), p = G.pet;
    if (p && !afloat() && p.x === tx && p.y === ty) {
      const N = BEASTS[p.beast].name, c = '#ffe14a';
      out.unshift({ label: 'Feed', name: N, col: c, fn: feedPet }, { label: 'Pet', name: N, col: c, fn: () => { face(P, p.x, p.y); fx(p.x, p.y, 'level', 5, '#ff8aa8'); msg(`You give your ${petName(p.beast)} a pat. It ${BEASTS[p.beast].job}.`, 'dim'); } },
        { label: 'Dismiss', name: N, col: c, fn: () => { P.flags.pet = null; G.pet = null; msg(`Your ${BEASTS[p.beast].name.toLowerCase()} trots off home to the kennel.`, 'dim'); } });
      out.push({ label: 'Examine', name: N, col: c, fn: () => msg(`Your ${petName(p.beast)}. Fed ${beasts()[p.beast].f || 0} times. It ${BEASTS[p.beast].job}.`) });
    }
    return out;
  };
  // the otter and the mole help with fishing and mining
  const gb = gatherBonus;
  gatherBonus = (o, skill, xp) => {
    gb(o, skill, xp);
    if (!invFree()) return;
    if (o.t === 'fish' && petIs('otter') && Math.random() < petPower(.18)) {
      const ok = FISHING[o.k].fish.filter(f => lvl('fishing') >= f[1]), f = ok[Math.floor(Math.random() * ok.length)];
      addItem(f[0]); addXp('beastcraft', 10); msg(`Your otter dives in and comes up with ${an(ITEMS[f[0]].name.toLowerCase())}!`, 'dim');
    }
    if (o.t === 'rock' && petIs('mole') && Math.random() < petPower(.15)) { addItem(ROCKS[o.k].item); addXp('beastcraft', 10); msg(`Your mole digs up some more ${ITEMS[ROCKS[o.k].item].name.toLowerCase()}.`, 'dim'); }
  };
}
// eggs and young say where to take them
XINV.push((s, i, out, nm) => { const id = Object.keys(BEASTS).find(k => BEASTS[k].egg === s.id); if (id) out.push({ label: 'Raise', ...nm, fn: () => msg(`Take it to the nest box at Beastkeeper Wren's pens, on the eastern meadows. Raising ${an(BEASTS[id].name.toLowerCase())} needs Beastcraft level ${BEASTS[id].lvl}.`) }); });
// gull nests on Gull Isle: feathers, and now and then a sea eagle egg
XOBJ.gullnest = {
  name: () => "Seabird's nest", verb: o => o.dead ? null : 'Search',
  desc: () => 'A messy nest of sticks and seaweed, wedged in the rocks.',
  use: o => {
    if (o.dead) { msg('The nest is empty for now.'); return; }
    if (!invFree()) { msg('Your inventory is too full.'); return; }
    face(P, o.x, o.y); P.anim = G.tick; o.dead = G.tick + 50; G.depleted.push(o); Sfx.play('get');
    if (Math.random() < 1 / 12) { giveItem('eagle_egg'); questMsg('Among the feathers is a big pale egg: a sea eagle egg!'); }
    else { const n = 5 + Math.floor(Math.random() * 11); giveItem('feather', n); msg(`You find ${n} feathers in the nest.`, 'dim'); }
  },
};

// ============================== ANIMAL HUSBANDRY ==============================
// The farm's animals, kept for what they give: eggs from the hen house, milk from the cows, and wool from the sheep
// (js/skills4.js). Stockwoman Hester at the farm teaches it. Beastcraft, above, is the other side of it: your own companions.
def('pail', 'Milk pail', ['pail', null], 5, { desc: 'An empty wooden pail. Take it to a cow and milk her.' });
def('milk_pail', 'Pail of milk', ['pail', '#f4f0e6'], 8, { drink: { heal: 3 }, desc: 'Fresh, warm milk. Heals 3, and you keep the pail.' });
def('egg', 'Egg', ['egg', '#e8d8b8'], 4, { desc: 'A brown hen egg. Fry it on a range.' });
def('fried_egg', 'Fried egg', ['egg', '#f8e060'], 10, { heal: 3, desc: 'Sunny side up. Heals 3.' });
RECIPES.push({ id: 'cook_egg', station: 'range', skill: 'cooking', lvl: 1, xp: 12, in: [['egg', 1]], out: ['fried_egg', 1], ticks: 3, stop: 20, verb: 'cook' });
// the lesson: an egg, a pail of milk, and a pup raised in the nest box
const HUSB_STEPS = [['husbEgg', 'collect an egg from the hen house'], ['husbMilk', 'milk a cow']];
// the Beastcraft lesson: raise the pup, then feed it once
LESSON_GATE.beastcraft = () => !!beasts().hound && (beasts().hound.f || 0) > 0;
LESSON_GATE.husbandry = () => HUSB_STEPS.every(([f]) => P.flags[f]);
function husbStep(flag) {
  const first = !P.flags[flag]; P.flags[flag] = 1;
  if (!first || P.lessons.husbandry !== 1) return;
  const left = HUSB_STEPS.filter(([f]) => !P.flags[f]).map(s => s[1]);
  if (left.length) setTimeout(() => questMsg(`Animal Husbandry lesson: still to do, ${left.join(', and ')}.`), 0);
}
// the drink keeps its pail
{ const d0 = drink; drink = function (i) { const id = P.inv[i] && P.inv[i].id; d0(i); if (id === 'milk_pail' && !P.inv[i]) { P.inv[i] = { id: 'pail', n: 1 }; UI.dirty = true; } }; }
XOBJ.coop = {
  name: () => 'Hen house', verb: o => o.dead ? null : 'Collect-eggs',
  desc: o => o.dead ? 'The hens are sitting tight. No more eggs yet.' : 'A hen house. There may be eggs in the nesting boxes.',
  use: o => {
    if (o.dead) { msg('There are no eggs in the hen house yet. The hens will lay again soon.'); return; }
    if (!canHold('egg')) { msg('Your inventory is too full.'); return; }
    face(P, o.x, o.y); P.anim = G.tick; o.dead = G.tick + 50; G.depleted.push(o);
    const n = 1 + (Math.random() < Math.min(.5, lvl('husbandry') / 100) ? 1 : 0); giveItem('egg', n); husbStep('husbEgg'); addXp('husbandry', 6 * n); Sfx.play('get'); fx(o.x, o.y, 'puff', 5, '#e8d8b8');
    msg(n > 1 ? 'You reach under the hens and find two eggs.' : 'You reach under a hen and find an egg. She grumbles at you.', 'dim'); UI.dirty = true;
  },
};
function milkCow(m) {
  if (!owns('pail')) { msg(owns('milk_pail') ? 'Your pail is full. Drink it or empty it, or bring another.' : 'You need an empty milk pail. Stockwoman Hester at the farm sells them.'); return; }
  if (m.milked && G.tick < m.milked) { msg('This cow has been milked already. Let her be for a while.'); return; }
  setGoal({ kind: 'mob', mob: m, milk: true });
}
{
  const oa = optionsAt;
  optionsAt = (tx, ty) => {
    const out = oa(tx, ty);
    for (const m of G.mobs) if (!m.dead && m.type === 'cow' && m.x === tx && m.y === ty) out.unshift({ label: 'Milk', name: 'Cow', col: '#ffe14a', fn: () => milkCow(m) });
    return out;
  };
}
// milking goes through the ordinary walk-to-a-mob, then stops short of a fight
XATK.push(m => {
  if (!(P.goal && P.goal.milk) || m.type !== 'cow') return true;
  P.goal = null; face(P, m.x, m.y); P.anim = G.tick;
  if (m.milked && G.tick < m.milked) { msg('This cow has been milked already.'); return false; }
  const i = P.inv.findIndex(s => s && s.id === 'pail'); if (i < 0) { msg('You need an empty milk pail.'); return false; }
  P.inv[i] = { id: 'milk_pail', n: 1 }; m.milked = G.tick + 120; husbStep('husbMilk'); addXp('husbandry', 8); Sfx.play('get'); fx(m.x, m.y, 'puff', 8, '#f4f0e6');
  msg('You milk the cow. She chews on, quite unbothered.', 'dim'); UI.dirty = true;
  return false;
});

// ============================== shops, teachers and the hooks ==============================
SHOPS.ships = { name: "Odell's Chandlery", stock: ['nails', 'plank', 'cooked_shrimp'] };
SHOPS.digs = { name: "Fenn's Field Supplies", stock: ['spade'] };
SHOPS.brews = { name: "Hollis's Brewhouse", stock: ['barley', 'hops'] };
SHOPS.stock = { name: "Hester's Dairy", stock: ['pail', 'shears'] };
SHOPS.beasts = { name: "Wren's Menagerie", stock: ['hound_pup', 'raw_beef', 'raw_chicken'] }; // (magpies, otters and moles are the mainland's)
SHOPS.general.stock.push('spade');
LESSONS.push(
  ['sailing', 'shipwright', 'The east dock, below the lighthouse', 'Board the skiff at the end of the dock and salvage the driftwood tangle just north of it, or chart a buoy.'],
  ['archaeology', 'antiquarian', 'The Barrow Field, south of the West Woods', 'Dig up a find at an old midden, clean it at the finds bench, and give what it turns out to be to Fenn.'],
  ['brewing', 'brewer', 'The brewhouse, north of the chapel', 'Brew a vat of barley ale, wait a minute for it to work, then fill your tankards from it.'],
  ['beastcraft', 'beastkeeper', 'The beast pens, on the eastern meadows', 'Raise your hound pup in the nest box, then feed it some raw meat.'],
  ['husbandry', 'stockwoman', 'The farm, by the gate into the cow field', 'Collect an egg from the hen house and milk a cow with your pail.'],
);
TEACH.sailing = [['Every islander should know how to handle a boat. I will lend you my old skiff. Tap the mooring post at the end of the dock and pick Board.',
  'Tap the water to sail there. There is a tangle of driftwood a little way north: tap it and pick Salvage, and haul up whatever is caught in it. Tap the crate in your pack and pick Sort to see what you got.',
  'Tap the Seal Rocks buoy and pick Chart for your sea map; the yellow and red buoys only mark deeper water. When you want to come ashore, tap a mooring post and pick Moor.',
  'The coast is safe enough. Past the yellow buoys the outer waters need a cutter, and past the red ones the far reaches need a sloop, and more skill for both.',
  'Once you know the ropes I send cargo out to the islets: ask me for a Cargo-run. And bring me timber, nails and bars one day, and we will build you something faster.'], []];
TEACH.archaeology = [['This field is full of the old islanders: their rubbish, their walls, their graves. All of it tells a story.',
  'The low mounds round here are old middens. Tap one and pick Excavate, and keep digging until something comes up.',
  'Everything comes up filthy. Tap my finds bench and pick Clean-finds to see what you have really got.',
  'Then tap me and pick Donate. The first of each piece goes in my collection, and I pay well for it. Spares I buy too, for less.',
  "Wall footings, burial barrows, a cache of wreckers' loot and a sunken vault wait out on the mainland, for when you know more. Here is a spade."], [['spade', 1]]];
TEACH.brewing = [['Brewing is patience. Put the makings in a vat, seal it, and come back when it has worked.',
  'Tap any of my three vats and pick Brew, then choose barley ale. Two sheaves of barley is all it needs.',
  'Then leave it be. When it has worked, tap the vat again and pick Fill-tankards. One vat fills four tankards, so keep four spaces free.',
  'Bring one tankard back to me, so I can taste it. The rest are yours: tap a tankard in your pack and pick Drink. It heals a little and lifts a skill or two for a while, but the lift wears off a level a minute.',
  "Hops, berries, crab-apples and the farm's honeycomb make stronger brews. Pick hops off my vines or buy barley and hops from me. On the mainland you can grow your own. Here, two sheaves of barley for your first vat."], [['barley', 2]]];
TEACH.beastcraft = [['Every creature in these pens was raised from an egg or a scrap of a thing. Raise one yourself and it will stay by you, and work for you.',
  'Tap my nest box and pick Raise to settle an egg or a young animal in it. Wait, then tap it again and pick Collect, and it is yours.',
  'Only one comes out with you at a time; the rest wait in the kennel. Tap the kennel to call another, or tap your companion and pick Dismiss to send it home.',
  'Feed your companion raw meat or fish to train it: tap it and pick Feed. Feed it well and it grows up, and grown, it works the harder.',
  'Each one helps its own way. Hounds fight beside you. Magpies, otters, moles and stranger things wait on the mainland, for when you know more.',
  'Here is a pup and some raw chicken. Put the pup in the nest box: it will be ready in a minute. Then give it its first meal.'], [['hound_pup', 1], ['raw_chicken', 2]]];
TEACH.husbandry = [['Animal husbandry is keeping the farm animals well, so they keep you: eggs, milk and wool.',
  'The hens are in the pen at the top of the farm. Tap the hen house and pick Collect-eggs. Fry an egg on a range and it makes a fine breakfast.',
  'Then take this pail into the cow field, tap a cow and pick Milk. A pail of milk heals you, and you keep the pail to fill again.',
  'A hen lays when she is ready, and a cow needs a while before she gives more, so let them rest between visits.',
  "Sheep you shear for wool. They graze in the pastures south of Kettleby: tap one with shears in your bag and pick Shear. I sell shears, and Weaver Maud by the pastures will spin what you bring her.",
  'Here is your pail. Collect an egg and fill the pail with milk, and you have the knack of it.'], [['pail', 1]]];
Object.assign(NPCS, {
  shipwright: { name: 'Shipwright Odell', opts: ['Learn', 'Trade', 'Boats', 'Cargo-run', 'Talk-to'], desc: 'Tar on his hands and a pencil behind each ear.',
    act: [() => { if (!P.flags.boat) P.flags.boat = 1; teach('shipwright'); }, () => UI.openShop('ships'), () => { if (!boatTier()) { UI.talk('Shipwright Odell', ['Learn the ropes from me first.']); return; } UI.openMake({ t: 'shipyard', title: `Boats - you sail ${an(BOATS[boatTier()].name.toLowerCase())}` }); }, () => cargoRun(),
      () => UI.talk('Shipwright Odell', [`You have charted ${Object.keys(charts()).length} of ${Object.keys(CHARTS).length} marks.`, 'The outer waters start at the yellow buoys, the far reaches at the red ones. Do not go past them in a boat that cannot take it.', 'Salvage is mostly driftwood and nails, but now and then a wreck gives up coins, or a casket.', 'You can board at any mooring post, here or out on the islets. Fighting from a boat is no good, mind: come ashore for that.'])] },
  antiquarian: { name: 'Antiquarian Fenn', opts: ['Learn', 'Donate', 'Trade', 'Talk-to'], desc: 'Dirt under her nails and a magnifying glass on a chain.',
    act: [() => teach('antiquarian'), () => donate(), () => UI.openShop('digs'), () => UI.talk('Antiquarian Fenn', [`My collection has ${Object.keys(museum()).length} of ${Object.keys(RELIC).length} pieces.`, 'A midden is only a rubbish heap, but rubbish is the most honest thing anyone leaves behind.', 'Finish a whole display, all four pieces from one kind of dig, and I pay a bonus.', 'The old islanders buried their chiefs in barrows on the mainland. Mind your manners if you ever dig one.'])] },
  brewer: { name: 'Brewmaster Hollis', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Round, red-cheeked and smelling faintly of malt.',
    act: [() => teach('brewer'), () => UI.openShop('brews'), () => UI.talk('Brewmaster Hollis', ['Three vats, and they are all yours to use. Come back when your brew has worked.', 'Tap a vat to see how long it has to go. If a brew goes wrong, pick Empty and tip it out.', 'The stronger brews take longer, but they are worth the wait.', 'The bees on the farm guard their honeycomb. The better a brewer you are, the less they sting you.', 'I do not sell ale here. Anyone can buy a drink: I would rather you brewed one.'])] },
  stockwoman: { name: 'Stockwoman Hester', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Straw in her hair and a milk pail on her arm.',
    act: [() => teach('stockwoman'), () => UI.openShop('stock'), () => UI.talk('Stockwoman Hester', ['Be gentle with the cows. A cow that knows you gives her milk easily.', 'The better you know your animals, the more they give you: a second egg, now and then.', 'Fried eggs and a pail of milk. There is no better start to a day of work.', "Wren down at the beast pens raises companions. I raise animals for the farm. Different trades, both worth learning.", 'A sheep needs a good while to grow her fleece back. Shear the next one and leave her be.', 'Lost your pail? I keep a stack of them by the gate. Shears too.', 'Out on the mainland there are goats and pigs as well, and in time you can raise your own stock.'])] },
  beastkeeper: { name: 'Beastkeeper Wren', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'A magpie sits on her shoulder, eyeing your buttons.',
    act: [() => teach('beastkeeper'), () => UI.openShop('beasts'), () => UI.talk('Beastkeeper Wren', ['A hound bites whatever you are fighting. It will not start a fight of its own, mind.', 'Feed a young one twenty meals and it is grown. The better the meat, the more you learn from feeding it.', 'Stockwoman Hester up at the farm keeps the hens and cows. I raise the ones that come with you.', 'Sea eagles nest out on Gull Isle, if you can get there. And they say there are drake eggs in the oldest wrecks and vaults.', 'A companion you feed well grows up, and works the harder for it.'])] },
});
Object.assign(OBJ_NAME, { hopbasket: 'Basket of hops', slipway: 'Slipway', zonebuoy: 'Buoy', sieve: 'Sieve', dugsoil: 'Spoil heap' });
Object.assign(OBJ_DESC, { hopbasket: 'A wicker basket heaped with fresh-picked hops. Hollis counts them, so leave them be.', slipway: 'A boat taking shape on the slipway, all ribs and no planks yet.', zonebuoy: 'A buoy marking the edge of deeper water.', sieve: 'A sieve on a frame, for sifting the spoil.', dugsoil: 'A heap of earth dug out of the trenches.' });

// the Quests tab's Ongoing tasks show your cargo and your collection; the Skills tab explains the new skills
{
  const tips = UI.skillTips;
  ONGOING.push(() => boatTier() && { on: owns('cargo'), title: 'Sea chart', small: `${Object.keys(charts()).length} / ${Object.keys(CHARTS).length} charted`, text: owns('cargo') ? `Deliver your cargo crate to ${ISLES[P.flags.cargo].name}.` : 'Ask Shipwright Odell for a cargo run.' });
  ONGOING.push(() => Object.keys(museum()).length && { on: false, title: "Fenn's collection", small: `${Object.keys(museum()).length} / ${Object.keys(RELIC).length} pieces`, text: 'Clean your finds and bring them to Antiquarian Fenn.' });
  UI.skillTips = function (s) {
    const L = lvl(s), nx = UI.nx(L);
    switch (s) {
      case 'sailing': return `Board your boat at the east dock. Salvage wrecks, chart buoys and cairns, and run cargo for Shipwright Odell. You sail ${boatTier() ? an(BOATS[boatTier()].name.toLowerCase()) : 'nothing yet'}. ` + nx([...Object.values(WRECKS).map(w => [w.lvl, 'Salvage: ' + nameCase(w.name)]), [20, 'the cutter, and the outer waters'], [40, 'the sloop, and the far reaches']]);
      case 'archaeology': return 'Excavate the Barrow Field with a spade, clean your finds at the finds bench, and give them to Antiquarian Fenn. ' + nx(Object.entries(DIGS).filter(([k]) => !(typeof ADVENTURE !== 'undefined' && ADVENTURE.collections && ADVENTURE.collections[k] && ADVENTURE.collections[k].reward)).map(([, d]) => [d.lvl, nameCase(d.name)]));
      case 'brewing': return 'Brew in the vats at the brewhouse north of the chapel. A brew takes a few minutes to work. ' + nx(BREWS.map(b => [b[2], b[1].toLowerCase()]));
      case 'husbandry': return 'Collect eggs from hen houses, milk cows with a milk pail and shear sheep with shears. Each hen house and cow needs a rest between visits.';
      case 'beastcraft': return 'Raise companions in the nest box at the beast pens, and feed them raw meat and fish. ' + nx(Object.values(BEASTS).map(b => [b.lvl, plural(b.name.toLowerCase())]));
    }
    return tips.call(this, s);
  };
}
