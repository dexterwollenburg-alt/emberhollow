import { Grid, band, stamp, rball, over } from './s4_lib.mjs';
export const ICONS = {}, FOR = {};
const add = (k, g, col, col2) => { ICONS[k] = { g, col, col2 }; };
const shadeK = (u, v, nx, ny) => { const l = (-nx - ny) * .55 + (1 - Math.min(1, u * u + v * v)) * .35; return l > .55 ? 0 : l > .25 ? 1 : l > -.15 ? 2 : l > -.5 ? 3 : 4; };

// ---------- shrimp: one curled raw shrimp, translucent, with long feelers ----------
function curl(g, cx, cy, R, aHead, aTail, rHead, rTail, n, ramp) {
  for (let i = n - 1; i >= 0; i--) { // tail first, head drawn last on top
    const t = i / (n - 1), a = (aHead + (aTail - aHead) * t) * Math.PI / 180, r = rHead + (rTail - rHead) * t;
    rball(g, cx + Math.cos(a) * R, cy + Math.sin(a) * R, r, r, 0, ramp);
  }
}
const P = (cx, cy, R, deg) => [Math.round(cx + Math.cos(deg * Math.PI / 180) * R), Math.round(cy + Math.sin(deg * Math.PI / 180) * R)];
{
  const g = new Grid();
  // tail fan tucked in at the bottom-left
  stamp(g, 5, 15, ['.4.44', '43345', '4335.', '.45..']);
  curl(g, 12.5, 12, 6, 205, 450, 4.2, 2.2, 9, '12334');
  // segment lines across the back
  for (const d of [250, 280, 310, 340, 10, 40, 70]) { const [x, y] = P(12.5, 12, 6 + 2.6, d), [x2, y2] = P(12.5, 12, 6 + 1, d); g.line(x, y, x2, y2, '4'); }
  for (const d of [250, 280, 310, 340, 10, 40]) { const [x, y] = P(12.5, 12, 6 + 2.4, d - 8); if (g.get(x, y) !== '.') g.set(x, y, '1'); }
  // legs on the inside of the curl
  for (const d of [290, 330, 10, 50]) { const [x, y] = P(12.5, 12, 3.2, d); g.set(x, y, '5'); }
  // feelers sweeping up and over
  g.line(5, 8, 6, 4, '5'); g.line(6, 4, 10, 2, '5'); g.line(10, 2, 15, 1, '5'); g.line(15, 1, 18, 2, '5');
  g.line(4, 9, 3, 5, '4'); g.line(3, 5, 4, 2, '4');
  const [ex, ey] = P(12.5, 12, 6, 205); g.set(ex, ey - 1, 'k'); g.set(ex - 1, ey - 1, 'x');
  g.set(ex - 4, ey + 1, '4'); g.set(ex - 5, ey + 1, '4'); // rostrum
  add('shrimp', g, '#e8958a');
}
// ---------- cooked shrimp: two curled pink-orange prawns on a skewer, white bands, grill char ----------
{
  const g = new Grid();
  band(g, 2, 21, 21, 2, 1.6, 'hW', 0);
  for (const [cx, cy] of [[8, 15], [15, 8]]) {
    curl(g, cx, cy, 3.4, 200, 440, 2.9, 1.6, 7, '12334');
    // white cooked bands across the back
    for (let a = -100; a <= 120; a += 55) { const r = a * Math.PI / 180; g.set(Math.round(cx + Math.cos(r) * 4.6), Math.round(cy + Math.sin(r) * 4.6), 'x'); g.set(Math.round(cx + Math.cos(r) * 3.6), Math.round(cy + Math.sin(r) * 3.6), 'q'); }
    g.set(cx - 1, cy + 1, 'W'); g.set(cx, cy, 'W'); g.set(cx + 1, cy - 1, 'W'); // skewer through the middle
    g.set(cx - 3, cy - 2, 'k');
    over(g, [[cx + 2, cy + 2], [cx + 3, cy + 1]], '5'); // char
  }
  g.set(2, 21, 'W'); g.set(21, 2, 'h'); g.set(20, 3, 'h');
  add('cooked_shrimp', g, '#f0a070', '#ffffff'); FOR.cooked_shrimp = 'cooked_shrimp';
}

