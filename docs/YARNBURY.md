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
Rebuilt on 2026-12-02 after the user's second feedback, its land again on 2026-12-03 after the third, and as hill country under a mountain range on 2026-12-04 after the fourth (below). Local metres about the fair: +x east, +z south. The map is meant for world (-17430, -660), where the fault was found. The walkable square is 900 m across (`R: 450`), with coarse ground out to 2.6 km (1.8 km before the fourth feedback).

- **The land** (rebuilt on 2026-12-03 after the third feedback, and made hill country on 2026-12-04 after the fourth, below): `yarnSurf` is the land before its valleys, `YB.net` the valleys, `yarnBroad` the land cut by them, and `yarnRelief` the small relief on top.
  - **Since the fourth feedback** the whole square is hill country, measured against the game's generator (see that section for the numbers): west of the river, hills of different heights and a south spur (`YB.westLand`); east of it, the scarp, and above its brow the hill going on up as the first of the mountains (`YB.eastLand`) into a range east and north-east (`YB.rangeM`, `YB.rangeH`), 460 m high on the whole and up to 640 m, with scree, rock, a belt of pines and rock outcrops on the hill's upper brows. Both sides are cut by two sets of side valleys (`YB.vale`, `YB.vale2`). Level ground is kept only by the river (strips 7–19 m wide beyond its line, then terrace steps of about 2 m, `YB.floorRise`), on the fair's floor, at the meads and the bank's feet, and on gentler shoulders laid under the villages and farms (`YB.shelves`, `YB.calm`). The bullets below describe the fair's own valley, which is as it was.
  - A valley runs north and south. The river (`YB.river`) bends across its floor about 265 m west of the fair, falling from 12 m in the north to 8 m in the south, and on through an estuary between two headlands some 1.2 km south, beyond the map. Since the fourth feedback it swings in wider loops (about ±70 m) north and south of the fair, against the hills' feet.
  - By the fair the floor is nearly level. On it lie (before the fourth feedback: three; now one, since the west side's flood plain went) the river's old loops (`YB.oxbows`: crescents about as wide as the river, half a metre to a metre deep, their floors damper, with rushes), one still holding water in two pools along it (`YB.ponds`), each swelling to 8–12 m across and narrowing to nothing at its ends, grassed to the water and fringed with rushes. There are also low gravel swells, and a low fan spreading from each coombe's mouth (`YB.fans`).
  - West of the river the land rose about 40 m over 900 m before the fourth feedback. It is now hills 40–100 m above the river, coming down to it.
  - East of it is the downs' scarp. Within 135 m of the fair it is the scarp as it was before (`YB.far`), so the arc's ends are where they were. Beyond that its foot bays in and out by up to 100 m, its width varies between 110 and 190 m, and its profile is the chalk's own: a long gentle foot, steeper above, rounded at the brow. Behind the brow a shoulder, then the downs fall gently east, behind the fair too.
  - **The valleys** (`YB.net`), each a line with a floor that never falls upstream, a half-width, a side steepness, a rounded bottom and a reach beyond which it fades back into the land (so a valley never cuts into higher land far off):
    - sixteen coombes cut into the scarp (`YB.coombes`), round-bottomed, each with a head valley running on up to the crest, and on the bigger ones a side coombe;
    - gullies down the face between them (`YB.gullies`), cut down from the land wherever they lie, so their sides follow the slope;
    - vales rising from the river on the west side (`YB.westVales`);
    - dry valleys down the downs' dip slope, broad and flat-floored with steeper sides, deepening eastward for a kilometre or more. They start 230–470 m apart and head for a few outlets far east, so they draw together and join, with branches coming in from up the land;
    - the fair's coombe (`YB.coombe`, as before), continued behind its head by a dry valley up to the crest.
  - Where a valley lies under the land, the land is the lowest of them (`YB.carve`, using a 40 m index of their stretches). Where valleys' sides meet high above their floors the spur between them is rounded; where one's floor runs into another's, it isn't. It is worked out the same whichever way the valleys are listed, so the land has no seams.
  - The small relief (swells along the contours, hummocks) is kept off the meads, the bank's feet and the start, and is slight on the fair's floor and the flood plain.
- **The carrier** (`YB.carrier`):
  - It takes its water at a little weir from a brook in the coombe about 350 m north of the fair, then runs along the scarp at its own level, 30.8 m falling to 29.5 m. It is a leat about 3 m wide, cut into the slope as a bench (the land on its line half a metre above the water), following the line where the land lies at its level (`YB.trace`). It winds into the coombes and gullies and round the spurs, eased round the bends.
  - The leat's bed is level just under the water. On its downhill side it has a grassed lip a shade lighter than the cut, its outer face running out long and gentle into the slope (`src/08_land.js`), with a thorn here and there along it.
  - Across the coombe's mouth it leaves the hillside and is carried on its bank in an arc bowed out westward (`YB.dX`, a D, joining the hillside smoothly 125 m north and south of the coombe's middle; its middle stands at x = -36).
  - About 270 m south of the fair its tail falls into the coombe there.
  - The bank stands more than 3 m above the land for about 306 m and more than 8 m for about 260 m, at most 16.7 m. Before the rebuild of 2026-12-02 it was about 1 km.
  - On the bank's faces the turf is short and yellower than the valley's, with a pale foot of bare earth round each cone. Only low thorn and bush grow by it.
  - The bank is in separate cones on both faces (`cones`). Each bridge has a smooth saddle, and the hatch has a short plain stretch on the meads' face (`smooth`).
