import { paintTiles } from '../look/ground';
import { cutUp, type CutSent, type Slot } from '../garage/art';
import { BEAT, type HelperAsks, type HelperSays, type LandIsLost, type Made, type MadeName } from './helper';
import { atlasDrawn } from './housesAtlas';
import { houseBlocks, type HouseBlock } from './housesBlocks';
import { lotsOf, type Lot } from './housesPlan';
import { Pace } from './pace';
import { atOnce } from './paceWork';
import { tableOf } from './table';
import { reaches, top } from './terrain';
import { earthSide, groundPictures, tileSide } from './terrainMaps';
import { readLand, ValleyLand, type LandSent } from './valleyLand';
import { paintingMap } from './valleyMap';
import { kitToSend, valleyKit } from './wallKit';
import { drawCards } from './woodsCards';
import { standsOf } from './woodsFar';
import { buildKinds } from './woodsKinds';
import { BARKS } from './woodsLook';
import { WoodsPlan } from './woodsPlan';

/**
 * A helper beside the page: a worker that makes a part of the valley's numbers and pictures and sends each as it is done
 * (helper.ts). It has no page and no graphics chip. Everything it does is done by the same functions the page has, in one
 * go, since nobody is waiting for its next picture.
 *
 * What draws asks the page for a canvas. Here it is given one that needs no page, and that keeps its pixels where they can
 * be read, since every picture made here is read in the end.
 */
class Canvas extends OffscreenCanvas {
  constructor() {
    super(1, 1);
  }
  override getContext(kind: never, how?: object): never {
    return super.getContext(kind, { ...how, willReadFrequently: true }) as never;
  }
}
Object.assign(self, { document: { createElement: () => new Canvas() } });

const pixelsOf = (canvas: HTMLCanvasElement): Uint8ClampedArray => canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
/** Every list of numbers and every picture in something, to be handed over and not copied. */
function handed(in_: unknown, out = new Set<Transferable>()): Set<Transferable> {
  if (ArrayBuffer.isView(in_)) out.add(in_.buffer as ArrayBuffer);
  else if (in_ instanceof ImageBitmap) out.add(in_);
  else if (in_ && typeof in_ === 'object') for (const one of Object.values(in_)) handed(one, out);
  return out;
}
const say = (says: HelperSays, hand: Iterable<Transferable> = []) => (self as unknown as Worker).postMessage(says, [...hand]);

type ValleyName = Exclude<MadeName, `art/${string}`>;
async function cutSent(slot: Exclude<Slot, 'room'>, base: string): Promise<CutSent> {
  const { pieces, says } = await cutUp(slot, base);
  return { says, pieces: pieces.map(([name, piece]) => [name, (piece as unknown as OffscreenCanvas).transferToImageBitmap()]) };
}

/** The land will not come any more: whatever waits for it is left to the page. */
let landIsLost = (): void => {};

function makers({ who, base, light, land: port }: HelperAsks): { [K in ValleyName]: () => Promise<Made[K]> } {
  /** The land: the one helper reads it, and tells the other. */
  const reading =
    who === 'places'
      ? readLand(base).then(
          (land) => (port.postMessage(atOnce(land.asSent())), land),
          (error) => {
            port.postMessage(null);
            throw error;
          }
        )
      : new Promise<ValleyLand>((done, not) => {
          landIsLost = () => not(new Error('whoever reads the land is gone'));
          port.onmessage = ({ data }: MessageEvent<LandSent | null>) => (data ? done(atOnce(ValleyLand.sent(data))) : not(new Error('there is no land')));
        });
  reading.catch(() => {});
  let woods: WoodsPlan | null = null;
  const wood = async () => (woods ??= atOnce(WoodsPlan.made(await reading, 1)));
  const kit = () => valleyKit(base, light, new Pace());
  return {
    land: async () => atOnce((await reading).asSent()),
    lots: async () => atOnce(tableOf<Lot>(lotsOf(await reading), ['left', 'right'])),
    blocks: async () => {
      const blocks: HouseBlock[] = [];
      atOnce(houseBlocks(lotsOf(await reading), (block) => void blocks.push(block)));
      return blocks;
    },
    kit: async () => kitToSend(await kit()),
    atlas: async () => {
      const { walls, straw } = await kit();
      const { canvas, lamps } = atOnce(atlasDrawn(walls, straw, light));
      return { map: pixelsOf(canvas), lamps: Uint8Array.from({ length: lamps.width * lamps.height }, ((all) => (_: unknown, i: number) => all[i * 4])(pixelsOf(lamps))) };
    },
    ground: async () => {
      const land = await reading;
      return { ...atOnce(groundPictures(land, atOnce(WoodsPlan.made(land, 0, undefined, (await wood()).tables)))), reaches: atOnce(reaches(land)), top: atOnce(top(land)) };
    },
    tiles: async () => {
      const { turf, earth, mould } = atOnce(paintTiles(tileSide(light), earthSide(light)));
      return { turf: pixelsOf(turf.image as HTMLCanvasElement), earth: pixelsOf(earth.image as HTMLCanvasElement), mould: pixelsOf(mould.image as HTMLCanvasElement) };
    },
    woods: async () => (await wood()).tables,
    stands: async () => atOnce(standsOf(await wood())),
    cards: async () => atOnce(drawCards(atOnce(buildKinds()), BARKS)),
    map: async () => {
      const { ink, sheet } = atOnce(paintingMap(await reading));
      return { ground: await createImageBitmap(ink.ground), sheet: await createImageBitmap(sheet) };
    },
  };
}
/** What this helper still needs after it has sent it: sent as a copy. */
const KEPT: MadeName[] = ['land', 'woods'];

self.onmessage = async ({ data }: MessageEvent<HelperAsks | LandIsLost>) => {
  if ('lost' in data) return landIsLost();
  say({ here: true });
  // (Ended with the worker, when the page has it all.)
  setInterval(() => say({ here: true }), BEAT);
  const make = makers(data);
  for (const name of data.names) {
    const from = performance.now();
    try {
      const made = await (name in make ? make[name as ValleyName]() : cutSent(name.slice(4) as Exclude<Slot, 'room'>, data.base));
      say({ name, made, took: Math.round(performance.now() - from) }, KEPT.includes(name) ? [] : handed(made));
    } catch (error) {
      say({ name, wrong: String(error) });
    }
  }
  say({ done: true });
};