// ---------- drumsticks ----------
function drumstick(cooked) {
  const g = new Grid();
  // bone
  band(g, cooked ? 11 : 12, cooked ? 12 : 11, 18, 5, 2.6, 'xqQ');
  rball(g, 19.2, 3.6, 1.8, 1.8, 0, 'xxqQ'); rball(g, 20.4, 5.6, 1.8, 1.8, 0, 'xqQQ');
  // meat
  if (cooked) { rball(g, 8.6, 14.6, 7.4, 5.2, -45, '12345'); rball(g, 12.2, 11.2, 3.4, 2.6, -45, '12345'); }
  else { rball(g, 9, 14, 8, 5.8, -45, '12345'); rball(g, 13, 10.2, 3.8, 3, -45, '12345'); }
  if (cooked) {
    // grill marks across the meat, a crisp glint and a curl of steam
    for (const k of [-4, 0, 4]) for (let i = -6; i <= 6; i++) { const x = 8 + k + i * .7, y = 15 + k + i * -.7; const X = Math.round(x + i * .0), Y = Math.round(y); if (g.get(X, Y) !== '.' && '12345'.includes(g.get(X, Y))) g.set(X, Y, (i + k) % 3 === 0 ? 'W' : '5'); }
    over(g, [[5, 11], [6, 10], [7, 10], [6, 11]], '1'); g.set(5, 12, 'Y');
    g.line(3, 7, 4, 5, 'c'); g.line(4, 5, 3, 3, 'c'); g.set(6, 6, 'c'); g.set(7, 4, 'c');
  } else {
    // pimpled skin and a fatty crease
    for (const [x, y] of [[6, 11], [9, 10], [5, 15], [8, 13], [11, 12]]) if ('23'.includes(g.get(x, y))) g.set(x, y, '1');
    for (const [x, y] of [[9, 18], [10, 17], [11, 16], [12, 15], [13, 14]]) over(g, [[x, y]], '5');
    over(g, [[14, 11], [14, 10], [15, 9]], 'n');
  }
  return g;
}
add('raw_chicken', drumstick(false), '#e9b7a6');
add('cooked_chicken', drumstick(true), '#a5602f');

// ---------- beef steak ----------
function steak(cooked) {
  const g = new Grid();
  // a sirloin: one long straight-ish side with a thick fat cap, the other side rounded
  const top = [[2, 8], [7, 4], [13, 3], [19, 5], [21, 9], [20, 14], [16, 17], [10, 18], [5, 17], [3, 13]];
  g.poly(top.map(([x, y]) => [x, y + 3]), '5');
  g.poly(top.map(([x, y]) => [x, y + 1.5]), '4');
  g.poly(top, (x, y) => { const k = shadeK((x - 12) / 9, (y - 11) / 7, (x - 12) / 9, (y - 11) / 7); return '1233'[Math.min(3, k)] || '3'; });
  // fat cap: a 2px band along the top edge
  const fat = cooked ? 't' : 'x', fat2 = cooked ? 'T' : 'q';
  for (let x = 2; x < 22; x++) { let y = 0; while (y < 24 && g.get(x, y) === '.') y++; if (y >= 24) continue; g.set(x, y, fat); g.set(x, y + 1, fat); g.set(x, y + 2, fat2); }
  // the fat's side face
  for (let x = 2; x < 6; x++) for (let y = 8; y < 15; y++) if (g.get(x, y) !== '.' && g.get(x - 1, y) === '.') { g.set(x, y, fat2); }
  if (!cooked) {
    // marbling streaks
    for (const [x0, y0, x1, y1] of [[7, 10, 10, 9], [13, 8, 16, 9], [9, 14, 12, 13], [15, 12, 18, 11], [6, 13, 7, 15], [17, 15, 18, 14]]) g.line(x0, y0, x1, y1, 'n');
    for (const [x, y] of [[8, 10], [14, 8], [10, 14], [16, 12]]) g.set(x, y, 'x');
  } else {
    for (let y = 4; y < 20; y++) for (let x = 2; x < 22; x++) { const c = g.get(x, y); if (!'1234'.includes(c)) continue; if ((x + y) % 5 === 0 || (x - y + 40) % 6 === 0) g.set(x, y, (x + y) % 5 === 0 && (x - y + 40) % 6 === 0 ? 'k' : 'W'); }
    g.line(14, 2, 20, 5, 'G'); for (const [x, y] of [[15, 1], [17, 2], [19, 3], [15, 4], [17, 5], [19, 6]]) g.set(x, y, 'g');
    g.set(15, 1, '.'); g.set(16, 1, 'g');
  }
  return g;
}
add('raw_beef', steak(false), '#c9544a');
add('cooked_beef', steak(true), '#8a4a2a');

