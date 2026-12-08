'use strict';
// Emberhollow - four more skills: Runecrafting, Hunter, Slayer and Construction.
// Their data, their rules, and their teachers. The game calls in through the hook tables in game.js (XOBJ, XACT, ...).

{
  const add = (id, name, icon, after) => { const i = after ? SKILLS.findIndex(s => s.id === after) + 1 : SKILLS.length; SKILLS.splice(i, 0, { id, name }); SKILL_NAME[id] = name; SKILL_ICON[id] = icon; };
  add('runecraft', 'Runecrafting', ['rune', '#b080e0'], 'magic');
  add('hunter', 'Hunter', ['paw']);
  add('slayer', 'Slayer', ['skull']);
  add('construction', 'Construction', ['saw']);
}
const near = (o, d) => Math.max(Math.abs(P.x - o.x), Math.abs(P.y - o.y)) <= d;
// step off the tile you are standing on (after laying a trap, say), west if you can
function stepAside() {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
    const nx = P.x + dx, ny = P.y + dy;
    if (!World.blocked(nx, ny) && !G.mobs.some(m => !m.dead && m.x === nx && m.y === ny)) { face(P, nx, ny); P.x = nx; P.y = ny; P.trail.push([nx, ny]); if (P.free) { P.fx = nx; P.fy = ny; } return; }
  }
}

// ============================== RUNECRAFTING ==============================
// Mine rune essence at the Rune Circle, then bind it at a runic altar: every essence becomes a rune of that altar's
// kind, and with enough skill each essence makes two runes, then three.
def('rune_essence', 'Rune essence', ['essence'], 4, { desc: 'A pale stone that hums faintly. Bind it at a runic altar to make runes.' });
ROCKS.essence = { name: 'Essence rock', lvl: 1, xp: 5, item: 'rune_essence', base: .5, respawn: 1, col: '#d8d0f0', endless: true };
// rune, Runecrafting level, xp for each essence, and how many levels between each extra rune per essence
const RC = {};
[['gale', 1, 5, 11], ['spirit', 2, 5.5, 14], ['tide', 5, 6, 19], ['stone', 9, 6.5, 26], ['ember', 14, 7, 35], ['storm', 27, 8.5, 59], ['weave', 44, 9, 91]]
  .forEach(([k, l, xp, step]) => { const R = RUNES.find(r => r[0] === k); RC[k] = { k, lvl: l, xp, step, rune: k + '_rune', name: R[1], col: R[2] }; });
// the gale altar is in the island's Rune Circle; every other altar stands at the Rune Stones on the island's south shore
const RC_AT = { gale: [39, 8], spirit: [41, 90], tide: [47, 90], stone: [48, 93], ember: [40, 93], storm: [41, 96], weave: [47, 96] }; // (all but gale wait for the mainland)
const rcPer = R => 1 + Math.floor(lvl('runecraft') / R.step);
XOBJ.runealtar = {
  name: o => `${RC[o.k].name} altar`,
  verb: () => 'Bind',
  desc: o => { const R = RC[o.k]; return `A runic altar carved with the ${R.name.toLowerCase()} sign. Bind rune essence here to make ${R.name.toLowerCase()} runes. Needs Runecrafting level ${R.lvl}.`; },
  use: o => {
    const R = RC[o.k];
    if (lvl('runecraft') < R.lvl) { msg(`You need a Runecrafting level of ${R.lvl} to bind ${R.name.toLowerCase()} runes.`); return; }
    if (!invCount('rune_essence')) { msg('You have no rune essence. Mine some from the essence rocks at the Rune Circle, west of the mine.'); return; }
    face(P, o.x, o.y); P.action = { kind: 'bind', obj: o, cd: 3 }; msg('You hold your essence up to the altar...', 'dim');
  },
};
XACT.bind = a => {
  const R = RC[a.obj.k]; P.anim = G.tick; fx(a.obj.x, a.obj.y, 'level', 4, R.col);
  if (--a.cd > 0) return;
  P.action = null;
  const n = invCount('rune_essence'); if (!n) return;
  removeItem('rune_essence', n); const k = n * rcPer(R); giveItem(R.rune, k);
  addXp('runecraft', R.xp * n); Sfx.play('zap'); fx(a.obj.x, a.obj.y, 'level', 20, R.col); maybeMote('runecraft', R.xp * n / 3);
  msg(`You bind ${n} essence into ${k} ${R.name.toLowerCase()} rune${k > 1 ? 's' : ''}.`, 'dim');
};

// ============================== HUNTER ==============================
// Lay snares and box traps on open ground outside the village, wait for something to wander in, then check them.
def('snare', 'Snare', ['snare'], 6, { desc: 'A loop of twine on a bent stick. Lay it on open ground to catch rabbits and birds.' });
def('box_trap', 'Box trap', ['boxtrap'], 40, { desc: 'A wooden box with a spring door. Lay it on open ground to catch foxes and bigger game. Needs Hunter level 20.' });
def('fox_fur', 'Fox fur', ['hide', '#c8602a', '#f0c8a0'], 60, { desc: 'A soft orange pelt. Stitch two into a hat at a leatherworking bench, or sell it.' });
def('badger_fur', 'Badger fur', ['hide', '#5a5a5a', '#e8e8e8'], 110, { desc: 'A coarse grey pelt with a white stripe. Three make a tough vest.' });
def('cinder_scale', 'Cinder scale', ['gem', '#ff7a30', 1], 160, { desc: 'A glowing scale shed by a cinder salamander. Still warm.' });
[['rabbit', 'rabbit', '#e0a0a0', '#a5602f', 1, 30, 4, 32, 8], ['grouse', 'grouse', '#e8b8a0', '#b8703a', 12, 45, 7, 46, 16]].forEach(([k, n, rc, cc, l, xp, heal, stop, v]) => {
  def('raw_' + k, 'Raw ' + n, ['meat', rc], v); def('cooked_' + k, 'Cooked ' + n, ['meat', cc], v * 1.5, { heal });
  RECIPES.push({ id: 'cook_' + k, station: 'range', skill: 'cooking', lvl: l, xp, in: [['raw_' + k, 1]], out: ['cooked_' + k, 1], ticks: 4, stop, verb: 'cook' });
});
def('fur_hat', 'Fox-fur hat', ['helm', '#c8602a'], 180, { equip: { slot: 'head', def: 3 }, col: '#c8602a' });
def('badger_vest', 'Badger-fur vest', ['body', '#6a6a6a'], 340, { equip: { slot: 'body', def: 9, req: { defence: 20 } }, col: '#6a6a6a' });
RECIPES.push({ id: 'craft_fur_hat', station: 'leatherbench', skill: 'leatherworking', lvl: 22, xp: 70, in: [['fox_fur', 2]], out: ['fur_hat', 1], ticks: 4, tool: 'needle', verb: 'stitch' },
  { id: 'craft_badger_vest', station: 'leatherbench', skill: 'leatherworking', lvl: 36, xp: 130, in: [['badger_fur', 3]], out: ['badger_vest', 1], ticks: 4, tool: 'needle', verb: 'stitch' });
