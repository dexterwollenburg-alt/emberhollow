# Emberhollow: new 24×24 item icons (brief for each helper)

Emberhollow is a phone skilling game (cosy medieval island, warm and a bit whimsical). Its UI is being restyled as **"Ember iron"**: blackened forge iron, rivets, things glowing like hot coals. Item icons sit in small dark square slots, shown about 32–40 px on a phone.

The user wants **every icon redrawn with new shapes and designs**: not the old icons tidied up. They also want **a different icon for each different thing**. Later they will look at a sheet of all of them and say what to change, so make every icon a real, considered drawing.

## The format (read `base.js` first)
- An icon is 24 strings of 24 characters, one character per pixel. The colour codes are listed at the top of `base.js`.
- `1`–`5` is the item's own colour ramp, from brightest to deepest.
- `6`–`9` is an optional second colour.
- The other letters are fixed colours shared by every icon: wood, gold, steel, leather, flame, paper and so on.
- **Do not draw an outline.** The renderer adds a 1-pixel dark outline and a drop shadow, so leave at least 1 empty pixel all round. Use about 20–22 px for the object.
- Light comes from the top-left.

## Where to write
- Write your file `partN.js`, with N given in your task, in `F:\Emberhollow\mock\icons\`. Only write that file and your own scratch scripts, and give the scripts your own names (`sN_*.mjs`).
- Your file contains:
```js
ICON24_ADD({
  key: { col: '#hex', col2: '#hex' /* optional */, map: [ ...24 strings... ] },
  ...
});
Object.assign(ICON24_FOR, { item_id: 'key', other_id: ['key', '#col', '#col2'], ... });
```
- **Keys.** Where several items are only colour tiers of the same object, name the shared drawing after the old icon kind (`sword`, `log`, `bar`). An item that needs its own drawing gets a key equal to **its item id**. Tab and skill icons use `ui_...` keys.
- **Every item** in your group must end up with a drawing:
  - The default is the key equal to its old icon kind, in its own colour.
  - Otherwise, map it in `ICON24_FOR`.
  - Never define a key that belongs to another group's items.
- **Items.** `items.json` holds every item: `[id, name, [old icon kind, colour, colour2]]`. The old drawings are the `ICON` table in `F:\Emberhollow\js\art.js` (lines ~277–458). Read them only to learn what an item is. **Do not copy their shapes.**

## What "different thing" means
- **May share one drawing in different colours:** pure material or wood tiers of one object. Bronze/iron/steel/moonsilver sword, oak/willow/maple/yew logs and metal bars are examples.
- **Needs its own drawing:** everything else that is genuinely different, even if it shared an icon before. Examples:
  - Sand, soda ash, tallow, beeswax and sea salt were all an "ore" heap.
  - Barley, hops, flax, reeds and seaweed were all a "herb".
  - A chair and a nightstand were both a "plank".
  - The salvage kinds, and each different relic.
  - Raw and cooked food (cooked shows browning or grill marks, and may be a different shape, like a fillet). Burnt food.
- **Use judgement for big families.** A seed family can share a few shapes in different colours, such as a seed, a spore cluster or a pip. Potions can use a few bottle shapes with the liquid colour. Each rune needs its own symbol.

## Style, so the whole set feels like one family
- **Bold, readable silhouettes** that someone recognises at 32 px. One clear object (or a small neat cluster) filling the cell. Slight diagonal placement for long things: tools and weapons point up-right.
- **Shading:** 3–5 tones per material, lit top-left. Pick out a few characterful details, such as stitching on leather, rivets, wood grain, a wax seal, a chip on a blade, a stalk and leaf, a cork, a tied string. Avoid single-pixel noise and dithering.
- **A warm, hand-made feel**, with a small touch of Emberhollow where it fits: an ember stamp on coins, a little flame motif on ember things.
- **Not generic clip-art.** Give each one a twist that makes it this game's, while staying instantly recognisable.
- **Use the fixed colours** for shared materials, so all wood, gold and steel matches across the set. Use the `1`–`5` ramp for the item's own colour, so tier variants recolour correctly. For a tiered metal item, draw the metal parts in `1`–`5`, and the handle in wood `h`/`w`/`W` or leather.

## Tools
- `grid.mjs` is a helper to draw maps with code: `ellipse`, `ball` (shaded sphere), `rect`, `line`, `poly`, `set`, then `out(key)`.
  - Drawing with code and then hand-fixing pixels works well.
  - You can also write the strings by hand.
- `node render.cjs partN.js partN.png` checks every map: 24×24, known characters only. It prints any errors. It renders every item in your group at 4× in its real colours and prints which cell is which.
  - **Look at the PNG with the Read tool and keep improving icons until each one reads clearly and looks good.**
  - Run it from `F:\Emberhollow\mock\icons`.
- Don't touch any game file, `base.js`, `grid.mjs`, `render.cjs`, `sheet.html` or other parts.

## When done
Report:
1. The keys you made.
2. Which items got their own drawing.
3. Any item you were unsure about.
4. That `render.cjs` shows no errors.
