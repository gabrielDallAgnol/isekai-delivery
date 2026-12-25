import { DOG, FOWL, bird, beast, oxCart, packHorse, type BeastPose, type BirdPose } from './animalStandIns';
import type { Member } from './peopleSheet';

/**
 * The animals of the valley and the traffic on its roads, as kinds of figure (figures.ts): each a sheet of four
 * poses seen from the front, from behind and from the side, kept in public/art/animals once the owner has drawn it
 * (docs/animals.md has a prompt for each) and drawn in code until then (animalStandIns.ts).
 *
 * A small animal's drawing is kept larger than life on the sheet and its figure is shown smaller by the same amount
 * (`GROWN`), so that a hen is not a dozen pixels of picture when the car stops beside it.
 */

/** How many times larger than life each kind is kept on the sheet: a figure of that kind has `size` one over this. */
export const GROWN: Record<string, number> = { hen: 2.5, dog: 1.6, packhorse: 1, oxcart: 1 };

const HEN_POSES: BirdPose[] = ['stand', 'peck', 'run', 'rise'];
const DOG_POSES: BeastPose[] = ['sit', 'run', 'stride', 'bark'];

/** A stand-in drawn larger than life, as its kind is kept. */
function grown(by: number, draw: (g: CanvasRenderingContext2D, pose: number, view: number) => void) {
  return (g: CanvasRenderingContext2D, pose: number, view: number): void => {
    g.save();
    g.scale(by, by);
    draw(g, pose, view);
    g.restore();
  };
}

/** A hen: standing, pecking, running, and up in the air with her wings out. */
export const HEN: Member = {
  name: 'hen',
  tall: 0.46 * GROWN.hen,
  work: 'talk',
  poses: ['stand', 'peck', 'run', 'flap'],
  views: 3,
  cell: { wide: 1.8, tall: 1.6 },
  folder: 'animals',
  standIn: grown(GROWN.hen, (g, pose, view) => bird(g, FOWL, HEN_POSES[pose], view)),
};

/** A village dog: sitting, running (two strides), barking. */
export const VILLAGE_DOG: Member = {
  name: 'dog',
  tall: 0.62 * GROWN.dog,
  work: 'talk',
  poses: ['sit', 'run', 'stride', 'bark'],
  gait: ['run', 'stride'],
  views: 3,
  cell: { wide: 2.2, tall: 1.5 },
  folder: 'animals',
  standIn: grown(GROWN.dog, (g, pose, view) => beast(g, DOG, DOG_POSES[pose], view)),
};

/** A pack horse led by a man, as one figure: standing, walking (two steps), standing with the man turned to look. */
export const PACK_HORSE: Member = {
  name: 'packhorse',
  tall: 1.8,
  work: 'talk',
  poses: ['stand', 'walk', 'step', 'look'],
  views: 3,
  cell: { wide: 3.8, tall: 2.2 },
  folder: 'animals',
  standIn: packHorse,
};

/** An ox drawing a cart with its driver walking beside it, as one figure: the same four poses. */
export const OX_CART: Member = {
  name: 'oxcart',
  tall: 1.9,
  work: 'talk',
  poses: ['stand', 'walk', 'step', 'look'],
  views: 3,
  cell: { wide: 5.0, tall: 2.2 },
  folder: 'animals',
  // (Ox and cart together are a little longer before their middle than behind it.)
  standIn: (g, pose, view) => {
    g.save();
    if (view === 2) g.translate(-0.1, 0);
    oxCart(g, pose, view);
    g.restore();
  },
};

export const ANIMAL_KINDS: Member[] = [HEN, VILLAGE_DOG, PACK_HORSE, OX_CART];
