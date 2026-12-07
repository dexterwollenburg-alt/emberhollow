import { def, layer, put, clipLayer, shade, lin, qb, tube, lens, eggMask } from './s3_lib.mjs';

// wild herb: a sprig of paired serrated leaves on a stem, tied with twine
def('herb', '#4c9a3a', null, g => {
  const st = qb([7, 22], [8, 12], [16, 3]);
  put(g, t => tube(t, st, .5, '5', 0, .95));
  const leaf = (s, dx, dy, w) => { const [x, y] = st(s); layer(g, '12345', t => lens(t, [x, y], [x + dx, y + dy], w, '@')); put(g, t => tube(t, lin([x, y], [x + dx * .8, y + dy * .8]), .5, '4'), true); };
  leaf(.25, -6, -2, 2); leaf(.3, 6, -1, 2); leaf(.5, -6, -4, 2); leaf(.55, 6, -3, 2); leaf(.75, -5, -5, 1.8); leaf(.78, 5, -4, 1.8);
  const [tx, ty] = st(.98); layer(g, '12345', t => lens(t, [tx - 1, ty + 1], [tx + 3, ty - 3], 1.4, '@'));
  put(g, t => { t.rect(6, 18, 3, 2, 't'); t.set(8, 19, 'T'); t.set(6, 19, 'T'); t.line(9, 19, 11, 21, 't'); t.set(5, 20, 'T'); });
});

// moonleaf: one silvery crescent-moon leaf with fine veins and a star glint in its hollow
def('moonleaf', '#8ab0d8', null, g => {
  layer(g, '12345', t => { t.ellipse(11, 12, 9, 9, '@'); t.ellipse(15.5, 8, 7.6, 7.6, '.'); });
  put(g, t => { for (const [a, b] of [[[6, 17], [3, 11]], [[7, 18], [4, 16]], [[8, 18], [11, 20]], [[7, 17], [15, 19]]]) t.line(a[0], a[1], b[0], b[1], '4'); t.line(7, 17, 3, 8, '2'); }, true);
  put(g, t => { t.line(7, 18, 4, 21, 'G'); t.set(3, 22, 'G'); });
  put(g, t => { t.set(17, 13, 'x'); t.set(16, 13, '1'); t.set(18, 13, '1'); t.set(17, 12, '1'); t.set(17, 14, '1'); t.set(13, 6, '1'); });
});

// bloodthistle: a spiky green bulb with a crimson tuft, prickly leaves, a drop of red at one spine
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

// barley: three bearded ears on stalks, kernels in two rows, long awns
def('barley', '#d8b860', null, g => {
  const ear = (bx, by, tx, ty) => {
    put(g, t => tube(t, lin([bx, by], [tx, ty]), .5, '4'));
    const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) {
      const s = L - 7 + k * 1.7 + (sd > 0 ? .8 : 0), x = bx + ux * s + -uy * sd * 1.1, y = by + uy * s + ux * sd * 1.1;
      put(g, t => t.line(x, y, x + ux * 3 + -uy * sd * 2, y + uy * 3 + ux * sd * 2, '1'));
      layer(g, '12345', t => t.ellipse(x, y, 1.2, 1.2, '@'));
    }
  };
  put(g, t => { t.rect(10, 18, 4, 2, 'G'); t.set(13, 19, 'g'); });
  ear(11, 22, 5, 7); ear(12, 22, 12, 4); ear(13, 22, 19, 7);
  put(g, t => { t.rect(10, 17, 4, 2, 'g'); t.rect(10, 18, 4, 1, 'G'); });
});

// hops: two scaly cones hanging from a curling bine with a big three-lobed leaf
def('hops', '#7ab858', null, g => {
  put(g, t => { tube(t, qb([2, 4], [10, 1], [20, 4]), .5, 'G'); t.line(8, 3, 7, 8, 'G'); t.line(15, 3, 16, 10, 'G'); t.set(20, 5, 'G'); t.set(19, 6, 'G'); });
  layer(g, 'ggGGG', t => { t.ellipse(19, 9, 3, 2.6, '@'); t.ellipse(21, 12, 1.8, 2.2, '@'); t.ellipse(16.4, 12.4, 1.8, 2, '@'); t.poly([[17, 9], [21, 10], [19, 14]], '@'); });
  const cone = (cx, cy, h) => {
    layer(g, '12345', t => { for (let y = 0; y <= h; y++) { const s = y / h, w = 3.6 * Math.sin(Math.PI * (s * .85 + .1)); t.rect(Math.round(cx - w), cy + y, Math.round(w * 2) + 1, 1, '@'); } });
    put(g, t => { for (let y = cy + 2; y < cy + h; y += 2) for (let x = cx - 3; x <= cx + 3; x += 2) { const o = ((y - cy) / 2) % 2 ? 1 : 0; t.set(x + o, y, '4'); t.set(x + o - 1, y - 1, '2'); } }, true);
  };
  cone(7, 8, 11); cone(15, 11, 10);
});

