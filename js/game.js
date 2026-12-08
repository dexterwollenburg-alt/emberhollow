'use strict';
// Emberhollow - game rules: the player, ticks, skilling, combat, items, NPCs and quests.
const G = { tick: 0, mobs: [], npcs: [], ground: [], splats: [], depleted: [], fires: [], shots: [], motes: [], spots: [], lastTick: 0, fast: false };
let P = null;
// hooks for the later skills (skills2.js): their objects, actions, per-tick upkeep, kills, item options and attack rules
const XOBJ = {}, XACT = {}, XTICK = [], XKILL = [], XINV = [], XATK = [], XMULT = [];
const xMult = m => XMULT.reduce((a, f) => a * f(m), 1);
const SPAWN = World.SPAWN; // where you start, and wake up after a knock-out (each land has its own)

// ---------- sound ----------
const Sfx = {
  on: true, ctx: null, master: null,
  vol: (() => { try { const v = localStorage.getItem('emberhollow-sfxvol'); return v == null ? 1 : Math.max(0, Math.min(1, +v || 0)); } catch (e) { return 1; } })(),
  // every sound goes through one gain node, so the volume slider turns them all up or down together
  out() { const c = this.ctx; if (!this.master || this.master.context !== c) { this.master = c.createGain(); this.master.connect(c.destination); } this.master.gain.value = this.vol; return this.master; },
  setVol(v) { this.vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('emberhollow-sfxvol', this.vol); } catch (e) {} if (this.master) this.master.gain.value = this.vol; },
  tone(f, d, type, vol, at) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (at || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(this.out()); o.start(t); o.stop(t + d);
  },
  // a burst of hiss through a filter that slides from f0 to f1 (whooshes, crackles, rumbles)
  noise(d, vol, f0, f1, at) {
    const c = this.ctx, t = c.currentTime + (at || 0), n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.04, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(this.out()); s.start(t); s.stop(t + d);
  },
  play(n) {
    if (!this.on || (typeof G !== 'undefined' && G.fast)) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const T = (f, d, ty, v, at) => this.tone(f, d, ty, v, at);
      if (n === 'chop') { T(150, .07, 'square', .05); T(90, .09, 'triangle', .06, .02); }
      else if (n === 'mine') { T(880, .04, 'triangle', .06); T(620, .06, 'square', .025, .03); }
      else if (n === 'fish') { T(520, .05, 'sine', .05); T(700, .07, 'sine', .04, .06); }
      else if (n === 'get') T(660, .06, 'triangle', .05);
      else if (n === 'hit') { T(130, .1, 'sawtooth', .06); T(80, .12, 'square', .04, .02); }
      else if (n === 'miss') T(300, .05, 'sine', .04);
      else if (n === 'roll') this.noise(.24, .05, 1800, 450);
      else if (n === 'windup') { T(150, .6, 'sawtooth', .022); T(210, .45, 'sawtooth', .018, .4); }
      else if (n === 'slam') { this.noise(.4, .1, 320, 55); T(58, .3, 'triangle', .09); }
      else if (n === 'hurt') T(200, .12, 'sawtooth', .05);
      else if (n === 'eat') { T(400, .05, 'square', .04); T(330, .05, 'square', .04, .08); T(280, .06, 'square', .04, .16); }
      else if (n === 'make') { T(440, .05, 'triangle', .05); T(550, .07, 'triangle', .05, .07); }
      else if (n === 'coin') { T(1200, .05, 'square', .03); T(1600, .08, 'square', .03, .05); }
      else if (n === 'equip') T(240, .06, 'square', .04);
      else if (n === 'death') [400, 320, 250, 180].forEach((f, i) => T(f, .2, 'sawtooth', .05, i * .15));
      else if (n === 'level') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T(f, .18, 'square', .05, i * .11));
      // start-up cards
      else if (n === 'clang') { T(1320, .5, 'triangle', .05); T(1980, .35, 'sine', .03); T(2640, .2, 'sine', .015); T(160, .08, 'square', .05); this.noise(.06, .08, 3000, 3000); }
      else if (n === 'swoosh') this.noise(.32, .07, 400, 3000);
      else if (n === 'stamp') { T(85, .14, 'square', .06); this.noise(.06, .06, 900, 300); }
      else if (n === 'zap') { this.noise(.45, .12, 5000, 600); T(1800, .25, 'sawtooth', .03); T(60, .4, 'sine', .14); }
      else if (n === 'crackle') this.noise(.03, .05, 4000, 4000);
      else if (n === 'thud') { T(70, .18, 'sine', .14); this.noise(.08, .05, 300, 120); }
      else if (n === 'rumble') this.noise(1.4, .06, 120, 80);
      else if (n === 'whoosh') this.noise(.5, .05, 2500, 300);
      else if (n === 'flame') this.noise(.6, .05, 700, 1800);
      else if (n === 'chime') [1047, 1319, 1568].forEach((f, i) => T(f, .7, 'sine', .035, i * .07));
      else if (n === 'fanfare') [392, 523, 659, 784, 1047].forEach((f, i) => { T(f, i === 4 ? .6 : .16, 'triangle', .05, i * .1); T(f / 2, i === 4 ? .6 : .16, 'square', .015, i * .1); });
      else if (n === 'blip') T(880, .05, 'square', .03);
    } catch (e) { /* sound is optional */ }
  },
};

// ---------- player basics ----------
function newPlayer() {
  const xp = {}; SKILLS.forEach(s => xp[s.id] = 0); xp.hitpoints = XP_TABLE[10];
  const p = { x: SPAWN[0], y: SPAWN[1], trail: [[SPAWN[0], SPAWN[1]]], path: [], goal: null, action: null, hp: 10, xp,
    inv: new Array(INV_SIZE).fill(null), bank: [], equip: {}, style: 'accurate', atkCd: 0, eatAt: 0, quests: {}, flags: {}, dir: 2, anim: -9, lastHit: -99, swing: 0,
    pp: 1, prayers: [], ammo: 0, stunUntil: 0, buryAt: 0, lessons: {}, farm: {}, boost: {}, spell: null, land: 'island' };
  p.inv[0] = { id: 'bronze_axe', n: 1 }; p.inv[1] = { id: 'bronze_pickaxe', n: 1 }; p.inv[2] = { id: 'bronze_dagger', n: 1 }; p.inv[3] = { id: 'coins', n: 25 };
  p.inv[4] = { id: 'tinderbox', n: 1 }; p.inv[5] = { id: 'knife', n: 1 };
  return p;
}
// your real level, from xp alone
const baseLvl = s => levelForXp(P.xp[s]);
// the level you work at: potions and the stars can lift a skill for a while (combat skills are lifted in the fight sums instead)
const NO_LIFT = new Set(['attack', 'strength', 'defence', 'ranged', 'magic', 'prayer', 'hitpoints']);
const lvl = s => baseLvl(s) + (!NO_LIFT.has(s) && P.boost && P.boost[s] > 0 ? P.boost[s] : 0);
const maxHp = () => lvl('hitpoints');
// combat level: toughness, plus whichever is better of fighting up close or with a bow
const combatLevel = () => Math.floor(.25 * (lvl('defence') + lvl('hitpoints') + Math.floor(lvl('prayer') / 2)) + .325 * Math.max(lvl('attack') + lvl('strength'), Math.floor(lvl('ranged') * 1.5), Math.floor(lvl('magic') * 1.5)));
const totalLevel = () => SKILLS.reduce((a, s) => a + baseLvl(s.id), 0);
const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
// one of something, said right: a pair of gloves, some arrow shafts, an axe
const aOne = w => /(gloves|boots|chaps|shears|trousers)$/i.test(w) ? 'a pair of ' + w : /s$/i.test(w) ? 'some ' + w : an(w);
function fx(x, y, kind, n, col) { if (!G.fast && typeof Render !== 'undefined') Render.burst(x, y, kind, n, col); }
function msg(text, cls) { if (!G.fast) UI.log(text, cls); }

// a lesson that is done by something other than earning xp in its skill says so here (skill -> test)
const LESSON_GATE = {};
// (said after the line about what you just did, not before it)
const lessonLater = skill => setTimeout(() => { if (lessonReady(skill)) lessonDone(skill); }, 0);
const lessonReady = skill => P.lessons[skill] === 1 && (!LESSON_GATE[skill] || LESSON_GATE[skill]());
function addXp(skill, amt) {
  if (onIsland(P.x, P.y)) {
    if (lessonReady(skill)) lessonLater(skill);
    if (amt > 0 && !G.fast && !G.islandNote) { G.islandNote = 1; msg('Nothing done on Tutorial Island counts towards your levels. The islands only teach: your levels start on the mainland.', 'dim'); }
    if (amt > 0 && !G.fast) UI.xpDrop(skill, amt * XP_RATE, true); // a practice drop: what it would be worth on the mainland, not added
    return;
  }
  const before = baseLvl(skill);
  amt *= XP_RATE;
  P.xp[skill] = Math.min(2e8, P.xp[skill] + amt);
  const after = baseLvl(skill);
  if (!G.fast) UI.xpDrop(skill, amt);
  if (lessonReady(skill)) lessonLater(skill);
  if (after > before) {
    if (skill === 'hitpoints') P.hp += after - before;
    msg(`Congratulations! Your ${SKILL_NAME[skill]} level is now ${after}.`, 'lvl');
    if (!G.fast) { UI.toast(skill, after); Sfx.play('level'); fx(P.x, P.y, 'level', 30); }
  }
  UI.dirty = true;
}

// ---------- inventory ----------
function invCount(id) { let n = 0; for (const s of P.inv) if (s && s.id === id) n += s.n; return n; }
function invFree() { let n = 0; for (const s of P.inv) if (!s) n++; return n; }
function canHold(id) { return invFree() > 0 || (ITEMS[id].stack && invCount(id) > 0); }
function addItem(id, n = 1) {
  let added = 0;
  if (ITEMS[id].stack) {
    const s = P.inv.find(s => s && s.id === id);
    if (s) { s.n += n; added = n; } else { const i = P.inv.indexOf(null); if (i >= 0) { P.inv[i] = { id, n }; added = n; } }
  } else for (; added < n; added++) { const i = P.inv.indexOf(null); if (i < 0) break; P.inv[i] = { id, n: 1 }; }
  UI.dirty = true; if (added && typeof qEvent === 'function') qEvent('get', id); return added;
}
function giveItem(id, n = 1) {
  const a = addItem(id, n);
  if (a < n) { dropGround(id, n - a, P.x, P.y); { const nm = ITEMS[id].name.toLowerCase(); msg(`You have no room, so the ${nm} ${nm.endsWith('s') ? 'fall' : 'falls'} to the ground.`); } }
}
function removeItem(id, n = 1) {
  for (let i = 0; i < INV_SIZE && n > 0; i++) { const s = P.inv[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) P.inv[i] = null; } }
  UI.dirty = true; return n === 0;
}
function dropGround(id, n, x, y) {
  const g = ITEMS[id].stack && G.ground.find(g => g.id === id && g.x === x && g.y === y);
  if (g) { g.n += n; g.until = G.tick + 300; } else G.ground.push({ id, n, x, y, until: G.tick + 300 });
}
function bonuses() { const b = { atk: 0, str: 0, def: 0, rng: 0, rstr: 0, mag: 0 }; for (const k in P.equip) { const e = ITEMS[P.equip[k]].equip; for (const s in b) b[s] += e[s] || 0; } return b; }
function equipItem(i) {
  const s = P.inv[i], e = ITEMS[s.id].equip;
  for (const k in (e.req || {})) if (lvl(k) < e.req[k]) { msg(`You need ${SKILL_NAME[k]} level ${e.req[k]} to use that.`); return; }
  // arrows go into the ammo slot as a whole stack
  if (e.slot === 'ammo') {
    if (P.equip.ammo === s.id) P.ammo += s.n; else { const old = P.equip.ammo, on = P.ammo; P.equip.ammo = s.id; P.ammo = s.n; P.inv[i] = null; if (old) addItem(old, on); UI.dirty = true; Sfx.play('equip'); return; }
    P.inv[i] = null; UI.dirty = true; Sfx.play('equip'); return;
  }
  // two hands: a greatsword takes the shield off, and a shield takes a two-handed weapon off
  const two = id => id && ITEMS[id].equip.two;
  if (e.slot === 'weapon' && e.two && P.equip.shield) {
    if (P.equip.weapon && invFree() < 1) { msg('You need a free space in your inventory to take your shield off.'); return; }
    const sh = P.equip.shield; delete P.equip.shield; if (P.equip.weapon) addItem(sh, 1); else { P.equip.weapon = s.id; P.inv[i] = { id: sh, n: 1 }; UI.dirty = true; Sfx.play('equip'); firstStep('wield'); qEvent('wear', s.id); return; }
  }
  if (e.slot === 'shield' && two(P.equip.weapon)) {
    const w = P.equip.weapon; delete P.equip.weapon; P.equip.shield = s.id; P.inv[i] = { id: w, n: 1 }; UI.dirty = true; Sfx.play('equip'); qEvent('wear', s.id); return;
  }
  const old = P.equip[e.slot]; P.equip[e.slot] = s.id; P.inv[i] = old ? { id: old, n: 1 } : null;
  UI.dirty = true; Sfx.play('equip'); if (e.slot === 'weapon') firstStep('wield'); qEvent('wear', s.id);
}
function unequip(slot) {
  const id = P.equip[slot]; if (!id) return;
  if (!canHold(id)) { msg('You have no room in your inventory.'); return; }
  delete P.equip[slot]; addItem(id, slot === 'ammo' ? P.ammo : 1); if (slot === 'ammo') P.ammo = 0; Sfx.play('equip');
}
// what you shoot with: the bow or crossbow in your hand, or (hands empty) the darts, javelins or knives in your ammo slot
const weaponBow = () => { const w = P.equip.weapon && ITEMS[P.equip.weapon]; if (w) return w.bow; const a = P.equip.ammo && ITEMS[P.equip.ammo]; return a && a.throw ? a.throw : undefined; };
function eat(i) {
  const s = P.inv[i], it = ITEMS[s.id];
  if (G.tick < P.eatAt) return;
  P.inv[i] = null; P.hp = Math.min(maxHp(), P.hp + it.heal); P.eatAt = G.tick + 3; P.atkCd = Math.max(P.atkCd, 3);
  msg(`You eat the ${it.name.toLowerCase()}. It heals some health.`); Sfx.play('eat'); UI.dirty = true; firstStep('eat'); qEvent('eat', s.id); if (s.id === 'berries') lessonStep('foraging', 'eat');
}
function playerLook() {
  const c = s => P.equip[s] && ITEMS[P.equip[s]].col;
  const L = { skin: '#e3b58c', hair: '#6b4423', shirt: c('body') || '#3f6fb5', pants: c('legs') || '#5a4630' };
  if (c('head')) { if (ITEMS[P.equip.head].hat) L.hat = c('head'); else L.helm = c('head'); } if (c('feet')) L.boots = Art.shade(c('feet'), -.3);
  if (weaponBow() && P.equip.weapon) { L.bow = c('weapon'); L.bowLong = weaponBow().long; } else if (P.equip.weapon && ITEMS[P.equip.weapon].staff) L.staff = c('weapon'); else if (P.equip.weapon) L.weapon = c('weapon') || '#cfd5dd';
  if (c('shield')) L.shield = c('shield');
  for (const s of ['cape', 'neck']) if (P.equip[s] && ITEMS[P.equip[s]].sash) L.sash = ITEMS[P.equip[s]].sash;
  return L;
}

// ---------- bank and shops ----------
function deposit(i, q) {
  const s = P.inv[i]; if (!s) return;
  const id = s.id, n = Math.min(q, invCount(id));
  if (ITEMS[id].stack || n > 1) removeItem(id, n); else P.inv[i] = null;
  const b = P.bank.find(b => b.id === id); if (b) b.n += n; else P.bank.push({ id, n });
  UI.dirty = true; firstStep('bank');
}
function depositAll() { for (let i = 0; i < INV_SIZE; i++) if (P.inv[i]) deposit(i, 1e9); }
// everything you are wearing and wielding goes into the bank (arrows as the whole stack in the ammo slot)
function depositWorn() {
  const slots = Object.keys(P.equip).filter(k => P.equip[k]);
  if (!slots.length) { msg('You are not wearing anything to deposit.'); return; }
  for (const k of slots) {
    const id = P.equip[k], n = k === 'ammo' ? P.ammo : 1;
    if (n > 0) { const b = P.bank.find(b => b.id === id); if (b) b.n += n; else P.bank.push({ id, n }); }
    delete P.equip[k]; if (k === 'ammo') P.ammo = 0;
  }
  Sfx.play('equip'); UI.dirty = true;
}
function withdraw(bi, q) {
  const b = P.bank[bi], want = Math.min(q, b.n), got = addItem(b.id, want);
  b.n -= got; if (!b.n && !P.flags.bankPh) P.bank.splice(bi, 1); // with placeholders on, an empty slot keeps the item's place
  if (got < want) msg('Your inventory is full.');
  UI.dirty = true;
}
// what you are paid for something: a share of its value, but never more than it costs to make from shop goods (priceGuard in main.js)
const payOut = (id, mult) => { const it = ITEMS[id]; return it.value > 0 ? Math.max(1, Math.floor(Math.min(it.value * mult, it.payCap != null ? it.payCap : Infinity))) : 0; };
const sellPrice = id => payOut(id, .4);
function buy(id, q) {
  const price = ITEMS[id].value; let got = 0;
  for (; got < q; got++) {
    if (invCount('coins') < price) { if (!got) msg("You don't have enough coins."); break; }
    if (!canHold(id) && invCount('coins') !== price) { msg('Your inventory is full.'); break; } // paying with your last coins frees their space
    removeItem('coins', price); addItem(id, 1);
  }
  if (got) { Sfx.play('coin'); qEvent('buy', id); }
}
function sell(i, q) {
  const s = P.inv[i]; if (!s || s.id === 'coins') return;
  const id = s.id, n = Math.min(q, invCount(id)), price = sellPrice(id);
  if (!price) { msg(`The shopkeeper won't give you anything for the ${ITEMS[id].name.toLowerCase()}.`); return; }
  if (n > 1 || ITEMS[id].stack) removeItem(id, n); else P.inv[i] = null;
  if (price) giveItem('coins', price * n);
  Sfx.play('coin'); UI.dirty = true; qEvent('sell', id);
}

// ---------- movement and goals ----------
function clearActivity() { P.goal = null; P.action = null; UI.closeModal(); }
function walkTo(x, y) { if (agilBusy()) return; clearActivity(); P.path = World.findPath(P.x, P.y, (a, b) => a === x && b === y, x, y, true) || []; }
function setGoal(g) { if (agilBusy()) return; clearActivity(); P.path = []; if (g.obj && g.obj.agil && !g.at) g.at = agilSide(g.obj.agil).from; P.goal = g; }
const adj = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by) === 1;
// nothing is used through a wall: no wall (or nothing at all) on the line between where you stand and the thing (the
// thing's own tile and yours do not count, so a door or a trapdoor in a wall still works)
function clearLine(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  for (let i = 1; i < 12; i++) { const x = Math.round(ax + dx * i / 12), y = Math.round(ay + dy * i / 12);
    if ((x === ax && y === ay) || (x === bx && y === by)) continue;
    const t = World.get(x, y); if (t === World.T.WALL || t === World.T.VOID) return false; }
  return true;
}
const goalPos = g => g.obj || g.item || g.mob || g.npc;
// talking, trading and so on work from wherever you stand, up to a few tiles away: across a stall or a shop counter,
// or to someone a few steps off, as long as no wall stands between you. Only from further off do you walk closer,
// and then just until you are in reach (picking a pocket still needs you right beside them)
const TALK_REACH = 3;
function talkReach(ax, ay, n) {
  const dx = n.x - ax, dy = n.y - ay; if (!dx && !dy) return false;
  if (Math.hypot(dx, dy) > TALK_REACH) return false;
  if (bldAt(ax, ay) !== bldAt(n.x, n.y)) return false;
  for (let i = 1; i < 8; i++) { const x = Math.round(ax + dx * i / 8), y = Math.round(ay + dy * i / 8), t = World.get(x, y); if (t === World.T.WALL || t === World.T.VOID) return false; }
  return true;
}
const talky = g => g.kind === 'npc' && NPCS[g.npc.type].opts[g.opt] !== 'Pickpocket';
function reached(g) { const t = goalPos(g); if (g.at) return P.x === g.at[0] && P.y === g.at[1]; return g.kind === 'ground' ? (P.x === t.x && P.y === t.y) : g.kind === 'mob' ? inRange(P.x, P.y, t) : talky(g) ? talkReach(P.x, P.y, t) : adj(P.x, P.y, t.x, t.y); }
function pathToGoal(g) {
  const t = goalPos(g);
  // (a closed field gate is no bar: you open it as you come to it)
  if (g.at) return World.findPath(P.x, P.y, (a, b) => a === g.at[0] && b === g.at[1], undefined, undefined, true);
  if (g.kind === 'mob') return World.findPath(P.x, P.y, (a, b) => inRange(a, b, t), t.x, t.y, true);
  if (talky(g)) return World.findPath(P.x, P.y, (a, b) => talkReach(a, b, t), t.x, t.y, true);
  return g.kind === 'ground' ? World.findPath(P.x, P.y, (a, b) => a === t.x && b === t.y, undefined, undefined, true) : World.findPath(P.x, P.y, (a, b) => adj(a, b, t.x, t.y), undefined, undefined, true);
}
// Facing is one of 8 screen directions: 0 right, 1 down-right, 2 down, 3 down-left, 4 left, 5 up-left, 6 up, 7 up-right.
// On the isometric screen, a step along the map's x goes down-right and a step along y goes down-left.
function dirOf(dx, dy, old) { if (!dx && !dy) return old; const sx = dx - dy, sy = dx + dy; return ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8; }
function face(e, tx, ty) { e.dir = dirOf(tx - e.x, ty - e.y, e.dir); }
function teleport(x, y) { P.free = false; P.blendAt = 0; P.x = x; P.y = y; P.trail = [[x, y]]; P.path = []; P.goal = null; P.action = null; }

