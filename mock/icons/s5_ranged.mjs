import { rot } from './s5_rot.mjs';
import { FOR } from './s5_icons.mjs';
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export default function ({ Grid, def }) {
  // ---------- bows: limbs in the wood ramp, a linen string, a leather grip; drawn upright then turned so they run corner to corner
  function bow({ L, B, R = 0, th = 1.7, tip = .9, cx = 12.6 }) {
    return rot((u, v) => {
      const a = Math.abs(v) / L; if (a > 1.04) return;
      const curl = R * sm((a - .62) / .38);
      const ul = -B * (1 - a * a) - curl, w = th - (th - tip) * a;
      const uS = (Math.round(2 * cx - R / .7071) - 2 * cx) * .7071; // the string runs between the tips, on a clean diagonal
      if (Math.abs(v) < 2.2 && u >= ul - w * .5 - .5 && u <= ul + w * .5 + .4) return v < -.7 || v > .9 ? (u < ul ? 'l' : 'L') : 'o';
      if (u >= ul - w * .5 && u <= ul + w * .5) { const k = (u - ul) / w; if (a > .97) return 'W'; return k < -.2 ? '2' : k < .2 ? '3' : '4'; }
      if (a <= .98 && Math.abs(u - uS) < .3) return 'q';
    }, 45, cx, cx);
  }
  def('bow', bow({ L: 11.6, B: 6.6, R: 2.4, th: 3, tip: 1.5, cx: 13.4 }), '#a06a34');
  def('longbow', bow({ L: 13.2, B: 6.6, th: 2.4, tip: 1.1, cx: 12.9 }), '#a06a34');
  Object.assign(FOR, {
    longbow: 'longbow', oak_longbow: ['longbow', '#b58445'], willow_longbow: ['longbow', '#8f8a4a'],
    maple_longbow: ['longbow', '#c06a30'], yew_longbow: ['longbow', '#6a4030'],
  });

  // ---------- arrows: two arrows side by side, metal heads in the tier colour, wood shafts, red-and-white fletching
  function arrows(head) {
    const g = new Grid();
    for (const [du, dv] of [[-2.9, 1.4], [2.7, -.6]]) rot((U, V) => {
      const u = U - du, v = V - dv;
      if (head) { const hw = (v + 11) / 4.6 * 2.5; if (v >= -11 && v <= -5.6 && Math.abs(u) <= hw) return u < -.35 ? '1' : u < .35 ? '2' : '4'; if (v > -5.6 && v <= -4.6 && Math.abs(u) < .75) return '5'; }
      else if (v >= -7.2 && v < -6.2 && Math.abs(u) < .75) return 'p';
      if (v >= -6.2 && v <= 9 && Math.abs(u) < .75) return v > 4 && v < 5 ? 'R' : u < 0 ? 'h' : 'w';
      if (v >= 5.4 && v <= 9.6 && Math.abs(u) >= .75 && Math.abs(u) <= 1.9 - (v - 5.4) * .05 && !(v < 6.4 && Math.abs(u) > 1.3)) return u < 0 ? 'x' : 'r';
    }, 45, 11.5, 11.5, g);
    return g;
  }
  def('arrow', arrows(true), '#b87a3d');
  def('headless_arrow', arrows(false), '#b87a3d');

  // ---------- arrow shafts: a bundle of four plain shafts tied with twine, pale cut ends
  def('shaft', rot((u, v) => {
    for (const [i, uc] of [-2.5, -.8, .9, 2.6].entries()) {
      const vs = [.6, -1, .3, -.6][i];
      if (Math.abs(u - uc) < .75 && v >= -9.6 + vs && v <= 9.2 + vs) {
        if (Math.abs(v - 0) < 1.2) return v < 0 ? 't' : 'T';
        if (v < -8.6 + vs) return 'p';
        return u - uc < 0 ? 'h' : (i % 2 ? 'w' : 'W');
      }
    }
  }, 45, 11.5, 11.5), '#c08850');

  // ---------- arrowtips: three barbed heads with tangs, lying at different angles
  {
    const g = new Grid();
    const head = (u, v) => {
      if (v >= -5.6 && v <= 1.8) { const hw = (v + 5.6) / 7.4 * 3.3; if (Math.abs(u) <= hw) return u < -.4 ? '1' : u < .4 ? '2' : '4'; }
      if (v > 1.8 && v <= 5 && Math.abs(u) < .75) return u < 0 ? '4' : '5';
    };
    rot(head, 15, 6.5, 8.5, g); rot(head, 70, 16, 7.5, g); rot(head, 40, 12.5, 16, g);
    def('tips', g, '#b87a3d');
  }

  // ---------- OAK STAFF: a knotted staff with a curled crook, a leaf sprig and a twine grip
  def('oak_staff', rot((u, v) => {
    // curled crook at the top: an arc round (-2.4, -7.6)
    const cu = u + 2.9, cv = v + 7.9, r = Math.hypot(cu, cv), ang = Math.atan2(cv, cu);
    if (v < -6 && Math.abs(r - 2.9) <= 1.25 && !(ang > 1.2 && ang < 2.9)) return r < 2.6 ? '2' : r < 3.4 ? '3' : '4';
    if (Math.abs(u) <= 1.25 && v >= -7.9 && v <= 10.8) {
      if (v > 1.5 && v < 4.5) return (Math.round(v * 1.4) % 2) ? 't' : 'T';
      if (Math.abs(v - (-2)) < .6 || Math.abs(v - 7) < .6) return '5';
      return u < -.3 ? '2' : u < .4 ? '3' : '4';
    }
    if (Math.abs(v + 2) < 1.3 && u > 0 && u < 2.3) return '4'; // knot
    // leaves
    const l1 = ((u - 2.6) / 2.1) ** 2 + ((v + 6.4) / 1.1) ** 2, l2 = ((u - 1.6) / 1.1) ** 2 + ((v + 9.6) / 1.8) ** 2;
    if (l1 <= 1) return v < -6.4 ? 'g' : 'G';
    if (l2 <= 1) return u < 1.6 ? 'g' : 'G';
  }, 40, 12, 12.4), '#b58445');

  // ---------- STAFF OF GALES: a pale wood staff, silver claws holding a swirling wind orb, two gusts curling round it
  {
    const ov = -7.6;
    const g = rot((u, v) => {
      if (v > ov + 1 && v <= -2.6) { for (const pu of [-2.6, 0, 2.6]) { const cu = pu * (1 - (v - ov - 2.5) / 3.5); if (Math.abs(u - cu) < .75) return u < 0 ? 'i' : 'I'; } }
      if (Math.abs(u) <= 1.15 && v > -4 && v <= 11) { if (Math.abs(v + 2.4) < .7) return 's'; return u < -.3 ? 'h' : 'w'; }
    }, 40, 12.2, 12.6);
    const ox = 17.1, oy = 6.8;
    g.ball(ox, oy, 3.9, 3.9, '1123');
    for (let t = 1.1 * Math.PI; t <= 2.55 * Math.PI; t += .04) { const r = .43 * t; g.set(ox + r * Math.cos(t + 2.2) , oy + r * Math.sin(t + 2.2), '4'); }
    g.set(Math.round(ox), Math.round(oy), '2');
    for (const [a0, a1, r] of [[3.5, 4.4, 5.5], [.25, 1.15, 5.4]]) for (let t = a0; t <= a1; t += .04) g.set(ox + r * Math.cos(t), oy + r * Math.sin(t), '2');
    def('gale_staff', g, '#cfe4ee');
  }

  // ---------- STAFF OF EMBERS: dark wood with gold bands, iron prongs gripping a glowing ember crystal, a flame rising off it
  {
    const cv = -6.2;
    const g = rot((u, v) => {
      if (v > cv - 1.5 && v <= -2.6) { for (const pu of [-2.6, 2.6]) { const cu = pu * (1 - (v - cv + 1.5) / 6); if (Math.abs(u - cu) < .8) return u < 0 ? 'I' : 'j'; } }
      if (Math.abs(u) <= 1.15 && v > -3.4 && v <= 11) { if (Math.abs(v + 2.2) < .7 || Math.abs(v - 4) < .6) return 'o'; return u < -.3 ? 'w' : 'W'; }
    }, 40, 12.2, 12.6);
    const ox = 16.4, oy = 8;
    // flame: a teardrop rising straight up from the crystal, licking a little to the right at the top
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const fy = (oy - 3.4) - y; if (fy < 0 || fy > 4.6) continue;
      const w = 2.2 * Math.sin(Math.PI * Math.min(1, (fy + 1.6) / 6.4)) * (1 - fy / 6), fx = x - ox - .9 * Math.sin(fy * .55);
      if (Math.abs(fx) <= w) g.set(x, y, Math.abs(fx) < w * .45 && fy < 4.5 ? 'z' : Math.abs(fx) < w * .8 ? 'Z' : 'X');
    }
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const dx = x - ox, dy = y - oy; if (Math.abs(dx) / 3.3 + Math.abs(dy) / 4.5 > 1) continue;
      g.set(x, y, Math.abs(dx) < .5 ? (dy < 0 ? '1' : '3') : dx < 0 ? (dy < 0 ? '2' : '3') : (dy < 0 ? '3' : '5'));
    }
    g.set(15, 6, 'x'); g.set(16, 9, 'z');
    def('ember_staff', g, '#e8602a');
  }
}
