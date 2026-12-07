import { Grid, band, stamp, rball, over } from './s4_lib.mjs';
export const ICONS = {}, FOR = {};
const add = (k, g, col, col2) => { ICONS[k] = { g, col, col2 }; };
const foam = (g, x0, x1, y, rows = 3) => {
  for (let x = x0; x <= x1; x++) { const h = 1 + ((x * 7) % 3 === 0 ? 1 : 0) + (x === x0 + 2 || x === x1 - 3 ? 1 : 0); for (let j = 0; j <= h + rows - 2; j++) g.set(x, y - j + 1, j === h + rows - 2 ? 'x' : x > x1 - 2 || j === 0 ? 'Q' : 'q'); }
  for (let x = x0 + 1; x < x1 - 2; x += 3) g.set(x, y - 2, 'x');
};

// barley ale: a staved wooden tankard, iron hoops, foam spilling over
{
  const g = new Grid();
  // handle
  band(g, 15, 9, 19, 10, 2, 'hw'); band(g, 19, 10, 19, 16, 2, 'wW'); band(g, 19, 16, 15, 17, 2, 'wW');
  for (let y = 7; y <= 21; y++) for (let x = 4; x <= 15; x++) { const st = (x - 4) % 3; g.set(x, y, x === 15 ? 'W' : x < 7 ? (st === 2 ? 'w' : 'h') : x < 12 ? (st === 2 ? 'W' : 'w') : (st === 2 ? 'W' : 'w')); }
  for (const y of [9, 18]) for (let x = 4; x <= 15; x++) { g.set(x, y, x < 7 ? 'i' : x < 13 ? 'I' : 'j'); g.set(x, y + 1, 'j'); }
  for (const y of [9, 18]) { g.set(6, y, 's'); g.set(10, y, 'y'); g.set(14, y, 'y'); }
  stamp(g, 4, 21, ['WWWWWWWWWWWW']);
  stamp(g, 4, 7, ['3333333333 4'.replace(' ', '3')]);
  foam(g, 3, 16, 6);
  // drip of ale and foam down the front
  stamp(g, 5, 8, ['2', '2', '.', '3']); g.set(5, 10, 'j');
  stamp(g, 12, 7, ['q', 'q']);
  add('tankard', g, '#d8a040');
}
// hop bitter: a tall glass, golden with bubbles, with a hop cone at its foot
{
  const g = new Grid();
  for (let y = 5; y <= 21; y++) { const w = y < 9 ? 0 : 0, x0 = 6 + Math.floor((y - 5) / 9), x1 = 15 - Math.floor((y - 5) / 9); for (let x = x0; x <= x1; x++) g.set(x, y, x === x0 ? 's' : x === x0 + 1 ? '2' : x >= x1 - 1 ? '4' : '3'); }
  stamp(g, 7, 21, ['ii.ii.ii.']); for (let x = 7; x <= 14; x++) g.set(x, 21, x < 9 ? 'i' : 'I');
  for (const [x, y] of [[9, 17], [11, 14], [10, 11], [12, 18], [9, 9]]) g.set(x, y, '1');
  foam(g, 6, 15, 5, 2);
  // hop cone + leaf
  for (const [x, y, r] of [[17, 15, 2], [16, 17, 2], [18, 17, 2], [17, 19, 2], [16.6, 20.6, 1.4]]) rball(g, x, y, r, r * .8, 0, 'ggGG');
  for (const [x, y] of [[16, 16], [18, 18], [16, 19]]) g.set(x, y, 'G');
  g.line(17, 13, 18, 11, 'G'); g.poly([[18, 11], [21, 9], [22, 12], [20, 13]], (x, y) => x + y > 32 ? 'G' : 'g');
  add('hop_bitter', g, '#c8a030');
}
// bramble wine: a dark bottle with a cork, string at the neck and a bramble label
{
  const g = new Grid();
  for (let y = 4; y <= 9; y++) for (let x = 10; x <= 13; x++) g.set(x, y, x === 10 ? '2' : x === 13 ? '5' : '4');
  stamp(g, 10, 1, ['hhh.', 'hwwW', 'hwwW']); g.set(13, 1, 'w');
  stamp(g, 9, 5, ['tttttt']); g.set(14, 6, 't'); g.set(15, 7, 'T'); g.set(14, 8, 't');
  // shoulders + body
  rball(g, 11.5, 12, 5.6, 3, 0, '12345');
  for (let y = 12; y <= 21; y++) for (let x = 6; x <= 17; x++) g.set(x, y, x === 6 ? '3' : x === 7 ? '2' : x === 8 ? '1' : x > 15 ? '5' : '4');
  stamp(g, 7, 21, ['5555555555']);
  for (let y = 10; y <= 13; y++) g.set(8, y, y > 10 ? '1' : '2');
  // label with a bramble berry and leaf
  for (let y = 14; y <= 19; y++) for (let x = 9; x <= 16; x++) g.set(x, y, y === 14 || y === 19 ? 'P' : x === 16 ? 'P' : 'p');
  stamp(g, 11, 15, ['.gG.', 'vVV.', 'VVV.', '.V..']); g.set(14, 15, 'g'); g.set(15, 16, 'G');
  add('bramble_wine', g, '#8a2a5a');
}
// crab-apple cider: a stoneware jug, cider-glazed top, a painted apple, a cork
{
  const g = new Grid();
  // handle
  band(g, 14, 6, 18, 8, 1.8, 'QC'); band(g, 18, 8, 18, 12, 1.8, 'QC'); band(g, 18, 12, 16, 14, 1.8, 'QC');
  rball(g, 11, 15, 7.6, 7, 0, (x, y, u, v, nx, ny) => { const l = (-nx - ny) * .55 + (1 - Math.min(1, u * u + v * v)) * .35; const k = l > .55 ? 0 : l > .25 ? 1 : l > -.15 ? 2 : l > -.5 ? 3 : 4; return v < -.25 ? '12345'[k] : 'xqqQC'[k]; });
  for (let y = 4; y <= 9; y++) for (let x = 8; x <= 13; x++) g.set(x, y, x === 8 ? '1' : x < 11 ? '2' : x === 13 ? '4' : '3');
  stamp(g, 7, 3, ['22223.']); stamp(g, 9, 1, ['hhh', 'wwW']);
  // drip of glaze
  stamp(g, 6, 11, ['3', '4']); stamp(g, 14, 11, ['4']);
  // painted apple
  stamp(g, 9, 13, ['..G..', '.rrr.', 'rxrrR', 'rrrRR', '.RRR.']);
  add('apple_cider', g, '#e8c060');
}
// honey mead: a curved drinking horn with gold rim and tip, golden mead at the mouth
{
  const g = new Grid();
  const pts = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, x = (1 - t) ** 2 * 3 + 2 * (1 - t) * t * 6 + t * t * 15, y = (1 - t) ** 2 * 21 + 2 * (1 - t) * t * 10 + t * t * 9; pts.push([x, y, .6 + t * 3.8]); }
  for (const [x, y, r] of pts) rball(g, x, y, r, r, 0, 'pqPQQ');
  // growth rings
  for (const i of [10, 16, 22]) { const [x, y, r] = pts[i]; band(g, x - r * .3, y - r, x + r * .3, y + r, 1, 'P'); }
  // gold tip cap and rim band
  rball(g, 3, 21, 1.4, 1.4, 0, 'yoO');
  band(g, 13.6, 4.4, 15.6, 13.2, 1.8, 'Yyo');
  // the mead in the mouth
  rball(g, 17.6, 8.8, 2.6, 4.4, -12, (x, y, u, v) => u < -.2 ? '2' : u < .4 ? '3' : '4');
  g.set(17, 6, '1');
  stamp(g, 20, 10, ['3', '3', '4']);
  // studs on the gold band
  g.set(14, 6, 'o'); g.set(15, 11, 'O');
  add('honey_mead', g, '#e8b030');
}
// dark stout: a grey stoneware mug, a thick creamy head over near-black stout
{
  const g = new Grid();
  band(g, 15, 9, 19, 9, 2, '78'); band(g, 19, 9, 19, 17, 2, '89'); band(g, 19, 17, 15, 17, 2, '89');
  rball(g, 10.5, 14.5, 6.6, 7.6, 0, '6789');
  for (let y = 9; y <= 21; y++) for (let x = 4; x <= 16; x++) if (g.get(x, y) !== '.' && y > 8) g.set(x, y, x < 6 ? '6' : x < 12 ? '7' : x < 15 ? '8' : '9');
  for (let x = 5; x <= 16; x++) { g.set(x, 21, '9'); }
  for (const y of [11, 19]) for (let x = 4; x <= 16; x++) if (g.get(x, y) !== '.') g.set(x, y, x < 7 ? '6' : '8');
  // stout at the rim + creamy head
  stamp(g, 4, 8, ['5555555555555']);
  foam(g, 3, 16, 7, 3);
  stamp(g, 12, 8, ['44', '45', '45', '4.', '5.']); stamp(g, 7, 8, ['4', '5']); stamp(g, 6, 9, ['q', 'Q']);
  add('dark_stout', g, '#4a2a18', '#8a8278');
}
// ember porter: a blackened iron tankard, glowing ember emblem and hot rim, red-brown porter
{
  const g = new Grid();
  band(g, 15, 8, 19, 9, 2, 'Ij'); band(g, 19, 9, 19, 16, 2, 'jk'); band(g, 19, 16, 15, 18, 2, 'jk');
  for (let y = 7; y <= 21; y++) for (let x = 4; x <= 15; x++) g.set(x, y, x < 6 ? 'I' : x < 13 ? 'j' : 'k');
  for (const y of [8, 20]) for (let x = 4; x <= 15; x++) g.set(x, y, x < 7 ? 'i' : 'I');
  for (const x of [5, 9, 13]) { g.set(x, 8, 'y'); g.set(x, 20, 'o'); }
  // ember flame emblem
  stamp(g, 7, 10, ['..E..', '..eE.', '.Eze.', 'EeZzE', 'EZzZE', '.EXE.', '..E..'].map(r => r.replace(/\./g, '.')));
  stamp(g, 4, 7, ['eeeeeeeeeeee']);
  stamp(g, 4, 6, ['333333333334']);
  foam(g, 3, 16, 5, 2);
  for (let x = 3; x <= 16; x++) if ('qQ'.includes(g.get(x, 5))) g.set(x, 5, x % 2 ? '2' : 'q');
  stamp(g, 6, 7, ['3', '3', '4']); g.set(6, 8, '3');
  // a spark
  g.set(19, 3, 'z'); g.set(18, 2, 'Z'); g.set(20, 5, 'Z');
  add('ember_porter', g, '#a8401a');
}
// moonleaf brandy: a round crystal decanter of pale moon-blue brandy, a crescent moon etched on it
{
  const g = new Grid();
  rball(g, 11.5, 15, 7.6, 6.8, 0, '12345');
  for (let y = 5; y <= 9; y++) for (let x = 10; x <= 13; x++) g.set(x, y, x === 10 ? 's' : x === 13 ? '4' : '2');
  stamp(g, 9, 9, ['s2222.'.slice(0, 6)]);
  rball(g, 11.6, 3.2, 2.2, 2, 0, 'ssiI'); // stopper
  // glass shine
  stamp(g, 6, 11, ['.s', 's.', 's.']);
  // crescent moon and a star
  stamp(g, 12, 13, ['.YY', 'Y..', 'Y..', '.YY']); g.set(15, 12, 'x'); g.set(16, 17, 'x');
  // leaf tag on a string round the neck
  g.line(13, 9, 16, 9, 't'); stamp(g, 16, 8, ['.g', 'gG', 'G.']);
  add('moon_brandy', g, '#9ab0e0');
}
// chanterelle stew: a wooden bowl of orange stew with mushroom pieces, a spoon and steam
{
  const g = new Grid();
  band(g, 13, 11, 20, 3, 1.8, 'hw'); g.set(20, 2, 'h');
  rball(g, 12, 13, 10, 7, 0, (x, y) => y < 13 ? '.' : x < 8 ? 'h' : x < 15 ? 'w' : 'W');
  for (let x = 4; x <= 20; x++) if (g.get(x, 19) !== '.') g.set(x, 19, 'W');
  stamp(g, 9, 20, ['WWWWWW']);
  rball(g, 12, 12.4, 10, 3.2, 0, (x, y, u, v) => (u * u + v * v > .66 ? (v < 0 ? 'w' : 'h') : v < -.1 ? '2' : '3'));
  // chanterelle pieces + herbs
  for (const [x, y] of [[7, 11], [12, 12], [16, 11]]) stamp(g, x, y, ['yyo', '.o.']);
  for (const [x, y] of [[9, 12], [14, 11], [11, 11]]) g.set(x, y, 'g');
  for (const [x, y] of [[13, 10], [15, 12]]) g.set(x, y, '4');
  for (const [x, y] of [[7, 7], [6, 6], [7, 5], [6, 4], [11, 7], [12, 6], [11, 5]]) g.set(x, y, 'c');
  add('chanterelle_stew', g, '#e8a040');
}
for (const k of ['hop_bitter', 'bramble_wine', 'apple_cider', 'honey_mead', 'dark_stout', 'ember_porter', 'moon_brandy', 'chanterelle_stew']) FOR[k] = k;

