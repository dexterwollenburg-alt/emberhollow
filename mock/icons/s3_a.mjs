import { def, layer, put, clipLayer, shade, lin, qb, tube, lens, eggMask } from './s3_lib.mjs';

// cowhide: a flat stretched hide, legs and neck flaps, a tail, dark patches
def('hide', '#e9e4da', '#3a3530', g => {
  layer(g, '12345', t => {
    t.ellipse(12, 12, 7.6, 6.6, '@');
    [[5, 5.5], [19, 5.5], [5, 18.5], [19, 18.5]].forEach(([x, y]) => t.ellipse(x, y, 2.7, 2.3, '@'));
    t.ellipse(12, 4.6, 3.2, 2.2, '@'); t.rect(12, 19, 1, 3, '@'); t.set(13, 22, '@');
  });
  clipLayer(g, '66789', t => { t.ellipse(8.6, 9.6, 3.4, 2.4, '@'); t.ellipse(16, 15.2, 2.8, 2.2, '@'); t.ellipse(16.4, 7.6, 1.8, 1.4, '@'); t.ellipse(6.4, 16.4, 1.7, 1.3, '@'); t.ellipse(18.6, 4.8, 1.2, 1.2, '@'); });
  put(g, t => { t.set(12, 22, '8'); t.set(13, 22, '9'); t.set(12, 21, '7'); });
  // little peg holes on the flaps where it was stretched
  put(g, t => { [[4, 5], [19, 5], [4, 19], [19, 19]].forEach(([x, y]) => t.set(x, y, 'W')); });
});

// leather: a tanned roll tied with cord, a tongue of it unrolled with a stitched edge
def('leather', '#a8703c', null, g => {
  layer(g, '12345', t => t.poly([[4, 12], [17, 12], [21, 20], [7, 20]], '@'), true);
  for (let x = 8; x <= 19; x += 2) g.set(x, 18, '2');
  // the roll: a cylinder across the top
  for (let x = 2; x <= 16; x++) { const col = ['2', '1', '2', '3', '3', '4', '5']; for (let y = 6; y <= 12; y++) g.set(x, y, col[y - 6]); }
  g.set(2, 6, '.'); g.set(2, 12, '.');
  // the rolled end, a spiral
  g.ellipse(17, 9, 2.8, 3.6, '3');
  g.ellipse(17, 9, 1.9, 2.6, '4');
  put(g, t => { t.set(17, 8, '2'); t.set(18, 8, '2'); t.set(18, 9, '3'); t.set(17, 10, '3'); t.set(16, 9, '5'); t.set(17, 9, '5'); t.set(19, 7, '2'); t.set(19, 11, '4'); t.set(16, 6, '2'); t.set(18, 6, '2'); });
  // cord
  for (let y = 5; y <= 13; y++) { g.set(8, y, 't'); g.set(9, y, 'T'); }
  put(g, t => { t.set(8, 14, 't'); t.set(7, 15, 't'); t.set(7, 16, 'T'); t.set(9, 14, 'T'); t.set(10, 15, 't'); t.set(10, 16, 'T'); });
});

