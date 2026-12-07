'use strict';
// Emberhollow - background music, played live with Web Audio (no sound files).
// A little tune in D dorian, three beats to the bar: a recorder plays the melody over a plucked lute,
// a soft drone and a small hand drum. In the dungeon it slows down and drops low, with no drum.
const Music = (() => {
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => 440 * 2 ** ((12 * (+n[n.length - 1] + 1) + SEMI[n[0]] + (n[1] === '#' ? 1 : 0) - 69) / 12);
  // each bar: the melody as note:beats (- is a rest), then the chord root the lute plays under it
  const A = [
    ['D4:1 F4:.5 G4:.5 A4:1', 'D'], ['C5:1 A4:.5 G4:.5 F4:1', 'F'], ['G4:1 A4:.5 G4:.5 F4:.5 E4:.5', 'C'], ['D4:2 -:1', 'D'],
    ['D4:1 F4:.5 G4:.5 A4:1', 'D'], ['D5:1 C5:.5 A4:.5 G4:1', 'G'], ['F4:.5 G4:.5 A4:1 E4:1', 'A'], ['D4:3', 'D'],
  ];
  const B = [
    ['A4:1 C5:.5 D5:.5 E5:1', 'A'], ['D5:1 C5:.5 A4:.5 C5:1', 'F'], ['G4:1 A4:.5 C5:.5 A4:.5 G4:.5', 'C'], ['A4:3', 'A'],
    ['A4:1 C5:.5 D5:.5 E5:1', 'A'], ['F5:1 E5:.5 D5:.5 C5:1', 'F'], ['A4:.5 G4:.5 F4:1 E4:1', 'A'], ['D4:3', 'D'],
  ];
  const REST = [['-:3', 'D'], ['-:3', 'D']];
  const SONG = [...A, ...B, ...A, ...REST].map(([mel, root]) => {
    let at = 0; const notes = [];
    for (const tok of mel.split(' ')) { const [n, b] = tok.split(':'); if (n !== '-') notes.push([n, at, +b]); at += +b; }
    return { notes, root };
  });
  const FIFTH = { D: 'A', F: 'C', G: 'D', A: 'E', C: 'G' };

  let on = true, vol = (() => { try { const v = localStorage.getItem('emberhollow-musicvol'); return v == null ? 1 : Math.max(0, Math.min(1, +v || 0)); } catch (e) { return 1; } })(), ctx = null, bus = null, timer = 0, bar = 0, barAt = 0, drone = null, noiseBuf = null;
  const cave = () => typeof P !== 'undefined' && P && P.x >= 141;

  function audio() {
    if (!Sfx.ctx) Sfx.ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx = Sfx.ctx;
    if (!bus) {
      bus = ctx.createGain(); bus.gain.value = 0;
      const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 3200;
      bus.connect(warm); warm.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .25, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  }
  function env(g, t, peak, attack, len) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); }
  // a plucked lute string: bright at first, mellowing as it rings
  function lute(f, t, v, len = 1.4) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.003;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(500, t + .5);
    const g2 = ctx.createGain(); g2.gain.value = .35;
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(bus);
    env(g, t, v, .005, len); o.start(t); o2.start(t); o.stop(t + len); o2.stop(t + len);
  }
  // a recorder: soft breathy tone with a little vibrato that comes in after the note starts
  function recorder(f, t, len, v) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2;
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .007, t + Math.min(.25, len));
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ctx.createGain(); g2.gain.value = .12; o2.connect(g2); g2.connect(g); o.connect(g); g.connect(bus);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .04); g.gain.setValueAtTime(v, t + Math.max(.05, len - .07)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + len + .02); }
  }
  // a small hand drum: a dull thump with a slap of hiss
  function drum(t, v) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + .18); o.connect(g); g.connect(bus); env(g, t, v, .005, .22); o.start(t); o.stop(t + .25);
    const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g2 = ctx.createGain();
    s.buffer = noiseBuf; lp.type = 'lowpass'; lp.frequency.value = 900; s.connect(lp); lp.connect(g2); g2.connect(bus); env(g2, t, v * .5, .003, .08); s.start(t); s.stop(t + .1);
  }
  // a low drone on D and A under everything, gently swelling, like a hurdy-gurdy far away
  function startDrone() {
    if (drone) return;
    const lp = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 380; g.gain.value = .018;
    lfo.frequency.value = .13; lg.gain.value = .008; lfo.connect(lg); lg.connect(g.gain);
    const oscs = ['D2', 'A2', 'D3'].map((n, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n) * (1 + i * .0015); o.connect(lp); o.start(); return o; });
    lp.connect(g); g.connect(bus); lfo.start();
    drone = { oscs: [...oscs, lfo], g };
  }
  function stopDrone() { if (!drone) return; const t = ctx.currentTime; drone.g.gain.cancelScheduledValues(t); drone.g.gain.setTargetAtTime(0, t, .3); drone.oscs.forEach(o => o.stop(t + 1.5)); drone = null; }

  function playBar(b, t, low) {
    const spb = 60 / (low ? 56 : 92), bar = SONG[b];
    for (const [n, at, len] of bar.notes) {
      const f = hz(n) / (low ? 2 : 1);
      if (low) lute(f, t + at * spb, .05, Math.max(1, len * spb * 1.4)); else recorder(f, t + at * spb, len * spb * .92, .05);
    }
    // the lute: root low on the downbeat, then the fifth and the octave
    let r = hz(bar.root + '3'); if (r > hz('G3')) r /= 2;
    let fifth = hz(FIFTH[bar.root] + '3'); while (fifth < r) fifth *= 2;
    lute(r / (low ? 2 : 1), t, low ? .07 : .06, low ? 3 : 1.6);
    if (!low) { lute(fifth, t + spb, .035); lute(r * 2, t + spb * 1.5, .03); lute(fifth, t + spb * 2, .035); }
    if (!low && b < SONG.length - REST.length) { drum(t, .09); drum(t + spb * 2, .045); if (b % 4 === 3) drum(t + spb * 2.5, .035); }
    return spb * 3;
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (barAt < now) barAt = now + .08; // fell behind (tab was in the background): pick up from here
    while (barAt < now + .7) { barAt += playBar(bar, barAt, cave()); bar = (bar + 1) % SONG.length; }
  }
  function start() {
    if (!on) return;
    try { audio(); } catch (e) { return; }
    if (ctx.state === 'suspended') ctx.resume();
    if (timer) return;
    bar = 0; barAt = ctx.currentTime + .3;
    bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime); bus.gain.linearRampToValueAtTime(.55 * vol, ctx.currentTime + 2);
    startDrone(); timer = setInterval(tick, 120); tick();
  }
  function stop() {
    if (!timer) return;
    clearInterval(timer); timer = 0;
    const t = ctx.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + .6);
    stopDrone();
  }
  // keep quiet while the game is in the background
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  return {
    start, stop,
    get on() { return on; },
    set on(v) { on = v; if (!v) stop(); },
    get vol() { return vol; },
    set vol(v) {
      vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('emberhollow-musicvol', vol); } catch (e) {}
      if (timer && bus) { const t = ctx.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(.55 * vol, t + .15); }
    },
    get playing() { return !!timer; },
  };
})();
