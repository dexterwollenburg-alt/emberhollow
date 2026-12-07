import { Grid } from './grid.mjs';
export { Grid };
// a straight thick stroke shaded across its width: ramp[0] on the top-left side, last on the bottom-right side
export function band(g, x0, y0, x1, y1, w, ramp, cap = 0) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  let nx = -uy, ny = ux; if (nx + ny > 0) { nx = -nx; ny = -ny; } // normal toward top-left
  const pad = w + 2;
  for (let y = Math.floor(Math.min(y0, y1) - pad); y <= Math.ceil(Math.max(y0, y1) + pad); y++)
    for (let x = Math.floor(Math.min(x0, x1) - pad); x <= Math.ceil(Math.max(x0, x1) + pad); x++) {
      const px = x - x0, py = y - y0, t = px * ux + py * uy, s = px * nx + py * ny;
      if (t < -cap || t > L + cap) continue;
      if (Math.abs(s) > w / 2) continue;
      const f = (w / 2 - s) / (w + 1e-9); // 0 at top-left edge .. 1 at bottom-right
      g.set(x, y, typeof ramp === 'function' ? ramp(t / L, f) : ramp[Math.min(ramp.length - 1, Math.floor(f * ramp.length))]);
    }
  return g;
}
// put a string-art block at (x, y): '.' leaves pixels as they are
export function stamp(g, x, y, rows) {
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && c !== ' ') g.set(x + i, y + j, c); }));
  return g;
}
// shade a region of a char by light direction (top-left bright) -- recolour pixels equal to `from` inside an ellipse
export function shadeBall(g, cx, cy, rx, ry, ramp, only) {
  return g.ellipse(cx, cy, rx, ry, (x, y, nx, ny) => {
    if (only && !only.includes(g.get(x, y))) return g.get(x, y);
    const l = (-nx - ny) * .55 + (1 - Math.min(1, nx * nx + ny * ny)) * .35; const k = l > .55 ? 0 : l > .25 ? 1 : l > -.15 ? 2 : l > -.5 ? 3 : 4; return ramp[Math.min(ramp.length - 1, k)];
  });
}
export function fromRows(rows) { const g = new Grid(); stamp(g, 0, 0, rows); return g; }
// rotated ellipse (ang in degrees, 0 = rx along +x). c: char, ramp string (lit top-left), or fn(x,y,u,v,nx,ny) where u,v are local -1..1
export function rball(g, cx, cy, rx, ry, ang, c) {
  const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), R = Math.max(rx, ry) + 1;
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
    const dx = x - cx, dy = y - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry;
    if (u * u + v * v > 1) continue;
    const nx = u * ca - v * sa, ny = u * sa + v * ca; // world-ish direction of the local normal
    if (typeof c === 'function') { g.set(x, y, c(x, y, u, v, nx, ny)); continue; }
    if (c.length === 1) { g.set(x, y, c); continue; }
    const l = (-nx - ny) * .55 + (1 - Math.min(1, u * u + v * v)) * .35; const k = l > .55 ? 0 : l > .25 ? 1 : l > -.15 ? 2 : l > -.5 ? 3 : 4;
    g.set(x, y, c[Math.min(c.length - 1, k)]);
  }
  return g;
}
export function inside(g, x, y) { const c = g.get(x, y); return c !== '.'; }
// mark only pixels already drawn
export function over(g, pts, c) { for (const [x, y] of pts) if (inside(g, x, y)) g.set(x, y, c); return g; }
