# The town

24 December 2026. A whole post town to drive through, every building made from the owner's one wall sheet and one thatch square. It was built the day the owner saw the house look test on his phone and said he liked the painted house better than the generated one ("it looks more clean") and asked for "a full city using that", with different kinds of building from the same pictures.

## Running it

- `npm run dev`, then `http://127.0.0.1:5174/` (the page with no switch is the town; `?town` says it outright, `?house` is the house look test). The buttons **town** and **house test** change between them.
- `&seed=7` lays out another town. With no seed it is always the same one (1603).
- **from above** lifts the camera to look down on the town. **names** says what each building is.
- Arrows or WASD: up to go, down to brake and then reverse, R to be put back. On a phone the left thumb steers and the right thumb has two pedals, GAS and BRAKE; held at a standstill, BRAKE reverses. The car does nothing by itself (it used to drive on its own on a phone; the owner asked for this instead).
- For a phone: `npm run build:portable`, or the artifact the owner was given.

## How one sheet becomes a town

**The sheet is taken apart** (`src/town/bays.ts`). A timber-framed wall is a row of bays between posts. The code finds the posts in the drawn walls, cuts out what stands between them and says what each bay is:

| Bay | From | Width |
|---|---|---|
| Plaster, wide | front wall | 1.77 m |
| Plank doors | front wall | 1.93 m |
| Paper screens | front wall | 2.91 m |
| Plaster, narrow | front wall | 0.89 m |
| Plaster | side wall, twice | 1.10 m |
| Slatted window | side wall | 1.57 m |

**The bays are put back together** in any order and number, post, bay, post, bay, post, as a new wall. Every pixel of such a wall is the owner's; the code draws nothing on it but the soft shade under the eaves (as the house test does) and, for a storehouse, a paler plaster. An upper storey's wall is the same bays without the boards at their foot.

**A building is a wall on each side and a roof** (`src/town/builder.ts`): the painted shell of the house test, made general. Corner posts, the beam under the roof, the eaves, awning posts and gable posts are real timber, because depth there is what makes a flat wall read as a building. The roof is the drawn thatch on one of four shapes: hipped, gabled, hipped below and gabled above (the farmhouse's own roof, as the owner's cut-out drawing has it), or a point. Four tones of the one thatch stand for fresh straw, weathered straw, mossy straw and dark boards.

| Building | Its walls | Its roof | In the town (seed 1603) |
|---|---|---|---|
| Farmhouse | plaster, door, screens, plaster | hipped and gabled, steep | 18 |
| Long farmhouse | plaster, screens, door, screens, plaster | hipped and gabled | 10 |
| Row house | door and screens (or plaster), two to four homes long | gabled, low | 10 |
| Shop | door and screens, a lean-to on posts along the front with a dyed curtain, sometimes a lantern | gabled or hipped | 18 |
| Inn | two storeys, screens above and below, a skirt of roof between them, curtain and lantern | hipped and gabled | 4 |
| Merchant's house | two storeys, slatted windows above | gabled, or hipped and gabled | 2 |
| Storehouse | pale plaster, one door, walls made taller | gabled, dark boards | 18 |
| Shed | one door | a point, or hipped | 22 |
| Tea house | screens, a red curtain; a bench under a red parasol beside it | hipped | 1 |

Also made from the same parts: a gate at each end of the main street, the well and the watch tower in the square, board fences round the farmyards, straw stacks, barrels, rice bales, crates and banners.

**The town is laid out from a number** (`src/town/plan.ts`): a main street with a cross street through its middle and a square at the crossing, two lanes behind the main street and two more joining them, so there are blocks. Shops and inns stand at the middle, houses further out, storehouses and sheds inside the blocks, twelve farmhouses outside.

**Everything that shares a material is joined into one mesh.** 103 buildings and all their things are 96 meshes. Measured in the lab (software drawing, so only the counts mean anything): about 520 draw calls and 290,000 triangles a frame on a phone's settings, about 870 and 530,000 on a desktop's. Most of both are the trees, not the town.

## What was seen

In still pictures (`scratch/shots/town_*.jpg`); the owner has to judge it moving.

- It reads as one town drawn by one hand. The joins between bays do not show.
- The shops' lean-tos, curtains and banners do most of the work of making a street look lived in, and they are flat colour, not drawings.
- The side of a street turned from the sun went too dark to read, so each wall is lifted a little by its own picture.
- From far off the roofs are what is seen, and they are all one thatch. That is the first thing a new drawing would change.

## Known limits

- **One sheet, one look.** Every wall is some arrangement of six bays. A merchant's house and a farmhouse differ in shape and roof, not in what their walls are made of.
- **Thatch on everything.** Storehouses and town houses had tile or board roofs. The dark tone is the thatch drawing tinted, and reads as old thatch.
- **No people, no animals, nothing moving but the car** and the trees.
- The back of a building is its front the other way round. Nothing can be driven into.
- The car is kept out of buildings by a circle round itself and a box round each building; narrow gaps between houses cannot be driven through.
- The curtains, banners, bench and parasol are flat colours chosen in code. They are the only things in the town the owner did not draw.
- Not run on a real phone yet.

