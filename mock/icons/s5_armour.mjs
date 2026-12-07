import { paint } from './s5_lib.mjs';
import { FOR } from './s5_icons.mjs';
// light the rim of a shape: edge pixels facing up/left get lit, facing down/right get dark (only pixels in 'only')
function rim(g, lit, dark, only) {
  const e = (x, y) => g.get(x, y) === '.', out = [];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const c = g.get(x, y); if (c === '.' || (only && !only.includes(c))) continue;
    const ul = e(x - 1, y) || e(x, y - 1) || e(x - 1, y - 1), dr = e(x + 1, y) || e(x, y + 1) || e(x + 1, y + 1);
    if (ul || dr) out.push([x, y, (e(x - 1, y) || e(x, y - 1)) && !(e(x + 1, y) || e(x, y + 1)) ? lit : (e(x + 1, y) || e(x, y + 1)) && !(e(x - 1, y) || e(x, y - 1)) ? dark : ul ? lit : dark]);
  }
  for (const [x, y, c] of out) g.set(x, y, c);
  return g;
}
export default function ({ Grid, def }) {
  const R = '...AAAAAAAAAAAAAAAAAA...';
  // ================= HELM (metal full helm): comb ridge, dark brow band, T-visor, breathing holes, riveted rim
  def('helm', paint([
    '', '..........AAAA..........', '........AAAAAAAA........', '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....',
    '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', R, R, R, R, R, R, R, R, R, R, R,
    '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '...AAAAAAAAAAAAAAAAAA...',
  ], { A: '12345' }, [
    '', '...........13', '...........13', '...........13', '...........13', '...........13', '...........13', '...........13', '...........13',
    '...5414444412444444145', '....kkkkkk.24.kkkkkk', '.....kkkkk.24.kkkkk', '...........24', '...........24',
    '......k.k..24..k.k', '.....k.k...24...k.k', '......k.k......k.k', '', '..44444444444444444444', '...1....1....1....1',
  ]), '#b87a3d');

  // ================= SHIELD (metal heater): bright rim, shaded face, an ember-flame blazon, two rivets
  {
    const g = paint([
      '', '', '....AAAAAAAAAAAAAAAA....', R, R, R, R, R, R, R, R, R, R, '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
      '.....AAAAAAAAAAAAAA.....', '......AAAAAAAAAAAA......', '.......AAAAAAAAAA.......', '........AAAAAAAA........',
      '.........AAAAAA.........', '..........AAAA..........', '...........AA...........',
    ], { A: '2334' }, [], .5, .5);
    rim(g, '1', '5');
    // inner bevel line just inside the rim
    const pts = []; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const c = g.get(x, y); if (c === '.' || c === '1' || c === '5') continue; const nb = [[1, 0], [0, 1], [1, 1]].some(([a, b]) => g.get(x + a, y + b) === '5'); if (nb) pts.push([x, y]); }
    pts.forEach(([x, y]) => g.set(x, y, '2'));
    [
      [12, 5, 'Z'], [11, 6, 'Z'], [12, 6, 'Z'], [10, 7, 'Z'], [11, 7, 'z'], [12, 7, 'Z'], [14, 7, 'Z'],
      [9, 8, 'Z'], [10, 8, 'z'], [11, 8, 'z'], [12, 8, 'Z'], [13, 8, 'Z'], [14, 8, 'Z'],
      [9, 9, 'Z'], [10, 9, 'z'], [11, 9, 'z'], [12, 9, 'z'], [13, 9, 'Z'], [14, 9, 'X'],
      [9, 10, 'X'], [10, 10, 'Z'], [11, 10, 'z'], [12, 10, 'z'], [13, 10, 'Z'], [14, 10, 'X'],
      [10, 11, 'X'], [11, 11, 'Z'], [12, 11, 'Z'], [13, 11, 'X'], [11, 12, 'X'], [12, 12, 'X'],
      [5, 4, '1'], [18, 4, '1'], [11, 16, '1'],
    ].forEach(([x, y, c]) => g.set(x, y, c));
    def('shield', g, '#b87a3d');
  }

  // ================= WOODEN SHIELD: round, vertical planks with grain, iron band rim with rivets, iron boss
  {
    const g = new Grid(), cx = 11.5, cy = 11.5;
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
      if (r > 10.4) continue;
      if (r > 9.1) { g.set(x, y, dx + dy < -4 ? 'i' : dx + dy > 4 ? 'j' : 'I'); continue; }
      const p = Math.floor((x - 1.5) / 4), px = (x - 1.5) - p * 4; // planks 4 wide
      let c = px < 1 ? '2' : px < 3 ? '3' : '4';
      if (px >= 3.0) c = '5';
      if (dx + dy > 9) c = c === '2' ? '3' : c === '3' ? '4' : '5';
      g.set(x, y, c);
    }
    // grain flecks
    [[4, 7], [8, 15], [12, 5], [16, 13], [20, 9], [5, 16]].forEach(([x, y]) => { if (g.get(x, y) === '3') g.set(x, y, '4'); if (g.get(x, y + 1) === '3') g.set(x, y + 1, '4'); });
    // boss
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); if (r <= 3.2) g.set(x, y, r < 1.6 && dx + dy < 0 ? 's' : dx + dy < -1 ? 'i' : dx + dy < 2 ? 'I' : 'j'); }
    // rim rivets
    [[11, 2], [3, 8], [20, 8], [5, 18], [18, 18], [12, 21]].forEach(([x, y]) => g.set(x, y, 's'));
    def('wooden_shield', g, '#8a5a2b');
  }

  // ================= PLATEBODY: rounded pauldrons with lames, raised chest ridge, belt with an ember buckle, faulds
  def('body', paint([
    '', '', '.....AAAAA....AAAAA.....', '...AAAAAAAA..AAAAAAAA...', '..AAAAAAAAA..AAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..',
    '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..',
    '..AAA.AAAAAAAAAAAA.AAA..', '..AAA.AAAAAAAAAAAA.AAA..', '...A..AAAAAAAAAAAA..A...', '......AAAAAAAAAAAA......',
    '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......', '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....',
    '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
  ], { A: '12345' }, [
    '', '', '', '....11.........11', '...1.....5..5....1', '.....5.....12.....5', '.....5.....12.....5', '..444.5....12....5.444',
    '.....5.....24.....5', '..444.5....24....5.444', '...........24', '...........24', '...........24', '...........24', '...........24',
    '...........24', '......5555ee555555', '', '.....44444444444444', '', '....5555555555555555',
  ]), '#b87a3d');

  // ================= PLATELEGS: leather belt with a brass buckle, tassets, knee cops, flared greaves
  def('legs', paint([
    '', '', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', R, R, R, R,
    '...AAAAAAAA..AAAAAAAA...', '...AAAAAAA....AAAAAAA...', '...AAAAAAA....AAAAAAA...', '...AAAAAAA....AAAAAAA...',
    '...AAAAAAA....AAAAAAA...', '...AAAAAAA....AAAAAAA...', '...AAAAAAA....AAAAAAA...', '....AAAAAA....AAAAAA....',
    '....AAAAAA....AAAAAA....', '....AAAAAA....AAAAAA....', '....AAAAAA....AAAAAA....', '...AAAAAAA....AAAAAAA...', '...AAAAAAA....AAAAAAA...',
  ], { A: '12345' }, [
    '', '', '....llllllllyollllll', '....LLLLLLLLoOLLLLLL', '', '', '...44444444444444444', '', '...5555555555555555',
    '', '', '', '....12.........12', '...123.........123', '....34.........34', '...5555555....5555555', '', '', '', '...4444444....4444444',
  ]), '#b87a3d');

  // ================= SLAYER HELMET: dark skull-faced helm, two bone horns, a slit visor with glowing eyes, fanged grill
  def('slayer_helm', paint([
    '', '...........AA...........', '..........AAAA..........', '........AAAAAAAA........', '.......AAAAAAAAAA.......',
    '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....', '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '.....AAAAAAAAAAAAAA.....', '......AAAAAAAAAAAA......',
    '.......AAAAAAAAAA.......', '........AAAAAAAA........', '.........AAAAAA.........',
  ], { A: '12345' }, [
    '', '...........13', '...........13', '...........13', '.x.........13.........x', '.q.........13.........q', '.qQ........13........Qq',
    '..qQ.......13.......Qq', '..qQ.......24.......Qq', '...Qkkkkkkk24kkkkkkkQ', '....kEekkkk24kkkkeEk', '....kkezekk24kkezekk', '.....kkkkkk24kkkkkk',
    '...........24', '.......k.k.24.k.k', '.......k.k.24.k.k', '.......q.q....q.q', '', '..........5555',
  ]), '#3a3a44');

  // ================= LEATHER COWL: a hood with a shadowed face opening, a centre seam, a mantle and a tied lace
  def('leather_cowl', paint([
    '', '', '.........AAAAAA.........', '.......AAAAAAAAAA.......', '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....',
    '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '...AAAAAAAAAAAAAAAAAA...', '..AAAAAAAAAAAAAAAAAAAA..',
    '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '..AAAAAAAAAAAAAAAAAAAA..',
  ], { A: '12345' }, [
    '', '', '...........5', '..........q5', '...........5q', '..........q5', '...........5q', '.........555555',
    '........5kkkkkk5', '.......5kkkkkkkk5', '.......5kkkkkkkk5', '.......5kkkkkkkk5', '.......5kkkkkkkk5', '.......5kkkkkkkk5',
    '........5kkkkkk5', '.........444444', '...........tt', '..44444444tTTt44444444', '..q..q..q...T..q..q..q', '',
  ]), '#a8703c');

  // ================= FOX-FUR HAT: round fox-fur crown with two little ears, a cream fur brim and a fox tail with a white tip
  def('fur_hat', paint([
    '', '.....AA........AA.......', '.....AAA......AAA.......', '.....AAAAAAAAAAAA.......', '....AAAAAAAAAAAAAA......',
    '...AAAAAAAAAAAAAAAA.....', '...AAAAAAAAAAAAAAAA.....', '...AAAAAAAAAAAAAAAA.....', '...AAAAAAAAAAAAAAAA.....',
    '...AAAAAAAAAAAAAAAA.....', '...AAAAAAAAAAAAAAAA.....', '..BBBBBBBBBBBBBBBBBB....', '.BBBBBBBBBBBBBBBBBBBB...',
    '.BBBBBBBBBBBBBBBBBBBBC..', '.BBBBBBBBBBBBBBBBBBBBCC.', '..BBBBBBBBBBBBBBBBBBCCC.', '..................CCCCC.',
    '................CCCCCC..', '.............CCCCCCCC...', '...........CCCCCCCC.....', '...........CCCC.........',
  ], { A: '12345', B: 'xqqQ', C: '2345' }, [
    '', '......5........5', '......k5......5k', '', '', '.......4...4...4', '......4...4...4', '', '.....4...4...4...4', '....4...4...4...4',
    '', '', '...Q...Q...Q...Q', '..Q...Q...Q...Q', '', '', '', '', '', '...........xxx', '...........xqQ',
  ]), '#c8602a');
}
