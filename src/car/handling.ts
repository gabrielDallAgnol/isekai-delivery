import type { LabDrive } from './labDrive';

/**
 * Which handling the player has chosen: street, called easy here and in what is saved (fast, the car holds its line,
 * and a slide is started with the handbrake), or drift (firm steering with the throttle down is a slide). Street unless he has said otherwise, in the address
 * (`&handling=drift`) or with the button, which is remembered.
 *
 * And a try-out: street with no limit (`&handling=free`), where the tail held out too far is lost (`LabDrive.spins`).
 */
const KEPT = 'handling';
export type Handling = 'easy' | 'free' | 'drift';

export function chosenHandling(asks: URLSearchParams): boolean {
  const said = asks.get('handling');
  if (said) return said !== 'drift';
  try {
    return localStorage.getItem(KEPT) !== 'drift';
  } catch {
    return true;
  }
}

/** Whether street handling is to be without its limit. */
export function chosenSpins(asks: URLSearchParams): boolean {
  const said = asks.get('handling');
  if (said) return said === 'free';
  try {
    return localStorage.getItem(KEPT) === 'free';
  } catch {
    return false;
  }
}

/** Change it, and remember. */
export function setHandling(drive: LabDrive, to: Handling): void {
  drive.easy = to !== 'drift';
  drive.spins = to === 'free';
  try {
    localStorage.setItem(KEPT, to);
  } catch {
    // (Nothing kept: it lasts the visit.)
  }
}
