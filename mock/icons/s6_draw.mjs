// helper 6: amulets, gems, vials, runes, wards -> part6.js
import { Grid } from './grid.mjs';
import fs from 'fs';
import { GEMS } from './s6_gems.mjs';
const out = [];
const add = (key, g, col, col2) => out.push(g.out(key, col ? ` col: '${col}',${col2 ? ` col2: '${col2}',` : ''}` : ''));
const inHeart = (x, y, cx, cy, s) => { // heart shape test, s = half width
  const nx = (x - cx) / s, ny = (y - cy) / s;
  const a = (nx + .5) ** 2 + (ny + .35) ** 2 < .3, b = (nx - .5) ** 2 + (ny + .35) ** 2 < .3;
  const t = ny >= -.4 && ny <= 1.05 && Math.abs(nx) <= (1.05 - ny) * 1.0 && ny > -.2;
  return a || b || t;
};
const chain = (g, x0, y0, x1, y1, a = 'y', b = 'O') => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) g.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, i % 2 ? b : a); };
const curve = (g, pts, c, w = 1) => { for (let i = 0; i < pts.length - 1; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, w); };
// shaded ellipse ring (band of a ring seen at an angle)
const ringBand = (g, cx, cy, rx, ry, t, ramp) => {
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny;
    const ix = (x - cx) / (rx - t), iy = (y - (cy - t * .45)) / (ry - t), di = ix * ix + iy * iy;
    if (d <= 1 && di > 1) {
      // lit: top-left outer face bright, inner far wall (lower inside) darker
      const l = -nx * .6 - ny * .8;
      const k = ny > .2 && di < 1.6 ? (l > -.3 ? 2 : 3) : l > .55 ? 0 : l > .1 ? 1 : l > -.35 ? 2 : l > -.75 ? 3 : 4;
      g.set(x, y, ramp[k]);
    }
  }
};

