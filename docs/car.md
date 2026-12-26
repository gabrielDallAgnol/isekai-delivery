# The car

25 December 2026. What exists of the game's car so far: a drawn model sheet, and three cars made from it. The game drives the third, [the car made of panels](#the-car-made-of-panels). The two before it are painted with the sheet itself: one has a body shaped by an image-to-3D service (`generated`), the other a body shaped in code from the drawings alone (`built`). `&car=generated` or `&car=built` in a page's address shows them, and `&car=standin` a free stand-in ([credits.md](credits.md)).

The owner wants a car in the family of the great Japanese sports coupes of the 1990s. It is an original design that belongs to that family and copies none of them: no maker's badge or name, and no one real car's set of features. A near copy of one real model in a public game is a risk the game does not need ([research/assets-cars.md](research/assets-cars.md)).

## The model sheet

`art/reference/car/sheet.jpg`: front and back above, left and right side below, on white. Kept at the first attempt.

| It has | Seen in |
|---|---|
| A long bonnet, a low roof running back in one curve, a short tail | Both sides |
| Pop-up headlamps, closed; a wide low opening with a small round lamp at each end | Front |
| Four round tail lamps, a low wing on two posts, two exhaust pipes on the right | Back |
| Five-spoke wheels, low sills, one plain warm red, blank plates, no badge | All |

What is not right on it, and what was done:

- **The views are not at one scale.** The front and back are drawn 552 pixels tall and the sides 299, because each was drawn to fill its own quarter, though the prompt asked for one scale. `python3 tools/slice_car_sheet.py art/reference/car/sheet.jpg` cuts the sheet into `front.png`, `back.png`, `left.png` and `right.png`, each on a white square with the car the same height in all four. No redraw is needed.
- **Its proportions**, with the height made equal: 3.14 times as long as it is tall, and 1.42 times as wide with the mirrors. At 4.4 m long that is 1.40 m tall, and the body as drawn is about 1.94 m wide without the mirrors. The cars are built 1.78 m wide, a width chosen to be nearer the real cars of that kind, so the drawn front and back are squeezed about 8% on the model.
- **The wing differs a little between views:** on two posts from behind, more of a lip from the side. Whoever builds the shape chooses one.
- **There is no view from above.** A shape built from these four has to guess the car's outline seen from the top.

## The car built from the drawings

`python3 tools/build_car.py` reads the four cut views and writes `public/models/car/car.glb` (about 640 KB): a body shaped by the drawings and painted with them, and four separate wheels that steer and spin. It needs Python with numpy and Pillow and nothing else: no 3D program and no outside service. It is the house's painted shell ([house-look-test.md](house-look-test.md)), done for the car.

| Part | How it is made |
|---|---|
| The outline along the car | From the side view: at every point of the length, how high the top is and how low the body's bottom. Where a wheel hides the bottom, it is carried straight across |
| The shape across the car | From the front view: how wide the car is at every height, with the mirrors left off (going up from the widest row, the body never widens again; what does is a mirror) |
| A slice of the body | The front view's shape, cut off at that point's top and bottom, with rounded shoulders. 140 slices, closer together at nose and tail |
| The shape seen from above | A guess: full width for most of the length, rounded in at both ends. There is no drawn view from above |
| The paint | One picture wrapped round the body. Each point takes its colour from the view that sees it best: the sides from the side views, nose and tail from front and back. What faces up is flat colour: glass where the side view is dark just under its top outline (windscreen, rear window), the body's red elsewhere |
| The wheels | Real, round, 0.73 m across (as drawn), each a dark tyre with the drawn rim on its outer face. The drawn wheels on the body's sides are painted over as dark arches |

What it measures from the drawings: 4.4 m long (taken as given), 1.40 m tall, wheelbase 2.55 m. The body is made 1.78 m wide: the drawn front, at the side view's scale, would be 1.93 m, so the front and back drawings are squeezed by 8%.

What was seen in still pictures (`scratch/car_result.jpg`): from the side, the front and the back it is the drawing; from the corners it holds together as one car. The owner has to judge it moving.

Known limits:

