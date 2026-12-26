# The test bench

Drives the game's own cars with no world built, and says what comes out: how fast each car is, what each part is worth, and how long each job takes. For four questions: is this car or part too strong or too weak, what would another number do, does the car do what the hands asked, and what time makes a mission hard.

| How | What |
|---|---|
| `npm run dev`, then `/?bench` | The page: **Drive** (two cars on one road, replayed from above, with their speed and the gap between them), **Parts** (what each is worth, and its numbers to change and try), **Handling** (whether a tap starts a slide, whether it lives through a correction, how it ends, how much room a corner takes, for every part and preset), **Missions** (who can do what in how long, and the marks) |
| `npm run bench` | The same as tables in the terminal, in about 20 seconds. `-- cars`, `-- parts`, `-- handling`, `-- jobs` or `-- courses` (the eight roads to drive well, [courses.md](courses.md)) for one of them, and `drift` after it for the drift handling |
| `npm run bench -- streets` | The two sideways deliveries, slid through the valley's recorded streets forty-five times in each car ([below](#in-the-streets-with-every-part)). `streets all` adds each part alone and each ECU preset (four minutes); `streets record` records the streets again, after something in them has moved |
| `npm run bench -- page out.html` | The page as one file that opens anywhere, a phone included |
| `npm run bench -- roads` | Records the game's roads again (needs a browser; about ten seconds) |

Nothing on the page changes the game. Numbers tried there are copied with a button and put into `src/garage/goods.ts` by hand.

## How it measures

Four things. The first three are what the big games do too:

1. **A test pad** (`src/bench/pad.ts`). The same short tests for every car: 0 to 50 and 0 to 100, 60 to 120, top speed, 100 to rest, cornering at three speeds, how soon it answers the wheel, one handbrake slide, nitro if there is any, and how much of a knock reaches the load.
2. **One driver on the same roads** (`src/bench/driver.ts`). He learns the car on the pad, draws a line that cuts the bends, works out how fast each place can be taken, and drives the real drive model down it with pedals and steering.
3. **A rating** (`src/bench/reports.ts`). His times on three roads (the loop round the town, the real pass, the red gate to the far inn) against the coupe as it was found, which is 100. A car that takes nine tenths of its time is 111. A difference under 0.2 is noise.
4. **What the hands ask** (`src/bench/handling.ts`). The first three say how fast a car is, and a car can be fast and still not do as it is told. So: sixty taps of the handbrake of every length, before, with and after the steering; twenty-seven corrections in the middle of a slide; the steering let go; right angles at two speeds, on grip and sliding; one tap of a key at speed; the steering thrown over in a slide; and the handbrake held until the car goes right round. All with keys, which are the hardest hands: everything or nothing.

The parts, the ECU, the turbo and the pay are the game's own modules, so a number changed in the game is changed here. The roads are recorded from the built town into `src/bench/roads.json`. The command says so when the files that lay the town out have changed since; if a road, a building or a door moved, record them again.

## Does it tell the truth

`scripts/runs/bench_check.js` puts the bench's driver in the real game, from the garage's gate to the door, and reads the player's own clock. On 25 December 2026:

| Job, driver, car | In the game | On the bench |
|---|---|---|
| Hot buns, quick, as found | 15.55 s | 15.57 s |
| Wet indigo, steady, as found | 16.90 s | 16.94 s |
| Lamp oil, quick, every part at stage 3 | 13.92 s | 13.97 s |
| Tofu through the stream, careful, as found | 36.30 s | 36.46 s |

What it does not know:

- **Three of the four drivers are guesses.** Careful, steady and quick are shares of what the car can do, and no real player has been timed. **Drive it yourself** on the page times a person by the same clock and says which driver they are nearest to; a few people's times (there is a button to copy them) are what `SKILLS` in `src/bench/driver.ts` should be set by.
- **He never slides on purpose**, in the times and the rating. "Best possible" is the best by grip. Somebody who drifts well may beat it where a bend is tight.
- **His roads are empty.** In the game people and carts can be in the way.
- **Whether it is fun.** The handling tests say that the car obeys, and not how that feels. That takes a person.
- **It does not judge the town's sideways jobs**, which are paid by their slides, or whether a brewer's stall comes down. The valley's two have a test of their own, `-- streets`.