// fox fur: a whole pelt, pointed ears and snout, a big bushy tail with a white tip, white chest
def('fox_fur', '#c8602a', '#f0c8a0', g => {
  const tail = qb([14, 15], [22, 14], [19.5, 21]);
  layer(g, '12345', t => tube(t, tail, s => 2.2 + 1.2 * Math.sin(Math.PI * s * .8), '@', 0, .96));
  put(g, t => tube(t, tail, s => 2.2 + 1.2 * Math.sin(Math.PI * s * .8), '6', .74, .96), true);
  put(g, t => { t.set(18, 21, '7'); t.set(20, 21, '7'); t.set(21, 20, '7'); }, true);
  layer(g, '12345', t => {
    lens(t, [4, 4], [17, 17], 4.6, '@', s => Math.pow(Math.sin(Math.PI * s), .5));
    for (const [cx, cy, dx, dy] of [[8, 9, -4, 3], [9, 8, 3, -4], [14, 15, -3, 3.5], [15, 14, 3.5, -3]]) lens(t, [cx, cy], [cx + dx * 1.75, cy + dy * 1.75], 1.5, '@', s => s < .75 ? 1 : .5);
  });
  put(g, t => { t.set(4, 12, '9'); t.set(3, 12, '9'); t.set(12, 4, '9'); t.set(12, 3, '9'); t.set(11, 19, '9'); t.set(11, 18, '9'); t.set(19, 11, '9'); t.set(18, 10, '9'); }, true);
  put(g, t => { for (const [x, y] of [[10, 10], [12, 12], [13, 10], [10, 13], [14, 13], [8, 11], [11, 8]]) { t.set(x, y, '4'); t.set(x + 1, y + 1, '4'); }  }, true);
  layer(g, '12345', t => {
    t.ellipse(6, 6, 3, 3, '@'); t.poly([[4.5, 4.5], [1.5, 1.5], [6, 3.2], [3.2, 6]], '@');
    t.poly([[6.5, 3.5], [10.5, 1.2], [9, 5.5]], '@'); t.poly([[3.5, 6.5], [1.2, 10.5], [5.5, 9]], '@');
  });
  put(g, t => { t.set(9, 2, '9'); t.set(10, 2, '9'); t.set(2, 9, '9'); t.set(2, 10, '9'); t.set(1, 1, 'k'); t.set(2, 2, 'k'); t.set(5, 4, 'k'); t.set(4, 5, 'k'); t.set(3, 4, '6'); t.set(4, 3, '6'); t.set(7, 8, '6'); t.set(8, 7, '6'); t.set(8, 8, '6'); }, true);
});

// badger fur: a rug pelt, grizzled grey with ragged furry edges, striped white-and-black head at the top
def('badger_fur', '#5a5a5a', '#e8e8e8', g => {
  layer(g, '12345', t => {
    t.ellipse(12, 14, 6.4, 6.4, '@');
    [[5.5, 10], [18.5, 10], [6, 19.5], [18, 19.5]].forEach(([x, y]) => t.ellipse(x, y, 2.2, 1.8, '@'));
    t.poly([[11, 19], [13, 19], [12.5, 22.4]], '@');
    // furry tufts round the edge
    for (const [x, y] of [[6, 13], [5, 15], [7, 18], [17, 13], [18, 15], [16, 18], [9, 20], [15, 20], [3, 9], [20, 9], [4, 21], [20, 21]]) t.set(x, y, '@');
  });
  put(g, t => { for (const [x, y] of [[9, 12], [12, 11], [15, 12], [10, 15], [14, 15], [12, 17], [8, 16], [16, 16]]) { t.set(x, y, '2'); t.set(x, y + 1, '4'); } }, true);
  put(g, t => { for (let y = 10; y <= 18; y++) t.set(12, y, y % 2 ? '1' : '2'); }, true);
  layer(g, '66789', t => { t.ellipse(12, 5.4, 3.8, 3.6, '@'); t.ellipse(8.6, 3, 1.2, 1.2, '@'); t.ellipse(15.4, 3, 1.2, 1.2, '@'); });
  put(g, t => { for (let y = 2; y <= 8; y++) { t.set(10, y, '9'); t.set(14, y, '9'); } t.set(9, 5, '9'); t.set(15, 5, '9'); t.set(9, 6, '9'); t.set(15, 6, '9'); t.set(10, 6, 'k'); t.set(14, 6, 'k'); t.set(12, 9, 'k'); t.set(11, 8, '8'); t.set(13, 8, '8'); }, true);
});

