import { Grid } from './grid.mjs';
import fs from 'fs';
const out = [];
const G = () => new Grid();
function add(key, g, extra = '') { out.push(g.out(key, extra)); }
// helpers
const pick = (ramp, t) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t * ramp.length)))];
function cyl(g, x0, y0, w, h, ramp) { for (let x = x0; x < x0 + w; x++) g.rect(x, y0, 1, h, pick(ramp, (x - x0 + .5) / w)); }
function hcyl(g, x0, y0, w, h, ramp) { for (let y = y0; y < y0 + h; y++) g.rect(x0, y, w, 1, pick(ramp, (y - y0 + .5) / h)); }
// a rod (thick line) shaded across its width, light on the top-left side
function rod(g, x0, y0, x1, y1, r, ramp, caps = true) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  let nx = -uy, ny = ux; if (nx + ny > 0) { nx = -nx; ny = -ny; }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const px = x - x0, py = y - y0; let t = px * ux + py * uy;
    if (!caps && (t < 0 || t > L)) continue; t = Math.max(0, Math.min(L, t));
    const qx = px - ux * t, qy = py - uy * t, d = Math.hypot(qx, qy); if (d > r) continue;
    const s = (qx * nx + qy * ny) / r;
    g.set(x, y, pick(ramp, (1 - s) / 2));
  }
}
function ring(g, cx, cy, rx, ry, th, c) { g.ellipse(cx, cy, rx, ry, (x, y, nx, ny) => { const d = Math.sqrt(nx * nx + ny * ny); return d >= 1 - th / Math.min(rx, ry) ? (typeof c === 'function' ? c(x, y, nx, ny) : c) : null; }); }
function flame(g, cx, y) { g.set(cx, y, 'X'); g.set(cx, y + 1, 'Z'); g.set(cx - 1, y + 2, 'Z'); g.set(cx, y + 2, 'z'); g.set(cx + 1, y + 2, 'Z'); g.set(cx - 1, y + 3, 'Z'); g.set(cx, y + 3, 'z'); g.set(cx + 1, y + 3, 'X'); g.set(cx, y + 4, 'k'); }

// ---------- glass bottle
{ const g = G();
  g.ball(12, 15.5, 7.5, 6.5, '12334');
  g.rect(9, 9, 6, 2, '2'); g.rect(13, 9, 2, 2, '3');
  cyl(g, 10, 5, 4, 5, '1234'); g.rect(9, 4, 6, 1, '2'); g.set(14, 4, '3');
  cyl(g, 10, 1, 4, 3, 'hhwW');
  g.line(7, 12, 7, 17, 'x'); g.set(8, 11, 'x'); g.set(8, 18, '1'); g.set(11, 6, 'x'); g.set(11, 7, '1');
  g.rect(8, 21, 9, 1, '4'); g.line(17, 13, 17, 18, '4');
  add('glass', g); }
// ---------- glass lens: a convex lens in a brass rim, seen edge-on a little
{ const g = G();
  g.ellipse(12.8, 12, 8, 9.6, 'O');
  g.ellipse(12, 12, 8, 9.6, (x, y, nx, ny) => (-nx - ny > .5 ? 'y' : -nx - ny > -.6 ? 'o' : 'O'));
  g.ball(12, 12, 6.2, 7.8, '11234');
  g.line(8, 8, 9, 6, 'x'); g.line(7, 10, 7, 12, 'x'); g.set(10, 5, 'x');
  g.set(15, 17, '1'); g.set(16, 16, '1');
  add('lens', g); }
// ---------- star lens: a deep blue lens in a knurled steel bezel and gold ring, a four-point star in the middle
{ const g = G(), C = 11.5;
  g.ellipse(C, C, 10.4, 10.4, (x, y, nx, ny) => { const l = -nx - ny; const a = Math.atan2(ny, nx), d = Math.hypot(nx, ny); if (d > .9 && Math.cos(a * 12) > .55) return 'j'; return l > .7 ? 's' : l > 0 ? 'i' : l > -.8 ? 'I' : 'j'; });
  g.ellipse(C, C, 8.2, 8.2, (x, y, nx, ny) => (-nx - ny > .4 ? 'y' : -nx - ny > -.6 ? 'o' : 'O'));
  g.ellipse(C, C, 7.1, 7.1, (x, y, nx, ny) => { const l = -nx * .5 - ny * .7 + (1 - Math.hypot(nx, ny)) * .2; return l > .45 ? '6' : l > 0 ? '7' : l > -.45 ? '8' : '9'; });
  // highlight arc top-left
  for (let a = 200; a <= 250; a += 6) { const r = a * Math.PI / 180; g.set(C + Math.cos(r) * 5.6, C + Math.sin(r) * 5.6, '6'); }
  g.set(7, 7, '1'); g.set(6, 9, '1');
  // star: 2-px wide arms, bright centre
  for (let d = 0; d <= 5; d++) { const c = d < 2 ? 'x' : d < 4 ? '1' : '2'; for (const [x, y] of [[11, 11 - d], [12, 11 - d], [11, 12 + d], [12, 12 + d], [11 - d, 11], [11 - d, 12], [12 + d, 11], [12 + d, 12]]) g.set(x, y, c); }
  for (const [x, y] of [[11, 6], [12, 17], [6, 12], [17, 11]]) g.set(x, y, '.') ; // taper the arm tips to one pixel
  for (const [x, y] of [[11, 6], [12, 17], [6, 12], [17, 11]]) g.set(x, y, '8');
  g.set(11, 11, 'Y'); g.set(12, 11, 'x'); g.set(11, 12, 'x'); g.set(12, 12, 'Y');
  for (const [x, y] of [[9, 9], [14, 9], [9, 14], [14, 14]]) g.set(x, y, '2');
  for (const [x, y] of [[15, 7], [7, 15], [16, 15]]) g.set(x, y, '1');
  add('star_lens', g, " col2: '#2c3c8a',"); }
// ---------- glass float in a rope net
{ const g = G();
  g.ball(12, 13.5, 8.5, 8.5, '12345');
  g.ellipse(12, 13.5, 8.5, 8.5, (x, y, nx, ny) => { const a = ((x + y) % 5 === 0) || ((x - y + 50) % 5 === 0); return a ? (nx + ny > .3 ? 'T' : 't') : null; });
  ring(g, 12, 3.2, 2.6, 2.2, 1, 't'); g.set(12, 5, 'T');
  g.rect(8, 8, 2, 1, 'x'); g.set(7, 9, 'x'); g.set(7, 10, '1');
  add('floatball', g); }
// ---------- glass orb on a gold claw stand
{ const g = G();
  g.ball(12, 10, 8, 8, '12234');
  g.line(9, 13, 12, 11, '1'); g.line(12, 11, 14, 12, '1'); g.line(14, 12, 15, 9, '1'); g.set(10, 8, '1'); g.set(11, 7, '1');
  g.rect(7, 5, 2, 1, 'x'); g.set(6, 6, 'x'); g.set(6, 7, 'x');
  g.rect(6, 20, 12, 2, 'o'); g.rect(6, 20, 12, 1, 'y'); g.rect(7, 22, 10, 1, 'O');
  g.rect(9, 17, 6, 3, 'o'); g.rect(9, 17, 6, 1, 'y'); g.set(14, 18, 'O'); g.set(14, 19, 'O');
  g.line(6, 16, 8, 18, 'o'); g.line(18, 16, 16, 18, 'O'); g.set(6, 15, 'y'); g.set(18, 15, 'o');
  add('orb', g); }
