import type * as THREE from 'three';

export interface Steady {
  /** Once a frame: how long since the last one, milliseconds. True when the picture's size was changed. */
  frame(between: number): boolean;
  /** How sharp the picture is now, as pixels to one of the page's. */
  readonly ratio: number;
  /** Off keeps the sharpest. */
  on: boolean;
}
/** Keeps the frames coming by drawing a smaller picture when they are slow. (A stub until it is written.) */
export function makeSteady(renderer: THREE.WebGLRenderer, _light: boolean): Steady {
  return { frame: () => false, ratio: renderer.getPixelRatio(), on: true };
}
