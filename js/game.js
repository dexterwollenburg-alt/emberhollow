'use strict';
// Emberhollow - game rules: the player, ticks, skilling, combat, items, NPCs and quests.
const G = { tick: 0, mobs: [], npcs: [], ground: [], splats: [], depleted: [], lastTick: 0, fast: false };
let P = null;
const SPAWN = [55, 49];

// ---------- sound ----------
const Sfx = {
  on: true, ctx: null,
  tone(f, d, type, vol, at) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (at || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d);
  },
  // a burst of hiss through a filter that slides from f0 to f1 (whooshes, crackles, rumbles)
  noise(d, vol, f0, f1, at) {
    const c = this.ctx, t = c.currentTime + (at || 0), n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.04, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + d);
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
    inv: new Array(INV_SIZE).fill(null), bank: [], equip: {}, style: 'accurate', atkCd: 0, eatAt: 0, quests: {}, flags: {}, dir: 2, anim: -9, lastHit: -99, swing: 0 };
  p.inv[0] = { id: 'bronze_axe', n: 1 }; p.inv[1] = { id: 'bronze_pickaxe', n: 1 }; p.inv[2] = { id: 'bronze_dagger', n: 1 }; p.inv[3] = { id: 'coins', n: 25 };
  return p;
}
const lvl = s => levelForXp(P.xp[s]);
const maxHp = () => lvl('hitpoints');
const combatLevel = () => Math.floor(.25 * (lvl('defence') + lvl('hitpoints')) + .325 * (lvl('attack') + lvl('strength')));
const totalLevel = () => SKILLS.reduce((a, s) => a + lvl(s.id), 0);
const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
function fx(x, y, kind, n, col) { if (!G.fast && typeof Render !== 'undefined') Render.burst(x, y, kind, n, col); }
function msg(text, cls) { if (!G.fast) UI.log(text, cls); }

function addXp(skill, amt) {
  const before = lvl(skill);
  amt *= XP_RATE;
  P.xp[skill] = Math.min(2e8, P.xp[skill] + amt);
  const after = lvl(skill);
  if (!G.fast) UI.xpDrop(skill, amt);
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
  UI.dirty = true; return added;
}
function giveItem(id, n = 1) {
  const a = addItem(id, n);
  if (a < n) { dropGround(id, n - a, P.x, P.y); msg(`You have no room, so the ${ITEMS[id].name.toLowerCase()} falls to the ground.`); }
}
function removeItem(id, n = 1) {
  for (let i = 0; i < INV_SIZE && n > 0; i++) { const s = P.inv[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) P.inv[i] = null; } }
  UI.dirty = true; return n === 0;
}
function dropGround(id, n, x, y) { G.ground.push({ id, n, x, y, until: G.tick + 300 }); }
function bonuses() { const b = { atk: 0, str: 0, def: 0 }; for (const k in P.equip) { const e = ITEMS[P.equip[k]].equip; b.atk += e.atk || 0; b.str += e.str || 0; b.def += e.def || 0; } return b; }
function equipItem(i) {
  const s = P.inv[i], e = ITEMS[s.id].equip;
  for (const k in (e.req || {})) if (lvl(k) < e.req[k]) { msg(`You need ${SKILL_NAME[k]} level ${e.req[k]} to use that.`); return; }
  const old = P.equip[e.slot]; P.equip[e.slot] = s.id; P.inv[i] = old ? { id: old, n: 1 } : null;
  UI.dirty = true; Sfx.play('equip');
}
function unequip(slot) {
  const id = P.equip[slot]; if (!id) return;
  if (!invFree()) { msg('You have no room in your inventory.'); return; }
  delete P.equip[slot]; addItem(id); Sfx.play('equip');
}
function eat(i) {
  const s = P.inv[i], it = ITEMS[s.id];
  if (G.tick < P.eatAt) return;
  P.inv[i] = null; P.hp = Math.min(maxHp(), P.hp + it.heal); P.eatAt = G.tick + 3; P.atkCd = Math.max(P.atkCd, 3);
  msg(`You eat the ${it.name.toLowerCase()}. It heals some health.`); Sfx.play('eat'); UI.dirty = true;
}
function playerLook() {
  const c = s => P.equip[s] && ITEMS[P.equip[s]].col;
  const L = { skin: '#e3b58c', hair: '#6b4423', shirt: c('body') || '#3f6fb5', pants: c('legs') || '#5a4630' };
  if (c('head')) L.helm = c('head'); if (c('feet')) L.boots = Art.shade(c('feet'), -.3);
  if (P.equip.weapon) L.weapon = c('weapon') || '#cfd5dd'; if (c('shield')) L.shield = c('shield');
  return L;
}