// ---------- stained glass: three slabs of coloured glass leaning in a fan, plus an amber offcut
{ const g = G();
  // ramp: [light edge, fill, dark edge, glint]
  const slab = (pts, [lt, fill, dk, gl], glints) => {
    g.poly(pts, fill);
    const [a, b, c, d] = pts;
    g.line(a[0] + .5, a[1] + .5, b[0] - 1, b[1] + .5, lt); g.line(a[0] + .5, a[1] + .5, d[0] + .5, d[1] - 1, lt);
    g.line(b[0] - .5, b[1] + .5, c[0] - .5, c[1] - .5, dk); g.line(d[0] + .5, d[1] - .5, c[0] - .5, c[1] - .5, dk);
    for (const [x0, y0, x1, y1] of glints) g.line(x0, y0, x1, y1, gl);
  };
  slab([[10, 2], [21, 4], [19, 14], [8, 12]], ['6', '7', '8', '6'], [[12, 6, 13, 5], [13, 7, 15, 5]]);
  slab([[3, 6], [14, 5], [15, 16], [4, 17]], ['2', '3', '4', '1'], [[5, 10, 7, 8], [5, 12, 8, 9]]);
  slab([[6, 13], [19, 11], [21, 20], [8, 22]], ['n', 'r', 'R', 'n'], [[9, 17, 11, 15], [9, 19, 12, 16]]);
  g.poly([[15, 19], [20, 18], [21, 22], [16, 22]], 'y'); g.line(16, 22, 20, 22, 'o'); g.line(20, 19, 20, 21, 'o'); g.set(16, 19, 'Y'); g.set(17, 19, 'Y');
  add('pane', g, " col: '#3a8ad8', col2: '#3aa860',"); }
// ---------- crystal vase, faceted
{ const g = G();
  const hw = y => y <= 2 ? 5 : y <= 3 ? 4 : y <= 6 ? 2.6 : y <= 15 ? 2.6 + (y - 6) * .55 : y <= 19 ? 7.5 - (y - 15) * .9 : y <= 20 ? 3 : 4.5;
  for (let y = 2; y <= 21; y++) { const w = hw(y); for (let x = Math.round(12 - w); x <= Math.round(11.6 + w); x++) { const t = (x - (12 - w)) / (2 * w); let c = t < .2 ? '1' : t < .45 ? '2' : t < .7 ? '3' : t < .87 ? '4' : '5'; if (y >= 9 && y <= 17 && ((x + y) % 4 === 0) && t > .1 && t < .9) c = t < .5 ? '1' : '3'; g.set(x, y, c); } }
  g.rect(8, 2, 9, 1, '2'); g.rect(7, 2, 1, 1, '1'); g.rect(9, 3, 7, 1, '4'); g.set(12, 3, '5');
  g.line(8, 10, 8, 14, 'x'); g.set(9, 8, 'x'); g.set(11, 5, 'x');
  g.rect(8, 21, 9, 1, '3'); g.rect(8, 21, 3, 1, '2');
  add('vase', g); }