// ---------- amulet: gem pendant on a gold chain (gem in 1-5) ----------
{
  const g = new Grid();
  chain(g, 3, 1, 9, 11); chain(g, 20, 1, 14, 11);
  g.rect(10, 10, 4, 2, 'o'); g.set(11, 9, 'y'); g.set(12, 9, 'O'); g.set(10, 10, 'y');
  g.ellipse(11.5, 16.5, 6, 6.5, (x, y, nx, ny) => { const l = -nx - ny; return l > .6 ? 'Y' : l > 0 ? 'y' : l > -.7 ? 'o' : 'O'; });
  g.ball(11.5, 16.5, 4, 4.6, '12345');
  g.set(10, 14, 'x'); g.set(9, 15, '1');
  // claw prongs
  for (const [x, y] of [[7, 12], [16, 12], [7, 21], [16, 21]]) g.set(x, y, 'Y');
  g.set(16, 21, 'o'); g.set(7, 21, 'o');
  // tiny flame filigree on the bail
  g.set(11, 8, 'Z'); g.set(12, 8, 'e');
  add('amulet', g, '#3b5fe0');
}
// ---------- amulet of vigor: heart stone on a leather cord ----------
{
  const g = new Grid();
  curve(g, [[2, 1], [4, 6], [8, 10], [10, 11]], 'l'); curve(g, [[21, 1], [19, 6], [15, 10], [13, 11]], 'L');
  g.set(3, 3, 'L'); g.set(20, 4, 'l');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inHeart(x, y, 11.5, 14, 8.5)) g.set(x, y, 'o');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inHeart(x, y, 11.5, 14, 8.5) && !inHeart(x - 1, y - 1, 11.5, 14, 8.5)) g.set(x, y, 'Y');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inHeart(x, y, 11.5, 14, 8.5) && !inHeart(x + 1, y + 1, 11.5, 14, 8.5)) g.set(x, y, 'O');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inHeart(x, y, 11.5, 14.3, 6.2)) {
    const l = -(x - 10) / 6 - (y - 13) / 7; g.set(x, y, l > .7 ? '1' : l > .2 ? '2' : l > -.4 ? '3' : l > -1 ? '4' : '5');
  }
  g.set(8, 12, 'x'); g.set(9, 12, '1'); g.set(8, 13, '1');
  // pulse line across the heart (vigor)
  g.set(9, 16, '1'); g.set(10, 16, '1'); g.set(11, 14, '1'); g.set(11, 15, '1'); g.set(12, 17, '1'); g.set(12, 16, '1'); g.set(13, 16, '1'); g.set(14, 16, '1');
  g.rect(10, 9, 4, 2, 'y'); g.set(13, 10, 'O'); g.set(13, 9, 'o');
  add('amulet_vigor', g, '#e04848');
}
// ---------- islander's sash: a wide woven band crossing down to a knot, two fringed tails ----------
{
  const g = new Grid();
  // band: from top right down-left to the knot
  g.poly([[16, 1], [21, 4], [11, 15], [6, 11]], (x, y) => { const d = (x + y) - 0; const across = (x - y); return across > 13 ? '2' : across < 1 ? '4' : '3'; });
  g.line(17, 1, 7, 11, '2'); g.line(21, 4, 11, 14, '4');
  // woven stripes across the band
  for (const t of [.2, .45, .7]) { const cx = 19 - t * 11, cy = 2 + t * 11; g.line(cx - 2, cy - 2, cx + 2, cy + 2, 'r'); g.line(cx - 1, cy - 2, cx + 2, cy + 1, 'r'); g.set(cx, cy, 'x'); }
  // tails
  g.poly([[6, 14], [10, 15], [7, 21], [2, 20]], '3'); g.line(6, 15, 3, 20, '2'); g.line(9, 16, 7, 20, '4');
  g.poly([[10, 15], [13, 13], [16, 19], [12, 21]], '4'); g.line(11, 15, 13, 20, '3'); g.line(13, 14, 15, 18, '5');
  // knot
  g.ball(9.5, 13.5, 3.8, 3.4, '12345'); g.set(8, 12, '1'); g.set(7, 13, '2'); g.line(9, 15, 11, 12, '5');
  // fringe
  for (const x of [2, 4, 6]) g.line(x, 20.5, x - .5, 22, x === 4 ? 'T' : 't');
  for (const x of [12, 14, 16]) g.line(x, 20.5, x + .5, 22, x === 14 ? 'T' : 't');
  g.set(5, 18, 'r'); g.set(4, 19, 'x'); g.set(13, 18, 'r'); g.set(14, 19, 'x');
  add('islander_sash', g, '#e0a83a');
}
// ---------- copper ring: hammered band seen tilted, with an ember stamp ----------
{
  const g = new Grid();
  ringBand(g, 11.5, 13, 9.5, 6, 3, '12345');
  for (let x = 4; x < 20; x++) { const ny = Math.sqrt(Math.max(0, 1 - ((x - 11.5) / 9.5) ** 2)); const y = Math.round(13 + ny * 6) + 1; if (y < 24 && g.get(x, y - 1) !== '.') g.set(x, y, x < 8 ? '4' : '5'); }
  g.set(6, 10, '1'); g.set(9, 8, '1'); g.set(15, 8, '2'); g.set(5, 14, '2');
  g.set(9, 19, '5'); g.set(16, 18, '5');
  g.set(12, 18, 'e'); g.set(11, 19, 'Z'); g.set(12, 19, 'e'); g.set(13, 19, 'E'); g.set(12, 20, 'E');
  add('copper_ring', g, '#c8763a');
}
// ---------- slayer ring: dark iron band, fanged claws gripping a blood stone ----------
{
  const g = new Grid();
  ringBand(g, 11.5, 15, 8.5, 6.5, 2.8, 'iIIjj');
  // claw mount on top
  g.poly([[6, 9], [9, 5], [14, 5], [17, 9], [14, 11], [9, 11]], 'j');
  g.ball(11.5, 7, 3.6, 3.2, '12345');
  g.set(10, 5, 'x'); g.set(10, 6, '1');
  // fangs
  g.set(7, 7, 's'); g.set(7, 8, 'i'); g.set(16, 7, 'i'); g.set(16, 8, 'I');
  g.set(8, 3, 'i'); g.set(8, 4, 'i'); g.set(15, 3, 'I'); g.set(15, 4, 'I');
  // notch marks (tally) on band
  g.set(6, 16, 'k'); g.set(7, 18, 'k'); g.set(16, 18, 'k'); g.set(17, 16, 'k');
  add('slayer_ring', g, '#a83c3c');
}
// ---------- bronze torc: thick open twisted neck ring with big knob ends ----------
{
  const g = new Grid();
  for (let a = 0; a < Math.PI * 2; a += .01) {
    const deg = a * 180 / Math.PI; if (deg > 70 && deg < 110) continue;
    for (let r = -1.4; r <= 1.4; r += .5) {
      const x = 11.5 + Math.cos(a) * (8 + r), y = 10.5 + Math.sin(a) * (7 + r);
      const tw = Math.floor(a * 10 + r * .9) % 2; // diagonal twist
      const l = -Math.cos(a) * .7 - Math.sin(a) * .7 - r * .25;
      let k = l > .6 ? 0 : l > 0 ? 1 : l > -.6 ? 2 : 3; k = Math.min(4, k + tw);
      g.set(x, y, '12345'[k]);
    }
  }
  for (const cx of [7, 16]) { g.ball(cx, 19.5, 3, 2.6, '12345'); g.set(cx - 1, 18, '1'); g.set(cx, 20, cx < 12 ? 'e' : 'Z'); }
  add('bronze_torc', g, '#b87a3d');
}
// ---------- pearl necklace: a loop of fat pearls with a gold clasp ----------
{
  const g = new Grid();
  const P = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (.08 + .84 * i / 8); P.push([11.5 - Math.cos(a) * 8.6, 5.5 + Math.sin(a) * 14.5]); }
  P.forEach(([x, y]) => { g.ball(x, y, 2, 2, '23345'); g.set(Math.round(x - .7), Math.round(y - .7), 'x'); });
  g.line(3, 5, 5, 3, 'T'); g.line(20, 5, 18, 3, 'T'); g.line(6, 2, 9, 2, 't'); g.line(14, 2, 17, 2, 't');
  g.rect(10, 1, 4, 3, 'y'); g.set(10, 1, 'Y'); g.set(13, 3, 'O'); g.set(13, 2, 'o'); g.set(11, 2, 'O');
  add('pearl_necklace', g, '#f4f0f0');
}
for (const [k, v] of Object.entries(GEMS)) add(k, v.g, v.col);
// ---------- cinder scale: a glowing dragon-ish scale with ridges ----------
{
  const g = new Grid();
  g.poly([[12, 1], [20, 6], [21, 13], [12, 22], [3, 13], [4, 6]], (x, y) => '3');
  g.poly([[12, 1], [4, 6], [3, 13], [12, 22], [12, 1]], '2');
  g.poly([[12, 1], [20, 6], [21, 13], [12, 22]], '4');
  g.line(12, 2, 12, 21, '5');
  // ridge rings
  for (const r of [[5, 8, 19, 8], [5, 13, 19, 13]]) { g.line(r[0], r[1], 12, r[1] + 4, 'X'); g.line(12, r[1] + 4, r[2], r[3], 'E'); }
  // ember core glowing at the root
  g.ellipse(12, 17, 2.4, 2.2, 'e'); g.set(12, 17, 'z'); g.set(11, 17, 'Z'); g.set(12, 16, 'Z');
  g.set(8, 5, '1'); g.set(7, 6, '1'); g.set(6, 8, '1');
  add('cinder_scale', g, '#ff7a30');
}
// ---------- sea glass: frosted, worn-round pieces ----------
{
  const g = new Grid();
  g.poly([[4, 8], [10, 4], [16, 5], [18, 11], [14, 16], [6, 15]], (x, y) => (x + y < 14 ? '2' : x + y < 24 ? '3' : '4'));
  g.poly([[11, 16], [17, 13], [21, 16], [20, 21], [13, 21]], (x, y) => (x + y < 31 ? '2' : x + y < 36 ? '3' : '4'));
  // frosted rim: lighter edge on top-left, a few frost flecks
  g.line(5, 8, 10, 5, '1'); g.line(12, 16, 16, 14, '1');
  g.set(8, 7, 'x'); g.set(9, 9, '1'); g.set(13, 10, '1'); g.set(15, 18, '1'); g.set(17, 17, 'x');
  g.set(15, 13, '5'); g.set(19, 20, '5');
  add('sea_glass', g, '#8fd0c0');
}

