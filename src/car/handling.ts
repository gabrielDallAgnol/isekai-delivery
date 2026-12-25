import type { LabDrive } from './labDrive';

/**
 * Which handling the player has chosen: street, called easy here and in what is saved (fast, the car holds its line,
 * and a slide is started with the handbrake), or drift (firm steering with the throttle down is a slide). Street unless he has said otherwise, in the address
 * (`&handling=drift`) or with the button, which is remembered.
 */
const KEPT = 'handling';

export function chosenHandling(asks: URLSearchParams): boolean {
  const said = asks.get('handling');
  if (said) return said !== 'drift';
  try {
    return localStorage.getItem(KEPT) !== 'drift';
  } catch {
    return true;
  }
}

/** Change it, and remember. */
export function setHandling(drive: LabDrive, easy: boolean): void {
  drive.easy = easy;
  try {
    localStorage.setItem(KEPT, easy ? 'easy' : 'drift');
  } catch {
    // (Nothing kept: it lasts the visit.)
  }
}
