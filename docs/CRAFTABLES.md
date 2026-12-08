# Emberhollow: what every skill can make (the craftables plan)

**Status: draft for approval. Nothing here has been added to the game yet** except the rows marked ✅.

The goal is to give every skill that has an Old School RuneScape counterpart a full make-list, using the OSRS wiki's
lists as the guide for *what kind* of thing is makeable and *at which level*. Everything is mapped onto Emberhollow's
own metals, woods, gems, hides and herbs. OSRS-specific named items get our own names. Skills that only Emberhollow
has (Masonry, Tinkering, Scribing, Candlemaking, Brewing and so on) are out of scope and get their own lists later.

**Key:**
- ✅ already in the game (level as it is now; existing levels are **not** changed by this plan).
- 🔜 can be added now: every input already exists, or comes from another row in this plan.
- 🗺️ waits for a region, ore, fish or creature that is not in the game yet (listed so the ladder is complete).
- ⚙️ needs new game code as well as data (a new weapon kind, a new station, a new mechanic).

**Rules kept:**
- Pacing stays at Old School speed. XP per item is taken from the OSRS item it stands for.
- Every recipe goes to the bench of the trade whose material it uses. There is no general Crafting bench.
- Every new item gets a 24×24 icon (the rules at the top of `js/icons24.js`). Most reuse an existing tinted template.
  New templates needed are listed in §13.
- Every new item should feed another skill (see `js/links.js`). The "Feeds" column says where it goes.

---

## 0. The ladders this plan maps onto

### Metals (OSRS → Emberhollow)
Our ladder already has *more* tiers than OSRS, so **no new metal tier is needed.** The only gaps are the two precious
metals that `PROGRESSION.md` already plans: silver and gold.

| OSRS bar | Smith lvl | Emberhollow bar | Smith lvl | Status |
|---|---|---|---|---|
| Bronze | 1 | Bronze | 1 | ✅ |
| Iron | 15 | Iron | 15 | ✅ |
| Silver | 20 | **Silver** | 20 | ✅ bar and rock in; the island vein is locked, mined on the mainland |
| Steel | 30 | Steel | 30 | ✅ |
| Gold | 40 | **Gold** | 40 | ✅ bar and rock in; the island vein is locked, mined on the mainland |
| Mithril | 50 | Moonsilver | 50 | ✅ |
| — | — | Emberite | 62 | 🗺️ Cinderpeak |
| Adamant | 70 | Tidesteel | 72 | 🗺️ Frostmere |
| Rune | 85 | Starmetal | 85 | 🗺️ Starfall Waste |
| Dragon | (drop-only) | Aetherite | 95 | 🗺️ Drowned Deep |

Aetherite starts at 95, so its item offsets are halved (rounded down) so the platebody lands at 99, not 109.

### Woods, gems, herbs, hides
- **Woods:** OSRS normal/oak/willow/maple/yew are the same names here ✅. Teak → hazel (35), mahogany → pine (55),
  magic → ember oak (70), redwood → starwood/heartwood (85/92). All later woods 🗺️.
- **Gems:** opal/jade/topaz/sapphire/emerald/ruby/diamond are ours already ✅. Dragonstone → starstone ✅ (55).
  Onyx → firegarnet (62) 🗺️, zenyte → heartgem (90) 🗺️.
- **Herbs:** OSRS has 15 herbs. We have 3: wild herb (1), moonleaf (26), bloodthistle (38). For now, guam/marrentill/
  tarromin → wild herb, harralander/ranarr/toadflax → moonleaf, irit/avantoe/kwuarm → bloodthistle. Higher potions
  wait for mistbloom (50, SR), fire lily (60, CP), snowcap (70, FM) and star moss (80, SW) 🗺️.
- **Hides:** cowhide → leather ✅. Kebbit/fur gear → fox fur ✅ and badger fur ✅. Snakeskin → cinder scale ✅
  (salamanders, Hunter 45). Dragonhide tiers → salamander hide / frost elk / glassback / deepscale 🗺️.

---

## 1. Smithing

### 1a. Furnace

| Lvl | Item | Inputs | XP | Status | Feeds |
|---|---|---|---|---|---|
| 1 | Bronze bar | copper ore + tin ore | 6 | ✅ | |
| 15 | Iron bar | iron ore | 12.5 | ✅ | |
| 20 | Silver bar | silver ore | 13.7 | ✅ | Jewellery, sigils, silver bolt tips, circlets |
| 30 | Steel bar | iron ore + 2 coal | 17.5 | ✅ | |
| 40 | Gold bar | gold ore | 22.5 | ✅ | Jewellery, gold circlet |
| 50 | Moonsilver bar | moonsilver ore + 2 coal | 30 | ✅ | |
| 62 | Emberite bar | emberite ore + 3 coal | 34 | 🗺️ | |
| 72 | Tidesteel bar | tidesteel ore + 4 coal | 37.5 | 🗺️ | |
| 85 | Starmetal bar | starmetal ore + 6 coal | 50 | 🗺️ | |
| 95 | Aetherite bar | aetherite ore + 8 coal | 60 | 🗺️ | |

### 1b. Anvil: the per-metal list
One table for every metal. **Level = the bar's smith level + offset.** XP = bars × the bar's xp per bar (bronze 12.5,
iron 25, steel 37.5, moonsilver 62.5), as now. OSRS offsets are used for new pieces, nudged by one where our existing
pieces already sit (our sword is +4, helm +6, shield +8, platelegs +11, platebody +14).

