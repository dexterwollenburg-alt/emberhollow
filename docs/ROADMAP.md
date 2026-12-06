# Emberhollow: the build roadmap

How the plans in [PROGRESSION.md](PROGRESSION.md) and [WORLD.md](WORLD.md) get built: in small steps, one at a time,
each one finished, tested and published before the next starts. The order puts the things others depend on first.

## How every step is done
1. **One thing per build.** Never mix two systems in one update, so if something breaks, it's obvious what did it.
2. **Small and testable.** Each step below ends with something you can see working in the game. Big steps are split.
3. **Behind a switch while it's half-built.** New systems that replace old ones (combat) sit behind a setting until
   they're complete; the old way keeps working until the new one is proven.
4. **Data in tables, not code.** Ores, fish, monsters, wind-up attacks, prompts and places go in tables (like TREES and
   ROCKS now), so adding the 30th one is a line, not new code.
5. **Test in the preview every step:** load the game, use the thing, check the console for errors, try it on a phone-sized screen.
   Then restore the test save and publish.
6. **Keep the docs true:** tick the step off here, and update PROGRESSION/WORLD if a plan changes.

---

## Stage A: how the game plays

### A1. The turning camera ✅ (build 62)
- A1.1 Camera angle as a setting: Q/E (and on-screen buttons) turn it, saved with your game. Everything else unchanged.
- A1.2 Everything that assumed one view follows the angle: the building cutaway (front walls by camera direction),
  joystick and arrow-key steering, clicking on tiles, the minimap.
- A1.3 Phone: one-finger drag on open ground turns, pinch zooms; a compass button snaps back to north.
- A1.4 Computer: right-drag turns, wheel zooms (already).

### A2. Action combat (behind a "new combat" switch until done)
- A2.1 **Free movement in fights:** you and monsters move smoothly (not tile to tile) while fighting; the world stays tile-based for everything else.
- A2.2 **Attack button:** swing at the nearest enemy in reach, at your weapon's speed, using today's hit and damage maths.
- A2.3 **Monsters chase and swing** in real time, with the same maths.
- A2.4 **One wind-up attack + dodge:** a slam with a circle on the ground, and the dodge roll. Tested on one monster.
- A2.5 **All wind-up shapes** (swipe arc, charge line, shot) as a table; every monster given its moves.
- A2.6 **Weapon kinds and two abilities each** (fixed for now; skill trees come in Stage F).
- A2.7 **Ranged and magic** in real time (bows shoot where you face, staffs cast).
- A2.8 **Quick-eat, protection prayers at half, Agility shortening the dodge.**
- A2.9 **Auto-fight:** targets, swings, abilities, eats, and dodges by itself.
- A2.10 Retune every monster and teach it at the Practice Yard. (Changed in build 84: the old combat stays, as the 'idle' way to fight from above.)
- A2.11 **Three views (build 84):** from above (iso, classic tick fights), over the shoulder and first person (both action fights). The View button under the walls button, T, or Menu, View. In the close views buildings stay whole (walls and roof, open rafters up to the peak inside; build 85), and the shoulder camera stops at walls. Drag to look round (left mouse or one finger), WASD/stick walk relative to the camera, wheel/pinch moves the shoulder camera in or out.

### A3. Skilling prompts
- A3.1 The prompt system and its Menu switch, with Woodcutting only.
- A3.2 Mining, Fishing, Cooking.
- A3.3 Smithing, Firemaking, Fletching, Crafting.
- A3.4 The rest, a few at a time.

---

## Stage B: Tutorial Island
- B0. ✅ (build 82) Both islands (old island and Southreach) are Tutorial Island: level 1 only, no xp. Higher content is stripped until the mainland exists.
- B0.3 Mainland shops: island shops keep selling planks, nails and other practice materials, but mainland shops must not sell what a skill makes (timber, nails, bars...). Change their stock when the mainland is built.
- B0.4 NPC dialogue trees (talkTree in game.js, UI.ask): Elder Maren has one (build 148). Give every NPC with more to say a tree of questions as they are touched.
- B0.2 Next big step: the mainland as its own map (Stage D1 loading system first), reached by ship from the east dock after every lesson; leaving keeps only the starter kit. Then put the higher content back there.
- B0.1 Next: first-person and over-the-shoulder cameras with action combat; isometric goes back to classic tick combat.
- B1. ✅ (build 131) Elder Maren's starter quest (walk, bank, equip, eat, styles, prayer, map), including the new combat and a prompt.
- B2. ✅ (build 132) Linked-skill lessons: Ore to armour, A song for supper, Living off the land.
- B3. ✅ (build 133) The island task board and the harbourmaster's sign-off.
- B4. ✅ (build 134) Adventurer's Handbook on the Menu tab; teacher markers on the maps.
- B5. ✅ (build 139) Toolmaker board, trading lesson, the safe practice cave, day and night tips.
- B6. ✅ (build 140) The graduation challenge and the Islander's sash.
- B7. ✅ (build 147) Construction by placing (Masonry and houses still to come): Builder Moss teaches you to make a crafting bench first; you put the bench down anywhere in the building yard, then make furniture at it (bench, chair, nightstand...) and place each piece wherever you like in the yard. Replaces the fixed marked squares (build 137).
  - The materials must come from the other skills, never just from a shop: logs and planks (Woodcutting, sawing), nails (Smithing), and later bricks and cut stone from Masonry. Masonry and Construction work together to build whole houses; Crafting then makes what goes inside them (rugs, curtains, pots, ornaments). See js/links.js for how skills feed each other.

