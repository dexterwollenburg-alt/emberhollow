# Emberhollow: the world atlas

The companion to [PROGRESSION.md](PROGRESSION.md). That file says *what* every skill unlocks; this one says *where*.
Each region is a land the size of a small continent, with a capital, towns, villages, camps, ruins and landmarks,
and a set of underground areas beneath it. A region's level band is its *heart*: the edges and ports run lower,
and the wild centre or frontier runs higher, so every land has something for a wide range of players.

The world's structure follows the way the classic game lays out its kingdoms (several towns per land, a bank in nearly
every town, sewers under cities, many dungeons, Agility shortcuts of every grade, a travel network per land), but every
place, people and creature here is Emberhollow's own.

---

## 1. Rules every land follows

### Kinds of place

| Kind | Services | Count per land |
|---|---|---|
| **Capital city** | 2 banks, furnace and anvils, ranges, altar/chapel, general store and 5+ specialist shops, at least one guild, a trading post, a teleport scroll target, sewers or catacombs below | 1 |
| **Town** | Bank, furnace or anvil, range, altar, general store, 1–2 specialist shops, a teacher or task master, inn, teleport scroll target | 2–4 |
| **Village** | Bank chest or deposit box, range, one shop, farming patches or a mill | 3–6 |
| **Camp / outpost** | One or two services (a range, an anvil, a deposit box), a quest giver, usually beside danger | 3–6 |
| **Point of interest** | No services: a ruin, lighthouse, shrine, wreck, standing stones, a lone hermit | 6–12 |

Banks: within about a minute's walk of anywhere in the low lands, two minutes in the mid lands, longer in the high ones.
The Drowned Deep has one.

### Level mixing inside a land
- **Gradient:** each land's port and coast run about 15 levels *below* its band; its heartland sits in the band; its wild
  centre, peaks or frontier run up to 10 levels *above* it.
- **Pockets:** each land hides a few spots far outside its band: a quiet low-level fishing hamlet in a high land,
  a high-level boss lair or deep vein in a low one. These are rewards for exploring later.
- **Gathering spread:** every land has *at least three tiers* each of trees, rocks, fishing spots, hunter grounds
  and foraging patches, so you can train any skill at a few levels anywhere you go. (Per-land lists below.)
- **Monsters:** each land has 8–15 kinds of creature across its range, plus 1–2 bosses.

### Underground
Underground areas are separate maps you load into, not one seamless world. The way in is always something you click:
a **cave mouth**, **trapdoor**, **ladder** down a shaft, **hole or crevice** in the ground, **well**, **sewer grate**,
**collapsed floor** in a ruin, a **mine entrance**, a **crypt door**, or a **dive point** under water.
- Every capital has sewers or catacombs; every land has **4–7** underground areas.
- Kinds: sewers, mines, natural caves, crypts and tombs, slayer dungeons, smugglers' tunnels, ancient ruins, lava tubes, ice caves.
- Some link places together (a tunnel between two towns, a second exit far from the first), and act as shortcuts once found.
- Deeper floors are harder; the lowest floor of the best dungeons holds a boss.

### Getting around
- **Ships** between lands (Sailing gates), plus a **charter ferry** for anyone who has been somewhere once.
- **Teleport scrolls** (Scribing) to each capital and town; **spells** (Magic) to the capitals.
- **One travel network per land:** canal barges (Saltcliff), ash-gliders from the caldera rim (Cinderpeak),
  dog sleds (Frostmere), sand skiffs (Starfall Waste), current-rides (Drowned Deep).
- **Agility shortcuts** everywhere, from level 5 to 95: stepping stones, log balances, wall climbs, rope swings,
  crevice squeezes, rooftop jumps. Low ones near towns, high ones in the wilds. Some have an easy rope route and
  a harder bare-handed one.
- **Hidden ways:** areas behind quests, locked doors (Thieving), sealed tombs (Archaeology), dark tunnels (Candlemaking light).

### Map icons
Bank, deposit box, general store, specialist shop (one per trade), trading post, furnace, anvil, range, fire pit,
altar, guild, teacher, task master, quest start, teleport point, ship/ferry, travel network stop, Agility course,
Agility shortcut, mine, tree grove, fishing spot, hunter ground, foraging patch, farming patch, sand pit, spinning wheel,
loom, workbench, mason's bench, glass furnace, tinker's bench, scribe's desk, telescope, bandstand, dive point,
dig site, dungeon entrance (red), boss (skull), safe camp.

---

## 2. The lands

### EH · Emberhollow Isle (Tutorial Island: level 1 only, no xp)
Stays small on purpose: one village and its surroundings, so new players learn everything without getting lost.

