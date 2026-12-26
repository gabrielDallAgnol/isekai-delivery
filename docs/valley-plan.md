# From the painted map to the real valley

25 December 2026. The owner has a painted map of the whole valley (4.5 × 4.5 km, 66 km of road, a city, a white mountain to drive round) and asked how it becomes the real game. This is the plan. Step 1 is built and waits for the owner's drive. The map as data is `src/map/valley.ts`; its roads lie on the painting's roads.

## The short version

1. **Drive the whole valley bare first**, on a page of its own: real hills, water and every road, with plain blocks where the city will stand.
2. **Move today's town into it**, with the town built in pieces that come and go round the car.
3. **Finish one stretch completely**: post town, five arches, city gate, the first quarter of the city, with jobs in it.
4. **The rest of the city**, quarter by quarter.
5. **The country**: the mountain and its lake, the coast and the bay, the terraces and the cliff shrine.
6. **Play across the whole map**, then the phone and PC apps.

Each step ends with something to drive. Steps 1 and 3 each end in a decision, because each can show that the plan is wrong while that is still cheap.

An earlier suggestion was to split today's town into pieces first. The bare valley comes first instead because its loader can be written new, without touching the game that works, and because it answers the biggest question soonest: is this map fun to drive?

## What was measured

Today's town, 25 December 2026, `scripts/runs/cost.js`, day, from the main street:

| | Phone settings | Desktop settings |
|---|---|---|
| Things drawn in a frame | 283 | 343 |
| Triangles in a frame | 623,000 | 786,000 |

On phone settings the scene also holds 153 buildings, which with all their small things and ink lines are 216,000 triangles and 19 MB: about 1,400 triangles and 126 KB for each building. The 264 trees are 407,000 triangles, nearly twice the buildings.

**When these were counted, no frame rate had been measured on a real phone.** They say what is asked of a phone and not whether it manages. (The valley has since been measured on one: see step 3.)

The map, counted from `src/map/valley.ts`:

| | |
|---|---|
| Squares of 250 m in the whole map | 324 |
| Squares with a road in them | 148 |
| Squares with city in them | 41 |
| City streets, without the short cuts | 25.5 km |
| Most street in one city square | 1.47 km |

Today's town has 2.9 km of road in all, most of it outside the built streets.

## The problem that decides everything: the city

Houses on both sides of 25.5 km of street, at about 9.5 m each, come to about 5,000, less corners and gardens. Call it 4,000 (an estimate). At today's detail that is **about 500 MB of shapes**, and the fog shows 560 m, so in the middle of the city perhaps 2,000 houses would be near enough to see: nearly 3 million triangles, before a single tree.

So the city cannot be today's town made larger. It needs three grades of house:

| Distance | What stands there |
|---|---|
| To about 120 m | The house as it is today, with its things at the door, and it can break |
| To about 560 m | Its front wall and roof with the same drawings on them, no ink lines, no small things: 10 to 16 triangles |
| Beyond | One low shape for each block of roofs, in the far air, seen from the lookouts |

**The owner's rule: what cannot be seen is not built.** The city's houses stand wall to wall, so a house in a row is its front wall and its roof and nothing more: no shared walls, no backs, no undersides, no floors, and an end wall only where a row ends or the next roof is lower. A plain house at a distance is then about 10 to 16 triangles instead of 60, and further off about 4. The near house keeps its small things at the door but loses its hidden sides in the same way. One thing to watch when houses can break (step 3): whatever a broken front lays open has to be made at that moment, because nothing stands behind it before.

The change from one to the next has to be hidden by corners and haze. Whether it can be seen is judged by eye in step 3.

## What stays and what changes

**Stays as it is:** the car and how it drives, the wall and roof kit, the look, the breaking, the people, the watch, the garage.

