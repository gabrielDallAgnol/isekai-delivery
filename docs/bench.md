# The test bench

Drives the game's own cars with no world built, and says what comes out: how fast each car is, what each part is worth, and how long each job takes. For three questions: is this car or part too strong or too weak, what would another number do, and what time makes a mission hard.

| How | What |
|---|---|
| `npm run dev`, then `/?bench` | The page: **Drive** (two cars on one road, replayed from above, with their speed and the gap between them), **Parts** (what each is worth, and its numbers to change and try), **Missions** (who can do what in how long, and the marks) |
| `npm run bench` | The same as tables in the terminal, in about 15 seconds. `-- cars`, `-- parts` or `-- jobs` for one of them, and `drift` after it for the drift handling |
| `npm run bench -- page out.html` | The page as one file that opens anywhere, a phone included |
| `npm run bench -- roads` | Records the game's roads again (needs a browser; about ten seconds) |

Nothing on the page changes the game. Numbers tried there are copied with a button and put into `src/garage/goods.ts` by hand.

## How it measures

Three things, which are what the big games do too:

1. **A test pad** (`src/bench/pad.ts`). The same short tests for every car: 0 to 50 and 0 to 100, 60 to 120, top speed, 100 to rest, cornering at three speeds, how soon it answers the wheel, one handbrake slide, nitro if there is any, and how much of a knock reaches the load.
2. **One driver on the same roads** (`src/bench/driver.ts`). He learns the car on the pad, draws a line that cuts the bends, works out how fast each place can be taken, and drives the real drive model down it with pedals and steering.
3. **A rating** (`src/bench/reports.ts`). His times on three roads (the loop round the town, the real pass, the red gate to the far inn) against the coupe as it was found, which is 100. A car that takes nine tenths of its time is 111. A difference under 0.2 is noise.

The parts, the ECU, the turbo and the pay are the game's own modules, so a number changed in the game is changed here. The roads are recorded from the built town into `src/bench/roads.json`. The command says so when the files that lay the town out have changed since; if a road, a building or a door moved, record them again.

## Does it tell the truth

`scripts/runs/bench_check.js` puts the bench's driver in the real game, from the garage's gate to the door, and reads the player's own clock. On 25 December 2026:

| Job, driver, car | In the game | On the bench |
|---|---|---|
| Hot buns, quick, as found | 15.70 s | 15.71 s |
| Wet indigo, steady, as found | 17.67 s | 17.71 s |
| Lamp oil, quick, every part at stage 3 | 14.60 s | 14.62 s |
| Tofu through the stream, careful, as found | 36.37 s | 36.56 s |

What it does not know:

- **Three of the four drivers are guesses.** Careful, steady and quick are shares of what the car can do, and no real player has been timed. **Drive it yourself** on the page times a person by the same clock and says which driver they are nearest to; a few people's times (there is a button to copy them) are what `SKILLS` in `src/bench/driver.ts` should be set by.
- **He never slides on purpose.** "Best possible" is the best by grip. Somebody who drifts well may beat it where a bend is tight.
- **His roads are empty.** In the game people and carts can be in the way.
- **It does not judge a sideways job**, which is paid by its slides, or whether a brewer's stall comes down.

## What it says now, and what was changed by it (25 December 2026)

| Car | Rating | 0 to 100 | Top speed | Hot buns, best possible | Parts cost |
|---|---|---|---|---|---|
| As found | 100.0 | 3.9 s | 140 km/h | 15.1 s | 0 |
| Every part at stage 1 | 108.2 | 3.0 s | 150 km/h | 13.8 s | 72,000 |
| Stage 2 | 115.5 | 2.5 s | 162 km/h | 13.0 s | 171,000 |
| Stage 3 | 122.3 | 2.1 s | 178 km/h | 12.3 s | 347,000 |

It said three things the first time it was run, and the owner had all three put right:

| What it said | Then | Now |
|---|---|---|
| **The differential can hardly be felt.** A slide this much deeper at each stage; and what the last is worth | 1.9, 3.7, 5.5%; 0.4 | 6.0, 10.3, 13.9%; 1.0 |
| **The turbo is the dearest part and is worth a third of the engine.** What each stage is worth | 0.7, 1.1, 1.5 | 1.5, 2.6, 3.5 (the engine: 1.5, 3.0, 4.2) |
| **Hot food is no race.** The buns' marks | 24, 32, 42 s | 16, 19, 23 s |

The dumplings' marks go by how far it is (`marksFor` in `src/garage/errands.ts`), and are now 6, 7 and 9 seconds where they were 11, 15 and 20.

Nitro became a [part](garage.md#upgrades-better-plainly) the same day, and the car as found has none. So the car as found is slower than it was on a road where it used to burn it (the buns took 14.5 s at best), and its three stages are worth 2.4, 4.1 and 5.6: more than any other part, and the dearest. The rating's driver uses it when the car has it.

Still flagged by the bench, and left alone: the first weight stage (3,000 yen) can hardly be felt.

Fair marks are 1.06, 1.2 and 1.5 times the best possible time, which are the shares Trackmania starts from for gold, silver and bronze.

## To add

| What | How |
|---|---|
| A car | Its line in `src/car/cars.ts`. `tune` says how it drives before parts, against the coupe: `tune: { push: 1.2, rear: 0.9 }` is a fifth more engine and a tail that lets go sooner. It is then in the page's lists and in `npm run bench -- cars`. The Parts and Missions tabs measure the first car only |
| A part, or a stage's numbers | `KINDS` in `src/garage/goods.ts`. A new kind also needs its test in `MEANT_FOR` (`src/bench/reports.ts`) |
| A job or an errand | As [garage.md](garage.md) says, then `npm run bench -- roads`. It is left out, and the command says so, until its way has been recorded |
| A road to rate cars on | `RATED` in `src/bench/roads.ts`. All ratings change with it |
