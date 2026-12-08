// Emberhollow - the 3D view. Everything is built in code from simple shapes, shown by a raised,
// isometric-style camera. The scene can be drawn at a low resolution and scaled up for a chunky pixel look.
import * as THREE from '../lib/three.module.js';

// Surface detail for everything lit: a fine speckle of lighter and darker cells (16 to a tile, like the pixels of
// the textures) and a faint checker dither, so no face is one flat colour. Added to three's own shader pieces, so it
// reaches every material at once.
THREE.ShaderChunk.common += '\nvarying vec3 vDetP;\nfloat ehHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\n';
THREE.ShaderChunk.begin_vertex += '\nvDetP = position;';
THREE.ShaderChunk.color_fragment += '\n{ vec3 q = floor(vDetP * 16.0 + .001); float n = ehHash(q) - .5, n2 = ehHash(floor(vDetP * 4.0 + .001)) - .5; float d = mod(q.x + q.y + q.z, 2.0) - .5; diffuseColor.rgb *= 1.0 + n * .11 + n2 * .06 + d * .03; }';

const Render = (() => {
  const T = World.T, V3 = THREE.Vector3; const _rv = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
  const cv = $('#world'), fxc = $('#fx'), fx2 = fxc.getContext('2d'), mm = $('#minimap'), mctx = mm.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, stencil: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const SEA = new THREE.Color('#2a5a8e'), CAVE_BG = new THREE.Color('#06040a');
  scene.background = SEA.clone();
  const ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300), pcam = new THREE.PerspectiveCamera(68, 1, .05, 220);
  let cam = ocam;
  // the view: 'iso' (raised above, classic tick-by-tick fights), 'third' (over your shoulder) or 'first' (through your
  // own eyes); the two close views fight in real time (action combat)
  // this (the phone and web) game is played from above only, tap to move, with the camera free to turn: the close
  // views and action fights belong to the PC game (Emberhollow PC, in Godot). Their code stays but can't be reached
  const VIEWS = ['iso'];
  let view = VIEWS.includes(localStorage.getItem('emberhollow-view')) ? localStorage.getItem('emberhollow-view') : 'iso';
  let camDist = 4, camPitch = -.2, tpDist = +localStorage.getItem('emberhollow-tpdist') || 4.2, rawStick = null;
  const closeSky = new THREE.Color();
  // a light haze toward the top of the view gives the world some depth
  const fog = new THREE.Fog(0x2a5a8e, 56, 92);
  const hemi = new THREE.HemisphereLight(0xdcebff, 0x5c4a30, 1.5);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 });
  scene.add(hemi, sun, sun.target);

  // ---------- small helpers ----------
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(.5, .5, 1, 7), CYL12 = new THREE.CylinderGeometry(.5, .5, 1, 12);
  const ICO = new THREE.IcosahedronGeometry(.5, 0), CONE = new THREE.ConeGeometry(.5, 1, 6), DODE = new THREE.DodecahedronGeometry(.5, 0);
  const _q = new THREE.Quaternion(), _e = new THREE.Euler();
  function M(x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) { return new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz)); }
  const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0);
  // a beam from point a to point b (w wide, h deep), kept level across: planks, ropes, walls at a slant
  function MB(a, b, w, h) {
    const f = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = f.length() || 1; f.divideScalar(L);
    const sd = new V3(-f.z, 0, f.x); if (sd.lengthSq() < 1e-6) sd.set(1, 0, 0); sd.normalize();
    const up = new V3().crossVectors(f, sd);
    return new THREE.Matrix4().makeBasis(sd, up, f).scale(new V3(w, h, L)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }
  // a rope from a to b that hangs down in the middle (sag), laid as a few short beams; floor keeps it from sinking below
  function sagRope(D, col, a, b, sag, n = 6, t = .035, floor = -99) {
    let p = a;
    for (let i = 1; i <= n; i++) { const k = i / n, q = [a[0] + (b[0] - a[0]) * k, Math.max(floor, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k)), a[2] + (b[2] - a[2]) * k];
      D.add(BOX, col, MB(p, q, t, t)); p = q; }
  }
  // Collects many coloured shapes into one mesh, so the GPU draws them in one go.
  class Builder {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
    add(geo, color, m) {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m), c = new THREE.Color(color);
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv && g.attributes.uv.array;
      for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) this.c.push(c.r, c.g, c.b);
      if (uv) for (let i = 0; i < uv.length; i++) this.u.push(uv[i]);
      return this;
    }
    box(color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.add(BOX, color, M(x, y, z, w, h, d, ry, rx, rz)); }
    // Two faces lying in the same plane flicker against each other (z-fighting): a band painted on a crate, a cap on a log,
    // a trim flush with the thing it trims. Find faces that share a plane and overlap but differ in colour, and lift the later one
    // (the trim, which is always added after what it sits on) a hair off the surface along its normal.
    dezfight() {
      const p = this.p, c = this.c, nt = p.length / 9, cells = new Map(), lift = new Float32Array(nt), info = new Float32Array(nt * 4);
      for (let t = 0; t < nt; t++) {
        const o = t * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) { info[t * 4 + 3] = NaN; continue; }
        nx /= L; ny /= L; nz /= L; const d = nx * p[o] + ny * p[o + 1] + nz * p[o + 2];
        info[t * 4] = nx; info[t * 4 + 1] = ny; info[t * 4 + 2] = nz; info[t * 4 + 3] = d;
        const k = Math.round(nx * 40) + ',' + Math.round(ny * 40) + ',' + Math.round(nz * 40) + ',' + Math.round(d * 200) + ',' + Math.floor((p[o] + p[o + 3] + p[o + 6]) / 3) + ',' + Math.floor((p[o + 2] + p[o + 5] + p[o + 8]) / 3);
        let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(t);
      }
      const P2 = (t, ux, uy, uz, wx, wy, wz) => { const o = t * 9, r = []; for (let i = 0; i < 3; i++) { const q = o + i * 3; r.push([p[q] * ux + p[q + 1] * uy + p[q + 2] * uz, p[q] * wx + p[q + 1] * wy + p[q + 2] * wz]); } return r; };
      const sgn = (a, b, q) => (a[0] - q[0]) * (b[1] - q[1]) - (b[0] - q[0]) * (a[1] - q[1]);
      const inTri = (q, A) => { const d1 = sgn(q, A[0], A[1]), d2 = sgn(q, A[1], A[2]), d3 = sgn(q, A[2], A[0]); return !((d1 < -1e-7 || d2 < -1e-7 || d3 < -1e-7) && (d1 > 1e-7 || d2 > 1e-7 || d3 > 1e-7)); };
      const probe = (A) => { const cx = (A[0][0] + A[1][0] + A[2][0]) / 3, cy = (A[0][1] + A[1][1] + A[2][1]) / 3; return [[cx, cy], ...A.map(v => [cx + (v[0] - cx) * .85, cy + (v[1] - cy) * .85])]; };
      for (const [k, list] of cells) {
        const ks = k.split(','), near = [list]; for (const dd of [-1, 1]) { const l2 = cells.get(ks[0] + ',' + ks[1] + ',' + ks[2] + ',' + (+ks[3] + dd) + ',' + ks[4] + ',' + ks[5]); if (l2) near.push(l2); }
        for (const t of list) {
          const nx = info[t * 4], ny = info[t * 4 + 1], nz = info[t * 4 + 2], d = info[t * 4 + 3]; let rank = 0, A = null, U, Wv;
          for (const l2 of near) for (const s of l2) {
            if (s >= t || Math.abs(info[s * 4 + 3] - d) > .0015 || nx * info[s * 4] + ny * info[s * 4 + 1] + nz * info[s * 4 + 2] < .9995) continue;
            if (c[t * 9] === c[s * 9] && c[t * 9 + 1] === c[s * 9 + 1] && c[t * 9 + 2] === c[s * 9 + 2]) continue;
            if (!A) { const ax = Math.abs(nx) > .9 ? [0, 0, 1] : [1, 0, 0]; let ux = ny * ax[2] - nz * ax[1], uy = nz * ax[0] - nx * ax[2], uz = nx * ax[1] - ny * ax[0]; const l = Math.hypot(ux, uy, uz); U = [ux / l, uy / l, uz / l]; Wv = [ny * U[2] - nz * U[1], nz * U[0] - nx * U[2], nx * U[1] - ny * U[0]]; A = P2(t, ...U, ...Wv); }
            const Bt = P2(s, ...U, ...Wv);
            if (probe(A).some(q => inTri(q, Bt)) || probe(Bt).some(q => inTri(q, A))) rank = Math.max(rank, 1 + lift[s] / .004);
          }
          if (rank) { lift[t] = rank * .004; const o = t * 9; for (let i = 0; i < 3; i++) { p[o + i * 3] += nx * lift[t]; p[o + i * 3 + 1] += ny * lift[t]; p[o + i * 3 + 2] += nz * lift[t]; } }
        }
      }
      return this;
    }
    geometry() {
      if (!this.noFix) this.dezfight();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      if (this.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      return g;
    }
    mesh(mat) { const m = new THREE.Mesh(this.geometry(), mat || VC()); m.castShadow = true; m.receiveShadow = true; return m; }
    // the same, cut into square chunks of the map (size tiles across), one mesh each: the camera and every shadow
    // (above all the lamps', each drawn six times) then only draw the chunks they can see instead of the whole island
    chunks(mat, size) {
      if (!this.noFix) this.dezfight();
      const p = this.p, n = this.n, c = this.c, u = this.u, hasU = u.length === p.length / 3 * 2, parts = new Map(), g = new THREE.Group();
      for (let t = 0, nt = p.length / 9; t < nt; t++) {
        const o = t * 9, k = Math.floor((p[o] + p[o + 3] + p[o + 6]) / 3 / size) + ',' + Math.floor((p[o + 2] + p[o + 5] + p[o + 8]) / 3 / size);
        let b = parts.get(k); if (!b) { parts.set(k, b = new Builder()); b.noFix = true; }
        for (let i = 0; i < 9; i++) { b.p.push(p[o + i]); b.n.push(n[o + i]); b.c.push(c[o + i]); }
        if (hasU) for (let i = 0; i < 6; i++) b.u.push(u[t * 6 + i]);
      }
      for (const b of parts.values()) g.add(b.mesh(mat));
      return g;
    }
  }
  const VC = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  // a roof material that hides whatever of it reaches inside another part of the same house, below that part's roof:
  // where two roofs meet at an angle, each stops at the other, so from inside you see no roof running through the room
  // (from outside those bits were hidden under the other roof anyway). U holds each part's footprint and roof shape.
  function clipMat(m, U) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uFoot = U.uFoot; sh.uniforms.uRf = U.uRf;
      sh.vertexShader = 'attribute float aPart;\nvarying float vPart;\nvarying vec3 vLP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = aPart; vLP = position;');
      sh.fragmentShader = 'uniform vec4 uFoot[8];\nuniform vec4 uRf[8];\nvarying float vPart;\nvarying vec3 vLP;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for (int i = 0; i < 8; i++) { if (abs(float(i) - vPart) < .5) continue; vec4 f = uFoot[i];
          if (vLP.x > f.x && vLP.x < f.z && vLP.z > f.y && vLP.z < f.w) { vec4 r = uRf[i]; float d = r.z > .5 ? abs(vLP.z - r.w) : abs(vLP.x - r.w); if (vLP.y < r.x - r.y * d - .04) discard; } }`);
    };
    m.customProgramCacheKey = () => 'roofclip';
    return m;
  }
  function tex(canvas, repeat) {
    const t = new THREE.CanvasTexture(canvas); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // ---------- ground ----------
  const GRASSY = t => t === T.GRASS || t === T.FLOWER;
  // the world (the mainland and the lands beyond): one huge map whose ground is built in squares near you as you go
  const WORLD = World.land === 'mainland';
  const deep = () => !WORLD && P.x >= 141;
  const SURFACE_CLIP = WORLD ? [] : [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 145)], DEEP_CLIP = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -145)];
  let depthMap = null;
  function depth(x, y) {
    // (on the world: how deep the sea bed lies there, 1 to 4)
    if (WORLD) { if (World.get(x, y) !== T.WATER) return 0; const h = (ch(x, y) + ch(x + 1, y + 1)) / 2; return Math.max(1, Math.min(4, Math.round(-h * 1.6))); }
    if (!depthMap) {
      depthMap = new Uint8Array(World.W * World.H);
      for (let j = 0; j < World.H; j++) for (let i = 0; i < World.W; i++) {
        if (World.get(i, j) !== T.WATER) continue;
        let d = 4;
        for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const n = World.get(i + a, j + b); if (n !== T.WATER && n !== T.VOID) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); }
        depthMap[j * World.W + i] = d;
      }
    }
    return depthMap[y * World.W + x] || 0;
  }
  // Heights live on tile corners, so neighbouring tiles always meet. Water tiles sink to make a lake bed,
  // and open meadows get soft rolling bumps.
  const corner = WORLD ? World.elev : new Float32Array((World.W + 1) * (World.H + 1)); // (the world's heights are used as they are)
  function tileH(x, y) { const t = World.get(x, y); return t === T.WATER ? -.28 - depth(x, y) * .1 : 0; }
  function buildHeights() {
    // the ground stays flat around buildings
    const flat = new Uint8Array((World.W + 1) * (World.H + 1));
    for (const b of World.buildings) for (let j = b.y - 2; j <= b.y + b.h + 2; j++) for (let i = b.x - 2; i <= b.x + b.w + 2; i++) if (i >= 0 && j >= 0 && i <= World.W && j <= World.H) flat[j * (World.W + 1) + i] = 1;
    for (let j = 0; j <= World.H; j++) for (let i = 0; i <= World.W; i++) {
      let h = 0, any = 0, grass = true;
      for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const t = World.get(a, b); if (t === T.WATER) any++; if (!GRASSY(t) || World.obj(a, b) && World.obj(a, b).t === 'fence') grass = false; h = Math.min(h, tileH(a, b)); }
      // a corner with water in only one of its four tiles is the tip of a step in the shore: it sits only just
      // under the surface, so the waterline cuts across it on a slant and the shore runs in curves, not stairs
      if (any === 1) h = Math.max(h, -.2);
      if (!any && grass && !flat[j * (World.W + 1) + i]) h += Math.max(0, Math.sin(i * .23) + Math.sin(j * .19 + 1) + Math.sin((i + j) * .11)) * .09;
      corner[j * (World.W + 1) + i] = h + World.elev[j * (World.W + 1) + i];
    }
    // every building stands on a flat floor: the ground under it is levelled to its lowest corner (b.level), and the
    // house is raised to that height. So no wall is ever buried in a slope, and the cutaway stubs always show above the floor.
    for (const b of World.buildings) {
      let lv = Infinity;
      for (let j = b.y; j <= b.y + b.h; j++) for (let i = b.x; i <= b.x + b.w; i++) lv = Math.min(lv, corner[j * (World.W + 1) + i]);
      b.level = Math.max(0, lv);
      for (let j = b.y; j <= b.y + b.h; j++) for (let i = b.x; i <= b.x + b.w; i++) corner[j * (World.W + 1) + i] = b.level;
    }
  }
  const ch = (i, j) => corner[Math.max(0, Math.min(World.H, j)) * (World.W + 1) + Math.max(0, Math.min(World.W, i))];
  // plots set into the ground: the part of the tile (u0, u1, v0, v1, measured from its west and north edges) that is
  // dug out SINK deep and floored with bare earth, so farmland and graves are earth you walk over, not boxes on the grass
  const PLOTS = { crop: [.05, .95, .1, .9], patch: [.05, .95, .05, .95], herbpatch: [.16, .84, .16, .84], grave: [.26, .74, .42, .98] }, SINK = .09;
  const plotAt = (tx, tz) => { const o = World.obj(tx, tz); return o && PLOTS[o.t] || null; };
  function heightAt(x, z) {
    const tx = Math.round(x), tz = Math.round(z);
    if (World.get(tx, tz) === T.BRIDGE) return .06; // walking on the dock's planks
    const fx = x + .5, fz = z + .5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const h = (ch(i, j) * (1 - u) + ch(i + 1, j) * u) * (1 - v) + (ch(i, j + 1) * (1 - u) + ch(i + 1, j + 1) * u) * v;
    const r = plotAt(tx, tz); if (r) { const pu = x - tx + .5, pv = z - tz + .5; if (pu > r[0] && pu < r[1] && pv > r[2] && pv < r[3]) return h - SINK; }
    return h;
  }

  // The ground texture atlas holds every tile picture (with grass edges baked in) at 16x16.
  const atlas = document.createElement('canvas'); atlas.width = atlas.height = 2048; // 128 x 128 tiles: every grass edge gets its own
  const actx = atlas.getContext('2d'), slots = {}; let nslot = 0;
  function slot(key, draw) {
    if (slots[key] !== undefined) return slots[key];
    const n = nslot++, x = (n % 128) * 16, y = Math.floor(n / 128) * 16;
    draw(actx, x, y); return (slots[key] = n);
  }
  const TER = []; TER[T.GRASS] = 'grass'; TER[T.FLOWER] = 'flower'; TER[T.PATH] = 'path'; TER[T.SAND] = 'sand'; TER[T.WATER] = 'sand';
  TER[T.WOOD] = 'wood'; TER[T.STONE] = 'stone'; TER[T.ROCKY] = 'rocky'; TER[T.CAVE] = 'cave'; TER[T.BRIDGE] = 'bridge'; TER[T.WALL] = 'stone'; TER[T.COBBLE] = 'cobble';
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  // grass varies with the ground: woodland floor under the trees, drier grass up the slopes, heather on the tops
  let woods = null;
  // the Reedmere: low, wet ground in the south-west, with its own murky green, sedge, rushes and brown pools
  const fenAt = (x, y) => World.land === 'island' && ((x - 22) / 15.5) ** 2 + ((y - 102) / 9.5) ** 2 + Math.sin(x * .7) * Math.sin(y * .9) * .12 < 1;
  function grassKind(x, y) {
    if (WORLD) return 'grass';
    if (fenAt(x, y)) return 'fen';
    if (!woods) { woods = new Uint8Array(World.W * World.H); for (let j = 0; j < World.H; j++) for (let i = 0; i < World.LW; i++) { const o = World.obj(i, j); if (o && o.t === 'tree') for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (i + a >= 0 && j + b >= 0) woods[(j + b) * World.W + i + a]++; } }
    const e = World.elev[y * (World.W + 1) + x], jit = ((hash(x, y) >>> 3) % 100) / 100 - .5;
    if (e + jit * .5 > 2.1) return 'heath';
    if (woods[y * World.W + x] + jit * 2 >= 3) return 'forest';
    if (e + jit * .6 > 1.1) return 'upland';
    return 'grass';
  }
  // How much of each kind of ground (woodland, upland, heath) is around each tile corner: the kinds of the tiles
  // nearby, averaged over a soft window, so the colours fade over a few tiles. Plain meadow is what is left.
  let gw = null;
  const GK = { forest: 0, upland: 1, heath: 2, fen: 3 };
  function grassWeights() {
    if (gw) return gw;
    const W = World.W, kinds = new Int8Array(W * World.H).fill(-2);
    for (let y = 0; y < World.H; y++) for (let x = 0; x < World.LW; x++) if (GRASSY(World.get(x, y))) { const k = grassKind(x, y); kinds[y * W + x] = k in GK ? GK[k] : -1; }
    gw = new Float32Array((W + 1) * (World.H + 1) * 4);
    const R = 3;
    for (let j = 0; j <= World.H; j++) for (let i = 0; i <= World.LW + 1 && i <= W; i++) {
      let tot = 0; const acc = [0, 0, 0, 0];
      for (let b = j - R; b < j + R; b++) for (let a = i - R; a < i + R; a++) {
        if (a < 0 || b < 0 || a >= W || b >= World.H) continue;
        const k = kinds[b * W + a]; if (k === -2) continue;
        const dx = a + .5 - i, dy = b + .5 - j, wt = Math.max(0, 1 - (dx * dx + dy * dy) / (R * R)); if (!wt) continue;
        tot += wt; if (k >= 0) acc[k] += wt;
      }
      const o = (j * (W + 1) + i) * 4; if (tot) for (let k = 0; k < 4; k++) gw[o + k] = acc[k] / tot;
    }
    return gw;
  }
  // the colour of the grass anywhere: meadow green shifted toward woodland, upland or heath by how much is around
  const GTINT = [[.895, .884, .879], [1.395, 1.072, 1.103], [1.184, .913, 1.034], [.86, .7, .5]]; // (the last: the fen's murky olive)
  function grassTint(px, pz, out) {
    if (WORLD) { out[0] = out[1] = out[2] = 1; out.f = out.up = out.fen = 0; return out; }
    const w = grassWeights(), W = World.W + 1, fx = Math.max(0, Math.min(World.W, px + .5)), fz = Math.max(0, Math.min(World.H, pz + .5));
    const i = Math.min(World.W - 1, Math.floor(fx)), j = Math.min(World.H - 1, Math.floor(fz)), u = fx - i, v = fz - j;
    out[0] = out[1] = out[2] = 1; let f = 0, up = 0, fen = 0;
    for (let k = 0; k < 4; k++) {
      const q = (w[(j * W + i) * 4 + k] * (1 - u) + w[(j * W + i + 1) * 4 + k] * u) * (1 - v) + (w[((j + 1) * W + i) * 4 + k] * (1 - u) + w[((j + 1) * W + i + 1) * 4 + k] * u) * v;
      for (let c = 0; c < 3; c++) out[c] += (GTINT[k][c] - 1) * q;
      if (k === 0) f = q; if (k === 1) up = q; if (k === 3) fen = q;
    }
    out.f = f; out.up = up; out.fen = fen; return out;
  }
  const _gt = [1, 1, 1];
  // Where grass meets bare ground (paths, sand, the mine's rock, lake beds), every tile corner gets how much of it
  // is grass: the share of the four tiles around it. Inside a tile that is blended between its corners and
  // wobbled a little, so the edge runs smoothly across the tiles (diagonally, round corners) instead of in steps.
  const BARE = new Set([T.PATH, T.SAND, T.ROCKY, T.WATER]);
  // kinds of open ground for blending one into the next, highest first: grass over cobbles over dirt over rock over sand
  const BC = { sand: 0, rocky: 1, path: 2, cobble: 3, grass: 4 }, BNAME = ['sand', 'rocky', 'path', 'cobble', 'grass'];
  const bclass = t => GRASSY(t) ? 4 : t === T.COBBLE ? 3 : t === T.PATH ? 2 : t === T.ROCKY ? 1 : t === T.SAND || t === T.WATER ? 0 : -1;
  const blendT = t => GRASSY(t) ? 1 : BARE.has(t) ? 0 : -1;
  let gc = null;
  function grassCorners() {
    if (gc) return gc;
    const W = World.W + 1; gc = new Float32Array(W * (World.H + 1));
    for (let j = 0; j <= World.H; j++) for (let i = 0; i <= World.W; i++) {
      let n = 0, g = 0;
      for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const k = blendT(World.get(a, b)); if (k >= 0) { n++; g += k; } }
      gc[j * W + i] = n ? g / n : -1;
    }
    return gc;
  }
  // how grassy the ground is at a point (-1 where neither grass nor bare ground is about)
  function grassAt(px, pz) {
    if (WORLD) return blendT(World.get(Math.round(px), Math.round(pz))) > 0 ? 1 : 0;
    const c = grassCorners(), W = World.W + 1, fx = px + .5, fz = pz + .5, i = Math.max(0, Math.min(World.W - 1, Math.floor(fx))), j = Math.max(0, Math.min(World.H - 1, Math.floor(fz))), u = fx - i, v = fz - j;
    const q = [c[j * W + i], c[j * W + i + 1], c[(j + 1) * W + i], c[(j + 1) * W + i + 1]], own = blendT(World.get(i, j));
    for (let k = 0; k < 4; k++) if (q[k] < 0) q[k] = own < 0 ? 1 : own;
    return (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[2] * (1 - u) + q[3] * u) * v;
  }
  // smooth noise over the whole world (not per tile), so a grass edge wanders on from one tile into the next and never
  // repeats: a broad wander, a finer ragged one, and per-pixel speckle for the tufts thinning out into the dirt
  const vn = (wx, wz) => { const i = Math.floor(wx), j = Math.floor(wz), u = wx - i, v = wz - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v),
    r = (a, b) => (hash(a + 977, b + 1931) % 1000) / 500 - 1;
    return (r(i, j) * (1 - su) + r(i + 1, j) * su) * (1 - sv) + (r(i, j + 1) * (1 - su) + r(i + 1, j + 1) * su) * sv; };
  const edgeNoise = (wx, wz) => vn(wx * 1.1, wz * 1.1) * .26 + vn(wx * 3.3 + 40, wz * 3.3 - 17) * .12 + vn(wx * 8 - 9, wz * 8 + 23) * .05;
  const pix = {};
  function pixels(name, v) { const k = name + v; if (!pix[k]) pix[k] = Art.terrain(name, v).getContext('2d').getImageData(0, 0, 16, 16).data; return pix[k]; }
  function tileSlot(x, y) {
    const t = World.get(x, y), v = hash(x, y) % 4;
    let name = TER[t];
    // grass tiles all share the meadow picture; woodland litter, dry tufts or heather are sprinkled on by chance,
    // more often the deeper into that kind of ground, so the details thin out gradually at the edges
    if (t === T.GRASS && x < World.LW) {
      const w = grassWeights(), o = (y * (World.W + 1) + x) * 4, o2 = ((y + 1) * (World.W + 1) + x + 1) * 4, r = ((hash(x, y) >>> 5) % 1000) / 1000;
      const wf = (w[o] + w[o2]) / 2, wu = (w[o + 1] + w[o2 + 1]) / 2, wh = (w[o + 2] + w[o2 + 2]) / 2;
      name = r < wf ? 'forestd' : r < wf + wu ? 'uplandd' : r < wf + wu + wh ? 'heathd' : 'grass';
    }
    const mask = 0; // (cobble edges used to get grass fringes; they blend like the rest now)
    const deco = GRASSY(t) && !World.obj(x, y) && hash(x, y) % 61 === 3 ? 'p' : '';
    // the blend: every kind of open ground fades into the next (grass, cobbles, dirt, the mine's rock, sand). The two
    // kinds meeting here are ranked; each tile corner gets the share of the higher kind among the tiles round it, and
    // both tiles work out the same edge from it, so it runs on across them
    const own = bclass(t); let bl = '';
    if (own >= 0) {
      const cnt = {}; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const k = bclass(World.get(x + a, y + b)); if (k >= 0 && k !== own) cnt[k] = (cnt[k] || 0) + 1; }
      const ks = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a);
      if (ks.length) {
        const oth = ks[0], hi = Math.max(own, oth), lo = Math.min(own, oth), q = [];
        for (const [cx, cy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) {
          let nh = 0, nl = 0; for (const [a, b] of [[cx - 1, cy - 1], [cx, cy - 1], [cx - 1, cy], [cx, cy]]) { const k = bclass(World.get(a, b)); if (k === hi) nh++; else if (k === lo) nl++; }
          q.push(nh + nl ? nh / (nh + nl) : own === hi ? 1 : 0);
        }
        if (q.some(a => a !== (own === hi ? 1 : 0))) bl = q.map(a => Math.round(a * 6)).join('') + '|' + hi + '|' + lo + '|' + BNAME[oth] + ((hash(x, y) >>> 7) % 4) + '@' + x + ',' + y;
      }
    }
    return slot(name + v + 'm' + mask + deco + bl, (g, px, py) => {
      g.drawImage(Art.terrain(name, v), px, py);
      for (let d = 0; d < 4; d++) if (mask & (1 << d)) g.drawImage(Art.fringe(d, (hash(x, y) >>> 4) % 3), px, py);
      if (deco) g.drawImage(Art.decal('pebbles'), px, py);
      if (bl) {
        const [qs, hiS, loS, oname] = bl.slice(0, bl.indexOf('@')).split('|'), q = qs.split('').map(Number).map(a => a / 6), hi = +hiS, ownHi = own === hi;
        const src = pixels(oname.slice(0, -1), +oname.slice(-1)), soft = hi === BC.grass ? 1 : .8;
        const img = g.getImageData(px, py, 16, 16), d = img.data;
        // a corner-to-corner blend of how much of the higher kind is here, pushed about by the world noise; near the
        // line the pixels are picked by a random threshold, so it breaks up into tufts, loose stones and bare patches
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
          const u = (i + .5) / 16, w = (j + .5) / 16, wx = x - .5 + u, wz = y - .5 + w;
          const base = (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[2] * (1 - u) + q[3] * u) * w, edge = Math.min(base, 1 - base) * 2;
          const sp = (hash(Math.floor(wx * 16) + 5003 + hi * 131, Math.floor(wz * 16) - 7001) % 1000) / 1000 - .5;
          const gr = base - .5 + edgeNoise(wx + hi * 17.3, wz - hi * 9.1) * (.35 + edge * .65) * soft + sp * .2 * Math.min(1, edge * 2.5);
          const k = (j * 16 + i) * 4;
          if (ownHi ? gr < 0 : gr > 0) { d[k] = src[k]; d[k + 1] = src[k + 1]; d[k + 2] = src[k + 2]; }
          else if (ownHi && hi === BC.grass && gr >= 0 && gr < .05) { d[k] *= .8; d[k + 1] *= .84; d[k + 2] *= .8; } // a thin dark lip where the grass ends
        }
        g.putImageData(img, px, py);
      }
    });
  }
  // ---------- the world's ground, built in squares (CHUNK x CHUNK tiles) round you as you go, and dropped again when far off ----------
  const CHUNK = 64, chunks = new Map();
  // each biome's colour on the ground: its map colour, as a tint over the ground picture (divided by the picture's own
  // average colour, so the picture keeps its detail but takes the biome's hue)
  let bTint = null;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  // (the colours are scaled so that plain meadow comes out the same shade as the island's grass, which is tinted about .9)
  const GK_LIFT = .66;
  function biomeTints() {
    if (bTint) return bTint;
    const avg = {};
    for (const nm of ['grass', 'sand', 'rocky', 'flower']) { const a = [0, 0, 0]; for (let v = 0; v < 4; v++) { const d = pixels(nm, v); for (let k = 0; k < d.length; k += 4) for (let c = 0; c < 3; c++) a[c] += lin(d[k + c]); } avg[nm] = a.map(x => x / 1024); }
    const meta = World.worldMeta;
    // (flowers keep their own colours: the tint is worked out on the plain grass under them)
    bTint = meta.biomes.map((b, i) => { const [nm, col] = World.groundOf(i + 1), v = parseInt(col.slice(1), 16), bc = [lin(v >> 16), lin((v >> 8) & 255), lin(v & 255)], a = avg[nm === 'flower' ? 'grass' : nm];
      return { name: nm, c: bc.map((x, c) => Math.max(.12, Math.min(2.4, x / a[c] * GK_LIFT))) }; });
    return bTint;
  }
  const WNAME = []; WNAME[T.GRASS] = 'grass'; WNAME[T.SAND] = 'sand'; WNAME[T.ROCKY] = 'rocky'; WNAME[T.WATER] = 'sand';
  function buildChunk(cx, cz) {
    const x0 = cx * CHUNK, z0 = cz * CHUNK, x1 = Math.min(World.W, x0 + CHUNK), z1 = Math.min(World.H, z0 + CHUNK), BW = x1 - x0 + 2;
    const tints = biomeTints(), pos = [], uv = [], col = [], idx = [];
    // the tint of every tile in the square (and a tile round it), so each corner can take the average of its four tiles
    // and the biomes blend into each other over a tile instead of meeting in a hard line
    const tt = new Float32Array(BW * (z1 - z0 + 2) * 3);
    let land = 0, wet = 0;
    for (let z = z0 - 1; z <= z1; z++) for (let x = x0 - 1; x <= x1; x++) {
      const t = World.get(x, z), o = ((z - z0 + 1) * BW + x - x0 + 1) * 3, b = World.biome[World.idx(Math.max(0, Math.min(World.W - 1, x)), Math.max(0, Math.min(World.H - 1, z)))];
      let c = [1, 1, 1];
      if (t === T.WATER || !b) c = [.95, .9, .8]; else c = tints[b - 1].c;
      tt[o] = c[0]; tt[o + 1] = c[1]; tt[o + 2] = c[2];
    }
    const cornerTint = (x, z, out) => { out[0] = out[1] = out[2] = 0; for (const [a, b] of [[x - 1, z - 1], [x, z - 1], [x - 1, z], [x, z]]) { const o = ((b - z0 + 1) * BW + a - x0 + 1) * 3; out[0] += tt[o] / 4; out[1] += tt[o + 1] / 4; out[2] += tt[o + 2] / 4; } return out; };
    const ct = [0, 0, 0];
    let n = 0;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const t = World.get(x, z);
      if (t === T.WATER) wet = 1; else land = 1;
      if (t === T.BRIDGE || t === T.VOID) continue;
      const hs = [ch(x, z), ch(x + 1, z), ch(x, z + 1), ch(x + 1, z + 1)];
      // where a floating isle ends the ground drops away to the sea far below: no slope is drawn down to it
      if (Math.max(...hs) - Math.min(...hs) > 20) continue;
      const bi = World.biome[World.idx(x, z)], nm = t === T.WATER || !bi ? 'sand' : tints[bi - 1].name, v = hash(x, z) % 4, sl = slot(nm + v + 'm0', (g, px, py) => g.drawImage(Art.terrain(nm, v), px, py));
      const u0 = (sl % 128) * 16 / 2048 + .3 / 2048, v0 = Math.floor(sl / 128) * 16 / 2048 + .3 / 2048, d = 15.4 / 2048;
      pos.push(x - .5, hs[0], z - .5, x + .5, hs[1], z - .5, x - .5, hs[2], z + .5, x + .5, hs[3], z + .5);
      uv.push(u0, 1 - v0, u0 + d, 1 - v0, u0, 1 - v0 - d, u0 + d, 1 - v0 - d);
      // gentle lighter and darker patches drifting across the land; the sea bed darkens with depth
      let k = 1;
      if (t === T.WATER) k = .75 - depth(x, z) * .08;
      else { const p = Math.sin(x * .21 + 1.3) + Math.sin(z * .17) + Math.sin((x - z) * .11 + .5); k = 1 + Math.max(-1, Math.min(1, p * .5)) * .08; }
      for (const [a, b] of [[x, z], [x + 1, z], [x, z + 1], [x + 1, z + 1]]) { cornerTint(a, b, ct); col.push(ct[0] * k, ct[1] * k, ct[2] * k); }
      idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4;
    }
    const out = { ground: null, water: null };
    if (n) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      out.ground = new THREE.Mesh(g, groundMat); out.ground.receiveShadow = true; out.ground.userData.ground = true; groundMesh.add(out.ground);
    }
    if (wet) {
      // the sea over this square: one sheet (the land rising out of it makes the shore)
      const ax = x0 - .5, bx = x1 - .5, az = z0 - .5, bz = z1 - .5, wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute([ax, -.14, az, bx, -.14, az, ax, -.14, bz, bx, -.14, bz], 3));
      wg.setAttribute('uv', new THREE.Float32BufferAttribute([ax + .5, -az - .5, bx + .5, -az - .5, ax + .5, -bz - .5, bx + .5, -bz - .5], 2));
      wg.setIndex([0, 2, 1, 1, 2, 3]); wg.computeVertexNormals();
      out.water = new THREE.Mesh(wg, waterMat); out.water.receiveShadow = true; out.water.userData.ground = true; waterMesh.add(out.water);
    }
    return out;
  }
  function dropChunk(c) { for (const m of [c.ground, c.water]) if (m) { m.parent.remove(m); m.geometry.dispose(); } }
  // how far round you the ground must be there: everything the camera can see at this zoom (turned any way, with a
  // margin for hills rising into view from beyond), and the distance of the haze in the close views
  function streamReach() {
    if (view !== 'iso') return 110;
    const r = cv.getBoundingClientRect(), hh = ZOOMS[zoom], asp = r.height ? r.width / r.height : 2;
    return Math.hypot(hh * 2.2, hh * Math.max(asp, 1 / asp) * 1.1) + 24;
  }
  // keep the squares within reach built (the nearest missing one each frame, or all of them at once when told to) and
  // drop those well out of reach (with some slack, so walking back and forth over a border does not rebuild them)
  function streamWorld(px, pz, all) {
    const R = streamReach(), need = [];
    const c0x = Math.floor((px - R) / CHUNK), c1x = Math.floor((px + R) / CHUNK), c0z = Math.floor((pz - R) / CHUNK), c1z = Math.floor((pz + R) / CHUNK);
    const dist = (cx, cz) => Math.hypot(Math.max(0, cx * CHUNK - px, px - (cx + 1) * CHUNK), Math.max(0, cz * CHUNK - pz, pz - (cz + 1) * CHUNK));
    for (let cz = Math.max(0, c0z); cz <= c1z && cz * CHUNK < World.H; cz++) for (let cx = Math.max(0, c0x); cx <= c1x && cx * CHUNK < World.W; cx++) {
      const d = dist(cx, cz); if (d > R || chunks.has(cx + ',' + cz)) continue; need.push([d, cx, cz]);
    }
    need.sort((a, b) => a[0] - b[0]);
    const ns = nslot;
    for (const [, cx, cz] of all ? need : need.slice(0, 1)) chunks.set(cx + ',' + cz, buildChunk(cx, cz));
    // a chunk can draw new tile pictures into the atlas: send it to the graphics card again, or they come out black
    if (nslot !== ns && groundMat && groundMat.map) groundMat.map.needsUpdate = true;
    for (const [k, c] of chunks) { const [cx, cz] = k.split(',').map(Number); if (dist(cx, cz) > R + CHUNK * .75) { dropChunk(c); chunks.delete(k); } }
  }
  // the world's few built things for now: the harbour's pier (its heights are the world's own, so nothing to level)
  function buildDocks() { /* (the pier's planks are built with the statics, as on the island) */ }
  // soft dark corners where the ground meets walls, trees, rocks and furniture, so things sit in the world
  const SOLID = new Set(['leatherbench', 'runebench', 'jewelbench', 'table', 'shelf', 'cupboard', 'fireplace', 'chest', 'altar', 'counter', 'fountain', 'ruin', 'grave', 'tree', 'rock', 'bank', 'furnace', 'anvil', 'range', 'workbench', 'crate', 'barrel', 'well', 'bush', 'bed', 'bunk', 'statue', 'stall', 'woodpile', 'windmill', 'lighthouse', 'tent', 'boulder', 'haybale', 'coop', 'cart', 'menhir', 'log', 'trough', 'stake', 'gobhut', 'gobtower', 'hedge', 'den', 'wagon', 'totem', 'noticeboard', 'taskboard', 'toolboard', 'shrine', 'berrybush', 'nutbush', 'crabtree']);
  function ao(i, j) {
    let n = 0;
    for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) { const t = World.get(a, b), o = World.obj(a, b); if (t === T.WALL || (t === T.VOID && a > 145)) n += 1.4; else if (o && SOLID.has(o.t)) n += o.t === 'tree' ? 1.2 : 1; }
    return 1 - Math.min(.42, n * .13);
  }
  let groundMesh, waterMesh, waterMat, groundMat;
  // in the overhead view the sea fades into the plain sea colour of the background at the edges of the map; in the close
  // views it doesn't fade at all, but carries on as the open sea (the water sheet reaches out past the horizon)
  const edgeK = { value: 1 }; const foamLap = { value: 0 }, waterTime = { value: 0 };
  // wet ground after rain: the earth darkens (dirt most, grass a little), and stone and puddles take on a sheen of the
  // sky, strongest looking along the ground. uWet climbs while it rains and dries off slowly afterwards
  const uWet = { value: 0 }, uWetSky = { value: new THREE.Color(0xb8c0c8) };
  function wetShader(sh, stone) {
    sh.uniforms.uWet = uWet; sh.uniforms.uWetSky = uWetSky;
    sh.vertexShader = 'varying vec3 vWetP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWetP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'uniform float uWet;\nuniform vec3 uWetSky;\nvarying vec3 vWetP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float wShine = 0.;
      if (uWet > .001) {
        vec3 dc = diffuseColor.rgb; float wSat = max(max(dc.r, dc.g), dc.b) - min(min(dc.r, dc.g), dc.b);
        float wGreen = ${stone ? '0.' : 'smoothstep(.0, .07, dc.g - max(dc.r, dc.b))'};
        float wStone = ${stone ? '1.' : '(1. - smoothstep(.06, .16, wSat)) * (1. - wGreen)'};
        float wDirt = (1. - wGreen) * (1. - wStone);
        float wN = sin(vWetP.x * .9 + sin(vWetP.z * .7) * 1.7) * sin(vWetP.z * .8 + sin(vWetP.x * .6) * 1.3);
        float wPud = smoothstep(.4, .75, wN) * (1. - wGreen) * smoothstep(.5, 1., uWet);
        diffuseColor.rgb *= 1. - uWet * (wGreen * .15 + wStone * .4 + wDirt * .5 + wPud * .15);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * 2.2, uWet * .25 * (1. - wGreen));
        wShine = uWet * (wStone * .4 + wDirt * .14 + wPud * .65);
      }`).replace('#include <opaque_fragment>', `if (wShine > 0.) { float wF = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 5.);
        outgoingLight = mix(outgoingLight, uWetSky, clamp(wShine * (.04 + wF * .95), 0., .5)); }
      #include <opaque_fragment>`);
  }
  function buildGround() {
    const pos = [], uv = [], col = [], idx = [], wpos = [], wuv = [], fpos = [], plotPos = [], plotCol = [], plotIdx = [];
    let n = 0, pn = 0;
    const c = new THREE.Color();
    for (let y = 0; y < (WORLD ? 0 : World.H); y++) for (let x = 0; x < World.W; x++) {
      const t = World.get(x, y);
      if (t === T.VOID || t === T.BRIDGE) continue; // the dock is built from planks instead
      const s = tileSlot(x, y), u0 = (s % 128) * 16 / 2048 + .3 / 2048, v0 = Math.floor(s / 128) * 16 / 2048 + .3 / 2048, d = 15.4 / 2048;
      const hs = [ch(x, y), ch(x + 1, y), ch(x, y + 1), ch(x + 1, y + 1)];
      pos.push(x - .5, hs[0], y - .5, x + .5, hs[1], y - .5, x - .5, hs[2], y + .5, x + .5, hs[3], y + .5);
      uv.push(u0, 1 - v0, u0 + d, 1 - v0, u0, 1 - v0 - d, u0 + d, 1 - v0 - d);
      // gentle light and dark patches across meadows; lake beds darken with depth
      let k = 1;
      if (GRASSY(t)) { const p = Math.sin(x * .21 + 1.3) + Math.sin(y * .17) + Math.sin((x - y) * .11 + .5); k = 1 + Math.max(-1, Math.min(1, p * .5)) * .1; }
      if (t === T.WATER) k = .75 - depth(x, y) * .08;
      // warmer and cooler patches drift across the meadows
      const e = (World.elev[y * (World.W + 1) + x] + World.elev[(y + 1) * (World.W + 1) + x + 1]) / 2;
      const w = GRASSY(t) ? Math.sin(x * .09 + Math.sin(y * .07) * 2) * .5 + Math.sin(y * .13 - x * .05) * .5 + Math.min(1.2, e * .4) : 0;
      if (GRASSY(t) || t === T.ROCKY) k *= 1 + Math.min(.12, e * .04);
      for (const [cx, cy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) { const q = k * ao(cx, cy); let tn = [1, 1, 1];
        if (blendT(t) >= 0 && x < World.LW) { grassTint(cx - .5, cy - .5, _gt); const ga = Math.max(0, Math.min(1, grassAt(cx - .5, cy - .5))); tn = [0, 1, 2].map(z => 1 + (_gt[z] - 1) * ga); } col.push(q * (1 + w * .07) * tn[0], q * (1 + w * .02) * tn[1], q * (1 - w * .1) * tn[2]); }
      const pr = plotAt(x, y);
      if (!pr) { idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4; continue; }
      // a plot: the tile is cut 3 x 3 along the plot's edges; the eight cells round the edge stay ground, the middle
      // one is let down SINK and floored with earth (in its own mesh, with earth walls round it)
      const P4 = pos.splice(-12), U4 = uv.splice(-8), C4 = col.splice(-12), us = [0, pr[0], pr[1], 1], vs = [0, pr[2], pr[3], 1];
      const at = (u, v) => [x - .5 + u, (hs[0] * (1 - u) + hs[1] * u) * (1 - v) + (hs[2] * (1 - u) + hs[3] * u) * v, y - .5 + v];
      const cAt = (u, v) => [0, 1, 2].map(k => (C4[k] * (1 - u) + C4[3 + k] * u) * (1 - v) + (C4[6 + k] * (1 - u) + C4[9 + k] * u) * v);
      const uvAt = (u, v) => [0, 1].map(k => (U4[k] * (1 - u) + U4[2 + k] * u) * (1 - v) + (U4[4 + k] * (1 - u) + U4[6 + k] * u) * v);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
        if (i === 1 && k === 1) continue;
        for (const [u, v] of [[us[i], vs[k]], [us[i + 1], vs[k]], [us[i], vs[k + 1]], [us[i + 1], vs[k + 1]]]) { pos.push(...at(u, v)); uv.push(...uvAt(u, v)); col.push(...cAt(u, v)); }
        idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4;
      }
      const j0 = ((hash(x, y) % 100) / 100 - .5) * .16, soil = new THREE.Color('#5a3c22').multiplyScalar(1 + j0), wall = soil.clone().multiplyScalar(.72);
      const quad = (a, b, cc, d, c3) => { for (const p of [a, b, cc, d]) { plotPos.push(...p); plotCol.push(c3.r, c3.g, c3.b); } plotIdx.push(pn, pn + 2, pn + 1, pn + 1, pn + 2, pn + 3); pn += 4; };
      const down = p => [p[0], p[1] - SINK, p[2]];
      const nw = at(us[1], vs[1]), ne = at(us[2], vs[1]), sw = at(us[1], vs[2]), se = at(us[2], vs[2]);
      quad(down(nw), down(ne), down(sw), down(se), soil);
      quad(nw, ne, down(nw), down(ne), wall); quad(se, sw, down(se), down(sw), wall); quad(sw, nw, down(sw), down(nw), wall); quad(ne, se, down(ne), down(se), wall);
    }
    if (plotPos.length) { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(plotPos, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(plotCol, 3)); pg.setIndex(plotIdx); pg.computeVertexNormals();
      const pm = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); pm.receiveShadow = true; pm.userData.ground = true; scene.add(pm); }
    // the water is one sheet over the whole island: the land sloping down into it makes the shoreline, so shores
    // follow the lie of the ground in smooth curves instead of the edges of tiles (cut into strips, for culling)
    for (let z0 = -.5; z0 < (WORLD ? -1 : World.H - .5); z0 += 16) for (let x0 = -.5; x0 < World.LW - .5; x0 += 20) {
      const x1 = Math.min(World.LW - .5, x0 + 20), z1 = Math.min(World.H - .5, z0 + 16);
      wpos.push(x0, -.14, z0, x1, -.14, z0, x0, -.14, z1, x1, -.14, z1); wuv.push(x0 + .5, -z0 - .5, x1 + .5, -z0 - .5, x0 + .5, -z1 - .5, x1 + .5, -z1 - .5);
    }
    // and on past the map on every side, as the open sea, out beyond the horizon (its water reads as deep, the depth
    // maps holding their edge values out there)
    { const R = 2500, X0 = -.5, X1 = World.LW - .5, Z0 = -.5, Z1 = World.H - .5;
      for (const [x0, x1, z0, z1] of [[-R, X0, -R, Z1 + R], [X1, X1 + R, -R, Z1 + R], [X0, X1, -R, Z0], [X0, X1, Z1, Z1 + R]]) {
        wpos.push(x0, -.14, z0, x1, -.14, z0, x0, -.14, z1, x1, -.14, z1); wuv.push(x0 + .5, -z0 - .5, x1 + .5, -z0 - .5, x0 + .5, -z1 - .5, x1 + .5, -z1 - .5); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    // a line of foam on the ground just where it rises out of the water, lapping in and out
    // every world ground picture goes in before the atlas is first sent, so walking never has to send it again
    if (WORLD) for (const nm of ['grass', 'sand', 'rocky', 'flower']) for (let v = 0; v < 4; v++) slot(nm + v + 'm0', (g, px, py) => g.drawImage(Art.terrain(nm, v), px, py));
    const gm = new THREE.MeshLambertMaterial({ map: tex(atlas), vertexColors: true });
    gm.onBeforeCompile = sh => {
      sh.uniforms.uFoam = foamLap; sh.uniforms.uT = waterTime;
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = transformed;');
      sh.fragmentShader = 'uniform float uFoam;\nuniform float uT;\nvarying vec3 vWP;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        // each wave that breaks runs a little way up the shore as a thin sheet of water with a foamy edge, then slides
        // back, leaving the sand dark and wet for a moment
        if (vWP.x < ${World.LW.toFixed(1)} && vWP.y > -.2 && vWP.y < -.06) {
        float wn = sin(vWP.x * .37 + vWP.z * .23) * .5 + sin(vWP.x * .13 - vWP.z * .31) * .5;
        float wp = fract(uT * .13 + wn * .22);
          float surge = smoothstep(0., .12, wp) * (1. - smoothstep(.12, .55, wp));
          float wl = -.14 + .003 + surge * .05 + sin(vWP.x * 3.1 + vWP.z * 2.3) * .003;
          float under = 1. - smoothstep(wl - .004, wl, vWP.y);
          float lip = smoothstep(wl - .012, wl - .002, vWP.y) * under;
          float wet = (1. - under) * (1. - smoothstep(-.14, -.14 + .05 * (1. - smoothstep(.12, .95, wp)) + .004, vWP.y));
          diffuseColor.rgb *= 1. - wet * .22;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.7, .86, .98), under * .55 * step(-.142, vWP.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .97, 1.), lip * (.35 + surge * .45));
        }`).replace('#include <fog_fragment>', `
        // the sea bed fades into the open sea at the edges of the map, like the water above it (but never the dungeon);
        // this comes before the fog, so the haze lies over it just as it lies over the open sea beyond
        float edge = vWP.x > ${(World.LW + 1).toFixed(1)} || vWP.y > -.16 ? 0. : max(max(smoothstep(${(World.LW - 7).toFixed(1)}, ${(World.LW - .5).toFixed(1)}, vWP.x), smoothstep(3.5, -.5, vWP.x)), max(smoothstep(2.5, -.5, vWP.z), smoothstep(${(World.H - 3.5).toFixed(1)}, ${(World.H - .5).toFixed(1)}, vWP.z)));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sRGBTransferOETF(vec4(uSea, 1.)).rgb, edge);
        #include <fog_fragment>`);
      sh.uniforms.uSea = { value: sky.sea };
      sh.fragmentShader = 'uniform vec3 uSea;\n' + sh.fragmentShader;
      wetShader(sh, false);
    };
    groundMat = gm;
    groundMesh = WORLD ? new THREE.Group() : new THREE.Mesh(g, gm); // (on the world, the squares of ground built so far)
    groundMesh.receiveShadow = true; groundMesh.userData.ground = true; scene.add(groundMesh);
    // water surface: a see-through layer above the lake bed
    const wi = []; for (let i = 0; i < wpos.length / 12; i++) wi.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2)); wg.setIndex(wi); wg.computeVertexNormals();
    // The water is painted in the shader, in pixels the size of the grass texture's, so it never repeats tile by tile:
    // pale and clear in the shallows by the shore, deep blue out in the middle (from a small map of how far each tile is
    // from land), soft patches of colour drifting across it, lines of ripples that wander and cross, and the odd glint.
    const W = World.W, H = World.H, dd = new Uint8Array(W * H * (WORLD ? 1 : 4));
    // (on the world the depth is read straight off the height of the sea bed, one byte a tile)
    if (WORLD) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (World.get(i, j) !== T.WATER) continue; const h = (ch(i, j) + ch(i + 1, j) + ch(i, j + 1) + ch(i + 1, j + 1)) / 4; dd[j * W + i] = Math.round(Math.max(0, Math.min(1, (-h - .1) / 2.4)) * 255); }
    // how far out from the shore each tile is: a true distance (diagonals counted as 1.4) reaching eight tiles out,
    // softened twice, so the water deepens in one long smooth slope instead of a ring per tile
    if (!WORLD) { const D = new Float32Array(W * H), wet = (i, j) => { const t = World.get(i, j); return t === T.WATER || t === T.VOID; };
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) D[j * W + i] = wet(i, j) ? 99 : 0;
      const relax = (i, j) => { let v = D[j * W + i]; if (!v) return;
        for (const [a, b, c] of [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [1, 1, 1.41]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H) v = Math.min(v, D[y * W + x] + c); }
        D[j * W + i] = v; };
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) relax(i, j);
      for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) relax(i, j);
      for (let k = 0; k < W * H; k++) D[k] = Math.min(1, D[k] / 8);
      for (let pass = 0; pass < 2; pass++) { const S = D.slice();
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!wet(i, j)) continue; let t = 0, n = 0;
          for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = Math.min(W - 1, Math.max(0, i + a)), y = Math.min(H - 1, Math.max(0, j + b)); t += S[y * W + x]; n++; }
          D[j * W + i] = t / n; } }
      for (let k = 0; k < W * H; k++) dd[k * 4] = Math.round(D[k] * 255); }
    const depthTex = WORLD ? new THREE.DataTexture(dd, W, H, THREE.RedFormat) : new THREE.DataTexture(dd, W, H); depthTex.unpackAlignment = 1; depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true;
    const hd = new Uint8Array((W + 1) * (H + 1) * (WORLD ? 1 : 4)), HS = WORLD ? 1 : 4;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) hd[(j * (W + 1) + i) * HS] = Math.round(Math.max(0, Math.min(1, (-.14 - ch(i, j)) / .5)) * 255);
    const bedTex = WORLD ? new THREE.DataTexture(hd, W + 1, H + 1, THREE.RedFormat) : new THREE.DataTexture(hd, W + 1, H + 1); bedTex.unpackAlignment = 1; bedTex.magFilter = bedTex.minFilter = THREE.LinearFilter; bedTex.needsUpdate = true;
    waterMat = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: .8, specular: 0xfff4dd, shininess: 140 });
    // out at the edges of the map the sea fades into the sky, so it seems to go on for ever
    waterMat.onBeforeCompile = sh => {
      sh.uniforms.uSea = { value: sky.sea }; sh.uniforms.uEdgeK = edgeK; sh.uniforms.uT = waterTime; sh.uniforms.uDepth = { value: depthTex }; sh.uniforms.uBed = { value: bedTex };
      sh.vertexShader = 'varying vec2 vWXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWXZ = transformed.xz;');
      sh.fragmentShader = 'uniform vec3 uSea;\nuniform float uEdgeK;\nuniform float uT;\nuniform sampler2D uDepth;\nuniform sampler2D uBed;\nvarying vec2 vWXZ;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 px = (floor(vWXZ * 16.) + .5) / 16.;
        float dep = texture2D(uDepth, (px + .5) / vec2(${W}., ${H}.)).r;
        vec3 deep = vec3(.13, .33, .62), mid = vec3(.2, .45, .74), shal = vec3(.36, .66, .8);
        vec3 c = mix(shal, mid, smoothstep(.04, .5, dep));
        c = mix(c, deep, smoothstep(.35, .95, dep));
        // the Reedmere's pools are brown-green and still, not blue
        float fen = (1. - smoothstep(.8, 1.05, pow((vWXZ.x - 22.) / 15.5, 2.) + pow((vWXZ.y - 102.) / 9.5, 2.))) * ${WORLD ? "0." : "1."};
        c = mix(c, vec3(.27, .31, .19) * (1. - dep * .35), fen * .85);
        float pt = sin(px.x * .23 + uT * .12) + sin(px.y * .19 - uT * .09) + sin((px.x + px.y) * .13 + 1.7);
        c *= 1. + pt * .035;
        // gentle swells: broad lighter and darker bands rolling slowly across
        float sw = sin(px.x * .55 + px.y * .35 + uT * .7 + sin(px.y * .3 + uT * .25)) * .5 + sin(-px.x * .3 + px.y * .6 - uT * .5) * .5;
        c *= 1. + sw * .045;
        // ripples: short pixel dashes, one now and then in each half-tile cell, sliding along and fading in and out
        vec2 pp = floor(vWXZ * 16.), cell = floor(pp / 8.), loc = pp - cell * 8.;
        float h1 = fract(sin(dot(cell, vec2(41.3, 289.1))) * 43758.5), h2 = fract(h1 * 13.7), h3 = fract(h1 * 71.3);
        float ph = fract(uT * (.25 + h3 * .2) + h1);
        float sx = floor(h2 * 3.) + floor(ph * 3.), ln = 2. + floor(h3 * 3.);
        float dash = step(.35, h1) * step(ph, .7) * step(abs(loc.y - (1. + floor(h3 * 6.))), .1) * step(sx, loc.x) * step(loc.x, sx + ln - 1.);
        c = mix(c, vec3(.62, .83, .97), dash * (.55 - abs(ph - .35)) * 1.4);
        // waves rolling in: a pale crest that follows the shore, coming closer and brighter until it breaks on the sand
        // (and runs up it: the ground's shader carries it on from there)
        float bed = texture2D(uBed, (px + 1.) / vec2(${W + 1}., ${H + 1}.)).r * .5;
        float wn = sin(px.x * .37 + px.y * .23) * .5 + sin(px.x * .13 - px.y * .31) * .5;
        float wp = fract(uT * .13 + wn * .22);
        if (bed < .2 && wp > .35) {
          float k = (wp - .35) / .65, dc = .17 * (1. - k), cw = .008 + k * .01;
          float crest = 1. - smoothstep(cw * .5, cw, abs(bed - dc));
          float trough = (1. - smoothstep(0., .03, bed - dc - cw)) * step(dc + cw, bed);
          c = mix(c, vec3(.78, .9, .98), crest * (.2 + k * .55));
          c *= 1. - trough * .05 * k;
        }
        float hh = fract(sin(dot(floor(vWXZ * 16.), vec2(12.9898, 78.233))) * 43758.5453);
        c = mix(c, vec3(1.), step(.996, hh) * step(.75, sin(uT * 2.6 + hh * 80.)) * .85);
        float sh2 = 1. - smoothstep(0., .22, dep);
        // glimmers in the shallows: bent and unevenly spaced (the lines wander, bunch up and spread out), and broken into
        // pieces, with whole patches left plain, so they never read as stripes
        float warp = sin(px.y * .7 + uT * .3) * 2.6 + sin(px.x * .9 - px.y * .4) * 1.9 + sin((px.x + px.y) * .31) * 3.2;
        float gl = sin(px.x * 2.3 + px.y * 1.9 - uT * 1.6 + warp) * .5 + .5;
        float gmask = step(.5, fract(sin(dot(floor(px * 1.4), vec2(27.1, 61.7))) * 43758.5)) * step(.3, fract(sin(dot(floor(px * 3.), vec2(91.3, 17.9))) * 24634.6));
        c = mix(c, vec3(.82, .92, .98), sh2 * step(.86, gl) * gmask * .32);
        // in the close views the open sea is one plain deep blue with only its slow swells: the map's deep water eases
        // into it over its last forty tiles (growing opaque), so it carries on past the edge with no line, out into the haze
        float open = (1. - uEdgeK) * smoothstep(.55, 1., dep) * max(max(smoothstep(${(World.LW - 40).toFixed(1)}, ${(World.LW - .5).toFixed(1)}, vWXZ.x), smoothstep(39., -.5, vWXZ.x)), max(smoothstep(39., -.5, vWXZ.y), smoothstep(${(World.H - 40.).toFixed(1)}, ${(World.H - .5).toFixed(1)}, vWXZ.y)));
        open = max(open, (1. - uEdgeK) * (1. - step(-.5, vWXZ.x) * step(vWXZ.x, ${(World.LW - .5).toFixed(1)}) * step(-.5, vWXZ.y) * step(vWXZ.y, ${(World.H - .5).toFixed(1)})));
        c = mix(c, deep * (1. + sw * .045), open);
        diffuseColor = vec4(pow(c, vec3(2.2)), mix(mix(.62, .86, smoothstep(0., .6, dep)), 1., open));`).replace('#include <fog_fragment>', `
        float edge = max(max(smoothstep(${(World.LW - 7).toFixed(1)}, ${(World.LW - .5).toFixed(1)}, vWXZ.x), smoothstep(3.5, -.5, vWXZ.x)), max(smoothstep(2.5, -.5, vWXZ.y), smoothstep(${(World.H - 3.5).toFixed(1)}, ${(World.H - .5).toFixed(1)}, vWXZ.y)));
        gl_FragColor = vec4(mix(gl_FragColor.rgb, sRGBTransferOETF(vec4(uSea, 1.)).rgb, edge * uEdgeK), mix(gl_FragColor.a, 1., edge));
        // looked at low across it, water mirrors the sky: towards the horizon it pales into the sky's horizon colour
        #ifdef USE_FOG
        float fres = pow(1. - abs(dot(normalize(vViewPosition), normal)), 9.);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fres * .7 * (1. - uEdgeK));
        #endif
        #include <fog_fragment>`);
    };
    waterMesh = new THREE.Mesh(wg, waterMat); waterMesh.receiveShadow = true; waterMesh.userData.ground = true; scene.add(waterMesh);
    waterMesh.frustumCulled = false;
  }

  // ---------- low grass ----------
  // Ankle-high blades over every open grass tile. Each blade is one triangle; they are merged into a mesh per
  // block of the map, so the GPU draws a few dozen meshes and skips the blocks off screen. Their normals point
  // straight up, so they light just like the ground under them, and their tips sway in the wind in the shader.
  const grassTime = { value: 0 };
  const GRASS_COL = { grass: '#4c8a3a', forest: '#447a33', upland: '#6a9440', heath: '#5a7e3c' };
  function buildGrass() {
    if (WORLD) return; // (none on the world yet)
    // a few clump shapes, each a fan of blades; the meadow is thousands of copies of them, turned, sized and
    // tinted one by one (instancing), so a dense carpet costs little memory and few draw calls
    const lowEnd = (navigator.maxTouchPoints || 0) > 0, per = lowEnd ? 7 : 11, CX = 20, CZ = 16;
    const clumps = [0, 1, 2].map(v => {
      const rand = Art.rng(v * 977 + 5), pos = [], col = [], tip = [], nb = 9 + v * 2;
      for (let i = 0; i < nb; i++) {
        const r = Math.sqrt(rand()) * .17, t = rand() * Math.PI * 2, px = Math.cos(t) * r, pz = Math.sin(t) * r;
        const h = .09 + rand() * .11, w = .026 + rand() * .02, a = (rand() - .5) * 2.2, ca = Math.cos(a) * w, sa = Math.sin(a) * w;
        const lx = px * .5 + (rand() - .5) * .08, lz = pz * .5 + (rand() - .5) * .06 - .05;
        pos.push(px - ca, 0, pz + sa, px + ca, 0, pz - sa, px + lx, h, pz + lz);
        const b = .76 + rand() * .1, tp = .25 + rand() * .3; // dark at the root, light yellow-green at the tip
        col.push(b, b, b, b, b, b, 1 + tp * .35, 1 + tp * .5, 1 - tp * .1);
        tip.push(0, 0, h / .2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
      const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
      g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      return g;
    });
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = grassTime;
      sh.vertexShader = 'uniform float uTime;\nattribute float tip;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvec2 wp = instanceMatrix[3].xz + position.xz;\nfloat ph = wp.x * .7 + wp.y * .45;\n' +
        'transformed.x += tip * (sin(uTime * 1.6 + ph) * .028 + sin(uTime * 3.7 + ph * 2.3) * .009);\n' +
        'transformed.z += tip * sin(uTime * 1.3 + ph * 1.2) * .014;');
    // both sides of a blade face the sky, so the back of a blade is lit like its front instead of going black
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    const blocked = (x, y) => { const t = World.get(x, y); return t === T.WALL || t === T.VOID; };
    const c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    for (let bz = 0; bz < World.H; bz += CZ) for (let bx = 0; bx < World.W; bx += CX) {
      const sets = [[], [], []];
      for (let y = bz; y < Math.min(World.H, bz + CZ); y++) for (let x = bx; x < Math.min(World.W, bx + CX); x++) {
        const t = World.get(x, y); if (blendT(t) < 0 || World.obj(x, y)) continue;
        if (blocked(x - 1, y) || blocked(x + 1, y) || blocked(x, y - 1) || blocked(x, y + 1)) continue;
        const rand = Art.rng(x * 7919 + y * 104729 + 17);
        const pt = Math.sin(x * .21 + 1.3) + Math.sin(y * .17) + Math.sin((x - y) * .11 + .5), k = 1 + Math.max(-1, Math.min(1, pt * .5)) * .1;
        const n = t === T.FLOWER ? per >> 1 : per, edge = !GRASSY(t) || [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => grassCorners()[(y + b) * (World.W + 1) + x + a] < 1);
        if (!GRASSY(t) && t === T.WATER) continue;
        // clumps on a jittered grid, so the tile is covered evenly with no bald patches
        const gn = Math.ceil(Math.sqrt(n));
        for (let i = 0; i < n; i++) {
          const px = x - .5 + ((i % gn) + .15 + rand() * .7) / gn, pz = y - .5 + (Math.floor(i / gn) % gn + .15 + rand() * .7) / gn;
          if (edge && grassAt(px, pz) < .55) continue;
          const tn = x < World.LW ? grassTint(px, pz, _gt) : null, sc = (.8 + rand() * .45) * (tn ? 1 + .15 * tn.up - .1 * tn.f + .2 * tn.fen : 1);
          // the meadow is uneven: patches of long grass (two or three times as tall) drift across it, and here and
          // there a tall tuft; along paths and edges it stays short, as if trodden
          const pn = Math.sin(px * .31 + 1.7) * Math.sin(pz * .27 + .4) + Math.sin((px + pz) * .13 + 2.1) * .6 + Math.sin(px * .9 - pz * .7) * .25;
          let hm = 1 + Math.max(0, pn - .15) * 1.5 + (rand() < .07 ? .9 + rand() * .8 : 0);
          if (tn && tn.fen > .3) hm *= 1 + tn.fen * (.6 + rand() * .9); // (rank sedge in the fen)
          if (edge) hm = Math.min(hm, 1.15);
          Q.setFromAxisAngle(UP, (rand() - .5) * 1.1); V.set(px, heightAt(px, pz) - .01, pz); S.set(sc, sc * (.85 + rand() * .3) * hm, sc);
          M.compose(V, Q, S);
          c.set(GRASS_COL.grass).multiplyScalar(k * (.94 + rand() * .12)); if (tn) { c.r *= tn[0]; c.g *= tn[1]; c.b *= tn[2]; }
          sets[Math.floor(rand() * 3)].push(M.clone(), c.clone());
        }
      }
      sets.forEach((list, v) => {
        if (!list.length) return;
        const m = new THREE.InstancedMesh(clumps[v], mat, list.length / 2);
        for (let i = 0; i < list.length; i += 2) { m.setMatrixAt(i / 2, list[i]); m.setColorAt(i / 2, list[i + 1]); }
        m.computeBoundingSphere(); m.boundingSphere.radius += .3;
        m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.ground = true; scene.add(m);
      });
    }
  }

  // ---------- cobblestones ----------
  // Every cobbled tile is paved with real stones: low blocks with bevelled tops, laid in staggered rows on a
  // grid that runs across the whole square, so the courses line up from tile to tile. Merged per block of the map.
  const COBBLE_COL = ['#a59a88', '#988d7b', '#b0a592', '#9d917f', '#8f8676', '#aa9f8a'];
    // stone shadows: uSun is how far a shadow reaches across the ground per unit of height, away from the sun
  const cobSun = { value: new THREE.Vector2() };
  const cobShadowMat = new THREE.MeshBasicMaterial({ color: 0x1a140c, transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  cobShadowMat.onBeforeCompile = sh => {
    sh.uniforms.uSun = cobSun;
    sh.vertexShader = 'uniform vec2 uSun;\nattribute vec3 cs;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvec2 d = uSun * cs.z;\ntransformed.x += cs.x > .5 ? max(0., d.x) : min(0., d.x);\ntransformed.z += cs.y > .5 ? max(0., d.y) : min(0., d.y);');
  };
  function buildCobbles() {
    if (WORLD) return;
    const CX = 20, CZ = 16, ROWS = 4, SW = .3, mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = sh => wetShader(sh, true);
    const isC = (x, y) => World.get(x, y) === T.COBBLE, c = new THREE.Color(), c2 = new THREE.Color();
    for (let bz = 0; bz < World.H; bz += CZ) for (let bx = 0; bx < World.W; bx += CX) {
      const pos = [], col = [], spos = [], scs = [];
      const quad = (a, b2, c3, d, cc) => { pos.push(...a, ...b2, ...c3, ...a, ...c3, ...d); for (let i = 0; i < 6; i++) col.push(cc.r, cc.g, cc.b); };
      for (let y = bz; y < Math.min(World.H, bz + CZ); y++) for (let x = bx; x < Math.min(World.W, bx + CX); x++) {
        if (!isC(x, y)) continue;
        const o = World.obj(x, y); if (o && SOLID.has(o.t)) continue;
        // the tile's edges: stones stop short of grass and paths, and run on into the next cobbled tile
        const x0 = x - .5 + (isC(x - 1, y) ? 0 : .04), x1 = x + .5 - (isC(x + 1, y) ? 0 : .04);
        for (let r = 0; r < ROWS; r++) {
          const gr = y * ROWS + r, z0 = y - .5 + r / ROWS + .018, z1 = y - .5 + (r + 1) / ROWS - .018;
          if (r === 0 && !isC(x, y - 1) && z0 < y - .46) continue;
          const off = (gr % 2) * SW / 2 + (hash(gr, 7) % 5) * .02;
          for (let k = Math.floor((x - .5 - off) / SW); k * SW + off < x + .5; k++) {
            const sx0 = k * SW + off, mid = sx0 + SW / 2;
            if (mid < x - .5 || mid >= x + .5) continue; // each stone belongs to the tile its middle is in
            const rnd = hash(k * 31 + 7, gr * 17 + 3);
            if (rnd % 29 === 0) continue; // the odd stone is missing
            let a0 = sx0 + .018 + (rnd % 3) * .008, a1 = sx0 + SW - .018 - ((rnd >> 3) % 3) * .008;
            a0 = Math.max(a0, x0); a1 = Math.min(a1, x1); if (a1 - a0 < .07) continue;
            const b0 = z0 + ((rnd >> 5) % 2) * .01, b1 = z1 - ((rnd >> 6) % 2) * .01;
            const g0 = heightAt((a0 + a1) / 2, (b0 + b1) / 2) - .005, top = g0 + .035 + ((rnd >> 7) % 4) * .006, bv = .028;
            c.set(COBBLE_COL[(rnd >> 9) % COBBLE_COL.length]).multiplyScalar(.94 + ((rnd >> 12) % 8) * .015);
            const T0 = [a0 + bv, top, b0 + bv], T1 = [a1 - bv, top, b0 + bv], T2 = [a1 - bv, top, b1 - bv], T3 = [a0 + bv, top, b1 - bv];
            const B0 = [a0, g0, b0], B1 = [a1, g0, b0], B2 = [a1, g0, b1], B3 = [a0, g0, b1];
            // its shadow: the footprint on the mortar, stretched away from the sun in the shader
            const sy = g0 + .003, hh = top - g0, sh = [[a0, b0, 0, 0], [a1, b0, 1, 0], [a1, b1, 1, 1], [a0, b1, 0, 1]];
            for (const q of [0, 2, 1, 0, 3, 2]) { const v = sh[q]; spos.push(v[0], sy, v[1]); scs.push(v[2], v[3], hh); }
            quad(T3, T2, T1, T0, c2.copy(c).multiplyScalar(1.06));         // top, catching the light
            quad(B3, B2, T2, T3, c2.copy(c).multiplyScalar(.9));           // south face, towards the camera
            quad(B1, B0, T0, T1, c2.copy(c).multiplyScalar(.7));           // north face
            quad(B2, B1, T1, T2, c2.copy(c).multiplyScalar(.8));           // east
            quad(B0, B3, T3, T0, c2.copy(c).multiplyScalar(.8));           // west
          }
        }
      }
      if (!pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.ground = true; scene.add(m);
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(spos, 3)); sg.setAttribute('cs', new THREE.Float32BufferAttribute(scs, 3));
      sg.boundingSphere = g.boundingSphere.clone(); sg.boundingSphere.radius += .3;
      const sm = new THREE.Mesh(sg, cobShadowMat); sm.matrixAutoUpdate = false; sm.renderOrder = 1; scene.add(sm);
    }
  }

  // ---------- walls, roofs and signs ----------
  // walls and doorways stand well over a person's head (people are about 1.2 tall, a bit less in the close views)
  const WALL_H = 2, DOOR_H = 1.55, CAVE_H = .85, WALL_STUB = .2, PEOPLE_K = .82;
  // how the house you're in is cut away: 0 Cut (the near side), 1 Up (all walls up), 2 Low (all walls low)
  let wallMode = +localStorage.getItem('emberhollow-walls') || 0, wallsSet = null; // wallsSet: changes it (the Menu tab's Walls option, or C)
  // (once, everyone goes back to Cut: the button sits by the compass and was easy to knock onto Up by mistake)
  if (!localStorage.getItem('emberhollow-walls-reset')) { wallMode = 0; localStorage.setItem('emberhollow-walls', 0); localStorage.setItem('emberhollow-walls-reset', 1); }
  function wallCanvas(kind, win) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 24; const g = c.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const rand = Art.rng(kind.length * 7 + (win ? 3 : 0));
    if (kind === 'stone' || kind === 'stoneup') {
      // the mortar bed: the stones themselves are real blocks laid over it (see wallRelief)
      r(0, 0, 16, 24, '#66626e');
      for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) if (rand() < .18) r(x, y, 1, 1, rand() < .5 ? '#5d5965' : '#716d79');
    } else if (kind === 'wood') {
      r(0, 0, 16, 24, '#e4d6b2'); for (let i = 0; i < 20; i++) r(Math.floor(rand() * 16), Math.floor(rand() * 24), 1, 1, '#d6c6a0');
      r(0, 0, 16, 2, '#7d5230'); r(0, 21, 16, 3, '#6b4423'); r(0, 0, 2, 24, '#7d5230'); r(14, 0, 2, 24, '#6b4423'); r(0, 11, 16, 1, '#8a5a2b');
    } else if (kind === 'woodup') {
      // the upper floor: whitewashed plaster between dark timber beams
      r(0, 0, 16, 24, '#efe6cf'); for (let i = 0; i < 18; i++) r(Math.floor(rand() * 16), Math.floor(rand() * 24), 1, 1, '#e2d7bc');
      r(0, 0, 16, 2, '#5a3a1e'); r(0, 21, 16, 3, '#4a2e18'); r(0, 0, 2, 24, '#5a3a1e'); r(14, 0, 2, 24, '#5a3a1e');
    } else {
      r(0, 0, 16, 24, '#4f4659');
      for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) if (rand() < .22) r(x, y, 1, 1, rand() < .5 ? '#5d5368' : '#3e3747');
      r(3, 4, 1, 6, '#2c2733'); r(10, 12, 1, 7, '#2c2733'); r(6, 18, 4, 1, '#2c2733');
    }
    if (win && kind.endsWith('up')) { r(5, 7, 6, 8, '#5a3a1e'); r(6, 8, 4, 6, '#3a4a6a'); r(6, 8, 2, 2, '#9fc0e8'); r(7, 8, 1, 6, '#5a3a1e'); r(6, 10, 4, 1, '#5a3a1e'); }
    else if (win) { r(4, 6, 8, 9, '#5a3a1e'); r(5, 7, 6, 7, '#3a4a6a'); r(5, 7, 3, 3, '#9fc0e8'); r(7, 7, 1, 7, '#5a3a1e'); r(5, 10, 6, 1, '#5a3a1e'); r(3, 15, 10, 1, '#8a5a2b'); }
    return c;
  }
  function capCanvas(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    let n = kind.length * 977 + 13; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    // wall tops are dark, so when the near walls are cut away the outline of the rooms (and the gaps of the doors) stands out
    if (kind === 'wood') {
      // the tops of timber beams: uneven wood grain, a knot or two and the odd crack, not straight stripes
      r(0, 0, 16, 16, '#3e2814');
      for (let i = 0; i < 14; i++) { const y = (rnd() * 16) | 0, x = (rnd() * 12) | 0; r(x, y, 2 + ((rnd() * 5) | 0), 1, rnd() < .5 ? '#352211' : '#47301a'); }
      r(4, 5, 2, 2, '#2a1a0c'); r(4, 5, 1, 1, '#3a2512'); r(11, 11, 2, 2, '#2a1a0c');
      r(0, 7, 3, 1, '#2a1a0c'); r(13, 2, 3, 1, '#2a1a0c');
    } else {
      // stone and dungeon tops: rough laid blocks with dark mortar, each block a slightly different shade
      const base = kind === 'stone' ? ['#4c4854', '#46424e', '#524e5a'] : ['#1c1820', '#201c25', '#18151c'], mortar = kind === 'stone' ? '#34313b' : '#100e13';
      r(0, 0, 16, 16, mortar);
      const rows = [[0, 5, [0, 6, 11]], [5, 6, [3, 9]], [11, 5, [0, 5, 12]]];
      for (const [y, h, xs] of rows) xs.forEach((x0, i) => { const x1 = i + 1 < xs.length ? xs[i + 1] : 16 + (xs[0] || 0);
        r(x0 + 1, y + 1, x1 - x0 - 1, h - 1, base[(rnd() * 3) | 0]); if (x1 > 16) r(0, y + 1, x1 - 16 - 1, h - 1, base[(rnd() * 3) | 0]); });
      for (let i = 0; i < 10; i++) r((rnd() * 16) | 0, (rnd() * 16) | 0, 1, 1, kind === 'stone' ? '#5a5664' : '#2a2530');
    }
    return c;
  }
  const wallMats = {}, windowMats = [];
  // the window panes on their own, to light them up at night
  function windowGlow(up) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 24; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 16, 24); g.fillStyle = '#fff';
    if (up) { g.fillRect(6, 8, 1, 2); g.fillRect(8, 8, 2, 2); g.fillRect(6, 11, 1, 3); g.fillRect(8, 11, 2, 3); }
    else { g.fillRect(5, 7, 2, 3); g.fillRect(8, 7, 3, 3); g.fillRect(5, 11, 2, 3); g.fillRect(8, 11, 3, 3); }
    return c;
  }
  function sideMat(kind, win, double) {
    const side = new THREE.MeshLambertMaterial({ map: tex(wallCanvas(kind, win)), side: double ? THREE.DoubleSide : THREE.FrontSide });
    if (win) { side.emissiveMap = tex(windowGlow(kind.endsWith('up'))); side.emissive = new THREE.Color(0xffb050); side.emissiveIntensity = 0; windowMats.push(side); }
    return side;
  }
  function wallMat(kind, win) {
    const k = kind + win;
    if (!wallMats[k]) { const side = sideMat(kind, win), cap = new THREE.MeshLambertMaterial({ map: tex(capCanvas(kind.replace('up', ''))) }); wallMats[k] = [side, side, cap, cap, side, side]; }
    return wallMats[k];
  }
  const cylMats = {};
  const cylMat = (kind, win) => cylMats[kind + win] || (cylMats[kind + win] = sideMat(kind, win, true));
  // Each wall tile is a box. Walls facing the camera are kept in their own group so they can be cut away.
  // (their shadows are cast by one merged block per group instead of box by box: a textured box is six draws in every
  // shadow pass, and a town has hundreds of them. The block draws nothing on screen, only into the shadows, and it
  // sits in the same group, so a cut-away wall takes its shadow with it)
  const SHADOW_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function wallBoxes(list, h, kind, parent) {
    const SB = new Builder(); SB.noFix = true;
    for (const [x, y, win] of list) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), wallMat(kind, win));
      m.position.set(x, h / 2, y); m.receiveShadow = true; parent.add(m); SB.box('#000', x, h / 2, y, 1, h, 1);
    }
    if (list.length) { const sm = new THREE.Mesh(SB.geometry(), SHADOW_ONLY); sm.castShadow = true; sm.receiveShadow = false; sm.renderOrder = -5; parent.add(sm); }
  }
  // A textured box (a wall tile, a piece round a window) has a material per face, so on its own it is six draws. Boxes
  // side by side in one group that share a material set are joined into one mesh with a draw per material (the sides
  // and the tops: two), which takes a busy town from hundreds of wall draws a frame to a few dozen. Each stays in its
  // own group, so cut-away walls still go as before
  const _nm = new THREE.Matrix3();
  function mergeTextured(root) {
    const parents = []; root.traverse(o => { if (o.children.length > 1) parents.push(o); });
    for (const par of parents) {
      const by = new Map();
      for (const m of par.children) if (m.isMesh && !m.isInstancedMesh && Array.isArray(m.material) && m.geometry.groups.length && !m.children.length) {
        if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); }
      for (const [mats, list] of by) {
        // (a box alone in its group, such as a wall tile of the split copy, still goes from six draws to two)
        if (list.length < 2 && new Set(mats).size === list[0].geometry.groups.length) continue;
        const uniq = [...new Set(mats)], buf = uniq.map(() => ({ p: [], n: [], u: [] }));
        for (const m of list) {
          m.updateMatrix(); _nm.getNormalMatrix(m.matrix);
          const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
          for (const gr of g.groups) { const b = buf[uniq.indexOf(mats[gr.materialIndex])];
            for (let k = gr.start; k < gr.start + gr.count; k++) { const i = I ? I.getX(k) : k;
              _rv.fromBufferAttribute(P, i).applyMatrix4(m.matrix); b.p.push(_rv.x, _rv.y, _rv.z);
              _rv.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); b.n.push(_rv.x, _rv.y, _rv.z);
              b.u.push(U.getX(i), U.getY(i)); } }
          par.remove(m); g.dispose();
        }
        const geo = new THREE.BufferGeometry(); let p = [], n = [], u = [], at = 0;
        buf.forEach((b, j) => { p = p.concat(b.p); n = n.concat(b.n); u = u.concat(b.u); geo.addGroup(at, b.p.length / 3, j); at += b.p.length / 3; });
        geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        const out = new THREE.Mesh(geo, uniq); out.castShadow = list.some(m => m.castShadow); out.receiveShadow = true; par.add(out);
      }
      // small flat pieces marked to be joined (window glass, roof slopes and gable ends): those in one group that share a
      // material and the same set of attributes become one mesh, one draw
      const same = new Map();
      for (const m of par.children) if (m.isMesh && m.userData.join && !m.children.length) {
        const k = m.material.uuid + '|' + Object.keys(m.geometry.attributes).sort().join() + '|' + m.castShadow + m.receiveShadow;
        if (!same.has(k)) same.set(k, []); same.get(k).push(m); }
      for (const list of same.values()) {
        if (list.length < 2) continue;
        const names = Object.keys(list[0].geometry.attributes), arr = {}; for (const a of names) arr[a] = [];
        for (const m of list) {
          m.updateMatrix(); _nm.getNormalMatrix(m.matrix);
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
          for (const a of names) { const A = g.attributes[a], out = arr[a];
            for (let i = 0; i < A.count; i++) {
              if (a === 'position') { _rv.fromBufferAttribute(A, i).applyMatrix4(m.matrix); out.push(_rv.x, _rv.y, _rv.z); }
              else if (a === 'normal') { _rv.fromBufferAttribute(A, i).applyMatrix3(_nm).normalize(); out.push(_rv.x, _rv.y, _rv.z); }
              else for (let c = 0; c < A.itemSize; c++) out.push(A.array[i * A.itemSize + c]); } }
          par.remove(m); m.geometry.dispose(); if (g !== m.geometry) g.dispose();
        }
        const geo = new THREE.BufferGeometry(); for (const a of names) geo.setAttribute(a, new THREE.Float32BufferAttribute(arr[a], list[0].geometry.attributes[a].itemSize));
        const out = new THREE.Mesh(geo, list[0].material); out.castShadow = list[0].castShadow; out.receiveShadow = list[0].receiveShadow;
        out.renderOrder = list[0].renderOrder; out.userData.keepShadow = list.some(m => m.userData.keepShadow); par.add(out);
      }
    }
  }
  // ---------- windows: a real opening through the wall, with a glazed casement set in the middle of its thickness ----------
  const glassMat = new THREE.MeshLambertMaterial({ color: 0xcfe6f7, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, emissive: 0xffb050, emissiveIntensity: 0 });
  windowMats.push(glassMat);
  // a box cut from a wall tile, its texture placed by where it sits in the tile so the pieces line up like one wall
  function wallPiece(w, h, d, cx, cy, cz, y0, H) {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(cx, cy, cz);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
      if (ny > .5) U.setXY(i, px + .5, pz + .5); else if (nx > .5) U.setXY(i, pz + .5, (py - y0) / H); else U.setXY(i, px + .5, (py - y0) / H);
    }
    return g;
  }
  // one storey of a wall tile (from y0 to y1) with a window through it. alongX: the wall runs east-west.
  function windowTile(x, z, y0, y1, kind, alongX, parent, D, up) {
    const H = y1 - y0, sill = y0 + (up ? .18 : .42), top = y1 - (up ? .2 : .36), ow = up ? .44 : .52, mat = wallMat(kind, 0);
    // pieces in wall-local terms: a = along the wall, then turned to the tile's own axes
    const piece = (a0, a1, b0, b1) => { const w = a1 - a0, h = b1 - b0, ca = (a0 + a1) / 2, cy = (b0 + b1) / 2;
      const m = new THREE.Mesh(alongX ? wallPiece(w, h, 1, ca, cy, 0, y0, H) : wallPiece(1, h, w, 0, cy, ca, y0, H), mat);
      m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; parent.add(m); };
    piece(-.5, .5, y0, sill); piece(-.5, .5, top, y1); piece(-.5, -ow / 2, sill, top); piece(ow / 2, .5, sill, top);
    // the glass, then its frame and glazing bars, all in the middle of the wall's thickness
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(ow, top - sill), glassMat); glass.position.set(x, (sill + top) / 2, z); if (!alongX) glass.rotation.y = Math.PI / 2; glass.userData.join = true; parent.add(glass);
    const fc = kind.startsWith('stone') ? '#7d5230' : '#6b4423', bx = (a, y, w, h, d) => alongX ? D.box(fc, x + a, y, z, w, h, d) : D.box(fc, x, y, z + a, d, h, w);
    const fw = .045, cyy = (sill + top) / 2;
    bx(0, sill + fw / 2, ow, fw, .1); bx(0, top - fw / 2, ow, fw, .1); bx(-ow / 2 + fw / 2, cyy, fw, top - sill, .1); bx(ow / 2 - fw / 2, cyy, fw, top - sill, .1);
    bx(0, cyy, .03, top - sill, .06); bx(0, cyy + (up ? 0 : .03), ow, .03, .06);
    // a sill that juts out a little on both faces
    if (alongX) D.box(kind.startsWith('stone') ? '#8b8a94' : '#7d5230', x, sill - .02, z, ow + .14, .05, 1.12); else D.box(kind.startsWith('stone') ? '#8b8a94' : '#7d5230', x, sill - .02, z, 1.12, .05, ow + .14);
  }
  const signWood = new THREE.MeshLambertMaterial({ color: 0x4a2e18 }), signPlane = new THREE.PlaneGeometry(.47, .5);
  const doorLeaves = [], houses = [], signBoards = [], lintelMat = new THREE.MeshLambertMaterial({ color: 0x5a3a1e });
  function roofTex(color) {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), rand = Art.rng(color.length * 31);
    g.fillStyle = color; g.fillRect(0, 0, 16, 16);
    g.fillStyle = Art.shade(color, -.28); for (let y = 3; y < 16; y += 4) { g.fillRect(0, y, 16, 1); for (let x = (y / 4 % 2) * 4 + 1; x < 16; x += 8) g.fillRect(x, y - 3, 1, 3); }
    for (let i = 0; i < 18; i++) { g.fillStyle = rand() < .5 ? Art.shade(color, .18) : Art.shade(color, -.12); g.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 2, 1); }
    return tex(c, true);
  }
  // Houses are built tile by tile from the building's outline: walls (taller where a part is taller, with a
  // timber-framed upper floor on wooden houses), round towers as curved walls, a roof for each part, a door,
  // window boxes, porches and chimneys. Walls facing the camera go in their own group so they can be lowered.
  // Roof shingles: each course of tiles lies on the slope with its lower edge (the butt) standing proud, so every
  // course overlaps the one below like a real tiled roof. One quad on top and one lip per tile, coloured tile by tile.
  function shingleSlope(S, color, ridgeX, a0, a1, e, H0, m, H1) {
    const dE = m - e, L = Math.hypot(dE, H1 - H0), du = dE / L, dv = (H1 - H0) / L, nu = -dv * Math.sign(dE), nv = Math.abs(du);
    const P = (a, t, lift) => { const u = e + du * t + nu * lift, y = H0 + dv * t + nv * lift; return ridgeX ? [a, y, u] : [u, y, a]; };
    const want = ridgeX ? [0, nv, nu] : [nu, nv, 0], base = new THREE.Color(color), c = new THREE.Color();
    const tri = (A, B, C, col, n) => {
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const t = B; B = C; C = t; }
      S.p.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) S.c.push(col.r, col.g, col.b);
    };
    const quad = (A, B, C, D, col, n) => { tri(A, B, C, col, n); tri(A, C, D, col, n); };
    const CL = .25, TW = .3, gap = .018, down = ridgeX ? [0, -dv, -du] : [-du, -dv, 0];
    const lip = [down[0] + want[0] * .6, down[1] + want[1] * .6, down[2] + want[2] * .6];
    for (let k = 0, t0 = 0; t0 < L - .03; k++, t0 += CL) {
      const t1 = Math.min(L - .01, t0 + CL + .05), off = (k % 2) * TW / 2;
      for (let j = Math.floor((a0 - off) / TW); j * TW + off < a1; j++) {
        const b0 = Math.max(a0, j * TW + off + gap / 2), b1 = Math.min(a1, (j + 1) * TW + off - gap / 2); if (b1 - b0 < .04) continue;
        const hv = hash(j * 7 + 3, k * 13 + Math.round(e * 10));
        c.copy(base).multiplyScalar(.86 + (hv % 7) * .035);
        const lb = .036 + (hv >> 4) % 3 * .006, lt = .008;
        quad(P(b0, t0, lb), P(b1, t0, lb), P(b1, t1, lt), P(b0, t1, lt), c, want);            // the tile's face
        quad(P(b0, t0, 0), P(b1, t0, 0), P(b1, t0, lb), P(b0, t0, lb), c.multiplyScalar(.62), lip); // its butt edge
      }
    }
  }
  // The same shingles on a pointed roof (a tower's cone or a spire): each flat facet, from a base edge up to the
  // apex, is tiled in courses that narrow as they climb, staggered course to course.
  function shinglePoly(S, color, corners, y0, apex) {
    const base = new THREE.Color(color), c = new THREE.Color(), V = (a, b2, t) => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t, a[2] + (b2[2] - a[2]) * t];
    const tri = (A, B, C, col, n) => {
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { const t = B; B = C; C = t; }
      S.p.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) S.c.push(col.r, col.g, col.b);
    };
    const quad = (A, B, C, D, col, n) => { tri(A, B, C, col, n); tri(A, C, D, col, n); };
    for (let k = 0; k < corners.length; k++) {
      const C0 = [corners[k][0], y0, corners[k][1]], C1 = [corners[(k + 1) % corners.length][0], y0, corners[(k + 1) % corners.length][1]];
      const ex = C1[0] - C0[0], ez = C1[2] - C0[2], ax = apex[0] - C0[0], ay = apex[1] - C0[1], az = apex[2] - C0[2];
      let n = [-ez * ay, ez * ax - ex * az, ex * ay]; if (n[1] < 0) n = n.map(v => -v); const nl = Math.hypot(...n); n = n.map(v => v / nl);
      const mid = V(C0, C1, .5), Ls = Math.hypot(apex[0] - mid[0], apex[1] - mid[1], apex[2] - mid[2]), EL = Math.hypot(ex, ez);
      const P = (sv, f, lift) => { const q = V(V(C0, C1, sv), apex, f); return [q[0] + n[0] * lift, q[1] + n[1] * lift, q[2] + n[2] * lift]; };
      const down = [mid[0] - apex[0], mid[1] - apex[1], mid[2] - apex[2]].map(v => v / Ls), lip = down.map((v, i) => v + n[i] * .6);
      for (let r = 0, f0 = 0; f0 < 1; r++, f0 += .25 / Ls) {
        const len = EL * (1 - f0); if (len < .09) break;
        const f1 = Math.min(1 - .02, f0 + .3 / Ls), cnt = Math.max(1, Math.round(len / .3)), off = (r % 2) * .5 / cnt, g = .009 / Math.max(.05, len) * 2;
        for (let j = -1; j < cnt; j++) {
          const s0 = Math.max(0, (j + off) / cnt + g), s1 = Math.min(1, (j + 1 + off) / cnt - g); if (s1 - s0 < .04 / len) continue;
          const hv = hash(k * 31 + j * 7 + 5, r * 13 + Math.round(y0 * 10));
          c.copy(base).multiplyScalar(.86 + (hv % 7) * .035);
          const lb = .034 + (hv >> 4) % 3 * .005, lt = .008;
          quad(P(s0, f0, lb), P(s1, f0, lb), P(s1, f1, lt), P(s0, f1, lt), c, n);
          quad(P(s0, f0, 0), P(s1, f0, 0), P(s1, f0, lb), P(s0, f0, lb), c.multiplyScalar(.62), lip);
        }
      }
    }
  }
  // Walls get the same treatment as the ground: real relief over the painted texture. Stone walls are laid in
  // raised blocks, coursed so the joints carry on from tile to tile; timber houses get posts, rails, a top plate
  // and braces standing proud of the plaster. Built on every face that looks into a room or out of doors.
  const STONE_COL = ['#a29daa', '#958f9c', '#9b96a2', '#aaa4b0', '#8c8794', '#a09a92'];
  function wallRelief(R, x, y, kind, y0, y1, win, up, faceOk, runOn) {
    const stone = kind.startsWith('stone'), H = y1 - y0, sill = y0 + (up ? .18 : .42), top = y1 - (up ? .2 : .36), ow = up ? .44 : .52, hole = ow / 2 + .08;
    for (let d = 0; d < 4; d++) {
      const dx = DX[d], dz = DY[d]; if (!faceOk(x + dx, y + dz)) continue;
      const ax = dz !== 0, At = ax ? x : y, fx = x + dx * .5, fz = y + dz * .5;
      const put = (u0, u1, v0, v1, pr, col, tilt) => {
        if (u1 - u0 < .02) return;
        const c = At + (u0 + u1) / 2;
        if (tilt) { const L = Math.hypot(u1 - u0, v1 - v0), ang = Math.atan2(v1 - v0, u1 - u0);
          if (ax) R.box(col, c, (v0 + v1) / 2, fz + dz * pr / 2, L, .07, pr, 0, 0, ang); else R.box(col, fx + dx * pr / 2, (v0 + v1) / 2, c, pr, .07, L, 0, -ang, 0); return; }
        if (ax) R.box(col, c, (v0 + v1) / 2, fz + dz * pr / 2, u1 - u0, v1 - v0, pr); else R.box(col, fx + dx * pr / 2, (v0 + v1) / 2, c, pr, v1 - v0, u1 - u0);
      };
      // a span along the face, skipping the window opening when it crosses one
      const span = (u0, u1, v0, v1, pr, col) => {
        if (win && v1 > sill - .06 && v0 < top + .03) { put(u0, Math.min(u1, -hole), v0, v1, pr, col); put(Math.max(u0, hole), u1, v0, v1, pr, col); }
        else put(u0, u1, v0, v1, pr, col);
      };
      // does the same face carry on into the next tile along (so a post or block joins up rather than stops)?
      const prevOn = runOn(x - (ax ? 1 : 0), y - (ax ? 0 : 1), dx, dz), nextOn = runOn(x + (ax ? 1 : 0), y + (ax ? 0 : 1), dx, dz);
      if (stone) {
        const n = Math.max(1, Math.round(H / .24)), rh = H / n, L = .42, g = .022;
        for (let r = 0; r < n; r++) {
          const gr = Math.round((y0 + r * rh) / .24), off = (gr % 2) * L / 2, v0 = y0 + r * rh + g / 2, v1 = y0 + (r + 1) * rh - g / 2;
          for (let k = Math.floor((At - .5 - off) / L); k * L + off < At + .5; k++) {
            const hv = hash(k * 13 + gr * 7 + 101, (ax ? y : x) * 3 + d + 57);
            let a0 = k * L + off + g / 2, a1 = (k + 1) * L + off - g / 2;
            a0 = Math.max(a0, At - (prevOn ? .5 : .5)); a1 = Math.min(a1, At + .5);
            span(a0 - At, a1 - At, v0, v1, .022 + (hv % 4) * .005, STONE_COL[(hv >> 3) % STONE_COL.length]);
          }
        }
      } else {
        const col = up ? '#4a2e18' : '#6b4423', pr = .035, pw = .07;
        // posts where the tiles meet (shared by the two), and at the end of a run
        put(prevOn ? -.5 - pw : -.5, -.5 + pw, y0 + (up ? .04 : .28), y1, pr + .005, col);
        if (!nextOn) put(.5 - pw, .5, y0 + (up ? .04 : .28), y1, pr + .005, col);
        put(-.5 + pw, .5 - (nextOn ? 0 : pw), y1 - .08, y1, pr, col);             // top plate
        if (!up) span(-.5 + pw, .5 - (nextOn ? 0 : pw), .73, .79, pr - .008, col); // middle rail
        else if (!win) put(-.5 + pw + .02, .5 - pw - .02, y1 - .1, y0 + .08, pr - .01, col, true); // a brace across the panel
      }
    }
  }
  const TAU = Math.PI * 2;
  // A house is built twice. Seen from outside, its walls are a few merged meshes (cheap to draw). When you walk up to it,
  // a second copy is built with every wall tile and tower slice as a piece of its own (split), so the cutaway can lower
  // each piece by itself: the ones on the camera's side of you drop to a low stub, the ones behind you stay up, from
  // any camera angle. K(key, x, z) names the piece a part belongs to and remembers where that piece stands.
  // what hangs on a shop's peg rails, by its sign: each draws one thing hanging from a peg tip at (x, y, z)
  const TALL_FURN = new Set(['shelf', 'cupboard', 'rack', 'range', 'furnace', 'fireplace', 'hiderack', 'bunk', 'potshelf', 'dryrack', 'loom']);
  const hang = (D, x, y, z, w, h, col) => D.box('#c9b98a', x, y - .03, z, .012, .06, .012).box(col, x, y - .06 - h / 2, z, w, h, .04);
  const PEG_GOODS = {
    bag: [(D, x, y, z) => D.add(CYL12, '#c9b98a', M(x, y - .14, z, .17, .05, .17, 0, Math.PI / 2)),             // a coil of rope
      (D, x, y, z) => hang(D, x, y, z, .06, .08, '#6b4423').box('#a8b0b8', x, y - .26, z, .09, .22, .01),         // a saw
      (D, x, y, z) => hang(D, x, y, z, .1, .14, '#2a2622').box('#ffd890', x, y - .13, z + .01, .07, .08, .07),    // a lantern
      (D, x, y, z) => hang(D, x, y, z, .14, .12, '#a87a46')],                                                      // a basket
    meat: [(D, x, y, z) => hang(D, x, y, z, .16, .02, '#3a3a40').add(CYL12, '#2a2a30', M(x, y - .2, z, .16, .02, .16, 0, Math.PI / 2)), // a pan
      (D, x, y, z) => hang(D, x, y, z, .02, .2, '#8a8a92').add(ICO, '#8a8a92', M(x, y - .28, z, .06, .04, .06)), // a ladle
      (D, x, y, z) => { for (let i = 0; i < 4; i++) D.add(ICO, i % 2 ? '#d8b878' : '#c8a060', M(x + (i % 2 - .5) * .04, y - .08 - i * .07, z, .06, .06, .06)); }, // onions
      (D, x, y, z) => hang(D, x, y, z, .04, .04, '#c9b98a').add(ICO, '#a8503a', M(x, y - .22, z, .12, .17, .09))], // a ham
    shroom: [(D, x, y, z) => { for (let i = 0; i < 5; i++) D.box(['#6a8a3a', '#8aa04a', '#7a6a3a'][i % 3], x + (i - 2) * .02, y - .14, z, .02, .2, .02, 0, 0, (i - 2) * .15); D.box('#c9b98a', x, y - .05, z, .05, .03, .03); }],
    fish: [(D, x, y, z) => { for (let i = 0; i < 3; i++) D.box('#8a7a5a', x, y - .1 - i * .08, z, .16 - i * .02, .01, .01); D.add(ICO, '#e85a3a', M(x, y - .33, z, .05, .05, .05)); }, // a net with a float
      (D, x, y, z) => hang(D, x, y, z, .05, .2, '#a8906a')],                                                       // dried fish
    candle: [(D, x, y, z) => D.box('#c9b98a', x, y - .03, z, .06, .02, .01).box('#f1ede4', x - .03, y - .14, z, .025, .18, .025).box('#f1ede4', x + .03, y - .14, z, .025, .18, .025)],
    gear: [(D, x, y, z) => D.add(CYL12, '#8a7a5a', M(x, y - .12, z, .13, .02, .13, 0, Math.PI / 2)).add(CYL12, '#6a5a3a', M(x, y - .12, z + .01, .05, .03, .05, 0, Math.PI / 2)), // a gear
      (D, x, y, z) => hang(D, x, y, z, .03, .22, '#7a7a82'),                                                       // a spanner
      (D, x, y, z) => D.add(CYL12, '#c87533', M(x, y - .1, z, .12, .02, .12, 0, Math.PI / 2))],                // a coil of wire
    hide: [(D, x, y, z) => hang(D, x, y, z, .035, .32, '#7a4a26'), (D, x, y, z) => hang(D, x, y, z, .035, .26, '#5a3420')], // straps
    yarn: [(D, x, y, z) => hang(D, x, y, z, .07, .2, '#c8443a'), (D, x, y, z) => hang(D, x, y, z, .07, .2, '#e8e0d0'), (D, x, y, z) => hang(D, x, y, z, .07, .2, '#3f6aa8')], // skeins
    sword: [(D, x, y, z) => D.box('#4a4a52', x - .025, y - .14, z, .02, .22, .02, 0, 0, .12).box('#4a4a52', x + .025, y - .14, z, .02, .22, .02, 0, 0, -.12), // tongs
      (D, x, y, z) => D.add(CYL12, '#5a5a62', M(x, y - .1, z, .12, .025, .12, 0, Math.PI / 2))],               // a horseshoe
  };
  function buildHouse(b, split = false) {
    const grp = new THREE.Group(), walls = new THREE.Group(), roof = new THREE.Group(), lintel = new THREE.Group(); grp.add(walls);
    const ctr = {}, K = split ? (key, x, z) => { if (!ctr[key]) ctr[key] = [x, z]; return key; } : () => 'all';
    const sides = {}, SD = {}, SR = {}, HD = {};
    const side = m => sides[m] || (sides[m] = new THREE.Group()), sd = m => SD[m] || (SD[m] = new Builder());
    const sr = m => SR[m] || (SR[m] = Object.assign(new Builder(), { noFix: true })), hide = m => HD[m] || (HD[m] = new THREE.Group());
    const baseKind = b.kind || (b.floor === T.STONE ? 'stone' : 'wood'), isIn = (x, y) => b.tiles.has(y * World.W + x);
    const inPart = (p, x, y) => p.r ? (x - p.cx) ** 2 + (y - p.cy) ** 2 <= (p.r + .5) ** 2 : x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h;
    const partOf = (x, y) => { let best = null; for (const p of b.parts) if (inPart(p, x, y) && (!best || (p.ht || WALL_H) > (best.ht || WALL_H))) best = p; return best; };
    const RL = new Builder(); RL.noFix = true;
    const wallAt = (a, c) => isIn(a, c) && World.get(a, c) === T.WALL, isDoor = (a, c) => (a === b.dx && c === b.dy) || (b.door2 && a === b.door2[0] && c === b.door2[1]);
    // a face shows if the tile beyond it is not wall (a room or outdoors); faces into the doorway are its frame
    const faceOk = (a, c) => !wallAt(a, c) && !isDoor(a, c);
    const runOn = (a, c, dx, dz) => (wallAt(a, c) || isDoor(a, c)) && faceOk(a + dx, c + dz);
    const mk = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
    // the shade a house always throws, seen or not: every wall at full height (with its windows open) and a lid where the
    // roof is. So when the roof lifts off and the walls drop for you to see in, the sun still does not reach the floor
    // inside: only lamps, the hearth and the light through the windows do
    const SH = new Builder(); SH.noFix = true;
    const shadeWin = (x, z, y0, y1, alongX, up) => { const sill = y0 + (up ? .18 : .42), top = y1 - (up ? .2 : .36), ow = up ? .44 : .52, sw = (1 - ow) / 2;
      SH.box('#000', x, (y0 + sill) / 2, z, 1, sill - y0, 1).box('#000', x, (top + y1) / 2, z, 1, y1 - top, 1);
      for (const s2 of [-1, 1]) { const o = s2 * (.5 - sw / 2); if (alongX) SH.box('#000', x + o, (sill + top) / 2, z, sw, top - sill, 1); else SH.box('#000', x, (sill + top) / 2, z + o, 1, top - sill, sw); } };
    const RAILS = [], railGoods = b.sign && !b.level ? PEG_GOODS[b.sign[0]] : null;
    for (const i of b.tiles) {
      const x = i % World.W, y = (i / World.W) | 0;
      if (World.get(x, y) !== T.WALL) continue;
      const p = partOf(x, y); if (p.r) continue; // round towers get curved walls below
      const kind = p.kind || baseKind, h = p.ht || WALL_H, fm = K('t' + i, x, y), g = side(fm);
      const outX = !isIn(x + 1, y) || !isIn(x - 1, y), outZ = !isIn(x, y + 1) || !isIn(x, y - 1), corner = outX && outZ;
      // a window only goes in a straight run of wall: wall on both ends (never at a corner, a doorway or the end of a wall)
      // and room on one face, outdoors on the other, so it looks from the inside straight out
      const isWall = (a, c) => isIn(a, c) && World.get(a, c) === T.WALL, isRoom = (a, c) => isIn(a, c) && World.get(a, c) !== T.WALL;
      const alongX = outZ && !outX, run = alongX ? isWall(x - 1, y) && isWall(x + 1, y) && (isRoom(x, y - 1) || isRoom(x, y + 1)) : outX && !outZ && isWall(x, y - 1) && isWall(x, y + 1) && (isRoom(x - 1, y) || isRoom(x + 1, y));
      const nearDoor = Math.abs(x - b.dx) + Math.abs(y - b.dy) <= 1 || (b.door2 && Math.abs(x - b.door2[0]) + Math.abs(y - b.door2[1]) <= 1);
      const win = run && !nearDoor && hash(x, y) % 3 === 0 ? 1 : 0, D = sd(fm);
      if (win) windowTile(x, y, 0, WALL_H, kind, alongX, g, D, false); else mk(BOX, wallMat(kind, 0), x, WALL_H / 2, y, g).scale.set(1, WALL_H, 1);
      if (win) shadeWin(x, y, 0, WALL_H, alongX, false); else SH.box('#000', x, WALL_H / 2, y, 1, WALL_H, 1);
      wallRelief(sr(fm), x, y, kind, 0, WALL_H, win, false, faceOk, runOn);
      if (kind === 'wood') D.box('#8b8a94', x, .14, y, 1.05, .28, 1.05);
      // a shop's peg rails: a dark rail at head height on the back wall, hung with the trade's goods (two or three to a
      // shop, on a plain straight run of wall with the room in front, away from the door and from tall furniture)
      if (railGoods && alongX && run && !win && !nearDoor && isRoom(x, y + 1) && RAILS.length < 3 && RAILS.every(r => Math.abs(r[0] - x) + Math.abs(r[1] - y) >= 3)) {
        const o = World.obj(x, y + 1);
        if (!o || !TALL_FURN.has(o.t)) { RAILS.push([x, y]); const z = y + .5;
          D.box('#3a2618', x, 1.55, z + .03, .9, .07, .05);
          for (let k = 0; k < 4; k++) { const px = x - .33 + k * .22; D.box('#2a1a10', px, 1.53, z + .08, .03, .03, .1); railGoods[(k + x) % railGoods.length](D, px, 1.5, z + .12); } }
      }
      if (h > WALL_H) {
        const upWin = run && !nearDoor && hash(y, x) % 3 === 0;
        if (upWin) shadeWin(x, y, WALL_H, h, alongX, true); else SH.box('#000', x, (WALL_H + h) / 2, y, 1, h - WALL_H, 1);
        if (upWin) windowTile(x, y, WALL_H, h, kind + 'up', alongX, g, D, true);
        else mk(BOX, wallMat(kind + 'up', 0), x, WALL_H + (h - WALL_H) / 2, y, g).scale.set(1, h - WALL_H, 1);
        wallRelief(sr(fm), x, y, kind + 'up', WALL_H, h, upWin, true, faceOk, runOn);
        D.box('#4a2e18', x, WALL_H, y, 1.04, .08, 1.04); }
      // flower boxes under the windows of wooden houses
      if (win && kind === 'wood' && !b.upper) {
        const [ox, oz] = !isIn(x + 1, y) ? [1, 0] : !isIn(x, y + 1) ? [0, 1] : !isIn(x - 1, y) ? [-1, 0] : !isIn(x, y - 1) ? [0, -1] : [0, 0], FB = sd(fm);
        if (ox || oz) { FB.box('#6b4423', x + ox * .6, .3, y + oz * .6, oz ? .6 : .14, .12, ox ? .6 : .14);
          for (let k = 0; k < 3; k++) FB.box(['#e85a6a', '#f2e15a', '#f08ab0'][(x + k) % 3], x + ox * .6 + oz * (k - 1) * .18, .4, y + oz * .6 + ox * (k - 1) * .18, .1, .08, .1); }
      }
    }
    // round towers: curved stone walls in narrow slices, with a gap for the door
    for (const p of b.parts) if (p.r) {
      const segs = Math.max(10, Math.round(2 * Math.PI * p.r)), R = p.r + .05, hh = p.ht || WALL_H, kind = p.kind || baseKind;
      const doorHere = partOf(b.dx, b.dy) === p, dA = Math.atan2(b.dx - p.cx, b.dy - p.cy);
      // the bands round the tower (a stone base, a beam at the eaves line, the top) are built slice by slice with the
      // wall, so they follow it: missing inside the house, and the front ones vanish with it when the house is cut away
      const bands = [kind === 'wood' && [R + .03, .14, .28, 0x8b8a94], hh > WALL_H && [R + .03, WALL_H, .08, 0x4a2e18], [R + .04, hh, .1, 0x5a3a1e]].filter(Boolean)
        .map(([r, y, hgt, col]) => ({ r, y, hgt, m: new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }) }));
      // the curved wall is only the outside of the tower: where the house carries on beyond a slice, there is no wall
      // (the tower opens into the house as one room instead of a round wall eating into it)
      const intoHouse = mid => { const x = Math.round(p.cx + Math.sin(mid) * (R + .55)), y = Math.round(p.cy + Math.cos(mid) * (R + .55));
        return isIn(x, y) && (World.get(x, y) !== T.WALL || !partOf(x, y).r); };
      for (let k = 0; k < segs; k++) {
        const t0 = k / segs * Math.PI * 2, mid = t0 + Math.PI / segs;
        let dd = Math.abs(mid - dA) % (Math.PI * 2); if (dd > Math.PI) dd = Math.PI * 2 - dd;
        if (intoHouse(mid)) continue;
        const tm = K('r' + p.cx + ',' + p.cy + ',' + k, p.cx + Math.sin(mid) * R, p.cy + Math.cos(mid) * R), bg = hide(tm);
        for (const d of bands) mk(new THREE.CylinderGeometry(d.r, d.r, d.hgt, 2, 1, true, t0, Math.PI * 2 / segs), d.m, p.cx, d.y, p.cy, bg);
        if (doorHere && dd < Math.PI / segs * 1.2) continue;
        // only the quarter of the tower farthest from the camera stays standing when the house is cut away, so the
        // curve of the wall at the sides never hides the room
        const g = side(tm), slice = hgt => new THREE.CylinderGeometry(R, R, hgt, 2, 1, true, t0, Math.PI * 2 / segs);
        // the same walls as the house it belongs to: the ground floor below, and a timber-framed upper floor above
        // a window is a real gap in the curved wall with a pane and frame in it; never in the slice beside the door
        const nextToDoor = doorHere && dd < Math.PI / segs * 3.2;
        const storey = (y0, y1, kd, win, up) => {
          if (!win || nextToDoor) { mk(slice(y1 - y0), cylMat(kd, 0), p.cx, (y0 + y1) / 2, p.cy, g); return; }
          const dt = Math.PI * 2 / segs, sill = y0 + (up ? .18 : .42), top = y1 - (up ? .2 : .36), H = y1 - y0;
          const part = (a0, a1, b0, b1) => { const geo = new THREE.CylinderGeometry(R, R, b1 - b0, 2, 1, true, t0 + a0 * dt, (a1 - a0) * dt); geo.translate(0, (b0 + b1) / 2, 0);
            const P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) { let th = Math.atan2(P.getX(i), P.getZ(i)) - t0; th = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); U.setXY(i, Math.min(1, th / dt), (P.getY(i) - y0) / H); }
            mk(geo, cylMat(kd, 0), p.cx, 0, p.cy, g); };
          part(0, 1, y0, sill); part(0, 1, top, y1); part(0, .22, sill, top); part(.78, 1, sill, top);
          const ow = 2 * R * Math.sin(dt * .28), gx = p.cx + Math.sin(mid) * R, gz = p.cy + Math.cos(mid) * R;
          const glass = new THREE.Mesh(new THREE.PlaneGeometry(ow, top - sill), glassMat); glass.position.set(gx, (sill + top) / 2, gz); glass.rotation.y = mid; glass.userData.join = true; hide(tm).add(glass);
          const fr = new Builder(), fc = '#6b4423', cyy = (sill + top) / 2, put = (a, y, w, h, d) => { const c = Math.cos(mid), sn = Math.sin(mid); fr.box(fc, gx + c * a, y, gz - sn * a, w, h, d, mid); };
          put(0, sill + .02, ow, .045, .1); put(0, top - .02, ow, .045, .1); put(-ow / 2, cyy, .045, top - sill, .1); put(ow / 2, cyy, .045, top - sill, .1); put(0, cyy, .03, top - sill, .06); put(0, cyy, ow, .03, .06);
          fr.box(kd.startsWith('stone') ? '#8b8a94' : '#7d5230', gx, sill - .02, gz, ow + .12, .05, .3, mid); hide(tm).add(fr.mesh());
        };
        storey(0, Math.min(hh, WALL_H), kind, k % 3 === 1, false);
        // the curved wall is an open shell with no top of its own: in the split copy each slice gets a capped strip at its
        // top, so when it drops to a stub it still shows the wall's top, like the straight walls do
        if (split) { const cw = 2 * R * Math.sin(Math.PI / segs) * 1.06, ci = R - .14;
          const cap = mk(BOX, wallMat(kind, 0), p.cx + Math.sin(mid) * ci, hh - .15, p.cy + Math.cos(mid) * ci, g); cap.scale.set(cw, .3, .3); cap.rotation.y = mid; }
        if (hh > WALL_H) storey(WALL_H, hh, kind + 'up', k % 3 === 2, true);
      }
    }
    // the doors: a frame, a lintel above each and a door leaf. A building may have a second door (b.door2): its
    // wall-over-the-door goes in a group of its own, cut away with its own piece
    const doorKey = K('t' + (b.dy * World.W + b.dx), b.dx, b.dy);
    const doorway = (dx, dy, main) => {
      const p = partOf(dx, dy), kind = p.kind || baseKind, h = p.ht || WALL_H;
      const [ox, oz] = !isIn(dx + 1, dy) ? [1, 0] : !isIn(dx, dy + 1) ? [0, 1] : !isIn(dx - 1, dy) ? [-1, 0] : [0, -1];
      // in the split copy the whole doorway (frame, door leaf, the wall over it) goes when it is cut, with no stub and
      // no top, so the gap among the stubs shows where the door is
      const dm = K('t' + (dy * World.W + dx), dx, dy), LG = main ? lintel : new THREE.Group(), R = main ? RL : Object.assign(new Builder(), { noFix: true }), g = side(dm), D = split ? new Builder() : sd(dm);
      // the wall over the door and its lintel go in a group of their own: when the house is cut away they vanish,
      // so the doorway shows as an open gap between the walls
      if (!p.r) { mk(BOX, wallMat(kind, 0), dx, DOOR_H + (WALL_H - DOOR_H) / 2, dy, LG).scale.set(1, WALL_H - DOOR_H, 1); if (h > WALL_H) mk(BOX, wallMat(kind + 'up', 0), dx, WALL_H + (h - WALL_H) / 2, dy, LG).scale.set(1, h - WALL_H, 1);
        const lOk = (a, c) => !wallAt(a, c) && !isDoor(a, c), lRun = () => false;
        if (kind.startsWith('stone')) wallRelief(R, dx, dy, kind, DOOR_H + .07, WALL_H, false, false, lOk, lRun);
        if (h > WALL_H) wallRelief(R, dx, dy, kind + 'up', WALL_H, h, false, true, lOk, lRun); }
      const sx = oz ? 1 : 0, sz = ox ? 1 : 0;
      for (const s of [-1, 1]) D.box('#5a3a1e', dx + sx * s * .42 + ox * .5, DOOR_H / 2, dy + sz * s * .42 + oz * .5, ox ? .08 : .1, DOOR_H, oz ? .08 : .1);
      mk(BOX, lintelMat, dx + ox * .5, DOOR_H + .02, dy + oz * .5, LG).scale.set(oz ? .96 : .1, .1, ox ? .96 : .1);
      if (main) b.out = [ox, oz];
      if (split) hide(dm).add(D.mesh());
      // the door leaf itself: planks on a hinge at one jamb, shut across the doorway until someone comes up to it, then
      // swung inward out of the way (js: doorLeaves, worked each frame in draw)
      { const pv = new THREE.Group(), LB = new Builder(), W = .8, Hh = DOOR_H - .06, th = .06;
        pv.position.set(dx + ox * .36 + sx * .4, 0, dy + oz * .36 + sz * .4);
        // (in the hinge's own space: the leaf runs back from it along -s)
        const bx = (col, a, y, o, w, h, d) => LB.box(col, -sx * a + ox * o, y, -sz * a + oz * o, sx ? w : d, h, sz ? w : d);
        for (let i = 0; i < 3; i++) bx(['#7d5230', '#74492a', '#835836'][i], W * (i + .5) / 3, Hh / 2 + .01, 0, W / 3 - .01, Hh, th);
        for (const y of [.3, Hh - .3]) bx('#5a3a1e', W / 2, y, -th, W - .08, .1, .04);          // ledges across the back
        bx('#5a3a1e', W / 2, Hh / 2, -th, .06, Hh - .5, .035);                                  // and a brace between them
        for (const y of [.3, Hh - .3]) bx('#2e2e34', .22, y, th * .75, .4, .05, .02);           // iron hinge straps on the face
        bx('#2e2e34', W - .1, Hh / 2, th * .9, .04, .12, .04); bx('#c9a23a', W - .1, Hh / 2 - .02, th * 1.3, .03, .03, .05); // ring pull
        const lm = new THREE.Mesh(LB.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); lm.castShadow = lm.receiveShadow = true; pv.add(lm);
        (split ? hide(dm) : g).add(pv);
        doorLeaves.push({ pv, x: dx, z: dy, a: 0, sgn: Math.sign(sz * ox - sx * oz) || 1, b });
      }
      if (!main) { (split ? hide(dm) : walls).add(LG); if (R.p.length) LG.add(R.mesh()); }
    };
    // (an upper floor has no door of its own: you come up the stairs)
    if (b.dx >= 0) doorway(b.dx, b.dy, true);
    if (b.door2) doorway(b.door2[0], b.door2[1], false);
    if (b.chimney) {
      const [cx, cz] = b.chimney, p = partOf(cx, cz), top = (p.ht || WALL_H) + 1.5 + Math.min(p.w || 4, p.h || 4) * .2;
      sd(K('t' + (cz * World.W + cx), cx, cz)).box('#8b8a94', cx, top / 2, cz, .5, top, .5).box('#6d6975', cx, top + .04, cz, .58, .1, .58);
      b.smoke = new V3(cx, top + .2 + (b.level || 0), cz);
    }
    // in the split copy the wall over the door goes with the door's piece; seen from outside it is its own group
    (split ? hide(doorKey) : walls).add(lintel); if (RL.p.length) lintel.add(RL.mesh());
    const parts = [];
    for (const m of new Set([...Object.keys(sides), ...Object.keys(SD), ...Object.keys(SR), ...Object.keys(HD)])) {
      const g = side(m); walls.add(g); if (SD[m] && SD[m].p.length) g.add(SD[m].mesh());
      let relief = null; if (SR[m] && SR[m].p.length) g.add(relief = SR[m].mesh());
      if (HD[m]) walls.add(HD[m]);
      parts.push({ c: ctr[m], g, relief, hide: HD[m] || null, cur: 1 });
    }
    if (split) { mergeTextured(walls); walls.position.y = b.level || 0; scene.add(walls); return { grp: walls, parts }; }
    // roofs
    const mat = new THREE.MeshLambertMaterial({ map: roofTex(b.roof), transparent: true, side: THREE.DoubleSide });
    const gmat = new THREE.MeshLambertMaterial({ color: baseKind === 'stone' ? 0x9b96a2 : 0xe4d6b2, transparent: true, side: THREE.DoubleSide });
    const trim = new THREE.MeshLambertMaterial({ color: 0x5a3a1e, transparent: true });
    // under the shingles the roof is darker, so the gaps between tiles read as shadow
    const under = mat.clone(); under.color.setScalar(.62);
    const clipU = { uFoot: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 0, 0)) }, uRf: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } };
    clipMat(mat, clipU); clipMat(under, clipU); clipMat(gmat, clipU);
    // a porch roof's board is seen only from underneath: from above its face would cover the shingles laid on it
    // (which face is the underside depends on the way the porch faces, so there is one of each)
    const porchUnder = [THREE.FrontSide, THREE.BackSide].map(sd => clipMat(Object.assign(under.clone(), { side: sd }), clipU));
    let curP = -1; const marks = [];
    const partAttr = (g, n) => g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n).fill(curP), 1));
    const S = { p: [], c: [] }, RC = new Builder(); RC.noFix = true;
    // the roof seen from inside (in the close views): open timber up to the peak, no flat ceiling
    const BM = new Builder(); BM.noFix = true; const beamCol = '#5a3a20', beamDk = '#46301a';
    const capCol = Art.shade(b.roof, -.22), barge = '#4a2e18';
    const quad = (pts, uv, m2) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals(); partAttr(g, 4); const m = new THREE.Mesh(g, m2 || mat); m.castShadow = m.receiveShadow = true; m.userData.keepShadow = m.userData.join = true; roof.add(m); };
    const tri = pts => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); partAttr(g, 3); const m = new THREE.Mesh(g, gmat); m.castShadow = true; m.userData.keepShadow = m.userData.join = true; roof.add(m); };
    for (let pi = 0; pi < b.parts.length; pi++) {
      const p = b.parts[pi], H0 = (p.ht || WALL_H) - .05;
      curP = pi; marks.push([S.p.length, RC.p.length, BM.p.length, pi]);
      if (p.r) {
        // a steep cone with a short eave, so the tower's walls stay in view and its point rises above the house roof
        const rr = p.r + .35, ch = rr * 1.7, cm = new THREE.MeshLambertMaterial({ map: roofTex(b.roof), transparent: true }); cm.map.repeat.set(8, 3);
        const c = new THREE.Mesh(new THREE.ConeGeometry(rr, ch, 16, 1, true), cm); c.position.set(p.cx, H0 + ch / 2, p.cy); c.castShadow = true; roof.add(c);
        cm.color.setScalar(.62);
        shinglePoly(S, b.roof, Array.from({ length: 16 }, (_, k) => [p.cx + Math.sin(k / 16 * Math.PI * 2) * rr, p.cy + Math.cos(k / 16 * Math.PI * 2) * rr]), H0, [p.cx, H0 + ch, p.cy]);
        const tip = new THREE.Mesh(BOX, trim); tip.scale.set(.08, .45, .08); tip.position.set(p.cx, H0 + ch + .18, p.cy); roof.add(tip);
        continue;
      }
      const ov = .22, x0 = p.x - .5 - ov, x1 = p.x + p.w - .5 + ov, z0 = p.y - .5 - ov, z1 = p.y + p.h - .5 + ov;
      if (p.roof !== 'spire' && pi < 8) clipU.uFoot.value[pi].set(p.x - .5, p.y - .5, p.x + p.w - .5, p.y + p.h - .5);
      if (p.roof === 'spire') {
        const rr = Math.hypot(x1 - x0, z1 - z0) / 2, cm = new THREE.MeshLambertMaterial({ map: roofTex(b.roof), transparent: true }); cm.map.repeat.set(4, 3);
        const c = new THREE.Mesh(new THREE.ConeGeometry(rr, rr * 2.2, 4, 1, true), cm); c.rotation.y = Math.PI / 4; c.position.set((x0 + x1) / 2, H0 + rr * 1.1, (z0 + z1) / 2); c.castShadow = true; roof.add(c);
        cm.color.setScalar(.62);
        const sx = (x0 + x1) / 2, sz = (z0 + z1) / 2;
        shinglePoly(S, b.roof, [0, 1, 2, 3].map(k => [sx + Math.sin(k * Math.PI / 2 + Math.PI / 4) * rr, sz + Math.cos(k * Math.PI / 2 + Math.PI / 4) * rr]), H0, [sx, H0 + rr * 2.2, sz]);
        const tip = new THREE.Mesh(BOX, trim); tip.scale.set(.06, .5, .06); tip.position.set((x0 + x1) / 2, H0 + rr * 2.2 + .2, (z0 + z1) / 2); roof.add(tip);
        continue;
      }
      const alongX = (p.ridge || (p.w >= p.h ? 'x' : 'z')) === 'x';
      if (alongX) {
        const zm = (z0 + z1) / 2, H1 = H0 + (z1 - z0) * .42, L = Math.hypot(zm - z0, H1 - H0);
        if (pi < 8) clipU.uRf.value[pi].set(H1, (H1 - H0) / (zm - z0), 1, zm);
        quad([x0, H0, z0, x1, H0, z0, x0, H1, zm, x1, H1, zm], [0, 0, x1 - x0, 0, 0, L, x1 - x0, L], under);
        quad([x0, H0, z1, x1, H0, z1, x0, H1, zm, x1, H1, zm], [0, 0, x1 - x0, 0, 0, L, x1 - x0, L], under);
        for (const x of [x0 + ov, x1 - ov]) tri([x, H0, z0 + ov, x, H0, z1 - ov, x, H1 - .05, zm]);
        shingleSlope(S, b.roof, true, x0, x1, z0, H0, zm, H1); shingleSlope(S, b.roof, true, x0, x1, z1, H0, zm, H1);
        // cap tiles along the ridge, and bargeboards down the gable edges
        for (let x = x0; x < x1 - .05; x += .3) RC.box(capCol, Math.min(x + .15, x1 - .14), H1 + .035, zm, .28, .13, .13, 0, Math.PI / 4, 0);
        for (const x of [x0 - .02, x1 + .02]) for (const ez of [z0, z1]) RC.box(barge, x, (H0 + H1) / 2 + .03, (ez + zm) / 2, .05, .09, L + .04, 0, -Math.atan2(H1 - H0, zm - ez), 0);
        { const k = (H1 - H0) / (zm - z0), cy = H0 + .55, half = (zm - z0) - .55 / k - .04, xa = x0 + ov + .3, xb = x1 - ov - .3;
          for (let x = xa, n = 0; x <= xb + .01; x += (xb - xa) / Math.max(1, Math.round((xb - xa) / .9)), n++) {
            for (const ez of [z0, z1]) BM.box(beamCol, x, (H0 + H1) / 2 - .07, (ez + zm) / 2, .07, .08, L - .1, 0, -Math.atan2(H1 - H0, zm - ez), 0);
            if (n % 2 === 0 && half > .3) BM.box(beamDk, x, cy, zm, .09, .09, half * 2);
            if (xb - xa < .05) break; }
          BM.box(beamDk, (x0 + x1) / 2, H1 - .13, zm, x1 - x0 - ov * 2, .11, .11); }
      } else {
        const xm = (x0 + x1) / 2, H1 = H0 + (x1 - x0) * .42, L = Math.hypot(xm - x0, H1 - H0);
        if (pi < 8) clipU.uRf.value[pi].set(H1, (H1 - H0) / (xm - x0), 0, xm);
        quad([x0, H0, z0, x0, H0, z1, xm, H1, z0, xm, H1, z1], [0, 0, z1 - z0, 0, 0, L, z1 - z0, L], under);
        quad([x1, H0, z0, x1, H0, z1, xm, H1, z0, xm, H1, z1], [0, 0, z1 - z0, 0, 0, L, z1 - z0, L], under);
        for (const z of [z0 + ov, z1 - ov]) tri([x0 + ov, H0, z, x1 - ov, H0, z, xm, H1 - .05, z]);
        shingleSlope(S, b.roof, false, z0, z1, x0, H0, xm, H1); shingleSlope(S, b.roof, false, z0, z1, x1, H0, xm, H1);
        for (let z = z0; z < z1 - .05; z += .3) RC.box(capCol, xm, H1 + .035, Math.min(z + .15, z1 - .14), .13, .13, .28, 0, 0, Math.PI / 4);
        for (const z of [z0 - .02, z1 + .02]) for (const ex of [x0, x1]) RC.box(barge, (ex + xm) / 2, (H0 + H1) / 2 + .03, z, L + .04, .09, .05, 0, 0, Math.atan2(H1 - H0, xm - ex));
        { const k = (H1 - H0) / (xm - x0), cy = H0 + .55, half = (xm - x0) - .55 / k - .04, za = z0 + ov + .3, zb = z1 - ov - .3;
          for (let z = za, n = 0; z <= zb + .01; z += (zb - za) / Math.max(1, Math.round((zb - za) / .9)), n++) {
            for (const ex of [x0, x1]) BM.box(beamCol, (ex + xm) / 2, (H0 + H1) / 2 - .07, z, L - .1, .08, .07, 0, 0, Math.atan2(H1 - H0, xm - ex));
            if (n % 2 === 0 && half > .3) BM.box(beamDk, xm, cy, z, half * 2, .09, .09);
            if (zb - za < .05) break; }
          BM.box(beamDk, xm, H1 - .13, (z0 + z1) / 2, .11, .11, z1 - z0 - ov * 2); }
      }
    }
    curP = -1;
    // which part each merged vertex came from, so each roof can be cut where it runs into another part
    const pidOf = (col, len) => { const a = new Float32Array(len / 3).fill(-1); marks.forEach((mk, j) => a.fill(mk[3], mk[col] / 3, (j + 1 < marks.length ? marks[j + 1][col] : len) / 3)); return a; };
    const tagged = (g, col, len) => { if (g.attributes.position.count === len / 3) g.setAttribute('aPart', new THREE.Float32BufferAttribute(pidOf(col, len), 1)); return g; };
    if (S.p.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); g.computeVertexNormals(); tagged(g, 0, S.p.length);
      const m = new THREE.Mesh(g, clipMat(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), clipU)); m.castShadow = m.receiveShadow = true; roof.add(m);
    }
    if (RC.p.length) { const rm = RC.mesh(clipMat(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), clipU)); tagged(rm.geometry, 1, RC.p.length); roof.add(rm); }
    const beamClip = BM.p.length ? clipMat(new THREE.MeshLambertMaterial({ vertexColors: true }), clipU) : null, beamLen = BM.p.length;
    // porches and lean-tos are tiled with the same shingles as the house's own roof, in its colour
    const PS = { p: [], c: [] };
    // a porch: two posts and a sloping roof over the door
    if (b.porch) {
      const q = b.porch, [ox, oz] = b.out, x0 = q.x - .5, x1 = q.x + q.w - .5, z0 = q.y - .5, z1 = q.y + q.h - .5, PB = new Builder();
      const outer = oz > 0 ? z1 : oz < 0 ? z0 : ox > 0 ? x1 : x0;
      if (oz) { for (const x of [x0 + .08, x1 - .08]) PB.box('#6b4423', x, .6, outer - oz * .08, .1, 1.2, .1); quad([x0 - .1, WALL_H - .1, outer - oz * (q.h + .1), x1 + .1, WALL_H - .1, outer - oz * (q.h + .1), x0 - .1, 1.15, outer + oz * .12, x1 + .1, 1.15, outer + oz * .12], [0, 0, x1 - x0, 0, 0, 1, x1 - x0, 1], porchUnder[oz > 0 ? 0 : 1]); }
      else { for (const z of [z0 + .08, z1 - .08]) PB.box('#6b4423', outer - ox * .08, .6, z, .1, 1.2, .1); quad([outer - ox * (q.w + .1), WALL_H - .1, z0 - .1, outer - ox * (q.w + .1), WALL_H - .1, z1 + .1, outer + ox * .12, 1.15, z0 - .1, outer + ox * .12, 1.15, z1 + .1], [0, 0, z1 - z0, 0, 0, 1, z1 - z0, 1], porchUnder[ox > 0 ? 1 : 0]); }
      if (oz) shingleSlope(PS, b.roof, true, x0 - .1, x1 + .1, outer + oz * .12, 1.15, outer - oz * (q.h + .1), WALL_H - .1);
      else shingleSlope(PS, b.roof, false, z0 - .1, z1 + .1, outer + ox * .12, 1.15, outer - ox * (q.w + .1), WALL_H - .1);
      const pm = PB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true })); roof.add(pm);
    } else if (b.out && !b.level) {
      // a lean-to over the door: a shingled board sloping out from the wall on two brackets, wide enough for a few
      // people to stand under out of the rain
      const [ox, oz] = b.out, PB = new Builder(), wx = b.dx + ox * .5, wz = b.dy + oz * .5, a = .3, Wd = 2.7, Dp = 1.05, y0 = WALL_H - .1;
      const at = (dd, s) => [wx + ox * dd + (oz ? s : 0), wz + oz * dd + (ox ? s : 0)], rc = b.roof || '#7a4a30';
      { const [cx, cz] = at(Dp / 2, 0), y = y0 - Math.sin(a) * Dp / 2;
        PB.box(Art.shade(rc, -.38), cx, y, cz, oz ? Wd : Dp, .05, oz ? Dp : Wd, 0, oz ? oz * a : 0, ox ? -ox * a : 0);
        // the boards' top face runs from the wall (y0 + .025) out and down at the slope a; the shingles lie on it
        { const run = Math.cos(a) * Dp, drop = Math.sin(a) * Dp, [ex, ez] = at(run, 0);
          if (oz) shingleSlope(PS, rc, true, wx - Wd / 2, wx + Wd / 2, ez, y0 + .02 - drop, wz, y0 + .02);
          else shingleSlope(PS, rc, false, wz - Wd / 2, wz + Wd / 2, ex, y0 + .02 - drop, wx, y0 + .02); }
        const [fx, fz] = at(Dp, 0); PB.box('#5a3a1e', fx, y0 - Math.sin(a) * Dp - .03, fz, oz ? Wd + .04 : .05, .09, oz ? .05 : Wd + .04);
        const [rx, rz] = at(.03, 0); PB.box('#5a3a1e', rx, y0 + .02, rz, oz ? Wd + .04 : .06, .08, oz ? .06 : Wd + .04); }
      for (const s of [-1, 1]) { const [cx, cz] = at(.32, s * (Wd / 2 - .15)); PB.box('#5a3a1e', cx, y0 - .32, cz, oz ? .07 : .62, .07, oz ? .62 : .07, 0, oz ? -oz * .75 : 0, ox ? ox * .75 : 0); }
      const pm = PB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true })); roof.add(pm);
    }
    if (PS.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PS.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(PS.c, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true })); m.castShadow = m.receiveShadow = true; roof.add(m); }
    grp.add(roof);
    if (b.sign) {
      // a shop sign hanging from an iron bracket fixed to the wall beside the door, facing out into the street. Where the door
      // has a porch the sign goes just past the end of it, so the porch roof doesn't hide it.
      const stex = tex(Art.sign(b.sign)), smat = new THREE.MeshLambertMaterial({ map: stex, emissiveMap: stex, emissive: 0xffffff, emissiveIntensity: .3, transparent: true, alphaTest: .5 });
      // hang one sign from the wall face at (wx, wz), reaching out in the direction (ox, oz)
      const hang = (wx, wz, ox, oz) => {
        const sx = oz ? 1 : 0, sz = ox ? 1 : 0, at = d => [wx + ox * d, wz + oz * d];
        const SB = new Builder(), iron = '#3a3a42', D = .62, Y = 1.2;
        // wall plate, the arm reaching out, a curled brace under it, and a knob on the end
        { const [cx, cz] = at(.02); SB.box(iron, cx, Y - .1, cz, ox ? .04 : .12, .3, oz ? .04 : .12); }
        { const [cx, cz] = at(D / 2 + .02); SB.box(iron, cx, Y, cz, ox ? D + .06 : .04, .04, oz ? D + .06 : .04); }
        { const [cx, cz] = at(.17); SB.box(iron, cx, Y - .12, cz, ox ? .34 : .025, .025, oz ? .34 : .025, 0, oz ? -.7 * oz : 0, ox ? .7 * ox : 0); }
        { const [cx, cz] = at(D + .05); SB.add(ICO, iron, M(cx, Y, cz, .06, .06, .06)); }
        // the board hangs under the arm on two rings, in line with it (its faces to either side, along the street):
        // painted on both faces, wood between
        const BC = D / 2 + .1, [bx, bz] = at(BC), board = new THREE.Group();
        for (const d of [BC - .14, BC + .14]) { const [rx, rz] = at(d); SB.box(iron, rx, Y - .065, rz, .02, .11, .02); }
        board.rotation.order = 'YXZ'; board.rotation.y = Math.atan2(ox, oz) + Math.PI / 2; board.position.set(bx, Y - .26, bz);
        board.userData.sign = b; signBoards.push(board);
        const wood = new THREE.Mesh(BOX, signWood); wood.scale.set(.39, .35, .02); wood.position.y = -.035; board.add(wood);
        for (const f of [1, -1]) { const pl = new THREE.Mesh(signPlane, smat); pl.position.z = .013 * f; if (f < 0) pl.rotation.y = Math.PI; board.add(pl); }
        // (all of it belongs with the walls that are hidden while the house is cut away)
        lintel.add(SB.mesh(), board);
      };
      const [ox, oz] = b.out, sx = oz ? 1 : 0, sz = ox ? 1 : 0, side = b.porch ? (Math.max(b.porch.w, b.porch.h) / 2 + .35) : .72;
      hang(b.dx + sx * side + ox * .5, b.dy + sz * side + oz * .5, ox, oz);
      // the camera looks from the south, so a door on the north side turns its sign away from view: those buildings get a
      // second sign on their south wall, in line with the door
      if (oz < 0) { let y = b.dy; while (isIn(b.dx, y + 1)) y++; hang(b.dx + .72, y + .5, 0, 1); }
    }
    // (the lid: a slab under each part's roof, over its whole footprint)
    for (const p of b.parts) { const h = (p.ht || WALL_H) - .02;
      if (p.r) SH.box('#000', p.cx, h, p.cy, p.r * 2 + 1, .04, p.r * 2 + 1); else SH.box('#000', p.x + p.w / 2 - .5, h, p.y + p.h / 2 - .5, p.w, .04, p.h); }
    if (SH.p.length) { const sm = new THREE.Mesh(SH.geometry(), SHADOW_ONLY); sm.castShadow = true; sm.receiveShadow = false; sm.renderOrder = -5; grp.add(sm); }
    grp.position.y = b.level || 0; scene.add(grp);
    let beams = null; if (BM.p.length) { beams = BM.mesh(beamClip); tagged(beams.geometry, 2, beamLen); beams.visible = false; grp.add(beams); }
    houses.push({ b, walls, roof, beams, fade: 1, split: null });
  }
  // dungeon walls: any empty space beside a cave floor becomes a rock wall
  function buildCaveWalls() {
    if (WORLD) return;
    const list = [], built = [], C = World.REGIONS.cellars;
    for (let y = 0; y < World.H; y++) for (let x = 141; x < World.W; x++) {
      if (World.get(x, y) !== T.VOID) continue;
      let near = false;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = World.get(x + a, y + b); if (t === T.CAVE || t === T.STONE) near = true; }
      // (the cellars are dug and walled by hand, so theirs are stone walls, not rock)
      if (near) (C && x >= C.x && y >= C.y && x < C.x + C.w && y < C.y + C.h ? built : list).push([x, y, 0]);
    }
    const g = new THREE.Group(); wallBoxes(list, CAVE_H, 'cave', g); wallBoxes(built, CAVE_H, 'stone', g); scene.add(g);
    // the solid rock between passages: every other empty tile down here is filled to the same height, so thick rock
    // reads as solid instead of a hollow ring of wall around an open dark floor (one instanced draw for all of it)
    { const wall = new Set([...list, ...built].map(([x, y]) => x + ',' + y)), fill = [];
      for (let y = 0; y < World.H; y++) for (let x = 141; x < World.W; x++) if (World.get(x, y) === T.VOID && !wall.has(x + ',' + y)) fill.push([x, y]);
      if (fill.length) {
        const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, CAVE_H, 1), wallMat('cave', 0), fill.length), mx = new THREE.Matrix4();
        fill.forEach(([x, y], i) => im.setMatrixAt(i, mx.makeTranslation(x, CAVE_H / 2, y)));
        im.receiveShadow = true; g.add(im);
      } }
    // underground pools: the sea's water is hidden down here, so each pool gets a still, dark surface of its own
    { const PW = new Builder();
      for (let y = 0; y < World.H; y++) for (let x = 141; x < World.W; x++) if (World.get(x, y) === T.WATER) PW.box(depth(x, y) >= 2 ? '#0c2a38' : '#143f50', x, -.13, y, 1, .02, 1);
      if (PW.p.length) { const pool = new THREE.Mesh(PW.geometry(), new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .93, specular: 0x24485a, shininess: 30, emissive: 0x041820 }));
        pool.receiveShadow = true; scene.add(pool); } }
    // the Glowworm Grotto: little blue-green lights speckle the rock walls, facing into the cave
    const R = World.REGIONS.grotto; if (!R) return;
    const GW = new Builder();
    for (const [x, y] of list) {
      if (x < R.x || y < R.y || x >= R.x + R.w || y >= R.y + R.h) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (World.get(x + a, y + b) !== T.CAVE) continue;
        for (let i = 0; i < 4; i++) { const h = hash(x * 7 + i, y * 13 + a * 3 + b); if (h % 3) continue;
          const s = ((h >> 4) % 100) / 100 - .5, u = .15 + ((h >> 11) % 100) / 100 * (CAVE_H - .25), r = .05 + ((h >> 17) % 3) * .02;
          GW.box((h >> 20) % 4 ? '#7af0d0' : '#b8ffe8', x + a * .51 + (a ? 0 : s * .9), u, y + b * .51 + (b ? 0 : s * .9), r, r, r); }
      }
    }
    if (GW.p.length) scene.add(new THREE.Mesh(GW.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }

  // ---------- trees (instanced, so hundreds cost little) ----------
  // Every kind of tree has its own shape, so you can tell them apart at a glance (and they grow grander as the level
  // they need goes up): a small round tree; a broad, squat oak with a thick trunk and acorns; a willow whose long pale
  // strands hang to the ground; a tall flame-red maple with fallen leaves round it; a huge dark yew with red berries.
  // live: 1 while standing, 0 the stump once felled, 2 always (fallen leaves on the ground)
  const BARK = '#6b4423';
  const TREE_BARK = { tree: '#6b4423', oak: '#4a3220', willow: '#7a6c50', maple: '#55331f', yew: '#86402a' };
  const TREE_SIZE = { tree: .82, oak: 1.08, willow: 1.05, maple: 1.1, yew: 1.22 };
  function treeParts(k) {
    const p = [], bark = TREE_BARK[k] || BARK;
    const add = (g, c, m, live = 1) => p.push({ g, c, m, live });
    const trunk = (r, h) => add(CYL, bark, M(0, h / 2, 0, r * 2, h, r * 2));
    const lump = (x, y, z, w, h, c, d = w) => add(ICO, c, M(x, y, z, w, h, d, x * 3 + z));
    if (k === 'oak') {
      trunk(.17, .62);
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; add(BOX, bark, M(Math.sin(a) * .16, .06, Math.cos(a) * .16, .1, .12, .22, a, -.5)); }
      add(BOX, bark, M(.2, .62, 0, .09, .4, .09, 0, 0, -.8)); add(BOX, bark, M(-.18, .64, .06, .09, .36, .09, .3, 0, .8));
      lump(0, .98, 0, 1.4, .62, '#2f6a28', 1.3); lump(.46, .9, .18, .78, .5, '#26561f'); lump(-.44, .92, -.16, .8, .5, '#3a7a30');
      lump(.06, 1.22, -.08, .86, .42, '#3a7a30'); lump(-.2, .86, .44, .62, .42, '#26561f'); lump(.24, .86, -.46, .62, .42, '#2f6a28');
      for (let i = 0; i < 7; i++) { const a = i * 2.1; add(BOX, '#8a5a28', M(Math.sin(a) * .55, .82 + (i % 3) * .12, Math.cos(a) * .5, .06, .07, .06)); }
    } else if (k === 'willow') {
      add(CYL, bark, M(.06, .45, 0, .2, .9, .2, 0, 0, -.12)); add(BOX, bark, M(.1, .95, 0, .1, .3, .1, 0, 0, .4));
      // The whole leafy part is one piece made of the same small clumps: a dome of them for the crown, and from its rim
      // strings of longer clumps that fall towards the ground, thinning as they go, so the strands grow out of the crown.
      const W = new Builder(), cx = .08, cols = ['#9ab855', '#86a446', '#b4cc6a', '#a6c05e'];
      W.add(ICO, '#8aa84a', M(cx, 1.18, 0, .9, .4, .9));
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; W.add(ICO, cols[i % 4], M(cx + Math.sin(a) * .42, 1.12, Math.cos(a) * .42, .44, .34, .44, a)); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; W.add(ICO, cols[(i + 2) % 4], M(cx + Math.sin(a) * .2, 1.32, Math.cos(a) * .2, .4, .3, .4, a)); }
      W.add(ICO, '#b4cc6a', M(cx, 1.44, 0, .3, .22, .3));
      // strands bunch up here and there and leave gaps elsewhere, each its own length (a fixed seed: every willow is the
      // same shape, turned a different way)
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // 12 round the rim and 6 further in, under the crown; all hang straight down
      for (let i = 0; i < 18; i++) {
        const outer = i < 12, a = (outer ? i / 12 : (i - 12) / 6 + .08) * 6.283 + (rnd() - .5) * .9, sa = Math.sin(a), ca = Math.cos(a);
        const drop = 2 + Math.floor(rnd() * (outer ? 5 : 4)), r = outer ? .5 + rnd() * .1 : .22 + rnd() * .14;
        for (let k2 = 0; k2 < drop; k2++) {
          const y = (outer ? 1.0 : 1.02) - k2 * .2, w = .2 - k2 * .022;
          W.add(ICO, cols[(i + k2) % 4], M(cx + sa * r, y, ca * r, w, .3, w * .8, a));
        }
      }
      p.push({ g: W.geometry(), c: '#ffffff', m: new THREE.Matrix4(), live: 1, vc: true });
    } else if (k === 'maple') {
      trunk(.1, .95);
      add(BOX, bark, M(.12, .9, 0, .07, .3, .07, 0, 0, -.6));
      lump(0, 1.0, 0, .98, .62, '#c8402a'); lump(.28, 1.15, .1, .6, .5, '#e0702a'); lump(-.26, 1.18, -.08, .6, .5, '#b0321f');
      lump(0, 1.42, 0, .74, .56, '#e0702a'); lump(.06, 1.75, .02, .46, .42, '#f0a838'); lump(-.12, 1.3, .3, .44, .38, '#f0a838');
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .32 + (i % 3) * .14; add(BOX, ['#d04a2a', '#e8862e', '#f0b040'][i % 3], M(Math.sin(a) * r, .012, Math.cos(a) * r, .1, .012, .08, a), 2); }
    } else if (k === 'yew') {
      trunk(.15, .55);
      [[.8, .55, .55, '#1b4436'], [.66, .88, .55, '#22513f'], [.52, 1.2, .52, '#1b4436'], [.38, 1.5, .5, '#285e4a'], [.22, 1.78, .4, '#22513f']].forEach(([r, y, h, c], i) => add(CONE, c, M(0, y, 0, r * 2, h, r * 2, i * .5)));
      for (let i = 0; i < 12; i++) { const a = i * 2.2, t = i % 4, r = [.62, .5, .38, .26][t] * .85, y = [.42, .75, 1.07, 1.38][t]; add(BOX, '#d8282a', M(Math.sin(a) * r, y, Math.cos(a) * r, .06, .06, .06)); }
    } else {
      trunk(.075, .58);
      lump(0, .84, 0, .78, .7, '#4c9c3e'); lump(.14, .98, .08, .44, .38, '#62b44c'); lump(-.16, .76, -.08, .4, .36, '#3c8432');
    }
    p.push({ g: CYL, c: bark, m: M(0, .1, 0, k === 'oak' ? .36 : .26, .2, k === 'oak' ? .36 : .26), live: 0 }, { g: CYL, c: '#c9a26b', m: M(0, .205, 0, k === 'oak' ? .34 : .24, .02, k === 'oak' ? .34 : .24), live: 0 });
    return p;
  }
  const treeSets = [];
  function buildTrees() {
    const byKind = {};
    World.objs.forEach(o => { if (o && o.t === 'tree') (byKind[o.k] = byKind[o.k] || []).push(o); });
    for (const k in byKind) {
      const trees = byKind[k], parts = treeParts(k), meshes = parts.map(pt => {
        const m = new THREE.InstancedMesh(pt.g, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, vertexColors: !!pt.vc }), trees.length);
        m.castShadow = true; m.receiveShadow = true; m.userData.trees = trees; scene.add(m); return m;
      });
      const set = { k, trees, parts, meshes, base: [] };
      trees.forEach((o, i) => {
        // no two the same size: each its own overall size, and on top of that its own height and spread, so a wood mixes tall slim trees with low broad ones
        const h = hash(o.x, o.y), u = (hash(o.x * 3 + 1, o.y * 5 + 2) % 1000) / 1000, s = (.8 + .45 * (u * u * .6 + u * .4)) * 1.6 * (TREE_SIZE[k] || 1), sy = 2 * (.86 + (hash(o.x + 37, o.y + 11) % 1000) / 1000 * .32), wd = .9 + (hash(o.x + 71, o.y + 53) % 1000) / 1000 * .22;
        set.base[i] = M(o.x, Math.min(heightAt(o.x - .2, o.y - .2), heightAt(o.x + .2, o.y - .2), heightAt(o.x - .2, o.y + .2), heightAt(o.x + .2, o.y + .2)) - .02, o.y, s * 1.3 * wd, s * sy, s * 1.3 * wd, (h % 628) / 100);
        o._set = set; o._i = i; o._dead = null;
        parts.forEach((pt, j) => meshes[j].setColorAt(i, new THREE.Color(pt.c).multiplyScalar(.92 + ((h >> (j + 3)) % 16) / 100)));
      });
      treeSets.push(set);
    }
  }
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _m = new THREE.Matrix4();
  function placeTree(o, wobble) {
    const set = o._set, i = o._i, dead = !!o.dead;
    const base = wobble ? _m.copy(set.base[i]).multiply(new THREE.Matrix4().makeRotationZ(wobble)) : set.base[i];
    set.parts.forEach((pt, j) => { set.meshes[j].setMatrixAt(i, pt.live === 2 || (pt.live === 1) !== dead ? new THREE.Matrix4().multiplyMatrices(base, pt.m) : ZERO); set.meshes[j].instanceMatrix.needsUpdate = true; });
    o._dead = dead;
  }

  // ---------- rocks ----------
  const rocks = [];
  // each ore breaks out of its rock as big chunks of its own shape. A chunk is drawn round its own little frame: it sits
  // on the rock's surface at the origin and stands out along +z, with +y up, so it can be set into any face of the rock
  const PI2 = Math.PI / 2;
  const ROCKS_LOOK = {
    // copper: round knobbly nuggets, bright orange, with green patina in the cracks
    copper: { stone: ['#8a7660', '#7d6b58'], size: [1, 1], chunk(B) {
      B.add(ICO, '#c86a2c', M(0, 0, .1, .42, .36, .38, .3)).add(ICO, '#e08a48', M(.13, .1, .2, .22, .2, .2, 1)).add(ICO, '#b05a26', M(-.14, -.06, .18, .22, .2, .2, 2))
        .add(ICO, '#f0a868', M(.02, .05, .3, .14, .12, .12)).add(ICO, '#5aa888', M(-.07, .14, .2, .1, .08, .08)).add(ICO, '#4a9878', M(.15, -.1, .15, .09, .07, .08)); } },
    // tin: a book of thin silvery plates stacked one on another, fanning out of the stone
    tin: { stone: ['#7c8290', '#70768a'], size: [1, .9], chunk(B) {
      for (let i = 0; i < 4; i++) { const w = .32 - Math.abs(i - 1.5) * .05, y = -.1 + i * .07, z = .12 + (i % 2) * .03, r = (i - 1.5) * .18;
        B.box('#4a5058', (i - 1.5) * .015, y - .022, z, w + .01, .012, w * .85 + .01, r, .15).box(i % 2 ? '#c4ccd6' : '#97a1ac', (i - 1.5) * .015, y, z, w, .04, w * .85, r, .15); }
      B.box('#eef4fa', .03, .135, .2, .1, .012, .05, .27, .15); } },
    // iron: square blocks grown into each other, rust red and dark metal
    iron: { stone: ['#8a6a5e', '#7c5e54'], size: [1.05, 1.05], chunk(B) {
      B.box('#6a3a2c', 0, 0, .12, .3, .3, .3, .4, .3, .2).box('#8a4a34', .14, .1, .22, .2, .2, .2, 1.1, .6, .1).box('#4e2a22', -.14, -.08, .2, .19, .19, .19, .2, .9, .5)
        .box('#a86448', .02, .17, .17, .13, .13, .13, .7, .2, .8).box('#5a5a62', -.05, -.15, .14, .12, .12, .12, 1.3, .4, .4); } },
    // coal: a jagged black lump with sharp splinters breaking off it and a few glassy faces
    coal: { stone: ['#4a4648', '#3e3a3e'], size: [1.2, .75], chunk(B) {
      B.add(DODE, '#1a181c', M(0, 0, .1, .44, .38, .4, .5, .3)).add(DODE, '#2e2c36', M(.1, .1, .18, .2, .18, .18, 1.2))
        .add(CONE, '#151316', M(.12, .05, .3, .14, .34, .14, .3, PI2 - .3, -.4)).add(CONE, '#242228', M(-.13, -.04, .28, .12, .3, .12, .5, PI2 + .2, .5))
        .add(CONE, '#151316', M(0, .17, .22, .1, .26, .1, 0, PI2 - .9, 0)).add(DODE, '#4a4a5a', M(-.05, -.12, .24, .1, .08, .08, .7)); } },
    // rune essence: pale lilac columns of crystal with pointed tips
    essence: { stone: ['#b8b2c8', '#a8a2bc'], size: [1.1, 1.2], chunk(B) {
      for (const [x, y, l, rx, rz] of [[0, 0, .46, 0, 0], [.11, .06, .32, -.35, -.3], [-.1, -.05, .36, .3, .35]]) {
        const T = new THREE.Matrix4().compose(new V3(x, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI2 + rx, 0, rz)), new V3(1, 1, 1));
        B.add(CYL, '#cfc4f4', T.clone().multiply(M(0, l / 2, 0, .12, l, .12))).add(CONE, '#e8e0ff', T.clone().multiply(M(0, l + .06, 0, .12, .12, .12)));
      } } },
    // moonsilver: long glowing needles bursting out in a spray
    moonsilver: { stone: ['#4a5468', '#3e4658'], size: [.95, 1.15], chunk(B) {
      for (const [x, y, l, rx, rz, c] of [[0, 0, .62, 0, 0, '#c8f4ff'], [.1, .05, .44, -.4, -.4, '#7fd8ea'], [-.1, .04, .48, -.3, .45, '#7fd8ea'], [.02, -.1, .4, .45, .1, '#a8ecf8'], [-.06, -.06, .3, .35, .6, '#c8f4ff']])
        B.add(CONE, c, new THREE.Matrix4().compose(new V3(x, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI2 + rx, 0, rz)), new V3(1, 1, 1)).multiply(M(0, l / 2, 0, .11, l, .11))); } },    // silver: thin bright white veins and flecks running through a pale stone
    silver: { stone: ['#a4a6ae', '#9a9ca6'], size: [1, 1], chunk(B) {
      B.box('#e8ecf2', 0, 0, .12, .36, .06, .08, .3, .2, .1).box('#f6f8fc', .04, .1, .15, .26, .05, .07, -.5, .3, .2).box('#cfd4dc', -.1, -.1, .14, .22, .05, .07, .9, .1, .4)
        .add(ICO, '#f2f4f8', M(.12, -.04, .2, .07, .06, .06)).add(ICO, '#e0e4ea', M(-.14, .08, .2, .06, .05, .05, 1)).add(ICO, '#ffffff', M(.02, .02, .22, .05, .04, .04, 2)); } },
    // clay: soft rounded lumps of pale brown-grey clay, smoothed and slumped
    clay: { stone: ['#8a7a6a', '#7e6e60'], size: [1.1, .8], chunk(B) {
      B.add(ICO, '#a89480', M(0, 0, .1, .32, .2, .28, .3)).add(ICO, '#b8a48e', M(.14, .06, .14, .18, .12, .16, 1)).add(ICO, '#988470', M(-.14, -.04, .14, .17, .11, .15, 2)); } },
    // gold: rich yellow nuggets glinting out of a dark stone
    gold: { stone: ['#6e6258', '#625850'], size: [1, 1], chunk(B) {
      B.add(ICO, '#d9a52c', M(0, 0, .12, .26, .22, .22, .4)).add(ICO, '#f2c448', M(.12, .08, .18, .14, .12, .12, 1)).add(ICO, '#b8861e', M(-.12, -.06, .16, .15, .13, .13, 2))
        .add(ICO, '#ffe58a', M(.03, .06, .26, .08, .07, .07)); } },
  };
  // set one chunk of ore into a rock at (x, y, z), standing out towards angle a (and tipped up by tilt), turned on its own
  // axis by roll and scaled by k
  function oreChunk(B, R, x, y, z, a, tilt, roll, k) {
    const T = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, PI2 - a, roll, 'YXZ')), new V3(k, k, k));
    const S = Object.create(B); S.add = (g, c, m) => { B.add(g, c, T.clone().multiply(m)); return S; }; R.chunk(S);
  }
  function buildRocks() {
    World.objs.forEach(o => {
      if (!o || o.t !== 'rock') return;
      const h = hash(o.x, o.y), g = new THREE.Group(), body = new Builder(), ore = new Builder(), k = o.k;
      // each ore has its own rock and its own look: a smallish boulder with big chunks of the ore breaking out of it
      // (round copper nuggets, stacked tin plates, iron blocks, jagged coal, glowing moonsilver needles)
      const R = ROCKS_LOOK[k] || ROCKS_LOOK.copper, grey = R.stone[h % R.stone.length], [w, ht] = R.size;
      const oreMat = () => o.k === 'moonsilver' ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x2a6a78 }) : o.k === 'gold' ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x3a2a00 }) : VC();
      if (World.get(o.x, o.y) === T.ROCKY) {
        // in the quarry the rock is part of the hillside: a heap of angular stones grown together with the rocks beside
        // it, the ore breaking out of three of its faces and its top
        body.add(DODE, grey, M(0, .25, 0, 1, .8, .95, h % 6)).add(DODE, Art.shade(grey, -.12), M(.17, .55, -.12, .62, .55, .6, h % 4))
          .add(DODE, Art.shade(grey, .08), M(-.24, .42, .17, .55, .48, .55, h % 5)).add(DODE, Art.shade(grey, -.18), M(-.34, .08, -.3, .48, .32, .44, h % 7));
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = World.obj(o.x + a, o.y + b); if (n && n.t === 'rock') body.add(DODE, Art.shade(grey, -.07), M(a * .55, .4, b * .55, .85, .8, .85, (h >> 3) % 6)); }
        // the main stone is about .5 across at y .25, narrowing above and below: each chunk sits at its surface
        for (let s = 0; s < 3; s++) { const a = (h % 7) + s * 2.1, yy = .34 + s * .1, rr = .42 * Math.sqrt(Math.max(.1, 1 - ((yy - .25) / .45) ** 2));
          oreChunk(ore, R, Math.cos(a) * rr, yy, Math.sin(a) * rr, a, .35 + s * .12, s * 1.7 + h % 3, .85); }
        oreChunk(ore, R, .05, .62, -.02, h % 6, PI2 - .25, h % 5, .75);
        g.add(body.mesh(), ore.mesh(oreMat())); g.position.set(o.x, heightAt(o.x, o.y) - .15, o.y);
        g.userData.tile = () => [o.x, o.y]; scene.add(g); rocks.push({ o, ore: g.children[1] });
        return;
      }
      body.add(DODE, grey, M(0, .17 * ht, 0, .52 * w, .38 * ht, .48 * w, h % 6)).add(DODE, Art.shade(grey, .1), M(.08, .3 * ht, -.05, .28 * w, .22 * ht, .26 * w, h % 4)).add(DODE, Art.shade(grey, -.1), M(-.14 * w, .1, .1, .24 * w, .18, .24 * w));
      for (let s = 0; s < 3; s++) { const a = (h % 7) + s * 2.1; oreChunk(ore, R, Math.cos(a) * .2 * w, (.13 + (s % 2) * .06) * ht, Math.sin(a) * .2 * w, a, .35, s * 1.7, .72); }
      oreChunk(ore, R, 0, .32 * ht, 0, h % 6, PI2 - .2, h % 5, .65);
      const bm = body.mesh(), om = ore.mesh(oreMat());
      g.add(bm, om); g.position.set(o.x, heightAt(o.x, o.y), o.y); g.rotation.y = (h % 628) / 100;
      { const [sx, sz] = slopeAt(o.x, o.y); if (Math.abs(sx) + Math.abs(sz) > .03) g.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(-sx, 1, -sz).normalize())); }
      g.userData.tile = () => [o.x, o.y]; scene.add(g); rocks.push({ o, ore: om });
    });
  }

  // ---------- everything else that stands still ----------
  const fruitMat = VC(), emberMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x7a2a08 }), fruits = [];
  function fruit(o, mat, show) { const F = new Builder(); fruits.push({ o, F, mat: mat || fruitMat, show }); return F; }
  const anim = { fires: [], spots: [], glows: [], sails: [], boats: null, fountains: [], spin: [], ropes: [], gates: [] }, LIGHT_SRC = [];
  // lamp glass and lit windows of the lighthouse: plain by day, glowing after dark
  const glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xffb050, emissiveIntensity: 0 });
  const crystalMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x2a8090 });
  const FLAME = new THREE.MeshBasicMaterial({ color: 0xff8a2a }), FLAME2 = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  function addFlame(x, y, z, k) {
    const a = new THREE.Mesh(CONE, FLAME), b = new THREE.Mesh(CONE, FLAME2);
    a.scale.set(.22 * k, .4 * k, .22 * k); b.scale.set(.12 * k, .26 * k, .12 * k); a.position.set(x, y + .2 * k, z); b.position.set(x, y + .14 * k, z);
    scene.add(a, b); anim.fires.push({ a, b, k, y, seed: x * 7 + z });
  }
  // furniture is built facing +z, then turned to face away from the wall it stands against
  function facing(x, z) {
    const w = (a, b) => World.get(a, b) === T.WALL;
    return w(x, z - 1) ? 0 : w(x - 1, z) ? Math.PI / 2 : w(x + 1, z) ? -Math.PI / 2 : w(x, z + 1) ? Math.PI : 0;
  }
  // a builder that draws everything k times bigger, grown from the point (ox, oy, oz)
  function scaled(B, ox, oy, oz, k) {
    const S = Object.create(B), T = new THREE.Matrix4().makeTranslation(ox, oy, oz).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-ox, -oy, -oz));
    S.add = (g, c, m) => { B.add(g, c, T.clone().multiply(m)); return S; }; return S;
  }
  function turned(B, x, y, z, a) {
    const c = Math.cos(a), s = Math.sin(a), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    return {
      box(col, lx, ly, lz, w, h, d, ry = 0, rx = 0, rz = 0) { const [px, pz] = P(lx, lz); B.box(col, px, y + ly, pz, w, h, d, a + ry, rx, rz); return this; },
      add(g, col, lx, ly, lz, sx, sy, sz, ry = 0, rx = 0, rz = 0) { const [px, pz] = P(lx, lz); B.add(g, col, M(px, y + ly, pz, sx, sy, sz, a + ry, rx, rz)); return this; },
    };
  }
  // which way a stove or furnace faces: towards the side you can stand on (south first, as they were drawn), so its
  // fire door never opens onto a wall. An angle for turned(): 0 faces +z (south), PI north, PI/2 east, -PI/2 west
  function frontA(x, z) {
    for (const [dx, dz, a] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) if (!World.blocked(x + dx, z + dz)) return a;
    return 0;
  }
  // the marks over the heads of people who want a word: a chunky gold ! or ?, outlined dark, drawn pixel by pixel
  const MARKS = {};
  function markMat(c) {
    if (MARKS[c]) return MARKS[c];
    const G7 = c === '!' ? ['.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '....', '.##.', '.##.'] : ['.###.', '##.##', '...##', '..##.', '.##..', '.##..', '.....', '.##..', '.##..'];
    const k = 3, w = G7[0].length, cv = document.createElement('canvas'); cv.width = (w + 2) * k; cv.height = (G7.length + 2) * k; const g = cv.getContext('2d');
    const on = (x, y) => G7[y] && G7[y][x] === '#';
    for (let y = -1; y <= G7.length; y++) for (let x = -1; x <= w; x++) if (!on(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => on(x + a, y + b))) { g.fillStyle = '#2a1a08'; g.fillRect((x + 1) * k, (y + 1) * k, k, k); }
    for (let y = 0; y < G7.length; y++) for (let x = 0; x < w; x++) if (on(x, y)) { g.fillStyle = y < 2 ? '#fff2a0' : '#ffcc2a'; g.fillRect((x + 1) * k, (y + 1) * k, k, k); g.fillStyle = '#d89a12'; if (!on(x + 1, y)) g.fillRect((x + 1) * k + k - 1, (y + 1) * k, 1, k); }
    const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
    return MARKS[c] = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false });
  }
  const CHAIR_A = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 };
  // ---------- sitting things on sloping ground ----------
  // The slope of the ground under a spot, as how much it rises per tile along x and along z.
  function slopeAt(x, z, r = .4) { return [(heightAt(x + r, z) - heightAt(x - r, z)) / (2 * r), (heightAt(x, z + r) - heightAt(x, z - r)) / (2 * r)]; }
  // Tall upright things (posts, poles, towers) stay plumb and are set down to the low side so they never float;
  // everything else is tipped to lie flat against the hillside.
  const UPRIGHT = new Set(['way', 'telescope', 'loom', 'spinwheel', 'bandstand', 'tradepost', 'paperpress', 'cavemouth', 'caverope', 'dipvat', 'tallowpot', 'glassfurnace', 'wisp', 'reedbed', 'flax', 'berth', 'wreck', 'seamark', 'zonebuoy', 'cargodrop', 'hopvine', 'kennel', 'nestbox', 'vat', 'slipway', 'findbench', 'sieve', 'runealtar', 'hotspot', 'lumber', 'agilnet', 'agilrope', 'potshelf', 'dryrack', 'brewpot', 'lamp', 'waylantern', 'sign', 'banner', 'totem', 'gobtower', 'windmill', 'lighthouse', 'menhir', 'statue', 'scarecrow', 'fence', 'stake', 'washline', 'noticeboard', 'taskboard', 'toolboard', 'rack', 'dummy', 'target', 'netrack', 'ladder', 'torch', 'hiderack', 'cage', 'shrine', 'well', 'coop', 'hunterhut', 'tent', 'gobhut', 'stall', 'cart', 'wagon', 'minelamp']);
  function slopeMatrix(t, x, y, z) {
    const [sx, sz] = slopeAt(x, z); if (Math.abs(sx) + Math.abs(sz) < .03) return null;
    if (UPRIGHT.has(t)) { const low = Math.min(heightAt(x - .35, z - .35), heightAt(x + .35, z - .35), heightAt(x - .35, z + .35), heightAt(x + .35, z + .35)); return new THREE.Matrix4().makeTranslation(0, low - y, 0); }
    const n = new V3(-sx, 1, -sz).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), n);
    return new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
  }
  // apply a matrix to everything a builder gained since `from` (positions and normals)
  function bend(Bd, from, m) {
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3();
    for (let i = from; i < Bd.p.length; i += 3) {
      v.set(Bd.p[i], Bd.p[i + 1], Bd.p[i + 2]).applyMatrix4(m); Bd.p[i] = v.x; Bd.p[i + 1] = v.y; Bd.p[i + 2] = v.z;
      v.set(Bd.n[i], Bd.n[i + 1], Bd.n[i + 2]).applyMatrix3(nm).normalize(); Bd.n[i] = v.x; Bd.n[i + 1] = v.y; Bd.n[i + 2] = v.z;
    }
  }
  // Your boat: a skiff, a cutter or a sloop, built along its length (bow toward +z before turning by r) into F.
  function boatParts(F, tier, cx, cy, cz, r, noOars) {
    const cs = Math.cos(r), sn = Math.sin(r);
    const p = (col, a, yy, b, w, hh, d) => F.box(col, cx + a * cs + b * sn, cy + yy, cz - a * sn + b * cs, w, hh, d, r);
    const L = [0, 1.2, 1.9, 2.5][tier], W = [0, .5, .76, .96][tier], H = [0, .18, .24, .3][tier], dk = '#6b4423', hull = tier === 3 ? '#f1ede4' : '#8a5a2b';
    p('#7a4a26', 0, .02, 0, W - .04, .06, L);
    for (const s of [-1, 1]) p(hull, s * W / 2, H / 2 + .02, -.05, .06, H, L - .1);
    for (const s of [-1, 1]) p('#a8733a', s * W / 2, H + .03, -.05, .08, .03, L - .1);
    p(hull, 0, H / 2 + .02, -L / 2 + .02, W, H, .06);
    // the bow narrows to a point
    for (const s of [-1, 1]) p(hull, s * W * .28, H / 2 + .04, L / 2 - .07, .06, H + .02, .26);
    p(dk, 0, H / 2 + .06, L / 2 + .03, .12, H + .06, .12);
    p(tier === 1 ? '#a8733a' : tier === 2 ? '#3b78c2' : '#c9a23a', 0, .05, 0, W + .04, .04, L - .2);
    if (tier === 1) { p('#c9965a', 0, .14, .02, W - .04, .04, .16); if (!noOars) for (const s of [-1, 1]) p('#c9965a', s * (W / 2 + .12), .2, -.05, .04, .04, .8); return; }
    const mh = tier === 2 ? 1.9 : 2.5;
    p(dk, 0, mh / 2, .2, .07, mh, .07); p(dk, 0, .5, -.15, .05, .05, L * .45);
    p('#f4f1e8', 0, .55 + (mh - .7) / 2, -.12, .02, mh - .7, L * .38);
    p('#e8e0d0', 0, .45 + (mh - .9) / 2, .2 + L * .2, .02, mh - .95, L * .18);
    p('#c0392b', 0, mh + .05, .32, .02, .1, .2);
    if (tier === 3) {
      p('#a8733a', 0, .35, -L / 2 + .45, .6, .3, .55); p(dk, 0, .52, -L / 2 + .45, .66, .05, .61); p('#3a4a6a', .301, .36, -L / 2 + .45, .01, .1, .2);
      p(dk, 0, 1.6 / 2, L / 2 - .5, .06, 1.6, .06); p('#f4f1e8', 0, .5 + .45, L / 2 - .65, .02, .9, .4);
    }
  }
  function buildStatics() {
    let B = new Builder(), L = new Builder(); const C = new Builder(), BT = new Builder(), wood = '#8a5a2b', woodD = '#6b4423', stone = '#8b8a94', iron = '#4a4a55';
    World.objs.forEach(o => {
      if (!o) return;
      const x = o.x, z = o.y, y = heightAt(x, z), h = hash(x, z);
      const mark = [B.p.length, L.p.length, C.p.length, BT.p.length], nf = fruits.length;
      seatObj(o, x, y, z, mark, nf);
    });
    // ...and once each thing is built, settle it onto the slope it stands on
    function seatObj(o, x, y, z, mark, nf) {
      buildObj(o, x, y, z);
      if (x > 140) return;
      const m = slopeMatrix(o.t, x, y, z); if (!m) return;
      [B, L, C, BT].forEach((Bd, i) => bend(Bd, mark[i], m));
      for (let i = nf; i < fruits.length; i++) bend(fruits[i].F, 0, m);
    }
    // a space on the homestead plot: pegs and string while it is empty, and a model for every piece that can be built
    // there, each shown only while it is the one standing
    function buildHotspot(o, x, y, z, h) {
      const k = o.k, is = id => () => !!P && !!P.flags.house && P.flags.house[k] === id, none = () => !P || !P.flags.house || !P.flags.house[k];
      const E = fruit(o, null, none);
      for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) E.box('#8a5a2b', x + a, y + .1, z + b, .05, .2, .05);
      E.box('#e9e4da', x, y + .17, z - .4, .8, .012, .012).box('#e9e4da', x, y + .17, z + .4, .8, .012, .012).box('#e9e4da', x - .4, y + .17, z, .012, .012, .8).box('#e9e4da', x + .4, y + .17, z, .012, .012, .8);
      const glow = col => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: new THREE.Color(col).multiplyScalar(.6) });
      const legs = (F, c, w, d, hh, t = .06) => { for (const a of [-w / 2, w / 2]) for (const b of [-d / 2, d / 2]) F.box(c, x + a, y + hh / 2, z + b, t, hh, t); return F; };
      switch (k) {
        case 'seat': {
          legs(fruit(o, null, is('bench')), '#8a5a2b', .7, .24, .26).box('#c9965a', x, y + .29, z, .86, .06, .32);
          legs(fruit(o, null, is('oak_bench')), '#6b4423', .7, .26, .28).box('#a8733a', x, y + .31, z + .04, .88, .07, .34).box('#a8733a', x, y + .58, z - .15, .88, .26, .05).box('#6b4423', x - .43, y + .45, z - .15, .06, .3, .06).box('#6b4423', x + .43, y + .45, z - .15, .06, .3, .06);
          legs(fruit(o, null, is('maple_settle')), '#b8864a', .82, .34, .3).box('#d8a860', x, y + .33, z + .04, .94, .08, .42).box('#d8a860', x, y + .7, z - .18, .94, .5, .06).box('#c8964a', x - .46, y + .45, z + .02, .06, .26, .42).box('#c8964a', x + .46, y + .45, z + .02, .06, .26, .42)
            .box('#a83c3c', x - .2, y + .4, z + .04, .34, .06, .3).box('#a83c3c', x + .2, y + .4, z + .04, .34, .06, .3);
          break;
        }
        case 'chair': {
          legs(fruit(o, null, is('chair')), '#8a5a2b', .36, .34, .26).box('#b07a40', x, y + .29, z, .44, .05, .42).box('#8a5a2b', x - .19, y + .55, z - .18, .05, .5, .05).box('#8a5a2b', x + .19, y + .55, z - .18, .05, .5, .05)
            .box('#b07a40', x, y + .66, z - .18, .4, .08, .04).box('#b07a40', x, y + .5, z - .18, .4, .06, .04);
          break;
        }
        case 'stand': {
          legs(fruit(o, null, is('nightstand')), '#7a4e28', .36, .36, .1).box('#9a6a3a', x, y + .3, z, .44, .34, .4).box('#6b4423', x, y + .34, z + .205, .34, .12, .01).box('#e8b923', x, y + .34, z + .215, .05, .03, .02)
            .box('#b07a40', x, y + .48, z, .48, .04, .44).add(CYL12, '#e9e4da', M(x + .1, y + .54, z - .05, .08, .08, .08)).add(ICO, '#ffd27a', M(x + .1, y + .62, z - .05, .04, .05, .04));
          break;
        }
        case 'table': {
          legs(fruit(o, null, is('table')), '#8a5a2b', .7, .5, .48).box('#c9965a', x, y + .5, z, .86, .06, .66);
          legs(fruit(o, null, is('oak_table')), '#6b4423', .72, .54, .5).box('#a8733a', x, y + .53, z, .92, .07, .72).box('#e9e4da', x, y + .57, z, .4, .01, .7).add(CYL12, '#d8d0c0', M(x - .2, y + .6, z + .1, .16, .04, .16));
          legs(fruit(o, null, is('maple_table')), '#b8864a', .76, .56, .5, .08).box('#d8a860', x, y + .54, z, .96, .07, .76).box('#3f6fb5', x, y + .58, z, .98, .012, .5)
            .add(CYL12, '#e8b923', M(x + .2, y + .64, z, .1, .12, .1)).add(ICO, '#c8302a', M(x + .2, y + .72, z, .1, .08, .1)).add(CYL12, '#e9e4da', M(x - .22, y + .6, z - .1, .18, .04, .18));
          break;
        }
        case 'hearth': {
          const f1 = fruit(o, null, is('firepit'));
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; f1.add(DODE, i % 2 ? '#7d7873' : '#8b8680', M(x + Math.cos(a) * .32, y + .07, z + Math.sin(a) * .32, .16, .12, .16, a)); }
          f1.add(CYL, '#6b4423', M(x, y + .08, z, .08, .5, .08, 0, Math.PI / 2, .5)).add(CYL, '#553319', M(x, y + .08, z, .08, .5, .08, 0, Math.PI / 2, -.7));
          fruit(o, emberMat, is('firepit')).add(ICO, '#ff8a3a', M(x, y + .14, z, .22, .14, .22));
          const f2 = fruit(o, null, is('stone_hearth'));
          f2.box('#8b8a94', x, y + .35, z - .1, .9, .7, .6).box('#7a7984', x, y + .74, z - .1, .96, .08, .66).box('#2a2226', x, y + .28, z + .2, .5, .36, .02).box('#8b8a94', x, y + 1.05, z - .2, .36, .6, .34);
          fruit(o, emberMat, is('stone_hearth')).add(ICO, '#ff8a3a', M(x, y + .18, z + .14, .3, .12, .16));
          const f3 = fruit(o, null, is('iron_range'));
          f3.box('#3a3a44', x, y + .38, z - .05, .92, .76, .66).box('#4a4a55', x, y + .78, z - .05, .96, .06, .7).box('#2a2226', x - .2, y + .3, z + .29, .36, .3, .02).box('#5e5e6b', x + .25, y + .3, z + .29, .3, .3, .02)
            .add(CYL12, '#2a2a33', M(x - .2, y + .83, z - .1, .26, .04, .26)).add(CYL12, '#2a2a33', M(x + .2, y + .83, z - .1, .22, .04, .22)).add(CYL12, '#3a3a44', M(x + .3, y + 1.25, z - .25, .16, .9, .16));
          fruit(o, emberMat, is('iron_range')).box('#ff8a3a', x - .2, y + .3, z + .3, .3, .22, .01);
          break;
        }
        case 'bench': {
          for (const id of ['workbench', 'oak_workbench']) {
            const F = fruit(o, null, is(id)), c = id === 'workbench' ? '#c9965a' : '#a8733a', d = id === 'workbench' ? '#8a5a2b' : '#6b4423';
            legs(F, d, .74, .46, .5, .08).box(c, x, y + .52, z, .92, .08, .62).box(d, x, y + .16, z, .8, .04, .5)
              .box('#5e5e6b', x - .32, y + .62, z - .2, .14, .12, .1).box('#c9cdd6', x + .05, y + .57, z + .1, .3, .02, .08, .5).box('#7d5230', x + .25, y + .58, z - .1, .2, .04, .04, -.4);
            if (id === 'oak_workbench') F.add(CYL, '#6b4423', M(x + .3, y + .14, z + .55, .3, .28, .3)).box('#4a4a55', x + .3, y + .34, z + .55, .18, .12, .14).box('#5e5e6b', x + .3, y + .44, z + .55, .4, .1, .18).box('#5e5e6b', x + .54, y + .44, z + .55, .12, .06, .1);
          }
          break;
        }
        case 'pool': {
          const F = fruit(o, null, is('pool'));
          F.add(CYL12, '#9a99a3', M(x, y + .14, z, .96, .28, .96)).add(CYL12, '#b0afb8', M(x, y + .29, z, 1, .04, 1));
          fruit(o, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x1a4a7a }), is('pool')).add(CYL12, '#5ab0f0', M(x, y + .318, z, .84, .02, .84)).add(ICO, '#b8e0ff', M(x, y + .36, z, .12, .08, .12));
          break;
        }
        case 'larder': {
          [['larder', '#c9965a', '#8a5a2b'], ['oak_larder', '#a8733a', '#6b4423'], ['maple_larder', '#d8a860', '#b8864a']].forEach(([id, c, d], i) => {
            const F = fruit(o, null, is(id)), hh = .9 + i * .15;
            F.box(c, x, y + hh / 2, z - .1, .84, hh, .5).box(d, x, y + hh + .03, z - .1, .9, .06, .56).box(d, x - .2, y + hh / 2, z + .16, .38, hh - .12, .02).box(d, x + .2, y + hh / 2, z + .16, .38, hh - .12, .02)
              .box('#e8b923', x - .04, y + hh / 2, z + .18, .03, .08, .02).box('#e8b923', x + .04, y + hh / 2, z + .18, .03, .08, .02);
            if (i) F.box('#c98a4a', x - .25, y + hh + .12, z - .1, .26, .16, .2).add(ICO, '#c8302a', M(x + .2, y + hh + .1, z - .1, .12, .12, .12));
          });
          break;
        }
        case 'altar': {
          const F = fruit(o, null, is('oak_altar'));
          F.box('#a8733a', x, y + .3, z, .9, .6, .5).box('#6b4423', x, y + .62, z, .96, .06, .56).box('#e9e4da', x, y + .655, z, .5, .01, .58).box('#e9e4da', x, y + .45, z + .27, .5, .4, .01)
            .add(CYL12, '#f4f0e0', M(x - .32, y + .74, z, .06, .18, .06)).add(CYL12, '#f4f0e0', M(x + .32, y + .74, z, .06, .18, .06)).box('#e8b923', x, y + .5, z + .275, .06, .2, .01).box('#e8b923', x, y + .54, z + .275, .16, .05, .01);
          const G2 = fruit(o, null, is('maple_altar'));
          G2.box('#d8a860', x, y + .32, z, 1, .64, .56).box('#b8864a', x, y + .66, z, 1.06, .06, .62).box('#3f6fb5', x, y + .695, z, .56, .01, .64).box('#3f6fb5', x, y + .48, z + .3, .56, .42, .01)
            .box('#e8b923', x, y + .52, z + .305, .06, .24, .01).box('#e8b923', x, y + .57, z + .305, .2, .05, .01).add(CYL12, '#e8b923', M(x - .36, y + .78, z, .08, .22, .08)).add(CYL12, '#e8b923', M(x + .36, y + .78, z, .08, .22, .08)).add(ICO, '#3b78c2', M(x, y + .76, z, .1, .1, .1));
          break;
        }
        case 'portal': {
          [['portal', '#a8733a', '#7fa8ff'], ['grand_portal', '#9a99a3', '#b080e0']].forEach(([id, frame, swirl], i) => {
            const F = fruit(o, null, is(id));
            F.box(frame, x - .42, y + .75, z, .14, 1.5, .2).box(frame, x + .42, y + .75, z, .14, 1.5, .2).box(frame, x, y + 1.54, z, 1.04, .14, .22).box(frame, x, y + .04, z, 1, .08, .4);
            if (i) F.add(ICO, '#e8b923', M(x, y + 1.66, z, .12, .12, .12)).add(DODE, '#8b8a94', M(x - .42, y + 1.6, z, .2, .18, .24)).add(DODE, '#8b8a94', M(x + .42, y + 1.6, z, .2, .18, .24));
            fruit(o, glow(swirl), is(id)).box(swirl, x, y + .76, z, .7, 1.36, .03).box('#ffffff', x, y + .76, z + .02, .3, .6, .01, .4);
          });
          break;
        }
      }
    }
    function buildObj(o, x, y, z) {
      const h = hash(x, z);
      switch (o.t) {
        case 'way': {
          // a way to another place (js/places.js): a trapdoor of its own, or the look of a ladder, a cave mouth or a rope
          const L = WAYS[o.k].look;
          if (L === 'trapdoor') {
            B.box('#2a1c10', x, y + .01, z, .86, .02, .86).box('#7a5230', x, y + .04, z, .76, .05, .76);
            for (const a of [-.24, 0, .24]) B.box('#5e3e22', x + a, y + .07, z, .02, .01, .74);
            for (const a of [-.26, .26]) B.box('#4a4a52', x, y + .075, z + a, .78, .015, .07);
            B.add(CYL12, '#8a8a94', M(x + .2, y + .085, z, .1, .015, .1)).add(CYL12, '#5e3e22', M(x + .2, y + .09, z, .06, .016, .06));
          } else if (L === 'stairs') {
            // a staircase climbing west from this tile (its foot) over the two beside it, up into the stairwell (upstairs you
            // step off it onto the boards just west, a tile short of the wall), with a handrail on its open side
            const N = 8, run = 3 / N, top = 1.9;
            for (let i = 0; i < N; i++) { const hh = (i + 1) * top / N, cx = x + .5 - run * (i + .5);
              B.box('#6b4423', cx, y + hh / 2, z, run, hh, .8).box('#a8733a', cx, y + hh - .02, z, run + .02, .04, .84); }
            for (const i of [0, 3, 6]) { const hh = (i + 1) * top / N; B.box('#5a3a1e', x + .5 - run * (i + .5), y + hh + .3, z + .44, .05, .6, .05); }
            B.box('#7d5230', x - 1, y + top / 2 + .62, z + .44, Math.hypot(3, top), .05, .06, 0, 0, -Math.atan2(top, 3));
          } else if (L === 'stairsdown') {
            // the stairwell: an opening in the boards over the stairs, the top steps at its west end where you step on,
            // dropping away east, and a rail along its sides and across the far (east) end
            B.box('#140c06', x - 1, y + .012, z, 3, .02, .9);
            for (let i = 0; i < 6; i++) B.box(Art.shade('#8a5a32', -i * .12), x - 2.3 + i * .36, y + .02, z, .3, .01, .82);
            for (const sz of [-.48, .48]) { for (const a of [-2.45, -1, .45]) B.box('#5a3a1e', x + a, y + .35, z + sz, .05, .7, .05); B.box('#7d5230', x - 1, y + .7, z + sz, 3, .05, .06); }
            B.box('#5a3a1e', x + .45, y + .35, z, .05, .7, .05).box('#7d5230', x + .45, y + .7, z, .06, .05, 1);
          } else buildObj(Object.assign({}, o, { t: { up: 'ladder', cavemouth: 'cavemouth', rope: 'caverope' }[L], k: 'up' }), x, y, z);
          break;
        }
        case 'bank':
          B.box(wood, x, y + .25, z, .8, .5, .6).box('#a8733a', x, y + .55, z, .84, .14, .64).box('#e8b923', x, y + .4, z, .86, .06, .66).box('#e8b923', x, y + .4, z + .33, .12, .16, .02); break;
        case 'furnace': {
          const a = frontA(x, z), sa = Math.sin(a), ca = Math.cos(a), R = turned(B, x, y, z, a);
          R.box('#6d6872', 0, .5, 0, .9, 1, .85).box('#5d5862', 0, 1.2, -.1, .38, .5, .38).box('#2a2226', 0, .35, .4, .44, .4, .08).box('#8a8490', 0, 1.01, 0, .94, .06, .9);
          { const glow = new THREE.Mesh(BOX, FLAME); glow.scale.set(.36, .26, .02); glow.rotation.y = a; glow.position.set(x + sa * .44, y + .3, z + ca * .44); scene.add(glow); anim.glows.push(glow); }
          LIGHT_SRC.push([x + sa * .6, y + .4, z + ca * .6, 0xff8a3a, 2.2]); break;
        }
        case 'anvil':
          B.add(CYL, woodD, M(x, y + .16, z, .4, .32, .4)).box(iron, x, y + .38, z, .22, .14, .2).box('#5e5e6b', x, y + .5, z, .52, .12, .24).box('#5e5e6b', x + .3, y + .5, z, .14, .08, .14); break;
        case 'range': {
          const a = frontA(x, z), sa = Math.sin(a), ca = Math.cos(a), R = turned(B, x, y, z, a);
          R.box('#3f3a42', 0, .35, 0, .9, .7, .7).box('#5f5a66', 0, .72, 0, .94, .06, .74).box('#2a2628', 0, 1.05, -.25, .16, .6, .16).add(CYL12, '#9a9aa5', .15, .82, .05, .3, .18, .3).box('#1d181c', 0, .3, .36, .5, .3, .02);
          { const glow = new THREE.Mesh(BOX, FLAME); glow.scale.set(.4, .14, .02); glow.rotation.y = a; glow.position.set(x + sa * .37, y + .26, z + ca * .37); scene.add(glow); anim.glows.push(glow); }
          LIGHT_SRC.push([x + sa * .6, y + .4, z + ca * .6, 0xff8a3a, 1.6]); break;
        }
        case 'workbench':
          B.box('#b58445', x, y + .5, z, .95, .1, .6); for (const [a, b] of [[-.4, -.24], [.4, -.24], [-.4, .24], [.4, .24]]) B.box(woodD, x + a, y + .23, z + b, .08, .46, .08);
          B.box('#a8703c', x + .15, y + .57, z, .3, .03, .25).box('#d5d5e0', x - .25, y + .56, z + .05, .2, .02, .03); break;
        // the leatherworker's bench (Leatherworking): a low heavy table with a hide spread on it, a stitching clamp
        // standing at one end holding a half-sewn piece, an awl, a round knife and a spool of waxed thread
        case 'leatherbench': {
          const R = turned(B, x, y, z, frontA(x, z)), dk = '#5e3d22';
          R.box('#8a5c34', 0, .44, 0, .96, .09, .62); for (const [a, b] of [[-.42, -.24], [.42, -.24], [-.42, .24], [.42, .24]]) R.box(dk, a, .2, b, .09, .4, .09);
          R.box(dk, 0, .12, 0, .8, .04, .04);
          R.box('#b8864e', -.08, .495, .02, .56, .015, .44).box('#9a6a3a', -.08, .497, .02, .5, .012, .38).box('#c9965a', -.2, .5, -.05, .16, .01, .12);
          for (const a of [-.32, .16]) for (const b of [-.17, .21]) R.box('#d5d5e0', a, .505, b, .025, .012, .025);
          R.box(dk, .38, .62, -.08, .07, .26, .08).box(dk, .38, .62, .04, .07, .26, .08).box('#c9965a', .38, .74, -.02, .03, .14, .16).box('#e8dcc0', .38, .72, -.02, .035, .015, .12);
          R.add(CYL12, '#e8dcc0', .2, .53, .2, .08, .07, .08).add(CYL12, '#6a4a2a', .2, .53, .2, .03, .09, .03);
          R.box('#c9cdd6', .05, .51, -.22, .02, .015, .14).box(dk, .05, .51, -.13, .035, .03, .07);
          R.box('#c9cdd6', -.3, .51, .22, .1, .012, .06).box(dk, -.3, .51, .27, .03, .03, .06);
          break;
        }
        case 'crate': {
          // one crate, or (k) a stack of them, each turned a little so they look set down by hand rather than placed on a grid
          const crate = (cx, cy, cz, sz, a, col = '#a8733a') => { const R = turned(B, cx, cy, cz, a), hs = sz / 2;
            R.box(col, 0, hs, 0, sz, sz, sz); for (const s2 of [-1, 1]) R.box('#7d5230', 0, hs, s2 * (hs + .006), sz + .02, sz * .13, .012).box('#7d5230', s2 * (hs + .006), hs, 0, .012, sz * .13, sz + .02);
            R.box('#7d5230', 0, sz + .006, 0, sz + .02, .012, sz * .13); };
          const a0 = ((h % 7) - 3) * .06;
          if (o.k === 'stack') { crate(x - .2, y, z - .12, .5, a0); crate(x + .24, y, z + .1, .46, a0 + .25, '#9a6a34'); crate(x - .17, y + .5, z - .1, .42, a0 - .2, '#b8834a'); crate(x + .2, y, z - .34, .3, a0 + .5, '#b8834a'); }
          else if (o.k === 'pair') { crate(x - .16, y, z, .52, a0); crate(x + .22, y, z + .2, .4, a0 + .4, '#9a6a34'); }
          else crate(x, y, z, .6, a0);
          break;
        }
        case 'barrel': {
          // a barrel, or (k) a little huddle of three with one laid on its side
          const barrel = (bx, bz, sc) => B.add(CYL, '#8a5a2b', M(bx, y + .32 * sc, bz, .5 * sc, .64 * sc, .5 * sc)).add(CYL, iron, M(bx, y + .14 * sc, bz, .53 * sc, .05 * sc, .53 * sc)).add(CYL, iron, M(bx, y + .5 * sc, bz, .53 * sc, .05 * sc, .53 * sc)).add(CYL, '#b58445', M(bx, y + .645 * sc, bz, .44 * sc, .012, .44 * sc));
          if (o.k === 'three') { barrel(x - .2, z - .18, .82); barrel(x + .2, z - .16, .82); barrel(x, z + .17, .8);
            if (h % 2) B.add(CYL, '#7d5230', M(x + .05, y + .5 + .2, z, .4, .5, .4, 0, 0, Math.PI / 2)).add(CYL, iron, M(x + .05, y + .7, z, .43, .05, .43, 0, 0, Math.PI / 2)); }
          else barrel(x, z, 1);
          break;
        }
        case 'well': {
          // an open ring of stones round a shaft, the water a little way down, a winch over it and a bucket on its rope
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
            B.box(i % 3 ? stone : Art.shade(stone, -.1), x + c * .4, y + .25, z + sn * .4, .14, .5, .25, -a)
             .box(Art.shade(stone, .12), x + c * .4, y + .53, z + sn * .4, .18, .06, .27, -a); }
          B.add(CYL12, '#16202a', M(x, y + .05, z, .66, .1, .66)).add(CYL12, '#2a5a8a', M(x, y + .24, z, .68, .02, .68))
            .box(woodD, x - .44, y + .8, z, .08, 1.1, .08).box(woodD, x + .44, y + .8, z, .08, 1.1, .08)
            .add(CYL12, '#7a5230', M(x, y + 1.08, z, .1, .82, .1, 0, 0, Math.PI / 2)).box('#c9b98a', x, y + .86, z, .025, .42, .025)
            .add(CYL12, '#7a5230', M(x, y + .6, z, .2, .18, .2)).box('#4a4a52', x, y + .69, z, .21, .02, .21)
            .box('#9a4a3a', x, y + 1.42, z - .17, 1.05, .06, .42, 0, .6).box('#9a4a3a', x, y + 1.42, z + .17, 1.05, .06, .42, 0, -.6);
          break;
        }
        case 'bush':
          B.add(ICO, '#2f6e2a', M(x, y + .25, z, .7, .55, .7, h)).add(ICO, '#3f8a35', M(x - .1, y + .35, z - .05, .45, .4, .45)).add(ICO, '#58a548', M(x - .14, y + .45, z - .1, .2, .16, .2));
          for (let i = 0; i < 4; i++) B.box('#d33b3b', x + Math.cos(i * 1.7 + h) * .26, y + .3 + i % 2 * .1, z + Math.sin(i * 1.7 + h) * .26, .06, .06, .06); break;
        // a bunk bed: four tall posts, two beds one over the other, a guard rail along the top one and a ladder up the side
        case 'bunk': {
          const wd = '#6b4423', bl = ['#a83c3c', '#3c6aa8', '#5a8a3a', '#8a5aa8'][h % 4];
          for (const [a, c] of [[-.33, -.45], [.33, -.45], [-.33, .45], [.33, .45]]) B.box(wd, x + a, y + .68, z + c, .07, 1.36, .07);
          for (const t of [.22, .82]) B.box('#7a5230', x, y + t, z, .7, .08, .95).box('#d8d0c0', x, y + t + .07, z, .62, .06, .88)
            .box(bl, x, y + t + .11, z + .1, .64, .04, .66).box('#f1ede4', x, y + t + .13, z - .33, .44, .07, .18);
          B.box(wd, x + .34, y + 1.02, z + .1, .04, .05, .7);
          for (const k of [.35, .55, .75, .95]) B.box(wd, x - .37, y + k, z + .3, .03, .03, .22);
          break;
        }
        case 'bed':
          B.box('#7a5230', x, y + .15, z, .7, .3, .95).box('#a83c3c', x, y + .33, z + .1, .64, .08, .7).box('#f1ede4', x, y + .34, z - .33, .5, .1, .2); break;
        case 'fence': {
          B.box('#7d5230', x, y + .3, z, .1, .6, .1).box('#c9965a', x, y + .61, z, .12, .02, .12);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = World.obj(x + dx, z + dz); if (n && (n.t === 'fence' || n.t === 'gate')) for (const hy of [.24, .46]) B.box('#a06a34', x + dx * .25, y + hy, z + dz * .25, dx ? .5 : .05, .06, dz ? .5 : .05); }
          break;
        }
        // a field gate in a fence: a post either side, and a slatted leaf on a hinge that swings open when you open it
        case 'gate': {
          const fx = World.obj(x - 1, z), along = !!(fx && fx.t === 'fence') || !!((World.obj(x + 1, z) || {}).t === 'fence'), ax = along ? 1 : 0, az = along ? 0 : 1;
          for (const sd of [-1, 1]) B.box('#6b4423', x + ax * sd * .45, y + .4, z + az * sd * .45, .13, .8, .13).box('#c9965a', x + ax * sd * .45, y + .81, z + az * sd * .45, .15, .02, .15);
          const GB = new Builder(), L2 = .82;
          for (const hy of [.18, .38, .58]) GB.box('#a06a34', L2 / 2, hy, 0, L2, .06, .05);
          GB.box('#8a5a2b', .04, .38, 0, .06, .52, .06).box('#8a5a2b', L2 - .04, .38, 0, .06, .52, .06).box('#8a5a2b', L2 / 2, .38, 0, .06, .62, .05, 0, 0, Math.atan2(.4, L2) - Math.PI / 2);
          GB.box('#3a3a42', .1, .5, 0, .06, .05, .07).box('#3a3a42', .1, .26, 0, .06, .05, .07).box('#3a3a42', L2 - .06, .45, 0, .05, .08, .08);
          const leaf = GB.mesh(), hinge = new THREE.Group(); hinge.add(leaf);
          hinge.position.set(x - ax * .41, y, z - az * .41); const base = along ? 0 : -Math.PI / 2; hinge.rotation.y = base; scene.add(hinge);
          anim.gates.push({ o, g: hinge, base, a: 0 }); break;
        }
        case 'ladder':
          if (o.k === 'down') { B.add(CYL12, '#0d0a10', M(x, y + .01, z, .8, .02, .8)); for (const a of [-.48, .48]) B.box(woodD, x + a, y + .55, z - .1, .12, 1.1, .12).box(woodD, x + a, y + .55, z + .2, .1, 1.1, .1, 0, -.2); B.box('#8a5a2b', x, y + 1.08, z - .1, 1.1, .12, .14).add(CYL12, '#6b4423', M(x, y + 1.2, z - .1, .22, .14, .22, 0, 0, Math.PI / 2)).box('#c9b98a', x, y + .65, z - .1, .02, .9, .02); for (let i = 0; i < 4; i++) B.box(i % 2 ? '#7d5230' : '#8a5a2b', x - .45 + i * .3, y + .03, z + .5, .28, .05, .3); for (const a of [-.17, .17]) B.box(wood, x + a, y + .15, z, .05, .3, .05); B.box('#a8733a', x, y + .25, z, .4, .04, .04); }
          else { for (const a of [-.17, .17]) B.box(wood, x + a, y + .7, z - .3, .06, 1.5, .06, 0, -.25); for (let i = 0; i < 5; i++) B.box('#a8733a', x, y + .2 + i * .28, z - .18 - i * .07, .38, .04, .05); }
          break;
        case 'fire':
          if (o.k === 'spit') {
            // a goblin roasting spit: forked posts either side and something unlucky turning over the flames
            for (const a of [-.42, .42]) B.box(woodD, x + a, y + .4, z, .06, .8, .06).box(woodD, x + a, y + .8, z - .05, .05, .14, .05, 0, .5).box(woodD, x + a, y + .8, z + .05, .05, .14, .05, 0, -.5);
            B.add(CYL, '#8a8a94', M(x, y + .78, z, .04, 1, .04, 0, 0, Math.PI / 2)).add(ICO, '#a5602f', M(x, y + .76, z, .36, .22, .22)).add(ICO, '#8a4a2a', M(x + .14, y + .78, z, .16, .14, .14));
          }
          B.add(CYL, woodD, M(x, y + .06, z, .1, .6, .1, 0, Math.PI / 2, .5)).add(CYL, '#553319', M(x, y + .06, z, .1, .6, .1, 0, Math.PI / 2, -.7));
          for (let i = 0; i < 6; i++) B.add(DODE, '#6f6a66', M(x + Math.cos(i) * .32, y + .05, z + Math.sin(i) * .32, .14, .1, .14));
          addFlame(x, y + .05, z, 1); LIGHT_SRC.push([x, y + .45, z, 0xff9040, 2.6]); break;
        case 'torch':
          if (o.k === 'post') { B.box(woodD, x, y + .7, z, .09, 1.4, .09).box(iron, x, y + 1.4, z, .14, .06, .14).box('#3a2618', x, y + 1.46, z, .1, .08, .1); addFlame(x, y + 1.5, z, .6); LIGHT_SRC.push([x, y + 1.7, z, 0xffa050, 2.6]); break; }
          B.box(woodD, x, y + .62, z + .52, .06, .3, .06).box(iron, x, y + .78, z + .52, .1, .05, .1);
          addFlame(x, y + .78, z + .52, .55); LIGHT_SRC.push([x, y + .9, z + .8, 0xffa050, 2.8]); break;
        case 'table': {
          B.box('#a8733a', x, y + .52, z, .86, .06, .66).box('#8a5a2b', x, y + .47, z, .8, .05, .6);
          for (const [a, b] of [[-.36, -.26], [.36, -.26], [-.36, .26], [.36, .26]]) B.box(woodD, x + a, y + .24, z + b, .07, .48, .07);
          const ty = y + .55;
          if (o.k === 'food') B.add(CYL12, '#e8e2d0', M(x - .15, ty + .01, z, .26, .02, .26)).add(ICO, '#c98a3a', M(x - .15, ty + .06, z, .16, .08, .12)).add(CYL, '#8a5a2b', M(x + .2, ty + .07, z + .1, .1, .14, .1)).add(ICO, '#d33b3b', M(x + .15, ty + .04, z - .15, .07, .07, .07));
          else if (o.k === 'books') B.box('#7a2a2a', x - .1, ty + .03, z, .22, .06, .16, .2).box('#2a4a7a', x - .1, ty + .09, z, .2, .05, .15, -.1).box('#f1ede4', x + .2, ty + .01, z + .05, .22, .01, .3, .3);
          else if (o.k === 'map') B.box('#e8dcb0', x, ty + .01, z, .5, .01, .36, .15).box('#6a8a3a', x - .05, ty + .015, z, .2, .01, .14, .15).box('#3b78c2', x + .12, ty + .015, z + .05, .1, .01, .1).add(CYL, '#d8c890', M(x + .3, ty + .03, z - .2, .06, .3, .06, 0, 0, Math.PI / 2));
          else { B.add(CYL, '#f1ede4', M(x, ty + .08, z, .06, .16, .06)).add(CYL12, '#c9a23a', M(x, ty + .01, z, .14, .02, .14)); L.box('#ffd890', x, ty + .2, z, .03, .06, .03); LIGHT_SRC.push([x, y + 1, z, 0xffb060, .8, 1]); }
          break;
        }
        case 'chair': {
          const R = turned(B, x, y, z, CHAIR_A[o.k] || 0);
          R.box('#a8733a', 0, .3, 0, .36, .05, .36); for (const [a, b] of [[-.15, -.15], [.15, -.15], [-.15, .15], [.15, .15]]) R.box(woodD, a, .14, b, .05, .28, .05);
          R.box('#8a5a2b', 0, .55, -.16, .36, .44, .05); break;
        }
        case 'shelf': {
          const R = turned(B, x, y, z, facing(x, z));
          R.box(woodD, -.44, .7, -.3, .06, 1.4, .3).box(woodD, .44, .7, -.3, .06, 1.4, .3).box('#5a3a1e', 0, .7, -.43, .9, 1.4, .03);
          for (let i = 0; i < 4; i++) R.box('#8a5a2b', 0, .06 + i * .44, -.3, .9, .05, .3);
          for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
            const lx = -.33 + i * .165, ly = .1 + r * .44 + .02, k = (i + r + h) % 5;
            if (o.k === 'books') R.box(['#7a2a2a', '#2a4a7a', '#3f6a3a', '#8a6a2a', '#5a3a6a'][k], lx, ly + .14, -.3, .11, .26 + (k % 2) * .04, .2);
            else if (o.k === 'bolts') R.box(['#c8382e', '#3b5fc2', '#e8d24a', '#f1ede4', '#6fb04f'][k], lx, ly + .08, -.28, .14, .14, .22);
            else if (o.k === 'coins') R.add(CYL12, k % 2 ? '#e8b923' : '#c9a23a', lx, ly + .05, -.28, .12, .08 + k * .02, .12);
            else R.add(CYL12, ['#5f8a9a', '#8a5a3a', '#c9a26b', '#6a8a4a', '#a87a5a'][k], lx, ly + .1, -.3, .12, .2, .12);
          }
          break;
        }
        case 'cupboard': {
          const R = turned(B, x, y, z, facing(x, z));
          R.box('#8a5a2b', 0, .6, -.22, .86, 1.2, .46).box('#7d5230', 0, 1.22, -.22, .92, .06, .5).box('#6b4423', -.2, .62, .02, .36, .9, .02).box('#6b4423', .2, .62, .02, .36, .9, .02).box('#e8b923', -.04, .65, .04, .04, .08, .02).box('#e8b923', .04, .65, .04, .04, .08, .02)
            .add(CYL12, '#e8e2d0', -.2, 1.3, -.25, .2, .1, .2).add(CYL12, '#5f8a9a', .2, 1.33, -.25, .14, .16, .14);
          break;
        }
        case 'fireplace': {
          const a = facing(x, z), R = turned(B, x, y, z, a);
          R.box('#8b8a94', 0, .55, -.3, 1, 1.1, .4).box('#6d6975', 0, 1.12, -.25, 1.06, .1, .5).box('#1d181c', 0, .34, -.1, .56, .5, .02).box('#5a3a1e', 0, .9, -.08, .7, .06, .08)
            .add(CYL, woodD, -.08, .1, -.12, .08, .4, .08, 0, Math.PI / 2, .6).add(CYL, woodD, .08, .1, -.12, .08, .4, .08, 0, Math.PI / 2, -.6);
          const fx = x + Math.sin(a) * -.12, fz = z + Math.cos(a) * -.12;
          addFlame(fx, y + .08, fz, .7); LIGHT_SRC.push([x + Math.sin(a) * .5, y + .6, z + Math.cos(a) * .5, 0xff9040, 1.8]); break;
        }
        case 'pots':
          B.add(CYL12, '#a8603a', M(x - .18, y + .17, z - .1, .3, .34, .3)).add(CYL12, '#c87a4a', M(x + .17, y + .13, z + .05, .26, .26, .26)).add(CYL12, '#8a4a2a', M(x - .05, y + .1, z + .22, .2, .2, .2))
            .add(CYL12, '#6a3a1a', M(x - .18, y + .35, z - .1, .2, .02, .2)).add(CYL12, '#6a3a1a', M(x + .17, y + .27, z + .05, .16, .02, .16)); break;
        case 'plant':
          B.add(CYL12, '#a8603a', M(x, y + .14, z, .32, .28, .32)).add(ICO, '#3f8a35', M(x, y + .42, z, .44, .36, .44, h)).add(ICO, '#58a548', M(x + .08, y + .56, z - .05, .26, .22, .26)).box('#e85a6a', x - .1, y + .55, z + .12, .06, .06, .06); break;
        case 'chest': {
          const R = turned(B, x, y, z, facing(x, z));
          R.box('#8a5a2b', 0, .2, -.1, .7, .36, .44).box('#a8733a', 0, .42, -.1, .72, .1, .46).box(iron, -.28, .24, -.1, .06, .44, .48).box(iron, .28, .24, -.1, .06, .44, .48).box('#e8b923', 0, .3, .13, .08, .1, .02); break;
        }
        case 'altar': {
          B.box('#b3b0b8', x, y + .32, z, 1, .64, .56).box('#f1ede4', x, y + .66, z, 1.04, .04, .6).box('#c8382e', x, y + .5, z + .29, .3, .3, .02).box('#9b96a2', x, y + .02, z, 1.1, .04, .66);
          for (const a of [-.36, .36]) { B.add(CYL12, '#e8b923', M(x + a, y + .72, z - .1, .1, .1, .1)).add(CYL, '#f1ede4', M(x + a, y + .84, z - .1, .05, .16, .05)); L.box('#ffd890', x + a, y + .95, z - .1, .03, .06, .03); }
          LIGHT_SRC.push([x, y + 1.1, z + .4, 0xffc880, 1.4]); break;
        }
        case 'counter': {
          const R = turned(B, x, y, z, facing(x, z) + Math.PI);
          R.box('#8a5a2b', 0, .32, 0, .98, .64, .5).box('#b58445', 0, .66, 0, 1.02, .05, .56).box('#6b4423', 0, .32, .26, .9, .5, .02); break;
        }
        case 'hiderack':
          B.box(woodD, x - .4, y + .5, z, .06, 1, .06).box(woodD, x + .4, y + .5, z, .06, 1, .06).box('#8a5a2b', x, y + .96, z, .9, .05, .05).box('#8a5a2b', x, y + .2, z, .9, .05, .05)
            .box('#a8703c', x, y + .58, z + .02, .66, .68, .02).box('#8f5c2e', x - .2, y + .7, z + .03, .2, .2, .01).box('#c99a5a', x + .15, y + .45, z + .03, .15, .15, .01); break;
        case 'grindstone':
          B.box(woodD, x - .25, y + .3, z, .08, .6, .5).box(woodD, x + .25, y + .3, z, .08, .6, .5).add(CYL12, '#a19e98', M(x, y + .5, z, .7, .16, .7, 0, 0, Math.PI / 2)).add(CYL, iron, M(x, y + .5, z, .05, .7, .05, 0, 0, Math.PI / 2))
            .box(woodD, x + .4, y + .62, z, .05, .26, .05).box('#4a8ac2', x, y + .1, z + .3, .4, .14, .2); break;
        case 'grave':
          { const g = y + SINK; // the headstone stands on the ground at the head; the grave itself is dug in (see PLOTS)
            B.box('#8f8c86', x, g + .32, z - .2, .42, .6, .1).add(CYL12, '#8f8c86', M(x, g + .62, z - .2, .42, .1, .42, 0, Math.PI / 2)).box('#6f6c66', x, g + .4, z - .145, .2, .04, .01).box('#6f6c66', x, g + .46, z - .145, .04, .18, .01)
              .box('#4a3220', x, y + .02, z + .2, .4, .04, .5).box(BFC[h % 5], x + .1, y + .07, z + .25, .06, .05, .06).box('#5a8a3a', x + .1, y + .04, z + .25, .02, .05, .02); }
          break;
        case 'pew': {
          const R = turned(B, x, y, z, Math.PI);
          R.box('#8a5a2b', 0, .3, 0, .96, .06, .34).box('#7d5230', 0, .58, -.16, .96, .3, .04);
          for (const a of [-.44, .44]) R.box(woodD, a, .3, 0, .06, .6, .34);
          break;
        }
        case 'ruin': {
          const hh = .5 + (h % 5) * .32;
          B.box('#8f8c86', x, y + hh / 2, z, 1, hh, 1).box('#a19e98', x - .1, y + hh + .08, z, .7, .16, .8).box('#5f7d3a', x, y + hh + .17, z + .1, .5, .03, .5);
          for (let i = 0; i < 3; i++) B.add(DODE, '#8b8680', M(x + Math.cos(i * 2 + h) * .6, y + .08, z + Math.sin(i * 2 + h) * .6, .26, .18, .24, i));
          // joined to a neighbouring piece by a low broken run of wall, its top stepped where it has fallen away
          for (const [a, b] of [[1, 0], [0, 1]]) { const n = World.obj(x + a, z + b); if (!n || n.t !== 'ruin') continue;
            const hn = .5 + (hash(x + a, z + b) % 5) * .32, top = Math.min(hh, hn) * (.45 + (h % 3) * .12);
            B.box('#86837d', x + a * .5, y + top / 2, z + b * .5, a ? .5 : .9, top, b ? .5 : .9).box('#9a968f', x + a * .4, y + top + .06, z + b * .4, a ? .26 : .7, .12, b ? .26 : .7, (h % 3) * .1); }
          break;
        }
        case 'fountain': {
          // (the square's fountain stands on the corner where four tiles meet, in the middle of the market ring)
          const fx = x + (o.k === 'mid' ? .5 : 0), fz = z + (o.k === 'mid' ? .5 : 0);
          // a round stone basin: a low wall of dressed stones with a coping on top, holding water, and a bowl on a column
          // in the middle that spills into it
          const ring = (r, n, yy, hh, th, col, cap) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, len = 2 * Math.PI * r / n * 1.08;
            B.box(i % 2 ? col : Art.shade(col, -.06), fx + Math.cos(a) * r, y + yy, fz + Math.sin(a) * r, th, hh, len, -a);
            if (cap) B.box(cap, fx + Math.cos(a) * r, y + yy + hh / 2 + .025, fz + Math.sin(a) * r, th + .06, .05, len + .02, -a); } };
          B.add(CYL12, '#8f8c86', M(fx, y + .05, fz, 1.62, .1, 1.62));
          ring(.72, 16, .24, .34, .16, '#a19e98', '#b3b0b8');
          B.add(CYL12, '#2f6aa8', M(fx, y + .27, fz, 1.34, .02, 1.34));
          for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4, r = .35 + (i % 2) * .18; B.box('#9fd0ff', fx + Math.cos(a) * r, y + .285, fz + Math.sin(a) * r, .12, .01, .03, a); }
          B.add(CYL12, '#b3b0b8', M(fx, y + .6, fz, .22, .8, .22)).add(CYL12, '#a19e98', M(fx, y + .3, fz, .34, .12, .34));
          B.add(new THREE.CylinderGeometry(.5, .28, 1, 12), '#a19e98', M(fx, y + .97, fz, .72, .14, .72));
          ring(.31, 12, 1.07, .06, .07, '#b3b0b8');
          B.add(CYL12, '#4a8ac2', M(fx, y + 1.075, fz, .56, .02, .56));
          B.add(CYL12, '#b3b0b8', M(fx, y + 1.17, fz, .1, .2, .1)).add(ICO, '#e8b923', M(fx, y + 1.31, fz, .12, .12, .12));
          anim.fountains.push([fx, y, fz]); break;
        }
        case 'lamp':
          B.box(iron, x, y + .06, z, .22, .12, .22).box(iron, x, y + .72, z, .07, 1.3, .07).box(iron, x, y + 1.4, z, .26, .04, .26).box(iron, x, y + 1.68, z, .24, .05, .24).add(CONE, iron, M(x, y + 1.8, z, .22, .18, .22));
          for (const [a, b] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) B.box(iron, x + a, y + 1.54, z + b, .025, .26, .025);
          L.box('#ffe2a0', x, y + 1.54, z, .17, .24, .17);
          LIGHT_SRC.push([x, y + 1.5, z, 0xffc070, 2.2, 1]); break;
        case 'sign':
          B.box(woodD, x, y + .55, z, .08, 1.1, .08).box('#b58445', x + .16, y + .95, z, .46, .14, .04, .5).box('#a8733a', x - .12, y + .76, z, .4, .13, .04, -.7).box('#c9965a', x, y + 1.12, z, .12, .04, .12); break;
        case 'statue': {
          const s1 = '#b3b0b8', s2 = '#8f8c96', s3 = '#a19ea8';
          B.box(s2, x, y + .12, z, 1, .24, 1).box(s1, x, y + .36, z, .76, .24, .76).box(s2, x, y + .5, z, .8, .04, .8)
            .box(s3, x - .08, y + .76, z, .11, .48, .13).box(s3, x + .08, y + .76, z, .11, .48, .13).box(s1, x, y + .96, z, .32, .1, .22)
            .box(s1, x, y + 1.18, z, .34, .38, .22).box(s3, x, y + 1.05, z - .12, .36, .5, .04).box(s1, x, y + 1.52, z, .24, .26, .24)
            .box(s3, x - .23, y + 1.14, z, .1, .36, .11).box(s3, x + .2, y + 1.48, z + .06, .1, .36, .11, 0, -.3, -.5)
            .box(s2, x + .32, y + 1.78, z + .12, .04, .6, .04, 0, -.3, -.5).box('#e8b923', x + .43, y + 2.04, z + .2, .1, .1, .1);
          LIGHT_SRC.push([x, y + 1, z + .8, 0xffd890, 1.2, 1]); break;
        }
        case 'bench':
          B.box('#a8733a', x, y + .3, z, .9, .06, .32).box('#8a5a2b', x, y + .55, z - .15, .9, .2, .04);
          for (const a of [-.38, .38]) B.box(woodD, x + a, y + .15, z, .06, .3, .28).box(woodD, x + a, y + .45, z - .15, .06, .34, .05); break;
        case 'woodpile':
          for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) B.add(CYL, (i + r) % 2 ? '#7d5230' : '#8a5a2b', M(x, y + .1 + r * .17, z - .2 + i * .2 + r * .1, .19, .86, .19, 0, 0, Math.PI / 2)).add(CYL, '#d6b27a', M(x + .431, y + .1 + r * .17, z - .2 + i * .2 + r * .1, .15, .01, .15, 0, 0, Math.PI / 2));
          B.box(woodD, x - .47, y + .28, z, .05, .56, .62).box(woodD, x + .47, y + .28, z, .05, .56, .62); break;
        case 'stall': {
          // built facing -z, then turned so the counter and awning face the middle of the market square
          // the market stalls in the square each show what they sell, under an awning of their own colour
          const ware = typeof STALL_WARES !== 'undefined' && STALL_WARES[o.x + ',' + o.y] ? STALL_WARES[o.x + ',' + o.y].shop : 'stall_fruit';
          const c = { stall_fruit: '#3f7a5a', stall_baker: '#b8433a', stall_trinkets: '#7a3a8a', stall_cloth: '#3f6aa8' }[ware] || o.k || '#b8433a', rot = Math.atan2(-(56.5 - o.x), -(46.5 - o.y));
          const R = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(rot)).multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z));
          const S = { box(col, ...a) { B.add(BOX, col, R.clone().multiply(M(...a))); return S; }, add(g, col, m) { B.add(g, col, R.clone().multiply(m)); return S; } };
          S.box('#a8733a', x, y + .32, z - .1, .96, .5, .44).box('#c9965a', x, y + .59, z - .1, 1, .05, .48);
          for (const [a, b] of [[-.46, -.3], [.46, -.3], [-.46, .38], [.46, .38]]) S.box(woodD, x + a, y + .7, z + b, .06, 1.4, .06);
          for (let i = 0; i < 5; i++) S.box(i % 2 ? '#f1ede4' : c, x - .4 + i * .2, y + 1.38, z + .04, .2, .04, .92, 0, -.22);
          for (let i = 0; i < 5; i++) S.box(i % 2 ? '#f1ede4' : c, x - .4 + i * .2, y + 1.22, z - .44, .2, .18, .03);
          { // a lantern hung under the awning by the front corner, lit after dark: an iron frame of four panes under a little
            // pointed cap, on a hook from a bar between the front post and the back one (as in the PC game)
            const lx = x - .3, lz = z - .24;
            S.box(iron, x - .46, y + 1.3, z + .04, .04, .04, .72).box(iron, lx, y + 1.25, lz, .015, .1, .015).box(iron, x - .38, y + 1.3, lz, .16, .025, .025)
              .box(iron, lx, y + 1.18, lz, .13, .02, .13).box(iron, lx, y + .99, lz, .13, .02, .13);
            for (const [qa, qb] of [[-.055, -.055], [.055, -.055], [-.055, .055], [.055, .055]]) S.box(iron, lx + qa, y + 1.085, lz + qb, .015, .18, .015);
            S.add(CONE, iron, M(lx, y + 1.22, lz, .16, .06, .16, Math.PI / 4));
            L.add(BOX, '#ffe2a0', R.clone().multiply(M(lx, y + 1.085, lz, .1, .17, .1)));
            const lp = new V3(lx, y + .97, lz).applyMatrix4(R); LIGHT_SRC.push([lp.x, lp.y, lp.z, 0xffc070, 2.6, 1]);
          }
          const T = y + .615; // the counter top
          if (ware === 'stall_baker') {
            // loaves, a round cob, a tray of buns, a pie, and a jug of ale
            for (let i = 0; i < 3; i++) S.box(i % 2 ? '#b8763a' : '#c98a4a', x - .34 + i * .13, T + .05, z - .2, .11, .09, .2, .1 * (i - 1)).box('#e0b070', x - .34 + i * .13, T + .095, z - .2, .07, .01, .14, .1 * (i - 1));
            S.add(ICO, '#a86a30', M(x + .02, T + .06, z - .18, .2, .13, .2, 1)).box('#5a3a1e', x + .02, T + .01, z + .05, .3, .02, .2);
            for (let i = 0; i < 6; i++) S.add(ICO, '#d89a50', M(x - .07 + (i % 3) * .08, T + .05, z + .01 + (i >> 1 & 1) * .08 - (i > 3 ? 0 : 0), .07, .05, .07, i));
            S.add(CYL12, '#d8a060', M(x + .26, T + .03, z - .18, .2, .05, .2)).add(CYL12, '#a8442a', M(x + .26, T + .057, z - .18, .14, .01, .14))
              .add(CYL12, '#8a5a2b', M(x + .3, T + .09, z + .06, .1, .18, .1)).box('#f1ede4', x + .3, T + .19, z + .06, .08, .03, .08);
          } else if (ware === 'stall_trinkets') {
            // a dark cloth laid over the counter with rings and strings of beads on it, candles, and caps and gloves
            S.box('#3a2a4a', x, T + .005, z - .12, .9, .01, .38).box('#3a2a4a', x, T - .12, z - .31, .9, .24, .01);
            for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) S.add(ICO, ['#e84a4a', '#4ab8e8', '#e8d24a', '#6fd06f', '#f1ede4', '#c86ad8'][(i + r * 2) % 6], M(x - .38 + i * .045, T + .025, z - .24 + r * .07, .04, .04, .04, i));
            for (let i = 0; i < 3; i++) S.add(CYL12, '#c87533', M(x - .06 + i * .09, T + .02, z - .22, .07, .015, .07)).add(CYL12, '#3a2a4a', M(x - .06 + i * .09, T + .025, z - .22, .045, .02, .045));
            for (let i = 0; i < 3; i++) S.add(CYL, '#f1ede4', M(x - .32 + i * .07, T + .08, z + .02, .045, .16, .045)).box('#ffd060', x - .32 + i * .07, T + .17, z + .02, .015, .025, .015);
            S.add(CYL12, '#8a6a4a', M(x + .2, T + .04, z - .2, .16, .07, .16)).add(CYL12, '#6a4a2a', M(x + .2, T + .015, z - .2, .2, .02, .2))
              .box('#8a5a3a', x + .14, T + .02, z + .04, .1, .03, .14, .3).box('#8a5a3a', x + .27, T + .02, z + .04, .1, .03, .14, -.2);
          } else if (ware === 'stall_cloth') {
            // folded cloth in stacks, spools of thread, balls of wool, and a scarf hung over the front of the counter
            [['#e8e0d0', '#c8b898', '#e8e0d0'], ['#6a8ac8', '#3f6aa8', '#8a3a3a']].forEach((st, k) => st.forEach((col, i) => S.box(col, x - .3 + k * .22, T + .025 + i * .045, z - .17, .2, .04, .16, .05 * (i - 1))));
            for (let i = 0; i < 4; i++) S.add(CYL12, ['#e8e0d0', '#c8382e', '#3f8a35', '#3b5fc2'][i], M(x + .12 + (i % 2) * .08, T + .04, z - .2 + (i >> 1) * .08, .06, .08, .06)).box('#8a5a2b', x + .12 + (i % 2) * .08, T + .085, z - .2 + (i >> 1) * .08, .065, .01, .065);
            for (let i = 0; i < 3; i++) S.add(ICO, ['#f1ede4', '#c8b898', '#a8a098'][i], M(x - .3 + i * .1, T + .05, z + .04, .1, .09, .1, i));
            S.box('#c8382e', x + .12, T - .14, z - .325, .12, .3, .01).box('#e8e0d0', x + .12, T - .14, z - .327, .12, .03, .01).box('#e8e0d0', x + .12, T - .22, z - .327, .12, .03, .01)
              .box('#c8382e', x + .12, T + .005, z - .25, .12, .01, .16);
          } else {
            // fruit: heaps of apples and pears, a basket of berries, a dish of hazelnuts and a honeycomb
            ['#d33b3b', '#e8a020', '#6fb04f', '#c9a26b', '#e8d24a'].forEach((col, i) => S.add(ICO, col, M(x - .36 + i * .18, y + .66, z - .12 + (i % 2) * .1, .13, .11, .13, i)));
            S.add(CYL12, '#8a5a2b', M(x - .2, T + .05, z + .06, .16, .1, .16)); for (let i = 0; i < 4; i++) S.add(ICO, '#5a2a6a', M(x - .23 + (i % 2) * .06, T + .11, z + .03 + (i >> 1) * .06, .05, .05, .05, i));
            S.add(CYL12, '#c9a26b', M(x + .05, T + .02, z + .07, .14, .03, .14)); for (let i = 0; i < 4; i++) S.add(ICO, '#8a5a2a', M(x + .02 + (i % 2) * .05, T + .05, z + .05 + (i >> 1) * .04, .04, .04, .04, i));
          }
          // a chalk price slate leaning on the counter's front, and spare stock at the stall's foot
          S.box('#5a3a1e', x + .3, y + .17, z - .35, .26, .32, .03, 0, -.18).box('#2a2c30', x + .3, y + .18, z - .37, .21, .26, .02, 0, -.18);
          for (let i = 0; i < 3; i++) S.box('#e8e4da', x + .27 + (i % 2) * .03, y + .26 - i * .07, z - .385, .1 + (i % 2) * .04, .015, .01, 0, -.18);
          if (ware === 'stall_baker') S.add(ICO, '#e8dcc0', M(x - .62, y + .2, z + .05, .3, .38, .28)).box('#c8b898', x - .62, y + .38, z + .05, .1, .06, .1).box('#a87a46', x - .6, y + .06, z + .32, .3, .12, .22).box('#c98a4a', x - .6, y + .15, z + .32, .22, .07, .14);
          else if (ware === 'stall_trinkets') S.box('#4a3020', x - .6, y + .12, z + .1, .32, .22, .22).box('#c9a23a', x - .6, y + .12, z - .015, .06, .07, .01).box('#3a2618', x - .6, y + .245, z + .1, .34, .04, .24);
          else if (ware === 'stall_cloth') for (let i = 0; i < 3; i++) S.add(CYL12, ['#8a3a3a', '#e8e0d0', '#6a8ac8'][i], M(x - .62, y + .08 + (i === 2 ? .14 : 0), z - .05 + (i === 2 ? .1 : i * .2), .15, .5, .15, 0, 0, Math.PI / 2));
          else { S.box('#a8733a', x - .62, y + .14, z + .05, .34, .26, .3).box('#8a5a2b', x - .62, y + .27, z + .05, .36, .03, .32);
            for (let i = 0; i < 5; i++) S.add(ICO, i % 2 ? '#d33b3b' : '#c83030', M(x - .72 + (i % 3) * .1, y + .31, z - .02 + (i >> 1) * .07, .09, .08, .09, i));
            S.add(ICO, '#6fb04f', M(x - .6, y + .12, z + .36, .2, .17, .2)).add(ICO, '#8ac86a', M(x - .62, y + .17, z + .36, .12, .1, .12)); }
          (ware === 'stall_fruit' ? S.box('#7d5230', x + .25, y + .64, z + .05, .22, .06, .16) : S).box(woodD, x, y + 1.8, z, .05, .7, .05).add(CONE, '#e8b923', M(x, y + 2.2, z, .08, .1, .08)); break;
        }
        case 'cart': {
          const mine = o.k === 'mine', body = mine ? '#5e5e6b' : '#a8733a';
          B.box(body, x, y + .45, z, .9, .3, .58).box(mine ? '#4a4a55' : '#8a5a2b', x, y + .31, z, .92, .04, .6);
          for (const a of [-.32, .32]) for (const b of [-.33, .33]) B.add(CYL12, '#5a3a1e', M(x + a, y + .22, z + b, .4, .06, .4, 0, Math.PI / 2)).add(CYL, iron, M(x + a, y + .22, z + b * 1.12, .08, .04, .08, 0, Math.PI / 2));
          if (mine) for (let i = 0; i < 5; i++) B.add(DODE, i % 2 ? '#3a3640' : '#b87a3d', M(x - .25 + i * .12, y + .64, z + (i % 2 - .5) * .15, .18, .14, .18, i));
          else B.box(woodD, x + .62, y + .42, z - .14, .5, .04, .04, 0, 0, .3).box(woodD, x + .62, y + .42, z + .14, .5, .04, .04, 0, 0, .3).box('#d8b860', x, y + .64, z, .7, .1, .44);
          break;
        }
        case 'dummy':
          B.box(woodD, x, y + .45, z, .07, .9, .07).box('#d8b860', x, y + .78, z, .3, .42, .22).box('#c9a84a', x, y + 1.1, z, .22, .22, .22).box(woodD, x, y + .9, z, .74, .06, .06)
            .box('#a83c3c', x, y + .76, z + .115, .12, .12, .01).box('#8a5a2b', x, y + .6, z, .32, .04, .24).box('#c9a84a', x - .38, y + .88, z, .06, .14, .1).box('#c9a84a', x + .38, y + .88, z, .06, .14, .1); break;
        case 'target':
          B.box(woodD, x - .22, y + .4, z - .1, .06, .8, .06, 0, .2).box(woodD, x + .22, y + .4, z - .1, .06, .8, .06, 0, .2).box(woodD, x, y + .35, z - .28, .06, .7, .06, 0, -.4);
          [['#d8b860', .78, 0], ['#f1ede4', .62, .012], ['#3b5fc2', .46, .024], ['#c8382e', .3, .036], ['#e8b923', .14, .048]].forEach(([col, r, d]) => B.add(CYL12, col, M(x, y + .78, z + .04 + d, r, .04, r, 0, Math.PI / 2 - .2)));
          break;
        case 'rack':
          B.box(woodD, x - .4, y + .4, z, .06, .8, .06).box(woodD, x + .4, y + .4, z, .06, .8, .06).box('#8a5a2b', x, y + .72, z, .9, .06, .06).box('#8a5a2b', x, y + .2, z + .1, .9, .05, .14);
          for (let i = 0; i < 4; i++) { const a = x - .27 + i * .18; B.box(i % 2 ? '#9a9aa5' : '#c9cdd6', a, y + .5, z + .06, .04, .62, .03, 0, .15).box('#6b4423', a, y + .84, z + .02, .1, .03, .03); }
          break;
        case 'windmill': {
          if (o.k === 'part') break;
          const cx = x + .5, cz = z + .5, KW = 1.45, B0 = B; B = scaled(B0, cx, y, cz, KW);
          [[1.6, 0, 1.1], [1.45, 1.1, 1.1], [1.3, 2.2, 1.1]].forEach(([w, y0, hh], i) => B.add(CYL12, i % 2 ? '#e4dccb' : '#d8cfbc', M(cx, y + y0 + hh / 2, cz, w, hh, w)));
          B.add(CYL12, '#6b4423', M(cx, y + 3.32, cz, 1.42, .08, 1.42)).add(CONE, '#7a4a2a', M(cx, y + 3.85, cz, 1.5, 1.05, 1.5, Math.PI / 6))
            .box('#5a3a1e', cx + .5, y + .53, cz + .5, .42, 1.06, .06, Math.PI / 4).box('#3a4a6a', cx + .55, y + 1.7, cz + .3, .2, .26, .05, Math.PI / 4).box('#3a4a6a', cx - .1, y + 2.6, cz + .6, .2, .26, .05, Math.PI / 4)
            .box('#5a3a1e', cx + .5, y + 3.1, cz + .5, .16, .16, .4, Math.PI / 4);
          const sb = new Builder();
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a); sb.box('#6b4423', c * .85, sn * .85, 0, Math.abs(c) * 1.7 + .07, Math.abs(sn) * 1.7 + .07, .06);
            sb.box('#efe6d0', c * .95 - sn * .2, sn * .95 + c * .2, .03, Math.abs(c) * 1.3 + Math.abs(sn) * .34, Math.abs(sn) * 1.3 + Math.abs(c) * .34, .02); }
          sb.add(CYL12, '#5a3a1e', M(0, 0, 0, .2, .12, .2, 0, Math.PI / 2));
          const hub = new THREE.Group(), sails = sb.mesh(); hub.position.set(cx + .66 * KW, y + 3.1 * KW, cz + .66 * KW); hub.rotation.y = Math.PI / 4; hub.scale.setScalar(KW); hub.add(sails); scene.add(hub); anim.sails.push(sails);
          B = B0; break;
        }
        case 'crop': // (the bed is dug into the ground: see PLOTS)
          for (let i = 0; i < 3; i++) {
            const a = x - .3 + i * .3, zz = z + ((i + x) % 2 ? -.12 : .12);
            if (o.k === 'cabbage') B.add(ICO, '#8fc25a', M(a, y + .16, zz, .26, .2, .26, i)).add(ICO, '#6fa046', M(a, y + .12, zz, .34, .12, .34, i + 1));
            else if (o.k === 'pumpkin') { if (i !== 1) B.add(ICO, '#e8902a', M(a, y + .17, zz, .3, .24, .3, i)).box('#5a7a2a', a, y + .3, zz, .03, .06, .03); else B.add(CONE, '#5f9a40', M(a, y + .12, zz, .3, .18, .3)); }
            else B.add(CONE, '#6fb04f', M(a, y + .16, zz, .16, .26, .16, i)).box('#e8802a', a, y + .05, zz, .05, .04, .05);
          }
          break;
        case 'scarecrow':
          B.box(woodD, x, y + .6, z, .07, 1.2, .07).box(woodD, x, y + .95, z, .9, .06, .06).box('#6a7a8a', x, y + .85, z, .34, .4, .2).box('#5a4a8a', x - .3, y + .93, z, .26, .12, .14).box('#5a4a8a', x + .3, y + .93, z, .26, .12, .14)
            .box('#d8b860', x, y + 1.2, z, .22, .22, .2).add(CONE, '#7a5a30', M(x, y + 1.42, z, .38, .26, .38)).box('#d8b860', x - .46, y + .9, z, .06, .1, .06).box('#d8b860', x + .46, y + .9, z, .06, .1, .06).box('#20161a', x - .05, y + 1.22, z + .1, .04, .04, .01).box('#20161a', x + .05, y + 1.22, z + .1, .04, .04, .01); break;
        case 'haybale': {
          const bale = (bx, by, bz, a) => { const R = turned(B, bx, by, bz, a); R.add(CYL12, '#d8b860', 0, .32, 0, .64, .8, .64, 0, 0, Math.PI / 2).add(CYL12, '#c9a84a', .41, .32, 0, .56, .02, .56, 0, 0, Math.PI / 2).box('#b8943a', 0, .32, 0, .1, .66, .66); };
          if (o.k === 'stack') { bale(x, y, z - .3, .05); bale(x + .04, y, z + .3, -.08); bale(x, y + .5, z, Math.PI / 2 + .1); }
          else bale(x, y, z, ((h % 5) - 2) * .12);
          break;
        }
        case 'trough':
          B.box('#8a5a2b', x, y + .22, z, .9, .3, .46).box('#4a8ac2', x, y + .36, z, .8, .02, .36).box(woodD, x - .4, y + .08, z, .08, .16, .5).box(woodD, x + .4, y + .08, z, .08, .16, .5); break;
        case 'coop':
          B.box('#a8733a', x, y + .38, z, .8, .5, .7).box('#9a4a3a', x, y + .76, z - .2, .9, .06, .48, 0, .7).box('#9a4a3a', x, y + .76, z + .2, .9, .06, .48, 0, -.7).box('#2a2226', x + .15, y + .28, z + .36, .2, .22, .02).box(woodD, x + .15, y + .1, z + .5, .14, .03, .3, 0, .4);
          for (const [a, b] of [[-.35, -.3], [.35, -.3], [-.35, .3], [.35, .3]]) B.box(woodD, x + a, y + .1, z + b, .06, .2, .06); break;
        case 'hive':
          // a woven straw skep on a little stand
          B.box(woodD, x, y + .1, z, .56, .06, .56).box(woodD, x - .22, y + .04, z - .22, .06, .08, .06).box(woodD, x + .22, y + .04, z + .22, .06, .08, .06);
          [[.52, .13], [.5, .25], [.44, .36], [.34, .46], [.2, .54]].forEach(([w, yy], i) => B.add(CYL12, i % 2 ? '#a8803a' : '#c9a24f', M(x, y + yy, z, w, .12, w)));
          B.box('#2a2226', x + .17, y + .17, z + .17, .1, .06, .02, Math.PI / 4); break;
        case 'lighthouse': {
          const KL = 1.6, B0 = B, L0 = L; B = scaled(B0, x, y, z, KL); L = scaled(L0, x, y, z, KL);
          for (let i = 0; i < 6; i++) { const w = 1 - i * .07; B.add(CYL12, i % 2 ? '#c8382e' : '#f1ede4', M(x, y + .3 + i * .55, z, w, .55, w)); }
          B.add(CYL12, '#4a4a55', M(x, y + 3.34, z, .9, .08, .9)).add(CYL12, '#3a3a45', M(x, y + 3.86, z, .62, .06, .62)).add(CONE, '#c8382e', M(x, y + 4.12, z, .72, .5, .72)).box('#2a2226', x, y + .48, z + .48, .3, .95, .04)
            .box('#3a4a6a', x, y + 1.6, z + .4, .16, .22, .04).box('#3a4a6a', x, y + 2.7, z + .36, .16, .22, .04);
          for (let i = 0; i < 6; i++) B.box('#3a3a45', x + Math.cos(i) * .27, y + 3.62, z + Math.sin(i) * .27, .04, .48, .04);
          L.add(CYL12, '#fff0b0', M(x, y + 3.62, z, .46, .44, .46));
          LIGHT_SRC.push([x, y + 3.6 * KL, z, 0xffe0a0, 4, 1]); B = B0; L = L0; break;
        }
        case 'netrack':
          B.box(woodD, x - .42, y + .45, z, .06, .9, .06).box(woodD, x + .42, y + .45, z, .06, .9, .06).box('#8a5a2b', x, y + .88, z, .96, .05, .05);
          for (let i = 0; i < 6; i++) B.box('#d8d0b0', x - .36 + i * .145, y + .58, z + .01, .015, .56, .015);
          for (let i = 0; i < 4; i++) B.box('#d8d0b0', x, y + .36 + i * .14, z + .01, .8, .015, .015);
          B.add(ICO, '#e8a020', M(x - .2, y + .4, z + .02, .08, .08, .08)).add(ICO, '#e8a020', M(x + .25, y + .55, z + .02, .08, .08, .08)); break;
        case 'tent': {
          const c = o.k || '#8a6a40';
          B.box(c, x, y + .42, z - .24, 1, .06, .66, 0, .85).box(Art.shade(c, -.15), x, y + .42, z + .24, 1, .06, .66, 0, -.85).box('#1d181c', x + .5, y + .3, z, .02, .44, .3)
            .box(woodD, x + .52, y + .45, z, .05, .9, .05).box(woodD, x - .52, y + .45, z, .05, .9, .05).box(woodD, x, y + .86, z, 1.16, .05, .05); break;
        }
        case 'menhir': {
          // in a ring, each stone turns its broad face to the ring's middle (the altar or the old grove's heart)
          const ctr = [[15, 9], [39, 11]].find(([cx, cz]) => Math.hypot(x - cx, z - cz) < 6.5), r = ctr ? Math.atan2(ctr[0] - x, ctr[1] - z) : h % 3 * .3, w = ctr ? .46 : .36, d = ctr ? .22 : .3;
          B.box('#8f8c86', x, y + .55, z, w, 1.2, d, r, (h % 5 - 2) * .04, 0).box('#a19e98', x, y + 1.16, z, w - .06, .1, d - .04, r).box('#5f7d3a', x, y + .12, z, w + .06, .1, d + .06, r); break;
        }
        case 'boulder':
          B.add(DODE, '#8b8680', M(x, y + .22, z, .95, .62, .85, h % 6)).add(DODE, '#7d7873', M(x + .22, y + .14, z + .2, .46, .34, .42, h % 4)).add(DODE, '#6f8a46', M(x - .1, y + .48, z - .05, .5, .1, .45, h % 3)); break;
        case 'log':
          B.add(CYL, '#6b4423', M(x, y + .16, z, .32, 1.1, .32, h % 2 ? .3 : -.3, 0, Math.PI / 2)).add(CYL, '#c9a26b', M(x + Math.cos(h % 2 ? .3 : -.3) * .55, y + .16, z - Math.sin(h % 2 ? .3 : -.3) * .55, .26, .02, .26, h % 2 ? .3 : -.3, 0, Math.PI / 2))
            .box('#5f8a3a', x - .1, y + .32, z, .4, .04, .2, h % 2 ? .3 : -.3).box('#6b4423', x + .1, y + .34, z + .1, .05, .26, .05, 0, .5); break;

        case 'stake':
          for (const [a, b, hh] of [[-.22, -.2, 1.05], [.2, -.22, .9], [-.2, .22, .95], [.22, .2, 1.1]]) {
            const hk = hh + (h % 7) * .02;
            B.add(CYL, (h + a * 10) % 2 > 1 ? '#7d5230' : '#6b4423', M(x + a, y + hk / 2, z + b, .2, hk, .2)).add(CONE, '#c9a26b', M(x + a, y + hk + .09, z + b, .2, .2, .2));
          }
          B.box('#a8834a', x, y + .55, z, .66, .05, .66).box('#5a3a1e', x, y + .3, z, .64, .04, .64);
          { // joined to the next stake along: pales filling the gap and the rails carried across, so the wall runs unbroken
            const isS = (a, b) => { const n = World.obj(a, b); return n && n.t === 'stake'; };
            let nb = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (isS(x + a, z + b)) nb++;
            for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
              if (!isS(x + a, z + b) || (a && b && (isS(x + a, z) || isS(x, z + b)))) continue; // a diagonal only where no straight join turns the corner
              const mx = x + a / 2, mz = z + b / 2, my = (y + heightAt(x + a, z + b)) / 2, ang = Math.atan2(a, b), len = Math.hypot(a, b);
              for (const t2 of [-.15, .15]) { const hk = .95 + ((h >> 3) % 5) * .04, px = mx + a * t2 / len, pz = mz + b * t2 / len;
                B.add(CYL, '#74502e', M(px, my + hk / 2, pz, .19, hk, .19)).add(CONE, '#c9a26b', M(px, my + hk + .09, pz, .19, .2, .19)); }
              B.box('#a8834a', mx, my + .55, mz, .05, .05, len * .9, ang).box('#5a3a1e', mx, my + .3, mz, .04, .04, len * .9, ang);
            }
            // a gatepost: the last stake before a gap, taller, with a skull on top and a red rag
            if (nb === 1) B.box(woodD, x, y + .85, z, .16, 1.7, .16).box('#efe8d6', x, y + 1.82, z, .22, .2, .2).box('#20161a', x - .05, y + 1.84, z + .101, .05, .05, .01).box('#20161a', x + .05, y + 1.84, z + .101, .05, .05, .01).box('#efe8d6', x, y + 1.7, z + .05, .14, .05, .12).box('#a83c3c', x + .09, y + 1.4, z + .02, .03, .3, .12, 0, 0, .2);
          }
          break;
        case 'gobtower': {
          for (const [a, b] of [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]]) B.box(woodD, x + a, y + 1.1, z + b, .09, 2.2, .09, 0, a * .06, -b * .06);
          B.box('#8a5a2b', x, y + 2.1, z, 1, .08, 1).box(woodD, x, y + .9, z, .8, .05, .05, 0, 0, .9).box(woodD, x, y + .9, z, .05, .05, .8, 0, .9);
          for (const [a, b, w, d] of [[0, -.48, 1, .05], [0, .48, 1, .05], [-.48, 0, .05, 1], [.48, 0, .05, 1]]) B.box('#7d5230', x + a, y + 2.35, z + b, w, .3, d);
          for (const [a, b] of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) B.box(woodD, x + a, y + 2.7, z + b, .05, .9, .05);
          B.add(CONE, '#8a6a40', M(x, y + 3.35, z, 1.4, .6, 1.4, Math.PI / 4)).box('#a83c3c', x + .2, y + 3.85, z, .3, .18, .02).box(woodD, x, y + 3.8, z, .04, .4, .04);
          { // its ladder on the side facing the camp's middle (the nearest camp fire), so the lookouts climb up from inside
            let fx = 90, fz = 17, fd = 1e9; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const n = World.obj(x + a, z + b); if (n && n.t === 'fire' && a * a + b * b < fd) { fd = a * a + b * b; fx = x + a; fz = z + b; } }
            const dx = fx - x, dz = fz - z, sx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0, sz = sx ? 0 : Math.sign(dz) || 1;
            for (const s2 of [-1, 1]) B.box(woodD, x + sx * .56 + sz * s2 * .17, y + 1.05, z + sz * .56 + sx * s2 * .17, .05, 2.1, .05);
            for (let i = 0; i < 6; i++) B.box('#a8733a', x + sx * .56, y + .2 + i * .33, z + sz * .56, sz ? .34 : .05, .04, sx ? .34 : .05);
          }
          break;
        }
        case 'totem': {
          B.box('#6b4423', x, y + .9, z, .26, 1.8, .26);
          [['#a83c3c', .5], ['#3f6a3a', .95], ['#c9a23a', 1.4]].forEach(([c, yy]) => B.box(c, x, y + yy, z + .01, .3, .3, .3).box('#20161a', x - .07, y + yy + .05, z + .16, .06, .06, .01).box('#20161a', x + .07, y + yy + .05, z + .16, .06, .06, .01).box('#f1ede4', x, y + yy - .08, z + .16, .14, .03, .01));
          B.box('#8a5a2b', x, y + 1.62, z, .8, .06, .08);
          B.box('#efe8d6', x, y + 1.92, z, .24, .22, .22).box('#20161a', x - .055, y + 1.94, z + .111, .06, .06, .01).box('#20161a', x + .055, y + 1.94, z + .111, .06, .06, .01).box('#efe8d6', x, y + 1.8, z + .06, .16, .06, .14);
          for (const s2 of [-1, 1]) B.box(s2 < 0 ? '#e8a020' : '#d33b3b', x + s2 * .38, y + 1.5, z, .04, .24, .08, 0, 0, s2 * .3);
          break;
        }
        case 'cage':
          B.box(woodD, x, y + .04, z, .9, .08, .9).box(woodD, x, y + .96, z, .9, .08, .9);
          for (let i = 0; i < 4; i++) for (const s2 of [-1, 1]) { const u = -.39 + i * .26; B.box('#7d5230', x + u, y + .5, z + s2 * .42, .05, .9, .05).box('#7d5230', x + s2 * .42, y + .5, z + u, .05, .9, .05); }
          B.add(ICO, '#efe8d6', M(x + .15, y + .14, z - .1, .16, .1, .14)); break;
        case 'gobhut': {
          if (o.k === 'part') break;
          const cx = x + .5, cz = z + .5;
          B.add(CYL12, '#9a7a4a', M(cx, y + .65, cz, 2.1, 1.3, 2.1)).add(CYL12, '#7a5a34', M(cx, y + .05, cz, 2.2, .1, 2.2));
          for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.box(i % 2 ? '#8a6a40' : '#a8834a', cx + Math.cos(a) * 1.04, y + .7, cz + Math.sin(a) * 1.04, .5, 1.1, .03, -a + Math.PI / 2); }
          B.add(CONE, '#7a5a34', M(cx, y + 1.85, cz, 2.6, 1.3, 2.6, .2)).add(CONE, '#8a6a40', M(cx, y + 2.15, cz, 1.6, .9, 1.6, .5));
          for (let i = 0; i < 5; i++) { const a = i * 1.26; B.box(woodD, cx + Math.cos(a) * .15, y + 2.6, cz + Math.sin(a) * .15, .05, .6, .05, 0, Math.sin(a) * .4, -Math.cos(a) * .4); }
          B.box('#1d181c', cx, y + .5, cz + 1.06, .5, .8, .04).box('#efe8d6', cx, y + 1.08, cz + 1.08, .22, .2, .06).box('#20161a', cx - .05, y + 1.1, cz + 1.115, .05, .05, .01).box('#20161a', cx + .05, y + 1.1, cz + 1.115, .05, .05, .01);
          for (const a of [-.42, .42]) B.box('#a83c3c', cx + a, y + .7, cz + 1.07, .18, .6, .02).box(woodD, cx + a, y + .9, cz + 1.1, .04, 1.4, .04);
          break;
        }
        case 'gob_chest': {
          B.box('#6b4a26', x, y + .22, z, .76, .4, .5).box('#7d5a30', x, y + .48, z, .78, .14, .52).box(iron, x - .3, y + .3, z, .06, .5, .54).box(iron, x + .3, y + .3, z, .06, .5, .54)
            .box('#8b8f99', x, y + .34, z + .26, .12, .14, .02).box('#efe8d6', x, y + .58, z, .16, .14, .14).box('#20161a', x - .035, y + .6, z + .071, .03, .03, .01).box('#20161a', x + .035, y + .6, z + .071, .03, .03, .01);
          B.add(CYL12, '#e8b923', M(x + .45, y + .03, z + .2, .1, .02, .1)).add(CYL12, '#e8b923', M(x + .5, y + .05, z + .1, .1, .02, .1)); break;
        }
        case 'banner': {
          const c = o.k || '#a83c3c';
          B.box(woodD, x, y + .9, z, .07, 1.8, .07).box(iron, x, y + 1.82, z, .05, .08, .3).add(CONE, '#e8b923', M(x, y + 1.92, z, .1, .12, .1));
          B.box(c, x, y + 1.35, z + .2, .03, .8, .34).box(Art.shade(c, -.25), x, y + .93, z + .14, .03, .1, .2).box(Art.shade(c, .35), x + .02, y + 1.45, z + .2, .01, .14, .14); break;
        }
        case 'bonepile':
          for (let i = 0; i < 6; i++) { const a = i * 1.1 + h % 5; B.box('#efe8d6', x + Math.cos(a) * .22, y + .05 + (i % 3) * .04, z + Math.sin(a) * .22, .36, .05, .06, a + i); }
          B.box('#efe8d6', x, y + .14, z, .2, .18, .2, h % 3).box('#20161a', x - .05, y + .16, z + .101, .05, .05, .01).box('#20161a', x + .05, y + .16, z + .101, .05, .05, .01); break;
        case 'drum':
          B.add(CYL12, '#8a5a2b', M(x, y + .3, z, .62, .6, .62)).add(CYL12, '#e9e4da', M(x, y + .61, z, .66, .02, .66)).add(CYL12, iron, M(x, y + .15, z, .64, .04, .64)).add(CYL12, iron, M(x, y + .46, z, .64, .04, .64));
          B.box('#c9a26b', x + .1, y + .66, z + .1, .04, .04, .4, .6, 0, .2).box('#c9a26b', x - .12, y + .66, z, .04, .04, .4, -.4, 0, -.2); break;
        case 'hedge':
          // a soft, lumpy hedge that runs on into its neighbours
          B.box('#2a5e26', x, y + .2, z, .7, .4, .7);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = World.obj(x + dx, z + dz); if (n && n.t === 'hedge') B.box('#2a5e26', x + dx * .3, y + .2, z + dz * .3, dx ? .6 : .66, .38, dz ? .6 : .66); }
          for (let i = 0; i < 4; i++) B.add(ICO, ['#2f6e2a', '#3a7a32', '#356f2d', '#43833a'][(h >> i) % 4], M(x + (i % 2 - .5) * .32, y + .38 + ((h >> (i + 2)) % 3) * .03, z + ((i >> 1) - .5) * .32, .42, .26, .42, i + h));
          if (h % 5 === 0) B.box(BFC[h % 5], x + .15, y + .5, z - .1, .06, .05, .06); break;
        case 'washline': {
          B.box(woodD, x - .48, y + .6, z, .06, 1.2, .06).box(woodD, x + .48, y + .6, z, .06, 1.2, .06).box('#e8e4d8', x, y + 1.12, z, 1, .015, .015);
          [['#f1ede4', -.3, .34], ['#5a7aa8', 0, .42], ['#c8382e', .3, .3]].forEach(([c, a, hh]) => B.box(c, x + a, y + 1.12 - hh / 2, z, .24, hh, .02, 0, 0, (h % 3 - 1) * .05)); break;
        }
        case 'taskboard': // the island task board: the notice board's frame with a list of tasks, each with its tick box
          B.box(woodD, x - .4, y + .65, z, .07, 1.3, .07).box(woodD, x + .4, y + .65, z, .07, 1.3, .07).box('#5a3a1e', x, y + .9, z, .86, .62, .05).box('#3f6a4a', x, y + 1.35, z, 1, .05, .3, 0, .25)
            .box('#f1ede4', x, y + .9, z + .03, .62, .48, .01);
          for (let i = 0; i < 5; i++) B.box(i < 2 ? '#3f9a4a' : '#8a7a6a', x - .22, y + 1.06 - i * .085, z + .04, .05, .05, .01).box('#6a6258', x + .05, y + 1.06 - i * .085, z + .04, .36, .02, .01);
          break;
        case 'toolboard': // the toolmaker board by the smithy: a board hung with the outlines of tools
          B.box(woodD, x - .4, y + .65, z, .07, 1.3, .07).box(woodD, x + .4, y + .65, z, .07, 1.3, .07).box('#6b4423', x, y + .9, z, .86, .62, .05).box('#4a4a52', x, y + 1.35, z, 1, .05, .3, 0, .25)
            .box('#d8cfbf', x, y + .9, z + .03, .7, .5, .01)
            .box('#8a5a2b', x - .2, y + .9, z + .04, .03, .36, .02).box('#9aa3ad', x - .16, y + 1.05, z + .04, .1, .08, .02) // an axe
            .box('#8a5a2b', x, y + .9, z + .04, .03, .36, .02).box('#9aa3ad', x, y + 1.06, z + .04, .22, .04, .02) // a pickaxe
            .box('#9aa3ad', x + .2, y + .95, z + .04, .04, .2, .02).box('#5a3a1e', x + .2, y + .8, z + .04, .05, .1, .02); // a knife
          break;
        case 'noticeboard':
          B.box(woodD, x - .4, y + .65, z, .07, 1.3, .07).box(woodD, x + .4, y + .65, z, .07, 1.3, .07).box('#8a5a2b', x, y + .9, z, .86, .6, .05).box('#6b4423', x, y + 1.35, z, 1, .05, .3, 0, .25)
            .box('#f1ede4', x - .2, y + .98, z + .03, .2, .24, .01, 0, 0, .05).box('#e8dcb0', x + .12, y + 1.02, z + .03, .22, .18, .01, 0, 0, -.08).box('#f1ede4', x + .22, y + .78, z + .03, .18, .16, .01).box('#e8d4a0', x - .1, y + .74, z + .03, .2, .14, .01, 0, 0, .1)
            .box('#c0392b', x - .2, y + 1.08, z + .04, .03, .03, .01).box('#c0392b', x + .12, y + 1.1, z + .04, .03, .03, .01); break;
        case 'den':
          B.add(DODE, '#7d7873', M(x, y + .35, z - .1, 1.6, 1, 1.4, h % 6)).add(DODE, '#6f6a66', M(x + .5, y + .25, z + .2, .8, .6, .7, h % 4)).add(DODE, '#8b8680', M(x - .45, y + .3, z + .15, .7, .7, .7)).add(DODE, '#5f7d3a', M(x, y + .8, z - .1, .9, .14, .8));
          B.box('#0d0a10', x, y + .22, z + .55, .5, .4, .04).add(CYL12, '#0d0a10', M(x, y + .42, z + .55, .5, .04, .5, 0, Math.PI / 2)); break;
        case 'shrine': {
          B.box('#8f8c86', x, y + .15, z, 1, .3, 1).box('#a19e98', x, y + .4, z, .7, .2, .7).box('#8f8c86', x, y + .7, z, .4, .4, .4).box('#5f7d3a', x - .3, y + .31, z + .3, .3, .02, .3);
          for (let i = 0; i < 4; i++) C.add(CONE, i % 2 ? '#7fd8ea' : '#a8ecf6', M(x - .08 + (i % 2) * .16, y + .95 + (i > 1 ? .08 : 0), z - .08 + (i > 1 ? .16 : 0), .12, .34 + i * .04, .12, i, (i - 1.5) * .15, (i - 1.5) * .1));
          LIGHT_SRC.push([x, y + 1.2, z, 0x8fe0ff, 2, 1]); break;
        }
        case 'stump':
          B.add(CYL, BARK, M(x, y + .14, z, .42, .28, .42)).add(CYL, '#c9a26b', M(x, y + .285, z, .38, .02, .38)).add(CYL, '#a8834a', M(x, y + .29, z, .2, .02, .2));
          for (let i = 0; i < 3; i++) B.box(BARK, x + Math.cos(i * 2.1 + h) * .24, y + .05, z + Math.sin(i * 2.1 + h) * .24, .12, .08, .08, i * 2.1 + h);
          if (h % 3 === 0) B.add(CYL, '#ece4d4', M(x + .18, y + .1, z + .14, .04, .1, .04)).add(CONE, '#c8382e', M(x + .18, y + .17, z + .14, .12, .06, .12)); break;
        // things you can forage: what you pick is built apart, so it can vanish while the plant regrows
        case 'mushrooms': {
          const F = fruit(o); B.add(CYL12, '#3f6a2e', M(x, y + .01, z, .9, .02, .9));
          for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = .32, mx = x + Math.cos(a) * r, mz = z + Math.sin(a) * r, s2 = .7 + (h >> i) % 4 * .15;
            F.add(CYL, '#ece4d4', M(mx, y + .05 * s2, mz, .04 * s2, .1 * s2, .04 * s2)).add(CONE, h % 2 ? '#c8382e' : '#b8864a', M(mx, y + .12 * s2, mz, .14 * s2, .07 * s2, .14 * s2)); }
          break;
        }
        case 'berrybush': {
          const F = fruit(o);
          B.add(ICO, '#2f5e2a', M(x, y + .28, z, .8, .6, .8, h)).add(ICO, '#3f7a35', M(x + .12, y + .42, z - .05, .5, .4, .5)).add(ICO, '#356e2e', M(x - .2, y + .36, z + .14, .4, .34, .4));
          for (let i = 0; i < 8; i++) F.box(i % 3 ? '#3a1a4a' : '#5a2a6a', x + Math.cos(i * 1.3 + h) * .34, y + .3 + (i % 3) * .1, z + Math.sin(i * 1.3 + h) * .34, .07, .07, .07); break;
        }
        case 'herbpatch': {
          const F = fruit(o); // (dug into the ground: see PLOTS)
          for (let i = 0; i < 9; i++) { const a = i * 2.4 + h % 5, r = .1 + (i % 3) * .1; B.box('#3f7a30', x + Math.cos(a) * r, y + .08, z + Math.sin(a) * r, .03, .14, .03);
            F.add(ICO, i % 2 ? '#5fae48' : '#4c9a3a', M(x + Math.cos(a) * r, y + .18, z + Math.sin(a) * r, .14, .08, .14, a)); }
          break;
        }
        case 'nutbush': {
          const F = fruit(o);
          B.box(BARK, x, y + .25, z, .08, .5, .08).add(ICO, '#5a8a3a', M(x, y + .55, z, .9, .62, .9, h)).add(ICO, '#4a7a30', M(x + .16, y + .42, z + .1, .56, .44, .56)).add(ICO, '#6a9a48', M(x - .15, y + .7, z - .1, .44, .34, .44));
          for (let i = 0; i < 7; i++) { const a = i * 1.7 + h; F.add(ICO, '#a8733a', M(x + Math.cos(a) * .38, y + .45 + (i % 3) * .12, z + Math.sin(a) * .38, .08, .1, .08)).box('#5f8a3a', x + Math.cos(a) * .38, y + .52 + (i % 3) * .12, z + Math.sin(a) * .38, .09, .03, .09); }
          break;
        }
        case 'flowerpatch': {
          const F = fruit(o);
          for (let i = 0; i < 10; i++) { const a = i * 2.2 + h % 7, r = .08 + (i % 4) * .1, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r, hh = .18 + (i % 3) * .06;
            B.box('#3f7a30', fx, y + hh / 2, fz, .025, hh, .025); F.box(i % 3 ? '#f0c040' : '#f8d860', fx, y + hh + .02, fz, .1, .05, .1, a).box('#c86a20', fx, y + hh + .05, fz, .04, .02, .04); }
          break;
        }
        case 'crabtree': {
          const F = fruit(o);
          B.add(CYL, BARK, M(x, y + .35, z, .14, .7, .14)).add(ICO, '#4c8a3a', M(x, y + .9, z, 1.1, .8, 1.1, h)).add(ICO, '#3f7a30', M(x + .2, y + .78, z + .15, .6, .5, .6)).add(ICO, '#5a9a45', M(x - .18, y + 1.12, z - .1, .55, .42, .55));
          for (let i = 0; i < 9; i++) { const a = i * 1.9 + h; F.add(ICO, i % 3 ? '#c8302a' : '#d8a030', M(x + Math.cos(a) * .48, y + .72 + (i % 3) * .16, z + Math.sin(a) * .48, .1, .1, .1)); }
          break;
        }
        case 'emberroot': {
          const F = fruit(o, emberMat);
          B.add(CYL12, '#3a2a20', M(x, y + .015, z, .5, .03, .5));
          for (let i = 0; i < 5; i++) { const a = i * 1.26 + h; B.box(i % 2 ? '#3f7a30' : '#58a548', x + Math.cos(a) * .08, y + .16, z + Math.sin(a) * .08, .05, .3, .1, a, Math.cos(a) * .4, Math.sin(a) * .4); }
          F.add(CONE, '#ff8a3a', M(x, y + .06, z, .2, .14, .2, 0, Math.PI)).add(ICO, '#ffb040', M(x + .14, y + .04, z + .1, .08, .06, .08));
          LIGHT_SRC.push([x, y + .5, z, 0xff8a3a, 1.2, 1]); break;
        }
        // ---- the newer skills ----
        case 'patch': {
          // a bed dug into the ground (see PLOTS), raked into rows; what grows in it is built apart, one piece for each stage of growth
          for (let i = 0; i < 3; i++) B.box('#3f2816', x, y + .012, z - .27 + i * .27, .8, .025, .1);
          const stage = () => { const st = patchState(o); return !st ? -1 : st.ripe ? 2 : st.g < .4 ? 0 : 1; };
          const sp = fruit(o, null, () => stage() === 0), gr = fruit(o, null, () => stage() >= 1);
          const cr = fruit(o, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), f => { const st = patchState(o); if (st && f.col !== st.F.col) { f.col = st.F.col; f.mat.color.set(st.F.col); } return stage() === 2; });
          for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
            const a = x - .27 + j * .27, b = z - .27 + i * .27, r = i * 3 + j;
            sp.box('#5f9a40', a, y + .04, b, .035, .07, .035).box('#8fd06a', a + .02, y + .075, b, .07, .02, .04, r);
            gr.box('#3f7a30', a, y + .04, b, .03, .1, .03).add(ICO, r % 2 ? '#4c8a3a' : '#5fa040', M(a, y + .12, b, .22, .17, .22, r));
            cr.add(ICO, '#ffffff', M(a + .05, y + .2, b + .03, .1, .1, .1, r)).add(ICO, '#e0e0e0', M(a - .05, y + .17, b - .04, .08, .08, .08, r + 1));
          }
          break;
        }
        case 'compost':
          B.box('#6b4423', x, y + .22, z - .4, .9, .44, .06).box('#6b4423', x - .43, y + .22, z, .06, .44, .86).box('#6b4423', x + .43, y + .22, z, .06, .44, .86).box('#5a3a1e', x, y + .14, z + .4, .9, .28, .06)
            .add(ICO, '#3a2a1a', M(x, y + .3, z, .8, .4, .7, h)).add(ICO, '#4a5a2a', M(x + .15, y + .42, z - .1, .3, .14, .3)).add(ICO, '#8a6a30', M(x - .2, y + .4, z + .1, .24, .1, .24)); break;
        case 'herbtable': {
          B.box('#8a5a2b', x, y + .5, z, .92, .06, .6);
          for (const a of [-.4, .4]) for (const b of [-.25, .25]) B.box('#6b4423', x + a, y + .24, z + b, .06, .48, .06);
          B.box('#7d5230', x, y + .16, z, .84, .03, .5).add(CYL12, '#a5a2a8', M(x - .22, y + .58, z, .2, .1, .2)).add(CYL12, '#5e5b62', M(x - .22, y + .63, z, .16, .01, .16)).box('#8a857e', x - .17, y + .66, z, .04, .16, .04, 0, 0, -.5);
          [['#e04848', .05, -.1], ['#4aa8e0', .17, .08], ['#d08a3a', .3, -.06], ['#6a9a48', .36, .14]].forEach(([c, a, b]) => B.add(CYL12, c, M(x + a, y + .6, z + b, .08, .14, .08)).add(CYL12, '#d8eaf0', M(x + a, y + .7, z + b, .035, .06, .035)));
          B.box('#4c9a3a', x - .02, y + .55, z + .2, .18, .03, .08).box('#8ab0d8', x + .1, y + .55, z - .22, .14, .03, .07); break;
        }
        // the apothecary's raised herb bed: a plank frame of dark soil, three rows of herbs, each row its own kind
        case 'herbbed': {
          const wd = '#7d5230';
          B.box(wd, x, y + .14, z - .42, .9, .28, .06).box(wd, x, y + .14, z + .42, .9, .28, .06).box(wd, x - .42, y + .14, z, .06, .28, .9).box(wd, x + .42, y + .14, z, .06, .28, .9)
            .box('#4a3524', x, y + .25, z, .8, .02, .8);
          // sage, lavender, chamomile, mint, marigold, thyme: leaf colour and flower colour
          const HERB = [['#8aa880', null], ['#6a8a5a', '#8a6ac8'], ['#5f9a48', '#f1ede4'], ['#4f9f4a', null], ['#4f8f3a', '#e8962a'], ['#6f8a4a', '#c8a8e0']];
          for (let r = 0; r < 3; r++) { const [lc, fc] = HERB[(h + r * 2) % HERB.length];
            for (let c = 0; c < 3; c++) { const fx = x - .26 + c * .26, fz = z - .26 + r * .26, sz = .17 + ((h >> (r + c)) & 1) * .04;
              B.add(ICO, lc, M(fx, y + .32, fz, sz, sz * .9, sz, r + c)).add(ICO, Art.shade(lc, -.15), M(fx + .04, y + .29, fz - .03, sz * .7, sz * .6, sz * .7, c));
              if (fc) for (let k = 0; k < 3; k++) B.box(fc, fx - .05 + k * .05, y + .41 + (k % 2) * .03, fz + (k - 1) * .04, .035, .035, .035); } }
          break;
        }
        // a drying rack: bunches of herbs tied upside down along a pole between two posts
        case 'dryrack': {
          B.box(woodD, x - .44, y + .65, z, .07, 1.3, .07).box(woodD, x + .44, y + .65, z, .07, 1.3, .07).box(woodD, x, y + 1.25, z, 1, .05, .05)
            .box(woodD, x - .44, y + .03, z, .09, .06, .4).box(woodD, x + .44, y + .03, z, .09, .06, .4);
          ['#5f9a48', '#8a6ac8', '#8aa880', '#4f8f3a', '#c8a03a', '#6a8a5a'].forEach((c, i) => { const a = x - .33 + i * .132, d = .02 * ((i + h) % 3);
            B.box('#d8c89a', a, y + 1.17, z, .012, .12, .012).box('#8a6a3a', a, y + 1.08 - d, z, .05, .08, .05).box(c, a, y + .95 - d, z, .11, .2, .1).box(Art.shade(c, -.2), a, y + .82 - d, z, .07, .08, .07); });
          break;
        }
        // a little cauldron simmering on a ring of stones over a low fire, something green in it
        case 'brewpot': {
          for (let i = 0; i < 6; i++) B.add(DODE, '#6f6a66', M(x + Math.cos(i) * .3, y + .05, z + Math.sin(i) * .3, .13, .1, .13));
          B.add(CYL, woodD, M(x, y + .05, z, .08, .5, .08, 0, Math.PI / 2, .5)).add(CYL, '#553319', M(x, y + .05, z, .08, .5, .08, 0, Math.PI / 2, -.7));
          B.add(CYL12, '#2e2e34', M(x, y + .36, z, .46, .3, .46)).add(CYL12, '#3a3a42', M(x, y + .52, z, .5, .04, .5)).add(CYL12, '#5ac048', M(x, y + .53, z, .4, .02, .4))
            .box('#2e2e34', x - .18, y + .17, z - .1, .05, .14, .05).box('#2e2e34', x + .18, y + .17, z - .1, .05, .14, .05).box('#2e2e34', x, y + .17, z + .2, .05, .14, .05)
            .box('#8a6a3a', x + .12, y + .62, z + .05, .03, .3, .03, 0, 0, -.4);
          addFlame(x, y + .02, z, .55); LIGHT_SRC.push([x, y + .4, z, 0xff9040, 1.6]); break;
        }
        case 'potshelf':
          B.box('#6b4423', x - .42, y + .55, z, .06, 1.1, .3).box('#6b4423', x + .42, y + .55, z, .06, 1.1, .3).box('#8a5a2b', x, y + .3, z, .86, .04, .3).box('#8a5a2b', x, y + .7, z, .86, .04, .3).box('#8a5a2b', x, y + 1.08, z, .9, .05, .32);
          for (let i = 0; i < 10; i++) { const row = i % 2, a = x - .33 + Math.floor(i / 2) * .165; B.add(CYL12, ['#e04848', '#4aa8e0', '#d08a3a', '#a070e0', '#e8c040'][(i + h) % 5], M(a, y + .38 + row * .4, z, .09, .14, .09)); }
          break;
        case 'agilog': {
          // a peeled log on two trestles; the player walks along its top
          const n = +o.k.slice(1), ez = o.k[0] === 'n', L = n - .3, cx = ez ? x : x + (n - 1) / 2, cz = ez ? z - (n - 1) / 2 : z;
          B.add(CYL, '#8a5a2b', M(cx, y + .2, cz, .26, L, .26, 0, ez ? Math.PI / 2 : 0, ez ? 0 : Math.PI / 2)).add(CYL, '#b58445', M(cx, y + .325, cz, .1, L, .05, 0, ez ? Math.PI / 2 : 0, ez ? 0 : Math.PI / 2));
          for (const e of [0, n - 1]) { const tx = ez ? x : x + e, tz = ez ? z - e : z; B.box('#5a3a1e', tx, y + .07, tz, ez ? .6 : .1, .14, ez ? .1 : .6).add(CYL, '#c9a26b', M(ez ? tx : tx + (e ? .14 : -.14), y + .2, ez ? tz + (e ? -.14 : .14) : tz, .24, .02, .24, 0, ez ? Math.PI / 2 : 0, ez ? 0 : Math.PI / 2)); }
          break;
        }
        case 'agilnet': {
          // an A-frame: two pairs of posts leaning in to a ridge pole, and a rope net down both faces, so you climb up
          // the near side (north), over the top and down the far side
          const H = 1.55, D = .62, L = Math.hypot(D, H), tilt = Math.atan2(D, H);
          B.box('#5a3a1e', x, y + H, z, 1.2, .08, .08);
          for (const sd of [-1, 1]) {
            for (const a of [-.52, .52]) B.box('#6b4423', x + a, y + H / 2, z + sd * D / 2, .08, L, .08, 0, -sd * tilt);
            for (let i = 0; i < 7; i++) B.box('#c9b98a', x - .42 + i * .14, y + H / 2, z + sd * D / 2, .024, L, .024, 0, -sd * tilt);
            for (let k = 1; k < 7; k++) { const t = k / 7; B.box('#b8a878', x, y + H - t * H, z + sd * t * D, .9, .024, .024); }
            B.box('#6b4423', x, y + .04, z + sd * D, 1.12, .07, .07);
          }
          break;
        }
        case 'agilrope': {
          // a post and a long beam over the pond, with a knotted rope hanging from it over the middle of the water
          B.box('#6b4423', x, y + 1.35, z, .14, 2.7, .14).box('#5a3a1e', x - 1.2, y + 2.64, z, 2.6, .12, .12).box('#6b4423', x - .45, y + 2.2, z, .08, 1.05, .08, 0, 0, -.75)
            .box('#5a3a1e', x + .3, y + .05, z, .5, .1, .3);
          { // the rope hangs from the end of the beam and swings (see the rope update in draw)
            const g = new THREE.Group(), rope = new THREE.Mesh(CYL12, new THREE.MeshLambertMaterial({ color: 0xc9b98a }));
            rope.scale.set(.04, 1, .04); rope.position.y = -.5; rope.castShadow = true; g.add(rope); g.position.set(x - 2, y + 2.64, z);
            const knot = new THREE.Mesh(ICO, new THREE.MeshLambertMaterial({ color: 0xb8a878, flatShading: true })); knot.scale.setScalar(.12); knot.castShadow = true;
            scene.add(g, knot); anim.ropes.push({ g, knot, px: x - 2, py: y + 2.64, pz: z, len: 1.18 });
          }
          break;
        }
        case 'agilwall':
          B.box('#8b8a94', x, y + .28, z, .3, .56, .96).box('#9a99a3', x, y + .6, z, .36, .08, 1).box('#7a7984', x + .02, y + .16, z - .2, .32, .2, .3).box('#5f7d3a', x, y + .65, z + .3, .2, .03, .2); break;
        // ---- runecrafting, hunting and building ----
        case 'runealtar': {
          // a low stone altar with the rune's sign cut in the top, and a crystal of its colour turning in the air above
          const R = RC[o.k], c = R.col;
          B.box('#7a7984', x, y + .12, z, .9, .24, .9).box('#8b8a94', x, y + .38, z, .7, .3, .7).box('#9a99a3', x, y + .56, z, .8, .08, .8)
            .box(c, x, y + .605, z, .42, .015, .08).box(c, x, y + .605, z, .08, .015, .42).box(c, x - .16, y + .605, z - .16, .1, .015, .1).box(c, x + .16, y + .605, z + .16, .1, .015, .1);
          for (const [a, b] of [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]]) B.add(DODE, '#6f6e78', M(x + a, y + .08, z + b, .18, .14, .18, a + b));
          const gem = new THREE.Mesh(ICO, new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: new THREE.Color(c).multiplyScalar(.55) }));
          gem.scale.set(.22, .32, .22); gem.position.set(x, y + 1.05, z); gem.castShadow = true; scene.add(gem); anim.spin.push({ m: gem, y: y + 1.05, s: x * 3 + z });
          LIGHT_SRC.push([x, y + 1, z, new THREE.Color(c).getHex(), 1.4, 1]); break;
        }
        case 'lumber':
          for (let i = 0; i < 5; i++) B.box(i % 2 ? '#c9965a' : '#b58445', x, y + .05 + i * .08, z + (i % 2 ? .04 : -.04), .9, .07, .18 + (i % 3) * .04, (i - 2) * .03);
          B.box('#a8733a', x - .3, y + .45, z, .4, .06, .14, .4).box('#6b4423', x - .4, y + .2, z + .3, .06, .4, .06).box('#6b4423', x + .4, y + .2, z + .3, .06, .4, .06); break;
        case 'sawhorse':
          for (const a of [-.32, .32]) { B.box(woodD, x + a, y + .22, z - .12, .06, .46, .06, 0, .3).box(woodD, x + a, y + .22, z + .12, .06, .46, .06, 0, -.3); }
          B.box(wood, x, y + .44, z, .8, .07, .1).box('#c9965a', x + .1, y + .5, z, .7, .05, .2, .3).box('#c9cdd6', x - .1, y + .58, z + .05, .3, .1, .02, .3); break;
        case 'hotspot': buildHotspot(o, x, y, z, h); break;
        // ---- sailing, archaeology, brewing and beastcraft ----
        case 'berth': {
          // a tarred post standing out of the water, and your boat tied up beside it while you are ashore
          const sy = -.14, top = sy + .55, Bh = BERTHS[o.k];
          B.add(CYL12, '#4a3020', M(x, (y + top) / 2, z, .2, top - y, .2)).add(CYL12, '#3a2418', M(x, top + .02, z, .24, .04, .24)).add(CYL12, '#c9b98a', M(x, sy + .3, z, .26, .06, .26));
          if (Bh) {
            const [sx, sz] = Bh.sea, r = sz !== z ? Math.PI / 2 : 0;
            { const dx = sx - x, dz = sz - z, P = k => [x + dx * k, 0, z + dz * k];
              const a = P(.18), b = P(.42), c = P(.72), d = P(.95); a[1] = sy + .3; b[1] = c[1] = sy + .005; d[1] = sy + .2;
              sagRope(B, '#c9b98a', a, b, 0, 2); B.add(BOX, '#c9b98a', MB(b, c, .035, .035)); sagRope(B, '#c9b98a', c, d, 0, 2); }
            for (const t of [1, 2, 3]) boatParts(fruit(o, null, () => !!P && !P.flags.afloat && P.flags.boat === t && (P.flags.moored || 'dock') === o.k), t, sx, sy - .02, sz, r);
          }
          break;
        }
        case 'ship': {
          // the passenger ship to the mainland, moored alongside the pier: a two-masted merchant ship, about 8 tiles long,
          // her deck sunk down inside high sides, a gangplank down to the pier and her lines tied off on the pier's bollards.
          // o.k is 'ew' (lying east-west, the pier to the south) or 'ns' (north-south, the pier to the west); her middle sits
          // 1.25 tiles off the pier's edge
          const sy = -.14, r = o.k === 'ns' ? Math.PI / 2 : 0, side = o.k === 'ns' ? -1 : 1, cr = Math.cos(r), sr = Math.sin(r);
          const cx = x + (o.k === 'ns' ? .75 : 0), cz = z + (o.k === 'ns' ? 0 : .25);
          // local (u along the ship, bow +, v across it, h up from the water) to the world
          const W = (u, h, v) => [cx + u * cr + v * sr, sy + h, cz - u * sr + v * cr];
          const S = (col, u, h, v, len, ht, wid, yaw = 0) => B.box(col, cx + u * cr + v * sr, sy + h, cz - u * sr + v * cr, len, ht, wid, r + yaw);
          const C = (col, u, h, v, w, ht) => B.add(CYL12, col, M(cx + u * cr + v * sr, sy + h, cz - u * sr + v * cr, w, ht, w));
          const L = (col, a, b, w, h) => B.add(BOX, col, MB(a, b, w, h));
          const hull = '#5a3a22', hullL = '#6b4423', rail = '#4a2e18', trim = '#c9a24f', deck = '#b58445', sail = '#efe6cf', tar = '#2a2018', rope = '#c9b98a';
          const DK = .62, TOP = 1.28, GAP = [-1.15, -.45]; // deck height, top of the sides, the gangway opening on the pier side
          // the hull below the deck, the deck, and the bow's point
          S(hull, -.2, .2, 0, 6.6, .84, 2.0); S(deck, -.2, DK, 0, 6.5, .04, 1.84);
          S(hull, 3.2, .2, 0, 1.4, .84, 1.4, Math.PI / 4); S(deck, 3.15, DK, 0, 1.24, .04, 1.24, Math.PI / 4);
          // deck planking lines and a cargo hatch with a ladder down into the hold
          for (const v of [-.6, -.2, .2, .6]) S('#9a6c38', -.2, DK + .021, v, 6.4, .005, .03);
          S(rail, .3, DK + .05, 0, 1, .1, .8); S(tar, .3, DK + .07, 0, .84, .08, .64); for (let i = 0; i < 4; i++) S('#6b4423', -.05 + i * .2, DK + .1, 0, .04, .03, .64);
          // the high sides (bulwarks): planked walls with a rail on top and a gold stripe outside; the pier side has a gap for the plank
          const wall = (u0, u1, s) => { const m = (u0 + u1) / 2, l = u1 - u0; S(hullL, m, (DK + TOP) / 2, s * 1.04, l, TOP - DK, .12); S(rail, m, TOP + .02, s * 1.04, l + .04, .05, .2); };
          for (const s of [-1, 1]) {
            if (s === side) { wall(-3.5, GAP[0], s); wall(GAP[1], 3.1, s); } else wall(-3.5, 3.1, s);
            S(trim, -.2, DK - .02, s * 1.11, 6.6, .07, .02); S(hullL, -.2, .42, s * 1.01, 6.6, .06, .02);
            // the bow's sides close in to the stem, a little higher at the point
            L(hullL, W(3.1, (DK + TOP) / 2, s * 1.04), W(4.42, (DK + TOP) / 2 + .1, 0), .12, TOP - DK); L(rail, W(3.1, TOP + .02, s * 1.04), W(4.42, TOP + .12, 0), .2, .05);
            L(trim, W(3.1, DK - .02, s * 1.11), W(4.5, DK, 0), .02, .07);
            // portholes along the hull below the deck
            for (let i = 0; i < 5; i++) S(tar, -1.8 + i * 1.1, .3, s * 1.01, .26, .18, .03);
          }
          // the stern castle: a cabin with lit windows aft, a door onto the deck, and a railed deck on its roof
          S(hull, -3.15, .9, 0, 1.4, .76, 2.2); S(hullL, -3.15, 1.3, 0, 1.44, .06, 2.24); S(deck, -3.15, 1.34, 0, 1.36, .03, 2.12);
          S(trim, -3.15, .5, 0, 1.44, .06, 2.24); S(tar, -2.44, .86, 0, .02, .48, .36); S('#c9a24f', -2.43, .86, .12, .02, .04, .04);
          for (const v of [-.5, 0, .5]) S('#ffd880', -3.86, 1, v, .03, .22, .22);
          for (const s of [-1, 1]) { S(rail, -3.15, 1.56, s * 1.06, 1.4, .05, .06); for (const u of [-3.8, -3.15, -2.5]) S(rail, u, 1.45, s * 1.06, .05, .22, .05); }
          S(rail, -3.85, 1.56, 0, .06, .05, 2.12);
          // masts, yards and sails (square sails set across her, waiting for the wind)
          for (const [u, ht] of [[1.4, 4.4], [-1.2, 3.9]]) {
            // the lower sail hangs from its yard to well above the rail, the upper one from the top yard to just over the lower yard
            const lo = DK + ht * .5, hi = DK + ht * .92, bot = TOP + .42;
            C('#6b4423', u, DK + ht / 2, 0, .16, ht); C('#4a3020', u, lo + .07, 0, .42, .06);
            S('#6b4423', u, hi, 0, .08, .08, 2.6); S('#6b4423', u, lo, 0, .08, .08, 2.9);
            S(sail, u + .08, (hi + lo) / 2 + .06, 0, .04, hi - lo - .16, 2.5); S(sail, u + .08, (lo + bot) / 2 - .02, 0, .04, lo - bot - .08, 2.7);
            S('#d8cfb4', u + .1, (hi + lo) / 2 + .06, 0, .02, .05, 2.5); S('#d8cfb4', u + .1, (lo + bot) / 2, 0, .02, .05, 2.7);
            S('#8a2a2a', u, DK + ht + .18, .18, .02, .2, .36); // a pennant at the masthead
            // shrouds: from the masthead down to the rail on each side
            for (const s of [-1, 1]) L(tar, W(u, DK + ht * .95, 0), W(u - .3, TOP, s * 1.04), .025, .025);
          }
          // the bowsprit out over the water, a stay from its tip to the foremast head, and the jib set along it
          const tip = W(5.5, 1.6, 0), fore = W(1.4, DK + 4.4 * .95, 0); L('#6b4423', W(3.9, TOP, 0), tip, .1, .1); L(tar, tip, fore, .025, .025);
          for (let h = 1.95; h < 3.9; h += .24) { const us = 5.5 - (h - 1.6) / 3.18 * 4.1 - .08; if (us > 2.75) S(sail, (us + 2.7) / 2, h, 0, us - 2.7, .25, .03); } // the jib, a triangle under the stay
          // the ship's lantern on the stern, a bell, and a few crates and a barrel on deck
          { const [lx, , lz] = W(-3.6, 0, 0); B.add(CYL12, '#2a2226', M(lx, sy + 1.36 + .35, lz, .05, .7, .05)).box('#ffe0a0', lx, sy + 2.12, lz, .16, .2, .16); LIGHT_SRC.push([lx, sy + 2.2, lz, 0xffd080, 1, 1]); }
          S('#a8733a', 1.0, DK + .17, .5, .36, .3, .36); S('#8a5a2b', 1.0, DK + .4, .5, .26, .18, .26, .4); S('#a8733a', -.4, DK + .15, -.6, .3, .26, .3, .3);
          C('#7a5230', 2.3, DK + .2, -.5, .3, .38); C(tar, 2.3, DK + .3, -.5, .32, .03); S(trim, 2.6, DK + 1.0, 0, .14, .18, .14); S(rail, 2.6, DK + .55, 0, .05, .9, .05);
          // the gangplank: from the deck through the gap in the side, down onto the pier, with posts and rope rails
          { const pu = (GAP[0] + GAP[1]) / 2, from = W(pu, DK + .03, side * .85), to = W(pu, .19, side * 2.15);
            L('#a8733a', from, to, .52, .05);
            for (let i = 1; i < 6; i++) { const k = i / 6; S('#7a5230', pu, DK + .03 + (.19 - DK - .03) * k + .035, side * (.85 + 1.3 * k), .5, .02, .04); }
            for (const d of [-.3, .3]) { const p0 = W(pu + d, TOP + .02, side * 1.04), p1 = W(pu + d, .17, side * 2.15); C(rail, pu + d, .17 + .25, side * 2.15, .07, .5);
              sagRope(B, rope, p0, [p1[0], sy + .17 + .5, p1[2]], .12, 4, .025); } }
          // mooring lines from bow and stern, sagging down to bollards on the pier, with a coil of spare rope by each
          for (const [u, pu] of [[2.9, 3.5], [-3.6, -4.0]]) {
            const bp = W(pu, .17, side * 1.8); C('#3a2a1e', pu, .17 + .2, side * 1.8, .2, .4); C('#2a1e16', pu, .17 + .42, side * 1.8, .26, .05);
            sagRope(B, rope, W(u, u < 0 ? 1.58 : TOP + .04, side * 1.06), [bp[0], sy + .17 + .32, bp[2]], .32, 7);
            B.add(CYL12, rope, M(...W(pu + .35, .17 + .03, side * 2.1), .3, .05, .3)).add(CYL12, '#8a7a58', M(...W(pu + .35, .17 + .055, side * 2.1), .13, .02, .13));
          }
          break;
        }
        case 'wreck': {
          const sy = -.14, k = o.k, dk = '#4a3020', md = '#6b4423', F = fruit(o);
          if (k === 'drift') {
            for (let i = 0; i < 4; i++) B.add(CYL, i % 2 ? '#8a6a4a' : '#7a5a3a', M(x + Math.cos(i * 1.7) * .2, sy + .02, z + Math.sin(i * 1.7) * .2, .12, 1 - i * .12, .12, 0, Math.PI / 2, i * .8));
            B.add(ICO, '#3f6a3a', M(x + .2, sy + .04, z - .1, .3, .06, .2)).add(ICO, '#4a7a3a', M(x - .25, sy + .03, z + .2, .22, .05, .18));
            F.box('#a8733a', x + .35, sy + .06, z + .3, .22, .16, .22, .4).add(CYL12, '#8a5a2b', M(x - .35, sy + .04, z - .3, .2, .26, .2, 0, Math.PI / 2, .9));
          } else if (k === 'sunk') {
            B.box(md, x, sy + .05, z, .5, .3, 1.1, .5, -.35, .25).box('#8a5a2b', x + .05, sy + .25, z + .3, .36, .06, .3, .5, -.35, .25).box(dk, x - .1, sy + .2, z - .2, .05, .4, .05, 0, .3, .4);
            F.box('#a8733a', x - .4, sy + .06, z + .3, .2, .14, .2, .7).add(CYL12, '#8a5a2b', M(x + .4, sy + .04, z - .35, .18, .24, .18, 0, Math.PI / 2, .3));
          } else {
            // a big hull keeled over, its masts broken off; the grander the ship, the more there is to it
            const big = k === 'merchant' ? 1 : k === 'warship' ? 1.2 : 1.35, hull = k === 'warship' ? '#3a3036' : k === 'galleon' ? '#5a2a1e' : md, trim = k === 'galleon' ? '#e8b923' : k === 'warship' ? '#8a2a2a' : '#a8733a';
            B.box(hull, x, sy + .1 * big, z, .9 * big, .55 * big, 2.2 * big, 0, 0, .45).box(trim, x - .18 * big, sy + .38 * big, z, .06, .08, 2.2 * big, 0, 0, .45)
              .box(hull, x + .05, sy + .25 * big, z + 1.05 * big, .6 * big, .5 * big, .4 * big, 0, -.3, .45).box('#5a4a3a', x + .15, sy + .32 * big, z, .7 * big, .04, 1.9 * big, 0, 0, .45)
              .box(dk, x - .25, sy + .9 * big, z + .3, .1, 1.5 * big, .1, 0, .15, .7).box(dk, x + .1, sy + .5 * big, z - .7 * big, .08, .7 * big, .08, 0, -.2, .3);
            if (k === 'galleon' || k === 'warship') B.box(hull, x, sy + .4 * big, z - .95 * big, .9 * big, .6 * big, .5 * big, 0, 0, .45).box(trim, x - .2, sy + .72 * big, z - .95 * big, .5 * big, .05, .52 * big, 0, 0, .45);
            if (k === 'warship') for (const b of [-.5, 0, .5]) B.add(CYL12, '#2a2a30', M(x - .48 * big, sy + .25, z + b * big, .1, .4, .1, 0, Math.PI / 2, 0));
            B.box(k === 'galleon' ? '#c8b8a0' : '#d8d0c0', x - .5, sy + 1.2 * big, z + .3, .03, .6 * big, .5 * big, 0, .15, .7);
            F.box('#a8733a', x + .9 * big, sy + .06, z + .6, .26, .18, .26, .3).add(CYL12, '#8a5a2b', M(x + .8 * big, sy + .05, z - .7, .22, .3, .22, 0, Math.PI / 2, .6)).box('#c9b98a', x - .9 * big, sy + .02, z - .2, .3, .04, .3, .9);
            if (k === 'galleon') { F.box('#8a5a2b', x + .7, sy + .1, z + 1.1, .3, .2, .22).box('#e8b923', x + .7, sy + .21, z + 1.1, .24, .03, .16); LIGHT_SRC.push([x + .7, sy + .5, z + 1.1, 0xffd060, .8, 1]); }
          }
          break;
        }
        case 'seamark': {
          if (World.get(x, z) === T.WATER) {
            // a striped buoy with a lamp on top
            const sy = -.14;
            B.add(CYL12, '#e8b923', M(x, sy + .1, z, .5, .26, .5)).add(CONE, '#e8b923', M(x, sy + .45, z, .34, .5, .34)).box('#2a2a30', x, sy + .45, z, .3, .08, .3).add(CYL, '#4a4a55', M(x, sy + .78, z, .04, .25, .04));
            L.add(ICO, '#fff0b0', M(x, sy + .93, z, .1, .1, .1)); LIGHT_SRC.push([x, sy + .9, z, 0xffe0a0, .9, 1]);
          } else {
            // a cairn of piled stones with a marker pole
            for (let i = 0; i < 5; i++) B.add(DODE, ['#8b8680', '#7d7873', '#9a958e'][i % 3], M(x + (i % 2 ? .1 : -.1) * (i < 3 ? 1 : 0), y + .12 + i * .14, z + (i % 3 - 1) * .08 * (i < 3 ? 1 : 0), .42 - i * .06, .2, .4 - i * .06, i));
            B.add(CYL, '#6b4423', M(x, y + .95, z, .04, .7, .04)).box('#c8382e', x + .13, y + 1.18, z, .24, .14, .02);
          }
          break;
        }
        case 'zonebuoy': {
          const sy = -.14, c = o.k === 3 ? '#c8382e' : '#e8b923';
          B.add(CYL12, c, M(x, sy + .1, z, .44, .3, .44)).add(CYL12, '#f1ede4', M(x, sy + .3, z, .3, .12, .3)).add(CYL12, c, M(x, sy + .46, z, .22, .22, .22)).add(CYL, '#4a4a55', M(x, sy + .66, z, .03, .2, .03)).add(CONE, c, M(x, sy + .8, z, .14, .14, .14));
          break;
        }
        case 'cargodrop':
          B.box('#8a6a4a', x, y + .03, z, .9, .06, .9).box('#a8733a', x - .15, y + .2, z - .1, .4, .34, .4).box('#8a5a2b', x + .22, y + .16, z + .18, .34, .26, .34, .3).box('#c99a5a', x - .1, y + .48, z - .08, .3, .24, .3, .5)
            .add(CYL, '#6b4423', M(x + .36, y + .7, z - .32, .05, 1.4, .05)).box('#3b78c2', x + .52, y + 1.25, z - .32, .3, .18, .02);
          break;
        case 'gullnest': {
          for (let i = 0; i < 3; i++) B.add(DODE, ['#8b8680', '#7d7873', '#9a958e'][i], M(x + (i - 1) * .28, y + .12, z - .2 + (i % 2) * .3, .4, .26, .36, i + h % 4));
          B.add(CYL12, '#8a7a5a', M(x, y + .32, z, .42, .1, .42)).add(CYL12, '#5a4a2a', M(x, y + .36, z, .3, .03, .3));
          fruit(o).add(ICO, '#f1ede4', M(x - .05, y + .4, z, .1, .13, .1)).add(ICO, '#e8e0c8', M(x + .07, y + .4, z + .04, .1, .12, .1)).box('#f4f1e8', x + .2, y + .38, z - .15, .2, .01, .04, .6);
          break;
        }
        // ---------- the south shore skills ----------
        case 'glassfurnace':
          B.box('#a8503a', x, y + .5, z, .9, 1, .8).box('#8a4030', x, y + 1.02, z, .94, .06, .84).add(CYL12, '#7a3a2a', M(x + .2, y + 1.4, z - .15, .3, .8, .3)).box('#2a1a14', x, y + .38, z + .41, .46, .34, .02);
          { const g = new THREE.Mesh(BOX, FLAME); g.scale.set(.38, .26, .02); g.position.set(x, y + .36, z + .42); scene.add(g); anim.glows.push(g); }
          LIGHT_SRC.push([x, y + .5, z + .7, 0xff8a3a, 2.4]); break;
        case 'glassbench':
          B.box('#8a5a2b', x, y + .48, z, .9, .08, .55); for (const [a, b] of [[-.38, -.2], [.38, -.2], [-.38, .2], [.38, .2]]) B.box(woodD, x + a, y + .23, z + b, .07, .46, .07);
          B.add(CYL, '#6b6a74', M(x - .1, y + .56, z, .03, .8, .03, 0, Math.PI / 2, .2)).add(ICO, '#ffb040', M(x + .28, y + .56, z - .05, .14, .12, .14)).add(CYL12, '#5a5a66', M(x - .3, y + .6, z + .12, .2, .18, .2))
            .add(CYL12, '#8fd0e0', M(x + .05, y + .58, z + .15, .08, .14, .08)).add(CYL12, '#5ab080', M(x + .18, y + .57, z + .17, .07, .1, .07));
          break;
        case 'sandpit':
          B.add(CYL12, '#c8b070', M(x, y + .02, z, .9, .04, .8)); fruit(o).add(ICO, '#e8d498', M(x, y + .1, z, .8, .2, .7, h % 4)).add(ICO, '#f0e0a8', M(x + .2, y + .15, z - .1, .35, .14, .3, h % 3));
          B.box('#8a5a2b', x - .35, y + .3, z + .25, .04, .6, .04, 0, .4, .3).box('#7a7984', x - .43, y + .05, z + .32, .14, .02, .1, 0, .4, .3); break;
        case 'kelpbed':
          B.add(DODE, '#7a7670', M(x, y + .1, z, .6, .24, .5, h % 5)).add(DODE, '#8b8680', M(x + .25, y + .08, z + .2, .34, .16, .3, h % 3));
          fruit(o).add(ICO, '#4a7a3a', M(x - .05, y + .24, z, .5, .08, .42, h % 4)).add(ICO, '#3a6a30', M(x + .2, y + .18, z + .18, .3, .06, .28)).add(ICO, '#5a7a3a', M(x - .25, y + .1, z - .2, .3, .05, .24)); break;
        case 'quarry': {
          const col = { limestone: '#d8d2c0', sandstone: '#d8a870', granite: '#8a8690', marble: '#eeeae6' }[o.k];
          B.add(DODE, Art.shade(col, -.25), M(x, y + .3, z, .95, .6, .85, h % 5)).add(DODE, Art.shade(col, -.1), M(x - .2, y + .62, z - .1, .6, .4, .55, h % 3));
          fruit(o).box(col, x + .15, y + .5, z + .2, .4, .3, .3, h % 2 * .3).box(Art.shade(col, .15), x - .2, y + .25, z + .35, .32, .24, .26, .6).box(col, x + .3, y + .2, z - .25, .26, .3, .3, .2);
          break;
        }
        case 'gemrock': {
          B.add(DODE, '#6d6872', M(x, y + .32, z, .95, .64, .85, h % 5)).add(DODE, '#7d7882', M(x + .15, y + .58, z - .1, .55, .4, .5, h % 3));
          const cols = o.k === 'high' ? ['#3b5fe0', '#d8304a', '#2fb060'] : ['#e8e0f0', '#5ab080', '#e8a040'];
          const F = fruit(o, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x222233 }));
          cols.forEach((c, i) => F.add(CONE, c, M(x - .25 + i * .25, y + .45 + (i % 2) * .2, z + .3, .1, .2, .1, i, .3 * (i - 1))));
          break;
        }
        case 'masonbench':
          B.box('#8b8a94', x, y + .4, z, .95, .14, .6).box('#7a7984', x - .35, y + .17, z, .14, .34, .5).box('#7a7984', x + .35, y + .17, z, .14, .34, .5)
            .box('#d8d2c0', x - .1, y + .55, z, .3, .16, .26).box('#8b8f99', x + .25, y + .5, z + .1, .16, .02, .03, .5).box('#6b4423', x + .3, y + .5, z - .1, .1, .05, .05);
          break;
        case 'spinwheel':
          B.box(woodD, x, y + .2, z, .7, .06, .2).box(woodD, x - .25, y + .1, z, .05, .2, .3).box(woodD, x + .25, y + .1, z, .05, .2, .3).box(woodD, x + .1, y + .45, z, .04, .5, .04)
            .add(CYL12, '#a8733a', M(x + .1, y + .7, z, .62, .04, .62, 0, Math.PI / 2)).add(CYL12, '#6b4423', M(x + .1, y + .7, z, .14, .1, .14, 0, Math.PI / 2)).add(CYL12, '#e8e0d0', M(x - .25, y + .42, z, .12, .18, .12)).box(woodD, x - .25, y + .3, z, .04, .2, .04);
          break;
        case 'loom':
          for (const a of [-.42, .42]) B.box(woodD, x + a, y + .55, z, .07, 1.1, .5);
          B.box('#8a5a2b', x, y + 1.08, z, .9, .07, .1).box('#8a5a2b', x, y + .5, z - .2, .9, .06, .06).box('#8a5a2b', x, y + .5, z + .22, .9, .06, .08)
            .box('#a84a3a', x, y + .8, z + .02, .76, .5, .01).box('#e8e0d0', x, y + .62, z + .03, .76, .1, .01).box('#3a6a9a', x, y + .95, z + .02, .76, .08, .01).box('#6b4423', x, y + .42, z + .3, .7, .05, .2);
          break;
        case 'flax':
          B.add(CYL, '#4a7a30', M(x, y + .3, z, .5, .04, .5));
          { const F = fruit(o); for (let i = 0; i < 6; i++) { const a = i * 1.1 + h % 3, r = .12 + (i % 3) * .1, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; F.add(CYL, '#5a8a3a', M(px, y + .3, pz, .03, .6, .03)).add(ICO, '#8aa8d8', M(px, y + .62, pz, .1, .07, .1)); } }
          break;
        case 'gembench':
          B.box('#5a3a7a', x, y + .5, z, .85, .08, .55); for (const [a, b] of [[-.36, -.2], [.36, -.2], [-.36, .2], [.36, .2]]) B.box(woodD, x + a, y + .24, z + b, .07, .48, .07);
          B.box('#5e5e6b', x - .2, y + .6, z, .16, .14, .14).add(CYL12, '#9a99a3', M(x + .2, y + .62, z, .26, .04, .26, 0, Math.PI / 2)).add(CONE, '#3b5fe0', M(x - .2, y + .72, z, .06, .1, .06)).add(CONE, '#2fb060', M(x + .05, y + .57, z + .18, .05, .08, .05));
          break;
        // the runic workbench (Runecrafting): a slab of dark stone cut with glowing signs, a staff laid across it
        case 'runebench': {
          const R = turned(B, x, y, z, frontA(x, z));
          R.box('#3a3448', 0, .2, 0, .8, .4, .5).box('#4a4258', 0, .45, 0, .96, .1, .62);
          for (const [a, b] of [[-.3, .1], [0, -.12], [.3, .08]]) R.box('#b080e0', a, .505, b, .1, .012, .1);
          R.box('#8a5a2b', 0, .53, .18, .9, .04, .04, .2).box('#7fd8ff', .42, .55, .27, .07, .07, .07);
          R.box('#b080e0', -.34, .2, .26, .1, .1, .012).box('#b080e0', .34, .2, .26, .1, .1, .012);
          { const g = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xc8a0ff, transparent: true, opacity: .55 })); g.scale.set(.5, .01, .3); g.position.set(x, y + .51, z); scene.add(g); }
          break;
        }
        // the jeweller's bench (Gemcutting): a small table with a leather apron slung under its edge, a pin vice, fine
        // tools and spools of cord, and a tray of little stones
        case 'jewelbench': {
          const R = turned(B, x, y, z, frontA(x, z));
          R.box('#6a4a2a', 0, .5, 0, .85, .07, .55); for (const [a, b] of [[-.36, -.2], [.36, -.2], [-.36, .2], [.36, .2]]) R.box(woodD, a, .24, b, .07, .48, .07);
          R.box('#9a6a3a', 0, .42, .14, .6, .02, .22, 0, -.3);
          R.box('#5e5e6b', -.25, .58, -.08, .08, .1, .08).box('#c9cdd6', -.25, .65, -.08, .02, .05, .02);
          R.box('#3a2a1a', .12, .545, -.05, .28, .02, .18);
          for (const [a, b, c] of [[.04, -.1, '#3b5fe0'], [.12, -.02, '#2fb060'], [.2, -.1, '#e04848'], [.08, .02, '#f0f0f0']]) R.box(c, a, .565, b, .035, .03, .035);
          R.add(CYL12, '#e8dcc0', .3, .56, .14, .07, .06, .07).add(CYL12, '#c9a84a', .18, .56, .17, .06, .05, .06);
          break;
        }
        case 'tinkerbench':
          B.box('#8a5a2b', x, y + .5, z, .95, .08, .6); for (const [a, b] of [[-.4, -.24], [.4, -.24], [-.4, .24], [.4, .24]]) B.box(woodD, x + a, y + .24, z + b, .07, .48, .07);
          B.add(CYL12, '#c9a23a', M(x - .2, y + .58, z, .24, .04, .24)).add(CYL12, '#a5a4ae', M(x + .05, y + .57, z + .1, .16, .03, .16)).box('#5e5e6b', x + .3, y + .6, z - .1, .2, .14, .16).box('#e8b040', x + .3, y + .7, z - .1, .06, .06, .06)
            .box('#6b4423', x, y + .75, z - .28, .9, .5, .04).box('#8b8a94', x - .25, y + .8, z - .25, .2, .03, .03, .4).box('#8b8a94', x + .15, y + .85, z - .25, .03, .2, .03);
          break;
        case 'scrapheap': {
          B.add(ICO, '#6a6058', M(x, y + .12, z, .95, .3, .85, h % 5));
          const F = fruit(o); F.box('#7a7672', x - .2, y + .3, z, .4, .1, .2, .4, .3).box('#8b5a3a', x + .2, y + .3, z + .1, .3, .2, .1, 1.2).add(CYL12, '#5a5a66', M(x, y + .35, z - .2, .22, .2, .22, 0, .5))
            .add(CYL12, '#c9a23a', M(x + .25, y + .28, z - .15, .16, .03, .16, 0, 1.2)).box('#a5a4ae', x - .3, y + .26, z + .25, .3, .04, .04, .7);
          break;
        }
        case 'scribedesk':
          B.box('#6b4423', x, y + .62, z - .05, .9, .06, .55, 0, -.25).box(woodD, x - .38, y + .3, z, .07, .6, .07).box(woodD, x + .38, y + .3, z, .07, .6, .07).box(woodD, x - .38, y + .25, z - .2, .07, .5, .07).box(woodD, x + .38, y + .25, z - .2, .07, .5, .07)
            .box('#f4efe0', x - .1, y + .67, z - .05, .36, .01, .28, .1, -.25).add(CYL12, '#1a1a2a', M(x + .3, y + .7, z - .15, .08, .08, .08)).box('#f4efe0', x + .28, y + .78, z - .12, .02, .2, .05, 0, .3);
          break;
        case 'paperpress':
          B.box(woodD, x - .3, y + .45, z, .08, .9, .4).box(woodD, x + .3, y + .45, z, .08, .9, .4).box('#8a5a2b', x, y + .9, z, .7, .1, .4).box('#8a5a2b', x, y + .3, z, .55, .2, .36)
            .add(CYL12, '#5e5e6b', M(x, y + .7, z, .06, .4, .06)).box('#5e5e6b', x, y + 1.0, z, .5, .04, .04).box('#f4efe0', x, y + .43, z, .5, .06, .32);
          break;
        case 'reedbed':
          B.add(CYL12, '#4a5a2a', M(x, y + .02, z, .8, .04, .8));
          { const F = fruit(o); for (let i = 0; i < 9; i++) { const a = i * 2.1 + h % 5, r = .1 + (i % 3) * .14, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, hh = .6 + (i % 4) * .15; F.add(CYL, '#8a9a4a', M(px, y + hh / 2, pz, .03, hh, .03)); if (i % 3 === 0) F.add(CYL12, '#6a4a2a', M(px, y + hh, pz, .05, .14, .05)); } }
          break;
        case 'tallowpot':
          B.add(CYL12, '#3a3a44', M(x, y + .35, z, .6, .4, .6)).add(CYL12, '#f0e8c8', M(x, y + .53, z, .52, .02, .52)).box('#5a5a66', x - .3, y + .1, z, .06, .2, .06).box('#5a5a66', x + .3, y + .1, z, .06, .2, .06)
            .box('#8a5a2b', x + .1, y + .7, z, .04, .5, .04, 0, 0, .5); addFlame(x, y + .08, z, .35); LIGHT_SRC.push([x, y + .3, z + .3, 0xffa050, 1.2]); break;
        case 'dipvat':
          B.add(CYL12, '#8a5a2b', M(x, y + .3, z, .8, .6, .8)).add(CYL12, '#e8c060', M(x, y + .58, z, .72, .02, .72)).box(woodD, x, y + .95, z, .9, .05, .05).box(woodD, x - .42, y + .62, z, .05, .7, .05).box(woodD, x + .42, y + .62, z, .05, .7, .05);
          for (let i = 0; i < 5; i++) B.add(CYL12, '#f0e0b0', M(x - .3 + i * .15, y + .8, z, .05, .26, .05));
          break;
        case 'divespot': {
          const sy = -.14, k = o.k, deep = { shallows: 0, kelp: 1, coral: 2, dropoff: 3, trench: 4 }[k];
          B.add(CYL12, '#e8e0d0', M(x, sy + .06, z, .36, .1, .36)).add(CYL12, ['#e85a3a', '#e8a030', '#c84a8a', '#3a5ac8', '#1a2a5a'][deep], M(x, sy + .13, z, .3, .06, .3)).add(CYL, '#4a4a55', M(x, sy + .32, z, .03, .35, .03))
            .box(['#e85a3a', '#e8a030', '#c84a8a', '#3a5ac8', '#1a2a5a'][deep], x + .1, sy + .44, z, .2, .12, .01);
          fruit(o).add(ICO, '#cfeef4', M(x - .2, sy + .05, z + .15, .1, .06, .1)).add(ICO, '#cfeef4', M(x + .22, sy + .04, z - .1, .08, .05, .08)).add(ICO, '#cfeef4', M(x - .05, sy + .04, z - .25, .07, .04, .07));
          break;
        }
        case 'saltpan':
          B.box('#a8a098', x, y + .04, z, .9, .08, .8).box('#6aa5c2', x, y + .07, z, .78, .02, .68); fruit(o).box('#f4f4f0', x - .1, y + .09, z + .05, .5, .03, .4, .3).add(ICO, '#f4f4f0', M(x + .2, y + .12, z - .2, .2, .08, .16));
          break;
        case 'squeeze': case 'sump':
          B.add(DODE, '#4a4450', M(x, y + .5, z - .35, .9, 1, .4, h % 3)).add(DODE, '#4a4450', M(x, y + .5, z + .35, .9, 1, .4, h % 5)).add(DODE, '#3e3944', M(x, y + .95, z, .8, .3, .9));
          if (o.t === 'sump') B.box('#2a4a6a', x, y + .03, z, .95, .04, .7); else B.add(ICO, '#5a5262', M(x, y + .05, z, .4, .08, .3));
          break;
        case 'caveboulder':
          B.add(DODE, '#5a5262', M(x, y + .45, z, 1, .9, .95, h % 5)).add(DODE, '#4e4756', M(x + .2, y + .2, z + .3, .5, .4, .4)); break;
        case 'ledge':
          B.box('#5a5262', x, y + .3, z - .1, .96, .08, .3).add(DODE, '#3e3944', M(x, y + .7, z - .4, 1, 1.4, .3)).box('#2a2630', x, y - .05, z + .2, .96, .1, .6); break;
        case 'ropedrop': case 'chimney':
          B.add(DODE, '#4a4450', M(x - .4, y + .7, z, .3, 1.4, .9)).add(DODE, '#4a4450', M(x + .4, y + .7, z, .3, 1.4, .9));
          if (o.t === 'ropedrop') B.add(CYL, '#b8945a', M(x, y + .3, z, .04, 1.2, .04)).box(iron, x, y + .9, z - .3, .1, .1, .1); else B.box('#5a5262', x, y + .4, z, .3, .06, .3).box('#5a5262', x, y + .9, z, .3, .06, .3);
          break;
        case 'cavemouth':
          if (x < World.LW) {
            B.add(DODE, '#6d6872', M(x - .85, y + .8, z - .1, .9, 1.6, 1.1, h % 4)).add(DODE, '#66616b', M(x + .85, y + .75, z - .1, .9, 1.5, 1.1, h % 3)).add(DODE, '#7d7882', M(x, y + 1.6, z - .15, 2.2, .8, 1.3, h % 5))
              .box('#0d0b10', x, y + .6, z + .25, .9, 1.2, .1);
            for (const s2 of [-1, 1]) B.box('#6b4423', x + s2 * .5, y + .65, z + .4, .12, 1.3, .12).box('#5a3a1e', x + s2 * .5, y + .04, z + .4, .18, .08, .18);
            B.box('#7d5230', x, y + 1.33, z + .4, 1.25, .14, .16).box('#5a3a1e', x, y + 1.33, z + .3, 1.1, .1, .1);
            for (const s2 of [-1, 1]) B.box(iron, x + s2 * .2, y + .03, z + .7, .04, .03, 1.1);
            for (let i = 0; i < 3; i++) B.box('#5a3a1e', x, y + .015, z + .3 + i * .35, .6, .03, .08);
            B.box(woodD, x + .62, y + 1.15, z + .52, .04, .2, .04); addFlame(x + .62, y + .98, z + .52, .35); LIGHT_SRC.push([x + .62, y + 1, z + .8, 0xffa050, 1.6]);
            break;
          }
          B.add(DODE, '#6d6872', M(x - .45, y + .6, z, .5, 1.2, .9, h % 4)).add(DODE, '#6d6872', M(x + .45, y + .6, z, .5, 1.2, .9, h % 3)).add(DODE, '#7d7882', M(x, y + 1.2, z, 1.3, .5, 1)).box('#0d0b10', x, y + .45, z + .3, .5, .9, .1)
            .box('#6b4423', x - .3, y + .5, z + .42, .06, 1, .06).box('#6b4423', x + .3, y + .5, z + .42, .06, 1, .06).box('#6b4423', x, y + 1, z + .42, .7, .08, .06);
          break;
        case 'caverope':
          B.add(CYL, '#b8945a', M(x, y + 1.5, z, .05, 3, .05)); for (let i = 0; i < 6; i++) B.add(ICO, '#8a6a3a', M(x, y + .3 + i * .45, z, .1, .08, .1)); break;
        case 'crawlback':
          B.add(DODE, '#3e3944', M(x, y + .45, z, .95, .9, .5)).box('#0d0b10', x, y + .18, z + .26, .5, .34, .02); break;
        case 'cavecrystal': {
          const c = o.k === 'deep' ? '#c8d8ff' : '#d8f0ff', F = fruit(o, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: new THREE.Color(c).multiplyScalar(.45) }));
          B.add(DODE, '#4a4450', M(x, y + .15, z, .8, .3, .7));
          for (let i = 0; i < (o.k === 'deep' ? 6 : 4); i++) { const a = i * 1.3 + h % 4; F.add(CONE, c, M(x + Math.cos(a) * .2, y + .4 + (i % 2) * .1, z + Math.sin(a) * .2, .14, .5 + (i % 3) * .2, .14, a, Math.cos(a) * .4, Math.sin(a) * .4)); }
          LIGHT_SRC.push([x, y + .6, z, 0xa0d8ff, .9]); break;
        }
        case 'fungus': {
          const col = { button: '#e8dcc8', inkcap: '#4a4a58', chanterelle: '#e8a040', ghostcap: '#d8e0f0', glowcap: '#7ae8c8', emberfungus: '#e8602a' }[o.k];
          const lit = o.k === 'glowcap' || o.k === 'emberfungus', F = fruit(o, lit ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: new THREE.Color(col).multiplyScalar(.5) }) : null);
          B.add(ICO, '#4a3a2a', M(x, y + .02, z, .6, .05, .5));
          for (let i = 0; i < 5; i++) { const a = i * 1.5 + h % 5, r = .1 + (i % 2) * .16, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s2 = .7 + (i % 3) * .2;
            F.add(CYL12, '#e8e0d0', M(px, y + .08 * s2, pz, .05 * s2, .16 * s2, .05 * s2)).add(o.k === 'inkcap' ? CONE : CYL12, col, M(px, y + .19 * s2, pz, .2 * s2, (o.k === 'inkcap' ? .2 : .07) * s2, .2 * s2)); }
          if (lit) LIGHT_SRC.push([x, y + .3, z, o.k === 'glowcap' ? 0x7ae8c8 : 0xff7a30, .8]);
          break;
        }
        case 'shroombed': {
          B.box('#6b4423', x, y + .12, z, .9, .24, .8).box('#3a2a1a', x, y + .25, z, .8, .02, .7);
          for (let i = 0; i < 3; i++) B.add(CYL, '#7a5a3a', M(x, y + .3, z - .25 + i * .25, .1, .8, .1, 0, Math.PI / 2));
          const F = fruit(o, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), f => { const b = P && P.flags.beds && P.flags.beds[o.k]; return !!(b && Date.now() >= b.at); });
          for (let i = 0; i < 7; i++) F.add(CYL12, '#e8dcc8', M(x - .3 + (i % 4) * .2, y + .4, z - .25 + Math.floor(i / 4) * .4 + (i % 2) * .1, .12, .05, .12));
          break;
        }
        case 'telescope': {
          // a brass telescope on a wooden tripod, every piece joined: three legs from the ground up to one head, a
          // spreader holding the legs apart, a mount on the head, and the tube resting in it, tilted up at the sky
          const rod = (geo, col, ax, ay, az, bx, by, bz, d) => { const v = new V3(bx - ax, by - ay, bz - az), L = v.length();
            B.add(geo, col, new THREE.Matrix4().compose(new V3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), v.normalize()), new V3(d, L, d))); };
          const H = y + .92, feet = [0, 1, 2].map(i => { const a = i * 2.094 + .5; return [x + Math.cos(a) * .34, z + Math.sin(a) * .34]; });
          for (const [fx, fz] of feet) { rod(CYL, woodD, fx, y, fz, x, H, z, .07); B.add(CYL, '#3a3a44', M(fx, y + .02, fz, .1, .04, .1)); }
          // the spreader: three bars joining the legs a third of the way up
          const at = (f, t) => [f[0] + (x - f[0]) * t, f[1] + (z - f[1]) * t];
          for (let i = 0; i < 3; i++) { const p = at(feet[i], .4), q = at(feet[(i + 1) % 3], .4); rod(CYL, '#5a3a1e', p[0], y + H * 0 + (H - y) * .4, p[1], q[0], y + (H - y) * .4, q[1], .04); }
          // the head: a brass collar over the legs, a short post and a fork the tube pivots in
          B.add(CYL12, '#a8862a', M(x, H + .02, z, .2, .08, .2)).add(CYL12, '#c9a23a', M(x, H + .1, z, .07, .12, .07));
          for (const s of [-1, 1]) B.box('#a8862a', x + s * .1, H + .2, z, .03, .14, .08);
          B.box('#a8862a', x, H + .14, z, .23, .03, .08);
          // the tube: eyepiece end low at the back, the wide end up and away, pivoting between the fork's arms
          const P0 = new V3(x, H + .22, z), d = new V3(0, .55, -.84).normalize(), e = P0.clone().addScaledVector(d, -.36), f = P0.clone().addScaledVector(d, .52);
          rod(CYL12, '#c9a23a', e.x, e.y, e.z, f.x, f.y, f.z, .14);
          const g = f.clone().addScaledVector(d, .14); rod(CYL12, '#a8862a', f.x, f.y, f.z, g.x, g.y, g.z, .19);
          const g2 = g.clone().addScaledVector(d, .005); rod(CYL12, '#9fd0e8', g.x, g.y, g.z, g2.x, g2.y, g2.z, .15);
          for (const t of [-.12, .2]) { const c = P0.clone().addScaledVector(d, t), c2 = c.clone().addScaledVector(d, .04); rod(CYL12, '#8a6a20', c.x, c.y, c.z, c2.x, c2.y, c2.z, .16); }
          const k = e.clone().addScaledVector(d, -.12); rod(CYL12, '#3a3a44', k.x, k.y, k.z, e.x, e.y, e.z, .06);
          // a little finder scope riding on top, on two short posts
          const up = new V3(0, .84, .55), q0 = P0.clone().addScaledVector(d, -.05).addScaledVector(up, .11), q1 = q0.clone().addScaledVector(d, .3);
          rod(CYL, '#c9a23a', q0.x, q0.y, q0.z, q1.x, q1.y, q1.z, .045);
          for (const t of [.05, .25]) { const a1 = q0.clone().addScaledVector(d, t), a0 = a1.clone().addScaledVector(up, -.06); rod(CYL, '#8a6a20', a0.x, a0.y, a0.z, a1.x, a1.y, a1.z, .02); }
          break;
        }
        case 'stardesk':
          B.box('#2a3a6a', x, y + .55, z, .95, .06, .6); for (const [a, b] of [[-.4, -.24], [.4, -.24], [-.4, .24], [.4, .24]]) B.box(woodD, x + a, y + .26, z + b, .07, .52, .07);
          B.box('#e8d9a0', x - .1, y + .59, z, .5, .01, .4, .2).add(ICO, '#c9a23a', M(x + .3, y + .7, z - .1, .16, .16, .16)).add(CYL, '#c9a23a', M(x + .3, y + .62, z - .1, .03, .1, .03));
          break;
        case 'bandstand': {
          B.add(CYL12, '#e8e0d0', M(x, y + .15, z, 2.6, .3, 2.6)).add(CYL12, '#a8463a', M(x, y + .32, z, 2.5, .04, 2.5));
          for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.add(CYL12, '#f4efe0', M(x + Math.cos(a) * 1.15, y + 1.05, z + Math.sin(a) * 1.15, .08, 1.5, .08)); }
          B.add(CONE, '#3f7a5a', M(x, y + 2.15, z, 3, .8, 3)).add(CONE, '#2f6a4a', M(x, y + 2.18, z, 2.6, .7, 2.6)).add(ICO, '#e8b923', M(x, y + 2.62, z, .16, .16, .16));
          for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; B.box('#e8b923', x + Math.cos(a) * 1.2, y + 1.75, z + Math.sin(a) * 1.2, .5, .06, .04, -a + Math.PI / 2); }
          break;
        }
        case 'wardtable':
          B.box('#8b8a94', x, y + .45, z, .9, .1, .6).box('#7a7984', x, y + .2, z, .5, .4, .4).box('#b8a0e8', x, y + .505, z, .4, .005, .4).box('#e8e0c8', x - .25, y + .52, z + .1, .2, .02, .26, .3)
            .add(CYL12, '#f4f0e8', M(x + .3, y + .55, z - .15, .06, .12, .06)); addFlame(x + .3, y + .63, z - .15, .2); break;
        case 'wisp': {
          const col = { faint: '#d8e8ff', restless: '#b8d0ff', wailing: '#c8a0e8', grave: '#a0e8c8', dread: '#e8a0b8' }[o.k];
          fruit(o, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .75 })).add(ICO, col, M(x, y + .9, z, .32, .38, .32)).add(ICO, '#ffffff', M(x, y + .92, z, .16, .18, .16)).add(CONE, col, M(x, y + .6, z, .18, .4, .18, 0, Math.PI));
          LIGHT_SRC.push([x, y + 1, z, 0xc8b8ff, 1, 1]); break;
        }
        case 'tradepost':
          B.box('#8a5a2b', x, y + .45, z, .95, .9, .5).box('#a8733a', x, y + .92, z, 1, .06, .56).box('#6b4423', x, y + 1.4, z - .22, .06, 1, .06).box(o.k === 'larkford' ? '#8a6a9a' : '#a8733a', x, y + 1.75, z - .22, .9, .3, .04)
            .box('#e8d9a0', x - .2, y + .96, z + .05, .3, .02, .22, .2).add(CYL12, '#e8b923', M(x + .25, y + .97, z, .14, .04, .14)).box('#a8733a', x + .5, y + .2, z + .3, .3, .4, .3, .3);
          break;
        case 'slipway':
          B.box('#6b4423', x, y + .05, z, .5, .1, 1.6).box('#8a5a2b', x - .3, y + .2, z - .5, .08, .3, .08).box('#8a5a2b', x + .3, y + .2, z - .5, .08, .3, .08).box('#8a5a2b', x - .3, y + .2, z + .5, .08, .3, .08).box('#8a5a2b', x + .3, y + .2, z + .5, .08, .3, .08)
            .box('#7a4a26', x, y + .3, z, .1, .08, 1.5);
          for (let i = 0; i < 5; i++) { const b = -.6 + i * .3, w = .55 - Math.abs(i - 2) * .07; for (const s of [-1, 1]) B.box('#c9965a', x + s * w / 2, y + .48, z + b, .05, .36, .05, 0, 0, s * .45); }
          B.box('#c9965a', x - .25, y + .5, z, .04, .04, 1.3).box('#c9965a', x + .25, y + .5, z, .04, .04, 1.3);
          break;
        case 'digspot': {
          const k = o.k, F = fruit(o);
          if (k === 'midden') {
            B.add(ICO, '#5a3e26', M(x, y + .08, z, .8, .26, .7, h % 5)).add(ICO, '#6a4a30', M(x + .2, y + .12, z - .1, .4, .2, .36, h % 3));
            F.box('#c8a07a', x - .15, y + .2, z + .1, .12, .03, .1, .5).box('#e8dcc8', x + .1, y + .22, z + .15, .1, .03, .06, 1.2).box('#8a6a4a', x - .2, y + .18, z - .15, .08, .05, .08, .3);
          } else if (k === 'footings') {
            for (const [a, b, w, d] of [[-.3, 0, .14, .8], [0, -.3, .7, .14], [.3, .1, .14, .5]]) B.box('#8b8a94', x + a, y + .08, z + b, w, .16, d).box('#9a99a3', x + a, y + .17, z + b, w * .9, .03, d * .9);
            B.add(ICO, '#5a3e26', M(x + .1, y + .03, z + .2, .4, .08, .35));
            F.box('#b8603a', x + .05, y + .1, z + .1, .16, .04, .1, .4).add(DODE, '#7d7a80', M(x - .1, y + .08, z + .25, .08, .06, .08));
          } else if (k === 'barrow') {
            B.add(ICO, '#4c8a3a', M(x, y + .18, z - .05, 1, .5, .9, h % 4)).box('#8b8a94', x - .18, y + .2, z + .38, .08, .36, .08).box('#8b8a94', x + .18, y + .2, z + .38, .08, .36, .08).box('#9a99a3', x, y + .42, z + .38, .5, .08, .12)
              .box('#1a1418', x, y + .18, z + .41, .28, .3, .02);
            F.box('#b87a3d', x + .1, y + .04, z + .48, .12, .04, .06).add(ICO, '#c9c1a8', M(x - .1, y + .04, z + .5, .1, .05, .08));
          } else if (k === 'cache') {
            B.add(ICO, '#cbb27c', M(x, y + .06, z, .8, .2, .7, h % 5)).box('#4a3020', x + .05, y + .14, z, .5, .2, .34, .3, 0, .15).box('#c9a23a', x + .05, y + .25, z, .52, .03, .36, .3, 0, .15);
            F.add(ICO, '#e8b923', M(x - .2, y + .14, z + .2, .08, .06, .08)).add(ICO, '#e8b923', M(x - .1, y + .13, z + .26, .07, .05, .07));
          } else {
            // the sunken vault: steps cut down to a stone hatch, ringed with old carved stones
            B.box('#6f6e78', x, y + .02, z, .9, .04, .9).box('#3a3840', x, y + .03, z, .6, .02, .6).box('#8b8a94', x, y + .06, z - .15, .5, .06, .14).box('#7a7984', x, y + .04, z + .02, .5, .04, .14);
            for (const [a, b] of [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]) B.box('#9a99a3', x + a, y + .2, z + b, .14, .4, .14).box('#7fd8ea', x + a, y + .3, z + b + (b > 0 ? .071 : -.071), .06, .1, .005);
            F.add(ICO, '#7fd8ea', M(x, y + .1, z + .15, .1, .08, .1));
            C.add(ICO, '#a8ecf6', M(x + .2, y + .07, z + .2, .06, .05, .06));
          }
          break;
        }
        case 'findbench':
          B.box('#8a5a2b', x, y + .4, z, .9, .06, .55).box('#6b4423', x - .38, y + .2, z - .2, .06, .4, .06).box('#6b4423', x + .38, y + .2, z - .2, .06, .4, .06).box('#6b4423', x - .38, y + .2, z + .2, .06, .4, .06).box('#6b4423', x + .38, y + .2, z + .2, .06, .4, .06)
            .add(CYL12, '#c9c1a8', M(x - .2, y + .47, z, .24, .08, .24)).add(CYL12, '#6aa5e2', M(x - .2, y + .5, z, .2, .02, .2)).box('#c8a07a', x + .1, y + .46, z - .1, .1, .04, .08).box('#8b8a94', x + .25, y + .46, z + .05, .12, .05, .1, .5)
            .box('#d8c078', x + .05, y + .45, z + .15, .2, .02, .04, .3).box('#6b4423', x + .05, y + .45, z + .15, .07, .03, .05, .3);
          break;
        case 'sieve':
          for (const a of [-.3, .3]) B.box('#6b4423', x + a, y + .25, z, .05, .5, .05, 0, 0, a > 0 ? -.2 : .2);
          B.box('#8a5a2b', x, y + .45, z, .7, .05, .5).box('#b8b0a0', x, y + .47, z, .6, .01, .42).add(ICO, '#5a3e26', M(x, y + .05, z, .5, .1, .4));
          break;
        case 'dugsoil':
          B.add(ICO, '#5a3e26', M(x, y + .14, z, .9, .4, .8, h % 5)).add(ICO, '#6a4a30', M(x + .15, y + .24, z + .05, .5, .24, .44, h % 3)).box('#7d5230', x - .2, y + .3, z + .1, .04, .6, .04, 0, .3, .3);
          break;
        case 'vat': {
          // a broad oak vat bound with iron, its brew shown in the colour of whatever is working inside
          B.add(CYL12, '#8a5a2b', M(x, y + .36, z, .86, .72, .86)).add(CYL12, '#4a4a55', M(x, y + .12, z, .88, .05, .88)).add(CYL12, '#4a4a55', M(x, y + .6, z, .88, .05, .88)).add(CYL12, '#6b4423', M(x, y + .73, z, .9, .04, .9))
            .box('#4a4a55', x + .44, y + .22, z, .06, .06, .06).box('#c9b98a', x + .42, y + .9, z - .2, .04, .4, .04, 0, 0, .4);
          const liq = new THREE.MeshLambertMaterial({ color: 0xd8a040 });
          fruit(o, liq, f => { const v = P && P.flags.vats && P.flags.vats[o.k], B2 = v && BREW[v.id]; if (B2 && f.col !== B2.col) { f.col = B2.col; f.mat.color.set(B2.col); } return !!B2; }).add(CYL12, '#ffffff', M(x, y + .68, z, .78, .02, .78));
          break;
        }
        // a hop yard: each plant on its own earth hill with a tall pole, a wire along the top of the row (joined to the next
        // plant's), twine strings in a V that the bines climb, leaves trailing off the wire, and pale papery cones hanging in clusters
        case 'hopvine': {
          const TOP = 2.55, isHop = (dx, dz) => (World.obj(x + dx, z + dz) || {}).t === 'hopvine';
          const along = isHop(1, 0) || isHop(-1, 0) || !(isHop(0, 1) || isHop(0, -1)), ax = along ? 1 : 0, az = along ? 0 : 1;
          const at = (u, w) => [x + ax * u + az * w, z + az * u + ax * w]; // u along the row, w across it
          const LEAF = ['#3c7430', '#4a8a36', '#2f6428', '#5a9a40'];
          B.add(ICO, '#6a4a30', M(x, y + .03, z, .62, .12, .5, h % 4)).add(ICO, '#7a5838', M(x + .08, y + .08, z - .04, .32, .08, .28, h % 3));
          B.add(CYL, '#7a5432', M(x, y + TOP / 2, z, .07, TOP + .1, .07)).add(CONE, '#6b4423', M(x, y + TOP + .1, z, .09, .12, .09));
          { const [wx, wz] = at(0, 0); B.box('#4a4a55', wx, y + TOP, wz, ax ? 1.02 : .015, .015, az ? 1.02 : .015); }
          // the row's ends: a guy line down to a peg in the ground, so the wire stays taut
          for (const sd of [-1, 1]) if (!isHop(ax * sd, az * sd)) {
            const [gx, gz] = at(sd * .95, 0), ang = Math.atan2(.45, TOP), len = Math.hypot(.45, TOP), [mx, mz] = at(sd * .72, 0);
            B.box('#c9b98a', mx, y + TOP / 2, mz, .015, len, .015, 0, az ? -sd * ang : 0, ax ? sd * ang : 0).box('#6b4423', gx, y + .08, gz, .06, .16, .06);
          }
          const F = fruit(o);
          for (const sd of [-1, 1]) {
            // a string from the foot of the hill up to the wire, and a bine winding up it
            const bu = sd * .1, tu = sd * .42, lean = Math.atan2(tu - bu, TOP), len = Math.hypot(tu - bu, TOP), [mx, mz] = at((bu + tu) / 2, 0);
            B.box('#d8cca0', mx, y + TOP / 2 + .05, mz, .012, len, .012, 0, az ? lean : 0, ax ? -lean : 0);
            for (let i = 0; i < 8; i++) {
              const t = (i + .5) / 8, u = bu + (tu - bu) * t, a = i * 2.1 + sd + h % 5, r = .1 + .04 * Math.sin(i), [lx, lz] = at(u + Math.cos(a) * r * .4, Math.sin(a) * r);
              B.add(ICO, LEAF[(i + (sd > 0 ? 1 : 0)) % 4], M(lx, y + .2 + t * (TOP - .25), lz, .2 - t * .05, .16 - t * .04, .2 - t * .05, a, .3));
              if (i > 1 && i % 2 === (sd > 0 ? 0 : 1)) {
                // a cluster of cones hanging a little out from the bine
                const [cx, cz] = at(u + Math.cos(a) * .2, Math.sin(a) * .2), cy = y + .2 + t * (TOP - .25) - .08;
                F.add(CONE, '#bcdc70', M(cx, cy, cz, .12, .2, .12, a, Math.PI)).add(CONE, '#d0ea90', M(cx, cy + .07, cz, .09, .1, .09, a + 1, Math.PI));
                const [c2x, c2z] = at(u + Math.cos(a + 1.2) * .2, Math.sin(a + 1.2) * .2);
                F.add(CONE, '#a8d060', M(c2x, cy - .12, c2z, .1, .17, .1, a + 2, Math.PI));
              }
            }
          }
          // the bines reach the wire and trail along it, hanging down in loose tresses heavy with cones
          for (let i = 0; i < 4; i++) {
            const u = -.4 + i * .27, [lx, lz] = at(u, (i % 2 ? .06 : -.06)), dr = .25 + ((h >> i) % 3) * .12;
            B.add(ICO, LEAF[i % 4], M(lx, y + TOP - .05, lz, .3, .2, .26, i + h % 3)).add(ICO, LEAF[(i + 2) % 4], M(lx, y + TOP - .1 - dr / 2, lz, .13, dr, .13, i));
            const [cx, cz] = at(u + .05, i % 2 ? .12 : -.12);
            F.add(CONE, '#c0de78', M(cx, y + TOP - .15 - dr, cz, .12, .2, .12, i, Math.PI)).add(CONE, '#acd264', M(cx - .05 * az, y + TOP - .3 - dr * .6, cz - .05 * ax, .1, .17, .1, i + 1, Math.PI));
          }
          break;
        }
        case 'nestbox':
          B.box('#8a5a2b', x, y + .2, z, .7, .4, .55).box('#6b4423', x, y + .41, z, .74, .03, .59).box('#d8c078', x, y + .44, z, .6, .04, .45).add(CYL, '#4a4a55', M(x + .3, y + .7, z - .2, .04, .6, .04)).box('#4a4a55', x + .2, y + 1, z - .2, .24, .03, .03);
          L.add(ICO, '#ffc870', M(x + .1, y + .93, z - .2, .1, .12, .1));
          fruit(o, null, () => !!P && !!P.flags.hatch).add(ICO, '#e8dcc0', M(x - .08, y + .52, z, .14, .18, .14)).add(ICO, '#d8ccb0', M(x + .1, y + .5, z + .06, .12, .15, .12));
          break;
        case 'kennel':
          B.box('#8a5a2b', x, y + .3, z, .8, .6, .7).box('#1a1418', x, y + .22, z + .351, .3, .36, .01).add(CYL12, '#1a1418', M(x, y + .4, z + .352, .3, .01, .3, 0, Math.PI / 2))
            .box('#8a3a2a', x - .22, y + .74, z, .52, .05, .8, 0, 0, .7).box('#8a3a2a', x + .22, y + .74, z, .52, .05, .8, 0, 0, -.7).box('#d8c078', x, y + .04, z + .5, .5, .05, .3).box('#e8e4d8', x, y + .5, z + .38, .3, .08, .01);
          break;
        case 'basket':
          B.add(CYL12, '#a8834a', M(x, y + .14, z, .5, .28, .5)).add(CYL12, '#8a6a3a', M(x, y + .28, z, .54, .03, .54)).box('#8a6a3a', x, y + .42, z, .04, .03, .5, 0, 0, 0)
            .box('#8a6a3a', x, y + .35, z - .24, .04, .16, .03).box('#8a6a3a', x, y + .35, z + .24, .04, .16, .03)
            .box('#5a2a6a', x - .1, y + .3, z, .08, .06, .08).add(ICO, '#d8a030', M(x + .1, y + .31, z + .05, .1, .1, .1)).box('#4c9a3a', x, y + .32, z - .1, .14, .04, .06); break;
        // a wicker basket heaped with picked hops, at the end of the hop rows
        case 'hopbasket':
          B.add(CYL12, '#a8834a', M(x, y + .16, z, .56, .32, .56)).add(CYL12, '#8a6a3a', M(x, y + .32, z, .6, .03, .6));
          for (let i = 0; i < 9; i++) { const a = i * 2.4 + h % 4, r = i ? .14 + (i % 2) * .06 : 0; B.add(CONE, ['#b8d878', '#c8e490', '#a8cc68'][i % 3], M(x + Math.cos(a) * r, y + .36 + (i ? 0 : .06), z + Math.sin(a) * r, .1, .14, .1, a, Math.PI / 2 + (i % 3) * .5)); }
          B.add(ICO, '#3c7430', M(x + .2, y + .38, z - .1, .16, .06, .12, 1)); break;
        case 'hunterhut':
          B.box(woodD, x - .45, y + .5, z + .4, .07, 1, .07).box(woodD, x + .45, y + .5, z + .4, .07, 1, .07).box(woodD, x, y + 1, z + .4, 1.1, .07, .07)
            .box('#8a6a40', x, y + .55, z - .05, 1.1, .06, 1.1, 0, -.85).box('#a8834a', x + .2, y + .6, z - .02, .3, .3, .02, 0, -.85).box('#e9e4da', x - .2, y + .45, z + .2, .26, .2, .02, 0, -.85)
            .box('#5a4024', x, y + .03, z, .9, .04, .6).add(CYL, woodD, M(x + .3, y + .06, z + .55, .08, .5, .08, 0, Math.PI / 2, .3)); break;
        case 'trap':
          B.add(CYL12, '#5e5e6b', M(x, y + .03, z, .34, .04, .34)).box('#7d7a80', x, y + .08, z - .1, .34, .06, .03, 0, .5).box('#7d7a80', x, y + .08, z + .1, .34, .06, .03, 0, -.5).box('#5a3a1e', x + .3, y + .02, z, .3, .02, .02, .4); break;
        case 'rockpile':
          for (let i = 0; i < 5; i++) { const a = i * 1.4 + h % 6; B.add(DODE, ['#7d7873', '#8b8680', '#6f6a66'][i % 3], M(x + Math.cos(a) * .25 * (i ? 1 : 0), y + .1 + (i ? 0 : .12), z + Math.sin(a) * .25 * (i ? 1 : 0), .3 + (i ? 0 : .1), .22 + (i ? 0 : .08), .28, a)); }
          break;
        case 'wagon': {
          B.box('#8a5a2b', x, y + .45, z, 1.1, .3, .7).box('#6b4423', x, y + .31, z, 1.12, .04, .72);
          for (const a of [-.38, .38]) for (const b of [-.4, .4]) B.add(CYL12, '#5a3a1e', M(x + a, y + .25, z + b, .46, .06, .46, 0, Math.PI / 2)).add(CYL, iron, M(x + a, y + .25, z + b * 1.1, .1, .04, .1, 0, Math.PI / 2));
          B.add(CYL12, '#e4dccb', M(x, y + .62, z, .72, 1.06, .72, 0, 0, Math.PI / 2)).box('#c9b98a', x - .53, y + .7, z, .02, .32, .6).box(woodD, x + .8, y + .4, z - .14, .5, .04, .04, 0, 0, .3).box(woodD, x + .8, y + .4, z + .14, .5, .04, .04, 0, 0, .3); break;
        }
        // ---- detail pass props ----
        case 'planter': {
          B.add(CYL12, '#7d5230', M(x, y + .17, z, .62, .34, .62)).add(CYL12, iron, M(x, y + .08, z, .64, .04, .64)).add(CYL12, iron, M(x, y + .28, z, .64, .04, .64)).add(CYL12, '#4a3524', M(x, y + .34, z, .54, .02, .54));
          for (let i = 0; i < 7; i++) { const a = i * 2.4 + h % 5, r = i ? .16 : 0, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r;
            B.add(ICO, i % 2 ? '#3f7a30' : '#4f8f3a', M(fx, y + .42, fz, .18, .14, .18, a)).box(BFC[(h + i) % 5], fx, y + .5 + (i % 3) * .03, fz, .08, .06, .08, a); }
          break;
        }
        case 'sacks':
          for (const [a, b, c, r] of [[-.17, -.08, '#d8c89a', .2], [.17, -.05, '#cdbb88', -.15], [0, .18, '#e2d4a8', .5]]) {
            B.add(ICO, c, M(x + a, y + .2, z + b, .34, .4, .3, r)).box(Art.shade(c, -.25), x + a, y + .41, z + b, .1, .06, .1, r).box(c, x + a, y + .45, z + b, .07, .06, .07, r);
          }
          B.add(ICO, '#d8c89a', M(x + .05, y + .5, z - .02, .32, .22, .36, .9)).box('#8a6a3a', x + .05, y + .47, z - .2, .05, .05, .06); break;
        case 'bucket':
          B.add(CYL12, '#8a5a2b', M(x, y + .13, z, .3, .26, .3)).add(CYL12, iron, M(x, y + .06, z, .31, .03, .31)).add(CYL12, iron, M(x, y + .21, z, .31, .03, .31)).add(CYL12, '#3b78c2', M(x, y + .25, z, .25, .01, .25))
            .box(iron, x, y + .34, z, .3, .02, .02, 0, 0, 0).box(iron, x - .15, y + .3, z, .02, .08, .02).box(iron, x + .15, y + .3, z, .02, .08, .02); break;
        case 'chopblock':
          B.add(CYL12, '#7d5230', M(x, y + .2, z, .62, .4, .62)).add(CYL12, '#d6b27a', M(x, y + .405, z, .54, .01, .54)).add(CYL12, '#b8945e', M(x, y + .41, z, .3, .01, .3))
            .box('#8a5a2b', x + .14, y + .62, z + .05, .05, .5, .05, 0, -.5, .35).box('#9a9aa5', x + .02, y + .44, z - .02, .2, .14, .03, 0, 0, .35).box('#c9cdd6', x - .08, y + .42, z - .02, .04, .14, .035, 0, 0, .35);
          for (let i = 0; i < 6; i++) { const a = i * 1.1 + h % 4; B.box(i % 2 ? '#d6b27a' : '#c9a26b', x + Math.cos(a) * .4, y + .02, z + Math.sin(a) * .4, .1, .02, .05, a); }
          B.add(CYL12, '#8a5a2b', M(x + .35, y + .1, z + .32, .3, .2, .3)).add(CYL12, '#d6b27a', M(x + .35, y + .205, z + .32, .26, .01, .26)); break;
        case 'sawhorse':
          for (const a of [-.3, .3]) B.box(woodD, x + a, y + .25, z - .1, .05, .52, .05, 0, .3).box(woodD, x + a, y + .25, z + .1, .05, .52, .05, 0, -.3);
          B.box('#8a5a2b', x, y + .48, z, .8, .06, .08).add(CYL, '#8a5a2b', M(x, y + .6, z, .2, .9, .2, 0, 0, Math.PI / 2)).add(CYL, '#d6b27a', M(x + .451, y + .6, z, .16, .01, .16, 0, 0, Math.PI / 2))
            .box('#9a9aa5', x + .12, y + .64, z + .06, .34, .1, .01, 0, 0, -.6).box('#8a5a2b', x - .05, y + .74, z + .06, .1, .06, .03, 0, 0, -.6); break;
        case 'orepile': {
          // a heap of dug ore in a low wooden bin: loose nuggets, no grey stone (so it is never taken for a rock to mine)
          const ORE = { copper: '#c87a3d', tin: '#c9c9cf', iron: '#a8603c', coal: '#2a2628' }, oc = ORE[o.k] || '#a8603c';
          B.box('#7a5230', x, y + .04, z, .86, .08, .86).box('#8a5a2b', x, y + .13, z - .41, .86, .18, .05).box('#8a5a2b', x, y + .13, z + .41, .86, .18, .05).box('#6b4423', x - .41, y + .13, z, .05, .18, .86).box('#6b4423', x + .41, y + .13, z, .05, .18, .86);
          // a solid heap filling the bin, with lumps lying on its surface (each sits where the heap is at that spot)
          B.add(DODE, Art.shade(oc, -.08), M(x, y + .1, z, .76, .36, .76, h % 6));
          for (let i = 0; i < 18; i++) { const a = i * 2.4 + h % 5, rr = .33 * Math.sqrt(((i * 7 + h) % 18 + .5) / 18), top = .1 + .17 * Math.sqrt(Math.max(0, 1 - (rr / .38) ** 2)), sh = i % 3 ? oc : Art.shade(oc, i % 2 ? .12 : -.12);
            B.add(DODE, sh, M(x + Math.cos(a) * rr, y + top + .01, z + Math.sin(a) * rr, .13, .1, .13, a)); }
          break;
        }
        case 'picks':
          B.box('#a8733a', x, y + .25, z - .1, .5, .5, .44).box('#7d5230', x, y + .25, z + .121, .52, .08, .01).box('#7d5230', x, y + .501, z - .1, .52, .01, .08);
          for (const [a, r] of [[-.12, .25], [.14, -.2]]) B.box('#8a5a2b', x + a, y + .38, z + .2, .05, .72, .05, 0, .3, r).box('#7d7a80', x + a - r * .7, y + .72, z + .3, .38, .06, .06, 0, .3, r);
          B.add(CYL12, '#8a5a2b', M(x + .28, y + .55, z - .2, .1, .1, .1)); break;
        case 'waylantern': {
          // a lantern post out on the roads (the iron street lamps are the towns'): a rough timber post sunk in a heap of
          // field stones, an arm out over the way with a brace under it, and a lantern hanging from an iron hook at its
          // end, lit after dark. The arm reaches towards the path beside it (o.dir). (As in the PC game.)
          const d = o.dir || [0, 1], a = Math.atan2(-d[0], -d[1]), Tn = turned(B, x, y, z, a), post = '#5e4028', arm = '#6b4a2c', I2 = '#3a3a44';
          for (let i = 0; i < 5; i++) { const sa = i * Math.PI * 2 / 5 + (o.x * 7 + o.y) % 7; B.add(DODE, ['#8a8780', '#98958f', '#7f7c76'][i % 3], M(x + Math.cos(sa) * .11, y + .03, z + Math.sin(sa) * .11, .13, .09, .12, sa)); }
          Tn.box(post, 0, .85, 0, .11, 1.8, .11).box(arm, 0, 1.68, -.24, .07, .08, .52).box(post, 0, 1.79, 0, .14, .03, .14);
          { // the brace, from the post up under the arm
            const b0 = new V3(0, 1.36, -.05), b1 = new V3(0, 1.645, -.33), bd = b1.clone().sub(b0), mid = b0.clone().add(b1).multiplyScalar(.5).applyAxisAngle(new V3(0, 1, 0), a);
            const m = new THREE.Matrix4().makeTranslation(x + mid.x, y + mid.y, z + mid.z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(Math.atan2(-bd.y, bd.z) + Math.PI)).multiply(new THREE.Matrix4().makeScale(.05, .05, bd.length() + .03));
            B.add(BOX, arm, m); }
          Tn.box(iron, 0, 1.6, -.44, .015, .1, .015).box(iron, 0, 1.54, -.44, .14, .02, .14).box(iron, 0, 1.33, -.44, .14, .02, .14);
          for (const [qa, qb] of [[-.06, -.06], [.06, -.06], [-.06, .06], [.06, .06]]) Tn.box(iron, qa, 1.435, -.44 + qb, .015, .2, .015);
          Tn.add(CONE, I2, 0, 1.6, -.44, .17, .07, .17, Math.PI / 4);
          const cx = x - .44 * Math.sin(a), cz = z - .44 * Math.cos(a);
          L.box('#ffe2a0', cx, y + 1.435, cz, .11, .19, .11);
          LIGHT_SRC.push([cx, y + 1.21, cz, 0xffc070, 2, 1]); break; // (just under the lantern: the post, arm and lantern cast shadows, the cage's bars none)
        }
        case 'minelamp':
          B.box(woodD, x, y + .7, z, .1, 1.4, .1).box(woodD, x + .2, y + 1.34, z, .44, .07, .07).box(iron, x + .38, y + 1.24, z, .02, .14, .02)
            .box(iron, x + .38, y + 1.04, z, .16, .03, .16).box(iron, x + .38, y + 1.2, z, .17, .03, .17);
          L.box('#ffcf80', x + .38, y + 1.11, z, .12, .14, .12); LIGHT_SRC.push([x + .38, y + 1.1, z, 0xffb060, 1.8, 1]); break;
        case 'quench':
          B.box(stone, x, y + .2, z, .86, .4, .5).box('#6f6e78', x, y + .41, z, .9, .04, .54).box('#2e5a8a', x, y + .39, z, .74, .02, .36)
            .box(iron, x + .3, y + .46, z, .04, .03, .4, .3).box(iron, x + .22, y + .46, z, .04, .03, .38, -.25); break;
        case 'fishcrate':
          B.box('#a8733a', x, y + .16, z, .64, .32, .46).box('#7d5230', x, y + .16, z + .231, .66, .06, .01).box('#7d5230', x, y + .16, z - .231, .66, .06, .01).box('#e8f0f4', x, y + .3, z, .58, .02, .4);
          for (let i = 0; i < 4; i++) { const fx = x - .18 + i * .12, fz = z + (i % 2 - .5) * .14, r = (i % 2 - .5) * .5;
            B.box(['#9fb4c4', '#b8c8d4', '#8aa0b0', '#c8a0a0'][i], fx, y + .35, fz, .08, .06, .26, r).box('#7d8f9c', fx + Math.sin(r) * .15, y + .35, fz + Math.cos(r) * .15, .1, .03, .06, r); }
          break;
        case 'lobsterpot':
          B.box('#7d5230', x, y + .03, z, .62, .06, .44);
          for (let i = 0; i < 5; i++) { const a = Math.PI * (i / 4); B.box('#a8834a', x + Math.cos(a) * .28, y + .03 + Math.sin(a) * .28, z, .04, .04, .44, 0, 0, a + Math.PI / 2); }
          B.box('#a8834a', x, y + .31, z, .04, .03, .46).box('#c9b98a', x, y + .17, z - .2, .5, .3, .01).box('#c9b98a', x, y + .17, z + .2, .5, .3, .01)
            .add(CYL12, '#c9b98a', M(x + .45, y + .05, z + .2, .3, .08, .3)); break;
        case 'candles':
          for (let i = 0; i < 3; i++) { const cx = x - .12 + i * .12, ch = .12 + (i % 2) * .06; B.add(CYL, '#f1ede4', M(cx, y + ch / 2, z + .1, .06, ch, .06)); L.box('#ffd890', cx, y + ch + .03, z + .1, .03, .05, .03); }
          B.add(ICO, '#e8e4d0', M(x, y + .02, z + .1, .4, .03, .2)); LIGHT_SRC.push([x, y + .4, z, 0xffb060, .9, 1]); break;
        case 'fish': {
          const ring = new THREE.Mesh(new THREE.RingGeometry(.18, .24, 16), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: .7, side: THREE.DoubleSide }));
          ring.rotation.x = -Math.PI / 2; ring.position.set(x, -.12, z); scene.add(ring);
          // and a sign of what is there: little bubbles (net), a fish leaping now and then (lure), a red and white float
          // over the pots (cage), a big fin circling (harpoon)
          const F = new THREE.Group(), mk = (g, c, sx, sy, sz) => { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, flatShading: true })); m.scale.set(sx, sy, sz); F.add(m); return m; };
          const parts = [];
          if (o.k === 'net') for (let i = 0; i < 5; i++) parts.push(mk(ICO, 0xe8f6ff, .07, .07, .07));
          else if (o.k === 'rod') parts.push(mk(BOX, 0xd8c0a0, .07, .07, .22));
          else if (o.k === 'cage') { parts.push(mk(CYL, 0xd83a2a, .14, .12, .14), mk(CYL, 0xf4f0e8, .14, .08, .14), mk(BOX, 0x5a4a3a, .02, .2, .02)); }
          else parts.push(mk(CONE, 0x5a6a78, .06, .3, .22));
          scene.add(F); anim.spots.push({ ring, seed: h % 100, o, F, parts });
          break;
        }
      }
    }
    // strings of little flags between the market stalls' poles, sagging a little in the middle
    for (const [x0, z0, x1, z1] of World.bunting || []) {
      const y0 = heightAt(x0, z0) + 2.1, y1 = heightAt(x1, z1) + 2.1, len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.round(len / .42);
      const at = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * .45, z0 + (z1 - z0) * u];
      for (let i = 0; i < n; i++) { const [ax, ay, az] = at(i / n), [bx, by, bz] = at((i + 1) / n), l = Math.hypot(bx - ax, by - ay, bz - az);
        B.box('#e8e4d8', (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, l, .015, .015, ry, 0, Math.atan2(by - ay, Math.hypot(bx - ax, bz - az)) * (Math.abs(ry) > 1.5 ? 0 : 1));
        if (i) { const c = ['#c8382e', '#e8b923', '#3f6aa8', '#3f8a35', '#f1ede4', '#a84a9a'][(i + x0) % 6]; B.box(c, ax, ay - .09, az, .15, .14, .012, ry).box(c, ax, ay - .19, az, .07, .07, .012, ry); } }
    }
    // a lantern on a bracket beside every front door, lit after dark
    for (const b of World.buildings) {
      if (!b.out) continue; const [ox, oz] = b.out, cov = !!b.porch || !b.level, out = cov ? .45 : .58, sx = oz ? -.72 : 0, sz = ox ? -.72 : 0, lx = b.dx + ox * out + sx, lz = b.dy + oz * out + sz;
      let ly = heightAt(b.dx + ox, b.dy + oz) + DOOR_H + .3;
      // under a lean-to or a porch roof the lantern sits lower, about head height, with its cap clear of the boards
      const base = b.level || 0;
      if (b.porch) { const q = b.porch, dep = (oz ? q.h : q.w) + .22; ly = Math.min(ly, base + WALL_H - .1 - (WALL_H - 1.15) * ((out + .2) / dep) - .33); }
      else if (!b.level) ly = Math.min(ly, base + WALL_H - .1 - Math.sin(.3) * (out + .1) - .33);
      B.box(iron, lx - ox * .1, ly + .22, lz - oz * .1, ox ? .22 : .03, .03, oz ? .22 : .03).box(iron, lx, ly + .14, lz, .02, .12, .02).box(iron, lx, ly + .07, lz, .17, .03, .17).box(iron, lx, ly - .1, lz, .15, .03, .15).add(CONE, iron, M(lx, ly + .12, lz, .16, .08, .16));
      L.box('#ffd890', lx, ly - .02, lz, .11, .14, .11); LIGHT_SRC.push([lx + ox * .3, ly, lz + oz * .3, 0xffc070, 1.5, 1]);
    }
    // fresh water (a pond or the creek, not the sea): grass close by and no beach sand anywhere near
    // the tiles the ground details and docks are looked for on: the whole island, or on the world only round the harbour
    // (the world is plain ground for now, with nothing else built on it)
    const SB = WORLD ? [World.PIER[0] - 20, World.PIER[1] - 20, World.PIER[0] + 20, World.PIER[1] + 20] : [0, 0, World.LW, World.H];
    const pondAt = (x, z) => { let g = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const t = World.get(x + a, z + b); if (t === T.SAND) return false; if (GRASSY(t) && Math.abs(a) < 3 && Math.abs(b) < 3) g++; } return g > 0; };
    // small ground details: grass tufts, mushrooms in the woods, reeds and lilies on the lake
    for (let z = SB[1]; z < SB[3]; z++) for (let x = SB[0]; x < SB[2]; x++) {
      const t = World.get(x, z), h = hash(x, z), q = h % 61, y = heightAt(x, z);
      if (World.obj(x, z)) continue;
      if (GRASSY(t) && q < 3) for (let i = 0; i < 4; i++) { const a = i * 1.6 + h % 5; B.add(CONE, ['#3d7530', '#5fa046', '#6bb04f'][i % 3], M(x + Math.cos(a) * .12 + (q - 1) * .15, y + .1, z + Math.sin(a) * .12, .07, .2 + (i % 2) * .08, .07, 0, Math.cos(a) * .2, Math.sin(a) * .2)); }
      else if (t === T.GRASS && q === 4 && grassKind(x, z) === 'forest') { B.add(CYL, '#ece4d4', M(x + .2, y + .06, z - .1, .06, .12, .06)).add(CONE, '#c8382e', M(x + .2, y + .15, z - .1, .18, .1, .18)); }
      else if (t === T.WATER && x < 98) {
        const d = depth(x, z), lake = x > 38 && x < 78 && z > 66 && z < 90;
        const bank = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => GRASSY(World.get(x + a, z + b)));
        // reeds in stands, not dotted singly: a stand takes in a few neighbouring bank tiles (a coarse hash picks them) and is
        // deep and bushy, thick at the bank and thinning out into the water, with a few brown cattail heads
        const stand = hash(x >> 1, z >> 1) % (lake ? 4 : 3) === 0;
        if (d === 1 && (lake || bank) && stand) {
          let bx = 0, bz = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (World.get(x + a, z + b) !== T.WATER) { bx += a; bz += b; }
          for (let i = 0; i < 12; i++) { const r = ((h >> (i % 9)) % 7) / 7, u = ((h >> (i + 3)) % 9) / 9 - .5, out = .45 - r * .7, px = x + bx * out + (bz ? u : 0) * .9 + (bx ? 0 : 0), pz = z + bz * out + (bx ? u : 0) * .9, hh = .5 + (1 - r) * .35 + (i % 3) * .08, lean = u * .25;
            B.box(['#6f8a3a', '#8fa64a', '#556c2c'][i % 3], px, -.12 + hh / 2, pz, .05, hh, .05, 0, lean, -lean);
            if (i % 3 === 0) B.box('#5a3a22', px - Math.sin(-lean) * 0, -.12 + hh - .06, pz, .065, .15, .065, 0, lean, -lean); }
        }
        // lily pads in clusters of mixed sizes near the edges, never out in open water; now and then a pink flower
        else if (d <= 2 && !stand && hash(x >> 1, (z + 1) >> 1) % 5 === 1 && (lake || pondAt(x, z))) {
          for (let i = 0; i < 2 + h % 3; i++) { const a = i * 2.4 + h % 7, r = .1 + (i % 2) * .22, s2 = .2 + ((h >> i) % 4) * .08;
            B.add(CYL12, i % 2 ? '#3f7a35' : '#4c8a3e', M(x + Math.cos(a) * r, -.125, z + Math.sin(a) * r, s2, .012, s2)); }
          if (h % 4 === 1) B.add(ICO, '#f2b8d0', M(x + .05, -.1, z - .05, .09, .06, .09)).add(ICO, '#fff0c0', M(x + .05, -.075, z - .05, .035, .03, .035));
        }
        // grey pebbles scattered down the bank into the shallows
        else if (d === 1 && bank && h % 3 === 0) for (let i = 0; i < 3; i++) { const a = i * 2.1 + h % 5, r = .15 + i * .1;
          B.add(DODE, ['#8a8680', '#a09a92', '#77736e'][i], M(x + Math.cos(a) * r, -.13, z + Math.sin(a) * r, .1 + (i % 2) * .05, .06, .09, a)); }
      }
    }
    // the dock: plank decking on posts, with a bollard and a coil of rope
    for (let z = SB[1]; z < SB[3]; z++) for (let x = SB[0]; x < SB[2]; x++) {
      if (World.get(x, z) !== T.BRIDGE) continue;
      // which way the bridge runs: planks lie across it, railings run along its sides
      const onto = (a, b) => { const q = World.get(a, b); return q === T.BRIDGE || q === T.PATH || q === T.COBBLE; }, ew = onto(x - 1, z) && onto(x + 1, z) || !(onto(x, z - 1) && onto(x, z + 1));
      for (let i = 0; i < 3; i++) ew ? B.box(['#9b6b3c', '#8f6238', '#a87a46'][(x * 3 + i + z) % 3], x - .33 + i * .33, -.02, z, .31, .1, 1.02) : B.box(['#9b6b3c', '#8f6238', '#a87a46'][(z * 3 + i + x) % 3], x, -.02, z - .33 + i * .33, 1.02, .1, .31);
      // pilings under the edges (dark and weedy where the water washes them), braced across each bay under the deck
      const wetT = (a, b) => World.get(a, b) === T.WATER;
      if (ew) for (const d of [-1, 1]) { if (wetT(x, z + d) && x % 2 === 0) B.add(CYL, '#5a3a1e', M(x, -.3, z + d * .5, .16, .8, .16)).add(CYL, '#3a4a2a', M(x, -.18, z + d * .5, .175, .12, .175)).add(CYL, '#4a2e18', M(x, .1, z + d * .5, .18, .02, .18));
        if (wetT(x, z + d) && x % 2 === 1) B.box('#4a3020', x, -.22, z + d * .5, 1.1, .06, .05, 0, 0, d * .35); }
      else for (const d of [-1, 1]) { if (wetT(x + d, z) && z % 2 === 0) B.add(CYL, '#5a3a1e', M(x + d * .5, -.3, z, .16, .8, .16)).add(CYL, '#3a4a2a', M(x + d * .5, -.18, z, .175, .12, .175)).add(CYL, '#4a2e18', M(x + d * .5, .1, z, .18, .02, .18));
        if (wetT(x + d, z) && z % 2 === 1) B.box('#4a3020', x + d * .5, -.22, z, .05, .06, 1.1, 0, d * .35, 0); }
      // a pier (it ends out in open water): mooring posts up through the deck along its sides, coils of rope, and at its
      // far end a ladder down into the water and a lantern on a post, lit at night
      { const wa = (a, b) => World.get(a, b) === T.WATER;
        const pier = x >= 98 || depth(x + (ew ? 0 : 1), z + (ew ? 1 : 0)) >= 2;
        // the far end of a pier: open water straight on along its run, deck or land behind
        const endA = ew ? (wa(x + 1, z) && !wa(x - 1, z) ? -1 : wa(x - 1, z) && !wa(x + 1, z) ? 1 : 0) : 0, endB = ew ? 0 : (wa(x, z + 1) && !wa(x, z - 1) ? -1 : wa(x, z - 1) && !wa(x, z + 1) ? 1 : 0);
        // (a lantern only on the end tile at the pier's edge; a wide pier's other end tiles just get the ladder's company)
        const edge = ew ? wa(x, z - 1) || wa(x, z + 1) : wa(x - 1, z) || wa(x + 1, z), alongEdge = ew ? (wa(x, z - 1) ? -1 : 1) : (wa(x - 1, z) ? -1 : 1);
        if (pier && (endA || endB)) {
          const a = endA, b = endB, ex = x - a * .5, ez = z - b * .5, sx = b ? 1 : 0, sz = a ? 1 : 0; // the far edge, and across it
          for (let i = 0; i < 2; i++) B.box('#6b4423', ex - a * .03 + sx * (i ? .2 : -.2), -.25, ez - b * .03 + sz * (i ? .2 : -.2), .05, .9, .05);
          for (let i = 0; i < 4; i++) B.box('#8a5a2b', ex - a * .04, -.55 + i * .22, ez - b * .04, sx ? .45 : .05, .04, sz ? .45 : .05);
          const lx = x + sx * .4 * alongEdge - a * .3, lz = z + sz * .4 * alongEdge - b * .3;
          if (edge) B.box('#4a3020', lx, .55, lz, .08, 1.1, .08).box('#4a3020', lx - a * .14, 1.08, lz - b * .14, a ? .3 : .05, .05, b ? .3 : .05).box('#2a2622', lx - a * .26, .96, lz - b * .26, .13, .03, .13).box('#2a2622', lx - a * .26, .78, lz - b * .26, .12, .03, .12);
          if (edge) { L.box('#ffd890', lx - a * .26, .87, lz - b * .26, .09, .15, .09); LIGHT_SRC.push([lx - a * .4, .85, lz - b * .4, 0xffc070, 1.4, 1]); }
        } else if (pier && edge && (x + z) % 3 === 0) {
          const sd = alongEdge, px = ew ? x : x + sd * .42, pz = ew ? z + sd * .42 : z;
          B.add(CYL, '#5a3a1e', M(px, .25, pz, .13, .5, .13)).add(CYL, '#4a2e18', M(px, .5, pz, .15, .04, .15)).add(CYL, '#c9b98a', M(px, .32, pz, .145, .05, .145));
          if ((x + z) % 2 === 0) B.add(CYL12, '#c9b98a', M(px - (ew ? .3 : 0) * sd, .06, pz - (ew ? 0 : .3) * sd, .2, .05, .2)).add(CYL12, '#8a7a58', M(px - (ew ? .3 : 0) * sd, .085, pz - (ew ? 0 : .3) * sd, .09, .02, .09));
        } }
      // a footbridge over the creek gets railings along both sides (but no rail across the end of a long, wide deck like a pier's)
      if (x < 100 && !ew) for (const d of [-1, 1]) if (World.get(x + d, z) !== T.BRIDGE) B.box('#6b4423', x + d * .44, .35, z - .4, .08, .6, .08).box('#6b4423', x + d * .44, .35, z + .4, .08, .6, .08).box('#8a5a2b', x + d * .44, .62, z, .07, .07, 1.02);
      if (x < 100 && ew) for (const d of [-1, 1]) if (World.get(x, z + d) !== T.BRIDGE && !(World.get(x, z - d) === T.BRIDGE && World.get(x, z - 2 * d) === T.BRIDGE && (World.get(x - 1, z) === T.BRIDGE || World.get(x + 1, z) === T.BRIDGE))) B.box('#6b4423', x - .4, .35, z + d * .44, .08, .6, .08).box('#6b4423', x + .4, .35, z + d * .44, .08, .6, .08).box('#8a5a2b', x, .62, z + d * .44, 1.02, .07, .07);
      if (x === 104 && z === 48) B.add(CYL, '#4a4a55', M(x, .14, z + .38, .14, .2, .14)).add(CYL12, '#c9b98a', M(x - .3, .06, z + .3, .3, .06, .3));
    }
    // rowboats tied up at the dock and on the lake
    for (const [x, z, r] of [[102, 50, .3], [107, 45, -.2], [47, 74, 1.2]]) {
      if (World.get(x, z) !== T.WATER || World.obj(x, z)) continue;
      const cs = Math.cos(r), sn = Math.sin(r), at = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs];
      const box = (col, a, yy, b, w, hh, d) => { const [px, pz] = at(a, b); BT.box(col, px, yy, pz, w, hh, d, r); };
      box('#7a4a26', 0, -.12, 0, 1.1, .08, .44); box('#8a5a2b', 0, -.04, .22, 1.1, .16, .05); box('#8a5a2b', 0, -.04, -.22, 1.1, .16, .05);
      box('#8a5a2b', .58, -.04, 0, .06, .16, .4); box('#8a5a2b', -.56, -.04, 0, .06, .16, .3); box('#a8733a', 0, .0, 0, .14, .04, .42); box('#c9965a', .2, .04, 0, .9, .02, .03);
    }
    // ground details: grass tufts, wildflowers, ferns in the woods, flower beds in front of houses, bits on the beach, lily pads
    for (let z = SB[1]; z < SB[3]; z++) for (let x = SB[0]; x < SB[2]; x++) {
      const t = World.get(x, z), h = hash(x, z), y = heightAt(x, z);
      if (World.obj(x, z)) continue;
      // the fen: lily pads on the pools, cattails crowding their banks, dead snags standing in the sedge
      if (x < 45 && fenAt(x, z)) {
        const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => World.get(x + a, z + b) === T.WATER);
        if (t === T.WATER && h % 3 !== 0) {
          for (let i = 0; i < 2 + h % 3; i++) { const a = i * 2.4 + h % 7, r = .12 + (i % 2) * .2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s2 = .26 + ((h >> i) % 3) * .06;
            B.add(CYL12, i % 2 ? '#3f7a35' : '#4c8a3e', M(px, -.135, pz, s2, .012, s2)); }
          if (h % 5 === 1) B.add(ICO, '#f2b8d0', M(x - .05, -.1, z + .08, .1, .07, .1)).add(ICO, '#fff0c0', M(x - .05, -.07, z + .08, .04, .03, .04));
          continue;
        }
        if (GRASSY(t) && wet && h % 3 !== 2) {
          for (let i = 0; i < 4 + h % 3; i++) { const a = i * 1.9 + h % 5, r = .08 + (i % 3) * .12, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, hh = .55 + ((h >> i) % 4) * .12, lean = Math.sin(a) * .08;
            B.add(CYL, '#6a7c3a', M(px, y + hh / 2, pz, .025, hh, .025, 0, lean, 0)); if (i % 2 === 0) B.add(CYL, '#5a3a22', M(px + Math.sin(lean) * 0, y + hh - .1, pz + lean * hh * .9, .06, .16, .06, 0, lean, 0)); }
          continue;
        }
        if (GRASSY(t) && !wet && h % 41 === 5) {
          const a = h % 6;
          B.box('#5a5048', x, y + .45, z, .14, .9, .14, a, .12, -.08).box('#4e463f', x + .05, y + .75, z, .07, .4, .07, a, 0, .9).box('#4e463f', x - .04, y + .55, z, .06, .3, .06, a, 0, -1).box('#3e3832', x, y + .03, z, .3, .06, .3, a);
          continue;
        }
      }
      if (t === T.FLOWER) for (let i = 0; i < 3; i++) { const a = i * 2.1 + h % 7, fx = x + Math.cos(a) * .22, fz = z + Math.sin(a) * .22; B.box('#4d8f3e', fx, y + .08, fz, .025, .16, .025).box(BFC[(h >> i) % 5], fx, y + .17, fz, .08, .05, .08); }
      else if (GRASSY(t) && World.get(x, z - 1) === T.WALL && h % 3 !== 0) for (let i = 0; i < 4; i++) { const fx = x - .33 + i * .22; B.box('#3f7a30', fx, y + .07, z - .3, .1, .14, .1).box(['#e85a6a', '#f2e15a', '#f08ab0', '#f4f1e8'][(h + i) % 4], fx, y + .16, z - .3, .09, .06, .09); }
      else if (t === T.GRASS && h % 37 === 7 && grassKind(x, z) === 'forest') for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + h % 3; B.box(i % 2 ? '#3f7a30' : '#4f8f3a', x + Math.cos(a) * .16, y + .1, z + Math.sin(a) * .16, .05, .02, .34, -a + Math.PI / 2, .5); }
      // up on the hills: heather clumps on the tops, stones and dry tufts on the slopes
      else if (t === T.GRASS && h % 7 === 1 && grassKind(x, z) === 'heath') for (let i = 0; i < 3; i++) { const a = i * 2.2 + h % 5, fx = x + Math.cos(a) * .22, fz = z + Math.sin(a) * .22; B.add(ICO, '#4e6a34', M(fx, y + .07, fz, .2, .13, .2, a)).add(ICO, i % 2 ? '#9a6aa8' : '#b07cc0', M(fx, y + .15, fz, .13, .07, .13, a)); }
      else if (t === T.GRASS && h % 11 === 2 && grassKind(x, z) === 'upland') { B.add(DODE, '#8d877e', M(x + .2, y + .04, z - .15, .16, .1, .14, h % 6)).add(DODE, '#9d978e', M(x - .15, y + .03, z + .2, .1, .07, .1, h % 4)); for (let i = 0; i < 3; i++) B.add(CONE, ['#a8a85a', '#b8b070', '#8f9a4e'][i], M(x - .1 + i * .1, y + .1, z - .25, .05, .22, .05, 0, (i - 1) * .3)); }
      else if (t === T.SAND && h % 47 === 0) B.box('#a89070', x + .1, y + .04, z, .6, .07, .1, h % 3).box('#8f7860', x + .3, y + .06, z + .05, .2, .04, .06, 1.2);
      else if (t === T.SAND && h % 43 === 5) B.add(ICO, '#f1e4d0', M(x - .2, y + .03, z + .1, .1, .06, .1)).add(ICO, '#e8b0a0', M(x + .15, y + .03, z - .2, .08, .05, .08));
      // seashells on the sand near the water: a ribbed scallop, a pointed whelk, or broken bits
      else if (t === T.SAND && h % 17 === 3 && [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => World.get(x + a, z + b) === T.WATER)) {
        const a = (h >> 4) % 628 / 100, kind = (h >> 3) % 3, px = x + ((h >> 6) % 5 - 2) * .12, pz = z + ((h >> 9) % 5 - 2) * .12, col = ['#f3e6d2', '#e8c4a8', '#f0d8c8', '#e6dccb'][(h >> 2) % 4];
        if (kind === 0) for (let i = 0; i < 5; i++) B.box(i % 2 ? col : Art.shade(col, -.12), px + Math.cos(a + (i - 2) * .3) * .06, y + .025, pz + Math.sin(a + (i - 2) * .3) * .06, .035, .03, .13, -(a + (i - 2) * .3) + Math.PI / 2);
        else if (kind === 1) B.add(CONE, col, M(px, y + .04, pz, .07, .2, .07, a, 0, Math.PI / 2 - .2)).add(ICO, Art.shade(col, -.15), M(px - Math.cos(a) * .05, y + .04, pz, .07, .06, .07));
        else B.box(col, px, y + .015, pz, .08, .02, .05, a).box(Art.shade(col, -.1), px + .12, y + .015, pz - .06, .05, .02, .04, a + 1);
      }
      // a few rocks stand out of the open sea
      else if (t === T.WATER && depth(x, z) >= 4 && h % 173 === 0) B.add(DODE, '#6f6a66', M(x, -.25, z, 1.3, 1.2, 1.1, h % 6)).add(DODE, '#7d7873', M(x + .4, -.3, z + .3, .7, .8, .7, h % 4)).add(DODE, '#e8eef2', M(x - .1, .28, z, .3, .06, .3));
    }
    // the dungeon: stalagmites, old bones and glowing crystals near the moonsilver
    for (let z = 0; z < (WORLD ? 0 : World.H); z++) for (let x = 146; x < World.W; x++) {
      const t = World.get(x, z), h = hash(x, z);
      if (t !== T.CAVE || World.obj(x, z)) continue;
      if (h % 19 === 0) B.add(CONE, '#5a5262', M(x + .25, .2, z - .2, .26, .4, .26)).add(CONE, '#4f4659', M(x + .05, .12, z - .3, .16, .24, .16));
      else if (h % 23 === 3) B.box('#e8e2d0', x, .03, z, .34, .04, .06, h % 3).box('#e8e2d0', x + .1, .03, z + .1, .06, .04, .26).add(ICO, '#ece6d6', M(x - .2, .07, z - .1, .14, .13, .15));
      else if (z < 30 && h % 9 === 2) for (let i = 0; i < 3; i++) C.add(CONE, i % 2 ? '#7fd8ea' : '#a8ecf6', M(x - .2 + i * .15, .14 + i % 2 * .04, z - .25, .1, .28 + i % 2 * .12, .1, 0, (i - 1) * .3, (i - 1) * .3));
    }
    for (const [x, z, w, d, col] of World.rugs) B.box(Art.shade(col, -.25), x + (w - 1) / 2, .012, z + (d - 1) / 2, w - .1, .02, d - .1).box(col, x + (w - 1) / 2, .02, z + (d - 1) / 2, w - .3, .02, d - .3).box(Art.shade(col, .3), x + (w - 1) / 2, .025, z + (d - 1) / 2, w - .7, .02, .06);
    for (const f of fruits) { if (f.F.p.length) { f.m = f.F.mesh(f.mat); scene.add(f.m); } }
    if (L.p.length) { const lm = L.mesh(glowMat); scene.add(lm); }
    if (C.p.length) { const cm = C.mesh(crystalMat); scene.add(cm); }
    if (BT.p.length) { anim.boats = BT.mesh(); scene.add(anim.boats); }
    const m = B.chunks(VC(), 12); m.userData.static = true; scene.add(m);
    return m;
  }

  // ---------- people and animals ----------
  // A person is a few coloured boxes: legs, body, arms and a head, each on its own pivot so it can swing.
  function part(build, x, y, z, mat) { const m = new THREE.Mesh(build.geometry(), mat); m.castShadow = true; const g = new THREE.Group(); g.position.set(x, y, z); g.add(m); return g; }
  const ARM_UP = .18, ARM_FO = .185; // shoulder to elbow, elbow to the middle of the hand
  // A person, built from blocks but shaped like one: a smaller head on a neck, a chest broader than the waist, hips,
  // legs that bend at the knee and boots with toes, hands with a thumb. The face has a jaw, ears, a nose, brows that
  // lift and frown, a mouth that moves when they talk, and eyes (white, coloured iris, pupil) that look about.
  const HIP = .42, ROW_MS = 420; // (one oar stroke is 2 pi x ROW_MS)
  function humanModel(L, scale = 1.3) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), root = new THREE.Group(), S = L.skin, sh = L.shirt;
    const d = (c, k) => Art.shade(c, k), boots = L.boots || '#4a3020';
    let hh = 0; for (const ch of (L.hair || '') + S + sh + (L.pants || '')) hh = (hh * 31 + ch.charCodeAt(0)) >>> 0;
    // legs: a thigh from the hip, and below the knee a shin and a boot
    const leg = sx => {
      const tb = new Builder().box(L.pants, 0, -.1, 0, .115, .215, .13).box(d(L.pants, -.08), 0, -.19, .002, .112, .03, .128);
      // a skirt in two halves, one hung from each thigh so it swings with the leg instead of the leg poking through it;
      // each flares a little toward its hem, which falls to mid-shin
      if (L.skirt) { const sk = L.skirt, inn = -sx * .004; tb.box(sk, inn, -.07, 0, .158, .16, .19).box(sk, inn, -.21, .004, .166, .14, .215).box(d(sk, -.12), inn, -.285, .006, .168, .025, .218); }
      const th = part(tb, 0, 0, 0, mat);
      const kn = part(new Builder().box(L.pants, 0, -.055, 0, .106, .12, .122).box(d(boots, .14), 0, -.115, .004, .122, .03, .135)
        .box(boots, 0, -.17, .018, .118, .09, .17).box(d(boots, -.15), 0, -.205, .1, .118, .03, .03).box(d(boots, -.3), 0, -.216, .02, .12, .01, .18), 0, -.2, 0, mat);
      th.add(kn); return [th, kn];
    };
    const [legL, knL] = leg(-.075), [legR, knR] = leg(.075); legL.position.set(-.075, HIP, 0); legR.position.set(.075, HIP, 0);
    // the body, from the hips up (the torso turns and leans at the hips)
    const body = new Builder().box(L.skirt || L.pants, 0, .02, 0, L.skirt ? .3 : .27, .1, L.skirt ? .19 : .17).box(L.belt || '#4a3020', 0, .075, 0, .285, .04, .185).box('#e8b923', 0, .075, .095, .045, .035, .01)
      .box(d(sh, -.1), 0, .108, 0, .282, .03, .178).box(sh, 0, .15, 0, .26, .1, .165).box(sh, 0, .245, .004, .31, .13, .19)
      .box(d(sh, -.16), 0, .2, .1, .018, .17, .01).box(d(sh, .08), -.165, .3, 0, .07, .05, .17).box(d(sh, .08), .165, .3, 0, .07, .05, .17)
      .box(d(sh, .16), 0, .318, .004, .2, .02, .198).box(S, 0, .345, 0, .085, .05, .085); // collar (standing just proud of the chest, so the two faces never fight), neck
    // a woman's chest, kept blocky: a shelf of shirt standing out from the chest, a shaded underside and a faint line down its middle
    if (L.bust) body.box(sh, 0, .228, .112, .25, .085, .05).box(d(sh, -.14), 0, .188, .11, .24, .012, .04).box(d(sh, -.1), 0, .232, .1375, .012, .05, .002);
    // a waistcoat: two fronts open down the middle over the shirt, a back, and three buttons down one front
    if (L.vest) { const v = L.vest; body.box(v, -.09, .2, .1, .12, .21, .012).box(v, .09, .2, .1, .12, .21, .012).box(v, 0, .2, -.1, .3, .21, .012).box(v, -.158, .2, 0, .012, .21, .17).box(v, .158, .2, 0, .012, .21, .17);
      for (let k = 0; k < 3; k++) body.box('#c9a23a', -.04, .26 - k * .05, .107, .018, .018, .006); }
    if (L.apron) body.box(L.apron, 0, .06, .1, .24, .3, .01);
    if (L.ribs) body.box('#2a2622', 0, .26, .1, .24, .025, .01).box('#2a2622', 0, .19, .1, .22, .025, .01).box('#cfcbbf', 0, .22, .101, .05, .2, .01);
    // the Islander's sash: a band from the left shoulder to the right hip, front and back, with a gold knot
    // (it runs over the left shoulder: down the chest and down the back to the right hip, joined by a strap over the top)
    // (kept inside the body's outline: it ends just above the belt, with a small knot, so nothing pokes out at the hip)
    if (L.sash) body.box(L.sash, -.02, .222, .103, .075, .27, .014, 0, 0, .72).box(L.sash, -.02, .222, -.099, .075, .27, .014, 0, 0, .72)
      .box(L.sash, -.115, .322, .002, .08, .022, .215).box(d(L.sash, -.12), -.115, .3, .002, .082, .03, .2)
      .box('#2f8fd0', .065, .122, .108, .04, .04, .012);
    if (L.cape) body.box(L.cape, 0, .14, -.11, .3, .4, .03).box(d(L.cape, .15), 0, .32, -.1, .3, .04, .05);
    const bm = new THREE.Mesh(body.geometry(), mat);
    // each arm is an upper arm hanging from the shoulder and a forearm hanging from the elbow, so it can bend
    let shieldG = null;
    const limb = side => {
      const up = new Builder().box(d(sh, -.05), 0, -ARM_UP / 2 + .005, 0, .09, ARM_UP + .01, .1);
      const fo = new Builder().box(d(sh, -.1), 0, -.055, 0, .085, .115, .095).box(d(sh, .12), 0, -.118, 0, .09, .025, .1).box(S, 0, -.145, 0, .068, .04, .078)
        .box(S, 0, -ARM_FO, .005, .075, .07, .085).box(d(S, -.08), 0, -ARM_FO - .042, .008, .07, .02, .08).box(S, -side * .035, -ARM_FO + .012, .035, .025, .045, .03);
      const shoulder = part(up, side * .2, .27, 0, mat), elbow = part(fo, 0, -ARM_UP, 0, mat); shoulder.add(elbow);
      // the shield is its own piece on the forearm, so it can be put away while you work at a skill
      if (side < 0 && L.shield) { const sb = new Builder().box(L.shield, -.075, -.09, .03, .04, .27, .23).box(d(L.shield, .4), -.098, -.09, .03, .01, .07, .07).box(d(L.shield, -.25), -.077, -.09, .03, .042, .275, .025);
        shieldG = new THREE.Mesh(sb.geometry(), mat); shieldG.castShadow = true; elbow.add(shieldG); }
      return [shoulder, elbow];
    };
    const [armL, elL] = limb(-1), [armR, elR] = limb(1);
    // the head: a skull over a narrower jaw, ears, a nose; hair in one of a few styles
    // a faint warmth on the cheeks: the skin colour with only a touch of pink in it
    const blush = '#' + new THREE.Color(S).lerp(new THREE.Color('#e07a6a'), .18).getHexString();
    // (a closed helmet covers the ears, nose and cheeks: they would only poke through its sides and face)
    const head = new Builder().box(S, 0, .05, 0, .2, .1, .21).box(S, 0, .15, 0, .22, .15, .21);
    if (!L.helm) head.box(S, -.115, .12, -.01, .03, .06, .05).box(S, .115, .12, -.01, .03, .06, .05)
      .box(d(S, -.06), 0, .098, .11, .026, .036, .02).box(blush, -.07, .085, .1055, .03, .016, .002).box(blush, .07, .085, .1055, .03, .016, .002);
    const hair = L.hair, style = hh % 4;
    if (!L.helm) {
      head.box(hair, 0, .232, -.005, .235, .045, .225).box(hair, 0, .15, -.105, .235, .17, .035).box(hair, -.114, .175, -.025, .025, .1, .16).box(hair, .114, .175, -.025, .025, .1, .16);
      if (style === 0) head.box(d(hair, .15), 0, .205, .1, .222, .035, .03);
      else if (style === 1) head.box(d(hair, .15), -.03, .2, .1, .17, .045, .03).box(hair, 0, .02, -.11, .22, .22, .04).box(hair, -.114, .07, -.06, .03, .14, .08).box(hair, .114, .07, -.06, .03, .14, .08);
      else if (style === 2) head.box(d(hair, .15), .04, .205, .1, .15, .035, .03).box(d(hair, .1), -.07, .195, .1, .08, .05, .03).box(hair, 0, .27, -.02, .16, .04, .16);
      else head.box(d(hair, .15), 0, .2, .1, .222, .04, .03).box(hair, 0, .2, -.15, .09, .09, .07).box(d(hair, -.15), 0, .2, -.125, .1, .03, .02);
    }
    if (L.ears) head.box(S, -.14, .14, -.01, .07, .06, .035, 0, 0, .35).box(S, .14, .14, -.01, .07, .06, .035, 0, 0, -.35);
    // (under a helmet only the beard below its rim shows: the moustache would poke through the face of it)
    if (L.beard) { head.box(L.beard, 0, .03, .1, .2, .09, .035).box(L.beard, 0, -.02, .095, .13, .06, .045); if (!L.helm) head.box(d(L.beard, .1), 0, .066, .121, .09, .018, .015); }
    if (L.mask) head.box('#2a2a33', 0, .07, .107, .21, .09, .02);
    // a hat of the look's kind: a pointed cone (the default, for star-readers and the like), a wide straw brim, a peaked
    // cap, a cook's puffed hat, a headscarf knotted at the back, or a red toadstool cap with white spots; and a feather
    if (L.hat) { const c = L.hat;
      switch (L.hatKind) {
        case 'brim': head.box(c, 0, .25, 0, .44, .022, .42).box(c, 0, .3, -.005, .24, .1, .23).box(d(c, -.3), 0, .27, -.005, .245, .025, .235).box(d(c, .1), 0, .352, -.005, .2, .01, .19); break;
        case 'cap': head.box(c, 0, .27, -.005, .245, .08, .235).box(d(c, .1), 0, .315, -.01, .21, .02, .2).box(d(c, -.2), 0, .245, .135, .2, .02, .08, 0, -.15).box('#c9a23a', 0, .265, .119, .04, .03, .006); break;
        case 'chef': head.box(c, 0, .265, 0, .24, .06, .23).add(ICO, c, M(0, .35, 0, .3, .18, .29)).box(d(c, -.1), 0, .292, 0, .245, .01, .235); break;
        case 'scarf': head.box(c, 0, .26, -.01, .25, .075, .24).box(c, 0, .18, -.11, .25, .14, .04).box(c, -.118, .19, -.02, .02, .1, .18).box(c, .118, .19, -.02, .02, .1, .18)
          .box(d(c, -.15), 0, .2, -.14, .07, .05, .03).box(d(c, -.15), .02, .13, -.145, .04, .09, .015, 0, 0, .3); break;
        case 'toadstool': head.add(ICO, c, M(0, .3, -.01, .42, .2, .4)).box('#f1ede4', 0, .25, -.01, .3, .03, .29);
          for (const [a, b] of [[-.1, .1], [.08, .12], [.13, -.06], [-.12, -.08], [0, -.15], [.02, .03]]) head.box('#f4f1e8', a, Math.abs(a) + Math.abs(b) < .1 ? .38 : .35, b, .05, .02, .05); break;
        default: head.box(c, 0, .235, 0, .36, .03, .34).add(CONE, c, M(0, .39, -.02, .26, .3, .26)).add(CONE, Art.shade(c, -.15), M(0, .56, -.07, .12, .12, .12, 0, -.4)).box('#e8b923', 0, .26, 0, .25, .03, .24);
      }
      if (L.feather) head.box(L.feather, .13, .36, -.05, .02, .2, .05, 0, -.5, -.35); }
    if (L.helm) head.box(L.helm, 0, .125, 0, .25, .26, .24).box(d(L.helm, .3), 0, .26, 0, .19, .03, .17).box('#15121a', 0, .13, .121, .17, .03, .01).box('#15121a', 0, .085, .121, .035, .07, .01).box(d(L.helm, -.2), 0, .02, .02, .26, .03, .25);
    if (L.crown) { head.box('#e8b923', 0, .25, 0, .245, .045, .23); for (const [a, b] of [[-.1, .1], [.1, .1], [-.1, -.1], [.1, -.1], [0, .11]]) head.box('#e8b923', a, .29, b, .035, .05, .03); head.box('#7fd8ea', 0, .25, .118, .045, .035, .01); }
    const headG = part(head, 0, .355, 0, mat);
    // the face's moving parts: eyes (none under a closed helm), brows and a mouth
    let eyes = null, brows = null, mouth = null;
    if (!L.helm) {
      const irisC = ['#3a5a7a', '#5a3a22', '#3a6a4a', '#6a5a3a', '#4a4a5a'][hh % 5];
      eyes = new THREE.Group(); eyes.position.set(0, .132, .105);
      eyes.add(new THREE.Mesh(new Builder().box('#f4f1ea', -.05, 0, 0, .046, .046, .008).box('#f4f1ea', .05, 0, 0, .046, .046, .008).geometry(), mat));
      const pupils = new THREE.Mesh(new Builder().box(irisC, -.05, -.003, .005, .03, .04, .005).box(irisC, .05, -.003, .005, .03, .04, .005)
        .box('#100c10', -.05, -.003, .008, .016, .024, .004).box('#100c10', .05, -.003, .008, .016, .024, .004).box('#fff', -.044, .009, .0105, .007, .007, .002).box('#fff', .056, .009, .0105, .007, .007, .002).geometry(), mat);
      eyes.add(pupils); eyes.userData.pupils = pupils; headG.add(eyes);
      const bc = d(hair || S, -.18);
      brows = [-1, 1].map(s => { const g = part(new Builder().box(bc, 0, 0, 0, .05, .01, .01), s * .05, .172, .107, mat); headG.add(g); return g; });
      if (!L.mask) {
        // the mouth: flat dark shapes, one shown at a time: a line (straight, smiling or frowning), and when talking
        // a dark box that changes size (small, wide, round), a taller one for an "oh" when hurt
        const mz = L.beard ? .122 : .106, ink = '#1c1416';
        mouth = new THREE.Group(); mouth.position.set(0, .062, mz); headG.add(mouth);
        const shape = f => { const B = new Builder(); f(B); const me = new THREE.Mesh(B.geometry(), mat); me.visible = false; mouth.add(me); return me; };
        mouth.userData.v = {
          closed: shape(B => B.box(ink, 0, 0, 0, .036, .006, .004)),
          smile: shape(B => B.box(ink, 0, -.002, 0, .026, .006, .004).box(ink, -.017, .001, 0, .01, .006, .004).box(ink, .017, .001, 0, .01, .006, .004)),
          frown: shape(B => B.box(ink, 0, .001, 0, .026, .006, .004).box(ink, -.017, -.002, 0, .01, .006, .004).box(ink, .017, -.002, 0, .01, .006, .004)),
          a: shape(B => B.box(ink, 0, -.002, 0, .03, .012, .004)),
          b: shape(B => B.box(ink, 0, -.004, 0, .032, .02, .004)),
          o: shape(B => B.box(ink, 0, -.003, 0, .016, .016, .004)),
          ow: shape(B => B.box(ink, 0, -.006, 0, .02, .024, .004)),
        };
        mouth.userData.v.closed.visible = true; mouth.userData.cur = 'closed';
      }
    }
    // a weapon rides in the right hand, a work tool can replace it
    const weapon = new THREE.Group(); weapon.position.y = .27 - ARM_FO; elR.add(weapon);
    if (L.weapon) { const w = new Builder().box(L.weapon, 0, -.27, .27, .03, .06, .42).box(d(L.weapon, .25), 0, -.255, .27, .012, .015, .4).box('#c9a23a', 0, -.27, .05, .14, .03, .03).box('#6b4423', 0, -.27, .0, .03, .03, .07).box('#c9a23a', 0, -.27, -.045, .04, .04, .03); weapon.add(new THREE.Mesh(w.geometry(), mat)); }
    if (L.staff) { const w = new Builder().box('#7d5230', 0, -.1, .05, .045, 1.08, .045).box('#c9a23a', 0, .42, .05, .07, .04, .07).add(ICO, L.staff, M(0, .5, .05, .13, .13, .13)); weapon.add(new THREE.Mesh(w.geometry(), mat)); }
    const tool = new THREE.Group(); tool.position.set(0, .27 - ARM_FO, -.1); elR.add(tool);
    // a bow rides in the left hand; it is turned every frame to stand upright whatever the arm is doing
    let bowG = null;
    if (L.bow) {
      bowG = new THREE.Group(); bowG.position.set(0, -ARM_FO, .02); elL.add(bowG);
      const c = L.bow, k = L.bowLong ? 1.18 : 1, bw = new Builder().box('#6b4423', 0, 0, .02, .05, .1, .05);
      for (const s of [1, -1]) bw.box(c, 0, s * .17 * k, -.02, .035, .26 * k, .035, 0, -s * .32).box(Art.shade(c, -.2), 0, s * .34 * k, -.1, .03, .12 * k, .03, 0, -s * .75);
      bw.box('#e8e4d8', 0, 0, -.13, .01, .78 * k, .01);
      bowG.add(new THREE.Mesh(bw.geometry(), mat));
    }
    // the upper body bends at the hips, so it can lean into a swing or twist with it
    const torso = new THREE.Group(); torso.position.y = HIP; torso.add(bm, armL, armR, headG);
    root.add(legL, legR, torso); root.scale.setScalar(scale); root.rotation.order = 'YXZ';
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { root, mat, legs: [legL, legR], knees: [knL, knR], arms: [armL, armR], elbows: [elL, elR], head: headG, eyes, brows, mouth, torso, weapon, tool, bowG, shieldG, toolKey: '', height: 1.02 * scale, kind: 'human', shield: !!L.shield, armed: !!(L.weapon || L.staff) };
  }
  function animalModel(type) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), root = new THREE.Group(), b = new Builder(), legs = [];
    const leg = (x, y, z, w, h, c) => { const g = part(new Builder().box(c, 0, -h / 2, 0, w, h, w), x, y, z, mat); legs.push(g); root.add(g); };
    let height = .4;
    if (type === 'chicken') {
      b.box('#f2efe6', 0, .2, 0, .2, .17, .26).box('#ddd8cc', 0, .24, -.15, .14, .14, .06).box('#f2efe6', 0, .34, .11, .12, .13, .12).box('#e8a020', 0, .33, .19, .05, .04, .05).box('#d33b3b', 0, .42, .11, .03, .05, .07).box('#d33b3b', 0, .29, .18, .03, .05, .02).box('#1b1b22', -.061, .36, .14, .01, .025, .025).box('#1b1b22', .061, .36, .14, .01, .025, .025);
      leg(-.05, .12, 0, .03, .12, '#e8a020'); leg(.05, .12, 0, .03, .12, '#e8a020'); height = .45;
    } else if (type === 'rat') {
      b.box('#7a6a5a', 0, .1, 0, .16, .12, .28).box('#857565', 0, .12, .17, .11, .1, .12).box('#e99aa8', 0, .11, .24, .03, .03, .03).box('#a08f7e', -.05, .19, .15, .04, .05, .02).box('#a08f7e', .05, .19, .15, .04, .05, .02).box('#d9a0a0', 0, .07, -.27, .02, .02, .26, 0, .2).box('#111', -.056, .14, .21, .01, .02, .02).box('#111', .056, .14, .21, .01, .02, .02);
      for (const [x, z] of [[-.06, .08], [.06, .08], [-.06, -.08], [.06, -.08]]) leg(x, .05, z, .04, .05, '#5a4d40'); height = .3;
    } else if (type === 'cow') {
      b.box('#efeae0', 0, .5, 0, .42, .32, .72).box('#2e2a28', .212, .52, .1, .01, .16, .2).box('#2e2a28', -.212, .48, -.15, .01, .18, .24).box('#2e2a28', 0, .662, -.1, .2, .01, .2).box('#efeae0', 0, .62, .44, .24, .24, .24).box('#e7b0a8', 0, .56, .57, .2, .1, .04).box('#c9c1a8', -.14, .76, .42, .08, .04, .04).box('#c9c1a8', .14, .76, .42, .08, .04, .04)
        .box('#1b1b22', -.121, .66, .5, .01, .04, .04).box('#1b1b22', .121, .66, .5, .01, .04, .04).box('#e7b0a8', 0, .33, -.15, .16, .06, .14).box('#2e2a28', 0, .45, -.39, .04, .25, .04);
      for (const [x, z] of [[-.13, .26], [.13, .26], [-.13, -.26], [.13, -.26]]) leg(x, .36, z, .1, .36, '#d9d2c4'); height = .85;
    } else if (type === 'sheep') {
      // a fat woolly body of lumps, with a dark face and legs
      for (const [px, py, pz, sz] of [[0, .42, 0, .5], [-.1, .5, .16, .34], [.1, .5, -.14, .36], [0, .55, -.02, .38], [.12, .44, .16, .3], [-.12, .44, -.16, .3]]) b.add(ICO, '#f2eee4', M(px, py, pz, sz, sz * .85, sz));
      b.box('#2e2a28', 0, .5, .34, .17, .2, .2).box('#2e2a28', -.11, .55, .33, .1, .04, .08).box('#2e2a28', .11, .55, .33, .1, .04, .08).box('#f2eee4', 0, .62, .3, .16, .07, .12).box('#e8e0d0', -.05, .53, .445, .02, .02, .01).box('#e8e0d0', .05, .53, .445, .02, .02, .01);
      for (const [x, z] of [[-.11, .14], [.11, .14], [-.11, -.14], [.11, -.14]]) leg(x, .26, z, .07, .26, '#2e2a28'); height = .75;
    } else if (type === 'wolf') {
      b.box('#7d8088', 0, .42, 0, .26, .22, .55).box('#9498a0', 0, .54, 0, .24, .04, .5).box('#8a8d96', 0, .54, .33, .2, .18, .18).box('#6a6d75', 0, .5, .46, .1, .08, .12).box('#111', 0, .52, .52, .04, .03, .02).box('#55585f', -.06, .66, .3, .05, .08, .04).box('#55585f', .06, .66, .3, .05, .08, .04)
        .box('#ffd23a', -.101, .57, .4, .01, .03, .03).box('#ffd23a', .101, .57, .4, .01, .03, .03).box('#6a6d75', 0, .46, -.34, .06, .06, .26, 0, .5).box('#b8bbc2', 0, .36, .24, .18, .08, .14);
      for (const [x, z] of [[-.09, .18], [.09, .18], [-.09, -.18], [.09, -.18]]) leg(x, .32, z, .07, .32, '#62656c'); height = .75;
    } else if (type === 'crawler') {
      // a pale grub of a thing: a row of humped segments on many short legs, with a pair of feelers
      for (let i = 0; i < 5; i++) { const z = .3 - i * .15, sc = 1 - Math.abs(i - 1.5) * .12; b.box(i % 2 ? '#c8c0b4' : '#d8d0c4', 0, .2 * sc + .02, z, .3 * sc, .22 * sc, .16).box('#a89c8c', 0, .32 * sc + .02, z, .2 * sc, .03, .12); }
      b.box('#e8e0d4', 0, .2, .42, .2, .16, .12).box('#2a1a1a', -.06, .24, .48, .04, .04, .02).box('#2a1a1a', .06, .24, .48, .04, .04, .02).box('#8a7a6a', -.07, .34, .5, .02, .16, .02, 0, .6).box('#8a7a6a', .07, .34, .5, .02, .16, .02, 0, .6);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) leg(s * .17, .1, .26 - i * .17, .03, .1, '#8a7a6a');
      height = .45;
    } else if (type === 'spider') {
      b.box('#2c2433', 0, .24, -.14, .34, .24, .34).box('#3a3044', 0, .2, .13, .2, .14, .18).box('#a33', 0, .365, -.14, .08, .01, .2).box('#e33', -.05, .24, .225, .03, .03, .01).box('#e33', .05, .24, .225, .03, .03, .01);
      for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4, z = .2 - k * .11, g = part(new Builder().box('#2c2433', s * .16, -.02, 0, .32, .03, .03, 0, 0, s * -.5).box('#2c2433', s * .3, -.15, 0, .03, .2, .03), s * .08, .22, z, mat); legs.push(g); root.add(g); }
      height = .5;
    } else if (type === 'hound') {
      // a ginger hound with a white chest and a curled tail
      b.box('#b8743a', 0, .3, 0, .2, .17, .42).box('#c88a4a', 0, .39, 0, .18, .03, .38).box('#b8743a', 0, .4, .25, .16, .15, .15).box('#f1e4d0', 0, .36, .34, .09, .07, .1).box('#1b1b22', 0, .39, .395, .035, .03, .02)
        .box('#8a5428', -.07, .5, .22, .05, .08, .04, 0, 0, .3).box('#8a5428', .07, .5, .22, .05, .08, .04, 0, 0, -.3).box('#1b1b22', -.081, .43, .3, .01, .025, .025).box('#1b1b22', .081, .43, .3, .01, .025, .025)
        .box('#f1e4d0', 0, .25, .17, .14, .1, .1).box('#b8743a', 0, .42, -.26, .05, .05, .16, 0, .9).box('#c0392b', 0, .34, .2, .17, .03, .06);
      for (const [x, z] of [[-.06, .14], [.06, .14], [-.06, -.14], [.06, -.14]]) leg(x, .22, z, .05, .22, '#9a6030'); height = .55;
    } else if (type === 'magpie') {
      b.box('#1b1b22', 0, .14, 0, .1, .1, .16).box('#f4f1e8', 0, .12, .01, .104, .06, .1).box('#1b1b22', 0, .2, .09, .08, .08, .08).box('#2a2a30', 0, .19, .14, .03, .02, .05).box('#ffd23a', -.041, .215, .11, .01, .015, .015).box('#ffd23a', .041, .215, .11, .01, .015, .015)
        .box('#2a3a6a', -.06, .16, -.02, .02, .06, .14).box('#2a3a6a', .06, .16, -.02, .02, .06, .14).box('#1b1b22', 0, .15, -.17, .03, .02, .2, 0, -.2);
      leg(-.02, .09, 0, .015, .09, '#2a2a30'); leg(.02, .09, 0, .015, .09, '#2a2a30'); height = .3;
    } else if (type === 'otter') {
      b.box('#6a4a30', 0, .12, 0, .16, .13, .4).box('#a8835a', 0, .09, .05, .14, .06, .3).box('#6a4a30', 0, .15, .24, .13, .11, .12).box('#c8a888', 0, .13, .3, .08, .05, .04).box('#1b1b22', 0, .15, .325, .03, .02, .01)
        .box('#1b1b22', -.045, .19, .29, .02, .02, .01).box('#1b1b22', .045, .19, .29, .02, .02, .01).box('#5a3a24', 0, .1, -.3, .07, .05, .26, 0, .2);
      for (const [x, z] of [[-.06, .12], [.06, .12], [-.06, -.12], [.06, -.12]]) leg(x, .06, z, .04, .06, '#4a3020'); height = .32;
    } else if (type === 'mole') {
      b.box('#3a3438', 0, .1, 0, .18, .14, .24).box('#4a4448', 0, .16, -.02, .16, .04, .2).box('#e89aa8', 0, .1, .15, .05, .04, .07).box('#e89aa8', -.1, .05, .08, .07, .02, .06).box('#e89aa8', .1, .05, .08, .07, .02, .06);
      for (const [x, z] of [[-.06, -.08], [.06, -.08]]) leg(x, .04, z, .04, .04, '#2a2428'); height = .26;
    } else if (type === 'eagle') {
      b.box('#5a3a24', 0, .22, 0, .16, .15, .3).box('#f4f1e8', 0, .32, .16, .12, .12, .12).box('#e8b923', 0, .3, .24, .04, .04, .06).box('#1b1b22', -.061, .34, .18, .01, .02, .02).box('#1b1b22', .061, .34, .18, .01, .02, .02)
        .box('#4a2e1a', -.24, .26, -.02, .34, .03, .18, 0, 0, -.15).box('#4a2e1a', .24, .26, -.02, .34, .03, .18, 0, 0, .15).box('#f4f1e8', 0, .2, -.2, .12, .03, .14);
      leg(-.04, .14, .02, .03, .1, '#e8b923'); leg(.04, .14, .02, .03, .1, '#e8b923'); height = .42;
    } else if (type === 'drake') {
      // a small red drake: horned head on a curving neck, folded wings and a spiked tail
      b.box('#b83a1a', 0, .26, 0, .2, .18, .36).box('#e8a040', 0, .2, .02, .16, .06, .3).box('#b83a1a', 0, .38, .2, .1, .16, .1, 0, -.4).box('#c84a20', 0, .46, .29, .13, .1, .17).box('#e8a040', 0, .43, .38, .08, .04, .04)
        .box('#ffd23a', -.066, .49, .31, .01, .025, .025).box('#ffd23a', .066, .49, .31, .01, .025, .025).box('#f1e4d0', -.04, .54, .24, .025, .08, .025, 0, -.5).box('#f1e4d0', .04, .54, .24, .025, .08, .025, 0, -.5)
        .box('#8a2a12', -.14, .36, -.02, .05, .16, .26, 0, 0, .5).box('#8a2a12', .14, .36, -.02, .05, .16, .26, 0, 0, -.5).box('#b83a1a', 0, .24, -.3, .08, .07, .22, 0, .3).box('#b83a1a', 0, .2, -.46, .05, .05, .14, 0, .4).box('#e8a040', 0, .24, -.54, .07, .02, .07, Math.PI / 4);
      for (const [x, z] of [[-.08, .1], [.08, .1], [-.08, -.1], [.08, -.1]]) leg(x, .18, z, .06, .18, '#8a2a12'); height = .62;
    }
    // eyes: [x, y, z, size, side-facing?, iris] - each animal's eyes get a white (or a coloured iris) and a dark pupil
    // that wanders and blinks; side eyes look forward and back, front eyes left and right
    const EYES = { chicken: [.061, .36, .14, .03, 1], rat: [.056, .14, .21, .024, 1], cow: [.121, .66, .5, .048, 1], sheep: [.05, .53, .445, .028, 0],
      wolf: [.101, .57, .4, .036, 1, '#ffd23a'], hound: [.081, .43, .3, .032, 1], magpie: [.041, .215, .11, .02, 1, '#ffd23a'], otter: [.045, .19, .29, .024, 0],
      eagle: [.061, .34, .18, .026, 1, '#ffd23a'], drake: [.066, .49, .31, .03, 1, '#ffd23a'] };
    let eyes = null; const es = EYES[type];
    if (es) {
      const [ex, ey, ez, sz, side, iris] = es, wc = iris || '#f2efe6', W = new Builder(), Pp = new Builder();
      for (const s of [-1, 1]) {
        if (side) { W.box(wc, s * (ex + .003), 0, 0, .008, sz, sz * 1.1); Pp.box('#141016', s * (ex + .008), -sz * .05, 0, .006, sz * .62, sz * .5); }
        else { W.box(wc, s * ex, 0, .004, sz * 1.1, sz, .008); Pp.box('#141016', s * ex, -sz * .05, .009, sz * .5, sz * .62, .006); }
      }
      eyes = new THREE.Group(); eyes.position.set(0, ey, ez); eyes.add(new THREE.Mesh(W.geometry(), mat));
      const pupils = new THREE.Mesh(Pp.geometry(), mat); eyes.add(pupils); eyes.userData = { pupils, side, k: sz / .06 }; root.add(eyes);
    }
    const bm = new THREE.Mesh(b.geometry(), mat); bm.castShadow = true; root.add(bm); root.scale.setScalar(1.3); height *= 1.3; root.rotation.order = 'YXZ';
    return { root, mat, legs, arms: [], head: null, eyes, height, kind: 'animal', type };
  }
  // practice yard: a straw dummy on a post, and an archery target on a stand
  function practiceModel(type) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), root = new THREE.Group(), b = new Builder();
    if (type === 'dummy') {
      b.box('#6b4423', 0, .45, 0, .08, .9, .08).box('#6b4423', 0, .7, 0, .6, .07, .07).box('#d8c078', 0, .62, 0, .3, .36, .22).box('#c9a85a', 0, .62, .115, .22, .26, .01)
        .box('#d8c078', 0, .92, 0, .2, .2, .2).box('#8a6a3a', 0, .74, 0, .32, .04, .24).box('#d8c078', -.3, .7, 0, .1, .1, .1).box('#d8c078', .3, .7, 0, .1, .1, .1).box('#5a4630', 0, .05, 0, .3, .1, .3);
    } else if (type === 'sparpost') {
      // a thick post with a log arm across the top, padded with straw at both ends
      b.box('#6b4423', 0, .5, 0, .16, 1, .16).box('#5a4630', 0, .05, 0, .44, .1, .44).box('#7d5230', 0, .84, 0, 1.4, .12, .12).box('#8a6a3a', 0, .84, 0, .22, .2, .22)
        .box('#d8c078', .66, .84, 0, .2, .22, .2).box('#d8c078', -.66, .84, 0, .2, .22, .2).box('#c9a85a', 0, 1.0, 0, .12, .12, .12);
    } else if (type === 'spellpost') {
      b.box('#8b8a94', 0, .45, 0, .26, .9, .26).box('#9a99a3', 0, .92, 0, .32, .06, .32).box('#6f6e78', 0, .05, 0, .4, .1, .4).box('#7fa8ff', 0, .55, .135, .12, .2, .01).box('#7fa8ff', 0, .55, .135, .2, .05, .012)
        .box('#7fa8ff', .135, .4, 0, .01, .14, .1).box('#7fa8ff', -.135, .4, 0, .01, .14, .1).add(ICO, '#b8d0ff', M(0, 1.05, 0, .16, .2, .16));
    } else {
      for (const s of [-1, 1]) b.box('#6b4423', s * .22, .4, -.12, .06, .8, .06, 0, -.2);
      b.box('#6b4423', 0, .2, -.32, .06, .5, .06, 0, .5).add(CYL12, '#d8c078', M(0, .6, 0, .7, .14, .7, 0, Math.PI / 2)).add(CYL12, '#f4f1e8', M(0, .6, .076, .56, .012, .56, 0, Math.PI / 2))
        .add(CYL12, '#c0392b', M(0, .6, .088, .42, .012, .42, 0, Math.PI / 2)).add(CYL12, '#f4f1e8', M(0, .6, .1, .28, .012, .28, 0, Math.PI / 2)).add(CYL12, '#e8b923', M(0, .6, .112, .13, .012, .13, 0, Math.PI / 2));
    }
    const bm = new THREE.Mesh(b.geometry(), mat); bm.castShadow = true; root.add(bm); root.scale.setScalar(1.3); root.rotation.order = 'YXZ';
    return { root, mat, legs: [], arms: [], head: null, height: 1.25, kind: 'animal', type };
  }
  const GOLEM = { skin: '#8f8996', hair: '#6f6a74', shirt: '#807a86', pants: '#6f6a74', boots: '#55505a', belt: '#7fd8ea' };
  function modelFor(e) {
    if (e === P) return humanModel(playerLook());
    if (e.def) {
      if (e.type === 'golem') { const m = humanModel(GOLEM, 1.85); m.mat.emissive = new THREE.Color(0x10181a); return m; }
      if (e.type === 'king') return humanModel(Art.LOOKS.king, 1.7);
      if (e.def.still) return practiceModel(e.type);
      if (Art.LOOKS[e.type]) return humanModel(Art.LOOKS[e.type], Art.LOOKS[e.type].scale || 1.3);
      return animalModel(e.type);
    }
    return humanModel(Art.LOOKS[e.look || e.type]);
  }
  const models = new Map();
  const xray = new THREE.Scene();
  xray.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: .35, depthFunc: THREE.GreaterDepth, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
  // the player marks the pixels where they are seen, so the outline only shows where something covers them
  const markSeen = root => root.traverse(o => { if (o.material) Object.assign(o.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); });
  // Whatever is nearest the camera at a pixel decides there: the ground, grass, water and paths count as the player
  // being seen (feet dipping into grass or a slope never light up), and everything else solid (trees, walls, rocks,
  // furniture) as covering them. Materials are stamped as they appear; see-through effects (rain, sparks) are left out.
  const stamped = new WeakSet();
  function stampStencil() {
    scene.traverse(o => {
      if (!o.material || o.userData.ent === P) return;
      const g = !!o.userData.ground;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (stamped.has(m)) continue; stamped.add(m);
        if (m.stencilWrite || m.depthWrite === false || m.colorWrite === false) continue;
        Object.assign(m, { stencilWrite: true, stencilRef: g ? 1 : 0, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
      }
    });
  }
  // People and animals are built of many small pieces, each on its own joint (hips, knees, elbows, head, eyes), and
  // every piece was a draw of its own: a busy street cost a couple of hundred. The pieces that share a material are
  // joined into one skinned mesh with each vertex tied rigidly to the piece it came from, so the joints move them
  // exactly as before, for one draw. The old pieces stay (hidden) as the joints' handles. Pieces shown and hidden on
  // their own (mouth shapes, weapons, shields, held tools) stay as they are.
  const _rigM = new THREE.Matrix4(), _rigI = new THREE.Matrix4();
  function rigModel(m) {
    const root = m.root, keep = new Set();
    for (const k of ['weapon', 'bowG', 'shieldG', 'tool', 'umbG', 'roll', 'markS', 'instG']) if (m[k] && m[k].traverse) m[k].traverse(o => keep.add(o));
    const shown = o => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible || (p.parent && p.parent.userData.v)) return false; return true; };
    const by = new Map();
    root.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || keep.has(o) || o.children.length || Array.isArray(o.material) || o.morphTargetInfluences || !shown(o)) return;
      const k = o.material.uuid + '|' + Object.keys(o.geometry.attributes).sort().join() + '|' + o.castShadow;
      if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
    root.updateMatrixWorld(true); _rigI.copy(root.matrixWorld).invert();
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const names = Object.keys(list[0].geometry.attributes), arr = {}, si = [], sw = [], box = new THREE.Box3();
      for (const a of names) arr[a] = [];
      list.forEach((o, b) => {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        _rigM.multiplyMatrices(_rigI, o.matrixWorld);
        for (const a of names) { const A = g.attributes[a], out = arr[a]; for (let i = 0; i < A.count; i++) for (let c = 0; c < A.itemSize; c++) out.push(A.getComponent(i, c)); }
        for (let i = 0, P = g.attributes.position; i < P.count; i++) { si.push(b, 0, 0, 0); sw.push(1, 0, 0, 0); box.expandByPoint(_rv.fromBufferAttribute(P, i).applyMatrix4(_rigM)); }
        if (g !== o.geometry) g.dispose();
        o.visible = false;
      });
      const geo = new THREE.BufferGeometry();
      for (const a of names) geo.setAttribute(a, new THREE.Float32BufferAttribute(arr[a], list[0].geometry.attributes[a].itemSize));
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      const sk = new THREE.SkinnedMesh(geo, list[0].material);
      sk.castShadow = list[0].castShadow; sk.receiveShadow = list[0].receiveShadow; sk.bindMode = THREE.AttachedBindMode; // (its own placement is undone, so each joint places its piece in the world)
      // each piece's own matrix places its vertices, so the bind pose needs no inverse (identity)
      sk.bind(new THREE.Skeleton(list, list.map(() => new THREE.Matrix4())), new THREE.Matrix4());
      // (for culling: the pose's bounds, with room for limbs swinging out)
      sk.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); sk.boundingSphere.radius += .5;
      root.add(sk);
    }
  }
  let playerKey = '';
  function modelOf(e) {
    let m = models.get(e);
    if (e === P) { const k = JSON.stringify(playerLook()); if (k !== playerKey && m) { scene.remove(m.root); m = null; } playerKey = k; }
    if (!m) { m = modelFor(e); rigModel(m); if (e === P) markSeen(m.root); m.ent = e; m.root.userData.ent = e; m.yaw = dirYaw(e.dir); scene.add(m.root); models.set(e, m); }
    return m;
  }
  function toolMesh(item) {
    const c = item.col || '#b87a3d', b = new Builder().box('#7d5230', 0, -.27, .17, .03, .03, .36);
    if (item.tool.type === 'axe') b.box('#3a3a42', 0, -.27, .32, .045, .06, .06).box(c, 0, -.31, .32, .035, .03, .04).box(c, 0, -.215, .32, .03, .05, .05).box(c, 0, -.165, .32, .026, .06, .1).box('#e8eef2', 0, -.13, .32, .028, .015, .12); else b.box(c, 0, -.27, .33, .03, .04, .2).box(c, 0, -.3, .42, .03, .06, .04).box(c, 0, -.24, .24, .03, .06, .04);
    return new THREE.Mesh(b.geometry(), VC());
  }
  const HAMMER = () => new THREE.Mesh(new Builder().box('#7d5230', 0, -.27, .14, .03, .03, .28).box('#5e5e6b', 0, -.27, .3, .06, .1, .1).geometry(), VC());
  const ROD = () => new THREE.Mesh(new Builder().box('#7d5230', 0, -.27, .35, .025, .025, .7, 0, -.5).geometry(), VC());
  // the tools you work with, each held in the right hand and pointing forward from it
  const toolGroup = (b, tip) => { const g = new THREE.Group(); g.add(new THREE.Mesh(b.geometry(), VC())); if (tip) { const t = new THREE.Object3D(); t.name = 'tip'; t.position.set(...tip); g.add(t); } return g; };
  const TOOL_MESH = {
    // a fishing rod with a reel; the line runs from its tip (see fishLine)
    rod: () => toolGroup(new Builder().box('#b58445', 0, -.27, .62, .022, .022, 1.25, 0, -.55).box('#5a3b1f', 0, -.27, .05, .035, .035, .22, 0, -.55).box('#8b8a94', 0, -.33, .14, .05, .07, .07).box('#3a3a44', .03, -.33, .14, .01, .03, .03), [0, .06, 1.15]),
    // a hand net on a pole: a hoop and a bag of netting
    // a hand net: a round bent-willow hoop on a pole, and a bag of knotted twine hanging under it in narrowing rings
    net: () => { const b = new Builder().box('#7d5230', 0, -.27, .42, .03, .03, .84, 0, -.3), y = -.14, c = 1.0, r = .18, h = '#8b6a3e';
      for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * Math.PI * 2; b.box(h, Math.cos(a) * r, y, c + Math.sin(a) * r, .03, .03, 2 * r * Math.tan(Math.PI / 10) + .012, -a); }
      for (const [dy, k] of [[-.06, .82], [-.12, .6], [-.17, .36]]) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, rr = r * k;
        b.box(i % 2 ? '#d9cfae' : '#c4b78f', Math.cos(a) * rr, y + dy, c + Math.sin(a) * rr, .02, .022, 2 * rr * Math.tan(Math.PI / 8) + .01, -a); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.box('#b8aa82', Math.cos(a) * r * .55, y - .08, c + Math.sin(a) * r * .55, .014, .17, .014, 0, Math.sin(a) * .5, -Math.cos(a) * .5); }
      b.box('#b8aa82', 0, y - .2, c, .05, .03, .05); return toolGroup(b, [0, y, c]); },
    // a long harpoon with a barbed iron head
    harpoon: () => toolGroup(new Builder().box('#7d5230', 0, -.27, .42, .03, .03, 1.05, 0, -.15).box('#c9b98a', 0, -.27, .05, .04, .04, .1).box('#c9cdd6', 0, -.17, 1.02, .04, .04, .2, 0, -.15)
      .box('#c9cdd6', .05, -.19, .95, .02, .02, .09, .6, -.15).box('#c9cdd6', -.05, -.19, .95, .02, .02, .09, -.6, -.15), [0, -.15, 1.12]),
    // a lobster pot hanging from the hand
    cage: () => toolGroup(new Builder().box('#a8733a', 0, -.45, .1, .3, .2, .32).box('#6b4423', 0, -.34, .1, .32, .025, .34).box('#6b4423', 0, -.55, .1, .32, .025, .34)
      .box('#6b4423', -.08, -.45, .1, .02, .2, .33).box('#6b4423', .08, -.45, .1, .02, .2, .33).box('#c9b98a', 0, -.3, .1, .015, .09, .015)),
    spade: () => toolGroup(new Builder().box('#7d5230', 0, -.27, .3, .03, .03, .62, 0, -.3).box('#5a3b1f', 0, -.27, 0, .1, .03, .03).box('#a5a4ae', 0, -.1, .66, .14, .02, .17, 0, -.3)),
    blowpipe: () => toolGroup(new Builder().box('#7d7a80', 0, -.27, .42, .022, .022, .85, 0, -.1).box('#ff9a30', 0, -.23, .86, .1, .1, .1).box('#ffd060', 0, -.2, .86, .05, .05, .05)),
    lute: () => toolGroup(new Builder().box('#a8733a', 0, -.33, .12, .24, .06, .28, 0, 0, .3).box('#2a2018', .01, -.29, .1, .06, .01, .06, 0, 0, .3).box('#6b4423', -.12, -.28, .36, .045, .03, .32, 0, 0, .3)),
    ward: () => toolGroup(new Builder().box('#e8e0c8', 0, -.3, .06, .17, .22, .02).box('#b8a0e8', 0, -.3, .072, .09, .09, .01).box('#ffffff', 0, -.3, .076, .03, .03, .01)),
    quill: () => toolGroup(new Builder().box('#f4efe0', 0, -.2, .05, .015, .2, .03, 0, .5).box('#3a3a44', 0, -.31, .0, .01, .04, .01, 0, .5)),
  };
  // which model a held thing uses: fishing gear by name, anything else that is a real tool by its own shape
  const FISH_GEAR = { small_net: 'net', fishing_rod: 'rod', harpoon: 'harpoon', lobster_cage: 'cage', spade: 'spade',
    big_net: 'net', glass_net: 'net', ice_rod: 'rod', emberproof_rod: 'rod', deep_harpoon: 'harpoon' };
  function heldMesh(it) {
    if (it === 'hammer') return HAMMER();
    const k = typeof it === 'string' ? it : FISH_GEAR[it.id];
    if (k && TOOL_MESH[k]) return TOOL_MESH[k]();
    return it.tool ? toolMesh(it) : ROD();
  }
  // instruments played: carried on the body (not the hand), in the torso's own space, with the playing pose putting
  // the hands on them. (x to your right, y up from the hips, z forward)
  function instMesh(id) {
    const g = new THREE.Group(), B = new Builder(), wood = '#a8733a', dark = '#5a3a1e', gut = '#efe6cf';
    if (id === 'reed_pipe') {
      // seven reeds of falling length side by side, bound across with two bands, held to the lips
      for (let i = 0; i < 7; i++) { const L = .2 - i * .019, x = -.084 + i * .028; B.box(i % 2 ? '#c8a860' : '#d8bc74', x, .43 - L / 2, .16, .026, L, .026).box('#3a2a18', x, .429, .16, .016, .004, .016); }
      for (const y of [.38, .33]) B.box(dark, 0, y, .16, .2, .018, .034);
    } else if (id === 'fiddle') {
      // tucked under the chin on the left shoulder, the neck out to the left hand
      const f = new THREE.Group(), F = new Builder(); f.position.set(-.13, .335, .13); f.rotation.order = 'YXZ'; f.rotation.set(-.12, -.5, .45);
      F.box('#8a4a2a', 0, 0, -.02, .13, .045, .1).box('#8a4a2a', 0, 0, .08, .11, .045, .1).box('#7a3e22', 0, 0, .03, .08, .045, .04); // the waisted body
      F.box('#2a1a10', -.025, .024, .03, .012, .002, .04).box('#2a1a10', .025, .024, .03, .012, .002, .04);                   // f-holes
      F.box('#1e1a18', 0, .03, .17, .03, .016, .16).box('#2a1a10', 0, .015, .26, .03, .03, .04).box('#2a1a10', 0, .02, .29, .035, .035, .02); // neck, pegbox, scroll
      F.box('#c9a87a', 0, .03, .06, .07, .02, .008).box('#1e1a18', 0, .03, -.06, .06, .02, .03);                               // bridge, chinrest
      for (const sx of [-.012, -.004, .004, .012]) F.box(gut, sx, .031, .1, .002, .002, .34);
      f.add(new THREE.Mesh(F.geometry(), VC())); g.add(f);
      // the bow: a long stick with a ribbon of hair, drawn across the strings by the right hand (moved each frame)
      const bow = new THREE.Group(), BB = new Builder(); BB.box(dark, 0, 0, 0, .6, .012, .012).box('#f4efe0', 0, -.018, 0, .56, .004, .01).box('#2a1a10', .27, -.012, 0, .04, .03, .016);
      bow.add(new THREE.Mesh(BB.geometry(), VC())); g.add(bow); g.userData.bow = bow;
    } else if (id === 'harp') {
      // a small harp held upright against the chest: the sound box down the back, the pillar at the front, the curved neck
      const H = new Builder();
      H.box(wood, 0, .24, .14, .07, .42, .07, 0, -.12).box(Art.shade(wood, -.15), 0, .24, .175, .072, .4, .01, 0, -.12);   // sound box
      H.box('#c9a23a', 0, .23, .37, .04, .46, .04);                                                                             // pillar
      for (let i = 0; i < 6; i++) { const u = i / 5; H.box(dark, 0, .46 + Math.sin(u * Math.PI) * .03, .15 + u * .22, .045, .045, .06, 0, -.3 + u * .5); } // neck
      H.box(dark, 0, .02, .26, .06, .04, .26);
      for (let i = 0; i < 7; i++) { const z = .19 + i * .025, top = .45 + Math.sin(((z - .15) / .22) * Math.PI) * .03, bot = .07 + (z - .14) * .5; H.box(i % 3 ? gut : '#c84a3a', 0, (top + bot) / 2, z, .003, top - bot, .003); }
      g.add(new THREE.Mesh(H.geometry(), VC()));
    } else {
      // the lute: a round-backed body low on the right, the neck slanting up to the left hand, the pegbox bent back
      const l = new THREE.Group(), Lb = new Builder(); l.position.set(.04, .15, .15); l.rotation.z = 1.04;
      Lb.add(ICO, wood, M(0, 0, -.02, .26, .3, .14)).box('#d8b880', 0, 0, .045, .22, .25, .01).add(CYL12, '#2a1a10', M(0, .04, .051, .06, .004, .06, 0, Math.PI / 2));
      Lb.box('#3a2a18', 0, .26, .03, .05, .26, .03).box('#3a2a18', 0, .42, .0, .055, .1, .025, 0, .5).box('#5a3a1e', 0, -.09, .052, .07, .015, .01);
      for (const sx of [-.015, -.005, .005, .015]) Lb.box(gut, sx, .17, .053, .002, .52, .002);
      l.add(new THREE.Mesh(Lb.geometry(), VC())); g.add(l);
    }
    if (B.p.length) g.add(new THREE.Mesh(B.geometry(), VC()));
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  // screen direction (0 right .. 7 up-right) to a turn around the vertical axis
  function dirYaw(d) { const a = d * Math.PI / 4, sx = Math.cos(a), sy = Math.sin(a); return Math.atan2((sx + sy), (sy - sx)); }
  function turn(cur, to, k) { let d = to - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return cur + d * k; }

  // ---------- camera ----------
  const ZOOMS = [0, 11, 9, 7.4, 6.1, 5, 4.1];
  const touchy = !matchMedia('(pointer: fine)').matches;
  // Cheap shadows (phones): the sun's shadow map holds only what stands still (buildings, trees, rocks, props) and is
  // redrawn only when it has to be: when the view has moved a couple of tiles (the shadow square is pinned to a grid
  // and a little bigger than needed, so it can lag behind you), when the sun has crept on, and now and then for doors,
  // felled trees and cut-away walls. People and animals throw a soft round blob under their feet instead, which costs one
  // draw for all of them. A computer keeps full shadows redrawn every frame
  let cheapShadows = touchy; const SH_SNAP = 2, shAnchor = new V3(1e9, 0, 0), shDir = new V3(); let shAge = 0;
  const BLOBS = 160, _bm = new THREE.Matrix4();
  const blobMat = new THREE.MeshBasicMaterial({ color: 0x140e08, transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    alphaMap: (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 16);
      g.addColorStop(0, '#fff'); g.addColorStop(.55, '#bbb'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })() });
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), blobMat, BLOBS);
  blobs.frustumCulled = false; blobs.renderOrder = 2; blobs.count = 0; blobs.visible = false; scene.add(blobs);
  // (in cheap shadows people and animals stay out of the shadow map: their shadows would freeze between redraws)
  // (run before every redraw, which is rare, so tools and gear picked up since are caught too)
  function noEntShadows() { for (const m of models.values()) m.root.traverse(o => { o.castShadow = false; }); }
  function setCheapShadows(on) { cheapShadows = on; shAnchor.x = 1e9; if (!on) for (const m of models.values()) m.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); resize(); }
  const zSaved = +localStorage.getItem('emberhollow-zoom');
  let zoom = zSaved >= 1 && zSaved <= 6 ? zSaved : 3, userZoom = zSaved >= 1 && zSaved <= 6, pixel = ({ '0': 0, fine: 1 })[localStorage.getItem('emberhollow-pixel')] ?? 2, W = 1, H = 1, dpr = 1;
  const ELEV = 52 * Math.PI / 180, camOff = new V3();
  // the camera's angle round you, saved between games: 45 degrees (from the south-east, looking north-west) is the classic view
  const savedYaw = localStorage.getItem('emberhollow-yaw');
  let camYaw = savedYaw !== null && isFinite(+savedYaw) ? +savedYaw : Math.PI / 4, yawSpin = 0, yawGoal = null;
  function setYaw(a) { camYaw = ((a % TAU) + TAU) % TAU; clearTimeout(setYaw.t); setYaw.t = setTimeout(() => localStorage.setItem('emberhollow-yaw', camYaw.toFixed(3)), 400); }
  function updateCam() { camOff.set(Math.cos(ELEV) * Math.cos(camYaw), Math.sin(ELEV), Math.cos(ELEV) * Math.sin(camYaw)).multiplyScalar(60); }
  updateCam();
  const camTarget = new V3();
  // ---------- atmosphere: one finishing pass over the whole picture ----------
  // The scene is drawn into an off-screen image, then finished in one go: a colour grade that shifts with the hour and the weather (cool
  // shadows and warm light by day, rose at dusk, deep blue at night, grey and soft under cloud), a glow round bright
  // lights, a haze with distance, and a gentle darkening at the edges. Atmosphere can be switched off in the menu.
  let postOn = localStorage.getItem('emberhollow-post') !== '0';
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true });
  rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.format = THREE.DepthStencilFormat; rt.depthTexture.type = THREE.UnsignedInt248Type;
  const postU = { tCol: { value: rt.texture }, tDep: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) }, uNear: { value: .1 }, uFar: { value: 300 }, uOrtho: { value: 1 },
    uRadK: { value: 8 }, uAO: { value: .9 }, uExpo: { value: 1.1 }, uSat: { value: 1.1 }, uShadow: { value: new THREE.Color(.9, .96, 1.1) }, uHi: { value: new THREE.Color(1.05, 1, .94) },
    uBloom: { value: .25 }, uVig: { value: .25 }, uHaze: { value: .2 }, uHazeC: { value: new THREE.Color(.6, .75, .9) }, uFocus: { value: 60 }, uHazeSpan: { value: 14 }, uChunk: { value: 1 }, uChunkZ: { value: 15 } };
  const postMat = new THREE.ShaderMaterial({ uniforms: postU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D tCol, tDep; uniform vec2 uRes; uniform float uNear, uFar, uOrtho, uRadK, uAO, uExpo, uSat, uBloom, uVig, uHaze, uFocus, uHazeSpan, uChunk, uChunkZ;
      uniform vec3 uShadow, uHi, uHazeC; varying vec2 vUv;
      float lin(float d) { if (uOrtho > .5) return uNear + d * (uFar - uNear); float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      float zAt(vec2 uv) { return lin(texture2D(tDep, uv).r); }
      void main() {
        // chunky pixels up close, finer ones far off: the close views are drawn at the finer size, and whatever is near
        // is gathered into big blocks (each one hard pixel, like the overhead view). Past uChunkZ, give or take a little per
        // block so the change of size is a soft ragged band rather than a line, the pixels stay small, so people and
        // things in the distance can still be made out
        vec2 uv = vUv;
        if (uChunk > 1.5) {
          vec2 cell = floor(vUv * uRes / uChunk), bc = (cell * uChunk + floor(uChunk * .5) + .5) / uRes;
          float jit = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
          if (lin(texture2D(tDep, bc).r) < uChunkZ * (.8 + jit * .4)) uv = bc;
        }
        vec3 c = texture2D(tCol, uv).rgb; float d0 = texture2D(tDep, uv).r, z0 = lin(d0);
        bool skyPx = d0 > .99999;
        // (no ambient occlusion: worked out from depth alone it came out as speckled dark halos round people)
        // (no glow round bright things: its ring of samples showed on phones as red speckles round every lamp)
        // haze with distance (from above: the far side of the view fades toward the sky colour)
        if (!skyPx) c = mix(c, uHazeC, smoothstep(0.0, uHazeSpan, z0 - uFocus) * uHaze);
        // the grade: exposure, cool shadows and warm light, saturation, then a filmic curve for contrast
        c *= uExpo;
        float L = dot(c, vec3(.2126, .7152, .0722));
        c *= mix(uShadow, uHi, smoothstep(.02, .6, L));
        c = mix(vec3(L), c, uSat);
        c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0.0, 1.0);
        vec2 v = vUv - .5; c *= 1.0 - uVig * pow(length(v * vec2(1.15, 1.0)) * 1.35, 2.6);
        gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
      }` });
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat); q.frustumCulled = false; postScene.add(q); }
  const _bs = new THREE.Vector2(), _c1 = new THREE.Color(), _c2 = new THREE.Color();
  const lerp3 = (out, a, b, u) => out.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
  // the grade for this moment: day, dusk and night blended by the sky, then softened by cloud; caves are their own
  function gradeFor(cover, dark) {
    const n = sky.night, dusk = Math.max(0, Math.min(1, (sky.washA - .12) / .18)) * (1 - n), U = postU;
    if (dark) { U.uExpo.value = 1.15; U.uSat.value = .92; U.uShadow.value.setRGB(.88, .9, 1.08); U.uHi.value.setRGB(1.08, .98, .9); U.uVig.value = .55; U.uAO.value = 1; U.uBloom.value = .5; U.uHaze.value = 0; return; }
    lerp3(_c1, [.9, .96, 1.12], [.96, .88, 1.08], dusk); lerp3(_c2, [1.06, 1.0, .93], [1.14, .97, .84], dusk);
    _c1.lerp(_c2.clone().setRGB(.78, .9, 1.28), 0); // (keeps _c1 as is; night is blended below)
    U.uShadow.value.copy(_c1).lerp(new THREE.Color(.78, .9, 1.3), n); U.uHi.value.copy(_c2).lerp(new THREE.Color(.98, 1.0, 1.08), n);
    // cloud: flatter, greyer, cooler light
    U.uShadow.value.lerp(new THREE.Color(.96, .99, 1.05), cover * .7); U.uHi.value.lerp(new THREE.Color(.98, 1.0, 1.02), cover * .7);
    U.uExpo.value = (1.12 + n * .25 + dusk * .05) * (1 - Math.max(0, cover - .55) * .45);
    U.uSat.value = (1.1 - n * .3 + dusk * .06) * (1 - cover * .45);
    U.uBloom.value = .2 + n * .7 + dusk * .2; U.uVig.value = .22 + n * .22 + cover * .08; U.uAO.value = .85 + n * .1;
    U.uHaze.value = view === 'iso' ? .16 + cover * .2 : 0;
    U.uHazeC.value.copy(sky.hs).lerp(sky.sea, .3).lerp(new THREE.Color(.55, .58, .62), cover * .6);
  }
  function postSize() {
    renderer.getDrawingBufferSize(_bs); rt.setSize(_bs.x, _bs.y); postU.uRes.value.copy(_bs);
  }
  function setPost(on) { postOn = on; localStorage.setItem('emberhollow-post', on ? '1' : '0'); resize(); }
  function resize() {
    const r = cv.parentElement.getBoundingClientRect(); dpr = window.devicePixelRatio || 1;
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    if (!userZoom) zoom = H < 500 ? 5 : 4;
    // the pixel look: the world is drawn small and blown up with hard edges. Chunky draws about 360 rows in every view
    // (the overhead look, carried into the close views); fine keeps the close views at about 720 rows
    // zoomed out past the middle the overhead view gets more rows (up to about 650 at the furthest), so the blocks shrink
    // with everything else instead of turning crunchy
    const rows = view === 'iso' ? 360 * Math.max(1, ZOOMS[zoom] / 6.1) : 360;
    let ps = !pixel ? 1 / dpr : pixel === 2 ? Math.max(rows > 360 ? 1 : 2, Math.round(H * dpr / rows)) : Math.max(1, Math.round(H * dpr / (view === 'iso' ? rows * 2 : 720))); // (fine: blocks half the size of chunky)
    // chunky in a close view (with the finishing pass on): draw at about half the block size and let the finishing pass
    // make the blocks, only where things are near (see uChunk in the post shader). The blocks are a little smaller than
    // the overhead view's (about 500 rows), which reads better that close up
    postU.uChunk.value = 1;
    if (pixel === 2 && view !== 'iso' && postOn) { ps = Math.max(2, Math.round(H * dpr / 500)); const fps = Math.max(1, Math.round(ps / 2)); postU.uChunk.value = Math.max(2, Math.round(ps / fps)); ps = fps; }
    renderer.setPixelRatio(1); renderer.setSize(Math.ceil(W * dpr / ps), Math.ceil(H * dpr / ps), false); postSize();
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    fxc.width = Math.round(W * dpr); fxc.height = Math.round(H * dpr);
    const hh = ZOOMS[zoom], hw = hh * W / H;
    Object.assign(ocam, { left: -hw, right: hw, top: hh, bottom: -hh }); ocam.updateProjectionMatrix();
    pcam.aspect = W / H; camKey = ''; pcam.updateProjectionMatrix();
    // the sun's shadows only need to cover what the overhead view can see, plus a margin for long evening shadows cast
    // from just off screen: zoomed in that is a much smaller square than the old fixed 36 tiles, so far fewer things are
    // drawn into the shadow map each frame. A phone gets a smaller map too (the square is smaller, so it stays as sharp)
    { const hh = ZOOMS[zoom], half = Math.min(18 + SH_SNAP, Math.hypot(hh * 1.75, hh * W / H) + 2.5 + (cheapShadows ? SH_SNAP : 0)), ms = touchy || H < 500 ? 1024 : 2048;
      Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half }); sun.shadow.camera.updateProjectionMatrix();
      if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } }
  }
  // (your zoom is remembered for next time)
  function setZoom(z) { zoom = Math.max(1, Math.min(6, z)); userZoom = true; try { localStorage.setItem('emberhollow-zoom', zoom); } catch (e) { /* blocked */ } resize(); }
  // zooming in a close view moves the camera nearer your shoulder (or further back)
  function zoomBy(d) {
    if (view === 'iso') { setZoom(zoom + d); return; }
    tpDist = Math.max(1.8, Math.min(8, tpDist - d * .6)); localStorage.setItem('emberhollow-tpdist', tpDist.toFixed(2));
  }
  // where the close cameras sit: just behind and to the right of your head, or in it
  const _cd = new V3(), _cr = new V3(), _ch = new V3();
  // ---------- talking to someone ----------
  // Up close, a conversation takes over the camera for a moment: in first person you turn to look the speaker in the
  // face and the view narrows on them; over the shoulder the camera swings round to a two-shot (you in the foreground on
  // the left, them beyond you), and black bars close in from the top and bottom. It all eases back when you are done.
  let convoK = 0, convoM = null, convoWas = false;
  const _ph = new V3(), _nh = new V3(), _cdir = new V3(), _crt = new V3(), _cpos = new V3(), _clk = new V3(), _cfw = new V3();
  // The part of the view you can actually see: the side panel (the inventory and the rest) covers the bottom of a tall
  // screen or the right of a wide one when it is open. The picture itself stays put when it opens; the dot moves to the
  // middle of what is left, F picks what is under it, and the talking camera turns so the face lands on it.
  let camFov = 68, camKey = '';
  function viewMid() {
    const cr = cv.getBoundingClientRect(), side = $('#side'); let l = cr.left, t = cr.top, r = cr.right, b = cr.bottom;
    if (side && !document.body.classList.contains('closed')) {
      const sr = side.getBoundingClientRect();
      if (sr.width >= cr.width * .9 && sr.top > t + 40 && sr.top < b) b = sr.top;
      else if (sr.height >= cr.height * .9 && sr.left > l + 40 && sr.left < r) r = sr.left;
    }
    return { x: (l + r) / 2, y: (t + b) / 2, ox: (l + r) / 2 - (cr.left + cr.right) / 2, oy: (t + b) / 2 - (cr.top + cr.bottom) / 2 };
  }
  function applyCam(vm) {
    const key = camFov.toFixed(2) + ',' + W + ',' + H;
    if (key === camKey) return; camKey = key;
    pcam.aspect = W / H; pcam.fov = camFov; pcam.updateProjectionMatrix();
  }
  // how far the dot sits from the middle of the picture, as angles: [to the right, upward]
  function dotAngles() {
    const vm = viewMid(), t = Math.tan(camFov * Math.PI / 360);
    return [Math.atan(vm.ox / (W / 2) * t * (W / H)), Math.atan(-vm.oy / (H / 2) * t)];
  }
  function convoCam(dt) {
    const d = UI.dlg, n = d && d.npc, m = n && models.get(n), on = !!(m && m.head && !G.paused);
    if (on) convoM = m;
    // starting to talk in a close view puts away the inventory and the rest of the side panel, so the two of you are
    // framed in the middle of the whole screen
    if (on && !convoWas && view !== 'iso' && !document.body.classList.contains('closed')) UI.setPanel(false, true);
    convoWas = on;
    convoK += ((on ? 1 : 0) - convoK) * Math.min(1, dt * 4.5);
    document.body.classList.toggle('convo', on);
    // narrow a little toward them (less on a tall phone screen, which is already narrow side to side)
    const asp = Math.min(1.6, W / H), fov = 68 - convoK * (view === 'first' ? 6 + 12 * asp : 4 + 8 * asp);
    camFov = fov;
    if (convoK < .002 || !convoM || !convoM.head) { if (!on) convoM = null; return; }
    convoM.head.localToWorld(_nh.set(0, .12, 0));
    if (view === 'first') {
      // turn your head to the speaker's face (this is where you are left looking afterwards, too)
      if (!on) return;
      // (aimed a little off the middle when the panel is open, so the face sits on the dot)
      const dx = _nh.x - pcam.position.x, dy = _nh.y - pcam.position.y, dz = _nh.z - pcam.position.z, k = Math.min(1, dt * 6), [ah, av] = dotAngles();
      let a = Math.atan2(-dz, -dx) - ah - camYaw; a = Math.atan2(Math.sin(a), Math.cos(a)); yawGoal = null; setYaw(camYaw + a * k);
      camPitch += (Math.atan2(dy, Math.hypot(dx, dz)) - av - camPitch) * k;
      return;
    }
    // over the shoulder: from behind you and to your right, looking past you at them
    const pm = models.get(P); if (!pm || !pm.head) return;
    pm.head.localToWorld(_ph.set(0, .12, 0));
    _cdir.set(_nh.x - _ph.x, 0, _nh.z - _ph.z); if (_cdir.lengthSq() < 1e-4) return; _cdir.normalize();
    _crt.set(-_cdir.z, 0, _cdir.x);
    if (on) { P.yaw = Math.atan2(_cdir.x, _cdir.z); P.dir = dirOf(_cdir.x, _cdir.z, P.dir); }
    const inB = World.buildings.find(b => b.tiles.has(World.idx(Math.round(_ph.x), Math.round(_ph.z))));
    for (const s of [1, .75, .5, .3]) {
      const narrow = W / H < 1; // a tall phone screen: stand further back so you don't fill half the picture
      _cpos.copy(_ph).addScaledVector(_cdir, (narrow ? -1.75 : -1.3) * s).addScaledVector(_crt, (narrow ? .55 : .75) * s); _cpos.y += narrow ? .2 : .12;
      const tx = Math.round(_cpos.x), tz = Math.round(_cpos.z);
      if (World.get(tx, tz) !== T.WALL && (!inB || inB.tiles.has(World.idx(tx, tz)))) break;
    }
    _clk.copy(_nh).addScaledVector(_crt, -.15); _clk.y -= .08;
    // blend from where the camera would be to the two-shot
    pcam.getWorldDirection(_cfw); const nt = _cfw.multiplyScalar(6).add(pcam.position);
    const e = convoK * convoK * (3 - 2 * convoK);
    pcam.position.lerp(_cpos, e); nt.lerp(_clk, e); pcam.lookAt(nt);
    // turned a little so the pair sit in the middle of the uncovered part of the screen
    const [ah, av] = dotAngles(); pcam.rotateY(ah * e); pcam.rotateX(-av * e);
  }
  // From above, the one you are talking to appears in a little framed portrait at the left of the conversation box: the
  // same person, drawn again close up, so you see them blink, look about and talk.
  const portCam = new THREE.PerspectiveCamera(30, 1, .05, 40), PORT_BG = new THREE.Color(0x2e2822), _pv = new V3();
  function drawPortrait() {
    const d = UI.dlg, n = d && d.npc, m = n && models.get(n), box = $('#dialog');
    const on = !!(view === 'iso' && m && m.head && box && !box.hidden);
    if (box) box.classList.toggle('withface', on);
    if (!on) return;
    const r = box.getBoundingClientRect(), cr = cv.getBoundingClientRect(), k = cv.width / cr.width, sz = 88;
    const sx = r.left + 3 + 8 - cr.left, sy = r.top + 3 + 8 - cr.top;
    const x = Math.round(sx * k), w = Math.round(sz * k), y = Math.round(cv.height - (sy + sz) * k);
    // held steady on them: aimed at a point fixed above their feet at face height (not at the head itself, which sways,
    // nods and leans as they talk), and eased toward it rather than following every movement
    m.head.localToWorld(_pv.set(0, .11, 0));
    const ps = m.portSt && m.portSt.n === n ? m.portSt : (m.portSt = { n, h: _pv.y - m.root.position.y, yaw: m.yaw, x: m.root.position.x, z: m.root.position.z });
    let dy = m.yaw - ps.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ps.yaw += dy * .08;
    ps.x += (m.root.position.x - ps.x) * .1; ps.z += (m.root.position.z - ps.z) * .1;
    _pv.set(ps.x, m.root.position.y + ps.h, ps.z);
    // seen from a little to the speaker's right, so in the picture they face toward the words (to the right), the way
    // they face you
    const fa = .62, fx = Math.sin(ps.yaw), fz = Math.cos(ps.yaw), rx = -Math.cos(ps.yaw), rz = Math.sin(ps.yaw);
    portCam.position.set(_pv.x + (fx * Math.cos(fa) + rx * Math.sin(fa)) * .9, _pv.y + .04, _pv.z + (fz * Math.cos(fa) + rz * Math.sin(fa)) * .9);
    portCam.lookAt(_pv.x + fx * .09, _pv.y - .02, _pv.z + fz * .09); // the middle of the face, which is forward of the head's middle
    const pm = models.get(P), bg = scene.background, fog = scene.fog, clip = renderer.clippingPlanes;
    if (pm && pm !== m) pm.root.visible = false;
    scene.background = PORT_BG; scene.fog = null;
    renderer.setRenderTarget(null); renderer.setScissorTest(true); renderer.setScissor(x, y, w, w); renderer.setViewport(x, y, w, w);
    renderer.render(scene, portCam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, cv.width, cv.height);
    scene.background = bg; scene.fog = fog; renderer.clippingPlanes = clip; if (pm) pm.root.visible = true;
  }
  function placeClose(px, py, pz) {
    cam = pcam;
    const c = Math.cos(camYaw), s = Math.sin(camYaw), cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    _cd.set(-c * cp, sp, -s * cp); _cr.set(s, 0, -c);
    let side = 0;
    if (view === 'first') { _ch.set(px - c * .1, py + 1.16 * PEOPLE_K, pz - s * .1); pcam.position.copy(_ch); }
    else {
      const inB = World.buildings.find(b => b.tiles.has(World.idx(Math.round(px), Math.round(pz))));
      side = W / H < 1 ? .3 : .5;
      _ch.set(camTarget.x, camTarget.y + 1.35 * PEOPLE_K, camTarget.z);
      // walk back from your head towards where the camera wants to be, and stop before a wall (or, indoors, before
      // leaving the room or rising into the rafters)
      const want = inB ? Math.min(tpDist, 3) : tpDist, top = inB ? WALL_H + .35 + (inB.level || 0) : 99;
      let ok = 0;
      for (let t = .1; t <= want + .001; t += .1) {
        const x = _ch.x - _cd.x * t + _cr.x * side * t / want, y = _ch.y - _cd.y * t, z = _ch.z - _cd.z * t + _cr.z * side * t / want;
        const tx = Math.round(x), tz = Math.round(z), tt = World.get(tx, tz);
        if (tt === T.WALL && y < WALL_H + 1.4) break;
        if (inB && (!inB.tiles.has(World.idx(tx, tz)) || y > top)) break;
        ok = t;
      }
      ok = Math.max(.35, ok - .2);
      camDist = ok < camDist ? ok : camDist + (ok - camDist) * .08;
      const f = camDist / want;
      pcam.position.copy(_ch).addScaledVector(_cd, -camDist).addScaledVector(_cr, side * f);
      const g = heightAt(pcam.position.x, pcam.position.z) + .35; if (pcam.position.y < g) pcam.position.y = g;
    }
    pcam.lookAt(_ch.x + _cd.x * 20 + _cr.x * side, _ch.y + _cd.y * 20, _ch.z + _cd.z * 20 + _cr.z * side);
  }
  // a push on the stick or the keys, turned into a way to walk: in the close views, relative to where the camera faces
  function closeDir(dx, dy) {
    const c = Math.cos(camYaw), s = Math.sin(camYaw), l = Math.hypot(dx, dy) || 1, push = Math.min(1, Math.hypot(dx, dy) / 40);
    return [(s * dx + c * dy) / l * push, (-c * dx + s * dy) / l * push];
  }
  // first person: the mouse (on a computer) and the F key
  // Alt is an on/off switch: tap it for a pointer (for the menus), tap it again to look round with the mouse again.
  // Nothing else takes the mouse back, and taking it back leaves your view where it was
  let altFree = false, lockTry = 0, softMX = -1, softMY = -1, lockedAt = 0, edgeArmed = true;
  const freeMouse = () => { altFree = true; if (locked()) document.exitPointerLock(); };
  // Some windows (the browser built into the Claude app, for one) don't let a page hold the mouse. There the camera
  // follows the mouse as it moves, with no button held, the cursor is hidden, and resting it near an edge of the screen
  // keeps turning that way.
  let canLock = !(document.featurePolicy && document.featurePolicy.allowsFeature && !document.featurePolicy.allowsFeature('pointer-lock'));
  const softLook = () => view === 'first' && !canLock && finePointer() && !altFree && !UI.dlg && !UI.mode && !G.paused;
  document.addEventListener('pointerlockchange', () => { if (locked()) lockedAt = performance.now(); });
  const mouseLooks = () => view === 'first' && (locked() || softLook());
  const finePointer = () => matchMedia('(pointer: fine)').matches && !(navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches);
  const locked = () => document.pointerLockElement === cv;
  function lockMouse() {
    const no = e => { if (e && e.name === 'SecurityError' && /not valid|permission|policy|sandbox/i.test(e.message || '')) canLock = false; };
    try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(no); } catch (e) { no(e); }
  }
  // the thing you would use with F: whatever is under the crosshair if it is close, otherwise the nearest usable thing
  // ahead of you
  function fpTarget() {
    const vm = viewMid(), [cx, cy] = tileAt(vm.x, vm.y);
    const ok = (x, y) => { if (!clearLine(P.x, P.y, x, y)) return null; const o = optionsAt(x, y), f = o[0]; return f && f.label !== 'Walk here' ? f : null; };
    const who = (x, y) => G.npcs.some(n => n.x === x && n.y === y), cd = Math.hypot(cx - P.x, cy - P.y);
    if (cd <= 3 || (cd <= 3.1 && who(cx, cy))) { const f = ok(cx, cy); if (f) return { x: cx, y: cy, opt: f }; }
    // someone to talk to a few tiles off, near the middle of the view
    { const fx = -Math.cos(camYaw), fz = -Math.sin(camYaw); let bn = null, bs = 1e9;
      for (const n of G.npcs) { const dx = n.x - P.x, dz = n.y - P.y, d = Math.hypot(dx, dz); if (d < 1 || d > 3.1) continue;
        const dot = (dx * fx + dz * fz) / d; if (dot < .93) continue; const sc = d - dot * 3; if (sc < bs) { const f = ok(n.x, n.y); if (f) { bs = sc; bn = { x: n.x, y: n.y, opt: f }; } } }
      if (bn && !(Math.hypot(cx - P.x, cy - P.y) <= 2.3 && ok(cx, cy))) return bn; }
    const fx = -Math.cos(camYaw), fz = -Math.sin(camYaw); let best = null, bs = 1e9;
    for (let y = P.y - 2; y <= P.y + 2; y++) for (let x = P.x - 2; x <= P.x + 2; x++) {
      const dx = x - P.x, dz = y - P.y, d = Math.hypot(dx, dz); if (d > 2.3 || (!dx && !dz)) continue;
      const dot = (dx * fx + dz * fz) / d; if (dot < .45) continue;
      const f = ok(x, y); if (!f) continue;
      const sc = d - dot * 1.2; if (sc < bs) { bs = sc; best = { x, y, opt: f }; }
    }
    return best;
  }
  // F in first person: use the thing in front of you (a monster in front is swung at instead, by the fight code)
  function fpUse() { const t = fpTarget(); if (!t || t.opt.label === 'Attack') return false; t.opt.fn(); return true; }
  function setView(v) {
    if (!VIEWS.includes(v) || !P) return;
    const was = view; view = v; localStorage.setItem('emberhollow-view', v);
    // first person looks the way you were facing
    if (v === 'first' && was !== 'first') { const fy = P.free && P.yaw != null ? P.yaw : dirYaw(P.dir); yawGoal = null; setYaw(Math.atan2(-Math.cos(fy), -Math.sin(fy))); }
    if (v !== 'iso') camPitch = v === 'first' ? -.12 : -.2;
    cam = v === 'iso' ? ocam : pcam;
    if (v !== 'first' && locked()) document.exitPointerLock();
    if (v === 'first' && finePointer() && !altFree) lockMouse();
    if (v === 'first') { const lb = $('#hover'); if (lb) lb.innerHTML = ''; }
    resize(); syncViewUi();
    if (typeof Combat !== 'undefined' && Combat.on !== (v !== 'iso')) Combat.set(v !== 'iso');
    msg('View: from above. Fights go tick by tick (classic), and Auto-fight is off.', 'dim');
  }
  function syncViewUi() {
    const b = $('#viewbtn'); if (b) b.hidden = VIEWS.length < 2; if (b) { b.textContent = { iso: 'Iso', third: '3rd', first: '1st' }[view]; b.title = 'View: ' + { iso: 'from above (classic fights)', third: 'over the shoulder (action fights)', first: 'first person (action fights)' }[view] + '. Tap or V to change.'; }
    document.body.classList.toggle('view-first', view === 'first'); document.body.classList.toggle('view-close', view !== 'iso');
  }
  function setPixel(k) { pixel = +k; localStorage.setItem('emberhollow-pixel', ['0', 'fine', '1'][pixel]); resize(); }
  const _v = new V3();
  function toScreen(x, y, z) { _v.set(x, y, z).project(cam); if (_v.z > 1) return [-1e5, -1e5]; return [(_v.x + 1) / 2 * W * dpr, (1 - _v.y) / 2 * H * dpr]; }
  const pxPerTile = () => H * dpr / (2 * ZOOMS[zoom]);

  // ---------- lights that follow the action ----------
  // enough lights for every lamp, window and fire in sight even zoomed right out (no shadows, so each is cheap)
  const pool = []; for (let i = 0; i < 32; i++) { const l = new THREE.PointLight(0xff9040, 0, 5, 1.2); scene.add(l); pool.push(l); }
  // the few lamps and fires nearest you in first and third person also cast shadows: posts, people and furniture
  // throw shadows away from the flame that sway with its flicker. These lights stay in the scene all the time (adding or
  // removing a shadow light would rebuild every shader), and one with nothing to light skips its shadow pass
  // In the overhead view the nearest two or three lamps (and fires) after dark cast shadows: a lantern post throws the
  // shadow of its post, and you and the villagers throw shadows as you walk through the light. The lantern's own frame
  // is closer to the light than the shadow camera's near plane, so it does not black out the ground under the lamp.
  // (switched off: lamps light the ground round them but cast no shadows. Set a number here to bring them back)
  const SHADOWS = 0, shadowLights = [];
  for (let i = 0; i < SHADOWS; i++) {
    const l = new THREE.PointLight(0xff9040, 0, 6, 1.2); l.castShadow = true;
    // a finer map, a softer edge and more lift off the surface: hillsides that face away from a lamp at a slant would
    // otherwise catch stripes and speckles of their own shadow
    l.shadow.mapSize.set(512, 512); l.shadow.bias = -.012; l.shadow.normalBias = .09; l.shadow.radius = 5; l.shadow.camera.near = .3; l.shadow.camera.far = 9;
    l.shadow.autoUpdate = false; l.shadow.intensity = 0; l.userData.src = null; l.userData.fade = 0; scene.add(l); shadowLights.push(l);
  }
  let lightT = 0; const _sv = new V3();
  function placeLights(now, px, pz) {
    const lamps = !deep() && sky.night > .05, dt = Math.min(.1, Math.max(0, (now - (lightT || now)) / 1000)); lightT = now;
    // (up close you see much further, so lamps light their surroundings from further away; each light fades in with
    // distance, so none switches on suddenly as you walk up)
    // (zoomed out you see further, so lamps further off are lit too: everything on screen glows, none pops on at the edge)
    const reach = view === 'iso' ? Math.max(17, ZOOMS[zoom] * 2.4 + 4) : 34;
    const dist2 = s => (s[0] - px) ** 2 + (s[2] - pz) ** 2;
    // a light inside a building (candles, hearths) counts as much further off unless you are in that building: you cannot see
    // in from the street, so the lamps and fires outside get the lights first
    const bOf = s => { if (s.ib === undefined) s.ib = typeof bldAt === 'function' ? bldAt(Math.round(s[0]), Math.round(s[2])) || null : null; return s.ib; };
    const myB = typeof bldAt === 'function' ? bldAt(Math.round(px), Math.round(pz)) : null;
    // and one off the edge of the screen (with a margin, as its light spills onto the screen) comes after those in sight
    const seen = s => { _sv.set(s[0], s[1], s[2]).project(cam); return Math.abs(_sv.x) < 1.35 && Math.abs(_sv.y) < 1.35 && _sv.z < 1; };
    const rank = (s, d) => (bOf(s) && bOf(s) !== myB ? d * 9 + 4000 : d) + (seen(s) ? 0 : 20000);
    const near = LIGHT_SRC.filter(s => !s[5] || lamps).map(s => [s, dist2(s)]).filter(a => a[1] < reach * reach).map(a => (a.push(rank(a[0], a[1])), a)).sort((a, b) => a[2] - b[2]);
    let i = 0; const slots = pool.length - (!deep() && sky.night > .2 ? 1 : 0) - (deep() ? 1 : 0);
    // (the lights fade out towards the nearest outdoor light that missed out on one, so none switches on with a jump)
    const edgeD = Math.min(reach, ...near.slice(slots).filter(a => a[2] < 4000).map(a => Math.sqrt(a[1])));
    if (!deep() && sky.night > .2) { const l = pool[i++]; l.color.set(0xffc890); l.intensity = sky.night * 1.4; l.distance = 6; l.position.set(px + .4, 2.2, pz + .4); }
    if (deep()) { const l = pool[i++]; l.color.set(0xffd0a0); l.intensity = 2.4; l.distance = 9; l.position.set(px + .6, 2.6, pz + .6); }
    // Which lamps cast shadows: the nearest few within 14 tiles, but a lamp that already has a shadow keeps it until
    // another is clearly nearer (no flicking back and forth as you walk between two). Each lamp stays on the same
    // shadow light the whole time it has one, so no light ever shows a shadow drawn for a different lamp; a shadow
    // fades in when its lamp gets one and fades out before the light is handed to another lamp.
    const held = new Set(shadowLights.map(l => l.userData.src).filter(Boolean));
    const want = new Set(near.filter(([, d]) => d < 196).map(([s, d]) => [s, Math.sqrt(d) - (held.has(s) ? 2 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, SHADOWS).map(a => a[0]));
    for (const l of shadowLights) { const src = l.userData.src;
      if (src && (want.has(src) && near.some(a => a[0] === src))) l.userData.fade = Math.min(1, l.userData.fade + dt * 2.5);
      else if (src) { l.userData.fade = Math.max(0, l.userData.fade - dt * 3); if (l.userData.fade === 0) l.userData.src = null; } }
    for (const s of want) if (!shadowLights.some(l => l.userData.src === s)) { const l = shadowLights.find(l => !l.userData.src); if (!l) break; l.userData.src = s; l.userData.fade = 0; l.position.set(s[0], s[1], s[2]); l.shadow.needsUpdate = true; }
    const lightOf = s => {
      const base = s[4] * (1 + Math.sin(now / 90 + s[0]) * .08 + Math.sin(now / 37 + s[2]) * .04) * (deep() ? 1.3 : s[5] ? sky.night * 1.6 : .8 + sky.night * 1.6);
      return base * Math.max(0, Math.min(1, (edgeD - Math.sqrt(dist2(s))) / 6));
    };
    // the shadow lights: a lamp with a shadow is the strongest light round it (more so as its shadow fades in), so the
    // shadows of its post and of people read clearly
    for (const l of shadowLights) { const s = l.userData.src, f = l.userData.fade;
      if (!s) { l.intensity = 0; l.shadow.intensity = 0; continue; }
      l.color.set(s[3]); l.position.set(s[0], s[1], s[2]); l.distance = (deep() ? 6 : 4 + sky.night * 2.5) + (s[5] ? 1.5 * f : 0);
      l.intensity = lightOf(s) * (s[5] ? 1 + .5 * f : 1);
      // never pitch black: the moon and the other lamps still reach into a lamp's shadow, so long shadows thrown across
      // a hillside read as soft shade rather than hard black wedges
      l.shadow.intensity = f * .7; }
    // every other lamp near enough gets a plain light
    for (const [s] of near) { if (i >= pool.length) break; if (shadowLights.some(l => l.userData.src === s)) continue;
      // (the lamps lit after dark burn brighter and reach further than candles and fires, so a town's lamps show from afar)
      const l = pool[i++]; l.color.set(s[3]); l.intensity = lightOf(s) * (s[5] ? 1.9 : 1); l.distance = (deep() ? 6 : 4 + sky.night * 2.5) + (s[5] ? 2 : 0); l.position.set(s[0], s[1], s[2]); }
    // your own glow after dark dims while you stand in a lamp's light, so it does not wash out the lamp's shadows
    if (!deep() && sky.night > .2) { let k = 1;
      for (const l of shadowLights) if (l.userData.src && l.userData.src[5]) { const d = Math.sqrt((l.position.x - px) ** 2 + (l.position.z - pz) ** 2); k = Math.min(k, 1 - l.userData.fade * (1 - Math.min(1, .35 + Math.max(0, d - 1.5) * .2))); }
      pool[0].intensity *= k; }
    for (; i < pool.length; i++) pool[i].intensity = 0;
    // a lamp's shadows only change as people walk through its light, so the lit ones take turns redrawing theirs, one
    // a frame, rather than all of them every frame
    const lit = shadowLights.filter(l => l.userData.src); if (lit.length) lit[shadowTurn++ % lit.length].shadow.needsUpdate = true;
  }
  let shadowTurn = 0;

  // ---------- particles, splats and other flat effects (drawn on a 2D layer over the 3D view) ----------
  const parts = [];
  const PK = {
    wood: { cols: ['#c9a26b', '#8a5a2b', '#e0c08a'], vy: [2.2, 4], vx: 1.6, g: 12, life: .55, oy: .5 },
    leaf: { cols: ['#58a548', '#3f8a35', '#7fba5f'], vy: [.5, 1.6], vx: 1.2, g: 2, life: 1.2, oy: 1.1 },
    rock: { cols: ['#9d9893', '#d0ccc6', '#fff2b0'], vy: [2.5, 4.5], vx: 2, g: 14, life: .45, oy: .3 },
    water: { cols: ['#d8ecff', '#ffffff', '#9fd0ff'], vy: [1.6, 3], vx: 1, g: 11, life: .6, oy: -.1 },
    spark: { cols: ['#ffb347', '#fff2a0', '#ff7a2a'], vy: [2.5, 4.5], vx: 2.2, g: 13, life: .45, oy: .6 },
    steam: { cols: ['rgba(255,255,255,.75)', 'rgba(230,230,230,.6)'], vy: [.5, 1], vx: .25, g: -.2, life: 1.2, oy: .8, size: 2 },
    level: { cols: ['#ffe14a', '#fff6c0', '#ffb347'], vy: [2, 4], vx: 2, g: 1.5, life: 1.3, oy: .6 },
    puff: { cols: ['#e8e4dc', '#c9c4bc', '#f4f1ea'], vy: [.4, 1], vx: .9, g: -.5, life: .7, oy: .3, size: 2 },
    stun: { cols: ['#ffe14a', '#fff6c0'], vy: [.2, .6], vx: 1.2, g: 0, life: 1.1, oy: 1.5 },
    // rain landing: a faint grey flick on the ground, a brighter splash on water
    drip: { cols: ['rgba(130,136,144,.2)', 'rgba(145,150,158,.17)', 'rgba(120,126,136,.18)'], vy: [.6, 1.2], vx: .5, g: 10, life: .24, oy: .02, size: 1 },
    dripwet: { cols: ['rgba(200,214,232,.4)', 'rgba(225,232,242,.36)', 'rgba(180,198,222,.36)'], vy: [.7, 1.4], vx: .55, g: 10, life: .28, oy: .02, size: 1 },
    smoke: { cols: ['rgba(200,200,205,.55)', 'rgba(170,170,180,.5)', 'rgba(225,225,230,.45)'], vy: [.35, .6], vx: .12, g: -.05, life: 2.6, oy: 0, size: 3 },
  };
  function burstAt(x, y, z, kind, n, col) {
    const k = PK[kind]; if (!k) return;
    for (let i = 0; i < n; i++) {
      const life = k.life * (.7 + Math.random() * .6), a = Math.random() * 6.283, sp = Math.random() * k.vx;
      parts.push({ x: x + (Math.random() - .5) * .3, y: y + k.oy, z: z + (Math.random() - .5) * .3, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: k.vy[0] + Math.random() * (k.vy[1] - k.vy[0]), g: k.g, life, max: life, col: col && Math.random() < .5 ? col : k.cols[Math.floor(Math.random() * k.cols.length)], size: k.size || 1 });
    }
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  }
  function burst(tx, ty, kind, n, col) { burstAt(tx, heightAt(tx, ty), ty, kind, n, col); }
  // a prayer at work: while one is on, a soft ring of light at your feet with six slow-turning arcs round it, and motes
  // drifting up, in the prayer's colour (PRAYER_COL). With more than one on, the colour moves from one to the next.
  // Turning a prayer on sends up a little burst. It fades in and out rather than popping.
  PK.pray = { cols: ['#ffffff'], vy: [.45, .85], vx: .12, g: -.35, life: 1.4, oy: .05, size: 1.4 };
  PK.prayon = { cols: ['#ffffff'], vy: [1.2, 2.4], vx: .9, g: 1, life: .9, oy: .3, size: 1.5 };
  const amat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false });
  const aura = new THREE.Group(), auraGlow = new THREE.Mesh(new THREE.RingGeometry(.2, .5, 32).rotateX(-Math.PI / 2), amat()), auraArcs = new THREE.Group(), arcMat = amat();
  for (let i = 0; i < 6; i++) auraArcs.add(new THREE.Mesh(new THREE.RingGeometry(.53, .59, 8, 1, i * Math.PI / 3 + .14, Math.PI / 3 - .28).rotateX(-Math.PI / 2), arcMat));
  aura.add(auraGlow, auraArcs); aura.renderOrder = 4; aura.visible = false; scene.add(aura);
  let auraK = 0, auraNext = 0, auraLast = 0; const auraCol = new THREE.Color();
  function prayAura(now, dt, x, y, z) {
    const ids = P.prayers || [], want = ids.length ? 1 : 0;
    auraK += (want - auraK) * Math.min(1, dt * 5); if (auraK < .01 && !want) { aura.visible = false; auraLast = 0; return; }
    if (ids.length) { const pr = PRAYER_BY[ids[Math.floor(now / 1600) % ids.length]]; auraCol.lerp(new THREE.Color(PRAYER_COL[pr.stat] || '#ffffff'), Math.min(1, dt * 4)); }
    aura.visible = true; aura.position.set(x, y + .04, z); auraArcs.rotation.y += dt * .7;
    auraGlow.material.color.copy(auraCol); arcMat.color.copy(auraCol);
    auraGlow.material.opacity = auraK * (.3 + .1 * Math.sin(now / 420)); arcMat.opacity = auraK * .9;
    const hex = '#' + auraCol.getHexString(); PK.pray.cols = [hex, '#ffffff']; PK.prayon.cols = [hex, '#ffffff'];
    if (ids.length > auraLast) burstAt(x, y, z, 'prayon', 18); auraLast = ids.length;
    if (want && now > auraNext) { auraNext = now + 170; const a = Math.random() * 6.283; burstAt(x + Math.cos(a) * .42, y, z + Math.sin(a) * .42, 'pray', 1); }
  }
  // the particles are square points in the 3D scene (not on the flat layer over it), so a house in front hides the
  // smoke from a chimney behind it
  const PMAX = 1000, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 4), pSz = new Float32Array(PMAX);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  pGeo.setAttribute('aCol', new THREE.BufferAttribute(pCol, 4).setUsage(THREE.DynamicDrawUsage));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSz, 1).setUsage(THREE.DynamicDrawUsage));
  const pMat = new THREE.ShaderMaterial({ uniforms: { uH: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 aCol; attribute float aSize; uniform float uH; varying vec4 vC; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * projectionMatrix[1][1] * uH * .5 / (isOrthographic ? 1.0 : max(.3, -mv.z)), 1.0, 64.0); vC = aCol; }',
    fragmentShader: 'varying vec4 vC; void main() { gl_FragColor = vC; }' });
  const pPts = new THREE.Points(pGeo, pMat); pPts.frustumCulled = false; pPts.renderOrder = 5; scene.add(pPts); pGeo.setDrawRange(0, 0);
  const rgbaOf = new Map(), rgba = c => {
    let v = rgbaOf.get(c); if (v) return v;
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (m) { const n = m[1].split(',').map(Number); v = [n[0] / 255, n[1] / 255, n[2] / 255, n[3] == null ? 1 : n[3]]; }
    else { let h = c.replace('#', ''); if (h.length === 3) h = h.replace(/./g, x => x + x); const n = parseInt(h.slice(0, 6), 16); v = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; }
    rgbaOf.set(c, v); return v;
  };
  const fx = { click: null };
  let hover = null;
  const hoverMesh = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new V3(-.5, 0, -.5), new V3(.5, 0, -.5), new V3(.5, 0, .5), new V3(-.5, 0, .5)]), new THREE.LineBasicMaterial({ color: 0xfff0be, transparent: true, opacity: .7 }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .38, 24), new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: .85, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(hoverMesh, ring);

  // the red ground marks for monsters' wind-up moves: an outline of where the blow lands and a fill that grows to meet it
  // (a circle, a wedge in front of the monster, or a long strip from it), all lying flat, pointing along +z before turning
  const windMarks = [], RING = new THREE.RingGeometry(.92, 1, 40).rotateX(-Math.PI / 2), DISC = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const STRIP = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), SECTORS = {};
  const sector = arc => SECTORS[arc] || (SECTORS[arc] = new THREE.CircleGeometry(1, 24, -Math.PI / 2 - arc / 2, arc).rotateX(-Math.PI / 2));
  function windMark(i) {
    if (!windMarks[i]) {
      const mat = o => new THREE.MeshBasicMaterial({ color: 0xff3a1c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const g = new THREE.Group(), base = new THREE.Mesh(DISC, mat(.16)), ring = new THREE.Mesh(RING, mat(.8)), fill = new THREE.Mesh(DISC, mat(.34));
      base.renderOrder = 2; ring.renderOrder = fill.renderOrder = 3; g.add(base, fill, ring); scene.add(g); windMarks[i] = { g, base, ring, fill };
    }
    return windMarks[i];
  }
  function showWind(mk, w, u, now) {
    const mv = w.mv, sh = mv.shape, sx = Math.sin(w.yaw), sz = Math.cos(w.yaw), far = sh === 'line' ? mv.len : (w.r || mv.r);
    // lie just above the highest ground under the shape
    let gy = heightAt(w.x, w.y); for (const k of [.5, 1]) for (const o of sh === 'circle' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[sx, sz]]) gy = Math.max(gy, heightAt(w.x + o[0] * far * k, w.y + o[1] * far * k));
    mk.g.visible = true; mk.g.position.set(w.x, gy + .12, w.y); mk.g.rotation.y = sh === 'circle' ? 0 : w.yaw;
    const geo = sh === 'circle' ? DISC : sh === 'cone' ? sector(mv.arc) : STRIP;
    mk.base.geometry = mk.fill.geometry = geo; mk.ring.visible = sh === 'circle';
    if (sh === 'line') { mk.base.scale.set(mv.w, 1, mv.len); mk.fill.scale.set(mv.w, 1, Math.max(.01, mv.len * u)); }
    else { const R = w.r || mv.r; mk.base.scale.setScalar(R); mk.fill.scale.setScalar(Math.max(.01, R * u)); mk.ring.scale.setScalar(R); }
    const blink = u > .75 ? Math.abs(Math.sin(now / 45)) : 0;
    mk.ring.material.opacity = .8 - blink * .3; mk.base.material.opacity = .16 + blink * .14;
  }
  // Where to draw someone walking. The game moves people a tile at a time; drawn straight from tile to tile they snap
  // between eight headings and slide round corners. So the route is laid out as one line (the tiles just walked, the
  // ones this tick and the ones still to come) and the drawn spot is the average of that line a little behind and a
  // little ahead: straight runs stay straight, corners and kinks become curves, and it still ends right on the tile.
  // The heading comes from the same curve, so the body turns as it walks round things. A short follow hides the small
  // jump when a new route is picked mid-walk.
  const WALK_W = .7;
  function entPos(e, t) {
    if (e.free && e !== P) return [e.fx, e.fy]; // a monster in action combat, between the tiles
    const tr = e.trail;
    if (e._wTr !== tr) { // a new tick: keep the tiles just walked, forget them once you stand still or jump
      const old = e._wTr, h = e._wHist || (e._wHist = []);
      if (old && old.length > 1 && tr.length && Math.abs(old[old.length - 1][0] - tr[0][0]) + Math.abs(old[old.length - 1][1] - tr[0][1]) === 0) { const wl = e._wLast; for (let k = 0; k < old.length - 1; k++) h.push(k === 0 && wl && wl[0] === old[0][0] && wl[1] === old[0][1] ? wl : old[k]); if (h.length > 3) h.splice(0, h.length - 3); }
      else h.length = 0;
      if (tr.length <= 1) h.length = 0;
      e._wLast = old && old.length > 1 ? old[old.length - 1] : null; e._wTr = tr;
    }
    const n = tr.length - 1;
    if (n <= 0) { e._mvYaw = null; return follow(e, e.x, e.y); }
    const fut = e.path && e.path.length ? e.path : null, H = e._wHist, wl = e._wLast;
    const raw = H.concat(wl && wl[0] === tr[0][0] && wl[1] === tr[0][1] ? [wl] : [tr[0]], tr.slice(1));
    if (fut) for (let k = 0; k < Math.min(3, fut.length); k++) { const q = fut[k], l = raw[raw.length - 1]; if (Math.max(Math.abs(q[0] - l[0]), Math.abs(q[1] - l[1])) !== 1) break; raw.push(q); }
    // the exact spot on the straight line where the route gave one (see lineSteps in world.js), else the tile
    const pts = raw.map(q => q.sx != null ? [q.sx, q.sy] : q);
    // you keep a full tick's pace to the very end: on the last, shorter stretch you get there early and stop,
    // rather than slowing down to spread it over the whole tick
    const rate = e === P && e.stepRate ? Math.max(n, e.stepRate) : n;
    e._wArr = !fut && t * rate >= n;
    const L = pts.length - 1, s = H.length + Math.min(t * rate, n), w = Math.min(WALK_W, s, L - s);
    const at = u => { u = Math.max(0, Math.min(L, u)); const i = Math.min(L - 1, Math.floor(u)), f = u - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
    let x = 0, z = 0;
    if (w < .02) [x, z] = at(s);
    else { for (let k = 0; k < 9; k++) { const q = at(s - w + w * k / 4); x += q[0]; z += q[1]; } x /= 9; z /= 9; }
    const a = at(s - .35), b = at(s + .35); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > .05) e._mvYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return follow(e, x, z);
  }
  function follow(e, x, z) {
    if (e._wF === frameNo) return [e._wx, e._wz];
    if (e._wx == null || Math.hypot(x - e._wx, z - e._wz) > 1.6) { e._wx = x; e._wz = z; }
    else { const k = Math.min(1, (lastDt || .016) * 22); e._wx += (x - e._wx) * k; e._wz += (z - e._wz) * k; }
    e._wF = frameNo; return [e._wx, e._wz];
  }

  // ---------- each frame ----------
  // ---------- time of day ----------
  // One day lasts 20 real minutes and follows the clock, so it keeps turning while the game is closed.
  // Each key moment sets the sun (or moon), the sky light, the sea, a colour wash over the view and how dark it is.
  const DAY_MS = 20 * 60 * 1000;
  const KEYS = [
    // at, sun colour, sun strength, sky light, ground light, sky strength, sea, colour wash, wash strength, night
    [0.00, '#ffb68a', 1.3, '#c8b8e0', '#5a4a40', 1.05, '#3a5686', '#ff9a70', .30, .35],
    [0.07, '#fff0d6', 2.4, '#dcebff', '#5c4a30', 1.5, '#2a5a8e', '#ffe0b0', .12, 0],
    [0.50, '#fff0d6', 2.4, '#dcebff', '#5c4a30', 1.5, '#2a5a8e', '#ffe0b0', .12, 0],
    [0.58, '#ffcf90', 2.2, '#ffe0c0', '#6a4a30', 1.35, '#355a88', '#ffb868', .26, 0],
    [0.635, '#ff9466', 1.3, '#d8b0c4', '#4a3848', 1.1, '#3a4276', '#ff8060', .28, .4],
    [0.69, '#a8c0ff', .95, '#8494d0', '#2c2c44', 1.08, '#1a2648', '#4060b8', .42, 1],
    [0.93, '#a8c0ff', .95, '#8494d0', '#2c2c44', 1.08, '#1a2648', '#4060b8', .42, 1],
    [1.00, '#ffb68a', 1.3, '#c8b8e0', '#5a4a40', 1.05, '#3a5686', '#ff9a70', .30, .35],
  ].map(k => k.map(v => typeof v === 'string' ? new THREE.Color(v) : v));
  let timeOverride = null;
  const sky = { sun: new THREE.Color(), sunI: 0, hs: new THREE.Color(), hg: new THREE.Color(), hi: 0, sea: new THREE.Color(), wash: new THREE.Color(), washA: 0, night: 0, phase: 0, dir: new V3() };
  const gradeEl = $('#grade');
  // ---------- the sky (seen in the close views): blue by day, warm at dawn and dusk, dark and starry at night, with
  // a sun, a moon and drifting clouds; the far ground fades into the sky's horizon colour ----------
  const skyU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: new THREE.Color() },
    uMoon: { value: new V3(0, 1, 0) }, uNight: { value: 0 }, uCover: { value: 0 }, uTime: { value: 0 } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uZen, uHor, uSunC, uSun, uMoon; uniform float uNight, uCover, uTime; varying vec3 vD;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float h31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float a = .5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.03; a *= .5; } return s; }
      void main() {
        vec3 d = normalize(vD); float up = d.y;
        vec3 col = mix(uHor, uZen, pow(clamp(up, 0.0, 1.0), .5));
        // stars, twinkling, hidden by cloud
        if (uNight > .02 && up > 0.0) { float h = h31(floor(d * 260.0)); if (h > .9972) col += vec3(.75 + .25 * sin(uTime * 3.0 + h * 900.0)) * uNight * (1.0 - uCover) * smoothstep(0.0, .2, up); }
        // the sun: a glow round it and a bright disc
        vec3 sd3 = normalize(uSun); float sd = max(dot(d, sd3), 0.0), lift = smoothstep(-.12, .05, sd3.y);
        col += uSunC * (pow(sd, 10.0) * .3 + pow(sd, 120.0) * .5) * lift * (1.0 - uCover * .7);
        if (sd > .9994) col = mix(col, vec3(1.0, .97, .86), lift * (1.0 - uCover * .85));
        // the moon, with a faint halo
        vec3 md3 = normalize(uMoon); float md = max(dot(d, md3), 0.0);
        col += vec3(.55, .6, .8) * pow(md, 80.0) * .18 * uNight;
        if (md > .9991 && md3.y > 0.0) { float sh = h21(floor(d.xz * 900.0)) * .08; col = mix(col, vec3(.9, .92, .86) - sh, uNight * (1.0 - uCover * .8)); }
        // clouds: soft drifting heaps, lit by the sun (pink at dawn and dusk, grey-blue at night), more of them in poor weather
        if (up > .01) {
          vec2 p = d.xz / (up + .1) * 1.2 + vec2(uTime * .01, uTime * .004); float n = fbm(p);
          float c = smoothstep(.66 - uCover * .4, .86 - uCover * .32, n) * smoothstep(.01, .16, up);
          vec3 lit = mix(vec3(1.0), uSunC, .3) * (1.0 - uNight * .82) * (1.0 - uCover * .4) + uHor * .12;
          col = mix(col, mix(lit, lit * .7, smoothstep(.65, .95, n)), c * .95);
        }
        gl_FragColor = linearToOutputTexel(vec4(col, 1.0));
      }` }));
  skyDome.renderOrder = -10; skyDome.frustumCulled = false; skyDome.visible = false; scene.add(skyDome);
  const DAY_ZEN = new THREE.Color('#3a7ad4'), DAY_HOR = new THREE.Color('#b8d4ee'), NIGHT_ZEN = new THREE.Color('#050918'), NIGHT_HOR = new THREE.Color('#18223e');
  const skyHor = new THREE.Color(), skyZen = new THREE.Color(), _grey = new THREE.Color();
  // the weather drifts on its own: clear spells, cloudy spells, and now and then rain (the same for everyone, by the clock)
  let wxOverride = null;
  const wxN = t => { const i = Math.floor(t), f = t - i, h = k => { const v = Math.sin(k * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
  const cloudCover = () => wxOverride != null ? wxOverride : Math.max(0, Math.min(1, wxN(Date.now() / 480000) * 1.15 - .08 + (wxN(Date.now() / 150000 + 50) - .5) * .25));
  // rain: streaks falling round you
  const RAIN = 2400, rPos = new Float32Array(RAIN * 6), rSeed = Float32Array.from({ length: RAIN * 3 }, () => Math.random());
  const rGeo = new THREE.BufferGeometry(); rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3).setUsage(THREE.DynamicDrawUsage));
  const rain = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: 0x7a818a, transparent: true, opacity: .1, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  let raining = false, splashT = 0, dryMap = null;
  // rain on water: tiny rings that spread out from where each drop lands and fade (a pool of flat rings, reused)
  const RIP = 160, ripT = new Float32Array(RIP), ripAt = [], ripGeo = new THREE.RingGeometry(.8, 1, 14).rotateX(-Math.PI / 2);
  ripGeo.setAttribute('aT', new THREE.InstancedBufferAttribute(ripT, 1).setUsage(THREE.DynamicDrawUsage));
  const ripMat = new THREE.ShaderMaterial({ uniforms: { uA: { value: .3 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aT; varying float vT; void main() { vT = aT; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uA; varying float vT; void main() { if (vT >= 1.0) discard; float f = 1.0 - vT; gl_FragColor = vec4(.78, .84, .9, uA * f * f); }' });
  const ripples = new THREE.InstancedMesh(ripGeo, ripMat, RIP); ripples.frustumCulled = false; ripples.renderOrder = 4; ripples.count = 0; scene.add(ripples);
  let ripN = 0, ripDue = 0, ripLast = 0; const ripM = new THREE.Matrix4();
  for (let i = 0; i < RIP; i++) { ripAt.push({ x: 0, z: 0, t0: -1e9, d: 1, r: .3 }); ripT[i] = 1; }
  function ripple(x, z, now) { const r = ripAt[ripN++ % RIP]; r.x = x; r.z = z; r.t0 = now; r.d = 600 + Math.random() * 500; r.r = .13 + Math.random() * .13; }
  function updateRipples(now) {
    let live = 0;
    for (let i = 0; i < RIP; i++) { const r = ripAt[i], t = (now - r.t0) / r.d; ripT[i] = Math.min(1, Math.max(0, t)); if (t < 1) live++;
      const k = .04 + Math.min(1, t) * r.r; ripM.makeScale(k, 1, k).setPosition(r.x, -.128, r.z); ripples.setMatrixAt(i, ripM); }
    ripples.count = live ? RIP : 0; ripples.instanceMatrix.needsUpdate = true; ripGeo.attributes.aT.needsUpdate = true;
  }
  // where no rain falls: 1 under a roof, 2 under a lean-to or a stall's canopy
  function dryAt(x, z) {
    if (!dryMap) {
      dryMap = new Uint8Array(World.W * World.H);
      for (const b of World.buildings) for (const i of b.tiles) dryMap[i] = 1;
      if (typeof coverTiles === 'function') for (const i of coverTiles()) if (!dryMap[i]) dryMap[i] = 2;
    }
    const tx = Math.round(x), tz = Math.round(z); return tx < 0 || tz < 0 || tx >= World.W || tz >= World.H ? 0 : dryMap[tz * World.W + tx];
  }
  let wetNow = 0, wetT = 0;
  function updateWeather(now, cx, cy, cz, dark) {
    const cover = cloudCover(), wet = wetNow = dark ? 0 : Math.max(0, (cover - .72) / .28);
    // the ground soaks up over about a minute of rain and dries over a few minutes after
    { const dts = Math.min(1, Math.max(0, (now - (wetT || now)) / 1000)); wetT = now; const goal = wet > 0 ? Math.min(1, .45 + wet * .8) : 0;
      uWet.value += goal > uWet.value ? Math.min(goal - uWet.value, dts / 50) : -Math.min(uWet.value - goal, dts / 200); }
    rain.visible = raining = wet > 0;
    if (wet > 0) {
      // the drops: half fall close round you (where you see them most), half further out; each its own length and
      // speed, drifting a little with the wind, and each streak drawn along the line it falls on (its tail up-wind)
      const n = Math.floor(RAIN * wet), t = now / 1000, gust = .07 + Math.sin(t * .25) * .025, hgt = 14;
      for (let i = 0; i < n; i++) {
        const near = i % 2, span = (view === 'iso' ? 26 : 22) * (near ? .45 : 1), sp = 13 + rSeed[i * 3 + 2] * 6, len = .45 + rSeed[(i * 7) % (RAIN * 3)] * .6;
        const x0 = cx + (rSeed[i * 3] - .5) * span * 2, z0 = cz + (rSeed[i * 3 + 1] - .5) * span * 2, y = cy - 2 + (((rSeed[i * 3 + 2] * hgt - t * sp) % hgt) + hgt) % hgt;
        const x = x0 - (y - cy) * gust, z = z0 - (y - cy) * gust * .4;
        const dry = dryAt(x, z); if (dry && y < cy + (dry === 1 ? 4.6 : WALL_H)) { rPos.fill(0, i * 6, i * 6 + 6); rPos[i * 6 + 1] = rPos[i * 6 + 4] = -99; continue; }
        rPos[i * 6] = x; rPos[i * 6 + 1] = y; rPos[i * 6 + 2] = z; rPos[i * 6 + 3] = x - gust * len; rPos[i * 6 + 4] = y + len; rPos[i * 6 + 5] = z - gust * .4 * len;
      }
      rGeo.setDrawRange(0, n * 2); rGeo.attributes.position.needsUpdate = true; rain.material.opacity = .05 + wet * .07; // (faint grey streaks: you see the rain, it does not glare)
      // splashes where the drops land, thickest round you
      const due = Math.min(90, Math.floor((now - splashT) / 1000 * 200 * wet)); if (due > 0) splashT = now;
      for (let i = 0; i < due; i++) { const r = Math.sqrt(Math.random()) * (view === 'iso' ? 12 : 9), a = Math.random() * 6.283, sx = cx + Math.cos(a) * r, sz = cz + Math.sin(a) * r;
        if (dryAt(sx, sz)) continue; if (World.get(Math.round(sx), Math.round(sz)) === T.WATER) { burstAt(sx, -.14, sz, 'dripwet', 2); ripple(sx, sz, now); } else burstAt(sx, heightAt(sx, sz), sz, 'drip', 2); }
      // and many more drops land on the water than throw up a splash: each leaves just a little ring
      ripDue += Math.min(.2, (now - (ripLast || now)) / 1000) * 260 * wet; ripLast = now;
      for (; ripDue >= 1; ripDue--) { const r = Math.sqrt(Math.random()) * (view === 'iso' ? 16 : 12), a = Math.random() * 6.283, sx = cx + Math.cos(a) * r, sz = cz + Math.sin(a) * r;
        if (World.get(Math.round(sx), Math.round(sz)) === T.WATER && !dryAt(sx, sz)) ripple(sx, sz, now); }
      ripMat.uniforms.uA.value = .18 + wet * .2;
    } else { splashT = now; ripLast = 0; ripDue = 0; }
    if (raining || ripples.count) updateRipples(now);
    return cover;
  }
  function updateSky() {
    const ph = sky.phase = timeOverride !== null ? timeOverride : (Date.now() % DAY_MS) / DAY_MS;
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= ph) i++;
    const a = KEYS[i], b = KEYS[i + 1], u = (ph - a[0]) / (b[0] - a[0] || 1), m = (x, y) => x + (y - x) * u;
    sky.sun.copy(a[1]).lerp(b[1], u); sky.sunI = m(a[2], b[2]); sky.hs.copy(a[3]).lerp(b[3], u); sky.hg.copy(a[4]).lerp(b[4], u);
    sky.hi = m(a[5], b[5]); sky.sea.copy(a[6]).lerp(b[6], u); sky.wash.copy(a[7]).lerp(b[7], u); sky.washA = m(a[8], b[8]); sky.night = m(a[9], b[9]);
    // the sun crosses from the east (morning) to the west (evening); at night the moon hangs high in the south
    const day = Math.max(0, Math.min(1, ph / 0.66)), sunDir = new V3(14 - 28 * day, 9 + 10 * Math.sin(Math.PI * day), 9 - 3 * Math.sin(Math.PI * day));
    sky.dir.copy(sunDir).lerp(new V3(-6, 22, -8), Math.max(0, Math.min(1, (ph - .63) / .06)) * (ph < .97 ? 1 : 0));
  }
  // ---------- how characters move: skilling, fighting, blocking, idling ----------
  const ease = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * ease(u);
  // what the player is busy with right now, and the tool to hold for it
  // how you look working at each kind of bench: [pose, what is in your hand]
  const MAKE_POSE = { glassfurnace: ['smelt', null], glassbench: ['blow', 'blowpipe'], masonbench: ['chisel', 'hammer'], spinwheel: ['spin', null], loom: ['weave', null],
    tinkerbench: ['chisel', 'hammer'], gembench: ['chisel', 'hammer'], jewelbench: ['chisel', null], runebench: ['craft', null], scribedesk: ['write', 'quill'], stardesk: ['write', 'quill'], wardtable: ['write', 'quill'],
    paperpress: ['press', null], tallowpot: ['stir', null], dipvat: ['dip', null], vat: ['stir', null] };
  function playerWork() {
    if (performance.now() - (P.kneel || -1e9) < 900) return { kind: 'kneel' };
    const a = P.action; if (!a) return null;
    // these actions keep going on their own between ticks, so they are always shown
    const own = a.kind === 'observe' || a.kind === 'perform' || a.kind === 'banish' || a.kind === 'cave' || (a.kind === 'node' && a.obj.t === 'divespot');
    if (!own && G.tick - P.anim >= 2) return null;
    if (a.kind === 'node') { const o = a.obj, t = o.t, f = [o.x, o.y];
      if (t === 'divespot') return { kind: 'dive', face: f, under: !(a.up > 0) };
      if (t === 'sandpit') return { kind: 'dig', tool: 'spade', face: f };
      if (t === 'quarry' || t === 'gemrock' || t === 'cavecrystal') return { kind: 'mine', tool: bestTool('pickaxe', 'mining'), face: f };
      if (t === 'flax' || t === 'reedbed') return { kind: 'pull', face: f };
      return { kind: 'kneel', face: f }; }
    if (a.kind === 'observe') return { kind: 'observe', face: [a.obj.x, a.obj.y] };
    if (a.kind === 'perform') return { kind: 'play', inst: a.ins[0], face: a.obj ? [a.obj.x, a.obj.y] : null };
    if (a.kind === 'banish') return { kind: 'banish', tool: 'ward', face: [a.obj.x, a.obj.y] };
    if (a.kind === 'cave') { const t = a.ob.t; return { kind: t === 'squeeze' || t === 'sump' ? 'crawl' : t === 'ledge' ? 'ledge' : 'climb' }; }
    if (a.kind === 'gather' && FORAGE[a.obj.t]) return { kind: FORAGE[a.obj.t].pose, face: [a.obj.x, a.obj.y] };
    if (a.kind === 'gather') { const o = a.obj; return { kind: o.t === 'tree' ? 'chop' : o.t === 'rock' ? 'mine' : o.k === 'harpoon' ? 'harpoon' : o.k === 'rod' ? 'rod' : o.k === 'cage' ? 'cage' : 'net', tool: a.tool, face: [o.x, o.y] }; }
    if (a.kind === 'make') { const st = a.r.station, M = MAKE_POSE[st] || [st === 'anvil' ? 'smith' : st === 'furnace' ? 'smelt' : st === 'range' ? 'stir' : 'craft', st === 'anvil' ? 'hammer' : null];
      return { kind: M[0], tool: M[1], face: a.obj.x != null ? [a.obj.x, a.obj.y] : null }; }
    if (a.kind === 'fire' || a.kind === 'plant' || a.kind === 'harvest') return { kind: 'kneel', face: a.obj ? [a.obj.x, a.obj.y] : null };
    // on the net you face it all the way: up the near side, then over the top and back down the far side facing it still
    if (a.kind === 'agil' && a.ob.t === 'agilnet') { const [ax, ay] = a.ob.at, [fx, fy] = a.ob.from, dx = Math.sign(ax - fx), dy = Math.sign(ay - fy), up = a.i < 3 ? 1 : -1;
      return { kind: 'netclimb', down: up < 0, face: [ax + dx * up * 60, ay + dy * up * 60], agil: true }; }
    if (a.kind === 'agil') { const t = a.ob.t; return { kind: t === 'agilog' ? 'balance' : t === 'agilnet' ? 'climb' : t === 'agilrope' ? 'ropeswing' : 'vault', agil: true }; }
    if (a.kind === 'tele') return { kind: 'reach' };
    if (a.kind === 'offer') return { kind: 'kneel', face: [a.obj.x, a.obj.y] };
    if (a.kind === 'steal') return { kind: 'reach', face: [a.obj.x, a.obj.y] };
    if (a.kind === 'pick') return { kind: 'reach', face: [a.npc.x, a.npc.y] };
    return null;
  }
  function npcWork(e) {
    if (e.work !== undefined) return e.work && !(e.still > G.tick) && e.trail.length < 2 ? e.work : null;
    if (!e.hx || typeof NPC_WORK === 'undefined' || !NPC_WORK[e.type] || e.still > G.tick || e.x !== e.hx || e.y !== e.hy) return null;
    const [fx, fy, kind] = NPC_WORK[e.type]; return { kind, tool: kind === 'smith' ? 'hammer' : kind === 'rod' ? 'rod' : null, face: [fx, fy] };
  }
  // A two-handed swing: wind up slowly, strike fast, settle. Returns the arm angle and how far into the strike we are.
  function swingCurve(u, up, down, rest) {
    if (u < .55) return [mix(rest, up, u / .55), 0];
    if (u < .68) return [mix(up, down, (u - .55) / .13), 1];
    return [mix(down, rest, (u - .68) / .32), 1 - (u - .68) / .32];
  }
  // The left hand reaches for a point on the handle the right hand is holding: given where that point is,
  // work out how far the elbow must bend and which way the shoulder must turn (elbow kept out and down).
  const _g = new V3(), _d = new V3(), _h = new V3(), _ev = new V3(), _pp = new V3(), _q1 = new THREE.Quaternion(), _qt = new THREE.Quaternion();
  const GRIP = new V3(0, -ARM_FO, -.09), SHOULDER_L = new V3(-.2, .27, 0), POLE = new V3(-1, -.7, -.5);
  function reachLeft(m) {
    m.root.updateMatrixWorld(true);
    m.elbows[1].localToWorld(_g.copy(GRIP)); m.torso.worldToLocal(_g);
    let D = _d.copy(_g).sub(m.arms[0].position);
    // when the grip is past easy reach the left shoulder rolls forward and in toward it, as a real one does
    const over = D.length() - (ARM_UP + ARM_FO - .01);
    if (over > 0) { m.arms[0].position.addScaledVector(D.normalize(), Math.min(over, .13)); D = _d.copy(_g).sub(m.arms[0].position); }
    const a = ARM_UP, b = ARM_FO, dist = Math.min(a + b - .002, Math.max(Math.abs(a - b) + .01, D.length()));
    const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - dist * dist) / (2 * a * b))));
    m.elbows[0].rotation.set(-bend, 0, 0);
    D.normalize();
    _h.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize();
    _q1.setFromUnitVectors(_h, D);
    _ev.set(0, -1, 0).applyQuaternion(_q1); _ev.addScaledVector(D, -_ev.dot(D)).normalize();
    _pp.copy(POLE).addScaledVector(D, -POLE.dot(D)).normalize();
    let ang = Math.acos(Math.max(-1, Math.min(1, _ev.dot(_pp)))); if (D.dot(_h.copy(_ev).cross(_pp)) < 0) ang = -ang;
    m.arms[0].quaternion.copy(_qt.setFromAxisAngle(D, ang).multiply(_q1));
  }
  // A fishing line from the rod tip to a float: it hangs at the tip while you wind up, flies out in an arc on the cast,
  // bobs on the water (dipping when a fish bites) and comes back in as you reel.
  const _tip = new V3(), LINE_N = 10;
  function fishLine(m, work, p, now, x, z) {
    const on = work && work.kind === 'rod' && work.face && m.tool.getObjectByName('tip');
    if (!on) { if (m.fline) m.fline.visible = m.float.visible = false; return; }
    if (!m.fline) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE_N * 3), 3));
      m.fline = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf0f0f4 })); m.fline.frustumCulled = false; scene.add(m.fline);
      m.float = new THREE.Mesh(new Builder().box('#e83a2a', 0, .03, 0, .07, .06, .07).box('#f4f4f0', 0, -.02, 0, .07, .04, .07).geometry(), VC()); scene.add(m.float);
    }
    m.root.updateMatrixWorld(true); m.tool.getObjectByName('tip').getWorldPosition(_tip);
    const f = p.line || 0, [fx, fz] = work.face, wy = -.1 + Math.sin(now / 500) * .015 - (p.tug || 0) * .08;
    const bx = _tip.x + (fx - _tip.x) * f, bz = _tip.z + (fz - _tip.z) * f, by = f < .02 ? _tip.y - .35 : mix(_tip.y - .35, wy, f) + Math.sin(f * Math.PI) * (f < 1 ? .9 : 0);
    if (f >= 1 && (m._fl || 0) < 1) burstAt(fx, -.1, fz, 'water', 5);
    m._fl = f;
    m.float.position.set(bx, by, bz); m.float.visible = m.fline.visible = true;
    const a = m.fline.geometry.attributes.position;
    for (let i = 0; i < LINE_N; i++) { const t = i / (LINE_N - 1); a.setXYZ(i, mix(_tip.x, bx, t), mix(_tip.y, by + .03, t) - Math.sin(t * Math.PI) * (f > .95 ? .25 : .06), mix(_tip.z, bz, t)); }
    a.needsUpdate = true;
  }
  // where a pair of eyes looks: someone talking to you looks at you; anyone else near you glances at you now and then;
  // otherwise the eyes wander, and every few seconds they blink
  const seed2 = e => { const m = models.get(e); return m ? (m.seed2 != null ? m.seed2 : (m.seed2 = (e.x || 0) * 1.7 + (e.y || 0) * 2.3)) : 0; };
  function lookAbout(m, e, now, x, z) {
    const st = m.eyeSt || (m.eyeSt = { tx: 0, ty: 0, cx: 0, cy: 0, next: 0, blink: now + 1500 + Math.random() * 4000, b0: 0 });
    let look = null;
    if (e !== P && P) {
      const d = Math.hypot(e.x - P.x, e.y - P.y), def = e.type && typeof NPCS !== 'undefined' && NPCS[e.type];
      if (UI.dlg && (UI.dlg.npc === e || (def && def.name === UI.dlg.name)) && d < 3.5) look = [P.x, P.y];
      else if (d < 3 && (now / 1000 + seed2(e) % 5) % 6 < 1.6) look = [P.x, P.y];
    } else if (e === P && UI.dlg && UI.dlg.npc) look = [UI.dlg.npc.x, UI.dlg.npc.y]; // you look at whoever you talk to
    if (look) {
      let rel = Math.atan2(look[0] - x, look[1] - z) - m.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      st.tx = m.eyes.userData.side ? Math.cos(rel) * .016 : Math.max(-.016, Math.min(.016, Math.sin(rel) * .03)); st.ty = .002;
      st.hy = Math.max(-.9, Math.min(.9, rel)) * .75;
    } else if (now > st.next) { st.next = now + 700 + Math.random() * 2800; st.tx = (Math.random() - .5) * .03; st.ty = (Math.random() - .5) * .016; }
    const k = Math.min(1, .3); st.cx += (st.tx - st.cx) * k; st.cy += (st.ty - st.cy) * k;
    if (!look) st.hy = 0;
    st.ch = (st.ch || 0) + ((st.hy || 0) - (st.ch || 0)) * .12;
    if (m.head && m.kind === 'human') m.head.rotation.y += st.ch;
    if (m.mouth) {
      const def = e.type && typeof NPCS !== 'undefined' && NPCS[e.type], d = UI.dlg;
      // in a conversation with you, the one you talk to speaks the line on screen (or, before the game has noted who
      // that is, whoever has the speaker's name)
      const mine = d && (d.npc ? d.npc === e : def && def.name === d.name), sayCh = mine ? UI.speaking() : null;
      const ft0 = e.faceTest, talking = ft0 ? !!ft0.talk : sayCh != null || now - (e.sayAt || -1e9) < 2200;
      const fight = e === P ? !!fightTarget() : e.target === true, hurt = now - (e.hurtAt || -1e9), sd = seed2(e);
      // the mood: an "oh!" when hurt, a frown squaring up to a fight, a smile when greeting you or chatting with you;
      // some folk are just cheerful
      let mood = hurt >= 0 && hurt < 550 ? 'ow' : fight ? 'cross' : (now - (m.waveAt || -1e9) < 2200 || (look && !talking) || (Math.floor(sd * 10) % 3 === 0)) ? 'glad' : 'calm';
      // caught out in the rain with no umbrella: a worried look
      if (mood !== 'ow' && mood !== 'cross' && raining && e !== P && !(m.umbG && m.umbG.visible) && !dryAt(x, z)) mood = 'worried';
      // a quick lift of the brows on catching your eye
      if (look && !st.lookOn) m.flashT = now; st.lookOn = !!look;
      if (ft0) mood = ft0.mood;
      // the mouth shape: the mood's resting mouth, or while talking a new shape every syllable (about nine a second),
      // shut for a moment between words; held a beat on each so it reads as speech, not a twitch
      const mu = m.mouth.userData, rest = mood === 'ow' ? 'ow' : mood === 'glad' ? 'smile' : mood === 'cross' || mood === 'worried' ? 'frown' : 'closed';
      let want = rest;
      if (talking && mood !== 'ow' && sayCh != null) {
        // in conversation the mouth follows the words on screen: open for vowels (round for o, u and w), shut for m, b
        // and p, a little open for the other letters, resting at spaces and stops
        const c = sayCh.toLowerCase();
        want = /[a]/.test(c) ? 'b' : /[ei]/.test(c) ? 'a' : /[ouw]/.test(c) ? 'o' : /[mbp]/.test(c) ? 'closed' : /[a-z]/.test(c) ? 'a' : rest;
        if (want !== mu.cur && now - (mu.t0 || 0) < 65) want = mu.cur; // hold each shape a moment so it doesn't flicker
      } else if (talking && mood !== 'ow') {
        const syl = Math.floor(now / 115 + sd * 3), h = (syl * 2654435761 >>> 0) % 7;
        want = Math.sin(now / 520 + sd) > .72 ? rest : ['a', 'b', 'closed', 'o', 'a', 'b', rest][h];
      }
      if (want !== mu.cur) { mu.t0 = now; mu.v[mu.cur].visible = false; mu.v[want].visible = true; mu.cur = want; }
      mu.o = want === 'b' || want === 'ow' ? 1 : want === 'a' || want === 'o' ? .6 : 0;
      // the brows: raised high in pain or surprise, drawn down and in when cross, lifted at the middle when worried,
      // a little up and soft when glad; while talking they rise on the stressed syllables. They ease from one look to
      // the next rather than jumping.
      const BR = { ow: [.013, .26], cross: [-.007, -.32], worried: [.004, .22], glad: [.004, .08], calm: [0, 0] }[mood];
      const lift = BR[0] + (talking ? Math.max(0, mu.o - .7) * .01 : 0) + (now - (m.flashT || -1e9) < 450 ? .009 : 0), tilt = BR[1];
      for (let i = 0; i < 2; i++) { const b = m.brows[i], s = i ? 1 : -1;
        b.position.y += (.172 + lift - b.position.y) * .3; b.rotation.z += (-s * tilt - b.rotation.z) * .3; }
    }
    const ek = m.eyes.userData.k || 1;
    if (m.eyes.userData.side) m.eyes.userData.pupils.position.set(0, st.cy * ek, st.cx * ek); else m.eyes.userData.pupils.position.set(st.cx * ek, st.cy * ek, 0);
    if (now > st.blink) { st.b0 = now; st.blink = now + 2200 + Math.random() * 4500; }
    m.eyes.scale.y = now - st.b0 < 120 ? .12 : 1;
  }
  const POSE_F = ['lx', 'rx', 'lz', 'rz', 'le', 're', 'lez', 'rez', 'tx', 'ty', 'tz', 'fwd', 'bob', 'hx', 'legs', 'sink', 'kl', 'kr', 'crouch', 'kneel'];
  function humanPose(m, e, now, moving, work) {
    const p = { lx: 0, rx: 0, lz: 0, rz: 0, le: -.15, re: -.15, lez: 0, rez: 0, tx: 0, ty: 0, tz: 0, fwd: 0, bob: 0, hx: 0, hy: null, legs: 0, roll: 0, sink: 0, two: false, kl: .04, kr: .04, crouch: 0, kneel: 0 };
    // each person's own offset for their stride, breathing and fidgets, so not everyone moves in step. Fixed once, when
    // they are first drawn: taken from where they stand at any moment, it jumped every time they crossed into a new tile,
    // which knocked the walk out of rhythm
    const seed = m.seed != null ? m.seed : (m.seed = (e.hx || e.x || 0) * 7.3), sc = m.root.scale.y;
    // between one step and the next (or while turning to a new direction) you may stand still for a moment: keep
    // walking through it rather than dropping into the standing pose and back
    if (moving) m.mvT = now; else if (!work && now - (m.mvT || -1e9) < 180) moving = true;
    const umb = m.umbG && m.umbG.visible && !work;
    // walking: each leg swings from the hip and folds at the knee as it comes forward; the hips drop as the legs
    // part (so the feet stay on the ground), the shoulders twist against the hips and the arms swing with a bend
    const sprint = moving && e === P && (P.running || (P.free && G.sprint && G.stick && P.energy >= 1));
    if (sprint) {
      // running: a quicker, longer stride, knees driven high, the body leaning in, and the arms bent hard and pumping
      // from the shoulder; a bounce at each push off
      const t = now / 68 + seed, w = Math.sin(t), c = Math.cos(t);
      p.legs = w * .9; p.kl = .2 + Math.max(0, -c) * 1.45; p.kr = .2 + Math.max(0, c) * 1.45;
      p.lx = -w * 1.05 - .15; p.rx = w * 1.05 - .15; p.le = -1.35 - Math.max(0, -w) * .25; p.re = -1.35 - Math.max(0, w) * .25; p.lz = -.12; p.rz = .12;
      p.bob = -HIP * (1 - Math.cos(w * .9)) * sc + Math.abs(Math.sin(t)) * .045 * sc; p.ty = -w * .2; p.tz = w * .03; p.tx = .24; p.hy = w * .06; p.hx = -.12;
    } else if (moving) {
      const t = now / 95 + seed, w = Math.sin(t), c = Math.cos(t);
      p.legs = w * .62; p.kl = .08 + Math.max(0, -c) * .95; p.kr = .08 + Math.max(0, c) * .95;
      p.lx = -w * .55; p.rx = w * .55; p.le = -.3 - Math.max(0, -w) * .4; p.re = -.3 - Math.max(0, w) * .4; p.lz = -.06; p.rz = .06;
      p.bob = -HIP * (1 - Math.cos(w * .62)) * sc + Math.abs(Math.sin(t)) * .008; p.ty = -w * .1; p.tz = w * .025; p.tx = .06; p.hy = w * .08;
    } else {
      // standing: breathing, the weight drifting from foot to foot, and now and then a fidget: a look round, a
      // stretch, a hand on the hip, a scratch of the head
      const br = Math.sin(now / 700 + seed), sway = Math.sin(now / 2300 + seed * 3);
      p.bob = br * .005; p.tx = -.01 + br * .012; p.tz = sway * .03; p.lz = -.06 + br * .02; p.rz = .06 - br * .02; p.le = p.re = -.18 - br * .03;
      p.kl = .05 + Math.max(0, sway) * .14; p.kr = .05 + Math.max(0, -sway) * .14;
      const convo = e !== P && UI.dlg && UI.dlg.npc === e;
      if (convo && UI.speaking() != null) {
        // talking with you: a hand (sometimes both) moving with the words, a little lean in
        const t = now / 260 + seed;
        p.rx = -.55 + Math.sin(t) * .3; p.re = -1.05 + Math.sin(t * 1.6) * .25; p.rz = -.12 + Math.cos(t * .8) * .1;
        p.lx = -.2 + Math.max(0, Math.sin(t * .7 + 2)) * -.4; p.le = -.5 + Math.sin(t * 1.2) * -.2; p.tx = .05; p.hx = Math.sin(t * .9) * .05;
      }
      if (convo) { p.tz = 0; p.hy = 0; } else if (!work && e.target !== true && !(e === P && fightTarget()) && !e.faceTest && !convo) {
        const tt = now / 1000 + seed * 3, slot = Math.floor(tt / 11), ph = tt - slot * 11, f = (slot * 2654435761 + Math.floor(seed * 10)) >>> 0;
        if (ph < 3.2) {
          // an arm with something in its hand (a weapon, a shield, a tool) stays put: only a free hand stretches,
          // goes behind the back, scratches or folds, so nothing gets swung round behind you unless it is put away
          const eq = e === P && P.equip || {}, holdR = !!(m.armed || eq.weapon || m.toolKey), holdL = !!(m.shield || eq.shield);
          const keepR = holdR && [p.rx, p.re, p.rz, p.rez], keepL = holdL && [p.lx, p.le, p.lz, p.lez];
          const q = Math.sin(ph / 3.2 * Math.PI) ** .6, kind = holdR && holdL && f % 6 !== 0 ? 5 : f % 6;
          if (kind === 0) p.hy = Math.sin(ph * 1.9) * .75 * q;
          else if (kind === 1) { p.rx = p.lx = mix(0, -2.85, q); p.re = p.le = -.35 * q; p.rz = -.25 * q; p.lz = .25 * q; p.tx = -.12 * q; p.hx = -.2 * q; }
          else if (kind === 2) { p.lx = p.rx = mix(0, .5, q); p.le = p.re = mix(p.le, -.35, q); p.lz = mix(p.lz, .16, q); p.rz = mix(p.rz, -.16, q); p.tz = -.04 * q; p.kr = .2 * q; p.tx = mix(p.tx, -.04, q); }
          else if (kind === 3) { p.rx = mix(0, -2.5, q); p.re = mix(p.re, -2.1, q); p.rz = mix(p.rz, -.5, q); p.hx = .12 * q; p.ty = .1 * q; }
          else if (kind === 4) { p.lx = mix(0, -.92, q); p.rx = mix(0, -.8, q); p.le = mix(p.le, -.25, q); p.re = mix(p.re, -.4, q); p.lez = 1.5 * q; p.rez = -1.5 * q; p.lz = p.rz = 0; } // arms folded
          if (keepR) [p.rx, p.re, p.rz, p.rez] = keepR;
          if (keepL) [p.lx, p.le, p.lz, p.lez] = keepL;
          if (kind === 4 && (holdR || holdL)) { p.lez = p.rez = 0; if (!holdL) { p.lx = mix(0, .3, q); p.lz = mix(p.lz, .2, q); } if (!holdR) { p.rx = mix(0, .3, q); p.rz = mix(p.rz, -.2, q); } } // folding needs both hands: a hand on the hip instead
        }
      }
    }
    // a villager you walk up to waves hello
    if (e !== P && m.kind === 'human' && P) {
      const dd = Math.hypot(e.x - P.x, e.y - P.y);
      if (dd < 2.6 && !m.near) { m.near = true; if (!work && e.target !== true && ((e.x * 3 + e.y) % 5) < 3) m.waveAt = now + 250; }
      else if (dd > 5) m.near = false;
      const wu = (now - (m.waveAt || -1e9)) / 1700;
      if (wu >= 0 && wu < 1 && !moving) { const q = Math.sin(wu * Math.PI) ** .5; p.rx = mix(p.rx, -2.6, q); p.re = mix(p.re, -.5, q); p.rz = mix(p.rz, -.35, q) + Math.sin(now / 90) * .35 * q; p.hx = -.08 * q; }
    }
    // locked on to a monster and moving: you keep facing it, so you sidestep round it or back away (legs step the way you go)
    p.side = 0; p.ahead = 1;
    const locked = e === P && moving && G.stick && Combat.on && Combat.lockOn && lockOk(Combat.lock);
    if (locked) { const rel = Math.atan2(G.stick[0], G.stick[1]) - (P.yaw || 0); p.side = Math.sin(rel); p.ahead = Math.cos(rel); p.lx *= .4; p.rx *= .4; }
    if (work && (!moving || work.agil)) {
      const k = work.kind;
      if (k === 'chop') { const [a, hit] = swingCurve((now % 1000) / 1000, -2.4, -.55, -.8); p.rx = a; p.re = -1.15 * (1 - hit) - .12; p.rz = -.42; p.ty = -.4 + hit * .65; p.tx = hit * .18; p.legs = .15; p.two = true; }
      else if (k === 'mine') { const [a, hit] = swingCurve((now % 1150) / 1150, -2.9, -.85, -1); p.rx = a; p.re = -1.1 * (1 - hit) - .15; p.rz = -.3; p.tx = -.12 + hit * .42; p.bob = -hit * .04; p.legs = .2; p.two = true; }
      // harpoon: lift it high in both hands, then drive it down into the water and haul it back up
      else if (k === 'harpoon') { const u = p.u = ((now + seed * 97) % 1500) / 1500;
        if (u < .45) { const q = ease(u / .45); p.rx = mix(-1.5, -2.75, q); p.re = mix(-.6, -.25, q); p.tx = mix(.15, -.12, q); p.ty = -.15 * q; }
        else if (u < .55) { const q = (u - .45) / .1; p.rx = mix(-2.75, -.6, q); p.re = mix(-.25, -.05, q); p.tx = mix(-.12, .55, q); p.fwd = .12 * q; p.bob = -.06 * q; }
        else { const q = ease((u - .55) / .45); p.rx = mix(-.6, -1.5, q); p.re = mix(-.05, -.6, q); p.tx = mix(.55, .15, q); p.fwd = .12 * (1 - q); p.bob = -.06 * (1 - q); }
        p.rz = -.2; p.legs = .35; p.two = true; }
      // rod: wind back over the shoulder, cast, wait for a bite with the line out, then reel it in
      else if (k === 'rod') { const u = p.u = ((now + seed * 131) % 5200) / 5200; p.rz = -.25; p.legs = .2;
        if (u < .18) { const q = ease(u / .18); p.rx = mix(-.8, -2.9, q); p.re = mix(-.5, -1.3, q); p.ty = -.35 * q; p.tx = -.1 * q; p.lx = -.6; p.le = -.9; p.lz = .2; }
        else if (u < .26) { const q = (u - .18) / .08; p.rx = mix(-2.9, -.55, q); p.re = mix(-1.3, -.15, q); p.ty = mix(-.35, .1, q); p.tx = mix(-.1, .18, q); p.fwd = .06 * q; p.lx = -.6; p.le = -.9; p.lz = .2; }
        else if (u < .76) { const tug = Math.max(0, Math.sin(now / 900 + seed)) ** 10; p.rx = -.8 - tug * .45; p.re = -.5 - tug * .3; p.tx = .08 - tug * .12; p.lx = -.75; p.le = -1.1; p.lz = .25; p.tug = tug; }
        else { const t = now / 110; p.rx = -.85; p.re = -.55; p.tx = .02; p.lx = -.85 + Math.sin(t) * .22; p.le = -1.15 + Math.cos(t) * .25; p.lz = .3; }
        p.line = u < .26 ? 0 : u < .42 ? ease((u - .26) / .16) : u < .76 ? 1 : 1 - ease((u - .76) / .24); }
      // net: kneel at the water's edge and scoop the net through it
      // net: crouched at the edge, swing the net out, plunge it in, sweep it side to side under the water, haul it up
      // dripping and give it a shake to see what is in it
      else if (k === 'net') { const u = ((now + seed * 53) % 3200) / 3200; p.sink = -.1; p.legs = .55; p.rz = -.12; p.two = true; p.fwd = .06;
        if (u < .18) { const q = u / .18; p.rx = mix(-.35, -1.05, q); p.re = mix(-.4, -.75, q); p.tx = mix(.2, .3, q); }
        else if (u < .3) { const q = (u - .18) / .12; p.rx = mix(-1.05, .3, q); p.re = mix(-.75, -.12, q); p.tx = mix(.3, .58, q); p.fwd = .06 + .08 * ease(q); }
        else if (u < .66) { const q = (u - .3) / .36; p.rx = .3 + Math.sin(q * Math.PI * 4) * .05; p.re = -.12; p.tx = .58; p.fwd = .14; p.ty = Math.sin(q * Math.PI * 2) * .38; }
        else if (u < .82) { const q = (u - .66) / .16; p.rx = mix(.3, -1.1, q); p.re = mix(-.12, -.85, q); p.tx = mix(.58, .22, q); p.fwd = .14 - .08 * ease(q); }
        else if (u < .92) { const t = (u - .82) / .1; p.rx = -1.1 + Math.sin(t * Math.PI * 6) * .1; p.re = -.85; p.tx = .22; p.ty = Math.sin(t * Math.PI * 6) * .08; }
        else { const q = (u - .92) / .08; p.rx = mix(-1.1, -.35, q); p.re = mix(-.85, -.4, q); p.tx = mix(.22, .2, q); }
        // the splash going in, and the water pouring out as it comes up
        const ph = u < .3 ? 0 : u < .66 ? 1 : u < .82 ? 2 : 3;
        if (m.netPh !== ph) { const wx = e.x + Math.sin(m.yaw) * 1.05, wz = e.y + Math.cos(m.yaw) * 1.05;
          if (ph === 1) burstAt(wx, -.14, wz, 'water', 7); else if (ph === 2) burstAt(wx, -.14, wz, 'water', 5); m.netPh = ph; }
        if (ph === 2 && Math.random() < .35) burstAt(e.x + Math.sin(m.yaw) * .95, .1, e.y + Math.cos(m.yaw) * .95, 'dripwet', 1); }
      // lobster pot: kneel, lower it into the water on its rope, then haul it back up
      else if (k === 'cage') { const u = ((now + seed * 61) % 3200) / 3200, q = u < .5 ? ease(u / .5) : 1 - ease((u - .5) / .5);
        p.sink = -.18; p.legs = .9; p.tx = .35 + q * .25; p.rx = mix(-1.3, -.3, q); p.re = mix(-.9, -.1, q); p.lx = mix(-1.2, -.35, q); p.le = mix(-1, -.2, q); p.lz = .15; p.rz = -.15; p.fwd = .08; }
      // digging with a spade: stab it in, lean on it, lever the load up and toss it aside
      else if (k === 'dig') { const u = ((now + seed * 41) % 1400) / 1400;
        if (u < .35) { const q = ease(u / .35); p.rx = mix(-1.3, -.55, q); p.re = mix(-.8, -.3, q); p.tx = mix(.1, .38, q); p.bob = -.04 * q; }
        else if (u < .65) { const q = ease((u - .35) / .3); p.rx = mix(-.55, -1.35, q); p.re = mix(-.3, -.9, q); p.tx = mix(.38, .1, q); p.ty = .3 * q; p.bob = -.04 * (1 - q); }
        else { const q = ease((u - .65) / .35); p.rx = -1.35 + q * .05; p.re = -.9 + q * .1; p.tx = .1; p.ty = .3 * (1 - q); }
        p.legs = .3; p.rz = -.2; p.two = true; }
      // swimming: arms sweeping, out at the dive spot (the body is moved out over the water elsewhere)
      // diving off the pier (the body is placed and tipped flat in draw): kneeling at the edge, hanging off it, swimming,
      // treading water, pulling yourself back up and standing
      else if (k === 'dv') { const ph = work.ph, q = work.q, t = now / 300 + seed;
        if (ph === 'sit') { p.sink = -.2 * q; p.legs = .9 * q; p.kl = p.kr = .04 + 1.4 * q; p.tx = .4 * q; p.rx = p.lx = -.9 * q; p.re = p.le = -.3; }
        else if (ph === 'hang') { p.rx = p.lx = -2.35; p.re = p.le = -.55; p.rz = -.15; p.lz = .15; p.tx = -.08; p.legs = Math.sin(t * 1.3) * .22; p.kl = .3 + Math.max(0, Math.sin(t * 1.3)) * .4; p.kr = .3 + Math.max(0, -Math.sin(t * 1.3)) * .4; }
        else if (ph === 'swim') { const s1 = Math.sin(t), c1 = Math.cos(t); p.rx = p.lx = -2.75 + s1 * .35; p.rz = -.35 - Math.max(0, c1) * .7; p.lz = .35 + Math.max(0, c1) * .7; p.re = p.le = -.25 - Math.max(0, -c1) * .9; p.kl = p.kr = .2 + Math.max(0, s1) * 1.3; p.legs = .1; p.hx = -.9; }
        else if (ph === 'tread') { const s1 = Math.sin(t * 1.4); p.rx = p.lx = -1.1; p.rz = -.95 + s1 * .3; p.lz = .95 - s1 * .3; p.re = p.le = -.7; p.legs = s1 * .45; p.kl = .5 + Math.max(0, s1) * .5; p.kr = .5 + Math.max(0, -s1) * .5; p.hx = -.15; }
        else if (ph === 'pull') { const b = Math.sin(q * Math.PI); p.rx = p.lx = -2.35 + q * 2.1; p.re = p.le = -.55 - b * 1.2; p.tx = .15 + b * .55; p.legs = .9 * q; p.kl = .3 + 1.1 * q; p.kr = .3; p.sink = -.2 * q; }
        else { const w = 1 - q; p.sink = -.2 * w; p.legs = .9 * w; p.kl = .04 + 1.1 * w; p.tx = .4 * w; p.rx = p.lx = -.3 * w; }
      }
      else if (k === 'dive') { const t = now / 300 + seed; p.rx = -2.6 + Math.sin(t) * .5; p.lx = -2.6 - Math.sin(t) * .5; p.re = p.le = -.3; p.rz = -.5 - Math.cos(t) * .3; p.lz = .5 + Math.cos(t) * .3; p.legs = Math.sin(t * 1.6) * .5; p.tx = .2; }
      // a telescope: bent to the eyepiece, both hands steadying it
      else if (k === 'observe') { const t = now / 1400 + seed; p.tx = .32; p.rx = p.lx = -1.75; p.re = p.le = -1.9; p.rz = -.35; p.lz = .35; p.hx = .25; p.ty = Math.sin(t) * .1; p.legs = .15; }
      // playing an instrument: the left hand on the neck, the right strumming, swaying to the tune
      else if (k === 'play') { const t = now / 140 + seed, sw = Math.sin(now / 600 + seed), ins = work.inst;
        // the reed pipes: both hands hold them to the lips, sliding them along from note to note
        if (ins === 'reed_pipe') { const sl = Math.sin(now / 260 + seed) * .12; p.rx = p.lx = -.9; p.re = p.le = -2.05; p.rz = -1 + sl; p.lz = 1 + sl; p.hx = .08 + Math.sin(t * .7) * .04; p.ty = sw * .06; p.tx = .03; }
        // the fiddle: tucked under the chin on the left, the left hand out along the neck, the right sawing the bow
        else if (ins === 'fiddle') { const b = Math.sin(now / 330 + seed); p.lx = -1.5; p.lz = -.14; p.le = -.4; p.rx = -1.05 + b * .12; p.re = -1.45 - b * .35; p.rz = -.55 + b * .3; p.hy = .38; p.hx = .22; p.ty = sw * .08; p.tz = .06; }
        // the harp: held upright against the chest, both hands plucking at the strings from either side
        else if (ins === 'harp') { const a = Math.sin(t * 1.3), c = Math.sin(t * 1.3 + 2); p.rx = -.5 + a * .06; p.re = -1.6 + a * .12; p.rz = -.76; p.lx = -.5 + c * .06; p.le = -1.6 + c * .12; p.lz = .76; p.hx = .25; p.ty = sw * .08; p.tx = .06; }
        // the lute: the left hand up on the neck, the right strumming over the body
        else { const st = Math.sin(t * 1.6); p.lx = -.9; p.lz = -.5; p.le = -2.05; p.rx = 0; p.re = -1.5 + st * .16; p.rz = -.81; p.ty = sw * .12; p.tx = .04; p.hx = .12 + Math.sin(now / 300) * .06; } }
      // banishing: the ward held high, the other hand out, a tremble as the words are spoken
      else if (k === 'banish') { const t = now / 60; p.rx = -2.9 + Math.sin(t) * .03; p.re = -.1; p.rz = -.15; p.lx = -1.4; p.lz = .65; p.le = -.2; p.tx = -.14; p.hx = -.2; }
      // chisel and hammer: left hand holds the chisel to the stone, right hand taps
      else if (k === 'chisel') { const t = (now % 520) / 520, hit = t < .25 ? ease(t / .25) : 1 - ease((t - .25) / .75); p.tx = .3; p.lx = -1; p.le = -.9; p.lz = .25; p.rx = -1.55 + hit * .5; p.re = -1.3 + hit * .25; p.rz = -.1; }
      // spinning wheel: one hand turns the wheel, the other feeds out the thread, a foot on the treadle
      else if (k === 'spin') { const t = now / 260; p.rx = -1 + Math.sin(t) * .3; p.rz = -.2 + Math.cos(t) * .3; p.re = -.7; p.lx = -.9; p.le = -1.2 - Math.sin(t * .5) * .2; p.lz = .2; p.legs = Math.max(0, Math.sin(t)) * .3; p.tx = .15; }
      // loom: throw the shuttle across, then beat the weft down with both hands
      else if (k === 'weave') { const u = (now % 1300) / 1300, q = u < .5 ? Math.sin(u / .5 * Math.PI) : 0, b = u >= .5 ? Math.sin((u - .5) / .5 * Math.PI) : 0;
        p.rx = -1.1 - b * .25; p.lx = -1.1 - b * .25; p.re = p.le = -.8 + b * .3; p.rz = -.2 - q * .5; p.lz = .2 - q * .5; p.ty = q * .2; p.tx = .15 + b * .1; }
      // glassblowing: the pipe to the lips, turning it slowly in both hands
      else if (k === 'blow') { const t = now / 500; p.rx = -1.45; p.lx = -1.35; p.re = -1.7; p.le = -1.5; p.rz = -.25 + Math.sin(t) * .08; p.lz = .3 - Math.sin(t) * .08; p.hx = -.08; p.tx = .05 + Math.max(0, Math.sin(t * 1.3)) * .06; }
      // writing: bent over the desk, a small quick hand, the other holding the page
      else if (k === 'write') { const t = now / 90; p.tx = .38; p.hx = .25; p.rx = -.95 + Math.sin(t) * .05; p.re = -1.3; p.rz = -.1 + Math.cos(t * .7) * .06; p.lx = -.85; p.le = -1.15; p.lz = .22; }
      // press: lean in and push down with both hands
      else if (k === 'press') { const u = (now % 1500) / 1500, q = u < .5 ? ease(u / .5) : 1 - ease((u - .5) / .5); p.rx = p.lx = mix(-1.5, -.9, q); p.re = p.le = mix(-1.1, -.25, q); p.rz = -.15; p.lz = .15; p.tx = .2 + q * .2; p.bob = -.03 * q; }
      // dipping candles: lower the frame of wicks into the vat and lift it out to cool
      else if (k === 'dip') { const u = (now % 2200) / 2200, q = u < .3 ? ease(u / .3) : u < .5 ? 1 : 1 - ease((u - .5) / .5); p.rx = p.lx = mix(-1.5, -.7, q); p.re = p.le = mix(-1.2, -.5, q); p.rz = -.25; p.lz = .25; p.tx = .15 + q * .2; }
      // crawling through a squeeze, flat on the belly (the body is laid down elsewhere)
      else if (k === 'crawl') { const t = now / 180; p.crawl = true; p.rx = -2.6 + Math.sin(t) * .5; p.lx = -2.6 - Math.sin(t) * .5; p.re = p.le = -.3; p.legs = Math.sin(t) * .4; p.hx = -.9; }
      // on a balance log: arms out wide, the body wobbling a little from side to side as you step
      else if (k === 'balance') { const t = now / 330 + seed, w = Math.sin(t) * .2; p.lx = p.rx = 0; p.lz = -1.5 + w; p.rz = 1.5 + w; p.le = p.re = 0; p.hx = -.12; p.tx = .04; p.ty = w * .5; }
      // on the climbing net: leaning in to it, hands out in front gripping the rope one over the other, feet finding the
      // strands; going down the far side the same, played backwards
      else if (k === 'netclimb') { const t = (work.down ? -now : now) / 200, s = Math.sin(t); p.rx = -1.85 + s * .3; p.lx = -1.85 - s * .3; p.re = -.55 - Math.max(0, s) * .45; p.le = -.55 - Math.max(0, -s) * .45; p.rz = -.12; p.lz = .12; p.legs = .35 + s * .35; p.tx = .28; p.hx = work.down ? .15 : -.15; }
      // sitting on the thwart: thighs forward, shins down; at the oars the hands drive the handles forward as the
      // blades sweep back through the water, then draw them in again with the blades lifted (same beat as the oars)
      else if (k === 'row') { p.pair = true; p.legs = -1.45; p.kl = p.kr = 1.4; p.bob = -HIP * .95 * sc; p.rz = -.08; p.lz = .08;
        // facing the stern: at the catch you lean forward with your arms out to the handles; on the drive your back
        // swings you back and then your arms pull the handles in to your ribs; on the way back your arms push out
        // first and your body follows. d runs 0 (catch) to 1 (finish), on the same beat as the oars.
        if (work.oars) { const u = work.go ? now / ROW_MS : Math.PI, d = (1 + Math.sin(u)) / 2, drive = Math.cos(u) > 0;
          const body = drive ? ease(d / .75) : ease((d - .25) / .75), arm = drive ? ease((d - .35) / .65) : ease(d / .65);
          p.tx = .42 - body * .78; p.rx = p.lx = -1.45 + arm * 1.9 + body * .2; p.re = p.le = -.08 - arm * 1.72; // (finish: elbows back past the ribs, forearms level) p.rz = -.22; p.lz = .22;
          p.legs = -1.45 + body * .25; p.kl = p.kr = 1.5 - body * .45; p.hx = -.1 + body * .15; }
        else { p.rx = p.lx = -.55; p.re = p.le = -.6; p.tx = .08; } }
      // on the rope swing: both hands high on the rope, knees drawn up as you fly out over the water
      else if (k === 'swing') { const t = now / 260; p.rx = p.lx = -2.95; p.re = p.le = -.15; p.rz = -.08; p.lz = .08; p.legs = .75 + Math.sin(t) * .1; p.tx = -.08 + Math.sin(t) * .05; p.hx = .12; }
      // the rope swing (phases set by the rope positioning in draw): a sprint to the bank, a leap with both arms out for
      // the rope, a pendulum swing with the legs kicking forward, letting go and flying on, then landing with bent knees
      else if (k === 'ropeswing') { const q = work.q || 0; p.rz = -.1; p.lz = .1;
        if (!work.ph) { const t = now / 68, w = Math.sin(t), c = Math.cos(t); p.legs = w * .9; p.kl = .2 + Math.max(0, -c) * 1.45; p.kr = .2 + Math.max(0, c) * 1.45; p.both = true;
          p.lx = -w * 1.05 - .15; p.rx = w * 1.05 - .15; p.le = p.re = -1.35; p.lz = -.12; p.rz = .12; p.tx = .24; }
        else if (work.ph === 1) { p.rx = p.lx = mix(-1.3, -2.85, q); p.re = p.le = -.1; p.pair = true; p.legs = -.35 - Math.sin(q * Math.PI) * .45; p.kl = p.kr = .5 + Math.sin(q * Math.PI) * .6; p.tx = .25 - q * .2; }
        else if (work.ph === 2) { p.rx = p.lx = -2.95; p.re = p.le = -.12; p.rz = -.06; p.lz = .06; p.pair = true; p.legs = mix(.25, -1.0, q); p.kl = p.kr = mix(.9, .25, q); p.tx = mix(.12, -.22, q); p.hx = .1; }
        else if (work.ph === 3) { p.rx = p.lx = mix(-2.7, -1.2, q); p.re = p.le = -.2; p.lz = -.35 * q; p.rz = .35 * q; p.pair = true; p.legs = mix(-.9, -.3, q); p.kl = p.kr = mix(.3, .7, q); p.tx = mix(-.2, .15, q); }
        else { p.rx = p.lx = mix(-1.1, -.2, q); p.re = p.le = -.3; p.lz = -.3 * (1 - q); p.rz = .3 * (1 - q); p.crouch = .6 * (1 - q); p.tx = .2 * (1 - q); } }
      // over the low wall: hands down on the top, a hop over
      // reach for the top, plant both hands and swing the knees up and over, then drop down and land with bent legs
      else if (k === 'vault') { const sv = work.s != null ? work.s : 0; p.rz = -.12; p.lz = .12; p.legs = 0; p.kl = p.kr = .1;
        if (sv < -.3) { const q = ease((sv + .95) / .65); p.rx = p.lx = mix(-.5, -1.05, q); p.re = p.le = -.35; p.tx = .1 + q * .25; p.crouch = .35 * q; }
        else if (sv < .3) { const q = ease((sv + .3) / .6); p.rx = p.lx = mix(-1.05, -.25, q); p.re = p.le = -.1; p.tx = .32 - q * .1; p.crouch = .9; p.hx = .1; }
        else { const q = ease((sv - .3) / .55), land = Math.max(0, (sv - .7) / .3); p.rx = p.lx = mix(-.25, -1.15, q); p.re = p.le = -.25; p.lz = .12 - q * .5; p.rz = -.12 + q * .5; p.tx = .22 - q * .05; p.crouch = .9 - q * .55 + Math.sin(Math.min(1, land) * Math.PI) * .2; } }
      // climbing: hands reaching up one over the other
      else if (k === 'climb') { const t = now / 200; p.rx = -2.7 + Math.sin(t) * .35; p.lx = -2.7 - Math.sin(t) * .35; p.re = -.4 - Math.max(0, Math.sin(t)) * .5; p.le = -.4 - Math.max(0, -Math.sin(t)) * .5; p.rz = -.2; p.lz = .2; p.legs = Math.sin(t) * .5; p.hx = -.3; }
      // edging along a ledge, back to the wall, arms spread against the rock
      else if (k === 'ledge') { const t = now / 300; p.lx = -.2; p.rx = -.2; p.lz = -1.2 + Math.sin(t) * .1; p.rz = 1.2 + Math.sin(t) * .1; p.le = p.re = -.2; p.tx = -.12; p.legs = Math.abs(Math.sin(t)) * .3; }
      // pulling a plant: a firm two-handed tug
      else if (k === 'pull') { const u = (now % 1100) / 1100, q = u < .6 ? ease(u / .6) : 1 - ease((u - .6) / .4); p.rx = p.lx = mix(-.6, -1.2, q); p.re = p.le = -.5; p.rz = -.15; p.lz = .15; p.tx = mix(.45, .05, q); p.legs = .35; }
      else if (k === 'smith') { const [a, hit] = swingCurve((now % 700) / 700, -1.9, -.6, -.8); p.rx = a; p.re = -1.2 * (1 - hit) - .25; p.lx = -.7; p.le = -.8; p.lz = .2; p.tx = .1 + hit * .12; }
      else if (k === 'stir') { const t = now / 300; p.rx = -.7 + Math.sin(t) * .12; p.re = -.9; p.rz = -.15 + Math.cos(t) * .18; p.lx = -.3; p.le = -1.2; p.tx = .18; }
      else if (k === 'kneel') { const t = now / 240; p.sink = -.16; p.legs = .9; p.tx = .45; p.rx = -1 + Math.sin(t) * .15; p.lx = -.9 - Math.sin(t) * .12; p.re = p.le = -.6; p.rz = -.1; p.lz = .1; }
      else if (k === 'reach') { const u = (now % 1200) / 1200, r = u < .4 ? ease(u / .4) : 1 - ease((u - .4) / .6); p.rx = -.5 - r * .8; p.re = -.9 + r * .7; p.rz = -.15; p.lx = -.2; p.le = -.4; p.tx = .08 + r * .12; p.fwd = r * .06; }
      else if (k === 'sleep') { p.lx = p.rx = .05; p.le = p.re = -.1; p.lz = -.05; p.rz = .05; p.legs = 0; p.bob = 0; p.hx = -.1; }
      else if (k === 'talk') {
        // whoever has just spoken talks with their hands; the other listens, one hand on the hip, nodding along
        if (now - (e.sayAt || -1e9) < 2400) { const t = now / 210 + seed; p.rx = -1 + Math.sin(t) * .5; p.re = -1.2 + Math.sin(t * 1.7) * .35; p.rz = -.3 + Math.cos(t * .9) * .2; p.lx = -.6 + Math.sin(t * 1.3 + 1) * .4; p.le = -1 + Math.cos(t * 1.1) * .3; p.lz = .25; p.tx = .04 + Math.sin(t * .7) * .05; p.ty = Math.sin(t * .45) * .14; p.hx = Math.sin(t * .9) * .1; }
        else { const t = now / 520 + seed; p.lx = p.rx = .5; p.le = p.re = -.35; p.lz = .16; p.rz = -.16; p.hx = Math.max(0, Math.sin(t)) * .22; p.ty = .06; }
      }
      else if (k === 'smelt') { const t = (Math.sin(now / 420) + 1) / 2; p.rx = p.lx = -1.1 + t * .3; p.re = p.le = -.4 - t * .5; p.tx = .12 + t * .08; }
      else { const t = now / 260; p.rx = -.7 + Math.sin(t) * .14; p.lx = -.7 - Math.sin(t) * .14; p.re = p.le = -.9; p.rz = -.15; p.lz = .15; p.tx = .22; }
    }
    // standing ready to fight: weapon up, shield forward
    const ft = e === P && fightTarget(), fighting = e === P ? ft && (Combat.on ? distTo(ft) <= playerReach() + .3 : inRange(P.x, P.y, ft)) : e.target === true;
    if (fighting && (!moving || locked) && !work) {
      if (m.bowG) { p.lx = -1.62; p.le = -.05; p.lz = .05; p.rx = -1.6; p.re = -2.2; p.rz = -.25; p.ty = .35; p.legs = .25; }
      else { p.rx = -.35; p.re = -1.1; p.lx = -.45; p.le = m.shield ? -1.2 : -1.4; p.lz = .15; p.legs = .2; p.tx = .1; }
      if (!moving) { p.crouch = .3; p.ty += .2; }
    }
    // attacking: a slash with a weapon, a punch without one, or loosing an arrow and drawing the next
    const su = (now - (e.swing || -1e9)) / 460;
    if (su >= 0 && su < 1 && m.bowG) {
      p.lx = -1.62; p.le = -.05; p.lz = .05; p.rz = -.25; p.ty = .35;
      if (su < .2) { const k = ease(su / .2); p.re = -2.2 + k * 1.4; p.rx = -1.6 + k * .4; p.tx = -k * .05; }
      else { const k = ease((su - .2) / .8); p.re = -.8 - k * 1.4; p.rx = -1.2 - k * .4; }
    } else if (su >= 0 && su < 1) {
      if (m.armed || e === P && P.equip && P.equip.weapon) {
        const a = su < .3 ? mix(-.5, -2.7, su / .3) : su < .5 ? mix(-2.7, -.25, (su - .3) / .2) : mix(-.25, -.55, (su - .5) / .5), hit = su < .3 ? 0 : su < .5 ? (su - .3) / .2 : 1 - (su - .5) / .5;
        p.rx = a; p.re = su < .3 ? mix(-.4, -1.6, su / .3) : su < .5 ? mix(-1.6, -.08, (su - .3) / .2) : mix(-.08, -.5, (su - .5) / .5); p.rz = -.2 + hit * .1; p.ty = su < .3 ? -ease(su / .3) * .45 : -.45 + ease((su - .3) / .2) * .8 - (su > .5 ? ease((su - .5) / .5) * .35 : 0); p.tx = hit * .2; p.fwd = hit * .14;
      } else {
        const hit = su < .25 ? 0 : su < .4 ? ease((su - .25) / .15) : 1 - ease((su - .4) / .6);
        p.rx = su < .25 ? mix(-.6, -.3, su / .25) : -.3 - hit * 1.3; p.re = su < .25 ? mix(-1, -1.9, su / .25) : -1.9 + hit * 1.85; p.ty = -.2 + hit * .45; p.fwd = hit * .16; p.tx = hit * .12;
      }
    }
    // being hit: a block (shield up, or arms raised) if it missed, a flinch if it hurt
    const bu = (now - (e.blockAt || -1e9) - 90) / 380, hu = (now - (e.hurtAt || -1e9) - 90) / 340;
    if (bu >= 0 && bu < 1) { const k = bu < .3 ? ease(bu / .3) : 1 - ease((bu - .3) / .7);
      if (m.shield) { p.lx = p.lx * (1 - k) - 1.1 * k; p.le = p.le * (1 - k) - 1.3 * k; p.lz = .5 * k; p.ty = -.25 * k; } else { p.lx = p.lx * (1 - k) - 1.3 * k; p.rx = p.rx * (1 - k) - 1.3 * k; p.le = p.re = -.15 - 1.6 * k; p.lz = .55 * k; p.rz = -.55 * k; }
      p.two = false;
      p.tx -= .14 * k; p.fwd -= .06 * k; }
    if (hu >= 0 && hu < 1) { const k = hu < .2 ? ease(hu / .2) : 1 - ease((hu - .2) / .8); p.tx -= .32 * k; p.fwd -= .14 * k; p.hx = -.3 * k; p.lx += .3 * k; p.rx += .3 * k; p.le -= .5 * k; p.re -= .5 * k; p.two = p.two && k < .3; }
    // falling over when knocked out
    const du = e.dead ? (now - (e.diedAt || now)) / 550 : -1;
    if (du >= 0) { p.roll = ease(du) * 1.45; p.sink = -ease(du) * .15; p.lx = p.rx = -.3; p.two = false; }
    // holding an umbrella up over your head in the right hand
    if (umb && !(su >= 0 && su < 1)) { p.rx = -.5 + (moving ? Math.sin(now / 95 + seed) * .05 : 0); p.re = -1.15; p.rz = -.12; p.two = false; }
    // caught in the rain with no umbrella: both hands up over the head, hunched forward
    else if (m.coverHead && !work && !(su >= 0 && su < 1)) { p.lx = p.rx = -2.45; p.le = p.re = -2.05; p.lz = .5; p.rz = -.5; p.tx += .12; p.hx = (p.hx || 0) + .1; p.two = false; }
    if (p.sink <= -.14 && !e.dead && !p.crawl && m.knees) { p.kneel = 1; p.sink = -.2 * sc; }
    // whenever the kind of pose changes (starting or stopping, a new job, squaring up to fight) the limbs move to the
    // new pose over a moment instead of jumping
    const key = (moving ? (sprint ? 'r' : 'm') : 's') + (work ? work.kind : '') + (fighting ? 'f' : '') + (umb ? 'u' : '') + (m.coverHead ? 'h' : '') + (e.dead ? 'd' : '');
    if (key !== m.pkey) { m.pkey = key; m.blendT = now; }
    const dtp = Math.min(.1, Math.max(0, (now - (m.lastT || now)) / 1000)); m.lastT = now;
    if (m.pp && now - m.blendT < 450) { const k = Math.min(1, dtp * 9); for (const f of POSE_F) p[f] = m.pp[f] + (p[f] - m.pp[f]) * k; }
    const pp = m.pp || (m.pp = {}); for (const f of POSE_F) pp[f] = p[f];
    // crouched (a fighting stance): both thighs forward, knees bent twice as far, the hips lowered to keep the feet down
    const cr = p.crouch;
    m.legs[0].rotation.set(p.legs * p.ahead - cr, 0, Math.max(0, p.legs) * p.side * .7); m.legs[1].rotation.set((p.pair ? p.legs : moving || p.both ? -p.legs : -p.legs * .3) * p.ahead - cr, 0, Math.max(0, -p.legs) * p.side * .7);
    if (m.knees) {
      m.knees[0].rotation.x = p.kl + cr * 2; m.knees[1].rotation.x = p.kr + cr * 2; p.bob -= HIP * (1 - Math.cos(cr)) * sc;
      // kneeling at work: one foot planted in front, the other knee on the ground
      const kn = p.kneel;
      if (kn > .001) { const L0 = m.legs[0].rotation, L1 = m.legs[1].rotation, K0 = m.knees[0].rotation, K1 = m.knees[1].rotation;
        L0.x = mix(L0.x, -1.45, kn); K0.x = mix(K0.x, 1.5, kn); L1.x = mix(L1.x, .25, kn); K1.x = mix(K1.x, 1.75, kn); }
    }
    m.arms[0].rotation.set(p.lx, 0, p.lz); m.arms[1].rotation.set(p.rx, 0, p.rz);
    m.arms[0].position.copy(SHOULDER_L); m.elbows[0].rotation.set(p.le, 0, p.lez); m.elbows[1].rotation.set(p.re, 0, p.rez);
    if (m.umbG) m.umbG.rotation.set(-(p.tx + p.rx + p.re), 0, -p.rz);
    m.torso.rotation.set(p.tx, p.ty, p.tz || 0);
    if (p.two) reachLeft(m); // both hands on the handle
    if (m.bowG) m.bowG.rotation.x = -(p.lx + p.le);
    if (m.head) m.head.rotation.set(p.hx, p.hy != null ? p.hy : work ? 0 : Math.sin(now / 1800 + seed) * .15, 0);
    return p;
  }
  function animalPose(m, e, now, moving) {
    const p = { fwd: 0, bob: 0, pitch: 0, roll: 0, sink: 0 }, seed = (e.sx || 0) * 3.1 + (e.sy || 0);
    const w = moving ? Math.sin(now / 90) * .7 : 0;
    m.legs.forEach((l, i) => l.rotation.x = (i % 2 ? -w : w) * (i >= 2 ? -1 : 1));
    if (moving) p.bob = Math.abs(Math.sin(now / 90)) * .03;
    else if (m.type === 'chicken') { const u = (now / 1000 + seed) % 3.2; if (u < .5) p.pitch = Math.sin(u / .5 * Math.PI * 2) ** 2 * .7; }
    else if (m.type === 'cow') { const u = (now / 1000 + seed) % 9; p.pitch = u < 5 ? ease(u) * .22 * (1 - ease(u - 4)) : 0; }
    else p.bob = Math.sin(now / 500 + seed) * .008;
    // a lunge to bite or charge, a jolt when hit
    const su = (now - (e.swing || -1e9)) / 420;
    if (su >= 0 && su < 1) { const k = su < .35 ? -ease(su / .35) * .3 : ease((su - .35) / .2) * 1.3 - (su > .55 ? ease((su - .55) / .45) * 1.3 : 0); p.fwd = .2 * k; p.pitch = .2 * k; }
    const hu = (now - (e.hurtAt || -1e9) - 90) / 300;
    if (hu >= 0 && hu < 1) { const k = 1 - ease(hu); p.fwd -= .12 * k; p.pitch -= .25 * k; p.bob += .06 * k; }
    const du = e.dead ? (now - (e.diedAt || now)) / 550 : -1;
    if (du >= 0) { p.roll = ease(du) * 1.5; p.sink = -ease(du) * .1; }
    return p;
  }
  let lastNow = 0, lastDt = .016, waterFrame = 0, smokeAt = 0;
  const flutter = [], jumps = [], fireflies = [], birds = []; let nextJump = 0, nextFlock = 0;
  let pBoat = null;
  // On the first frame, build every person and animal model and send the whole world to the graphics card at once,
  // while the game is still starting. Otherwise each new place you walk into is uploaded the moment it comes on screen,
  // and that shows up as a stutter, worst on phones.
  // This runs a few models per frame behind the title card (whose Continue button waits for it), then sends it all at once.
  let warmed = false, frameNo = 0, warmList = null, warmDone = 0;
  const warmBuilt = [];
  function warmUp(px, pz) {
    if (!warmList) warmList = [...G.mobs, ...G.npcs].filter(e => !models.has(e));
    const t0 = performance.now();
    while (warmDone < warmList.length && performance.now() - t0 < 12) {
      const e = warmList[warmDone++];
      try { if (!models.has(e)) { const m = modelOf(e); m.root.position.set(e.x, heightAt(e.x, e.y), e.y); m.root.visible = false; warmBuilt.push(m); } } catch (er) { console.warn('model skipped', er); }
    }
    if (warmDone < warmList.length) return;
    warmed = true;
    try {
      const built = warmBuilt;
      const culled = [];
      scene.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
      for (const m of built) m.root.visible = true;
      const clip = renderer.clippingPlanes; renderer.clippingPlanes = [];
      renderer.compile(scene, cam); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
      renderer.clippingPlanes = clip;
      for (const o of culled) o.frustumCulled = true;
      for (const m of built) m.root.visible = false;
    } catch (er) { console.warn('warm-up skipped', er); }
  }
  function draw(now, t) {
    const dt = Math.min(.05, (now - (lastNow || now)) / 1000); lastNow = now; lastDt = dt; frameNo++;
    t = Math.max(0, Math.min(1, t));
    let [px, pz] = entPos(P, t);
    // moving freely with the joystick: draw you where you really are, and glide back onto the tiles when you start something
    if (P.free) {
      if (P.blendAt) { const k = Math.min(1, (now - P.blendAt) / 220), e = k * k * (3 - 2 * k); px = P.fx + (px - P.fx) * e; pz = P.fy + (pz - P.fy) * e; if (k >= 1) { P.free = false; P.blendAt = 0; } }
      else { px = P.fx; pz = P.fy; }
    }
    if (WORLD) streamWorld(px, pz);
    const py = P.flags.afloat ? -.14 : heightAt(px, pz), dark = deep();
    prayAura(now, dt, px, py, pz);
    // the dungeon lies past the east edge of the world: each side is cut away while you are in the other
    renderer.clippingPlanes = dark ? DEEP_CLIP : SURFACE_CLIP;
    camTarget.lerp(new V3(px, py, pz), camTarget.lengthSq() ? Math.min(1, dt * 12) : 1);
    if (yawSpin) { yawGoal = null; setYaw(camYaw + yawSpin * dt * 2.2); }
    if (yawGoal !== null) { let d = ((yawGoal - camYaw + Math.PI * 3) % TAU) - Math.PI; if (Math.abs(d) < .01) { setYaw(yawGoal); yawGoal = null; } else setYaw(camYaw + d * Math.min(1, dt * 9)); }
    updateCam();
    if (view === 'iso') { cam = ocam; cam.position.copy(camTarget).add(camOff); cam.lookAt(camTarget); }
    else {
      // the keys and the stick steer by the camera, so turning while you walk turns your path too
      if (rawStick && !G.paused) G.stick = closeDir(rawStick[0], rawStick[1]);
      placeClose(px, py, pz);
      convoCam(dt);
      // in first person you face wherever you look (unless locked on to a monster)
      if (view === 'first' && !(Combat.on && Combat.lockOn && lockOk(Combat.lock))) { const fx = -Math.cos(camYaw), fz = -Math.sin(camYaw); P.yaw = Math.atan2(fx, fz); P.dir = dirOf(fx, fz, P.dir); }
    }
    updateSky();
    if (!cheapShadows) { sun.position.copy(camTarget).add(sky.dir); sun.target.position.copy(camTarget); }
    const cover = updateWeather(now, view === 'iso' ? camTarget.x : cam.position.x, view === 'iso' ? camTarget.y : cam.position.y, view === 'iso' ? camTarget.z : cam.position.z, dark);
    waterMesh.visible = !dark; // (the open sea reaches under the caves, out east)
    if (dark) { skyDome.visible = false; scene.background = CAVE_BG; hemi.intensity = .38; hemi.color.set(0xdcebff); hemi.groundColor.set(0x5c4a30); sun.intensity = 0; scene.fog = null; }
    else {
      scene.background = sky.sea; sun.color.copy(sky.sun); sun.intensity = sky.sunI;
      hemi.color.copy(sky.hs); hemi.groundColor.copy(sky.hg); hemi.intensity = sky.hi;
      fog.color.copy(sky.sea); scene.fog = fog;
      // in the close views the sky is overhead: a pale sky colour, with the far sea fading into it
      // cloud dims the sun and greys the light
      sun.intensity *= 1 - cover * .55; hemi.intensity *= 1 - cover * .12;
      edgeK.value = view === 'iso' ? 1 : 0;
      skyDome.visible = view !== 'iso';
      if (view !== 'iso') {
        // the sky's colours for this time of day and weather; the far ground fades into the horizon colour
        const ph = sky.phase, dusk = Math.max(0, (sky.washA - .12) / .18) * (1 - sky.night * .6);
        skyZen.copy(DAY_ZEN).lerp(NIGHT_ZEN, sky.night); skyHor.copy(DAY_HOR).lerp(NIGHT_HOR, sky.night).lerp(sky.wash, dusk * .5);
        _grey.setScalar(skyZen.r * .3 + skyZen.g * .5 + skyZen.b * .2); skyZen.lerp(_grey, cover * .7);
        _grey.setScalar((skyHor.r * .3 + skyHor.g * .5 + skyHor.b * .2) * .95); skyHor.lerp(_grey, cover * .6);
        skyU.uZen.value.copy(skyZen); skyU.uHor.value.copy(skyHor); skyU.uSunC.value.copy(sky.sun); skyU.uNight.value = sky.night; skyU.uCover.value = cover; skyU.uTime.value = now / 1000;
        // the sun rises in the east (+x), climbs, and sets in the west; at night the moon crosses
        const d = ph / .66, m = (ph - .66) / .34;
        skyU.uSun.value.set(Math.cos(Math.PI * d), Math.sin(Math.PI * d) * .9, .35);
        skyU.uMoon.value.set(Math.cos(Math.PI * Math.max(0, m)), ph > .62 ? Math.max(.05, Math.sin(Math.PI * Math.max(0, m)) * .8) : -1, -.3);
        skyDome.position.copy(pcam.position);
        scene.background = skyHor; fog.color.copy(skyHor); fog.near = 22; fog.far = 62;
      } else { fog.near = 56; fog.far = 92; }
      // in the rain a grey mist hangs in the air: the further off, the more it is lost in it, thickest in a downpour
      if (wetNow > 0) {
        const w = Math.min(1, wetNow * 1.25); _grey.setScalar((fog.color.r * .3 + fog.color.g * .5 + fog.color.b * .2) * .92); _grey.b *= 1.04;
        fog.color.lerp(_grey, w * .7);
        if (view !== 'iso') { fog.near -= w * 19; fog.far -= w * 36; scene.background = fog.color; skyU.uHor.value.copy(fog.color); skyU.uZen.value.lerp(fog.color, w * .5); } else { fog.near -= w * 14; fog.far -= w * 18; }
      }
      uWetSky.value.copy(fog.color);
    }
    // a colour wash over the whole view (warm in the evening, blue at night) and lamp-lit windows after dark
    const washA = dark ? 0 : sky.washA * (postOn ? .55 : 1);
    gradeEl.style.background = `rgba(${Math.round(sky.wash.r * 255)},${Math.round(sky.wash.g * 255)},${Math.round(sky.wash.b * 255)},${washA.toFixed(3)})`;
    const nightGlow = dark ? 0 : sky.night;
    for (const wm of windowMats) wm.emissiveIntensity = nightGlow * 1.6;
    glowMat.emissiveIntensity = nightGlow * 1.5;
    // sunlight glints on the water by day; at night only a faint sheen
    waterMat.specular.copy(sky.sun).multiplyScalar(.13 * (1 - sky.night * .9)); // (soft: a sheen, not a white blaze)

    grassTime.value = now / 1000;
    { const d = sky.dir, k = 1 / Math.max(.35, d.y), L = Math.hypot(d.x, d.z) * k, m = L > 3.2 ? 3.2 / L : 1;
      cobSun.value.set(-d.x * k * m, -d.z * k * m); cobShadowMat.opacity = (dark ? .12 : .42 * (1 - sky.night * .75)); }
    // water ripples (drawn in its shader)
    waterTime.value = now / 1000;
    foamLap.value = Math.sin(now / 900);

    // trees: show stumps, and wobble the one being chopped
    const chopping = P.action && P.action.kind === 'gather' && P.action.obj.t === 'tree' && G.tick - P.anim < 2 ? P.action.obj : null;
    for (const set of treeSets) for (const o of set.trees) if (o._dead !== !!o.dead || o === chopping || o._wob) { placeTree(o, o === chopping ? Math.sin(now / 50) * .025 : 0); o._wob = o === chopping; }
    for (const r of rocks) r.ore.visible = !r.o.dead;

    // houses: when you are close the roof lifts away and the house is cut away round you, wall piece by wall piece
    // (Cut: pieces on the camera's side of you drop to a stub, the rest stay up; Up: all walls up; Low: all walls low)
    const cdl = Math.hypot(camOff.x, camOff.z) || 1, cdx = camOff.x / cdl, cdz = camOff.z / cdl, wk = Math.min(1, dt * 8);
    const pTile = World.idx(Math.round(px), Math.round(pz)), wmode = view === 'iso' ? wallMode : 1;
    for (const hs of houses) {
      // (in the close views a building is a building: walls and roof stay, and inside you see the open roof timbers)
      const b = hs.b, near = view === 'iso' ? px >= b.x - 2.5 && px <= b.x + b.w + 1.5 && pz >= b.y - 2.5 && pz <= b.y + b.h + 1.5 : b.tiles.has(pTile);
      hs.fade += ((near && view === 'iso' ? 0 : 1) - hs.fade) * Math.min(1, dt * 7);
      if (hs.beams) hs.beams.visible = view !== 'iso';
      hs.roof.visible = hs.fade > .02; hs.roof.traverse(o => { if (o.material) o.material.opacity = hs.fade; });
      // the piece-by-piece copy is made as you come up to the house, so it is ready by the time you reach it
      const close = px >= b.x - 7 && px <= b.x + b.w + 6 && pz >= b.y - 7 && pz <= b.y + b.h + 6;
      if (close && !hs.split) { hs.split = buildHouse(b, true); hs.split.grp.visible = false; }
      if (hs.split) {
        let up = true;
        for (const pt of hs.split.parts) {
          const goal = !near || wmode === 1 ? 1 : wmode === 2 || (pt.c && (pt.c[0] - px) * cdx + (pt.c[1] - pz) * cdz > -1.2) ? WALL_STUB : 1;
          pt.cur += (goal - pt.cur) * wk; if (Math.abs(pt.cur - 1) < .01) pt.cur = 1; else up = false;
          pt.g.scale.y = pt.cur; const tall = pt.cur > .9; if (pt.relief) pt.relief.visible = tall; if (pt.hide) pt.hide.visible = tall;
        }
        const show = near || !up; hs.split.grp.visible = show; hs.walls.visible = !show;
      }
      if (b.smoke && now - smokeAt > 260 && Math.random() < .6) burstAt(b.smoke.x, b.smoke.y, b.smoke.z, 'smoke', 1);
    }
    if (now - smokeAt > 260) smokeAt = now;
    // doors swing open for anyone stepping up to them and fall shut behind (only the ones near you are worked)
    for (const d of doorLeaves) {
      if (Math.abs(d.x - px) > 14 || Math.abs(d.z - pz) > 14) continue;
      let want = (d.x - px) ** 2 + (d.z - pz) ** 2 < 2.3;
      if (!want) for (const n of G.npcs) if ((n.x - d.x) ** 2 + (n.y - d.z) ** 2 < 2.3) { want = true; break; }
      const goal = want ? 1 : 0; if (d.a === goal) continue;
      d.a += (goal - d.a) * Math.min(1, dt * (want ? 9 : 4)); if (Math.abs(d.a - goal) < .01) d.a = goal;
      d.pv.rotation.y = d.sgn * d.a * Math.PI * .47;
    }

    // fires flicker, fishing spots ripple
    for (const f of anim.fires) { const k = 1 + Math.sin(now / 80 + f.seed) * .12 + Math.sin(now / 47 + f.seed) * .06; f.a.scale.y = .4 * f.k * k; f.b.scale.y = .26 * f.k * (2 - k); }
    for (const sl of anim.sails) sl.rotation.z = now / 1600;
    if (now - (anim.sprayAt || 0) > 120) { anim.sprayAt = now; for (const [x, y, z] of anim.fountains) if (Math.abs(x - px) < 14 && Math.abs(z - pz) < 14) burstAt(x, y + 1.25, z, 'water', 1); }
    if (anim.boats) anim.boats.position.y = Math.sin(now / 900) * .025;
    for (const g of anim.glows) g.material.color.setHSL(.07, 1, .5 + Math.sin(now / 120) * .05);
    // gates swing to open (inwards, away from the road side) or shut
    for (const g of anim.gates) { const want = g.o.open ? 1.45 : 0; g.a += (want - g.a) * Math.min(1, dt * 6); g.g.rotation.y = g.base + g.a; }
    for (const g of anim.spin) { g.m.rotation.y = now / 900 + g.s; g.m.position.y = g.y + Math.sin(now / 600 + g.s) * .06; }
    // the rope swing: held, it runs from the beam to your hands; let go, it swings back and forth and settles
    for (const r of anim.ropes) {
      const pm = models.get(P), held = pm && P._onRope === r;
      let tx, ty, tz;
      if (held) { const q = pm.root.position; tx = q.x + Math.sin(pm.yaw) * .1; tz = q.z + Math.cos(pm.yaw) * .1; ty = q.y + pm.height + .3; r.let = now; }
      else { const k = Math.max(0, 1 - (now - (r.let || -1e9)) / 4000), sw = Math.sin((now - (r.let || 0)) / 380) * .55 * k + Math.sin(now / 1700 + r.px) * .03;
        tx = r.px; tz = r.pz + Math.sin(sw) * r.len; ty = r.py - Math.cos(sw) * r.len; }
      _rv.set(tx - r.px, ty - r.py, tz - r.pz); const len = _rv.length() || 1;
      r.g.quaternion.setFromUnitVectors(_down, _rv.multiplyScalar(1 / len)); r.g.scale.set(1, len, 1);
      r.knot.position.set(tx, ty - (held ? .05 : 0), tz); r.knot.visible = !held;
    }
    for (const f of fruits) if (f.m) f.m.visible = f.show ? f.show(f) : !f.o.dead;
    for (const s of anim.spots) {
      const u = ((now / 1400 + s.seed / 100) % 1); s.ring.scale.setScalar(.6 + u * 1.4); s.ring.material.opacity = .75 * (1 - u); s.ring.position.x = s.o.x; s.ring.position.z = s.o.y;
      if (!s.F) continue;
      s.F.position.set(s.o.x, -.14, s.o.y); const t = now / 1000 + s.seed, P2 = s.parts;
      if (s.o.k === 'net') P2.forEach((b, i) => { const v = (t * .8 + i * .21) % 1; b.position.set(Math.sin(i * 2.4) * .22, v * .22, Math.cos(i * 2.4) * .22); b.scale.setScalar(.04 + v * .05); });
      else if (s.o.k === 'rod') { const v = (t / 3) % 1, j = v < .25 ? v / .25 : -1; P2[0].visible = j >= 0; if (j >= 0) { P2[0].position.set(0, Math.sin(j * Math.PI) * .45, (j - .5) * .6); P2[0].rotation.x = (j - .5) * 2.4; } }
      else if (s.o.k === 'cage') { const b = Math.sin(t * 2.2) * .03; P2[0].position.set(0, .1 + b, 0); P2[1].position.set(0, .2 + b, 0); P2[2].position.set(0, .32 + b, 0); P2[0].rotation.z = P2[1].rotation.z = P2[2].rotation.z = Math.sin(t * 1.6) * .12; }
      else { const a = t * .9; P2[0].position.set(Math.sin(a) * .32, .1, Math.cos(a) * .32); P2[0].rotation.y = a + Math.PI / 2; }
    }

    // characters
    const seen = new Set();
    const show = (e, x, z) => {
      const m = modelOf(e); seen.add(e); m.root.visible = true;
      if (m.baseS == null) m.baseS = m.root.scale.x; const ws = m.baseS * (view === 'iso' ? 1 : PEOPLE_K); if (m.root.scale.x !== ws) m.root.scale.setScalar(ws);
      const afl = e === P && P.flags.afloat;
      const moving = !afl && ((e.trail.length > 1 && !(e === P && e._wArr)) || (e.free && now - (e.movedAt || 0) < 90)); let y = heightAt(x, z);
      // standing in your boat, rocking on the swell; birds fly at your shoulder
      if (afl) y = -.1 + Math.sin(now / 700) * .02;
      if (e.fly) y += .95 + Math.sin(now / 260) * .07;
      // crossing an obstacle: up on the log, over the net, out over the pond on the rope
      if (e === P) {
        if (P.lift != null && P.agilBase) { const tgt = heightAt(P.agilBase[0], P.agilBase[1]) + P.lift; P._ly = P._lyOn ? P._ly + (tgt - P._ly) * Math.min(1, dt * 9) : y; P._lyOn = true; y = P._ly; }
        else if (P._lyOn) { P._ly += (y - P._ly) * Math.min(1, dt * 9); if (Math.abs(P._ly - y) < .02) P._lyOn = false; else y = P._ly; }
      }
      let work = e === P ? playerWork() : npcWork(e);
      // in your boat you sit on the thwart; in the skiff you row while you are under way (see the oars in draw)
      if (afl && (!work || work.kind === 'reach')) { const go = e.trail.length > 1 || (e.free && now - (e.movedAt || 0) < 90); work = { kind: 'row', go, oars: (P.flags.boat || 1) === 1 }; P._rowGo = go; }
      // diving off the pier, run by the clock: kneel at the edge and climb down into the water facing the pier, let go and
      // swim about under the dive spot (up to tread water for air now and then); when you stop, swim back, grab the edge,
      // pull yourself up and stand. The body is placed (and laid flat to swim) after the pose, below
      if (e === P) {
        const dv = work && work.kind === 'dive';
        if (dv && !m.dv) { const [fx, fz] = work.face, d = Math.hypot(fx - x, fz - z) || 1; m.dv = { t0: now, bx: x, bz: z, by: y, ux: (fx - x) / d, uz: (fz - z) / d, fx, fz, s: { x, y, z, p: 0, yaw: m.yaw || 0 } }; }
        if (m.dv && !dv && m.dv.out == null) m.dv.out = now;
        if (m.dv && m.dv.out != null && (moving || now - m.dv.out > 2200)) m.dv = null;
        if (m.dv) {
          const D = m.dv, S = D.s, SURF = -.1, t = now - D.t0, toDock = Math.atan2(-D.ux, -D.uz);
          if (dv) { D.fx = work.face[0]; D.fz = work.face[1]; }
          const ex = D.bx + D.ux * .66, ez = D.bz + D.uz * .66, lx = D.bx + D.ux * .3, lz = D.bz + D.uz * .3;
          let T, ph, q = 0, rate = 6;
          if (D.out == null) {
            if (t < 450) { ph = 'sit'; q = t / 450; T = { x: lx, y: D.by, z: lz, p: 0, yaw: toDock }; rate = 8; }
            else if (t < 1150) { ph = 'hang'; q = (t - 450) / 700; T = { x: ex, y: D.by + (SURF - .95 - D.by) * Math.min(1, q * 1.3), z: ez, p: 0, yaw: toDock }; rate = 10; }
            else if (!work.under) { ph = 'tread'; T = { x: D.bx + D.ux * 1.6, y: SURF - .95, z: D.bz + D.uz * 1.6, p: 0, yaw: S.yaw }; rate = 3; }
            else { ph = 'swim'; const a = (t - 1150) / 1400 + Math.atan2(D.uz, D.ux) + Math.PI, cx = D.bx + D.ux * 1.9, cz = D.bz + D.uz * 1.9; T = { x: cx + Math.cos(a) * .6, y: SURF - .24 + Math.sin(t / 300) * .05, z: cz + Math.sin(a) * .6, p: 1.4, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) }; rate = 2.6; }
          } else {
            const u = now - D.out;
            // swim in from a little way out, come upright, then reach up and grab the edge
            if (u < 550) { ph = 'swim'; T = { x: D.bx + D.ux * 2.2, y: SURF - .24, z: D.bz + D.uz * 2.2, p: 1.3, yaw: toDock }; rate = 4; }
            else if (u < 950) { ph = 'hang'; T = { x: ex, y: SURF - .95, z: ez, p: 0, yaw: toDock }; rate = 7; }
            else if (u < 1650) { ph = 'pull'; q = (u - 950) / 700; const k = Math.sin(q * Math.PI / 2); T = { x: ex + (lx - ex) * q, y: SURF - .95 + (D.by - SURF + .95) * k, z: ez + (lz - ez) * q, p: 0, yaw: toDock }; rate = 14; }
            else { ph = 'stand'; q = Math.min(1, (u - 1650) / 450); T = { x: lx + (D.bx - lx) * q, y: D.by, z: lz + (D.bz - lz) * q, p: 0, yaw: toDock }; rate = 14; }
          }
          const k = Math.min(1, dt * rate), dy = ((T.yaw - S.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          S.x += (T.x - S.x) * k; S.y += (T.y - S.y) * k; S.z += (T.z - S.z) * k; S.p += (T.p - S.p) * k; S.yaw += dy * k;
          const wet = S.y < SURF - .15, under = S.y < SURF - .15 && S.p > .6; if (wet !== !!D.wet || under !== !!D.under) burstAt(S.x + Math.sin(S.yaw) * .3, -.1, S.z + Math.cos(S.yaw) * .3, 'water', wet !== !!D.wet ? 16 : 8); D.wet = wet; D.under = under;
          work = { kind: 'dv', ph, q };
        }
      }
      // on the climbing net, kept up against it so the hands and feet are on the rope: the higher you are, the closer
      // in to the ridge, since the two faces lean together
      if (work && work.kind === 'netclimb' && P.action && P.action.ob) { const [ax, az] = P.action.ob.at, L = Math.max(0, (P._ly != null ? P._ly : y) - heightAt(ax, az)),
        r = .62 * Math.max(0, 1 - L / 1.55) * .9 + .14;
        if (Math.abs(x - ax) > r && Math.abs(x - ax) < 1.2 && Math.abs(z - az) < .3) x = ax + Math.sign(x - ax) * r;
        if (Math.abs(z - az) > r && Math.abs(z - az) < 1.2 && Math.abs(x - ax) < .3) z = az + Math.sign(z - az) * r; }
      // over the low wall: how far through the jump you are (-1 at the start tile, 0 over the top, 1 landed), and a hop
      // that lifts you clear of the stones instead of the steps up and down
      if (work && work.kind === 'vault' && P.action && P.action.ob) { const [ax, az] = P.action.ob.at, [fx, fz] = P.action.ob.from, dx = Math.sign(ax - fx), dz = Math.sign(az - fz);
        const sv = Math.max(-1, Math.min(1, (x - ax) * dx + (z - az) * dz)); work.s = sv;
        y = heightAt(ax, az) + 1.05 * Math.max(0, 1 - (sv / .8) ** 2); P._ly = y; }
      // the rope swing, run by the clock rather than the steps: sprint to the bank, leap and catch the rope, swing out on it
      // like a pendulum from the end of the beam, let go at the top of the swing and fly on to land on the far bank
      if (e === P) P._onRope = null;
      if (work && work.kind === 'ropeswing' && P.action && P.action.ob && anim.ropes.length) {
        const a = P.action, ob = a.ob; if (a.t0 == null) a.t0 = now;
        const r = anim.ropes.reduce((b, q) => Math.hypot(q.px - ob.at[0], q.pz - ob.at[1]) < Math.hypot(b.px - ob.at[0], b.pz - ob.at[1]) ? q : b);
        const [fx, fz] = ob.from, end = ob.path[ob.path.length - 1], L = Math.hypot(end[0] - fx, end[1] - fz), ux = (end[0] - fx) / L, uz = (end[1] - fz) / L;
        const g0 = heightAt(fx, fz), g1 = heightAt(end[0], end[1]), hand = m.height + .3, s0 = (r.px - fx) * ux + (r.pz - fz) * uz;
        const R = Math.max(.6, r.py - hand - Math.min(g0, g1) - .22), th = 1.05, gy = r.py - R * Math.cos(th) - hand, sg = s0 - R * Math.sin(th), sr = s0 + R * Math.sin(th);
        const T = now - a.t0, run = .3, side = 0; let sa, off = 0, ph, q;
        if (T < 380) { ph = 0; q = T / 380; sa = run * q; y = g0; off = side; }
        else if (T < 820) { ph = 1; q = (T - 380) / 440; sa = mix(run, sg, q); y = mix(g0, gy, q) + Math.sin(q * Math.PI) * .45; off = side * (1 - q); }
        else if (T < 2300) { ph = 2; q = (T - 820) / 1480; const phi = -th * Math.cos(Math.PI * q); sa = s0 + R * Math.sin(phi); y = r.py - R * Math.cos(phi) - hand; P._onRope = r; }
        else if (T < 2850) { ph = 3; q = (T - 2300) / 550; sa = mix(sr, L, q); y = mix(gy, g1, q * q) + Math.sin(q * Math.PI) * .25; }
        else { ph = 4; q = Math.min(1, (T - 2850) / 450); sa = L; y = g1; }
        x = fx + ux * sa - uz * off; z = fz + uz * sa + ux * off; work.ph = ph; work.q = q; work.face = [x + ux * 60, z + uz * 60]; P._ly = y; P._lyOn = true;
      }
      let yawTo = e.free && !e.blendAt && e.yaw != null ? e.yaw : moving && e._mvYaw != null ? e._mvYaw : dirYaw(e.dir);
      if (work && work.face) yawTo = Math.atan2(work.face[0] - x, work.face[1] - z);
      if (work && work.kind === 'row' && work.oars) yawTo += Math.PI; // a rower faces the stern
      if (e !== P && UI.dlg && UI.dlg.npc === e) { const qx = P.fx != null ? P.fx : P.x, qz = P.fy != null ? P.fy : P.y; if (Math.hypot(qx - x, qz - z) > .2) yawTo = Math.atan2(qx - x, qz - z); }
      m.yaw = turn(m.yaw, yawTo, Math.min(1, dt * 14));
      const p = m.kind === 'human' ? humanPose(m, e, now, moving, work) : animalPose(m, e, now, moving);
      if (m.eyes) lookAbout(m, e, now, x, z);
      if (m.kind === 'human' && e !== P) {
        // out in the rain everyone but the guards has an umbrella up (trainers at their posts too), put away again
        // indoors and under cover; the few with none hold their hands over their heads and hurry for a roof
        const wetHere = raining && !/guard|captain|soldier|knight/.test(e.type || '') && !World.buildings.some(b => b.tiles.has(World.idx(e.x, e.y))) && !(G.cover && G.cover.has(World.idx(e.x, e.y)));
        const want = wetHere && e.umb !== false; m.coverHead = wetHere && e.umb === false;
        if (want && !m.umbG) {
          const cols = ['#b8383a', '#2f5f9a', '#3f7a4a', '#d8a040', '#6a4a8a', '#2a2a30'], c = cols[(e.x * 7 + e.y * 13 + (e.hx || 0)) % cols.length], U = new Builder();
          // drawn upright from the hand: a hooked handle, the shaft, and the canopy over the head (the hand sits in
          // front of the shoulder, so the canopy is centred back over the head)
          const ox = 0, oz = 0;
          U.box('#3a2a20', 0, -.04, .025, .028, .05, .06).box('#3a2a20', 0, .3, 0, .025, .66, .025).add(CONE, c, M(ox, .74, oz, .95, .26, .95)).add(CONE, Art.shade(c, -.2), M(ox, .7, oz, .9, .2, .9))
            .box('#d8d0c0', ox, .89, oz, .03, .06, .03);
          for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; U.box(Art.shade(c, .15), ox + Math.cos(a) * .44, .61, oz + Math.sin(a) * .44, .03, .03, .03); }
          m.umbG = new THREE.Group(); m.umbG.add(U.mesh()); m.umbG.position.set(0, -ARM_FO, 0); m.elbows[1].add(m.umbG);
        }
        if (m.umbG) m.umbG.visible = want;
      }
      m.root.rotation.set(p.pitch || 0, m.yaw, p.roll || 0);
      m.root.position.set(x + Math.sin(m.yaw) * p.fwd, y + p.bob + (p.sink || 0), z + Math.cos(m.yaw) * p.fwd);
      // someone to talk to: a gold mark bobbing over their head (? someone you have not talked to yet, ! someone you can go back to and finish something with)
      if (e !== P) {
        if (m.isNpc == null) m.isNpc = G.npcs.includes(e);
        if (m.isNpc) {
          if (!m.markT || now - m.markT > 400) { m.markT = now; m.markC = typeof talkMark === 'function' ? talkMark(e.type) : null; }
          if (m.markC) {
            if (!m.markS) { m.markS = new THREE.Sprite(markMat(m.markC)); m.markS.renderOrder = 12; m.root.add(m.markS); }
            const sc = m.root.scale.y || 1; m.markS.material = markMat(m.markC); m.markS.visible = true;
            m.markS.position.set(0, (m.height + .58 + Math.sin(now / 320 + (e.x || 0)) * .05) / sc, 0); m.markS.scale.set(.33 / sc, .44 / sc, 1);
          } else if (m.markS) m.markS.visible = false;
        }
      }
      // asleep: lying on their back, in bed (head on the pillow) or on a bedroll on the floor
      const asleep = work && work.kind === 'sleep';
      if (asleep) {
        const [cx, cz] = work.bed || [x, z], yaw = work.bed ? 0 : m.yaw, top = work.bed ? (work.top || .5) : .2;
        m.root.rotation.order = 'YXZ'; m.root.rotation.set(-Math.PI / 2, yaw, 0);
        m.root.position.set(cx + Math.sin(yaw) * .62, heightAt(cx, cz) + top + Math.sin(now / 900) * .008, cz + Math.cos(yaw) * .62);
        if (!work.bed) { if (!m.roll) { m.roll = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x6a4a8a })); m.roll.scale.set(.62, 1.5, .06); m.roll.position.set(0, .62, -.2); m.root.add(m.roll); } m.roll.visible = true; }
        else if (m.roll) m.roll.visible = false;
      } else if (m.root.rotation.order !== 'XYZ') { m.root.rotation.order = 'XYZ'; m.root.rotation.set(p.pitch || 0, m.yaw, p.roll || 0); if (m.roll) m.roll.visible = false; }
      // the dodge roll: a forward tumble, turning round your middle so you never sink into the ground
      if (e === P && P.roll) {
        const u = Math.min(1, (now - P.roll.start) / (P.roll.end - P.roll.start)), a = u * TAU, c = .42;
        m.root.rotation.order = 'YXZ'; m.root.rotation.set(a, m.yaw, 0);
        m.root.position.set(x - Math.sin(m.yaw) * c * Math.sin(a), y + c - c * Math.cos(a), z - Math.cos(m.yaw) * c * Math.sin(a));
      }
      if (p.crawl) { m.root.rotation.order = 'YXZ'; m.root.rotation.set(1.3, m.yaw, 0); m.root.position.y = y + .12 + p.bob; }
      if (e === P && m.dv) { const S = m.dv.s, afloatY = S.y < -.6 ? Math.sin(now / 420) * .03 : 0; m.root.rotation.order = 'YXZ'; m.root.rotation.set(S.p, S.yaw, 0); m.root.position.set(S.x, S.y + afloatY + p.bob + p.sink, S.z); }
      if (e === P) {
        const it = work && work.tool, key = it ? (it.id || it) : '';
        if (key !== m.toolKey) { m.tool.clear(); if (it) m.tool.add(heldMesh(it)); markSeen(m.tool); m.toolKey = key; }
        // at work on a skill (or crossing an obstacle, diving, rowing) your weapon, shield and bow are put away: still
        // equipped, only out of sight until you are done
        const busy = !!work || !!P.action; m.weapon.visible = !busy; if (m.shieldG) m.shieldG.visible = !busy; if (m.bowG) m.bowG.visible = !busy;
        // an instrument being played rides on the body; the fiddle's bow is drawn back and forth with the right arm
        const ik = work && work.kind === 'play' ? work.inst : '';
        if (ik !== (m.instK || '')) { if (m.instG) { m.torso.remove(m.instG); m.instG = null; } if (ik) { m.instG = instMesh(ik); m.torso.add(m.instG); markSeen(m.instG); } m.instK = ik; }
        if (m.instG && m.instG.userData.bow) { const b = Math.sin(now / 330 + (m.seed || 0)), bw = m.instG.userData.bow;
          bw.position.set(-.1 + .86 * (.06 + b * .1), .375, .15 + .5 * (.06 + b * .1)); bw.rotation.set(0, -.5 - Math.PI / 2 + .1, .05); }
      } else if (m.kind === 'human' && work && work.tool && !m.toolKey) { m.tool.add(heldMesh(work.tool)); m.toolKey = work.tool; }
      fishLine(m, work, p, now, x, z);
      if (work && work.kind === 'harpoon' && work.face) { if (p.u >= .55 && (m._hu || 0) < .55) burstAt(work.face[0], -.1, work.face[1], 'water', 10); m._hu = p.u; }
      const hk = now - (e.hurtAt || -1e9), flash = hk >= 0 && hk < 140;
      m.mat.emissive.setRGB(flash ? .6 : 0, 0, 0);
      if (e.type === 'golem' && !flash) m.mat.emissive.set(0x10181a);
      return m;
    };
    const R2 = (view === 'iso' ? 26 : 56) ** 2;
    let wi = 0;
    for (const m of G.mobs) {
      if (m.dead && !(now - (m.diedAt || -1e9) < 650)) continue; const [x, z] = entPos(m, t);
      if ((x - px) ** 2 + (z - pz) ** 2 >= R2) continue;
      const md = show(m, x, z);
      // winding up a big move (action combat): it rises and trembles, and the shape where the blow will land fills in red
      if (m.wind && !m.dead) {
        const w = m.wind, u = Math.max(0, Math.min(1, (now - w.start) / (w.end - w.start)));
        md.root.position.y += u * .2; md.root.position.x += Math.sin(now / 26) * .03 * u;
        showWind(windMark(wi++), w, u, now);
      }
    }
    for (; wi < windMarks.length; wi++) windMarks[wi].g.visible = false;
    for (const n of G.npcs) {
      let [x, z] = entPos(n, t);
      // stallholders stand right at the back of their stall, not a whole tile away
      if (n.role === 'seller' && n.trail.length < 2) { const o = stallOf(n); if (o) { const d = Math.hypot(o.x - x, o.y - z), u = Math.max(0, 1 - .6 / d); x += (o.x - x) * u; z += (o.y - z) * u; } }
      if ((x - px) ** 2 + (z - pz) ** 2 < R2) show(n, x, z);
    }
    if (G.pet && !P.flags.afloat) { const [x, z] = entPos(G.pet, t); show(G.pet, x, z); }
    show(P, px, pz);
    if (view === 'first') { const m = models.get(P); if (m) m.root.visible = false; }
    // your boat, while you are out on the water
    if (P.flags.afloat) {
      const tier = P.flags.boat || 1;
      if (!pBoat || pBoat.tier !== tier) {
        if (pBoat) scene.remove(pBoat.m);
        const F = new Builder(); boatParts(F, tier, 0, 0, 0, 0, true); const g = new THREE.Group(); g.add(F.mesh()); const oars = [];
        if (tier === 1) for (const sd of [-1, 1]) {
          // an oar: the loom from a handle inboard out past the oarlock to a flat blade
          const O = new Builder(); O.box('#c9965a', sd * .22, 0, 0, .9, .04, .04).box('#b0844c', sd * .62, 0, 0, .22, .015, .1).box('#7a4a26', sd * -.18, 0, 0, .1, .05, .05);
          const pv = new THREE.Group(); pv.add(O.mesh()); pv.position.set(sd * .27, .24, -.34); pv.rotation.order = 'YXZ'; g.add(pv); oars.push([pv, sd]);
        }
        pBoat = { tier, m: g, oars }; scene.add(g);
      }
      // rowing: the blades dip and sweep back (the drive), then lift and swing forward again; resting, they lie still
      { const go = !!P._rowGo, u = go ? now / ROW_MS : Math.PI, sw = Math.sin(u) * .55, dip = go ? .25 + Math.cos(u) * .12 : .12;
        for (const [pv, sd] of pBoat.oars) { pv.rotation.y = sd * sw; pv.rotation.z = -sd * dip; } }
      const pm0 = models.get(P);
      pBoat.m.visible = true; pBoat.m.position.set(px, -.16 + Math.sin(now / 700) * .02, pz); pBoat.m.rotation.set(Math.sin(now / 900) * .03, (pm0 ? pm0.yaw : 0) + (pBoat.oars.length ? Math.PI : 0), Math.sin(now / 1100) * .04);
    } else if (pBoat) pBoat.m.visible = false;
    // people and animals out of range are hidden, not thrown away, so walking back to them never rebuilds their models
    // (rebuilding was what made the game hitch as you walked about); only those gone from the world are let go
    const sweep = frameNo % 120 === 0, live = sweep && new Set([...G.mobs, ...G.npcs, P, G.pet]);
    for (const [e, m] of models) if (!seen.has(e)) {
      if (m.root.visible) { if (e.dead) burstAt(e.x, heightAt(e.x, e.y), e.y, 'puff', 0); m.root.visible = false; }
      if (sweep && !live.has(e)) { scene.remove(m.root); m.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); models.delete(e); }
    }

    // blob shadows under people and animals (cheap shadows only), fainter as the sun weakens or hides behind cloud
    blobs.count = 0;
    if (cheapShadows && sun.intensity > .05) {
      // (each blob leans a little away from the sun, the way a real shadow falls)
      const sl = Math.hypot(sky.dir.x, sky.dir.z) || 1, ox = -sky.dir.x / sl * .12, oz = -sky.dir.z / sl * .12;
      for (const m of models.values()) { if (!m.root.visible || !m.root.parent || blobs.count >= BLOBS) continue;
        const r = m.root, s = (r.scale.x || 1) * (m.blob || .34);
        _bm.makeScale(s, 1, s).setPosition(r.position.x + ox * s * 3, r.position.y + .025, r.position.z + oz * s * 3); blobs.setMatrixAt(blobs.count++, _bm); }
      blobs.instanceMatrix.needsUpdate = true; blobMat.opacity = .5 * Math.min(1, sun.intensity / 2);
    }
    blobs.visible = blobs.count > 0;

    // ground markers
    hoverMesh.visible = !!hover && !UI.mode;
    if (hover) hoverMesh.position.set(hover[0], heightAt(hover[0], hover[1]) + .03, hover[1]);
    const tgt = fightTarget();
    ring.visible = !!tgt;
    if (tgt) { const [x, z] = entPos(tgt, t); ring.position.set(x, heightAt(x, z) + .03, z); }
    ground.sync(); syncFires(); syncTraps(); syncYard();

    placeLights(now, px, pz);
    if (!warmed) warmUp(px, pz);
    const wantsPointer = UI.dlg || UI.mode || G.paused || !$('#bigmap').hidden || $('#ctx') && !$('#ctx').hidden;
    if (locked() && wantsPointer) document.exitPointerLock();
    else if (view === 'first' && canLock && !locked() && !wantsPointer && !altFree && finePointer() && now - lockTry > 700) { lockTry = now; lockMouse(); }

    // where the mouse can't be held: rest it near an edge to keep turning
    // the close cameras centre on the visible part of the view, and the dot in first person marks that middle
    const vm = viewMid(); if (view !== 'iso') applyCam(vm);
    if (view === 'first') { const xl = Math.round(vm.x) + 'px', xt = Math.round(vm.y) + 'px', xh = $('#xhair');
      if (xh && (xh.style.left !== xl || xh.style.top !== xt)) { xh.style.left = xl; xh.style.top = xt; } }
    const soft = softLook(); document.body.classList.toggle('softlook', soft);
    if (soft && softMX >= 0) {
      const r = cv.getBoundingClientRect(), ex = (softMX - r.left) / r.width, ey = (softMY - r.top) / r.height, edge = .07;
      if (!edgeArmed && ex > .2 && ex < .8 && ey > .2 && ey < .8) edgeArmed = true;
      if (edgeArmed && ex >= 0 && ex <= 1 && ey >= 0 && ey <= 1) {
        const tx = ex < edge ? -(edge - ex) / edge : ex > 1 - edge ? (ex - 1 + edge) / edge : 0, ty = ey < edge ? (edge - ey) / edge : ey > 1 - edge ? -(ey - 1 + edge) / edge : 0;
        if (tx) { yawGoal = null; setYaw(camYaw + tx * dt * 2.4); }
        if (ty) camPitch = Math.max(-1.3, Math.min(1.2, camPitch + ty * dt * 1.4));
      }
    }
    if (postOn) renderer.setRenderTarget(rt);
    // the sun's shadow map is redrawn by hand: on a phone every other frame (the world stands still, and a walker's shadow
    // a frame behind can't be seen), on a computer every frame; never for the little face in the chat box
    renderer.shadowMap.autoUpdate = false;
    if (!cheapShadows) { sun.position.copy(camTarget).add(sky.dir); sun.target.position.copy(camTarget); renderer.shadowMap.needsUpdate = true; }
    else {
      const ax = Math.round(camTarget.x / SH_SNAP) * SH_SNAP, az = Math.round(camTarget.z / SH_SNAP) * SH_SNAP;
      _rv.copy(sky.dir).normalize();
      if (ax !== shAnchor.x || az !== shAnchor.z || Math.abs(camTarget.y - shAnchor.y) > 1 || _rv.dot(shDir) < .99996 || ++shAge > 45) {
        shAnchor.set(ax, camTarget.y, az); shDir.copy(_rv); shAge = 0; noEntShadows();
        sun.position.copy(shAnchor).add(sky.dir); sun.target.position.copy(shAnchor); renderer.shadowMap.needsUpdate = true;
      }
    }
    if (view === 'iso' && frameNo % 30 === 0) stampStencil();
    renderer.render(scene, cam);
    // a faint outline of the player shows through trees and walls in front of them
    const pm = models.get(P);
    if (pm && view === 'iso') { renderer.autoClear = false; xray.add(pm.root); renderer.render(xray, cam); scene.add(pm.root); renderer.autoClear = true; }
    if (postOn) {
      renderer.setRenderTarget(null);
      const U = postU; U.uOrtho.value = view === 'iso' ? 1 : 0; U.uNear.value = cam.near; U.uFar.value = cam.far; U.uFocus.value = view === 'iso' ? 60 : 0;
      // the shadow reach: half a tile, in pixels (from above), or that much at one unit away (up close)
      U.uRadK.value = view === 'iso' ? pxPerTile() / (W * dpr) * _bs.x * .45 : cam.projectionMatrix.elements[5] * _bs.y * .5 * .45;
      U.uHazeSpan.value = view === 'iso' ? 16 : 30;
      gradeFor(dark ? 0 : cloudCover(), dark);
      renderer.render(postScene, postCam);
    }
    if (view === 'iso') { convoK = 0; document.body.classList.remove('convo'); }
    drawPortrait();
    drawOverlay(now, t, dt, px, pz, dark);
    drawMini(px, pz);
    if (!$('#bigmap').hidden && (bigFlash || Math.floor(now / 150) !== drawMap.last)) { drawMap.last = Math.floor(now / 150); drawMap(); }
  }

  // fires the player lights: logs, flames and a light, gone when the fire burns out
  const litFires = new Map();
  function syncFires() {
    for (const o of G.fires) if (!litFires.has(o)) {
      const y = heightAt(o.x, o.y), b = new Builder().add(CYL, '#6b4423', M(0, .06, 0, .1, .6, .1, 0, Math.PI / 2, .5)).add(CYL, '#553319', M(0, .06, 0, .1, .6, .1, 0, Math.PI / 2, -.7)).add(CYL, '#7d5230', M(0, .1, 0, .09, .5, .09, Math.PI / 2, Math.PI / 2, .2));
      const g = new THREE.Mesh(b.geometry(), VC()); g.position.set(o.x, y, o.y); g.castShadow = true;
      const a = new THREE.Mesh(CONE, FLAME), c = new THREE.Mesh(CONE, FLAME2);
      a.scale.set(.22, .4, .22); c.scale.set(.12, .26, .12); a.position.set(o.x, y + .25, o.y); c.position.set(o.x, y + .19, o.y);
      const f = { a, b: c, k: 1, y, seed: o.x * 7 + o.y }, light = [o.x, y + .45, o.y, 0xff9040, 2.6];
      scene.add(g, a, c); anim.fires.push(f); LIGHT_SRC.push(light); litFires.set(o, { g, f, light });
    }
    for (const [o, r] of litFires) if (!G.fires.includes(o)) {
      scene.remove(r.g, r.f.a, r.f.b); r.g.geometry.dispose(); r.g.material.dispose();
      anim.fires.splice(anim.fires.indexOf(r.f), 1); LIGHT_SRC.splice(LIGHT_SRC.indexOf(r.light), 1); litFires.delete(o);
    }
  }
  // the building yard: the crafting bench and furniture you have set down (skills2.js), each turned the way you put it
  // (built round its own middle, front towards +z, so turning it is only a turn of its group)
  const yardMeshes = new Map();
  function yardPiece(k) {
    const b = new Builder(), legs = (c, w, d, hh, t = .06) => { for (const a of [-w / 2, w / 2]) for (const e of [-d / 2, d / 2]) b.box(c, a, hh / 2, e, t, hh, t); };
    if (k === 'craft_bench') {
      legs('#6b4423', .8, .46, .5, .08); b.box('#b58445', 0, .53, 0, .98, .08, .62).box('#7d5230', 0, .16, 0, .84, .04, .5).box('#a8733a', 0, .22, -.24, .84, .1, .04);
      b.box('#6b4423', -.36, .62, -.22, .14, .1, .1).box('#8b8a94', -.36, .69, -.22, .1, .04, .14).box('#d5d5e0', .22, .58, .06, .3, .02, .07).box('#6b4423', .4, .58, .06, .1, .03, .08);
      b.box('#c9965a', -.1, .59, .1, .26, .04, .1).box('#c9965a', .05, .63, .1, .22, .04, .1);
    } else if (k === 'f_bench') { legs('#8a5a2b', .7, .24, .26); b.box('#c9965a', 0, .29, 0, .86, .06, .32); }
    else if (k === 'f_chair') {
      legs('#8a5a2b', .36, .34, .26); b.box('#b07a40', 0, .29, 0, .44, .05, .42).box('#8a5a2b', -.19, .55, -.18, .05, .5, .05).box('#8a5a2b', .19, .55, -.18, .05, .5, .05).box('#b07a40', 0, .66, -.18, .4, .08, .04).box('#b07a40', 0, .5, -.18, .4, .06, .04);
    } else if (typeof YARD_LOOK === 'object' && YARD_LOOK[k]) {
      // furniture from crafts.js: [family, wood colour, frame colour]
      const [f, c, c2] = YARD_LOOK[k];
      if (f === 'bookcase') { b.box(c2, 0, .5, -.12, .8, 1, .04).box(c2, -.38, .5, 0, .04, 1, .28).box(c2, .38, .5, 0, .04, 1, .28); for (const y of [.04, .36, .68, .98]) b.box(c, 0, y, 0, .76, .04, .28); for (let i = 0; i < 9; i++) b.box(['#8a2a2a', '#2a4a8a', '#3a6a3a', '#a8803a'][i % 4], -.3 + (i % 5) * .14, .48 + Math.floor(i / 5) * .32, .02, .08, .2, .18); }
      else if (f === 'bed') { legs(c2, .7, .86, .26); b.box(c, 0, .24, 0, .78, .08, .94).box('#e8e0d0', 0, .32, 0, .7, .1, .88).box('#e8e8f0', 0, .4, -.3, .5, .08, .2).box('#a8503a', 0, .38, .14, .72, .06, .58).box(c2, 0, .5, -.46, .82, .56, .06); }
      else if (f === 'wardrobe') { b.box(c, 0, .62, 0, .8, 1.24, .48).box(c2, -.2, .62, .245, .36, 1.1, .01).box(c2, .2, .62, .245, .36, 1.1, .01).box('#e8b923', -.04, .64, .255, .03, .1, .02).box('#e8b923', .04, .64, .255, .03, .1, .02).box(c2, 0, 1.26, 0, .86, .06, .52); }
      else if (f === 'chest') { b.box(c, 0, .2, 0, .66, .4, .42).box(c2, 0, .44, 0, .7, .1, .46).box('#8b8a94', -.24, .25, 0, .04, .48, .44).box('#8b8a94', .24, .25, 0, .04, .48, .44).box('#e8b923', 0, .34, .215, .08, .1, .02); }
      else if (f === 'curtains') { b.box(c2, 0, 1.3, 0, 1, .05, .05).box(c2, -.48, .66, 0, .05, 1.32, .05).box(c2, .48, .66, 0, .05, 1.32, .05); for (let i = 0; i < 6; i++) b.box(i % 2 ? '#d8d0b8' : '#e8e0c8', -.4 + i * .16, .72, i % 2 ? .02 : -.02, .15, 1.12, .03); }
      else if (f === 'lectern') { b.box(c2, 0, .02, 0, .44, .04, .36).box(c, 0, .46, 0, .1, .9, .1).box(c, 0, .92, .02, .5, .04, .38, 0, -.4).box('#f0e8d0', 0, .96, .03, .36, .03, .26, 0, -.4).box('#2a2a3a', .16, .99, -.04, .02, .08, .02); }
      else if (f === 'armour_stand') { b.box(c2, 0, .03, 0, .5, .06, .4).box(c, 0, .6, 0, .08, 1.16, .08).box(c, 0, 1.02, 0, .56, .06, .08).box('#a8a8b0', 0, .86, .04, .44, .44, .2).box('#8b8a94', 0, 1.26, 0, .24, .24, .24); }
      else if (f === 'tool_rack') { b.box(c2, -.4, .55, -.1, .05, 1.1, .05).box(c2, .4, .55, -.1, .05, 1.1, .05).box(c, 0, .9, -.1, .86, .06, .06).box(c, 0, .5, -.1, .86, .06, .06); for (let i = 0; i < 4; i++) b.box('#6b4423', -.28 + i * .19, .6, -.04, .03, .66, .03).box('#a8a8b0', -.28 + i * .19, .26, -.04, .1, .12, .02); }
      else if (f === 'repair_stand') { legs(c2, .76, .44, .56, .07); b.box(c, 0, .6, 0, .9, .08, .56).box('#5a5a64', -.22, .7, 0, .26, .12, .16).box('#5a5a64', -.22, .78, 0, .34, .04, .12).box('#8b8a94', .2, .66, .1, .26, .04, .04).box(c2, .3, .66, .1, .08, .05, .05); }
      else if (f === 'scarecrow') { b.box(c2, 0, .6, 0, .07, 1.2, .07).box(c2, 0, .92, 0, .8, .06, .06).box(c, 0, .78, 0, .36, .4, .2).box(c, -.38, .86, 0, .14, .2, .14).box(c, .38, .86, 0, .14, .2, .14).box('#e8d090', 0, 1.14, 0, .24, .24, .22).box('#3e3e9a', 0, 1.3, 0, .3, .1, .28); }
      else if (f === 'rug') { b.box(c, 0, .012, 0, 1.3, .02, .9).box(c2, 0, .02, 0, 1.1, .01, .7).box(c, 0, .026, 0, .8, .01, .44); for (const x of [-.67, .67]) b.box('#e8e0c8', x, .01, 0, .06, .01, .86); }
    } else { legs('#7a4e28', .36, .36, .1); b.box('#9a6a3a', 0, .3, 0, .44, .34, .4).box('#6b4423', 0, .34, .205, .34, .12, .01).box('#e8b923', 0, .34, .215, .05, .03, .02); }
    const m = new THREE.Mesh(b.geometry(), VC()); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function syncYard() {
    const list = G.yard || [];
    for (const o of list) if (!yardMeshes.has(o)) { const g = new THREE.Group(); g.add(yardPiece(o.k)); g.position.set(o.x, heightAt(o.x, o.y), o.y); scene.add(g); yardMeshes.set(o, g); }
    for (const [o, g] of yardMeshes) {
      if (!list.includes(o)) { scene.remove(g); g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); yardMeshes.delete(o); continue; }
      const want = o.p.r * Math.PI / 2; let d = want - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += Math.abs(d) < .01 ? d : d * .25;
    }
  }
  // hunting traps the player lays: a snare or a box trap, and whatever it has caught
  const laidTraps = new Map();
  function syncTraps() {
    const list = G.htraps || [];
    for (const o of list) if (!laidTraps.has(o)) {
      const y = heightAt(o.x, o.y), b = new Builder();
      if (o.k === 'snare') {
        b.box('#6b4423', -.18, .14, 0, .04, .28, .04, 0, 0, .25).box('#8a5a2b', .02, .26, 0, .4, .03, .03, 0, 0, -.35);
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.box('#c9b98a', .16 + Math.cos(a) * .1, .03, Math.sin(a) * .1, .05, .015, .015, -a); }
        b.box('#c9b98a', .2, .14, 0, .012, .22, .012);
      } else {
        b.box('#a8733a', 0, .14, 0, .5, .26, .32).box('#c99a5a', 0, .275, 0, .52, .02, .34).box('#7d5230', -.12, .14, .162, .02, .24, .01).box('#7d5230', .12, .14, .162, .02, .24, .01)
          .box('#6b4423', .2, .36, 0, .03, .2, .03).box('#6b4423', .08, .46, 0, .26, .03, .03);
      }
      const g = new THREE.Group(), base = new THREE.Mesh(b.geometry(), VC()); base.castShadow = true; g.add(base);
      g.position.set(o.x, y, o.y); g.rotation.y = (hash(o.x, o.y) % 628) / 100; scene.add(g);
      laidTraps.set(o, { g, catchMesh: null, kind: null });
    }
    for (const [o, r] of laidTraps) {
      if (!list.includes(o)) { scene.remove(r.g); r.g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); laidTraps.delete(o); continue; }
      const c = o.tr.caught;
      if (c !== r.kind) {
        if (r.catchMesh) { r.g.remove(r.catchMesh); r.catchMesh.geometry.dispose(); r.catchMesh = null; }
        r.kind = c;
        if (c) {
          const col = PREY[c].col, b = new Builder();
          if (o.k === 'snare') {
            if (c === 'grouse') b.box(col, .16, .1, 0, .16, .13, .22).box(Art.shade(col, .2), .16, .2, .1, .09, .09, .09).box('#e8a020', .16, .2, .16, .03, .03, .05).box(Art.shade(col, -.3), .16, .12, -.14, .1, .05, .1);
            else b.box(col, .16, .08, 0, .14, .12, .22).box(col, .16, .14, .12, .1, .1, .1).box(Art.shade(col, .15), .13, .24, .12, .03, .1, .03).box(Art.shade(col, .15), .19, .24, .12, .03, .1, .03).box('#f4f0e8', .16, .1, -.12, .06, .06, .04);
          } else b.box('#6b4423', 0, .14, .163, .44, .24, .02).box(col, 0, .3, .05, .1, .06, .1);
          r.catchMesh = new THREE.Mesh(b.geometry(), VC()); r.catchMesh.castShadow = true; r.g.add(r.catchMesh);
        }
      }
      // something in a box trap rattles it now and then
      const now = performance.now();
      r.g.rotation.z = c && o.k === 'box' && Math.sin(now / 400 + o.x) > .7 ? Math.sin(now / 30) * .05 : 0;
      if (r.catchMesh && o.k === 'snare') r.catchMesh.position.y = Math.max(0, Math.sin(now / 180 + o.y)) * .03;
    }
  }
  // items on the ground are little floating icons
  const ground = {
    sprites: new Map(),
    sync() {
      for (const g of G.ground) if (!this.sprites.has(g)) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(Art.icon(ITEMS[g.id].icon)) }));
        s.scale.set(.42, .42, 1); s.position.set(g.x + ((this.sprites.size % 3) - 1) * .12, heightAt(g.x, g.y) + .22, g.y); scene.add(s); this.sprites.set(g, s);
      }
      for (const [g, s] of this.sprites) if (!G.ground.includes(g)) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); this.sprites.delete(g); }
      const k = Math.sin(performance.now() / 400) * .03; for (const [g, s] of this.sprites) s.position.y = heightAt(g.x, g.y) + .22 + k;
    },
  };

  const BFC = ['#f2e15a', '#f4f1e8', '#f08ab0', '#8ab4f0', '#f0a040'];
  function drawOverlay(now, t, dt, px, pz, dark) {
    const g = fx2, k = pxPerTile(), s = Math.max(2, Math.round(k / 16));
    g.clearRect(0, 0, fxc.width, fxc.height);
    // butterflies over flower patches
    if (!dark) {
      if (!flutter.length) { const rand = Art.rng(77); for (let i = 0; i < 4000 && flutter.length < 45; i++) { const x = Math.floor(rand() * 118), y = Math.floor(rand() * 96); if (World.get(x, y) === T.FLOWER) flutter.push({ x, y, ph: rand() * 100, col: BFC[Math.floor(rand() * 5)] }); } }
      // butterflies by day; at night they are gone and fireflies blink over the grass instead
      const nt = sky.night;
      if (nt > .3) {
        if (!fireflies.length) { const rand = Art.rng(91); for (let i = 0; i < 60; i++) fireflies.push({ ox: rand() * 24 - 12, oz: rand() * 24 - 12, ph: rand() * 100, sp: .5 + rand() }); }
        for (const f of fireflies) {
          const tt = now / 1000 * f.sp + f.ph, bx = Math.round(px / 24) * 24 + f.ox, bz = Math.round(pz / 24) * 24 + f.oz;
          const x = bx + Math.sin(tt * .7) * 1.5, z = bz + Math.cos(tt * .5) * 1.5, tl = World.get(Math.round(x), Math.round(z));
          if (!GRASSY(tl)) continue;
          const blink = Math.max(0, Math.sin(tt * 2.1)) ** 3 * Math.min(1, (nt - .3) / .4);
          if (blink < .05) continue;
          const [sx, sy] = toScreen(x, heightAt(x, z) + .5 + Math.sin(tt * 1.3) * .25, z);
          g.globalAlpha = blink * .35; g.fillStyle = '#d8ff70'; g.fillRect(sx - s * 1.5, sy - s * 1.5, s * 4, s * 4);
          g.globalAlpha = blink; g.fillStyle = '#f4ffb0'; g.fillRect(sx, sy, s, s);
        }
        g.globalAlpha = 1;
      }
      for (const b of flutter) {
        if (nt > .5) break;
        if (Math.abs(b.x - px) > 16 || Math.abs(b.y - pz) > 16) continue;
        const tt = now / 1000 + b.ph, x = b.x + Math.sin(tt * .8) * 1.2 + Math.sin(tt * 2.3) * .3, z = b.y + Math.cos(tt * .7) * 1.1, y = heightAt(b.x, b.y) + .55 + Math.sin(tt * 1.6) * .2;
        const [sx, sy] = toScreen(x, y, z), open = Math.floor(now / 110 + b.ph * 7) % 2;
        g.fillStyle = b.col; if (open) { g.fillRect(sx - 2 * s, sy - s, 2 * s, 2 * s); g.fillRect(sx + s, sy - s, 2 * s, 2 * s); } else { g.fillRect(sx - s, sy - 2 * s, s, 2 * s); g.fillRect(sx + s, sy - 2 * s, s, 2 * s); }
        g.fillStyle = '#2a2018'; g.fillRect(sx, sy - s, s, 2 * s);
      }
      // a fish leaps from deep water now and then
      if (now > nextJump) {
        nextJump = now + 1800 + Math.random() * 2500;
        for (let i = 0; i < 14; i++) { const x = Math.round(px + (Math.random() - .5) * 20), z = Math.round(pz + (Math.random() - .5) * 20); if (World.get(x, z) === T.WATER && depth(x, z) >= 2 && !World.obj(x, z)) { jumps.push({ x, z, t0: now, d: Math.random() < .5 ? -1 : 1 }); burstAt(x, -.14, z, 'water', 5); break; } }
      }
      for (let i = jumps.length - 1; i >= 0; i--) {
        const j = jumps[i], u = (now - j.t0) / 700;
        if (u >= 1) { burstAt(j.x + j.d * .8, -.14, j.z, 'water', 7); jumps.splice(i, 1); continue; }
        const [sx, sy] = toScreen(j.x + j.d * u * .8, -.14 + Math.sin(u * Math.PI) * .7, j.z), ic = Art.icon(['fish', '#8fa7b8']), w = k * .4;
        g.save(); g.translate(sx, sy); g.scale(-j.d, 1); g.rotate((u - .5) * 1.6 * j.d); g.imageSmoothingEnabled = false; g.drawImage(ic, -w / 2, -w / 2, w, w); g.restore();
      }
    }
    // a small flock of birds flies over now and then by day, and gulls circle above the dock
    if (!dark && sky.night < .5) {
      if (now > nextFlock) {
        nextFlock = now + 8000 + Math.random() * 10000;
        const a = Math.random() * 6.283, n = 3 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) birds.push({ x: px - Math.cos(a) * 22 - Math.cos(a) * Math.abs(i - n / 2) * .8 + Math.sin(a) * (i - n / 2) * .9, z: pz - Math.sin(a) * 22 - Math.sin(a) * Math.abs(i - n / 2) * .8 - Math.cos(a) * (i - n / 2) * .9, vx: Math.cos(a) * 2.6, vz: Math.sin(a) * 2.6, t0: now, ph: Math.random() * 6, col: '#2a2430' });
      }
      const wing = (sx, sy, f, col) => { g.fillStyle = col; g.fillRect(sx - s, sy, 2 * s, s); g.fillRect(sx - 3 * s, sy + f * s, 2 * s, s); g.fillRect(sx + s, sy + f * s, 2 * s, s); };
      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i], u = (now - b.t0) / 1000; if (u > 18) { birds.splice(i, 1); continue; }
        const [sx, sy] = toScreen(b.x + b.vx * u, 5, b.z + b.vz * u); wing(Math.round(sx), Math.round(sy), Math.sin(now / 110 + b.ph) > 0 ? -1 : 1, b.col);
      }
      if (Math.abs(px - 104) < 22 && Math.abs(pz - 47) < 22) for (let i = 0; i < 3; i++) {
        const a = now / 3000 * (i % 2 ? 1 : -.8) + i * 2.1, [sx, sy] = toScreen(104 + Math.cos(a) * (2.5 + i), 3 + i * .4, 47 + Math.sin(a) * (2.5 + i));
        wing(Math.round(sx), Math.round(sy), Math.sin(now / 160 + i) > .3 ? -1 : 0, '#f4f1ea');
      }
    }
    // particles: moved here, drawn in the 3D scene (see pPts)
    let pn = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (pn < PMAX) { const c = rgba(p.col); pPos[pn * 3] = p.x; pPos[pn * 3 + 1] = p.y; pPos[pn * 3 + 2] = p.z;
        pCol[pn * 4] = c[0]; pCol[pn * 4 + 1] = c[1]; pCol[pn * 4 + 2] = c[2]; pCol[pn * 4 + 3] = c[3] * Math.min(1, p.life / p.max * 2); pSz[pn] = p.size / 16; pn++; }
    }
    pGeo.setDrawRange(0, pn); for (const k of ['position', 'aCol', 'aSize']) pGeo.attributes[k].needsUpdate = true; pMat.uniforms.uH.value = renderer.domElement.height;
    g.globalAlpha = 1;
    // arrows in flight: a short streak arcing from the bow to the target
    for (let i = G.shots.length - 1; i >= 0; i--) {
      const sh = G.shots[i], u = (now - sh.t) / sh.dur; if (u >= 1) { G.shots.splice(i, 1); continue; }
      // from you (or from sh.from, a point), to whoever it is aimed at (or to sh.to, a point on the ground)
      const [ax, az] = sh.from || [px, pz], [bx, bz] = sh.to || entPos(sh.b, t), h = Math.hypot(bx - ax, bz - az) * .12;
      const at = v => { const x = ax + (bx - ax) * v, z = az + (bz - az) * v; return toScreen(x, heightAt(x, z) + .85 + Math.sin(v * Math.PI) * h, z); };
      if (sh.spell) {
        const [x1, y1] = at(u), r = k * .2, grd = g.createRadialGradient(x1, y1, 0, x1, y1, r * 2.2);
        grd.addColorStop(0, '#ffffff'); grd.addColorStop(.35, sh.col); grd.addColorStop(1, sh.col + '00');
        g.fillStyle = grd; g.beginPath(); g.arc(x1, y1, r * 2.2, 0, 6.3); g.fill();
        for (let j = 1; j < 4; j++) { const [tx, ty] = at(Math.max(0, u - j * .05)); g.globalAlpha = .5 - j * .12; g.fillStyle = sh.col; g.fillRect(tx - s, ty - s, 2 * s, 2 * s); }
        g.globalAlpha = 1; continue;
      }
      const [x0, y0] = at(Math.max(0, u - .1)), [x1, y1] = at(u);
      g.strokeStyle = '#6b4423'; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.fillStyle = sh.col || '#ccc'; g.fillRect(x1 - s, y1 - s, 2 * s, 2 * s); g.fillStyle = '#f4f1e8'; g.fillRect(x0 - s, y0 - s, 2 * s, 2 * s);
    }
    // ember motes: a warm glowing spark that bobs and flickers, waiting to be caught
    for (const m of G.motes) {
      const tt = (now - m.born) / 1000, left = (m.until - G.tick) * 600 / 1000, fade = Math.min(1, tt * 3, left / 2);
      const [sx, sy] = toScreen(m.x + Math.sin(tt * 2.1) * .12, heightAt(m.x, m.y) + .45 + Math.sin(tt * 3) * .12, m.y + Math.cos(tt * 1.7) * .12), r = k * (.22 + Math.sin(tt * 9) * .03);
      const grd = g.createRadialGradient(sx, sy, 0, sx, sy, r * 2.2);
      grd.addColorStop(0, 'rgba(255,240,180,' + fade + ')'); grd.addColorStop(.3, 'rgba(255,170,60,' + .8 * fade + ')'); grd.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(sx, sy, r * 2.2, 0, 6.3); g.fill();
      g.globalAlpha = fade; g.fillStyle = '#fff6d0'; g.fillRect(sx - s, sy - s, 2 * s, 2 * s);
      for (let i = 0; i < 4; i++) { const a = tt * 2 + i * 1.57, d = r * (1.2 + Math.sin(tt * 4 + i) * .4); g.fillStyle = i % 2 ? '#ffd060' : '#ff9030'; g.fillRect(sx + Math.cos(a) * d, sy + Math.sin(a) * d * .6 - (tt * 20 + i * 7) % (r * 2), s, s); }
      g.globalAlpha = 1;
    }
    // health bars and hit splats
    const top = e => { const m = models.get(e); const [x, z] = e === P ? [px, pz] : entPos(e, t); return toScreen(x, heightAt(x, z) + (m ? m.height : 1) + .15, z); };
    const bar = (e, f) => { const [x, y] = top(e), w = 16 * s, h = 2 * s; g.fillStyle = '#111'; g.fillRect(x - w / 2 - s, y - s, w + 2 * s, h + 2 * s); g.fillStyle = '#c0392b'; g.fillRect(x - w / 2, y, w, h); g.fillStyle = '#3fcf4f'; g.fillRect(x - w / 2, y, Math.round(w * Math.max(0, f)), h); };
    for (const m of G.mobs) if (!m.dead && G.tick - m.lastHit < 12 && models.has(m)) bar(m, m.hp / mobMaxHp(m));
    if (G.tick - P.lastHit < 12) bar(P, P.hp / maxHp());
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${6 * s}px Verdana, sans-serif`;
    for (let i = G.splats.length - 1; i >= 0; i--) {
      const sp = G.splats[i], age = now - sp.t;
      if (age < 0) continue; // an arrow still on its way
      if (age > 900 || (sp.e !== P && sp.e.dead && age > 500)) { G.splats.splice(i, 1); continue; }
      const [x, y0] = top(sp.e), r = 5 * s * (.6 + .4 * Math.min(1, age / 90)), y = y0 - 8 * s - age / 150 * s; // above the head and health bar, so the swing stays in view
      g.globalAlpha = age > 700 ? (900 - age) / 200 : 1;
      g.fillStyle = sp.dmg ? '#b3261e' : '#2f6fd0'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = s; g.stroke();
      g.fillStyle = '#fff'; g.fillText(sp.dmg, x, y + s * .5); g.globalAlpha = 1;
    }
    // townsfolk chatting: a line of yellow text over their heads for a few seconds, seen only by someone near enough to
    // overhear it (it fades out between 7 and 9 tiles away). Up close the text is smaller, as you are right by them
    const fs = view === 'iso' ? 5 * s : Math.max(10, Math.round(H * dpr / 75));
    g.font = `bold ${fs}px Verdana, sans-serif`; g.lineJoin = 'round'; g.lineWidth = fs * .32;
    for (const n of G.npcs) {
      if (!n.say || !models.has(n)) continue;
      const age = now - n.sayAt; if (age > 3200) { n.say = null; continue; }
      const [nx, nz] = entPos(n, t), far = Math.hypot(nx - px, nz - pz), hear = 1 - Math.max(0, Math.min(1, (far - 7) / 2));
      if (hear <= 0) continue;
      const [x, y] = top(n); g.globalAlpha = hear * (age > 2700 ? (3200 - age) / 500 : 1);
      g.strokeStyle = '#000'; g.strokeText(n.say, x, y - fs * .8); g.fillStyle = '#ffff3a'; g.fillText(n.say, x, y - fs * .8); g.globalAlpha = 1;
    }
    // the spot picked on a map, on the ground in chunky pixels: the tile's outline pops out twice, then a red outline
    // stays until you get there
    if (mapDest) {
      const age = now - mapDest.t, h = heightAt(mapDest.x, mapDest.y) + .03, b = Math.max(1, Math.round(s * .8));
      const edge = (sz, col, al) => {
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => toScreen(mapDest.x + u * sz / 2, h, mapDest.y + v * sz / 2));
        g.fillStyle = col; g.globalAlpha = al;
        for (let k = 0; k < 4; k++) { const [x0, y0] = c[k], [x1, y1] = c[(k + 1) % 4], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / b));
          for (let q = 0; q < n; q++) g.fillRect(Math.round((x0 + (x1 - x0) * q / n) / b) * b, Math.round((y0 + (y1 - y0) * q / n) / b) * b, b, b); }
        g.globalAlpha = 1;
      };
      // a subtle touch: one small pop, then a faint outline a little smaller than the tile
      { const a = age / 420; if (a <= 1) edge(.35 + Math.floor(a * 3) * .15, '#ffe14a', .55 * (1 - Math.floor(a * 3) / 3)); }
      // then it flashes on the ground until you get there: a bright red outline with a dot in the middle, on and dim by turns
      const on = Math.floor(now / 300) % 2 === 0;
      edge(.7, on ? '#ff3a28' : '#ffe14a', on ? .95 : .45);
      edge(.22, on ? '#ff3a28' : '#ffe14a', on ? .95 : .45);
    }
    if (fx.click) {
      const a = (now - fx.click.t) / 350;
      if (a > 1) fx.click = null; else { const c = fx.click, r = (4 + a * 5) * dpr; g.strokeStyle = c.col; g.globalAlpha = 1 - a; g.lineWidth = 2.5 * dpr; g.beginPath(); g.moveTo(c.x - r, c.y - r); g.lineTo(c.x + r, c.y + r); g.moveTo(c.x + r, c.y - r); g.lineTo(c.x - r, c.y + r); g.stroke(); g.globalAlpha = 1; }
    }
  }

  // ---------- picking what is under the pointer ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // the building whose shop sign is at this point on the screen (and not too far off, nor hidden behind the ground or a
  // prop, nor cut away with its wall), or null
  function signAt(cx, cy) {
    const r = cv.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    const shown = signBoards.filter(s => { for (let o = s; o; o = o.parent) if (!o.visible) return false; return true; });
    const h = ray.intersectObjects([...shown, staticMesh, groundMesh], true)[0];
    if (!h || h.distance > (view === 'iso' ? 1e9 : 14)) return null;
    let o = h.object; while (o && !o.userData.sign) o = o.parent;
    return o ? o.userData.sign : null;
  }
  function tileAt(cx, cy) {
    const r = cv.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const targets = [];
    for (const [, m] of models) if (m.ent !== P) targets.push(m.root);
    for (const set of treeSets) targets.push(...set.meshes);
    for (const r2 of rocks) targets.push(r2.ore.parent);
    targets.push(staticMesh, groundMesh, waterMesh);
    const hits = ray.intersectObjects(targets, true);
    for (const h of hits) {
      let o = h.object;
      if (o.isInstancedMesh && o.userData.trees) { const tr = o.userData.trees[h.instanceId]; if (tr) return [tr.x, tr.y]; continue; }
      while (o && !o.userData.ent && !o.userData.tile && o.parent) o = o.parent;
      if (o && o.userData.ent) { const e = o.userData.ent; return [e.x, e.y]; }
      if (o && o.userData.tile) return o.userData.tile();
      const p = h.point.clone(); if (h.face && h.object.parent === staticMesh) p.addScaledVector(h.face.normal, -.08);
      return [Math.round(p.x), Math.round(p.z)];
    }
    return [P.x, P.y];
  }

  // ---------- minimap and world map (turned 45 degrees to match the camera) ----------
  const MS = 2, RT = Math.SQRT1_2;
  function drawMini(px, pz) {
    const w = mm.width, h = mm.height;
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.imageSmoothingEnabled = false; mctx.fillStyle = '#0d0b10'; mctx.fillRect(0, 0, w, h);
    const sn = Math.sin(camYaw), cs = Math.cos(camYaw);
    mctx.setTransform(MS * sn, MS * cs, -MS * cs, MS * sn, w / 2, h / 2); mctx.translate(-px - .5, -pz - .5);
    // only the place you are in shows: the island, or the one cellar or cave you have climbed down into
    { const R = typeof placeHere === 'function' ? placeHere() : null;
      if (!R || R === World.REGIONS.surface) mctx.drawImage(World.mini, 0, 0, World.LW, World.H, 0, 0, World.LW, World.H);
      else mctx.drawImage(World.mini, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h); }
    const dot = (x, y, col, r) => { mctx.fillStyle = col; mctx.fillRect(x + .5 - r / 2, y + .5 - r / 2, r, r); };
    for (const g of G.ground) dot(g.x, g.y, '#ff5a5a', 1);
    for (const m of G.mobs) if (!m.dead) dot(m.x, m.y, '#ff9d2e', 1.5);
    for (const n of G.npcs) dot(n.x, n.y, teachLeft(n) ? '#6fe0ff' : '#ffee55', teachLeft(n) ? 2.5 : 1.5);
    dot(px, pz, '#ffffff', 2);
    // where you sent yourself from a map: a red flag on the little map until you get there
    if (mapDest) { if (P.x === mapDest.x && P.y === mapDest.y || performance.now() - mapDest.t > 1500 && !(P.path && P.path.length)) mapDest = null;
      else { const on = Math.floor(performance.now() / 300) % 2 === 0, big = Math.max(1, mm.width / Math.max(1, mm.getBoundingClientRect().width) * .8), pu = (on ? 1.5 : 1) * big; /* bigger when the little map is shown small (phones) */ mctx.fillStyle = 'rgba(0,0,0,.7)'; mctx.fillRect(mapDest.x + .5 - pu - .5, mapDest.y + .5 - pu - .5, pu * 2 + 1, pu * 2 + 1); mctx.fillStyle = on ? '#ff3a28' : '#ffe14a'; mctx.fillRect(mapDest.x + .5 - pu, mapDest.y + .5 - pu, pu * 2, pu * 2); } }
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    // a click on the little map: a quick ring where you tapped
    if (miniFlash) { const a = (performance.now() - miniFlash.t) / 700;
      if (a > 1) miniFlash = null; else { const st = Math.floor(a * 3), r = Math.round((2 + st * 1.5) * w / 160), t = Math.max(1, Math.round(w / 150)), x = Math.round(miniFlash.x), y = Math.round(miniFlash.y);
        mctx.fillStyle = '#ffe14a'; mctx.globalAlpha = .7 * (1 - st / 3); mctx.fillRect(x - r, y - r, r * 2, t); mctx.fillRect(x - r, y + r - t, r * 2, t); mctx.fillRect(x - r, y - r, t, r * 2); mctx.fillRect(x + r - t, y - r, t, r * 2); mctx.globalAlpha = 1; } }
    // the compass needle points to north on screen
    const ce = $('#compass'); if (ce) ce.firstChild.style.transform = `rotate(${Math.atan2(cs, sn)}rad)`;
  }
  const compact = () => mm.getBoundingClientRect().width < 100;
  // walking somewhere picked on a map: remembered for the flashes on the maps and on the ground
  let mapDest = null, miniFlash = null, bigFlash = null;
  function mapGo(tx, ty) { walkTo(tx, ty); mapDest = { x: tx, y: ty, t: performance.now() }; }
  // a teacher you still have a lesson with: the skill of the first one not done, else null
  function teachLeft(n) { if (typeof LESSONS === 'undefined') return null; const l = LESSONS.find(([sk, who]) => who === n.type && P.lessons[sk] !== 2); return l ? l[0] : null; }
  const bm = $('#bigmap canvas'), bctx = bm.getContext('2d');
  const MAPICON = { bank: ['coins'], furnace: ['bar', '#b87a3d'], anvil: ['sword', '#cfd5dd'], range: ['meat', '#a5602f'], workbench: ['saw'], leatherbench: ['needle'], ladder: ['map'], way: ['map'] };
  const NPCICON = { shopkeeper: ['bag'], fisher: ['fish', '#8fa7b8'], elder: ['scroll'], captain: ['scroll'] };
  let mapView = null;
  // the big map can be zoomed (pinch, or the mouse wheel) and dragged about: mapZ times the size that fits it all in,
  // looking at the tile mapC. Each time it opens it is centred on you (on the world, zoomed in a way)
  let mapZ = 1, mapC = null;
  const MAPZ_MAX = () => WORLD ? 160 : 6;
  function drawMap() {
    const R = typeof placeHere === 'function' ? placeHere() : deep() ? World.REGIONS.depths : World.REGIONS.surface, r = bm.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    { const t = document.querySelector('#bigmap .mhead b'); if (t) t.textContent = World.land === 'island' ? 'Map of Emberhollow' : 'Map of the world'; }
    const Wc = bm.width = Math.max(1, Math.round(r.width * d)), Hc = bm.height = Math.max(1, Math.round(r.height * d));
    const span = (R.w + R.h) * RT, fit = Math.min(Wc / span, Hc / span, 11 * d);
    mapZ = Math.max(1, Math.min(MAPZ_MAX(), mapZ));
    // (never zoomed in past 16 pixels a tile; and the middle stays on the map)
    const k = Math.min(Math.max(fit, 16 * d), fit * mapZ);
    if (!mapC || mapZ <= 1.001) mapC = [R.x + R.w / 2, R.y + R.h / 2];
    mapC[0] = Math.max(R.x, Math.min(R.x + R.w, mapC[0])); mapC[1] = Math.max(R.y, Math.min(R.y + R.h, mapC[1]));
    const cx = mapC[0], cy = mapC[1];
    const at = (x, y) => [Wc / 2 + ((x - cx) - (y - cy)) * RT * k, Hc / 2 + ((x - cx) + (y - cy)) * RT * k];
    mapView = { k: k / d, cx, cy, R, Wc: Wc / d, Hc: Hc / d };
    bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.imageSmoothingEnabled = false; bctx.fillStyle = deep() ? '#0d0b10' : '#2a5a8e'; bctx.fillRect(0, 0, Wc, Hc);
    bctx.setTransform(k * RT, k * RT, -k * RT, k * RT, Wc / 2, Hc / 2); bctx.translate(-cx, -cy);
    bctx.drawImage(World.mini, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h);
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    const ic = Math.min(22 * d, Math.max(10, Math.round(k * 2.4))), drawn = new Set();
    const icon = (spec, x, y) => { const key = spec.join() + Math.round(x / 6) + ',' + Math.round(y / 6); if (drawn.has(key)) return; drawn.add(key); const [px, py] = at(x + .5, y + .5); bctx.drawImage(Art.icon(spec), px - ic / 2, py - ic / 2, ic, ic); };
    // each trader's sign sits on top of their building, larger than the other icons; what is inside those buildings needs no icon of its own
    const signed = World.buildings.filter(b => b.sign && b.x >= R.x && b.x < R.x + R.w && b.y >= R.y && b.y < R.y + R.h);
    const inSigned = (x, y) => signed.some(b => b.tiles.has(y * World.W + x));
    // (only the things that are there: on the world the map is millions of tiles, nearly all of them empty)
    World.objs.forEach(o => { if (!o || !MAPICON[o.t]) return; const x = o.x, y = o.y; if (x < R.x || y < R.y || x >= R.x + R.w || y >= R.y + R.h || inSigned(x, y)) return; icon(MAPICON[o.t], x, y); });
    for (const n of G.npcs) if (NPCICON[n.type] && !signed.some(b => b.sign.join() === NPCICON[n.type].join())) icon(NPCICON[n.type], n.x, n.y);
    // the teachers you still have a lesson with: their skill's icon on a pale blue disc, bigger than the others
    { const tz = Math.round(ic * 1.6), seen = new Set();
      for (const n of G.npcs) { const sk = teachLeft(n); if (!sk || seen.has(n.type)) continue; seen.add(n.type);
        const [px, py] = at(n.x + .5, n.y + .5); bctx.fillStyle = 'rgba(20,40,60,.85)'; bctx.strokeStyle = '#6fe0ff'; bctx.lineWidth = Math.max(2, k * .35);
        bctx.beginPath(); bctx.arc(px, py, tz * .62, 0, 6.3); bctx.fill(); bctx.stroke(); bctx.drawImage(Art.icon(SKILL_ICON[sk]), px - tz / 2, py - tz / 2, tz, tz); } }
    const sz = Math.max(24, Math.round(ic * 2.2));
    for (const b of signed) {
      let sx = 0, sy = 0; for (const i of b.tiles) { sx += i % World.W; sy += (i / World.W) | 0; }
      const [px, py] = at(sx / b.tiles.size + .5, sy / b.tiles.size + .5), img = Art.sign(b.sign);
      bctx.drawImage(img, px - sz / 2, py - sz * img.height / img.width / 2, sz, sz * img.height / img.width);
    }
    // on the world: the tutorial island's own things (its map was made from the island itself), once zoomed in enough
    // to make them out; zoomed further out it is just named
    const isle = WORLD && World.isleMap, isleNear = isle && k / d >= 1.6, isleLabels = !isle ? [] : isleNear ? isle.labels.map(([nm, x, y]) => [nm, x + isle.at[0], y + isle.at[1]]) : [['Emberhollow Isle', isle.at[0] + isle.w / 2, isle.at[1] + isle.h / 2]];
    if (isleNear) {
      const [ox, oy] = isle.at;
      for (const [t, x, y] of isle.icons) if (MAPICON[t]) icon(MAPICON[t], x + ox, y + oy);
      for (const [t, x, y] of isle.npcs) if (NPCICON[t]) icon(NPCICON[t], x + ox, y + oy);
      for (const [spec, x, y] of isle.signs) { const [px, py] = at(x + ox + .5, y + oy + .5), img = Art.sign(spec); bctx.drawImage(img, px - sz / 2, py - sz * img.height / img.width / 2, sz, sz * img.height / img.width); }
    }
    bctx.textAlign = 'center'; bctx.textBaseline = 'middle'; bctx.font = `bold ${Math.round(Math.min(15 * d, Math.max(11, k * 3)))}px "Trebuchet MS", Verdana, sans-serif`;
    bctx.lineJoin = 'round'; bctx.lineWidth = Math.min(5 * d, Math.max(3, k * .9));
    for (const [name, x, y] of [...R.labels, ...isleLabels]) { const [px, py] = at(x, y); bctx.strokeStyle = 'rgba(0,0,0,.85)'; bctx.strokeText(name, px, py); bctx.fillStyle = '#ffe9a8'; bctx.fillText(name, px, py); }
    const [px, py] = at(P.x + .5, P.y + .5), pulse = 1 + (Math.floor(performance.now() / 250) % 2) * .35;
    bctx.fillStyle = '#fff'; bctx.strokeStyle = '#000'; bctx.lineWidth = Math.min(3 * d, Math.max(2, k * .5));
    bctx.beginPath(); bctx.arc(px, py, Math.min(7 * d, Math.max(4, k * 1.3)) * pulse, 0, 6.3); bctx.fill(); bctx.stroke();
    // where you are walking to: a red spot that flashes, with rings popping out of it just after you tap
    if (mapDest) {
      const [qx, qy] = at(mapDest.x + .5, mapDest.y + .5), now = performance.now(), on = Math.floor(now / 300) % 2 === 0, rr = Math.min(8 * d, Math.max(5, k * 1.4));
      if (bigFlash) { const a = Math.min(1, (now - bigFlash.t) / 650);
        for (const o of [0, .35]) { const b = (a + o) % 1; bctx.strokeStyle = `rgba(255,225,74,${(1 - b).toFixed(2)})`; bctx.lineWidth = Math.max(2, 3 * d); bctx.beginPath(); bctx.arc(qx, qy, rr * (1 + b * 3), 0, 6.3); bctx.stroke(); } }
      bctx.fillStyle = on ? '#ff3a28' : '#ffe14a'; bctx.strokeStyle = '#000'; bctx.lineWidth = Math.max(2, 2 * d);
      bctx.beginPath(); bctx.arc(qx, qy, rr * (on ? 1 : .75), 0, 6.3); bctx.fill(); bctx.stroke();
    }
  }
  // The island's detailed map, for drawing on the world map: its tiles (the sea left clear, but for a pale rim of
  // shallows round the shore), and where its icons, shop signs, people and place names go. To make it again after the
  // island changes: load the island and run Render.mapPiece() in the console, then save png as data/island-map.png and
  // the rest as data/island-map.json (and raise the ?v= on both in js/world.js)
  function mapPiece() {
    if (WORLD) return null;
    const R = World.REGIONS.surface, c = document.createElement('canvas'); c.width = R.w; c.height = R.h;
    const g = c.getContext('2d'); g.drawImage(World.mini, R.x, R.y, R.w, R.h, 0, 0, R.w, R.h);
    const im = g.getImageData(0, 0, R.w, R.h), dd = im.data, sea = (x, y) => World.get(x, y) === T.WATER && !World.obj(x, y);
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const wx = x + R.x, wy = y + R.y; if (!sea(wx, wy)) continue;
      let near = false; for (let b = -3; b <= 3 && !near; b++) for (let a = -3; a <= 3; a++) if (a * a + b * b <= 10 && x + a >= 0 && y + b >= 0 && x + a < R.w && y + b < R.h && World.get(wx + a, wy + b) !== T.WATER && World.get(wx + a, wy + b) !== T.VOID) { near = true; break; }
      const o = (y * R.w + x) * 4; if (near) { dd[o] = 64; dd[o + 1] = 120; dd[o + 2] = 170; dd[o + 3] = 255; } else dd[o + 3] = 0;
    }
    g.putImageData(im, 0, 0);
    const inR = (x, y) => x >= R.x && y >= R.y && x < R.x + R.w && y < R.y + R.h;
    const signed = World.buildings.filter(b => b.sign && inR(b.x, b.y)), inSigned = (x, y) => signed.some(b => b.tiles.has(y * World.W + x));
    const icons = []; World.objs.forEach(o => { if (o && MAPICON[o.t] && inR(o.x, o.y) && !inSigned(o.x, o.y)) icons.push([o.t, o.x - R.x, o.y - R.y]); });
    const npcs = G.npcs.filter(n => NPCICON[n.type] && inR(n.hx, n.hy) && !signed.some(b => b.sign.join() === NPCICON[n.type].join())).map(n => [n.type, n.hx - R.x, n.hy - R.y]);
    const signs = signed.map(b => { let sx = 0, sy = 0; for (const i of b.tiles) { sx += i % World.W; sy += (i / World.W) | 0; } return [b.sign, +(sx / b.tiles.size - R.x).toFixed(2), +(sy / b.tiles.size - R.y).toFixed(2)]; });
    return { png: c.toDataURL('image/png'), json: { w: R.w, h: R.h, icons, npcs, signs, labels: R.labels.map(([nm, x, y]) => [nm, x - R.x, y - R.y]) } };
  }
  function openMap() { UI.closeMenu(); $('#bigmap').hidden = false; mapZ = WORLD ? 8 : 1; mapC = [P.x + .5, P.y + .5]; drawMap(); if (typeof firstStep === 'function') firstStep('map'); }
  function closeMap() { $('#bigmap').hidden = true; }

  // ---------- input ----------
  let staticMesh;
  function init() {
    if (WORLD) buildDocks(); else buildHeights(); buildGround(); buildGrass(); buildCobbles(); World.buildings.forEach(b => buildHouse(b)); buildCaveWalls(); buildTrees(); buildRocks(); staticMesh = buildStatics();
    mergeTextured(scene);
    // flat panels (floors, glass, boards) throw next to no shadow but cost a draw in every shadow pass: they cast none.
    // Roof gable ends and the roofs of porches are flat too, but the sun would shine straight through a roof without
    // them, so those keep theirs (keepShadow)
    scene.traverse(o => { if (o.isMesh && o.castShadow && !o.userData.keepShadow && o.geometry.attributes.position && o.geometry.attributes.position.count <= 6) o.castShadow = false; });
    // textured wall boxes (six draws each in every shadow pass): in each group they share, their shadows are cast by one
    // merged block that draws nothing on screen; it sits in the same group, so a cut-away wall takes its shadow with it
    const groups = []; scene.traverse(o => { if (o.children && o.children.length > 1) groups.push(o); });
    for (const g of groups) {
      const boxes = g.children.filter(m => m.isMesh && m.castShadow && Array.isArray(m.material)); if (boxes.length < 2) continue;
      const SB = new Builder(); SB.noFix = true;
      for (const m of boxes) { m.updateMatrix(); SB.add(m.geometry, '#000', m.matrix); m.castShadow = false; }
      const sm = new THREE.Mesh(SB.geometry(), SHADOW_ONLY); sm.castShadow = true; g.add(sm);
    }
    for (const set of treeSets) for (const o of set.trees) placeTree(o, 0);
    resize();
    if (WORLD) streamWorld(P.x, P.y, true); window.addEventListener('resize', () => { resize(); if (!$('#bigmap').hidden) drawMap(); });
    const label = $('#hover');
    let moveT = 0;
    cv.addEventListener('mousemove', e => {
      if (view === 'first') return;
      if (performance.now() - moveT < 40) return; moveT = performance.now();
      const [tx, ty] = tileAt(e.clientX, e.clientY), o = optionsAt(tx, ty); hover = [tx, ty];
      const sb = signAt(e.clientX, e.clientY); label.classList.toggle('wrap', !!sb); if (sb) { label.innerHTML = signText(sb); return; }
      label.innerHTML = UI.optHtml(o[0]) + (o[0].label !== 'Walk here' ? needTag(tx, ty) : '') + (o.length > 2 ? ` <small>/ ${o.length - 1} more options</small>` : '');
    });
    cv.addEventListener('mouseleave', () => { label.innerHTML = ''; hover = null; });
    // pressed: when the last drag, pinch, long press or stick ended (right-clicks just after are ignored);
    // swallow: the click that ends a drag, pinch or long press is not a tap, so it is eaten (each new press clears it)
    let pressed = 0, timer = null, swallow = false;
    const eat = () => { pressed = performance.now(); swallow = true; };
    const act = (cx, cy) => {
      const [tx, ty] = tileAt(cx, cy), o = optionsAt(tx, ty), r = cv.getBoundingClientRect();
      fx.click = { x: (cx - r.left) * dpr, y: (cy - r.top) * dpr, t: performance.now(), col: o[0].label === 'Walk here' ? '#ffe14a' : '#ff4a3a' };
      o[0].fn();
    };
    // the invisible joystick: in joystick mode, a thumb anywhere on the left side of the screen steers
    const touches = new Map(); let turn = null, pinch = null;
    const stickEl = $('#stick'), knob = stickEl.firstChild; let stick = null;
    const inStickZone = cx => { const r = cv.getBoundingClientRect(); return UI.controls === 'stick' && cx - r.left < r.width * .45; };
    // turn a push on the screen into one of the eight map directions, whatever way the camera looks
    const worldDir = (dx, dy) => {
      if (view !== 'iso') return closeDir(dx, dy);
      const a = toScreen(P.x, 0, P.y), b = toScreen(P.x + 1, 0, P.y), c = toScreen(P.x, 0, P.y + 1);
      const ex = [b[0] - a[0], b[1] - a[1]], ey = [c[0] - a[0], c[1] - a[1]], det = ex[0] * ey[1] - ey[0] * ex[1];
      const wx = (dx * ey[1] - ey[0] * dy) / det, wy = (ex[0] * dy - dx * ex[1]) / det, wl = Math.hypot(wx, wy) || 1, push = Math.min(1, Math.hypot(dx, dy) / 40);
      return [wx / wl * push, wy / wl * push];
    };
    cv.addEventListener('pointerdown', e => {
      // a first finger (or a mouse press) means nothing else is down: forget any press whose end was never heard
      // (a finger lifted over a button or panel), or the next tap would count as a second finger and pinch-zoom
      if (e.isPrimary) { touches.clear(); pinch = null; turn = null; }
      if (e.isPrimary || e.pointerType === 'mouse') swallow = false;
      if (!inStickZone(e.clientX) || stick) return;
      clearTimeout(timer); pressed = performance.now(); UI.closeMenu();
      stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
      const r = $('#view').getBoundingClientRect();
      stickEl.style.left = (e.clientX - r.left) + 'px'; stickEl.style.top = (e.clientY - r.top) + 'px'; knob.style.transform = ''; stickEl.hidden = false;
    });
    cv.addEventListener('pointermove', e => {
      if (!stick || e.pointerId !== stick.id) return;
      let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0; const d = Math.hypot(dx, dy), max = 40;
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      G.stick = d > 8 ? worldDir(dx, dy) : null; rawStick = d > 8 ? [dx, dy] : null;
    });
    const endStick = e => { if (!stick || e.pointerId !== stick.id) return; stick = null; G.stick = null; rawStick = null; stickEl.hidden = true; eat(); };
    window.addEventListener('pointerup', endStick); window.addEventListener('pointercancel', endStick);
    // (keyboard walking was removed: see below)
    const keys = new Set(), KEYV = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
    const keyStick = () => { let x = 0, y = 0; for (const k of keys) { x += KEYV[k][0]; y += KEYV[k][1]; } G.stick = x || y ? worldDir(x * 40, y * 40) : (stick ? G.stick : null); rawStick = x || y ? [x * 40, y * 40] : (stick ? rawStick : null); };
    // (the phone game is tap-to-move only, so the keys no longer walk: walking by keyboard belongs to the PC game)
    window.addEventListener('blur', () => { keys.clear(); if (!stick) { G.stick = null; rawStick = null; } });
    // in joystick mode a tap on the world does nothing, so a stray touch never sends you off somewhere; a long press still opens the menu
    cv.addEventListener('click', e => {
      // in first person a click never walks or uses anything: on a computer it takes hold of the mouse for looking round
      if (view === 'first') return;
      if (swallow) { swallow = false; return; }
      if (UI.controls === 'stick') return;
      // a double click (or double tap) runs there instead of walking
      const t = performance.now(), dbl = lastClick && t - lastClick[0] < 420 && Math.hypot(e.clientX - lastClick[1], e.clientY - lastClick[2]) < 40;
      lastClick = dbl ? null : [t, e.clientX, e.clientY];
      act(e.clientX, e.clientY); if (P) P.runPath = dbl || (P.runPath && dbl); });
    let lastClick = null;
    // Shift held: sprint (in every view)
    document.addEventListener('keydown', e => { if (e.key === 'Shift') G.sprint = true; });
    document.addEventListener('keyup', e => { if (e.key === 'Shift') G.sprint = false; });
    window.addEventListener('blur', () => { G.sprint = false; });
    const menuOpts = (tx, ty) => optionsAt(tx, ty).filter(o => !(UI.controls === 'stick' && o.label === 'Walk here'));
    // pressing and holding (or right-clicking) on yourself: things you can do on the spot (play an instrument...),
    // then whatever is on the tile you stand on
    const onSelf = (cx, cy) => {
      const m = [...models.values()].find(m => m.ent === P); if (!m) return false;
      const r = cv.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
      return ray.intersectObject(m.root, true).length > 0;
    };
    const menuAt = (cx, cy) => {
      const self = onSelf(cx, cy), [tx, ty] = self ? [P.x, P.y] : tileAt(cx, cy);
      const mine = (self || (tx === P.x && ty === P.y)) && typeof selfOptions === 'function' ? selfOptions() : [];
      return mine.concat(menuOpts(tx, ty));
    };
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (view === 'first' || performance.now() - pressed < 700) return; const o = menuAt(e.clientX, e.clientY); if (o.length) UI.menu(e.clientX, e.clientY, o); });
    cv.addEventListener('touchstart', e => {
      hover = null; const p = e.touches[0], x = p.clientX, y = p.clientY;
      if (inStickZone(x)) return;
      timer = setTimeout(() => { eat(); const o = menuAt(x, y); if (o.length) UI.menu(x, y, o); }, 450);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(n => cv.addEventListener(n, () => clearTimeout(timer), { passive: true }));
    // turning the camera: drag one finger on the ground (or the middle mouse button), pinch to zoom, Q/E to spin,
    // the compass to face north again. A drag never counts as a tap, so it never walks you anywhere.
    cv.addEventListener('pointerdown', e => {
      if (stick && e.pointerId === stick.id) return;
      if (e.pointerType === 'mouse' && mouseLooks()) return; // the mouse looks round on its own
      if (e.pointerType === 'mouse' && e.button !== 1 && !(view !== 'iso' && e.button === 0)) return;
      if (e.button === 1) e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' });
      if (touches.size === 2 && !stick && [...touches.values()].every(t => t.touch)) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; turn = null; }
      else if (touches.size === 1) turn = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: e.button === 1 };
    });
    cv.addEventListener('pointermove', e => {
      const t = touches.get(e.pointerId); if (!t) return;
      t.x = e.clientX; t.y = e.clientY;
      if (pinch && touches.size === 2) {
        const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > pinch.d * 1.25) { zoomBy(1); pinch.d = d; } else if (d < pinch.d / 1.25) { zoomBy(-1); pinch.d = d; }
        clearTimeout(timer); eat(); return;
      }
      if (!turn || turn.id !== e.pointerId) return;
      const dx = e.clientX - turn.x, dy = e.clientY - turn.y;
      if (!turn.moved && Math.hypot(dx, view === 'iso' ? 0 : dy) < 14) return;
      turn.moved = true; clearTimeout(timer); eat(); hover = null;
      yawGoal = null; setYaw(camYaw + dx * (view === 'iso' ? .0075 : .006)); turn.x = e.clientX;
      if (view !== 'iso') { camPitch = Math.max(-1.1, Math.min(.75, camPitch - dy * .005)); turn.y = e.clientY; }
    });
    const endTurn = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (turn && turn.id === e.pointerId) { if (turn.moved) eat(); turn = null; } };
    window.addEventListener('pointerup', endTurn); window.addEventListener('pointercancel', endTurn);
    cv.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
    document.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ((k === 'q' || k === 'e') && !e.ctrlKey && !e.altKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) yawSpin = k === 'q' ? 1 : -1; });
    document.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if ((k === 'q' && yawSpin > 0) || (k === 'e' && yawSpin < 0)) yawSpin = 0; });
    window.addEventListener('blur', () => { yawSpin = 0; });
    $('#compass').addEventListener('click', e => { e.stopPropagation(); yawGoal = Math.PI / 4; });
    // walls: Cut / Up / Low, chosen in the Menu tab (or C on a keyboard)
    const WALLS = ['Cut', 'Up', 'Low'], wb = $('#wallsbtn'), setWalls = m => { wallMode = m; localStorage.setItem('emberhollow-walls', m); if (wb) { wb.textContent = WALLS[m]; wb.title = ['Walls: cut away on your near side', 'Walls: all up', 'Walls: all low'][m] + ' (tap or C to change)'; } };
    setWalls(wallMode); wallsSet = setWalls;
    if (wb) wb.addEventListener('click', e => { e.stopPropagation(); setWalls((wallMode + 1) % 3); });
    document.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.altKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) setWalls((wallMode + 1) % 3); });
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    // first person on a computer: the mouse is held in the middle (hidden) and moving it turns your head; press Alt to
    // let the cursor go (for the menus) and again to take it back.
    // in first person, with the mouse held: the left button swings (hold it to keep swinging), as F does
    document.addEventListener('mousedown', e => {
      if (!mouseLooks() || e.button !== 0 || e.target !== cv && !locked()) return;
      e.preventDefault();
      if (typeof Combat !== 'undefined' && Combat.on && !UI.dlg) { combatAttack(performance.now(), true); Combat.hold = true; }
    });
    document.addEventListener('mouseup', e => { if (e.button === 0 && typeof Combat !== 'undefined') Combat.hold = false; });
    document.addEventListener('mousemove', e => {
      const was = softMX; softMX = e.clientX; softMY = e.clientY;
      if (!mouseLooks()) return;
      // just after the mouse is taken back, browsers can report one big jump: skip it rather than whip your head round
      if (locked() && performance.now() - lockedAt < 150) return;
      if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
      if (!locked() && was < 0) return;
      yawGoal = null; setYaw(camYaw + e.movementX * .0026); camPitch = Math.max(-1.3, Math.min(1.2, camPitch - e.movementY * .0024));
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Alt' || view !== 'first' || e.repeat) return; e.preventDefault();
      // Alt lets the mouse go; Alt again takes it back, with your view left where it was
      if (altFree) { altFree = false; softMX = -1; edgeArmed = false; if (canLock) { lockTry = performance.now(); lockMouse(); } }
      else freeMouse();
    });
    document.addEventListener('keyup', e => { if (e.key === 'Alt') e.preventDefault(); });
    // while Alt has the pointer out, the mouse is only for the menus: clicks, drags, the wheel and right-clicks on the
    // world itself do nothing (no turning, walking or swinging) until Alt is tapped again
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel'])
      cv.addEventListener(t, e => { if (view === 'first' && altFree) { e.stopImmediatePropagation(); if (t !== 'pointermove' && t !== 'pointerup') e.preventDefault(); } }, { capture: true, passive: false });
    // what is under the crosshair, shown at the top of the screen with the key that uses it
    setInterval(() => {
      if (view !== 'first' || !P) return;
      // a shop sign right under the crosshair says what the place is; otherwise, what F would use
      const vm = viewMid(), sb = signAt(vm.x, vm.y);
      label.classList.toggle('wrap', !!sb); if (sb) { label.innerHTML = signText(sb); return; }
      const t = fpTarget(); label.innerHTML = t ? '<b>F</b> ' + UI.optHtml(t.opt) + needTag(t.x, t.y) : '';
    }, 150);
    // the view button (on a phone) or V on a keyboard: from above, over the shoulder, first person
    const vb = $('#viewbtn'); if (vb) vb.addEventListener('click', e => { e.stopPropagation(); setView(VIEWS[(VIEWS.indexOf(view) + 1) % 3]); });
    document.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) setView(VIEWS[(VIEWS.indexOf(view) + 1) % 3]); });
    syncViewUi();
    // the fights follow the view: classic from above, action up close
    if (typeof Combat !== 'undefined' && Combat.on !== (view !== 'iso')) { Combat.on = view !== 'iso'; localStorage.setItem('emberhollow-combat2', Combat.on ? 'action' : 'classic'); for (const m of G.mobs) syncHp(m); }
    cam = view === 'iso' ? ocam : pcam;
    mm.addEventListener('click', e => {
      if (compact()) { openMap(); return; }
      const r = mm.getBoundingClientRect(), k = mm.width / r.width, dx = ((e.clientX - r.left) * k - mm.width / 2) / MS, dy = ((e.clientY - r.top) * k - mm.height / 2) / MS;
      const sn = Math.sin(camYaw), cs = Math.cos(camYaw);
      miniFlash = { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, t: performance.now() };
      mapGo(Math.round(P.x + sn * dx + cs * dy), Math.round(P.y - cs * dx + sn * dy));
    });
    $('#mapbtn').onclick = openMap;
    $('#bigmap .x').onclick = closeMap;
    // dragging moves the map about; two fingers pinch it bigger or smaller (round the point between them), and so does
    // the mouse wheel (round the pointer). A drag or pinch is not a tap, so it never sends you walking
    { const pts = new Map(); let pinch0 = null, moved = 0, eatClick = false;
      // the tile under a point on the map (in pixels from its top-left corner)
      const toTile = (sx, sy) => { const v = mapView, X = (sx - v.Wc / 2) / v.k, Y = (sy - v.Hc / 2) / v.k; return [v.cx + (X + Y) * RT, v.cy + (Y - X) * RT]; };
      // zoom to z, keeping the tile under (sx, sy) where it is
      const zoomAt = (z, sx, sy) => { if (!mapView) return; const w = toTile(sx, sy); mapZ = Math.max(1, Math.min(MAPZ_MAX(), z)); drawMap();
        const v = mapView, X = (sx - v.Wc / 2) / v.k, Y = (sy - v.Hc / 2) / v.k; mapC = [w[0] - (X + Y) * RT, w[1] - (Y - X) * RT]; drawMap(); };
      const rel = e => { const r = bm.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      bm.style.touchAction = 'none';
      bm.addEventListener('pointerdown', e => { pts.set(e.pointerId, rel(e)); try { bm.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
        if (pts.size === 1) { moved = 0; eatClick = false; }
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: mapZ }; eatClick = true; } });
      bm.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId) || !mapView) return;
        const p = rel(e), q = pts.get(e.pointerId); pts.set(e.pointerId, p);
        if (pts.size >= 2 && pinch0) { const [a, b] = [...pts.values()]; zoomAt(pinch0.z * (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1) / pinch0.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          // (and the point between the fingers moves the map along with it)
          const dx = (p[0] - q[0]) / 2, dy = (p[1] - q[1]) / 2, X = dx / mapView.k, Y = dy / mapView.k; mapC[0] -= (X + Y) * RT; mapC[1] -= (Y - X) * RT; drawMap(); return; }
        moved += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); if (moved < 8) return;
        eatClick = true; if (mapZ <= 1.001) return;
        const X = (p[0] - q[0]) / mapView.k, Y = (p[1] - q[1]) / mapView.k; mapC[0] -= (X + Y) * RT; mapC[1] -= (Y - X) * RT; drawMap();
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; };
      bm.addEventListener('pointerup', up); bm.addEventListener('pointercancel', up);
      bm.addEventListener('wheel', e => { e.preventDefault(); const [sx, sy] = rel(e); zoomAt(mapZ * Math.pow(1.0015, -e.deltaY), sx, sy); }, { passive: false });
      bm.addEventListener('click', e => { if (eatClick) { eatClick = false; e.stopImmediatePropagation(); } }, true); }
    bm.addEventListener('click', e => {
      if (!mapView) return;
      const r = bm.getBoundingClientRect(), v = mapView, X = (e.clientX - r.left - v.Wc / 2) / v.k, Y = (e.clientY - r.top - v.Hc / 2) / v.k;
      const tx = Math.floor(v.cx + (X + Y) * RT), ty = Math.floor(v.cy + (Y - X) * RT);
      if (tx < v.R.x || ty < v.R.y || tx >= v.R.x + v.R.w || ty >= v.R.y + v.R.h) return;
      if (bigFlash) return; // already going
      mapGo(tx, ty); bigFlash = { t: performance.now() }; setTimeout(() => { bigFlash = null; closeMap(); }, 650);
    });
    document.addEventListener('keydown', e => {
      if ((e.key === 'm' || e.key === 'M') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { if ($('#bigmap').hidden) openMap(); else closeMap(); }
      if (e.key === 'Escape') closeMap();
    });
  }

  return { get walls() { return wallMode; }, setWalls(m) { if (wallsSet) wallsSet(m); }, get renderer() { return renderer; }, get cheapShadows() { return cheapShadows; }, set cheapShadows(v) { setCheapShadows(!!v); }, get raining() { return raining; }, get wet() { return uWet.value; }, set wet(v) { uWet.value = v; }, fpTarget, fpUse, setWeather(c) { wxOverride = c; }, get view() { return view; }, setView, get yaw() { return camYaw; }, set yaw(a) { yawGoal = null; setYaw(a); }, get pitch() { return camPitch; }, set pitch(v) { camPitch = v; }, get warmed() { return warmed; }, get warmProgress() { return warmList ? (warmDone + 1) / (warmList.length + 2) : 0; }, get scene() { return scene; }, init, draw, resize, setZoom, setPixel, setTime(p) { timeOverride = p; }, get timeOfDay() { return sky.phase; }, get night() { return sky.night; }, tileAt, burst, openMap, closeMap, mapPiece, get pixel() { return pixel; }, get post() { return postOn; }, setPost, get zoom() { return zoom; }, set zoom(z) { zoom = z; userZoom = true; } };
})();

window.Render = Render;
// wait for the start-up cards to finish, then build the world behind the title card
// (and, on the world, for the world map file to come in)
Promise.all([window.splashDone || Promise.resolve(), World.ready]).then(() => setTimeout(boot, 30));
