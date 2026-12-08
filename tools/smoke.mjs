// Start-up test: boots the whole game in Node, with stand-ins for the page and the 3D renderer, and plays it for a
// while. Run before every release (tools/bump.js runs it and refuses to bump the build if it fails):
//   node tools/smoke.mjs
// It catches the kind of mistake that stops the game loading at all (a missing function, a typo in start-up code),
// and errors in the game's ticks, saving and loading. It cannot see what is drawn: that still needs a real browser.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import url from 'url';
import zlib from 'zlib';

const ROOT = path.join(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const errors = [];
const fail = (where, e) => errors.push(`${where}: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n   ') : e}`);
process.on('uncaughtException', e => fail('uncaught', e));
process.on('unhandledRejection', e => fail('unhandled promise', e));

// ---- a stand-in for anything on the page: every property is another stand-in, every call returns one ----
const U = new Proxy(function () {}, {
  get(t, k) {
    if (k === Symbol.toPrimitive) return () => 0;
    if (k === Symbol.iterator) return function* () {};
    if (k === 'then') return undefined;                  // not a promise
    if (k === 'length' || k === 'width' || k === 'height' || k === 'clientWidth' || k === 'clientHeight') return 300;
    if (k === 'toString' || k === 'valueOf') return () => '';
    return U;
  },
  set() { return true; }, apply() { return U; }, construct() { return U; }, has() { return false; },
});
// a 2D drawing surface that does nothing, but hands back real pixel arrays when asked
const ctx2d = () => new Proxy({ getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0)) * 4), width: w | 0, height: h | 0 }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0)) * 4), width: w | 0, height: h | 0 }), measureText: t => ({ width: String(t).length * 6 }),
  canvas: null }, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && /^[a-z]/.test(k) ? () => U : U), set: () => true });
// an element keeps what is set on it (onclick, textContent...) and is a stand-in for everything else
const elements = new Map();
const makeEl = (id) => {
  const t = { id, style: new Proxy({ setProperty() {}, removeProperty() {}, getPropertyValue: () => '' }, { get: (o, k) => (k in o ? o[k] : ''), set: (o, k, v) => { o[k] = v; return true; } }), dataset: {}, children: [], hidden: false,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, removeEventListener() {},
    appendChild: c => c, removeChild: c => c, remove() {}, querySelector: () => makeEl(), querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 300, right: 300, bottom: 300 }),
    getContext: k => (k === '2d' ? ctx2d() : U), setAttribute() {}, getAttribute: () => null, focus() {}, blur() {}, contains: () => false, insertBefore: c => c, closest: () => null,
    offsetWidth: 300, offsetHeight: 300, clientWidth: 300, clientHeight: 300, scrollTop: 0, scrollHeight: 0, width: 300, height: 300, textContent: '', innerHTML: '', value: '' };
  return new Proxy(t, { get: (o, k) => (k in o ? o[k] : U), set: (o, k, v) => { o[k] = v; return true; } });
};
const byId = id => { if (!elements.has(id)) elements.set(id, makeEl(id)); return elements.get(id); };

const store = new Map();
// SMOKE_LAND=mainland node tools/smoke.mjs runs the same test on the mainland map: it starts from a save that has
// already crossed over (the map is chosen from the save as the page loads, see World.land)
const LAND = process.env.SMOKE_LAND === 'mainland' ? 'mainland' : 'island';
if (LAND === 'mainland') store.set('emberhollow-save-v1', JSON.stringify({ v: 1, t: Date.now(), x: 60, y: 45, hp: 10, xp: {}, inv: [], bank: [], equip: {}, flags: { graduated: 1, leftIsland: 1 }, land: 'mainland' }));
const g = globalThis;
// the world map file, handed straight to js/world.js (there is no fetch here)
if (LAND === 'mainland') g.WORLD_BIN = { meta: JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'world.json'), 'utf8')), bin: new Uint8Array(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'data', 'world.bin.gz')))) };
Object.assign(g, {
  window: g, self: g,
  document: new Proxy({ getElementById: byId, querySelector: s => (s && s[0] === '#' ? byId(s.slice(1)) : makeEl()), querySelectorAll: () => [], createElement: () => makeEl(),
    createElementNS: () => makeEl(), body: makeEl('body'), documentElement: makeEl('html'), head: makeEl('head'), addEventListener() {}, removeEventListener() {}, hidden: false,
    getElementsByTagName: () => [], exitPointerLock() {}, pointerLockElement: null, fonts: { ready: Promise.resolve(), load: () => Promise.resolve() } },
  { get: (o, k) => (k in o ? o[k] : U) }),
  localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear(), key: i => [...store.keys()][i], get length() { return store.size; } },
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
  addEventListener() {}, removeEventListener() {}, devicePixelRatio: 1, innerWidth: 1024, innerHeight: 768,
  screen: { orientation: null, width: 1024, height: 768 }, location: { protocol: 'http:', search: '', hash: '', reload() {}, href: 'http://localhost/' },
  Image: function () { return makeEl(); }, AudioContext: undefined, webkitAudioContext: undefined, fetch: () => Promise.reject(new Error('offline')),
  requestAnimationFrame: f => { rafs.push(f); return rafs.length; }, cancelAnimationFrame() {}, ResizeObserver: function () { return { observe() {}, disconnect() {} }; },
  PointerEvent: function () {}, ImageData: function (d, w, h) { if (typeof d === 'number') { h = w; w = d; d = new Uint8ClampedArray(w * h * 4); } this.data = d; this.width = w; this.height = h; }, StorageEvent: function () {}, getComputedStyle: () => U, OffscreenCanvas: undefined,
});
try { Object.defineProperty(g, 'navigator', { value: { userAgent: 'node', maxTouchPoints: 0, vibrate() {} }, configurable: true }); } catch (e) { /* fine */ }
const rafs = [];
g.__U = U;