- **The brooks** (`YB.brooks`): one rises at a spring in the north coombe, above the weir, and goes on down the coombe and across the floor to the river; the other carries the leat's water down the south coombe and across the floor to the river.
  - Down each coombe's steep floor it is a runnel in reeds and wet ground, its water not drawn.
  - From the coombe's mouth it is open water 3–5 m wide (so the ground's 4 m grid always holds its bed), half a metre under the land, in bends of uneven length over the valley floor: about 1.1 times as long as the straight line, straying up to 12–17 m from it.
  - Reeds, willow and alder grow along it, it is grassed to the water, and Fernby's lane fords it.
- **Woods:** beech hangers in long belts along the steep ground of the scarp's face and the coombes' north-facing sides (the sunny sides are open turf), closed in their hearts, broken here and there, with scrub and an outlying tree or two at their edges; copses on the downs; juniper and thorn in clumps of a few on the downs; alder and willow by the river and the brooks. Since the fourth feedback there are also hangers on the west side's steep ground and copses on its hills, the woods turn to pine from about 70–105 m up, and pines stand in a belt on the range's lower slopes out over the coarse ground.
- **Ways:**
  - Stanhollow's road (a cart track) comes from the village over its bridge on the river, crosses the valley floor and climbs the north hump, where the arc leaves the hillside. From the bridge it comes down the coombe's north side into the fair.
  - Fernby's lane leaves the fair south over the smaller south hump, goes down the hillside to the valley floor, along the hills' foot, over the south brook by a ford, and on to Fernby on its shoulder by the river.
  - Holley's lane climbs the coombe onto the downs, through a gap in the hanger.
  - Lanes lead to the two farms, one in the valley north of the road and one on the downs.
  - A bridge over a raised stream stands 4.2 m above its water only where the land below lies more than 3 m under it; elsewhere it is a plain bridge (`src/08_land.js`).
- **The meads:** below the arc on the valley floor, fed by a hatch and a stone-kerbed spillway with froth down the bank's face from its middle to a stone pool, and a feeder along the bank's foot. There are eight beds, 12 m wide and about 150 m long, with a main drain to the river, haycocks, footbridges, pollard willows and the drowner's cottage.
- **The fair** (`YB.rows`, `YB.pens`, `YB.fairhouse`, `YB.alehouse`):
  - The fair's ground runs about 120 m from the bank's inner foot to the foot of the coombe's head (`yarnCourt`), against about 175 × 245 m before.
  - It is a sheep fair: blocks of woven-hazel hurdle pens fill the ground between the lanes and the bank's foot, and a second ground of them lies below the road from the north hump. The blocks are of 2–3 by 3–4 pens, of varied sizes, set at slants. A quarter of the pens are empty, and the rest hold one or two sheep or are packed.
  - There is a hurdle sale ring with a crowd round it, and a trough at the bank's foot fed by a spout.
  - Booths, trestles and tents stand in rows along the three ways where they meet (the road down from the north hump, Holley's lane and Fernby's lane), with the fair's pole at the crossing.
  - The fair house stands on the east side, with the cookfire by it. The alehouse is by the road where it comes down from the north hump.
  - Carts stand in a row along Fernby's lane, and a drove of ewes with its drover comes in along it. There are trodden paths and about 120 people.
  - A clump of beech stands on the coombe's south rim, with a chalk path slanting up to it.
