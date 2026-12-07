// Helper for drawing 24x24 icon maps with code, then printing them as the strings that go in a part file.
// import { Grid } from './grid.mjs'; const g = new Grid(); g.disc(12, 12, 8, '3'); ...; console.log(g.out('coins'));
export class Grid {
  constructor(n = 24) { this.n = n; this.p = Array.from({ length: n }, () => Array(n).fill('.')); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.n && y < this.n && c) this.p[y][x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.n && y < this.n ? this.p[y][x] : '.'; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  // filled ellipse; c may be a function (x, y, nx, ny) => char, where nx, ny run -1..1 across it (for shading)
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny <= 1.0) this.set(x, y, typeof c === 'function' ? c(x, y, nx, ny) : c);
    }
    return this;
  }
  disc(cx, cy, r, c) { return this.ellipse(cx, cy, r, r, c); }
  // a round thing lit from the top-left: ramp is the chars from brightest to darkest, e.g. '12345'
  ball(cx, cy, rx, ry, ramp = '12345') {
    return this.ellipse(cx, cy, rx, ry, (x, y, nx, ny) => { const l = (-nx - ny) * .55 + (1 - Math.min(1, nx * nx + ny * ny)) * .35; const k = l > .55 ? 0 : l > .25 ? 1 : l > -.15 ? 2 : l > -.5 ? 3 : 4; return ramp[Math.min(ramp.length - 1, k)]; });
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 || 1;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; this.rect(Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w, c); }
    return this;
  }
  poly(pts, c) { // filled polygon
    const ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = 0; x < this.n; x++) {
      let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) inside = !inside; }
      if (inside) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
    return this;
  }
  replace(from, to) { for (const r of this.p) for (let i = 0; i < r.length; i++) if (from.includes(r[i])) r[i] = to; return this; }
  rows() { return this.p.map(r => r.join('')); }
  out(key, extra = '') { return `  ${key}: {${extra} map: [\n${this.rows().map(r => `    '${r}',`).join('\n')}\n  ] },`; }
  print() { console.log(this.rows().join('\n')); return this; }
}