const TRAPS = { snare: { item: 'snare', lvl: 1, name: 'snare' }, box: { item: 'box_trap', lvl: 20, name: 'box trap' } };
const PREY = {
  rabbit: { name: 'Rabbit', trap: 'snare', lvl: 1, xp: 26, loot: [['raw_rabbit', 1, 1], ['bones', 1, 1]], col: '#a8907a' },
  grouse: { name: 'Grouse', trap: 'snare', lvl: 9, xp: 42, loot: [['raw_grouse', 1, 1], ['feather', 6, 14]], col: '#8a6a4a' },
  fox: { name: 'Fox', trap: 'box', lvl: 20, xp: 80, loot: [['fox_fur', 1, 1], ['bones', 1, 1]], col: '#c8602a' },
  badger: { name: 'Badger', trap: 'box', lvl: 32, xp: 125, loot: [['badger_fur', 1, 1], ['bones', 1, 1]], col: '#5a5a5a' },
  salamander: { name: 'Cinder salamander', trap: 'box', lvl: 45, xp: 180, loot: [['cinder_scale', 1, 1], ['ember_rune', 6, 14]], col: '#ff7a30' },
};
const maxTraps = () => Math.min(5, 1 + Math.floor(lvl('hunter') / 20));
const inVillage = (x, y) => x > 32 && x < 82 && y > 24 && y < 70;
const huntable = (x, y) => { const t = World.get(x, y); return x < 140 && (t === World.T.GRASS || t === World.T.FLOWER) && !World.obj(x, y) && !inVillage(x, y); };
// the traps you have out are kept in your save, and stand in the world as objects of type 'htrap'
// (each land keeps its own: traps laid on the mainland are in flags.trapsM)
const traps = () => World.land === 'island' ? P.flags.traps || (P.flags.traps = []) : P.flags.trapsM || (P.flags.trapsM = []);
function placeTrap(tr) { const o = { x: tr.x, y: tr.y, t: 'htrap', k: tr.k, tr }; World.objs[World.idx(tr.x, tr.y)] = o; G.htraps.push(o); return o; }
function liftTrap(o) {
  if (World.obj(o.x, o.y) === o) World.objs[World.idx(o.x, o.y)] = null;
  G.htraps.splice(G.htraps.indexOf(o), 1); traps().splice(traps().indexOf(o.tr), 1);
}
// any trap in TRAPS is laid the same way; mainland creatures (PREY[..].region) are only caught off the island
const trapOf = id => Object.keys(TRAPS).find(k => TRAPS[k].item === id);
const preyHere = (id, x, y) => !PREY[id].region || !onIsland(x, y);
function layTrap(id) {
  const k = trapOf(id), T = TRAPS[k]; if (!T) return;
  if (agilBusy()) return;
  if (lvl('hunter') < T.lvl) { msg(`You need a Hunter level of ${T.lvl} to use a ${T.name}.`); return; }
  if (!Object.keys(PREY).some(p => PREY[p].trap === k && preyHere(p, P.x, P.y))) { msg(`Nothing on the island takes to ${an(T.name)}. The creatures it is for live on the mainland.`); return; }
  if (traps().length >= maxTraps()) { msg(`You can only look after ${maxTraps()} trap${maxTraps() > 1 ? 's' : ''} at a time at your Hunter level.`); return; }
  if (!huntable(P.x, P.y)) { msg(inVillage(P.x, P.y) ? 'Nothing wild would wander in here. Try the woods or the open meadows.' : 'You cannot lay a trap here. Find a patch of open grass.'); return; }
  clearActivity(); P.path = []; P.action = { kind: 'lay', k, cd: 3 };
  msg(`You start setting up the ${T.name}.`, 'dim');
}
XACT.lay = a => {
  P.anim = G.tick; if (--a.cd > 0) return;
  P.action = null; const T = TRAPS[a.k];
  if (!invCount(T.item) || !huntable(P.x, P.y) || traps().length >= maxTraps()) return;
  removeItem(T.item, 1);
  const tr = { x: P.x, y: P.y, k: a.k, caught: null }; traps().push(tr); placeTrap(tr);
  Sfx.play('make'); fx(P.x, P.y, 'leaf', 6); stepAside();
  msg(`You set the ${T.name}. Now leave it be and wait for something to wander in.`, 'dim');
};
function pickPrey(k, x, y) {
  const ok = Object.keys(PREY).filter(id => PREY[id].trap === k && lvl('hunter') >= PREY[id].lvl && (x == null || preyHere(id, x, y)));
  if (!ok.length) return null;
  return Math.random() < .6 ? ok[ok.length - 1] : ok[Math.floor(Math.random() * ok.length)];
}
function hunterTick() {
  if (!G.htraps) { G.htraps = []; for (const tr of [...traps()]) { if (World.blocked(tr.x, tr.y)) { traps().splice(traps().indexOf(tr), 1); giveItem(TRAPS[tr.k].item); } else placeTrap(tr); } }
  if (G.tick % 4 || !G.htraps.length) return;
  let gathered = 0;
  for (const o of [...G.htraps]) {
    const tr = o.tr;
    // wander too far and you gather your traps up as you go
    if (!near(o, 30)) { liftTrap(o); giveItem(TRAPS[tr.k].item); gathered++; continue; }
    if (tr.caught) continue;
    const id = pickPrey(tr.k, o.x, o.y); if (!id) continue;
    if (Math.random() < (onIsland(o.x, o.y) ? .3 : Math.min(.4, .08 + (lvl('hunter') - PREY[id].lvl) * .006))) {
      tr.caught = id; fx(o.x, o.y, 'leaf', 8); o.shook = performance.now();
      if (near(o, 12)) { msg(`Something has blundered into your ${TRAPS[tr.k].name}!`, 'dim'); Sfx.play('blip'); }
    }
  }
  if (gathered) msg(`You gather up your trap${gathered > 1 ? 's' : ''} as you leave the hunting grounds.`, 'dim');
}
XTICK.push(hunterTick);
XOBJ.htrap = {
  name: o => o.tr.caught ? `${cap(TRAPS[o.k].name)} (${PREY[o.tr.caught].name.toLowerCase()})` : cap(TRAPS[o.k].name),
  verb: o => o.tr.caught ? 'Check' : 'Dismantle',
  desc: o => o.tr.caught ? `Your ${TRAPS[o.k].name} has caught ${an(PREY[o.tr.caught].name.toLowerCase())}!` : `Your ${TRAPS[o.k].name}, set and waiting. You have ${traps().length} of ${maxTraps()} traps out.`,
  use: o => { face(P, o.x, o.y); P.action = { kind: 'checktrap', obj: o, cd: 2 }; },
};
XACT.checktrap = a => {
  P.anim = G.tick; if (--a.cd > 0) return;
  P.action = null; const o = a.obj, tr = o.tr; if (!G.htraps.includes(o)) return;
  if (!tr.caught) { liftTrap(o); giveItem(TRAPS[tr.k].item); msg(`You take down the ${TRAPS[tr.k].name}.`, 'dim'); return; }
  const pr = PREY[tr.caught], room = pr.loot.filter(([id]) => !(ITEMS[id].stack && invCount(id))).length;
  if (invFree() < room) { msg('You need more room in your pack to take what you caught.'); return; }
  liftTrap(o);
  for (const [id, lo, hi] of pr.loot) giveItem(id, lo + Math.floor(Math.random() * (hi - lo + 1)));
  giveItem(TRAPS[tr.k].item); addXp('hunter', pr.xp); Sfx.play('get'); fx(o.x, o.y, 'leaf', 10); maybeMote('hunter', pr.xp);
  msg(`You take ${an(pr.name.toLowerCase())} from your ${TRAPS[tr.k].name}, and gather up the trap.`, 'dim');
};
XINV.push((s, i, out, nm) => { if (trapOf(s.id)) out.push({ label: 'Lay', ...nm, fn: () => layTrap(s.id) }); });

