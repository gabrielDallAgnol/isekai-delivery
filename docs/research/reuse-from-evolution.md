# What can be reused from the evolution repo

Research note, 24 December 2026. Written by a research agent for the first concept pass; see [../concept.md](../concept.md) for what was decided from it. Claims tagged [searched] were seen in search results or fetched files that day; [memory] or [est] are unchecked knowledge or estimates. Most shop pages could not be opened directly, so licences and prices need checking by hand before anything is bought or committed.

## Stack and architecture
- **Versions** (`package.json`): three ^0.187, TypeScript ^5.6 strict, Vite ^6, vite-plugin-pwa ^2, n8ao ^2.1, three-mesh-bvh ^0.10, leafthrough 0.1.8; asset tooling @gltf-transform 4.5, ktx2-encoder, sharp. **Absent:** physics, pathfinding, linter, unit tests, CI (only planned in `docs/tooling-and-look-plan.md`).
- **Renderer:** `THREE.WebGLRenderer` only; no WebGPU/TSL. Toon look = `MeshToonMaterial` + 4-step ramp + `onBeforeCompile` patches (rim, wetness, water light) + inverted-hull ink outlines (`src/engine3d/toonMaterial.ts`). That shader patching will not port to WebGPURenderer.
- **Post (built, `src/game/picture.ts`):** N8AO half-res + UnrealBloom (full quality only) → hour-of-day "storybook" grade + FXAA in one last pass; ACES tone mapping (`src/game/world/daylight.ts`).
- **Build:** `tsc --noEmit && node scripts/assets.mjs && vite build`; KTX2 copies in `public/assets/_packed/`; `leanBuild` strips `reference/` (`vite.config.ts`).
- **PWA:** phone build only (`npm run phone`), proved by `npm run check:pwa`; needs https.
- **Harness:** `scripts/play.mjs` drives the real game in headless Chrome (shots, frame times, scripted runs; `?blind` without a GPU); also URL labs, `npm run film`, `load-time`, `check:frame`, `check:assets`.
- **Shape:** ~54k lines TS; `src/game/game.ts` is a 4.8k-line monolith; new parts plug in through `features.ts` and `featureList.ts`.