// fang: a big curved canine with a dark root, strung on a leather cord as a charm
def('fang', '#f0e6c8', null, g => {
  put(g, t => { t.line(5, 4, 9, 1, 'L'); t.line(9, 1, 14, 3, 'L'); t.set(4, 5, 'l'); t.set(3, 6, 'L'); t.set(15, 4, 'l'); t.set(16, 5, 'L'); });
  layer(g, '12345', t => tube(t, qb([10, 6], [9, 16], [18, 21]), s => 4.4 * (1 - s) + .3, '@'));
  put(g, t => { for (let x = 5; x <= 14; x++) for (let y = 3; y <= 7; y++) if (t.get(x, y) === '.') { } }, true);
  clipLayer(g, 'PPPPw', t => t.rect(4, 2, 12, 5, '@'));
  put(g, t => { t.set(10, 4, 'k'); t.set(9, 4, 'W'); t.line(6, 7, 14, 7, '4'); }, true);
  put(g, t => { t.set(8, 9, '1'); t.set(8, 10, '1'); t.set(8, 11, '1'); t.set(9, 13, '1'); t.set(10, 15, '1'); }, true);
});

const vane = (g, a, b, w, bare, cut, bars, slim) => {
  layer(g, '12345', t => lens(t, a, b, w, '@', s => { if (s < bare) return 0; const p = (s - bare) / (1 - bare); return Math.pow(Math.sin(Math.PI * Math.pow(p, slim ? .9 : .75)), .55); }));
  // the notches
  for (const [s0, side] of cut) put(g, t => lens(t, a, b, w + 1, '.', s => (s > s0 && s < s0 + .04) ? 1 : -1, side));
  if (bars) clipLayer(g, '66789', t => lens(t, a, b, w + 1, '@', s => bars.some(v => s > v && s < v + .04) ? 1 : -1));
};
// feather: a soft barred wing feather with a notch or two
def('feather', '#e2ddd4', '#6a5e54', g => {
  const a = [4, 21], b = [20, 2];
  vane(g, a, b, 4.6, .22, [[.48, 1], [.62, -1]], [.7, .79, .87]);
  put(g, t => { tube(t, lin(a, [b[0] - 1, b[1] + 1]), .5, 'x', 0, .95); t.set(4, 21, 'Q'); t.set(5, 20, 'q'); t.set(6, 19, 'q'); });
  put(g, t => { t.set(5, 16, '2'); t.set(4, 17, '2'); t.set(13, 14, '3'); t.set(14, 14, '4'); });
});

// quill: a slim writing quill, bare lower shaft cut to an inked nib, with an ink drop
def('quill', '#f4efe0', null, g => {
  const a = [3, 21], b = [21, 2];
  vane(g, a, b, 3.6, .38, [[.6, 1]], null, true);
  put(g, t => { tube(t, lin([5, 19], [20, 3]), .5, 'x'); tube(t, lin([5, 20], [11, 14]), .5, 'q'); t.set(4, 20, 'q'); t.set(3, 21, 'k'); t.set(4, 21, 'j'); t.set(3, 20, 'I'); t.set(5, 20, 'Q'); });
  put(g, t => { t.set(1, 22, 'B'); t.set(1, 21, 'B'); t.set(2, 22, 'B'); });
  put(g, t => { t.set(8, 17, 'y'); t.set(9, 16, 'o'); });
});

const bone = (t, a, b, w, kn, c = '@') => {
  tube(t, lin(a, b), w, c, .12, .88);
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), px = -dy / L, py = dx / L, ux = dx / L, uy = dy / L;
  for (const [p, sg] of [[a, 1], [b, -1]]) for (const k of [1, -1]) t.ellipse(p[0] + px * kn * .75 * k + ux * sg * .6, p[1] + py * kn * .75 * k + uy * sg * .6, kn, kn, c);
};
// bones: two crossed bones
def('bones', '#ece2c6', null, g => {
  // a loose heap of bones lying every which way: a long one at the back, a short one propped up, two tumbled over the front, a knuckle
  layer(g, '12345', t => bone(t, [5, 10], [19, 6], 1.1, 1.9));
  layer(g, '12345', t => bone(t, [13, 14], [17, 3.5], 1, 1.7));
  layer(g, '12345', t => bone(t, [3, 18], [14, 11], 1.2, 2));
  layer(g, '12345', t => bone(t, [8, 20], [20, 17], 1.1, 1.9));
  layer(g, '12345', t => { t.ellipse(19.5, 12.5, 2, 1.7, '@'); t.ellipse(21, 13.8, 1.1, 1.1, '@'); });
  put(g, t => { t.set(4, 8, '1'); t.set(2, 16, '1'); t.set(7, 18, '1'); t.set(15, 2, '1'); t.set(19, 11, '1'); t.line(7, 15, 10, 13, '2'); t.line(12, 18, 15, 17, '2'); }, true);
});
// big bones: one heavy thighbone with big knuckles and a crack
def('big_bones', '#ece2c6', null, g => {
  layer(g, '12345', t => bone(t, [5, 19], [19, 5], 1.9, 3));
  put(g, t => { t.set(10, 13, '4'); t.set(11, 13, '4'); t.set(11, 12, '4'); t.set(12, 12, '5'); t.set(9, 12, '2'); t.set(12, 9, '2'); t.set(13, 8, '1'); }, true);
});

