'use strict';
// Emberhollow - all pixel art is drawn by code here, so the game needs no image files.
const Art = (() => {
  const cache = {};
  function mk(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    fn((x, y, w2, h2, col) => { g.fillStyle = col; g.fillRect(x, y, w2, h2); }, g);
    return c;
  }
  function shade(hex, f) {
    if (typeof hex !== 'string') hex = '#8a7a6a'; // an icon drawn without its colour gets a plain one rather than breaking the frame
    const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f);
    const ch = v => Math.round(v + (t - v) * a);
    return '#' + ((1 << 24) | (ch(n >> 16) << 16) | (ch(n >> 8 & 255) << 8) | ch(n & 255)).toString(16).slice(1);
  }
  function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; }
  function disc(r, cx, cy, rad, col) { for (let dy = -rad; dy <= rad; dy++) { const w = Math.floor(Math.sqrt(rad * rad - dy * dy) + .5); r(cx - w, cy + dy, w * 2 + 1, 1, col); } }
  function speck(r, rand, n, cols, x0, y0, w, h) { for (let i = 0; i < n; i++) r(x0 + Math.floor(rand() * w), y0 + Math.floor(rand() * h), 1, 1, cols[Math.floor(rand() * cols.length)]); }
  function speckDisc(r, rand, n, cols, cx, cy, rad) { for (let i = 0; i < n; i++) { const a = rand() * 6.283, d = Math.sqrt(rand()) * rad; r(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1, cols[Math.floor(rand() * cols.length)]); } }
  function memo(key, fn) { return cache[key] || (cache[key] = fn()); }
  // Adds a 1-pixel dark outline around solid pixels, which makes sprites pop off the ground.
  function outline(c) {
    const g = c.getContext('2d'), w = c.width, h = c.height, src = g.getImageData(0, 0, w, h), a = src.data, out = new Uint8ClampedArray(a);
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (a[i + 3] >= 100) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) { out[i] = 24; out[i + 1] = 16; out[i + 2] = 12; out[i + 3] = 225; }
    }
    g.putImageData(new ImageData(out, w, h), 0, 0);
    return c;
  }

  // ---------- terrain ----------
  function terrain(name, v) {
    return memo('t' + name + v, () => mk(16, 16, r => {
      const rand = rng(hash(name) + v * 977);
      const base = (c, cols, n) => { r(0, 0, 16, 16, c); speck(r, rand, n, cols, 0, 0, 16, 16); };
      switch (name) {
        case 'grass': base('#4c8a3a', ['#447d34', '#57963f', '#5fa046', '#427a33'], 16); if (v === 3) { r(5, 9, 1, 3, '#6bb04f'); r(7, 10, 1, 2, '#6bb04f'); r(9, 9, 1, 3, '#63a84a'); } break;
        case 'flower': {
          base('#4c8a3a', ['#447d34', '#57963f', '#5fa046'], 14);
          const cols = ['#f2e15a', '#f08ab0', '#f4f1e8', '#b58af0'];
          for (let i = 0; i < 3; i++) { const x = 2 + Math.floor(rand() * 11), y = 2 + Math.floor(rand() * 11), c = cols[(v + i) % 4]; r(x, y - 1, 1, 3, c); r(x - 1, y, 3, 1, c); r(x, y, 1, 1, '#e8a020'); }
          break;
        }
        // woodland floor: darker grass strewn with fallen leaves and twigs
        case 'forest': base('#447a33', ['#3d7030', '#4c8638', '#3a6a2c', '#527f36'], 16); for (let i = 0; i < 4; i++) { const x = Math.floor(rand() * 15), y = Math.floor(rand() * 15); r(x, y, 2, 1, ['#8a6a2a', '#a8742c', '#6e5424', '#b0602a'][Math.floor(rand() * 4)]); } if (v === 2) { r(3, 11, 5, 1, '#5a4024'); r(7, 10, 1, 1, '#5a4024'); } break;
        // high ground: drier, paler grass in tufts
        case 'upland': base('#6a9440', ['#628a3a', '#76a04a', '#7e9a46', '#5c8236'], 18); for (let i = 0; i < 3; i++) { const x = 1 + Math.floor(rand() * 13), y = 2 + Math.floor(rand() * 12); r(x, y, 1, 2, '#93b05a'); r(x + 2, y + 1, 1, 2, '#88a650'); } break;
        // hilltop heath: low green with purple heather and the odd yellow gorse flower
        case 'heath': base('#5a7e3c', ['#527436', '#628842', '#6a7a3e'], 16); for (let i = 0; i < 6; i++) { const x = Math.floor(rand() * 15), y = Math.floor(rand() * 15); r(x, y, 2, 1, i % 3 ? '#9a6aa8' : '#b480c0'); } if (v % 2) r(10, 4, 1, 1, '#e8c83a'); break;
        // the same kinds of ground drawn on plain meadow grass: their colour comes from a tint painted smoothly across
        // the land in 3D, so woodland, upland and heath fade into each other instead of stopping at tile edges
        case 'forestd': base('#4c8a3a', ['#447d34', '#57963f', '#427a33', '#4f8a3a'], 16); for (let i = 0; i < 4; i++) { const x = Math.floor(rand() * 15), y = Math.floor(rand() * 15); r(x, y, 2, 1, ['#8a6a2a', '#a8742c', '#6e5424', '#b0602a'][Math.floor(rand() * 4)]); } break;
        case 'uplandd': base('#4c8a3a', ['#447d34', '#57963f', '#5fa046', '#4a8236'], 18); for (let i = 0; i < 3; i++) { const x = 1 + Math.floor(rand() * 13), y = 2 + Math.floor(rand() * 12); r(x, y, 1, 2, '#6fa848'); r(x + 2, y + 1, 1, 2, '#68a044'); } break;
        case 'heathd': base('#4c8a3a', ['#447d34', '#57963f', '#4c7e3a'], 16); for (let i = 0; i < 5; i++) { const x = Math.floor(rand() * 15), y = Math.floor(rand() * 15); r(x, y, 2, 1, i % 3 ? '#8a6aa0' : '#a078b4'); } if (v % 2) r(10, 4, 1, 1, '#e8c83a'); break;
        case 'path': base('#b89a62', ['#a98b55', '#c6aa72', '#9c7f4c', '#bfa169'], 14); break;
        // the bed of mortar and grit the 3D cobblestones are set in
        case 'cobble': base('#5e574e', ['#57514a', '#665f55', '#524c44', '#6b6358'], 22); break;
        case 'sand': base('#dccb8c', ['#cfbd7c', '#e8d9a0', '#d3c283'], 10); break;
        case 'water': {
          r(0, 0, 16, 16, '#3b78c2'); speck(r, rand, 6, ['#3672ba', '#417fc9'], 0, 0, 16, 16);
          const o = (v % 2) * 4;
          r(2 + o, 3, 4, 1, '#6aa5e2'); r(9 - o / 2, 8, 5, 1, '#5d99d9'); r(1 + o, 13, 3, 1, '#6aa5e2'); r(11, 12 - o / 2, 3, 1, '#5d99d9');
          break;
        }
        case 'wood': r(0, 0, 16, 16, '#9b6b3c'); for (let y = 3; y < 16; y += 4) r(0, y, 16, 1, '#7d5330'); speck(r, rand, 6, ['#8f6136', '#a67544'], 0, 0, 16, 16); r(3 + v * 2, 1, 1, 1, '#6a4526'); r(11 - v, 9, 1, 1, '#6a4526'); break;
        case 'stone': base('#8b8a94', ['#84838d', '#93929c'], 10); r(0, 0, 16, 1, '#74737d'); r(0, 8, 16, 1, '#74737d'); r(0, 0, 1, 8, '#74737d'); r(8, 8, 1, 8, '#74737d'); break;
        case 'rocky': base('#94805f', ['#86735a', '#a08b69', '#7a6850', '#8d7a5b'], 24); r(2 + v * 3, 5, 2, 1, '#6e5d46'); r(9, 11 - v, 3, 1, '#6e5d46'); break;
        case 'cave': base('#4d4654', ['#443d4b', '#585060', '#3f3946'], 18); break;
        case 'void': base('#1a1620', ['#221d29', '#15121a', '#1f1a26'], 12); break;
        case 'cavewall':
          r(0, 0, 16, 16, '#3a3340'); speck(r, rand, 14, ['#332d39', '#443c4b', '#2c2731'], 0, 0, 16, 16);
          r(0, 0, 16, 2, '#5b5263'); r(0, 2, 16, 1, '#4a4252');
          r(3 + v, 4, 1, 5, '#2a2430'); r(10 - v, 7, 1, 6, '#2a2430'); r(6, 11, 4, 1, '#2a2430'); r(12, 3, 2, 1, '#4f4658');
          r(0, 14, 16, 2, '#231e28'); break;
        case 'bridge': r(0, 0, 16, 16, '#8f6238'); for (let x = 3; x < 16; x += 4) r(x, 0, 1, 16, '#6f4a28'); r(0, 0, 16, 1, '#5a3b1f'); r(0, 15, 16, 1, '#5a3b1f'); break;
        case 'walltop': r(0, 0, 16, 16, '#5d5a66'); speck(r, rand, 8, ['#555260', '#65626e'], 0, 0, 16, 16); break;
        case 'wallfront':
          r(0, 0, 16, 16, '#8d8894'); r(0, 0, 16, 2, '#a8a3b0');
          for (let y = 5; y < 16; y += 4) r(0, y, 16, 1, '#6a6672');
          for (let row = 0; row < 4; row++) for (let x = (row % 2) * 4 + 3; x < 16; x += 8) r(x, 2 + row * 4 - (row ? 0 : 0), 1, 3, '#6a6672');
          r(0, 15, 16, 1, '#4a4652'); break;
      }
    }));
  }

  // dir: 0 = grass above, 1 = right, 2 = below, 3 = left
  function fringe(dir, v) {
    return memo('f' + dir + v, () => mk(16, 16, r => {
      const rand = rng(dir * 131 + v * 17 + 3);
      const put = (i, j, c) => { const [x, y] = dir === 0 ? [i, j] : dir === 2 ? [i, 15 - j] : dir === 3 ? [j, i] : [15 - j, i]; r(x, y, 1, 1, c); };
      let d = 1 + Math.floor(rand() * 2);
      for (let i = 0; i < 16; i++) {
        if (rand() < .35) d = Math.max(0, Math.min(3, d + (rand() < .5 ? -1 : 1)));
        for (let j = 0; j < d; j++) put(i, j, j === d - 1 && rand() < .5 ? '#57963f' : '#4c8a3a');
        put(i, d, 'rgba(40,60,20,.35)');
        if (d > 1 && rand() < .15) put(i, d, '#63a84a');
      }
    }));
  }

  // ---------- world objects ----------
  const LEAF = { tree: ['#3f8a35', '#2f6e2a', '#58a548'], oak: ['#35722c', '#27551f', '#4d8f3e'], willow: ['#7fa043', '#5f7d30', '#9aba58'], maple: ['#c86a2a', '#9c4a1c', '#e58d3a'], yew: ['#245848', '#173d32', '#32705c'] };
  // Trees are 32x46 with the trunk base at (16, 44). The canopy is built from overlapping leaf clumps,
  // each lit from the upper left, so it reads as a rounded 3D shape from the isometric camera.
  function clump(r, cx, cy, rad, P) { disc(r, cx + 1, cy + 1, rad, P[1]); disc(r, cx, cy, rad, P[0]); disc(r, cx - Math.round(rad / 3), cy - Math.round(rad / 3), Math.max(1, Math.round(rad / 2)), P[2]); }
  function tree(kind, v) {
    const P = LEAF[kind], j = [0, -1, 1][v];
    return mk(32, 46, r => {
      const rand = rng(hash(kind) + 5 + v * 31);
      const tw = kind === 'oak' || kind === 'yew' ? 7 : 5, tx = 16 - Math.floor(tw / 2);
      r(tx, 26, tw, 18, '#6b4423'); r(tx - 1, 42, tw + 2, 2, '#6b4423'); r(tx, 26, 2, 18, '#7d5230'); r(tx + tw - 1, 26, 1, 18, '#4a2e16'); r(tx + 2, 32, 1, 3, '#4a2e16'); r(tx + 1, 38, 1, 2, '#553319');
      if (kind === 'yew') {
        for (let i = 0; i < 4; i++) { const w = 10 + i * 5 + (i === 3 ? v : 0), y = 2 + i * 7, cx = 16 + (i % 2 ? j : 0); r(cx - w / 2, y + 3, w, 6, P[1]); r(cx - w / 2 + 1, y, w - 2, 6, P[0]); r(cx - w / 2 + 2, y, 4, 2, P[2]); r(cx - w / 2 + 1, y + 6, w - 2, 1, shade(P[1], -.2)); }
        speck(r, rand, 18, [P[2], P[1]], 6, 4, 20, 26);
      } else {
        const big = kind === 'oak' ? 1 : 0, cy = 15;
        const blobs = [[0, -8, 7], [-7, -3, 7], [7, -4, 7], [0, 1, 11 + big], [-9, 5, 6 + big], [9, 5, 6 + big], [-3, 7, 6], [4, 8, 6]];
        if (v === 1) blobs.push([11, -1, 5]); if (v === 2) blobs.push([-11, -1, 5]);
        for (const [dx, dy, rr] of blobs) clump(r, 16 + dx + j, cy + dy, rr, P);
        speckDisc(r, rand, 34, [P[1], P[2], P[2], shade(P[2], .2)], 16 + j, cy, 11);
        if (kind === 'willow') for (let x = 4; x <= 28; x += 2) { const h = 8 + Math.floor(rand() * 10); r(x, cy + 4, 1, h, x % 4 ? P[0] : P[1]); r(x, cy + 3 + h, 1, 1, P[1]); }
        if (kind === 'maple') speckDisc(r, rand, 10, ['#f0b040', '#e8743a'], 16 + j, cy, 10);
      }
    });
  }
  function Art_light(c) { return shade(c, .25); }
  const stump = () => mk(32, 46, r => { r(12, 38, 8, 6, '#6b4423'); r(11, 42, 10, 2, '#6b4423'); r(12, 38, 2, 6, '#7d5230'); r(19, 38, 1, 6, '#4a2e16'); r(12, 37, 8, 2, '#c9a26b'); r(14, 37, 3, 1, '#a88250'); r(15, 38, 1, 1, '#a88250'); });
  function rock(kind, dead) {
    return mk(16, 16, r => {
      r(2, 13, 12, 2, 'rgba(0,0,0,.22)');
      disc(r, 8, 9, 6, '#67625f'); disc(r, 7, 8, 5, '#827d79'); disc(r, 6, 6, 2, '#9d9893');
      if (!dead) { const c = ROCKS[kind].col, l = shade(c, .3); r(4, 8, 2, 2, c); r(9, 5, 2, 2, c); r(8, 10, 3, 2, c); r(11, 8, 2, 2, c); r(5, 11, 2, 1, c); r(9, 5, 1, 1, l); r(8, 10, 1, 1, l); r(4, 8, 1, 1, l); }
    });
  }
  const OBJ = {
    fish: f => mk(16, 16, r => { const o = f % 2; r(4 + o, 5, 5, 1, '#bfe0ff'); r(3 + o, 6, 1, 1, '#bfe0ff'); r(9 - o, 6, 1, 1, '#bfe0ff'); r(7 - o, 10, 6, 1, '#d8ecff'); r(6 - o, 11, 1, 1, '#d8ecff'); r(13 - o, 11, 1, 1, '#d8ecff'); r(6 + o * 3, 8, 2, 1, '#eef7ff'); }),
    furnace: f => mk(16, 22, r => { r(1, 6, 14, 16, '#6d6872'); r(1, 6, 14, 1, '#8a8490'); r(1, 21, 14, 1, '#4a4650'); r(5, 0, 6, 6, '#5d5862'); r(5, 0, 6, 1, '#777180'); r(4, 11, 8, 8, '#2a2226'); r(5, 15 - f % 2, 6, 4 + f % 2, '#e8641e'); r(6, 16, 4, 3, '#ffc23a'); r(2, 9, 3, 1, '#555059'); r(11, 9, 3, 1, '#555059'); r(2, 19, 2, 1, '#555059'); }),
    anvil: () => mk(16, 14, r => { r(2, 12, 12, 2, 'rgba(0,0,0,.22)'); r(2, 3, 12, 4, '#4a4a55'); r(0, 4, 3, 2, '#4a4a55'); r(2, 3, 12, 1, '#7a7a88'); r(5, 7, 6, 3, '#3c3c46'); r(3, 10, 10, 3, '#4a4a55'); r(3, 10, 10, 1, '#5e5e6b'); }),
    range: f => mk(16, 22, r => { r(1, 8, 14, 14, '#3f3a42'); r(1, 8, 14, 2, '#5f5a66'); r(3, 12, 10, 7, '#1d181c'); r(5, 16 - f % 2, 6, 3 + f % 2, '#e8641e'); r(6, 17, 3, 2, '#ffc23a'); r(10, 0, 4, 8, '#4a454d'); r(10, 0, 4, 1, '#666070'); r(3, 5, 5, 3, '#9a9aa5'); r(3, 5, 5, 1, '#c5c5d0'); r(2, 6, 1, 1, '#9a9aa5'); r(8, 6, 1, 1, '#9a9aa5'); }),
    bank: () => mk(16, 16, r => { r(1, 14, 14, 2, 'rgba(0,0,0,.22)'); r(1, 5, 14, 10, '#8a5a2b'); r(1, 5, 14, 3, '#a8733a'); r(1, 4, 14, 1, '#c08a48'); r(1, 8, 14, 1, '#e8b923'); r(7, 7, 2, 4, '#e8b923'); r(7, 9, 2, 1, '#8a6a10'); r(0, 5, 1, 10, '#5a3b1f'); r(15, 5, 1, 10, '#5a3b1f'); r(1, 14, 14, 1, '#5a3b1f'); }),
    workbench: () => mk(16, 16, r => { r(0, 5, 16, 5, '#b58445'); r(0, 5, 16, 1, '#cf9e5c'); r(0, 9, 16, 1, '#8a5a2b'); r(1, 10, 2, 6, '#6b4423'); r(13, 10, 2, 6, '#6b4423'); r(3, 6, 4, 1, '#d5d5e0'); r(2, 6, 1, 2, '#6b4423'); r(9, 6, 4, 2, '#a8703c'); r(10, 7, 2, 1, '#8f5c2e'); }),
    ladder: (f, o) => o.k === 'down'
      ? mk(16, 16, r => { disc(r, 8, 9, 6, '#15121a'); r(5, 1, 1, 11, '#8a5a2b'); r(10, 1, 1, 11, '#8a5a2b'); for (let y = 3; y < 12; y += 3) r(5, y, 6, 1, '#a8733a'); })
      : mk(16, 26, r => { r(4, 0, 2, 26, '#8a5a2b'); r(10, 0, 2, 26, '#8a5a2b'); for (let y = 2; y < 26; y += 4) r(4, y, 8, 1, '#a8733a'); }),
    fence: (f, o) => o.v
      ? mk(16, 16, r => { r(7, 0, 2, 16, '#a06a34'); r(6, 2, 4, 3, '#8a5a2b'); r(6, 10, 4, 3, '#8a5a2b'); r(7, 0, 1, 16, '#b87e44'); })
      : mk(16, 16, r => { r(0, 6, 16, 2, '#a06a34'); r(0, 10, 16, 2, '#a06a34'); r(0, 6, 16, 1, '#b87e44'); r(1, 3, 2, 12, '#8a5a2b'); r(13, 3, 2, 12, '#8a5a2b'); r(1, 3, 2, 1, '#b87e44'); r(13, 3, 2, 1, '#b87e44'); }),
    crate: () => mk(16, 16, r => { r(2, 14, 12, 2, 'rgba(0,0,0,.22)'); r(2, 3, 12, 12, '#a8733a'); r(2, 3, 12, 1, '#6b4423'); r(2, 14, 12, 1, '#6b4423'); r(2, 3, 1, 12, '#6b4423'); r(13, 3, 1, 12, '#6b4423'); for (let i = 0; i < 10; i++) r(3 + i, 4 + i, 1, 1, '#7d5230'); r(3, 8, 10, 1, '#8a5a2b'); }),
    barrel: () => mk(16, 16, r => { r(3, 14, 10, 2, 'rgba(0,0,0,.22)'); r(3, 3, 10, 12, '#8a5a2b'); r(4, 2, 8, 2, '#b58445'); r(5, 2, 6, 1, '#cf9e5c'); r(3, 5, 10, 1, '#4a4a55'); r(3, 11, 10, 1, '#4a4a55'); r(3, 3, 1, 12, '#6b4423'); r(12, 3, 1, 12, '#6b4423'); r(7, 6, 1, 5, '#7d5230'); }),
    well: () => mk(16, 22, r => { r(1, 19, 14, 3, 'rgba(0,0,0,.22)'); r(2, 11, 12, 10, '#8b8a94'); r(2, 11, 12, 1, '#a5a4ae'); r(4, 12, 8, 3, '#3b78c2'); r(5, 13, 3, 1, '#6aa5e2'); r(2, 16, 12, 1, '#74737d'); r(6, 16, 1, 5, '#74737d'); r(11, 16, 1, 5, '#74737d'); r(2, 3, 2, 9, '#6b4423'); r(12, 3, 2, 9, '#6b4423'); r(0, 0, 16, 4, '#9a4a3a'); r(0, 0, 16, 1, '#b8604c'); r(7, 4, 1, 5, '#c9b98a'); }),
    bush: () => mk(16, 16, r => { r(3, 13, 10, 2, 'rgba(0,0,0,.2)'); disc(r, 8, 9, 5, '#2f6e2a'); disc(r, 7, 8, 4, '#3f8a35'); disc(r, 6, 6, 1, '#58a548'); r(9, 8, 1, 1, '#d33b3b'); r(5, 10, 1, 1, '#d33b3b'); r(10, 11, 1, 1, '#d33b3b'); }),
    fire: f => mk(16, 16, r => { const o = f % 2; r(2, 13, 12, 2, 'rgba(0,0,0,.22)'); r(3, 12, 10, 2, '#6b4423'); r(5, 11, 6, 1, '#553319'); r(5, 6 + o, 6, 6 - o, '#e8641e'); r(6 + o, 3 + o, 2, 4, '#e8641e'); r(9 - o, 5, 1, 2, '#e8641e'); r(6, 8, 4, 4, '#ffc23a'); r(7, 7 - o, 2, 2, '#ffe9a0'); }),
    torch: f => mk(16, 16, r => { r(7, 9, 2, 6, '#6b4423'); r(6, 13, 4, 1, '#4a4652'); r(6, 8, 4, 2, '#4a4652'); r(6, 4 + f, 4, 4 - f, '#e8641e'); r(7, 2 + f, 2, 3, '#ffc23a'); r(7, 5, 2, 2, '#ffe9a0'); }),
    bed: () => mk(16, 16, r => { r(2, 1, 12, 15, '#7a5230'); r(3, 2, 10, 4, '#f1ede4'); r(3, 6, 10, 9, '#a83c3c'); r(3, 6, 10, 1, '#c85050'); r(3, 14, 10, 1, '#7a2a2a'); }),
  };
  function obj(o, f) {
    if (o.t === 'tree') { const v = (o.x * 7 + o.y * 13) % 3; return memo('tree' + o.k + (o.dead ? 'd' : v), () => outline(o.dead ? stump() : tree(o.k, v))); }
    if (o.t === 'rock') return memo('rock' + (o.dead ? '' : o.k), () => outline(rock(o.k, o.dead)));
    const anim = o.t === 'fish' || o.t === 'fire' || o.t === 'furnace' || o.t === 'range' || o.t === 'torch' ? f % 2 : 0;
    const plain = o.t === 'fish' || (o.t === 'ladder' && o.k === 'down');
    return memo('o' + o.t + (o.k || '') + (o.v || '') + anim, () => plain ? OBJ[o.t](anim, o) : outline(OBJ[o.t](anim, o)));
  }

  // ---------- isometric pieces ----------
  // The ground is a grid of diamonds TW wide and TH tall. TH is taller than the usual half of TW,
  // which tips the camera up so the ground is easier to see and tap.
  const TW = 32, TH = 20;
  // Turns a flat 16x16 texture into a diamond by sampling it under the isometric projection.
  function iso(key, src) {
    return memo('iso' + key, () => {
      const c = document.createElement('canvas'); c.width = TW; c.height = TH;
      const g = c.getContext('2d'), sd = src.getContext('2d').getImageData(0, 0, 16, 16).data, out = g.createImageData(TW, TH), o = out.data;
      for (let py = 0; py < TH; py++) for (let px = 0; px < TW; px++) {
        const a = (px + .5 - TW / 2) / (TW / 2), b = (py + .5 - TH / 2) / (TH / 2);
        if (Math.abs(a) + Math.abs(b) > 1.08) continue;
        const u = Math.min(15, Math.max(0, Math.floor(((a + b) / 2 + .5) * 16))), v = Math.min(15, Math.max(0, Math.floor(((b - a) / 2 + .5) * 16)));
        const si = (v * 16 + u) * 4, di = (py * TW + px) * 4;
        o[di] = sd[si]; o[di + 1] = sd[si + 1]; o[di + 2] = sd[si + 2]; o[di + 3] = sd[si + 3];
      }
      g.putImageData(out, 0, 0); return c;
    });
  }
  // A thin line along one edge of a flat tile (0 = -y, 1 = +x, 2 = +y, 3 = -x), used for shoreline foam.
  function edge(dir, off, col) {
    return iso('e' + dir + off + col, mk(16, 16, r => { const k = off; if (dir === 0) r(0, k, 16, 2, col); if (dir === 2) r(0, 14 - k, 16, 2, col); if (dir === 3) r(k, 0, 2, 16, col); if (dir === 1) r(14 - k, 0, 2, 16, col); }));
  }
  const WALLS = {
    stone: { top: '#a9a4ae', l: '#9b96a2', r: '#75717d', line: '#5d5965', hi: '#c8c3cc' },
    wood: { top: '#8a5a2b', l: '#e4d6b2', r: '#c2b08a', line: '#6b4423', hi: '#a8733a' },
    cave: { top: '#2a2530', l: '#5c5266', r: '#443c4c', line: '#2c2733', hi: '#3a3341' },
  };
  // A solid wall block h pixels tall. mask says which neighbours are also walls (1 +x, 2 +y, 4 -x, 8 -y),
  // so joined walls show one continuous face instead of a row of separate pillars.
  function wallBlock(kind, h, mask, win) {
    return memo('wb' + kind + h + mask + win, () => mk(TW, TH + h, r => {
      const C = WALLS[kind], hw = TW / 2, hh = TH / 2, rand = rng(mask * 13 + h + kind.length);
      const face = (x0, x1, yt, col, side) => {
        for (let x = x0; x < x1; x++) {
          const top = Math.round(yt(x)), u = side ? x - hw : x;
          for (let v = 0; v < h; v++) {
            let c = col;
            if (kind === 'stone') { if (v % 6 === 5 || (u + (Math.floor(v / 6) % 2) * 4) % 8 === 0) c = C.line; else if (rand() < .08) c = shade(col, .08); }
            else if (kind === 'wood') { if (v < 2 || v >= h - 2 || u % 8 === 0) c = side ? shade(C.line, -.15) : C.line; if (win && u >= 4 && u <= 11 && v >= 5 && v <= 12) c = (u === 4 || u === 11 || v === 5 || v === 12) ? C.line : (u === 7 || v === 8) ? C.line : (u < 7 && v < 8 ? '#9fc0e8' : '#3a4a6a'); }
            else { if (rand() < .18) c = shade(col, rand() < .5 ? .12 : -.15); if ((u * 7 + v * 3) % 23 === 0) c = C.line; }
            if (v === h - 1) c = shade(c, -.35);
            r(x, top + v, 1, 1, c);
          }
        }
      };
      if (!(mask & 2)) face(0, hw, x => hh + x * hh / hw, C.l, 0);
      if (!(mask & 1)) face(hw, TW, x => TH - (x - hw) * hh / hw - 1, C.r, 1);
      for (let py = 0; py < TH; py++) for (let px = 0; px < TW; px++) {
        const a = (px + .5 - hw) / hw, b = (py + .5 - hh) / hh, e = Math.abs(a) + Math.abs(b);
        if (e > 1.05) continue;
        let c = C.top;
        if (kind === 'wood' && (px + py * 2) % 6 === 0) c = shade(C.top, -.12);
        if (kind === 'stone' && rand() < .1) c = shade(C.top, .1);
        if (e > .82) {
          const bit = a < 0 && b < 0 ? 4 : a >= 0 && b < 0 ? 8 : a < 0 ? 2 : 1;
          if (!(mask & bit)) c = bit & 12 ? C.hi : shade(C.top, -.3);
        }
        r(px, py, 1, 1, c);
      }
    }));
  }
  // A fence post with rails reaching toward neighbouring fence tiles (same mask bits as walls).
  function fence(mask) {
    return memo('fence' + mask, () => outline(mk(TW, TH + 14, r => {
      const cx = TW / 2, cy = 14 + TH / 2, wood = '#a06a34', dark = '#7d5230';
      const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, c); };
      const rails = (dx, dy) => { for (const hgt of [5, 9]) { line(cx, cy - hgt, cx + dx, cy + dy - hgt, wood); line(cx, cy - hgt + 1, cx + dx, cy + dy - hgt + 1, dark); } };
      if (mask & 4) rails(-TW / 4, -TH / 4); if (mask & 8) rails(TW / 4, -TH / 4);
      r(cx - 1, cy - 12, 3, 12, dark); r(cx - 1, cy - 12, 2, 12, wood); r(cx - 1, cy - 13, 3, 1, '#c9965a');
      if (mask & 1) rails(TW / 4, TH / 4); if (mask & 2) rails(-TW / 4, TH / 4);
    })));
  }

  // ---------- small ground details ----------
  const DECAL = {
    tuft: r => { const c = ['#3d7530', '#5fa046', '#6bb04f']; r(5, 9, 1, 4, c[0]); r(6, 7, 1, 6, c[1]); r(7, 8, 1, 5, c[2]); r(8, 6, 1, 7, c[1]); r(9, 9, 1, 4, c[0]); r(10, 8, 1, 5, c[2]); r(5, 13, 6, 1, 'rgba(0,0,0,.18)'); },
    pebbles: r => { r(4, 9, 3, 2, '#9d9893'); r(4, 9, 2, 1, '#c9c4bc'); r(9, 11, 2, 2, '#8a857f'); r(9, 11, 1, 1, '#b8b3ab'); r(11, 7, 2, 1, '#a5a09a'); },
    mushroom: r => { r(6, 9, 4, 2, '#c8382e'); r(5, 10, 6, 1, '#c8382e'); r(7, 11, 2, 3, '#ece4d4'); r(6, 9, 1, 1, '#f4f0e8'); r(9, 10, 1, 1, '#f4f0e8'); r(11, 12, 2, 1, '#a8302a'); r(12, 13, 1, 1, '#ece4d4'); },
    lily: r => { r(4, 6, 7, 5, '#3f8a35'); r(3, 7, 1, 3, '#3f8a35'); r(11, 7, 1, 3, '#3f8a35'); r(7, 6, 2, 2, '#3b78c2'); r(5, 7, 3, 1, '#58a548'); r(9, 9, 2, 2, '#f08ab0'); r(9, 9, 1, 1, '#ffd0e0'); },
    reeds: r => { const c = ['#6f8a3a', '#8fa64a', '#556c2c']; for (let i = 0; i < 6; i++) { const x = 2 + i * 2 + (i % 2), h = 6 + (i * 5) % 5; r(x, 15 - h, 1, h, c[i % 3]); } r(5, 4, 1, 3, '#6b4423'); r(11, 5, 1, 3, '#6b4423'); },
  };
  const decal = k => memo('d' + k, () => mk(16, 16, DECAL[k]));

  // ---------- roofs, chimneys and signs ----------
  // A gable roof seen from above at a slight angle: lit upper slope, shaded lower slope, overhanging eaves.
  function roof(w, h, col) {
    return memo('roof' + w + h + col, () => outline(mk(w * 16 + 6, (h - 1) * 16 + 12, (r) => {
      const W = w * 16 + 6, H = (h - 1) * 16 + 12, ridge = Math.round(H * .42), rand = rng(w * 31 + h * 7 + col.length);
      const hi = shade(col, .18), lo = shade(col, -.16), line = shade(col, -.38), lineLo = shade(col, -.5);
      r(0, 0, W, ridge, hi); r(0, ridge, W, H - ridge, lo);
      for (let y = 3; y < ridge; y += 4) { r(0, y, W, 1, shade(col, -.06)); for (let x = (y / 4 % 2) * 4 + 2; x < W; x += 8) r(x, y - 3, 1, 3, shade(col, -.08)); }
      for (let y = ridge + 4; y < H - 3; y += 4) { r(0, y, W, 1, line); for (let x = (y / 4 % 2) * 4 + 2; x < W; x += 8) r(x, y - 3, 1, 3, line); }
      for (let i = 0; i < W * H / 90; i++) { const x = Math.floor(rand() * W), y = Math.floor(rand() * (H - 4)); r(x, y, 2, 1, y < ridge ? shade(col, .3) : shade(col, -.25)); }
      r(0, ridge - 2, W, 2, shade(col, .38)); r(0, ridge, W, 1, lineLo);
      r(0, 0, W, 1, shade(col, .1)); r(0, 0, 1, H, line); r(W - 1, 0, 1, H, line);
      r(0, H - 4, W, 3, '#6b4423'); r(0, H - 4, W, 1, '#8a5a2b'); r(0, H - 1, W, 1, '#3b2614');
    })));
  }
  const chimney = () => memo('chimney', () => outline(mk(10, 16, r => { r(1, 2, 8, 14, '#8b8a94'); r(1, 2, 8, 1, '#a5a4ae'); r(0, 0, 10, 3, '#74737d'); r(2, 1, 6, 1, '#2a2730'); for (let y = 6; y < 16; y += 4) r(1, y, 8, 1, '#6a6672'); r(5, 4, 1, 2, '#6a6672'); r(3, 8, 1, 2, '#6a6672'); r(6, 12, 1, 2, '#6a6672'); })));
  function sign(spec) {
    return memo('sign' + spec.join(), () => outline(mk(14, 15, (r, g) => {
      r(3, 0, 1, 3, '#3b2614'); r(10, 0, 1, 3, '#3b2614');
      r(1, 3, 12, 11, '#a8733a'); r(1, 3, 12, 1, '#c99a5a'); r(1, 13, 12, 1, '#6b4423'); r(1, 3, 1, 11, '#8a5a2b'); r(12, 3, 1, 11, '#6b4423');
      g.drawImage(icon(spec), 2, 4, 10, 10);
    })));
  }

  // ---------- item icons ----------
  const HANDLE = '#7d5230', HANDLE_D = '#5a3b1f';
  // a sword or dagger on the diagonal: a broad blade with a bright edge, a gold crossguard, a leather grip and a pommel
  const blade = (r, c, len) => { for (let i = 0; i < len; i++) { r(6 + i, 9 - i, 2, 2, c); r(6 + i, 9 - i, 1, 1, shade(c, .45)); r(7 + i, 10 - i, 1, 1, shade(c, -.25)); } r(6 + len, 9 - len, 1, 1, shade(c, .3));
    [[3, 8], [4, 9], [5, 10], [6, 11], [7, 12]].forEach(([x, y]) => r(x, y, 1, 1, '#c9a23a')); r(3, 8, 1, 1, '#e8c860'); r(4, 11, 1, 1, HANDLE); r(3, 12, 1, 1, HANDLE_D); r(1, 13, 2, 2, '#c9a23a'); r(1, 13, 1, 1, '#e8c860'); };
  const shaft = (r, c) => { for (let i = 0; i < 9; i++) { r(3 + i, 13 - i, 1, 1, c); r(4 + i, 13 - i, 1, 1, shade(c, -.25)); } };
  const fishBody = (r, c) => { r(4, 6, 8, 5, c); r(3, 7, 1, 3, c); r(5, 5, 6, 1, shade(c, -.2)); r(5, 11, 6, 1, shade(c, .3)); r(12, 7, 1, 3, c); r(13, 5, 2, 3, shade(c, -.2)); r(13, 9, 2, 3, shade(c, -.2)); r(5, 7, 1, 1, '#111'); r(7, 8, 4, 1, shade(c, .25)); };
  const ICON = {
    coins(r) { [[3, 10], [8, 11], [5, 6], [9, 7]].forEach(([x, y]) => { r(x, y, 5, 3, '#e8b923'); r(x, y, 5, 1, '#ffe066'); r(x, y + 2, 5, 1, '#b8860b'); }); },
    log(r, c) { r(2, 6, 11, 5, c); r(2, 6, 11, 1, shade(c, .2)); r(2, 10, 11, 1, shade(c, -.3)); r(12, 5, 3, 7, shade(c, .45)); r(13, 7, 1, 3, shade(c, .1)); r(5, 8, 3, 1, shade(c, -.25)); r(8, 9, 2, 1, shade(c, -.25)); },
    // a heap of ore chunks in the ore's own colour, catching the light on their faces
    ore(r, c) { const d = shade(c, -.38); r(2, 9, 6, 5, shade(c, -.08)); r(7, 7, 6, 6, c); r(5, 4, 5, 5, shade(c, .12)); r(10, 11, 4, 3, shade(c, -.15)); r(2, 13, 12, 1, d);
      r(3, 10, 2, 1, shade(c, .45)); r(8, 8, 2, 1, shade(c, .5)); r(6, 5, 2, 1, shade(c, .6)); r(11, 12, 1, 1, shade(c, .35)); r(7, 10, 1, 3, d); r(9, 6, 1, 2, d); r(5, 11, 1, 1, d); r(12, 9, 1, 2, d); },
    bar(r, c) { r(4, 5, 9, 2, shade(c, .35)); r(5, 5, 4, 1, shade(c, .6)); r(3, 6, 1, 1, shade(c, .2)); r(13, 6, 1, 1, shade(c, -.1)); r(2, 7, 13, 4, c); r(2, 10, 13, 1, shade(c, -.35)); r(14, 7, 1, 4, shade(c, -.25)); r(4, 8, 5, 1, shade(c, .2)); },
    fish: fishBody,
    swordfish(r, c) { fishBody(r, c); r(0, 8, 3, 1, shade(c, -.3)); r(7, 3, 3, 2, shade(c, -.2)); },
    shrimp(r, c) { r(5, 5, 6, 3, c); r(9, 8, 3, 3, c); r(6, 10, 4, 2, c); r(4, 11, 2, 2, shade(c, -.2)); r(6, 6, 1, 1, '#111'); r(3, 4, 3, 1, shade(c, -.3)); r(7, 5, 1, 3, shade(c, .3)); r(10, 8, 1, 3, shade(c, .3)); },
    lobster(r, c) { r(6, 5, 4, 8, c); r(5, 13, 6, 2, shade(c, -.2)); r(3, 2, 3, 3, c); r(10, 2, 3, 3, c); r(4, 5, 2, 1, c); r(10, 5, 2, 1, c); r(7, 6, 1, 1, '#111'); r(9, 6, 1, 1, '#111'); r(4, 8, 2, 1, shade(c, -.2)); r(10, 8, 2, 1, shade(c, -.2)); r(4, 10, 2, 1, shade(c, -.2)); r(10, 10, 2, 1, shade(c, -.2)); r(7, 8, 2, 1, shade(c, .3)); },
    meat(r, c) { disc(r, 7, 8, 4, c); r(5, 6, 3, 2, shade(c, .3)); r(10, 10, 3, 2, '#eee6d8'); r(12, 11, 2, 2, '#eee6d8'); r(13, 10, 1, 1, '#eee6d8'); r(5, 11, 4, 1, shade(c, -.25)); },
    dagger(r, c) { blade(r, c, 5); },
    sword(r, c) { blade(r, c, 9); },
    // a side-on axe: straight haft, an iron eye round its top, a short poll behind and a bearded blade with a curved bright edge
    axe(r, c) { r(8, 2, 1, 13, HANDLE); r(9, 2, 1, 13, HANDLE_D); r(7, 14, 3, 2, HANDLE_D); r(8, 1, 2, 1, HANDLE);
      r(7, 2, 4, 4, shade(c, -.3)); r(7, 2, 4, 1, shade(c, -.1)); r(11, 3, 2, 2, shade(c, -.15)); r(11, 3, 2, 1, shade(c, .15));
      r(5, 3, 2, 3, c); r(4, 2, 1, 6, c); r(3, 1, 1, 9, c); r(2, 1, 1, 10, c); r(1, 2, 1, 8, shade(c, .5)); r(2, 10, 1, 1, shade(c, .5));
      r(2, 1, 3, 1, shade(c, .3)); r(5, 3, 2, 1, shade(c, .3)); r(3, 9, 1, 1, shade(c, -.3)); r(4, 7, 1, 1, shade(c, -.3)); r(5, 5, 2, 1, shade(c, -.3)); r(3, 4, 1, 3, shade(c, .2)); },
    pickaxe(r, c) { for (let i = 0; i < 10; i++) { r(2 + i, 14 - i, 1, 1, HANDLE); r(3 + i, 14 - i, 1, 1, HANDLE_D); }
      [[4, 2], [6, 2], [7, 3], [8, 3], [9, 4], [10, 5], [11, 6], [12, 7], [12, 9], [13, 11]].forEach(([x, y]) => r(x, y, 2, 2, c)); r(3, 1, 2, 1, c); r(14, 13, 1, 1, c);
      [[4, 2], [6, 2], [7, 3], [9, 4]].forEach(([x, y]) => r(x, y, 1, 1, shade(c, .45))); r(13, 8, 1, 3, shade(c, .3)); r(10, 7, 2, 1, shade(c, -.3)); r(9, 5, 2, 2, shade(c, -.25)); },
    helm(r, c) { r(5, 2, 6, 1, c); r(4, 3, 8, 2, c); r(3, 5, 10, 7, c); r(3, 12, 3, 2, c); r(10, 12, 3, 2, c); r(7, 0, 2, 2, shade(c, -.2)); r(5, 3, 3, 1, shade(c, .5)); r(4, 5, 1, 4, shade(c, .3));
      r(4, 8, 3, 1, '#1a1a20'); r(9, 8, 3, 1, '#1a1a20'); r(7, 7, 2, 6, shade(c, .15)); r(3, 11, 10, 1, shade(c, -.35)); r(12, 5, 1, 6, shade(c, -.25)); },
    shield(r, c) { r(3, 2, 10, 7, c); r(4, 9, 8, 2, c); r(5, 11, 6, 2, c); r(7, 13, 2, 2, c); r(2, 2, 1, 6, shade(c, -.3)); r(13, 2, 1, 6, shade(c, -.3)); r(3, 1, 10, 1, shade(c, -.3));
      r(3, 2, 10, 1, shade(c, .4)); r(3, 2, 1, 6, shade(c, .3)); r(7, 3, 2, 10, shade(c, .35)); r(4, 5, 8, 2, shade(c, .35)); r(7, 5, 2, 2, '#e8b923'); r(11, 3, 1, 6, shade(c, -.2)); },
    body(r, c) { r(4, 4, 8, 9, c); r(2, 4, 2, 5, c); r(12, 4, 2, 5, c); r(7, 4, 2, 1, shade(c, -.5)); r(4, 12, 8, 1, shade(c, -.3)); r(5, 5, 2, 3, shade(c, .35)); r(2, 8, 2, 1, shade(c, -.3)); r(12, 8, 2, 1, shade(c, -.3)); },
    legs(r, c) { r(4, 3, 8, 3, c); r(4, 6, 3, 8, c); r(9, 6, 3, 8, c); r(4, 3, 8, 1, shade(c, .35)); r(4, 13, 3, 1, shade(c, -.3)); r(9, 13, 3, 1, shade(c, -.3)); r(5, 6, 1, 6, shade(c, .3)); },
    gloves(r, c) { r(4, 3, 2, 5, c); r(6, 2, 2, 6, c); r(8, 2, 2, 6, c); r(10, 3, 2, 5, c); r(4, 7, 8, 5, c); r(2, 7, 2, 3, c); r(3, 9, 2, 2, c); r(4, 12, 8, 2, shade(c, -.3)); r(4, 12, 8, 1, shade(c, -.15)); r(6, 2, 1, 4, shade(c, .3)); r(8, 2, 1, 4, shade(c, .3)); r(6, 8, 1, 3, shade(c, -.2)); r(9, 8, 1, 3, shade(c, -.2)); },
    boots(r, c) { r(5, 3, 4, 9, c); r(5, 10, 8, 3, c); r(5, 13, 8, 1, shade(c, -.45)); r(5, 3, 4, 1, shade(c, .35)); r(6, 5, 1, 5, shade(c, .25)); },
    hide(r, c, c2) { r(3, 4, 10, 8, c); r(2, 5, 1, 3, c); r(13, 6, 1, 4, c); r(4, 12, 2, 2, c); r(10, 12, 2, 2, c); r(4, 2, 2, 2, c); r(10, 2, 2, 2, c); r(5, 6, 3, 2, c2); r(9, 8, 3, 3, c2); },
    net(r) { const c = '#c9b98a'; r(6, 2, 8, 1, c); r(6, 9, 8, 1, c); r(6, 2, 1, 8, c); r(13, 2, 1, 8, c); for (let i = 8; i < 13; i += 2) { r(i, 3, 1, 6, '#9c8f68'); r(7, i - 5, 6, 1, '#9c8f68'); } for (let i = 0; i < 5; i++) r(5 - i, 10 + i, 1, 1, HANDLE); },
    rod(r) { for (let i = 0; i < 11; i++) r(2 + i, 14 - i, 1, 1, i < 4 ? HANDLE_D : '#b58445'); for (let i = 0; i < 4; i++) r(3 + i, 14 - i, 1, 1, HANDLE); r(4, 9, 3, 3, '#8b8a94'); r(5, 10, 1, 1, '#3a3a44'); r(4, 9, 1, 1, '#c9cdd6'); r(13, 3, 1, 9, '#e8e8f0'); r(13, 6, 1, 2, '#d33b3b'); r(13, 12, 1, 1, '#c9cdd6'); r(12, 13, 1, 1, '#c9cdd6'); r(11, 12, 1, 1, '#c9cdd6'); },
    cage(r) { const f = '#a8733a', n = '#c9b98a'; r(5, 3, 6, 1, f); r(4, 4, 1, 2, f); r(11, 4, 1, 2, f); r(3, 6, 1, 6, f); r(12, 6, 1, 6, f); r(6, 4, 1, 8, '#8a5a2b'); r(9, 4, 1, 8, '#8a5a2b'); r(4, 7, 8, 1, n); r(4, 10, 8, 1, n); r(7, 8, 2, 2, '#d33b3b'); r(6, 8, 1, 1, '#d33b3b'); r(2, 12, 12, 2, '#6b4423'); r(2, 12, 12, 1, '#8a5a2b'); },
    harpoon(r) { const m = '#c9cdd6'; for (let i = 0; i < 9; i++) { r(2 + i, 14 - i, 1, 1, HANDLE); r(3 + i, 14 - i, 1, 1, HANDLE_D); } r(4, 11, 2, 2, '#c9b98a'); r(13, 1, 2, 1, m); r(12, 2, 3, 1, m); r(11, 3, 3, 2, m); r(10, 5, 2, 1, m); r(9, 3, 2, 1, m); r(13, 5, 1, 2, m); r(14, 1, 1, 1, '#ffffff'); r(12, 2, 1, 1, '#f4f4fa'); },
    needle(r) { for (let i = 0; i < 8; i++) r(5 + i, 10 - i, 1, 1, '#d5d5e0'); r(13, 2, 1, 1, '#d5d5e0'); r(4, 11, 1, 1, '#d5d5e0'); r(3, 12, 1, 2, '#d33b3b'); r(4, 14, 3, 1, '#d33b3b'); r(7, 13, 1, 1, '#d33b3b'); r(8, 12, 2, 1, '#d33b3b'); },
    fang(r) { const c = '#f0ead8'; r(6, 3, 5, 3, c); r(7, 6, 4, 3, c); r(8, 9, 2, 3, c); r(9, 12, 1, 1, c); r(6, 3, 5, 1, '#c9c1a8'); r(10, 4, 1, 5, '#d8d0b8'); },
    amulet(r, c) { const g = '#e8b923'; r(5, 3, 1, 5, g); r(10, 3, 1, 5, g); r(6, 2, 4, 1, g); r(6, 8, 1, 1, g); r(9, 8, 1, 1, g); r(7, 9, 2, 4, c); r(6, 10, 4, 2, c); r(7, 10, 1, 1, shade(c, .5)); },
    crown(r) { const g = '#e8b923'; r(4, 8, 8, 4, g); r(4, 5, 2, 3, g); r(7, 4, 2, 4, g); r(10, 5, 2, 3, g); r(4, 11, 8, 1, '#b8860b'); r(4, 8, 8, 1, '#ffe066'); r(7, 9, 2, 2, '#7fd8ea'); r(5, 9, 1, 1, '#e04848'); r(10, 9, 1, 1, '#e04848'); },
    heart(r) { const c = '#d83a3a'; r(4, 4, 3, 2, c); r(9, 4, 3, 2, c); r(3, 5, 10, 4, c); r(4, 9, 8, 1, c); r(5, 10, 6, 1, c); r(6, 11, 4, 1, c); r(7, 12, 2, 1, c); r(4, 5, 2, 2, '#f08a8a'); },
    bag(r) { const c = '#a8733a'; r(4, 6, 8, 8, c); r(3, 8, 10, 5, c); r(5, 4, 6, 2, '#8a5a2b'); r(6, 3, 4, 1, '#6b4423'); r(4, 6, 8, 1, '#c08a48'); r(3, 12, 10, 1, '#7d5230'); r(7, 8, 2, 2, '#e8b923'); },
    scroll(r, s) { const c = '#efe2bd'; s = s || '#c0392b'; r(4, 3, 8, 10, c); r(3, 2, 10, 2, '#d4c08a'); r(3, 12, 10, 2, '#d4c08a'); for (let y = 5; y < 11; y += 2) r(5, y, 5 + (y % 4 ? 1 : 0), 1, '#9c8a62'); r(9, 10, 3, 3, s); r(10, 13, 1, 2, s); r(9, 10, 1, 1, shade(s, .4)); },
    gear(r, c) { c = c || '#a5a4ae'; disc(r, 8, 8, 5, c); r(7, 1, 2, 3, c); r(7, 12, 2, 3, c); r(1, 7, 3, 2, c); r(12, 7, 3, 2, c); r(3, 3, 2, 2, c); r(11, 3, 2, 2, c); r(3, 11, 2, 2, c); r(11, 11, 2, 2, c); disc(r, 8, 8, 2, '#4a4652'); r(6, 5, 2, 1, '#cfcfd8'); },
    star(r) { const c = '#e8b923'; r(7, 1, 2, 4, c); r(1, 5, 14, 3, c); r(3, 8, 10, 2, c); r(4, 10, 3, 2, c); r(9, 10, 3, 2, c); r(3, 12, 2, 2, c); r(11, 12, 2, 2, c); r(7, 4, 2, 4, '#ffe066'); },
    map(r) { r(2, 3, 12, 10, '#e8d9a0'); r(2, 3, 4, 10, '#d8c88c'); r(10, 3, 4, 10, '#d8c88c'); r(4, 5, 3, 2, '#4c8a3a'); r(9, 8, 3, 3, '#3b78c2'); r(6, 9, 1, 1, '#c0392b'); r(7, 7, 1, 1, '#c0392b'); r(8, 6, 1, 1, '#c0392b'); },
    bow(r, c, long) { const L = long ? 1 : 0, d = shade(c, -.3); for (let i = 0; i < 4 + L; i++) { r(9 - i + L, 2 + i - L, 2, 1, c); r(9 - i + L, 13 - i + L, 2, 1, c); } r(5 - L, 6, 2, 4, c); r(5 - L, 7, 1, 2, '#6b4423'); r(11 + L, 1, 1, 14, '#e8e4d8'); r(10 + L, 1 - L, 1, 1, d); r(10 + L, 14 + L, 1, 1, d); },
    arrow(r, c) { for (let i = 0; i < 9; i++) r(4 + i, 12 - i, 1, 1, '#b58445'); r(2, 12, 2, 1, '#f4f1e8'); r(3, 13, 1, 2, '#f4f1e8'); r(4, 13, 1, 1, '#d33b3b'); r(2, 14, 1, 1, '#d33b3b'); if (c) { r(12, 2, 2, 2, c); r(13, 3, 1, 1, shade(c, .4)); r(11, 3, 1, 1, c); r(13, 1, 1, 1, shade(c, .3)); } },
    shaft(r) { for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) r(2 + i + k * 2, 13 - i, 1, 1, k === 1 ? '#c9965a' : '#b58445'); },
    tips(r, c) { [[3, 8], [9, 9], [5, 2], [11, 3]].forEach(([x, y]) => { r(x + 1, y, 1, 1, shade(c, .45)); r(x, y + 1, 3, 2, c); r(x - 1, y + 3, 5, 1, c); r(x, y + 1, 1, 2, shade(c, .35)); r(x + 1, y + 4, 1, 1, shade(c, -.45)); }); },
    feather(r) { for (let i = 0; i < 9; i++) { r(5 + i - 1, 12 - i, 3, 1, '#f4f1e8'); } for (let i = 0; i < 10; i++) r(4 + i, 13 - i, 1, 1, '#c9c1a8'); r(3, 14, 1, 1, '#c9c1a8'); r(9, 6, 2, 1, '#ddd6c6'); },
    tinderbox(r) { r(3, 5, 10, 7, '#7d7a80'); r(3, 5, 10, 1, '#a5a2a8'); r(3, 11, 10, 1, '#55525a'); r(5, 7, 6, 3, '#5e5b62'); r(7, 8, 2, 1, '#e8a020'); r(12, 3, 2, 3, '#d33b3b'); r(12, 3, 1, 1, '#f0a070'); },
    knife(r) { for (let i = 0; i < 6; i++) { r(6 + i, 8 - i, 2, 1, '#d5d5e0'); r(6 + i, 8 - i, 1, 1, '#f4f4fa'); } r(12, 2, 1, 1, '#d5d5e0'); r(3, 11, 1, 1, HANDLE_D); r(4, 10, 1, 1, HANDLE); r(5, 9, 1, 1, HANDLE); r(2, 12, 2, 2, HANDLE_D); },
    bones(r, big) { const c = '#efe8d6', d = '#c9c1a8', k = big ? 1 : 0; for (let i = 0; i < 7 + k; i++) r(4 + i, 11 - i, 2 + k, 2 + k, c); disc(r, 4, 12, 2 + k, c); disc(r, 11 + k, 4 - k, 2 + k, c); r(5, 12, 1, 1, d); r(11 + k, 5 - k, 1, 1, d); },
    bread(r) { r(3, 6, 10, 6, '#c98a4a'); r(4, 5, 8, 1, '#d89b5a'); r(3, 11, 10, 1, '#9a6230'); r(5, 7, 1, 2, '#e8c08a'); r(8, 6, 1, 2, '#e8c08a'); r(11, 7, 1, 2, '#e8c08a'); },
    apple(r, c) { if (c) { [[5, 9], [9, 10], [7, 6], [10, 6], [6, 12]].forEach(([x, y]) => { disc(r, x, y, 2, c); r(x - 1, y - 1, 1, 1, shade(c, .5)); }); r(8, 2, 1, 3, '#4c8a3a'); return; } disc(r, 8, 9, 4, '#c8302a'); r(6, 7, 2, 2, '#e85a4a'); r(8, 3, 1, 3, '#6b4423'); r(9, 3, 3, 2, '#4c8a3a'); },
    silk(r) { r(3, 4, 10, 9, '#c86ab0'); r(3, 4, 10, 1, '#e08ac8'); r(3, 8, 10, 1, '#a8508f'); r(3, 12, 10, 1, '#8f4078'); r(12, 5, 1, 7, '#e08ac8'); },
    flame(r) { r(6, 4, 4, 9, '#e8a020'); r(5, 7, 6, 6, '#e8a020'); r(7, 2, 2, 3, '#e8a020'); r(7, 7, 2, 6, '#ffe066'); r(6, 10, 4, 3, '#ffe066'); r(3, 13, 10, 2, '#6b4423'); r(10, 5, 1, 2, '#d33b3b'); },
    prayer(r) { const c = '#8ab4f0'; r(7, 1, 2, 14, c); r(3, 5, 10, 2, c); r(7, 1, 1, 14, '#c8dcff'); disc(r, 8, 6, 2, '#e8f0ff'); },
    mask(r) { r(2, 5, 12, 5, '#2a2a33'); r(3, 4, 10, 1, '#3a3a48'); r(4, 6, 3, 2, '#d9a57a'); r(9, 6, 3, 2, '#d9a57a'); r(5, 6, 1, 1, '#111'); r(10, 6, 1, 1, '#111'); r(1, 6, 1, 2, '#2a2a33'); r(14, 6, 1, 4, '#2a2a33'); r(5, 11, 6, 3, '#8a5a2b'); r(6, 10, 4, 1, '#6b4423'); r(7, 12, 2, 1, '#e8b923'); },
    shroom(r, c) { r(4, 5, 8, 3, c); r(3, 7, 10, 2, c); r(5, 4, 6, 1, shade(c, .3)); r(5, 6, 1, 1, '#f4f0e8'); r(9, 5, 1, 1, '#f4f0e8'); r(6, 9, 4, 5, '#ece4d4'); r(6, 9, 1, 5, '#d8d0c0'); r(5, 13, 6, 1, '#c9c1a8'); },
    herb(r, c) { r(7, 7, 2, 8, shade(c, -.3)); [[3, 4], [9, 3], [5, 8], [10, 7], [6, 1]].forEach(([x, y], i) => { r(x, y, 4, 3, i % 2 ? c : shade(c, .2)); r(x + 1, y + 1, 2, 1, shade(c, .4)); }); r(6, 14, 4, 1, '#c9a23a'); },
    nuts(r) { [[3, 7], [8, 6], [6, 10], [10, 10]].forEach(([x, y]) => { r(x, y, 4, 4, '#a8733a'); r(x, y, 4, 1, '#c99a5a'); r(x + 1, y - 1, 2, 1, '#6b4423'); r(x + 3, y + 3, 1, 1, '#7d5230'); }); },
    bloom(r, c) { r(7, 9, 2, 6, '#3f7a30'); r(4, 11, 3, 2, '#4c8a3a'); [[7, 2], [4, 5], [10, 5], [5, 8], [9, 8]].forEach(([x, y]) => { r(x, y, 3, 3, c); r(x, y, 1, 1, shade(c, .4)); }); r(7, 5, 2, 3, '#c86a20'); },
    seed(r, c) { [[4, 8], [8, 5], [9, 10], [6, 11]].forEach(([x, y]) => { r(x, y, 3, 2, c); r(x + 1, y - 1, 1, 1, c); r(x, y, 1, 1, shade(c, .45)); r(x + 2, y + 1, 1, 1, shade(c, -.35)); }); },
    root(r) { r(6, 3, 4, 3, '#4c8a3a'); r(5, 2, 2, 2, '#58a548'); r(9, 1, 2, 3, '#58a548'); r(5, 6, 6, 4, '#e8702a'); r(6, 10, 4, 2, '#d85a20'); r(7, 12, 2, 2, '#c84a1a'); r(8, 14, 1, 1, '#c84a1a'); r(6, 7, 2, 2, '#ffd060'); r(8, 9, 1, 1, '#ffb040'); r(4, 9, 1, 3, '#b8501a'); r(11, 8, 1, 3, '#b8501a'); },
    nest(r) { const c = '#8a6a3a'; r(2, 8, 12, 5, c); r(3, 7, 10, 1, '#a8834a'); r(3, 13, 10, 1, '#5a4024'); for (let x = 3; x < 13; x += 2) r(x, 9 + (x % 3), 2, 1, '#6b4a26'); r(5, 6, 3, 3, '#cfe0e8'); r(8, 6, 3, 3, '#b8d0d8'); r(5, 6, 1, 1, '#f4f8fa'); r(8, 6, 1, 1, '#e8f0f4'); },
    gem(r, c, cut) { if (cut) { r(5, 4, 6, 2, shade(c, .35)); r(3, 6, 10, 2, c); r(4, 8, 8, 2, shade(c, -.15)); r(6, 10, 4, 2, shade(c, -.3)); r(7, 12, 2, 1, shade(c, -.4)); r(6, 4, 2, 1, '#ffffff'); r(4, 6, 2, 1, shade(c, .5)); }
      else { disc(r, 8, 9, 4, shade(c, -.2)); r(5, 6, 5, 4, c); r(8, 9, 3, 3, shade(c, -.35)); r(6, 7, 2, 1, shade(c, .45)); r(4, 11, 2, 1, '#67625f'); r(11, 6, 2, 2, '#827d79'); } },
    chisel(r) { for (let i = 0; i < 5; i++) r(4 + i, 12 - i, 2, 2, HANDLE); for (let i = 0; i < 4; i++) r(9 + i, 7 - i, 2, 1, '#a5a4ae'); r(13, 3, 1, 1, '#e4e4ee'); r(3, 13, 2, 1, HANDLE_D); },
    casket(r) { r(2, 6, 12, 7, '#8a5a2b'); r(2, 4, 12, 3, '#a8733a'); r(2, 4, 12, 1, '#c99a5a'); r(2, 7, 12, 1, '#5a3a1e'); r(2, 6, 1, 7, '#e8b923'); r(13, 6, 1, 7, '#e8b923'); r(7, 7, 2, 3, '#e8b923'); r(7, 8, 1, 1, '#5a3a1e'); r(2, 12, 12, 1, '#5a3a1e'); },
    lockpick(r) { for (let i = 0; i < 8; i++) r(4 + i, 11 - i, 1, 1, '#c9cdd6'); r(12, 3, 2, 1, '#c9cdd6'); r(13, 4, 1, 1, '#c9cdd6'); r(2, 11, 3, 3, '#7d5230'); r(3, 12, 1, 1, '#a8733a'); },
    vial(r, c) { r(6, 1, 4, 2, '#a8733a'); r(7, 3, 2, 3, '#d8eaf0'); r(5, 6, 6, 1, '#d8eaf0'); r(4, 7, 8, 7, '#d8eaf0'); r(5, 9, 6, 5, c); r(4, 10, 8, 3, c); r(5, 13, 6, 1, shade(c, -.3)); r(5, 9, 6, 1, shade(c, .35)); r(5, 7, 1, 3, '#ffffff'); },
    rune(r, c) { r(3, 3, 10, 10, '#9a958e'); r(4, 2, 8, 1, '#a8a39c'); r(4, 13, 8, 1, '#6f6a64'); r(2, 4, 1, 8, '#8a857e'); r(13, 4, 1, 8, '#7a756e'); r(3, 3, 10, 1, '#bcb7b0'); r(7, 5, 2, 6, c); r(5, 7, 6, 2, c); r(5, 5, 1, 1, c); r(10, 10, 1, 1, c); r(7, 5, 1, 2, shade(c, .5)); },
    staff(r, c) { for (let i = 0; i < 10; i++) { r(2 + i, 14 - i, 1, 1, HANDLE); r(3 + i, 14 - i, 1, 1, HANDLE_D); } disc(r, 12, 4, 2, c); r(11, 3, 1, 1, shade(c, .6)); r(10, 6, 2, 1, '#c9a23a'); },
    hat(r, c) { r(2, 11, 12, 2, c); r(4, 8, 8, 3, c); r(5, 5, 6, 3, c); r(6, 3, 4, 2, c); r(8, 1, 4, 2, c); r(11, 2, 2, 1, c); r(4, 10, 8, 1, '#e8b923'); r(6, 5, 1, 3, shade(c, .35)); r(2, 12, 12, 1, shade(c, -.3)); },
    trowel(r) { for (let i = 0; i < 4; i++) r(2 + i, 13 - i, 2, 1, HANDLE); r(6, 9, 2, 1, '#9a9aa5'); r(7, 4, 5, 5, '#a5a4ae'); r(8, 3, 4, 1, '#a5a4ae'); r(12, 2, 1, 2, '#a5a4ae'); r(8, 4, 1, 4, '#d5d5e0'); r(11, 8, 1, 1, '#7d7a80'); },
    pestle(r) { r(3, 9, 10, 4, '#a5a2a8'); r(4, 13, 8, 1, '#7d7a80'); r(3, 9, 10, 1, '#c9c6cc'); r(4, 10, 8, 1, '#5e5b62'); r(5, 12, 6, 1, '#8a8790'); for (let i = 0; i < 6; i++) r(6 + i, 9 - i, 2, 1, '#8a857e'); r(12, 3, 1, 1, '#b0aba4'); },
    sprout(r) { r(2, 12, 12, 3, '#6b4a2b'); r(3, 12, 10, 1, '#8a6a40'); r(7, 6, 2, 6, '#3f7a30'); r(2, 5, 5, 3, '#6fb04f'); r(3, 4, 3, 1, '#8fd06a'); r(9, 3, 5, 3, '#5fa040'); r(10, 2, 3, 1, '#7fc05a'); r(6, 7, 1, 1, '#4c8a3a'); r(9, 6, 1, 1, '#4c8a3a'); },
    essence(r) { disc(r, 8, 9, 5, '#b8b2c8'); disc(r, 7, 8, 4, '#d8d2e8'); r(5, 6, 3, 2, '#f4f0ff'); r(9, 10, 2, 2, '#9a94b0'); r(10, 6, 1, 1, '#ffffff'); r(4, 11, 3, 1, '#a8a2bc'); },
    snare(r) { const c = '#c9b98a'; for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2; r(Math.round(9 + Math.cos(t) * 3.6), Math.round(7 + Math.sin(t) * 3.6), 1, 1, k % 3 ? c : '#9c8f68'); } r(9, 11, 1, 3, c); for (let i = 0; i < 6; i++) r(3 + i, 14 - Math.floor(i / 2), 1, 1, HANDLE); r(2, 14, 2, 1, HANDLE_D); r(11, 4, 1, 1, '#9c8f68'); },
    boxtrap(r) { r(2, 6, 12, 7, '#a8733a'); r(2, 6, 12, 1, '#c99a5a'); r(2, 12, 12, 1, '#6b4423'); for (let x = 4; x < 13; x += 3) r(x, 7, 1, 5, '#7d5230'); r(12, 3, 1, 4, '#6b4423'); r(9, 3, 4, 1, '#6b4423'); r(9, 4, 1, 2, '#c9b98a'); },
    boat(r, c) { c = c || '#3b78c2'; r(7, 1, 1, 9, '#6b4423'); r(8, 2, 4, 6, '#f1ede4'); r(8, 2, 1, 6, '#d8d2c4'); r(2, 10, 12, 2, '#8a5a2b'); r(3, 12, 10, 1, '#6b4423'); r(4, 13, 8, 1, '#5a3a1e'); r(2, 10, 12, 1, '#a8733a'); r(1, 14, 14, 1, c); },
    spade(r) { r(7, 1, 3, 1, HANDLE_D); r(8, 2, 1, 7, HANDLE); r(5, 9, 7, 4, '#a5a4ae'); r(6, 13, 5, 1, '#a5a4ae'); r(7, 14, 3, 1, '#8a8994'); r(5, 9, 7, 1, '#d5d5e0'); r(6, 10, 1, 3, '#d5d5e0'); },
    tankard(r, c) { r(3, 3, 8, 11, '#a8733a'); r(3, 3, 8, 1, '#c99a5a'); r(3, 13, 8, 1, '#6b4423'); r(3, 6, 8, 1, '#5a5a6a'); r(3, 11, 8, 1, '#5a5a6a'); r(11, 5, 3, 1, '#6b4423'); r(13, 5, 1, 6, '#6b4423'); r(11, 10, 3, 1, '#6b4423'); r(3, 1, 8, 2, '#f4efe0'); r(4, 0, 5, 1, '#f4efe0'); r(5, 4, 4, 1, c); },
    pail(r, c) { r(3, 5, 10, 9, '#a8733a'); r(4, 13, 8, 1, '#6b4423'); r(3, 7, 10, 1, '#5a5a6a'); r(3, 11, 10, 1, '#5a5a6a'); r(2, 2, 1, 4, '#5a5a6a'); r(13, 2, 1, 4, '#5a5a6a'); r(3, 1, 10, 1, '#5a5a6a'); r(4, 5, 8, 1, c || '#5a3a1e'); },
    egg(r, c) { c = c || '#e8dcc0'; disc(r, 8, 9, 5, c); r(6, 3, 4, 1, c); r(5, 4, 6, 1, c); r(5, 6, 2, 2, shade(c, .35)); r(9, 11, 2, 1, shade(c, -.25)); r(6, 12, 1, 1, shade(c, -.25)); r(10, 7, 1, 1, shade(c, -.2)); },
    relic(r, c) { r(6, 2, 4, 2, shade(c, -.2)); r(5, 4, 6, 1, c); r(4, 5, 8, 7, c); r(5, 12, 6, 1, c); r(6, 13, 4, 1, shade(c, -.3)); r(4, 7, 8, 1, shade(c, -.25)); r(5, 5, 1, 5, shade(c, .3)); r(9, 9, 2, 2, shade(c, -.3)); },
    key(r, c) { c = c || '#7d7a80'; disc(r, 5, 5, 3, c); r(4, 4, 2, 2, '#1a1a20'); for (let i = 0; i < 7; i++) r(7 + i, 7 + i, 2, 2, c); r(11, 13, 2, 1, c); r(13, 11, 1, 2, c); },
    glass(r, c) { c = c || '#8fd0e0'; r(6, 2, 4, 2, shade(c, -.2)); r(7, 4, 2, 2, c); r(5, 6, 6, 1, c); r(4, 7, 8, 6, c); r(5, 13, 6, 1, shade(c, -.3)); r(5, 8, 1, 4, '#ffffff'); r(10, 9, 1, 3, shade(c, -.25)); },
    block(r, c) { c = c || '#b8b0a0'; r(2, 6, 12, 8, c); r(2, 6, 12, 1, shade(c, .3)); r(4, 4, 12, 2, shade(c, .15)); r(14, 4, 1, 9, shade(c, -.35)); r(2, 13, 12, 1, shade(c, -.3)); r(5, 9, 3, 1, shade(c, -.15)); r(9, 11, 3, 1, shade(c, -.15)); },
    yarn(r, c) { c = c || '#e8e0d0'; disc(r, 8, 8, 5, c); for (let i = 0; i < 4; i++) r(4 + i * 2, 4 + i, 1, 7 - i, shade(c, -.2)); r(5, 5, 3, 1, shade(c, .3)); r(12, 12, 3, 1, shade(c, -.1)); r(14, 13, 1, 2, shade(c, -.1)); },
    cloth(r, c) { c = c || '#d8cfc0'; r(2, 4, 12, 9, c); r(2, 4, 12, 1, shade(c, .3)); r(2, 12, 12, 1, shade(c, -.3)); for (let i = 0; i < 6; i++) r(3 + i * 2, 5, 1, 7, shade(c, -.1)); r(11, 13, 3, 2, c); },
    quill(r) { for (let i = 0; i < 9; i++) { r(4 + i, 12 - i, 3, 2, '#f4efe0'); r(5 + i, 12 - i, 1, 1, '#c8c0b0'); } r(2, 13, 3, 2, '#3a3a44'); r(1, 15, 1, 1, '#1a1a20'); },
    candle(r, c) { c = c || '#f0e0b0'; r(6, 5, 4, 8, c); r(6, 5, 1, 8, shade(c, .3)); r(9, 5, 1, 8, shade(c, -.2)); r(4, 13, 8, 2, '#8b8a94'); r(7, 3, 2, 2, '#ffb030'); r(7, 1, 2, 2, '#ffe080'); r(8, 4, 1, 1, '#3a3a44'); },
    lantern(r) { const f = '#4a4a55'; r(6, 0, 4, 1, f); r(5, 1, 1, 2, f); r(10, 1, 1, 2, f); r(4, 3, 8, 2, f); r(5, 3, 6, 1, '#6a6a78'); r(5, 5, 6, 7, '#ffd070'); r(6, 6, 2, 4, '#fff0b0'); r(4, 5, 1, 7, f); r(11, 5, 1, 7, f); r(8, 5, 1, 7, f); r(4, 12, 8, 2, '#3a3a44'); r(5, 12, 6, 1, '#5a5a66'); },
    pearl(r, c) { c = c || '#f4f0f0'; disc(r, 8, 9, 4, c); r(6, 7, 2, 2, '#ffffff'); r(9, 11, 2, 1, shade(c, -.25)); },
    shell(r, c) { c = c || '#a8a098'; disc(r, 8, 9, 5, c); for (let i = -2; i <= 2; i++) r(8 + i * 2, 5, 1, 8, shade(c, -.2)); r(4, 13, 8, 1, shade(c, -.35)); },
    coral(r, c) { c = c || '#e86a5a'; r(7, 6, 2, 9, c); r(4, 4, 2, 6, c); r(10, 3, 2, 6, c); r(5, 9, 3, 2, c); r(8, 8, 3, 2, c); r(4, 4, 1, 3, shade(c, .3)); r(10, 3, 1, 3, shade(c, .3)); },
    rope(r) { disc(r, 8, 8, 6, '#b8945a'); disc(r, 8, 8, 4, '#00000000'); for (let a = 0; a < 12; a++) { const x = 8 + Math.round(Math.cos(a / 2) * 5), y = 8 + Math.round(Math.sin(a / 2) * 5); r(x, y, 1, 1, '#8a6a3a'); } disc(r, 8, 8, 3, '#d8b878'); disc(r, 8, 8, 1, '#8a6a3a'); },
    star(r, c) { c = c || '#f4e070'; r(7, 1, 2, 14, c); r(1, 7, 14, 2, c); r(5, 5, 6, 6, c); r(4, 6, 8, 4, c); r(7, 7, 2, 2, '#ffffff'); r(2, 2, 2, 2, '#c8d8ff'); r(12, 12, 2, 2, '#c8d8ff'); },
    lute(r, c) { c = c || '#a8733a'; disc(r, 6, 10, 4, c); r(8, 2, 2, 7, shade(c, -.3)); r(9, 1, 3, 2, shade(c, -.4)); disc(r, 6, 10, 1, '#2a2018'); r(6, 7, 1, 6, '#e8e0d0'); r(8, 3, 1, 6, '#e8e0d0'); },
    ward(r, c) { c = c || '#b8a0e8'; r(3, 2, 10, 12, '#e8e0c8'); r(3, 2, 10, 1, '#c8c0a8'); disc(r, 8, 8, 3, c); r(8, 4, 1, 8, shade(c, -.3)); r(4, 8, 8, 1, shade(c, -.3)); r(7, 7, 3, 3, '#ffffff'); },
    crate(r, c) { c = c || '#a8733a'; r(2, 4, 12, 10, c); r(2, 4, 12, 1, shade(c, .3)); r(2, 13, 12, 1, shade(c, -.35)); r(2, 8, 12, 1, shade(c, -.2)); r(2, 4, 1, 10, shade(c, -.25)); r(13, 4, 1, 10, shade(c, -.25)); for (let i = 0; i < 4; i++) r(4 + i * 2, 5 + i, 2, 1, shade(c, -.3)); },
    saw(r) { r(3, 5, 4, 5, HANDLE); r(4, 6, 2, 3, HANDLE_D); r(7, 6, 7, 3, '#c9cdd6'); r(7, 6, 7, 1, '#e4e4ee'); for (let x = 7; x < 14; x += 2) r(x, 9, 1, 1, '#a5a4ae'); },
    plank(r, c) { r(1, 6, 14, 4, c); r(1, 6, 14, 1, shade(c, .3)); r(1, 9, 14, 1, shade(c, -.3)); r(4, 7, 4, 1, shade(c, -.15)); r(10, 8, 3, 1, shade(c, -.15)); r(1, 6, 1, 4, shade(c, .15)); },
    nails(r) { [[3, 4], [7, 6], [11, 3], [5, 9], [10, 9]].forEach(([x, y]) => { r(x, y, 3, 1, '#a5a4ae'); r(x + 1, y + 1, 1, 4, '#8b8a94'); r(x, y, 1, 1, '#d5d5e0'); }); },
    skull(r) { const c = '#ece4d0'; disc(r, 8, 7, 5, c); r(5, 11, 6, 3, c); r(5, 6, 2, 3, '#2a2226'); r(9, 6, 2, 3, '#2a2226'); r(7, 9, 2, 2, '#4a4040'); r(6, 13, 1, 1, '#8a8070'); r(9, 13, 1, 1, '#8a8070'); r(5, 3, 3, 1, '#ffffff'); },
    paw(r, c) { c = c || '#8a5a2b'; disc(r, 8, 10, 3, c); [[3, 6], [6, 3], [10, 3], [13, 6]].forEach(([x, y]) => disc(r, x, y, 1, c)); r(7, 9, 2, 1, shade(c, .3)); },
    // ---- furniture for your house ----
    bench(r, c, back) { r(2, 7, 12, 2, c); r(2, 7, 12, 1, shade(c, .3)); r(3, 9, 2, 5, shade(c, -.25)); r(11, 9, 2, 5, shade(c, -.25)); r(3, 12, 10, 1, shade(c, -.35)); if (back) { r(2, 2, 12, 2, shade(c, -.1)); r(3, 4, 1, 3, shade(c, -.25)); r(12, 4, 1, 3, shade(c, -.25)); r(2, 2, 12, 1, shade(c, .2)); } },
    table(r, c) { r(1, 5, 14, 3, c); r(1, 5, 14, 1, shade(c, .3)); r(2, 8, 12, 1, shade(c, -.35)); r(2, 8, 2, 7, shade(c, -.2)); r(12, 8, 2, 7, shade(c, -.2)); r(5, 4, 3, 1, '#e8e4d8'); r(9, 3, 2, 2, '#c8302a'); },
    hearth(r, c) { r(1, 2, 14, 2, shade(c, .2)); r(2, 4, 12, 10, c); r(4, 7, 8, 7, '#1a1410'); r(4, 6, 8, 1, shade(c, -.3)); r(5, 11, 6, 3, '#e8a020'); r(6, 9, 4, 3, '#e8a020'); r(7, 10, 2, 3, '#ffe066'); r(2, 13, 12, 1, shade(c, -.35)); r(3, 5, 2, 1, shade(c, .15)); },
    workbench(r, c) { r(1, 7, 14, 3, c); r(1, 7, 14, 1, shade(c, .3)); r(2, 10, 2, 5, shade(c, -.25)); r(12, 10, 2, 5, shade(c, -.25)); r(3, 4, 4, 3, '#8b8a94'); r(3, 4, 4, 1, '#c9cdd6'); r(10, 3, 1, 4, HANDLE); r(9, 2, 3, 2, '#7d7a80'); },
    larder(r, c) { r(3, 1, 10, 14, c); r(3, 1, 10, 1, shade(c, .3)); r(4, 2, 4, 12, shade(c, .12)); r(8, 2, 4, 12, shade(c, .06)); r(8, 2, 1, 12, shade(c, -.35)); r(7, 7, 1, 2, '#e8b923'); r(9, 7, 1, 2, '#e8b923'); r(3, 14, 10, 1, shade(c, -.4)); },
    altar(r, c) { r(2, 9, 12, 5, c); r(2, 9, 12, 1, shade(c, .3)); r(2, 13, 12, 1, shade(c, -.3)); r(5, 9, 6, 4, '#8a2a3a'); r(5, 9, 6, 1, '#a83a4a'); r(7, 3, 2, 6, '#e8b923'); r(5, 5, 6, 2, '#e8b923'); r(3, 6, 1, 3, '#f0e0b0'); r(12, 6, 1, 3, '#f0e0b0'); r(3, 5, 1, 1, '#ffb030'); r(12, 5, 1, 1, '#ffb030'); },
    portal(r, c) { disc(r, 8, 7, 6, '#8b8a94'); disc(r, 8, 7, 5, c); disc(r, 8, 7, 3, shade(c, .35)); disc(r, 8, 7, 1, '#ffffff'); r(3, 13, 10, 2, '#5e5b62'); r(3, 13, 10, 1, '#8b8a94'); },
    // ---- trade goods are their wares with a shipping tag tied on ----
    tagged(r, base, c) { ICON[base](r, c); r(0, 0, 5, 4, '#e8d8a8'); r(0, 0, 5, 1, '#f4ecd0'); r(1, 1, 1, 1, '#8a6a3a'); r(3, 2, 1, 1, '#c0392b'); r(5, 3, 1, 1, '#8a6a3a'); r(6, 4, 1, 1, '#8a6a3a'); },
    sack(r, c) { c = c || '#d8c08a'; r(4, 5, 8, 9, c); r(3, 8, 10, 5, c); r(5, 3, 6, 2, shade(c, -.15)); r(5, 5, 6, 1, '#7d5230'); r(5, 7, 2, 4, shade(c, .25)); r(3, 12, 10, 1, shade(c, -.3)); r(6, 2, 1, 1, '#e8c860'); r(9, 2, 1, 1, '#e8c860'); r(8, 1, 1, 1, '#f4d880'); },
    cheese(r) { const c = '#e8c040'; r(2, 6, 12, 6, c); r(2, 5, 12, 1, '#f4d860'); r(2, 11, 12, 2, '#c89a28'); r(1, 6, 1, 6, '#d0a030'); r(5, 8, 2, 2, '#c89a28'); r(10, 7, 1, 1, '#c89a28'); r(11, 9, 2, 1, '#c89a28'); r(8, 10, 1, 1, '#c89a28'); },
    whistle(r, c) { r(3, 7, 9, 4, c); r(12, 8, 2, 2, c); r(4, 7, 6, 1, shade(c, .35)); r(6, 9, 2, 1, '#1a1a20'); r(3, 10, 9, 1, shade(c, -.3)); r(2, 3, 1, 4, '#c04a3a'); r(3, 2, 4, 1, '#c04a3a'); r(7, 3, 1, 4, '#c04a3a'); },
    // ---- stone, cut and uncut ----
    stone(r, c) { disc(r, 8, 9, 5, c); r(3, 8, 11, 4, c); r(4, 6, 4, 2, shade(c, .3)); r(5, 5, 2, 1, shade(c, .4)); r(9, 11, 4, 2, shade(c, -.25)); r(10, 6, 2, 1, shade(c, -.15)); r(5, 12, 2, 1, shade(c, -.3)); r(7, 9, 1, 1, shade(c, -.2)); },
    bricks(r, c) { const m = '#e8e0d0'; r(2, 5, 12, 9, c); r(2, 5, 12, 1, shade(c, .3)); r(2, 8, 12, 1, m); r(2, 11, 12, 1, m); r(6, 6, 1, 2, m); r(11, 6, 1, 2, m); r(4, 9, 1, 2, m); r(9, 9, 1, 2, m); r(7, 12, 1, 2, m); r(2, 13, 12, 1, shade(c, -.35)); },
    // ---- tinkers' work ----
    spring(r, c) { c = c || '#a0a0b0'; for (let i = 0; i < 6; i++) { r(4, 2 + i * 2, 8, 1, c); r(5, 3 + i * 2, 6, 1, shade(c, -.35)); r(4, 2 + i * 2, 2, 1, shade(c, .4)); } },
    spyglass(r) { for (let i = 0; i < 9; i++) r(2 + i, 11 - i, 3, 3, i < 3 ? '#7d5230' : i < 6 ? '#c9a23a' : '#e8c860'); r(3, 12, 2, 1, '#5a3a1e'); r(5, 8, 1, 1, '#8a6a20'); r(8, 5, 1, 1, '#8a6a20'); r(12, 1, 2, 2, '#bfe8f4'); r(12, 1, 1, 1, '#ffffff'); },
    divehelm(r) { disc(r, 8, 7, 6, '#c9a23a'); disc(r, 8, 7, 3, '#5a8a9a'); disc(r, 8, 7, 2, '#8fd0e0'); r(7, 5, 1, 1, '#ffffff'); r(2, 7, 1, 1, '#7d5230'); r(14, 7, 1, 1, '#7d5230'); r(8, 1, 1, 1, '#7d5230'); r(3, 12, 10, 3, '#a8733a'); r(3, 12, 10, 1, '#c99a5a'); r(4, 3, 3, 1, '#f4d880'); },
    mouse(r, c) { c = c || '#a0a0b0'; r(3, 8, 8, 5, c); r(4, 7, 6, 1, c); r(10, 9, 3, 3, c); r(13, 10, 2, 1, '#d88a8a'); r(9, 6, 2, 2, shade(c, .25)); r(11, 10, 1, 1, '#1a1a20'); r(0, 10, 3, 1, '#7d7a80'); r(4, 8, 5, 1, shade(c, .3)); r(6, 3, 1, 4, '#e8b923'); r(5, 3, 3, 1, '#e8b923'); r(4, 13, 2, 2, '#3a3a44'); r(9, 13, 2, 2, '#3a3a44'); },
    bird(r, c) { c = c || '#7fd8ea'; r(4, 7, 7, 4, c); r(10, 5, 3, 3, c); r(13, 6, 2, 1, '#e8b923'); r(5, 6, 4, 2, shade(c, .3)); r(5, 8, 4, 1, shade(c, -.2)); r(1, 6, 3, 3, shade(c, -.25)); r(11, 6, 1, 1, '#1a1a20'); r(6, 11, 1, 3, '#7d7a80'); r(8, 11, 1, 3, '#7d7a80'); r(7, 2, 1, 4, '#e8b923'); r(6, 2, 3, 1, '#e8b923'); },
    orrery(r) { for (let k = 0; k < 28; k++) { const t = k / 28 * Math.PI * 2; r(Math.round(8 + Math.cos(t) * 6), Math.round(6 + Math.sin(t) * 3), 1, 1, '#c9a23a'); } disc(r, 8, 6, 2, '#ffb030'); r(7, 5, 1, 1, '#ffe080'); r(1, 5, 2, 2, '#7fd8ea'); r(12, 8, 2, 2, '#e86a5a'); r(10, 2, 2, 2, '#8fd06a'); r(7, 9, 2, 4, '#c9a23a'); r(4, 13, 8, 2, '#a8733a'); r(4, 13, 8, 1, '#c99a5a'); },
    // ---- paper and books ----
    paper(r) { r(4, 4, 10, 10, '#d8d0b8'); r(2, 2, 10, 11, '#f4efe0'); r(2, 2, 10, 1, '#ffffff'); r(11, 3, 1, 10, '#e0d8c0'); },
    notes(r, c) { c = c || '#8a8070'; r(3, 2, 10, 12, '#f4efe0'); r(3, 2, 10, 1, '#ffffff'); for (let y = 5; y < 12; y += 2) r(5, y, y === 9 ? 4 : 6, 1, c); r(11, 2, 2, 2, '#d8d0b8'); r(3, 13, 10, 1, '#d8d0b8'); },
    page(r) { r(3, 2, 10, 12, '#f4efe0'); r(3, 2, 10, 1, '#e8b923'); r(3, 13, 10, 1, '#e8b923'); r(3, 2, 1, 12, '#e8b923'); r(12, 2, 1, 12, '#e8b923'); r(5, 4, 3, 3, '#c0392b'); r(6, 5, 1, 1, '#ffe066'); r(9, 4, 2, 1, '#8a8070'); r(9, 6, 2, 1, '#8a8070'); r(5, 8, 6, 1, '#8a8070'); r(5, 10, 5, 1, '#8a8070'); r(10, 10, 1, 1, '#3b78c2'); },
    book(r, c) { c = c || '#8a5a2b'; r(3, 2, 10, 12, c); r(3, 2, 2, 12, shade(c, -.35)); r(5, 2, 8, 1, shade(c, .3)); r(12, 3, 1, 10, '#f4efe0'); r(5, 13, 8, 1, '#f4efe0'); r(7, 5, 3, 3, '#e8b923'); r(8, 6, 1, 1, shade(c, -.2)); r(6, 10, 5, 1, shade(c, -.2)); },
    // ---- odds and ends that used to borrow another item's picture ----
    crowncoin(r) { disc(r, 8, 8, 6, '#b8860b'); disc(r, 8, 8, 5, '#e8b923'); disc(r, 7, 7, 3, '#ffe066'); r(5, 7, 6, 3, '#b8860b'); r(5, 5, 1, 2, '#b8860b'); r(7, 4, 2, 3, '#b8860b'); r(10, 5, 1, 2, '#b8860b'); r(7, 8, 2, 1, '#e04848'); },
    antler(r) { const c = '#d8c8a0', d = '#b8a880'; for (let i = 0; i < 9; i++) r(3 + i, 13 - i, 2, 1, c); r(6, 6, 1, 5, c); r(5, 6, 1, 1, d); r(9, 3, 1, 5, c); r(9, 2, 1, 1, d); r(11, 7, 3, 1, c); r(13, 6, 1, 1, d); r(1, 13, 3, 1, '#8a5a2b'); r(1, 14, 1, 1, '#8a5a2b'); },
    comb(r) { const c = '#efe8d6'; r(3, 4, 10, 4, c); r(3, 4, 10, 1, '#ffffff'); r(3, 7, 10, 1, '#c9c1a8'); for (let x = 3; x < 13; x += 2) r(x, 8, 1, 5, c); r(6, 5, 4, 1, '#c9c1a8'); },
    tablet(r, c) { r(3, 2, 10, 12, '#8a857e'); r(4, 3, 8, 10, '#a8a39c'); r(3, 2, 10, 1, '#c0bbb4'); r(3, 13, 10, 1, '#6f6a64'); r(6, 5, 4, 1, c); r(7, 5, 1, 6, c); r(5, 9, 6, 1, c); r(9, 7, 1, 1, shade(c, .5)); },
    chalice(r, c) { r(4, 2, 8, 4, c); r(5, 6, 6, 1, c); r(6, 7, 4, 1, c); r(7, 8, 2, 4, shade(c, -.2)); r(5, 12, 6, 2, shade(c, -.1)); r(4, 2, 8, 1, shade(c, .4)); r(5, 3, 1, 3, shade(c, .3)); r(7, 3, 2, 2, '#e04848'); r(5, 13, 6, 1, shade(c, -.35)); },
    // ---- glass ----
    lens(r, c, star) { disc(r, 8, 8, 6, '#c9a23a'); disc(r, 8, 8, 5, c); r(5, 5, 2, 2, '#ffffff'); r(10, 11, 2, 1, shade(c, -.25)); r(11, 10, 1, 1, shade(c, -.25)); r(13, 12, 2, 2, '#a8733a'); if (star) { r(8, 5, 1, 7, '#fff6c0'); r(5, 8, 7, 1, '#fff6c0'); r(7, 7, 3, 3, '#ffffff'); } },
    orb(r, c) { disc(r, 8, 7, 5, c); r(5, 4, 2, 2, '#ffffff'); r(6, 3, 1, 1, '#ffffff'); r(9, 9, 3, 2, shade(c, -.25)); r(6, 12, 4, 1, '#a8733a'); r(4, 13, 8, 2, '#8a5a2b'); r(4, 13, 8, 1, '#a8733a'); },
    floatball(r, c) { disc(r, 8, 9, 5, c); r(5, 6, 2, 2, '#ffffff'); const n = '#c9b98a'; r(3, 9, 11, 1, n); r(8, 4, 1, 11, n); r(4, 6, 1, 1, n); r(12, 6, 1, 1, n); r(4, 12, 1, 1, n); r(12, 12, 1, 1, n); r(7, 1, 3, 1, n); r(7, 2, 1, 2, n); r(9, 2, 1, 2, n); },
    pane(r) { const f = '#4a4a55'; r(5, 0, 6, 1, f); r(4, 1, 8, 1, f); r(3, 2, 10, 13, f); r(4, 2, 3, 5, '#e04848'); r(8, 2, 4, 5, '#3b78c2'); r(4, 8, 3, 6, '#e8c040'); r(8, 8, 4, 6, '#4caa48'); r(5, 1, 6, 1, '#b070d0'); r(4, 2, 1, 1, '#f08080'); r(8, 2, 1, 1, '#7fb0f0'); r(4, 8, 1, 1, '#fff080'); r(8, 8, 1, 1, '#8fe08a'); },
    vase(r, c) { r(6, 1, 4, 1, c); r(7, 2, 2, 3, c); r(5, 5, 6, 2, c); r(4, 7, 8, 5, c); r(5, 12, 6, 1, c); r(6, 13, 4, 2, shade(c, -.25)); r(5, 7, 1, 4, '#ffffff'); r(6, 5, 1, 1, '#ffffff'); r(9, 8, 1, 3, shade(c, .3)); r(10, 9, 1, 3, shade(c, -.2)); },
    beads(r, c) { r(3, 3, 1, 9, '#e8e0d0'); for (let k = 0; k < 10; k++) { const t = k / 10 * Math.PI * 2, x = Math.round(8 + Math.cos(t) * 5), y = Math.round(8 + Math.sin(t) * 5); r(x - 1, y - 1, 2, 2, k % 2 ? c : shade(c, .35)); } r(7, 12, 2, 3, '#e8e0d0'); },
    molten(r) { for (let i = 0; i < 8; i++) r(2 + i, 14 - i, 1, 1, '#7d7a80'); r(3, 14, 2, 1, '#55525a'); disc(r, 11, 5, 3, '#ff8a20'); disc(r, 11, 5, 2, '#ffc040'); r(10, 4, 2, 1, '#fff0a0'); r(14, 3, 1, 1, '#ff5a10'); },
    // ---- carved stone ----
    millstone(r, c) { disc(r, 8, 8, 6, c); disc(r, 8, 8, 2, '#3a3028'); r(3, 8, 3, 1, shade(c, -.25)); r(11, 8, 3, 1, shade(c, -.25)); r(8, 3, 1, 3, shade(c, -.25)); r(8, 11, 1, 3, shade(c, -.25)); r(5, 4, 3, 1, shade(c, .3)); },
    pillar(r, c) { r(3, 1, 10, 2, c); r(4, 3, 8, 1, shade(c, -.2)); r(5, 4, 6, 9, c); r(6, 4, 1, 9, shade(c, -.2)); r(9, 4, 1, 9, shade(c, -.2)); r(5, 4, 1, 9, shade(c, .3)); r(4, 13, 8, 1, shade(c, -.15)); r(3, 14, 10, 1, c); r(3, 1, 10, 1, shade(c, .3)); },
    bust(r, c) { disc(r, 8, 5, 3, c); r(5, 2, 6, 1, shade(c, -.12)); r(7, 5, 1, 1, shade(c, -.35)); r(9, 5, 1, 1, shade(c, -.35)); r(8, 6, 1, 1, shade(c, -.2)); r(7, 8, 2, 2, c); r(3, 10, 10, 3, c); r(3, 10, 10, 1, shade(c, .2)); r(5, 13, 6, 2, shade(c, -.3)); },
    gargoyle(r, c) { r(2, 3, 4, 6, shade(c, -.25)); r(3, 2, 2, 1, shade(c, -.25)); r(5, 7, 6, 5, c); r(9, 3, 4, 5, c); r(9, 1, 1, 2, c); r(12, 1, 1, 2, c); r(10, 4, 1, 1, '#e04848'); r(12, 4, 1, 1, '#e04848'); r(10, 6, 3, 1, '#2a2226'); r(5, 12, 2, 1, c); r(9, 12, 2, 1, c); r(3, 13, 10, 2, '#5e5b62'); r(5, 7, 4, 1, shade(c, .25)); },
    // ---- odds and ends ----
    shears(r) { const a = '#d5d5e0', b = '#9a9aa5'; for (let i = 0; i < 6; i++) { r(8 + i, 7 - i, 2, 1, a); r(9 + i, 9 - i, 1, 2, b); } r(13, 1, 1, 1, '#ffffff'); r(6, 8, 3, 3, '#8b8a94'); r(3, 10, 4, 2, HANDLE); r(5, 12, 2, 3, HANDLE); r(2, 12, 2, 2, '#8b8a94'); r(3, 14, 2, 1, '#8b8a94'); },
    pool(r) { r(1, 6, 14, 8, '#8b8a94'); r(1, 6, 14, 1, '#b0aba4'); r(2, 7, 12, 5, '#3b78c2'); r(4, 8, 3, 1, '#8fc0f0'); r(9, 10, 3, 1, '#8fc0f0'); r(1, 13, 14, 1, '#5e5b62'); r(6, 3, 1, 3, '#c8e0ff'); r(9, 2, 1, 4, '#c8e0ff'); },
    // ---- instruments ----
    panpipe(r) { const c = '#d8c080'; [10, 9, 8, 7, 5, 4].forEach((h, k) => { r(2 + k * 2, 3, 2, h, k % 2 ? c : shade(c, .15)); r(2 + k * 2, 3, 1, 1, '#2a2018'); }); r(2, 6, 12, 2, '#8a5a2b'); r(2, 6, 12, 1, '#a8733a'); },
    fiddle(r, c) { r(6, 0, 3, 1, shade(c, -.4)); r(6, 1, 2, 5, shade(c, -.35)); r(4, 6, 6, 3, c); r(5, 9, 4, 1, c); r(3, 10, 8, 4, c); r(4, 14, 6, 1, c); r(4, 6, 1, 3, shade(c, .3)); r(5, 10, 1, 2, '#2a1a10'); r(8, 10, 1, 2, '#2a1a10'); r(6, 12, 2, 1, '#e8d8a8'); r(7, 2, 1, 10, '#e8e0d0');
      for (let i = 0; i < 6; i++) r(9 + i, 13 - i * 2, 1, 2, HANDLE); r(15, 2, 1, 1, '#e8e0d0'); },
    strings(r, c) { c = c || '#e8e0c8'; for (let i = 0; i < 4; i++) { r(3 + i, 3 + i, 10 - i * 2, 1, c); r(3 + i, 12 - i, 10 - i * 2, 1, shade(c, -.15)); r(3 + i, 3 + i, 1, 10 - i * 2, shade(c, .1)); r(12 - i, 3 + i, 1, 10 - i * 2, shade(c, -.25)); } r(11, 11, 3, 3, '#8a5a2b'); },
    pegs(r) { [[3, 3], [8, 2], [5, 8], [10, 7], [7, 12]].forEach(([x, y], k) => { r(x, y, 2, 3, k % 2 ? '#a8733a' : '#c9965a'); r(x - 1, y, 4, 1, '#5a3b1f'); r(x, y + 3, 1, 1, '#7d5230'); }); },
    soundbox(r, c) { disc(r, 6, 10, 4, c); r(8, 1, 3, 8, shade(c, -.3)); r(9, 0, 2, 2, shade(c, -.45)); disc(r, 6, 10, 1, '#2a2018'); r(3, 7, 2, 2, shade(c, .3)); r(5, 14, 4, 1, shade(c, -.3)); },
    harp(r, c) { r(3, 2, 2, 12, c); r(5, 1, 6, 2, c); r(11, 2, 2, 2, c); for (let i = 0; i < 9; i++) r(12 - i, 4 + i, 2, 1, shade(c, -.15)); r(6, 3, 1, 8, '#f4e8c8'); r(8, 3, 1, 6, '#f4e8c8'); r(10, 4, 1, 3, '#f4e8c8'); r(2, 13, 9, 2, shade(c, -.35)); r(3, 2, 1, 11, shade(c, .3)); r(5, 1, 6, 1, shade(c, .3)); },
    musicbox(r) { r(2, 7, 11, 7, '#8a5a2b'); r(2, 5, 11, 2, '#a8733a'); r(2, 5, 11, 1, '#c99a5a'); r(2, 9, 11, 1, '#c9a23a'); r(6, 10, 3, 2, '#c9a23a'); r(13, 10, 2, 1, '#c9cdd6'); r(14, 8, 1, 3, '#c9cdd6'); const n = '#f4e8c8'; r(5, 0, 1, 4, n); r(4, 3, 2, 2, n); r(9, 1, 1, 3, n); r(8, 3, 2, 1, n); r(5, 0, 5, 1, n); },
    // ---- odds and ends ----
    scrap(r) { r(2, 10, 6, 3, '#7d7a80'); r(2, 10, 6, 1, '#a5a2a8'); r(6, 7, 5, 2, '#a5a2a8'); r(4, 5, 2, 5, '#8b8a94'); r(9, 4, 4, 2, '#9a6a4a'); r(11, 3, 2, 1, '#b8805a'); disc(r, 12, 10, 2, '#8b8a94'); r(12, 10, 1, 1, '#3a3a44'); r(2, 13, 12, 1, '#4a4a55'); },
    shard(r, c) { r(7, 1, 1, 1, c); r(6, 2, 3, 10, c); r(7, 3, 1, 7, '#ffffff'); r(3, 6, 1, 1, shade(c, -.15)); r(3, 7, 3, 6, shade(c, -.15)); r(11, 3, 1, 1, shade(c, .1)); r(10, 4, 3, 8, shade(c, .1)); r(11, 5, 1, 4, '#ffffff'); r(2, 12, 12, 2, '#6a6a78'); r(2, 12, 12, 1, '#8a8a98'); },
    rug(r, c) { r(2, 6, 11, 5, c); r(2, 6, 11, 1, shade(c, .25)); r(2, 10, 11, 1, shade(c, -.3)); r(5, 6, 1, 5, shade(c, -.3)); r(9, 6, 1, 5, '#e8c040'); disc(r, 13, 8, 2, shade(c, .15)); r(13, 8, 1, 1, shade(c, -.45)); for (let y = 6; y < 11; y += 2) r(1, y, 1, 1, '#e8e0d0'); },
    tapestry(r, c) { r(1, 1, 14, 1, '#7d5230'); r(2, 2, 12, 11, c); r(2, 2, 12, 1, '#e8c040'); r(2, 12, 12, 1, '#e8c040'); r(7, 6, 2, 5, '#6b4423'); disc(r, 8, 5, 2, '#4c8a3a'); r(4, 10, 8, 1, shade(c, -.25)); r(3, 13, 1, 2, '#e8c040'); r(8, 13, 1, 2, '#e8c040'); r(12, 13, 1, 2, '#e8c040'); },
    scarf(r, c) { const d = shade(c, -.25); r(3, 2, 10, 2, c); r(2, 4, 2, 3, c); r(12, 4, 2, 3, c); r(3, 7, 10, 2, d); r(3, 2, 10, 1, shade(c, .25)); r(8, 8, 3, 6, c); r(11, 8, 2, 5, d); r(8, 10, 3, 1, d); r(11, 10, 2, 1, c); r(8, 14, 1, 1, c); r(10, 14, 1, 1, c); r(11, 13, 1, 1, d); },
    fist(r) { const c = '#e3b58c'; r(4, 5, 8, 7, c); r(3, 8, 1, 3, c); r(4, 5, 8, 1, shade(c, .3)); for (let x = 6; x < 12; x += 2) r(x, 6, 1, 3, shade(c, -.25)); r(5, 12, 6, 2, '#8a5a2b'); },
  };
  // the 24x24 icons (js/icons24.js) where there is one; otherwise the old 16-pixel drawing below
  function icon(spec) {
    if (typeof ICON24 !== 'undefined' && ICON24[spec[0]]) { const hx = v => typeof v === 'string' && v[0] === '#' ? v : undefined; return memo('n' + spec.join(), () => Icon24.draw(spec[0], hx(spec[1]), hx(spec[2]))); }
    return memo('i' + spec.join(), () => polish(mk(16, 16, r => (ICON[spec[0]] || ICON.coins)(r, spec[1], spec[2]))));
  }
  // Item icons are 16-pixel art, kept blocky: each pixel on the top or left edge is lit, each on the bottom or right edge
  // shaded, then a 1-pixel outline in a deep shade of the colour it touches (not plain black), and a faint drop shadow.
  function polish(src) {
    const W2 = 16, b = new Uint32Array(src.getContext('2d').getImageData(0, 0, W2, W2).data.buffer.slice(0));
    for (let i = 0; i < b.length; i++) if ((b[i] >>> 24) < 128) b[i] = 0; else b[i] |= 0xff000000;
    const Q = (x, y) => x < 0 || y < 0 || x >= W2 || y >= W2 ? 0 : b[y * W2 + x];
    // colour maths on 0xAABBGGRR words
    const mix = (c, t, k) => { const ch = s => { const v = (c >>> s) & 255; return Math.round(v + (t - v) * k) & 255; }; return (0xff000000 | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0; };
    const out = new Uint32Array(W2 * W2);
    for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
      const c = Q(x, y); if (!c) continue;
      const lit = !Q(x - 1, y) || !Q(x, y - 1), dark = !Q(x + 1, y) || !Q(x, y + 1);
      out[y * W2 + x] = lit && !dark ? mix(c, 255, .14) : dark && !lit ? mix(c, 0, .16) : c;
    }
    const line = new Uint32Array(out);
    for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
      if (out[y * W2 + x]) continue;
      const n = Q(x, y - 1) || Q(x - 1, y) || Q(x + 1, y) || Q(x, y + 1);
      if (n) line[y * W2 + x] = mix(mix(n, 0, .66), 0x28, .25);
    }
    const fin = new Uint32Array(line);
    for (let y = 1; y < W2; y++) for (let x = 1; x < W2; x++) if (!line[y * W2 + x] && line[(y - 1) * W2 + x - 1]) fin[y * W2 + x] = 0x50000000;
    const c = document.createElement('canvas'); c.width = c.height = W2;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(fin.buffer), W2, W2), 0, 0);
    return c;
  }
  const urls = {};
  function iconUrl(spec) { const k = spec.join(); return urls[k] || (urls[k] = icon(spec).toDataURL()); }

  // ---------- people ----------
  // dir: 0 down, 1 left, 2 right, 3 up.  frame: 0 stand, 1/2 walk
  // People are drawn from small hand-made pixel templates (head and body), with arms, legs and gear added on top.
  // Letters: H hair, L hair highlight, h hair shadow, S skin, s skin shadow, E eye, M mouth, T shirt, U shirt highlight, t shirt shadow, W belt, G buckle.
  const TPL = {
    front: [
      '................', '................', '.....HHHHHH.....', '....HLLHHHHH....', '...HHLHHHHHHh...', '...HHHHHHHHHh...',
      '...HSSHSSHSSh...', '...HSSSSSSSSh...', '...hSSESSESSh...', '....SSESSESs....', '....sSSSSSSs....', '.....sSMMSs.....',
      '......ssss......', '...UUUTssTTtt...', '....UUTTTTtt....', '....UTTTTTTt....', '....UTTTTTTt....', '....WWWGGWWW....'],
    qfront: [
      '................', '................', '.....HHHHHH.....', '....HLLHHHHH....', '...HHLHHHHHHH...', '...HHHHHHHHHH...',
      '...HHHHSSHSSH...', '...hHHSSSSSSS...', '...hHsSSESSES...', '....hsSSESSES...', '....hSSSSSSSs...', '.....sSSSMMs....',
      '.......ssss.....', '...UUUTTTsTtt...', '....UUTTTTtt....', '....UTTTTTTt....', '....UTTTTTTt....', '....WWWWGGWW....'],
    back: [
      '................', '................', '.....HHHHHH.....', '....HHLLHHHH....', '...HHHLLHHHHh...', '...HHHHHHHHHh...',
      '...HHHHHHHHHh...', '...HHHHHHHHHh...', '...hHHHHHHHHh...', '....HHHHHHHh....', '....hHHHHHHh....', '.....hhHHhh.....',
      '......ssss......', '...UUUTTTTtt....', '....UTTTTTTt....', '....UTTTTTTt....', '....UTTTTTTt....', '....WWWWWWWW....'],
    qback: [
      '................', '................', '.....HHHHHH.....', '....HHLLHHHH....', '...HHHLLHHHHH...', '...HHHHHHHHHH...',
      '...HHHHHHHHHH...', '...hHHHHHHHSS...', '...hHHHHHHHSs...', '....HHHHHHHSs...', '....hHHHHHHs....', '.....hhHHhs.....',
      '......ssss......', '...UUTTTTTTtt...', '....UTTTTTTt....', '....UTTTTTTt....', '....UTTTTTTt....', '....WWWWWWWW....'],
    side: [
      '................', '................', '......HHHHH.....', '.....HLLHHHH....', '....HHLHHHHHH...', '....HHHHHHHHH...',
      '....HHHHHHSSH...', '....hHHHSSSSS...', '....hHHSSSSES...', '....hHSSSSSESS..', '.....hsSSSSSSs..', '......sSSSMSs...',
      '.......ssss.....', '.....ttTTUU.....', '.....tTTTTU.....', '.....tTTTTU.....', '.....tTTTTU.....', '.....WWWWWW.....'],
  };
  // dir is one of 8 screen directions: 0 right, 1 down-right, 2 down, 3 down-left, 4 left, 5 up-left, 6 up, 7 up-right.
  const VIEW = ['side', 'qfront', 'front', 'qfront', 'side', 'qback', 'back', 'qback'], MIRROR = { 3: 1, 4: 0, 5: 7 };
  function human(L, dir, frame) {
    const key = 'h' + JSON.stringify(L) + dir + frame;
    if (MIRROR[dir] !== undefined) return memo(key, () => { const b = human(L, MIRROR[dir], frame); return mk(16, 25, (r, g) => { g.translate(16, 0); g.scale(-1, 1); g.drawImage(b, 0, 0); }); });
    const view = VIEW[dir];
    return memo(key, () => outline(mk(16, 25, r => {
      const sk = L.skin, sh = L.shirt, pa = L.pants, paD = shade(pa, -.25), bo = L.boots || '#4a3020', boD = shade(bo, -.35);
      const PAL = { H: L.hair, L: shade(L.hair, .28), h: shade(L.hair, -.25), S: sk, s: shade(sk, -.18), E: '#20161a', M: shade(sk, -.35),
        T: sh, U: shade(sh, .2), t: shade(sh, -.25), W: L.belt || '#4a3020', G: '#e8b923' };
      const tpl = rows => rows.forEach((row, y) => { for (let x = 0; x < 16; x++) { const c = PAL[row[x]]; if (c) r(x, y, 1, 1, c); } });
      const w1 = frame === 1, w2 = frame === 2;
      if (view !== 'side') {
        const back = view === 'back' || view === 'qback', q = view === 'qfront' || view === 'qback' ? 1 : 0;
        const lu = w1 ? 1 : 0, ru = w2 ? 1 : 0, la = w1 ? 1 : w2 ? -1 : 0, ra = -la;
        if (back && L.shield) { r(2, 13, 5, 6, L.shield); r(2, 13, 5, 1, shade(L.shield, .3)); }
        // legs: a stepping leg lifts one pixel; three-quarter views point the boots to the right
        r(4, 18, 4, 4 - lu, pa); r(8, 18, 4, 4 - ru, pa); r(7, 18, 1, 4 - lu, paD); r(8, 18, 1, 4 - ru, paD); r(11, 18, 1, 4 - ru, paD);
        r(4 + q, 22 - lu, 4, 1, bo); r(8 + q, 22 - ru, 4, 1, bo); r(4 + q, 23 - lu, 4, 1, boD); r(8 + q, 23 - ru, 4, 1, boD); r(4 + q, 22 - lu, 1, 1, shade(bo, .2));
        tpl(TPL[view]);
        if (L.ribs && !back) { r(5, 14, 6, 1, '#2a2622'); r(5, 16, 6, 1, '#2a2622'); r(7 + q, 13, 2, 4, '#cfcbbf'); }
        if (L.cape) { if (back) { r(3, 13, 10, 9, L.cape); r(3, 13, 10, 1, shade(L.cape, .25)); r(5, 15, 1, 6, shade(L.cape, -.2)); r(10, 15, 1, 6, shade(L.cape, -.2)); } else { r(3, 13, 1, 8, L.cape); r(12, 13, 1, 8, L.cape); } }
        // arms hang at the sides and swing against the legs
        r(2, 13 + la, 2, 5, shade(sh, .1)); r(2, 13 + la, 1, 5, shade(sh, .25)); r(2, 18 + la, 2, 1, sk);
        r(12, 13 + ra, 2, 5, shade(sh, -.2)); r(13, 13 + ra, 1, 5, shade(sh, -.35)); r(12, 18 + ra, 2, 1, shade(sk, -.15));
        if (!back) {
          if (L.ears) { r(2, 7, 2, 2, sk); r(1, 6, 1, 1, sk); if (!q) { r(12, 7, 2, 2, sk); r(14, 6, 1, 1, sk); } }
          if (L.beard) { const b = L.beard, x = 4 + q; r(x, 10, 8, 2, b); r(x + 1, 12, 6, 1, b); r(x + 2, 13, 4, 1, b); r(x + 3 + q, 11, 2, 1, shade(b, -.3)); r(x + 1, 10, 1, 1, shade(b, .2)); }
          if (L.mask) { const x = 4 + q; r(x, 10, 8, 2, '#2a2a33'); r(x + 1, 12, 6, 1, '#2a2a33'); r(x, 10, 8, 1, '#3a3a48'); }
        } else if (L.ears) { r(2, 7, 2, 2, sk); if (!q) r(12, 7, 2, 2, sk); else r(13, 7, 1, 2, sk); }
        if (L.helm) {
          const m = L.helm, d = shade(m, -.3);
          r(4, 1, 8, 1, m); r(3, 2, 10, 10, m); r(4, 12, 8, 1, d); r(5, 2, 3, 1, shade(m, .5)); r(4, 3, 1, 7, shade(m, .3)); r(12, 3, 1, 8, d); r(7, 1, 2, 1, shade(m, .2));
          if (!back) { r(5 + q * 2, 8, 6 - q, 1, '#15121a'); r(7 + q * 2, 8, 2, 3, '#15121a'); r(4, 7, 8, 1, d); } else r(3, 9, 10, 1, d);
        }
        if (L.crown) { const c = '#e8b923'; r(4, 1, 8, 2, c); r(4, 0, 1, 1, c); r(7, 0, 2, 1, c); r(11, 0, 1, 1, c); if (!back) r(7 + q, 1, 2, 1, '#7fd8ea'); r(4, 2, 8, 1, '#b8860b'); }
        if (L.weapon && !back) { const y = 7 + ra, c = L.weapon; r(13, y, 1, 10, c); r(14, y + 1, 1, 8, shade(c, -.3)); r(13, y, 1, 2, shade(c, .5)); r(12, y + 10, 3, 1, '#c9a23a'); r(13, y + 11, 1, 1, '#6b4423'); }
        if (L.weapon && back) r(2, 8 + la, 1, 10, L.weapon);
        if (L.shield && !back) { const y = 13 + la, c = L.shield; r(0, y, 5, 6, c); r(1, y + 6, 3, 1, c); r(0, y, 5, 1, shade(c, .35)); r(4, y + 1, 1, 5, shade(c, -.3)); r(2, y + 2, 1, 2, shade(c, .55)); }
      } else {
        // facing right; the left-facing sprite is this one mirrored
        const f = w1 ? 1 : w2 ? -1 : 0;
        if (L.shield) { r(3, 13, 4, 6, shade(L.shield, -.2)); r(3, 13, 4, 1, L.shield); }
        if (L.cape) { r(4, 13, 3, 9, L.cape); r(4, 21, 3, 1, shade(L.cape, -.3)); }
        r(6 - f, 18, 4, 4, paD); r(6 - f, 22, 4, 1, boD); r(6 - f, 23, 5, 1, shade(bo, -.5));
        r(7 + f, 18, 3, 4, pa); r(7 + f, 18, 1, 4, shade(pa, .12)); r(7 + f, 22, 4, 1, bo); r(7 + f, 23, 4, 1, boD);
        tpl(TPL.side);
        if (L.ribs) { r(7, 14, 3, 1, '#2a2622'); r(7, 16, 3, 1, '#2a2622'); }
        if (L.ears) { r(5, 7, 2, 3, PAL.S); r(4, 6, 1, 2, PAL.S); }
        if (L.beard) { const b = L.beard; r(8, 10, 5, 2, b); r(9, 12, 3, 1, b); r(10, 13, 1, 1, b); }
        if (L.mask) { r(8, 10, 6, 2, '#2a2a33'); r(9, 12, 3, 1, '#2a2a33'); }
        if (L.helm) { const m = L.helm, d = shade(m, -.3); r(5, 1, 7, 1, m); r(4, 2, 9, 10, m); r(12, 6, 2, 4, m); r(5, 12, 7, 1, d); r(6, 2, 3, 1, shade(m, .5)); r(4, 3, 1, 8, d); r(9, 8, 5, 1, '#15121a'); r(8, 7, 6, 1, d); }
        if (L.crown) { const c = '#e8b923'; r(5, 1, 7, 2, c); r(5, 0, 1, 1, c); r(8, 0, 1, 1, c); r(11, 0, 1, 1, c); r(5, 2, 7, 1, '#b8860b'); }
        // the near arm swings, holding the weapon low and pointing forward
        r(7 + f, 13, 2, 5, shade(sh, -.12)); r(7 + f, 13, 1, 5, shade(sh, .12)); r(7 + f, 18, 2, 1, sk);
        if (L.weapon) { const x = 9 + f, c = L.weapon; r(x - 1, 18, 1, 1, '#6b4423'); r(x, 17, 1, 3, '#c9a23a'); for (let i = 0; i < 6; i++) r(x + 1 + i, 17 - i, 1, 1, i ? c : shade(c, -.2)); r(x + 6, 11, 1, 1, shade(c, .5)); }
      }
    })));
  }
  const LOOKS = {
    goblin: { skin: '#6aa84f', hair: '#5c9645', shirt: '#7a5a3a', pants: '#5a4630', ears: true, weapon: '#8b8f99' },
    runewright: { skin: '#c98a5a', hair: '#e8e4d8', beard: '#e8e4d8', shirt: '#6a6a8a', pants: '#4a4a5a', belt: '#7fa8ff', cape: '#4a5a8a' },
    huntsman: { skin: '#d9a57a', hair: '#6b4423', beard: '#6b4423', shirt: '#5a6a3a', pants: '#5a4630', belt: '#8a5a2b', boots: '#4a3020', cape: '#7a5a3a' },
    slayer: { skin: '#b9825a', hair: '#1a1a20', helm: '#4a4a55', shirt: '#2a2a33', pants: '#3a2a2a', belt: '#a83c3c', weapon: '#cfd5dd', cape: '#6a1a1a', bust: true },
    harbourmaster: { skin: '#a8724e', hair: '#2a2018', shirt: '#2f4a6a', pants: '#3a3a42', belt: '#c9a23a', boots: '#2a2018', hat: '#1f2f4a', hatKind: 'cap', bust: true },
    shipwright: { skin: '#c98f66', hair: '#d8d0c0', beard: '#d8d0c0', shirt: '#3a5a8a', pants: '#4a4038', belt: '#2a2018', boots: '#2a2018' },
    antiquarian: { skin: '#e3b58c', hair: '#8a5a3a', shirt: '#a8834a', pants: '#5a4a3a', belt: '#6b4423', boots: '#5a4024', hat: '#a8834a', hatKind: 'brim', bust: true },
    stockwoman: { skin: '#e8b890', hair: '#d8b060', shirt: '#7a9a5a', pants: '#e8e0d0', belt: '#8a5a2b', boots: '#4a3020', apron: '#e8e0c8', hat: '#c0392b', hatKind: 'scarf', skirt: '#7a5a3a', bust: true },
    brewer: { skin: '#f0c8a0', hair: '#c0392b', beard: '#c0392b', shirt: '#e8e0c8', pants: '#5a4630', belt: '#8a5a2b' },
    glassblower: { skin: '#e8b890', hair: '#c05a3a', shirt: '#8a4a3a', pants: '#4a3a2a', belt: '#2a2018', boots: '#3a2a1a', apron: '#6a5a4a', bust: true },
    mason: { skin: '#c98f66', hair: '#8a8690', beard: '#8a8690', shirt: '#a09ca8', pants: '#5a5560', belt: '#3a3a44', boots: '#3a3a44' },
    weaver: { skin: '#f0c8a0', hair: '#b8b0a8', shirt: '#3a6a9a', pants: '#e8e0d0', belt: '#e8e0d0', boots: '#5a4024', hat: '#a84a3a', hatKind: 'scarf', skirt: '#a84a3a', bust: true },
    gemcutter: { skin: '#e3b58c', hair: '#2a2018', shirt: '#5a3a7a', pants: '#3a2a4a', belt: '#c9a23a', boots: '#2a2018' },
    tinker: { skin: '#d9a57a', hair: '#e8e0c8', beard: '#e8e0c8', shirt: '#7a5a3a', pants: '#4a4038', belt: '#c9a23a', boots: '#3a2a1a', hat: '#5a5560', hatKind: 'cap' },
    scribe: { skin: '#f0d0b0', hair: '#5a4a3a', shirt: '#4a3a6a', pants: '#2a2a3a', belt: '#1a1a2a', boots: '#2a2018', cape: '#3a2a5a' },
    chandler: { skin: '#e8b890', hair: '#e8c060', shirt: '#e8d8a8', pants: '#e8d8c0', belt: '#6b4423', boots: '#4a3020', skirt: '#8a5a2b', bust: true },
    diver: { skin: '#b9825a', hair: '#1a1a20', shirt: '#2a7a8a', pants: '#1a4a5a', belt: '#e8e0d0', boots: '#1a3a4a', bust: true },
    caver: { skin: '#d9a57a', hair: '#6b4423', beard: '#6b4423', shirt: '#8a6a3a', pants: '#5a4630', belt: '#2a2018', boots: '#3a2a1a', helm: '#c9a23a' },
    mycologist: { skin: '#c8b890', hair: '#5a6a3a', shirt: '#6a5a3a', pants: '#4a5a2a', belt: '#8a5a2b', boots: '#4a3020', hat: '#a8402a', scale: .95, hatKind: 'toadstool' },
    stargazer: { skin: '#e3b58c', hair: '#e8e4d8', beard: '#e8e4d8', shirt: '#2a3a6a', pants: '#1a2a4a', belt: '#c9a23a', boots: '#1a1a2a', hat: '#2a3a6a', cape: '#1a2a5a' },
    bard: { skin: '#f0c8a0', hair: '#a8402a', shirt: '#c9a23a', pants: '#3a6a3a', belt: '#8a4a2a', boots: '#5a3a1a', hat: '#3a6a3a', cape: '#8a2a3a', hatKind: 'cap', bust: true, feather: '#e8e0d0' },
    warden: { skin: '#e8d8c8', hair: '#d8d8e0', shirt: '#6a6a7a', pants: '#4a4a5a', belt: '#b8a0e8', boots: '#3a3a44', cape: '#5a5a6a' },
    factor: { skin: '#c98f66', hair: '#3a2a1a', shirt: '#e8e0d0', pants: '#3a3a44', belt: '#5a3a1e', boots: '#2a2018', cape: '#3f6a8a', vest: '#3a3a44' },
    beastkeeper: { skin: '#b9825a', hair: '#2a2018', shirt: '#6a7a3a', pants: '#4a3a2a', belt: '#8a5a2b', boots: '#4a3020', cape: '#5a4a2a', bust: true },
    builder: { skin: '#e3b58c', hair: '#a8733a', shirt: '#c87a3a', pants: '#4a4a6a', belt: '#6b4423', boots: '#5a4024' },
    mage: { skin: '#e3b58c', hair: '#c8c8d0', shirt: '#3a3a8a', pants: '#2e2e6a', belt: '#e8b923', cape: '#5a3a8a', bust: true },
    runner: { skin: '#c98a5a', hair: '#2a1a10', shirt: '#c8a03a', pants: '#3a3a3a', belt: '#8a5a2b', boots: '#6b4423', bust: true },
    apothecary: { skin: '#e3b58c', hair: '#5a3a5a', shirt: '#5a8a6a', pants: '#4a4a3a', belt: '#a8733a', cape: '#3f6a4a', skirt: '#4a4a3a', bust: true },
    gardener: { skin: '#d9a57a', hair: '#c88a3a', shirt: '#8a7a4a', pants: '#d8d0c0', belt: '#6b4423', boots: '#5a4024', hat: '#d8b860', hatKind: 'brim', skirt: '#5a6a3a', bust: true },
    forager: { skin: '#d9a57a', hair: '#a85a2a', shirt: '#5a7a3a', pants: '#5a4630', belt: '#8a5a2b', cape: '#4a6a3a', bust: true },
    gemtrader: { skin: '#c98f66', hair: '#2a2018', shirt: '#7a3a8a', pants: '#3a3048', belt: '#e8b923' },
    stall1: { skin: '#e8bf98', hair: '#a8502a', shirt: '#3f7a5a', pants: '#e8e0d0', belt: '#e8e0c8', hat: '#e8d8a8', hatKind: 'scarf', skirt: '#7a4a2a', bust: true },
    stall2: { skin: '#b9825a', hair: '#1e1812', shirt: '#3f6aa8', pants: '#3a3a48', belt: '#c9a23a', hat: '#3a3a48', hatKind: 'cap', vest: '#2a2a3a' },
    stall3: { skin: '#f0c8a0', hair: '#d8d0c0', beard: '#e0d8c8', shirt: '#b8433a', pants: '#4a3a2a', belt: '#f1ede4', hat: '#d8b860', hatKind: 'brim' },
    goblin_brute: { skin: '#4f8a3a', hair: '#3f7a30', shirt: '#5a4630', pants: '#3a3028', ears: true, weapon: '#6b4423', helm: '#7a6a5a', scale: 1.6 },
    goblin_shaman: { skin: '#7ab85f', hair: '#e8e4d8', shirt: '#5a3a6a', pants: '#3a2a48', ears: true, cape: '#3f6a3a', beard: '#d8d4c8', belt: '#e8b923', scale: 1.25 },
    goblin_chief: { skin: '#5f9a45', hair: '#4a7a35', shirt: '#8a2a2a', pants: '#3a3028', ears: true, crown: true, cape: '#c8382e', weapon: '#cfd5dd', shield: '#8a5a2b', belt: '#e8b923', scale: 1.55 },
    bandit: { skin: '#d9a57a', hair: '#2a2a33', shirt: '#3a3a48', pants: '#2e2e38', mask: true, weapon: '#cfd5dd' },
    skeleton: { skin: '#e8e4d8', hair: '#e8e4d8', shirt: '#d8d4c8', pants: '#cfcbbf', boots: '#bfbbb0', ribs: true, weapon: '#8b8f99' },
    king: { skin: '#e8e4d8', hair: '#e8e4d8', shirt: '#5a3384', pants: '#3d2260', boots: '#2a1840', ribs: true, crown: true, cape: '#8a2a3a', weapon: '#7fd8ea' },
    elder: { skin: '#e3b58c', hair: '#dcdcdc', shirt: '#6a3fa0', pants: '#40305a', belt: '#c9a23a', bust: true },
    banker: { skin: '#d9a57a', hair: '#3a2a1a', shirt: '#2f5d8a', pants: '#2a2a33', vest: '#1f2f4a' },
    shopkeeper: { skin: '#e3b58c', hair: '#8a4a2a', shirt: '#3f8a55', pants: '#5a4630', vest: '#5a3a20' },
    smith: { skin: '#c98f66', hair: '#c0392b', shirt: '#6b4a30', pants: '#3a3028', belt: '#2a2018', bust: true },
    cook: { skin: '#e3b58c', hair: '#f4f1e8', shirt: '#f4f1e8', pants: '#8a8a94', hat: '#f4f1e8', hatKind: 'chef', apron: '#e8e4d8' },
    tanner: { skin: '#b9825a', hair: '#2a2018', shirt: '#a8703c', pants: '#5a4630', vest: '#6b4423' },
    fisher: { skin: '#d9a57a', hair: '#b8b8b8', beard: '#c8c8c8', shirt: '#c9a23a', pants: '#3a5a7a', boots: '#2a3a4a', hat: '#c9a23a', hatKind: 'brim' },
    captain: { skin: '#d9a57a', hair: '#8b8f99', helm: '#8b8f99', shirt: '#a83c3c', pants: '#4a4a55', weapon: '#cfd5dd' },
    villager: { skin: '#e3b58c', hair: '#5a3a20', shirt: '#9a6a3a', pants: '#4a4a3a', vest: '#5a4630' },
    villager2: { skin: '#c98f66', hair: '#2a2018', shirt: '#6a8a5a', pants: '#3a3a48' },
    villager3: { skin: '#f0c8a0', hair: '#c9a23a', shirt: '#b85a5a', pants: '#e8e0d0', skirt: '#4a5a7a', bust: true },
    villager4: { skin: '#b9825a', hair: '#8a8a8a', beard: '#9a9a9a', shirt: '#6a5a8a', pants: '#3a3028' },
    farmer: { skin: '#d9a57a', hair: '#8a4a2a', beard: '#8a4a2a', shirt: '#c9b98a', pants: '#3a5a7a', boots: '#4a3020', hat: '#d8b860', hatKind: 'brim' },
    farmer2: { skin: '#e3b58c', hair: '#3a2a1a', shirt: '#a8503e', pants: '#5a4630', boots: '#4a3020', hat: '#8a5a3a', hatKind: 'cap', vest: '#5a4630' },
    guide: { skin: '#e3b58c', hair: '#c9a23a', shirt: '#2f7a6a', pants: '#3a3028', belt: '#e8b923', cape: '#2f5a8a', bust: true },
    forester: { skin: '#c98f66', hair: '#5a3a20', beard: '#5a3a20', shirt: '#3f6a35', pants: '#4a3a28', boots: '#3a2818' },
    firekeeper: { skin: '#d9a57a', hair: '#c0392b', shirt: '#a8463a', pants: '#3a3028', belt: '#e8a020', bust: true },
    bowyer: { skin: '#e3b58c', hair: '#3a2a1a', shirt: '#7a6a3a', pants: '#4a5a3a', belt: '#6b4423' },
    joiner: { skin: '#c98a5e', hair: '#8a5a2b', beard: '#8a5a2b', shirt: '#b8a070', pants: '#5a4630', belt: '#6b4423', boots: '#4a3020', apron: '#9a7a4a' },
    instructor: { skin: '#b9825a', hair: '#2a2018', helm: '#b87a3d', shirt: '#b87a3d', pants: '#5a4630', weapon: '#cfd5dd', shield: '#8a5a2b' },
    archer: { skin: '#e3b58c', hair: '#6b4423', shirt: '#4a6a3a', pants: '#5a4630', cape: '#3a5a2a', bow: '#a06a34', bust: true },
    miner: { skin: '#d9a57a', hair: '#8a8a8a', beard: '#9a9a9a', helm: '#c9a23a', shirt: '#6a5a4a', pants: '#3a3a48' },
    priest: { skin: '#e3b58c', hair: '#dcdcdc', shirt: '#e8e4d8', pants: '#c9c1a8', belt: '#8ab4f0', skirt: '#e8e4d8' },
    thief: { skin: '#d9a57a', hair: '#2a2a33', shirt: '#4a3a5a', pants: '#2e2e38', cape: '#2a2a33' },
    guard: { skin: '#e3b58c', hair: '#5a3a20', helm: '#8b8f99', shirt: '#8b8f99', pants: '#3f6fb5', weapon: '#cfd5dd', shield: '#3f6fb5' },
  };
  // ---------- animals (drawn facing right) ----------
  const ANIMAL = {
    chicken: [12, 12, r => { disc(r, 5, 7, 3, '#f2efe6'); r(7, 2, 3, 4, '#f2efe6'); r(8, 1, 2, 1, '#d33b3b'); r(10, 3, 1, 1, '#e8a020'); r(8, 3, 1, 1, '#111'); r(1, 4, 2, 3, '#ddd8cc'); r(4, 10, 1, 2, '#e8a020'); r(6, 10, 1, 2, '#e8a020'); r(3, 8, 4, 1, '#ddd8cc'); }],
    rat: [14, 9, r => { r(3, 3, 8, 4, '#7a6a5a'); r(4, 2, 6, 1, '#7a6a5a'); r(10, 3, 3, 3, '#857565'); r(13, 5, 1, 1, '#e99aa8'); r(10, 1, 2, 2, '#a08f7e'); r(11, 4, 1, 1, '#111'); r(0, 5, 3, 1, '#d9a0a0'); r(4, 7, 1, 2, '#5a4d40'); r(9, 7, 1, 2, '#5a4d40'); r(4, 3, 5, 1, '#8b7b6a'); }],
    cow: [20, 14, r => { r(3, 3, 12, 7, '#efeae0'); r(5, 3, 4, 3, '#2e2a28'); r(10, 6, 3, 3, '#2e2a28'); r(14, 2, 5, 5, '#efeae0'); r(17, 5, 3, 2, '#e7b0a8'); r(16, 3, 1, 1, '#111'); r(15, 1, 1, 1, '#c9c1a8'); r(18, 1, 1, 1, '#c9c1a8'); r(14, 1, 1, 2, '#2e2a28'); r(4, 10, 2, 4, '#d9d2c4'); r(12, 10, 2, 4, '#d9d2c4'); r(7, 10, 2, 3, '#c9c2b4'); r(9, 10, 2, 1, '#e7b0a8'); r(2, 4, 1, 5, '#2e2a28'); r(4, 13, 2, 1, '#3a3530'); r(12, 13, 2, 1, '#3a3530'); }],
    wolf: [18, 12, r => { r(3, 4, 10, 4, '#7d8088'); r(3, 4, 10, 1, '#9498a0'); r(12, 2, 4, 4, '#8a8d96'); r(16, 4, 2, 2, '#6a6d75'); r(17, 4, 1, 1, '#111'); r(12, 0, 1, 2, '#55585f'); r(14, 0, 1, 2, '#55585f'); r(14, 3, 1, 1, '#ffd23a'); r(0, 3, 3, 2, '#6a6d75'); r(4, 8, 2, 4, '#62656c'); r(10, 8, 2, 4, '#62656c'); r(7, 8, 1, 3, '#55585f'); r(12, 6, 2, 2, '#b8bbc2'); }],
    spider: [16, 12, r => { const c = '#2c2433'; disc(r, 8, 8, 3, c); disc(r, 8, 4, 2, '#3a3044'); [[2, 3, 3], [1, 5, 4], [1, 7, 4], [2, 9, 3]].forEach(([x, y, w]) => { r(x, y, w, 1, c); r(16 - x - w, y, w, 1, c); r(x, y + 1, 1, 1, c); r(15 - x, y + 1, 1, 1, c); }); r(7, 3, 1, 1, '#e33'); r(9, 3, 1, 1, '#e33'); r(8, 7, 1, 3, '#a33'); }],
    golem: [18, 22, r => { r(4, 16, 4, 6, '#6f6a74'); r(10, 16, 4, 6, '#6f6a74'); r(3, 6, 12, 10, '#807a86'); r(3, 6, 12, 1, '#9a94a0'); r(0, 7, 3, 9, '#6f6a74'); r(15, 7, 3, 9, '#6f6a74'); r(6, 1, 6, 5, '#8f8996'); r(7, 3, 1, 1, '#7fd8ea'); r(10, 3, 1, 1, '#7fd8ea'); r(6, 9, 1, 3, '#55505a'); r(10, 11, 3, 1, '#55505a'); r(12, 7, 2, 2, '#7fd8ea'); r(4, 13, 2, 2, '#7fd8ea'); r(0, 15, 3, 1, '#55505a'); r(15, 15, 3, 1, '#55505a'); }],
  };
  function animal(type, flip) {
    return memo('a' + type + flip, () => {
      const [w, h, fn] = ANIMAL[type], base = memo('ab' + type, () => outline(mk(w, h, fn)));
      if (!flip) return base;
      return mk(w, h, (r, g) => { g.translate(w, 0); g.scale(-1, 1); g.drawImage(base, 0, 0); });
    });
  }
  function mob(type, dir, frame) { return ANIMAL[type] ? animal(type, dir >= 3 && dir <= 5) : human(LOOKS[type], dir, frame); }

  return { TW, TH, iso, edge, wallBlock, fence, terrain, fringe, decal, roof, chimney, sign, obj, icon, iconUrl, human, mob, shade, rng, LOOKS, isAnimal: t => !!ANIMAL[t] };
})();