// ---------- what you can do to things ----------
const cap = s => s[0].toUpperCase() + s.slice(1);
function objName(o) { if (XOBJ[o.t]) return XOBJ[o.t].name(o); if (o.agil) return o.agil.name; if (o.t === 'patch') return patchName(o); return FORAGE[o.t] ? FORAGE[o.t].name : o.t === 'tree' ? TREES[o.k].name : o.t === 'rock' ? ROCKS[o.k].name : o.t === 'stall' && STALLS[o.k] ? STALLS[o.k].name : OBJ_NAME[o.t] || cap(o.t); }
function objVerb(o) {
  if (XOBJ[o.t]) return XOBJ[o.t].verb(o);
  if (FORAGE[o.t]) return FORAGE[o.t].act;
  if (o.agil) return o.agil.verb;
  switch (o.t) {
    case 'patch': return patchVerb(o); case 'herbtable': case 'mix': return 'Mix';
    case 'tree': return 'Chop down'; case 'rock': return 'Mine'; case 'fish': return FISHING[o.k].act;
    case 'furnace': return 'Smelt'; case 'anvil': return 'Smith'; case 'range': return 'Cook'; case 'workbench': return 'Make'; case 'leatherbench': return 'Stitch';
    case 'bank': return 'Open'; case 'ladder': return 'Climb-' + o.k;
    case 'fire': return 'Cook'; case 'altar': return 'Pray'; case 'fletch': return 'Fletch';
    case 'stall': return STALLS[o.k] ? 'Steal-from' : null;
    case 'gob_chest': return 'Picklock'; case 'shrine': return 'Pray'; case 'noticeboard': case 'taskboard': case 'toolboard': return 'Read';
  }
  return null;
}
// the level a thing needs before you can use it, if it needs more than level 1: [skill, level], or null
function levelNeed(o, any) {
  if (!o) return null;
  const r = o.t === 'tree' ? ['woodcutting', TREES[o.k] && TREES[o.k].lvl] : o.t === 'rock' ? ['mining', ROCKS[o.k] && ROCKS[o.k].lvl]
    : o.t === 'fish' && FISHING[o.k] ? ['fishing', FISHING[o.k].fish[0][1]] : FORAGE[o.t] ? ['foraging', FORAGE[o.t].lvl]
    : o.t === 'stall' && STALLS[o.k] ? ['thieving', STALLS[o.k].lvl] : o.t === 'gob_chest' ? ['thieving', CHEST_LVL]
    : o.agil ? ['agility', o.agil.c.lvl] : o.cave ? ['spelunking', o.cave.lvl || o.cave.c.lvl]
    : o.t === 'runealtar' && RC[o.k] ? ['runecraft', RC[o.k].lvl] : o.t === 'digspot' && DIGS[o.k] ? ['archaeology', DIGS[o.k].lvl]
    : o.t === 'wreck' && WRECKS[o.k] ? ['sailing', WRECKS[o.k].lvl] : o.t === 'seamark' && CHARTS[o.k] ? ['sailing', CHARTS[o.k].lvl]
    : (o.t === 'cargodrop' || o.t === 'berth') && ISLES[o.k] ? ['sailing', ZONES[ISLES[o.k].zone].lvl]
    : o.t === 'wisp' && WISPS[o.k] ? ['warding', WISPS[o.k][0]]
    : NODES[o.t] && NODES[o.t].kinds && NODES[o.t].kinds[o.k] ? [NODES[o.t].skill, NODES[o.t].kinds[o.k].lvl] : null;
  return r && r[1] && (any || r[1] > 1) && SKILL_NAME[r[0]] ? r : null;
}
// what Examine says: the description, with the level needed coloured by how far it is out of reach (level 1 included)
function examineText(o) {
  const d = objDesc(o), r = levelNeed(o, true); if (!r) return d;
  const sk = SKILL_NAME[r[0]], span = `<span style="color:${reachCol(lvl(r[0]), r[1])}">level ${r[1]}</span>`;
  const re = new RegExp(`Needs ${sk} level ${r[1]}`);
  return re.test(d) ? d.replace(re, `Needs ${sk} ${span}`) : `${d} Needs ${sk} ${span}.`;
}
// how far a level is out of reach, as a colour: green when you have it (or, for a foe, are at least its level),
// yellow a few levels short, orange a good way short, red far beyond you
function reachCol(have, need) {
  const gap = need - have;
  return gap <= 0 ? '#6ee06a' : gap <= 3 ? '#ffe14a' : gap <= 9 ? '#ff9a3a' : '#ff5a4a';
}
// a tag for the look-at label: the level needed, green when you have it, red when you don't
// (anyone with pockets to pick gets a Thieving tag, level 1 or not, so you can see who can be robbed)
function needTag(x, y) {
  const tag = (s, l, pre) => ` <span style="color:${reachCol(lvl(s), l)}">(${pre || ''}${SKILL_NAME[s]} ${l})</span>`;
  const n = G.npcs.find(n => n.x === x && n.y === y && POCKETS[n.type] && NPCS[n.type].opts.includes('Pickpocket'));
  if (n) return tag('thieving', POCKETS[n.type].lvl, 'Pickpocket: ');
  const r = levelNeed(World.obj(x, y)); return r ? tag(r[0], r[1]) : '';
}
// what a building's hanging sign tells you, for the look-at label: the shop's name (or what the place is and whose it is)
// and what is sold or taught there, worked out from whoever keeps the place
const SIGN_KIND = { coins: 'Bank', bag: 'General store', sword: 'Smithy', meat: 'Inn', hide: 'Tannery', scroll: "Elder's house", fish: 'Tackle shop',
  tankard: 'Alehouse', candle: 'Chandlery', quill: "Scribe's study", crate: 'Trading Post', gear: "Tinker's workshop", yarn: 'Weaving mill',
  shroom: "Mycologist's hut", ward: "Warden's lodge", gem: "Gem cutter's", star: 'Observatory', glass: 'Glassworks' };
function signText(b) {
  // just the name of the place: the shop's own name where it has one, else "<keeper>'s <kind of place>"
  const kind = SIGN_KIND[b.sign[0]] || 'Shop', town = b.dy > 96 ? 'Kettleby' : 'Emberhollow';
  if (b.sign[0] === 'coins') return `<b>${town} Bank</b>`;
  const keeps = n => /openShop|teach\(/.test(NPCS[n.type].act.map(String).join(' ')), rs = G.npcs.filter(n => bldAt(n.hx, n.hy) === b);
  // nobody keeping it from inside: whoever trades or teaches just outside the door
  const r = rs.find(keeps) || rs[0] || G.npcs.filter(n => keeps(n) && !bldAt(n.hx, n.hy) && Math.hypot(n.hx - b.dx, n.hy - b.dy) < 7).sort((p, q) => Math.hypot(p.hx - b.dx, p.hy - b.dy) - Math.hypot(q.hx - b.dx, q.hy - b.dy))[0];
  if (!r) return `<b>${b.sign[0] === 'scroll' ? "Elder Maren's House" : town + ' ' + kind}</b>`;
  const d = NPCS[r.type], sk = (d.act.map(String).join(' ').match(/openShop\('(\w+)'\)/) || [])[1];
  if (sk && SHOPS[sk]) return `<b>${SHOPS[sk].name}</b>`;
  const first = d.name.split(' ').pop();
  return `<b>${first}'s ${kind.replace(/^.*'s /, '')}</b>`;
}
function objDesc(o) {
  if (XOBJ[o.t]) return XOBJ[o.t].desc(o);
  if (o.t === 'tree') return o.dead ? 'A tree stump.' : `${cap(an(TREES[o.k].name.toLowerCase()))}. Needs Woodcutting level ${TREES[o.k].lvl}.`;
  if (o.t === 'rock') return o.dead ? 'There is no ore left in this rock right now.' : `A rock containing ${ITEMS[ROCKS[o.k].item].name.toLowerCase()}. Needs Mining level ${ROCKS[o.k].lvl}.`;
  if (o.t === 'stall' && STALLS[o.k]) return o.dead ? OBJ_DESC.stall_empty : `A ${STALLS[o.k].name.toLowerCase()}. The stallholder is looking the other way. Needs Thieving level ${STALLS[o.k].lvl}.`;
  if (o.t === 'fire' && o.lit) return 'A fire you lit. You can cook on it, or add more logs to keep it burning.';
  if (o.t === 'gob_chest' && o.dead) return 'The chest is empty for now.';
  if (FORAGE[o.t]) return o.dead ? `${FORAGE[o.t].name}, picked clean for now. It will grow back.` : `${OBJ_DESC[o.t] || FORAGE[o.t].name + '.'} Needs Foraging level ${FORAGE[o.t].lvl}.`;
  if (o.t === 'sign' && o.k) return o.k;
  if (o.t === 'patch') return patchDesc(o);
  if (o.agil) return `${OBJ_DESC[o.t]} ${o.agil.c.name}, obstacle ${o.agil.i + 1} of ${o.agil.c.obs.length}. Needs Agility level ${o.agil.c.lvl}.`;
  return OBJ_DESC[o.t] || 'Nothing interesting.';
}
function optionsAt(tx, ty) {
  const out = [], ex = [];
  for (const m of G.motes) if (m.x === tx && m.y === ty) out.push({ label: 'Catch', name: 'Ember mote', col: '#ffb050', fn: () => catchMote(m) });
  for (const m of G.mobs) if (!m.dead && m.x === tx && m.y === ty) {
    out.push({ label: 'Attack', name: m.def.name, sub: ` <span style="color:${reachCol(combatLevel(), m.def.lvl)}">(level ${m.def.lvl})</span>`, col: '#ffe14a', fn: () => Combat.on && !m.def.still ? combatFocus(m) : setGoal({ kind: 'mob', mob: m }) });
    ex.push({ label: 'Examine', name: m.def.name, col: '#ffe14a', fn: () => msg(m.def.desc) });
  }
  for (const n of G.npcs) if (n.x === tx && n.y === ty) {
    const d = NPCS[n.type];
    d.opts.forEach((o, i) => out.push({ label: o, name: d.name, col: '#ffe14a', fn: () => setGoal({ kind: 'npc', npc: n, opt: i }) }));
    ex.push({ label: 'Examine', name: d.name, col: '#ffe14a', fn: () => msg(d.desc) });
  }
  let o = World.obj(tx, ty);
  if (o && o.part) o = o.part;
  if (!o) { const b = World.obj(tx, ty + 1); if (b && b.t === 'tree' && !b.dead) o = b; }
  if (o) {
    const v = objVerb(o), name = objName(o);
    if (o.t === 'patch' && !patchState(o) && plantable().length) for (const id of plantable()) out.push({ label: 'Plant', name: ITEMS[id].name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o, seed: id }) });
    else if (v) out.push({ label: v, name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o }) });
    if (XOBJ[o.t] && XOBJ[o.t].more) XOBJ[o.t].more(o, out, name);
    if (o.t === 'fire' && bestFireLog()) out.push({ label: 'Add-logs', name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o, opt: 'feed' }) });
    if (o.t === 'altar' && bestBone()) out.push({ label: 'Offer-bones', name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o, opt: 'offer' }) });
    ex.push({ label: 'Examine', name, col: '#6fe0e8', fn: () => msg(examineText(o)) });
  }
  // the building yard's paving: set down furniture you are carrying (skills2.js)
  if (!o && typeof yardOptions === 'function') yardOptions(tx, ty, out);
  for (const g of G.ground) if (g.x === tx && g.y === ty) out.push({ label: 'Take', name: ITEMS[g.id].name + (g.n > 1 ? ` (${g.n})` : ''), col: '#ffa94a', fn: () => setGoal({ kind: 'ground', item: g }) });
  out.push({ label: 'Walk here', name: '', fn: () => walkTo(tx, ty) });
  return out.concat(ex);
}
function invOptions(i) {
  const s = P.inv[i]; if (!s) return [];
  const it = ITEMS[s.id], o = [], q = UI.qty, nm = { name: it.name, col: '#ffa94a' };
  if (UI.mode === 'bank') { o.push({ label: 'Deposit-' + (q > 1e6 ? 'All' : q), ...nm, fn: () => deposit(i, q) }); o.push({ label: 'Deposit-All', ...nm, fn: () => deposit(i, 1e9) }); }
  else if (UI.mode === 'shop') {
    if (s.id !== 'coins') { const p = sellPrice(s.id); [1, 5, 1e9].forEach(k => o.push({ label: `Sell ${k > 1e6 ? 'All' : k}`, ...nm, sub: ` (${p} coins each)`, fn: () => sell(i, k) })); }
  } else {
    if (it.equip) o.push({ label: ['weapon', 'shield', 'ammo'].includes(it.equip.slot) ? 'Wield' : 'Wear', ...nm, fn: () => equipItem(i) });
    if (it.heal) o.push({ label: 'Eat', ...nm, fn: () => eat(i) });
    if (it.drink) o.push({ label: 'Drink', ...nm, fn: () => drink(i) });
    if (MIX_ITEMS.has(s.id)) o.push({ label: 'Mix', ...nm, fn: () => { if (!invCount('pestle')) { msg('You need a pestle and mortar to mix potions.'); return; } UI.openMake({ t: 'mix' }); } });
    if (it.bury) o.push({ label: 'Bury', ...nm, fn: () => bury(i) });
    if (it.open) o.push({ label: it.open, ...nm, fn: () => openLoot(i) });
    XINV.forEach(f => f(s, i, o, nm));
    if (FIRE_LOGS[s.id] && hasFireStarter()) o.push({ label: 'Light', ...nm, fn: () => lightFire(s.id) });
    const fl = RECIPES.some(r => r.station === 'fletch' && r.in.some(([id]) => id === s.id)) || s.id === 'knife';
    if (fl) o.push({ label: 'Fletch', ...nm, fn: () => { if (!invCount('knife') && (FIRE_LOGS[s.id])) { msg('You need a knife to carve logs.'); return; } UI.openMake({ t: 'fletch' }); } });
    o.push({ label: 'Drop', ...nm, fn: () => { dropGround(s.id, s.n, P.x, P.y); P.inv[i] = null; UI.dirty = true; } });
  }
  o.push({ label: 'Examine', ...nm, fn: () => msg(itemDesc(it)) });
  return o;
}
function itemDesc(it) {
  let d = it.desc || `${cap(an(it.name.toLowerCase()))}.`;
  if (it.heal) d += ` Heals ${it.heal}.`;
  if (it.equip) { const e = it.equip, b = []; if (e.atk) b.push('+' + e.atk + ' attack'); if (e.str) b.push('+' + e.str + ' strength'); if (e.def) b.push('+' + e.def + ' defence'); if (e.mag) b.push('+' + e.mag + ' magic'); d += ' ' + b.join(', ') + '.'; for (const k in (e.req || {})) if (e.req[k] > 1) d += ` Needs ${SKILL_NAME[k]} ${e.req[k]}.`; }
  if (it.tool) d += ` Needs level ${it.tool.req} to use.`;
  return d;
}

// ---------- gathering ----------
function bestTool(type, skill) {
  let best = null;
  for (const s of P.inv) if (s) { const t = ITEMS[s.id].tool; if (t && t.type === type && lvl(skill) >= t.req && (!best || t.tier > best.tool.tier)) best = ITEMS[s.id]; }
  return best;
}
function startGather(o) {
  const tree = o.t === 'tree', rock = o.t === 'rock', forage = FORAGE[o.t];
  const skill = forage ? 'foraging' : tree ? 'woodcutting' : rock ? 'mining' : 'fishing', res = forage || (tree ? TREES[o.k] : rock ? ROCKS[o.k] : FISHING[o.k]);
  if (o.dead) { msg(forage ? 'There is nothing left to pick here right now. It will grow back.' : tree ? 'This tree has been cut down. It will grow back soon.' : 'There is no ore left in this rock right now.'); return; }
  if (res.locked) { msg(res.locked); return; }
  const need = res.lvl || res.fish[0][1];
  if (lvl(skill) < need) { msg(`You need ${an(SKILL_NAME[skill])} level of ${need} to do that.`); return; }
  let mult = 1, toolItem;
  if (forage) toolItem = null;
  else if (o.t === 'fish') {
    // metal harpoons (fill_metals) work anywhere a plain harpoon does, and catch a little faster
    const ht = res.tool === 'harpoon' && bestTool('harpoon', 'fishing');
    if (!ht && !invCount(res.tool)) { msg(`You need ${an(ITEMS[res.tool].name.toLowerCase())} to fish here.`); return; }
    toolItem = ht || ITEMS[res.tool]; if (ht) mult = 1 + ((TOOL_MULT[ht.tool.tier] || 1) - 1) / 2;
  }
  else {
    toolItem = bestTool(tree ? 'axe' : 'pickaxe', skill);
    if (!toolItem) { msg(`You need ${tree ? 'an axe' : 'a pickaxe'} that you have the level to use.`); return; }
    mult = TOOL_MULT[toolItem.tool.tier];
  }
  if (invFree() === 0) { msg('Your inventory is too full to hold any more.'); return; }
  face(P, o.x, o.y);
  // Like the classic game, you only get a chance at a resource every few ticks (one tick = 0.6 seconds).
  P.action = { kind: 'gather', obj: o, skill, res, mult, tool: toolItem, start: G.tick, every: forage ? 3 : tree ? 4 : rock ? 4 : 5 };
  msg(forage ? `You start searching the ${res.name.toLowerCase()}.` : tree ? 'You swing your axe at the tree.' : rock ? 'You swing your pickaxe at the rock.' : 'You start fishing.');
}
function gatherTick(a) {
  const o = a.obj, R = a.res, L = lvl(a.skill);
  if (o.dead) { nextResource(a); return; }
  if (invFree() === 0) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  P.anim = G.tick;
  const kind = R.act && o.t !== 'fish' ? 'leaf' : o.t === 'tree' ? 'wood' : o.t === 'rock' ? 'rock' : 'water', col = o.t === 'rock' ? ROCKS[o.k].col : null;
  if ((G.tick - a.start) % 2 === 0) { Sfx.play(o.t === 'tree' ? 'chop' : o.t === 'rock' ? 'mine' : ''); fx(o.x, o.y, kind, 3, col); }
  if ((G.tick - a.start) % a.every !== a.every - 1) return;
  const need = R.lvl || R.fish[0][1];
  if (Math.random() >= Math.min(.75, (R.base + (L - need) * .004) * a.mult)) return;
  let item = R.item, xp = R.xp;
  if (R.fish) { const ok = R.fish.filter(f => L >= f[1]), f = ok[Math.floor(Math.random() * ok.length)]; item = f[0]; xp = f[2]; }
  addItem(item, 1); addXp(a.skill, xp); Sfx.play(o.t === 'fish' ? 'fish' : 'get'); fx(o.x, o.y, kind, 8, col); if (o.t === 'tree') fx(o.x, o.y, 'leaf', 4);
  msg(R.msg ? R.msg : o.t === 'fish' ? `You catch ${an(ITEMS[item].name.toLowerCase().replace('raw ', ''))}.` : `You get some ${ITEMS[item].name.toLowerCase()}.`, 'dim'); if (item === 'berries') lessonStep('foraging', 'pick');
  gatherBonus(o, a.skill, xp);
  if ((o.t === 'rock' && !R.endless) || ((o.t === 'tree' || R.act) && Math.random() < R.fell)) { o.dead = G.tick + R.respawn; G.depleted.push(o); nextResource(a); }
}
// Now and then a little extra turns up: a nest falls from the tree, a gem from the rock, a casket in the net.
function gatherBonus(o, skill, xp) {
  if (o.t === 'tree' && Math.random() < 1 / 120) { dropGround('bird_nest', 1, P.x, P.y); msg("A bird's nest falls out of the tree!", 'quest'); Sfx.play('coin'); fx(P.x, P.y, 'leaf', 10); }
  if (o.t === 'rock' && Math.random() < 1 / 110) { const g = rollGem(); giveItem(g); msg(`You find ${an(ITEMS[g].name.toLowerCase())} in the rock!`, 'quest'); Sfx.play('coin'); fx(o.x, o.y, 'level', 10); }
  if (FORAGE[o.t]) {
    const F = FORAGE[o.t];
    if (Math.random() < 1 / 12) { giveItem(F.seed); msg(`You find ${an(ITEMS[F.seed].name.toLowerCase())}.`, 'dim'); }
    if (F.pose === 'reach' && Math.random() < 1 / 150) { dropGround('bird_nest', 1, P.x, P.y); msg("A bird's nest tumbles out of the branches!", 'quest'); Sfx.play('coin'); }
  }
  if (o.t === 'fish' && Math.random() < (o.k === 'net' ? 1 / 300 : 1 / 150)) { giveItem('casket'); msg('Something heavy comes up with your catch: a casket!', 'quest'); Sfx.play('coin'); }
  maybeMote(skill, xp);
}
// ---------- ember motes ----------
// While you work, a spark of ember sometimes drifts up nearby. Click it before it fades for a burst of xp in that skill.
function maybeMote(skill, xp) {
  if (G.fast || G.motes.length || onIsland(P.x, P.y) || Math.random() >= 1 / 30) return; // (on the island nothing counts, so no motes)
  const spots = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = P.x + dx, y = P.y + dy; if ((dx || dy) && !World.blocked(x, y)) spots.push([x, y]); }
  if (!spots.length) return;
  const [x, y] = spots[Math.floor(Math.random() * spots.length)];
  G.motes.push({ x, y, skill, xp: Math.max(5, xp * 3), until: G.tick + 15, born: performance.now() });
  msg('An ember mote drifts up from your work. Tap it to catch it!', 'quest'); Sfx.play('chime');
}
function catchMote(m) {
  const i = G.motes.indexOf(m); if (i < 0) return;
  if (Math.max(Math.abs(m.x - P.x), Math.abs(m.y - P.y)) > 4) { msg('It is too far away. Get closer!'); return; }
  G.motes.splice(i, 1); addXp(m.skill, m.xp); fx(m.x, m.y, 'level', 18); Sfx.play('level');
  msg(`You catch the ember mote. Its warmth teaches you something about ${SKILL_NAME[m.skill]}.`, 'quest');
}
function motesTick() {
  for (let i = G.motes.length - 1; i >= 0; i--) if (G.tick >= G.motes[i].until) { fx(G.motes[i].x, G.motes[i].y, 'puff', 5); G.motes.splice(i, 1); }
}
// ---------- fishing spots move ----------
// The fish don't stay put: every so often a shoal swims to another patch of water close by.
function spotsInit() {
  G.spots = World.objs.filter(o => o && o.t === 'fish');
  for (const o of G.spots) { o.hx = o.x; o.hy = o.y; o.moveAt = 100 + Math.floor(Math.random() * 300); }
}
const shore = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !World.blocked(x + a, y + b));
function spotsTick() {
  if (G.fast) return;
  for (const o of G.spots) {
    if (G.tick < o.moveAt) continue;
    o.moveAt = G.tick + 150 + Math.floor(Math.random() * 300);
    const c = [];
    for (let y = o.hy - 3; y <= o.hy + 3; y++) for (let x = o.hx - 3; x <= o.hx + 3; x++) if ((x !== o.x || y !== o.y) && World.get(x, y) === World.T.WATER && !World.obj(x, y) && shore(x, y)) c.push([x, y]);
    if (!c.length) continue;
    const [x, y] = c[Math.floor(Math.random() * c.length)];
    fx(o.x, o.y, 'water', 6);
    World.objs[World.idx(o.x, o.y)] = null; o.x = x; o.y = y; World.objs[World.idx(x, y)] = o;
    fx(x, y, 'water', 6);
    if (P.action && P.action.obj === o) { P.action = null; msg('The fish have swum off to another spot.'); }
  }
}
// ---------- opening nests and caskets ----------
function openLoot(i) {
  const s = P.inv[i], table = LOOT[s.id]; if (!table) return;
  removeItem(s.id, 1);
  const [id, n] = rollLoot(table); giveItem(id, n); Sfx.play('coin');
  msg(`Inside you find ${n > 1 ? n + ' ' + ITEMS[id].name.toLowerCase() : an(ITEMS[id].name.toLowerCase())}.`, 'quest');
}
function rollLoot(table) {
  let t = 0; for (const e of table) t += e[3];
  let r = Math.random() * t;
  for (const [id, a, b, w] of table) { r -= w; if (r < 0) return [id, a + Math.floor(Math.random() * (b - a + 1))]; }
  return [table[0][0], table[0][1]];
}
// When a tree or rock runs out, carry on with the nearest one of the same kind.
function nextResource(a) {
  const o = a.obj; let best = null, bd = 1e9;
  for (let y = o.y - 7; y <= o.y + 7; y++) for (let x = o.x - 7; x <= o.x + 7; x++) {
    const c = World.obj(x, y);
    if (c && c !== o && c.t === o.t && c.k === o.k && !c.dead) { const d = Math.max(Math.abs(x - P.x), Math.abs(y - P.y)); if (d < bd) { bd = d; best = c; } }
  }
  P.action = null;
  if (best && invFree() > 0) { P.goal = { kind: 'obj', obj: best, auto: true }; P.path = []; }
}

