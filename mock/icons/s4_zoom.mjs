// renders just the given keys of part4.js: node s4_zoom.mjs out.png key1 key2 ...
import fs from 'fs'; import { execFileSync } from 'child_process';
const [out, ...keys] = process.argv.slice(2);
const src = fs.readFileSync(new URL('./part4.js', import.meta.url), 'utf8');
const blocks = keys.map(k => src.match(new RegExp(`  ${k}: \{[^]*?\] \},`))[0]);
const tmp = out.replace(/\.png$/, '.js');
fs.writeFileSync(tmp, 'ICON24_ADD({\n' + blocks.join('\n') + '\n});\n');
console.log(execFileSync('node', [new URL('./render.cjs', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), tmp, out]).toString());