// ---------- rabbit leg: long hind leg bent at the knee, slim bone foot ----------
function rabbitLeg(cooked) {
  const g = new Grid();
  // long slim hind leg: haunch low-left, shank up-right, then the hock bends and a bare foot bone points right
  band(g, 16, 7, 20, 5, 1.8, 'xqQ'); rball(g, 20.6, 4.8, 1.4, 1.5, 0, 'xqQ'); rball(g, 20.6, 6.4, 1.3, 1.2, 0, 'qQQ');
  band(g, 9, 13, 16, 7, 3.4, '2345', 1);
  rball(g, 7.6, 15.6, 6.4, 4.2, -42, '12345');
  rball(g, 4.5, 18.5, 2.6, 2.4, 0, '12345');
  // the muscle seam down the haunch
  g.line(6, 14, 11, 16, '5'); g.line(11, 16, 12, 13, '4');
  if (cooked) {
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { const c = g.get(i, j); if ('1234'.includes(c) && (i + j) % 4 === 0 && i < 16) g.set(i, j, 'W'); }
    over(g, [[4, 14], [5, 13], [6, 12], [5, 14]], '1'); g.set(4, 15, 'Y');
    // rosemary + garlic clove
    g.line(13, 20, 19, 18, 'G'); for (const [x, y] of [[14, 19], [16, 20], [17, 18], [18, 19], [19, 17], [15, 18]]) g.set(x, y, 'g');
    stamp(g, 17, 12, ['.x.', 'xxq', 'qqQ']);
  } else {
    // silvery membrane streaks
    for (const [x, y] of [[4, 15], [5, 14], [6, 13], [7, 12], [10, 12], [11, 11], [12, 10], [13, 9]]) over(g, [[x, y]], '1');
    for (const [x, y] of [[5, 20], [7, 19], [9, 18], [11, 17]]) over(g, [[x, y]], '5');
  }
  return g;
}
add('raw_rabbit', rabbitLeg(false), '#e0a0a0');
add('cooked_rabbit', rabbitLeg(true), '#b87a4a');

