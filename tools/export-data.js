#!/usr/bin/env node
'use strict';
// Exports the web game's world and tables as JSON for the PC (Godot) version, so content is written once.
// It runs the web game's own scripts (data.js, art.js, world.js, game.js, the skills files, links.js, combat.js)
// in a sandbox with a stand-in for the browser, builds the world exactly as the game does, and writes:
//   world.json      the tile grid (terrain ids), the land heights at tile corners, and the region labels
//   objects.json    every object on the map (trees, rocks, fishing spots, furniture, ...) with its kind and name
//   buildings.json  every building: parts, tiles, door, roof colour, sign, chimney, porch, who sleeps there
//   npcs.json       people and monster spawn points with names
//   items.json, skills.json, shops.json   the tables
// Usage: node tools/export-data.js [outDir]   (default: ../Emberhollow-PC/data next to this repo)
// Safe to run again whenever the web game changes: it overwrites the files.

const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '..', 'Emberhollow-PC', 'data'));
const FILES = ['data.js', 'art.js', 'world.js', 'game.js', 'skills.js', 'music.js', 'ui.js', 'skills2.js', 'skills3.js', 'skills4.js', 'links.js', 'combat.js']; // index.html's order, without main, splash and render3d

// a do-anything stand-in for browser objects: every property, call and `new` gives back another stand-in
const stub = () => {
  const f = function () { return p; };
  const p = new Proxy(f, {
    get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'length' ? 0 : p,
    set: () => true, apply: () => p, construct: () => p, has: () => true,
  });
  return p;
};
const store = {};
const ctx = {
  console, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  requestAnimationFrame: () => 0, performance: { now: () => 0 },
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  document: stub(), navigator: { userAgent: 'node', maxTouchPoints: 0 }, location: { reload() {}, search: '', hash: '' },
  fetch: () => new Promise(() => {}), Image: stub(), AudioContext: stub(), matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {},
};
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), ctx, { filename: f });

// pull everything out through one script, so top-level consts are visible
const X = vm.runInContext(`(() => {
  World.build();
  const { W, H, T } = World;
  const terrain = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) terrain.push(World.get(x, y));
  const objects = [];
  for (const o of World.objs) if (o) {
    const r = {}; for (const k in o) { const v = o[k]; if (v === null || ['number', 'string', 'boolean'].includes(typeof v)) r[k] = v; }
    let name = ''; try { name = objName(o); } catch (e) {}
    r.name = name || (OBJ_NAME[o.t] || (o.t[0].toUpperCase() + o.t.slice(1)));
    if (OBJ_DESC[o.t]) r.desc = OBJ_DESC[o.t];
    objects.push(r);
  }
  const buildings = World.buildings.map((b, i) => ({ id: i, x: b.x, y: b.y, w: b.w, h: b.h, door: [b.dx, b.dy], floor: b.floor, roof: b.roof || null,
    kind: b.kind || null, sign: b.sign || null, chimney: b.chimney || null, porch: b.porch || null, out: b.out || null, sleep: b.sleep || null, upper: !!b.upper,
    parts: b.parts, tiles: [...b.tiles].map(t => [t % W, (t / W) | 0]) }));
  const npcs = World.npcSpawns.map(([type, x, y, look]) => ({ type, x, y, look: look || null,
    name: (typeof NPCS !== 'undefined' && NPCS[type] && NPCS[type].name) || type, desc: (typeof NPCS !== 'undefined' && NPCS[type] && NPCS[type].desc) || '' }));
  const mobs = World.mobSpawns.map(m => ({ type: m.type, x: m.x, y: m.y, name: MOBS[m.type] ? MOBS[m.type].name : m.type, lvl: MOBS[m.type] ? MOBS[m.type].lvl : 0 }));
  return { LOOKS: Art.LOOKS, NPC_WORK: typeof NPC_WORK !== "undefined" ? NPC_WORK : {}, SPAWN, W, H, T, WALK: [0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1], terrain, elev: Array.from(World.elev), REGIONS: World.REGIONS, objects, buildings, npcs, mobs,
    ITEMS, RECIPES, SKILLS, XP_TABLE, TREES, ROCKS, FISHING, SHOPS, MOBS: Object.fromEntries(Object.entries(MOBS).map(([k, m]) => [k, Object.assign({}, m)])) };
})()`, ctx);

