// Bakes the world plan (mock/world-plan.html) into the file the game loads at start: data/world.bin.gz and data/world.json.
// The plan page hands over its raw arrays (world-raw.bin: biome, land and height planes, one value per 2 x 2 tiles,
// and world-meta.json); this packs them. Usage: node tools/bakeworld.js <folder with world-raw.bin and world-meta.json>
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const dir = process.argv[2]; if (!dir) { console.error('usage: node tools/bakeworld.js <folder>'); process.exit(1); }
const raw = fs.readFileSync(path.join(dir, 'world-raw.bin')), meta = JSON.parse(fs.readFileSync(path.join(dir, 'world-meta.json'), 'utf8'));
const n = meta.W * meta.H; if (raw.length !== n * 4) throw new Error('size mismatch');
// the planes: biome (0 = sea, else 1 + index into meta.biomes), land (0 = sea, else 1 + index into meta.lands),
// height (Int16, game units x 100; the Drifting Isles carry meta.floatAlt on top)
const out = path.join(__dirname, '..', 'data');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'world.bin.gz'), zlib.gzipSync(raw, { level: 9 }));
// where the plan's lands were moved to after they were laid out (the page shifts every land by +120, +90)
fs.writeFileSync(path.join(out, 'world.json'), JSON.stringify({ ...meta, layout: 'biome u8 [W*H], land u8 [W*H], height i16 LE [W*H] (x100)' }, null, 1));
console.log('data/world.bin.gz', fs.statSync(path.join(out, 'world.bin.gz')).size, 'bytes; world', meta.W * meta.TPP, 'x', meta.H * meta.TPP, 'tiles');
