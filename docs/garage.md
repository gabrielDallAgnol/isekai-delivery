# The garage

24 December 2026. Home: a small garage in present-day Japan, where the car is kept, tuned and painted, and where the work comes in on an old computer. Its roller door is the crossing: driving out through it arrives under the red gate on the pass, and driving back up through the red gate comes home. The owner asked for "NFS customization style", with his mechanic "on current world Japan", missions that arrive "as a computer mission where he get money to be able to tune his car more", and "something similar" to the painted house "so it can decorate and everything".

This is the first slice, end to end and rough. Every picture in it is a stand-in made in code until the owner draws the real ones: [the prompts](#the-prompts) are at the end.

## Running it

- `npm run dev`, then `http://127.0.0.1:5174/?garage`. (`#garage` works too, for a host that drops the `?`.) The town page has no button to it yet, because another session is working in that file.
- `&fresh` starts with a new save and forgets the old one. `&quality=low` is what a phone gets by itself.
- On a phone held upright: tap the computer, the rack, the car or a hook to go to it, or use the four buttons. Slide a thumb along the wall to look along the room, and over the car to turn it on its turntable. On the road it drives as the town does ([docs/town.md](town.md), "The drive").
- For a phone: `npm run build:portable -- dist-portable garage` makes a page that opens the garage by itself, or use the artifact the owner was given.
- From a command, with pictures of every step in `scratch/shots/garage_*.jpg`: the line is at the top of `scripts/runs/garage.js`. What the parts do, measured: `npm run play -- "?garage&quality=low&blind" run=scripts/runs/garage_parts.js`. The guide picture: `npm run play -- "?garage" run=scripts/runs/garage_guide.js`.

## The loop

1. **The computer** has three jobs. Taking one ropes a crate to the car's roof.
2. **Drive out.** The turntable turns the car to face the door, the door rolls up, and the pass can be seen through it, at the hour the job asks for. The driver drives out.
3. **The road** goes down from the red gate to the ring in front of the town's gate, about 220 metres. Stop in the ring to hand the load over.
4. **Back** up through the red gate, which now has the garage in it, or straight home with a button.
5. **Paid at home.** The first load of each job that comes at least 60% whole also brings a keepsake to hang up.

"Drive out" with no job taken is just the road: for trying a part.

| Job | What the road asks | Pays, if whole | Each clean slide | Keepsake |
|---|---|---|---|---|
| Steep: roof tiles | Downhill, by day | ¥14,000 | ¥1,000 | Straw sandals |
| Night: lamp oil | Only the car's own lights | ¥16,000 | ¥1,200 | The watchman's lantern |
| Ford: tofu in water | A stream over the road above the gate, at dusk | ¥18,000 | ¥1,000 | A mended tea bowl |

### Pay

Pay is the job's price times how whole the load is, plus the clean slides, up to four. **Time is not looked at anywhere.** The load is hurt by hitting things, by speed off the road, and by going into the ford faster than 7 m/s. The road's own bumps and sliding do not hurt it. A slide is clean when the tail is out by more than 15 degrees for 0.8 seconds at a fair pace, is gathered up again on the road without touching anything, and is on a stretch that has not been slid on before, so turning in circles pays once.

## The parts

Six parts for four places on the car. None is only better. A part is bought at the rack and then bolted on by hand: hold until a nut bites, let go, hold for the next. A part that comes off is kept, and changing back is free.

The town's two handlings ([docs/town.md](town.md), "Two handlings") are used here too, and the choice is shared: easy unless the player asks for drift, with a switch under the parts on the rack. Measured on flat, open ground, with the same hands on the same pedals each time.

**Easy handling** (the handbrake held all through the slide):

| Part | Slide with half the steering | Radius of a full slide | Nose comes round in 0.6 s | 10 to 18 m/s | Stops from 15 m/s | A knock reaching the load |
|---|---|---|---|---|---|---|
| As it came | 16° | 14.6 m | 16.2° | 3.2 s | 13.1 m | 100% |
| Soft tyres | **2°: it will not slide** | 14.6 m | 16.0° | 3.2 s | **11.9 m** | 100% |
| Hard tyres | **19°** | 15.2 m | 16.8° | 3.2 s | **14.6 m** | 100% |
| Locked differential | **23°** | **6.7 m** | **14.6°** | 3.2 s | 13.3 m | 100% |
| Long soft springs | 16° | 13.6 m | 16.9° | 3.2 s | 13.0 m | **50%** |
| Short stiff springs | 16° | 15.7 m | 15.9° | 3.2 s | 13.1 m | **150%** |
| Turbo | 18° | 14.6 m | 16.2° | **1.9 s** | 13.1 m | 100% |

**Drift handling** (a dab of the handbrake to start it, then the throttle):

| Part | Slide with half the steering | Radius of a full slide | Nose comes round in 0.6 s | 10 to 18 m/s | Stops from 15 m/s |
|---|---|---|---|---|---|
| As it came | 22° | 8.2 m | 18.3° | 1.7 s | 13.2 m |
| Soft tyres | **18°** | **12.9 m** | 17.8° | 1.7 s | **12.5 m** |
| Hard tyres | 23° (full steering: **36°**, was 30°) | 8.8 m | 19.3° | 1.8 s | **14.7 m** |
| Locked differential | **28°** | **5.9 m** | **16.3°** | 1.7 s | 13.4 m |
| Long soft springs | 22° | 9.0 m | 19.2° | 1.7 s | 13.1 m |
| Short stiff springs | 22° | 8.2 m | 17.9° | 1.7 s | 13.3 m |
| Turbo | 22° | 8.3 m | 18.4° | **1.3 s** | 13.3 m |

- The turbo is slower for the first second from rest (2.9 m/s reached against 3.8 in easy handling, 3.8 against 4.8 in drift), then shoves.
- The tyres and the differential change the slide plainly. **The springs hardly do**: what they change is the load and how far the body leans. If they should be felt in the hands as well, the drive needs a body that rolls, which is not something a multiplier can add.

### The one change to `src/car/labDrive.ts`

Marked `PARTS` wherever it is. A new exported `Tune` (six numbers) and `STOCK` (all 1), and a property on the drive, `tune`, which starts as `STOCK`. Each number multiplies one of the drive's own numbers where it is used:

| `tune.` | Multiplies |
|---|---|
| `turnIn` | the steering by hand (`byHand`), out of a slide |
| `hold` | the angle a held slide settles to (`settle`) |
| `push` | `ENGINE` |
| `front`, `rear` | `GRIP_FRONT`, `GRIP_REAR` |
| `settles` | `SETTLES` |

Nothing else in that file was touched. With `STOCK` the car drives as it does on `main`: `scripts/runs/drift.js` (with `&handling=drift`) and `scripts/runs/novice.js` (easy handling) gave the same output with and without the change, to the last figure. The turbo is not in the drive: `src/garage/turbo.ts` changes `tune.push` as it wakes.

## The car's looks

Looks touch nothing the drive reads, so there can be as many as anyone cares to draw.

- **Paint.** The car's colours are a drawing wrapped round its body. A new colour is not laid over that: wherever the drawing is the car's red, the red is taken out, how light or dark the painter made it is kept, and the new colour is put in. The ink, glass, lamps and shine stay as drawn. Twelve colours; a colour is one line in `src/garage/goods.ts`.
- **Wheels.** A real tyre with a flat drawing of a rim on it. The dark gaps between the spokes are found and cut out, and a brake disc turns behind them, so one flat drawing has depth. The metal is a second choice, laid over the drawn silver: six rims times six metals is 36 wheels from one sheet.
- **Height.** The body moves, the wheels stay on the ground. Free.

That is already 12 × 37 × 4, or 1,776 cars that look different.

### Where this can go

In the order worth doing it: what gives the most difference for the least drawing comes first.

| Step | What it gives | What the owner draws | What it needs |
|---|---|---|---|
| 1. Two colours | Roof, bonnet, lower body or stripes in a second paint | Nothing | The shader already knows where on the body it is: each is a rule about place |
| 2. Livery | Flowers, waves, a hare, a delivery house's crest on doors and bonnet; colours chosen by the player | [Sheet 5](#5-the-livery-sheet-later) | Laying a flat drawing on the body from the side and from above |
| 3. Bolt-ons | Roof rack, bumper lips, wings, lamps, mudguards, a paper lantern on the tail | [Sheet 6](#6-the-bolt-ons-sheet-later) | Fixed places on the body, like the hooks on the wall; simple shapes made in code from the drawings |
| 4. The road's marks | Mud from the ford, dust, straw caught in the grille, until it is washed | Nothing | A third layer in the same shader |
| 5. Wide body | Flared arches and wider wheels | A new model sheet, as in [docs/car.md](car.md) | A second body: the dear one, so last |

One rule is worth keeping from the start: **what the other world adds should show on the car.** A roof rack made by the town's carpenter, lamps with paper shades, a dyed cloth over the load. Any garage game can sell a wing; only this one can sell that.

## The room

One still picture, 4 to 3, and an eye that never moves. On an upright phone the page is a window that slides over the picture, as over a large print, so the desk, the rack and the wheel being worked on each fill the page without another picture having to be drawn.

- `src/garage/place.ts` holds every position. The grey guide, the stand-in, the car, the parts on the rack and the decorations are all placed from it, so a picture painted over the guide needs no fitting.
- **The roller door** is lifted out of the painting itself and slides up behind the painted wall, so whatever door the owner paints is the door that opens.
- **What is outside** is the real pass, drawn once from where the eye would be. The hill seen through the door is the hill the car comes out on.
- Driving through uses the painted house's door code. For that, `src/labs/house/rooms.ts` now exports its `between` and `holdToDoor`, `paintedScene.ts` exports `byDay` and gained `look` (the sliding window) and `backdrop`, and `pictures.ts` exports `clearPaper`. The farmhouse's own door was run again afterwards and still works.
- **Six places** take decorations: over the desk, two on the shelf, two hooks, one floor corner. Nine things to put there: three keepsakes and six to buy.

Money, parts, looks, keepsakes, what hangs where, the job taken and money earned but not yet brought home are kept in the browser, under one name (`src/garage/save.ts`). They are kept on that phone only.

## What was checked, and how

**Seen**, in pictures taken by a machine: every step of the loop on an upright page (390 × 844), and the same with real touch events on an emulated phone (tapping, turning the car, sliding the wall, holding GAS, holding the nuts), with the room after a reload. A small phone (360 × 640) and a phone on its side were seen in the garage only, not on the road, and before the handling switch was added to the rack.

**Seen, with made-up drawings:** the guide used as the room, and the stand-in sheets spoiled a little on purpose (off-white paper, moved, shrunk, saved as a poor JPEG), served as if the owner had drawn them. All were cut up and placed correctly. A real drawing has not been through it.

**Only measured:** the parts tables. The load: drivers written in code who kept to the road arrived with 100%, at 10 m/s and at 16, for the same pay; driving into the ford at 15 m/s left 63%. Clean slides: such a driver, made to slide in the bends, was counted one clean slide in four runs of five with easy handling and one in its one run with drift, with nothing broken. No run earned more than one, so the road may be too short for the four that are allowed.

**Nobody has tried:** any of it in the hands, on a real phone. So nobody knows whether the slides feel fair, whether the parts can be felt or only measured, whether holding the nuts is a pleasure or a chore the fifth time, whether the prices are right, or how many frames a second a phone gives.

## Known limits

- The first drive out takes a few seconds (about seven on the machine that made the pictures): the whole town is built then, and only once.
- The road is short, and the same one three times with another hour and a stream.
- The part bolted on is not drawn on the car: the wheel does not come off, the turbo cannot be seen.
- No sound at all. A ratchet, a roller door and a bell would do more than any picture.
- The car in the garage is lit by one plain light, whatever the painting's light does. That may need tuning once the painting is there.
- "Go home" on the road asks nothing first. The job is kept, but the run is lost.

## The pictures

| File, in `public/art/garage/` | What | Prompt |
|---|---|---|
| `room.jpg` | The garage, painted over the guide | [1](#1-the-garage-first) |
| `wheels.jpg` | Six rims | [2](#2-the-wheels) |
| `decor.jpg` | Nine decorations | [3](#3-the-decorations) |
| `parts.jpg` | Six performance parts | [4](#4-the-parts) |

`.png` and `.webp` work too. Save a picture there under that name and load the page again. Each works without the others. If something on a sheet is not found, the stand-in is used for that one thing.

## The prompts

### 1. The garage (first)

Attach `art/reference/garage/guide.jpg` as Image 1 and the land style picture as Image 2. Landscape, 4:3, at 2K.

```text
Paint ONE background picture for an anime-style game: the inside of a small car garage in present-day Japan, at night. Landscape, 4:3. You are painting OVER a grey guide. The game puts a real 3D car, a moving door and other things exactly where the guide says, so keeping to the guide matters more than a beautiful composition.

Image 1 (attached) is the GUIDE: a plain grey model of the room. Keep EXACTLY the same camera, the same perspective and the same framing. Every wall, post, beam, shelf, table and object stays in the same place, at the same size and with the same outline. Paint it; do not redesign it.
Image 2 (attached) is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours. Do NOT draw anything from it.

THE ROOM
One man's own workshop: old, cheap and well looked after. A steel frame, corrugated metal walls, a concrete floor. It is late and quiet, two tube lights are on, and he will be up for hours yet.

IT MUST HAVE
- The metal ROLLER DOOR in the middle of the far wall, SHUT, exactly as large as in the guide: plain grey horizontal slats, a little worn, with its box above it and its two steel posts at its sides.
- The big round steel TURNTABLE in the floor, seen as the same flat oval as in the guide: worn grey metal with plain rings round its middle, the same all the way round.
- A bare concrete floor with a few old oil stains and joints.
- On the left of the door: the wooden desk with an old, bulky, cream-coloured computer from the 1990s, its dark screen facing the viewer and switched off; a keyboard, a small green desk lamp that is lit, a mug and a round red stool.
- On the right of the door: the open shelf rack with its two shelves and its top board, all three completely EMPTY.
- Two small empty hooks on the left wall, and two small nails high on the far wall above the desk, with bare wall round them.
- The red tool drawers and the blue oil drum on the left, the workbench with paint tins and the board of hand tools on the right, and the small window with a dark blue night and a few lit windows far away.
- Corrugated walls, cream above and faded green below, with a little rust. Grey-blue steel posts and beams.
- Cool white light from the two tubes and a warm pool of light round the desk lamp.

IT MUST NOT HAVE
- A car, any part of a car, a motorbike or a bicycle.
- Anything standing on the turntable or on the floor in front of it, or between it and the door.
- Anything on the shelves, on the hooks, on the nails or on the empty wall above the desk.
- A strong shadow across the floor, the turntable or the door.
- People or animals.
- Writing, numbers, signs, posters, calendars, flags, logos or symbols anywhere, and nothing on the computer's screen.
- An open door, or any light coming under it.
- A moved, wider, higher or tilted view.

RULES
- Even, readable light: nothing is lost in black.
- No blur, no haze, no lens effects, no darkened corners, no border, no text.
- The picture fills the whole image to its edges.

Return one finished image.
```

### 2. The wheels

Attach the car's model sheet as Image 1. Landscape, 3:2.

```text
Draw a sheet of SIX car wheel rims for a game. Each will be cut out and laid flat on a round 3D tyre, so a perfect circle seen exactly straight on matters more than a beautiful composition.

Image 1 (attached) is ONLY a style reference, for its clean dark ink line and its flat colours with one or two soft tones. Do NOT draw the car.

THE SIX RIMS
All are bright plain SILVER metal, all exactly the same size, each an invented design of its own. In this order:
1. TOP LEFT: five broad flat blades.
2. TOP MIDDLE: a fine woven mesh of thin crossing spokes inside a wide polished rim.
3. TOP RIGHT: six straight, plain spokes.
4. BOTTOM LEFT: a plain steel wheel: a pressed disc with a ring of twelve round holes.
5. BOTTOM MIDDLE: a nearly closed flat disc with a ring of narrow slots near its edge.
6. BOTTOM RIGHT: eight pairs of slim spokes, each pair split like a fork.

EACH RIM MUST HAVE
- A perfectly round outer edge with one clean, unbroken dark ink outline.
- A small plain round cap in the middle and wheel nuts round it.
- Every gap between the spokes filled with plain, flat, near-black (#17161A), with nothing seen in it. The game cuts these gaps out.
- Light silver on the metal, with one soft grey tone for its shaded sides.

THEY MUST NOT HAVE
- A tyre, rubber, a brake, a car, an axle or a shadow under them.
- Any colour other than silver and grey: the game paints them.
- Dark grey or black on the metal itself: only the gaps are dark.
- Perspective, a tilt or an oval shape.
- Letters, numbers, a badge, a logo or a symbol, on the cap or anywhere else. No copy of any real maker's wheel.

LAYOUT
One image, 2400 x 1600, a grid of three across and two down, one rim in the middle of each square. Each rim fills about four fifths of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No strong shine and no reflections of a place.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 3. The decorations

Attach the land style picture. Square.

```text
Draw a sheet of NINE small objects for a game. Each will be cut out and hung on a wall or stood on a shelf in a painted garage, so nine clean, closed outlines matter more than a beautiful composition.

The attached picture is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours. Do NOT draw anything from it.

THE NINE OBJECTS, in this order
TOP ROW, three things that hang from a hook. Each hangs from one short cord at its top middle:
1. A pair of old woven straw sandals tied together, with faded red straps.
2. A round paper lantern with dark wooden rings at its top and bottom, softly lit from inside, with one plain red spot on it.
3. A small glass wind-bell, pale blue-green, with a narrow strip of blank paper hanging under it.
MIDDLE ROW, three things that stand on a shelf. Each has a flat foot:
4. A dark green tea bowl that was broken and has been mended with thin lines of gold.
5. A small old table radio, orange-brown with a cream front, a round loudspeaker, a blank dial and two knobs.
6. A white clay fox sitting up, with its eyes closed and a small red cloth round its neck.
BOTTOM ROW:
7. A poster, an upright rectangle seen exactly straight on: a mountain road winding up to a pass at dawn, under a red sun. A thin cream border and NO words.
8. A small old pine tree trained in a blue pot.
9. A standing electric fan from long ago, pale green, with a round wire guard and a round foot.

EACH OBJECT MUST HAVE
- One clean, unbroken dark ink outline round the whole of it, with everything joined together in one piece.
- A view from straight in front, at its own height.

THEY MUST NOT HAVE
- Pure white anywhere on them: use cream or ivory. White is the background and will be cut away.
- White background showing through a hole in the object: keep loops of cord closed up, and fill the fan's guard with a pale grey-green.
- A shadow under or behind them, a wall, a shelf, a hook or a table.
- Writing, letters, numbers, a crest, a logo or a real maker's design.

LAYOUT
One square image, 2048 x 2048, a grid of three across and three down, one object in the middle of each square. Each fills about three quarters of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No black shadows, no shine spots.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 4. The parts

Attach the decorations sheet, once it is drawn, so that both look drawn by one hand; until then the land style picture. Landscape, 3:2.

```text
Draw a sheet of SIX car parts for a game. Each will be cut out and stood on a shelf in a painted garage, so six clean, closed outlines matter more than a beautiful composition.

The attached picture is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones. Do NOT draw anything from it.

THE SIX PARTS, in this order
1. TOP LEFT: one tyre with DEEP, chunky tread, standing up, seen straight from its side, with one short YELLOW chalk mark on its wall.
2. TOP MIDDLE: one tyre exactly the same size but nearly SMOOTH, seen the same way, with one short WHITE chalk mark on its wall.
3. TOP RIGHT: a car's differential: a round, bolted, grey cast-iron casing with a short stub shaft at each side.
4. BOTTOM LEFT: a pair of LONG, slim, BLUE coil springs on their dampers, standing up side by side.
5. BOTTOM MIDDLE: a pair of SHORT, thick, RED coil springs on their dampers, standing up side by side, clearly shorter than the blue pair.
6. BOTTOM RIGHT: a turbocharger: a silver snail-shaped housing with a small fan in its round mouth, joined to a rust-brown iron housing.

EACH PART MUST HAVE
- One clean, unbroken dark ink outline round the whole of it. The two springs of a pair are joined by a small plain grey plate under their feet.
- A flat foot to stand on, and a view from straight in front.
- A shape that can be told from the others when it is as small as a thumbnail.

THEY MUST NOT HAVE
- Pure white anywhere on them. White is the background and will be cut away. The middle of each tyre is filled with plain near-black.
- Pipes, wires or bolts lying loose beside them.
- A shadow under them, a shelf, a box, a car or a hand.
- Writing, letters, numbers, a logo or a real maker's design.

LAYOUT
One image, 2400 x 1600, a grid of three across and two down, one part in the middle of each square. Each fills about three quarters of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No black shadows, no shine spots.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 5. The livery sheet (later)

**Nothing in the game reads this yet.** It is here so the owner can see where the car is going, and say whether these are the right six. Square.

```text
Draw a sheet of SIX flat emblems for the doors and the bonnet of a car in a game. Each will be cut out, given two colours by the player and laid on the car's body, so clear, simple shapes matter more than detail.

THE SIX EMBLEMS, in this order
1. TOP LEFT: three long, curling waves, one behind another.
2. TOP MIDDLE: a running hare, stretched out at full speed, seen from the side.
3. TOP RIGHT: a branch of plum blossom with five open flowers.
4. BOTTOM LEFT: a crane in flight, its wings raised, seen from the side.
5. BOTTOM MIDDLE: a round paper lantern with three speed lines behind it.
6. BOTTOM RIGHT: a mountain with a road winding up it, inside a ring.

EACH EMBLEM MUST HAVE
- Only TWO flat tones: plain black for its main shape and plain mid-grey (#808080) for its second colour. The game replaces both.
- Bold shapes with smooth, closed edges, like a paper stencil or a dyed cloth.
- Everything that moves facing to the LEFT.

THEY MUST NOT HAVE
- Gradients, shading, texture, outlines in a third tone, or thin lines that would vanish when small.
- Writing, letters, numbers, a real family crest, a real company's mark or a real team's design.
- A car, a background shape or a frame, except the ring of number 6.

LAYOUT
One image, 2400 x 1600, a grid of three across and two down, one emblem in the middle of each square. Each fills about three quarters of its square. None touch, nothing is cut off.

RULES
- Completely flat. No perspective, no light, no shadow.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 6. The bolt-ons sheet (later)

**Nothing in the game reads this yet.** Attach the car's model sheet as Image 1. Landscape, 3:2.

```text
Draw a sheet of SIX things that bolt onto the car in Image 1, for a game. They will be the plans for simple 3D shapes, so a clear shape matters more than a beautiful composition.

Image 1 (attached) shows the car. Copy its drawing style, and make each thing the right size and curve for this car. Do NOT draw the car.

THE SIX THINGS, in this order. They were made by the carpenter, the smith and the dyer of an old Japanese mountain town for a car they had never seen the like of:
1. TOP LEFT: a low ROOF RACK of dark, bent wood tied with cord.
2. TOP MIDDLE: a pair of round FRONT LAMPS with small, dark iron hoods.
3. TOP RIGHT: a simple REAR WING: one thin curved wooden board on two iron feet.
4. BOTTOM LEFT: a low FRONT LIP of split bamboo bound with iron.
5. BOTTOM MIDDLE: a set of two MUDGUARDS of thick indigo-dyed cloth with a wooden bar along the top.
6. BOTTOM RIGHT: a small paper TAIL LANTERN on a short, curved iron arm.

EACH THING MUST HAVE
- One clean, unbroken dark ink outline, and flat colours with one soft shadow tone.
- A view from its front and a little above, so that its depth can be seen.
- Plain, solid shapes that could really be made, with the feet or bolts that hold it on.

THEY MUST NOT HAVE
- Pure white anywhere on them. White is the background and will be cut away.
- The car, any part of the car, a hand, a tool or a shadow.
- Writing, letters, numbers, a crest or a logo.

LAYOUT
One image, 2400 x 1600, a grid of three across and two down, one thing in the middle of each square. Each fills about three quarters of its square. None touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No shine spots.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### Why the prompts say what they say

- **The guide is attached because the camera cannot be found again afterwards.** The farmhouse's inside had to be fitted to the car by four measured numbers. Painted over a guide, the room fits by itself. If a painting comes back with the door or the turntable moved, ask again; do not try to correct it.
- **The shelves, hooks and wall are bare** because the game fills them. Anything painted there would show behind what the player hangs.
- **The door is painted shut** because the game takes the door out of the painting to roll it up.
- **The turntable is only rings** because it is painted once and the car turns on it. A mark on it would stay still while the car went round.
- **The rims' gaps are near-black and their metal is light** because darkness is how the gaps are found. A black rim would be cut away with them: black is made by the game's gunmetal, on a silver drawing.
- **The order matters.** The sheets are cut by place: whatever is top left becomes the first thing, and so on.
