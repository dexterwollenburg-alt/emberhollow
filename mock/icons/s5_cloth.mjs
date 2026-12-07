import { paint } from './s5_lib.mjs';
export default function ({ Grid, def }) {
  // ================= LEATHER BODY: short-sleeved jerkin, laced V-neck, shoulder seams, belt, stitched hem
  def('leather_body', paint([
    '', '', '', '......AAAAA..AAAAA......', '....AAAAAAA..AAAAAAA....', '...AAAAAAAA..AAAAAAAA...', '..AAAAAAAAA..AAAAAAAAA..',
    '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAA.AAAAAAAAAAAA.AAAA.', '..AAA.AAAAAAAAAAAA.AAA..',
    '......AAAAAAAAAAAA......', '......AAAAAAAAAAAA......', '......AAAAAAAAAAAA......', '......AAAAAAAAAAAA......',
    '......AAAAAAAAAAAA......', '......AAAAAAAAAAAA......', '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....',
    '.....AAAAAAAAAAAAAA.....', '.....AAAAAAAAAAAAAA.....',
  ], { A: '12345' }, [
    '', '', '', '', '...........tT', '..........5..5', '...........tT', '.....4.....TT.....4', '.....4............4',
    '.1555.........  ...5551', '..555..............555', '', '..........5', '...........4', '', '......LLLLLyoLLLLL', '', '', '', '......Q.Q.Q.Q.Q.Q.Q',
  ]), '#a8703c');

  // ================= APPRENTICE ROBE: floor-length robe with a hood behind, bell sleeves, gold trim and a stitched star
  def('mage_robe', paint([
    '', '.........AAAAAA.........', '........AAAAAAAA........', '.......AAAAAAAAAA.......', '.....AAAAAAAAAAAAAA.....',
    '....AAAAAAAAAAAAAAAA....', '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...', '..AAAAAAAAAAAAAAAAAAAA..',
    '..AAAAAAAAAAAAAAAAAAAA..', '.AAAAA.AAAAAAAAAA.AAAAA.', '.AAAAA.AAAAAAAAAA.AAAAA.', '.AAAA..AAAAAAAAAA..AAAA.',
    '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......', '......AAAAAAAAAAAA......',
    '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....', '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
  ], { A: '12345' }, [
    '', '', '.........555555', '.........55kk55', '..........5kk5', '..........y55o', '...........yo', '.......y...yo', '......yYy..yo',
    '.......y...yo', '...........yo', '...........yo', '.yooo......yo......ooo', '...........yo', '...........yo', '...........yo', '...........yo',
    '...........yo', '...........yo', '...........yo', '....yyyyyyyyyyyyyyyy', '....oooooooooooooooo',
  ]), '#3e3e9a');

  // ================= LINEN ROBE: plain knee-length tunic robe, long sleeves with rolled cuffs, rope belt with a knot, a patch
  def('linen_robe', paint([
    '', '', '........AAA..AAA........', '......AAAAA..AAAAA......', '....AAAAAAA..AAAAAAA....', '...AAAAAAAAAAAAAAAAAA...',
    '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '.AAAA.AAAAAAAAAAAA.AAAA.', '.AAAA.AAAAAAAAAAAA.AAAA.',
    '.AAA..AAAAAAAAAAAA..AAA.', '.AAA..AAAAAAAAAAAA..AAA.', '.BBB..AAAAAAAAAAAA..BBB.', '......AAAAAAAAAAAA......',
    '......AAAAAAAAAAAA......', '.....AAAAAAAAAAAAAA.....', '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....',
    '....AAAAAAAAAAAAAAAA....', '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...',
  ], { A: '12345', B: '1234' }, [
    '', '', '', '..........4..4', '..........4..4', '...........44', '', '', '', '', '', '', '', '......tTtTtTtTtTtT',
    '.........tT', '.........t.T', '.........T..t', '...........T......', '..............4QQ4', '..............Q44Q', '..............4QQ4', '',
  ]), '#e0d8c0');

  // ================= BADGER-FUR VEST: sleeveless open vest, black-and-white badger stripes down the fronts, toggles, fur hem
  def('badger_vest', paint([
    '', '', '......AAA......AAA......', '.....AAAAA....AAAAA.....', '....AAAAAA....AAAAAA....', '....AAAAAAA..AAAAAAA....',
    '.....AAAAAA..AAAAAA.....', '......AAAAA..AAAAA......', '......AAAAA..AAAAA......', '......AAAAA..AAAAA......',
    '.....AAAAAA..AAAAAA.....', '.....AAAAAA..AAAAAA.....', '.....AAAAAA..AAAAAA.....', '....AAAAAAA..AAAAAAA....',
    '....AAAAAAA..AAAAAAA....', '....AAAAAAA..AAAAAAA....', '....AAAAAAA..AAAAAAA....', '....AAAAAAA..AAAAAAA....',
    '....AAAAAA....AAAAAA....', '....AAAAA......AAAAA....',
  ], { A: '12345' }, [
    '', '', '......xqk......kqx', '.....xxqk......kqxx', '......xxk.......kxx', '........xk..kx', '.........k..k', '........kx..xk',
    '........kx..xk', '........kx..xk', '........kxhhxk', '........kx..xk', '........kx..xk', '........kx..xk', '........kxhhxk', '........kx..xk',
    '........kx..xk', '........kx..xk', '....q.x.qx....xq.x.q', '....xq.xq......qx.qx',
  ]), '#6a6a6a');

  // ================= LEATHER CHAPS: belt with a buckle, laced fly, fringed outer seams, stitching
  def('leather_chaps', paint([
    '', '', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....', '...AAAAAAAAAAAAAAAAAA...',
    '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAA..AAAAAAAA...', '...AAAAAAA....AAAAAAA...', '..AAAAAAAA....AAAAAAAA..',
    '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..',
    '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..',
    '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..', '..AAAAAAAA....AAAAAAAA..',
  ], { A: '12345' }, [
    '', '', '....LLLLLLLyyLLLLLLL', '....LLLLLLLyOLLLLLLL', '...........tT', '...........Tt', '', '',
    '', '.._....1.........1..._', '', '.._....1.........1..._', '', '.._....1.........1..._', '', '.._....1.........1..._', '',
    '.._....1.........1..._', '', '.._..............._', '..5555555....5555555',
  ]), '#a8703c');

  // ================= APPRENTICE SKIRT: flared skirt with a gold sash and knot, soft folds, a gold-trimmed scalloped hem
  def('mage_skirt', paint([
    '', '', '.......AAAAAAAAAA.......', '.......AAAAAAAAAA.......', '......AAAAAAAAAAAA......', '......AAAAAAAAAAAA......',
    '.....AAAAAAAAAAAAAA.....', '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....', '....AAAAAAAAAAAAAAAA....',
    '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...', '...AAAAAAAAAAAAAAAAAA...',
    '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..', '..AAAAAAAAAAAAAAAAAAAA..',
    '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.',
  ], { A: '12345' }, [
    '', '', '.......yyyyyyyyyy', '.......ooooooooYo', '...............yO', '..............o.O', '..............O..o', '.........4..2...O',
    '.........4...2', '........4....2..4', '........4....2..4', '........4.....2..4', '.......4......2..4', '.......4......2...4', '.......4......2...4',
    '......4........2..4', '......4........2...4', '......4........2...4', '.yyyyyyyyyyyyyyyyyyyyyy', '.oooooooooooooooooooooo', '._.._.._.._.._.._.._.._',
  ]), '#34347e');

  // ================= LEATHER GLOVES: one gauntlet glove, fingers up, thumb out, wrist strap with buckle, flared stitched cuff
  def('gloves', paint([
    '', '', '............AA..........', '............AAAA........', '..........AAAAAA........', '..........AAAAAAAA......',
    '..........AAAAAAAA......', '..........AAAAAAAA......', '......AA..AAAAAAAA......', '......AAA.AAAAAAAA......',
    '.......AAAAAAAAAAA......', '........AAAAAAAAAA......', '.........AAAAAAAAA......', '.........AAAAAAAAA......',
    '.........AAAAAAAAA......', '........BBBBBBBBBBB.....', '........BBBBBBBBBBBB....', '.......BBBBBBBBBBBBB....',
    '.......BBBBBBBBBBBBBB...', '......BBBBBBBBBBBBBBB...', '......BBBBBBBBBBBBBBB...',
  ], { A: '12345', B: '2345' }, [
    '', '', '', '.............4.4', '...........4.4.4', '...........4.4.4.4', '...........4.4.4.4', '...........4.4.4.4', '', '',
    '..........q.q.q', '', '', '.........LLLLLLoLL', '', '........555555555', '', '.........q.q.q.q.q', '', '', '',
  ]), '#a8703c');

  // ================= WOOL GLOVES: a pair of knitted mittens, the back one darker, ribbed cuffs and a red knit stripe
  def('wool_gloves', paint([
    '', '', '', '....CCCC................', '...CCCCCC...............', '...CCCCCCC..............', '...CCCCCCC....AAAA......',
    '...CCCCCCC...AAAAAA.....', '.CCCCCCCCC...AAAAAAA....', '.CCCCCCCCC...AAAAAAA....', '..CCCCCCCC...AAAAAAA....',
    '...CCCCCCC...AAAAAAAAA..', '...CCCCCCC...AAAAAAAAA..', '...CCCCCCC...AAAAAAAA...', '..DDDDDDDDD..AAAAAAA....',
    '..DDDDDDDDD..AAAAAAA....', '..DDDDDDDDD.BBBBBBBBB...', '..DDDDDDDDD.BBBBBBBBB...', '............BBBBBBBBB...', '............BBBBBBBBB...',
  ], { A: '12345', B: '1234', C: '2345', D: '345' }, [
    '', '', '', '', '', '', '', '', '..5', '...5', '...rrrrrrr', '...RRRRRRR', '.............rrrrrrrr', '.............RRRRRRR',
    '..3.4.3.4.3', '..3.4.3.4.3', '..3.4.3.4.3.2.4.2.4.2', '..3.4.3.4.3.2.4.2.4.2', '............2.4.2.4.2', '............2.4.2.4.2',
  ]), '#e8e0d0');

  // ================= LEATHER BOOTS: side view, folded cuff, laces up the front, toe cap seam, dark sole and heel
  def('boots', paint([
    '', '', '......AAAAAAAA..........', '......AAAAAAAA..........', '......AAAAAAAA..........', '.......AAAAAA...........',
    '.......AAAAAA...........', '.......AAAAAA...........', '.......AAAAAA...........', '.......AAAAAA...........',
    '.......AAAAAA...........', '.......AAAAAA...........', '.......AAAAAA...........', '.......AAAAAAA..........',
    '.......AAAAAAAAA........', '.......AAAAAAAAAAA......', '......AAAAAAAAAAAAAA....', '......AAAAAAAAAAAAAAA...',
    '......AAAAAAAAAAAAAAA...', '......WWWWWWWWWWWWWWW...', '......WWW...............',
  ], { A: '12345' }, [
    '', '', '......11222223', '......12222234', '......44444444', '.......5555555', '...........tT', '..........T', '...........tT', '..........T',
    '...........tT', '..........T', '...........tT', '', '..............4', '................4', '.................4',
    '', '.......q.q.q.q.q.q.q', '', '',
  ]), '#a8703c');
}
