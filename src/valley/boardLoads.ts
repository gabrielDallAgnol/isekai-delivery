import type { Season } from '../look/season';
import type { Paid } from '../garage/delivery';
import type { Within } from './jobsList';

/**
 * WHAT THE DAY'S BOARD CARRIES (board.ts): each load with its words, and the ways it goes. This file is all writing. How
 * long a way is, what its marks are and what it pays is measured and stands in boardLegs.ts: whoever puts in a load or a
 * way here runs scripts/runs/valley_board.js with &measure after it, and until then it is not dealt.
 *
 * The sort says how it is judged:
 *   whole    by how much of it arrives in one piece
 *   level    the same, but it is water: bends and stops spill it
 *   clock    against the clock
 *   slides   by clean slides
 *   doors    two doors, one after the other, judged by the clock or by how whole it is (`by`)
 *   wreck    by what is brought down in one part of the valley before the bell; `storm` has a larger part and more time
 *
 * A way is `from>to`, or `from>over>to` with a place it has to stop at (`doors`) or to go past (`past`).
 *
 * No line may say when it is, or who won what: the same words are read on any day of the year. Rare ones (`rare`) are
 * worth more, and some bring a season along for as long as they are on the roof.
 */
export type Sort = 'whole' | 'level' | 'clock' | 'slides' | 'doors' | 'wreck';
export type Look = 'crate' | 'box' | 'cloth' | 'sacks' | 'jars' | 'barrel' | 'tub' | 'vat' | 'basket' | 'drum' | 'bell' | 'rope' | 'stones' | 'chest' | 'branch' | 'snow' | 'cake' | 'lamp' | 'letter' | 'ice' | 'pot' | 'leaves' | 'kite';
/** (Whether each place in it is one there is, scripts/runs/valley_board.js asks: as a type it is more than the compiler can hold.) */
export type WayName = string;

export interface BoardLoad {
  sort: Sort;
  /** How one with two doors is judged. */
  by?: 'whole' | 'clock';
  tag: string;
  title: string;
  load: string;
  /** In a word or two, for the note at home. */
  brief: string;
  says: string;
  /** The marks' names, the best first, and the last for none. */
  words: [string, string, string, string];
  notes: [string, string];
  /** For one that came in time and in pieces: `{}` is how much of it. */
  hurt?: string;
  /** What a careful one has so and so many percent of; and what is said when nothing is left of it, and when too little is. */
  unit?: string;
  gone?: string;
  poor?: string;
  look?: Look;
  tender?: Paid['tender'];
  dusk?: true;
  season?: Season;
  rare?: true;
  /** The place in the middle has to be gone past, and is no door. In a few words, for the line. */
  past?: { called: string; goal: string; x: number; z: number };
  /** Of two doors: what is said at the first, when half of it has been left there. */
  half?: string;
  /** Where trouble counts, how long there is, and what being out of it is called. */
  counts?: Within & { out: string; there: string };
  bell?: number;
  ways: WayName[];
}

const THE_GATES = { called: 'Under the thousand gates', goal: 'the gates', x: -1443, z: 846 };
const THE_HEADLAND = { called: 'Round the headland', goal: 'the headland', x: 1381, z: 928 };

