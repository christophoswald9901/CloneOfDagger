# Yarnbury

Item 19 of `docs/IMPROVEMENTS.md`: a new major place, modelled on a fault the user found in seed 0, west of the home country. A stream there kept its level where the land fell away and ran along the top of a steep bank with jagged, peaked walls, and the lanes climbed bare-earth humps to timber bridges over it.

Yarnbury (the user's working name, a stand-in like the others) is that place made on purpose:
- An old earthen fort in the inward bend of the raised stream.
- Inside it, the fair ground shared by four villages: booths, hurdle pens with sheep, an alehouse and a fair house.
- Below the bank, floated water meadows that the stream feeds as their main carrier.

## How major places are made (the user's rule, 2026-11-28)
- A new major point of interest is built in **a map of its own**, disconnected from the game world, and offered as **a start in New Game**. It is never laid over the generated map.
- Once it and its surroundings look right and feel authentic, it is put into the main map, and **the main map adapts to it**: points of interest matter more than the generated landscape.

## The engine: lands (`src/08_land.js`)
A land is a square of ground written out by its definition (`LANDS[id]`), in local metres about its own middle. `buildLand(id)` makes it an area of its own (`kind: 'land'`), drawn once, whole, with the open country's surfaces, materials and plants. Things made here therefore look as they will in the world.

What a definition gives:
- **`origin`:** where in the world it is meant to go. The area stands there, so it can later be moved in as it is.
- **`R`:** half the side of the walkable square, drawn on a 4 m grid (`C`).
- **`RS`, `CS`:** the coarse ground round it, out to `RS`, seen only through the haze.
- **`base(x, z)`:** the lie of the land.
- **`earth(x, z, h)`:** earthworks added to it.
- **`waters`:** lines with a level and a width at each point. The bed is cut below the level, and a bank is raised wherever the land falls away beside the water, as the open country does (`src/03_wild.js`). That bank-raising is what makes the jagged walls.
  - A water with `raised` is held up on a bank of its own. With `cones` (since 2026-12-01) the bank is a row of separate cones along each face, as the bank first found was. Each cone's peak sits on a grid point, so it ends in a point. It is nearly the bank's full height, and the notches between neighbours end on a shared floor partway up (`floor`, as a share of the bank's height, at least a 5 m step so it can't be climbed). The settings are the spacing (`step`), the distance out from the water (`off`), the tip's height about the water (`tip`), the width as a share of the height (`wide`), and how often a cone is low (`low`). From a second random stream, so the row itself doesn't move, come `lean` (one flank longer than the other), `twin` (a lower peak beside it) and `vary` (heights). The water may float over the notches; for now that is accepted.
  - Near a bridge (`saddle`) and in the circles of `smooth` the bank closes up into a plain wall with a lip, which is what it was without `cones`. A raised water's ribbon has a thin edge hanging 0.75 m under it (`landRibbonEdges`), so seen edge-on from afar it stays one line.
- **`ways`:** lines of a kind (`WAY.track`, `lane`, `green`). Each is graded on the ground (smoothed, held level over its bridges), and the ground is levelled across it. Bridges are found where a way crosses water at least 4.5 m wide; their deck is 1.6–5 m above the water, so a way over a raised stream climbs a hump.
- **`tint(x, z, h, n, o)`:** the turf's colour.
- **`bare(x, z, h, sl)`:** bare earth beyond the steep faces by the ways.
- **`build(L, gb, near, fl, cols)`:** buildings and things. `near` is drawn only within `nearR` of `nearAt`, `fl` holds the plant lists by `WILD_KINDS` key, and `cols` the solids, in local metres.
- **`plants(L, fl, cols)`**, **`folk`** (its people), **`start`** and **`welcome`**.

The area's other parts:
- **Ground:** grass with bare-earth and mud overlays on the fine grid in tiles, an apron under its edge, the coarse ground round it, and the sea in tiled squares.
  - The turf is a little lighter and drier on the crowns of the land and darker in its hollows, measured over 12 m, so small relief shows.
  - On a way's high bank (a hump) the bare earth is patchy, with a ragged edge, grass creeping up its foot, and an olive-brown tone.
  - There is no mud on a raised water's dry faces.
- **Plants:** the open country's pools (`WildPool`). Trees are always drawn, the small plants only within 125 m.
- **Footing:** no climbing faces steeper than 1.2, no wading into water deeper than the knee (a bridge is walked on), and a soft edge at `R - 14` with a message.
- **While a land is built or walked**, `GROUND_H` (`src/03_terrain.js`) makes `terrainH` answer with the land's ground, so the drapes, slopes and footing read it. `setArea` and `leaveCurrentArea` set and clear it.
- **Elsewhere:**
  - `updateWorld` runs the sky and the plants' turning (`Wild.yawU`) in a land.
  - Music is the open country's.
  - Saves remember `{ kind: 'land', id }`.
  - Map, survey and travel say the land is not on any map yet.
- **Starts:** `SURVEY_STARTS` entries with `land: id` (`src/11_survey.js`) start there. `Survey.place` builds the land and sets you down at its `start`.

`tools/landshot.py LAND OUTDIR [views]` starts a new game in a land, reports its build time and counts, takes pictures from given views (local metres; yaw 0 = north) and writes labelled contact sheets. `tools/landwalk.py [LAND]` walks it on foot and checks its ways and its refusals. For Yarnbury the walk goes up the hump, over the north bridge, through the fair and out at the south gate. It then tries to climb the bank from inside the fort, walks up the hill from the fair to its top and out by the lane to the east farm, and tries to walk off the map's edge. It exits non-zero on a failure.

## Yarnbury's map (`src/08_land_yarnbury.js`)
Local metres about the middle of the fort: +x east, +z south. The map is meant for world (-17430, -660), where the fault was found. The walkable square is 1.4 km across.

- **The land** (`yarnBase`):
  - The valley floor in the west falls with the river towards the sea, about 850 m south.
  - A long gentle rise runs east to the foot of the downs.
  - A steep hanger with beech and oak climbs to the downs at about 33 m.
  - A swell lies in the south, over which the carrier comes down.
  - The small lie of the land (`yarnRelief`, since 2026-12-01): swells of a few metres drawn out along the contours, hummocks on them, and dry valleys with spurs between them running down the fall of the land to the river. Two sets of valleys, of different spacing, length and depth, wander and swing up to about 25° either way.
    - There is none on the meads, which want an even fall.
    - There is little on the fair's floor and on the flood plain, and none where the land runs down to the sea.
    - It is also kept off the bank's feet (none within 45 m, full only beyond 135 m, measured with `yarnCarrierD`) and off the start, so the bank stands clear out of level ground in the first view.
- **The hill** (`YB.hill`, `yarnHill`, since 2026-12-01): a whaleback down on the edge of the downs, where the fort's east rampart ran. It closes the inside of the bend, so the fair lies in a hollow between the jagged bank and the hill.
  - Its summit is about 38 m above its foot (about 56 m), a little south of its middle.
  - A steep scarp faces the fair, cut by two dry coombes, and a long back falls to the downs.
  - Its shoulders run north and south towards the bank. The lane to the east farm crosses the northern one, and the fair's road comes in over a low saddle in the southern one.
  - Its turf is short and pale, paler still on the upper part of the ridge. A clump of beech stands on the top, and a cream chalk path slants up the scarp to it. Gorse and thorn grow in drifts on the face, and a flock grazes there.
  - The fair's floor is dished about 1.8 m. `YB.hillOn` turns the hill off.
- **The carrier** (the stream):
  - It comes off the downs from the east, level on the plateau at about 32 m.
  - It is held up on its bank round the bend, at 31.7 → 31.2 m over land falling to 13.4 m.
  - Its bank stands in separate, steep cones on both faces, as first found (`cones`, since 2026-12-01). Each bridge has a smooth saddle, and the hatch has a short plain stretch on the meads' face (`smooth`). `YB.conesOn = false` brings back the plain wall with small teeth.
  - Thorn, bush and the odd willow stand on level ground at its foot and in a few notches, with fuller clumps by the start's lane.
  - It comes down the swell and falls steeply into the river at the end.
  - Its course is the one measured in seed 0.
- **The river:** 13–15 m wide, about 300 m west of the bend, falling from 12.4 m in the north to the sea.
- **Ways:**
  - The fair's road (a cart track) runs from Fernby north through the fort's south gate, over the north bridge and on to Stanhollow's bridge over the river.
  - Lanes lead to Holley and the two farms (out over the hill's north shoulder, and over the south-west bridge).
  - A green lane goes up onto the downs.
  - A track runs to Kelfield's bridge.
- **The fort:**
  - Its own bank (about 4.6 m, worn, with sheep scars on the outer face), its ditch (about 2.9 m) and a low counterscarp ran round the east from bank to bank.
  - The ends ran in at the gates.
  - The carrier's bank closes the west.
  - Since 2026-12-01 the hill takes the rampart's place, for now (the user's choice). `YB.rampartOn = true` brings the rampart, its ditch, its tint and the thorns on its crest back.
- **The meads:**
  - A hatch and a timber chute on trestles run from the carrier's crest at the bend down to a stone pool.
  - A feeder runs along the bank's foot.
  - 14 beds, each 12 m wide and about 190 m long, have a carrier on each crown and a drain in each furrow, with a main drain to the river.
  - The furrows are tinted darker. Each drain has a faint band of fresher grass under it, in the plain turf's material (one with a depth offset drew over the water at range).
  - Hatches stand at the bed heads, pollard willows along the main drain, and the drowner's cottage by the pool.
- **The fair:**
  - Booths with striped awnings stand along the road between the gates, with carts drawn up.
  - Trodden paths run between the pens, the booths and the fair house, and there are about 50 people.
  - Hurdle pens hold sheep between the road and the bank, with a long trough fed by a spout through the bank.
  - The fair house is an upper room on posts with a stair, where the steward keeps the book and the fair's court sits.
  - The alehouse stands by the north gate, and the fair's pole with its flag stands at the crossing of the ways.
- **Villages:**
  - Stanhollow has 12 houses and a church with a tower, across the river.
  - Fernby and Holley are hamlets.
  - The hedges are about 1–1.9 m high, with ragged tops and bushes set into them.
  - There are two farms with barns and hay.
  - Their open fields lie in furlongs of strips, each lying its own way with grass headlands.
  - The downs are sheep-walk, and the valley floor is meadow.
- **People:** the steward of the fair, a shepherd, a pedlar, the alewife, the drowner, a carter, and people of Fernby and Stanhollow. They are about by day and talk of the fair, the meads and the bank.

## Rounds
Two critics per round (one on authenticity, one on style and readability) judge 12 views (`tools/landshot.py yarnbury OUT "views"`): the approach, the bridge, the fair, the pens, the fair house, the meads, the rampart, Stanhollow, the downs, and three from the air. Seeds don't apply: the map is fixed, so its views take the place of generations.

- **Round 1: 5 and 5.** Both critics' first point was that the raised stream floated: under the water the ground was the land itself, and only two thin walls stood either side, the open country's own way of raising a bank. They also found:
  - the fair empty and regular, and the pens one carpet of sheep
  - the fort's own bank not reading (only 3.6 m above the rising ground outside)
  - the woods in straight belts, and the plain areas flat and one green
  - the meads like painted stripes, the chute weak, and a stray block in the wood (a farm inside the hanger)
- **Fixes after round 1:**
  - **The raised stream** (`W.raised` in `src/08_land.js`): the channel is filled solid, with a continuous lip 0.9 m above the water. Beyond the lip runs a crest narrower than the grid, its place, width and height wandering, so it rises in irregular peaks. Steep faces fall from it to the land. (A first try with a wide crest made a smooth embankment and lost the peaks; the narrow crest brings them back.)
  - **The fort's bank:** 5.8 m, steeper outside, with a darker ditch.
  - **The fair:** clustered by the fair house, with booths, trestles and tents of three widths, goods, a cookfire and 30 people.
  - **The pens:** pale hurdles, walkways, and 2–6 sheep a pen.
  - **The woods and downs:** lobed woods kept off the farms; the downs paler, with juniper, thorn and flocks.
  - **The meads:** darker water threads, drawn near only, with stronger ridges, haycocks, and the feeder clear of the bank.
  - **The villages:** hedged closes, an orchard, a 16 m church tower, and trees in the hedges instead of scattered like a park.
  - **The hump:** a level top at each bridge.
- **Round 2: 6 and 6.5.** The floating water was gone and the fort read from the air. Both critics' first point was that the hump no longer stood out (a must-keep), and the peaks had turned to lumps.
  - The cause was a bug, found in round 3: the narrower channel (4.2 m) fell under the 4.5 m width that ways are bridged at, so the lanes were taken to ford the stream and no hump was raised.
  - They also found the tents like a tournament, the pens a carpet, haycocks like loaves, the woods still in belts, a seam at the edge of the downs, and the spout floating halfway up the bank.
- **Fixes after round 2:**
  - **The stream and the hump:** the stream is always bridged (`W.bridgeOver`). A bridge over a raised stream stands 4.2 m above the water (`W.deckUp`). There are no peaks for about 60 m either side (`W.saddle`), so the hump rises out of a saddle. A bank's foot spreads with its height, so its sides keep a steady slope, and bare earth only lies near the road.
  - **The peaks:** sharp spikes 2–4.5 m above the lip, coming and going along the crest. The faces fall from the lip, so each peak stands alone.
  - **The fair:** undyed canvas tents with closed ends and pegs; booths set back and turned less evenly.
  - **The pens:** thin, pale hurdles, 2.6 m walkways, and loose groups of sheep.
  - **The meads:** haycocks as cones in rows, ricks of hay by the farms, threads that waver in dark cuts, and crowns lighter than the furrows.
  - **Hedges and woods:** hedges with a dense core, and Stanhollow's road between hedges. The woods are broken by pasture and the river alders are in clumps.
  - **The downs and the fort:** the downs' edge wanders. The fort's outer face and ditch are darker, with tussocks and thorn on its crest.
  - **The church and the spout:** the church closes the view along the road, and the spout comes out of the bank face.
- **Round 3: 6.5 and 7.** The hump was back and both critics called the start view the place's signature. Still wrong: haycocks like straw huts, meadow channels like canals, an evenly spaced row of booths, pens like a fence, box-like hedges, a tower like a chimney, belts of wood, a plank floating on the bank (the hay trusses on its foot).
- **Fixes after round 3:**
  - **The stream and the hump:** a raised stream keeps its own channel under its bridges, with no pools. The ramp to a high bridge runs with the deck's height above the land (`b.fade`). The saddle is shorter (14–38 m) and the peaks narrower.
  - **The meads:** haycocks as rounded domes; carriers with grass to the water, wandering; thin dark edges only on the drains; the main drain bending to the river.
  - **The fair:** the west row of booths thinned, with gaps; goods in colour; more people.
  - **The tents:** in panels, with a ridge pole and guy ropes.
  - **The pens:** three blocks of 3×4 pens, their ends to the road, with sheep in clusters.
  - **Hedges and fields:** hedges wider and lumpy, with gaps and trees, along the lanes and the fair road; the furlongs meet.
  - **Stanhollow:** a broader, darker tower with a pyramid roof and belfry openings.
  - **The fort:** a V-cut ditch, a narrower crest varying in height, and one slump.
  - **The downs and farms:** a gap in the hanger where the green lane crosses the edge, and taller barns.
- **Round 4: 7 and 7.5.** Both critics found the hump now the best thing in the place. Still wrong:
  - the haycocks grey, like boulders, and the trusses like modern bales
  - the downs view with no drop
  - the meads' channels still straight at walking distance, and the ditch not seen from outside
  - the bare earth gone from the hump (a must-keep)
- **A walk test** (`tools/landwalk.py`) found the bridge's ends 0.7 m below its deck, so it couldn't be stepped onto. The stream's ordinary valley-cutting had shaved the hump beside it; a raised stream now cuts only its own channel wherever the land stands as high as it.
- **Fixes after round 4:**
  - **The hump:** bare earth on a way's bank widens with its height (`emb`).
  - **The meads:** haycocks of warm hay, lighter on top; a loose heap of hay instead of trusses; the threads wandering 1.5–2 m and leaving the feeder at a slant; plank footbridges.
  - **Pens and thatch:** greyer hurdles and weathered thatch.
  - **Stanhollow:** an 18 m tower with a taller roof.
  - **The fort:** a deeper, wider ditch.
  - **The fair:** smoke from the cookfire and two more carts.
  - **Hedges and fields:** fewer hedgerow trees along the roads, and fields kept off the verges.
  - **The downs:** juniper and a flock below the edge.

- **Round 5 (the last): 7.5 and 8.** The authenticity critic's rounds ran 5, 6, 6.5, 7, 7.5; the style critic's 5, 6.5, 7, 7.5, 8 ("only just"). That is the round limit, with one critic short of 8.
  - The hump, with its bare earth back, is the best thing in the place. The haycocks read as hay, the rampart reads as an earthwork from the counterscarp, and the meads read as worked meadow.
  - Left, as the authenticity critic ranked them:
    1. The raised channel still bulges into bays in places, 6–10 m, with a ragged inner edge. It should be a constant 4 m with a crisp lip.
    2. The bank's faces are blank: one smooth green wall. Add sheep tracks across them, elder or thorn at the foot, and a damp strip with rushes along the outer foot.
    3. From the air two long parallel bands still show east of the bank (likely the hedges along the fair road and the lane to Holley, or the hanger). Break them up.
    4. The juniper reads as cypress (the `cypress` sprite). It needs a low, broad grey-green bush.
    5. The downs view still shows no drop. It needs a viewpoint where the ground falls 10 m within 150 m, perhaps also a steeper hanger.
    6. The hay heap by the pens reads as a hut, and the spare hurdles lying flat as a painted grid.
    7. From the air the furlongs are still hard-cornered rectangles in blank pasture.
    8. The fair still looks thin from the bridge: more people, and a flock being driven along the road.
  - The style critic adds:
    - From the meads the west hump is a flat-topped, evenly brown mesa. It needs a rounded crown, grass running up its flanks, and a worn track paler than the damp patches.
    - The near sheep are bright white rather than cream-grey.
    - At Stanhollow a pale, hard-edged band crosses the foreground (a meadow strip at the verge), and the hedge's end shows vertical bars.
    - The spout by the chute is an upright blue stick; it wants a splash pool with foam. The footbridges don't show from the meads' main view.
    - From the counterscarp the ditch still doesn't read. It wants a darker, damp floor with rushes.

## User feedback (2026-12-01)
The user's words first, then what the code does today at that spot. Compared with the original pictures (`docs/img/mound.png`, `docs/img/mound-air.png`) and the renders of seed 0 made when the fault was found (lane 17 and lane 78, `tools/out/mound/` in the `future-improvements` worktree).

1. **The bank's spikes.** "The current Yarnberry earthen wall is not nearly as spiky as the template."
   - **The template** (`src/03_wild.js`, the river pass in the chunk's ground, about line 540): the open country cuts the bed under the whole channel (`cw`, at least 6.2 m from the line), and a raised stream's land lies far below its bed, so the bed stays at the land. It raises only the grid points in a 6 m band just outside that, and almost up to the water (`wl + 0.3…0.8`). On the 4 m grid that leaves single raised points with low points round them, so the bank is a row of separate cones. Each cone is the bank's full height (15–18 m), with notches between them that go most of the way down, and the water runs as a blue line along their tips (over a trench: it floats).
   - **Yarnbury today** (`landGround` in `src/08_land.js`, the `W.raised` branch, lines 71–82; the carrier's settings in `YB.carrier`, `src/08_land_yarnbury.js`: `lip: 0.9, teeth: 4.2, saddle: [14, 38]`): the channel is filled solid and a continuous lip stands 0.9 m above the water. Beyond it a crest 0.8–1.8 m wide carries peaks only 1.9–4.2 m above the lip. The faces fall from the lip to the land over about 6 m. So the bank reads as one green wall about 15 m high with small teeth along its top, and it is that from both sides (the meads and inside the fort). This was done in round 1 because the critics found the water floating.
   - **Asked** whether to keep the water on a solid core or go back to the template's separate cones with the water floating along their tips. **The user:** "Forget about the water for now. I want a goodlooking wall." So the wall's look comes first, and whether the water floats or rests on a core is set aside for now (no longer a must-fix for the critics).
   - **Asked** which faces and whether the hump keeps its saddle. **The user:** "Both sides and yes, smooth saddle." So the spikes go on both faces, towards the meads and inside the fort, and the bare-earth hump at each bridge keeps its smooth saddle without spikes (`W.saddle`).
2. **The land round it is too flat.** "The landscape around is just way too flat, so that it looks odd."
   - **Today** (`yarnBase`, `src/08_land_yarnbury.js`): the valley floor lies 0.9 m above the river and falls with it. From there the land rises 9.5 m over some 260 m to the fort's ground (about 14–20 m), then 10.5 m over 90 m (the hanger) to the downs at about 33 m, 240 m east of the fort. There is a 5 m swell in the south, and the noise on top is only 0.3–2.5 m. The steepest slope (the hanger) is about 1 in 9, and most of the land is about 1 in 25. So the 15 m bank stands up out of land that is almost level.
   - **Asked** whether it is the whole surroundings or near the bank, and whether the valley floor should stay level for the meads. **The user:** "I am not sure but, maybe increasing the level of detail will suffice". Read as: no big new hills for now (the one hill is point 3), but more small-scale relief in the land round about (swells, hummocks and hollows of a few metres, at shorter length scales), so it stops looking flat and blank. The meads' floor stays level enough to be flooded.
3. **A hill closing the inside of the bend.** "It would be good if the earthen wall, the interior, so to speak, of it was limited on the other side by a hill."
   - **Today:** nothing closes the inside of the bend. The fort's own bank and ditch (`YB.rampart`, `yarnRampart`, about 5.8 m) run round its east side from x 70 to 124. Beyond them the land only goes on rising gently east to the downs (above). Looking east from the fair, the view is open, level grass.
   - **Asked** where the hill stands, how high, and whether the fort's east rampart stays. **The user:** "close to the rampart, noticably higher, and the hill takes its place for now". So the hill rises right where the fort's east rampart runs today (x about 70–124), clearly higher than the carrier's bank (more than about 15 m above the fair), and the fair lies in a hollow between the jagged bank in the west and the hill in the east. The east rampart and its ditch give way to the hill. "For now" means the rampart may come back, so it should be kept switchable (`YB.rampart`, `yarnRampart`), not deleted.

### Built after the feedback (2026-12-01, on the user's go)
- **The wall:** separate, steep cones on both faces, nearly the bank's full height and deeply notched, with the water along their tips. It may float over the notches for now. The saddle at each bridge stays smooth. Settings: `cones` on the carrier; engine in `landGround`, `src/08_land.js`.
- **The land:** small relief with a grain. There are swells along the contours and dry valleys down to the river, kept off the meads, the bank's feet and the start (`yarnRelief`). The turf's tint follows the crowns and hollows.
- **The hill:** it closes the inside of the bend in place of the east rampart, which is switched off for now and can be turned back on (`yarnHill`, `YB.rampartOn`).
- **Checks:** `tools/landwalk.py` passes every leg, including two new ones up the hill and out by the east farm's lane. `tools/check.py` boots clean. Once, a city start logged the known "render failed once" warning; it did not happen again in two reruns. Touch controls were not changed.

### Rounds after the feedback
Two critics per round (authenticity; style and readability) judged 13 views: the start, the approach, the bank from the meads and from the fair, the hill from the fair (from beside the pens since round 3), from the north bridge and from its top, the downs, Stanhollow, low over the meads, and three from the air. As before, the map is fixed, so its views take the place of seeds. Five rounds, the limit:

| Round | Authenticity | Style |
|---|---|---|
| 1 | 6 | 6 |
| 2 | 7 | 7 |
| 3 | 7.5 | 7.5 |
| 4 | 7.5 | 7.5 |
| 5 | 8 | 8 |

- **Round 1:** the bank was already close to the template from the ground. The hill was a dark, flat-topped blob too far east, the hollow only half closed, and the relief couldn't be seen.
- **Round 2:** after the hill was moved in and raised, with shoulders closing the hollow and stronger relief, both critics named the hill and the hollow as working. From the air the relief looked like camouflage.
- **Round 3:** after the relief got a grain (swells along the contours, dry valleys) and the hill a path and paler turf, both said the start view had lost spikiness.
- **Round 4:** fuller cones made the first view blunter, and a second sheep track broke into dashes, so the score held.
- **Round 5:** the cause of the blunt first view turned out to be a dry valley running through the start, so the player stood in a dip that hid the bank's foot. The relief is now kept off the start, and the cones went back to round 1's layout, with lean and twins drawn from a separate random stream. Both critics reached 8.
- **After round 5:**
  - The drains' new green edging was the main flaw, so it was toned down. Its material had a depth offset that drew it over the water at range, which is why the water seemed to stop in a wedge.
  - A bug from round 1 was found and fixed: an edit had put the fair's own bare-earth pass (`D.bare`: the trodden earth at the gates, round the pens and along the booths) inside a comment.
  - Both critics checked again: the score holds at 8 for each.

**Left, as the critics ranked them in round 5 (for later):**
1. The meads' drains break into dashes at range. Something continuous should stay under each drain when the thin water strip drops out (a darker line in the ground, say).
2. The fair's trodden ground: from the air the paths are thin, straight brown lines, some ending in open grass short of the pens, and the gates, the pens and the fair house have no worn patches. From above, the trough beside the pens reads as a long dark rod.
3. From the fair and the north bridge the hill's scarp is one olive tone, because it is in shade at 11:00. The pale band shows only from the air. It needs a lighter turf colour on the scarp's upper third, patches of pale turf along its skyline, and more gorse on the face seen from the fair. Check other hours too.
4. Stanhollow's hedges: the sunk hedge-top bushes leave black outline zigzags, and one near hedge jumps in height.
5. One tract of dry valleys west of the meads still looks combed (air_low).
6. The thorn clumps by the start lane read as dark scribbles at 30–60 m. One or two taller, paler willows (6–8 m) would give the bank's foot a landmark.
7. From the hill's top the cone row looks like an even saw. About ±20% variation in height would carry its irregularity through to the view from above.
8. The fair still looks thin from above: one row of booths along the road. Gather them into a loose knot, with carts, tethered animals and a crowd at the fair house.
9. From the north bridge the cream path ends in a thin straight line at the bottom. It should fan out into a worn patch where it meets the lane.

Things the critics raised that belong to the whole game, not to this place: tree sprites don't take the terrain's haze far off, the river's edges are blocky, and small sprites (sheep, bushes) become single-pixel specks at range.

## User feedback (2026-12-01, after version 9) — for next time
The user's words, then what the code does today. Not started: the user said "This will be for next time".

> "The area you built around it is larger then it needs to be and the earthe peak wall is also longer then it needs to be. The "courtyard" of the market is too large and to empty. The hill on the backside is out of place against the flat landscape. I think you should rebuilt the landscape around it to frame my desired features as natural as possible."

1. **The area is larger than it needs to be.** Today the walkable square is 1.4 km across (`R: 700`), with coarse ground out to 2.6 km (`RS`). It holds Stanhollow, Fernby, Holley, two farms and their furlongs (`YB.villages`, `YB.farms`, `yarnFields`).
2. **The wall of earth peaks is longer than it needs to be.** Today the carrier (`YB.carrier`, the course measured in seed 0) runs about 1.65 km inside the map. Its bank stands more than 3 m above the land for about 1.04 km, from (125, -232) round the bend to (-229, 561). It is more than 8 m high for about 980 m and more than 15 m for about 300 m, at most 19 m.
3. **The market's "courtyard" is too large and too empty.** Today the hollow inside the bend runs from the bank (x ≈ -60) to the hill's foot (x ≈ 110) and from the north bridge (z ≈ -95) to the south shoulder (z ≈ 150). That is about 175 × 245 m, some 4 ha. The fair only fills a band along the road from (17, -34) to (40, 80), with the pens (x -46…-10), the fair house (66, 30), the alehouse (24, -84) and about 50 people.
4. **The hill on the back is out of place against the flat landscape.** Today `yarnHill` rises about 38 m above its foot (summit about 56 m), while the land round it lies at about 13–33 m with only a few metres of relief (`yarnBase`, `yarnRelief`).
5. **Rebuild the landscape round it to frame the desired features as naturally as possible.** The desired features are the user's: the raised carrier with its jagged, peaked banks; the bare humps with their bridges; the fair in the stream's inward bend, shared by several villages; and a hill closing the inside of the bend. Today the broad land is still the seed-0 fault's setting (`yarnBase`), with the hill and the relief laid on top.

Note for next time: the rule from 2026-11-19 ("don't shrink, make denser", in memory) was about existing places. Here the user asks for a smaller surrounding area and a shorter wall, so Yarnbury is an exception.

## Not done yet
- Putting it into the main map. The world would adapt round it: the rivers would meet its river and carrier at its edge, and the roads would join its ways. Ask the user first.
