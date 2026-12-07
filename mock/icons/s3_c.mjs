import { def, layer, put, clipLayer, shade, lin, qb, tube, lens, eggMask } from './s3_lib.mjs';

// ---- seeds ----
// seed: three plump teardrop seeds with a seam, the top one splitting with a green sprout
def('seed', '#4c9a3a', null, g => {
  const sd = (a, b, w) => { layer(g, '12345', t => lens(t, a, b, w, '@', s => Math.sqrt(Math.sin(Math.PI * Math.pow(s, .7))))); put(g, t => t.line(a[0] + (b[0] - a[0]) * .15, a[1] + (b[1] - a[1]) * .15, a[0] + (b[0] - a[0]) * .75, a[1] + (b[1] - a[1]) * .75, '4'), true); const m = [a[0] + (b[0] - a[0]) * .3 - 1, a[1] + (b[1] - a[1]) * .3 - 1]; put(g, t => t.set(m[0], m[1], '1'), true); };
  sd([4, 21], [10, 13], 3.2); sd([20, 21], [14, 13], 3.2); sd([12, 14], [12, 4], 3.4);
  put(g, t => { t.line(12, 4, 13, 1, 'g'); t.set(14, 1, 'g'); t.set(15, 0, 'G'); t.set(11, 2, 'G'); t.set(10, 1, 'g'); });
});

// pips: five glossy pips set in a star, the way they sit in an apple's core
def('seed_pip', '#c8302a', null, g => {
  for (const [a, b] of [[[8, 12], [3, 2]], [[16, 11], [21, 2]], [[12, 22], [12, 12]]]) {
    layer(g, '12345', t => lens(t, a, b, 4, '@', s => Math.sqrt(Math.sin(Math.PI * Math.pow(s, .7)))));
    put(g, t => { t.set(a[0] + (b[0] - a[0]) * .1 - 1, a[1] + (b[1] - a[1]) * .1 - 1, '1'); t.set(a[0] + (b[0] - a[0]) * .1, a[1] + (b[1] - a[1]) * .1 - 1, '2'); }, true);
  }
});

// grain: a little scatter of oval kernels, each with its crease
def('seed_grain', '#d8b860', null, g => {
  for (const [x, y, d] of [[7, 7, 1], [15, 6, -1], [11, 12, 1], [5, 16, -1], [17, 14, 1], [12, 19, -1]]) {
    layer(g, '12345', t => lens(t, [x - 3 * d, y - 2], [x + 3 * d, y + 2], 2.4, '@', s => Math.sqrt(Math.sin(Math.PI * s))));
    put(g, t => t.line(x - 1.5 * d, y - 1, x + 1.5 * d, y + 1, '4'), true);
    put(g, t => t.set(x - 2 * d + (d < 0 ? 0 : 0), y - 2, '1'), true);
  }
});

// spores: a little cap tipped over, puffing a cloud of spores
def('spores', '#b8864a', null, g => {
  layer(g, 'xqqQQ', t => { t.rect(5, 13, 3, 8, '@'); t.rect(4, 20, 5, 2, '@'); });
  layer(g, '12345', t => { t.ellipse(7, 12, 6, 5, '@'); t.rect(0, 13, 14, 6, '.'); });
  put(g, t => { t.rect(2, 13, 11, 1, '5'); t.set(4, 9, '1'); t.set(5, 8, '1'); t.set(6, 8, '1'); });
  for (const [x, y, r] of [[13, 12, 1.4], [16, 9, 1.6], [15, 15, 1.2], [19, 12, 1.4], [19, 6, 1.4], [21, 16, 1.2], [17, 18, 1.4], [21, 9, 1], [14, 5, 1.1], [12, 16, .9]]) layer(g, '12345', t => t.ellipse(x, y, r, r, '@'));
});

