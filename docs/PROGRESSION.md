# Emberhollow: the road to 99

This is the long-term plan for what every skill unlocks from level 1 to 99, and where in the world each thing lives.
It uses the *pacing* of Old School RuneScape (a new tier roughly every 10 levels, dense early, rarer and bigger
after 60, a real capstone in the 90s, a cape at 99), but every item, creature and place is Emberhollow's own.

**Key:** ✅ = already in the game. Everything else is planned. Region codes are in the next section.

XP stays at Old School pace (same curve): level 50 = 101,333 xp, 70 = 737,627, 92 = 6,517,253 (half of 99), 99 = 13,034,431.

---

## 0. First: how the game plays (do this before the world grows)

Three changes to the feel of the game, made now while the world is still one island, so every place built later
is built for them. Action combat in the style of the phone action-RPGs (a joystick on the left, a big attack button on
the right with a few ability buttons round it, auto-aim at the nearest enemy), but kept plain and old-school:
small pixel hit numbers, no screen-filling effects.

### 0.1 A camera you can turn
- **Phone:** drag one finger on open ground to turn the camera round you; pinch to zoom in and out; a small compass
  button in the corner snaps back to north. The joystick zone and buttons are left alone.
- **Computer:** right-drag or Q/E to turn, the mouse wheel to zoom, the compass to reset.
- The tilt stays within a range (no looking straight down or up at the sky).
- **What has to change with it:** the building cutaway works out which walls are "in front" from the camera's
  direction instead of assuming one fixed view (towers still round only outside, every front part hidden); the joystick
  steers relative to the camera; the minimap turns with the camera (with the compass showing north); labels and hit numbers
  face the camera.

### 0.2 Action combat
- **Controls:** joystick to move. On the right: a big **Attack** button (tap to swing, hold to keep swinging), a **Dodge**
  button (a quick roll), two **ability** buttons that come from your weapon, and a **quick-eat** button for your best food.
  On a computer: WASD to move, Space or click to attack, Shift to dodge, 1–2 for abilities, F to eat.
- **Targeting:** attacks aim at the nearest enemy in front of you; tap an enemy to lock on to it.
- **What stays from the classic rules:** your Attack decides how often you hit, Strength your biggest hit, Defence how often
  you are missed; equipment bonuses; the combat styles (Accurate trains Attack, Aggressive trains Strength, Defensive trains Defence,
  plus the bow styles); Hitpoints rising as you deal damage; Prayer boosts; Slayer tasks; xp the same per damage dealt.
- **Weapons feel different:** daggers are quick with short reach, swords even, maces slow with a stun chance, battleaxes and
  two-handers slow with a wide swing, spears long; bows keep you at range and shoot where you face; staffs cast your chosen spell.
  Each weapon kind gives two abilities with cooldowns, e.g. sword: *sweep* (hits all around) and *lunge*; dagger: *flurry* and
  *backstep*; mace: *crush* (stun); bow: *volley* and *pinning shot*; staff: *blast* and *ward*.
- **Enemies telegraph what they do**, in plain pixel style: they wind up (a short pose and a flat shape on the ground showing
  where it lands), then strike. Kinds: a swipe (an arc in front), a charge (a line), a slam (a circle), a thrown or fired shot
  (dodge sideways), and for bosses a sequence of these. Step out of the shape or dodge through it to avoid the hit.
- **Dodge:** a short roll with a moment where nothing can hit you, then a cooldown (about 1.5 seconds). Agility shortens it a little:
  another skill link.
- **Prayer:** the protection prayers cut that kind of damage by half (no longer all of it), so dodging still matters.
- **Monsters** wander, notice you within a set range (aggressive ones attack, others only when hit), chase for a while and give up
  if you run. Bigger ones are slower to wind up but hit harder.
