'use strict';
// every item file has loaded by now: point items and skills at the new 24x24 icons (js/icons24.js)
if (typeof useIcons24 === 'function') useIcons24();
// Emberhollow - saving, start-up and the main loop.
const Save = {
  KEY: 'emberhollow-save-v1',
  save() {
    if (!P) return;
    let resume = null;
    const a = P.action, g = P.goal;
    if (a && a.kind === 'gather') resume = { k: 'g', x: a.obj.x, y: a.obj.y };
    else if (g && g.kind === 'obj' && g.auto) resume = { k: 'g', x: g.obj.x, y: g.obj.y };
    else if (a && a.kind === 'make') resume = { k: 'm', id: a.r.id, left: a.left, x: a.obj.x, y: a.obj.y };
    const d = { v: 1, t: Date.now(), x: P.x, y: P.y, hp: P.hp, xp: P.xp, inv: P.inv, bank: P.bank, equip: P.equip, style: P.style, quests: P.quests, flags: P.flags, pp: P.pp, prayers: P.prayers, ammo: P.ammo, lessons: P.lessons, farm: P.farm, spell: P.spell, energy: Math.round(P.energy), resume, sound: Sfx.on, music: Music.on, land: P.land || World.land };
    if (this.other) return false; // another copy of the game took over this save (see claim below): leave it alone
    if (localStorage.getItem(this.KEY + '-owner') !== this.id) { this.lost(); return false; }
    // a second copy, refreshed every ten minutes from a save that reads properly, in case the main one is ever spoiled
    // (if there is no room for it, the main save still comes first)
    try {
      const old = localStorage.getItem(this.KEY), bak = this.read(localStorage.getItem(this.KEY + '-bak'));
      if (old && (!bak || Date.now() - (bak.t || 0) > 10 * 60000) && this.read(old)) localStorage.setItem(this.KEY + '-bak', old);
    } catch (e) { /* no room for the backup */ }
    const json = JSON.stringify(d);
    try { localStorage.setItem(this.KEY, json); }
    catch (e) {
      // full: clear the spare copies kept from a spoiled save and the backup, and try once more
      try { localStorage.removeItem(this.KEY + '-broken'); localStorage.removeItem(this.KEY + '-bak'); localStorage.setItem(this.KEY, json); }
      catch (e2) {
        if (!this.failSaid) { this.failSaid = true; msg('Your game could not be saved: this browser will not let it store anything (storage may be full, or blocked in private browsing). Progress from now on may be lost when you close it.', 'bad'); }
        return false;
      }
    }
    if (this.failSaid) { this.failSaid = false; msg('Saving works again.', 'quest'); }
    return true;
  },
  // Only one copy of the game may write the save. The newest one to start claims it; any older copy still open
  // (another tab or window) stops saving and pauses, so it can never write old progress over new.
  id: Math.random().toString(36).slice(2),
  claim() { try { localStorage.setItem(this.KEY + '-owner', this.id); } catch (e) { /* blocked */ } },
  lost() {
    if (this.other) return; this.other = true; G.paused = true;
    const d = document.body.appendChild(document.createElement('div')); d.id = 'elsewhere';
    d.innerHTML = '<div><b>Emberhollow is open somewhere else</b><p>Your game is being played in another tab or window, so this one has stopped, to keep your progress safe.</p><button>Play here instead</button></div>';
    d.querySelector('button').onclick = () => location.reload();
  },
  // ----- a backup file: download the save, and load one back (on a new phone, or after clearing the browser) -----
  exportFile() {
    this.save();
    const raw = localStorage.getItem(this.KEY);
    if (!this.read(raw)) { msg('There is no save to back up yet.', 'bad'); return; }
    const t = new Date(), pad = n => String(n).padStart(2, '0');
    const name = `emberhollow-save-${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}.json`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg(`Backup saved as ${name}. Keep it somewhere safe (your Downloads folder, or send it to yourself).`, 'quest');
  },
  pickFile() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json,text/plain';
    f.onchange = () => {
      const file = f.files && f.files[0]; if (!file) return;
      if (file.size > 5e6) { msg('That file is far too big to be an Emberhollow save.', 'bad'); return; }
      file.text().then(raw => {
        const d = this.read(raw);
        if (!d) { msg('That file is not an Emberhollow save, or it is damaged.', 'bad'); return; }
        const tl = SKILLS.reduce((a, s) => a + levelForXp(d.xp[s.id] || 0), 0);
        UI.pendingLoad = { d, label: `${d.t ? new Date(d.t).toLocaleString() : 'unknown date'}, total level ${tl}` }; UI.tab = 'opts'; UI.dirty = true;
      }).catch(() => msg('That file could not be read.', 'bad'));
    };
    f.click();
  },
  // swap in the chosen backup: the game as it is now is kept aside (emberhollow-save-v1-before-load), then the page reloads into the backup
  loadFile(d) {
    const now = localStorage.getItem(this.KEY), json = JSON.stringify(d);
    try { if (this.read(now)) localStorage.setItem(this.KEY + '-before-load', now); } catch (e) { /* no room for the spare */ }
    try { localStorage.removeItem(this.KEY + '-bak'); localStorage.setItem(this.KEY, json); }
    catch (e) { msg('The backup could not be loaded: this browser has no room to store it.', 'bad'); return; }
    this.other = true; // no more saving from this copy, so it cannot write the old game back over the loaded one
    location.reload();
  },
  read(raw) { try { const d = JSON.parse(raw); return d && d.v === 1 && Array.isArray(d.inv) && d.xp ? d : null; } catch (e) { return null; } },
  // Load the save; if it cannot be read, load the backup copy instead and say so. A save that cannot be read at all is
  // kept aside (emberhollow-save-v1-broken) rather than written over by a new game.
  load() {
    const raw = localStorage.getItem(this.KEY), main = this.read(raw), bak = this.read(localStorage.getItem(this.KEY + '-bak'));
    for (const [d, which] of [[main, 'main'], [bak, 'bak']]) {
      if (!d) continue;
      try { this.apply(d); } catch (e) { console.warn('save would not load', which, e); P = newPlayer(); continue; }
      if (which === 'bak') { setTimeout(() => msg('Your save could not be read, so the backup copy from ' + new Date(d.t).toLocaleString() + ' was loaded instead.', 'bad'), 0); if (raw) try { localStorage.setItem(this.KEY + '-broken', raw); } catch (e) { /* no room */ } }
      return true;
    }
    if (raw) try { localStorage.setItem(this.KEY + '-broken', raw); } catch (e) { /* no room */ }
    return false;
  },
  apply(d) {
    // Items the game no longer knows by that name: a renamed one becomes its new self (RENAMED); anything else is kept
    // aside in your save (flags.keptAside) rather than lost, and comes back to your bank if it ever returns.
    const RENAMED = {};
    const fix = id => (RENAMED[id] && ITEMS[RENAMED[id]] ? RENAMED[id] : id), ok = id => !!ITEMS[fix(id)];
    const aside = (d.flags && d.flags.keptAside) || [], put = (id, n) => { const a = aside.find(x => x.id === id); if (a) a.n += n; else aside.push({ id, n }); };
    Object.assign(P.xp, d.xp);
    P.inv = d.inv.map(s => { if (!s) return null; if (ok(s.id)) return { ...s, id: fix(s.id) }; put(s.id, s.n || 1); return null; }).slice(0, INV_SIZE); while (P.inv.length < INV_SIZE) P.inv.push(null);
    P.bank = []; for (const b of d.bank || []) { if (!ok(b.id)) { if (b.n) put(b.id, b.n); continue; } const id = fix(b.id), h = P.bank.find(x => x.id === id); if (h) h.n += b.n; else P.bank.push(b.t ? { id, n: b.n || 0, t: b.t } : { id, n: b.n || 0 }); }
    P.equip = {}; for (const k in d.equip) { const sl = ok(d.equip[k]) && ITEMS[fix(d.equip[k])].equip ? ITEMS[fix(d.equip[k])].equip.slot : k; /* an item whose slot has moved (the sash went from neck to cape) goes to its new slot */ if (ok(d.equip[k]) && !P.equip[sl]) P.equip[sl] = fix(d.equip[k]); else if (d.equip[k]) put(d.equip[k], k === 'ammo' ? d.ammo || 1 : 1); }
    for (const a of [...aside]) if (ok(a.id)) { const id = fix(a.id), h = P.bank.find(x => x.id === id); if (h) h.n += a.n; else P.bank.push({ id, n: a.n }); aside.splice(aside.indexOf(a), 1); setTimeout(() => msg(`Your ${ITEMS[id].name.toLowerCase()} (${a.n}) has been put back in your bank.`, 'quest'), 0); }
    if (aside.length) (d.flags || (d.flags = {})).keptAside = aside; else if (d.flags) delete d.flags.keptAside;
    P.style = d.style || 'accurate'; P.quests = d.quests || {}; P.flags = d.flags || {};
    // Crafting became Leatherworking in build 165: its xp, lesson and lesson hand-in carry over
    if (d.xp && d.xp.crafting != null) { P.xp.leatherworking = Math.max(P.xp.leatherworking || 0, d.xp.crafting); delete P.xp.crafting; }
    if (P.flags.made_crafting) { P.flags.made_leatherworking = 1; delete P.flags.made_crafting; }
    // First Steps was rewritten in build 131: finished saves stay finished, part-way ones start the new one from its first step
    if (P.quests.first && !P.flags.fs2) { P.quests.first = P.quests.first >= 4 ? 8 : 1; P.flags.fs2 = 1; }
    P.ammo = d.ammo || 0; if (!P.ammo) delete P.equip.ammo; P.lessons = d.lessons || {}; if (P.lessons.crafting != null) { P.lessons.leatherworking = Math.max(P.lessons.leatherworking || 0, P.lessons.crafting); delete P.lessons.crafting; } P.farm = d.farm || {}; P.spell = d.spell && SPELL_BY[d.spell] ? d.spell : null;
    P.pp = d.pp != null ? Math.min(d.pp, lvl('prayer')) : lvl('prayer'); P.prayers = (d.prayers || []).filter(id => PRAYERS.some(p => p.id === id));
    // saves from before the island was joined into one (build of 5 December): the south slid up 10 rows then
    P.land = d.land || 'island';
    if (d.t && d.t < 1796445092000 && P.land === 'island') {
      const up = (x, y) => x < 140 && y >= 99, k2 = {};
      if (up(d.x, d.y)) d.y -= 10;
      for (const k in P.farm) { const [x, y] = k.split(',').map(Number); k2[up(x, y) ? x + ',' + (y - 10) : k] = P.farm[k]; } P.farm = k2;
      for (const tr of P.flags.traps || []) if (up(tr.x, tr.y)) tr.y -= 10;
    }
    if (!World.blocked(d.x, d.y)) { P.x = d.x; P.y = d.y; P.trail = [[d.x, d.y]]; }
    P.energy = d.energy != null ? Math.max(0, Math.min(100, d.energy)) : 100;
    P.hp = Math.max(1, Math.min(d.hp, maxHp())); Sfx.on = d.sound !== false; Music.on = d.music !== false;
    const r = d.resume;
    if (r) {
      const o = World.obj(r.x, r.y);
      if (o && r.k === 'g') P.goal = { kind: 'obj', obj: o, auto: true };
      if (o && r.k === 'm') { const rec = RECIPES.find(x => x.id === r.id); if (rec && adj(P.x, P.y, o.x, o.y)) P.action = { kind: 'make', r: rec, left: r.left, cd: rec.ticks, obj: o }; }
      fastForward(Math.floor((Date.now() - d.t) / TICK_MS));
    }
    return true;
  },
  // (the backup goes too, or the next start would bring the old game back from it)
  reset() { P = null; for (const k of ['', '-bak', '-broken', '-before-load']) try { localStorage.removeItem(this.KEY + k); } catch (e) { /* blocked */ } location.reload(); },
};