// ---------- candles
{ const g = G(); // tallow: stubby, drippy, on a tin chamberstick
  ring(g, 19, 16, 2.6, 2.6, 1.2, 'I');
  g.ellipse(11, 19.5, 9, 2.8, (x, y, nx, ny) => (ny < -.3 ? 'i' : ny < .4 ? 'I' : 'j'));
  g.ellipse(11, 19, 6.5, 1.5, 'j');
  cyl(g, 8, 10, 7, 9, '123345'); g.ellipse(11, 10, 3.4, 1, '1'); g.set(11, 10, '3');
  g.set(8, 11, '2'); g.rect(7, 11, 1, 4, '2'); g.set(7, 15, '3'); g.rect(15, 11, 1, 6, '4'); g.set(15, 17, '4'); g.rect(10, 18, 2, 1, '3'); g.set(12, 11, '2'); g.rect(12, 11, 1, 3, '2');
  flame(g, 11, 4); g.set(11, 9, 'k');
  g.set(4, 18, 's'); g.set(5, 18, 's');
  add('candle', g); }
{ const g = G(); // beeswax: rolled honeycomb sheet
  cyl(g, 8, 8, 9, 14, '1223345');
  for (let y = 9; y < 22; y++) for (let x = 8; x < 17; x++) { const r = (y - 8) % 3, ok = r === 0 ? (x + Math.floor((y - 8) / 3)) % 2 === 0 : false; if (ok) g.set(x, y, x < 11 ? '3' : '4'); }
  g.line(16, 9, 9, 21, '5'); g.ellipse(12, 8, 4.5, 1.2, '2'); g.ellipse(12, 8, 2, .6, '3');
  g.rect(8, 21, 9, 1, '4');
  flame(g, 12, 2); g.set(12, 7, 'k'); g.set(12, 6, 'k');
  add('beeswax_candle', g); }
{ const g = G(); // scented: wax in an amber jar with a tied label and a pink scent curl
  g.rect(5, 12, 14, 10, '7'); cyl(g, 5, 12, 14, 10, '6677889'); g.rect(6, 22, 12, 1, '9');
  g.rect(4, 11, 16, 2, '6'); g.rect(4, 12, 16, 1, '7'); g.rect(18, 11, 2, 2, '8');
  g.ellipse(12, 11, 6, 1, '2'); g.rect(8, 11, 8, 1, '3');
  g.rect(7, 15, 10, 5, 'q'); g.rect(7, 19, 10, 1, 'Q'); g.rect(16, 15, 1, 5, 'Q');
  g.rect(4, 14, 16, 1, 't'); g.set(19, 14, 'T');
  for (const [x, y, c] of [[11, 16, 'n'], [13, 16, 'n'], [12, 17, 'y'], [11, 18, 'n'], [13, 18, 'n'], [12, 15, 'n'], [10, 17, 'g'], [14, 17, 'g']]) g.set(x, y, c);
  g.set(6, 13, 'x'); g.rect(6, 15, 1, 4, '6');
  flame(g, 12, 5); g.set(12, 10, 'k');
  for (const [x, y] of [[16, 8], [17, 7], [17, 6], [16, 5], [16, 4], [17, 3], [18, 2]]) g.set(x, y, 'n');
  add('scented_candle', g, " col2: '#c88848',"); }
{ const g = G(); // storm candle: in a glass hurricane chimney on an iron foot
  const hw = y => y <= 3 ? 3.6 : y <= 6 ? 3.6 + (y - 3) * .9 : y <= 13 ? 6.5 + (y < 10 ? (y - 6) * .2 : (13 - y) * .25) : 6.5 - (y - 13) * .55;
  for (let y = 3; y <= 18; y++) { const w = hw(y); for (let x = Math.round(12 - w); x <= Math.round(11.5 + w); x++) { const t = (x - (12 - w)) / (2 * w); g.set(x, y, t < .12 ? '6' : t > .88 ? '8' : '6'); } }
  for (let y = 4; y <= 17; y++) { const w = hw(y); g.set(Math.round(12 - w) + 1, y, y > 6 && y < 15 ? 'x' : '6'); g.set(Math.round(11.5 + w), y, '8'); g.set(Math.round(11.5 + w) - 1, y, '7'); }
  cyl(g, 10, 11, 4, 8, '1234'); g.rect(10, 11, 4, 1, '2');
  flame(g, 12, 6); g.set(12, 10, 'k');
  g.rect(8, 2, 8, 1, 'I'); g.rect(8, 2, 3, 1, 'i');
  g.ellipse(12, 20, 7.5, 1.6, (x, y, nx, ny) => ny < 0 ? 'I' : 'j'); g.rect(5, 19, 15, 1, 'I'); g.rect(5, 19, 5, 1, 'i');
  g.rect(9, 21, 6, 1, 'j'); g.rect(7, 22, 10, 1, 'j');
  add('storm_candle', g, " col2: '#a9d4dc',"); }
{ const g = G(); // glowcap candle: teal glowing wax and flame, glowcaps sprouting at its foot
  g.ellipse(12, 20.5, 9, 2, (x, y, nx, ny) => (ny < 0 ? 'g' : 'G'));
  cyl(g, 9, 9, 6, 12, '123345'); g.ellipse(12, 9, 3, .8, '1');
  g.rect(14, 10, 1, 4, '4'); g.set(9, 10, '1'); g.rect(9, 10, 1, 5, '1');
  for (const [x, y, c] of [[12, 2, '2'], [12, 3, '1'], [11, 4, '1'], [12, 4, 'x'], [13, 4, '1'], [11, 5, '2'], [12, 5, 'x'], [13, 5, '2'], [12, 6, '2'], [12, 7, 'k'], [12, 8, 'k']]) g.set(x, y, c);
  g.ellipse(5.5, 16, 2.6, 1.6, (x, y, nx, ny) => (ny < -.2 ? '1' : '3')); g.rect(5, 18, 1, 2, 'q');
  g.ellipse(18.5, 17.5, 2, 1.3, (x, y, nx, ny) => (ny < -.2 ? '1' : '3')); g.rect(18, 19, 1, 1, 'q');
  g.set(4, 15, 'x'); g.set(18, 16, 'x');
  g.set(7, 6, '1'); g.set(17, 4, '1'); g.set(19, 9, '2'); g.set(5, 11, '2');
  add('glow_candle', g); }
{ const g = G(); // altar candle: tall pillar on a gold pricket stand
  cyl(g, 10, 6, 5, 13, '12345'); g.rect(10, 6, 5, 1, '2'); g.set(12, 6, '3');
  g.rect(10, 7, 1, 5, '1'); g.set(10, 12, '2'); g.rect(14, 7, 1, 3, '3');
  flame(g, 12, 1);
  g.ellipse(12.5, 19, 6.5, 1.5, (x, y, nx, ny) => (ny < 0 ? 'y' : 'o')); g.set(7, 19, 'Y');
  g.rect(11, 20, 3, 1, 'o'); g.rect(11, 20, 1, 1, 'y'); g.ellipse(12.5, 21, 2.2, .8, 'O');
  g.ellipse(12.5, 22, 5.5, 1, 'o'); g.rect(8, 22, 4, 1, 'y'); g.rect(15, 22, 3, 1, 'O');
  add('altar_candle', g); }
// ---------- lantern
{ const g = G();
  ring(g, 12, 3, 3, 2.5, 1, 'j'); g.set(10, 1, 'I');
  g.poly([[8, 5], [16, 5], [18, 8], [6, 8]], (x, y) => (x < 11 ? 'I' : 'j')); g.rect(9, 5, 3, 1, 'i');
  g.rect(6, 8, 13, 12, 'j');
  for (let y = 9; y < 19; y++) for (let x = 8; x < 17; x++) { const d = Math.hypot(x - 12, (y - 14) * .8); g.set(x, y, d < 2 ? '1' : d < 4 ? '2' : d < 5.5 ? '3' : '4'); }
  g.rect(6, 8, 2, 12, 'I'); g.rect(6, 8, 1, 12, 'i');
  g.rect(12, 9, 1, 10, 'j'); g.rect(8, 13, 9, 1, 'j');
  for (const [x, y, c] of [[12, 10, 'Z'], [11, 11, 'Z'], [12, 11, 'z'], [13, 11, 'Z'], [11, 12, 'z'], [12, 12, 'z'], [13, 12, 'Z']]) g.set(x, y, c);
  g.rect(12, 13, 1, 1, 'z'); g.rect(11, 14, 3, 2, 'x'); g.rect(11, 16, 3, 2, 'x'); g.rect(11, 17, 3, 1, 'q');
  g.poly([[6, 20], [19, 20], [17, 22], [8, 22]], (x, y) => (y === 20 ? 'I' : 'j'));
  g.set(8, 9, 'x'); g.set(8, 10, '1');
  add('lantern', g); }
// ---------- spring: a fat coil, standing slightly tilted
{ const g = G();
  const loops = 5, step = 3.4;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < loops; i++) {
    const cy = 4 + i * step, cx = 12 + (i - 2) * .5;
    for (let a = 0; a < 360; a += 3) { const r = a * Math.PI / 180, x = cx + Math.cos(r) * 7, y = cy + Math.sin(r) * 2.2 + (a / 360) * step; const front = Math.sin(r) > 0; if ((pass === 0) !== front) continue;
      if (front) { const c = Math.cos(r) < -.4 ? '1' : Math.cos(r) < .5 ? '2' : '3'; g.set(x, y, c); g.set(x, y + 1, Math.cos(r) < .2 ? '3' : '4'); }
      else g.set(x, y, Math.cos(r) < 0 ? '4' : '5'); }
  }
  g.line(13, 2, 19, 3, '2'); g.set(13, 2, '1'); g.line(14, 22, 6, 21, '3');
  add('spring', g); }
// ---------- clockwork mouse
{ const g = G();
  g.ball(13, 14.5, 8, 5, '12345');
  g.poly([[7, 11], [7, 19], [2, 16], [2, 15]], (x, y) => (y < 15 ? '2' : '3')); g.set(2, 16, 'n'); g.set(2, 15, 'n'); g.set(1, 15, 'n');
  g.disc(8, 9.5, 2.6, '3'); g.disc(7.6, 9.2, 1.3, 'n'); g.set(6, 8, '1');
  g.set(5, 14, 'k'); g.set(5, 13, 'x');
  g.line(1, 13, 3, 14, 'I'); g.line(1, 17, 3, 16, 'I');
  g.line(10, 11, 10, 18, '4'); g.line(16, 10, 16, 18, '4');
  for (const x of [12, 14, 18]) g.set(x, 17, 'i');
  g.disc(9, 20.5, 1.6, 'j'); g.disc(17, 20.5, 1.6, 'j'); g.set(9, 20, 'I'); g.set(17, 20, 'I');
  g.line(21, 15, 22, 13, 'I'); g.line(22, 13, 21, 11, 'I'); g.set(20, 11, 'I');
  g.rect(14, 7, 1, 3, 'o'); g.ellipse(11.5, 5.5, 2, 1.5, 'y'); g.ellipse(16.5, 5.5, 2, 1.5, 'o'); g.set(11, 5, 'O'); g.set(17, 5, 'O'); g.set(14, 6, 'y');
  add('mouse', g); }