**One island (build 83).** The old island and the Southreach are one island now: World.build cuts the empty rows
89-98 out (CUT0/CUT in js/world.js; everything south and west of x 140 slides 10 rows north, so Southreach
coordinates written in the code before the cut are 10 more than where things end up), fills the old channel, and
redraws the whole coast: the outline is blurred and cut again along a noise line, so corners round off into
headlands and bays bite in. Only open ground changes; anything built, paved or placed stays, and little stranded
scraps of land sink. Fixed Southreach spots in other files (TELES, CAVE_OUT, TOWNS, RC_AT) are written after the cut.

**Tutorial Island rules (build 82).** Both islands are Tutorial Island: the old island and the Southreach joined to it
by the bridges, with all the water round them. They only teach. Nothing done there gives xp, though lessons still
complete, and only level-1 things stand there (a sweep at the end of World.build removes or downgrades anything whose
objLevel() in js/links.js is above 1, and drops monsters above level 4). Higher content waits for the mainland, which
will be its own map, reached by ship from the east dock once every lesson is done; on leaving, players keep only the
starter kit (leaveIsland() in js/game.js, not yet called). Skills with no level-1 start become skills to discover on
the mainland. The dungeon, the Hollow King, oak to yew, iron and coal, trout to swordfish, the other rune altars, the
deeper digs, dives, caves, wisps and sea zones are all out of reach until then.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| Emberhollow village ✅ | Town | 1–15 | Bank, smith, cook, shops, chapel, teachers, square with stalls |
| Woodsman's Camp ✅ | Camp | 1–15 | Woodcutting and Firemaking, log pile |
| The mine ✅ / Rune Circle ✅ | Site | 1 | Copper, tin, rune essence, the gale altar |
| Practice Yard ✅ | Camp | 1–10 | Dummies, targets, Slayer Master Vey |
| Pondside Course ✅ | Course | 1–20 | Agility |
| Barrow Field ✅, beast pens ✅, brewhouse ✅, east dock ✅ | Sites | 1–30 | Archaeology, Beastcraft, Brewing, Sailing (Animal Husbandry at the farm) |
| Hermit's Point | POI | 10 | A hermit with a fishing lesson and a riddle |
| Smugglers' Cove | POI | 15 | A beached boat and a cave mouth |

**Underground:** the island dungeon ✅; **Village Cellars** (sewer grate in the square, rats and giant beetles, 1–10);
**Smugglers' Cave** (cave mouth at the cove, smugglers and crabs, 10–20, a back exit to the dock).

### SR · The Southreach (15–45)
Already built in part ✅. Grows into a whole land of fen, moor, quarry hills and dunes.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| **Larkford** ✅ | Capital (market town) | 15–35 | Bank, trading post, chandlery, scriptorium, tinker, weavers, bandstand, townsfolk |
| Fenwick | Town | 20–35 | Stilt houses in the Mistfen; bank, mycology, eel fishing, herbalist |
| Brackwater | Village | 15–30 | Fishing hamlet on the lagoon: sprats, crayfish, net-maker |
| Quarrytown | Village | 25–45 | Masons' huts by the Highland Quarry; deposit box, anvil |
| Thornwatch | Camp | 30–45 | Bandit camp on the moor: Thieving, a wanted-poster quest |
| Star Hill ✅ | Site | 5–45 | Telescopes |
| Glassworks & dunes ✅ / lagoon pier ✅ | Sites | 1–40 | Glassblowing, Diving |
| The Wolfwood | Wilds | 30–45 | Hazel and maple, wolves, foxes, a ranger's lodge |
| Old Cairn Road | POI | — | Standing stones and a buried road (Archaeology 30) |
| Gullstack | POI | 40 | Sea stack with a high-level gull roost (Hunter pocket) |

**Gathering spread:** trees: oak, willow, hazel, maple, mistbark. Rocks: iron, silver, coal, limestone, sandstone, granite, gems.
Fish: sprats, perch, crayfish, eel, trout, salmon. Hunter: voles, foxes, bristleboar.
**Underground:** Highland caves ✅ (Spelunking); **Larkford Sewers** (grate by the well, 15–30); **the Hollow Crypts**
(crypt door in the Hollows, undead and restless lights, 30–45, Warding); **Fen Tunnels** (hole in a dead tree, links Fenwick to the Hollows);
**Wolfden** (cave mouth in the Wolfwood, wolves and a pack leader boss, 40–50).

