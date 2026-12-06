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
  inn_up: { look: 'stairs', name: 'Staircase', verb: 'Climb-up', to: [154, 4], desc: 'Stairs up to the bunk room.', say: 'You climb the stairs to the bunk room.' },
  inn_down: { look: 'stairsdown', name: 'Staircase', verb: 'Climb-down', to: [46, 54], desc: 'Stairs down to the common room.', say: 'You go down the stairs into the common room.' },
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