// ---------- clockwork bird on a perch
{ const g = G();
  g.poly([[15, 10], [22, 6], [22, 8], [17, 14]], (x, y) => (y < 9 ? '3' : '4'));
  g.ball(11.5, 12.5, 6.5, 5, '12345');
  g.ball(7, 8, 3.6, 3.4, '12345');
  g.poly([[3, 7], [3, 9], [0.5, 8.6]], 'y'); g.set(1, 8, 'o'); g.set(2, 9, 'o');
  g.set(6, 7, 'k'); g.set(5, 7, 'x');
  g.ellipse(13, 12.5, 4, 2.8, (x, y, nx, ny) => (nx + ny < -.4 ? 'y' : nx + ny < .5 ? 'o' : 'O')); g.line(10, 12, 16, 13, 'O');
  g.disc(9, 15, 1.4, 'o'); g.set(9, 15, 'O'); g.set(8, 14, 'y');
  g.rect(15, 5, 1, 3, 'O'); g.ellipse(13.5, 4, 1.5, 1.1, 'y'); g.ellipse(17, 4, 1.5, 1.1, 'o');
  g.line(10, 17, 9, 19, 'j'); g.line(13, 17, 13, 19, 'j');
  g.rect(4, 20, 16, 2, 'w'); g.rect(4, 20, 16, 1, 'h'); g.set(19, 21, 'W'); g.set(20, 20, 'w'); g.set(21, 19, 'g'); g.set(20, 19, 'G');
  add('bird', g); }
// ---------- orrery
{ const g = G();
  ring(g, 12, 10, 9.5, 3.6, 1, (x, y, nx, ny) => (ny < 0 ? 'O' : 'y'));
  g.line(12, 10, 3, 11, 'O'); g.line(12, 10, 18, 5, 'O');
  g.disc(12, 10, 3, 'Z'); g.ball(12, 10, 2.6, 2.6, 'zzZX');
  g.ellipse(12, 10, 9.5, 3.6, (x, y, nx, ny) => (ny > 0 && Math.sqrt(nx * nx + ny * ny) > .82 ? 'y' : null));
  g.ball(3, 11, 2.2, 2.2, 'bbBB'); g.set(2, 10, 'x');
  g.ball(18.5, 4.5, 1.8, 1.8, 'rrRR');
  g.ball(17, 14.5, 1.6, 1.6, 'ggG'); g.line(12, 10, 16, 13, 'O');
  g.rect(11, 13, 2, 6, 'o'); g.rect(11, 13, 1, 6, 'y');
  g.poly([[7, 19], [17, 19], [19, 22], [5, 22]], (x, y) => (y === 19 ? 'h' : y < 21 ? 'w' : 'W')); g.rect(9, 20, 6, 1, 'o');
  add('orrery', g, " col: '#c9a23a',"); }
// ---------- music box
{ const g = G();
  g.poly([[3, 11], [6, 3], [19, 3], [16, 11]], (x, y) => (y < 5 ? 'h' : 'w')); g.poly([[5, 10], [7, 5], [17, 5], [15, 10]], 'R'); g.rect(7, 5, 6, 1, 'r');
  g.rect(3, 11, 14, 1, 'O'); g.rect(4, 11, 12, 1, 'y');
  g.poly([[3, 12], [17, 12], [17, 21], [3, 21]], (x, y) => (y === 12 ? 'h' : 'w')); g.poly([[17, 12], [20, 10], [20, 19], [17, 21]], 'W'); g.line(17, 11, 20, 9, 'w');
  for (const [x, y] of [[3, 12], [3, 21], [16, 12], [16, 21]]) g.set(x, y, 'y');
  g.rect(4, 15, 12, 1, 'W'); g.rect(9, 16, 2, 3, 'o'); g.set(9, 16, 'y'); g.set(10, 17, 'k');
  g.line(20, 15, 22, 15, 'i'); g.rect(22, 15, 1, 3, 'I'); g.set(22, 17, 'h');
  g.rect(20, 3, 1, 4, 'y'); g.set(21, 3, 'y'); g.set(22, 4, 'o'); g.ellipse(19, 7, 1.3, 1, 'y');
  add('musicbox', g, " col: '#8a5a30',"); }
// ---------- cog (gear kind)
{ const g = G();
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x - 11.5, dy = y - 11.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), tooth = Math.cos(a * 8) > .25;
    if (d <= 7.2 || (tooth && d <= 10.3)) { const l = (-dx - dy) / 14; g.set(x, y, l > .35 ? '1' : l > .05 ? '2' : l > -.3 ? '3' : l > -.6 ? '4' : '5'); }
  }
  ring(g, 11.5, 11.5, 5.5, 5.5, 1, (x, y) => (x + y < 23 ? '4' : '2'));
  for (const [cx, cy] of [[11.5, 7.8], [15.2, 11.5], [11.5, 15.2], [7.8, 11.5]]) g.disc(cx, cy, 1.2, '.');
  g.disc(11.5, 11.5, 1.6, '5'); g.set(11, 11, 'k'); g.set(12, 11, 'k'); g.set(11, 12, 'k'); g.set(12, 12, 'k');
  add('gear', g, " col: '#c9a23a',"); }
// ---------- brass compass
{ const g = G();
  ring(g, 11.5, 2.8, 2.2, 1.8, 1, 'o'); g.rect(10, 4, 4, 2, 'o'); g.rect(10, 4, 2, 1, 'y');
  g.disc(12.3, 13.8, 9, 'O');
  g.ellipse(11.5, 13.5, 9, 9, (x, y, nx, ny) => (-nx - ny > .7 ? 'Y' : -nx - ny > 0 ? 'y' : -nx - ny > -.8 ? 'o' : 'O'));
  g.disc(11.5, 13.5, 7, 'p'); g.ellipse(11.5, 13.5, 7, 7, (x, y, nx, ny) => (nx + ny > .9 ? 'P' : null));
  for (const [x, y] of [[11, 7], [12, 7], [11, 20], [5, 13], [18, 13], [5, 14], [18, 14]]) g.set(x, y, 'P');
  g.line(12, 13, 16, 8, 'r'); g.set(15, 9, 'R'); g.set(13, 11, 'R'); g.line(11, 14, 7, 18, 'I'); g.set(8, 17, 'j');
  g.set(11, 13, 'o'); g.set(12, 14, 'O'); g.set(12, 13, 'y'); g.set(11, 14, 'o');
  g.set(8, 9, 'x');
  add('brass_compass', g); }
