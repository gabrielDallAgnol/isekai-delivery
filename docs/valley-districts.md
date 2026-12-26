# Dressing a district

The valley's houses, roads, woods and landmarks are always there. What stands at a door, in a street, beside a country road or at a landmark's foot is only there when the car is near. It is the *dressing* ([valley-plan.md](valley-plan.md), step 3), and it is shared out among **districts**, so that each can be worked on by itself. This page says how to dress one and how to find out whether it is right.

| District | File | What is in it |
|---|---|---|
| `stretch` | `src/valley/districts/stretch.ts` | The post town, the five arches, the city gate, the streets up to the castle's moat: finished |
| `samurai` | `samurai.ts` | The samurai quarter, the merchants' west end, the castle grounds, the craftsmen round the moat and east of it |
| `temples` | `temples.ts` | The temple quarter, the festival ground, cherry hill, the gold pavilion, Willow Boulevard's north end |
| `harbour` | `harbour.ts` | The city's east from Willow Boulevard on, the canal, the harbour quarter, the great quay, Fan Island |
| `springs` | `springs.ts` | The hot springs, the white mountain, the lake, the falls, the moor, the northern cliffs |
| `coast` | `coast.ts` | The cove, the boat houses, the bay, the headland, the dunes, the far fields, the east highway |
| `hills` | `hills.ts` | The terraces, the tea, the bamboo, both touges, the cliff shrine, the southern woods, the west |

The list of them is `src/valley/districts/index.ts`: a new one is one line there. Their grounds are boxes whose corners lie on a grid of 40 m. They cover the whole land and no two lie over each other; the page refuses to start, and says where, if that is not so.

**A district costs the start of the game nothing.** Its `lay` is run when the car comes toward its ground, half a millisecond to a millisecond in each frame, and at once after a jump; when the ground is 900 m away it is forgotten (`src/valley/dress.ts`). So a district may have thousands of things, but its `lay` has to be a plain list of places: no shapes, `yield` between two things, and the same result every time. Dice are `diceAt(x, z, salt)`, never `Math.random`: what is broken is kept by the number of the thing in the list.

## What a district says

```ts
import { barrels, wood, type Told } from '../dressHousesFront';
import { CALM } from '../dressHousesStories';
import { basketPile, casks, fish, lantern, pine, put, stack } from '../dressStreetGroups';
import { layRow, layWayside } from '../dressStreetRows';
import type { District } from './district';

/** What the fishers have at their doors: half of them nothing much. */
const FISHERS: Told[] = [
  [3, CALM],
  [2, (f) => barrels(f, 3)],
  [1, (f) => wood(f)],
];

export const coast: District = {
  name: 'coast',
  title: 'The cove, the boat houses, ...',
  ground: [[480, -480, 1720, 200], [280, 200, 1720, 2000]],
  stories: { cove: { fronts: { plain: FISHERS, shop: FISHERS, boards: [[2, CALM], [1, (f) => wood(f)]] } } },
  *lay(ground) {
    // A street between houses that bends: metres along it (`s`). Where other roads meet it, the ground knows.
    const street = ground.road('Fish Market Street');
    yield* layRow(ground, { name: street.name, axis: 's', from: 12, to: ground.long(street) - 12, every: 26, over: 'lanterns', overEvery: 40, pieces: [[fish, 0.5], [basketPile([3, 2]), 0.45], [casks([3, 2]), 0.45]] });
    // A road in the open.
    yield* layWayside(ground, { name: 'The headland road', from: 150, to: 700, every: 110, pieces: [[stack(1.2, 2.8), 1.1], [fish, 0.5]] });
    // By itself, in open country: nothing grows there, for `[1236, 1040, 6]` stands in COAST in clearings.ts.
    ground.stand(1236, 1040, 0, [...put(pine, -1.2), ...put(lantern, 1.2)]);
    yield;
    // More of a landmark: metres from its middle, its front toward +z.
    ground.adorn(ground.sight('boat_houses'), [...put(lantern, -3, -19), ...put(lantern, 3, -19), ...put(fish, 0, -18.5)]);
  },
};
```

This was tried as it stands, and the check below found nothing wrong with it. It is an example and not in the game.

