# Isekai Delivery: concept

24 December 2026. **Status: proposed.** Nothing here is agreed or built. It is the owner's idea, refined once through research ([research/](research/)), four independent designs, three judges and a six-lens design review ([design-review.md](design-review.md)). The decisions that are the owner's to make are [at the end](#decisions-for-the-owner).

"Isekai Delivery" is a working title. Two small games on itch.io already use it, so the game should ship under its own name. One candidate: *Ninety-Nine Bends* (九十九 is read "tsukumo" in the word for a tool that gains a soul, and "tsuzura" in the word for a switchback road). Any Japanese name needs a native speaker and a trademark check first.

## The game in one paragraph

A man dies under the 1990s Japanese coupe he never finished. He asks for more time with it and gets it: he keeps his garage, outside time, on the condition that the car finally carries things for people. Each morning the garage door opens on a feudal valley whose roads were made for feet and oxen. He delivers by day, in the wrong car for the job, and every dusk he comes home and gets his hands on the car. The villages change because he came, the car changes because of what the villagers make for it, and the car, loved long enough, slowly wakes up.

## What the owner asked for, and where it is

| The owner said | In this concept |
|---|---|
| He loves his car, an old-style Japanese sports car | An original long-bonnet 1990s fastback, no real names or badges. It is the star of every frame and the only glossy thing in the world |
| He dies while working on it | Off-screen, plainly an accident (a stand lets go). A few painted cards |
| He makes a deal to keep working on the car | He asks, at a crossroads stone. Late in the story he learns the car had asked first |
| He must work as a delivery man, by travelling through time | The garage sits outside time. Its door opens on one valley, one generation after the wars. Each time it opens, a fortnight has passed there |
| A feudal, anime-styled world | A mythic early-Edo valley in an invented province, in the cel-shaded look of the owner's other game |
| Multiple villages and NPCs | Four settlements and about twelve named people in the first chapter. Every parcel has a sender and a receiver |
| "Really build everything" | Villages grow in visible steps as deliveries land, and villagers build bridges and lantern lines from what he hauls. No building screen (owner to confirm) |
| Upgrade the car | Every part is made by someone he carried for, fitted by hand, and changes what the car can do |
| Find new places | Blocked roads he can see and cannot yet take; landmarks above the mist |
| He always comes back to his place | Every day ends in the garage. The room fills with what people gave him |
| For the web, good looking, no placeholder shapes | Three.js in a browser tab, phone included. Nothing a player sees is ever a grey box |

## Three rules

1. **The car is loved, and it is the wrong car.** A low rear-drive coupe on mud dikes and stone steps. The player feels each lack in their hands before the part that fixes it exists. This rules out a second car, stat menus and parts that only add a percentage.
2. **Every parcel has a face.** A named sender, a named receiver and one visible change. This rules out generic fetch jobs, and timers, fuel, damage and game-over screens.
   - *25 December 2026.* The owner asked for "the deliveries, which means the races". So one kind of job, hot food, now has a clock, with three marks in the receiver's own words; every other job still looks at no clock at all. Fuel, damage and game-over screens stay out. ([docs/garage.md](garage.md), "Pay".)
3. **Hands on the car every night.** Each part arrives in a crate and is bolted on by the player. This rules out upgrade lists and shop screens.

## The fiction

- **Him:** a night-shift parcel sorter: years of packages he never saw opened. His evenings went into the car. Its engine has never run for him. (Name to be chosen by the owner.)
- **The deal:** a mossy crossroads stone now sits where his toolbox was. He asks it for time to finish the car. The stone's price: "A cart that carries nothing is a shed." The car must work the stone's forgotten roads.
- **The car wakes:** in Japanese folklore a tool cared for long enough gains a soul. The odometer reads in years. The car answers in gauge twitches and radio static at first.
- **The garage:** outside time, its clock stopped at the minute he died. No spare parts exist in the past, so everything comes home to be fixed.
- **Tone:** sincere and warm, funny at the edges. Villagers marvel for one line and then ask whether it can carry miso. Not a parody.
- **Care with the setting:** invented kami, clans, crests and place names; nothing sacred played for laughs. See [research/setting.md](research/setting.md#sensitivity-notes).

## Playing it

### The verb

The review's strongest objection to the first draft was this: if cargo only asks the player to be gentle and nothing asks for pace, the best way to play is to crawl, and the game earns the "repetitive" verdict that every delivery game gets. So the verb is one thing, **setting the car into the bend**, and the cargo changes how.

- **The car cruises by default** on every input. Steering and braking are the skill; braking while turning starts the slide. On a phone: left thumb steers, right thumb brakes.
- **A bend taken cleanly at pace is answered at once:** a wind-bell on the mirror rings a rising note for each clean bend in a row and clatters on a rough one. The bell has a visible twin on the cargo (a ring on the tub water), because phones are often muted.
- **Cargo is data, not a list of special cases.** Four tags to start: Heavy, Slosh, Fragile, Perishable. Each feeds the car model (mass, balance, a slosh spring) and is visible on the car.
- **Loads disagree.** Fresh fish wants speed; the tofu tub wants a smooth line. A day's jobs are written to ride together and pull against each other.
- **The load is the wager.** The sender offers half a load or a full one. More to carry means more to lose. Nothing else is at risk.
- **The receiver is the result.** They count what arrived and name the bend that cost it. No score screen.
- **One honest clock: the sun.** It moves as he drives and decides only whether a third job fits before the dusk bell. It never spoils a load and never fails a day.
- **Nothing ends a run.** Stuck: hold a button and the road puts him back, cargo as it was.

He is never a walkable character in the valley. People come to the window, and at each stop a short authored shot shows him beside the car.

### The loop

| Span | What happens |
|---|---|
| 30 seconds | Read the bend, set the car into it, hear the bell |
| 5 minutes | One delivery: a sender, two or three minutes of road, a receiver, one visible change |
| 12 to 15 minutes | One day: two or three jobs chosen at the crossroads stone, the dusk bell, the empty run home (where the slide is free and a ghost of the last run waits), one job in the garage |
| First chapter | One year, four seasons, arcs that end. Its length is set after the first slice is measured, not before |

### The garage

- One fixed, lamp-lit view. The car is real 3D; he poses at the car and the bench and does not walk.
- **One job a night**, chosen with tomorrow's slips pinned by the door: open the crate and read the maker's note, put the part on its socket, run the bolts, hold the key. The engine note changes with every part. The test drive is the way out.
- **Two kinds of part.** *Keys* open a road or a cargo for good (forged springs for the shrine steps, a bamboo snorkel for the ford, lamps for the night). *Fittings* have a cost and come off again (mud tyres are worse on stone, the cooler fills the boot). The first fit is by hand; swapping a fitting he already owns is free. **Changed on 24 December 2026:** the owner prefers bought parts to be better, plainly, and the feel of the car to be set for free with an ECU ([docs/garage.md](garage.md)).
- **Two tracks.** Work parts made by the villagers, and the restoration he died doing: handbrake, differential, turbo, paint. The car is clean by default and wears work fittings by choice. Colour, wheels and the car's name are the player's.
- Wiping the mud off is free and optional.
- The room changes only through what people gave him: a shelf of keepsakes, old parts on the wall, a villager's song on the blank cassette, the season under the door.

### The valley

- One valley of about 1.2 by 1.5 km and 6 km of road: a terrace hamlet, a post town, a mountain shrine and a fishing cove.
- Each road is an authored stretch of about a kilometre, 4.5 to 5 m wide with a forgiving verge (a 4.4 m car at 30 degrees of slide sweeps 3.7 m, so a historical 3 m road would forbid the slide). Roads join as loops, so most trips have a short rough way and a long smooth way.
- Dense dressing along the road. Mist is a floor, not a wall: landmarks rise above it and pull the player toward places not yet reached.
- Finding the way: road stones, signposts and lantern lines. No line on the ground.
- A blocked road is a threshold the car fails (ford depth, mud, clearance), not a lock with one key. A sack of salt over the rear wheels can get a stock car through mud the long way round.
- Villages have three authored states. No simulation: states swap by the day.
- Later, not now: a second door onto the same valley forty years earlier, where what he plants still stands.

### What happens on the road

Added 24 December 2026, from the owner: "it should be a predefined land, but some random stuff should be happening on that land, and that creates some variance on the playthrough. Like imagine some war going on and you need to go through the car in the middle of the war to actually go through and get to the other side."

- **The land stays authored; what is on it today is drawn from a deck.** Each morning a few events are dealt onto places made for them: a battle across the ford, a lord's procession that fills the highway for a kilometre, a festival that closes the post town's main street, a fallen tree, a toll set up by men who are not officials. The roads, the villages and the jobs' ends do not move.
- **An event is a set piece, not a simulation.** It is authored once, has a place it fits, and plays the same way each time it is dealt. What varies is which are out, where, and what the day's jobs make of them: the same battle is scenery on one run and the only way through on another.
- **It changes the drive, not the rules.** A battle is a stretch of road with arrows falling, men running across and a line that opens and closes: the question is still how to carry the cargo through whole. Nothing is fought from the car, and the first rule (no enemies) stands: nobody in a battle is the car's enemy.
- **Roads that join as loops are what make this work.** A blocked highway is a reason to take the rough way round, which the valley already has.
- **It needs crowds, which the game cannot make yet.** The lab found that flat painted cut-outs pass at a distance and from the side they were drawn from. An army seen from a passing car is exactly that: ranks of painted men and banners on cards, with a few things that really move (arrows, a horse, smoke).
- Not in the first slice. The first event worth building is the smallest that proves a dealt day feels different: one procession on one road.

### A town that lives, breaks and answers back

Added 24 December 2026, from the owner, after he had driven the town: "I want you to think about the fact that there are some NPCs in there. Like people really live in the cities, doing stuff, making the sidewalks different from the road. Also, if possible, the buildings breakable, so kind of a GTA style. If I start breaking stuff or creating chaos in the cities, that the police, like basically the people in the horses trying to get me... I love to create breakable stuff."

**This changes the game, and it should be said plainly.** The rules above ruled out damage and enemies, and the game was a quiet one. A town that can be wrecked and a watch that rides after the car is a louder game. It is the owner's to choose, and he has. What follows keeps what was good in the quiet one.

- **Nobody is hurt, ever.** A person in the car's way always gets out of it. What breaks is wood, straw, paper and pots. It is slapstick. Nothing rewards hitting a person, because it cannot be done.
- **The slide is still the verb.** The best way to break a row of barrels is to swing the tail through it. Breaking things is the drift, pointed at something.
- **Trouble has a face.** Rule 2 said every parcel has a face. So does every stall: it belongs to someone the player delivers to. What is broken stays broken until the next morning, its owner remembers, and the day's pay is docked for it. That is what makes wrecking the town a choice and not a habit.
- **The car is still not damaged, and there is still no game over.** Being caught by the watch is a fine and a ride home, not an ending.
- **The watch answers trouble, in steps.** A little: people stare and go indoors. More: the town's watchmen on foot, with poles, at the street's ends. More still: riders, who are as fast as the car in a street and slower on the open road. Getting out of the town and out of sight lets it cool. This is the shape of a chase in any driving game; none of it is taken from one.
- **Some jobs ask for trouble.** Not built, but it is what gives the chaos a place in a delivery game: a parcel that has to be thrown through a magistrate's screen, a lord's banner to be brought down, a rival's stall to be scattered. And the cargo in the back does not like any of it.
- **The streets have a place to walk.** An old post town had no pavements, but it had a stone-edged water channel down each side of the street and a strip under the eaves between the channel and the house fronts, with a slab across at each door. That is the walkway, and it is true to the place.
- **People are drawn figures on cards**, as crowds were always going to be (see the road events, above): there is no body to use, and the owner draws his art. Until he draws them they are stand-ins made in code.

Being built in three parts: things that break and a count of the trouble; walkways and people; then the watch.

### People

- Identity lives in painted portraits in manga speech panels at the window. That gives women, children, elders and yokai a face now, when the existing pipeline has one male body.
- In 3D they are small figures on that one body with hats and baskets. New bodies come before a full release.
- Bonds rise from carrying a person's things well, never from dialogue choices. Each arc ends with one last delivery.
- The story is told by window panels, notes on parts, keepsakes, one line from the stone each night, and a manga page per season.

## The first three minutes

A web link may get three minutes. One whole turn of the loop has to fit inside them.

| Time | What the player does |
|---|---|
| 0:00 | Painted cards play over the download and can be skipped |
| 0:20 | Holds the key until an engine that never ran catches |
| 0:40 | The door opens on a night pass. A lit paper lantern is already aboard; its flame gutters when he is rough |
| 1:30 | A lantern-holder at the bottom takes it and hands him the wind-bell: the first face and the first reaction |
| 2:00 | Empty run back up: the first slide |
| 2:40 | Fits the bell in fifteen seconds, holds the key, hears the note change |
| Next | The door opens again on dawn, cresting over the whole valley |

## Look

- **"Painted Touge":** the cel look of the owner's other game (ink outline, flat colour, one shadow tone) widened to driving scale, under painted skies with painted ridges behind. The world is held to low saturation; the car owns one reserved colour and all the gloss.
- **Never a grey box.** A stand-in is made from the art (a drawn card, a kitbash of approved pieces), never from a primitive. Unbuilt land sits in mist. A release build fails its check if it holds a default material.
- **Where the assets come from**

| Thing | Source | Note |
|---|---|---|
| The car body | An original design: drawn sheet, image-to-3D, cleaned by hand in Blender | The hardest asset for the pipeline and the face of the game. Cap the clean-up at about 15 hours, then commission the shell |
| Wheels, tyres, bolt-on parts | CC0 packs (see [research/assets-cars.md](research/assets-cars.md)), restyled flat | Also give the naming for sockets and wheel nodes |
| The driver | The hoodie hero from evolution | Three or four new poses. Check the animation licence before copying clips |
| Villagers | Painted portraits now; evolution's body with new painted workwear and hats | The existing outfits are medieval-European and are redrawn |
| Buildings | One kit by one author, retextured flat; landmarks through the owner's pipeline | Two authors in one village clash. Paid kits cannot go in a public repository |
| Trees, rocks, ground | Evolution's tree builder and rock code with new drawings (cedar, pine, maple, bamboo) | |
| Engine and tyre sound | Synthesised | Evolution already synthesises its sound |
| Music | Open. No ready CC0 soundtrack in the right style was found | His 1990s cassette and the valley's instruments are both part of the fiction |

## Technology

- Three.js on WebGL, Vite and TypeScript, as in evolution, so the toon material, outlines, quality tiers, asset packing, input and the headless play harness carry over. Details and versions in [research/tech-stack.md](research/tech-stack.md).
- A physics library (Rapier) for the ground and props, with a hand-written arcade car on top: a rear-drive model whose tyre curve, handbrake and countersteer help are ours to tune.
- A chase camera that follows the car's velocity, so a slide shows its flank; one rig with a landscape preset and a raised portrait preset.
- Phone at 30 frames a second is the budget. Evolution measured 24 on a phone in a 51 m world, so view distance, mist and enclosed roads are part of the design, not a later fix.
- Saves in the browser, with an export code.

## What to build first

The review's scope seat said it plainly: four drafts and nothing playable. No more design until a bend can be driven.

| Step | What exists at the end | It passes when |
|---|---|---|
| **1. Night Pass** | The three minutes above: one night road, the car (a restyled CC0 coupe is acceptable in the dark), the lantern, the bell, one portrait, one install. Engine sound, phone controls, the play harness with recorded drives, a frame-rate reading on a real phone | Five people who have never seen it, on keyboard and phone: most slide within three minutes, four of five can point to the bend that cost them, and at least three choose to drive it loaded again. Two scripted lazy drivers (one that crawls, one that never brakes) cannot earn the best reaction |
| **2. Gate Road** | Daylight, the valley from the lookout, the original coupe, the camera settled | Chase and high cameras compared on the same daylight bend on the owner's phone; the loser is deleted. A screenshot shown cold draws no "placeholder" |
| **3. First Load** | The terrace hamlet, two people, two jobs that disagree, one part that opens a road | Testers can tell the cargoes apart with the gauge hidden, at a pace close to their unladen pace |
| **4. Slice** | Two days and one night, 10 to 12 minutes: one loop of two roads, two stops, three people, four deliveries, one fit, ending on a blocked road in sight. Public link | "Who did you deliver to, and what changed?" gets an answer |

From step 1 on, hours per finished 100 m of road and per finished prop are written down. The measured rate sets the size of the first chapter.

## Left out for now

Walking in the valley, fuel, damage, timers (but see the note of 25 December 2026 under the second rule: hot food has a clock), money (the garage has had it since 24 December 2026), combat, schedules, dialogue trees, building screens, generated jobs, other eras, a second car, a world that streams in.

## Decisions for the owner

| # | Decision | Recommended | If chosen otherwise |
|---|---|---|---|
| 1 | Does he ever walk around the villages? | No: the car, the window, and short shots of him beside it | A second control scheme, interiors and close-up villagers the pipeline cannot yet make; months more |
| 2 | Camera | Behind the car, settled by the test in step 2 | A high fixed camera is far cheaper and kinder to a phone, but the car he loves is small on screen |
| 3 | Tone | Sincere and warm, with comedy at the edges | A lighter parody is a lane another truck-isekai game already holds |
| 4 | Should the car wear village-made parts? | Clean by default, work fittings by choice | Always-on craft parts turn a sports coupe into a work truck; none at all loses the game's most original image |
| 5 | What "build everything" means | Villages and roads that grow because of what he carried | Placing buildings himself is a second game on top of this one |
| 6 | Time travel | One valley across a year; an earlier era as a later chapter | Several eras at the start repeat the art cost per era |
| 7 | Repository and money | Decide whether this repository stays public (then only CC0 and the owner's own art may be committed) and set a cap for commissioning the car body | |
| 8 | Hours a week | Needed before any date is written on a step | |
