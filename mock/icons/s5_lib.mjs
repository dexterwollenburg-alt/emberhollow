import { Grid } from './grid.mjs';
export { Grid };
// iterate every pixel with s = x+y (across a / diagonal), d = x-y (along it)
export function each(g, fn) { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const c = fn(x, y, x + y, x - y); if (c) g.set(x, y, c); } return g; }
// shade every pixel holding placeholder ph using row/column spans (a rounded, cylinder-ish light from top-left)
export function shadeRegion(g, ph, ramp, kx = .7, ky = .45, bias = 0) {
  const pts = []; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) === ph) pts.push([x, y]);
  const is = (x, y) => g.get(x, y) === ph;
  const res = pts.map(([x, y]) => {
    let l = x, r = x, t = y, b = y; while (is(l - 1, y)) l--; while (is(r + 1, y)) r++; while (is(x, t - 1)) t--; while (is(x, b + 1)) b++;
    const nx = r > l ? (x - l) / (r - l) * 2 - 1 : 0, ny = b > t ? (y - t) / (b - t) * 2 - 1 : 0;
    const v = -nx * kx - ny * ky + bias; // high = lit
    const n = ramp.length, k = Math.max(0, Math.min(n - 1, Math.floor((1 - (v + 1) / 2) * n)));
    return [x, y, ramp[k]];
  });
  for (const [x, y, c] of res) g.set(x, y, c);
  return g;
}
export function fromRows(rows) { const g = new Grid(); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && c !== ' ') g.set(x, y, c); })); return g; }
// mirror the left half (x<12) onto the right, keeping placeholders
export function mirror(g, w = 24) { for (let y = 0; y < 24; y++) for (let x = 0; x < w / 2; x++) { const c = g.get(x, y); g.set(w - 1 - x, y, c === '.' ? null : c); } return g; }
// paint(base, shades, detail): base rows hold placeholders and literal chars; each placeholder is shaded with its ramp
// by its place across the whole solid shape (rounded light from the top-left); detail rows then overwrite pixels
// ('_' in a detail row clears a pixel)
export function paint(base, shades = {}, detail = [], kx = .7, ky = .45, bias = 0) {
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
