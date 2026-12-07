// helper 2: draws the materials group (logs, ores, bars, stone, blocks, bricks, essence, scrap, molten glass, sand...)
import { Grid } from './grid.mjs';
import fs from 'fs';

const out = [];
const add = (key, g, extra = '') => out.push(g.out(key, extra));
const pick = (v, ramp, cuts) => { for (let i = 0; i < cuts.length; i++) if (v < cuts[i]) return ramp[i]; return ramp[ramp.length - 1]; };
// rotated ellipse: a along angle ang, b across it
function rell(g, cx, cy, a, b, ang, c) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + .5 - cx, dy = y + .5 - cy, u = (dx * ca + dy * sa) / a, v = (-dx * sa + dy * ca) / b;
    if (u * u + v * v <= 1) g.set(x, y, typeof c === 'function' ? c(x, y, u, v) : c);
  }
}
// pattern stamp: rows of chars, '.' skipped
function stamp(g, x0, y0, rows) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') g.set(x0 + i, y0 + j, ch); })); }

// ---------- log ----------
{
  const g = new Grid();
  const p0 = [7.5, 16.5], ux = .77, uy = -.64, nx = .64, ny = .77, L = 12.5, R = 5;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + .5 - p0[0], dy = y + .5 - p0[1], t = dx * ux + dy * uy, s = dx * nx + dy * ny;
    let inBody = t >= 0 && t <= L && Math.abs(s) <= R;
    const te = t - L, cap = (te / (R * .5)) ** 2 + (s / R) ** 2 <= 1;
    if (!inBody && !cap) continue;
    let ch = pick(s / R, '2345', [-.55, -.05, .5]);
    // bark grooves: broken lines running along the log
    const grooves = [[-.3, 1, 5], [-.3, 8, 11], [.22, 3, 9], [.65, 6, 12], [.7, 0, 3]];
    for (const [gs, a, b] of grooves) if (Math.abs(s / R - gs) < .11 && t > a && t < b) ch = s / R < 0 ? '4' : '5';
    if (s / R < -.8 && t > 2 && t < 10 && (Math.floor(t) % 4 === 1)) ch = '1';
    g.set(x, y, ch);
  }
  // cut end face, toward the viewer at the lower left
  rell(g, p0[0], p0[1], R * .55, R + .3, Math.atan2(uy, ux), (x, y, u, v) => {
    const r = Math.sqrt(u * u + v * v);
    if (r > .82) return '4';
    if (r < .18) return 'T';
    if (Math.abs(r - .45) < .1 || Math.abs(r - .7) < .07) return 'T';
    return (u + v) < -.4 ? 'p' : 't';
  });
  // a little twig with a leaf on the top
  stamp(g, 10, 4, [
    '.g..',
    'gGG.',
    '..44',
    '...4',
  ]);
  add('log', g, " col: '#a06a34',");
}

// ---------- ore: a heap of faceted ore lumps in the ore's own colour ----------
function lump(g, cx, cy, r, seed, opt = {}) {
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

// ---------- bar: one ingot at an angle, bevelled top, ember stamp ----------
{
  const g = new Grid();
  const A = [4.5, 18.5], ux = .77, uy = -.64, nx = .64, ny = .77, L = 15, Wb = 4.2, Wt = 2.2, H = 4, e = 1.8;
  const P = (t, s, z) => [A[0] + t * ux + s * nx, A[1] + t * uy + s * ny - z];
  g.poly([P(0, -Wb, 0), P(L, -Wb, 0), P(L - e, -Wt, H), P(e, -Wt, H)], '1');
  g.poly([P(L, -Wb, 0), P(L, Wb, 0), P(L - e, Wt, H), P(L - e, -Wt, H)], '3');
  g.poly([P(e, -Wt, H), P(L - e, -Wt, H), P(L - e, Wt, H), P(e, Wt, H)], '2');
  g.poly([P(0, Wb, 0), P(L, Wb, 0), P(L - e, Wt, H), P(e, Wt, H)], '4');
  g.poly([P(0, -Wb, 0), P(0, Wb, 0), P(e, Wt, H), P(e, -Wt, H)], '3');
  // crisp bevel edges
  const ln = (a, b, c) => g.line(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1]), c);
  ln(P(e + .5, Wt, H), P(L - e - .5, Wt, H), '3');
  ln(P(.6, Wb - .4, 0), P(L - .4, Wb - .4, 0), '5');
  ln(P(e + 1, -Wt + .3, H), P(L - e - 2, -Wt + .3, H), '1');
  // metal glint
  { const q = P(e + 2.2, -Wt + .8, H); g.set(Math.round(q[0]), Math.round(q[1]), 'x'); g.set(Math.round(q[0]) + 1, Math.round(q[1]) - 1, '1'); g.set(Math.round(q[0]) - 1, Math.round(q[1]) + 1, '1'); }
  // ember stamp pressed into the top
  const c = P(L * .52, 0, H); stamp(g, Math.round(c[0]) - 1, Math.round(c[1]) - 2, ['.4.', '43.', '434', '.4.']);
  add('bar', g, " col: '#b87a3d',");
}