// seaweed: wavy kelp ribbons with round air bladders, dripping
def('seaweed', '#4a7a3a', null, g => {
  const frond = (pts, w) => layer(g, '12345', t => tube(t, s => { const [x, y] = lin(pts[0], pts[1])(s); return [x + Math.sin(s * 9) * 1.4, y]; }, s => w * (1 - s * .7), '@'));
  frond([[6, 21], [4, 3]], 2); frond([[11, 22], [13, 2]], 2.2); frond([[15, 21], [20, 6]], 1.8);
  for (const [x, y] of [[5, 9], [12, 8], [13, 15], [18, 12], [6, 16]]) layer(g, 'oyoOO', t => t.ellipse(x, y, 1.3, 1.3, '@'));
  put(g, t => { t.rect(6, 21, 10, 2, 'w'); t.set(5, 22, 'W'); t.set(16, 22, 'W'); t.set(9, 21, 'h'); t.set(21, 18, 'b'); t.set(21, 19, 'B'); });
});

// flax: a bundle of slim stalks tied with twine, crowned with sky-blue five-petal flowers and seed bolls
def('flax', '#8aa8d8', null, g => {
  put(g, t => { for (const [tx, ty] of [[5, 7], [9, 4], [13, 5], [17, 6], [19, 10]]) { t.line(10, 21, tx, ty, 'g'); t.line(12, 21, tx + 1, ty, 'G'); } t.rect(9, 20, 5, 2, 't'); t.rect(9, 21, 5, 1, 'T'); });
  put(g, t => { t.rect(9, 14, 5, 2, 't'); t.rect(9, 15, 5, 1, 'T'); t.set(14, 15, 't'); t.set(15, 16, 'T'); t.set(15, 17, 't'); });
  const flower = (x, y) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; layer(g, '12345', t => t.ellipse(x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8, 1.4, 1.4, '@')); } put(g, t => t.set(x, y, 'y')); };
  flower(5, 6); flower(13, 4); flower(19, 9);
  for (const [x, y] of [[9, 4], [17, 5]]) layer(g, 'ttTTW', t => t.ellipse(x, y, 1.3, 1.3, '@'));
});

// reeds: tall blades with two brown bulrush heads, cut square at the foot
def('reeds', '#b8a860', null, g => {
  layer(g, '12345', t => { lens(t, [9, 22], [2, 4], 1.3, '@', s => 1 - s * .9); lens(t, [13, 22], [21, 3], 1.3, '@', s => 1 - s * .9); lens(t, [11, 22], [18, 10], 1.1, '@', s => 1 - s * .9); });
  put(g, t => { t.line(10, 22, 8, 4, '4'); t.line(12, 22, 14, 3, '4'); t.line(8, 4, 8, 1, '4'); t.line(14, 3, 15, 1, '4'); });
  layer(g, 'hwwWW', t => { t.ellipse(8, 8, 1.7, 3.6, '@'); });
  layer(g, 'hwwWW', t => { t.ellipse(13.7, 6.5, 1.7, 3.6, '@'); });
  put(g, t => { t.set(7, 6, 'h'); t.set(13, 4, 'h'); t.rect(8, 21, 6, 2, '3'); t.rect(8, 22, 6, 1, '5'); t.line(8, 20, 13, 20, 'T'); });
});