// ---------- vials ----------
const glass = (g, pred, liquidTop, fill) => {
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (pred(x, y)) g.set(x, y, y >= liquidTop ? fill(x, y) : 'i');
};
// vial (water): a slim test vial, cork, water a third full
{
  const g = new Grid();
  const P = (x, y) => (x >= 9 && x <= 14 && y >= 5 && y <= 20) || (x >= 10 && x <= 13 && y === 21);
  glass(g, P, 11, (x, y) => x <= 10 ? '2' : x >= 14 ? '4' : '3');
  for (let y = 5; y < 11; y++) { g.set(9, y, 'i'); g.set(10, y, 's'); g.set(14, y, 'I'); }
  g.set(9, 11, '1'); g.line(10, 11, 13, 11, '1');
  g.line(10, 12, 10, 18, '1');
  g.rect(8, 4, 8, 1, 'i'); g.set(15, 4, 'I'); // lip
  g.rect(10, 1, 4, 3, 'w'); g.set(10, 1, 'h'); g.set(11, 1, 'h'); g.set(13, 3, 'W');
  g.set(12, 14, 'x'); g.set(12, 17, '1');
  add('vial', g, '#9ad0f0');
}
// vial_tonic: tall flask with a long neck and a twine-wrapped neck
{
  const g = new Grid();
  const body = (x, y) => { if (y >= 9 && y <= 21) { const w = y < 12 ? 3 + (y - 9) * 1.5 : 7 - Math.max(0, y - 19); return Math.abs(x - 11.5) <= w; } return false; };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (body(x, y)) { const nx = (x - 11.5) / 7, l = -nx; g.set(x, y, y < 13 ? (l > .3 ? 's' : nx > .5 ? 'I' : 'i') : l > .55 ? '2' : l > -.3 ? '3' : l > -.7 ? '4' : '5'); }
  g.line(6, 13, 17, 13, '2'); g.line(5, 14, 7, 14, '1'); g.line(6, 15, 6, 19, '1'); g.set(7, 16, 'x');
  g.rect(10, 4, 4, 5, 'i'); g.line(10, 4, 10, 8, 's'); g.line(13, 4, 13, 8, 'I');
  g.rect(9, 6, 6, 2, 't'); g.set(14, 7, 'T'); g.set(13, 7, 'T'); g.set(9, 8, 't'); g.set(8, 9, 'T'); // twine
  g.rect(10, 1, 4, 3, 'w'); g.set(10, 1, 'h'); g.set(11, 1, 'h'); g.set(13, 3, 'W'); g.set(13, 2, 'W');
  // paper tag hanging off the twine
  g.rect(15, 9, 3, 3, 'p'); g.set(17, 11, 'P'); g.set(16, 10, 'P');
  add('vial_tonic', g, '#4aa8e0');
}
// vial_draught: round-bellied flask with a short neck and a wax-sealed cork
{
  const g = new Grid();
  g.ball(11.5, 15, 8, 7.5, '12345');
  for (let y = 7; y < 12; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) !== '.') g.set(x, y, x < 10 ? 's' : x > 15 ? 'I' : 'i');
  g.line(5, 12, 18, 12, '2'); g.set(4, 13, '2');
  g.rect(9, 3, 6, 5, 'i'); g.line(9, 3, 9, 7, 's'); g.line(14, 3, 14, 7, 'I');
  g.rect(8, 3, 8, 1, 'i');
  g.rect(9, 1, 6, 2, 'R'); g.set(9, 1, 'r'); g.set(10, 1, 'r'); g.set(9, 1, 'r'); g.set(14, 2, 'R'); g.set(15, 3, 'R'); g.set(8, 3, 'r'); // wax over the cork, dripping
  g.set(15, 4, 'R');
  g.set(7, 14, 'x'); g.set(8, 13, 'x'); g.set(6, 16, '1');
  // bubbles
  g.set(13, 16, '1'); g.set(15, 14, '2'); g.set(12, 19, '2');
  add('vial_draught', g, '#e04848');
}
// vial_brew: squat square bottle, stopper, rope sling, label
{
  const g = new Grid();
  g.rect(4, 8, 16, 14, '3');
  g.rect(4, 8, 2, 14, '2'); g.rect(18, 8, 2, 14, '4'); g.rect(4, 21, 16, 1, '5'); g.set(4, 21, '4');
  g.rect(5, 7, 14, 1, 'i'); g.rect(6, 6, 12, 1, 'i'); g.set(6, 6, 's'); g.set(17, 6, 'I'); g.set(18, 7, 'I');
  g.line(4, 9, 19, 9, '2'); g.set(5, 10, '1'); g.set(5, 11, '1'); g.set(6, 10, 'x');
  g.rect(9, 3, 6, 3, 'i'); g.line(9, 3, 9, 5, 's'); g.line(14, 3, 14, 5, 'I');
  g.rect(8, 1, 8, 2, 'W'); g.rect(8, 1, 3, 1, 'w'); // round stopper
  // label
  g.rect(7, 12, 10, 7, 'p'); g.line(7, 18, 16, 18, 'P'); g.line(16, 12, 16, 18, 'P');
  g.line(9, 14, 14, 14, 'W'); g.line(9, 16, 12, 16, 'w');
  // rope sling over the shoulders
  g.line(4, 10, 9, 5, 't'); g.line(19, 10, 14, 5, 'T');
  add('vial_brew', g, '#b02848');
}
// ember_elixir: teardrop bottle, gold flame stopper, glowing liquid with sparks
{
  const g = new Grid();
  g.ellipse(11.5, 15.5, 7.5, 6.5, (x, y, nx, ny) => { const l = -nx - ny; return ny < -.45 ? (nx < -.2 ? 's' : nx > .4 ? 'I' : 'i') : l > .7 ? '1' : l > .1 ? '2' : l > -.6 ? '3' : l > -1 ? '4' : '5'; });
  g.poly([[9, 10], [11, 5], [12, 5], [14, 10]], (x, y) => x < 11 ? 's' : x > 12 ? 'I' : 'i');
  g.rect(9, 5, 6, 1, 'o'); g.set(9, 5, 'y'); g.set(14, 5, 'O');
  // gold flame stopper
  g.set(11, 4, 'y'); g.set(12, 4, 'o'); g.set(10, 3, 'Y'); g.set(11, 3, 'y'); g.set(12, 3, 'o'); g.set(13, 3, 'O'); g.set(11, 2, 'Y'); g.set(12, 2, 'y'); g.set(12, 1, 'y'); g.set(10, 2, 'y');
  // flame inside glowing
  g.set(11, 17, 'z'); g.set(12, 17, 'z'); g.set(11, 16, 'z'); g.set(12, 15, 'Z'); g.set(11, 18, 'Z'); g.set(12, 18, 'Z'); g.set(10, 17, 'Z'); g.set(13, 17, 'e'); g.set(13, 16, 'e');
  // sparks
  g.set(8, 19, 'z'); g.set(15, 14, 'z'); g.set(7, 14, 'Z');
  g.set(6, 13, 'x');
  add('ember_elixir', g, '#ff8a3a');
}
// ink: squat inkpot with a quill
{
  const g = new Grid();
  g.ellipse(11, 16.5, 8, 5.5, (x, y, nx, ny) => { const l = -nx - ny; return l > .9 ? '1' : l > .3 ? '2' : l > -.4 ? '3' : l > -1 ? '4' : '5'; });
  g.rect(3, 17, 17, 4, '3'); g.rect(3, 17, 2, 4, '2'); g.rect(17, 17, 3, 4, '4'); g.rect(4, 21, 15, 1, '5');
  g.rect(7, 10, 8, 2, 'C'); g.rect(6, 9, 10, 1, 'c'); g.set(15, 10, 'j'); g.set(15, 11, 'j'); // neck
  g.rect(8, 9, 6, 1, 'k');
  g.set(5, 13, 'x'); g.set(5, 14, '1');
  // paper label band
  g.rect(3, 17, 17, 2, 'p'); g.line(3, 18, 19, 18, 'P'); g.set(19, 17, 'P');
  // quill
  g.line(12, 9, 19, 1, 'x'); g.line(14, 8, 21, 1, 'p'); g.line(13, 7, 18, 1, 'p'); g.line(15, 8, 21, 2, 'P');
  g.set(12, 9, 'k'); g.set(11, 10, 'k');
  g.line(14, 6, 19, 1, 'x');
  add('ink', g, '#1a1a2a');
}