// ---------- tinker's tools: an open toolbox with a wrench, screwdriver and hammer sticking out
{ const g = G();
  // wrench, leaning left, open jaw at the top
  rod(g, 7, 14, 5, 6, 1, 'siI');
  g.ellipse(4.5, 4, 2.8, 2.6, (x, y, nx, ny) => (nx + ny < -.2 ? 's' : nx + ny < .6 ? 'i' : 'I')); g.rect(4, 1, 2, 3, '.'); g.set(4, 4, 'j');
  // screwdriver, handle up
  rod(g, 11.5, 14, 11.5, 8, .6, 'siI'); cyl(g, 10, 2, 3, 6, 'nrR'); g.rect(10, 7, 3, 1, 'R'); g.set(11, 1, 'r'); g.rect(10, 4, 3, 1, 'R');
  // hammer, leaning right
  rod(g, 16, 14, 18, 6, 1, 'hwW');
  g.rect(14, 3, 8, 3, 'I'); g.rect(14, 3, 8, 1, 'i'); g.rect(14, 5, 8, 1, 'j'); g.rect(14, 3, 1, 3, 'i'); g.set(14, 3, 's'); g.rect(21, 2, 1, 1, 'I'); g.set(21, 6, 'I'); g.rect(17, 3, 2, 3, 'I'); g.set(17, 3, 'i');
  // the box: back rim, front face in the item colour, iron corners, brass latch
  g.rect(3, 12, 18, 2, '5'); g.rect(3, 12, 18, 1, '4');
  g.rect(2, 14, 20, 8, '3'); g.rect(2, 14, 20, 1, '1'); g.rect(2, 15, 1, 7, '2'); g.rect(21, 15, 1, 7, '4'); g.rect(2, 21, 20, 1, '5');
  g.rect(3, 18, 18, 1, '4');
  for (const [x, y] of [[2, 14], [3, 14], [2, 15], [20, 14], [21, 14], [21, 15], [2, 21], [3, 21], [2, 20], [20, 21], [21, 21], [21, 20]]) g.set(x, y, 'I');
  g.set(2, 14, 'i'); g.rect(11, 15, 2, 3, 'o'); g.set(11, 15, 'y'); g.set(12, 17, 'O'); g.set(11, 16, 'k');
  add('tinker_tools', g); }
// ---------- paper: a loose stack, top sheet curling
{ const g = G();
  g.poly([[6, 3], [20, 5], [18, 22], [4, 20]], 'Q');
  g.poly([[3, 4], [17, 3], [18, 21], [4, 22]], 'P');
  g.rect(4, 3, 14, 18, 'p'); g.rect(4, 3, 14, 1, 'x'); g.rect(4, 3, 1, 18, 'x');
  g.poly([[13, 21], [18, 16], [18, 21]], '.'); g.poly([[13, 21], [18, 16], [14, 17]], 'P'); g.line(14, 17, 17, 17, 'q'); g.set(14, 18, 'q');
  g.rect(17, 4, 1, 12, 'q');
  add('paper', g); }
// ---------- field notes: stitched notebook with a leaf sketch and a pencil
{ const g = G();
  g.rect(4, 3, 14, 19, 'L'); g.rect(4, 3, 14, 3, 'l'); g.rect(4, 3, 14, 1, 'h');
  for (const x of [6, 9, 12, 15]) g.set(x, 4, 't');
  g.rect(5, 6, 12, 15, 'p'); g.rect(16, 6, 1, 15, 'P'); g.rect(5, 20, 12, 1, 'P');
  for (const y of [8, 10, 12]) g.rect(6, y, 9, 1, 'q');
  g.line(7, 18, 12, 13, 'G'); for (const [x, y] of [[8, 15], [9, 14], [9, 15], [10, 14], [10, 13], [11, 14], [11, 15], [10, 16], [9, 17]]) g.set(x, y, 'g'); g.set(13, 12, 'G');
  rod(g, 12, 21, 21, 8, .9, 'yyo'); g.set(21, 7, 'f'); g.set(22, 6, 'k'); g.set(22, 7, 'F'); g.set(12, 21, 'r'); g.set(11, 21, 'R'); g.set(12, 20, 'r'); g.set(13, 20, 'i');
  add('notes', g); }
// ---------- star notes: two loose sheets of ink notes with star doodles
{ const g = G();
  g.poly([[8, 2], [21, 4], [19, 20], [6, 18]], 'P'); g.poly([[9, 3], [20, 5], [18, 18], [7, 17]], 'q');
  g.rect(3, 6, 13, 16, 'p'); g.rect(3, 6, 13, 1, 'x'); g.rect(3, 6, 1, 16, 'x'); g.rect(15, 7, 1, 15, 'P');
  for (const y of [9, 11, 13]) g.rect(5, y, 4, 1, '4');
  g.rect(5, 15, 7, 1, '4'); g.rect(5, 17, 5, 1, '4');
  for (const [x, y, c] of [[12, 8, '2'], [12, 9, '3'], [11, 9, '2'], [13, 9, '2'], [12, 10, '2'], [17, 9, '3'], [18, 13, '3'], [13, 12, '3']]) g.set(x, y, c);
  g.line(12, 10, 13, 12, '1'); g.line(13, 12, 17, 9, '1');
  g.set(12, 19, '3'); g.set(11, 20, '2'); g.set(13, 20, '2'); g.set(12, 21, '2'); g.set(12, 20, '1');
  g.disc(5, 6, 1.2, 'r'); g.set(4, 5, 'n');
  add('star_notes', g); }
// ---------- illuminated page
{ const g = G();
  g.poly([[4, 2], [19, 2], [19, 17], [15, 22], [4, 22]], 'p'); g.rect(4, 2, 15, 1, 'x'); g.rect(4, 2, 1, 20, 'x');
  g.poly([[15, 22], [19, 17], [15, 18]], 'P'); g.line(16, 18, 18, 18, 'q');
  for (let y = 3; y < 21; y++) g.set(5, y, y % 3 === 0 ? 'g' : y % 3 === 1 ? 'G' : 'r');
  for (let x = 6; x < 18; x++) g.set(x, 3, x % 3 === 0 ? 'B' : x % 3 === 1 ? 'b' : 'y');
  g.rect(7, 5, 6, 6, 'B'); g.rect(7, 5, 6, 1, 'b'); g.rect(7, 5, 1, 6, 'b');
  for (const [x, y] of [[9, 6], [10, 6], [8, 7], [11, 7], [8, 8], [9, 8], [10, 8], [11, 8], [8, 9], [11, 9]]) g.set(x, y, 'y'); g.set(9, 7, 'Y'); g.set(10, 7, 'Y'); g.set(12, 10, 'o');
  for (const y of [6, 8, 10]) g.rect(14, y, 4, 1, 'C');
  for (const y of [12, 14, 16]) g.rect(7, y, 11, 1, 'C'); g.rect(7, 18, 7, 1, 'C'); g.rect(7, 20, 6, 1, 'C');
  g.rect(15, 16, 1, 1, 'p'); g.rect(16, 16, 2, 1, 'C');
  add('page', g); }