| Today | Where | Becomes |
|---|---|---|
| Everything is built once, at the start | `src/world/world.ts` | A loader that builds the 250 m squares ahead of the car and lets go of those behind |
| All buildings are joined into one set of meshes, drawn even behind the camera | `finish()` in `src/town/builder.ts` | One set for each square, left out when out of sight |
| One painted sheet is all the ground | `src/look/ground.ts` | A sheet of 512 px for each square (about as sharp as a phone has now), and roads as strips with their own paint |
| Heights are worked out at the start, every point against every road | `src/town/land.ts` | Worked out once by a tool and kept in a file: a point every 5 m, 1.6 MB before packing |
| The car looks at every post and every house on each step | `src/car/labDrive.ts` | It asks only for those in the squares round it |
| The fog ends the world at 560 m | `src/world/world.ts` | It still hides the near detail; a plain copy of the whole valley stands behind it in the far air, wearing the painted map as its colours |
| People, watch and animals belong to one town | `src/town/` | They follow the car from square to square |
| Pines are drawn one by one | `src/look/trees.ts` | Drawn all at once, as cherries are now; beyond 60 m two plain cones, as the pass has |

At its unimproved top speed (39 m/s) the car crosses a square in 6.4 seconds, on nitro (50 m/s) in 5, and with bought parts sooner still. It needs a row of about five new ones in that time. They have to be built a little in each frame or the game will stutter. How long one takes is not known yet.

## The steps

### 1. The bare valley

A new page, `?valley`. The game itself does not change.

- Add what the painter invented and is better than the plan: the round bay with the ring road across the water, the bigger post town, the cliff shrine with its own winding road, the road along the northern cliffs.
- Give the plan heights, which it does not have: the mountain, the hills, the river valleys, the terraces, the cliffs. The check (`scripts/check_valley.mjs`) learns to refuse a road that is too steep.
- Sea, rivers and lake. All the roads. Plain blocks at the right height for the city, the castle and each landmark. The far copy, so the lookouts have something to look at.
- A small readout: frames a second, the slowest frame, things drawn, memory where the browser tells it.

**Passed when** the owner has driven it on the phone at 30 frames a second or better, and has been to all six lookouts.

**Decide then:** which roads are dull, too long or too tight, and whether the city's fan of streets becomes the bent streets of a real castle town. Moving a road here costs a number in a file. After step 3 it costs houses.

**Built, 25 December 2026** (`src/valley/`, `src/labs/valleyLab.ts`; the land is baked by `node scripts/bake_valley.mjs` into `public/land/valley.json`, 541 KB). It went further than plain blocks: about 7,000 houses with fronts and roofs, all the bridges and sights as stand-ins, and woods. On a phone's settings:

| | Today's town | The bare valley |
|---|---|---|
| Triangles in a frame | 623,000 | 213,000 in the middle one of 524 places on every road, 339,000 at most |
| Things drawn | 283 | 83, and 145 at most |
| Shapes and pictures held | not compared | about 10 MB and 44 MB |

(Its houses are plainer than today's: no ink lines, nothing at the door, and they do not break. The counts were taken before what hills hide was left out. For a real phone's numbers see step 3.)

- **Every road was driven by a script** (`scripts/runs/valley_roads.js`), both ways, 107 roads and 81 km: none is blocked, and the largest step in a road is 13 cm. It takes about three quarters of an hour of driving.
- **Dull, by its count of more than 20 s straight on:** the river road and Paper Street (32 s each), Cloth Street (23 s), Bowyers' Street (22 s).
- **Slow, under 30 km/h:** six corners of the dike road, two each on Spear, Bow and Saddle Streets, and two in each of the four castle gates.
- **Two short cuts are longer than the road they leave:** Under the cedars, Over the sand. (Down the river bed was a third. Since the first stretch was finished it crosses the river, beside the five arches and up to Comb Street, and is the quicker way into the eastern half of the city: 20 s against about 28 by the gate and Cloth Street for an ordinary driver.)
- **Not solved:** going down a cliff the car keeps to its face and does not fall.

**The owner decides after driving:** what to do about those roads, and whether the city's fan of streets stays.

### 2. Today's town, in pieces

The builder makes one set of meshes for each square, and today's town is put into the valley at the place it already has on the map. Collisions, people, watch and animals go by squares.

**Passed when** pictures of the town before and after are the same, every run in `scripts/runs/` still gives its numbers, and driving out of the town and back ten times leaves memory where it started.

### 3. One stretch, finished

Out of the post town, over the five arches, through the city gate, to the castle moat: the first quarter of the city. Three grades of house, a landmark at each end, short cuts, hiding places, and jobs that cross the bridge.

