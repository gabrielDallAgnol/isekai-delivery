# The look: from flat to finished

The owner, after playing: it runs smoothly, but "everything's very flat", it should have "more of a finished looking"; and at speed "some shadows and trees" are seen changing. The aim is that the road looks as if whoever painted the garage (`public/art/garage/room.jpg`) had painted it too: ink line and soft paint, warm light, deep coloured shade, air between near and far. It stays a drawing. It does not become a photograph, and nothing is made shiny that is not wet, lacquered or metal.

## Why it is flat by day

| What is seen | Why | What it should be |
|---|---|---|
| Streets without form | The sun stands high behind the eye, and walls take no shadow by day | A sun lower and to the side: one side of the street in light, one in shade, eaves throwing a shadow on the wall under them, long shapes lying across the road |
| Shade is only a darker brown | Light and shade have the same hue | Light warm, shade cool and blue to violet, and never black: three clear steps of tone, light, half and shade |
| Houses, fences and trees stand on the ground like cards | Nothing darkens where two things meet | A soft dark at the foot of every wall, under eaves, in doorways, round trunks and under bushes, made ahead and laid into colours, not worked out in each frame |
| Far is as strong as near | Haze only begins far out | Air in steps: near full of colour and contrast, the middle paler, far hills blue and soft, so that a street has depth and the castle stands out |
| The road is one busy brown from edge to edge | The same small scratches everywhere, at the same strength | Calm large shapes first (worn middle, darker damp edges, ruts), small things only here and there and near the car; each kind of road at once told from the other |
| Woods are a dark mass of triangles | Every facet is plainly seen, the same green in light and shade | Crowns with a lit top, a cool under side and light coming through, in groups of different greens |
| The car does not belong to the light | Its colours are lit the same anywhere | Sky on its roof and glass, a warm edge from the sun, the ground's colour from below |
| Colours muddy, whites grey-yellow | Everything is multiplied by brown | Cleaner colours, whites that are white in the sun; the red car still the strongest thing in the picture |

## Who has which file

Six work at the same time. What one changes in another's file is told, not done.

| Part | Files |
|---|---|
| Light, air, sky and how the picture is developed | `src/look/{daylight,hour,air,sky,horizon,grade,toon,falling}.ts` |
| Nothing changes before the eye | what decides when a thing is shown, which shape of it, and where shadows are drawn: `src/valley/{valley,woods,woodsFar,dressing,breakables,houses,terrain}.ts`, the shadow's following in `daylight.ts` |
| Ground, roads, water | `src/look/{ground,water}.ts`, `src/valley/{terrainSkin,terrainMaps,water*}.ts` |
| Trees, bushes, grass | `src/valley/{woodsLook,woodsCards,woodsKinds,woodsBoughs}.ts`, `src/look/trees.ts` |
| Houses and things in the streets | `src/valley/{housesShape,housesAtlas,dressHouses*,landmarks*}.ts` |
| The car | `src/car/{looks,roadCar}.ts`, dust, light under and behind it |

## Nothing changes before the eye

At speed one saw shadows begin ahead of the car and trees change their shape. What was found, and what is done instead:

| What was seen | Now |
|---|---|
| All shadows ended 34 m from the car, in a line that ran ahead of it over the road | A second, wide and coarse picture of the shadows of all that is large and stands still (`src/look/wideShade.ts`): 165 m to each side, drawn again only when the car has gone 22 m or the sun has turned. The fine shadows pass into it over ten metres |
| A tree became a card from one frame to the next, 45 to 85 m off, and stands of trees grew and sank | Over some thirty metres its card, which is laid behind it, comes forward through the crown while the boughs go by leaves and dots; a trunk grows thin before the card's, which stands in the same place (`src/valley/woodsSwap.ts`). Between a card and its stand, 230 m off, it goes by dots |
| A tree's shadow changed with it: under the evening sun up to 18% of the picture in one frame | A tree's shadow is its card's, turned to the sun, near and far |
| Evening shadows went out while their tree was still there, behind the sun's eye | The sun's eye stands 170 m back (`BACK` in `src/look/daylight.ts`) |

