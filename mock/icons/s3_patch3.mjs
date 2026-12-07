import fs from 'fs';
let s = fs.readFileSync('s3_b.mjs','utf8');
const rep = (name, code) => { const i = s.indexOf(`def('${name}'`); const j = s.indexOf('\n});\n', i) + 5; s = s.slice(0, i) + code.trim() + '\n' + s.slice(j); };
rep('cooked_mushroom', `
def('cooked_mushroom', '#8a5a2b', null, g => {
  // a whole browned cap behind
  layer(g, '12345', t => { t.ellipse(16, 9, 5, 4, '@'); t.rect(10, 10, 12, 4, '.'); t.ellipse(16, 10, 5, 1.2, '@'); });
  put(g, t => { t.line(13, 9, 16, 6, '5'); t.line(16, 10, 19, 7, '5'); t.set(13, 7, '1'); }, true);
  // a big half, cut through: browned rim, pale cooked flesh, grill bars
  const cx = 9, cy = 13;
  layer(g, '23455', t => { for (let y = cy - 6; y <= cy; y++) { const ny = (y - cy - .5) / 6.6, w = 7.2 * Math.sqrt(Math.max(0, 1 - ny * ny)); t.rect(Math.round(cx - w), y, Math.round(w * 2) + 1, 1, '@'); } t.rect(cx - 3, cy + 1, 7, 7, '@'); t.rect(cx - 4, cy + 7, 9, 2, '@'); });
  put(g, t => { for (let y = cy - 4; y <= cy - 1; y++) { const ny = (y - cy + .5) / 4.6, w = 5.4 * Math.sqrt(Math.max(0, 1 - ny * ny)); t.rect(Math.round(cx - w), y, Math.round(w * 2) + 1, 1, 'p'); } t.rect(cx - 5, cy, 11, 1, 'W'); t.rect(cx - 1, cy + 1, 3, 6, 'p'); t.rect(cx - 2, cy + 7, 5, 1, 'p'); t.set(cx + 1, cy + 6, 'P'); t.set(cx + 1, cy + 3, 'P'); }, true);
  put(g, t => { for (const o of [-4, 0, 4]) t.line(cx + o - 2, cy + 4, cx + o + 2, cy - 4, 'W'); }, true);
  put(g, t => { t.line(19, 4, 20, 2, 'q'); t.set(19, 5, 'q'); t.line(4, 4, 5, 2, 'q'); t.set(4, 5, 'q'); t.set(18, 17, 'g'); t.set(19, 18, 'G'); t.set(16, 20, 'g'); });
});
`);
rep('button', `
def('button', '#e8dcc8', null, g => {
  const btn = (cx, cy, r) => {
    layer(g, 'xxqQQ', t => t.rect(cx - Math.round(r * .45), cy, Math.round(r * .9) + 1, Math.round(r * 1.2), '@'));
    layer(g, '12345', t => { t.ellipse(cx, cy, r, r * .85, '@'); t.rect(cx - r - 1, cy + 1, r * 2 + 3, r, '.'); t.ellipse(cx, cy + .6, r, r * .3, '@'); });
    put(g, t => { t.rect(cx - Math.round(r * .7), cy + 1, Math.round(r * 1.4) + 1, 1, 'W'); t.set(cx - Math.round(r * .5), cy - Math.round(r * .5), 'x'); }, true);
  };
  btn(8, 11, 6); btn(17, 15.5, 4);
  put(g, t => { t.rect(2, 21, 20, 1, 'G'); t.rect(3, 20, 4, 1, 'g'); t.set(13, 20, 'g'); t.set(20, 20, 'g'); });
});
`);
rep('emberfungus', `
def('emberfungus', '#e8602a', null, g => {
  layer(g, 'wWWkk', t => t.rect(2, 3, 6, 20, '@'));
  put(g, t => { t.rect(2, 2, 6, 1, 'C'); t.rect(3, 2, 4, 1, 'k'); t.line(3, 5, 3, 21, 'W'); t.line(6, 4, 6, 20, 'k'); t.set(4, 9, 'e'); t.set(4, 10, 'E'); t.set(5, 17, 'e'); t.set(4, 2, 'E'); t.set(5, 2, 'e'); });
  const shelf = (y, w, h) => {
    layer(g, '12345', t => { t.ellipse(7, y, w, h, '@'); t.rect(0, y - h - 1, 7, h * 2 + 3, '.'); t.rect(7, y + 1, 16, h + 2, '.'); t.rect(7, y + 1, w - 1, 1, '@'); });
    put(g, t => { t.ellipse(7, y, w - 1.6, h - 1.2, '2'); t.ellipse(7, y, w - 3.6, h - 2, '3'); t.ellipse(7, y, w - 5.6, h - 2.6, '2'); t.rect(0, y - h - 1, 7, h * 2 + 3, '.'); t.rect(7, y + 1, 16, h + 2, '.'); }, true);
    put(g, t => { t.rect(8, y + 1, w - 2, 1, 'X'); t.set(6 + w, y, 'z'); t.set(5 + w, y + 1, 'Z'); t.set(6 + w, y - 1, 'Z'); }, true);
  };
  shelf(8, 10, 4.4); shelf(15, 13, 5); shelf(21, 9, 3.4);
  put(g, t => { t.set(18, 2, 'z'); t.set(21, 5, 'Z'); t.set(14, 1, 'Z'); });
});
`);
rep('mushroom_skewer', `
def('mushroom_skewer', '#c8a070', null, g => {
  put(g, t => { t.line(2, 22, 21, 3, 'w'); t.line(3, 22, 22, 3, 'W'); t.set(21, 2, 'h'); t.set(1, 22, 'h'); });
  const cap = (cx, cy) => { layer(g, '12345', t => { t.ellipse(cx, cy, 3.8, 3.8, '@'); t.ellipse(cx + 3, cy + 3, 2.6, 2.6, '.'); }); put(g, t => { t.line(cx - 3, cy, cx, cy - 3, '5'); t.line(cx - 2, cy + 2, cx + 2, cy - 2, '5'); t.set(cx - 2, cy - 2, '1'); t.set(cx + 1, cy + 1, 'q'); t.set(cx + 2, cy, 'q'); t.set(cx, cy + 2, 'q'); }, true); };
  cap(6, 17); layer(g, 'rrRRR', t => t.rect(10, 12, 3, 3, '@')); cap(14, 9.5); layer(g, 'qqQQQ', t => t.rect(17, 6, 2, 2, '@'));
  put(g, t => { t.set(11, 12, 'r'); });
});
`);
fs.writeFileSync('s3_b.mjs', s);
