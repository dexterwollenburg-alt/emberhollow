// Emberhollow - start-up cards, shown before the title screen. Tap to skip ahead.
// 1. "Made with Claude": a hammer strikes a glowing anvil three times, and the sparks fly up and forge the name.
// 2. The studio card: RaggedyFool / Games stamp in, lightning strikes, "presents" crackles on.
// 3. Emberhollow's own card: dusk over the island, embers rise from the hollow and the name is lit.
// The game itself only starts loading once these cards are done (window.splashDone), so they play smoothly.
let splashDoneRes; window.splashDone = new Promise(r => splashDoneRes = r);
(function () {
  const root = document.createElement('div');
  root.id = 'splash';
  root.innerHTML = '<canvas id="splashArt" width="160" height="200"></canvas><div id="studio"><div class="tilt"><span class="w1">RaggedyFool</span><span class="w2">Games</span><span class="w3">presents</span></div><canvas id="bolt"></canvas><div class="flash"></div></div>';
  document.body.appendChild(root);
  const cv = root.querySelector('#splashArt'), ctx = cv.getContext('2d'), studio = root.querySelector('#studio'), tilt = studio.querySelector('.tilt'),
    w1 = studio.querySelector('.w1'), w2 = studio.querySelector('.w2'), w3 = studio.querySelector('.w3'), boltCv = studio.querySelector('#bolt'), flash = studio.querySelector('.flash');
  let phase = 0, t0 = performance.now(), raf = 0, finished = false;
  const cued = new Set(), cue = (id, on, name = id) => { if (on && !cued.has(phase + id)) { cued.add(phase + id); Sfx.play(name); } };
  const ease = q => 1 - (1 - Math.max(0, Math.min(1, q))) ** 3, clamp = q => Math.max(0, Math.min(1, q));
  const px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  // ---------- a tiny 3x5 pixel font ----------
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '111101101101111', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', ' ': '000000000000000',
  };
  const textW = (s, sc = 1) => (s.length * 4 - 1) * sc;
  function text(s, x, y, col, shadow = '#0a0608') {
    [...s].forEach((ch, k) => { const g = FONT[ch] || FONT[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') { if (shadow) px(x + k * 4 + i % 3 + 1, y + Math.floor(i / 3) + 1, shadow); px(x + k * 4 + i % 3, y + Math.floor(i / 3), col); } });
  }
  // big letters: each font pixel is an sc-by-sc block, each font row its own colour, with a dark outline
  function bigText(s, x, y, sc, rows, off) {
    [...s].forEach((ch, k) => {
      const g = FONT[ch] || FONT[' '], [dx, dy, a] = off ? off(k) : [0, 0, 1]; if (a <= 0) return;
      ctx.globalAlpha = a;
      for (const pass of [0, 1]) for (let i = 0; i < 15; i++) if (g[i] === '1') {
        const X = x + dx + (k * 4 + i % 3) * sc, Y = y + dy + Math.floor(i / 3) * sc;
        if (pass === 0) { px(X - 1, Y - 1, '#120a0c', sc + 2, sc + 2); px(X + 1, Y + 2, '#120a0c', sc, sc); }
        else px(X, Y, rows[Math.floor(i / 3)], sc, sc);
      }
      ctx.globalAlpha = 1;
    });
  }

  // ---------- the cards fill the screen: the canvas is FW x FH art pixels, with the 160 x 200 card centred at (OX, OY) ----------
  const W = 160, H = 200;
  let FW = W, FH = H, OX = 0, OY = 0, stars = [];
  function fitArt() {
    const dpr = window.devicePixelRatio || 1, iw = innerWidth * dpr, ih = innerHeight * dpr;
    let k = Math.min(iw / W, ih / H); const w = Math.floor(k); if (w >= 1 && (k - w) / k <= 0.15) k = w;
    FW = Math.ceil(iw / k); FH = Math.ceil(ih / k); OX = Math.floor((FW - W) / 2); OY = Math.floor((FH - H) / 2);
    cv.width = FW; cv.height = FH; cv.style.width = FW * k / dpr + 'px'; cv.style.height = FH * k / dpr + 'px';
    const R = Math.random; stars = Array.from({ length: Math.round(FW * FH / 700) }, () => ({ x: Math.floor(R() * FW), y: Math.floor(R() * FH), p: R() * 6, b: R() < 0.15 }));
  }

  // ---------- part 1: made with Claude, forged on an anvil ----------
  const NAME = 'CLAUDE', SC = 4, nameW = textW(NAME, SC), NX = Math.round((W - nameW) / 2), NY = 64;
  const ANVIL = [80, 140], STRIKES = [0.55, 1.15, 1.75];
  const heat = ['#ffffff', '#fff3b0', '#ffd34d', '#f5a13a', '#e8834f', '#d97757'];
  const cells = [];
  [...NAME].forEach((ch, k) => {
    const g = FONT[ch], strike = Math.floor(k / 2);
    for (let i = 0; i < 15; i++) if (g[i] === '1') {
      const x = NX + (k * 4 + i % 3) * SC, y = NY + Math.floor(i / 3) * SC, s0 = STRIKES[strike] + 0.04 + Math.random() * 0.12;
      cells.push({ x, y, s0, at: s0 + 0.42 + Math.random() * 0.1, bend: (Math.random() - .5) * 60 });
    }
  });
  const sprays = [], embers = [];
  // the hammer is drawn pixel by pixel around its pivot, so it stays crisp at any angle
  const HAMMER = []; // [x, y, colour] relative to the end of the handle
  for (let i = 0; i < 26; i++) HAMMER.push([-i, 0, i % 5 === 0 ? '#5a3a1e' : '#8a5a2b'], [-i, 1, '#6b4423']);
  for (let y = -4; y <= 5; y++) for (let x = -33; x <= -25; x++) HAMMER.push([x, y, y === -4 ? '#d5d9e2' : x === -33 ? '#5e5e6b' : y >= 4 ? '#4a4a55' : '#9a9aa5']);
  function drawHammer(hx, hy, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    for (const [x, y, col] of HAMMER) for (const [ox, oy] of [[0, 0], [.5, .5]]) px(hx + (x + ox) * c - (y + oy) * s, hy + (x + ox) * s + (y + oy) * c, col);
  }
  function drawAnvil(glow) {
    const [ax, ay] = ANVIL;
    // warm light on the ground around it
    for (let y = ay + 10; y < FH; y++) for (let x = 0; x < FW; x++) {
      const d = Math.hypot((x - ax - OX) / 2.4, y - ay - OY - 14) / 40;
      if (d < 1 && (x + y) % 2 === 0 && Math.random() < (1 - d) * (.5 + glow * .5)) px(x, y, d < .4 ? '#5a2410' : '#2e130b');
    }
    ctx.save(); ctx.translate(OX, OY);
    px(ax - 10, ay + 9, '#2a2a33', 20, 6); px(ax - 14, ay + 14, '#1e1e26', 28, 3); // foot
    px(ax - 6, ay + 3, '#3a3a45', 12, 7); // waist
    px(ax - 18, ay - 4, '#4a4a55', 36, 7); px(ax - 18, ay - 4, '#7a7a88', 36, 1); // face
    for (let i = 0; i < 9; i++) px(ax - 27 + i, ay - 4 + Math.floor(i / 3), '#4a4a55', 1, 5 - Math.floor(i / 3)); // horn
    px(ax - 27, ay - 4, '#7a7a88', 9, 1);
    // the glowing bar being worked
    const bc = glow > .7 ? '#fff3b0' : glow > .3 ? '#ffd34d' : '#f5a13a';
    px(ax - 8, ay - 7, '#a8401c', 18, 3); px(ax - 8, ay - 7, bc, 18, 2);
    ctx.restore();
  }
  function drawClaude(s) {
    ctx.fillStyle = '#07050a'; ctx.fillRect(0, 0, FW, FH);
    for (const st of stars) if (s * 2 > st.p * .3) px(st.x, st.y, st.b ? '#6b6478' : '#2c2836');
    const fade = Math.min(1, s / 0.35);
    ctx.globalAlpha = fade;
    // the hammer: raised, swings down on each strike, bounces back up
    let ang = -0.9, glow = 0.3;
    for (const t of STRIKES) {
      const u = s - t;
      if (u > -0.22 && u <= 0) ang = -0.9 + 0.9 * ease((u + 0.22) / 0.22) ** 2;
      else if (u > 0 && u < 0.38) { ang = -0.9 * ease(u / 0.38); glow = 1 - u / 0.5; }
    }
    if (s > STRIKES[2] + 0.38) ang = -0.9 - 0.8 * ease((s - STRIKES[2] - 0.38) / 0.5);
    drawAnvil(Math.max(0, glow));
    ctx.save(); ctx.translate(OX, OY);
    drawHammer(ANVIL[0] + 34, ANVIL[1] - 9, -ang);
    STRIKES.forEach((t, i) => {
      if (s > t && !cued.has(phase + 'k' + i)) {
        cued.add(phase + 'k' + i); Sfx.play('clang');
        for (let j = 0; j < 22; j++) sprays.push({ x: ANVIL[0], y: ANVIL[1] - 8, vx: (Math.random() - .5) * 3.2, vy: -Math.random() * 2.6 - .4, life: 12 + Math.random() * 16 });
      }
    });
    // sparks flying up to their place in the name, then the metal glows and cools
    for (const c of cells) {
      if (s < c.s0) continue;
      if (s < c.at) {
        const q = (s - c.s0) / (c.at - c.s0), x0 = ANVIL[0], y0 = ANVIL[1] - 8, cx = (x0 + c.x) / 2 + c.bend, cy = Math.min(y0, c.y) - 30;
        const bx = (t) => (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * c.x, by = (t) => (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * c.y;
        px(bx(q), by(q), '#fff3b0'); px(bx(Math.max(0, q - .06)), by(Math.max(0, q - .06)), '#f5a13a');
        continue;
      }
      const k = Math.min(heat.length - 1, Math.floor((s - c.at) / 0.12));
      px(c.x + 1, c.y + 1, '#3a1a10', SC, SC); px(c.x, c.y, heat[k], SC, SC);
    }
    for (let i = sprays.length - 1; i >= 0; i--) {
      const p = sprays[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.13;
      if (--p.life <= 0) { sprays.splice(i, 1); continue; }
      px(p.x, p.y, p.life > 18 ? '#fff3b0' : p.life > 9 ? '#ffd34d' : '#e2662c');
    }
    // "MADE WITH" steps in above the name, then a shine runs across
    if (s > 2.45) { const k = Math.min(3, Math.floor((s - 2.45) / 0.08)), cols = ['#1c1620', '#3e3644', '#8f8496', '#d8cfd6']; const t = 'MADE WITH'; text(t, Math.round((W - textW(t)) / 2), NY - 13, cols[k]); }
    cue('made', s > 2.45, 'blip'); cue('chime', s > 2.7);
    if (s > 2.7 && s < 3.25) { const sx = NX - 10 + (nameW + 20) * ((s - 2.7) / 0.55); for (const c of cells) if (s > c.at && Math.abs(c.x - (sx - (c.y - NY) * 0.6)) < 3) px(c.x, c.y, '#ffe9dc', SC, SC); }
    ctx.restore(); ctx.globalAlpha = 1;
    if (s > 3.5) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.floor((s - 3.5) / 0.07) / 5)})`; ctx.fillRect(0, 0, FW, FH); }
  }

  // ---------- part 2: RaggedyFool / Games, lightning, presents ----------
  const ANG = -20, SKEW = ANG;
  const back = q => { q = clamp(q); const c = 1.9; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; };
  const split = el => { el.innerHTML = [...el.textContent].map(c => `<i>${c}</i>`).join(''); return [...el.children]; };
  const L1 = split(w1), L3 = split(w3);
  const fly = L1.map((_, i) => ({ d: 0.05 + i * 0.055, x: (Math.random() - .5) * 1.6, y: (Math.random() < .5 ? -1 : 1) * (0.35 + Math.random() * 0.4), r: (Math.random() - .5) * 540, k: 2.5 + Math.random() * 2 }));
  const flick = L3.map((_, j) => 0.06 + j * 0.05 + Math.random() * 0.06);
  function fitStudio() {
    w1.style.fontSize = '100px';
    const a = Math.abs(ANG) * Math.PI / 180, w = w1.offsetWidth * 1.08;
    const k = Math.min(innerWidth * 0.84 / (w * Math.cos(a)), innerHeight * 0.15 / 100);
    const F = Math.floor(100 * k);
    w1.style.fontSize = F + 'px'; w2.style.fontSize = Math.round(F * 0.82) + 'px'; w3.style.fontSize = Math.round(F * 0.42) + 'px';
    const dpr = window.devicePixelRatio || 1; boltCv.width = innerWidth * dpr; boltCv.height = innerHeight * dpr;
  }
  function makeBolt(x0, y0, x1, y1, rough, depth) {
    let pts = [[x0, y0], [x1, y1]];
    for (let d = 0; d < depth; d++) {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; out.push([(ax + bx) / 2 + (Math.random() - .5) * rough, (ay + by) / 2 + (Math.random() - .5) * rough * 0.3], pts[i]); }
      pts = out; rough *= 0.55;
    }
    return pts;
  }
  let bolt = null, branches = [], hit = null, word = null, arcs = [], arcStep = -1;
  function strike() {
    const dpr = window.devicePixelRatio || 1, r = w3.getBoundingClientRect();
    word = { x: (r.left + r.width / 2) * dpr, y: (r.top + r.height / 2) * dpr, rx: w3.offsetWidth / 2 * dpr, ry: w3.offsetHeight / 2 * dpr };
    hit = [word.x, (r.top + r.height * 0.2) * dpr];
    const x0 = hit[0] + (Math.random() - .5) * innerWidth * 0.3 * dpr;
    bolt = makeBolt(x0, -10, hit[0], hit[1], innerWidth * 0.35 * dpr, 7);
    branches = [1, 2, 3].map(() => { const p = bolt[Math.floor(bolt.length * (0.2 + Math.random() * 0.5))]; return makeBolt(p[0], p[1], p[0] + (Math.random() - .5) * innerWidth * 0.5 * dpr, p[1] + innerHeight * (0.08 + Math.random() * 0.12) * dpr, innerWidth * 0.12 * dpr, 5); });
  }
  function rim(t, out) {
    const a = ANG * Math.PI / 180, x = Math.cos(t) * word.rx * out, y = Math.sin(t) * word.ry * out * 1.6;
    return [word.x + x * Math.cos(a) - y * Math.sin(a), word.y + x * Math.sin(a) + y * Math.cos(a)];
  }
  const STRIKE = 1.2, HIT = 1.3;
  function drawBolt(alpha, s) {
    const g = boltCv.getContext('2d'), dpr = window.devicePixelRatio || 1;
    g.clearRect(0, 0, boltCv.width, boltCv.height);
    if (!bolt) return;
    const line = (pts, w) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.stroke(); };
    g.lineJoin = 'miter';
    if (alpha > 0) {
      g.globalAlpha = alpha; g.strokeStyle = '#fff'; g.shadowColor = '#cfe8ff'; g.shadowBlur = 18 * dpr;
      line(bolt, 4 * dpr); branches.forEach(b => line(b, 1.6 * dpr));
      g.shadowBlur = 0; line(bolt, 2 * dpr);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(hit[0], hit[1], 7 * dpr * alpha, 0, 7); g.fill();
    }
    for (const lag of [0, 0.12]) {
      const q = (s - HIT - lag) / 0.7; if (q <= 0 || q >= 1) continue;
      g.globalAlpha = (1 - q) * 0.9; g.strokeStyle = lag ? '#7fc8ff' : '#fff'; g.shadowColor = '#7fc8ff'; g.shadowBlur = 14 * dpr;
      g.lineWidth = (lag ? 3 : 6) * dpr * (1 - q) + dpr;
      g.beginPath(); g.ellipse(hit[0], hit[1], ease(q) * innerWidth * 0.75 * dpr, ease(q) * innerWidth * 0.32 * dpr, ANG * Math.PI / 180, 0, 7); g.stroke();
    }
    const life = (s - HIT - 0.08) / 1.1;
    if (life > 0 && life < 1) {
      const step = Math.floor(s / 0.045);
      if (step !== arcStep) {
        arcStep = step; arcs = []; if (Math.random() < 0.5) Sfx.play('crackle');
        const n = Math.random() < life * 0.9 ? 1 : 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, sp = 0.35 + Math.random() * 0.6, [x0, y0] = rim(t, 0.95 + Math.random() * 0.2), [x1, y1] = rim(t + sp, 0.95 + Math.random() * 0.3); arcs.push(makeBolt(x0, y0, x1, y1, word.ry * 1.6, 4)); }
      }
      g.globalAlpha = 1 - life; g.strokeStyle = '#e8f6ff'; g.shadowColor = '#4aa8ff'; g.shadowBlur = 10 * dpr;
      arcs.forEach(p => line(p, 1.5 * dpr));
    }
    g.shadowBlur = 0; g.globalAlpha = 1;
  }
  function drawStudio(s) {
    const vw = innerWidth, vh = innerHeight;
    L1.forEach((el, i) => {
      const f = fly[i], q = (s - f.d) / 0.42, e = back(q), m = 1 - ease(q);
      el.style.opacity = q <= 0 ? 0 : Math.min(1, q * 3).toFixed(3);
      el.style.transform = `translate(${f.x * vw * m}px, ${f.y * vh * m}px) rotate(${f.r * m}deg) scale(${1 + (f.k - 1) * (1 - e)})`;
      if (q >= 1 && !el.landed) { el.landed = 1; Sfx.play('stamp'); }
      const gl = q < 1 ? 0 : Math.max(0, 1 - (q - 1) * 0.42 / 0.35);
      el.style.filter = q < 1 ? `blur(${(m * 6).toFixed(1)}px)` : 'none';
      el.style.textShadow = gl > 0 ? `0 0 ${(4 + 14 * gl).toFixed(1)}px rgba(255,255,255,${gl.toFixed(2)})` : 'none';
    });
    const gq = (s - 0.72) / 0.32, gm = 1 - ease(gq);
    if (gq > 0 && !w2.played) { w2.played = 1; Sfx.play('swoosh'); }
    w2.style.opacity = gq <= 0 ? 0 : 1;
    w2.style.transform = `translateX(${gm * vw * 1.3}px) skewX(${-40 * gm}deg) scaleX(${1 + 0.8 * gm})`;
    w2.style.filter = gq < 1 ? `blur(${(gm * 10).toFixed(1)}px)` : 'none';
    if (s >= STRIKE && !bolt) { strike(); Sfx.play('zap'); }
    const b = s < STRIKE ? 0 : s < HIT ? 1 : s < HIT + 0.06 ? 0.25 : s < HIT + 0.14 ? 1 : Math.max(0, 1 - (s - HIT - 0.14) / 0.35);
    drawBolt(b, s);
    flash.style.opacity = s < HIT ? 0 : Math.max(0, 0.95 - (s - HIT) / 0.4).toFixed(3);
    const shake = s > HIT && s < HIT + 0.3 ? (Math.random() - .5) * 14 * (1 - (s - HIT) / 0.3) : 0;
    tilt.style.transform = `rotate(${ANG}deg) skewX(${SKEW}deg) translate(${shake}px, ${shake * 0.6}px)`;
    w3.style.opacity = s < HIT ? 0 : 1;
    const flickNow = Math.floor(s / 0.03);
    L3.forEach((el, j) => {
      const q = s - HIT - flick[j];
      el.style.opacity = q < 0 ? 0 : q > 0.32 ? 1 : ((flickNow * 7 + j * 13) % 10) / 10 > 0.45 ? 1 : 0.12;
      const gl = q < 0 ? 0 : 0.35 + 0.65 * Math.max(0, 1 - q / 1.2);
      el.style.textShadow = `0 0 ${(3 + 6 * gl).toFixed(1)}px rgba(191,230,255,${gl.toFixed(2)}), 0 0 ${(8 + 16 * gl).toFixed(1)}px rgba(74,168,255,${gl.toFixed(2)})`;
      const j2 = q > 0 && q < 0.32 ? (Math.random() - .5) * 4 : 0;
      el.style.transform = `translate(${j2}px, ${-j2}px)`;
    });
    studio.style.opacity = s > 3.7 ? Math.max(0, 1 - (s - 3.7) / 0.4).toFixed(3) : 1;
  }

  // ---------- part 3: Emberhollow ----------
  const FIRE = ['#fff3b0', '#ffd34d', '#f5a13a', '#e2662c', '#a8401c'], STONE = ['#e6dccb', '#c2b6a4', '#9a8e80', '#6f655c', '#4d4540'];
  const SKY = ['#0d0a1c', '#160f28', '#241434', '#3a1a3a', '#5a2440', '#83343c', '#b4543a'];
  let land = null;
  // the island: rolling far hills, then a near ridge with a glowing hollow in the middle and pines along the top
  function buildLand() {
    land = { far: [], near: [], pines: [] };
    for (let x = 0; x < FW; x++) {
      const u = x - FW / 2;
      land.far[x] = FH - 58 + Math.round(Math.sin(x * .045) * 6 + Math.sin(x * .11 + 2) * 3);
      land.near[x] = FH - 40 + Math.round(Math.sin(x * .06 + 1) * 4 + Math.sin(x * .17) * 2 - Math.max(0, 16 - Math.abs(u) * .35));
    }
    for (let x = 4; x < FW - 4; x += 5 + Math.floor(Math.random() * 6)) if (Math.abs(x - FW / 2) > 22) land.pines.push([x, 6 + Math.floor(Math.random() * 7), Math.random() < .5]);
  }
  const rising = [];
  function drawEmber(s) {
    if (!land || land.far.length !== FW) buildLand();
    // dusk sky in dithered bands
    const top = 0, bot = FH - 50, n = SKY.length;
    for (let y = top; y < bot; y++) {
      const f = (y - top) / (bot - top) * (n - 1), i = Math.floor(f), mix = f - i;
      ctx.fillStyle = SKY[i]; ctx.fillRect(0, y, FW, 1);
      if (mix > .5 && i + 1 < n) for (let x = (y % 2); x < FW; x += 2) px(x, y, SKY[i + 1]);
    }
    for (const st of stars) if (st.y < FH * .5) px(st.x, st.y, Math.sin(s * 3 + st.p * 7) > .85 ? '#ffffff' : st.b ? '#9a90b0' : '#4a4060');
    // a thin moon
    const mx = OX + 136, my = Math.max(10, Math.round(FH * .36 - 72) + 18);
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= 49 && (x - 3) ** 2 + (y + 1) ** 2 > 36) px(mx + x, my + y, x < -4 ? '#fff6dc' : '#e8dcb8');
    // far hills, then the near ridge
    for (let x = 0; x < FW; x++) { px(x, land.far[x], '#2a1830', 1, FH - land.far[x]); px(x, land.far[x], '#3e2440'); }
    const cx = Math.floor(FW / 2), hy = FH - 30, glow = .75 + Math.sin(s * 5) * .1 + Math.sin(s * 13) * .05;
    // the glow of the hollow lights the ridge around it
    for (let x = 0; x < FW; x++) {
      px(x, land.near[x], '#150d16', 1, FH - land.near[x]);
      for (let y = land.near[x]; y < FH; y++) { const d = Math.hypot((x - cx) / 1.6, y - hy) / 34; if (d < 1 && (x + y) % 2 === 0 && d < glow * .9) px(x, y, d < .45 ? '#4a1c12' : '#2c1210'); }
      px(x, land.near[x], '#2c1a26');
    }
    for (const [x, h, dark] of land.pines) {
      const by = land.near[x];
      for (let i = 0; i < h; i++) { const w = Math.floor((h - i) / 2.4); px(x - w, by - i, dark ? '#0c080e' : '#140c16', w * 2 + 1, 1); }
    }
    // the hollow: an arched cave mouth with fire inside
    for (let y = -14; y <= 0; y++) for (let x = -10; x <= 10; x++) {
      if (x * x / 100 + (y + 2) ** 2 / 156 > 1 && y < -2) continue;
      const d = Math.hypot(x / 10, (y + 2) / 12), f = d < .45 * glow ? 0 : d < .7 ? 1 : d < .88 ? 2 : 3;
      px(cx + x, hy + y, ['#ffd34d', '#f5a13a', '#c2461e', '#5a1c10'][f]);
    }
    px(cx - 11, hy + 1, '#150d16', 23, 2);
    // embers drift up out of the hollow
    if (Math.random() < .7) rising.push({ x: cx + (Math.random() - .5) * 12, y: hy - 6, vx: (Math.random() - .5) * .25, vy: -.35 - Math.random() * .5, life: 80 + Math.random() * 80, ph: Math.random() * 6 });
    for (let i = rising.length - 1; i >= 0; i--) {
      const p = rising[i]; p.x += p.vx + Math.sin(p.ph + p.life * .08) * .2; p.y += p.vy;
      if (--p.life <= 0 || p.y < 0) { rising.splice(i, 1); continue; }
      px(p.x, p.y, p.life > 110 ? '#fff3b0' : p.life > 60 ? '#ffb347' : '#c2461e');
    }
    // EMBER rises up like flame, HOLLOW drops in heavy, then the line under it
    cue('rum', true, 'rumble'); cue('fl', s > 0.15, 'flame');
    const eW = textW('EMBER', 6), hW = textW('HOLLOW', 4), ty = Math.max(0, Math.round(FH * .36 - 72));
    ctx.save(); ctx.translate(OX, ty);
    bigText('EMBER', Math.round((W - eW) / 2), 38, 6, s > .9 && Math.sin(s * 9) > .6 ? ['#ffffff', ...FIRE.slice(1)] : FIRE, k => {
      const q = (s - .15 - k * .09) / .5; return [0, Math.round(50 * (1 - ease(q))), clamp(q * 2.5)];
    });
    bigText('HOLLOW', Math.round((W - hW) / 2), 74, 4, STONE, k => {
      const q = (s - .75 - k * .07) / .3; return [0, q >= 1 ? 0 : -Math.round(120 * (1 - ease(q)) ** 2), q > 0 ? 1 : 0];
    });
    for (let k = 0; k < 6; k++) cue('h' + k, s > 1.05 + k * .07, 'thud');
    // a shine runs across EMBER once it has risen: the word drawn again in white, seen only through a slanted strip
    if (s > 1.2 && s < 1.7) {
      const sx = (W - eW) / 2 - 16 + (eW + 32) * ((s - 1.2) / .5);
      ctx.save(); ctx.beginPath(); ctx.moveTo(sx, 36); ctx.lineTo(sx + 5, 36); ctx.lineTo(sx - 7, 70); ctx.lineTo(sx - 12, 70); ctx.clip();
      [...'EMBER'].forEach((ch, k) => { const g = FONT[ch]; for (let i = 0; i < 15; i++) if (g[i] === '1') px(Math.round((W - eW) / 2) + (k * 4 + i % 3) * 6, 38 + Math.floor(i / 3) * 6, '#fffbe8', 6, 6); });
      ctx.restore();
    }
    cue('fan', s > 1.45, 'fanfare');
    if (s > 1.6) { const k = Math.min(3, Math.floor((s - 1.6) / 0.08)), cols = ['#2a1830', '#5a4060', '#b4a0b8', '#f0e2d0'], t = 'A SKILLING ADVENTURE'; text(t, Math.round((W - textW(t)) / 2), 100, cols[k]); }
    ctx.restore();
  }

  const LEN = [3.9, 4.15, 3.6];
  function next() {
    phase++; t0 = performance.now(); cued.clear();
    if (phase === 1) { cv.hidden = true; fitStudio(); drawStudio(0); studio.classList.add('show'); }
    if (phase === 2) { studio.remove(); cv.hidden = false; sprays.length = 0; root.style.background = '#0d0a1c'; }
    if (phase >= 3) finish();
  }
  function finish() {
    if (finished) return; finished = true; cancelAnimationFrame(raf);
    root.classList.add('out'); setTimeout(() => { root.remove(); const s = document.querySelector('#loadbar span'); if (s) s.textContent = 'Building the island...'; requestAnimationFrame(() => requestAnimationFrame(splashDoneRes)); }, 700);
    if (Sfx.ctx && Sfx.ctx.state === 'running') Music.start();
  }
  // phones only allow sound after a touch, so with sound on the cards wait for one tap first
  function drawStart(s) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, FW, FH);
    for (const st of stars) px(st.x, st.y, st.b && Math.sin(s * 2 + st.x) > 0.6 ? '#d8cfd6' : st.b ? '#8f8496' : '#2c2836');
    if (Math.floor(s * 1.6) % 2 === 0) { const t = 'TAP TO START'; text(t, Math.round((FW - textW(t)) / 2), Math.round(FH / 2) - 2, '#f0e2d0'); }
  }
  function frame(now) {
    const s = (now - t0) / 1000;
    if (phase === -1) drawStart(s);
    if (phase === 0) drawClaude(s);
    if (phase === 1) drawStudio(s);
    if (phase === 2) drawEmber(s);
    if (phase >= 0 && s > LEN[phase]) next();
    if (!finished) raf = requestAnimationFrame(frame);
  }
  root.addEventListener('pointerdown', e => { e.preventDefault(); if (phase === -1) Sfx.play('blip'); next(); });
  // the sound setting lives in the save, which loads later, so read it here
  let soundOn = true; try { const d = JSON.parse(localStorage.getItem('emberhollow-save-v1') || '{}'); soundOn = d.sound !== false; Music.on = d.music !== false; } catch (e) { /* no save yet */ }
  Sfx.on = soundOn;
  if (soundOn) phase = -1;
  window.addEventListener('resize', () => { fitArt(); land = null; if (phase === 1) fitStudio(); });
  fitArt();
  (document.fonts && document.fonts.load ? document.fonts.load('100px RFTannenberg').catch(() => {}) : Promise.resolve())
    .then(() => { t0 = performance.now(); raf = requestAnimationFrame(frame); });
})();