// ---------- runes: shared carved stone, own glyph each (glyph in 1-5, glowing) ----------
const stone = () => {
  const g = new Grid();
  g.poly([[5, 2], [17, 1], [21, 5], [22, 17], [18, 22], [5, 22], [2, 18], [2, 6]], (x, y) => { const l = -(x - 12) / 10 - (y - 12) / 10; return l > .8 ? 'i' : l > .1 ? 'c' : l > -.8 ? 'C' : 'j'; });
  g.set(21, 6, '.'); g.set(20, 4, 'C'); g.set(4, 21, 'C'); // chip
  g.set(18, 21, 'j'); g.set(17, 21, 'j');
  return g;
};
const glyph = (key, rows, col) => {
  const g = stone(); const oy = 12 - Math.floor(rows.length / 2), ox = 12 - Math.floor(rows[0].length / 2);
  // glow halo then the cut
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) if (g.get(ox + x + a, oy + y + b) !== '1' && !(rows[y + b] && rows[y + b][x + a] && rows[y + b][x + a] !== '.')) g.set(ox + x + a, oy + y + b, '5'); }));
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') g.set(ox + x, oy + y, ch === '#' ? '2' : ch === '+' ? '1' : '3'); }));
  add(key, g, col);
};
glyph('gale_rune', [
  '..+##.....',
  '.#...#....',
  '.....#....',
  '#####.....',
  '..........',
  '#######+..',
  '........#.',
  '...####.#.',
  '..#....#..',
  '...##.....',
], '#cfe4ee');
glyph('tide_rune', [
  '...+##....',
  '..#...#...',
  '.#..##.#..',
  '#..#..#...',
  '..........',
  '..+##.....',
  '.#...#....',
  '#..##.#..#',
  '..#..#.##.',
  '..........',
], '#3b78c2');
glyph('stone_rune', [
  '....+.....',
  '....##....',
  '...#..#...',
  '..#....#..',
  '..#.##.#..',
  '.#.#..#.#.',
  '.#......#.',
  '#........#',
  '##########',
  '..........',
], '#9a7a52');
glyph('ember_rune', [
  '....+.....',
  '....#.....',
  '...##..#..',
  '..#.#..#..',
  '..#..#.##.',
  '.#...+..#.',
  '.#..#.#.#.',
  '.#..#.#.#.',
  '..#.....#.',
  '...######.',
], '#e8602a');
glyph('spirit_rune', [
  '...+###...',
  '..#....#..',
  '.#..##..#.',
  '.#.#++#.#.',
  '.#..##..#.',
  '..#....#..',
  '...#..#...',
  '..#.##.#..',
  '.#......#.',
  '..........',
], '#b080e0');
glyph('storm_rune', [
  '.....+##..',
  '....##....',
  '...##.....',
  '..##......',
  '.#######..',
  '.....##...',
  '....##....',
  '...##.....',
  '..+.......',
  '..........',
], '#5a5ad0');
glyph('weave_rune', [
  '.+#....#+.',
  '#..#..#..#',
  '#...##...#',
  '.#..##..#.',
  '..##..##..',
  '..##..##..',
  '.#..##..#.',
  '#...##...#',
  '#..#..#..#',
  '.##....##.',
], '#3aa870');