- **The downs:** sheep-walk, with a round barrow, a dew pond and a shepherd with his flock by the coombe's rim, and six more barrows further off: two in a row along the top, and two on the brow, on the skyline from the valley. A clump of thorn stands on the top above the fair. The flocks keep off slopes steeper than about 20°.
- **Villages:** Stanhollow (10 houses, timber-framed or stone and mostly thatched, and a church with a tower) is across the river on a terrace 7–13 m above it; Fernby is in the valley to the south and Holley on the hill to the north-east. Each stands on a gentler shoulder of the hills (about 3.5° under its houses). There are two farms with barns and hay. Their open fields lie in furlongs of strips, kept off the scarp and the river's meadow, and the downs are sheep-walk. The small hedged closes round the villages are never laid across a hillside (more than 12 m of rise inside one), so no hedge rides up the scarp.
- **People:** the steward of the fair, a shepherd, a pedlar, the alewife, the drowner, a carter, and people of Fernby, Stanhollow and Holley. They are about by day and talk of the fair, the meads and the bank.
- **The old map** (version 9 of the artifact, main `84a18ec`): the generated country's broad land with a hill laid on it in place of the fort's east rampart, and a carrier raised for about 1 km. It is in git history.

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

### Built after the second feedback (2026-12-02, on the user's go)
- **The setting:** the map is rebuilt round a valley and the downs' scarp, with the fair in a coombe cut into the scarp (see "Yarnbury's map" above).
- **The bank:** it is now about 300 m of jagged arc across the coombe's mouth, against about 1 km before. The carrier runs on as a leat along the hillside.
- **The size:** the map is 900 m across, against 1.4 km before.
- **The fair:** its ground is about 120 m across, against about 175 × 245 m before, and it is full: pens, booths along the lanes, a sale ring and about 120 people.
- **Checks:** `tools/landwalk.py` has new legs for this layout and passes every one (up and over both humps, down the coombe's side, through the fair, the bank's refusal, Holley's lane onto the downs, the map's edge). `tools/check.py` boots clean (the known "render failed once" warning showed once in four runs). `tools/touch.py` runs; the touch controls weren't changed.

### Rounds after the rebuild
Two new critics (authenticity; style and readability) judged 14 views: the start, the approach, the arc from the meads and from the fair, coming down into the fair, the coombe's head, the fair, the downs from the coombe's rim, Stanhollow, low over the meads, three from the air, and the fair from 45 m.

| Round | Authenticity | Style |
|---|---|---|
| 1 | 6 | 6.5 |
| 2 | 7 | 7 |
| 3 | 7.5 | 7.5 |
| 4 | 8 | 8 |

- **Round 1:** the coombe framing and the arc were kept. The fair was still a scatter of booths on a lawn, the tents stood end to end like one pale slab, and the scarp was soft.
- **Round 2:** the fair became a sheep fair (pens and booth rows), and the scarp got steeper. The leat still broke up from the air, and the downs view showed nothing.
- **Round 3:** side coombes and a level leat bed went in, along with hurdle panels, varied pen blocks and a downs view from the rim. The new spillway read as a dry stone pillar, because its stone material was drawn over the water.
- **Round 4:** the spillway became kerbs with water between them, the leat got narrower and the pen blocks smaller. Both critics reached 8.
- **After round 4:**
  - The empty north of the coombe floor got a second ground of pens and a sale ring with a crowd, and the spout's long rod was removed.
  - The authenticity critic checked it again: mostly fixed, and the score holds at 8. That ground was then packed a little more (fewer empty pens, more people) without another check.