// ============================== SLAYER ==============================
// A slayer master sets you a task: kill so many of one kind of monster. Task kills give Slayer xp (as much as the
// monster's hitpoints), and finishing a task earns points to spend on rewards. Some monsters need Slayer to hurt.
def('slayer_helm', 'Slayer helmet', ['helm', '#3a3a44'], 400, { equip: { slot: 'head', def: 5, req: { defence: 10, slayer: 40 } }, col: '#3a3a44', slayhelm: true, desc: 'A close, dark helm. While you are on a slayer task you hit your task monsters harder and more often.' });
(XUNLOCK.slayer = XUNLOCK.slayer || []).push([40, 'Slayer helmet, earned from Slayer Master Brask in Port Varrow']);
def('slayer_ring', 'Slayer ring', ['amulet', '#a83c3c'], 120, { desc: 'A plain iron band set with a red stone. Rub it and the stone pulls towards the nearest beast on your task, and tells you how many are left.' });
def('task_skip', 'Cancel your task', ['scroll'], 0, { desc: 'Vey will set you a different task.' });
MOBS.crawler = { name: 'Gloom crawler', lvl: 19, hp: 28, att: 17, def: 14, max: 4, speed: 4, wander: 3, respawn: 35, slayer: 15,
  drops: [['bones', 1, 1, 1], ['coins', 8, 40, .7], ['spirit_rune', 3, 9, .25], ['uncut_sapphire', 1, 1, .05], ['herb_seed', 1, 1, .08]], desc: 'A pale, many-legged thing from the deep tunnels. Only a trained slayer knows where to strike it.' };
const TASKS = [
  { id: 'rat', name: 'giant rats', mobs: ['rat'], cb: 0, n: [8, 15] },
  { id: 'cow', name: 'cows', mobs: ['cow'], cb: 0, n: [10, 18] },
  { id: 'goblin', name: 'goblins', mobs: ['goblin', 'goblin_shaman', 'goblin_brute'], cb: 5, n: [12, 25] },
  { id: 'wolf', name: 'wolves', mobs: ['wolf'], cb: 18, n: [12, 25] },
  { id: 'spider', name: 'cave spiders', mobs: ['spider'], cb: 18, n: [12, 25] },
  { id: 'crawler', name: 'gloom crawlers', mobs: ['crawler'], cb: 18, slayer: 15, n: [15, 30] },
  { id: 'bandit', name: 'bandits', mobs: ['bandit'], cb: 22, n: [12, 25] },
  { id: 'skeleton', name: 'skeletons', mobs: ['skeleton'], cb: 28, n: [15, 30] },
  { id: 'golem', name: 'stone golems', mobs: ['golem'], cb: 45, n: [10, 20] },
];
const TASK_BY = {}; TASKS.forEach(t => TASK_BY[t.id] = t);
const SLAYER_AT = [32, 52];
const task = () => P.flags.slay && TASK_BY[P.flags.slay.id] ? P.flags.slay : null;
const slayPts = () => P.flags.slayPts || 0;
const onTask = m => { const t = task(); return !!t && TASK_BY[t.id].mobs.includes(m.type); };
function getTask() {
  const N = 'Slayer Master Vey', t = task();
  if (t) { UI.talk(N, [`You are still hunting ${TASK_BY[t.id].name}. ${t.left} to go. Come back when they are dead.`, 'If you cannot face them, I can set you another task, for a price in points. See my rewards.']); return; }
  // asking for a task starts the lesson too, if you skipped straight to it
  if (!P.lessons.slayer) { P.lessons.slayer = 1; questMsg(`Lesson started: Slayer. ${LESSONS.find(l => l[0] === 'slayer')[3]}`); }
  let T, first = false;
  if (!P.flags.slayN && !P.xp.slayer) { T = TASK_BY.rat; first = true; }
  else {
    const ok = TASKS.filter(x => combatLevel() >= x.cb && lvl('slayer') >= (x.slayer || 1));
    T = ok.slice(-4)[Math.floor(Math.random() * Math.min(4, ok.length))];
  }
  const n = first ? 5 : T.n[0] + Math.floor(Math.random() * (T.n[1] - T.n[0] + 1));
  P.flags.slay = { id: T.id, left: n, n }; UI.dirty = true;
  // the slayer ring is Vey's gift to every new slayer, and she hands over another if yours is lost
  const ring = !invCount('slayer_ring') && !(P.bank && P.bank.some(s => s && s.id === 'slayer_ring')) && canHold('slayer_ring');
  if (ring) giveItem('slayer_ring');
  UI.talk(N, [`Your new task: kill ${n} ${T.name}.`, first ? 'The practice pit beside me is full of them. They bite first, but not hard. More skulk along the lake shore south of the village.' : 'Your Quests tab keeps count for you. Off you go.',
    ...(ring ? [first ? 'And take this ring. Rub it and the red stone pulls you towards your quarry. Every slayer I train gets one.' : 'Lost your ring? Here, have another. Try to hang on to this one.'] : [])], () => questMsg(`Slayer task: kill ${n} ${T.name}.`));
}
XKILL.push(m => {
  const t = task(); if (!t || !onTask(m)) return;
  addXp('slayer', m.def.hp);
  if (--t.left > 0) { if (t.left % 5 === 0 || t.left < 3) msg(`Slayer task: ${t.left} more ${TASK_BY[t.id].name} to go.`, 'dim'); UI.dirty = true; return; }
  P.flags.slayN = (P.flags.slayN || 0) + 1;
  const pts = P.flags.slayN % 10 === 0 ? 25 : 5; P.flags.slayPts = slayPts() + pts; delete P.flags.slay;
  addXp('slayer', TASK_BY[t.id].mobs.reduce((a, k) => Math.max(a, MOBS[k].hp), 0) * 3);
  questMsg(`You have finished your slayer task! You earn ${pts} slayer points (${P.flags.slayPts} in all). Return to Slayer Master Vey for another.`); Sfx.play('chime');
});
// monsters that need Slayer to hurt, and the helmet's bonus against your task
XATK.push(m => { if (m.def.slayer && lvl('slayer') < m.def.slayer) { msg(`You need a Slayer level of ${m.def.slayer} to know how to hurt a ${m.def.name.toLowerCase()}.`); return false; } return true; });
XMULT.push(m => P.equip.head && ITEMS[P.equip.head].slayhelm && onTask(m) ? 1.15 : 1);
const slayReward = (id, cost, fn) => ({ id: 'slay_' + id, station: 'slayshop', skill: 'slayer', lvl: 1, xp: 0, in: [], out: [id, 1], btn: 'Buy',
  can: () => slayPts() >= cost, needsText: () => `<span class="${slayPts() >= cost ? '' : 'no'}">${cost} slayer points</span>`,
  run: () => { if (slayPts() < cost) { msg('You do not have enough slayer points.'); return; } if (fn() !== false) { P.flags.slayPts = slayPts() - cost; Sfx.play('coin'); UI.dirty = true; } } });