## Stage C: fill the first two lands to about level 50
- C1. Missing gathering tiers: silver and gold, sprats/perch/crayfish/eel, hazel and mistbark.
- C2. Missing prayers to 55, gap recipes in Cooking/Herblore/Crafting, studded and boarhide.
- C3. The Southreach's new places: Fenwick, Brackwater, Quarrytown, Thornwatch, the Wolfwood.

## Stage D: the map system (needed before any new land)
- [x] D1. **Separate maps you load into:** done (build 145, js/places.js). Entrances (trapdoor, steps, cave mouth, rope; ships later) fade you into their own place, with its name, its own world map and minimap. First two: the Village Cellars under the inn (rats, a vat, mushrooms) and the Glowworm Grotto off the mine (copper, tin, mushrooms, a fishing pool). New places: a region in World.REGIONS, its build in world.js, its ways in WAYS.
  First one: the Village Cellars under Emberhollow.
- D2. Smugglers' Cave, the Larkford Sewers, the Hollow Crypts, Wolfden (underground areas for the first two lands).
- D3. Lands as their own maps, with a ship journey between them; the world map shows every land.
- D4. Travel networks (barge, glider, sled, skiff) as one shared system with a table of stops.

## Stage E: the new lands, one at a time
Each land is built in the same order: capital first (bank, services), then the gathering spots for its levels,
then towns and villages, then camps and points of interest, then its underground areas, then its bosses.
- E1. The Kingdom of Varrow (Sailing 30, cutter)
- E2. Cinderpeak
- E3. The Frostmere
- E4. Starfall Waste (plus the heat rule)
- E5. The Drowned Deep (plus the pressure rule)
- E6. The islands between

## Stage F: later
- F1. Weapon skill trees (one per weapon kind).
- F2. Mastery Cloaks at 99 (can slot in any time).
- F3. Guild perks, collection logs, more quests.

---

**Done so far:** builds 1–61 (14 + 27 skills, the Southreach, crafting links for every tool, busking crowds, paper-doll
equipment, loading meter). Tick steps off below as they land.

- [x] A1.1 · [x] A1.2 · [x] A1.3 · [x] A1.4 (build 62: turning camera, cutaway from every side, compass)
- [x] Build 63: house cutaway works like the Home Builder game: wall by wall, the pieces on the camera's side of you drop
  to a stub, the rest stay up, at any camera angle; a Cut / Up / Low button by the minimap (C on a keyboard).
- [x] A2.1 · [x] A2.2 · [x] A2.3 (build 65: js/combat.js, Menu → Combat: Action; monsters chase freely and path round trees, swing on a clock; hold the action button or F to swing) · [x] A2.4 (build 67: goblin brutes slam — a red circle fills on the ground; Roll button or Space to tumble clear, safe while rolling; moves are a table, MOVES in js/combat.js) · [x] A2.5 · [x] A2.6 · [x] A2.7 · [x] A2.8 · [x] A2.9 · [~] A2.10 (build 68: the whole action combat system, all in js/combat.js:
  wind-up moves as a table (MOVES: slam, quake, swipe, peck, lunge, charge, shot; MOB_MOVES gives every monster its moves; the
  goblin shaman fights from range); two abilities per weapon kind (ABILITIES: fists jab/shove, dagger flurry/lunge, sword
  cleave/parry, bow volley/pin, staff nova/blink); arrows and spells fly the way you aim and can miss; quick-eat (X); Ward of
  Iron halves every hit, big moves too; Agility shortens the roll's rest and dodging trains it; Auto-fight (V) picks targets,
  swings, uses abilities, eats under half health and rolls out of shapes; a sparring post and Sergeant Bram's fighting tips
  at the Practice Yard; action combat is now on for everyone. Still to do for A2.10: retune after play-testing, then remove
  the Classic switch once the new combat is approved)
- [x] Build 70: action combat no longer waits on the game tick. You swing as fast as you press (a combo of two quick
  hits and a heavy third, a press during a swing is remembered); bows and staffs shoot twice as often. Every monster
  fights in its own rotation of quick swings and big moves (rotation() in js/combat.js). Monsters have 4x health in
  action combat and each hit is worth a quarter of the xp (ACT_HP in js/game.js), so kills and levels take as long as
  before. Lock-on: attacking locks on, you keep facing the monster while you move, shots aim at it; Target button / Tab
  picks the next; on by default on touch screens, a Menu switch elsewhere.
