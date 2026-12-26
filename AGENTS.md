# For agents working on this repository

What the game is and where everything lies: [README.md](README.md). Each part has its own page in `docs/`.

## Measure the car, do not guess

There is a test bench that drives the game's real cars with no world built. Use it before and after any change to how a car drives, what a part does, what a part costs, or what time a job allows, and say what the numbers were.

| Question | Run |
|---|---|
| How fast is each car, found and with parts | `npm run bench -- cars` |
| What is each part worth, and is one too weak | `npm run bench -- parts` |
| Does the car do what the hands asked: slides started, kept, thrown across and ended, going right round, corners, with every part and ECU preset | `npm run bench -- handling` |
| How long does each job take, and which marks are fair | `npm run bench -- jobs` |
| The same for the eight roads to drive well: their clock and their slides ([docs/courses.md](docs/courses.md)) | `npm run bench -- courses` |
| Look at it, compare two cars, try numbers, drive the road | `npm run dev`, then `/?bench` |
| Are the day's deliveries fair, paid as the others are, and all different ([docs/garage.md](docs/garage.md)) | the line at the top of `scripts/runs/valley_board.js` |
| Does the bench still agree with the real game | the line at the top of `scripts/runs/bench_check.js` |
| Feel or test the driving by itself, on empty ground with nothing loaded | `npm run dev`, then `/?flat` |
| Does a tap start a slide with real keys and thumbs, does it swing across, does the car go right round | the line at the top of `scripts/runs/tap.js` |
| Street handling on open ground | `node --experimental-strip-types --no-warnings scripts/runs/street.mjs` |

- Test driving on `?flat`, not in the built town: it is empty, opens at once, and a run takes seconds. Use the town only for what needs it (walls, people, jobs).
- How it measures, and what it cannot know: [docs/bench.md](docs/bench.md).
- Parts and jobs are in `src/garage/goods.ts`, cars in `src/car/cars.ts`, how a car drives in `src/car/labDrive.ts`.
- After a road, a building or a door has moved: `npm run bench -- roads`.
- A new kind of part needs its test in `MEANT_FOR` (`src/bench/reports.ts`).

## What a player has is kept in one way

Anything kept for the player goes through `keepText` and `readKept` (`src/safe.ts`), so that it has its copies and is in the save code; a setting is one object in `src/garage/settings.ts`; and a file that the game fetches by itself has what is in it as a part of its name, or two versions could mix. All three: [docs/keep.md](docs/keep.md).

## Before a change is done

`npm run build` checks the types and builds. The game's whole loop is played by the line at the top of `scripts/runs/loop.js`, and the way out of the garage is timed by `scripts/runs/way.js`. The town of before (`?world=town`) has its own: `scripts/runs/world.js`. The car is drawn on the road from other meshes than in the garage ([docs/car.md](docs/car.md#the-car-on-the-road)): after a new part, paint or wheel, or anything new that is put on her, `scripts/runs/road_car.js` says whether the two still look the same.

What stands at the doors and in the streets belongs to a district with a file of its own: [docs/valley-districts.md](docs/valley-districts.md) says how one is dressed. After a change to one: the line at the top of `scripts/runs/valley_district.js`.

What is seen to change at speed (shadows that begin, trees that become others) is found by the line at the top of `scripts/runs/valley_steady.js`: run it after a change to what decides when a thing is shown, which shape of it, or where shadows are drawn.

What a frame asks of a phone's graphics chip cannot be timed here, but it can be counted: the line at the top of `scripts/runs/valley_pixels.js` says for the ten heaviest places how many calls and triangles go into the picture and into the sun's shadows, and how many times each dot is painted, and by what. The ground is the dearest of it for each dot: after a change to its shader (`src/valley/terrainSkin.ts`), the line at the top of `scripts/runs/ground_looks.js` counts how many times it looks into a picture.

Whatever is made for the valley is made in steps of a few milliseconds (`src/valley/pace.ts`), because it is made behind the garage while somebody is using it: `npm run play -- "?valley&quality=low&pace=4" run=scripts/runs/valley_same.js` says how long the longest step of each part is. What is only numbers or a painted picture is made beside the page by two helpers, with the same code (`src/valley/helper.ts`, whose head says how to add something). `&alone` in the address opens the page without them: `valley_same.js` must give the same numbers both ways, but for the first of `houses` (the edges of a few painted lines are softened a little differently).

After changing a picture in `public/art/garage/`, a house picture, or `src/garage/sheets.ts`: `node scripts/ready_art.mjs`, and add what it made in `public/art/ready/`. The build says when it was forgotten ([docs/garage.md](docs/garage.md)).
