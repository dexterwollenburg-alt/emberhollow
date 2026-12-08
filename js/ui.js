'use strict';
// Emberhollow - side panel, menus, bank/shop/crafting windows, chat and dialogue.
const $ = s => document.querySelector(s);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
const fmt = n => n >= 1e7 ? Math.floor(n / 1e6) + 'M' : n >= 1e5 ? Math.floor(n / 1e3) + 'K' : String(n);
// long-running jobs for the Quests tab's Ongoing tasks group: each is a function giving { on, title, small, text }, or nothing to hide it
const ONGOING = [];
// where each equipment slot sits on the paper doll: [column, row]
const DOLL = { head: [1, 0], cape: [0, 1], neck: [1, 1], ammo: [2, 1], weapon: [0, 2], body: [1, 2], shield: [2, 2], belt: [0, 3], legs: [1, 3], trinket: [2, 3], hands: [0, 4], feet: [1, 4], ring: [2, 4] };
const DOLL_EMPTY = { head: ['helm', '#4a4034'], cape: ['cape', '#4a4034'], neck: ['amulet', '#4a4034'], ammo: ['arrow', '#4a4034'], weapon: ['sword', '#4a4034'], body: ['body', '#4a4034'], shield: ['shield', '#4a4034'],
  belt: ['belt', '#4a4034'], legs: ['legs', '#4a4034'], trinket: ['trinket', '#4a4034'], hands: ['gloves', '#4a4034'], feet: ['boots', '#4a4034'], ring: ['copper_ring', '#4a4034'] };
const img = spec => `<img src="${Art.iconUrl(spec)}" alt="" draggable="false">`;

