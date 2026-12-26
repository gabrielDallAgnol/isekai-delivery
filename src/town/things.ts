import * as THREE from 'three';

/**
 * What in the town can be broken, as it is marked while the town is made.
 *
 * The town is cheap to draw because nothing in it is an object: every piece is handed to the builder, which joins all
 * that share a material into one mesh (builder.ts). So a barrel cannot be taken out of the scene. What can be done is
 * to remember which corners of each joined mesh are the barrel's, and when it breaks to move those corners out of
 * sight (breaking.ts). This file is the remembering.
 *
 * It is marked in two ways, each as small as it could be made where the things are made:
 *
 *   - Whoever stands a thing somewhere wraps the standing in `one(...)`: every piece handed to the builder meanwhile
 *     is that thing's, and so is every circle put meanwhile on the list of what the car is kept out of. A thing stood
 *     inside another (a bale on a cart, a bucket on a rain barrel) is part of the outer one, and they break together.
 *   - Each maker says what it is making with one line, `part(...)`: a kind, a place, a few sizes. That is what the
 *     pieces are thrown by when it breaks (wreckage.ts). A thing with no part named in it cannot break: stone.
 *
 * A thing that was not wrapped is as it always was: it stands, and the car stops at its circle.
 */

/** A circle the car is kept out of, as the plan lists them and the drive reads them. `soft`: it may give way (labDrive.ts). */
export interface Ring {
  x: number;
  z: number;
  radius: number;
  soft?: boolean;
}

/**
 * The kinds of part there are, each with the numbers its maker gives after its place:
 *
 *   barrel [lidded]            tub, bucket, cask, bale, cart, broom, pine, trough, tray, parasol: none
 *   pails                      the board and three buckets on a rain barrel
 *   crate [w, h, d]            firewood [wide, high, log]   ladder [long]         bench [felt]
 *   lantern [size, arm]        curtain [wide, drop, dye, ring]   banner [dye, band, side]   sign [dye]
 *   fence [long, high, posts]  stack [radius, high]         post [high]
 *   leanto [w, d, high, fall, out]   a shop's lean-to: its roof and rail, in the building's own place
 *   shed [w, d, h, eaves, ridge, tone]
 *   rail [long, high]          one length of a fence along a road, from its stake on; with no length, a stake alone
 *   snow [radius, high]        a heap of old snow at a road's edge
 *
 * `log`: how long what lies there is, if it is trunks, which lie along x, and not split wood with its ends to the front.
 */
export type PartKind = 'barrel' | 'pails' | 'tub' | 'bucket' | 'cask' | 'bale' | 'crate' | 'cart' | 'lantern' | 'curtain' | 'banner' | 'sign' | 'firewood' | 'ladder' | 'broom' | 'pine' | 'trough' | 'bench' | 'tray' | 'parasol' | 'fence' | 'stack' | 'post' | 'leanto' | 'shed' | 'rail' | 'snow';

export interface Part {
  kind: PartKind;
  /** Where it stands: its own place, on the ground of the world, front toward +z. */
  at: THREE.Matrix4;
  /** Its sizes, as listed above. */
  n: number[];
}

/** Something that breaks as one. */
export interface Thing {
  parts: Part[];
  /** The circles that are its own. Until it breaks the car is kept out of them, unless it is `slight`. */
  rings: Ring[];
  /** The middle of the ground it stands on, for saying where trouble was made. */
  x: number;
  z: number;
  /** Too slight ever to stop the car: a broom, a bucket, a banner's pole. The car breaks it or passes through it. */
  slight: boolean;
  /** The height of its lowest point: more than 0 for what hangs. */
  low: number;
  /** What it leans on, hangs from or stands under: when that breaks, so does this. */
  of: Thing | null;
  /** It holds `of` up: when half of what holds a thing up is gone, the thing comes down. */
  holds: boolean;
  /** The building's box that goes with it, if it is a whole building (a shed): set by the builder. */
  box: { x: number; z: number; halfW: number; halfD: number; angle: number } | null;
  /** Where its corners ended up in the joined meshes: filled in by the builder's `finish()`. */
  spans: Array<{ mesh: THREE.Mesh; start: number; count: number }>;
  broken: boolean;
}

/** Where a thing stands, said by whoever stands it. */
export interface Standing {
  /** Its place, and how far in front of that place the middle of its ground is. */
  at: THREE.Matrix4;
  out?: number;
  /** How much ground it takes. If no circle of the plan's is claimed, this is the circle it gets; 0 gives it none. */
  radius: number;
  /** The plan's list of circles: whatever is put on it while the thing is made is the thing's own. */
  claims?: Ring[];
  /** Said outright; left out, a thing is slight if the plan was asked and gave it no circle. */
  slight?: boolean;
  low?: number;
  of?: Thing | null;
  holds?: boolean;
}

const spot = new THREE.Vector3();

export class Things {
  readonly all: Thing[] = [];
  /** The thing being made now, which every piece handed to the builder belongs to. */
  open: Thing | null = null;

  /**
   * Make one thing that can break. Everything handed to the builder while `make` runs is its own. Inside another
   * thing this only runs `make`: the outer thing has it. Returns the thing, or null if nothing in it can break.
   */
  one(make: () => void, where: Standing): Thing | null {
    if (this.open) {
      make();
      return this.open;
    }
    spot.set(0, 0, where.out ?? 0).applyMatrix4(where.at);
    const thing: Thing = { parts: [], rings: [], x: spot.x, z: spot.z, slight: false, low: where.low ?? 0, of: where.of ?? null, holds: where.holds ?? false, box: null, spans: [], broken: false };
    const from = where.claims?.length ?? 0;
    this.open = thing;
    try {
      make();
    } finally {
      this.open = null;
    }
    if (!thing.parts.length) return null;
    if (where.claims) for (let i = from; i < where.claims.length; i++) thing.rings.push(where.claims[i]);
    thing.slight = where.slight ?? (where.claims !== undefined && thing.rings.length === 0);
    // (With no circle of the plan's, it stands on the one it was given: the car has to be able to find it. Given none,
    // it cannot be hit at all, and breaks only when what holds it up does.)
    if (!thing.rings.length && where.radius > 0) thing.rings.push({ x: thing.x, z: thing.z, radius: where.radius });
    this.all.push(thing);
    return thing;
  }

  /** More of a thing that is already made: what stands on it and must come down with it. */
  also(thing: Thing | null | undefined, make: () => void): void {
    if (this.open || !thing) {
      make();
      return;
    }
    this.open = thing;
    try {
      make();
    } finally {
      this.open = null;
    }
  }

  /** Said by a maker: this is what is being made here. Outside any thing it says nothing, and the thing cannot break. */
  part(kind: PartKind, at: THREE.Matrix4, ...n: number[]): void {
    this.open?.parts.push({ kind, at: at.clone(), n });
  }

  /**
   * Told by the builder as it joins the pieces: this mesh was joined from pieces of so many corners each, in this
   * order, and these are the things they belonged to. Runs of corners that are one thing's are kept as one span.
   */
  joined(mesh: THREE.Mesh, pieces: Array<[Thing | null | undefined, number]>): void {
    let start = 0;
    for (const [thing, count] of pieces) {
      if (thing) {
        const last = thing.spans[thing.spans.length - 1];
        if (last && last.mesh === mesh && last.start + last.count === start) last.count += count;
        else thing.spans.push({ mesh, start, count });
      }
      start += count;
    }
  }
}