// ---- the game's own scripts, in the order the page loads them ----
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*type="module")[^>]*src="([^"?]+)/g)].map(m => m[1]);
for (const s of scripts) {
  try { vm.runInThisContext(fs.readFileSync(path.join(ROOT, s), 'utf8'), { filename: s }); }
  catch (e) { fail('loading ' + s, e); }
}
window.splashDone = Promise.resolve(); // no opening cards to sit through
const L = code => vm.runInThisContext(code); // the game's own names (P, G, tick...) live in the page's scope
// the 3D view, with three.js's renderer swapped for a stand-in (no WebGL here)
const tmp = path.join(ROOT, 'tools', '.smoke');
fs.mkdirSync(tmp, { recursive: true });
const threeUrl = url.pathToFileURL(path.join(ROOT, 'lib', 'three.module.js')).href;
fs.writeFileSync(path.join(tmp, 'three.mjs'), `export * from '${threeUrl}';\nexport class WebGLRenderer { constructor() { this.domElement = document.createElement('canvas'); this.shadowMap = {}; this.info = { memory: { geometries: 0, textures: 0 }, render: {} }; this.capabilities = { isWebGL2: true, maxTextureSize: 4096, getMaxAnisotropy: () => 1, getMaxPrecision: () => 'highp' }; this.clippingPlanes = []; return new Proxy(this, { get: (o, k) => (k in o ? o[k] : (typeof k === 'string' ? globalThis.__U : undefined)) }); } }\n`);
fs.writeFileSync(path.join(tmp, 'render3d.mjs'), fs.readFileSync(path.join(ROOT, 'js', 'render3d.js'), 'utf8').replace(/from '\.\.\/lib\/three\.module\.js'/, "from './three.mjs'"));
try { await import(url.pathToFileURL(path.join(tmp, 'render3d.mjs')).href + '?t=' + Date.now()); } catch (e) { fail('loading js/render3d.js', e); }

