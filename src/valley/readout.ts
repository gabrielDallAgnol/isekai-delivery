import type * as THREE from 'three';
import type { LabDrive } from '../car/labDrive';
import type { ValleyPart } from './part';
import type { ValleyLand } from './valleyLand';

export interface ReadoutAsks {
  renderer: THREE.WebGLRenderer;
  land: ValleyLand;
  drive: LabDrive;
  parts: ValleyPart[];
  light: boolean;
}
export interface Readout {
  el: HTMLElement;
  /** Once a frame: how long since the last one, and how much of it was the page's own work, milliseconds. */
  frame(between: number, work: number): void;
  state(): Record<string, unknown>;
}
/** Frames a second and what they cost. (A stub until it is written.) */
export function makeReadout(_: ReadoutAsks): Readout {
  return { el: document.createElement('div'), frame: () => {}, state: () => ({}) };
}