// ---------- making things ----------
// how many a recipe can make in one go (arrows are made in sets of up to 15)
function units(r) { let k = r.batch || 1; for (const [id, n] of r.in) k = Math.min(k, Math.floor(invCount(id) / n)); return k; }
const needsKnife = r => r.station === 'fletch' && r.in.some(([id]) => FIRE_LOGS[id]);
function canMake(r) { if (r.can) return r.can(); return lvl(r.skill) >= r.lvl && units(r) >= 1 && (!r.tool || invCount(r.tool) > 0) && (!needsKnife(r) || invCount('knife') > 0); }
const stationOf = o => o.t === 'fire' ? 'range' : o.t === 'herbtable' ? 'mix' : o.t;
function startMake(r, q, o) {
  if (r.run) { r.run(r, o); return; }
  if (lvl(r.skill) < r.lvl) { msg(`You need ${an(SKILL_NAME[r.skill])} level of ${r.lvl} to make that.`); return; }
  if (r.tool && !invCount(r.tool)) { msg(`You need ${an(ITEMS[r.tool].name.toLowerCase())} to make that.`); return; }
  if (needsKnife(r) && !invCount('knife')) { msg('You need a knife to carve logs.'); return; }
  if (!canMake(r)) { msg("You don't have the materials to make that."); return; }
  UI.closeModal(); if (o.x != null) face(P, o.x, o.y);
  P.action = { kind: 'make', r, left: q, cd: r.ticks, obj: o };
}
function makeTick(a) {
  const r = a.r; P.anim = G.tick;
  if (a.obj.lit && World.obj(a.obj.x, a.obj.y) !== a.obj) { msg('The fire has gone out.'); P.action = null; return; }
  if (--a.cd > 0) return;
  a.cd = r.ticks;
  if (!canMake(r)) { msg('You have run out of materials.'); P.action = null; return; }
  const k = units(r);
  // stop before using anything up if what you make will not fit (when it is more than one thing, or the inputs stack)
  { const O = ITEMS[r.out[0]], need = O.stack ? (invCount(r.out[0]) ? 0 : 1) : r.out[1] * k;
    const freed = r.in.reduce((t, [id, n]) => t + (ITEMS[id].stack ? (invCount(id) === n * k ? 1 : 0) : n * k), 0);
    if (invFree() + freed < need) { msg('Your inventory is too full to hold any more.'); P.action = null; return; } }
  r.in.forEach(([id, n]) => removeItem(id, n * k));
  const name = ITEMS[r.out[0]].name.toLowerCase();
  if (r.out[1] * k > 1) {
    giveItem(r.out[0], r.out[1] * k); addXp(r.skill, r.xp * k); Sfx.play('make'); fx(P.x, P.y, 'puff', 6);
    msg(`You ${r.verb} ${r.out[1] * k} ${ITEMS[r.out[0]].many || (name.endsWith('s') ? name : name + 's')}.`, 'dim'); maybeMote(r.skill, r.xp * k);
    if (--a.left <= 0) P.action = null; return;
  }
  let burnt = false;
  if (r.stop && P.lessons.cooking === 1) burnt = !P.flags.burnt1; /* the lesson: your first one always burns, and none after */
  else if (r.stop) { const L = lvl('cooking'); burnt = L < r.stop && Math.random() < .04 + .32 * (r.stop - L) / (r.stop - r.lvl); }
  if (burnt) { giveItem('burnt_food'); msg(`You accidentally burn the ${name.replace('cooked ', '')}.`, 'dim');
    if (P.lessons.cooking === 1 && !P.flags.burnt1) { P.flags.burnt1 = 1; setTimeout(() => questMsg(`Burnt black. Take it back to ${NPCS.cook.name} and see what Pim makes of it.`), 0); } }
  else { giveItem(r.out[0], r.out[1]); addXp(r.skill, r.xp); Sfx.play('make'); fx(a.obj.x != null ? a.obj.x : P.x, a.obj.x != null ? a.obj.y : P.y, r.station === 'range' ? 'steam' : r.station === 'workbench' || r.station === 'fletch' ? 'puff' : 'spark', 10); msg(r.stop ? `You cook the ${name.replace('cooked ', '')}.` : `You ${r.verb} ${ITEMS[r.out[0]].one || aOne(name)}.`, 'dim'); maybeMote(r.skill, r.xp); }
  if (--a.left <= 0) P.action = null;
}

// ---------- combat ----------
const hitChance = (a, d) => a > d ? 1 - (d + 2) / (2 * (a + 1)) : a / (2 * (d + 1));
function splat(e, dmg, delay = 0) { if (!G.fast) G.splats.push({ e, dmg, t: performance.now() + delay }); }
// prayers raise a stat by a share: pray('atk') is 1.1 with a 10% attack prayer on
const PRAYER_BY = {}; PRAYERS.forEach(p => PRAYER_BY[p.id] = p);
function pray(stat) { let m = 1; for (const id of P.prayers) if (PRAYER_BY[id].stat === stat) m += PRAYER_BY[id].amt; return m; }
const eff = (skill, stat) => Math.floor(boosted(skill) * pray(stat));
// how far the player can hit from: next to the target, or a bow's range (longrange style reaches 2 further)
function attackRange() { if (autoSpell()) return 7; const b = weaponBow(); return b ? b.range + (P.style === 'defensive' ? 2 : 0) : 1; }
function inRange(x, y, m) {
  const r = attackRange(), d = Math.max(Math.abs(x - m.x), Math.abs(y - m.y));
  return r === 1 ? adj(x, y, m.x, m.y) : d >= 1 && d <= r;
}
// training dummies and archery targets: the right kind of attack only, and no xp past their cap
function practiceOk(m, kind) {
  for (const f of XATK) if (!f(m)) { P.goal = null; return false; }
  const tr = m.def.train; if (!tr || tr === kind) return true;
  msg({ ranged: 'Archery targets are for bows. Wield a bow and some arrows, then shoot from a distance.', melee: 'Training dummies are for close combat. Take your bow off, stop casting, and use a weapon or your fists.',
    magic: 'Warding posts are for spells. Pick a combat spell on the Magic tab, then attack the post.' }[tr]);
  P.goal = null; return false;
}
const capped = (m, skill) => m.def.cap && lvl(skill) >= m.def.cap;
function capNote(m) { if (!P.flags.capSeen) { P.flags.capSeen = 1; msg(`You can learn no more from the ${m.def.name.toLowerCase()}. Go and fight something real!`); } }
// Action combat swings about four times as often as the classic tick-by-tick fights, so a monster there has four times
// the health and each point of damage is worth a quarter of the xp: a kill takes as long, and levels come as fast, as
// before (the pacing stays Old School). Practice targets are the same in both.
const ACT_HP = 4;
const actOn = () => typeof Combat !== 'undefined' && Combat.on;
const mobMaxHp = m => m.def.hp * (actOn() && !m.def.still ? ACT_HP : 1);
const actXp = () => actOn() ? 1 / ACT_HP : 1;
// a fraction of a hit, rounded up or down at random so that on average nothing is lost
const sround = x => Math.floor(x + Math.random());
// o.mul / o.acc: an ability's harder or surer hit (action combat); o.scale: how much of a full hit this one is
function playerAttack(m, o = {}) {
  if (!practiceOk(m, 'melee')) return;
  const b = bonuses(), st = P.style;
  const xm = xMult(m), aRoll = (eff('attack', 'atk') + (st === 'accurate' ? 3 : 0) + 8) * (b.atk + 64) * xm * (o.acc || 1), dRoll = (m.def.def + 9) * 64;
  const max = Math.max(1, Math.floor((1.3 + (eff('strength', 'str') + (st === 'aggressive' ? 3 : 0) + 8) * (b.str + 64) / 640) * xm * (o.mul || 1)));
  let dmg = Math.random() < hitChance(aRoll, dRoll) ? 1 + Math.floor(Math.random() * max) : 0;
  if (o.scale && dmg) dmg = Math.max(1, sround(dmg * o.scale));
  dmg = Math.min(dmg, m.hp); m.hp -= dmg; m.target = !m.def.still; m.lastHit = G.tick; P.swing = performance.now(); if (dmg) m.hurtAt = performance.now(); else m.blockAt = performance.now();
  splat(m, dmg); Sfx.play(dmg ? 'hit' : 'miss'); if (m.def.still) firstStep('dummy');
  const sk = st === 'accurate' ? 'attack' : st === 'aggressive' ? 'strength' : 'defence';
  if (dmg) { if (capped(m, sk)) capNote(m); else { const k = actXp(); addXp(sk, dmg * 4 * k); addXp('hitpoints', dmg * 1.33 * k); } }
  if (m.def.still) { if (m.hp <= 0) m.hp = m.def.hp; return; }
  if (m.hp <= 0) killMob(m);
}
// a bow shot: costs an arrow, flies for a moment, and most arrows can be picked up again where they land
// one arrow off the stack in your ammo slot; false (and a message) when there are none
function takeArrow() {
  const ammo = P.equip.ammo;
  const b = weaponBow(), want = b && b.thrown ? 'thrown' : b && b.xbow ? 'bolt' : 'arrow', has = ammo && (ITEMS[ammo].akind || 'arrow');
  const nm = { arrow: 'arrow', bolt: 'bolt', thrown: 'throwing weapon' }[want];
  if (!ammo || P.ammo <= 0) { msg(want === 'bolt' ? 'You have no bolts. Wield some bolts to fire your crossbow.' : 'You have no arrows. Wield some arrows to fire your bow.'); P.goal = null; return false; }
  if (has !== want) { msg(want === 'bolt' ? 'Your crossbow fires bolts, not those.' : 'Your bow fires arrows, not those.'); P.goal = null; return false; }
  if (--P.ammo <= 0) { delete P.equip.ammo; P.ammo = 0; msg(`That was your last ${nm}.`); }
  return true;
}
// o.fired: the arrow was loosed already and has just arrived (action combat: js/combat.js); o.mul / o.acc as for melee
function shoot(m, o = {}) {
  if (!practiceOk(m, 'ranged')) return;
  const ammo = o.fired ? o.ammo || P.equip.ammo || 'bronze_arrow' : P.equip.ammo;
  if (!o.fired && !takeArrow()) return;
  const b = bonuses(), st = P.style, L = eff('ranged', 'rng');
  const xm = xMult(m), aRoll = (L + (st === 'accurate' ? 3 : 0) + 8) * (b.rng + 64) * xm * (o.acc || 1), dRoll = (m.def.def + 9) * 64;
  const max = Math.max(1, Math.floor((1.3 + (L + (st === 'accurate' ? 3 : 0) + 8) * (b.rstr + 64) / 640) * xm * (o.mul || 1)));
  let dmg = Math.random() < hitChance(aRoll, dRoll) ? 1 + Math.floor(Math.random() * max) : 0;
  if (o.scale && dmg) dmg = Math.max(1, sround(dmg * o.scale));
  dmg = Math.min(dmg, m.hp);
  const now = performance.now(), delay = o.fired ? 0 : 140 + Math.max(Math.abs(P.x - m.x), Math.abs(P.y - m.y)) * 70;
  if (!G.fast && !o.fired) G.shots.push({ a: P, b: m, t: now, dur: delay, col: ITEMS[ammo].col });
  m.hp -= dmg; m.target = !m.def.still; m.lastHit = G.tick; P.swing = now; if (dmg) m.hurtAt = now + delay; else m.blockAt = now + delay;
  splat(m, dmg, delay); Sfx.play('miss'); if (dmg) setTimeout(() => Sfx.play('hit'), delay);
  if (Math.random() < .75) dropGround(ammo, 1, m.x, m.y);
  if (dmg && capped(m, 'ranged')) capNote(m);
  else if (dmg) {
    const k = actXp();
    if (st === 'defensive') { addXp('ranged', dmg * 2 * k); addXp('defence', dmg * 2 * k); } else addXp('ranged', dmg * 4 * k);
    addXp('hitpoints', dmg * 1.33 * k);
  }
  UI.dirty = true;
  if (m.def.still) { if (m.hp <= 0) m.hp = m.def.hp; return; }
  if (m.hp <= 0) { killMob(m); m.diedAt += delay; }
}
function killMob(m) {
  qEvent('kill', m);
  m.dead = true; m.diedAt = performance.now(); m.target = false; m.respawn = G.tick + m.def.respawn; fx(m.x, m.y, 'puff', 14);
  if (P.goal && P.goal.mob === m) P.goal = null;
  XKILL.forEach(f => f(m));
  for (const [id, lo, hi, p] of m.def.drops) if (Math.random() < p) dropGround(id, lo + Math.floor(Math.random() * (hi - lo + 1)), m.x, m.y);
  if (m.type === 'king') {
    P.flags.king = true; msg('The Hollow King crumbles to dust. The dungeon falls silent.', 'lvl');
    if (P.quests.king === 1) { P.quests.king = 2; msg('Return to Captain Rhoswen with the news.', 'quest'); }
  }
  UI.dirty = true;
}
// mul: a big move hits harder (its top hit is the monster's max times mul); acc: and lands more often
// scale: action combat's quick swings each do part of a full hit (rounded at random, so it evens out)
function mobAttack(m, mul = 1, acc = 1, scale = 1) {
  const b = bonuses(), aRoll = (m.def.att + 9) * 64 * acc, dRoll = (eff('defence', 'def') + (P.style === 'defensive' && !weaponBow() ? 3 : 0) + 8) * (b.def + 64);
  let dmg = Math.random() < hitChance(aRoll, dRoll) ? Math.floor(Math.random() * (Math.round(m.def.max * mul) + 1)) : 0;
  if (scale !== 1) dmg = sround(dmg * scale);
  if (P.prayers.includes('ward')) dmg = Math.floor(dmg / 2);
  dmg = Math.min(P.hp, dmg);
  P.hp -= dmg; P.lastHit = G.tick; m.swing = performance.now(); if (dmg) P.hurtAt = performance.now(); else P.blockAt = performance.now(); splat(P, dmg); if (dmg) Sfx.play('hurt');
  UI.dirty = true;
  if (P.hp <= 0) { die(); return; }
  // fight back by yourself: classic combat; in action combat while tapping to move, or with Auto-fight on (with the
  // joystick and no Auto-fight you swing yourself)
  if (Combat.on) { if (Combat.lockOn && Combat.auto && !lockOk(Combat.lock)) Combat.lock = m; if (!Combat.focus && (UI.controls !== 'stick' || Combat.auto) && !P.path.length && !agilBusy()) { P.action = null; UI.closeModal(); Combat.focus = m; } }
  else if (!P.goal && !P.path.length && !agilBusy()) { P.action = null; UI.closeModal(); P.goal = { kind: 'mob', mob: m }; }
}
function die() {
  const pit = World.land === 'island' && inPit(P.x, P.y);
  msg(pit ? 'The rats get the better of you! You come round at the pit gate, with everything you had. In the practice pit nothing is ever lost.' : World.land === 'island' ? 'Oh dear, you have been knocked out! You wake up back in the village.' : 'Oh dear, you have been knocked out! You wake up by the harbour.', 'bad'); Sfx.play('death'); P.prayers = []; P.stunUntil = 0;
  if (pit) teleport(PIT.gate[0], PIT.gate[1]); else teleport(SPAWN[0], SPAWN[1]); P.hp = maxHp(); P.dir = 2; P.roll = null; P.lift = null; P.agilBase = null; P._onRope = null; Combat.focus = null; Combat.lock = null; Combat.bolts = [];
  for (const m of G.mobs) m.target = false;
  UI.closeModal(); UI.dirty = true;
}