### SC · Saltcliff Coast & the Kingdom of Varrow (40–60, with 25–65 inside it)
The first big mainland: a seafaring kingdom of white cliffs, farmland, pine forest and high moor.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| **Port Varrow** | Capital | 25–60 | 2 banks, grand market and trading post, shipyard (cutter, brig), Miners' Hall (60), Anglers' Lodge (60), Cooks' Kitchen (50), Crafting Hall (40), Bards' College (50), Merchants' Exchange (60), docks Agility course (50) |
| Gullhaven | Town | 25–45 | Cliff-side fishing town: mackerel, lobster, halibut from the cliffs, a lighthouse |
| Millbrook | Village | 25–40 | Farmland, windmill, farming patches, a cotton field |
| Ironhold | Town | 40–65 | Mining town cut into a hill: furnace, anvils, moonsilver and granite |
| Pinewatch | Camp | 45–60 | Loggers' camp in the pine forest: pine and yew |
| Greystone Abbey | Village | 35–55 | Monks, an altar that restores prayer fully, a crypt below |
| Highmoor | Wilds | 50–65 | Moorland with bandits, boars and cliff hawks (falconry) |
| The King's Road fort | Camp | 40–55 | Toll fort, guards to pickpocket, a quest giver |
| Old Varrow | POI | 45 | Ruined first city (Archaeology 45) |
| Gull Point lighthouse | POI | — | A keeper with a Firemaking beacon task |

**Travel:** canal barges link Port Varrow, Millbrook and Ironhold.
**Gathering spread:** trees: oak, willow, maple, pine, yew. Rocks: iron, coal, gold, moonsilver, granite, gems.
Fish: mackerel, lobster, swordfish, halibut. Hunter: sea otters, cliff hawks, boars.
**Underground:** **Varrow Sewers** (grates across the city, 20–40, link to the docks); **Smugglers' Tunnels** under Gullhaven
(trapdoor in the inn, 30–45, Thieving); **Abbey Crypt** (35–50, Prayer and Warding); **Ironhold Deeps** (mine entrance, 3 floors, 40–65, the Miners' Hall's private veins);
**Highmoor Barrows** (holes in the burial mounds, 55–65, a boss); **sea caves** at Gull Point (low tide only, Spelunking 50).

### CP · Cinderpeak (55–75, with 35–80 inside it)
A volcanic land: a great caldera, ash plains, black-sand shores, hot springs and ember-oak forests.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| **Emberfall** | Capital | 50–75 | City on the caldera rim; 2 banks, the Great Forge (emberite), market, fire rune altar nearby, Slayer master |
| Cinderport | Town | 35–55 | The harbour: obsidian shore, a lower-level start for new arrivals |
| Ashgrove | Village | 55–70 | Woodsmen's Lodge (60), ember oak grove, charcoal burners |
| Steamwell | Village | 45–65 | Hot springs: herb gardens, healing baths, ember chili farms |
| Brimstone Camp | Camp | 60–75 | Miners digging emberite and obsidian |
| Salamander Flats | Camp | 55–70 | Hunters' camp: ash lizards, salamanders |
| The Ember Temple | POI / dungeon | 65–75 | Fire cultists (Thieving 65), a sealed vault |
| The Caldera | Wilds | 70–80 | Lava vents, ember eels, smoke drakes |
| Glassfall | POI | — | A field of volcanic glass (Glassblowing, Crafting) |

**Travel:** ash-gliders from the caldera rim to each town.
**Gathering spread:** trees: willow (shore), mistbark, yew, ember oak. Rocks: coal, gold, emberite, obsidian, firegarnet.
Fish: swordfish, halibut, ember eel. Hunter: ash lizards, salamanders.
**Underground:** **Lava Tubes** (cave mouths on the slopes, Spelunking 60, link Ashgrove to Brimstone Camp); **the Magma Forge**
(beneath Emberfall, ladder, smith emberite at double speed); **Cult Catacombs** under the Ember Temple (65–75);
**the Molten Deep** (Slayer dungeon, 3 floors, 70–85, boss: the Cinder Wyrm); **Obsidian Grotto** (dive point at Cinderport, 50).

### FM · The Frostmere (60–80, with 40–85 inside it)
A cold northern land of frozen lakes, pine taiga, tundra, glaciers and scattered islands.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| **Rimeholm** | Capital | 50–80 | Longhouse city on a frozen lake; 2 banks, Wardens' Keep (Warding 60), mead hall, ice-fishing holes |
| Skarvik | Town | 40–60 | Harbour town: seal hunters, fish market |
| Holmfrost | Village | 55–70 | Ice-fishing village: ice cod, pike-carp |
| Elkrun Lodge | Camp | 65–80 | Hunters: snow hares, frost elk |
| Northmarket | Village | 50–70 | Tundra trading post (Merchanting) |
| The Old Observatory | POI | 60–75 | Astronomy, a lost astronomer's quest |
| Glacier Wall | Camp | 75–85 | Frontier fort facing the ice: frost hags, trolls |
| Seal Rock & the Gull Isles | Islands | 40–70 | Small islands by boat: seals, puffins, rimewood |
| Frozen Falls | POI | — | A frozen waterfall to climb (Agility 75 shortcut) |

