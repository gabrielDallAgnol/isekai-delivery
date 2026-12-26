import type { Door } from './jobsList';

/**
 * WHERE THE DAY'S BOARD FETCHES AND BRINGS (board.ts): some sixty doors, each with a line about whoever is behind it. A
 * delivery says what its load says (boardLoads.ts) and then this line, so that the same load to another door is another
 * delivery. Nobody is seen at a door yet, so no line speaks of somebody standing there.
 *
 * A door here takes the house that is there. Nothing is moved or cleared for it: each was looked at with the street as it
 * is dressed, and nothing solid stands in its ring (scripts/runs/valley_board.js looks again). The doors of the written
 * deliveries (jobsList.ts) are among them. A place with no house is handed over at the side of the road.
 */
export type District = 'stretch' | 'samurai' | 'temples' | 'harbour' | 'springs' | 'coast' | 'hills';
export interface Place {
  /** Whose ground it is on (districts/index.ts): no two of a day are fetched in the same one. */
  district: District;
  /** What that part of the valley is called in the list. */
  part: string;
  door: Door;
  /** The same in a word or two, for the line that is read while driving. */
  goal: string;
  /** What is said of whoever waits there. */
  waits: string;
}
const at = (district: District, part: string, called: string, x: number, z: number, goal: string, waits: string, alone?: true): Place => ({ district, part, door: { called, x, z, ...(alone && { alone }), ...(called.length > 24 && { short: goal }) }, goal, waits });

const TOWN = 'Post town';
const CITY = 'Over the river';
const SAMURAI = 'Samurai quarter';
const TEMPLES = 'Temple quarter';
const HARBOUR = 'Harbour';
const SPRINGS = 'Hot springs';
const MOUNTAIN = 'White mountain';
const TERRACES = 'The terraces';
const SHRINE = 'Shrine mountain';
const COAST = 'The coast';

