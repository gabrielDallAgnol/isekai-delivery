import type { Dust } from '../car/dust';
import type { Block, LabDrive } from '../car/labDrive';
import type { Steps } from '../steps';
import type { TownBuilder } from '../town/builder';
import type { Circle } from '../town/props';
import type { Boxed } from './dressHidden';
import type { Stories } from './dressHousesFront';
import type { Lot } from './housesPlan';
import type { ValleyPart } from './part';
import type { ValleyLand } from './valleyLand';

/**
 * WHAT IS ONLY THERE WHEN THE CAR IS NEAR: step 3 of docs/valley-plan.md.
 *
 * The valley's houses (houses.ts) are walls and roofs that wear one picture, and are always there. They are never
 * swapped for others. Near the car they are DRESSED: timber that stands out from the wall, the thickness of an eave,
 * ink lines, a shop's lean-to, barrels and lanterns at the door, wells and stalls in the squares. So nothing moves or
 * changes its colour as a street comes near; things are only added to it, and what is added is small.
 *
 * Three kinds of file take part:
 *   - whoever has something to stand somewhere says so as a list of ITEMS: a place, and how to build it. The list of the
 *     houses is made in dressHouses.ts, that of the streets by the DISTRICTS (districts/, docs/valley-districts.md), a
 *     district's when the car comes toward it. It must be quick: places, no shapes.
 *   - dress.ts keeps the items by CELLS of ground, builds a cell when the car comes near and lets go of it behind,
 *     a little in each frame, and joins a cell into as few meshes as can be (dressKit.ts).
 *   - what in it can break is marked as it is in the town (town/things.ts), and breaks as it does there
 *     (town/breaking.ts). What was broken stays broken when its cell is built again.
 *
 * THE RULES: nothing is built that cannot be seen. Everything stands on `land.height`, which is not flat. Nothing solid
 * stands on a road's own middle: on a street 10 m wide or more a thing may stand up to 1.2 m in from its edge, on a
 * narrower one not at all. Dice are thrown with the place's own number (`diceAt`), so a place is always the same.
 */

/** What an item is built with: the town's builder, as far as its makers of things (town/props.ts) use it. */
export type Maker = Pick<TownBuilder, 'flat' | 'leaves' | 'glow' | 'straw' | 'cloth' | 'planks' | 'water' | 'add' | 'box' | 'rod' | 'things' | 'lamps' | 'plaster' | 'kit'>;

export interface DressItem {
  /** The middle of it, by which it is put in a cell. */
  x: number;
  z: number;
  /** About how many triangles it comes to, its ink lines counted: for sharing out the work. */
  weighs: number;
  /** It is meant to stand in the way of a car (`StreetGround.stand`): for whoever looks for what does and should not. */
  inTheWay?: boolean;
  /**
   * Build it, in the world's own metres. Whatever is pushed on `solid` stops the car (until it breaks, if it is part of a
   * thing that can). It is given a TownBuilder in type; only what `Maker` lists may be used.
   */
  build(b: TownBuilder, solid: Circle[]): void;
}

export interface DressAsks {
  land: ValleyLand;
  /** The houses it is about: a district's own, or all there are for whoever only has to keep off them. */
  lots: Lot[];
  light: boolean;
  /** What the houses here have at their doors. */
  stories: Stories;
}
export type MakeItems = (asks: DressAsks) => Steps<DressItem[]>;

/** Something broke, or the car ran into something: for a load on the roof, and for whoever counts. */
export interface Broke {
  what: string;
  worth: number;
  x: number;
  z: number;
}

/** The part of the valley that dress.ts makes. */
export interface DressPart extends ValleyPart {
  /** Whether a row of houses near the eye stands before all of a box, wherever that box is. */
  hides(box: Boxed): boolean;
  /** The car, once there is one: from now on things break. */
  meet(drive: LabDrive, dust: Dust | null): void;
  /** Once a frame, after the car has moved and before the picture is drawn. */
  after(dt: number): void;
  /** Everything that was broken stands again, and every piece is tidied away. */
  mend(): void;
  /** Add what stands near this place, is taller than the camera and can be looked through by nobody (a scaffold): it is kept out of it, though the car is not. */
  tall(x: number, z: number, walls: Block[]): void;
  /** Whoever wants to know what breaks. */
  onBroke: Array<(what: Broke) => void>;
}
