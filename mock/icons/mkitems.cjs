const fs = require('fs'); const items = JSON.parse(fs.readFileSync('items.json', 'utf8'));
const G = {
  'Money and treasure': 'coins crowncoin casket relic chalice crown tablet key comb antler beads pearl shell coral shard',
  'Resources': 'log ore bar stone block bricks essence hide fang bones feather nest egg herb bloom root nuts shroom seed silk scrap molten yarn',
  'Food and drink': 'shrimp meat fish lobster swordfish bread apple tankard pail cheese',
  'Weapons and armour': 'dagger sword axe pickaxe helm shield legs body gloves boots bow arrow tips shaft staff hat scarf',
  'Tools': 'tinderbox knife net rod cage harpoon needle chisel lockpick trowel pestle snare boxtrap saw nails spade shears spyglass divehelm',
  'Jewellery, gems, potions, runes': 'amulet gem vial rune ward',
  'Crafted goods': 'plank bench table hearth workbench larder altar portal pool crate boat cloth rug tapestry glass lens floatball orb pane vase millstone pillar bust gargoyle candle lantern spring mouse bird orrery musicbox gear paper notes page book map scroll lute fiddle harp panpipe strings pegs soundbox tagged sack',
  'Pets': 'paw whistle',
};
const groupOf = {}; for (const [g, s] of Object.entries(G)) for (const k of s.split(' ')) groupOf[k] = g;
const order = Object.keys(G).concat('Other');
const rows = items.map(([id, name, ic]) => [id, name, ic, groupOf[ic[0]] || 'Other']);
rows.sort((a, b) => order.indexOf(a[3]) - order.indexOf(b[3]));
const ui = [['tab_bag', 'Items tab', ['bag'], 'Tabs and skills'], ['tab_star', 'Skills tab', ['star'], 'Tabs and skills'], ['tab_combat', 'Combat tab', ['sword', '#cfd5dd'], 'Tabs and skills'], ['tab_prayer', 'Prayer tab', ['prayer'], 'Tabs and skills'], ['tab_magic', 'Magic tab', ['staff', '#7fa8ff'], 'Tabs and skills'], ['tab_quests', 'Quests tab', ['scroll'], 'Tabs and skills'], ['tab_menu', 'Menu tab', ['gear'], 'Tabs and skills'],
  ['sk_strength', 'Strength', ['fist'], 'Tabs and skills'], ['sk_defence', 'Defence', ['shield', '#8b8f99'], 'Tabs and skills'], ['sk_hitpoints', 'Hitpoints', ['heart'], 'Tabs and skills'], ['sk_firemaking', 'Firemaking', ['flame'], 'Tabs and skills'], ['sk_thieving', 'Thieving', ['mask'], 'Tabs and skills']];
const all = ui.concat(rows);
fs.writeFileSync('items.js', '// every item in the game (and the tab and skill icons), for the icon sheet: [id, name, today\'s icon, group]\nconst SHEET_ITEMS = ' + JSON.stringify(all).replace(/\],\[/g, '],\n[') + ';\n');
console.log(all.length, rows.filter(r => r[3] === 'Other').map(r => r[2][0]).join(' '));