// ---------- stone: a rough split block, drill-hole grooves on the split face ----------
{
  const g = new Grid();
  g.poly([[2, 9], [7, 5], [13, 3], [21, 6], [14, 11]], '2');
  g.poly([[2, 9], [14, 11], [14, 21], [3, 19]], '3');
  g.poly([[14, 11], [21, 6], [22, 15], [20, 18], [14, 21]], '4');
  g.line(3, 9, 13, 11, '1'); g.line(14, 11, 14, 20, '2');
  // chipped corners
  for (const [x, y] of [[2, 8], [20, 6], [21, 7], [3, 18], [21, 16], [13, 20], [12, 20], [7, 5]]) g.set(x, y, '.');
  g.set(21, 8, '5'); g.set(19, 7, '3');
  // strata and a crack on the split face, extra chips
  g.line(4, 13, 9, 14, '4'); g.line(9, 14, 13, 14, '4'); g.line(4, 16, 8, 17, '4');
  g.line(10, 11, 9, 13, '5'); g.line(9, 13, 10, 16, '5'); g.line(10, 16, 9, 18, '5');
  for (const [x, y] of [[13, 3], [14, 3], [2, 10], [22, 14], [3, 19], [4, 19], [19, 18]]) g.set(x, y, '.');
  // rough right face, grain on top
  for (const [x, y, c] of [[16, 13, '5'], [17, 12, '3'], [19, 14, '5'], [18, 16, '5'], [16, 17, '3'], [20, 11, '3'], [17, 9, '5']]) g.set(x, y, c);
  for (const [x, y, c] of [[9, 6, '3'], [10, 6, '3'], [15, 6, '3'], [6, 8, '1'], [12, 5, '1'], [16, 8, '3']]) g.set(x, y, c);
  g.line(5, 17, 10, 18, '4');
  add('stone', g, " col: '#d8d2c0',");
}
// ---------- block: a dressed cube, veins/strata in 6-9, mason's mark ----------
{
  const g = new Grid();
  // iso cube: top rhombus, left face, right face
  const T = [[12, 2.5], [21, 7], [12, 11.5], [3, 7]];
  g.poly(T, '2');
  g.poly([[3, 7], [12, 11.5], [12, 21.5], [3, 17]], '3');
  g.poly([[12, 11.5], [21, 7], [21, 17], [12, 21.5]], '4');
  g.line(4, 7, 11, 10.5, '1'); g.line(12, 11, 12, 21, '2');
  // veins
  g.line(5, 11, 8, 13, '7'); g.line(8, 13, 9, 16, '8'); g.line(14, 14, 17, 13, '8'); g.line(17, 13, 20, 14, '9');
  g.line(7, 6, 10, 5, '6'); g.line(14, 8, 16, 7, '6');
  // mason's mark on the left face (a little arrow)
  stamp(g, 6, 15, ['.5', '555', '.5']);
  add('block', g, " col: '#d8a870',");
}

// ---------- granite slab: wide flat slab, polished speckled top ----------
{
  const g = new Grid();
  g.poly([[1, 12], [11, 6], [23, 10], [13, 16]], '2');
  g.poly([[1, 12], [13, 16], [13, 20], [1, 16]], '3');
  g.poly([[13, 16], [23, 10], [23, 14], [13, 20]], '4');
  g.line(2, 12, 11, 7, '1');
  for (const [x, y, c] of [[6, 11, '4'], [9, 9, '5'], [12, 12, '4'], [15, 10, '5'], [17, 12, '4'], [11, 8, '1'], [8, 12, '1'], [14, 13, '5'], [19, 11, '1'], [5, 12, '5'], [4, 15, '5'], [8, 17, '4'], [17, 16, '5'], [20, 14, '5'], [10, 14, '4']]) g.set(x, y, c);
  // shine streak on the polish
  g.line(13, 8, 16, 9, '1');
  add('granite_slab', g, " col: '#8a8690',");
}

