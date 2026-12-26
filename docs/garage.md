# The garage

24 December 2026. Home: a small garage in present-day Japan, where the car is kept, tuned and painted, and where the work comes in on an old computer. Its roller door is the crossing: driving out through it arrives under the red gate on the pass, and driving back up through the red gate comes home. The owner asked for "NFS customization style", with his mechanic "on current world Japan", missions that arrive "as a computer mission where he get money to be able to tune his car more", and "something similar" to the painted house "so it can decorate and everything".

The owner played the first slice the same day and changed its direction: parts should simply be better, with "some kind of ECU configuration where you can fine-tune it" afterwards, "with some presets, but also you can customize every part of the handling"; the garage should be seen wider; and there should be "the most customizations we can make": wheels, neons, spoilers, body kits, heights, with more cars to come. This page describes what stands now. Where [docs/concept.md](concept.md) says that every fitting has a cost, the owner's newer word is the rule.

The room, the parts, all 48 decorations, and the page's signs and shelf are the owner's pictures; the wheels are stand-ins made in code until they are drawn: [the prompts](#the-prompts) are at the end.

**25 December 2026, at night.** The owner asked for "an open world kind of", for "the deliveries, which means the races", and for "the NPCs there alive. And the interactions and everything". The other side of the roller door is now the whole valley with everyone in it, and this page is the game. [One world](#one-world-25-december-2026) says what changed; the loop, the jobs and the pay below are as they stand after it.

## The door opens on the new valley

The owner, December 2026: "yes, connect the garage to the new valley", and "also make a better pre loading so the exit is quicker and make it instant if possible". What stands below about the loop, the jobs and the people is the town of before: it is all still there, with `?world=town` in the address, and comes back when its people are built properly.

**The loop now**

1. **The computer** has the valley's deliveries: five near by, and six further out that open one after another as others are done, with a sentence that says what opens the next (`src/garage/work.ts` makes its rows from `src/valley/jobsList.ts`). Taking one does not put it on the roof: its load waits in the valley.
2. **Drive.** The car turns to the door while the door flies up, pulls away by itself, and comes out under the red gate.
3. **The load** has a kite over it. Stopping in the ring ropes it on, and the clock waits until the car has driven off: turning round in a narrow street costs nothing. The small map shows the way there and then the way to the door, along the roads. The valley's own Jobs button still takes any of them, from anywhere.
4. **Home** is standing still under the red gate, or the Garage button. Driving through the gate is only driving: the road goes on south. With a load on the roof only the button takes one home, and it asks first: the load is left behind, and its job stays taken.
5. **Or on to the next.** The paper names one more and says how far off its load is. Next leads there; it carries nobody off, and Jobs still can.
6. **Paid at home**, as before. The first good delivery of the tea bowls, the eel and the umbrellas each brings a keepsake.

**One long round (26 December 2026).** The whole of it was played by the bench's drivers on a phone's page, with taps for the buttons: an ordinary one, a quick one, and one who errs, who steers the wrong way now and then, brakes late and stops to look at the map. Going home by road after every delivery it had been 34 minutes for the eleven, and a third of that was driving home over the same streets; the further ones opened in an order that crossed the valley each time, and paid less for a minute than those next door. Now each begins near where the last one ends, and going on from one to the next is 20 to 22 minutes, with a new one to be had every minute or two until all are open, after about ten.

| | Whole trip | Pays | For a minute | Before |
|---|---|---|---|---|
| Tea bowls | 1:40 | ¥14,000 | ¥8,400 | ¥8,400 |
| Eel | 1:30 | ¥15,000 | ¥10,000 | ¥12,000 |
| Umbrellas | 2:25 | ¥22,000 | ¥9,100 | ¥7,500 |
| Room for the pickles | 1:57 | ¥18,000 | ¥9,200 | ¥10,300 |
| Ice | 2:42 | ¥24,000 | ¥8,900 | ¥9,600 |
| The storm | 3:44 | ¥37,000 | ¥9,900 | ¥7,500 |
| The candle | 3:04 | ¥32,000 | ¥10,400 | ¥7,200 |
| The loud letter | 3:13 | ¥31,000 | ¥9,600 | ¥6,500 |
| Eggs | 4:15 | ¥42,000 | ¥9,900 | ¥5,700 |
| The carp | 3:48 | ¥39,000 | ¥10,300 | ¥6,800 |
| The rake | 4:49 | ¥49,000 | ¥10,200 | ¥8,300 |

A whole trip is out of the garage, to the load, to its door and home by road, by the ordinary driver in a car with the first parts in it; the pay is for the best mark with nothing knocked. Knocks take less off than they did, because what a bend taken a little wide cost was more than the difference between two marks.

**The second time (26 December 2026).** The price is for the whole trip, so it is paid in full to whoever makes the whole trip: the first time in any case, and after that whenever he has come to the load by himself, out of the garage or from another delivery. "Again" on the paper and "Take me there" under Jobs put the car at the load and leave out the longer half: that pays 15% of what the run was worth and all of what it was better than the best so far (`paysAgain` in `src/valley/jobsList.ts`). Before that, the eggs done four times over with "Again" paid ¥153,600 in three minutes; now each such run pays about ¥4,000 to 6,000. Whatever an earlier run has knocked over stands there again when a delivery begins.

**What there is still to find** is said on the large map: how much is left in each part of the valley, and one sentence about the next of it, as somebody who lives there might put it. There is no mark for it. A lookout pays ¥2,500, a hidden place ¥4,000, and the last find of a district ¥8,000 on top (`src/valley/found.ts`): about ¥115,000 in all, since a minute of looking has to be worth something beside a minute of delivering.

**A gift that was put off** with "Later" is an orange mark with a number in the Garage, at the place where it would go. When several came at once, one leads on to the next.

**Somebody new is told one thing at a time**, in one box under the amber line (`lead` in `src/valley/jobs.ts`): how the car is driven until the pedal has been found, then to follow the orange line on the small map, then to stop in the ring. At the first job for slides it is how a slide is done, and that side of the stick shines until there was a clean one. News comes before all of it. The first papers say that the money is his at home; there the first money points at Car, which opens on the parts until one has been bought, with a price on each that can be paid for.

**Put me back** is among the buttons on the road only when the car is off the road, or stands and pushes. The panel of numbers (pictures a second, things drawn) is under More with `&frames` in the address, and always in `?valley`.

**Kept, or not.** With the game open twice, each page hears of what was earned and bought in the other (`src/kept.ts`). A browser that keeps nothing is played in just as well, and it is said once, at home.

The car is the one that stands in the garage: its parts, its turbo, its springs under the load, its paint, and the ECU, which can be opened on the road under More.

**Why the way out is quick**

- What is only numbers or a painted picture is made beside the page, by two helpers on other cores of the phone, from the first moment the page is there (`src/valley/helper.ts`). First they cut up the garage's own sheets, so the garage itself is there sooner. Then they work out the valley: its houses, its ground, its woods and its map.
- The helpers run the same code as the page. If there are none (an old phone, a host that allows none, or one that dies on the way), the page makes everything itself. So nothing is kept in a file that could be out of date, and nothing is missing without them. `&alone` opens the page without helpers, to compare.
- The valley is asked for as soon as the garage is seen, and put together behind it (`src/garage/way.ts`). Everything that makes it can be left lying every few milliseconds (`src/valley/pace.ts`), and takes only what each picture has left over: less while a finger is on the page, more when nothing moves.
- Its shaders are asked for part by part, as soon as there is a part, so that the graphics chip is at work on the first while the last is still being made.
- When it stands, every kind of thing is drawn once in a corner of the picture that the garage then covers (`src/valley/ready.ts`), so that the graphics chip has it all before the car comes out. The view through the door is drawn beforehand, too.
- Pressed before it is ready, the car turns at once and stands at the shut door, and the rest is made at full speed. A device whose pictures are slow then gives the valley a share of that slowness, and draws the garage less often: at the shut door nothing moves any more.

| Measured here, on four slow cores with no graphics chip | Before the helpers | Now |
|---|---|---|
| From opening the page to the garage | 5.4 s | 4.3 s |
| From opening the page to the road, with Drive pressed at once | 21.5 s | 16.5 s |
| From opening the page until the valley is ready, with the garage left alone | 44 to 57 s | 22 to 28 s |
| The page's own code from opening it to the road | 9.4 s | 4.4 s |
| Drive to the road once the valley is ready, by the game's own clock | 1.4 s | 1.4 s |
| The longest step of making the valley's parts, on the page | 5 to 15 ms, now and then 26 | the same |
| The longest step of drawing things for the first time | 45 to 85 ms | 40 to 85 ms |

The first three and the last were timed on a machine nearly quiet, the old build and the new one by turns. What is left between the garage and the open door is nearly all the graphics chip's work, which is done by the processor here: a phone's own figure is not known. A phone has not been measured yet. The run is `scripts/runs/way.js` (with `&soon` for whoever presses Drive at once), the whole loop `scripts/runs/loop.js`. On the valley's own page `__LAB__.valley.beside` says how long the helpers took over each thing.

**Less to fetch, and in the right order (26 December 2026)**

- The garage's sheets are cut up **before** the game is built, and packed closer, with no difference that can be seen: `public/art/ready/`, made by `node scripts/ready_art.mjs`. **Run it again after changing a picture in `public/art/garage/`, the houses' two pictures, or the code that cuts them** (`src/garage/sheets.ts`). If it was forgotten nothing breaks: the build sees that the list does not fit any more, says so, and the page cuts the pictures up itself as before, only more slowly. The development server always cuts them itself.
- The page itself asks for the garage's code and first pictures before any script has run (`askedForAtOnce` in `vite.config.ts`). What only the shop shows comes after the garage is there.
- On a slow line the loading page says how much of that has come. The pictures are kept for whoever asks for them (`src/look/readyArt.ts`) and are not preload links: a link's picture that was still on its way when it was asked for failed in Chromium and was fetched a second time, as the large original. The valley's code waits until they are here. At 400 KB a second the garage was there after 13 s where it took 22, at 100 KB a second after 44 where it took 55 (one run each, in this machine's Chromium).
- A helper is given up after 15 s without a word, but only once it has said its first: until then its file may still be on its way.
- The valley's shaders are made once and not twice, 69 programs instead of 104: the picture seen through the door is drawn on the page itself.
- The car's photograph for the shop is taken when the garage has been seen, and the chip no longer keeps a copy of every picture for a reader that is only there in tests.

| The built page on a phone's settings, processor slowed four times, 6 Mbit/s and 0.1 s to the host, nothing kept from before, Drive pressed at once | Before | Now |
|---|---|---|
| Over the network, all in all | 8.5 MB | 5.9 MB |
| To the garage | 15.2 s | 7.8 s |
| To the road | 37.0 s | 27.5 s |
| To the garage at 1.6 Mbit/s | 46.8 s | 22.5 s |

Timed one after the other on a machine shared with others. Two more pairs, when it was busier, gave 23.4 and 12.4 s to the garage, and without the slowing 16.8 and 10.9 s. A second visit asks the host once for each file and gets none of them again. (Since 26 December there is a service worker, for playing without the net: [keep.md](keep.md).)

**Shorter pieces, an earlier door, less to hold (26 December 2026, at night)**

- The car is made while the pictures are still coming, its own panels cut one at a time, and thinned by a helper (`src/car/thinBeside.ts`). The numbers its skin is asked for lie in plain lists.
- When the valley stands, everything small is handed to the chip together, and only one thing of each paint is drawn by itself (`src/valley/ready.ts`).
- The door does not wait for what lies more than 70 m behind the car. That is made on the way, beginning a second and a half after the car is out (`isBehind` in `src/valley/part.ts`). The pictures at the gate, a little further on, turned round and on the way back are the same as before, to within 2 of 255 at any dot.
- Out on the road the shop's pictures are let go of, and a small one stands in for the garage's room. Both come back while the picture is dark on the way home (`letGo` and `bringBack` in `src/garage/art.ts`, `rest` and `wake` in `src/garage/home.ts`).
- The ground reads its turf, its earth, its loose stones and its tufts only where a dot can show them (`src/valley/terrainSkin.ts`).

| The built page on a phone's settings, processor slowed four times, 6 Mbit/s, Drive pressed at once, the middle one of three | Before | Now |
|---|---|---|
| To the garage | 7.0 s | 6.5 s |
| The longest piece of work before it is seen | 2.4 s | 0.57 s |
| From Drive to the road | 17.6 s | 14.5 s |
| The same with nothing drawn, which is the page's own work alone (the mean of two) | 7.9 s | 5.9 s |
| Pictures kept by the page on the road | 150 MB | 62 MB |
| Pictures kept by the chip on the road | 118 MB | 72 MB |

Timed by turns on a nearly quiet machine, with no graphics chip: a real phone has still not been measured.

**Pressed at once, he waits only for what he will see (26 December 2026, before morning)**

- The view through the door is drawn in the page's own corner before the garage covers it, and copied (`throughTheDoor` in `src/valley/valley.ts`). On a picture of its own, whose edges are not softened, the chip had to make every shader of the valley ready a second time: 3.4 s in one piece here. Only the part of the view with the door is drawn, and it is sharper for it.
- While the car stands at the shut door (`wanted` in `src/valley/pace.ts`) only what is seen from the gate is drawn once before the door goes up. The rest has its turn one by one while the door flies up and the car rolls out, and what is still left then on the road, one in every ninth frame (`src/valley/ready.ts`).
- The garage is not drawn again while the car stands still there and nothing has been drawn on the page (`stands` in `src/garage/way.ts`).
- On the way out the clock is kept when a picture was late, up to 0.3 s. A slow phone used to lengthen the roll out of the door.
- The page's plates and papers are packed beside the page (`fileOf` in `src/garage/skin.ts`).

| The built page, slowed four times, 6 Mbit/s, Drive pressed at once, by turns, on a machine two to three times as busy as it has cores | Before | Now |
|---|---|---|
| From Drive to the road, four pairs | 23.5, 47.7, 24.4, 28.5 s | 13.7, 16.4, 15.3, 22.1 s |
| Processor time from Drive to the road, the page and the chip's part together | 35 to 48 s | 20 to 23 s |
| The page's own thread until the garage is there, three pairs | 5.9, 4.7, 5.1 s | 5.1, 4.3, 4.7 s |

The seconds are longer than in the tables above because the machine was busier, so compare them only with each other. What is left before the door is mostly the chip making some thirty shaders ready, which is the processor's work here: a phone's own figure is still not known.

**On the road**: the car driven over every road for 15 minutes of game time, 38 km, leaves nothing behind (memory, shapes, pictures and shaders stay where they were after the first minute). A dot of the picture is shaded 1.2 to 1.7 times, since what is near is drawn first. More than half of all shading is the ground's (`src/valley/terrainSkin.ts`): whoever wants a phone to work less begins there.

### The day's board (26 December 2026)

After the eleven there was no reason to drive. Now there are five deliveries more every day, the same five for everybody, and others tomorrow. They open one after another, after the fourth, fifth, seventh, ninth and eleventh delivery of any kind, and stand above the written ones on the computer and in the list on the road. Whoever has done all five is asked once more, if he likes: one more lies under the flat stone at the gate, and when that is done another, for as long as he cares to.

**What one is made of.** A load with its words (`src/valley/boardLoads.ts`), one of the ways it goes, and the doors on that way with a line of their own (`src/valley/boardPlaces.ts`). A load is judged as the written ones are: whole, level, against the clock, sideways, or by what is brought down; and there is one new sort with **two doors**, where half of it is left at the first (stop in the ring, as anywhere), and it goes on to the second. A few have to go **past a place** first, under the thousand gates or round the headland. Some are for the evening. Four are **rare**, about one a week: they pay a third more, and three of them bring a season along for as long as they are on the roof, with everything that season does to the road.

**The five for all five.** Doing the whole board brings one thing for the garage that is not his yet, up to ¥20,000 in the shop, named on the board beforehand; when he has all of those it is ¥15,000 (`src/garage/dayGift.ts`). Nothing counts days, nothing has to be done on two of them running, and a day that was left out has taken nothing away.

**Nothing about a day is kept but what was done.** A delivery's name says all there is to know: `day:20813:plates:potter>steaminn`. So one that was on the roof at midnight is still there, counts for its own day, and is paid. A clock that is set back shows the earlier day as it was left. The results are kept with the others (`isekai-valley-jobs`); of more than sixty the oldest go, and only their number stays. One of the day's is paid in full once; done again it pays 15%, and what was done better.

**The marks and the pay are measured.** `scripts/runs/valley_board.js` with `&measure` sends the bench's drivers down every way there is, on the page's own car, along the roads as the map shows them and round whatever stands in them. Against the clock the three marks are the quick, the ordinary and the careful one's, with the same few percent more as the written ones have. Whole and level have the usual shares, and a bell an eighth later than one who never goes over 60 and slows down for every crest. Sideways it is what the better of two sliders comes to, one who takes only the corners and one who swings her on the straights as well: never more than five, nor closer together than one in 230 m. What is to be brought down is two thirds of what the greediest of three did, since it is luck, too, what a cart takes with it. The pay is by the minute of the whole trip, out of the gate, to the load, to its door and home, by the ordinary driver.

| The board in figures | |
|---|---|
| Loads, places, ways | 64, 58, 167; every way was driven for real, by the drivers of its sort |
| Loads by how they are judged | 11 whole, 9 level, 12 against the clock, 11 sideways, 8 with two doors, 13 by what is brought down |
| How long a way is | 0.5 to 3.2 km, half of them under 1.35 km; the rare one from the sea 5 km |
| Pay for a minute of the whole trip | ¥8,900 to ¥9,800, a rare one a third more; the written ones by the table above ¥8,400 to ¥10,400 |
| 365 days from 26 December 2026 | no place twice in a day or on two days running, no load twice in a week; 60 rare ones, 154 for the evening |
| Where the 1,825 begin | post town and city 364, springs 308, samurai and moat 269, coast 267, harbour 253, hills 215, temples 149 |

A way whose slides could not be had, or with too little in it to break, is not on the board: about thirty were tried and thrown out. Of 32 days running, one delivery each was driven again for real: every one gave all three marks to one of the drivers, and against the clock two to the ordinary one and one to the careful one.

**The days are dealt beforehand**, for two years, after which they come round again (`src/valley/boardDays.ts`, written by `scripts/deal_board.mjs`): five different sorts out of six, from five of the seven districts, no place twice; no load again within a week, and none of yesterday's places; at most two evenings and one rare one.

**To add to it**: a load, or a way of one, is some lines in `boardLoads.ts`; a door is one in `boardPlaces.ts`, with about where it is. Then `&measure&new`, `node scripts/deal_board.mjs what_it_said.txt`, and the run without switches, which says "All checks hold." or what is wrong: that every way can be driven and is as long as it was when it was measured, that the pay is in the band of the written ones, 365 days of dealing, the opening of the five, midnight, a clock set back, rubbish in what is kept. `&sample=5` drives some of the coming days for real. `scripts/runs/day_board.js` goes from the garage's list to the gift at home. After a road or a door has moved, or the car drives otherwise, it is measured again.

## Running it

- `npm run dev`, then `http://127.0.0.1:5174/`. Since 25 December 2026 the page with no switch in its address is the game, and the garage's page is the game: `?garage` opens the same thing. (`#garage` works too, for a host that drops the `?`.) The town on its own, with a lab's buttons, is `?town`.
- `&purse` lets the money tag be tapped for ¥100,000, to try things without earning them. The build made for a phone has it on by itself; **it must come off before the game is given to players**.
- `&fresh` starts with a new save and forgets the old one. `&quality=low` is what a phone gets by itself.
- On a phone held upright: tap Computer, Car or Garage, or the computer, the rack, the car or a hook itself. Slide a thumb along the wall to look along the room, and over the car to turn it on its turntable. On the road it drives as the town does ([docs/town.md](town.md), "The drive").
- For a phone: `npm run build:portable -- dist-portable garage` makes a page that opens the garage by itself, or use the artifact the owner was given. With `touge` after `garage` the car wears the trial look by itself ([car.md](car.md), "Less of a cartoon"), since an artifact's address keeps no switches.
- From a command, with pictures of every step in `scratch/shots/garage_*.jpg`: the line is at the top of `scripts/runs/garage.js`. The whole game's loop, with an errand taken from somebody in the street, in `scratch/shots/world_*.jpg`: the line is at the top of `scripts/runs/world.js`. Out with no job: `scripts/runs/roam.js`. Every page of the shop, and one receipt for all of it, checked to the yen: `scripts/runs/garage_shop.js`. The car opened and shut: `scripts/runs/garage_open.js`. The computer, with both its games played until their prizes are won: `scripts/runs/garage_computer.js`. The night job with everything lit, and the ECU opened on the road: `scripts/runs/garage_night.js`. What parts and dials do, measured: `scripts/runs/garage_parts.js`. The guide picture: `npm run play -- "?garage" run=scripts/runs/garage_guide.js`.

## The loop

1. **The computer** has six jobs on its job board ([the computer](#the-computer-25-december-2026) has more than that). Each is of one kind and is paid for one thing done well, which the board says before the job is taken. Taking one ropes a crate to the car's roof.
2. **Drive out.** The turntable turns the car to face the door, the door rolls up, and the pass can be seen through it, at the hour the job asks for. The driver drives out.
3. **The valley.** The car comes out under the red gate on the pass, in the same world the town's own page drives in: the road down, the town, its people, everything that breaks. The load goes to one real door in the town. A paper kite flies over that door, a tag at the screen's edge says who it is for and how far, and a ring is chalked in the street before the door. Stop in the ring and whoever waits there takes the load, with a line of their own.
4. **More work is found in the street.** A few townspeople at a time stand at their own doors and wave. Stop beside one and their card comes up; take it, and it is delivered and paid like any other, on the spot.
5. **Back** up through the red gate, which now has the garage in it, or straight home with a button.
6. **Paid at home.** What was earned is carried in his pocket and counted into the tin at home. The first load of each of the first three jobs that comes at least 60% whole also brings a keepsake to hang up.

"Drive out" with no job taken is the open valley: the pass, the town, the fields, whoever waves. Nothing is asked and nothing is counted but the trouble made.

| Job | Kind | Whose door | Paid for | Pays at best | Keepsake |
|---|---|---|---|---|---|
| Steep: roof tiles | Careful | Sakichi, the first door inside the town gate | How whole it arrives (clean slides ¥1,000 each, up to four) | ¥14,000 | Straw sandals |
| Night: lamp oil | Careful | The inn on the square, with only the car's own lights | How whole (slides ¥1,200) | ¥16,000 | The watchman's lantern |
| Ford: tofu in water | Careful | The tea house bench on the square, at dusk, through a stream | How whole (slides ¥1,000) | ¥18,000 | A mended tea bowl |
| Wet indigo for the cloth shop | Sideways | The cloth seller, west along the cross street | Clean slides on the way: ¥2,500 each, up to six. ¥3,000 for arriving | ¥18,000 | |
| Hot buns for the inn | Against the clock | The cook at the inn, the far end of the main street | How hot: the clock, and three marks | ¥20,000 | |
| The other brewer's stall | Trouble | The stall on the west side, just south of the crossing | Bringing it down, and nothing else | ¥15,000 | |

### Pay

Every job has **one measure**, and the paper at the top left of the road's page shows that one and no other.

| Kind | The measure on the page | Pay |
|---|---|---|
| Careful | A bar: how whole the load is | The price times how whole it is, plus the clean slides |
| Sideways | A row of marks: clean slides so far | So much for each clean slide, up to the job's number; and a small sum for arriving, by how whole it is |
| Against the clock | The clock, and the mark it still beats | The price times the mark's share, times how whole |
| Trouble | What else has been broken | The whole price when the thing asked for is down, less ¥500 for each point of anything else broken (a barrel is two), and never less than a fifth |

**The clock belongs to hot food only.** The first concept ruled clocks out, and this page used to say that time is looked at nowhere. On 25 December 2026 the owner asked for "the deliveries, which means the races", so one kind of job is now a race against the cooling of its own load, and no other job looks at the time. Its three marks are the receiver's words for the food and not medals: **Burns the tongue** (the whole price), **Steaming** (three quarters), **Warm** (half); after the last it has **Gone cold** (a fifth). For the hot buns they are 32, 40 and 52 seconds, counted from the car coming out under the red gate.

The load is hurt by hitting things, by speed off the road (any of the town's roads and the square count as road), and by going into the ford faster than 7 m/s. The road's own bumps and sliding do not hurt it. A slide is clean when the tail is out by more than 15 degrees for 0.8 seconds at a fair pace, is gathered up again on the road without touching anything, and does not begin where a slide has been paid for before, so turning in circles pays once.

If the town's watch is in the world (it is being built as a part of the world named `watch`), whatever it has fined the driver (a sum in yen: ¥500 for each point of trouble, the price the trouble job docks, and the sum the watch's own card names) comes off what is in his pocket on the way home, then out of the tin, and never below nothing. This is written and has not been seen: the watch was not in the world when this was made.

## One world (25 December 2026)

The owner, before going to sleep: "I want the city better looking. I want more life on it [...] And the idea is to make an open world kind of [...] where you have customizations, you have the garage, you go and make the deliveries, which means the races [...] I want the NPCs there alive. And the interactions and everything."

Until tonight the garage's road built its own bare copy of the land: 220 metres, no people, nothing that breaks. Now `src/garage/road.ts` drives in the world itself (`buildWorld` in `src/world/world.ts`), handed the garage's own dressed car. So the people, what breaks, the trouble count, and the watch and the animals when they arrive, are in every delivery without a line in the garage.

| What | Where | How it works |
|---|---|---|
| The road is the world | `src/garage/road.ts` | The parts' numbers go on `world.drive.tune`; the hour is the world's (`world.setHour`), with the night made over its evening. The Road keeps what the world has not: the ford's stream, the ring, the car's lamps at night, the picture through the roller door, the garage seen in the red gate. The world's drive is wrapped so that a knock to the load, the turbo and the crossing at the gate are counted at every small step |
| A job's door | `src/garage/doors.ts` | A job names a kind of building and which one (`{ building: 'inn', nth: 0 }`), or one of the square's places (`{ spot: 'well' }`). The town is the same town every visit, so it is always the same door |
| The kite | `src/garage/kite.ts` | Flown fifteen metres over the roof of the door a load goes to, on a string that comes down to the door. One colour of paper for each kind of job. A stand-in drawn in code |
| The pointer | `src/garage/pointer.ts` | A tag with a name and the metres. Under the kite when the kite is in sight; at the edge of the free part of the page, with an arrow, when it is not. With no load it points to whoever waves within 130 metres, and otherwise to the red gate and home |
| What a delivery is worth | `src/garage/delivery.ts` | By its kind, as the table under [Pay](#pay) says |
| Errands and their people | `src/garage/errands.ts` (every word), `src/garage/senders.ts`, `src/garage/faces.ts` | Below |
| The trouble marks | `src/town/troubleMarks.ts` | The row of marks that fill, lifted out of the town's page so that both pages show the same thing |

**Why a kite.** A door has to be found from across the town on a phone, with no map. A kite is true to the place and the time, it can fly as high as it needs to without a mast on anybody's roof, and it has a string: from anywhere in the street the eye follows the string down to the door. Far off it is drawn larger than it is, so it never shrinks to nothing.

**Errands: the people who can be talked to.** Three townspeople at a time have something to send. Each stands a step out of their own door, hails the car with their sheet's own fourth pose if it is a wave (and a small jump if it is not), and has a sign of what they hold over their head. Stopping the car within six and a half metres brings up their card: the face cut from their own drawn sheet (the head of the standing figure), a name, the one line they say, the load, who it is for and where, what it pays, and **Take it** or **Leave it**. Taken, the load is roped to the roof and a kite goes up over the other door, where a townsperson stands waiting; they take it with their own pose and a line of thanks, and it is paid into his pocket there. Like everyone in the town they are never hit: whoever the car's body would touch in the next half second is back through their door before then, and they go indoors when the town is uneasy.

There are twelve errands, and every word of them is in `src/garage/errands.ts`, to be rewritten there. Those done least are met first.

| From | The load | To |
|---|---|---|
| Old Tane, the row house inside the south gate | A jar of pickled plums | Oyuki, at the tea house bench |
| Kenta, a child at a farmhouse | A pipe and a tobacco pouch | Grandpa Mosuke, at the well |
| Master Jubei, a shop south of the crossing | Six thin sake cups | The innkeeper, at the far end of the main street |
| Oharu, the row house west along the cross street | A borrowed broom | Okiku, a shop on the main street, east side |
| Goro the porter, the inn south of the crossing | A sack of rice | Farmer Hayashi, the last house west along the cross street |
| A traveller, the inn on the square | A sealed letter | Master Kihei, the merchant's house at the far end of the main street |
| Okiku, a shop on the main street, east side | A mended kite | Shota, a child at the farmhouse far east along the cross street |
| Sakichi, the first house inside the south gate | Twenty eggs in straw | The cook, the inn by the crossing |
| Oshin, the shop by the crossing, east side | A box of hot dumplings (against the clock) | Yohei, the far house west along the cross street |
| Master Tobei, the merchant's house | A ledger, wrapped twice | The clerk, the last shop at the far end of the main street |
| Old Denbei, a farmhouse east along the cross street | A notice, still wet | The board keeper, at the notice board |
| Ohana, a child at a shop east along the cross street | A drawing, rolled up (sideways) | Granny Tane, the row house inside the south gate |

**On a phone held upright, out in the world.**

| What | Where on the page |
|---|---|
| Money, and beside it what is in his pocket | Top left |
| The job's paper: what, for whom, and its one measure | Under the money |
| The trouble marks | Under the paper, only when there is trouble |
| ECU, Go home, Back on road | Top right |
| The pointer | Under the kite; or on the edge of the middle of the page, never in the bottom's middle where the car is |
| The wheel and the stick (`src/input.ts`, `src/car/dial.ts`) | Bottom left and bottom right, as in the town |
| A card (an errand offered, a load received) | The bottom half; the car is held still and the camera moves it into the half that is left |

**What a run showed** (`scripts/runs/world.js`, 390 × 844, low quality, a simple driver who keeps to the middle of the road at no more than 15 m/s and never slides):

| Step | Seconds of driving | What happened |
|---|---|---|
| Hot buns, from the red gate to the inn at the far end of the main street, 389 metres | 29.1 | "Burns the tongue", whole: ¥20,000 |
| To Oharu, who was waving on the cross street | 13.1 | Her card came up when the car stopped beside her |
| Her borrowed broom, to Okiku's shop on the main street | 16.4 | Whole: ¥900, in his pocket on the spot |
| Back up through the red gate | 29.1 | ¥20,900 counted into the tin |

Twenty-nine or thirty of the thirty townspeople a phone gets were out of doors all the way, and no trouble was made. So a job is a minute or two there and back, and an evening's errands a few minutes more. The road from the red gate to the far end of the town is under 400 metres, not the kilometre it feels like. The simple driver beat the best mark of the hot buns by three seconds, so the marks are probably too kind: nobody has yet tried them with a thumb.

**Since the town was opened out and the car made quicker** ([town.md](town.md#street-handling)), the inn is 438 metres from the red gate. The same simple driver takes 31.2 s; one who goes at up to 26 m/s takes 21.6. So the marks for the hot buns are now 24, 32 and 42 seconds (they were 32, 40 and 52), and the simple driver gets the second. The hot dumplings' marks, which go by how far it is, were tightened in the same way. Nobody has tried either with a thumb.

**Set by the test bench, 25 December 2026.** The buns' marks are now 16, 19 and 23 seconds and the dumplings' about 6, 7 and 9, which is 1.06, 1.2 and 1.5 times the best possible in the car as found ([bench.md](bench.md)). A steady driver gets the second mark for the buns, a quick one the first, and the simple driver above arrives with them cold: ¥4,000.

**What it adds to a frame.** In the main street with a job on, on a phone's settings, one frame was 279 draw calls and about 464,000 triangles; with the kite and the senders' signs left out it was 276. So the kite and the signs add three draw calls and a handful of triangles, the ring one more, and nothing here adds a full-screen pass. The four people of this part are drawn with the town's people, in their draw calls. Nothing is made or thrown away while it runs; the page's words are touched only when they change. A desktop's settings were not counted.

**The garage's checks.** `scripts/runs/garage.js` and `scripts/runs/garage_parts.js` were not changed and still pass: the first job still goes down the same road, now to the first door inside the town gate, 245 metres down it and not 220.

### Later

- **A race against another driver or rider.** Left out: there is nobody drawn to race against. It would need a rival with a face and a reason (a post rider, a palanquin crew, the rival brewer's cart), drawn as the watch's riders are, a way for them to keep to the road that is fair to lose to, and a start and an end that are places in the valley.
- A run of every kind of job, one after another, with its numbers. Tonight's run plays the hot buns and one errand; `&job=cloth` and the others are in the run file and have not been run.
- Drawings: the kites, the signs over the senders' heads, the loads themselves. All are stand-ins drawn in code, and no prompts are written yet.
- The sender is often out of the picture while their card is up, because the camera looks along the street. The camera should turn to them.
- The watch's fines (above) want seeing once the watch is in the world.

## Upgrades: better, plainly

Nine kinds, three stages each, from ¥3,000 to ¥58,000; the best of everything comes to ¥347,000. Any stage can be bought at once. A part is still bolted on by hand: hold until a nut bites, let go, hold for the next.

| Kind | Stages | What it gives |
|---|---|---|
| Tyres | Fresh road, soft-shouldered, pass-day | Grip at both ends, and a handbrake to match, so the best tyres still slide |
| Engine | Intake and pipe, hot cams, built | Pull, and top speed |
| Turbo | Small, middling, big | A shove that wakes after a moment, and a little top speed |
| Brakes | Pads, discs, calipers | Stops shorter |
| Suspension | Dampers, matched springs, coilovers | Flatter, and kinder to the load |
| Differential | Tightened, plate, two-way | A slide that can go deeper, and a better pull out of the bend |
| Steering | Bushes, quick rack, rally rack | Answers sooner, turns further. In a slide it leaves the wheels to the hands |
| Weight | Back seat out, stripped, light panels | A little of everything |
| Nitro | Small bottle, big bottle, twin bottles | The burst at the top of the stick (Shift on keys). **The car as found has none** |

**Nitro is bought (25 December 2026).** The owner: turbo "as in the other games should be something unlockable on the shop and has its levels", and of the two things that could mean, it is the NITRO pedal. Until a bottle is on the car there is no pedal, no bar on the dial, and the keys do nothing. A car saved before this has none either, until one is bought.

| | Price | A full tank burns | Push while it burns | Top speed while it burns |
|---|---|---|---|---|
| Small bottle | ¥15,000 | 2.2 s | 5 m/s² | +18% |
| Big bottle (what every car had before) | ¥32,000 | 3 s | 7 m/s² | +28% |
| Twin bottles | ¥58,000 | 4 s | 9 m/s² | +38% |

The bottle lies in the boot, which opens when nitro is chosen. Its place in the garage is the floor at the rack's left end, because the shelves are full. Its picture is a stand-in drawn in code until [prompt 9](#9-the-nitro-bottle) is drawn.

**The differential and the turbo were made stronger the same day**, because the [test bench](bench.md) said that neither was worth its price. The three differentials now deepen a slide by 13, 18 and 26% (they were 2, 4 and 6; street handling was [changed again](town.md#a-tap-is-a-drift) since, which doubled it), and the three turbos shorten 60 to 120 km/h by 18, 34 and 47% (9, 17 and 26).

**The two-way differential gives back what the best tyres take (26 December 2026).** With everything on the car she went sideways later and less far than as she was found (0.40 s and 46° for 0.34 s and 52°), and the third differential was no better than the second. It now lets the nose bite, eases the tail and makes the handbrake throw it out: the slide is 24% deeper with it alone (the second: 13%), and the car with everything is sideways after 0.35 s, goes to 54° and keeps every slide through a correction (it was 96 in a hundred). Later the same day the reason was found to be the steering box, which worked against the hands in a slide, and that was put right ([bench.md](bench.md#in-the-streets-with-every-part)): so the two-way differential has less of all this, 19% deeper by itself, and the car with everything goes to 59°. The first stages of steering and weight are half as strong again, since neither could be felt. By the bench: nothing odd in any part, and the car with everything rates 124.5 (it was 123.9).

Measured on flat, open ground with the same hands on the same pedals:

| | 10 to 18 m/s | Stops from 15 m/s | Nose comes round in 0.6 s | Slide with half the steering | Radius of a full slide | A knock reaching the load |
|---|---|---|---|---|---|---|
| **Street handling**, as it came | 1.0 s | 6.8 m | 35° | 26° | 11.4 m | 100% |
| Everything at stage 1 | 0.8 s | 6.2 m | 38° | 31° | 10.7 m | 88% |
| Everything at stage 2 | 0.6 s | 5.7 m | 42° | 33° | 10.2 m | 75% |
| Everything at stage 3 | 0.5 s | 5.1 m | 45° | 35° | 9.5 m | 62% |
| **Drift handling**, as it came | 1.7 s | 13.2 m | 18° | 22° | 8.2 m | 100% |
| Everything at stage 3 | 1.0 s | 10.1 m | 25° | 31° | 3.7 m | 62% |

- In drift handling, full steering in the best car winds the slide up very tight and slow (3.7 m). Less steering, or the ECU's "On rails" (11.2 m), opens it out.
- (With the easy handling, before [street handling](town.md#street-handling) took its place.) A clumsy driver written in code (`novice.js`) reached the foot of the pass in the best car at every pace, sooner than in the plain one in all four runs, and hit more things in three of them.
- The first set of brakes did nothing at all when measured, because the tyres let go first. Brakes now bring a little grip as well.

## The ECU: how she feels

**The parts say the most the car can do; the ECU says how much of it is used, and in what manner.** It is free, and can be opened at home or on the road, where time stops while it is open. (`src/garage/tuning.ts`.)

- **Seven presets:** Workshop, On rails, Sideways, Long slide, Carrying eggs, Hairpins, Wet night.
- **Thirteen dials:** power, top speed, turbo, foot off the gas; front grip, rear grip, springs; how far it turns, how fast it answers; the angle of a slide, the handbrake; the brakes, and which end brakes.
- **Three setups of the player's own,** kept with the car.
- **Street or drift handling** ([town.md](town.md#street-handling)), the same choice as the town's.
- **Six bars** (go, grip, turn, slide, stop, load) move with the dials. They are a rough guide worked out from the numbers, not a measurement.

A dial that would make the car better for nothing (power, top speed, grip, handbrake, brakes) only goes down from where the parts put it. A dial that is a matter of taste goes both ways. So money buys the car, and the ECU makes it one's own.

What the presets do to the best car, in street handling:

| Preset | Slide with half the steering | Radius of a full slide | 10 to 18 m/s | A knock reaching the load |
|---|---|---|---|---|
| Workshop | 35° | 9.5 m | 0.5 s | 62% |
| On rails | 28° | 10.2 m | 0.5 s | 76% |
| Sideways | 39° | 10.1 m | 0.5 s | 62% |
| Long slide | 42° | 9.8 m | 0.5 s | 50% |
| Carrying eggs | 35° | 9.3 m | 0.6 s | 37% |
| Hairpins | 37° | 9.4 m | 0.5 s | 94% |
| Wet night | 31° | 9.5 m | 0.6 s | 50% |

(Those are from when a slide was held at its angle. In street handling the tail is now [free](town.md#a-free-tail), and what is set here is how far out it can be let go: 45 degrees as found, 62 at most. What each part and preset does to starting, keeping and ending a slide, and to a corner on grip, is `npm run bench -- handling`.)

### The one change to `src/car/labDrive.ts`

Marked `PARTS` wherever it is. An exported `Tune` (twelve numbers) and `STOCK` (all 1), and a property on the drive, `tune`, which starts as `STOCK`. Each number multiplies one of the drive's own numbers where it is used:

| `tune.` | Multiplies |
|---|---|
| `front`, `rear` | `GRIP_FRONT`, `GRIP_REAR` |
| `push`, `top` | `ENGINE`, and the top speed |
| `coast` | how the engine holds the car back with no pedal down |
| `settles` | `SETTLES` |
| `hold` | the angle a held slide settles to (`settle`) |
| `turnIn`, `quick` | the steering by hand (`byHand`), and how fast the wheels follow it |
| `brakes`, `balance` | `BRAKES`, and the front wheels' share of them (never above 0.95) |
| `handbrake` | `HANDBRAKE` |

(In street handling a part's push counts for less, to the power of 0.65, and its top speed for more, 1.5: there is grip to spare there, and road to use it on.) Nothing else in that file was touched at the time. With `STOCK` the car drives as it does on `main`: `scripts/runs/drift.js` (with `&handling=drift`) and `scripts/runs/novice.js` (easy handling) were run on both before and after that change and printed the same, to the last figure. The turbo is not in the drive: `src/garage/turbo.ts` changes `tune.push` as it wakes. The nitro is beside `tune`: `nitrous` says how long, how hard and how fast, or that there is none, and `fit` sets both.

## The car's looks

Looks touch nothing the drive reads, so there can be as many as anyone cares to make. Anything can be tried on for nothing, and is paid for at the [checkout](#the-page-from-afar-then-closer-25-december-2026) with everything else.

| Mark on the car | What is there |
|---|---|
| Body | Six kits (Street, Pass, Broad, Trail, Smith's, Super sport; the last is made for the game's car alone), bought whole or mixed: front, skirts, rear, arches |
| Bonnet | Five bonnets, four ways with the lamps |
| Roof | The open top, and seven things to put on a roof |
| Paint | 24 colours; gloss, satin, matt, metal flake, pearl; nine patterns in a second colour |
| Wheels | 16 rims, nine metals, three sizes, four tyre walls |
| Tail | Eight wings (one is none at all), six exhausts |
| Glow | Nine under-glows, steady, breathing, running round or flickering |
| Stance | Front and rear height from 7 cm down to 12 cm up, wheels out, wheels leaning in; five ready-made. Free |

The bodies alone can be mixed in more than seven million ways, though nobody will look at them all: a few dozen have been seen.

**What makes it this game's own** is what comes from the other world: the Smith's iron plates and brass rivets, the carpenter's plank for a wing and his roof rack, a wing that is the red gate, paper lanterns, bamboo exhausts. Today they are bought like the rest. They would be worth more as things that people in the town make for the player.

How it is made:

- **Shapes** (`src/car/kit.ts`) are built in code to fit the car, not modelled by hand. The game's car is made of panels, and its bumpers, skirts and arches are cut from its own body ([car.md](car.md), "The kits"). What follows is how things are fitted to the older cars, and how wings, exhausts and roofs still are to every car. `src/car/measure.ts` reads the body: where its nose, sills, arches, roof and tail are. With the trial look (`&carlook=touge`) bumpers, skirts and arches are made by `src/car/fitted.ts` instead, in the car's own joints ([car.md](car.md), "Kits that keep her shape").
- **Paint.** The car's colours are a drawing wrapped round its body. Wherever that is the car's red, the red is taken out, how light or dark the painter made it is kept, and the new colour is put in. Everything bolted on is sprayed with the same two colours.
- **Wheels.** A real tyre with a flat drawing of a rim on it. The dark gaps between the spokes are cut out, and a brake disc stands behind them.
- **The shop's pictures** are photographs of the real car, taken as the shop is opened (`src/garage/studio.ts`), so they never need drawing and are right for any car.

### Adding to it

| To add | Do this |
|---|---|
| A setting | One object in `ROWS` in `src/garage/settings.ts` ([keep.md](keep.md#the-settings)) |
| A paint, a metal, an under-glow | One line in `src/car/wardrobe.ts` |
| A wing, a bumper, a roof piece | One line there, and a few in `kit.ts` that say its shape |
| A rim | One line there, and a cell on a sheet of wheels |
| A dial or a preset | One entry in `src/garage/tuning.ts` |
| A car | A line in `src/car/cars.ts` (its `tune` says how it drives against the coupe; see how fast that is on the [test bench](bench.md)), its model, and a way to choose it. Bumpers, skirts, arches and glow are measured to fit. The save already keeps parts, setups and looks for each car, and paints and wheels once for all |

**The second car has not been tried.** Two things are still written for this one: the red that the paint replaces, and where the tail lamps are. A new car's drawing should use the same red, or bring its own two numbers. The page for choosing a car is not built, because there is nothing to choose yet.

### Next

1. **Liveries:** emblems on doors and bonnet, coloured by the player ([sheet](#7-the-livery-sheet-later)).
2. **The road's marks:** mud from the ford, dust, straw in the grille, until it is washed.
3. **Kits earned, not bought:** the smith's and the carpenter's work as thanks for deliveries.
4. **A second car,** which will show what in the list above was wrong.

## The car opens, and the eye goes to the part (25 December 2026)

The owner asked "that when selecting a part that we can have to focusing of the car part we are changing so is easier to see", and whether there is "no car library we could use for the car so we can open doors or change wheels or open the booth or make convesible".

**Choosing a part or a look takes the eye to it** (`src/garage/focus.ts`: one line for each). The eye cannot walk about, because the room is a painting; so the page's window is drawn in to that part, and the turntable brings it round.

| Chosen | What is seen |
|---|---|
| Engine, turbo | The bonnet up, and the engine. The stage being looked at is shown in place before it is bought: another cover, the turbo and its pipe |
| Brakes, suspension | On the jack with the front wheel off: a disc, a caliper and a spring for each stage |
| Tyres | The front wheel |
| Weight | The doors open: the seats, and later racing seats and bars |
| Steering | The front wheels turned |
| Differential | The tail, on the jack. The part itself is out of sight under the car |
| Nitro | The boot open, and the bottles of the stage being looked at across it |
| Body, paint, wheels, extras, glow | Each its own side of the car, close |

**Doors, bonnet and boot** open by tapping them on the car, or all together with "Open her up". What he opens himself stays open while he looks round the car, and all of it is shut before he drives. **The open top** is a look, under Roof, for ¥18,000. The roof goes back on while something is roped to it, and while a roof piece is worn.

**On the libraries.** The free one already here (`docs/research/assets-cars.md`: 89 cars, no fee, no credit needed) has cars with separate doors, bonnets and boots. One was stood in this garage and looked at. It opens, but it is a plain low block, much poorer than the owner's own car, and is shaped after a real rally car. So the owner's car was cut open instead. The library is still worth using for traffic.

**How it is cut** (`src/car/panels.ts`). The model is one shell. It is cut along lines given in `src/car/cars.ts` (`cuts`), which follow the door and window lines on the owner's drawing. Behind the holes are a cabin, an engine and a boot made in code. **Shut and with its roof on, the car is still the one shell it always was**, so a car that has not been opened looks and costs the same on the road as before. Another car needs its own lines; without them it stays shut.

## The page: from afar, then closer (25 December 2026)

The owner tried the first drawn page on his phone and wrote: "the ui is a bit convoluted where I want some simple interaction that allow you to go deeper. I would really prefer some minimalist but that does not feel cheap", and that "you can see what you can customize on the garage from far and for both you can add everything and have a checkout screen at the end".

So there is one bar along the bottom, and it only says where you are and what can be done there.

| How deep | What is on the page |
|---|---|
| **Home** | Three words, **Computer**, **Car**, **Garage**, each with the owner's small drawing, and **Drive** |
| **The car, or the room, from afar** | The bar gives way to the picture. On the car, eight marks (nine for its parts) with a thin line to a name, as on a workshop drawing; three sides to turn between (**Looks**, **Parts**, **ECU**). In the room, fifteen round marks, one on every place that takes something. A black dot: something of his is there. A red one: something is being tried there |
| **One thing** | The eye goes in to it, and the bar becomes a single row of choices. Touching one tries it on at once. Two or more rows (a wheel's rim, metal, size and tyre) are words to turn between, never a second page |
| **Checkout** | One receipt for the car and the room together: each thing with its picture, where it goes, its price and a cross to leave it out; the total, and what is left in the tin |

- **The arrow at the left always goes one step back out.** Nothing being tried is lost by it.
- **The red plate is the only button that looks like one.** It is always what comes next: drive, check out, pay.
- **Driving off with something not paid for** opens the receipt first, with "Drive without them" under it.
- **What is his goes on at once and costs nothing.** Parts just bought are bolted on by hand, one after another, or all at once with "Have it fitted for you".
- **A row says only what a choice changes:** "Go +13%", and the price.
- On an upright phone the room is wider than the page. It slides, and an arrow at each side says there is more that way.
- While the roller door or the turntable is being chosen, the car is out of the way.
- More than a row can hold is a sheet: the ECU's thirteen dials, the stance set by hand. The computer is a page of its own.

The marks are in `src/garage/pins.ts`, the page in `ui.ts`, what is where on the car and what is in the basket in `shop.ts`.

**The bar lies on the picture (later the same day).** The owner, of the ivory slab the bar was at first: "the white bottom bar is not looking good is to distoant from the rest." The slab is gone. The painting now runs down the whole page, and only darkens toward the bottom, as a room does away from its lamps; the words and the choices lie on that dark in the lamplight's cream. The names on the car, the checkout and the notes are the same dark, so the page is of one kind. The window over the painting is kept inside it from the top of the page to the bottom, since there is picture under the bar too.

**What it is made of.** Warm darkness with cream words, two typefaces, and very few things that are drawn: the red plate, the price tag and the ECU's steel box (`src/garage/skin.ts`). The red plate, the steel plate and the box are from the owner's own sheet of signs ([prompt 5](#5-the-signs-and-the-shelf)), and so are the small computer and lantern. The board, the cream plate, the card, the toolbox and the tuning box from those sheets are not on the page any more; the drawings are kept.

## The room

One still picture, 4 to 3, and an eye that never moves. It is seen through a wide lens (68 degrees, where the first was 50) and the room is 10.6 metres across, where it was 7.4. An upright phone shows the middle third of it at once, and a thumb slides to the rest: a raised corner of mats and paper doors on the left, the workbench on the right. On an upright phone the page is a window that slides over the picture, as over a large print, so the desk, the rack and the wheel being worked on each fill the page without another picture having to be drawn.

- `src/garage/place.ts` holds every position. The grey guide, the stand-in, the car, the parts on the rack and the decorations are all placed from it, so a picture painted over the guide needs no fitting.
- **The roller door** is lifted out of the painting itself and slides up behind the painted wall, so whatever door the owner paints is the door that opens.
- **What is outside** is the real pass, drawn once from where the eye would be. The hill seen through the door is the hill the car comes out on.
- Driving through uses the painted house's door code. For that, `src/labs/house/rooms.ts` now exports its `between` and `holdToDoor`, `paintedScene.ts` exports `byDay` and gained `look` (the sliding window) and `backdrop`, and `pictures.ts` exports `clearPaper`. The farmhouse's own door was run again afterwards and still works.
- **Twenty-one spots in fourteen places** take decorations, and there are 48 things for them: three keepsakes, two prizes and 43 to buy, from ¥700 to ¥42,000. Each is tried in its place before it is paid for. A picture on the roller door has the slats laid over it by the game and rolls up with the door; a top on the turntable turns with the car. A thing is one row in `DECOR` (`src/garage/goods.ts`), a spot one row in `SPOTS` (`src/garage/place.ts`).

### What may go where (25 December 2026)

The owner: "we need to make that some items can only go in some places otherwise they look really wrong on where they are." Before, a thing went wherever its *kind* went, so a drinks machine could stand in the way of the workbench and a radio lie on the cushion. Now every thing has its own list of places (`goes`, in `src/garage/goods.ts`), and the shop shows only what suits the place that is open.

| Place | What goes there |
|---|---|
| Beside the rack: a niche 80 cm wide, back to the wall | The tall machines: drinks machine, arcade cabinet, capsule machines; the fridge |
| Under the window, back to the side wall | The sofa, the fridge, the guitar, the armour, the tanuki, the stove |
| The end of the mats | The stove, the pine, the tanuki |
| The mats | The suit of armour, the guitar, the pine, the small television, the fan |
| The cushion | The cat, the clay fox, the lucky cat, the wishing doll |
| The low tea table | The mended tea bowl |
| The top of the rack | Small things that stand |
| The workbench | The cat, the radio, the clock, the fan, the cup, the robot |
| The hooks | The sandals, the wind-bell, the lantern: by their cord, over the tip of the hook |
| Over the desk, two places side by side | Posters. High on the walls: signs and posters |
| The beam | One of the three long strings |

- **A thing drawn from its left side is turned round when it stands on the left**, so the fridge and the machines always show the side that faces the room.
- What hung somewhere it may no longer go is moved to the first free place of its own when a save is read. Nothing bought is lost.

### The room as a plan (25 December 2026, evening)

The owner, with four pictures from his phone: "Can you treat the garage as a 3d place here things have actual size and a architectural intend because is really a mess". He was right. A sofa stood in the middle of the floor facing nothing, a guitar stood on the bare floor beside the car's ring and covered whatever was in the corner, a capsule machine stood on top of the painted barrel, and the bell hung beside its hook. The places were dots on a picture, and the things were flat drawings of whatever size looked right.

**The room is now a floor plan in metres** (`PLAN`, `CLEAR` and `RING` in `src/garage/place.ts`). The painting was made over a grey model, so a dot on its floor or walls is one place in the real room: the mats, the barrel, the desk, the rack, the posts and the bench were read off it as volumes. Three things are kept clear: the car's ring, the way through the roller door, and the way through the curtained doorway.

**Every place has a reason, or is gone.** Tall machines stand in the niche between the rack and the corner post. The sofa stands under the window and looks at the car. The stove stands at the end of the mats, where somebody sits. Three places went: the bare floor by the bench, the floor behind the mats (the barrel stands there, on the way to the curtain), and the second beam, whose string always hung in front of the first one's. The poster beside the rack went too, because a machine stands there, and there are now two over the desk.

**Every thing has its real size:** a drinks machine is 178 cm tall, the arcade cabinet 166, the fridge 130, a poster 78, a sleeping cat 42 across. Nothing is made larger for being on the rack any more.

**Boxy things are folded, not pasted** (`src/garage/solid.ts`). A drawing of a machine shows its front and one side from wherever the painter stood, and flat on the page it fights the wall behind it. So the front and the side are lifted off the drawing, folded round a real box of the right width, height and depth, and seen from the room's own eye. The sofa is ten such pieces. What no drawing shows, the tops and the sofa's near end, is made from the drawing's own colours and leather.

**Shadows have the shape of the foot.** What stands has its own outline laid on the floor and seen in perspective, dark where it touches, and a breath of shade on the wall behind it. What is painted in front of a thing (the rack's end, the post, the bench, the tool chest) hides it.

**The plan is proved, not judged by eye:** `scripts/runs/garage_plan.js` puts every thing in every place it may go (102 ways) and stops with an error if one stands in a wall, in something painted, in a way that is kept clear, or in another thing; if it is too large for its shelf or its piece of wall; or if one hides more than a third of another. The most that anything hides now is a quarter.

A new boxy thing needs its corners written down in `solid.ts`; anything else needs only its height, width and depth in `goods.ts`.

### Putting a drawing into the painting (25 December 2026)

The owner, of the first decorations: "There is bad feeling when placing decorations. The image quality is to different and the items seams to no be so well positioned." He was right about both. A cut-out was as sharp as its own sheet whatever stood behind it, and close up the painting was stretched four to six times over, so a crisp sticker lay on a blur.

Now a decoration is painted into the picture itself (`src/garage/dressing.ts`):

- **As fine as the room, and no finer.** Its detail is brought down to about the painting's own, and it is then laid on at twice the painting's dots, so that its edges stay smooth when the page looks close. (The first way, dot for dot with the painting, made it as coarse as the painting and then stretched both: on the owner's phone the decorations came out more ragged than the room, whose own edges are soft. He wrote: "Now the assets look more pixelated then the background.")
- **In the wall's perspective.** On a side wall it narrows as the wall does.
- **In the light of its place:** half as much darker or lighter as the painting is there, with a little of the lamps' yellow, and darker toward its foot.
- **With the room's ink line round it,** drawn with a soft edge, which a small thing's own thin line does not keep.
- **With a shadow where it touches.** What shines by itself throws its own colour instead.
- **Where it should be:** see [the plan](#the-room-as-a-plan-25-december-2026-evening).

The ink line used to be drawn round the outside of the cut-out, where a hair of the sheet's white paper was left, and on the owner's phone that showed as a broken, pale line. It is now drawn along the edge itself.

**The page no longer looks closer than the painting can bear.** And the painting can bear more: `room.jpg`, `doors.jpg` and `tables.jpg` were made larger (3456 across for the room, where it was 2304; 2304 for the other two, where they were 1152) with a small free network for drawings, run on our own machine, with a third of the plain picture mixed back in to keep the owner's brush. Later the same day the five sheets of parts and smaller things followed (2304 across, where they were 1152). `scripts/enlarge.py` does it and says how. (On that day it spoiled two sheets with a dark smear in the corner of every tile; it now holds each tile against the original and makes it again if it strays.) The owner's originals are in the repository's history, and a picture drawn larger to begin with is still better than one made larger.

Money, parts, setups, looks, keepsakes, what hangs where, the job taken and money earned but not yet brought home are kept in the browser, under one name (`src/garage/save.ts`). They are kept on that phone only, with two copies, and can be carried to another by a save code from the settings: [keep.md](keep.md). A save from the first slice is read and turned into the new one.

## The computer (25 December 2026)

The owner: "can we came the computer a "real" computer like a Mac one where we can have the jobs but also some mini games and some other small features like maybe other car offers in the future or some specific decorations".

Tapping the computer goes in to its screen, and it is a computer: a desktop with a bar along the top, programs with small pictures, windows that open and close, and a wallpaper. It is this game's own and copies no real one's marks. The small screen in the painted room shows the same desktop with the same wallpaper.

| Program | What it is |
|---|---|
| **Job board** | The six jobs: a list, and the one being read beside it |
| **Market** | *Second-hand:* three decorations at 30% off, and others after every delivery. *Only here:* nine rare things sold nowhere else, which appear when [their sheet](#6-the-computers-market-and-its-programs) is drawn. *Cars:* an empty place that says so. **This is where a second car would be sold** |
| **Hairpins** | The red car climbs a mountain road by herself. Hold to swing right, let go to swing left. 25 bends win the **hill-climb cup** |
| **Roof load** | Freight swings over the car on a crane. Tap to let go of it. The pile falls when what stands on a piece no longer has its weight over it. 12 pieces win the **tin robot** |
| **Log book** | Loads brought home, things owned, the best of each game and job |
| **Wallpaper** | Four of them |

- **The games pay no money**, so nobody has to play them to tune the car: they win a thing for the shelf, once. The cup and the robot are no longer sold.
- They are played with one thumb, start again at once, and stop when their window is shut.
- A program is one row in `APPS` (`src/garage/computer.ts`); the games are in `src/garage/games.ts` and know nothing of the garage. What is best in each, the wallpaper and the market's three things are kept in the save.

**How hard they are, measured** with a simple player who sees the right moment and is late by up to so much (41 goes each, the middle one):

| Late by up to | Hairpins, bends | Roof load, pieces |
|---|---|---|
| 0.08 s | 42 | 20 |
| 0.16 s | 21 | 9 |
| 0.24 s | 12 | 5 |

So a steady thumb wins both and a careless one does not. Whether they are fun, nobody knows yet.

## What was checked, and how

**Seen**, in pictures taken by a machine: every step of the loop on an upright page (390 × 844); every tab of the shop; the night job with neon and the ECU opened on the road; the garage and the shop on a wide page. With touches on an emulated phone: dragging a dial, keeping a setup, trying on and buying a kit, raising the car, all still there after a reload. Every kit, wing, roof, bonnet, arch and rim, one at a time, in a plain studio; only some of them in the garage, and few on the road.

**Only measured:** the tables above. That an old save becomes a new one. That pay does not depend on speed, and that a clean slide is counted (both on 24 December's first version, whose rules are unchanged).

**Nobody has tried:** the upgrades, the ECU or the new shop in the hands, on a real phone. So nobody knows whether the best car is a joy or too much for this short road, whether a preset can be felt, whether the prices are right, or how many frames a second a phone gives. A real drawing has not been through the sheets of wheels yet.

**The owner's painting (25 December 2026).** The guide's lines were laid over it: the door, desk, rack, turntable and posts lie on them, so nothing was moved. Seen in the game on an upright and a wide page: the car on the turntable, the parts on the painted shelves, the words on the painted screen, the door rolled up. The 18 places were seen filled with plain coloured blocks in place of drawings.

**Sheets 1 and 2 (25 December 2026),** made with the prompt below and brought in from the branch `art/garage-sheets`. All 17 things were cut out and are in their right places, looked at one by one on a bright ground and then in the room. White paper showed through the holes in the steering wheel, the brake disc and the fan; the game now clears such holes itself. The fan came back as a table fan, so it stands on a shelf and not on the floor. The sheets are 1152 × 864, which is enough for small things. **The door pictures and turntable tops (sheets 6 and 7) are shown much larger and should be 2K or more.**

**Sheets 3 to 7 (25 December 2026),** brought in from the branch `art/garage-parts-and-decor`. All 39 things were cut out in the right order, and each was looked at in a place of its own in the room, and two doors and two turntable tops on an upright phone page as well.

Touched up by hand in the pictures, because the prompt asked for no writing and no makers' marks: a mark like a real maker's on the guitar amplifier, a gold letter on the wishing doll, and writing on the clay tanuki's flask and notebook. The glow round the string of lanterns was put back to plain paper, since it was cut out as a white haze. The pictures as they were drawn are in commit `13415f7`.

Still to be settled by the owner:

- **The poster of the red car** looks like a real maker's sports car, not an invented one.
- **The turntable top "Red sun"** has come out as the rising-sun flag with its rays, which was a war flag and offends many people, in Korea and China above all. The prompt here asked for a red sun with rays, so the fault is the prompt's.
- **The wave** on the door and on the sign is close to a famous old print. The print is long out of copyright, but it is not the owner's own picture.
- **The wave sign** was drawn as a painted sign and not as neon tubes, so the shop calls it "Painted wave sign" and it does not shine.
- **All the sheets are 1152 x 864.** On an upright phone page the doors are a little soft but good; they have not been judged on a large screen close to.

**One world (25 December 2026, at night).** Seen, in pictures taken by a machine on an upright page: the job board with each job's kind and measure; the road's page at the red gate with the clock, the pointer and the pedals; the kite over the inn from 120 metres up the main street; the paper when a load is received, with the receiver's face and words; an errand's card with the sender's face; the page with an errand on the roof; the page with no job at all. Measured by the same run: the table under [One world](#one-world-25-december-2026). The garage's own loop, the town, the people and the breaking runs were run again afterwards and passed. **Not seen:** the careful, sideways and trouble jobs played through (they are scored by code that was read, not run tonight), the night and the ford in the new world, the watch's fines, and anything at all in the hands on a real phone.

**The car that opens, and the new page (25 December 2026).** Seen, in pictures taken by a machine at 390 × 844: `scripts/runs/garage_open.js` (each of its six steps also stops with an error if the wrong thing stands open), the whole loop, and every paper of the shop. Seen as well: the eight parts close up, and four papers at 360 × 640 and at 844 × 390. Touches made by a script opened a door and the bonnet, and one on a wheel opened nothing. Only measured, on the machine that made the pictures and while it was busy with others: the cut takes about 0.6 seconds and the page's materials about 0.5, once, as the garage loads. **Nobody has tried** any of it on a real phone.

**From afar, then closer (25 December 2026).** Seen, in pictures taken by a machine: every step of `scripts/runs/garage_shop.js` at 360 × 640, 390 × 844 and 667 × 411 (it fills one basket from the car and the room, leaves one thing out, pays, and stops with an error if the sum, the basket or what is his afterwards is wrong); `garage.js`, `garage_open.js` and `world.js` whole; and a dozen places with something in them at the sharpness of the owner's own phone held on its side. All 48 decorations were not looked at again one by one: about half were. **Nobody has tried** any of it on a real phone.

**The right places, the dark bar and the computer (25 December 2026, later).** Seen, in pictures taken by a machine: six arrangements of the whole room, with something in every spot but the tea table, at the sharpness of the owner's own phone held on its side; the cat, the drinks machine and the wind-bell close up; every program of the computer at 390 × 844 and 667 × 375, and at 360 × 640 and 667 × 411; the job, the checkout, the bolts and the road in the new dark. `garage_computer.js` plays both games with a simple player until their prizes are won, and stops with an error if a price, a prize or a place is wrong. `garage.js`, `garage_shop.js`, `garage_open.js`, `garage_night.js` and `world.js` were run whole and passed. The five enlarged sheets were measured against their originals, corner by corner. **Nobody has tried** any of it on a real phone, and nobody has played either game with a thumb.

**The room as a plan (25 December 2026, evening).** Seen, in pictures taken by a machine at the sharpness of the owner's own phone held on its side: the four views he sent, again, with the same things; the five folded pieces and most of the other large ones close up; two whole arrangements of the room; four places on an upright page. Not every small thing was looked at again. `garage_plan.js` reckons all 102 ways. A save from before was read with things in every place that is gone: nothing bought was lost, but what had no free place left waits in the shop, already paid for. On the machine that makes the pictures the sofa takes about a third of a second to fold, once. **Nobody has tried** it on a real phone.

## Known limits

- The near end and the back of the sofa are made up from its leather, and are plainer than what was drawn.
- The first drive out takes a few seconds (about seven on the machine that made the pictures): the whole town is built then, and only once.
- The road down from the red gate is the same one for every job: what differs is the door, the hour, the stream and what the job is paid for.
- The differential cannot be seen on the car, and neither can a part's stage once everything is shut, but for the rims.
- Where the car is cut, its edges are a little ragged close up, and its glass is painted on: an open door's window is dark, and the cabin cannot be seen through it.
- The red-sun turntable top reads as the old war flag, and the car on the rain poster looks like a real maker's. Both want drawing again before anyone else plays.
- The cut edges of the body show where the car's own wing comes off and where a bumper meets it, close up. The model was not made to be taken apart.
- The best of everything takes about twenty-two deliveries. The looks are on top of that.
- No sound at all. A ratchet, a roller door and a bell would do more than any picture.
- The car in the garage is lit by one plain light, whatever the painting's light does. That may need tuning once the painting is there.
- "Go home" on the road asks nothing first. The job is kept, but the run is lost.

## The pictures

| File, in `public/art/garage/` | What | Prompt |
|---|---|---|
| `room.jpg` | The garage, painted over the guide. **Drawn: in the game since 25 December 2026; made larger the same day** | [1](#1-the-garage-first) |
| `wheels.jpg` | The first six rims | [2](#2-the-wheels) |
| `wheels_2.jpg` | Nine more rims | [3](#3-more-wheels) |
| `parts.jpg` | Eight performance parts. **Drawn; made larger on 25 December 2026** | [4](#4-everything-that-stands-and-hangs-in-one-prompt) |
| `decor.jpg` | The first nine decorations. **Drawn; made larger** | 4 |
| `icons.png`, `frames.png` | The page's own signs, papers and shelf. **Drawn** | [5](#5-the-signs-and-the-shelf) |
| `small.jpg`, `large.jpg`, `walls.jpg`, `doors.jpg`, `tables.jpg` | 39 more decorations. **Drawn; made larger.** **No stand-ins:** what is on one of these comes into the shop when its sheet is there | 4 |
| `rare.jpg` | Nine rare things for the computer's market. Not sold until they are drawn | [6](#6-the-computers-market-and-its-programs) |
| `apps.jpg` | The computer's six programs. Small drawings made in code until then | 6 |
| `nitro.jpg` | The nitro bottle, from six sides. A stand-in drawn in code until then. **The shop shows the first view; the others are for later uses** | [9](#9-the-nitro-bottle) |
| `turns/sofa.jpg` and eight more | The nine big things, each from six sides. **Nothing in the game reads these yet:** the game will be made to use them when the first one is there | [8](#8-the-big-things-from-every-side) |

`.png` and `.webp` work too. Save a picture there under that name and load the page again. Each works without the others. If something on a sheet is not found, the stand-in is used for that one thing.

### Two rules for drawings (25 December 2026)

The owner: "Next time instead of fixing the assets by your self just ask me for proper ones. Also for new assets don't forget to ask for all orientations so we can have multiple uses."

1. **A drawing that is wrong is asked for again, not mended.** No painting over marks, no bending a flat drawing into shape, no enlarging. The prompt says what was wrong and what is wanted. Until the new one comes, the old one or a stand-in is used, and the report says so.
2. **A new thing that stands on its own is asked for from every side:** six views, as in [prompt 8](#8-the-big-things-from-every-side). Things with one face only (posters, signs, door pictures, turntable tops, the page's own signs) need one.

**Mended by us before this rule, and still in the game:** the sofa, fridge, drinks machine, arcade cabinet and capsule machines are folded out of one view each; marks and writing were painted out on the amplifier, the wishing doll and the clay tanuki; the room and seven sheets were made larger. Prompt 8 replaces the big ones.

## The prompts

### 1. The garage (first)

Attach `art/reference/garage/guide.jpg` as Image 1 and the land style picture as Image 2. Landscape, 4:3, at 2K.

```text
Paint ONE background picture for an anime-style game: the inside of a small car garage in present-day Japan, at night. Landscape, 4:3. You are painting OVER a grey guide. The game puts a real 3D car, a moving door and other things exactly where the guide says, so keeping to the guide matters more than a beautiful composition.

Image 1 (attached) is the GUIDE: a plain grey model of the room. Keep EXACTLY the same camera, the same perspective and the same framing. Every wall, post, beam, shelf, table and object stays in the same place, at the same size and with the same outline. Paint it; do not redesign it.
Image 2 (attached) is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours. Do NOT draw anything from it.

THE ROOM
One mechanic's workshop and home under one roof: old, cheap and well looked after. A timber frame with posts, beams and roof trusses, older than the corrugated metal sheets nailed to it, and a concrete floor. It is late and quiet, four hanging lamps are lit, and there are hours of work still to do.

IT MUST HAVE
- The metal ROLLER DOOR in the middle of the far wall, SHUT, exactly as large as in the guide: grey horizontal slats, a little worn, with one large, faded red sun and a simple mountain painted on it by hand; its long box above it and its two steel rails at its sides.
- The big round steel TURNTABLE in the floor, seen as the same flat oval as in the guide: worn grey metal with plain rings round its middle, the same all the way round, and a worn yellow line painted on the floor round it.
- A smooth concrete floor with old oil stains, joints and faint tyre marks, softly shining under the lamps.
- FOUR HANGING LAMPS with dark green enamel shades, all lit, warm.
- Left of the door: the wooden desk with an old, bulky, cream-coloured computer from the 1990s, its dark screen facing the viewer and switched off; a keyboard, a small red desk lamp that is lit, a mug, a few folders and a round red stool. A short indigo cloth with one plain white ring hangs high in the corner beside it.
- Right of the door: the open shelf rack with its two shelves and its top board, all three completely EMPTY.
- On the left: a raised wooden floor with two straw mats, a red cushion and a low round table with an iron kettle; behind it three sliding PAPER DOORS glowing softly from the room behind them; on the stone step in front, one pair of sandals. Past it a blue oil drum, and near the viewer the edge of a red tool chest.
- Two small empty wooden hooks on the left wall past the paper doors, and two small dark clips high on the far wall above the desk, with bare wall round them.
- On the right: the long workbench with a vice, paint tins and boxes under it; the board of hand tools with a strip lamp over it; four old tyres on a rail; and the window with a dark blue night, a moon and a few lit houses far away.
- Corrugated walls, warm cream above and faded green below, with a little rust. Brown timber. Planks and a wrapped bundle kept up in the beams.

IT MUST NOT HAVE
- A car, any part of a car except the old tyres on their rail, a motorbike or a bicycle.
- Anything standing on the turntable or on the floor in front of it, or between it and the door.
- Anything on the shelves, on the hooks, on the clips or on the empty wall above the desk.
- A strong shadow across the floor, the turntable or the door.
- People or animals.
- Writing, numbers, signs, posters, calendars or logos anywhere, and nothing on the computer's screen.
- An open door, or any light coming under it.
- A moved, wider, higher or tilted view.

RULES
- Warm lamplight, brightest over the turntable, and readable everywhere: the roof may be dim, but nothing is lost in black.
- No blur, no haze, no lens effects, no darkened corners, no border, no text.
- The picture fills the whole image to its edges.

Return one finished image.
```

### 2. The wheels

Attach the car's model sheet as Image 1. Landscape, 3:2.

```text
Draw a sheet of SIX car wheel rims for a game. Each will be cut out and laid flat on a round 3D tyre, so a perfect circle seen exactly straight on matters more than a beautiful composition.

Image 1 (attached) is ONLY a style reference, for its clean dark ink line and its flat colours with one or two soft tones. Do NOT draw the car.

THE SIX RIMS
All are bright plain SILVER metal, all exactly the same size, each an invented design of its own. In this order:
1. TOP LEFT: five broad flat blades.
2. TOP MIDDLE: a fine woven mesh of thin crossing spokes inside a wide polished rim.
3. TOP RIGHT: six straight, plain spokes.
4. BOTTOM LEFT: a plain steel wheel: a pressed disc with a ring of twelve round holes.
5. BOTTOM MIDDLE: a nearly closed flat disc with a ring of narrow slots near its edge.
6. BOTTOM RIGHT: eight pairs of slim spokes, each pair split like a fork.

EACH RIM MUST HAVE
- A perfectly round outer edge with one clean, unbroken dark ink outline.
- A small plain round cap in the middle and wheel nuts round it.
- Every gap between the spokes filled with plain, flat, near-black (#17161A), with nothing seen in it. The game cuts these gaps out.
- Light silver on the metal, with one soft grey tone for its shaded sides.

THEY MUST NOT HAVE
- A tyre, rubber, a brake, a car, an axle or a shadow under them.
- Any colour other than silver and grey: the game paints them.
- Dark grey or black on the metal itself: only the gaps are dark.
- Perspective, a tilt or an oval shape.
- Letters, numbers, a badge, a logo or a symbol, on the cap or anywhere else. No copy of any real maker's wheel.

LAYOUT
One image, 2400 x 1600, a grid of three across and two down, one rim in the middle of each square. Each rim fills about four fifths of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No strong shine and no reflections of a place.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 3. More wheels

Attach the first sheet of wheels, once it is drawn, so that both look drawn by one hand; until then the car's model sheet. Square.

```text
Draw a sheet of NINE car wheel rims for a game. Each will be cut out and laid flat on a round 3D tyre, so a perfect circle seen exactly straight on matters more than a beautiful composition.

The attached picture is ONLY a style reference, for its clean dark ink line and its flat colours with one or two soft tones. Do NOT copy any wheel from it and do NOT draw a car.

THE NINE RIMS
All are bright plain SILVER metal, all exactly the same size, each an invented design of its own. In this order:
1. TOP LEFT: straight bars crossing at right angles, like the wooden lattice of an old Japanese window.
2. TOP MIDDLE: one smooth, slightly domed full disc like a full moon, with only a thin dark ring near its edge.
3. TOP RIGHT: nine curved blades, all sweeping the same way, like a whirlwind.
4. MIDDLE LEFT: sixteen narrow round-ended petals round the middle, like a chrysanthemum.
5. CENTRE: a wooden cart's wheel made in metal: twelve plain straight spokes and a thick inner ring.
6. MIDDLE RIGHT: ten very thin, straight spokes, like needles.
7. BOTTOM LEFT: a sharp six-pointed star whose points reach the edge.
8. BOTTOM MIDDLE: four broad spokes, each shaped like a small shrine gate: two posts and two beams.
9. BOTTOM RIGHT: rows of overlapping half circles, like fish scales, with small gaps between them.

EACH RIM MUST HAVE
- A perfectly round outer edge with one clean, unbroken dark ink outline.
- A small plain round cap in the middle and wheel nuts round it.
- Every gap filled with plain, flat, near-black (#17161A), with nothing seen in it. The game cuts these gaps out.
- Light silver on the metal, with one soft grey tone for its shaded sides.

THEY MUST NOT HAVE
- A tyre, rubber, a brake, a car, an axle or a shadow under them.
- Any colour other than silver and grey: the game paints them.
- Dark grey or black on the metal itself: only the gaps are dark.
- Perspective, a tilt or an oval shape.
- Letters, numbers, a badge, a crest, a logo or a symbol, on the cap or anywhere else. No copy of any real maker's wheel.

LAYOUT
One square image, 2400 x 2400, a grid of three across and three down, one rim in the middle of each square. Each rim fills about four fifths of its square. Wide empty white space between them: none touch, nothing is cut off.

RULES
- Soft, even light from the upper left. No strong shine and no reflections of a place.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 4. Everything that stands and hangs, in one prompt

This one prompt makes seven sheets, one at a time, in one conversation, so that all of them look painted by the hand that painted the garage. Attach **the finished garage** (`public/art/garage/room.jpg`). Landscape, 4:3. Paste it once; after each sheet write `next`. All seven sheets are drawn. If a sheet is wrong, write what is wrong with it before going on; if the style drifts, attach the garage again.

| Sheet | Save it in `public/art/garage/` as | What |
|---|---|---|
| 1 | `parts.jpg` | The eight parts on the rack |
| 2 | `decor.jpg` | The first nine decorations, with the three keepsakes |
| 3 | `small.png` | Nine for the shelves, the workbench and the cushion |
| 4 | `large.png` | Nine for the floor |
| 5 | `walls.png` | Three posters, three neon signs, three for the beams |
| 6 | `doors.png` | Six pictures for the roller door |
| 7 | `tables.png` | Six tops for the turntable |

```text
You are drawing the things that stand and hang in ONE painted garage, for an anime-style game. There are SEVEN sheets. Draw ONE sheet for each answer, as one image. Draw SHEET 1 now. Each time I write "next", draw the next sheet, in exactly the same style as the sheets before it. Do not put two sheets in one image.

The attached picture is the finished garage. Everything you draw will be cut out and put into it, so it must look as if the SAME PAINTER painted it on the same day. Copy its style exactly:
- Hand-drawn dark brown-black ink outlines, a little uneven, thicker outside and thin for the details inside.
- Soft watercolour colour with visible brush texture, two or three shadow tones, and gentle warm lamplight from above.
- Slightly faded, natural colours. Real wear: scratches, scuffs, a little rust, rubbed edges.
- Real, believable objects with real depth and many small true details. NOT flat vector icons, NOT clip art, NOT a glossy 3D render, NOT a photograph.
Do NOT draw the garage itself, and do not copy any object from it.

SHEET 1: CAR PARTS. Eight, four across and two down. Each stands on its own flat foot.
Top row: 1. a tyre standing up, seen from its side, deep tread blocks round its edge, a dull steel rim inside it, one yellow chalk mark on its wall. 2. a four-cylinder engine: worn grey metal block, wrinkled red cover on top, four rust-brown exhaust pipes, belt and pulleys. 3. a turbocharger: silver snail-shaped housing with a finned wheel in its round mouth, joined to a rust-brown iron housing. 4. a drilled steel brake disc with a mustard-yellow caliper on its right edge.
Bottom row: 5. a pair of thick red coil springs on their dampers, side by side, joined by a small grey plate under their feet. 6. a differential: round, bolted, cast-iron casing with a short shaft at each side. 7. a three-spoke steering wheel with worn dark leather and a red middle, standing on a steel steering rack with a rubber boot at each end. 8. a racing seat shell: red outside, worn dark cloth inside, two slots for a belt.

SHEET 2: OLD THINGS AND GIFTS. Nine, three across and three down.
Top row, each hanging from one short cord at its top middle: 1. a pair of old woven straw sandals with faded red straps. 2. a round paper lantern with dark wooden rings, softly lit from inside, one red spot on it. 3. a pale blue-green glass wind-bell with a strip of blank paper under it.
Middle row: 4. a dark green tea bowl mended with thin lines of gold. 5. an old wooden table radio with a cloth loudspeaker, a blank dial and two knobs. 6. a clay fox sitting up, eyes closed, a red cloth round its neck.
Bottom row: 7. an upright poster seen exactly straight on: a mountain road winding up to a pass at dawn under a red sun, with a thin cream border. 8. an old small pine tree trained in a blue pot. 9. an old pale green standing electric fan with a round wire guard.

SHEET 3: SMALL THINGS FOR A SHELF. Nine, three across and three down. Each has a flat foot.
1. a round glass bowl of pale blue water with two goldfish. 2. a small old television with two metal aerials and a dark screen. 3. a wind-up tin robot, red and blue, with a key in its side. 4. a round red wishing doll with a stern face, one eye painted in and the other blank. 5. a cream-coloured clay cat sitting up with one paw raised and a red collar. 6. a real tabby cat, curled up asleep. 7. a tarnished silver racing cup with two handles on a dark wooden foot. 8. an old green alarm clock with two bells, two hands and only small lines round its face. 9. a small wooden model of a thatched farmhouse on a board.

SHEET 4: LARGE THINGS FOR THE FLOOR. Nine, three across and three down. Each stands flat on the ground.
1. a tall old drinks machine, faded red and cream, rows of plain coloured cans behind its lit window. 2. an old upright arcade machine with a dark screen, a joystick and coloured buttons, plain waves painted on its side. 3. a rounded pale blue refrigerator with a chrome handle. 4. two capsule-toy machines, one on top of the other, clear fronts full of coloured balls. 5. a round oil stove with a glowing orange window and an iron kettle on top. 6. a sunburst electric guitar leaning on a small black amplifier, joined to it. 7. a big glazed clay raccoon-dog standing up, with a straw hat and a round belly. 8. a suit of old Japanese armour, black and indigo with red cords, sitting on its wooden box. 9. a worn dark green leather sofa for two with a patched seat.

SHEET 5: WALLS AND BEAMS. Nine, three across and three down.
Top row, three upright posters seen exactly straight on, each with a thin cream border: 1. a running hare under a huge full moon. 2. a low red sports car of an invented design, seen from the front in night rain, its lamps lit. 3. a small fishing cove with boats at sunset.
Middle row, three wide NEON signs seen exactly straight on: bright glass tubes on a dark metal back plate cut to the same shape: 4. one curling blue wave. 5. a running pink hare. 6. a green mountain with an orange road winding up it. The light stays on the plate, with no glow on the white paper.
Bottom row, three WIDE things to hang from a beam, each about four times as wide as it is tall, all of it joined to one straight cord along its top: 7. a row of seven small paper lanterns, red and cream by turns, lit from inside. 8. three long cloth carp, black, red and blue, swimming to the left. 9. a row of folded paper cranes in many soft colours.

SHEET 6: ROLLER DOOR PAINTINGS. Six, three across and two down. Each is a flat picture in a rectangle a little wider than tall (6 to 5), seen exactly straight on, painted right to its edges, with one thin dark ink line all round it. No door, no slats and no handles: the game adds them.
1. a great curling blue wave. 2. a huge red carp leaping out of dark water. 3. two white cranes over green pines on a dull gold ground. 4. a mountain road at night under a big moon, one small pair of car lamps on it. 5. a tiger walking through bamboo. 6. a plain deep green ground with two broad cream bands running across it on a slant.

SHEET 7: TURNTABLE TOPS. Six, three across and two down. Each is a perfect circle seen from EXACTLY above, a flat worn design painted on steel, with one dark ink line round its edge. No perspective.
1. black and cream checks. 2. rings of blue waves running round. 3. a red sun with broad cream rays. 4. dark old wooden boards held by an iron ring. 5. a round woven straw mat with a dark blue cloth edge. 6. a gold dragon curled into a ring on black.

EVERY SHEET
- Keep the number, the order and the places exactly as written, counting from the left and from the top.
- Every object is whole, all in one piece, with one closed ink outline round it. It fills about three quarters of its place. Wide empty white space between them: none touch, nothing is cut off.
- Seen from straight in front, at its own height, unless its sheet says otherwise.
- Plain pure white background (#FFFFFF) and nothing else on it: no floor, no wall, no shelf, no hook, no shadow under or behind anything, no frames, no grid lines.
- Pale things are cream or ivory, never pure white, and no white background shows through a hole in an object: fill it with a soft dark or grey tone.
- NO writing, letters, numbers, labels, badges or logos anywhere, and no copy of any real maker's design.
- Landscape, 4:3, at the highest resolution you can make.

Draw SHEET 1 now.
```

### 5. The signs and the shelf

Two sheets, in one conversation, for the page itself. Attach **the finished garage** (`public/art/garage/room.jpg`) and **the car parts** (`public/art/garage/parts.jpg`). Landscape, 4:3. After the first sheet write `next`.

| Sheet | Save it in `public/art/garage/` as | What |
|---|---|---|
| 1 | `icons.png` | Four things for the shelf along the bottom |
| 2 | `frames.png` | Six plain plates and papers that words are put on. Their corners keep their size and their middles are stretched, so the middles must be plain |

```text
You are drawing the signs, papers and small things that the buttons of ONE anime-style game are made of. The game takes place in one painted garage. There are TWO sheets. Draw ONE sheet for each answer, as one image. Draw SHEET 1 now. When I write "next", draw SHEET 2, in exactly the same style. Do not put two sheets in one image.

The first attached picture is the finished garage. The second is a sheet of car parts by the same painter. Everything you draw will be cut out and laid over the garage, so it must look as if the SAME PAINTER painted it on the same day. Copy the style exactly:
- Hand-drawn dark brown-black ink outlines, a little uneven, thicker outside and thin for the details inside.
- Soft watercolour colour with visible brush texture, two or three shadow tones, and gentle warm lamplight from above.
- Slightly faded, natural colours. Real wear: scratches, scuffs, a little rust, rubbed edges.
- Real, believable objects with real depth and small true details. NOT flat vector icons, NOT clip art, NOT a glossy 3D render, NOT a photograph.
Do NOT draw the garage itself, and do not copy any object from the attached pictures.

SHEET 1: FOUR THINGS FOR A SHELF. Four, two across and two down. Each stands on its own flat foot, is about as wide as it is tall, and has a bold simple outline, because it will be shown very small.
Top row: 1. an old cream-coloured computer screen and keyboard, the screen dark green with four short plain bars of light on it. 2. an open red steel toolbox with a spanner, a ratchet and a coil spring standing up out of it.
Bottom row: 3. a small dark green steel box with one big round dial, two amber lamps and a short thick cable with a plug. 4. a round paper lantern standing beside a small potted pine tree.

SHEET 2: SIX SIGNS AND PAPERS. Six, three across and two down. Each is a flat, EMPTY rectangle seen EXACTLY from the front, twice as wide as it is tall, all six the same size, with straight level edges and small round corners. No perspective, no tilt.
In every one, all bolts, rust, chips and stains keep to the four corners and to a narrow border. The whole middle is plain and even, one colour with only soft brush texture, because words will be put on it.
Top row: 1. a brown wooden board with fine level grain, a small screw in each corner. 2. a red enamel sign plate with a thin cream line just inside its edge and a bolt in each corner. 3. a cream enamel sign plate with a thin dark green line just inside its edge and a bolt in each corner.
Bottom row: 4. a bare grey steel plate, rubbed and a little rusty at its corners, a bolt in each corner. 5. a plain card of thick cream paper with slightly worn edges, no bolts. 6. the lid of a dark green steel box with a raised rim all round and a large screw in each corner.

BOTH SHEETS
- Keep the number, the order and the places exactly as written, counting from the left and from the top.
- Every object is whole, all in one piece, with one closed ink outline round it. It fills about three quarters of its place. Wide empty white space between them: none touch, nothing is cut off.
- Plain pure white background (#FFFFFF) and nothing else on it: no floor, no wall, no shelf, no shadow under or behind anything, no frames, no grid lines.
- Pale things are cream or ivory, never pure white, and no white background shows through a hole in an object: fill it with a soft dark or grey tone.
- NO writing, letters, numbers, labels, badges or logos anywhere, and no copy of any real maker's design.
- Landscape, 4:3, at the highest resolution you can make, at least 2304 x 1728.

Draw SHEET 1 now.
```

### 6. The computer's market and its programs

Two sheets, in one conversation. Attach **the finished garage** (`public/art/garage/room.jpg`) and **the car parts** (`public/art/garage/parts.jpg`). Landscape, 4:3, at least 2304 × 1728. After the first sheet write `next`.

| Sheet | Save it in `public/art/garage/` as | What |
|---|---|---|
| 1 | `rare.jpg` | Nine rare things, sold only on the computer |
| 2 | `apps.jpg` | The computer's six programs |

```text
You are drawing the rare things that stand and hang in ONE painted garage, and the small pictures on its old computer, for an anime-style game. There are TWO sheets. Draw ONE sheet for each answer, as one image. Draw SHEET 1 now. When I write "next", draw SHEET 2, in exactly the same style. Do not put two sheets in one image.

The first attached picture is the finished garage. The second is a sheet of car parts by the same painter. Everything you draw will be cut out and put into the garage, so it must look as if the SAME PAINTER painted it on the same day. Copy the style exactly:
- Hand-drawn dark brown-black ink outlines, a little uneven, thicker outside and thin for the details inside.
- Soft watercolour colour with visible brush texture, two or three shadow tones, and gentle warm lamplight from above.
- Slightly faded, natural colours. Real wear: scratches, scuffs, a little rust, rubbed edges.
- Real, believable objects with real depth and many small true details. NOT flat vector icons, NOT clip art, NOT a glossy 3D render, NOT a photograph.
Do NOT draw the garage itself, and do not copy any object from the attached pictures.

SHEET 1: RARE THINGS. Nine, three across and three down.
Top row: 1. a small wooden model of a red shrine gate standing on a flat mossy stone base. 2. an old carved red goblin mask with a long nose, bushy cream eyebrows and gold eyes, seen exactly from the front. 3. an old wind-up gramophone standing on its flat foot: a dark wooden box with a big dull brass horn.
Middle row, each standing on its own flat foot: 4. an old tin toy of a low sports car of an invented design, pale blue, with a wind-up key in its side, seen exactly from the side. 5. an old round-bodied motor scooter of an invented design, faded mint green and cream, on its stand, seen exactly from the side, about one and a half times as wide as it is tall. 6. a green bronze temple bell hanging in its own low, heavy wooden frame.
Bottom row: 7. a big painted paper kite with the face of a fierce warrior, seen exactly from the front, wider than it is tall. 8. an old wooden wall clock with a round cream face, two hands and only small lines round it, a brass pendulum behind glass below. 9. a closed oiled-paper umbrella, dark red, hanging straight down by a short cord from its handle.

SHEET 2: SIX SMALL PICTURES FOR A COMPUTER. Six, three across and two down. Each is about as wide as it is tall and has a bold simple shape, because it will be shown very small.
Top row: 1. a clipboard of brown board with cream papers and a red clip, three plain grey bars on the top paper. 2. a small market stall with a red cloth roof and a wooden crate of goods. 3. a square tile showing from above a grey mountain road winding up through dark green trees, with one small red car on it.
Bottom row: 4. a small red car of an invented design seen from the side with a tall pile of crates and straw bales roped on its roof. 5. a thick closed book with a purple cloth cover, a blank cream label and a red ribbon. 6. a small framed painting of blue hills at dusk under a round cream moon, with a brush leaning on it.

BOTH SHEETS
- Keep the number, the order and the places exactly as written, counting from the left and from the top.
- Every object is whole, all in one piece, with one closed ink outline round it. It fills about three quarters of its place. Wide empty white space between them: none touch, nothing is cut off.
- Seen from straight in front, at its own height, unless it says otherwise.
- Plain pure white background (#FFFFFF) and nothing else on it: no floor, no wall, no shelf, no hook, no shadow under or behind anything, no frames, no grid lines.
- Pale things are cream or ivory, never pure white, and no white background shows through a hole in an object: fill it with a soft dark or grey tone.
- NO writing, letters, numbers, labels, badges or logos anywhere, no flags, and no copy of any real maker's design.
- Landscape, 4:3, at the highest resolution you can make, at least 2304 x 1728.

Draw SHEET 1 now.
```

### 7. The livery sheet (later)

**Nothing in the game reads this yet.** It is here so the owner can see where the car is going, and say whether these are the right six. Square.

```text
Draw a sheet of SIX flat emblems for the doors and the bonnet of a car in a game. Each will be cut out, given two colours by the player and laid on the car's body, so clear, simple shapes matter more than detail.

THE SIX EMBLEMS, in this order
1. TOP LEFT: three long, curling waves, one behind another.
2. TOP MIDDLE: a running hare, stretched out at full speed, seen from the side.
3. TOP RIGHT: a branch of plum blossom with five open flowers.
4. BOTTOM LEFT: a crane in flight, its wings raised, seen from the side.
5. BOTTOM MIDDLE: a round paper lantern with three speed lines behind it.
6. BOTTOM RIGHT: a mountain with a road winding up it, inside a ring.

EACH EMBLEM MUST HAVE
- Only TWO flat tones: plain black for its main shape and plain mid-grey (#808080) for its second colour. The game replaces both.
- Bold shapes with smooth, closed edges, like a paper stencil or a dyed cloth.
- Everything that moves facing to the LEFT.

THEY MUST NOT HAVE
- Gradients, shading, texture, outlines in a third tone, or thin lines that would vanish when small.
- Writing, letters, numbers, a real family crest, a real company's mark or a real team's design.
- A car, a background shape or a frame, except the ring of number 6.

LAYOUT
One image, 2400 x 1600, a grid of three across and two down, one emblem in the middle of each square. Each fills about three quarters of its square. None touch, nothing is cut off.

RULES
- Completely flat. No perspective, no light, no shadow.
- Plain pure white background (#FFFFFF). No labels, no numbers, no borders, no grid lines.

Return one finished image.
```

### 8. The big things, from every side

Nine sheets, one thing on each, in one conversation. Attach **the finished garage** (`public/art/garage/room.jpg`) and **the sheet of big things** (`public/art/garage/large.jpg`). Landscape, 3:2, at least 2304 × 1536. After each sheet write `next`. If the program cannot draw that large, ask for one view in each image; do not enlarge a small one.

Save them in `public/art/garage/turns/` as `sofa.jpg`, `fridge.jpg`, `vending.jpg`, `arcade.jpg`, `capsules.jpg`, `stove.jpg`, `guitar.jpg`, `tanuki.jpg`, `armour.jpg`, in that order. The sofa is the one that needs it most.

```text
You are drawing the big things that stand in ONE painted garage, for an anime-style game. Each thing is drawn from SIX sides, so that it can stand against any wall. There are NINE sheets, one thing on each. Draw ONE sheet for each answer, as one image. Draw SHEET 1 now. When I write "next", draw the next sheet, in exactly the same style. Do not put two things in one image.

The first attached picture is the finished garage. The second shows the same nine things, each from one side, by the same painter: keep their design and their colours. Everything you draw will be cut out and put into the garage, so it must look as if the SAME PAINTER painted it on the same day. Copy the style exactly:
- Hand-drawn dark brown-black ink outlines, a little uneven, thicker outside and thin for the details inside.
- Soft watercolour colour with visible brush texture, two or three shadow tones, and gentle warm lamplight from above.
- Slightly faded, natural colours. Real wear: scratches, scuffs, a little rust, rubbed edges.
- Real, believable objects with real depth and many small true details. NOT flat vector icons, NOT clip art, NOT a glossy 3D render, NOT a photograph.
Do NOT draw the garage itself.

THE SIX VIEWS, three across and two down, the same on every sheet
Top row: 1. exactly from the front. 2. turned halfway, so that the front and the side on YOUR LEFT are both seen. 3. turned halfway the other way, so that the front and the side on YOUR RIGHT are both seen.
Bottom row: 4. exactly from the side that was on your left in view 2. 5. exactly from the back. 6. exactly from the side that was on your right in view 3.

ALL SIX VIEWS ARE THE SAME SINGLE THING
- The same shape, the same proportions, the same colours. Every scratch, patch, button and knob is in the same place on the thing, seen or hidden as it turns.
- The same size in every view: the same height from its foot to its top, and all feet in a row on one level.
- Seen from the height of a standing person's eyes, a few steps away, looking very slightly down, so that a little of its top shows if the thing is lower than a person. Upright lines stay upright.

THE NINE SHEETS
SHEET 1: a worn dark green leather sofa for two with a patched seat and short wooden feet. 146 cm wide, 84 high, 84 deep. The back is plain stitched leather.
SHEET 2: a rounded pale blue refrigerator with one door and a chrome handle. 64 cm wide, 130 high, 60 deep. The back has dark cooling pipes.
SHEET 3: an old drinks machine, faded red and cream, with rows of plain coloured cans behind its lit window. 74 cm wide, 178 high, 66 deep. The sides are plain painted metal with some rust, the back is grey metal with an air grille.
SHEET 4: an old upright arcade machine with a dark screen, a joystick, coloured buttons and plain painted waves on both its sides. 66 cm wide, 166 high, 70 deep. The back is a plain black board with an air grille.
SHEET 5: two capsule-toy machines, one on top of the other, joined, with clear fronts full of coloured balls. 58 cm wide, 134 high, 46 deep. The sides and the back are plain painted metal.
SHEET 6: a round oil stove with a glowing orange window and an iron kettle on top. 40 cm wide, 78 high, 40 deep.
SHEET 7: a sunburst electric guitar of an invented shape leaning on a small black amplifier, joined to it. 60 cm wide, 100 high, 35 deep. No mark of any kind on the amplifier.
SHEET 8: a big glazed clay raccoon-dog standing up, with a straw hat and a round belly, a plain flask in one paw. 55 cm wide, 95 high, 50 deep. No writing on the flask.
SHEET 9: a suit of old Japanese armour, black and indigo with red cords, sitting on its wooden box. 80 cm wide, 130 high, 50 deep.

EVERY SHEET
- Keep the number, the order and the places of the views exactly as written, counting from the left and from the top.
- Every view is whole, all in one piece, with one closed ink outline round it. It fills about three quarters of its place. Wide empty white space between them: none touch, nothing is cut off.
- Plain pure white background (#FFFFFF) and nothing else on it: no floor, no wall, no shadow under or behind anything, no frames, no grid lines, no arrows.
- Pale things are cream or ivory, never pure white, and no white background shows through a hole in an object: fill it with a soft dark or grey tone.
- NO writing, letters, numbers, labels, badges or logos anywhere, and no copy of any real maker's design.
- Landscape, 3:2, at the highest resolution you can make, at least 2304 x 1536.

Draw SHEET 1 now.
```

### 9. The nitro bottle

One sheet. Attach **the finished garage** (`public/art/garage/room.jpg`) and **the sheet of parts** (`public/art/garage/parts.jpg`). Landscape, 3:2, at least 2304 × 1536. Save it as `public/art/garage/nitro.jpg`.

```text
Draw ONE sheet with ONE car part on it, seen from SIX sides, for an anime-style game. The first attached picture is the garage it will stand in. The second shows the other eight parts, by the same painter. What you draw will be cut out and stood beside them, so it must look as if the SAME PAINTER painted it on the same day. Copy the style exactly:
- Hand-drawn dark brown-black ink outlines, a little uneven, thicker outside and thin for the details inside.
- Soft watercolour colour with visible brush texture, two or three shadow tones, and gentle warm lamplight from above.
- Slightly faded, natural colours. Real wear: scratches, scuffs, a little rust, rubbed edges.
- A real, believable object with real depth and many small true details. NOT a flat vector icon, NOT clip art, NOT a glossy 3D render, NOT a photograph.
Do NOT draw the garage itself or any of the other parts.

THE PART: a nitrous bottle for a car. An upright steel cylinder with a rounded shoulder, painted deep blue, the paint chipped to bare metal at its edges. A brass valve on top with a small red hand wheel, and a short braided steel hose curling down from the valve to the bottle's side. Two bright steel clamps round its body, joined to a small dark steel stand that it stands on. A plain cream paper label with one orange flame painted on it and nothing written. About 22 cm wide and 62 cm high.

THE SIX VIEWS, three across and two down
Top row: 1. exactly from the front, the label facing you. 2. turned halfway, so that the front and the side on YOUR LEFT are both seen. 3. turned halfway the other way, so that the front and the side on YOUR RIGHT are both seen.
Bottom row: 4. exactly from the side that was on your left in view 2. 5. exactly from the back, the clamps' bolts showing. 6. exactly from the side that was on your right in view 3.

ALL SIX VIEWS ARE THE SAME SINGLE BOTTLE
- The same shape, proportions and colours. Every scratch, bolt and the hose are in the same place on it, seen or hidden as it turns.
- The same size in every view, and all feet in a row on one level.
- Seen from the height of a standing person's eyes, a few steps away, looking very slightly down. Upright lines stay upright.

THE SHEET
- Every view is whole, all in one piece, with one closed ink outline round it. It fills about three quarters of the height of its place. Wide empty white space between them: none touch, nothing is cut off.
- Plain pure white background (#FFFFFF) and nothing else on it: no floor, no wall, no shadow under or behind anything, no frames, no grid lines, no arrows.
- Pale things are cream or ivory, never pure white, and no white background shows through a gap between the hose and the bottle: fill it with a soft dark tone.
- NO writing, letters, numbers, badges or logos anywhere, and no copy of any real maker's design.
- Landscape, 3:2, at the highest resolution you can make, at least 2304 x 1536.
```

### Why the prompts say what they say

- **The guide is attached because the camera cannot be found again afterwards.** The farmhouse's inside had to be fitted to the car by four measured numbers. Painted over a guide, the room fits by itself. If a painting comes back with the door or the turntable moved, ask again; do not try to correct it.
- **The shelves, hooks and wall are bare** because the game fills them. Anything painted there would show behind what the player hangs.
- **The door is painted shut** because the game takes the door out of the painting to roll it up.
- **The turntable is only rings** because it is painted once and the car turns on it. A mark on it would stay still while the car went round.
- **The rims' gaps are near-black and their metal is light** because darkness is how the gaps are found. A black rim would be cut away with them: black is made by the game's gunmetal, on a silver drawing.
- **The order matters.** The sheets are cut by place: whatever is top left becomes the first thing, and so on.