// ---------- grouse: plucked bird with its legs tied (raw); the same bird roasted on a board (cooked) ----------
function bird(g, ramp) {
  rball(g, 10.5, 13.5, 8.4, 6.2, -12, ramp);
  rball(g, 3.6, 12, 2.4, 2.1, 0, ramp); // neck stump
  // two drumsticks lying up-right along the top of the body, ankles tied
  rball(g, 14.4, 9.6, 4.4, 2.4, -38, ramp); rball(g, 16.4, 12.2, 4.4, 2.4, -38, ramp);
  g.line(12, 11, 16, 8, '4'); g.line(14, 14, 19, 10, '5');
  band(g, 17, 7, 20, 4, 1.6, 'xq'); band(g, 19, 10, 21, 7, 1.6, 'qQ');
  stamp(g, 19, 3, ['xx']); stamp(g, 21, 6, ['q']);
  g.line(18, 5, 20, 8, 't'); g.set(19, 7, 'T');
  // folded wing
  g.line(5, 14, 9, 17, '4'); g.line(9, 17, 13, 17, '4');
}
{
  const g = new Grid(); bird(g, '12345');
  for (const [x, y] of [[7, 10], [10, 10], [5, 13], [9, 13], [12, 15], [7, 16]]) if ('23'.includes(g.get(x, y))) g.set(x, y, '1');
  add('raw_grouse', g, '#e8b8a0');
}
{
  const g = new Grid();
  stamp(g, 1, 19, ['hhhhhhhhhhhhhhhhhhhhhh', 'wwwwwwwwwwwwwwwwwwwwww', '.WWWWWWWWWWWWWWWWWWWW.']);
  bird(g, '12345');
  // roast gloss, crisp spots, a crackle line, herbs on the board
  over(g, [[6, 9], [7, 9], [8, 8], [9, 8], [7, 10]], '1'); g.set(8, 9, 'Y'); g.set(13, 8, 'Y');
  for (const [x, y] of [[13, 17], [16, 16], [6, 17], [10, 18], [4, 15], [11, 12]]) over(g, [[x, y]], '5');
  g.set(2, 18, 'g'); g.set(3, 17, 'G'); g.set(1, 18, 'g'); g.set(20, 18, 'g'); g.set(21, 17, 'g'); g.set(21, 18, 'G');
  for (const [x, y] of [[7, 5], [8, 4], [7, 3], [11, 5], [12, 4]]) g.set(x, y, 'c');
  add('cooked_grouse', g, '#b8703a');
}
FOR.raw_chicken = 'raw_chicken'; FOR.cooked_chicken = 'cooked_chicken'; FOR.raw_beef = 'raw_beef'; FOR.cooked_beef = 'cooked_beef';
FOR.raw_rabbit = 'raw_rabbit'; FOR.cooked_rabbit = 'cooked_rabbit'; FOR.raw_grouse = 'raw_grouse'; FOR.cooked_grouse = 'cooked_grouse';

