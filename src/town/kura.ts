import * as THREE from 'three';
import type { Frontage, TownBuilder } from './builder';

/**
 * A storehouse dressed as a kura: the fireproof store behind a merchant's house, and the brightest thing in a town
 * of timber and straw. Its walls are thick white plaster from the ground to the eaves with no timber showing, its
 * foot is faced with dark tiles against the rain's splash, and its only windows are small and high, each with a pair
 * of thick plaster shutters standing open. The walls are the owner's own plaster bays, made pale (bays.ts); what is
 * added here is flat colour and an ink line, as the town's small things are.
 */

/** The white of a kura's plaster: a little warm, as lime is. */
export const KURA_WHITE = 0xefeae0;
/** The dark tiles round its foot, and the dark of a window. */
const BASE = 0x3f434c;
const HOLE = 0x2a2623;

export function dressKura(b: TownBuilder, at: THREE.Matrix4, w: number, d: number, h: number, bays: Frontage['bays']): void {
  const white = b.flat(KURA_WHITE, 0.05, 0.2);
  const dark = b.flat(BASE, 0.06, 0.1);
  const hole = b.flat(HOLE, 0);
  const proud = 0.08;
  const high = Math.min(1.05, h * 0.27);
  // The dark foot, all the way round but for the doorway, and a band of plaster along its top.
  const foot = (x0: number, x1: number, z: number, along: boolean) => {
    const long = x1 - x0;
    if (long < 0.2) return;
    const mid = (x0 + x1) / 2;
    if (along) {
      b.box(dark, at, long, high, proud * 2, mid, 0, z, 0.03);
      b.box(white, at, long + 0.04, 0.09, proud * 2 + 0.06, mid, high, z);
    } else {
      b.box(dark, at, proud * 2, high, long, z, 0, mid, 0.03);
      b.box(white, at, proud * 2 + 0.06, 0.09, long + 0.04, z, high, mid);
    }
  };
  const door = bays.find((bay) => bay.kind === 'door');
  if (door) {
    foot(-w / 2 - proud, door.x - door.width / 2 - 0.12, d / 2, true);
    foot(door.x + door.width / 2 + 0.12, w / 2 + proud, d / 2, true);
  } else foot(-w / 2 - proud, w / 2 + proud, d / 2, true);
  foot(-w / 2 - proud, w / 2 + proud, -d / 2, true);
  foot(-d / 2, d / 2, -w / 2, false);
  foot(-d / 2, d / 2, w / 2, false);
  // A small window high in each end and in the back: a deep plaster frame, the dark inside, and two shutters open.
  const y = h * 0.66;
  const window = (x: number, z: number, turn: number) => {
    const place = at.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z));
    b.box(white, place, 0.96, 0.84, 0.2, 0, y - 0.42, 0, 0.03);
    b.box(hole, place, 0.5, 0.48, 0.24, 0, y - 0.24, 0);
    for (const s of [1, -1]) {
      // (Each shutter is a slab as thick as the wall, swung out on its hinges.)
      const slab = new THREE.BoxGeometry(0.3, 0.52, 0.1);
      slab.translate(s * 0.15, 0, 0);
      slab.rotateY(-s * 0.95);
      slab.translate(s * 0.27, y, 0.12);
      b.add(slab, white, place, 0.03);
    }
    // A little hood of dark tile over it.
    const hood = new THREE.BoxGeometry(1.1, 0.07, 0.34);
    hood.rotateX(0.3);
    hood.translate(0, y + 0.47, 0.16);
    b.add(hood, dark, place, 0.03);
  };
  window(w / 2, 0, Math.PI / 2);
  window(-w / 2, 0, -Math.PI / 2);
  window(0, -d / 2, Math.PI);
}
