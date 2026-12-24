# Car, garage and car-audio assets

Research note, 24 December 2026. Written by a research agent for the first concept pass; see [../concept.md](../concept.md) for what was decided from it. Claims tagged [searched] were seen in search results or fetched files that day; [memory] or [est] are unchecked knowledge or estimates. Most shop pages could not be opened directly, so licences and prices need checking by hand before anything is bought or committed.

## Recommendation (one clear route + fallback)

**Route: CC0 kit now, original hero shell on top.**
1. Adopt the three kkyqr CC0 GLB packs (cars, wheels/tyres, upgrade parts) today as the rig contract, parts library and traffic/greybox vehicles. They are the only source found that is CC0, native GLB, has separate wheel nodes and uses fictional brands, so they can sit in a public repo [searched; READMEs and LICENSE read on GitHub].
2. Build the hero coupe as an original design through the existing AI-art → image-to-3D → Blender pipeline, as a kit: shell, hood, bumpers and wing as separate GLBs. Conform to the kkyqr node names (`Body`, `Hood`, `Door_L/R`, `Wheel_FL/FR/RL/RR`, metres, Y up, +Z forward) [searched]. The toon look should come from your shader and flat palette materials, not from generated textures.

The kkyqr cars are not hero quality: the two coupe previews I viewed are boxy N64-style with pixel liveries [searched; my judgement].

**Fallback:** if the AI shell still looks lumpy under cel shading after one cleanup pass, commission only the hero shell plus two body kits to the same node contract. The cheapest fallback is restyling `rally_coupe_temporal.glb` (1997 turbo coupe, CC0) in Blender [searched].

## Candidate packs/models

| name | source | licence | format | fits toon style? | separable wheels/parts? | notes |
|---|---|---|---|---|---|---|
| Rally Cars Low Poly (89 cars, 10 coupes) | https://kkyqr.itch.io/rally-cars-low-poly-3d-models, https://github.com/kayquer/rally-cars-low-poly-3d-models | CC0 | GLB, 152–230 KB, 2.8–4.5k tris | Medium (retro; swap textures for flat colours) | Yes: 4 wheel nodes, hinged doors/hood/tailgate, separate lights | `catalog.json`; all [searched] |
| Car Wheels & Tires (39 rims, 36 tyres) | https://kkyqr.itch.io/car-wheels-tires-low-poly-3d-models | CC0 | 153 GLBs | Medium | Yes: hub pivot, L/R versions | Gravel/mud/snow tyres suit off-road upgrades [searched] |
| Car Parts (190: 31 types, stock→n5) | https://kkyqr.itch.io/car-parts-low-poly-3d-models | CC0 | GLB, vertex colours | Medium | Single-node parts: wings, front bumpers, aux lights, roll cages, turbos | Upgrade shop and garage props [searched] |
| Kenney Car Kit 3.0 | https://kenney.nl/assets/car-kit | CC0 | OBJ/FBX/glTF | Low (toy-chunky) [memory] | 8 separate wheel models plus debris | [searched]; exact car list unverified |
| Quaternius Cars Bundle (8, incl. sports car) | https://poly.pizza/bundle/Cars-Bundle-FE5IWe6OMk | CC0 | FBX + GLB | Low–medium | Not stated | [searched] |
| GGBot PSX Style Cars | https://ggbot.itch.io/psx-style-cars | CC0 | 2.4 MB zip; GLB unconfirmed | Medium | Unknown | Includes sound effects [searched] |
| Zhabotinsky "JDM Sport '99" | https://sketchfab.com/3d-models/jdm-sport-99-low-poly-model-6dd4ae19c454414d9eed2bc524515d78 | CC BY | Sketchfab download | Good | Unknown | Looks modelled on a real car; avoid as hero [searched + judgement] |
| Nepenthe JDM Style LowPoly Car Pack | https://nep3nthe.itch.io/jdm-style-lowpoly-car-pack-nepenthe | Custom: no distributing original or modified | Untextured | Good | Yes: separated wheels, 3 body kits, 4 wheels, 2 spoilers, pop-up lights | Cannot go in a public repo [searched] |
| Customizable JDM Car NA5 | https://pauglin.itch.io/customizable-jdm-car-na5 | Not shown | .blend/FBX/Unity | Unknown | "Highly customizable" | $9.99 [searched] |
| Synty POLYGON Street Racer | https://syntystore.com/products/polygon-street-racer | Synty EULA | Unity/Unreal/FBX | Good | Yes: modular vehicles, many parts, liveries, 33 presets | Listing showed 199.99, currency unverified; private repo only [searched] |

## AI-generated route

