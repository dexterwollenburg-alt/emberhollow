// helper 7: draws every icon for part7.js with code, then writes the part file
import { Grid } from './grid.mjs';
import fs from 'fs';

const G = () => new Grid();
// oblique box: front face at (x,y,w,h), top face pushed d up-right, right side face
function obox(g, x, y, w, h, d, top, front, side) {
  g.rect(x, y, w, h, front);
  for (let k = 1; k <= d; k++) { g.rect(x + k, y - k, w, 1, top); g.rect(x + w - 1 + k, y - k + 1, 1, h - 1, side); }
  return g;
}
// trade tag, hanging in the bottom-right corner with its string running up-left to (sx, sy)
function tag(g, sx = 15, sy = 15) {
  const T = ['.ppppp', 'pkpPPp', 'pppppe', '.PPPPP'];
  const ox = 17, oy = 18;
  g.line(sx, sy, ox + 1, oy + 1, 't');
  T.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') g.set(ox + i, oy + j, c); }));
  g.set(ox + 1, oy + 1, 'k');
  return g;
}
const D = {}; // key -> { col, col2, g }
const add = (key, col, col2, g) => { D[key] = { col, col2, g }; };

// ---------- plank: one thick board on the diagonal, end grain at the near end ----------
{
  const g = G();
  g.poly([[2, 15], [15, 2], [21, 7], [8, 20]], '3');            // top face
  g.poly([[8, 20], [21, 7], [21, 9], [8, 22]], '5');            // long edge
  g.poly([[2, 15], [8, 20], [8, 22], [2, 17]], '4');            // end grain
  g.line(3, 15, 15, 3, '2'); g.line(4, 15, 15, 4, '2');          // lit edge
  g.line(6, 15, 14, 7, '4'); g.line(9, 15, 17, 7, '4'); g.line(12, 14, 15, 11, '4'); // grain
  g.set(11, 9, '5'); g.set(10, 10, '5'); g.set(11, 10, '4');     // knot
  g.set(4, 17, '3'); g.set(5, 18, '3'); g.set(6, 18, '5'); g.set(4, 16, '5');      // rings on the end
  g.set(17, 6, 'j'); g.set(18, 7, 'j');                          // two nail holes
  add('plank', '#c9965a', null, g);
}
// ---------- wooden chair: 3/4 view, slatted back, seat, four legs ----------
{
  const g = G();
  g.rect(6, 2, 2, 12, '3'); g.rect(6, 2, 1, 12, '2');            // back left post
  g.rect(14, 2, 2, 10, '4'); g.rect(15, 2, 1, 10, '5');           // back right post
  g.rect(6, 2, 10, 2, '2'); g.rect(8, 3, 6, 1, '3');              // top rail
  g.set(6, 1, '2'); g.set(15, 1, '4');                           // finials
  g.rect(9, 5, 1, 6, '3'); g.rect(11, 5, 1, 6, '3'); g.rect(13, 5, 1, 6, '4'); // slats
  g.rect(8, 8, 6, 1, '4');
  g.poly([[4, 13], [16, 13], [19, 10], [7, 10]], '2');           // seat top (in front of back)
  g.rect(4, 13, 13, 2, '4'); g.rect(4, 13, 13, 1, '3');           // seat front edge
  g.poly([[16, 13], [19, 10], [19, 12], [17, 14]], '5');
  g.line(6, 12, 15, 12, '3'); g.line(9, 11, 17, 11, '3');         // seat boards
  g.rect(4, 15, 2, 7, '3'); g.rect(4, 15, 1, 7, '2');             // front legs
  g.rect(15, 15, 2, 7, '4'); g.rect(16, 15, 1, 7, '5');
  g.rect(18, 13, 1, 7, '5');                                       // back right leg
  g.rect(6, 18, 9, 1, '5');                                        // stretcher
  add('f_chair', '#b07a40', null, g);
}
// ---------- nightstand: little cabinet, one drawer with a brass knob, door, candle on top ----------
{
  const g = G();
  obox(g, 4, 10, 12, 11, 3, '2', '3', '5');
  g.rect(4, 10, 12, 1, '2');
  g.rect(5, 11, 10, 3, '4'); g.rect(6, 12, 8, 1, '3'); g.set(10, 12, 'y'); g.set(10, 13, 'O'); // drawer
  g.rect(5, 15, 10, 5, '4'); g.rect(6, 16, 8, 3, '3'); g.set(13, 17, 'y');                       // door panel
  g.rect(4, 21, 2, 1, '5'); g.rect(14, 21, 2, 1, '5'); g.rect(17, 18, 1, 1, '5');               // feet
  // candle in a dish
  g.rect(9, 7, 5, 1, 'o'); g.rect(10, 8, 4, 0, 'O'); g.rect(8, 7, 1, 1, 'y');
  g.rect(10, 3, 2, 4, 'x'); g.set(11, 4, 'q'); g.set(11, 5, 'q'); g.set(11, 6, 'Q');
  g.set(10, 1, 'Z'); g.set(10, 2, 'z'); g.set(11, 2, 'Z');
  g.set(9, 6, 'x');                                                 // wax drip
  add('f_nightstand', '#9a6a3a', null, g);
}
// ---------- crafting bench: low thick bench, big leg vice, mallet and chisel, shavings ----------
{
  const g = G();
  // thick slab top
  g.poly([[1, 12], [18, 12], [22, 8], [5, 8]], '2'); g.line(4, 10, 20, 10, '3');
  g.rect(1, 12, 17, 3, '3'); g.rect(1, 12, 17, 1, '2'); g.rect(1, 14, 17, 1, '4');
  g.poly([[18, 12], [22, 8], [22, 11], [18, 15]], '5');
  g.rect(3, 15, 3, 7, '3'); g.rect(3, 15, 1, 7, '2'); g.rect(14, 15, 3, 7, '4'); g.rect(16, 15, 1, 7, '5'); g.rect(20, 12, 2, 7, '5');
  g.rect(6, 19, 8, 1, '5');
  // a drawer under the top with a brass pull
  g.rect(6, 15, 7, 3, '4'); g.rect(7, 16, 5, 1, '3'); g.set(9, 16, 'y');
  // steel bench vice bolted on the left corner, a block clamped in it, tommy bar
  g.rect(3, 6, 6, 4, 'I'); g.rect(3, 6, 6, 1, 's'); g.rect(3, 7, 1, 3, 'i'); g.rect(8, 7, 1, 3, 'j'); g.rect(5, 5, 2, 5, 'h'); g.set(5, 5, 't'); g.rect(6, 5, 1, 5, 'w');
  g.rect(2, 11, 8, 1, 'j'); g.line(1, 7, 1, 10, 'i'); g.rect(1, 8, 2, 1, 'I');
  // mallet and a coil of twine on the top, shavings
  g.rect(13, 5, 4, 3, 'h'); g.rect(13, 5, 4, 1, 't'); g.rect(16, 5, 1, 3, 'w'); g.line(14, 8, 18, 9, 'W');
  g.ellipse(19.5, 7, 1.8, 1.2, 'T'); g.set(19, 7, 'W'); g.set(19, 6, 't');
  g.set(11, 9, 't'); g.set(12, 10, 'T'); g.set(10, 11, 't');
  add('craft_bench', '#7d5230', null, g);
}
// ---------- bench: long backless bench, four splayed legs ----------
{
  const g = G();
  g.poly([[1, 13], [19, 13], [22, 10], [4, 10]], '2');
  g.line(3, 11, 21, 11, '1');
  g.rect(1, 13, 18, 3, '3'); g.rect(1, 13, 18, 1, '2'); g.rect(1, 15, 18, 1, '4');
  g.poly([[19, 13], [22, 10], [22, 13], [19, 16]], '5');
  g.line(3, 16, 2, 20, '3', 2); g.set(2, 16, '2');                  // legs, splayed
  g.line(16, 16, 17, 20, '4', 2);
  g.line(21, 13, 22, 17, '5');
  g.rect(4, 18, 12, 1, '5');                                        // stretcher
  g.set(3, 14, 'W'); g.set(16, 14, 'W'); g.set(3, 13, '2');         // through-tenon pegs
  g.set(9, 14, '4'); g.set(10, 14, '4');                            // knot
  add('bench', '#c9965a', null, g);
}
// ---------- maple settle: high-backed bench with arms and a red cushion ----------
{
  const g = G();
  g.rect(4, 2, 15, 10, '3');                                        // back panel
  g.rect(4, 2, 15, 1, '1'); g.rect(4, 2, 1, 10, '2'); g.rect(18, 2, 1, 10, '4');
  g.rect(6, 4, 5, 6, '4'); g.rect(12, 4, 5, 6, '4'); g.rect(7, 5, 3, 4, '2'); g.rect(13, 5, 3, 4, '2'); // raised panels
  g.rect(7, 5, 1, 4, '1'); g.rect(13, 5, 1, 4, '1');
  g.set(11, 1, 'y'); g.set(10, 2, 'o'); g.set(11, 2, 'y'); g.set(12, 2, 'o');  // gold crest
  g.rect(2, 13, 19, 3, '6'); g.rect(2, 12, 19, 1, '6'); g.rect(3, 15, 18, 1, '8'); // cushion
  g.rect(2, 12, 19, 1, '6'); g.rect(3, 13, 17, 1, '7'); g.set(7, 13, '9'); g.set(12, 13, '9'); g.set(17, 13, '9');
  g.rect(1, 9, 3, 2, '2'); g.rect(19, 9, 3, 2, '4');                // arms
  g.rect(1, 11, 2, 8, '3'); g.rect(1, 11, 1, 8, '2');
  g.rect(20, 11, 2, 8, '4'); g.rect(21, 11, 1, 8, '5');
  g.rect(3, 16, 17, 2, '4'); g.rect(3, 16, 17, 1, '3');             // seat front
  g.rect(3, 18, 2, 3, '4'); g.rect(18, 18, 2, 3, '5');             // legs
  g.rect(1, 19, 2, 2, '3'); g.rect(20, 19, 2, 2, '5');
  add('f_maple_settle', '#d8a860', '#b8443a', g);
}
// ---------- table: plank top in perspective, turned legs, a runner ----------
{
  const g = G();
  g.poly([[1, 11], [17, 11], [22, 6], [6, 6]], '2');
  g.line(4, 8, 20, 8, '3'); g.line(3, 9, 4, 9, '3'); g.line(2, 10, 19, 10, '3');
  g.rect(1, 11, 17, 2, '4'); g.rect(1, 11, 17, 1, '3');
  g.poly([[17, 11], [22, 6], [22, 8], [18, 13]], '5');
  // runner cloth across the middle, hanging over the front
  g.poly([[8, 11], [11, 11], [16, 6], [13, 6]], 'r'); g.rect(8, 11, 3, 3, 'r'); g.rect(8, 13, 3, 1, 'R'); g.set(9, 14, 'y');
  // legs
  g.rect(2, 13, 2, 9, '3'); g.rect(2, 13, 1, 9, '2'); g.rect(2, 16, 2, 1, '4');
  g.rect(15, 13, 2, 9, '4'); g.rect(16, 13, 1, 9, '5'); g.rect(15, 16, 2, 1, '5');
  g.rect(20, 9, 2, 9, '5');
  g.rect(6, 9, 1, 0, '5');
  add('table', '#c9965a', null, g);
}
// ---------- firepit: ring of stones, crossed logs, flames ----------
{
  const g = G();
  g.ellipse(11.5, 16, 10, 5, '5');                                 // ash bed
  g.ellipse(11.5, 15.5, 7, 3, 'E');
  // logs crossed
  g.line(5, 17, 15, 12, 'w', 2); g.line(5, 16, 15, 11, 'h'); g.set(5, 17, 'W');
  g.line(8, 12, 18, 17, 'w', 2); g.line(8, 11, 18, 16, 'h'); g.set(18, 17, 'W');
  // flames
  g.poly([[7, 15], [9, 7], [10, 10], [12, 3], [14, 9], [15, 6], [17, 15]], 'X');
  g.poly([[9, 15], [10, 10], [11, 11], [12, 6], [13, 11], [14, 9], [15, 15]], 'Z');
  g.poly([[10, 15], [12, 9], [14, 15]], 'z');
  // stones round the front and back
  const st = [[3, 14], [2, 17], [5, 19], [9, 20], [14, 20], [18, 19], [21, 16], [20, 13], [6, 12], [17, 12]];
  st.forEach(([x, y], i) => { g.ball(x, y, 2.2, 1.7, '12345'); });
  add('f_firepit', '#8b8a94', null, g);
}
// ---------- stone hearth: fireplace of dressed stones, arched mouth, mantel, fire and a pot ----------
{
  const g = G();
  g.rect(2, 5, 20, 17, '3');
  g.rect(7, 1, 10, 4, '4'); g.rect(7, 1, 10, 1, '3'); g.rect(7, 1, 1, 4, '2');   // chimney breast
  // stone courses (mortar lines)
  for (let y = 7; y < 22; y += 3) g.rect(2, y, 20, 1, '5');
  for (let y = 5, r = 0; y < 22; y += 3, r++) for (let x = 2 + (r % 2 ? 3 : 0); x < 22; x += 6) { g.set(x, y, '5'); g.set(x, y + 1, '5'); g.set(x + 1, y, '2'); }
  g.rect(2, 5, 1, 17, '2');
  g.rect(1, 9, 22, 2, 'w'); g.rect(1, 9, 22, 1, 'h'); g.rect(1, 10, 22, 1, 'W');   // mantel beam
  // arched mouth
  g.poly([[6, 22], [6, 15], [8, 13], [16, 13], [18, 15], [18, 22]], 'k');
  g.rect(6, 21, 13, 1, 'C');
  g.poly([[8, 21], [10, 16], [11, 18], [12, 14], [14, 18], [16, 21]], 'X');
  g.poly([[9, 21], [12, 16], [15, 21]], 'Z'); g.poly([[11, 21], [12, 18], [13, 21]], 'z');
  g.rect(9, 13, 6, 1, '5'); g.set(12, 12, '1'); g.set(11, 12, '2'); g.set(13, 12, '2');      // keystone
  // candle and jug on the mantel
  g.rect(4, 6, 1, 3, 'x'); g.set(4, 5, 'Z'); g.rect(18, 6, 3, 3, 'l'); g.set(18, 6, 'h'); g.set(21, 7, 'L');
  add('f_stone_hearth', '#b0aba4', null, g);
}
// ---------- iron range: black iron stove, oven door, glowing firebox, stovepipe, kettle ----------
{
  const g = G();
  g.rect(17, 1, 3, 9, '4'); g.rect(17, 1, 1, 9, '3'); g.rect(19, 1, 1, 9, '5'); g.rect(16, 3, 5, 1, '5'); // pipe
  obox(g, 2, 10, 17, 11, 2, '2', '3', '5');
  g.rect(2, 10, 17, 1, '1');
  g.rect(3, 9, 16, 0, '2');
  // oven door with handle
  g.rect(4, 12, 7, 7, '4'); g.rect(5, 13, 5, 5, '5'); g.rect(4, 12, 7, 1, '2'); g.rect(5, 14, 5, 1, 's'); g.rect(5, 14, 1, 1, 'i');
  // firebox with grate
  g.rect(12, 12, 6, 5, 'k'); g.rect(13, 13, 4, 3, 'E'); g.rect(13, 14, 4, 1, 'e'); g.set(14, 14, 'Z'); g.set(15, 15, 'Z');
  g.set(13, 12, '4'); g.set(15, 12, '4'); g.set(17, 12, '4'); g.rect(12, 17, 6, 2, '4'); g.set(13, 18, 'y'); g.set(16, 18, 'y'); // vents & brass
  g.rect(2, 21, 2, 1, '5'); g.rect(17, 21, 2, 1, '5');               // feet
  g.rect(2, 19, 17, 2, '4');
  // copper stewpot with lid on top
  g.rect(5, 5, 8, 4, 'o'); g.rect(5, 5, 2, 4, 'y'); g.rect(11, 5, 2, 4, 'O'); g.rect(5, 8, 8, 1, 'O');
  g.rect(4, 4, 10, 1, 'y'); g.rect(3, 5, 1, 1, 'O'); g.rect(14, 5, 1, 1, 'O');
  g.rect(6, 3, 6, 1, 'o'); g.rect(8, 2, 2, 1, 'O');
  g.set(13, 2, 'x'); g.set(14, 1, 'x'); g.set(12, 1, 'q');                              // steam
  add('f_iron_range', '#55525a', null, g);
}
// ---------- workbench: bench with a pegboard back holding a saw, hammer and square ----------
{
  const g = G();
  g.rect(3, 1, 18, 10, '4'); g.rect(3, 1, 18, 1, '3'); g.rect(3, 1, 1, 10, '3'); g.rect(20, 1, 1, 10, '5');
  for (let y = 3; y < 10; y += 3) for (let x = 5; x < 20; x += 3) g.set(x, y, '5');                  // peg holes
  // saw
  g.poly([[5, 3], [11, 3], [11, 6], [5, 4]], 'i'); g.line(5, 3, 11, 3, 's'); g.rect(11, 3, 2, 3, 'w'); g.set(11, 3, 'h');
  for (let x = 6; x < 11; x += 2) g.set(x, 5, 'I');
  // hammer
  g.rect(15, 3, 1, 6, 'h'); g.rect(14, 2, 4, 2, 'I'); g.rect(14, 2, 4, 1, 'i');
  // try-square
  g.rect(18, 4, 1, 5, 'i'); g.rect(17, 8, 2, 1, 'w');
  // bench top and body
  g.poly([[1, 13], [19, 13], [22, 10], [4, 10]], '2');
  g.rect(1, 13, 19, 2, '3'); g.rect(1, 14, 19, 1, '4');
  g.poly([[19, 13], [22, 10], [22, 12], [20, 14]], '5');
  g.rect(2, 15, 2, 7, '3'); g.rect(2, 15, 1, 7, '2'); g.rect(16, 15, 2, 7, '4'); g.rect(17, 15, 1, 7, '5'); g.rect(21, 12, 1, 7, '5');
  g.rect(4, 18, 12, 2, '4'); g.rect(4, 18, 12, 1, '3');              // lower shelf
  g.rect(6, 16, 3, 2, 'w'); g.rect(6, 16, 3, 1, 'h'); g.rect(10, 17, 2, 1, 'I');   // block and nails on shelf
  g.set(7, 11, 't'); g.set(8, 12, 'T'); g.set(12, 11, 't');            // shavings
  add('workbench', '#8a5a2b', null, g);
}
// ---------- oak workbench and anvil: heavy bench behind, a steel anvil on a stump in front, hot bar ----------
{
  const g = G();
  // oak bench behind, to the right
  g.poly([[8, 7], [20, 7], [22, 4], [10, 4]], '2'); g.line(10, 5, 21, 5, '1');
  g.rect(8, 7, 13, 2, '3'); g.rect(8, 8, 13, 1, '4'); g.poly([[20, 7], [22, 4], [22, 6], [21, 8]], '5');
  g.rect(20, 9, 2, 10, '4'); g.rect(21, 9, 1, 10, '5');
  g.rect(13, 2, 2, 2, 'I'); g.rect(13, 2, 2, 1, 'i'); g.line(15, 3, 19, 2, 'h');      // hammer on the bench
  g.rect(17, 3, 2, 1, 'W');                                                         // tongs handle
  // tree-stump block
  g.rect(5, 17, 12, 5, 'w'); g.rect(5, 17, 2, 5, 'h'); g.rect(15, 17, 2, 5, 'W'); g.rect(5, 17, 12, 1, 't');
  g.set(9, 19, 'W'); g.set(12, 20, 'W'); g.set(10, 21, 'W');
  // anvil, side view: horn left, flat face, waist, broad foot
  g.rect(4, 10, 14, 3, 'I'); g.rect(4, 10, 14, 1, 's'); g.rect(4, 11, 13, 1, 'i'); g.rect(17, 10, 1, 3, 'j');
  g.poly([[1, 10], [4, 10], [4, 13], [3, 12]], 'i'); g.set(1, 10, 's'); g.set(2, 10, 's');  // horn
  g.rect(15, 10, 1, 1, 'j');                                                                // hardy hole
  g.rect(7, 13, 8, 2, 'I'); g.rect(7, 13, 1, 2, 'i'); g.rect(14, 13, 1, 2, 'j');
  g.rect(5, 15, 12, 2, 'I'); g.rect(5, 15, 12, 1, 'i'); g.rect(5, 16, 12, 1, 'j');
  // glowing bar lying on the face
  g.rect(7, 9, 7, 1, 'e'); g.rect(9, 9, 3, 1, 'Z'); g.set(10, 9, 'z'); g.set(6, 9, 'E');
  g.set(12, 7, 'Z'); g.set(14, 8, 'z');                                                     // sparks
  add('f_oak_workbench', '#a8733a', null, g);
}
// ---------- restoration pool: round stone basin, glowing water, sparkles ----------
{
  const g = G();
  g.ellipse(11.5, 14, 10.5, 7, '4'); g.ellipse(11.5, 13, 10.5, 6, '2');
  g.ellipse(11.5, 13.5, 8, 4, '7'); g.ellipse(10.5, 13, 6, 2.6, '6'); g.ellipse(10, 12.5, 3, 1, 'x');
  g.rect(2, 15, 20, 5, '3'); g.rect(2, 19, 20, 1, '4'); g.ellipse(11.5, 19, 10, 2.5, '4'); g.ellipse(11.5, 20, 9, 1.5, '5');
  [[3, 16], [8, 17], [14, 17], [19, 16]].forEach(([x, y]) => { g.set(x, y, '5'); g.set(x, y + 1, '5'); });
  g.rect(2, 15, 20, 1, '2'); g.set(1, 14, '2');
  g.ellipse(11.5, 13.5, 8, 4, (x, y, nx, ny) => g.get(x, y));
  // sparkles rising
  g.set(8, 6, 'x'); g.set(7, 7, '6'); g.set(9, 7, '6'); g.set(8, 8, '6');
  g.set(15, 3, 'x'); g.set(14, 4, '6'); g.set(16, 4, '6'); g.set(15, 5, '6');
  g.set(12, 8, '6'); g.set(17, 9, '6');
  g.set(15, 14, '8'); g.set(16, 13, '8'); g.set(6, 14, '8');
  add('pool', '#b0aba4', '#62d0e8', g);
}
// ---------- larder: tall cupboard, two vented doors, crown moulding, a jar and a ham ----------
{
  const g = G();
  obox(g, 4, 6, 13, 16, 3, '2', '3', '5');
  g.rect(3, 6, 15, 1, '2'); g.rect(3, 7, 15, 1, '4');                 // crown
  g.rect(5, 8, 5, 12, '4'); g.rect(11, 8, 5, 12, '4');                // door frames
  g.rect(6, 9, 3, 10, '3'); g.rect(12, 9, 3, 10, '3');
  // vent holes (diamond pattern)
  [[7, 10], [7, 12], [13, 10], [13, 12]].forEach(([x, y]) => g.set(x, y, 'k'));
  [[6, 11], [8, 11], [12, 11], [14, 11]].forEach(([x, y]) => g.set(x, y, '5'));
  g.set(9, 15, 'y'); g.set(11, 15, 'y');                              // knobs
  g.rect(6, 17, 3, 1, '5'); g.rect(12, 17, 3, 1, '5');
  g.rect(4, 20, 13, 2, '4'); g.rect(4, 21, 2, 1, '5'); g.rect(15, 21, 2, 1, '5');
  // jar on top
  g.rect(7, 1, 4, 4, 'b'); g.rect(7, 1, 4, 1, 'p'); g.rect(10, 2, 1, 3, 'B'); g.set(8, 2, 'x'); g.rect(7, 0, 4, 0, 'P');
  // hanging ham on the side
  g.line(18, 6, 19, 9, 't'); g.ball(20, 12, 2, 3, 'rrRRR'); g.set(19, 10, 'x'); g.set(20, 15, 'x');
  add('larder', '#8a5a2b', null, g);
}
// ---------- oak altar: wooden altar draped in a cloth with an ember emblem, two candles ----------
{
  const g = G();
  g.rect(3, 10, 18, 11, 'w'); g.rect(3, 10, 1, 11, 'h'); g.rect(20, 10, 1, 11, 'W');
  g.rect(2, 9, 20, 2, 'h'); g.rect(2, 10, 20, 1, 'w');
  g.rect(2, 21, 20, 1, 'W'); g.rect(3, 14, 1, 1, 'W');
  // cloth draped down the middle
  g.rect(7, 8, 10, 2, '2'); g.rect(8, 10, 8, 9, '3'); g.rect(8, 10, 1, 9, '2'); g.rect(15, 10, 1, 9, '4');
  g.poly([[8, 19], [16, 19], [12, 22]], '3'); g.set(12, 21, '4'); g.rect(8, 18, 8, 1, 'o');
  // ember emblem
  g.set(12, 12, 'Z'); g.rect(11, 13, 3, 2, 'X'); g.set(12, 13, 'z'); g.set(12, 14, 'Z'); g.set(11, 15, 'E'); g.set(13, 15, 'E'); g.set(12, 15, 'e');
  // candles
  [[4, 3], [18, 3]].forEach(([x, y]) => { g.rect(x, y + 2, 2, 4, 'x'); g.set(x + 1, y + 3, 'q'); g.set(x + 1, y + 4, 'q'); g.set(x, y + 1, 'Z'); g.set(x, y, 'z'); g.rect(x - 1, y + 6, 4, 1, 'o'); });
  // book in the middle
  g.rect(9, 6, 6, 2, 'R'); g.rect(9, 6, 6, 1, 'p'); g.set(12, 6, 'P');
  add('f_oak_altar', '#d8d2c4', null, g);
}
// ---------- maple altar: stepped marble altar with gold trim and a fire bowl ----------
{
  const g = G();
  g.rect(1, 19, 22, 3, '4'); g.rect(1, 19, 22, 1, '2');               // lower step
  g.rect(3, 16, 18, 3, '3'); g.rect(3, 16, 18, 1, '1'); g.rect(20, 16, 1, 3, '4');
  g.rect(5, 9, 14, 7, '3'); g.rect(5, 9, 1, 7, '2'); g.rect(18, 9, 1, 7, '4');
  g.rect(4, 8, 16, 2, '2'); g.rect(4, 8, 16, 1, 'y'); g.rect(4, 9, 16, 1, 'o');  // gold lip
  g.rect(7, 11, 10, 4, '4'); g.rect(8, 12, 8, 2, '2'); g.set(12, 12, 'y'); g.set(11, 13, 'o'); g.set(12, 13, 'y'); g.set(13, 13, 'o'); // inset panel with gold sun
  g.rect(5, 15, 14, 1, 'o');
  // fire bowl
  g.rect(9, 6, 6, 2, 'o'); g.rect(8, 6, 8, 1, 'y'); g.rect(10, 7, 4, 1, 'O');
  g.poly([[9, 6], [10, 2], [11, 4], [12, 0], [13, 4], [14, 2], [15, 6]], 'X');
  g.poly([[10, 6], [12, 2], [14, 6]], 'Z'); g.set(12, 5, 'z'); g.set(12, 4, 'z');
  // little lit corners
  g.set(2, 18, '2'); g.set(21, 18, '4');
  add('f_maple_altar', '#f4e8c8', null, g);
}
// ---------- portal: ring of standing stones round a swirling disc ----------
{
  const g = G();
  g.ellipse(11.5, 11, 9.5, 10, '9');
  g.ellipse(11.5, 11, 7, 7.5, (x, y, nx, ny) => { const a = Math.atan2(ny, nx), r = Math.hypot(nx, ny); const s = Math.sin(a * 2 + r * 7); return r < .25 ? '1' : s > .5 ? '2' : s > -.2 ? '3' : '4'; });
  // stone blocks round the ring
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 10; const x = 11.5 + Math.cos(a) * 8.7, y = 11 + Math.sin(a) * 9.2; g.ball(x, y, 2, 2, 'cccCC'); }
  g.rect(3, 20, 18, 2, 'C'); g.rect(3, 20, 18, 1, 'c');              // base slab
  g.set(11, 2, 'x'); g.set(12, 2, 'c');
  g.set(9, 9, 'x'); g.set(14, 13, '2');
  add('f_portal', '#7fa8ff', '#9a9aa8', g);
}
// ---------- grand portal: tall pointed arch on pillars with gold keystone and runes ----------
{
  const g = G();
  g.poly([[3, 22], [3, 9], [6, 4], [11, 1], [12, 1], [17, 4], [20, 9], [20, 22]], 'C');
  g.poly([[5, 21], [5, 10], [7, 6], [11, 3], [12, 3], [16, 6], [18, 10], [18, 21]], 'c');
  g.poly([[6, 21], [6, 10], [8, 7], [11, 5], [12, 5], [15, 7], [17, 10], [17, 21]], '4');
  g.ellipse(11.5, 13, 5.5, 8, (x, y, nx, ny) => { if (g.get(x, y) !== '4') return g.get(x, y); const a = Math.atan2(ny, nx), r = Math.hypot(nx, ny); const s = Math.sin(a * 2 - r * 8); return r < .22 ? '1' : s > .5 ? '2' : s > -.2 ? '3' : '4'; });
  g.rect(1, 9, 3, 13, 'c'); g.rect(1, 9, 1, 13, 'q'); g.rect(3, 9, 1, 13, 'C');    // pillars
  g.rect(20, 9, 3, 13, 'c'); g.rect(22, 9, 1, 13, 'C');
  g.rect(1, 8, 3, 1, 'y'); g.rect(20, 8, 3, 1, 'o'); g.rect(1, 21, 3, 1, 'o'); g.rect(20, 21, 3, 1, 'O');
  g.rect(10, 1, 4, 3, 'y'); g.rect(11, 1, 2, 1, 'Y'); g.rect(10, 3, 4, 1, 'o'); g.set(11, 2, 'e'); g.set(12, 2, 'Z'); // gold keystone with ember
  [[5, 13], [5, 16], [18, 13], [18, 16], [6, 8], [17, 8]].forEach(([x, y]) => g.set(x, y, '6'));  // runes glow
  g.rect(1, 22, 22, 1, 'C'); g.rect(4, 21, 16, 1, 'c');
  add('f_grand_portal', '#c890ff', '#c890ff', g);
}
// ---------- salvage: driftwood tangle ----------
{
  const g = G();
  g.line(2, 17, 20, 7, '3', 2); g.line(2, 16, 20, 6, '1');
  g.line(4, 6, 19, 19, '4', 2); g.line(4, 5, 19, 18, '2');
  g.line(1, 12, 21, 14, '3', 2); g.line(1, 11, 21, 13, '2');
  g.line(15, 9, 18, 3, '3'); g.line(8, 16, 6, 21, '4'); g.line(7, 9, 4, 9, '4');   // broken twigs
  g.rect(10, 11, 3, 3, 'T'); g.set(10, 11, 't'); g.set(12, 12, 't');                   // rope knot
  g.line(13, 13, 15, 16, 't');
  g.line(5, 13, 3, 18, 'G'); g.line(6, 13, 5, 18, 'g'); g.set(17, 15, 'g'); g.set(18, 16, 'G'); // weed
  g.set(20, 7, '5'); g.set(19, 19, '5'); g.set(2, 17, '5');
  add('salvage_drift', '#a8733a', null, g);
}
// ---------- salvage: sunken skiff, half a rowboat with a hole, barnacles and weed ----------
{
  const g = G();
  g.poly([[1, 9], [22, 9], [19, 17], [14, 20], [5, 20], [2, 15]], '3');
  for (let y = 11; y < 20; y += 3) g.line(2, y, 21, y, '4');
  g.rect(1, 9, 22, 2, '2'); g.rect(1, 9, 22, 1, '1');                         // gunwale
  g.line(18, 5, 22, 9, 'W', 2);                                               // stem post
  g.line(3, 7, 8, 9, 'w'); g.line(3, 6, 6, 8, 'h');                           // broken oar
  g.poly([[10, 12], [14, 11], [15, 15], [12, 17], [9, 15]], 'k'); g.set(10, 12, '5'); g.set(15, 15, '5');  // hole
  g.set(16, 13, '5'); g.set(9, 11, '5');
  [[4, 14], [6, 17], [18, 15], [17, 17]].forEach(([x, y]) => { g.set(x, y, 'q'); g.set(x + 1, y, 'Q'); });   // barnacles
  g.line(7, 18, 8, 22, 'G'); g.line(8, 18, 10, 22, 'g'); g.line(16, 19, 17, 22, 'g');                      // weed
  g.rect(19, 10, 2, 2, 'I'); g.set(19, 10, 'i');                                                          // rusty oarlock
  add('salvage_sunk', '#8a6a4a', null, g);
}
// ---------- salvage: merchant wreck, a split barrel spilling cloth beside a sack ----------
{
  const g = G();
  // a stove-in merchant's chest: dark wood with iron corners, lid torn back, silk and a jug spilling out
  obox(g, 2, 10, 14, 10, 4, '2', '3', '5');
  g.rect(2, 10, 14, 1, '2'); g.rect(2, 10, 1, 10, '2'); g.rect(2, 14, 14, 1, '4'); g.rect(2, 19, 14, 1, '5');
  [[2, 10], [15, 10], [2, 19], [15, 19]].forEach(([x, y]) => { g.set(x, y, 'I'); }); g.set(2, 10, 'i');
  // smashed open top: dark hole, splintered boards
  g.poly([[4, 9], [15, 9], [18, 7], [7, 7]], 'k'); g.line(6, 8, 9, 5, '4'); g.set(10, 4, '2'); g.line(15, 8, 17, 4, '4'); g.set(18, 3, '2');
  g.rect(9, 13, 3, 4, 'k'); g.set(10, 12, 'k'); g.set(11, 17, 'k');                // hole stove in the front
  // purple silk spilling over the front and onto the ground
  g.poly([[5, 8], [9, 8], [8, 14], [6, 18], [3, 22], [1, 22], [3, 17], [5, 13]], 'v'); g.line(7, 9, 5, 16, 'V'); g.line(6, 9, 6, 12, 'n');
  g.line(1, 21, 6, 22, 'V');
  // a clay jug toppled out, coins
  g.ball(14, 7, 2.5, 2.5, 'llLLL'); g.rect(12, 5, 2, 1, 'L'); g.set(13, 6, 'h');
  g.set(18, 21, 'y'); g.set(19, 21, 'o'); g.set(20, 20, 'y'); g.set(17, 20, 'Y');
  g.set(13, 18, 'G'); g.set(14, 19, 'g');                                             // weed
  add('salvage_merchant', '#6b4423', null, g);
}
// ---------- salvage: warship wreck, a cannon on a broken carriage and a pile of shot ----------
{
  const g = G();
  // carriage
  g.poly([[3, 15], [15, 15], [15, 20], [5, 20]], 'w'); g.rect(3, 15, 12, 1, 'h'); g.line(5, 20, 15, 20, 'W');
  g.ball(6, 19, 2.5, 2.5, 'hwwWW'); g.set(6, 19, 'j'); g.ball(14, 19, 2.5, 2.5, 'hwwWW'); g.set(14, 19, 'j');
  g.set(15, 15, 'k'); g.set(15, 16, 'k');                                       // broken corner
  // barrel of the cannon, pointing up-right
  g.line(4, 14, 18, 6, '3', 4); g.line(3, 13, 17, 5, '2'); g.line(5, 16, 19, 8, '5');
  g.ball(4, 15, 2.5, 2.5, '23445'); g.set(2, 16, '4');
  g.ellipse(19, 6, 2, 2.5, '4'); g.ellipse(19.5, 6.5, 1, 1.2, 'k');
  g.line(8, 10, 10, 14, '4'); g.line(13, 8, 15, 12, '4');                       // bands
  g.set(7, 11, '1');
  g.rect(9, 13, 2, 0, 'R');
  // shot
  g.ball(18, 18, 2, 2, 'sIIjj'); g.ball(21, 17, 1.6, 1.6, 'iIIjj'); g.ball(20, 20, 2, 2, 'iIIjj');
  g.set(1, 20, 'G'); g.set(2, 21, 'g');                                          // weed
  g.set(12, 9, 'X'); g.set(16, 6, 'X');                                          // rust
  add('salvage_warship', '#5a5a6a', null, g);
}
// ---------- salvage: treasure galleon, a barnacled chest bursting with gold ----------
{
  const g = G();
  // lid open behind
  g.poly([[3, 4], [19, 4], [21, 9], [3, 10]], 'w'); g.rect(3, 4, 16, 1, 'h'); g.rect(3, 4, 1, 6, 'h');
  g.rect(8, 4, 2, 6, '3'); g.rect(14, 4, 2, 6, '3');
  // coins heaped
  g.ellipse(11.5, 11, 9, 3.5, 'y'); [[5, 10], [9, 9], [13, 10], [17, 11], [11, 11], [7, 12], [15, 12]].forEach(([x, y]) => { g.set(x, y, 'Y'); g.set(x + 1, y, 'o'); });
  g.set(10, 8, 'r'); g.set(11, 8, 'R'); g.set(15, 9, 'b'); g.set(16, 9, 'B');      // gems
  // chest body
  g.rect(2, 13, 20, 9, 'w'); g.rect(2, 13, 20, 1, 'h'); g.rect(2, 13, 1, 9, 'h'); g.rect(21, 13, 1, 9, 'W');
  g.rect(2, 21, 20, 1, 'W');
  g.rect(6, 13, 2, 9, '3'); g.rect(16, 13, 2, 9, '3'); g.rect(6, 13, 1, 9, '2'); g.rect(17, 13, 1, 9, '4');   // gold bands
  g.rect(10, 15, 4, 4, '3'); g.rect(10, 15, 4, 1, '1'); g.set(11, 17, 'k'); g.set(12, 17, 'k'); g.set(11, 18, 'k');   // lock
  g.rect(10, 17, 1, 2, '4');
  [[3, 19], [4, 20], [19, 15], [20, 16], [13, 20]].forEach(([x, y]) => g.set(x, y, 'q'));                       // barnacles
  g.set(3, 18, 'G'); g.set(20, 20, 'g'); g.set(20, 19, 'G');
  add('salvage_galleon', '#c9a23a', null, g);
}
// ---------- cargo crate: slatted shipping crate with rope sling and stencilled anchor ----------
{
  const g = G();
  obox(g, 3, 8, 14, 13, 5, '2', '3', '4');
  // planks on front and top
  g.rect(3, 8, 14, 1, '2'); g.rect(3, 8, 1, 13, '2');
  g.rect(3, 8, 2, 13, '2'); g.rect(15, 8, 2, 13, '4'); g.rect(3, 19, 14, 2, '4'); g.rect(3, 8, 14, 2, '2');
  g.line(5, 10, 14, 18, '4'); g.line(5, 11, 14, 19, '5');                                   // brace
  for (let k = 1; k <= 5; k++) { g.set(3 + k + 4, 8 - k, '3'); g.set(3 + k + 9, 8 - k, '3'); }  // top seams
  for (let k = 1; k <= 4; k++) g.set(17 + k - 1, 13 - k + 1, '5');
  // rope sling: vertical rope over top and down the front
  g.rect(10, 9, 1, 12, 't'); g.rect(11, 9, 1, 12, 'T'); for (let k = 1; k <= 5; k++) g.set(10 + k, 8 - k, 't');
  g.rect(9, 20, 3, 2, 'T'); g.set(9, 20, 't');
  // anchor stencil
  g.set(6, 12, 'k'); g.rect(6, 13, 1, 4, 'W'); g.rect(5, 14, 3, 1, 'W'); g.set(5, 16, 'W'); g.set(7, 16, 'W'); g.set(4, 15, 'W'); g.set(8, 15, 'W');
  // nails
  [[4, 9], [16, 9], [4, 20], [16, 20]].forEach(([x, y]) => g.set(x, y, 'j'));
  add('cargo', '#8a5a2b', null, g);
}
// ---------- cutter: small wooden boat, one mast, tanned gaff sail and a jib, on a wave ----------
{
  const g = G();
  g.poly([[1, 15], [22, 14], [19, 19], [5, 19]], '3'); g.line(1, 15, 22, 14, '1'); g.line(2, 16, 21, 15, '2');
  g.line(4, 18, 20, 17, '4'); g.line(5, 19, 19, 19, '5');
  g.set(1, 14, '2'); g.set(22, 13, '2');
  g.rect(10, 2, 1, 13, 'W');                                                 // mast
  g.poly([[11, 3], [17, 5], [19, 13], [11, 13]], 'X'); g.poly([[11, 3], [17, 5], [18, 9], [11, 8]], 'Z');   // tanned gaff sail
  g.line(11, 3, 17, 5, 'w'); g.line(11, 13, 19, 13, 'w'); g.line(12, 9, 18, 10, 'E');
  g.poly([[9, 3], [9, 13], [3, 13]], 'q'); g.line(9, 3, 3, 13, 'x'); g.line(4, 13, 9, 13, 'Q');            // jib
  g.set(10, 1, 'r'); g.set(11, 1, 'r'); g.set(12, 1, 'R');                   // pennant
  g.line(1, 20, 6, 20, 'b'); g.line(7, 21, 13, 21, 'b'); g.line(14, 20, 21, 20, 'b'); g.set(3, 21, 'B'); g.set(17, 21, 'B');   // waves
  add('boat_cutter', '#a8733a', null, g);
}
// ---------- sloop: painted white hull with a blue stripe, tall mainsail and jib, flag ----------
{
  const g = G();
  g.poly([[1, 14], [22, 14], [18, 20], [4, 20]], '3'); g.rect(1, 14, 22, 1, '1');
  g.line(2, 16, 21, 16, 'B'); g.line(3, 17, 20, 17, 'b');                    // stripe
  g.line(4, 19, 18, 19, '5'); g.line(3, 18, 19, 18, '4');
  g.rect(18, 11, 4, 3, 'w'); g.rect(18, 11, 4, 1, 'h');                       // cabin at the stern
  g.rect(19, 12, 1, 1, 'b');
  g.rect(11, 1, 1, 13, 'W');                                                  // mast
  g.poly([[12, 1], [12, 12], [20, 12]], 'x'); g.line(12, 4, 15, 12, 'q'); g.line(12, 8, 18, 12, 'q');       // mainsail
  g.line(13, 12, 20, 12, 'Q');
  g.poly([[10, 2], [10, 12], [2, 12]], 'q'); g.line(9, 5, 5, 11, 'Q');                                       // jib
  g.line(10, 12, 2, 12, 'Q');
  g.rect(12, 0, 2, 1, 'r'); g.set(14, 0, 'R');                                // flag
  g.rect(5, 15, 1, 1, 'j'); g.rect(8, 15, 1, 1, 'j');                         // portholes
  g.line(1, 21, 7, 21, 'b'); g.line(9, 21, 15, 21, 'B'); g.line(17, 21, 22, 21, 'b');
  add('boat_sloop', '#e8e4d8', null, g);
}
// ---------- millstone: thick round stone, square eye, cut furrows ----------
{
  const g = G();
  g.ellipse(11.5, 13.5, 10.5, 7.5, '5'); g.rect(1, 12, 22, 3, '4');
  g.ellipse(11.5, 11, 10.5, 7.5, (x, y, nx, ny) => (nx + ny < -.9 ? '2' : '3'));
  g.ellipse(11.5, 15, 10.5, 6, (x, y, nx, ny) => g.get(x, y));
  // furrows: curved lines from eye to rim
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3; for (let r = .3; r < .95; r += .06) { const b = a + r * .6; const x = 11.5 + Math.cos(b) * 10.5 * r, y = 11 + Math.sin(b) * 7.5 * r; g.set(x, y, '4'); } }
  g.ellipse(11.5, 11, 3, 2.2, '1'); g.rect(10, 10, 3, 2, 'k'); g.rect(10, 12, 3, 0, 'k'); g.set(13, 11, 'w'); g.set(9, 10, 'w');  // eye with iron rynd
  g.rect(9, 11, 5, 1, 'j'); g.rect(10, 10, 3, 2, 'k');
  g.ellipse(11.5, 11, 10.5, 7.5, (x, y, nx, ny) => (nx * nx + ny * ny > .82 && ny < 0 && nx < .3 ? '1' : g.get(x, y)));
  g.rect(1, 13, 22, 1, '4'); g.rect(3, 16, 18, 1, '5'); g.set(5, 14, '5'); g.set(14, 15, '5');
  add('millstone', '#c89860', null, g);
}
// ---------- carved pillar: scroll capital, fluted shaft, ivy, square base ----------
{
  const g = G();
  g.rect(6, 4, 12, 2, '3'); g.rect(5, 2, 14, 2, '2'); g.rect(5, 2, 14, 1, '1');                 // capital slab
  g.ball(6, 5, 2, 2, '12345'); g.ball(17, 5, 2, 2, '23445'); g.set(6, 5, '4'); g.set(17, 5, '5');  // scrolls
  g.rect(8, 6, 8, 13, '3'); g.rect(8, 6, 1, 13, '1'); g.rect(15, 6, 1, 13, '5');
  for (let x = 10; x < 15; x += 2) g.rect(x, 7, 1, 11, '4');
  g.rect(9, 7, 1, 11, '2'); g.rect(7, 6, 10, 1, '4');
  g.rect(6, 19, 12, 1, '2'); g.rect(5, 20, 14, 2, '3'); g.rect(5, 20, 14, 1, '2'); g.rect(18, 20, 1, 2, '5'); g.rect(5, 21, 14, 1, '4');
  // ivy climbing
  g.line(9, 18, 13, 13, 'G'); g.line(13, 13, 11, 9, 'G');
  [[9, 17], [12, 14], [13, 12], [11, 10], [10, 15]].forEach(([x, y]) => { g.set(x, y, 'g'); g.set(x + 1, y, 'g'); });
  g.set(13, 19, '5'); g.set(14, 3, '5');                                                       // chip
  add('pillar', '#a09ca8', null, g);
}
// ---------- marble bust: 3/4 head with curls on a plinth ----------
{
  const g = G();
  g.rect(6, 19, 12, 3, '3'); g.rect(6, 19, 12, 1, '2'); g.rect(17, 19, 1, 3, '5'); g.rect(6, 21, 12, 1, '4');   // plinth
  g.rect(9, 18, 6, 1, '4');
  g.ellipse(12, 16, 7, 3, '3'); g.ellipse(11, 15.5, 5, 2, '2');                                   // shoulders
  g.rect(10, 11, 4, 4, '3'); g.rect(13, 11, 1, 4, '4');                                            // neck
  g.ball(12, 7.5, 5, 5.5, '12345');                                                                // head
  g.poly([[8, 7], [7, 9], [8, 11], [9, 11]], '3');                                                 // jaw
  // curls on top and back
  [[8, 3], [10, 2], [12, 2], [14, 3], [16, 5], [16, 8], [15, 10]].forEach(([x, y]) => { g.set(x, y, '2'); g.set(x + 1, y, '4'); });
  g.rect(9, 4, 6, 1, '4');
  // face to the left: brow, nose, eye, lips
  g.set(8, 7, '4'); g.set(9, 7, '4'); g.set(7, 8, '2'); g.set(6, 9, '3'); g.set(7, 10, '4'); g.set(8, 11, '4');
  g.set(9, 8, '5'); g.set(13, 8, '4'); g.set(14, 9, '3');                                          // eye, ear
  g.rect(8, 17, 1, 1, '5'); g.line(10, 16, 14, 17, '4');                                           // drape fold
  g.set(15, 15, 'g'); g.set(16, 14, 'G');                                                          // laurel sprig
  add('bust', '#f4f0ec', null, g);
}
// ---------- gargoyle: crouching horned beast with bat wings on a ledge ----------
{
  const g = G();
  g.rect(2, 19, 20, 3, 'C'); g.rect(2, 19, 20, 1, 'c'); g.set(21, 21, 'k');                     // ledge
  // wings
  g.poly([[13, 9], [21, 2], [22, 9], [20, 8], [19, 12], [17, 11], [16, 14]], '4'); g.line(13, 9, 21, 2, '3'); g.line(19, 4, 19, 11, '5');
  g.poly([[8, 9], [2, 3], [1, 10], [3, 9], [4, 13], [6, 12], [8, 14]], '4'); g.line(8, 9, 2, 3, '2'); g.line(4, 5, 4, 12, '5');
  // body hunched
  g.ball(12, 14, 5, 5, '12345');
  g.rect(7, 17, 4, 2, '3'); g.rect(14, 17, 4, 2, '4'); g.rect(6, 18, 2, 1, '2'); g.rect(16, 18, 3, 1, '4');    // feet/claws
  g.set(6, 19, '5'); g.set(8, 19, '5'); g.set(16, 19, '5'); g.set(18, 19, '5');
  // head
  g.ball(11, 8, 4, 3.5, '12345'); g.rect(8, 10, 6, 2, '3'); g.rect(8, 11, 6, 1, '4');           // snout
  g.set(8, 4, '2'); g.set(7, 3, '1'); g.set(14, 4, '3'); g.set(15, 3, '2');                     // horns
  g.set(9, 8, 'e'); g.set(12, 8, 'e'); g.set(9, 7, '5'); g.set(12, 7, '5');                    // glowing eyes
  g.rect(9, 11, 4, 1, 'k'); g.set(9, 12, 'x'); g.set(12, 12, 'x');                              // grinning mouth with fangs
  g.rect(10, 15, 3, 1, '4');
  add('gargoyle', '#7a7684', null, g);
}
// ---------- cloth: a stack of three folded lengths tied with a string ----------
{
  const g = G();
  const fold = (y, w, x0) => { g.rect(x0, y, w, 4, '3'); g.rect(x0, y, w, 1, '1'); g.rect(x0, y + 1, w, 1, '2'); g.rect(x0, y + 3, w, 1, '4'); g.rect(x0 + w - 2, y, 2, 4, '4'); g.set(x0 + w - 2, y, '2'); g.set(x0 + w - 1, y + 3, '5'); };
  fold(16, 19, 2); fold(12, 17, 3); fold(8, 17, 4); fold(4, 15, 5);
  g.rect(2, 20, 19, 1, '5'); g.set(21, 17, '4');
  for (let y = 4; y < 21; y += 4) g.set(3 + (y % 8 ? 3 : 0), y + 2, '4');
  g.rect(11, 4, 1, 17, 't'); g.rect(12, 4, 1, 17, 'T');                                           // string
  g.rect(10, 2, 4, 2, 't'); g.set(9, 1, 'T'); g.set(14, 1, 'T'); g.set(9, 3, 't'); g.set(14, 3, 'T'); // bow
  g.rect(3, 9, 0, 0, '5');
  add('cloth', '#d8cfc0', null, g);
}
// ---------- sailcloth: a heavy canvas roll with rope ties and a brass-ringed corner hanging out ----------
{
  const g = G();
  // the roll, lying across
  g.rect(2, 4, 16, 9, '3'); g.rect(2, 4, 16, 1, '1'); g.rect(2, 5, 16, 2, '2'); g.rect(2, 11, 16, 2, '4'); g.rect(2, 12, 16, 1, '5');
  g.ellipse(18, 8.5, 3, 4.6, '2'); g.ellipse(18.3, 8.5, 2, 3.3, '4'); g.ellipse(18.5, 8.5, 1.2, 2, '2'); g.set(18, 8, '5'); g.set(19, 9, '5');  // spiral end
  g.rect(1, 5, 1, 7, '3');
  // rope lashings
  for (const x of [5, 13]) { g.rect(x, 4, 2, 9, 't'); g.rect(x + 1, 4, 1, 9, 'T'); g.set(x, 4, 'T'); }
  g.line(6, 13, 5, 15, 'T');
  // a length of sail unrolled down the front: seam lines, bolt rope edge and brass grommets
  g.poly([[2, 13], [17, 13], [21, 21], [6, 21]], '2');
  g.line(6, 14, 10, 20, '3'); g.line(11, 14, 15, 20, '3');
  g.line(6, 21, 21, 21, 'T'); g.line(17, 13, 21, 21, '4');
  [[8, 20], [12, 20], [16, 20]].forEach(([x, y]) => { g.set(x, y, 'o'); g.set(x + 1, y, 'y'); });
  g.rect(2, 13, 15, 1, '4');
  add('sailcloth', '#f0ead8', null, g);
}
// ---------- woven rug: flat rug with a gold diamond pattern, fringe, one end rolled ----------
{
  const g = G();
  g.poly([[1, 9], [15, 9], [22, 19], [7, 19]], '3');
  g.line(1, 9, 15, 9, '2'); g.line(2, 10, 15, 10, '4');
  g.poly([[4, 11], [16, 11], [19, 16], [8, 17]], '4'); g.poly([[6, 12], [15, 12], [17, 15], [9, 15]], '3');   // border
  g.poly([[9, 13.5], [12, 12], [15, 13.5], [12, 15]], 'y'); g.set(12, 13, 'o'); g.set(12, 14, 'r');           // medallion
  g.set(6, 13, 'y'); g.set(17, 17, 'y'); g.set(8, 18, 'o'); g.set(18, 12, 'o');
  for (let x = 8; x < 22; x += 2) g.set(x + (x > 20 ? 0 : 0), 20, 'q'); for (let x = 7; x < 22; x += 2) g.set(x, 20, 'Q');
  for (let x = 8; x < 23; x += 2) g.set(x, 21, 'q');
  // rolled end at the back
  g.line(1, 7, 15, 7, '3', 4); g.line(1, 5, 15, 5, '2'); g.line(1, 8, 15, 8, '5');
  g.ellipse(16, 6.5, 2.2, 2.6, '2'); g.ellipse(16, 6.5, 1, 1.4, '4'); g.set(16, 6, '5');
  g.set(4, 6, 'y'); g.set(8, 6, 'y'); g.set(12, 6, 'y');
  add('rug', '#a85a3a', null, g);
}
// ---------- tapestry: hangs from a rod, the ember-flame crest, tasselled hem ----------
{
  const g = G();
  g.rect(1, 2, 22, 2, 'w'); g.rect(1, 2, 22, 1, 'h'); g.set(1, 2, 'y'); g.set(22, 2, 'o'); g.set(0, 2, '.');
  g.line(8, 0, 4, 2, 't'); g.line(15, 0, 19, 2, 't'); g.rect(8, 0, 8, 1, 't');                     // hanging cord
  g.rect(3, 4, 18, 15, '3'); g.rect(3, 4, 1, 15, '2'); g.rect(20, 4, 1, 15, '4');
  g.rect(4, 5, 16, 1, 'o'); g.rect(4, 17, 16, 1, 'o'); g.rect(4, 5, 1, 13, 'o'); g.rect(19, 5, 1, 13, 'o');   // gold border
  // the Emberhollow crest: a tall gold-and-ember flame on a hearthstone, with stars
  g.poly([[8, 15], [9, 10], [10, 12], [12, 6], [14, 11], [15, 9], [16, 15]], 'y');
  g.poly([[9, 15], [10, 12], [11, 13], [12, 9], [13, 13], [14, 12], [15, 15]], 'Z');
  g.poly([[10, 15], [12, 11], [14, 15]], 'z'); g.set(12, 6, 'Y');
  g.rect(7, 15, 10, 2, 'o'); g.rect(7, 15, 10, 1, 'y'); g.set(9, 16, 'O'); g.set(12, 16, 'O'); g.set(15, 16, 'O');
  g.set(6, 8, 'x'); g.set(17, 7, 'x'); g.set(7, 11, 'y'); g.set(17, 11, 'y');                       // stars
  // hem with points and tassels
  for (let x = 3; x < 21; x += 3) { g.rect(x, 19, 3, 1, '3'); g.set(x + 1, 20, '4'); g.set(x + 1, 21, 'y'); g.set(x + 1, 22, 'o'); }
  add('tapestry', '#7a3a5a', null, g);
}

