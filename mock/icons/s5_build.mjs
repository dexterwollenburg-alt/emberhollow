import { Grid, each, shadeRegion, fromRows, mirror } from './s5_lib.mjs';
import fs from 'fs';
const I = {}; // key -> {grid, col, col2}
const def = (k, g, col, col2) => { I[k] = { g, col, col2 }; };
// light the upper-left edge and shade the lower-right edge of every pixel holding ch
function edgeLight(g, ch, lit, dark) {
  const ps = []; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) === ch) ps.push([x, y]);
  const out = ps.map(([x, y]) => { const e = (a, b) => g.get(a, b) === '.'; const L = e(x - 1, y) || e(x, y - 1), D = e(x + 1, y) || e(x, y + 1); return [x, y, L && !D ? lit : D && !L ? dark : null]; });
  for (const [x, y, c] of out) if (c) g.set(x, y, c);
}
const bez = (P0, P1, P2, t) => [(1 - t) ** 2 * P0[0] + 2 * t * (1 - t) * P1[0] + t * t * P2[0], (1 - t) ** 2 * P0[1] + 2 * t * (1 - t) * P1[1] + t * t * P2[1]];
function curve(g, P0, P1, P2, c, w = 1, n = 40) { let p = P0; for (let i = 1; i <= n; i++) { const q = bez(P0, P1, P2, i / n); g.line(p[0], p[1], q[0], q[1], c, w); p = q; } }

for (const f of ['s5_icons.mjs','s5_armour.mjs','s5_cloth.mjs','s5_hats.mjs','s5_ranged.mjs']) if (fs.existsSync(f)) await import('./'+f).then(m=>m.default({Grid,each,shadeRegion,fromRows,mirror,def,edgeLight,curve,bez}));
const out = []; const keys = Object.keys(I);

if (process.argv[2]) for (const k of keys) if (k===process.argv[2]) I[k].g.print();
const FOR = (await import('./s5_icons.mjs')).FOR; const IDS = new Set(JSON.parse(fs.readFileSync('items.json','utf8')).map(i=>i[0])); for (const k of keys) if (IDS.has(k) && !FOR[k]) FOR[k] = k;
let js = 'ICON24_ADD({\n';
for (const k of keys) { const e = I[k]; js += `  ${k}: { col: '${e.col}',${e.col2 ? ` col2: '${e.col2}',` : ''} map: [\n${e.g.rows().map(r => `    '${r}',`).join('\n')}\n  ] },\n`; }
js += '});\nObject.assign(ICON24_FOR, ' + JSON.stringify(FOR, null, 1).replace(/"/g, "'") + ');\n';
fs.writeFileSync('part5.js', js);
