# Real places, and games to learn from

24 December 2026. The owner asked: "Study other games and I was curious if we could use 3d replications of real cities." Earlier the same day he had asked whether anything could be used from a fan-made browser port of Need for Speed: Most Wanted (answer: nothing of EA's, only ideas; see the end of this note).

Three researchers worked side by side, one on each angle below. This note is their reports, lightly tidied.

## How far to trust it

- **Licences here are "reported as", not read.** The session's network could not open the licence pages themselves (developers.google.com, www.mlit.go.jp, maps.gsi.go.jp, osmfoundation.org, blog.playstation.com). What is said about them comes from search summaries on 24 December 2026. Only pages on GitHub were read directly. Before anything is shipped on one of these sources, its licence has to be read.
- Where a line is marked [memory] or [M], it is the researcher's own recollection and was not checked. [S] means it was seen in a search summary only.
- None of this is legal advice.

## The short answer

- **A modern photographed city, no.** Google's photorealistic cities may only be streamed live: they may not be kept, restyled or shipped with a game, and they cost money past a small free allowance. They would also not match a drawn feudal town.
- **Real ground, yes.** What suits this game is the real shape of the land, not real buildings: a real mountain pass and its road to drift down, or the real plan of an old post town dressed with the game's own buildings and given an invented name.
- **A modern city as a second era, later.** Japan's own open city models (Project PLATEAU) are reported as free to use, change and sell with a credit. They are modern buildings, so they only make sense if the story visits the present.
- **Almost no game uses a real place one to one.** They keep the outline and the landmarks, rebuild the distances for play, and change the names.

What to try first, in order: a real pass as the ground; then a post town's real plan; a modern district only when the story calls for it.

## 1. Real cities as 3D data, and what the licences allow

#### Real cities as 3d data: what is allowed, and what would serve this game

How far this is verified: this session's network blocked the licence pages themselves (developers.google.com, www.mlit.go.jp, maps.gsi.go.jp, osmfoundation.org). I read only GitHub pages directly. Everything else below is "reported as", from search summaries of the official pages (searched 2026-12-24). Read the licence itself before shipping on any of it; those four hosts would have to be allowed in the session's network settings for an agent to do so.

#### Short answer
Yes, legally and cheaply, but not with the source he is probably picturing. Google's photoreal cities cannot be kept, restyled or shipped. Japan's open government data can. For a feudal, hand-drawn game the useful real-world data is the ground (hills, a pass, a road line, a river), not the buildings.

#### The sources

Google Photorealistic 3D Tiles: do not use.
- Reported terms: stream live only. No offline use, no pre-fetching, storing or caching beyond the limited exceptions, no extracting or tracing geometry from it. Your own 3D objects may sit on top only if they are not derived from the tiles.
- That rules out baking a city into the game, and almost certainly a cel-look rebuild. No wording about games was found.
- Needs a key and a billing account. Reported price: 1,000 free sessions a month, then about $6 per 1,000. Google's credit must stay on screen.
- Heavy on a phone (a stream of textured photogrammetry). Coverage of Japan was not confirmed.

Project PLATEAU (Japan's land ministry): the best city source.
- Reported licence: CC BY 4.0 and similar open licences (the FAQ also names the Public Data Licence 1.0, ODC BY and ODbL). Copying, shipping with the game, changing and selling are allowed with a credit, and no application is needed.
- Reported credit form: "3D City Model (city name), MLIT, modified". Check each city's dataset page: copyright sits with the municipality, and photo textures can carry third-party rights.
- Coverage: sources disagree, roughly 300 to 330 cities by 2026, with about 500 targeted by March 2028.
- Detail: LOD1 is box buildings with heights (light); LOD2 adds roof shapes and photo textures in city centres (heavy). It also includes terrain and roads.
- Into three.js: the official PLATEAU GIS Converter (MIT, verified on GitHub) turns CityGML into glTF, OBJ or 3D Tiles. Official Unity and Unreal SDKs (MIT) are pitched at games and include a driving sample.
- I found no commercially released game using it, only samples and hackathon entries.

OpenStreetMap (ODbL): good for street plans, rivers and footprints.
- Reported: the foundation's FAQ names games as an allowed use. A game is a "produced work", so it owes a visible credit ("© OpenStreetMap contributors", with a link) and share-alike does not reach the code or art.
- The grey area (my reading, not a ruling): a browser game ships its data files. If one of them is in effect a reworked copy of OSM data (a road network as JSON), that file may count as a derivative database and would have to be offered under ODbL. Only that file, never the drawings or the game.

Overture Maps: no advantage here. Its buildings and roads are reported as ODbL because they come from OSM, so the duties are the same, with more tooling.

Cesium ion and Cesium OSM Buildings: streaming service, account and token. Reported: free tier for personal and non-commercial use; commercial from about $149 a month. It is OSM data behind a paywall; skip it.

Mapbox: reported product terms (July 2026) limit caching to 30 days on the same device and forbid exporting or storing map content. Streaming only; skip it.

Elevation.
- GSI elevation tiles (5 m and 10 m grids, Japan): the only data fine enough for a mountain road. Reported: commercial use and modification allowed under the GSI content terms, with credit "made by processing GSI Tiles (elevation tiles)". Unresolved: one source treats them as credit-only, but GSI survey products can need an application under the Survey Act when copied into a product. Ask GSI once before shipping.
- ALOS AW3D30 (30 m, JAXA): reported free for commercial use with a JAXA credit. Too coarse for hairpins, fine for distant mountains.
- SRTM: public domain from my own knowledge, not checked today. 30 m as well.

Tools.
- NASA-AMMOS 3DTilesRendererJS: Apache 2.0 (verified), works with three.js, has Google and Cesium ion login plugins and a hard memory cap. It is only needed for streamed tiles, which this game should avoid.
- Streets GL (OSM in 3D in the browser): its own README says it likely needs a discrete GPU. A reference, not a part.
- For this game the tool is a small offline script that turns a heightmap PNG plus a road polyline into the existing terrain and road code.

#### What i would do in his place
1. Cheapest, try first: a real pass as the ground. Cut a few square kilometres of GSI elevation around a real mountain pass, take the road centreline from OSM, bake both into one small heightmap and one spline shipped with the game (a few hundred kB, no key, no bill, works offline). Smooth and narrow it by hand, because 5 m data is too rough to be a drivable surface on its own. Dress it with the existing cedars and thatch. Two credit lines. This feeds the Night Pass milestone and the new drifting directly.
2. Medium: the real plan of an old post town. Streets, river and hill from OSM and GSI, every building his own. Edo-period maps are out of copyright and fit the era better than today's street grid. Cost is hand placement, not licences.
3. Dear, later: a modern city as a second era. PLATEAU LOD1 boxes for one district, redrawn in the cel look. Legal and free, but it needs a second art style, and LOD2 textures are too heavy for a phone. Only when the time-travel story calls for it.
Never: Google, Mapbox or Cesium streams. They cost money, need a connection, and cannot be restyled or kept.

One caution from the repository's own notes (docs/research/setting.md): they say no real clans or crests and to check coined names for real-place collisions. Using a real pass's shape is compatible with that if the place is renamed, but the credit lines will still name the data sources.

#### Sources
- https://developers.google.com/maps/documentation/tile/policies : Google's caching, offline, extraction and overlay rules. Summary only; host blocked.
- https://developers.google.com/maps/billing-and-pricing/pricing : 1,000 free then $6 per 1,000 root requests. Summary only.
- https://github.com/keplergl/kepler.gl/pull/4839 : a third party's reading that clipping Google tiles into a mesh is barred. Summary only.
- https://www.mlit.go.jp/plateau/faq/ : PLATEAU licences, no application needed, commercial use. Summary only; host blocked.
- https://www.mlit.go.jp/report/press/toshi03_hh_000078.html : credit permits copying, redistribution, modification, commercial use. Summary only.
- https://www.mlit.go.jp/plateau/learning/supporttool/ : the SDKs are aimed at games set in real cities. Summary only.
- https://raw.githubusercontent.com/Project-PLATEAU/PLATEAU-GIS-Converter/main/README.md : output formats (glTF, OBJ, 3D Tiles), MIT. Read directly.
- https://raw.githubusercontent.com/Project-PLATEAU/PLATEAU-SDK-for-Unity/main/README.md : MIT. Read directly.
- https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ : games allowed, produced work versus derivative database. Summary only; host blocked.
- https://osmfoundation.org/wiki/Licence/Attribution_Guidelines : credit must be visible near the work. Summary only.
- https://www.overturemapsapi.com/terms and https://registry.opendata.aws/overture/ : Overture buildings and roads under ODbL. Summary only; the first is a third-party site.
- https://cesium.com/pricing/ : plan prices and the non-commercial free tier. Summary only, partly via aggregators that disagree.
- Mapbox Product Terms, 21 July 2026 (PDF on cdn.prod.website-files.com) : 30-day same-device cache, no export or storage. Summary only.
- https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html and https://maps.gsi.go.jp/development/ichiran.html : GSI content terms, credit wording, Survey Act applications. Summary only; host blocked.
- https://www.geolonia.com/credit/ : a company treating GSI elevation tiles as credit-only. Summary only.
- https://www.eorc.jaxa.jp/ALOS/en/dataset/aw3d30/aw3d30_e : AW3D30 free for commercial use, JAXA credit. Summary only.
- https://raw.githubusercontent.com/NASA-AMMOS/3DTilesRendererJS/master/README.md and its LICENSE file : Apache 2.0, plugins, cache caps. Read directly.
- https://raw.githubusercontent.com/StrandedKitty/streets-gl/dev/README.md : OSM renderer, discrete GPU recommended. Read directly.
- /home/user/isekai-delivery/docs/research/setting.md and docs/concept.md : the no-real-names rule and the Night Pass milestone. Read directly.

## 2. Games built on real places, and what it cost them

#### Real places in games: what it costs, and what isekai delivery should take

How far to trust this: 12 searches run 24 Dec 2026; all 3 page reads failed (developers.google.com, www.mlit.go.jp and blog.playstation.com are outside this session's allowed network), so I stopped fetching. Everything below is from search summaries unless tagged [memory]. No licence text was read; every licence is "reported as". None of the seven earlier research notes covers this angle.

#### What i would do in his place
- Do not load a real modern city. Take one real Edo-period road place, condense it by hand, keep our own buildings, and give it an invented name. That is how almost every game below did it, and here it costs only research time.
- Best fit: a Kiso Valley post town on the Nakasendo plus its pass. Narai with Torii Pass, or Tsumago and Magome with Magome Pass [memory for the pairings]. A post town is one street along a road with dogleg bends at the ends, freight office and inns [memory], which already matches "winding road down from a pass into a town" and the toiya job board in setting.md.
- Hook worth knowing [memory, unchecked]: the Nakasendo also crossed Usui Pass, the same pass Initial D made famous. A "feudal Usui" is a real-place joke the fiction can carry.
- Keep the name fictional (Meguri Valley stays). Say "inspired by the Kiso road" in marketing; that gets the recognition without promising accuracy.

#### Three ways games do it
1. From data, near one-to-one. Buys coverage with no layout work; costs licences, bills, download size and a look that cannot match painted cel art.
- Google Photorealistic 3D Tiles: reported as prohibiting caching, extraction and offline use, visualisation only; 1,000 free requests a month, then about $6 per 1,000 (official pricing page, seen in summary). Not usable as game geometry, and modern photo-mesh is wrong for feudal Japan.
- PLATEAU (Japan's government 3D city models): reported as free, including commercial use, with source credit, CC BY 4.0-compatible. Exception: the Osaka Expo 2025 models (released March 2026) are reported as barring commercial use. Check each dataset. Modern buildings only.
- OpenStreetMap: a game is generally treated as a "produced work": credit OSM (a splash or credits screen is accepted), game stays yours; but on request he must hand over the derived database, and whether shipped 3D model files count as a database is reported as unsettled.
- Tokyo Xtreme Racer: store page says "faithfully recreated" Shuto Expressway; I found no developer account of method or permissions. Microsoft Flight Simulator: not researched beyond [memory].
2. Condensed by hand so it feels like the place. This is the norm.
- Forza Horizon: Playground's art director said the Australia map is "not supposed to be representative" of the real map, built for flow; Mexico was described as a "greatest hits"; overall shape fictional, individual spots modelled from real ones.
- Japanese Drift Master: fictional "Guntama" (Gunma + Saitama), 250 km of roads, real landmarks dropped in; criticised as pretty but empty (already in comparables.md). Lesson: size without density loses.
- Yakuza: Kamurocho is a renamed Kabukicho; real shops such as Don Quijote appear only under licence, and Persona 5 had to call its copy "Rocinante". I found no Sega statement on why the district was renamed.
- Initial D renamed Haruna to "Akina" but kept other pass names [memory].
3. Historical place rebuilt.
- Ghost of Tsushima: Sucker Punch's own post (seen in summary) calls it a love letter, not a recreation; the island's outline is kept, the interior mixed with mainland scenery; the real mountains were flattened because they hurt travel; reference trips for sound and leaf scans.
- Assassin's Creed Shadows: about 80 km² of condensed central Japan, with a deliberately more realistic scale so mountains feel like mountains.
- Ishin and Rise of the Ronin: nothing verified.
Pattern: keep the silhouette and landmarks, rebuild distances for play.

LEGAL, IN PLAIN TERMS (not legal advice)
- Japan, buildings: a Japanese law firm's summary of Copyright Act Article 46 says buildings may be shown in games without consent; the exception is buildings that count as art. Edo-style vernacular houses are not anyone's property as a design.
- Brands and signs: the search did not settle trademark. What developers do is licence or rename. He should invent every shop name, crest and sign (setting.md already says so).
- Real living places: Tsumago and Narai are inhabited and trade on their name. A fictional name avoids implying endorsement or copying a present-day shopfront.

#### Public-domain sources for the layout
- Gokaido bunken nobe-ezu: the shogunate's own strip survey of the five highways, begun 1800, seven years' work; Tokyo National Museum, on ColBase. It shows each post town building by building [memory]. ColBase reuse terms not confirmed; the 1976to2008 printed reprint is a separate publication.
- The Sixty-nine Stations of the Kisokaido, Hiroshige and Eisen, from 1835: about 70 prints, one per station (Tsumago by Hiroshige, Magome and Narai by Eisen). The prints are long out of copyright; a museum's photo of one may carry its own terms (British Museum credits its images), so take scans from institutions with open-access policies [memory: Cleveland, the Met] and check each.
- Not verified: Kisoji Meisho Zue (1805 guidebook), and Japan's survey agency elevation data for a real pass (GSI terms reported as CC BY-compatible with credit). A real heightmap of the pass, hand-edited, would be the cheapest "real" ingredient.

SOURCES (all seen as search summaries only; none opened)
- https://developers.google.com/maps/documentation/tile/policies : Google tile rules on caching, offline use (fetch blocked)
- https://developers.google.com/maps/billing-and-pricing/pricing : 3D Tiles free cap and price
- https://github.com/keplergl/kepler.gl/pull/4839 : third-party reading of Google's extraction ban
- https://www.mlit.go.jp/plateau/site-policy/ : PLATEAU policy (fetch blocked)
- https://www.geospatial.jp/ckan/dataset/plateau : PLATEAU free including commercial use
- https://www.moguravr.com/3d-model-and-point-cloud-data-of-the-osaka-kansai-expo-2025-venue-released-free-of-charge-as-part-of-project-plateau/ : Expo dataset bars commercial use
- https://osmfoundation.org/wiki/Licence_and_Legal_FAQ : produced work, duty to supply derived database
- https://osmfoundation.org/wiki/Attribution : splash-screen credit for games
- https://help.openstreetmap.org/questions/34454/osm-3d-maps-for-games : 3D model files unsettled
- https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/ : Sucker Punch on tribute not replica (fetch blocked)
- https://www.espn.com/esports/story/_/id/29524519/how-made-world-ghost-tsushima : mountains reduced for travel
- https://stevivor.com/features/interviews/forza-horizon-3s-australia-map-and-city-selection-explained-by-art-director-ben-penrose/ : flow over geography
- https://www.topgear.com/car-news/gaming/secrets-behind-a-forza-horizon-world-map-playground-games-spills-all : Horizon map method
- https://simulationdaily.com/news/jdm-japanese-drift-master-story-mode-campaign : Guntama 250 km
- https://www.gamespark.jp/article/2025/01/27/148858.html : real landmarks in Guntama
- https://screenrant.com/yakuza-persona-5-don-quijote-japan-games-jrpgs/ : Don Quijote licence, Rocinante
- https://www.engadget.com/2018-03-15-yakuza-6-kabukicho-real-life-comparison.html : Kamurocho against Kabukicho
- https://gamesradar.com/games/assassin-s-creed/the-assassins-creed-shadows-open-world-map-is-about-the-same-size-as-origins-egypt-but-exists-on-a-more-realistic-scale-because-ubisoft-really-wanted-the-mountains-to-feel-like-mountains : Shadows size and scale
- https://monolith.law/en/general-corporate/building-image-use-illegal : Article 46 summary
- https://www.japaneselawtranslation.go.jp/en/laws/view/3379/en : statute text, to read
- https://colbase.nich.go.jp/collection_items/tnm/P-582 : road survey record at Tokyo National Museum
- https://ndlsearch.ndl.go.jp/rnavi/maps/kaido : National Diet Library guide to highway maps
- https://www.hiroshige.org.uk/Kisokaido_Road/Kisokaido_Road.htm : Kisokaido series, dates and artists
- https://www.playstation.com/en-us/games/tokyo-xtreme-racer/ : "faithfully recreated" expressway

## 3. Games to learn from, for what is being built now


#### How far to trust this
- **No primary page could be opened.** Four fetches failed (jmeiners.com, mellowarpeggiation.itch.io, ea.com, www.gamedevjourney.co.uk are outside this session's allowed network), so I stopped fetching. Allowing those hosts would let the two best sources be read properly.
- **[S]** means I saw it in a search summary only. **[M]** means my own unchecked knowledge of the game. Nothing here is verified against a developer's own page.
- No developer statement on drift internals was found for OutRun 2, Ridge Racer, art of rally or Initial D. The drift items are observed behaviour, not documented design.
- This angle did not cover the owner's real-cities question, and no licences or prices were involved.

#### 1. Drifting on a mountain road
1. **One clear trigger, then a separate "drift state"** (OutRun 2, Ridge Racer). Lift or tap brake while steering and the car snaps into a slide with its own rules; it is not ordinary grip physics pushed past a limit. In the first Ridge Racer the car counter-steered and straightened itself; Revolution removed that and cars spun. [S]
2. **Steering in the slide adjusts the line, not the spin** (OutRun 2). Counter-steer nudges the car sideways and changes its angle, and "if you drift too far, apply more gas to correct". [S]
3. **Price the slide in speed, gently** (OutRun 2, Ridge Racer). OutRun 2 drains speed steadily until exit; Ridge Racer 1 lost almost none; Revolution's heavy loss is remembered as worse. [S] A small drain suits the concept's "pace versus cargo" tension.
4. **Ship two presets, and make them visibly different** (Japanese Drift Master, 2025). Its arcade mode pivots the rear into an easy slide. Players complained about hidden automatic counter-steer "railroading" them, a greyed-out assist toggle, and presets too alike. [S, reviews and Steam posts]
5. **Angle-limited auto counter-steer** (CarX, Initial D Arcade Stage). The game caps slide angle so a spin needs a real mistake. [M]
6. **Camera lags the car's nose and follows its direction of travel** (art of rally, Initial D), so the car is seen sideways and the road ahead stays in view. [M]

**Touch.** Players ask for auto-accelerate because holding a pedal tires the thumb; tilt is divisive; small buttons get missed; adjustable sensitivity and placement are praised; one-button drift games are called shallow. [S, user reviews] The owner wants accelerate, brake and reverse, so auto-gas should be an option only. I would try steering under the left thumb, with gas and a brake that becomes reverse at standstill under the right, and the drift triggered by brake-while-steering so no fourth button is needed.

**Do first:** items 1 and 2 together, then the camera.

#### 2. A 3D car in a still painting
The lab already has the camera fit, a depth-only wall with a door hole, a ground shadow and a light change at the cut. Going past that:
1. **Build the blockout first, then paint over it** (FF7 to IX, Resident Evil). The game camera is the render camera by construction, so nothing needs fitting. [S] This is the lab's untried "save a guide to paint over".
2. **Depth as a few hand-cut layers, not per-pixel** (FF7). Each walk-behind piece gets one depth value. [S, forums and the FF7 modding wiki] A painting has no true depth, and per-pixel depth was reported as fiddly even for rendered scenes. [S]
3. **A walkmesh** (FF7): the car may only stand where the painted ground is. [S]
4. **A shadow matte**: unseen stand-in geometry receives the car's shadow and is multiplied over the picture, so the shadow can climb a painted step or wall. [S, Unity forum]
5. **Per-scene light rig, or light zones** (Resident Evil, Grim Fandango): the car's light direction and colour come from the painting. [M]
6. **Cut on a threshold, keep screen direction** (Resident Evil): the control heading held at the moment of the cut stays valid until released. [M]

What breaks it: feet or wheels sliding, a shadow that ignores painted objects, an actor sharper or more saturated than the picture, scale drift far from the fitted spot. [M]

**Do first:** item 1, because it removes the fitting work from every later scene.

#### 3. Delivery as the whole game
1. **Cargo loose in the bed** (Easy Delivery Co.). The game reportedly began as boxes dropped in a kei truck to test physics; previews tell of tipping and scattering parcels. [S]
2. **Cargo changes the handling, and weather weakens the container, not the goods** (Death Stranding). [S, guides]
3. **The return trip is the reward** (Initial D, concept.md): empty and downhill, the car is free. [M]
4. **Upgrades open roads, no timers** (Promise Mascot Agency, SnowRunner). [M; already in comparables.md]
5. **Events as a deck dealt onto authored sockets, with cooldowns and progress gates** (DayZ zone cooldowns; Bethesda's GDC 2011 talk on planned roving encounters). [S]
6. **Deal the event onto today's job route**, not at random, so it is met. [my inference]

**Do first:** item 1 with a single cargo, since it is what makes the drift matter.

#### Sources (all search summaries; no page was read)
- https://www.jmeiners.com/pre-rendered-backgrounds/ : depth rendered with each background, matching near and far planes, planar shadows. Fetch blocked.
- https://discussions.unity.com/t/pre-rendered-backgrounds-with-dynamic-shadows/943459 : shadow matte multiplied over the background.
- https://www.dmelhado.com/blog/prerendered-backgrounds-with-blender-and-godot/ : depth calibration is finicky.
- https://matiaslavik.codeberg.page/prerendering-hdrp/ : hand-drawn picture over a rendered template, keeping depth.
- https://gamedev.net/forums/topic/506863/ : layers with one depth value each.
- https://ff7-mods.github.io/ff7-flat-wiki/FF7/Field : FF7 field file holds camera matrix, walkmesh and 2D layers.
- https://www.gamerevolution.com/review/34374-outrun-2-review : gas corrects an over-rotated drift (2004 review).
- https://bubbles.town/entry/44769707 : OutRun 2 drift drains speed steadily; counter-steer nudges sideways.
- https://ridgeracer.fandom.com/wiki/Drifting and https://gamefaqs.gamespot.com/boards/198476-ridge-racer-revolution/80938609 : lift-to-drift, self-straightening in Ridge Racer 1, spin and speed loss in Revolution.
- https://www.dualshockers.com/jdm-japanese-drift-master-review/ and https://steamcommunity.com/app/1153410/discussions/1/600779252329098755/ : arcade versus simcade, assist complaints.
- https://mellowarpeggiation.itch.io/drift-king/devlog/576431/drift-mechanics-deep-dive : a drift-model devlog worth reading. Fetch blocked; not used.
- https://www.gamedevjourney.co.uk/home/developer-diaries/unity-diaries/easy-delivery-co : kei truck and boxes origin. Fetch blocked.
- https://appsupports.co/1179421849/grid-autosport/negative-reviews and http://forums.toucharcade.com/showthread.php?t=281908 : touch-control complaints.
- https://www.techradar.com/how-to/death-stranding-cargo-management-how-to-efficiently-spread-your-cargo-weight : cargo balance and timefall (player guide).
- http://blog.joelburgess.com/2011/03/gdc-2011-transcript-motivating-players.html : planned roving encounters (GDC 2011).
- https://community.bohemia.net/wiki/DayZ:CE:_Ambient_Spawner : zone cooldowns.
- Repository, read directly: /home/user/isekai-delivery/docs/concept.md, /home/user/isekai-delivery/docs/research/comparables.md, /home/user/isekai-delivery/docs/house-look-test.md.

## The browser port of Need for Speed: Most Wanted

Looked at the same day, by search only. The browser versions of the 2005 game are unofficial fan ports of the original PC game (the address most often named is web.nfsmwo.com); reports disagree on how complete they are, and one tracker of such ports calls the browser version not real. A fan decompilation exists on GitHub; its own readme says it holds no game assets and needs a copy of the game.

- **Nothing of it can be used.** The code, cars, city, sounds and look are EA's, and a fan port does not change that.
- **Ideas are free to take:** a slide that is easy to start and hold, a camera that shows the slide and widens with speed, and being chased as a structure (pressure that rises, roadblocks, getting away), which fits the owner's idea of driving through a war.
- **Parts that may be used:** the Rapier physics engine has a ready-made vehicle controller and is under Apache 2.0, and cannon-es is under MIT (both licence files read on GitHub). Neither is needed while the game's own small driving model does the job.

Sources: <https://vgtimes.com/gaming-news/171880-need-for-speed-most-wanted-2005-gets-an-experimental-browser-port.html>, <https://isitported.com/series/need-for-speed/>, <https://ai.satyajit.si/articles/nfsmw-online>, <https://raw.githubusercontent.com/dbalatoni13/nfsmw/HEAD/README.md> (read), <https://raw.githubusercontent.com/dimforge/rapier/HEAD/LICENSE> (read), <https://raw.githubusercontent.com/pmndrs/cannon-es/HEAD/LICENSE> (read).
