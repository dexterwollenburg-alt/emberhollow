import fs from 'fs';
let s = fs.readFileSync('s2_draw.mjs', 'utf8');
const sec = name => { const a = s.indexOf('// ---------- ' + name); const b = s.indexOf('// ----------', a + 10); return [a, b < 0 ? s.indexOf('const FOR') : b]; };
const rep = (name, code) => { const [a, b] = sec(name); s = s.slice(0, a) + code + '\n' + s.slice(b); };
rep('stone', `// ---------- stone: a rough split block, drill-hole grooves on the split face ----------
{
  const g = new Grid();
  g.poly([[2, 9], [7, 5], [13, 3], [21, 6], [14, 11]], '2');
  g.poly([[2, 9], [14, 11], [14, 21], [3, 19]], '3');
  g.poly([[14, 11], [21, 6], [22, 15], [20, 18], [14, 21]], '4');
  g.line(3, 9, 13, 11, '1'); g.line(14, 11, 14, 20, '2');
  // chipped corners
  for (const [x, y] of [[2, 8], [20, 6], [21, 7], [3, 18], [21, 16], [13, 20], [12, 20], [7, 5]]) g.set(x, y, '.');
  g.set(21, 8, '5'); g.set(19, 7, '3');
  // drill-hole grooves along the split
  for (const x of [5, 9, 12]) { const y0 = Math.round(9 + (x - 2) / 6) + 1; for (let y = y0; y < y0 + 5; y++) { g.set(x, y, '5'); g.set(x + 1, y, '2'); } }
  // rough right face, grain on top
  for (const [x, y, c] of [[16, 13, '5'], [17, 12, '3'], [19, 14, '5'], [18, 16, '5'], [16, 17, '3'], [20, 11, '3'], [17, 9, '5']]) g.set(x, y, c);
  for (const [x, y, c] of [[9, 6, '3'], [10, 6, '3'], [15, 6, '3'], [6, 8, '1'], [12, 5, '1'], [16, 8, '3']]) g.set(x, y, c);
  g.line(5, 17, 10, 18, '4');
  add('stone', g, " col: '#d8d2c0',");
}`);
rep('chalk', `// ---------- chalk: a fat stick, worn tip, that has just drawn a curl ----------
{
  const g = new Grid();
  const p0 = [8.5, 14.5], ux = .72, uy = -.69, nx = .69, ny = .72, L = 11, R = 3.6;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + .5 - p0[0], dy = y + .5 - p0[1], t = dx * ux + dy * uy, sn = dx * nx + dy * ny;
    const tipR = t < 0 ? Math.sqrt(t * t + sn * sn) : 0;
    if (t > L || Math.abs(sn) > R || tipR > R) continue;
    let ch = pick(sn / R, '1234', [-.45, .15, .65]);
    if (t > L - 1.8 + Math.sin(sn * 2.3) * .9) ch = (sn < 0 ? '2' : '3'); // broken rough end
    g.set(x, y, ch);
  }
  for (const [x, y] of [[12, 9], [14, 11], [11, 13], [15, 8]]) g.set(x, y, '3');
  // the drawn curl
  for (const [x, y] of [[6, 18], [5, 19], [4, 20], [3, 20], [2, 19], [2, 18], [3, 17], [4, 17], [5, 18], [6, 20], [7, 21], [8, 21], [9, 21], [10, 20]]) g.set(x, y, '2');
  // dust
  g.set(12, 19, '3'); g.set(14, 20, '2');
  add('chalk', g, " col: '#f4f0e8',");
}`);
rep('scrap', `// ---------- scrap metal: bent riveted plate, a cog, a bolt, rust ----------
{
  const g = new Grid();
  // bent plate: two planes folded along a crease
  g.poly([[2, 11], [7, 3], [12, 5], [8, 13]], 'i');
  g.poly([[8, 13], [12, 5], [15, 9], [12, 15]], 'I');
  g.line(8, 12, 11, 6, 's'); g.line(3, 11, 7, 4, 's');
  g.set(5, 7, 'k'); g.set(7, 10, 'k'); g.set(11, 11, 'k');
  stamp(g, 3, 9, ['33', '.43']); stamp(g, 9, 5, ['3']); stamp(g, 12, 9, ['34', '4.']);
  // cog
  const cx = 15.5, cy = 15.5;
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .2; g.rect(Math.round(cx + Math.cos(a) * 5.2 - 1), Math.round(cy + Math.sin(a) * 5.2 - 1), 2, 2, k < 2 || k > 5 ? 'I' : 'i'); }
  g.ball(cx, cy, 4.6, 4.6, 'siIIj');
  g.disc(cx, cy, 1.6, 'k');
  g.set(14, 14, 'j');
  stamp(g, 17, 17, ['3', '43']);
  // bolt
  stamp(g, 2, 15, ['.ss.', 'siIj', '.Ij.', '..I.', '..j.', '..I.', '..j.']);
  add('scrap', g, " col: '#a0583a',");
}`);
rep('soda ash', `// ---------- soda ash: a pale crumbly cluster, porous and powdery ----------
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
}`);
s = s.replace("add('ore', g, \" col: '#c8763a', col2: '#8e8a86',\");", "g.line(15, 17, 18, 15, '9'); g.line(4, 14, 5, 15, '8');\n  add('ore', g, \" col: '#c8763a', col2: '#88827c',\");");
fs.writeFileSync('s2_draw.mjs', s);