// ---------- books (bound book, ledger, dig journal, star atlas share a base)
function bookBase() {
  const g = G();
  g.poly([[6, 4], [20, 4], [20, 22], [6, 22]], 'P');
  for (let y = 5; y < 22; y++) g.rect(18, y, 2, 1, y % 2 ? 'p' : 'q'); g.rect(6, 21, 14, 1, 'p'); g.rect(6, 22, 14, 1, 'P'); g.rect(18, 4, 2, 1, 'q');
  g.rect(4, 2, 14, 19, '3');
  g.rect(4, 2, 14, 1, '2'); g.rect(4, 2, 1, 19, '2'); g.rect(17, 3, 1, 18, '4'); g.rect(4, 20, 14, 1, '4');
  g.rect(2, 3, 2, 19, '4'); g.rect(2, 3, 1, 19, '3'); g.rect(4, 21, 1, 1, '5');
  for (const y of [5, 10, 15, 19]) g.rect(2, y, 2, 1, 'o');
  g.rect(16, 2, 2, 1, 'y'); g.set(17, 3, 'o'); g.rect(16, 19, 2, 2, 'o'); g.set(17, 20, 'O');
  return g;
}
{ const g = bookBase(); // bound book: gold title band and a little ember flame
  g.rect(6, 6, 10, 2, 'o'); g.rect(6, 6, 10, 1, 'y');
  for (const [x, y, c] of [[11, 10, 'X'], [11, 11, 'Z'], [10, 12, 'Z'], [11, 12, 'z'], [12, 12, 'Z'], [10, 13, 'Z'], [11, 13, 'z'], [12, 13, 'X'], [11, 14, 'X']]) g.set(x, y, c);
  g.rect(6, 16, 10, 1, 'o');
  add('book', g); }
{ const g = bookBase(); // smuggler's ledger: iron strap and padlock, gold coin stamp
  g.rect(4, 11, 16, 3, 'I'); g.rect(4, 11, 16, 1, 'i'); g.rect(4, 13, 16, 1, 'j');
  g.rect(17, 10, 5, 6, 'I'); g.rect(17, 10, 1, 6, 'i'); g.rect(21, 11, 1, 5, 'j'); g.set(19, 12, 'k'); g.set(19, 13, 'k');
  ring(g, 19.5, 9, 1.8, 1.8, 1, 'I'); g.rect(17, 10, 5, 1, 's');
  g.disc(10, 6.5, 2.4, 'o'); g.disc(9.6, 6.1, 1.6, 'y'); g.set(10, 6, 'O'); g.set(10, 7, 'O');
  g.rect(6, 17, 8, 1, '4');
  add('smugglers_ledger', g); }
{ const g = bookBase(); // dig journal: buckled strap, trowel stamp, a leaf poking out
  g.rect(13, 2, 3, 19, 'L'); g.rect(13, 2, 1, 19, 'l'); g.rect(12, 10, 5, 4, 'o'); g.rect(13, 11, 3, 2, 'L'); g.rect(12, 10, 5, 1, 'y');
  g.poly([[6, 9], [10, 9], [10, 13], [8, 15], [6, 13]], 'i'); g.rect(6, 9, 4, 1, 's'); g.set(9, 12, 'I'); g.set(8, 14, 'I');
  g.rect(8, 6, 1, 3, 'h'); g.set(8, 5, 'w');
  g.set(20, 7, 'g'); g.set(21, 6, 'g'); g.set(21, 7, 'G'); g.set(22, 5, 'g');
  g.rect(6, 17, 6, 1, '4');
  add('dig_journal', g); }
{ const g = bookBase(); // star atlas: big gold star, little stars, red ribbon
  for (const [x, y, c] of [[10, 5, 'Y'], [10, 6, 'y'], [9, 7, 'y'], [10, 7, 'Y'], [11, 7, 'y'], [6, 8, 'y'], [7, 8, 'y'], [8, 8, 'y'], [9, 8, 'Y'], [10, 8, 'Y'], [11, 8, 'y'], [12, 8, 'y'], [13, 8, 'o'], [14, 8, 'o'], [8, 9, 'y'], [9, 9, 'y'], [10, 9, 'y'], [11, 9, 'o'], [12, 9, 'o'],
    [8, 10, 'y'], [9, 10, 'o'], [11, 10, 'o'], [12, 10, 'O'], [7, 11, 'o'], [8, 11, 'o'], [12, 11, 'O'], [13, 11, 'O'], [10, 10, 'o']]) g.set(x, y, c);
  for (const [x, y] of [[14, 5], [6, 14], [13, 15], [9, 17], [15, 12]]) g.set(x, y, 'x');
  g.rect(9, 21, 2, 2, 'r'); g.set(10, 22, 'R');
  add('star_atlas', g); }
// ---------- star chart: unrolled between two rollers
{ const g = G();
  for (let y = 4; y < 20; y++) for (let x = 4; x < 20; x++) g.set(x, y, (x + y) < 16 ? '3' : (x + y) < 34 ? '4' : '5');
  ring(g, 12, 12, 6, 6, 1, 'O');
  for (const [x, y, c] of [[8, 7, 'Y'], [11, 9, 'x'], [15, 7, 'x'], [16, 14, 'Y'], [9, 16, 'x'], [13, 15, 'x'], [6, 18, 'x'], [18, 9, 'x']]) g.set(x, y, c);
  g.line(8, 7, 11, 9, '2'); g.line(11, 9, 15, 7, '2'); g.line(11, 9, 13, 15, '2'); g.line(13, 15, 16, 14, '2');
  g.set(8, 7, 'Y'); g.set(11, 9, 'x'); g.set(15, 7, 'x'); g.set(13, 15, 'x'); g.set(16, 14, 'Y');
  g.set(7, 7, 'y'); g.set(9, 7, 'y'); g.set(8, 6, 'y'); g.set(8, 8, 'y'); g.set(15, 14, 'y'); g.set(17, 14, 'y'); g.set(16, 13, 'y'); g.set(16, 15, 'y');
  for (const yy of [2, 20]) { hcyl(g, 3, yy, 18, 2, 'hW'); g.rect(1, yy, 2, 2, 'o'); g.rect(21, yy, 2, 2, 'O'); g.set(1, yy, 'y'); }
  add('star_chart', g); }
// ---------- sky sketch: pinned paper with a pencil sketch of moon, cloud and hills
{ const g = G();
  g.poly([[3, 4], [20, 2], [22, 19], [5, 22]], 'p');
  g.line(21, 4, 22, 18, 'P'); g.line(6, 21, 21, 19, 'P');
  g.disc(15, 8, 3.2, '3'); g.disc(16.5, 7, 2.8, 'p');
  for (const [x, y] of [[6, 12], [7, 11], [8, 11], [9, 10], [10, 10], [11, 11], [12, 11], [13, 12], [14, 12]]) g.set(x, y, '3'); g.rect(6, 13, 9, 1, '4');
  g.line(6, 19, 10, 16, '4'); g.line(10, 16, 13, 18, '4'); g.line(13, 18, 17, 15, '4'); g.line(17, 15, 20, 17, '4');
  for (const [x, y] of [[8, 7], [11, 5], [19, 12]]) g.set(x, y, '2');
  g.disc(11.5, 3, 1.4, 'r'); g.set(11, 2, 'n'); g.set(12, 4, 'R');
  add('sky_sketch', g); }