// ---------- raw fish (trout / salmon share this, in their own colour) ----------
{
  const g = new Grid();
  // tail fan at bottom-left
  g.poly([[7, 15], [2, 16], [1, 21], [4, 19], [6, 22], [9, 17]], (x, y) => (x + y) % 3 === 0 ? '5' : '4');
  // body along the diagonal, head up-right
  rball(g, 12.5, 11, 9, 4.4, -38, (x, y, u, v) => v < -.45 ? '5' : v < -.05 ? '4' : v < .3 ? '3' : v < .65 ? '2' : '1');
  // a pale side stripe
  for (let i = -6; i <= 6; i++) { const x = 12.5 + i * .788 + .3, y = 11 - i * .616 + .9; if ('34'.includes(g.get(Math.round(x), Math.round(y)))) g.set(Math.round(x), Math.round(y), '2'); }
  // dorsal + belly fins
  stamp(g, 8, 6, ['.55', '544', '44.']); stamp(g, 15, 14, ['33', '.4']);
  // spots on the back
  for (const [x, y] of [[10, 9], [13, 8], [8, 12], [15, 6], [12, 11]]) over(g, [[x, y]], '5');
  // gill and eye
  g.line(17, 6, 18, 9, '4'); g.set(19, 5, 'x'); g.set(20, 5, 'k'); g.set(21, 6, '5'); g.set(21, 7, '4');
  add('fish', g, '#8fa7b8');
}
// cooked trout: whole fish off the grill, browned with char bars, a lemon slice
{
  const g = new Grid();
  g.poly([[7, 15], [3, 15], [2, 20], [4, 18], [6, 21], [9, 17]], (x, y) => (x + y) % 2 ? '5' : 'W');
  rball(g, 12.5, 11, 9, 4.6, -38, (x, y, u, v, nx, ny) => '12345'[Math.min(4, shadeK(u, v, nx, ny))]);
  // char bars across the body
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const c = g.get(x, y); if (!'12345'.includes(c)) continue; const d = (x * .788 - y * .616); if (Math.abs(((d % 3.2) + 3.2) % 3.2 - 1.6) < .5 && x > 6 && x < 19) g.set(x, y, (x + y) % 2 ? 'k' : 'W'); }
  // crisp fin, cooked white eye
  stamp(g, 8, 6, ['.WW', 'W55', '55.']);
  g.set(19, 5, 'q'); g.set(20, 5, 'x'); g.set(21, 6, '5');
  // lemon slice tucked under the belly
  stamp(g, 15, 15, ['.yyy.', 'yYyYy', 'yyxyy', 'oyYyo', '.ooo.']);
  add('cooked_trout', g, '#c98a4a');
}
// cooked salmon: a thick fillet with white fat lines, browned crust, silver skin and dill
{
  const g = new Grid();
  const face = [[2, 12], [8, 6], [15, 3], [20, 3], [21, 6], [17, 10], [10, 15], [4, 17]];
  g.poly(face.map(([x, y]) => [x + .5, y + 2.6]), 'j');
  g.poly(face.map(([x, y]) => [x + .3, y + 1.4]), '5');
  g.poly(face, (x, y) => { const f = 11 * (x - 3) + 17 * (y - 15); return f < -60 ? '2' : f < 20 ? '3' : '4'; });
  // fat chevrons
  for (const k of [0, 1, 2, 3]) { const x0 = 6 + k * 3.6, y0 = 15 - k * 2.6; const t = new Grid(); t.line(x0, y0, x0 - 1, y0 - 4, 'q'); t.line(x0 - 1, y0 - 4, x0 + 1.5, y0 - 7, 'q'); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (t.get(x, y) === 'q' && '234'.includes(g.get(x, y))) g.set(x, y, 'q'); }
  // seared crust on the top edge
  for (const [x, y] of [[3, 13], [5, 11], [7, 9], [9, 7], [12, 6], [15, 5], [18, 5]]) over(g, [[x, y]], 'W');
  over(g, [[6, 12], [11, 8], [16, 6]], '1');
  // dill
  g.line(15, 13, 20, 12, 'G'); for (const [x, y] of [[16, 12], [18, 14], [19, 11], [20, 13], [17, 14]]) g.set(x, y, 'g');
  add('cooked_salmon', g, '#d07a3a');
}
FOR.cooked_trout = 'cooked_trout'; FOR.cooked_salmon = 'cooked_salmon';
// burnt food: a charred lump with a blackened bone, glowing cracks and smoke
{
  const g = new Grid();
  band(g, 13, 11, 19, 6, 2.4, 'cC'); rball(g, 19.5, 5.3, 1.6, 1.6, 0, 'ccC'); rball(g, 20.6, 7.2, 1.5, 1.5, 0, 'cCC');
  rball(g, 10, 15, 8, 5.6, -20, '12345');
  rball(g, 6.5, 13, 3.4, 3, 0, '12345');
  g.line(6, 15, 9, 17, 'E'); g.line(9, 17, 13, 16, 'e'); g.set(11, 16, 'Z'); g.line(13, 16, 15, 18, 'E');
  g.line(9, 12, 12, 13, 'E'); g.set(10, 12, 'e'); g.set(15, 13, 'X');
  over(g, [[5, 11], [6, 11], [8, 10], [9, 10]], '1');
  // smoke
  for (const [x, y] of [[8, 6], [7, 5], [7, 4], [8, 3], [9, 2], [12, 7], [13, 5], [12, 4], [4, 8], [3, 7]]) g.set(x, y, y < 4 ? 'C' : 'c');
  add('burnt_food', g, '#2b2622');
}
FOR.burnt_food = 'burnt_food';

