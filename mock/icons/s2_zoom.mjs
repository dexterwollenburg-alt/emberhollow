// render only some keys of part2.js at 8x: node s2_zoom.mjs key1,key2 out.png
import fs from 'fs'; import { execFileSync } from 'child_process';
const keys = process.argv[2].split(',');
let src = fs.readFileSync('render.cjs', 'utf8').replace('const S = 4', 'const S = 8').replace("__dirname + '/base.js'", "'F:/Emberhollow/mock/icons/base.js'").replace("__dirname + '/items.json'", "'F:/Emberhollow/mock/icons/items.json'")
  .replace('if (errs.length)', `cells.splice(0, cells.length, ...cells.filter(c => ${JSON.stringify(keys)}.includes(c.key)));\nif (errs.length)`);
const tmp = process.env.TEMP + '/s2_render_tmp.cjs'; fs.writeFileSync(tmp, src);
console.log(execFileSync('node', [tmp, 'part2.js', process.argv[3]]).toString());