**No people, watch or animals yet** (the owner, December 2026: "I don't want to handle npc for now. We need to build them properly first"). So this step comes before step 2, takes from today's town only what it needs (the things at the doors and how they break), and its jobs are handed over at a door with nobody standing at it. Moving in the town's own life waits until its people are built properly.

**Passed when** it runs at 30 on the phone in the middle of the city, no house is seen to change, and the owner wants to keep driving there.

**The owner's phone, 25 December 2026**, on the first version of the dressed stretch with the car of panels (3 dots to a point, picture 1426 x 880, phone settings, 1.2 km in 50 seconds):

| | The city | The post town |
|---|---|---|
| Frames a second, average | 59.8 | 59.8 |
| Worst second | 57.9 | 58.9 |
| Longest single frame | 40 ms | 43 ms |
| The page's own work in a frame | 3.5 ms | 3.8 ms |
| Most triangles and things drawn | 412,000 and 204 | 368,000 and 213 |

Shapes took 18 MB and pictures 47.5 MB. So the first of the three is passed on this phone, at twice the rate asked for. What it does not say: how an older phone does, and how this one does after a quarter of an hour, when it is warm. The limits below stay as they are for that reason.

**After the review (25 December 2026)**, in the same drive at phone settings: the heaviest frame has 231 calls and 417,000 triangles, of which the car of panels is 104 and 118,000 and the dressing 39 and 92,000. What a row of houses hides is left out (`src/valley/dressHidden.ts`): of 243 views taken at random with and without it, five differed, by 44 dots at most. The marks of the eel, the umbrellas and the ice were measured again with the street handling in which a tap is a drift. Still open: `src/world/world.ts` and `src/garage/home.ts` cut a frame into uneven steps, which can hurt a load by the length of a frame (the valley no longer does); and the car of panels wants fewer meshes (done, below).