## Art style and how assets are made
Cel-shaded anime: dark ink outlines, flat colour plus one shadow tone, 1.65 m figures about 6.25 heads tall, hand-painted trees. The opening card (`public/assets/story/opening_card.png`) is a painterly rainy modern-Japan street.
- **Gemini ("Nano Banana")** is the image generator for all source art (prompts in `docs/outfit-art.md`, `docs/creature-art.md`, `docs/gemini-art-brief.md`). **Antigravity** is the second AI agent that "makes the assets" (`public/assets/`, `evolution-3d/`) while Claude owns `src/` (`docs/demo-plan.md`); the docs do not define it further (Google's agent IDE is my inference).
- **Characters:** Gemini 2×2 turnaround sheet → `tools/check_turnaround_sheet.py --strict --slice` → `tools/image_to_3d.sh` → **Hunyuan3D-2mv** public Hugging Face Space (shape only; about 3 free shapes a day as guest) → Blender 5.3 headless `tools/blender/build_tier.py --fit-skeleton --strict` (drawings projected as paint, `mixamorig` skeleton, CC0 hand graft, body report) → Mixamo clips → moves baked in the pose lab.
- **Outfits are paint, not geometry:** `tools/paint_outfit.py` projects a drawn outfit onto the one body's 2K atlas, plus a skin/iris mask.
- **Hair:** VRoid `.vrm` → `tools/blender/fit_vrm_hair.py`. **Creatures:** Gemini sheet → Hunyuan → `build_<animal>.py`, bones moved by code. **Trees:** Gemini front drawing → `build_trees.py` (trunk + camera-facing leaf cards, not image-to-3D). **Rocks:** procedural (`src/game/world/rocks/`) + Gemini tiling textures. **Sound:** all synthesised (`src/game/sound/foley.ts`).

## Reusable as-is or nearly
| Path | What it does | Effort | Caveats |
|---|---|---|---|
| `src/engine3d/toonMaterial.ts`, `glbLoader.ts`, `fx3d.ts` | Toon ramp, ink outline, GLB/KTX2 loading, particles | Low | Imports water-light uniforms; WebGL only |
| `src/game/picture.ts`, `src/engine3d/screenBuffer.ts` | AO, bloom, grade, FXAA | Low-med | Hooks into `Feature.draw` |
| `src/game/quality.ts`, `perfReport.ts`, `errorReport.ts`, `warmup.ts` | Quality tiers, 30 fps cap, phone perf report, error log, shader warm-up | Low | Needs `report()` plugin from `vite.config.ts` |
| `src/game/input.ts`, `touchControls.ts` | Keyboard, mouse, gamepad, touch as one frame | Med | On-foot actions; needs steer/throttle/brake |
| `src/game/assets.ts`, `scripts/assets.mjs`, `scripts/check_assets.mjs` | De-duplicated fetch, loading bar, KTX2 packing, budgets | Low-med | `assets.ts` imports the hero look |
| `scripts/play.mjs`, `compare-shots.mjs`, `film.mjs`, `load-time.mjs`, `pwa-check.mjs`, `vite.config.ts` | Headless play, before/after sheets and films, load timing, PWA | Med | Expects a `__GAME__` API, `?still`, `?blind` |
| `src/game/world/daylight.ts`, `daytime.ts`, `weather.ts`, `horizon.ts` | Sun, day/night, rain, haze, mountain ridges | Med | Shadows cover 26 m; coupled to water |
| `src/game/world/forest.ts`, `groundCover.ts`, `src/game/creatures/farModel.ts` | Instanced trees, far models past 24 m, wedge culling, scatter | Med-high | Built for a flat 51 m disc |
| `public/assets/armour/`, `outfits/hero_hoodie*/`, `hero/`, `src/game/hero/*` | The hoodie hero, animated | High (12k lines) | Mixamo-derived motion: see flags |
| `public/assets/land/*.glb`, `creatures/*.glb`, `src/game/creatures/*` | 6 trees, stumps, logs, bushes; 5 animals | Assets low, minds med | Wiring partly in `game.ts` |
| `tools/*`, `tools/blender/*`, prompt docs | The whole art pipeline | Low | macOS + Blender 5.3 paths |
| `src/game/sound/*`, `src/game/labs/soundLab.ts` | Synth foley in a worker, sound lab | Med | No engine or tyre sounds |
| `src/game/combat/impactWords.ts`, `public/assets/fonts/` | Manga impact lettering, katakana mode | Low | None |

## NPC and character inventory
**Finished in-game**
- One humanoid body: `armour/set_hero_base.glb` (male) on the skeleton in `hero/hero_master.glb`, with 73 baked moves (`hero/moves/hero_base/`).
- 8 outfit atlases (`public/assets/outfits/`): `hero_start`, `hero_everyday`, `woodcutter`, `farmer`, `villager_a`, `villager_b`, `hero_hoodie`, `hero_hoodie_dirty`.
- 10 hair GLBs; 9 hair, 8 eye, 6 skin colours (`palettes.json`).
- Creatures with models and code: slime, horned rabbit, boar, trout, songbird.
- **No NPC exists:** no NPC code, dialogue, second body, woman, child or elder. "Villagers" are outfits the hero wears (`src/game/hero/heroLook.ts`), so an NPC today would be a recoloured clone of him.

**Reference art only:** wolf (prompt untried), six hairstyle drawings including a topknot (`reference/hero_base/hair/`), furniture drawings, the removed `hero_clean`.

**Feudal-Japan fit**
- Fits: `hero_hoodie` and `hero_hoodie_dirty` ("what he was wearing the day he died") as the protagonist; boar, trout, songbird; slime and horned rabbit as isekai monsters; trees, logs, bushes.
- Does not fit: woodcutter, `villager_a`, `villager_b`, `hero_everyday`, `hero_start` are medieval-European (jerkin, smock, waistcoat, cowl); the farmer is closest. The log shack is not Japanese.
- Constraint: outfits are paint on the body, so kimono sleeves, hakama and straw hats need geometry the pipeline does not yet make.

## Gaps for a driving/delivery game
- No vehicle model, wheel or suspension code, or physics engine (a Rapier pilot is only planned).
- Camera is an on-foot orbit (`src/game/hero/followCamera.ts`); no chase camera.
- World is a 51 m-radius disc (`WOODS_EDGE`, `world/level.ts`), flat except a 40 × 92 m stream strip (`world/land.ts`). No heightmap terrain, chunk streaming, roads, bridges or LOD beyond trees.
- No Japanese architecture, village, prop kits, NPC routines, dialogue, quests, economy, map or garage UI.
- The data-driven catalog and layouts (`docs/asset-system.md`) are proposed, not built. A far valley-and-village view was built, then removed on 19 December 2026.

## Owner's working rules worth carrying over
From `AGENTS.md` (`CLAUDE.md` is just `@AGENTS.md`):
- On a second failed fix, stop and propose a tool: one URL, command or flag, running the real game, scriptable, documented in the same change.
- End replies with up to three improvement ideas (what, why, cost); propose, do not do unasked.
- Write causes, numbers and failed attempts in `docs/`.
- Judge in the game, not in Blender. Agents cannot see motion or hear: build the number, and send the owner a before/after film or recording.
- A new part is a feature: own file plus one line; never wire into `game.ts`.
- Several sessions share a checkout: stage only your own lines; set `PLAY_PORT`.
- Ask before uploading drawings or downloading anything; CC0 sources only; drawings are used as drawn.
- No tests on unsettled things; measure before and after with repeatable checks (`fixChance`, `twice`); light quality must not get slower; run `check:frame` after adding anything drawn.
- Asset contract: `.glb`, +Y up, 1 unit = 1 m, on the origin, lowercase underscores, no version suffixes (`docs/demo-plan.md`).
- No written style guide; docs are plain, dated English with tables.

## Performance and scale facts
- Asset budgets (`scripts/check_assets.mjs`): characters ≤ 22k triangles (target 14k), house ≤ 25k, other ≤ 3.5k; textures 1024, 2048 for hero and house.
- Frame budget (`check:frame`): light 500 draws and 1.97M triangles; full 700 and 4.4M.
- Tiers (`quality.ts`): light = pixel ratio 1, 1024 shadows, no mirror, 30 fps cap, 0.6 draw reach; full = ratio 2, 2048 soft shadows.
- Mac at 2560 × 1440: light 8.9-18.9 ms, full 17-33 ms. iPhone: 6-12 fps at full, 24 fps in light after fixes; heat forced the cap.
- Texture memory 161 → 65.5 MB with KTX2. Repo assets 123 MB (50 MB reference); the PWA keeps 60 MB.
- Cold load of the build: 3.7 s at 40 Mbit/s, 13.9 MB, 51 requests; 9.0 s in the iPhone's first report.
- World: 560 trees; a day lasts 30 minutes.

## Check before copying anything across
- **Animation clips:** the hero's skeleton and baked moves were made from Mixamo clips. Adobe's terms allow them in a shipped game; whether the files may sit in a public repository is less clear, so check the terms before copying them here, or redo the few clips this game needs from a CC0 library.
- **Image-to-3D:** `tools/image_to_3d.sh` calls the public Hunyuan3D-2mv Space. The licence files of Hunyuan3D 2.0 and 2.1 (read on GitHub, 24 December 2026) say the licence does not apply in the European Union, the United Kingdom or South Korea. Whether that covers the 2mv variant and where the owner lives needs checking before more assets are made this way.
- **Hair:** the VRoid styles are documented in evolution as CC0 samples, with a note to check each.
- **Reference measurements** of another game's animations are numbers only; none of its files are in git and none may ship.
- **Safe as they are:** the fonts (OFL, with licence files), the CC0 hand model, and the owner's own generated drawings.
- Neither repository has a `LICENSE` or a credits file yet.