- **Auto-fight for idle play:** a switch on the Combat tab that fights fully by itself: picks targets, swings, uses abilities,
  **and dodges the wind-ups on its own**, trying its best not to get hit, so idle combat really is hands-off. It eats when low
  and stops if it runs out of food. (It dodges a little less perfectly than a skilled player, so playing actively still pays.)
- **Practice Yard and the tutorial** teach it: a dummy that wind-ups slowly so you learn to dodge.

### 0.2b Later: weapon skill trees
Not in the first combat pass; added once action combat is settled. Abilities stop being fixed per weapon and are
learnt from a **skill tree for each kind of weapon**: swords, daggers, maces, two-handers, spears, bows, crossbows, staffs,
shields. You earn points in a tree by fighting with that kind of weapon (on top of Attack/Strength/Defence xp), and spend
them on new abilities, upgrades to the two you have equipped, and passive bonuses. You choose which two to put on your buttons.

### 0.3 Skilling with a little extra for playing actively
- Skills still work exactly as now: click the tree, rock, fishing spot or bench and it carries on by itself while you do
  something else. **Nothing is ever lost by leaving it idle.**
- While a skill runs, now and then (every 8–15 seconds) a small prompt appears: hit it in time for **bonus xp on that action
  (about +10%, working out at roughly +5–8% if you catch most of them)**, and sometimes a little extra (a quicker success, less burning).
  Miss it and nothing bad happens.
- One kind of prompt per skill, short and simple:

| Skill | Prompt |
|---|---|
| Woodcutting | Tap the glowing notch on the trunk |
| Mining | Tap the crack as it opens in the rock |
| Fishing | Tap when the float dips (rod), haul when the net fills (net), strike as the fish passes (harpoon) |
| Cooking | Take it off the heat when the meter is in the gold (less chance to burn) |
| Smithing | Strike in time with the hammer rhythm (three taps) |
| Firemaking | Hold to blow on the embers until it catches |
| Fletching / Crafting / Weaving / Tinkering | A short rhythm or a line to trace |
| Herblore / Brewing | Stir until the colour matches |
| Farming / Foraging / Mycology | Pick out the weed or the best one of three |
| Hunter | Tap as the trap snaps |
| Thieving | Tap in the window (better success chance) |
| Agility | Tap at the edge for a cleaner jump |
| Performance | Hit the notes: more tips from the crowd |
| Others (Masonry, Glassblowing, Scribing, Candlemaking, Gemcutting, Archaeology, Diving, Spelunking, Astronomy, Warding) | One each, in the same spirit |

- Prompts can be turned off on the Menu tab for people who just want to idle.

### 0.4 Order
1. The turning camera (combat aiming and the cutaway depend on it).
2. Action combat: controls, weapon kinds and abilities, enemy wind-ups, dodge, auto-fight; retune every monster.
3. Skilling prompts, a few skills at a time.
4. Then the Tutorial Island pass, teaching all three.

---

## 1. The world, by level band

Each region below is a whole land with a capital, towns, villages, camps, landmarks and 4–7 underground areas, and
levels that run lower at its coasts and higher in its wilds. The full atlas of places is in **[WORLD.md](WORLD.md)**.

The world grows outward from the tutorial island. Each region is where a band of levels is trained, and holds
that band's ores, trees, fish, creatures and guilds. Sailing levels gate the boat routes to each new land.

| Code | Region | Levels | Character | Reached by |
|---|---|---|---|---|
| **EH** | Emberhollow Isle | 1–20 | The tutorial island: village, woods, mine, pond, practice yard. Every skill's teacher. | Start |
| **SR** | The Southreach | 15–45 | Larkford, Mistfen, the Hollows, Highland Quarry and caves, Star Hill, the dunes and lagoon. | Walk south ✅ |
| **SC** | Saltcliff Coast & Port Varrow | 40–60 | The kingdom of Varrow: Port Varrow, Gullhaven, Ironhold, Millbrook, an abbey, a pine forest, high moors. | Sailing 30 (cutter) |
| **CP** | Cinderpeak | 55–75 | A sleeping volcano and its ash plains: emberite, ember oaks, lava vents, salamanders, fire altars. | Sailing 45 |
| **FM** | The Frostmere | 60–80 | A frozen lake country to the north: tidesteel in the ice cliffs, frost elk, ice fishing, an old observatory. | Sailing 55, or a pass from SC |
| **SW** | Starfall Waste | 75–90 | Meteor craters in a glassy desert: starmetal, starwood groves, crystal beasts, the great telescope. | Sailing 70 |
| **DD** | The Drowned Deep | 85–99 | A sunken kingdom under the sea and the caves below it: aetherite, trench fish, the hardest creatures. | Sailing 80 + Diving 70 |