| Offset | Item | Bars | Makes | Bronze | Iron | Steel | Moonsilver | Status | OSRS item |
|---|---|---|---|---|---|---|---|---|---|
| +0 | Dagger | 1 | 1 | 1 ✅ | 15 ✅ | 30 ✅ | 50 ✅ | ✅ | dagger |
| +1 | Axe | 1 | 1 | 2 ✅ | 16 ✅ | 31 ✅ | 51 ✅ | ✅ | axe |
| +2 | Pickaxe | 2 | 1 | 3 ✅ | 17 ✅ | 32 ✅ | 52 ✅ | ✅ | pickaxe |
| +2 | Mace | 1 | 1 | 3 | 17 | 32 | 52 | ✅ | mace |
| +2 | Gauntlets | 1 | 1 | 3 | 17 | 32 | 52 | ✅ | (ours) |
| +3 | Bolt tips | 1 | 10 | 4 | 18 | 33 | 53 | ✅ | unf bolts |
| +3 | Sabatons (metal boots) | 1 | 1 | 4 | 18 | 33 | 53 | ✅ | (ours) |
| +4 | Sword | 2 | 1 | 5 ✅ | 19 ✅ | 34 ✅ | 54 ✅ | ✅ | short sword |
| +4 | Arrowtips | 1 | 15 | 5 ✅ | 19 ✅ | 34 ✅ | 54 ✅ | ✅ | arrowtips |
| +4 | Dart tips | 1 | 10 | 5 | 19 | 34 | 54 | ✅ | dart tips |
| +5 | Sabre | 2 | 1 | 6 | 20 | 35 | 55 | ✅ | scimitar |
| +5 | Spear | 1 + 1 logs | 1 | 6 | 20 | 35 | 55 | ✅ | spear |
| +6 | Helm | 2 | 1 | 7 ✅ | 21 ✅ | 36 ✅ | 56 ✅ | ✅ | full helm |
| +6 | Longsword | 2 | 1 | 7 | 21 | 36 | 56 | ✅ | longsword |
| +6 | Crossbow limbs | 1 | 1 | 7 | 21 | 36 | 56 | ✅ | limbs |
| +6 | Javelin heads | 1 | 5 | 7 | 21 | 36 | 56 | ✅ | javelin heads |
| +7 | Throwing knives | 1 | 5 | 8 | 22 | 37 | 57 | ✅ | knives |
| +8 | Shield | 3 | 1 | 9 ✅ | 23 ✅ | 38 ✅ | 58 ✅ | ✅ | sq shield |
| +9 | Warhammer | 3 | 1 | 10 | 24 | 39 | 59 | ✅ | warhammer |
| +10 | Battleaxe | 3 | 1 | 11 | 25 | 40 | 60 | ✅ | battleaxe |
| +11 | Platelegs | 3 | 1 | 12 ✅ | 26 ✅ | 41 ✅ | 61 ✅ | ✅ | platelegs |
| +11 | Plateskirt | 3 | 1 | 12 | 26 | 41 | 61 | ✅ | plateskirt |
| +11 | Chainbody | 3 | 1 | 12 | 26 | 41 | 61 | ✅ | chainbody |
| +12 | Kiteshield | 3 | 1 | 13 | 27 | 42 | 62 | ✅ | kiteshield |
| +13 | Greatsword (two-handed) | 3 | 1 | 14 | 28 | 43 | 63 | ✅ | 2h sword |
| +14 | Platebody | 5 | 1 | 15 ✅ | 29 ✅ | 44 ✅ | 64 ✅ | ✅ | platebody |

That is **16 new pieces per metal, 64 new items** for the four metals in the game now. The planned metals get the same
list when their regions arrive.

**Weapons (in, batch 1):** new melee weapons use the sword of the same metal scaled by kind (attack ×, strength ×,
ticks per swing): mace 0.9/1.05/4, sabre 1.1/1.05/4, spear 1.1/1.25/5, longsword 1.2/1.25/5, warhammer 0.9/1.35/5,
battleaxe 1.15/1.45/5, greatsword 1.5/1.65/6 and two-handed (it takes your shield off). Swing speed counts in tap-to-fight
combat; action combat (`js/combat.js`) still swings everything at sword speed until the weapon-feel pass, which also
brings the special feel from `PROGRESSION.md` §0.2 (mace stun, wide swings, spear reach) and the animations.
Darts, javelins and throwing knives go in the ammo slot and are thrown with empty hands; crossbows fire bolts only,
bows arrows only. They use today's bow pose and arrow flight until their own animations land.

### 1c. Anvil: one-off pieces

| Lvl | Item | Inputs | XP | Status | Feeds | OSRS item |
|---|---|---|---|---|---|---|
| 1 | Nails ×15 | bronze bar | 12.5 | ✅ | Construction | nails |
| 1–17 | Needle, knife, chisel, tinderbox, trowel, spade, saw, tinker's tools, shears, blowpipe, lockpicks, harpoon, lobster cage | (as now) | | ✅ | tools | |
| 5 | Bronze wire ×4 | bronze bar | 12.5 | ✅ | Tinkering (springs), lobster cages | bronze wire |
| 8 | Baking tin | bronze bar | 12.5 | ✅ | Cooking (cakes) | cake tin |
| 17 | Roasting spit | iron bar | 25 | ✅ | Cooking: roast meats on a fire | iron spit |
| 19 | Nails ×25 | iron bar | 25 | ✅ | | |
| 26 | Lantern frame | iron bar | 25 | ✅ | Glassblowing: oil lantern | oil lantern frame |
| 34 | Nails ×35 | steel bar | 37.5 | ✅ | Construction | steel nails |
| 36 | Steel studs | steel bar | 37.5 | ✅ | Leatherworking: studded armour | steel studs |
| 49 | Hooded lantern frame | steel bar | 37.5 | ✅ | Glassblowing: hooded lantern | bullseye lantern |

Skipped on purpose: cannonballs (no cannon), claws and keel parts (quest items), gold helmet and gold bowl (quest).

---

## 2. Cooking

### 2a. What exists ✅
Shrimp 1, chicken 1, beef 1, rabbit 1, fried egg 1, stewed berries 1, mushroom 5, mushroom skewer 6, grouse 12,
oyster 12, trout 15, salmon 25, chanterelle stew 28, lobster 40, swordfish 45.

### 2b. New: kitchen basics (from Farming, Husbandry and Masonry)
These open the OSRS bread/pie/cake/pizza families. Milk comes from Husbandry ✅ (milk pail), barley from Farming ✅,
eggs from Husbandry ✅. A new **butter churn** station and the millstone ✅ (Masonry) do the grinding and churning.

| Lvl | Item | Inputs | Station | XP | Heals | Status | OSRS item |
|---|---|---|---|---|---|---|---|
| 1 | Barley flour | 2 barley | mill (millstone) | 2 | — | ✅ | pot of flour |
| 1 | Bread dough | flour + vial/pail of water | range (prep) | 1 | — | ✅ | bread dough |
| 1 | Bread | bread dough | range | 40 | 5 | ✅ | bread |
| 7 | Pie shell | bread dough + pie dish (Pottery) | range (prep) | 1 | — | ✅ | pie shell |
| 21 | Cream | milk pail | churn | 18 | 1 | ✅ | pot of cream |
| 38 | Butter | milk pail | churn | 40.5 | — | ✅ | pat of butter |
| 48 | Cheese | milk pail | churn | 64 | 2 | ✅ | cheese |

**In (batch 4):** there is no churn or mill station yet, so milling, mixing and churning happen at the range (the
kitchen). Water comes from the **wells**, which now fill an empty pail or a bowl. Pails, flour pots and the baking tin
come back once a recipe is made. Bread dough is flour + a pail of water (no vial).