RECIPES.push(
  // the slayer ring is a gift with your first task (getTask), and the helmet is earned on the mainland, not bought here
  slayReward('task_skip', 15, () => { if (!task()) { msg('You have no task to cancel.'); return false; } delete P.flags.slay; msg('Vey crosses your task off her list. Ask her for a new one.', 'quest'); }),
);
const slayShop = () => UI.openMake({ t: 'slayshop', get title() { return `Slayer rewards - you have ${slayPts()} points`; } });
// the slayer ring: rub it and the red stone pulls you towards the nearest living beast on your task
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
function rubSlayerRing() {
  const t = task(); Sfx.play('chime'); fx(P.x, P.y, 'level', 6, '#e04848');
  if (!t) { msg('You rub the ring. The red stone stays dark: you have no slayer task. Ask Slayer Master Vey for one.', 'dim'); return; }
  const T = TASK_BY[t.id], m = G.mobs.filter(m => !m.dead && T.mobs.includes(m.type)).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
  const left = `${t.left} ${T.name} left on your task.`;
  if (!m) { msg(`You rub the ring. The stone glows, but pulls nowhere: none are about just now. ${left}`, 'dim'); return; }
  const dx = m.x - P.x, dy = m.y - P.y, d = Math.round(Math.hypot(dx, dy));
  if (d <= 2) { msg(`You rub the ring. The stone burns hot: one is right beside you! ${left}`, 'dim'); return; }
  const dir = COMPASS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  msg(`You rub the ring. The stone pulls to the ${dir}, ${d < 12 ? 'close by' : d < 40 ? `about ${d} paces off` : 'a long way off'}. ${left}`, 'dim');
}
XINV.push((s, i, out, nm) => { if (s.id === 'slayer_ring') out.push({ label: 'Rub', ...nm, fn: rubSlayerRing }); });

// ============================== CONSTRUCTION ==============================
// Saw logs into planks, and build furniture on your own homestead plot east of the village. Every piece built gives
// xp, and the useful ones (a hearth, a workbench, an altar, a portal, a pool) can then be used. Knock a piece down and
// build it again to keep training.
def('saw', 'Saw', ['saw'], 15, { desc: 'For cutting planks to size. You need one to build anything.' });
def('nails', 'Nails', ['nails'], 2, { stack: true, desc: 'Plenty of nails. Building uses them up.' });
def('plank', 'Plank', ['plank', '#c9965a'], 20, { desc: 'A plain wooden plank, sawn from logs.' });
def('oak_plank', 'Oak plank', ['plank', '#a8733a'], 60, { desc: 'A sturdy oak plank.' });
def('maple_plank', 'Maple plank', ['plank', '#d8a860'], 180, { desc: 'A fine maple plank, pale and smooth.' });
RECIPES.push({ id: 'smith_bronze_nails', station: 'anvil', skill: 'smithing', lvl: 1, xp: 12.5, in: [['bronze_bar', 1]], out: ['nails', 15], ticks: 5, verb: 'smith' },
  { id: 'smith_iron_nails', station: 'anvil', skill: 'smithing', lvl: 19, xp: 25, in: [['iron_bar', 1]], out: ['nails', 25], ticks: 5, verb: 'smith' });