Whatever is large and throws a shadow says `mesh.layers.enable(WIDE)`. The fine shadows must not fade by themselves at their rim, or a bright ring lies between the two. There may be no third light with a shadow in the valley.

`scripts/runs/valley_steady.js` finds such changes: the same camera, once with what was chosen for the frame before and once with what is chosen now. More than 0.3% of the picture in one step at 200 km/h is a change that is seen; there should be none. (By this count the thick woods of the ring are at 0.6% since every crown is made of lit leaves: single dots strewn over two or three trees, and no patch of them together. Look at the picture `&shots` keeps before trusting the number either way.)

## Rules

- One light for all: by day the sun comes from the side of the valley the evening's comes from, about 38 degrees high; the light's part of the six holds the numbers.
- What can be laid into a colour, a corner of a mesh or a picture ahead is laid there. A dot of the picture may cost at most a fifth more than before on the phone's setting, and calls and triangles stay under 420,000 and 190.
- The way out of the garage gets no slower, and what is made for it is made in small steps (`src/valley/pace.ts`).
- Day, evening, night and the four seasons must all still look right. Evening is what the owner has liked best so far: it may gain and must not lose.
- Judge by the pictures of `scripts/runs/valley_look.js`, set beside those from before, small as on a phone first and large afterwards.

## What is green

- **Trees near the eye** are a dark heart, a trunk and painted boughs (`woodsKinds.ts`, `woodsBoughs.ts`), in two draws: first all that is solid, then the boughs, nearest first. Each bough is cut out along four corners that fit its picture, each card along the outline of its tree (`outlineOf` in `woodsCards.ts`), so that the chip tries few dots for nothing. Boughs that look away from the eye are left out.
- **Every other green thing** (a pine in a tub, over a wall or in a square, a willow, an arbour, a cedar ball) has boughs of the same pictures: `src/valley/greens.ts`. At the doors and in the streets: `new Crown(b, at, NEEDLES).cloud(x, y, z, wide, high, seed)....done()`, as `tubPine` in `dressStreetSquares.ts` does; it breaks with the thing it was begun in. On a landmark: `k.pad(C.pine, C.pineDark, ...)`, which gives a dark heart with boughs round it, and the plain pad on the version for far off. All of them together are one call.

## The light, as it is now

Every number of a day, an evening and a night stands in two tables at the head of `src/look/hour.ts`: `LIGHT` for what changes with the season too, `TIME` for the rest.

| What | How | Where |
|---|---|---|
| The day's sun | 38 degrees up in the north west (50 degrees off north), so that it falls across the streets that run north and south and across those that run east and west: these two are what most of the valley's metres of road are. | `DAY_SUN`, `daylight.ts` |
| Three tones | Light, half and shade on whatever is in the cel paint, each running softly into the next. In shade a face has almost none of the sun, so its colour is the sky's blue from above and the ground's warmth from below. | `bands`, `toon.ts` |
| Walls take shadows by day | Only the side that has the sun looks for them. The eaves' shade drawn on the walls is kept: on the sunny side it lies where the real one falls. | `LOW_SUN`, `toon.ts` |
| Soft shadow edges | Four looks at fixed places in place of three.js's five thrown about at random: smoother, cheaper, and no grain that crawls. They fade out over the outer half of the ground that has shadows. | `softShadows`, `daylight.ts` |
| Air in steps | From 40 m on it takes a thing's contrast and turns it to the colour of the sky's foot, fast at first and ever more slowly, less the higher up. | `uAir`, `air.ts` |
| Clouds | Heaps with a level foot, a lit and a shaded side, painted once by the graphics chip into one small picture. For each dot of the sky that is two looks at a picture where it was four layers of noise, worked out anew each time. | `paintClouds`, `sky.ts` |
| The garage | Knows no hour: whoever draws the room calls `indoors()` first, and the next hour that is set takes everything out of doors again. Its very soft shadow keeps three.js's own way, for four looks that far apart would show. | `hour.ts`, `daylight.ts` |
| Development | Shade is lifted a little toward blue, whites stay white. No glow by day: side by side nobody could tell which picture had it. No shade in creases worked out from the depth: the depth is thrown away before the picture is copied, and keeping it is expected to cost a phone a good deal (reasoned, not measured). | `grade.ts` |

