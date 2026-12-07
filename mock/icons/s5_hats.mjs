import { paint } from './s5_lib.mjs';
const blank = () => Array.from({ length: 24 }, () => Array(24).fill('.'));
const rowsOf = a => a.map(r => r.join(''));
export default function ({ def }) {
  // ================= APPRENTICE HAT: wide brim, a cone whose tip flops over to the right with a gold tassel, gold band, stitched star
  def('mage_hat', paint([
    '', '', '...............AAAA.....', '.............AAAAAAA....', '............AAA....AA...', '...........AAAA.....A....',
    '...........AAAA.........', '..........AAAAA.........', '..........AAAAAA........', '.........AAAAAAA........',
    '.........AAAAAAAA.......', '........AAAAAAAAA.......', '........AAAAAAAAAA......', '.......AAAAAAAAAAA......',
    '.......AAAAAAAAAAAA.....', '......AAAAAAAAAAAAA.....', '...BBBBBBBBBBBBBBBBBBB..', '.BBBBBBBBBBBBBBBBBBBBBB.',
    '.BBBBBBBBBBBBBBBBBBBBBB.', '..BBBBBBBBBBBBBBBBBBBB..', '....BBBBBBBBBBBBBBBB....',
  ], { A: '12345', B: '2345' }, [
    '', '', '', '', '', '....................Y', '....................y', '', '', '...........y', '..........yYy', '...........y', '', '',
    '.......yyyyyyyyyyyy', '......ooooooOooooooo', '......5555555555555', '', '', '', '',
  ]), '#3e3e9a');

  // ================= NAVIGATOR'S HAT: a tricorn, gold braid along the turned-up brim, a gold compass-star cockade
  def('navigator_hat', paint([
    '', '', '', '', '', '.........CCCCCC.........', '........CCCCCCCC........', '.......CCCCCCCCCC.......',
    '..A....CCCCCCCCCC....A..', '..AA...CCCCCCCCCC...AA..', '..AAA..CCCCCCCCCC..AAA..', '..AAAA.CCCCCCCCCC.AAAA..',
    '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '...AAAAAAAAAAAAAAAAAA...', '....AAAAAAAAAAAAAAAA....',
    '.....AAAAAAAAAAAAAA.....', '.......AAAAAAAAAA.......', '.........AAAAAA.........', '...........AA...........',
  ], { A: '12345', C: '345' }, [
    '', '', '', '', '', '', '', '', '..y..................y', '...y................y', '....y..............y', '.....y............y',
    '......yyyyyyyyyyyy', '...........Y', '..........yYy', '...........y', '', '.......o..........o', '.........o......o', '...........oo',
  ], .55, .5), '#2a3a5a');

  // ================= EXPLORER'S HAT: wide-brimmed hat with a pinched crown, leather band and a red feather
  def('explorer_hat', paint([
    '', '', '', '', '.........AAAAAA.........', '........AAAAAAAA........', '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......',
    '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......',
    '.......AAAAAAAAAA.......', '..BBBBBBBBBBBBBBBBBBBB..', '.BBBBBBBBBBBBBBBBBBBBBB.', '.BBBBBBBBBBBBBBBBBBBBBB.',
    '..BBBBBBBBBBBBBBBBBBBB..', '....BBBBBBBBBBBBBBBB....',
  ], { A: '12345', B: '1234' }, [
    '', '', '', '...................r', '..........45.....rrR', '..........45....rrR', '...........4...rrR', '...........4..rrR',
    '..............rR', '.............rR', '', '.......llllllllll', '.......LLLLLLLoL', '', '', '', '...44444444444444444', '',
  ]), '#a8834a');

  // ================= WOOL CAP: knitted beanie with a pompom, a cream stripe and a ribbed turned-up cuff
  def('wool_cap', paint([
    '', '..........PPPP..........', '.........PPPPPP.........', '.........PPPPPP.........', '..........PPPP..........',
    '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....', '...AAAAAAAAAAAAAAAAAA...',
    '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...',
    '...AAAAAAAAAAAAAAAAAA...', '..BBBBBBBBBBBBBBBBBBBB..', '..BBBBBBBBBBBBBBBBBBBB..', '..BBBBBBBBBBBBBBBBBBBB..',
    '..BBBBBBBBBBBBBBBBBBBB..', '..BBBBBBBBBBBBBBBBBBBB..', '...BBBBBBBBBBBBBBBBBB...',
  ], { A: '12345', B: '2345', P: 'xxqQ' }, [
    '', '', '', '', '', '', '', '', '', '...xxxxxxxxxxxxxxxxxx', '...qqqqqqqqqqqqqqqqqq', '', '', '..................',
    '..5555555555555555555', '...4.4.4.4.4.4.4.4.4', '...4.4.4.4.4.4.4.4.4', '...4.4.4.4.4.4.4.4.4', '...4.4.4.4.4.4.4.4.4', '...4.4.4.4.4.4.4.4.4',
  ]), '#a84a3a');

  // ================= STARGAZER'S HAT: a tall straight cone strewn with stars and a crescent moon, a star at the tip, a gold-edged cuff
  {
    const b = blank();
    for (let y = 1; y <= 17; y++) { const hw = .6 + (y - 1) * .37; for (let x = 0; x < 24; x++) if (Math.abs(x - 11.5) <= hw) b[y][x] = 'A'; }
    for (let y = 17; y <= 20; y++) for (let x = 4; x <= 19; x++) b[y][x] = 'C';
    const g = paint(rowsOf(b), { A: '23445', C: '2345' }, [], .7, .3);
    [[11, 1, 'Y'], [12, 1, 'y'],
      [12, 6, 'y'], [13, 6, 'Y'], [11, 7, 'Y'], [11, 8, 'y'], [12, 9, 'y'], [13, 9, 'y'],
      [9, 11, 'Y'], [8, 11, 'y'], [10, 11, 'y'], [9, 10, 'y'], [9, 12, 'y'],
      [14, 13, 'Y'], [11, 4, 'y'], [15, 10, 'y'], [8, 15, 'y'], [12, 15, 'Y'], [16, 16, 'y'], [13, 12, 'y'],
    ].forEach(([x, y, c]) => g.set(x, y, c));
    for (let x = 4; x <= 19; x++) { g.set(x, 17, 'y'); g.set(x, 20, 'o'); }
    [[7, 18], [11, 19], [15, 18]].forEach(([x, y]) => g.set(x, y, 'Y'));
    def('stargazer_hat', g, '#3a4a8a');
  }

  // ================= WOOL SCARF: a knitted scarf looped round, two tails with cream stripes and fringed ends
  {
    const b = blank();
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const e1 = ((x - 11.5) / 9.4) ** 2 + ((y - 6) / 4.6) ** 2, e2 = ((x - 11.5) / 5.6) ** 2 + ((y - 6.4) / 1.8) ** 2;
      if (e1 <= 1 && e2 > 1) b[y][x] = 'A';
      const l0 = 7.6 - (y - 9) * .45; if (y >= 9 && y <= 19 && x >= l0 && x < l0 + 4.6) b[y][x] = 'C';
      const r0 = 11.4 + (y - 9) * .3; if (y >= 9 && y <= 18 && x >= r0 && x < r0 + 4.6) b[y][x] = 'A';
      if (((x - 11.8) / 2.6) ** 2 + ((y - 9.6) / 1.9) ** 2 <= 1) b[y][x] = 'A';
    }
    const g = paint(rowsOf(b), { A: '12345', C: '2345' });
    for (let x = 0; x < 24; x++) for (const y of [13, 14, 17]) { const c = g.get(x, y); if ('12345'.includes(c) && c !== '.') g.set(x, y, y === 14 ? 'q' : 'x'); }
    for (let x = 0; x < 24; x++) { // fringe below each tail end
      if (g.get(x, 19) !== '.' && x % 2 === 0) { g.set(x, 20, '4'); g.set(x, 21, '5'); }
      if (g.get(x, 18) !== '.' && g.get(x, 19) === '.' && x % 2 === 1) { g.set(x, 19, '3'); g.set(x, 20, '4'); }
    }
    def('scarf', g, '#3a6a9a');
  }
}
