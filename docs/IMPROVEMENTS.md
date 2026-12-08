# Improvements for later

Things to improve, noted while playing. They are for the future: none of them is to be started without being asked, and the ideas under each are ideas, not decisions. Numbers stay fixed so an item can be named by its number; new ones go at the end.

Code references are as of the day an item was written down. Check them before building from them.

## Open

### 1. Kestrel Tower makes no sense (2026-11-12)
It reads as just a medium-sized tower in a valley. It needs a reason to be there and a form that shows it: it is meant to keep a high pass. Same trouble as item 16.

### 2. The Ninefold Stones are too small to feel remarkable (2026-11-12)
Make the stone circle bigger.

### 6. Pilgrim's Rise, the starting point, makes no sense (2026-11-12)
A crag north-east of the city walls (`src/03_terrain.js`). Its name and lore may be the user's call; the names are stand-ins (`docs/SETTING.md`).

### 7. A better name than Aldhaven, and a better subtitle (2026-11-13)
The title screen read "Merrow Bay, 1652 / Aldhaven / ~ A Port and its Country ~" (`src/template.html`). Aldhaven is both the city and the game's title (page title, `dist/aldhaven.html`, the save keys `onecity_aldhaven_*`), so a rename touches all of these and the mapping of old saves in `src/12_main.js`. The user will want a say in the name.