// the sawyer's price for each plank
const SAW = [['logs', 'plank', 5], ['oak_logs', 'oak_plank', 15], ['maple_logs', 'maple_plank', 40]];
// each spot on the plot, and what can be built there: id, name, Construction level, xp, materials
const HOUSE = {
  chair: { name: 'Chair space', at: [84, 53], icon: '#b07a40', tiers: [['chair', 'Wooden chair', 1, 40, [['plank', 2], ['nails', 1]]]] },
  stand: { name: 'Nightstand space', at: [82, 55], icon: '#9a6a3a', tiers: [['nightstand', 'Nightstand', 1, 50, [['plank', 3], ['nails', 2]]]] },
  seat: { name: 'Seat space', at: [82, 52], icon: '#c9965a', tiers: [
    ['bench', 'Wooden bench', 1, 60, [['plank', 2], ['nails', 2]]], ['oak_bench', 'Oak bench', 16, 130, [['oak_plank', 2], ['nails', 2]]], ['maple_settle', 'Maple settle', 34, 330, [['maple_plank', 3], ['nails', 3]]]] },
  table: { name: 'Table space', at: [84, 52], icon: '#a8733a', tiers: [
    ['table', 'Wooden table', 6, 90, [['plank', 3], ['nails', 3]]], ['oak_table', 'Oak table', 22, 250, [['oak_plank', 4], ['nails', 4]]], ['maple_table', 'Maple table', 42, 620, [['maple_plank', 6], ['nails', 4]]]] },
  hearth: { name: 'Hearth space', at: [86, 52], icon: '#8b8a94', tiers: [
    ['firepit', 'Firepit', 5, 55, [['logs', 2], ['plank', 1]]], ['stone_hearth', 'Stone hearth', 24, 240, [['oak_plank', 2], ['iron_bar', 2]]], ['iron_range', 'Iron range', 44, 600, [['maple_plank', 2], ['steel_bar', 3]]]] },
  bench: { name: 'Workshop space', at: [82, 54], icon: '#7d5230', tiers: [
    ['workbench', 'Workbench', 12, 120, [['plank', 4], ['nails', 4]]], ['oak_workbench', 'Oak workbench and anvil', 30, 320, [['oak_plank', 4], ['nails', 6], ['iron_bar', 3]]]] },
  pool: { name: 'Pool space', at: [86, 54], icon: '#6aa5e2', tiers: [
    ['pool', 'Restoration pool', 48, 700, [['maple_plank', 3], ['iron_bar', 4], ['mend_draught', 2]]]] },
  larder: { name: 'Larder space', at: [82, 56], icon: '#8a5a2b', tiers: [
    ['larder', 'Wooden larder', 14, 140, [['plank', 5], ['nails', 4]]], ['oak_larder', 'Oak larder', 33, 360, [['oak_plank', 5], ['nails', 5]]], ['maple_larder', 'Maple larder', 52, 800, [['maple_plank', 5], ['nails', 6]]]] },
  altar: { name: 'Altar space', at: [84, 56], icon: '#e8e4d8', tiers: [
    ['oak_altar', 'Oak altar', 25, 280, [['oak_plank', 4], ['nails', 4]]], ['maple_altar', 'Maple altar', 45, 640, [['maple_plank', 4], ['sapphire', 1]]]] },
  portal: { name: 'Portal space', at: [86, 56], icon: '#7fa8ff', tiers: [
    ['portal', 'Portal', 38, 480, [['oak_plank', 6], ['nails', 6], ['weave_rune', 5], ['gale_rune', 25]]], ['grand_portal', 'Grand portal', 58, 1100, [['maple_plank', 4], ['moonsilver_bar', 1], ['weave_rune', 10]]]] },
};
const TIER = {};
for (const k in HOUSE) HOUSE[k].tiers = HOUSE[k].tiers.map(([id, name, l, xp, mats], i) => {
  const t = TIER[id] = { id, name, lvl: l, xp, mats, spot: k, i };
  def('f_' + id, name, ['plank', HOUSE[k].icon], 0, { desc: 'Furniture for your homestead.' });
  RECIPES.push({ id: 'build_' + id, station: 'build_' + k, skill: 'construction', lvl: l, xp, in: mats, out: ['f_' + id, 1], tool: 'saw', btn: 'Build', run: (r, o) => startBuild(o, t) });
  return t;
});
// where the portal goes: the first three from the start, two more with the grand portal
const PORTAL_TO = [['Farmstead', [83, 47], 0], ['Minehead', [57, 25], 0], ["Woodsman's Camp", [19, 47], 0], ['Rune Circle', [39, 15], 1], ['Old Grove', [16, 13], 1]];
const house = () => P.flags.house || (P.flags.house = {});
const built = o => TIER[house()[o.k]] || null;
const USE = { seat: 'Rest', chair: 'Rest', table: null, hearth: 'Cook', bench: 'Craft', pool: 'Drink-from', larder: 'Take-food', altar: 'Pray', portal: 'Enter' };
function openBuild(o) {
  if (!invCount('saw')) { msg('You need a saw to build anything. Builder Moss sells them.'); return; }
  UI.openMake({ t: 'build_' + o.k, x: o.x, y: o.y, obj: o, title: `Build - ${HOUSE[o.k].name}` });
}
function startBuild(o, t) {
  o = o.obj || o;
  if (lvl('construction') < t.lvl) { msg(`You need a Construction level of ${t.lvl} to build that.`); return; }
  if (!invCount('saw')) { msg('You need a saw to build anything.'); return; }
  if (!t.mats.every(([id, n]) => invCount(id) >= n)) { msg('You do not have the materials to build that.'); return; }
  if (house()[o.k] === t.id) { msg(`There is already ${an(t.name.toLowerCase())} here. Remove it first if you want to build it again.`); return; }
  UI.closeModal(); face(P, o.x, o.y); P.action = { kind: 'build', obj: o, t, cd: 4 };
  msg(`You start building ${an(t.name.toLowerCase())}.`, 'dim');
}
XACT.build = a => {
  P.anim = G.tick; if (a.cd % 2 === 0) { Sfx.play('chop'); fx(a.obj.x, a.obj.y, 'wood', 3); }
  if (--a.cd > 0) return;
  P.action = null; const t = a.t;
  if (!t.mats.every(([id, n]) => invCount(id) >= n)) { msg('You have run out of materials.'); return; }
  t.mats.forEach(([id, n]) => removeItem(id, n)); house()[a.obj.k] = t.id;
  addXp('construction', t.xp); Sfx.play('make'); fx(a.obj.x, a.obj.y, 'puff', 14); maybeMote('construction', t.xp);
  msg(`You build ${an(t.name.toLowerCase())}.`, 'dim');
};
function useBuilt(o, opt) {
  const t = built(o); if (!t) { openBuild(o); return; }
  const k = o.k, at = { x: o.x, y: o.y };
  if (k === 'seat' || k === 'chair') { face(P, o.x, o.y); P.action = { kind: 'rest', obj: o, heal: t.i + 1 }; msg('You sit down for a rest.', 'dim'); }
  else if (k === 'hearth') UI.openMake({ t: 'range', ...at });
  else if (k === 'bench') UI.openMake({ t: opt === 'smith' ? 'anvil' : 'workbench', ...at });
  else if (k === 'pool') { P.hp = maxHp(); P.pp = lvl('prayer'); if (P.boost) for (const s in P.boost) if (P.boost[s] < 0) delete P.boost[s]; Sfx.play('chime'); fx(o.x, o.y, 'water', 14); msg('You drink from the pool. You feel completely restored.'); UI.dirty = true; }
  else if (k === 'larder') {
    const wait = (P.flags.larderAt || 0) - Date.now();
    if (wait > 0) { msg(`The larder is bare. It will be stocked again in about ${Math.ceil(wait / 60000)} minute(s).`); return; }
    const food = ['bread', 'cooked_trout', 'cooked_lobster'][t.i];
    if (invFree() < 3) { msg('You need three free spaces to take the food.'); return; }
    giveItem(food, 3); P.flags.larderAt = Date.now() + 10 * 60000; Sfx.play('get'); msg(`You take three ${ITEMS[food].name.toLowerCase()} from the larder. It restocks every ten minutes.`);
  }
  else if (k === 'altar') {
    if (opt === 'offer') { P.action = { kind: 'offer', obj: o, cd: 1, mult: t.i ? 3 : 2.5 }; return; }
    prayAt(o);
  }
  else if (k === 'portal') {
    if (opt != null && typeof opt === 'number') { const [name, to] = PORTAL_TO[opt]; clearActivity(); for (const m of G.mobs) m.target = false; teleport(to[0], to[1]); Sfx.play('zap'); fx(to[0], to[1], 'level', 20, '#7fa8ff'); msg(`You step through the portal and arrive at the ${name}.`, 'dim'); return; }
    msg('Hold your finger on the portal to choose where it takes you.');
  }
}
XACT.rest = a => {
  P.anim = G.tick; if (G.tick % 2) return;
  if (P.hp >= maxHp()) { msg('You feel well rested.', 'dim'); P.action = null; return; }
  P.hp = Math.min(maxHp(), P.hp + a.heal); UI.dirty = true;
};
XOBJ.hotspot = {
  name: o => { const t = built(o); return t ? t.name : HOUSE[o.k].name; },
  verb: o => { const t = built(o); return !t ? 'Build' : USE[o.k] || 'Build'; },
  desc: o => { const t = built(o); return t ? `Your ${t.name.toLowerCase()}. Hold your finger on it to knock it down or build something else.` : `An empty ${HOUSE[o.k].name.toLowerCase()} on your plot. Build something here with planks, nails and a saw.`; },
  use: (o, g) => { if (g.opt === 'build' || !built(o) || (!USE[o.k] && g.opt == null)) openBuild(o); else if (g.opt === 'remove') removeBuilt(o); else useBuilt(o, g.opt); },
  more: (o, out, name) => {
    const t = built(o); if (!t) return;
    const go = opt => () => setGoal({ kind: 'obj', obj: o, opt });
    if (o.k === 'portal') PORTAL_TO.forEach(([n, , need], i) => { if (t.i >= need) out.push({ label: 'Teleport-to', name: n, col: '#6fe0e8', fn: go(i) }); });
    if (o.k === 'altar' && (invCount('bones') || invCount('big_bones'))) out.push({ label: 'Offer-bones', name, col: '#6fe0e8', fn: go('offer') });
    if (o.k === 'bench' && t.i) out.push({ label: 'Smith', name, col: '#6fe0e8', fn: go('smith') });
    if (USE[o.k]) out.push({ label: 'Build', name, col: '#6fe0e8', fn: go('build') });
    out.push({ label: 'Remove', name, col: '#6fe0e8', fn: go('remove') });
  },
};
function removeBuilt(o) {
  const t = built(o); if (!t) return;
  delete house()[o.k]; Sfx.play('thud'); fx(o.x, o.y, 'puff', 12); msg(`You knock down the ${t.name.toLowerCase()}.`, 'dim'); UI.dirty = true;
}
function sawLogs() {
  const N = 'Builder Moss'; let made = 0, cost = 0;
  for (const [log, plank, fee] of SAW) {
    const n = Math.min(invCount(log), Math.floor((invCount('coins') - cost) / fee)); if (n <= 0) continue;
    removeItem(log, n); giveItem(plank, n); made += n; cost += n * fee;
  }
  if (!made) { UI.talk(N, [SAW.some(([log]) => invCount(log)) ? 'You are short of coins. It is 5 a plank for plain logs, 15 for oak and 40 for maple.' : 'Bring me logs and I will saw them into planks: plain, oak or maple. 5, 15 or 40 coins a plank.']); return; }
  removeItem('coins', cost); Sfx.play('coin');
  msg(`Moss saws your logs into ${made} plank${made > 1 ? 's' : ''} for ${cost} coins.`, 'quest');
}