// ---------- chalk: two round sticks of chalk, flat dusty ends, worn tips, and a little mark ----------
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
  
  add('chalk', g, " col: '#f4f0e8',");
}
// ---------- bricks: three cut stone bricks in a running bond, mortar joints, chisel tooling ----------
{
  const g = new Grid();
  const brick = (x, y, w, h, d, marks) => { // front face w x h, top depth d (up-right)
    for (let j = 0; j < d; j++) g.rect(x + j + 1, y - j - 1, w, 1, j === d - 1 ? '1' : '2');
    g.rect(x, y, w, h, '3'); g.rect(x, y + h - 1, w, 1, '4'); g.rect(x, y, w, 1, '2');
    for (let j = 0; j < d; j++) g.rect(x + w + j, y - j, 1, h, j === 0 ? '4' : '5');
    g.rect(x, y, 1, h - 1, '2');
    // chisel tooling: short parallel diagonal strokes on the front face
    for (const [mx, my, len] of marks) g.line(x + mx, y + my, x + mx + len - 1, y + my, '4');
    // a fine grain line along the top face
    g.line(x + 3, y - 2, x + w - 1, y - 2, '3');
  };
  brick(1, 15, 9, 5, 3, [[2, 2, 4], [5, 3, 3]]);
  brick(10, 15, 9, 5, 3, [[1, 2, 3], [4, 2, 0], [3, 3, 5]]);
  // vertical mortar joint between the bottom bricks
  for (let y = 15; y <= 19; y++) g.set(10, y, 'Q'); g.set(10, 15, 'q');
  for (let j = 1; j <= 3; j++) g.set(10 + j, 15 - j, 'Q');
  brick(5, 8, 10, 5, 3, [[2, 2, 5], [4, 3, 4]]);
  // mortar bed under the top brick, sitting on the lower bricks' tops
  g.line(2, 13, 14, 13, 'Q'); g.line(15, 13, 18, 10, 'Q'); g.line(3, 14, 14, 14, 'Q');
  for (const x of [4, 8, 12]) g.set(x, 13, 'q');
  // a chipped corner or two
  g.set(1, 15, '.'); g.set(2, 15, '4'); g.set(18, 19, '5'); g.set(5, 8, '.'); g.set(6, 8, '3');
  add('bricks', g, " col: '#d8d2c0',");
}

// ---------- rune essence: a pale crystal shard cluster with a faint rune ----------
{
  const g = new Grid();
  // big shard
  g.poly([[8, 21], [7, 9], [12, 2], [17, 9], [16, 21]], '3');
  g.poly([[7, 9], [12, 2], [12, 21], [8, 21]], '2');
  g.poly([[12, 2], [17, 9], [16, 21], [14, 21], [14, 9]], '4');
  g.line(12, 3, 12, 20, '1');
  // small shards
  g.poly([[3, 21], [3, 15], [5, 12], [8, 15], [8, 21]], '3');
  g.poly([[3, 21], [3, 15], [5, 12], [5, 21]], '2');
  g.poly([[16, 21], [17, 14], [20, 11], [21, 16], [20, 21]], '4');
  g.poly([[17, 14], [20, 11], [19, 21], [17, 21]], '3');
  // rune glowing faintly
  stamp(g, 9, 10, ['v.v', '.v.', '.v.', 'v.v']);
  stamp(g, 9, 15, ['.V', 'VV', '.V']);
  g.set(10, 5, 'x'); g.set(5, 14, 'x');
  add('essence', g, " col: '#b4aed4',");
}

