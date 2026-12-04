// ---------- action combat (Stage A2 of docs/ROADMAP.md) ----------
// Built behind a switch (Menu tab: "Combat") while it is unfinished; the classic tick fights keep working until it is done.
// In action combat, a monster that is fighting you leaves the tiles and moves freely, every frame (m.fx, m.fy), chasing
// you and swinging when it is close, on a clock in milliseconds instead of game ticks. You fight back with the action
// button (or F): a swing at the nearest monster in reach, at your weapon's speed, using the same hit and damage maths
// as before. m.x / m.y still follow the tile a monster stands on, which is all the rest of the game needs to know.
const Combat = {
  on: localStorage.getItem('emberhollow-combat') === 'action',
  hold: false,       // the attack button or F is held down: keep swinging
  set(on) {
    this.on = on; localStorage.setItem('emberhollow-combat', on ? 'action' : 'classic');
    if (!on) for (const m of G.mobs) combatDrop(m);
    msg(on ? 'Action combat is on (still being built): monsters chase you in real time. Hold the action button, or F, to swing at whatever is in reach.' : 'Classic combat is back on.', 'quest');
    UI.dirty = true;
  },
};
const MOB_SPEED = 2.3;              // tiles a second; you walk 3.4, so you can always get away
const MOB_REACH = 1.15, MOB_STOP = .95, MOB_GAP = .75;
// ---------- wind-up attacks (A2.4) ----------
// A monster's big moves, as a table. Each one is named in the monster's own entry (MOBS.x.moves) and works the same way:
// the monster stops and winds up for `wind` ms while a shape on the ground shows where the blow will land; when the
// shape is full it comes down on whatever is inside. Roll out of it (or through it) in time and it misses.
//   from: how close you must be for it to start   every: ms before it can do it again   mul/acc: how much harder it
//   hits, and how much surer, than a normal swing   r: the circle's radius   ahead: how far in front of it the circle sits
const MOVES = {
  slam: { name: 'Slam', shape: 'circle', wind: 1150, r: 1.35, ahead: .8, from: 1.6, every: 6500, mul: 2.5, acc: 1.6 },
};
// the dodge roll: a quick tumble that nothing can hit, then a short rest before the next one
const ROLL_MS = 340, ROLL_DIST = 2.3, ROLL_REST = 650;
const rolling = now => !!(P.roll && now < P.roll.end);
// roll: the way you push the stick, or else straight away from the nearest blow coming (or monster), or the way you face
function combatRoll(now = performance.now()) {
  if (!Combat.on || !P || G.paused || P.flags.afloat || agilBusy() || G.tick < P.stunUntil || P.roll || now < (P.rollReady || 0)) return false;
  const [px, py] = combatPos(P);
  let [vx, vy] = G.stick || [0, 0];
  if (Math.hypot(vx, vy) < .1) {
    let best = null, bd = 6;
    for (const m of G.mobs) { if (m.dead || !m.target) continue; const [ax, ay] = m.wind ? [m.wind.x, m.wind.y] : combatPos(m), d = Math.hypot(ax - px, ay - py) - (m.wind ? 3 : 0); if (d < bd) { bd = d; best = [ax, ay]; } }
    if (best) { vx = px - best[0]; vy = py - best[1]; if (Math.hypot(vx, vy) < .05) { const a = P.yaw || 0; vx = -Math.sin(a); vy = -Math.cos(a); } }
    else { const a = P.yaw || 0; vx = Math.sin(a); vy = Math.cos(a); }
    // and not into a tree, wall or fire: turn a little at a time until the way is clear
    const a0 = Math.atan2(vx, vy), clear = a => [.6, 1.2, 1.9].every(k => freeClear(px + Math.sin(a) * k, py + Math.cos(a) * k));
    const turnTo = [0, .5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1, Math.PI].find(o => clear(a0 + o));
    if (turnTo != null) { vx = Math.sin(a0 + turnTo); vy = Math.cos(a0 + turnTo); }
  }
  const l = Math.hypot(vx, vy) || 1;
  if (!P.free) { P.free = true; P.fx = P.x; P.fy = P.y; }
  P.blendAt = 0; clearActivity(); P.path = []; P.goal = null; UI.closeModal();
  P.roll = { start: now, end: now + ROLL_MS, vx: vx / l, vy: vy / l };
  P.yaw = Math.atan2(vx, vy); P.dir = dirOf(vx, vy, P.dir); P.movedAt = now; Sfx.play('roll');
  UI.dirty = true; return true;
}
// a fighting monster may start one of its moves: it stops, and the shape appears on the ground
function windUp(m, now, d, dx, dy) {
  for (const id of m.def.moves || []) {
    const mv = MOVES[id]; if (!mv || d > mv.from || now < (m.nextMove || 0)) continue;
    const l = d || 1;
    m.wind = { mv, x: m.fx + dx / l * mv.ahead, y: m.fy + dy / l * mv.ahead, r: mv.r, start: now, end: now + mv.wind };
    m.nextMove = now + mv.wind + mv.every; Sfx.play('windup');
    if (!P.flags.rollTip) { P.flags.rollTip = 1; msg(`The ${m.def.name.toLowerCase()} rears up: get out of the red circle before it fills! Roll with the Roll button (or Space).`, 'quest'); }
    return true;
  }
  return false;
}
// the blow lands on whatever is in the shape; rolling, you tumble clear of it
function windLand(m, now) {
  const w = m.wind; m.wind = null; m.swing = now; m.nextSwing = now + m.def.speed * TICK_MS;
  fx(w.x, w.y, 'puff', 12); Sfx.play('slam');
  const [px, py] = combatPos(P);
  if (Math.hypot(px - w.x, py - w.y) > w.r + FREE_R) return;
  if (rolling(now)) { P.blockAt = now; splat(P, 0); return; }
  mobAttack(m, w.mv.mul, w.mv.acc);
}
// where something really is: free movers between the tiles, everyone else on their tile
const combatPos = e => e === P ? (P.free && !P.blendAt ? [P.fx, P.fy] : [P.x, P.y]) : e.free ? [e.fx, e.fy] : [e.x, e.y];
// how far you can hit from: arm's length, or a bow's or a spell's range
function playerReach() { const r = attackRange(); return r === 1 ? 1.4 : r + .5; }
// the monster you would swing at now: the nearest living one in reach, preferring the one you are already fighting
function combatTarget() {
  const [px, py] = combatPos(P), reach = playerReach(); let best = null, bd = 1e9;
  for (const m of G.mobs) {
    if (m.dead) continue;
    const [mx, my] = combatPos(m), d = Math.hypot(mx - px, my - py) - (m === Combat.last ? .5 : 0);
    if (d <= reach && d < bd) { bd = d; best = m; }
  }
  return best;
}
// one swing (or shot, or spell) at the target, if your weapon is ready; true if there was something to hit
function combatAttack(now) {
  const m = combatTarget(); if (!m) return false;
  if (now < (P.atkReady || 0) || G.tick < P.stunUntil) return true;
  const [px, py] = combatPos(P), [mx, my] = combatPos(m);
  P.yaw = Math.atan2(mx - px, my - py); P.dir = dirOf(mx - px, my - py, P.dir); P.movedAt = 0;
  clearActivity(); P.path = []; P.goal = null; Combat.last = m;
  const b = weaponBow(), sp = autoSpell();
  if (sp) { castAt(m, sp); P.atkReady = now + 5 * TICK_MS; }
  else if (b) { shoot(m); P.atkReady = now + (b.speed - (P.style === 'aggressive' ? 1 : 0)) * TICK_MS; }
  else { playerAttack(m); P.atkReady = now + 4 * TICK_MS; }
  UI.dirty = true; return true;
}
// a monster stops fighting: back onto the tiles where it stands
function combatDrop(m) {
  m.wind = null;
  if (!m.free) return;
  m.free = false; const x = Math.round(m.fx), y = Math.round(m.fy);
  if (!World.blocked(x, y)) { m.x = x; m.y = y; }
  m.trail = [[m.x, m.y]];
}
// every frame: fighting monsters chase you and swing when they are close
function combatFrame(dt, now) {
  if (!Combat.on || !P || G.paused) return;
  if (Combat.hold) combatAttack(now);
  // mid-roll: tumble along, sliding off walls like walking does
  if (P.roll) {
    const r = P.roll, want = ROLL_DIST * Math.min(1, (now - r.start) / ROLL_MS), step = want - (r.moved || 0), ux = r.vx * step, uy = r.vy * step; r.moved = want;
    if (freeClear(P.fx + ux, P.fy + uy)) { P.fx += ux; P.fy += uy; } else if (freeClear(P.fx + ux, P.fy)) P.fx += ux; else if (freeClear(P.fx, P.fy + uy)) P.fy += uy;
    P.movedAt = now; const tx = Math.round(P.fx), ty = Math.round(P.fy);
    if ((tx !== P.x || ty !== P.y) && !World.blocked(tx, ty)) { P.x = tx; P.y = ty; }
    if (now >= r.end) { P.roll = null; P.rollReady = now + ROLL_REST; }
  }
  const [px, py] = combatPos(P);
  for (const m of G.mobs) {
    if (m.dead || !m.target || m.def.still) { combatDrop(m); continue; }
    if (!m.free) { m.free = true; m.fx = m.x; m.fy = m.y; m.nextSwing = Math.max(m.nextSwing || 0, now + 500); m.nextMove = Math.max(m.nextMove || 0, now + 2500); }
    let dx = px - m.fx, dy = py - m.fy; const d = Math.hypot(dx, dy);
    // winding up a big move: it stands still until the blow lands
    if (m.wind) { if (now >= m.wind.end) windLand(m, now); if (P.hp <= 0 || !m.target) combatDrop(m); continue; }
    // too far from you, or led too far from home: it gives up
    if (d > 10 || Math.hypot(m.fx - m.sx, m.fy - m.sy) > 12) { m.target = false; combatDrop(m); continue; }
    if (d > MOB_STOP) {
      // straight at you; when a tree or wall is in the way it works out a path round it (World.findPath) and walks that
      // to its end, then goes straight again. It plans again if it gets stuck, or if you have moved well away.
      const tx = Math.round(px), ty = Math.round(py);
      if (m.route && m.route.length && Math.max(Math.abs(m.routeTo[0] - tx), Math.abs(m.routeTo[1] - ty)) > 2) m.route = null;
      let gx = px, gy = py, gd = d - MOB_STOP;
      if (m.route) {
        while (m.route.length && Math.hypot(m.route[0][0] - m.fx, m.route[0][1] - m.fy) < .15) m.route.shift();
        if (m.route.length) { [gx, gy] = m.route[0]; gd = Math.hypot(gx - m.fx, gy - m.fy); } else m.route = null;
      }
      const gl = Math.hypot(gx - m.fx, gy - m.fy) || 1, step = Math.min(gd, MOB_SPEED * dt), ux = (gx - m.fx) / gl * step, uy = (gy - m.fy) / gl * step;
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
    if (now >= (m.nextSwing || 0) - 200 && windUp(m, now, d, dx, dy)) continue;
    if (d <= MOB_REACH && rolling(now) && now >= (m.nextSwing || 0)) { m.swing = now; m.nextSwing = now + m.def.speed * TICK_MS; P.blockAt = now; splat(P, 0); continue; }
    if (d <= MOB_REACH && now >= (m.nextSwing || 0) && G.tick >= (m.stunUntil || 0)) { mobAttack(m); m.nextSwing = now + m.def.speed * TICK_MS; if (P.hp <= 0 || !m.target) combatDrop(m); }
  }
}
// F held down swings, like holding the action button
document.addEventListener('keydown', e => { if (Combat.on && e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.altKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) Combat.hold = true; });
document.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'f') Combat.hold = false; });
window.addEventListener('blur', () => { Combat.hold = false; });
// Space rolls
document.addEventListener('keydown', e => { if (Combat.on && e.code === 'Space' && !e.repeat && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); combatRoll(); } });