// ---------- scrolls
{ const g = G(); // town scroll: rolled diagonally, tied with a ribbon and a little wax tag in its colour
  rod(g, 4, 19, 17, 6, 3.6, 'xpppPQ');
  g.ellipse(18, 5, 3.4, 3.4, (x, y, nx, ny) => { const d = Math.sqrt(nx * nx + ny * ny); return d > .75 ? 'p' : d > .4 ? 'Q' : 'P'; });
  g.ellipse(18, 5, 3.4, 3.4, (x, y, nx, ny) => (nx + ny > .9 ? 'P' : null)); g.set(18, 5, 'W');
  { const ax = 4, ay = 19, ux = 13 / Math.hypot(13, 13), uy = -13 / Math.hypot(13, 13);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const px = x - ax, py = y - ay, t = px * ux + py * uy, q = -px * uy + py * ux; if (Math.abs(t - 9.5) <= 1.3 && Math.abs(q) <= 3.9) g.set(x, y, q < -1.5 ? '2' : q < 1.5 ? '3' : '4'); } }
  g.line(12, 14, 10, 20, '3', 2); g.line(13, 14, 16, 20, '4', 2); g.set(9, 21, '5'); g.set(16, 21, '5');
  g.ball(12.5, 13.5, 2.4, 2.4, '12345'); g.set(12, 13, '5'); g.set(13, 14, '5');
  add('scroll', g); }
{ const g = G(); // sealed scroll: horizontal roll, twine and a big wax seal
  hcyl(g, 3, 6, 18, 9, 'xpppPPQ'); g.ellipse(2.5, 10.5, 1.6, 4.5, 'Q'); g.ellipse(21, 10.5, 1.8, 4.5, (x, y, nx, ny) => (Math.abs(ny) > .6 ? 'p' : 'P')); g.set(21, 10, 'W'); g.set(21, 11, 'Q');
  g.rect(9, 6, 1, 9, 't'); g.rect(11, 6, 1, 9, 'T');
  g.line(10, 15, 7, 21, 't'); g.line(11, 15, 14, 21, 'T');
  g.ball(12, 15.5, 4.6, 4.3, '123345');
  for (const [x, y, c] of [[12, 13, '5'], [11, 14, '5'], [12, 14, '4'], [13, 14, '5'], [11, 15, '5'], [12, 15, '2'], [13, 15, '5'], [12, 16, '5'], [10, 17, '4'], [14, 17, '4'], [11, 17, '5'], [12, 17, '5'], [13, 17, '5']]) g.set(x, y, c);
  g.set(9, 13, '1'); g.set(10, 12, '1');
  add('sealed_scroll', g); }
{ const g = G(); // cancel your task: open scroll struck through with a red X
  g.rect(5, 4, 14, 15, 'p'); g.rect(5, 4, 1, 15, 'x'); g.rect(18, 4, 1, 15, 'P');
  hcyl(g, 4, 2, 16, 3, 'pPQ'); g.rect(3, 2, 1, 3, 'Q'); g.rect(20, 2, 1, 3, 'W');
  hcyl(g, 4, 18, 16, 3, 'xpP'); g.rect(3, 18, 1, 3, 'P'); g.rect(20, 18, 1, 3, 'W');
  for (const y of [7, 9, 11, 13, 15]) g.rect(7, y, 10, 1, 'C');
  g.line(6, 6, 17, 17, 'r', 2); g.line(17, 6, 6, 17, 'r', 2); g.line(7, 7, 17, 17, 'R'); g.line(17, 7, 7, 17, 'R');
  g.rect(10, 21, 4, 1, '3'); g.line(10, 21, 8, 22, '3'); g.line(13, 21, 15, 22, '4'); g.set(11, 21, '2');
  add('task_skip', g); }
// ---------- lute
{ const g = G();
  rod(g, 12, 11, 18, 5, 1.3, 'hwW', false);
  g.poly([[18, 3], [20, 2], [22, 5], [21, 7], [19, 6]], (x, y) => (x + y < 24 ? 'w' : 'W')); for (const [x, y] of [[19, 2], [21, 3], [22, 6], [22, 4]]) g.set(x, y, 'h');
  g.ball(9, 15, 7.2, 6.8, '12345');
  g.ellipse(9, 15, 7.2, 6.8, (x, y, nx, ny) => (nx + ny < -.9 ? '1' : null));
  ring(g, 10, 13.5, 2.4, 2.4, 1, 'W'); g.set(10, 13, 'k'); g.set(11, 14, 'k'); g.set(10, 14, 'W'); g.set(9, 13, 'W');
  g.line(6, 18, 18, 5, 'q'); g.rect(5, 18, 4, 1, 'W'); g.set(5, 19, 'W');
  add('lute', g); }
{ const g = G(); // lute body: the ribbed pear-shaped bowl seen from the back, neck block at the top
  const ax = 8.5, ay = 16, tx = 18.5, ty = 4.5, L = Math.hypot(tx - ax, ty - ay), ux = (tx - ax) / L, uy = (ty - ay) / L;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const px = x - ax, py = y - ay, t = px * ux + py * uy, q = -px * uy + py * ux; // q: across the axis
    let R; if (t <= 0) R = Math.sqrt(Math.max(0, 49 - t * t)); else R = 7 * (1 - Math.pow(t / L, 1.6)) + 1.2 * (t / L);
    if (t < -7 || t > L || Math.abs(q) > R) continue;
    const s = q / Math.max(R, .5); // -1..1 across
    // staves: fan out from the tip
    const th = Math.atan2(y - ty, x - tx); const k = (th * 180 / Math.PI + 360) % 11;
    const lit = -s * .8 + (t > 0 ? .1 : -.1);
    let c = lit > .45 ? '1' : lit > .1 ? '2' : lit > -.3 ? '3' : lit > -.65 ? '4' : '5';
    if (k < 1.6 && t < L - 2) c = c === '1' ? '3' : c === '2' ? '4' : '5';
    g.set(x, y, c);
  }
  g.poly([[17, 6], [20, 2], [22, 4], [19, 7]], (x, y) => (x + y < 24 ? 'h' : 'w')); g.set(20, 3, 'h'); g.set(21, 4, 'W'); g.set(19, 6, 'W');
  g.line(3, 18, 4, 20, '5');
  add('lute_body', g); }
