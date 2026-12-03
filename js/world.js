'use strict';
// Emberhollow - the map: terrain, objects, spawn points and pathfinding.
const World = (() => {
  const W = 200, H = 96;
  const T = { VOID: 0, GRASS: 1, FLOWER: 2, PATH: 3, SAND: 4, WATER: 5, WOOD: 6, STONE: 7, WALL: 8, ROCKY: 9, CAVE: 10, BRIDGE: 11 };
  const WALK = [0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1];
  const MINI = ['#0d0b10', '#4c8a3a', '#57963f', '#b89a62', '#dccb8c', '#3b78c2', '#9b6b3c', '#8b8a94', '#3a3840', '#8c8475', '#5a5262', '#8f6238'];
  // decorations show on the minimap only when they are big
  const MINI_OBJ = { boulder: '#7a7670', menhir: '#7a7670', windmill: '#e0d8c8', lighthouse: '#e8e0d0', tent: '#8a6a40', crop: '#6a8a3a', haybale: '#c9a84a', stall: '#a8733a', statue: '#b0adb6' };
  const DECOR = new Set(['lamp', 'sign', 'statue', 'bench', 'woodpile', 'stall', 'cart', 'dummy', 'target', 'rack', 'windmill', 'crop', 'scarecrow', 'haybale', 'trough', 'coop', 'hive', 'lighthouse', 'netrack', 'tent', 'menhir', 'boulder', 'log']);
  const ter = new Uint8Array(W * H), objs = new Array(W * H).fill(null);
  const mobSpawns = [], npcSpawns = [], reserved = new Set();
  let mini = null;
  const idx = (x, y) => y * W + x, inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const get = (x, y) => inb(x, y) ? ter[idx(x, y)] : T.VOID;
  const obj = (x, y) => inb(x, y) ? objs[idx(x, y)] : null;
  const blocked = (x, y) => !inb(x, y) || !WALK[ter[idx(x, y)]] || !!objs[idx(x, y)];
  function set(x, y, t) { if (inb(x, y)) ter[idx(x, y)] = t; }
  function rect(x, y, w, h, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, t); }
  function ellipse(cx, cy, rx, ry, fn) { for (let y = Math.floor(cy - ry * 1.6); y <= cy + ry * 1.6; y++) for (let x = Math.floor(cx - rx * 1.6); x <= cx + rx * 1.6; x++) { const v = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; fn(x, y, v); } }
  function put(x, y, t, k) { const o = { x, y, t, k, dead: 0 }; objs[idx(x, y)] = o; return o; }
  const buildings = [];
  function building(x, y, w, h, floor, dx, dy, roof, sign, chimney) { rect(x, y, w, h, T.WALL); rect(x + 1, y + 1, w - 2, h - 2, floor); set(dx, dy, floor); buildings.push({ x, y, w, h, dx, dy, roof, sign, chimney, alpha: 1 }); }
  function mobs(type, list) { list.forEach(([x, y]) => { mobSpawns.push({ type, x, y }); reserved.add(idx(x, y)); }); }

  function build() {
    const rand = Art.rng(1337);
    // --- the island ---
    rect(0, 0, 140, H, T.WATER);
    for (let y = 0; y < H; y++) for (let x = 0; x < 140; x++) {
      const d = Math.min(x - (5 + Math.sin(y * .31) * 1.4), (101 + Math.sin(y * .23 + 1) * 1.5) - x, y - (5 + Math.sin(x * .27) * 1.3), (H - 6 + Math.sin(x * .19 + 2) * 1.4) - y);
      if (d >= 1.5) set(x, y, rand() < .035 ? T.FLOWER : T.GRASS); else if (d >= 0) set(x, y, T.SAND);
    }
    // lake and mine
    ellipse(58, 78, 15, 7, (x, y, v) => { if (v < 1) set(x, y, T.WATER); else if (v < 1.35) set(x, y, T.SAND); });
    ellipse(58, 14, 15, 7, (x, y, v) => { if (v < 1 && get(x, y) !== T.WATER) set(x, y, T.ROCKY); });
    // camps
    ellipse(90, 18, 6, 5, (x, y, v) => { if (v < 1) set(x, y, T.PATH); });
    ellipse(17, 76, 5, 4, (x, y, v) => { if (v < 1) set(x, y, T.PATH); });
    // roads and the dock
    rect(28, 47, 74, 2, T.PATH); rect(56, 20, 2, 50, T.PATH); rect(100, 47, 10, 2, T.BRIDGE);
    // --- village ---
    building(46, 38, 7, 7, T.STONE, 49, 44, '#56688c', ['coins']); rect(49, 45, 1, 2, T.PATH);   // bank
    building(60, 38, 7, 7, T.WOOD, 63, 44, '#3f7a5a', ['bag']); rect(63, 45, 1, 2, T.PATH);    // general store
    building(60, 51, 8, 7, T.STONE, 63, 51, '#5a5560', ['sword', '#cfd5dd'], 66); rect(63, 49, 1, 2, T.PATH);   // smithy
    building(45, 51, 8, 7, T.WOOD, 49, 51, '#a8463a', ['meat', '#a5602f'], 46); rect(49, 49, 1, 2, T.PATH);    // kitchen
    building(71, 51, 6, 6, T.WOOD, 73, 51, '#8a5a2b', ['hide', '#a8703c', '#8f5c2e']); rect(73, 49, 1, 2, T.PATH);    // tannery
    building(36, 38, 7, 7, T.WOOD, 39, 44, '#c9a24f', ['scroll'], 41); rect(39, 45, 1, 2, T.PATH);    // elder's house
    put(47, 39, 'bank'); put(51, 39, 'bank');
    put(61, 39, 'crate'); put(65, 39, 'crate'); put(61, 42, 'barrel'); put(65, 42, 'barrel');
    put(61, 55, 'furnace'); put(66, 55, 'anvil'); put(66, 52, 'barrel');
    put(46, 55, 'range'); put(51, 55, 'barrel'); put(51, 52, 'crate');
    put(72, 55, 'workbench'); put(75, 52, 'crate');
    put(37, 39, 'bed'); put(41, 39, 'crate'); put(53, 45, 'well');
    npcSpawns.push(['elder', 58, 45], ['banker', 49, 40], ['shopkeeper', 63, 40], ['smith', 63, 54], ['cook', 49, 54], ['tanner', 74, 54], ['fisher', 59, 69], ['captain', 59, 23]);
    npcSpawns.forEach(([, x, y]) => reserved.add(idx(x, y)));
    // --- farm ---
    for (let x = 72; x <= 90; x++) { put(x, 30, 'fence'); if (x !== 76 && x !== 85) put(x, 43, 'fence'); }
    for (let y = 31; y < 43; y++) { put(72, y, 'fence').v = 1; put(81, y, 'fence').v = 1; put(90, y, 'fence').v = 1; }
    for (let y = 30; y <= 43; y++) for (let x = 72; x <= 90; x++) if (get(x, y) === T.FLOWER) set(x, y, T.GRASS);
    mobs('chicken', [[74, 32], [77, 35], [75, 39], [79, 33], [78, 40]]);
    mobs('cow', [[83, 33], [87, 36], [84, 40], [88, 32]]);
    mobs('rat', [[50, 61], [54, 64], [60, 62], [63, 65]]);
    put(90, 18, 'fire'); put(87, 16, 'crate'); put(93, 20, 'crate');
    mobs('goblin', [[87, 18], [92, 16], [89, 21], [93, 18], [86, 20], [91, 14]]);
    mobs('wolf', [[12, 14], [18, 18], [10, 24], [20, 28], [15, 32]]);
    put(17, 76, 'fire'); put(14, 74, 'crate'); put(20, 78, 'barrel');
    mobs('bandit', [[14, 76], [19, 74], [16, 78], [20, 76], [15, 73]]);
    // --- mine ---
    put(58, 9, 'ladder', 'down');
    ellipse(58, 14, 15, 7, (x, y, v) => {
      if (v >= .92 || get(x, y) !== T.ROCKY || (x >= 55 && x <= 59) || rand() > .13) return;
      put(x, y, 'rock', x < 51 ? 'copper' : x < 55 ? 'tin' : x < 67 ? 'iron' : 'coal');
    });
    // --- fishing spots ---
    [53, 57, 61].forEach(x => { for (let y = 62; y < 80; y++) if (get(x, y) === T.WATER) { put(x, y, 'fish', 'net'); break; } });
    [75, 78, 81].forEach(y => { for (let x = 36; x < 60; x++) if (get(x, y) === T.WATER) { put(x, y, 'fish', 'rod'); break; } });
    put(105, 46, 'fish', 'cage'); put(107, 49, 'fish', 'cage'); put(110, 47, 'fish', 'harpoon'); put(110, 48, 'fish', 'harpoon');
    // --- decorations: things that make the island feel lived in (most can only be examined) ---
    const NO_DECO = new Set([T.PATH, T.BRIDGE, T.WOOD, T.STONE, T.WALL, T.WATER, T.VOID]);
    const deco = (x, y, t, k) => (!inb(x, y) || objs[idx(x, y)] || reserved.has(idx(x, y)) || NO_DECO.has(get(x, y))) ? null : put(x, y, t, k);
    // village: lamp posts that light up at night, a statue on the green, a market, benches and log piles
    [[45, 46], [55, 45], [59, 49], [68, 46], [34, 49], [78, 49], [55, 58], [55, 33], [97, 46], [54, 20], [60, 21], [70, 50]].forEach(([x, y]) => deco(x, y, 'lamp'));
    deco(55, 49, 'sign'); deco(30, 46, 'sign'); deco(99, 49, 'sign');
    deco(54, 41, 'statue');
    deco(59, 45, 'bench'); deco(52, 46, 'bench'); deco(54, 43, 'bench');
    deco(44, 41, 'woodpile'); deco(53, 54, 'woodpile'); deco(68, 56, 'woodpile');
    deco(37, 51, 'stall', '#b8433a'); deco(40, 51, 'stall', '#3f6aa8'); deco(43, 51, 'stall', '#3f7a5a');
    deco(36, 53, 'crate'); deco(39, 53, 'barrel'); deco(42, 54, 'crate'); deco(69, 52, 'cart');
    // a practice yard west of the village, for learning to fight
    deco(33, 54, 'dummy'); deco(35, 55, 'dummy'); deco(33, 57, 'dummy'); deco(37, 58, 'target'); deco(39, 58, 'target'); deco(36, 60, 'rack');
    // farm: a windmill, a vegetable patch with a scarecrow, hay, a trough, a hen house and beehives
    [[77, 25], [78, 25], [77, 26], [78, 26]].forEach(([x, y], i) => deco(x, y, 'windmill', i ? 'part' : ''));
    for (let x = 77; x <= 89; x++) if (x !== 80 && x !== 84 && x !== 85) { deco(x, 44, 'crop', 'cabbage'); deco(x, 45, 'crop', x % 2 ? 'pumpkin' : 'carrot'); }
    deco(80, 44, 'scarecrow');
    deco(88, 42, 'haybale'); deco(89, 41, 'haybale'); deco(86, 42, 'haybale'); deco(86, 34, 'trough'); deco(73, 31, 'coop');
    deco(70, 35, 'hive'); deco(70, 38, 'hive'); deco(69, 36, 'hive');
    // the coast: a lighthouse above the dock, a net drying by the lake, a cart at the mine
    deco(98, 42, 'lighthouse'); deco(62, 68, 'netrack'); deco(60, 19, 'cart', 'mine');
    // camps
    deco(88, 14, 'tent', '#6a7a3a'); deco(95, 18, 'tent', '#7a6a3a'); deco(84, 19, 'rack');
    deco(12, 75, 'tent', '#6a3a3a'); deco(18, 80, 'tent', '#4a4a5a'); deco(22, 75, 'rack');
    // a ring of old standing stones in the Old Grove
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; deco(Math.round(15 + Math.cos(a) * 3.4), Math.round(9 + Math.sin(a) * 3), 'menhir'); }
    // boulders and fallen logs out in the wilds (their own dice, so the trees stay where they were)
    const drand = Art.rng(4242);
    for (let y = 0; y < H; y++) for (let x = 0; x < 140; x++) {
      const village = x > 30 && x < 82 && y > 30 && y < 62, farm = x >= 66 && x <= 92 && y >= 22 && y <= 46;
      if (village || farm || get(x, y) !== T.GRASS) continue;
      const q = drand();
      if (q < .005) deco(x, y, 'boulder'); else if (q < .008 && x < 44) deco(x, y, 'log');
    }
    // --- trees and bushes ---
    const nearPath = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const t = get(x + a, y + b); return t === T.PATH || t === T.BRIDGE || t === T.WOOD || t === T.STONE; });
    for (let y = 0; y < H; y++) for (let x = 0; x < 140; x++) {
      if (get(x, y) !== T.GRASS || objs[idx(x, y)] || reserved.has(idx(x, y)) || nearPath(x, y)) continue;
      const lake = ((x - 58) / 15) ** 2 + ((y - 78) / 7) ** 2, village = x > 32 && x < 80 && y > 34 && y < 60, farm = x >= 70 && x <= 92 && y >= 28 && y <= 45;
      const camp = ((x - 17) / 7) ** 2 + ((y - 76) / 6) ** 2 < 1, yard = (x >= 31 && x <= 41 && y >= 52 && y <= 62) || ((x - 15) / 4.6) ** 2 + ((y - 9) / 4.2) ** 2 < 1, q = rand();
      if (lake < 2.1 && x < 52) { if (q < .3) put(x, y, 'tree', 'willow'); continue; }
      if (yard) continue;
      if (x < 40 && !camp) {
        if (q < .15) put(x, y, 'tree', x < 13 ? (rand() < .4 ? 'yew' : 'maple') : x < 24 ? (y < 44 && rand() < .55 ? 'maple' : 'oak') : x < 32 ? (rand() < .6 ? 'oak' : 'tree') : 'tree');
      } else if (!village && !farm && !camp) { if (q < .028) put(x, y, 'tree', rand() < .2 ? 'oak' : 'tree'); else if (q < .04) put(x, y, 'bush'); }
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
    mobs('rat', [[158, 46], [160, 50]]); mobs('spider', [[172, 43], [175, 53], [182, 45]]);
    mobs('skeleton', [[178, 48], [181, 52], [174, 48], [182, 42], [172, 72], [184, 80]]);
    mobs('golem', [[172, 20], [180, 24], [185, 19]]); mobs('king', [[178, 76]]);
    // --- minimap picture ---
    mini = document.createElement('canvas'); mini.width = W; mini.height = H;
    const g = mini.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = objs[idx(x, y)];
      g.fillStyle = o ? (o.t === 'tree' ? '#2c5e26' : o.t === 'rock' ? '#5a5652' : o.t === 'fish' ? '#9fd0ff' : o.t === 'fence' ? '#8a5a2b' : MINI_OBJ[o.t] || (DECOR.has(o.t) ? MINI[ter[idx(x, y)]] : '#c9a23a')) : MINI[ter[idx(x, y)]];
      g.fillRect(x, y, 1, 1);
    }
  }

  // Breadth-first search. Returns the list of steps to the first tile where isGoal is true.
  // If the goal can't be reached and (tx,ty) is given, walks as close to it as possible instead.
  const stamp = new Uint32Array(W * H), prev = new Int32Array(W * H), queue = new Int32Array(W * H);
  let gen = 0;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  function findPath(sx, sy, isGoal, tx, ty) {
    gen++; let h = 0, t = 0, found = -1, best = -1, bestD = 1e9;
    const s = idx(sx, sy); stamp[s] = gen; queue[t++] = s;
    while (h < t) {
      const c = queue[h++], cx = c % W, cy = (c / W) | 0;
      if (isGoal(cx, cy)) { found = c; break; }
      if (tx !== undefined) { const d = Math.abs(cx - tx) + Math.abs(cy - ty); if (d < bestD) { bestD = d; best = c; } }
      if (Math.abs(cx - sx) > 70 || Math.abs(cy - sy) > 70) continue;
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
    return path.reverse();
  }

  const REGIONS = {
    surface: { x: 0, y: 0, w: 118, h: 96, labels: [['Emberhollow', 56, 36], ['West Woods', 22, 50], ['Old Grove', 15, 8], ['Wolf Run', 16, 22], ['Mine', 58, 4], ['Farm', 81, 28], ['Goblin Camp', 90, 10], ['Bandit Camp', 22, 69], ['Mirror Lake', 58, 78], ['Dock', 106, 44]] },
    depths: { x: 147, y: 12, w: 46, h: 76, labels: [['Ladder', 156, 42], ['Bone Hall', 177, 38], ['Moonsilver Cavern', 178, 13], ['Throne Room', 178, 63]] },
  };
  return { W, H, T, build, get, obj, blocked, findPath, REGIONS, buildings, mobSpawns, npcSpawns, objs, idx, get mini() { return mini; } };
})();