// ---------- firemaking ----------
// fires go on open ground: not on floors, cobbles or bridges, and not where something already stands
const BURNABLE = new Set([World.T.GRASS, World.T.FLOWER, World.T.PATH, World.T.SAND, World.T.ROCKY, World.T.CAVE]);
const canBurn = (x, y) => BURNABLE.has(World.get(x, y)) && !World.obj(x, y);
// a tinderbox, or anything else that strikes a fire (flint and pyrite strikers)
const FIRE_STARTERS = ['tinderbox', 'flint_striker', 'pyrite_striker'];
// (P.kindle: the Kindle spell is lighting it, js/fill_hooks.js)
const hasFireStarter = () => !!P.kindle || FIRE_STARTERS.some(id => ITEMS[id] && invCount(id));
function lightFire(id) {
  const [need] = FIRE_LOGS[id];
  if (!hasFireStarter()) { msg('You need a tinderbox to light a fire.'); return; }
  if (lvl('firemaking') < need) { msg(`You need a Firemaking level of ${need} to burn ${ITEMS[id].name.toLowerCase()}.`); return; }
  if (!canBurn(P.x, P.y)) { msg("You can't light a fire here."); return; }
  clearActivity(); P.path = [];
  P.action = { kind: 'fire', log: id, start: G.tick };
  msg('You attempt to light the logs.', 'dim');
}
function fireTick(a) {
  P.anim = G.tick;
  if (!invCount(a.log)) { P.action = null; return; }
  if (!canBurn(P.x, P.y)) { msg("You can't light a fire here."); P.action = null; return; }
  if ((G.tick - a.start) % 3 !== 2) return;
  const [need, xp] = FIRE_LOGS[a.log];
  if (Math.random() >= Math.min(.95, .45 + (lvl('firemaking') - need) * .02)) return;
  removeItem(a.log, 1);
  const o = { x: P.x, y: P.y, t: 'fire', k: 'lit', dead: 0, lit: true, until: G.tick + 60 + Math.floor(Math.random() * 50) };
  World.objs[World.idx(o.x, o.y)] = o; G.fires.push(o);
  addXp('firemaking', xp); Sfx.play('make'); fx(o.x, o.y, 'spark', 12); maybeMote('firemaking', xp);
  msg('The fire catches and the logs begin to burn.', 'dim'); qEvent('fire');
  // step off the fire, west if you can, ready to light the next one
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
    const nx = P.x + dx, ny = P.y + dy;
    if (!World.blocked(nx, ny) && !G.mobs.some(m => !m.dead && m.x === nx && m.y === ny)) { face(P, nx, ny); P.x = nx; P.y = ny; P.trail.push([nx, ny]); break; }
  }
  if (invCount(a.log) && canBurn(P.x, P.y)) a.start = G.tick + 1; else P.action = null;
}
// Feed logs onto any burning fire, one after another, and it burns on: a bonfire. You stand still and the xp keeps coming.
function bestFireLog() { let best = null; for (const id in FIRE_LOGS) if (invCount(id) && lvl('firemaking') >= FIRE_LOGS[id][0]) best = id; return best; }
function startFeed(o) {
  if (!bestFireLog()) { msg('You have no logs you can burn.'); return; }
  P.action = { kind: 'feed', obj: o, cd: 2 }; msg('You start adding logs to the fire.', 'dim');
}
function feedTick(a) {
  const o = a.obj;
  if (World.obj(o.x, o.y) !== o) { msg('The fire has gone out.'); P.action = null; return; }
  P.anim = G.tick; if (--a.cd > 0) return; a.cd = 4;
  const id = bestFireLog(); if (!id) { msg('You have run out of logs.'); P.action = null; return; }
  const xp = FIRE_LOGS[id][1];
  removeItem(id, 1); addXp('firemaking', xp); Sfx.play('flame'); fx(o.x, o.y, 'spark', 14);
  if (o.lit) o.until = Math.max(o.until, G.tick + 40);
  msg(`You add the ${ITEMS[id].name.toLowerCase()} to the fire.`, 'dim'); maybeMote('firemaking', xp);
}
function firesTick() {
  for (let i = G.fires.length - 1; i >= 0; i--) {
    const o = G.fires[i]; if (G.tick < o.until) continue;
    G.fires.splice(i, 1); const k = World.idx(o.x, o.y); if (World.objs[k] === o) World.objs[k] = null;
    fx(o.x, o.y, 'puff', 8);
  }
}

// ---------- prayer ----------
function bury(i) {
  const s = P.inv[i], it = ITEMS[s.id]; if (G.tick < P.buryAt) return;
  P.inv[i] = null; P.buryAt = G.tick + 2; P.kneel = performance.now(); clearActivity();
  addXp('prayer', it.bury); Sfx.play('get'); msg(`You bury the ${it.name.toLowerCase()}.`, 'dim'); UI.dirty = true; prayStep('bury');
}
function togglePrayer(id) {
  const p = PRAYER_BY[id];
  if (P.prayers.includes(id)) P.prayers = P.prayers.filter(x => x !== id);
  else {
    if (lvl('prayer') < p.lvl) { msg(`You need a Prayer level of ${p.lvl} to use ${p.name}.`); return; }
    // any part of a point left will do: the bar shows points rounded up, so 0.4 reads as 1
    if (P.pp <= 0) { msg('You have run out of prayer points. Pray at an altar to recharge them.'); return; }
    P.prayers = P.prayers.filter(x => PRAYER_BY[x].stat !== p.stat); P.prayers.push(id); firstStep('pray'); prayStep('on');
  }
  Sfx.play('blip'); UI.dirty = true;
}
function prayerTick() {
  if (!P.prayers.length) return;
  const before = Math.ceil(P.pp);
  for (const id of P.prayers) P.pp -= PRAYER_BY[id].drain;
  if (P.pp <= 0) { P.pp = 0; P.prayers = []; msg('You have run out of prayer points. Pray at an altar to recharge them.', 'bad'); Sfx.play('miss'); }
  if (Math.ceil(P.pp) !== before) UI.dirty = true;
}
function prayAt(o, opt) {
  if (opt === 'offer') { P.action = { kind: 'offer', obj: o, cd: 1 }; return; }
  P.pp = lvl('prayer'); P.kneel = performance.now(); Sfx.play('chime'); fx(o.x, o.y, 'level', 16);
  msg('You kneel and pray. Your prayer points are restored.'); UI.dirty = true; firstStep('pray'); if (P.flags.pr_on) prayStep('kneel');
}
// the best bones you carry: any item that can be buried, highest xp first
function bestBone() { let b = null; for (const s of P.inv) if (s && ITEMS[s.id] && ITEMS[s.id].bury && (!b || ITEMS[s.id].bury > ITEMS[b].bury)) b = s.id; return b; }
// bones offered at an altar give twice the xp of burying them
function offerTick(a) {
  P.anim = G.tick; if (--a.cd > 0) return; a.cd = 4;
  const id = bestBone();
  if (!id) { msg('You have no more bones to offer.'); P.action = null; return; }
  removeItem(id, 1); addXp('prayer', ITEMS[id].bury * (a.mult || 2)); Sfx.play('chime'); fx(a.obj.x, a.obj.y, 'level', 10);
  msg(`You offer the ${ITEMS[id].name.toLowerCase()} at the altar.`, 'dim'); prayStep('offer');
}
// lessons in parts, done in any order: each part done says what is left, and the last one finishes the lesson.
// Prayer: bury a bone, offer one at the altar, turn on a prayer, and kneel to recharge (kneeling counts once a prayer
// has been on). Thieving: steal from a stall and pick a pocket.
const LESSON_STEPS = {
  prayer: { f: 'pr_', steps: [['bury', 'bury a bone (tap it in your bag, pick Bury)'], ['offer', 'offer a bone at the altar (tap it, pick Offer-bones)'], ['on', 'turn on Stoneskin on the Prayer tab'], ['kneel', 'kneel at the altar to recharge (tap it, pick Pray)']],
    more: left => !bestBone() && left.some(([s]) => s === 'bury' || s === 'offer') ? ` ${NPCS.priest.name} will give you more bones.` : '' },
  foraging: { f: 'fo_', steps: [['pick', 'pick berries from a bramble (tap it, pick Pick)'], ['eat', 'eat a handful of berries (tap them in your bag, pick Eat)']] },
  thieving: { f: 'th_', steps: [['stall', 'steal an apple from a fruit stall (tap it, pick Steal-from)'], ['pocket', "pick a villager's pocket (tap them, pick Pickpocket)"]] },
};
function lessonStep(sk, k) {
  const L = LESSON_STEPS[sk];
  if (P.lessons[sk] !== 1 || P.flags[L.f + k]) return;
  P.flags[L.f + k] = 1;
  const left = L.steps.filter(([s]) => !P.flags[L.f + s]);
  if (!left.length) { setTimeout(() => lessonDone(sk), 0); return; }
  setTimeout(() => questMsg(`${SKILL_NAME[sk]} lesson: now ${left.map(l => l[1]).join(', then ')}.${L.more ? L.more(left) : ''}`), 0);
}
const prayStep = k => lessonStep('prayer', k);
for (const sk in LESSON_STEPS) LESSON_GATE[sk] = () => false;

// ---------- thieving ----------
function startSteal(o) {
  const S = STALLS[o.k]; if (!S) return;
  if (lvl('thieving') < S.lvl) { msg(`You need a Thieving level of ${S.lvl} to steal from the ${S.name.toLowerCase()}.`); return; }
  if (!canHold(S.item === 'gem' ? 'uncut_sapphire' : S.item)) { msg('Your inventory is too full to hold any more.'); return; }
  // say so when a guard is close enough to see: you may still try your luck
  if (G.npcs.some(n => n.type === 'guard' && Math.max(Math.abs(n.x - o.x), Math.abs(n.y - o.y)) <= 3)) msg('A guard is close enough to see this stall. Wait for the guard to wander off, or you may get caught.', 'bad');
  P.action = { kind: 'steal', obj: o, cd: 2 };
}
function stealTick(a) {
  const o = a.obj, S = STALLS[o.k];
  if (o.dead) return; // wait for the stallholder to restock
  P.anim = G.tick; if (--a.cd > 0) return; a.cd = 2;
  const item = S.item === 'gem' ? rollGem() : S.item;
  if (!canHold(item)) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  // a guard close by may see you: wait for them to wander off
  const guard = G.npcs.find(n => n.type === 'guard' && Math.max(Math.abs(n.x - o.x), Math.abs(n.y - o.y)) <= 3);
  if (guard && Math.random() < Math.max(.1, .4 - (lvl('thieving') - S.lvl) * .006)) {
    face(guard, P.x, P.y); guard.still = G.tick + 10;
    msg('Guard: Oi! Hands off that stall, thief!', 'bad');
    const dmg = Math.min(P.hp, 1 + Math.floor(Math.random() * 2));
    P.hp -= dmg; P.lastHit = G.tick; P.hurtAt = performance.now(); splat(P, dmg); Sfx.play('hurt');
    P.stunUntil = G.tick + 6; fx(P.x, P.y, 'stun', 6); P.action = null; UI.dirty = true;
    if (P.hp <= 0) die();
    return;
  }
  addItem(item, 1); addXp('thieving', S.xp); Sfx.play('get'); fx(o.x, o.y, 'puff', 5);
  msg(`You steal ${an(ITEMS[item].name.toLowerCase())} from the ${S.name.toLowerCase()}.`, 'dim'); maybeMote('thieving', S.xp); lessonStep('thieving', 'stall');
  o.dead = G.tick + S.respawn; G.depleted.push(o);
}
// Goblin loot chests: pick the lock for coins and gems. Fumble it, and the goblins nearby come running.
const CHEST_LVL = 14;
function startPicklock(o) {
  if (o.dead) { msg('The chest is empty. The goblins will fill it again soon enough.'); return; }
  if (lvl('thieving') < CHEST_LVL) { msg(`You need a Thieving level of ${CHEST_LVL} to pick this lock.`); return; }
  if (invFree() === 0) { msg('Your inventory is too full to hold any more.'); return; }
  P.action = { kind: 'lock', obj: o, cd: 3 }; msg('You fiddle with the lock...', 'dim');
}
function lockTick(a) {
  const o = a.obj; if (o.dead) { P.action = null; return; }
  if (G.tick < P.stunUntil) return;
  P.anim = G.tick; if (--a.cd > 0) return; a.cd = 3;
  const chance = Math.min(.9, .3 + (lvl('thieving') - CHEST_LVL) * .015 + (invCount('lockpick') ? .2 : 0));
  if (Math.random() < chance) {
    const [id, n] = rollLoot(LOOT.gob_chest); giveItem(id, n); addXp('thieving', 45); Sfx.play('coin'); fx(o.x, o.y, 'level', 10);
    msg(`The lock clicks open. You find ${n > 1 ? n + ' ' + ITEMS[id].name.toLowerCase() : an(ITEMS[id].name.toLowerCase())}.`, 'quest');
    o.dead = G.tick + 80; G.depleted.push(o); P.action = null; maybeMote('thieving', 45); return;
  }
  msg('The lock jams and rattles loudly!', 'bad'); Sfx.play('miss');
  let n = 0;
  for (const m of G.mobs) if (!m.dead && m.type.startsWith('goblin') && Math.max(Math.abs(m.x - o.x), Math.abs(m.y - o.y)) <= 7) { m.target = true; n++; }
  if (n) msg('Goblin: Thief! THIEF! Get the pinkskin!', 'bad');
  P.action = null;
}
const NOTICES = [
  'WANTED: brave souls to clear the goblin camps: Redfang Camp in the hills to the north-east, and Mudfoot Camp to the south-east. The chief wears a tin crown. Reward: whatever he is carrying.',
  'LOST: one lockpick, somewhere near the goblin camp. If found, do NOT use it on the goblins\' loot chests. - N.',
  'Woodcutters! Birds are nesting in the trees this season. Keep an eye out for fallen nests: some hold more than eggs.',
  'Miners! Gems have been turning up in the mine. Gemcutter Ottilie cuts and buys them, and sells chisels if you want to cut your own.',
  'Fishermen: the shoals have been wandering. If your spot goes quiet, look for the ripples nearby.',
  'Firekeeper Ash says: any fire will take more logs. Stand by it and keep feeding it, and it will keep you busy all night.',
  'Folk tale: when you work hard, a little ember of Emberhollow sometimes rises from the work. Catch it quick, they say, and you learn twice as fast.',
  'The guards remind all citizens that stealing from the market stalls is a crime. They will be watching. Mostly.',
  'The old shrine in the Old Grove still answers prayers, for those who walk that far.',
];
// ---------- the island task board and the harbourmaster's sign-off ----------
// everything a newcomer does before leaving Tutorial Island: [what, done?]
function islandTasks() {
  const done = LESSONS.filter(([sk]) => P.lessons[sk] === 2).length, lq = QUESTS.filter(q => q.linked);
  return [[`First Steps, with Elder Maren in the square`, (P.quests.first || 0) >= 8],
    [`Every teacher's lesson (${done} of ${LESSONS.length} done)`, done === LESSONS.length],
    ...lq.map(q => [`${q.name}, with ${NPCS[q.linked.giver].name}`, (P.quests[q.id] || 0) >= q.done])];
}
function readTasks() {
  const t = islandTasks(), left = t.filter(x => !x[1]).length;
  UI.talk('Island task board', [t.map(([w, d]) => `${d ? '✔' : '○'} ${w}`).join('\n'),
    left ? `${left} still to do. When the list is done, Harbourmaster Quint on the east dock will sign you off.` : 'All done! Harbourmaster Quint on the east dock will sign you off.']);
}
// the Islander's trial: when the task board is done, Quint sets one last test before he signs you off. Beat a goblin,
// then bring him food, metal and wood for the voyage. Passing it earns the Islander's sash.
// states: 0 not started, 1 beat a goblin, 2 bring the supplies, 3 done
// food you cooked yourself: anything that heals and comes out of a Cooking recipe (bread, pies and roasts too, not just cooked_*)
const isCookedFood = id => !!(ITEMS[id] && ITEMS[id].heal && RECIPES.some(r => r.skill === 'cooking' && r.out[0] === id));
const GRAD_NEED = [[isCookedFood, 'something cooked to eat'], [id => id === 'bronze_bar', 'a bronze bar'], [id => id === 'logs', 'some logs']];
function harbourTalk() {
  const N = 'Harbourmaster Quint', left = islandTasks().filter(x => !x[1]), g = P.quests.grad || 0;
  if (g === 3 && graduated()) UI.talk(N, ['The ship to the mainland is ready whenever you are. Choose Sail to the mainland and I will take you across to the Southreach.', 'You can sail back here whenever you like, from the harbour there.']);
  else if (g === 3 || (P.flags.signedOff && !graduated())) UI.talk(N, ['You are signed off, sash and all. The ship to the mainland is ready, but I only take those who have finished every lesson on the island.', `You have ${lessonsLeft()} left. Your Quests tab lists them.`]);
  else if (left.length && !P.flags.signedOff) UI.talk(N, ['Off the island? Not yet, friend. Everyone finishes the task board in the square first.', 'You still have to do: ' + left.map(x => x[0].replace(/ \(.*\)/, '')).join('; ') + '.']);
  else if (g === 0) UI.talk(N, ['Let me see your list... every box ticked. Well done.', "One last thing before I sign you off: the Islander's trial. The mainland is not as kind as this place.",
    'First, beat the goblin chief. He keeps a hut in Redfang Camp, in the hills to the north-east.',
    'A warning, mind: he is a tough fight, much harder than his goblins, and he swings first. Do not go without food. Fill your bag with cooked food and eat whenever your health gets low, or he will knock you flat.',
    'Wear the best gear your teachers gave you, too. Then, once he is beaten, bring me supplies for the voyage: something cooked to eat, a bronze bar, and some logs.', "Do that, and you will wear the Islander's sash."],
    () => { P.quests.grad = 1; questMsg("Quest started: The Islander's trial. Beat the goblin chief in Redfang Camp. He is a tough fight: take plenty of cooked food!"); });
  else if (g === 1) UI.talk(N, ['Have you beaten the goblin chief yet? His hut is in Redfang Camp, in the hills to the north-east.', 'Remember: he hits hard. Take plenty of cooked food and eat whenever your health gets low. If he knocks you out, eat up, heal and try again.']);
  else {
    const miss = GRAD_NEED.filter(([f]) => !P.inv.some(s => s && f(s.id)));
    if (miss.length) { UI.talk(N, ['The chief himself, eh? Good. Now the supplies.', 'You still need to bring me ' + miss.map(m => m[1]).join(', ') + '.']); return; }
    UI.talk(N, ["Food, metal and wood: everything a traveller needs. You have passed the Islander's trial.", 'Here is your sash. Wear it with pride. I am signing you off: when the ship to the mainland sails, you will be on it.'], () => {
      for (const [f] of GRAD_NEED) { const s = P.inv.find(s => s && f(s.id)); removeItem(s.id, 1); }
      giveItem('islander_sash'); P.quests.grad = 3; P.flags.signedOff = 1; UI.dirty = true;
      questMsg("Quest complete: The Islander's trial! Harbourmaster Quint signs you off Tutorial Island."); if (!G.fast) Sfx.play('level'); fx(P.x, P.y, 'level', 30, '#2f8fd0');
    });
  }
}
// the practice pit, west of the Practice Yard: rats that bite first, somewhere safe to learn what danger feels like
const PIT = { x0: 22, y0: 53, x1: 24, y1: 57, gate: [23, 51] };
const inPit = (x, y) => x >= PIT.x0 && x <= PIT.x1 && y >= PIT.y0 && y <= PIT.y1;
// the toolmaker board: every common tool, which skill makes it and from what, and who sells one on the island
const TOOLS_BOARD = ['bronze_axe', 'bronze_pickaxe', 'tinderbox', 'knife', 'needle', 'chisel', 'saw', 'spade', 'trowel', 'small_net', 'snare'];
function readTools() {
  const line = id => {
    const it = ITEMS[id]; if (!it) return null;
    const r = RECIPES.find(r => r.out && r.out[0] === id), sh = Object.values(SHOPS).find(s => s.stock.includes(id));
    const one = ([i, n]) => { const nm = ITEMS[i].name.toLowerCase(); return n > 1 ? `${n} ${nm}${/s$/.test(nm) ? "" : "s"}` : /s$/.test(nm) ? nm : an(nm); };
    const made = r ? `${r.skill[0].toUpperCase() + r.skill.slice(1)} ${r.lvl}, from ${r.in.map(one).join(' and ')}` : 'found, not made';
    return `• ${it.name}: ${made}.${sh ? ' ' + sh.name + ' sells one.' : ''}`;
  };
  const all = TOOLS_BOARD.map(line).filter(Boolean), half = Math.ceil(all.length / 2);
  UI.talk('Toolmaker board', ['Every tool is made by a skill. Here you can buy them; out in the world you will make your own.', all.slice(0, half).join('\n'), all.slice(half).join('\n')]);
}
function readNotices() { const i = Math.floor(Math.random() * NOTICES.length); UI.talk('Notice board', [NOTICES[i], NOTICES[(i + 3) % NOTICES.length]]); }
function pickpocket(n) {
  const T = POCKETS[n.type], name = NPCS[n.type].name.toLowerCase();
  if (lvl('thieving') < T.lvl) { msg(`You need a Thieving level of ${T.lvl} to pick the ${name}'s pocket.`); return; }
  P.action = { kind: 'pick', npc: n, cd: 2 };
}
function pickTick(a) {
  const n = a.npc, T = POCKETS[n.type], name = NPCS[n.type].name.toLowerCase();
  if (G.tick < P.stunUntil) return;
  if (!adj(P.x, P.y, n.x, n.y)) { P.action = null; P.goal = { kind: 'npc', npc: n, opt: 1 }; return; }
  face(P, n.x, n.y); P.anim = G.tick;
  if (--a.cd > 0) return; a.cd = 2;
  if (!canHold('coins')) { msg('You have no room for any coins. Make some space first.'); P.action = null; return; }
  if (Math.random() < Math.min(.95, .5 + (lvl('thieving') - T.lvl) * .012)) {
    addItem('coins', T.coins); addXp('thieving', T.xp); Sfx.play('coin'); msg(`You pick the ${name}'s pocket.`, 'dim'); lessonStep('thieving', 'pocket');
    return;
  }
  const dmg = Math.min(P.hp, 1 + Math.floor(Math.random() * T.hit));
  face(n, P.x, P.y); n.still = G.tick + 10;
  msg(`You fail to pick the ${name}'s pocket.`); msg(`${NPCS[n.type].name}: What do you think you're doing?!`, 'bad');
  P.hp -= dmg; P.lastHit = G.tick; P.hurtAt = performance.now(); splat(P, dmg); Sfx.play('hurt');
  P.stunUntil = G.tick + 8; fx(P.x, P.y, 'stun', 6); UI.dirty = true;
  if (P.hp <= 0) { die(); return; }
  if (P.hp <= T.hit * 2 + 1) { msg('You are too hurt to keep trying. Eat something first.'); P.action = null; }
}

