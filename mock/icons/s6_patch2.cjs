const fs=require('fs');let s=fs.readFileSync('s6_gems.mjs','utf8');
// new facet with a star ring offset half a sector
s=s.replace(/const facet = [\s\S]*?\n\}\);\n/, `const facet = (g, inside, cx, cy, table, n, rot = 0, rad = null) => fill(g, inside, (x, y) => {
  if (table(x, y)) { const d = (x - cx) + (y - cy); return d < -2 ? '1' : d < 2.5 ? '2' : '3'; }
  const inner = rad && rad(x, y) < .74, r2 = rot + (inner ? Math.PI / n : 0);
  let a = Math.atan2(y - cy, x - cx) - r2; a = (a + Math.PI * 4) % (Math.PI * 2);
  const s = Math.floor(a / (Math.PI * 2 / n)), mid = (s + .5) * Math.PI * 2 / n + r2;
  const l = -(Math.cos(mid) + Math.sin(mid)) / Math.SQRT2;
  const b = l > .5 ? 1 : l > 0 ? 2 : l > -.5 ? 3 : 4;
  return T[Math.min(4, b - 1 + (s % 2) + (inner ? 0 : 0))];
});
`);
// ruby: pass radius
s=s.replace("facet(g, sh, cx, cy, poly([[9, 8], [14, 8], [16, 10], [16, 13], [14, 15], [9, 15], [7, 13], [7, 10]]), 8, Math.PI / 8);",
 "facet(g, sh, cx, cy, poly([[9, 8], [14, 8], [16, 10], [16, 13], [14, 15], [9, 15], [7, 13], [7, 10]]), 8, Math.PI / 8, (x, y) => ((Math.abs(x - cx) / 9.5) ** 3.2 + (Math.abs(y - cy) / 8.8) ** 3.2) ** (1 / 3.2));");
s=s.replace("facet(g, sh, cx, cy, tb, 10, 0);","facet(g, sh, cx, cy, tb, 10, 0, (x, y) => Math.hypot((x - 11.5) / 8, (y - 13.5) / (y < 13.5 ? 11.5 : 7.5)));");
// emerald: inverted middle band
s=s.replace("return T[Math.min(4, base - 1 + (ring === 1 ? (base < 3 ? 1 : -1) : 0))];","return T[ring === 1 ? { 1: 3, 2: 3, 4: 1, 5: 2 }[base] : base - 1];");
fs.writeFileSync('s6_gems.mjs',s);
