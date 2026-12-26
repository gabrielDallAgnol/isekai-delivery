# On the home screen, without the net, and a save that is safe

Built on 26 December 2026. What it is for: a phone's browser takes a fifth of a small screen with its bars, forgets things when it runs out of room, and has no net in a tunnel. None of this may be in the way of anybody: where the browser or the place does not allow a thing, it is not there, and nothing is said.

## Checking it

`NODE_PATH=$(npm root -g) node scripts/runs/keep.mjs` builds the game as the public page has it, serves it from a sub-path and does all of the below; with `built` and a name (`saves`, `refused`, `code`, `offline`, `update`, `off`, `back`, `frame`) only that part, in one to two minutes on a busy machine. It ends with "All checks hold.", or says what does not. What a first visit fetches: `scripts/loading.mjs`.

## The settings

The small wheel at the top right of the garage. A row is one object in `ROWS` (`src/garage/settings.ts`), and nothing else needs to be told of it:

```ts
{ name: 'sound', title: 'Sound', says: () => 'Engine, tyres and the valley', turn: { is: () => sound.on, to: (on) => sound.set(on) } }
```

A row has one of: `turn` (a switch), `slide` (a slider), `press` (a word to press), `opens` (a page of its own: `savePaper.ts` is one), or none, if it only says something. `there` leaves it out where it is of no use. What has it in a file of its own can call `addRow(row, before)`. What is set is kept by whoever it belongs to, with `keepText`, below.

## The save

Everything a player has done is in the browser's own store under names that begin with `isekai-`. `src/safe.ts` looks after all of them alike:

| Where | What | When it is used |
|---|---|---|
| localStorage, each under its name | as it is now | always |
| localStorage, `isekai-earlier` | all of them together, as they were when the game was opened, and then never more than some three minutes behind | a name that is there and cannot be read |
| IndexedDB, `isekai-delivery` | all of them, a second behind | the first store is empty or broken as the game opens, or had no room; it goes before the earlier copy, since it is newer |
| localStorage, `isekai-aside` (and beside it in IndexedDB) | what was here before a save code took its place | "Before the last code" on the page for codes |

**When the store is full** (every page of one address shares its five megabytes), the earlier copy goes first and then what was set aside, which is still in the second store. What finds no room even so stands in the second store alone, and an empty text under its name in the first says so. Without that the next visit would believe what stood there before. A save code changes all or nothing.

A text is looked at before it is trusted: it must be whole, and a garage must have money and cars in it. If the garage had to be taken from a copy, one line says so. If both stores are refused, the game is played as ever, and the garage says that nothing is kept.

**To keep something new:** `keepText('isekai-<name>', JSON.stringify(...))` and `readKept('isekai-<name>')`. It then has its copies and is in the save code. What belongs to this phone and not to the player goes into `STAYS`. More than 24,000 letters under one name stay out of the code, which has to fit into a message.

The browser is asked to keep all this when it runs out of room (`navigator.storage.persist`) once, when the first pay goes into the tin: Firefox puts that to the player as a question, and before that there is nothing to lose.

**The save code** (`src/garage/saveCode.ts`, `savePaper.ts`): `ISEKAI1.<everything, packed>.<a sum over it>`, some 570 letters for a new garage. Spaces, broken lines and words round it do no harm. A letter that is wrong or a piece that is missing is told by the sum. What is in it is shown beside what is here before it replaces anything. Names it does not know are left out, and no `<` or `>` gets through. Of two pages that are open the other begins again by itself, or it would write the old garage over the new one.

## On the home screen

`public/manifest.json` and the lines at the top of `index.html`. On Android and on a computer the row "On the home screen" asks the browser to put it there; on an iPhone no page can, so the row opens the three steps. **What stands on an iPhone's home screen is a browser of its own and begins with an empty garage:** so the first of the three steps copies the save code.

