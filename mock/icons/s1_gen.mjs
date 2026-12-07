// helper 1 generator: builds part1.js from code-drawn maps
import { Grid } from './grid.mjs';
import fs from 'fs';
const icons = {}, FOR = {};
const def = (key, col, col2, fn) => { const g = new Grid(); fn(g); const r = g.rows(); if (/[^.]/.test(r[0] + r[23]) || r.some(l => l[0] !== '.' || l[23] !== '.')) center(g); icons[key] = { col, col2, g }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// shading helpers: return (x,y)=>char
const grad = (ramp, ax, ay, bx, by) => (x, y) => { const dx = bx - ax, dy = by - ay; const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, .999); return ramp[Math.floor(t * ramp.length)]; };
const rad = (ramp, hx, hy, R) => (x, y) => ramp[Math.floor(clamp(Math.hypot(x - hx, y - hy) / R, 0, .999) * ramp.length)];
const fill = (g, test, c) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (test(x, y)) g.set(x, y, typeof c === 'function' ? c(x, y) : c); return g; };
const stamp = (g, x0, y0, rows) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && c !== ' ') g.set(x0 + i, y0 + j, c); }));
const inEl = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rrect = (x0, y0, x1, y1, r) => (x, y) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false; const cx = clamp(x, x0 + r, x1 - r), cy = clamp(y, y0 + r, y1 - r); return Math.hypot(x - cx, y - cy) <= r + .3; };
const inPoly = pts => (x, y) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
// thick shaded rod from a to b; ramp across the rod, first char on the upper-left side
const rod = (g, ax, ay, bx, by, w, ramp) => {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; // normal
  const s = (nx + ny) > 0 ? -1 : 1; // pick the normal pointing up-left
  fill(g, (x, y) => { const t = ((x - ax) * dx + (y - ay) * dy) / (L * L); if (t < 0 || t > 1) return false; const d = ((x - ax) * nx + (y - ay) * ny) * s; return Math.abs(d) <= w / 2; },
    (x, y) => { const d = ((x - ax) * nx + (y - ay) * ny) * s; const t = clamp((w / 2 - d) / (w + .01), 0, .999); return ramp[Math.floor(t * ramp.length)]; });
};
// shift the drawing so its bounding box sits centred in the cell
const center = g => { let x0 = 99, y0 = 99, x1 = -1, y1 = -1; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const dx = Math.floor((23 - x1 - x0) / 2), dy = Math.floor((23 - y1 - y0) / 2); const old = g.rows(); g.p = g.p.map(r => r.map(() => '.')); old.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') g.set(x + dx, y + dy, c); })); };
// raised stamp: shadow down-right, body, highlight on top-left edges
const emboss = (g, x0, y0, rows, body, hi, sh) => { const on = (i, j) => rows[j] && rows[j][i] === 'X';
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'X') g.set(x0 + i + 1, y0 + j + 1, sh); }));
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'X') g.set(x0 + i, y0 + j, (!on(i - 1, j) || !on(i, j - 1)) ? hi : body); })); };
const lit = (ramp, cx, cy, R) => rad(ramp, cx - R * .45, cy - R * .45, R * 1.75);

// ============ (a) TABS ============
def('ui_bag', '#a0683a', null, g => {
  // carry loop and shoulder straps at the sides
  fill(g, (x, y) => { const d = Math.hypot((x - 11.5) / 3.2, (y - 4) / 2.6); return y <= 4 && d <= 1 && d >= .5; }, 'L');
  fill(g, (x, y) => (x === 3 || x === 20) && y >= 6 && y <= 19, (x, y) => x === 3 ? 'L' : 'W');
  // side pockets
  fill(g, rrect(2, 12, 5, 20, 1.2), grad('345', 2, 0, 5, 0)); fill(g, rrect(18, 12, 21, 20, 1.2), '5');
  // body
  fill(g, rrect(4, 4, 19, 21, 4), grad('2333344', 4, 4, 19, 21));
  // front pocket
  fill(g, rrect(7, 14, 16, 20, 1.5), grad('2334', 7, 14, 16, 20));
  for (let x = 8; x <= 15; x++) g.set(x, 14, '5');
  fill(g, (x, y) => x >= 7 && x <= 16 && y === 15, '2');
  for (let x = 8; x <= 15; x += 2) g.set(x, 19, '2');
  // top flap, lighter, with a shadow line under it
  fill(g, (x, y) => rrect(5, 4, 18, 9, 3)(x, y) || inEl(11.5, 9, 6.5, 2.4)(x, y) && y >= 9, grad('12223', 5, 4, 18, 12));
  for (let x = 5; x <= 18; x++) { let y = 12; while (y > 4 && g.get(x, y) !== '2' && g.get(x, y) !== '3' && g.get(x, y) !== '1') y--; if (y > 8) g.set(x, y + 1, '5'); }
  // strap down the middle with the ember buckle
  fill(g, (x, y) => (x === 11 || x === 12) && y >= 4 && y <= 13, (x) => x === 11 ? 'L' : 'W');
  stamp(g, 10, 10, ['oyyo', 'yeEy', 'oOOO']);
  g.set(5, 18, 'i'); g.set(18, 18, 'I');
});
def('ui_skills', '#d0883a', null, g => {
  // axis
  fill(g, (x, y) => x >= 2 && x <= 3 && y >= 2 && y <= 21, (x) => x === 2 ? 'i' : 'I');
  fill(g, (x, y) => x >= 2 && x <= 21 && y >= 20 && y <= 21, (x, y) => y === 20 ? 'i' : 'j');
  g.set(2, 2, 's'); g.set(21, 21, 'j');
  // four rising flat-topped bars
  [[5, 16], [9, 12], [13, 8], [17, 4]].forEach(([x0, top]) => fill(g, (x, y) => x >= x0 && x <= x0 + 2 && y >= top && y <= 19, (x, y) => y === top ? '1' : x === x0 ? '2' : x === x0 + 1 ? '3' : '4'));
  // tick marks
  for (const y of [6, 10, 14]) g.set(4, y, 'i');
});
const sword = (g, flip, len = 12) => {
  const F = (x) => flip ? 23 - x : x;
  for (let i = 0; i <= len; i++) {
    const x = 8 + i, y = 15 - i;
    g.set(F(x), y, flip ? 'I' : 's'); g.set(F(x + 1), y, 'i'); g.set(F(x + 1), y + 1, flip ? 's' : 'I');
  }
  g.set(F(9 + len), 15 - len - 1, 's'); g.set(F(9 + len), 15 - len, 'i');
  // fuller
  for (let i = 2; i < len - 1; i++) g.set(F(9 + i), 15 - i, flip ? 'i' : 'I');
  // guard
  [[5, 13], [6, 14], [7, 15], [8, 16], [9, 17], [10, 18]].forEach(([x, y], k) => { g.set(F(x), y, k < 2 ? 'Y' : 'y'); g.set(F(x + 1), y, 'o'); });
  // grip
  [[6, 17], [5, 18], [4, 19]].forEach(([x, y], k) => { g.set(F(x), y, k % 2 ? 'L' : 'l'); g.set(F(x + 1), y, 'L'); });
  stamp(g, flip ? F(4) : 2, 19, flip ? ['oy', 'Oo'] : ['yo', 'oO']);
};
def('ui_combat', '#8b8f99', null, g => { sword(g, true, 11); sword(g, false, 11); });
def('ui_prayer', '#f2c448', null, g => {
  // halo with rays
  for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; for (let r = 8.6; r <= 10.1; r += .5) g.set(12 + Math.cos(t) * r, 9 + Math.sin(t) * r, r < 9.6 ? 'y' : 'o'); }
  fill(g, (x, y) => { const d = Math.hypot(x - 12, y - 9); return d <= 7.6 && d >= 6.3; }, (x, y) => (x + y < 21 ? 'Y' : 'o'));
  fill(g, (x, y) => Math.hypot(x - 12, y - 9) < 6.3, 'X');
  fill(g, (x, y) => Math.hypot(x - 12, y - 9) < 5.2, 'Z');
  // flame
  stamp(g, 10, 2, ['..z..', '.zz..', '.zzZ.', 'Zzzz.', 'ZzYzZ', 'Zzzz.', '.ZzZ.']);
  // candle
  fill(g, (x, y) => x >= 9 && x <= 14 && y >= 9 && y <= 19, (x) => 'xxqqQQ'[x - 9]);
  stamp(g, 9, 9, ['x..', 'x', 'q']); g.set(12, 8, 'k');
  g.set(10, 12, 'x'); g.set(10, 13, 'x');
  // dish
  fill(g, (x, y) => x >= 5 && x <= 18 && y >= 19 && y <= 21 && !(y === 21 && (x < 7 || x > 16)), grad('YyoO', 5, 19, 10, 23));
});
def('ui_magic', '#c494e6', null, g => {
  rod(g, 3.5, 21, 13.5, 11, 2.4, 'hwW');
  // gold claw holding the orb
  stamp(g, 11, 9, ['.y...', 'yo...', 'o.....', '......']);
  fill(g, inEl(16, 7.5, 5, 5), lit('1123345', 16, 7.5, 5));
  stamp(g, 13, 10, ['yo.....', '.yoo..', '..yOO']);
  g.set(14, 5, 'x'); g.set(15, 5, 'x'); g.set(14, 6, 'x');
  // sparkles
  stamp(g, 3, 3, ['.1.', '1x1', '.1.']);
  stamp(g, 19, 15, ['.2.', '2x2', '.2.']);
  g.set(7, 9, '2'); g.set(21, 2, '1');
});
def('ui_quests', '#e2483a', null, g => {
  fill(g, (x, y) => x >= 5 && x <= 18 && y >= 5 && y <= 19, grad('ppppP', 5, 5, 18, 19));
  for (const y of [8, 10, 12, 14]) for (let x = 7; x <= (y === 14 ? 11 : 16); x++) g.set(x, y, 'P');
  // rolls
  const roll = (y) => { fill(g, (x, yy) => x >= 4 && x <= 19 && yy >= y && yy <= y + 2, (x, yy) => ['p', 'P', 'Q'][yy - y]); fill(g, (x, yy) => (x === 3 || x === 20) && yy >= y && yy <= y + 2, (x, yy) => yy === y ? 'h' : yy === y + 1 ? 'w' : 'W'); fill(g, (x, yy) => (x === 2 || x === 21) && yy === y + 1, 'w'); };
  roll(3); roll(19);
  // wax seal and ribbon
  stamp(g, 14, 15, ['.r..', '.rr', 'rRR', '..']);
  fill(g, inEl(16, 16, 2.6, 2.6), (x, y) => (x + y < 31 ? '3' : '4'));
  g.set(15, 15, '2'); g.set(16, 16, '5'); g.set(16, 15, '5'); g.set(15, 16, '5');
  stamp(g, 15, 18, ['3.4', '4..']);
});
def('ui_menu', '#8b8f99', null, g => {
  fill(g, (x, y) => { const dx = x - 11.5, dy = y - 11.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); return r <= 7.2 || (r <= 10 && Math.cos(8 * a + .4) > .25); }, lit('siiIIjj', 11.5, 11.5, 10));
  fill(g, (x, y) => Math.hypot(x - 11.5, y - 11.5) <= 3.6, (x, y) => x + y < 23 ? 'j' : 'I');
  fill(g, (x, y) => Math.hypot(x - 11.5, y - 11.5) <= 2.2, 'E');
  g.set(11, 11, 'z'); g.set(12, 11, 'e'); g.set(11, 12, 'e'); g.set(12, 12, 'e');
});