On 2026-12-08 the user said: "On the title screen the subtitle "A port and its country" is awkward and the date and place atop are as well". So for now the title shows just "Aldhaven", with neither line (the user's decision, 2026-12-08). The item stays open: the name itself is still to be decided.

### 11. Halewood House feels in the middle of nowhere (2026-11-13)
It sits on its own ground near Corrinvale, with a 1 km axis of avenue, gardens and rides and nothing lived-in around it. The fix is more along and around it, not a shorter axis.

### 12. A phone layout for the survey screen (2026-11-18, put off by the user)
The iPad is fine both ways round. On phones (checked headless at 844×390 and 390×844, touch on):
- In portrait the field book (316 px wide) runs into the map's −, + and Close map buttons, and its ◂ fold button is hidden under −. Folded, its tab is under − and +, and the Debug panel lies on top of the field book.
- While sighting, the +, − and Bearing buttons cover the spyglass's lines of text.
- In landscape the field book runs over the help text, and the Debug panel only fits by scrolling.
- On the iPad in portrait, the round − button covers the end of the sighting hint.

Planned, not built: a layout for narrow screens (the field book below the map buttons and folded at first, the help text shortened or hidden, the spyglass buttons moved clear of the text). The general touch bar shrinking to 30 px in phone landscape was left out as not part of surveying.

### 14. Large-scale variety is too far apart, perhaps by half (2026-11-27)
Things at a very large wavelength, such as the regions (biomes), the distance between places worth seeing, and the mountains and the rise and fall of the land, are generally too far apart and could probably be cut in half. The settings today:
- `REGION.cell` is 5600 m (`src/03_regions.js`): a region is 15 to 60 minutes' walk across.
- The lie of the land (`wildRelief` in `src/03_terrain.js`): in the home country, uplands and lowland plains follow a field 2800 m across, ranges run along the zero lines of a field 2400 m across, and their massifs are built at 760 m and 410 m. The home country (20 × 20 km) is closed by mountains too steep to climb. Beyond it the uplands, ranges and crags are already drawn at 0.40 of that size (`RELIEF.k`) and the valleys at 0.72 (`RELIEF.kv`, kept wider so their sides don't become walls). Still to ask: whether the user means the home country, the land beyond, or both.
- Small places are tried once in each 700 m cell (`POI.HC`), and 42 % of the cells are tried at all, so they lie about 1 km apart (`src/03_poi.js`).
- Villages, hamlets and farmsteads come from the settlement plan (`src/03_settle.js`).

This is the same direction as making places denser without making them smaller: halve the spacing, keep the size of the whole. In the home country it would move hills, rivers, villages and places (the `LEGACY = 1` plan; the rivers follow the ground, so a change to the relief moves nearly everything), so there it needs the user's decision. Beyond it, change freely. Check with `tools/digest.py --diff` and `tools/endless.py`.

### 16. Fort Merrow needs much more attention to detail, and it protects nothing (2026-11-27)
The fort (`src/03_sites_star.js`, `docs/FORT.md`) stands on a low point on the western shore of Merrow Bay, about 4.3 km west of Aldhaven, placed to command the roadstead, where four ships ride at anchor. What it guards doesn't read: it is not at the bay's mouth, a narrows, the entrance to the city's harbour or a river mouth, and an anchorage alone doesn't explain it.

Ideas: move it to where it visibly closes a passage, or give it something beside it worth guarding. Still to ask: which details look thin (walls, guns, the inside, people, the land round it). It is the same in every world and marked `S.quiet`, so the home rivers ignore it, but moving it still changes the home plan: check with `tools/digest.py --diff`.

### 18. The Giant's Ridge is two to three times longer than it needs to be (2026-11-27)
Keep its height, so it stays as spectacular as it is, and shorten mostly the parts that don't stand high. Today (`src/03_sites_ridge.js`, `docs/EMBANKMENT.md`, data in `docs/embankment_data.json`) the bank is 2000 m long, on a fixed line of 70 points from (-6614, -652) to (-7966, -2100), with the valley round it fixed too. How high it stands over the land beside it, from the south-east end:

| along the bank | 0–350 m | 350–560 m | 560–1500 m | 1500–1900 m | 1900–2000 m |
| --- | --- | --- | --- | --- | --- |
| height | 0 → 10 m | 10 → 15 m | 20 → 33 m | 18 → 10 m | 10 → 0 m |

So it stands 20 m or more for about 950 m, 15 m or more for about 1100 m and under 10 m for about 450 m in all. Two to three times shorter would be about 700 to 1000 m: cutting the low ends alone gets to about 1.1 km, so the high middle would get somewhat shorter too, or the valley's sides steeper or closer together, which means changing its fixed ground as well as its line. The ridge was cut from seed 0's west road and the home plan was redrawn round it, so a new line changes the home plan: check with `tools/digest.py --diff`, `tools/ridgewalk.py 0 1 2` and `tools/invariants.py`.

### 19. A new kind of place, after a fault in the generated country (2026-11-27)
![The hump as the user found it](img/mound.png)

The user found this where the country's generation went wrong. They find it very memorable and mysterious, and it is to be the template for a new place.

**What the user saw.** A dirt track runs straight into a tall, narrow hump of bare brown earth and up its face to two small posts on the top: the rails of a timber bridge. From the bridge a stream is seen flowing along the top of the land between steep green banks. In the first picture those banks are the row of steep, peaked green hills behind the hump, and the blue line above them along the horizon is the stream's water, seen edge-on.

**The user's idea.**
- The raised banks curve inward. That would be a natural place for an old earthen fortress, now used as the marketplace of a nearby village, or with several villages close by.
- The walls are jagged and peaked, and that is a really nice look to keep.
- It should be built away from the main map first, until the place and its immediate surroundings are built, look nice and feel authentic. Only then is it put back into the game world. (The user wrote "You were built away from the main map"; read here as "it should be built away from the main map".)

**Decided by the user (2026-11-27).**
- **A single spot**, not a kind of place the generator makes elsewhere.
- **Several villages share it**: the market in the old fortress serves the villages round about, not one village.
- **The stream is part of an irrigation system.** The model would be the floated water meadows of 17th-century England: a main carrier taken off the river upstream at a weir and a hatch, carried on its own bank at a level above the meadows, feeding small carriers along the ridges of the meadow beds, with drains in the furrows between and hatches at the branches to flood the grass early in the year. The raised stream becomes that main carrier, and its jagged, peaked banks stay.
- In talk the place has been called after Yarnbury Castle, a real hillfort whose sheep fair was one of the examples. In the game it gets a stand-in name of its own.

**In progress since 2026-11-28** as a map of its own, a start in New Game (the user's rule for major places: built apart, never laid over the generated map; put into the main map later, which then adapts to it). Notes in `docs/YARNBURY.md`.

![Where it is: the red arrow on the left](img/mound-map.webp)

**Where it is** (in the land beyond as it was until 2026-12-08: item 14 then redrew it at half its spacing, so these coordinates and the fault they describe no longer match the game; the place itself goes on in Yarnbury). Seed 0 (the artifact has no `?seed=`), in the country west of the home country (lattice cell -1, 1), about 17.5 km west of Aldhaven and 7 km beyond the home mountains. Found with a headless search on 2026-11-27:
- **The stream** is river 3 of that country, a tributary that joins river 0 (the larger river towards the coast) at (-17627, -104). Upstream it crosses a plateau with its water at 32 m, the land 0.5 m above it. Where the plateau ends, near (-17320, -879), the land falls to 14–18 m, but the water keeps its level: for 945 m, from (-17320, -879) to (-17611, -116), it runs up to 18 m above the land beside it (highest at (-17501, -659)). It curves west, then south, and drops about 12 m to river 0's level only at the join. Its banks are drawn as steep, jagged slopes from the land up to the water.
- **The two humps** are where two lanes cross it on timber bridges. A bridge's deck is set 1.6 to 5 m above the water (`deck` in `waysFromGen`, `src/03_wild.js`), so each lane climbs about 16 m on a bank of bare earth some 75 m long: lane 17 at (-17441, -754), deck at 33 m on land at 17.6 m (most likely the one in the user's picture, on their route), and lane 78 at (-17473, -577), deck at 32.3 m on land at 14.8 m.
- **The same fault elsewhere** (rivers more than 3 m above the land for over 150 m, in the same search): cell (-1, 1) river 5 near (-17589, -6876), 604 m long and up to 54 m high, and river 4 near (-17525, -5511), 313 m, 19 m; cell (-2, 1) rivers 4, 1 and 5 near (-26700, -950), 420–474 m long and 13–18 m high, where three streams meet. So the look can be studied in more than one place.

![From the air: the stream on its raised bank, and the lanes' humps where they cross it](img/mound-air.png)

**What it means for the build.** The raised stream comes from the river's water level being kept while the land under it falls away, so today it exists only by chance and only in these spots. Fixing the river fault (in `src/03_water.js` or the land) would remove it from here, so the place should be made on purpose, as its own landmark or kind of place, before such a fix. The scripts used for the search and the pictures are in the session's scratchpad and not kept: the search reads `World.planBox`, each country's `ways.tracks` (with `T.h`), `ways.bridges` and `land.rivers` (`P`, `wl`, `w`) against `terrainRaw`.

### 20. Guards above all, and other people too, need clothing of their period (2026-11-27)
The game is set in 1652. Today (`LOOKS` and `drawHuman` in `src/01_textures.js`) the city's guard wears what a medieval guard would: a mail shirt, a red tabard with a gold cross, a round steel cap and a spear. The people come from `randomLook` and `lookByWealth` (`src/04_city.js`), built from parts such as shirt, trousers, boots, robe, hood, cape, apron and hat. The robe, hood and tabard read as medieval more than seventeenth-century. Fort Merrow's sentry, gunner and sergeant (`src/03_sites_star.js`) get only a hat, a red coat and breeches.

Ideas, for a town watch and a garrison of about 1650: a broad-brimmed felt hat or an open steel helmet (morion or cabasset), a buff leather coat, a sash, a bandolier of powder charges, breeches with stockings and shoes, a halberd or partisan for the watch and a musket for the garrison. Townsmen in doublet or long coat with a falling collar, breeches and stockings; women in bodice and skirt, with a white cap or coif, a collar or kerchief and an apron. The sprites are small, so each piece must read at a few pixels: a hat's brim, a collar, a sash. Any colours or badges meant to mark a city or a country tie in with the setting, which is the user's to decide (`docs/SETTING.md`).

The user said on 2026-11-27 that these ideas go in the right direction.

## Done

- **3. The world should not end** (2026-11-12): the world goes on as a lattice of countries, with roads running out of each. Merged in PR #3, notes in `docs/ENDLESS.md`.
- **4. Elder Scrolls names and lore replaced** (2026-11-12): stand-in names, listed in `docs/SETTING.md`.
- **5. The main menu shows the version and recent changes** (2026-11-12; built 2026-12-08): `docs/CHANGES.md` is a list of changes for players, newest first, one numbered and dated entry per merge to main, in plain words about what a player notices (filled in back to the first artifact of 2026-11-13). `build.py` puts it into the game as data (`CHANGES` in `src/11_ui.js`) and refuses a list whose numbers don't count down by one or whose dates run backwards; nothing else goes in, so building twice gives the same files. The newest entry is the version, shown before the load-time line on the title ("Version 24 · 8 Dec 2026 · Loaded in … s · engine check … ms"). A *What's new* button on the main menu opens the list in a panel that scrolls. A small gold "new" sits on the button until this device has opened it since the newest entry (a first visit too), remembered in `localStorage` as `onecity_aldhaven_news`.
- **8. Finding a village no longer stops fast travel** (2026-11-14): merged in PR #2.
- **9. The music mix** (2026-11-13; built 2026-12-08): the harp and pizzicato are about 5 dB quieter (`INSTRUMENTS` in `src/02_music.js`: harp `level` 0.34 → 0.19, pizz 0.6 → 0.34), so they sit under the melody lines; their sound is unchanged. Measured with `tools/music.py`, before → after, by `loudDb` (new: the 95th percentile of an instrument's 100 ms windows, how loud its attacks are, which the mean of a sparse pluck hides): in `wild 0` the harp went from −27.5 to −32.5 dB and the pizzicato from −23.8 to −28.5, against −18 to −21 for the flute, violins, horn and reed; in `wild:rain 0` the pizzicato from −24.7 to −29.2 (its peak, the loudest of any instrument, from −5.3 to −10.1) and the harp from −30.4 to −34.8. The music as a whole is 3 dB quieter: the factor in `SFX.applyVolumes` (`src/02_audio.js`) went from 0.55 to 0.39, so it reaches saved settings too, and the slider's default stays at 0.5.
- **10. More kinds of road** (2026-11-14): high roads, cart tracks, lanes, green lanes and hollow ways by the traffic they carry. Merged in PR #2.
- **13. The game's own cursor** (2026-11-27; decided and built 2026-12-07): the menus and the map have cursors of the game's own, drawn in code as it loads (`genCursor` in `src/01_textures.js`). The first, a brass arrow and pointing hand shaped like the old system cursors, was merged in PR #19; the user found it "far too Windows XP" and asked for "something more 90s RPG". A dagger and an armoured gauntlet followed (PR #20), which the user found too military. So they are now a quill to point with (a barbed feather, a cut horn barrel, an inked nib) and a pointing hand over buttons, like the hands printed in the margins of old books (a linen cuff with a frill, a red velvet sleeve with a brass button), drawn in the manner of the 1990s RPGs: a few shapes shaded in five tones each on a 32-pixel grid, 32 px with a 64-px image for sharp screens. They show on the title, every panel, the Paused screen and the map with its survey sheet, buttons and travel bar; a disabled button keeps the quill. Decided by the user: menus only, so play keeps the crosshair (the pointer hidden while captured) and drag-to-look keeps the system cursor; a released pointer stays as it was (paused until a click); touch is unchanged. `tools/cursors.py` reads which cursor each screen has and draws a contact sheet.
- **15. Fast travel stops in sight of a landmark, not where it is found** (2026-11-27; decided and built 2026-12-08): a landmark is still found as far off as before (`discR`: its message, its name across the screen, and it goes on the map, which the survey relies on), but the journey goes on, and stops once ("You come upon …") when it comes within the landmark's stop distance (`stopR`, measured by `siteStopD` in `src/03_sites.js`). Each was chosen by rendering the view from where travel stops: Greywatch 90 m; the Ninefold Stones 40 m (from 60 m the brow of their hill hides all but the stones' tops); Mirrormere 110 m from the middle of the hamlet (the site's middle is the lake's, the hamlet stands 150–250 m east of it); Kestrel Tower 80 m from the tower; Gullscar Light 100 m from the lighthouse (it stands 167 m south of the site's middle); Halewood House 180 m (down the avenue, the house at its end); Fort Merrow 200 m from its middle (some 70 m beyond its bastions, the glacis, palisade, ravelin and walls in view); the Giant's Ridge 60 m from the part of its crest where the bank stands 12 m or more above the land (beside it, that is 60 m from the crest; along its road, some 300 m onto the bank with the valley falling away below, not in the wood before the bank begins; `ridgeStopD`); Corrinvale 80 m beyond its walls (by road, in the street outside a gate, the gatehouse ahead). Before, travel stopped where it was found, 200–730 m off. Decided by the user: keep finding at today's distances and stop nearer; turning off towards the landmark ("would make it hard to test") and shrinking the find distances were rejected. If the way never comes that close, the journey does not stop for it. A journey that ends there anyway (its goal is that landmark's road end, its end lies in sight of it, or less than 100 m is left) arrives as before with no stop short of it. The landmarks found on a journey and not yet stopped for go with it across a stop and *Go on* (not into the save, so old saves are unchanged), except one you walked up to in between. Landmarks found earlier, small places (55 m), danger, water, walls, keys, taps and touch are as before. Found on the way: "Follow this road" never arrived; at its fork or end it stood still until "Your way is blocked." (hidden until now, as a road to a landmark used to stop at the find). It now arrives with "The road forks here." or "The road ends here.", or "You come upon …" where the road ends at a landmark found on the way. Left as they are: Mirrormere's road end (`S.road[0]`) is 280 m from the site's middle, but at the hamlet's eastern houses, 75 m from the hamlet's middle; Halewood's is 500 m from the house, where its drive begins (the drive is in the road network). There is only one town, so Corrinvale was tested three ways. `tools/travelstop.py` (new) travels past every landmark, walking straight on, by a way that comes within finding range but not stopping range, and by road to the landmark itself, plus journeys by road through Corrinvale (twice), along the Ridge, past Greywatch and past the Stones (stopped by a key in between and taken up again), and "Follow this road" to Greywatch. It reports where each is found and stops and checks *Go on* afterwards, then photographs the view from each stop (`tools/out/travelstop/_sheet.jpg`).
- **17. Music fades in and out** (2026-11-27; built 2026-12-08): every piece, the old generative tracks too, comes in from silence over 5 s (`FADE_IN` in `src/02_music.js`, the gain rising as x², a slow start). On a change of place the playing piece goes on under a 6 s fade (`FADE_OUT`, falling as (1 − x)²), and the next begins 4.5 s in (`HAND_OVER`), when the old one is at about −24 dB, with its own fade-in; the old piece's nodes are let go a second after its fade ends. Two cases the plan did not name: when the new place has the same music (the city, the towns and houses all play the old day track) it plays on with no fade, and on coming back before the hand-over (out of a door and in again) the old piece comes up again over 3 s. A piece that ends by itself, and music turned down to 0, still fade in about 3 s as before. Checked live in headless Chrome (muted) by sampling the fade gains every 0.5 s.