// ============================== shops, teachers and the hooks ==============================
SHOPS.runes2 = { name: "Corvin's Stones", stock: ['rune_essence', 'bronze_pickaxe'] };
SHOPS.hunter = { name: "Brack's Hunting Supplies", stock: ['snare'] }; // (island: practice snares only)
SHOPS.builder = { name: "Moss's Timber Yard", stock: ['saw', 'nails', 'plank'] }; // (the island sells timber to learn with; mainland shops will not)
SHOPS.general.stock.push('saw', 'snare');

LESSONS.push(
  ['runecraft', 'runewright', 'Rune Circle, west of the mine', 'Mine some rune essence, then bind it into gale runes at the gale altar.'],
  ['hunter', 'huntsman', "Hunter's lean-to, West Woods", 'Catch something in a snare.'],
  ['slayer', 'slayer', 'Practice Yard, west of the village', 'Get a slayer task from Vey, then kill a monster on it.'],
  ['construction', 'builder', 'The building yard, east of the village', 'Saw a crafting bench, set it down in the yard, then make a piece of furniture at it and place it.'],
);
TEACH.runecraft = [['Every rune there is gets made at an altar like this one. First you need rune essence: tap one of the pale rocks in the middle of the circle and pick Mine. Any pickaxe will do.',
  'Then take your essence to the gale altar and pick Bind. Every piece of essence you carry turns into a gale rune at once. Bring me one to look at.',
  'Gale is the only altar on the island. Spirit, tide, stone, ember, storm and weave each have their own altar at the Rune Stones out on the mainland, the harder ones needing more skill.',
  'As you get better, each essence makes two runes, then three. Gale Spark wants a spirit rune too, mind: Magus Ilse sells those, until you can bind your own.'], []];
TEACH.hunter = [['Snares catch rabbits, and grouse once you know what you are doing. Stand on open grass, tap the snare in your pack and pick Lay. Not in the village: nothing wild wanders in there.',
  'Then step back and wait. When something blunders in, the snare shakes and says what it caught. Tap it and pick Check to take your catch and your snare back.',
  'Stay close while you wait. Walk off too far and you gather your traps up as you go.',
  'At level 20 come box traps, for foxes, then badgers, and one day the cinder salamanders. The better you get, the more traps you can watch at once.',
  'Rabbit cooks on a range like any meat. Fox and badger fur go to the leatherworking bench at the tannery, for hats and vests. Take this snare.'], [['snare', 1]]];
TEACH.slayer = [['I hand out tasks: kill so many of one kind of beast. Do it, and you learn where every creature is weakest. That is Slayer.',
  'Tap me and pick Get-task. Your first will be rats: there are some in the practice pit right beside me. Kill one on your task and you have learned the trade.',
  'Only kills on your task count. Your Quests tab keeps count of how many are left. Finish a task and you earn points: tap me and pick Rewards to spend them.',
  'Some things on the mainland, like gloom crawlers, cannot be hurt at all until you have the Slayer level to know how.',
  'Come back for a new task whenever you finish one. Every tenth task earns extra points.'], []];
TEACH.construction = [['This is my building yard. Every builder starts the same way: with a crafting bench of their own.',
  'Tap my sawhorse, pick Saw and choose Crafting bench. Three planks and two nails. Then tap an empty spot on the paving and pick Place to set it down.',
  'Tap your bench and pick Make-furniture: a bench, a chair or a nightstand. Place that too. Tap any piece to Turn it or Pick-up and move it.',
  'Planks you saw from logs at the sawhorse, nails you hammer from a bronze bar at the anvil. I sell a few here to practise with; out on the mainland nobody will. Take these planks and nails: enough for your bench and a chair. The saw works straight from your bag.'], [['saw', 1], ['plank', 5], ['nails', 3]]];