// ============ (b) SKILLS ============
def('ui_attack', '#8b8f99', null, g => {
  for (let i = 0; i <= 13; i++) { const x = 6 + i, y = 16 - i; g.set(x, y, 's'); g.set(x + 1, y, 'i'); g.set(x + 1, y + 1, 'I'); if (i > 1 && i < 12) g.set(x + 1, y, i % 4 === 0 ? 's' : 'i'); }
  g.set(20, 2, 's'); g.set(21, 2, 'i');
  // chip
  g.set(16, 7, '.');
  [[2, 13], [3, 14], [4, 15], [5, 16], [6, 17], [7, 18], [8, 19], [9, 20]].forEach(([x, y], k) => { g.set(x, y, k < 3 ? 'Y' : 'y'); g.set(x + 1, y, 'o'); });
  g.set(4, 13, 'e'); g.set(9, 18, 'e');
  [[4, 18], [3, 19]].forEach(([x, y], k) => { g.set(x, y, 'l'); g.set(x + 1, y, 'L'); });
  g.set(4, 18, 'l'); stamp(g, 1, 20, ['yo', 'oO']);
});
def('ui_strength', '#a8b0bc', null, g => {
  // flared cuff of an iron gauntlet, fist raised
  fill(g, inPoly([[6, 22], [18, 22], [16, 15], [8, 15]]), grad('123345', 6, 15, 18, 22));
  for (let x = 7; x <= 17; x++) g.set(x, 21, '5');
  g.set(9, 19, 's'); g.set(15, 19, 'j');
  stamp(g, 11, 18, ['ze', 'EE']);
  fill(g, (x, y) => x >= 8 && x <= 15 && y === 14, (x) => x < 12 ? 'l' : 'L');
  // fist: one rounded block, fingers marked only by dark seams
  fill(g, (x, y) => rrect(4, 4, 19, 14, 3)(x, y), grad('122334', 4, 4, 19, 14));
  for (const x of [8, 12, 16]) for (let y = 4; y <= 9; y++) if (g.get(x, y) !== '.') g.set(x, y, '5');
  // knuckle plates
  for (const x0 of [5, 9, 13, 17]) { g.set(x0, 6, 's'); g.set(x0 + 1, 6, '1'); }
  for (let x = 4; x <= 19; x++) if (g.get(x, 9) !== '.') g.set(x, 9, '4');
  // thumb plate across the front
  fill(g, rrect(5, 10, 14, 13, 1.4), (x, y) => y === 10 ? '1' : y === 13 ? '5' : x > 12 ? '4' : '2');
  g.set(8, 11, 's'); g.set(12, 11, 'i');
  stamp(g, 1, 2, ['x', '.', 'x']); stamp(g, 22, 2, ['x', '', 'x']);
});
def('ui_defence', '#3466b4', null, g => {
  const shield = (x, y) => y >= 3 && y <= 21 && (y <= 11 ? x >= 3 && x <= 20 : Math.abs(x - 11.5) <= 8.5 * Math.sqrt(1 - ((y - 11) / 10.6) ** 2));
  fill(g, shield, rad('ssiiIj', 4, 3, 22));
  fill(g, (x, y) => shield(x, y) && shield(x - 2, y) && shield(x + 2, y) && shield(x, y - 2) && shield(x, y + 2), (x, y) => (x < 12) === (y < 11) ? '2' : '4');
  // chevron of the ember
  fill(g, (x, y) => x >= 11 && x <= 12 && y >= 5 && y <= 18, 'I');
  fill(g, (x, y) => y >= 10 && y <= 11 && x >= 5 && x <= 18, 'I');
  fill(g, inEl(11.5, 10.5, 3, 3), rad('ssiIj', 10, 9, 5));
  stamp(g, 10, 8, ['..', '.e', 'eZe', 'ezZ', '.E']);
  g.set(11, 9, 'Z'); g.set(10, 9, '.');
  // rivets
  [[5, 5], [18, 5], [5, 12], [18, 12], [11, 19]].forEach(([x, y]) => g.set(x, y, 's'));
});
def('ui_hitpoints', '#e2483a', null, g => {
  fill(g, (x, y) => { const u = (x - 11.5) / 8.6, v = -(y - 9.8) / 8.6; return (u * u + v * v - 1) ** 3 - u * u * v * v * v <= 0; }, rad('11233345', 7, 5, 17));
  stamp(g, 6, 5, ['.xx', 'xx1', 'x1']);
  g.set(15, 6, '1');
  center(g);
});
def('ui_firemaking', '#c08850', null, g => {
  rod(g, 3, 20, 18, 15, 3.2, 'hwW');
  rod(g, 20, 20, 5, 15, 3.2, 'hwW');
  stamp(g, 2, 19, ['hh', 'hW']); stamp(g, 20, 19, ['hh', 'Wh']);
  fill(g, (x, y) => { const v = (y - 2) / 15; if (v < 0 || v > 1) return false; const w = 7 * Math.sin(v * Math.PI * .62 + .15) * (v < .9 ? 1 : 1); return Math.abs(x - 11.5 - (1 - v) * 1.5 * Math.sin(v * 9)) <= w; },
    (x, y) => { const dx = x - 11.5, dy = y - 12; const d = Math.hypot(dx * 1.4, dy * .9); return d < 3 ? 'z' : d < 5.5 ? 'Z' : d < 8 ? 'e' : 'X'; });
  g.set(16, 5, 'X'); g.set(17, 4, 'e'); g.set(6, 6, 'e');
});
def('ui_thieving', '#c48c22', null, g => {
  // a brass padlock being picked
  fill(g, (x, y) => { const d = Math.hypot(x - 10, (y - 8) * 1.05); return y <= 10 && d <= 5.6 && d >= 3.3; }, (x, y) => x < 9 ? 's' : x < 12 ? 'i' : 'I');
  fill(g, rrect(3, 9, 17, 21, 2.2), grad('1223345', 3, 9, 17, 21));
  for (let x = 4; x <= 16; x++) { g.set(x, 11, '2'); g.set(x, 19, '4'); }
  [[5, 10], [15, 10], [5, 20], [15, 20]].forEach(([x, y]) => g.set(x, y, 'Y'));
  // keyhole
  fill(g, inEl(10, 14, 1.4, 1.4), 'k'); stamp(g, 10, 15, ['k', 'k']); g.set(9, 15, 'k'); g.set(11, 15, 'k');
  // tension wrench out of the keyhole
  fill(g, (x, y) => y === 16 && x >= 10 && x <= 15, 'j'); stamp(g, 15, 16, ['j', 'j', 'I']);
  // the pick, angled out to the up-right, with a leather-wrapped handle
  for (let i = 0; i <= 9; i++) g.set(11 + i, 14 - Math.round(i * .5), i < 2 ? 'i' : 's');
  for (let i = 0; i <= 9; i++) g.set(11 + i, 15 - Math.round(i * .5), i < 2 ? 'j' : 'I');
  rod(g, 18, 10.5, 22, 8.5, 2.4, 'lLL');
  g.set(12, 12, 'i');
  // sparkle of a turned pin
  stamp(g, 18, 15, ['.z.', 'zZz', '.z.']);
});
def('ui_farming', '#7cc454', null, g => {
  fill(g, inEl(11.5, 21, 9, 4), (x, y) => y < 19 ? 'w' : 'W'); fill(g, (x, y) => y > 21, '.');
  [[6, 19], [14, 19], [17, 20], [9, 20]].forEach(([x, y]) => g.set(x, y, 'h'));
  for (let y = 9; y <= 18; y++) { g.set(11 + (y < 13 ? 1 : 0), y, 'G'); g.set(12 + (y < 13 ? 1 : 0), y, '4'); }
  fill(g, (x, y) => { const u = (x - 6.5), v = (y - 9.5); const a = .6; const xr = u * Math.cos(a) + v * Math.sin(a), yr = -u * Math.sin(a) + v * Math.cos(a); return (xr / 6) ** 2 + (yr / 2.8) ** 2 <= 1; }, rad('12234', 3, 7, 9));
  fill(g, (x, y) => { const u = (x - 17), v = (y - 7); const a = -.7; const xr = u * Math.cos(a) + v * Math.sin(a), yr = -u * Math.sin(a) + v * Math.cos(a); return (xr / 5.5) ** 2 + (yr / 3) ** 2 <= 1; }, rad('12234', 14, 4, 9));
  // leaf veins
  for (let i = 0; i < 4; i++) g.set(5 + i, 8 + Math.round(i * .7), '4');
  for (let i = 0; i < 4; i++) g.set(14 + i, 8 - Math.round(i * .7), '4');
  g.set(12, 9, '3'); g.set(13, 9, '3');
});
def('ui_slayer', '#eadfc4', null, g => {
  fill(g, inEl(11.5, 9.5, 8.3, 7.6), rad('11223345', 7, 5, 16));
  fill(g, (x, y) => x >= 7 && x <= 16 && y >= 14 && y <= 20 && !(y === 20 && (x === 7 || x === 16)), (x, y) => x > 14 ? '4' : '3');
  fill(g, (x, y) => x >= 5 && x <= 18 && y >= 14 && y <= 15 && inEl(11.5, 9.5, 8.3, 7.6)(x, y), (x) => x > 15 ? '4' : '3');
  // eyes with ember glow
  fill(g, inEl(8, 11.5, 2.4, 2.2), 'k'); fill(g, inEl(15, 11.5, 2.4, 2.2), 'k');
  g.set(8, 12, 'e'); g.set(15, 12, 'e'); g.set(8, 11, 'E'); g.set(15, 11, 'E');
  // nose
  stamp(g, 11, 14, ['kk', 'kk']); g.set(11, 15, 'k'); g.set(12, 13, '4');
  // teeth
  for (let x = 8; x <= 15; x++) g.set(x, 18, x % 2 ? '5' : '4');
  for (let x = 8; x <= 15; x += 2) g.set(x, 17, '5');
  // crack
  stamp(g, 14, 3, ['4', '.4', '4.', '.4']);
});
def('ui_scribing', '#f4f0e8', null, g => {
  // ink pot
  fill(g, rrect(13, 15, 21, 21, 2), grad('iIIjj', 13, 15, 21, 21));
  fill(g, (x, y) => x >= 15 && x <= 19 && y === 14, 'j'); fill(g, (x, y) => x >= 15 && x <= 19 && y === 15, 'k');
  g.set(14, 17, 's');
  // feather vane
  fill(g, (x, y) => { const t = (x - y + 16) / 2, s = (x + y - 23) / Math.SQRT2; const along = (x - 3) * .707 - (y - 20) * .707; if (along < 6 || along > 25) return false; const half = 3.6 * Math.sin((along - 6) / 19 * Math.PI) ** .7; const perp = (x - 3) * .707 + (y - 20) * .707; return Math.abs(perp) <= half; },
    (x, y) => { const perp = (x - 3) * .707 + (y - 20) * .707; return perp < -1.5 ? '1' : perp < 0 ? '2' : perp < 1.5 ? '3' : '4'; });
  // notches in the vane
  g.set(9, 9, '.'); g.set(13, 11, '.'); g.set(17, 7, '.');
  // shaft
  for (let i = 0; i < 16; i++) g.set(4 + i, 19 - i, i < 4 ? 'q' : 'Q');
  // nib in the pot
  stamp(g, 2, 20, ['j', 'k']); g.set(3, 19, 'I'); g.set(3, 20, 'j');
});
def('ui_spelunking', '#e2c47c', null, g => {
  // coil
  for (const [cx, cy, r] of [[11, 12, 8.2], [11, 12, 5.5]]) fill(g, (x, y) => { const d = Math.hypot((x - cx), (y - cy) * 1.15); return d <= r && d >= r - 2.7; }, (x, y) => { const d = Math.hypot((x - cx), (y - cy) * 1.15); return d > r - 1 ? ((x + y) < cx + cy ? 't' : 'T') : (x + y) % 3 === 0 ? 'T' : 't'; });
  fill(g, (x, y) => Math.hypot(x - 11, (y - 12) * 1.15) < 2.6, '.');
  // twist marks
  for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; g.set(11 + Math.cos(t) * 7, 12 + Math.sin(t) * 7 / 1.15, 'T'); }
  // loose end down to a piton
  for (let y = 16; y <= 20; y++) { g.set(18 + (y > 18 ? 1 : 0), y, 't'); g.set(19 + (y > 18 ? 1 : 0), y, 'T'); }
  stamp(g, 17, 19, ['.iii', 'sijI', 'iI.j', '.Ij.']);
  stamp(g, 18, 21, ['.iI', '..j']);
});
def('ui_astronomy', '#f2c448', null, g => {
  const cx = 11, cy = 12.5, R = 10.5, r = 4.4;
  const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5; const rr = k % 2 ? r : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  fill(g, inPoly(pts), (x, y) => {
    const a = Math.atan2(y + .5 - cy, x + .5 - cx); let best = 0, bd = 9;
    for (let k = 0; k < 5; k++) { const ak = -Math.PI / 2 + k * 2 * Math.PI / 5; let d = Math.atan2(Math.sin(a - ak), Math.cos(a - ak)); if (Math.abs(d) < Math.abs(bd)) { bd = d; best = ak; } }
    const n = best + (bd > 0 ? 1 : -1) * 1.2; const l = -(Math.cos(n) + Math.sin(n)) / Math.SQRT2;
    return l > .55 ? 'Y' : l > .1 ? 'y' : l > -.4 ? 'o' : 'O';
  });
  g.set(11, 12, 'z'); g.set(10, 12, 'Y');
  stamp(g, 18, 2, ['.b.', 'bxb', '.b.']);
  stamp(g, 19, 17, ['.Y.', 'YxY', '.Y.']);
  g.set(2, 3, 'b');
});
def('ui_agility', '#5a9a4a', null, g => {
  // hurdle: two posts and a striped bar
  fill(g, (x, y) => (x === 8 || x === 16) && y >= 17 && y <= 21, (x) => x === 8 ? 'h' : 'w');
  stamp(g, 7, 21, ['W.......W.']); g.set(9, 21, 'W'); g.set(15, 21, 'W'); g.set(17, 21, 'W');
  fill(g, (x, y) => x >= 7 && x <= 17 && y >= 16 && y <= 17, (x, y) => ((x >> 1) % 2 ? (y === 16 ? 'x' : 'q') : (y === 16 ? 'r' : 'R')));
  // runner mid-leap: back leg trailing, front leg reaching forward
  rod(g, 10, 10, 6, 12, 2.2, 'lL'); rod(g, 6, 12, 3, 10, 2, 'LL'); g.set(2, 10, 'W'); g.set(2, 9, 'W');
  rod(g, 11, 10, 16, 10, 2.4, 'lL'); rod(g, 16, 10, 19, 13, 2, 'lL'); stamp(g, 19, 13, ['WW']);
  // tunic torso leaning forward
  fill(g, inPoly([[10, 3], [14, 4], [13, 10.5], [9, 10.5]]), grad('12234', 9, 3, 14, 10));
  fill(g, (x, y) => y === 10 && x >= 9 && x <= 13, 'L');
  // arms
  rod(g, 13, 5, 17, 3, 2, 'fF'); rod(g, 10, 5, 6, 7, 2, 'fF');
  // head
  fill(g, inEl(15, 1.8, 1.8, 1.6), (x, y) => x + y < 16 ? 'f' : 'F'); g.set(14, 1, 'w'); g.set(13, 1, 'w'); g.set(14, 0, 'w');
  // speed lines
  [[0, 4, 4], [0, 6, 3], [0, 14, 4]].forEach(([x0, y, x1]) => { for (let x = x0; x <= x1; x++) g.set(x, y, 'i'); });
  center(g);
});
// ============ (c) ITEMS ============
def('coins', '#f2c448', null, g => {
  const flat = (cx, cy) => { fill(g, inEl(cx, cy + 1, 4.6, 2), 'O'); fill(g, inEl(cx, cy, 4.6, 2), (x, y) => (y < cy ? 'Y' : x < cx ? 'y' : 'o')); g.set(cx, cy, 'X'); };
  // stack on the left
  [19, 17, 15, 13, 11].forEach(y => flat(7, y));
  // scatter
  flat(17, 20);
  // standing coin
  fill(g, inEl(15, 12, 6.5, 6.5), 'O');
  fill(g, inEl(14.5, 11.8, 6, 6.2), rad('Yyyyoo', 12, 9, 10));
  fill(g, (x, y) => { const d = Math.hypot(x - 14.5, (y - 11.8) * .97); return d <= 4.6 && d >= 3.8; }, (x, y) => x + y < 26 ? 'o' : 'Y');
  // ember stamp
  stamp(g, 13, 8, ['.E..', '.EE.', 'EeE.', 'EzeE', '.EE.']);
  g.set(15, 9, '.'); fill(g, (x, y) => x === 15 && y === 9, 'y');
});
def('crowned_coin', '#f2c448', null, g => {
  fill(g, inEl(12.3, 12.3, 9.4, 9.4), 'O');
  fill(g, inEl(11.5, 11.5, 9.2, 9.2), rad('Yyyyy', 8, 7, 15));
  fill(g, (x, y) => { const d = Math.hypot(x - 11.5, y - 11.5); return d <= 9.3 && d >= 8.1; }, (x, y) => (x + y) < 22 ? 'Y' : 'o');
  for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; g.set(11.5 + Math.cos(t) * 7, 11.5 + Math.sin(t) * 7, 'o'); }
  // crown struck deep into the face
  emboss(g, 6, 7, ['X....X....X', 'XX..XXX..XX', 'XXX.XXX.XXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.'], 'O', 'o', 'Y');
  g.set(8, 11, 'r'); g.set(11, 11, 'b'); g.set(14, 11, 'r');
  g.set(6, 6, 'o'); g.set(11, 6, 'o'); g.set(16, 6, 'o');
  center(g);
});
def('casket', '#8a5a30', null, g => {
  fill(g, (x, y) => x >= 3 && x <= 20 && y >= 11 && y <= 20, grad('2233344', 3, 11, 20, 20));
  fill(g, (x, y) => x >= 3 && x <= 20 && y >= 4 && y <= 10 && inEl(11.5, 11, 9, 7)(x, y), grad('122334', 3, 4, 20, 10));
  for (let x = 3; x <= 20; x++) g.set(x, 11, '5');
  // grain
  [[5, 14, 9], [12, 17, 15], [5, 18, 7], [10, 7, 13]].forEach(([x0, y, x1]) => { for (let x = x0; x <= x1; x++) g.set(x, y, '4'); });
  // gold bands
  for (const bx of [5, 17]) fill(g, (x, y) => (x === bx || x === bx + 1) && y >= 4 && y <= 20 && g.get(x, y) !== '.', (x, y) => x === bx ? 'y' : 'o');
  // lock
  fill(g, (x, y) => x >= 10 && x <= 13 && y >= 10 && y <= 14, (x, y) => (x === 10 || y === 10) ? 'Y' : 'o');
  g.set(11, 12, 'k'); g.set(12, 12, 'k'); g.set(11, 13, 'k');
  // feet
  stamp(g, 3, 21, ['OO..............OO']);
  g.set(6, 6, 'Y');
});
def('sunken_chest', '#5a4a3a', null, g => {
  // tilted body
  fill(g, inPoly([[2, 12], [19, 9], [21, 19], [4, 22]]), grad('233344', 2, 9, 21, 22));
  // lid ajar
  fill(g, inPoly([[2, 11], [19, 8], [19, 5], [16, 3], [4, 6], [1, 8]]), grad('12334', 1, 3, 19, 11));
  // gold glow in the gap
  for (let x = 4; x <= 17; x++) g.set(x, Math.round(11.5 - (x - 2) * 3 / 17), x % 3 ? 'y' : 'Y');
  // rusty bands
  for (let y = 0; y < 24; y++) { if (g.get(6 + Math.round(y * .1), y) !== '.') g.set(6 + Math.round(y * .1), y, 'X'); if (g.get(16 + Math.round(y * .1), y) !== '.' && y > 3) g.set(16 + Math.round(y * .1), y, 'E'); }
  // barnacles
  [[9, 18], [12, 19], [10, 16], [19, 15], [4, 19], [13, 5]].forEach(([x, y]) => { g.set(x, y, 'c'); g.set(x + 1, y, 'C'); });
  g.set(9, 17, 'x'); g.set(19, 14, 'x');
  // seaweed draping
  [[14, 3, 9], [12, 4, 12], [3, 7, 13]].forEach(([x, y0, y1]) => { for (let y = y0; y <= y1; y++) { g.set(x + ((y >> 1) % 2), y, y < y0 + 3 ? 'g' : 'G'); } });
});
def('hollow_crown', '#f2c448', null, g => {
  const u = x => clamp((x - 11.5) / 9, -1, 1), top = x => 11 + 2.4 * Math.sqrt(1 - u(x) ** 2), bot = x => 18 + 2.4 * Math.sqrt(1 - u(x) ** 2);
  // back points and the inside of the far wall
  [[7, 5], [16, 5]].forEach(([tx, ty]) => fill(g, (x, y) => y >= ty && y <= 12 && Math.abs(x - tx) <= (y - ty) * .4 + .5, (x) => x < tx ? 'o' : 'O'));
  fill(g, (x, y) => x >= 3 && x <= 20 && y >= 9 && y <= top(x), (x, y) => y < 11 ? 'o' : 'O');
  // the hollow: dark floor inside the ring
  fill(g, (x, y) => inEl(11.5, 11.6, 7.8, 2)(x, y) && y > 10 && y <= top(x) - .5, 'W');
  fill(g, (x, y) => inEl(11.5, 12, 6, 1.4)(x, y) && y <= top(x) - .5, 'k');
  // front band, a cylinder lit from the left
  fill(g, (x, y) => x >= 2 && x <= 21 && y >= top(x) && y <= bot(x), (x) => { const v = u(x); return v < -.75 ? 'y' : v < -.2 ? 'Y' : v < .45 ? 'y' : v < .8 ? 'o' : 'O'; });
  // beaded rims and engraved scroll
  for (let x = 3; x <= 20; x++) { g.set(x, Math.round(top(x)), x % 2 ? 'Y' : 'o'); g.set(x, Math.round(bot(x)), x % 2 ? 'o' : 'O'); }
  for (let x = 3; x <= 20; x++) if (x % 4 === 1) { const y = Math.round((top(x) + bot(x)) / 2); g.set(x, y, 'O'); g.set(x + 1, y - 1, 'O'); }
  // front points with pearl tips
  [[3, 4, .35], [11.5, 1, .45], [20, 4, .35]].forEach(([tx, ty, k]) => fill(g, (x, y) => y >= ty + 1 && y <= top(x) + .5 && Math.abs(x - tx) <= (y - ty) * k + .4, (x) => x < tx ? 'Y' : x > tx + .5 ? 'o' : 'y'));
  g.set(3, 3, 'x'); g.set(11, 1, 'x'); g.set(12, 1, 'q'); g.set(20, 3, 'x');
  // gems: ruby centre, sapphires, emeralds on the point
  stamp(g, 10, 14, ['YrrY', 'rnrR', 'YRRY']);
  stamp(g, 5, 14, ['bB', 'BB']); stamp(g, 17, 14, ['bB', 'BB']);
  stamp(g, 11, 6, ['g', 'G']); g.set(12, 7, 'G'); g.set(12, 6, 'g');
  g.set(3, 8, 'r'); g.set(20, 8, 'R');
});
def('moon_chalice', '#c8d8e8', null, g => {
  fill(g, (x, y) => y >= 3 && y <= 11 && Math.abs(x - 11.5) <= 8 - (y - 3) * .55, grad('112334', 4, 3, 19, 12));
  fill(g, inEl(11.5, 3.5, 7.5, 1.6), (x, y) => y <= 3 ? '1' : '5');
  fill(g, inEl(11.5, 3.8, 6, 1), 'v');
  fill(g, (x, y) => y >= 12 && y <= 17 && Math.abs(x - 11.5) <= (y === 12 || y === 17 ? 2 : 1), (x) => x < 11 ? '2' : x < 13 ? '3' : '4');
  stamp(g, 9, 14, ['.....']); for (let x = 9; x <= 14; x++) g.set(x, 14, x < 12 ? '2' : '4');
  fill(g, inEl(11.5, 19.5, 6, 2.2), grad('12345', 5, 18, 18, 22));
  // crescent moon engraved
  fill(g, (x, y) => inEl(11.5, 7.5, 2.6, 2.6)(x, y) && !inEl(12.8, 6.8, 2.2, 2.2)(x, y), 'b');
  g.set(6, 5, 'x'); g.set(6, 6, '1'); g.set(7, 8, '1');
});
def('rune_tablet', '#b080e0', null, g => {
  fill(g, (x, y) => rrect(4, 2, 19, 21, 3)(x, y) && !(x + y > 37), grad('cccCC', 4, 2, 20, 22));
  fill(g, (x, y) => rrect(4, 2, 19, 21, 3)(x, y) && !(x + y > 37) && (x === 4 || y === 2 || (x === 5 && y < 20)), 'x');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) === 'x' && (x > 5 || y > 2)) g.set(x, y, 'c');
  g.set(5, 3, 'x'); g.set(6, 3, 'x'); g.set(5, 4, 'x');
  // runes, glowing
  stamp(g, 7, 5, ['1..2.1.11', '2..1.2..2', '21.3..1.2', '1..2.21.3']);
  stamp(g, 7, 11, ['.1..1.212', '121.1..1.', '.1..33.1.', '.1.....3.']);
  stamp(g, 7, 17, ['22.1.3']);
  // crack
  stamp(g, 14, 13, ['C', '.C', '.C', 'C.']);
});
def('bone_comb', '#e8dcc8', null, g => {
  fill(g, (x, y) => x >= 3 && x <= 20 && y >= 5 && y <= 11 && (y >= 8 || inEl(11.5, 9, 9, 4.8)(x, y)), grad('11223', 3, 4, 18, 12));
  for (let x = 3; x <= 20; x++) g.set(x, 11, '4');
  // teeth
  for (let x = 3; x <= 20; x++) if (x % 2 === 1) for (let y = 12; y <= 19 - (x === 3 || x === 19 ? 2 : 0); y++) g.set(x, y, y < 14 ? '3' : '2');
  for (let x = 3; x <= 20; x += 2) g.set(x, 12, '4');
  // carved ring-and-dot
  fill(g, (x, y) => { const d = Math.hypot(x - 11.5, y - 7.5); return d <= 2 && d >= 1.2; }, '4'); g.set(11, 7, '5');
  g.set(6, 8, '4'); g.set(17, 8, '4'); g.set(7, 7, '1');
  // broken tooth
  g.set(13, 19, '.'); g.set(13, 18, '.'); g.set(13, 17, '.');
});
def('antler_charm', '#d8c8a8', null, g => {
  // cord loop
  fill(g, (x, y) => { const d = Math.hypot((x - 6) / 3.5, (y - 5) / 4); return d <= 1 && d >= .65; }, 't');
  g.set(7, 9, 'r'); g.set(8, 9, 'R'); g.set(7, 10, 'R'); g.set(8, 10, 'R');
  // main beam curving from bottom-left to up-right
  for (let i = 0; i <= 14; i++) { const t = i / 14; const x = 8 + t * 11 - Math.sin(t * Math.PI) * 2; const y = 11 + t * 9; rod(g, x, y, x + .01, y + .01, 0, '2'); g.set(x, y, '2'); g.set(x + 1, y, '3'); g.set(x, y + 1, '4'); }
  rod(g, 8, 11, 19, 20, 3, '2345');
  // tines
  rod(g, 11, 13.5, 11, 4, 2.2, '1234'); rod(g, 15, 16.5, 17, 7, 2.2, '1234'); rod(g, 17.5, 18.5, 21, 13, 2, '1234');
  g.set(11, 3, '1'); g.set(17, 6, '1');
  // burr
  fill(g, inEl(8, 11.5, 2.2, 1.8), '4'); g.set(7, 11, '3');
  // carved ember marks
  g.set(13, 16, 'e'); g.set(16, 18, 'e');
});
def('glass_bead', '#6ab0c8', null, g => {
  // a short string of glossy beads
  const cy = x => 4 + 12 * (1 - ((x - 11.5) / 10) ** 2);
  for (let x = 1; x <= 22; x++) g.set(x, cy(x), 't');
  for (let x = 1; x <= 22; x++) if (x % 3 === 0) g.set(x, cy(x), 'T');
  const bead = (x, r) => { const y = cy(x); fill(g, inEl(x, y, r, r * .95), rad('1223345', x - r * .45, y - r * .45, r * 1.9)); g.set(x - r * .45, y - r * .45, 'x'); if (r > 2.5) g.set(x - r * .45 + 1, y - r * .45, 'x'); g.set(x + r * .4, y + r * .45, '2'); };
  bead(4, 2.2); bead(8, 2.8); bead(15, 2.8); bead(19, 2.2);
  bead(11.5, 4);
  fill(g, inEl(11.5, cy(11.5), 1.6, 1.6), (x, y) => g.get(x, y) === 'x' ? 'x' : g.get(x, y));
  // gold spacers
  for (const x of [6, 17]) { g.set(x, cy(x), 'y'); g.set(x, cy(x) + 1, 'o'); }
  // eye on the big bead
  fill(g, inEl(12.5, cy(12) + 1, 1.3, 1.3), 'x'); g.set(12.5, cy(12) + 1, 'B');
  // knot ends
  g.set(1, cy(1) - 1, 'T'); g.set(22, cy(22) - 1, 'T');
});
def('pearl', '#f4f0f0', '#c8b4e8', g => {
  fill(g, inEl(12.5, 13, 8, 8), rad('11233457', 9, 9, 15));
  fill(g, (x, y) => inEl(12.5, 13, 8, 8)(x, y) && Math.hypot(x - 15, y - 16) > 5.5 && Math.hypot(x - 15, y - 16) < 7.5 && x + y > 26, '6');
  stamp(g, 8, 8, ['.xx', 'xx1', 'x1']);
  g.set(17, 18, '1');
  // small companion pearl
  fill(g, inEl(4, 19, 2.3, 2.3), rad('1234', 3, 18, 4)); g.set(3, 18, 'x');
});
def('oyster', '#a8a098', null, g => {
  const sh = (x, y) => inEl(12, 12.5, 9.5, 7.8)(x, y) && !(x > 18 && y < 8);
  fill(g, sh, rad('2233445', 8, 7, 15));
  // growth ridges
  for (const r of [3, 5.2, 7.4]) fill(g, (x, y) => { if (!sh(x, y)) return false; const d = Math.hypot((x - 17) / 1.2, y - 15); return d >= r && d < r + .9; }, (x, y) => (x + y) < 25 ? '1' : '4');
  // hinge and lip
  fill(g, inEl(17.5, 15.5, 2.2, 1.6), '5');
  for (let x = 4; x <= 18; x++) { const y = Math.round(16 + (x - 4) * .12 + Math.sin(x * 1.3) * .8); if (sh(x, y)) g.set(x, y, '5'); }
  g.set(6, 10, 'x'); g.set(9, 7, 'g');
  g.set(10, 7, 'G');
});
def('oyster_meat', '#d8b8a0', null, g => {
  // half shell
  fill(g, inEl(12, 13, 10, 7.5), (x, y) => y > 16 ? 'C' : 'c');
  fill(g, inEl(12, 12.5, 8.6, 6.2), grad('xxqqQ', 4, 7, 20, 18));
  // meat
  fill(g, inEl(12, 12.5, 6.3, 4.6), rad('12233445', 9, 10, 9));
  // frilly mantle edge
  for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 2; if (a % 2) g.set(12 + Math.cos(t) * 6.2, 12.5 + Math.sin(t) * 4.5, '5'); }
  g.set(10, 10, 'x'); g.set(11, 10, 'x'); g.set(9, 11, 'x');
  g.set(14, 14, '4'); g.set(15, 13, '4');
  // shell ridges
  [[3, 17], [6, 19], [17, 19], [20, 17]].forEach(([x, y]) => g.set(x, y, 'C'));
});
def('cooked_oyster', '#c8905a', null, g => {
  fill(g, inEl(12, 14, 10, 6.5), (x, y) => y > 17 ? 'C' : 'c');
  fill(g, inEl(12, 13.5, 8.6, 5.2), 'Q');
  // browned, crumbed top, domed
  fill(g, inEl(12, 12.5, 7.4, 5.3), rad('2233344', 9, 9, 10));
  // grill / sear marks
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const x = 7 + i * 4 + k, y = 9 + k; if (inEl(12, 12.5, 6.8, 4.8)(x, y)) g.set(x, y, '5'); }
  // crumbs
  [[9, 9], [13, 8], [16, 11], [8, 13]].forEach(([x, y]) => g.set(x, y, '1'));
  // herb
  stamp(g, 15, 13, ['.g', 'gG']);
  // steam
  stamp(g, 6, 1, ['.x...', 'x....', '.x..x', '..x.x', '.x...']);
  stamp(g, 15, 2, ['.q', 'q.', '.q']);
});
def('coral', '#e86a5a', null, g => {
  fill(g, inEl(12, 21, 6, 2), (x, y) => x < 12 ? 'c' : 'C'); g.set(9, 20, 'x');
  const br = (ax, ay, bx, by, w) => rod(g, ax, ay, bx, by, w, '1234');
  br(12, 20, 11, 12, 2.6); br(11, 13, 6, 6, 2.2); br(11, 12, 15, 5, 2.2); br(6, 8, 3, 4, 1.8); br(7, 7, 8, 3, 1.8); br(14, 7, 13, 3, 1.8);
  br(15, 6, 19, 4, 1.8); br(12, 16, 18, 11, 2.2); br(18, 11, 20, 8, 1.8); br(11, 16, 5, 13, 2); br(6, 13, 3, 11, 1.6);
  [[3, 3], [8, 2], [13, 2], [19, 3], [20, 7], [2, 10]].forEach(([x, y]) => g.set(x, y, '1'));
  // polyps
  [[9, 9], [13, 9], [16, 12], [7, 13]].forEach(([x, y]) => g.set(x, y, 'x'));
});
def('sponge', '#d8b860', null, g => {
  const sh = (x, y) => inEl(12, 13, 9, 8)(x, y) || inEl(8, 6, 4, 3.5)(x, y) || inEl(16, 7, 4, 4)(x, y);
  fill(g, sh, rad('122333445', 6, 4, 22));
  // pores
  [[8, 6], [15, 6], [11, 10], [6, 12], [16, 12], [10, 15], [14, 17], [7, 18], [18, 16], [12, 20], [4, 15], [19, 10]].forEach(([x, y], i) => { g.set(x, y, '5'); if (i % 3 === 0) g.set(x + 1, y, '5'); g.set(x, y + 1, '4'); g.set(x - 1, y - 1, '1'); });
  // osculum holes on top
  fill(g, inEl(8, 4.5, 1.6, .9), '5'); fill(g, inEl(16, 5, 1.6, .9), '5');
});
def('crystal_shard', '#d8f0ff', null, g => {
  // main crystal leaning up-right
  const A = [[7, 21], [13, 21], [18, 4], [15, 1], [8, 6]];
  fill(g, inPoly(A), (x, y) => { const s = (x - 7) - (21 - y) * .62; return s < 2.4 ? '1' : s < 4 ? '2' : '4'; });
  fill(g, inPoly([[15, 1], [18, 4], [16, 7], [13, 4]]), (x, y) => x < 16 ? '1' : '3');
  for (let y = 4; y <= 21; y++) g.set(Math.round(9.2 + (21 - y) * .38), y, 'x');
  // small crystal at foot
  fill(g, inPoly([[13, 22], [19, 22], [21, 13], [18, 11], [15, 15]]), (x, y) => x < 18 ? '2' : '4');
  fill(g, inPoly([[4, 22], [8, 22], [6, 15], [3, 16]]), (x, y) => x < 6 ? '2' : '3');
  g.set(18, 12, '1'); g.set(5, 16, '1');
  // glimmer
  stamp(g, 18, 1, ['.x', 'x1']);
});
// --- pets ---
def('hound_pup', '#a8703c', null, g => {
  fill(g, inEl(12, 11, 7.6, 7.2), rad('1223345', 9, 7, 13));
  // floppy ears
  fill(g, inEl(4.5, 11.5, 2.8, 5.5), grad('445', 2, 7, 7, 17)); fill(g, inEl(19.5, 11.5, 2.8, 5.5), '5');
  // muzzle
  fill(g, inEl(12, 15.5, 4.6, 3.6), (x, y) => y < 15 ? 'x' : 'q');
  stamp(g, 11, 13, ['kk', 'kk']); g.set(11, 13, 'I');
  g.set(12, 15, 'k'); g.set(11, 16, 'k'); g.set(13, 16, 'k');
  stamp(g, 11, 17, ['nn', 'rn']);
  // eyes
  stamp(g, 8, 9, ['xk', 'kk']); stamp(g, 15, 9, ['xk', 'kk']);
  // brow patch & forehead blaze
  g.set(12, 5, '1'); g.set(12, 6, '1'); g.set(11, 7, '1');
  // collar
  fill(g, (x, y) => y === 19 && x >= 7 && x <= 17, 'r'); fill(g, (x, y) => y === 20 && x >= 8 && x <= 16, 'R');
  stamp(g, 11, 20, ['yo', 'oO']);
});
def('otter_kit', '#6a4a30', null, g => {
  // body
  fill(g, inEl(12, 18, 7.5, 5), rad('233445', 8, 15, 9));
  fill(g, inEl(12, 18.5, 4, 3.8), 'q');
  // head
  fill(g, inEl(12, 9.5, 7.6, 6.6), rad('122334', 9, 6, 12));
  fill(g, inEl(6, 4.5, 1.6, 1.4), '4'); fill(g, inEl(18, 4.5, 1.6, 1.4), '4');
  // pale face
  fill(g, inEl(12, 12, 5.4, 3.4), (x, y) => y < 12 ? 'x' : 'q');
  stamp(g, 11, 10, ['kk']); g.set(11, 11, 'k'); g.set(12, 11, 'k');
  g.set(11, 13, '5'); g.set(12, 13, '5');
  // whiskers
  stamp(g, 4, 11, ['qq..']); stamp(g, 4, 13, ['.q']); stamp(g, 18, 11, ['.qq']); stamp(g, 18, 13, ['q']);
  // eyes
  stamp(g, 8, 7, ['xk', 'kk']); stamp(g, 15, 7, ['xk', 'kk']);
  // little paws held up
  stamp(g, 8, 15, ['23', '34']); stamp(g, 14, 15, ['23', '34']);
  // pebble
  stamp(g, 10, 16, ['.ic.', 'iccC', '.CC.']);
});
def('mole_kit', '#3a3438', null, g => {
  fill(g, inEl(11, 12.5, 9.4, 7.6), rad('11223344', 7, 7, 14));
  // velvet sheen
  for (let x = 6; x <= 13; x++) g.set(x, 7, '1');
  // snout to the right
  fill(g, inPoly([[16, 9], [22, 11.5], [22, 13.5], [16, 15]]), (x, y) => y < 12 ? 'n' : 'F');
  g.set(22, 12, 'R'); g.set(22, 13, 'R');
  // tiny eye
  g.set(15, 10, 'k'); g.set(14, 10, '4');
  // whiskers
  stamp(g, 19, 9, ['.x', 'x']); stamp(g, 19, 15, ['x', '.x']);
  // big pink spade claws
  stamp(g, 9, 17, ['.nnnn.', 'nnnnFF', 'nFnFnF', 'x.x.x.']);
  stamp(g, 3, 17, ['.nnn', 'nnnF', 'FnF.']);
  // soil crumbs
  [[2, 21], [5, 22], [16, 21], [19, 20]].forEach(([x, y]) => { g.set(x, y, 'w'); g.set(x + 1, y, 'W'); });
});
// --- whistles: a carved wooden whistle, with the animal carved on its end ---
const whistleBody = (g, cord = 't') => {
  fill(g, rrect(2, 15, 13, 19, 2), grad('hhwwW', 0, 15, 0, 20));
  fill(g, (x, y) => x >= 1 && x <= 2 && y >= 16 && y <= 18, 'W'); g.set(1, 17, 'W');
  g.set(1, 16, '.'); g.set(1, 18, '.');
  // sound window
  stamp(g, 6, 15, ['kkk', 'Wk.']); g.set(8, 16, 'W');
  // grain
  for (let x = 4; x <= 11; x++) if (x < 6 || x > 9) g.set(x, 18, 'W');
  // binding
  fill(g, (x, y) => (x === 10 || x === 11) && y >= 15 && y <= 19, (x, y) => (y + x) % 2 ? 't' : 'T');
  // cord
  for (let i = 0; i < 6; i++) g.set(4 + i, 20 + Math.round(Math.sin(i / 5 * Math.PI) * 1.5), cord);
};
def('call_hound', '#a8703c', null, g => {
  whistleBody(g);
  // dog head facing right
  fill(g, inEl(15, 9.5, 4.4, 4.2), rad('12334', 13, 7, 8));
  fill(g, rrect(17, 9, 22, 12.5, 1.4), (x, y) => y < 10 ? '1' : y < 12 ? '2' : '3');
  stamp(g, 21, 8, ['kk', 'kk']); g.set(21, 8, 'I');
  for (let x = 18; x <= 21; x++) g.set(x, 13, '4');
  // floppy ear
  fill(g, inPoly([[12, 6], [15, 6], [14, 12], [12, 13]]), (x, y) => x < 13 ? '4' : '5');
  g.set(17, 8, 'k'); g.set(16, 8, 'x');
  // collar
  for (let x = 13; x <= 18; x++) g.set(x, 14, x % 2 ? 'r' : 'R'); g.set(16, 15, 'y');
});
def('call_magpie', '#a8c8d8', null, g => {
  whistleBody(g);
  // tail sweeping back-left
  rod(g, 12, 12, 3, 7, 2.3, '3345');
  // body
  fill(g, inEl(14.5, 11.5, 4.5, 3.6), (x, y) => y > 12 ? 'x' : 'k');
  fill(g, inEl(13.5, 10.8, 3, 1.8), rad('1234', 12, 10, 4)); // blue-green wing
  g.set(12, 11, 'x'); g.set(13, 12, 'x');
  // head
  fill(g, inEl(18.5, 7.5, 2.8, 2.6), 'k'); g.set(18, 6, 'j');
  g.set(19, 7, 'x'); stamp(g, 21, 8, ['kk']);
  // feet gripping the whistle
  g.set(14, 14, 'j'); g.set(16, 14, 'j');
});
def('call_otter', '#6a4a30', null, g => {
  whistleBody(g);
  // otter head front, round
  fill(g, inEl(16.5, 9.5, 5.5, 5), rad('12334', 14, 7, 9));
  fill(g, inEl(12.3, 5.5, 1.2, 1.2), '4'); fill(g, inEl(20.7, 5.5, 1.2, 1.2), '4');
  fill(g, inEl(16.5, 11.5, 3.6, 2.2), (x, y) => y < 11 ? 'x' : 'q');
  stamp(g, 14, 8, ['k...k']); stamp(g, 16, 10, ['kk']);
  stamp(g, 10, 11, ['qq']); stamp(g, 21, 11, ['qq']);
  // paws on the whistle
  stamp(g, 13, 14, ['34']); stamp(g, 18, 14, ['34']);
});
def('call_mole', '#3a3438', null, g => {
  whistleBody(g);
  fill(g, inEl(15, 10.5, 5, 4.4), rad('12234', 12, 8, 9));
  // long pink snout up-right
  rod(g, 18, 9.5, 22, 7, 2.2, 'nnF'); g.set(22, 6, 'R'); g.set(22, 7, 'R');
  g.set(17, 9, 'k');
  // spade claws over the whistle
  stamp(g, 12, 13, ['nnnn', 'xnxn']); stamp(g, 17, 13, ['nnn', 'nxn']);
});
def('call_eagle', '#e8e0c8', null, g => {
  whistleBody(g);
  // brown neck and shoulders
  fill(g, inEl(14, 12.5, 4.5, 3), (x, y) => (x < 13 ? 'w' : 'W'));
  // white head
  fill(g, inEl(15.5, 8.5, 4.6, 4.4), rad('12234', 13, 6, 8));
  // hooked yellow beak
  stamp(g, 19, 7, ['Yyy.', 'yyyo', '.ooO', '...O']);
  // fierce eye and brow
  stamp(g, 16, 6, ['44', 'zk']);
  g.set(12, 6, '1'); g.set(11, 7, '1');
});
def('call_drake', '#c84a20', null, g => {
  whistleBody(g);
  // horns
  rod(g, 13, 7, 10, 2, 1.6, 'qQ'); rod(g, 15, 6, 14, 1.5, 1.4, 'qQ');
  // head profile with jaw
  fill(g, inEl(14.5, 9.5, 4.2, 3.8), rad('12345', 12, 7, 8));
  fill(g, inPoly([[16, 7], [21, 8.5], [21, 11], [16, 12.5]]), (x, y) => y < 9 ? '2' : y < 10.5 ? '3' : '4');
  fill(g, inPoly([[15, 12], [20, 12], [19, 14], [14, 14]]), '4');
  g.set(20, 8, 'k');
  // ember eye
  g.set(15, 8, 'z'); g.set(16, 8, 'e');
  // frills down the neck
  stamp(g, 11, 9, ['5', '.', '5', '.']); stamp(g, 10, 10, ['4', '', '4']);
  // flame puff out the mouth
  stamp(g, 21, 10, ['Ze', 'zZ', 'Ze']);
});
// --- relics ---
def('find_midden', '#7a5a3a', null, g => {
  fill(g, (x, y) => inEl(11.5, 13.5, 9.5, 7.5)(x, y) || inEl(7, 9, 4, 3.5)(x, y) || inEl(16, 9.5, 4, 3)(x, y), rad('1223344', 6, 6, 18));
  // clumps and roots
  [[5, 13], [9, 18], [15, 16], [18, 12], [12, 10]].forEach(([x, y]) => { g.set(x, y, '5'); g.set(x + 1, y, '4'); g.set(x - 1, y - 1, '1'); });
  stamp(g, 3, 17, ['W.', '.W', '..W']);
  stamp(g, 18, 18, ['..W', '.W.', 'W..']);
  // a ring poking out
  fill(g, (x, y) => { const d = Math.hypot(x - 15, (y - 6) * 1.2); return d <= 3.4 && d >= 2.1 && y <= 8; }, (x, y) => x < 15 ? 'Y' : 'o');
  g.set(13, 5, 'Y'); g.set(15, 3, 'y'); g.set(17, 6, 'O');
  // a pebble
  stamp(g, 6, 12, ['ic', 'cC']);
});
def('find_footings', '#8b8a94', null, g => {
  // a chunk of old foundation: a mortared brick block with a rusted iron spike set in its top
  fill(g, inPoly([[3, 9], [12, 5], [21, 9], [12, 13]]), grad('112', 3, 5, 21, 13));
  fill(g, inPoly([[3, 9], [12, 13], [12, 22], [3, 18]]), '3');
  fill(g, inPoly([[12, 13], [21, 9], [21, 18], [12, 22]]), '4');
  for (const k of [3, 6]) { for (let x = 3; x <= 11; x++) g.set(x, Math.round(9 + (x - 3) * 4 / 9 + k), 'q'); for (let x = 13; x <= 21; x++) g.set(x, Math.round(13 - (x - 12) * 4 / 9 + k), 'Q'); }
  [[7, 14], [5, 17], [9, 20], [16, 14], [19, 16], [15, 19]].forEach(([x, y]) => g.set(x, y, g.get(x, y) === '3' ? 'q' : 'Q'));
  // chipped corner, crust stains
  g.set(21, 18, '.'); g.set(21, 17, '.'); g.set(20, 18, '5');
  g.set(7, 8, 'G'); g.set(16, 8, 'q'); g.set(17, 8, 'q');
  // rusty spike
  for (let y = 1; y <= 9; y++) { g.set(11, y, y < 4 ? 'X' : 'E'); g.set(12, y, 'E'); }
  stamp(g, 10, 1, ['XXEE']); g.set(11, 9, 'j'); g.set(12, 9, 'j');
});
def('find_barrow', '#c9c1a8', null, g => {
  // a linen-wrapped bundle tied with cord
  fill(g, (x, y) => inEl(11.5, 13, 9.4, 7)(x, y) && !(x < 4 && y < 10), grad('1223345', 3, 6, 20, 20));
  // twisted top knot
  fill(g, inPoly([[9, 7], [14, 7], [17, 2], [13, 4], [11, 2]]), (x, y) => x < 13 ? '2' : '4');
  // folds
  [[6, 10, 9, 17], [14, 9, 17, 17], [10, 14, 12, 19]].forEach(([ax, ay, bx, by]) => { for (let i = 0; i <= 6; i++) g.set(ax + (bx - ax) * i / 6, ay + (by - ay) * i / 6, '4'); });
  // cord
  for (let x = 3; x <= 20; x++) g.set(x, 12 + Math.round(Math.sin((x - 3) / 17 * Math.PI) * 1), (x % 2) ? 't' : 'T');
  stamp(g, 9, 7, ['tTtTt']);
  // grave dirt and a peeking bone end
  stamp(g, 17, 17, ['xq', 'qQ']);
  [[5, 18], [8, 19], [15, 19]].forEach(([x, y]) => g.set(x, y, 'w'));
});
def('find_cache', '#6aa5e2', null, g => {
  // a stoppered flask lying on its side, crusted thick with salt
  fill(g, inEl(10, 14, 7.6, 6.2), rad('1223345', 6, 10, 13));
  rod(g, 15, 10, 19, 6, 4, '234');
  fill(g, inEl(20, 5, 2, 2), (x, y) => x + y < 25 ? 'h' : 'W'); g.set(21, 4, 'w');
  // salt crust clumps
  [[5, 11], [8, 9], [13, 10], [4, 16], [9, 19], [14, 17], [16, 13], [17, 8]].forEach(([x, y], i) => { stamp(g, x - 1, y - 1, i % 2 ? ['.x.', 'xqx', '.Q.'] : ['xx', 'qQ']); });
  // trapped glint inside
  g.set(10, 14, 'y'); g.set(11, 14, 'Y'); g.set(10, 15, 'o');
  // salt drips below
  stamp(g, 6, 20, ['x..q', 'q...']);
});
def('find_vault', '#7fd8ea', null, g => {
  // sealed reliquary egg in iron bands, glowing seams
  fill(g, inEl(11.5, 12.5, 7.4, 9.2), rad('1223345', 8, 7, 15));
  fill(g, (x, y) => inEl(11.5, 12.5, 7.4, 9.2)(x, y) && (y === 8 || y === 16 || x === 11 || x === 12), (x, y) => (x === 11 || x === 12) ? (y < 12 ? 'I' : 'j') : x < 10 ? 'i' : 'I');
  // rivets
  [[7, 8], [16, 8], [7, 16], [16, 16]].forEach(([x, y]) => g.set(x, y, 's'));
  // cross seam glow
  g.set(9, 12, 'x'); g.set(14, 12, '1');
  fill(g, inEl(11.5, 12.2, 1.7, 1.7), 'j'); g.set(11, 12, '1'); g.set(12, 12, 'x');
  // tarnish
  [[15, 19], [17, 13], [6, 14]].forEach(([x, y]) => g.set(x, y, 'G'));
  // base stand
  fill(g, (x, y) => y >= 20 && y <= 21 && x >= 7 && x <= 16, (x, y) => y === 20 ? 'i' : 'j');
});
def('clay_pipe', '#e8dcc8', null, g => {
  // stem: a crisp two-pixel rod rising to the right, 2:1
  for (let i = 0; i <= 12; i++) { const x = 9 + i, y = 15 - Math.floor(i / 2); g.set(x, y, '2'); g.set(x, y + 1, '4'); }
  g.set(22, 9, '3'); g.set(22, 10, '5');
  // bowl: clean tapered cup
  fill(g, inPoly([[2, 8], [11, 8], [10, 13], [8, 17], [5, 17], [3, 13]]), grad('11234', 2, 0, 11, 0));
  fill(g, inEl(6.5, 8.3, 4.5, 1.3), (x, y) => y < 8 ? '1' : '3');
  fill(g, inEl(6.5, 8.5, 3, .7), 'k'); g.set(5, 8, 'E'); g.set(7, 8, 'e'); g.set(6, 8, 'X');
  // collar where stem meets bowl, heel spur below
  stamp(g, 9, 14, ['3', '4', '5']);
  stamp(g, 6, 18, ['44']);
  // fluting
  g.set(4, 11, '3'); g.set(4, 13, '3'); g.set(5, 15, '3');
  // a wisp of smoke curling up
  stamp(g, 4, 0, ['...xq', '..x..', '.x...', '..x..', '...q.', '..q..']);
});
def('roof_tile', '#b8603a', null, g => {
  // a curved clay tile lying on the diagonal, its open arched end towards us
  const A = [6, 18], B = [17, 8], R = 5.2, n = [Math.SQRT1_2, Math.SQRT1_2];
  const paint = (t, a, rr, c) => { const z = Math.sqrt(Math.max(0, 1 - a * a)) * rr; g.set(A[0] + (B[0] - A[0]) * t + a * rr * n[0], A[1] + (B[1] - A[1]) * t + a * rr * n[1] - z * .9, c); };
  for (let t = 1; t >= 0; t -= .01) for (let a = -1; a <= 1; a += .02) { const c = t > .985 ? '4' : a < -.6 ? '1' : a < -.1 ? '2' : a < .45 ? '3' : '4'; paint(t, a, R, c); }
  // the arched end: cut clay face and the dark hollow under it
  for (let a = -1; a <= 1; a += .01) for (let rr = 0; rr <= R; rr += .1) paint(0, a, rr, rr > R - 1.2 ? 'P' : '5');
  // chipped back corner
  fill(g, (x, y) => x >= 18 && y <= 7, '.'); g.set(17, 7, '5'); g.set(18, 8, '5');
  // moss along the lower edge
  [[13, 16], [14, 15], [15, 15], [12, 17], [16, 14]].forEach(([x, y]) => g.set(x, y, 'g')); g.set(14, 16, 'G'); g.set(16, 15, 'G');
  // nail hole
  g.set(13, 7, 'k');
});
def('painted_sherd', '#c8a03a', null, g => {
  // a curved piece of a pot: lit like a cylinder, sharp broken edges showing the paler clay core
  const shape = inPoly([[3, 6], [12, 3], [20, 6], [19, 12], [21, 15], [12, 20], [5, 17], [4, 12]]);
  fill(g, shape, (x, y) => { const v = (x - 11.5) / 9; return v < -.6 ? '2' : v < -.15 ? '1' : v < .3 ? '2' : v < .65 ? '3' : '4'; });
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (shape(x, y)) { if (!shape(x, y + 1)) { g.set(x, y + 1, 'P'); g.set(x, y + 2, 'Q'); } if (!shape(x + 1, y) && g.get(x + 1, y) === '.') g.set(x + 1, y, 'P'); }
  const yc = (y0, x) => Math.round(y0 - Math.cos((x - 11.5) / 9 * 1.3) * 2);
  for (let x = 3; x <= 21; x++) for (const [y0, c] of [[9, 'k'], [10, 'k'], [17, 'k']]) { const y = yc(y0, x); if (shape(x, y)) g.set(x, y, c); }
  for (let x = 4; x <= 20; x++) { const y = yc(13.5, x) + (x % 4 === 0 ? -1 : x % 4 === 2 ? 1 : 0); if (shape(x, y)) g.set(x, y, 'R'); }
  for (const x of [7, 11, 15]) { const y = yc(6.5, x); if (shape(x, y)) { g.set(x, y, 'R'); } }
});
def('burial_urn', '#8a6a4a', null, g => {
  // lid with knob
  fill(g, inEl(11.5, 2.5, 1.6, 1.2), '2');
  fill(g, inEl(11.5, 4.5, 5, 1.6), grad('1234', 6, 3, 17, 6));
  // neck
  fill(g, (x, y) => y >= 6 && y <= 7 && x >= 8 && x <= 15, (x) => x < 11 ? '2' : '4');
  // body
  fill(g, (x, y) => y >= 7 && y <= 20 && inEl(11.5, 13, 8.5, 7.8)(x, y), lit('1223345', 11.5, 13, 8.5));
  // foot
  fill(g, (x, y) => y >= 20 && y <= 21 && x >= 8 && x <= 15, (x, y) => y === 20 ? '4' : '5');
  // band of patterns
  for (let x = 4; x <= 19; x++) if (g.get(x, 10) !== '.') g.set(x, 10, '5');
  for (let x = 4; x <= 19; x++) if (g.get(x, 14) !== '.') g.set(x, 14, '5');
  for (let x = 5; x <= 18; x += 3) { g.set(x, 12, 'q'); g.set(x + 1, 11, 'Q'); g.set(x + 1, 13, 'Q'); }
  // cord-impressed dots
  for (let x = 6; x <= 17; x += 2) if (g.get(x, 17) !== '.') g.set(x, 17, '4');
  // crack and chip
  stamp(g, 15, 15, ['5', '.5', '5.']);
});
def('carved_figure', '#5a4a3a', null, g => {
  // a small idol: round head, folded arms, stubby legs on a plinth
  fill(g, inEl(11.5, 5.5, 3.6, 3.8), rad('12334', 10, 3, 7));
  fill(g, rrect(7, 8, 16, 18, 2.5), grad('122334', 7, 8, 16, 18));
  // arms folded across the belly
  for (let x = 8; x <= 15; x++) { g.set(x, 12, '4'); g.set(x, 13, x < 12 ? '2' : '3'); }
  g.set(7, 11, '4'); g.set(16, 11, '4');
  // legs
  fill(g, (x, y) => y >= 18 && y <= 20 && ((x >= 8 && x <= 10) || (x >= 13 && x <= 15)), (x) => x < 11 ? '3' : '4');
  fill(g, (x, y) => y === 21 && x >= 6 && x <= 17, '5');
  // face
  g.set(10, 5, 'k'); g.set(13, 5, 'k'); stamp(g, 11, 7, ['55']);
  // ember inlay on the chest
  g.set(11, 10, 'e'); g.set(12, 10, 'E'); g.set(11, 9, 'Z');
  // knife cuts
  g.set(9, 15, '5'); g.set(14, 16, '5'); g.set(9, 3, '1'); g.set(10, 2, '1');
});
def('ships_bell', '#c9a23a', null, g => {
  // crown loop and bracket
  fill(g, (x, y) => { const d = Math.hypot(x - 11.5, (y - 3.5) * 1.1); return d <= 2.6 && d >= 1.4; }, 'j');
  fill(g, (x, y) => x >= 9 && x <= 14 && y >= 5 && y <= 6, (x) => x < 12 ? '2' : '4');
  // bell
  fill(g, (x, y) => y >= 6 && y <= 18 && Math.abs(x - 11.5) <= 3.5 + Math.pow((y - 6) / 12, 2.2) * 6.5, lit('1122334', 11.5, 11, 9));
  fill(g, (x, y) => y >= 18 && y <= 19 && Math.abs(x - 11.5) <= 10.4, (x, y) => y === 18 ? '3' : '5');
  // bands
  for (const y of [9, 16]) for (let x = 0; x < 24; x++) if (g.get(x, y) !== '.') g.set(x, y, '4');
  // highlight streak
  for (let y = 7; y <= 15; y++) g.set(8 - Math.round((y - 7) * .3), y, '1');
  // clapper
  stamp(g, 11, 20, ['jI', 'Ij']);
  // bell rope
  stamp(g, 19, 19, ['t', 'T', 't', 'T']); g.set(19, 18, 't');
  // engraved ember
  g.set(12, 12, 'E'); g.set(12, 13, 'e'); g.set(13, 13, 'E');
});
// --- keys ---
def('iron_key', '#7d7a80', null, g => {
  // bow ring top-right
  fill(g, (x, y) => { const d = Math.hypot(x - 16.5, y - 6.5); return d <= 5 && d >= 2.6; }, lit('12345', 16.5, 6.5, 5));
  // trefoil lobes
  g.set(16, 1, '2'); g.set(21, 6, '4'); g.set(17, 11, '4');
  // shank down-left
  rod(g, 13, 10, 4, 19, 2.4, '234');
  // collar
  rod(g, 12, 9.5, 14.5, 12, 3.2, '1234');
  // bit
  stamp(g, 6, 19, ['...']);
  fill(g, inPoly([[4, 17], [7, 20], [5, 22], [2, 19]]), 'c');
  fill(g, inPoly([[5.5, 18.5], [8, 21], [6.5, 22.5], [4, 20]]), '3');
  stamp(g, 4, 20, ['.4', '4.5']);
  g.set(3, 18, '2'); g.set(4, 17, '2');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g.get(x, y) === 'c') g.set(x, y, '3');
  // rust spots
  g.set(9, 15, 'X'); g.set(18, 9, 'E');
});
def('door_hinge', '#5a5a6a', null, g => {
  // tapered strap with a fleur end
  fill(g, inPoly([[2, 8], [16, 9], [20, 11.5], [16, 14], [2, 15]]), grad('12334', 0, 8, 0, 15));
  fill(g, inEl(20, 11.5, 2.6, 2.6), lit('1234', 20, 11.5, 2.6));
  // barrel knuckle on the left
  fill(g, (x, y) => x >= 1 && x <= 4 && y >= 4 && y <= 19, (x) => '1234'[x - 1]);
  for (const y of [8, 15]) for (let x = 1; x <= 4; x++) g.set(x, y, '5');
  // pin head
  stamp(g, 1, 3, ['iiI.']); stamp(g, 2, 20, ['I']);
  // nail holes
  [[8, 11], [13, 11], [20, 11]].forEach(([x, y]) => { g.set(x, y, 'k'); g.set(x + 1, y + 1, '1'); });
  // forge hammer marks
  [[6, 13], [11, 9], [15, 13]].forEach(([x, y]) => g.set(x, y, '4'));
  g.set(17, 10, 'X');
});
def('gilded_spyglass', '#e8b923', null, g => {
  // three telescoping sections, eyepiece bottom-left, lens top-right
  rod(g, 3, 20, 8, 15, 3, '2345');
  rod(g, 8, 15, 14, 9, 3.8, '1234');
  rod(g, 14, 9, 19.5, 3.5, 4.8, '1234');
  // leather grip wrap on middle section
  rod(g, 9, 14, 12.5, 10.5, 4, 'lLL');
  for (let i = 0; i < 3; i++) g.set(10 + i, 13 - i, 'W');
  // rims
  rod(g, 7.5, 15.5, 8.5, 14.5, 4.2, 'Yyo'); rod(g, 13.5, 9.5, 14.5, 8.5, 5, 'Yyo');
  // lens
  fill(g, inEl(20, 3, 2.2, 2.2), (x, y) => x + y < 23 ? 'b' : 'B'); g.set(19, 2, 'x');
  // eyepiece
  stamp(g, 2, 20, ['j', 'k']); g.set(2, 21, 'j');
  // engraved line
  g.set(16, 6, '5'); g.set(17, 5, '5');
});

