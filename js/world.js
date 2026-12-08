'use strict';
// Emberhollow - the map: terrain, objects, spawn points and pathfinding.
const World = (() => {
  // the map: the island and the eastern sea (x below 140) with the caves beyond; the island first filled rows 0-95,
  // and the Southreach was added below it (OH keeps the old island's own generation exactly as it was)
  // Which land the save is on: Tutorial Island, or the mainland (the Southreach Lowlands). Each is a map of its own, and
  // sailing between them saves and reloads the page (goToLand in js/places.js), so the map is chosen here, once.
  const LAND = (() => { try { for (const k of ['emberhollow-save-v1', 'emberhollow-save-v1-bak']) { const d = JSON.parse(localStorage.getItem(k) || 'null'); if (d && d.v === 1 && Array.isArray(d.inv) && d.xp) return d.land === 'mainland' ? 'mainland' : 'island'; } } catch (e) { /* no storage */ } return 'island'; })();
  const MAINLAND = LAND === 'mainland';
  const W = MAINLAND ? 130 : 200, H = MAINLAND ? 130 : 160, OH = 96;
  // LW: the land part of the map runs x 0 to LW - 1 (on the island the caves and places lie east of it)
  const LW = MAINLAND ? W : 140, SPAWN = MAINLAND ? [60, 45] : [55, 49];
  let COB = [56, 47]; // roads are cobbled within 13 tiles of here (the village square)
  const INN_UP = [108, -50];  // the inn's upper floor is built this far from the inn (out past the island, x 150-159)
  // the empty strip between the old island and the Southreach is cut out once everything is placed: rows CUT0 to
  // CUT0 + CUT - 1 go, and everything south of them (west of x 140) slides up by CUT rows
  const CUT0 = 89, CUT = 10;
  const T = { VOID: 0, GRASS: 1, FLOWER: 2, PATH: 3, SAND: 4, WATER: 5, WOOD: 6, STONE: 7, WALL: 8, ROCKY: 9, CAVE: 10, BRIDGE: 11, COBBLE: 12 };
  const WALK = [0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1];
  const MINI = ['#0d0b10', '#4c8a3a', '#57963f', '#b89a62', '#dccb8c', '#3b78c2', '#9b6b3c', '#8b8a94', '#3a3840', '#8c8475', '#5a5262', '#8f6238', '#a59a88'];
  // decorations show on the minimap only when they are big
  const MINI_OBJ = { wreck: '#5a3a1e', berth: '#8a5a2b', seamark: '#e8b923', zonebuoy: '#e8b923', cargodrop: '#a8733a', digspot: '#6a4a2a', vat: '#a8733a', hopvine: '#5a8a3a', nestbox: '#c9a84a', kennel: '#8a5a2b', runealtar: '#b080e0', hotspot: '#c9965a', htrap: '#c9b98a', lumber: '#c9965a', patch: '#5a3a1e', agilog: '#8a5a2b', agilpart: '#8a5a2b', fountainpart: '#6aa5e2', agilwall: '#8b8a94', stake: '#6b4423', gobhut: '#8a6a40', gobtower: '#6b4423', hedge: '#2f6e2a', wagon: '#c9b98a', den: '#5a5652', ruin: '#8f8c86', fountain: '#6aa5e2', boulder: '#7a7670', menhir: '#7a7670', windmill: '#e0d8c8', lighthouse: '#e8e0d0', tent: '#8a6a40', crop: '#6a8a3a', haybale: '#c9a84a', stall: '#a8733a', statue: '#b0adb6' };
  const DECOR = new Set(['basket', 'stake', 'gobtower', 'totem', 'cage', 'gobhut', 'banner', 'bonepile', 'drum', 'hedge', 'washline', 'den', 'stump', 'mushrooms', 'hunterhut', 'trap', 'rockpile', 'wagon', 'table', 'chair', 'shelf', 'cupboard', 'fireplace', 'pots', 'plant', 'chest', 'altar', 'counter', 'hiderack', 'grindstone', 'grave', 'pew', 'ruin', 'fountain', 'lamp', 'waylantern', 'sign', 'statue', 'bench', 'woodpile', 'stall', 'cart', 'dummy', 'target', 'rack', 'windmill', 'crop', 'scarecrow', 'haybale', 'trough', 'coop', 'hive', 'lighthouse', 'netrack', 'tent', 'menhir', 'boulder', 'log']);
  const ter = new Uint8Array(W * H), objs = new Array(W * H).fill(null);
  const mobSpawns = [], npcSpawns = [], reserved = new Set();
  let mini = null;
  const elev = new Float32Array((W + 1) * (H + 1)); // height of the ground at each tile corner
  const idx = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const get = (x, y) => inb(x, y) ? ter[idx(x, y)] : T.VOID;
  const obj = (x, y) => inb(x, y) ? objs[idx(x, y)] : null;
  // while the player is out in a boat, the game swaps in a test where only open water can be crossed
  let sea = null;
  // plots dug into the ground (farm beds, crop rows, herb patches, graves) can be walked over, like the earth they are
  const FLAT = new Set(['patch', 'crop', 'herbpatch', 'grave']);
  const blocked = (x, y) => sea ? sea(x, y) : !inb(x, y) || !WALK[ter[idx(x, y)]] || (!!objs[idx(x, y)] && !FLAT.has(objs[idx(x, y)].t) && !(objs[idx(x, y)].t === 'gate' && objs[idx(x, y)].open));
  const blockedAt = (x, y) => blocked(x, y);  // (for findPath, which has a blocked of its own)
  function set(x, y, t) { if (inb(x, y)) ter[idx(x, y)] = t; }
  function rect(x, y, w, h, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, t); }
  function ellipse(cx, cy, rx, ry, fn) { for (let y = Math.floor(cy - ry * 1.6); y <= cy + ry * 1.6; y++) for (let x = Math.floor(cx - rx * 1.6); x <= cx + rx * 1.6; x++) { const v = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; fn(x, y, v); } }
  function put(x, y, t, k) { const o = { x, y, t, k, dead: 0 }; objs[idx(x, y)] = o; return o; }
  const buildings = [];
  // A building is made of parts: rectangles {x, y, w, h} or round towers {cx, cy, r}. Its outline becomes walls,
  // the inside becomes floor, and each part gets its own roof. A part can be taller (ht) or have its own roof shape.
  function building(spec) {
    const tiles = new Set();
    for (const p of spec.parts) {
      if (p.r) { for (let y = Math.floor(p.cy - p.r - 1); y <= p.cy + p.r + 1; y++) for (let x = Math.floor(p.cx - p.r - 1); x <= p.cx + p.r + 1; x++) if ((x - p.cx) ** 2 + (y - p.cy) ** 2 <= (p.r + .5) ** 2) tiles.add(idx(x, y)); }
      else for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) tiles.add(idx(x, y));
    }
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (const i of tiles) {
      const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      let edge = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!tiles.has(idx(x + a, y + b))) edge = true;
      set(x, y, edge ? T.WALL : spec.floor);
    }
    // (an upper floor, a place of its own reached by stairs, has no door: spec.door is left out)
    const [dx, dy] = spec.door || [-1, -1]; if (spec.door) set(dx, dy, spec.floor); if (spec.door2) set(spec.door2[0], spec.door2[1], spec.floor);
    const b = { ...spec, tiles, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, dx, dy, alpha: 1 };
    buildings.push(b); return b;
  }
  const inside = (b, x, y) => b.tiles.has(idx(x, y));
  // furniture goes only on a building's floor
  // the big ship to and from the mainland, moored at a pier: one 'ship' object draws it; 'shipside' marks the other
  // water tiles under its hull, so a tap anywhere on the ship boards it
  function moorShip(ax, ay, k, tiles) {
    for (const [x, y] of tiles) if (get(x, y) === T.WATER && !objs[idx(x, y)]) put(x, y, 'shipside', ax + ',' + ay);
    objs[idx(ax, ay)] = null; put(ax, ay, 'ship', k);
  }
  function furn(x, y, t, k) { const g = get(x, y); if ((g === T.WOOD || g === T.STONE) && !objs[idx(x, y)] && !reserved.has(idx(x, y))) return put(x, y, t, k); return null; }
  // Roads are drawn as a soft brush along a line of points; in the middle of the village they are cobbled,
  // and where they cross water they become a bridge.
  function road(pts, r, cobble) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
      for (let k = 0; k <= n; k++) {
        const px = ax + (bx - ax) * k / n, py = ay + (by - ay) * k / n;
        for (let y = Math.floor(py - r); y <= py + r; y++) for (let x = Math.floor(px - r); x <= px + r; x++) {
          if ((x - px) ** 2 + (y - py) ** 2 > r * r) continue;
          const t = get(x, y);
          if (t === T.VOID || t === T.WALL || t === T.WOOD || t === T.STONE || t === T.BRIDGE) continue;
          if (t === T.WATER) { if (r > .7) set(x, y, T.BRIDGE); continue; }
          set(x, y, cobble && Math.hypot(x - COB[0], y - COB[1]) < 13 ? T.COBBLE : T.PATH);
        }
      }
    }
  }
  const rugs = [], deco_later = [];
  function mobs(type, list) { list.forEach(([x, y]) => { mobSpawns.push({ type, x, y }); reserved.add(idx(x, y)); }); }

  function build() {
    if (MAINLAND) return buildMainland();
    const rand = Art.rng(1337);
    // --- the island ---
    rect(0, 0, 140, H, T.WATER);
    for (let y = 0; y < OH; y++) for (let x = 0; x < 140; x++) {
      const d = Math.min(x - (5 + Math.sin(y * .31) * 1.4), (101 + Math.sin(y * .23 + 1) * 1.5) - x, y - (5 + Math.sin(x * .27) * 1.3), (OH - 6 + Math.sin(x * .19 + 2) * 1.4) - y);
      if (d >= 1.5) set(x, y, rand() < .035 ? T.FLOWER : T.GRASS); else if (d >= 0) set(x, y, T.SAND);
    }
    // lake and mine
    ellipse(58, 78, 15, 7, (x, y, v) => { if (v < 1) set(x, y, T.WATER); else if (v < 1.35) set(x, y, T.SAND); });
    ellipse(58, 14, 15, 7, (x, y, v) => { if (v < 1 && get(x, y) !== T.WATER) set(x, y, T.ROCKY); });
    // camps
    ellipse(90, 17, 8.5, 6.5, (x, y, v) => { if (v < .95 - (Math.sin(x * 1.3) + Math.sin(y * 1.9)) * .04) set(x, y, T.PATH); });
    ellipse(86, 74, 6.5, 5, (x, y, v) => { if (v < .95 - (Math.sin(x * 1.7) + Math.sin(y * 1.1)) * .05) set(x, y, T.PATH); });
    ellipse(17, 76, 5, 4, (x, y, v) => { if (v < 1) set(x, y, T.PATH); });
    // --- a creek runs down from the hills through the West Woods into the lake ---
        const CREEK = [[24, 27], [26, 35], [25, 43], [27, 50], [28, 57], [32, 64], [38, 69], [44, 72]];
    for (let i = 0; i < CREEK.length - 1; i++) {
      const [ax, ay] = CREEK[i], [bx, by] = CREEK[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
      for (let k = 0; k <= n; k++) { const px = ax + (bx - ax) * k / n + Math.sin((ay + (by - ay) * k / n) * .7) * .6, py = ay + (by - ay) * k / n; ellipse(px, py, .9, .9, (x, y, v) => { if (v < 1) set(x, y, T.WATER); }); }
    }
    // --- roads: they wander a little, like real ones ---
    const MAIN = [[16, 51], [22, 50.5], [28, 49.5], [34, 48], [41, 46.5], [48, 46.5], [56, 47], [64, 47.5], [72, 48.5], [81, 48.5], [90, 48], [99, 47.5]];
    road(MAIN, 1, true);
    road([[57, 19], [56, 27], [58, 34], [56, 41], [56, 47]], 1, true);
    road([[56, 47], [58, 55], [56, 62], [58, 70]], 1, true);
    road([[74, 48.5], [76, 45], [76, 36.5]], .6); road([[84, 48.5], [85, 44], [85, 43.5]], .6);
    road([[57, 26], [66, 25], [72, 22], [80, 20], [86, 19]], .6);
    road([[20, 51], [19, 60], [18, 70]], .6);
    road([[88, 48.5], [88, 55], [86.5, 62], [86, 69]], .6);
    rect(100, 47, 10, 2, T.BRIDGE);
    // the village square: a cobbled green with ragged edges
    ellipse(56, 47, 6.5, 4.5, (x, y, v) => { if (v < 1 - (Math.sin(x * 1.7) + Math.sin(y * 2.3)) * .08) set(x, y, T.COBBLE); });
    // --- village buildings ---
    const bank = building({ parts: [{ x: 44, y: 38, w: 9, h: 6 }, { x: 44, y: 38, w: 5, h: 9 }], floor: T.STONE, door: [50, 43], roof: '#56688c', sign: ['coins'] });
    const shop = building({ parts: [{ x: 60, y: 37, w: 7, h: 6 }, { x: 65, y: 38, w: 4, h: 4, ridge: 'z' }], floor: T.WOOD, door: [63, 42], roof: '#3f7a5a', sign: ['bag'], porch: { x: 62, y: 43, w: 3, h: 1 } });
    const smithy = building({ parts: [{ x: 61, y: 51, w: 8, h: 6 }], floor: T.STONE, door: [64, 51], roof: '#5a5560', sign: ['sword', '#cfd5dd'], chimney: [61, 55] });
    const inn = building({ parts: [{ x: 42, y: 51, w: 10, h: 7, ht: 4 }, { x: 42, y: 51, w: 5, h: 11, ht: 4 }], floor: T.WOOD, door: [48, 51], roof: '#a8463a', sign: ['meat', '#a5602f'], chimney: [42, 53], porch: { x: 47, y: 50, w: 3, h: 1 } });
    const tannery = building({ parts: [{ x: 71, y: 51, w: 6, h: 6, ridge: 'z' }], floor: T.WOOD, door: [73, 51], roof: '#8a5a2b', sign: ['hide', '#a8703c', '#8f5c2e'] });
    const elder = building({ parts: [{ x: 34, y: 39, w: 7, h: 6 }, { cx: 33.5, cy: 41.5, r: 2.4, ht: 2.7 }], floor: T.WOOD, door: [38, 44], roof: '#c9a24f', sign: ['scroll'], chimney: [37, 39], sleep: ['Elder Maren'] });
    const chapel = building({ parts: [{ x: 46, y: 27, w: 6, h: 9, ridge: 'z' }, { x: 46, y: 33, w: 3, h: 3, ht: 3.6, roof: 'spire' }], floor: T.STONE, door: [50, 35], roof: '#4a4a5a', kind: 'stone' });
    const cot1 = building({ parts: [{ x: 66, y: 58, w: 5, h: 4 }], floor: T.WOOD, door: [67, 58], roof: '#9a6a3a', chimney: [70, 59], sleep: ['Farmer', 'Farmer'] });
    const cot2 = building({ parts: [{ x: 62, y: 28, w: 5, h: 5, ridge: 'z' }, { x: 64, y: 31, w: 3, h: 3, ht: 2.2 }], floor: T.WOOD, door: [62, 30], roof: '#6a4a7a', sleep: ['Apothecary Sorrel', 'Gardener Tamsin'] });
    const cot3 = building({ parts: [{ x: 44, y: 64, w: 5, h: 4 }, { cx: 48.5, cy: 65.5, r: 1.6, ht: 2.3 }], floor: T.WOOD, door: [46, 67], roof: '#7a6a3a', sleep: ['Forester Hale', 'Huntsman Brack'] });
    const cot4 = building({ parts: [{ x: 74, y: 59, w: 6, h: 5, ridge: 'z' }], floor: T.WOOD, door: [76, 59], roof: '#4a6a8a', chimney: [79, 61], sleep: ['Bowyer Tobin', 'Archer Lin'] });
    const hut = building({ parts: [{ x: 62, y: 65, w: 4, h: 4, ridge: 'z' }], floor: T.WOOD, door: [62, 67], roof: '#5a7a8a', sign: ['fish', '#8fa7b8'], sleep: ['Old Gil', 'Diver Marisol'] });
    // small cottages out round the island for the folk who work away from the village, two or three to a house, so not
    // everyone sleeps at the inn. (sleep: who has a bed there; the PC version names them on the beds)
    const cottages = [
      [{ parts: [{ x: 20, y: 61, w: 5, h: 4 }], door: [20, 62], roof: '#7a5a3a', chimney: [24, 64], sleep: ['Firekeeper Ash', 'joiner', 'Forager Wren'] }, [[22, 62, 'bed'], [23, 62, 'bed'], [23, 63, 'bed'], [21, 63, 'table', 'candle']]],
      [{ parts: [{ x: 33, y: 55, w: 5, h: 4 }], door: [37, 56], roof: '#6a5a6a', sleep: ['Sergeant Bram', 'Slayer Master Vey', 'Magus Ilse'] }, [[34, 56, 'bed'], [34, 57, 'bed'], [35, 57, 'bed'], [36, 57, 'chest']]],
      [{ parts: [{ x: 33, y: 15, w: 5, h: 4, ridge: 'z' }], door: [35, 18], roof: '#5a6a4a', chimney: [33, 15], sleep: ['Runewright Corvin', 'Coach Pell', 'Miner Dunn'] }, [[34, 16, 'bed'], [35, 16, 'bed'], [36, 16, 'bed'], [36, 17, 'table', 'candle']]],
      [{ parts: [{ x: 34, y: 76, w: 5, h: 4 }], door: [34, 77], roof: '#8a6a4a', sleep: ['Antiquarian Fenn', 'Builder Moss'] }, [[37, 77, 'bed'], [37, 78, 'bed'], [35, 78, 'shelf', 'books']]],
      [{ parts: [{ x: 70, y: 25, w: 5, h: 4 }], door: [70, 26], roof: '#4a6a7a', chimney: [74, 28], sleep: ['Shipwright Odell', 'Harbourmaster Quint', 'Beastkeeper Wren'] }, [[72, 26, 'bed'], [73, 26, 'bed'], [73, 27, 'bed'], [71, 27, 'chest']]],
    ].map(([spec, stuff]) => { const b = building(Object.assign({ floor: T.WOOD }, spec)); b.stuff = stuff; return b; });
    // little lanes from each door to the nearest road
    const lane = pts => road(pts, .55, true);
    lane([[50, 44], [51, 45.5]]); lane([[63, 45], [62, 46]]); lane([[48, 50], [48, 48]]); lane([[73, 50], [73, 49]]);
    lane([[38, 45], [38, 46.5]]); lane([[50, 36], [53, 37], [57, 36]]); lane([[67, 57], [62, 57.5], [58, 57]]); lane([[61, 30], [57, 30.5]]);
    lane([[46, 68], [50, 66], [56, 64]]); lane([[61, 67], [58, 68]]); lane([[76, 58], [78, 55], [78, 51], [76, 48.5]]);
    // --- furniture ---
    for (const b of cottages) { for (const [x, y, t, k] of b.stuff) furn(x, y, t, k); delete b.stuff; }
    put(46, 39, 'bank'); put(50, 39, 'bank'); furn(51, 42, 'plant'); furn(45, 44, 'cupboard'); furn(45, 45, 'chest'); furn(47, 45, 'shelf', 'books'); furn(44 + 1, 39, 'shelf', 'coins');
    rugs.push([46, 40, 4, 2, '#7a2a2a']);
    furn(62, 38, 'shelf', 'jars'); furn(64, 38, 'shelf', 'bolts'); furn(62, 39, 'counter'); furn(64, 39, 'counter'); furn(61, 41, 'barrel'); furn(65, 41, 'barrel'); furn(67, 40, 'crate'); furn(66, 39, 'crate'); furn(61, 38, 'pots');
    put(62, 55, 'furnace'); put(66, 54, 'anvil'); furn(67, 52, 'barrel'); furn(67, 55, 'rack'); furn(62, 52, 'chest'); deco_later.push([69, 53, 'grindstone']);
    put(43, 52, 'range'); furn(50, 52, 'barrel'); furn(50, 53, 'barrel'); furn(44, 52, 'counter'); furn(48, 55, 'table', 'food'); furn(47, 55, 'chair', 'e'); furn(49, 55, 'chair', 'w');
    furn(44, 58, 'table', 'candle'); furn(45, 58, 'chair', 'w'); furn(43, 60, 'fireplace'); furn(45, 60, 'pots'); furn(50, 56, 'shelf', 'jars');
    // the inn is two storeys: stairs beside the kitchen climb to the bunk room upstairs (a place of its own, below)
    { const st = put(46, 54, 'way', 'inn_up'); for (const x of [44, 45]) put(x, 54, 'stairpart').part = st; } // (climbing west, a tile short of the wall)
    rugs.push([44, 55, 2, 3, '#4a5a2a']);
    put(72, 55, 'leatherbench'); furn(75, 52, 'crate'); furn(72, 52, 'hiderack'); deco_later.push([77, 53, 'hiderack'], [77, 55, 'hiderack']);
    furn(32, 41, 'bed'); furn(33, 43, 'shelf', 'books'); furn(39, 40, 'table', 'map'); furn(38, 40, 'chair', 'e'); furn(35, 43, 'fireplace'); furn(39, 43, 'plant'); furn(36, 40, 'chest');
    rugs.push([36, 41, 3, 2, '#3a4a7a']);
    furn(48, 28, 'altar'); [[47, 30], [47, 32], [50, 30], [50, 32]].forEach(([x, y]) => furn(x, y, 'pew'));
    rugs.push([48, 29, 2, 6, '#7a2a2a']);
    furn(69, 59, 'bed'); furn(67, 60, 'table', 'food'); furn(68, 60, 'chair', 'w');
    furn(65, 29, 'bed'); furn(63, 31, 'table', 'candle'); furn(65, 32, 'shelf', 'jars');
    furn(45, 65, 'bed'); furn(47, 65, 'table', 'books'); furn(49, 66, 'plant');
    furn(64, 66, 'pots'); furn(64, 67, 'chest');
    furn(75, 62, 'bed'); furn(78, 60, 'fireplace'); furn(77, 62, 'table', 'candle'); furn(76, 62, 'chair', 'e'); furn(78, 62, 'shelf', 'books'); furn(75, 60, 'plant');
    rugs.push([76, 60, 2, 2, '#6a3a5a']);
    // the fountain in the very middle of the square, ringed by the four market stalls: it stands where four tiles meet
    // and fills all four
    { const f = put(56, 46, 'fountain', 'mid'); for (const [x, y] of [[57, 46], [56, 47], [57, 47]]) put(x, y, 'fountainpart').part = f; }
    npcSpawns.push(['elder', 58, 45], ['banker', 48, 40], ['shopkeeper', 63, 39], ['smith', 65, 54], ['cook', 44, 53], ['tanner', 73, 54], ['fisher', 59, 69]);
    // folk to talk to (and, for the light-fingered, to rob): villagers in the square, farmers in the fields, guards on watch
    npcSpawns.push(['villager', 57, 49, 'villager'], ['villager', 54, 47, 'villager2'], ['villager', 60, 46, 'villager3'],
      ['farmer', 82, 40, 'farmer'], ['farmer', 86, 37, 'farmer2'], ['guard', 49, 45, 'guard'], ['guard', 70, 47, 'guard']);
    // --- the island's teachers: one for every skill, each where that skill is learned ---
    // a Woodsman's Camp cleared in the West Woods, for woodcutting, firemaking and fletching
    ellipse(19, 44, 3.4, 2.4, (x, y, v) => { if (v < 1 && get(x, y) !== T.WATER) set(x, y, T.PATH); });
    road([[19, 47], [19.5, 50.5]], .55);
    // and a footpath east from the camp, over the creek, to join the main road into the village
    road([[22, 44], [27, 44.5], [30.5, 46], [34, 47.5]], .6);
    put(19, 43, 'fire'); put(16, 42, 'tent', '#7a5a3a'); put(22, 42, 'woodpile'); put(23, 45, 'rack');
    // Joiner Rowan's woodworking bench on the west side of the camp
    put(15, 44, 'workbench'); put(14, 46, 'sign', "Woodworking lessons from Joiner Rowan."); reserved.add(idx(15, 44)); reserved.add(idx(14, 46));
    npcSpawns.push(['guide', 53, 48], ['forester', 21, 46], ['firekeeper', 17, 45], ['bowyer', 20, 41], ['joiner', 16, 44], ['instructor', 35, 57], ['archer', 38, 60],
      ['miner', 54, 21], ['priest', 49, 29], ['thief', 59, 48], ['forager', 17, 58]);
    npcSpawns.forEach(([, x, y]) => reserved.add(idx(x, y)));
    // --- farm ---
    for (let x = 72; x <= 90; x++) { put(x, 30, 'fence'); if (x !== 76 && x !== 85) put(x, 43, 'fence'); }
    for (let y = 31; y < 43; y++) { put(72, y, 'fence').v = 1; put(81, y, 'fence').v = 1; put(90, y, 'fence').v = 1; }
    // the west pen is the allotments, in through its gate off the main road; the east pen is split, the hens to the
    // north and the cows to the south round their pond, in through the bottom gate
    for (let x = 82; x <= 89; x++) put(x, 36, 'fence');
    // a gate into the cows' field off the road, and one into the hens' pen from the allotments, by the planting patches
    put(85, 43, 'gate'); put(81, 33, 'gate');
    for (let y = 30; y <= 43; y++) for (let x = 72; x <= 90; x++) if (get(x, y) === T.FLOWER) set(x, y, T.GRASS);
    mobs('chicken', [[83, 33], [85, 32], [87, 34], [88, 32], [84, 35]]);
    mobs('cow', [[83, 38], [85, 41], [89, 41], [84, 39]]);
    mobs('rat', [[50, 61], [54, 63], [60, 62], [66, 64]]);
    mobs('dummy', [[33, 54], [35, 54], [33, 57]]); mobs('sparpost', [[35, 59]]); mobs('target', [[37, 54], [39, 54], [38, 56]]);
    // --- the goblin camps ---
    // Redfang Camp, the big one east of the farm: a stake wall with two gates, lookout towers, and the chief's hut
    mobs('goblin', [[86, 17], [88, 14], [91, 16], [94, 18], [87, 20], [90, 21]]);
    mobs('goblin', [[84, 17], [91, 12]]); // (the brutes and shamans hold the warcamp in the Southreach)
    // the chief by his hut: on the island a little tougher than his goblins, not his full mainland strength (the trial's last fight)
    { const def = Object.assign({}, MOBS.goblin_chief, { lvl: 7, hp: 22, att: 5, def: 5, max: 2, wander: 2, respawn: 60, chief: true, drops: [['bones', 1, 1, 1], ['coins', 20, 45, 1]], desc: 'The Redfang chief, in his tin crown. Tougher than his goblins: bring food.' });
      mobSpawns.push({ type: 'goblin_chief', x: 92, y: 14, def }); reserved.add(idx(92, 14)); }
    const camp = [];
    const free = (x, y) => inb(x, y) && !objs[idx(x, y)] && !reserved.has(idx(x, y)) && get(x, y) !== T.WATER;
    const cput = (x, y, t, k) => free(x, y) ? put(x, y, t, k) : null;
    function palisade(cx, cy, rx, ry, gates, gap) {
      ellipse(cx, cy, rx, ry, (x, y, v) => {
        if (v < 1 || v >= 1.24 || !free(x, y) || gates.some(([gx, gy]) => Math.abs(x - gx) + Math.abs(y - gy) <= 1)) return;
        if (gap && gap(x, y)) return;
        const t = get(x, y); if (t === T.SAND || t === T.GRASS || t === T.FLOWER || t === T.PATH) camp.push(put(x, y, 'stake'));
      });
    }
    palisade(90, 17, 8.5, 6.5, [[81, 19], [90, 24]]);
    put(90, 18, 'fire', 'spit');
    [[93, 12, ''], [94, 12, 'part'], [93, 13, 'part'], [94, 13, 'part']].forEach(([x, y, k]) => put(x, y, 'gobhut', k));
    put(95, 13, 'gob_chest');
    cput(80, 16, 'gobtower'); cput(92, 25, 'gobtower');
    cput(86, 13, 'totem'); cput(95, 21, 'totem');
    cput(84, 14, 'tent', '#7a4a3a'); cput(85, 21, 'tent', '#6a7a3a'); cput(97, 17, 'tent', '#7a6a3a');
    cput(87, 23, 'cage'); cput(92, 20, 'drum'); cput(95, 16, 'rack');
    cput(83, 19, 'bonepile'); cput(89, 11, 'bonepile'); cput(97, 19, 'bonepile'); cput(86, 20, 'bonepile');
    // torches on poles inside the wall, lighting the camp at night
    cput(84, 17, 'torch', 'post'); cput(88, 13, 'torch', 'post'); cput(96, 19, 'torch', 'post'); cput(92, 22, 'torch', 'post');
    cput(83, 16, 'banner', '#a83c3c'); cput(83, 20, 'banner', '#a83c3c'); cput(88, 23, 'banner', '#a83c3c'); cput(92, 23, 'banner', '#a83c3c');
    cput(87, 11, 'crate'); cput(88, 11, 'barrel'); cput(96, 20, 'crate');
    // Mudfoot Camp, a smaller, scruffier camp by the south-east shore, its stake wall half fallen down
    mobs('goblin', [[84, 73], [88, 72], [85, 76], [89, 76], [87, 70]]);
    palisade(86, 74, 6.5, 5, [[86, 68]], (x, y) => (x * 7 + y * 3) % 5 === 0);
    put(86, 74, 'fire'); put(90, 73, 'gob_chest');
    cput(82, 72, 'tent', '#5a6a3a'); cput(90, 76, 'tent', '#6a4a3a'); cput(84, 78, 'tent', '#7a6a4a');
    cput(83, 70, 'totem'); cput(88, 78, 'bonepile'); cput(81, 75, 'bonepile'); cput(89, 70, 'drum'); cput(85, 71, 'banner', '#4a6a3a'); cput(87, 71, 'banner', '#4a6a3a');
    cput(91, 74, 'cage');
    put(17, 76, 'fire'); put(14, 74, 'crate'); put(20, 78, 'barrel');
    // --- mine ---
    ellipse(58, 14, 15, 7, (x, y, v) => {
      if (v >= .92 || get(x, y) !== T.ROCKY || (x >= 55 && x <= 59) || rand() > .13) return;
      put(x, y, 'rock', (x < 55 ? x < 51 : (x * 7 + y * 3) % 2) ? 'copper' : 'tin');
    });
    // one silver and one gold vein, too deep to mine on the island (js/crafts.js): the coach points them out
    // (and two clay rocks, for the potters at the masonry bench)
    [[63, 11, 'silver'], [50, 16, 'gold'], [65, 15, 'clay'], [48, 12, 'clay']].forEach(([cx, cy, k]) => {
      for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx, y = cy + dy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || (x >= 55 && x <= 59) || get(x, y) !== T.ROCKY) continue;
        const o = objs[idx(x, y)]; if (o && o.t !== 'rock') continue;
        put(x, y, 'rock', k); return;
      }
    });
    // --- fishing spots ---
    [53, 57, 61].forEach(x => { for (let y = 62; y < 80; y++) if (get(x, y) === T.WATER) { put(x, y, 'fish', 'net'); break; } });
    [75, 78, 81].forEach(y => { for (let x = 36; x < 60; x++) if (get(x, y) === T.WATER) { put(x, y, 'fish', 'net'); break; } });
    put(110, 47, 'fish', 'net'); put(107, 49, 'fish', 'net');
    // --- decorations: things that make the island feel lived in (most can only be examined) ---
    const NO_DECO = new Set([T.PATH, T.COBBLE, T.BRIDGE, T.WOOD, T.STONE, T.WALL, T.WATER, T.VOID]);
    const deco = (x, y, t, k) => (!inb(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || NO_DECO.has(get(x, y))) ? null : put(x, y, t, k);
    // village: lamp posts along the roads that light up at night, signposts, benches, a market and log piles
    for (let i = 0, d = 0; i < MAIN.length - 1; i++) {
      const [ax, ay] = MAIN[i], [bx, by] = MAIN[i + 1], L = Math.hypot(bx - ax, by - ay);
      for (let u = 0; u < L; u += 1) { d++; if (d % 8 || ax + (bx - ax) * u / L < 30 || ax + (bx - ax) * u / L > 96) continue;
        const px = ax + (bx - ax) * u / L, py = ay + (by - ay) * u / L, side = (d / 8) % 2 ? 1 : -1, nx = -(by - ay) / L * side, ny = (bx - ax) / L * side;
        for (const off of [2, 2.6, 3.2]) if (deco(Math.round(px + nx * off), Math.round(py + ny * off), 'lamp')) break; }
    }
    [[55, 21], [60, 20], [57, 33], [55, 58], [59, 66], [53, 38]].forEach(([x, y]) => deco(x, y, 'lamp'));
    for (const [x, y, t, k] of deco_later) deco(x, y, t, k);
    deco(54, 51, 'sign', 'North: the square. West: the Practice Yard. South: Kettleby and the south shore.'); deco(98, 50, 'sign', 'East: the dock and Harbourmaster Quint. West: Emberhollow.'); deco(59, 35, 'sign', 'North: the mine. East: the farm. South: the square.');
    deco(21, 49, 'sign', "Woodsman's Camp. Lessons in Woodcutting, Firemaking and Fletching."); deco(41, 55, 'sign', 'Practice Yard. Lessons in Attack, Strength, Defence, Hitpoints and Ranged.');
    deco(53, 22, 'sign', 'The Mine. Mining lessons from Miner Dunn.'); deco(52, 36, 'sign', 'The Chapel. Prayer lessons from Brother Oswin.');
    deco(60, 59, 'sign', 'Mirror Lake. Fishing lessons from Old Gil.');
    deco(54, 41, 'statue');
    put(59, 43, 'bench'); put(52, 49, 'bench');
    deco(52, 41, 'woodpile'); deco(53, 53, 'woodpile'); deco(69, 57, 'woodpile'); deco(41, 43, 'woodpile');
    // the market: four stalls in a ring around the fountain, well out in the open square away from the house walls, their counters turned in to the square,
    // each with its stallholder standing behind it on the outside
    const SQ = [56.5, 46.5];
    [[54, 45, '#3f7a5a', 'stall1'], [59, 45, 'baker', 'stall2'], [54, 48, 'trinkets', 'stall1'], [59, 48, 'cloth', 'stall3']] /* (only the fruit stall can be stolen from on the island) */.forEach(([x, y, k, look]) => {
      objs[idx(x, y)] = null; put(x, y, 'stall', k);
      const ax = x - SQ[0], ay = y - SQ[1], al = Math.hypot(ax, ay);
      let best = null, bs = -9;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const tx = x + a, ty = y + b; if ((a || b) && !blocked(tx, ty) && !reserved.has(idx(tx, ty))) { const sc = (a * ax + b * ay) / al / Math.hypot(a, b); if (sc > bs) { bs = sc; best = [tx, ty]; } } }
      if (best) { reserved.add(idx(...best)); npcSpawns.push(look ? ['stallholder', best[0], best[1], look] : ['gemtrader', best[0], best[1]]); }
    });
    // --- more life in the village ---
    put(65, 44, 'noticeboard'); put(66, 44, 'taskboard'); put(66, 50, 'toolboard'); // the toolmaker board by the smithy door // the island task board: everything to do before you leave
    // banners around the square, and barrels and crates outside the shops
    [[52, 45], [62, 45], [51, 50], [61, 52]].forEach(([x, y], i) => { if (!objs[idx(x, y)] && !reserved.has(idx(x, y))) put(x, y, 'banner', ['#a83c3c', '#3f6aa8', '#c9a23a', '#3f7a5a'][i]); });
    // goods kept in little yards beside the buildings that use them, grouped the way someone would actually stack them:
    // the general store's stock by its side wall, the inn's barrels round the back, the smithy's fuel and crates by its yard
    [[66, 43, 'crate', 'pair'], [67, 43, 'crate', 'stack'], [68, 43, 'barrel', 'three'], [69, 43, 'sacks'],
     [41, 50, 'barrel', 'three'], [41, 51, 'crate', 'stack'], [40, 51, 'sacks'], [40, 50, 'barrel'],
     [69, 50, 'orepile', 'coal'], [70, 50, 'crate', 'stack'], [69, 51, 'barrel']].forEach(([x, y, t, k]) => deco(x, y, t, k));
    // cottage gardens: vegetable beds behind clipped hedges, and washing hung out to dry
    const garden = (x0, y0, w, h, gate) => {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const edge = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1;
        if (edge) { if (!(gate && gate[0] === x && gate[1] === y)) deco(x, y, 'hedge'); }
        else deco(x, y, 'crop', ['cabbage', 'carrot', 'pumpkin'][(x + y) % 3]);
      }
    };
    garden(65, 62, 7, 4, [68, 62]); garden(74, 64, 6, 4, [76, 64]); garden(38, 63, 5, 5, [42, 65]);
    deco(64, 63, 'washline'); deco(72, 59, 'washline'); deco(43, 69, 'washline'); deco(67, 33, 'washline');
    deco(80, 60, 'woodpile'); deco(73, 63, 'well');
    deco(70, 52, 'cart'); deco(60, 33, 'cart');
    // a small graveyard beside the chapel, behind a fence
    for (let x = 40; x <= 44; x++) { put(x, 27, 'fence'); if (x !== 42) put(x, 35, 'fence'); }
    for (let y = 28; y < 35; y++) put(40, y, 'fence').v = 1;
    [[41, 29], [43, 29], [41, 31], [43, 31], [41, 33], [43, 33]].forEach(([x, y]) => deco(x, y, 'grave'));
    // an old ruined watchtower out in Wolf Run
    [[22, 19], [23, 19], [25, 19], [22, 20], [22, 22], [25, 21], [25, 22], [23, 22]].forEach(([x, y]) => deco(x, y, 'ruin'));
    // a practice yard west of the village, for learning to fight
    deco(36, 61, 'rack'); deco(32, 60, 'rack');
    // farm: a windmill, a vegetable patch with a scarecrow, hay, a trough, a hen house and beehives
    [[77, 25], [78, 25], [77, 26], [78, 26]].forEach(([x, y], i) => deco(x, y, 'windmill', i ? 'part' : ''));
    // the allotments (the west pen): garden patches for the lesson at the top, the farm's own rows of cabbages,
    // carrots and pumpkins below, with a scarecrow, either side of the path up from the gate
    for (let y = 38; y <= 42; y++) for (const x of [73, 74, 78, 79, 80]) if (!(x === 79 && y === 40)) deco(x, y, 'crop', ['cabbage', 'carrot', 'pumpkin'][(y + (x > 76 ? 1 : 0)) % 3]);
    deco(79, 40, 'scarecrow');
    deco(82, 42, 'haybale'); deco(83, 42, 'haybale', 'stack'); deco(82, 41, 'haybale'); deco(85, 38, 'trough'); deco(82, 31, 'coop');
    deco(70, 35, 'hive'); deco(70, 38, 'hive'); deco(69, 36, 'hive'); deco(71, 41, 'well');
    // the coast: a lighthouse above the dock, a net drying by the lake, a cart at the mine
    deco(98, 42, 'lighthouse'); deco(60, 65, 'netrack'); deco(60, 19, 'cart', 'mine');
    // camps
    deco(12, 75, 'tent', '#6a3a3a'); deco(18, 80, 'tent', '#4a4a5a'); deco(22, 75, 'rack');
    // --- detail pass: the village and the places each skill is learned ---
    // `place` may also stand on a path or a camp clearing (but never on a road's centre, a door or a reserved spot)
    const place = (x, y, t, k) => (!inb(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || [T.WATER, T.VOID, T.WALL, T.BRIDGE, T.COBBLE].includes(get(x, y))) ? null : put(x, y, t, k);
    // flower tubs round the edge of the market square, and sacks of grain and flour outside the shops and the mill
    [[51, 48], [50, 49], [62, 49], [63, 49], [59, 42], [54, 42], [64, 45], [61, 43], [52, 43], [65, 48], [47, 47], [49, 48]].forEach(([x, y]) => deco(x, y, 'planter'));
    [[79, 25], [79, 26], [80, 25]].forEach(([x, y]) => deco(x, y, 'sacks')); deco(80, 26, 'barrel');
    deco(74, 63, 'bucket'); deco(72, 41, 'bucket');
    // the Woodsman's Camp: a chopping block with the axe left in it, sawn rounds, a sawhorse
    place(21, 43, 'chopblock'); place(17, 46, 'sawhorse'); place(23, 43, 'stump'); place(15, 44, 'woodpile');
    // the mine: heaps of each kind of ore by the shaft, picks left against a crate, lanterns on posts, a rail line
    [[56, 11, 'copper'], [60, 11, 'iron'], [55, 13, 'tin'], [61, 13, 'coal']].forEach(([x, y, k]) => place(x, y, 'orepile', k));
    place(57, 12, 'picks'); place(61, 19, 'crate', 'stack'); place(61, 20, 'barrel'); place(59, 20, 'crate', 'pair'); [[54, 10], [62, 10], [52, 17], [64, 17], [58, 18]].forEach(([x, y]) => place(x, y, 'minelamp'));
    // the smithy: a quenching trough by the furnace and ore waiting to be smelted
    furn(63, 55, 'quench'); furn(67, 53, 'orepile', 'iron');
    // Mirror Lake and the dock: crates of the day's catch, buckets, creels and lobster pots
    [[55, 70, 'fishcrate'], [56, 70, 'fishcrate'], [55, 71, 'lobsterpot'], [54, 70, 'bucket']].forEach(([x, y, t]) => deco(x, y, t));
    // the dock: lobster pots stacked at the end of the quay, and cargo waiting to go aboard
    [[99, 45, 'lobsterpot'], [99, 46, 'lobsterpot'], [98, 45, 'fishcrate'], [98, 46, 'crate', 'pair'], [97, 49, 'crate', 'stack'], [96, 49, 'barrel', 'three'], [97, 50, 'crate']].forEach(([x, y, t, k]) => place(x, y, t, k));
    // the Practice Yard: hay stacked behind the targets to catch stray arrows
    [[37, 53], [38, 53, 'stack'], [39, 53]].forEach(([x, y, k]) => deco(x, y, 'haybale', k));
    // the farm and the chapel: a seed sack by the scarecrow, candles left at the graves
    deco(75, 37, 'sacks'); [[42, 29], [42, 33]].forEach(([x, y]) => deco(x, y, 'candles'));
    // a ring of old standing stones in the Old Grove
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; deco(Math.round(15 + Math.cos(a) * 3.4), Math.round(9 + Math.sin(a) * 3), 'menhir'); }
    // boulders and fallen logs out in the wilds (their own dice, so the trees stay where they were)
    const drand = Art.rng(4242);
    for (let y = 0; y < OH; y++) for (let x = 0; x < 140; x++) {
      const village = x > 30 && x < 82 && y > 24 && y < 70, farm = x >= 66 && x <= 92 && y >= 22 && y <= 46;
      if (village || farm || get(x, y) !== T.GRASS) continue;
      const q = drand();
      if (q < .005) deco(x, y, 'boulder'); else if (q < .008 && x < 44) deco(x, y, 'log');
    }
    // --- trees and bushes ---
    const nearPath = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const t = get(x + a, y + b); return t === T.PATH || t === T.COBBLE || t === T.BRIDGE || t === T.WOOD || t === T.STONE || t === T.WALL; });
    for (let y = 0; y < OH; y++) for (let x = 0; x < 140; x++) {
      if (get(x, y) !== T.GRASS || objs[idx(x, y)] || reserved.has(idx(x, y)) || nearPath(x, y)) continue;
      const lake = ((x - 58) / 15) ** 2 + ((y - 78) / 7) ** 2, village = x > 32 && x < 82 && y > 24 && y < 70, farm = x >= 70 && x <= 92 && y >= 28 && y <= 45;
      const camp = ((x - 17) / 7) ** 2 + ((y - 76) / 6) ** 2 < 1 || ((x - 19) / 5) ** 2 + ((y - 44) / 3.8) ** 2 < 1, yard = (x >= 31 && x <= 41 && y >= 52 && y <= 62) || ((x - 15) / 4.6) ** 2 + ((y - 9) / 4.2) ** 2 < 1, q = rand();
      if (lake < 2.1 && x < 52) { if (q < .3) put(x, y, 'tree', 'willow'); continue; }
      if (yard) continue;
      if (x < 40 && !camp) {
        if (q < .15) put(x, y, 'tree', x < 13 ? (rand() < .4 ? 'yew' : 'maple') : x < 24 ? (y < 44 && rand() < .55 ? 'maple' : 'oak') : x < 32 ? (rand() < .6 ? 'oak' : 'tree') : 'tree');
      } else if (!village && !farm && !camp) { if (q < .028) put(x, y, 'tree', rand() < .2 ? 'oak' : 'tree'); else if (q < .04) put(x, y, 'bush'); }
    }
    // --- the wilds, filled in: ponds, brambles, mushroom rings, stumps, a wolf den, a hunter's camp and an old shrine ---
    const clear = (x, y) => { const o = objs[idx(x, y)]; if (o && (o.t === 'tree' || o.t === 'bush')) objs[idx(x, y)] = null; };
    const pond = (cx, cy, rx, ry) => ellipse(cx, cy, rx, ry, (x, y, v) => { if (v < 1 && get(x, y) === T.GRASS || v < 1 && get(x, y) === T.FLOWER) { clear(x, y); set(x, y, T.WATER); } else if (v < 1.5 && get(x, y) !== T.WATER) clear(x, y); });
    pond(11, 62, 2.6, 1.8); pond(33, 31, 2, 1.5); pond(80, 84, 3, 2);
    const wrand = Art.rng(9090), wild = (x, y) => !(x > 30 && x < 82 && y > 24 && y < 70) && !(x >= 66 && x <= 99 && y >= 8 && y <= 46);
    for (let y = 6; y < OH - 6; y++) for (let x = 6; x < 100; x++) {
      if (!wild(x, y) || get(x, y) !== T.GRASS) continue;
      const q = wrand();
      if (q < .006) deco(x, y, 'berrybush'); else if (q < .010 && x < 45) deco(x, y, 'stump'); else if (q < .013) deco(x, y, 'mushrooms'); else if (q < .016) deco(x, y, 'rockpile');
      else if (q < .0185) deco(x, y, 'herbpatch'); else if (q < .0205) deco(x, y, 'nutbush'); else if (q < .0222) deco(x, y, 'flowerpatch'); else if (q < .0236 && (x > 60 || y > 60)) deco(x, y, 'crabtree');
    }
    // Forager's Glade: a clearing in the south-west woods with one of everything a beginner can pick
    ellipse(14, 58, 4.2, 3.2, (x, y, v) => { if (v < 1) clear(x, y); });
    [[12, 56, 'berrybush'], [15, 55, 'berrybush'], [11, 59, 'berrybush'], [15, 60, 'mushrooms'], [16, 61, 'mushrooms'], [10, 57, 'herbpatch'], [14, 57, 'herbpatch'], [12, 59, 'nutbush'], [17, 55, 'flowerpatch']]
      .forEach(([x, y, t]) => { clear(x, y); deco(x, y, t); });
    clear(18, 59); deco(18, 59, 'sign', "Forager's Glade. Foraging lessons from Forager Wren."); clear(16, 57); deco(16, 57, 'basket');
    // wild crab apple trees out on the eastern meadows and the northern hills
    [[83, 56], [94, 56], [96, 63], [81, 66], [93, 66], [76, 9], [84, 7], [70, 11], [42, 86], [30, 84]].forEach(([x, y]) => { clear(x, y); deco(x, y, 'crabtree'); });
    // emberroot grows only among the standing stones of the Old Grove
    [[12, 7], [18, 8], [13, 11], [17, 11], [15, 6]].forEach(([x, y]) => { clear(x, y); if (!objs[idx(x, y)]) put(x, y, 'emberroot'); });
    // Wolf Run: the wolves' den under a heap of rocks, with gnawed bones about it
    deco(9, 18, 'den'); deco(11, 19, 'bonepile'); deco(8, 21, 'bonepile'); deco(13, 17, 'rockpile'); deco(7, 16, 'rockpile');
    // an old hunter's lean-to in the West Woods, with snares set around it
    clear(9, 40); deco(9, 40, 'hunterhut'); clear(11, 41); deco(11, 41, 'rack'); clear(8, 43); deco(8, 43, 'trap'); clear(12, 38); deco(12, 38, 'trap'); clear(10, 42); deco(10, 42, 'woodpile');
    // the shrine at the heart of the standing stones in the Old Grove still answers prayers
    put(15, 9, 'shrine');
    // a wagon stuck in the mud on the way to Mudfoot, and a signpost at the fork
    deco(91, 58, 'wagon'); deco(90, 50, 'sign', 'South: Mudfoot Camp. Goblins! Turn back.'); deco(78, 22, 'sign', 'East: Redfang Camp. Goblins! Turn back.');
    // the bandits have put up a rough stake wall too
    for (const [x, y] of [[11, 72], [12, 71], [13, 71], [23, 72], [24, 73], [24, 77], [23, 79], [11, 79], [12, 80]]) if (!objs[idx(x, y)] && !reserved.has(idx(x, y)) && get(x, y) !== T.WATER) put(x, y, 'stake');
    deco(10, 76, 'wagon');
    // --- the newer skills' places ---
    // Pondside Course: an agility course looping round the little pond west of the chapel
    for (let y = 22; y <= 35; y++) for (let x = 28; x <= 37; x++) { const o = objs[idx(x, y)]; if (o && o.t !== 'fence') objs[idx(x, y)] = null; }
    for (const cid in COURSES) for (const ob of COURSES[cid].obs) {
      const [x, y] = ob.at, o = put(x, y, ob.t, ob.k); o.agil = ob;
      [ob.from, ...ob.path].forEach(([a, b]) => reserved.add(idx(a, b)));
      if (ob.t === 'agilog') { const n = +ob.k.slice(1), [dx, dy] = ob.k[0] === 'e' ? [1, 0] : [0, -1]; for (let i = 1; i < n; i++) put(x + dx * i, y + dy * i, 'agilpart').part = o; }
    }
    const spawn = (...l) => l.forEach(n => { npcSpawns.push(n); reserved.add(idx(n[1], n[2])); });
    spawn(['runner', 31, 27]); deco(28, 25, 'sign', 'Pondside Course. Agility lessons from Coach Pell. Log, net, rope, wall, log!');
    // the apothecary's herb garden, between the chapel and the road
    spawn(['apothecary', 53, 30]);
    // her working corner by the chapel wall: the mixing bench in front of her, the potion shelf and a basket of cuttings
    // beside it, a cauldron simmering on her left; drying racks hung with herbs behind, and raised beds of herbs to the
    // south with a path down the middle
    deco(53, 29, 'herbtable'); deco(52, 28, 'potshelf'); deco(54, 28, 'basket'); deco(52, 30, 'brewpot'); deco(52, 31, 'bucket');
    deco(53, 26, 'dryrack'); deco(54, 26, 'dryrack'); deco(52, 26, 'sacks');
    for (const [x, y] of [[52, 32], [52, 33], [52, 34], [54, 32], [54, 33], [54, 34]]) deco(x, y, 'herbbed');
    deco(55, 34, 'compost'); deco(55, 32, 'planter');
    deco(55, 30, 'sign', 'Herb garden. Herblore lessons from Apothecary Sorrel.');
    // the allotments, the farm's west pen: free garden patches for anyone who will tend them
    spawn(['gardener', 77, 35]);
    for (const [x, y] of [[73, 32], [75, 32], [73, 34], [75, 34], [78, 32], [80, 32], [78, 34], [80, 34]]) deco(x, y, 'patch');
    deco(73, 36, 'compost'); deco(80, 36, 'bucket'); deco(80, 31, 'sacks'); deco(73, 31, 'barrel');
    deco(77, 44, 'sign', 'The allotments. Farming lessons from Gardener Tamsin. Free patches for all.');
    // magic at the Practice Yard: warding posts to cast at, and the mage who sells runes
    mobs('spellpost', [[40, 56], [40, 59]]); spawn(['mage', 41, 57]);
    // --- the latest skills' places ---
    const wipe = (x, y) => { const o = objs[idx(x, y)]; if (o && o.t !== 'fence') objs[idx(x, y)] = null; };
    // the Rune Circle west of the mine: essence rocks in the middle of a ring of old standing stones, the gale altar at its head
    ellipse(39, 11, 5.2, 4.6, (x, y, v) => { if (v < 1) wipe(x, y); });
    [[38, 10], [40, 10], [39, 12]].forEach(([x, y]) => put(x, y, 'rock', 'essence'));
    for (const k in RC_AT) { const [x, y] = RC_AT[k]; if (y < 96) { wipe(x, y); put(x, y, 'runealtar', k); } }
    wipe(42, 14); put(42, 14, 'runebench'); // (the runic workbench, for charging staves)
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .35, x = Math.round(39 + Math.cos(a) * 4.4), y = Math.round(11 + Math.sin(a) * 3.8);
      if (!objs[idx(x, y)] && !reserved.has(idx(x, y)) && Math.hypot(x - 39, y - 8) > 1.5 && Math.hypot(x - 39, y - 15) > 1.5 && Math.hypot(x - 42, y - 14) > 1.2) put(x, y, 'menhir'); }
    spawn(['runewright', 39, 15]); deco(34, 11, 'sign', 'The Rune Circle. Runecrafting lessons from Runewright Corvin.');
    // Hunter: the old lean-to in the West Woods gets its huntsman back
    wipe(10, 38); spawn(['huntsman', 10, 38]); wipe(7, 39); deco(7, 39, 'sign', "Hunter's lean-to. Hunter lessons from Huntsman Brack.");
    // Slayer: the slayer master keeps the north-west corner of the Practice Yard; gloom crawlers lurk in the tunnel below the mine
    wipe(SLAYER_AT[0], SLAYER_AT[1]); spawn(['slayer', SLAYER_AT[0], SLAYER_AT[1]]); wipe(31, 51); deco(31, 51, 'sign', 'Slayer Master Vey. Tasks, rewards, and Slayer lessons.');
    // the homestead plot east of the village: a paved floor with a space for each piece of furniture
    for (let y = 51; y <= 56; y++) for (let x = 81; x <= 85; x++) { wipe(x, y); set(x, y, T.STONE); }
    // (no marked squares: you make a crafting bench and set it and your furniture down where you like, see skills2.js)
    spawn(['builder', 80, 54]); wipe(80, 52); deco(80, 52, 'sign', 'Building yard. Construction lessons from Builder Moss. Saw at the sawhorse, build at your own crafting bench.'); wipe(80, 57); deco(80, 57, 'lumber'); wipe(79, 56); put(79, 56, 'sawhorse');
    // the practice pit, west of the Practice Yard: a fenced square of rats that bite first (see PIT in game.js)
    for (let y = 52; y <= 58; y++) for (let x = 21; x <= 25; x++) { wipe(x, y); set(x, y, y === 52 || y === 58 || x === 21 || x === 25 ? T.GRASS : T.SAND); }
    for (let x = 21; x <= 25; x++) { if (x !== 23) put(x, 52, 'fence'); put(x, 58, 'fence'); }
    for (let y = 53; y <= 57; y++) { put(21, y, 'fence').v = 1; put(25, y, 'fence').v = 1; }
    wipe(19, 52); deco(19, 52, 'sign', 'The practice pit. The rats in here bite first. Get knocked out and you wake at the gate with everything you had.');
    { const def = Object.assign({}, MOBS.rat, { name: 'Pit rat', lvl: 1, max: 1, aggro: true, pit: true, respawn: 15, drops: [['bones', 1, 1, 1]], desc: 'A rat kept for practice. It bites first, but not hard.' });
      [[22, 54], [24, 55], [23, 57]].forEach(([x, y]) => { mobSpawns.push({ type: 'rat', x, y, def }); reserved.add(idx(x, y)); }); }
    // --- the newest skills' places ---
    const isLand = (x, y) => [T.GRASS, T.FLOWER, T.SAND, T.PATH].includes(get(x, y));
    const onLand = (x, y, t, k) => isLand(x, y) && !objs[idx(x, y)] ? put(x, y, t, k) : null;
    const atSea = (x, y, t, k) => get(x, y) === T.WATER && !objs[idx(x, y)] ? put(x, y, t, k) : null;
    // a footpath that clears its own way through the trees, and bridges any water it crosses
    const footpath = pts => { road(pts, .75); for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3); for (let k = 0; k <= n; k++) { const px = ax + (bx - ax) * k / n, py = ay + (by - ay) * k / n; for (let y = Math.floor(py - .75); y <= py + .75; y++) for (let x = Math.floor(px - .75); x <= px + .75; x++) if ((x - px) ** 2 + (y - py) ** 2 <= .5625) wipe(x, y); } } };
    // Sailing: Shipwright Odell and his slipway by the east dock, and a mooring at the end of the quay
    wipe(96, 46); spawn(['shipwright', 96, 46]); spawn(['harbourmaster', 100, 47]); // she signs you off the island wipe(95, 44); deco(95, 44, 'slipway'); wipe(94, 46); deco(94, 46, 'sign', 'The east dock. Sailing lessons, boats and cargo runs from Shipwright Odell.');
    const berth = (id, name, x, y, land, sea) => { objs[idx(x, y)] = null; put(x, y, 'berth', id); BERTHS[id] = { name, land, sea, at: [x, y] }; reserved.add(idx(land[0], land[1])); reserved.add(idx(sea[0], sea[1])); };
    berth('dock', 'the east dock', 104, 49, [104, 48], [104, 50]);
    { const t = []; for (let y = 44; y <= 46; y++) for (let x = 101; x <= 109; x++) t.push([x, y]); moorShip(105, 45, 'ew', t); }
    // three islets out in the eastern sea, each with a mooring on its west shore, a jetty store and a cairn
    for (const k in ISLES) {
      const I = ISLES[k], [cx, cy] = I.at, [rx, ry] = I.r;
      ellipse(cx, cy, rx, ry, (x, y, v) => { const w = v + Math.sin(x * 1.7 + y * .9) * .08; if (w < .5) set(x, y, (x * 7 + y * 13) % 23 ? T.GRASS : T.FLOWER); else if (w < 1) set(x, y, T.SAND); });
      let lx = Math.floor(cx - rx * 1.6); while (get(lx, cy) === T.WATER) lx++;
      berth(k, I.name, lx - 1, cy, [lx, cy], [lx - 2, cy]);
      onLand(lx + 1, cy + 1, 'cargodrop', k); onLand(cx, cy - 1, 'seamark', k);
    }
    { const [gx, gy] = ISLES.gull.at; onLand(gx + 2, gy + 1, 'gullnest'); onLand(gx + 1, gy - 1, 'gullnest'); onLand(gx - 1, gy + 1, 'gullnest'); }
    { const [tx, ty] = ISLES.tern.at; onLand(tx + 2, ty - 1, 'tree', 'oak'); onLand(tx + 2, ty + 1, 'tree', 'oak'); onLand(tx, ty + 1, 'tree', 'oak'); onLand(tx + 3, ty, 'tree', 'tree'); }
    { const [lx, ly] = ISLES.lantern.at; onLand(lx + 2, ly - 2, 'lighthouse'); onLand(lx + 1, ly + 1, 'digspot', 'cache'); onLand(lx + 3, ly + 1, 'digspot', 'cache'); onLand(lx - 1, ly + 2, 'digspot', 'cache'); }
    // wrecks to salvage, buoys to chart, and buoys marking where the deeper waters start
    for (const [x, y, k] of [[106, 34, 'drift'], [110, 62, 'drift'], [104, 84, 'drift'], [112, 10, 'drift'], [113, 79, 'drift'], [121, 28, 'merchant'], [120, 86, 'merchant'], [131, 58, 'warship'], [135, 14, 'warship'], [134, 86, 'galleon']]) atSea(x, y, 'wreck', k);
    for (const [x, y, k] of [[108, 8, 'seal'], [107, 90, 'narrows'], [122, 52, 'whale'], [132, 6, 'north'], [137, 76, 'shoal']]) atSea(x, y, 'seamark', k);
    for (const z of [2, 3]) for (let y = 3; y < H - 3; y += 7) atSea(ZONE_X[z], y, 'zonebuoy', z);
    // Archaeology: the Barrow Field, south of the West Woods, with Antiquarian Fenn's camp at its north end
    ellipse(34, 84, 7, 3.8, (x, y, v) => { if (v < 1) { wipe(x, y); if (get(x, y) === T.FLOWER) set(x, y, T.GRASS); } });
    for (const [x, y, w, h] of [[27, 83, 4, 3], [32, 82, 3, 1], [32, 86, 3, 1], [36, 82, 3, 1], [35, 84, 6, 1], [37, 86, 3, 1]]) rect(x, y, w, h, T.PATH);
    for (const [x, y, k] of [[28, 83, 'midden'], [28, 85, 'midden'], [30, 84, 'midden'], [32, 82, 'midden'], [34, 82, 'midden'], [33, 86, 'midden'], [37, 82, 'midden'], [38, 86, 'midden']]) put(x, y, 'digspot', k);
    [[30, 80], [29, 80], [27, 81], [32, 80], [26, 83], [39, 81], [31, 86], [41, 86]].forEach(([x, y]) => wipe(x, y));
    spawn(['antiquarian', 31, 81]); deco(27, 81, 'tent', '#a8834a'); deco(32, 80, 'sign', 'The Barrow Field. Archaeology lessons from Antiquarian Fenn.');
    deco(26, 83, 'dugsoil'); deco(39, 81, 'dugsoil'); deco(31, 86, 'sieve'); deco(41, 86, 'dugsoil');
    footpath([[36, 61], [35, 68], [33, 75], [31, 79]]);
    // Brewing: a brewhouse north of the chapel, with hop vines climbing their poles beside it
    for (let y = 18; y <= 24; y++) for (let x = 35; x <= 48; x++) { wipe(x, y); if (get(x, y) === T.FLOWER || get(x, y) === T.ROCKY) set(x, y, T.GRASS); }
    building({ parts: [{ x: 41, y: 19, w: 7, h: 5 }], floor: T.WOOD, door: [44, 23], roof: '#8a3a2a', sign: ['tankard', '#d8a040'], chimney: [46, 19] });
    put(42, 20, 'vat', 0); put(44, 20, 'vat', 1); put(46, 20, 'vat', 2); furn(46, 22, 'barrel'); spawn(['brewer', 42, 22]);
    // two rows of hop plants, each row strung on one wire
    // (kept clear of the cottage to the north and the brewhouse's overhanging roof, which would hang over the poles)
    for (const y of [20, 22]) for (let x = 34; x <= 37; x++) put(x, y, 'hopvine');
    deco(39, 21, 'hopbasket');
    deco(40, 24, 'sign', 'The brewhouse. Brewing lessons from Brewmaster Hollis.');
    // Animal Husbandry: Stockwoman Hester waits by the cow field's gate
    wipe(86, 44); wipe(87, 44); spawn(['stockwoman', 86, 44]); deco(87, 44, 'sign', 'The farm. Animal Husbandry lessons from Stockwoman Hester.');
    // Beastcraft: Beastkeeper Wren's pens on the eastern meadows, below the dock
    for (let y = 51; y <= 57; y++) for (let x = 90; x <= 98; x++) { wipe(x, y); if (get(x, y) === T.FLOWER) set(x, y, T.GRASS); }
    for (let x = 91; x <= 97; x++) { if (x !== 94) put(x, 51, 'fence'); put(x, 57, 'fence'); }
    for (let y = 52; y < 57; y++) { put(91, y, 'fence').v = 1; put(97, y, 'fence').v = 1; }
    put(93, 53, 'nestbox'); put(95, 53, 'kennel'); deco(92, 55, 'trough'); deco(96, 56, 'haybale');
    wipe(93, 50); spawn(['beastkeeper', 93, 50]); reserved.add(idx(94, 51)); reserved.add(idx(94, 52)); deco(90, 50, 'sign', 'The beast pens. Beastcraft lessons from Beastkeeper Wren.');
    // ============================== the Southreach ==============================
    // New land below the island, joined to it by a neck of land south of the Barrow Field and a bridge east of the
    // lake. The newest skills are taught here: a market town (Kettleby), the Reedmere and Gloomdell, Tor
    // Quarry with the caves beneath it, the pastures, Gazer's Knoll, and the Sandkiln dunes and Pearl Bay on the south-east coast.
    {
      const sr = Art.rng(5151);
      const grassy = (x, y) => get(x, y) === T.GRASS || get(x, y) === T.FLOWER;
      // the coast
      for (let y = OH; y < H; y++) for (let x = 0; x < 140; x++) {
        const d = Math.min(x - (4 + Math.sin(y * .29) * 1.5), (110 + Math.sin(y * .21 + 2) * 2.2) - x, y - (98 + Math.sin(x * .23) * 1.2), (153 + Math.sin(x * .17 + 1) * 1.5) - y);
        if (d >= 1.5) set(x, y, sr() < .03 ? T.FLOWER : T.GRASS); else if (d >= 0) set(x, y, T.SAND);
      }
      // the neck of land below the Barrow Field
      for (let y = 84; y <= 101; y++) for (let x = 14; x <= 36; x++) {
        const dd = Math.abs(x - 25 - Math.sin(y * .45) * 1.2), t = get(x, y);
        if (dd < 4.5 && (t === T.WATER || t === T.SAND)) set(x, y, T.GRASS); else if (dd < 6 && t === T.WATER) set(x, y, T.SAND);
      }
      // ground: the Reedmere's pools, Gloomdell, the quarry pit, the dunes and the town square
      ellipse(22, 112, 15, 9, (x, y, v) => { if (v < 1 && get(x, y) === T.FLOWER) set(x, y, T.GRASS); });
      for (let i = 0; i < 16; i++) { const cx = 10 + sr() * 24, cy = 105 + sr() * 14, rx = 1.2 + sr() * 1.8, ry = 1 + sr() * 1.3; ellipse(cx, cy, rx, ry, (x, y, v) => { if (v < 1 && grassy(x, y) && Math.hypot(x - 33, y - 106) > 6) set(x, y, T.WATER); }); }
      // more, smaller pools and puddles through the fen, on their own dice (so nothing else on the map moves)
      { let k = 7; const fr = () => (k = (k * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 14; i++) { const cx = 9 + fr() * 26, cy = 104 + fr() * 15, rx = .7 + fr() * 1.2, ry = .6 + fr() * 1; if (((cx - 22) / 15) ** 2 + ((cy - 112) / 9) ** 2 > .85) continue;
          ellipse(cx, cy, rx, ry, (x, y, v) => { if (v < 1 && grassy(x, y) && Math.hypot(x - 33, y - 106) > 6) set(x, y, T.WATER); }); } }
      ellipse(16, 126, 10, 4.5, (x, y, v) => { if (v < 1 && get(x, y) === T.FLOWER) set(x, y, T.GRASS); });
      ellipse(18, 142, 8, 5, (x, y, v) => { if (v < 1 - (Math.sin(x * 1.3) + Math.sin(y * 1.7)) * .05 && grassy(x, y)) set(x, y, T.ROCKY); });
      for (let y = 116; y < H; y++) for (let x = 84; x < 120; x++) if (grassy(x, y) && x > 89 + Math.sin(y * .3) * 3 + Math.max(0, 126 - y) * .8) set(x, y, T.SAND);
      ellipse(60, 114, 6.5, 4.5, (x, y, v) => { if (v < 1 - (Math.sin(x * 1.7) + Math.sin(y * 2.3)) * .08) set(x, y, T.COBBLE); });
      // --- Kettleby ---
      const lb = (spec) => building(Object.assign({ floor: T.WOOD }, spec));
      lb({ parts: [{ x: 50, y: 103, w: 6, h: 5 }], door: [53, 107], roof: '#a8603a', sign: ['candle', '#f0e0b0'], chimney: [51, 103] });
      lb({ parts: [{ x: 64, y: 102, w: 6, h: 5 }, { cx: 70.5, cy: 104, r: 1.8, ht: 2.6 }], floor: T.STONE, door: [66, 106], roof: '#5a4a7a', sign: ['quill'] });
      lb({ parts: [{ x: 45, y: 116, w: 7, h: 5 }], door: [51, 118], roof: '#3f6a8a', sign: ['crate', '#c9965a'] });
      lb({ parts: [{ x: 69, y: 116, w: 7, h: 5 }], floor: T.STONE, door: [69, 118], roof: '#5a5560', sign: ['gear'], chimney: [74, 116] });
      lb({ parts: [{ x: 55, y: 122, w: 9, h: 5 }], door: [59, 122], roof: '#8a6a3a', sign: ['yarn', '#e8e0d0'] });
      put(51, 104, 'tallowpot'); put(54, 104, 'dipvat'); furn(51, 106, 'shelf'); spawn(['chandler', 52, 105]);
      put(65, 103, 'scribedesk'); put(67, 103, 'scribedesk'); put(71, 104, 'paperpress'); furn(64, 105, 'shelf'); spawn(['scribe', 66, 104]);
      put(46, 117, 'tradepost', 'larkford'); furn(46, 119, 'crate', 'stack'); furn(49, 119, 'barrel'); spawn(['factor', 48, 117]);
      put(71, 117, 'tinkerbench'); put(74, 119, 'tinkerbench'); furn(74, 117, 'shelf'); spawn(['tinker', 72, 119]);
      put(56, 123, 'spinwheel'); put(57, 125, 'spinwheel'); put(61, 123, 'loom'); put(62, 125, 'loom'); spawn(['weaver', 59, 124]);
      put(60, 114, 'bandstand'); spawn(['bard', 62, 113]);
      // townsfolk who potter about Kettleby, and stop to listen (and tip) when someone plays
      spawn(['villager', 57, 112, 'villager2'], ['villager', 63, 110, 'villager3'], ['villager', 66, 114, 'villager'], ['villager', 52, 111, 'villager4']);
      for (const [x, y, t, k] of [[56, 111, 'lamp'], [64, 117, 'lamp'], [55, 117, 'bench'], [65, 111, 'bench'], [57, 109, 'well'], [44, 115, 'wagon'], [76, 121, 'scrapheap', 'heap'], [77, 118, 'scrapheap', 'heap'], [76, 124, 'scrapheap', 'heap'], [43, 119, 'crate', 'pair'], [53, 109, 'barrel']]) { clear(x, y); put(x, y, t, k); }
      deco(58, 108, 'sign', 'Kettleby. Candles, scrolls, trade, tinkering and weaving. The bandstand is free to play.');
      // --- the pastures and the flax field ---
      for (let y = 130; y <= 146; y++) for (let x = 50; x <= 74; x++) { clear(x, y); if (get(x, y) === T.FLOWER) set(x, y, T.GRASS); }
      for (let x = 50; x <= 74; x++) { if (x !== 62) put(x, 130, 'fence'); put(x, 146, 'fence'); }
      for (let y = 131; y < 146; y++) { put(50, y, 'fence').v = 1; put(74, y, 'fence').v = 1; }
      mobs('sheep', [[54, 134], [58, 137], [63, 135], [68, 139], [56, 142], [65, 143], [70, 133]]);
      deco(66, 141, 'trough'); deco(53, 144, 'haybale');
      for (let y = 131; y <= 139; y++) for (let x = 77; x <= 84; x++) if (grassy(x, y) && (x + y) % 2 === 0) { clear(x, y); put(x, y, 'flax', 'field'); }
      deco(63, 128, 'sign', "The pastures. Weaving lessons from Weaver Maud, at the mill.");
      // --- the Reedmere ---
      lb({ parts: [{ x: 31, y: 104, w: 5, h: 4 }], door: [33, 107], roof: '#5a6a3a', sign: ['shroom', '#c8a070'] });
      spawn(['mycologist', 32, 105]); furn(34, 105, 'shelf');
      for (const [x, y, k] of [[37, 104, 0], [37, 106, 1], [37, 108, 2]]) { clear(x, y); set(x, y, T.GRASS); put(x, y, 'shroombed', k); }
      const near = (x, y, f) => { for (let r = 0; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const tx = x + a, ty = y + b; if (grassy(tx, ty) && !objs[idx(tx, ty)] && !reserved.has(idx(tx, ty))) return f(tx, ty); } return null; };
      for (const [x, y, k] of [[29, 108, 'button'], [27, 106, 'button'], [30, 111, 'button'], [26, 110, 'button'], [20, 106, 'inkcap'], [16, 108, 'inkcap'], [23, 104, 'inkcap'], [12, 110, 'chanterelle'], [15, 114, 'chanterelle'], [19, 117, 'chanterelle'], [10, 119, 'ghostcap'], [14, 121, 'ghostcap'], [21, 121, 'ghostcap']])
        near(x, y, (a, b) => put(a, b, 'fungus', k));
      // reed beds at the edges of the pools
      { let n = 0; for (let y = 104; y < 121 && n < 7; y++) for (let x = 9; x < 35 && n < 7; x++) if (grassy(x, y) && !objs[idx(x, y)] && get(x + 1, y) === T.WATER && sr() < .25) { put(x, y, 'reedbed', 'fen'); n++; } }
      deco(35, 110, 'sign', "The Reedmere. Mycology lessons from Mycologist Thistle. Reeds for paper at the pools.");
      // --- Gloomdell ---
      lb({ parts: [{ x: 24, y: 127, w: 5, h: 4 }], floor: T.STONE, door: [26, 127], roof: '#4a4a5a', sign: ['ward', '#b8a0e8'] });
      put(27, 129, 'wardtable'); spawn(['warden', 25, 129]);
      for (const [x, y] of [[13, 123], [17, 123], [11, 128], [15, 129], [19, 129], [9, 125]]) near(x, y, (a, b) => deco(a, b, 'grave'));
      for (const [x, y, k] of [[21, 124, 'faint'], [22, 126, 'faint'], [19, 127, 'faint'], [16, 124, 'restless'], [14, 127, 'restless'], [11, 125, 'wailing'], [12, 129, 'wailing'], [8, 127, 'grave'], [9, 123, 'grave'], [6, 125, 'dread']])
        near(x, y, (a, b) => put(a, b, 'wisp', k));
      deco(28, 125, 'sign', "Gloomdell. Warding lessons from Warden Sefa. Mind the lights.");
      // --- Tor Quarry and the caves ---
      const rocky = (x, y, f) => { for (let r = 0; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const tx = x + a, ty = y + b; if (get(tx, ty) === T.ROCKY && !objs[idx(tx, ty)]) return f(tx, ty); } return null; };
      for (const [x, y, k] of [[25, 140, 'limestone'], [25, 143, 'limestone'], [24, 146, 'limestone'], [20, 138, 'sandstone'], [16, 138, 'sandstone'], [21, 147, 'sandstone'], [12, 140, 'granite'], [11, 144, 'granite'], [14, 147, 'marble'], [17, 148, 'marble']])
        rocky(x, y, (a, b) => put(a, b, 'quarry', k));
      rocky(22, 144, (a, b) => put(a, b, 'gemrock', 'low')); rocky(15, 141, (a, b) => put(a, b, 'gemrock', 'low')); rocky(13, 145, (a, b) => put(a, b, 'gemrock', 'high'));
      spawn(['mason', 28, 141]); put(29, 143, 'masonbench'); deco(28, 139, 'sign', 'Tor Quarry. Masonry lessons from Mason Gorran.');
      // Ottilie's workshop: up on the open grass above the quarry pools, its door facing the road, a paved path out to it
      for (let y = 128; y <= 134; y++) for (let x = 30; x <= 39; x++) { const g = get(x, y); if (g === T.WATER || g === T.WALL || g === T.STONE || g === T.WOOD) continue; objs[idx(x, y)] = null; set(x, y, T.GRASS); }
      lb({ parts: [{ x: 31, y: 129, w: 7, h: 5 }], floor: T.STONE, door: [37, 131], door2: [31, 131], roof: '#6a5a8a', sign: ['gem', '#3b5fe0', 1], chimney: [32, 129] });
      // a door at each end and a clear walk straight through between them: benches along the north wall, her table along the south
      put(32, 130, 'gembench'); put(33, 130, 'jewelbench'); furn(35, 130, 'shelf', 'jars'); furn(36, 130, 'chest'); furn(35, 132, 'table', 'candle'); furn(36, 132, 'chair', 'w');
      rugs.push([32, 131, 5, 1, '#4a3a6a']); spawn(['gemcutter', 33, 132]);
      road([[38, 131], [39.5, 131], [40, 132]], .6);
      deco(39, 129, 'sign', "Ottilie's Gems. Gemcutting lessons from Gemcutter Ottilie.");
      clear(9, 136); set(9, 136, T.ROCKY); put(9, 136, 'cavemouth'); reserved.add(idx(9, 137)); spawn(['caver', 11, 137]);
      deco(12, 135, 'sign', 'The cave mouth. Spelunking lessons from Caver Dunstan. Bring a light for the deeper passages.');
      // --- Gazer's Knoll ---
      lb({ parts: [{ x: 89, y: 108, w: 6, h: 4 }, { cx: 95.6, cy: 109.6, r: 1.6, ht: 2.6 }], floor: T.STONE, door: [91, 111], roof: '#2a3a6a', sign: ['star'], sleep: ['Stargazer Orrin'] });
      put(90, 109, 'stardesk'); for (const [x, y] of [[90, 105], [94, 105]]) { clear(x, y); put(x, y, 'telescope'); }
      spawn(['stargazer', 92, 105]); deco(87, 106, 'sign', "Gazer's Knoll. Astronomy lessons from Stargazer Orrin. The stars come out at night.");
      // --- the Sandkilns on the dunes, and the Pearl Bay pier ---
      lb({ parts: [{ x: 91, y: 124, w: 7, h: 5 }], floor: T.STONE, door: [94, 124], roof: '#8a4a3a', sign: ['glass', '#8fd0e0'], chimney: [97, 126] });
      put(92, 125, 'glassfurnace'); put(95, 127, 'glassbench'); put(96, 125, 'glassbench'); spawn(['glassblower', 93, 127]);
      const sandy = (x, y, f) => { for (let r = 0; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const tx = x + a, ty = y + b; if (get(tx, ty) === T.SAND && !objs[idx(tx, ty)] && !reserved.has(idx(tx, ty))) return f(tx, ty); } return null; };
      for (const [x, y] of [[100, 128], [102, 132], [99, 135], [103, 140]]) sandy(x, y, (a, b) => put(a, b, 'sandpit', 'dune'));
      for (const [x, y] of [[96, 146], [99, 148], [102, 145]]) sandy(x, y, (a, b) => put(a, b, 'saltpan', 'pan'));
      { let n = 0; for (let y = 120; y < 152 && n < 6; y += 1) for (let x = 100; x < 116 && n < 6; x++) if (get(x, y) === T.SAND && get(x + 1, y) === T.WATER && !objs[idx(x, y)] && y % 5 === 0) { put(x, y, 'kelpbed', 'shore'); n++; } }
      deco(98, 123, 'sign', 'The Sandkilns. Glassblowing lessons from Glassblower Ione. Sand pits on the dunes, weed on the shore.');
      { let lx = 96; while (get(lx, 136) !== T.WATER && lx < 130) lx++;
        for (let x = lx; x < lx + 12; x++) set(x, 136, T.BRIDGE);
        berth('lagoon', 'the Pearl Bay pier', lx + 12, 136, [lx + 11, 136], [lx + 12, 137]);
        wipe(lx - 1, 135); spawn(['diver', lx - 1, 135]); deco(lx - 2, 137, 'sign', 'The Pearl Bay pier. Diving lessons from Diver Marisol. Deeper further out.');
        for (const [dx, k] of [[1, 'shallows'], [3, 'shallows'], [5, 'kelp'], [7, 'coral'], [9, 'dropoff'], [11, 'trench']]) { for (const y of [135, 137]) if (get(lx + dx, y) === T.WATER && !objs[idx(lx + dx, y)]) put(lx + dx, y, 'divespot', k); }
      }
      // --- the roads ---
      road([[58, 70], [66, 69], [73, 72], [76, 80], [75, 88], [73, 96], [68, 104], [63, 110]], 1);
      footpath([[31, 79], [25, 81], [24, 90], [26, 98], [28, 103], [33, 108]]);
      road([[54, 113], [44, 111], [38, 109], [33, 108]], .75); road([[33, 108], [30, 116], [27, 124], [26, 126]], .75);
      road([[57, 118], [50, 124], [40, 130], [32, 136], [28, 140]], .75); road([[28, 140], [20, 137], [12, 137]], .75);
      road([[66, 113], [76, 112], [84, 110], [90, 112]], .75);
      road([[64, 118], [72, 124], [84, 126], [93, 123]], .75); road([[96, 130], [100, 135], [106, 136]], .75);
      road([[59, 121], [61, 129]], .75);
      deco(72, 98, 'sign', 'South: Kettleby and the south shore. North: Emberhollow.');
      // the Emberhollow trading post, on the village square
      for (const [x, y] of [[61, 49], [61, 45], [51, 45], [51, 49], [62, 47]]) if (!objs[idx(x, y)] && !reserved.has(idx(x, y)) && [T.COBBLE, T.PATH, T.GRASS].includes(get(x, y))) { put(x, y, 'tradepost', 'emberhollow'); break; }
      // ---------- a few more level-1 places in the Southreach ----------
      const keep = [], area = (x0, y0, x1, y1, ground) => { keep.push([x0, y0, x1, y1]); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { wipe(x, y); if (ground && (grassy(x, y) || get(x, y) === T.SAND)) set(x, y, ground); } };
      // bank chests at the east end of Kettleby
      area(79, 102, 85, 106, T.COBBLE); put(80, 104, 'bank'); put(82, 104, 'bank'); deco(78, 105, 'barrel'); deco(84, 105, 'crate', 'pair'); deco(84, 102, 'lamp');
      deco(78, 102, 'sign', 'Kettleby bank chests.');
      // the Kettleby smithy and workshop: furnace, anvil, a leather bench and a range
      area(34, 113, 44, 121);
      lb({ parts: [{ x: 35, y: 114, w: 8, h: 6 }], floor: T.STONE, door: [42, 117], roof: '#6a3a2a', sign: ['sword', '#cfd5dd'], chimney: [36, 114] });
      put(36, 115, 'furnace'); put(38, 115, 'anvil'); put(40, 115, 'workbench'); put(36, 118, 'range'); furn(40, 118, 'barrel'); furn(38, 118, 'rack');
      deco(44, 115, 'sign', 'The Kettleby smithy. Furnace, anvil, leather bench and a range, free to all.');
      // the alehouse with its own vats, and a hop yard
      area(36, 122, 47, 129);
      lb({ parts: [{ x: 37, y: 123, w: 7, h: 5 }], door: [43, 125], roof: '#7a3a2a', sign: ['tankard', '#d8a040'], chimney: [38, 123] });
      put(38, 124, 'vat', 3); put(40, 124, 'vat', 4); put(42, 124, 'vat', 5);
      for (const y of [123, 126]) for (let x = 45; x <= 47; x++) put(x, y, 'hopvine');
      // gentle beasts for practice: chickens and cows by the pastures, rats in the scrap
      mobs('chicken', [[46, 133], [44, 135], [47, 137]]); mobs('cow', [[46, 140], [43, 138], [47, 142]]); mobs('rat', [[78, 122], [79, 125], [77, 126]]);
      // driftwood to salvage off the south coast
      for (const [x, y] of [[20, 153], [1, 120]]) atSea(x, y, 'wreck', 'drift');
      // --- trees and wild things, on their own dice ---
      const busy = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => [T.PATH, T.COBBLE, T.BRIDGE, T.WOOD, T.STONE, T.WALL].includes(get(x + a, y + b)));
      for (let y = 97; y < H; y++) for (let x = 4; x < 112; x++) {
        if (!grassy(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || busy(x, y) || keep.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) continue;
        const q = sr(), fen = ((x - 22) / 15) ** 2 + ((y - 112) / 9) ** 2 < 1, hollow = ((x - 16) / 10) ** 2 + ((y - 126) / 4.5) ** 2 < 1, high = ((x - 22) / 18) ** 2 + ((y - 141) / 10) ** 2 < 1;
        const town = x > 43 && x < 79 && y > 100 && y < 129, past = x >= 49 && x <= 85 && y >= 129 && y <= 147, hill = Math.hypot(x - 92, y - 107) < 6;
        if (town || past || hill) continue;
        if (hollow) { if (q < .04) deco(x, y, 'stump'); else if (q < .06) deco(x, y, 'rockpile'); continue; }
        if (fen) { if (q < .1) put(x, y, 'tree', 'willow'); else if (q < .13) put(x, y, 'bush'); else if (q < .145) deco(x, y, 'mushrooms'); continue; }
        if (high) { if (q < .04) put(x, y, 'tree', sr() < .3 ? 'yew' : 'maple'); else if (q < .07) deco(x, y, 'boulder'); else if (q < .085) deco(x, y, 'rockpile'); continue; }
        if (q < .045) put(x, y, 'tree', sr() < .25 ? 'oak' : 'tree'); else if (q < .055) put(x, y, 'bush'); else if (q < .06) deco(x, y, 'berrybush'); else if (q < .064) deco(x, y, 'flowerpatch'); else if (q < .067) deco(x, y, 'boulder');
      }
    }
    // --- the caves under Tor Quarry (Spelunking) ---
    {
      const room = (x, y, w, h) => rect(x, y, w, h, T.CAVE), cell = (x, y) => set(x, y, T.CAVE);
      room(150, 100, 9, 17); room(162, 100, 9, 7); room(162, 110, 9, 7); room(150, 120, 11, 9); room(164, 120, 9, 9); room(176, 118, 13, 15); room(176, 100, 13, 15);
      for (const cid in CAVES) for (const ob of CAVES[cid].obs) { [ob.from, ob.at, ...ob.path].forEach(([a, b]) => { cell(a, b); reserved.add(idx(a, b)); }); const [x, y] = ob.at; put(x, y, ob.t).cave = ob; }
      put(151, 101, 'caverope'); reserved.add(idx(CAVE_IN[0], CAVE_IN[1]));
      for (const [x, y] of [[169, 101], [169, 115], [151, 127], [171, 127], [187, 131], [187, 101]]) put(x, y, 'crawlback');
      for (const [x, y] of [[150, 100], [158, 100], [150, 116], [158, 109], [162, 100], [170, 106], [170, 110], [162, 116], [150, 128], [160, 120], [172, 128], [164, 120], [176, 118], [188, 125], [176, 132], [176, 100], [188, 100], [188, 114]]) if (!objs[idx(x, y)]) put(x, y, 'torch');
      for (const [x, y, k] of [[164, 101, 'clear'], [168, 105, 'clear'], [163, 115, 'clear'], [186, 120, 'deep'], [178, 130, 'deep'], [178, 101, 'deep'], [186, 112, 'deep']]) put(x, y, 'cavecrystal', k);
      for (const [x, y, k] of [[152, 121, 'glowcap'], [158, 127, 'glowcap'], [166, 127, 'glowcap'], [184, 126, 'glowcap'], [180, 106, 'emberfungus'], [184, 108, 'emberfungus']]) put(x, y, 'fungus', k);
    }
    // --- dungeon (reached by the mine ladder) ---
    rect(152, 44, 11, 9, T.CAVE); rect(163, 47, 7, 3, T.CAVE); rect(170, 40, 15, 17, T.CAVE);
    rect(176, 28, 3, 12, T.CAVE); rect(168, 16, 21, 12, T.CAVE); rect(176, 57, 3, 9, T.CAVE); rect(168, 66, 21, 19, T.STONE);
    put(154, 48, 'ladder', 'up');
    [[168, 18], [168, 22], [188, 18], [188, 23], [174, 16], [181, 16], [172, 27], [184, 27]].forEach(([x, y]) => put(x, y, 'rock', 'moonsilver'));
    [[170, 41], [184, 41], [170, 55]].forEach(([x, y]) => put(x, y, 'rock', 'coal'));
    [[184, 55], [173, 40], [181, 40]].forEach(([x, y]) => put(x, y, 'rock', 'iron'));
    [[155, 43], [160, 43], [173, 39], [181, 39], [172, 15], [184, 15], [172, 65], [184, 65]].forEach(([x, y]) => put(x, y, 'torch'));
    put(170, 68, 'fire'); put(186, 68, 'fire'); put(170, 82, 'fire'); put(186, 82, 'fire');
    mobs('rat', [[158, 46], [160, 50]]); mobs('crawler', [[156, 51], [161, 44], [166, 48]]); mobs('spider', [[172, 43], [175, 53], [182, 45]]);
    mobs('skeleton', [[178, 48], [181, 52], [174, 48], [182, 42], [172, 72], [184, 80]]);
    mobs('golem', [[172, 20], [180, 24], [185, 19]]); mobs('king', [[178, 76]]);
    // --- Tutorial Island: both islands only teach, so nothing on them needs more than level 1 ---
    // (everything higher waits on the mainland, which will be its own map, reached by ship)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = objs[idx(x, y)]; if (!o || o.t === 'agilpart') continue;
      if (x >= 140 && !o.cave) continue; // the dungeon is left as it is, out of reach (it moves to the mainland)
      if (o.t === 'rock' && ROCKS[o.k] && ROCKS[o.k].locked) continue; // the silver and gold veins stay, shut until the mainland
      const l = typeof objLevel === 'function' ? objLevel(o) : 1; if (l <= 1) continue;
      if (o.t === 'tree') o.k = 'tree';
      else if (FORAGE[o.t]) { if ((x * 5 + y * 3) % 3 === 0) o.t = 'berrybush'; else objs[idx(x, y)] = null; }
      else if (o.t === 'rock') o.k = (x + y) % 2 ? 'copper' : 'tin';
      else if (o.t === 'fish') o.k = 'net';
      else if (o.t === 'digspot') o.k = 'midden';
      else if (o.t === 'stall') o.k = '#3f7a5a';
      else objs[idx(x, y)] = null;
    }
    for (let i = mobSpawns.length - 1; i >= 0; i--) { const m = mobSpawns[i], M = m.def || MOBS[m.type]; if (m.x < 140 && M && M.lvl > 4 && !M.chief) mobSpawns.splice(i, 1); } // (the trial's goblin chief stays)
    // --- close up the empty strip between the two old islands ---
    {
      const X1 = 140, S0 = CUT0 + CUT, up = (x, y) => x < X1 && y >= S0;
      for (let y = CUT0; y < H; y++) for (let x = 0; x < X1; x++) {
        const sy = y + CUT, i = idx(x, y);
        if (sy < H) { ter[i] = ter[idx(x, sy)]; objs[i] = objs[idx(x, sy)]; if (objs[i]) objs[i].y = y; }
        else { ter[i] = T.WATER; objs[i] = null; }
      }
      const res = [...reserved]; reserved.clear();
      for (const i of res) { const x = i % W, y = (i / W) | 0; if (x < X1 && y >= CUT0 && y < S0) continue; reserved.add(up(x, y) ? idx(x, y - CUT) : i); }
      for (const m of mobSpawns) if (up(m.x, m.y)) m.y -= CUT;
      for (const r of rugs) if (up(r[0], r[1])) r[1] -= CUT;
      for (const n of npcSpawns) if (up(n[1], n[2])) n[2] -= CUT;
      for (const b of buildings) if (up(b.x, b.y)) {
        b.tiles = new Set([...b.tiles].map(i => i - CUT * W)); b.y -= CUT; b.dy -= CUT; b.door = [b.dx, b.dy]; if (b.door2) b.door2 = [b.door2[0], b.door2[1] - CUT];
        b.parts = b.parts.map(p => p.r ? Object.assign({}, p, { cy: p.cy - CUT }) : Object.assign({}, p, { y: p.y - CUT }));
        if (b.chimney) b.chimney = [b.chimney[0], b.chimney[1] - CUT];
        if (b.porch) b.porch = Object.assign({}, b.porch, { y: b.porch.y - CUT });
      }
      for (const k in BERTHS) { const B = BERTHS[k]; if (up(B.at[0], B.at[1])) { B.at = [B.at[0], B.at[1] - CUT]; B.land = [B.land[0], B.land[1] - CUT]; B.sea = [B.sea[0], B.sea[1] - CUT]; } }
      for (const l of REGIONS.surface.labels) if (up(l[1], l[2])) l[2] -= CUT;
      REGIONS.surface.h -= CUT;
    }
    // --- one island, with a natural coast ---
    // The two islands were drawn as rounded boxes. Here the sea between them is filled in, so they are one island,
    // and the whole outline is blurred and cut again along a wandering line: corners round off, bays bite in and
    // headlands push out. Only open ground changes: nothing built, paved or placed by hand is moved or drowned.
    {
      const X1 = 140, SX = 113; // the coast may not reach past SX (the islets and the sailing waters are out there)
      const hs = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
      const sm = t => t * t * (3 - 2 * t);
      const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; };
      const noise = (x, y) => (vn(x / 36, y / 36) * .55 + vn(x / 15 + 7, y / 15 + 3) * .3 + vn(x / 5 + 2, y / 5 + 9) * .15) * 2 - 1;
      const flood = (start, ok) => {
        const m = new Uint8Array(W * H), q = [];
        for (const [x, y] of start) if (ok(x, y) && !m[idx(x, y)]) { m[idx(x, y)] = 1; q.push(idx(x, y)); }
        for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W, cy = (c / W) | 0;
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + a, ny = cy + b; if (nx < 0 || ny < 0 || nx >= X1 || ny >= H) continue; const n = idx(nx, ny); if (!m[n] && ok(nx, ny)) { m[n] = 1; q.push(n); } } }
        return m;
      };
      const rim = []; for (let y = 0; y < H; y++) rim.push([0, y], [X1 - 1, y]); for (let x = 0; x < X1; x++) rim.push([x, 0], [x, H - 1]);
      const seaOf = () => flood(rim, (x, y) => get(x, y) === T.WATER);
      let ocean = seaOf();
      const oldOcean = ocean;
      const main = flood([[56, 47]], (x, y) => !ocean[idx(x, y)]);
      // things the sea must keep: anything standing in the water, piers and bridges, and the islets' shores
      const MAN = new Set([T.WALL, T.WOOD, T.STONE, T.PATH, T.COBBLE, T.BRIDGE, T.ROCKY, T.CAVE]);
      const LOOSE = new Set(['tree', 'bush', 'berrybush', 'boulder', 'rockpile', 'stump', 'mushrooms', 'flowerpatch', 'herbpatch', 'nutbush']);
      const canFill = (x, y) => {
        if (x > SX || x < 4 || y < 4 || y > H - 6 || !ocean[idx(x, y)]) return false;
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const tx = x + a, ty = y + b; if (!inb(tx, ty)) continue; const i = idx(tx, ty);
          if (objs[i] || reserved.has(i) || get(tx, ty) === T.BRIDGE) return false;
          if (Math.abs(a) <= 2 && !ocean[i] && !main[i] && get(tx, ty) !== T.WATER) return false; } // an islet
        for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const tx = x + a, ty = y + b; if (inb(tx, ty) && !ocean[idx(tx, ty)] && !main[idx(tx, ty)] && get(tx, ty) !== T.WATER) return false; }
        return true;
      };
      const canDrown = (x, y) => {
        const i0 = idx(x, y); if (!main[i0]) return false;
        const t0 = get(x, y); if (t0 !== T.GRASS && t0 !== T.FLOWER && t0 !== T.SAND) return false;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const tx = x + a, ty = y + b; if (!inb(tx, ty)) continue; const i = idx(tx, ty);
          if (MAN.has(get(tx, ty)) || reserved.has(i)) return false;
          const o = objs[i]; if (o && !(LOOSE.has(o.t) && (o.t !== 'tree' || o.k === 'tree'))) return false; }
        return true;
      };
      const drown = (x, y) => { objs[idx(x, y)] = null; set(x, y, T.WATER); };
      // 1. the channel between the islands becomes land
      // (its middle is walled off from the sea by the neck of land and the bridge, so it is filled as plain water)
      for (let y = 87; y <= 101; y++) for (let x = 4; x <= 108; x++) {
        if (get(x, y) !== T.WATER) continue;
        if (((x - 22) / 16) ** 2 + ((y - 102) / 10) ** 2 < 1) continue; // (the Reedmere's own pools stay: draining them left a hard straight shore)
        let ok = true; for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2; a++) { const i = idx(x + a, y + b); if (objs[i] && get(x + a, y + b) === T.WATER) { ok = false; break; } }
        if (ok) set(x, y, T.GRASS);
      }
      // bridges left standing on dry land become paths
      for (let y = 84; y <= 104; y++) for (let x = 0; x < X1; x++) if (get(x, y) === T.BRIDGE && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(x + a, y + b) === T.WATER)) set(x, y, T.PATH);
      ocean = seaOf();
      // 2. blur the island's outline, and cut it again along a wandering line
      const L = new Float32Array(W * H), tmp = new Float32Array(W * H), R = 15;
      for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) L[idx(x, y)] = ocean[idx(x, y)] ? 0 : 1;
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { let s2 = 0, n = 0; for (let a = -R; a <= R; a++) { const tx = x + a; if (tx < 0 || tx >= X1) continue; s2 += L[idx(tx, y)]; n++; } tmp[idx(x, y)] = s2 / n; }
        for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { let s2 = 0, n = 0; for (let b = -R; b <= R; b++) { const ty = y + b; if (ty < 0 || ty >= H) continue; s2 += tmp[idx(x, ty)]; n++; } L[idx(x, y)] = s2 / n; }
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) {
        const i = idx(x, y), want = L[i] > .5 - Math.max(-.45, Math.min(.4, noise(x, y) * 1.9));
        if (want && ocean[i] && canFill(x, y)) set(x, y, T.GRASS);
        else if (!want && !ocean[i] && canDrown(x, y)) drown(x, y);
      }
      // 3. tidy: no lone spits of sand or one-tile coves
      for (let pass = 0; pass < 2; pass++) {
        ocean = seaOf();
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < X1 - 1; x++) {
          let land = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && !ocean[idx(x + a, y + b)]) land++;
          if (ocean[idx(x, y)] && land >= 6 && canFill(x, y)) set(x, y, T.GRASS);
          else if (!ocean[idx(x, y)] && land <= 2 && canDrown(x, y)) drown(x, y);
        }
      }
      // 3b. no stranded scraps: little bits of land the sea has cut off from the island sink (the islets stay)
      ocean = seaOf();
      { const seen = new Uint8Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) {
          const i0 = idx(x, y); if (seen[i0] || ocean[i0] || !main[i0]) continue;
          const comp = [i0]; seen[i0] = 1;
          for (let h = 0; h < comp.length; h++) { const c = comp[h], cx = c % W, cy = (c / W) | 0;
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + a, ny = cy + b; if (nx < 0 || ny < 0 || nx >= X1 || ny >= H) continue; const n = idx(nx, ny); if (!seen[n] && !ocean[n]) { seen[n] = 1; comp.push(n); } } }
          if (comp.length < 60 && !comp.some(c => buildings.some(bd => bd.tiles.has(c)))) for (const c of comp) { objs[c] = null; reserved.delete(c); ter[c] = T.WATER; }
        }
      }
      for (let i = mobSpawns.length - 1; i >= 0; i--) if (get(mobSpawns[i].x, mobSpawns[i].y) === T.WATER) mobSpawns.splice(i, 1);
      // the farm's allotments stay dry ground: the reshaping above left a little pool there
      for (let y = 31; y <= 35; y++) for (let x = 82; x <= 89; x++) if (get(x, y) === T.WATER) set(x, y, T.GRASS);
      // and the cows get a proper pond of their own in the middle of their field
      for (let y = 37; y <= 42; y++) for (let x = 82; x <= 89; x++) { const v = ((x - 87) / 1.7) ** 2 + ((y - 39.2) / 1.25) ** 2;
        if (v < 1) { objs[idx(x, y)] = null; set(x, y, T.WATER); } else if (get(x, y) === T.WATER) set(x, y, T.GRASS); }
      // 4. beaches along the new shore, a tile or two wide; the old beaches now inland grow over with grass
      ocean = seaOf();
      const far = new Uint8Array(W * H).fill(99), q = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) if (ocean[idx(x, y)]) { far[idx(x, y)] = 0; q.push(idx(x, y)); }
      for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W, cy = (c / W) | 0; if (far[c] >= 4) continue;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const nx = cx + a, ny = cy + b; if (nx < 0 || ny < 0 || nx >= X1 || ny >= H) continue; const n = idx(nx, ny); if (far[n] > far[c] + 1) { far[n] = far[c] + 1; q.push(n); } } }
      const nearWater = (x, y) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (get(x + a, y + b) === T.WATER) return true; return false; };
      const oldFar = (x, y) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (inb(x + a, y + b) && oldOcean[idx(x + a, y + b)]) return true; return false; };
      for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) {
        const i = idx(x, y), t = get(x, y); if (ocean[i]) continue;
        const wide = vn(x / 7 + 4, y / 7 + 1) > .55 ? 2 : 1;
        if ((t === T.GRASS || t === T.FLOWER) && far[i] <= wide) set(x, y, T.SAND);
        else if (t === T.SAND && far[i] > wide + 1 && (oldFar(x, y) || (y > 82 && y < 94)) && !(x > 86 && y > 102) && !nearWater(x, y)) set(x, y, T.GRASS);
      }
    }
    // the dunes keep their sand pits, kelp beds and salt pans, wherever the new shore put them
    {
      const wetBy = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(x + a, y + b) === T.WATER);
      const need = (t, k, n, ok) => { let have = objs.filter(o => o && o.t === t && o.x < 140).length;
        for (let y = 96; y < H && have < n; y++) for (let x = 84; x < 125 && have < n; x++) { const i = idx(x, y); if (!objs[i] && !reserved.has(i) && get(x, y) === T.SAND && (x * 7 + y * 13) % 4 === 0 && ok(x, y)) { put(x, y, t, k); have++; } } };
      need('kelpbed', 'shore', 6, (x, y) => get(x + 1, y) === T.WATER);
      need('saltpan', 'pan', 3, wetBy);
      need('sandpit', 'dune', 4, (x, y) => !wetBy(x, y));
    }
    // --- doorways: nothing may stand in or in front of a door, and every door gets a path to the nearest road ---
    // roads in the southern town put right by hand: [tiles made path, tiles given back to the grass]
    for (const [on, off] of [
      // east of Moon Lake the lake path ran down to nothing, with a stub into the back of the scribe's house: it now runs straight on down to the east road
      [[[75, 89], [75, 90], [75, 91], [75, 92], [75, 93], [75, 94], [75, 95], [75, 96], [75, 97], [75, 98], [75, 99], [75, 100], [75, 101]],
       [[70, 89], [71, 89], [72, 89], [70, 90], [71, 90], [69, 91], [70, 91], [71, 91]]],
      // the herbalist's hut: the path from the north ran into its side; it comes down to the dirt before its door instead
      [[[29, 96], [29, 97], [30, 97], [30, 98], [31, 98]], [[30, 94], [30, 95], [30, 96]]],
      // the gem cutter's: the road down from the town ended at its side wall; it carries on round to the dirt in front
      [[[36, 124], [36, 125], [36, 126], [35, 127], [34, 127]], []],
    ]) {
      for (const [x, y] of off) if (get(x, y) === T.PATH) set(x, y, T.GRASS);
      for (const [x, y] of on) { const t = get(x, y); if (t === T.WATER || t === T.WALL || t === T.WOOD || t === T.STONE) continue; set(x, y, T.PATH); const o = objs[idx(x, y)]; if (o && (DECOR.has(o.t) || o.t === 'tree' || o.t === 'bush')) objs[idx(x, y)] = null; }
    }
    // the path networks: a door's path must reach a real road (a network of 200 tiles or more), not stop at a stub in the grass
    const roadNet = new Int32Array(W * H).fill(-1), netSize = [];
    { const isR = t => t === T.PATH || t === T.COBBLE || t === T.BRIDGE;
      for (let y = 0; y < H; y++) for (let x = 0; x < 140; x++) { const s0 = idx(x, y); if (roadNet[s0] >= 0 || !isR(ter[s0])) continue;
        const id = netSize.length, st = [s0]; roadNet[s0] = id; let n = 0;
        while (st.length) { const c = st.pop(), cx = c % W, cy = (c / W) | 0; n++;
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + a, ny = cy + b; if (nx < 0 || nx >= 140 || !inb(nx, ny)) continue; const m = idx(nx, ny); if (roadNet[m] < 0 && isR(ter[m])) { roadNet[m] = id; st.push(m); } } }
        netSize.push(n); } }
    const onRoad = i => roadNet[i] >= 0 && netSize[roadNet[i]] >= 200;
    const servedDoors = new Set([idx(33, 126)]); // the gem cutter's west door: the fixed road above serves it
    for (const b of buildings) {
      if (!b.door) continue;
      const ins = (x, y) => b.tiles.has(idx(x, y));
      for (const [DX, DY] of [[b.dx, b.dy], ...(b.door2 ? [b.door2] : [])]) {
        if (servedDoors.has(idx(DX, DY))) continue;
        const [ox, oy] = !ins(DX + 1, DY) ? [1, 0] : !ins(DX, DY + 1) ? [0, 1] : !ins(DX - 1, DY) ? [-1, 0] : [0, -1];
        const fx = DX + ox, fy = DY + oy;
        objs[idx(DX, DY)] = null; objs[idx(fx, fy)] = null;
        // the tiles beside and beyond the doorstep are kept clear of clutter too
        for (const [x, y] of [[fx + ox, fy + oy], [fx + oy, fy + ox], [fx - oy, fy - ox], [fx + ox + oy, fy + oy + ox], [fx + ox - oy, fy + oy - ox]]) { const o = objs[idx(x, y)]; if (o && (DECOR.has(o.t) || o.t === 'tree' || o.t === 'bush' || o.t === 'barrel' || o.t === 'crate')) objs[idx(x, y)] = null; }
        // walk out from the doorstep to the nearest road, then pave the way back
        const isRoad = t => t === T.PATH || t === T.COBBLE || t === T.BRIDGE, soft = t => t === T.GRASS || t === T.FLOWER || t === T.SAND || isRoad(t);
        const from = new Map([[idx(fx, fy), -1]]), q = [idx(fx, fy)]; let hit = -1;
        for (let h = 0; h < q.length && hit < 0; h++) {
          const c = q[h], cx = c % W, cy = (c / W) | 0;
          if (c !== q[0] && (onRoad(c) || isRoad(get(cx, cy)) && Math.abs(cx - fx) + Math.abs(cy - fy) > 30)) { hit = c; break; }
          if (Math.abs(cx - fx) + Math.abs(cy - fy) > 30) continue;
          for (const [ax, ay] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
            const nx = cx + ax, ny = cy + ay, n = idx(nx, ny);
            if (!inb(nx, ny) || from.has(n) || !soft(get(nx, ny)) || objs[n] && !DECOR.has(objs[n].t)) continue;
            from.set(n, c); q.push(n);
          }
        }
        if (onRoad(idx(fx, fy)) || isRoad(get(fx, fy)) && hit < 0) continue;
        for (let c = hit < 0 ? idx(fx, fy) : from.get(hit); c >= 0; c = from.get(c)) {
          const x = c % W, y = (c / W) | 0;
          if (!isRoad(get(x, y))) set(x, y, Math.hypot(x - 56, y - 47) < 13 ? T.COBBLE : T.PATH);
          const o = objs[c]; if (o && DECOR.has(o.t)) objs[c] = null;
        }
      }
    }
    // Fenn's finds bench at the Barrow Field, set down last: something laid since would otherwise clear it
    objs[idx(29, 80)] = null; put(29, 80, 'findbench');
    // --- bridges: wherever a path meets water and carries on just across it, plank it over ---
    { const isRoad = t => t === T.PATH || t === T.COBBLE || t === T.BRIDGE;
      for (const [a, b] of [[1, 0], [0, 1]]) for (let y = 1; y < H - 1; y++) for (let x = 1; x < 140; x++) {
        if (get(x, y) !== T.WATER || !isRoad(get(x - a, y - b))) continue;
        let k = 0; while (k < 5 && get(x + a * k, y + b * k) === T.WATER) k++;
        if (k >= 5 || !isRoad(get(x + a * k, y + b * k))) continue;
        // only straight across a stream, never along it: the water must run on past both sides of the crossing
        const wet = (px, py) => get(px, py) === T.WATER || get(px, py) === T.BRIDGE;
        const mx = x + a * (k >> 1), my = y + b * (k >> 1); let w = 1; for (const sg of [1, -1]) for (let j = 1; j < 12 && wet(mx + sg * b * j, my + sg * a * j); j++) w++; const across = w > k; // the stream runs further sideways than the crossing: straight across it, not along it
        if (across) for (let i = 0; i < k; i++) set(x + a * i, y + b * i, T.BRIDGE);
      } }
    // --- the lie of the land: rolling hills ---
    // Heights sit on tile corners. Water and beaches stay at sea level, the village and the farm stay flat,
    // and the land rises into hills in between, so the creek runs down a valley and the camps sit up on their rises.
    // Heights are only for looks: every tile is as walkable as before.
    {
      const CW = W + 1, LW = 140, ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
      const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j);
        return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
      const fbm = (x, y) => vn(x / 21 + 3.1, y / 21 + 7.7) * .58 + vn(x / 10 + 11, y / 10 + 2) * .29 + vn(x / 4.7, y / 4.7 + 5) * .13;
      // how far each tile is from water and sand, from any building, and from the farm fields (4-way flood fill)
      const dist = src => { const d = new Float32Array(W * H).fill(99), q = []; for (let y = 0; y < H; y++) for (let x = 0; x < LW; x++) if (src(x, y)) { d[idx(x, y)] = 0; q.push(idx(x, y)); }
        for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W, cy = (c / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + a, ny = cy + b; if (nx < 0 || ny < 0 || nx >= LW || ny >= H) continue; const n = idx(nx, ny); if (d[n] > d[c] + 1) { d[n] = d[c] + 1; q.push(n); } } }
        return d; };
      const dWater = dist((x, y) => { const t = get(x, y); return t === T.WATER || t === T.SAND || t === T.VOID || t === T.BRIDGE; });
      const inB = new Uint8Array(W * H); for (const b of buildings) for (const i of b.tiles) inB[i] = 1;
      const dBuild = dist((x, y) => inB[idx(x, y)]);
      const dFarm = dist((x, y) => x >= 72 && x <= 92 && y >= 28 && y <= 44);
      const at = (d, i, j) => Math.min(d[idx(Math.max(0, Math.min(LW - 1, i - 1)), Math.max(0, Math.min(H - 1, j - 1)))], d[idx(Math.min(LW - 1, i), Math.max(0, Math.min(H - 1, j - 1)))], d[idx(Math.max(0, Math.min(LW - 1, i - 1)), Math.min(H - 1, j))], d[idx(Math.min(LW - 1, i), Math.min(H - 1, j))]);
      // places that sit on a flat piece of ground: [x, y, radius, height] (no height: flattened where it already is)
      const PLAT = [[15, 9, 5, 1.9], [58, 14, 7, 1.1], [90, 17, 8, 1.6], [86, 74, 6, .15], [17, 76, 5, 1], [19, 44, 4], [36, 57, 6], [14, 58, 4], [9, 18, 3], [9, 40, 3], [98, 42, 2], [32, 29, 6], [95, 31, 4], [54, 31, 3], [39, 11, 4], [84, 54, 4], [94, 54, 4], [34, 84, 6], [44, 21, 5],
        // the Southreach: Kettleby and the pastures flat, the fen low, the quarry up on its plateau, Gazer's Knoll high
        [60, 114, 9, .4], [62, 138, 9, .5], [22, 112, 9, .2], [16, 126, 7, .35], [20, 142, 9, 1.9], [33, 135, 3], [92, 107, 5, 2.6], [81, 135, 4, .4], [82, 104, 4], [39, 117, 6], [41, 125, 6]].map(p => p[0] < 140 && p[1] >= CUT0 + CUT ? [p[0], p[1] - CUT, ...p.slice(2)] : p);
      const raw = (i, j) => { const f = fbm(i, j), hill = .35 + Math.pow(Math.max(0, f - .2) / .8, 1.25) * 4.2;
        return hill * ss(1, 4.5, at(dWater, i, j)) * ss(2, 5.5, at(dBuild, i, j)) * ss(1.5, 5, at(dFarm, i, j)) * ss(7, 15, Math.hypot(i - 57, j - 48)); };
      const pv = PLAT.map(([x, y, r, h]) => h != null ? h : raw(x, y));
      for (let j = 0; j <= H; j++) for (let i = 0; i <= LW; i++) {
        let e = raw(i, j);
        PLAT.forEach(([x, y, r], k) => { const w = 1 - ss(r, r + 5, Math.hypot(i - .5 - x, j - .5 - y)); if (w > 0) e += (pv[k] - e) * w * ss(.5, 3, at(dWater, i, j)); });
        elev[j * CW + i] = e;
      }
    }
    // no slope steeper than you could walk up: wherever the ground climbs faster than SLOPE per tile, the top is cut back
    // into a longer, gentler rise (the hills keep their height inland and spread out towards the water and the paths),
    // then the creases that leaves are softened
    relaxSlopes(141);
    // the ore rocks in the quarry pit rise out of the ground: where they stand, the ground lifts into a rocky bank,
    // higher where several stand together, so the ore shows in the face of a hillock rather than in a loose boulder
    {
      const CW = W + 1, n = new Uint8Array(CW * (H + 1));
      for (let y = 0; y < H; y++) for (let x = 0; x < 140; x++) { const o = objs[idx(x, y)]; if (!o || o.t !== 'rock' || ter[idx(x, y)] !== T.ROCKY) continue; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) n[(y + b) * CW + x + a]++; }
      for (let i = 0; i < n.length; i++) if (n[i]) elev[i] += Math.min(1.3, .45 + n[i] * .25);
    }
    // weathered boulders and stone heaps up on the high ground
    { const r2 = Art.rng(4242);
      for (let y = 6; y < OH - 6; y++) for (let x = 6; x < 100; x++) { const e = elev[y * (W + 1) + x]; if (e < 1.7) continue; const q = r2(); if (q < .035) deco(x, y, 'boulder'); else if (q < .05) deco(x, y, 'rockpile'); } }
    // --- places: separate maps you step into (js/places.js holds where each way leads) ---
    // the ways in, on the island, and the ways back out, in each place
    put(50, 54, 'way', 'cellar_down'); put(66, 10, 'way', 'grotto_in');
    // a trodden path from the mine's mouth to the nearest road, over the quarry's rock if need be and round the ore rocks
    { const f0 = idx(66, 11), from = new Map([[f0, -1]]), q = [f0]; let hit = -1;
      for (let h = 0; h < q.length && hit < 0; h++) { const c = q[h], cx = c % W, cy = (c / W) | 0;
        if (onRoad(c)) { hit = c; break; }
        // wander a little, as a trodden track does: the four ways are tried in an order that shifts from place to place
        const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]], r = (cx * 7 + cy * 13) % 4; for (let i = 0; i < 4; i++) { const [ax, ay] = dirs[(i + r) % 4];
          const nx = cx + ax, ny = cy + ay, n = idx(nx, ny), t = get(nx, ny);
          if (nx >= 140 || !inb(nx, ny) || from.has(n) || t === T.WATER || t === T.WALL || t === T.CAVE || t === T.VOID || objs[n] && !DECOR.has(objs[n].t)) continue;
          from.set(n, c); q.push(n); } }
      for (let c = hit; c >= 0; c = from.get(c)) { const t = ter[c]; if (t !== T.PATH && t !== T.COBBLE && t !== T.BRIDGE) ter[c] = T.PATH; if (objs[c] && DECOR.has(objs[c].t)) objs[c] = null; } }
    // the Village Cellars, under the inn: a stone cellar of barrels and crates, a storeroom, rats, and a spare vat
    {
      rect(144, 140, 10, 7, T.STONE); rect(155, 141, 4, 5, T.STONE); set(154, 143, T.STONE);
      put(144, 140, 'way', 'cellar_up');
      for (const [x, y] of [[153, 140], [152, 140], [153, 141], [158, 141], [158, 145]]) furn(x, y, 'barrel');
      for (const [x, y] of [[144, 146], [145, 146], [157, 141]]) furn(x, y, 'crate');
      for (const [x, y] of [[149, 140], [146, 140], [156, 141]]) put(x, y, 'torch');
      put(150, 146, 'vat', 6); put(157, 145, 'fungus', 'button'); put(155, 145, 'fungus', 'button');
      mobs('rat', [[149, 143], [156, 143], [147, 145]]);
    }
    // the inn's upper floor: the bunk room, a place of its own laid out over the inn's floor plan (shifted by INN_UP).
    // As in RuneScape you click the stairs and arrive at the top. Six bunk beds, two to a bunk, in three small rooms
    // (the north-west, the north-east and the end of the wing), for those with no house of their own
    {
      const [OX, OY] = INN_UP, at = (x, y) => [x + OX, y + OY];
      building({ parts: [{ x: 42 + OX, y: 51 + OY, w: 10, h: 7 }, { x: 42 + OX, y: 51 + OY, w: 5, h: 11 }], floor: T.WOOD, roof: '#a8463a', upper: true });
      const st = put(...at(46, 54), 'way', 'inn_down'); for (const x of [44, 45]) put(...at(x, 54), 'stairpart').part = st;
      for (const [x, y] of [[43, 52], [44, 52], [49, 52], [50, 52], [43, 59], [43, 60]]) put(...at(x, y), 'bunk');
      put(...at(46, 52), 'table', 'candle'); put(...at(50, 55), 'chest'); put(...at(45, 60), 'table', 'candle'); put(...at(48, 56), 'plant');
    }
    // the Glowworm Grotto, off the north side of the mine: copper and tin, button mushrooms, and a still pool with fish
    {
      const cave = (cx, cy, rx, ry) => ellipse(cx, cy, rx, ry, (x, y, v) => { if (v <= 1) set(x, y, T.CAVE); });
      cave(170, 141, 4, 3); cave(178, 146, 7, 5); cave(189, 150, 5, 4); rect(172, 142, 4, 2, T.CAVE); rect(184, 148, 3, 2, T.CAVE);
      ellipse(190, 151, 2.5, 2, (x, y, v) => { if (v <= 1) set(x, y, T.WATER); });
      put(168, 140, 'way', 'grotto_out'); put(188, 151, 'fish', 'net');
      for (const [x, y, k] of [[176, 143, 'copper'], [180, 143, 'copper'], [175, 149, 'copper'], [182, 147, 'tin'], [178, 150, 'tin'], [173, 146, 'tin']]) put(x, y, 'rock', k);
      for (const [x, y] of [[186, 147], [176, 151], [183, 143]]) put(x, y, 'fungus', 'button');
      for (const [x, y] of [[171, 139], [179, 142], [185, 147], [188, 147]]) put(x, y, 'torch');
    }
    // --- more light where people live, and a little out on the roads ---
    // The same spots as the PC game's WayLamps (worked out there from this map as it loads): iron street lamps beside the
    // ways in the towns about every five or six tiles, and in the open middle of a paved square; out in the wild, now and
    // then, a timber lantern post (o.dir: the way its arm reaches out over the path). [x, y, lantern post?, dir x, dir y]
    for (const [x, y, post, dx, dy] of [[20,47,1,-1,0],[97,123,0,1,0],[56,43,0,1,0],[49,21,0,1,0],[56,110,0,-1,0],[44,119,0,-1,0],[70,69,0,0,1],[87,114,0,1,0],[59,27,0,0,-1],[14,126,1,0,1],[73,101,0,0,1],[57,50,0,1,0],[62,59,0,0,-1],[73,115,0,1,0],[84,99,0,0,1],[39,59,0,-1,0],[44,102,0,-1,0],[26,113,0,1,0],[29,44,0,0,1],[37,100,0,0,-1],[34,84,0,1,0],[39,17,0,0,1],[62,47,0,1,0],[73,23,0,0,-1],[65,24,0,0,1],[74,80,1,1,0],[50,113,0,1,0],[69,89,0,1,0],[23,86,1,1,0],[37,121,0,1,0],[52,64,0,0,1],[29,96,0,1,0],[40,83,0,0,1],[88,103,0,0,-1],[29,106,0,1,0],[63,98,0,1,0],[51,104,0,0,-1],[68,112,0,1,0],[18,57,0,1,0],[35,73,0,-1,0],[59,118,0,1,0],[67,102,0,0,1]]) {
      if (!inb(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || !WALK[get(x, y)] || get(x, y) === T.BRIDGE) continue;
      const o = put(x, y, post ? 'waylantern' : 'lamp'); if (post) o.dir = [dx, dy];
    }
    makeMini(140);
  }

  // ======================================================================================================
  // The mainland: the first stretch of the Southreach Lowlands (levels about 15-45). You land at Larkford Harbour on the
  // north coast; Larkford town is just south, with the River Lark and its willows to the west, the quarry to the east,
  // the Greywood (wolves, spiders, and the old ruins with their golems) to the south-west, and the road south to Ashby.
  function buildMainland() {
    const rand = Art.rng(2611);
    COB = [60, 42];
    rect(0, 0, W, H, T.WATER);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.min(x - (6 + Math.sin(y * .29) * 1.5), (W - 7 + Math.sin(y * .21 + 1) * 1.5) - x, y - (13 + Math.sin(x * .27) * 1.2), (H - 8 + Math.sin(x * .19 + 2) * 1.4) - y);
      if (d >= 1.5) set(x, y, rand() < .03 ? T.FLOWER : T.GRASS); else if (d >= 0) set(x, y, T.SAND);
    }
    // the River Lark runs from the north coast down the west side into the Reedwater
    const RIVER = [[26, 10], [25, 20], [27, 30], [25, 40], [26, 50], [28, 60], [27, 70], [30, 79], [35, 86]];
    for (let i = 0; i < RIVER.length - 1; i++) {
      const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
      for (let k = 0; k <= n; k++) { const py = ay + (by - ay) * k / n, px = ax + (bx - ax) * k / n + Math.sin(py * .5) * .7; ellipse(px, py, 1.3, 1.3, (x, y, v) => { if (v < 1) set(x, y, T.WATER); }); }
    }
    ellipse(39, 90, 6, 4, (x, y, v) => { if (v < 1) set(x, y, T.WATER); else if (v < 1.4 && get(x, y) !== T.WATER) set(x, y, T.SAND); });
    // Glimmer Mere, east: the moonsilver rocks on its far shore are only reached the long way round
    ellipse(100, 82, 10, 6, (x, y, v) => { if (v < 1) set(x, y, T.WATER); else if (v < 1.3 && get(x, y) !== T.WATER) set(x, y, T.SAND); });
    ellipse(114, 82, 2.6, 3.2, (x, y, v) => { if (v < 1 && get(x, y) !== T.WATER) set(x, y, T.ROCKY); });
    // the quarry, and the old ruins in the far south-west
    ellipse(100, 38, 9, 6, (x, y, v) => { if (v < 1 - (Math.sin(x * 1.3) + Math.sin(y * 1.7)) * .03) set(x, y, T.ROCKY); });
    ellipse(16, 115, 6, 5, (x, y, v) => { if (v < 1 && get(x, y) !== T.WATER) set(x, y, rand() < .5 ? T.ROCKY : T.PATH); });
    // camps: the goblins north-east of town, the bandits off the south road
    ellipse(85, 22, 5, 3.6, (x, y, v) => { if (v < .95) set(x, y, T.PATH); });
    ellipse(71, 85, 4, 3, (x, y, v) => { if (v < .95) set(x, y, T.PATH); });
    // --- the harbour pier, out into the sea ---
    rect(59, 3, 3, 11, T.BRIDGE);
    { const t = []; for (let y = 3; y <= 11; y++) for (let x = 62; x <= 63; x++) t.push([x, y]); moorShip(62, 7, 'ns', t); }
    // --- roads ---
    road([[60, 13], [60, 20], [59, 28], [60.5, 35], [60, 41]], 1, true);
    road([[55, 42], [46, 43], [38, 43.5], [30, 44], [22, 45], [12, 46]], 1, true);
    road([[65, 42], [74, 41.6], [84, 41], [92, 39.5]], 1, true);
    road([[60, 46], [61, 55], [59, 65], [61, 75], [60, 85], [62, 95], [61, 104], [62, 112]], 1, true);
    road([[60, 20], [70, 21], [79, 22]], .6);
    road([[20, 45], [18, 58], [17, 72], [19, 86], [17, 100], [18, 109]], .6);
    // the square
    ellipse(60, 42, 6.5, 4.5, (x, y, v) => { if (v < 1 - (Math.sin(x * 1.7) + Math.sin(y * 2.3)) * .08) set(x, y, T.COBBLE); });
    // --- Larkford ---
    building({ parts: [{ x: 48, y: 32, w: 9, h: 6 }], floor: T.STONE, door: [52, 37], roof: '#56688c', sign: ['coins'] });
    building({ parts: [{ x: 64, y: 31, w: 7, h: 6 }], floor: T.WOOD, door: [67, 36], roof: '#3f7a5a', sign: ['bag'] });
    building({ parts: [{ x: 66, y: 48, w: 8, h: 6 }], floor: T.STONE, door: [69, 48], roof: '#5a5560', sign: ['sword', '#cfd5dd'], chimney: [66, 52] });
    building({ parts: [{ x: 46, y: 47, w: 9, h: 6 }], floor: T.WOOD, door: [51, 47], roof: '#a8463a', sign: ['meat', '#a5602f'], chimney: [46, 49] });
    building({ parts: [{ x: 39, y: 37, w: 5, h: 4 }], floor: T.WOOD, door: [43, 38], roof: '#7a5a3a', chimney: [39, 37] });
    building({ parts: [{ x: 76, y: 35, w: 5, h: 4, ridge: 'z' }], floor: T.WOOD, door: [78, 38], roof: '#4a6a7a' });
    building({ parts: [{ x: 52, y: 56, w: 5, h: 4 }], floor: T.WOOD, door: [56, 57], roof: '#6a5a6a', chimney: [52, 59] });
    // Ashby, a hamlet down the south road
    building({ parts: [{ x: 54, y: 98, w: 5, h: 4 }], floor: T.WOOD, door: [58, 99], roof: '#8a6a4a', chimney: [54, 98] });
    building({ parts: [{ x: 66, y: 101, w: 5, h: 4, ridge: 'z' }], floor: T.WOOD, door: [66, 102], roof: '#5a6a4a' });
    const lane = pts => road(pts, .55, true);
    lane([[52, 38], [55, 40]]); lane([[67, 37], [65, 39]]); lane([[69, 47], [66, 45]]); lane([[51, 46], [54, 44]]);
    lane([[44, 38], [46, 42]]); lane([[78, 39], [77, 41]]); lane([[57, 57], [60, 57]]); lane([[59, 99], [61, 99]]); lane([[65, 102], [62, 102]]);
    // furniture
    put(50, 33, 'bank'); put(54, 33, 'bank'); furn(49, 36, 'plant'); furn(55, 36, 'chest'); furn(55, 34, 'shelf', 'coins'); rugs.push([51, 34, 3, 2, '#7a2a2a']);
    furn(65, 32, 'shelf', 'jars'); furn(69, 32, 'shelf', 'bolts'); furn(66, 33, 'counter'); furn(68, 33, 'counter'); furn(65, 35, 'barrel'); furn(69, 35, 'crate');
    put(67, 51, 'furnace'); put(71, 51, 'anvil'); furn(72, 49, 'barrel'); furn(72, 52, 'rack'); furn(67, 49, 'chest');
    put(47, 50, 'range'); furn(47, 48, 'counter'); furn(53, 49, 'barrel'); furn(52, 51, 'table', 'food'); furn(51, 51, 'chair', 'e'); furn(53, 51, 'chair', 'w'); furn(49, 51, 'pots');
    furn(40, 38, 'bed'); furn(41, 39, 'table', 'candle'); furn(77, 36, 'bed'); furn(79, 37, 'chest'); furn(53, 57, 'bed'); furn(54, 58, 'table', 'candle');
    furn(55, 99, 'bed'); furn(56, 100, 'chest'); furn(69, 102, 'bed'); furn(68, 103, 'table', 'candle');
    { const f = put(60, 42, 'fountain', 'mid'); for (const [x, y] of [[61, 42], [60, 43], [61, 43]]) put(x, y, 'fountainpart').part = f; }
    // --- the quarry: copper and tin by the road, iron further in, coal at the back ---
    [[94, 36, 'copper'], [93, 38, 'copper'], [95, 40, 'copper'], [95, 34, 'tin'], [94, 41, 'tin'], [96, 42, 'tin'],
      [99, 34, 'iron'], [101, 37, 'iron'], [100, 41, 'iron'], [98, 43, 'iron'], [104, 35, 'coal'], [106, 37, 'coal'], [105, 39, 'coal'], [103, 42, 'coal'],
      [114, 81, 'moonsilver'], [115, 83, 'moonsilver']].forEach(([x, y, k]) => { set(x, y, T.ROCKY); put(x, y, 'rock', k); });
    // --- fishing: shoals and shrimp off the harbour, trout and salmon in the river (each spot keeps its bank clear) ---
    const keep = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) reserved.add(idx(x + a, y + b)); };
    const fishAt = (x, y, k) => { put(x, y, 'fish', k); keep(x, y); };
    [[50, 'shoal'], [54, 'net'], [66, 'shoal'], [71, 'net']].forEach(([x, k]) => { for (let y = 24; y >= 0; y--) if (get(x, y) === T.WATER) { fishAt(x, y, k); break; } });
    [[30, 'rod'], [52, 'rod'], [60, 'rod'], [70, 'bait']].forEach(([y, k]) => { for (let x = 16; x < 36; x++) if (get(x, y) === T.WATER) { fishAt(x, y, k); break; } });
    // --- folk ---
    npcSpawns.push(['portmaster', 61, 7], ['larkbanker', 52, 33], ['larkshop', 67, 32], ['larksmith', 69, 50]);
    npcSpawns.forEach(([, x, y]) => reserved.add(idx(x, y)));
    // --- monsters: each list is nudged onto the nearest open ground ---
    const open = (x, y) => inb(x, y) && WALK[get(x, y)] && get(x, y) !== T.BRIDGE && !objs[idx(x, y)] && !reserved.has(idx(x, y));
    const spot = (x, y) => { for (let r = 0; r < 6; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (open(x + a, y + b)) return [x + a, y + b]; return [x, y]; };
    const crowd = (type, list) => mobs(type, list.map(([x, y]) => spot(x, y)));
    crowd('rat', [[55, 18], [65, 18], [57, 23], [64, 25]]);
    crowd('goblin', [[82, 21], [85, 19], [88, 22], [84, 24], [87, 25], [81, 23]]); crowd('goblin_shaman', [[86, 21]]);
    crowd('wolf', [[13, 66], [21, 72], [12, 79], [22, 82], [14, 88]]);
    crowd('spider', [[23, 95], [27, 99], [12, 99], [24, 105]]);
    crowd('bandit', [[68, 83], [72, 87], [74, 83], [69, 88]]);
    crowd('golem', [[14, 113], [19, 116], [13, 119]]);
    // camps and ruins
    const NO_DECO = new Set([T.PATH, T.COBBLE, T.BRIDGE, T.WOOD, T.STONE, T.WALL, T.WATER, T.VOID]);
    const deco = (x, y, t, k) => (!inb(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || NO_DECO.has(get(x, y))) ? null : put(x, y, t, k);
    const free = (x, y, t, k) => (!inb(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || !WALK[get(x, y)] || get(x, y) === T.BRIDGE) ? null : put(x, y, t, k);
    free(85, 22, 'fire'); free(82, 20, 'tent', '#7a4a3a'); free(88, 20, 'tent', '#6a7a3a'); free(84, 25, 'bonepile'); free(89, 23, 'totem'); free(81, 22, 'banner', '#a83c3c');
    free(71, 85, 'fire'); free(69, 83, 'tent', '#5a4a3a'); free(73, 87, 'crate'); free(73, 84, 'barrel');
    for (const [x, y] of [[12, 112], [18, 111], [21, 117], [11, 117], [16, 120], [20, 113]]) free(x, y, 'ruin');
    free(16, 116, 'statue');
    // the harbour: crates and nets by the landing
    free(57, 14, 'crate'); free(57, 15, 'barrel'); free(63, 14, 'netrack'); free(63, 15, 'crate');
    // lamps round the square and up the harbour road
    for (const [x, y] of [[53, 39], [67, 39], [53, 45], [67, 45], [58, 30], [62, 22], [58, 16]]) free(x, y, 'lamp');
    free(64, 46, 'well');
    // signs
    deco(62, 15, 'sign', 'Larkford Harbour. Portmaster Hesk sails to Emberhollow. South: Larkford.');
    deco(56, 47, 'sign', 'Larkford. North: the harbour. West: the River Lark. East: the quarry. South: the road to Ashby.');
    deco(31, 46, 'sign', 'The River Lark. Willows along the banks; trout and salmon in the water.');
    deco(90, 42, 'sign', 'Larkford Quarry. Copper and tin by the road, iron further in, coal at the back.');
    deco(72, 19, 'sign', 'Goblins ahead. Turn back.');
    deco(21, 57, 'sign', 'The Greywood. Wolves. Further south: spiders, and the old ruins.');
    deco(63, 72, 'sign', 'South: Ashby. Bandits have been seen on this road.');
    deco(63, 97, 'sign', 'Ashby. North: Larkford.');
    deco(91, 76, 'sign', 'Glimmer Mere. Something glints on the far shore.');
    // --- trees: plain trees and oaks round the town, willows along the river, the Greywood thick in the south-west ---
    const tree = (x, y, k) => { const g = get(x, y); if ((g === T.GRASS || g === T.FLOWER) && !objs[idx(x, y)] && !reserved.has(idx(x, y))) put(x, y, 'tree', k); };
    const nearWater = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (get(x + a, y + b) === T.WATER) return true; return false; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const q = rand(), dTown = Math.hypot(x - 60, y - 42);
      if (dTown < 13 || (x > 52 && x < 68 && y < 22) || (Math.abs(x - 61) < 4 && y > 95 && y < 106)) continue;
      if (y >= 20 && y <= 64 && x < 40 && nearWater(x, y, 2) && !nearWater(x, y, 0)) { if (y >= 34 && y <= 50 && q < .12) tree(x, y, 'willow'); else if (q < .04) tree(x, y, 'tree'); continue; } // (one willow stand, about 8 trees, per WORLD_SPREAD B3)
      if (x < 25 && y > 58 && y < 108) { if (q < .16) tree(x, y, rand() < .08 ? 'oak' : 'tree'); else if (q < .18) deco(x, y, 'bush'); else if (q < .19) deco(x, y, 'mushrooms'); continue; }
      if (dTown < 32) { if (q < .045) tree(x, y, rand() < .07 ? 'oak' : 'tree'); else if (q < .052) deco(x, y, 'bush'); continue; }
      if (q < .022) tree(x, y, rand() < .05 ? 'oak' : 'tree'); else if (q < .028) deco(x, y, 'bush'); else if (q < .031) deco(x, y, 'boulder');
    }
    // the lone yew, out in the far south-east corner
    tree(116, 115, 'yew'); free(114, 117, 'boulder'); free(118, 113, 'boulder');
    // --- foraging ---
    const forage = (x, y, t) => { const [a, b] = spot(x, y); deco(a, b, t); };
    [[45, 56, 'berrybush'], [74, 55, 'berrybush'], [47, 28, 'berrybush'], [76, 28, 'berrybush'], [15, 64, 'mushrooms'], [20, 76, 'mushrooms'], [12, 92, 'mushrooms'],
      [31, 36, 'herbpatch'], [21, 52, 'herbpatch'], [32, 66, 'herbpatch'], [84, 55, 'nutbush'], [90, 60, 'nutbush'], [80, 68, 'nutbush'],
      [48, 76, 'flowerpatch'], [52, 86, 'flowerpatch'], [74, 96, 'flowerpatch'], [56, 104, 'crabtree'], [69, 107, 'crabtree']].forEach(([x, y, t]) => forage(x, y, t));
    // --- the lie of the land: gentle hills, flat in town, by the water and round the camps ---
    {
      const CW = W + 1, ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
      const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j);
        return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
      const fbm = (x, y) => vn(x / 21 + 9.1, y / 21 + 1.7) * .58 + vn(x / 10 + 5, y / 10 + 8) * .29 + vn(x / 4.7, y / 4.7 + 3) * .13;
      const dist = src => { const d = new Float32Array(W * H).fill(99), q = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (src(x, y)) { d[idx(x, y)] = 0; q.push(idx(x, y)); }
        for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % W, cy = (c / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + a, ny = cy + b; if (!inb(nx, ny)) continue; const n = idx(nx, ny); if (d[n] > d[c] + 1) { d[n] = d[c] + 1; q.push(n); } } }
        return d; };
      const dWater = dist((x, y) => { const t = get(x, y); return t === T.WATER || t === T.SAND || t === T.BRIDGE; });
      const inB = new Uint8Array(W * H); for (const b of buildings) for (const i of b.tiles) inB[i] = 1;
      const dBuild = dist((x, y) => inB[idx(x, y)]);
      const at = (d, i, j) => Math.min(d[idx(Math.max(0, Math.min(W - 1, i - 1)), Math.max(0, Math.min(H - 1, j - 1)))], d[idx(Math.min(W - 1, i), Math.max(0, Math.min(H - 1, j - 1)))], d[idx(Math.max(0, Math.min(W - 1, i - 1)), Math.min(H - 1, j))], d[idx(Math.min(W - 1, i), Math.min(H - 1, j))]);
      const PLAT = [[100, 38, 7, 1.1], [85, 22, 5, 1.4], [71, 85, 4], [16, 115, 6, 1.8], [62, 101, 7, .4], [114, 82, 3, .8], [116, 115, 3]];
      const raw = (i, j) => { const f = fbm(i, j), hill = .35 + Math.pow(Math.max(0, f - .2) / .8, 1.25) * 4.2;
        return hill * ss(1, 4.5, at(dWater, i, j)) * ss(2, 5.5, at(dBuild, i, j)) * ss(7, 15, Math.hypot(i - 60, j - 42)); };
      const pv = PLAT.map(([x, y, r, h]) => h != null ? h : raw(x, y));
      for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
        let e = raw(i, j);
        PLAT.forEach(([x, y, r], k) => { const w = 1 - ss(r, r + 5, Math.hypot(i - .5 - x, j - .5 - y)); if (w > 0) e += (pv[k] - e) * w * ss(.5, 3, at(dWater, i, j)); });
        elev[j * CW + i] = e;
      }
    }
    relaxSlopes(W + 1);
    { const CW = W + 1, n = new Uint8Array(CW * (H + 1));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = objs[idx(x, y)]; if (!o || o.t !== 'rock' || ter[idx(x, y)] !== T.ROCKY) continue; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) n[(y + b) * CW + x + a]++; }
      for (let i = 0; i < n.length; i++) if (n[i]) elev[i] += Math.min(1.3, .45 + n[i] * .25); }
    makeMini(W);
  }

  function relaxSlopes(LW) {
      const CW = W + 1, RH = H + 1, SLOPE = .36, D = SLOPE * Math.SQRT2, e = elev;
      const fixed = new Uint8Array(CW * RH); for (let i = 0; i < e.length; i++) if (e[i] < .02) fixed[i] = 1;
      for (let it = 0; it < 40; it++) {
        let ch = false;
        const relax = (i, j) => { const c = j * CW + i; let v = e[c];
          for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= LW || y >= RH) continue;
            const lim = e[y * CW + x] + (a && b ? D : SLOPE); if (v > lim) v = lim; }
          if (v < e[c] - 1e-4) { e[c] = v; ch = true; } };
        for (let j = 0; j < RH; j++) for (let i = 0; i < LW; i++) relax(i, j);
        for (let j = RH - 1; j >= 0; j--) for (let i = LW - 1; i >= 0; i--) relax(i, j);
        if (!ch) break;
      }
      for (let pass = 0; pass < 2; pass++) { const c0 = e.slice();
        for (let j = 1; j < RH - 1; j++) for (let i = 1; i < LW - 1; i++) { const c = j * CW + i; if (fixed[c]) continue;
          let sum = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const k = (a || b) ? (a && b ? .5 : 1) : 2; sum += c0[(j + b) * CW + i + a] * k; w += k; }
          e[c] = Math.min(c0[c], sum / w) * .5 + sum / w * .5; } }
  }
  // --- the minimap picture (hill shading on the land part, x below LW) ---
  function makeMini(LW) {
    mini = document.createElement('canvas'); mini.width = W; mini.height = H;
    const g = mini.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = objs[idx(x, y)];
      g.fillStyle = o ? (o.t === 'tree' ? '#2c5e26' : o.t === 'rock' ? '#5a5652' : o.t === 'fish' ? '#9fd0ff' : o.t === 'fence' ? '#8a5a2b' : MINI_OBJ[o.t] || (DECOR.has(o.t) ? MINI[ter[idx(x, y)]] : '#c9a23a')) : MINI[ter[idx(x, y)]];
      g.fillRect(x, y, 1, 1);
      // hill shading: slopes facing the light are brighter, the far sides darker
      if (x < LW && ter[idx(x, y)] !== T.WATER) { const CW = W + 1, sl = (elev[y * CW + x] - elev[(y + 1) * CW + x + 1]) * .9 + elev[y * CW + x] * .04;
        if (Math.abs(sl) > .02) { g.fillStyle = sl > 0 ? `rgba(255,250,220,${Math.min(.35, sl)})` : `rgba(10,20,10,${Math.min(.4, -sl)})`; g.fillRect(x, y, 1, 1); } }
    }
  }

  // Breadth-first search. Returns the list of steps to the first tile where isGoal is true.
  // If the goal can't be reached and (tx,ty) is given, walks as close to it as possible instead.
  const stamp = new Uint32Array(W * H), prev = new Int32Array(W * H), queue = new Int32Array(W * H);
  let gen = 0;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  // (gates: a closed gate is no bar, for townsfolk who open it as they come to it)
  function findPath(sx, sy, isGoal, tx, ty, gates, lim = 70) {
    const blocked = gates ? (x, y) => blockedAt(x, y) && !(objs[idx(x, y)] && objs[idx(x, y)].t === 'gate') : blockedAt;
    gen++; let h = 0, t = 0, found = -1, best = -1, bestD = 1e9;
    const s = idx(sx, sy); stamp[s] = gen; queue[t++] = s;
    while (h < t) {
      const c = queue[h++], cx = c % W, cy = (c / W) | 0;
      if (isGoal(cx, cy)) { found = c; break; }
      if (tx !== undefined) { const d = Math.abs(cx - tx) + Math.abs(cy - ty); if (d < bestD) { bestD = d; best = c; } }
      if (Math.abs(cx - sx) > lim || Math.abs(cy - sy) > lim) continue;
      for (let i = 0; i < 8; i++) {
        const dx = DIRS[i][0], dy = DIRS[i][1], nx = cx + dx, ny = cy + dy;
        if (!inb(nx, ny)) continue;
        const n = idx(nx, ny);
        if (stamp[n] === gen || blocked(nx, ny)) continue;
        if (dx && dy && (blocked(cx + dx, cy) || blocked(cx, cy + dy))) continue;
        stamp[n] = gen; prev[n] = c; queue[t++] = n;
      }
    }
    if (found < 0) { if (tx === undefined || best < 0) return null; found = best; }
    const path = [];
    for (let c = found; c !== s; c = prev[c]) path.push([c % W, (c / W) | 0]);
    return straighten(sx, sy, path.reverse(), blocked);
  }
  // The search above finds a shortest route but a crooked one (all the slanting steps first, then the straight ones).
  // Pull it tight: from each corner, head in a straight line for the farthest point down the route that is in clear
  // view, so you walk the way a person would. A straight line never takes more steps than the route it replaces.
  // Each step also carries the exact spot on the straight line (sx, sy): the game moves a tile at a time, but you are
  // drawn on the line itself, so a slanting walk is truly straight. The line must keep a body's width clear of
  // anything solid all the way along, so the drawn walk never brushes through a wall or a tree.
  function lineSteps(ax, ay, bx, by, blocked) {
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)), out = []; let cx = ax, cy = ay;
    for (let k = 1; k <= n; k++) {
      const nx = Math.round(ax + (bx - ax) * k / n), ny = Math.round(ay + (by - ay) * k / n), dx = nx - cx, dy = ny - cy;
      if (blocked(nx, ny) || (dx && dy && (blocked(cx + dx, cy) || blocked(cx, cy + dy)))) return null;
      for (const h of [k - .5, k]) { const fx = ax + (bx - ax) * h / n, fy = ay + (by - ay) * h / n;
        for (const [ox, oy] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) if (blocked(Math.round(fx + ox), Math.round(fy + oy))) return null; }
      const st = [nx, ny]; st.sx = ax + (bx - ax) * k / n; st.sy = ay + (by - ay) * k / n; out.push(st); cx = nx; cy = ny;
    }
    return out;
  }
  function straighten(sx, sy, path, blocked) {
    if (path.length < 3) return path;
    const pts = [[sx, sy], ...path], out = [], last = pts.length - 1;
    for (let i = 0; i < last;) {
      let j = Math.min(last, i + 24), seg = null;
      for (; j > i; j--) if ((seg = lineSteps(pts[i][0], pts[i][1], pts[j][0], pts[j][1], blocked)) && seg.length <= j - i) break; else seg = null;
      if (!seg) { j = i + 1; seg = [pts[j]]; }
      out.push(...seg); i = j;
    }
    return out;
  }

  const REGIONS = MAINLAND ? {
    surface: { x: 0, y: 0, w: W, h: H, name: 'The Southreach', labels: [['Larkford Harbour', 60, 2], ['Larkford', 60, 28], ['River Lark', 20, 30], ['Larkford Quarry', 100, 29], ['Goblin camp', 85, 15], ['The Greywood', 15, 70], ['Reedwater', 39, 84], ['Old Ruins', 16, 107], ['Ashby', 62, 93], ['Bandit camp', 71, 79], ['Glimmer Mere', 100, 74], ['Lone yew', 116, 109]] },
  } : {
    surface: { x: 0, y: 0, w: 118, h: 158, name: 'Tutorial Island', labels: [['Redfang Camp', 90, 8], ['Mudfoot Camp', 86, 66], ['Emberhollow', 56, 41], ['West Woods', 24, 56], ["Woodsman's Camp", 19, 38], ['Practice Yard', 36, 51], ["Forager's Glade", 14, 53], ['Old Grove', 15, 8], ['Old Watchtower', 16, 22], ['Mine', 58, 4], ['Farm', 81, 28], ['Empty Camp', 22, 69], ['Mirror Lake', 58, 78], ['Pondside Course', 32, 21], ['Allotments', 76, 36], ['Dock', 106, 44],
      ['Kettleby', 60, 107], ['Reedmere', 20, 103], ['Gloomdell', 15, 121], ['Tor Quarry', 20, 133], ['Pastures', 62, 149], ["Gazer's Knoll", 92, 100], ['Sandkilns', 95, 120], ['Pearl Bay', 112, 131]] },
    cellars: { x: 142, y: 138, w: 18, h: 11, name: 'Village Cellars', labels: [['Cellar', 148, 139], ['Storeroom', 156, 140]] },
    innup: { x: 149, y: 0, w: 12, h: 12, name: 'The inn, upstairs', labels: [['Bunk room', 154, 2]] },
    grotto: { x: 164, y: 135, w: 32, h: 22, name: 'Glowworm Grotto', labels: [['Glowworm Grotto', 178, 138], ['Still Pool', 190, 147]] },
    depths: { x: 147, y: 12, w: 46, h: 122, name: 'The Depths', labels: [['Ladder', 156, 42], ['Bone Hall', 177, 38], ['Moonsilver Cavern', 178, 13], ['Throne Room', 178, 63], ['Main Cavern', 154, 98], ['Crystal Gallery', 182, 98], ['Sump Cavern', 182, 116]] },
  };
  return { INN_UP, land: LAND, LW, SPAWN, bunting: MAINLAND ? [] : [[54, 45, 59, 45], [54, 48, 59, 48], [54, 45, 54, 48], [59, 45, 59, 48]], W, H, T, build, get, obj, blocked, findPath, setSea: f => { sea = f; }, REGIONS, buildings, rugs, inside, mobSpawns, npcSpawns, objs, idx, elev, get mini() { return mini; } };
})();