Object.assign(NPCS, {
  runewright: { name: 'Runewright Corvin', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'Tiny glowing signs are tattooed up both his arms.',
    act: [() => teach('runewright'), () => UI.openShop('runes2'), () => UI.talk('Runewright Corvin', ['Essence from the rocks, a moment at the altar, and there you are: runes. The ancients made it look hard on purpose.', 'If you cannot be bothered to mine, I sell essence. Not cheaply.', 'Those standing stones are older than the village. Nobody remembers who raised them, only that the essence grows best inside the ring.', 'My workbench there charges staves with runes. That comes later, once you have runes to spare.'])] },
  huntsman: { name: 'Huntsman Brack', opts: ['Learn', 'Trade', 'Talk-to'], desc: 'He moves so quietly you hardly notice him standing there.',
    act: [() => teach('huntsman'), () => UI.openShop('hunter'), () => UI.talk('Huntsman Brack', ['What walks into a trap depends on the trap and on you. A snare takes rabbits for a beginner; grouse come to it once you know how to set it.', 'Never lay a trap and walk off too far. You will come back to an empty patch of grass.', 'Here I only sell snares. Box traps can wait until you are good enough to use one.', 'Keep the bones from your catch. Bury them, or offer them at the chapel altar.'])] },
  slayer: { name: 'Slayer Master Vey', opts: ['Get-task', 'Rewards', 'Learn', 'Talk-to'], desc: 'A scar runs from her eyebrow to her jaw. She does not seem to mind it.',
    act: [() => getTask(), () => slayShop(), () => teach('slayer'), () => UI.talk('Slayer Master Vey', [task() ? `You are on ${TASK_BY[task().id].name}: ${task().left} left.` : 'You have no task. Tap me and pick Get-task.', `You have ${slayPts()} slayer points, and ${P.flags.slayN || 0} tasks done. Every tenth task earns extra.`,
      'The tougher you are in a fight, the tougher the beasts I send you after. Goblins, then wolves and spiders, then worse.', 'A slayer helmet helps you hit your task monsters harder. I have none to give: Slayer Master Brask in Port Varrow hands them out, once you have the Slayer for one.', 'Points buy you a fresh task, if you cannot face the one you have.'])] },
  builder: { name: 'Builder Moss', opts: ['Learn', 'Trade', 'Saw-logs', 'Talk-to'], desc: 'Sawdust in his hair, a pencil behind his ear.',
    act: [() => teach('builder'), () => UI.openShop('builder'), () => sawLogs(), () => UI.talk('Builder Moss', ['Saw your own planks at the sawhorse, or bring me the logs and I will do it for a few coins.', 'Nails you hammer out at the anvil, fifteen from one bronze bar. A builder who cannot make their own nails is not much of a builder.', 'At your crafting bench you can make bookcases, beds, chests, curtains, rugs and more. Oak and maple ones need more skill.', 'On the mainland there is far more to build: whole houses one day.', 'Sit on a bench or chair you made and you get your breath back a little.'])] },
});
Object.assign(OBJ_NAME, { lumber: 'Stack of planks', sawhorse: 'Sawhorse' });
Object.assign(OBJ_DESC, { lumber: 'Planks stacked to dry, ready for building.', sawhorse: 'A trestle for sawing planks on.' });

// the Quests tab's Ongoing tasks show your slayer task, and the Skills tab explains the new skills
{
  const tips = UI.skillTips;
  ONGOING.push(() => { const t = task(); return { on: !!t, title: 'Slayer task', small: `${slayPts()} points`, text: t ? `Kill ${t.left} more ${TASK_BY[t.id].name} (of ${t.n}).` : 'No task. Get one from Slayer Master Vey at the Practice Yard.' }; });
  UI.skillTips = function (s) {
    const L = lvl(s), nx = UI.nx(L);
    switch (s) {
      case 'runecraft': return 'Mine rune essence at the Rune Circle, west of the mine, and bind it at a runic altar to make runes. With more skill, each essence makes more than one rune. ' + nx([...Object.values(RC).map(r => [r.lvl, r.name + ' runes']), ...Object.values(RC).flatMap(r => [1, 2].map(m => [r.step * m, `${m + 1} ${r.name.toLowerCase()} runes per essence`]))]);
      case 'hunter': return `Lay snares and box traps on open grass outside the village, wait, then check them. You can look after ${maxTraps()} trap${maxTraps() > 1 ? 's' : ''} at once. ` + nx([...Object.values(PREY).map(p => [p.lvl, plural(p.name.toLowerCase())]), [20, 'box traps, and a second trap'], [40, 'a third trap'], [60, 'a fourth trap'], [80, 'a fifth trap']]);
      case 'slayer': return 'Get a task from Slayer Master Vey at the Practice Yard, and kill the monsters she names for Slayer xp and points. ' + nx([[1, 'Rats, cows and goblins: Vey\'s first tasks'], ...TASKS.filter(t => t.slayer).map(t => [t.slayer, t.name[0].toUpperCase() + t.name.slice(1)])]);
      case 'construction': return 'Saw a crafting bench at the sawhorse in the building yard east of the village, set it down, then make furniture at it and place it where you like. Planks come from your own logs, nails from bronze bars at the anvil. Bookcases, beds, chests, curtains, tool racks and more come in plain wood, oak and maple. ' + nx([...Object.values(TIER).map(t => [t.lvl, t.name.toLowerCase()]), ...RECIPES.filter(r => r.station === 'craftbench').map(r => [r.lvl, ITEMS[r.out[0]].name.toLowerCase()])]);
    }
    return tips.call(this, s);
  };
}

// ============================== the building yard: make it, then place it where you like ==============================
// Builder Moss's yard on the island (the paving east of the village). You saw a crafting bench together at the
// sawhorse, set it down anywhere on the paving, make furniture at it, and set each piece down wherever you like:
// turn it, pick it up again, move it. Everything is made from other skills' work: planks from logs (Woodcutting,
// sawn at the sawhorse or by Moss), nails from bronze bars (Mining, Smithing). What stands in the yard is kept in
// your save (P.flags.yard) and stands in the world as objects of type 'yardpiece'.
const YARD = { x0: 81, y0: 51, x1: 85, y1: 56 };
const inYard = (x, y) => World.land === 'island' && x >= YARD.x0 && x <= YARD.x1 && y >= YARD.y0 && y <= YARD.y1;
def('craft_bench', 'Crafting bench', ['plank', '#7d5230'], 0, { desc: 'A crafting bench, ready to set down in the building yard. Furniture is made at it.' });
// what can stand in the yard: the item it is carried as, and what you do with it once it is down
const PIECES = { craft_bench: { verb: 'Make-furniture' }, f_bench: { verb: 'Rest', heal: 1 }, f_chair: { verb: 'Rest', heal: 1 }, f_nightstand: { verb: null } };
RECIPES.push(
  { id: 'saw_plank', station: 'sawhorse', skill: 'construction', lvl: 1, xp: 8, in: [['logs', 1]], out: ['plank', 1], tool: 'saw', ticks: 3, verb: 'saw' },
  { id: 'saw_oak_plank', station: 'sawhorse', skill: 'construction', lvl: 15, xp: 16, in: [['oak_logs', 1]], out: ['oak_plank', 1], tool: 'saw', ticks: 3, verb: 'saw' },
  { id: 'make_craft_bench', station: 'sawhorse', skill: 'construction', lvl: 1, xp: 30, in: [['plank', 3], ['nails', 2]], out: ['craft_bench', 1], tool: 'saw', ticks: 5, verb: 'build' });