// ---------- wards ----------
// chalk ward: a slate disc with a chalk-drawn warding circle, a stub of chalk beside it
{
  const g = new Grid();
  g.ellipse(11, 12, 9.5, 9.5, (x, y, nx, ny) => { const l = -nx - ny; return l > .9 ? 'c' : l > -.3 ? 'C' : 'j'; });
  // chalk circle and star
  for (let a = 0; a < Math.PI * 2; a += .05) g.set(11 + Math.cos(a) * 6.5, 12 + Math.sin(a) * 6.5, a > 3.6 && a < 5.0 ? '1' : '2');
  const S = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5; S.push([11 + Math.cos(a) * 5, 12 + Math.sin(a) * 5]); }
  for (let i = 0; i < 5; i++) g.line(S[i][0], S[i][1], S[(i + 1) % 5][0], S[(i + 1) % 5][1], '3');
  g.set(11, 12, '1');
  // chalk stick
  g.line(16, 20, 21, 17, '1', 2); g.set(22, 17, '3'); g.set(21, 18, '4'); g.set(16, 21, '4'); g.set(17, 21, '4');
  add('chalk_ward', g, '#f4f0e8');
}
// salt ward: a folded paper packet tied with twine, salt spilling a ring at its foot
{
  const g = new Grid();
  g.poly([[5, 6], [18, 6], [19, 18], [4, 18]], (x, y) => x < 7 ? 'p' : x > 16 ? 'P' : 'p');
  g.poly([[5, 6], [11.5, 11], [18, 6]], 'P'); g.line(5, 6, 11, 11, 'P'); g.line(18, 6, 12, 11, 'Q');
  g.poly([[6, 2], [17, 2], [18, 6], [5, 6]], 'p'); g.line(6, 2, 17, 2, 'x');
  g.line(11, 2, 12, 18, 'T'); g.line(4, 12, 19, 12, 't'); g.set(11, 12, 'T'); g.set(12, 12, 'T'); g.set(10, 13, 't'); g.set(13, 13, 'T'); // twine
  // inked salt sigil (wave + cross)
  g.set(8, 15, 'k'); g.set(9, 14, 'k'); g.set(10, 15, 'k'); g.set(14, 15, 'k'); g.set(15, 14, 'k'); g.set(16, 15, 'k');
  // salt crystals heaped / spilled
  for (const [x, y, c] of [[3, 20, '2'], [5, 21, '1'], [7, 20, '3'], [9, 21, '2'], [11, 20, '1'], [13, 21, '3'], [15, 20, '2'], [17, 21, '1'], [19, 20, '3'], [20, 21, '4'], [4, 21, '3'], [8, 21, '4'], [12, 21, '2'], [16, 21, '3'], [18, 20, '2'], [10, 20, '3'], [14, 20, '4'], [6, 20, '1']]) g.set(x, y, c);
  g.set(6, 1, '1'); g.set(9, 1, '2'); g.set(14, 1, '1');
  add('salt_ward', g, '#e8e8f0');
}
// iron ward: a pierced iron disc with an inked sign, hung on a cord, with a nail
{
  const g = new Grid();
  g.line(5, 1, 10, 6, 'L'); g.line(18, 1, 13, 6, 'l');
  g.ball(11.5, 14, 8.5, 8.5, '12345');
  g.ellipse(11.5, 14, 6, 6, (x, y, nx, ny) => { const l = -nx - ny; return l > .6 ? '4' : l > -.6 ? '3' : '2'; }); // dished face
  g.disc(11.5, 7.5, 1.2, 'k'); // hole
  // inked eye-in-triangle ward sign
  g.line(11.5, 10, 7, 17, 'k'); g.line(11.5, 10, 16, 17, 'k'); g.line(7, 17, 16, 17, 'k');
  g.set(11, 15, 'k'); g.set(12, 15, 'k'); g.set(10, 14, '1'); g.set(13, 14, '1');
  // rivets round the rim
  for (let a = 0; a < 6; a++) { const t = a * Math.PI / 3 + Math.PI / 6; g.set(11.5 + Math.cos(t) * 7.4, 14 + Math.sin(t) * 7.4, a < 3 ? '5' : '1'); }
  add('iron_ward', g, '#8b8f99');
}
// ghost ward: a long paper talisman, inked sign, a ghostcap stamped at its head, faint wisps curling off
{
  const g = new Grid();
  g.poly([[7, 2], [16, 2], [16, 20], [14, 21], [12, 20], [10, 21], [7, 20]], (x, y) => x < 9 ? 'x' : x > 14 ? 'P' : 'p');
  g.rect(7, 2, 10, 1, 'x');
  // ghostcap stamp
  g.ellipse(11.5, 5.2, 3.2, 1.8, '3'); g.set(10, 4, '2'); g.set(11, 4, '1'); g.rect(11, 6, 2, 2, '4'); g.set(9, 6, '4');
  // inked column sign
  g.line(11.5, 9, 11.5, 18, 'k'); g.line(9, 11, 14, 11, 'k'); g.line(9, 14, 10, 15, 'k'); g.line(14, 14, 13, 15, 'k'); g.line(10, 17, 13, 17, 'k');
  // red seal
  g.rect(13, 18, 2, 2, 'r'); g.set(14, 19, 'R');
  // wisps
  g.line(3, 6, 4, 9, '2'); g.set(4, 10, '3'); g.set(2, 5, '1'); g.line(19, 9, 20, 13, '2'); g.set(21, 8, '1'); g.set(19, 14, '3'); g.set(4, 15, '1'); g.set(3, 16, '2'); g.set(20, 18, '1');
  add('ghost_ward', g, '#d8e0f0');
}
// orb ward: a glass orb set in a three-legged chalked stone cradle
{
  const g = new Grid();
  g.ball(11.5, 9.5, 7.5, 7.5, '12345');
  g.ellipse(11.5, 9.5, 4, 4, (x, y, nx, ny) => (nx * nx + ny * ny > .5 ? null : null));
  g.set(8, 6, 'x'); g.set(9, 6, 'x'); g.set(8, 7, 'x'); g.set(10, 5, '1'); // shine
  g.set(14, 12, '1'); g.set(13, 13, '2'); // inner glint
  // wisp trapped inside
  g.set(12, 9, 'x'); g.set(11, 10, 's'); g.set(13, 10, '1');
  // cradle
  g.poly([[4, 15], [19, 15], [17, 19], [6, 19]], (x, y) => x < 8 ? 'c' : x > 15 ? 'j' : 'C');
  g.line(4, 15, 19, 15, 'c');
  g.line(6, 19, 4, 22, 'C'); g.line(17, 19, 19, 22, 'j'); g.line(11.5, 19, 11.5, 22, 'C');
  // chalk marks on the cradle
  g.set(7, 17, 'x'); g.set(9, 16, 'q'); g.set(10, 17, 'x'); g.set(13, 17, 'x'); g.set(14, 16, 'q'); g.set(16, 17, 'x');
  add('orb_ward', g, '#b8e8f0');
}