// ember seed: one fat seed cracked with glowing lines, a little flame flickering from the crack
def('ember_seed', '#ff8a3a', null, g => {
  layer(g, '23455', t => lens(t, [12, 22], [12, 6], 5.4, '@', s => Math.sqrt(Math.sin(Math.PI * Math.pow(s, .7)))));
  put(g, t => { t.line(12, 9, 10, 13, 'z'); t.line(10, 13, 13, 16, 'z'); t.line(13, 16, 11, 20, 'Z'); t.set(11, 9, 'e'); t.set(9, 13, 'e'); t.set(14, 16, 'e'); t.set(8, 15, '1'); t.set(8, 14, '1'); t.set(9, 13, '1'); }, true);
  put(g, t => { t.poly([[10, 7], [12, 1], [14, 7]], 'Z'); t.poly([[11, 7], [12, 3], [13, 7]], 'z'); t.set(16, 3, 'X'); t.set(8, 4, 'Z'); });
});

// ---- eggs ----
// egg: a plain hen's egg sitting on a few straws
def('egg', '#e8d8b8', null, g => {
  put(g, t => { t.line(3, 20, 20, 19, 't'); t.line(4, 21, 21, 21, 'T'); t.line(2, 18, 8, 21, 't'); t.line(15, 21, 21, 17, 't'); });
  layer(g, '12345', t => eggMask(t, 12, 12, 6.6, 8.4));
  put(g, t => { t.rect(8, 7, 2, 3, '1'); t.set(9, 6, '1'); t.set(10, 5, 'x'); t.set(8, 10, '2'); }, true);
});

// magpie eggs: a pair of small blue-green eggs, heavily freckled
def('magpie_egg', '#a8c8d8', null, g => {
  const e = (cx, cy) => { layer(g, '12345', t => eggMask(t, cx, cy, 4.6, 6)); put(g, t => { for (const [dx, dy] of [[-2, -3], [1, -2], [-1, 0], [2, 1], [-2, 2], [0, 3], [3, -1], [1, 4]]) t.set(cx + dx, cy + dy, (dx + dy) % 2 ? 'W' : 'k'); t.set(cx - 2, cy - 1, '1'); t.set(cx - 2, cy - 2, '1'); }, true); };
  e(8, 9); e(15.5, 14.5);
});

// sea eagle egg: a big rough egg blotched rusty brown, a tuft of white down stuck to it
def('eagle_egg', '#e8e0c8', null, g => {
  layer(g, '12345', t => eggMask(t, 12, 12.4, 8, 9.8));
  put(g, t => { for (const [x, y, r] of [[13, 6, 1.2], [9, 11, 1.6], [16, 12, 1.3], [12, 16, 1.7], [7, 17, .9], [17, 18, 1.2], [14, 9, .8], [6, 13, .8], [10, 19, .8]]) { t.ellipse(x, y, r, r * .8, 'w'); t.set(x + 1, y + 1, 'W'); } }, true);
  put(g, t => { t.rect(7, 6, 2, 3, '1'); t.set(8, 5, 'x'); }, true);
  put(g, t => { t.line(19, 4, 21, 2, 'x'); t.set(19, 3, 'x'); t.set(20, 4, 'q'); t.set(21, 3, 'q'); t.set(18, 5, 'Q'); });
});

// ember drake egg: a scaly egg with glowing cracks and a curl of smoke
def('drake_egg', '#c84a20', null, g => {
  layer(g, '12345', t => eggMask(t, 12, 12.6, 7.2, 9.2));
  put(g, t => { for (let y = 6; y <= 20; y += 3) for (let x = 5 + ((y / 3) % 2) * 1.5; x <= 19; x += 3) { t.set(x, y, '4'); t.set(x + 1, y, '4'); t.set(x - 1, y - 1, '2'); } }, true);
  put(g, t => { t.line(12, 5, 14, 9, 'z'); t.line(14, 9, 11, 12, 'z'); t.line(11, 12, 14, 15, 'Z'); t.line(14, 15, 16, 14, 'Z'); t.set(13, 6, 'e'); t.set(15, 9, 'e'); t.set(10, 12, 'e'); t.set(15, 15, 'e'); t.set(7, 7, '1'); t.set(8, 6, '1'); }, true);
  put(g, t => { t.set(16, 2, 'c'); t.set(17, 1, 'C'); t.set(15, 3, 'C'); t.set(18, 2, 'c'); });
});