The colour while it opens is the garage's dark, `#1a120e`, in the manifest, the page and its first words. An iPhone would open on white: for it a picture of its own screen's size is painted when the three steps are opened (`firstPictureForApple`). Nothing on the page lies under a phone's notch or its line at the foot: whatever is fixed to an edge adds `env(safe-area-inset-...)` to its distance, and new things at an edge must do the same.

**The icon** is the game's own car in the valley's evening, photographed by `node scripts/icons.mjs` after the car or the light has changed; its head says how to make all six files from a drawing instead. The two `maskable` ones have room round the car, because Android cuts them to a circle or a drop.

## Without the net

`scripts/worker/on.js` is put beside the page as `sw.js` by `npm run build:portable`; its head says how it goes. In short: when the road has been ready for five seconds, it fetches one file after another what the game needs (65 files, 7.4 MB as they lie on the disk, most of which the browser has just had anyway), and from then on the game opens and plays without the net. The page itself is always asked from the net first, for 3 seconds at most.

**Two versions cannot mix.** Every file a page asks for has what is in it as a part of its name, and the page names them all. So `land/valley.json` gets such a name in a build too (`vite.config.ts`). A page that is still open keeps its files until it is closed; the new version is only used when all of it has come and each file has the right sum. **A new file that the game fetches by itself must have such a name**, or be made by the build; if it is a picture in `art/ready` or a script it has one. `npm run build:portable` writes the list, and says how much it is.

**It is never in the way.** If the phone's store of files is broken, or does not answer within three seconds, the net has to do, and the store is asked no more until the worker is started anew. If less than 16 MB are free it is not begun, and if the room ends on the way all that has come is thrown away again: the save needs it more. The settings say so.

There is no worker in another site's frame, at the root of an address (a file server: it would rule all that is served there afterwards), or while developing.

**To switch it off for good,** if it ever goes wrong: in `scripts/portable.mjs` set `OFFLINE` to `'off'` and put the page up. `sw.js` is then `scripts/worker/off.js`. Every browser looks for a newer `sw.js` by itself whenever the game is opened, past all that is kept and whatever state the page is in, and this one throws away what was kept and gives itself up; the page does the same from its side. It must stay up for as long as somebody may come back who still has the old one, so do not delete `sw.js`: with the file gone a browser keeps the old worker. It was tried with the worst there can be, a page that is no page any more and nothing beside it but the switch: the first visit still opened the kept game, and at the second the worker and all it had kept were gone. The save is not touched by any of it.

**If a release from before all this is put up again** (commit ef5de38 or older, which have no worker and no list), the worker knows it for the game by its title, opens it, and gives itself up. So the page must keep the title `Isekai Delivery` and its list; the build stops if it has not.

## The first visit

`NODE_PATH=$(npm root -g) node scripts/loading.mjs <built folder> 10 60 list` says what is fetched, when and how large, on a line of 10 Mbit/s with 60 ms to the host. The shop's eight pictures (2.8 MB, half of all) used to be asked for before the road's code and filled the line. They now come after it, or at once when the computer, the car or the garage is opened. With them went what only the town of before needs: its people's sheet and faces, and the reader for models (`GLTFLoader`).

| 4 Mbit/s, 100 ms, one run each on a very busy machine: through on the line after | Before | Now |
|---|---|---|
| the garage's room (its last picture) | 5.2 s | 5.7 s |
| the road's code and pictures | 12.9 s | 6.9 s |
| the shop's pictures | 13.8 s | 13.5 s |

All in all it is 5.8 MB before and after. The seconds until the garage and the road are ready are the processor's on a machine with no graphics chip, and say nothing here.

## What was seen, and what was not

Seen with Chromium at the sizes of phones, with a notch put on by the browser's own tools: all of the run's parts. **Not seen:** a real iPhone or Android phone. That an iPhone takes the painted first picture, and how it looks as it opens from the home screen, is written from what is known of Safari and wants a look on the owner's.
