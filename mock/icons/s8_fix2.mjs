// second pass on the pane and tinker's tools sections of s8_draw.mjs
import fs from 'fs';
const p = 's8_draw.mjs'; let s = fs.readFileSync(p, 'utf8');
const swap = (from, to, txt) => { const a = s.indexOf(from), b = s.indexOf(to); if (a < 0 || b < 0) throw new Error(from); s = s.slice(0, a) + txt + s.slice(b); };

swap('// ---------- stained glass', '// ---------- crystal vase', `// ---------- stained glass: three slabs of coloured glass leaning in a fan, plus an amber offcut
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
`);

swap("// ---------- tinker's tools", '// ---------- paper', `// ---------- tinker's tools: an open toolbox with a wrench, screwdriver and hammer sticking out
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
`);
fs.writeFileSync(p, s);
