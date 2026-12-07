const fs=require('fs');let s=fs.readFileSync('s6_draw.mjs','utf8');
const a=s.indexOf('// ---------- gem: uncut'),b=s.indexOf('// ---------- cinder scale');
s=s.slice(0,a)+"for (const [k, v] of Object.entries(GEMS)) add(k, v.g, v.col);\n"+s.slice(b);
s=s.replace("import fs from 'fs';","import fs from 'fs';\nimport { GEMS } from './s6_gems.mjs';");
s=s.replace(/  sapphire: \['gem_cut'[^\n]*\n  opal: \['gem_cut'[^\n]*\n/,'');
fs.writeFileSync('s6_draw.mjs',s);
