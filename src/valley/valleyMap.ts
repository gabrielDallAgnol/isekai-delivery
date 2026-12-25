import type { LabDrive } from '../car/labDrive';
import type { ValleyLand } from './valleyLand';

export interface ValleyMapAsks {
  land: ValleyLand;
  drive: LabDrive;
  base: string;
  /** Put the car somewhere, facing a way (radians, as LabDrive.heading: 0 is north, growing to the left). */
  go(x: number, z: number, heading: number): void;
}
export interface ValleyMap {
  /** The small map in the corner. */
  el: HTMLElement;
  /** Whether the large one is open (the car should stand still meanwhile). */
  readonly open: boolean;
  show(open: boolean): void;
  update(dt: number): void;
}
/** Where the car is, and a way to be somewhere else. (A stub until it is written.) */
export function makeValleyMap(_: ValleyMapAsks): ValleyMap {
  return { el: document.createElement('div'), open: false, show: () => {}, update: () => {} };
}