**Left, as the critics ranked them (for later):**
1. From the approach road (about 300 m off) the cones still read as a dark row of firs in the haze. A stronger, paler foot or less haze on the bank would help.
2. The water meadows are blue lines on almost flat grass. Real floated beds have ridges of 0.3–0.5 m with the carriers on their crests.
3. Stanhollow's hedges read as stepped, clipped boxes. One continuous, bumpy mesh with thorn tufts and gaps at the houses would help.
4. The spillway is one straight ribbon. It could do with a few stone ledges and some spray over the pool.
5. The river's edges are stair-stepped from the air.
6. A bush is drawn over a sheep on the downs, and single sheep dot the coombe's slopes.
7. The north of the coombe floor has room for only one block of pens, so some open grass is left between it and the sale ring.
8. Shared with the whole game: the sheep sprite reads as black-and-white calves, and the field strips look see-through from the air.

## User feedback (2026-12-02, after version 10)
The user's words, then what the code did then. Built on the user's go (below).

> "The market itself is much better. The villages around are also good, at least from afar. The topography of the surrounding is still really unnatural looking."

1. **The market is much better, and the villages are good from afar.** Keep the fair (`YB.rows`, `YB.pens`, the sale ring, the booths and people) and the villages (`YB.villages`) as they are.
2. **The topography round it still looks unnatural.** Today the land is one broad shape (`yarnBroad`) with small relief on top (`yarnRelief`):
   - The valley floor is nearly level: the river's level plus 0.9 m, a rise of 1.2 m per 100 m eastward and 0.35 m of noise.
   - West of the river the land rises in two smooth steps, 14 m over 420 m and 12 m more out to 1 km.
   - The scarp is one ramp with the same profile along its whole length: from its foot, eased in and out over about 125 m, it climbs about 45 m to the downs. Its foot wanders ±22 m along the valley as the sum of two sine waves.
   - The downs on top are a near-level plateau at 58 m (±3 m of noise, rising 0.8 m per 100 m east of x = 150).
   - The fair's coombe is a trough with a parabolic cross-section, 80–120 m across, blended into the ramp; the four side coombes are smaller notches cut the same way.
   - The small relief is swells of about 3 m and 2 m, hummocks of about 1 m and dry valleys 4 m and 2 m deep. It is kept off the meads, the start, the fair and a band 40–120 m wide along the carrier, and is cut to a quarter on the valley floor.
3. **What the renders show** (`tools/out/topo0`, 16 views on the ground and from the air):
   - Every shape is a profile drawn along a straight line: the valley, the scarp and the coombes. From the air the scarp is one even wall, the same height from one edge of the map to the other, and the valley a straight flat-bottomed trough to the horizon. Nothing closes the view along it.
   - The coombes are notches cut into that wall. There are no spurs between them and no branches up onto the downs.
   - The downs are a table with a sharp brow. Like the land west of the river, they are covered in even, crumpled noise, with no drainage to it.
   - The beech hanger is one band along the scarp's face at one height, so it reads as a planted row.

### Built after the third feedback (2026-12-03, on the user's go)
The land round the fair is built from its valleys instead of from bands (see "Yarnbury's map" above). The fair, the bank, the meads, the ways and the villages are kept where they were.
- **The scarp:** within 135 m of the fair it is the scarp as it was, so the arc's ends did not move. Beyond that, its foot bays in and out, its width varies between 110 and 190 m and its profile is the chalk's own.
- **The valleys** (`YB.net`, cut by `YB.carve`):
  - sixteen coombes, each with a head valley up to the crest;
  - gullies down the face;
  - vales on the west side;
  - dry valleys down the dip that branch and draw together;
  - the fair's coombe continued behind its head.
  The land is the lowest of them. Spurs are rounded where valley sides meet, and the land has no seams.
- **The leat** is traced along the new scarp at its own level, from a weir on the north coombe's brook to the south coombe. It has a grassed lip, a lighter shelf and thorns along it.
- **Brooks:** two brooks, each a runnel in reeds down its coombe and open water winding over the floor to the river.
- **The valley floor:** three old loops of the river, one holding two pools.
- **Woods:** beech hangers on the steep north-facing ground. The sunny sides are open turf.
- **The downs:** barrows on the top and on the brow, and a thorn clump. The flocks keep off steep slopes. No village close is laid up a hillside.
- **Checks:**
  - every leg of `tools/landwalk.py` passes, and the bridges and the ford on Fernby's lane are where they were;
  - `tools/check.py` boots clean and `tools/touch.py` runs;
  - the land has no seams: no cell-boundary jump bigger than the slope itself;
  - outside the waters and the fair, 0.28 ha is steeper than 35° and 0.03 ha steeper than 40°;
  - 55 closed hollows remain, the deepest 1.1 m;
  - the build takes about 2.2 s, up from about 1.6 s.