// pails: empty wooden pail (dark inside), and the same pail brimming with milk
function pail(g, milk) {
  band(g, 4, 10, 6, 4, 1.4, 'iI'); band(g, 6, 4, 12, 2, 1.4, 'iI'); band(g, 12, 2, 18, 4, 1.4, 'IIj'); band(g, 18, 4, 19, 10, 1.4, 'Ij');
  stamp(g, 10, 1, ['hhwW']); g.set(10, 2, 'w'); g.set(11, 2, 'w'); g.set(12, 2, 'W');
  for (let y = 10; y <= 21; y++) { const x0 = 3 + Math.floor((y - 10) / 4), x1 = 20 - Math.floor((y - 10) / 4); for (let x = x0; x <= x1; x++) { const st = (x - 3) % 3 === 0; g.set(x, y, st ? 'W' : x < 8 ? 'h' : x < 16 ? 'w' : 'W'); } }
  for (const y of [12, 19]) for (let x = 2; x <= 21; x++) if (g.get(x, y) !== '.') { g.set(x, y, x < 7 ? 'i' : x < 16 ? 'I' : 'j'); }
  for (const y of [12, 19]) for (const x of [6, 11, 16]) if (g.get(x, y) !== '.') g.set(x, y, 's');
  // rim and mouth
  rball(g, 11.5, 9.6, 9, 2.6, 0, (x, y, u, v) => (u * u + v * v > .55 ? (v < 0 ? 'w' : 'h') : milk ? (u + v < -.3 ? '1' : '2') : (v < 0 ? 'w' : 'k')));
  if (!milk) { for (let x = 6; x <= 17; x++) if (g.get(x, 9) === 'w') g.set(x, 9, 'W'); }
  else {
    // slosh over the rim and drips down the side
    stamp(g, 4, 9, ['11', '2.', '2.', '3.', '3']); g.set(4, 13, '2'); g.set(4, 14, '3');
    stamp(g, 15, 10, ['2', '3']); g.set(15, 12, '2'); g.set(15, 13, '3');
    stamp(g, 8, 6, ['.1.', '121']); g.set(12, 7, '1'); g.set(14, 6, '2');
  }
}
{ const g = new Grid(); pail(g, false); add('pail', g); }
{ const g = new Grid(); pail(g, true); add('milk_pail', g, '#f4f0e6'); }
FOR.milk_pail = 'milk_pail';
