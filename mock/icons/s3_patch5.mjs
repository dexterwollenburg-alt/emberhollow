import fs from 'fs';
const R = (file, name, code) => { let s = fs.readFileSync(file, 'utf8'); const i = s.indexOf(`def('${name}'`); const j = s.indexOf('\n});\n', i) + 5; s = s.slice(0, i) + code.trim() + '\n' + s.slice(j); fs.writeFileSync(file, s); };
R('s3_a.mjs', 'bones', `
def('bones', '#ece2c6', null, g => {
  layer(g, '12345', t => bone(t, [4, 20], [19, 20], 1, 1.6));
  layer(g, '12345', t => bone(t, [19.5, 3.5], [4.5, 17.5], 1.3, 2.3));
  layer(g, '12345', t => bone(t, [4.5, 3.5], [19.5, 17.5], 1.3, 2.3));
  put(g, t => { t.set(3, 2, '1'); t.set(2, 4, '1'); t.set(17, 3, '1'); t.set(18, 2, '1'); t.line(8, 8, 10, 10, '2'); }, true);
});
`);
let s = fs.readFileSync('s3_b.mjs', 'utf8');
if (!s.includes('const mush =')) s = s.replace("// ---- mushrooms ----", `// ---- mushrooms ----
// the classic mushroom: a round dome cap with a slight lip, dark gills under it, a clean slightly flared stem
const mush = (g, stem = 'xxqQQ', o = {}) => {
  const cx = o.cx ?? 12, top = o.top ?? 2, bot = o.bot ?? 12, rx = o.rx ?? 9.6;
  layer(g, stem, t => { t.rect(cx - 3, bot, 7, 8, '@'); t.ellipse(cx, bot + 8, 3.8, 1.6, '@'); t.set(cx - 4, bot + 7, '@'); t.set(cx + 4, bot + 7, '@'); });
  put(g, t => { t.rect(cx - 2, bot + 1, 1, 6, stem[0]); t.rect(cx + 2, bot + 2, 1, 6, stem[3]); }, true);
  layer(g, '12345', t => { for (let y = top; y <= bot; y++) { const ny = (y - bot - .5) / (bot - top + 1), w = rx * Math.sqrt(Math.max(0, 1 - ny * ny)); t.rect(Math.round(cx - w), y, Math.round(w * 2) + 1, 1, '@'); } });
  put(g, t => { t.rect(cx - Math.round(rx) + 2, bot, Math.round(rx) * 2 - 3, 1, '5'); t.set(cx - Math.round(rx) + 1, bot, '4'); t.set(cx + Math.round(rx) - 1, bot, '4');
    t.rect(cx - 5, top + 2, 2, 1, '1'); t.rect(cx - 6, top + 3, 1, 2, '1'); t.set(cx - 3, top + 1, '1'); t.set(cx - 2, top + 1, '2'); }, true);
};`);
fs.writeFileSync('s3_b.mjs', s);
R('s3_b.mjs', 'shroom', `
def('shroom', '#b8864a', null, g => { mush(g); });
`);
R('s3_b.mjs', 'cooked_mushroom', `
def('cooked_mushroom', '#6a3e1c', null, g => { mush(g, 'lllLL'); put(g, t => { t.set(10, 7, '4'); t.set(11, 7, '4'); t.set(15, 6, '4'); t.set(16, 6, '4'); t.set(13, 9, '4'); t.set(14, 9, '4'); }, true); });
`);
R('s3_b.mjs', 'button', `
def('button', '#e8dcc8', null, g => { mush(g, 'xxqQQ', { top: 4, bot: 13, rx: 8.4 }); put(g, t => { t.rect(6, 13, 12, 1, 'w'); t.set(5, 13, '4'); t.set(18, 13, '4'); }, true); });
`);
R('s3_b.mjs', 'inkcap', `
def('inkcap', '#3e3e4c', null, g => {
  layer(g, 'xqqQQ', t => { t.rect(10, 14, 4, 8, '@'); t.ellipse(12, 21.4, 3, 1.2, '@'); });
  layer(g, '22345', t => { for (let y = 1; y <= 15; y++) { const s = (y - 1) / 14, w = 5.2 * Math.sqrt(Math.min(1, s * 2.2)) * (1 - .08 * s); t.rect(Math.round(12 - w), y, Math.round(w * 2) + 1, 1, '@'); } });
  put(g, t => { for (const [x, y, w] of [[11, 3, 2], [9, 6, 2], [13, 6, 1], [11, 9, 2], [8, 10, 1], [15, 10, 1], [10, 13, 1], [14, 13, 1]]) { t.rect(x, y, w, 1, 'x'); t.rect(x, y + 1, w, 1, 'q'); } t.set(9, 4, '1'); t.set(8, 7, '1'); }, true);
  put(g, t => { t.rect(7, 16, 1, 2, 'k'); t.set(10, 16, 'k'); t.rect(16, 16, 1, 3, 'k'); t.rect(13, 16, 1, 1, 'k'); });
});
`);
R('s3_b.mjs', 'emberfungus', `
def('emberfungus', '#e8602a', null, g => {
  mush(g, 'qQQWW');
  put(g, t => { t.rect(4, 12, 17, 1, 'Z'); t.rect(5, 12, 15, 1, 'X'); t.set(3, 12, 'z'); t.set(21, 12, 'z'); t.set(3, 11, 'Z'); t.set(21, 11, 'Z');
    for (const [x, y] of [[9, 4], [14, 5], [6, 8], [11, 8], [17, 8], [14, 10], [8, 11]]) { t.set(x, y, 'z'); } t.set(12, 16, 'e'); t.set(11, 18, 'E'); }, false);
  put(g, t => { t.set(19, 2, 'z'); t.set(21, 5, 'Z'); t.set(4, 3, 'Z'); });
});
def('burnt_mushroom', '#2c2622', null, g => {
  mush(g, 'CCCkk');
  put(g, t => { t.line(8, 6, 11, 9, 'k'); t.line(14, 4, 15, 8, 'k'); t.line(16, 9, 19, 10, 'k'); t.set(12, 15, 'k'); t.set(11, 18, 'C'); t.set(6, 10, 'E'); t.set(13, 6, 'E'); }, true);
  put(g, t => { t.set(18, 1, 'C'); t.set(19, 0, 'c'); t.set(6, 1, 'C'); });
});
`);
R('s3_b.mjs', 'bloodthistle', `
def('bloodthistle', '#b8304a', null, g => {
  layer(g, 'gGGGG', t => t.rect(11, 14, 2, 9, '@'));
  // two long prickly leaves rising from the stem, each lobe ending in a spine, pale midrib
  const leaf = (a, b) => {
    layer(g, 'gGGGG', t => { lens(t, a, b, 2.6, '@'); const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), px = -dy / L, py = dx / L;
      for (const s of [.25, .5, .75]) for (const k of [1, -1]) { const w = 2.6 * Math.sin(Math.PI * s) + 1.4; t.set(a[0] + dx * s + px * w * k + dx / L, a[1] + dy * s + py * w * k + dy / L, '@'); } });
    put(g, t => t.line(a[0] + (b[0] - a[0]) * .1, a[1] + (b[1] - a[1]) * .1, a[0] + (b[0] - a[0]) * .85, a[1] + (b[1] - a[1]) * .85, 'g'), true);
  };
  leaf([11, 21], [2, 14]); leaf([13, 20], [22, 13]);
  // the crimson tuft
  layer(g, '12345', t => { t.poly([[7.5, 8], [5, 2], [7, 1], [9.5, 0.5], [12, 0], [14.5, 0.5], [17, 1], [19, 2], [16.5, 8]], '@'); });
  put(g, t => { for (let x = 7; x <= 17; x += 2) t.line(12, 8, x, 1, x % 4 === 1 ? '2' : '4'); t.set(9, 2, '1'); t.set(13, 1, '1'); }, true);
  // the round bulb of spiny green bracts, spines sticking out
  layer(g, 'ggGGG', t => { t.ellipse(12, 11, 4.4, 3.4, '@'); t.poly([[9, 13], [15, 13], [12, 15]], '@'); });
  put(g, t => { for (const [x, y] of [[9, 10], [12, 9], [15, 10], [10, 12], [13, 12], [11, 14]]) { t.set(x, y, 'G'); t.set(x + 1, y, 'G'); t.set(x, y - 1, 'x'); } }, true);
  put(g, t => { for (const [x, y] of [[6, 10], [7, 12], [18, 10], [17, 12], [8, 14], [16, 14]]) t.set(x, y, 'g'); t.set(5, 9, 'G'); t.set(19, 9, 'G'); t.set(2, 14, 'r'); t.set(2, 15, 'R'); });
});
`);