## What it says now, and what was changed by it (25 December 2026)

| Car | Rating | 0 to 100 | Top speed | Hot buns, best possible | Parts cost |
|---|---|---|---|---|---|
| As found | 100.0 | 3.9 s | 140 km/h | 15.1 s | 0 |
| Every part at stage 1 | 108.6 | 3.0 s | 150 km/h | 13.8 s | 72,000 |
| Stage 2 | 115.8 | 2.5 s | 162 km/h | 13.0 s | 171,000 |
| Stage 3 | 122.7 | 2.1 s | 178 km/h | 12.3 s | 347,000 |

It said three things the first time it was run, and the owner had all three put right:

| What it said | Then | Now |
|---|---|---|
| **The differential can hardly be felt.** A slide this much deeper at each stage; and what the last is worth | 1.9, 3.7, 5.5%; 0.4 | 13.5, 17.7, 25.8%; 1.1 |
| **The turbo is the dearest part and is worth a third of the engine.** What each stage is worth | 0.7, 1.1, 1.5 | 1.6, 2.7, 3.2 (the engine: 1.5, 3.1, 4.8) |
| **Hot food is no race.** The buns' marks | 24, 32, 42 s | 16, 19, 23 s |

The dumplings' marks go by how far it is (`marksFor` in `src/garage/errands.ts`), and are now 6, 7 and 9 seconds where they were 11, 15 and 20.

