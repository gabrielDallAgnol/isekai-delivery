# The car

24 December 2026. What exists of the game's car so far: a drawn model sheet, and a first car built from it in code, which the labs drive. A free stand-in ([credits.md](credits.md)) is kept beside it: `&car=standin` in a lab's address shows that one.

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
- **Its proportions**, with the height made equal: 3.14 times as long as it is tall, and 1.42 times as wide with the mirrors. At 4.4 m long that is 1.40 m tall and about 1.8 m wide without the mirrors.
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

## The 3D generator, not yet used

The owner's way of making shapes is image-to-3D (Hunyuan3D-2mv, as in evolution). `tools/image_to_3d.sh art/reference/car scratch/car/shape_white.glb` sends the front, back and left views and saves the shape. On 24 December 2026 it could not be run from the cloud session: a guest's free runs were used up for that address ("You have exceeded your ZeroGPU runs limit"), and it asks for a Hugging Face token. It runs on the owner's own computer, where evolution's tool has saved his key, or in a cloud session once a token is saved as a network secret for `tencent-hunyuan3d-2mv.hf.space`.

Before a shape made that way goes into the game: the licence of Hunyuan3D 2.0 and 2.1 says it does not apply in the European Union, the United Kingdom or South Korea ([research/reuse-from-evolution.md](research/reuse-from-evolution.md)). A generated shape would also need its wheels cut away and its paint laid on, which the code-built car already has.

## The prompt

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
