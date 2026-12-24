# Technical foundation

Research note, 24 December 2026. Written by a research agent for the first concept pass; see [../concept.md](../concept.md) for what was decided from it. Claims tagged [searched] were seen in search results or fetched files that day; [memory] or [est] are unchecked knowledge or estimates. Most shop pages could not be opened directly, so licences and prices need checking by hand before anything is bought or committed.

Tags: [searched] = seen this session (web search, npm registry, GitHub raw); [repo] = read in the evolution repo; [memory] = training knowledge, unchecked; [est] = my estimate.

## Recommendation (the stack in one paragraph)
Stay on evolution's stack: **vanilla Three.js `WebGLRenderer` (WebGL2) + Vite + TypeScript**, pinned to evolution's `three@0.187` (also its Vite ^6 / TS ^5.6; npm latest is three 0.188.0, Vite 8.4.6, TS 7.1.2 [searched]) so `toonMaterial.ts` (ramp, rim, inverted-hull ink), `quality.ts` tiers, the KTX2/meshopt loader, `input.ts`/`touchControls.ts`, PWA config and `scripts/play.mjs` copy over unchanged [repo]. Physics: **Rapier 0.21.0 for the world** (ground, props, sensors) plus a **hand-written arcade car** on one Rapier rigid body, not Rapier's built-in vehicle controller. World: **hand-authored 1.5-2 km zones entered through time gates from a garage hub**, one loaded at a time, defined by JSON (heightmap, road splines, scatter) with Blender GLBs for villages. WebGPU/TSL is a later port, not a week-1 dependency.

## Engine comparison (short table)
| Option (npm latest [searched]) | For | Against | Verdict |
|---|---|---|---|
| Three.js WebGLRenderer, 0.188.0 | Near-total reuse: evolution's look is `onBeforeCompile` in 11 files, `ShaderMaterial` in 7 [repo]. Beats WebGPURenderer on many separate meshes (9.1k vs 2.5k in one benchmark) [searched] | New features land in WebGPU/TSL; r188 dropped the `GTAOPass`/`SSAOPass` addons [searched], so pin | **Pick** |
| Three.js WebGPURenderer + TSL | Proven for driving: folio-2025 (code MIT, WebGPU + Rapier) [searched] | `ShaderMaterial`/`onBeforeCompile` unsupported, so every evolution shader is rewritten [searched]. WebGPU reach ~84-89%; Safari only from 26, and evolution's test iPhone runs iOS 18 [searched][repo] | Later |
| Babylon.js 9.40.0 + Havok | Inspector | No reuse; no built-in vehicle, community ones ~1,000 lines [searched] | No |
| PlayCanvas 2.25.0 | Editor; official ammo.js vehicle tutorial [searched] | No reuse | No |
| Godot 4.6/4.7 web | Editor | ~40 MB wasm (~5 MB Brotli), WebGL2-only renderer, slow on phones [searched] | No |
| React Three Fiber 9.8.2 (v10 beta) | Ecosystem | React around a fixed-step loop; evolution is vanilla | No |

## Vehicle physics comparison (table + a concrete pick and why; include a sketch of the arcade model parameters that matter for feel)
| Option | Size / status [searched: npm tarballs] | Vehicle model | Verdict |
|---|---|---|---|
| Rapier `DynamicRayCastVehicleController` | 3.08 MB wasm (package tgz 1.47 MB); `-deterministic` build exists | Port of Bullet `btRaycastVehicle`; grip is two numbers per wheel; no slip curve, engine or gearbox [searched: source] | Baseline; folio-2025 ships it |
| **Custom arcade model on a Rapier body** | same wasm | Yours, about 400 lines [est] | **Pick** |
| Jolt 1.1.2 `WheeledVehicleController` | 2.03 MB wasm + 0.97 MB JS | Richest: engine, transmission, differentials, anti-roll bars, friction curves, handbrake [searched: IDL] | Second; sim-leaning, C++-style API [memory] |
| cannon-es 0.20.0 / ammo.js 0.0.10 | 346 KB JS / both last published 2022 | Bullet-style raycast vehicle | Unmaintained |

Havok (2.09 MB wasm) is Babylon-only with no vehicle; crashcat 0.0.6 (pure JS, raycast-vehicle example) is too young [searched].

Why custom: what makes a touge coupe feel right (slip-curve tail, handbrake, countersteer and drift assist, per-surface grip) sits outside Rapier's controller anyway, and plain TS replays headless in `play.mjs`. DRIFTIT (three.js, Oct 2026) also uses a custom tyre model [searched]. I found no head-to-head on Rapier vs Jolt feel. Fallback: Rapier's controller with folio-2025's values (`frictionSlip` 0.9, `sideFrictionStiffness` 3, `suspensionStiffness` 25) [searched].

Starting values [est]:
- **Step**: fixed 120 Hz, render interpolated.
- **Chassis**: 1,300 kg, RWD, 52/48, centre of mass 0.2 m low.
- **Suspension** (4 sphere-casts): 1.8-2.5 Hz, damping ratio 0.5-0.7, travel 0.2 m, anti-roll 30-50% of spring rate.
- **Lateral tyre curve**: peak at 6-8 degrees slip, falling to 0.75-0.85 of peak past 20 degrees (this tail decides whether drifts hold); combined force clamped to grip x load.
- **Surface grip**: packed dirt 0.8, gravel 0.6, mud 0.45, stone 0.95; handbrake cuts rear lateral grip to x0.45.
- **Steering**: 32 degrees at rest, 9 at top speed.
- **Assists**: countersteer 0.3-0.6 x sideslip; yaw damping capping sideslip at 35-45 degrees.
- **Visual only**: body roll x1.5-2, FOV 60 to 75.