// The look of the ground, as render3d.js makes it: water tiles sink into a lake bed (deeper further from land),
// shore corners sit just under the surface, and the ground under each building is levelled to its lowest corner.
const { W, H, T } = X, get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T.VOID : X.terrain[y * W + x];
const depth = new Uint8Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  if (get(i, j) !== T.WATER) continue; let d = 4;
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const n = get(i + a, j + b); if (n !== T.WATER && n !== T.VOID) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); }
  depth[j * W + i] = d;
}
const tileH = (x, y) => get(x, y) === T.WATER ? -.28 - (depth[y * W + x] || 0) * .1 : 0;
const objAt = new Map(X.objects.map(o => [o.y * W + o.x, o]));
const GRASSY = t => t === T.GRASS || t === T.FLOWER, CW = W + 1;
const flat = new Uint8Array(CW * (H + 1));
for (const b of X.buildings) for (let j = b.y - 2; j <= b.y + b.h + 2; j++) for (let i = b.x - 2; i <= b.x + b.w + 2; i++) if (i >= 0 && j >= 0 && i <= W && j <= H) flat[j * CW + i] = 1;
const ground = new Float32Array(CW * (H + 1));
for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
  let h = 0, any = 0, grass = true;
  for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const t = get(a, b); if (t === T.WATER) any++; const o = objAt.get(b * W + a); if (!GRASSY(t) || (o && o.t === 'fence')) grass = false; h = Math.min(h, tileH(a, b)); }
  if (any === 1) h = Math.max(h, -.2);
  if (!any && grass && !flat[j * CW + i]) h += Math.max(0, Math.sin(i * .23) + Math.sin(j * .19 + 1) + Math.sin((i + j) * .11)) * .09;
  ground[j * CW + i] = h + X.elev[j * CW + i];
}
for (const b of X.buildings) {
  let lv = Infinity;
  for (let j = b.y; j <= b.y + b.h; j++) for (let i = b.x; i <= b.x + b.w; i++) lv = Math.min(lv, ground[j * CW + i]);
  b.level = Math.max(0, lv);
  for (let j = b.y; j <= b.y + b.h; j++) for (let i = b.x; i <= b.x + b.w; i++) ground[j * CW + i] = b.level;
}

// building names for the PC version's look-at label (the web game shows only the sign's picture)
const SIGN_NAME = { coins: 'Bank', bag: 'General store', sword: 'Smithy', meat: 'Inn', hide: 'Tannery', scroll: "Elder's house", fish: 'Fishing hut',
  tankard: 'Tavern', candle: 'Chandlery', quill: "Scribe's house", crate: 'Trading post', gear: "Tinker's workshop", yarn: 'Weavery',
  shroom: "Herbalist's hut", ward: "Warden's lodge", gem: 'Gem cutter', star: 'Observatory', glass: 'Glassworks' };
for (const b of X.buildings) {
  const tiles = new Set(b.tiles.map(([x, y]) => y * W + x));
  b.people = X.npcs.filter(n => tiles.has(n.y * W + n.x) && n.type !== 'villager').map(n => n.name);
  b.name = (b.sign && SIGN_NAME[b.sign[0]]) || (b.parts.some(p => p.roof === 'spire') ? 'Chapel' : 'Cottage');
}

const r3 = v => Math.round(v * 1000) / 1000;
const tNames = Object.fromEntries(Object.entries(T).map(([k, v]) => [v, k.toLowerCase()]));
const files = {
  'world.json': { version: 1, W, H, surfaceW: 140, spawn: X.SPAWN, tileNames: tNames, walk: X.WALK, waterLevel: -.14,
    note: 'Tile (x, y) has its centre at (x, y); corner (i, j) sits at (i - 0.5, j - 0.5). Heights are per corner, (W + 1) x (H + 1), row by row.',
    terrain: X.terrain, ground: Array.from(ground, r3), regions: X.REGIONS },
  'objects.json': X.objects,
  'buildings.json': X.buildings,
  'npcs.json': { npcs: X.npcs, mobs: X.mobs },
  'items.json': { items: X.ITEMS, recipes: X.RECIPES },
  'skills.json': { skills: X.SKILLS, xpTable: X.XP_TABLE, trees: X.TREES, rocks: X.ROCKS, fishing: X.FISHING, mobs: X.MOBS },
  'shops.json': X.SHOPS,
  'looks.json': { looks: X.LOOKS, work: X.NPC_WORK },
};
fs.mkdirSync(OUT, { recursive: true });
for (const [f, v] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, f), JSON.stringify(v));
  console.log(`${f.padEnd(15)} ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0).padStart(6)} KB`);
}
console.log(`${X.objects.length} objects, ${X.buildings.length} buildings, ${X.npcs.length} people, ${X.mobs.length} monsters, ${Object.keys(X.ITEMS).length} items -> ${OUT}`);