// ---------- fiddle with its bow
{ const g = G();
  g.line(3, 22, 21, 2, 'W'); g.line(4, 22, 22, 3, 'q'); g.set(21, 2, 'w'); g.rect(2, 21, 2, 2, 'j');
  g.ball(11, 11, 5, 3.8, '12345'); g.ball(11, 18, 6, 4.2, '12345'); g.rect(8, 13, 6, 3, '3'); g.rect(8, 13, 1, 3, '2'); g.rect(13, 13, 1, 3, '4');
  g.rect(8, 15, 1, 3, 'k'); g.rect(14, 15, 1, 3, 'k'); g.set(7, 15, 'k'); g.set(15, 18, 'k');
  g.rect(10, 2, 3, 10, 'k'); g.rect(10, 2, 1, 10, 'W'); g.rect(10, 1, 3, 2, 'w'); g.set(12, 1, 'W'); g.set(9, 3, 'h'); g.set(13, 3, 'h'); g.set(9, 5, 'h'); g.set(13, 5, 'h');
  g.rect(9, 17, 5, 1, 'h'); g.rect(10, 19, 3, 3, 'k'); g.rect(11, 3, 1, 16, 'q');
  add('fiddle', g); }
{ const g = G(); // fiddle body: just the hollow body, neck socket and f-holes, no strings
  g.ball(12, 8.5, 6.5, 5, '12345'); g.ball(12, 16.5, 7.5, 5.5, '12345');
  g.rect(8, 11, 9, 4, '3'); g.rect(8, 11, 2, 4, '2'); g.rect(15, 11, 2, 4, '4');
  g.rect(8, 12, 1, 5, 'k'); g.set(7, 12, 'k'); g.set(9, 16, 'k'); g.rect(16, 12, 1, 5, 'k'); g.set(17, 16, 'k'); g.set(15, 12, 'k');
  g.rect(11, 2, 3, 2, 'w'); g.rect(11, 2, 1, 2, 'h'); g.rect(13, 3, 1, 1, 'W');
  add('fiddle_body', g); }
// ---------- harp and harp frame
function harpFrame(strings) {
  const g = G();
  rod(g, 5, 20, 19, 6, 2.2, '12345');
  rod(g, 4.5, 20, 4.5, 4, 1.2, '1234');
  for (let x = 4; x <= 20; x += .25) { const y = 4 + Math.sin((x - 4) / 16 * Math.PI) * 2.5 - (x - 4) * .1; g.set(x, y, '2'); g.set(x, y + 1, '4'); }
  g.disc(4.5, 3, 1.5, '2'); g.set(4, 2, '1'); g.ellipse(5, 21.5, 3, 1, '5'); g.set(20, 4, '3'); g.set(21, 4, '4');
  if (strings) for (let x = 7; x <= 17; x += 2) { const top = Math.round(4 + Math.sin((x - 4) / 16 * Math.PI) * 2.5 - (x - 4) * .1) + 2, bot = Math.round(20 - (x - 5)) - 2; g.rect(x, top, 1, bot - top + 1, x % 4 === 1 ? 'r' : 'q'); }
  else for (let x = 7; x <= 17; x += 2) { const top = Math.round(4 + Math.sin((x - 4) / 16 * Math.PI) * 2.5 - (x - 4) * .1); g.set(x, top + 1, 'k'); g.set(x, Math.round(20 - (x - 5)) - 1, 'k'); }
  return g;
}
add('harp', harpFrame(true));
{ const g = harpFrame(false); add('harp_frame', g); }
// ---------- reed pipe (panpipe)
{ const g = G();
  const tubes = [[3, 21], [6, 19], [9, 17], [12, 15], [15, 13], [18, 11]];
  for (const [x, b] of tubes) { cyl(g, x, 3, 3, b - 3 + 1, '1234'); g.rect(x, 3, 3, 1, '2'); g.set(x + 1, 3, 'k'); g.set(x + 1, b, '4'); g.set(x + 1, 4, '5'); }
  g.rect(2, 6, 20, 2, 't'); g.rect(2, 7, 20, 1, 'T'); g.rect(2, 9, 20, 1, 't');
  for (const x of [5, 8, 11, 14, 17]) g.rect(x, 6, 1, 4, 'T');
  add('panpipe', g, " col: '#d8c070',"); }
// ---------- strings: a coiled hank tied with a band
{ const g = G();
  for (const [ox, oy] of [[0, 0], [1, 1], [-1, 1]]) ring(g, 12 + ox, 12 + oy, 9, 7.5, 1, (x, y, nx, ny) => (nx + ny < -.5 ? '1' : nx + ny < .5 ? '2' : '4'));
  ring(g, 12, 12.5, 7, 5.5, 1, (x, y, nx, ny) => (nx + ny < 0 ? '3' : '4'));
  ring(g, 12, 12.5, 9.6, 8.2, .8, (x, y, nx, ny) => (nx + ny < 0 ? '2' : '3'));
  g.rect(17, 14, 3, 6, 'R'); g.rect(17, 14, 1, 6, 'r'); g.rect(16, 15, 5, 1, 'R'); g.rect(16, 18, 5, 1, 'R');
  g.line(4, 18, 2, 21, '3'); g.set(2, 22, '4');
  add('strings', g); }
// ---------- tuning pegs: three fanned pegs
{ const g = G();
  const peg = (hx, hy, tx, ty) => { rod(g, hx, hy, tx, ty, 1.1, 'hwW', true); const ang = Math.atan2(ty - hy, tx - hx); g.ellipse(hx - Math.cos(ang) * 2.8, hy - Math.sin(ang) * 2.8, 3, 3, (x, y, nx, ny) => (nx + ny < -.3 ? 'h' : nx + ny < .5 ? 'w' : 'W')); g.set(hx - Math.cos(ang) * 2.8, hy - Math.sin(ang) * 2.8, 'k'); g.set(hx, hy, 'o'); g.set(hx + Math.cos(ang), hy + Math.sin(ang), 'O'); };
  peg(6.5, 7.5, 18, 21); peg(12, 6.5, 12, 22); peg(17.5, 7.5, 6, 21);
  g.set(12, 6, 'y');
  add('pegs', g, " col: '#8a5a30',"); }

const FOR = {
  star_lens: 'star_lens', beeswax_candle: 'beeswax_candle', scented_candle: 'scented_candle', storm_candle: 'storm_candle', glow_candle: 'glow_candle', altar_candle: 'altar_candle',
  brass_compass: 'brass_compass', tinker_tools: 'tinker_tools', star_notes: 'star_notes', smugglers_ledger: 'smugglers_ledger', dig_journal: 'dig_journal', star_atlas: 'star_atlas',
  star_chart: 'star_chart', sky_sketch: 'sky_sketch', sealed_scroll: 'sealed_scroll', task_skip: 'task_skip', lute_body: 'lute_body', fiddle_body: 'fiddle_body', harp_frame: 'harp_frame',
};
const forStr = Object.entries(FOR).map(([k, v]) => `${k}: '${v}'`).join(', ');
fs.writeFileSync('part8.js', `// part 8: glass, candles, clockwork, paper, books, scrolls, instruments\nICON24_ADD({\n${out.join('\n')}\n});\nObject.assign(ICON24_FOR, { ${forStr} });\n`);
