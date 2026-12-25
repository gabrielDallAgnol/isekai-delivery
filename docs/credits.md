# Credits and where things come from

Everything in this repository that was not made for it, and on what terms. Add a line here in the same change that adds the thing.

| What | Where it is | From | Terms |
|---|---|---|---|
| The stand-in car | `public/models/car/standin_coupe.glb` | "Fogareiro 35" (`rally_coupe_fogareiro.glb`, unchanged) from Rally Cars Low Poly 3D Models by Kayque Rotondo, https://github.com/kayquer/rally-cars-low-poly-3d-models, commit `70d3820`, 13 December 2026. A fictional car: no maker's name or badge | CC0 1.0 (public domain). Credit is not required and is given gladly |
| Trees and bushes | `public/models/land/*.glb` | The owner's evolution repository (`public/assets/land/`), built from the owner's own drawings by its `tools/blender/build_trees.py` | The owner's own work |
| The cel look, the sky, the mountains, the ground, the grade | `src/look/` | Brought over from the owner's evolution repository (`src/engine3d/toonMaterial.ts`, `src/game/world/`, `src/game/picture.ts`); each file says where from | The owner's own work |
| The play harness, the image-to-3D tool | `scripts/play.mjs`, `tools/image_to_3d.sh` | Cut down from evolution's `scripts/play.mjs` and `tools/image_to_3d.sh` | The owner's own work |
| The farmhouse pictures | `public/art/house/` | Drawn by the owner with Nano Banana from the prompts in [house-look-test.md](house-look-test.md), 24 December 2026 | The owner's own work |
| The generated house | `public/models/house/house.glb` | A shape made from the owner's cut-out drawing by Tencent's Hunyuan3D-2mv (the public Space, with the owner's own key), made small and painted with that drawing by `tools/build_house.py`, 24 December 2026 | The drawing is the owner's. The shape comes under the Hunyuan3D licence, which says it does not apply in the European Union, the United Kingdom or South Korea: the owner has to check it covers him before this file ships in a game |
| The real pass's road line | `public/land/usui.json` (`road`) | OpenStreetMap, by way of Overture Maps' transportation data on AWS (release 2026-12-16.0), cut and resampled by `tools/real_pass.py`, 24 December 2026 | (c) OpenStreetMap contributors, Overture Maps Foundation. ODbL: credit on screen, and this file is offered under the ODbL |
| The real pass's land | `public/land/usui.json` (`near`, `far`) | Terrain Tiles on AWS (Mapzen's), which in Japan are NASA's SRTM; smoothed by the same tool | SRTM terrain data courtesy of the U.S. Geological Survey. Credit on screen |
| The car built from the drawings | `public/models/car/car.glb` | Made by `tools/build_car.py` from the owner's model sheet, 24 December 2026 | The owner's own work |
| The car on a generated shape | `public/models/car/car_generated.glb` | A body shape made from the owner's model sheet by Tencent's Hunyuan3D-2mv (the public Space, with the owner's own key); made small, its wheels replaced and painted with the sheet by `tools/build_car.py --shape`, 24 December 2026 | The drawings are the owner's. The shape comes under the Hunyuan3D licence, as the generated house does |
| The page's lettering | `src/garage/fonts/` | Dela Gothic One (the Dela Gothic Project Authors) and Zen Maru Gothic (the Zen Maru Gothic Authors): their Latin letters, unchanged, from the Fontsource packages on npm, 25 December 2026 | SIL Open Font License 1.1; each one's licence stands beside it and must go with it |
| The larger garage paintings and sheets | `public/art/garage/room.jpg`, `doors.jpg`, `tables.jpg`, `decor.jpg`, `small.jpg`, `large.jpg`, `walls.jpg`, `parts.jpg` | The owner's own paintings, made larger by `scripts/enlarge.py` with the network "realesrgan-x4plus-anime" of Real-ESRGAN (Xintao Wang and others), 25 December 2026. The network itself is not in this repository | The paintings are the owner's own work. Real-ESRGAN is BSD 3-Clause, which asks nothing of the pictures made with it |
| The car's model sheet | `art/reference/car/` | Drawn by the owner with Nano Banana from the prompt in [car.md](car.md), 24 December 2026 | The owner's own work |

Libraries are not copied in; they are installed from `package.json` (three.js, Vite, TypeScript: all MIT or Apache 2.0).

The repository itself has no licence file yet. Until it has one, nothing in it is offered to anyone else for reuse.