const FOR = {
  cinder_scale: 'cinder_scale', sea_glass: 'sea_glass',
  islander_sash: 'islander_sash', amulet_vigor: 'amulet_vigor', slayer_ring: 'slayer_ring', copper_ring: 'copper_ring', bronze_torc: 'bronze_torc', pearl_necklace: 'pearl_necklace',
  ink: 'ink', ember_elixir: 'ember_elixir', mend_brew: ['vial_brew', '#b02848'],
  mend_draught: ['vial_draught', '#e04848'], spirit_draught: ['vial_draught', '#c8d8ff'], clear_eye: ['vial_draught', '#4a4a7a'], delvers_draught: ['vial_draught', '#7ae8c8'],
};
for (const [id, c] of [['keen_tonic', '#4aa8e0'], ['ox_tonic', '#d08a3a'], ['bark_tonic', '#6a9a48'], ['hawk_tonic', '#e8c040'], ['sage_tonic', '#a070e0'], ['green_thumb', '#6ac048'], ['steady_tonic', '#e8a040'], ['nimble_tonic', '#e8d060'], ['deep_breath', '#e86a5a'], ['silver_tongue', '#d8d8e8']]) FOR[id] = ['vial_tonic', c];
for (const r of ['gale', 'tide', 'stone', 'ember', 'spirit', 'storm', 'weave']) FOR[r + '_rune'] = r + '_rune';
for (const k of ['ruby', 'sapphire', 'emerald', 'diamond', 'opal', 'topaz', 'starstone', 'jade']) FOR[k] = k;
for (const w of ['chalk', 'salt', 'iron', 'ghost', 'orb']) FOR[w + '_ward'] = w + '_ward';
const forTxt = Object.entries(FOR).map(([k, v]) => `  ${k}: ${Array.isArray(v) ? `['${v[0]}', '${v[1]}']` : `'${v}'`},`).join('\n');
fs.writeFileSync('part6.js', `// helper 6: amulets, gems, vials, runes, wards\nICON24_ADD({\n${out.join('\n')}\n});\nObject.assign(ICON24_FOR, {\n${forTxt}\n});\n`);
console.log('ok', out.length);
