import fs from 'fs';
let s = fs.readFileSync('s2_draw.mjs', 'utf8');
s = s.replace(/  \/\/ drill-hole grooves along the split\n.*\n/, `  // strata and a crack on the split face, extra chips
  g.line(4, 13, 9, 14, '4'); g.line(9, 14, 13, 14, '4'); g.line(4, 16, 8, 17, '4');
  g.line(10, 11, 9, 13, '5'); g.line(9, 13, 10, 16, '5'); g.line(10, 16, 9, 18, '5');
  for (const [x, y] of [[13, 3], [14, 3], [2, 10], [22, 14], [3, 19], [4, 19], [19, 18]]) g.set(x, y, '.');
`);
s = s.replace("for (const [x, y] of [[6, 18], [5, 19], [4, 20], [3, 20], [2, 19], [2, 18], [3, 17], [4, 17], [5, 18], [6, 20], [7, 21], [8, 21], [9, 21], [10, 20]]) g.set(x, y, '2');",
  "for (const [x, y] of [[2, 21], [3, 20], [4, 20], [5, 21], [6, 21], [7, 20], [8, 20], [9, 21], [10, 21], [11, 20]]) g.set(x, y, '2');");
const a = s.indexOf('  // bent plate'), b = s.indexOf('  // cog');
s = s.slice(0, a) + `  // bent rusty plate: two planes folded along a crease, scraped steel showing at the edges
  g.poly([[2, 12], [6, 3], [13, 4], [9, 13]], '3');
  g.poly([[9, 13], [13, 4], [17, 8], [14, 14]], '4');
  g.line(9, 12, 12, 5, '2'); g.line(3, 11, 6, 4, 'i'); g.line(7, 3, 12, 4, 's');
  stamp(g, 5, 6, ['k']); stamp(g, 9, 5, ['k']); stamp(g, 4, 10, ['k']); stamp(g, 14, 8, ['k']);
  stamp(g, 6, 8, ['22', '.2']); stamp(g, 13, 11, ['5']); stamp(g, 7, 11, ['45']);
` + s.slice(b);
s = s.replace("stamp(g, 2, 15, ['.ss.', 'siIj', '.Ij.', '..I.', '..j.', '..I.', '..j.']);", "stamp(g, 2, 15, ['sii.', 'iIIj', '.ij.', '.iI.', '.Ij.', '.iI.', '.Ij.']);");
fs.writeFileSync('s2_draw.mjs', s);
