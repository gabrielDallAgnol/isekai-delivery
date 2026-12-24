# The garage

24 December 2026. Home: a small garage in present-day Japan, where the car is kept, tuned and painted, and where the work comes in on an old computer. Its roller door is the crossing: driving out through it arrives under the red gate on the pass, and driving back up through the red gate comes home. The owner asked for "NFS customization style", with his mechanic "on current world Japan", missions that arrive "as a computer mission where he get money to be able to tune his car more", and "something similar" to the painted house "so it can decorate and everything".

The owner played the first slice the same day and changed its direction: parts should simply be better, with "some kind of ECU configuration where you can fine-tune it" afterwards, "with some presets, but also you can customize every part of the handling"; the garage should be seen wider; and there should be "the most customizations we can make": wheels, neons, spoilers, body kits, heights, with more cars to come. This page describes what stands now. Where [docs/concept.md](concept.md) says that every fitting has a cost, the owner's newer word is the rule.

Every picture in it is a stand-in made in code until the owner draws the real ones: [the prompts](#the-prompts) are at the end.

## Running it

- `npm run dev`, then `http://127.0.0.1:5174/?garage`. (`#garage` works too, for a host that drops the `?`.) The town page has no button to it yet, because another session is working in that file.
- `&purse` lets the money tag be tapped for ¥100,000, to try things without earning them. The build made for a phone has it on by itself; **it must come off before the game is given to players**.
- `&fresh` starts with a new save and forgets the old one. `&quality=low` is what a phone gets by itself.
- On a phone held upright: tap the computer, the rack, the car or a hook to go to it, or use the five buttons. Slide a thumb along the wall to look along the room, and over the car to turn it on its turntable. On the road it drives as the town does ([docs/town.md](town.md), "The drive").
- For a phone: `npm run build:portable -- dist-portable garage` makes a page that opens the garage by itself, or use the artifact the owner was given.
- From a command, with pictures of every step in `scratch/shots/garage_*.jpg`: the line is at the top of `scripts/runs/garage.js`. Every paper in the shop: `scripts/runs/garage_shop.js`. The night job with everything lit, and the ECU opened on the road: `scripts/runs/garage_night.js`. What parts and dials do, measured: `scripts/runs/garage_parts.js`. The guide picture: `npm run play -- "?garage" run=scripts/runs/garage_guide.js`.

## The loop

1. **The computer** has three jobs. Taking one ropes a crate to the car's roof.
2. **Drive out.** The turntable turns the car to face the door, the door rolls up, and the pass can be seen through it, at the hour the job asks for. The driver drives out.
3. **The road** goes down from the red gate to the ring in front of the town's gate, about 220 metres. Stop in the ring to hand the load over.
4. **Back** up through the red gate, which now has the garage in it, or straight home with a button.
5. **Paid at home.** The first load of each job that comes at least 60% whole also brings a keepsake to hang up.

"Drive out" with no job taken is just the road: for trying a part or a setup.

| Job | What the road asks | Pays, if whole | Each clean slide | Keepsake |
|---|---|---|---|---|
| Steep: roof tiles | Downhill, by day | ¥14,000 | ¥1,000 | Straw sandals |
| Night: lamp oil | Only the car's own lights | ¥16,000 | ¥1,200 | The watchman's lantern |
| Ford: tofu in water | A stream over the road above the gate, at dusk | ¥18,000 | ¥1,000 | A mended tea bowl |

### Pay

Pay is the job's price times how whole the load is, plus the clean slides, up to four. **Time is not looked at anywhere.** The load is hurt by hitting things, by speed off the road, and by going into the ford faster than 7 m/s. The road's own bumps and sliding do not hurt it. A slide is clean when the tail is out by more than 15 degrees for 0.8 seconds at a fair pace, is gathered up again on the road without touching anything, and is on a stretch that has not been slid on before, so turning in circles pays once.

## Upgrades: better, plainly

Eight kinds, three stages each, from ¥3,000 to ¥52,000; the best of everything comes to ¥289,000. Any stage can be bought at once. A part is still bolted on by hand: hold until a nut bites, let go, hold for the next.

| Kind | Stages | What it gives |
|---|---|---|
| Tyres | Fresh road, soft-shouldered, pass-day | Grip at both ends, and a handbrake to match, so the best tyres still slide |
| Engine | Intake and pipe, hot cams, built | Pull, and top speed |
| Turbo | Small, middling, big | A shove that wakes after a moment |
| Brakes | Pads, discs, calipers | Stops shorter |
| Suspension | Dampers, matched springs, coilovers | Flatter, and kinder to the load |
| Differential | Tightened, plate, two-way | A deeper, steadier slide |
| Steering | Bushes, quick rack, rally rack | Answers sooner, turns further |
| Weight | Back seat out, stripped, light panels | A little of everything |

Measured on flat, open ground with the same hands on the same pedals:

| | 10 to 18 m/s | Stops from 15 m/s | Nose comes round in 0.6 s | Slide with half the steering | Radius of a full slide | A knock reaching the load |
|---|---|---|---|---|---|---|
| **Easy handling**, as it came | 3.2 s | 13.1 m | 16° | 16° | 14.6 m | 100% |
| Everything at stage 1 | 2.1 s | 12.2 m | 18° | 19° | 12.5 m | 88% |
| Everything at stage 2 | 1.4 s | 11.2 m | 20° | 20° | 10.2 m | 75% |
| Everything at stage 3 | 1.0 s | 10.3 m | 22° | 20° | 7.7 m | 62% |
| **Drift handling**, as it came | 1.7 s | 13.2 m | 18° | 22° | 8.2 m | 100% |
| Everything at stage 3 | 1.0 s | 10.3 m | 24° | 25° | 3.6 m | 62% |

- In drift handling, full steering in the best car winds the slide up very tight and slow (3.6 m). Less steering, or the ECU's "On rails" (11.2 m), opens it out.
- A clumsy driver written in code (`novice.js`) reached the foot of the pass in the best car at every pace, sooner than in the plain one in all four runs, and hit more things in three of them.
- The first set of brakes did nothing at all when measured, because the tyres let go first. Brakes now bring a little grip as well.

## The ECU: how she feels

**The parts say the most the car can do; the ECU says how much of it is used, and in what manner.** It is free, and can be opened at home or on the road, where time stops while it is open. (`src/garage/tuning.ts`.)

- **Seven presets:** Workshop, On rails, Sideways, Long slide, Carrying eggs, Hairpins, Wet night.
- **Thirteen dials:** power, top speed, turbo, foot off the gas; front grip, rear grip, springs; how far it turns, how fast it answers; the angle of a slide, the handbrake; the brakes, and which end brakes.
- **Three setups of the player's own,** kept with the car.
- **Easy or drift handling** ([docs/town.md](town.md), "Two handlings"), the same choice as the town's.
- **Six bars** (go, grip, turn, slide, stop, load) move with the dials. They are a rough guide worked out from the numbers, not a measurement.

A dial that would make the car better for nothing (power, top speed, grip, handbrake, brakes) only goes down from where the parts put it. A dial that is a matter of taste goes both ways. So money buys the car, and the ECU makes it one's own.

What the presets do to the best car, in easy handling:

| Preset | Slide with half the steering | Radius of a full slide | 10 to 18 m/s | A knock reaching the load |
|---|---|---|---|---|
| Workshop | 20° | 7.7 m | 1.0 s | 62% |
| On rails | 16° | 21.1 m | 1.0 s | 76% |
| Sideways | 25° | 3.5 m | 1.2 s | 62% |
| Long slide | 29° | 3.0 m | 1.1 s | 50% |
| Carrying eggs | 20° | 6.7 m | 1.1 s | 37% |
| Hairpins | 22° | 4.7 m | 1.0 s | 94% |
| Wet night | 17° | 13.3 m | 1.9 s | 50% |

### The one change to `src/car/labDrive.ts`

Marked `PARTS` wherever it is. An exported `Tune` (twelve numbers) and `STOCK` (all 1), and a property on the drive, `tune`, which starts as `STOCK`. Each number multiplies one of the drive's own numbers where it is used:

| `tune.` | Multiplies |
|---|---|
| `front`, `rear` | `GRIP_FRONT`, `GRIP_REAR` |
| `push`, `top` | `ENGINE`, and the top speed |
| `coast` | how the engine holds the car back with no pedal down |
| `settles` | `SETTLES` |
| `hold` | the angle a held slide settles to (`settle`) |
| `turnIn`, `quick` | the steering by hand (`byHand`), and how fast the wheels follow it |
| `brakes`, `balance` | `BRAKES`, and the front wheels' share of them (never above 0.95) |
| `handbrake` | `HANDBRAKE` |

Nothing else in that file was touched. With `STOCK` the car drives as it does on `main`: `scripts/runs/drift.js` (with `&handling=drift`) and `scripts/runs/novice.js` (easy handling) were run on both and printed the same, to the last figure. The turbo is not in the drive: `src/garage/turbo.ts` changes `tune.push` as it wakes.

## The car's looks

Looks touch nothing the drive reads, so there can be as many as anyone cares to make. Anything can be tried on for nothing; one button buys all that is being tried, and another takes it off again.

| Tab | What is there |
|---|---|
| Body | Five kits (Street, Pass, Broad, Trail, Smith's), bought whole or mixed: front, skirts, rear, arches; and five bonnets |
| Paint | 24 colours; gloss, satin, matt, metal flake, pearl; nine patterns in a second colour |
| Wheels | 16 rims, nine metals, three sizes, four tyre walls |
| Extras | Eight wings (one is none at all), seven roofs, six exhausts, four ways with the lamps |
| Glow | Nine under-glows, steady, breathing, running round or flickering |
| Stance | Front and rear height from 7 cm down to 12 cm up, wheels out, wheels leaning in; five ready-made. Free |

The bodies alone can be mixed in more than seven million ways, though nobody will look at them all: a few dozen have been seen.

**What makes it this game's own** is what comes from the other world: the Smith's iron plates and brass rivets, the carpenter's plank for a wing and his roof rack, a wing that is the red gate, paper lanterns, bamboo exhausts. Today they are bought like the rest. They would be worth more as things that people in the town make for the player.

How it is made:

- **Shapes** (`src/car/kit.ts`) are built in code to fit the car, not modelled by hand. `src/car/measure.ts` reads the body: where its nose, sills, arches, roof and tail are.
- **Paint.** The car's colours are a drawing wrapped round its body. Wherever that is the car's red, the red is taken out, how light or dark the painter made it is kept, and the new colour is put in. Everything bolted on is sprayed with the same two colours.
- **Wheels.** A real tyre with a flat drawing of a rim on it. The dark gaps between the spokes are cut out, and a brake disc stands behind them.
- **The shop's pictures** are photographs of the real car, taken as the shop is opened (`src/garage/studio.ts`), so they never need drawing and are right for any car.

### Adding to it

| To add | Do this |
|---|---|
| A paint, a metal, an under-glow | One line in `src/car/wardrobe.ts` |
| A wing, a bumper, a roof piece | One line there, and a few in `kit.ts` that say its shape |
| A rim | One line there, and a cell on a sheet of wheels |
| A dial or a preset | One entry in `src/garage/tuning.ts` |
| A car | A line in `src/car/cars.ts`, its model, and a way to choose it. Bumpers, skirts, arches and glow are measured to fit. The save already keeps parts, setups and looks for each car, and paints and wheels once for all |

**The second car has not been tried.** Two things are still written for this one: the red that the paint replaces, and where the tail lamps are. A new car's drawing should use the same red, or bring its own two numbers. The page for choosing a car is not built, because there is nothing to choose yet.

### Next

1. **Liveries:** emblems on doors and bonnet, coloured by the player ([sheet 6](#6-the-livery-sheet-later)).
2. **The road's marks:** mud from the ford, dust, straw in the grille, until it is washed.
3. **Kits earned, not bought:** the smith's and the carpenter's work as thanks for deliveries.
4. **A second car,** which will show what in the list above was wrong.

## The room

One still picture, 4 to 3, and an eye that never moves. It is seen through a wide lens (68 degrees, where the first was 50) and the room is 10.6 metres across, where it was 7.4. An upright phone shows the middle third of it at once, and a thumb slides to the rest: a raised corner of mats and paper doors on the left, the workbench on the right. On an upright phone the page is a window that slides over the picture, as over a large print, so the desk, the rack and the wheel being worked on each fill the page without another picture having to be drawn.

- `src/garage/place.ts` holds every position. The grey guide, the stand-in, the car, the parts on the rack and the decorations are all placed from it, so a picture painted over the guide needs no fitting.
- **The roller door** is lifted out of the painting itself and slides up behind the painted wall, so whatever door the owner paints is the door that opens.
- **What is outside** is the real pass, drawn once from where the eye would be. The hill seen through the door is the hill the car comes out on.
- Driving through uses the painted house's door code. For that, `src/labs/house/rooms.ts` now exports its `between` and `holdToDoor`, `paintedScene.ts` exports `byDay` and gained `look` (the sliding window) and `backdrop`, and `pictures.ts` exports `clearPaper`. The farmhouse's own door was run again afterwards and still works.
- **Six places** take decorations: over the desk, two on the shelf, two hooks, one floor corner. Nine things to put there: three keepsakes and six to buy.

Money, parts, setups, looks, keepsakes, what hangs where, the job taken and money earned but not yet brought home are kept in the browser, under one name (`src/garage/save.ts`). They are kept on that phone only. A save from the first slice is read and turned into the new one.

## What was checked, and how

**Seen**, in pictures taken by a machine: every step of the loop on an upright page (390 × 844); every tab of the shop; the night job with neon and the ECU opened on the road; the garage and the shop on a wide page. With touches on an emulated phone: dragging a dial, keeping a setup, trying on and buying a kit, raising the car, all still there after a reload. Every kit, wing, roof, bonnet, arch and rim, one at a time, in a plain studio; only some of them in the garage, and few on the road.

**Only measured:** the tables above. That an old save becomes a new one. That pay does not depend on speed, and that a clean slide is counted (both on 24 December's first version, whose rules are unchanged).

**Nobody has tried:** the upgrades, the ECU or the new shop in the hands, on a real phone. So nobody knows whether the best car is a joy or too much for this short road, whether a preset can be felt, whether the prices are right, or how many frames a second a phone gives. A real drawing has not been through the new sheets.

## Known limits

- The first drive out takes a few seconds (about seven on the machine that made the pictures): the whole town is built then, and only once.
- The road is short, and the same one three times with another hour and a stream.
- A performance part cannot be seen on the car: the wheel does not come off, the turbo is under the bonnet.
- The cut edges of the body show where the car's own wing comes off and where a bumper meets it, close up. The model was not made to be taken apart.
- The best of everything takes about eighteen deliveries, on one short road. The looks are on top of that.
- No sound at all. A ratchet, a roller door and a bell would do more than any picture.
- The car in the garage is lit by one plain light, whatever the painting's light does. That may need tuning once the painting is there.
- "Go home" on the road asks nothing first. The job is kept, but the run is lost.

## The pictures

| File, in `public/art/garage/` | What | Prompt |
|---|---|---|
| `room.jpg` | The garage, painted over the guide | [1](#1-the-garage-first) |
| `wheels.jpg` | The first six rims | [2](#2-the-wheels) |
| `wheels_2.jpg` | Nine more rims | [3](#3-more-wheels) |
| `parts.jpg` | Eight performance parts | [4](#4-the-parts) |
| `decor.jpg` | Nine decorations | [5](#5-the-decorations) |

`.png` and `.webp` work too. Save a picture there under that name and load the page again. Each works without the others. If something on a sheet is not found, the stand-in is used for that one thing.

## The prompts

### 1. The garage (first)

Attach `art/reference/garage/guide.jpg` as Image 1 and the land style picture as Image 2. Landscape, 4:3, at 2K.

```text
Paint ONE background picture for an anime-style game: the inside of a small car garage in present-day Japan, at night. Landscape, 4:3. You are painting OVER a grey guide. The game puts a real 3D car, a moving door and other things exactly where the guide says, so keeping to the guide matters more than a beautiful composition.

Image 1 (attached) is the GUIDE: a plain grey model of the room. Keep EXACTLY the same camera, the same perspective and the same framing. Every wall, post, beam, shelf, table and object stays in the same place, at the same size and with the same outline. Paint it; do not redesign it.
Image 2 (attached) is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours. Do NOT draw anything from it.

THE ROOM
One mechanic's workshop and home under one roof: old, cheap and well looked after. A timber frame with posts, beams and roof trusses, older than the corrugated metal sheets nailed to it, and a concrete floor. It is late and quiet, four hanging lamps are lit, and there are hours of work still to do.

IT MUST HAVE
- The metal ROLLER DOOR in the middle of the far wall, SHUT, exactly as large as in the guide: grey horizontal slats, a little worn, with one large, faded red sun and a simple mountain painted on it by hand; its long box above it and its two steel rails at its sides.
- The big round steel TURNTABLE in the floor, seen as the same flat oval as in the guide: worn grey metal with plain rings round its middle, the same all the way round, and a worn yellow line painted on the floor round it.
- A smooth concrete floor with old oil stains, joints and faint tyre marks, softly shining under the lamps.
- FOUR HANGING LAMPS with dark green enamel shades, all lit, warm.
- Left of the door: the wooden desk with an old, bulky, cream-coloured computer from the 1990s, its dark screen facing the viewer and switched off; a keyboard, a small red desk lamp that is lit, a mug, a few folders and a round red stool. A short indigo cloth with one plain white ring hangs high in the corner beside it.
- Right of the door: the open shelf rack with its two shelves and its top board, all three completely EMPTY.
- On the left: a raised wooden floor with two straw mats, a red cushion and a low round table with an iron kettle; behind it three sliding PAPER DOORS glowing softly from the room behind them; on the stone step in front, one pair of sandals. Past it a blue oil drum, and near the viewer the edge of a red tool chest.
- Two small empty wooden hooks on the left wall past the paper doors, and two small dark clips high on the far wall above the desk, with bare wall round them.
- On the right: the long workbench with a vice, paint tins and boxes under it; the board of hand tools with a strip lamp over it; four old tyres on a rail; and the window with a dark blue night, a moon and a few lit houses far away.
- Corrugated walls, warm cream above and faded green below, with a little rust. Brown timber. Planks and a wrapped bundle kept up in the beams.

IT MUST NOT HAVE
- A car, any part of a car except the old tyres on their rail, a motorbike or a bicycle.
- Anything standing on the turntable or on the floor in front of it, or between it and the door.
- Anything on the shelves, on the hooks, on the clips or on the empty wall above the desk.
- A strong shadow across the floor, the turntable or the door.
- People or animals.
- Writing, numbers, signs, posters, calendars or logos anywhere, and nothing on the computer's screen.
- An open door, or any light coming under it.
- A moved, wider, higher or tilted view.

RULES
- Warm lamplight, brightest over the turntable, and readable everywhere: the roof may be dim, but nothing is lost in black.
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

### 3. More wheels

Attach the first sheet of wheels, once it is drawn, so that both look drawn by one hand; until then the car's model sheet. Square.

```text
Draw a sheet of NINE car wheel rims for a game. Each will be cut out and laid flat on a round 3D tyre, so a perfect circle seen exactly straight on matters more than a beautiful composition.

The attached picture is ONLY a style reference, for its clean dark ink line and its flat colours with one or two soft tones. Do NOT copy any wheel from it and do NOT draw a car.

THE NINE RIMS
All are bright plain SILVER metal, all exactly the same size, each an invented design of its own. In this order:
1. TOP LEFT: straight bars crossing at right angles, like the wooden lattice of an old Japanese window.
2. TOP MIDDLE: one smooth, slightly domed full disc like a full moon, with only a thin dark ring near its edge.
3. TOP RIGHT: nine curved blades, all sweeping the same way, like a whirlwind.
4. MIDDLE LEFT: sixteen narrow round-ended petals round the middle, like a chrysanthemum.
5. CENTRE: a wooden cart's wheel made in metal: twelve plain straight spokes and a thick inner ring.
6. MIDDLE RIGHT: ten very thin, straight spokes, like needles.
7. BOTTOM LEFT: a sharp six-pointed star whose points reach the edge.
8. BOTTOM MIDDLE: four broad spokes, each shaped like a small shrine gate: two posts and two beams.
9. BOTTOM RIGHT: rows of overlapping half circles, like fish scales, with small gaps between them.

EACH RIM MUST HAVE
- A perfectly round outer edge with one clean, unbroken dark ink outline.
- A small plain round cap in the middle and wheel nuts round it.
- Every gap filled with plain, flat, near-black (#17161A), with nothing seen in it. The game cuts these gaps out.
- Light silver on the metal, with one soft grey tone for its shaded sides.

THEY MUST NOT HAVE
- A tyre, rubber, a brake, a car, an axle or a shadow under them.
- Any colour other than silver and grey: the game paints them.
- Dark grey or black on the metal itself: only the gaps are dark.
- Perspective, a tilt or an oval shape.
- Letters, numbers, a badge, a crest, a logo or a symbol, on the cap or anywhere else. No copy of any real maker's wheel.

LAYOUT
One square image, 2400 x 2400, a grid of three across and three down, one rim in the middle of each square. Each rim fills about four fifths of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No strong shine and no reflections of a place.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 4. The parts

Attach the decorations sheet, once it is drawn, so that both look drawn by one hand; until then the land style picture. Landscape, 2:1 (or 16:9, if 2:1 is not offered).

```text
Draw a sheet of EIGHT car parts for a game. Each will be cut out and stood on a shelf in a painted garage, so eight clean, closed outlines matter more than a beautiful composition.

The attached picture is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones. Do NOT draw anything from it.

THE EIGHT PARTS, in this order
TOP ROW, from the left:
1. One TYRE standing up, seen straight from its side, with short tread blocks round its edge and one short yellow chalk mark on its wall.
2. A small four-cylinder car ENGINE: a grey block, a red cover on top, four rust-brown pipes curving down at its right side, a belt and two pulleys in front.
3. A TURBOCHARGER: a silver snail-shaped housing with a small fan in its round mouth, joined to a rust-brown iron housing.
4. A BRAKE: a flat steel disc with small holes drilled in it, with a mustard-yellow caliper gripping its right edge.
BOTTOM ROW, from the left:
5. A pair of thick RED COIL SPRINGS on their dampers, standing up side by side.
6. A car's DIFFERENTIAL: a round, bolted, grey cast-iron casing with a short stub shaft at each side.
7. A STEERING WHEEL with three spokes and a red middle, standing on a long steel steering rack with a black rubber boot at each end.
8. A thin racing SEAT SHELL: red outside, dark cloth inside, with two slots for a belt.

EACH PART MUST HAVE
- One clean, unbroken dark ink outline round the whole of it. The two springs are joined by a small plain grey plate under their feet.
- A flat foot to stand on, and a view from straight in front.
- A shape that can be told from the others when it is as small as a thumbnail.

THEY MUST NOT HAVE
- Pure white anywhere on them. White is the background and will be cut away. The middle of the tyre and of the steering wheel is filled with plain near-black.
- Pipes, wires or bolts lying loose beside them.
- A shadow under them, a shelf, a box, a car or a hand.
- Writing, letters, numbers, a logo or a real maker's design.

LAYOUT
One image, 2800 x 1400, a grid of four across and two down, one part in the middle of each square. Each fills about three quarters of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No black shadows, no shine spots.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 5. The decorations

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

### 6. The livery sheet (later)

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

### Why the prompts say what they say

- **The guide is attached because the camera cannot be found again afterwards.** The farmhouse's inside had to be fitted to the car by four measured numbers. Painted over a guide, the room fits by itself. If a painting comes back with the door or the turntable moved, ask again; do not try to correct it.
- **The shelves, hooks and wall are bare** because the game fills them. Anything painted there would show behind what the player hangs.
- **The door is painted shut** because the game takes the door out of the painting to roll it up.
- **The turntable is only rings** because it is painted once and the car turns on it. A mark on it would stay still while the car went round.
- **The rims' gaps are near-black and their metal is light** because darkness is how the gaps are found. A black rim would be cut away with them: black is made by the game's gunmetal, on a silver drawing.
- **The order matters.** The sheets are cut by place: whatever is top left becomes the first thing, and so on.