// ================= trade goods (each with the paper tag) =================
// sacks of grain: two tied burlap sacks, wheat ears poking out
{
  const g = G();
  g.ball(14, 12, 6, 7, '12345'); g.rect(12, 3, 4, 3, '3'); g.rect(11, 5, 6, 1, 'T');             // back sack
  g.ball(8, 15, 6.5, 6.5, '12345'); g.rect(6, 6, 4, 3, '3'); g.rect(5, 8, 6, 1, 'T'); g.set(5, 8, 't');  // front sack
  g.line(4, 12, 4, 18, '4'); g.line(11, 12, 12, 17, '4');                                          // folds
  g.line(6, 2, 7, 6, 'G'); g.set(5, 1, 'y'); g.set(6, 1, 'o'); g.set(5, 2, 'y');                   // wheat
  g.line(9, 1, 8, 6, 'G'); g.set(9, 0, 'y'); g.set(10, 1, 'o'); g.set(10, 0, '.'); g.set(9, 1, 'y');
  g.line(14, 1, 13, 4, 'G'); g.set(15, 1, 'y'); g.set(14, 0, 'o'); g.set(15, 0, '.');
  g.rect(6, 15, 4, 3, 'R'); g.set(7, 16, '2'); g.set(8, 16, '2');                                   // stencil mark
  g.set(2, 21, 'y'); g.set(3, 21, 'o');                                                              // spilt grain
  tag(g, 16, 16);
  add('grain_sacks', '#d8c08a', null, g);
}
// bales of wool: a squared fleece bale with fluffy edges, crossed ropes
{
  const g = G();
  obox(g, 2, 9, 14, 11, 5, '1', '2', '4');
  // fluffy edge bumps
  for (let x = 3; x < 16; x += 3) { g.set(x, 20, '3'); g.set(x + 1, 20, '3'); }
  for (let k = 0; k < 5; k++) g.set(2 + k, 8 - k + 1, '1');
  for (let x = 4; x < 19; x += 3) g.ball(x + 1, 4.5 + (x < 8 ? 0 : 0), 1.3, 1.1, '1112');
  g.rect(3, 4, 0, 0, '1');
  for (let y = 11; y < 20; y += 3) for (let x = 4; x < 15; x += 4) { g.set(x + (y % 2), y, '3'); g.set(x + 1 + (y % 2), y, '3'); }
  // rope bindings
  g.rect(6, 9, 1, 11, 'T'); g.rect(12, 9, 1, 11, 'T'); for (let k = 1; k <= 5; k++) { g.set(6 + k, 9 - k, 'T'); g.set(12 + k, 9 - k, 'T'); }
  g.rect(2, 14, 14, 1, 't'); for (let k = 1; k <= 5; k++) g.set(15 + k, 14 - k, 't');
  g.ball(3, 23, 0, 0, '1');
  tag(g, 15, 16);
  add('wool_bales', '#f0ead8', null, g);
}
// smoked fish: two golden-brown fish hung by the tail from a cord loop on a stick
{
  const g = G();
  g.line(1, 2, 21, 2, 'w', 1); g.line(1, 1, 21, 1, 'h');                                          // stick
  const fish = (x, top, len) => {
    g.line(x, 3, x, top, 't');
    g.poly([[x - 2, top], [x + 2, top], [x, top + 2]], '4');                                         // tail
    g.ellipse(x, top + 2 + len / 2, 3, len / 2, (px, py, nx, ny) => (nx < -.4 ? '2' : nx > .5 ? '4' : '3'));
    g.line(x - 1, top + 4, x - 1, top + len - 1, '1');
    for (let y = top + 4; y < top + len; y += 3) g.set(x + 1, y, '5');                              // smoke bands
    g.set(x, top + len + 1, '5'); g.set(x - 1, top + len, '3'); g.set(x + 1, top + len, '4');        // head
    g.set(x - 1, top + len - 1, 'k');
  };
  fish(6, 4, 14); fish(13, 5, 12);
  g.set(18, 5, 'c'); g.set(19, 4, 'C'); g.set(17, 7, 'c');                                          // wisps of smoke
  tag(g, 13, 19);
  add('smoked_fish', '#a86a3a', null, g);
}
// box of candles: open wooden box, candles lying in it, one standing lit
{
  const g = G();
  // candles standing packed in the box, tops showing, the middle one lit
  const cs = [[3, 6], [6, 4], [9, 7], [12, 5], [15, 6]];
  cs.forEach(([x, y], i) => { g.rect(x, y, 3, 13 - y, '2'); g.rect(x, y, 1, 13 - y, '1'); g.rect(x + 2, y, 1, 13 - y, '4'); g.set(x + 1, y, '1'); g.set(x + 1, y - 1, 'k'); });
  g.set(7, 2, 'Z'); g.set(7, 1, 'z'); g.set(6, 2, 'X'); g.set(8, 4, '1'); g.set(5, 4, '2');            // flame on one, wax drip
  // the open wooden box in front
  obox(g, 2, 12, 16, 8, 2, 'h', 'w', 'W');
  g.rect(2, 12, 16, 1, 'h'); g.rect(2, 12, 1, 8, 'h'); g.rect(2, 19, 16, 1, 'W');
  g.set(3, 13, 'j'); g.set(16, 13, 'j'); g.set(3, 18, 'j'); g.set(16, 18, 'j');
  g.rect(7, 14, 6, 3, 'p'); g.rect(7, 16, 6, 1, 'P'); g.set(9, 15, 'R'); g.set(10, 15, 'R');           // label
  tag(g, 16, 16);
  add('candle_boxes', '#f0e0b0', null, g);
}
// iron tools: a pickaxe, hammer and tongs bundled with a strap
{
  const g = G();
  // a pickaxe and a hammer crossed, bound where they cross by a leather strap with a brass buckle
  // hammer: handle from bottom-right up to the top-left, square head across it
  g.line(19, 20, 7, 8, 'w', 2); g.line(18, 20, 6, 8, 'h');
  g.poly([[2, 7], [6, 3], [10, 7], [6, 11]], '3'); g.line(2, 7, 6, 3, '1'); g.line(3, 7, 6, 4, '2'); g.line(6, 11, 10, 7, '5'); g.line(6, 10, 9, 7, '4');
  g.set(2, 7, '2'); g.set(6, 3, '1');
  // pickaxe: handle from bottom-left up to the right, long curved head
  g.line(3, 20, 15, 8, 'w', 2); g.line(3, 19, 14, 8, 'h');
  g.poly([[9, 2], [13, 3], [17, 6], [20, 10], [21, 14], [19, 12], [16, 9], [13, 7], [10, 5], [8, 4]], '3');
  g.line(9, 2, 13, 3, '1'); g.line(13, 3, 17, 6, '2'); g.line(17, 6, 20, 10, '2'); g.line(10, 5, 13, 7, '4'); g.line(16, 9, 19, 12, '5'); g.set(21, 14, '4'); g.set(8, 4, '4');
  g.rect(14, 6, 2, 2, '4'); g.set(14, 6, '2');
  // strap over the crossing
  g.line(9, 12, 13, 16, 'l', 2); g.line(10, 12, 14, 16, 'L'); g.rect(11, 13, 2, 2, 'y'); g.set(12, 14, 'o');
  g.rect(2, 20, 2, 2, 'W');
  tag(g, 15, 17);
  add('iron_tools', '#8b8f99', null, g);
}
// glassware: a tall bottle and a goblet in tinted glass with bright glints
{
  const g = G();
  // bottle
  g.rect(5, 2, 3, 4, '3'); g.rect(5, 1, 3, 1, 'w'); g.rect(5, 2, 1, 4, '2');
  g.ball(6.5, 13, 5, 7.5, '22334'); g.rect(2, 13, 10, 7, '3'); g.ellipse(6.5, 13, 5, 7.5, (x, y, nx, ny) => (nx < -.55 ? '2' : nx > .55 ? '4' : g.get(x, y)));
  g.rect(3, 8, 1, 9, '1'); g.set(4, 9, 'x'); g.rect(2, 19, 10, 1, '4'); g.rect(4, 6, 5, 2, '3');
  g.rect(3, 13, 8, 3, 'p'); g.rect(3, 15, 8, 1, 'P'); g.set(6, 14, 'R'); g.set(7, 14, 'R');          // label
  // goblet
  g.poly([[12, 7], [20, 7], [19, 11], [16, 13], [13, 11]], '3'); g.line(12, 7, 20, 7, '1'); g.set(13, 8, 'x'); g.line(13, 9, 14, 11, '2');
  g.line(18, 8, 18, 10, '4'); g.rect(13, 8, 7, 0, '2');
  g.rect(16, 13, 1, 4, '3'); g.rect(14, 17, 5, 1, '2'); g.set(18, 17, '4');
  tag(g, 17, 16);
  add('glassware', '#8fd0e0', null, g);
}
// casks of ale: a cask on its side on a cradle with a brass tap, frothing tankard on top
{
  const g = G();
  g.ellipse(9.5, 14, 8, 5.5, (x, y, nx, ny) => (ny < -.5 ? 'h' : ny > .5 ? 'W' : 'w'));
  for (let x = 3; x < 17; x += 3) g.line(x, 9, x, 19, 'W');
  g.rect(4, 8, 1, 13, 'I'); g.rect(14, 8, 1, 13, 'I'); g.set(4, 9, 'i'); g.set(14, 9, 'i');
  g.ellipse(17, 14, 2.5, 5, 'h'); g.ellipse(17, 14, 1.4, 3.6, 'w');
  g.rect(18, 14, 3, 1, 'y'); g.set(20, 15, 'o'); g.set(20, 16, '3');                                  // tap and drip
  g.rect(2, 19, 2, 3, 'W'); g.rect(14, 19, 2, 3, 'W'); g.rect(1, 21, 16, 1, 'W'); g.rect(1, 20, 2, 1, 'w');   // cradle
  // tankard on top
  g.rect(7, 3, 6, 6, 'i'); g.rect(7, 3, 1, 6, 's'); g.rect(12, 3, 1, 6, 'I'); g.rect(8, 5, 4, 3, '3'); g.rect(8, 5, 1, 3, '2');
  g.rect(13, 4, 2, 1, 'I'); g.rect(14, 5, 1, 2, 'I'); g.set(13, 7, 'I');
  g.rect(7, 1, 6, 2, 'x'); g.set(6, 2, 'x'); g.set(8, 0, 'x'); g.set(9, 0, 'x'); g.set(11, 2, 'q'); g.set(12, 2, 'q');   // foam
  g.set(9, 13, 'y'); g.set(10, 13, 'o'); g.set(9, 14, 'o');                                            // brand
  tag(g, 17, 17);
  add('fine_ale', '#e8a020', null, g);
}
// dyed cloth: two bolts of dyed fabric rolled on boards, a skein of loose fabric draped over
{
  const g = G();
  // two flat bolts of cloth wound on boards, stacked crosswise; the top one's end hangs down in a wave
  const bolt = (y, a, b, c, d) => {
    g.rect(2, y, 16, 5, b); g.rect(2, y, 16, 1, a); g.rect(2, y + 4, 16, 1, c);
    g.rect(18, y, 2, 5, c); g.rect(19, y + 1, 1, 3, d); g.set(18, y, b);
    g.rect(1, y + 1, 1, 3, 'h'); g.rect(20, y + 1, 1, 3, 'w');                       // board ends
    for (let x = 4; x < 18; x += 4) g.set(x, y + 2, c);
  };
  bolt(12, '6', '7', '8', '9'); bolt(6, '1', '3', '4', '5');
  g.rect(2, 6, 16, 1, '1'); g.rect(2, 7, 16, 1, '2');
  // top bolt's loose end draping over the front in a wave
  g.poly([[3, 11], [11, 11], [12, 15], [10, 19], [11, 21], [5, 21], [6, 18], [4, 15]], '2');
  g.line(5, 12, 6, 16, '1'); g.line(10, 12, 11, 15, '4'); g.line(9, 17, 10, 20, '4'); g.line(5, 21, 11, 21, '4');
  g.set(7, 19, '3'); g.set(8, 14, '3');
  tag(g, 14, 17);
  add('dyed_cloth', '#c04a6a', '#3a6ac0', g);
}
// cheese wheels: two stacked wheels, the top one with a wedge cut out showing holes
{
  const g = G();
  // bottom wheel
  g.ellipse(11, 18, 10, 3.5, '4'); g.rect(1, 14, 21, 4, '3'); g.ellipse(11, 14, 10, 3.5, '2');
  g.rect(1, 14, 1, 4, '2'); g.rect(21, 14, 1, 4, '4');
  g.line(2, 16, 20, 16, 'O');                                                                          // rind band
  // top wheel, a little smaller, sitting back
  g.ellipse(10, 11, 8, 3, '4'); g.rect(2, 7, 17, 4, '3'); g.ellipse(10, 7, 8, 3, '2');
  g.rect(2, 7, 1, 4, '2'); g.rect(18, 7, 1, 4, '4'); g.line(3, 9, 17, 9, 'O');
  g.ellipse(10, 7, 8, 3, (x, y, nx, ny) => (nx < -.2 && ny < .2 ? '1' : '2'));
  g.ellipse(10, 6.6, 2.4, 1, 'O'); g.set(9, 6, 'R'); g.set(10, 6, 'r'); g.set(11, 6, 'R');         // wax seal with ember stamp
  // a cut wedge lying in front at the left, its holes showing
  g.poly([[1, 22], [1, 17], [11, 21]], '2'); g.line(1, 17, 11, 21, '1'); g.rect(1, 17, 1, 6, 'O');
  g.rect(1, 22, 11, 1, '3'); g.set(4, 20, '4'); g.set(6, 21, '4'); g.set(3, 19, '3');
  tag(g, 15, 15);
  add('cheese_wheels', '#f0c850', null, g);
}
// marble goods: a veined marble block with an urn standing beside it
{
  const g = G();
  obox(g, 2, 11, 11, 10, 4, '1', '2', '4');
  g.line(3, 13, 7, 17, '4'); g.line(7, 17, 9, 16, '4'); g.line(9, 16, 12, 20, '4'); g.line(4, 9, 9, 7, '3');   // veins
  g.set(12, 14, '5'); g.set(14, 12, '5');
  // urn
  g.rect(16, 3, 5, 1, '2'); g.rect(17, 4, 3, 2, '3'); g.ball(18.5, 11, 4, 5, '12345'); g.rect(17, 16, 3, 2, '3'); g.rect(16, 18, 5, 1, '2'); g.rect(16, 18, 5, 1, '3');
  g.set(14, 9, '3'); g.set(14, 10, '4'); g.set(22, 9, '4'); g.set(22, 10, '5');                      // handles
  g.set(17, 9, '1'); g.line(16, 12, 20, 12, 'o');                                                     // gold band
  tag(g, 12, 17);
  add('marble_goods', '#eeeae6', null, g);
}
// village lace: a round lace doily with an open pattern and a bobbin on top
{
  const g = G();
  g.ellipse(11, 12, 10, 9, (x, y, nx, ny) => { const r = Math.hypot(nx, ny), a = Math.atan2(ny, nx); if (r > .88) return Math.sin(a * 10) > 0 ? '2' : '.'; if (r > .78) return '3'; if (r > .45) return ((Math.round((a + 4) * 6) + Math.round(r * 10)) % 2) ? '1' : '.'; if (r > .35) return '3'; return r < .15 ? '3' : (Math.round((a + 4) * 3) % 2 ? '2' : '.'); });
  g.set(11, 12, '4');
  // a wooden bobbin with thread lying across
  g.line(13, 4, 20, 9, 'w', 2); g.line(13, 4, 19, 8, 'h'); g.rect(19, 8, 2, 2, 'W'); g.set(13, 3, 'h');
  g.line(15, 5, 17, 7, '2', 2);
  g.line(19, 10, 16, 14, '4');
  tag(g, 15, 15);
  add('village_lace', '#f4f0f0', null, g);
}
// star maps: a navy chart unrolled from a scroll, stars and constellation lines, brass compass
{
  const g = G();
  g.poly([[3, 4], [19, 2], [21, 17], [4, 19]], '3');
  g.poly([[3, 4], [19, 2], [19, 3], [4, 5]], '2');
  g.line(4, 18, 21, 16, '4');
  // rolled ends
  g.line(2, 3, 4, 20, 'p', 2); g.line(1, 3, 3, 20, 'x'); g.line(3, 3, 5, 20, 'P'); g.set(2, 2, 'P'); g.set(4, 21, 'P');
  g.line(19, 1, 21, 18, 'p', 2); g.line(21, 1, 23, 18, 'P'); g.set(22, 18, '.'); g.set(23, 18, '.'); g.set(22, 17, 'P');
  // constellation
  const s = [[7, 7], [10, 9], [13, 7], [15, 11], [12, 14]];
  for (let i = 0; i < s.length - 1; i++) g.line(s[i][0], s[i][1], s[i + 1][0], s[i + 1][1], '2');
  s.forEach(([x, y]) => g.set(x, y, 'Y'));
  g.set(6, 14, 'x'); g.set(17, 5, 'x'); g.set(8, 11, '1'); g.set(17, 14, '1');
  g.ellipse(7.5, 15.5, 2, 2, 'o'); g.set(7, 15, 'Y'); g.set(8, 16, 'O');                               // compass rose
  tag(g, 15, 16);
  add('star_maps', '#2a3e78', null, g);
}