## Two drawings that would add the most

Both in the same chat as the walls sheet, so the hand stays the same. Attach the walls sheet as Image 1.

### A. Town walls

```text
Draw a sheet with THREE flat wall drawings for the buildings of a feudal Japanese post town, for a game. Each drawing will be cut into bays and the bays joined into walls of many lengths, so exact flatness and clean posts matter more than a beautiful composition.

Image 1 (attached) shows the walls of a farmhouse in the same game. Copy its style exactly: the same dark brown timber, the same ink line, the same soft painted colour. Each new wall is exactly as tall as those walls.

THE THREE DRAWINGS, one above the other
1. TOP: a SHOP FRONT, four bays wide. Bay 1: an open shop front with a raised wooden floor and shelves of goods in shadow behind it. Bay 2: a wide entrance, open, dark inside. Bay 3: a low counter with a slatted wooden screen above it. Bay 4: a wall of dark horizontal boards with one small high window.
2. MIDDLE: a STOREHOUSE wall, three bays wide, of thick smooth plaster the colour of old ivory with a band of dark square tiles set in a diamond pattern along its lower third. Bay 1: plain. Bay 2: one heavy, closed, iron-bound door. Bay 3: one small window with thick plaster shutters, closed.
3. BOTTOM: an UPPER-STOREY wall, three bays wide, low (two thirds of the height of the others). Bay 1: a long window of fine vertical wooden bars. Bay 2: paper screens behind a low wooden railing. Bay 3: plain plaster.

EVERY WALL MUST HAVE
- A dark timber post between every two bays and at each end, each post the same width and running the full height of the wall, with nothing drawn across it.
- A dark beam along the top and a dark sill along the bottom, so each wall is a perfect rectangle closed by dark timber on all four sides.
- Each bay complete in itself between its two posts: nothing in one bay continues into the next.

THEY MUST NOT HAVE
- Any roof, eaves, awning, or shadow from a roof.
- Any ground, steps, veranda, or shadow below the wall.
- Anything that sticks out from the wall: this is a flat surface.
- Perspective, a three-quarter angle, or any sight of a second wall.
- Pure white: the plaster is ivory and the paper is cream.
- People, animals, lanterns, banners, door curtains, signs, writing or symbols.

LAYOUT
One square image, 2048 x 2048. The three walls one above the other, each centred, with a wide band of empty white between them and wide empty white space all round. They do not touch. Nothing is cut off.

RULES
- Flat straight-on orthographic views: no perspective, no tilt, no vanishing point.
- Soft, even light from the front. No cast shadows, no darker top edge, no shine spots.
- Plain pure white background (#FFFFFF). No labels, no captions, no numbers, no borders, no divider lines.

Return one finished image.
```

To correct it: `Keep everything exactly the same, but make every post the same width and run it the full height of its wall with nothing drawn across it.`

### B. Roof tiles

```text
Paint a flat, repeating ROOF TILE TEXTURE for a game. It will cover the roofs of town houses and storehouses in feudal Japan, repeated side by side and one above the other. It is NOT a picture of a roof or a house: the tiles fill the whole image, from edge to edge.

Image 1 (attached) is ONLY a style reference. Copy its style: hand-painted anime look, dark ink lines, soft painted shading. Do NOT draw anything from it.

THE TILES
The surface of an old Japanese tiled roof, seen exactly straight on, showing an area about 3 metres wide and 3 metres high. Dark grey fired-clay tiles, weathered for many years.

IT MUST HAVE
- Rows of curved pan tiles running across the image, each row overlapping the one below it, nine or ten rows from top to bottom, evenly spaced.
- The tiles lined up in straight columns from the TOP of the image to the BOTTOM, with a raised round ridge between each column and the next.
- Dark blue-grey tiles, a little lighter along each tile's lower edge, with a thin dark ink line under each row.
- A few faint patches of pale lichen, small and spread evenly.
- The same amount of detail, the same brightness and the same colours everywhere in the image.

IT MUST NOT HAVE
- The ridge, the eaves, an edge or a corner of the roof, sky, walls or ground.
- Round end tiles with crests, ornaments, demon faces, writing or symbols.
- One broken tile, stain or clump that stands out. It would be noticed each time the image repeats.
- Strong light from one side, deep black shadows, or shine.

LAYOUT
One square image, 2048 x 2048, completely filled with tiles, with no border or margin.
It must tile seamlessly: the left edge continues exactly into the right edge, and the top edge continues exactly into the bottom edge.
Completely flat view: no perspective and no tilt.
No text, no labels, no watermark.

Return one finished image.
```

Neither has a slot in the lab yet. When they are drawn, the town's code has to be taught to use them: a second sheet of bays, and a second roof picture.
