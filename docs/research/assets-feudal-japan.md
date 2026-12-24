# Feudal Japan environment, character and audio assets

Research note, 24 December 2026. Written by a research agent for the first concept pass; see [../concept.md](../concept.md) for what was decided from it. Claims tagged [searched] were seen in search results or fetched files that day; [memory] or [est] are unchecked knowledge or estimates. Most shop pages could not be opened directly, so licences and prices need checking by hand before anything is bought or committed.

**Legend.** [searched] = seen this session in search-result summaries (store pages are proxy-blocked, not read first-hand); [catalog] = [searched] via the third-party GitHub catalog TMHSDigital/Free-Game-Dev-Assets, which quotes primary pages; [memory] = training knowledge. No screenshots were viewable: style judgements come from listing text and must be eyeballed.

## Recommendation
`gabrielDallAgnol/isekai-delivery` is **public with no licence file** [searched: `gh api`]. Only CC0 files may be committed; everything else needs a private asset store fetched at build time.

1. **Today:** claim Midnight Misfit "Low Poly Japanese Village Pack" (68 GLB models): free until 25 Dec 21:22 CET, then it stays in the itch library [searched].
2. Download the free tiers of Kobo "Low Poly Feudal Japan Kit" (25-model shrine) and Hanamori Village (CC0). Test all three in one toon scene beside the car at true scale, then commit to **one architecture author**. Kobo COMPLETE ($49.99, 493 models) is the only single-author set found spanning shrine, inn, temple, enterable castle, castle town, bamboo and townsfolk [searched].
3. Nature, generic props, animals: Quaternius CC0 packs [catalog].
4. Characters: the owner's evolution pipeline, animated with Quaternius Universal Animation Library 1+2 (CC0, committable) instead of raw Mixamo files.
5. If the itch kits look primitive (both sellers disclose script-generated models on sister packs), fall back to Synty POLYGON Samurai, kept outside the repo.

**Must be custom/AI-made** (no pack confirmed them [searched]): the car (original design, no badges, separable upgrade parts), garage, patron deity, kitsune/tanuki/kappa, ox and ox-cart, terrain with car-width roads, rice paddies, sekisho checkpoint, kura, rice bales/sake casks, nobori banners and signage with invented crests.

## Environment packs
| Name | Source | Licence | Format | Style | Coverage | Notes |
|---|---|---|---|---|---|---|
| Kobo Low Poly Feudal Japan Kit | kobo-assets.itch.io/low-poly-feudal-japan-kit | custom, text unconfirmed | GLB, FBX, Blend | low-poly | 493 models: shrine+torii+lanterns, ryokan, mountain temple, enterable castle, Edo castle town, bamboo forest, townsfolk | Free 25 / $19.99 (226) / $49.99; -30% until early Jan [searched] |
| Midnight Misfit Japanese Village | midnight-misfit-studio.itch.io/low-poly-japanese-village-pack | custom: commercial, no credit, no file sharing, no AI training | GLB, FBX, Blend | low-poly, cozy | 68: houses, shrine, torii, tea house, garden, cherry trees, market stalls | ~$3.99; exteriors only; no ground, roads, water [searched] |
| Hanamori Village (+4 sister kits) | elliottfhotmailfr.itch.io/hanamori-village-kit | Village CC0; sisters unconfirmed | GLB, FBX | sharp-edged, pixel textures, 4 m grid | 44: torii, shrine bell, well, shoji, koi pond; sisters add castle, dojo, bamboo path, harbor | only confirmed-CC0 Japan kit [searched] |
| antxxn Japanese Village Kit 2.0 | antxxnassets.itch.io/lowpoly-japanese-village-kit | unconfirmed | unconfirmed | low-poly | 224: castle keep/gate/walls, rivers, rice fields, townspeople | only pack naming rice fields [searched] |
| Edo Village kit | threejsassets.com/packs | custom; no repackaging | GLB | low-poly | 75 models incl. sakura, maple, koi pond | $49 [searched] |
| Stylized Japanese Village Kit | fab.com | unconfirmed | GLB | stylized low-poly | 46 pieces: temple hall, 5-tier pagoda, machiya, torii | price unconfirmed [searched] |
| Synty POLYGON Samurai / Samurai Empire | Unity Asset Store, Synty Store, Fab | Synty EULA | engine packages; FBX [memory] | flat-colour faceted | 7 characters, buildings, bamboo / 775+ prefabs, 13 characters | $29.99 / $199.99 on Unity store [searched] |
| Quaternius Stylized Nature, Medieval Village kits | quaternius.com | CC0 per pack page | glTF, FBX, OBJ | smooth stylized | 116 nature models (40 trees); 300+ European village pieces (props only) | bamboo/sakura unconfirmed [catalog] |

Kenney and KayKit are CC0 but no Japanese kit was found [searched].