// ---------- monsters ----------
function makeMob(s) { const d = s.def || MOBS[s.type]; return { type: s.type, def: d, x: s.x, y: s.y, sx: s.x, sy: s.y, hp: d.hp, hpMode: 'c', target: false, cd: 0, dead: false, respawn: 0, trail: [[s.x, s.y]], dir: 2, lastHit: -99, swing: 0, hurtAt: -1e9 }; }
function mobFree(m, x, y) {
  if (World.blocked(x, y) || (x === P.x && y === P.y)) return false;
  { const go = World.obj(x, y); if (go && go.t === 'gate' && !(m && m.role)) return false; } // animals never wander out through a gate, open or not (townsfolk do)
  for (const o of G.mobs) if (o !== m && !o.dead && o.x === x && o.y === y) return false;
  for (const n of G.npcs) if (n !== m && n.x === x && n.y === y) return false;
  return true;
}
function mobStep(m, dx, dy) {
  const tries = dx && dy ? [[dx, dy], [dx, 0], [0, dy]] : [[dx, dy]];
  for (const [a, b] of tries) {
    if (!a && !b) continue;
    if (a && b && (World.blocked(m.x + a, m.y) || World.blocked(m.x, m.y + b))) continue;
    if (mobFree(m, m.x + a, m.y + b)) { m.x += a; m.y += b; m.trail.push([m.x, m.y]); m.dir = dirOf(a, b, m.dir); return true; }
  }
  return false;
}
// Some villagers have work to do and stay at it, facing their workplace: x, y and what they are doing.
const NPC_WORK = { smith: [66, 54, 'smith'], cook: [43, 52, 'stir'], fisher: [59, 73, 'rod'], tanner: [72, 55, 'craft'] };
// ---------- village life ----------
// Traders keep to their own buildings: mostly at their counter or workplace, now and then off to tidy a shelf,
// stoke the furnace or check a barrel. Townsfolk outside go about their day: shopping, popping home, strolling,
// stopping to chat with each other. Guards walk their rounds. Teachers and quest givers stay near their spot.
const TRADERS = new Set(['banker', 'shopkeeper', 'smith', 'cook', 'tanner']);
const CHORE = { anvil: 'smith', furnace: 'smelt', range: 'stir', fireplace: 'stir', pots: 'stir', workbench: 'craft', leatherbench: 'craft', hiderack: 'craft', grindstone: 'craft', rack: 'reach', shelf: 'reach', cupboard: 'reach', chest: 'kneel', barrel: 'reach', crate: 'kneel', counter: 'reach', bank: 'reach', bed: 'reach', table: 'reach' };
const PATROL = [[49, 45], [56, 49], [60, 47], [66, 47], [70, 48], [66, 58], [58, 60], [52, 58], [48, 48], [52, 44]];
const CHATTER = ['Morning!', 'Have you heard?', 'Bread was dear today.', 'Fine weather.', 'Goblins again, they say.', 'Ha! No!', 'Really?', 'Off to the market.', 'How is the family?', 'Mind the guards.', 'Fish are biting, Gil says.', 'My roof leaks.', 'See you at the inn.', 'True enough.', 'Well, I never.'];
const floorAt = (x, y) => { const t = World.get(x, y); return t === World.T.WOOD || t === World.T.STONE; };
const bldAt = (x, y) => World.buildings.find(b => b.tiles.has(World.idx(x, y)));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// a tile a person could stand on: walkable, nobody there, not a door
const isDoorOf = (b, x, y) => !!b && ((b.dx === x && b.dy === y) || (!!b.door2 && b.door2[0] === x && b.door2[1] === y));
function standable(x, y, n) { const b = bldAt(x, y); return !World.blocked(x, y) && !isDoorOf(b, x, y) && mobFree(n, x, y); }
function lifeInit() {
  G.lifeInit = true;
  const B = World.buildings, homes = [7, 8, 9, 10], shops = [0, 1, 2, 3, 4, 6], vill = [];
  for (const n of G.npcs) {
    n.path = null; n.wait = 0; n.work = undefined;
    if (TRADERS.has(n.type)) {
      const b = bldAt(n.hx, n.hy); if (!b) continue;
      const nw = NPC_WORK[n.type], stations = [];
      // their own place: the counter or the workplace, facing the door so customers are greeted
      stations.push({ x: n.hx, y: n.hy, home: true, work: nw ? { kind: nw[2], tool: nw[2] === 'smith' ? 'hammer' : null, face: [nw[0], nw[1]] } : null, face: [b.dx, b.dy] });
      for (const i of b.tiles) {
        const o = World.objs[i]; if (!o || !CHORE[o.t]) continue;
        for (const [a, c] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
          const x = o.x + a, y = o.y + c;
          if (!b.tiles.has(World.idx(x, y)) || !floorAt(x, y) || World.blocked(x, y) || isDoorOf(b, x, y) || stations.some(s => s.x === x && s.y === y)) continue;
          const k = CHORE[o.t]; stations.push({ x, y, work: { kind: k, tool: k === 'smith' ? 'hammer' : null, face: [o.x, o.y] } }); break;
        }
      }
      n.role = 'trader'; n.bld = b; n.stations = stations; n.wait = G.tick + rnd(5, 30);
      n.work = stations[0].work; continue;
    }
    if (n.type === 'stallholder' || n.type === 'gemtrader') { n.role = 'seller'; const o = stallOf(n); face(n, o ? 2 * o.x - n.x : 56, o ? 2 * o.y - n.y : 46); continue; }
    if (n.type === 'villager' && n.hy > 96) { n.role = 'folk'; n.town = TOWNS.larkford; n.homeB = bldAt(...n.town.homes[vill.length % n.town.homes.length]); vill.push(n); n.wait = G.tick + rnd(2, 20); }
    else if (n.type === 'villager') { n.role = 'folk'; n.homeB = B[homes[vill.length % homes.length]]; vill.push(n); n.wait = G.tick + rnd(2, 20); }
    else if (n.type === 'farmer') { n.role = 'farmer'; n.wait = G.tick + rnd(2, 20); }
    else if (n.type === 'guard') { n.role = 'guard'; n.leg = Math.floor(Math.random() * PATROL.length); n.wait = G.tick + rnd(2, 10); }
  }
  G.shopsB = shops.map(i => B[i]);
  // spread everyone out over the village, so they are not all standing in the square when you arrive:
  // some at home, some in the shops, some out on the streets; at night they are already in bed
  for (const n of G.npcs) {
    if (!n.role || n.role === 'trader' || n.role === 'seller') continue;
    let t = null;
    if (G.isNight) { const s = bedFor(n); if (s) { n.x = s.stand[0]; n.y = s.stand[1]; n.trail = [[n.x, n.y]]; n.target = { sleep: s }; npcArrive(n); continue; } }
    const r = Math.random();
    if (n.role === 'guard') { const [x, y] = PATROL[n.leg]; t = spotNear(x, y, 1, n); }
    else if (n.role === 'farmer') t = spotNear(n.hx, n.hy, 6, n, (x, y) => World.get(x, y) !== World.T.WATER);
    else if (n.town) t = spotNear(n.town.x, n.town.y, n.town.r, n, n.town.ok);
    else if (r < .3) t = spotIn(n.homeB, n);
    else if (r < .55) t = spotIn(G.shopsB[Math.floor(Math.random() * G.shopsB.length)], n);
    else t = spotNear(56, 48, 13, n, (x, y) => World.get(x, y) === World.T.COBBLE || World.get(x, y) === World.T.PATH);
    const street = () => spotNear(56, 48, 13, n, (x, y) => World.get(x, y) === World.T.COBBLE || World.get(x, y) === World.T.PATH);
    for (let k = 0; k < 4 && !(t && World.findPath(t[0], t[1], (x, y) => Math.abs(x - 56) + Math.abs(y - 48) < 3)); k++) t = n.role === 'folk' ? street() : null;
    if (t) { n.x = t[0]; n.y = t[1]; n.trail = [[n.x, n.y]]; }
    n.wait = G.tick + rnd(3, 25);
  }
}
// pick a free floor tile inside a building, near (x, y) if given
function spotIn(b, n, x, y) {
  const c = []; for (const i of b.tiles) { const tx = i % World.W, ty = (i / World.W) | 0; if (floorAt(tx, ty) && standable(tx, ty, n) && Math.max(Math.abs(tx - b.dx), Math.abs(ty - b.dy)) > 1 && (x == null || Math.max(Math.abs(tx - x), Math.abs(ty - y)) <= 3)) c.push([tx, ty]); }
  if (!c.length && x != null) return spotIn(b, n);
  return c.length ? c[Math.floor(Math.random() * c.length)] : null;
}
function spotNear(x, y, r, n, ok) {
  for (let k = 0; k < 30; k++) { const tx = x + rnd(-r, r), ty = y + rnd(-r, r); if (!bldAt(tx, ty) && standable(tx, ty, n) && (!ok || ok(tx, ty))) return [tx, ty]; }
  return null;
}
function goTo(n, t) { if (!t) return false; const p = World.findPath(n.x, n.y, (x, y) => x === t[0] && y === t[1], undefined, undefined, true); if (!p || !p.length) return false; n.path = p; n.stuck = 0; return true; }
function say(n, text) { n.say = text; n.sayAt = performance.now(); }
// rain: most folk have an umbrella and carry on with their day under it; the rest (about a quarter) make for the
// nearest roof (their home, a shop or a neighbour's), hands over their heads, and wait it out
function rainShy(n) {
  if (n.umb == null) n.umb = Math.random() < .75;
  return G.raining && !n.umb && (n.role === 'folk' || n.role === 'farmer');
}
function seekShelter(n) {
  const here = (b) => b ? Math.hypot(b.dx - n.x, b.dy - n.y) : 1e9;
  const cands = [n.homeB, ...(G.shopsB || []), ...(n.town ? n.town.homes.map(h => bldAt(...h)) : [])].filter(Boolean).sort((a, b) => here(a) - here(b));
  for (const b of cands.slice(0, 4)) { const s = spotIn(b, n); if (s && goTo(n, s)) { n.target = { linger: [30, 70], shelter: true }; return true; } }
  // no room to go into: stand under a lean-to over someone's door or beside a market stall, out of the rain
  const spot = coverSpot(n);
  if (spot && goTo(n, spot)) { n.target = { linger: [30, 70], shelter: true }; return true; }
  n.umb = true; return false; // nowhere to go: out comes the umbrella
}
// the dry places outdoors: the three tiles in front of each door (under its lean-to or porch) and the tiles beside the
// market stalls (under their canopies)
function coverTiles() {
  if (G.cover) return G.cover;
  const c = G.cover = new Set();
  for (const b of World.buildings) {
    if (b.level || !b.door) continue;
    for (const [ox, oy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const fx = b.door[0] + ox, fy = b.door[1] + oy; if (b.tiles.has(World.idx(fx, fy))) continue;
      for (const s of [-1, 0, 1]) { const tx = fx + (oy ? s : 0), ty = fy + (ox ? s : 0); if (!bldAt(tx, ty)) c.add(World.idx(tx, ty)); }
      break;
    }
  }
  for (let y = 0; y < World.H; y++) for (let x = 0; x < 146; x++) { const o = World.obj(x, y); if (o && o.t === 'stall') for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!bldAt(x + a, y + b)) c.add(World.idx(x + a, y + b)); }
  return c;
}
function coverSpot(n) {
  const c = coverTiles(), taken = new Set(G.npcs.filter(m => m !== n).map(m => World.idx(...(m.path && m.path.length ? m.path[m.path.length - 1] : [m.x, m.y]))));
  let best = null, bd = 26;
  for (const i of c) { const x = i % World.W, y = (i / World.W) | 0, d = Math.hypot(x - n.x, y - n.y); if (d < bd && !taken.has(i) && standable(x, y, n)) { bd = d; best = [x, y]; } }
  return best;
}
// choose what a townsperson does next
function nextErrand(n) {
  n.work = null; n.chat = null;
  if (rainShy(n)) { if (bldAt(n.x, n.y) || coverTiles().has(World.idx(n.x, n.y))) { n.target = { linger: [20, 40], shelter: true }; npcArrive(n); return; } if (seekShelter(n)) return; }
  if (n.role === 'trader') {
    const atHome = n.x === n.hx && n.y === n.hy, s = atHome && n.stations.length > 1 && Math.random() < .55 ? n.stations[1 + Math.floor(Math.random() * (n.stations.length - 1))] : n.stations[0];
    n.target = s; if (n.x === s.x && n.y === s.y) npcArrive(n); else if (!goTo(n, [s.x, s.y])) { n.wait = G.tick + 6; }
    return;
  }
  if (n.role === 'guard') { n.leg = (n.leg + 1) % PATROL.length; const [x, y] = PATROL[n.leg]; n.target = { linger: [4, 10] }; if (!goTo(n, spotNear(x, y, 1, n) || [x, y])) n.wait = G.tick + 4; return; }
  const r = Math.random();
  if (n.role === 'farmer') {
    // mostly out in the fields, now and then into the village to buy something
    if (r < .8) { n.target = { linger: [6, 18], work: 'kneel' }; if (!goTo(n, spotNear(n.hx, n.hy, 6, n, (x, y) => World.get(x, y) !== World.T.WATER))) n.wait = G.tick + 5; }
    else { const b = G.shopsB[Math.floor(Math.random() * 3)], tr = G.npcs.find(t => t.bld === b); n.target = { linger: [8, 20] }; if (!goTo(n, spotIn(b, n, tr && tr.hx, tr && tr.hy))) n.wait = G.tick + 5; }
    return;
  }
  // villagers: first, a tune being played nearby draws a crowd
  if (typeof listenTo === 'function' && listenTo(n)) return;
  // Kettleby's folk keep to their own town: the square, the shops, a chat
  if (n.town) {
    const T = n.town;
    if (r < .35) { const b = bldAt(...T.homes[Math.floor(Math.random() * T.homes.length)]); n.target = { linger: [8, 22] }; if (b && goTo(n, spotIn(b, n))) return; }
    if (r < .55) { const mate = shuffle(G.npcs.filter(m => m !== n && m.town === T && !m.chat && !(m.target && m.target.chat) && !bldAt(m.x, m.y) && !bldAt(n.x, n.y)))[0];
      const t = mate && [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [mate.x + a, mate.y + b]).find(([x, y]) => standable(x, y, n));
      if (t && goTo(n, t)) { n.target = { chat: mate }; mate.wait = G.tick + n.path.length + 4; mate.path = null; mate.work = null; return; } }
    n.target = { linger: [5, 16] }; if (!goTo(n, spotNear(T.x, T.y, T.r, n, T.ok))) n.wait = G.tick + 4; return;
  }
  if (r < .3) { // find someone out and about to chat with: they stop and wait while you walk over
    const mate = shuffle(G.npcs.filter(m => m !== n && m.role === 'folk' && !m.chat && !(m.target && m.target.chat) && !bldAt(m.x, m.y) && !bldAt(n.x, n.y) && Math.max(Math.abs(m.x - n.x), Math.abs(m.y - n.y)) <= 16))[0];
    if (mate) {
      const t = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]].map(([a, b]) => [mate.x + a, mate.y + b]).find(([x, y]) => standable(x, y, n));
      if (t && goTo(n, t)) { n.target = { chat: mate }; mate.wait = G.tick + n.path.length + 4; mate.path = null; mate.work = null; return; }
    }
  }
  if (r < .6) { const b = G.shopsB[Math.floor(Math.random() * G.shopsB.length)], tr = G.npcs.find(t => t.bld === b); n.target = { linger: [8, 24] }; if (goTo(n, spotIn(b, n, tr && tr.hx, tr && tr.hy))) return; }
  if (r < .7) { const stalls = G.npcs.filter(m => m.role === 'seller').map(stallOf).filter(o => o && Math.abs(o.y - n.y) < 30), o = stalls[Math.floor(Math.random() * stalls.length)];
    if (o) { const f = stallFront(o); n.target = { linger: [5, 12], face: [o.x, o.y] }; if (goTo(n, standable(f[0], f[1], n) ? f : spotNear(f[0], f[1], 1, n))) return; } }
  if (r < .85) { n.target = { linger: [25, 60] }; if (goTo(n, spotIn(n.homeB, n))) return; }
  n.target = { linger: [4, 12] }; if (!goTo(n, spotNear(56, 48, 9, n))) n.wait = G.tick + 4;
}
// reached the end of the walk: settle in to whatever comes next
function npcArrive(n) {
  const t = n.target || {}; n.path = null;
  // the stairs, as you take them: the foot of the stairs in the common room, then you are at the top (and the other way)
  if (t.climb) { n.x = INN_TOP[0]; n.y = INN_TOP[1]; n.trail = [[n.x, n.y]]; n.target = { sleep: t.sleep }; if ((n.x === t.sleep.stand[0] && n.y === t.sleep.stand[1]) || !goTo(n, t.sleep.stand)) npcArrive(n); return; }
  if (t.descend) { n.x = INN_FOOT[0]; n.y = INN_FOOT[1]; n.trail = [[n.x, n.y]]; n.target = null; n.wait = G.tick + rnd(1, 6); return; }
  if (t.sleep) { const s = t.sleep; n.sleep = s; n.work = { kind: 'sleep', bed: s.bed ? [s.bed.x, s.bed.y] : null, top: s.top }; n.wait = 1e9; return; }
  if (n.role === 'trader') { n.work = t.work || null; if (!t.work) face(n, t.face[0], t.face[1]); n.wait = G.tick + (t.home ? rnd(25, 60) : rnd(8, 18)); return; }
  if (t.chat) {
    const m = t.chat; if (Math.max(Math.abs(m.x - n.x), Math.abs(m.y - n.y)) > 1 || m.chat) { n.wait = G.tick + 2; return; }
    const until = G.tick + rnd(10, 20); n.chat = { with: m, until }; m.chat = { with: n, until }; m.path = null; m.wait = until + 1; n.wait = until + 1;
    face(n, m.x, m.y); face(m, n.x, n.y); n.work = { kind: 'talk', face: [m.x, m.y] }; m.work = { kind: 'talk', face: [n.x, n.y] }; say(n, CHATTER[Math.floor(Math.random() * CHATTER.length)]); return;
  }
  if (t.tip && typeof tipPerformer === 'function') { tipPerformer(n); return; }
  if (t.face) face(n, t.face[0], t.face[1]);
  n.work = t.work ? { kind: t.work } : null;
  n.wait = G.tick + rnd(...(t.linger || [4, 10]));
}
// what each of the four market stalls in the square sells: small, cheap things (food for the road, trinkets, cloth)
const STALL_WARES = {
  '54,45': { shop: 'stall_fruit', who: 'Fruit seller', lines: ['Apples, berries, nuts from the hazel copse, and honeycomb when the bees are kind.', 'An apple a day, they say. I say two.'] },
  '59,45': { shop: 'stall_baker', who: 'Baker', lines: ['Bread from my own oven this morning, and shrimp cooked fresh. Something for the road?', 'Mind the crust, it bites back.'] },
  '54,48': { shop: 'stall_trinkets', who: 'Trinket seller', lines: ['Beads, rings, a candle for a dark night, a cap for a cold one. Little things, but they make a day.', 'That copper ring would suit you. Everyone says so. I say so.'] },
  '59,48': { shop: 'stall_cloth', who: 'Clothier', lines: ['Wool and linen, thread and needles, and a scarf or two if the wind is up.', 'Spin your own and you will not need me. Until then, here I am.'] },
};
SHOPS.stall_fruit = { name: 'Fruit Stall', stock: ['apple', 'crab_apple', 'berries', 'hazelnuts', 'honeycomb'] };
SHOPS.stall_baker = { name: "Baker's Stall", stock: ['bread', 'cooked_shrimp', 'barley_ale'] };
SHOPS.stall_trinkets = { name: 'Trinket Stall', stock: ['glass_bead', 'copper_ring', 'tallow_candle', 'wool_cap', 'wool_gloves'] };
SHOPS.stall_cloth = { name: "Clothier's Stall", stock: ['wool', 'linen_thread', 'needle', 'wool_cloth', 'wool_scarf'] };
function stallWares(n) { const o = stallOf(n); return o ? STALL_WARES[o.x + ',' + o.y] : null; }
// the stall a stallholder stands behind
function stallOf(n) { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = World.obj(n.hx + a, n.hy + b); if (o && o.t === 'stall') return o; } return null; }
// the customer's side of a stall: the tile in front of it, towards the middle of the square
function stallFront(o) { if (o.y >= 96) return [o.x, o.y + 1]; const ax = 56.5 - o.x, ay = 46.5 - o.y, l = Math.hypot(ax, ay); return [o.x + Math.round(ax / l), o.y + Math.round(ay / l)]; }
// ---------- night: townsfolk go home to bed ----------
// Villagers sleep in their own cottages, farmers and guards bed down at the inn. The first to bed gets the bed;
// anyone else rolls out a bedroll on the floor. They get up again in the morning.
// Kettleby: the square round the bandstand, and the shops its folk drop into
const TOWNS = { larkford: { x: 60, y: 103, r: 7, homes: [[52, 95], [66, 94], [48, 108], [72, 108], [59, 114]], ok: (x, y) => World.get(x, y) !== World.T.WATER } };
// The inn's beds are bunks in the bunk room upstairs (a place of its own, see World.INN_UP): two to a bunk, the
// second up the ladder. Guests walk to the foot of the stairs and arrive at the top, as you do.
const INN_FOOT = [47, 54], INN_TOP = [151, 4], upstairs = n => n.x >= 140 && n.y < 20;
function bunkFor(n) {
  const up = World.buildings.find(q => q.upper); if (!up) return null;
  G.bunks = G.bunks || new Map();
  for (const i of up.tiles) {
    const o = World.objs[i]; if (!o || o.t !== 'bunk') continue;
    const who = G.bunks.get(o) || []; if (who.length >= 2) continue;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = o.x + a, y = o.y + c; if (!up.tiles.has(World.idx(x, y)) || !floorAt(x, y) || !standable(x, y, n)) continue;
      who.push(n); G.bunks.set(o, who); return { stand: [x, y], bed: o, bunk: true, top: who.length === 2 ? 1.05 : .45 };
    }
  }
  return null;
}
// give a bed (or a place in a bunk) back
function freeBed(n, s) {
  if (!s || !s.bed) return;
  if (s.bunk) { const who = (G.bunks && G.bunks.get(s.bed)) || [], i = who.indexOf(n); if (i >= 0) who.splice(i, 1); }
  else G.beds && G.beds.delete(s.bed);
}
function bedFor(n) {
  const b = n.role === 'folk' ? n.homeB : World.buildings[3];
  if (!b) return null;
  G.beds = G.beds || new Map();
  if (b === World.buildings[3]) { const s = bunkFor(n); if (s) return s; }
  for (const i of b.tiles) {
    const o = World.objs[i]; if (!o || o.t !== 'bed' || G.beds.has(o)) continue;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = o.x + a, y = o.y + c; if (b.tiles.has(World.idx(x, y)) && floorAt(x, y) && standable(x, y, n)) { G.beds.set(o, n); return { stand: [x, y], bed: o }; }
    }
  }
  const t = spotIn(b, n) || spotIn(World.buildings[3], n); return t ? { stand: t } : null; // a full cottage: a bedroll at the inn
}
function goToBed(n) {
  n.chat && n.chat.with && (n.chat.with.chat = null); n.chat = null; n.work = null;
  const s = bedFor(n);
  if (!s) { const t = n.town && spotIn(n.homeB, n); if (t && goTo(n, t)) { n.target = { sleep: { stand: t } }; return; } n.wait = G.tick + 10; return; }
  // a bunk upstairs: first to the foot of the stairs, then up
  if (s.bunk && !upstairs(n)) { n.target = { sleep: s, climb: true }; if (n.x === INN_FOOT[0] && n.y === INN_FOOT[1]) { npcArrive(n); return; } if (goTo(n, INN_FOOT)) return; }
  n.target = { sleep: s }; if (n.x === s.stand[0] && n.y === s.stand[1]) { npcArrive(n); return; }
  if (goTo(n, s.stand)) return;
  // no way to that spot (furniture in the way): find a corner at the inn instead
  freeBed(n, s);
  for (let k = 0; k < 6; k++) { const t = spotIn(World.buildings[3], n); if (t && goTo(n, t)) { n.target = { sleep: { stand: t } }; return; } }
  n.target = null; n.wait = G.tick + 10;
}
function wakeUp(n) {
  freeBed(n, n.sleep);
  n.sleep = null; n.work = null; n.target = null; n.wait = G.tick + rnd(1, 12);
  // up in the bunk room: back to the top of the stairs and down
  if (upstairs(n)) { n.target = { descend: true }; if ((n.x === INN_TOP[0] && n.y === INN_TOP[1]) || !goTo(n, INN_TOP)) npcArrive(n); }
}
function lifeStep(n) {
  if (n.role !== 'trader') {
    if (G.isNight && !n.sleep && !(n.target && n.target.sleep)) { goToBed(n); return; }
    if (!G.isNight && (n.sleep || (n.target && n.target.sleep))) { if (n.target && n.target.sleep && !n.sleep) freeBed(n, n.target.sleep); n.path = null; wakeUp(n); return; }
    if (n.sleep) return;
  }
  if (n.chat) {
    if (G.tick >= n.chat.until) { n.chat = null; n.work = null; return; }
    const other = n.chat.with, quiet = now => now - (n.sayAt || -1e9) > 2600 && now - (other.sayAt || -1e9) > 2600;
    if (quiet(performance.now()) && Math.random() < .3) say(n, CHATTER[Math.floor(Math.random() * CHATTER.length)]);
    return;
  }
  if (n.path && n.path.length) {
    const [x, y] = n.path[0], a = x - n.x, b = y - n.y;
    if (Math.abs(a) > 1 || Math.abs(b) > 1) { n.path = null; return; }
    // a closed gate in the way: lift the latch and swing it open (that takes a step), and shut it again once through
    { const go = World.obj(x, y); if (go && go.t === 'gate' && !go.open) { go.open = true; go.npc = n; face(n, x, y); return; } }
    // if someone has been in the way for a while, squeeze past them rather than stand there all day
    const free = mobFree(n, x, y) || (n.stuck > 5 && !World.blocked(x, y));
    if (free && !(a && b && (World.blocked(n.x + a, n.y) || World.blocked(n.x, n.y + b)))) {
      const was = World.obj(n.x, n.y);
      n.x = x; n.y = y; n.trail.push(n.path[0]); n.dir = dirOf(a, b, n.dir); n.path.shift(); n.stuck = 0;
      if (was && was.t === 'gate' && was.npc === n) { was.open = false; was.npc = null; }
      if (!n.path.length) npcArrive(n);
    } else if (++n.stuck === 4) { if (n.path.length <= 2 && !(n.target && n.target.sleep)) npcArrive(n); else { const end = n.path[n.path.length - 1], st = n.stuck; if (!goTo(n, end)) npcArrive(n); else n.stuck = st; } }
    return;
  }
  if (G.tick >= n.wait) nextErrand(n);
}
// Villagers potter about near their spot, and stop to face you when you come to talk.
function npcsTick() {
  // night falls when the sky is well dark, and ends once it is getting light (a little either way, so nobody dithers at dusk)
  const nv = typeof Render !== 'undefined' ? Render.night : 0;
  if (nv > .6) G.isNight = true; else if (nv < .3 || G.isNight === undefined) G.isNight = nv > .45;
  // (the daily round of jobs, homes and beds is laid out for the island's village: on the mainland folk just potter)
  if (!G.lifeInit) { if (World.land === 'island') lifeInit(); else G.lifeInit = true; }
  G.raining = typeof Render !== 'undefined' && Render.raining;
  for (const n of G.npcs) {
    n.trail = [[n.x, n.y]];
    const busy = (P.goal && P.goal.npc === n) || (P.action && P.action.npc === n) || (UI.dlg && UI.dlg.npc === n) || n.still > G.tick;
    // caught out when the rain starts: drop the errand and go in
    if (n.role && !busy && rainShy(n) && !bldAt(n.x, n.y) && !coverTiles().has(World.idx(n.x, n.y)) && !(n.target && n.target.shelter)) { n.path = null; n.chat = null; n.work = null; if (!seekShelter(n)) n.wait = 0; }
    if (n.role === 'seller') { if (!busy) { const o = stallOf(n); if (o) face(n, 2 * o.x - n.x, 2 * o.y - n.y); } continue; }
    if (n.role) { if (!busy) lifeStep(n); else if (n.chat) { n.chat.with.chat = null; n.chat = null; n.work = null; } continue; }
    if (NPC_WORK[n.type]) continue;
    if (busy) { n.path = null; continue; }
    if (amble(n) || Math.random() > .04) continue;
    if (!ambleNear(n, n.hx, n.hy, 2) && Math.random() < .5) n.dir = Math.floor(Math.random() * 8);
  }
}
// A short walk for an animal or an idle villager: one tile a tick along a route from the pathfinder, which carries the
// exact straight-line spots the drawing follows (World.findPath), so they turn and walk like you do.
function amble(e) {
  if (!e.path || !e.path.length) return false;
  const st = e.path[0], a = st[0] - e.x, b = st[1] - e.y;
  if (Math.abs(a) > 1 || Math.abs(b) > 1 || !mobFree(e, st[0], st[1]) || (a && b && (World.blocked(e.x + a, e.y) || World.blocked(e.x, e.y + b)))) { e.path = null; return false; }
  e.x = st[0]; e.y = st[1]; e.trail.push(st); e.dir = dirOf(a, b, e.dir); e.path.shift();
  if (!e.path.length) e.path = null;
  return true;
}
function ambleTo(e, tx, ty, max) {
  const p = World.findPath(e.x, e.y, (x, y) => x === tx && y === ty, undefined, undefined, false, max);
  if (!p || !p.length || p.length > max || p.some(([x, y]) => { const o = World.obj(x, y); return o && o.t === 'gate'; })) return false;
  e.path = p; return amble(e);
}
function ambleNear(e, hx, hy, r) {
  for (let k = 0; k < 3; k++) {
    const tx = hx + Math.floor(Math.random() * (2 * r + 1)) - r, ty = hy + Math.floor(Math.random() * (2 * r + 1)) - r;
    if (Math.max(Math.abs(tx - e.x), Math.abs(ty - e.y)) < 2 || !mobFree(e, tx, ty)) continue;
    const p = World.findPath(e.x, e.y, (x, y) => x === tx && y === ty, undefined, undefined, false, r + 2);
    if (!p || !p.length || p.length > r * 2 + 2 || p.some(([x, y]) => Math.max(Math.abs(x - hx), Math.abs(y - hy)) > r || (World.obj(x, y) && World.obj(x, y).t === 'gate'))) continue;
    e.path = p; return amble(e);
  }
  return false;
}
function mobsTick() {
  const cb = combatLevel();
  for (const m of G.mobs) {
    m.trail = [[m.x, m.y]];
    if (m.dead) { if (G.tick >= m.respawn) { m.dead = false; m.x = m.sx; m.y = m.sy; m.hp = mobMaxHp(m); m.hpMode = actOn() ? 'a' : 'c'; m.trail = [[m.x, m.y]]; } continue; }
    if (m.def.still) { m.target = false; if (m.hp < m.def.hp && G.tick % 4 === 0) m.hp++; continue; }
    if (m.cd > 0) m.cd--;
    const dx = P.x - m.x, dy = P.y - m.y, d = Math.max(Math.abs(dx), Math.abs(dy));
    const home = Math.max(Math.abs(m.x - m.sx), Math.abs(m.y - m.sy));
    if (!m.target && m.def.aggro && d <= 3 && (m.def.pit || cb <= m.def.lvl * 2)) m.target = true;
    if (m.target) {
      m.path = null;
      if (Combat.on) continue; // action combat moves and swings it every frame instead (js/combat.js)
      if (home > 12 || d > 10) { m.target = false; continue; }
      if (adj(m.x, m.y, P.x, P.y)) { face(m, P.x, P.y); if (m.cd <= 0) { mobAttack(m); m.cd = m.def.speed; } }
      else if (d === 0) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (mobStep(m, a, b)) break; }
      else if (Math.abs(dx) === 1 && Math.abs(dy) === 1) { if (!mobStep(m, dx, 0)) mobStep(m, 0, dy); }
      else mobStep(m, Math.sign(dx), Math.sign(dy));
    } else {
      if (m.hp < mobMaxHp(m) && G.tick % 8 === 0) m.hp = Math.min(mobMaxHp(m), m.hp + (actOn() ? ACT_HP : 1));
      // wandering: a short, unhurried walk to a spot near home along a proper route (drawn as smoothly as you are),
      // a rest, then another; a long way from home it walks straight back the same way
      if (amble(m)) continue;
      if (home > m.def.wander) { if (!ambleTo(m, m.sx, m.sy, 30) && !mobStep(m, Math.sign(m.sx - m.x), Math.sign(m.sy - m.y)) && Math.random() < .5) mobStep(m, Math.floor(Math.random() * 3) - 1, Math.floor(Math.random() * 3) - 1); }
      else if (Math.random() < .05) ambleNear(m, m.sx, m.sy, m.def.wander);
    }
  }
}