- **From above it is plain:** two straight bands of glass across a red top. The pop-up lamps' lids and the bonnet's lines, drawn only in the front view, are not on the bonnet.
- **No mirrors**, and the wing is part of the body's outline, not a blade on posts.
- **The wheel arches are paint**, not hollows: the wheels stand a finger's width outside the body's sides.
- **The wheels are larger than a real car's** (0.73 m against about 0.63 m) because they are drawn so.
- The model keeps the stand-in's part names (`Body`, `Wheel_FL` and the rest), nose to +z, so a body made another way can take its place.

## The car on a generated shape

`tools/image_to_3d.sh art/reference/car scratch/car/shape_white.glb` sends the front, back and left views to the owner's image-to-3D service (Hunyuan3D-2mv, as in evolution) and saves the shape: 8 MB and 530,000 triangles, of which 232,000 are no triangles at all. `python3 tools/build_car.py --shape scratch/car/shape_white.glb` then makes `public/models/car/car_generated.glb` (1.2 MB, 21,000 triangles in the body):

| Step | What is done |
|---|---|
| Made small | The empty triangles and loose bits are dropped and the rest brought down to 30,000 |
| Brought to the drawings | The shape came 2.86 times as long as tall and 1.69 as wide; the drawings say 3.15 and 1.27. Each way is stretched to the drawings' own measure. Its wheels were already under the drawn ones |
| Wheels cut out | The wheels the shape comes with are one piece with the body and cannot turn. They are cut away, each arch is lined with a dark drum, and the same four real wheels as the built car's are put in |
| Painted | One sheet holds the four views and a strip for what faces up. Each triangle takes the view that sees it best: sides from the side views, nose and tail from front and back, what faces up from the strip (glass where the side view has it), the underside and the arches dark |

Against the car built in code, in still pictures (`scratch/shots/car_generated_*.jpg` and `car_built_*.jpg`): the generated body has real mirrors, a wing standing on its posts, and a nose that narrows as a car's does seen from above; the built body is smoother and plainer and has none of the three. Both wear the drawings equally well from the sides. The generated one is what the labs drive.

How getting the shape went, 24 December 2026: from the cloud session a guest's free runs were used up for that address ("You have exceeded your ZeroGPU runs limit"). With a Hugging Face token saved as a network secret for `tencent-hunyuan3d-2mv.hf.space` in the session's environment, the run took nine seconds. On the owner's own computer the tool reads the key evolution's tool saved.

Known limits of the generated car:

- **Where two views meet there is a seam** in the paint, most seen along the shoulders.
- **The licence.** Hunyuan3D 2.0 and 2.1 say their licence does not apply in the European Union, the United Kingdom or South Korea ([research/reuse-from-evolution.md](research/reuse-from-evolution.md)). The owner has to check it covers him before this file ships in a game. The built car has no such question.
- From above it is plain, as the built car is: there is no drawn view from above.

## Less of a cartoon (25 December 2026, a trial)

The owner finds the car too cartoonish and named the racing anime Initial D as a place to start. What is taken from it is how a car is drawn and lit, not one of its cars: those are real makers' models, and this one stays an original design.

**Why it looks like a cartoon**, from close-up pictures, the largest cause first:

| Cause | Where it is | Can code mend it? |
|---|---|---|
| The sheet was asked for as a cartoon: "anime cel-shaded look, clean dark ink outlines". Its ink and shade are baked into the car's paint, and tear where two views meet (bumpers, number plate, mirrors, over the wheel arches) | The drawing | Yes, in the trial: the lines are drawn again as shapes. A sheet of clean line art would be truer |
| The shape is soft all over: no crisp shoulder or panel edge, and the boot's edge is ragged when it opens | The generated shape | No: a new shape |
| Glass, lamps and paint are one skin, so nothing is really glass or a lamp | How it is built | When it is rebuilt |
| A thick black line all round | The game's look | Yes, in the trial |
| One bright orange-red, lit almost evenly; its shine is spots, not what stands round it | The game's look | Yes, in the trial |