### Rounds after the third feedback
Two critics (authenticity of the landforms; style and readability) judged 16 views: the start, the approach, the valley north and south, Fernby, the west side, a side coombe, the coombe's head, the downs from the rim, west and south, low over the scarp, three from the air and an overview.

| Round | Authenticity | Style |
|---|---|---|
| 1 | 6.5 | 6 |
| 2 | 7.5 | 7 |
| 3 | 8 | 7.5 |
| 4 | 8.5 | 8 |

- **Round 1:** the first land built from valleys.
- **Round 2:**
  - Found: the scarp read as a real chalk escarpment. But the new brooks looked like dug drains, straight in V-shaped trenches, some faces were too steep, and from the valley the leat was a thin dark scribble on the scarp.
  - Changed after (`6b8ff7f`):
    - the brooks wind in uneven bends and are grassed;
    - the scarp is wider with a softer profile;
    - the old channels are crescent loops;
    - the hangers stand on the north-facing sides;
    - the leat has a lighter lip with thorns.
- **Round 3:**
  - Found by authenticity (8): the dip valleys looked like corrugated sheet from the air, the brooks still read nearly straight, the old loop's pool read as a curved ditch, a hedge rode up the scarp behind Fernby, and Holley's strips were fewer.
  - Found by style (7.5): the leat was still a dark line seen from the valley, and the dip valleys were combed furrows.
  - Changed after:
    - the dip valleys draw together toward a few outlets;
    - the brooks are a runnel in reeds down each coombe and wind more on the floor;
    - the old loop holds two pools;
    - barrows on the brow and a thorn clump;
    - a lighter leat shelf with more thorns;
    - no close laid up a hillside;
    - Holley has 5 furlongs again (3 in round 3).
- **Round 4:** both critics reached the stop mark (authenticity 8.5, style 8). From the ground the land reads as a real downland valley throughout. The dip slope is no longer combed, the leat reads as a faint sunlit shelf, and the brooks sweep across the floor.

**Left, as the critics ranked them (for later):**
1. From the air the runnels below the coombe mouths read as straight dark-brown lines, and the open water starts abruptly in a field. A rush-green band with tufts, and a spring pool where the open water begins, would help.
2. The barrows don't show in any of the views, and the downs' top is still plain from the ground. They could be 2–2.5 m high and 20–25 m across with a paler cap, with one on the skyline from the valley.
3. The thorn clump above the fair seems to hang above the brow from Fernby, because the ground under it is lost in the haze.
4. Tight brook bends near the river (a radius of about 10 m) show as square steps on the 4 m water grid. Bends near the river need a radius of 15–20 m or more.
5. The first pool in the old loop reads from the air as a long ribbon of even width, and the two pools as two blue dashes. One clearly larger, rounder pool would read as a pond.
6. Beyond about 1 km (the coarse ground outside the walkable square) the scarp goes back to a straight front with small, even notches.
7. The kept stretch of scarp by the fair (z 50–170) is the most regular piece of the scarp, and the coombes' rims are sharp creases. Both are acceptable as they are.
8. Dark and yellow smudges on the scarp face from the air; the coast's cliff is one height along its length (far off, in haze).
9. Shared with the whole game: tree sprites don't take the haze far off, and the haze is strong over the scarp seen from the west side.

## User feedback (2026-12-04, after version 11)
The user's words, then what the code did then. Built on the user's go ("Go"), below.

> "The landscape around is still bad and has barely changed. Flatland up the hill, flat land down the hill. Please just build a landscape in which the yarnbury set up looks natural. If yarnbury is built against a rather steep hill, the landscape as a whole will need to be hilly. So please built something apropriate. Even the procedural generator would create such a landscape"

1. **Flat land down the hill.** West of the scarp, everything for 450 m lies between 9 and 19 m:
   - the river's floor: 9.4–13.7 m (5th to 95th percentile);
   - the west side: 9.7–18.9 m.
   The valleys of the third rebuild only cut a few metres into it.