## Characters, yokai, animals
- **Humans:** the evolution pipeline is the only route to a coherent anime cast. Purchasable sets clash: Kobo "Low Poly Chibi 300" ($39.99 tier has samurai/ninja/yokai; $64.99 adds kimono, maiko, shrine maiden; GLB) is chibi; Hanamori Characters (6 samurai-era characters, CC0, $5) match only Hanamori kits [searched].
- **Animations:** Quaternius UAL 1 (120+ clips) and UAL 2 (130+): CC0, glTF/GLB, humanoid rig, Standard tier free [searched]. KayKit Character Animations: 161 CC0 clips [catalog].
- **Mixamo:** royalty-free in commercial games; raw characters/animations may not be redistributed; ML training banned [searched, secondary sources]. Do not commit Mixamo files publicly.
- **VRoid:** commercial game use allowed, but base meshes stay pixiv's (not CC0); VRoid Hub models carry per-model conditions [catalog]. `@pixiv/three-vrm` 3.7.0, `three` 0.188.0 [searched: npm].
- **Yokai:** only Dell Create "Ninja & Samurai Village Kit" ($7, blocky Roblox-style; kitsune, tengu, tanuki, oni) [searched]. It clashes; make them custom.
- **Animals:** Quaternius Farm Animal Pack: animated, CC0, FBX/OBJ/Blend only, untextured [catalog]; itch listing tags horse and cow [searched].

## Audio
- No ready CC0 koto/shamisen/shakuhachi soundtrack was found [searched].
- **CC0:** Ninja Adventure (37 tracks, 100+ SFX) [catalog]; OpenGameArt singles "BOSS-I" (koto loop), "Boss_Koto", MIDI Pack 1 (koto/shamisen/shakuhachi MIDIs to re-render) [searched].
- **CC-BY (credits screen):** PeriTune (BY 3.0 or 4.0 per track) [searched]; Incompetech BY 4.0 with a mandated credit string [catalog].
- **Ambience/SFX:** Freesound filtered to CC0 per clip; Pixabay Content License (commercial, no credit, no standalone redistribution, Content-ID risk) [catalog]. FreePD is offline [catalog].

## 2D alternative (brief)
Base: Ninja Adventure (CC0; 16x16 top-down; 50+ characters, tiles, UI, audio) [catalog]. Add Wafu Town 16x16 and PixelKensei Feudal Japan Props (both CC0); paid, licences unconfirmed: Edo Town isometric buildings, Yokai Night (InFreak) [searched]. Downside [memory]: a car sprite needs 16-32 rotation frames per upgrade variant, and 2D undersells driving.

## Style-coherence assessment
All [memory] unless tagged.

**Reads as one game:** one flat-colour low-poly architecture kit + Quaternius nature + custom hero assets, provided every material is replaced by one shared toon ramp, colours are remapped to one palette, organic meshes are smooth-shaded, and scale is normalised to the car (roads >=3 m, gates >=2.5 m). Use a screen-space outline (depth + normal + object-ID edges); inverted-hull outlines tear hard-edged low-poly meshes.

**Clashes:**
- Two architecture authors in one village.
- Pixel-textured kits (Hanamori [searched]) beside smooth anime characters, unless retextured flat.
- Blocky, chibi or Synty-faced characters beside evolution heroes.
- Realistic PBR packs and most Sketchfab singles: wrong look, heavy for web.
- AI image-to-3D props carry baked lighting; flatten albedo first.
- **Main risk, detail gap:** AI-made heroes and car are dense and textured, kit buildings are sparse (the Fab kit is 46 pieces in 42k triangles total [searched]). Close it with trim-sheet roof/timber textures, decals and foliage, or run landmark buildings through the owner's AI pipeline.

## Licence traps and unknowns to verify by hand
- Midnight Misfit: "Do not resell or share the files themselves"; its free 20-model sampler is testing-only [searched].
- Synty EULA: "You must not share the source files of any Assets outside your team"; no official statement found on raw GLBs served by a web build, so ask Synty. Fab Standard: no standalone redistribution; end-user extraction must be restricted [searched, secondary].
- Quaternius: the site licence page is now "Quaternius Asset License v1.0" (bans standalone redistribution) while pack pages still say CC0 [searched]. Record the licence per download.
- Poly Pizza licences are per model [catalog]; many Japanese Sketchfab models are BY-NC [searched].
- Kobo's sister pack and Midnight Misfit's starter pack say models come from AI-written Blender Python scripts; Hanamori says "with AI tools" [searched]. This is where the rejected "primitive shapes" look may appear.
- Meshy/Tripo free-tier terms are reported inconsistently; use a paid tier [searched].
- **Unverified:** Kobo licence text; licence and price of Hanamori's sister kits; antxxn licence/format; Fab price/licence; whether any animal pack has an ox; bamboo/sakura in the Quaternius nature kit.
