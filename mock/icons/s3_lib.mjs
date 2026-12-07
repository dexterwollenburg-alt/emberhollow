import { Grid } from './grid.mjs';
export { Grid };
export const ICONS = {};
export function def(key, col, col2, fn) { const g = new Grid(); fn(g); ICONS[key] = { col, col2, g }; }
const DK = { 1: '2', 2: '3', 3: '4', 4: '5', 5: '5', 6: '7', 7: '8', 8: '9', 9: '9', x: 'q', q: 'Q', Q: 'Q', h: 'w', w: 'W', W: 'W', t: 'T', T: 'W', g: 'G', G: 'G', s: 'i', i: 'I', I: 'j', j: 'j', Y: 'y', y: 'o', o: 'O', O: 'O', l: 'L', L: 'W', c: 'C', C: 'C', z: 'Z', Z: 'X', X: 'E', e: 'E', E: 'E', p: 'P', P: 'P', k: 'k', f: 'F', F: 'F', b: 'B', B: 'B', r: 'R', R: 'R', n: 'R', v: 'V', V: 'V' };
export const dk = c => DK[c] || c;
// shade every '@' pixel: lit up-left edges, shaded down-right edges, gradient inside
export function shade(g, ramp = '12345', grad = true, m = '@') {
  const n = g.n, P = g.p.map(r => r.slice()); const inm = (x, y) => x >= 0 && y >= 0 && x < n && y < n && P[y][x] === m;
  const run = (x, y, dx, dy) => { let k = 0; while (k < 9 && inm(x + dx * (k + 1), y + dy * (k + 1))) k++; return k; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!inm(x, y)) continue;
    const u = run(x, y, 0, -1), l = run(x, y, -1, 0), d = run(x, y, 0, 1), r = run(x, y, 1, 0);
    let c;
    if (Math.min(d, r) === 0) c = (d === 0 && r === 0) ? ramp[4] : ramp[3];
    else if (Math.min(u, l) === 0) c = ramp[1];
    else if (!grad) c = ramp[2];
    else { const t = (u + l) / (u + l + d + r); c = t < .3 ? ramp[1] : t > .7 ? ramp[3] : ramp[2]; }
    g.p[y][x] = c;
  }
  return g;
}
// draw a new shaded part over g, casting a 1px shade onto what is under its lower-right edge
export function layer(g, ramp, fn, grad = true) {
  const t = new Grid(); fn(t); shade(t, ramp, grad);
  const has = (x, y) => t.get(x, y) !== '.';
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (has(x, y)) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) { const X = x + a, Y = y + b; if (!has(X, Y) && g.get(X, Y) !== '.') g.p[Y][X] = dk(g.get(X, Y)); }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (has(x, y)) g.p[y][x] = t.p[y][x];
  return t;
}
// flat-coloured part over g (no shading), optionally clipped to existing pixels
export function put(g, fn, clipTo = false) { const t = new Grid(); fn(t); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const c = t.p[y][x]; if (c !== '.' && (!clipTo || g.p[y][x] !== '.')) g.p[y][x] = c; } }
// a shaded part clipped to what is already drawn (patches, stripes)
export function clipLayer(g, ramp, fn, grad = true) { const t = new Grid(); fn(t); shade(t, ramp, grad); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const c = t.p[y][x]; if (c !== '.' && g.p[y][x] !== '.') g.p[y][x] = c; } }
export const lin = (a, b) => s => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
export const qb = (a, b, c) => s => [(1 - s) ** 2 * a[0] + 2 * (1 - s) * s * b[0] + s * s * c[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * b[1] + s * s * c[1]];
export function tube(t, f, rf, c, s0 = 0, s1 = 1, steps = 60) {
  for (let i = 0; i <= steps; i++) { const s = s0 + (s1 - s0) * i / steps, [x, y] = f(s), r = typeof rf === 'function' ? rf(s) : rf; if (r < .75) t.set(Math.round(x), Math.round(y), c); else t.ellipse(x, y, r, r, c); }
}
// a lens / leaf along a->b with half-width w*prof(s)
export function lens(t, a, b, w, c, prof = s => Math.sin(Math.PI * s), side = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const px = x - a[0], py = y - a[1], s = (px * ux + py * uy) / L, d = -px * uy + py * ux;
    if (s < 0 || s > 1) continue; if (side > 0 && d < 0) continue; if (side < 0 && d > 0) continue;
    if (Math.abs(d) <= w * prof(s) + .25) t.set(x, y, typeof c === 'function' ? c(x, y, s, d) : c);
  }
}
// egg shape: narrower at the top
export function eggMask(t, cx, cy, rx, ry, c = '@') {
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const ny = (y - cy) / ry, rxe = rx * (ny < 0 ? 1 + .22 * ny : 1); const nx = (x - cx) / rxe; if (nx * nx + ny * ny <= 1) t.set(x, y, c); }
}
export function write(file) {
  const keys = Object.keys(ICONS);
  let s = '// part 3: hides, fangs, bones, feathers, nests, eggs, herbs, blooms, roots, nuts, mushrooms, seeds, silk, yarn\nICON24_ADD({\n';
  for (const k of keys) { const e = ICONS[k]; const ex = (e.col ? ` col: '${e.col}',` : '') + (e.col2 ? ` col2: '${e.col2}',` : ''); s += e.g.out(/^[a-z_][a-z0-9_]*$/.test(k) ? k : `'${k}'`, ex) + '\n'; }
  s += '});\n';
  return s;
}
