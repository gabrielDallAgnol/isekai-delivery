import * as THREE from 'three';
import type { BuildingSpec, TownBuilder } from './builder';
import { Land } from './land';
import type { TownPlan } from './plan';
import { bales, banner, barrel, bench, broom, bucket, casks, crates, dress, fence, firewood, handcart, INDIGO, ladder, MADDER, MOSS, PERSIMMON, pottedPine, rainBarrel, stoneLantern, strawStack, teaSeat, townGround, trough, tub, within } from './props';

/**
 * A yard of things to break, in place of the town: `?town&proving`.
 *
 * Breaking is proved by driving the car through set things and reading what happened (scripts/runs/breaking.js), and
 * the town has no clear ground to set them out on, nor the same row of barrels three times over. So this is a small
 * flat valley with nothing in it but what is wanted, each thing made by the town's own makers and stood the town's
 * own way: three rows of barrels to be driven along at three speeds, a stone lantern, a fence across the way, one of
 * each small thing in a line, a shop with its goods under its lean-to to swing a tail along, a shed, and a second shop
 * to knock a post out of. It is also where anyone can go to see what a thing looks like broken.
 *
 * The car drives north in it (toward -z). `spots` says where everything is.
 */
export interface ProvingPlan extends TownPlan {
  spots: {
    /** The three rows of barrels: each runs north from `from` to `to` along its own x. */
    rows: Array<{ x: number; from: number; to: number; barrels: number }>;
    lantern: { x: number; z: number };
    /** The fence runs east and west across the way, from x0 to x1. */
    fence: { x0: number; x1: number; z: number };
    /** A barrel by itself, to be nudged. */
    alone: { x: number; z: number };
    /** One of each thing, in a line running north: what it is and where. */
    line: Array<{ what: string; x: number; z: number }>;
    /** The shop whose front the car is driven along: the line of its posts, and where its front begins and ends. */
    stall: { posts: number; from: number; to: number; wall: number };
    shed: { x: number; z: number; front: number };
    /** The second shop, which faces the car: where its posts stand, and the middle of the paper screens in its front wall. */
    shop: { posts: Array<{ x: number; z: number }>; paper: { x: number; z: number; wide: number } };
  };
}

