import fs from 'fs';
let s = fs.readFileSync('s6_draw.mjs', 'utf8');
const rep = (start, end, code) => { const a = s.indexOf(start), b = s.indexOf(end, a); if (a < 0 || b < 0) throw start; s = s.slice(0, a) + code + s.slice(b); };
rep("// ---------- islander's sash", "// ---------- copper ring", `// ---------- islander's sash: a wide woven band crossing down to a knot, two fringed tails ----------
{
  const g = new Grid();
  // band: from top right down-left to the knot
  g.poly([[16, 0], [22, 4], [11, 15], [6, 11]], (x, y) => { const d = (x + y) - 0; const across = (x - y); return across > 13 ? '2' : across < 1 ? '4' : '3'; });
  g.line(17, 1, 7, 11, '2'); g.line(21, 4, 11, 14, '4');
  // woven stripes across the band
  for (const t of [.2, .45, .7]) { const cx = 19 - t * 11, cy = 2 + t * 11; g.line(cx - 2, cy - 2, cx + 2, cy + 2, 'r'); g.line(cx - 1, cy - 2, cx + 2, cy + 1, 'r'); g.set(cx, cy, 'x'); }
  // tails
  g.poly([[6, 14], [10, 15], [7, 21], [2, 20]], '3'); g.line(6, 15, 3, 20, '2'); g.line(9, 16, 7, 20, '4');
  g.poly([[10, 15], [13, 13], [16, 19], [12, 21]], '4'); g.line(11, 15, 13, 20, '3'); g.line(13, 14, 15, 18, '5');
  // knot
  g.ball(9.5, 13.5, 3.2, 2.8, '12345'); g.set(8, 12, '1'); g.line(9, 15, 11, 12, '5');
  // fringe
  for (const x of [2, 4, 6]) g.line(x, 20.5, x - .5, 22.5, x === 4 ? 'T' : 't');
  for (const x of [12, 14, 16]) g.line(x, 20.5, x + .5, 22.5, x === 14 ? 'T' : 't');
  g.set(5, 18, 'r'); g.set(4, 19, 'x'); g.set(13, 18, 'r'); g.set(14, 19, 'x');
  add('islander_sash', g, '#e0a83a');
}
`);
rep("// ---------- copper ring", "// ---------- slayer ring", `// ---------- copper ring: hammered band seen tilted, with an ember stamp ----------
{
  const g = new Grid();
  ringBand(g, 11.5, 13, 9.5, 6, 3, '12345');
  for (let x = 4; x < 20; x++) { const ny = Math.sqrt(Math.max(0, 1 - ((x - 11.5) / 9.5) ** 2)); const y = Math.round(13 + ny * 6) + 1; if (y < 24 && g.get(x, y - 1) !== '.') g.set(x, y, x < 8 ? '4' : '5'); }
  g.set(6, 10, '1'); g.set(9, 8, '1'); g.set(15, 8, '2'); g.set(5, 14, '2');
  g.set(9, 19, '5'); g.set(16, 18, '5');
  g.set(12, 18, 'e'); g.set(11, 19, 'Z'); g.set(12, 19, 'e'); g.set(13, 19, 'E'); g.set(12, 20, 'E');
  add('copper_ring', g, '#c8763a');
}
`);
rep("// ---------- bronze torc", "// ---------- pearl necklace", `// ---------- bronze torc: thick open twisted neck ring with big knob ends ----------
{
  const g = new Grid();
  for (let a = 0; a < Math.PI * 2; a += .01) {
    const deg = a * 180 / Math.PI; if (deg > 70 && deg < 110) continue;
    for (let r = -1.4; r <= 1.4; r += .5) {
      const x = 11.5 + Math.cos(a) * (8 + r), y = 10.5 + Math.sin(a) * (7 + r);
      const tw = Math.floor(a * 10 + r * .9) % 2; // diagonal twist
      const l = -Math.cos(a) * .7 - Math.sin(a) * .7 - r * .25;
      let k = l > .6 ? 0 : l > 0 ? 1 : l > -.6 ? 2 : 3; k = Math.min(4, k + tw);
      g.set(x, y, '12345'[k]);
    }
  }
  for (const cx of [7, 16]) { g.ball(cx, 19.5, 3, 2.6, '12345'); g.set(cx - 1, 18, '1'); g.set(cx, 20, cx < 12 ? 'e' : 'Z'); }
  add('bronze_torc', g, '#b87a3d');
}
`);
rep("// ---------- pearl necklace", "// ---------- gem: uncut", `// ---------- pearl necklace: a loop of fat pearls with a gold clasp ----------
{
  const g = new Grid();
  const P = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (.08 + .84 * i / 8); P.push([11.5 - Math.cos(a) * 8.6, 4.5 + Math.sin(a) * 15]); }
  P.forEach(([x, y]) => { g.ball(x, y, 2, 2, '23345'); g.set(Math.round(x - .7), Math.round(y - .7), 'x'); });
  g.line(3, 4, 5, 2, 'T'); g.line(20, 4, 18, 2, 'T'); g.line(6, 1, 9, 1, 't'); g.line(14, 1, 17, 1, 't');
  g.rect(10, 0, 4, 3, 'y'); g.set(10, 0, 'Y'); g.set(13, 2, 'O'); g.set(13, 1, 'o'); g.set(11, 1, 'O');
  add('pearl_necklace', g, '#f4f0f0');
}
`);
fs.writeFileSync('s6_draw.mjs', s);