- **`stories`: the houses' doors**, by quarter and by what is drawn on the front (`shop`, `plain`, `store`, `boards`, `plasterWall`, `nagaya`, `gate`, `templeWall`, `templeGate`, ...; `Face` in `housesPlan.ts`). A front that is not named has nothing. `fronts` is for what stands in a row or closes off a yard, `side` for the open side of a corner house, `free` for what stands by itself, as every farm and tea house does. A quarter that is not named keeps what it has everywhere (`dressHousesStories.ts`: merchants, craftsmen, post, inns and springs have stories, the others none). One that is named has only what is said here, so begin with `townOf(...)` or name every front. A story is told to a `Front` (`dressHousesFront.ts`): it asks for room before a kind of bay (`f.find(1.5, 'lw')`) and stands or hangs things there; `lamps`, `sign`, `goodsOn`, `barrels`, `pines`, `wood`, `seat`, `roofed` are what more than one house has. Most houses should be calm.
- **`lay`: streets and roads.** `layRow` lays a street between houses, `laySideStreets` the first metres of those that lead off, `reach` puts something half across, `hang` a rope of lanterns or cloths, `layWayside` a road in the open (`dressStreetRows.ts`). The groups to stand there are in `dressStreetGroups.ts`, single makers in `dressStreetThings.ts`, `dressStreetSquares.ts` and `src/town/props.ts`. A place on a road is given in metres east (`x`), south (`z`) or along it (`s`): `ground.on(road, 's', 300)`.
- **`ground.stand(x, z, turn, things)`**: anywhere. It refuses ground that is a house's, a landmark's, a bridge's, a short cut's, too uneven, or where a load is fetched. It does not ask whether something else of the street stands there (`ground.clear` does), nor about trees.
- **`ground.adorn(site, things)`**: a landmark in more detail near the car needs nothing of its own: it is things like any other, stood in the landmark's own place. With `y` a thing is on the landmark's floor, without it on the ground. A landmark's shape itself is seen from 400 m and stays in `landmarks*.ts`; what is smaller than about 40 cm belongs here, since it is seen from 112 m. (A thing seen from further needs to be part of the landmark.) One `adorn` for what is near together: it is seen and let go as one.
- **Leaves and needles** are never a flat shape of their own: `Crown` in `src/valley/greens.ts` puts painted boughs round a dark heart ([look.md](look.md#what-is-green)).
- **A sign that is read from far off** is a landmark, not dressing: `src/valley/landmarksWards.ts` has the gates across the three long streets, the sign of each trade over the mouth of its street (`CRAFTS`), and the gaps in the rows round the moat. Where each stands is a line of `WARDS` or `STANDING` in `landmarksSites.ts`. A site takes the ground of a house, and one house less moves every house after it, and with them the deliveries' doors. So a sign over a street is narrower than the street (`street` then says how far out nothing of the dressing stands), and a gap in a row that is there already is named in `CLEARED`: the houses are laid as before, and those in the gap are taken away.
- **The streets of one trade each** are the two tables of `src/valley/districts/crafts.ts`, what stands in them is `craftsThings.ts`. The lanes east of the moat lie on the ground of two districts, and each lays its own part.
- **`ground.put(item)`**: something made by hand in the world's own metres (`DressItem` in `dressing.ts`). It answers for its own ground.
- **`src/valley/districts/clearings.ts`: where nothing grows**, near or far; each district has its own list in it. Trees are planted without knowing what a district stands. Beside most highways a row of them is 5 m from the edge and stakes and fences are 1.75 m from it, so what is not deeper than 1.5 m has room between. For anything else, name a circle.

- **Room for a slide** (`src/valley/slides.ts`): on the outside of the fourteen tight bends of the shrine touge, the maple hairpins and the cloud road the road has a firm shoulder of 4.2 m, the fence stands behind it, tall stakes along the fence show the way round, and no tree or rock stands within 17 m of the edge (10 m where the free ground ends, 56 m before and after the bend). `ground.shoulder(road, at, side)` says how wide the shoulder is at a place: whatever a district stands there is set that much further out. `ground.slides(road)` gives the bends. What it was worth is not in the best time a good driver gets, which stayed the same, but in the ordinary slide that goes wide.

**The rules** are those of `dressing.ts`: the middle of a road stays free. Between houses a thing may come as near to it as `innerOf(width)` says, in the open 1.2 m in from the edge of a road 10 m wide or more and not at all on a narrower one. What is meant to be in the way is stood with a last `true` (`reach` does so), breaks, is seen from 80 m off, and leaves 3.2 m beside it. Nothing of a district may stand more than 20 m outside its ground.

**On a city street, besides:** what reaches into it ends 1.2 m short of the middle (`aside`), so that whoever keeps to the middle is never stopped; one true block to a street, by a crossing. Nothing is hung within 40 m of a gate over the street and nothing stands at its posts (`layRow` sees to both). A tall cloth is never red with white, which means a short cut (`flag` sees to it). One or two dyes to a street or a ward. In the reach of a chasing camera no two cloths stand closer than 35 m.

**What it may cost:** the heaviest frame of a driven car, at dusk, which costs more than one that stands by day, is the great avenue's before the city gate: 376,000 triangles and 138 calls. A phone should have less than 420,000 and 190. (Of landmarks only the runs of a square's list that are in sight are drawn, and only those near enough are drawn into the shadows: `landmarksRuns.ts`. The plain versions of the tall sights, for whoever is far off, are one thing to draw, all of them: `landmarksFar.ts`.) A cell is one call, or two with its ink lines: a square of 40 m, for each street in it. So a street costs much the same in calls whether it is sparse or full, and one thing by itself in open country costs as much as a whole square.

## Checking it

```sh
PLAY_PORT=5311 npm run play -- "?valley&quality=low&district=harbour" size=844x390 run=scripts/runs/valley_district.js
```

Within about a minute it says, for the whole district:

1. where something solid stands too near a road's middle, hangs over the ground or is sunk in it by more than 25 cm, stands in a wall, in water, in a tree or in another thing, or outside the district;
2. whether anything would come too late at 60 m/s, with a third of the time a phone's frame has for building;
3. the heaviest frame on each road, with the district's things and without.

The last line is `not as it should be`. `&road=Quay` keeps to the roads with that in their name, `&every=40` looks at every 40 m of them, `&part=things` is the first part alone and takes a few seconds. `&shots` takes pictures from the car's camera instead, spread over the district; `&places=960,-950,0;700,-700,90` where you want them. Look at them: the counts do not say whether it is any good.

All seven districts say "nothing" there. A house's own story (`dressHousesFront.ts`) sets nothing down in the wall of the house next door or before its door any more, and in an alley at a house's side it keeps to its own half.

Then `npx tsc --noEmit`, and if a street of a delivery has changed, `scripts/runs/valley_jobs.js` with `&check`. The day's deliveries go to 58 doors all over the valley: `scripts/runs/valley_board.js` says whether each is still to be had.

## The play that leads across all of them

- **Deliveries** are rows of `src/valley/jobsList.ts`: who says what, from which door to which, what it pays, its marks, what it takes until the kettle or the bell, and how many have to be done before it is on the list (`after`). `doorAt()` in `src/valley/jobsPlace.ts` finds the real door nearest to the place; a house that stands alone has to be asked for (`alone`). Where no house is near, the ring lies at the edge of the road: that is how the ice cutters' hut is met before it is built. The marks are measured with `scripts/runs/valley_jobs.js`; after a street of a delivery has been dressed anew they are measured again.
- **What there is to find** is in `src/valley/found.ts`: the lookouts, the hiding places and the short cuts of `src/map/valley.ts`. Nothing has to be added there for a new one but its line in the plan. `scripts/runs/found.js` finds each of them once, and with `&reach` feels whether a car can come to it from a road: ask it after anything solid has been put up near one.
- **The way on the map** is `src/valley/wayTo.ts`. A metre of a short cut counts as three there, so it sends nobody over one unless the way round is very long: they are for whoever has found them.
- **The board** in the garage is looked at with `scripts/runs/board.js`.

## Something ahead at the end of a road

A straight at 140 km/h is as good as what stands at the end of it. These are landmarks (seen from 420 m, with a plain version for beyond that), in `src/valley/landmarksPost.ts` and `landmarksReached.ts`; their places are in `landmarksSites.ts`.

| Road | What it runs at |
|---|---|
| Red gate to the plank bridge | Maples that are red all year at the outside of the first bend and round the old pine's shrine (`districts/shoreTrees.ts`, `RED_GARDENS`) |
| Upper Post Street, both ways | A ward's watch tower on a roof, `roof_watch`; lanterns over the street come closer and closer together before it |
| The old main street | A third watch tower at the crossing with the highway |
| The river road | `river_mill`, whose water comes from a cistern on a tower, crosses the road on a trestle and leaves by a gutter under each wheel; `river_boats`, whose sails stand over the bank; a willow and a cherry in turn; `shore_lantern` where it meets the sea, and another in the west across the valley ring |
| The east highway | A pair of mile mounds, and `fish_watch` on its stilts |
| The headland road | A larger `shore_lantern` over the bend; a worn track between stone lanterns to Cape Lantern (`capeTrack` in `landmarksSmall.ts`), from where the roped rocks are seen whole |
| The white mountain road | `snow_gate` at m 1120, where the moor ends: a wider `mountainGate`; heaps of snow that grow from m 1340 to the `snow_cutting`; `rock_wall` along the right bank from m 4322 to 4436; `water_bridge` at m 4640, hot water led over the deep cut, that leaks on both sides |
| The south of the valley ring | `ring_cedar`, one old tree in the middle of the road with 6 m on either side; `wisteria`, 60 m of it over the road; the brow at x 40 to 200 with nothing grown before the valley; `lantern_row`; the harvest in the road from both sides at x 318 to 435 (`layHarvest`) |
| Needle Street | `needle_eye`, driven through; its thread goes over the street and is tied to the pine at Ink Lane |
| Ink Lane, the diagonal's west end | `ink_pine`, in the middle of the square where the two and Needle Street cross |
| The diagonal's east end | The shears, the ship on the stocks and the sea, through a gap in the row (`yard_view`); one can drive straight on to the ring |
| The side streets of Long Street | To the south, across the ring, one large tree in the line of each (`AT_THE_ENDS` in `districts/shoreTrees.ts`); to the north Rice and Comb Street end on the water and a tower of the castle |
| Fan Island | Each of its four corners without its outer houses (`sea_view`): the quay, the pine islands, the red gate in the sea, the white mountain; as many lanterns on the wall as corners since the bridge |

- **A tower on a house's roof takes no ground**: put its name in `ROUND_A_HOUSE`, or the houses move out of its way, and a delivery's door with them.
- **A tree in a place of its own**: x, z and size in `SHORE_TREES` (or `YARD_TREES` for the temples). Among houses nothing else grows.
- **All boats are one build**, `boat()` in `landmarksBoats.ts`: with her mast down on a slip, `plain` with a tall sail in the river, inside a boat house.