| tool | hard-surface evidence | parts | licence |
|---|---|---|---|
| Meshy 7.1/7.5 | Top marks with Rodin 2.5 in polymedium's head-to-head (https://polymedium.app/benchmark) | 7.5 emits high-poly plus game-ready low-poly with low-distortion UVs; Meshy Edit does part-level edits | Free: CC BY 4.0 with attribution, 10 untextured Lite downloads a month. Paid (about $20/mo): owned, private. Meshy 7 retires 31 Dec 2026 |
| Tripo H3.1 | Vendor pages recommend it for crisp panels | Segmentation; vendor material cites detaching car wheels | Free output is public; sources conflict on CC BY vs non-commercial. Pro about $20/mo |
| Hunyuan3D 3.1 Pro (hosted) | Top-rated in polymedium's 41-engine run, 29 Aug 2026 | Hunyuan3D-Part (P3-SAM + X-Part) | Tencent licence excludes EU/UK/South Korea, reportedly including outputs |
| Rodin Gen-2.5 | Praised for geometry fidelity | "BANG to Parts" | Commercial rights on paid plans (about $24–30/mo) |
| TRELLIS.2 | Best downloadable model per one timeline | None | MIT, self-host |

All rows are [searched], mostly from secondary or vendor sources. No source tested car wheel separation head-to-head.

Realistic workflow for a modular car:
1. Draw or generate original front/side/rear/top concept views with no wheels. Do not put real model names in prompts.
2. Generate the shell in two tools and keep the better one.
3. In Blender, halve and mirror the shell, cut clean wheel arches, and split hood, bumpers and doors. Reduce to roughly 15–30k tris and fix normals; AI normal noise shows up as banding under toon ramps [memory]. Discard the AI texture and use 6–8 flat materials plus a livery texture.
4. Add empties at hubs, hinges and sockets (`Socket_Wing`, `Socket_Roof`), then export GLB.
5. Make each upgrade its own generation or kitbash on a shared socket. Liveries are texture swaps; a lift kit is a suspension offset in code plus kkyqr off-road tyres.

Expect days of Blender cleanup per car, not hours [memory estimate].

## Garage/workshop and audio assets

- **Props:** the kkyqr Car Parts and Wheels packs cover engine parts, tyres and spares [searched].
- **Tools and furniture:** Poly Haven `metal_tool_chest` is CC0 (https://polyhaven.com/a/metal_tool_chest). HydeCo "Shed and Home Props" is 79 CC0 glTF models from Poly Haven's shed collection (https://hydethebooty98.itch.io/shed-and-home-props). Both are photoreal, so override their materials for toon [searched].
- **Lift, jack, garage bay:** https://vinish.dev/free-3d-models/garage-and-workshop is CC BY 4.0; provenance is unverified [searched]. No CC0 low-poly garage interior was found.
- **Engine audio:** synthesise it. https://github.com/rawcommit-dev/engine-sound-synth is MIT and runs on Web Audio. It has inline-6 twin-turbo, blow-off/flutter, gear whine, and exports seamless RPM loops and one-shots as WAV [searched; README and LICENSE read]. Its presets carry real car names, so rename them.
- **Alternative synth:** https://github.com/Antonio-R1/engine-sound-generator is MIT and three.js-based, dated 2021–22 [searched].
- **Tyre skid:** CC0 recordings exist on Freesound (johnnydekk, RutgerMuller) and BigSoundBank "Screeching Tires #1". OpenGameArt's "Car tire squeal skid loop" is CC BY 3.0 [searched].
- **Turbo:** no CC0 blow-off recording was found; use the synth's export.

## Legal notes (trademark/trade dress; licence traps for public repos and web-served assets)

Not legal advice.
- **Case law favours changed lookalikes, not copies.** A French court dismissed Ferrari v. Take-Two because the game car differed in essential features. AM General v. Activision and Saber v. Oovee turned on artistic relevance and not being explicitly misleading. A Hangzhou court treated in-game vehicles as potentially similar goods. US trade dress needs no registration [all searched].
- **Indie practice:** Art of Rally ships unlicensed lookalikes with nicknames and slight design changes [searched]. Toyota has been restrictive about game licensing since 2019 [searched].
- **Safe zone [judgement]:** use a generic long-hood fastback silhouette. Avoid any one car's signature combination, such as the A80's tail-lamp cluster with hoop wing, or the FD's pop-up nose. Blend two or three inspirations, and use an original name and badge. Keep "Supra" out of marketing, file names and committed prompts.
- **Real-car replicas:** a CC BY model of a real car clears only the modeller's rights, not the manufacturer's.
- **Synty:** the EULA bars sharing source files outside the team, and bars uploading them to 3D-generation services [searched].
- **Fab Standard:** secondary sources say no public-repo redistribution; I did not read the full EULA [searched].
- **Web-served GLBs are extractable.** That is fine for CC0 and your own assets. For paid packs, keep them in a private repo and ask the vendor first.
- **CC BY and Meshy free tier** need a credits screen and an attribution file.

## Unknowns to verify by hand

- Current Meshy, Tripo and Hyper3D terms and prices; sources conflict on free-tier ownership.
- Whether the Hunyuan territory clause covers hosted outputs, and whether it applies where you live.
- Real quality of an AI-generated coupe under your cel shader; test two tools before paying.
- Contents of the Kenney kits and the GGBot zip; licences of pauglin NA5 and vinish.dev.
- Freelance price for a modular stylised car; only single Fiverr listings ($15–60 for basic cars) were found [searched].
- Whether CC downloads on Sketchfab still work after its reported sale to KitBash in August 2026 [searched, secondary].