// ---------- lobster: live one with banded claws (raw); split tail with butter (cooked) ----------
function lobsterBody(g, live) {
  // tail segments down the middle
  for (let i = 0; i < 4; i++) rball(g, 12, 13 + i * 1.9, 3.4 - i * .35, 1.5, 0, '1234');
  stamp(g, 9, 20, ['.4334.', '43.344']); // fan
  rball(g, 12, 9.5, 3.4, 3.8, 0, '12345'); // carapace
  // arms + claws up-left and up-right
  band(g, 10, 8, 7, 6, 1.6, '34'); band(g, 14, 8, 17, 6, 1.6, '34');
  rball(g, 5.2, 4.4, 3, 2.1, -50, '12345'); rball(g, 18.8, 4.4, 3, 2.1, 50, '12345');
  stamp(g, 3, 1, ['44', '.3']); stamp(g, 6, 1, ['44']); stamp(g, 19, 1, ['44', '3.']); stamp(g, 16, 1, ['44']);
  // legs
  for (const y of [11, 13]) { g.line(8, y, 6, y + 2, '4'); g.line(16, y, 18, y + 2, '4'); }
  g.set(11, 7, 'k'); g.set(13, 7, 'k');
  if (live) {
    stamp(g, 6, 5, ['t']); stamp(g, 17, 5, ['t']); g.set(5, 6, 'T'); g.set(18, 6, 'T');
    g.line(11, 6, 8, 3, '5'); g.line(8, 3, 9, 1, '5'); g.line(13, 6, 16, 3, '5'); g.line(16, 3, 15, 1, '5');
    for (const [x, y] of [[11, 9], [13, 11], [12, 15], [10, 17]]) over(g, [[x, y]], '5'); // mottling
  }
}
{ const g = new Grid(); lobsterBody(g, true); add('lobster', g, '#a8503e'); }
{
  const g = new Grid(); lobsterBody(g, false);
  // split tail showing white meat, a pat of butter, parsley
  for (let y = 11; y <= 19; y++) { const w = y > 17 ? 1 : 2; for (let x = 12 - w; x <= 12 + w - 1; x++) g.set(x, y, x === 12 - w ? 'x' : (y % 2 ? 'q' : 'x')); g.set(12 + w, y, '5'); }
  stamp(g, 10, 15, ['Yy', 'yo']);
  g.set(18, 17, 'g'); g.set(19, 16, 'G'); g.set(19, 18, 'g'); g.set(20, 17, 'g');
  over(g, [[11, 8], [10, 9], [4, 3], [17, 3]], '1');
  for (const [x, y] of [[8, 1], [9, 2], [15, 2], [16, 1]]) g.set(x, y, 'c'); // steam
  add('cooked_lobster', g, '#e2552e');
}
FOR.cooked_lobster = 'cooked_lobster';

// ---------- swordfish whole (raw) and a grilled steak (cooked) ----------
{
  const g = new Grid();
  // sail fin
  g.poly([[7, 10], [6, 4], [9, 3], [13, 6], [11, 8]], (x, y) => (x + y) % 4 === 0 ? '4' : '5');
  // crescent tail
  g.poly([[4, 16], [1, 13], [3, 17], [2, 22], [6, 18]], '5');
  rball(g, 11, 12.5, 8.2, 3.6, -42, (x, y, u, v) => v < -.4 ? '5' : v < 0 ? '4' : v < .45 ? '3' : v < .75 ? '2' : 'x');
  // bill
  band(g, 16, 7, 22, 1, 1.2, '4');
  g.set(16, 7, 'x'); g.set(17, 7, 'k');
  stamp(g, 12, 14, ['44', '.4']); // pectoral fin
  g.line(14, 8, 15, 10, '5');
  add('swordfish', g, '#6f86b5');
}
{
  const g = new Grid();
  rball(g, 11.5, 13, 9.6, 6.6, -12, '5'); // thickness
  rball(g, 11.5, 11, 9.6, 6.6, -12, (x, y, u, v) => { const r = u * u + v * v; return r > .8 ? 'j' : r > .62 ? 'I' : '3'; });
  // flesh rings around the backbone
  rball(g, 12, 11, 5.6, 3.6, -12, (x, y, u, v) => { const r = Math.sqrt(u * u + v * v); return Math.abs(r - .9) < .14 ? '2' : g.get(x, y); });
  rball(g, 11, 11, 1.6, 1.4, 0, 'xqQ');
  // grill bars
  for (let y = 4; y < 20; y++) for (let x = 2; x < 22; x++) { const c = g.get(x, y); if ('23'.includes(c) && ((x + y) % 4 === 0)) g.set(x, y, (x + y) % 8 ? 'W' : 'k'); }
  over(g, [[5, 9], [6, 8], [7, 8], [6, 9]], '1');
  // lemon wedge
  stamp(g, 17, 3, ['..yy', '.yYo', 'yyo.']);
  add('cooked_swordfish', g, '#c9925a');
}
FOR.cooked_swordfish = 'cooked_swordfish';

