// node render.cjs part3.js out.png  -> renders every icon the part file uses, at 4x, in a grid, onto a dark slot
// background, and prints which cell is which. Also checks every map (24 rows of 24, known characters only).
const fs = require('fs'), vm = require('vm'), zlib = require('zlib');
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/base.js', 'utf8').replace(/const Icon24 = [\s\S]*$/, '') + '\n' + fs.readFileSync(process.argv[2], 'utf8') + ';globalThis.R={ICON24,ICON24_FOR,ICON24_FIXED};', ctx);
const { ICON24, ICON24_FOR, ICON24_FIXED } = ctx.R;
const items = JSON.parse(fs.readFileSync(__dirname + '/items.json', 'utf8')); const byId = Object.fromEntries(items.map(i => [i[0], i]));
function shade(hex, f) { if (typeof hex !== 'string' || hex[0] !== '#') hex = '#8a7a6a'; const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f), ch = v => Math.round(v + (t - v) * a); return [ch(n >> 16), ch(n >> 8 & 255), ch(n & 255)]; }
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function pal(col, col2) { const p = {}; for (const k in ICON24_FIXED) p[k] = hx(ICON24_FIXED[k]); const c = col || '#9a8a7a'; '12345'.split('').forEach((k, i) => p[k] = shade(c, [.6, .3, 0, -.28, -.52][i])); const c2 = col2 || '#' + shade(c, -.3).map(v => v.toString(16).padStart(2, '0')).join(''); '6789'.split('').forEach((k, i) => p[k] = shade(c2, [.3, 0, -.28, -.52][i])); return p; }
const N = 24;
function draw(key, col, col2) { // returns N*N rgba
  const e = ICON24[key], P = pal(col || e.col, col2 || e.col2), d = new Uint8ClampedArray(N * N * 4);
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? null : (e.map[y] || '')[x], solid = (x, y) => { const c = at(x, y); return c && c !== '.'; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!solid(x, y)) continue; let [R, G, B] = P[at(x, y)] || [255, 0, 255]; const lit = !solid(x - 1, y) || !solid(x, y - 1), dark = !solid(x + 1, y) || !solid(x, y + 1); if (lit && !dark) { R += (255 - R) * .12; G += (255 - G) * .12; B += (255 - B) * .12; } else if (dark && !lit) { R *= .86; G *= .86; B *= .86; } const i = (y * N + x) * 4; d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255; }
  const o = new Uint8ClampedArray(d);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (solid(x, y)) continue; const nb = [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => solid(a, b)); if (!nb) continue; const j = (nb[1] * N + nb[0]) * 4, i = (y * N + x) * 4; o[i] = d[j] * .3 + 12; o[i + 1] = d[j + 1] * .26 + 8; o[i + 2] = d[j + 2] * .24 + 6; o[i + 3] = 255; }
  return o;
}
// what to show: every key in the part, in each colour it is used in (from ICON24_FOR and the items whose old icon kind matches)
const cells = [], errs = [];
for (const key in ICON24) { if (process.env.K && !process.env.K.split(',').includes(key)) continue;
  const e = ICON24[key];
  if (!Array.isArray(e.map) || e.map.length !== N) errs.push(`${key}: ${e.map ? e.map.length : 0} rows`);
  else e.map.forEach((r, y) => { if (r.length !== N) errs.push(`${key}: row ${y} is ${r.length} wide`); for (const ch of r) if (ch !== '.' && !'123456789'.includes(ch) && !ICON24_FIXED[ch]) errs.push(`${key}: unknown '${ch}' row ${y}`); });
  const uses = [];
  for (const [id, f] of Object.entries(ICON24_FOR)) { const k = Array.isArray(f) ? f[0] : f; if (k === key) { const it = byId[id] || [id, id, []]; uses.push([it[1], Array.isArray(f) && f[1] || (typeof it[2][1] === 'string' && it[2][1][0] === '#' ? it[2][1] : undefined), Array.isArray(f) && f[2] || (typeof it[2][2] === 'string' && it[2][2][0] === '#' ? it[2][2] : undefined)]); } }
  for (const it of items) if (!ICON24_FOR[it[0]] && it[2][0] === key) uses.push([it[1], typeof it[2][1] === 'string' && it[2][1][0] === '#' ? it[2][1] : undefined, typeof it[2][2] === 'string' && it[2][2][0] === '#' ? it[2][2] : undefined]);
  if (!uses.length) uses.push([key + ' (unused)', e.col, e.col2]);
  for (const u of uses) cells.push({ key, label: u[0], col: u[1], col2: u[2] });
}
if (errs.length) { console.log('MAP ERRORS:\n' + errs.join('\n')); }
const S = 10, CELL = N * S + 8, COLS = 4, rows = Math.ceil(cells.length / COLS), W = COLS * CELL, H = Math.max(1, rows) * CELL;
const img = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < W * H; i++) { img[i * 4] = 20; img[i * 4 + 1] = 18; img[i * 4 + 2] = 17; img[i * 4 + 3] = 255; }
cells.forEach((c, n) => {
  const ox = (n % COLS) * CELL + 4, oy = Math.floor(n / COLS) * CELL + 4;
  for (let y = 0; y < N * S; y++) for (let x = 0; x < N * S; x++) { const i = ((oy + y) * W + ox + x) * 4; img[i] = 34; img[i + 1] = 30; img[i + 2] = 28; }
  if (errs.some(e => e.startsWith(c.key + ':'))) return;
  const px = draw(c.key, c.col, c.col2);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = (y * N + x) * 4; if (!px[s + 3]) continue; for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const i = ((oy + y * S + dy) * W + ox + x * S + dx) * 4; img[i] = px[s]; img[i + 1] = px[s + 1]; img[i + 2] = px[s + 2]; } }
});
// PNG
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; Buffer.from(img.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1); }
const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(cells.map((c, n) => `${n + 1}. ${c.label} [${c.key}]`).join('\n'));
