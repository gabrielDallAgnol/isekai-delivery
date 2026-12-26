# The people

24 December 2026. The owner said: "I want you to think about the fact that there are some NPCs in there. Like people really live in the cities, doing stuff, making the sidewalks different from the road." This is what a person is in this game, the eight sheets the owner has to draw for them, and what is left for whoever builds the town's watch. Where the people walk, what they do and how they keep out of the car's way is in [town.md](town.md#walkways-and-people).

**These are the people of the old town (`?world=town`), and there are none in the valley.** How they are to be built properly is in [people-plan.md](people-plan.md): do not draw more sheets from this page.

## What a person is

A drawn figure on a card that stands on its feet and turns to face the eye, as the cut-out house does in the house look test and as the leaves of the trees do. There is no 3D body to use: the one there is belongs to another project, is dressed for the wrong country, and its animation files cannot go in a public repository. And the owner's art is flat and clean, which a card keeps and a body would not.

- A kind of person is one small sheet of twelve drawings: six poses from the front, and the same six from behind.
- The card shows the front when the person is coming toward the eye and the back when going away. All the drawings look a little to the left, so a person going to the eye's right is shown the other way round, as in a mirror.
- A walk is two of the drawings shown turn about, with a small rise and fall between them.
- All the people in the town are one thing to draw, and one more for their shadows (`src/town/figures.ts`). A card is lit as if it faced the sun, so the drawing keeps its own light, and it is in the sun or in the shade all together. In the evening the people throw long shadows of their own outlines.

## The stand-ins

**The owner has drawn all eight sheets since (24 December 2026, `public/art/people/`), and the town wears them.** What follows is from before. Until then every person in the town was drawn in code (`src/town/peopleStandIns.ts`): a jointed paper doll in flat colours with an ink line, wearing the town's own dyes. They were made as well as a stand-in can honestly be made, so that the town can be judged with people in it, and so that each prompt below can be checked against something. They are not the game's people and are not meant to stay. They have no faces to speak of, their hands are discs, and from behind a headcloth is a plain oval.

`http://127.0.0.1:5174/?people` shows every kind as the town will show it, drawn or stand-in, and says which is which (`&who=porter` shows one kind large; `&standins` shows the stand-ins whatever is in the folder). `npm run play -- "?people" size=1900x1100 shot=sheet` saves the same as a picture.

## The eight kinds

| Sheet | Who | Fourth pose (their own work) | Where the town uses them |
|---|---|---|---|
| `farmer` | A man in a straw hat, a short kimono and leggings | Talking | Lives in the town; goes to the shops, the well, the notice board |
| `townswoman` | A woman in a long kimono and an apron | Talking | The same; some lead a child by the hand |
| `porter` | A man with a load on a pole | Resting, the load set down | Comes in at one end of a road, calls at a shop, goes out at another |
| `merchant` | A shopkeeper in a coat and a shop apron | Bowing | Keeps his own shop front, and goes on short errands |
| `sweeper` | An old woman with a broom | Sweeping | Keeps her own doorstep |
| `child` | A child of about seven | Waving | Runs errands alone, or goes by a woman's hand |
| `traveller` | A man in a wide hat and a cape, with a staff and a bundle | Sitting | Passes through; may sit at the tea house's bench |
| `elder` | An old man with a stick | Sitting | Lives in the town; sits at the tea house's bench |

## Drawing a sheet

**Where it goes.** `public/art/people/<name>.png` (or `.jpg`, `.webp`), the name being the one in the table: `public/art/people/farmer.png`. The folder is not there yet: make it with the first sheet. The town looks there when it starts and uses what it finds; a kind with no file keeps its stand-in. Nothing else has to be changed.

**How the code cuts it.** It needs no numbers beside the picture.

1. The white paper is found from the picture's edge inward, as for the house's cut-out, and cleared. This is why every figure needs a closed ink line and no pure white on it.
2. The two rows are the two tallest bands with something drawn in them.
3. In each row the six figures are found by the white between them. If six are not found (two figures touch, or something stands apart from its figure), the row is cut into six equal parts, which is what the prompt asks the sheet to be.
4. Each figure is trimmed to what is drawn, stood with its lowest point on the ground, and centred.
5. The whole sheet is brought to one size: the first figure (standing, from the front) becomes as tall as that kind is in the world (the farmer 1.74 m with his hat, the child 1.12 m). So a child is drawn as large on its sheet as anyone else.

**Draw the farmer first.** Look at him in `?people` beside the stand-ins. Then draw the others in the same chat, with the farmer's sheet attached as well, so that they are one hand and one size.

**The order of the poses is fixed**, left to right, the same in both rows: standing, walking with the left foot forward, walking with the right foot forward, their own work, leaping out of the way, shaking a fist.

## The prompts

Each is whole and can be pasted as it stands. Attach the walls sheet (`public/art/house/walls.jpg`) as Image 1. From the second sheet on, attach the finished farmer sheet as Image 2 and add this line under the one about Image 1: `Image 2 (attached) is a finished sheet of another person in the same game. Draw this person in exactly the same style, the same proportions and the same size on the sheet.`

### 1. The farmer

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same man, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same man at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
A farmer of a mountain post town in feudal Japan, a man of about forty. He wears a wide conical straw hat, a short indigo-blue cotton kimono to the thigh tied with a narrow cream sash, close-fitting grey-blue leggings, and straw sandals. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows him from the FRONT, turned a little so that he faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: he is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, relaxed, arms at his sides.
2. Walking: his left foot forward and his right arm forward.
3. Walking: his right foot forward and his left arm forward.
4. Talking: standing, one hand raised a little in front of him, palm up.
5. Leaping out of the way in alarm: both feet off the ground, knees bent, both arms flung up and out, mouth open, his hat coming off his head but still touching it.
6. Standing with his feet apart, one fist raised high and shaken, the other hand on his hip, cross.

IT MUST HAVE
- The same man in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, from the top of the hat to the soles of the feet, with nothing cut off.
- The feet of all six figures of a row on one level line, as if on one floor (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that no pale cloth or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the man: pale cloth is cream or ivory.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- Weapons or tools.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of his own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it, one line in the same chat. The two most likely:

```text
Keep everything exactly the same, but move the figures apart so that clear white paper lies between each one and the next, and between the two rows.
```

```text
Keep everything exactly the same, but make all twelve drawings the same man at the same size, and set the feet of each row on one level line.
```

### 2. The townswoman

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same woman, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same woman at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
A woman of a mountain post town in feudal Japan, about thirty. Her black hair is put up in a bun with one plain wooden pin. She wears a long madder-red cotton kimono to the ankle with a wide moss-green sash, a cream apron tied over it from the waist to the shin, cream split-toed socks and straw sandals. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows her from the FRONT, turned a little so that she faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: she is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, relaxed, hands together in front of her.
2. Walking: her left foot forward, with the short steps a long kimono allows.
3. Walking: her right foot forward.
4. Talking: standing, one hand raised to her cheek.
5. Leaping out of the way in alarm: both feet off the ground, both arms flung up and out, sleeves flying, mouth open.
6. Standing with her feet apart, one fist raised high and shaken, the other hand on her hip, cross.

IT MUST HAVE
- The same woman in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, from the top of the hair to the soles of the feet, with nothing cut off.
- The feet of all six figures of a row on one level line, as if on one floor (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that no pale cloth or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the woman: the apron and the socks are cream.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- Anything in her hands: no basket, fan, umbrella or tool.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of her own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but move the figures apart so that clear white paper lies between each one and the next, sleeves included.`

### 3. The porter

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same man, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same man at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
A porter of a mountain post town in feudal Japan, a strong young man. A cream cloth band is tied round his forehead. He wears a short persimmon-orange cotton coat to the thigh tied with a narrow indigo sash, bare legs, and straw sandals. He carries a wooden pole across one shoulder, pointing the way he is going, with a bale wrapped in straw matting hanging on two ropes from each end of it: one bale before him and one behind. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows him from the FRONT, turned a little so that he faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: he is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still with the pole on his shoulder, one hand on it, the two bales hanging.
2. Walking with the pole on his shoulder: his left foot forward.
3. Walking with the pole on his shoulder: his right foot forward.
4. Resting: the two bales set down on the ground close against his feet, the pole stood upright in one hand like a staff, his other hand wiping his brow.
5. Leaping out of the way in alarm: both feet off the ground, both arms flung up and out, mouth open, the pole and its two bales thrown up just above his head.
6. Standing with his feet apart, one fist raised high and shaken, cross; the pole upright in his other hand, the two bales on the ground close against his feet.

IT MUST HAVE
- The same man in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, with its pole and both bales, from the top of the head to the soles of the feet, with nothing cut off.
- The pole short: no longer than the man is tall, so that the bales hang close to him.
- The feet of all six figures of a row on one level line, as if on one floor (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure and what it carries: no figure, pole or bale touches or overlaps the next figure.
- A closed dark ink line round every figure, so that no pale cloth, straw or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the man: the headband is cream.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- Buckets of water, baskets of fish or anything spilling: the two bales are closed and plain.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of his own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but shorten the pole and bring the two bales close to the man in every drawing, so that clear white paper lies between each figure and the next.`

### 4. The merchant

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same man, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same man at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
A shopkeeper of a mountain post town in feudal Japan, a man of about fifty, a little stout. The top of his head is shaved and his black hair is tied in a small topknot. He wears a long moss-green cotton kimono to the ankle, a dark brown short coat over it, open at the front, a plain indigo shop apron tied at his waist and hanging to the knee, cream split-toed socks and sandals. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows him from the FRONT, turned a little so that he faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: he is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, hands tucked into his sleeves.
2. Walking: his left foot forward, with the short steps a long kimono allows.
3. Walking: his right foot forward.
4. Bowing politely from the waist, hands together in front of him.
5. Leaping out of the way in alarm: both feet off the ground, both arms flung up and out, sleeves flying, mouth open.
6. Standing with his feet apart, one fist raised high and shaken, the other hand on his hip, cross.

IT MUST HAVE
- The same man in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, from the top of the topknot to the soles of the feet, with nothing cut off.
- The feet of all six figures of a row on one level line, as if on one floor (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that no pale cloth or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the man: the socks are cream.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- Anything in his hands: no abacus, ledger, fan, coins or goods.
- A sword, or anything else at his belt.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of his own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but take everything out of his hands and off his belt, and leave the apron plain, with nothing written or drawn on it.`

### 5. The sweeper

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same woman, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same woman at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
An old woman of a mountain post town in feudal Japan, small and brisk. A cream cotton cloth is tied over her hair and knotted under her chin. She wears a long grey-blue cotton kimono to the ankle with a persimmon-orange sash, a cream apron tied over it, cream split-toed socks and straw sandals. She has a broom: a bundle of twigs bound to a bamboo handle as long as she is tall. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows her from the FRONT, turned a little so that she faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: she is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, the broom held upright at her side, its twigs on the ground.
2. Walking, carrying the broom upright at her side: her left foot forward.
3. Walking, carrying the broom upright at her side: her right foot forward.
4. Sweeping: bent a little forward, both hands on the handle, the twigs on the ground just in front of her feet.
5. Leaping out of the way in alarm: both feet off the ground, both arms flung up and out, mouth open, the broom in one hand held up above her.
6. Standing with her feet apart, shaking the broom above her head with one hand, the other hand on her hip, cross.

IT MUST HAVE
- The same woman in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, with the whole broom, from the top of whichever is higher to the soles of the feet, with nothing cut off.
- The broom kept close to her in every drawing, never reaching out sideways.
- The feet of all six figures of a row on one level line, as if on one floor (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure and her broom: nothing touches or overlaps the next figure.
- A closed dark ink line round every figure, so that no pale cloth or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, swept leaves, dust, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the woman: the headcloth, the apron and the socks are cream.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- A bucket, a dustpan or anything else but the broom.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of her own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but hold the broom close to her in every drawing, so that clear white paper lies between each figure and the next.`

### 6. The child

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same child, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same child at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
A child of a mountain post town in feudal Japan, about seven years old, with a child's large head and short legs. Black hair cut straight in a bob with a fringe. A short persimmon-orange cotton kimono to the knee tied with a narrow madder-red sash, bare legs, and straw sandals. Plain cloth, no patterns. Draw the child as large on the sheet as a grown person would be drawn: the game makes it small.

THE TWELVE DRAWINGS
The TOP ROW shows the child from the FRONT, turned a little so that it faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: the child is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, arms at its sides.
2. Running: the left foot forward and the right arm forward.
3. Running: the right foot forward and the left arm forward.
4. Waving: standing on tiptoe, both arms stretched up above its head, happy.
5. Leaping out of the way in alarm: both feet off the ground, knees bent, both arms flung up and out, mouth open.
6. Standing with its feet apart, one small fist raised high and shaken, cross.

IT MUST HAVE
- The same child in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, from the top of the hair to the soles of the feet, with nothing cut off.
- The feet of all six figures of a row on one level line, as if on one floor (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure: no figure touches or overlaps another.
- A closed dark ink line round every figure, so that no pale cloth or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the child.
- Motion lines, dust, sweat drops, tears, speech bubbles, stars or any other marks round a figure.
- A toy, a kite, a ball, sweets or anything else in its hands.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of the child's own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but make it a child of seven in every drawing, with a large head and short legs, and not a small grown person.`

### 7. The traveller

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same man, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same man at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
A traveller on a highway in feudal Japan, a man of about thirty, on foot. A wide, low, round straw hat. A grey-blue travelling cape over his shoulders to the waist, an earth-brown cotton kimono tucked up to the knee, indigo leggings with cream cloth gaiters from knee to ankle, and straw sandals. A moss-green cloth bundle is tied across his back. He carries a plain wooden walking staff as tall as his shoulder. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows him from the FRONT, turned a little so that he faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: he is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, the staff upright in one hand, its foot on the ground beside him.
2. Walking with the staff: his left foot forward.
3. Walking with the staff: his right foot forward.
4. Sitting, as if on a low bench that is NOT drawn: his thighs level, his knees bent square, both feet flat on the ground, the staff upright in one hand.
5. Leaping out of the way in alarm: both feet off the ground, knees bent, both arms flung up and out, mouth open, the staff in one hand, his hat coming off his head but still touching it.
6. Standing with his feet apart, one fist raised high and shaken, cross, the staff upright in his other hand.

IT MUST HAVE
- The same man in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, with the whole staff, from the top of the hat to the soles of the feet, with nothing cut off.
- The staff kept close to him and nearly upright in every drawing but the leap.
- The feet of all six figures of a row on one level line, as if on one floor, the sitting figure's feet too (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure and his staff: nothing touches or overlaps the next figure.
- A closed dark ink line round every figure, so that no pale cloth, straw or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A bench, a stool, a rock or anything else under the sitting figure: he sits on nothing.
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the man: the gaiters are cream.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- A sword, a pipe, a lantern or a box on his back: only the staff and the cloth bundle.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of his own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but take away whatever the sitting figure is sitting on, and leave him sitting on nothing with both feet flat on the same level line as the others' feet.`

### 8. The elder

```text
Draw a POSE SHEET of ONE person for an anime-style game: twelve small full-length drawings of the same man, in two rows of six. The game will cut the sheet into its twelve figures and show them one at a time, so the same man at the same size, and clear white paper round every figure, matter more than a beautiful composition. Landscape, 16:9.

Image 1 (attached) shows the walls of a house in the same game. Copy its style exactly: clean dark ink outlines, flat colour areas with one soft shadow tone, warm natural colours, low saturation. No realism, no photographic texture.

THE PERSON
An old man of a mountain post town in feudal Japan, small and a little stooped. He is bald, with a little grey hair above his ears and a short white beard on his chin. He wears a long grey-brown cotton kimono to the ankle, a dark brown padded sleeveless waistcoat over it, a narrow dark sash, cream split-toed socks and sandals. He has a short plain wooden walking stick. Plain cloth, no patterns.

THE TWELVE DRAWINGS
The TOP ROW shows him from the FRONT, turned a little so that he faces toward the LEFT edge of the picture (a three-quarter view). The BOTTOM ROW shows exactly the same six poses from BEHIND: he is seen from the back, going away from the viewer and a little toward the LEFT edge.
In both rows, from left to right:
1. Standing still, leaning a little on his stick.
2. Walking slowly with the stick: his left foot forward.
3. Walking slowly with the stick: his right foot forward.
4. Sitting, as if on a low bench that is NOT drawn: his thighs level, his knees bent square, both feet flat on the ground, both hands on the top of his stick.
5. Leaping out of the way in alarm, far more nimbly than he looks: both feet off the ground, both arms flung up and out, mouth open, the stick in one hand.
6. Standing with his feet apart, shaking his stick in the air above his head with one hand, cross.

IT MUST HAVE
- The same man in all twelve drawings: the same clothes, colours, build and height.
- Every figure whole, with the whole stick, from the top of whichever is higher to the soles of the feet, with nothing cut off.
- The feet of all six figures of a row on one level line, as if on one floor, the sitting figure's feet too (the leaping figure a little above it).
- The standing figure the same height in both rows, about three quarters of the height of its row.
- Clear white paper all round every figure and his stick: nothing touches or overlaps the next figure.
- A closed dark ink line round every figure, so that no pale cloth, beard or skin is open to the white paper.
- Soft, even light from the upper left.

IT MUST NOT HAVE
- A bench, a stool, a rock or anything else under the sitting figure: he sits on nothing.
- A ground, a floor line, a shadow on the ground, grass, or a background of any kind.
- Any other person, animal or object beside the figures.
- Pure white anywhere on the man: the beard is pale grey and the socks are cream.
- Motion lines, dust, sweat drops, speech bubbles, stars or any other marks round a figure.
- A pipe, a fan, prayer beads or anything else but the stick.
- Numbers, labels, captions, writing, symbols, crests, borders, frames or divider lines.
- A view from above or below: every figure is seen from the height of his own chest.

LAYOUT
One image, 16:9. Two rows of six figures, evenly spaced, each figure of the bottom row straight under the same pose in the top row, with a wide band of empty white between the rows and wide empty white margins all round.
Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but take away whatever the sitting figure is sitting on, and leave him sitting on nothing with both feet flat on the same level line as the others' feet.`

### Why the prompts say what they say

- **Two rows of six, and nothing else.** The code finds the figures by the white between them and falls back on six equal parts. A seventh thing on the sheet, or two figures that touch, is what it cannot cut.
- **Turned a little to the left, not square on.** Seen square on, a stride does not show: the legs only shorten. Turned a little, one drawing serves for going left and, turned about, for going right.
- **From behind as well.** A card that showed a face to someone walking after it would be seen to be a card.
- **Their own work is the fourth pose**, and the town gives each kind only what its sheet can show: only the traveller and the elder ever sit, only the sweeper sweeps.
- **Sitting on nothing.** The bench is the town's own, in three dimensions; a drawn one would stand in front of it.
- **Cream, never white**, and a closed ink line, for the reason the house's cut-out has: white is the paper, and the paper is cut away.
- **No ground and no shadow.** The figure throws its own shadow in the game, of its own outline, and a drawn one would lie the wrong way in the evening.
- **Nothing in the hands but what is named.** Whatever is held is in all twelve drawings, or it comes and goes as the person walks.
- **No motion lines or sweat drops.** They would be cut out with the figure and stand in the air beside it.
- **Light from the upper left** because that is where the game's sun stands by day, as for every other drawing.

## The watch's two sheets

25 December 2026. The owner drew the watchman and the rider on 24 December from the two prompts below, which until now were only in the conversation they were given in. Both sheets are in `public/art/people/` and are what the town's watch wears (`src/town/watchKinds.ts`, `src/town/watch.ts`). They are kept here so that either can be drawn again, or another rider drawn to match.

### 9. The watchman

The farmer's prompt (number 1 above), with Image 2 (the farmer's sheet) attached and its line added, and these three things changed. Saved as `public/art/people/watchman.png`.

- **THE PERSON:** `A town watchman of about thirty-five, 1.7 m with his hat. A flat black lacquered hat, a dark indigo jacket with a plain white band on each sleeve, grey leggings. He carries a long plain wooden pole with a forked end, for holding people back. No sword drawn, no crest.`
- **Pose 4:** `Blocking the way: feet wide, the pole held level across his body in both hands.`
- **Poses 2 and 3:** "Walking" becomes "Running hard".

### 10. The rider

Three rows of four, not two rows of six: a horse is long, and is mostly seen going past. Saved as `public/art/people/rider.png`.

```text
Draw ONE character sheet of ONE mounted rider and his horse, for a game. Each figure will be cut out and stood in a 3D town as a flat card that faces the camera, so clean separate figures matter more than a beautiful composition.

Image 1 (attached) is ONLY a style reference. Copy its style: hand-painted anime look, clean dark ink outlines, flat colour areas with one or two soft shadow tones, warm natural colours, low saturation. Do NOT draw the house.
Image 2 (attached) is a person from the same game: copy its drawing style, its line and its proportions for the rider.

THE RIDER AND HORSE
An officer of the watch of a feudal Japanese post town, on horseback. A sturdy man of about forty in a flat black lacquered hat, a dark indigo jacket with a plain white band on each sleeve, wide grey trousers. In one hand he holds a long plain wooden pole with a forked end. The horse is a small, stocky Japanese horse, dark bay with a black mane and tail, with a simple saddle and red-brown tack. Horse and rider together are about 2.4 m tall and the horse is about 2.2 m long.

THE SHEET: TWELVE FIGURES IN THREE ROWS OF FOUR
Each figure is the rider ON the horse. Left to right in every row:
1. Standing still.
2. Galloping, legs gathered under the horse.
3. Galloping, legs stretched out.
4. Rearing up on its hind legs, the rider holding on.
TOP ROW: seen exactly from the FRONT, coming straight at the viewer.
MIDDLE ROW: seen exactly from BEHIND, going straight away.
BOTTOM ROW: seen exactly from the SIDE, facing RIGHT.

IT MUST HAVE
- The same rider and the same horse in all twelve: same size, same colours, same tack.
- All twelve at the same scale, the hooves of each row on one straight level line (except where a pose lifts them).
- Clear empty white between every figure and between the rows. No figure touches or overlaps another.
- Each figure complete, from the top of the hat to the hooves and the tip of the tail and pole. Nothing cut off.

IT MUST NOT HAVE
- A three-quarter view. Front, back and side are exact.
- Any ground, dust, shadow on the ground, scenery or background.
- Text, labels, numbers, arrows, borders, grid lines or pose names.
- A drawn sword, a bow, armour, a banner, or any crest, writing or symbol.
- Pure white on the figure.

LAYOUT
One square image, 2048 x 2048. Four figures evenly spaced across each row, three rows evenly spaced, wide empty white margins all round.

RULES
- Soft, even light from the front. No cast shadows.
- Plain pure white background (#FFFFFF).

Return one finished image.
```

To correct it: `Keep everything exactly the same, but make the horse and rider the same size in all twelve figures and move them apart so that none touches another.`

## For whoever builds the watch

The guards on foot and the riders are to be drawn the same way. What is left for them, all on the lab's handle as `g.people` in a run file and returned by `makePeople` in `src/labs/townLab.ts`:

**A figure that is not a townsperson.** Give `makePeople` the new kinds, each with its name, its height in metres and a work pose: `extra: [{ name: 'guard', tall: 1.75, work: 'talk' }, { name: 'rider', tall: 2.5, work: 'talk' }]`. A sheet called `guard.png` in `public/art/people` is then used if it is there; until it is, a kind with no look of its own in `LOOKS` (peopleStandIns.ts) is drawn as the farmer, so give it a look there or draw its sheet. Then:

```ts
const guard = people.figures.add('guard');   // not shown until it is told to be
guard.shown = true;
// each frame, before people.update():
guard.x = x; guard.z = z;                    // its feet
guard.y = land.height(x, z) + walks.rise(x, z);
guard.heading = heading;                     // as the car's: 0 toward -z, growing to the left
guard.pose = 'walk';                         // 'stand' | 'walk' | 'work' | 'leap' | 'fist'
guard.pace = 3;                              // steps a second, for a walk
```

`size` makes a card larger or smaller than its kind. (A cell of the picture holds a figure 1.4 m wide and 2 m tall at most, and a drawing that is larger is made to fit it: a horse and its rider will want a `size` above 1 to come out as tall as they are.) `lift` raises it off the ground, `rock` rocks it about its feet, and `people.figures.remove(guard)` takes it away. The townspeople do not see these figures and do not get out of their way.

**Trouble.** `people.trouble(x, z, bad)`: there is trouble at this place, this bad. About 0.2 for a pot knocked over, 0.5 for a cart or a fence, 1 for a shop front. Those within about ten metres and twenty more for each whole point hurry to the nearest door and are not drawn. It adds up into the town's unrest (`people.unrest`), which fades to a third in 22 seconds. Each person has their own nerve: the most timid go in when the unrest passes 1.2, most of the town by 2, and everyone by 2.8. Nobody comes out, or into the town, until it has fallen under about 0.45 and nothing has happened near them for twelve seconds. `src/town/trouble.ts`, which the builder of the things that break is writing, should call this once for each thing that happens. `people.out` and `people.count` say how many are out of doors and how many there are.

**Road, walkway or neither.** `people.where(x, z)` gives `'road'`, `'walk'` or `'none'`. The square's open ground and the road down from the pass are road. `plan.walks.kind(x, z)` is the same for the town's own streets alone, and `plan.walks.rise(x, z)` is how high the ground stands above the land there (0.12 m on a walkway).

**Nobody is hurt.** Whatever the watch does, the rule in people.ts stays: at the end of every frame no townsperson is where the car is. The watch's own figures are not covered by it and need their own.