// ---------- write the part file ----------
const FOR = {
  f_firepit: 'f_firepit', f_stone_hearth: 'f_stone_hearth', f_iron_range: 'f_iron_range',
  f_workbench: 'workbench', f_oak_workbench: 'f_oak_workbench', f_pool: 'pool',
  f_oak_altar: 'f_oak_altar', f_maple_altar: 'f_maple_altar', f_portal: 'f_portal', f_grand_portal: 'f_grand_portal',
  f_chair: 'f_chair', f_nightstand: 'f_nightstand', craft_bench: 'craft_bench', f_maple_settle: 'f_maple_settle',
  salvage_drift: 'salvage_drift', salvage_sunk: 'salvage_sunk', salvage_merchant: 'salvage_merchant', salvage_warship: 'salvage_warship', salvage_galleon: 'salvage_galleon', cargo: 'cargo',
  boat_cutter: 'boat_cutter', boat_sloop: 'boat_sloop', sailcloth: 'sailcloth',
  f_bench: 'bench', f_oak_bench: 'bench', f_table: 'table', f_oak_table: 'table', f_maple_table: 'table',
  f_larder: 'larder', f_oak_larder: 'larder', f_maple_larder: 'larder',
  stone_pillar: 'pillar', marble_bust: 'bust',
  wool_cloth: 'cloth', linen_cloth: 'cloth', silk_cloth: 'cloth', woven_rug: 'rug',
  grain_sacks: 'grain_sacks', wool_bales: 'wool_bales', smoked_fish: 'smoked_fish', candle_boxes: 'candle_boxes', iron_tools: 'iron_tools', glassware: 'glassware',
  fine_ale: 'fine_ale', dyed_cloth: 'dyed_cloth', cheese_wheels: 'cheese_wheels', marble_goods: 'marble_goods', village_lace: 'village_lace', star_maps: 'star_maps',
};
// keep a 1-pixel empty border all round
for (const k in D) { const g = D[k].g; for (let i = 0; i < 24; i++) { g.p[0][i] = g.p[23][i] = g.p[i][0] = g.p[i][23] = '.'; } }
let s = "'use strict';\n// part 7: furniture, salvage, boats, cloth, stonework and trade goods\nICON24_ADD({\n";
for (const k in D) { const { col, col2, g } = D[k]; s += g.out(k, ` col: '${col}',${col2 ? ` col2: '${col2}',` : ''}`) + '\n'; }
s += '});\nObject.assign(ICON24_FOR, {\n' + Object.entries(FOR).map(([a, b]) => `  ${a}: '${b}',`).join('\n') + '\n});\n';
fs.writeFileSync('part7.js', s);
console.log(Object.keys(D).length, 'icons');