// ---------- bank and shops ----------
function deposit(i, q) {
  const s = P.inv[i]; if (!s) return;
  const id = s.id, n = Math.min(q, invCount(id));
  if (ITEMS[id].stack || n > 1) removeItem(id, n); else P.inv[i] = null;
  const b = P.bank.find(b => b.id === id); if (b) b.n += n; else P.bank.push({ id, n });
  UI.dirty = true;
}
function depositAll() { for (let i = 0; i < INV_SIZE; i++) if (P.inv[i]) deposit(i, 1e9); }
function withdraw(bi, q) {
  const b = P.bank[bi], want = Math.min(q, b.n), got = addItem(b.id, want);
  b.n -= got; if (!b.n) P.bank.splice(bi, 1);
  if (got < want) msg('Your inventory is full.');
  UI.dirty = true;
}
const sellPrice = id => ITEMS[id].value > 0 ? Math.max(1, Math.floor(ITEMS[id].value * .4)) : 0;
function buy(id, q) {
  const price = ITEMS[id].value; let got = 0;
  for (; got < q; got++) {
    if (invCount('coins') < price) { if (!got) msg("You don't have enough coins."); break; }
    if (!canHold(id)) { msg('Your inventory is full.'); break; }
    removeItem('coins', price); addItem(id, 1);
  }
  if (got) Sfx.play('coin');
}
function sell(i, q) {
  const s = P.inv[i]; if (!s || s.id === 'coins') return;
  const id = s.id, n = Math.min(q, invCount(id)), price = sellPrice(id);
  if (n > 1 || ITEMS[id].stack) removeItem(id, n); else P.inv[i] = null;
  if (price) addItem('coins', price * n);
  Sfx.play('coin'); UI.dirty = true;
}

