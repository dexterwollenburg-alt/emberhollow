// empty-slot icons for the new paper-doll slots: cape, belt, trinket (ring uses copper_ring)
import { Grid } from './grid.mjs';
const out = [];
{ // cape: a cloak hanging from a clasp, wider at the hem, a fold down the middle
  const g = new Grid();
  g.poly([[8, 3], [16, 3], [21, 20], [3, 20]], (x, y) => x < 9 + (y - 3) * -.2 ? '2' : x > 15 + (y - 3) * .25 ? '4' : '3');
  for (let y = 4; y <= 20; y++) g.set(4 + Math.round((y - 4) * .1) + 8 - Math.round((y - 4) * .15), y, '4');
  g.line(12, 6, 12, 20, '4'); g.line(9, 8, 7, 19, '2');
  g.rect(3, 21, 4, 1, '3'); g.rect(8, 21, 4, 1, '4'); g.rect(13, 21, 4, 1, '3'); g.rect(18, 21, 3, 1, '4');
  g.rect(7, 2, 10, 2, '5'); g.rect(10, 1, 4, 3, 'o'); g.set(11, 1, 'Y'); g.set(12, 2, 'y'); g.set(11, 2, 'y');
  out.push(g.out('cape', " col: '#8a2a2a',"));
}
{ // belt: a leather strap in a loose loop with an iron buckle and a pouch
  const g = new Grid();
  g.ellipse(12, 12, 10, 5, 'l'); g.ellipse(12, 12, 8, 3, '.');
  for (let x = 2; x <= 22; x++) { if (g.get(x, 8) === 'l') g.set(x, 8, 'l'); }
  g.ellipse(12, 12, 10, 5, (x, y, nx, ny) => (nx * nx + ny * ny > .62) ? (ny > .3 ? 'L' : 'l') : null);
  g.rect(9, 14, 6, 4, 'i'); g.rect(10, 15, 4, 2, '.'); g.set(9, 14, 's'); g.line(12, 15, 12, 16, 'I');
  g.rect(16, 13, 5, 6, 'L'); g.rect(16, 13, 5, 2, 'l'); g.set(18, 16, 'o');
  out.push(g.out('belt'));
}
{ // trinket: a small charm on a cord, a carved disc with an ember mark
  const g = new Grid();
  g.line(7, 2, 12, 9, 't'); g.line(17, 2, 12, 9, 'T');
  g.ball(12, 15, 6, 6, '12345'); g.disc(12, 15, 3, '4'); g.disc(12, 15, 2, 'e'); g.set(12, 14, 'z'); g.set(11, 15, 'Z');
  g.rect(11, 8, 3, 2, 'o'); g.set(11, 8, 'y');
  out.push(g.out('trinket', " col: '#8a6a4a',"));
}
console.log('ICON24_ADD({\n' + out.join('\n') + '\n});');
