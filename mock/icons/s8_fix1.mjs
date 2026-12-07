// replaces the pane, star lens and tinker's tools sections of s8_draw.mjs
import fs from 'fs';
const p = 's8_draw.mjs'; let s = fs.readFileSync(p, 'utf8');
const swap = (from, to, txt) => { const a = s.indexOf(from), b = s.indexOf(to); if (a < 0 || b < 0) throw new Error(from); s = s.slice(0, a) + txt + s.slice(b); };

swap('// ---------- star lens', '// ---------- glass float', `// ---------- star lens: a deep blue lens in a knurled steel bezel and gold ring, a four-point star in the middle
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
`);

swap('// ---------- stained glass window', '// ---------- crystal vase', `// ---------- stained glass: three slabs of coloured glass leaning in a fan
{ const g = G();
  const slab = (pts, c, edge, glint) => {
    g.poly(pts, c);
    const [a, b, cc, d] = pts; // a top-left, b top-right, cc bottom-right, d bottom-left
    g.line(b[0] - .5, b[1] + .5, cc[0] - .5, cc[1] - .5, edge); g.line(d[0] + .5, d[1] - .5, cc[0] - .5, cc[1] - .5, edge);
    g.line(a[0] + .5, a[1] + .5, b[0] - 1, b[1] + .5, 'x');
    for (const [x0, y0, x1, y1] of glint) g.line(x0, y0, x1, y1, 'x');
  };
  slab([[10, 2], [21, 4], [19, 14], [8, 12]], 'g', 'G', [[12, 6, 14, 4]]);
  slab([[3, 6], [14, 5], [15, 16], [4, 17]], 'b', 'B', [[6, 10, 9, 7], [6, 12, 7, 11]]);
  slab([[6, 13], [19, 11], [21, 20], [8, 22]], 'r', 'R', [[9, 17, 12, 14], [10, 19, 11, 18]]);
  g.set(19, 14, 'y'); g.line(16, 22, 20, 21, 'o'); // a small amber shard at the front
  g.poly([[14, 20], [19, 19], [20, 22], [15, 22]], 'y'); g.line(15, 22, 20, 22, 'o'); g.set(15, 20, 'x'); g.set(16, 20, 'x');
  add('pane', g, " col: '#4a505c',"); }
`);

swap("// ---------- tinker's tools", '// ---------- paper', `// ---------- tinker's tools: an open toolbox with a wrench, screwdriver and hammer sticking out
{ const g = G();
  // tools behind the front of the box
  rod(g, 8, 14, 5, 6, 1, 'siI'); g.ellipse(4.5, 4.5, 2.6, 2.6, (x, y, nx, ny) => (nx + ny < -.2 ? 's' : nx + ny < .6 ? 'i' : 'I')); g.set(4, 3, '.'); g.set(5, 3, '.'); g.set(4, 2, '.'); g.set(5, 2, '.'); g.set(4, 4, 'I');
  rod(g, 11.5, 14, 11.5, 8, .6, 'siI'); cyl(g, 10, 2, 3, 6, 'rrR'); g.rect(10, 2, 3, 1, 'n'); g.rect(10, 7, 3, 1, 'R'); g.set(11, 1, 'r');
  rod(g, 17, 14, 18, 6, .9, 'hwW'); g.rect(15, 3, 7, 3, 'I'); g.rect(15, 3, 7, 1, 'i'); g.rect(15, 5, 7, 1, 'j'); g.rect(21, 3, 1, 3, 'j'); g.set(15, 3, 's'); g.rect(17, 3, 2, 3, 'I'); g.rect(17, 3, 2, 1, 'i');
  // the box: back rim, front face in the item colour, iron corners, brass latch, carry bar
  g.rect(3, 11, 18, 2, '4'); g.rect(3, 11, 18, 1, '3');
  g.rect(2, 13, 20, 9, '3'); g.rect(2, 13, 20, 1, '1'); g.rect(2, 14, 1, 8, '2'); g.rect(21, 14, 1, 8, '4'); g.rect(2, 21, 20, 1, '5');
  g.rect(3, 17, 18, 1, '4');
  for (const [x, y] of [[2, 13], [3, 13], [2, 14], [20, 13], [21, 13], [21, 14], [2, 21], [3, 21], [2, 20], [20, 21], [21, 21], [21, 20]]) g.set(x, y, 'I');
  g.set(2, 13, 'i'); g.rect(11, 15, 2, 3, 'o'); g.set(11, 15, 'y'); g.set(12, 17, 'O'); g.set(11, 16, 'k');
  g.rect(1, 10, 1, 4, 'j'); g.rect(22, 10, 1, 4, 'j'); g.rect(1, 10, 22, 1, 'I'); g.rect(1, 10, 22, 1, 'I'); g.set(1, 10, 'i');
  add('tinker_tools', g); }
`);
fs.writeFileSync(p, s);