### 2c. New: pies (two bites each, like OSRS; skill pies give a small boost)

| Lvl | Item | Filling | XP | Heals ×2 | Boost | Status | OSRS item |
|---|---|---|---|---|---|---|---|
| 10 | Bramble pie | berries | 78 | 5+5 | — | ✅ | redberry pie |
| 20 | Beef pie | cooked beef | 110 | 6+6 | — | ✅ | meat pie |
| 30 | Crab-apple pie | crab apple | 130 | 7+7 | — | ✅ | apple pie |
| 34 | Hedgerow pie | hazelnuts + berries + crab apple | 138 | 6+6 | +3 Farming | ✅ | garden pie |
| 47 | Fisher's pie | cooked trout + cooked salmon | 164 | 6+6 | +3 Fishing | ✅ | fish pie |
| 52 | Moonleaf pie | moonleaf + honeybloom | 180 | 6+6 | +4 Herblore | ✅ | botanical pie |
| 60 | Chanterelle pie | chanterelle + butter | 200 | 8+8 | +4 Leatherworking | ✅ | mushroom pie |
| 70 | Captain's pie | halibut + lobster | 210 | 8+8 | +5 Fishing | 🗺️ halibut | admiral pie |
| 73 | Ember pie | ember root + emberfungus | 220 | 10+10 | +4 Fletching | ✅ | dragonfruit pie |
| 85 | Hunter's pie | salamander steak + boar | 240 | 11+11 | +4 Ranged, +5 Slayer | 🗺️ | wild pie |
| 95 | Starfall pie | starflower + snow lotus | 260 | 11+11 | +5 Agility | 🗺️ | summer pie |

### 2d. New: stews, bakes, flatbreads, cakes

| Lvl | Item | Inputs | XP | Heals | Status | OSRS item |
|---|---|---|---|---|---|---|
| 13 | Scrambled eggs | egg + butter + bowl | 50 | 5 | ✅ | scrambled egg |
| 25 | Hearty stew | cooked beef + wild mushroom + bowl of water | 117 | 11 | ✅ | stew |
| 31 | Fishcake | cooked trout + flour + egg | 100 | 11 | ✅ | fishcake |
| 35 | Cheese flatbread | dough + cheese | 143 | 7+7 | ✅ | plain pizza |
| 40 | Honey cake | flour + egg + milk + baking tin | 180 | 4×3 | ✅ | cake |
| 45 | Beef flatbread | cheese flatbread + cooked beef | 26 (+143) | 8+8 | ✅ | meat pizza |
| 50 | Honey-glazed cake | honey cake + honeycomb | 30 | 5×3 | ✅ | chocolate cake |
| 55 | Oyster flatbread | cheese flatbread + cooked oyster | 39 | 9+9 | ✅ | anchovy pizza |
| 60 | Ember curry | cooked beef + ember root + bowl of water | 280 | 19 | ✅ | curry |
| 65 | Orchard flatbread | cheese flatbread + crab apple + honeycomb | 45 | 11+11 | ✅ | pineapple pizza |

Pies are eaten in two bites (half a pie, then the dish comes back); cakes in three slices; flatbreads in two halves;
stews and eggs give the bowl back. Skill pies boost their skill for a while.

### 2e. New fish and meat (wait for Fishing and Hunter content)
The cooking level and xp for each catch already planned in `PROGRESSION.md` (Fishing table), matched to OSRS:

| Lvl | Food | XP | Heals | Status | OSRS match |
|---|---|---|---|---|---|
| 1 | Sprats | 40 | 4 | 🗺️ Fishing 5 | sardine/anchovy |
| 10 | Perch | 60 | 6 | 🗺️ Fishing 10 | mackerel/herring |
| 16 | Roast hare | 70 | 7 | ✅ (rabbit on a roasting spit) | roast rabbit |
| 18 | Crayfish | 75 | 7 | 🗺️ Fishing 15 | cod |
| 28 | Eel | 95 | 9 | 🗺️ Fishing 25 | slimy eel |
| 30 | Boar steak | 100 | 10 | 🗺️ Hunter 33 | larupia/graahk |
| 35 | Mackerel | 110 | 11 | 🗺️ Fishing 35 | rainbow fish/tuna |
| 50 | Halibut | 140 | 15 | 🗺️ Fishing 62 | monkfish |
| 55 | Pike-carp | 150 | 16 | 🗺️ Fishing 55 | swordtip squid |
| 66 | Ice cod | 175 | 18 | 🗺️ | haddock |
| 70 | Salamander steak | 180 | 18 | 🗺️ | kyatt |
| 75 | Ember eel | 200 | 19 | 🗺️ | yellowfin |
| 82 | Marlin | 211 | 21 | 🗺️ | sea turtle |
| 88 | Glassfin | 215 | 22 | 🗺️ | dark crab |
| 94 | Trench angler | 230 | 23 | 🗺️ | anglerfish/manta |

Skipped: OSRS potatoes, sweetcorn and onions (we have no such crops; see §11 if you want them), wines and ales
(Brewing ✅ already covers them), gnome cooking (too OSRS-specific).

---

## 3. Fletching (knife at the fletching spot)

