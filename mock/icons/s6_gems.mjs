// gem drawings for part6 (imported into s6_draw.mjs)
import { Grid } from './grid.mjs';
const T = '12345';
const tone = l => l > .55 ? 1 : l > .1 ? 2 : l > -.35 ? 3 : l > -.75 ? 4 : 5;
const fill = (g, inside, f) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x, y)) { const c = f(x, y); if (c) g.set(x, y, c); } };
// radial faceting: sectors round the centre, alternate sectors one step darker
const facet = (g, inside, cx, cy, table, n, rot = 0, rad = null) => fill(g, inside, (x, y) => {
  if (table(x, y)) { const d = (x - cx) + (y - cy); return d < -2 ? '1' : d < 2.5 ? '2' : '3'; }
  const inner = rad && rad(x, y) < .74, r2 = rot + (inner ? Math.PI / n : 0);
  let a = Math.atan2(y - cy, x - cx) - r2; a = (a + Math.PI * 4) % (Math.PI * 2);
  const s = Math.floor(a / (Math.PI * 2 / n)), mid = (s + .5) * Math.PI * 2 / n + r2;
  const l = -(Math.cos(mid) + Math.sin(mid)) / Math.SQRT2;
  const b = l > .5 ? 1 : l > 0 ? 2 : l > -.5 ? 3 : 4;
  return T[Math.min(4, b - 1 + (s % 2) + (inner ? 0 : 0))];
});
const poly = (pts) => (x, y) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) inside = !inside; } return inside; };
const ell = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const sparkle = (g, x, y, big) => { g.set(x, y, 'x'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x + a, y + b, 'x'); if (big) { g.set(x, y - 2, 's'); g.set(x + 2, y, 's'); g.set(x, y + 2, 's'); g.set(x - 2, y, 's'); } };
export const GEMS = {};
// facet lines: table outline and spokes out to the rim; edges facing top-left catch light, the rest are dark
const spokes = (g, pts, cx, cy, k) => {
  const put = (x, y, lit) => { x = Math.round(x); y = Math.round(y); if (g.get(x, y) !== '.' && g.get(x, y) !== 'x') g.set(x, y, lit ? '1' : '5'); };
  const seg = (x0, y0, x1, y1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; put(x, y, (x - cx) + (y - cy) < 0); } };
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; seg(p[0], p[1], q[0], q[1]); seg(p[0], p[1], cx + (p[0] - cx) * k, cy + (p[1] - cy) * k); });
};

