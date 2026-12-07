// Raise the build number in version.json before each push, so the in-game "Check for update" button sees the new version.
// Usage: node tools/bump.js "what changed"
const fs = require('fs'), path = require('path');
// first make sure the game still starts and plays (tools/smoke.mjs); a build that cannot load is never released
{ const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'smoke.mjs')], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('Not bumping the build: fix the start-up test first.'); process.exit(1); } }
const file = path.join(__dirname, '..', 'version.json');
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { build: 0 };
const v = { build: (old.build || 0) + 1, date: new Date().toISOString().slice(0, 16).replace('T', ' '), note: process.argv[2] || '' };
fs.writeFileSync(file, JSON.stringify(v, null, 2) + '\n');
console.log('version.json ->', v);
