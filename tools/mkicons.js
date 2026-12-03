// Draws the app icon (a pixel-art tree by a campfire) and writes icons/icon-192.png and icon-512.png.
// Run with: node tools/mkicons.js
const zlib = require('zlib'), fs = require('fs'), path = require('path');
const ART = [
  '................',
  '......ggGG......',
  '....ggggGGGG....',
  '...gggLLgGGGG...',
  '...ggLLggGGGG...',
  '..ggggggGGGGDD..',
  '..gggggGGGGDDD..',
  '...ggGGGGGDDD...',
  '....GGGGDDDD....',
  '......DttD......',
  '.......tt...o...',
  '.......tt..oyo..',
  '.......tt..oyo..',
  '......tttt.bbb..',
  '.ssssssssssssss.',
  '................'];
const PAL = { '.': [27, 36, 30], g: [88, 165, 72], G: [63, 138, 53], D: [47, 110, 42], L: [130, 200, 100], t: [107, 68, 35], o: [232, 100, 30], y: [255, 194, 58], b: [85, 51, 25], s: [47, 62, 44] };
function crc(buf) { let c, n = ~0; for (const b of buf) { c = (n ^ b) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; n = (n >>> 8) ^ c; } return ~n >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
function png(size) {
  const pad = Math.round(size * .12), cell = (size - pad * 2) / 16, raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const ax = Math.floor((x - pad) / cell), ay = Math.floor((y - pad) / cell);
      const p = PAL[(ART[ay] && ART[ay][ax]) || '.'];
      raw.set(p, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [192, 512]) fs.writeFileSync(path.join(__dirname, '..', 'icons', `icon-${s}.png`), png(s));
console.log('icons written');