2. **Flat land up the hill.** The scarp climbs about 40 m in one step. Behind the brow the downs lie at 44–64 m and fall gently east (`yarnSurf`: 58 m, ±3 m of noise, falling 1.2 m per 100 m). The dry valleys are 6–16 m deep in it.
3. **The whole walkable square:**
   - 39% of it is under 2° of slope;
   - 25% is 2–5°;
   - 23% is 5–11°;
   - 13% is over 11°.
   The steep part is nearly all the one scarp.
4. **What the game's own generator makes of hilly country** (`terrainRaw`, 900 m squares sampled on 2026-12-04):
   - Heart country at (-14930, -660) lies at 40–125 m. Its slopes: 5% under 2°, 19% at 2–5°, 33% at 5–11° and 43% over 11°.
   - Weald at (-17054, -4944) lies at 68–114 m, with 65% over 11°.
   - Yarnbury's own spot in the world, (-17430, -660), is fen: 26–59 m, with 54% under 2°.
5. **The critics passed the flat land.** Both judged the forms of the valleys, the brooks and the leat, and scored 8 and 8.5. Neither judged the land as a whole against hilly country.

Then, on the plan for hilly country:

> "As another example, aldhaven got a pleasent mountain backdrop, just as a minor detail initially. That was something that claude built. Aldhaven does not even need mountains, but something like this would really make sense for yarnbury. So please stop clinging to your flat landscape. Anyways your suggestions sound pretty good."

6. **A mountain backdrop.** Aldhaven's comes from `MASSIFS` in `terrainBase` (`src/03_terrain.js`). Seven massifs, each 170–260 m high and about 250 m across, ring the land about 800 m from the city, with foothills stepping down to the plain. Yarnbury has nothing like it. Its coarse ground (`RS: 1800`) goes on as the same low valley and plateau out to the haze.

And then:

> "Sounds pretty good. The yarnbury hill could even be the first of the mountains, or a mountain hill hybrid"

7. **Yarnbury's hill as the first of the mountains.** Today it is the scarp of a low plateau, about 40 m above the valley, with nothing higher behind it.

