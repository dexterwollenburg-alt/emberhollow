'use strict';
// Emberhollow - places: the separate maps you step into through a trapdoor, a ladder, a cave mouth (and, later, a ship).
// Each place is its own walled-off part of the world grid, out of sight of the others (the island is x 0-139; the
// underground places are east of x 140). A way in is an object of type 'way' whose key names an entry in WAYS; using it
// fades the screen, moves you to the other end, and names the place you arrive in. The world map shows only the
// place you are in. New places: add a region in World.REGIONS, build it in world.js, and add its ways here.

// the ways in and out: where each stands is set in world.js, where it takes you is here
const WAYS = {
  cellar_down: { look: 'trapdoor', name: 'Trapdoor', verb: 'Climb-down', to: [146, 141], desc: 'A trapdoor by the ale barrels, where the casks go down to the cellar. Cool air comes up through the cracks.', say: 'You lift the trapdoor and climb down the steps into the cellars.' },
  cellar_up: { look: 'up', name: 'Cellar steps', verb: 'Climb-up', to: [49, 54], desc: 'Steps back up to the inn.', say: 'You climb back up into the warm inn.' },
  inn_up: { look: 'stairs', name: 'Staircase', verb: 'Climb-up', to: [151, 4], desc: 'Stairs up to the bunk room.', say: 'You climb the stairs to the bunk room.' },
  inn_down: { look: 'stairsdown', name: 'Staircase', verb: 'Climb-down', to: [47, 54], desc: 'Stairs down to the common room.', say: 'You go down the stairs into the common room.' },
  grotto_in: { look: 'cavemouth', name: 'Cave mouth', verb: 'Enter', to: [169, 141], desc: 'A crack at the edge of the mine. Something glows faintly down there.', say: 'You squeeze through the crack and climb down into a glowing cave.' },
  grotto_out: { look: 'rope', name: 'Rope', verb: 'Climb-up', to: [66, 11], desc: 'A knotted rope back up to the mine.', say: 'You climb the rope back up into the mine.' },
};
// which place a tile belongs to: the first region that holds it, else the island
const PLACE_ORDER = ['cellars', 'innup', 'grotto', 'depths'];
function placeAt(x, y) {
  for (const k of PLACE_ORDER) { const r = World.REGIONS[k]; if (r && x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h) return r; }
  return World.REGIONS.surface;
}
const placeHere = () => placeAt(P.x, P.y);
XOBJ.way = {
  name: o => WAYS[o.k].name, verb: o => WAYS[o.k].verb, desc: o => WAYS[o.k].desc,
  use: o => travel(WAYS[o.k]),
};
// the trip itself: the screen goes dark, you arrive, it comes back up, and a new place says its name
let travelling = false;
function travel(w) {
  if (travelling || P.flags.afloat) return;
  travelling = true; clearActivity(); P.path = [];
  const from = placeHere(), f = document.getElementById('fade') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fade' }));
  f.textContent = ''; f.classList.add('on'); Sfx.play('roll');
  setTimeout(() => {
    teleport(w.to[0], w.to[1]); msg(w.say, 'dim');
    for (const m of G.mobs) m.target = false;
    const to = placeHere();
    if (to !== from && to.name) { f.textContent = to.name; f.classList.add('named'); }
    setTimeout(() => { f.classList.remove('on'); travelling = false; setTimeout(() => f.classList.remove('named'), 900); }, to !== from ? 700 : 250);
  }, 300);
}