// ============ mapping ============
Object.assign(FOR, {
  sunken_chest: 'sunken_chest', crowned_coin: 'crowned_coin', moon_chalice: 'moon_chalice', rune_tablet: 'rune_tablet',
  bone_comb: 'bone_comb', antler_charm: 'antler_charm', glass_bead: 'glass_bead',
  pearl: ['pearl', '#f4f0f0', '#c8b4e8'], black_pearl: ['pearl', '#3a3a4a', '#5a8a86'],
  oyster: 'oyster', oyster_meat: 'oyster_meat', cooked_oyster: 'cooked_oyster', coral: 'coral', sponge: 'sponge', crystal_shard: 'crystal_shard',
  hound_pup: 'hound_pup', otter_kit: 'otter_kit', mole_kit: 'mole_kit',
  call_hound: 'call_hound', call_magpie: 'call_magpie', call_otter: 'call_otter', call_mole: 'call_mole', call_eagle: 'call_eagle', call_drake: 'call_drake',
  find_midden: 'find_midden', clay_pipe: 'clay_pipe', find_footings: 'find_footings', roof_tile: 'roof_tile', painted_sherd: 'painted_sherd', find_barrow: 'find_barrow',
  burial_urn: 'burial_urn', carved_figure: 'carved_figure', find_cache: 'find_cache', ships_bell: 'ships_bell', find_vault: 'find_vault',
  iron_key: 'iron_key', door_hinge: 'door_hinge', gilded_spyglass: 'gilded_spyglass', hollow_crown: 'hollow_crown',
});

let out = '// Helper 1: side-panel tab icons, skill-only icons, and treasure / relic / key / pet / sea items\nICON24_ADD({\n';
for (const [k, { col, col2, g }] of Object.entries(icons)) out += g.out(k, ` col: '${col}',${col2 ? ` col2: '${col2}',` : ''}`) + '\n';
out += '});\nObject.assign(ICON24_FOR, {\n';
for (const [k, v] of Object.entries(FOR)) out += `  ${k}: ${JSON.stringify(v).replace(/"/g, "'")},\n`;
out += '});\n';
fs.writeFileSync('part1.js', out);
console.log('icons', Object.keys(icons).length);
