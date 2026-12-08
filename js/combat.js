// ---------- action combat (Stage A2 of docs/ROADMAP.md) ----------
// Fights happen in real time. A monster that is fighting you leaves the tiles and moves freely, every frame (m.fx, m.fy),
// chasing you and swinging on a clock in milliseconds instead of game ticks; now and then it winds up a big move, with
// a red shape on the ground showing where it will land, which you roll out of. You fight back with the action button
// (or F): a swing, an arrow that flies the way you aim, or a spell, using the same hit and damage maths as always, plus
// two abilities for the kind of weapon you hold, quick-eat, and an Auto-fight switch that does all of it by itself.
// m.x / m.y still follow the tile a monster stands on, which is all the rest of the game needs to know.
// Menu tab → Combat switches back to the old tick-by-tick fights (Classic).
const Combat = {
  on: localStorage.getItem('emberhollow-combat2') !== 'classic',
  auto: localStorage.getItem('emberhollow-autofight') === 'on',
  hold: false,       // the attack button or F is held down: keep swinging
  focus: null,       // the monster you have picked to fight (tap it, or Auto-fight picks); you go to it and swing
  last: null,        // the one you last hit, preferred when picking what to swing at
  pauseUntil: 0,     // Auto-fight waits a moment after you walk off by yourself
  // lock-on: the monster you are locked on to; you keep facing it while you move, and your swings and shots go at it.
  // On by default everywhere; Menu tab → Lock-on switches it off
  lockOn: localStorage.getItem('emberhollow-lockon') !== 'off',
  lock: null,
  buffer: 0,         // an attack pressed during a swing, done the moment that swing ends
  bolts: [],         // arrows and spells in flight
  later: [],         // follow-up hits (the second jab, the rest of a flurry)
  set(on) {
    this.on = on; localStorage.setItem('emberhollow-combat2', on ? 'action' : 'classic');
    this.focus = null; this.lock = null; this.bolts = []; this.later = [];
    if (!on) for (const m of G.mobs) combatDrop(m);
    for (const m of G.mobs) syncHp(m);
    msg(on ? 'Action combat is on: monsters fight in real time. Swing with the action button (F), roll out of the red shapes (Space), and use your weapon\'s two abilities (1 and 2).' : 'Classic combat is back on.', 'quest');
    UI.dirty = true;
  },
  setLock(on) {
    this.lockOn = on; localStorage.setItem('emberhollow-lockon', on ? 'on' : 'off'); if (!on) this.lock = null;
    msg(on ? 'Lock-on is on: attacking a monster locks on to it, and you keep facing it while you move round it. ' + (matchMedia('(pointer: coarse)').matches ? 'The Target button switches to the next one.' : 'Tab switches to the next one.') : 'Lock-on is off.', 'quest');
    UI.dirty = true;
  },
  setAuto(on) {
    this.auto = on; localStorage.setItem('emberhollow-autofight', on ? 'on' : 'off'); this.pauseUntil = 0;
    msg(on ? 'Auto-fight is on: you pick your targets, swing, use abilities, eat when hurt and roll out of danger by yourself. Tap a monster to start.' : 'Auto-fight is off.', 'quest');
    UI.dirty = true;
  },
};
const MOB_SPEED = 2.3;              // tiles a second; you walk 3.4, so you can always get away
const MOB_REACH = 1.15, MOB_STOP = .95, MOB_GAP = .75, TAU2 = Math.PI * 2;
// in first person a monster fighting you keeps a little further off (and everyone's reach grows to match), so it stands
// in front of you where you can see it rather than in your face
const fpGap = () => typeof Render !== 'undefined' && Render.view === 'first' ? .8 : 0;
// where something really is: free movers between the tiles, everyone else on their tile
const combatPos = e => e === P ? (P.free && !P.blendAt ? [P.fx, P.fy] : [P.x, P.y]) : e.free ? [e.fx, e.fy] : [e.x, e.y];
const distTo = m => { const [px, py] = combatPos(P), [mx, my] = combatPos(m); return Math.hypot(mx - px, my - py); };
// how far you can hit from: arm's length, or a bow's or a spell's range
function playerReach() { const r = attackRange(); return r === 1 ? 1.4 + fpGap() : r + .5; }
// ---------- lock-on ----------
const lockOk = m => !!(m && !m.dead && G.mobs.includes(m) && !m.def.still && distTo(m) <= 12);
// lock on to a monster (when lock-on is switched on)
function lockTo(m) { if (Combat.lockOn && m && !m.def.still) Combat.lock = m; }
// the next monster to lock on to: nearest first, skipping the one you have (Tab, or the Target button)
function lockNext() {
  if (!Combat.on || !P) return false;
  if (!Combat.lockOn) { msg('Lock-on is off. Switch it on in the Menu tab.'); return false; }
  const near = G.mobs.filter(m => !m.dead && !m.def.still && distTo(m) <= 8).sort((a, b) => distTo(a) - distTo(b));
  if (!near.length) { Combat.lock = null; return false; }
  const i = near.indexOf(Combat.lock); Combat.lock = near[(i + 1) % near.length];
  if (Combat.focus && Combat.focus !== Combat.lock) Combat.focus = Combat.lock;
  Sfx.play('blip'); UI.dirty = true; return true;
}
// face the monster you are locked on to (called after every step you take, and each frame you stand still)
function lockFace() {
  if (!Combat.on || !Combat.lockOn || P.roll || !lockOk(Combat.lock)) return;
  const [mx, my] = combatPos(Combat.lock), [px, py] = combatPos(P), dx = mx - px, dy = my - py; if (!dx && !dy) return;
  P.yaw = Math.atan2(dx, dy); P.dir = dirOf(dx, dy, P.dir);
}
// the monster you would swing at now: the one you are locked on to or picked, if it is in reach, else the nearest living one in reach
function combatTarget(reach = playerReach()) {
  const l = Combat.lockOn && Combat.lock; if (l && !l.dead && distTo(l) <= reach) return l;
  const f = Combat.focus; if (f && !f.dead && distTo(f) <= reach) return f;
  const [px, py] = combatPos(P); let best = null, bd = 1e9;
  for (const m of G.mobs) {
    if (m.dead) continue;
    const [mx, my] = combatPos(m), d = Math.hypot(mx - px, my - py) - (m === Combat.last ? .5 : 0);
    if (d <= reach && d < bd) { bd = d; best = m; }
  }
  return best;
}
// whatever you are fighting, in either kind of combat (the target ring, the fighting stance, a pet joining in)
function fightTarget() {
  if (Combat.on) return Combat.focus && !Combat.focus.dead ? Combat.focus : Combat.lockOn && lockOk(Combat.lock) ? Combat.lock : null;
  return P.goal && P.goal.kind === 'mob' && !P.goal.mob.dead ? P.goal.mob : null;
}
// pick a monster to fight: you walk up to it and swing (tapping Attack on it in action combat)
function combatFocus(m) {
  Combat.focus = m; Combat.last = m; lockTo(m); clearActivity(); P.path = []; P.goal = null; UI.closeModal(); UI.dirty = true;
}
// what kind of weapon you hold decides your two abilities
function weaponKind() {
  const w = P.equip.weapon, it = w && ITEMS[w];
  return !it ? 'fists' : it.bow ? 'bow' : it.staff ? 'staff' : /dagger/.test(w) ? 'dagger' : 'sword';
}
// ---------- swings on their own clock ----------
// Old School swings every 4 game ticks (3 with a dagger). Action combat swings four times as often, in a combo of three:
// two quick hits and a heavier third, each followed by a rest as long as the hit is heavy. Monsters have four times the
// health (ACT_HP in js/game.js), so a fight lasts as long as before. Bows and spells shoot twice as often, each shot
// worth two hits (so a kill still costs about as many arrows and runes as before).
const swingMs = () => (weaponKind() === 'dagger' ? 3 : 4) * TICK_MS / ACT_HP;
const COMBO = [1, 1, 1.5];
const COMBO_GAP = 450; // let go for longer than this after a swing has rested, and the combo starts again
const shotMs = (sp, b) => (sp ? 5 : b.speed - (P.style === 'aggressive' ? 1 : 0)) * TICK_MS * 2 / ACT_HP;
function faceTo(x, y) { const [px, py] = combatPos(P), dx = x - px, dy = y - py; if (!dx && !dy) return; P.yaw = Math.atan2(dx, dy); P.dir = dirOf(dx, dy, P.dir); P.movedAt = 0; }
// one swing (or shot, or spell) if your weapon is ready; true if there was something to do it at.
// press: a fresh tap of the button; one made while a swing is still resting is remembered and done the moment it ends
function combatAttack(now, press) {
  if (now < (P.atkReady || 0) || G.tick < P.stunUntil || P.roll) { if (press) Combat.buffer = now; return !!combatTarget(); }
  Combat.buffer = 0;
  const sp = autoSpell(), b = weaponBow();
  if (sp || b) {
    // aim: at the monster you are locked on to, else the way you push the stick, else at the monster in reach
    const l = Combat.lockOn && lockOk(Combat.lock) && distTo(Combat.lock) <= playerReach() ? Combat.lock : null;
    const m = l || combatTarget(), [px, py] = combatPos(P); let dir = null;
    if (l) { const [mx, my] = combatPos(l); dir = [mx - px, my - py]; }
    else if (G.stick && Math.hypot(G.stick[0], G.stick[1]) > .3) dir = G.stick;
    else if (m) { const [mx, my] = combatPos(m); dir = [mx - px, my - py]; }
    if (!dir) return false;
    if (m) lockTo(m);
    if (fireBolt(dir, sp, now, { scale: 2, castXp: .5 })) P.atkReady = now + shotMs(sp, b);
    return true;
  }
  // a monster just out of reach is stepped up to as you swing
  const m = combatTarget() || combatTarget(playerReach() + .8); if (!m) return false;
  const [mx, my] = combatPos(m); faceTo(mx, my);
  clearActivity(); P.path = []; P.goal = null; Combat.last = m; lockTo(m);
  const d = distTo(m);
  if (d > playerReach() - .1) { if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; } P.blendAt = 0; const [px, py] = combatPos(P), go = Math.min(.8, d - 1 - fpGap()), ux = (mx - px) / d, uy = (my - py) / d; for (let s = 0; s < go; s += .1) slide(P, ux * .1, uy * .1); P.movedAt = now; }
  // the combo: two quick hits and a heavy third
  if (now - (P.swingEnd || 0) > COMBO_GAP) P.combo = 0;
  const k = P.combo || 0, mul = COMBO[k];
  playerAttack(m, { scale: mul });
  if (k === 2) { P.heavyAt = now; if (!m.dead) { m.nextSwing = Math.max(m.nextSwing || 0, now + 300); fx(mx, my, 'spark', 6, '#ffe14a'); } }
  P.combo = (k + 1) % COMBO.length;
  P.atkReady = P.swingEnd = now + swingMs() * mul;
  UI.dirty = true; return true;
}
// ---------- arrows and spells in flight ----------
// An arrow (or spell) flies the way you aim and hits the first monster in its path, or stops at a tree or wall. Where
// it will meet something is worked out when you loose it; when it gets there, it hits only if the monster is still there.
function fireBolt([dx, dy], sp, now, o = {}) {
  const [px, py] = combatPos(P), l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, range = playerReach() + .3;
  const ammo = P.equip.ammo;
  if (sp) {
    if (lvl('magic') < sp.lvl) { msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); return false; }
    if (!o.free) { if (!hasRunes(sp)) { msg(`You do not have the runes to cast ${sp.name}.`); return false; } useRunes(sp); }
  } else if (!takeArrow()) return false;
  let hit = null, dist = range;
  for (let s = .3; s <= range; s += .2) {
    const x = px + ux * s, y = py + uy * s;
    const m = G.mobs.find(m => !m.dead && (([mx, my]) => Math.hypot(mx - x, my - y) < .55)(combatPos(m)));
    if (m) { hit = m; dist = s; break; }
    if (s > .7 && World.blocked(Math.round(x), Math.round(y))) { dist = s; break; }
  }
  const tx = px + ux * dist, ty = py + uy * dist, dur = dist / (sp ? 10 : 15) * 1000;
  faceTo(px + ux, py + uy); P.swing = now; clearActivity(); P.path = []; P.goal = null; if (hit) Combat.last = hit;
  if (!G.fast) G.shots.push({ from: [px, py], to: hit ? null : [tx, ty], b: hit, t: now, dur, col: sp ? sp.col : (ITEMS[ammo] && ITEMS[ammo].col), spell: !!sp });
  Combat.bolts.push({ at: now + dur, m: hit, x: tx, y: ty, sp, ammo, o });
  Sfx.play(sp ? 'whoosh' : 'miss'); UI.dirty = true; return true;
}
function boltsFrame(now) {
  for (let i = Combat.bolts.length - 1; i >= 0; i--) {
    const bo = Combat.bolts[i]; if (now < bo.at) continue; Combat.bolts.splice(i, 1);
    const m = bo.m, landed = m && !m.dead && (([mx, my]) => Math.hypot(mx - bo.x, my - bo.y) < 1.1)(combatPos(m));
    if (landed) {
      const sc = bo.o.scale || 2;
      if (bo.sp) castAt(m, bo.sp, { fired: true, mul: bo.o.mul, acc: bo.o.acc, scale: sc, castXp: bo.o.castXp }); else shoot(m, { fired: true, mul: bo.o.mul, acc: bo.o.acc, ammo: bo.ammo, scale: sc });
      if (bo.o.pin && !m.dead) { m.slowUntil = now + 4000; breakWind(m, now, 600); }
    } else if (bo.sp) fx(bo.x, bo.y, 'puff', 6, bo.sp.col);
    else if (bo.ammo && Math.random() < .75) { const gx = Math.round(bo.x), gy = Math.round(bo.y); if (!World.blocked(gx, gy)) dropGround(bo.ammo, 1, gx, gy); }
  }
}
// ---------- wind-up moves ----------
// A monster's big moves, as a table. The monster stops and winds up for `wind` ms while a red shape on the ground shows
// where the blow will land; when the shape is full it comes down on whatever is inside. Roll out of it in time (or
// parry it) and it misses. Shapes: circle (r, `ahead` of it), cone (r, arc in radians, in front), line (len, w, from it).
//   from: how close you must be for it to start   every: ms before its next big move   mul/acc: how much harder it hits,
//   and how much surer, than a normal swing   dash: it rushes along the line   bolt: it flies along the line as a shot
const MOVES = {
  peck:   { name: 'Peck', shape: 'cone', r: 1.3, arc: 1.4, wind: 650, from: 1.3, every: 6000, mul: 1.5, acc: 1.3, sfx: 'whoosh' },
  swipe:  { name: 'Swipe', shape: 'cone', r: 1.9, arc: 2.2, wind: 800, from: 1.6, every: 5500, mul: 1.7, acc: 1.4, sfx: 'whoosh' },
  slam:   { name: 'Slam', shape: 'circle', r: 1.35, ahead: .8, wind: 1150, from: 1.6, every: 6500, mul: 2.5, acc: 1.6, sfx: 'slam' },
  quake:  { name: 'Quake', shape: 'circle', r: 2.6, ahead: 0, wind: 1500, from: 2.2, every: 9000, mul: 2.2, acc: 1.5, sfx: 'slam' },
  spin:   { name: 'Spin', shape: 'circle', r: 1.8, ahead: 0, wind: 1100, from: 2.3, every: 3200, mul: 0, acc: 0, sfx: 'whoosh' },
  lunge:  { name: 'Lunge', shape: 'line', len: 3, w: .9, wind: 650, from: 3.2, every: 6000, mul: 1.6, acc: 1.4, dash: true, sfx: 'whoosh' },
  charge: { name: 'Charge', shape: 'line', len: 4.5, w: 1.1, wind: 1000, from: 4.5, every: 8000, mul: 2, acc: 1.5, dash: true, sfx: 'slam' },
  shot:   { name: 'Shot', shape: 'line', len: 6, w: .7, wind: 900, from: 6, every: 6000, mul: 1.8, acc: 1.4, bolt: '#9af06a', sfx: 'whoosh' },
};
// which monster does which moves (several: it picks one of those in reach when it is ready)
const MOB_MOVES = {
  chicken: ['peck'], rat: ['lunge'], cow: ['charge'], sheep: ['charge'], goblin: ['swipe'], goblin_brute: ['slam'],
  goblin_shaman: ['shot'], goblin_chief: ['swipe', 'slam'], wolf: ['lunge', 'swipe'], spider: ['shot', 'lunge'],
  bandit: ['swipe', 'charge'], skeleton: ['swipe', 'slam'], golem: ['slam', 'quake'], crawler: ['lunge', 'swipe'],
  king: ['swipe', 'quake', 'shot', 'charge'], sparpost: ['spin'],
};
// monsters that fight from a distance: they stop `keep` tiles away and their normal attack is a bolt reaching `reach`
const MOB_RANGED = { goblin_shaman: { keep: 3.5, reach: 5, col: '#9af06a' } };
const MOB_BOLT = { spider: '#e8f0d8', king: '#7fd8ea' };
for (const id in MOB_MOVES) if (MOBS[id]) MOBS[id].moves = MOB_MOVES[id];
// Each monster fights in a rotation of its own, round and round: quick swings ('hit') with its big moves in between.
// Its swings come twice as often as in the classic fights, each worth half a hit. By default: three swings before a
// monster's only big move (four for farm animals and vermin), two before each when it has several.
const MOB_ROT = {};
function rotation(m) {
  if (MOB_ROT[m.type]) return MOB_ROT[m.type];
  const mv = m.def.moves || [], hits = /chicken|rat|cow|sheep/.test(m.type) ? 4 : mv.length > 1 ? 2 : 3;
  return MOB_ROT[m.type] = mv.length ? mv.flatMap(id => [...Array(hits).fill('hit'), id]) : ['hit'];
}
const MOB_HIT = .5;
const mobSwingMs = m => m.def.speed * TICK_MS * MOB_HIT * (.9 + Math.random() * .2);
// health follows the kind of combat: four times as much in action combat (ACT_HP), kept in proportion when you switch
function syncHp(m) {
  const want = Combat.on ? 'a' : 'c'; if (m.hpMode === want) return;
  const was = m.hpMode === 'a' && !m.def.still ? ACT_HP : 1, to = mobMaxHp(m);
  if (!m.dead) m.hp = Math.max(1, Math.min(to, Math.round(m.hp * to / (m.def.hp * was))));
  m.hpMode = want;
}
// is (x, y) inside a wind-up's shape? pad: your own size
function inShape(w, x, y, pad = FREE_R) {
  const dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy), s = w.mv.shape;
  const R = w.r || w.mv.r;
  if (s === 'circle') return d <= R + pad;
  if (s === 'cone') { if (d > R + pad) return false; if (d < .5) return true; let a = Math.abs(Math.atan2(dx, dy) - w.yaw) % TAU2; if (a > Math.PI) a = TAU2 - a; return a <= w.mv.arc / 2 + pad / d; }
  const along = dx * Math.sin(w.yaw) + dy * Math.cos(w.yaw), side = Math.abs(dx * Math.cos(w.yaw) - dy * Math.sin(w.yaw));
  return along >= -pad && along <= w.mv.len + pad && side <= w.mv.w / 2 + pad;
}
// a fighting monster may start one of its moves: it stops, and the shape appears on the ground
// (mv: the move its rotation has come to; without one, a random one of its moves when it is ready, like the sparring post)
function windUp(m, now, d, dx, dy, mv) {
  if (!mv) {
    if (now < (m.nextMove || 0)) return false;
    const can = (m.def.moves || []).map(id => MOVES[id]).filter(mv => mv && d <= mv.from + fpGap()); if (!can.length) return false;
    mv = can[Math.floor(Math.random() * can.length)];
  } else if (d > mv.from + fpGap()) return false;
  const l = d || 1, yaw = Math.atan2(dx, dy);
  const ahead = mv.shape === 'circle' ? mv.ahead : 0;
  m.wind = { mv, r: mv.r + (mv.shape === 'line' ? 0 : fpGap()), x: m.fx + dx / l * ahead, y: m.fy + dy / l * ahead, yaw, start: now, end: now + mv.wind };
  m.nextMove = now + mv.wind + mv.every * (.8 + Math.random() * .4); Sfx.play('windup');
  if (!P.flags.rollTip) { P.flags.rollTip = 1; msg(`The ${m.def.name.toLowerCase()} is winding up: get out of the red shape before it fills! Roll with the Roll button (or Space).`, 'quest'); }
  return true;
}
// stop a wind-up (a shove, a pinning shot): the monster staggers for a moment
function breakWind(m, now, daze) {
  if (m.wind) { m.wind = null; msg(`You knock the ${m.def.name.toLowerCase()} off balance!`, 'dim'); }
  m.dazedUntil = Math.max(m.dazedUntil || 0, now + daze);
}
// hits on you: rolling or blinking, nothing touches you; parrying, you block it and strike back
const untouchable = now => !!(P.roll && now < P.roll.end) || now < (P.safeUntil || 0);
function dodged(m, now, big) {
  P.blockAt = now; splat(P, 0);
  if (big) { addXp('agility', 3); if (!P.flags.dodgeTip) { P.flags.dodgeTip = 1; msg('You roll clear! Dodging big moves trains your Agility a little, and higher Agility lets you roll again sooner.', 'quest'); } }
}
function parried(m, now) {
  P.parryUntil = 0; P.blockAt = now; splat(P, 0); fx(P.x, P.y, 'spark', 10, '#ffe14a'); Sfx.play('mine');
  if (distTo(m) <= 1.6) playerAttack(m, s2({ mul: 2, acc: 2 }));
  if (!P.flags.parryTip) { P.flags.parryTip = 1; msg('Parried! You turn the blow aside and strike back twice as hard.', 'quest'); }
}
// something hits you, unless you are out of the way
function hitPlayer(m, now, mul = 1, acc = 1, big = false, scale = 1) {
  if (untouchable(now)) { dodged(m, now, big); return; }
  if (now < (P.parryUntil || 0)) { parried(m, now); return; }
  if (m.def.spar) { P.hurtAt = now; splat(P, 0); if (!P.flags.sparTip) { P.flags.sparTip = 1; msg('Thwack! In a real fight that would have hurt. Roll out of the red circle before it fills.', 'quest'); } return; }
  mobAttack(m, mul, acc, scale);
}
// the blow lands on whatever is in the shape
function windLand(m, now) {
  const w = m.wind, mv = w.mv; m.wind = null; m.swing = now; m.nextSwing = now + mobSwingMs(m) * 1.4; Sfx.play(mv.sfx);
  const sx = Math.sin(w.yaw), sy = Math.cos(w.yaw);
  if (mv.dash) {
    let k = 0; while (k < mv.len && freeClear(m.fx + sx * (k + .2), m.fy + sy * (k + .2))) k += .2;
    m.dash = { x0: m.fx, y0: m.fy, x1: m.fx + sx * k, y1: m.fy + sy * k, start: now, end: now + 60 + k * 45 };
  }
  if (mv.bolt) { if (!G.fast) G.shots.push({ from: [w.x, w.y], to: [w.x + sx * mv.len, w.y + sy * mv.len], t: now, dur: 260, col: MOB_BOLT[m.type] || mv.bolt, spell: true }); }
  else if (mv.shape === 'circle') fx(w.x, w.y, 'puff', 14);
  const [px, py] = combatPos(P);
  if (inShape(w, px, py)) hitPlayer(m, now, mv.mul, mv.acc, true);
  else if (m.def.spar && !untouchable(now)) addXp('agility', 1);
}
// ---------- the dodge roll ----------
// a quick tumble that nothing can hit, then a short rest before the next (shorter the higher your Agility)
const ROLL_MS = 340, ROLL_DIST = 2.3;
const rollRest = () => Math.max(300, 800 - 5 * lvl('agility'));
// which way to get out: away from the nearest blow coming (or monster), and not into a tree, wall or fire
function escapeDir(px, py) {
  let best = null, bd = 6;
  for (const m of G.mobs) { if (m.dead || !(m.target || m.def.spar)) continue; const [ax, ay] = m.wind ? [m.wind.x, m.wind.y] : combatPos(m), d = Math.hypot(ax - px, ay - py) - (m.wind ? 3 : 0); if (d < bd) { bd = d; best = m; } }
  const a = P.yaw || 0;
  if (!best) return [Math.sin(a), Math.cos(a)];
  const w = best.wind, [ax, ay] = w ? [w.x, w.y] : combatPos(best);
  let vx = px - ax, vy = py - ay; if (Math.hypot(vx, vy) < .05) { vx = -Math.sin(a); vy = -Math.cos(a); }
  // a line is quickest left by going sideways
  if (w && w.mv.shape === 'line') { const sx = Math.cos(w.yaw), sy = -Math.sin(w.yaw), side = (px - w.x) * sx + (py - w.y) * sy >= 0 ? 1 : -1; vx = sx * side; vy = sy * side; }
  const a0 = Math.atan2(vx, vy), clear = t => [.6, 1.2, 1.9].every(k => freeClear(px + Math.sin(t) * k, py + Math.cos(t) * k)) && !(w && inShape(w, px + Math.sin(t) * ROLL_DIST, py + Math.cos(t) * ROLL_DIST, 0));
  const o = [0, .5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1, Math.PI].find(o => clear(a0 + o));
  const t = a0 + (o == null ? 0 : o); return [Math.sin(t), Math.cos(t)];
}
function combatRoll(now = performance.now()) {
  if (!Combat.on || !P || G.paused || P.flags.afloat || agilBusy() || G.tick < P.stunUntil || P.roll || now < (P.rollReady || 0)) return false;
  const [px, py] = combatPos(P);
  const [vx, vy] = G.stick && Math.hypot(G.stick[0], G.stick[1]) > .1 ? G.stick : escapeDir(px, py), l = Math.hypot(vx, vy) || 1;
  if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; }
  P.blendAt = 0; clearActivity(); P.path = []; P.goal = null; UI.closeModal();
  P.roll = { start: now, end: now + ROLL_MS, vx: vx / l, vy: vy / l };
  P.yaw = Math.atan2(vx, vy); P.dir = dirOf(vx, vy, P.dir); P.movedAt = now; Sfx.play('roll');
  UI.dirty = true; return true;
}
// slide something free-moving along a step, off walls and trees
function slide(e, ux, uy) {
  // you can't walk into a monster that is fighting you: you stop a body's width off (wider in first person)
  if (e === P) { const near = (x, y) => G.mobs.some(m => !m.dead && m.target === true && m.free && Math.hypot(m.fx - x, m.fy - y) < .8 + fpGap() && Math.hypot(m.fx - x, m.fy - y) < Math.hypot(m.fx - e.fx, m.fy - e.fy));
    if (near(e.fx + ux, e.fy + uy)) { if (!near(e.fx + ux, e.fy)) uy = 0; else if (!near(e.fx, e.fy + uy)) ux = 0; else return; } }
  if (freeClear(e.fx + ux, e.fy + uy)) { e.fx += ux; e.fy += uy; } else if (freeClear(e.fx + ux, e.fy)) e.fx += ux; else if (freeClear(e.fx, e.fy + uy)) e.fy += uy;
  const tx = Math.round(e.fx), ty = Math.round(e.fy);
  if ((tx !== e.x || ty !== e.y) && !World.blocked(tx, ty)) { e.x = tx; e.y = ty; }
}
// ---------- weapon abilities ----------
// Two for each kind of weapon (fixed for now; skill trees per weapon come later, Stage F). cd: ms before it is ready again.
const ABILITIES = {
  fists:  [{ id: 'jab', name: 'Jab', cd: 4000, desc: 'Two quick punches.' }, { id: 'shove', name: 'Shove', cd: 9000, desc: 'Push a monster back. Breaks its wind-up.' }],
  dagger: [{ id: 'flurry', name: 'Flurry', cd: 7000, desc: 'Three quick stabs.' }, { id: 'lunge', name: 'Lunge', cd: 9000, desc: 'Dart up to a monster 4 tiles away and stab it, surer to hit.' }],
  sword:  [{ id: 'cleave', name: 'Cleave', cd: 7000, desc: 'A wide swing that hits everything in front of you.' }, { id: 'parry', name: 'Parry', cd: 9000, desc: 'Guard for a moment: block the next blow, even a big move, and strike back twice as hard.' }],
  bow:    [{ id: 'volley', name: 'Volley', cd: 8000, desc: 'Three arrows in a fan.' }, { id: 'pin', name: 'Pin', cd: 10000, desc: 'An arrow that slows a monster and breaks its wind-up.' }],
  staff:  [{ id: 'nova', name: 'Nova', cd: 9000, desc: 'A blast of your spell all round you, pushing monsters back.' }, { id: 'blink', name: 'Blink', cd: 8000, desc: 'Vanish and step out 3 tiles away, untouchable for a moment.' }],
};
// the spell a staff ability uses: the one you are casting, or the strongest combat spell you have runes for
function bestSpell() {
  if (autoSpell()) return autoSpell();
  let best = null; for (const sp of SPELLS) if (sp.max != null && lvl('magic') >= sp.lvl && hasRunes(sp) && (!best || sp.max > best.max)) best = sp;
  return best;
}
function knockBack(m, from, k) {
  const [fx0, fy0] = from, l = Math.hypot(m.fx - fx0, m.fy - fy0) || 1, ux = (m.fx - fx0) / l, uy = (m.fy - fy0) / l;
  for (let s = 0; s < k; s += .2) slide(m, ux * .2, uy * .2);
}
// a monster you hit with an ability joins the fight, moving freely, so it can be pushed about
function engage(m, now) { if (m.def.still) return false; m.target = true; if (!m.free) { m.free = true; m.fx = m.x; m.fy = m.y; m.nextSwing = Math.max(m.nextSwing || 0, now + 500); } return true; }
// an ability's hits count for two of your quick swings each (s: the scale every hit below is given)
const s2 = o => Object.assign({ scale: 2 }, o);
const AB_FN = {
  jab(now) { const m = combatTarget(); if (!m) return false; const [mx, my] = combatPos(m); faceTo(mx, my); playerAttack(m, s2({ mul: .8 }));
    Combat.later.push({ at: now + 220, fn: () => { if (!m.dead && distTo(m) <= 1.6) { P.swing = performance.now(); playerAttack(m, s2({ mul: .8 })); } } }); P.atkReady = Math.max(P.atkReady || 0, now + swingMs()); return true; },
  shove(now) { const m = combatTarget(); if (!m) return false; const [mx, my] = combatPos(m); faceTo(mx, my); playerAttack(m, s2({ mul: .5 }));
    if (!m.dead && engage(m, now)) { knockBack(m, combatPos(P), 1.6); breakWind(m, now, 900); fx(m.fx, m.fy, 'puff', 8); } return true; },
  flurry(now) { const m = combatTarget(); if (!m) return false; const [mx, my] = combatPos(m); faceTo(mx, my); playerAttack(m, s2({ mul: .7 }));
    for (const t of [170, 340]) Combat.later.push({ at: now + t, fn: () => { if (!m.dead && distTo(m) <= 1.6) { P.swing = performance.now(); playerAttack(m, s2({ mul: .7 })); } } });
    P.atkReady = Math.max(P.atkReady || 0, now + swingMs()); return true; },
  lunge(now) { const m = combatTarget(4.2); if (!m) return false; const [px, py] = combatPos(P), [mx, my] = combatPos(m), d = Math.hypot(mx - px, my - py) || 1;
    if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; } P.blendAt = 0; faceTo(mx, my); clearActivity(); P.path = []; P.goal = null;
    const go = Math.max(0, d - .9), ux = (mx - px) / d, uy = (my - py) / d; for (let s = 0; s < go; s += .2) slide(P, ux * .2, uy * .2);
    P.movedAt = now; fx(px, py, 'puff', 6); playerAttack(m, s2({ mul: 1.2, acc: 1.6 })); return true; },
  cleave(now) { const [px, py] = combatPos(P), t = combatTarget(); if (!t) return false; const [tx, ty] = combatPos(t), yaw = Math.atan2(tx - px, ty - py); faceTo(tx, ty);
    let n = 0; for (const m of G.mobs) { if (m.dead) continue; const [mx, my] = combatPos(m), d = Math.hypot(mx - px, my - py); if (d > 1.8) continue;
      let a = Math.abs(Math.atan2(mx - px, my - py) - yaw) % TAU2; if (a > Math.PI) a = TAU2 - a; if (a <= 1.25 || d < .6) { playerAttack(m, s2({ mul: .9 })); n++; } }
    P.atkReady = Math.max(P.atkReady || 0, now + swingMs()); return n > 0; },
  parry(now) { P.parryUntil = now + 900; P.blockAt = now; fx(P.x, P.y, 'spark', 6, '#ffe14a'); return true; },
  volley(now) { const m = combatTarget(), [px, py] = combatPos(P); let a;
    if (G.stick && Math.hypot(G.stick[0], G.stick[1]) > .3) a = Math.atan2(G.stick[0], G.stick[1]); else if (m) { const [mx, my] = combatPos(m); a = Math.atan2(mx - px, my - py); } else return false;
    let n = 0; for (const o of [0, -.22, .22]) if (fireBolt([Math.sin(a + o), Math.cos(a + o)], null, now, { mul: .9 })) n++; return n > 0; },
  pin(now) { const m = combatTarget(), [px, py] = combatPos(P); if (!m) return false; const [mx, my] = combatPos(m); return fireBolt([mx - px, my - py], null, now, { pin: true, mul: .8 }); },
  nova(now) { const sp = bestSpell(); if (!sp) { msg('You need runes for a combat spell to cast Nova.'); return false; }
    const [px, py] = combatPos(P), near = G.mobs.filter(m => !m.dead && distTo(m) <= 2.3); if (!near.length) return false;
    useRunes(sp); for (const m of near) { castAt(m, sp, s2({ fired: true, mul: .9 })); if (!m.dead && engage(m, now)) knockBack(m, [px, py], 1.2); }
    fx(px, py, 'level', 24, sp.col); Sfx.play('whoosh'); P.swing = now; return true; },
  blink(now) { const [px, py] = combatPos(P), [vx, vy] = G.stick && Math.hypot(G.stick[0], G.stick[1]) > .1 ? G.stick : escapeDir(px, py), l = Math.hypot(vx, vy) || 1;
    if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; } P.blendAt = 0; clearActivity(); P.path = []; P.goal = null;
    fx(px, py, 'puff', 10, '#b8d0ff'); for (let s = 0; s < 3; s += .2) slide(P, vx / l * .2, vy / l * .2);
    P.safeUntil = now + 350; P.movedAt = now; fx(P.fx, P.fy, 'level', 10, '#b8d0ff'); Sfx.play('whoosh'); return true; },
};
function useAbility(i, now = performance.now()) {
  if (!Combat.on || !P || G.paused || P.roll || G.tick < P.stunUntil || P.flags.afloat) return false;
  const ab = ABILITIES[weaponKind()][i]; if (!ab) return false;
  P.abReady = P.abReady || {};
  if (now < (P.abReady[ab.id] || 0)) return false;
  if (!AB_FN[ab.id](now)) return false;
  { const t = combatTarget(4.2); if (t) lockTo(t); }
  P.abReady[ab.id] = now + ab.cd; UI.dirty = true; return true;
}
// ---------- quick-eat ----------
// eats the food that heals what you are missing with the least waste (or your best, if nothing covers it all)
function quickEat(quiet) {
  if (!P) return false;
  const miss = maxHp() - P.hp; if (miss <= 0) { if (!quiet) msg('You are not hurt.'); return false; }
  if (G.tick < P.eatAt) return false;
  let best = -1, bh = 0;
  P.inv.forEach((s, i) => { const h = s && ITEMS[s.id].heal; if (!h) return; if (best < 0 || (bh < miss ? h > bh : h >= miss && h < bh)) { best = i; bh = h; } });
  if (best < 0) { if (!quiet) msg('You have no food.'); return false; }
  eat(best); P.atkReady = Math.max(P.atkReady || 0, performance.now() + 1200); return true;
}
const foodCount = () => P ? P.inv.reduce((n, s) => n + (s && ITEMS[s.id].heal ? 1 : 0), 0) : 0;
// ---------- going to your target, and Auto-fight ----------
// walk freely toward (gx, gy); round trees and walls on a path when the straight way is blocked (like monsters do)
function steerTo(gx, gy, dt, now) {
  if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; } P.blendAt = 0;
  const tx = Math.round(gx), ty = Math.round(gy);
  if (P.route && P.route.length && Math.max(Math.abs(P.routeTo[0] - tx), Math.abs(P.routeTo[1] - ty)) > 2) P.route = null;
  let wx = gx, wy = gy;
  if (P.route) { while (P.route.length && Math.hypot(P.route[0][0] - P.fx, P.route[0][1] - P.fy) < .15) P.route.shift(); if (P.route.length) [wx, wy] = P.route[0]; else P.route = null; }
  const l = Math.hypot(wx - P.fx, wy - P.fy) || 1, step = Math.min(l, FREE_SPEED * agilSpeed() * dt), ox = P.fx, oy = P.fy;
  slide(P, (wx - P.fx) / l * step, (wy - P.fy) / l * step);
  P.yaw = Math.atan2(wx - ox, wy - oy); P.dir = dirOf(wx - ox, wy - oy, P.dir); P.movedAt = now;
  P.stuck = Math.hypot(P.fx - ox, P.fy - oy) < step * .3 ? (P.stuck || 0) + dt : 0;
  if (P.stuck > (P.route ? .5 : .12)) { P.stuck = 0; P.routeTo = [tx, ty]; P.route = World.findPath(P.x, P.y, (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1, tx, ty); }
}
// Auto-fight's next monster: one of the same kind close by, or whatever is fighting you
function nextFoe(was) {
  let best = null, bd = 1e9;
  for (const m of G.mobs) {
    if (m.dead || m.def.still || m.def.spar) continue;
    const d = distTo(m), same = was && m.type === was.type;
    if ((m.target && d < 8) || (same && d < 8)) { const s = d - (m.target ? 5 : 0); if (s < bd) { bd = s; best = m; } }
  }
  return best;
}
const isRanged = () => !!(autoSpell() || weaponBow());
function autoAbility(i, f, now) {
  const ab = ABILITIES[weaponKind()][i]; if (!ab || now < ((P.abReady || {})[ab.id] || 0)) return;
  const d = distTo(f), [px, py] = combatPos(P), danger = G.mobs.some(m => m.wind && !m.dead && inShape(m.wind, px, py));
  const ok = { parry: G.mobs.some(m => !m.dead && m.target && distTo(m) < 1.7 && (m.wind || now > (m.nextSwing || 0) - 300)),
    shove: !!f.wind && d <= 1.4, pin: !!f.wind || d <= playerReach(), blink: danger && now < (P.rollReady || 0),
    nova: d <= 2.3, lunge: d > 1.6 && d <= 4.2 }[ab.id];
  if (ok === undefined ? d <= playerReach() : ok) useAbility(i, now);
}
function autoFrame(dt, now) {
  // tapping Attack on a monster (or being attacked while tapping about) picks it as your target
  if (P.goal && P.goal.kind === 'mob' && !P.goal.shear) combatFocus(P.goal.mob);
  // walking off, or starting something else, stops the fight (Auto-fight waits a few seconds before it picks again)
  if (Combat.focus && (P.path.length || P.action || P.goal || P.flags.afloat || agilBusy())) { Combat.focus = null; Combat.pauseUntil = now + 3000; }
  let f = Combat.focus;
  if (f && (f.dead || !G.mobs.includes(f) || distTo(f) > 14)) { const was = f; f = Combat.focus = null; if (Combat.auto && now >= Combat.pauseUntil) f = Combat.focus = nextFoe(was); }
  if (!f && Combat.auto && now >= Combat.pauseUntil && !P.path.length && !P.action && !P.goal) f = Combat.focus = nextFoe(null);
  if (Combat.auto) {
    const [px, py] = combatPos(P);
    // dodge: out of any shape filling round you, by roll (or Blink when the roll is resting)
    if (!P.roll && !untouchable(now)) for (const m of G.mobs) if (m.wind && !m.dead && now - m.wind.start > (m.wind.end - m.wind.start) * .3 && inShape(m.wind, px, py)) {
      if (!combatRoll(now) && weaponKind() === 'staff') useAbility(1, now); break; }
    if (P.hp < maxHp() * .5 && (f || G.mobs.some(m => m.target && !m.dead))) { if (!quickEat(true) && !foodCount() && !P.flags.noFoodTip) { P.flags.noFoodTip = 1; msg('Auto-fight: you are out of food!', 'bad'); } }
    else if (P.hp >= maxHp() * .5) P.flags.noFoodTip = 0;
    if (f && !P.roll) { autoAbility(0, f, now); if (!f.dead) autoAbility(1, f, now); }
  }
  if (!f || f.dead || P.roll) return;
  // go to it and swing, unless you are steering yourself
  const stick = G.stick && Math.hypot(G.stick[0], G.stick[1]) > .1, d = distTo(f), want = isRanged() ? playerReach() - 1 : 1.2 + fpGap();
  if (!stick && d > want && !agilBusy()) { const [mx, my] = combatPos(f); steerTo(mx, my, dt, now); }
  if (d <= playerReach()) { Combat.last = f; combatAttack(now); }
}
// ---------- every frame ----------
function combatFrame(dt, now) {
  if (!Combat.on || !P || G.paused) return;
  for (const m of G.mobs) if (m.hpMode !== 'a') syncHp(m);
  if (Combat.lock && !lockOk(Combat.lock)) {
    // the one you were locked on to is down (or far off). Fighting yourself, the lock waits for you to attack the next
    // one; with Auto-fight on it moves to the nearest one still fighting you
    let best = null, bd = 6; if (Combat.auto) for (const m of G.mobs) if (m.target && !m.dead && distTo(m) < bd) { bd = distTo(m); best = m; }
    Combat.lock = Combat.lockOn ? best : null;
  }
  if (Combat.hold) combatAttack(now);
  else if (Combat.buffer && now - Combat.buffer < 700 && now >= (P.atkReady || 0)) combatAttack(now);
  if (!G.stick || Math.hypot(G.stick[0], G.stick[1]) < .01) lockFace();
  for (let i = Combat.later.length - 1; i >= 0; i--) if (now >= Combat.later[i].at) { const l = Combat.later.splice(i, 1)[0]; l.fn(); }
  boltsFrame(now);
  // mid-roll: tumble along, sliding off walls like walking does
  if (P.roll) {
    const r = P.roll, want = ROLL_DIST * Math.min(1, (now - r.start) / ROLL_MS), step = want - (r.moved || 0); r.moved = want;
    slide(P, r.vx * step, r.vy * step); P.movedAt = now;
    if (now >= r.end) { P.roll = null; P.rollReady = now + rollRest(); }
  }
  autoFrame(dt, now);
  const [px, py] = combatPos(P);
  for (const m of G.mobs) {
    // the sparring post never moves: it just swings round when you come close
    if (m.def.spar) {
      if (m.dead) continue;
      if (m.wind) { if (now >= m.wind.end) windLand(m, now); continue; }
      const dx = px - m.x, dy = py - m.y, d = Math.hypot(dx, dy);
      if (d <= 2.3) { if (!m.near) { m.near = true; m.nextMove = Math.max(m.nextMove || 0, now + 900); } m.fx = m.x; m.fy = m.y; windUp(m, now, d, dx, dy); } else m.near = false;
      continue;
    }
    if (m.dead || !m.target || m.def.still) { combatDrop(m); continue; }
    if (!m.free) { m.free = true; m.fx = m.x; m.fy = m.y; m.nextSwing = Math.max(m.nextSwing || 0, now + 400); m.rot = 0; }
    // rushing along a charge or lunge
    if (m.dash) { const u = Math.min(1, (now - m.dash.start) / (m.dash.end - m.dash.start)); m.fx = m.dash.x0 + (m.dash.x1 - m.dash.x0) * u; m.fy = m.dash.y0 + (m.dash.y1 - m.dash.y0) * u; m.movedAt = now; slide(m, 0, 0); if (u >= 1) m.dash = null; continue; }
    let dx = px - m.fx, dy = py - m.fy; const d = Math.hypot(dx, dy);
    // winding up a big move: it stands still until the blow lands
    if (m.wind) { if (now >= m.wind.end) windLand(m, now); if (P.hp <= 0 || !m.target) combatDrop(m); continue; }
    // too far from you, or led too far from home: it gives up
    if (d > 10 || Math.hypot(m.fx - m.sx, m.fy - m.sy) > 12) { m.target = false; combatDrop(m); continue; }
    if (now < (m.dazedUntil || 0)) continue;
    const rg = MOB_RANGED[m.type], stop = rg ? rg.keep : MOB_STOP + fpGap();
    if (d > stop) {
      // straight at you; when a tree or wall is in the way it works out a path round it (World.findPath) and walks that
      // to its end, then goes straight again. It plans again if it gets stuck, or if you have moved well away.
      const tx = Math.round(px), ty = Math.round(py);
      if (m.route && m.route.length && Math.max(Math.abs(m.routeTo[0] - tx), Math.abs(m.routeTo[1] - ty)) > 2) m.route = null;
      let gx = px, gy = py, gd = d - stop;
      if (m.route) {
        while (m.route.length && Math.hypot(m.route[0][0] - m.fx, m.route[0][1] - m.fy) < .15) m.route.shift();
        if (m.route.length) { [gx, gy] = m.route[0]; gd = Math.hypot(gx - m.fx, gy - m.fy); } else m.route = null;
      }
      // held by a Rootbind or Frostlock (js/fill_hooks.js), or slowed by a tidesteel edge
      const sp = MOB_SPEED * (now < (m.bindUntil || 0) ? 0 : now < (m.slowUntil || 0) ? .5 : 1);
      const gl = Math.hypot(gx - m.fx, gy - m.fy) || 1, step = Math.min(gd, sp * dt), ux = (gx - m.fx) / gl * step, uy = (gy - m.fy) / gl * step;
      const ox = m.fx, oy = m.fy;
      // never walk into another monster: keep a little gap, so a pack spreads round you instead of stacking up
      const crowded = (x, y) => G.mobs.some(o => o !== m && !o.dead && (([ax, ay]) => Math.hypot(ax - x, ay - y) < MOB_GAP && Math.hypot(ax - x, ay - y) < Math.hypot(ax - m.fx, ay - m.fy))(combatPos(o)));
      const ok = (x, y) => freeClear(x, y) && !crowded(x, y);
      if (ok(m.fx + ux, m.fy + uy)) { m.fx += ux; m.fy += uy; }
      else if (ok(m.fx + ux, m.fy)) m.fx += ux;
      else if (ok(m.fx, m.fy + uy)) m.fy += uy;
      m.stuck = Math.hypot(m.fx - ox, m.fy - oy) < step * .3 ? (m.stuck || 0) + dt : 0;
      if (m.stuck > (m.route ? .5 : .1)) {
        m.stuck = 0; m.routeTo = [tx, ty];
        m.route = World.findPath(Math.round(m.fx), Math.round(m.fy), (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1, tx, ty);
      }
      m.movedAt = now;
      const cx = Math.round(m.fx), cy = Math.round(m.fy);
      if ((cx !== m.x || cy !== m.y) && !World.blocked(cx, cy)) { m.x = cx; m.y = cy; }
    }
    m.yaw = Math.atan2(dx, dy); m.dir = dirOf(dx, dy, m.dir);
    if (now < (m.nextSwing || 0) || G.tick < (m.stunUntil || 0)) continue;
    // its rotation: a big move when it comes round to one (and you are within its reach), else a quick swing
    const rot = rotation(m), step = rot[(m.rot || 0) % rot.length];
    if (step !== 'hit') { if (windUp(m, now, d, dx, dy, MOVES[step])) { m.rot = (m.rot || 0) + 1; continue; } }
    const reach = rg ? rg.reach : MOB_REACH + fpGap();
    if (d <= reach) {
      m.swing = now; m.nextSwing = now + mobSwingMs(m);
      if (step === 'hit') m.rot = (m.rot || 0) + 1;
      if (rg && !G.fast) G.shots.push({ from: [m.fx, m.fy], to: [px, py], t: now, dur: d / 9 * 1000, col: rg.col, spell: true });
      hitPlayer(m, now, 1, 1, false, MOB_HIT);
      if (P.hp <= 0 || !m.target) combatDrop(m);
    }
  }
}
// a monster stops fighting: back onto the tiles where it stands
function combatDrop(m) {
  m.wind = null; m.dash = null;
  if (!m.free) return;
  m.free = false; const x = Math.round(m.fx), y = Math.round(m.fy);
  if (!World.blocked(x, y)) { m.x = x; m.y = y; }
  m.trail = [[m.x, m.y]];
}
// keys: F (held) swings, Tab locks on to the next monster, Space rolls, 1 and 2 are your abilities, X eats, G switches Auto-fight
const typing = () => /INPUT|TEXTAREA/.test(document.activeElement.tagName);
document.addEventListener('keydown', e => {
  if (!Combat.on || e.ctrlKey || e.altKey || e.metaKey || typing()) return;
  const k = e.key.toLowerCase();
  if (k === 'f') { if (!e.repeat && Render.view === 'first' && !UI.dlg && Render.fpUse()) return; if (!e.repeat) combatAttack(performance.now(), true); Combat.hold = true; }
  else if (e.key === 'Tab' && !UI.dlg) { e.preventDefault(); lockNext(); }
  else if (e.code === 'Space' && !UI.dlg && !e.repeat) { e.preventDefault(); combatRoll(); }
  else if ((k === '1' || k === '2') && !e.repeat) useAbility(+k - 1);
  else if (k === 'x' && !e.repeat) quickEat();
  else if (k === 'g' && !e.repeat) Combat.setAuto(!Combat.auto);
});
document.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'f') Combat.hold = false; });
window.addEventListener('blur', () => { Combat.hold = false; });
