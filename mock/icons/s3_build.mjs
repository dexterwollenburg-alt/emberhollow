import fs from 'fs';
import { ICONS, write } from './s3_lib.mjs';
const only = process.argv[2];
await import('./s3_a.mjs');
if (fs.existsSync('./s3_b.mjs')) await import('./s3_b.mjs');
if (fs.existsSync('./s3_c.mjs')) await import('./s3_c.mjs');
const FOR = {
  cowhide: 'hide', leather: 'leather', fox_fur: 'fox_fur', badger_fur: 'badger_fur',
  big_bones: 'big_bones', quill: 'quill', bird_nest: 'nest',
  moonleaf: 'moonleaf', bloodthistle: 'bloodthistle', barley: 'barley', hops: 'hops', seaweed: 'seaweed', flax: 'flax', reeds: 'reeds',
  cooked_mushroom: ['cooked_mushroom', '#5a3418'], button: 'button', inkcap: 'inkcap', chanterelle: 'chanterelle', ghostcap: 'ghostcap', glowcap: 'glowcap', emberfungus: 'emberfungus', mushroom_skewer: 'mushroom_skewer',
  apple_seed: 'seed_pip', berry_seed: 'seed_pip', hazel_seed: 'seed_pip', barley_seed: 'seed_grain', flax_seed: 'seed_grain', ember_seed: 'ember_seed',
  spore_cap: 'spores', button_spores: 'spores', inkcap_spores: 'spores', chanterelle_spores: 'spores', ghostcap_spores: 'spores', glowcap_spores: 'spores', emberfungus_spores: 'spores',
  magpie_egg: 'magpie_egg', eagle_egg: 'eagle_egg', drake_egg: 'drake_egg', fried_egg: 'fried_egg',
  wool: 'wool', linen_thread: 'linen_thread', wick: 'wick',
};
for (const k of Object.keys(FOR)) if (!ICONS[[].concat(FOR[k])[0]]) delete FOR[k];
let s = write();
s += 'Object.assign(ICON24_FOR, {\n' + Object.entries(FOR).map(([a, b]) => `  ${a}: ${JSON.stringify(b).replace(/"/g, "'").replace(/,/g, ', ')},`).join('\n') + '\n});\n';
fs.writeFileSync(only || 'part3.js', s);