// ---- mushrooms ----
// the classic mushroom: a round dome cap with a slight lip, dark gills under it, a clean slightly flared stem
const mush = (g, stem = 'xxqQQ', o = {}) => {
  const cx = o.cx ?? 12, top = o.top ?? 2, bot = o.bot ?? 12, rx = o.rx ?? 9.6;
  layer(g, stem, t => { t.rect(cx - 3, bot, 7, 8, '@'); t.ellipse(cx, bot + 8, 3.8, 1.6, '@'); t.set(cx - 4, bot + 7, '@'); t.set(cx + 4, bot + 7, '@'); });
  put(g, t => { t.rect(cx - 2, bot + 1, 1, 6, stem[0]); t.rect(cx + 2, bot + 2, 1, 6, stem[3]); }, true);
  layer(g, '12345', t => { for (let y = top; y <= bot; y++) { const ny = (y - bot - .5) / (bot - top + 1), w = rx * Math.sqrt(Math.max(0, 1 - ny * ny)); t.rect(Math.round(cx - w), y, Math.round(w * 2) + 1, 1, '@'); } });
  put(g, t => { t.rect(cx - Math.round(rx) + 2, bot, Math.round(rx) * 2 - 3, 1, '5'); t.set(cx - Math.round(rx) + 1, bot, '4'); t.set(cx + Math.round(rx) - 1, bot, '4');
    t.rect(cx - 5, top + 2, 2, 1, '1'); t.rect(cx - 6, top + 3, 1, 2, '1'); t.set(cx - 3, top + 1, '1'); t.set(cx - 2, top + 1, '2'); }, true);
};
// wild mushroom: a fat porcini, brown dome cap, pale bulging stem, a blade of grass
def('shroom', '#b8864a', null, g => { mush(g); });

// cooked mushroom: two halves cut through, browned, grill-marked, with a wisp of steam
def('cooked_mushroom', '#5a3418', null, g => { mush(g, 'lLLWW'); put(g, t => { t.set(10, 7, '4'); t.set(11, 7, '4'); t.set(15, 6, '4'); t.set(16, 6, '4'); t.set(13, 9, '4'); t.set(14, 9, '4'); }, true); });

// button mushrooms: two round white buttons and a little one, one tipped over showing dark gills
def('button', '#e8dcc8', null, g => { mush(g, 'xxqQQ', { top: 4, bot: 13, rx: 8.4 }); put(g, t => { t.rect(6, 13, 12, 1, 'w'); t.set(5, 13, '4'); t.set(18, 13, '4'); }, true); });

// inkcap: a tall shaggy bell, white scales at the top, melting into black ink drips at the hem
def('inkcap', '#3e3e4c', null, g => {
  layer(g, 'xqqQQ', t => { t.rect(10, 14, 4, 8, '@'); t.ellipse(12, 21.4, 3, 1.2, '@'); });
  layer(g, '22345', t => { for (let y = 1; y <= 15; y++) { const s = (y - 1) / 14, w = 5.2 * Math.sqrt(Math.min(1, s * 2.2)) * (1 - .08 * s); t.rect(Math.round(12 - w), y, Math.round(w * 2) + 1, 1, '@'); } });
  put(g, t => { for (const [x, y, w] of [[11, 3, 2], [9, 6, 2], [13, 6, 1], [11, 9, 2], [8, 10, 1], [15, 10, 1], [10, 13, 1], [14, 13, 1]]) { t.rect(x, y, w, 1, 'x'); t.rect(x, y + 1, w, 1, 'q'); } t.set(9, 4, '1'); t.set(8, 7, '1'); }, true);
  put(g, t => { t.rect(7, 16, 1, 2, 'k'); t.set(10, 16, 'k'); t.rect(16, 16, 1, 3, 'k'); t.rect(13, 16, 1, 1, 'k'); });
});

// chanterelle: a golden trumpet with a wavy upturned rim and gill ridges running down, a small one beside
def('chanterelle', '#e8a040', null, g => {
  const tr = (cx, top, w, h) => {
    layer(g, '12345', t => { for (let y = top; y <= top + h; y++) { const s = (y - top) / h, hw = Math.max(1.2, w * (1 - s) ** 1.6); t.rect(Math.round(cx - hw), y, Math.round(hw * 2) + 1, 1, '@'); } t.ellipse(cx, top, w, 1.6, '@'); });
    put(g, t => { t.ellipse(cx, top, w - 1.4, 1, '4'); for (let k = -2; k <= 2; k++) t.line(cx + k * w / 3, top + 2, cx + k * .4, top + h - 1, '4'); }, true);
    put(g, t => { for (let x = Math.round(cx - w); x <= cx + w; x += 3) t.set(x, top - 1, '.'); }, true);
  };
  tr(10, 6, 8, 15); tr(18.4, 14, 3.6, 8);
  put(g, t => { t.set(4, 5, '1'); t.set(6, 4, '1'); t.set(7, 4, '1'); t.set(16, 13, '1'); });
});