// Crops, mushroom beds, brews, hatching eggs and the larder run on the real clock. If the device clock is put back,
// nothing should be left waiting longer than it takes from scratch: each timer is held to its own full length.
function clockGuard() {
  if (!P) return; const now = Date.now(), F = P.flags;
  for (const k in P.farm || {}) { const s = P.farm[k]; if (s && s.at > now) s.at = now; }
  for (const k in F.vats || {}) { const v = F.vats[k], B = typeof BREW !== 'undefined' && BREW[v.id]; if (B) v.at = Math.min(v.at, now + B.mins * 60000); }
  for (const k in F.beds || {}) { const b = F.beds[k], S = typeof SPORE !== 'undefined' && SPORE[b.id]; if (S) b.at = Math.min(b.at, now + S.mins * 60000); }
  if (F.hatch && typeof BEASTS !== 'undefined' && BEASTS[F.hatch.id]) F.hatch.at = Math.min(F.hatch.at, now + BEASTS[F.hatch.id].mins * 60000);
  if (F.larderAt) F.larderAt = Math.min(F.larderAt, now + 10 * 60000);
}
// No money for nothing. Things keep their full value (what a shop would charge for them, so the good brews and scrolls
// stay dear to buy), but anything you can make wholly from goods shops sell (directly, or through other things made
// that way) never pays back more than those goods cost: selling it, transmuting it and trading it at a post are all
// held under that (payOut). So you cannot buy, make and sell round and round; making from what you gather or grow is
// where the money is. Worked out over every recipe at start-up, so it also covers anything added later.
function priceGuard() {
  const cost = {}; // cheapest cost in shop coins of one, for whatever can be had from shops alone
  for (const s of Object.values(SHOPS)) for (const id of s.stock || []) if (ITEMS[id]) cost[id] = ITEMS[id].value;
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (const r of RECIPES) {
      if (!r.in || !r.in.length || !r.out || r.station === 'slayshop' || !r.in.every(([id]) => cost[id] != null)) continue;
      const [o, n] = Array.isArray(r.out) ? r.out : [r.out, 1]; if (!ITEMS[o] || o === 'coins') continue;
      const c = r.in.reduce((t, [id, k]) => t + cost[id] * k, 0) / (n || 1);
      if (cost[o] == null || c < cost[o]) { cost[o] = c; changed = true; }
    }
    if (!changed) break;
  }
  for (const id in cost) ITEMS[id].payCap = cost[id] * .95;
}
function boot() {
  priceGuard();
  World.build();
  P = newPlayer();
  G.mobs = World.mobSpawns.map(makeMob);
  G.npcs = World.npcSpawns.map(([type, x, y, look]) => ({ type, look, x, y, hx: x, hy: y, dir: 2, trail: [[x, y]], still: 0 }));
  spotsInit();
  UI.init();
  const had = Save.load();
  P.land = World.land; // (the map was chosen from the save as the page loaded: see World.land)
  // just landed from a crossing (goToLand): step ashore where the ship came in
  const arrive = P.flags && P.flags.arrive;
  if (arrive) { delete P.flags.arrive; if (!World.blocked(arrive[0], arrive[1])) { P.x = arrive[0]; P.y = arrive[1]; P.trail = [[P.x, P.y]]; } }
  if (had && P.x < World.LW && !(P.flags && P.flags.afloat) && World.blocked(P.x, P.y)) { P.x = SPAWN[0]; P.y = SPAWN[1]; P.trail = [[P.x, P.y]]; }
  if (P.x >= World.W || P.y >= World.H) { P.x = SPAWN[0]; P.y = SPAWN[1]; P.trail = [[P.x, P.y]]; }
  Render.init();
  if (had) {
    if (P.flags.arriveSay) { for (const m of P.flags.arriveSay) msg(m, 'quest'); delete P.flags.arriveSay; }
    else if (arrive) msg(World.land === 'island' ? 'You step ashore on Tutorial Island, at the east dock.' : 'You step ashore at the Southreach harbour.', 'quest');
    else msg(World.land === 'island' ? 'Welcome back to Emberhollow.' : 'Welcome back to the Southreach.', 'quest');
    // older saves: hand out the tools for the new skills once
    if (!P.flags.kit2) { P.flags.kit2 = 1; giveItem('tinderbox'); giveItem('knife'); msg('New skills have come to Emberhollow: Ranged, Prayer, Firemaking, Fletching and Thieving. You have been given a tinderbox and a knife.', 'quest'); }
    if (!P.flags.kit3) { P.flags.kit3 = 1; msg('Four new skills have come to Emberhollow: Magic, Agility, Herblore and Farming. Each has a teacher on the island: your Quests tab says where.', 'quest'); }
    if (!P.flags.kit5) { P.flags.kit5 = 1; msg("A new skill has come to Emberhollow: Woodworking. Joiner Rowan teaches it at the Woodsman's Camp. (Crafting is now Leatherworking, with Tanner Wick.)", 'quest'); }
    if (!P.flags.kit4) { P.flags.kit4 = 1; msg('Four more skills have come to Emberhollow: Runecrafting, Hunter, Slayer and Construction. Their teachers are on your Quests tab.', 'quest'); }
  }
  else {
    P.flags.kit2 = 1; P.flags.kit3 = 1; P.flags.kit4 = 1; P.flags.kit5 = 1;
    msg('Welcome to Emberhollow.', 'quest');
    msg('Tap the ground to walk. Tap things to use them. Hold your finger on anything for more options.');
    msg('Elder Maren is standing just north-east of you. Talk to her to get started.');
    msg('Guide Esk, beside you in the square, can tell you where to learn every skill on the island.');
  }
  if (!P.flags.ctl) { P.flags.ctl = 1; msg(UI.controls === 'stick' ? 'Hold your thumb on the left of the screen to walk, and press the round button on the right to use what you are next to. The bag button opens your items and menus. You can switch back to tap-to-move on the Menu tab.' : 'The stones under the little map open your Items, Skills, Quests and more: tap the open one again to put it away. Tap where you want to go, and drag the ground to turn the camera.', 'quest'); }
  G.lastTick = performance.now();
  drawTitleArt();
  // the world finishes loading behind the title card first (see warmUp in render3d.js): no playing until it has
  const label = had ? 'Continue' : 'Begin your adventure';
  $('#play').disabled = true; $('#play').textContent = 'Please wait';
  G.whenReady = () => { const b = $('#play'), l = $('#loadbar'); if (b) { b.disabled = false; b.textContent = label; } if (l) { l.querySelector('i').style.width = '100%'; l.querySelector('span').textContent = 'The world is ready.'; l.classList.add('done'); } };
  $('#play').onclick = () => { $('#title').classList.add('gone'); setTimeout(() => $('#title').remove(), 700); G.paused = false; Sfx.play('get'); Music.start(); };
  G.paused = true;
  Save.claim();
  clockGuard(); setInterval(clockGuard, 60000);
  window.addEventListener('storage', e => { if (e.key === Save.KEY + '-owner' && e.newValue !== Save.id) Save.lost(); });
  setInterval(() => Save.save(), 8000);
  backButton();
  document.addEventListener('visibilitychange', () => { if (document.hidden) Save.save(); });
  window.addEventListener('pagehide', () => Save.save());
  requestAnimationFrame(frame);
}
// A little scene for the title card: an oak, a campfire and the hero.
function drawTitleArt() {
  const c = $('#tart'), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const fire = () => { g.clearRect(0, 0, 64, 40); g.drawImage(Art.obj({ t: 'tree', k: 'oak', x: 1, y: 0 }, 0), 4, 6); g.drawImage(Art.obj({ t: 'fire', x: 0, y: 0 }, Math.floor(performance.now() / 220)), 40, 22); g.drawImage(Art.human(playerLook(), 1, 0), 24, 13); };
  fire(); const iv = setInterval(() => { if (!document.body.contains(c)) clearInterval(iv); else fire(); }, 220);
}
function frame(now) {
  if (!P) return;
  if (G.paused) G.lastTick = now;
  let n = Math.floor((now - G.lastTick) / TICK_MS);
  if (n > 5) { safe('catching up', () => fastForward(n)); G.lastTick = now; }
  else while (n-- > 0) { tick(); G.lastTick += TICK_MS; }
  { const fdt = Math.min(.05, (now - (G.lastFrame || now)) / 1000); safe('moving', () => freeMove(fdt, now)); safe('fighting', () => combatFrame(fdt, now)); } G.lastFrame = now;
  safe('drawing', () => Render.draw(now, (now - G.lastTick) / TICK_MS)); safe('run energy', () => UI.runOrb());
  if (G.whenReady) { const b = $('#play'); if (Render.warmed) { G.whenReady(); G.whenReady = null; window.__ready = true; } else { const l = $('#loadbar'); if (l) { const k = Math.round(Render.warmProgress * 100); l.querySelector('i').style.width = k + '%'; l.querySelector('span').textContent = `Loading the world... ${k}%`; } } }
  if (UI.dirty && !UI.held && !UI.sliding) safe('the side panel', () => UI.refresh());
  requestAnimationFrame(frame);
}
// Installing as an app. Chrome says when it can install the game (beforeinstallprompt); the title screen and the
// Menu tab then offer a button that opens Chrome's own install box, which makes a real app with its own icon,
// not a home-screen shortcut that opens in a Chrome tab.
let installEvt = null;
const isApp = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone), (display-mode: minimal-ui)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvt = e;
  const b = document.getElementById('install'); if (b) b.hidden = false;
  if (typeof UI !== 'undefined') UI.dirty = true;
});
window.addEventListener('appinstalled', () => {
  installEvt = null; const b = document.getElementById('install'); if (b) b.hidden = true;
  if (typeof P !== 'undefined' && P) msg('Emberhollow is installed. Open it from its own icon on your home screen.', 'quest');
});
async function installApp() {
  if (!installEvt) return;
  installEvt.prompt();
  const r = await installEvt.userChoice.catch(() => null);
  if (r && r.outcome === 'accepted') installEvt = null;
  if (typeof UI !== 'undefined') UI.dirty = true;
}
document.addEventListener('click', e => { if (e.target && e.target.id === 'install') { e.stopPropagation(); installApp(); } }, true);