// fried egg: a frilly white, crisp brown lace at the edge, a round shining yolk
def('fried_egg', '#f8e060', null, g => {
  layer(g, 'hhlLL', t => { t.ellipse(12, 12.6, 10, 8.6, '@'); t.ellipse(6, 16, 4, 4, '@'); t.ellipse(18, 8, 4, 4, '@'); });
  layer(g, 'xxqQQ', t => { t.ellipse(12, 12.2, 9, 7.6, '@'); t.ellipse(6.4, 15.6, 3, 3, '@'); t.ellipse(17.6, 8.4, 3, 3, '@'); });
  put(g, t => { t.set(4, 8, 'l'); t.set(20, 17, 'l'); t.set(15, 19, 'h'); }, true);
  layer(g, '12345', t => t.ellipse(11, 11, 4, 3.6, '@'));
  put(g, t => { t.set(9, 9, 'x'); t.set(10, 9, '1'); t.set(9, 10, '1'); t.set(17, 15, 'k'); t.set(15, 6, 'k'); }, false);
});

// ---- yarn ----
// wool: a fluffy fleece tuft with crimped curls and a wisp pulled out
def('wool', '#f4f0e6', null, g => {
  layer(g, '12345', t => { for (const [x, y, r] of [[8, 9, 4.4], [14, 7, 4.6], [17, 13, 4.2], [11, 15, 5], [5, 15, 3.6], [15, 18, 3.4]]) t.ellipse(x, y, r, r, '@'); });
  put(g, t => { for (const [x, y] of [[7, 8], [13, 6], [16, 12], [10, 14], [5, 15], [14, 18], [12, 10]]) { t.set(x, y, '4'); t.set(x + 1, y + 1, '4'); t.set(x + 2, y, '4'); t.set(x, y - 1, '2'); } }, true);
  put(g, t => { t.line(20, 18, 22, 21, '3'); t.set(21, 21, '4'); });
});

// ball of yarn: a wound ball with crossing strands, a loose end trailing, two knitting needles stuck through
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

// linen thread: a wooden spool wound with pale thread, a strand running off to a steel needle
def('linen_thread', '#d8d0b0', null, g => {
  layer(g, 'hhwWW', t => { t.ellipse(10, 4.6, 6, 2.2, '@'); });
  layer(g, '12345', t => t.rect(5, 6, 10, 12, '@'));
  put(g, t => { for (let y = 7; y <= 16; y += 2) t.line(5, y, 14, y + 1, '4'); t.rect(6, 6, 1, 12, '1'); }, true);
  layer(g, 'hhwWW', t => { t.ellipse(10, 19, 6, 2.2, '@'); });
  put(g, t => { t.ellipse(10, 4.4, 1.6, .8, 'k'); t.set(10, 4, 'W'); });
  put(g, t => { tube(t, qb([15, 12], [20, 13], [18, 17]), .5, '3'); t.line(17, 18, 21, 22, 'i'); t.line(16, 17, 17, 18, 's'); t.set(16, 16, 'I'); t.set(22, 22, 'I'); });
});

// wick: a coil of braided cotton cord, its free end standing up, charred, with a tiny flame
def('wick', '#f0ead8', null, g => {
  layer(g, '12345', t => { t.ellipse(11, 15, 8.6, 5.6, '@'); t.ellipse(11, 14.6, 4.6, 2.2, '.'); });
  put(g, t => { t.ellipse(11, 15, 6.6, 3.8, (x, y, nx, ny) => Math.abs(nx * nx + ny * ny - 1) < .2 ? '4' : '.'); for (let x = 3; x <= 20; x += 2) { t.set(x, 15 + Math.round(Math.sin(x) * 0), '.'); } }, true);
  put(g, t => { for (let a = 0; a < 6.28; a += .5) { const x = 11 + Math.cos(a) * 7.6, y = 15 + Math.sin(a) * 4.8; t.set(x, y, (Math.round(a * 2) % 2) ? '2' : '4'); } }, true);
  layer(g, '12345', t => { t.rect(15, 6, 2, 9, '@'); });
  put(g, t => { for (let y = 7; y <= 14; y += 2) { t.set(15, y, '4'); t.set(16, y + 1, '4'); } t.rect(15, 5, 2, 2, 'C'); t.set(15, 5, 'k'); });
  put(g, t => { t.poly([[14, 5], [16, 0], [18, 5]], 'Z'); t.poly([[15, 5], [16, 2], [17, 5]], 'z'); });
});