// ---------- bread and honeycomb ----------
{
  const g = new Grid();
  rball(g, 12, 13.5, 10.2, 6.2, -8, '5');
  rball(g, 12, 12, 10, 6, -8, '12344');
  // bottom crust edge
  for (let x = 2; x < 22; x++) for (let y = 15; y < 21; y++) if (g.get(x, y) !== '.' && g.get(x, y - 1) !== '.' && y > 15 + Math.abs(x - 12) * .1 && g.get(x, y + 1) === '.') g.set(x, y, '5');
  // three slashes showing pale crumb
  for (const x0 of [6, 11, 16]) { g.line(x0, 9 + (x0 === 11 ? -1 : 0), x0 + 3, 12 + (x0 === 11 ? -1 : 0), 'p'); g.line(x0 + 1, 9 + (x0 === 11 ? -1 : 0), x0 + 3, 11 + (x0 === 11 ? -1 : 0), 'x'); g.line(x0 - 1, 10 + (x0 === 11 ? -1 : 0), x0 + 2, 13 + (x0 === 11 ? -1 : 0), '4'); }
  // flour dust
  for (const [x, y] of [[5, 8], [9, 7], [14, 6], [19, 9]]) over(g, [[x, y]], 'x');
  add('bread', g, '#c8843c');
}
{
  const g = new Grid();
  // a broken slab of comb with a wax-thick side
  const out = [[3, 6], [9, 4], [15, 5], [20, 7], [21, 13], [18, 18], [10, 19], [3, 17], [1, 11]];
  g.poly(out.map(([x, y]) => [x + .4, y + 1.8]), '4');
  g.poly(out, (x, y) => (x + y < 14 ? '1' : '2'));
  for (let r = 0; r < 6; r++) for (let c = -1; c < 6; c++) {
    const x = 2 + c * 4 + (r % 2) * 2, y = 5 + r * 3;
    const ok = [0, 1, 2].every(i => [0, 1].every(j => '12'.includes(g.get(x + i, y + j)))) && '12'.includes(g.get(x + 3, y)) && '12'.includes(g.get(x - 1, y + 1));
    if (!ok) continue;
    const capped = (r * 5 + c * 3 + 20) % 7 === 2;
    stamp(g, x, y, capped ? ['ppp', 'PPP'] : ['344', '455']);
    if (!capped && r < 2) g.set(x, y, 'Y');
  }
  // honey drip
  stamp(g, 12, 20, ['3', '3', '4']); stamp(g, 6, 19, ['3', '4']);
  // a little bee
  stamp(g, 17, 1, ['.ss..', 'ssbs.', '.yky.', '.kyky', '..yk.']);
  add('honeycomb', g, '#e8a828');
}

