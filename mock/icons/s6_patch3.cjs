const fs=require('fs');let s=fs.readFileSync('s6_gems.mjs','utf8');
s=s.replace("export const GEMS = {};",`export const GEMS = {};
// facet lines: table outline and spokes out to the rim; edges facing top-left catch light, the rest are dark
const spokes = (g, pts, cx, cy, k) => {
  const put = (x, y, lit) => { x = Math.round(x); y = Math.round(y); if (g.get(x, y) !== '.' && g.get(x, y) !== 'x') g.set(x, y, lit ? '1' : '5'); };
  const seg = (x0, y0, x1, y1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; put(x, y, (x - cx) + (y - cy) < 0); } };
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; seg(p[0], p[1], q[0], q[1]); seg(p[0], p[1], cx + (p[0] - cx) * k, cy + (p[1] - cy) * k); });
};`);
s=s.replace("  g.set(9, 9, 'x'); g.set(10, 9, 'x'); g.set(9, 10, 'x');\n  sparkle(g, 17, 5, false);",
"  spokes(g, [[9, 8], [14, 8], [16, 10], [16, 13], [14, 15], [9, 15], [7, 13], [7, 10]], cx, cy, 2.6);\n  g.set(9, 9, 'x'); g.set(10, 9, 'x'); g.set(9, 10, 'x');\n  sparkle(g, 18, 4, false);");
s=s.replace("  g.set(10, 11, 'x'); g.set(10, 12, 'x'); g.set(11, 11, '1');\n  sparkle(g, 18, 5, false);",
"  spokes(g, [[11.5, 7], [14, 10.5], [15, 14], [13.5, 17], [9.5, 17], [8, 14], [9, 10.5]], cx, cy, 2.2);\n  g.set(10, 11, 'x'); g.set(10, 12, 'x'); g.set(11, 11, '1');\n  sparkle(g, 18, 5, false);");
fs.writeFileSync('s6_gems.mjs',s);
