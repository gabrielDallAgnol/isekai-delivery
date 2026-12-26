# Roads to drive well

Eight of the valley's roads begin and end between two tall lanterns. Whoever drives through the first pair is on one: a clock runs, slides are counted, and one's own best run drives ahead. There is nobody else on the road, nothing to accept and nothing to cancel. Turning off ends it.

| Road | Name in the code | Metres | Clock: three marks, two, one | Slide: three marks, two, one |
|---|---|---|---|---|
| The silver grass round | `grass` | 2,411 | 1:16 / 1:26 / 1:47 | 500 / 350 / 150 |
| The long streets | `avenue` | 1,626 | 0:51 / 0:58 / 1:13 | 480 / 350 / 150 |
| The headland and the dunes | `headland` | 1,518 | 0:47 / 0:53 / 1:06 | 1,500 / 1,100 / 550 |
| The maple hairpins | `maple` | 1,661 | 0:56 / 1:03 / 1:19 | 3,000 / 2,200 / 1,300 |
| The shrine touge, down | `shrine_down` | 2,225 | 1:13 / 1:22 / 1:43 | 9,000 / 5,000 / 3,200 |
| The shrine touge, up | `shrine_up` | 2,225 | 1:13 / 1:22 / 1:43 | 7,500 / 5,000 / 3,200 |
| The cloud road | `cloud` | 1,214 | 0:40 / 0:45 / 0:56 | 2,000 / 1,600 / 800 |
| Round the white mountain | `mountain` | 4,782 | 2:13 / 2:30 / 3:08 | 5,600 / 2,600 / 1,000 |

Which roads they are and what they ask for is one list, `src/valley/coursesList.ts`. The two ways along the shrine touge share their lanterns.

## What happens

- **The start.** The lanterns that begin a road are lit, by day too, and stand on both sides at its edge with two lines of red earth across the road between them (white chalk could not be told from pale sand or from snow). Going through them forward at 3 m/s or more begins a run; going through the other way, or in reverse, does not. While a run is on only its last pair is bright. In the streets there is no room beside the road, so there they stand at the walls.
- **The line** under the page's buttons says the time, how far one is ahead of or behind the ghost, and the slides. An open slide stands there in orange until it is kept or lost. The small map shows the road in red.
- **The end.** A small paper with time, slide, best and marks lies beside the car for 14 seconds, in the upper left corner whichever way the phone is held, and does not have to be closed. On a round that goes on it is narrower and gone after 5. **Again** (T on keys, Y on a gamepad while the paper is up, or the round arrow in the line at any time) puts the car 44 m before the lanterns, already rolling. Whatever was run down stands there again.
- **It is over** when another of the eight is begun beside it, 2.5 seconds after leaving the road's side by 9 m, after 14 seconds without coming on, after 40 m back, or when the map takes the car away. Being put back on the road (R) does not end it; the clock runs on.
- **The ghost** is the best time's, the best slide's, or none: the button under More. The first run already leaves one. It is blue, because by day the roads are pale and a white one could not be seen on them. It waits at the lanterns, goes when he goes, fades within a few metres of the car and of the eye, and rolls on out through the last lanterns.
- **The list** beside the map: "Roads to drive well", with bests and marks. Pressing one shows the road in red on the map; "Be there now" puts the car before its start.

**With something in hand it is quiet.** The lanterns are dark and nothing counts. A delivery has a line, a clock and marks of its own, and two clocks at once would be read for one another; "again" could not be offered either, for the load would stay behind. On the way to *fetch* a load nothing can be lost yet, so there it counts. Taking a job in the middle of a run ends the run.

## What a slide is worth

`src/valley/coursesSlide.ts`. Angle times speed times the length of road, all three at once.

- Only where the road bends, and only with the tail out of the bend. On a straight nothing counts, so weaving earns nothing there. Swinging the tail across between two bends keeps the slide open for three quarters of a second, and for no more than 60 m without a bend.
- Only road that is covered for the first time. Circles are worth nothing.
- Each further bend without straightening makes the whole slide worth half as much again, up to three times.
- Going past a post or a wall's corner within 0.9 m of the car, tail out, is 60 more, once for each. That is for the long streets: the roads in the hills have no post beside a bend, and fences are none.
- Touching something, or going right round, loses the open slide. What is kept already stays.

## What a mark pays

Once for each mark, into the tin: ¥800, 1,200 and 2,000 for the clock, ¥1,500, 2,500 and 4,000 for the slide. All 48 together are ¥96,000. Whoever gets three at once is paid for all three. A repeat pays nothing. Playing `?valley` without a garage there is no tin, and nothing is said about money.

## What is kept

`isekai-valley-roads` in the browser, apart from the garage's save, so an old save is not touched. For each road the best time, the best slide and the marks; they are in the save code and its copies ([keep.md](keep.md)). The run of each lies apart, in `isekai-valley-runs`, and stays on the phone, because a code that is copied by hand must not grow by a hundred kilobytes: place, turn and slip ten times a second in 8 bytes a moment (`src/valley/coursesTape.ts`). The cloud road is 384 moments in 4 KB; the mountain, the longest, some 14 KB; everything, both ghosts on all eight roads, some 110 KB. If the browser has no room left the figures are kept without the runs, and a garage brought from another phone has its marks and no ghosts until the next run.