// Full screen in the installed app on phones held sideways: hides the status bar and the navigation buttons. A swipe in from the
// edge shows them over the game for a moment. Browsers only allow this after a tap, so it is asked for on the
// first tap, and again on a later tap if the player left full screen.
function wantFull() {
  const d = document, el = d.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  // only in the installed app: in a Chrome tab it would hide Chrome's own menu, which has Install app in it
  if (!isApp() || !req || d.fullscreenElement || d.webkitFullscreenElement) return;
  if (matchMedia('(display-mode: fullscreen)').matches) return; // already full screen with the bars hidden
  if (!matchMedia('(pointer: coarse)').matches || (screenPref() === 'landscape' && innerWidth < innerHeight)) return;
  try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed here */ }
}
document.addEventListener('pointerup', wantFull, true);
// The app opens full screen (see manifest.webmanifest) and turns itself sideways once it is running. Asking for
// sideways in the manifest instead made Android restart the window on launch, which flashed Chrome's icon.
// Which way up is your choice (Menu > Screen): landscape (the default) or portrait, kept on this phone.
function screenPref() { try { return localStorage.getItem('emberhollow-screen') === 'portrait' ? 'portrait' : 'landscape'; } catch (e) { return 'landscape'; } }
function wantSideways() {
  if (!isApp() || !matchMedia('(pointer: coarse)').matches || !screen.orientation || !screen.orientation.lock) return;
  try { screen.orientation.lock(screenPref()).catch(() => {}); } catch (e) { /* not allowed here */ }
}
// from the Menu: switch, and turn the screen now if the phone allows it (the installed app does; a browser tab may not)
function setScreen(m) {
  try { localStorage.setItem('emberhollow-screen', m); } catch (e) { }
  const say = () => msg(`Screen set to ${m}. If it does not turn by itself, turn your phone: only the installed app can hold the screen one way.`, 'dim');
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(m).then(() => msg(`Screen set to ${m}.`, 'dim'), say); else say(); } catch (e) { say(); }
  UI.dirty = true;
}
wantSideways();
document.addEventListener('pointerup', wantSideways, { once: true, capture: true });
// boot() is called by js/render3d.js once the 3D view has loaded.
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