Every region gets: a bank, a range, a furnace/anvil, an altar, a teleport scroll (Scribing), a signposted map, and
at least one *training spot* for every gathering skill whose band it covers.

**Guilds** (open at a skill level, give a better place to train plus a shop and a bonus):
Port Varrow holds the Miners' Hall (Mining 60), Anglers' Lodge (Fishing 60), Cooks' Kitchen (Cooking 50),
Crafting Hall (Crafting 40), Bards' College (Performance 50) and the Merchants' Exchange (Merchanting 60).
The Woodsmen's Lodge (Woodcutting 60) sits in Cinderpeak's ash-forest; the Wardens' Keep (Warding 60) in the Frostmere;
the Starwatch (Astronomy 70) on the rim of Starfall Waste.

**99 in any skill** gives that skill's **Mastery Cloak** (bought from its teacher for 99,000 coins, with a small
perk, e.g. the Fishing cloak lets you bank one catch per trip by magic). All skills at 99 gives the **Cloak of Everything**.

---

## 2. The shared ladders

These step up together across several skills, so a new metal or log always means new tools, gear and recipes.

### Metals (Mining → Smithing → Attack/Defence)

| Metal | Ore needs (Mining) | Smelt/Smith | Wield (Attack) / Wear (Defence) | Tool use (axe/pick) | Found in |
|---|---|---|---|---|---|
| Bronze ✅ | Copper + tin, 1 | 1 | 1 | 1 | EH |
| Iron ✅ | 15 | 15 | 10 | 6 | EH, SR |
| Steel ✅ | Iron + 2 coal (coal 30) | 30 | 20 | 11 | EH, SR, SC |
| *Stonescale* (not a metal) | Granite + leather | Masonry 30 + Crafting 30 | 30 | — | SR |
| Moonsilver ✅ | 50 | 50 | 40 | 31 | SR caves, SC |
| Emberite | 60 (+3 coal) | 62 | 50 | 41 | CP |
| Tidesteel | 70 (+4 coal) | 72 | 60 | 51 | FM, SC cliffs |
| Starmetal | 80 (+6 coal) | 85 | 70 | 61 | SW craters |
| Aetherite | 92 (+8 coal) | 95 | 80 | 71 (+Agility 50) | DD |

Each metal makes: dagger, axe, pickaxe, sword, longsword, mace, battleaxe, helm, full helm, shield, kiteshield, chainbody,
platebody, platelegs, gauntlets, boots, arrowtips, bolts, nails and (from Emberite on) a harpoon. Item levels inside a tier
step from the bar level up to +14, like now.

Precious metals: **silver** (Mining 20) and **gold** (Mining 40), for jewellery (Crafting) and wards (Warding).

### Woods (Woodcutting → Fletching, Firemaking, Construction)

