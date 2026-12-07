import { Grid } from './grid.mjs';
// rasterise a shape described in upright coordinates (u right, v down, origin at the centre), turned by ang degrees clockwise
export function rot(fn, ang = 40, cx = 11.5, cy = 11.5, g = new Grid()) {
  const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x - cx, dy = y - cy; const u = dx * c + dy * s, v = -dx * s + dy * c;
    const ch = fn(u, v, x, y); if (ch) g.set(x, y, ch);
  }
  return g;
}
