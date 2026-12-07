import { Grid, band, stamp, rball, over } from './s4_lib.mjs';
export const ICONS = {}, FOR = {};
const add = (k, g, col, col2) => { ICONS[k] = { g, col, col2 }; };
const ST = 'siIj', WD = 'hwW';
const clipLine = (g, x0, y0, x1, y1, c, ok) => { const t = new Grid(); t.line(x0, y0, x1, y1, '#'); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (t.get(x, y) === '#' && ok(g.get(x, y))) g.set(x, y, c); };

// tinderbox: a wooden box, lid open with an ember burned into it, a grey flint and a C-shaped steel striker inside
{
  const g = new Grid();
  // lid standing open behind, brass hinges
  g.poly([[4, 2], [17, 2], [17, 9], [4, 9]], (x, y) => x === 4 || y === 2 ? 'h' : x === 17 ? 'W' : (y === 5 && x % 4 !== 1) ? 'W' : 'w');
  stamp(g, 9, 4, ['.E.', 'EeE', 'eZe', '.E.']);
  // inside of the box
  g.poly([[3, 9], [18, 9], [18, 16], [3, 16]], (x, y) => x === 3 ? 'h' : x === 18 ? 'W' : y === 9 ? 'h' : y === 10 ? 'k' : 'W');
  g.set(6, 9, 'o'); g.set(15, 9, 'o');
  // flint
  stamp(g, 5, 11, ['.cc..', 'cxccC', 'ccCCC', '.CCC.']);
  // C-shaped steel striker, open to the right
  stamp(g, 11, 10, ['..siiI', '.sI..j', 'iI....', 'iI..IjI', '.IjjjI.'].map(r => r.slice(0, 7)));
  // char cloth scrap and a spark
  stamp(g, 16, 13, ['k', 'k']); g.set(10, 11, 'z'); g.set(9, 10, 'Z');
  // front face and right side
  g.poly([[2, 16], [18, 16], [18, 22], [2, 22]], (x, y) => y === 16 ? 'h' : y === 19 ? 'W' : x === 2 ? 'h' : 'w');
  g.poly([[18, 9], [20, 7], [20, 20], [18, 22]], (x, y) => y < 10 ? 'w' : 'W');
  stamp(g, 9, 16, ['yo', 'oO']);
  for (let x = 2; x <= 18; x++) g.set(x, 22, 'W');
  add('tinderbox', g);
}
// knife: a wood-handled kitchen knife with brass rivets, pointing up-right
{
  const g = new Grid();
  band(g, 3, 21, 9, 15, 3.2, WD, .5); g.set(2, 21, 'w'); g.set(3, 22, 'W');
  for (const [x, y] of [[4, 19], [7, 16]]) g.set(x, y, 'y');
  band(g, 9.5, 14.5, 10.5, 13.5, 3.6, 'yoO');
  const K = [[9, 12], [18, 3], [21.6, 1.4], [21, 5], [17, 10], [13, 15]];
  g.poly(K, (x, y) => { const d = (x + y) - 21 + (x - y) * .08; return d < -1.5 ? 's' : d < 1.5 ? 'i' : d < 3 ? 'I' : 's'; });
  g.set(18, 8, '.'); g.set(15, 12, 'I'); // a small chip on the edge, and a nick of shade
  add('knife', g);
}
// blowpipe: a long reed tube with bound joints, two fletched darts beside it
{
  const g = new Grid();
  band(g, 2, 21, 20, 3, 2.4, '1345', .5);
  for (const t of [.12, .45, .78]) { const x = 2 + 18 * t, y = 21 - 18 * t; band(g, x - .7, y + .7, x + .7, y - .7, 3.2, 'tT'); }
  stamp(g, 1, 21, ['W', '.']); g.set(2, 22, 'W'); g.set(20, 3, 'k'); g.set(21, 3, '4'); g.set(20, 2, '4');
  for (const [x0, y0] of [[11, 21], [15, 21]]) { g.line(x0, y0, x0 + 6, y0 - 6, 'I'); g.set(x0 + 6, y0 - 6, 's'); g.set(x0 + 7, y0 - 7, 's'); stamp(g, x0 - 1, y0 - 1, ['r.', 'xr']); }
  add('blowpipe', g, '#7a7984');
}
FOR.blowpipe = 'blowpipe';
// small fishing net: a bent-wood hoop with rope mesh and a cork float on a short handle
{
  const g = new Grid();
  band(g, 2, 22, 9, 15, 2.4, WD, .5);
  rball(g, 14.5, 9.5, 7, 7, 0, (x, y, u, v) => { const r = u * u + v * v; if (r > .7) return u + v < 0 ? 'h' : 'W'; if (r > .58) return 'w'; return ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) ? ((u + v) < .3 ? 't' : 'T') : '.'; });
  stamp(g, 8, 13, ['tT', 'Tt']); // lashing at the join
  stamp(g, 18, 15, ['hh', 'wW']); // cork float
  add('net', g);
}
// fishing rod: cork grip, reel, a thin bending rod, line down to a red-and-white float
{
  const g = new Grid();
  band(g, 6, 18, 14, 9, 1.6, 'hW'); band(g, 14, 9, 19, 4, 1.2, 'hw'); g.set(20, 3, 'w'); g.set(21, 2, 'W');
  band(g, 2, 22, 6, 18, 2.6, 'tT', .3);
  rball(g, 8.5, 18.5, 2.2, 2.2, 0, (x, y, u, v) => (u * u + v * v < .2 ? 'k' : u + v < 0 ? 'i' : 'I')); g.set(10, 21, 'j'); g.set(11, 21, 'k');
  for (const [x, y] of [[12, 12], [16, 7]]) g.set(x + 1, y + 1, 'I');
  // line
  g.line(21, 3, 21, 12, 'p');
  stamp(g, 20, 13, ['.r.', 'rrR', 'xxQ', '.Q.']);
  g.line(21, 17, 21, 19, 'p'); stamp(g, 20, 19, ['.i', 'I.', '.I']);
  add('rod', g);
}
// lobster cage: a domed wooden-slat pot on a heavy base, a rope funnel mouth, a rope handle
{
  const g = new Grid();
  rball(g, 12, 17, 9.5, 11, 0, (x, y, u, v) => { if (y > 17) return '.'; const hoop = Math.abs(Math.sqrt(u * u + v * v) - .62) < .1; if (x % 3 === 0) return u < -.2 ? 'h' : u > .5 ? 'W' : 'w'; if (hoop) return 'w'; return '.'; });
  for (let x = 3; x <= 21; x++) if (g.get(x, 17) === '.' || true) { /* rim */ }
  rball(g, 12, 17, 9.5, 11, 0, (x, y, u, v) => (Math.sqrt(u * u + v * v) > .9 && y <= 17 ? (u < 0 ? 'h' : 'w') : g.get(x, y)));
  stamp(g, 2, 17, ['hhhhhhhhhhhhhhhhhhhh', 'wwwwwwwwwwwwwwwwwwwW', 'WWWWWWWWWWWWWWWWWWWW']);
  for (const x of [5, 11, 17]) g.set(x, 18, 'W');
  // funnel mouth
  rball(g, 12, 12, 3.4, 3, 0, (x, y, u, v) => { const r = u * u + v * v; return r < .3 ? 'k' : r < .6 ? 'T' : 't'; });
  // rope handle on top
  g.line(10, 5, 10, 3, 't'); g.line(10, 3, 14, 3, 't'); g.line(14, 3, 14, 5, 'T');
  add('cage', g);
}
// harpoon: wooden shaft, barbed iron head, lashed join, a coil of rope
{
  const g = new Grid();
  rball(g, 15, 18, 4, 3, 0, (x, y, u, v) => { const r = u * u + v * v; return Math.abs(r - .55) < .3 ? (u + v < 0 ? 't' : 'T') : '.'; });
  band(g, 2, 22, 14, 10, 2.2, WD);
  g.line(8, 16, 12, 18, 't');
  band(g, 14, 10, 18, 6, 1.6, 'iI');
  g.poly([[22, 1], [16, 4], [18, 6], [19, 8]], (x, y) => x + y < 23 ? 's' : 'I');
  // barbs swept back
  stamp(g, 15, 7, ['i.', 'Ij']); stamp(g, 17, 9, ['.I', 'jj']);
  stamp(g, 13, 10, ['tT', 'Tt']); g.set(12, 11, 't');
  add('harpoon', g);
}
// needle and thread: a big steel needle pointing up-right, red thread through the eye in a loose loop
{
  const g = new Grid();
  band(g, 4, 20, 20, 4, 1.8, 'si', .3); g.set(21, 3, 'i'); g.set(3, 21, 'I'); g.set(4, 21, 'I');
  g.set(5, 19, 'k'); g.set(6, 18, 'k'); // eye
  const th = [[5, 19], [6, 21], [9, 22], [13, 21], [16, 19], [18, 16], [17, 13], [14, 12], [12, 14], [13, 17], [16, 18]];
  for (let i = 0; i < th.length - 1; i++) { g.line(th[i][0], th[i][1], th[i + 1][0], th[i + 1][1], i % 2 ? 'R' : 'r'); }
  g.line(4, 18, 2, 15, 'r'); g.set(2, 14, 'R');
  g.set(5, 19, 'r');
  add('needle', g);
}
// chisel: a turned wooden handle with a mushroomed end, brass ferrule, a flat steel blade with a bright bevel
{
  const g = new Grid();
  band(g, 3, 21, 10, 14, 3.8, WD, .4);
  stamp(g, 1, 21, ['W.', 'WW']); g.set(2, 20, 'w');
  for (const [x, y] of [[5, 18], [7, 16]]) g.set(x, y, 'W');
  band(g, 10.5, 13.5, 11.5, 12.5, 4.2, 'yoO');
  band(g, 12, 12, 18, 6, 2.6, 'siIj');
  band(g, 18, 6, 20.5, 3.5, 3.6, 'siIj');
  band(g, 20.5, 3.5, 21.2, 2.8, 3.6, 'ss');
  add('chisel', g);
}
// lockpicks: a ring holding a hook pick, a rake and a tension wrench, leather-wrapped grips
{
  const g = new Grid();
  rball(g, 6, 17.5, 4.2, 4, 0, (x, y, u, v) => { const r = u * u + v * v; return r > .5 ? (u + v < 0 ? 'i' : 'j') : '.'; });
  // hook pick
  band(g, 8, 13, 10, 11, 2, 'lL'); band(g, 10, 11, 19, 3, 1, 'i'); stamp(g, 19, 2, ['ss', '.s']);
  // rake
  band(g, 10, 15, 12, 13, 2, 'lL'); band(g, 12, 13, 18, 8, 1, 'I'); stamp(g, 17, 6, ['.s.s', 's.s.', 'ss..']);
  // tension wrench
  band(g, 9, 17, 18, 15, 1, 'I'); stamp(g, 18, 13, ['i', 'i', 'I']);
  g.set(8, 14, 'I'); g.set(9, 16, 'I');
  add('lockpick', g);
}
// gardening trowel: leaf-shaped steel blade with a centre ridge and a bit of soil, wooden handle
{
  const g = new Grid();
  band(g, 3, 21, 8, 16, 3.2, WD, .4); g.set(5, 19, 'y');
  band(g, 8, 16, 11, 13, 1.4, 'IIj');
  rball(g, 15.2, 8.8, 7.6, 4, -45, (x, y, u, v) => (v < -.35 ? 's' : v < .2 ? 'i' : v < .6 ? 'I' : 'j'));
  stamp(g, 20, 2, ['ii', 'i.']); g.set(21, 2, 'i');
  g.line(11, 13, 19, 5, 'I');
  for (const [x, y] of [[19, 7], [20, 5], [18, 8], [21, 4]]) over(g, [[x, y]], 'W'); g.set(19, 6, 'w');
  add('trowel', g);
}
// pestle and mortar: an empty, heavy stone bowl on a foot, the stone pestle leaning out of it
{
  const g = new Grid();
  // foot
  g.poly([[6, 18], [17, 18], [18, 21], [5, 21]], (x, y) => y === 21 ? '5' : x < 8 ? '3' : x > 15 ? '5' : '4');
  // bowl body (below the rim)
  rball(g, 11.5, 11, 9.4, 8.2, 0, (x, y, u, v, nx, ny) => y < 11 ? '.' : (v > .82 ? '5' : nx < -.55 ? '2' : nx < 0 ? '3' : nx < .6 ? '4' : '5'));
  // rim and the hollow inside
  rball(g, 11.5, 10.5, 9.4, 3.2, 0, (x, y, u, v) => { const r = u * u + v * v; if (r > .55) return v < 0 ? '1' : (u < -.3 ? '2' : '3'); return v < -.1 ? '5' : v < .4 ? '4' : '3'; });
  // stone pestle: a rounded knob at the top, thickening toward the bowl
  band(g, 11, 11, 17.4, 4.6, 3, '1234', 0); band(g, 10.5, 11.5, 14, 8, 4, '1234', 0);
  rball(g, 18.4, 3.6, 2.4, 2.4, 0, '12345');
  // the front of the rim passes over the pestle's foot
  rball(g, 11.5, 10.5, 9.4, 3.2, 0, (x, y, u, v) => { const r = u * u + v * v; return r > .55 && v > .3 ? (u < -.3 ? '2' : '3') : g.get(x, y); });
  // a chip and a few pits in the stone
  for (const [x, y] of [[6, 15], [9, 17], [15, 15]]) g.set(x, y, '5'); g.set(5, 14, '1');
  add('pestle', g, '#a8a39c');
}
// snare: a whittled peg in a grass tuft, a twisted cord running to an open noose loop
{
  const g = new Grid();
  band(g, 5, 20, 7, 6, 2.6, WD, 0); stamp(g, 5, 4, ['hw', 'hW']); g.set(6, 21, 'W'); g.set(6, 22, 'W');
  stamp(g, 5, 8, ['tT']);
  g.line(7, 8, 11, 12, 't'); g.line(8, 8, 11, 11, 'T');
  rball(g, 15.5, 13.5, 5.4, 5, 0, (x, y, u, v) => { const r = u * u + v * v; return r > .62 ? (u + v < 0 ? 't' : 'T') : '.'; });
  stamp(g, 10, 11, ['Tt', 'tT']);
  // grass
  for (const [x, y, h] of [[3, 22, 3], [4, 22, 2], [8, 22, 3], [9, 22, 2], [13, 22, 2], [18, 22, 3], [19, 22, 2]]) { for (let j = 0; j < h; j++) g.set(x + (j === h - 1 ? (x % 2 ? 1 : -1) : 0), y - j, j ? 'g' : 'G'); }
  add('snare', g);
}
// box trap: a plank box whose gate door is raised up between two guide posts, a string from the gate to the carrot inside
{
  const g = new Grid();
  // right side face, going back
  g.poly([[15, 11], [21, 7], [21, 18], [15, 22]], 'W');
  for (const k of [0, 4]) g.line(15, 15 + k, 21, 11 + k, 'w');
  // top face
  g.poly([[2, 11], [8, 7], [21, 7], [15, 11]], (x, y) => y === 7 ? 'h' : 'w');
  g.line(9, 9, 19, 9, 'W');
  // front: frame round a dark mouth, the back wall deeper in, the carrot
  g.poly([[2, 11], [15, 11], [15, 22], [2, 22]], (x, y) => y === 11 ? 'h' : x < 4 ? 'h' : y > 20 ? 'W' : 'w');
  for (let y = 11; y <= 22; y++) g.set(15, y, 'W');
  g.rect(4, 13, 10, 8, 'k'); g.rect(6, 15, 6, 4, 'W');
  stamp(g, 6, 17, ['gG...', '.ZZZX', '..XX.']);
  // guide posts standing up at each side of the mouth, the gate raised between them
  for (const x of [2, 13]) for (let y = 2; y <= 12; y++) { g.set(x, y, 'h'); g.set(x + 1, y, 'W'); }
  for (let y = 3; y <= 8; y++) for (let x = 4; x <= 12; x++) g.set(x, y, y === 3 ? 'h' : y === 8 ? 'W' : x % 3 === 0 ? 'W' : 'w');
  g.set(2, 1, 'h'); g.set(3, 1, 'w'); g.set(13, 1, 'h'); g.set(14, 1, 'w');
  // trigger string from the gate down to the bait
  g.line(8, 9, 8, 16, 'q'); g.set(8, 10, 't'); g.set(7, 17, 'q');
  add('boxtrap', g);
}
// saw: a wooden D-handle with brass screws, a tapering steel blade with a toothed edge and a hanging hole
{
  const g = new Grid();
  const ax = .588, ay = -.809, nx = .809, ny = .588; // along the blade, and out toward the teeth
  g.poly([[8, 9], [19, 2], [21.5, 3], [22, 6], [14, 17]], (x, y) => { const d = (x - 8) * nx + (y - 9) * ny; return d < 2 ? 's' : d < 4.5 ? 'i' : 'I'; });
  for (let i = 0; i <= 13; i++) { const x = 14 + ax * i * .99 + nx * .9, y = 17 + ay * i * .99 + ny * .9; if (i % 2 === 0) g.set(Math.round(x), Math.round(y), 'j'); }
  g.set(19, 5, 'k');
  stamp(g, 2, 11, [
    '...hhhh..',
    '..hwwwwh.',
    '.hwkkkwwW',
    '.hwkkkwW.',
    '.hwkkwwW.',
    '.hwwwwW..',
    '..hwwW...',
    '..hwW....',
    '.hwwW....',
    'hwwW.....',
    'wWW......',
  ]);
  g.set(10, 13, 'y'); g.set(9, 16, 'y');
  add('saw', g);
}
// nails: two square-headed iron nails crossed, and a short bent one in front
{
  const g = new Grid();
  const nail = (x0, y0, x1, y1, w = 2) => {
    band(g, x0, y0, x1, y1, w, 'iI');
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    g.set(Math.round(x1 + ux * .9), Math.round(y1 + uy * .9), 'I');
    band(g, x0 - uy * 2.6, y0 + ux * 2.6, x0 + uy * 2.6, y0 - ux * 2.6, 2.2, 'sij');
  };
  nail(19, 18, 5, 4);
  nail(4, 19, 19, 4);
  // the bent one
  band(g, 9, 21, 15, 21, 1.8, 'iI'); band(g, 15, 21, 18, 18, 1.8, 'iI'); g.set(19, 17, 'I');
  band(g, 9, 19, 9, 22.4, 2, 'sij');
  add('nails', g);
}
// spade (a plain shovel): a straight wooden shaft with a T grip, a steel socket and a broad, round-pointed steel blade
{
  const g = new Grid();
  band(g, 5.5, 18.5, 14, 10, 2.2, WD, 0);
  band(g, 2.6, 17.6, 6.4, 21.4, 2, 'hwW', 0); // T grip
  const O = [15.2, 8.8], u = [.707, -.707], v = [.707, .707];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x - O[0], dy = y - O[1], a = dx * u[0] + dy * u[1], c = dx * v[0] + dy * v[1];
    if (a < 0 || a > 9) continue;
    const ok = a < 4 ? Math.abs(c) <= 4.8 : (c * c) / 23 + ((a - 4) ** 2) / 26 <= 1;
    if (!ok) continue;
    g.set(x, y, a < 1 ? (c < 0 ? 's' : 'I') : Math.abs(c - .3) < .55 && a < 6 ? 'I' : c < -2.4 ? 's' : c < .3 ? 'i' : c < 3 ? 'I' : 'j');
  }
  band(g, 13, 11, 15.4, 8.6, 2.4, 'iIj', 0); // socket
  add('spade', g);
}
// shears: sprung sheep shears, a steel bow at the back, leather-wrapped grips, two blades pointing up-right
{
  const g = new Grid();
  rball(g, 4.5, 19, 3.4, 3.4, 0, (x, y, u, v) => { const r = u * u + v * v; return r > .45 ? (u + v < 0 ? 'i' : 'j') : '.'; });
  g.set(6, 16, '.'); g.set(7, 17, '.'); g.set(7, 16, '.');
  band(g, 6, 16, 11, 11, 2.4, 'lL'); band(g, 8, 18, 13, 13, 2.4, 'lL');
  for (const [x, y] of [[7, 15], [9, 13], [9, 17], [11, 15]]) g.set(x, y, 'q');
  g.poly([[10, 11], [12, 10], [20, 3], [21, 2], [13, 13]], (x, y) => x + y < 21 ? 's' : 'i');
  g.poly([[12, 13], [14, 14], [21, 7], [22, 6], [15, 11]], (x, y) => x + y < 25 ? 'i' : 'I');
  g.line(12, 12, 20, 4, 'I');
  add('shears', g);
}
// spyglass: three brass draws, the widest wrapped in stitched leather, a glinting lens at the far end
{
  const g = new Grid();
  band(g, 2, 21, 6, 17, 2.4, 'yoO', .3);
  band(g, 6, 17, 11, 12, 3.4, 'Yyo', 0); band(g, 6.5, 16.5, 7, 16, 3.8, 'oOO');
  band(g, 11, 12, 19, 4, 4.6, 'llL', 0);
  band(g, 11, 12, 12, 11, 5, 'yoO'); band(g, 18, 5, 20, 3, 5.2, 'Yyo');
  for (const [x, y] of [[14, 8], [15, 9], [16, 7], [17, 8]]) g.set(x, y, 'q');
  rball(g, 20.6, 2.4, 1.6, 1, -45, 'bB'); g.set(20, 2, 's');
  g.set(2, 21, 'O'); g.set(3, 20, 'Y');
  add('spyglass', g);
}
// diving helmet: a brass dome, a caged front porthole of blue glass, a side port, a bolted collar
{
  const g = new Grid();
  stamp(g, 3, 18, ['.oooooooooooooooo.', 'oyyoooooooooooooOO', 'oiooiooooioooioOO.', '.OOOOOOOOOOOOOOOO.'].map(r => r));
  rball(g, 12, 10.5, 8.6, 8.4, 0, 'YyyoO');
  stamp(g, 10, 1, ['oooo', 'yooO']);
  rball(g, 19.6, 11, 1.6, 2.2, 0, (x, y, u, v) => (u * u + v * v > .5 ? 'O' : 'b'));
  rball(g, 11, 11, 5, 5, 0, (x, y, u, v) => { const r = u * u + v * v; if (r > .62) return u + v < 0 ? 'y' : 'O'; return u + v < -.5 ? 'b' : r < .3 && u + v < .2 ? 'b' : 'B'; });
  // cage bars and glint
  g.line(11, 7, 11, 15, 'o'); g.line(7, 11, 15, 11, 'o');
  stamp(g, 8, 8, ['s', '.s']);
  for (const [x, y] of [[11, 6], [6, 11], [16, 11], [11, 16]]) g.set(x, y, 'i');
  g.set(3, 9, 'I'); g.set(3, 10, 'j'); g.set(2, 9, 'I');
  add('divehelm', g);
}