const wait = ms => new Promise(r => setTimeout(r, ms));
const run = (what, f) => { try { return f(); } catch (e) { fail(what, e); } };
// start-up: the splash hands over to boot(), which builds the world and warms up the view behind the title card
await wait(400);
for (let i = 0; i < 600 && !L('typeof P !== "undefined" && P && !G.whenReady'); i++) { const fs2 = rafs.splice(0); for (const f of fs2) run('a frame during loading', () => f(performance.now())); await wait(5); }
run('start-up', () => { if (!L('typeof P !== "undefined" && !!P')) throw new Error('the game never made a player: start-up did not finish'); });
run('the right land', () => { const l = L('World.land'); if (l !== LAND) throw new Error('the map built was ' + l + ', not ' + LAND); });
run('loading screen', () => { if (L('G.whenReady')) throw new Error('the world never finished loading (the Continue button would stay on "Please wait")'); });
// play: press Continue, then run the game for a few minutes of game time, walking about and saving
if (!errors.length) {
  run('pressing Continue', () => byId('play').onclick && byId('play').onclick());
  run('walking', () => L('walkTo(P.x + 5, P.y + 3)'));
  for (let i = 0; i < 300; i++) {
    run('a game tick', () => L('tick()'));
    const fs2 = rafs.splice(0); for (const f of fs2) run('a frame', () => f(performance.now() + i * 600));
    if (errors.length > 5) break;
  }
  run('saving', () => L('Save.save()'));
  run('loading a save', () => { if (!L('(() => { const keep = P; P = newPlayer(); const ok = Save.load(); P = keep; return ok; })()')) throw new Error('the save just written would not load'); });
}
// an old save with an item the game no longer knows: it must be kept aside, not lost, and come back if it returns
run('old save with an unknown item', () => {
  const r = L(`(() => { const keep = P, raw = localStorage.getItem(Save.KEY), d = JSON.parse(raw);
    d.inv[0] = { id: 'no_such_item', n: 3 }; d.bank.push({ id: 'no_such_item', n: 2 }); localStorage.setItem(Save.KEY, JSON.stringify(d));
    P = newPlayer(); Save.load(); const a = (P.flags.keptAside || []).find(x => x.id === 'no_such_item');
    ITEMS.no_such_item = { name: 'Test thing', value: 1, icon: [] }; localStorage.setItem(Save.KEY, JSON.stringify({ ...d, flags: P.flags, inv: P.inv, bank: P.bank }));
    P = newPlayer(); Save.load(); const back = (P.bank.find(x => x.id === 'no_such_item') || {}).n;
    delete ITEMS.no_such_item; localStorage.setItem(Save.KEY, raw); P = keep; return [a && a.n, back]; })()`);
  if (r[0] !== 5 || r[1] !== 5) throw new Error('unknown items were not kept and returned (kept ' + r[0] + ', returned ' + r[1] + ')');
});
// every option on every kind of thing, every person and every item: none may throw. Each is tried standing next to
// it, then the game runs a few ticks so walking up and the action itself happen too.
run('every menu option', () => {
  const r = L(`(() => {
    const bad = [], seen = new Set(), snap = JSON.stringify({ inv: P.inv, bank: P.bank, equip: P.equip, flags: P.flags, xp: P.xp, quests: P.quests, lessons: P.lessons, farm: P.farm });
    const reset = () => { const d = JSON.parse(snap); Object.assign(P, d); P.hp = maxHp(); P.path = []; P.goal = null; P.action = null; UI.mode = null; UI.dlg = null; UI.closeModal && UI.closeModal(); };
    const tryAt = (x, y, what) => {
      const spot = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].map(([a,b]) => [x+a, y+b]).find(([a,b]) => !World.blocked(a,b));
      if (!spot) return; let opts;
      try { teleport(spot[0], spot[1]); opts = optionsAt(x, y); } catch (e) { bad.push(what + ' (menu): ' + e.message); return; }
      opts.forEach((o, i) => { if (o.label === 'Walk here' || /Pickpocket|Attack|Steal/.test(o.label)) return;
        try { reset(); teleport(spot[0], spot[1]); o.fn(); for (let k = 0; k < 6; k++) tick(); if (UI.dlg && UI.dlg.lines) UI.dlg = null; }
        catch (e) { bad.push(what + ' / ' + o.label + ': ' + e.message); } });
    };
    for (const o of World.objs) { if (!o || o.x >= World.LW || seen.has('o' + o.t + (o.k || ''))) continue; seen.add('o' + o.t + (o.k || '')); tryAt(o.x, o.y, o.t + (o.k ? ':' + o.k : '')); }
    for (const n of G.npcs) { if (seen.has('n' + n.type)) continue; seen.add('n' + n.type); tryAt(n.x, n.y, 'npc ' + n.type); }
    for (const id in ITEMS) { if (id === 'coins') continue; try { reset(); P.inv[0] = { id, n: 1 }; const opts = invOptions(0);
        opts.forEach(o => { if (/Drop|Destroy|Sell|Bury|Read/.test(o.label)) return; try { reset(); P.inv[0] = { id, n: 1 }; o.fn(); for (let k = 0; k < 3; k++) tick(); } catch (e) { bad.push('item ' + id + ' / ' + o.label + ': ' + e.message); } }); }
      catch (e) { bad.push('item ' + id + ' (menu): ' + e.message); } }
    reset(); teleport(SPAWN[0], SPAWN[1]);
    return [seen.size, bad];
  })()`);
  if (r[1].length) throw new Error(r[1].length + ' option(s) went wrong:\n     ' + [...new Set(r[1])].slice(0, 12).join('\n     '));
  console.log('  tried every option on ' + r[0] + ' kinds of things and people, and every item');
});
// errors the game caught and carried on from still count as failures here
run('caught errors', () => { const e = L('G.errs || []'); if (e.length) throw new Error('the game caught ' + e.length + ' error(s): ' + [...new Set(e)].slice(0, 4).join(' | ')); });
fs.rmSync(tmp, { recursive: true, force: true });
if (errors.length) { console.error('START-UP TEST FAILED\n - ' + errors.slice(0, 8).join('\n - ')); process.exit(1); }
console.log(`start-up test passed (${LAND}): the world loaded, ${L('G.tick')} ticks played, saved and loaded again.`);
process.exit(0);
