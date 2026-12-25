# The animals and the traffic

25 December 2026. The owner said: "I want more life on it. Maybe add some animals that exist at the time." This is what an animal is in this game, the four sheets the owner has to draw, and what was left out. What they do, how they keep out of the car's way and what was measured is in [town.md](town.md#animals-and-traffic).

## What an animal is

A kind of figure, as a person is ([people.md](people.md)): a drawn figure on a card that turns to face the eye. Each kind is one sheet of twelve drawings: four poses seen from the front, the same four from behind, and the same four from the side. The side row is what makes a horse or a cart a long thing going past and not a post; the game shows it by itself whenever the figure goes across the view, and turns it about as in a mirror for a figure going the other way. All the animals and all the traffic together are one thing to draw and one more for their shadows (`src/town/animals.ts`, `src/town/animalKinds.ts`).

## Every animal in the valley today is a stand-in

**None of the four sheets has been drawn.** What is there is drawn in code (`src/town/animalStandIns.ts`): flat shapes in the town's own colours with an ink line. They were made so that the valley can be judged with animals in it and so that each prompt below can be checked against something. They are not the game's animals and are not meant to stay. The ox is mostly hidden by its driver from the side, the hens are a louder red-brown than the town, and the dog is small and plain.

| Sheet | What | Its four poses, left to right | Where the game uses it |
|---|---|---|---|
| `hen` | A small brown fowl | Standing, pecking, running, up in the air with wings out | Flocks of three to six in each farmyard and at the foot of a few walls behind the streets |
| `dog` | A village dog with prick ears and a curled tail | Sitting, running gathered, running stretched, barking | One or two at a door on the main street |
| `packhorse` | A pack horse led by a man, as one figure | Standing, walking (two steps), standing with the man turned to look back | On the roads, at a walk |
| `oxcart` | An ox drawing a two-wheeled cart, its driver walking beside it, as one figure | The same four | On the roads, at a walk |

## Drawing a sheet

**Where it goes.** `public/art/animals/<name>.png` (or `.jpg`, `.webp`): `public/art/animals/hen.png`. The folder is not there yet: make it with the first sheet. The game looks there when it starts and uses what it finds; a kind with no file keeps its stand-in. Nothing else has to be changed. The sheet is cut into its twelve figures by their own shapes, as the rider's sheet is (`src/town/cutFigures.ts`), so no figure may touch another.

**Not yet tried with a file.** The folder is listed by the same address as the people's (`/__art/animals`) and the sheet is loaded and cut by the same code as `public/art/people/rider.png`, which works. But no sheet has been put in `public/art/animals` to see it picked up: the night ran out before that check.

**Draw the hen first**: it is the smallest and the quickest to judge. Then the pack horse, the ox cart, the dog.

**The order is fixed.** Three rows of four: the top row from the front, the middle row from behind, the bottom row from the side facing RIGHT. The same four poses left to right in every row.

## The prompts

Each is whole and can be pasted as it stands. Attach the farmhouse cut-out (`public/art/house/cutout.jpg`) as Image 1 and the finished farmer sheet (`public/art/people/farmer.png`) as Image 2.

### 1. The hen

```text
Draw a POSE SHEET of ONE farmyard hen for an anime-style game: twelve small drawings of the same hen, in three rows of four. The game will cut the sheet into its twelve figures and show them one at a time, so the same hen at the same size, and clear white paper round every figure, matter more than a beautiful composition. Square, 1:1.

Image 1 (attached) is a farmhouse from the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.
Image 2 (attached) is a finished sheet of a person in the same game. Use exactly the same ink line and the same way of drawing, and keep the proportions true to it: a man on this sheet is built like that man.

THE SUBJECT
A hen of a mountain farm in feudal Japan: a small, stocky, bantam-like fowl, as the old Japanese breeds were. Warm red-brown feathers, darker on the wings, a short dark tail carried upright, a small red comb and wattles, a short yellow beak, bare yellow legs. No rooster's long tail.

THE TWELVE DRAWINGS
The TOP ROW shows it exactly from the FRONT, coming straight toward the viewer. The MIDDLE ROW shows exactly the same four poses exactly from BEHIND, going straight away from the viewer. The BOTTOM ROW shows exactly the same four poses exactly from the SIDE, facing the RIGHT edge of the picture.
In all three rows, from left to right:
1. Standing still, head up.
2. Pecking: body tipped forward, beak at the ground.
3. Running: neck stretched forward, one leg far forward and one far back, wings folded.
4. Up in the air in a flutter: both wings spread wide and raised, legs hanging, beak open, a little above the level of the other feet.

IT MUST HAVE
- The same hen in all twelve drawings: the same colours, build and size.
- Every figure whole, with nothing cut off.
- The feet of all four figures of a row on one level line, as if on one floor.
- The first figure the same size in all three rows.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that nothing pale is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on a figure: whatever is pale is cream or ivory.
- Motion lines, dust, feathers in the air, sound marks, speech bubbles or any other marks round a figure.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen level, from its own height.

LAYOUT
One square image. Three rows of four figures, evenly spaced, each figure straight under the same pose in the row above, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it, one line in the same chat. The most likely:

```text
Keep everything exactly the same, but make the bottom row an exact side view facing right, with the whole bird in profile.
```

### 2. The pack horse

```text
Draw a POSE SHEET of ONE pack horse led by a man for an anime-style game: twelve small drawings of the same man and horse, in three rows of four. The game will cut the sheet into its twelve figures and show them one at a time, so the same man and horse at the same size, and clear white paper round every figure, matter more than a beautiful composition. Square, 1:1.