## World structure and scale (concrete numbers)
Evolution's phone report sets the limit: iPhone (iOS 18) 6-12 fps at full quality, 24 fps on the light tier after fixes, now capped at 30 fps at pixel ratio 1 [repo]. So zones, not an open world.
- **Zone**: 1.5-2 km square, 4-8 km of road, 2-3 villages; at 60-110 km/h a delivery runs 2-4 minutes [est].
- **Ground**: 2 m heightmap (about 1,000 x 1,000 samples); roads are splines with width, bank and surface, flattened into the heightmap at bake time; Rapier heightfield plus road trimesh.
- **Render** [est]: 64-128 m chunks, 3 LODs; phone view distance 400-600 m, then fog and evolution's painted horizon; desktop 1-1.5 km.
- **Phone budget** [est]: 250 draw calls, 400k triangles, one 1,024 shadow map, 10-15 skinned NPCs. One write-up: slideshow at 3,064 draw calls, fine at 837 [searched].
- **Vegetation**: per-chunk `InstancedMesh` with near/far tiers as in `forest.ts` [repo]; billboard impostors past 120 m; grass within 50 m.

## Rendering the look
- **Car**: evolution's 4-step ramp plus a car-paint variant (hard highlight band, sky-gradient fake reflection, emissive lights). Its hull outline needs smoothed normals in a spare vertex attribute, or hard panel edges split [memory].
- **Outlines**: hull for car, characters and up to 30 near props; none on terrain, far foliage or grass. Depth/normal Sobel costs an extra target and a fullscreen pass: desktop tier only [est].
- **Effects**: one fullscreen radial speed-line quad; instanced flipbook dust and smoke with stepped alpha, 150-300 particles on phone; painted sky dome with cloud cards. On phone: single pass, no post [est].

## Input and camera
- Extend evolution's per-frame `InputFrame` (keyboard, standard gamepad, touch [repo]) with steer, throttle, brake, handbrake, reset.
- **Touch**: left steering slider, right pedals and handbrake. Tilt opt-in only (iOS needs a permission tap and https [memory]).
- **Camera**: chase cam by default (5.5 m back, 2 m up, follows velocity rather than heading so drifts show the car's side). Top-down is cheaper but hides the car; cockpit needs interior art, so skip it.

## Tooling, saves, deployment
- **Levels**: JSON per zone, edited in an in-game `?edit` mode saving through Vite dev-middleware (evolution's `/__report` pattern [repo]); Blender GLBs through evolution's `scripts/assets.mjs` (gltf-transform, meshoptimizer, ktx2-encoder [repo]).
- **Saves**: versioned JSON in localStorage, as evolution does [repo]; IndexedDB only for ghosts.
- **Deploy**: GitHub Pages for dev (1 GB site, 100 GB/month soft [searched]); itch.io for players (1,000 files, 500 MB zip: forum quotes, unverified [searched]); Cloudflare Pages caps files at 25 MiB [searched].
- **Tests**: port `play.mjs` (Playwright latest is 1.66.1 [searched]); add `drive=` input traces and a "same trace, same finish" check. Headless Chrome renders in software and needs an explicit ready signal before shots [searched].

## Top technical risks and how to de-risk each in week 1
1. **Car feel**: days 1-3, the real car GLB on a test hairpin with a tuning panel; pass = drifting is fun for 5 minutes on keyboard and touch.
2. **Phone frame rate at driving distances**: day 3, synthetic 2 km zone with 20k instanced trees on a real phone, measured with evolution's perf report; lock budgets.
3. **Seam bumps at speed**: sphere-cast wheels; 150 km/h test across heightfield and trimesh joins.
4. **Road authoring cost**: days 4-5 spline-to-mesh-and-carve tool; above an hour per km, switch to Blender-authored roads.
5. **Art cohesion** (car, packs, AI characters): one beauty shot under a single ramp and outline rule.
6. **three.js moving to WebGPU**: pin the version; keep shader injections in one module.

Not confirmed: the three.js manual page (search snippet only), real-phone WebGPU benchmarks (none found), itch.io limits (second-hand).

Sources: [three.js WebGPURenderer manual](https://threejs.org/manual/en/webgpurenderer.html), [folio-2025](https://github.com/brunosimon/folio-2025), [WebGPU/WebGL benchmarks](https://github.com/endel/webgpu-webgl-benchmarks), [WebGPU adoption](https://enterno.io/en/s/research-webgpu-adoption-browsers-2026), [Godot web export](https://docs.godotengine.org/en/4.6/tutorials/export/exporting_for_web.html), [Babylon Havok vehicle](https://forum.babylonjs.com/t/havok-raycastvehicle/40314), [PlayCanvas vehicle tutorial](https://developer.playcanvas.com/tutorials/vehicle-physics/), [DRIFTIT](https://discourse.threejs.org/t/driftit-top-down-drift-game-with-custom-car-physics-and-procedural-low-poly-worlds/96702), [crashcat](https://github.com/isaac-mason/crashcat), [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [itch.io limits thread](https://itch.io/t/1257250/need-more-files-for-html5-upload), [headless Chrome GPU](https://developer.chrome.com/blog/supercharge-web-ai-testing)
