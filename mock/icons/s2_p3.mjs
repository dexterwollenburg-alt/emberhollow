import fs from 'fs';
let s = fs.readFileSync('s2_draw.mjs', 'utf8');
const cut = (a, b, txt) => { const i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < 0) throw new Error(a); s = s.slice(0, i) + txt + s.slice(j); };
cut('function lump(', '// ---------- bar', `function lump(g, cx, cy, r, seed, opt = {}) {
  const n = 7, vs = [], sq = opt.sq || .85, m = opt.map || {};
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + seed, rr = r * (.8 + .2 * Math.sin(seed * 3.7 + i * 2.3)); vs.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * sq]); }
  const segD = (px, py, [x1, y1], [x2, y2]) => { const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); };
  const ox = cx - r * .18, oy = cy - r * .22;
  g.poly(vs, (x, y) => {
    const px = x + .5, py = y + .5;
    let best = 1e9; for (let i = 0; i < n; i++) best = Math.min(best, segD(px, py, vs[i], vs[(i + 1) % n]));
    const v = ((px - cx) * .62 + (py - cy) * .78) / r + (best < .9 ? .25 : 0);
    const c = Math.hypot(px - ox + r * .15, py - oy + r * .1) < r * .2 ? '1' : v < -.5 ? '1' : v < -.05 ? '2' : v < .4 ? '3' : v < .72 ? '4' : '5';
    return m[c] || c;
  });
}
const PILE = [[12, 7, 4.4, .3], [7.5, 12, 4.6, 1.1], [16.5, 11.5, 4.5, 2.2], [12, 12.2, 3.8, 6.1], [5.6, 17.6, 4.1, 3.1], [18.4, 17.6, 4, 4.4], [12, 17.4, 4.9, 5.3]];
const GREY = { 1: '6', 2: '6', 3: '7', 4: '8', 5: '9' };
// ---------- ore: a heap of grey rock chunks, some veined with ore, some mostly ore ----------
{
  const g = new Grid();
  g.ellipse(12, 14.5, 8.5, 6.5, '9');
  const grey = [true, false, true, true, true, false, true];
  PILE.forEach(([x, y, r, sd], i) => lump(g, x, y, r, sd, grey[i] ? { map: GREY } : {}));
  // ore showing in the grey chunks
  stamp(g, 11, 5, ['12', '234']);                 // top chunk
  stamp(g, 16, 9, ['.1', '23', '34.']); stamp(g, 18, 13, ['3']); // mid-right: a vein
  stamp(g, 12, 12, ['2']);
  stamp(g, 4, 16, ['12', '.3']);                   // bottom-left
  stamp(g, 10, 16, ['.12', '1234', '.34']); stamp(g, 14, 19, ['23']); // front chunk
  add('ore', g, " col: '#c8763a', col2: '#8c8782',");
}

// ---------- coal: a heap of glossy black lumps ----------
{
  const g = new Grid();
  g.ellipse(12, 14.5, 8.5, 6.5, '5');
  for (const [x, y, r, sd] of PILE) lump(g, x + (x < 12 ? .3 : 0), y, r * (sd === 5.3 ? 1 : .97), sd + .9);
  add('coal', g, " col: '#2a2730',");
}

`);
cut('// ---------- chalk', '// ---------- bricks', `// ---------- chalk: two round sticks of chalk, flat dusty ends, worn tips, and a little mark ----------
{
  const g = new Grid();
  const stick = (p0, L, R, flecks) => {
    const ux = .74, uy = -.67, nx = .67, ny = .74;
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const dx = x + .5 - p0[0], dy = y + .5 - p0[1], t = dx * ux + dy * uy, sn = dx * nx + dy * ny;
      const body = t >= 0 && t <= L && Math.abs(sn) <= R, tip = t > L && ((t - L) / (R * .9)) ** 2 + (sn / R) ** 2 <= 1;
      if (!body && !tip) continue;
      let ch = pick(sn / R, '1234', [-.35, .3, .72]);
      if (tip && sn / R > -.2) ch = '2'; // worn, rubbed-flat tip
      g.set(x, y, ch);
    }
    // flat end facing the viewer: a dusty round face
    rell(g, p0[0], p0[1], R * .5, R + .2, Math.atan2(uy, ux), (x, y, u, v) => (u * u + v * v > .6 ? '3' : (u + v < -.3 ? '1' : '2')));
    for (const [t, sn, c] of flecks) g.set(Math.round(p0[0] + t * ux + sn * nx - .5), Math.round(p0[1] + t * uy + sn * ny - .5), c);
  };
  stick([6.5, 13], 11, 2.6, [[4, -1, '3'], [7, .5, '3'], [9, -1.2, '3'], [5.5, 1.6, '4']]);
  stick([9, 18.5], 11, 2.6, [[3.5, -1.2, '3'], [6, .6, '3'], [9, -1, '3'], [7.5, 1.7, '4'], [4, 1.5, '4']]);
  // a short chalk mark and a little dust
  for (const [x, y] of [[15, 21], [16, 21], [17, 20], [18, 20], [19, 20], [20, 19], [21, 19]]) g.set(x, y, '1');
  g.set(13, 21, '3'); g.set(4, 18, '2');
  add('chalk', g, " col: '#f4f0e8',");
}
`);
cut('// ---------- bricks', '// ---------- rune', `// ---------- bricks: three cut stone bricks in a running bond, mortar joints, chisel tooling ----------
{
  const g = new Grid();
  const brick = (x, y, w, h, d, marks) => { // front face w x h, top depth d (up-right)
    for (let j = 0; j < d; j++) g.rect(x + j + 1, y - j - 1, w, 1, j === d - 1 ? '1' : '2');
    g.rect(x, y, w, h, '3'); g.rect(x, y + h - 1, w, 1, '4'); g.rect(x, y, w, 1, '2');
    for (let j = 0; j < d; j++) g.rect(x + w + j, y - j, 1, h, j === 0 ? '4' : '5');
    g.rect(x, y, 1, h - 1, '2');
    // chisel tooling: short parallel diagonal strokes on the front face
    for (const [mx, my] of marks) { g.set(x + mx, y + my, '4'); g.set(x + mx + 1, y + my - 1, '4'); }
    // a fine grain line along the top face
    g.line(x + 3, y - 2, x + w - 1, y - 2, '3');
  };
  brick(2, 15, 9, 5, 3, [[2, 3], [4, 3], [6, 3]]);
  brick(12, 15, 9, 5, 3, [[2, 2], [5, 3]]);
  // vertical mortar joint between the bottom bricks
  for (let y = 15; y <= 19; y++) g.set(11, y, 'Q'); g.set(11, 15, 'q');
  for (let j = 1; j <= 3; j++) g.set(11 + j, 15 - j, 'Q');
  brick(6, 8, 10, 5, 3, [[2, 2], [4, 3], [7, 2]]);
  // mortar bed under the top brick, sitting on the lower bricks' tops
  g.line(3, 13, 15, 13, 'Q'); g.line(16, 13, 19, 10, 'Q'); g.line(4, 14, 15, 14, 'Q');
  for (const x of [5, 9, 13]) g.set(x, 13, 'q');
  // a chipped corner or two
  g.set(2, 15, '.'); g.set(3, 15, '4'); g.set(20, 19, '5'); g.set(6, 8, '.'); g.set(7, 8, '3');
  add('bricks', g, " col: '#d8d2c0',");
}

`);
s = s.replace("chalk: ['chalk', '#dcd6c8'],", "chalk: ['chalk', '#e2ddd2'],");
fs.writeFileSync('s2_draw.mjs', s);
