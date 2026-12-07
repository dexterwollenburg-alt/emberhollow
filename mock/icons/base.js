'use strict';
// New 24x24 item icons, drawn as pixel maps. Each icon is 24 strings of 24 characters; each character is a colour:
//   .  empty
//   1 2 3 4 5   the item's own colour (col): 1 brightest highlight, 2 light, 3 the colour itself, 4 shade, 5 deep shade
//   6 7 8 9     a second colour (col2) if the icon has one: 6 light, 7 itself, 8 shade, 9 deep shade
//   fixed colours (the same in every icon, so the set feels like one family):
//   h w W       wood: light, mid, dark            l L    leather: light, dark
//   Y y o O     gold: shine, bright, mid, dark    s i I j  steel: shine, light, mid, dark
//   x           warm white                         q Q    linen / cloth: light, shade
//   r R         red, dark red                      g G    leaf green, dark green
//   b B         sky blue, deep blue                v V    violet, dark violet
//   z Z X       flame: core, orange, ember         k      near-black (eyes, holes)
//   f F         skin, skin shade                   p P    paper, paper shade
//   n           pink                               c C    stone grey, dark stone
//   t T         straw / rope light, rope shade     e E    ember glow, deep ember
// The renderer adds the outline and a drop shadow itself: do NOT draw an outline round the shape.
// Light comes from the top-left: highlights on the upper-left faces, shade on the lower-right.
const ICON24 = {};
const ICON24_FOR = {}; // item id -> its icon key, or [key, colour, colour2]: for items that need their own drawing or a colour of their own
function ICON24_ADD(o) { Object.assign(ICON24, o); }
const ICON24_FIXED = {
  h: '#c08850', w: '#8a5a30', W: '#553519', l: '#b8824e', L: '#6e4426',
  Y: '#fff4b0', y: '#f2c448', o: '#c48c22', O: '#7c5212', s: '#f4f7fa', i: '#c2c9d2', I: '#7f8794', j: '#4a505c',
  x: '#fff8ea', q: '#eadfc4', Q: '#bfae8a', r: '#e2483a', R: '#982a22', g: '#7cc454', G: '#3a7a30',
  b: '#8acdff', B: '#3466b4', v: '#c494e6', V: '#6a3a92', z: '#fff4a8', Z: '#ff9a2c', X: '#d0440e',
  k: '#1c1410', f: '#ecbc92', F: '#b47a50', p: '#f6e8c4', P: '#cdae74', n: '#f2a4b6', c: '#a8a4a0', C: '#625e5c',
  t: '#e2c47c', T: '#a8843e', e: '#ff7a2a', E: '#a8300c',
};
const Icon24 = (() => {
  function shade(hex, f) {
    if (typeof hex !== 'string' || hex[0] !== '#') hex = '#8a7a6a';
    const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f), ch = v => Math.round(v + (t - v) * a);
    return '#' + ((1 << 24) | (ch(n >> 16) << 16) | (ch(n >> 8 & 255) << 8) | ch(n & 255)).toString(16).slice(1);
  }
  function palette(col, col2) {
    const p = Object.assign({}, ICON24_FIXED);
    const ramp = (c, keys, fs) => keys.split('').forEach((k, i) => p[k] = shade(c, fs[i]));
    ramp(col || '#9a8a7a', '12345', [.6, .3, 0, -.28, -.52]);
    ramp(col2 || shade(col || '#9a8a7a', -.3), '6789', [.3, 0, -.28, -.52]);
    return p;
  }
  const N = 24;
  // draw the map, then light the top-left edge pixels a touch and shade the bottom-right ones, then a 1-pixel
  // outline in a deep shade of the colour it touches, and a faint drop shadow down-right
  function draw(key, col, col2) {
    const e = ICON24[key], c = document.createElement('canvas'); c.width = c.height = N;
    if (!e) return c;
    const pal = palette(col || e.col, col2 || e.col2), g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? null : (e.map[y] || '')[x];
    const solid = (x, y) => { const ch = at(x, y); return ch && ch !== '.' && ch !== ' '; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!solid(x, y)) continue;
      let [R, G, B] = rgb(pal[at(x, y)] || '#ff00ff');
      const lit = !solid(x - 1, y) || !solid(x, y - 1), dark = !solid(x + 1, y) || !solid(x, y + 1);
      if (lit && !dark) { R += (255 - R) * .12; G += (255 - G) * .12; B += (255 - B) * .12; }
      else if (dark && !lit) { R *= .86; G *= .86; B *= .86; }
      const i = (y * N + x) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
    }
    const out = new Uint8ClampedArray(d);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (solid(x, y)) continue;
      const nb = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => solid(a, b));
      if (!nb) continue;
      const j = (nb[1] * N + nb[0]) * 4, i = (y * N + x) * 4;
      out[i] = d[j] * .3 + 12; out[i + 1] = d[j + 1] * .26 + 8; out[i + 2] = d[j + 2] * .24 + 6; out[i + 3] = 255;
    }
    const fin = new Uint8ClampedArray(out);
    for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) { const i = (y * N + x) * 4, p = ((y - 1) * N + x - 1) * 4; if (!out[i + 3] && out[p + 3]) { fin[i + 3] = 80; } }
    g.putImageData(new ImageData(fin, N, N), 0, 0);
    return c;
  }
  // check a map: 24 rows of 24, only known characters
  function check(key) {
    const e = ICON24[key], bad = [];
    if (!e || !Array.isArray(e.map)) return ['no map'];
    if (e.map.length !== N) bad.push(`${e.map.length} rows`);
    e.map.forEach((row, y) => { if (row.length !== N) bad.push(`row ${y} is ${row.length} wide`); for (const ch of row) if (ch !== '.' && !'123456789'.includes(ch) && !ICON24_FIXED[ch]) bad.push(`unknown '${ch}' in row ${y}`); });
    return bad;
  }
  return { draw, check, shade };
})();