**Travel:** dog sleds between Rimeholm, Holmfrost, Elkrun and Northmarket.
**Gathering spread:** trees: pine, yew, rimewood. Rocks: coal, tidesteel, frostmarble, gold. Fish: ice cod, pike-carp, halibut.
Hunter: snow hares, frost elk. Diving: frost pearls under the ice.
**Underground:** **Ice Caves** (crevices in the glacier, Spelunking 70); **Rimeholm Undercroft** (catacombs, 50–65);
**Troll Warrens** (cave mouths in the hills, 60–75); **Barrow of the Frost Kings** (crypt, 3 floors, 70–80, boss);
**Under-lake tunnels** (dive point through the ice, Diving 65).

### SW · Starfall Waste (75–90, with 55–92 inside it)
A sun-baked glass desert scarred by meteors, with oasis cities, salt flats and buried star-kingdoms.
**Heat:** out of town you need water skins or you take damage, like crossing a real desert; towns and oases are safe.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| **Solmar** | Capital | 60–90 | Oasis city; 2 banks, palace, Starforge (Smithing 88), grand bazaar |
| Duneharbor | Town | 55–75 | The port: salt traders, glassfin lakes nearby |
| Meridia | Town | 70–90 | City of scholars; the Starwatch (Astronomy 70), library (Scribing) |
| Caravan camps (3) | Camps | 60–85 | Moving traders, water sellers, caravan quests |
| Nomad tents of the Saltwalkers | Village | 65–80 | Hunters of glass beetles and star moths |
| The Crater Fields | Wilds | 80–92 | Meteor craters: starmetal, crystal stalkers |
| The Glass Sea | Wilds | 75–90 | Glassback beasts, voidstone |
| The Drowned Obelisk | POI | — | A half-buried tower with a riddle |

**Travel:** sand skiffs between Solmar, Duneharbor, Meridia and the caravan camps.
**Gathering spread:** trees: palm (low), starwood. Rocks: gold, crystal, starmetal, voidstone. Fish: glassfin. Hunter: glass beetles, star moths.
**Underground:** **Solmar Cisterns** (sewers, 55–70); **Sandworm Burrows** (holes in the dunes, Slayer, 75–85);
**the Deep Crater Mine** (starmetal's best veins, 80–90); **Tombs of the Star Kings** (sealed doors, Thieving and Archaeology 80–91, traps, boss);
**Crystal Caverns** (Spelunking 80).

### DD · The Drowned Deep (85–99)
Not a land of towns: a sunken kingdom under the sea and the dark caves beneath it. Few safe places, real danger,
the best rewards. Reached by the deepship (Sailing 80) and Diving 70.

| Place | Kind | Levels | What's there |
|---|---|---|---|
| **Last Light** | Safe camp | — | An air-bubble outpost: the Deep's only bank, an altar and a range; no fighting inside |
| The Kelp Cathedral | Wilds | 85–92 | Kelp-silk, deep coral blooms, tide horrors |
| The Sunken Palace | Ruin | 88–95 | The Drowned King's halls (boss), the palace vaults (Thieving 91, Archaeology 90) |
| The Trench | Wilds | 90–99 | Trench anglers, deepscale serpents |
| The Heartwood Grove | POI | 92 | An ancient tree in a dome of air: heartwood |
| The Leviathan's Rest | Boss arena | 95–99 | The hardest fight in the game |

**Pressure:** past Last Light you need breath (Diving level, potions and the diving helmet) and teleports don't work in the Trench.
**Underground:** **the Deep's Roots** (aetherite, 3 floors, 92–99); **the Heart of the Deep** (Slayer 95 boss lair).

### Islands between the lands
Small places reached by charter or your own boat, each with one or two things to find:
Tern Isle (bird hunting, 30), Smugglers' Key (hideout and tunnels, 45), Hermit's Rock (a teacher of a skill trick, 55),
the Burning Isle (a lone fire altar, 65), Whalebone Atoll (sea monsters, 75), the Lantern Isles (lighthouse quests, 40–80).

---

## 3. Building it in the engine
- Each land, and each underground area, is its own map you load into (entrances are objects you click), so the
  world can grow without slowing the phone down. Only one map is in memory at a time.
- Every land gets its own world-map page and minimap colours; the world map shows the lands with a "you are here".
- Build one land at a time in the order of PROGRESSION.md §7: fill the Southreach out first, then Saltcliff and Varrow,
  Cinderpeak, the Frostmere, Starfall Waste and the Drowned Deep.