// silk: a twisted, shining skein, looped at the top, tied with a gold band near its tasselled foot
def('silk', '#efe2f8', null, g => {
  const lobe = (cx, cy, rx, ry) => layer(g, '12345', t => { t.ellipse(cx, cy, rx, ry, '@'); t.ellipse(cx, cy, rx - 3.6, ry - 3.4, '.'); });
  lobe(15.5, 8, 6.4, 5.4);
  put(g, t => { t.ellipse(15.5, 8, 5, 4, '2'); t.ellipse(15.5, 8, 4.1, 3.1, '3'); t.ellipse(15.5, 8, 2.8, 2, '.'); }, true);
  lobe(8.5, 15.5, 6.4, 5.4);
  put(g, t => { t.ellipse(8.5, 15.5, 5, 4, '2'); t.ellipse(8.5, 15.5, 4.1, 3.1, '3'); t.ellipse(8.5, 15.5, 2.8, 2, '.'); }, true);
  put(g, t => { t.set(8, 12, '1'); t.set(7, 12, '1'); t.set(4, 14, '1'); t.set(15, 4, '1'); t.set(14, 4, '1'); t.set(11, 5, '1'); }, true);
  layer(g, 'nnRRR', t => { t.poly([[10, 10], [12, 9], [15, 13], [13, 14]], '@'); });
  put(g, t => { t.set(10, 10, 'x'); t.set(11, 9, 'n'); });
});

// bird's nest: a woven bowl of twigs and straw holding three speckled eggs
def('nest', '#a8d4dc', null, g => {
  layer(g, '12345', t => { t.ellipse(8.4, 11.6, 2.8, 3.3, '@'); });
  layer(g, '12345', t => { t.ellipse(15.6, 11.6, 2.8, 3.3, '@'); });
  layer(g, '12345', t => { t.ellipse(12, 12.6, 2.8, 3.3, '@'); });
  put(g, t => { t.set(9, 10, '5'); t.set(16, 12, '5'); t.set(12, 11, '5'); t.set(13, 13, '5'); t.set(7, 12, '5'); t.set(14, 10, '5'); });
  const rnd = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();
  const tw = 'thwTWth';
  put(g, t => {
    for (let y = 13; y <= 21; y++) for (let x = 1; x <= 22; x++) {
      const nx = (x - 11.5) / 10.6, ny = (y - 14) / 7.4; if (nx * nx + ny * ny > 1) continue;
      const k = Math.floor((x + (y % 3) * 2 + Math.floor(y / 2) * 3) / 2) % tw.length; let c = tw[k];
      if (y >= 19) c = c === 't' || c === 'h' ? 'w' : 'W'; if (y === 13 || y === 14) c = 'thth'[x % 4];
      t.set(x, y, c);
    }
  });
  put(g, t => { t.line(1, 14, 5, 12, 'w'); t.line(19, 12, 22, 15, 'w'); t.line(18, 20, 22, 19, 'W'); t.line(2, 18, 5, 19, 'T'); t.set(0, 13, '.'); });
});