// ---------- the tick ----------
function arrive(g) {
  const t = goalPos(g);
  if (g.kind === 'mob') return;
  P.goal = null; P.path = [];
  if (g.kind === 'ground') {
    const i = G.ground.indexOf(g.item); if (i < 0) return;
    const got = addItem(g.item.id, g.item.n);
    if (got >= g.item.n) G.ground.splice(i, 1); else { g.item.n -= got; msg('Your inventory is too full to pick that up.'); }
    if (got) Sfx.play('get');
    return;
  }
  face(P, t.x, t.y);
  if (g.kind === 'npc') { if (!POCKETS[g.npc.type] || NPCS[g.npc.type].opts[g.opt] !== 'Pickpocket') { face(g.npc, P.x, P.y); g.npc.still = G.tick + 15; } NPCS[g.npc.type].act[g.opt](g.npc); if (UI.dlg) UI.dlg.npc = g.npc; return; }
  const o = g.obj;
  switch (o.t) {
    case 'tree': case 'rock': case 'fish': startGather(o); break;
    case 'berrybush': case 'mushrooms': case 'herbpatch': case 'nutbush': case 'flowerpatch': case 'crabtree': case 'emberroot': startGather(o); break;
    case 'fire': if (g.opt === 'feed') startFeed(o); else UI.openMake(o); break;
    case 'furnace': case 'anvil': case 'range': case 'workbench': case 'leatherbench': UI.openMake(o); break;
    case 'altar': case 'shrine': prayAt(o, g.opt); break;
    case 'gob_chest': startPicklock(o); break;
    case 'taskboard': readTasks(); break;
    case 'toolboard': readTools(); break;
    case 'stall': startSteal(o); break;
    case 'patch': useFarmPatch(o, g.seed); break;
    case 'herbtable': if (!invCount('pestle')) msg('You need a pestle and mortar to mix potions. Apothecary Sorrel sells them.'); else UI.openMake(o); break;
    case 'agilog': case 'agilnet': case 'agilrope': case 'agilwall': startAgility(o); break;
    default: if (XOBJ[o.t]) XOBJ[o.t].use(o, g); break;
    case 'bank': UI.openBank(); break;
    case 'ladder':
      if (o.k === 'down') { teleport(155, 48); msg('You climb down into the dark.'); } else { teleport(21, 120); msg('You climb back up into Gloomdell.'); }
      break;
  }
}
// ---------- joystick movement and the action button ----------
// With the joystick you move freely, every frame, in exactly the direction you push: P.fx/P.fy hold your real position,
// and P.x/P.y follow it as the tile you are standing on, which is all the rest of the game needs to know.
// G.stick is a direction on the map (x, y) whose length (up to 1) is how far the stick is pushed.
const FREE_SPEED = 3.4, FREE_R = .26;
// flags, lamp posts and signposts are only a thin pole: you bump into the pole itself, not the whole tile around it
const THIN = new Set(['banner', 'lamp', 'sign']), POLE_R = .14;
function freeClear(x, y) {
  for (const [a, b] of [[-FREE_R, -FREE_R], [FREE_R, -FREE_R], [-FREE_R, FREE_R], [FREE_R, FREE_R]]) {
    const tx = Math.round(x + a), ty = Math.round(y + b);
    if (!World.blocked(tx, ty)) continue;
    const o = World.obj(tx, ty);
    if (o && THIN.has(o.t) && Math.hypot(x - tx, y - ty) >= FREE_R + POLE_R) continue;
    return false;
  }
  return true;
}
function freeMove(dt, now) {
  if (!P || P.roll) return;
  if (agilBusy()) return;
  if (!G.stick || G.paused || G.tick < P.stunUntil) { if (G.stick == null && P.free && !P.blendAt && (P.path.length || P.action || P.goal)) P.blendAt = now; return; }
  if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; }
  P.blendAt = 0;
  if (P.goal || P.action || P.path.length || UI.mode || UI.dlg) { clearActivity(); P.path = []; }
  const [vx, vy] = G.stick, m = Math.hypot(vx, vy); if (m < .01) return;
  // holding Shift: sprinting, about two-thirds faster
  const step = FREE_SPEED * agilSpeed() * Math.max(.4, Math.min(1, m)) * (G.sprint && P.energy >= 1 ? 1.65 : 1) * dt, ux = vx / m * step, uy = vy / m * step;
  // slide along walls: try the whole step, then each half of it on its own (and never get stuck inside something)
  if (!freeClear(P.fx, P.fy)) { P.fx += ux; P.fy += uy; }
  else if (freeClear(P.fx + ux, P.fy + uy)) { P.fx += ux; P.fy += uy; }
  else if (freeClear(P.fx + ux, P.fy)) P.fx += ux;
  else if (freeClear(P.fx, P.fy + uy)) P.fy += uy;
  if (G.sprint && P.energy >= 1) P.energy = Math.max(0, P.energy - 4.7 * dt);
  P.yaw = Math.atan2(vx, vy); P.dir = dirOf(vx, vy, P.dir); P.movedAt = now;
  lockFace(); // locked on to a monster: keep facing it while you move round it (js/combat.js)
  const tx = Math.round(P.fx), ty = Math.round(P.fy);
  if ((tx !== P.x || ty !== P.y) && !World.blocked(tx, ty)) { P.x = tx; P.y = ty; }
}
// the nearest thing you can use, preferring whatever you are facing
function nearTarget() {
  if (typeof Render !== 'undefined' && Render.view === 'first') return Render.fpTarget();
  const a = P.dir * Math.PI / 4, fx = Math.cos(a), fy = Math.sin(a);
  let best = null, bs = 1e9;
  for (let y = P.y - 2; y <= P.y + 2; y++) for (let x = P.x - 2; x <= P.x + 2; x++) {
    const d = Math.hypot(x - P.x, y - P.y); if (d > 2.3 || !clearLine(P.x, P.y, x, y)) continue;
    const o = World.obj(x, y);
    // a tree is also picked from the tile behind it on screen; only count it on its own tile
    const opts = optionsAt(x, y), first = opts[0];
    if (!first || first.label === 'Walk here') continue;
    if (!o && opts.length && !G.mobs.some(m => m.x === x && m.y === y) && !G.npcs.some(n => n.x === x && n.y === y) && !G.ground.some(g => g.x === x && g.y === y) && !G.motes.some(m => m.x === x && m.y === y)) continue;
    const sx = (x - P.x) - (y - P.y), sy = (x - P.x) + (y - P.y), n = Math.hypot(sx, sy) || 1;
    const score = d - ((sx * fx + sy * fy) / n) * .8 - (first.label === 'Catch' ? 3 : 0) + (first.label === 'Attack' ? .3 : 0);
    if (score < bs) { bs = score; best = { x, y, opt: first }; }
  }
  return best;
}
function isBusyWith(t) {
  const a = P.action, g = P.goal;
  const at = q => q && q.x === t.x && q.y === t.y;
  return !!((a && (at(a.obj) || at(a.npc))) || (g && at(goalPos(g))));
}
function playerTick() {
  P.trail = [[P.x, P.y]];
  if (P.atkCd > 0) P.atkCd--;
  if (G.tick % (self.hpRegenTicks ? hpRegenTicks(P.prayers.includes('mend') ? 10 : 20) : (P.prayers.includes('mend') ? 10 : 20)) === 0 && P.hp < maxHp()) { P.hp++; UI.dirty = true; }
  prayerTick();
  const stunned = G.tick < P.stunUntil;
  let g = P.goal;
  if (g && g.kind === 'mob' && g.mob.dead) g = P.goal = null;
  if (g && g.kind === 'ground' && !G.ground.includes(g.item)) g = P.goal = null;
  if (g && !reached(g) && (g.kind === 'mob' || !P.path.length)) {
    const p = pathToGoal(g);
    if (!p) { if (!g.auto) msg("I can't reach that."); P.goal = g = null; P.path = []; } else P.path = p;
  }
  // running (a double click, or Shift held): one tile more each tick
  // run energy (the yellow circle): running uses it up; walking gets it back slowly, standing still faster
  if (P.energy == null) P.energy = 100;
  const wantRun = (P.runPath || G.sprint || P.flags.runOn) && !(typeof afloat === 'function' && afloat()) && P.path.length > 0;
  if (wantRun && P.energy < 1 && !P.tiredSaid) { P.tiredSaid = true; msg('You are too tired to run. Walk or stand still for a while to get your breath back.'); }
  const running = wantRun && P.energy >= 1;
  if (!P.path.length && !P.goal) P.runPath = false;
  P.running = running && P.path.length > 0;
  const x0 = P.x, y0 = P.y;
  P.stepRate = stepsPerTick() + (running ? 1 : 0); // tiles a full tick would cover: the drawn walk keeps this pace to the end (render3d entPos)
  for (let i = 0, n = P.stepRate; i < n && P.path.length && !stunned; i++) {
    const st = P.path.shift(), [nx, ny] = st;
    // a closed field gate on the way: lift the latch and swing it open (that takes the step), then walk through
    { const go = World.obj(nx, ny); if (go && go.t === 'gate' && !go.open) { go.open = true; go.byP = true; face(P, nx, ny); P.anim = G.tick; Sfx.play('thud'); P.path.unshift(st); break; } }
    if (World.blocked(nx, ny)) { P.path = []; break; }
    const was = World.obj(P.x, P.y);
    face(P, nx, ny); P.x = nx; P.y = ny; P.trail.push(st);
    // and shut it behind you, so the animals stay in
    if (was && was.t === 'gate' && was.byP && !G.mobs.some(m => !m.dead && m.x === was.x && m.y === was.y)) { was.open = false; was.byP = false; }
    if (g && reached(g)) { P.path = []; break; }
  }
  { const moved = P.x !== x0 || P.y !== y0 || (P.free && performance.now() - (P.movedAt || 0) < 700);
    if (P.running && moved) P.energy = Math.max(0, P.energy - 2.8);
    else if (!(P.free && G.sprint && moved)) P.energy = Math.min(100, P.energy + (moved ? .18 : .45));
    if (P.energy >= 10) P.tiredSaid = false;}
  if (g && reached(g)) arrive(g);
  if (P.goal && P.goal.kind === 'mob') {
    const m = P.goal.mob;
    if (reached(P.goal)) { face(P, m.x, m.y); if (P.atkCd <= 0) { const b = weaponBow(), sp = autoSpell(); if (sp) { castAt(m, sp); P.atkCd = 5; } else if (b) { shoot(m); P.atkCd = b.speed - (P.style === 'aggressive' ? 1 : 0); } else { playerAttack(m); P.atkCd = (P.equip.weapon && ITEMS[P.equip.weapon].equip.speed) || 4; } } }
    return;
  }
  const a = P.action;
  if (a) (XACT[a.kind] || { gather: gatherTick, make: makeTick, fire: fireTick, offer: offerTick, steal: stealTick, pick: pickTick, feed: feedTick, lock: lockTick, plant: plantTick, harvest: harvestTick, agil: agilTick }[a.kind])(a);
}
// how many tiles you move each tick (a boat can be quicker than running)
function stepsPerTick() { return 2; }
// One mistake in one part of the game must not stop the rest: each part of a tick (and of a frame, in main.js) runs
// on its own, and an error is written to the console, noted in G.errs (the start-up test fails on any) and, once,
// mentioned in the chat. Everything else carries on.
function safe(where, f) {
  try { return f(); } catch (e) {
    console.error('[' + where + ']', e); (G.errs || (G.errs = [])).push(where + ': ' + (e && e.message));
    if (!(G.errSaid || (G.errSaid = new Set())).has(where)) { G.errSaid.add(where); try { msg('Something went wrong (' + where + '), but the game carried on. If anything looks odd, reloading should put it right.', 'bad'); } catch (e2) { /* the chat itself is broken */ } }
  }
}
function tick() {
  G.tick++;
  safe('you', playerTick);
  if (!G.fast) { safe('monsters', mobsTick); safe('villagers', npcsTick); }
  safe('fires', firesTick); safe('motes', motesTick); safe('fishing spots', spotsTick); safe('boosts', boostTick); XTICK.forEach(f => safe(f.name || 'a skill', f));
  for (let i = G.depleted.length - 1; i >= 0; i--) if (G.tick >= G.depleted[i].dead) { G.depleted[i].dead = 0; G.depleted.splice(i, 1); }
  for (let i = G.ground.length - 1; i >= 0; i--) if (G.tick >= G.ground[i].until) G.ground.splice(i, 1);
}
// Catch up on time spent away (tab hidden or game closed), but only while skilling - never while fighting.
function fastForward(n) {
  n = Math.min(n, 6000);
  const before = Object.assign({}, P.xp); let done = 0;
  G.fast = true;
  while (done < n && (P.action || (P.goal && P.goal.kind === 'obj') || P.path.length)) { tick(); done++; }
  G.fast = false;
  // the rest of the time away you stood idle, but the world went on: the clock moves on, so felled trees, mined rocks,
  // beaten monsters and dropped things come back or go as they would have, fires burn down, and you get your breath back
  const idle = n - done;
  if (idle > 0 && !(P.goal && P.goal.kind === 'mob')) { G.tick += idle; P.energy = Math.min(100, (P.energy || 0) + idle * .45); P.hp = Math.min(maxHp(), P.hp + Math.floor(idle / (P.prayers.includes('mend') ? 10 : 20))); tick(); }
  P.trail = [[P.x, P.y]];
  const gains = SKILLS.filter(s => P.xp[s.id] > before[s.id]).map(s => `${Math.round(P.xp[s.id] - before[s.id]).toLocaleString()} ${s.name} xp`);
  if (done > 20 && gains.length) msg(`While you were away you kept working and gained ${gains.join(', ')}.`, 'quest');
  UI.dirty = true;
}