Nitro became a [part](garage.md#upgrades-better-plainly) the same day, and the car as found has none. So the car as found is slower than it was on a road where it used to burn it (the buns took 14.5 s at best), and its three stages are worth 2.3, 4.2 and 5.2: more than any other part, and the dearest. The rating's driver uses it when the car has it.

Still flagged by the bench, and left alone: the first weight stage (3,000 yen) can hardly be felt.

Fair marks are 1.06, 1.2 and 1.5 times the best possible time, which are the shares Trackmania starts from for gold, silver and bronze.

### The handling, the same evening

The owner drove it: "when I tap to drift and go sideways the car come back straight. Some time it does not turn properly." The handling tests were written to see that, and then to see it gone. What was changed is in [town.md](town.md#a-tap-is-a-drift).

| The car as found | Before | Now |
|---|---|---|
| Taps that start a slide | 55% | 100% |
| Slides that live through a correction | 22% | 100% |
| From the tap to sideways | 0.55 s | 0.34 s |
| Most the tail swings out | 47° | 33° |
| Angle the steering commands in a slide | none | 15° |
| Straight again after letting go | 0.51 s | 0.69 s |
| How hard it snaps straight | 108°/s | 89°/s |
| Room for a street corner at 50 km/h, on grip | 26.6 m | 17.5 m |
| Room for a right angle at 80 km/h, on grip | 43.7 m | 38.5 m |
| The same, sliding | 41.5 m | 28.7 m |
| Turned by one tap of a key | 5.8° | 7.2° |

It also showed what the parts were doing. **A stronger engine or turbo made the car run wide**: the street corner took 29.8 m with the best engine and 35.9 with the best turbo, because the power went on pushing with the wheel held over. They now take 17.5 and 18.5. Every part and preset starts and keeps a slide as well as the car as found does; how deep the slide is, and how sharply it turns, is what they change.

`scripts/runs/tap.js` asks the same of the page itself, with real key and finger events, at three speeds each: keys, a thumb that flicks the stick to the handbrake and back, a thumb that lifts and comes down on the handbrake. It runs on [empty ground](#empty-ground). When it was written, with the four pedals there were then, a short tap started a slide in none of its twelve; now it does in every one.

What it cost: a tap of a key turns the car a little more, most of all with the Sideways preset (11.6°), and the best car still comes out of a slide harder (124°/s) than the car as found.

### Across, and right round

The same day the owner asked for a slide that can be thrown to the other side with the steering alone, and for a car that can go right round. Three tests were added, and what was built is in [town.md](town.md#across-and-right-round).

| The car as found | Before | Now |
|---|---|---|
| From one slide into the other, no second tap | never: it straightened | 0.87 s |
| Right round and driving on, handbrake held 0.9 s at 65 km/h | never: 31° at most | 1.80 s |
| Speed left after that | | 73% |

Every part and ECU preset can do both: 0.87 to 0.95 s across, 1.76 to 1.84 s round, 65 to 73% of the speed left. The other handling numbers, the lap times and the job times did not move. `tap.js` does both in the game too, by keys and by thumb, at three speeds.

### Friction

The owner felt "too little friction". Three tests were added (`after turn`, `bites`, `costs`), and what was changed is in [town.md](town.md#friction).

| The car as found | Before | Now |
|---|---|---|
| What the tyres take off, side on | 0.29 g | 0.61 g |
| What two seconds of a slide at 80 km/h cost | 0.06 g | 0.13 g |
| Speed after the slide of `-- cars` | 69 km/h | 57 km/h |
| How much further its way turns once the steering is let go, on grip | 25° | 17° |
| Most the tail steps out on its own | 10° | 7° |
| Turned by one tap of a key | 7.2° | 6.7° |
| Speed left after going right round at 65 km/h | 73% | 40% |
| The pass, the bench's own driver | 69.2 s | 68.3 s |

The job times moved by a tenth or two of a second and the marks are still the fair ones.

### A free tail

The owner asked for the slide not to be held at an angle for him ([town.md](town.md#a-free-tail)). `steers` measured that hold, and gave way to two tests that ask whether a person can do it himself: a thumb that sees everything 0.2 s late tries to keep the slide at 20, 30 and 40 degrees. `placed` is how far off it is on average, `range` is between the shallowest and the deepest slide it managed.

| The car as found | Held | Free |
|---|---|---|
| Between the shallowest and the deepest slide that thumb can keep | 7° | 15° |
| How far off the chosen angle it is | 6° | 7° |
| Most the tail comes out, steering held right in | 33° | 53° |
| Slides that live through a correction | 100% | 100% |
| Straight again after letting go | 0.68 s | 0.79 s |
| How hard it snaps straight | 87°/s | 133°/s |
| From one slide into the other | 0.90 s | 1.10 s |
| What two seconds of a slide cost, steering held right in | 0.13 g | 0.19 g |
| Room for a right angle at 80 km/h, sliding | 29.0 m | 26.8 m |

Every part and preset starts every slide; with On rails and with Hairpins one correction in 27 now ends it. Grip driving, the ratings and the job times did not move: the bench's driver does not slide.

### Momentum

The owner found that a drift lost its speed and was hard to keep, and that a car sliding backwards turned right round when the gas went down with the steering straight ([town.md](town.md#momentum-and-going-where-it-points)). `backwards` was added for the second.

| The car as found | Before | Now |
|---|---|---|
| Turned by the gas, sliding backwards, steering straight | 204° | 23° (the turning it still had) |
| What two seconds of a slide cost, steering held right in | 0.19 g | 0.09 g |
| Speed after the slide of `-- cars` | 52 km/h | 63 km/h |
| Straight again after letting go | 0.79 s | 0.94 s |
| How hard it snaps straight | 133°/s | 120°/s |
| Room for a right angle at 80 km/h, sliding | 26.8 m | 28.3 m |

With every part one correction in 27 now ends the slide, and two with On rails. Grip driving, ratings and job times did not move.

### In the streets, with every part

On 26 December 2026 the umbrellas and the letter were driven at each stage of parts by one who slides, and the more was bought the worse he did: eight to ten slides in the car as found, none to seven in the full one. Two things were behind it.

**Most of it was the driver.** He came to every corner at 50 km/h with the wheel full over and the gas down, whatever he drove. In the same slide the full car draws its way in some 2 m/s² harder, so from the same hands it turned a metre or two tighter and went into the inside of the corner. A person does not drive like that. `src/bench/streetSlider.ts` learns on open ground how hard his car draws round at which angle, looks how much room each corner has, comes to it as fast as this car can go round it sideways, and holds the angle that takes him round, a tenth of a second late, by thumb or by keys.

**The rest was the steering box.** By thumb the full car was then as good as the one found. By keys it was not, and of all the parts it was the steering alone: its quicker answer worked in the slide too, where the wheels follow the car by themselves, so that every tap of a key had nearly twice its force. It now works for as long as the tyres hold, and fades as they let go (`steer` in `src/car/labDrive.ts`). The two-way differential, which had been made sharper against the same trouble, needs less of that.

The mean of forty-five goes at each: slides that count (six are there to be had with the umbrellas, five with the letter), by thumb and by keys, and all four together:

| | Umbrellas, thumb | Letter, thumb | Umbrellas, keys | Letter, keys | Together | Before |
|---|---|---|---|---|---|---|
| As found | 5.1 | 4.5 | 4.1 | 3.8 | 17.6 | 17.6 |
| Every part at stage 1 | 5.6 | 4.6 | 3.9 | 3.4 | 17.5 | 16.9 |
| Stage 2 | 5.6 | 4.8 | 4.1 | 3.7 | 18.2 | 16.9 |
| Stage 3 | 5.3 | 4.7 | 3.9 | 3.7 | 17.6 | 15.8 |

The full car does it two or three seconds sooner and brings more of the load home whole. One part alone gives 16.6 (suspension) to 19.2 (tyres). A preset on the full car gives 17.5 to 18.6, and On rails, which is made not to slide, 14.7. A difference under half a slide is noise.

What it cost: the car as found did not change in any figure of `-- cars` or `-- handling`. The full car rates 124.5 (it was 125.0), corners at 80 km/h with 2.16 g (2.19), takes 2.08 s to 100 (2.07) and has the same top speed. Its slide goes deeper, 59° for 54°, and it comes straight harder, 135°/s for 118. The owner's dial for how fast it answers does as before on grip, and above the middle no longer acts in a slide.

**Who still comes in at fifty with the wheel full over** hits the inside of a corner in the full car (`&by=crude` in `scripts/runs/valley_jobs.js`): more grip turns tighter from the same hands, and that was left, because it is what the tyres are bought for.

## Empty ground

The owner: "for the tests is better if you use a clean environment with no assets". `?flat` (`src/labs/flatLab.ts`) is that: the game's own car, hands, camera and dial on a chequered plain, with a car made of boxes that draws its line on the ground, a row of posts to weave through and a ring of them to slide round. Nothing is loaded, so it opens at once and a run of `tap.js` takes a second or two. The driving is tried and tested there. The built world is for what only it can say: walls, crowds, the jobs, and `bench_check.js`, which asks whether the two agree.

`&stage=3` puts every part on; `&open` leaves the posts out.

## To add

| What | How |
|---|---|
| A car | Its line in `src/car/cars.ts`. `tune` says how it drives before parts, against the coupe: `tune: { push: 1.2, rear: 0.9 }` is a fifth more engine and a tail that lets go sooner. It is then in the page's lists and in `npm run bench -- cars`. The Parts and Missions tabs measure the first car only |
| A part, or a stage's numbers | `KINDS` in `src/garage/goods.ts`. A new kind also needs its test in `MEANT_FOR` (`src/bench/reports.ts`) |
| A job or an errand | As [garage.md](garage.md) says, then `npm run bench -- roads`. It is left out, and the command says so, until its way has been recorded |
| A new thing in the streets of the umbrellas or the letter | `npm run bench -- streets record`, then `-- streets` |
| A road to rate cars on | `RATED` in `src/bench/roads.ts`. All ratings change with it |