**The trial.** Add `&carlook=touge` to any page's address (`?town&carlook=touge`, `?garage&carlook=touge`). It has since given way to the car made of panels, below.

#### The line work

The owner's word on the first trial: the lines of the design could not be seen properly, the paint went wrong once wheels and body kits were changed, and he wants a clean line design, like an anime. Both had one cause: the lines, the glass, the lamps and the red were one picture stretched over the body, so lines tore and blurred, and a new paint had to guess which parts of the picture were red. (The first trial made it worse: it faded the lines, and gave its deeper paint to the body and not to the kits.) So now:

| What | How | Where |
|---|---|---|
| Lines, windows, lamps, plates, openings | Drawn as shapes, in metres read off the model sheet, each in one view only, so that none is drawn twice where views meet | `src/car/linework.ts` |
| Paint | One plain colour under them; what is bolted on wears the very same | `src/car/touge.ts`, `src/car/looks.ts` |
| Light | Flat tones with hard edges: sky above, land below, a streak on the glass. The lumps of the shape are evened out of it | `src/car/touge.ts` |

To move a line, change its points in `linework.ts`: the sides are (z, y), the top (x, z), the ends (x, y).

#### Kits that keep her shape

The owner's word: a kit's lines "should follow the same junctions from the design unless is a clear recut on the car body and then it should apply the new body lines", the car must not "lose his shape", and the black line on the connections stays, as the style of the game. The reference given is the [body kits of Need for Speed: Most Wanted (2005)](https://nfs.fandom.com/wiki/Need_for_Speed:_Most_Wanted_(2005)/Body_Kits), the Audi TT's and the Lotus Elise's above all. What was read off their pictures (only how a kit sits on its car is borrowed, never a car or a kit of theirs):

| There | Here |
|---|---|
| Cabin, lamps, bonnet and doors are never touched, however wild the kit | The same: a kit changes only bumpers, skirts and arches |
| The mild kits only change what is inside a panel; the new bumper ends where the old one did | `JOINT` in `src/car/fitted.ts` is the design's own joints. A kit's panel begins on them, level with the body, and leaves its shape only below them |
| The wide ones swell out of the body, and the door's line runs on over the bulge | Wide arches are the body itself, swollen (`reshape`). Its lines are looked up where a place was before it moved, so they bend with it |
| Only a true cut has lines of its own: a tall mouth, a vent behind the door, slots behind the front wheel | Drawn in `linework.ts` with that kit alone (`NOSES`, `TAILS`, and the arches' vents in `drawSide`) |

Every edge of a panel has its black line, laid by the shader from how far a place is from the edge (`aSeam`). The body behind a panel is drawn in, so nothing shows through at a joint.

The bare car has it too: its own two bumpers and the edges of its arches are panels made the same way, with the design's own drawing on them. That takes the dents out of the number plates and bumpers and the rags out of the arches.

**Every line is where the sheet has it.** The owner's word on the first version: "Can you see that the lines are the in the drawing not below?" It was right: the lids of the lamps had been placed by guess, 15 cm too far back, so the bonnet's edge passed well below them instead of through them; and the rear bumper began too far under the lamps. Now the lines of the nose and tail are read off the sheet's front and back views (`LID`, `NOSE_TOP`, `JOINT` in `fitted.ts`; the rest in `linework.ts`): the bonnet's edge runs into the lids and the lids hang a little below it, and the rear bumper begins close under the lamps. The lamps that lift, and the cut the bonnet opens along, follow the same lines.

To check a line, photograph the car as the sheet draws it and lay one on the other: `g.photo({ at: [0, 0.7, -2.05], wide: 2.4, round: 0, up: 0, lens: 2.4 }, 960, 640)` in the garage (`at: [0, 0.7, 2.15], round: 180` for the back; `lens` is a very long lens, so there is no perspective). On the sheet the car is 1.40 m tall in every view, 393.6 pixels to the metre, with the ground at y 939 and the middle of the car at x 527 (front) and 1519.5 (back). Its front and back views are drawn 1.085 times too wide for the side view: divide widths by that.

**No S-curves.** The generated body is right to a centimetre or two but wavy, and lines and edges laid on it waved with it. So the nose and tail are plain rounded outlines and the sides plain curves (`NOSE`, `TAIL`, `SIDE`), the body is moved on to them once (`makeFair`), and every panel is built on the same ones. A joint is a straight line or a single bend.

To move a joint, change `JOINT`; how far a panel stands out, how low it hangs and what hangs on it is `MAKES` in the same file; how wide the arches are is `SWELLS`. This is for the generated body with the trial look; without the switch the kits are the old ones (`kit.ts`).

What it cannot mend, because it is the generated body: the roof is wider than the sheet's and the mirrors are bigger and further out, the shade above the tail lamps and round the wing's feet is ragged, and the boot's edge is torn when it is open. The trial costs more to draw than the usual look: 59,000 triangles against 43,000 for the bare car, 87,000 against 48,000 with the Pass kit, outline included. It has not been timed on a phone.

**What was next**, before the car made of panels (below) took its place:

1. The owner says whether this is the way. If so it becomes the usual look, and the old paint and its picture go.
2. The owner draws the new sheet below: clean line art, with the view from above the first one lacked.
3. The body is rebuilt from it in code, with clean surfaces, and glass, lamps, mirrors, wing, doors, bonnet and boot as parts of their own. The kits are made to the body's measurements and to its joints: `JOINT` is then read off the new sheet. It also leaves behind the question of the generated shape's licence (above).

### The car made of panels

The owner's word: change the parts, so make the car without them; build it so that it scales; and make the kits from nothing for it, with nothing carried over from the old ones. **It is the game's car since 25 December 2026** (the owner's word). `&carlook=plain` in any page's address shows the generated car as it was before, `&carlook=touge` the first trial above; `&car=generated`, `built` or `standin` means that one, plain (`carLook` in `src/car/touge.ts`).

It is read from no file. The body is one smooth surface made of a few curves traced off the model sheet; every joint is a curve on that surface; a panel is what lies inside a ring of joints. Two panels that meet share the very same joint, so there is no gap, no overlap, and the black line on it is clean from every side.

| What | Where |
|---|---|
| The surface: curves melted together, with no corner anywhere | `src/car/maker/skin.ts` |
| Joints, panels, lines and the ink round them | `src/car/maker/sheet.ts` |
| This car: its curves, its joints, its fixed body (`fixed`) and the parts it came with (`OWN`) | `src/car/maker/coupe.ts` |
| Its body kits, and every choice a slot has (`CHOICES`) | `src/car/maker/kits.ts` |
| Putting it together, the pieces that open, and its wheels | `src/car/maker/made.ts` |

**Slots.** Bonnet, arches, sides, front, rear, wing, exhaust, mirrors, lamps. What the car came with is only the first choice in each; the others are in `CHOICES`. A part takes the place of what was there, so nothing is hidden under anything. A part's edges are the car's named joints; a wide arch is a whole panel cut from a surface that swells between them (`skinOf`), and only a true cut gets lines of its own.

**Another car** is another file like `coupe.ts`: its curves and joints from its own drawing, and the same slots.

**The lamps that lift** are made as the owner's two photos of a real car show them (how it works is borrowed, not its shape). The lids belong to the body, so they stay when the bonnet opens. Up, the painted lid itself tips on a hinge at its back edge, and a black housing with a square lamp hangs under it (`popUp` in `coupe.ts`; how far is `RISE`). The lamp is let into the housing and bends as it does (`lampPod`): a flat lamp stuck out of it at the corners. Shut lamps lift by themselves when the lights come on and go down after (`lights` in `made.ts`, called by `rich.ts` and by the garage), in a few held steps as they would be drawn (`LIFT`). The lamps are a small mesh of their own, so that nothing else is made again for it. At night the glow is put where the lamp is.

**The stance.** Let down, the body comes over the wheels, so a wheel stands only as far out as the wing has room for (`roomFor`); lifted, it may stand out as far as it is asked to. The glow under the car lies a little over the ground, and is not laid over the tyres' feet (`uWheels` in `looks.ts`, which knows how each wheel leans and is steered).

**The kits** are drawn from nothing on the car's own joints. The cabin, glass, doors and lamps are never touched, and only the super sport brings a bonnet.

**The rear bumper reaches the wheel.** Its upper joint is one line (`tailTop`, then `tailSide`): the boot's lower edge across the middle, down the inner side of each tail lamp, along the lamp's foot, and from its outer corner level round to the rear wheel's arch. No strip of body is left between bumper, lamps and boot. The drawing has such a strip, and cuts the bumper straight down beside the lamp; the owner drew this line on 25 December 2026, and all bumpers have it, because any bumper meets any arch. `tailEnd` draws the bumper's end at the wheel: joint, arch, and the edge or band of a wide arch.

**No line along the side.** The skirt and the wings meet at the height of the old crease, and that joint is not inked: the owner wants the side as one smooth panel, on every kit. Where a wing swells, its edge is one unbroken line from the bumper's foot over the wheel to the skirt (`swell`, `EDGE`), and the bumper's joint stops at it. Because that joint has no ink to hide a crack, a joint on a swelling has a place every half centimetre (`lay` in `bodyOf`).

| Kit | What it does | New lines on the body |
|---|---|---|
| Street | Wider mouth and lamp slots in the same bumper, an opening with fins under the tail, and a painted lip hung all the way round | None: only the lip's own joint |
| Broad | The body itself swells over the wheels (46 mm in front, 60 mm behind) and the wheels move out with it. Square open nose with a cooler, deep skirts, taller fins, black blades along the ground | The edge of the swelling; the slots behind the front wheel, before the rear wheel and in the skirt |
| Pass | Deep, smooth bumpers inside the original joints: a mouth widest at its foot, a narrow eye over a gill, a black splitter, fins behind. The body fills out softly over the wheels (24 mm and 32 mm), with no edge | None |
| Trail | Black bumpers in the same joints that end higher up, a holed steel plate under the nose and one under the tail, tubes in front, along the sides and behind, two spare lamps on the front tube. Black arches with steel bolts (34 mm and 40 mm). Best raised | The bolted arches; the lower edge of the paint, level with the doors' foot |
| Smith's (`smith`) | Plates of iron in the same joints, held with brass rivets: a barred mouth, three plates under each door, and iron hoops round the wheels (36 mm and 42 mm) | The hoops; the seams between the plates |
| Super sport (`sport`) | A racing car's body on the same joints. Wider again (74 mm and 90 mm); a mouth widest at its top beside openings widest at their foot; a blade along the ground held by two rods; everything under the number plate open, with eight fins. It brings a bonnet with two vents, a tall wing hung from two necks, and two pipes in the middle | The edge of the swelling; openings behind the front wheel and before the rear one, and one in the bumper behind it; five slats over the front wheel; the two vents |

- `bodyOf(arches)` is the body a part is cut from. Wide arches change it, and front, sides and rear are then cut from that same body, so any bumper meets any arch. That is why the four rows can be mixed.
- A new wide arch is a line in `FLARES`; a new part is an entry in `CHOICES`. If no other car has it, its name goes into `ITS_OWN` (`src/garage/shop.ts`).
- Bolted arches are the swollen body with a band laid over the edge of the swelling (`BANDS`, `band`). Each part lays its own stretch, so a band runs on over whatever bumper and skirt stand beside it.
- Joints without ink show every crack. Two things in `Sheet.panel` keep them shut: where a cell cuts a joint, its corner stays on the straight line between the joint's places, and a row of those places is never cut into triangles among itself (`bowed`).
- The swelling must die away slowly toward the nose and the tail (`FLARE`). When it stopped short, the edge of the shadow broke into patches there, and cutting the panels finer did not mend it.
- The super sport's bonnet, wing and exhaust are sold by themselves too (`race`). Bought as a kit they come and go with it (`wearKit` in `src/garage/shop.ts`). None of it changes how the car drives.
- Slats at the very top of a wing are laid on, not cut: as holes there they broke the car's outline. They lie between the arch and the edge of the swelling, so they cross no line.
- Small blades on the front corners were tried and left out: at the size a car is seen they were only scratches.

**The scoop** on the bonnet is the first bolt-on made anew for this car.

**What is there and what is not.** Doors, bonnet and boot open, the roof comes off, and paint, patterns, wheels, stance and lamps work. All six kits are made. Wings, exhausts and the other two bonnets are still the old ones, set on it by measure, until they are made anew. The sheet has no view from above, so how the bonnet and roof curve across is an estimate. With its ink it is about 79,000 triangles to draw, 82,000 with Street, 95,000 with Pass, 100,000 with Broad, 99,000 as the super sport, 106,000 with Smith's and 107,000 with Trail (43,000 for the generated car, 59,000 for the first trial), and has not been timed on a phone.

**What is next**: the owner likes the shape, Street and Broad. They look at Pass, Trail and Smith's; then the old wings, exhausts and bonnets made anew; a second car.

### The car on the road

The garage needs a car whose every part can be opened, taken off or looked at closely, and pays for it with some hundred things to draw. On the road nothing of her opens and the camera is never nearer than a few metres. So she is drawn there as another car, laid together from the first (`src/car/roadCar.ts`): the painted panels, all flat colours, all ink, the lines of the joints, one wheel drawn in four places, and the lamps, which are left as they are because they lift. The garage's own meshes are taken out of the tree while she is out, and put back when she comes home.

It is made from whatever is on her: `looks.wear` first, then `car.road.on()`, which reads her and lays her together if anything has changed since. Nothing about a new part, paint or wheel has to be said to it. What needs care is a new KIND of thing:

- What is put on the body while she is out, as a load is, needs `userData[RIDES] = true`. Without it, it is there, but goes with the garage's things if it was there before.
- What moves against the body on the road has to be left alone like the lamps (`leftAlone`), or it stands still.
- A flat colour made by `toonMaterial`, or by `carFlat` (`src/car/carLight.ts`), which every flat colour on her should be, joins the others. A paint with a shader of its own stays a mesh of its own.

She has fewer faces there too (`src/car/thin.ts`): corners are left out wherever the shape stays within 2 mm (`LIGHTER` in `maker/sheet.ts`), her joints' lines within 0.4 mm. Her shadow is thrown by a coarser list of faces, within 2 cm, that lies behind the ink's own in one mesh. For it every joint is closed first, or an evening sun finds its way through.

| Set of parts | In the garage's meshes | On the road |
|---|---|---|
| as found | 104 calls, 119,000 triangles | 10 and 54,000 |
| `broad` | 68 and 125,000 | 13 and 51,000 |
| `trail` | 76 and 140,000 | 12 and 57,000 |
| `smith` with everything | 87 and 145,000 | 15 and 62,000 |
| `sport` | 70 and 124,000 | 15 and 51,000 |
| roof off | 181 and 148,000 | 13 and 68,000 |

Those count her shadow, which is 2 of the calls and 8,000 to 12,000 of the triangles (it was 41,000 for the car as found). With the lamps up it is one call and 3,000 triangles more.

**The same car.** `scripts/runs/road_car.js` dresses her in the garage, drives her out, compares the two dot by dot from the road's own camera, and looks whether the garage's car is as it was when she is home. Of 329,160 dots, 200 to 1,000 differ by more than 8 of 255 behind her, and at most 17 by more than 64: single dots along the outlines and the joints, and the soft edge of the shadow. From three metres off, at the front wheel, where the road's camera never is, it is up to 1,400 and 50.

A change of parts costs about 0.4 seconds of work (on a machine without a graphics chip). The garage does it 2.5 ms a frame once the valley is made (`lay` in `src/labs/garageLab.ts`), and only what is left of it is done as she drives out.

### How the light falls on her

`src/car/carLight.ts` has what her washes are mixed from, and `DRAWN` in `src/car/touge.ts` lays them on, in the garage and on the road alike. There is no picture in it: all is worked out from which way a place looks and where on her it is.

- **Her form:** warm in the sun, cool out of it, lighter above, and the ground's own colour on her lower panels (`uCarGround`). The end of the land runs along her shoulders as one crisp pale line, which moves as she turns.
- **Shade:** she takes the sun's shadows of everything but herself. Each place asks for the shadow where the line from it to the sun leaves the box she fits in (`BOX`). A part that reaches further out than that box would throw a shadow on her: make the box larger.
- **What is what:** `aGlass` says it for each corner, 0 for paint and plain colours, 1 for glass, 2 for metal (`STUFF` in `maker/sheet.ts`). For flat colours it is `metal` in `carFlat`.
- **The dark under her** is a mesh of its own (`road_shade`), always there on the road, and never in the garage. `road_car.js` hides it when it compares.
- **Lanterns:** `src/valley/dress.ts` tells `lanternsHang` where they hang. The nearest shines on her as she goes by.

### What she does to the road

`src/car/underfoot.ts` asks a few times a second what lies under her, and gives it to the rest: the dust (`dust.ts`: puffs, stones and leaves, one mesh and one call), the marks of a slide or a hard stop (`tracks.ts`), the splashes (`splash.ts`), and her lamps (`lamps.ts`, in the valley without the real beam, because a lamp that comes on makes every paint there is anew). `GROUND` in it has the colour of each kind of ground and how much dust it gives. If `terrainSkin.ts` gives a road another colour, change it there too.

### The new sheet's prompts

Attach `art/reference/car/sheet.jpg`. Two images, the second asked for in the same chat as the first.

```text
Draw a technical model sheet of ONE car, for a game. It will be turned into a 3D model, so accuracy and agreement between the views matter more than a beautiful composition.

The attached picture shows the car's DESIGN only: keep its layout (long bonnet, fastback roof, closed pop-up headlamps, four round tail lamps, low wing on two posts, five-spoke wheels, twin exhaust on the right). Do NOT copy its drawing style. It is a cartoon, and this must not be.

STYLE
Clean anime LINE ART of a machine, as in the design sheets animators work from for a serious Japanese street-racing series of the 1990s. Real proportions and precise construction by someone who knows cars. NOT cute, NOT rounded like a toy, NOT chibi.
- Every line is thin, crisp, unbroken and dark: a slightly heavier line round the outside of the car, a finer one for panel gaps (doors, bonnet, boot, bumpers, headlamp lids, fuel flap), windows, lamps and creases. No sketchy, doubled or fading lines, and no hatching.
- Every line is a real edge or gap of the car. No lines for shine or shadow.
- Flat, even colour between the lines: NO painted shadows, NO highlights, NO reflections, NO gradients. The game adds all light itself.

THE CAR
An original Japanese rear-wheel-drive sports coupe of about 1990, NOT a copy of any real car.
- Low, lean and taut. A crisp shoulder line runs from the headlamp to the tail lamp, with a second, fainter crease low on the doors. Slightly flared wheel arches with a clean rolled edge.
- Real size: 4.40 m long, 1.73 m wide without mirrors, 1.28 m tall, 2.55 m between the wheels' centres. Wheels with their tyres are 0.62 m across, with low tyres and little gap under the arch.
- Slim roof pillars, thin black window rubbers, flush door handles, small door mirrors on the doors.
- Body in one plain deep red all over. Glass one flat, nearly black blue-grey. Tyres dark grey. Wheels plain silver. Lamps clearly drawn, with their inner rings and lenses.
- Ordinary road car with a small front lip and low side sills. No wide body kit, stripes, stickers, badges, letters or numbers. Blank number plates. Nobody inside.

LAYOUT
One square image, 4096 x 4096 (or the largest you can make), with exactly SIX drawings, in two columns and three rows: FIVE of the same car and ONE of its wheel:
- Top left: LEFT side, nose pointing LEFT. Top right: RIGHT side, nose pointing RIGHT.
- Middle left: straight from ABOVE, nose pointing LEFT. Middle right: one WHEEL alone, seen square from outside, large.
- Bottom left: FRONT. Bottom right: BACK.
The five drawings of the car are all at exactly the SAME scale: the side views and the view from above are equally long, and the front and back are as tall as the side views.

RULES
- Every view is flat and square on (orthographic): no perspective, no three-quarter view, no tilt.
- Doors, bonnet, boot and headlamps closed. Front wheels straight.
- Plain pure white background (#FFFFFF). NO ground, NO shadow under the car, NO divider lines, NO borders, NO text, NO labels. Nothing is cut off and nothing touches.

Return one finished image.
```

Then, in the same chat:

```text
Now draw the SAME car, with nothing about it changed, as FOUR three-quarter views in one square image of the same size, two rows and two columns, all at one scale:
- Top left: from the front left corner. Top right: from the front right corner.
- Bottom left: from the back left corner. Bottom right: from the back right corner.
The camera is at the height of the door handles, far away, so there is almost no perspective. Same clean line art, same flat even colour, no shadows, no reflections, plain white background, no text.
Return one finished image.
```

For a squarer car, nearer the middle of the 1980s, add to the first: "Make the body boxier: flat panels, straight lines, a squarer cabin and a blunt nose."

## The first sheet's prompt

Attach the hero's style sheet (evolution's `public/assets/reference/outfits/hero_start/sheet.png`).

```text
Draw a model sheet of ONE car, for a game. It will be turned into a 3D game model by software, so accuracy and consistency between the views matter more than a beautiful composition.

The attached picture is ONLY a style reference. Copy its style: anime cel-shaded look, clean dark ink outlines, flat colour areas with one soft shadow tone. Do NOT draw the boy, his clothes or any person.

THE CAR
A Japanese sports coupe from the middle of the 1990s, as a young man who loves cars would have dreamed of owning: low, wide, smooth and fast-looking, rear-wheel drive, two doors. An original design that belongs to that time, NOT a copy of any real car.

IT MUST HAVE
- A long bonnet and a short tail, with the cabin set well back.
- A smooth, rounded body with soft curves and no sharp creases, as cars of the 1990s were shaped.
- A low roof that runs back in one long curve into a sloping rear window and a short boot lid: a fastback.
- A low, smooth nose with pop-up headlamps, CLOSED, so the bonnet's front is clean; a wide, low air opening in the front bumper with one small round lamp at each end of it.
- At the back: four round tail lamps, two on each side, and a low wing on two short posts across the boot lid.
- Wide wheel arches filled by the wheels; four identical alloy wheels with five thick spokes; low side sills.
- Two exhaust pipes side by side under the rear bumper, on the right.
- One plain body colour, a warm red, all over; dark tinted glass; black tyres; silver wheels.

IT MUST NOT HAVE
- Any maker's badge, logo, name, lettering, numbers or stickers. The number plates are blank.
- Racing stripes, a roll cage, a roof scoop, a huge wing or a wide body kit: it is a road car.
- A driver, passengers, or anything inside that can be seen through the glass.
- Open doors, an open bonnet, raised headlamps or turned front wheels.
- Shine spots, reflections of sky or ground, chrome glare or strong shadows: the game adds its own light.

LAYOUT
One square image, 2048 x 2048, with exactly FOUR drawings of the same car in a grid of two rows and two columns:
- Top left: seen from the FRONT.
- Top right: seen from the BACK.
- Bottom left: its LEFT side, nose pointing LEFT.
- Bottom right: its RIGHT side, nose pointing RIGHT.
All four at exactly the same scale, each centred in its own quarter, standing on its wheels. Wide empty white space round each. Nothing is cut off and the drawings do not touch.

HOW EACH VIEW MUST LOOK
It is the same car in all four: the same shape, lamps, wing, wheels and colour. Only the direction we see it from changes. The camera is level with the middle of the car and exactly straight on: no three-quarter view, no view from above or below, no perspective.

RULES
- Soft, even light from the front.
- Plain pure white background (#FFFFFF).
- NO ground, NO shadows under the car, NO divider lines, NO borders, NO text, NO labels.

Return one finished image.
```

To lean it toward one car of that family, one line in the same chat: "Keep everything exactly the same, but make the body rounder and heavier, with a taller wing", or "... lower and lighter, with a smaller cabin", or "... boxier, with a squarer cabin and nose".