## How the marks were set

`npm run bench -- courses` drives all eight with the test bench's drivers, with no world built. In the found car, seconds and points:

| Road | careful | steady | quick | best | slides: fair | good | master | who only weaves |
|---|---|---|---|---|---|---|---|---|
| grass | 167.1 | 78.6 | 73.4 | 71.6 | 154 | 256 | 543 | 330 |
| avenue | 108.5 | 51.1 | 49.3 | 48.5 | 167 | 281 | 539 | 337 |
| headland | 102.3 | 47.0 | 44.8 | 44.0 | 749 | 1,306 | 1,608 | 159 |
| maple | 108.6 | 57.4 | 53.3 | 52.5 | 2,071 | 2,381 | 3,804 | 1,182 |
| shrine_down | 144.5 | 77.7 | 71.5 | 68.6 | 4,743 | 5,751 | 10,314 | 1,527 |
| shrine_up | 144.7 | 78.0 | 71.5 | 68.4 | 5,502 | 6,199 | 8,056 | 1,371 |
| cloud | 79.1 | 40.9 | 38.3 | 37.5 | 1,004 | 1,935 | 2,096 | 277 |
| mountain | 310.9 | 128.2 | 126.1 | 125.0 | 1,429 | 2,808 | 6,290 | 341 |

- **The clock:** the three marks are the best driver's time and 6, 20 and 50 in a hundred more. *Quick* gets three marks everywhere; *steady*, an ordinary good drive, two (three on the mountain). *Careful* never goes over 60 km/h and gets none.
- **The slide:** *good* gets two marks on the six roads in the hills and by the sea, *fair* one (two on the shrine road up), *master* three everywhere.
- **Who only weaves** swings the tail from side to side the whole way, bends included. On those six that is under the first mark. The grass round and the long streets have only three to five bends that count, and there the bench's *good* driver hardly slides at all: he has ten metres of it in a street corner. Whoever swings her about the whole way slides more of those corners than he does and comes to some 335 points. So the second mark stands at 350 there, over the one who weaves, and *good* gets one mark on these two.
- **With parts on the car** (stage 3, the same drivers): the clock's three marks are a gift. *Steady* gets all three on every road, *quick* is a quarter under the first mark, and *careful*, who never goes over 60, still gets none. They were left: they are the found car's, they pay once, and what is left to beat then is one's own ghost. The slide's marks are as hard as before: *fair* gets one or two everywhere, *good* one to three, *master* three on six of the eight and two on two. The bench's sliders come to a bend as fast as the car they sit in goes round it sideways; when they drove every car as if it were the one found, *fair* lost his marks in the full one, and that was the driver and not the car.
- The bench knows the roads but not what stands on them. In the built valley the quick driver's time on the cloud road is the bench's to a tenth of a second. On the grass round, the white mountain and in the long streets carts and stacks of wood stand in the way, which the bench's drivers do not see and run down; a slide is lost by that, and a player steers round them.

## Checking it

| Question | Run |
|---|---|
| Which marks are fair | `npm run bench -- courses` |
| Does all of it work on the real page | the line at the top of `scripts/runs/courses.js`: it says "All checks hold." or what is wrong |
| What does a road come to in the built valley | the same run with `&road=maple` |

After a road, a bend or a fence of one of the eight has moved, or the car drives otherwise: both.

## Where everything is

| File in `src/valley/` | What it does |
|---|---|
| `courses.ts` | begins, ends, again, pays; tells the others |
| `coursesList.ts` | the eight roads and their marks |
| `coursesLine.ts` | a road as a line of points two metres apart, with its bends and shoulders |
| `coursesRun.ts`, `coursesSlide.ts` | one run: the clock, the way, the slides. The bench uses the same |
| `coursesTape.ts`, `coursesKept.ts` | a run packed, and what is kept |
| `coursesLights.ts` | the poles, lanterns and the lines between them: two calls for all there are |
| `coursesGhost.ts` | the blue car: two calls (one when it is more than 24 m off), no shadow |
| `coursesPaper.ts` | the line, the paper and the list beside the map |

The bench's sliding drivers are in `src/bench/courses.ts`.

**What it costs.** Laying the eight roads out while the garage is used takes 25 steps, by themselves 7 ms at the longest and 26 in all. In the whole game `scripts/runs/way.js` gave 29 ms for the longest step of everything here, on a machine with five others at work, as long as the car's own. In the picture, the lanterns are at most three calls more and the ghost two, 8,000 triangles at most. The heaviest places found on a run, with the ghost ahead: the hairpin of the cloud road from which one sees the whole valley, 168 calls and 317,000 triangles, and the great avenue before the city gate, 170 calls and 440,000 triangles (432,000 of them without the ghost). Both are pictures in which the wide shadows are drawn anew, which is every 22 m; those between have some 30 calls less. (The far sights of the valley were 28 of the cloud road's calls and are one: `landmarksFar.ts`.)
