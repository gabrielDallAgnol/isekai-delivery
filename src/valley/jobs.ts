import type * as THREE from 'three';
import type { LabDrive } from '../car/labDrive';
import type { Broke } from './dressing';
import type { Lot } from './housesPlan';
import type { ValleyLand } from './valleyLand';

/** What the jobs are given by the page. */
export interface JobsAsks {
  land: ValleyLand;
  lots: Lot[];
  drive: LabDrive;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  base: string;
  light: boolean;
  /** The car's own group: a load is tied on its roof. */
  car: THREE.Group;
  /** Show a place on both maps, or nothing. */
  mark(at: { x: number; z: number; title: string } | null): void;
  /** Send the hour toward the evening or the day. */
  evening(on: boolean): void;
  /** Put the car somewhere. */
  go(x: number, z: number, heading: number): void;
}
export interface Jobs {
  /** Whether a card is open that the world should wait behind. */
  readonly open: boolean;
  /** Open or close the list of jobs. */
  show(open: boolean): void;
  /** Round each small step of the car, which is where a knock is felt. */
  stepped(dt: number): void;
  /** Once a frame. */
  update(dt: number): void;
  broke(what: Broke): void;
  /** For run files. */
  state(): Record<string, unknown>;
}

/** (Being built.) */
export function makeJobs(_asks: JobsAsks): Jobs {
  return { open: false, show() {}, stepped() {}, update() {}, broke() {}, state: () => ({}) };
}