// ---------- the two lands: Tutorial Island and the mainland ----------
// Each land is a map of its own (World.land, chosen from the save as the page loads), so crossing the sea saves the
// game with the new land and reloads the page: you step ashore where the ship comes in (flags.arrive). Where you were
// on the land you left is kept in flags.pos, for later.
const MAIN_PIER = World.PIER, ISLE_DOCK = [102, 48]; // (the mainland harbour: see PIER in js/world.js)
let sailing = false;
function goToLand(land, x, y) {
  if (sailing || Save.other) return;
  sailing = true; clearActivity(); P.path = []; P.goal = null; P.action = null;
  for (const m of G.mobs) m.target = false;
  const F = P.flags; (F.pos || (F.pos = {}))[World.land] = [P.x, P.y];
  F.arrive = [x, y]; F.afloat = 0; delete F.seaAt; delete F.moored; P.land = land;
  const f = document.getElementById('fade') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fade' }));
  f.textContent = 'You set sail...'; f.classList.add('on', 'named'); Sfx.play('roll');
  setTimeout(() => { Save.save(); Save.other = true; location.reload(); }, 900);
}
// the mainland's own shops: real gear, not the island's practice kit
Object.assign(SHOPS, {
  larkford: { name: 'Larkford Supplies', stock: ['small_net', 'fishing_rod', 'feather', 'tinderbox', 'knife', 'needle', 'bronze_axe', 'iron_axe', 'bronze_pickaxe', 'iron_pickaxe', 'bread'].filter(id => ITEMS[id]) },
  larkford_smith: { name: "Harl's Smithy", stock: ['iron_dagger', 'iron_sword', 'iron_helm', 'iron_shield', 'iron_chainbody', 'iron_legs', 'iron_axe', 'iron_pickaxe', 'steel_axe'].filter(id => ITEMS[id]) },
});
Object.assign(Art.LOOKS, {
  portmaster: { skin: '#c98f66', hair: '#7a7a7a', shirt: '#3a5a7a', pants: '#2a2a33', belt: '#8a6a3a', boots: '#2a2018', hat: '#2a3a4a', hatKind: 'cap' },
  larkbanker: { skin: '#b07a55', hair: '#1a1a1a', shirt: '#6a2f3a', pants: '#2a2a33', vest: '#3a1f2a' },
  larkshop: { skin: '#e3b58c', hair: '#d0a050', shirt: '#8a6a3f', pants: '#4a3a2a', vest: '#3a5a3a' },
  larksmith: { skin: '#a8724e', hair: '#2a2018', shirt: '#5a4a40', pants: '#3a3028', belt: '#2a2018', bust: true },
});
Object.assign(NPCS, {
  portmaster: { name: 'Portmaster Hesk', opts: ['Talk-to', 'Sail to Emberhollow'], desc: 'He keeps the Southreach harbour. Quint is his sister.',
    act: [() => UI.talk('Portmaster Hesk', ['Welcome to Larkford Harbour. My sister Quint runs the dock on Tutorial Island, and I run this end.', 'Larkford is just south of here: bank, store, smithy and a good hot range. The willows are on the river to the west, the quarry to the east.', 'Mind the woods to the south-west. Wolves, and worse past them.', 'Want to go back across to Emberhollow? Just say. The crossing is free both ways.']),
      () => UI.talk('Portmaster Hesk', ['Back to the island? Hop aboard.'], () => goToLand('island', ISLE_DOCK[0], ISLE_DOCK[1]))] },
  larkbanker: { name: 'Banker Ostley', opts: ['Bank', 'Talk-to'], desc: 'He keeps the Larkford branch of the bank.',
    act: [() => UI.openBank(), () => UI.talk('Banker Ostley', ['The Larkford branch. What you leave here is the same as what you left on the island: it is all one bank.'])] },
  larkshop: { name: 'Shopkeeper Della', opts: ['Trade', 'Talk-to'], desc: 'She runs Larkford Supplies.',
    act: [() => UI.openShop('larkford'), () => UI.talk('Shopkeeper Della', ['Rods, nets, iron tools. Proper kit, not the island practice stuff.', 'Feathers for the rod are by the door.'])] },
  larksmith: { name: 'Smith Harl', opts: ['Trade', 'Talk-to'], desc: 'Soot to the elbows.',
    act: [() => UI.openShop('larkford_smith'), () => UI.talk('Smith Harl', ['Furnace and anvil are free to use. Iron ore comes from the quarry east of town, coal from the back of it.', 'I sell iron gear, if you would rather buy than make.'])] },
});

// the ship itself, moored at the island's east dock and at Larkford Harbour: tap it (anywhere on the hull) to board
const SHIP_NAME = 'The Brightwake';
function boardShip() {
  if (World.land === 'island') {
    if (!graduated()) { UI.talk('Harbourmaster Quint', [`That is the Brightwake, the ship to the mainland. She sails for Larkford, but only with those who have finished every lesson on the island.`, `You have ${lessonsLeft()} left. Your Quests tab lists them.`]); return; }
    sailToMainland();
  } else UI.talk('Portmaster Hesk', ['Back to the island? Hop aboard.'], () => goToLand('island', ISLE_DOCK[0], ISLE_DOCK[1]));
}
XOBJ.ship = {
  name: () => SHIP_NAME, verb: () => 'Board',
  desc: () => World.land === 'island' ? 'A two-masted ship, moored at the east dock. She carries passengers to Larkford Harbour on the mainland.' : 'The Brightwake, back from the island. She sails for Emberhollow whenever you are ready.',
  use: () => boardShip(),
};
XOBJ.shipside = XOBJ.ship;
