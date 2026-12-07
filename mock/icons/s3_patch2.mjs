import fs from 'fs';
let s = fs.readFileSync('s3_a.mjs','utf8');
const rep = (name, code) => { const i = s.indexOf(`def('${name}'`); const j = s.indexOf('\n});\n', i) + 5; s = s.slice(0, i) + code.trim() + '\n' + s.slice(j); };
rep('silk', `
def('silk', '#efe2f8', null, g => {
  const lobe = (cx, cy, rx, ry) => layer(g, '12345', t => { t.ellipse(cx, cy, rx, ry, '@'); t.ellipse(cx, cy, rx - 2.6, ry - 2.6, '.'); });
  lobe(16, 7.5, 6, 5.2);
  put(g, t => { t.ellipse(16, 7.5, 4.8, 4, '2'); t.ellipse(16, 7.5, 3.9, 3.1, '.'); }, true);
  lobe(8, 16, 6, 5.2);
  put(g, t => { t.ellipse(8, 16, 4.8, 4, '2'); t.ellipse(8, 16, 3.9, 3.1, '.'); }, true);
  put(g, t => { t.set(8, 12, '1'); t.set(7, 12, '1'); t.set(4, 14, '1'); t.set(15, 4, '1'); t.set(14, 4, '1'); t.set(11, 5, '1'); }, true);
  layer(g, 'nnRRR', t => { t.poly([[10, 10], [12, 9], [15, 13], [13, 14]], '@'); });
  put(g, t => { t.set(10, 10, 'x'); t.set(11, 9, 'n'); });
});
`);
rep('fox_fur', s.slice(s.indexOf("def('fox_fur'"), s.indexOf('\n});\n', s.indexOf("def('fox_fur'")) + 5)
  .replace("lens(t, [cx, cy], [cx + dx, cy + dy], 1.4, '@', s => s < .7 ? 1 : (1 - s) / .3 + .3)", "lens(t, [cx, cy], [cx + dx * 1.35, cy + dy * 1.35], 1.5, '@', s => s < .75 ? 1 : .5)")
  .replace("t.line(7, 7, 15, 15, '2');", ""));
fs.writeFileSync('s3_a.mjs', s);
