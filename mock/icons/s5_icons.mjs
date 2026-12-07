// helper 5 icons: weapons, tools, armour, clothing, bows, arrows, staffs, hats
export const FOR = {};
import { rot } from './s5_rot.mjs';
export default function ({ Grid, each, def, edgeLight, curve }) {
  // paint(base, shades, detail): base rows hold placeholders (A..) and literal chars; each placeholder is shaded with its
  // ramp by its place across the whole solid shape (rounded light from the top-left); detail rows then overwrite pixels
  function paint(base, shades = {}, detail = [], kx = .7, ky = .45, bias = 0) {
    const g = new Grid(); base.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && c !== ' ') g.set(x, y, c); }));
    const solid = (x, y) => g.get(x, y) !== '.';
    const res = [];
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const c = g.get(x, y), ramp = shades[c]; if (!ramp) continue;
      let l = x, r = x, t = y, b = y; while (solid(l - 1, y)) l--; while (solid(r + 1, y)) r++; while (solid(x, t - 1)) t--; while (solid(x, b + 1)) b++;
      const nx = r > l ? (x - l) / (r - l) * 2 - 1 : 0, ny = b > t ? (y - t) / (b - t) * 2 - 1 : 0;
      const v = -nx * kx - ny * ky + bias, n = ramp.length, k = Math.max(0, Math.min(n - 1, Math.floor((1 - (v + 1) / 2) * n)));
      res.push([x, y, ramp[k]]);
    }
    for (const [x, y, c] of res) g.set(x, y, c);
    detail.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && c !== ' ') g.set(x, y, c === '_' ? '.' : c); }));
    return g;
  }
  const G = rows => paint(rows);

  // ================= SWORD
  {
    const g = new Grid();
    each(g, (x, y, s, d) => {
      if (d >= -3 && d <= 18) { const w = d >= 14 ? Math.max(0, (18 - d) * .55) : 2; if (Math.abs(s - 24) <= w + .01) return s <= 22 ? '1' : s === 23 ? '2' : s === 24 ? (d > 0 && d < 14 ? '4' : '2') : s === 25 ? '3' : '4'; }
      if ((d === -5 || d === -4) && s >= 17 && s <= 31) return d === -4 ? (s < 24 ? '2' : '3') : (s < 24 ? '3' : '5');
      if (d >= -12 && d <= -6 && s >= 23 && s <= 25) return (d & 1) ? 'l' : 'L';
      if (d >= -15 && d <= -13 && s >= 22 && s <= 26) return s <= 23 ? '2' : s >= 26 ? '4' : '3';
    });
    g.set(10, 14, 'e'); g.set(11, 15, 'E'); g.set(4, 18, '1');
    def('sword', g, '#b87a3d');
  }
  // ================= AXE: bearded blade with a bright ground edge, a short poll, wedge in the eye, wood haft with a grip wrap
  def('axe', rot((u, v) => {
    // blade (left of the eye)
    if (u <= -1.2 && u >= -10.6) {
      const t = (-1.2 - u) / 9.4; // 0 at eye, 1 at edge
      const top = -8.6 - t * t * 1.8, bot = -5 + t * t * 7.5;
      const edge = -10.6 + .075 * (v + 6.8) ** 2;
      if (v >= top && v <= bot && u >= edge) {
        if (u < edge + 1.2) return '1';
        if (u < edge + 2.3) return '2';
        if (v > bot - 1.1) return '5';
        if (v < top + 1) return '2';
        return t < .3 ? '4' : '3';
      }
    }
    if (u > -1.3 && u <= 2.2 && v >= -9.2 && v <= -4.6) return v < -8.2 ? '2' : u > 1.2 ? '5' : '4'; // eye
    if (u > 2.2 && u <= 4 && v >= -8.5 && v <= -5.4) return v < -7.5 ? '3' : '5'; // poll
    if (Math.abs(u) <= 1 && v > -4.6 && v <= 9.6) { if (v > 3.4 && v < 7.6) return u < 0 ? 'l' : 'L'; return u < -.2 ? 'h' : 'w'; } // haft
    if (Math.abs(u) <= 1 && v > -10.4 && v < -9.2) return 'w';
  }, 36, 12.5, 14.6), '#b87a3d');

  // ================= PICKAXE: curved double-pointed head on a collar, wood haft
  def('pickaxe', rot((u, v) => {
    const vc = -7.6 + .045 * u * u, hw = Math.max(.4, 2.5 * (1 - Math.abs(u) / 11.5));
    if (Math.abs(u) <= 11 && Math.abs(v - vc) <= hw) { const k = (v - vc) / hw; return k < -.4 ? (Math.abs(u) < 7 ? '1' : '2') : k < .35 ? '3' : '5'; }
    if (Math.abs(u) <= 1.7 && v > -9.2 && v <= -4.6) return u < -.6 ? '2' : u < .8 ? '4' : '5'; // collar
    if (Math.abs(u) <= 1 && v > -4.6 && v <= 11.5) { if (v > 8.5) return 'W'; return u < -.2 ? 'h' : 'w'; }
  }, 40, 12, 12.5), '#b87a3d');

  // ================= DAGGER: broad leaf blade with a ridge, swept quillons, wood grip with a brass band, round pommel
  def('dagger', rot((u, v) => {
    if (v <= .2 && v >= -12) { const t = -v / 12, hw = 2.9 * Math.sin(Math.PI * Math.min(1, .12 + t * .88)) ** .8; if (Math.abs(u) <= hw) return u < -hw + .9 ? '1' : u < -.4 ? '2' : u < .5 ? '1' : u < hw - .9 ? '4' : '5'; }
    const gv = .2 + .06 * u * u; if (Math.abs(u) <= 4.6 && v >= gv - .2 && v <= gv + 1.4) return v < gv + .6 ? '2' : '4';
    if (Math.abs(u) <= .95 && v > 1.4 && v <= 6.4) return v > 3.4 && v < 4.4 ? 'o' : u < 0 ? 'h' : 'W';
    if ((u * u + (v - 7.6) ** 2) <= 2.6) return (u + v - 7.6) < -.8 ? '2' : (u + v - 7.6) < .6 ? '3' : '5';
  }, 45, 12, 12), '#b87a3d');
}