const UI = {
  dirty: true, tab: 'inv', mode: null, qty: 1, shop: null, station: null, selSkill: 'attack', dlg: null, resetArmed: false, held: false, pressed: 0,
  // the tab stones, in the order they sit (two across): fighting and skills first, then your things, then magic and the menu
  TABS: [['combat', 'Combat'], ['skills', 'Skills'], ['quests', 'Quests'], ['inv', 'Items'], ['gear', 'Gear'], ['pray', 'Prayer'], ['magic', 'Magic'], ['opts', 'Menu']],

  init() {
    const tabs = $('#tabs');
    const TI = { inv: ['ui_bag'], skills: ['ui_skills'], combat: ['ui_combat'], gear: ['helm', '#8b8f99'], pray: ['ui_prayer'], magic: ['ui_magic'], quests: ['ui_quests'], opts: ['ui_menu'] };
    // a tab stone opens its panel; tapping the open one again puts the panel away
    this.TABS.forEach(([id, name]) => { const b = el('button', 'tab', `${img(TI[id])}<span>${name}</span>`); b.title = name; b.dataset.tab = id;
      b.onclick = e => { e.stopPropagation(); const open = !document.body.classList.contains('closed');
        if (open && this.tab === id && !this.mode) { this.setPanel(false); return; }
        this.tab = id; this.resetArmed = false; if (id !== 'inv') this.castItem = null; if (!open) this.setPanel(true); this.dirty = true; Sfx.play('blip'); };
      tabs.appendChild(b); });
    document.addEventListener('pointerdown', e => { this.held = true; if (!e.target.closest('#ctx')) this.closeMenu(); }, true);
    ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { setTimeout(() => this.held = false, 0); }, true));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { this.closeMenu(); this.closeModal(); }
      if ((e.key === ' ' || e.key === 'Enter') && this.dlg) { e.preventDefault(); e.stopImmediatePropagation(); this.nextLine(); return; } // (so the last line's Enter does not also open the chat)
      // 1-9 pick an answer, the way the old games did
      if (this.dlg && /^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#dialog .choices button')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
    });
    $('#dialog').onclick = () => this.nextLine();
    document.addEventListener('contextmenu', e => e.preventDefault());
    // the side panel slides away; its button sits in the bottom-right corner
    const touch = matchMedia('(pointer: coarse)').matches;
    const saved = localStorage.getItem('emberhollow-panel');
    this.setPanel(saved ? saved === 'open' : (!touch && innerWidth >= 1000), true);
    $('#paneltog').innerHTML = img(['ui_bag']);
    $('#paneltog').onclick = () => this.setPanel(document.body.classList.contains('closed'));
    document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if ((e.key === 'i' || e.key === 'I' || e.key === 'Tab') && !e.ctrlKey && !e.altKey) { e.preventDefault(); this.setPanel(document.body.classList.contains('closed')); } });
    // controls: tap the world to walk and act, or a joystick on the left and an action button on the right
    this.controls = 'tap'; // tap to play only (the joystick went with the close views, to the PC game)
    this.initActionButton(); this.initChat();
    // tap the run orb to keep running on or off (a double-tap still runs to that one spot)
    { const r = $('#runorb'); if (r) r.onclick = e => { e.stopPropagation(); P.flags.runOn = !P.flags.runOn; P.tiredSaid = false; r._on = null; this.runOrb(); Sfx.play('blip'); msg(P.flags.runOn ? 'Run on.' : 'Run off.', 'dim'); }; }
  },
  setPanel(open, quiet) {
    document.body.classList.toggle('closed', !open);
    if (!quiet) { localStorage.setItem('emberhollow-panel', open ? 'open' : 'closed'); Sfx.play('blip'); }
    this.dirty = true;
  },
  setControls(c) { this.controls = c; localStorage.setItem('emberhollow-controls', c); this.dirty = true; this.updateAction(); },
  // ----- action button: shows what you are standing next to, and does it -----
  initActionButton() {
    const b = $('#actbtn'); let timer = null, longed = false;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); longed = false;
      const t = this.actTarget; if (!t) return;
      if (t.combat) { Combat.hold = true; combatAttack(performance.now(), true); return; }
      timer = setTimeout(() => { longed = true; this.pressed = performance.now(); this.menu(e.clientX, e.clientY - 40, optionsAt(t.x, t.y)); }, 450);
    });
    b.addEventListener('pointerup', e => { e.stopPropagation(); clearTimeout(timer); if (Combat.hold) { Combat.hold = false; return; } if (longed) return; const t = this.actTarget; if (t) { t.opt.fn(); Sfx.play('blip'); this.updateAction(); } });
    ['pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => { clearTimeout(timer); Combat.hold = false; }));
    b.addEventListener('click', e => e.stopPropagation());
    b.addEventListener('contextmenu', e => { e.preventDefault(); const t = this.actTarget; if (t) this.menu(e.clientX, e.clientY - 40, optionsAt(t.x, t.y)); });
    // the action combat buttons: each acts the moment it is pressed
    const press = (id, fn) => { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); this.updateAction(); }); el.addEventListener('click', e => e.stopPropagation()); };
    press('#rollbtn', () => combatRoll()); press('#ab1', () => useAbility(0)); press('#ab2', () => useAbility(1));
    press('#eatbtn', () => quickEat()); press('#autobtn', () => Combat.setAuto(!Combat.auto)); press('#lockbtn', () => lockNext());
    setInterval(() => this.updateAction(), 150);
  },
  // action combat: Roll, the two abilities and Eat show while you are fighting; Auto-fight always (with a dark sweep
  // over each button while it is resting)
  combatButtons() {
    const box = $('#cbtns'), now = performance.now();
    box.hidden = !(Combat.on && P && !G.paused && !this.mode && !this.dlg && !P.flags.afloat);
    if (box.hidden) return;
    const fight = !!(Combat.focus || G.mobs.some(m => m.target && !m.dead) || G.mobs.some(m => m.def.spar && !m.dead && distTo(m) < 4));
    const cool = (el, until, len) => { const left = Math.max(0, until - now); el.style.setProperty('--cd', left > 0 ? Math.min(1, left / len).toFixed(3) : 0); el.classList.toggle('cool', left > 0); };
    const rb = $('#rollbtn'); rb.hidden = !fight; cool(rb, P.roll ? P.roll.end + rollRest() : (P.rollReady || 0), ROLL_MS + rollRest());
    ABILITIES[weaponKind()].forEach((ab, i) => {
      const el = $('#ab' + (i + 1)); el.hidden = !fight; if (el.dataset.id !== ab.id) { el.dataset.id = ab.id; el.firstChild.textContent = ab.name; el.title = ab.name + ' (' + (i + 1) + '): ' + ab.desc; }
      cool(el, (P.abReady || {})[ab.id] || 0, ab.cd);
    });
    const eb = $('#eatbtn'), n = foodCount(); eb.hidden = !fight || !n; eb.lastChild.textContent = n; cool(eb, 0, 1);
    $('#autobtn').classList.toggle('on', Combat.auto);
    const lb = $('#lockbtn'); lb.hidden = !fight || !Combat.lockOn; lb.classList.toggle('on', lockOk(Combat.lock));
  },
  updateAction() {
    const b = $('#actbtn');
    this.combatButtons();
    const ok = this.controls === 'stick' && P && !G.paused && !this.mode && !this.dlg;
    // action combat: a monster in reach turns the button into Attack; one out of reach is not offered (no walking up to it)
    const cm = ok && Combat.on ? combatTarget() : null;
    let t = cm ? { combat: true, x: cm.x, y: cm.y, opt: { label: 'Attack', name: cm.def.name, col: '#ff9d2e', sub: ` <span style="color:${reachCol(combatLevel(), cm.def.lvl)}">(level ${cm.def.lvl})</span>` } } : ok ? nearTarget() : null;
    if (t && !t.combat && Combat.on && t.opt.label === 'Attack') t = null;
    this.actTarget = t;
    if (!t) { b.hidden = true; return; }
    b.hidden = false;
    const key = t.opt.label + '|' + t.opt.name;
    if (b.dataset.key !== key) { b.dataset.key = key; b.firstChild.textContent = t.opt.label.replace('-', ' '); b.lastChild.textContent = t.opt.name; b.lastChild.style.color = t.opt.col || ''; }
    b.classList.toggle('busy', t.combat ? Combat.hold : isBusyWith(t));
  },

  // ----- chat, toasts, xp drops -----
  log(text, cls) {
    const c = $('#chat'), d = el('div', (cls || '') + ' fresh', text); c.appendChild(d);
    while (c.children.length > 50) c.firstChild.remove();
    // folded, a message shows for a few seconds (only the newest three at once), and the Chat button counts what you missed
    setTimeout(() => d.classList.remove('fresh'), 7000);
    const fresh = c.querySelectorAll('.fresh'); for (let i = 0; i < fresh.length - 3; i++) fresh[i].classList.remove('fresh');
    if (document.body.classList.contains('chatmin')) { const b = $('#chattog i'); b.textContent = Math.min(99, (+b.textContent || 0) + 1); }
    c.scrollTop = c.scrollHeight;
  },
  // the chat folds away (remembered); opening it shows everything since
  setChat(open) {
    document.body.classList.toggle('chatmin', !open); localStorage.setItem('emberhollow-chat', open ? 'open' : 'min');
    $('#chattog i').textContent = ''; const c = $('#chat'); c.scrollTop = c.scrollHeight;
  },
  // the chat box's filter stones, as in the old games: everything, or only one kind of message
  CHATF: [['all', 'All'], ['game', 'Game'], ['quest', 'Quests'], ['lvl', 'Levels']],
  setChatFilter(f) {
    this.chatF = f; try { localStorage.setItem('emberhollow-chatf', f); } catch (e) { }
    $('#chat').dataset.f = f; document.querySelectorAll('#chatbar .cf').forEach(b => b.classList.toggle('on', b.dataset.f === f));
    const c = $('#chat'); c.scrollTop = c.scrollHeight;
  },
  initChat() {
    const bar = $('#chatbar');
    for (const [f, name] of this.CHATF) { const b = el('button', 'cf', name); b.dataset.f = f; b.onclick = e => { e.stopPropagation(); if (document.body.classList.contains('chatmin')) this.setChat(true); this.setChatFilter(f); }; bar.appendChild(b); }
    this.setChatFilter(localStorage.getItem('emberhollow-chatf') || 'all');
    this.setChat(localStorage.getItem('emberhollow-chat') === 'open');
    $('#chattog').addEventListener('click', e => { e.stopPropagation(); this.setChat(document.body.classList.contains('chatmin')); });
    $('#chat').addEventListener('click', e => e.stopPropagation());
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && !this.dlg && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) this.setChat(document.body.classList.contains('chatmin')); });
  },
  toast(skill, level) {
    // in the chat box's place, with the skill's picture: what you reached, and what it opens up (tap it to put it away)
    const t = $('#toast'), a = /^[aeiou]/i.test(SKILL_NAME[skill]) ? 'an' : 'a', un = typeof skillUnlocks === 'function' ? skillUnlocks(skill).filter(u => u[0] === level).map(u => u[1]) : [];
    t.innerHTML = `${img(SKILL_ICON[skill])}<div><b>Congratulations, you just advanced ${a} ${SKILL_NAME[skill]} level.</b><p>Your ${SKILL_NAME[skill]} level is now ${level}.</p>${un.length ? `<small>You can now: ${un.slice(0, 4).join(', ')}${un.length > 4 ? ' and more' : ''}.</small>` : ''}</div>`;
    if (!t.onclick) t.onclick = e => { e.stopPropagation(); t.classList.remove('show'); };
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  },
  // XP drops, as in the old RuneScape: each gain rises up into the XP counter under the minimap, and the counter ticks
  // up as it lands. Tap the counter to switch: every skill you are training (the default), total XP, or hidden (drops
  // still show). The choice is kept on this phone.
  // Every skill gaining XP gets its own row (a hit gives Attack and Hitpoints: two rows), as many as are going at once.
  // Each row fades away 10 seconds after that skill's last XP; when none are left the counter is gone too.
  xpMode() { if (this._xpm == null) { try { const v = localStorage.getItem('emberhollow-xpctr'); this._xpm = v == null ? 1 : +v || 0; } catch (e) { this._xpm = 1; } } return this._xpm; },
  xpCounter(pulse) {
    const c = $('#xpctr'); if (!c || !P) return;
    if (!c.onclick) c.onclick = () => { this._xpm = (this.xpMode() + 1) % 3; try { localStorage.setItem('emberhollow-xpctr', this._xpm); } catch (e) { } this.xpCounter(); msg(['XP counter: total XP.', 'XP counter: every skill you are training, each with a bar to its next level.', 'XP counter hidden. Tap the spot again to bring it back.'][this._xpm], 'dim'); };
    const m = this.xpMode(), fmt = n => Math.floor(n).toLocaleString('en-GB'), act = this.xpAct || (this.xpAct = new Map());
    c.classList.toggle('off', m === 2); c.classList.toggle('rows', m === 1);
    if (m === 2) { c.innerHTML = ''; return; }
    const pr = onIsland(P.x, P.y) ? (this.prXp || (this.prXp = {})) : null; // on Tutorial Island the counter adds up practice instead
    if (m === 0) { const tot = pr ? Object.values(pr).reduce((a, b) => a + b, 0) : SKILLS.reduce((a, s) => a + (P.xp[s.id] || 0), 0); c.innerHTML = `<b>${pr ? 'Practice' : 'Total'}</b><span>${fmt(tot)}</span>`; c.title = pr ? 'Practice XP this visit: worth this much on the mainland. Tap to switch.' : 'Total XP. Tap to switch.'; }
    else {
      // one row per skill: its name and level on top, your XP out of what the next level needs below, a bar along the bottom
      c.innerHTML = [...act.keys()].map(s => {
        if (pr) return `<div class="xprow${act.get(s).fading ? ' idle' : ''}" data-s="${s}" title="${SKILL_NAME[s]} practice: worth this much on the mainland. Nothing here counts towards your levels.">${img(SKILL_ICON[s])}<div class="xl"><b>${SKILL_NAME[s]} practice</b><span>${fmt(pr[s] || 0)} XP</span></div></div>`;
        const L = baseLvl(s), a = XP_TABLE[L], b = XP_TABLE[L + 1], xp = P.xp[s] || 0, pc = L >= 99 ? 100 : Math.max(0, Math.min(100, 100 * (xp - a) / (b - a)));
        return `<div class="xprow${act.get(s).fading ? ' idle' : ''}" data-s="${s}" title="${L >= 99 ? `${SKILL_NAME[s]}: ${fmt(xp)} XP, level 99.` : `${SKILL_NAME[s]} level ${L}: ${fmt(b - xp)} XP to level ${L + 1}.`}">${img(SKILL_ICON[s])}<div class="xl"><b>${SKILL_NAME[s]} level ${L}</b><span>${L >= 99 ? fmt(xp) : fmt(xp) + ' / ' + fmt(b)}</span></div><i style="width:${pc}%"></i></div>`;
      }).join('');
      c.title = 'Tap to switch the XP counter.';
    }
    if (pulse) { const r = m === 1 ? c.querySelector(`.xprow[data-s="${pulse}"]`) : c; if (r && r.classList) { r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit'); } }
  },
  // practice: a Tutorial Island drop, worth nothing yet. It is marked Practice
  xpDrop(skill, amt, practice) {
    const box = $('#xpdrops'), last = box.lastChild, act = this.xpAct || (this.xpAct = new Map()), c = $('#xpctr');
    // this skill's row: add it if new, and (re)start its 10 seconds; the counter as a whole shows while any row is left
    const was = act.get(skill); if (was) { clearTimeout(was.timer); clearTimeout(was.gone); }
    if (practice) { const pr = this.prXp || (this.prXp = {}); pr[skill] = (pr[skill] || 0) + amt; }
    const row = { fading: false };
    row.timer = setTimeout(() => { row.fading = true; this.xpCounter(); row.gone = setTimeout(() => { act.delete(skill); if (!act.size && this.xpMode() === 1 && c) c.classList.add('idle'); this.xpCounter(); }, 800); }, 10000);
    act.set(skill, row);
    if (c) { c.classList.remove('idle'); clearTimeout(this._xpIdle); if (this.xpMode() !== 1) this._xpIdle = setTimeout(() => c.classList.add('idle'), 10000); }
    if (!was || was.fading) this.xpCounter();
    if (last && last.dataset && last.dataset.skill === skill && !!last.dataset.pr === !!practice && performance.now() - last.dataset.t < 250) { last.dataset.amt = +last.dataset.amt + amt; last.lastChild.textContent = '+' + Math.round(last.dataset.amt); return; }
    const d = el('div', 'xpdrop' + (practice ? ' practice' : ''), `${img(SKILL_ICON[skill])}<small>${practice ? 'Practice' : SKILL_NAME[skill]}</small><span>+${Math.round(amt)}</span>`);
    d.dataset.skill = skill; d.dataset.t = performance.now(); d.dataset.amt = amt; if (practice) { d.dataset.pr = 1; d.title = `${SKILL_NAME[skill]} practice: worth this much on the mainland. Nothing here counts towards your levels.`; }
    box.appendChild(d); setTimeout(() => { d.remove(); this.xpCounter(skill); }, 1200);
  },

  // ----- right-click menu -----
  optHtml(o) { return `${o.label} <span style="color:${o.col || '#fff'}">${o.name || ''}</span>${o.sub || ''}`; },
  menu(x, y, opts) {
    const m = $('#ctx'); m.innerHTML = '<div class="ctxhead">Choose Option</div>';
    opts.concat([{ label: 'Cancel', fn() {} }]).forEach(o => { const d = el('div', 'ctxopt', this.optHtml(o)); d.onclick = () => { this.closeMenu(); o.fn(); }; m.appendChild(d); });
    m.hidden = false;
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(2, Math.min(x - r.width / 2, innerWidth - r.width - 2)) + 'px';
    m.style.top = Math.max(2, Math.min(y, innerHeight - r.height - 2)) + 'px';
  },
  closeMenu() { $('#ctx').hidden = true; },
  // a slot's option menu: right-click, or hold a finger on it (the tap that follows the hold is ignored)
  hold(d, opts) {
    d.oncontextmenu = e => { e.preventDefault(); this.menu(e.clientX, e.clientY, opts()); };
    let timer, shown = false;
    d.ontouchstart = e => { const t = e.touches[0]; shown = false; timer = setTimeout(() => { shown = true; this.pressed = performance.now(); this.menu(t.clientX, t.clientY, opts()); }, 450); };
    d.ontouchmove = () => clearTimeout(timer);
    d.ontouchend = () => { clearTimeout(timer); if (shown) this.pressed = performance.now(); }; // however long the hold, the tap on lifting is ignored
  },

  // ----- dialogue -----
  talk(name, lines, done) { this.closeModal(); this.dlg = { name, lines, i: 0, done }; this.showLine(); },
  // a conversation with answers to pick: the lines are spoken as usual, and the last one shows the choices
  // (choices: [label, fn] pairs; picking one closes the box and runs it). See talkTree in game.js for whole trees.
  ask(name, lines, choices) { this.closeModal(); this.dlg = { name, lines, i: 0, choices }; this.showLine(); },
  // each line is spoken out letter by letter (the speaker's mouth follows the letters), pausing at commas and full
  // stops; a click while it is still being spoken shows the rest at once, the next click moves on
  showLine() {
    const d = this.dlg, box = $('#dialog'); box.hidden = false; d.at = performance.now();
    d.full = String(d.lines[d.i]); d.shown = 0; const line = d.i;
    const last = d.i === d.lines.length - 1, pick = last && d.choices;
    box.innerHTML = `<b>${d.name}</b><p></p>` + (pick ? '<div class="choices"><u>Select an option</u></div>' : `<i>${!last ? 'Tap here to continue' : 'Tap here to finish'} <em>${d.i + 1} / ${d.lines.length}</em></i>`);
    if (pick) { const c = box.querySelector('.choices');
      d.choices.forEach(([label, fn], k) => { const btn = document.createElement('button'); btn.textContent = label; btn.dataset.k = k + 1;
        btn.onclick = e => { e.stopPropagation(); if (this.dlg !== d) return; this.dlg = null; box.hidden = true; Sfx.play('blip'); fn(); }; c.appendChild(btn); }); }
    const p = box.querySelector('p'), plain = !/[<&]/.test(d.full);
    if (!plain) { d.shown = d.full.length; p.innerHTML = d.full; return; }
    // when each letter comes out (by the clock, so it keeps pace even if the page is slowed)
    let t = 0; d.times = [...d.full].map(c => { const at = t; t += /[.!?]/.test(c) ? 300 : /[,;:]/.test(c) ? 160 : 30; return at; });
    const iv = setInterval(() => {
      if (this.dlg !== d || d.i !== line) { clearInterval(iv); return; }
      this.speaking(); p.textContent = d.full.slice(0, d.shown);
      if (d.shown >= d.full.length) clearInterval(iv);
    }, 25);
  },
  // the letter being spoken right now, or null when the line is all out
  speaking() {
    const d = this.dlg; if (!d || d.full == null) return null;
    if (d.times && d.shown < d.full.length) { const el = performance.now() - d.at; while (d.shown < d.full.length && d.times[d.shown] <= el) d.shown++; }
    return d.shown < d.full.length ? d.full[d.shown - 1] || ' ' : null;
  },
  nextLine() {
    const d = this.dlg; if (!d) return;
    if (d.full != null && d.shown < d.full.length) { d.shown = d.full.length; const p = $('#dialog p'); if (p) p.textContent = d.full; return; }
    if (d.choices && d.i === d.lines.length - 1) return; // (waits for an answer to be picked)
    if (++d.i < d.lines.length) { this.showLine(); return; }
    this.dlg = null; $('#dialog').hidden = true; if (d.done) d.done();
  },

  // ----- windows -----
  closeModal() { this.mode = null; $('#modal').hidden = true; if (this.dlg) { this.dlg = null; $('#dialog').hidden = true; } this.dirty = true; },
  open(mode) { if (this.dlg) { this.dlg = null; $('#dialog').hidden = true; } this.mode = mode; this.tab = 'inv'; $('#modal').hidden = false; this.dirty = true; if (mode === 'bank' || mode === 'shop') this.setPanel(true, true); },
  openBank() { this.open('bank'); },
  openShop(id) { this.shop = SHOPS[id]; if (this.qty > 10) this.qty = 1; this.open('shop'); },
  openMake(o) { this.station = o; this.open('make'); },
  qtyBar(list) {
    const bar = el('div', 'qtybar', '<span>Amount:</span>');
    list.forEach(q => { const b = el('button', this.qty === q ? 'on' : '', q > 1e6 ? 'All' : q); b.onclick = () => { this.qty = q; this.dirty = true; }; bar.appendChild(b); });
    return bar;
  },
  // ----- the bank: tabs, search, Withdraw-X, placeholders -----
  // Each bank entry may carry t, the number of its tab (none: only in All). Hold an item for Move to tab, or New tab.
  // A tab with nothing in it goes away by itself, and the ones after it close up. With placeholders on, taking all of
  // something out leaves a faded slot that keeps its place; the next ones you deposit go back there.
  bankTabs() { return [...new Set(P.bank.map(b => b.t).filter(Boolean))].sort((a, b) => a - b); },
  bankTidy() { const ts = this.bankTabs(); P.bank.forEach(b => { if (b.t) b.t = ts.indexOf(b.t) + 1; }); if (this.bankTab > ts.length) this.bankTab = 0; },
  renderBank(body) {
    this.bankTidy();
    const tabs = this.bankTabs(), cur = this.bankTab || 0, q = (this.bankFind || '').trim().toLowerCase();
    // the tab row: All, then each tab shown by its first item
    const row = el('div', 'banktabs');
    const tb = (n, html, title) => { const b = el('button', 'btab' + (cur === n && !q ? ' on' : ''), html); b.title = title; b.onclick = () => { this.bankTab = n; this.bankFind = ''; this.dirty = true; }; row.appendChild(b); return b; };
    tb(0, '<b>All</b>', 'Everything in the bank');
    for (const t of tabs) {
      const first = P.bank.find(b => b.t === t), b = tb(t, img(ITEMS[first.id].icon), `Tab ${t}`);
      this.hold(b, () => [{ label: 'Empty tab', name: `Tab ${t}`, col: '#ffa94a', sub: ' (its items go back to All)', fn: () => { P.bank.forEach(e => { if (e.t === t) delete e.t; }); this.dirty = true; } }]);
    }
    const find = el('button', 'btab find' + (this.bankSearching || q ? ' on' : ''), '<i></i>'); find.title = 'Search the bank';
    find.onclick = () => { this.bankSearching = !this.bankSearching; if (!this.bankSearching) this.bankFind = ''; this.dirty = true; };
    row.appendChild(find); body.appendChild(row);
    if (this.bankSearching || q) {
      const inp = el('input', 'banksearch'); inp.type = 'search'; inp.placeholder = 'Search the bank...'; inp.value = this.bankFind || '';
      inp.oninput = () => { this.bankFind = inp.value; const pos = inp.selectionStart; this.renderModal(); const n = document.querySelector('.banksearch'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
      body.appendChild(inp); if (!q) setTimeout(() => inp.focus(), 0);
    }
    // amounts: 1, 5, 10, X (an amount you type in) and All
    const bar = el('div', 'qtybar', '<span>Amount:</span>'), X = this.bankX || 0;
    for (const k of [1, 5, 10, 'x', 1e9]) {
      const on = k === 'x' ? this.qty === X && X && ![1, 5, 10].includes(X) : this.qty === k;
      const b = el('button', on ? 'on' : '', k === 'x' ? (X && ![1, 5, 10].includes(X) ? fmt(X) : 'X') : k > 1e6 ? 'All' : k);
      b.onclick = () => { if (k === 'x') { this.askX = !this.askX; } else { this.qty = k; this.askX = false; } this.dirty = true; };
      bar.appendChild(b);
    }
    const askX = () => {
    if (this.askX) {
      const f = el('div', 'askx'), inp = el('input'), ok = el('button', 'on', 'Set');
      inp.type = 'number'; inp.min = 1; inp.inputMode = 'numeric'; inp.placeholder = 'How many?'; if (X) inp.value = X;
      const set = () => { const n = Math.floor(+inp.value); if (n > 0) { this.bankX = this.qty = n; } this.askX = false; this.dirty = true; };
      ok.onclick = set; inp.onkeydown = e => { if (e.key === 'Enter') set(); };
      f.append(inp, ok); body.appendChild(f); setTimeout(() => inp.focus(), 0);
    }
    };
    // the items: in a tab only that tab's; searching looks through everything
    const grid = el('div', 'grid bank'); let shown = 0;
    P.bank.forEach((b, i) => {
      const it = ITEMS[b.id]; if (!it) return;
      if (q ? !it.name.toLowerCase().includes(q) : cur && b.t !== cur) return;
      shown++;
      const s = this.slot(it.icon, b.n, it.name + (b.n ? '' : ' (placeholder)')), nm = { name: it.name, col: '#ffa94a' };
      if (!b.n) { s.classList.add('ph'); if (b.n === 0) s.appendChild(el('span', 'n', '0')); }
      s.onclick = () => { if (performance.now() - this.pressed < 700) return; if (!b.n) { msg(`You have no ${it.name.toLowerCase()} in the bank. The empty slot keeps its place.`, 'dim'); return; } withdraw(i, this.qty); };
      this.hold(s, () => {
        const o = [];
        if (b.n) {
          o.push(...[1, 5, 10].map(k => ({ label: 'Withdraw-' + k, ...nm, fn: () => withdraw(i, k) })));
          if (X && ![1, 5, 10].includes(X)) o.push({ label: 'Withdraw-' + fmt(X), ...nm, fn: () => withdraw(i, X) });
          o.push({ label: 'Withdraw-X', ...nm, fn: () => { this.askX = true; this.dirty = true; } });
          o.push({ label: 'Withdraw-All', ...nm, fn: () => withdraw(i, 1e9) });
          if (b.n > 1) o.push({ label: 'Withdraw-All-but-1', ...nm, fn: () => withdraw(i, b.n - 1) });
        } else o.push({ label: 'Release', ...nm, sub: ' (remove the placeholder)', fn: () => { P.bank.splice(i, 1); this.dirty = true; } });
        for (const t of tabs) if (b.t !== t) o.push({ label: `Move to tab ${t}`, ...nm, fn: () => { b.t = t; this.dirty = true; } });
        if (tabs.length < 8) o.push({ label: 'Move to a new tab', ...nm, fn: () => { b.t = tabs.length + 1; this.bankTab = b.t; this.dirty = true; } });
        if (b.t) o.push({ label: 'Take out of its tab', ...nm, fn: () => { delete b.t; this.dirty = true; } });
        o.push({ label: 'Examine', ...nm, fn: () => msg(itemDesc(it)) });
        return o;
      });
      grid.appendChild(s);
    });
    if (!shown) grid.appendChild(el('div', 'hint', q ? 'Nothing in the bank by that name.' : 'Your bank is empty.'));
    body.appendChild(grid);
    askX();
    // the old bank's bottom bar: placeholders, the amount stones, and the two deposit stones
    const foot = el('div', 'bankfoot');
    const ph = el('button', 'bf' + (P.flags.bankPh ? ' on' : ''), '<i class="phi"></i>'); ph.title = 'Placeholders: ' + (P.flags.bankPh ? 'on' : 'off') + '. An emptied slot keeps its place.';
    ph.onclick = () => { P.flags.bankPh = !P.flags.bankPh; if (!P.flags.bankPh) P.bank = P.bank.filter(b => b.n > 0); msg('Placeholders are now ' + (P.flags.bankPh ? 'on' : 'off') + '.', 'dim'); this.dirty = true; };
    const all = el('button', 'bf', img(['ui_bag'])); all.title = 'Deposit inventory'; all.onclick = () => depositAll();
    const worn = el('button', 'bf', img(['helm', '#8b8f99'])); worn.title = 'Deposit worn items'; worn.onclick = () => depositWorn();
    foot.append(ph, bar, all, worn); body.appendChild(foot);
    body.appendChild(el('div', 'bankhint', 'Tap an item to take it out, or one in your bag to put it in. Hold for more.'));
  },
  slot(spec, n, title) { const d = el('div', 'slot', spec ? img(spec) + (n > 1 ? `<span class="n">${fmt(n)}</span>` : '') : ''); if (title) d.title = title; return d; },
  renderModal() {
    const m = $('#modal'); if (!this.mode) return;
    m.innerHTML = ''; m.classList.remove('makebar', 'makegrid');
    const head = el('div', 'mhead'), x = el('button', 'x', '✕'); x.onclick = () => this.closeModal();
    const body = el('div', 'mbody');
    if (this.mode === 'bank') {
      head.innerHTML = '<b>Bank of Emberhollow</b>';
      this.renderBank(body);
    } else if (this.mode === 'guide') {
      this.renderGuide(head, body);
    } else if (this.mode === 'handbook') {
      head.innerHTML = "<b>Adventurer's Handbook</b>";
      for (const [h, lines] of HANDBOOK) { body.appendChild(el('div', 'sub', h)); const ul = el('ul', 'hb'); for (const l of lines) ul.appendChild(el('li', '', l)); body.appendChild(ul); }
    } else if (this.mode === 'shop') {
      head.innerHTML = `<b>${this.shop.name}</b>`;
      body.appendChild(this.qtyBar([1, 5, 10]));
      const grid = el('div', 'grid shop');
      this.shop.stock.forEach(id => { const it = ITEMS[id], s = this.slot(it.icon, 1, it.name); s.appendChild(el('span', 'price', it.value)); s.onclick = () => { if (performance.now() - this.pressed < 700) return; buy(id, this.qty); };
        const nm = { name: it.name, col: '#ffa94a' };
        this.hold(s, () => [1, 5, 10].map(k => ({ label: 'Buy ' + k, ...nm, sub: ` (${it.value} coins each)`, fn: () => buy(id, k) })).concat([{ label: 'Examine', ...nm, fn: () => msg(itemDesc(it)) }]));
        grid.appendChild(s); });
      body.appendChild(grid);
      body.appendChild(el('div', 'hint', `You have <b>${invCount('coins').toLocaleString()}</b> coins. Tap an item to buy it. Tap an item in your bag to sell it.`));
    } else if (this.mode === 'make') {
      const o = this.station, verb = objVerb(o);
      head.innerHTML = `<b>${o.title || verb + ' - what would you like to make?'}</b>`;
      let list = RECIPES.filter(r => r.station === stationOf(o) && !(o.t === 'fire' && r.kitchen) && (typeof makeShown !== 'function' || makeShown(r))).map(r => ({ r, ok: canMake(r), have: r.in.some(([id]) => invCount(id) > 0) }));
      // tabs by kind of thing (weapons, armour, tools...), shown when a bench makes more than one kind
      if (typeof makeTab === 'function') {
        const kinds = MAKE_TABS.filter(t => list.some(e => makeTab(e.r) === t));
        if (kinds.length > 1) {
          const key = stationOf(o); this.makeTabs = this.makeTabs || {};
          if (!kinds.includes(this.makeTabs[key])) this.makeTabs[key] = (kinds.find(t => list.some(e => e.ok && makeTab(e.r) === t))) || kinds[0];
          const bar = el('div', 'maketabs');
          for (const t of kinds) { const b = el('button', t === this.makeTabs[key] ? 'on' : '', t); b.onclick = () => { this.makeTabs[key] = t; this.dirty = true; this.renderModal(); }; bar.appendChild(b); }
          body.appendChild(bar); list = list.filter(e => makeTab(e.r) === this.makeTabs[key]);
        }
      }
      // the old games' make menus: a few things to make sit in the chat box ("What would you like to make?" with the
      // amount buttons top right, remembered); a bench with many sits in a window of item cells, each with what it needs
      list.sort((a, b) => a.r.lvl - b.r.lvl);
      const small = list.length <= 6 && !body.querySelector('.maketabs');
      m.classList.add(small ? 'makebar' : 'makegrid');
      if (this.makeQ == null) { this.makeQ = +localStorage.getItem('emberhollow-makeq') || 1e9; }
      const qbar = el('div', 'makeq');
      if (list.some(e => !e.r.run)) [1, 5, 10, 1e9].forEach(q => { const b = el('button', this.makeQ === q ? 'on' : '', q > 1e6 ? 'All' : q); b.onclick = () => { this.makeQ = q; try { localStorage.setItem('emberhollow-makeq', q); } catch (e) { } this.renderModal(); }; qbar.appendChild(b); });
      if (small) { head.innerHTML = `<b>What would you like to make?</b>`; head.appendChild(qbar); }
      else body.insertBefore(qbar, body.firstChild);
      const cells = el('div', small ? 'makerow' : 'makecells');
      list.forEach(({ r, ok }) => {
        const it = ITEMS[r.out[0]], low = lvl(r.skill) < r.lvl;
        const needs = r.needsText ? r.needsText() : r.in.map(([id, n]) => `<span class="${invCount(id) >= n ? 'ok' : 'no'}">${n}× ${ITEMS[id].name}</span>`).join(', ') + (r.tool ? `, <span class="${invCount(r.tool) ? 'ok' : 'no'}">${ITEMS[r.tool].name}</span>` : '') + (needsKnife(r) ? `, <span class="${invCount('knife') ? 'ok' : 'no'}">Knife</span>` : '');
        const many = r.run ? '' : r.out[1] > 1 ? ` ×${r.out[1]}` : '';
        const c = el('button', 'mk' + (ok ? '' : ' off') + (low ? ' low' : ''), small
          ? `${img(it.icon)}<b>${it.name}${many}</b>`
          : `${img(it.icon)}<div><b>${it.name}${many}</b><small><span class="${low ? 'no' : 'ok'}">Level ${r.lvl}</span> · ${needs}</small></div>`);
        c.title = `${it.name}: ${SKILL_NAME[r.skill] || 'Level'} ${r.lvl}. Needs ${needs.replace(/<[^>]+>/g, '')}`;
        const go = q => { if (performance.now() - this.pressed < 700) return; startMake(r, r.run ? 1 : q, o); };
        c.onclick = () => go(this.makeQ);
        const nm = { name: it.name, col: '#ffa94a' };
        this.hold(c, () => (r.run ? [{ label: r.btn || 'Make', ...nm, fn: () => startMake(r, 1, o) }] : [1, 5, 10, 1e9].map(q => ({ label: q > 1e6 ? 'Make-All' : 'Make-' + q, ...nm, fn: () => startMake(r, q, o) })))
          .concat([{ label: 'Needs', ...nm, sub: ': ' + needs.replace(/<[^>]+>/g, ''), fn: () => msg(`${it.name} needs ${needs.replace(/<[^>]+>/g, '')} (${SKILL_NAME[r.skill] || 'level'} ${r.lvl}).`) }]));
        cells.appendChild(c);
      });
      body.appendChild(cells);
      if (small) body.appendChild(el('div', 'makehint', 'Tap what to make. Hold it to see what it needs.'));
    }
    head.appendChild(x); m.appendChild(head); m.appendChild(body);
  },

  // the yellow circle by the health one: run energy. Kept up to date every frame (main.js), without redrawing the panel
  runOrb() {
    this.prayOrb(); const r = $('#runorb'); if (!r || !P) return;
    const en = Math.floor(P.energy != null ? P.energy : 100), on = !!((P.runPath || G.sprint || P.flags.runOn) && P.energy >= 1);
    if (r._en === en && r._on === on) return; r._en = en; r._on = on;
    r.textContent = en; r.style.setProperty('--e', en + '%'); r.classList.toggle('on', on);
  },
  // the prayer pill beside it: points left, and while a prayer is on it glows in that prayer's colour
  prayOrb() {
    const o = $('#prayorb'); if (!o || !P) return;
    const pm = lvl('prayer'), pp = Math.ceil(P.pp), ids = P.prayers || [], col = ids.length ? PRAYER_COL[PRAYER_BY[ids[ids.length - 1]].stat] : '';
    if (o._pp === pp && o._col === col && o._pm === pm) return; o._pp = pp; o._col = col; o._pm = pm;
    if (!o.onclick) o.onclick = () => { this.tab = 'pray'; if (document.body.classList.contains('closed')) this.setPanel(true); this.dirty = true; };
    o.textContent = pp; o.style.setProperty('--e', Math.max(0, Math.min(100, 100 * P.pp / pm)) + '%');
    o.classList.toggle('on', !!col); if (col) o.style.setProperty('--pc', col);
    o.title = ids.length ? `Praying: ${ids.map(id => PRAYER_BY[id].name).join(', ')}. ${pp} of ${pm} points left.` : `Prayer points: ${pp} of ${pm}. Tap for the Prayer tab.`;
  },
  // ----- side panel -----
  refresh() {
    this.dirty = false;
    const hp = P.hp, mh = maxHp();
    const pp = Math.ceil(P.pp), pm = lvl('prayer');
    { const o = $('#orb'); o.textContent = hp; o.style.setProperty('--e', Math.max(0, Math.min(100, 100 * hp / mh)) + '%'); o.classList.toggle('low', hp <= mh * .3); }
    this.runOrb(); this.xpCounter();
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
    const p = $('#panel'), top = p.scrollTop; p.innerHTML = '';
    this['tab_' + this.tab](p);
    p.scrollTop = top;
    this.renderModal();
  },
  tab_inv(p) {
    const grid = el('div', 'grid inv');
    P.inv.forEach((s, i) => {
      const d = this.slot(s && ITEMS[s.id].icon, s ? s.n : 0, s && ITEMS[s.id].name);
      if (s) {
        d.onclick = () => { if (performance.now() - this.pressed < 700) return; if (this.castItem && !this.mode) { castOnItem(i); return; } const o = invOptions(i); if (o.length) o[0].fn(); };
        this.hold(d, () => invOptions(i));
      }
      grid.appendChild(d);
    });
    p.appendChild(grid);
    if (this.castItem && !this.mode) { const ct = TRANS_BY[this.castItem], cs = !ct && SPELL_BY[this.castItem]; const c = el('div', 'hint cast', ct ? `<b>${ct.name}:</b> tap an item to turn it into coins. <u>Cancel</u>` : `<b>${cs.name}:</b> tap ${cs.kind === 'enchant' ? 'a piece of ' + cs.effect.gem + ' jewellery' : cs.id === 'forgeheart' ? 'an ore' : 'a glass orb'} in your bag. <u>Cancel</u>`); c.onclick = () => { this.castItem = null; this.dirty = true; }; p.appendChild(c); }
    p.appendChild(el('div', 'hint', this.mode === 'bank' ? 'Tap an item to deposit it.' : this.mode === 'shop' ? 'Tap an item to sell it.' : `${INV_SIZE - invFree()} / ${INV_SIZE} slots used. Hold your finger on an item for more options.`));
  },
  // ----- Skills: the old three-column stone grid, each cell the skill's icon and "level / level", total level last.
  // Tap a skill for its guide: xp, what it is for, and every unlock from 1 to 99 -----
  tab_skills(p) {
    const grid = el('div', 'skgrid');
    SKILLS.forEach(s => {
      const L = baseLvl(s.id), bL = boosted(s.id), xa = XP_TABLE[L], xb = XP_TABLE[L + 1], pc = L >= 99 ? 100 : Math.max(0, Math.min(100, 100 * (P.xp[s.id] - xa) / (xb - xa)));
      const d = el('button', 'skc' + (L >= 99 ? ' max' : ''), `${img(SKILL_ICON[s.id])}<span><b${bL > L ? ' class="up"' : bL < L ? ' class="down"' : ''}>${bL}</b><b>${L}</b></span><i style="width:${pc}%"></i>`);
      d.title = `${s.name}: ${Math.floor(P.xp[s.id]).toLocaleString()} xp`;
      d.setAttribute('aria-label', `${s.name} level ${L}`);
      d.onclick = () => { this.selSkill = s.id; this.openGuide(s.id); }; grid.appendChild(d);
    });
    grid.appendChild(el('div', 'skc total', `<small>Total level:</small><b>${totalLevel()}</b>`));
    p.appendChild(grid);
  },
  openGuide(s) { this.guide = s; this.mode = 'guide'; $('#modal').hidden = false; this.dirty = true; Sfx.play('blip'); },
  // a skill's guide window: the old games' list of levels down the left, the icon, and what opens there
  renderGuide(head, body) {
    const s = this.guide, L = baseLvl(s), xp = Math.floor(P.xp[s]), a = XP_TABLE[L], b = XP_TABLE[L + 1], pct = L >= 99 ? 100 : 100 * (xp - a) / (b - a);
    head.innerHTML = `${img(SKILL_ICON[s])}<b>${SKILL_NAME[s]}</b>`; head.classList.add('ghead');
    body.appendChild(el('div', 'gxp', `<b>Level ${L}</b><div class="bar"><div style="width:${pct}%"></div></div><small>${xp.toLocaleString()} xp${L < 99 ? ` · ${(b - xp).toLocaleString()} to level ${L + 1}` : ' · Maximum level!'}</small>`));
    body.appendChild(el('p', 'gtip', this.skillTips(s).replace(/ ?(Next unlock at level \d+: [^.]*\.|You have unlocked everything\.)/, '')));
    const list = skillUnlocks(s);
    if (!list.length) { body.appendChild(el('div', 'hint', 'This skill has no unlocks: every level makes you a little better at it.')); return; }
    const box = el('div', 'glist');
    list.forEach(([lv, name, icon]) => box.appendChild(el('div', 'gl' + (L >= lv ? ' got' : ''), `<em>${lv}</em>${img(icon || SKILL_ICON[s])}<span>${name[0].toUpperCase() + name.slice(1)}</span>`)));
    body.appendChild(box);
  },
  // each skill's tip text names its next unlock from a list; while skillUnlocks() is asking, that list is kept
  nx(L) {
    return list => {
      if (this._cap) this._cap.push(...list);
      const n = list.filter(x => x[0] > L).sort((a, b) => a[0] - b[0])[0];
      return n ? `Next unlock at level ${n[0]}: ${n[1]}.` : 'You have unlocked everything.';
    };
  },
  skillTips(s) {
    const L = lvl(s), nx = UI.nx(L);
    const rec = st => RECIPES.filter(r => r.skill === s && (Array.isArray(st) ? st : [st]).includes(r.station)).map(r => [r.lvl, ITEMS[r.out[0]].name]);
    switch (s) {
      case 'woodcutting': return 'Chop trees for logs. Better axes chop faster. ' + nx(Object.values(TREES).map(t => [t.lvl, t.name]));
      case 'mining': return 'Mine rocks for ore. Better pickaxes mine faster. ' + nx(Object.values(ROCKS).filter(t => !t.locked).map(t => [t.lvl, t.name]));
      case 'fishing': return 'Catch fish at fishing spots with the right tool. ' + nx(Object.values(FISHING).flatMap(f => f.fish.map(x => [x[1], ITEMS[x[0]].name.replace('Raw ', '')])));
      case 'cooking': return 'Cook raw food on a range. Higher levels burn less. ' + nx(rec('range'));
      case 'smithing': return 'Smelt ore at a furnace, then smith bars at an anvil. ' + nx(rec(['furnace', 'anvil']));
      case 'leatherworking': return 'Stitch leather and fur into armour and hats at a leatherworking bench. ' + nx(rec('leatherbench'));
      case 'attack': return 'Makes your hits land more often and lets you wield better weapons. ' + nx(TIERS.map(t => [t.lvl, t.name + ' weapons']));
      case 'strength': return 'Raises the most damage you can deal in one hit.';
      case 'defence': return 'Makes enemies miss more often and lets you wear better armour. ' + nx(TIERS.map(t => [t.lvl, t.name + ' armour']));
      case 'hitpoints': return 'Your maximum health. It rises as you deal damage in combat.';
      case 'ranged': return 'Fight from a distance: a bow with arrows, a crossbow with bolts, or thrown darts, javelins and knives. Wield the weapon, then put its ammunition in your ammo slot (thrown weapons are their own ammo). Most of it can be picked up again. ' + nx(BOWS.map(b => [b[5], b[2] + 'bows']).filter(b => b[0] > 1));
      case 'prayer': return 'Bury bones for xp, or offer them at the chapel altar for double. Turn prayers on in the Prayer tab: they use prayer points, which you recharge by praying at an altar. Transmutes on the Prayer tab turn items into coins for a few points (Lesser 45% of the value, Greater 60%). ' + nx([...PRAYERS, ...TRANSMUTES].map(p => [p.lvl, p.name]).sort((a, b) => a[0] - b[0]));
      case 'firemaking': return 'Tap logs in your bag and pick Light to make a fire on open ground (you need a tinderbox). You can cook on fires you light. ' + nx(Object.entries(FIRE_LOGS).map(([id, f]) => [f[0], ITEMS[id].name]));
      case 'fletching': return 'Tap logs in your bag and pick Fletch to carve arrow shafts, bows, crossbow stocks and javelin shafts with a knife. Add feathers to shafts, then tips smithed at an anvil, to make arrows, bolts, darts and javelins. ' + nx(rec('fletch'));
      case 'foraging': return 'Pick what grows wild: berries, mushrooms, herbs, nuts and flowers. Plants are picked clean and grow back, and now and then a seed comes away for planting. ' + nx(Object.values(FORAGE).map(f => [f.lvl, f.name]));
      case 'farming': return 'Plant seeds in garden patches with a trowel. They grow in real time, even while you are away; come back and harvest them when they are ripe. On the island everything grows ten times as fast. ' + nx(Object.values(FARM).map(f => [f.lvl, f.name.toLowerCase()]));
      case 'herblore': return 'Mix potions from a vial of water, a herb and one more ingredient, with a pestle and mortar. Tap a herb or vial in your pack and choose Mix, or use a mixing bench. Tap a potion and pick Drink to use it. ' + nx(RECIPES.filter(r => r.station === 'mix' && r.skill === s).map(r => [r.lvl, ITEMS[r.out[0]].name]));
      case 'agility': return 'Run laps of the Pondside Course, west of the chapel. Every obstacle gives xp, and a full lap in order gives a bonus. Higher Agility makes you quicker on your feet.';
      case 'magic': return 'Cast spells with runes. Pick a combat spell on the Magic tab and attacking casts it. A staff improves your aim. ' + nx(SPELLS.map(x => [x.lvl, x.name]));
      case 'thieving': return 'Steal from the market stalls in the square, or pick the pockets of villagers, farmers and guards. Get caught and you will be stunned and hurt. ' + nx([...Object.values(STALLS).map(t => [t.lvl, t.name]), ...Object.entries(POCKETS).map(([k, t]) => [t.lvl, 'pickpocketing ' + NPCS[k].name.toLowerCase() + 's'])]);
    }
    return '';
  },
  // ----- Combat: what you are holding, your combat level, and the fighting styles as four stone slabs -----
  tab_combat(p) {
    const w = P.equip.weapon && ITEMS[P.equip.weapon], bow = weaponBow();
    p.appendChild(el('div', 'cohead', `<b>${w ? w.name : 'Unarmed'}</b><small>Combat level: <em>${combatLevel()}</em></small>`));
    const STY = bow ? [['accurate', 'Accurate', 'Ranged', SKILL_ICON.ranged, 'Your arrows hit more often and a little harder. Every hit trains Ranged.'],
                       ['aggressive', 'Rapid', 'Ranged', ['arrow', '#b87a3d'], 'You shoot a beat faster, so more arrows fly. Every hit trains Ranged.'],
                       ['defensive', 'Longrange', 'Ranged, Defence', ['ui_defence'], 'You can shoot from 2 squares further away. Hits train Ranged and Defence.']]
                    : [['accurate', 'Accurate', 'Attack', ['ui_attack'], 'You hit more often. Every hit trains Attack, which lets you wield better weapons and land more hits.'],
                       ['aggressive', 'Aggressive', 'Strength', ['ui_strength'], 'Your hits can be bigger. Every hit trains Strength, which raises your biggest hit.'],
                       ['defensive', 'Defensive', 'Defence', ['ui_defence'], 'You are harder to hit. Every hit trains Defence, which lets you wear better armour and be hit less.']];
    const grid = el('div', 'costyles');
    STY.forEach(([id, name, trains, ic]) => {
      const bt = el('button', 'costyle' + (P.style === id ? ' on' : ''), `${img(ic)}<b>${name}</b><small>${trains}</small>`);
      bt.title = `${name}: trains ${trains}`; bt.onclick = () => { P.style = id; this.dirty = true; Sfx.play('blip'); }; grid.appendChild(bt);
    });
    p.appendChild(grid);
    const cur = STY.find(x => x[0] === P.style) || STY[0];
    p.appendChild(el('div', 'stylewhat', `<b>${cur[1]}</b> ${cur[4]}`));
    const sp = autoSpell();
    if (sp) { const c = el('div', 'hint cast', `Casting <b>${sp.name}</b> when you attack. <u>Stop casting</u>`); c.onclick = () => clickSpell(sp); p.appendChild(c); }
    if (Combat.on) { const b = el('button', 'wide' + (Combat.auto ? ' on' : ''), 'Auto-fight: ' + (Combat.auto ? 'On' : 'Off')); b.onclick = () => { Combat.setAuto(!Combat.auto); this.dirty = true; }; p.appendChild(b); }
  },
  // ----- Gear: a paper doll, each slot on the part of you it covers, over a picture of you in what you are wearing -----
  tab_gear(p) {
    const doll = el('div', 'doll'), fig = document.createElement('canvas');
    fig.width = 160; fig.height = 250; fig.className = 'dollfig';
    const g = fig.getContext('2d'); g.imageSmoothingEnabled = false;
    // the lines joining the slots, like stitching on a pattern
    const C = [26, 80, 134], R = [22, 72, 122, 172, 222], at = s => DOLL[s];
    g.strokeStyle = '#4a4540'; g.lineWidth = 3;
    [['head', 'feet'], ['weapon', 'shield'], ['cape', 'ammo'], ['belt', 'trinket'], ['hands', 'ring']].forEach(([a, b]) => { const [c1, r1] = at(a), [c2, r2] = at(b); g.beginPath(); g.moveTo(C[c1], R[r1]); g.lineTo(C[c2], R[r2]); g.stroke(); });
    g.globalAlpha = .45; g.drawImage(Art.human(playerLook(), 2, 0), 16, 14, 128, 200);
    doll.appendChild(fig);
    EQUIP_SLOTS.forEach(([slot, name]) => {
      const id = P.equip[slot], [c, r] = at(slot);
      const d = el('div', 'slot dslot' + (id ? '' : ' empty'), id ? img(ITEMS[id].icon) : img(DOLL_EMPTY[slot]));
      d.style.left = (C[c] - 21) + 'px'; d.style.top = (R[r] - 21) + 'px';
      if (slot === 'ammo' && id) d.appendChild(el('span', 'n', P.ammo > 99999 ? Math.floor(P.ammo / 1000) + 'k' : P.ammo));
      d.title = id ? `${name}: ${ITEMS[id].name}. Tap to take it off.` : `${name}: nothing`;
      d.onclick = () => { if (performance.now() - this.pressed < 700) return; if (id) unequip(slot); else msg(`Nothing worn on your ${name.toLowerCase()}.`, 'dim'); };
      if (id) this.hold(d, () => [{ label: 'Remove', name: ITEMS[id].name, col: '#ffa94a', fn: () => unequip(slot) }, { label: 'Examine', name: ITEMS[id].name, col: '#ffa94a', fn: () => msg(itemDesc(ITEMS[id])) }]);
      doll.appendChild(d);
    });
    p.appendChild(doll);
    // the bonuses all of it adds up to, in two columns like the old Equipment Stats
    const b = bonuses(), rows = [['Attack', b.atk], ['Strength', b.str], ['Defence', b.def], ['Ranged', b.rng], ['Arrow str', b.rstr], ['Magic', b.mag]];
    p.appendChild(el('div', 'gearstats', rows.map(([n, v]) => `<span>${n}</span><b class="${v > 0 ? 'up' : v < 0 ? 'down' : ''}">${v > 0 ? '+' : ''}${v || 0}</b>`).join('')));
  },
  // ----- Prayer: the old book of icons, five to a row; lit while on. The line under them tells you about the last one you tapped -----
  tab_pray(p) {
    const L = lvl('prayer'), ICON = { def: ['ui_defence'], str: ['ui_strength'], atk: ['ui_attack'], rng: SKILL_ICON.ranged, mend: ['ui_hitpoints'], ward: ['ui_prayer'] };
    p.appendChild(el('div', 'bookhead', `<b>Prayer</b><small>${Math.ceil(P.pp)} / ${L} points</small>`));
    const g = el('div', 'iconbook'), tier = {};
    const info = (name, lv, text, on) => { this.bookInfo = { tab: 'pray', html: `<b>${name}</b> <small>Level ${lv}</small><br>${text}` }; };
    PRAYERS.forEach(pr => {
      const locked = L < pr.lvl, on = P.prayers.includes(pr.id), t = tier[pr.stat] = (tier[pr.stat] || 0) + 1;
      const what = pr.stat === 'mend' ? 'Heals twice as fast.' : pr.stat === 'ward' ? 'Halves damage from attacks.' : pr.desc ? pr.desc + (pr.mainland ? ' <i>(Mainland only.)</i>' : '') : `+${Math.round(pr.amt * 100)}% ${PRAYER_TEXT[pr.stat]}.`;
      const bt = el('button', 'bk' + (on ? ' on' : '') + (locked || pr.mainland ? ' off' : ''), `${img(ICON[pr.stat] || ['ui_prayer'])}<i>${'•'.repeat(Math.min(3, t))}</i>`);
      bt.style.setProperty('--pc', PRAYER_COL[pr.stat] || '#f0e6c8'); bt.title = pr.name; bt.setAttribute('aria-label', pr.name);
      bt.onclick = () => { info(pr.name, pr.lvl, what); if (locked) { msg(`You need a Prayer level of ${pr.lvl} to use ${pr.name}.`); this.dirty = true; } else togglePrayer(pr.id); };
      g.appendChild(bt);
    });
    // one-off prayers: transmutes (pick one, then tap an item in your bag)
    TRANSMUTES.forEach(t => {
      const locked = L < t.lvl, on = this.castItem === t.id;
      const bt = el('button', 'bk' + (on ? ' on' : '') + (locked ? ' off' : ''), `${img(ITEMS.coins.icon)}<i>${t.id.startsWith('greater') ? '••' : '•'}</i>`);
      bt.style.setProperty('--pc', '#ffd84a'); bt.title = t.name; bt.setAttribute('aria-label', t.name);
      bt.onclick = () => { info(t.name, t.lvl, `${t.desc} Costs ${t.pp} points.`); pickTransmute(t); this.dirty = true; };
      g.appendChild(bt);
    });
    // recalls: pray yourself to a town's shrine (only the island's own places are open yet)
    (window.RECALLS || []).forEach(r => {
      const locked = L < r.lvl, open = recallOpen(r);
      const bt = el('button', 'bk' + (locked || !open ? ' off' : ''), `${img(['ui_prayer'])}<i>&#8962;</i>`);
      bt.style.setProperty('--pc', '#f0e6c8'); bt.title = r.name; bt.setAttribute('aria-label', r.name);
      bt.onclick = () => { info(r.name, r.lvl, `Carries you to ${r.to}.${r.needs ? ' Needs ' + r.needs + '.' : ''} Costs ${r.pp} points.${open ? '' : ' <i>(Mainland only.)</i>'}`); castRecall(r); this.dirty = true; };
      g.appendChild(bt);
    });
    p.appendChild(g);
    const bi = this.bookInfo && this.bookInfo.tab === 'pray' ? this.bookInfo.html : 'Tap a prayer to turn it on or off. They drain points while on; pray at an altar to recharge. Bury bones to train Prayer.';
    p.appendChild(el('div', 'bookinfo', bi));
  },
  // ----- Magic: the spellbook as a grid of rune-marked icons, the chosen attack spell lit -----
  tab_magic(p) {
    const L = lvl('magic');
    p.appendChild(el('div', 'bookhead', `<b>Spellbook</b><small>Magic level ${L}</small>`));
    const g = el('div', 'iconbook');
    SPELLS.forEach(sp => {
      const locked = L < sp.lvl, on = P.spell === sp.id || this.castItem === sp.id, el0 = (sp.runes.find(([id]) => !/^(spirit|storm)_rune$/.test(id)) || sp.runes[0] || [])[0];
      const ok = !locked && sp.runes.every(([id, n]) => id === staffRune() || invCount(id) >= n);
      const bt = el('button', 'bk spellbk' + (on ? ' on' : '') + (locked ? ' off' : ok ? '' : ' norunes') + (/bolt/.test(sp.id) ? ' big' : ''), `${img(el0 ? ITEMS[el0].icon : ['ui_magic'])}`);
      bt.style.setProperty('--pc', sp.col || '#c494e6'); bt.title = sp.name; bt.setAttribute('aria-label', sp.name);
      bt.onclick = () => {
        const runes = sp.runes.map(([id, n]) => { const free = id === staffRune(), has = free || invCount(id) >= n; return `<span class="rn${has ? '' : ' no'}">${img(ITEMS[id].icon)}${free ? '∞' : n}</span>`; }).join('');
        this.bookInfo = { tab: 'magic', html: `<b>${sp.name}</b> <small>Level ${sp.lvl}${sp.max != null ? ' · max hit ' + sp.max : sp.kind ? ' · ' + sp.kind : ''}</small><div class="runes">${runes}</div>${sp.max == null && sp.desc ? sp.desc : ''}` };
        clickSpell(sp); this.dirty = true;
      };
      g.appendChild(bt);
    });
    p.appendChild(g);
    const bi = this.bookInfo && this.bookInfo.tab === 'magic' ? this.bookInfo.html : 'Tap a combat spell to fight with it, and tap it again to stop. Runes are sold by Magus Ilse at the Practice Yard.';
    p.appendChild(el('div', 'bookinfo', bi));
  },
  tab_quests(p) {
    // every quest sits in a group that folds open and shut; inside, the ones still to do come first, then the finished ones.
    // Which groups are open is remembered on this phone. A quest's group is its kind: tut, main or side (side if it has none)
    if (!this.qOpen) { try { this.qOpen = JSON.parse(localStorage.getItem('emberhollow-qopen')); } catch (e) { } if (!this.qOpen) this.qOpen = { tut: true }; }
    const lessonRow = ([sk, who, where, what]) => {
      const st = P.lessons[sk] || 0, d = el('div', 'lesson l' + st, `${img(SKILL_ICON[sk])}<div><b>${SKILL_NAME[sk]}</b> <small>${st === 2 ? 'Done' : st ? 'In progress' : ''}</small><br><span>${st === 1 ? what : `${NPCS[who].name} · ${where}`}</span></div>`);
      d.title = `${NPCS[who].name}, ${where}. ${what}`; return d;
    };
    const questRow = q => {
      const st = P.quests[q.id] || 0, cls = st === 0 ? 'q0' : st >= q.done ? 'q2' : 'q1';
      const d = el('div', 'quest ' + cls + (this.qSel === q.id ? ' sel' : ''), `<b>${q.name}</b><small>${st === 0 ? 'Not started' : st >= q.done ? 'Complete' : 'In progress'}</small><p>${q.text[st]}</p>`);
      d.onclick = () => { this.qSel = this.qSel === q.id ? null : q.id; this.dirty = true; Sfx.play('blip'); };
      return d;
    };
    // its giver is not in this world (yet): nothing to start, so it is not listed
    const shown = QUESTS.filter(q => !(q.giver && !P.quests[q.id] && !G.npcs.some(n => n.type === q.giver)));
    const qst = q => P.quests[q.id] || 0;
    const groups = [
      { id: 'lessons', name: 'Island lessons', list: LESSONS, row: lessonRow, done: l => P.lessons[l[0]] === 2, going: l => P.lessons[l[0]] === 1, box: 'lessons' },
      { id: 'tut', name: 'Tutorial quests', list: shown.filter(q => q.kind === 'tut') },
      { id: 'main', name: 'Main quests', list: shown.filter(q => q.kind === 'main'), none: 'No main quests yet. They begin on the mainland.' },
      { id: 'side', name: 'Side quests', list: shown.filter(q => !q.kind || q.kind === 'side'), none: 'No side quests found yet.' },
      { id: 'ongoing', ongoing: true },
    ];
    for (const g of groups) {
      if (g.ongoing) {
        const rows = ONGOING.map(f => f()).filter(Boolean), open = !!this.qOpen.ongoing;
        const head = el('button', 'qgroup' + (open ? ' open' : '') + (rows.some(r => r.on) ? ' busy' : ''), `<i></i><b>Ongoing tasks</b><small>${rows.length}</small>`);
        head.setAttribute('aria-expanded', open);
        head.onclick = () => { this.qOpen.ongoing = !open; try { localStorage.setItem('emberhollow-qopen', JSON.stringify(this.qOpen)); } catch (e) { } this.dirty = true; };
        p.appendChild(head);
        if (!open) continue;
        const body = el('div', 'qbody'), box = el('div', 'qlist ongo');
        if (!rows.length) body.appendChild(el('div', 'hint', 'Nothing yet. Long jobs, like a slayer task or a collection, show up here.'));
        rows.forEach(r => box.appendChild(el('div', 'quest ' + (r.on ? 'q1' : 'q0'), `<b>${r.title}</b><small>${r.small}</small><p>${r.text}</p>`)));
        body.appendChild(box); p.appendChild(body); continue;
      }
      const isDone = g.done || (q => qst(q) >= q.done), going = g.going || (q => qst(q) > 0 && qst(q) < q.done), row = g.row || questRow;
      const fin = g.list.filter(isDone), todo = g.list.filter(x => !isDone(x)).sort((a, b) => going(b) - going(a)), open = !!this.qOpen[g.id];
      const head = el('button', 'qgroup' + (open ? ' open' : '') + (todo.some(going) ? ' busy' : ''), `<i></i><b>${g.name}</b><small>${fin.length} / ${g.list.length}</small>`);
      head.setAttribute('aria-expanded', open);
      head.onclick = () => { this.qOpen[g.id] = !open; try { localStorage.setItem('emberhollow-qopen', JSON.stringify(this.qOpen)); } catch (e) { } this.dirty = true; };
      p.appendChild(head);
      if (!open) continue;
      const body = el('div', 'qbody');
      if (!g.list.length) body.appendChild(el('div', 'hint', g.none || 'None yet.'));
      for (const [label, list] of [['To do', todo], ['Completed', fin]]) {
        if (!list.length) continue;
        body.appendChild(el('div', 'qsplit', `${label} <small>${list.length}</small>`));
        const box = el('div', g.box || 'qlist'); list.forEach(x => box.appendChild(row(x))); body.appendChild(box);
      }
      p.appendChild(body);
    }
    p.appendChild(el('div', 'hint', 'Tip: a tap does the first action. Hold your finger on anything to see every option.'));
  },
  tab_opts(p) {
    const btn = (label, fn) => { const b = el('button', 'wide', label); b.onclick = fn; p.appendChild(b); return b; };
    btn("Adventurer's Handbook", () => this.open('handbook'));
    // a volume slider under each sound button. The panel is not redrawn while a finger is on a slider, so the drag is not cut off
    const slider = (get, set, test) => {
      const row = el('div', 'vol'), r = el('input'), pc = el('b', '', Math.round(get() * 100) + '%');
      r.type = 'range'; r.min = 0; r.max = 100; r.step = 5; r.value = Math.round(get() * 100); r.setAttribute('aria-label', 'Volume');
      const end = () => { if (!this.sliding) return; this.sliding = false; removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
      r.addEventListener('pointerdown', () => { this.sliding = true; addEventListener('pointerup', end); addEventListener('pointercancel', end); });
      r.oninput = () => { set(r.value / 100); pc.textContent = r.value + '%'; };
      r.onchange = () => { end(); if (test) test(); };
      row.append(el('span', '', 'Volume'), r, pc); p.appendChild(row);
    };
    btn('Sound effects: ' + (Sfx.on ? 'On' : 'Off'), () => { Sfx.on = !Sfx.on; this.dirty = true; Save.save(); });
    if (Sfx.on) slider(() => Sfx.vol, v => Sfx.setVol(v), () => Sfx.play('fish'));
    btn('Music: ' + (Music.on ? 'On' : 'Off'), () => { Music.on = !Music.on; if (Music.on) Music.start(); this.dirty = true; Save.save(); });
    if (Music.on) slider(() => Music.vol, v => { Music.vol = v; });
    btn('Screen: ' + (screenPref() === 'portrait' ? 'Portrait' : 'Landscape'), () => setScreen(screenPref() === 'portrait' ? 'landscape' : 'portrait'));
    btn('Zoom in', () => Render.setZoom(Render.zoom + 1));
    btn('Zoom out', () => Render.setZoom(Render.zoom - 1));
    btn('Walls: ' + ['Cut away near you', 'All up', 'All low'][Render.walls || 0], () => { Render.setWalls(((Render.walls || 0) + 1) % 3); this.dirty = true; });
    btn('Pixel look: ' + ['Off', 'Fine', 'Chunky'][Render.pixel], () => { Render.setPixel((Render.pixel + 2) % 3); this.dirty = true; });
    btn('Atmosphere: ' + (Render.post ? 'On' : 'Off'), () => { Render.setPost(!Render.post); this.dirty = true; });
    if (Combat.on) btn('Auto-fight: ' + (Combat.auto ? 'On' : 'Off'), () => Combat.setAuto(!Combat.auto));
    if (Combat.on) btn('Lock-on: ' + (Combat.lockOn ? 'On' : 'Off'), () => Combat.setLock(!Combat.lockOn));
    btn('Save now', () => { if (Save.save()) msg('Game saved.'); });
    btn('Save a backup file', () => Save.exportFile());
    if (this.pendingLoad) {
      p.appendChild(el('div', 'hint', `Load the backup from <b>${this.pendingLoad.label}</b>? Your game now will be replaced by it.`));
      btn('Yes, load this backup', () => Save.loadFile(this.pendingLoad.d)).classList.add('danger');
      btn('Cancel', () => { this.pendingLoad = null; this.dirty = true; });
    } else btn('Load a backup file', () => Save.pickFile());
    btn(this.resetArmed ? 'Really erase everything? Tap again' : 'Start over (erase save)', () => { if (this.resetArmed) Save.reset(); else { this.resetArmed = true; this.dirty = true; } }).classList.toggle('danger', this.resetArmed);
    if (isApp()) p.appendChild(el('div', 'hint', 'Running as an installed app.'));
    else if (installEvt) btn('Install as an app', () => installApp());
    else p.appendChild(el('div', 'hint', 'To install it as an app: open this page in Chrome, tap the ⋮ menu, then "Install app". If Chrome only offers "Add to home screen", choose Install, not Create shortcut.'));
    p.appendChild(el('div', 'dev', `<b>Developer</b><br>Version: build <b>${BUILD.build || '?'}</b>${BUILD.date ? ' (' + BUILD.date + ')' : ''}. The button saves your game, asks for the newest version, and reloads into it if there is one.`));
    const up = btn('Check for update', () => checkUpdate(up));
    p.appendChild(el('div', 'hint', 'The game saves by itself every few seconds, on this device. Once installed as an app it works with no internet connection.'));
  },
};

// ---------- updates: compare version.json on the server with the one this copy started with ----------
let BUILD = {};
fetch('version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { BUILD = v; UI.dirty = true; }).catch(() => {});
async function checkUpdate(btn) {
  btn.disabled = true; btn.textContent = 'Checking…';
  Save.save();
  try {
    const v = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
    if (v.build && v.build !== BUILD.build) {
      msg(`Build ${v.build} found${v.note ? ': ' + v.note : ''}. Updating…`, 'quest');
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update().catch(() => {});
      setTimeout(() => location.reload(), 900);
      return;
    }
    msg(`You have the newest version (build ${BUILD.build || '?'}).`);
  } catch (e) { msg('Could not reach the server. Check your connection and try again.'); }
  btn.disabled = false; btn.textContent = 'Check for update';
}

// every unlock of a skill from 1 to 99, as [level, name, icon]. It asks the skill's tip text, which lists them for its
// "next unlock" line (UI.nx keeps the list while _cap is set). The icon is the item of that name, when there is one
let ICON_BY_NAME = null;
// tools and the skill whose level lets you use them; content files add their own unlock lines to XUNLOCK[skill] as [level, text]
const TOOL_SKILL = { axe: 'woodcutting', pickaxe: 'mining', harpoon: 'fishing' };
const XUNLOCK = {};
function skillUnlocks(s) {
  UI._cap = [];
  try { UI.skillTips(s); } catch (e) { }
  const got = UI._cap; UI._cap = null;
  if (XUNLOCK[s]) got.push(...XUNLOCK[s]);
  // a line like 'Iron weapons' already covers every iron piece at that level, so those pieces are not listed again
  const sums = got.map(([l, t]) => { const m = /^(.+?) (weapons|armour|armor|gear|tools|robes|set|bolts|arrows|darts|equipment|bows|staffs|staves|shields)( \(.*\))?$/i.exec(String(t)); return m && [l, m[1].toLowerCase() + ' ']; }).filter(Boolean);
  // ...and a thing already named in a line at that level (say 'Slayer helmet, earned from ...') is not listed again either
  const covered = (l, name) => { const n = String(name).toLowerCase(); return sums.some(([sl, p]) => sl === l && n.startsWith(p)) || got.some(([gl, t]) => gl === l && String(t).toLowerCase().includes(n)); };
  // and everything the data says needs this skill: recipes, gear to wield or wear, tools
  for (const r of RECIPES) if (r.skill === s && r.lvl > 0 && r.out && ITEMS[r.out[0]] && !r.hide && r.station !== 'slayshop' && r.station !== 'well' && !covered(r.lvl, ITEMS[r.out[0]].name)) got.push([r.lvl, ITEMS[r.out[0]].name]);
  const gear = {}; // gear unlocked at the same level shares one line, so a new metal is one entry, not twenty
  for (const id in ITEMS) { const it = ITEMS[id], q = it.equip && it.equip.req; if (q && q[s] > 1 && !covered(q[s], it.name)) { const wear = it.equip.slot !== 'weapon' && it.equip.slot !== 'ammo', k = q[s] + (wear ? 'w' : ''), g = gear[k] = gear[k] || []; const more = Object.entries(q).filter(([o, v]) => o !== s && v > q[s]); g.push(it.name.toLowerCase() + (more.length ? ` (needs ${more.map(([o, v]) => (SKILL_NAME[o] || o) + ' ' + v).join(', ')})` : '')); g.lv = q[s]; g.wear = wear; } if (it.tool && it.tool.req > 1 && TOOL_SKILL[it.tool.type] === s) got.push([it.tool.req, 'Use ' + it.name.toLowerCase()]); }
  for (const k in gear) { const g = gear[k]; got.push([g.lv, (g.wear ? 'Wear ' : 'Wield ') + (g.length > 3 ? g.slice(0, 3).join(', ') + ` and ${g.length - 3} more` : g.join(', '))]); }
  for (let i = got.length; i--;) if (got[i][0] > 99) got.splice(i, 1);
  if (!ICON_BY_NAME) { ICON_BY_NAME = {}; for (const id in ITEMS) { const n = (ITEMS[id].name || '').toLowerCase(); if (n && !ICON_BY_NAME[n]) ICON_BY_NAME[n] = ITEMS[id].icon; } }
  const find = name => {
    let n = String(name).toLowerCase().replace(/^(the|an?|\d+) /, '').replace(/ \(.*\)$/, '').replace(/ per essence$/, '').replace(/^pickpocketing /, '');
    for (const t of [n, n.replace(/s$/, ''), n.replace(/es$/, ''), 'raw ' + n, n.replace(/ (tree|rock|weapons|armour|runes?)$/, ''), n.replace(/ tree$/, ' logs'), n.replace(/ rock$/, ' ore'), n.replace(/ runes?$/, ' rune'), n.replace(/ weapons$/, ' sword'), n.replace(/ armour$/, ' helm'), n === 'tree' ? 'logs' : ''])
      if (t && ICON_BY_NAME[t]) return ICON_BY_NAME[t];
    return null;
  };
  const seen = new Set(), out = [];
  got.sort((a, b) => a[0] - b[0]); // a thing made more than one way shows once, at the lowest level
  for (const [lv, name] of got) {
    if (typeof lv !== 'number' || lv < 1 || !name) continue;
    // region codes the content files use, like '(SR)' or 'the SC coast', read as the region's name
    const nm = String(name).replace(/\b(SR|SC|CP|FM|SW|DD|EH)\b/g, c => REGION_NAME[c]).replace(/coast coast/g, 'coast');
    const k = nm.toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push([lv, nm[0].toUpperCase() + nm.slice(1), find(name)]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
