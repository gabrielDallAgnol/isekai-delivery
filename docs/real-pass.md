# A real pass

24 December 2026. The owner asked whether 3D copies of real cities could be used. The research ([research/real-places-and-games.md](research/real-places-and-games.md)) said a real city would not suit a drawn feudal world, but real land would, and that the cheapest thing to try was a real mountain pass as the ground to drift on. He said to try it. This is that try.

## Running it

- `npm run dev`, then `http://127.0.0.1:5174/?pass`, or the **real pass** button in the town.
- The car starts at the top, under a red gate, and the road runs 1.6 km downhill to a timber gate.
- From a command: `npm run play -- "?pass" run=scripts/runs/pass.js` saves five views in `scratch/shots/pass_*.jpg`.

## What is real in it

| Thing | Real? | From |
|---|---|---|
| The line of the road | Yes | The old Route 18 over Usui Pass (Gunma and Nagano), the stretch of it that turns most: 1.6 km, with about fourteen full turns' worth of bends in it. OpenStreetMap's line, by way of Overture Maps |
| The shape of the hills | Yes, smoothed | NASA's SRTM, about 30 m to a sample, by way of the Terrain Tiles kept on AWS. Smoothed over about 14 m, because the small bumps in it are tree tops |
| The mountains beyond | Yes, coarse | The same data at 100 m a sample, 5.2 km across |
| The road's own level bench | No | At 30 m a sample the data cannot show a road. The game cuts the road level into the hillside, as it does every road (`src/town/land.ts`) |
| How steep the road is | Nearly | It follows the real land's rise and fall along the real line, smoothed. The real stretch falls from 669 m to 592 m above the sea |
| Trees, rocks, fences, gates, marker stones | No | The game's own, placed by rule: woods everywhere but the road, a fence on the outside of each hard bend |

Usui is where the old Nakasendo highway crossed the mountains between the post towns of Sakamoto and Karuizawa. The road used here is the carriage road of the 1880s that replaced the footpath, known for its 184 bends.

## How it is made

`python3 tools/real_pass.py` writes `public/land/usui.json` (316 KB): the road as a line of points four metres apart, a fine grid of heights 1.7 km square at 5 m a sample, and a coarse one 5.2 km square. It reads only what it needs: of the 73 GB of road files it fetches a few megabytes, by ranges. Both sources are open data on Amazon's servers and need no key. `--peek` draws the land in relief with the road on it.

`src/town/pass.ts` reads the file, hands the heights to the same land code the town's valley uses, and dresses it. The page is the town's own (`src/labs/townLab.ts`) with another place in it.

To try another pass: change the name of the road, the box it is looked for in, and where along it the stretch starts, at the top of the tool.

## What must be shown and offered

- **Credit, on screen:** "Road line: (c) OpenStreetMap contributors, Overture Maps Foundation (ODbL). Land: Terrain Tiles on AWS; SRTM terrain data courtesy of the U.S. Geological Survey." The lab shows it under the help words.
- **The road line is OpenStreetMap's data under the ODbL.** A file that is in effect a reworked piece of that database has to be offered under the same licence to anyone who asks. `public/land/usui.json` is in this public repository, which does that. The game's own code and drawings are not touched by it.
- The licence pages themselves could not be opened from the session that made this (its network does not reach them); the terms above are as reported in the research note and in the data's own attribution file on GitHub, which was read. They have to be read before this ships in a game.

## What was seen, and what is not known

- In still pictures it reads as a real valley: one long hillside with the road working along it, and mountains closing the view. It does not look like the made-up valley, which is rounder and smaller.
- **Nobody has driven it.** Whether real bends are good to slide through, at the speeds this car reaches, is the whole question and only the owner can answer it. Real roads were not laid out for play.
- The stretch has no hairpins: it is esses along a hillside. A stretch with hairpins would be a different drive (Usui has them further east, and so do other passes).
- 30 m data is coarse. The hills are right in the large and plain in the small: no gullies, no cuttings, no retaining walls, no river.
- Japan's own survey has 5 m data that would show far more. It could not be reached from the session, and one question about its terms is open (the research note).
- The trees are plain cones. The real pass is cedar and broadleaf forest to the road's edge.
- On a desktop's settings it is about 800,000 triangles a frame, most of them trees. Not measured on a phone.