// The phone's Back button (or a swipe back) closes whatever is open (a menu, the world map, a shop or the bank, the bag)
// instead of leaving the game. While something is open the page keeps one extra step in its history for Back to use
// up; with nothing open, Back leaves as usual. (A conversation is never cut short: Back waits until it ends.)
function backButton() {
  const touch = matchMedia('(pointer: coarse)').matches;
  const open = () => { const ctx = $('#ctx'), map = $('#bigmap');
    if (ctx && !ctx.hidden) return () => UI.closeMenu();
    if (map && !map.hidden) return () => { const x = $('#bigmap .x'); if (x) x.click(); else map.hidden = true; };
    if (UI.dlg) return 'wait';
    if (UI.mode) return () => UI.closeModal();
    if (touch && !document.body.classList.contains('closed')) return () => UI.setPanel(false);
    return null; };
  let armed = false;
  let dropping = false;
  setInterval(() => {
    if (dropping) return; const o = open();
    if (!armed && o) { try { history.pushState({ eh: 1 }, ''); armed = true; } catch (e) { /* not allowed */ } }
    // closed some other way (its X, or tapping the world): give the spare step back, so the next Back is not wasted
    else if (armed && !o && history.state && history.state.eh) { armed = false; dropping = true; history.back(); }
  }, 250);
  window.addEventListener('popstate', () => {
    if (dropping) { dropping = false; return; }
    armed = false; const f = open();
    if (f === 'wait') { try { history.pushState({ eh: 1 }, ''); armed = true; } catch (e) { /* not allowed */ } return; }
    if (f) f();
  });
}