// hazelnuts: two plump nuts with pale bases and a frilly green husk
def('nuts', '#a8723a', null, g => {
  layer(g, 'ggGGG', t => { t.poly([[9, 6], [12, 1], [14, 4], [17, 1], [18, 5], [22, 4], [19, 9], [13, 10]], '@'); });
  const nut = (cx, cy) => layer(g, '12345', t => { t.ellipse(cx, cy, 4.6, 4.8, '@'); t.poly([[cx - 1.4, cy - 4], [cx, cy - 6.5], [cx + 1.4, cy - 4]], '@'); });
  nut(8, 14.5); put(g, t => { t.rect(4, 17, 9, 3, 'q'); t.rect(5, 19, 7, 1, 'Q'); t.set(8, 8, 'W'); }, true);
  put(g, t => { t.set(6, 12, '1'); t.set(6, 13, '1'); t.set(7, 11, '1'); t.line(9, 11, 10, 16, '4'); }, true);
  nut(15.5, 15); put(g, t => { t.rect(11, 18, 10, 3, 'q'); t.rect(12, 20, 8, 1, 'Q'); t.set(15, 9, 'W'); }, true);
  put(g, t => { t.set(13, 12, '1'); t.set(13, 13, '1'); t.set(14, 11, '1'); t.line(17, 12, 18, 16, '4'); }, true);
});

// honeybloom: a golden five-petalled flower, ember-orange heart, a honey drop dripping from one petal
def('bloom', '#f0c040', null, g => {
  put(g, t => { t.line(12, 13, 13, 22, 'G'); t.line(11, 13, 12, 22, 'g'); });
  layer(g, 'ggggG', t => lens(t, [12, 19], [20, 14], 2.4, '@'));
  put(g, t => t.line(13, 18, 18, 15, 'G'));
  const cx = 11, cy = 9;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; layer(g, '12345', t => t.ellipse(cx + Math.cos(a) * 4.4, cy + Math.sin(a) * 4.4, 3.3, 3.3, '@')); }
  layer(g, 'zzZXX', t => t.ellipse(cx, cy, 2.2, 2.2, '@'));
  put(g, t => { t.set(10, 8, 'z'); t.set(11, 9, 'Z'); t.set(12, 10, 'X'); });
  put(g, t => { t.set(6, 14, 'o'); t.set(6, 15, 'y'); t.set(5, 16, 'y'); t.set(6, 16, 'o'); t.set(5, 17, 'o'); t.set(6, 17, 'O'); t.set(5, 15, 'Y'); });
});

// emberroot: a gnarled tapering root with leafy tops, rootlets, and glowing ember cracks
def('root', '#9a4a2a', null, g => {
  layer(g, 'ggGGG', t => { lens(t, [7, 7], [2, 1], 1.8, '@'); lens(t, [7, 7], [8, 1], 1.6, '@'); lens(t, [7, 7], [1, 6], 1.5, '@'); });
  layer(g, '12345', t => { tube(t, qb([7, 8], [12, 11], [20, 21]), s => 4 * (1 - s) + .4, '@'); tube(t, qb([13, 14], [16, 14], [20, 13]), s => 1.3 * (1 - s) + .3, '@'); });
  put(g, t => { t.line(5, 13, 3, 15, 'w'); t.line(11, 17, 9, 20, 'w'); t.line(16, 17, 15, 20, 'w'); t.line(18, 17, 21, 17, 'w'); }, false);
  put(g, t => { for (const [x, y] of [[6, 10], [8, 12], [11, 14], [14, 17]]) { t.set(x, y, '5'); t.set(x + 1, y, '5'); t.set(x + 2, y - 1, '5'); } }, true);
  put(g, t => { t.set(6, 7, 'e'); t.set(7, 8, 'z'); t.set(8, 8, 'e'); t.set(8, 9, 'e'); t.set(9, 10, 'Z'); t.set(10, 10, 'e'); t.set(11, 12, 'Z'); t.set(12, 13, 'z'); t.set(13, 14, 'e'); t.set(14, 15, 'Z'); t.set(16, 18, 'e'); }, true);
  put(g, t => { t.set(5, 8, '2'); t.set(5, 9, '2'); t.set(6, 11, '2'); }, true);
});