| Tree | Woodcutting | Logs make (Fletching) | Planks (Construction) | Burn (Firemaking) | Found in |
|---|---|---|---|---|---|
| Tree ✅ | 1 | Shortbow (5), longbow (10) | Plank | 1 | EH |
| Oak ✅ | 15 | Oak bows 20/25 | Oak plank | 15 | EH, SR |
| Willow ✅ | 30 | Willow bows 35/40 | — | 30 | EH, SR |
| Hazel | 35 | Hazel staff, crossbow stock | Hazel plank | 35 | SR (Mistfen edge) |
| Maple ✅ | 45 | Maple bows 50/55 | Maple plank | 45 | SR |
| Mistbark | 50 | Mistbark staff (Magic) | — | 50 | SR (Mistfen), SC |
| Pine | 55 | Pine shield frames | Pine plank (cheap bulk) | 55 | SC, FM |
| Yew ✅ | 60 | Yew bows 65/70 | — | 60 | SC |
| Ember oak | 70 | Ember bows 75/78 | Ember plank | 70 | CP |
| Rimewood | 78 | Rimewood staff | Rimewood plank | 78 | FM |
| Starwood | 85 | Starwood bows 85/88 | Star plank | 85 | SW |
| Heartwood (ancient) | 92 | Heartwood bow 92 (capstone) | Heartwood plank | 92 | DD (sunken grove) |

### Gems (Mining/Spelunking/Archaeology → Gemcutting → Crafting/Magic)

| Gem | Cut at | Jewellery (Crafting) | Comes from |
|---|---|---|---|
| Jade ✅ | 8 | — | SR |
| Opal ✅ | 14 | — | SR |
| Sapphire ✅ | 20 | 20 | EH gem rocks, SR |
| Emerald ✅ | 27 | 27 | SR |
| Topaz ✅ | 30 | 32 | SR |
| Ruby ✅ | 34 | 34 | SR |
| Diamond ✅ | 43 | 43 | SR caves, SC |
| Starstone ✅ | 55 | 55 | SR (Star Hill), SW |
| Firegarnet | 62 | 64 | CP |
| Frost pearl (diving) | 68 | 70 | FM |
| Voidstone | 80 | 82 | SW craters |
| Heartgem | 90 | 92 | DD (capstone jewellery) |

### Leathers and cloth (Hunter/Slayer → Crafting/Weaving → Ranged/Magic)

| Set | Wear | Made from | Made with | From |
|---|---|---|---|---|
| Leather ✅ | Ranged/Def 1 | Cowhide | Crafting 1–20 | EH |
| Studded | 20 | Leather + steel studs | Crafting 32 | — |
| Boarhide | 30 | Bristleboar hide | Crafting 38 | SR (Hunter 33) |
| Fenlurker | 40 | Fenlurker scales | Crafting 48 | SR Mistfen (Slayer 35) |
| Salamander | 55 | Salamander hide | Crafting 60 | CP (Hunter 60) |
| Frost elk | 65 | Elk hide | Crafting 70 | FM (Hunter 70) |
| Glassback | 75 | Glassback shell | Crafting 80 | SW (Slayer 75) |
| Deepscale | 82 | Deepscale | Crafting 88 | DD (Slayer 85) |

Magic robes (Weaving): wool robes 1 ✅ → linen 20 ✅ → silk 40 → mistweave 55 (Mistbark bark-thread) → star-silk 70
(SW moth cocoons) → tidecloth 80 (DD kelp-silk). Each robe set needs the same Magic level to wear.

---

## 3. Combat skills

### Attack / Defence
Weapons and armour follow the metals ladder: **1 bronze ✅, 10 iron ✅, 20 steel ✅, 30 stonescale, 40 moonsilver ✅,
50 emberite, 60 tidesteel, 70 starmetal, 80 aetherite.** Extras:
- 25: training staff and spear (Fletching)
- 45: Port Varrow duelling ring
- 65: the Ember Knight's blade (CP quest reward)
- 75: Frostmere warhammer (drop)
- 85–90: boss weapons from DD: Tidebreaker greatsword (88), Wardrums shield (90)
- 99: Attack/Defence Mastery Cloak

### Strength
No equipment gates of its own, but: 30 lifts the Quarry boulders (shortcut), 50 the stone-mace weapons, 60 the
warhammers, 70 the heavy two-handers, 85 the Tidebreaker. 99 cloak.

