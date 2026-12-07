// render only the given keys from part7.js at 4x via render.cjs, using a filtered temp part
import fs from 'fs'; import { execSync } from 'child_process';
const keys = process.argv.slice(2); const src = fs.readFileSync('part7.js', 'utf8');
const body = src.split('ICON24_ADD({\n')[1].split('\n});\nObject.assign')[0];
const ents = body.split(/\n(?=  \w+: \{)/).filter(e => keys.includes(e.trim().split(':')[0]));
fs.writeFileSync('s7_tmp.js', 'ICON24_ADD({\n' + ents.join('\n') + '\n});\n');
execSync('node render.cjs s7_tmp.js s7_zoom.png');