What it costs, by day, against the day before it (no graphics chip, the least of 30 pictures, three runs of each in turn, 640 by 296): 232 to 239 ms, 148 to 154 ms and 228 to 228 ms at three places, so up to four or five in a hundred more. The clouds are painted once, with the garage's first picture: about 215 ms on the same machine, on which one picture of the garage takes 55.

## Ground, cloth, wood and stone

| What | How | Where |
|---|---|---|
| Sand | Two pale tones in broad sweeps, a light and a cool side to each dune, and fine ripples in long fields. | `terrainSkin.ts` |
| Country roads | A pale track on calm earth, with soft wide washes. The stains with a hard edge are only in the streets. | `terrainSkin.ts` |
| Open country | Green and straw in large patches, warm where the slope has the sun and cool where it has none. Where the plan has a wood but no tree stands there is grass, not leaf mould. | `terrainSkin.ts` |
| Dyes | Every dye is taken toward unbleached cloth, but indigo hardly at all: brown in blue is lilac. A new cloth goes through `inCloth`. | `src/look/dyes.ts` |
| Planks of a bridge | `C.deck` and `C.deckOld`: two boards to a face, three tones, worn pale in the middle. | `landmarksPaint.ts` |
| Stone | Washes over many blocks, a hewn edge to each, and a dark wet foot on all that stands in the moats, the harbour or under the avenue's bridge. | `landmarksPaint.ts` |
| The soft dark at the foot of things | A few triangles flat on the ground, worked out when a thing is made. Those of what can break belong to its own corners and go with it. Faded out at 62 m. | `dressFoot.ts`, `landmarksFoot.ts` |
| Clouds | Three great masses, a low bank far off, and long slivers high up. | `HEAPS`, `sky.ts` |

## The time of day, and the night

The time passes by itself while one drives, about a quarter of an hour from one day to the next: day (4 minutes), evening, night, a short misty morning. It stands while the car stands. The button under More holds it: `Time: passes`, `day`, `evening`, `night`. A delivery whose light belongs to it (`Job.hour`) has its evening for as long as it takes, and gives back what was. Remembered by itself (`isekai-valley-time`), not in the garage's save. In a lab: `&hour=passes|day|evening|night|morning`.

| What | How | Where |
|---|---|---|
| The clock | Turns one wheel: 0 day, 1 evening, 2 night, 3 morning. Each stays a while, and turns into the next in about a minute. | `src/valley/timeOfDay.ts` |
| What an hour looks like | The tables, as before, with a morning in them: the sun low in the south east, mist, no lamps. | `src/look/hour.ts` |
| Head lamps | No lamp of three.js and no picture thrown: each paint works out from where a dot lies how much of the two lamps it gets, so the pool bends over walls and trees. They look a little into the bend and into a slide. Behind one question by day. | `src/look/lamplight.ts`, `src/car/lamps.ts` |
| Bends | The heads of stakes, mile stones and fences throw the lamps' light back, as far as one can see them. | `CATCHES`, `lamplight.ts`; `woodsLook.ts` |
| Light before the windows | A fan on the ground before each paper screen and each open shop, from the houses' plan alone, 240 m far on a phone. One thing to draw. | `src/valley/windowLight.ts` |
| Castle and pagodas | Fires at their feet, only for what is within their reach. | `FIRES`, `lamplight.ts`; `landmarks.ts` |
| The darkest shade | What would come out close to black gets a little cool light, by its own colour, so that its painting is still seen. Whatever is lighter than that is left alone. | `dusky`, `hour.ts`; `LAMP_LIT` |
