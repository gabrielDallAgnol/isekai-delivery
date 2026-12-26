# isekai-delivery

**Play it:** https://gabrieldallagnol.github.io/isekai-delivery/ (whatever is on `main`, built by `.github/workflows/pages.yml`)

A web game, at its start. A man dies under the 1990s Japanese coupe he never finished and is allowed to keep working on it, on one condition: the car must carry things for people, on the roads of a feudal valley that never knew wheels. He delivers by day and comes home to his garage every dusk.

"Isekai Delivery" is a working title. The page with no switch in its address is the game: the garage, and through its roller door the new valley, 4.5 by 4.5 km. The town of before, with its people, their errands and the watch, waits behind `?world=town` until the people are built properly. Beside the game there is a concept, and the labs each thing was tried in.

```bash
npm install
npm run dev          # then open http://127.0.0.1:5174/ (the game), /?town (the town on its own), or /?house (the house look test)
```

| Tool | Where | What it shows | Its doc |
|---|---|---|---|
| The town | `?town` (`&seed=7`, `&quality=low`) | A whole post town to drive through, every building put together from the one drawn wall sheet and the one thatch square | [docs/town.md](docs/town.md) |
| The game | the page with no switch, or `?garage` (`&fresh`, `&quality=low`) | Home is the garage; its roller door opens on the valley, which is made while the car is still being looked at, so that the way out takes a second and a half. Eleven deliveries on the computer (careful, sideways, against the clock, trouble), five near by and six that open one after another further out: the load is fetched where a kite flies over it and brought to a real door; the pay is counted at home, and spent on upgrades, an ECU, body kits, paint, wheels, glow and things for the room | [docs/garage.md](docs/garage.md#the-door-opens-on-the-new-valley) |
| The game with the town of before | `?world=town` | The same garage with the old pass and town outside: six jobs, errands from people who wave at their doors, the watch | [docs/garage.md](docs/garage.md#one-world-25-december-2026) |
| The game's loop, from a command | the line at the top of `scripts/runs/loop.js`; how long the way out takes: `scripts/runs/way.js` | A job from the computer, out, its load fetched and handed in, home under the red gate, paid. It says what was wrong, if anything | [docs/garage.md](docs/garage.md#the-door-opens-on-the-new-valley) |
| The save, and playing without the net | the line at the top of `scripts/runs/keep.mjs` | Breaks the save in many ways, carries it by a save code, cuts the net, puts up a new version while somebody plays | [docs/keep.md](docs/keep.md) |
| The loop in the town of before | the line at the top of `scripts/runs/world.js` (and `scripts/runs/roam.js` for no job) | On a phone's upright page: a job from the computer, down the pass to its door, an errand from somebody in the street, home, paid. Prints the seconds, the pay and what the town was doing; pictures in `scratch/shots/world_*.jpg` | [docs/garage.md](docs/garage.md#one-world-25-december-2026) |
| Empty ground | `?flat` (`&stage=3`, `&open`) | The car, the hands and the dial on a bare plain with nothing loaded: to feel and to test the driving by itself | [docs/bench.md](docs/bench.md#empty-ground) |
| The test bench | `?bench`, or `npm run bench` for tables in the terminal | How fast each car is, what every part is worth, whether the car does what the hands asked, and how long each job takes, with no world built: two cars compared on one road, parts' numbers to change and try, marks for the jobs against the clock, and the road to drive yourself from above | [docs/bench.md](docs/bench.md) |
| Street handling, measured | `node --experimental-strip-types --no-warnings scripts/runs/street.mjs` | How fast the car goes, stops, turns and drifts, in a second and with no page | [docs/town.md](docs/town.md#street-handling) |
| Things to break | `?town&proving` | In place of the town, a yard with rows of barrels, a fence, one of each small thing, two shops and a shed, to drive through and see broken | [docs/town.md](docs/town.md#things-break) |
| The people of the town | `?people` (`&who=porter`, `&standins`); in the town itself, `&people=0` leaves them out | Every kind of person who lives on the town's walkways, in each of its poses from the front and from behind: the owner's drawing where there is one, a stand-in drawn in code where there is not | [docs/people.md](docs/people.md) |
| The animals and the traffic | in the town and on the real pass; `&animals=0` leaves them out | Hens in the farmyards, pack horses and ox carts at a walk on the roads, a dog at a door: all stand-ins drawn in code until the owner draws their four sheets | [docs/animals.md](docs/animals.md) |
| The valley by itself | `?valley` (`&quality=low`, `&hour=evening\|night\|morning\|passes`, `&season=autumn`, `&at=x,z,degrees`) | The game's valley with no garage: every road, the city, the white mountain, six lookouts, one stretch finished. Lookouts, hidden places and short cuts are found by driving there. Tap the map to mark a place and see the way to it; from the mark's box, or the list beside the map, the car can be put there at once; the readout copies its numbers | [docs/valley-plan.md](docs/valley-plan.md) |
| One district of it, looked over | `npm run play -- "?valley&quality=low&district=harbour" size=844x390 run=scripts/runs/valley_district.js` (`&shots` for pictures) | What stands wrongly at its doors and in its streets, whether any of it comes too late, and the heaviest frame on each of its roads | [docs/valley-districts.md](docs/valley-districts.md) |
| Its land and its roads, checked | `node scripts/bake_valley.mjs`; `npm run play -- "?valley&quality=low&without=terrain,water&blind" run=scripts/runs/valley_roads.js` | The first makes `public/land/valley.json` from the plan and refuses roads too steep or ends that do not meet; the second drives every road and lists what is wrong, dull or tight | [docs/valley-plan.md](docs/valley-plan.md) |
| A real pass | `?pass`, or the town's **real pass** button | 1.6 km of a real Japanese mountain road on the real shape of its hills, to see whether real land is good to drift on | [docs/real-pass.md](docs/real-pass.md) |
| The house look test | `?house` (`?house=scene`, `&standins`, `&quality=low`, `&car=built`) | One drawn farmhouse four ways beside the car: a generated shape, a painted shell, a cut-out, a painted scene. To judge whether buildings can be drawn pictures | [docs/house-look-test.md](docs/house-look-test.md) |
| Play from a command | `npm run play -- "?house" run=scripts/runs/house.js` | A lab with no window: set views saved in `scratch/shots/`, frame times | The top of `scripts/play.mjs` |
| Cut a car's model sheet | `python3 tools/slice_car_sheet.py art/reference/car/sheet.jpg` | The sheet's four views, cut apart and brought to one scale | [docs/car.md](docs/car.md) |
| Build the car | `python3 tools/build_car.py` (`--shape <file>` for a body from a generated shape; `--peek` to see its paint) | The car as a model, painted from its four drawn views, with wheels that turn | [docs/car.md](docs/car.md) |
| Build for a phone or any plain host | `npm run build:portable` (`-- dist-portable garage` for one that opens the garage) | The page in `dist-portable/`, runnable from any folder: every address relative, and each model packed as text in a `.glb.json` file, because some hosts (a Claude artifact is one) will not serve a `.glb` to a page | `scripts/portable.mjs` |
| Fetch a real pass | `python3 tools/real_pass.py` (`--peek` to see the land and the road) | A real road's line and the real land round it, from open data, as `public/land/usui.json` | [docs/real-pass.md](docs/real-pass.md) |
| Build a house | `python3 tools/build_house.py` (`--peek` to see how the drawing was fitted) | A house as a model: a generated shape, made small and painted with the one drawing it was made from | [docs/house-look-test.md](docs/house-look-test.md#the-generated-house) |
| Image to 3D | `tools/image_to_3d.sh art/reference/car scratch/car/shape_white.glb` | A 3D shape from drawn views, by an outside service. Needs a Hugging Face key | [docs/car.md](docs/car.md) |

- [docs/concept.md](docs/concept.md): the proposed concept, what to build first, and the decisions still open
- [docs/next.md](docs/next.md): what comes next, in which order, and what waits for the owner
- [docs/look.md](docs/look.md): why the road looked flat, what it should look like, and how it is judged
- [docs/valley-plan.md](docs/valley-plan.md): how the painted map of the whole valley becomes the real one, step by step, and the pictures it needs
- [docs/design-review.md](docs/design-review.md): how the concept was argued, and what was checked
- [docs/house-look-test.md](docs/house-look-test.md): the lab, the pictures it needs and their prompts, and what the first drawings showed
- [docs/car.md](docs/car.md): the car's model sheet, its prompt, and the car built from it
- [docs/credits.md](docs/credits.md): everything not made for this repository, and on what terms
- [docs/courses.md](docs/courses.md): the eight roads to drive well: their lanterns, the clock and the slide, the ghost, what a mark pays, and how the marks were set
- [docs/garage.md](docs/garage.md): the garage, the jobs, the upgrades and the ECU and what each does to a slide, everything the car can wear, how to add to it, and the prompts for its pictures
- [docs/keep.md](docs/keep.md): the settings, the save and its copies, the save code, the home screen, and playing without the net: how it is switched off for good
- [docs/bench.md](docs/bench.md): the test bench, how it measures, how near it is to the game, and what it said first
- [docs/town.md](docs/town.md): the town and its valley, how one wall sheet becomes a hundred buildings, and two prompts for drawings that would add the most
- [docs/people.md](docs/people.md): the people of the town and the walkways they keep to ([docs/town.md](docs/town.md#walkways-and-people) has those), what a person is in this game, the eight sheets to draw and their prompts, and what is left for the town's watch
- [docs/people-plan.md](docs/people-plan.md): the plan for the valley's people, which is on paper only, with the first sheet to draw; [docs/people-prompts.md](docs/people-prompts.md): the other nine
- [docs/research/](docs/research/): the research behind the concept, and [real places and games to learn from](docs/research/real-places-and-games.md) (whether real cities can be used, and what to take from other games)

Where things are: `src/look/` is how the world is drawn (brought over from the `evolution` repo), `src/car/` the car, how it drives (it can be slid: [docs/town.md](docs/town.md), "The drive") and its dust, `src/garage/` the garage and its deliveries, `src/bench/` the test bench, `src/labs/` every lab, `public/art/` drawn pictures the labs load, `art/reference/` drawings that models are made from, `public/models/` models.
