# The car

24 December 2026. What exists of the game's car so far: a drawn model sheet. The car in the labs is a free stand-in ([credits.md](credits.md)) wearing the sheet's red.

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

## Not done yet

Turning the sheet into a 3D car. Two ways are open and neither is tried:

1. **The owner's pipeline:** the four views through image-to-3D, cleaned in Blender, saved with the stand-in's part names (`Body`, `Wheel_FL` and so on) so it drops into the labs. The risk is known: image-to-3D does cars worst, and its licence needs settling ([research/reuse-from-evolution.md](research/reuse-from-evolution.md)).
2. **A body built in code that wears the drawings**, as the house's painted shell wears its walls ([house-look-test.md](house-look-test.md)): the side view gives the outline, the front view gives the cross-section, and each drawing is laid on the side it shows. It would look exactly like the sheet from its four sides and be a guess in between. Wheels would be real and round.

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