export const PLACES = {
  // ---- The post town, and the city up to the castle.
  potter: at('stretch', TOWN, 'the potter’s', 7, -128, 'the potter', 'The potter has cleared a shelf for it, and then his throat.'),
  bathhouse: at('stretch', TOWN, 'the bathhouse', -7, -118, 'the bathhouse', 'Otane at the bathhouse says to take your time. She does not mean it.'),
  umbrellas: at('stretch', TOWN, 'the umbrella maker', -151, -221, 'the umbrellas', 'The umbrella maker has been looking up at the sky since breakfast, and down the street.'),
  icehouse: at('stretch', TOWN, 'the ice house', 434, -120, 'the ice house', 'Leave it at the ice house door. Nobody in there can feel their hands.'),
  gonbei: at('stretch', TOWN, 'Gonbei’s step', -10, -327, 'Gonbei’s step', 'Gonbei wants it on the step. Gonbei wants everything on the step.'),
  dyer: at('stretch', TOWN, 'the dyer', 210, -178, 'the dyer', 'The dyer will want to shake your hand. Look at the hand first.'),
  weaver: at('stretch', TOWN, 'the weaver', -210, -178, 'the weaver', 'The weaver cannot get up just now. She is in the middle of a row.'),
  lanterns: at('stretch', TOWN, 'the lantern maker', -325, -178, 'the lantern maker', 'The lantern maker works at night, and is asleep. Knock with your elbow.'),
  southinn: at('stretch', TOWN, 'the inn by the south lane', 10, 60, 'the south inn', 'The inn by the south lane has already told all its guests.'),
  eelgrill: at('stretch', CITY, 'the eel grill', 135, -706, 'the eel grill', 'The eel grill says it never closes. It is about to close.'),
  clothhall: at('stretch', CITY, 'the cloth hall', -246, -718, 'the cloth hall', 'The cloth hall will want to feel it between two fingers first.'),
  needles: at('stretch', CITY, 'the needle maker', 325, -765, 'the needle maker', 'The needle maker looks at everything very closely. Do not take it to heart.'),
  combs: at('stretch', CITY, 'the comb cutter', 215, -663, 'the comb cutter', 'The comb cutter wants it before her sister hears of it.'),
  ricestore: at('stretch', CITY, 'the rice store', -215, -677, 'the rice store', 'The rice store counts everything twice. You as well.'),
  // ---- The samurai, the castle and the craftsmen round its moat.
  kitchen: at('stretch', CITY, 'the castle kitchen', -11, -758, 'the kitchen', 'The castle has eleven cooks, and each will say that it was for him.'),
  barracks: at('samurai', SAMURAI, 'the barracks', -554, -825, 'the barracks', 'The barracks will pretend that it is for the horses.'),
  saddlers: at('samurai', SAMURAI, 'the gate on Saddle Street', -545, -1325, 'Saddle Street', 'The gate on Saddle Street has been opened twice today, only to look.'),
  falconer: at('samurai', SAMURAI, 'the falconer', -453, -1210, 'the falconer', 'The falconer asks for no sudden noises. He has heard about the car.'),
  archers: at('samurai', SAMURAI, 'the archers’ school', -466, -955, 'the archers', 'The archers will stop when they see you. Wait until they have seen you.'),
  bows: at('samurai', SAMURAI, 'the bow maker', -479, -1117, 'the bow maker', 'The bow maker has been at one bow for nine years and would like a break.'),
  lacquer: at('samurai', 'Castle moat', 'the lacquer painter', 390, -1200, 'the lacquer painter', 'The lacquer painter cannot come to the door. Her hands are drying.'),
  silk: at('samurai', 'Castle moat', 'the silk merchant', 387, -1080, 'the silk merchant', 'The silk merchant has asked three times whether you have left yet.'),
  ink: at('samurai', 'Castle moat', 'the ink maker', 367, -950, 'the ink maker', 'The ink maker will sign for it. Do not let him touch the car.'),
  // ---- The temples.
  mossgate: at('temples', TEMPLES, 'the gate on Moss Lane', 421, -1508, 'Moss Lane', 'It is the gate on Moss Lane with the moss on it. They all have moss on them.'),
  oldlord: at('temples', TEMPLES, 'the old lord’s door', -540, -1542, 'the old lord', 'The old lord is between two chapters. It is the best time.'),
  incense: at('temples', TEMPLES, 'the incense maker', -160, -1455, 'the incense maker', 'You will smell the incense maker’s before you see it.'),
  drums: at('temples', TEMPLES, 'the drum maker', 202, -1533, 'the drum maker', 'The drum maker is a little deaf. Make sure he has noticed.'),
  mason: at('temples', TEMPLES, 'the stone mason', 0, -1600, 'the mason', 'The mason has been told that it comes today. With him that can mean this year.'),
  bellkeeper: at('temples', TEMPLES, 'the bell keeper', -399, -1439, 'the bell keeper', 'The bell keeper has all the time in the world, and tells everybody how much.'),
  // ---- The harbour.
  fishhall: at('harbour', HARBOUR, 'the fish hall', 554, -616, 'the fish hall', 'They shout at the fish hall. It is not about you.'),
  quaystore: at('harbour', HARBOUR, 'the store on Quay Street', 939, -1146, 'Quay Street', 'The store on Quay Street has room for it. It has had a lot of room lately.'),
  fanisland: at('harbour', HARBOUR, 'the house on Fan Island', 1184, -1060, 'Fan Island', 'From Fan Island one can see the whole bridge, and who is late on it.'),
  sails: at('harbour', HARBOUR, 'the sailmaker', 700, -858, 'the sailmaker', 'The sailmaker has a gap between two sails and a nap.'),
  anchors: at('harbour', HARBOUR, 'the anchor smith', 650, -945, 'the anchor smith', 'The anchor smith will take it from you with one hand. Let go in time.'),
  sake: at('harbour', HARBOUR, 'the sake brewer', 505, -960, 'the sake brewer', 'The sake brewer will offer you a cup. You are driving.'),
  barrels: at('harbour', HARBOUR, 'the barrel maker', 600, -1010, 'the barrel maker', 'The barrel maker will ask why it did not come in a barrel.'),
  teaship: at('harbour', HARBOUR, 'the tea merchant', 700, -1070, 'the tea merchant', 'The tea merchant will say that he ordered it for yesterday. He did.'),
  ropewalk: at('harbour', HARBOUR, 'the rope maker', 640, -740, 'the rope maker', 'The rope maker lives at one end of his rope and is always at the other.'),
  // ---- The hot springs and the white mountain.
  steamfield: at('springs', SPRINGS, 'the steaming field', -935, -1148, 'the steam', 'Somebody watches the steaming field all day and calls it work.'),
  steaminn: at('springs', SPRINGS, 'the inn on Steam Street', -1040, -1150, 'the steam inn', 'The inn on Steam Street has run out, and tells its guests that this is a custom.'),
  sandals: at('springs', SPRINGS, 'the sandal shop', -1171, -1182, 'the sandal shop', 'The sandal shop on the pilgrims’ way will look at your feet, and sigh.', true),
  bonesetter: at('springs', SPRINGS, 'the bone setter', -964, -1313, 'the bone setter', 'The bone setter has warm hands and no patience.', true),
  lakehut: at('springs', MOUNTAIN, 'the hut on Mirror Lake', -2100, -890, 'the lake', 'The guest at Mirror Lake has not said who he is. Nobody has asked twice.', true),
  snowcut: at('springs', MOUNTAIN, 'the cutting in the snow', -2574, -1890, 'the snow', 'There is no door up there. Put it down in the snow, it will keep.', true),
  moor: at('springs', MOUNTAIN, 'the last marker on the moor', -427, -2059, 'the moor', 'There is no house on the moor, only the marker. It is gone every morning, so somebody comes.', true),
  // ---- The hills.
  shrinetea: at('hills', SHRINE, 'the tea house on the shrine road', -1313, 512, 'the tea house', 'The tea house on the shrine road has put the kettle on. It is a slow kettle.', true),
  templetea: at('hills', SHRINE, 'the tea house below the temple', -1780, 852, 'the tea house', 'The tea house below the temple is two hundred steps short of holy.', true),
  cliffshrine: at('hills', SHRINE, 'the cliff shrine', -2312, 1610, 'the cliff shrine', 'There is no door at the cliff shrine. Put it down and say thank you.', true),
  terracefarm: at('hills', TERRACES, 'the farm on the terraces', -1354, -455, 'the terraces', 'The farm on the terraces can already see your dust.', true),
  dikefarm: at('hills', TERRACES, 'the farm on the dike', -1590, -240, 'the dike', 'The farm on the dike lies behind a good many square corners. They count who misses one.', true),
  hayfarm: at('hills', 'The south', 'the farm on the hay road', -205, 559, 'the hay farm', 'The farm on the hay road asks you not to park on the hay.', true),
  maples: at('hills', 'The south', 'the maple bend', -47, 1477, 'the maple bend', 'There is an easel at the maple bend, and a hat on it. Leave it under the hat.', true),
  // ---- The coast.
  saltmaker: at('coast', COAST, 'the salt maker', 982, 826, 'the salt maker', 'The salt maker has been told that you are quick, and has his doubts.'),
  rakes: at('coast', COAST, 'the rake mender', 1076, 841, 'the rake mender', 'The rake mender has time. Too many people have learnt to do without a rake.'),
  netloft: at('coast', COAST, 'the net loft', 985, 27, 'the net loft', 'The net loft has every shutter open but one, and that one is the cat’s.'),
  saltstore: at('coast', COAST, 'the white store', 962, 105, 'the white store', 'The white store is the one with the salt in it. So is everything near it.'),
  boatbuilder: at('coast', COAST, 'the boat builder', 730, 595, 'the boat builder', 'The boat builder is under the boat. Knock on the boat.'),
  headland: at('coast', COAST, 'the lamp on the headland', 1381, 928, 'the headland', 'The lamp on the headland looks after itself, or somebody is very shy.', true),
  riverfarm: at('coast', 'The river road', 'the farm on the river road', 567, -331, 'the river farm', 'The farm on the river road gets everything last, and has stopped saying so.', true),
} satisfies Record<string, Place>;
export type PlaceName = keyof typeof PLACES;
export const placeNamed = (name: string): Place | undefined => (Object.prototype.hasOwnProperty.call(PLACES, name) ? PLACES[name as PlaceName] : undefined);