Image 1 (attached) is a farmhouse from the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.
Image 2 (attached) is a finished sheet of a person in the same game. Use exactly the same ink line and the same way of drawing, and keep the proportions true to it: a man on this sheet is built like that man.

THE SUBJECT
A pack horse of a mountain road in feudal Japan, led by its driver. The horse is the small, stocky native Japanese kind: short legs, a thick neck, a big head, a dark upright mane and a long dark tail, a bay-brown coat. It wears a wooden pack saddle over an indigo cloth with two bales in straw matting roped high on each side, and straw horse-shoes tied on its hooves: no iron shoes, no riding saddle, no stirrups. The man walks at its head holding a short rope to its halter: a wide conical straw hat, a short grey-brown kimono, indigo leggings, straw sandals. Man and horse are one figure: they touch or overlap each other in every drawing.

THE TWELVE DRAWINGS
The TOP ROW shows it exactly from the FRONT, coming straight toward the viewer. The MIDDLE ROW shows exactly the same four poses exactly from BEHIND, going straight away from the viewer. The BOTTOM ROW shows exactly the same four poses exactly from the SIDE, facing the RIGHT edge of the picture.
In all three rows, from left to right:
1. Standing still: the horse square on its four feet, the man beside its head.
2. Walking: the man's left foot forward; the horse's near fore leg forward.
3. Walking: the man's right foot forward; the horse's near fore leg back.
4. Standing still, the man turned to look back over his shoulder along the road, the horse's head up and ears pricked.

IT MUST HAVE
- The same man and horse in all twelve drawings: the same colours, build and size.
- Every figure whole, with nothing cut off.
- The feet of all four figures of a row on one level line, as if on one floor.
- The first figure the same size in all three rows.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that nothing pale is open to the white paper.
- Soft, even light from the upper left.
- The man and the horse joined in every drawing by the rope and by standing close, so that they are one shape.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on a figure: whatever is pale is cream or ivory.
- Motion lines, dust, feathers in the air, sound marks, speech bubbles or any other marks round a figure.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen level, from its own height.
- A rider: nobody sits on the horse.

LAYOUT
One square image. Three rows of four figures, evenly spaced, each figure straight under the same pose in the row above, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it, one line in the same chat. The most likely:

```text
Keep everything exactly the same, but make the horse smaller and stockier, with shorter legs and a bigger head, and draw the man and the horse touching in every drawing.
```

### 3. The ox cart

