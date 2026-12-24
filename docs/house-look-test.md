# The house look test

24 December 2026. A lab that answers one question before any village is built: **can buildings be drawn pictures instead of 3D models?** Drawing is the strong half of the owner's pipeline and image-to-3D the weak half, so if drawn buildings hold up, every building in the game can come from Nano Banana under one style.

One farmhouse is shown four ways beside the car. The first three were the test as planned; the fourth was added the same day, when the owner asked whether his image-to-3D generator could make the houses.

| Way | What is drawn | Where it should hold | Where it should break |
|---|---|---|---|
| **Generated shape** | One drawing of the house. An image-to-3D service makes a shape from it, and the same drawing is laid back on the shape as its paint ([below](#the-generated-house)) | From any side, with a camera that moves | The sides the drawing does not show: they are painted as mirrors of the sides it does |
| **Painted shell** | The walls, flat, and a square of thatch. They are wrapped on a simple solid: four walls and a hipped roof. Eaves, posts, the beam and the ridge are real pieces | From any side, with a camera that moves | Very close, where a painted door has no depth |
| **Cut-out** | The whole house as one picture, standing in the world like a sign | From the side it was drawn from, and from far off | Passed closely or seen from behind |
| **Painted scene** | One whole picture of a place. The camera never moves and the real car drives in it | Wherever the camera is fixed: a village stop, the garage | The moment the camera moves |

## Running it

```bash
npm install
npm run dev          # then open http://127.0.0.1:5174/?house
```

- `?house` opens on the road. `?house=scene` opens in the painted scene. `&standins` fills in, with pictures made in code, any picture that is not in the folder (with all four there, it changes nothing). `&quality=low` is what a phone gets.
- Keys: arrows or WASD drive (up to go, down to brake and then reverse), Space is the handbrake (it starts a slide; the **drift handling** button makes hard steering on the throttle enough), R puts the car back. On a phone the left thumb steers and the right thumb has three pedals: GAS, BRAKE (held at a standstill, it reverses) and DRIFT, the handbrake.
- Buttons, left to right: **road**, **painted scene**, **cut-out turns to face you** (the cut-out as a sign that swivels, to see whether that helps or looks worse), **names** (the labels over the houses), **grade** (the storybook colour, on and off), **fit** and **grid** (the painted scene's camera, below), **stand-ins**, **pictures**.
- On the road there are six houses, all to the right: the generated shape, the painted shell and the cut-out, each close to the road; and across a field a second of each, to compare them from far off.
- The driving is the town's (`src/car/labDrive.ts`; [town.md](town.md), "The drive"): since 24 December 2026 the car can be slid. It is still not the game's handling.

From a command, with no window: `npm run play -- "?house" run=scripts/runs/house.js` saves fourteen set views in `scratch/shots/house_*.jpg` and prints what the lab made of the pictures. It takes about a minute where there is no graphics chip.

From a script, the page gives `__HOUSE__` (also as `__LAB__`): `mode('road' | 'scene')`, `place(x, z, degrees)`, `view([x, y, z, tx, ty, tz] | null)`, `turning(on)`, `names(on)`, `grid(on)`, `grade(on)`, `standIns(on)`, `fit({ height, pitch, fov })`, `guide()`, `state()`, and `ready`, `manual`, `step(seconds)` for `npm run play`.

## The pictures

They live in `public/art/house/`. Drop a picture on its row in the **pictures** panel (or tap the row to choose a file): while `npm run dev` runs, it is saved there under the right name, so it is there next time and can be committed. PNG, JPEG and WebP all work.

| File | What it is | Used by | Attach when drawing it |
|---|---|---|---|
| `cutout` | The whole house from its front-right corner, on white. **Drawn first: it is the house the others copy** | The cut-out | The land style picture (evolution's `public/assets/reference/land/trees/tree_oak_a_front.png`) |
| `walls` | One sheet: the front wall above, the side wall below, both flat, on white | The painted shell | The cut-out, as Image 1 |
| `roof` | A square of thatch that repeats | The painted shell | The land style picture |
| `scene` | The yard and the road, one wide picture, 16:9 | The painted scene | The cut-out, as Image 1 |
| `scene.json` | Three numbers: how the scene is fitted (below), and four more: where its door is ([Driving into the house](#driving-into-the-house)). Not drawn | The painted scene | |
| `inside` | The inside of the house, from the back of the room toward its open door, one wide picture, 16:9. **Not drawn yet**: until it is, a stand-in made in code is shown | The painted scene, once the car has driven in at the door | The cut-out, as Image 1 |
| `inside.json` | The same seven numbers for the inside | The painted scene | |

Settings as in evolution's art briefs: a new chat for each prompt; square at 2K (the scene: landscape 16:9); attach only what the table names; paste the whole block unchanged; if one thing is wrong, one line in the same chat, "Keep everything exactly the same, but ...".

## What the lab does with a picture

- **Paper.** The paper is the commonest colour on the picture's edge. Everything that colour (within 14 in red, green and blue) that can be reached from the edge without crossing the drawing is paper. A pale wall inside an ink line is safe, because the line keeps the search out; that is why the prompts ask for a closed dark line and for cream, not white. A ring of up to three pixels just outside the ink, too dark to be paper, goes with the paper, or a saved JPEG leaves a pale halo round the house.
- **The cut-out** has its paper made clear and is trimmed to the drawing. Its height in the world is the shell's height, so the two houses match.
- **The walls** are found as the two largest drawings one above the other on the sheet. The wider one for its height is the front. Each is trimmed to its own solid rectangle. The house's width and depth follow from the two shapes and a wall height of 2.7 m, so a drawing that is not quite 3.5 to 1 still fits. The back wall wears the front's drawing the other way round.
- **The thatch** repeats every 3.2 m, straw running down the slope.
- **Light.** The shell is lit by the game's sun. Its walls take no cast shadows: the sun's real shadow of eaves this deep covered most of the wall in one hard dark tone and hid the drawing, so a soft shade is drawn along the top of each wall instead, as a painter would. The cut-out and the scene are lit as if all of them faced the sun, so a drawn picture keeps the light it was drawn with, and all three go through the same developing and the same grade.
- **A missing picture** is shown as a sheet of paper with its file's name on it. If a picture cannot be used as meant (no paper found, only one wall on the sheet), its row in the panel says so in orange.

### Fitting the painted scene

The car stands in the picture when the lab's unseen camera is where the painter's eye was. Three numbers say where that is: the eye's height, how far it looks down, and how much it sees from top to bottom. The scene's prompt asks for 5 m, the horizon a fifth of the way down (12.3 degrees) and a normal lens (40 degrees). Nano Banana does not obey numbers (evolution's notes say the same of body proportions), so the lab has three sliders under **fit** and a **grid** on the unseen ground: move the sliders until the grid lies on the painted ground and the car is the right size against a door. The orange lines mark where the prompt puts the road.

- What matters most is the eye's height and where the horizon is: together they set the car's size at every place on the ground. The lens changes how fast the car shrinks as it drives away; it also moves the horizon, so after moving the lens set "looking down" again.
- The numbers are saved beside the picture as `scene.json` (while `npm run dev` runs; never from `npm run play`, which only looks), so they go wherever the picture goes. A new scene picture starts again from the prompt's numbers. A scene made in code is always seen from the prompt's eye.
- **Save a guide to paint over** gives a plain picture of the same ground, road and house from the prompt's camera. Attached as Image 1 with "paint over this, keep the horizon, the road and the house exactly where they are", it should make a scene come back already fitted. Not yet tried.

## Driving into the house

Added 24 December 2026, the day the owner said of the painted scene: "I would be even more curious to see the car going inside the house even." The big wooden door of the farmhouse now opens, the car drives in at it, and it arrives inside the house in a second painted scene: the earthen-floored entrance room, which in this game is where the hero keeps and mends his car. It can drive back out the same way. Both are still pictures and the car is the one thing that moves, apart from the door's two leaves sliding.

To see it: `?house=scene`, then drive at the door. R puts the car back in the yard. From a command, `npm run play -- "?house=scene" run=scripts/runs/door.js` saves eight pictures of the car going in and coming out, in `scratch/shots/door_*.jpg`.

### What was built

- **The door is known by four numbers** kept in `scene.json` beside the fit (below). With the fit they say how far the house's wall is from the eye and where on it the door is, in metres. For the owner's scene: the wall is 16.9 m off, and the door is 2.37 m wide and 2.21 m high. The car is 1.78 m wide and 1.40 m high, so it fits with 30 cm to spare each side. A scene with no door numbers has no door and works as it did.
- **A wall that is not seen hides the car.** On the wall's plane stands a sheet that is drawn into depth only, with a hole where the door is. Whatever of the car has passed the plane is hidden, except what shows through the hole. What the eye sees there is the picture's own wall, so the car goes behind it.
- **The doorway is painted dark**, on a copy of the picture (the file is never touched): a very dark warm brown, lighter low down where daylight lies on the earthen floor. Only the opening is painted, so the posts and the beam over the door are the owner's own. Behind the plane hang sheets of the same dark, one behind another, and a last one 3.2 m in that nothing shows through: the car is swallowed as it drives in. The unseen wall also keeps the sun off the car, as a house would.
- **The door slides open.** The owner's two door leaves are cut from his picture and hung in the opening, so the door stands shut as he painted it. When the car comes within about 4 m (further for a fast car) they slide apart, each going behind the wall beside it, and they slide shut when the car has gone. Shut, the door looks as he painted it.
- **The car is kept to the door.** It cannot pass the wall anywhere else. Coming to the door a little out of line (within 35 cm of fitting), it waits at the wall and is slid across until it fits. Once in, it can only rub along a post, which turns it straight.
- **Going in.** When the car's whole length is past the wall, the picture fades to black in a fifth of a second, the inside fades in, and the car is there just beyond the inside's doorway, still moving the same way at the same speed. So it comes in through the doorway toward the eye. Going back out through that doorway does the reverse, and the car comes out of the yard's door the way it was moving: tail first, if it backed out.
- **The inside is the same kind of scene**, with its own fit and its own door, seen from the back of the room looking at the wall the door is in. The same unseen wall, the other way round, makes the car come in through the doorway and not through the wall. The car may stand on the floor between the doorway and the eye, 1.2 m to either side of the door's middle: room to turn the wheels, not to drive round.
- **The light inside.** The picture is shown as bright as the yard's is, but the car stands in a room's light: about half as much light as out of doors, warm, most of it coming in over the car's back from the doorway. The car throws a soft shadow toward the eye.
- **The fit's sliders and the grid act on whichever of the two pictures is being shown.** With the grid on, blue lines mark the door and the foot of the wall.
- **From a script** `__HOUSE__` gains `room()`, which says `'yard'` or `'inside'` (given one of them, it puts the car there first), and `door({ door_left, door_right, door_top, wall_foot })`, which sets the door of the picture being shown (`door(null)` takes it away). `state()` says which room, and where the door is in metres. `mode('scene')` and R put the car back in the yard.

### What is a stand-in

- **The inside picture.** The owner has not drawn it. What is shown is a small room built in code and drawn once in the cel look, from where the prompt below puts the painter (`src/labs/house/insideRoom.ts`): an earthen floor, posts and beams, the underside of the thatch, three paper screens beside the doorway, the yard in the sun beyond it, and a few plain things that say a man works on his car here (a bench with a lantern, a rack of tools, tyres, a jack, a drum of oil). Its right-hand wall wears the side wall from the owner's `walls` drawing. **Unlike the lab's other stand-ins it is shown whether or not "stand-ins" is on**, because without it there is nowhere to arrive. Drop a picture on the `inside` row and it is gone.
- **The dark doorway** in the yard is paint laid over the owner's picture by the lab. It is not his.
- The stand-in room is larger than the house is from outside (8.8 m wide and 12.5 m deep, to give the eye room to stand back). A drawn inside can be any size: it is fitted like any scene.

### The door's four numbers

Each is a share of the picture, from 0 to 1, so they hold whatever size the picture is shown at.

| Number | What it is | Measured across | For `scene.jpg` (2576 x 1449) |
|---|---|---|---|
| `door_left` | The left edge of the door's opening: the inner edge of the post on its left | The width, from the left edge | 0.3865 (pixel 996) |
| `door_right` | The right edge of the opening: the inner edge of the post on its right | The width, from the left edge | 0.4944 (pixel 1274) |
| `door_top` | The top of the opening: the underside of the beam over the door | The height, from the top edge | 0.5035 (pixel 730) |
| `wall_foot` | The line where the wall meets the ground, anywhere along the wall | The height, from the top edge | 0.6825 (pixel 989) |

To measure them for a new picture:

1. Fit the picture first (the three sliders), so the car is the right size on its ground.
2. Open the picture in anything that shows where the pointer is, in pixels. Read off the two sides of the door's opening (not of its leaves or their frames: the inner edges of the posts the door runs between), the underside of the beam over it, and the line where the wall meets the ground. Divide the two sides by the picture's width and the other two by its height.
3. Write the four into the picture's `.json` file beside `height`, `pitch` and `fov`, and load the page again. Or, with the page open, give them to `__HOUSE__.door({ ... })`: while `npm run dev` runs, that writes the file.
4. Turn the grid on. The blue lines should lie on the door's opening and along the foot of the wall. If the door comes out the wrong size in metres (`__HOUSE__.state().door`), it is the fit that is off, not the door.

A new picture dropped on the `scene` row has no door until its numbers are given. A new picture dropped on the `inside` row starts with its doorway where the prompt asks for it, and is corrected the same way. The scene made in code by "stand-ins" knows its own door.

### Known limits of the door

- The unseen wall is one flat sheet as wide as the world. With a door, the car can no longer drive round behind the house: it is stopped at the wall's line everywhere, also to the sides of the house where the picture shows open ground.
- The wall has to face the eye squarely, as it does in the owner's scene. A house drawn from a corner cannot have a door this way.
- The car is drawn over everything in the inside picture. So the things in the room must stand against the walls, clear of where the car may go, and that is why the car is kept to the middle of the floor. A bench in front of the car would need a second picture laid over it.
- The car's light changes at the cut from one picture to the other, not as it passes the door. In the yard it is darkened as it goes in (the unseen wall's shadow, and the sheets of dark); seen from inside it is dim even while it is still out in the yard.
- On this machine, which has no graphics chip, the stand-in room takes about a second to make, the first time the painted scene is opened. It is made once.
- The door's leaves are cut from the opening as a whole, so the strip of sill drawn under them slides away with them.
- Not yet tried by hand: all of this was seen only in still pictures saved from a command. The owner has to judge it moving, and in particular how it feels to line the car up with the door from a camera that does not move.

## The generated house

Added 24 December 2026. `python3 tools/build_house.py` makes `public/models/house/house.glb` (36,000 triangles, 1.6 MB) from two things: the cut-out drawing, and the shape the image-to-3D service made from that drawing.

1. **The shape.** `tools/image_to_3d.sh` sends the drawing and saves the shape in `scratch/` (it is 13 MB and 870,000 triangles as it comes; it is not kept in git). The service asks for a named view, so the one drawing is given as its "front"; it turned the house square-on by itself. It needs a Hugging Face key ([car.md](car.md) says how that went).
2. **Made small.** Nearly half the shape's triangles are no triangles (three corners at one point) and are dropped; small bits floating beside the house are dropped; the rest is brought down to 36,000.
3. **Sized.** The walls are the part that is the same width all the way up; where the shape widens, the eaves begin. The house is sized so the walls are 2.4 m high.
4. **The painter's eye found.** The shape is turned and tilted until its outline lies on the drawing's outline, and its near corner stands where the drawing's does. Its depth is fitted too, because one drawing does not say how deep a house is and the service guessed deeper than drawn.
5. **Painted.** Every point that looks toward the front, the right or up takes the colour the drawing shows there. What looks left is painted as its mirror point on the right, and what looks back as its mirror point at the front.

What it found for this house: the eye turned 29 degrees from the front and tilted 4; the house made 0.8 times as deep; outlines overlapping 0.91. Walls 8.6 m by 5.6 m, 7.1 m to the ridge.

What was tried that did not work:

- **Fitting the outline alone.** The outline was covered best (0.95) from 52 degrees round, which put the front wall's screens round the corner onto the side wall. The near corner had to be fitted as well.
- **Fitting the corner without the depth.** The eye then came round to 17 degrees, nearly square on, and the side wall's paint was smeared. With the depth free, front and side both land.
- **The service's own paint.** Its shape-and-paint run fails on its side ("Unknown format for load: ply"), so there is no paint to compare with.

Known limits:

- **The back has the front's door**, and the far side is the near side mirrored. A house that must be right from behind needs a second drawing.
- **Dark streaks along the roof's hips and gables**, most seen from behind: faces the eye saw edge on take a stretched line of the drawing.
- **One drawing, one house.** Every variation is a run of the service (it counts against the key's quota) and a minute of this tool.
- It takes no shadows (its paint has the shade under the eaves drawn in) and is 36,000 triangles, against a few hundred for the shell.

## The first drawings, 24 December 2026

All four came back usable at the first attempt, from the prompts below.

| Picture | Came back as | What the lab made of it |
|---|---|---|
| `cutout` | 2048 x 2048, pure white paper, closed outline, no ground. The roof has a small gable at each end, where the prompt asked for a plain hip | Cut cleanly; no halo |
| `walls` | 2048 x 2048, two flat walls, no roof, no perspective. Front 3.2 to 1, side 1.8 to 1, against 3.5 and 2.25 asked | Both walls found. The house is 8.6 m wide and 4.8 m deep |
| `roof` | 2048 x 2048, six courses, even all over | Repeats without a seam that is noticed from the road |
| `scene` | 2576 x 1449. The house front-on across a wide dirt yard, a strip of grass at the bottom. Drawn from about a tall person's height, not from 5 m, and with no road told apart from the yard | Fitted by hand at eye height 2.7 m, looking down 1.5 degrees, lens 40 degrees: the car is then half as tall as the wall when parked at the door, as it should be |

What was seen in still pictures (`scratch/shots/house_*.jpg`). The owner has to judge it moving.

- **Generated shape.** From the front and the drawn side it is the best of the four: the painter's roof and walls on a shape with real eaves and a sagging ridge. From behind it is rougher (see its limits, above).
- **Painted shell.** Reads as a building from every side, and the drawn walls come through clearly. Its outline is plainer than the drawing's: a straight-edged roof with a plain band for its cut edge, where the painter's roof sags and frays.
- **Cut-out.** From the road as it is approached it passes for the house. To Claude's eye it is the better-looking of the two from that side, because the whole of it is the painter's and not a solid dressed in a drawing. From behind it is the same picture the wrong way round, and edge-on it is a line. Turned to face the camera it never goes edge-on, but the house then swivels as the car passes.
- **Far off** (about 80 m) the three are hard to tell apart.
- **Painted scene.** Once fitted, the car stands on the painted yard with its shadow under it and shrinks correctly as it drives toward the house. The lab keeps every picture at 2048 pixels on its longest side (this one was drawn 2576 wide), and at that it stays sharp beside the 3D car on a 1280 page.

## The owner's verdict, 24 December 2026

After driving it on his phone:

- **The painted shell over the generated shape.** "I like more the painted one, not the 3D generated. It looks more clean." Buildings are painted shells from here on, and the town is made of them ([town.md](town.md)). The generated house stays in the lab for comparison; the car stays on its generated body.
- **The painted scene is the look he wants most.** "I really like the painted scene where you are in the front of it and then you can drive the car... It will give me such an anime kind of vibe where just one thing, the scene is moving but the other things are not." He asked to see the car drive into the house.

## Known limits of the lab

- The shell's roof is a plain hip. The drawn house has a gable at each end, so the two houses differ in outline.
- The shell has no back wall of its own and no drawn edge for the thatch or the ridge: the back is the front mirrored, and edge and ridge are the thatch square made darker.
- Shadows of trees and of the car do not fall on the shell's walls (see Light, above).
- Nothing can stand in front of the car in the painted scene: the picture is one flat backdrop. A tree nearer than the road would need a second picture laid over the car.
- The car is the owner's, made from his model sheet on a generated shape ([car.md](car.md)); `&car=built` shows the one shaped in code, and `&car=standin` a free stand-in. The trees are evolution's pines, standing in for cedar and red pine.
- The fit's sliders move the camera only. A scene whose road does not run straight across cannot be fitted.
- The cut-out throws a shadow and takes none: turned from the sun, a flat card that took shadows fell into its own.
- The far houses throw no shadows seen from the road. The sun's shadows follow the car and reach 38 m from it (30 m at low quality); the far houses stand 78 m off.

## What went wrong while building it

- **The painted ground vanished near the car.** The plain ground under it was one sheet 9 km wide, too coarse in depth to lie 8 mm below another sheet without showing through close to the camera. It is now drawn first and leaves no depth behind (`src/look/ground.ts`).
- **A grade that changed how the picture is developed between its two passes** would have made the renderer rebuild its shaders every frame. The grade's pass writes its numbers out as they are (`src/look/grade.ts`).

- **A code review of the lab, 24 December 2026.** Five reviewers read the lab and a second pass tried to disprove each of their 37 findings: 36 held and one did not. Eight of those were a fault another reviewer had also found, which leaves 28 faults. 27 were fixed the same day; the last (the far houses throw no shadows) is listed under the lab's limits. The ones that would have bitten the owner:
  - After a fit slider was dragged, the driving keys moved the slider and not the car.
  - Moving a fit slider while on the road replaced the road's limits with the scene's small yard.
  - A stray mark on the walls sheet chopped a fifth off the top and bottom of a wall; a stray speck on the cut-out made the house small and hung it in the air. Marks that stand apart from the drawing are now left out. A picture with its background already cut away lost its dark lines; it is now laid on white first.
  - A picture dropped on a row of the pictures panel was taken twice, the second time for whichever slot its file name began with.
  - `npm run play` could overwrite the fit kept beside the scene, and so could a scene dropped "for this visit only". The harness now writes nothing, and the fit is kept only beside the folder's own picture.
  - The picture-saving part of the dev server answered a page of another site whose name had been pointed at this machine. It now also checks the name it was asked by.
  - The shell's ridge cap stood on edge, a half-log bulging toward the front; it now lies round side up.
  - The cut-out, turned to face the car, went dark whenever that turned it from the sun.
- **The generated house's ink line.** Giving a mesh its ink line adds a mesh under it; done while walking the model, the walk came to the new line and gave it a line too, without end, and the house quietly did not appear. The loader now gathers the meshes first, and says so on the console when a model that is there does not load.

## The prompts

### 1. The cut-out (first)

Attach the land style picture.

```text
Draw ONE single Japanese farmhouse, for a game. It will be cut out of the picture and stood in a 3D world as a flat sign, so a clean, closed outline matters more than a beautiful composition.

The attached picture is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours. Do NOT draw the tree or any tree.

THE HOUSE
An old thatched farmhouse from a mountain valley in feudal Japan: the home of a rice farmer, plain, well kept and lived in. One storey, a long low building under a big steep roof. Warm and humble, not grand, not a temple, not a castle.

IT MUST HAVE
- A big, steep, hipped roof of thick grey-brown thatch, taller than the walls under it, with deep eaves that hang well out past the walls and a thick cut edge of straw all round.
- A simple cap of darker thatch along the ridge.
- A long FRONT wall, about three and a half times as wide as it is tall: dark brown timber posts and beams, panels of warm cream-coloured clay plaster between them, a band of weathered wooden boards along the bottom.
- In the front wall: one wide wooden sliding door, closed, a little left of the middle, and to its right three closed sliding screens of pale ivory paper in a dark wooden lattice.
- A shorter SIDE wall: the same posts, plaster and boards, with one small window of vertical wooden bars.
- One clean, unbroken dark ink outline round the whole house.

IT MUST NOT HAVE
- Pure white anywhere on the house: the plaster is cream and the paper screens are ivory. White is the background and will be cut away.
- Ground, grass, stones, a path, a veranda, steps or a shadow under the house. The walls simply end in a straight line at the bottom.
- People, animals, a cart, a vehicle, tools, firewood, buckets, baskets, laundry or plants against the walls.
- Lanterns, banners, door curtains, signs, or any writing or symbols.
- Smoke, a chimney, loose straw, thin poles or fences: nothing thin that sticks out of the outline.
- An upper floor, a tiled roof, upturned temple eaves or a second building.

LAYOUT
One square image, 2048 x 2048, with exactly one drawing: the whole house, centred, seen from its FRONT-RIGHT corner. The long front wall is on the LEFT and takes about two thirds of the house's width; the short side wall is on the RIGHT. The camera is level, at the height of a standing person's eyes, about twenty steps away: not a view from above. Wide empty white space on every side. Nothing is cut off.

RULES
- Soft daylight from above and behind the viewer. A soft shadow under the eaves. No black shadows, no shine spots.
- Plain pure white background (#FFFFFF).
- No ground, no shadow under the house, no scenery, no sky, no text, no labels, no borders, no second house.

Return one finished image.
```

### 2. The walls

Attach the cut-out as Image 1.

```text
Draw a sheet with TWO flat wall drawings of ONE Japanese farmhouse, for a game. Each drawing will be wrapped onto a flat side of a 3D box, so exact flatness matters more than a beautiful composition.

Image 1 (attached) shows the house. Draw the SAME house: the same timber, plaster, boards, door and screens, the same colours and the same ink line. Its style is the style to copy.

THE TWO DRAWINGS
1. TOP: the FRONT wall, seen exactly straight on. A long rectangle, about three and a half times as wide as it is tall.
2. BOTTOM: the SIDE wall, seen exactly straight on. A shorter rectangle, exactly as tall as the front wall and about two and a quarter times as wide as it is tall.

EACH WALL MUST HAVE
- Only the wall itself, from the line where it meets the ground up to the top beam where the roof would rest. Each is a perfect rectangle with straight edges and square corners.
- A dark brown timber post at each end, a dark beam along the top and a dark sill along the bottom, so the rectangle is closed by dark timber on all four sides.
- More posts dividing it into bays, warm cream clay plaster in the upper part of each bay, and a band of weathered wooden boards along the bottom.
- FRONT wall: one wide wooden sliding door, closed, a little left of the middle; to its right, three closed sliding screens of pale ivory paper in a dark wooden lattice.
- SIDE wall: one small window of vertical wooden bars, and nothing else.

THEY MUST NOT HAVE
- Any roof, eaves, thatch, rafters, or shadow from a roof. The roof is a separate piece.
- Any ground, grass, stones, steps, veranda, or shadow below the wall.
- Anything that sticks out from the wall: this is a flat surface.
- Perspective, a three-quarter angle, or any sight of a second wall round the corner.
- Pure white on the wall: the plaster is cream and the paper is ivory.
- People, animals, tools, lanterns, banners, door curtains, signs, writing or symbols.

LAYOUT
One square image, 2048 x 2048. The front wall in the upper half and the side wall in the lower half, each centred, with a wide band of empty white between them and wide empty white space all round. The two do not touch. Nothing is cut off.

RULES
- Flat straight-on orthographic views: no perspective, no tilt, no vanishing point.
- Soft, even light from the front. No cast shadows, no darker top edge, no shine spots: the game adds its own light and its own shadow under the eaves.
- Plain pure white background (#FFFFFF). No labels, no captions, no numbers, no borders, no divider lines.

Return one finished image.
```

### 3. The thatch

Attach the land style picture.

```text
Paint a flat, repeating THATCH TEXTURE for a game. It will cover the roof of a farmhouse, repeated side by side and one above the other. It is NOT a picture of a roof or a house: the thatch fills the whole image, from edge to edge.

The attached picture is ONLY a style reference. Copy its style: hand-painted anime look, dark ink lines, soft painted shading, warm natural colours. Do NOT draw anything from it.

THE THATCH
The surface of an old Japanese thatched roof, seen exactly straight on, showing an area about 3 metres wide and 3 metres high. Thick reed and rice-straw thatch, weathered for many years.

IT MUST HAVE
- The straw running from the TOP of the image to the BOTTOM, as it lies down the slope of a roof.
- Six or seven horizontal courses, one below the other, evenly spaced, each ending in a slightly ragged lower edge with a thin dark ink line and a soft shadow under it.
- Weathered grey-brown straw, with warmer ochre where it is newer, in long, simple painted strokes.
- A few faint patches of dull green moss, small and spread evenly.
- The same amount of detail, the same brightness and the same colours everywhere in the image.

IT MUST NOT HAVE
- The ridge, the eaves, an edge or a corner of the roof, sky, walls or ground.
- Bamboo poles, ropes, nets, stones, ladders, birds, flowers, or plants growing out of it.
- One special patch, hole, stain or clump that stands out. It would be noticed each time the image repeats.
- Strong light from one side, deep black shadows, or darker corners and edges.
- Single loose straws, noise or photographic detail.

LAYOUT
One square image, 2048 x 2048, completely filled with thatch, with no border or margin.
It must tile seamlessly: the left edge continues exactly into the right edge, and the top edge continues exactly into the bottom edge.
Completely flat view: no perspective and no tilt.
No text, no labels, no watermark.

Return one finished image.
```

### 4. The scene

Attach the cut-out as Image 1. Landscape, 16:9.

```text
Paint ONE wide background picture for an anime-style game: a farmhouse yard beside a road. Landscape, 16:9. The game will put its own moving things on the road and in the yard, so the road and the yard must be EMPTY and level, and that matters more than a beautiful composition.

Image 1 (attached) shows the house. Paint the SAME house, in the same style: clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours, low saturation. No realism, no photographic texture.

THE SCENE
A clear mid-morning in early summer, in a mountain valley in feudal Japan. The viewer looks straight across a dirt road at a farmhouse yard, from about five metres up, as if from an upstairs window on the near side of the road, looking gently down. The horizon is level and sits about one fifth of the way down from the top edge.

IT MUST HAVE
- A dirt road that crosses the WHOLE picture from the left edge to the right edge, perfectly horizontal and the same width all the way: pale brown packed earth, wide enough for two ox-carts to pass side by side. Its near edge is about one eighth of the way up from the bottom of the picture; its far edge is about one third of the way up.
- Below the road, along the bottom edge: only a narrow strip of short grass.
- Beyond the road: a wide, level yard of bare packed earth, open to the road along its whole width, with nothing standing in it.
- The farmhouse from Image 1 at the back of the yard, in the middle of the picture, its long front wall facing the viewer. Its eaves are a little below the horizon line and its ridge a little above.
- Behind and beside the house: a few cedar and pine trees, then wooded hills, then pale blue mountains under a soft sky with a few clouds.
- The sun high on the LEFT, a little behind the viewer: every shadow is short, soft and violet-grey, and falls to the RIGHT and a little away from the viewer.

IT MUST NOT HAVE
- Anything on the road or nearer than the road: no trees, branches, grass tufts, fences, posts, stones or leaves in front of it or overlapping it.
- Anything standing in the yard between the road and the house.
- Shadows lying across the road or the yard, except the house's own short shadow beside it.
- People, animals, a car, a vehicle, a cart, tools or laundry.
- Lanterns, banners, door curtains, signs, writing or symbols.
- A road that bends, climbs, narrows or runs away into the distance; a tilted horizon; a wide-angle or fish-eye look; a view from ground level.
- Mist, rain, dusk or night.

Return one finished image.
```

### 5. The inside

Not drawn yet. Attach the cut-out as Image 1. Landscape, 16:9.

```text
Paint ONE wide background picture for an anime-style game: the inside of an old Japanese farmhouse's earthen-floored entrance room, looking toward its big open doorway. Landscape, 16:9. The game will bring its own moving things in at the doorway and across the floor, so the doorway and the middle of the floor must be EMPTY and level, and that matters more than a beautiful composition.

Image 1 (attached) shows the house from outside. Paint the inside of the SAME house, in the same style: clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours, low saturation. No realism, no photographic texture.

THE SCENE
A clear mid-morning in early summer, in a mountain valley in feudal Japan. The viewer stands on the earthen floor at the back of the room and looks straight at the far wall, the one the doorway is in, about eleven metres away. The eye is 1.7 metres above the floor, the height of a standing person, and looks gently down, about 6 degrees, through a normal lens (about 40 degrees from top to bottom). The eye's own level is a level line a little more than one third of the way down from the top edge.

IT MUST HAVE
- The far wall, facing the viewer exactly square on and running across the picture: dark brown timber posts and beams, warm cream clay plaster, a low band of weathered wooden boards along the bottom. The line where it meets the floor is perfectly horizontal, a little below the middle of the picture.
- In the middle of that wall, ONE wide doorway standing fully OPEN, with no door in it: a plain upright rectangle between two heavy posts and under a heavy beam, a little wider than it is tall, taking about one sixth of the picture's width, and reaching right down to the floor.
- Through the doorway: a yard of bare packed earth in full sunlight, and far off a low line of green trees under a strip of pale sky. It is the brightest thing in the picture.
- In the same wall, LEFT of the doorway: three closed sliding screens of pale ivory paper in a dark wooden lattice, glowing softly with the daylight behind them.
- A level floor of bare trodden earth, from the far wall right down to the bottom edge of the picture. One soft patch of sunlight lies on it just inside the doorway, slanting to the LEFT.
- A side wall on the left and a side wall on the right, of the same timber, plaster and boards, running from the far wall toward the viewer.
- Overhead: one heavy dark beam right across the room near the top of the picture, and above it the dark underside of the thatched roof on its rafters.
- Standing against the walls, and nowhere else: a plain wooden workbench with a paper lantern glowing on it, a board on the wall with a few hand tools hung on it, a stack of three or four black tyres, and a low red trolley jack. Few things, simply drawn.
- Dim, warm light: the room is in soft brown shade, lit only by the doorway, the paper screens and the lantern.

IT MUST NOT HAVE
- Anything in the doorway, or on the floor in the middle of the room: a bare lane at least five metres wide runs from the doorway straight to the bottom edge of the picture, with no tools, mats, stones, straw, ruts or shadows of things lying on it.
- Door leaves, a door curtain, a sill, a step or a ramp in the doorway.
- A raised wooden floor, a hearth, a pit or a drain: the floor is level earth from wall to wall.
- People, animals, a car, a vehicle, a cart or laundry.
- Banners, signs, writing or symbols.
- Hard shafts of light, dust in the air, smoke or mist.
- A view from above, a view from floor level, a wide-angle or fish-eye look, a tilted horizon, or walls that lean.
- Dusk, night or rain.

Return one finished image.
```

If one thing is wrong, one line in the same chat. The two most likely:

```text
Keep everything exactly the same, but take everything off the floor in the middle of the room and out of the doorway, so that the earth is bare from the doorway to the bottom edge of the picture.
```

```text
Keep everything exactly the same, but turn the far wall to face the viewer exactly square on, with the line where it meets the floor perfectly horizontal.
```

When it is drawn: drop it on the `inside` row, fit it with the three sliders (the grid is a line every metre in a room), then give it its door's four numbers ([above](#the-doors-four-numbers)).

### Why the prompts say what they say

- **The cut-out is drawn first and attached to the others.** Evolution's notes: one house holds across chats only when a master is attached.
- **Both walls on one sheet.** Views drawn in one image agree in height, colour and line; views drawn in separate chats do not.
- **Cream and ivory, never white.** White is the paper, and the paper is cut away.
- **No roof on the walls, and no shadow at their top.** The shell has real eaves, and the lab draws a soft shade along the top of each wall itself (the sun's own shadow of the eaves hid the drawing).
- **The car is never mentioned.** A thing named in a prompt is drawn. It is only on the list of what must not be there.
- **The sun is named** (high on the left, a little behind the viewer) because it is where the game's sun stands, so painted shadows and the car's shadow fall the same way.
- **The inside is asked for from a standing eye, 1.7 m up, where the yard was asked for from 5 m.** A room seen from above needs a ceiling taken off; from a standing eye it is a room, and the doorway shows sky as well as ground. The patch of sunlight slants to the left because it is the yard's own sun, seen from the other side of the wall.
- **The inside's far wall is asked for square on, with a level foot,** because the lab's unseen wall is a flat sheet facing the eye. The lane of bare floor is asked for because the car is drawn over everything in the picture.
- **Tyres and a jack are asked for, and the car still is not.** They are things to draw; the car is the game's.