// ---------- apple, crab apples, berries, stewed berries ----------
{
  const g = new Grid();
  rball(g, 9, 13.5, 6.4, 7.4, 0, '12345'); rball(g, 14, 13.5, 6.4, 7.4, 0, '12345');
  rball(g, 11.5, 13.8, 8.2, 7.6, 0, '12345');
  // the dip at the top
  g.set(11, 6, '.'); g.set(12, 6, '.'); g.set(11, 7, '4'); g.set(12, 7, '5');
  band(g, 12, 7, 14, 2, 1.2, 'W');
  rball(g, 17.5, 3.6, 3, 1.6, -20, (x, y, u, v) => v < 0 ? 'g' : 'G'); g.line(15, 4, 19, 3, 'G');
  stamp(g, 6, 9, ['.xx', 'x1.', 'x..']);
  for (const [x, y] of [[13, 11], [16, 14], [9, 17], [14, 18]]) over(g, [[x, y]], '2');
  add('apple', g, '#d83a2a');
}
{
  const g = new Grid();
  // forked twig with a leaf
  g.line(12, 2, 11, 7, 'W'); g.line(11, 7, 7, 11, 'W'); g.line(11, 7, 15, 9, 'W');
  rball(g, 16.5, 4.4, 3.4, 1.6, -30, (x, y, u, v) => v < 0 ? 'g' : 'G'); g.line(13, 6, 19, 3, 'G');
  for (const [cx, cy] of [[7, 15], [15.5, 13.5]]) {
    rball(g, cx, cy, 4.6, 4.4, 0, (x, y, u, v, nx, ny) => { const k = shadeK(u, v, nx, ny); return (u + v < -.2) ? '6789'[Math.min(3, k)] : '12345'[k]; });
    g.set(Math.round(cx) - 2, Math.round(cy) - 2, 'x');
    g.set(Math.round(cx) + 1, Math.round(cy) + 3, '5');
  }
  add('crab_apple', g, '#c8c050', '#d0482a');
}
{
  const g = new Grid();
  // thorny bramble stem and a serrated leaf
  g.line(18, 2, 14, 7, 'W'); g.line(14, 7, 9, 9, 'W'); g.line(14, 7, 15, 12, 'W'); g.set(16, 4, 'r'); g.set(11, 8, 'r');
  g.poly([[15, 4], [20, 4], [22, 8], [19, 9], [16, 7]], (x, y) => (x - y) > 12 ? 'G' : 'g'); g.line(16, 5, 21, 8, 'G');
  const berry = (cx, cy, rw, rh) => {
    for (let j = -rh; j <= rh; j++) for (let i = -rw; i <= rw; i++) {
      if ((i * i) / (rw * rw + .5) + (j * j) / (rh * rh + .5) > 1) continue;
      const x = cx + i * 2, y = cy + j * 2, lit = i + j < 0;
      const k = Math.max(0, Math.min(3, Math.round(1.5 + (i / (rw + .5) + j / (rh + .5)) * 1.3)));
      stamp(g, x, y, ['1234'[k] + '2345'[k], '2345'[k] + '345'[Math.min(2, k)]]);
    }
  };
  berry(8, 14, 2, 3); berry(15, 15, 2, 2); berry(11, 9, 1, 1);
  add('berries', g, '#5a2a6a');
}
{
  const g = new Grid();
  // clay pot
  rball(g, 11.5, 15, 9, 6.6, 0, '6789');
  stamp(g, 2, 9, ['66666666666666666666', '77777777777777777778']);
  // stew surface with whole berries
  rball(g, 11.5, 9, 8, 1.8, 0, '3');
  for (const [x, y] of [[6, 9], [9, 8], [12, 9], [15, 8], [17, 9]]) stamp(g, x, y, ['14']);
  g.set(8, 10, '4'); g.set(14, 10, '4');
  // drip and a wooden spoon
  stamp(g, 5, 11, ['3', '3', '4']);
  band(g, 14, 9, 20, 2, 1.8, 'hw'); stamp(g, 19, 1, ['h']);
  // steam
  for (const [x, y] of [[7, 6], [6, 5], [7, 4], [11, 6], [12, 5], [11, 4], [12, 3]]) g.set(x, y, 'c');
  // painted band on the pot
  for (let x = 4; x < 20; x++) if (g.get(x, 16) !== '.' && x % 3 === 0) g.set(x, 16, 'q');
  add('stewed_berries', g, '#7a2a4a', '#b0663a');
}
FOR.berries = 'berries'; FOR.crab_apple = 'crab_apple'; FOR.stewed_berries = 'stewed_berries'; FOR.honeycomb = 'honeycomb';