```text
Draw a POSE SHEET of ONE ox cart with its driver for an anime-style game: twelve small drawings of the same ox, cart and driver, in three rows of four. The game will cut the sheet into its twelve figures and show them one at a time, so the same ox, cart and driver at the same size, and clear white paper round every figure, matter more than a beautiful composition. Square, 1:1.

Image 1 (attached) is a farmhouse from the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.
Image 2 (attached) is a finished sheet of a person in the same game. Use exactly the same ink line and the same way of drawing, and keep the proportions true to it: a man on this sheet is built like that man.

THE SUBJECT
An ox cart of a country road in feudal Japan. A black ox, heavy and low, with short pale horns, in a wooden yoke between two shafts. It draws a plain wooden cart on two big spoked wooden wheels, as tall as the ox's back, loaded with bales in straw matting roped down. Its driver walks beside the ox's shoulder with one hand on the shaft: a cloth tied round his head, a short indigo kimono, grey leggings, straw sandals. Ox, cart and driver are one figure: they touch or overlap each other in every drawing.

THE TWELVE DRAWINGS
The TOP ROW shows it exactly from the FRONT, coming straight toward the viewer. The MIDDLE ROW shows exactly the same four poses exactly from BEHIND, going straight away from the viewer. The BOTTOM ROW shows exactly the same four poses exactly from the SIDE, facing the RIGHT edge of the picture.
In all three rows, from left to right:
1. Standing still.
2. Walking: the driver's left foot forward; the ox's near fore leg forward.
3. Walking: the driver's right foot forward; the ox's near fore leg back; the wheel's spokes turned a little.
4. Standing still, the driver turned to look back along the road.

IT MUST HAVE
- The same ox, cart and driver in all twelve drawings: the same colours, build and size.
- Every figure whole, with nothing cut off.
- The feet of all four figures of a row on one level line, as if on one floor.
- The first figure the same size in all three rows.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that nothing pale is open to the white paper.
- Soft, even light from the upper left.
- From the side, the whole length of it in one drawing: the ox in front at the right, the cart behind it at the left, both wheels' place shown by the near wheel.
- The white paper seen between the wheel's spokes left white, as it is seen through.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on a figure: whatever is pale is cream or ivory.
- Motion lines, dust, feathers in the air, sound marks, speech bubbles or any other marks round a figure.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen level, from its own height.
- A roof, a cabin or a seat on the cart: it is a flat farm cart, not a nobleman's carriage.

LAYOUT
One square image. Three rows of four figures, evenly spaced, each figure straight under the same pose in the row above, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it, one line in the same chat. The most likely:

```text
Keep everything exactly the same, but make the cart a plain flat farm cart with two big spoked wheels and no roof, and draw the ox, the cart and the driver touching in every drawing.
```

### 4. The dog

```text
Draw a POSE SHEET of ONE village dog for an anime-style game: twelve small drawings of the same dog, in three rows of four. The game will cut the sheet into its twelve figures and show them one at a time, so the same dog at the same size, and clear white paper round every figure, matter more than a beautiful composition. Square, 1:1.

Image 1 (attached) is a farmhouse from the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.
Image 2 (attached) is a finished sheet of a person in the same game. Use exactly the same ink line and the same way of drawing, and keep the proportions true to it: a man on this sheet is built like that man.

THE SUBJECT
A village dog of feudal Japan, of the old native kind: medium-sized and lean, with a pointed muzzle, upright pricked ears and a thick tail curled up over its back. A tan coat with a cream muzzle, chest and belly. No collar.

THE TWELVE DRAWINGS
The TOP ROW shows it exactly from the FRONT, coming straight toward the viewer. The MIDDLE ROW shows exactly the same four poses exactly from BEHIND, going straight away from the viewer. The BOTTOM ROW shows exactly the same four poses exactly from the SIDE, facing the RIGHT edge of the picture.
In all three rows, from left to right:
1. Sitting upright, ears up.
2. Running: legs gathered under the body.
3. Running: legs stretched out fore and aft, off the ground.
4. Standing with fore legs braced and head up, barking, mouth open.

IT MUST HAVE
- The same dog in all twelve drawings: the same colours, build and size.
- Every figure whole, with nothing cut off.
- The feet of all four figures of a row on one level line, as if on one floor.
- The first figure the same size in all three rows.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that nothing pale is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on a figure: whatever is pale is cream or ivory.
- Motion lines, dust, feathers in the air, sound marks, speech bubbles or any other marks round a figure.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen level, from its own height.

LAYOUT
One square image. Three rows of four figures, evenly spaced, each figure straight under the same pose in the row above, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it, one line in the same chat. The most likely:

```text
Keep everything exactly the same, but give the dog upright pointed ears and a tail curled tightly over its back, and make the bottom row an exact side view facing right.
```

### Why the prompts say what they say

- **Exactly from the front, from behind and from the side.** A person's sheet is drawn three-quarters on; an animal's is not, because the game shows the side row by itself while the animal goes across the view, and a three-quarter horse there would seem to walk crabwise.
- **One figure of several things.** The pack horse and its man, and the ox, the cart and the driver, are cut out as one shape, so they must touch. If they stand apart the cutter takes the larger and may lose the man.
- **A square image.** Three rows of four long figures fit a square; in a wide picture the side row would be drawn small.

## What was left out

Sparrows, a heron, a crow, a cat and horses tied at the inn were asked for after these and were not built: the night was short. Their stand-ins are drawn (`src/town/animalStandIns.ts` has a sparrow, a heron, a crow, a cat of three colours and a saddle horse that tosses its head), but nothing in the game uses them and no kind is declared for them, so there is no prompt for them here yet.
