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
  if (!m.free) return;
  m.free = false; const x = Math.round(m.fx), y = Math.round(m.fy);
  if (!World.blocked(x, y)) { m.x = x; m.y = y; }
  m.trail = [[m.x, m.y]];
}
// every frame: fighting monsters chase you and swing when they are close
function combatFrame(dt, now) {
  if (!Combat.on || !P || G.paused) return;
  if (Combat.hold) combatAttack(now);
  const [px, py] = combatPos(P);
  for (const m of G.mobs) {
    if (m.dead || !m.target || m.def.still) { combatDrop(m); continue; }
    if (!m.free) { m.free = true; m.fx = m.x; m.fy = m.y; m.nextSwing = Math.max(m.nextSwing || 0, now + 500); }
    let dx = px - m.fx, dy = py - m.fy; const d = Math.hypot(dx, dy);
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
    if (d <= MOB_REACH && now >= (m.nextSwing || 0) && G.tick >= (m.stunUntil || 0)) { mobAttack(m); m.nextSwing = now + m.def.speed * TICK_MS; if (P.hp <= 0 || !m.target) combatDrop(m); }
  }
}
// F held down swings, like holding the action button
document.addEventListener('keydown', e => { if (Combat.on && e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.altKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) Combat.hold = true; });
document.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'f') Combat.hold = false; });
window.addEventListener('blur', () => { Combat.hold = false; });