// ---------- island lessons: a teacher for every skill ----------
// skill, teacher, where to find them, what to do to finish the lesson
const LESSONS = [
  ['woodcutting', 'forester', "Woodsman's Camp, West Woods", 'Chop down a tree.'],
  ['firemaking', 'firekeeper', "Woodsman's Camp, West Woods", 'Light a fire with your tinderbox.'],
  ['fletching', 'bowyer', "Woodsman's Camp, West Woods", 'Carve some arrow shafts with your knife.'],
  ['attack', 'instructor', 'Practice Yard, west of the village', 'Hit a training dummy using the Accurate style.'],
  ['strength', 'instructor', 'Practice Yard, west of the village', 'Hit a training dummy using the Aggressive style.'],
  ['defence', 'instructor', 'Practice Yard, west of the village', 'Hit a training dummy using the Defensive style.'],
  ['hitpoints', 'instructor', 'Practice Yard, west of the village', 'Land a hit on anything.'],
  ['ranged', 'archer', 'Practice Yard, west of the village', 'Shoot an archery target.'],
  ['mining', 'miner', 'The Mine, north of the village', 'Mine some copper or tin ore.'],
  ['smithing', 'smith', 'The Smithy, south-east of the square', 'Smelt a bronze bar at the furnace.'],
  ['fishing', 'fisher', 'Mirror Lake, south of the village', 'Net some shrimp.'],
  ['cooking', 'cook', 'The Inn kitchen, south-west of the square', 'Cook something on the range or a fire.'],
  ['leatherworking', 'tanner', 'The Tannery, east of the smithy', 'Stitch something from leather at the leatherworking bench.'],
  ['prayer', 'priest', 'The Chapel, north of the bank', 'Bury a bone, offer one at the altar, turn on Stoneskin on the Prayer tab, then kneel at the altar to recharge.'],
  ['thieving', 'thief', 'The village square', "Steal an apple from a fruit stall, and pick a villager's pocket."],
  ['foraging', 'forager', "Forager's Glade, south-west woods", 'Pick berries from a bramble, then eat a handful.'],
];
// what each teacher says, and the tools they hand you if you have none
const TEACH = {
  woodcutting: [['Trees give logs, and logs are the start of half the skills on this island.',
    'Tap any tree and pick Chop down. You keep swinging, and logs drop into your pack. Sooner or later the tree comes down, and a new one grows from the stump in a little while.',
    "Logs feed the whole camp: Ash burns them, Tobin carves them into arrow shafts, and Rowan saws them into planks.",
    "Now and then a bird's nest falls while you chop. Pick it up, tap it and pick Search: there is often something shiny inside.",
    'A better axe, and a higher level, cut faster. Oaks, willows, maples and yews grow on the mainland: oaks need level 15, willows 30.'], [['bronze_axe', 1]]],
  firemaking: [['A fire keeps you warm and cooks your supper.',
    'Stand on open ground, open your bag, tap the logs and pick Light. Your tinderbox works straight from your bag.',
    'You cannot light fires on floors, cobbles or bridges. Out here on the dirt is perfect.',
    'After each fire you step aside, so with more logs you can lay a whole line of them. Better logs need a higher level and give more xp.',
    'Or tap any fire and pick Add-logs, and stand and feed it log after log, like I do with this one. You can cook on any fire, too.'], [['tinderbox', 1], ['logs', 1]]],
  fletching: [['A good arrow starts as a plain log and a sharp knife. Here is a log to carve.',
    'Open your bag, tap the log and pick Fletch, then choose Arrow shafts. One log makes fifteen. The knife works straight from your bag.',
    'Bring me a shaft and I will see how straight you carve.',
    'After that, add a feather to each shaft for headless arrows. Arrowtips come off a smith anvil, once your Smithing is up to it on the mainland.',
    'Chickens on the farm drop feathers, and Odd sells them too. Bows come later, once your hands know the wood.'], [['knife', 1], ['logs', 1]]],
  attack: [() => ['Welcome to the yard. Fighting trains four skills at once, and your combat style picks which.',
    P.equip.weapon ? `Good, you already have ${an(ITEMS[P.equip.weapon].name.toLowerCase())} in your hand.`
      : invCount('bronze_dagger') ? 'I see you have a bronze dagger from your starter kit. Open your Items tab, one of the stones under the little map, tap the dagger and pick Wield. Fists will not get you far.'
      : 'Here, take this bronze dagger. Open your Items tab, one of the stones under the little map, tap the dagger and pick Wield.',
    'Accurate trains Attack: you hit more often. Aggressive trains Strength: you hit harder. Defensive trains Defence: you get hit less.',
    'To change style, open the Combat tab, the first of the stones under the little map. Three buttons there, Accurate, Aggressive and Defensive: tap one and it stays on until you change it.',
    'Start with Accurate and hit a dummy. Then switch to Aggressive, then Defensive. Every hit trains Hitpoints, your health, as well.',
    'Here you can practise on chickens, cows, rats and goblins. Wolves, bandits and worse wait on the mainland.'], [['bronze_dagger', 1]]],
  ranged: [['A bow lets you fight from a distance, so they never get close enough to touch you.',
    'Open your Items tab, tap the bow and pick Wield. Then tap the arrows and pick Wield too: they go in your ammo slot.',
    'Tap one of the archery targets and pick Attack to shoot it. Most arrows can be picked up from the ground afterwards.',
    'On the Combat tab, Rapid shoots faster and Longrange lets you stand further back. When you want to fight up close again, wield your sword or dagger.'], [['shortbow', 1], ['bronze_arrow', 30]]],
  mining: [['Rocks hold ore. Every rock in this mine is copper or tin, which is where every miner starts.',
    'Tap a rock and pick Mine, and you keep at it until you get some ore. Your pickaxe works straight from your bag. A mined-out rock grows back in a little while.',
    'Rocks with orange nuggets in them are copper; the ones with silvery plates are tin. Mine one of each, then take them to Brenna at the smithy. She will show you how to melt them into a bronze bar.',
    'Now and then you will find a gem in the rock. Gemcutter Ottilie buys them, and cut ones fetch more. Iron, coal and the rest are found on the mainland.'], [['bronze_pickaxe', 1]]],
  // (Brenna hands over one copper and one tin ore if you have none, and says where more comes from)
  smithing: [() => {
    const cu = invCount('copper_ore'), sn = invCount('tin_ore'), has = n => n > 1 ? n + ' ' : 'some ';
    return ['Smelt ore into bars at my furnace, just here: one copper ore and one tin ore make a bronze bar.',
      cu && sn ? `I see you already have ${has(cu)}copper ore and ${has(sn)}tin ore with you. Use the furnace and pick Smelt.`
        : cu || sn ? `You have ${cu ? 'copper' : 'tin'} ore already. Here is some ${cu ? 'tin' : 'copper'} to go with it. Use the furnace and pick Smelt.`
        : 'Here is a copper ore and a tin ore to start you off. Use the furnace and pick Smelt.',
      `When you want more ore, dig it yourself at the mine north of the village. ${NPCS.miner.name} will show you how.`,
      'Then hammer bars into a dagger, nails and more at the anvil beside it. Better metals need more skill.'];
  }, [['copper_ore', 1], ['tin_ore', 1]]],
  fishing: [['Shrimp bite right here on the north shore. Tap the ripples and pick Net.', 'Here it is shrimp and the net. Rods, cages and harpoons are for the mainland, where the trout, salmon and lobster are.', 'The shoals wander. When your spot goes quiet, look for ripples close by. And if you haul up a casket, open it!'], [['small_net', 1]]],
  cooking: [['Raw food does you no good. Use my range, or any fire, to cook it.', 'Tap the range, pick Cooked shrimp and cook it. Then bring it to me and I will see how you did.', 'The better you get, the less you burn. Cooked food heals you: tap it in your bag and pick Eat.'], [['raw_shrimp', 1]]],
  leatherworking: [['Leather comes from cowhides. Cows drop them, and I tan them for two coins each: tap me and pick Tan hides.',
    'With a needle and thread and a piece of leather you can stitch gloves, boots and more at my leatherworking bench. The needle works straight from your bag.',
    'Tap the bench beside me, pick Stitch, then Leather gloves. Then bring them to me and I will look them over.',
    'Fox and badger fur make warm hats and vests, once you have the skill. Hunters bring me the pelts.'], [['needle', 1], ['leather', 1]]],
  prayer: [['Bones of the fallen should be laid to rest. Out in the world, burying them raises your Prayer, and offering them at an altar raises it twice as fast.', 'Here is a pair to practise with. Tap one in your bag and pick Bury. Then tap my altar and pick Offer-bones for the other.', 'Next open the Prayer tab and tap Stoneskin. A prayer lends you strength in a fight, but it drains your prayer points while it is on.', 'When your points run low, kneel at the altar: tap it and pick Pray. Do all four and you have the way of it.'], [['bones', 2]]],
  thieving: [['Psst. Those stallholders turn their backs, and a quick hand can take a little something. Tap a fruit stall and pick Steal-from.', 'And watch the guards! If one is standing within a few steps of a stall, wait for the guard to wander off before you reach for it.', 'Villagers have a few coins in their pockets too. Tap one and pick Pickpocket. Get caught and you will be stunned and slapped, so mind your health.', 'Lift an apple and a few coins and I will call you a natural. Out in the world, farmers and guards carry more, and goblin camps keep loot chests. Cheap locks. Very angry goblins.'], []],
};
TEACH.foraging = [['The woods feed anyone who knows where to look. On this island it is brambles: tap one and pick Pick for a handful of berries.', 'Berries are food. Not much, but they heal a little: tap them in your bag and pick Eat. Pick some, eat some, and you have the way of it.', 'A bush gets picked clean after a while, then grows back. Move on to the next one meanwhile.', 'What you pick is not only for eating raw. Three handfuls of berries stew down on a range into something far more filling, and Cook Pim can show you how. Brewers turn them into bramble wine, and the herb-wise mix them into mending draughts.', 'Keep the seeds that come away in your hand, too. A bramble seed planted in a farming patch grows into a bush of your own, so you never have to walk this far for berries. Gardener Tamsin at the allotments on the farm will show you how. And the farmers on the east road buy any seeds you do not want.', 'Out in the world there is far more: toadstool rings, wild herbs, hazel bushes, honeyblooms, crab apple trees, and emberroot glowing among old standing stones.'], []];
TEACH.strength = TEACH.defence = TEACH.hitpoints = TEACH.attack;
function teach(type) {
  const ls = LESSONS.filter(l => l[1] === type), N = NPCS[type].name, [L, kit] = TEACH[ls[0][0]];
  // (lines may depend on what you have; a teacher who wrote their own does their own noticing, like Sergeant Bram)
  const lines = typeof L === 'function' ? L() : [L[0], ...kitNotes(ls[0][0], kit), ...L.slice(1)];
  UI.talk(N, lines, () => {
    const got = [];
    for (const [id, n] of kit) if (!invCount(id) && !P.bank.some(b => b.id === id && b.n > 0) && !(P.equip.weapon === id || P.equip.ammo === id)) { giveItem(id, n); const nm = ITEMS[id].name.toLowerCase(); got.push(n > 1 && ITEMS[id].many ? n + ' ' + ITEMS[id].many : n === 1 && ITEMS[id].one ? ITEMS[id].one : n > 1 ? n + ' ' + (/(rune|ward|candle|seed|shaft|arrow|feather|bar|plank|log|wick)$/.test(nm) ? nm + 's' : nm) : /s$/.test(nm) ? 'some ' + nm : an(nm)); }
    if (got.length) msg(`${N} gives you ${got.length > 1 ? got.slice(0, -1).join(', ') + ' and ' + got[got.length - 1] : got[0]}.`, 'quest');
    for (const [sk] of ls) if (!P.lessons[sk]) { P.lessons[sk] = 1; questMsg(`Lesson started: ${SKILL_NAME[sk]}. ${LESSONS.find(l => l[0] === sk)[3]}`); }
  });
}
// what a teacher says about the tools you already carry (from the starter kit or another lesson): that you have it, and
// how to use it: held things (weapons, ammo) are tapped and wielded, tools work from your bag
const KIT_TOOLS = new Set(['bronze_pickaxe', 'bronze_axe', 'small_net', 'spade', 'trowel', 'snare', 'reed_pipe', 'tinderbox', 'knife', 'chisel', 'saw', 'needle', 'pestle', 'shears', 'quill', 'blowpipe', 'tinker_tools']);
const HELD_SKILLS = new Set(['attack', 'strength', 'defence', 'hitpoints', 'ranged', 'magic']);
function kitNotes(skill, kit) {
  const out = [];
  for (const [id] of kit) {
    const it = ITEMS[id]; if (!it || id === 'coins') continue;
    const nm = it.name.toLowerCase(), pl = /s$/.test(nm), one = pl ? 'some ' + nm : an(nm), held = HELD_SKILLS.has(skill) && it.equip;
    const tool = it.equip || KIT_TOOLS.has(id) || RECIPES.some(r => r.tool === id);
    if (P.equip.weapon === id || P.equip.ammo === id) out.push(`Good, you already have ${one} ready to use.`);
    else if (invCount(id)) out.push(held ? `I see you already have ${one} in your bag. Open your Items tab, tap it and pick Wield.`
      : tool ? `I see you already have ${one} in your bag. That will do: ${pl ? 'they work' : 'it works'} straight from your bag, so you can get to work.` : `You already have ${one} with you, so use ${pl ? 'those' : 'that'}.`);
    else if (P.bank.some(b => b.id === id && b.n > 0)) out.push(`You have ${one} in the bank already. Fetch it before you start.`);
  }
  return out;
}
// after some lessons the teacher tells you what to try next
const LESSON_NEXT = {
  attack: () => P.lessons.strength !== 2 && 'Sergeant Bram: Well hit! Now open the Combat tab and switch to Aggressive, and hit the dummy again to train Strength.',
  strength: () => P.lessons.defence !== 2 && 'Sergeant Bram: Harder already! Now switch to Defensive on the Combat tab and hit it once more for Defence.',
  defence: () => P.lessons.attack !== 2 ? 'Sergeant Bram: Good. Switch to Accurate on the Combat tab and land a hit to finish Attack.' : P.lessons.strength !== 2 ? 'Sergeant Bram: Good. Switch to Aggressive on the Combat tab and land a hit to finish Strength.' : 'Sergeant Bram: That is all three styles. Pick whichever you like on the Combat tab from now on.',
};
function lessonDone(skill) {
  P.lessons[skill] = 2; questMsg(`Lesson complete: ${SKILL_NAME[skill]}!`); if (!G.fast) Sfx.play('chime');
  { const t = LESSON_NEXT[skill] && LESSON_NEXT[skill](); if (t) msg(t, 'quest'); }
  if (!P.flags.graduated && islandLessons().every(([sk]) => P.lessons[sk] === 2)) {
    P.flags.graduated = 1; questMsg('You have finished every lesson on Tutorial Island! Finish the rest of the task board in the square, then see Harbourmaster Quint at the east dock for one last trial.');
    questMsg('You will take only the starter tools the teachers gave you. Everything else stays behind.'); if (!G.fast) Sfx.play('level');
  }
  if (LESSONS.every(([sk]) => P.lessons[sk] === 2) && !P.flags.lessonsDone) {
    P.flags.lessonsDone = 1; giveItem('coins', 500); questMsg('You have finished every lesson on the island! Guide Esk sends 500 coins with her congratulations.'); if (!G.fast) Sfx.play('level');
  }
}
function guideTalk() {
  const left = LESSONS.filter(([sk]) => P.lessons[sk] !== 2), next = left.find(([sk]) => !P.lessons[sk]) || left[0];
  const lines = ['Welcome to Emberhollow! Every skill on this island has a teacher, and every teacher has a lesson for you.',
    'Your Quests tab lists them all: who to see, where to find them, and what to do.',
    'This is Tutorial Island, and the south shore, the land round Kettleby, is part of it too: nothing you do here counts towards your levels. Learn every skill here; the mainland, where everything counts, lies beyond.'];
  if (!left.length) lines.push('And you have done every one of them! The island has nothing left to teach you. Go and make your name.');
  else lines.push(`If you are not sure where to begin, try ${NPCS[next[1]].name} at the ${next[2].split(',')[0]}. Signposts mark each place.`);
  UI.talk('Guide Esk', lines);
}