### Built after the fourth feedback (2026-12-04, on the user's go)
The land round the fair is rebuilt as hill country under a mountain range. The fair, the bank arc with its cones, the humps, the bridges, the meads, the leat at its levels and the brooks are kept where they were (the arc's ends are unchanged).
- **The valley floor** (`YB.floorRise`): level only by the river, in strips 7–19 m wide beyond its line, then in terrace steps of about 2 m, and rising to the hills' foot. By the fair it is as it was. The river swings in wider loops north and south of the fair. Of its three old loops, the west side's two went with the flood plain there.
- **West of the river** (`YB.westLand`): hills 40–100 m above the river, of different heights, cut by two sets of side valleys (`YB.vale`, `YB.vale2`), with a spur in the south that closes the view down the valley, and uplands beyond 800 m.
- **East of the river** (`YB.eastLand`): the scarp as before, then the hill going on up from its brow as the first of the mountains.
- **The range** (`YB.rangeM`, `YB.rangeH`): mountains east and north-east, rising from about 380 m east of the fair to 460 m (up to 640 m), with ridges, spurs and peaks. The coarse ground (now out to 2.6 km) gives them scree with a ragged lower edge, bare rock on the steepest faces and pale tops (`yarnFarMat`, `farTint`), and a belt of pines from about 85 to 250 m, both as a tint and as trees.
- **Tors:** up to eight on the upper hill's brows, stacked blocks up to about 10 m high with fallen stones below. They are put where the start and the way in see them over the woods, off villages, farms, fields and ways, and the woods keep back from them. (From inside the fair the upper hill cannot be seen: the fair lies in its coombe.)
- **Woods:** hangers on both sides of the valley, copses on the west hills, and pine in the woods from about 70–105 m up.
- **Villages and farms:** moved onto gentler shoulders of the hills (`YB.shelves`), about 3.5° under their houses: Stanhollow on a terrace 7–13 m above the river, Fernby by the river to the south, Holley on the hill, the valley farm north of the road.
- **Ways:** Fernby's lane goes down from the south hump to the floor, along the hills' foot, over the south brook by a ford and on to Fernby. The valley farm's lane is shorter. `tools/landwalk.py` walks the new legs.
- **Haze in a land** (`src/08_land.js`):
  - its colour is even;
  - it thins with height from 60 m up, so the range keeps its shape from the valley;
  - far trees take the ground's haze from 250 m to 800 m off, so they neither glitter nor stand out as dark specks;
  - the cloud deck is drawn as sky (it was drawn over the range's tops as white streaks);
  - a land's air is clearer (`open: 2`).
- **Slope mix of the walkable square** (`terrainRaw`'s heart country in brackets):
  - under 2°: 14% (4%), of which half is the fair's floor, the meads and the bank's foot, level on purpose;
  - 2–5°: 12% (17%);
  - 5–11°: 23% (33%);
  - 11–20°: 31% (24%);
  - 20–30°: 16% (14%);
  - over 30°: 4% (7%).
  Before: 39% under 2° and 13% over 11°.

### Rounds after the fourth feedback
Two critics (authenticity of the landforms; style and readability) judged 18 views against the user's complaint first, beside renders of the generator's hill country and Aldhaven's mountains, with a slope map each round.

| Round | Authenticity | Style |
|---|---|---|
| 1 | 6 | 6 |
| 2 | 7 | 7 |
| 3 | 7 | 7.5 |
| 4 | 7 (provisional) | 7.5 (provisional) |
| 5 | 8 | 8 |

**Round 3** (both critics): the range read as a flat grey cut-out from the ground; a hard line where the grass met the scree; ribs ("combing") down the hill's face south of the fair; the river straight to the south; the far north a plain at one level; a lone field; boulders by the farm and the track; a comb of pines along the skyline; stippled woods in the middle distance; the haze reversing the depth.

**Changed for round 4:**
- Beyond the near land the light turns to come from the south-south-east (`LAND_FAR_LIGHT` in `landShade`), so the range's west faces have light and shade.
- The haze is bluer with distance (600–2600 m), thins less with height, and its colour depends less on the ground's.
- The cloud deck is drawn in the opaque pass with alpha blending. three.js drew it after the ground, so tops above it showed white streaks through it.
- Scree follows the ground's curvature (higher on ridges, lower in hollows), with feathered tints on both sides of its edge (`farTintAt`, per corner of the coarse ground).
- The range's pines grow in clumps and keep off the crests. The woods' tint far off is clumped too.
- The river loops (±40 m) beyond 220–380 m south. The valley floor climbs from 12 m to 34 m over 1.35 km north.
- Low bars and swales up to 2.6 m on the floor by the fair, away from the meads, the bank, the start and the old loop (`YB.swale`).
- Tors are kept off villages, farms, fields and ways. Fernby's fields moved to where Fernby now stands. The north-east arm of the range varies in height and tapers out over a longer distance.
- Slope mix: under 2° 13%, 2–5° 12%, 5–11° 23%, 11–20° 31%, 20–30° 17%, over 30° 4%.

**Round 4 could not be scored properly.** Its renders came out at 500×133, not 1568×713. landwalk boots Chrome at 360×220 and leaves it running on its CDP port, and landshot reused that browser. Both critics kept their round-3 scores until full-size renders exist. Run landwalk on a CDP port of its own, and stop its browser before rendering.

What they still saw:
- the floor by the fair reads as a level rectangle with straight edges: its north edge runs east–west at z ≈ −150, and one bar is a straight north–south ridge at x ≈ −200;
- the starburst of ribs south of the fair (overview, air_sw), now the most visible flaw;
- flat tops in the west (rim_w, downs_w);
- a pale band of haze over the low ridges under the range (fernby_n, fernby_ne);
- the river's loops are too small to read at map scale.

**Changed for round 5:**
- **The combing, found and fixed at its source in `YB.carve`.**
  - The cause: each valley was cut where its stretches cut lowest. Where a floor rose or deepened, the end of each stretch undercut the stretch beside it, so the coombes' floors and sides and the dry valleys climbed in steps every 8 m (coombes, gullies) or 16 m (dry valleys). Seen from afar these read as a comb of ribs, a starburst in perspective.
  - Each valley now cuts as its nearest stretch does, blended over the stretches within a few metres of as near.
  - Each stretch's floor and depth are carried on along its own line a little past its ends (its floor's half-width plus 8 m).
  - The coombes' floors ease up from the mouth: the first 30% of the rise is a cubic, because t^1.25 alone bent sharply where it started and left a knob.
- **The floor's straight edges.**
  - West of the fair, the line where the level ground meets the foot slope wanders by up to about 30 m instead of running along z = ±150 (`YB.lvlZ`, used by `YB.floorRise` and `YB.swale`).
  - The bars and swales follow lines bent by the river's loops and a noise, instead of running north–south.
  - The swales cover more of the floor, still kept off the meads, the bank's foot, the start and the old loop.
- **The downs behind the brow** keep climbing east, by about 18 m between x = 100 and x = 220, instead of lying level. The land just behind the brow has no dips, and the hill blends into the range a little further out near the fair's line.
- **Haze** grows with distance alone. It no longer thins with height, and it keeps up to 30% of the ground's light and shade far off. A land's air is clearer (`open: 3`), so the range keeps its form.
- **Slope mix** (±450 m):
  - under 2°: 12%;
  - 2–5°: 13%;
  - 5–11°: 24%;
  - 11–20°: 31%;
  - 20–30°: 16%;
  - over 30°: 4%.
  On the downs top (x 100–220, |z| < 130) the share under 2° went from 8% to 6%.
- **Checks:**
  - landwalk: all 14 legs pass;
  - the bridges, the ford and the waters are unchanged;
  - the arc's ends and spot heights are unchanged;
  - check.py exits 0 with no render failures;
  - touch.py exits 0.

**Round 5, the last** (renders in `tools/out/h9`, 18 views at 1568×713, with a slope map). Both critics gave 8. Both say the landscape as a whole no longer reads as "flatland up the hill, flat land down the hill":
- **Down the hill:** level ground is left only on the fair's floor, the meads and the strip by the river. Steep hills stand on both sides and spurs close the valley at both ends, so it reads as a valley floor.
- **Up the hill:** almost everything is slope, and the hill goes on up into scree and the range.
- **The range** has form, light and shade from the valley and holds up against Aldhaven's backdrop.

Fixed or better since round 4:
- the combing on the hill's face is gone; the overview shows broad spurs and hollows of different sizes;
- the floor's rectangle is gone, and the bars curve in the south;
- rim_w's brow falls away;
- the range has lit faces, its scree is feathered, and the pine comb on the skyline is down to a few spikes;
- the stray boulders are gone;
- the far left of air_sw is rolling ground, and in air_n the valley runs between hills to the sea.

My own look against the user's complaint agrees, with one exception: downs_w's foreground is still a broad level shelf with the pond in it. That is a patch of "flatland up the hill" on the downs west of the brow (at z −75 the ground rises only 1–3 m per 20 m from x 120 to 180, about 3°).

**Left for later** (round 5 was the limit, so none of these was fixed), ranked across both critics:
1. **The shelf in downs_w** (critic A's first point and the user's complaint). Tilt that stretch to 6–8°, or break it with a knoll and a hollow and put the pond in the hollow.
2. **A pale band at the range's foot** (fernby_n, fernby_ne; both critics). The high ground turns blue-grey while the low land at the same distance turns whitish, so it reads as a fog bank on the slope. Use the same blue haze at all heights.
3. **The range's south-west end stops in a flat-topped wall** (air_sw, top left; both critics). Step it down through two or three lower peaks and shoulders over 300–500 m.
4. **The last comb** of parallel streaks in the right half of air_sw (critic B). Carve those side valleys the new way too, or cross them with a spur.
5. **The northern bars** are parallel north–south strips of equal width in plan (x ≈ −230 to −170, z ≈ −200 to −110, and one at x ≈ −50; critic A). They are not obvious from the ground. Vary their length and width, bow them more, and join or break some.
6. **The river south of the fair** is still a near-straight reach (air_n, overview; critic A). With Fernby where it is, add uneven bends of ±20–30 m and a gravel bar or two.
7. **No tor reads from the start or the way in** (critic B). Put one of 15–20 m on the skyline seen from the start, or accept that tors are seen from the air.
8. **Speckled woods in the middle distance** (approach; critic B). Lower the leaves' contrast beyond about 400 m.
9. **The pale tops above 440 m are not seen from the ground** (critic B). One light summit seen from the start or the way in would echo Aldhaven's.

## Not done yet
- Putting it into the main map. The world would adapt round it: the rivers would meet its river and carrier at its edge, and the roads would join its ways. Ask the user first.