// ghostcap: a pale drooping cap like a little sheet ghost, ragged hem, two dark eyes, floating wisps
def('ghostcap', '#d8e0f0', null, g => {
  layer(g, 'qqQQQ', t => t.rect(11, 15, 3, 7, '@'));
  layer(g, '12345', t => { t.ellipse(12, 10, 7.4, 7, '@'); t.rect(4, 10, 17, 7, '.'); for (let y = 10; y <= 16; y++) t.rect(5, y, 15, 1, '@'); for (const x of [5, 9, 13, 17]) { t.set(x + 1, 16, '.'); t.set(x + 2, 16, '.'); t.set(x + 2, 15, '.'); } });
  put(g, t => { t.rect(9, 9, 1, 2, 'k'); t.rect(14, 9, 1, 2, 'k'); t.set(11, 12, '5'); t.set(12, 12, '5'); t.set(8, 5, '1'); t.set(9, 4, '1'); t.set(7, 6, '1'); }, true);
  put(g, t => { t.rect(8, 21, 9, 2, 'G'); t.set(9, 20, 'g'); t.set(15, 20, 'g'); t.set(20, 6, '1'); t.set(21, 5, '2'); t.set(3, 4, '2'); t.set(2, 5, '1'); t.set(20, 2, '2'); });
});

// glowcap: a cluster of slender stems with small glowing caps, spots and twinkles of light
def('glowcap', '#7ae8c8', null, g => {
  put(g, t => { t.ellipse(7, 7, 4.6, 4, '5'); t.ellipse(16, 5, 4, 3.6, '5'); t.ellipse(18, 13, 3.6, 3.2, '5'); });
  put(g, t => { tube(t, qb([10, 21], [9, 14], [7, 8]), .5, 'q'); tube(t, qb([11, 21], [13, 12], [16, 6]), .5, 'q'); tube(t, qb([12, 21], [16, 18], [18, 13]), .5, 'q'); t.rect(9, 20, 5, 2, 'Q'); t.rect(8, 21, 7, 1, 'W'); });
  layer(g, '11234', t => { t.ellipse(7, 7, 3.2, 2.4, '@'); t.rect(4, 8, 7, 2, '.'); t.rect(5, 8, 5, 1, '@'); });
  layer(g, '11234', t => { t.ellipse(16, 5, 2.8, 2.2, '@'); t.rect(13, 6, 7, 2, '.'); t.rect(14, 6, 5, 1, '@'); });
  layer(g, '11234', t => { t.ellipse(18, 13, 2.4, 1.8, '@'); t.rect(15, 14, 7, 2, '.'); t.rect(16, 14, 5, 1, '@'); });
  put(g, t => { t.set(6, 6, 'x'); t.set(8, 5, 'x'); t.set(15, 4, 'x'); t.set(17, 12, 'x'); }, true);
  put(g, t => { for (const [x, y] of [[3, 14], [20, 19], [21, 2]]) { t.set(x, y, '1'); t.set(x - 1, y, '3'); t.set(x + 1, y, '3'); t.set(x, y - 1, '3'); t.set(x, y + 1, '3'); } });
});

// ember fungus: shelf brackets on a charred stump, rims glowing like coals, sparks rising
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

// mushroom skewer: three grilled mushroom caps and a bit of red pepper on a sharpened stick
def('mushroom_skewer', '#c8a070', null, g => {
  put(g, t => { t.line(2, 22, 21, 3, 'w'); t.line(3, 22, 22, 3, 'W'); t.set(21, 2, 'h'); t.set(1, 22, 'h'); });
  const cap = (cx, cy) => { layer(g, '12345', t => { t.ellipse(cx, cy, 3.8, 3.8, '@'); t.ellipse(cx + 3, cy + 3, 2.6, 2.6, '.'); }); put(g, t => { t.line(cx - 3, cy, cx, cy - 3, '5'); t.line(cx - 2, cy + 2, cx + 2, cy - 2, '5'); t.set(cx - 2, cy - 2, '1'); t.set(cx + 1, cy + 1, 'q'); t.set(cx + 2, cy, 'q'); t.set(cx, cy + 2, 'q'); }, true); };
  cap(6, 17); layer(g, 'rrRRR', t => t.rect(10, 12, 3, 3, '@')); cap(14, 9.5); layer(g, 'qqQQQ', t => t.rect(17, 6, 2, 2, '@'));
  put(g, t => { t.set(11, 12, 'r'); });
});