// ---------- scrap metal: bent riveted plate, a cog, a bolt, rust ----------
{
  const g = new Grid();
  // bent rusty plate: two planes folded along a crease, scraped steel showing at the edges
  g.poly([[2, 12], [6, 3], [13, 4], [9, 13]], '3');
  g.poly([[9, 13], [13, 4], [17, 8], [14, 14]], '4');
  g.line(9, 12, 12, 5, '2'); g.line(3, 11, 6, 4, 'i'); g.line(7, 3, 12, 4, 's');
  stamp(g, 5, 6, ['k']); stamp(g, 9, 5, ['k']); stamp(g, 4, 10, ['k']); stamp(g, 14, 8, ['k']);
  stamp(g, 6, 8, ['22', '.2']); stamp(g, 13, 11, ['5']); stamp(g, 7, 11, ['45']);
  // cog
  const cx = 15.5, cy = 15.5;
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .2; g.rect(Math.round(cx + Math.cos(a) * 5.2 - 1), Math.round(cy + Math.sin(a) * 5.2 - 1), 2, 2, k < 2 || k > 5 ? 'I' : 'i'); }
  g.ball(cx, cy, 4.6, 4.6, 'siIIj');
  g.disc(cx, cy, 1.6, 'k');
  g.set(14, 14, 'j');
  stamp(g, 17, 17, ['3', '43']);
  // bolt
  stamp(g, 2, 15, ['sii.', 'iIIj', '.ij.', '.iI.', '.Ij.', '.iI.', '.Ij.']);
  add('scrap', g, " col: '#a0583a',");
}
// ---------- molten glass: glowing glob on a blowpipe, a drip ----------
{
  const g = new Grid();
  g.line(2, 21, 11, 12, 'I', 2); g.line(2, 21, 11, 12, 'i'); g.line(3, 21, 11, 13, 'j');
  g.rect(2, 20, 2, 2, 'W'); g.set(2, 20, 'w'); // wooden mouth grip
  g.line(4, 19, 6, 17, 'w', 2); g.line(4, 19, 6, 17, 'h');
  g.ball(15, 8, 6, 6, 'zzZXE');
  g.disc(13, 6, 1.6, 'x'); g.set(12, 5, 'x');
  // drip
  stamp(g, 18, 14, ['Z', 'X', 'Z', '.']); g.set(18, 18, 'e');
  add('molten', g, " col: '#ff9a3a',");
}

// ---------- sand: a heap with a little wooden scoop ----------
{
  const g = new Grid();
  g.ellipse(12, 17, 10, 4.5, '3');
  g.poly([[2, 18], [8, 9], [12, 7], [16, 9], [22, 18]], '3');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) === '3') {
    const v = (x - 12) * .7 + (y - 7) * .25;
    g.set(x, y, v < -3 ? '2' : v < 3 ? '3' : '4');
  }
  for (let x = 4; x < 21; x++) if (g.get(x, 21) !== '.') g.set(x, 21, '5');
  // ripples
  g.line(6, 15, 9, 14, '2'); g.line(12, 17, 16, 16, '4'); g.line(9, 11, 11, 10, '1'); g.line(14, 13, 16, 13, '4');
  g.set(11, 8, '1'); g.set(12, 8, '1');
  // scoop
  g.line(14, 8, 19, 3, 'w', 2); g.line(14, 8, 19, 3, 'h');
  g.ellipse(13, 11, 2.5, 2, 'W'); g.rect(11, 10, 4, 1, 'w'); g.set(12, 11, '2'); g.set(13, 11, '3');
  // loose grains
  g.set(2, 20, '4'); g.set(22, 20, '4'); g.set(21, 19, '3');
  add('sand', g, " col: '#e0cc8c',");
}

// ---------- soda ash: a pale crumbly cluster, porous and powdery ----------
{
  const g = new Grid();
  const shadeIt = (cx, cy) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) === '@') { const v = (x - cx) * .55 + (y - cy) * .6; g.set(x, y, v < -2.5 ? '1' : v < .5 ? '2' : v < 3 ? '3' : '4'); } };
  g.poly([[3, 14], [4, 9], [8, 5], [13, 5], [16, 8], [16, 14], [12, 18], [6, 18]], '@'); shadeIt(9, 11);
  g.poly([[12, 16], [15, 12], [20, 11], [22, 15], [20, 20], [14, 20]], '@'); shadeIt(17, 15);
  g.poly([[4, 19], [6, 17], [9, 18], [9, 21], [5, 21]], '@'); shadeIt(6, 19);
  for (const [x, y] of [[8, 5], [4, 9], [16, 9], [20, 11], [22, 15]]) g.set(x, y, '.');
  // pits
  for (const [x, y] of [[7, 8], [11, 7], [9, 11], [13, 10], [6, 13], [11, 14], [17, 14], [19, 17], [16, 18], [7, 19]]) { g.set(x, y, '5'); if (g.get(x + 1, y) !== '.') g.set(x + 1, y, '4'); }
  // powder crumbs
  g.set(11, 21, '3'); g.set(13, 21, '2'); g.set(2, 17, '3');
  add('soda_ash', g, " col: '#e8e4da',");
}
// ---------- tallow: a rendered block, half-wrapped in paper with twine ----------
{
  const g = new Grid();
  // block: top face, front face, right face (rounded corners)
  g.poly([[4, 9], [9, 5], [21, 5], [16, 9]], '2');
  g.rect(4, 9, 12, 11, '3'); g.poly([[16, 9], [21, 5], [21, 15], [16, 20]], '4');
  g.set(4, 9, '.'); g.set(4, 19, '.'); g.set(20, 15, '4');
  g.line(5, 9, 9, 6, '1'); g.line(10, 6, 14, 6, '1');
  // scooped dip on top
  g.ellipse(14, 7, 2.3, 1, '3'); g.set(13, 7, '4'); g.set(15, 7, '2');
  // paper wrap round the lower part
  g.rect(4, 14, 12, 6, 'p'); g.poly([[16, 14], [21, 10], [21, 15], [16, 20]], 'P');
  g.line(4, 14, 15, 14, 'P'); g.set(4, 19, '.'); g.set(8, 14, 'p'); g.set(9, 13, 'p'); g.set(10, 14, 'p');
  // twine
  g.line(4, 17, 15, 17, 't'); g.line(16, 17, 21, 12, 'T');
  stamp(g, 9, 16, ['.t.', 'tTt', '.t.']); g.line(10, 18, 8, 21, 'T'); g.line(10, 18, 12, 21, 't');
  // a drip
  g.set(6, 14, '3'); g.set(6, 15, '4');
  add('tallow', g, " col: '#f0e8c8',");
}

