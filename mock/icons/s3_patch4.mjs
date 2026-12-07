import fs from 'fs';
let s = fs.readFileSync('s3_c.mjs','utf8');
const rep = (name, code) => { const i = s.indexOf(`def('${name}'`); const j = s.indexOf('\n});\n', i) + 5; s = s.slice(0, i) + code.trim() + '\n' + s.slice(j); };
const TEAR = "s => Math.sqrt(Math.sin(Math.PI * Math.pow(s, .7)))";
rep('seed', `
def('seed', '#4c9a3a', null, g => {
  const sd = (a, b, w) => { layer(g, '12345', t => lens(t, a, b, w, '@', ${TEAR})); put(g, t => t.line(a[0] + (b[0] - a[0]) * .15, a[1] + (b[1] - a[1]) * .15, a[0] + (b[0] - a[0]) * .75, a[1] + (b[1] - a[1]) * .75, '4'), true); const m = [a[0] + (b[0] - a[0]) * .3 - 1, a[1] + (b[1] - a[1]) * .3 - 1]; put(g, t => t.set(m[0], m[1], '1'), true); };
  sd([4, 21], [10, 13], 3.2); sd([20, 21], [14, 13], 3.2); sd([12, 14], [12, 4], 3.4);
  put(g, t => { t.line(12, 4, 13, 1, 'g'); t.set(14, 1, 'g'); t.set(15, 0, 'G'); t.set(11, 2, 'G'); t.set(10, 1, 'g'); });
});
`);
rep('seed_pip', `
def('seed_pip', '#c8302a', null, g => {
  for (const [a, b] of [[[6, 9], [3, 3]], [[16, 8], [21, 4]], [[8, 19], [3, 22]], [[15, 18], [20, 21]], [[12, 14], [12, 9]]]) {
    layer(g, '12345', t => lens(t, a, b, 3, '@', ${TEAR}));
    put(g, t => { t.set(a[0] + (b[0] - a[0]) * .1 - 1, a[1] + (b[1] - a[1]) * .1 - 1, '1'); t.set(a[0] + (b[0] - a[0]) * .1, a[1] + (b[1] - a[1]) * .1 - 1, '2'); }, true);
  }
});
`);
rep('spores', `
def('spores', '#b8864a', null, g => {
  layer(g, 'xqqQQ', t => { t.rect(5, 13, 3, 8, '@'); t.rect(4, 20, 5, 2, '@'); });
  layer(g, '12345', t => { t.ellipse(7, 12, 6, 5, '@'); t.rect(0, 13, 14, 6, '.'); });
  put(g, t => { t.rect(2, 13, 11, 1, '5'); t.set(4, 9, '1'); t.set(5, 8, '1'); t.set(6, 8, '1'); });
  for (const [x, y, r] of [[13, 12, 1.4], [16, 9, 1.6], [15, 15, 1.2], [19, 12, 1.4], [19, 6, 1.4], [21, 16, 1.2], [17, 18, 1.4], [21, 9, 1], [14, 5, 1.1], [12, 16, .9]]) layer(g, '12345', t => t.ellipse(x, y, r, r, '@'));
});
`);
rep('ember_seed', `
def('ember_seed', '#ff8a3a', null, g => {
  layer(g, '23455', t => lens(t, [12, 22], [12, 6], 5.4, '@', ${TEAR}));
  put(g, t => { t.line(12, 9, 10, 13, 'z'); t.line(10, 13, 13, 16, 'z'); t.line(13, 16, 11, 20, 'Z'); t.set(11, 9, 'e'); t.set(9, 13, 'e'); t.set(14, 16, 'e'); t.set(8, 15, '1'); t.set(8, 14, '1'); t.set(9, 13, '1'); }, true);
  put(g, t => { t.poly([[10, 7], [12, 1], [14, 7]], 'Z'); t.poly([[11, 7], [12, 3], [13, 7]], 'z'); t.set(16, 3, 'X'); t.set(8, 4, 'Z'); });
});
`);
s = s.replace("for (const [x, y, w] of [[13, 6, 2], [9, 11, 3], [16, 12, 2], [12, 16, 3], [7, 17, 1], [17, 18, 2], [14, 9, 1]]) { t.rect(x, y, w, 1, 'w'); t.rect(x + 1, y + 1, w, 1, 'R'); }",
  "for (const [x, y, r] of [[13, 6, 1.2], [9, 11, 1.6], [16, 12, 1.3], [12, 16, 1.7], [7, 17, .9], [17, 18, 1.2], [14, 9, .8], [6, 13, .8], [10, 19, .8]]) { t.ellipse(x, y, r, r * .8, 'w'); t.set(x + 1, y + 1, 'W'); }");
rep('yarn', `
def('yarn', '#e8e0d0', null, g => {
  put(g, t => { t.line(4, 3, 18, 19, 'h'); t.line(5, 3, 19, 19, 'w'); t.ellipse(3.6, 2.6, 1.2, 1.2, 'r'); });
  layer(g, '12345', t => t.ellipse(11, 13, 8, 8, '@'));
  put(g, t => {
    for (const k of [-5, -2, 1, 4]) tube(t, qb([3 + Math.max(0, k), 13 + k], [11 - k, 13 - k * .3 + 4], [19 + Math.min(0, k), 13 - k]), .5, '4');
    for (const k of [-4, -1]) tube(t, qb([6, 6 - k], [9 - k, 11], [8 - k, 20]), .5, '2');
  }, true);
  put(g, t => { t.line(17, 3, 20, 7, 'w'); t.set(16, 2, 'r'); t.set(17, 2, 'r'); t.set(16, 3, 'R'); });
  put(g, t => { tube(t, qb([17, 19], [22, 19], [20, 23]), .5, '3', 0, .85); });
});
`);
fs.writeFileSync('s3_c.mjs', s);