// uncut: three clear hexagonal crystals growing out of a rock
{
  const g = new Grid();
  g.poly([[2, 18], [5, 15], [10, 16], [16, 14], [21, 16], [22, 20], [17, 22], [6, 22], [2, 21]], (x, y) => (x + y < 30 ? 'c' : x + y < 36 ? 'C' : 'j'));
  g.set(6, 19, 'C'); g.set(7, 19, 'C'); g.set(14, 20, 'j'); g.set(18, 18, 'C');
  const prism = (bx, by, w, h, lean) => { // base centre, width, height, lean per row
    for (let j = 0; j < h; j++) { const y = by - j, x0 = Math.round(bx - w / 2 + lean * j), tip = j >= h - 3 ? (j - (h - 3)) : 0;
      for (let i = tip; i < w - tip; i++) { const f = i / (w - 1); g.set(x0 + i, y, j >= h - 3 ? (f < .5 ? '1' : '3') : f < .3 ? '2' : f < .7 ? '3' : '4'); }
      const ed = Math.round((w - 1) * .3); if (j < h - 3) { g.set(x0 + ed, y, '1'); g.set(x0 + Math.round((w - 1) * .7), y, '5'); }
    }
  };
  prism(6.5, 16, 4, 8, -.35);
  prism(17, 15, 4, 9, .3);
  prism(12, 16, 6, 14, .05);
  g.set(11, 6, 'x'); g.set(11, 7, 'x'); g.set(5, 11, 'x');
  GEMS.gem = { g, col: '#3b5fe0' };
}
// ruby: cushion cut (rounded square), radial facets round an octagonal table
{
  const g = new Grid(), cx = 11.5, cy = 11.5;
  const sh = (x, y) => { const nx = Math.abs(x - cx) / 9.5, ny = Math.abs(y - cy) / 8.8; return nx ** 3.2 + ny ** 3.2 <= 1; };
  facet(g, sh, cx, cy, poly([[9, 8], [14, 8], [16, 10], [16, 13], [14, 15], [9, 15], [7, 13], [7, 10]]), 8, Math.PI / 8, (x, y) => ((Math.abs(x - cx) / 9.5) ** 3.2 + (Math.abs(y - cy) / 8.8) ** 3.2) ** (1 / 3.2));
  spokes(g, [[9, 8], [14, 8], [16, 10], [16, 13], [14, 15], [9, 15], [7, 13], [7, 10]], cx, cy, 2.6);
  g.set(9, 9, 'x'); g.set(10, 9, 'x'); g.set(9, 10, 'x');
  sparkle(g, 18, 4, false);
  GEMS.ruby = { g, col: '#d8304a' };
}
// sapphire: trillion (triangle) with stepped facets
{
  const g = new Grid(), A = [11.5, 2], B = [21.5, 20], C = [1.5, 20], cx = 11.5, cy = 14;
  const inner = [[11.5, 8.5], [16.5, 17.5], [6.5, 17.5]];
  fill(g, poly([A, B, C]), (x, y) => {
    if (poly(inner)(x, y)) { const d = (x - cx) + (y - cy); return d < -3 ? '1' : d < 2 ? '2' : '3'; }
    // which side band: left, right or bottom
    const dl = Math.abs((B[1] - A[1]) * 0 + 0); // unused
    const left = (y - C[1]) * (A[0] - C[0]) - (x - C[0]) * (A[1] - C[1]), right = (x - A[0]) * (B[1] - A[1]) - (y - A[1]) * (B[0] - A[0]);
    const dL = Math.abs(left) / Math.hypot(A[0] - C[0], A[1] - C[1]), dR = Math.abs(right) / Math.hypot(B[0] - A[0], B[1] - A[1]), dB = C[1] - y;
    const m = Math.min(dL, dR, dB);
    if (m === dL) return m < 1.6 ? '1' : '2';
    if (m === dR) return m < 1.6 ? '4' : '3';
    return m < 1.6 ? '5' : '4';
  });
  g.line(11.5, 3, 11.5, 8, '1'); g.line(2.5, 19.5, 6.5, 17.5, '3'); g.line(20.5, 19.5, 16.5, 17.5, '5');
  g.set(10, 11, 'x'); g.set(11, 11, 'x'); g.set(10, 12, 'x');
  sparkle(g, 18, 6, false);
  GEMS.sapphire = { g, col: '#3b5fe0' };
}
// emerald: tall rectangular step cut, cut corners, three bands
{
  const g = new Grid(), x0 = 5, x1 = 18, y0 = 2, y1 = 21;
  const oct = i => poly([[x0 + 2 + i, y0 + i], [x1 + 1 - 2 - i, y0 + i], [x1 + 1 - i, y0 + 2 + i], [x1 + 1 - i, y1 + 1 - 2 - i], [x1 + 1 - 2 - i, y1 + 1 - i], [x0 + 2 + i, y1 + 1 - i], [x0 + i, y1 + 1 - 2 - i], [x0 + i, y0 + 2 + i]]);
  const bands = [oct(0), oct(2), oct(4)];
  fill(g, bands[0], (x, y) => {
    const ring = bands[2](x, y) ? 2 : bands[1](x, y) ? 1 : 0;
    if (ring === 2) { const d = (x - 11.5) * .8 + (y - 11.5) * .5; return d < -2.5 ? '1' : d < 2 ? '2' : '3'; }
    // side of this band by nearest edge
    const dt = y - y0, db = y1 - y, dl = x - x0, dr = x1 - x, m = Math.min(dt, db, dl, dr);
    const base = m === dt ? 1 : m === dl ? 2 : m === dr ? 4 : 5;
    return T[ring === 1 ? { 1: 3, 2: 3, 4: 1, 5: 2 }[base] : base - 1];
  });
  g.set(12, 7, 'x'); g.set(12, 8, 'x'); g.set(11, 7, '1');
  g.line(10, 9, 10, 14, '1');
  GEMS.emerald = { g, col: '#2fb060' };
}
// diamond: brilliant in profile, crown + pavilion facets, strong darks, sparkles
{
  const g = new Grid();
  const crown = poly([[6, 5], [17, 5], [22, 10], [1, 10]]), pav = poly([[1, 10], [22, 10], [12, 22], [11, 22]]);
  fill(g, crown, (x, y) => {
    if (y <= 7 && x >= 8 && x <= 15) return x < 11 ? '1' : '2'; // table
    if (x < 7) return '2'; if (x > 16) return '4';
    return ((x + (y > 7 ? 1 : 0)) >> 1) % 2 ? '3' : (x < 12 ? '2' : '4');
  });
  fill(g, pav, (x, y) => { const k = Math.floor((x - 11.5) / ((22.5 - y) * 0.43 + .01) * 2 + 4); return ['2', '3', '2', '4', '3', '5', '4', '5'][Math.max(0, Math.min(7, k))]; });
  g.line(1.5, 10, 21.5, 10, '1'); g.line(17, 10, 21, 10, '3');
  g.line(6, 5, 8, 7, '1'); g.line(17, 5, 15, 7, '4');
  g.set(9, 6, 'x'); g.set(10, 6, 'x');
  sparkle(g, 19, 3, true); sparkle(g, 5, 15, false);
  g.set(7, 13, 'b'); g.set(15, 12, 'b'); g.set(16, 13, 'b');
  GEMS.diamond = { g, col: '#e8f4ff' };
}
// opal: smooth oval cabochon, milky with fire flecks
{
  const g = new Grid();
  g.ball(11.5, 12, 9.5, 7.5, '12345');
  for (const [x, y, c] of [[9, 9, 'n'], [10, 9, 'n'], [14, 10, 'b'], [15, 10, 'b'], [15, 11, 'B'], [7, 13, 'g'], [8, 13, 'g'], [12, 14, 'v'], [13, 14, 'V'], [16, 14, 'Z'], [10, 16, 'b'], [5, 11, 'Z'], [17, 8, 'g'], [11, 11, 'Z'], [13, 7, 'v']]) g.set(x, y, c);
  g.set(6, 8, 'x'); g.set(7, 7, 'x'); g.set(8, 7, 'x'); g.set(6, 9, '1');
  GEMS.opal = { g, col: '#e8e0f0' };
}
// topaz: pear / drop, point up, facets round a pear table
{
  const g = new Grid(), cx = 11.5, cy = 13.5;
  const sh = (x, y) => { const dy = y - 14; if (dy >= 0) return (x - 11.5) ** 2 + dy ** 2 * 1.15 <= 64; const w = 8 * (1 - (-dy) / 12.5) ** .8; return y >= 2 && Math.abs(x - 11.5) <= w; };
  const tb = (x, y) => { const dy = y - 14; if (dy >= 0) return (x - 11.5) ** 2 + dy ** 2 * 1.3 <= 14; const w = 3.7 * (1 - (-dy) / 7) ** .9; return y >= 8 && Math.abs(x - 11.5) <= w; };
  facet(g, sh, cx, cy, tb, 10, 0, (x, y) => Math.hypot((x - 11.5) / 8, (y - 13.5) / (y < 13.5 ? 11.5 : 7.5)));
  spokes(g, [[11.5, 7], [14, 10.5], [15, 14], [13.5, 17], [9.5, 17], [8, 14], [9, 10.5]], cx, cy, 2.2);
  g.set(10, 11, 'x'); g.set(10, 12, 'x'); g.set(11, 11, '1');
  sparkle(g, 18, 5, false);
  GEMS.topaz = { g, col: '#e8a040' };
}
// starstone: round cabochon, deep rim, a six-rayed star
{
  const g = new Grid();
  g.ball(11.5, 12, 9, 9, '23455');
  g.ellipse(10.5, 10.5, 5, 5, (x, y, nx, ny) => (nx * nx + ny * ny < .35 ? '2' : '3'));
  const c = [10.5, 10.5];
  for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI / 3; for (let t = -7; t <= 7; t += .25) { const x = c[0] + Math.cos(a) * t, y = c[1] + Math.sin(a) * t; const ch = Math.abs(t) < 2.2 ? 'x' : Math.abs(t) < 4.5 ? 's' : '1'; if (g.get(Math.round(x), Math.round(y)) !== '.') g.set(x, y, ch); } }
  g.set(10, 10, 'x'); g.set(11, 10, 'x'); g.set(10, 11, 'x'); g.set(11, 11, 'x');
  GEMS.starstone = { g, col: '#c8e0ff' };
}
// jade: a polished pebble carved with a curling cloud swirl, cord hole
{
  const g = new Grid();
  g.ball(11.5, 12, 9.5, 8.5, '12345');
  // carved spiral groove
  for (let t = 0; t < Math.PI * 3.2; t += .05) { const r = 1 + t * .55, x = 12.5 + Math.cos(t) * r, y = 12.5 + Math.sin(t) * r * .9; g.set(x, y, '5'); g.set(x - .7, y - .7, g.get(Math.round(x - .7), Math.round(y - .7)) === '5' ? '5' : '2'); }
  g.disc(5.5, 7.5, 1, 'k'); g.set(6, 9, '5');
  g.set(8, 5, 'x'); g.set(9, 5, 'x'); g.set(10, 5, '1'); g.set(8, 6, '1');
  GEMS.jade = { g, col: '#5ab080' };
}
