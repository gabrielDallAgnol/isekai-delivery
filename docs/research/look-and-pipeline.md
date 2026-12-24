# Art direction and production pipeline

Research note, 24 December 2026. Written by a research agent for the first concept pass; see [../concept.md](../concept.md) for what was decided from it. Claims tagged [searched] were seen in search results or fetched files that day; [memory] or [est] are unchecked knowledge or estimates. Most shop pages could not be opened directly, so licences and prices need checking by hand before anything is bought or committed.

Tags: [searched] = seen in a search result or fetched file this session; [memory] = training knowledge. Tool comparisons were mostly vendor blogs: confirm prices officially. Paths are in the evolution repo.

## Recommended art direction (and the two rejected alternatives in brief)

What the references share [memory]: few values, one reserved accent, a dominant sky, depth by colour instead of detail. Initial D draws the car in a different medium from its background, which is why it pops. Sable's developers added distance gradients because flat rendering is hard to read in motion [searched].

**Pick: A, "Painted Touge"**: evolution's cel look widened to driving scale, over a painted backdrop.
- **Palette:** world capped near 55% saturation (cedar greens, straw ochre, plaster white, charred wood, indigo); blue-violet shadows; cerulean sky with painted cumulus.
- **Line:** the existing inverted-hull ink (`src/engine3d/toonMaterial.ts`) within about 40 m; a screen-space depth/normal edge on the mid-ground, gone by 80 m (reference: Maxime Heckel's Moebius post-processing write-up [searched]); none beyond.
- **Terrain and plants:** triplanar painted tiling textures (evolution's rock-skin method), card-leaf trees from `tools/blender/build_trees.py` with new fronts (cedar, pine, maple, sakura, bamboo), mirror-flat paddies.
- **Car:** the only glossy object. Hard-edged streak highlights (`glint` already exists in the toon material), sky-gradient glass, thicker line, the world's only emissive lamps, one reserved hue (courier yellow).
- **Cost:** lowest; it reuses evolution's material, outline, grade, outfit painter and tree builder.

**Rejected B, sumi-e / woodblock print:** most distinctive, but brush lines shimmer at speed and every texture is bespoke. Keep it for map, UI and the time-rift transition.
**Rejected C, flat colour and line (Sable, Art of Rally):** cheapest per asset, but untextured AI meshes look lumpy and it risks the "shapes" look the owner rejected.

## Production pipeline (step by step, tools named, what is automated)

1. **Style bible, once:** palette file (32 swatches), ramp, line weights, four anchor sheets (building, prop, NPC, plant). Every generation attaches its anchor, as `docs/outfit-art.md` did (seven of eight sheets kept at the first attempt).
2. **Model sheets, scripted:** Gemini Nano Banana Pro, $0.134 an image at 1K-2K [searched]. Template prompts with MUST / MUST NOT lists; `tools/check_turnaround_sheet.py`, generalised to props, rejects automatically.
3. **Image-to-3D, scripted, one generator and one setting for all static assets:**
   - Props and buildings: Tripo H3.1 API (about $0.20-0.30 a textured model; smart low-poly +$0.10, 500-20k faces) [searched]. Or Meshy (paid output private and commercial, free output CC BY 4.0; Meshy 7 generation retires 31 Dec 2026) [searched].
   - Car: Rodin Gen-2/2.5 for the base volume only (quad output; Gen-2 about $0.40 a model through resellers) [searched].
   - Open weights: TRELLIS.2 is MIT but needs Linux and a 24 GB NVIDIA card [searched: README]. **Hunyuan3D 2.0/2.1's licence excludes the EU, UK and South Korea and forbids using outputs there** [searched: LICENSE files]. `tools/image_to_3d.sh` calls the Hunyuan3D-2mv Space (that variant's licence not checked): settle this before a public release.
4. **Texture, scripted:** discard AI PBR maps; keep base colour, remove baked light, quantise to the palette. Buildings share tiling materials (plaster, thatch, plank, tile).
5. **Blender headless, scripted:** weld, scale to metres, decimate, rebuild normals for the outline, export GLB. A contact sheet beside car and hero is the one human step.
6. **NPCs:** one evolution body, `tools/paint_outfit.py`, shared Mixamo clips (still working, humanoid-only, no longer developed [searched]). The painter cannot do hanging sleeves or hakama: use fitted workwear plus modelled hats and baskets on sockets.
7. **Still by hand:** the car. Mirror a half, rebuild one wheel and instance it, separate the glass, cut panel lines; generators fuse tyres, fill windows and leave panel gaps as texture [searched].

Consistency over 50-150 assets comes from code owning the look, not from the generator.

## Unifying mixed-source assets

- **CC0 found:** Quaternius Medieval Village MegaKit (300+ modular pieces) and Stylized Nature MegaKit (116 models), both glTF [searched]; Hanamori Village Kit (feudal Japan, 44 pieces, GLB; CC0 per its itch devlog, confirm in the download) [searched]. No Japanese pack from Quaternius, KayKit or Kenney turned up.
- **Unify pass:** toon material on everything; albedo remapped to the palette; one outline rule; one texel density (about 256 px/m near, 64 far); scale against the 1.65 m hero; one grade.
- **Mixing fails on:** toy proportions beside 6.25-head characters, baked light, noisy scans beside flat paint. Packs serve mid-ground and modular walls, never the car or NPCs.
- **Paid packs:** Synty's licence bars sharing assets for re-use [searched], and a web build serves raw files, so prefer CC0.

## Making it look rich at driving speed

- **Three depth bands:** inked 3D to 60 m; fog-tinted 3D to 400 m; then painted ridge cards under a painted sky dome (`src/game/world/horizon.ts` is a start). Fog takes the horizon colour.
- **Roads hide and reveal:** S-curves, crests, torii as frames, one composed vista per arrival.
- **Forest:** two rows of real trees, then impostors (`three-impostor` 0.4.2, MIT [searched: npm]).
- **Roadside rhythm** every 30-80 m (lanterns, jizo, milestones) sells speed cheaply.
- **Four painted hours** (extend `GRADES` in `src/game/picture.ts`); arrivals fall at golden hour; at night only headlights and lanterns light the world.
- **Also:** valley mist, wet-road glints, petals, dust trail, speed-widened FOV, photo mode.

## Never-greybox rule

**A stand-in is made from the art, never from a primitive.**
- **T0, dev only:** primitives behind `?dev`; `check:assets` fails a release build holding a default material or a placeholder tag.
- **T1, styled stand-in:** the model-sheet drawing as a cut-out card, or a kitbash of approved pieces.
- **T2:** pack or AI mesh after the unify pass. **T3:** hand-cleaned (car, garage, talking NPCs, landmarks).
- T3 where the player stops, T2 at the roadside, cards beyond about 150 m; no cards within 40 m except foliage.
- A region opens when everything is T1 or better; unbuilt land sits in mist.

## Vertical-slice asset list and budget (table)

Hours are my rough estimates of owner-plus-agent time.

| Item | Count | Source | Hours |
|---|---|---|---|
| Car, stock + 2 stages | 1 body, ~12 parts | AI sheet, Rodin base, hand Blender | 35-50 |
| Garage | 1 shell, ~20 props | code + tiling textures; evolution workbench; AI props | 16-24 |
| Driver | 1 | evolution hoodie hero + 3 new clips | 4-6 |
| NPCs | 8 | evolution body + 8 painted outfits + socket props | 14-20 |
| Villages | 2, from ~25 pieces + 2 landmarks | Hanamori + Quaternius kitbash; AI landmarks | 32-44 |
| Roads, terrain, paddies | ~3 km route | code (evolution ground, water) + Gemini textures | 30-44 |
| Vegetation | 8 trees, 6 small | tree builder + new fronts; Quaternius | 12-16 |
| Roadside + cargo props | 10 + 10 | AI + unify | 14-18 |
| Skies, horizon cards | 4 + 5 | Gemini paint | 6-8 |
| Look port, car paint, fog, impostors | | evolution + code | 20-30 |
| Import, unify, greybox check | | code | 12-16 |
| UI art, VFX | ~20 | Gemini + code | 16-22 |
| **Total** | | services about $100-200 | **210-300** |

## Risks to the look

- The car is the game's face and the asset AI does worst. Fallback: commission that one model.
- The Supra-like must be original: no badges, changed lamps and glasshouse.
- The Hunyuan territory clause may touch evolution's existing models too.
- Baked light in AI textures and line shimmer at speed: test both in week one.
- Evolution's oaks and tunics are European: redraw them, keep the pipeline.
- Generators retire: make each asset family in one sitting.
- Steam requires disclosing shipped AI content [searched].

Sources: https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE · https://github.com/microsoft/TRELLIS.2 · https://docs.meshy.ai/en/webapp/pricing · https://developers.tripo3d.ai/en/models/v3-1 · https://developer.hyper3d.ai/api-specification/rodin-generation-gen2 · https://quaternius.com/packs/medievalvillagemegakit.html · https://elliottfhotmailfr.itch.io/hanamori-village-kit/devlog/1812852/free-feudal-japan-starter-kit-hanamori-village-cc0 · https://blog.maximeheckel.com/posts/moebius-style-post-processing · https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability · https://syntystore.com/pages/one-time-purchase-licence
