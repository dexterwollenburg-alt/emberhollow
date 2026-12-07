import fs from 'fs';
let s = fs.readFileSync('s3_a.mjs','utf8');
const rep = (name, code) => { const i = s.indexOf(`def('${name}'`); const j = s.indexOf('\n});\n', i) + 5; s = s.slice(0, i) + code.trim() + '\n' + s.slice(j); };
rep('fox_fur', `
def('fox_fur', '#c8602a', '#f0c8a0', g => {
  const tail = qb([14, 15], [22, 14], [19.5, 21]);
  layer(g, '12345', t => tube(t, tail, s => 2.2 + 1.2 * Math.sin(Math.PI * s * .8), '@', 0, .96));
  put(g, t => tube(t, tail, s => 2.2 + 1.2 * Math.sin(Math.PI * s * .8), '6', .74, .96), true);
  put(g, t => { t.set(18, 21, '7'); t.set(20, 21, '7'); t.set(21, 20, '7'); }, true);
  layer(g, '12345', t => {
    lens(t, [4, 4], [17, 17], 4.6, '@', s => Math.pow(Math.sin(Math.PI * s), .5));
    for (const [cx, cy, dx, dy] of [[8, 9, -4, 3], [9, 8, 3, -4], [14, 15, -3, 3.5], [15, 14, 3.5, -3]]) lens(t, [cx, cy], [cx + dx, cy + dy], 1.4, '@', s => s < .7 ? 1 : (1 - s) / .3 + .3);
  });
  put(g, t => { t.set(4, 12, '9'); t.set(3, 12, '9'); t.set(12, 4, '9'); t.set(12, 3, '9'); t.set(11, 19, '9'); t.set(11, 18, '9'); t.set(19, 11, '9'); t.set(18, 10, '9'); }, true);
  put(g, t => { for (const [x, y] of [[10, 10], [12, 12], [13, 10], [10, 13], [14, 13], [8, 11], [11, 8]]) { t.set(x, y, '4'); t.set(x + 1, y + 1, '4'); } t.line(7, 7, 15, 15, '2'); }, true);
  layer(g, '12345', t => {
    t.ellipse(6, 6, 3, 3, '@'); t.poly([[4.5, 4.5], [1.5, 1.5], [6, 3.2], [3.2, 6]], '@');
    t.poly([[6.5, 3.5], [10.5, 1.2], [9, 5.5]], '@'); t.poly([[3.5, 6.5], [1.2, 10.5], [5.5, 9]], '@');
  });
  put(g, t => { t.set(9, 2, '9'); t.set(10, 2, '9'); t.set(2, 9, '9'); t.set(2, 10, '9'); t.set(1, 1, 'k'); t.set(2, 2, 'k'); t.set(5, 4, 'k'); t.set(4, 5, 'k'); t.set(3, 4, '6'); t.set(4, 3, '6'); t.set(7, 8, '6'); t.set(8, 7, '6'); t.set(8, 8, '6'); }, true);
});
`);
rep('silk', `
def('silk', '#efe2f8', null, g => {
  layer(g, '12345', t => { t.ellipse(17, 5.5, 4.2, 3.6, '@'); });
  put(g, t => t.ellipse(17.3, 5.6, 2, 1.4, '.'));
  const a = [4, 19], b = [15, 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  layer(g, '12345', t => tube(t, lin(a, b), 3.1, '@'));
  put(g, t => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const px = x - a[0], py = y - a[1], s = px * ux + py * uy, d = -px * uy + py * ux; const k = ((Math.floor((s + d * 1.1) / 2.6) % 2) + 2) % 2; if (k && s > -1 && s < L + 1) t.set(x, y, d < -1 ? '2' : d > 1.2 ? '4' : '3'); } }, true);
  put(g, t => { t.line(6, 15, 9, 12, '1'); t.line(11, 10, 13, 8, '1'); }, true);
  layer(g, '12345', t => { t.poly([[1, 20], [3, 23], [7, 22.6], [6, 19], [3, 18]], '@'); });
  put(g, t => { t.line(2, 22, 4, 20, '4'); t.line(5, 22, 6, 20, '4'); t.line(3, 18, 6, 21, 'v'); t.line(4, 17, 7, 20, 'V'); });
});
`);
fs.writeFileSync('s3_a.mjs', s);
