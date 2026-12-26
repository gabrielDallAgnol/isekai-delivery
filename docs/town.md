# The town

24 December 2026. A whole post town to drive through, every building made from the owner's one wall sheet and one thatch square. It was built the day the owner saw the house look test on his phone and said he liked the painted house better than the generated one ("it looks more clean") and asked for "a full city using that", with different kinds of building from the same pictures.

## Running it

- `npm run dev`, then `http://127.0.0.1:5174/` (the page with no switch is the town; `?town` says it outright, `?house` is the house look test). The buttons **town** and **house test** change between them.
- `&seed=7` lays out another town. With no seed it is always the same one (1603).
- It starts in a golden evening, for now. **dusk** turns that into the day and back, over about four seconds; `&hour=day` starts by day. **glow** leaves out the evening's glow alone, for a slow phone. See [The evening](#the-evening).
- The button with a season's name on it goes on to the next one: spring, summer, autumn, winter, turning over about four seconds. It starts in summer; `&season=winter` starts elsewhere. See [The seasons](#the-seasons).
- **from above** lifts the camera to look down on the town. **names** says what each building is.
- Arrows or WASD: up to go, down to brake and then reverse, Space for the handbrake (tap it with the steering held to start a drift, hold it to go right round), Shift or N for nitro, R to be put back. On a phone the left thumb steers and the right thumb has [a stick](#two-thumbs-a-wheel-and-a-stick): GAS in the middle, NITRO up, BRAKE down (held at a standstill, it reverses) and the HANDBRAKE in toward the middle of the page. A gamepad: left stick, the two triggers, A or the right bumper for the handbrake, B or X for nitro, Y to be put back. The car does nothing by itself (it used to drive on its own on a phone; the owner asked for this instead).
- The car is quick and can be drifted: see [Street handling](#street-handling). The dial shows its speed, its gear and how much nitro there is.
- Most of the small things break when the car hits them, a shop's lean-to and a shed can be brought down, and paper screens tear: see [Things break](#things-break). `&proving` puts a yard of things to break in place of the town.
- People live in it, on walkways along the two old roads: see [Walkways and people](#walkways-and-people). `&people=0` leaves them out, `&people=40` says how many there are, and `&standins` shows the figures drawn in code whatever the owner has drawn.
- **night** sends the hour on past the evening into the night and back; `&hour=night` starts there. **rich look** is the one switch for the night's lights, the car's lamps and shine, and speed at the picture's edges; `&rich=0` starts without it and `&rich=night,car` keeps only those kinds. See [The rich look](#the-rich-look).
- For a phone: `npm run build:portable`, or the artifact the owner was given.

## How one sheet becomes a town

**The sheet is taken apart** (`src/town/bays.ts`). A timber-framed wall is a row of bays between posts. The code finds the posts in the drawn walls, cuts out what stands between them and says what each bay is:

| Bay | From | Width |
|---|---|---|
| Plaster, wide | front wall | 1.77 m |
| Plank doors | front wall | 1.93 m |
| Paper screens | front wall | 2.91 m |
| Plaster, narrow | front wall | 0.89 m |
| Plaster | side wall, twice | 1.10 m |
| Slatted window | side wall | 1.57 m |

**The bays are put back together** in any order and number, post, bay, post, bay, post, as a new wall. Every pixel of such a wall is the owner's; the code draws nothing on it but the soft shade under the eaves (as the house test does) and, for a storehouse, a paler plaster. An upper storey's wall is the same bays without the boards at their foot.

**A building is a wall on each side and a roof** (`src/town/builder.ts`): the painted shell of the house test, made general. Corner posts, the beam under the roof, the eaves, awning posts and gable posts are real timber, because depth there is what makes a flat wall read as a building. The roof is the drawn thatch on one of four shapes: hipped, gabled, hipped below and gabled above (the farmhouse's own roof, as the owner's cut-out drawing has it), or a point. Four tones of the one thatch stand for fresh straw, weathered straw, mossy straw and dark boards.

| Building | Its walls | Its roof | In the town (seed 1603) |
|---|---|---|---|
| Farmhouse | plaster, door, screens, plaster | hipped and gabled, steep | 18 |
| Long farmhouse | plaster, screens, door, screens, plaster | hipped and gabled | 10 |
| Row house | door and screens (or plaster), two to four homes long | gabled, low | 10 |
| Shop | door and screens, a lean-to on posts along the front with a dyed curtain over the way in, sometimes a lantern | gabled or hipped | 18 |
| Inn | two storeys, screens above and below, a skirt of roof between them, curtain and lanterns | hipped and gabled | 4 |
| Merchant's house | two storeys, slatted windows above | gabled, or hipped and gabled | 2 |
| Storehouse | pale plaster, one door, walls made taller | gabled, dark boards | 18 |
| Shed | one door | a point, or hipped | 22 |
| Tea house | screens, a red curtain; a bench under a red parasol beside it | hipped | 1 |

Also made from the same parts, and from a few flat colours: a gate at each end of the main street, everything in the square, and what stands at each door. These are "The small things", below.

**The town is laid out from a number** (`src/town/plan.ts`): a main street with a cross street through its middle and a square at the crossing, two lanes behind the main street and two more joining them, so there are blocks, and a road in a loop round the whole of it ([Room to drive](#room-to-drive)). Shops and inns stand at the middle, houses further out, storehouses and sheds inside the blocks, twelve farmhouses outside.

**Everything that shares a material is joined into one mesh.** (Counted when the town had 103 buildings; it now has 153.) 103 buildings and all their things are 86 meshes (96 before the small things were made properly: they use fewer colours than the boxes they replaced). Measured in the lab from the car in the middle of the main street (software drawing, so only the counts mean anything): 535 draw calls and 369,000 triangles a frame on a phone's settings, 699 and 458,000 on a desktop's. Most of both are the trees, not the town. `npm run play -- "?town&quality=low&blind" run=scripts/runs/props.js` gives the numbers again.

## The small things

24 December 2026, the same day. The owner drove the town on his phone and asked for the small things to look better. They had been made in a hurry from plain boxes, rods and cones, and most of them read as dark blobs. They are now made one by one in `src/town/props.ts`, each a plain function that takes the builder and a place.

**What there is.** Every one is cel shapes with an ink outline, as the buildings are.

| Thing | What it is made of |
|---|---|
| Barrel, tub, bucket | staves (the owner's boards), dark hoops, a pale lid or blue water; the bucket has its bar handle |
| Rain barrel | a barrel under a board with three buckets stood on it, as a street kept against fire |
| Sake cask | the owner's thatch as straw matting, two turns of rope, a pale lid with a rope across |
| Rice bale | a drum of his thatch whose dark courses are its ropes, a round straw cap on each end |
| Crate | his boards, a batten near the foot and the top, a lid |
| Handcart | two spoked wheels, a bed of boards on two beams that run on as the shafts, a bar to pull by; it rests on its shafts and can carry bales or crates |
| Stone lantern | a foot, a shaft, a table, a lit box between four posts, a wide cap, a jewel |
| Paper lantern | lit paper, three dark ribs, a dark cap at each end, hung from the lean-to's rail beside the curtain |
| Shop's curtain | one cloth along the top, slit into strips below, a white disc or ring on each strip |
| Banner | a pole, a bar at the top, ties, a band of a second colour |
| Signboard | a pale plank under a strip of roof, standing on the lean-to, one plain shape painted on it |
| Well | a ring of sixteen stone blocks in two courses, a roof on two posts, a pulley and rope, two buckets |
| Watch tower | braced legs, a railed floor, a ladder, a roof, and a bell hung out under the eave; a rain barrel at its foot |
| Notice board | on a bank of stone by the highway: two posts, a strip of roof, a wall of boards, four blank slips |
| Tea house's seat | a bench under red felt with a pale edge, a tray of tea, a red parasol on pale ribs |
| Gate | as before, with braces, a paper lantern under each end of the beam and a wing of fence to each side |
| Fence | his boards under a rail, a post every few strides |
| Straw stack | his thatch as a skirt of sheaves with a hat of straw tied over the pole |
| Firewood | a dark block that is the shadow between the logs, their cut ends pale or weathered, a row of logs along the top |
| By a door | a ladder against a wall, a broom, a stone to step up by with clogs on it, a pine in a blue pot, a trough, persimmons drying on strings under an eave |

Nothing is written anywhere, and a crest is a plain disc or a ring.

**The palette is small on purpose**, because a new colour is one more thing to draw each frame: the owner's boards and thatch; the buildings' dark timber; a worn wood, a pale wood, a grey stone, a near-black; four dyes (indigo, madder red, moss green, persimmon), which also colour water, pine needles and fruit; and lit paper. The dyes are taken down a little from their numbers, or they are louder than anything painted. The boards, the straw and the three plain colours give off a little of their own colour, as the walls do, so they can be read in the shade of a lean-to.

**Where they stand.** Each kind of building has what belongs to it (`dress` in props.ts):

- A shop: its goods between the posts of its lean-to and its wall, in the stretch that is not before the door (barrels, bales, crates, a cask and a tub, or a pine and a barrel); a signboard on the lean-to over the way in; at some a banner beside an end post.
- An inn: a lantern at each end of its curtain, three casks, a bench, and a barrel, a tub or a crate.
- The tea house: a bench and a tray under its lean-to, and its seat under the parasol in the square.
- A merchant's house: a curtain on the wall over its door, a pine at each side, firewood or a low crate.
- A storehouse: three bales by the door (on a lane, where there is no room, at the side, with two low chests by the door), a ladder up one wall at six in ten, a cart at some.
- A shed: firewood along one side, or a tub, a bucket or a ladder.
- A row of houses: at each door a stepping stone; between doors a broom, a bucket, a pine or firewood; at one end the rain barrel.
- A farmhouse: firewood under the eave, at half of them persimmons drying over the screens, a bucket or a broom by the door. Outside the town it also has its fence and its straw stacks, and seven farms in ten have a cart or a trough in the yard.
- The square: the well, the watch tower, the notice board turned to the crossing, the tea house's seat, a cart before the inn, a stone lantern at each side of the way to the inn's door.

**The street is kept clear.** Nothing stands nearer the middle of a street than 0.45 m past its edge, which is where the nearest lean-to post can be; goods stand between a lean-to's posts and its wall. A house with no lean-to has only half a metre before that line, so what stands at its wall is slim. Measured for three towns (seeds 1603, 7 and 42): none of the circles the car is kept out of is nearer.

**What the car cannot drive through.** Anything bigger than a bucket, a broom or a stepping stone has a circle in the plan's list: about 510 circles where there were 88, most of them along the fences, which had none. What stands under a lean-to has none of its own, because the building's box already covers it.

**What it costs.** A frame from the middle of the main street went from 548 draw calls to 535 and from 313,000 triangles to 369,000 on a phone's settings (712 to 699 and 401,000 to 458,000 on a desktop's). A triangle is counted once when drawn, once more if it throws a shadow, once more for its outline, so hoops, ropes, ribs and caps do neither.

**The town did not move.** The dice of the houses that trade and of the farms' stacks are still thrown in the plan, one for one as before, so every building and every tree stands where it stood (checked for seed 1603). Everything else about the small things is thrown from where the building stands.

Pictures: `scratch/shots/props_*.jpg` and `close_*.jpg`, from `scripts/runs/props.js`.

## The drive

24 December 2026. The owner drove the town on his phone and said: "let's make the car able to drift since is the nice part". Until then the car went where it was steered and never slid. `src/car/labDrive.ts` is now a small model of a rear-driven car on a dirt road, and both labs drive it. It is not yet the game's handling ([concept.md](concept.md), "The verb": cargo, the bell and a physics body are still to come).

**Two handlings (added the same evening).** The owner drove it and said the car was "a bit hard to handle", and asked whether it was tuned for professional drivers. It was tuned for sliding: any firm steering with the throttle down was taken as asking for a slide of about 30 degrees, and on keys or a thumb, steering is nearly all or nothing. A clumsy driver was written to measure it (`scripts/runs/novice.js`: keys only, a slow reaction, no counter-steer, no handbrake, following the real pass down):

| The clumsy driver, on the real pass | Drift handling | Easy handling |
|---|---|---|
| At a gentle pace (11 m/s) | Reached the foot; slid for 26 s of 157, to 82 degrees | Reached the foot; slid for 1.2 s; hit one thing |
| At a brisk pace (16 m/s) | Left the road and stayed stuck in the trees | Reached the foot; slid for 0.3 s; hit one thing; never stuck |
| At a fast pace (21 m/s) | Left the road and stayed stuck | Reached the foot; hit five things; stuck for 2.4 s in all |
| With the throttle never lifted | Left the road and stayed stuck | Reached the foot in 122 s; hit three things; stuck for 2.5 s in all |

So the car had an **easy handling** unless asked otherwise, and the old tuning became the **drift handling** button (or `&handling=drift`), remembered between visits. The easy handling was slow (20 m/s at most) and safe, and it has since been replaced: see [Street handling](#street-handling), just below. Its numbers in the table above, and in the older sections of this page, are history.

- **Drift:** as described below. Its eight manoeuvres measure the same, but for the two things changed for everyone.

### Street handling

25 December 2026. The owner asked for "the game feeling in terms of driving to be more like a nfs game", and said the town's space did not help. Street handling takes the easy handling's place (in the code and in what is saved it is still `easy`). It is an arcade car, and not a real one: far more grip than a dirt road has, all four wheels pulling, a slide that one tap starts and the steering keeps, and nitro.

- **It is quick.** 100 km/h in 3.9 s and 140 km/h at most, where it was 72 km/h. With every part bolted on, 2.1 s and 166 km/h.
- **It holds its line.** With no slide asked for, full lock at any speed never put the tail out more than 10 degrees. Below about 50 km/h the steering is held to about 80 degrees of turn a second: the tyres could hold more, but a tap of a key then put the car across the road.
- **A drift is started with a tap.** Steer and tap the handbrake (Space, or flick the stick to the handbrake and back). The slide goes on by itself, at about 30 degrees, for as long as the throttle is down. It turns the car more sharply than grip does, and costs some speed ([Friction](#friction)). See [A tap is a drift](#a-tap-is-a-drift).
- **Drifting fills the nitro.** Two and a half seconds of drift is about two thirds of the bar; going fast fills it too, slowly. A full bar burns for 3 s and takes the car to 177 km/h (212 with every part). (That is here and in `street.mjs`. In the garage's game nitro is a [part from the shop](garage.md#upgrades-better-plainly) in three sizes, and a car without it has no place for it on the stick, no bar and no burst. This is the middle size.)
- **A wall is scraped, not hit.** Into a wall 15, 30 and 60 degrees off its line at 28 m/s with the throttle held, the car was doing 36, 32 and 23 m/s a second or two later.
- **The camera shows it** (`src/world/chase.ts`). It drops and closes in as the car speeds up, the view widens from 54 to about 76 degrees, more on nitro, it hangs back a little under power, looks further ahead, and trembles near top speed (not for whoever has asked their machine for less motion). The speed lines go by the car's own top speed.
- **A dial and a steering wheel** (`src/car/dial.ts`). The dial: km/h, gear, revs and nitro, at the foot of the page in the middle. The wheel shows how far over the hands have the steering (not the road wheels, which the car works by itself in a slide): on the right where keys drive, on the left under the steering thumb on a phone. The gears are for show and for a small dip in the pull at each change. **Flames** at the back while nitro burns (`src/car/flames.ts`).

`node --experimental-strip-types --no-warnings scripts/runs/street.mjs` measures all of that in a second, with no page:

| | Measured |
|---|---|
| 0 to 100 km/h; at most; with nitro | 3.9 s; 140 km/h; 177 km/h |
| The same with every part | 2.1 s; 166 km/h; 212 km/h |
| Braking from 140 km/h | 2.4 s, 47 m |
| Circle on full lock from 10, 20, 30 and 36 m/s | 11, 27, 57 and 75 m radius |
| A tap (0.06 s) of handbrake at 18 m/s, steering held: turned in 2.5 s | 162 degrees; the tail out 34 to 52, wherever it is let get to; never under 14.7 m/s |
| Straight again once let go | 0.7 s |
| One slide straight into another | 51 degrees one way to 50 the other |

#### A tap is a drift

25 December 2026, later. The owner: "when I tap to drift and go sideways the car come back straight. Some time it does not turn properly." Both were true, and are measured in [bench.md](bench.md#the-handling-the-same-evening). Why, and what was done:

| What was wrong | What it does now |
|---|---|
| The handbrake had to be held an eighth of a second **with** the steering already well over. A quick tap, or one just before the steering, started nothing | Any tap asks for a slide, and the asking stands for 0.3 s, so the steering may come before, with or after it. A short tap starts the same slide as a long one (`ASKS`, `SWINGS_IN`) |
| A thumb that came off GAS and tapped DRIFT, as the pedal itself says to, had let the throttle go, and nothing slides without it | On the stick that took the pedals' place the handbrake always has the accelerator with it |
| The steering let go for 0.12 s, or held the other way for 0.3 s, or any lift of the throttle, ended it | 0.6 s let go or 0.45 s lifted (`LETS_GO`, `LIFTS`): a correction is not the end. Held the other way, it does not end at all: see [Across, and right round](#across-and-right-round) |
| The other way only ended it | Steering brings the tail in or pushes it further out: see [A free tail](#a-free-tail) |
| The tyres took hold again all at once, and threw the car straight | They take hold over 0.4 s (`TAKES_HOLD`); steer in again before that and it slides on |
| A slide swung out to 47 degrees and back to 20 before it settled | It was then held at an angle for the driver, which the owner had taken off again: see [A free tail](#a-free-tail) |
| A slide thrown over to the other side was still taken for the old one, and ended | Each tap says anew which way |
| On grip, hard cornering hung the tail out 5 to 7 degrees, which was taken for the start of a spin: the wheels were turned straight and the power cut, in the middle of the bend | That much is let be (`EASY_HANGS`) |
| The engine pushed on in a tight bend, so a stronger engine ran wider | With the wheel far over it pushes only so hard, whatever is bolted on (`BEND_PUSH`) |

##### Two thumbs: a wheel and a stick

25 December 2026, the same evening. The owner: "What if instead of a bunch of buttons we have two analogics one each side, where one is the steering wheel and the other you drag", and "You can get rid of the drift and just keep handbrake and brake". So on a phone there are two round things and no buttons (`src/input.ts`):

- **Left, the steering wheel.** The thumb slides sideways from wherever it lands on the left half of the page, as before, and the wheel turns with it.
- **Right, the stick.** A thumb down on the middle is GAS. Pushed 32 px up it is NITRO (once there is a bottle), down BRAKE, in HANDBRAKE; back within 23 px of the middle it is GAS again. NITRO and HANDBRAKE keep the gas down. Out to the right is nothing, so still GAS. Past the edge it stays the side it went to, and the knob says which.
- **There is no DRIFT.** It always was the handbrake. A flick to it and back is a drift, and held it takes the car right round.

##### Across, and right round

25 December 2026, later again. The owner: "to be able to start going to the other side if I'm to fast during drift I can only do by pressing drift again", and "I cannot do a 360 middle drift or do a drift with the car backwards to then go forward again". And: "I want to feel natural, in a similar way people do in real life." So neither is a trick with a button of its own. Both come of what the hands do:

- **Across.** The steering held right over the other way for longer than a correction (0.35 s, `CROSSES`) swings the car through straight and into a slide to that side, as a driver throws its weight over. No second tap. Let go on the way across, and it is over.
- **Right round.** The handbrake locks the rear wheels for as long as it is held, with the clutch down. Past 0.36 s with the steering over (`FREE_AFTER`) nothing steadies the tail any more, and the car goes on turning while it travels the way it was going, sideways, backwards and round. What it is let go at is what the driver has: with the throttle down, a tail within 98 degrees is caught into a slide (`CATCHES`); past that the turn carries on through backwards to the front, or steering the other way brings the nose back the way it came. With the throttle up nothing is caught.
- **What it costs.** Four sliding tyres scrub speed off: about 60% of it for one turn at 65 km/h (a quarter, until [the tyres were made to bite](#friction)). A car that runs out of way stops turning (`ROUND_FADES`).
- **A tap is still a tap.** Held for 0.35 s or less it is the same slide as before, to the degree.
- **The camera and the valley's map** follow the way the car is going while it turns, not its nose (`follow`).

##### Friction

25 December 2026, last. The owner: "sometimes I feel that it has too little friction ... the car goes with the movement but it is almost like it shouldn't, as a real life feeling". The bench said where:

| What was wrong | What it does now |
|---|---|
| Going fully sideways in a spin slowed the car by 0.3 g, near enough ice, where braking straight takes 1.6 | 0.6 g (`ROUND_GRIP`) |
| A slide held on the throttle cost nothing: at 65 km/h the car came out faster than it went in | It costs something (`SCRUBS`; less again since [Momentum](#momentum-and-going-where-it-points)), and its way is drawn round a little less hard (`DRAWN`). Still the quicker way round a bend, and the slower way out |
| After a bend on grip, with the steering let go and the wheels straight, the car went on turning by itself for most of a second | What it turns beyond what the hands ask is taken off it (`STOPS_TURNING`), unless the nose is coming back in line |

The numbers are in [bench.md](bench.md#friction).

##### A free tail

The same evening. The owner: "can we remove the force holding of the drift direction, I would like it to move more freely". Until then each position of the steering had its angle (31 degrees right in, 21 let go, 14 half way out), and a hand no real car has brought the slide there and kept it there. That hand is gone. Now:

- **The steering pushes, and does not place.** Held in, the tail goes on out; eased, it comes back; held out, it comes back quickly and then goes across. Where it is depends on what was done before, so a slide is kept by working the steering (`HANDS`, `WHEELS`).
- **Lifting off the gas** takes most of that push away, so the tail tucks in.
- **The tyres** pull the tail in, the more the further out it is, and take the swing out of it (`PULLS_IN`, `SWING_FADES`). That is all there is against it below 45 degrees.
- **Past 45 degrees** something leans on it (`LEANS`), so that the steering held right in ends at about 52 and not in a spin. A better differential puts that further out. To go right round is still the handbrake held.
- **The way it goes** is drawn round by how far out the tail is, and no more by where the steering is. So a deep slide turns harder, and costs more.

The numbers are in [bench.md](bench.md#a-free-tail).

**A try-out: no limit.** The owner then asked to try it without what leans on the tail past 45 degrees. It is a choice of its own, "Street, no limit", in the garage's ECU, a button on `?flat`, or `&handling=free` (`LabDrive.spins`); street handling itself is untouched. Held right in, the tail goes on out and past 65 degrees it is lost (`LOST_FROM`): the car goes round once and is caught. Letting go or steering the other way before that saves it.

| Steering held right in from the tap, no limit | From 45 km/h | From 65 km/h | From 90 km/h |
|---|---|---|---|
| The car as found spins after | 2.7 s | 2.4 s | 2.4 s |
| With every part | does not | does not | does not |
| With every part and the Sideways preset | 2.5 s | 2.1 s | 2.0 s |

It takes 1.2 to 1.3 s to go round, and leaves 29 to 54% of the speed. Let go at 60 degrees, no car goes past 63.

##### Momentum, and going where it points

The same day. The owner: "If I'm backwards and start accelerating with the steering wheel in the default position the car turns 180 degrees instead of going straight to where he is pointing", and "the car does not have momentum so is difficult to maintain a drift". Both were so:

- **Backwards.** After a spin, the throttle carried the turn on until the nose was round to the way the car was going, whatever the hands did. That is now only done with the steering over. With it straight the turning stops, the nose stays where it points, the car slides its speed off and drives away that way (`facing`).
- **Momentum.** The two changes above had made a slide dear: at 65 km/h with the steering held in it lost 16 km/h in four seconds. It is half as dear side on and much less so in a shallow slide (`SCRUBS`), and the tail is pulled in less hard (`PULLS_IN`, with `HANDS` to match). Let go of the steering and it goes on for 0.6 s and not 0.35 (`LETS_GO`).

The numbers are in [bench.md](bench.md#momentum).

The pattern is the one [other games were seen to use](research/real-places-and-games.md#1-drifting-on-a-mountain-road): one clear trigger, then a state of its own in which the steering places the car and does not spin it.

The clumsy driver of the table above, down the real pass, with the handling before and now (the same run on both; since the pass and the handling have changed, he now hits 4, 5, 4 and 11 things, where just before this change he hit 3, 5, 4 and 16, and reaches the foot each time):

| | Easy handling, just before | Street handling |
|---|---|---|
| Gentle (11 m/s) | 135 s; hit nothing; 31 s with its middle more than 3.5 m from the road's | 131 s; hit two things; 47 s |
| Brisk (16 m/s) | 120 s; one; 13 s | 95 s; three; 38 s |
| Fast (21 m/s) | 118 s; four; 18 s | 78 s; one; 25 s |
| Throttle never lifted | 115 s; three; 9 s | **Did not reach the foot.** At up to 120 km/h it left the road, and ended stuck in the trees |

So it is not the forgiving car the easy handling was. It cuts the bends more, and the pass now has to be braked for. The pass itself was not changed. A driver who never lifts has R.

The drift handling did not change: `scripts/runs/drift.js` with `&handling=drift` prints what it printed before, line for line. (Nitro burns in either handling.)

All of this is numbers and pictures. Nobody has felt it with their hands yet. There is also still no engine sound, which is a large part of how fast a car feels.

### Room to drive

25 December 2026, the same evening. What was wrong with the town, measured: the main street was 7 m from house to house, and the walkways had since taken all but 4.6 m of that, for a car 1.7 m wide that slides at 30 degrees. Every way through it ended in a right angle or a field, and the cross street ran out through the rice.

| | Was | Now |
|---|---|---|
| Main street, house to house; clear between the kerbs | 7 m; 4.6 m | 12 m; 9.6 m |
| Cross street, the same | 6 m; 4 m | 11 m; 8.6 m |
| Lanes behind the main street | 5 m | 8 m, further out |
| **A loop road round the whole town** | none | 13 m wide, with wide bends, joined to every road out |
| Corners where streets meet | houses up to the corner | kept open for 4.5 m |
| Buildings | 103 | 153 |

The fields and farms moved outward to make room. The big red gate is wider, and so is the garage's door in it. The doors that jobs and errands go to are named by their order along the street, so those were pointed at the right houses again ([garage.md](garage.md)).

A driver written in code, on keys alone, drove a lap of the loop in 30.3 s: 98 km/h on average, 126 at most, nothing hit, 5.4 s with a wheel off the road. Everything that stands on a road or within reach of it was looked for along all seven roads: nothing does.

**Changed for everyone, in both handlings** (found by two testers who measured the first easy handling):

- **A hill cannot run away with it.** Past its top speed the engine holds the car back, so a slope adds little to it.
- **It stands where it stops.** With no pedal down the car does not roll back down a climb.
- **It comes away from what it hits.** Held on the throttle against a tree or a wall, the nose is turned along it and the car comes off; it used to stay there until it was reversed. Scraping along a wall takes off much less speed. If the car does stand still on the throttle for a second and a half, the page says how to back up.
- **A stop is a stop.** After braking to a stop the brake has to be held half a second more before it backs the car up.
- **The pedals.** (They are [a stick](#two-thumbs-a-wheel-and-a-stick) now.) A steering thumb that lands near the left edge of the screen can still reach full left lock. On a phone the help words are under the buttons, where the hands do not cover them.

Not changed, and still true: two fingers on one pedal, or a second steering thumb, are not handled well; the late steering on keys costs about a tenth of a second in a swerve; none of this has been felt by anyone but the owner.

**How to slide it, in the drift handling.** Any of these swings the tail out; the faster the car, the more readily.

- Turn in hard and lift off the throttle.
- Turn and brake (a gentler one).
- Turn and pull the handbrake (Space, or the stick's HANDBRAKE).
- Hold the steering and the throttle out of a slow corner.

Then hold the throttle and keep the steering held, either way: into the turn for a deep slide, against it for a shallow one. Let the steering go and the car straightens under power. Let everything go and it straightens sooner.

**What the model is**

- One body on the ground with a speed along its nose, a speed sideways and a rate of turning. Half its weight is on each axle at rest. The weight moves back under power, forward under brakes and to the outside of a turn, and each of the four tyres can push only as hard as the weight on it allows.
- A tyre pushes against whichever way it is slipping over the ground. The push rises quickly with a little slip and then bends over; it never falls, so grip comes back as smoothly as it went. A tyre has one budget: what it spends on driving or braking it cannot spend on holding the car's line. Every slide comes from that one rule.
- The engine drives the rear wheels. Its push fades to nothing at 26 m/s, and it answers the pedal a little late, so a tap of a key is not a kick. Lifting off slows the car through the rear wheels.
- The brake pedal works on all four wheels, half front and half rear, and never locks one. The handbrake locks the rear two.
- Steering lock is 32 degrees at a standstill and falls to about 8 at top speed.
- A slope pulls the car downhill at half its true strength, so a parked car creeps and does not race. The land is given to the model as one function, `drive.ground`; with none set the ground is flat. The model gives back the car's height, pitch and roll, and `poseCar` (`src/car/pose.ts`) puts the picture there.
- Buildings, posts and the edge of the land take away the car's speed into them and rub off the rest. They never push it back.

**Measured** by `npm run play -- "?town&blind" run=scripts/runs/drift.js`, which drives each manoeuvre through the lab's own keys on open flat ground. These are the numbers from the last run. Nobody has yet felt any of them.

| Manoeuvre | Wanted | Measured |
|---|---|---|
| 1. Full throttle in a straight line | About 26 m/s, in about 8 s, with no wander | 20 m/s in 4.3 s, 25 m/s in 7.4 s, 25.3 m/s after 8 s, 26.0 m/s at most. It did not leave its line at all |
| 2. A steady bend at half lock and 12 m/s | Slip under about 6 degrees | 1 degree, cornering at 0.63 g |
| 3. At 18 m/s, full lock and lift off; then throttle and opposite lock; then everything let go | Slip passes 20 degrees, stays between 20 and 45 for at least 2 s, and is back under 5 within 2 s | 15 degrees after 0.8 s of the lift. With throttle and opposite lock it passed 20 after 0.6 s and stayed between 20 and 25 for the remaining 3.4 s, at 15 m/s or more. Let go, it was under 5 for good after 0.6 s and did not swing the other way |
| 4. Handbrake turn from 14 m/s, full lock, held to a stop | Turns at least 90 degrees, not past about 200 | 114 degrees in 2.2 s. The slide reached 63 degrees. The car never moved tail first |
| 5. Full lock and full throttle from rest, 6 s | It circles with the tail out and does not spin on the spot | A circle 11 m across, 433 degrees round in 6 s, the tail 13 to 29 degrees out from the third second on |
| 6. At 20 m/s, full lock and throttle held 5 s, keys only, no counter-steer | It does not end up going backwards | The slide reached 38 degrees and held at 34. Speed along the nose never fell under 11.7 m/s |
| 7. Into a wall at 15 m/s, 30 degrees off its path | It stops or slides along, and is not thrown | It lost 2.7 m/s at the hit, went on 2 m along the wall and stopped against it. It never gained speed and did not pass through |
| 8. A 10 degree slope | Left alone it creeps at under 1.5 m/s after 3 s; it climbs under throttle | 1.1 m/s after 3 s and 2.2 m/s after 15 s. Under throttle it climbed 9 m in 5 s. Across the slope it slid 2 cm in 3 s. On the handbrake it did not move |

Also measured: at rest nothing moves. Backing up for 3 s with full lock turns the car 121 degrees, the same way as before (the old drive turned it 126). Braking from 20 m/s takes 2.4 s and 24 m.

**What helps the player.** A real car would do none of this.

1. **The counter-steer is done for them.** As the tail comes out, the front wheels are turned toward where the car is going, as a driver's hands would turn them. The picture shows it.
2. **A slide has an angle it settles at.** With the throttle (or handbrake) and the steering both held, the front wheels are worked to bring the slide to about 25 degrees with the steering held against it and about 33 with it held into the turn, and to keep it from rocking. So the keys' all-or-nothing steering cannot over-correct, and steering against a slide holds it and does not snap the car the other way.
3. **Letting go ends it.** With the steering let go the front wheels only follow the car, and the rear tyres pull it straight: in about a second with the throttle still held, and in 0.6 to 0.8 s with nothing held.
4. **The engine does not run out of breath in a slide.** In a slide that is being asked for, the rear wheels are kept spinning whatever the speed. The car is pushed no harder for it.
5. **It is caught before it comes round.** Past 40 degrees of slide (54 on the handbrake) the front wheels are turned right out and the car is turned back by a hand no real car has. It also cannot turn faster than 126 degrees a second.
6. **A little steering asks for nothing.** Under a quarter of the lock no slide is held, so a gentle bend at full throttle is only a bend.
7. The tyres never lose grip suddenly, and the brake pedal never locks a wheel.

**Seeing it.** Pale dust comes from the rear wheels while they slide, and a little from a hard start and from hard braking (`src/car/dust.ts`: one draw call, and nothing drawn or worked out when there is none). The camera swings round to where the car is going more than to where its nose points, so a slide is seen from the side. The body leans harder in a slide. Pictures: `npm run play -- "?town" run=scripts/runs/drift_shots.js`, saved as `scratch/shots/drift_*.jpg`.

**Not modelled**

- Gears, revs and any sound.
- The road. Grass, earth and the street all grip the same. (Snow grips less, and standing water and ripe rice slow the car: [The seasons](#the-seasons).)
- The wheels' own turning. In the picture the rear wheels roll at road speed even when they are spinning or locked.
- Springs. The body leans, and the wheels follow the banks and beds of the fields, but no other bump is felt and the car cannot leave the ground.
- A slope moves no weight between the tyres.
- A hit. The car is a circle to the buildings, as before: a wall takes speed away and never turns the car or marks it.
- Cargo, the bell and everything else in "The verb".

**Not checked**

- How it feels. All of the above is numbers and still pictures. The owner has to drive it.
- A real phone, and a real thumb on the stick.
- A gamepad.

## The evening

24 December 2026. The owner sent twelve pictures of a desert racing reel, each naming one rendering technique ("Fresnel rim light", "volumetric fog"), and asked how much of it makes sense here while the game stays anime. Four were already here (noise in the ground, soft shadows, an edge light, ACES). What the reel does not name is what changes it most: halfway through, a blue midday becomes a low golden sun. That is what was built, with the techniques that serve it in a drawn version.

| Technique | Here | Where |
|---|---|---|
| Low sun | 15 degrees up, ahead and to the left on the main street, a plain round disc. By day it stands 38 degrees up in the north west (from [look.md](look.md) on; it was 50 degrees up and behind, and everything was flat) | `src/look/hour.ts`, the table of hours |
| Edge light | Gold, only on edges turned to the sun and not in shadow | `LOW_SUN` in `src/look/toon.ts` |
| Subsurface scattering | A number for each material, `through`: cloth, leaves and rice are lit when the sun is behind them | the same |
| Emissive | Paper screens (found in the drawn walls by their paleness), paper lanterns and the car's four tail lamps light up late in the change | `paperOf` in `src/town/bays.ts`, `lightTail` in `src/car/car.ts` |
| Bloom, sun shafts | Made from the finished picture at a quarter size and less; only what is bright and warm spills | `src/look/grade.ts` |
| Volumetric fog | Far air that is gold toward the sun and rose away from it, thicker near the ground, so hills stand one behind the other | `src/look/air.ts` |
| Planar reflection | The rice fields ask the sky's own formula what they mirror, and look up how high the mountains stand that way. Nothing is drawn twice | `src/look/water.ts` |

**Left out on purpose:** normal maps and roughness maps (they break up the flat bands that make it look drawn, and the car is meant to be the only glossy thing), ambient occlusion over the whole picture, and caustics (there is no shallow water yet).

**The evening is what the town opens in**, since the owner saw it and asked for that "for now". The run files that do not set the hour take their pictures in it too.

**The day did not change**, except the rice fields, which were flat green-blue tiles and are now water with young rice standing in it, by day as well. Four views from before and after were compared pixel by pixel: only the fields differ.

**What it costs.** From the middle of the main street on a phone's settings: 515 draw calls by day and 527 in the evening. The glow is ten small passes. In the evening some surfaces also read the shadow map once more.

**Not done, not checked**

- Not run on a real phone. The glow button is there to find out whether the glow is what costs.
- What stands close to a field (trees, houses) is not mirrored in it, only a dark band along the far bank. The car is, as three plain boxes.
- Every paper screen is lit. Nobody is ever out.
- The hour does not move by itself. The concept's clock is the sun; this is the two ends of it.

Pictures: `npm run play -- "?town&blind" run=scripts/runs/hour.js`, saved as `scratch/shots/day_*.jpg` and `dusk_*.jpg`.

## The seasons

24 December 2026. The owner saw the evening, asked for it to be the default, and then: "start exploring other seasons and its effects also the wheel effect on water is not good".

A season is four numbers that always add up to one (`src/look/season.ts`), which every material reads, as it reads the hour. So any season can turn into any other while you drive, by day or in the evening.

| | Spring | Summer | Autumn | Winter |
|---|---|---|---|---|
| Light | Milky, rose in the far air | As it was | Clear and yellow | Pale and overcast |
| Trees | Cherries in blossom | Green | Maples and cherries red to gold, larches gold on the hills | Snow on the twigs and along the pines |
| Ground | Fresh green, petals lying in drifts | As it was | Straw, fallen leaves | Snow, thin on the roads; roofs, rocks and rails carry it too |
| Fields | Flooded, just planted | Rice standing in water | Drained, ripe and gold | Ice under blown snow, stubble |
| In the air | Petals | Fireflies over the fields in the evening | Maple leaves | Snow |
| Under the wheels | Water | Water | Rice goes down and slows the car | Tyre tracks, powder, about a fifth less grip |

**The trees.** Sixty cherries and 27 maples are new: along the fields, up the road from the pass, at the gates and round the square. They are the owner's sapling grown large. Its leaves are drawn as round clumps, and a season's colour is laid on by how light the drawing is, so the drawn shade and the ink line stay. Everything else stands where it stood.

**Wheels in water.** What was wrong: the car stood on top of the water, threw up road dust from it, and left no mark. Now (`src/car/splash.ts`, and `Fields` in `src/look/water.ts`):

- The fields have a muddy bed under the water and banks to climb over, and each wheel follows them.
- Each wheel throws water: the front ones out to the side in a fan, the back ones up behind, more on the side the car is sliding toward. Drawn as flat white shapes with a violet or blue shade that tear into holes and fall.
- Rings spread from the wheels and from drops that land; foam lies behind; the mirror breaks up round the car, and the car shows in it.
- Rice that is driven over lies down the way the wheel went, and stays down.
- Water slows the car. No road dust comes off it.

**What it costs.** From the middle of the main street on a phone's settings: 319 draw calls in any season, where the evening alone was 527. (Tree leaves used to be drawn even out of sight; now they are not, and the new trees are drawn all at once.) In water it is three more.

**Checked:** the drive on dry ground measures exactly as in [The drive](#the-drive). (That is the drift handling.) In winter, by the same run, the tail comes out sooner, a slide holds at 35 degrees and still never spins round, and a stop from the handbrake takes 2.7 s and not 2.2.

With the easy handling of that day, the clumsy driver of `scripts/runs/novice.js` was sent down the real pass in snow: it reached the foot at all four paces, with 0, 3, 6 and 5 things hit, where in summer it was 1, 1, 5 and 3. It was stuck for 3.5 s at the most.

**On the real pass** the seasons turn the ground, the light, what falls and the grip. Its trees are plain cones and stay green, with snow on the ones by the road, and there are no fields.

**Not done, not checked**

- Not run on a real phone.
- The grip on snow and the drag in water are guesses, set by numbers and not by hands.
- Petals, leaves and snow fall through roofs and awnings.
- Leaves are not blown up by the car. There is no rain.
- The season does not move by itself. The concept has a manga page to a season; this is only the look of each.

Pictures: `npm run play -- "?town&blind" run=scripts/runs/seasons.js`, saved as `scratch/shots/<season>_<hour>_<place>.jpg`.

## Things break

24 December 2026. The owner asked for a town that can be broken, "kind of a GTA style": "If I start breaking stuff or creating chaos in the cities, that the police, like basically the people in the horses trying to get me". It is being built in three parts. This is the first: things break, and the trouble is counted. The second (walkways, and people who live on them) was built beside it by someone else. The third, the town's watch, comes after both and reads the count kept here.

It is slapstick and stays so. What breaks is wood, straw, paper and pots. Nothing here hurts anyone, and nothing rewards anything but breaking a barrel.

**What breaks, and into what.** A thing's pieces start where they were in the thing as it stood (a barrel's staves stand in their ring), wear what the thing wore, and are thrown outward and along with the car.

| Thing | Its pieces |
|---|---|
| Barrel, tub | staves of the owner's boards, dark hoops, a pale lid that goes straight up; or drops of water, if it was open |
| Rain barrel | the same, the board that lay on it and its three pails, whole |
| Sake cask | staves of straw matting, two rings of rope, a lid |
| Rice bale | loose straw: sheaves come untied, wisps, the round caps off its ends |
| Crate | boards and battens |
| Handcart | its two wheels, whole, off to either side; its bed, its shafts, its axle; and whatever it carried |
| Firewood | every log by itself, some with pale cut ends, and the two stakes |
| Fence | the planks of the stretch that was hit, driven out; its rail and its post left lying where it stood. The rest of the fence stands |
| Potted pine | shards of the pot, the little trunk, three clumps of needles |
| Paper lantern | flattened: a round of paper with its ribs and its cap showing as rings |
| Banner | the pole falls its length, and the cloth and its band come down after it |
| Straw stack | its sheaves, its hat, its pole, and a great deal of straw |
| Bench, trough, ladder, broom, bucket, tea tray, parasol | their boards, legs, rails and rungs; the bucket whole; the parasol as a red round with its ribs out of it |
| A shop's lean-to | the roof in slabs in front of the wall, the rail, the posts, the curtain strip by strip with its crests, the signboard with its mark, the lantern, and the goods that stood under it |
| A shed | its plank doors, its plastered sides with the boards at their foot, posts, beams, the thatch in four slabs and the cap of its ridge. What leaned on it goes with it |
| Paper screens in a building's front | torn where the car's nose goes into them: a ragged dark hole stuck on the wall, the torn paper standing out round it, scraps in the street. The wall still stops the car |

**What does not.** Stone (the well, stone lanterns, doorstones, the notice board's bank), the watch tower, the gates, every building but a shed, trees. The car stops at them as before.

**How hard.** Each kind has a speed it must be hit at: 2 m/s for a lantern, a broom or a bucket, 3 to 3.5 for bales, barrels and crates, 5 for a cart or a fence, 6 for a lean-to's post, 9 for a shed. Below that the thing stands and the car is stopped by it, as it always was, so below a walking pace nothing breaks at all. A thing brushed in passing is hit at six tenths of the car's whole speed.

**The tail counts.** The drive keeps the car out of things as one circle (see [The drive](#the-drive)), and that circle is asked before the car is stopped on anything that might give way. But the car is longer than its circle, and in a slide its tail swings wide of it. So each frame the car's own outline, 4.2 m by 1.7, is also laid over the things near it, and whatever a corner of it is moving into fast enough breaks. A tail swung along a shop's front takes the front with it.

**What it costs the car.** Nothing but speed, and not much: breaking through takes so much off the square of the car's speed for each kilogram the thing weighs (a barrel is 60, a cart 110, a shed 450), and never leaves it with less than six tenths of what it had. A barrel costs 1 m/s at 6 m/s and 0.3 at 18. The car is not marked, and a broken thing never stops it again: its circle is gone.

**A lean-to comes down when half its posts are gone.** Each post is a thing of its own. A shop with two posts loses its lean-to to one; with three or four, to two. What stood under it or on it comes down with it, quietly. The shop's box used to take in the lean-to. It is the walls alone now, and the posts and the goods have circles of their own, so the car can put its nose in between two posts, and at speed drive along under the roof.

**Paper tears where the nose goes in.** The car's circle is stopped by a building's box, but its nose is 0.9 m ahead of that circle and goes a little way into the wall first, as it always has. Where that is a paper screen in the building's front, and the car is doing 3 m/s or more, the paper is torn there, for good. Two tears are never nearer than 0.75 m, so a wide screen takes two or three. Only fronts: a building's sides and back are not known bay by bay.

**The pieces** (`src/town/pieces.ts`, `wreckage.ts`). They fly, fall, bounce once or twice, flop flat, lie for 20 seconds to a minute (the big ones longest) and draw in on themselves and are gone. However many there are, they are two things to draw: one mesh and its ink line. Both are one pool of corners (12,000 on a phone, 24,000 on a desktop) that is filled as pieces are thrown and used again from the start when it runs out, the oldest going first. A piece is one of ten shapes (a board, a hoop, a disc, a split log, a flake, a loose sheaf, a wheel, a lump, a cone, a flattened lantern) written into the pool turned and sized. The first twelve places in the pool are kept for tears, which do not lie on the ground and are not tidied away; a thirteenth takes the place of the first. One small picture holds everything a piece can be painted with: the owner's boards, his thatch in five tones, a square of each flat colour, and the crests and marks. Only a piece that is moving is written again. With none about nothing is drawn. Where something breaks, a puff or two of the car's own dust.

**How a thing is taken out of a town that is one mesh a material** (`src/town/things.ts`, `breaking.ts`). Nothing in the town is an object, which is why it is cheap. So:

1. While the town is made, whoever stands a thing wraps the standing in `builder.things.one(...)`. Every piece handed to the builder meanwhile is that thing's, and so is every circle put meanwhile on the plan's list. Each maker says what it is making in one line (`b.things.part('barrel', at, ...)`), which is what its pieces are thrown by.
2. `finish()` joins the pieces as before, and tells each thing where its corners ended up in each joined mesh, and in the ink.
3. To break it, those corners are folded onto one point, which draws nothing, and only those stretches of the meshes are sent to the graphics chip again. Its circle comes off the list the car is kept out of.

The town is the same 98 meshes before and after. 440 things in it can break (seed 1603): 74 stretches of fence, 72 posts under 23 lean-tos, 22 sheds, and some 250 small things. A thing that was not wrapped is as it always was.

**The town did not move.** The first 710 circles on the plan's list are the same circles in the same order, and every building and tree stands where it stood (checked for seed 1603). 121 circles were added after them: the lean-tos' posts, and the goods under them.

**The drive did not change.** `src/car/labDrive.ts` gained only the asking (`gives`, and `soft` on a circle or a box) and `knock`. `scripts/runs/drift.js` gives the same numbers as before, line for line. (It has to be run with `&handling=drift`: without, it stops at its first manoeuvre, as it did before this.) A run file that gives the drive lists of its own, as that one does for its open ground, is left alone: the car's outline is only laid over the town's things while the drive has the town's list.

### The trouble

`src/town/trouble.ts` keeps one count, and it is the handle for the third part. Every break adds what the thing was worth: 1 for a pot, a broom or a torn screen, 2 for a barrel, a crate or a stretch of fence, 5 for a cart, 12 for a lean-to, 15 for a shed. What only came down with something else is not counted again. Ten fill a mark, and there are five marks. It stays as it is for six seconds after the last of it and then cools by one a second: a lean-to's worth is gone in eighteen seconds, a full count in under a minute.

On the page it is a row of five marks in the top right corner that fill from the bottom, with no number and no word. They are not there at all while the town is calm.

For whoever reads it (the watch, a run file through `g.state().trouble`):

| | |
|---|---|
| `trouble.heat` | how much there is now, 0 to 50 |
| `trouble.marks` | the same in marks, 0 to 5 |
| `trouble.total` | everything this visit, which never cools |
| `trouble.quiet` | seconds since anything was added |
| `trouble.latest` | the last eight places, newest first: `x`, `z`, `what`, `worth`, `ago` |
| `trouble.add(worth, x, z, what)` | something happened here. Worth nothing, it still keeps the count from cooling |
| `trouble.cool(dt)` | once a frame (the lab does it) |
| `trouble.calm()` | forget everything |

The lab also gives `g.breaking`: `things` (each with where it is, its parts and whether it is broken), `smash(thing)`, `broken()`, `torn()` and `mend()`, which puts everything back.

### Proved

`npm run play -- "?town&proving&numbers&blind" run=scripts/runs/breaking.js` drives the car through set things in the yard and reads back what happened. These are the numbers from the last run. Nobody has felt any of it yet.

| What was done | What happened |
|---|---|
| A row of six barrels, into it at 6 m/s | Two broke, and the car was down to 3.5 m/s. The third stood and stopped it |
| The same at 12 m/s | All six, in 0.45 s. 7.9 m/s as the last one broke (going that long with no pedal costs 1.0 by itself) |
| The same at 18 m/s | All six, in 0.23 s. 15.3 m/s as the last one broke (0.7 by itself) |
| The broken row again, at 3 m/s | Straight through. It was never slower than 2.98 m/s |
| A barrel by itself, at 1 m/s, 3 m/s and 4 m/s | It stood, and stopped the car 1.59 m from its middle. The same. It broke |
| A stone lantern at 12 m/s | Nothing broke. The car was at rest a tenth of a second later, 1.65 m from it |
| A fence of four stretches, through the middle at 12 m/s | Two stretches driven out, two standing. 11.0 m/s on the far side |
| A lean-to on three posts, one post at 10 m/s, then the next | 9.65 m/s as each broke. After the first the lean-to stood on two. After the second it came down, and the car went on into the wall behind and tore its paper |
| A tail swung along a shop's front: in toward its posts at 16 m/s, then Space with W and A | The first thing broke with the car 27 degrees sideways and its nose 40 degrees off its line. All three posts, the lean-to, its lantern and the three barrels under it went |
| A shed at 12 m/s, firewood on one side of it and a ladder on the other | All three. 7.9 m/s as it broke |
| One of each of seventeen small things in a line, at 9 to 10 m/s | All seventeen. 378 pieces lying |
| A paper screen at 8 m/s, nose first; the same place again; 1.2 m along | One tear, and the car at rest with its middle 1.4 m from the wall. No second tear. A second tear |
| A lean-to brought down, and then nothing | 1.2 marks; still 1.2 after 5 s; 1.1 after 7; 0.8 after 10; 0.3 after 15; none after 20 |

**What it costs to draw.** The same file without `&proving` is the town. A triangle is counted as in "The small things".

| A frame, on a phone's settings (a desktop's) | Draw calls | Triangles |
|---|---|---|
| The middle of the main street, before this was built | 311 (334) | 481,798 (629,963) |
| The same, now | 311 (334) | 484,558 (632,723) |
| Stood by a shop, nothing broken | 314 (338) | 486,323 (635,595) |
| The same, its lean-to coming down | 317 (341) | 488,477 (637,749) |
| The same, the wreckage lying | 316 (340) | 488,443 (637,715) |
| The same, the pieces tidied away | 314 (338) | 486,323 (635,595) |

The 2,760 triangles are the fences, which are made a stretch at a time now. A break is three more things to draw (the pieces, their ink, the dust) and then two. Once a screen has been torn the two stay for the rest of the visit, because the tears are in the same pool: with every place for a tear taken that is 480 triangles a frame.

**Pictures.** `npm run play -- "?town&proving&hour=day" run=scripts/runs/breaking.js` saves `scratch/shots/break_*.jpg`: each of the above before, the moment after and the wreckage, from the chase camera and from the side. `npm run play -- "?town" run=scripts/runs/breaking.js screen=break_town_5_page` is a shop on the main street in the evening, and the page with its marks.

**What was seen in them.** Barrels read as barrels broken: staves, hoops and lids. So do the fence, the cart (by its wheels), the lean-to (by its curtain's crests and its signboard lying in front of a bare shop front) and the shed. A tear is a black star in the paper, as a comic would draw it. Straw was first thrown as solid lumps and read as stones. It is loose sheaves now, and reads as straw, though on trodden earth it is near the ground's own colour. Pot shards and pine needles are small and are only seen from a stopped car.

**Not done, not checked**

- Whole houses do not fall, on purpose. A tear is a black hole in the paper whatever the hour: in the evening the lamp behind the screen does not show through it.
- The marker stones on the road down from the pass still have no circle, as before: the car passes through them. Giving them one would put something solid 0.6 m inside the road's edge on the inside of every bend.
- The post-and-rail fence on that road does not break, and is as it was. Nor does what hangs out of reach: the gates' lanterns, a merchant's curtain, persimmons drying.
- Pieces pass through the car, through each other and through walls. A piece cannot stop the car. A lean-to brought down from close behind comes down through the chase camera.
- A broken thing stays broken until the page is loaded again.
- The trouble does nothing yet but fill its marks.
- The speeds, weights and worths are set by numbers, not by hands. Not run on a real phone: the marks sit under the buttons and the words there, which was worked out and not seen.
## Walkways and people

24 December 2026. The owner drove the town and said: "I want you to think about the fact that there are some NPCs in there. Like people really live in the cities, doing stuff, making the sidewalks different from the road. Also, if possible, the buildings breakable, so kind of a GTA style. If I start breaking stuff or creating chaos in the cities, that the police, like basically the people in the horses trying to get me." It is being built in three parts. This is one of them: somewhere to walk that is not the road, and people who live there. The things that break and the town's watch are the other two, and are not in this section.

The tone is not open: this is a warm game with a cheeky streak. Nobody is ever hurt. A person in the car's way always gets out of it.

### The walkways

An old post town had no pavements, but it had what does their job and looks right: a stone-edged channel of water along each side of the street, a strip of flat stones under the eaves between the channel and the house fronts, and a slab or a few planks across the channel at each door. That is what is laid (`src/town/walks.ts`), along both sides of the main street and the cross street for their whole built length, and as a low terrace before the inn and the tea house on the square. The lanes stay bare earth, and the walkway stops where a lane crosses.

| Piece | What it is made of |
|---|---|
| Kerb | The well's own grey stone, with an ink line: one long course each side of the channel, and a stone across each end |
| Channel | 26 cm of still water between the kerbs, in the indigo that is already the water in a tub |
| Paving | One small tile of flat stones, drawn in code as the ground's own tiles are: four courses of 60 cm flags, every other course moved half a stone along. It is laid flat over the whole world, so two pieces that meet show no seam |
| At a door | A slab of the same stone before a shop, an inn, a merchant's house or a storehouse; the owner's own boards, side by side, before a home |
| Where the two roads cross | A band of the flat stones laid level with the road along each walkway's line, so that people have somewhere to cross, and a slab over each channel it meets |
| On the square | A terrace of the flat stones before the inn and the tea house, edged in ink |

**Its size.** The walkway stands 12 cm above the road. When it was first laid it left a road 4.6 m wide between the main street's kerbs and 4 m between the cross street's; both streets have since been widened, to 9.6 m and 8.6 m of clear road ([Room to drive](#room-to-drive)). A channel is 54 cm across with its two kerbs. The paving runs from there to each house's own wall (under a shop's lean-to as well, so its goods stand on stone), and 0.9 m past the street's old edge where no house stands.

**Nothing moved.** No house, tree or small thing is anywhere but where it was: the walkways throw no dice. The small things at the doors along the two roads now stand on the paving, 12 cm higher than they did (`dress` in props.ts asks the ground how high it stands). None was in the channel: nothing was ever allowed nearer the middle of a street than 0.45 m past its edge, and the channel is inside the street.

**The car rides up onto it.** The walkway's height is laid over the land as a field's bank is (`drive.bumps`, set in `src/labs/townLab.ts`; the land itself is not changed), so each wheel climbs the kerb by itself and the body tips as it does. Measured: the car's middle is 0.000 m high in the road and 0.120 m high with all four wheels on the paving beside the square. The channel is narrower than a wheel and is driven over as if it were not there. The car is still kept 1.25 m from every wall, so along a row of houses it gets two wheels onto a walkway and no more. The drive itself was not changed. `scripts/runs/drift.js` measures it on open flat ground where the middle of the town is, so it now takes the walkways away as it takes the land away, and its numbers came out as they are in [The drive](#the-drive).

**What it costs.** One more thing to draw (the paving) and about 4,200 triangles. The kerbs, the water, the slabs and the boards are joined into meshes the town already had.

### The people

54 of them on a desktop and 30 on a phone (`src/town/people.ts`), each a drawn figure on a card ([people.md](people.md) says what that is and how the owner draws them). **The figures in the town today are stand-ins drawn in code**, until the owner has drawn the eight sheets.

| Kind | On a desktop | What they do |
|---|---|---|
| Townswoman | 10 | Goes from her door to a shop front, the well or the notice board, stands there a while, sometimes stops to talk, and goes home. Three of them lead a child by the hand |
| Farmer | 8 | The same |
| Merchant | 6 | Stands before his own shop, facing the street, and bows now and then; goes on short errands and comes back |
| Sweeper | 5 | Sweeps along the front of her own house; goes to the well or a shop and comes back |
| Elder | 4 | The same as the others, slowly; sits on the tea house's bench when there is room |
| Child | 7 | Three go by a woman's hand; the others run errands of their own and wave |
| Traveller | 7 | Comes in at one end of a road, sits a while on the tea house's bench or calls at a shop, and goes out at another end |
| Porter | 7 | Comes in with a load on a pole, sets it down before a shop, and goes out at another end |

**Where they go is the town's own plan.** Every house whose front is on a walkway gives a place before its door, and its door; the square gives the well, the notice board and the bench (which seats two). Who lives where, where each goes next and for how long is thrown from the town's number, so it is the same town on every visit. A resident goes mostly to what is near. The town is run for ninety seconds before it is shown, so nobody is caught coming out of a door all at once.

**How they walk.** Along a line a little way in from the channel, keeping to the left of the way they are going so that two who meet can pass. They cross the street where the two old roads cross, on the bands of stone, and walk straight over the square from one place to the next wherever nothing stands between. A lane's mouth is crossed on the earth. They stand on whatever is under them, so a person on a walkway is 12 cm higher than one in the road.

**Getting out of the car's way.**

- The car is taken to go on as it is going: along the bend its path is making, its body turning as it is turning. Its body is looked for at eight moments between now and a warning time. So a car that is swerving, or sliding with its tail out, is seen coming where it will really be.
- **A slow car (under 7 m/s): a step aside**, started 2 seconds before the car would arrive. **A fast one: a leap**, started about 1.1 seconds before (at 16 m/s, when the car's nose is 18 m off), half a metre off the ground, hat flying.
- They go to the side they are already on, unless a wall there leaves too little room and there is time to cross in front of the car.
- Then they turn to look at it and shake a fist: for about two seconds after a leap, and after a moment's stare from one who only stepped aside. They do not start back while the car is still coming or still beside them. Then they walk back to where they were and go on with what they were doing.
- Nobody steps out of a door into the side of a passing car.
- **The last rule.** Whatever the car does, at the end of every frame nobody is standing where the car is or where it will be by the next frame. Whoever would be is moved out to the car's side at once. One with a wall at its back, or with the car sliding sideways at it, is put indoors and comes out of the nearest door later.

Measured by `scripts/runs/people.js`, which drives the lab's own car (numbers from the last run, a desktop's settings and then a phone's):

| | Desktop, 54 people | Phone, 30 people |
|---|---|---|
| The car driven straight along a walkway at 4 m/s at someone walking there | They stepped aside when its nose was 8.7 m off. Nearest anyone was to the car's body on the way: 1.28 m | Stepped aside at 8.7 m. Nearest: 1.26 m |
| The same at 16 m/s | They leapt when its nose was 18.2 m off. Nearest: 1.30 m | Leapt at 18.1 m. Nearest: 1.29 m |
| A minute up and down the main street at 18 m/s, weaving from one walkway to the other every five seconds (the car's middle was on a walkway for 21 of the 60 seconds, and it slid) | 191 leaps and 6 steps aside. Nearest: 0.65 m. The last rule moved 3 and put 1 indoors | 97 leaps and 5 steps aside. Nearest: 0.76 m. The last rule moved 0 and put 0 indoors |
| Half a minute along one walkway at 4 m/s | 12 steps aside, no leaps. Nearest: 1.26 m | 9 steps aside, no leaps. Nearest: 1.28 m |

"Nearest" is the distance from where a person was standing to the car's body (4.5 m by 1.8 m) at the moment the car got there, before the person had moved that frame. It was never 0, which would be inside the car. It is not measured for the half second after a run file puts the car down somewhere, since a car that appears beside someone has not driven there.

**Trouble.** `people.trouble(x, z, bad)` tells the people that something bad has happened at a place: about 0.2 for a pot knocked over, 0.5 for a cart or a fence, 1 for a shop front. Those near it hurry to the nearest door, at more than twice their walking pace, and are no longer drawn. It adds up into the town's unrest, which fades to a third in 22 seconds. Each person has their own nerve: the most timid go in when it passes 1.2, most of the town by 2, and everyone by 2.8. Nobody comes out of a door, or into the town, until it is quiet again. The street emptying is how the town says it has had enough. Measured on a desktop's settings: 53 of 54 were out; 1.6 s after three bad things by the crossing, 32; 11.6 s after, 5; half were out again after 42 s. (On a phone's: 29 of 30, then 20, then 5, and half out again after 42 s.) Nothing calls it yet but a run file: the things that break will.

**What it costs.** Two more things to draw, however many people there are: the cards, and their shadows. From the car in the middle of the main street, by `npm run play -- "?town&blind&hour=day" run=scripts/runs/people.js` (its first number), with the walkways and the people together:

| | Before | After |
|---|---|---|
| Desktop, by day | 317 draw calls, 624,342 triangles | 320 draw calls, 628,774 triangles |
| Desktop, in the evening | 334 and 629,963 | 337 and 634,395 |
| Phone (`&quality=low`), by day | 296 and 477,848 | 299 and 482,184 |
| Phone, in the evening | 311 and 481,798 | 314 and 486,134 |

The people's picture is one sheet of 1,980 by 1,984 pixels on a desktop and 1,416 by 1,408 on a phone. Each frame every person is asked where the car will be (eight places, a few sums each), and nothing is made to draw them: the numbers of whoever is shown are written into the same three arrays.

**What is left for the watch**, which is built on this: a way to add a figure that is not a townsperson and move it each frame, the `trouble` call above, and a way to ask whether a place is road, walkway or neither. All three are in [people.md](people.md#for-whoever-builds-the-watch).

### What was seen

In still pictures (`scratch/shots/people_*.jpg`, by day), looked at full size and again shrunk to the size a phone shows them.

- **Road from walkway: yes, at a glance.** From the car, by day and in the evening, and still when the picture is shrunk to a phone's size: pale flat stones against ochre earth, with the dark line of the channel between them. At that size the kerb's ink line is gone and it is the colour that does it.
- The walkways make the main street a street. It was a wide strip of earth between houses.
- **The stand-ins read as people of the place** from the car: a straw hat, a long robe, a load on a pole and a child by the hand are told apart at a glance. Shrunk to a phone's size the near ones still are. Past about thirty metres they are upright marks of colour, which is enough to make a street look lived in and not enough to say what anyone is doing.
- Seen from behind they hold up, and the drawing turned about as in a mirror is not noticed.
- A leap reads in a still, even small: arms up, feet off the ground, the hat off the head. Three people leaping at once as the car comes along the walkway is the funniest picture here (`people_8_fast_2_dodge.jpg`). A step aside does not read in a still: it is a person walking.
- In the evening each person throws a long shadow of their own outline, the porter with his two loads. It does more to stand them on the ground than anything else.
- In the shade of a lean-to a person goes as dark as the wall behind. That is right by day, and it means a dodge that ends under a lean-to is hard to see.
- After trouble the street is the same picture without the people, which is what was wanted.
- The madder of the townswoman and the persimmon of the porter are the loudest things in the street after the car. They were taken down once and could go down again.
- A leap can end with a pole and its loads through a lean-to's roof.
- Two people talking stand a stride apart and face each other; a third who stops at the same shop front overlaps them.

### Not done, not checked

- **Nobody has seen it move.** Every picture is a still, and whether a leap reads as a leap at speed is for the owner to say.
- Not run on a real phone.
- The figures are stand-ins. From the side a card is a card: someone walking straight across the view is shown from the front or from behind, whichever is nearer the truth.
- People do not get out of each other's way. Two going the same way at different paces walk through each other, and three can stand in one doorway.
- A person does not walk round the things that stand on a walkway (a barrel under a lean-to is clear of the line they keep, a cart left in a lane's mouth is not), or round a car that is standing still: it is moved aside by the last rule, with no step drawn.
- A leap ends where there is room, which may be against a wall with the car going by a quarter of a metre off, or through a barrel. Nothing stops a leap into the channel, which is only drawn 5 cm deep.
- Being put indoors by the last rule is a disappearance, not a door opening. In the two minutes of bad driving measured above it happened once.
- The watch's figures, when there are any, are not covered by any of this: the townspeople do not see them, and the last rule does not move them.
- Nobody sits on the benches under the inn's and the tea house's lean-tos, only on the bench under the parasol. Nobody draws water, carries anything into a shop, or goes into a house that is not on one of the two old roads or the square.
- By night nobody goes home. The hour does not move by itself yet.
- In winter the walkways are snowed over like every other flat thing, and the people are not.
- The channel's water is one flat colour. It does not mirror the sky as the rice fields do, and it takes no shadows.
- On the real pass (`?pass`) there are no walkways and no people.

Pictures and numbers: `npm run play -- "?town&hour=day" run=scripts/runs/people.js` (add `&blind` to draw only the pictures, `&quality=low` for a phone's settings).

## The watch

25 December 2026. The owner asked: "If I start breaking stuff or creating chaos in the cities, that the police, like basically the people in the horses trying to get me or whatever field of style they can get." He drew them: a watchman on foot with a long forked pole, and an officer of the watch on a small horse (`public/art/people/watchman.png` and `rider.png`). This is the first build of them. It was built in one short night from a brief that three designs were judged into, and a critic's findings on that brief. It runs, and its parts were measured by a run file. **Nobody has driven against it yet.**

The whole of it: a forked pole hooks a car that passes within reach and is not sideways. Whoever hooks on hangs on the car and slows it. A slide throws them all off: a man tumbles and gets up shaking his fist, a horse rears. Three on the car at once, or two for four seconds, is caught: a card with the fine, a fade, and the top of the pass. Nobody is ever hurt, the car is not damaged and there is no game over.

It is one file, `src/town/watch.ts`, and it is a part of the world (`world.add(makeWatch(world))` in `src/world/world.ts`), so it is in every page that has the town with people in it. Where there are no people (the real pass, the yard of things to break, `&people=0`) there is no watch, and `&watch=0` leaves it out. Its figures are cards in the people's one mesh: four watchmen and one rider, five at most, no draw call of their own. Its words, its card and its fade are three small elements it makes itself.

### What was built

| What | How it is |
|---|---|
| Called out | From one mark of trouble (10) with the last thing broken inside the town. They stand down under 5. |
| Where the watchmen go | Two pairs, to the two ends of the stretch of street where the last thing was broken: just inside a meeting of streets, or 5 m beyond a street's end. Each man 2.2 m off the street's middle, pole level. They come from 8 m up the side street, out of sight if anywhere is. |
| A car in a man's way | He leaps (7 m/s or more) or steps aside, as the townspeople do, and lands ready with his pole. |
| The pass | As the car's rear axle goes by a ready man: within 1.6 m of the body and not sideways, he hooks on. Below three marks only one of a pair takes a passing car. |
| Hooked | Carried at the car's flank, 1.6 m off its line (behind its tail while a wall or a post is at that flank), dust at his heels. Each one on takes 0.30 a second off the car's speed for each metre a second (0.62 in street handling, whose engine pulls harder). A man holds 5 s, lets go if the car backs, and lets go 25 m outside the town. |
| Sideways | Going 8 degrees or more off its nose (20 in the drift handling) at 3.5 m/s or more, in a slide begun with the handbrake. 0.2 s of that throws everyone off. A slide held 2.5 s is stale and throws nobody. |
| Thrown off | A man goes 2.5 m out across the car's way of going at a leap's speed from the first moment, then shakes his fist for 1.6 s and runs back to his mark if it is within 30 m. A horse rears for 2.2 s, getting out from beside the car as it does. |
| A car that will not move | Under 6 m/s for 2 s: the men at their marks run at it (5.5 m/s) and hook it where it stands. |
| The rider | From three marks (30), one rider. He comes in on the car's own tracks 70 m back, out of sight, follows them at up to 23 m/s (8 round a corner), which is well under the car's top speed: he gains in the corners, and whenever it stops, leaves them for the car's rear quarter, rides up to its bonnet and hooks on there. He does not let go by himself. Outside the town he is held to 14 m/s, and 110 m out he pulls up and goes home. |
| Caught | Three on, or two for 4 s. The watch takes the pedals (handbrake on), the card reads "The watch has you. Fine: ¥N." with N ¥500 for each point of everything broken since the town was last calm (5 points at least), the price the garage's trouble job docks for a point (`TROUBLE_DOCKS`, src/garage/goods.ts), the page fades, the car is at the top of the pass (on the garage's road, just below its red gate, where a car comes out of the door) and the town is calm. Nothing is mended. |
| R | Pressed while they are out, it is giving himself up: the same fine, the same card. |
| Getting away | Outside the town with no figure of the watch within 60 m for 6 s: "They have given up.", and the trouble is cut to 8. |
| While they are out | The town is kept indoors (its unrest held at 2.9, asked once a second), and the trouble does not cool while any of them is within 60 m of the car. |
| The fine | A sum in yen the watch keeps. The watch takes no money: the garage's page pays it on the way home (docs/garage.md), and on the town's own page there is none to take. `world.part('watch').fines` is the sum, and `.happened` the list of what happened, newest last (`out`, `rider`, `caught` or `gave in` with its fine, `escaped`, `stood down`), for whoever keeps the money. |

Never hit, in three layers. No place the watch stands or rides is in the car's lane. Whoever is in the car's way gets out of it before it comes (the world's `way`, shared with the townspeople). And at the end of every frame whoever would be where the car is has been put out by its side; with a wall there, or the car sliding that way, he goes over it (1.5 m up, and is set down where he was) when the car is doing 3 m/s or more, and only under that is he gone in a puff of dust.

### What was measured

`npm run play -- "?town&hour=day&blind&quality=low&part=drag" run=scripts/runs/watch.js` (parts: drag, caught, line, never, away, parked, rider; `&part=view` with `size=390x844` and without `&blind` takes the pictures, `scratch/shots/watch_*.jpg`). Easy handling, a phone's settings, keys only.

| Part | Wanted | Measured |
|---|---|---|
| drag: one on, W held, 3 s later | 11.7 m/s within 1 | 12.3 |
| drag: two on | 7.0 within 1 | 7.6 |
| drag: W+A+Space with two on | nobody on within 0.8 s | 1.33 s, both thrown. See the first note below. |
| caught: two on, no keys | caught at 4.0 s | 4.02 s; the car was already still; 3.5 s later it stood at the top of the pass with the trouble at 0, nobody shown, fines 23, nothing mended |
| caught: three on | that frame | that frame |
| caught: R while they are out | caught +1 | caught +1, the fine added, the car at the top of the pass |
| line, straight, below three marks | 1 hook, 11.7 m/s 3 s on, lets go at 5.0 s | 1 hook, 12.9, 5.02 s |
| line, straight, above three marks | 2 hooks, 7.0 | 2 hooks, 8.2 |
| line, along x = 2.4 | 1 hook or more | 1 |
| line, slid | 0 hooks, 2 forced leaps | **1 hook, no forced leap.** See the second note. |
| line, all | nearest above 0.25 m; nobody put out or hidden | 0.70 m; 0 put out, 0 over, 0 hidden, 0 frames in a wall |
| never: 60 s driven at whoever is nearest, 30 s at 5 m/s, 20 s of doughnuts in the square, 10 s backing at a man | nearest above 0; 0.15 or more after everyone has moved; no frame in a wall; put out and hidden under 10 | 0.15 and 0.15 (a man standing down, with the car turning onto him at 5 m/s); put out 2, over 0, hidden 0; 0 frames in a wall, 37 frames with a figure inside a post's circle; 5 shown at most |
| away: out of the south gate below three marks, five starts | 1 on at most; let go by z = 135; given up within 25 s of the gate; not caught; trouble 8 or less | 1 on; let go at z = 110.6; given up 9.1 s after the gate; caught 0; trouble 8. The same in all five |
| parked: 12 of trouble at (0, 17), (0, 30) and (-20, -12), car standing | first hook within 9 s, caught within 14 s (20 s at the last two) | first hook 6.4, 6.1 and 6.8 s; caught 11.0, 13.1 and 9.9 s |
| rider: 25 m behind a car held at 12 m/s | hooks at the bow | after 5.2 s; then W held: 11.6 m/s 3 s on; W+A+Space: thrown 0.93 s later, the horse rearing; 5 frames inside a post's circle on the way |

Two things the measuring found.

1. **A car with men on it could not be made to slide.** With their drag on it, a car with two men on did 5.3 m/s under the handbrake and never went more than 6 degrees off its nose, so two on was the end. So those hanging on take nothing off the car's speed while the handbrake is held (they are swung off their heels), and sideways is 8 degrees and not the brief's 10. With that, two are thrown in 1.33 s and one in about 1.1 s. That is slower than the 0.8 s hoped for, and it leaves about 2.7 s of the 4 s to see two on and answer.
2. **No run has slid a car clean through a line.** The slide the brief asked for (handbrake and steering from 0.6 s before the nose reaches the line, for half a second, at 19 m/s) is not yet sideways when the tail goes by: the men hook it. One begun 1.3 s before, held a second, ends in the shop fronts before the line. Easy handling takes about 0.8 s from the handbrake to 8 degrees, and the main street is 7 m wide. A thumb may do what held keys cannot; no run file has. The forced leap (a man jumping back from a sliding tail and shaking his fist) is written and has never happened in a run.

The old runs: `scripts/runs/breaking.js` prints what it printed before. `town.js` prints the same with one more block, the watch's own state. `people.js` drives badly for a minute and breaks 199 worth of things, which now calls the watch out, so its first lines tell the watch to stay at home (`watch.test.rest = true`); with that it prints what it printed before.

### Changed after the measuring: a flick of the tail counts

25 December 2026, by the main session, after the builder's report. A slide takes about 0.8 s from the handbrake to show, so a driver had to begin it fifteen metres before the men, and in a street this narrow that ended in the shop fronts. Now the handbrake and the steering going on together at 6 m/s or more count as sideways to a waiting pole at once, for up to 0.9 s, and for 0.45 s after they are let go (`SWING_COUNTS`, `SWING_PACE`, `SWING_LINGERS` in `src/town/watch.ts`). It throws nobody off who already has hold: only a real slide does that.

The same run as above (`&part=line`), with the brief's slide (handbrake and steering from 0.6 s before the nose reaches the line, for half a second):

| | Before | Now |
|---|---|---|
| Hooks, below three marks and above | 1 and 1 | 0 and 0 |
| Men made to leap back from the tail | 0 | 2 and 2 |
| The straight car, and the car that passes wide | hooked as before | hooked as before |

The key-driven car still goes into the shop fronts after the line, because nothing written in a run file catches a slide. Whether a thumb can is the first thing for the owner to try.

### With street handling

25 December 2026. The car became half as fast again as it had been and the street wider, so the men stand further apart, their weight counts for more, and the rider's speed is his own and no longer a share of the car's. The same runs, now:

| Part | Measured |
|---|---|
| drag | One on, 3 s later: 13.9 m/s. Two on: 7.3. A slide throws both in 0.85 to 0.88 s (it was 1.33) |
| caught | Two on, no keys: 4.02 s. Three on: that frame |
| line, straight, at 31.7 m/s | One hook below three marks, two above; 15.6 and 7.6 m/s 3 s on |
| line, 4.2 m off the middle | One hook |
| line, slid | No hooks, both men made to leap, and never under 25 m/s: the street is wide enough now to slide through a line and drive on |
| away | Out of the south gate from five starts: no hooks, given up in 6 s |
| parked | First hook after 6.0 to 6.6 s, caught after 10.8 to 13.0 |
| rider | Hooked a car held at 12 m/s after 5.0 s; thrown 0.72 s into a slide |
| never | Nearest 0.25 m, nobody put out. Figures were inside a wall for 273 frames (men hanging on a car driven against a house). The same run on the code before gives 337, so this is old: the run used to wedge its car in the first minute and test little, and now puts it back in the street |

### Decisions that are the owner's

Each was taken as the brief recommended, for now.

| The question | What was done | The other choice |
|---|---|---|
| May the pole take speed, with a man or a rider hanging on the car until a slide throws him off? | Yes: 0.30 for each one on. | The watch only counts, and a bar fills. |
| What is caught? | Three on, or two for 4 s. | 5 s, if 4 is too short for a thumb. Given the 1.3 s a slide takes with two on, try 5 first. |
| The fine | A sum in yen: ¥500 for each point of everything broken since the town was last calm, 5 points at least, which is what the garage's trouble job docks for a point. Kept by the watch, and paid on the garage's way home. | Another price for a point. |
| "Home" after being caught | The top of the pass. | Just outside the nearest gate, if the 40 s drive back grates. |
| R during a chase | Counts as being caught. | A free escape. |
| Making fools of the watch raises the trouble | **Not built.** A man thrown off or a horse made to rear adds nothing. The critic's point was that it fines good sliding. | +1 a watchman and +2 a horse, capped so that it cannot bring the rider by itself. |
| Paying at the window (under three marks, pay and drive on) | Not built. | One branch at the capture. |
| The watch seen in a quiet town | Not built. | Six men at the ways in, an officer in the square. |
| A rider behind cannot be seen on an upright phone, and there is no sound | Nothing yet: he is first seen beside the bonnet. | A small mirror strip at the top of the page, or hooves and the tok of a pole. |
| The drift handling slides on any firm steering | Accepted: 20 degrees there in place of 8, and it is the easier chase. | Its own rule, once both have been tried. |
| The words | "Hooked! Slide: handbrake + steer" (on keys: "Space + steer"), "Two on! Slide or be stopped", "The watch has you. Fine: ¥N.", "They have given up." | His to reword. |
| One rider, not three | One, from three marks. | A second with him and a third from four marks, once one has been felt. |

### What nobody has felt, and what is not right

- Nobody has driven it. Every number above is from held keys in a run file. Whether a line of poles can be slid through at all on the main street is the first thing to find out (the second note above).
- On a phone the only way to give up is to stop: there is no R. The men then run at the car.
- A horse thrown off beside a shop front can end up rearing under its lean-to, with the rider's pole through the roof (seen in `scratch/shots/watch_6_horse_rearing_from_the_roadside.jpg`). Walkways and lean-tos are not walls to the watch.
- The rearing is mostly off an upright phone's picture: the horse is left behind at the edge within a few frames (`watch_5_horse_rearing.jpg`).
- Figures of the watch walk through posts, barrels and lantern stands now and then (37 frames in 120 s of the worst driving). They test their standing and landing places against them, not every step.
- The townspeople do not see the watch and the watch does not see them: a rider can ride through a person hurrying home. The rider is not sent in until the street has emptied, or 12 s have gone by.
- The words stand 136 px down the page, under the town page's buttons and the trouble marks; on a phone held upright, where that is the job's paper and its buttons (on the town's own page, the instructions), they stand at the foot of the page, under the pedals. They were moved there after the last picture was taken (`watch_8_the_card_on_the_page.jpg` shows them over the buttons), and have not been looked at since.
- Left out for now, in the order to take them up: the second and third riders; a rider coming from ahead and planting his horse across the road; the mirror strip; the watch's own additions to the trouble; the cartwheel (a thrown man leaps, he does not turn over); the pulse of the trouble marks while two are on; the count that calls them out for one more broom after a town has been wrecked.
- Not proved by a run: the corner (whether a slid corner beats the poles and a lifted one does not), marks moving when the trouble moves to another street, a rider entering by himself at three marks (the rider part puts him on the tracks by hand), his pulling up 110 m out, what a frame costs with five shown, and anything at all in the drift handling.
## The rich look

25 December 2026. The owner asked for the look "anime looking but richer": the richness of a street racing game at night, in his own painted style. This is the first night's work on it: the night and the town's light in it, the car lit and shining, and speed drawn at the edges of the picture. Wet ground beyond a first fake, shafts of light, chimney smoke and mist are not done.

All of it is one part of the world, `world.part('look')` (`src/look/rich.ts`), so it is in every page that builds the world. It has one switch, `look.on` (the **rich look** button, `&rich=0`), and each of its kinds can be switched by itself (`look.kinds.night`, `.car`, `.speed`, `.wet`, `.air`). Switched off, the world is drawn as it was before, and the night's hour, if asked for, is only dark.

### What each thing is

| Thing | How it is done | Where |
| --- | --- | --- |
| The night | A third hour past the evening: `Hours.night`, 0 to 1, mixes the sun's light, the sky, the haze and the grade toward a deep blue that is never black. The sun becomes a weak moon. What no lamp lights loses its own colour to the night's blue in the grade; what is warm or bright keeps it | `src/look/hour.ts`, `grade.ts` (`Look.night`) |
| Moon and stars | In the sky's own shader. The moon is a STAND-IN made in code, a pale disc with blotches | `src/look/sky.ts` |
| The hills | The far ridges drawn as flat silhouettes at night | `src/look/horizon.ts` |
| Lanterns and paper screens | No lamps. Their paper is brightened by the hour in the town's own materials, as it already was in the evening, and the grade's glow spills it | `src/look/toon.ts`, `air.ts` (`uLamp`, `uNight`) |
| Pools of light | One soft amber patch on the ground before every lantern and every lit screen, all joined into one mesh and drawn additively. They are laid wherever the town's makers record a lantern (`props.ts`, `builder.ts`: `town.userData.lamps`) or a building's front has shoji bays (`plan.footprints`), and by no fixed list: a new kind of building or lantern is lit as soon as it is recorded | `src/town/lights.ts` |
| Smears | Under each of those, a long broken stroke of its light on the ground toward the eye, as on wet stone: a second mesh, drawn only when the ground is wet (at night in the town it always is, a little). Capped in length and strength so that they do not flood the road from the car's view | `src/town/lights.ts` |
| What has no light of its own | Dust, foam, petals and snow in the air, ripe rice and ice are dimmed to the night's blue | `src/car/dust.ts`, `splash.ts`, `src/look/falling.ts`, `water.ts` |
| Head lamps | The one real lamp: a spot light with no shadows, 38 m long, in the scene only while it is lit, for the house fronts and barrels the car turns toward. And a painted cone on the road ahead: a strip of 5 by 8 places bent over the land each frame, with a hard-edged bright middle and a soft skirt. On from dusk | `src/car/lamps.ts` |
| Tail lamps | The lamps painted on the car burn brighter under the brake and by day light for the brake alone (`carLights.uBrake`); a soft red glow at each; and in a slide or a hard turn at night a red line in the air behind each, the path the lamp has just taken | `src/car/car.ts`, `lamps.ts` |
| Gloss | In the car's own toon material: a band of the sky's light where the paint looks at the low sky, lights that pass along the roof and bonnet as the car goes, and a hard rim of light. Flat tones and hard edges, never a mirror. Only what has a `glint` takes it, so a paint or a kit bought in the garage shows as before | `src/look/toon.ts` (`glossUniforms`) |
| Speed lines | Thin ink wedges standing on the picture's edges and pointing at its middle, more and longer from 11 m/s to 22 m/s, redrawn nine times a second. Ink by day, pale blue at night. One mesh placed by its own vertex shader | `src/look/speed.ts` |
| Blur and darker edges | In the grade's last pass, which was there already: three more looks along the line out from the middle, only in the outer part of the picture, and the corners a fifth darker (`grade.rush`) | `src/look/grade.ts` |
| Thick smoke | A slide held for a third of a second and more makes about twice the puffs, bigger, that hang longer (`dust.thick`). The same two-tone puffs with their hard edge | `src/car/dust.ts` |
| Lean and shake | The camera rolls up to about 1.7 degrees into a slide. When something is broken, or the car loses 5 m/s in one frame against something that does not give, it shakes once for a quarter of a second, by about half a degree. Both are turns of the camera where it stands, done after the page has placed it | `src/look/rich.ts` (`see`) |

The garage's road (`src/garage/road.ts`) still builds its own copy of the land, so it does not have the world's parts. It was given the same car lamps (the cone, the glows, the brake, the tail's lines, in place of its own spot light) and the gloss, because those are the car's. It does not have the night's pools, the speed lines, the blur, the thick smoke, the lean or the shake until it drives in the shared world.

### What it costs

Counted with `scripts/runs/look.js` and `&cost`, the car standing in the main street at night with its lamps lit, the kinds switched on one after another.

| | Phone upright (`&quality=low`, 390 x 844) | | Desktop (1280 x 720) | |
| --- | --- | --- | --- | --- |
| | draw calls | triangles | draw calls | triangles |
| The night with the rich look off | 267 | 460,853 | 353 | 646,145 |
| + night (the pools; stars and moon are in the sky's shader) | 268 | 465,033 | 354 | 650,325 |
| + car (the cone and the lamps' glows) | 270 | 465,097 | 356 | 650,389 |
| + speed, standing | 270 | 465,097 | 356 | 650,389 |
| + wet (the smears) | 271 | 465,295 | 357 | 650,587 |

- While they are seen, the speed lines are one more draw call of 56 triangles, and the tail lamps' lines one more of 52. Thick smoke is no more draw calls: at most 96 puffs of two triangles where there were 56.
- Full-screen passes: none added. The blur at speed is three more texture reads in the grade's one pass, at the picture's edges, and none when the car is slow. The glow at night is the evening's own glow (small pictures from a quarter of the screen down), which was there before and is not worked out by day.
- Real lights: one, the car's beam, without shadows. It is in the scene only while lit, so the first time it comes on at dusk every lit material is compiled again: a hitch once is expected on a phone. This was not measured.
- Each frame while the lamps are lit, 40 places of the cone are set on the land. Nothing is made or thrown away per frame.

### What was seen

Pictures: `scratch/shots/look_<tag>_*.jpg`, taken with the look on and off, on the desktop page and on a phone's upright page. Looked at small.

- **The night street from the car.** With the look off it is a dark blue town with small orange squares. With it on there is a moon over the hills, amber pools along both walkways, and the car's light on the road. It reads as a painted frame and not as a filter. The car is the clearest thing in it: ink outline, red lamps, the cone ahead. On the phone's upright page the bottom third of the picture is empty road.
- **The car.** The cone is seen ahead of the car from behind and clearly from in front. Under the brake the tail lamps bloom red. The first gloss put jagged blotches on the tail panel seen from behind; the band is now kept off panels the eye looks at squarely, and the tail is clean again by night and in the evening (`look_on_1_night_street.jpg`, `town_3_street.jpg`).
- **Speed by day.** At 17.8 m/s the ink lines stand at the top and sides and the middle is clean. The first blur doubled a tree at the edge like a ghost; it was halved.
- **A slide at night.** Two red lines from the tail lamps, pale blue smoke in hard-edged puffs, the cone swinging across the walkway. The best frame of the night.
- **The shake** was counted and not seen: 3 shakes in a run that broke 2 things and hit a house front, none with the look off.
- **The garage's road** was run through the garage's loop with the shared lamps and no page errors, by day. Its night job was not looked at.
- **The road at speed at night** can be read in the town, by the pools and the cone. On the pass above the town there are no lanterns, only the moon and the cone: that was not looked at with the cone.

### Not done, not right

- The beam throws no shadows, so it lights a thatch roof or a tree behind the house it falls on. It is kept short for that.
- The people's cards take no light from a lantern or from the car.
- All the pools are one amber. The moon is a stand-in. A drawn moon and a sheet of lantern shapes would lift it; the prompts are not written.
- The glow under the car from the garage should bloom at night: the grade's bright pass now lets a light of one strong colour spill. Written, not seen.
- Wet ground has only the smears: no sheen on the road or the walkways' stones. No shafts of evening light beyond the grade's own, no chimney smoke, no mist.
- The camera's lean and shake are done in the world's `see`, after the page's camera is placed. A page that draws a second view in the same frame would lean that too.
## Animals and traffic

25 December 2026. The owner asked for more life in the valley: "Maybe add some animals that exist at the time." This is the first night of it, cut short twice by the machine's limit, so it is a rough whole and not a finished thing. The four sheets the owner has to draw, with their prompts, are in [animals.md](animals.md). **Everything seen today is a stand-in drawn in code.**

### What was built

One part of the world, `animals` (`src/town/animals.ts`; the kinds in `animalKinds.ts`, the stand-ins in `animalStandIns.ts`), added to the world with one line. `&animals=0` leaves it out.

| What | Where it comes from | What it does |
|---|---|---|
| Hens, 70 or so in 17 flocks of three to six | A flock in each farm's yard, and five at the foot of a wall behind the streets, from the plan and the seed | Peck, look up, take a few steps. When the car is coming at the flock's ground they all go up together in a flutter (a hop of half a metre to a metre), come down a few metres clear, run on, wait, and drift back |
| Pack horses and ox carts, eight in the town's valley | A few to each of the two old roads, about one to every 170 m; on the real pass, on its one road | Walk at 1.15 m/s along their own left edge, and round a bend along its outside edge, where a driver sees them soonest. When the car is coming they pull in to the edge (onto the verge outside the town), stand, and the man turns to look; then go on |
| Dogs, two | A door on the main street with a clear stretch of walkway each way | Sits. When the car comes by it is up and barks where it stands until the car's middle has passed it, then runs behind it along the walkway, round whatever stands there, for thirty metres, stops, barks after it, and sits there until nobody is looking: it is next seen sitting at its door |

Nothing is hit. Each asks the world's own way of seeing the car (`world.way`): a hen with 0.2 m of room, a dog with 0.35, a horse or cart with 0.9 at both its ends and its middle. After everything has moved there is a last rule: whatever is still in the car's body is put out by the side it is on, or is gone in a puff of dust if a wall is in the way. Only those near the eye are shown, and never more than 40 on a phone.

### What was measured

By `scripts/runs/animals.js` ("?town&hour=day"), this night, on the stand-ins.

| What | Result |
|---|---|
| A flock of six, the car straight at it at 5 m/s | All six went up with the car's nose 13.2 m from the flock's middle. Nearest a hen was to the car's body: 2.43 m. The last rule: not used |
| The same at 16 m/s | Went up with the nose 20.5 m off. Nearest: 1.74 m. The last rule: not used |
| An ox cart on the road below the pass, the car coming up behind at 12 m/s along the middle | Began to pull in with the car 61 m behind; stood as it went by. Nearest: 1.07 m |
| A pack horse, the same at 8 m/s | Began to pull in at 53 m; stood. Nearest: 1.17 m |
| The dog, the car passing its door at 9 m/s | Ran 30 m. Never nearer the car's front than 0.61 m behind its middle. Nearest: 3.38 m |
| A minute up and down the main street on the keys, weaving 2.6 m each way, up to 18 m/s | Nearest anything was to the car's body: **0.70 m** (an ox cart). Pulled in 8 times, 4 runs by a dog, no hen near. **The last rule moved something 24 times** (frames, not incidents; all of them a cart or a horse). Nothing hidden. No frame with a figure in a wall |
| 51 s down the road from the pass at 18 m/s, the car carried along the road's line swinging 1.7 m each way | Nearest: **0.83 m** (an ox cart). Pulled in 6 times. **The last rule: 10 times.** Nothing hidden. No frame with a figure in a wall |
| A minute down the real pass (`?pass`) at 18 m/s, carried the same way, 1,080 m | Nearest: 2.87 m (a pack horse). Pulled in 4 times. The last rule: not used. Least clear sight before passing: 53.2 m, 2.95 s. Narrowest road left beside one: 5.7 m |
| How soon a driver sees them | On the pass at 18 m/s the least clear sight over the land of a horse or cart before passing it was 49.6 m, 2.6 s. (Over the land only: trees and houses are not counted) |
| A frame on a phone's settings (390 by 844, `&quality=low`), at the start | 284 draw calls and 476,309 triangles without the animals; 286 and 476,321 with them |
| The same in the main street | 250 and 455,556 without; 252 and 455,636 with (20 figures shown) |
| A frame on a desk's settings (1280 by 720), at the start and in the main street | 534 and 759,627 without, 536 and 759,643 with; 332 and 639,862 without, 334 and 640,002 with (35 figures shown) |

### What is wrong with it

- **The last rule is used far too often for the traffic**: 24 frames in the street's minute and 10 on the pass, where it should be almost never. In the town the road between the channels is about 5.5 m, a cart is 1.9 m wide, and a car that weaves comes at it faster than it can step aside (and a wall or the walkway may stop it stepping at all). Nobody was hit, but a cart that jumps sideways is seen to. Carts should probably keep out of the built-up street, or stand in the square.
- **A cart can be left with too little road beside it.** The narrowest road left beside a standing one in the minutes was 1.96 m, hardly the car's width: pressed by a car on its outer side, it steps toward the middle. It should never step inward.
- **Walking traffic strays while it comes back to its edge**: up to 2.2 m from its line in the street and 3 m on the pass, after it has pulled in or been moved.
- The fairness rule (the outside of a bend, never the inside) was written but only measured by the one number above. Nobody has driven it.
- Two travellers that meet pass through each other's edge of the road with a small step aside; nobody has looked at it.
- The dog is hard to see among the things on the walkway: the two pictures taken of it show almost nothing of it.
- The sheet folder (`public/art/animals`) was not tried with a file.
- Not built: sparrows, a heron, a crow, a cat, horses tied at the inn.

## What was seen

In still pictures (`scratch/shots/town_*.jpg`); the owner has to judge it moving.

- It reads as one town drawn by one hand. The joins between bays do not show.
- The shops' lean-tos, curtains and banners do most of the work of making a street look lived in, and they are flat colour, not drawings.
- With the small things made properly a shop reads as a shop from the street: its curtain's crests, its signboard and the goods under its lean-to. The lanes and the farmyards changed most, having had nothing.
- A flat mark on cloth (a crest) is read at once in a picture shrunk to the size a phone shows it. Persimmons on strings and clogs on a stone are only seen from a stopped car.
- The side of a street turned from the sun went too dark to read, so each wall is lifted a little by its own picture.
- From far off the roofs are what is seen, and they are all one thatch. That is the first thing a new drawing would change. (Changed on 25 December: see the next section.)

## Three roofs, white storehouses, a shrine and a castle

25 December 2026. The owner, before going to sleep: "I want the city better looking. I want more life on it", and of the look, "anime looking but richer". This is the first part of that: what the town is roofed with, its storehouses, and two things to know the valley by. Nothing that was there has moved (the proof is at the end of this section). The rest of what was asked for is listed under "Left out".

### What was added

| Thing | Where it is made | What it is made from | A stand-in? |
| --- | --- | --- | --- |
| Board roofs weighted with stones, on every row house and every gabled shop | `src/town/roofs.ts` | The owner's own boards from the foot of his walls, laid in six courses and weathered grey in code; poles and river stones are flat colour (the kerbs' two greys) | The boards are his. The greying and the shade under each course are code. A drawn square saved as `public/art/house/shingles.jpg` replaces it |
| Dark tile with a heavy ridge and end tiles, on the storehouses, the inn and the merchants' houses, and on the skirt of roof round an upper storey | `src/town/roofs.ts` | A repeating square painted in code, in the manner of the rice field's | **Yes.** It stands in for drawing B below. Save the owner's as `public/art/house/tiles.jpg` (or .png, .webp) and every tiled roof wears it; nothing else has to change |
| Thatch kept on farmhouses, sheds, the tea house and the hipped shops (the town's oldest houses) | `src/town/builder.ts` | The owner's thatch, as before | No |
| A little difference from roof to roof: a few degrees of pitch, a hand's width of eave | `roofSet` in `roofs.ts` | Worked out from where the building stands, so it throws no dice | |
| Storehouses as kura: plaster to the corners with no timber showing, a dark foot, a small high window with two open shutters in each end and the back | `src/town/kura.ts` | The owner's plaster bays made pale (as before), with flat colour and an ink line over them | Flat colour, as the small things are |
| The shrine, outside the south gate on the east side of the road from the pass (x 19.5, z 122): a stone terrace 2.6 m high, thirteen steps, a red gate, two stone lanterns, a small tiled hall, and a great pine with a straw rope and folded papers | `src/town/landmarks.ts` | Flat colour and ink; the lanterns are the town's own (`stoneLantern` in props.ts, so whatever lights those lights these); the pine is one of the valley's own drawn pines at three times the size | Flat colour |
| The castle: a keep of three roofs on a wooded hill, 1,500 m north of the middle of the land, straight up the main street | `src/town/landmarks.ts` | Flat shapes in four colours wearing the far mountains' air (`hazed` in look/horizon.ts). One thing to draw | It is meant to be flat: it is scenery, and the car's box ends more than a kilometre short of it |

The inn and the merchants' houses already had a low upper storey with a lattice front; it now stands under tile, with a tiled skirt, and that is what makes them read as the rich houses.

Which roof a building gets is `coverFor` in `roofs.ts`, by its name and roof shape. `plan.landmarks` says where the shrine and the castle are.

### What was seen

Pictures: `scratch/pairs/` has before and after side by side; `npm run play -- "?town&hour=day" run=scripts/runs/looks.js` takes the valley, a street, a storehouse, the shrine and the castle.

- From the hill over the valley the town is no longer one brown mass. Three roofs can be told apart at a glance: straw, grey boards with their lines of stones, dark blue tile. The white storehouses are the brightest things in it.
- From the car in the main street the board roofs read as boards, and the two-storeyed tiled houses stand out along the street.
- The first tile stand-in was too blue from far off and the boards too pale; both were toned down once.
- The shrine reads at once: red gate, steps, the pine over everything. Its terrace is plain grey stone with an ink line, which is clean and a little bare. A drawn stone wall would do more for it than more code.
- The castle is small (about a twentieth of the picture's height from the town) and reads as a keep on a hill at the end of the main street. It was made a third larger after the first look.
- From the car's start at the top of the pass neither the castle nor the shrine is in the picture: the castle is seen from the gate, the main street and the square, and the shrine was looked at from close by only. Whether its pine shows over the roofs from inside the town was not checked.
- Not judged moving, not judged by evening or in the other seasons, and not on a real phone. The far air tints the castle with the season as it does the nearer mountains (a little orange in autumn).

### What it costs

Measured from the car by day, in the main street (x 0, z 60) and in the middle of the town (x 0, z 8), with `scripts/runs/cost.js`.

| Where | Before: draw calls | After | Before: triangles | After |
| --- | --- | --- | --- | --- |
| Phone settings (`&quality=low`, 390 x 844), main street | 253 | 280 | 457,776 | 496,821 |
| Phone settings, middle of the town | 250 | 276 | 455,556 | 494,377 |
| A desk (1280 x 720), the last view of `scripts/runs/town.js`, over the rice fields | 842 | 873 | 759,627 | 798,448 |

On a phone that is 27 more things to draw and about 39,000 more triangles, a twelfth more. Each new material is one thing to draw, and one more where it throws a shadow: the boards, the tiles, the ridge clay, the stones, the kura's white and dark, the shrine's red, black, moss and rope, the castle.

The roofs' stones are the dear part: about thirteen triangles each, and there are some thousands of them. The stand-in pictures are 512 pixels square on a desk and 256 on a phone.

### Nothing that was there moved

`scripts/runs/unmoved.js` prints a fingerprint of what the other parts of the game stand by, for seed 1603.

| What | Before | After |
| --- | --- | --- |
| Footprints (every building's name, place, box, turn): 103 | `0f09ea96` | `0f09ea96` |
| Fronts (walls, bays, doors, lean-to posts) | `4fc00968` | `4fc00968` |
| The first 700 circles the car is kept out of | `82f8457d` | `82f8457d` |
| Roads | `768440f3` | `768440f3` |
| Walkway sides | `b03ade1a` | `b03ade1a` |
| Walkway fronts and terraces | `a3edfe71` | `a3edfe71` |
| The square's spots, the car's start | `9f71b937`, `5543f0ec` | the same |
| Circles in all | 886 | 899 |
| Trees | 277, `71f5a99c` | 278, `4e5d4417` |
| Yards (trodden earth) | `8a9b933b` | `b2c9f69f` |

Three things changed, each by adding to the END of a list. Thirteen circles keep the car off the shrine (nine over the terrace, two down the steps, one for each pillar of its gate). One tree is the shrine's great pine. One yard is the trodden earth from the road to the shrine's steps. The landmarks are raised last in `buildTown` and throw none of its dice.

A building's height is left out of the fingerprint on purpose (a roof changes it). `Frontage.eaves` is still the eave the plan asked for, so whatever is stood by an eave stands where it did.

### Left out

Cut for time, in the order they were asked for: hanging signs in the shape of the thing sold (the cloth is already a set of four dyes with crests: indigo, madder, moss, persimmon); an open shop front and firebreak walls; a fire bell, a stream with its bridge and water wheel, a row of stone figures and a mile mound; washing lines, stalls and casks in straw; trees in the town, fruit and blossom by the season, bamboo, vegetable plots and drying racks.

## Known limits

- **One sheet, one look.** Every wall is some arrangement of six bays. A merchant's house and a farmhouse differ in shape and roof, not in what their walls are made of.
- **The tile is a stand-in.** Since 25 December the town has three roofs ([above](#three-roofs-white-storehouses-a-shrine-and-a-castle)), but the tile is a picture made in code until the owner draws B below, and the board roofs are his wall boards turned grey.
- **No animals.** The people are stand-ins drawn in code, and they do not yet react to anything but the car and to being told there is trouble: see [Walkways and people](#walkways-and-people).
- The back of a building is its front the other way round. Nothing can be driven into.
- The car is kept out of buildings by a circle round itself and a box round each building; narrow gaps between houses cannot be driven through. Small things are circles. (Most of them now break: [Things break](#things-break).)
- The small things are shapes and flat colours chosen in code, wearing the owner's boards and thatch where they have boards or straw. Cloth, stone, lanterns and signs are not his drawing. A sheet of small things in his hand is the drawing that would change them most.
- A farm can be laid out on one of the two roads that run on out of the town (in the town of seed 1603, the farm east of it on the cross street). The house itself then stands in the road, as it did before. Its fence now stops short of the road and a straw stack that would stand in the road is left out. Where the farms go is the plan's, and was not changed.
- A pine can be planted in a road outside the town, as before (seed 1603: on the highway north of the far gate).
- Not run on a real phone yet.

## Two drawings that would add the most

Both in the same chat as the walls sheet, so the hand stays the same. Attach the walls sheet as Image 1.

### A. Town walls

```text
Draw a sheet with THREE flat wall drawings for the buildings of a feudal Japanese post town, for a game. Each drawing will be cut into bays and the bays joined into walls of many lengths, so exact flatness and clean posts matter more than a beautiful composition.

Image 1 (attached) shows the walls of a farmhouse in the same game. Copy its style exactly: the same dark brown timber, the same ink line, the same soft painted colour. Each new wall is exactly as tall as those walls.

THE THREE DRAWINGS, one above the other
1. TOP: a SHOP FRONT, four bays wide. Bay 1: an open shop front with a raised wooden floor and shelves of goods in shadow behind it. Bay 2: a wide entrance, open, dark inside. Bay 3: a low counter with a slatted wooden screen above it. Bay 4: a wall of dark horizontal boards with one small high window.
2. MIDDLE: a STOREHOUSE wall, three bays wide, of thick smooth plaster the colour of old ivory with a band of dark square tiles set in a diamond pattern along its lower third. Bay 1: plain. Bay 2: one heavy, closed, iron-bound door. Bay 3: one small window with thick plaster shutters, closed.
3. BOTTOM: an UPPER-STOREY wall, three bays wide, low (two thirds of the height of the others). Bay 1: a long window of fine vertical wooden bars. Bay 2: paper screens behind a low wooden railing. Bay 3: plain plaster.

EVERY WALL MUST HAVE
- A dark timber post between every two bays and at each end, each post the same width and running the full height of the wall, with nothing drawn across it.
- A dark beam along the top and a dark sill along the bottom, so each wall is a perfect rectangle closed by dark timber on all four sides.
- Each bay complete in itself between its two posts: nothing in one bay continues into the next.

THEY MUST NOT HAVE
- Any roof, eaves, awning, or shadow from a roof.
- Any ground, steps, veranda, or shadow below the wall.
- Anything that sticks out from the wall: this is a flat surface.
- Perspective, a three-quarter angle, or any sight of a second wall.
- Pure white: the plaster is ivory and the paper is cream.
- People, animals, lanterns, banners, door curtains, signs, writing or symbols.

LAYOUT
One square image, 2048 x 2048. The three walls one above the other, each centred, with a wide band of empty white between them and wide empty white space all round. They do not touch. Nothing is cut off.

RULES
- Flat straight-on orthographic views: no perspective, no tilt, no vanishing point.
- Soft, even light from the front. No cast shadows, no darker top edge, no shine spots.
- Plain pure white background (#FFFFFF). No labels, no captions, no numbers, no borders, no divider lines.

Return one finished image.
```

To correct it: `Keep everything exactly the same, but make every post the same width and run it the full height of its wall with nothing drawn across it.`

### B. Roof tiles

```text
Paint a flat, repeating ROOF TILE TEXTURE for a game. It will cover the roofs of town houses and storehouses in feudal Japan, repeated side by side and one above the other. It is NOT a picture of a roof or a house: the tiles fill the whole image, from edge to edge.

Image 1 (attached) is ONLY a style reference. Copy its style: hand-painted anime look, dark ink lines, soft painted shading. Do NOT draw anything from it.

THE TILES
The surface of an old Japanese tiled roof, seen exactly straight on, showing an area about 3 metres wide and 3 metres high. Dark grey fired-clay tiles, weathered for many years.

IT MUST HAVE
- Rows of curved pan tiles running across the image, each row overlapping the one below it, nine or ten rows from top to bottom, evenly spaced.
- The tiles lined up in straight columns from the TOP of the image to the BOTTOM, with a raised round ridge between each column and the next.
- Dark blue-grey tiles, a little lighter along each tile's lower edge, with a thin dark ink line under each row.
- A few faint patches of pale lichen, small and spread evenly.
- The same amount of detail, the same brightness and the same colours everywhere in the image.

IT MUST NOT HAVE
- The ridge, the eaves, an edge or a corner of the roof, sky, walls or ground.
- Round end tiles with crests, ornaments, demon faces, writing or symbols.
- One broken tile, stain or clump that stands out. It would be noticed each time the image repeats.
- Strong light from one side, deep black shadows, or shine.

LAYOUT
One square image, 2048 x 2048, completely filled with tiles, with no border or margin.
It must tile seamlessly: the left edge continues exactly into the right edge, and the top edge continues exactly into the bottom edge.
Completely flat view: no perspective and no tilt.
No text, no labels, no watermark.

Return one finished image.
```

The walls sheet has no slot yet: the town's code has to be taught to use a second sheet of bays. The roof tiles have one since 25 December: save the picture as `public/art/house/tiles.jpg` and every tiled roof wears it in place of the stand-in (`src/town/roofs.ts`).