// ---------- beeswax: a round cake moulded in comb pattern ----------
{
  const g = new Grid();
  g.ellipse(12, 15, 9.5, 4.5, '4'); g.rect(3, 10, 19, 5, '3');
  for (let y = 10; y <= 19; y++) for (let x = 2; x <= 22; x++) if (g.get(x, y) !== '.') { const nx = (x - 12) / 9.5; g.set(x, y, nx < -.5 ? '2' : nx < .45 ? '3' : '4'); }
  for (let x = 2; x <= 22; x++) for (let y = 19; y >= 15; y--) if (g.get(x, y) !== '.') { g.set(x, y, '5'); break; }
  g.ellipse(12, 10, 9.5, 4.5, '2');
  // hexes on the top
  const hex = (x, y) => stamp(g, x, y, ['.44.', '4..4', '.44.']);
  hex(5, 8); hex(10, 7); hex(15, 8); hex(8, 10); hex(13, 10); hex(10, 5);
  for (const [x, y] of [[6, 9], [7, 9], [11, 8], [12, 8], [16, 9], [17, 9], [9, 11], [10, 11], [14, 11], [15, 11], [11, 6], [12, 6]]) g.set(x, y, '1');
  // honey bead on the rim
  g.set(19, 12, 'y'); g.set(19, 13, 'o');
  add('beeswax', g, " col: '#e8c060',");
}

// ---------- sea salt: crystals heaped in a twist of blue cloth ----------
{
  const g = new Grid();
  // cloth bag body
  g.ball(12, 15, 8, 6.5, '67789');
  // gathered neck
  g.poly([[8, 9], [16, 9], [14, 11], [10, 11]], '8');
  // open mouth with crystals spilling up
  g.poly([[6, 6], [18, 6], [16, 9], [8, 9]], '7');
  g.ellipse(12, 6, 5, 2, '4');
  stamp(g, 8, 2, ['..12.12.', '.12312231', '12341234.', '.4...4..']);
  // tie
  g.line(9, 10, 15, 10, 't'); g.set(15, 11, 'T'); g.set(16, 12, 't');
  // cloth folds
  g.line(9, 13, 8, 19, '8'); g.line(14, 13, 15, 19, '8'); g.set(7, 13, '6'); g.set(8, 12, '6');
  // spilled crystals
  stamp(g, 18, 18, ['12', '34', '..']); stamp(g, 3, 19, ['1', '3']); g.set(21, 20, '2');
  add('sea_salt', g, " col: '#f4f4f0', col2: '#5a7ca8',");
}

const FOR = `Object.assign(ICON24_FOR, {
  coal: 'coal',
  sand: 'sand', soda_ash: 'soda_ash', tallow: 'tallow', beeswax: 'beeswax', sea_salt: 'sea_salt',
  chalk: ['chalk', '#e2ddd2'], granite_slab: 'granite_slab',
  marble_block: ['block', '#eeeae6', '#8a8a9a'],
});`;
fs.writeFileSync('part2.js', `// helper 2: logs, ores, bars, stone, blocks, bricks, essence, scrap, molten glass and the odd raw materials\nICON24_ADD({\n${out.join('\n')}\n});\n${FOR}\n`);
console.log('ok', out.length);