| Lvl | Item | Inputs | Makes | XP | Status | OSRS item |
|---|---|---|---|---|---|---|
| 1 | Arrow shafts | logs | 15 | 5 | ✅ | |
| 1 | Headless arrows | shaft + feather | 1 (×15) | 1 | ✅ | |
| 1/15/30/45 | Bronze/iron/steel/moonsilver arrows | headless + tips | 1 (×15) | 1.3/2.5/5/7.5 | ✅ | |
| 5–70 | Short and long bows, normal → yew | logs | 1 | (as now) | ✅ | bows (one step here, no stringing) |
| 15 | Arrow shafts | oak logs | 30 | 10 | ✅ | |
| 30 | Arrow shafts | willow logs | 45 | 15 | ✅ | |
| 45 | Arrow shafts | maple logs | 60 | 20 | ✅ | |
| 60 | Arrow shafts | yew logs | 75 | 25 | ✅ | |
| 3/17/32/47 | Bronze/iron/steel/moonsilver javelins | javelin shaft + heads | 1 (×5) | 1/2/5/8 | ✅ | javelins |
| 3 | Javelin shafts | logs | 15 | 5 | ✅ | javelin shaft |
| 9 | Crossbow stock | logs | 1 | 6 | ✅ | wooden stock |
| 9 | Bronze crossbow | stock + bronze limbs + crossbow string | 1 | 18 | ✅ | bronze crossbow |
| 9 | Bronze bolts | bolt tips + feather | 1 (×10) | 0.5 | ✅ | bronze bolts |
| 10/22/37/52 | Bronze/iron/steel/moonsilver darts | dart tips + feather | 1 (×10) | 1.8/3.8/7.5/11.2 | ✅ | darts |
| 11 | Opal-tipped bolts | bronze bolts + opal bolt tips | 1 (×10) | 1.6 | ✅ | opal bolts |
| 24 | Oak crossbow stock | oak logs | 1 | 16 | ✅ | oak stock |
| 26 | Jade-tipped bolts | iron bolts + jade tips | (×10) | 2.4 | ✅ | jade bolts |
| 39 | Willow crossbow stock | willow logs | 1 | 22 | ✅ | willow stock |
| 39 | Iron crossbow | oak stock + iron limbs + string | 1 | 66 | ✅ | iron crossbow |
| 39 | Iron bolts | iron bolt tips + feather | (×10) | 1.5 | ✅ | |
| 43 | Silver bolts | silver bolt tips + feather | (×10) | 2.5 | ✅ (extra damage to the restless dead, a Warding link) | silver bolts |
| 46 | Steel crossbow | willow stock + steel limbs + string | 1 | 81 | ✅ | |
| 46 | Steel bolts | steel bolt tips + feather | (×10) | 3.5 | ✅ | |
| 48 | Topaz-tipped bolts | steel bolts + topaz tips | (×10) | 3.9 | ✅ | topaz bolts |
| 69 | Yew crossbow stock | yew logs | 1 | 50 | 🗺️ (for the later metals) | yew stock |
| 54 | Maple crossbow stock | maple logs | 1 | 32 | ✅ | maple stock |
| 54 | Moonsilver crossbow | maple stock + moonsilver limbs + string | 1 | 96 | ✅ | mithril crossbow |
| 54 | Moonsilver bolts | tips + feather | (×10) | 5 | ✅ | |
| 56/58 | Sapphire/emerald-tipped bolts | moonsilver bolts + tips | (×10) | 4.7/5.5 | ✅ | |
| 63/65 | Ruby/diamond-tipped bolts | tidesteel bolts + tips | (×10) | 6.3/7 | 🗺️ | |
| 71 | Starstone-tipped bolts | starmetal bolts + tips | (×10) | 8.2 | 🗺️ | dragonstone bolts |
| 61–90 | Emberite → aetherite arrows, darts, bolts, crossbows | | | | 🗺️ | adamant → dragon |
| 80/85 | Ember oak short/long bow | ember oak logs | 1 | 83/91.5 | 🗺️ | magic bows |
| 92 | Heartwood bow | heartwood logs | 1 | 250 | 🗺️ | (capstone) |

**Bolt tips from gems** are cut at the gem bench (§6): one gem gives 12 tips, like OSRS.
**Wooden shields** stay with Woodworking (the saw trade, §5e), not Fletching.

---

## 4. Herblore (mixing bench, pestle and mortar)

### 4a. What exists ✅ (with the OSRS potion each one stands for)
Mending draught 1 (heal), keen tonic 5 (attack potion), green-thumb tonic 10, ox tonic 12 (strength potion),
steady-hand 14, nimble 18 (agility potion), barkskin 20 (defence potion), clear-eye 24, spirit draught 28
(prayer potion), deep-breath 32, hawkeye 34 (ranging potion), delver's 38, sage 40 (magic potion),
silver-tongue 44, mending brew 47 (saradomin-brew-like heal), ember elixir 55 (super combat).

### 4b. New

| Lvl | Potion | Herb + secondary | XP | Effect | Status | OSRS potion |
|---|---|---|---|---|---|---|
| 8 | Hearthleaf tea | wild herb + berries + vial (no pestle) | 40 | heals 5, cures a cough (later: sickness) | ✅ | guthix rest |
| 22 | Restoring draught | moonleaf + spider eggs (new cave spider drop) | 62.5 | restores lowered combat stats | ✅ | restore potion |
| 26 | Second-wind tonic | moonleaf + honeycomb | 67.5 | +15% run energy | ✅ | energy potion |
| 36 | Battle tonic | moonleaf + ground fang | 84 | +Attack and Strength (small) | ✅ | combat potion |
| 45 | Greater keen tonic | bloodthistle + wild mushroom | 100 | +Attack (big) | ✅ | super attack |
| 50 | Angler's tonic | bloodthistle + seaweed | 112.5 | +3 Fishing | ✅ | fishing potion |
| 52 | Greater second wind | bloodthistle + honeycomb | 117.5 | +20% run energy | ✅ | super energy |
| 53 | Tracker's tonic | bloodthistle + fox fur | 120 | +3 Hunter | ✅ | hunter potion |
| 55 | Greater ox tonic | bloodthistle + hazelnuts | 125 | +Strength (big) | ✅ | super strength |
| 60 | Blade poison | mistbloom + ground fang | 137.5 | poisons a weapon | 🗺️⚙️ (poison) | weapon poison |
| 63 | Full restore | mistbloom + spider eggs | 142.5 | restores all skills and prayer | 🗺️ | super restore |
| 66 | Greater barkskin | mistbloom + crab apple | 150 | +Defence (big) | 🗺️ | super defence |
| 66 | Frost ward | snowcap + ice cod | 155 | cold resistance (FM) | 🗺️ | antidote+ |
| 69 | Fire ward | fire lily + cinder scale | 157.5 | fire-breath and lava resistance (CP) | 🗺️ | antifire |
| 72 | Greater hawkeye | fire lily + feather | 162.5 | +Ranged (big) | 🗺️ | ranging potion |
| 76 | Greater sage | fire lily + honeybloom | 172.5 | +Magic (big) | 🗺️ | magic potion |
| 77 | Long-stride draught | greater second wind + crystal shard | 102 | slows run drain | 🗺️ | stamina |
| 78 | Berserker's draught | snowcap + ember root | 175 | +Atk/Str, −Def/HP | 🗺️ | zamorak brew |
| 81 | Healer's brew | snowcap + bird's nest | 180 | heals a lot, −offence | 🗺️ | saradomin brew |
| 88 | Antivenom | star moss + fang | 200 | cures venom | 🗺️⚙️ | anti-venom |
| 90 | Warlord's elixir | star moss + the three greater tonics | 150 | big Atk/Str/Def | 🗺️ | super combat |
| 92 | Elixir of Ages | deep coral bloom + ... | 220 | all skills +3 | 🗺️ | (PROGRESSION capstone) |

New secondaries: **ground fang** (fang + pestle, 1 xp) and **spider eggs** (cave spider drop).

---

Ground fang (fang crushed with the pestle, 1 xp) and spider eggs (cave spider drop, 30%) are in. Drinks can now give run energy back and clear lowered stats.

