'use strict';
// Emberhollow - the skill fill-out, wired up. The six fill_*.js files are data: this file gives the parts that work on
// the island build something to do. Loaded after fill_crafts.js (and before main.js, so saved prayers are kept).
//   Prayer: the later prayers (PRAYERS_LATER) join the Prayer tab, and the town recalls (RECALLS) are cast from it.
//   Magic: utility, debuff and enchant spells (max: null) are cast from the Magic tab. Magic never carries you anywhere.
//   Combat: weapon and armour traits (burn, tide, star, aether), vsUndead, stagger, hpOnKill; debuffs on foes.
//   Gathering: masterwork luck, the dowsing rod, enchanted jewellery; Smithing: smithSave.
//   Potions and food: ward, glow, breath, cure venom, warm and cool. Lights: helmets, starmetal, glows.
// Hooks for things that only exist on the mainland (cold, heat, venom) keep their state here for the mainland to read.
{
  const now = () => performance.now();
  const T = secs => Math.round(secs / .6); // seconds to ticks
  const fxs = () => P.fx || (P.fx = {});
  const fxOn = k => !!(P.fx && G.tick < (P.fx[k] || 0));
  const fxSet = (k, secs) => { fxs()[k] = Math.max(P.fx[k] || 0, G.tick + T(secs)); };
  const praying = id => P.prayers.includes(id);
  const worn = () => Object.values(P.equip || {}).filter(id => id && ITEMS[id]);
  const wornHas = k => worn().some(id => ITEMS[id][k]);
  const charmOn = g => worn().some(id => ITEMS[id].charm === g);
  const ticks = n => Math.max(1, Math.round(n));
  window.fxOn = fxOn;

  // ============================== state the mainland will read ==============================
  // coldWarded(): the Frostmere cold cannot touch you. heatWarded(): nor the Cinderpeak heat.
  window.coldWarded = () => fxOn('ward_frost') || fxOn('warm') || praying('frost_vigil') || charmOn('firegarnet');
  window.heatWarded = () => fxOn('ward_fire') || fxOn('cool') || charmOn('firegarnet') || wornHas('fireproof');
  // venom: nothing on the island bites with it yet; whatever does on the mainland sets P.fx.venom (ticks left)
  window.envenom = secs => { fxSet('venom', secs); msg('You have been envenomed!', 'bad'); UI.dirty = true; };
  XTICK.push(() => {
    if (!P.fx) return;
    if (fxOn('venom') && G.tick % 30 === 0 && P.hp > 1) { P.hp--; splat(P, 1); UI.dirty = true; }
    // the glows, wards and warmth wearing off
    for (const [k, txt] of [['glow', 'The glow about you fades.'], ['ward_frost', 'The frost ward wears off.'], ['ward_fire', 'The fire ward wears off.'], ['warm', 'The warmth inside you fades.'],
      ['cool', 'The coolness inside you fades.'], ['breath', 'Your lungs feel ordinary again.'], ['wisp', 'Your wisp-light drifts away.'], ['deeplight', 'The cold green light goes out.'], ['still', 'The water stirs again.'],
      ['lure', 'The lure-light over your traps fades.'], ['sounding', 'The bubble of air round your head pops.'], ['deepward', 'Your Deep Ward fades.']])
      if (P.fx[k] && G.tick >= P.fx[k]) { delete P.fx[k]; msg(txt, 'dim'); UI.dirty = true; }
  });

  // ============================== lights ==============================
  // a worn caver's or slayer helmet, starmetal gear (it glows), a glow from food or a potion, a wisp, a prayer
  XLIGHT.push(() => worn().find(id => ITEMS[id].light) || P.inv.map(s => s && s.id).find(id => id && ITEMS[id].light && ITEMS[id].equip && ITEMS[id].equip.slot === 'head'));
  XLIGHT.push(() => worn().some(id => ITEMS[id].trait === 'star' && ITEMS[id].equip.slot !== 'ammo') ? 'glow' : null);
  XLIGHT.push(() => (fxOn('glow') || fxOn('wisp') || fxOn('deeplight') || praying('lantern_blessing')) ? 'glow' : null);

  // ============================== breath under water ==============================
  // how much longer you can stay down: a potion, a prayer, a spell, a sealed helmet or the Drowned King's plate
  window.breathMult = () => (1 + (fxOn('breath') ? .5 : 0) + (praying('tidebreath') ? .25 : 0) + (fxOn('sounding') ? .5 : 0)
    + worn().reduce((t, id) => t + (ITEMS[id].breath ? ITEMS[id].breath * .25 : 0), 0) + (P.equip.body === 'drowned_plate' ? .25 : 0));

  // ============================== Prayer ==============================
  // The later prayers join the book. Their extra stats ride on `adds` (a hymn lifts three at once); the prayers that only
  // matter on the mainland are shown but cannot be turned on yet (`mainland`).
  const ADDS = { hymn_melee: { atk: .2, str: .23, def: .15 }, hymn_rng: { rng: .2, def: .15 }, hymn_mag: { mag: .25, def: .15 } };
  const MAINLAND = { weight: 'You carry no load on the island worth lightening. Out on the mainland, with a full pack, it will matter.',
    keep: 'On the island nothing is lost when you fall. On the mainland it will keep one more item safe.',
    cold: 'There is no cold on the island to ward off. Pray it in the Frostmere.' };
  Object.assign(PRAYER_COL, { light: '#ffe08a', weight: '#c8b890', breath: '#6ab8f0', protect_mag: '#b08ae8', protect_rng: '#96e06a', protect_mel: '#ff8a6a', run: '#f0d070', farming: '#7ac05a',
    mag: '#c494e6', keep: '#e8c070', wardsave: '#b8a0e8', thorns: '#ff6a2a', cold: '#bfe8ff', hymn_melee: '#ff9a4a', hymn_rng: '#a8e07a', hymn_mag: '#b08ae8', nightdrain: '#f0e08a', leech: '#e04a7a', revive: '#ffd0e0' });
  Object.assign(PRAYER_TEXT, { mag: 'Magic' });
  for (const p of window.PRAYERS_LATER || []) {
    if (PRAYER_BY[p.id]) continue;
    const q = Object.assign({}, p); if (ADDS[p.stat]) q.adds = ADDS[p.stat]; if (MAINLAND[p.stat]) q.mainland = MAINLAND[p.stat];
    PRAYERS.push(q); PRAYER_BY[q.id] = q;
  }
  PRAYERS.sort((a, b) => a.lvl - b.lvl);
  const statsOf = p => p.stat.startsWith('protect_') ? ['protect'] : p.adds ? Object.keys(p.adds) : [p.stat];
  pray = function (stat) {
    let m = 1;
    for (const id of P.prayers) { const p = PRAYER_BY[id]; if (!p) continue; if (p.stat === stat) m += p.amt; else if (p.adds && p.adds[stat]) m += p.adds[stat]; }
    return m;
  };
  // turning one on turns off any other that lifts the same thing (a hymn and an Attack prayer; two wards)
  togglePrayer = function (id) {
    const p = PRAYER_BY[id];
    if (P.prayers.includes(id)) P.prayers = P.prayers.filter(x => x !== id);
    else {
      if (lvl('prayer') < p.lvl) { msg(`You need a Prayer level of ${p.lvl} to use ${p.name}.`); return; }
      if (p.mainland) { msg(p.mainland); return; }
      if (P.pp <= 0) { msg('You have run out of prayer points. Pray at an altar to recharge them.'); return; }
      const mine = statsOf(p);
      P.prayers = P.prayers.filter(x => !statsOf(PRAYER_BY[x]).some(s => mine.includes(s))); P.prayers.push(id); firstStep('pray'); prayStep('on');
      if (id === 'second_life') msg('If you fall while it is on, you will rise again.', 'dim');
    }
    Sfx.play('blip'); UI.dirty = true;
  };
  // Starlit Grace: under a night sky the other prayers drain half as fast
  { const base = prayerTick;
    prayerTick = function () {
      const back = praying('starlit_grace') && G.isNight ? P.prayers.reduce((t, id) => t + (id === 'starlit_grace' ? 0 : PRAYER_BY[id].drain), 0) / 2 : 0;
      base(); if (back && P.prayers.length) P.pp = Math.min(lvl('prayer'), P.pp + back);
    }; }
  // Second Wind: run energy comes back twice as fast. Aetherite armour: running costs less (all three pieces: nothing)
  { let lx = null, ly = null;
    XTICK.push(() => {
      const moved = lx !== null && (P.x !== lx || P.y !== ly); lx = P.x; ly = P.y;
      if (praying('second_wind') && !(P.running && moved) && P.energy < 100) P.energy = Math.min(100, P.energy + (moved ? .18 : .45));
      if (P.running && moved) { const n = ['head', 'body', 'legs'].filter(s => P.equip[s] && ITEMS[P.equip[s]].trait === 'aether').length; if (n) P.energy = Math.min(100, P.energy + 2.8 * n / 3); }
    }); }
  // Harvest Blessing: a tenth more from the patch
  { const base = harvestTick;
    harvestTick = function (a) {
      const st = patchState(a.obj), item = st && st.F && st.F.item, n0 = item ? invCount(item) : 0;
      base(a);
      if (item && praying('harvest_blessing') && invCount(item) > n0 && Math.random() < .1 && canHold(item)) { addItem(item, 1); msg('The blessing gives you a little extra.', 'dim'); }
    }; }
  // Wardsong: now and then a ward is not used up
  { const base = XACT.banish;
    XACT.banish = a => { const had = a.ward && invCount(a.ward); base(a); if (a.ward && praying('wardsong') && invCount(a.ward) < had && Math.random() < .25) { giveItem(a.ward); msg('Your ward survives, still bright.', 'dim'); } }; }
  // Second Life (and a heartgem charm): rise again instead of falling
  { const base = die;
    die = function () {
      if (praying('second_life')) {
        P.prayers = P.prayers.filter(x => x !== 'second_life'); P.hp = Math.max(1, Math.ceil(maxHp() / 4));
        msg('You fall... and rise again. Your Second Life prayer is spent.', 'lvl'); Sfx.play('chime'); fx(P.x, P.y, 'level', 18, '#ffd0e0'); UI.dirty = true; return;
      }
      const slot = Object.keys(P.equip).find(s => P.equip[s] && ITEMS[P.equip[s]].charm === 'heartgem');
      if (slot) {
        const id = P.equip[slot]; P.equip[slot] = ITEMS[id].plain; P.hp = Math.max(1, Math.ceil(maxHp() / 5));
        msg(`Your ${ITEMS[id].name.toLowerCase()} beats once, hard, and you wake. Its enchantment is spent.`, 'lvl'); Sfx.play('chime'); fx(P.x, P.y, 'level', 18, '#e04a7a'); UI.dirty = true; return;
      }
      base();
    }; }

  // ----- recalls: a prayer that carries you to a town's shrine, for prayer points (no runes) -----
  // Only the island's own places are open: the chapel altar, and the nearest bank. The rest wait for the mainland.
  const freeNear = (x, y) => { for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!World.blocked(x + dx, y + dy)) return [x + dx, y + dy]; return null; };
  const objsOf = t => World.objs.filter(o => o && o.t === t);
  const RECALL_TO = {
    recall_emberhollow: () => { const a = objsOf('altar')[0]; return a && freeNear(a.x, a.y); },
    recall_bank: () => { let b = null, bd = 1e9; for (const o of objsOf('bank')) { const d = Math.max(Math.abs(o.x - P.x), Math.abs(o.y - P.y)); if (d < bd) { bd = d; b = o; } } return b && freeNear(b.x, b.y); },
  };
  window.castRecall = function (r) {
    if (lvl('prayer') < r.lvl) { msg(`You need a Prayer level of ${r.lvl} to use ${r.name}.`); return; }
    const to = RECALL_TO[r.id] && RECALL_TO[r.id]();
    if (!to) { msg(`${r.name} carries you to ${r.to}, on the mainland. The way is not open from the island yet.`); return; }
    if (agilBusy() || (P.flags && P.flags.afloat)) { msg('You cannot pray a recall from here.'); return; }
    if (G.tick < (P.castCd || 0)) return;
    if (P.pp < r.pp) { msg(`You need ${r.pp} prayer points for ${r.name}. Pray at an altar to recharge them.`); return; }
    P.pp -= r.pp; P.castCd = G.tick + 4; addXp('prayer', r.xp); clearActivity(); P.path = []; P.goal = null;
    fx(P.x, P.y, 'level', 16, '#f0e6c8'); Sfx.play('chime'); teleport(to[0], to[1]); fx(to[0], to[1], 'level', 16, '#f0e6c8');
    msg(`You pray, and ${r.id === 'recall_bank' ? 'the coffers call you home' : 'the hearth carries you to the chapel'}.`, 'dim'); UI.dirty = true;
  };
  window.recallOpen = r => !!(RECALL_TO[r.id] && RECALL_TO[r.id]());

  // ============================== combat ==============================
  // which monsters are the restless dead (silver hurts them more; a silvered shield turns their blows)
  for (const k of ['skeleton', 'king', 'barrow_ghoul', 'ash_wraith', 'drowned_knight', 'drowned_king']) if (MOBS[k]) MOBS[k].undead = 1;
  // a foe's weakenings: m.weak = { acc, def, mdef, rngTaken, all: [amount, until tick] }
  const weak = (m, k) => m.weak && m.weak[k] && G.tick < m.weak[k][1] ? m.weak[k][0] : 0;
  const bound = m => now() < (m.bindUntil || 0);
  window.mobBound = bound;
  const traitOf = kind => { const w = P.equip.weapon && ITEMS[P.equip.weapon]; if (kind === 'ranged') { const a = P.equip.ammo && ITEMS[P.equip.ammo]; return (a && a.trait) || (w && w.trait); } return kind === 'melee' && w ? w.trait : null; };
  function aim(m, kind, o) {
    o = Object.assign({}, o);
    let acc = 1 + weak(m, 'def') + weak(m, 'all') + (kind === 'magic' ? weak(m, 'mdef') : 0), mul = 1;
    if (kind !== 'magic' && traitOf(kind) === 'star') acc *= 1.1; // starmetal finds the gaps in armour
    if (kind === 'melee' && m.def.undead) { const w = P.equip.weapon && ITEMS[P.equip.weapon]; if (w && w.vsUndead) mul *= w.vsUndead; }
    if (kind === 'ranged') mul *= 1 + weak(m, 'rngTaken');
    if (acc !== 1) o.acc = (o.acc || 1) * acc; if (mul !== 1) o.mul = (o.mul || 1) * mul;
    return o;
  }
  // after a hit lands: traits, a stagger, a leech, health from a war-belt on a kill
  function landed(m, dmg, kind, killed) {
    const t = traitOf(kind), w = P.equip.weapon && ITEMS[P.equip.weapon];
    if (killed) { const belt = P.equip.belt && ITEMS[P.equip.belt]; if (belt && belt.hpOnKill && P.hp < maxHp()) { P.hp = Math.min(maxHp(), P.hp + belt.hpOnKill); UI.dirty = true; } }
    if (praying('soulsong')) { P.hp = Math.min(maxHp(), P.hp + sround(dmg * .1)); P.pp = Math.min(lvl('prayer'), P.pp + .25); UI.dirty = true; }
    if (killed || m.dead) return;
    if (t === 'burn' && Math.random() < .15) burnMob(m, 1, 4);
    if (t === 'tide') m.slowUntil = Math.max(m.slowUntil || 0, now() + 3000);
    if (kind === 'melee' && w && w.stagger && Math.random() < w.stagger) { m.stunUntil = G.tick + 3; m.cd = Math.max(m.cd || 0, 3); fx(m.x, m.y, 'stun', 6); msg(`The ${m.def.name.toLowerCase()} staggers!`, 'dim'); }
    if (t === 'aether' && kind !== 'magic' && Math.random() < .1) {
      // an aetherite weapon strikes twice now and then
      const d2 = Math.min(m.hp, 1 + Math.floor(Math.random() * Math.max(1, dmg)));
      m.hp -= d2; splat(m, d2, 180); if (m.hp <= 0) { killMob(m); landed(m, d2, kind, true); }
    }
  }
  window.burnMob = (m, dmg, n) => { m.burn = { dmg, n: Math.max(n, (m.burn && m.burn.n) || 0), next: G.tick + 3 }; fx(m.x, m.y, 'spark', 6, '#ff7a30'); };
  XTICK.push(() => {
    for (const m of G.mobs) {
      if (!m.burn || m.dead) { if (m.burn && m.dead) m.burn = null; continue; }
      if (G.tick < m.burn.next) continue;
      const d = Math.min(m.hp, m.burn.dmg); m.hp -= d; splat(m, d); fx(m.x, m.y, 'spark', 5, '#ff7a30'); m.target = !m.def.still;
      m.burn.next = G.tick + 3; if (--m.burn.n <= 0) m.burn = null;
      if (m.hp <= 0) { if (m.def.still) m.hp = m.def.hp; else killMob(m); }
      UI.dirty = true;
    }
  });
  const wrapHit = (base, kind, spellArg) => function (m, a, b) {
    const o = aim(m, kind, spellArg ? b : a), h0 = m.hp, dead0 = m.dead;
    if (spellArg) base(m, a, o); else base(m, o);
    if (m.def.still || dead0) return;
    const dmg = h0 - Math.max(0, m.hp);
    if (dmg > 0) landed(m, dmg, kind, m.dead);
  };
  playerAttack = wrapHit(playerAttack, 'melee');
  shoot = wrapHit(shoot, 'ranged');
  castAt = wrapHit(castAt, 'magic', true);
  // a foe's blows on you: wards, a weakened foe, a silvered shield, thorns and charms
  const mobKind = m => m.def.style || (MOB_RANGED_KIND[m.type]) || 'mel';
  const MOB_RANGED_KIND = { goblin_shaman: 'mag' };
  { const base = mobAttack;
    mobAttack = function (m, mul = 1, acc = 1, scale = 1) {
      const k = mobKind(m);
      acc *= 1 - weak(m, 'acc') - weak(m, 'all');
      mul *= 1 - weak(m, 'all');
      if (praying('ward_' + { mel: 'melee', rng: 'missiles', mag: 'magic' }[k])) mul *= .4;
      if (k === 'mag' && fxOn('deepward')) mul *= .75;
      if (m.def.undead) { const sh = P.equip.shield && ITEMS[P.equip.shield]; if (sh && sh.vsUndead) mul /= sh.vsUndead; }
      const h0 = P.hp; base(m, mul, acc, scale);
      const dmg = h0 - P.hp; if (dmg <= 0 || P.hp <= 0 || m.dead) return;
      let back = 0;
      if (praying('emberheart')) back += Math.max(1, sround(dmg * .1));
      if (charmOn('emerald') && Math.random() < .3) back += 1;
      if (back) { back = Math.min(back, m.hp); m.hp -= back; splat(m, back, 120); if (m.hp <= 0) killMob(m); }
      if (charmOn('ruby') && P.hp < maxHp() / 3) { P.hp++; fx(P.x, P.y, 'level', 5, '#d8203a'); }
      UI.dirty = true;
    }; }
  // held in place, or slowed (classic combat: monsters step tile by tile; action combat reads mobBound in combat.js)
  { const base = mobStep;
    mobStep = function (m, dx, dy) {
      if (m.target && bound(m)) return true;
      if (m.target && now() < (m.slowUntil || 0) && G.tick % 2) return true;
      return base(m, dx, dy);
    }; }

  // ============================== Magic: spells that are not attacks ==============================
  // the foe you are fighting, or else the nearest one that is after you
  function curFoe() {
    const ok = m => m && !m.dead && !m.def.still && Math.max(Math.abs(m.x - P.x), Math.abs(m.y - P.y)) <= 7;
    for (const m of [Combat.focus, Combat.lock, P.goal && P.goal.mob]) if (ok(m)) return m;
    let best = null, bd = 99;
    for (const m of G.mobs) if (ok(m) && m.target) { const d = Math.max(Math.abs(m.x - P.x), Math.abs(m.y - P.y)); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  const canCast = sp => {
    if (lvl('magic') < sp.lvl) { msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); return false; }
    if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); return false; }
    if (G.tick < (P.castCd || 0)) return false;
    return true;
  };
  const paid = (sp, x, y) => { useRunes(sp); addXp('magic', sp.xp); P.castCd = G.tick + 3; P.swing = now(); Sfx.play('whoosh'); fx(x == null ? P.x : x, y == null ? P.y : y, 'level', 10, sp.col); UI.dirty = true; };
  const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const dirTo = (dx, dy) => DIRS[(Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8];
  // spells you point at a thing in your bag (like a transmute)
  const ON_ITEM = {
    forgeheart: { ask: 'Tap an ore in your bag to melt it into a bar.' },
    charge_orb: { ask: 'Tap a glass orb in your bag to fill it with a storm.' },
  };
  const castOnFoe = (sp, f) => {
    const m = curFoe(); if (!m) { msg(`There is no foe near you to cast ${sp.name} on.`); return; }
    paid(sp, m.x, m.y); m.target = true; f(m);
    if (!G.fast) G.shots.push({ a: P, b: m, t: now(), dur: 300, col: sp.col, spell: true });
  };
  const weaken = (m, k, amt, secs) => { (m.weak = m.weak || {})[k] = [Math.abs(amt), G.tick + T(secs)]; };
  function castUtility(sp) {
    const e = sp.effect || {}, id = sp.id;
    if (sp.kind === 'enchant' || ON_ITEM[id]) {
      if (lvl('magic') < sp.lvl) { msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); return; }
      UI.castItem = UI.castItem === id ? null : id; UI.tab = UI.castItem ? 'inv' : 'magic';
      if (UI.castItem) msg(ON_ITEM[id] ? ON_ITEM[id].ask : `Tap ${e.gem === 'opal' || e.gem === 'emerald' ? 'an' : 'a'} ${e.gem} ring, necklace, bracelet or amulet in your bag to enchant it.`);
      UI.dirty = true; return;
    }
    if (!canCast(sp)) return;
    const mist = World.T.MARSH != null && World.get(P.x, P.y) === World.T.MARSH ? 2 : 1; // Mistveil lasts twice as long in the Mistfen
    if (sp.kind === 'debuff') {
      castOnFoe(sp, m => {
        const nm = m.def.name.toLowerCase();
        if (e.bind) {
          if (id === 'frostlock' && m.def.fire) { msg(`The ${nm} shrugs off the ice.`); return; }
          m.bindUntil = now() + e.bind * 1000; m.route = null; msg(`${id === 'frostlock' ? 'Ice locks' : 'Roots hold'} the ${nm} where it stands.`, 'dim');
          if (id === 'thornbind') burnMob(m, 1, 3);
        } else if (e.burn) { burnMob(m, e.burn, 8); msg(`The ${nm} is branded with fire.`, 'dim'); }
        else if (e.stat === 'acc') { weaken(m, 'acc', e.amt, e.secs * mist); msg(`Mist wraps the ${nm}.`, 'dim'); }
        else if (e.stat === 'def') { weaken(m, 'def', e.amt * (/iron|steel|knight|golem/.test(m.type) ? 2 : 1), e.secs); msg(`Rust creeps over the ${nm}.`, 'dim'); }
        else if (e.stat === 'mdef') { weaken(m, 'mdef', e.amt, e.secs); msg(`The ${nm}'s ward against spells is hollowed out.`, 'dim'); }
        else if (e.stat === 'rngTaken') { weaken(m, 'rngTaken', e.amt, e.secs); msg(`A star burns on the ${nm}'s brow.`, 'dim'); }
        else if (e.stat === 'all') { weaken(m, 'all', e.amt, e.secs); msg(`Your shadow falls over the ${nm}, and its light goes out.`, 'dim'); }
      });
      return;
    }
    // utility
    if (id === 'wisp_light') { paid(sp); fxSet('wisp', e.light); msg('A little light floats up and follows you.', 'dim'); return; }
    if (id === 'lantern_deep') { paid(sp); fxSet('deeplight', e.light); msg('A cold green light hangs over you. It will burn under water.', 'dim'); return; }
    if (id === 'kindle') {
      const log = Object.keys(FIRE_LOGS).filter(k => invCount(k) && lvl('firemaking') >= FIRE_LOGS[k][0]).sort((a, b) => FIRE_LOGS[b][0] - FIRE_LOGS[a][0])[0];
      if (!log) { msg('You need some logs you can burn to kindle.'); return; }
      if (!canBurn(P.x, P.y)) { msg("You can't light a fire here."); return; }
      paid(sp); P.kindle = true; try { lightFire(log); } finally { P.kindle = false; }
      if (P.action && P.action.kind === 'fire') { P.action.kindled = true; addXp('firemaking', 5); }
      return;
    }
    if (id === 'dowse') {
      let best = null, bd = 1e9;
      for (const o of World.objs) if (o && (o.t === 'digspot' || o.t === 'cavemouth') && !o.dead) { const d = Math.max(Math.abs(o.x - P.x), Math.abs(o.y - P.y)); if (d < bd) { bd = d; best = o; } }
      paid(sp);
      if (!best) { msg('The light twitches, and points nowhere.'); return; }
      const dx = best.x - P.x, dy = best.y - P.y, n = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
      for (let i = 1; i <= 3; i++) setTimeout(() => fx(P.x + Math.round(dx / n * i), P.y + Math.round(dy / n * i), 'level', 6, sp.col), i * 120);
      msg(bd <= 1 ? `The light points right at your feet: a ${best.t === 'cavemouth' ? 'cave mouth' : 'dig spot'}.` : `A forked twig of light points ${dirTo(dx, dy)}: ${best.t === 'cavemouth' ? 'a cave mouth' : 'a dig spot'}, ${bd} steps away.`, 'dim');
      return;
    }
    if (id === 'still_water') {
      const spot = (G.spots || []).find(o => Math.max(Math.abs(o.x - P.x), Math.abs(o.y - P.y)) <= 6);
      if (!spot) { msg('There is no fishing spot near enough to calm.'); return; }
      paid(sp, spot.x, spot.y); fxSet('still', 300); msg('The water stills. The fish will not move for a while, and they bite a little better.', 'dim'); return;
    }
    if (id === 'glassbreath') { paid(sp); P.glassBreath = true; msg('Your breath runs cold. Your next glassblowing batch will set at once.', 'dim'); return; }
    if (id === 'lure_light') {
      if (!(P.flags.traps || []).length) { msg('You have no traps out to hang a lure-light over.'); return; }
      paid(sp); fxSet('lure', 600); msg('A soft glow settles over your traps.', 'dim'); return;
    }
    if (id === 'sounding') { paid(sp); fxSet('sounding', 180); msg('A bubble of air settles round your head. Your next dives will last half again as long.', 'dim'); return; }
    if (id === 'deep_ward') { paid(sp); fxSet('deepward', e.secs); msg('A ward against spells settles over you.', 'dim'); return; }
    msg(`${sp.name} will have its use on the mainland.`);
  }
  { const base = clickSpell;
    clickSpell = function (sp) { if (sp.max == null) { castUtility(sp); return; } base(sp); }; }
  window.castUtility = castUtility;

  // ----- enchanting jewellery: each gem's piece gets a charm of its own -----
  const ENCH_SPELL = {}; SPELLS.filter(s => s.kind === 'enchant').forEach(s => ENCH_SPELL[s.effect.gem] = s);
  for (const id of Object.keys(ITEMS)) {
    const it = ITEMS[id], m = /^([a-z_]+?)_(ring|necklace|bracelet|amulet)$/.exec(id);
    if (!m || !ENCH_SPELL[m[1]] || !it.equip || ITEMS[id + '_ench']) continue;
    const what = ENCH_SPELL[m[1]].desc.replace(/^Enchants [^.]*\. /, '');
    def(id + '_ench', 'Enchanted ' + it.name.toLowerCase(), it.icon.slice(), Math.round(it.value * 1.6), { equip: Object.assign({}, it.equip), charm: m[1], plain: id, desc: what });
  }
  function castSpellOnItem(i) {
    const sp = SPELL_BY[UI.castItem], s = P.inv[i]; if (!sp || !s) return;
    if (G.tick < (P.castCd || 0)) return;
    if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); UI.castItem = null; UI.dirty = true; return; }
    const it = ITEMS[s.id];
    if (sp.kind === 'enchant') {
      const gem = sp.effect.gem;
      if (it.charm) { msg('That is already enchanted.'); return; }
      if (!ITEMS[s.id + '_ench'] || !s.id.startsWith(gem + '_')) { msg(`${sp.name} only works on ${gem} jewellery.`); return; }
      P.inv[i] = { id: s.id + '_ench', n: 1 }; paid(sp); msg(`The ${gem} wakes. ${ITEMS[s.id + '_ench'].desc}`, 'dim');
    } else if (sp.id === 'forgeheart') {
      const r = RECIPES.find(r => r.station === 'furnace' && r.skill === 'smithing' && r.in[0][0] === s.id && r.in.length <= 3 && !r.in.some(([x]) => x === 'mist_quartz' || x === 'ember_heart'));
      if (!r) { msg('Forgeheart melts ore. That is not something it can melt.'); return; }
      if (lvl('smithing') < r.lvl) { msg(`You need a Smithing level of ${r.lvl} to make ${ITEMS[r.out[0]].name.toLowerCase()}.`); return; }
      const ins = r.in.filter(([x]) => !(x === 'coal' && /^emberite/.test(s.id)));
      if (!ins.every(([x, n]) => invCount(x) >= n)) { msg(`You need ${ins.map(([x, n]) => n + ' ' + ITEMS[x].name.toLowerCase()).join(' and ')} for that.`); return; }
      ins.forEach(([x, n]) => removeItem(x, n)); giveItem(r.out[0], r.out[1]); addXp('smithing', r.xp); paid(sp);
      msg(`The ore glows white in your hand and runs together into ${an(ITEMS[r.out[0]].name.toLowerCase())}.`, 'dim');
    } else if (sp.id === 'charge_orb') {
      if (s.id !== 'glass_orb') { msg('Charge Orb fills a glass orb. Blow one at the glassworks.'); return; }
      removeItem('glass_orb', 1); giveItem('storm_orb'); paid(sp); msg('Lightning crawls into the orb and stays there.', 'dim');
    }
    if (!hasRunes(sp)) UI.castItem = null;
    UI.dirty = true;
  }
  { const base = castOnItem;
    castOnItem = function (i) { if (SPELL_BY[UI.castItem]) castSpellOnItem(i); else base(i); }; }
  if (!ITEMS.storm_orb) def('storm_orb', 'Storm orb', ['orb', '#8a8ae8'], 160, { desc: 'A glass orb with a storm caught inside by a Charge Orb spell. Set it on a maple staff at the rune bench for a storm orb staff, with no runes to spare.' });
  RECIPES.push({ id: 'craft_storm_orb_staff_charged', station: 'runebench', skill: 'runecraft', lvl: 54, xp: 112.5, in: [['maple_staff', 1], ['storm_orb', 1]], out: ['storm_orb_staff', 1], verb: 'charge', ticks: 4 });

  // ============================== gathering ==============================
  // a masterwork tool or the dowsing rod: now and then a second log or ore. Enchanted jade, sapphire and diamond help too.
  { const base = gatherBonus;
    gatherBonus = function (o, skill, xp) {
      base(o, skill, xp);
      const a = P.action, R = a && a.kind === 'gather' && a.obj === o && a.res;
      if (!R) return;
      let luck = 0;
      if (o.t === 'tree' || o.t === 'rock') luck += (a.tool && a.tool.luck) || 0;
      if (o.t === 'rock' && invCount('dowsing_rod')) luck += ITEMS.dowsing_rod.mineLuck || 0;
      if (o.t === 'tree' && charmOn('jade')) luck += .05;
      if (o.t === 'fish' && charmOn('sapphire')) luck += .05;
      if (luck && R.item && Math.random() < luck && canHold(R.item)) { addItem(R.item, 1); msg(`You get a second ${ITEMS[R.item].name.toLowerCase().replace(/s$/, '')}.`, 'dim'); }
      else if (luck && o.t === 'fish' && Math.random() < luck && P.inv.length) { const last = R.fish && R.fish.filter(f => lvl('fishing') >= f[1]).pop(); if (last && canHold(last[0])) { addItem(last[0], 1); msg('A second fish comes up on the line.', 'dim'); } }
      if (o.t === 'rock' && charmOn('diamond') && Math.random() < 1 / 60) { const g = rollGem(); giveItem(g); msg(`Your diamond glints: ${an(ITEMS[g].name.toLowerCase())} falls from the rock.`, 'quest'); }
    }; }
  // Still Water: the spot near you does not move, and the fish bite a little better
  { const base = spotsTick;
    spotsTick = function () { if (fxOn('still')) for (const o of G.spots || []) if (Math.max(Math.abs(o.x - P.x), Math.abs(o.y - P.y)) <= 8) o.moveAt = Math.max(o.moveAt, G.tick + 1); base(); }; }
  { const base = gatherTick;
    gatherTick = function (a) { const m0 = a.mult; if (a.obj && a.obj.t === 'fish' && fxOn('still')) a.mult = m0 * 1.15; try { base(a); } finally { a.mult = m0; } }; }
  // Lure-light: creatures find your traps faster (a second roll on each trap)
  { const i = XTICK.indexOf(hunterTick);
    if (i >= 0) XTICK[i] = () => { hunterTick(); if (fxOn('lure') && G.tick % 4 === 0) hunterTick(); }; }

  // ============================== making things ==============================
  // the Hearthfather's hammer saves bars; Glassbreath sets a glassblowing batch at once; a topaz charm burns less food
  { const base = makeTick;
    makeTick = function (a) {
      const r = a.r;
      if (r.skill === 'glassblowing' && P.glassBreath && !a.breath) { a.breath = true; P.glassBreath = false; }
      if (a.breath && a.cd > 1) a.cd = 1;
      const saver = r.skill === 'smithing' && [P.equip.weapon, ...P.inv.map(s => s && s.id)].map(id => id && ITEMS[id] && ITEMS[id].smithSave).find(Boolean);
      const bars = saver ? r.in.filter(([id]) => /_bar$/.test(id)).map(([id]) => [id, invCount(id)]) : [];
      const burnt0 = r.stop ? invCount('burnt_food') : 0;
      base(a);
      if (saver && Math.random() < saver) for (const [id, n0] of bars) { const used = n0 - invCount(id); if (used > 0) { giveItem(id, used); msg('Your hammer finds the metal a better shape: no bar is wasted.', 'dim'); } }
      // topaz: one burn in three is caught in time
      if (r.stop && charmOn('topaz') && invCount('burnt_food') > burnt0 && Math.random() < 1 / 3) { removeItem('burnt_food', 1); giveItem(r.out[0], r.out[1]); msg('Your topaz glows, and you pull it off the heat just in time.', 'dim'); }
    }; }
  // Kindle lights a log with no tinderbox (hasFireStarter reads P.kindle)

  // ============================== potions and food ==============================
  const DUR = 300; // seconds a ward, glow or warmth lasts
  function feel(d) {
    const said = [];
    if (d.ward === 'frost') { fxSet('ward_frost', DUR); said.push('The cold will not touch you for a while.'); }
    if (d.ward === 'fire') { fxSet('ward_fire', DUR); said.push('Heat will hurt you far less for a while.'); }
    if (d.glow) { fxSet('glow', DUR); said.push('You glow softly: enough to see by underground.'); }
    if (d.breath) { fxSet('breath', DUR); said.push('Your lungs feel twice the size.'); }
    if (d.warm) { fxSet('warm', DUR); said.push('It warms you right through.'); }
    if (d.cool) { fxSet('cool', DUR); said.push('It cools you right through.'); }
    if (d.cure === 'venom') { const had = fxOn('venom'); if (P.fx) delete P.fx.venom; said.push(had ? 'The venom in your blood is gone.' : 'You feel clean inside.'); }
    if (said.length) { msg(said.join(' '), 'dim'); UI.dirty = true; }
  }
  { const base = drink;
    drink = function (i) { const s = P.inv[i], it = s && ITEMS[s.id], t0 = P.eatAt; base(i); if (it && it.drink && P.eatAt !== t0) feel(Object.assign({}, it.drink, { warm: it.drink.warm || it.warm, cool: it.drink.cool || it.cool, glow: it.drink.glow || it.glow })); }; }
  { const base = eat;
    eat = function (i) { const s = P.inv[i], it = s && ITEMS[s.id], t0 = P.eatAt; base(i); if (it && P.eatAt !== t0) feel({ warm: it.warm, cool: it.cool, glow: it.glow }); }; }
}