**The frame costs less (25 December 2026, the night).** The car is drawn on the road in 10 to 15 calls and not 68 to 181 ([car.md](car.md#the-car-on-the-road)). Of a block of houses only the run of its list is drawn that lies between the first and the last cell in sight (`drawSeen` in `houses.ts`): 6,000 to 28,000 triangles less, and not one byte of the picture otherwise. Together, in the drive above, the heaviest frame has 136 calls and 324,000 triangles and not 231 and 417,000. What was looked at and left alone, because it costs next to nothing: 67 of 243 things in the scene still work out their matrix in each frame (0.014 ms for all of it); a frame's own work without drawing is 0.6 ms at speed, and what it throws away, 300 to 500 KB, costs the collector 0.01 to 0.1 ms (most of it is `dressHidden.ts` and the filling of new cells). There is one pass over the scene, one over the page and the sun's; the sun's is 12 to 29 calls and 19,000 to 37,000 triangles.

**Decide then** how large the finished map is. The work and pictures that this stretch took for each 100 m are written down, and they say what the rest costs. If it is too much, some quarters stay behind closed gates and open later: the map is made of districts for this reason.

**The garage's door opens onto it** (December 2026): the valley is the game's world now, and is made behind the garage while the car is being looked at ([garage.md](garage.md#the-door-opens-on-the-new-valley)). So step 2, today's town in pieces, waits for the people.

### 4. The rest of the city

This step and the next are shared out among districts, each with a file of its own, that are laid only when the car comes near: [valley-districts.md](valley-districts.md) (December 2026).

What each quarter and each piece of country gets, with places, is in [valley-brief.md](valley-brief.md), for this step and the next.

One quarter at a time. Each gets one thing that no other has (canal, harbour, temples, storehouses, samurai walls), so that a player knows where they are without the map.

### 5. The country

In this order, each finished before the next is begun:

1. The white mountain, its ring road and the lake.
2. The coast, the bay and the gate in the sea.
3. Terraces, tea hills and the steep-roof hamlet.
4. The cliff shrine, the maple hairpins and the southern woods.

The country is mostly land, trees and road, so it costs far less than the city. Its empty land stays empty on purpose.

**Built (26 December 2026):** all six districts beside the first stretch, of this step and the one before it, gone over a second time, and played through by reviewers. On phone settings, by day, looked at from the car's camera on every road (`valley_district.js`, `part=draw`), the heaviest frame of each:

| District | Triangles | Most things drawn |
|---|---|---|
| Stretch (post town, long streets) | 323,000 | 137 |
| Samurai quarter and castle | 293,000 | 133 |
| Temples and cherry hill | 302,000 | 147 |
| Harbour and Fan Island | 314,000 | 149 |
| White mountain, moor and springs | 296,000 | 137 |
| Coast and dunes | 322,000 | 138 |
| Terraces, shrine road and maples | 303,000 | 142 |

Not done: people and animals, on purpose; drawings where simple shapes stand in (below); and none of it has been measured on a real phone yet.

### 6. Play over the whole map

Jobs between districts, the watch in each, discoveries, and the map screen with the painting in it (a first version was made and set aside). Then the PC and Mac app, then the phone apps. Jobs begin in step 3 and grow with each district; this step joins them up.

**Done of it (26 December 2026):** eleven deliveries over the whole map, each beginning near where the last one ended ([garage.md](garage.md)); six lookouts, thirteen secrets and eight short cuts to find; the painted map with the way drawn on it. **Left:** sliding that pays on the mountain roads (their bends have room for it now, but a clean line is still as quick or quicker: that is the car's handling, or a reward); the watch, which waits for the people; sound, of which the game has none; and the apps.

## Limits to keep

| | Phone | Desktop |
|---|---|---|
| Frames a second | 30 | 60 |
| Triangles in a frame | 700,000 | 2,000,000 |
| Things drawn | 350 | 700 |
| Shapes in memory | 120 MB | 400 MB |

The phone's triangles and things drawn are a little more than today's. All of these are guesses until the readout has been on the owner's phone, and are set again then.

## On a computer

A computer sees further than a phone: the sun's shadows, trees as shapes, the things at the doors, the small pieces of the houses. How far is written in `src/valley/more.ts`, in four steps from all there is down to a phone's own numbers. `src/valley/steady.ts` goes down them when frames stay slow, always the things first and the picture's sharpness after them. A step is given back after a minute of quick frames, and if it is too much again it stays away until the page is next opened (`node --experimental-strip-types src/valley/steady.check.mjs` checks this with made-up machines). A phone reads none of it. Limits for a whole frame: 1,200,000 triangles and 450 calls.

Of the bushes, stones, fences and posts round the car only those are drawn for the shadows whose shadow can fall on ground that is seen (`throwsIt` in `src/valley/woods.ts`). They stand first in the list of their kind. After a change there the picture must be the same dot for dot as with all of them.

| Keys | Garage | Road |
|---|---|---|
| Arrows, Enter, Esc | Choose, take, one step back | Drive; on the map move it, mark the middle, close it; in the job list choose, take, close |
| J, M | The job board | The jobs, the map (+ and - go nearer and further) |
| Gamepad | Cross, A, B; the menu button is the job board | The same, and the button beside it is the map (`src/pad.ts`) |

## What could go wrong

- **The phone does not manage even today's town.** Then the three grades of tree come first and the numbers above fall. It is why the readout is in step 1.
- **The city looks thin** when plain houses begin at 120 m. Bent streets hide it better than straight ones: another reason for a real castle town's plan.
- **The valley is empty in the wrong way.** Open land needs a view, a sound or a bend at least every half minute of driving. Step 1 shows where it has none.
- **It is too much to dress.** It is the likeliest of the four. The answer is closed gates and not thinner streets.

**What this changes in [concept.md](concept.md):** it planned a valley of 1.2 × 1.5 km with 6 km of road and left "a world that streams in" out. If the owner agrees to this plan, both change.

## Pictures the owner is asked for

In order of use. None is needed for steps 1 and 2.

| | Picture | Prompt | Used in |
|---|---|---|---|
| 1 | The corrected map, square, as large as possible | Given in the conversation | The far copy, the map screen |
| 2 | Roof tiles | [town.md, B](town.md#b-roof-tiles), ready; the game already looks for it | Every tiled roof: the whole city |
| 3 | Town walls | [town.md, A](town.md#a-town-walls), ready; the code has still to learn it | Shops and storehouses of the city |
| 4 | Landmarks, sheets 1 to 4 | Below | Step 3 and the coast |
| 5 | Landmarks, sheets 5 to 9 | Below | Steps 4 and 5 |

The landmarks are built in code from flat views, as the shrine is, and wear the drawings. They do not go through the picture-to-3D service, whose licence is in doubt for this game ([credits.md](credits.md)).

### The landmarks, from every side

One conversation. Attach **the farmhouse** (`public/art/house/cutout.jpg`) as Image 1 and **the painted map** as Image 2. After each sheet write `next`. Save them in `art/reference/landmarks/` under the names given.

```text
You are drawing the landmarks of ONE valley in old Japan, around 1620, for an anime-style game. Each will be built as a 3D model from your drawing, so exact, matching views matter more than a beautiful composition. There are NINE sheets, one landmark on each. Draw ONE sheet for each answer, as one image. Draw SHEET 1 now. When I write "next", draw the next sheet in exactly the same style.

Image 1 is a farmhouse from the same game. Copy its style exactly: uneven dark brown ink outlines, soft watercolour with visible brush texture, two or three shadow tones, slightly faded natural colours. Image 2 is a map of the valley: it shows roughly how each landmark looks from far away.

THE SIX VIEWS, three across and two down, the same on every sheet
Top row: 1. exactly from the front. 2. exactly from its right side. 3. exactly from the back.
Bottom row: 4. exactly from its left side. 5. exactly from above, looking straight down, front edge at the bottom. 6. from the front right corner, a little above, so that the front, the right side and the roof are all seen.

ALL SIX VIEWS ARE THE SAME SINGLE THING
- The same shape, proportions and colours. Every door, window and roof is in the same place in every view.
- Views 1 to 4 are flat: no perspective, no tilt, all at the same scale, with their feet on one level.

THE NINE SHEETS
SHEET 1 (castle): a white castle keep of four storeys, each smaller than the one below, with grey tiled roofs, curved gables and a sloping base of fitted stone. 24 m wide, 20 m deep, 34 m high with its base.
SHEET 2 (arch): ONE wooden arch of a long bridge, with half a stone pier at each end, wooden rails and a plank road over it. The arch will be repeated five times. 34 m long, 11 m wide, 9 m high.
SHEET 3 (gate): a great city gate of dark timber with iron bands, a tiled roof, a guard room over the opening, and one short piece of white wall at each side. The opening is 11 m wide and 6 m high; the whole is 24 m wide, 7 m deep, 13 m high.
SHEET 4 (sea_gate): a great red wooden shrine gate that stands in the sea, with two main pillars, four smaller supporting pillars and a dark roof along its top beam, seaweed and salt marks at the feet. 24 m wide, 12 m deep, 16 m high. Do not draw the water.
SHEET 5 (pagoda): a five-storey pagoda of dark red wood with grey tiled roofs and a bronze spire. 9 m wide, 9 m deep, 32 m high.
SHEET 6 (pavilion): a three-storey pavilion, the two upper storeys covered in soft old gold, with a bark roof and an open veranda below. 12 m wide, 10 m deep, 13 m high. Do not draw the pond.
SHEET 7 (bell_tower): a slim wooden town bell tower of three storeys, dark timber, with a copper-green roof and a bronze bell seen through the open top. 7 m wide, 7 m deep, 16 m high.
SHEET 8 (steep_house): a large farmhouse with a very steep, very thick thatched roof that comes almost to the ground, and paper windows in its gable ends. 18 m wide, 10 m deep, 14 m high.
SHEET 9 (stilt_temple): a temple hall with a wide bark roof and a broad wooden platform in front of it, standing on a forest of tall wooden posts and crossbeams. 26 m wide, 20 m deep, 24 m high from the foot of the posts.

EVERY SHEET
- Every view is whole, with one closed ink outline round it, and wide empty white space between it and the others. Nothing touches, nothing is cut off.
- Plain pure white background (#FFFFFF): no ground, no water, no trees, no shadow under anything, no frames, no lines, no arrows.
- White walls are warm ivory, never pure white.
- Soft even light from the front, no strong shadows.
- NO people, writing, letters, numbers, labels, crests or symbols anywhere.
- An invented building: do not copy one real, famous building exactly.
- Landscape, 3:2, at the highest resolution you can make, at least 2304 x 1536.

Draw SHEET 1 now.
```

To correct one: `Keep everything exactly the same, but ...`, and say what was wrong. The commonest faults to look for are a different number of windows from one view to the next, and a front view drawn a little from the side.