export const LOADS = {
  // ---- Whole.
  plates: {
    sort: 'whole', tag: 'CAREFUL', title: 'Nine plates for ten guests', load: 'Nine painted plates', brief: 'nine plates', look: 'crate',
    says: 'One guest has to be told a story as it is. Please do not make it two.',
    words: ['All nine', 'Nine, if you turn that one', 'Enough for soup', 'A puzzle'],
    notes: ['Nine! We have told the tenth that it is his birthday, and to come tomorrow.', 'We eat off leaves tonight. We are calling it a custom.'],
    ways: ['potter>steaminn', 'potter>lacquer', 'kitchen>fanisland', 'potter>saltmaker'],
  },
  masks: {
    sort: 'whole', tag: 'STILL SOFT', title: 'A box of unfinished faces', load: 'Six masks, not dry yet', brief: 'six masks', look: 'box',
    says: 'Carved, painted and still soft. They will keep any face you give them on the way.',
    words: ['Quite calm', 'One raised eyebrow', 'Rather surprised', 'Screaming'],
    notes: ['Such peaceful faces. You must drive very quietly.', 'They look as if they had all seen something. I suppose they had.'],
    ways: ['lacquer>kitchen', 'lacquer>southinn', 'lacquer>fanisland'],
  },
  lutes: {
    sort: 'whole', tag: 'IN TUNE', title: 'Three lutes and no case', load: 'Three lutes', brief: 'three lutes', look: 'chest',
    says: 'They hum when the road is rough. The player would rather hear nothing at all.',
    words: ['In tune', 'Near enough', 'A new tune', 'Firewood'],
    notes: ['Not a string out. I had my excuse ready, and now I have to play.', 'I always wanted to write something for one string.'],
    ways: ['silk>oldlord', 'silk>bathhouse', 'fanisland>saddlers'],
  },
  tofu: {
    sort: 'whole', tag: 'TREMBLING', title: 'Tofu, seven blocks, no coat', load: 'Seven blocks of tofu', brief: 'the tofu', look: 'tub', tender: 1.2,
    says: 'It has never been down from the terraces before, and it is trembling a little.',
    words: ['Seven blocks', 'Seven, without corners', 'A soft heap', 'Soup'],
    notes: ['Fifty-six corners. I counted, because I was told not to trust you.', 'I have told everybody that it was always going to be soup.'],
    ways: ['dikefarm>shrinetea', 'dikefarm>sandals', 'terracefarm>southinn'],
  },
  quietbell: {
    sort: 'whole', tag: 'NOT A SOUND', title: 'A bell that must not ring', load: 'A small bronze bell', brief: 'a quiet bell', look: 'bell',
    says: 'It has not been blessed, and is not supposed to make a sound before that. It would love to.',
    words: ['Not a sound', 'One small hum', 'It has found its voice', 'The whole road heard'],
    notes: ['It rang for the first time when it was asked to. Nobody needs to know more.', 'It came here knowing how. We are saying that it is gifted.'],
    ways: ['anchors>bellkeeper', 'anchors>mossgate', 'anchors>cliffshrine'],
  },
  doll: {
    sort: 'whole', tag: 'DO NOT UPSET', title: 'The doll who has never been shaken', load: 'A doll in her travelling box', brief: 'the doll', look: 'chest',
    says: 'She is two hundred years old and used to a palanquin. Try to be one.',
    words: ['Serene', 'A little pale', 'Her hair is down', 'She is not speaking to you'],
    notes: ['She looks rested. I had a worse journey from the kitchen.', 'We have put her facing the wall. We think she asked for it.'],
    ways: ['saddlers>steaminn', 'oldlord>silk', 'saddlers>riverfarm'],
  },
  lampoil: {
    sort: 'whole', tag: 'AT DUSK', title: 'Something for the lamp to drink', load: 'Twelve jars of lamp oil', brief: 'lamp oil', look: 'jars', dusk: true,
    says: 'The lamp is hungry at dusk, and drinks one jar an hour. It cannot drink the road.',
    words: ['To the brim', 'A drop on the rope', 'Half a night of it', 'A very shiny roof'],
    notes: ['It will burn until morning. Look out to sea, and you will see nobody hitting anything.', 'It will burn until midnight. After that they will have to remember the rocks.'],
    ways: ['saltstore>headland', 'riverfarm>headland', 'saltstore>lanterns'],
  },
  sugarcastle: {
    sort: 'whole', tag: 'SUGAR', title: 'The other castle', load: 'A castle made of sugar', brief: 'a sugar castle', look: 'cake', tender: 1.2,
    says: 'Nine days of work and a drawbridge that goes up and down. There are no foundations.',
    words: ['Every tower', 'One tower down', 'Under siege', 'Sweet rubble'],
    notes: ['We all stood round it. Then somebody ate the gate, and it was war.', 'A ruin is also nice. We have told the children that it is history.'],
    ways: ['kitchen>falconer', 'kitchen>mossgate', 'kitchen>quaystore'],
  },
  charm: {
    sort: 'whole', tag: 'THE LONG WAY', title: 'The long way, for luck', load: 'A charm for the roof', brief: 'a lucky charm', look: 'letter', past: THE_GATES,
    says: 'It only works if it has been under all the gates on the hill. They can tell.',
    words: ['Very lucky', 'Lucky', 'It is trying', 'It has run out'],
    notes: ['I found a coin on my way to the door. It has begun.', 'It fell off the roof at once, onto a mushroom I had not seen. So, still lucky.'],
    ways: ['shrinetea>templetea', 'shrinetea>cliffshrine'],
  },
  sevenstones: {
    sort: 'whole', tag: 'STACKED', title: 'Seven stones, as they are', load: 'Seven flat stones, stacked', brief: 'seven stones', look: 'stones',
    says: 'Somebody built it on the moor in one afternoon. Somebody else has bought it, standing up.',
    words: ['All seven', 'Six and a step', 'A low wall', 'Gravel'],
    notes: ['It is standing in the garden. Nobody is allowed to sneeze.', 'It is a path now. We walk on it and think of you.'],
    ways: ['moor>mossgate', 'moor>oldlord'],
  },
  lastsnow: {
    sort: 'whole', tag: 'RARE', title: 'The last of the winter', load: 'A box of snow, shut', brief: 'the last snow', look: 'snow', season: 'winter', rare: true,
    says: 'It was put away in March and has not calmed down. Whatever it is driven through turns white, and slippery.',
    words: ['Every flake', 'A good heap', 'One snowball', 'A wet box'],
    notes: ['It is in the cellar now. So is everybody’s uncle, to look at it.', 'I have a wet floor and no snow. The road was very pretty, though.'],
    ways: ['snowcut>steaminn', 'snowcut>icehouse'],
  },

  // ---- Level.
  goldfish: {
    sort: 'level', tag: 'LEVEL', title: 'Forty goldfish, facing forward', load: 'A tub of goldfish', brief: 'forty goldfish', look: 'tub', unit: 'of the water',
    says: 'They can only ever remember the last bend. Do not let it be a bad one.',
    words: ['All facing forward', 'A little dizzy', 'Some have changed seats', 'A damp tub'],
    notes: ['They seem to have liked it. Nobody can ask them twice.', 'They are in a bucket, all forty, looking at the wall.'],
    gone: 'There is no water left. Forty faces are looking at you.', poor: 'That is a very shallow tub now.',
    ways: ['fishhall>bellkeeper', 'fishhall>bathhouse', 'riverfarm>silk'],
  },
  broth: {
    sort: 'level', tag: 'NO LID', title: 'Broth, eleven hours old', load: 'An open pot of broth', brief: 'the broth', look: 'pot', unit: 'of the broth',
    says: 'Nobody has slept over it, and it has no lid: the cook says that it needs to see where it is going.',
    words: ['To the brim', 'No second helpings', 'Small bowls today', 'A warm roof'],
    notes: ['Forty bowls. He asks how each of them was, so we are still here.', 'We have licked the pot. It must have been very good.'],
    gone: 'That was the last of the broth. It smells wonderful up there.', poor: 'More of it is on the roof than in the pot.',
    ways: ['southinn>barracks', 'eelgrill>archers', 'steaminn>terracefarm'],
  },
  springwater: {
    sort: 'level', tag: 'WARM', title: 'Hot water, the real kind', load: 'A tub from the spring', brief: 'spring water', look: 'tub', unit: 'of the spring',
    says: 'It is told to guests that the bath is fed by the springs. For once that ought to be true.',
    words: ['A deep bath', 'Up to the chin', 'Up to the knees', 'A foot bath'],
    notes: ['Now I can stop whispering when I say it.', 'One guest at a time, lying down, and quickly. They say it is very real.'],
    gone: 'There is nothing in the tub but steam.', poor: 'That is about enough for one foot.',
    ways: ['steamfield>bathhouse', 'steamfield>barracks', 'bonesetter>southinn'],
  },
  indigo: {
    sort: 'level', tag: 'IT STAINS', title: 'Blue, and nothing but blue', load: 'An open vat of indigo', brief: 'the blue', look: 'vat', unit: 'of the blue',
    says: 'There are ten years of work in this vat, and it stains. Think of your paint.',
    words: ['Not a drop', 'One blue spot', 'A blue stripe', 'A blue car'],
    notes: ['All of it, and the car is still red. I had a bet on that.', 'It suits the road. We may leave it as it is.'],
    gone: 'The vat is empty. The road has never looked better.', poor: 'More of the road is blue than of the cloth will be.',
    ways: ['dyer>clothhall', 'dyer>silk', 'dyer>netloft'],
  },
  lily: {
    sort: 'level', tag: 'OPEN', title: 'A lily that is easily startled', load: 'A water lily, open', brief: 'the lily', look: 'tub', unit: 'of its pond',
    says: 'It opened this morning, and shuts if anything surprises it. You are about to be news to it.',
    words: ['Wide open', 'It has seen things', 'Half shut', 'A green fist'],
    notes: ['Open! We have been sitting round it since, not saying anything.', 'It is shut. We are sitting round it all the same.'],
    gone: 'It has no pond left, and it has shut the door.', poor: 'It has shut, and it is not saying why.',
    ways: ['riverfarm>mossgate', 'terracefarm>oldlord', 'dikefarm>kitchen'],
  },
  rightsea: {
    sort: 'level', tag: 'THE RIGHT SEA', title: 'Only from that side', load: 'An open barrel of sea', brief: 'the right sea', look: 'barrel', unit: 'of the sea',
    says: 'It has to be water from this side of the headland. He can taste which.',
    words: ['All of it, and a shrimp', 'High tide', 'Low tide', 'A wet rope'],
    notes: ['That is the one. The shrimp has been taken back.', 'It tastes right. There is only so little of it.'],
    gone: 'The sea has gone home by itself.', poor: 'The tide has gone out in there.',
    ways: ['headland>saltmaker', 'headland>boatbuilder', 'netloft>kitchen'],
  },
  goodsentence: {
    sort: 'level', tag: 'INK', title: 'Ink for one good sentence', load: 'An open bowl of ink', brief: 'the ink', look: 'pot', unit: 'of the ink',
    says: 'Somebody has thought of it at last. The ink has to be there before it is forgotten.',
    words: ['A whole letter', 'A whole page', 'One good line', 'A blot'],
    notes: ['It was a very good sentence. I wrote it down, and then a second one came.', 'There was enough for “Dear”.'],
    gone: 'There is not a word left in that bowl.', poor: 'It will have to be a short letter.',
    ways: ['ink>oldlord', 'ink>saddlers', 'ink>gonbei'],
  },
  newsake: {
    sort: 'level', tag: 'STILL SINGING', title: 'New sake, much too young', load: 'An open barrel of new sake', brief: 'new sake', look: 'barrel', unit: 'of the sake',
    says: 'It is still singing to itself. Put a lid on it, and it takes the lid along.',
    words: ['Full, and singing', 'Nearly full', 'A polite amount', 'The road is very happy'],
    notes: ['It is still singing. So is my brother-in-law.', 'There was enough for one toast. It was about you, and not very kind.'],
    gone: 'The barrel is empty, and the whole road is singing.', poor: 'It has gone rather quiet in there.',
    ways: ['sake>fanisland', 'sake>gonbei', 'sake>barracks'],
  },
  inflower: {
    sort: 'level', tag: 'RARE', title: 'One branch, in flower', load: 'A cherry branch in water', brief: 'a branch in flower', look: 'branch', unit: 'of the water', season: 'spring', rare: true,
    says: 'It was cut in April and nobody has told it since. Wherever it goes, it takes the spring along.',
    words: ['Not a petal down', 'Three petals down', 'Bare on one side', 'A stick'],
    notes: ['It is in the window. The whole street has begun to sneeze.', 'I have put the stick in the window. One has to believe.'],
    gone: 'The vase is dry, and it has noticed what month it is.', poor: 'It is dropping petals. It does not say why.',
    ways: ['mossgate>shrinetea', 'mossgate>netloft', 'mason>southinn'],
  },

  // ---- Against the clock.
  buns: {
    sort: 'clock', tag: 'HOT', title: 'Buns that will not wait', load: 'Two baskets of buns', brief: 'hot buns', look: 'basket',
    says: 'Out of the steam just now. They are at their best for about as long as a song.',
    words: ['They bite back', 'Soft and steaming', 'Lukewarm', 'Good for throwing'],
    notes: ['Gone before I could sit down. I hear that they were good.', 'We have built a small wall.'], hurt: 'Hot, yes. But {} of them have been sat on, by the look of it.',
    ways: ['steaminn>lakehut', 'southinn>netloft', 'steaminn>archers'],
  },
  bream: {
    sort: 'clock', tag: 'FRESH', title: 'A sea bream with a title', load: 'A sea bream on ice', brief: 'the sea bream', look: 'ice',
    says: 'It was swimming an hour ago. The guests will be told how long ago, by name.',
    words: ['Still surprised', 'Bright eyes', 'For frying', 'For the garden'],
    notes: ['It looked at me. I said sorry, and then I fetched the pan.', 'We are calling it a stew, and have opened a window.'], hurt: 'Fresh, yes. But {} of it is somewhere on the road.',
    ways: ['netloft>kitchen', 'netloft>saddlers', 'fishhall>terracefarm'],
  },
  medicine: {
    sort: 'clock', tag: 'BITTER', title: 'Medicine, while he is lying down', load: 'A bottle of black medicine', brief: 'black medicine', look: 'jars',
    says: 'It works for an hour and tastes for three days. He has already hidden once.',
    words: ['Caught him asleep', 'Caught him yawning', 'Caught him in a tree', 'He is better already'],
    notes: ['All of it, down in one. You should have seen the face. You still can.', 'He got well by himself, out of spite.'], hurt: 'In time. But {} of it was already in your roof.',
    ways: ['bonesetter>lakehut', 'bonesetter>dikefarm', 'incense>gonbei'],
  },
  newtea: {
    sort: 'clock', tag: 'TIDE', title: 'The ship leaves with the tide', load: 'A chest of new tea', brief: 'new tea', look: 'chest',
    says: 'The first tea of the year goes over the sea today. The tide has never once waited for tea.',
    words: ['First on board', 'On board', 'Thrown on board', 'A fine view of the sail'],
    notes: ['Loaded, roped and gone. The captain waved. I think that he waved.', 'It is good tea. We are drinking it on the quay and looking at the sea.'], hurt: 'On board. But {} of it is going by road.',
    ways: ['terracefarm>quaystore', 'shrinetea>teaship', 'terracefarm>teaship'],
  },
  onesandal: {
    sort: 'clock', tag: 'SHE IS HOPPING', title: 'What the bride forgot', load: 'One sandal', brief: 'one sandal', look: 'letter',
    says: 'The wedding has begun. She has come as far as the door, and is standing on one leg.',
    words: ['Before the bow', 'During the bow', 'During the speeches', 'For next time'],
    notes: ['Nobody noticed but one aunt, and she notices everything.', 'She was married barefoot. It is the fashion now.'], hurt: 'In time. But {} of it is mud.',
    ways: ['sandals>shrinetea', 'sandals>lakehut', 'weaver>mossgate'],
  },
  embers: {
    sort: 'clock', tag: 'GLOWING', title: 'Fire from the old hearth', load: 'A pot of embers', brief: 'the embers', look: 'pot', dusk: true,
    says: 'A new house is lit from the old one’s hearth, or it never gets warm. It will glow a while yet.',
    words: ['A good blaze', 'A steady glow', 'One red eye', 'A pot of soot'],
    notes: ['It caught at once. The house creaked, and then it sat down.', 'We have lit it with something else. Please never tell the house.'], hurt: 'Still glowing. But {} of the coals are on the road, doing the same.',
    ways: ['hayfarm>maples', 'hayfarm>boatbuilder', 'dikefarm>riverfarm'],
  },
  sorry: {
    sort: 'clock', tag: 'HE MEANT IT', title: 'An apology, while it lasts', load: 'A sealed apology', brief: 'an apology', look: 'letter',
    says: 'It took him eleven years, and he is having second thoughts already. Be there before they are.',
    words: ['He still means it', 'He has one shoe on', 'He is at the door', 'He has taken it back'],
    notes: ['I have read it four times. I was wrong as well, but he need not know.', 'He was here before you, and asked for it back.'], hurt: 'In time. But {} of it is torn off, and I had to guess the sorry.',
    ways: ['barracks>anchors', 'archers>lanterns', 'oldlord>southinn'],
  },
  shavedice: {
    sort: 'clock', tag: 'COLD', title: 'Six cups of shaved ice', load: 'Six cups of shaved ice', brief: 'shaved ice', look: 'ice',
    says: 'Six cups, six syrups, one warm road. It would like very much to be six drinks.',
    words: ['Six small mountains', 'Six hills', 'Six ponds', 'Six drinks'],
    notes: ['They were all still standing. We had to sit down.', 'Very refreshing. Next time perhaps with some ice.'], hurt: 'Cold, yes. But {} of the syrup is on your roof.',
    ways: ['icehouse>boatbuilder', 'icehouse>incense', 'icehouse>hayfarm'],
  },
  theseal: {
    sort: 'clock', tag: 'THEY ARE WAITING', title: 'The seal was left at home', load: 'A seal in its box', brief: 'the seal', look: 'letter',
    says: 'Nineteen people sit round a contract and talk about the weather. They are running out of weather.',
    words: ['They were at clouds', 'They were at wind', 'They were at last summer', 'They have gone home'],
    notes: ['Signed. It will stay fine until the evening. I know all about it now.', 'They went home at “frost”. We meet again in spring.'], hurt: 'Signed. But {} of the seal is missing, and so is half my name.',
    ways: ['silk>quaystore', 'lacquer>barracks', 'silk>boatbuilder'],
  },
  moondumplings: {
    sort: 'clock', tag: 'BEFORE THE MOON', title: 'Dumplings for the moon', load: 'Fifteen moon dumplings', brief: 'moon dumplings', look: 'basket', dusk: true,
    says: 'They have to be there before she comes up. She does not wait for people either.',
    words: ['Before her', 'As she rose', 'She had begun', 'Only cloud'],
    notes: ['She came up right behind them. Somebody cried. It was me.', 'There was only cloud by then. We ate them looking at it.'], hurt: 'In time. But she has seen that {} of them are flat.',
    ways: ['ricestore>fanisland', 'ricestore>bellkeeper', 'hayfarm>headland'],
  },
  newkite: {
    sort: 'clock', tag: 'ROUND THE SEA', title: 'A kite has to see the sea', load: 'A kite, never flown', brief: 'a new kite', look: 'kite', past: THE_HEADLAND,
    says: 'Before it flies it wants to know what is at the end of the wind. Take it round the headland, while there is some.',
    words: ['Pulling at the string', 'It wants to go', 'It is thinking', 'Paper'],
    notes: ['It went up by itself. I am holding the string, or the other way round.', 'The wind has gone home. It hangs on the wall and looks out.'], hurt: 'It wants to go. But {} of it has gone already.',
    ways: ['saltmaker>netloft', 'boatbuilder>saltstore'],
  },
  fromthesea: {
    sort: 'clock', tag: 'RARE', title: 'From one end to the other', load: 'A letter that smells of salt', brief: 'the long letter', look: 'letter', rare: true,
    says: 'One of them lives by the sea and the other by the lake. No letter has ever made it in one day.',
    words: ['The same hour', 'The same day', 'Before the lamp went out', 'Yesterday’s news'],
    notes: ['The ink was still wet in one place. I have begun the answer.', 'It came. I had put out the lamp, and lit it again.'], hurt: 'The same day! But {} of it I had to make up.',
    ways: ['headland>lakehut', 'lakehut>headland', 'lakehut>saltmaker'],
  },

  // ---- Sideways.
  towels: {
    sort: 'slides', tag: 'SIDEWAYS', title: 'Sixty wet towels', load: 'Sixty wet towels', brief: 'sixty towels', look: 'cloth',
    says: 'The washing line has broken, and you have a roof. First the one side, please, then the other.',
    words: ['Crisp', 'Dry where it counts', 'Dry at the edges', 'Wrung out, at best'],
    notes: ['They are standing up by themselves. We are a little afraid of them.', 'Damp. The guests have been told that it is refreshing.'],
    ways: ['bathhouse>combs', 'bathhouse>clothhall', 'steaminn>falconer'],
  },
  peppers: {
    sort: 'slides', tag: 'SHAKE WELL', title: 'Pepper, to be shaken', load: 'Nine sacks of pepper', brief: 'nine peppers', look: 'sacks',
    says: 'Nine kinds that have to become one. Whoever stirs it cannot stop sneezing, so you are the spoon.',
    words: ['One pepper', 'Well mixed', 'Striped', 'Nine separate opinions'],
    notes: ['Nobody can say any more which is which. Nobody can say anything at all.', 'It depends where one bites. It is quite exciting.'],
    ways: ['saltstore>eelgrill', 'teaship>kitchen', 'sandals>terracefarm'],
  },
  sleepydrum: {
    sort: 'slides', tag: 'WAKE IT UP', title: 'A drum that is still asleep', load: 'A new drum', brief: 'a new drum', look: 'drum',
    says: 'A drum has to be woken once, and it likes a loud corner best. After that it never sleeps again.',
    words: ['Wide awake', 'Awake', 'Mumbling', 'Snoring'],
    notes: ['It answered before I touched it. The neighbours are awake as well.', 'It says “dum”. It is supposed to say “DON”.'],
    ways: ['drums>archers', 'drums>anchors', 'drums>saddlers'],
  },
  stiffdragon: {
    sort: 'slides', tag: 'LOOSEN IT', title: 'A dragon with a stiff neck', load: 'A festival dragon, folded', brief: 'the dragon', look: 'cloth', dusk: true,
    says: 'Nobody has bent it since last year. Left, right, left, please, and it dances tonight.',
    words: ['Like water', 'It can look left', 'It can look ahead', 'A very long plank'],
    notes: ['It went round the corner by itself. Two of us were not even in it yet.', 'It danced like a ladder. The children loved the ladder.'],
    ways: ['lanterns>clothhall', 'lanterns>needles', 'umbrellas>sake'],
  },
  noodles: {
    sort: 'slides', tag: 'PULL', title: 'Noodles, to be pulled', load: 'A rack of wet noodles', brief: 'long noodles', look: 'cloth',
    says: 'They get longer in every bend. His grandfather did it on foot, and it took him all week.',
    words: ['As long as the street', 'As long as the house', 'As long as the table', 'Dumplings'],
    notes: ['I am still pulling mine in. I began at noon.', 'Short, thick and honest. We call them dumplings.'],
    ways: ['southinn>needles', 'shrinetea>templetea', 'eelgrill>barrels'],
  },
  rattles: {
    sort: 'slides', tag: 'NOISILY', title: 'The boars are in the yams', load: 'A box of rattles', brief: 'the rattles', look: 'box',
    says: 'Shouting does not help any more. Go past them sideways with this, and let them think about it.',
    words: ['Not a boar in sight', 'They have gone uphill', 'They looked up', 'They have joined in'],
    notes: ['They are sitting on the far hill, looking hurt. Thank you.', 'They have learnt how it goes, and do it at night.'],
    ways: ['dikefarm>terracefarm', 'terracefarm>shrinetea', 'dikefarm>templetea'],
  },
  newrope: {
    sort: 'slides', tag: 'LEFT AND RIGHT', title: 'Rope that is all one way', load: 'A mile of new rope', brief: 'new rope', look: 'rope',
    says: 'It has only ever been turned to the right. Turn it to the left as often, or it will sulk for years.',
    words: ['It lies like a cat', 'It lies flat', 'It lies about', 'One large knot'],
    notes: ['It does what it is told. We have never had a rope like that.', 'We have hung a coat on it. It is staying as it is.'],
    ways: ['ropewalk>mossgate', 'ropewalk>teaship', 'ropewalk>ink'],
  },
  clappers: {
    sort: 'slides', tag: 'GOOD MORNING', title: 'They were all late yesterday', load: 'A box of wooden clappers', brief: 'the wake-up', look: 'box',
    says: 'Go through the quarter so that nobody can say that he heard nothing. The clappers are for tomorrow.',
    words: ['All of them are up', 'Both ends of the street', 'The cook is up', 'Somebody turned over'],
    notes: ['Everybody was at the gate, in slippers. We shall not need the clappers.', 'I was up already. I was the only one.'],
    ways: ['barracks>falconer', 'barracks>oldlord', 'falconer>ink'],
  },
  seaweed: {
    sort: 'slides', tag: 'TURN IT', title: 'Seaweed, to be turned', load: 'A roof full of seaweed', brief: 'the seaweed', look: 'cloth',
    says: 'It dries in the wind if somebody keeps turning it. They say that you turn rather well.',
    words: ['It crackles', 'Dry on top', 'Like a wet sleeve', 'Still alive'],
    notes: ['One can hear it being eaten from here.', 'We have put it back in the sea, to think again.'],
    ways: ['netloft>saltmaker', 'boatbuilder>rakes', 'saltmaker>saltstore'],
  },
  soap: {
    sort: 'slides', tag: 'STIR', title: 'Soap that does not want to', load: 'A tub of soap, still thin', brief: 'the soap', look: 'tub',
    says: 'It has to be stirred until it stands up by itself, and everybody here has already had a turn.',
    words: ['Like a small mountain', 'It holds a spoon', 'It holds a straw', 'Still soup'],
    notes: ['The guests have been throwing it. It is the best we ever had.', 'It is very clean soup.'],
    ways: ['bonesetter>lakehut', 'steamfield>barracks', 'sandals>terracefarm'],
  },
  lastautumn: {
    sort: 'slides', tag: 'RARE', title: 'A sack of last autumn', load: 'A sack of red leaves', brief: 'last autumn', look: 'leaves', season: 'autumn', rare: true,
    says: 'Somebody raked up the whole of it and tied the sack badly. Swing it about, and watch the hills.',
    words: ['Red as far as the sea', 'A good deal of red', 'One tree', 'Raked up again'],
    notes: ['It was here for a whole hour. We all went out and stood in it.', 'One leaf. It is on the shelf, and we are quite fond of it.'],
    ways: ['maples>hayfarm', 'maples>templetea', 'maples>boatbuilder'],
  },

  // ---- Two doors.
  twosisters: {
    sort: 'doors', by: 'clock', tag: 'TWO DOORS', title: 'One soup, two sisters', load: 'Two pots of soup', brief: 'two soups', look: 'pot',
    says: 'They live at two ends of the city, and each will ask how hot the other’s was.',
    half: 'One pot is in. She asks how hot the other one is.',
    words: ['Both burnt their tongues', 'Both were steaming', 'One was warm', 'Two cold sisters'],
    notes: ['Mine was hotter. She says that hers was, so there is peace.', 'We have spoken for the first time in years. It was about you.'], hurt: 'Hot, yes. But {} of mine is on your roof. Hers was full.',
    ways: ['southinn>combs>needles', 'eelgrill>clothhall>archers', 'southinn>lanterns>ricestore'],
  },
  nextmove: {
    sort: 'doors', by: 'clock', tag: 'TWO DOORS', title: 'The next move', load: 'A game piece in a box', brief: 'the next move', look: 'letter',
    says: 'They have played by messenger for thirty years. Show it to the one who keeps the score, and then to him.',
    half: 'It has been written down, with a whistle. Now to him.',
    words: ['He did not see it coming', 'A good move', 'A move', 'He has fallen asleep'],
    notes: ['Thirty years, and now this. I need to sit down. I am sitting down.', 'He says that he had thought of it already. He always has.'], hurt: 'It came in time. But {} of the piece is gone, and that changes everything.',
    ways: ['oldlord>incense>quaystore', 'mossgate>lacquer>bows', 'fanisland>teaship>ink'],
  },
  screen: {
    sort: 'doors', by: 'whole', tag: 'TWO DOORS', title: 'Two halves of one crane', load: 'A painted screen, in two', brief: 'the screen', look: 'crate',
    says: 'Two brothers have inherited it, and have not agreed since. The front half goes to the first of them.',
    half: 'The front half has been delivered. He asked about the other half.',
    words: ['A whole crane', 'A crane in a hurry', 'A bird, possibly', 'Kindling'],
    notes: ['We put them together, to see. We are both still looking at it.', 'Mine has the legs. Neither of us knows what they belong to.'],
    ways: ['lacquer>kitchen>bathhouse', 'lacquer>oldlord>barracks', 'silk>gonbei>dyer'],
  },
  oneflame: {
    sort: 'doors', by: 'clock', tag: 'ONE FLAME', title: 'Two lamps, one flame', load: 'A lit lamp', brief: 'one flame', look: 'lamp', dusk: true,
    says: 'Both have to be lit from the same flame, the first one first. It is older than the road, and it flickers.',
    half: 'The first is lit, and it looks well. The flame is a little smaller now.',
    words: ['Two tall flames', 'Two flames', 'Two sparks', 'Two people looking for a flint'],
    notes: ['They are both burning, and one can see the one from the other. That is the point of it.', 'We lit it from the kitchen. Nobody has noticed but the flame.'], hurt: 'Lit. But {} of the lamp is gone, and we hold it up in turns.',
    ways: ['mossgate>mason>bellkeeper', 'shrinetea>templetea>cliffshrine', 'mason>saddlers>barracks'],
  },
  goodkettle: {
    sort: 'doors', by: 'clock', tag: 'TWO DOORS', title: 'The good kettle', load: 'The good kettle', brief: 'the good kettle', look: 'pot',
    says: 'Two houses have told the same guest that it is theirs. He has breakfast at the first and lunch at the second.',
    half: 'He has admired it. Now out by the back, and quickly.',
    words: ['He admired it twice', 'It was still warm', 'He was at the soup', 'He has seen everything'],
    notes: ['He says that he saw one just like it this morning. We all laughed. I am still shaking.', 'He came in while I was hiding the wrong one.'], hurt: 'In time. But {} of the lid is gone, and he asked why this one had none.',
    ways: ['potter>southinn>umbrellas', 'anchors>southinn>eelgrill', 'terracefarm>steaminn>bonesetter'],
  },
  twobaskets: {
    sort: 'doors', by: 'whole', tag: 'TWO DOORS', title: 'Do not mix them up', load: 'Two baskets, one empty', brief: 'two baskets', look: 'basket',
    says: 'The full one is a present and the other one is a hint. The present goes to the first door.',
    half: 'The first door has the full one. You are almost sure.',
    words: ['Both as they were', 'A little rattled', 'Two hints', 'One basket, in slices'],
    notes: ['It was empty. We have understood. We are sending it back full.', 'It was broken as well. That is a very strong hint.'],
    ways: ['riverfarm>netloft>saltmaker', 'fishhall>gonbei>weaver', 'netloft>saltmaker>boatbuilder'],
  },
  rumour: {
    sort: 'doors', by: 'clock', tag: 'IT GROWS', title: 'A rumour, still quite small', load: 'A rumour, in a box', brief: 'a rumour', look: 'letter',
    says: 'Leave it at the first door, and it is larger at the second. Hurry, or it gets there by itself.',
    half: 'They have opened it, and shut the door. One can hear them.',
    words: ['Still nearly true', 'Half true', 'A good story', 'It was here before you'],
    notes: ['So he has married the boat? I always knew it.', 'I told you that one myself, this morning.'], hurt: 'In time. But {} of it was missing, so I have put something in.',
    ways: ['fishhall>teaship>fanisland', 'terracefarm>dikefarm>shrinetea', 'bathhouse>gonbei>clothhall'],
  },
  leftfeet: {
    sort: 'doors', by: 'whole', tag: 'TWO DOORS', title: 'All the left ones first', load: 'Twenty sandals', brief: 'twenty sandals', look: 'sacks',
    says: 'The left ones go to the first door and the right ones to the second. It was cheaper like that.',
    half: 'Ten left ones are in. Somebody is trying two of them on.',
    words: ['Ten and ten', 'Ten and nine', 'Enough for some', 'Enough for one'],
    notes: ['Now we only have to find out who got the left ones.', 'We hop. They say that it is good for the legs.'],
    ways: ['sandals>steaminn>bonesetter', 'sandals>terracefarm>dikefarm', 'sandals>barracks>archers'],
  },

  // ---- Things that are to be brought down.
  widerstreet: {
    sort: 'wreck', tag: 'MAKE ROOM', title: 'A loom that is too wide', load: '', brief: 'a wider street',
    says: 'The new loom comes tomorrow, and it is two arms wider than the street. The street has been told.',
    words: ['Two looms wide', 'One loom wide', 'Sideways, perhaps', 'In pieces, then'],
    notes: ['It went through with the doors open and somebody dancing beside it.', 'It is standing at the corner. We weave outside now.'],
    counts: { x: [-470, -60], z: [-365, -20], out: 'On the main street', there: 'the streets west of the main street' }, bell: 60, ways: ['weaver>gonbei'],
  },
  bluepoles: {
    sort: 'wreck', tag: 'MAKE ROOM', title: 'He cannot turn round', load: '', brief: 'room for the poles',
    says: 'The dyer’s poles are four metres long, and so is the street, once one counts the pots. Take the pots away.',
    words: ['He can dance with it', 'He can turn round', 'He can walk backward', 'He is still there'],
    notes: ['All the way round, and nobody was hit. That is new as well.', 'He came home over the roofs.'],
    counts: { x: [60, 470], z: [-365, -20], out: 'On the main street', there: 'the streets east of the main street' }, bell: 60, ways: ['dyer>potter'],
  },
  paradeday: {
    sort: 'wreck', tag: 'THE PARADE', title: 'Room for a palace on poles', load: '', brief: 'the parade',
    says: 'Twenty-four men carry it through the east of the city tonight. As it stands, a cat could not.',
    words: ['It could turn round twice', 'All twenty-four of them', 'Twelve of them', 'The cat'],
    notes: ['It came through swaying. We threw rice, and nobody hit a pickle.', 'They have put it down and are having supper in it.'],
    counts: { x: [50, 430], z: [-900, -500], out: 'Over the river', there: 'the city east of the gate' }, bell: 70, ways: ['needles>gonbei', 'eelgrill>gonbei'],
  },
  cranearm: {
    sort: 'wreck', tag: 'STAND CLEAR', title: 'The crane has to turn', load: '', brief: 'room for the crane',
    says: 'It has a long arm and a bad temper, and there is something in its way in every lane. It asks nicely, once.',
    words: ['All the way round', 'Three quarters', 'As far as the fish', 'It is still asking'],
    notes: ['It went round and hummed. We did not know that it could.', 'It has done it by itself now. It was not as gentle as you.'],
    counts: { x: [430, 930], z: [-1260, -640], out: 'Over the canal', there: 'the lanes of the harbour' }, bell: 75, ways: ['ropewalk>ink', 'teaship>ink'],
  },
  quietinn: {
    sort: 'wreck', tag: 'NOISE', title: 'Nobody comes, because of the noise', load: '', brief: 'some noise',
    says: 'So the inn has told its owner. The owner is coming today, and there is no noise. Kindly make some.',
    words: ['He slept in the stable', 'He held his ears', 'He asked what that was', 'He liked it here'],
    notes: ['He has understood everything, and paid for the roof as well.', 'He wants to stay for a week. For the quiet.'],
    counts: { x: [-1135, -770], z: [-1340, -1080], out: 'On the pilgrims’ way', there: 'the streets round the springs' }, bell: 60, ways: ['steaminn>sandals'],
  },
  seaview: {
    sort: 'wreck', tag: 'A VIEW', title: 'Somewhere behind it is the sea', load: '', brief: 'a view of the sea',
    says: 'The market has been promised a view for years. It is there already, behind some things.',
    words: ['As far as the islands', 'As far as the boats', 'A blue corner', 'A drawing of the sea'],
    notes: ['There it is! It is much larger than we thought.', 'We can see some of it if one of us sits on the other.'],
    counts: { x: [880, 1025], z: [-130, 225], out: 'On the river road', there: 'the fishers’ streets' }, bell: 60, ways: ['netloft>riverfarm', 'saltstore>riverfarm'],
  },
  clearline: {
    sort: 'wreck', tag: 'CLEAR SIGHT', title: 'The guard sees only baskets', load: '', brief: 'a clear view',
    says: 'From the castle he is to watch for enemies as far as the harbour. At present he watches somebody’s radishes.',
    words: ['He can see everything', 'He can see the lane', 'He can see the corner', 'He knows each radish'],
    notes: ['He has seen three ships and his own mother. He is very happy.', 'He is watching the radishes again. He has given them names.'],
    counts: { x: [280, 455], z: [-1260, -780], out: 'By the canal', there: 'the lanes east of the moat' }, bell: 70, ways: ['lacquer>sake', 'ink>sake'],
  },
  asannounced: {
    sort: 'wreck', tag: 'STORM', title: 'A typhoon, as announced', load: '', brief: 'a typhoon',
    says: 'He told the whole harbour at breakfast, and he has money on it. The sky has not heard of it.',
    words: ['As announced', 'A strong wind', 'A draught', 'A lovely day'],
    notes: ['I said so. I said so to everybody, and now I am saying it again.', 'I have told them that it is still coming. Please come again.'],
    counts: { x: [430, 1015], z: [-1420, -560], out: 'On the island', there: 'the whole harbour' }, bell: 95, ways: ['fishhall>fanisland', 'sails>fanisland'],
  },
  smallquake: {
    sort: 'wreck', tag: 'STORM', title: 'He has bought too much timber', load: '', brief: 'a small earthquake',
    says: 'The carpenter thought that there would be more need for it. By this evening he would like to have been right.',
    words: ['Every plank is sold', 'He needs a second cart', 'He sold a door', 'Free firewood'],
    notes: ['Not a plank left. He is so sorry for everybody, and he is humming.', 'He is building himself a very large bed.'],
    counts: { x: [-660, 60], z: [-900, -500], out: 'Over the river', there: 'the west of the city' }, bell: 95, ways: ['clothhall>gonbei', 'ricestore>gonbei'],
  },
  springcleaning: {
    sort: 'wreck', tag: 'STORM', title: 'The post town throws nothing away', load: '', brief: 'the big clean',
    says: 'It might still be good for something, they say, and then it stands in the street. Decide for them, all over the town.',
    words: ['One can see the floor', 'One can walk here', 'One can stand here', 'It might still be useful'],
    notes: ['We did not miss any of it. We had forgotten that there was a street.', 'They have put it all back, and there is more of it now.'],
    counts: { x: [-470, 470], z: [-365, 170], out: 'Over the river', there: 'the whole post town' }, bell: 95, ways: ['southinn>eelgrill', 'icehouse>eelgrill'],
  },
  onebigwave: {
    sort: 'wreck', tag: 'STORM', title: 'The wave that only he saw', load: '', brief: 'the big wave',
    says: 'He has told the whole coast how high it was. Now they want to see what it did.',
    words: ['They all saw it', 'As high as a house', 'As high as a knee', 'A puddle'],
    notes: ['By now everybody remembers it. Some of them remember a second one.', 'They have looked at it politely, and gone back to work.'],
    counts: { x: [690, 1130], z: [-130, 880], out: 'On the river road', there: 'the coast, from the market to the salt' }, bell: 105, ways: ['saltmaker>riverfarm', 'boatbuilder>riverfarm'],
  },
  angrymountain: {
    sort: 'wreck', tag: 'STORM', title: 'The mountain is supposed to be angry', load: '', brief: 'an angry mountain',
    says: 'It has been told to people for years, and it has never lifted a finger. Rumble a little on its behalf.',
    words: ['It was furious', 'It was cross', 'It cleared its throat', 'It is in a good mood'],
    notes: ['They have all bowed to it, twice. It has no idea why.', 'One of them has asked whether it is really a mountain.'],
    counts: { x: [-1135, -760], z: [-1360, -960], out: 'On the falls road', there: 'the springs, up and down' }, bell: 95, ways: ['steamfield>terracefarm', 'bonesetter>terracefarm'],
  },
  invisiblearmy: {
    sort: 'wreck', tag: 'STORM', title: 'An army that nobody will see', load: '', brief: 'the drill',
    says: 'The castle is practising for an attack, and has no enemy to practise with. Be about four hundred.',
    words: ['We gave up', 'We rang the bell', 'We looked out', 'We had lunch'],
    notes: ['We have surrendered to a cart, two barrels and a cloud of dust. A very good drill.', 'Was that it? We had put on all our helmets.'],
    counts: { x: [-650, 470], z: [-1420, -780], out: 'Out of the great ring', there: 'the streets round the moat' }, bell: 105, ways: ['barracks>steamfield', 'archers>steamfield'],
  },
} satisfies Record<string, BoardLoad>;
export type LoadName = keyof typeof LOADS;
export const loadNamed = (name: string): BoardLoad | undefined => (Object.prototype.hasOwnProperty.call(LOADS, name) ? (LOADS as Record<string, BoardLoad>)[name] : undefined);