// ---------- Tutorial Island ----------
// The old island (and the calm water round it) only teaches: nothing done there gives xp. The way south is shut until
// every lesson whose teacher lives on the island is done. The first time you cross, you keep only the starter kit.
// The mainland is its own map (World.land), reached by ship from the east dock: Harbourmaster Quint sails you across.
const onIsland = (x, y) => World.land === 'island';
let _isleLessons = null;
const islandLessons = () => _isleLessons || (_isleLessons = LESSONS.slice()); // every lesson, on both islands
// saves from before the island became a tutorial already have levels: they keep everything and come and go freely
function graduated() {
  if (P.flags.graduated) return true;
  if (SKILLS.some(s => s.id !== 'hitpoints' && P.xp[s.id] > 0) || P.xp.hitpoints > XP_TABLE[10]) { P.flags.graduated = P.flags.leftIsland = 1; return true; }
  if (islandLessons().every(([sk]) => P.lessons[sk] === 2)) { P.flags.graduated = 1; return true; }
  return false;
}
// the starter kit: the first tools every teacher hands out, the rest of your things stay on the island
function leaveIsland() {
  P.flags.leftIsland = 1;
  const kit = new Map([['bronze_axe', 1], ['bronze_pickaxe', 1], ['bronze_dagger', 1], ['tinderbox', 1], ['knife', 1]]);
  for (const [sk] of islandLessons()) for (const [id, n] of (TEACH[sk] && TEACH[sk][1]) || []) if (ITEMS[id] && id !== 'coins') kit.set(id, Math.max(kit.get(id) || 0, n));
  P.inv = new Array(INV_SIZE).fill(null); P.bank = []; P.equip = {}; P.ammo = 0;
  let i = 0; P.inv[i++] = { id: 'coins', n: 525 };
  for (const [id, n] of kit) { if (i < INV_SIZE) P.inv[i++] = { id, n }; else P.bank.push({ id, n }); }
  const say = ['You step off Tutorial Island. Everything you gathered there stays behind: you set out with the starter kit and 525 coins.', 'From here on, everything counts. The whole of the mainland lies open before you.'];
  say.forEach(m => questMsg(m)); P.flags.arriveSay = say; // (said again when you land: the crossing reloads the page)
  UI.dirty = true; if (!G.fast) Sfx.play('level');
}
// the way south: held shut until the lessons are done
let _shutAt = 0;
function islandGate(f) {
  return function (...a) {
    if (!P) return f.apply(this, a);
    const ox = P.x, oy = P.y, ofx = P.fx, ofy = P.fy, r = f.apply(this, a);
    if (P.y >= 96 && oy < 96) {
      if (!graduated()) {
        P.x = ox; P.y = oy; P.fx = ofx; P.fy = ofy; P.path = []; P.goal = null; P.trail = [[ox, oy]];
        if (Date.now() - _shutAt > 4000) { _shutAt = Date.now(); const left = islandLessons().filter(([sk]) => P.lessons[sk] !== 2).length;
          msg(`The way south is shut until you have finished the island's lessons (${left} left). Your Quests tab lists them.`, 'quest'); }
      } else if (!P.flags.leftIsland) leaveIsland();
    }
    return r;
  };
}
// (islandGate is not used: the way off the island is the ship, below)
const lessonsLeft = () => { const n = islandLessons().filter(([sk]) => P.lessons[sk] !== 2).length; return n + (n === 1 ? ' lesson' : ' lessons'); };
// Quint's ship to the mainland: only once every island lesson is done. The first crossing leaves your island things
// behind (leaveIsland); after that it is just the journey (goToLand, in js/places.js).
function sailToMainland() {
  const N = 'Harbourmaster Quint';
  if (!graduated()) { UI.talk(N, [`Not yet, friend. You have ${lessonsLeft()} left on the island. Your Quests tab lists them.`]); return; }
  const first = !P.flags.leftIsland;
  UI.talk(N, first ? ['All aboard for the Southreach. Mind: what you gathered on the island stays here. You take the starter kit and some coins.', 'Hold on to the rail.'] : ['Back to the Southreach? Hop in.'],
    () => { if (!P.flags.leftIsland) leaveIsland(); goToLand('mainland', MAIN_PIER[0], MAIN_PIER[1]); });
}

// ---------- villagers and quests ----------
const NPCS = {
  harbourmaster: { name: 'Harbourmaster Quint', get opts() { return P && graduated() ? ['Talk-to', 'Tasks', 'Sail to the mainland'] : ['Talk-to', 'Tasks']; }, act: [() => harbourTalk(), () => readTasks(), () => sailToMainland()], desc: 'She keeps the east dock, and the list of who may leave the island.' },
  elder: { name: 'Elder Maren', opts: ['Talk-to'], act: [() => elderTalk()], desc: 'The village elder. She has seen a lot of winters.' },
  banker: { name: 'Banker Tolly', opts: ['Bank', 'Talk-to'], desc: 'He counts things. Constantly.',
    act: [() => UI.openBank(), () => UI.talk('Banker Tolly', ['Welcome to the Bank of Emberhollow. Anything you leave with me is kept safe, and it stays safe even if you get knocked out.', 'The chests behind me work too, if I look busy.'])] },
  shopkeeper: { name: 'Shopkeeper Odd', opts: ['Trade', 'Talk-to'], desc: 'Sells a bit of everything.',
    act: [() => UI.openShop('general'), () => UI.talk('Shopkeeper Odd', ['Nets, rods, needles, tools. If you can carry it, I probably sell it.', 'I buy things too. Not for much, mind.'])] },
  smith: { name: 'Brenna the Smith', opts: ['Trade', 'Talk-to', 'Learn'], desc: 'Arms like tree trunks.',
    act: [() => UI.openShop('smith'), () => UI.talk('Brenna the Smith', ['Smelt your ore into bars at my furnace, then hammer the bars into gear at the anvil. Help yourself.', 'Bronze needs one copper and one tin. Steel needs iron and two coal. Better metals need better smithing.']), () => teach('smith')] },
  cook: { name: 'Cook Pim', opts: ['Talk-to', 'Learn'], desc: 'Smells faintly of onions.',
    act: [() => UI.talk('Cook Pim', ['Use my range whenever you like. You will burn things at first. Everyone does.', 'Cooked food heals you. Tap it in your bag to eat, even in the middle of a fight.', 'Bread and pies need flour, water and a dish. Mason Gorran makes clay pots, bowls and pie dishes, and the wells give water if you bring a pail.', 'A roasting spit is smithed from bronze at the anvil. Put a rabbit on it and turn it over my range.']), () => teach('cook')] },
  tanner: { name: 'Tanner Wick', opts: ['Learn', 'Tan hides', 'Talk-to'], desc: 'His hands are stained brown.',
    act: [() => teach('tanner'), () => tanHides(), () => UI.talk('Tanner Wick', ['Bring me cowhides and I will tan them into leather for 2 coins each. Tap me and pick Tan hides.', 'Cows drop a hide every time. They graze in the field by the farm, north-east of here.', 'With a needle and thread you can stitch leather into armour at my leatherworking bench.', 'Gloves first, then boots, a cowl, chaps and a body. Leather keeps an archer quick on her feet.', 'Lost your needle? Odd sells them at the general store.'])] },
  fisher: { name: 'Old Gil', opts: ['Trade', 'Talk-to', 'Learn'], desc: 'He has been fishing here since before the lake was wet.',
    act: [() => UI.openShop('fishing'), () => UI.talk('Old Gil', ['Shrimp bite right here on the north shore. All you need is a net.', 'Trout, salmon, lobster and swordfish are for the mainland, when you get there.']), () => teach('fisher')] },
  captain: { name: 'Captain Rhoswen', opts: ['Talk-to'], act: [() => captainTalk()], desc: 'She keeps one hand on her sword.' },
  guide: { name: 'Guide Esk', opts: ['Talk-to', 'Lessons'], act: [() => guideTalk(), () => { UI.tab = 'quests'; UI.dirty = true; guideTalk(); }], desc: 'She knows every corner of the island.' },
  forester: { name: 'Forester Hale', opts: ['Learn', 'Talk-to'], desc: 'Smells of sawdust and pine.',
    act: [() => teach('forester'), () => UI.talk('Forester Hale', ['Fell what you need and no more. The woods grow back, but only if you let them.', 'Lost your axe? Odd at the general store sells them, by the village square.', 'Every tree on this island is plain timber. The oaks and yews are all on the mainland.', 'Logs are heavy. Bank them, burn them or carve them before your pack fills up.', "Tobin says the feathers in a bird's nest make good fletching. I just like the shiny bits."])] },
  firekeeper: { name: 'Firekeeper Ash', opts: ['Learn', 'Talk-to'], desc: 'Her eyebrows have been singed more than once.',
    act: [() => teach('firekeeper'), () => UI.talk('Firekeeper Ash', ['This fire has not gone out in eleven years. I will not be the one to let it.', 'Hale chops, I burn. It is a good arrangement.', 'A fire you light burns out after a while. Feed it if you want it to last.', 'Lost your tinderbox? Odd sells them at the general store.', 'Never light one on a floor. Wood burns, and so do houses.'])] },
  bowyer: { name: 'Bowyer Tobin', opts: ['Learn', 'Talk-to'], desc: 'Always whittling something.',
    act: [() => teach('bowyer'), () => UI.talk('Bowyer Tobin', ['Carve with the grain, never against it. The wood tells you which way it wants to go.', 'Cut a feather down and you have a quill. Aldous in Kettleby will want those.', 'A shortbow first, then a longbow. Oak, willow, maple and yew bows wait on the mainland.', 'The archery targets are at the practice yard, west of the village. Try your arrows there.', 'Lost your knife? Odd sells them at the general store.'])] },
  instructor: { name: 'Sergeant Bram', opts: ['Learn', 'Fighting tips'], act: [() => teach('instructor'), () => UI.talk('Sergeant Bram', ['Fights here go turn by turn: tap a monster and you will trade blows until one of you drops.', 'Your combat style on the Combat tab picks what a fight trains. Eat when your health gets low: tap food in your bag, even mid-fight.'])], desc: 'Teaches the village to fight. Loudly.' },
  archer: { name: 'Archer Lin', opts: ['Learn', 'Talk-to'], desc: 'She never seems to miss.',
    act: [() => teach('archer'), () => UI.talk('Archer Lin', ['Breathe out, then loose. Never the other way round.', 'Run out of arrows and your bow is only a stick. Pick them up after a fight.', "Tobin at the woodsman's camp teaches fletching. Make your own arrows and you will never run short.", 'Odd sells bows and arrows at the general store, if you lose yours.', 'Better bows and arrows need more skill. Oak and willow bows are carved on the mainland.'])] },
  miner: { name: 'Miner Dunn', opts: ['Learn', 'Talk-to'], desc: 'There is rock dust in his beard.',
    act: [() => teach('miner'), () => UI.talk('Miner Dunn', ['Forty years I have swung a pick, and the rock still surprises me.', 'Copper and tin are what this mine gives. Bronze is honest metal, though.', 'The red clay by the far wall is for the potters: Mason Gorran shapes it into pots and dishes for the kitchen.', 'There is silver and gold down here too, but the veins run too deep for us. Leave them for the mainland.', 'Lost your pickaxe? Odd sells them at the general store.', 'Mining is slow, steady work. Keep at it and the ore comes.', 'Heavy ore fills a pack fast. The bank is by the square, if you want to keep mining.'])] },
  priest: { name: 'Brother Oswin', opts: ['Learn', 'Talk-to'], act: [() => teach('priest'), () => UI.talk('Brother Oswin', ['Peace be with you. The chapel is always open, and the altar never turns anyone away.', 'Higher prayers will come to you out in the world: stronger blessings, and in time, prayers that carry you home.'])], desc: 'Keeper of the chapel.' },
  thief: { name: 'Nimble Nim', opts: ['Learn', 'Talk-to'], act: [() => teach('thief'), () => UI.talk('Nimble Nim', ['Me? Just standing here. Admiring the fruit.', 'Tip for free: the guards walk the square in a slow loop. Count their steps and you will know when to reach.'])], desc: 'Hands in pockets. Probably not his own.' },
  forager: { name: 'Forager Wren', opts: ['Learn', 'Talk-to'], act: [() => teach('forager'), () => UI.talk('Forager Wren', ['The brambles here are all the island grows wild. On the mainland the woods are full of toadstools, herbs and hazel. Try them all as you get better.', 'Seeds? Hold on to them. Plant them in a farming patch and grow your own, or sell them to the farmers on the east road.'])], desc: 'Her pockets are full of seeds and her hair is full of leaves.' },
  gemtrader: { name: 'Della the Gem Trader', opts: ['Trade', 'Talk-to'], desc: 'She squints at everything through a little glass.',
    act: [() => UI.openShop('gems'), () => UI.talk('Della the Gem Trader', ['Gems! Sapphires, emeralds, rubies, and once in a blue moon a diamond. The mine gives them up now and then, and so do birds\' nests and old caskets.', 'Get a chisel and use a gem bench and you can cut them yourself. Cut gems sell for twice as much. I buy either.', 'And keep your fingers off my stall. The guards know me.'])] },
  stallholder: { name: 'Stallholder', opts: ['Trade', 'Talk-to'], desc: 'Minding the stall, and its takings.',
    act: [n => { const w = stallWares(n); if (w) UI.openShop(w.shop); else NPCS.stallholder.act[1](n); },
      n => { const w = stallWares(n); UI.talk(w ? w.who : 'Stallholder', [w ? w.lines[Math.floor(Math.random() * w.lines.length)] : 'Fresh today! Have a look.', ['Best prices in the square, I promise you.', 'Keep your hands where I can see them, mind. Someone has been helping themselves.', 'Rain or shine, the market opens.'][Math.floor(Math.random() * 3)]]); }] },
  villager: { name: 'Villager', opts: ['Talk-to', 'Pickpocket'], desc: 'One of the good folk of Emberhollow.',
    act: [() => UI.talk('Villager', [['Lovely day for it, isn\'t it?', 'Mind the stalls. The stallholders turn their backs, but the guards do not.', 'Have you tried lighting a fire on the road? Warms the soul.', 'I buried my old dog\'s bones by the chapel. The altar there is said to be blessed.'][Math.floor(Math.random() * 4)]]), n => pickpocket(n)] },
  farmer: { name: 'Farmer', opts: ['Talk-to', 'Pickpocket', 'Sell-seeds'], desc: 'Strong hands, muddy boots.',
    act: [() => UI.talk('Farmer', [['The chickens lay well this year. Their feathers make good fletching, if you have a knife and some logs for shafts.', 'Found any seeds in the woods? Bring them here. Good seed is worth more than you would think.'][Math.floor(Math.random() * 2)]]), n => pickpocket(n), () => sellSeeds()] },
  guard: { name: 'Guard', opts: ['Talk-to', 'Pickpocket'], desc: 'Keeps the peace. Mostly.',
    act: [() => UI.talk('Guard', ['Move along, citizen. And keep your hands where I can see them.']), n => pickpocket(n)] },
};
// farmers buy any seeds you forage, at a better price than the shop
function sellSeeds() {
  let coins = 0, n = 0;
  for (const [id] of SEEDS) { const k = invCount(id); if (k) { removeItem(id, k); coins += k * ITEMS[id].value; n += k; } }
  if (!n) { UI.talk('Farmer', ['You have no seeds for me. Forage the brambles and herb patches in the woods, and seeds come away now and then.']); return; }
  giveItem('coins', coins); Sfx.play('coin'); msg(`The farmer buys your ${n} seed${n > 1 ? 's' : ''} for ${coins} coins.`, 'quest');
}
function tanHides() {
  const n = Math.min(invCount('cowhide'), Math.floor(invCount('coins') / 2));
  if (!invCount('cowhide')) { UI.talk('Tanner Wick', ['You have no cowhides for me to tan. The cows are in the farm, north-east of here.']); return; }
  if (!n) { UI.talk('Tanner Wick', ['It is 2 coins a hide, and you seem to be short.']); return; }
  removeItem('cowhide', n); removeItem('coins', n * 2); giveItem('leather', n); Sfx.play('coin');
  msg(`Wick tans ${n} hide${n > 1 ? 's' : ''} into leather for ${n * 2} coins.`);
}
function questMsg(t) { msg(t, 'quest'); UI.dirty = true; }
// First Steps, Elder Maren's starter quest: each step is a thing to do once, and it finishes the moment you do it.
// The hooks call firstStep('map' | 'bank' | 'wield' | 'dummy' | 'eat' | 'pray')
const FIRST_STEPS = [null, 'map', 'bank', 'wield', 'dummy', 'eat', 'pray'];
function firstStep(ev) {
  const q = P.quests.first; if (!q || FIRST_STEPS[q] !== ev) return;
  P.quests.first = q + 1; if (!G.fast) Sfx.play('chime');
  questMsg(`First Steps: done! Next: ${QUESTS[0].text[q + 1]}`);
  if (FIRST_STEPS[q + 1] === 'wield' && P.equip.weapon) firstStep('wield'); // already holding one
}
function elderTalk() {
  const N = 'Elder Maren', q = P.quests.first || 0, step = QUESTS[0].text[q];
  if (q === 0) UI.talk(N, ['Welcome to Emberhollow, traveller. You look like someone who could make a life here.', 'This island is where newcomers learn. Nothing you do here counts towards your levels: that starts on the mainland, once you have learned what the island can teach.', 'Before the teachers, let me show you how things work. Take these shrimp; you will want them later.', 'First, open your world map. Tap the round map button on the corner of the little map, at the top.'],
    () => { P.quests.first = 1; P.flags.fs2 = 1; giveItem('cooked_shrimp', 2); questMsg('Quest started: First Steps. ' + QUESTS[0].text[1]); });
  else if (q < 7) elderMenu(['Still learning the ropes? Here is what to do next.', step, 'Anything else you want to ask me?']);
  else if (q === 7) UI.talk(N, ['Map, bank, a blade in your hand, a full belly and a prayer. You are ready.', 'Take these coins and this amulet. Now go and find the teachers: every skill has one somewhere on the island. Guide Esk, here in the square, knows where they all are.', 'Your Quests tab keeps a list of the lessons. When every one is done and the task board in the square is all ticked, Harbourmaster Quint will set you one last trial before you sail.', 'And if you ever want coins to buy things and try them out, the job board here in the square pays a bounty for goblins, as often as you like. Ask me any time.'],
    () => { giveItem('coins', 150); giveItem('amulet_vigor'); P.quests.first = 8; questMsg('Quest complete: First Steps!'); Sfx.play('level'); });
  else elderMenu(['Good to see you keeping busy. The village is better for it. What can I help you with?']);
}
// Talking to an NPC can be a tree: what they say, then answers for you to pick, each leading on to more.
// talkTree(name, tree, key): tree[key] is { say: [lines], opts: [[your words, next key or a function], ...] }.
// A key of null (or a missing opts list) ends the talk. Every NPC with more to tell than a line or two can use one.
function talkTree(name, tree, key) {
  const n = tree[key]; if (!n) return;
  const opts = (typeof n.opts === 'function' ? n.opts() : n.opts) || [];
  const lines = typeof n.say === 'function' ? n.say() : n.say;
  if (!opts.length) { UI.talk(name, lines); return; }
  UI.ask(name, lines, opts.map(([label, to]) => [label, () => typeof to === 'function' ? to() : to != null && talkTree(name, tree, to)]));
}
// Elder Maren's questions: what to do next, how to leave the island, how to try every skill, and how to earn coins
const ELDER_TREE = {
  menu: { say: () => ['What else would you like to know?'], opts: () => ELDER_ASK },
  next: { say: () => { const q = P.quests.first || 0; return q < 7 ? ['Finish your first steps with me: ' + QUESTS[0].text[q]] : ['Find the teachers. Every skill has one somewhere on the island, and each will give you a short lesson and the tools to start.', 'The island task board in the square keeps count of what you have done. Guide Esk, by the market stalls, knows where everyone is.']; }, opts: () => ELDER_ASK },
  leave: { say: ['To leave for the mainland, tick off everything on the island task board in the square: your first steps with me, a lesson from every teacher, and the few jobs that tie the skills together.', 'When it is all ticked, see Harbourmaster Quint at the east dock. She will set you one last trial before she signs you off and lets you sail.', 'Anything else you do here is for practice.'], opts: () => ELDER_ASK },
  skills: { say: ["Every skill has a teacher. Guide Esk in the square can point you to each one, and the Adventurer's Handbook on the Menu tab explains them all.", 'The toolmaker board by the smithy shows which skill makes which tool.', 'Nothing you do on the island counts towards your levels, so try anything you like. Make mistakes. That is what the island is for.'], opts: () => ELDER_ASK },
  coins: { say: () => [`If you need coins to buy materials and try things out, read the job board in the square. It always has a goblin bounty: ${BOUNTY.n} goblins for ${BOUNTY.coins} coins.`, 'You can take it as often as you like, and the shops will buy what you make, too.', 'It is only for your own use. You do not need it to leave the island.'], opts: () => ELDER_ASK },
};
const ELDER_ASK = [['What should I do next?', 'next'], ['How do I get off this island?', 'leave'], ['How can I try out all the skills?', 'skills'], ['How can I earn some coins?', 'coins'], ['Goodbye.', null]];
function elderMenu(lines) { UI.ask('Elder Maren', lines, ELDER_ASK.map(([label, to]) => [label, () => to && talkTree('Elder Maren', ELDER_TREE, to)])); }
function captainTalk() {
  const N = 'Captain Rhoswen', q = P.quests.king || 0;
  if (q === 0) UI.talk(N, ['Halt. That ladder leads down somewhere old, and something down there has woken up.', 'The gravediggers call it the Hollow King. Skeletons and worse walk the tunnels because of it.', 'If you think you are strong enough, go down and put it to rest. Bring good armour and plenty of food.'], () => { P.quests.king = 1; questMsg('Quest started: The Hollow King.'); });
  else if (q === 1) UI.talk(N, ['The Hollow King still walks. It waits in the deepest chamber, south of the skeleton hall.']);
  else if (q === 2) UI.talk(N, ['It is done? I can feel it. The air is lighter already.', 'Emberhollow owes you a great debt. Take this, with my thanks.'], () => { giveItem('coins', 1500); ['attack', 'strength', 'defence'].forEach(s => addXp(s, 3000)); P.quests.king = 3; questMsg('Quest complete: The Hollow King!'); Sfx.play('level'); });
  else UI.talk(N, ['Gloomdell is safe again, thanks to you. Well, safer.']);
}