export function buildProving(builder: TownBuilder, cells = 256): ProvingPlan {
  const posts: TownPlan['posts'] = [];
  const here = new THREE.Matrix4();
  const at = (x: number, z: number, angle = 0) => here.makeRotationY(angle).setPosition(x, 0, z).clone();
  /** Stand one thing that can break, on a circle of its own (or, if it is slight, on none). */
  const stand = (x: number, z: number, radius: number, make: (place: THREE.Matrix4) => void, turn = 0, slight = false) => {
    const place = at(x, z, turn);
    builder.things.one(
      () => {
        make(place);
        if (!slight) posts.push({ x, z, radius });
      },
      { at: place, radius, claims: posts }
    );
  };

  // ---- Three rows of six barrels, each to be driven along once.
  const rows = [-40, -34, -28].map((x) => {
    for (let k = 0; k < 6; k++) stand(x, -6 - k * 0.76, 0.34, (place) => barrel(builder, place, k % 3 !== 1));
    return { x, from: -6, to: -6 - 5 * 0.76, barrels: 6 };
  });
  // ---- Stone, which does not break.
  const lantern = { x: -22, z: -8 };
  stoneLantern(builder, at(lantern.x, lantern.z), posts);
  // ---- A fence across the way.
  const across = { x0: -18, x1: -7.6, z: -8 };
  fence(builder, at((across.x0 + across.x1) / 2, across.z), across.x1 - across.x0, posts);
  // ---- A barrel by itself.
  const alone = { x: -2, z: -8 };
  stand(alone.x, alone.z, 0.34, (place) => barrel(builder, place));

  // ---- One of each, in a line.
  const line: ProvingPlan['spots']['line'] = [];
  let z = 8;
  const next = (what: string, radius: number, make: (place: THREE.Matrix4) => void, turn = 0, slight = false, room = 4) => {
    stand(6, z, radius, make, turn, slight);
    line.push({ what, x: 6, z });
    z -= room;
  };
  next('barrel', 0.34, (place) => barrel(builder, place));
  next('rain barrel', 0.4, (place) => rainBarrel(builder, place));
  next('tub', 0.46, (place) => tub(builder, place));
  next('casks', 0.8, (place) => casks(builder, place));
  next('bales', 0.9, (place) => bales(builder, place, 5), Math.PI / 2);
  next('crates', 0.9, (place) => crates(builder, place), 0.3);
  next('firewood', 0.8, (place) => firewood(builder, within(place, 0, -0.2)), Math.PI);
  // (A cart keeps the car out with a circle of its own making.)
  builder.things.one(() => handcart(builder, at(6, z - 0.4, 0.5), 'bales', posts), { at: at(6, z - 0.4, 0.5), radius: 1.2, claims: posts });
  line.push({ what: 'handcart', x: 6, z: z - 0.4 });
  z -= 5.5;
  next('straw stack', 1, (place) => strawStack(builder, place, 1.15, 1.9), 0, false, 4.5);
  next('trough', 0.8, (place) => trough(builder, place), 0.2);
  next('bench', 0.9, (place) => bench(builder, place), 0.4);
  next('pot', 0.21, (place) => pottedPine(builder, place), 0, false, 2.5);
  next('bucket', 0.17, (place) => bucket(builder, place, true), 0, true, 2.5);
  next('broom', 0.14, (place) => broom(builder, place), 0, true, 2.5);
  next('ladder', 0.45, (place) => ladder(builder, place, 2.6), Math.PI, false, 3);
  builder.things.one(() => banner(builder, at(6, z), PERSIMMON, INDIGO, 1), { at: at(6, z), radius: 0.12, slight: true });
  line.push({ what: 'banner', x: 6, z });
  z -= 5;
  builder.things.one(() => teaSeat(builder, at(6, z, 0.3), posts), { at: at(6, z, 0.3), radius: 1.1, claims: posts });
  line.push({ what: 'tea seat', x: 6, z });

  // ---- Buildings: a shop that looks west at the way past it, a shed, and a shop that looks south at the car.
  const ground = townGround(builder.footprints, [], posts);
  const shop = (cloth: number, front: BuildingSpec['front']): BuildingSpec => ({ name: 'shop', front, side: ['plaster', 'lattice', 'plaster:1'], roof: 'gable', pitch: 37, overhang: 0.75, roofTone: 1, awning: { cloth }, lantern: true });
  const stallPrint = builder.building(shop(INDIGO, ['door', 'shoji', 'plaster:3']), 20.5, -10, -Math.PI / 2);
  dress(builder, at(stallPrint.x, stallPrint.z, stallPrint.angle), stallPrint, ground, { goods: 0.2, side: 1, count: 3, turns: [], banner: MADDER });
  const stallFront = stallPrint.front!;
  const stallLean = stallFront.leanTo!;
  const stall = { posts: 20.5 - stallFront.d / 2 - stallLean.line, from: -10 + stallFront.w / 2, to: -10 - stallFront.w / 2, wall: 20.5 - stallFront.d / 2 };

  const shedPrint = builder.building({ name: 'shed', front: ['door'], side: ['plaster'], roof: 'pyramid', pitch: 44, overhang: 0.6, roofTone: 1 }, 31, -10, 0);
  {
    // Firewood along one side of it and a ladder against the other, which go when it does.
    const m = at(shedPrint.x, shedPrint.z, 0);
    const half = shedPrint.front!.w / 2;
    for (const s of [-1, 1]) {
      const place = within(m, s * half, 0, (s * Math.PI) / 2);
      const spot = new THREE.Vector3(0, 0, 0.45).applyMatrix4(place);
      builder.things.one(
        () => {
          if (s < 0) firewood(builder, place, 1.4, 0.7);
          else ladder(builder, place, 2.5);
          posts.push({ x: spot.x, z: spot.z, radius: 0.4 });
        },
        { at: place, out: 0.45, radius: 0.4, claims: posts, of: shedPrint.thing }
      );
    }
  }
  const shed = { x: 31, z: -10, front: -10 + shedPrint.halfD };

  const facing = builder.building(shop(MOSS, ['shoji', 'door']), 42, -12, 0);
  dress(builder, at(facing.x, facing.z, 0), facing, ground, { goods: 0.4, side: -1, count: 0, turns: [] });
  const lean = facing.front!.leanTo!;
  const facingPosts = lean.posts.map((x) => ({ x: 42 + x, z: -12 + facing.front!.d / 2 + lean.line }));
  const screens = facing.front!.bays.find((bay) => bay.kind === 'shoji')!;
  const paper = { x: 42 + screens.x, z: -12 + facing.front!.d / 2, wide: screens.width };

  // ---- The valley: flat, with a road up the middle that goes nowhere, and trodden earth under everything.
  const roads: TownPlan['roads'] = [{ points: [{ x: -52, z: 60 }, { x: -52, z: -60 }], width: 5 }];
  const yards: TownPlan['yards'] = [{ x: 2, z: -10, halfX: 54, halfZ: 44 }];
  const middle = { x: 0, z: 0 };
  const size = 520;
  const land = new Land({ x: middle.x, z: middle.z, size, cells, flat: { x0: -90, x1: 90, z0: -90, z1: 80 }, roads: [], seed: 5 });
  return {
    footprints: builder.footprints,
    posts,
    roads,
    yards,
    trees: [],
    start: { x: -2, z: 24, heading: 0 },
    limits: { minX: middle.x - size * 0.42, maxX: middle.x + size * 0.42, minZ: middle.z - size * 0.42, maxZ: middle.z + size * 0.42 },
    middle,
    size,
    land,
    spots: { rows, lantern, fence: across, alone, line, stall, shed, shop: { posts: facingPosts, paper } },
  };
}
