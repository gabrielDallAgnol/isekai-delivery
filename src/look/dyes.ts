import * as THREE from 'three';

/** Not a dye, but asked for like one: a blind of reeds, which is woven and lets some of the light through as cloth does. */
export const REEDS = 0xe3c07c;

/** Cloth as it comes from the loom. */
const UNBLEACHED = new THREE.Color(0xb7a48c);

/**
 * What a dye looks like once it is in cloth. Straight from the pot every one of them is too loud beside old wood, so each is taken
 * a good way toward unbleached cloth. But not indigo: brown mixed into blue is lilac, and the sun and the evening, which are
 * both warm, made violet of it. A blue keeps nearly all of itself, and has the green in it that real indigo has.
 */
export function inCloth(dye: THREE.ColorRepresentation): THREE.Color {
  const c = new THREE.Color(dye);
  const blue = Math.min(1, Math.max(0, (c.b - c.r) / Math.max(c.b, 1e-4)));
  c.lerp(UNBLEACHED, 0.28 * (1 - 0.86 * blue));
  c.g += (Math.max(c.g, 0.24 * c.b) - c.g) * blue;
  c.b *= 1 - 0.42 * blue;
  return c;
}