// ---------- movement and goals ----------
function clearActivity() { P.goal = null; P.action = null; UI.closeModal(); }
function walkTo(x, y) { clearActivity(); P.path = World.findPath(P.x, P.y, (a, b) => a === x && b === y, x, y) || []; }
function setGoal(g) { clearActivity(); P.path = []; P.goal = g; }
const adj = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by) === 1;
const goalPos = g => g.obj || g.item || g.mob || g.npc;
function reached(g) { const t = goalPos(g); return g.kind === 'ground' ? (P.x === t.x && P.y === t.y) : adj(P.x, P.y, t.x, t.y); }
function pathToGoal(g) {
  const t = goalPos(g);
  return g.kind === 'ground' ? World.findPath(P.x, P.y, (a, b) => a === t.x && b === t.y) : World.findPath(P.x, P.y, (a, b) => adj(a, b, t.x, t.y));
}
// Facing is one of 8 screen directions: 0 right, 1 down-right, 2 down, 3 down-left, 4 left, 5 up-left, 6 up, 7 up-right.
// On the isometric screen, a step along the map's x goes down-right and a step along y goes down-left.
function dirOf(dx, dy, old) { if (!dx && !dy) return old; const sx = dx - dy, sy = dx + dy; return ((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8; }
function face(e, tx, ty) { e.dir = dirOf(tx - e.x, ty - e.y, e.dir); }
function teleport(x, y) { P.x = x; P.y = y; P.trail = [[x, y]]; P.path = []; P.goal = null; P.action = null; }

// ---------- what you can do to things ----------
const cap = s => s[0].toUpperCase() + s.slice(1);
function objName(o) { return o.t === 'tree' ? TREES[o.k].name : o.t === 'rock' ? ROCKS[o.k].name : OBJ_NAME[o.t] || cap(o.t); }
function objVerb(o) {
  switch (o.t) {
    case 'tree': return 'Chop down'; case 'rock': return 'Mine'; case 'fish': return FISHING[o.k].act;
    case 'furnace': return 'Smelt'; case 'anvil': return 'Smith'; case 'range': return 'Cook'; case 'workbench': return 'Craft';
    case 'bank': return 'Open'; case 'ladder': return 'Climb-' + o.k;
  }
  return null;
}
function objDesc(o) {
  if (o.t === 'tree') return o.dead ? 'A tree stump.' : `${cap(an(TREES[o.k].name.toLowerCase()))}. Needs Woodcutting level ${TREES[o.k].lvl}.`;
  if (o.t === 'rock') return o.dead ? 'There is no ore left in this rock right now.' : `A rock containing ${ITEMS[ROCKS[o.k].item].name.toLowerCase()}. Needs Mining level ${ROCKS[o.k].lvl}.`;
  return OBJ_DESC[o.t] || 'Nothing interesting.';
}
function optionsAt(tx, ty) {
  const out = [], ex = [];
  for (const m of G.mobs) if (!m.dead && m.x === tx && m.y === ty) {
    out.push({ label: 'Attack', name: m.def.name, sub: ` (level ${m.def.lvl})`, col: '#ffe14a', fn: () => setGoal({ kind: 'mob', mob: m }) });
    ex.push({ label: 'Examine', name: m.def.name, col: '#ffe14a', fn: () => msg(m.def.desc) });
  }
  for (const n of G.npcs) if (n.x === tx && n.y === ty) {
    const d = NPCS[n.type];
    d.opts.forEach((o, i) => out.push({ label: o, name: d.name, col: '#ffe14a', fn: () => setGoal({ kind: 'npc', npc: n, opt: i }) }));
    ex.push({ label: 'Examine', name: d.name, col: '#ffe14a', fn: () => msg(d.desc) });
  }
  let o = World.obj(tx, ty);
  if (!o) { const b = World.obj(tx, ty + 1); if (b && b.t === 'tree' && !b.dead) o = b; }
  if (o) {
    const v = objVerb(o), name = objName(o);
    if (v) out.push({ label: v, name, col: '#6fe0e8', fn: () => setGoal({ kind: 'obj', obj: o }) });
    ex.push({ label: 'Examine', name, col: '#6fe0e8', fn: () => msg(objDesc(o)) });
  }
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
    if (it.equip) o.push({ label: it.equip.slot === 'weapon' || it.equip.slot === 'shield' ? 'Wield' : 'Wear', ...nm, fn: () => equipItem(i) });
    if (it.heal) o.push({ label: 'Eat', ...nm, fn: () => eat(i) });
    o.push({ label: 'Drop', ...nm, fn: () => { dropGround(s.id, s.n, P.x, P.y); P.inv[i] = null; UI.dirty = true; } });
  }
  o.push({ label: 'Examine', ...nm, fn: () => msg(itemDesc(it)) });
  return o;
}
function itemDesc(it) {
  let d = it.desc || `${cap(an(it.name.toLowerCase()))}.`;
  if (it.heal) d += ` Heals ${it.heal}.`;
  if (it.equip) { const e = it.equip, b = []; if (e.atk) b.push('+' + e.atk + ' attack'); if (e.str) b.push('+' + e.str + ' strength'); if (e.def) b.push('+' + e.def + ' defence'); d += ' ' + b.join(', ') + '.'; for (const k in (e.req || {})) if (e.req[k] > 1) d += ` Needs ${SKILL_NAME[k]} ${e.req[k]}.`; }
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
  const tree = o.t === 'tree', rock = o.t === 'rock';
  const skill = tree ? 'woodcutting' : rock ? 'mining' : 'fishing', res = tree ? TREES[o.k] : rock ? ROCKS[o.k] : FISHING[o.k];
  if (o.dead) { msg(tree ? 'This tree has been cut down. It will grow back soon.' : 'There is no ore left in this rock right now.'); return; }
  const need = res.lvl || res.fish[0][1];
  if (lvl(skill) < need) { msg(`You need ${an(SKILL_NAME[skill])} level of ${need} to do that.`); return; }
  let mult = 1, toolItem;
  if (o.t === 'fish') { if (!invCount(res.tool)) { msg(`You need ${an(ITEMS[res.tool].name.toLowerCase())} to fish here.`); return; } toolItem = ITEMS[res.tool]; }
  else {
    toolItem = bestTool(tree ? 'axe' : 'pickaxe', skill);
    if (!toolItem) { msg(`You need ${tree ? 'an axe' : 'a pickaxe'} that you have the level to use.`); return; }
    mult = TOOL_MULT[toolItem.tool.tier];
  }
  if (invFree() === 0) { msg('Your inventory is too full to hold any more.'); return; }
  face(P, o.x, o.y);
  // Like the classic game, you only get a chance at a resource every few ticks (one tick = 0.6 seconds).
  P.action = { kind: 'gather', obj: o, skill, res, mult, tool: toolItem, start: G.tick, every: tree ? 4 : rock ? 4 : 5 };
  msg(tree ? 'You swing your axe at the tree.' : rock ? 'You swing your pickaxe at the rock.' : 'You start fishing.');
}
function gatherTick(a) {
  const o = a.obj, R = a.res, L = lvl(a.skill);
  if (o.dead) { nextResource(a); return; }
  if (invFree() === 0) { msg('Your inventory is too full to hold any more.'); P.action = null; return; }
  P.anim = G.tick;
  const kind = o.t === 'tree' ? 'wood' : o.t === 'rock' ? 'rock' : 'water', col = o.t === 'rock' ? ROCKS[o.k].col : null;
  if ((G.tick - a.start) % 2 === 0) { Sfx.play(o.t === 'tree' ? 'chop' : o.t === 'rock' ? 'mine' : ''); fx(o.x, o.y, kind, 3, col); }
  if ((G.tick - a.start) % a.every !== a.every - 1) return;
  const need = R.lvl || R.fish[0][1];
  if (Math.random() >= Math.min(.75, (R.base + (L - need) * .004) * a.mult)) return;
  let item = R.item, xp = R.xp;
  if (R.fish) { const ok = R.fish.filter(f => L >= f[1]), f = ok[Math.floor(Math.random() * ok.length)]; item = f[0]; xp = f[2]; }
  addItem(item, 1); addXp(a.skill, xp); Sfx.play(o.t === 'fish' ? 'fish' : 'get'); fx(o.x, o.y, kind, 8, col); if (o.t === 'tree') fx(o.x, o.y, 'leaf', 4);
  msg(o.t === 'fish' ? `You catch ${an(ITEMS[item].name.toLowerCase().replace('raw ', ''))}.` : `You get some ${ITEMS[item].name.toLowerCase()}.`, 'dim');
  if (o.t === 'rock' || (o.t === 'tree' && Math.random() < R.fell)) { o.dead = G.tick + R.respawn; G.depleted.push(o); nextResource(a); }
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
function canMake(r) { return lvl(r.skill) >= r.lvl && r.in.every(([id, n]) => invCount(id) >= n) && (!r.tool || invCount(r.tool) > 0); }
function startMake(r, q, o) {
  if (lvl(r.skill) < r.lvl) { msg(`You need ${an(SKILL_NAME[r.skill])} level of ${r.lvl} to make that.`); return; }
  if (r.tool && !invCount(r.tool)) { msg(`You need ${an(ITEMS[r.tool].name.toLowerCase())} to make that.`); return; }
  if (!canMake(r)) { msg("You don't have the materials to make that."); return; }
  UI.closeModal(); face(P, o.x, o.y);
  P.action = { kind: 'make', r, left: q, cd: r.ticks, obj: o };
}
function makeTick(a) {
  const r = a.r; P.anim = G.tick;
  if (--a.cd > 0) return;
  a.cd = r.ticks;
  if (!canMake(r)) { msg('You have run out of materials.'); P.action = null; return; }
  r.in.forEach(([id, n]) => removeItem(id, n));
  const name = ITEMS[r.out[0]].name.toLowerCase();
  let burnt = false;
  if (r.stop) { const L = lvl('cooking'); burnt = L < r.stop && Math.random() < .04 + .32 * (r.stop - L) / (r.stop - r.lvl); }
  if (burnt) { giveItem('burnt_food'); msg(`You accidentally burn the ${name.replace('cooked ', '')}.`, 'dim'); }
  else { giveItem(r.out[0], r.out[1]); addXp(r.skill, r.xp); Sfx.play('make'); fx(a.obj.x, a.obj.y, r.station === 'range' ? 'steam' : r.station === 'workbench' ? 'puff' : 'spark', 10); msg(r.stop ? `You cook the ${name.replace('cooked ', '')}.` : `You ${r.verb} ${an(name)}.`, 'dim'); }
  if (--a.left <= 0) P.action = null;
}

// ---------- combat ----------
const hitChance = (a, d) => a > d ? 1 - (d + 2) / (2 * (a + 1)) : a / (2 * (d + 1));
function splat(e, dmg) { if (!G.fast) G.splats.push({ e, dmg, t: performance.now() }); }
function playerAttack(m) {
  const b = bonuses(), st = P.style;
  const aRoll = (lvl('attack') + (st === 'accurate' ? 3 : 0) + 8) * (b.atk + 64), dRoll = (m.def.def + 9) * 64;
  const max = Math.floor(1.3 + (lvl('strength') + (st === 'aggressive' ? 3 : 0) + 8) * (b.str + 64) / 640);
  let dmg = Math.random() < hitChance(aRoll, dRoll) ? 1 + Math.floor(Math.random() * max) : 0;
  dmg = Math.min(dmg, m.hp); m.hp -= dmg; m.target = true; m.lastHit = G.tick; P.swing = performance.now(); if (dmg) m.hurtAt = performance.now(); else m.blockAt = performance.now();
  splat(m, dmg); Sfx.play(dmg ? 'hit' : 'miss');
  if (dmg) { addXp(st === 'accurate' ? 'attack' : st === 'aggressive' ? 'strength' : 'defence', dmg * 4); addXp('hitpoints', dmg * 1.33); }
  if (m.hp <= 0) killMob(m);
}
function killMob(m) {
  m.dead = true; m.diedAt = performance.now(); m.target = false; m.respawn = G.tick + m.def.respawn; fx(m.x, m.y, 'puff', 14);
  if (P.goal && P.goal.mob === m) P.goal = null;
  for (const [id, lo, hi, p] of m.def.drops) if (Math.random() < p) dropGround(id, lo + Math.floor(Math.random() * (hi - lo + 1)), m.x, m.y);
  if (m.type === 'king') {
    P.flags.king = true; msg('The Hollow King crumbles to dust. The dungeon falls silent.', 'lvl');
    if (P.quests.king === 1) { P.quests.king = 2; msg('Return to Captain Rhoswen with the news.', 'quest'); }
  }
  UI.dirty = true;
}
function mobAttack(m) {
  const b = bonuses(), aRoll = (m.def.att + 9) * 64, dRoll = (lvl('defence') + (P.style === 'defensive' ? 3 : 0) + 8) * (b.def + 64);
  const dmg = Math.min(P.hp, Math.random() < hitChance(aRoll, dRoll) ? Math.floor(Math.random() * (m.def.max + 1)) : 0);
  P.hp -= dmg; P.lastHit = G.tick; m.swing = performance.now(); if (dmg) P.hurtAt = performance.now(); else P.blockAt = performance.now(); splat(P, dmg); if (dmg) Sfx.play('hurt');
  UI.dirty = true;
  if (P.hp <= 0) { die(); return; }
  if (!P.goal && !P.path.length) { P.action = null; UI.closeModal(); P.goal = { kind: 'mob', mob: m }; }
}
function die() {
  msg('Oh dear, you have been knocked out! You wake up back in the village.', 'bad'); Sfx.play('death');
  teleport(SPAWN[0], SPAWN[1]); P.hp = maxHp(); P.dir = 2;
  for (const m of G.mobs) m.target = false;
  UI.closeModal(); UI.dirty = true;
}

// ---------- monsters ----------
function makeMob(s) { const d = MOBS[s.type]; return { type: s.type, def: d, x: s.x, y: s.y, sx: s.x, sy: s.y, hp: d.hp, target: false, cd: 0, dead: false, respawn: 0, trail: [[s.x, s.y]], dir: 2, lastHit: -99, swing: 0, hurtAt: -1e9 }; }
function mobFree(m, x, y) {
  if (World.blocked(x, y) || (x === P.x && y === P.y)) return false;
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
// Villagers potter about near their spot, and stop to face you when you come to talk.
function npcsTick() {
  for (const n of G.npcs) {
    n.trail = [[n.x, n.y]];
    if (NPC_WORK[n.type]) continue;
    const busy = (P.goal && P.goal.npc === n) || (UI.dlg && UI.dlg.npc === n) || n.still > G.tick;
    if (busy || Math.random() > .04) continue;
    const a = Math.floor(Math.random() * 3) - 1, b = a ? 0 : Math.floor(Math.random() * 3) - 1, x = n.x + a, y = n.y + b;
    if ((!a && !b) || Math.abs(x - n.hx) > 2 || Math.abs(y - n.hy) > 2 || !mobFree(n, x, y)) { if (Math.random() < .5) n.dir = Math.floor(Math.random() * 8); continue; }
    n.x = x; n.y = y; n.trail.push([x, y]); n.dir = dirOf(a, b, n.dir);
  }
}
function mobsTick() {
  const cb = combatLevel();
  for (const m of G.mobs) {
    m.trail = [[m.x, m.y]];
    if (m.dead) { if (G.tick >= m.respawn) { m.dead = false; m.x = m.sx; m.y = m.sy; m.hp = m.def.hp; m.trail = [[m.x, m.y]]; } continue; }
    if (m.cd > 0) m.cd--;
    const dx = P.x - m.x, dy = P.y - m.y, d = Math.max(Math.abs(dx), Math.abs(dy));
    const home = Math.max(Math.abs(m.x - m.sx), Math.abs(m.y - m.sy));
    if (!m.target && m.def.aggro && d <= 3 && cb <= m.def.lvl * 2) m.target = true;
    if (m.target) {
      if (home > 12 || d > 10) { m.target = false; continue; }
      if (adj(m.x, m.y, P.x, P.y)) { face(m, P.x, P.y); if (m.cd <= 0) { mobAttack(m); m.cd = m.def.speed; } }
      else if (d === 0) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (mobStep(m, a, b)) break; }
      else if (Math.abs(dx) === 1 && Math.abs(dy) === 1) { if (!mobStep(m, dx, 0)) mobStep(m, 0, dy); }
      else mobStep(m, Math.sign(dx), Math.sign(dy));
    } else {
      if (m.hp < m.def.hp && G.tick % 8 === 0) m.hp++;
      if (home > m.def.wander) mobStep(m, Math.sign(m.sx - m.x), Math.sign(m.sy - m.y));
      else if (Math.random() < .1) { const a = Math.floor(Math.random() * 3) - 1, b = Math.floor(Math.random() * 3) - 1; if (Math.max(Math.abs(m.x + a - m.sx), Math.abs(m.y + b - m.sy)) <= m.def.wander) mobStep(m, a, b); }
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
  if (g.kind === 'npc') { face(g.npc, P.x, P.y); g.npc.still = G.tick + 15; NPCS[g.npc.type].act[g.opt](); if (UI.dlg) UI.dlg.npc = g.npc; return; }
  const o = g.obj;
  switch (o.t) {
    case 'tree': case 'rock': case 'fish': startGather(o); break;
    case 'furnace': case 'anvil': case 'range': case 'workbench': UI.openMake(o); break;
    case 'bank': UI.openBank(); break;
    case 'ladder':
      if (o.k === 'down') { teleport(155, 48); msg('You climb down into the dark.'); } else { teleport(58, 10); msg('You climb back up to the mine.'); }
      break;
  }
}
function playerTick() {
  P.trail = [[P.x, P.y]];
  if (P.atkCd > 0) P.atkCd--;
  if (G.tick % 20 === 0 && P.hp < maxHp()) { P.hp++; UI.dirty = true; }
  let g = P.goal;
  if (g && g.kind === 'mob' && g.mob.dead) g = P.goal = null;
  if (g && g.kind === 'ground' && !G.ground.includes(g.item)) g = P.goal = null;
  if (g && !reached(g) && (g.kind === 'mob' || !P.path.length)) {
    const p = pathToGoal(g);
    if (!p) { if (!g.auto) msg("I can't reach that."); P.goal = g = null; P.path = []; } else P.path = p;
  }
  for (let i = 0; i < 2 && P.path.length; i++) {
    const [nx, ny] = P.path.shift();
    if (World.blocked(nx, ny)) { P.path = []; break; }
    face(P, nx, ny); P.x = nx; P.y = ny; P.trail.push([nx, ny]);
    if (g && reached(g)) { P.path = []; break; }
  }
  if (g && reached(g)) arrive(g);
  if (P.goal && P.goal.kind === 'mob') {
    const m = P.goal.mob;
    if (reached(P.goal)) { face(P, m.x, m.y); if (P.atkCd <= 0) { playerAttack(m); P.atkCd = 4; } }
    return;
  }
  const a = P.action;
  if (a) { if (a.kind === 'gather') gatherTick(a); else makeTick(a); }
}
function tick() {
  G.tick++;
  playerTick();
  if (!G.fast) { mobsTick(); npcsTick(); }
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
  P.trail = [[P.x, P.y]];
  const gains = SKILLS.filter(s => P.xp[s.id] > before[s.id]).map(s => `${Math.round(P.xp[s.id] - before[s.id]).toLocaleString()} ${s.name} xp`);
  if (done > 20 && gains.length) msg(`While you were away you kept working and gained ${gains.join(', ')}.`, 'quest');
  UI.dirty = true;
}

// ---------- villagers and quests ----------
const NPCS = {
  elder: { name: 'Elder Maren', opts: ['Talk-to'], act: [() => elderTalk()], desc: 'The village elder. She has seen a lot of winters.' },
  banker: { name: 'Banker Tolly', opts: ['Bank', 'Talk-to'], desc: 'He counts things. Constantly.',
    act: [() => UI.openBank(), () => UI.talk('Banker Tolly', ['Welcome to the Bank of Emberhollow. Anything you leave with me is kept safe, and it stays safe even if you get knocked out.', 'The chests behind me work too, if I look busy.'])] },
  shopkeeper: { name: 'Shopkeeper Odd', opts: ['Trade', 'Talk-to'], desc: 'Sells a bit of everything.',
    act: [() => UI.openShop('general'), () => UI.talk('Shopkeeper Odd', ['Nets, rods, needles, tools. If you can carry it, I probably sell it.', 'I buy things too. Not for much, mind.'])] },
  smith: { name: 'Brenna the Smith', opts: ['Trade', 'Talk-to'], desc: 'Arms like tree trunks.',
    act: [() => UI.openShop('smith'), () => UI.talk('Brenna the Smith', ['Smelt your ore into bars at my furnace, then hammer the bars into gear at the anvil. Help yourself.', 'Bronze needs one copper and one tin. Steel needs iron and two coal. Better metals need better smithing.'])] },
  cook: { name: 'Cook Pim', opts: ['Talk-to'], desc: 'Smells faintly of onions.',
    act: [() => UI.talk('Cook Pim', ['Use my range whenever you like. You will burn things at first. Everyone does.', 'Cooked food heals you. Click it in your inventory to eat, even in the middle of a fight.'])] },
  tanner: { name: 'Tanner Wick', opts: ['Tan hides', 'Talk-to'], desc: 'His hands are stained brown.',
    act: [() => tanHides(), () => UI.talk('Tanner Wick', ['Bring me cowhides and I will tan them into leather for 2 coins each.', 'With a needle and thread you can stitch leather into armour at my workbench.'])] },
  fisher: { name: 'Old Gil', opts: ['Trade', 'Talk-to'], desc: 'He has been fishing here since before the lake was wet.',
    act: [() => UI.openShop('fishing'), () => UI.talk('Old Gil', ['Shrimp bite right here on the north shore. All you need is a net.', 'Trout and salmon want a rod, over on the west bank by the willows. For lobster and swordfish, walk the road east to the dock.'])] },
  captain: { name: 'Captain Rhoswen', opts: ['Talk-to'], act: [() => captainTalk()], desc: 'She keeps one hand on her sword.' },
};
function tanHides() {
  const n = Math.min(invCount('cowhide'), Math.floor(invCount('coins') / 2));
  if (!invCount('cowhide')) { UI.talk('Tanner Wick', ['You have no cowhides for me to tan. The cows are in the farm, north-east of here.']); return; }
  if (!n) { UI.talk('Tanner Wick', ['It is 2 coins a hide, and you seem to be short.']); return; }
  removeItem('cowhide', n); removeItem('coins', n * 2); giveItem('leather', n); Sfx.play('coin');
  msg(`Wick tans ${n} hide${n > 1 ? 's' : ''} into leather for ${n * 2} coins.`);
}
function questMsg(t) { msg(t, 'quest'); UI.dirty = true; }
function elderTalk() {
  const N = 'Elder Maren', q = P.quests.first || 0;
  if (q === 0) UI.talk(N, ['Welcome to Emberhollow, traveller. You look like someone who could make a life here.', 'Everything here is earned with your own two hands. The more you do a thing, the better you get at it.', 'Let us start simple. Take your axe to the trees west of the village and bring me 3 logs.'], () => { P.quests.first = 1; questMsg('Quest started: First Steps.'); });
  else if (q === 1) {
    if (invCount('logs') >= 3) { removeItem('logs', 3); UI.talk(N, ['Good, strong logs. You have the knack.', 'Now, food. Take this net to the lake, south down the road, and catch some shrimp. Cook them on the range in the kitchen and bring me 2.'], () => { giveItem('small_net'); P.quests.first = 2; questMsg('Elder Maren hands you a small fishing net.'); }); }
    else UI.talk(N, ['I still need 3 logs. Click a tree west of the village to start chopping.']);
  } else if (q === 2) {
    if (invCount('cooked_shrimp') >= 2) { removeItem('cooked_shrimp', 2); UI.talk(N, ['Mmm. Only slightly burnt.', 'Last lesson. Follow the road north to the mine. Dig up one copper ore and one tin ore, and smelt them into a bronze bar at the furnace in the smithy.'], () => { P.quests.first = 3; UI.dirty = true; }); }
    else UI.talk(N, ['Bring me 2 cooked shrimp. Net them at the lake to the south, then cook them on the range in the kitchen.']);
  } else if (q === 3) {
    if (invCount('bronze_bar') >= 1) { removeItem('bronze_bar', 1); UI.talk(N, ['A fine bar. You could hammer bars like this into weapons and armour at the anvil.', 'You have learned all I can teach. Take these coins and this amulet. The rest of Emberhollow is yours to explore.', 'If you want a real challenge one day, Captain Rhoswen up at the mine is looking for help.'], () => { giveItem('coins', 150); giveItem('amulet_vigor'); P.quests.first = 4; questMsg('Quest complete: First Steps!'); Sfx.play('level'); }); }
    else UI.talk(N, ['Bring me a bronze bar. Mine copper and tin at the mine to the north, then use the furnace in the smithy.']);
  } else UI.talk(N, ['Good to see you keeping busy. The village is better for it.']);
}
function captainTalk() {
  const N = 'Captain Rhoswen', q = P.quests.king || 0;
  if (q === 0) UI.talk(N, ['Halt. The ladder in this mine leads somewhere old, and something down there has woken up.', 'The miners call it the Hollow King. Skeletons and worse walk the tunnels because of it.', 'If you think you are strong enough, go down and put it to rest. Bring good armour and plenty of food.'], () => { P.quests.king = 1; questMsg('Quest started: The Hollow King.'); });
  else if (q === 1) UI.talk(N, ['The Hollow King still walks. It waits in the deepest chamber, south of the skeleton hall.']);
  else if (q === 2) UI.talk(N, ['It is done? I can feel it. The air is lighter already.', 'Emberhollow owes you a great debt. Take this, with my thanks.'], () => { giveItem('coins', 1500); ['attack', 'strength', 'defence'].forEach(s => addXp(s, 3000)); P.quests.king = 3; questMsg('Quest complete: The Hollow King!'); Sfx.play('level'); });
  else UI.talk(N, ['The mine is safe again, thanks to you. Well, safer.']);
}
