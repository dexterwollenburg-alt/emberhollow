import fs from 'fs';
const R = (file, name, code) => { let s = fs.readFileSync(file, 'utf8'); const i = s.indexOf(`def('${name}'`); const j = s.indexOf('\n});\n', i) + 5; s = s.slice(0, i) + code.trim() + '\n' + s.slice(j); fs.writeFileSync(file, s); };
R('s3_a.mjs', 'bones', `
def('bones', '#ece2c6', null, g => {
  // a loose heap of bones lying every which way: a long one at the back, a short one propped up, two tumbled over the front, a knuckle
  layer(g, '12345', t => bone(t, [5, 10], [19, 6], 1.1, 1.9));
  layer(g, '12345', t => bone(t, [13, 14], [17, 3.5], 1, 1.7));
  layer(g, '12345', t => bone(t, [3, 18], [14, 11], 1.2, 2));
  layer(g, '12345', t => bone(t, [8, 20], [20, 17], 1.1, 1.9));
  layer(g, '12345', t => { t.ellipse(19.5, 12.5, 2, 1.7, '@'); t.ellipse(21, 13.8, 1.1, 1.1, '@'); });
  put(g, t => { t.set(4, 8, '1'); t.set(2, 16, '1'); t.set(7, 18, '1'); t.set(15, 2, '1'); t.set(19, 11, '1'); t.line(7, 15, 10, 13, '2'); t.line(12, 18, 15, 17, '2'); }, true);
});
`);