for (const id of ['bench', 'chair', 'nightstand']) { const t = TIER[id]; RECIPES.push({ id: 'furn_' + id, station: 'craftbench', skill: 'construction', lvl: t.lvl, xp: t.xp, in: t.mats, out: ['f_' + id, 1], tool: 'saw', ticks: 5, verb: 'build' }); }
// the lesson is done once a piece of furniture you made stands in the yard (not for sawing, or for the bench itself)
// (set down during the lesson: furniture already standing from before does not count)
LESSON_GATE.construction = () => !!P.flags.placedPiece;
// any sawhorse will do for sawing planks; Moss's, by the yard, is where the crafting bench is put together
XOBJ.sawhorse = {
  name: () => 'Sawhorse', verb: () => 'Saw', desc: () => 'A trestle for sawing on: planks from logs, and a crafting bench from planks and nails.',
  use: o => { if (!invCount('saw')) { msg('You need a saw. Builder Moss sells them.'); return; } UI.openMake({ t: 'sawhorse', x: o.x, y: o.y, obj: o, title: 'Sawhorse - what will you saw?' }); },
};
const yard = () => P.flags.yard || (P.flags.yard = []);
function placePiece(p) { const o = { x: p.x, y: p.y, t: 'yardpiece', k: p.id, p }; World.objs[World.idx(p.x, p.y)] = o; G.yard.push(o); return o; }
function liftPiece(o) { if (World.obj(o.x, o.y) === o) World.objs[World.idx(o.x, o.y)] = null; G.yard.splice(G.yard.indexOf(o), 1); yard().splice(yard().indexOf(o.p), 1); }
const yardFree = (x, y) => inYard(x, y) && !World.obj(x, y) && !(P.x === x && P.y === y) && !G.npcs.some(n => n.x === x && n.y === y) && !G.ground.some(g => g.x === x && g.y === y);
function yardTick() {
  if (G.yard) return;
  G.yard = [];
  if (World.land !== 'island') return; // the yard is on the island: what stands there stays in your save for when you are back
  // the old marked squares (before build 147): whatever stood on them stays where it was
  const OLD = { seat: ['f_bench', 'bench'], chair: ['f_chair', 'chair'], stand: ['f_nightstand', 'nightstand'] }, h = P.flags.house;
  if (h) for (const k in OLD) if (h[k] === OLD[k][1]) { const [x, y] = HOUSE[k].at; yard().push({ id: OLD[k][0], x, y, r: 0 }); delete h[k]; }
  for (const p of [...yard()]) { if (World.obj(p.x, p.y)) { yard().splice(yard().indexOf(p), 1); giveItem(p.id); } else placePiece(p); }
}
XTICK.push(yardTick);
function setDown(id, x, y) {
  if (!invCount(id)) return;
  if (!yardFree(x, y)) { msg('Something is in the way there. Pick an empty spot on the paving.'); return; }
  if (id === 'craft_bench' && yard().some(p => p.id === 'craft_bench')) { msg('You already have a crafting bench in the yard. One is plenty.'); return; }
  removeItem(id, 1); face(P, x, y); P.anim = G.tick;
  const r = ((Math.round(Math.atan2(P.x - x, P.y - y) / (Math.PI / 2)) % 4) + 4) % 4; // facing you as you put it down
  const p = { id, x, y, r }; yard().push(p); placePiece(p); if (id !== 'craft_bench') P.flags.placedPiece = 1;
  Sfx.play('thud'); fx(x, y, 'puff', 8); UI.dirty = true;
  msg(`You set down the ${ITEMS[id].name.toLowerCase()}.${id === 'craft_bench' ? ' Now make some furniture at it.' : ''}`, 'dim');
  if (P.lessons.construction === 1 && LESSON_GATE.construction()) lessonDone('construction');
}
// a spot on the paving, to walk up to and set something down on
XOBJ.yardspot = { name: () => 'Building yard', verb: () => null, desc: () => '', use: (o, g) => setDown(g.place, o.x, o.y) };
function yardOptions(tx, ty, out) {
  if (!inYard(tx, ty) || World.obj(tx, ty)) return;
  const held = Object.keys(PIECES).filter(id => invCount(id));
  for (const id of held) out.push({ label: 'Place', name: ITEMS[id].name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: { x: tx, y: ty, t: 'yardspot' }, place: id }) });
  if (!held.length && !yard().some(p => p.id === 'craft_bench')) out.push({ label: 'Help', name: 'Building yard', col: '#6fe0e8', fn: () => msg('First saw a crafting bench together at the sawhorse by Builder Moss (3 planks, 2 nails and a saw). Then set it down here, wherever you like.') });
}
XINV.push((s, i, o, nm) => {
  if (!PIECES[s.id]) return;
  o.push({ label: 'Place', ...nm, fn: () => {
    if (!inYard(P.x, P.y) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inYard(P.x + a, P.y + b))) { msg('Furniture goes in the building yard, the paving east of the village. Tap an empty spot there to set it down.'); return; }
    const spot = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [P.x + a, P.y + b]).find(([x, y]) => yardFree(x, y));
    if (!spot) { msg('There is no room right beside you. Tap an empty spot on the paving instead.'); return; }
    setDown(s.id, spot[0], spot[1]);
  } });
});
XOBJ.yardpiece = {
  name: o => ITEMS[o.k].name, verb: o => PIECES[o.k].verb,
  desc: o => o.k === 'craft_bench' ? 'Your crafting bench. Make furniture here, then set it down wherever you like.' : `Your ${ITEMS[o.k].name.toLowerCase()}. You can turn it, or pick it up and put it somewhere else.`,
  use: (o, g) => {
    if (g.opt === 'turn') { o.p.r = (o.p.r + 1) % 4; Sfx.play('thud'); msg(`You turn the ${ITEMS[o.k].name.toLowerCase()}.`, 'dim'); return; }
    if (g.opt === 'lift') {
      if (!canHold(o.k)) { msg('Your inventory is too full to pick that up.'); return; }
      liftPiece(o); giveItem(o.k); Sfx.play('get'); fx(o.x, o.y, 'puff', 6); msg(`You pick up the ${ITEMS[o.k].name.toLowerCase()}.`, 'dim'); UI.dirty = true; return;
    }
    if (o.k === 'craft_bench') { if (!invCount('saw')) { msg('You need a saw to make furniture.'); return; } UI.openMake({ t: 'craftbench', x: o.x, y: o.y, obj: o, title: 'Crafting bench - make furniture' }); return; }
    if (PIECES[o.k].heal) { face(P, o.x, o.y); P.action = { kind: 'rest', obj: o, heal: PIECES[o.k].heal }; msg('You sit down for a rest.', 'dim'); }
  },
  more: (o, out, name) => {
    const go = opt => () => setGoal({ kind: 'obj', obj: o, opt });
    out.push({ label: 'Turn', name, col: '#6fe0e8', fn: go('turn') }, { label: 'Pick-up', name, col: '#6fe0e8', fn: go('lift') });
  },
};
