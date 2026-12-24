import type * as THREE from 'three';
import type { LabDrive } from './labDrive';

/**
 * Put a car's group where the drive says the car is: its place, the height of the ground under it, the way it faces,
 * and how the ground tips it. On flat ground this is only the place and the heading.
 */
export function poseCar(group: THREE.Object3D, drive: LabDrive): void {
  group.position.set(drive.x, drive.y, drive.z);
  // (The heading first, then nose up or down, then the lean to one side, each about the car's own axes.)
  group.rotation.set(drive.pitch, drive.heading, drive.roll, 'YXZ');
}