### Hitpoints
Rises with combat. 99 cloak gives faster natural healing.

### Ranged
Bows by log (above): **1 ✅, 5 oak ✅, 20 willow ✅, 30 maple ✅, 40 yew ✅, 50 ember oak, 60 starwood, 70 heartwood (with
Fletching 92).** Arrows by metal tip (bronze 1 → aetherite 80). Crossbows from 33 (hazel stock + metal limbs).
Throwing knives (Smithing) 1 → 80. Leathers as above. 99 cloak.

### Magic
Spells come in rune tiers ✅ (we have 8 spells to 41). Planned:
Rule (user, 2026-12-06): Magic is attack spells, spells that weaken enemies (debuffs), and handy utility spells (light...). **No teleports, recalls or transmutes**: travel home and to towns, and turning items into coins, belong to Prayer.
- 1–20: the four Spark spells ✅, a first weakening spell (lowers a foe's defence), Wisp-light (a light that floats after you in the dark)
- 21–40: the Bolt spells ✅, Bind (snare)
- 41–60: the Burst spells, Enchant jewellery tiers (sapphire 7 → starstone 68), Superheat ore (43)
- 60–80: the Storm spells; Charge orb
- 80–99: the Tempest spells (needs the Star Lens staff), Deep Ward (90). 99 cloak.

Staffs: oak staff ✅, gale/ember staffs ✅ (30/40), mistbark 50, rimewood 65, starwood 75, heartwood 85.

### Prayer
We have 14 prayers to 44 ✅. Add the rest to 99 so it mirrors the classic shape:
- 37/40/43: Ward from Magic, Missiles, Melee (protection prayers)
- 46–52: Swift Strength, Swift Aim, Swift Mind (+10–15% boosts)
- 55: Hearthkeep (keep 1 extra item on death)
- 60: Emberheart (fire hits back)
- 70: Battle Hymn (melee +20% attack, +23% strength)
- 74: Eagle Hymn (ranged), 77: Owl Hymn (magic)
- 85: Soulsong (heals a little per hit)
- Recall prayers (user, 2026-12-06): once the mainland has towns, Prayer also carries you home: a recall prayer per town, unlocked by level (first one early, ~10), using prayer points rather than runes. Lesser Transmute (21) and Greater Transmute (55) are prayers too ✅ (moved from Magic; prayer points, no runes). The town teleports once planned for Magic (Emberhollow, Larkford, Port Varrow 45, Cinderpeak 60, Frostmere 66, Starfall 72) and recall-to-bank come here instead. A recall to the Slayer Guild too, once the mainland has one (user, 2026-12-06: the slayer ring no longer teleports; rubbing it points to your nearest task monster). More out-of-combat blessings too (e.g. lighter pack, slower hunger, faster run recovery).
- Bones: normal ✅, big bones ✅, boar bones (30s), salamander bones (CP), frost-elk antlers (FM), wyrm bones (DD).
- 99 cloak.

### Slayer
Masters: Vey ✅ (EH, combat 3+), a Port Varrow master (combat 40, Slayer 20), a Cinderpeak master (combat 70, Slayer 50),
the Deep master (combat 100, Slayer 70). Monster levels:
**1 ✅, 15 gloom crawlers ✅, 25 cave lurkers, 35 fenlurkers, 45 ash wraiths, 55 smoke drakes, 62 frost hags,
70 glassbacks, 75 crystal stalkers, 80 tide horrors, 85 deepscale serpents, 91 the Drowned King (boss), 95 the Heart of the Deep (boss).**
Slayer helm ✅ upgrades at 55 and 80. 99 cloak.

---

## 4. Gathering skills

### Mining
1 copper/tin/clay ✅, 1 rune essence ✅, 10 limestone ✅ (Masonry), 15 iron ✅, 20 silver, 30 coal ✅, 40 gold and gem rocks,
50 moonsilver ✅, 55 granite seams (SC), 60 emberite (CP), 65 obsidian (CP, for Masonry/Crafting), 70 tidesteel (FM),
75 crystal veins (SW, glass and Spelunking), 80 starmetal (SW meteors), 85 deep salt (DD), 92 aetherite (DD).
Pickaxes follow the metals. Miners' Hall at 60. 99 cloak.

### Woodcutting
See the woods table. Extras: 20 bird's nests more often ✅, 40 cut ivy for Farming compost, 60 Woodsmen's Lodge
(CP, ember oak grove), 80 rimewood in the Frostmere storms, 92 heartwood. 99 cloak.

### Fishing
| Lvl | Catch | Tool | Where |
|---|---|---|---|
| 1 ✅ | Shrimp | Net | EH |
| 5 | Sprats | Net | EH |
| 10 | Perch | Rod + bait | EH pond, SR |
| 15 | Crayfish | Cage | SR fen |
| 20 ✅ | Trout | Rod (lure) | EH, SR |
| 25 | Eel | Rod (bait) | SR Mistfen |
| 30 ✅ | Salmon | Rod (lure) | EH, SR |
| 35 | Mackerel | Big net | SC |
| 40 ✅ | Lobster | Cage | EH, SC |
| 50 ✅ | Swordfish | Harpoon | EH, SC |
| 55 | Pike-carp | Rod | FM lakes |
| 62 | Halibut | Harpoon | SC cliffs (Anglers' Lodge 60) |
| 68 | Ice cod | Ice hole + rod | FM |
| 74 | Ember eel | Lava-proof rod | CP vents |
| 80 | Marlin | Harpoon | Deep sea (Sailing route) |
| 86 | Glassfin | Net | SW crater lakes |
| 92 | Trench angler | Deep harpoon | DD |
99 cloak.

### Foraging
1 berries ✅, 5 mushrooms ✅, herbs/nuts/flowers ✅ through 30s, 40 kelp and samphire (SC), 50 mistbloom (SR), 60 fire lilies (CP),
70 snowcaps (FM), 80 star moss (SW), 90 deep coral blooms (DD). 99 cloak.

### Hunter
Traps: snare 1 ✅, box trap ✅, net trap 25, pit trap 50, falconry 43 (SC). Trap slots: 1 → 2 at 20 → 3 at 40 → 4 at 60 → 5 at 80.
Creatures: 1 rabbits ✅, 9 grouse ✅, 19 marsh voles, 27 foxes ✅, 33 bristleboar, 41 cliff hawks (falconry), 48 sea otters,
55 ash lizards, 60 salamanders, 66 snow hares, 70 frost elk, 78 glass beetles, 85 star moths, 91 drowned eels (capstone). 99 cloak.

### Mycology ✅ (to 56) → 60 ember morels (CP), 68 frostcaps, 76 starcaps, 85 deep glowcaps, 92 the Old Mother fungus. 99 cloak.

### Diving ✅ (shallows to ~40) → 45 kelp forest ✅, 55 Saltcliff wrecks, 65 Frostmere ice dives (frost pearls),
75 coral reef (needs diving helmet), 85 the Drowned Deep gates, 92 the sunken palace. 99 cloak.

### Spelunking ✅ (to ~40) → 50 SC sea caves, 60 Cinderpeak lava tubes, 70 Frostmere ice caves, 80 crystal caverns (SW), 90 the Deep's roots. 99 cloak.

### Archaeology ✅ (Barrow Field) → 30 Larkford ruins, 45 Port Varrow old quay, 60 Cinderpeak buried temple, 75 Starfall crater city,
90 the sunken palace's vaults. Each site has 3–4 find types and a collection to complete. 99 cloak.

---

## 5. Production skills

### Smithing
Follows the metals ladder (bronze 1 ✅ → aetherite 95). Extras: 20 silver and 40 gold bars, 33 crossbow limbs, 45 cannon-style
harpoon guns for Sailing, 60 masterwork tools (+10% speed), 88 the Starforge (SW, smith two bars at once), 99 cloak.

### Crafting
Leather ✅ → studded 32, boarhide 38, fenlurker 48, salamander 60, frost elk 70, glassback 80, deepscale 88. Jewellery by gem tier.
Instruments ✅. Pottery 5–40 (clay from Mining), battle-staffs 54–66 (Magic orbs), shields from pine/ember/rime frames. 99 cloak.

### Fletching
Bows by wood (above) ✅ to 70; crossbows 33–85; darts and throwing knives 10–80; arrows by tip to 80; heartwood bow 92. 99 cloak.

### Cooking
1 shrimp ✅ … 45 swordfish ✅; add 10 perch, 20 bread and pies, 30 stews, 50 halibut, 55 meat pies, 60 Saltcliff chowder, 66 ice cod,
70 salamander steak, 75 ember eel, 82 marlin, 88 glassfin, 94 trench angler (best food). Cooks' Kitchen at 50. 99 cloak.

### Firemaking
Logs by wood (1 ✅ → heartwood 92). Lanterns 30–70 (with Tinkering). 50 beacon chain on the Saltcliff coast, 70 Cinderpeak signal fires,
85 the Starwatch braziers. 99 cloak.

### Herblore
To 55 ✅. Add: 58 super keen tonic, 63 restore draught, 66 frost ward (FM), 70 fire ward (CP), 74 deep breath (Diving), 78 skill elixirs (+5),
82 overload-style combat brew, 88 antivenom, 92 the Elixir of Ages (all skills +3), 99 cloak.

### Farming
To ~40 ✅. Add tree patches (oak 15 → heartwood 90), fruit trees 27–80, hops ✅ and barley ✅, cotton 40 (Weaving), ember chili 60 (CP),
snow lotus 72 (FM), starflower 85 (SW), a spirit-tree style travel tree at 83. 99 cloak.

### Construction
To 58 ✅. Add rooms: 40 study, 45 chapel ✅ (altar), 50 portal room ✅, 55 workshop (your own anvil and bench), 60 garden with a pool ✅,
65 bard's hall (busk at home with guests), 70 menagerie (Beastcraft), 75 observatory (Astronomy), 85 boathouse, 92 the great hall, 99 cloak.

### Brewing ✅ (to 56) → 60 ember ale (CP chilis), 68 frost mead, 76 star wine, 85 deep kelp brandy, 92 the Brewmaster's Reserve. 99 cloak.

### Glassblowing ✅ (to 65) → 70 starglass lenses, 80 crystal orbs (Magic staves), 90 the Great Lens (for the Starwatch). 99 cloak.

### Masonry ✅ (to 68) → 70 obsidian blocks (CP), 78 frostmarble (FM), 85 starstone pillars, 92 aetherite-inlaid statues. 99 cloak.

### Weaving ✅ (to 60) → 65 mistweave robes, 72 star-silk, 80 tidecloth, 90 the Weaver's Tapestry. 99 cloak.

### Gemcutting ✅ (to 62) → firegarnet 62, frost pearl 68, voidstone 80, heartgem 90. 99 cloak.

### Tinkering ✅ (to 55) → 60 clockwork fishing reel (+catch rate), 68 brass compass (Sailing), 75 automaton helper, 85 orrery II, 92 the Clockwork Heart. 99 cloak.

### Scribing ✅ (to 56) → teleport scrolls for each new region (45 Port Varrow, 60 Cinderpeak, 66 Frostmere, 72 Starfall, 88 the Deep),
treasure maps 50–90, enchanting runes into scrolls 80. 99 cloak.

### Candlemaking ✅ (to 55) → 60 salamander-oil lamps, 70 frost candles (burn underwater), 80 starlight lanterns, 90 the Everflame. 99 cloak.

### Runecraft
We have the first runes ✅. Add altars by region: 1–20 EH ✅, then **Bind** runes 27 (SR), **Wild** 35 (SR Mistfen), **Grove** 44 (SC forest), **Way** 54 (SC, for teleports), **Soul** 65 (FM), **Star** 77 (SW) and **Deep** 90 (DD). Multiple runes per essence at higher levels ✅.
99 cloak.

### Beastcraft ✅ (to 52) → 60 ember salamander, 68 snow fox, 76 glass beetle, 85 star moth, 92 deep eel companions. Each helps one skill. 99 cloak.
Beastcraft is your own pets and creatures that fight or work for you. Farm animals are Animal Husbandry's.

### Animal Husbandry ✅ (lesson) → farm animals kept for what they give: eggs from hen houses, milk from cows (milk pail), wool from sheep (shears). Taught by Stockwoman Hester at the farm. Later: raising chicks and calves into your own stock, feed (grain, hay) for better yields, goats, pigs and geese on the mainland, a farmstead of your own with Construction. 99 cloak.

---

## 6. Support and adventure skills

### Agility
Courses: Pondside ✅ (1), Larkford rooftops 20, Saltcliff ropes 40, Port Varrow docks 50, Cinderpeak ash run 60, Frostmere ice floes 70,
Starfall crater run 80, the Drowned Deep tide course 90. Shortcuts around every region at 10–85. 99 cloak.

### Thieving
Stalls ✅ (EH), pickpocket villagers ✅, farmers ✅, guards ✅ (40). Add: 25 Larkford merchants, 38 sailors, 50 Port Varrow nobles,
55 locked chests, 65 Cinderpeak cultists, 75 Frostmere jarls, 85 Starfall archivists, 91 the Deep's treasure vaults. 99 cloak.

### Sailing ✅ (sloop to 40)
Boats: sloop ✅, cutter 30, brig 45, galleon 60, deepship 80 (can dive). Routes: SC 30, CP 45, FM 55, SW 70, DD 80.
Sea work: salvage ✅, charting ✅, cargo ✅, 50 sea fishing, 65 sea monsters, 75 trade convoys, 90 the Leviathan hunt. 99 cloak.

### Astronomy ✅ (8 constellations) → 16 constellations by 70, the Starwatch at 70, meteor tracking 80 (finds starmetal), 95 the Great Conjunction. 99 cloak.

### Performance ✅ (reed pipe 1, lute 15, fiddle 30, harp 45) → 55 drum, 65 horn (Tidesteel), 75 starwood flute, 85 crystal harp.
Bigger crowds at Port Varrow and the Bards' College (50). 99 cloak.

### Warding ✅ (to 50) → 55 ash wraiths (CP), 65 frost spirits (FM), 75 star shades (SW), 85 the drowned dead (DD), 95 the Lich of the Deep. 99 cloak.

### Merchanting ✅ (to 58) → trading posts in every region, 60 Merchants' Exchange, 70 caravans, 80 sea convoys (Sailing), 90 the Grand Charter. 99 cloak.

---

## 7. Build order (suggested)

0. **How the game plays** (§0): the turning camera, action combat, skilling prompts.
1. **Tutorial Island pass** (the ten ideas already agreed), teaching the new combat and prompts too.
2. **Fill the gaps in EH/SR up to ~50** in every skill (silver/gold, sprats/perch/eel, hazel, missing prayers 37–55,
   cooking/herblore gaps, studded/boarhide). This makes the first two regions feel complete.
3. **Saltcliff Coast & Port Varrow** (40–60), the first guilds, Sailing 30 cutter.
4. **Cinderpeak** (55–75): emberite, ember oak, salamanders.
5. **Frostmere** (60–80): tidesteel, frost elk, ice fishing.
6. **Starfall Waste** (75–90): starmetal, starwood, the Starwatch.
7. **The Drowned Deep** (85–99): aetherite, heartwood, the bosses, the capstones.
8. **Mastery Cloaks** for all skills (can come early: they just need a 99 check and a shop line per teacher).