## 5. "Crafting", split by trade

### 5a. Leatherworking (leatherworking bench, needle)

| Lvl | Item | Inputs | XP | Status | OSRS item |
|---|---|---|---|---|---|
| 1 | Leather gloves | leather | 13.8 | ✅ | |
| 7 | Leather boots | leather | 16.3 | ✅ | |
| 9 | Leather cowl | leather | 18.5 | ✅ | |
| 11 | Leather bracers | leather | 22 | ✅ | leather vambraces |
| 14 | Leather chaps | leather | 27 | ✅ | |
| 18 | Leather body | leather | 35 | ✅ | |
| 22 | Fox-fur hat | 2 fox fur | 70 | ✅ | |
| 25 | Hardened leather | leather + tallow | 5 | ✅ | (tanner's hard leather) |
| 26 | Fox-fur cloak | 3 fox fur + wool cloth | 75 | ✅ (Hunter catch bonus later ⚙️) | camouflage gear |
| 28 | Hardened leather body | hardened leather | 35 | ✅ | hardleather body |
| 33 | Badger-fur gloves | 2 badger fur | 60 | ✅ | kebbit gloves |
| 35 | Navigator's hat | 2 leather + sailcloth | 70 | ✅ | |
| 36 | Badger-fur vest | 3 badger fur | 130 | ✅ | |
| 40 | Explorer's hat | 3 leather + sherd | 80 | ✅ | |
| 41 | Hardened leather shield | 2 hardened leather + wooden shield + 15 nails | 70 | ✅ | hard leather shield |
| 41 | Studded body | leather body + steel studs | 40 | ✅ | studded body |
| 44 | Studded chaps | leather chaps + steel studs | 42 | ✅ | studded chaps |
| 45 | Cinderscale boots | 6 cinder scale | 30 | ✅ | snakeskin boots |
| 47 | Cinderscale bracers | 8 cinder scale | 35 | ✅ | snakeskin vambraces |
| 48 | Cinderscale hood | 5 cinder scale | 45 | ✅ | snakeskin bandana |
| 51 | Cinderscale chaps | 12 cinder scale | 50 | ✅ | snakeskin chaps |
| 53 | Cinderscale body | 15 cinder scale | 55 | ✅ | snakeskin body |
| 56 | Cinderscale shield | 2 cinder scale + wooden shield + 15 nails | 100 | ✅ | snakeskin shield |
| 38–44 | Boarhide bracers / chaps / body | bristleboar hide 1/2/3 | 50–110 | 🗺️ Hunter 33 | yak-hide / hunter gear |
| 48–54 | Fenlurker bracers / chaps / body / shield | fenlurker scale 1/2/3/2 | 60–150 | 🗺️ Slayer 35 | (between) |
| 57–63 | Salamander-hide bracers / chaps / shield / body | hide 1/2/2/3 | 62/124/124/186 | 🗺️ CP | green dragonhide |
| 66–71 | Frost elk bracers / chaps / shield / body | | 70/140/140/210 | 🗺️ FM | blue d'hide |
| 73–77 | Ashdrake bracers / chaps / shield / body | | 78/156/156/234 | 🗺️ CP Slayer | red d'hide |
| 79–84 | Glassback bracers / chaps / shield / body | | 86/172/172/258 | 🗺️ SW | black d'hide |
| 86–90 | Deepscale set | | | 🗺️ DD | (capstone) |

**Decided:** studded leather at OSRS's 41/44 (not 32 as `PROGRESSION.md` had), so steel studs (Smithing 36) come first.

**In (batch 2):** bracers and the studded and cinderscale pieces add Ranged accuracy as well as Defence. Studded and
cinderscale need Ranged 20/30 (and Defence) to wear; hardened leather body and shield need Defence 10/20. There is no
oak shield in the game, so the cinderscale shield uses a wooden one.

### 5b. Gemcutting (gem bench, chisel)
Cutting is complete for the gems we have ✅ (opal 1, jade 8, topaz 14, sapphire 20, emerald 27, ruby 34, diamond 43,
starstone 55). Pendants on linen thread ✅ (10–62) stay as the no-metal starter line. New:

| Lvl | Item | Inputs | Makes | XP | Status | OSRS item |
|---|---|---|---|---|---|---|
| 11 | Opal bolt tips | opal | 12 | 1.5 | ✅ | opal bolt tips |
| 26 | Jade bolt tips | jade | 12 | 2.4 | ✅ | |
| 48 | Topaz bolt tips | topaz | 12 | 3.9 | ✅ | |
| 56/58 | Sapphire/emerald bolt tips | gem | 12 | 4/5.5 | ✅ | |
| 63/65 | Ruby/diamond bolt tips | gem | 12 | 6.3/7 | 🗺️ (no bolts to tip until tidesteel) | |
| 71 | Starstone bolt tips | starstone | 12 | 8.2 | 🗺️ (no bolts to tip until tidesteel) | dragonstone tips |
| 62/68/80/90 | Cut firegarnet / frost pearl / voidstone / heartgem | uncut | 1 | 152/167/185/200 | 🗺️ | onyx / zenyte |

### 5c. Jewellery (jeweller's bench, Gemcutting skill)
Needs silver and gold bars (§1a). Rings, necklaces, bracelets and amulets, one gem each, as in OSRS. Amulets are
strung with a ball of yarn in the same step. Until Magic gets its enchanting spells (planned, Magic 41–60), each
piece gives a small stat bonus and sells well to the trading posts.

**Silver line (for the soft gems):**

| Lvl | Item | XP | | Lvl | Item | XP |
|---|---|---|---|---|---|---|
| 1 | Opal ring | 10 | | 27 | Opal amulet | 55 |
| 13 | Jade ring | 32 | | 29 | Jade bracelet | 60 |
| 16 | Opal necklace | 35 | | 32 | Topaz necklace | 70 |
| 16 | Topaz ring | 35 | | 34 | Jade amulet | 70 |
| 22 | Opal bracelet | 45 | | 38 | Topaz bracelet | 75 |
| 25 | Jade necklace | 54 | | 45 | Topaz amulet | 80 |

**Silver, other:**

| Lvl | Item | Inputs | XP | Status | Feeds | OSRS item |
|---|---|---|---|---|---|---|
| 16 | Silver sigil | silver bar | 50 | ✅ | Prayer (§10), worn on the neck | holy symbol |
| 18 | Silver sickle | silver bar | 50 | ✅ | Foraging and Mycology tool (+1 per pick sometimes) | silver sickle |
| 21 | Silver bolt tips ×10 | silver bar | 50 | ✅ | Fletching silver bolts | silver bolts (unf) |
| 23 | Silver circlet | silver bar | 52.5 | ✅ | Runecraft circlets (§8) | tiara |

**Gold line:**

| Gem | Ring | Necklace | Bracelet | Amulet | XP (r/n/b/a) | OSRS |
|---|---|---|---|---|---|---|
| none (gold) | 5 | 6 | 7 | 8 | 15/20/25/30 | gold |
| Sapphire | 20 | 22 | 23 | 24 | 40/55/60/65 | sapphire |
| Emerald | 27 | 29 | 30 | 31 | 55/60/65/70 | emerald |
| Ruby | 34 | 40 | 42 | 50 | 70/75/80/85 | ruby |
| Diamond | 43 | 56 | 58 | 70 | 85/90/95/100 | diamond |
| Starstone | 55 | 72 | 74 | 80 | 100/105/110/150 | dragonstone |
| Firegarnet 🗺️ | 67 | 82 | 84 | 90 | 115/120/125/165 | onyx |
| Heartgem 🗺️ | 89 | 92 | 95 | 98 | 150/165/180/200 | zenyte |

Plus a **gold circlet** at 42 (35 xp), for the stronger rune circlets.

**In (batch 3):** the silver and gold lines above, the gold circlet, and the silver pieces. Until enchanting, rings give
strength, necklaces defence, bracelets (trinket slot) ranged accuracy, and amulets a little of everything plus magic.
Amulets are strung with a ball of yarn. Gemcutter Ottilie's lesson now hands over 3 silver and 2 gold bars, once only,
and says no more can be had until the mainland. The sigil's Prayer use, the sickle's Foraging bonus and silver bolts'
extra damage to the undead come later ⚙️. That is 12 silver + 24 gold pieces in the game
now, plus 8 later.

### 5d. Glassblowing (glass bench, blowpipe)
Existing ✅: glass bead 1, vial 6, bottle 12, lens 20, float 28, star lens 36, orb 46, stained glass 55, crystal vase 65.

| Lvl | Item | Inputs | XP | Status | Feeds | OSRS item |
|---|---|---|---|---|---|---|
| 1 | Drinking glass | molten glass | 17.5 | ✅ | Brewing (serve a pint: sells for more) | beer glass |
| 4 | Candle lantern | molten glass, then + tallow candle | 19 | ✅ | a light you can carry (Candlemaking link) | candle lantern |
| 16 | Specimen jar | molten glass | 30 | ✅ | Hunter: bug-catching (§9) | butterfly/impling jar |
| 26 | Oil lantern | molten glass + lantern frame (Smithing) + tallow | 50 | ✅ | brighter light, lasts longer | oil lantern |
| 42 | Fishbowl | molten glass | 42.5 | ✅ | Construction decoration; holds a minnow | fishbowl |
| 49 | Hooded lantern | molten glass lens + hooded frame (Smithing 49) | 55 | ✅ | a beam of light for caves (Spelunking) | bullseye lantern |
| 70/80/90 | Starglass lens, crystal orb, the Great Lens | | | 🗺️ | (already planned) | light orb |

Lighting any lantern with a tinderbox gives no xp, like OSRS.

Done: lanterns never gutter out in caves (candle, oil and hooded lanterns are tried first). Brightness and the beam are not modelled yet; the specimen jar waits for bug-catching (§9).

### 5e. Woodworking (woodworking bench, saw)
Existing ✅: wooden shield 1, reed pipe 3, lute body 14, lute 18, box trap 24, fiddle body 28, fiddle 32, harp frame 42,
harp 48. New, mapped from OSRS's fletched shields and basket-weaving:

| Lvl | Item | Inputs | XP | Status | OSRS item |
|---|---|---|---|---|---|
| 12 | Noose pole | logs + linen thread | 20 | ✅ | noose wand |
| 14 | Teasing stick | logs | 10 | ✅ | teasing stick |
| 27 | Oak shield | 2 oak logs | 50 | ✅ | oak shield |
| 36 | Willow basket | 3 willow logs | 56 | ✅ | basket (Farming produce) |
| 42 | Willow shield | 2 willow logs | 83 | ✅ | willow shield |
| 57 | Maple shield | 2 maple logs | 116.5 | ✅ | maple shield |
| 72 | Yew shield | 2 yew logs | 150 | ✅ | yew shield |
| 87/92 | Ember oak / starwood shields | | 183/216 | 🗺️ | magic / redwood shield |

Done: shields need Defence 10/20/30/40 and give 3/4/6/8 defence. Noose pole and teasing stick wait for the Hunter tools (§9).

### 5f. Weaving and spinning (spinning wheel, loom)
Existing ✅: yarn 1, linen thread 10, instrument strings 14, silk strings 42; wool cloth 1, caps and gloves 6, net 8,
linen cloth 12, apprentice set 15–22, scarf 18, sailcloth 25, rug 33, linen robe 40, stargazer's hat 45, tapestry 52,
silk cloth 60.

| Lvl | Item | Inputs | Station | XP | Status | Feeds | OSRS item |
|---|---|---|---|---|---|---|---|
| 10 | Sinew string | cow sinew (new: beef on a fire, Cooking 1) | wheel | 15 | ✅ | Fletching crossbows | crossbow string |
| 20 | Rope | 3 linen thread | wheel | 25 | ✅ | Sailing, Agility shortcuts, Spelunking | rope |
| 21 | Sack | 4 linen thread | loom | 38 | ✅ | Farming produce sacks | empty sack |
| 24 | Bug net | 3 linen thread + logs | loom | 30 | ✅ | Hunter (§9) | butterfly net |
| 26 | Drift net | 2 linen cloth | loom | 55 | ✅ | Fishing/Diving (catches shrimp while you dive) | drift net |
| 40+ | Silk / mistweave / star-silk / tidecloth robes | | loom | | 🗺️ | (already planned) | splitbark etc. |
| 73 | Cotton cloth | 2 cotton yarn | loom | 132 | 🗺️ cotton (Farming 40) | bolt of cotton |

Done: the sinew string came in with Smithing (spin_cb_string). Bug net and drift net are made; catching with them waits for §9 and Diving.

### 5g. Pottery (Masonry, at the masonry bench)
Decided: **Masonry owns pottery.** Pots are shaped and fired at the masonry bench, no new stations. Two **clay rocks**
(Mining 1) are in the island mine, and **soft clay** is clay + a pail of water (the pail comes back). The xp below is shaping and firing added together, given in one step.

| Lvl | Item | Shape + fire XP | Status | Feeds | OSRS item |
|---|---|---|---|---|---|
| 1 | Clay pot | 6.3 + 6.3 | ✅ | Cooking (flour pot), Herblore | pot |
| 3 | Clay cup | 8.5 + 8.5 | ✅ | Brewing | cup |
| 7 | Pie dish | 15 + 10 | ✅ | Cooking pies | pie dish |
| 8 | Bowl | 18 + 15 | ✅ | Cooking stews | bowl |
| 19 | Plant pot | 20 + 17.5 | ✅ | Farming tree saplings | plant pot |
| 25 | Pot lid | 20 + 20 | ✅ | Cooking (preserves) | pot lid |
| 32 | Clay jug | 25 + 25 | ✅ | Brewing, Cooking water | (ours) |
| 40 | Roof tile ×4 | 30 + 30 | ✅ | Construction (relic item ✅ exists) | (ours) |

---

## 6. Firemaking
Logs ✅ normal 1, oak 15, willow 30, maple 45, yew 60. Planned 🗺️ (`PROGRESSION.md`): hazel 35, mistbark 50, pine 55,
ember oak 70, rimewood 78, starwood 85, heartwood 92, with OSRS-like xp (teak 105 → hazel, mahogany 157.5 → pine,
magic 303.8 → ember oak, redwood 350 → starwood).

New, mapped from OSRS's pyre logs:

| Lvl | Item | Inputs | XP | Status | Feeds |
|---|---|---|---|---|---|
| 5 | Pyre logs | logs + tallow (Candlemaking) | 50.5 on burning | ✅ | Burn with bones: Prayer xp as if offered at an altar |
| 20 | Oak pyre logs | oak logs + tallow | 70 | ✅ | |
| 35 | Willow pyre logs | willow logs + tallow | 100 | ✅ | |
| 50 | Maple pyre logs | maple logs + tallow | 175 | ✅ | |
| 65 | Yew pyre logs | yew logs + tallow | 225 | ✅ | |
| 1 | Torch | logs + tallow | 0 | ✅ | a light for caves, burns out |

Done: pyre logs and torches (2 per log) are made at the rendering pot. Tap pyre logs and pick Light-pyre: one bone (big bones first) burns for twice its bury xp, plus the Firemaking xp. Torches are the last light tried and burn down like candles.

---

## 7. Prayer
OSRS Prayer makes nothing itself. The craftable side, mapped:

| Lvl | Item | Where | Status | OSRS item |
|---|---|---|---|---|
| 1 / 55 | Altar candle, beeswax candle | (Candlemaking ✅) | ✅ | — |
| 16 | Silver sigil | jeweller's bench (§5c); blessed at an altar (Prayer 16) for +bonus | ✅ | holy symbol |
| 5–65 | Pyre logs | Firemaking (§6) | ✅ | pyre logs |
| — | Bone dust | bones + pestle; scattered for half bury xp, and a Farming compost | ✅ | bonemeal |
| 30s+ | Boar / salamander / elk / wyrm bones | drops | 🗺️ | bones tiers |

Done: bone dust at the mixing bench (bones → 1, big bones → 3); Scatter gives 2.25 xp each, and it goes into rich compost.

---

## 8. Runecraft
Runes ✅: gale 1, spirit 2, tide 5, stone 9, ember 14, storm 27, weave 44. Planned in `PROGRESSION.md` 🗺️: wild 35,
grove 44, way 54, soul 65, star 77, deep 90 (OSRS body/cosmic/chaos/nature/law/death/blood/soul shape).

Craftables (runic workbench):

| Lvl | Item | Inputs | XP | Status | OSRS item |
|---|---|---|---|---|---|
| 1–14 | Gale/spirit/tide/stone/ember circlet | silver circlet + 1 matching rune, at that altar | 25–37.5 | ✅ | air–fire tiaras |
| 27/44 | Storm/weave circlet | gold circlet + rune | 45/52.5 | ✅ | cosmic/nature tiara |
| 30 | Staff of gales | oak staff + 30 gale + sapphire | 75 | ✅ | air battlestaff |
| 40 | Staff of embers | oak staff + 30 ember + ruby | 100 | ✅ | fire battlestaff |
| 34 | Staff of tides | oak staff + 30 tide + pearl | 85 | ✅ | water battlestaff |
| 37 | Staff of stones | oak staff + 30 stone + jade | 90 | ✅ | earth battlestaff |
| 54 | Storm orb staff | maple staff (Fletching, new 45) + glass orb + 20 storm | 112.5 | ✅ | (orb battlestaves) |
| 62 | Weave orb staff | maple staff + glass orb + 20 weave | 125 | ✅ | |

A worn circlet gives +1 rune now and then at its altar. (OSRS tiaras open the altar instead: our altars are open
already.) New in Fletching for the orb staves: **maple staff** at 45 (maple logs, 45 xp).

Done: carry a plain circlet and the matching rune to an altar and pick Bind-circlet. Wearing a bound circlet while binding gives about one rune more for every 8 essence. Maple staff (Fletching 45) is in, and so are the tide and stone staves and the storm and weave orb staves.

---

## 9. Hunter
Traps ✅: snare (Fletching 3), box trap (Woodworking 24). Gear and kit mapped from OSRS:

| Lvl | Item | Made by | Status | OSRS item |
|---|---|---|---|---|
| 12 | Noose pole | Woodworking (§5e) | ✅ made, ⚙️ use later | noose wand |
| 14 | Teasing stick | Woodworking | ✅ made, ⚙️ pit traps later | teasing stick |
| 16 | Specimen jar | Glassblowing (§5d) | ✅ made, ⚙️ bug catching later | jar |
| 24 | Bug net | Weaving (§5f) | ✅ made, ⚙️ later | butterfly net |
| 26 | Fox-fur cloak | Leatherworking (§5a) | ✅ | camouflage gear |
| 33 | Badger-fur gloves | Leatherworking | ✅ | gloves of silence |
| 45 | Cinderscale set | Leatherworking | ✅ | snakeskin / hunter gear |
| — | Fur pouch | Leatherworking: 4 fox fur, then + 3 badger fur | ⚙️ later (needs extra carry space) | fur pouches (carry extra) |

Bug catching (net + jar, a Hunter 15–60 strand like OSRS butterflies) would be new game code; the gear can come first.

Done: all the gear is made (in the earlier batches). Using it (tracking, pit traps, bug catching, fur pouches) is new game code for later.

---

## 10. Construction
Planks ✅: plank 1, oak 15, maple 40 (maple now at the sawhorse too). Later 🗺️: hazel 35, pine 55, ember 70, rimewood 78, star 85, heartwood 92.

Existing furniture ✅: chairs/benches, tables, larders, hearths, workbenches, altars, portals, pool, nightstand.
New families, three wood tiers each, mapped from OSRS rooms:

| Family | Plank / Oak / Maple levels | Materials (plank tier) | Status | OSRS family |
|---|---|---|---|---|
| Bookcase | 4 / 29 / 45 | 4 planks + 4 nails | ✅ | bookcase |
| Bed | 20 / 30 / 40 | 3 planks + 3 nails + 2 wool cloth | ✅ | beds |
| Wardrobe | 27 / 39 / 51 | 3 planks + 3 nails | ✅ | wardrobes |
| Chest | 10 / 25 / 46 | 2 planks + 2 nails + 1 iron bar | ✅ | treasure chests |
| Rug | 13 / 33 / 53 | woven rug (Weaving ✅) | ✅ | rugs |
| Curtains | 18 / 38 / 54 | 3 planks + 2 linen cloth | ✅ | curtains |
| Lectern | 40 / 47 / 57 | 5 planks + 2 nails + ink | ✅ (scrolls at home later) | lecterns |
| Armour stand | 28 / 44 / 55 | 3 planks + 2 steel bars | ✅ | armour stand |
| Tool rack | 15 / 35 / 50 | 2 planks + 2 nails | ✅ (storing tools later) | tool stores |
| Repair stand | 45 / 52 / 60 | 3 planks + 2 iron bars | ✅ | repair bench |

Done: every piece is made at your crafting bench and set down in the building yard, like the bench and chair. XP is about 30 / 62 / 105 per plank by wood, plus a little for cloth, bars and ink. Beds give a rest (heals 2/3/4). Rugs are Woven / Fringed / Grand (woven rugs, wool cloth, silk cloth). The bench menu has tabs: Parlour, Bedroom, Study, Workshop. Chests, tool racks, lecterns, armour and repair stands are for show for now; storage, scrolls and repairs come later.

Rooms beyond these (study 40, workshop 55, bard's hall 65...) are already in `PROGRESSION.md`.

---

## 11. Farming
OSRS Farming's made items, mapped:

| Item | Made at | Status | OSRS item |
|---|---|---|---|
| Compost | compost heap: 3 berries, seaweed or wild mushrooms | ✅ | compost |
| Rich compost | compost heap: compost + 2 bone dust + bird's nest (Farming 25) | ✅ | supercompost |
| Plant pot + sapling | Pottery plant pot + soil + seed | 🔜⚙️ (tree patches, Farming 15+) | plant pot / seedling |
| Sack / basket of produce | Weaving sack / Woodworking basket | ✅ made, ⚙️ filling later | sacks, baskets |
| Scarecrow | Woodworking 23: 2 logs + 3 barley + a wool cap | ✅ (a yard piece) | scarecrow |

**Optional:** an allotment ladder (potato 1, onion 5, cabbage 7, sweetcorn 20) would open OSRS's potato and
onion dishes in Cooking. It is not in this plan unless you want it.

Done: the compost heaps on the farm are now make stations. Carry compost when you plant and it is dug in: +2 harvests, or +4 for rich compost. Saplings in plant pots wait for tree patches.

---

## 12. What this adds up to

| Skill | New now (🔜) | Later (🗺️) |
|---|---|---|
| Smithing | ~76 (64 metal pieces, silver/gold bars, 10 one-offs) | 4 metals × 26 pieces |
| Cooking | ~30 | ~16 |
| Fletching | ~35 | ~20 |
| Herblore | 9 + 2 secondaries | ~13 |
| Leatherworking | 17 | ~25 |
| Gemcutting (bolt tips) | 8 | 4 cuts |
| Jewellery | 37 | 8 |
| Glassblowing | 6 | 3 |
| Woodworking | 6 | 2 |
| Weaving | 5 | 4 |
| Pottery | 8 + clay | — |
| Firemaking | 6 | 7 logs |
| Runecraft | 11 | per new altar |
| Hunter | 1 (fur pouch; the rest is counted above) | — |
| Construction | 30 (10 families × 3) | per new plank |
| Farming | 5 | — |

---

## 13. Icons
Reused as tinted templates (no new drawing): dagger, axe, sword, helm, shield, legs, body, gloves, boots, tips, arrow,
bow, vial, bar, ore, hide, plank, staff, amulet, bread, apple, shroom, tankard, cloth, yarn, lens, orb, lantern, candle,
bones, seed, nails, gem.

New 24×24 templates needed (each one tints per metal, gem or wood):
- **Metal:** mace, sabre, longsword, greatsword, battleaxe, warhammer, spear, chainbody, kiteshield, plateskirt,
  gauntlets (or gloves tinted), sabatons (or boots tinted), bolt tips, dart tips, javelin heads, throwing knife,
  crossbow limbs, wire, studs, spit, baking tin, lantern frame.
- **Ranged:** crossbow, bolts, dart, javelin, stock.
- **Jewellery:** ring, necklace, bracelet, circlet, sigil, sickle.
- **Food:** flour, dough, pie shell, pie (filling colour), flatbread, cake, cheese, butter, cream, bowl of stew, fishcake.
- **Other:** pot, cup, pie dish, bowl, plant pot, jug, clay; jar, drinking glass, fishbowl; rope, sack, bug net,
  basket; pyre logs, torch; noose pole, teasing stick; compost.

About 60 new templates. They live in `mock/icons/` parts and are built by `tools/build-icons.sh`, so batches that add
icons will touch `mock/icons/` (which normally stays uncommitted): see question 5.

## 14. Decisions (answered before any data went in)
1. **Silver and gold:** one silver rock and one gold rock in the island mine. They cannot be mined on the island: the
   mining coach says what they are for and that the veins wait for the mainland. The jeweller's opening lesson hands
   over a few silver and gold bars to learn with and says the same. ✅ rocks, bars, smelting and coach lines are in.
2. **Pottery:** Masonry owns it, at the masonry bench, with a clay rock (§5g).
3. **New weapons:** all of them now, melee and ranged (crossbows, bolts, darts, javelins, throwing knives), with scaled
   stats. Their own animations come later. ✅ in.
4. **Studded leather** at OSRS's 41/44.
5. **Icons:** the `mock/icons/` part files are committed with each batch.
6. **Batch order:** Smithing → Leatherworking → Jewellery and gem tips → Cooking → Herblore → Glass/Weaving/Woodworking
   → Fletching → Construction → Runecraft, Hunter, Farming, Firemaking, Prayer.
7. **Make menus:** a bench shows what you can make, plus locked recipes (greyed out) up to **15 levels** above your level.
   Anything further ahead stays hidden until you are within 15 levels of it (`makeShown` in `js/crafts.js`). ✅ in.
