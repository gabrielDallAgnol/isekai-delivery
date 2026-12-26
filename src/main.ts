/**
 * The one page. With no switch in its address it is THE GAME: the garage, which is home, and through its roller
 * door the whole valley (docs/garage.md, "The door opens on the new valley"). The garage's page simply is the game, so `?garage` and no
 * switch at all open the same thing. The other switches are labs, for trying one thing at a time.
 *
 *   (no switch)       the game: the garage, and through its door the valley
 *   ?world=town       the same garage with the town of before outside, its people, their errands and the watch
 *   ?garage           the same
 *   ?town             the town and the valley on their own, with a lab's buttons (docs/town.md)
 *   ?pass             a real mountain pass: the real road and the real land (docs/real-pass.md)
 *   ?house            the house look test (docs/house-look-test.md); ?house=scene starts in the painted scene
 *   ?valley           the valley with no garage: every road of the map, to be driven (docs/valley-plan.md)
 *   ?bench            the test bench: what the car, its parts and the jobs come to, measured (docs/bench.md)
 *   ?flat             empty ground and a car made of boxes, nothing loaded: to feel and to test the driving by itself
 *   ?people           the people's sheets, drawn or stand-in, as the town will show them (docs/people.md)
 *
 * A lab can also be named after a # (the page's address may keep nothing else where it is hosted), and the buttons
 * that change lab remember the choice for the visit.
 */
import { watchHomeScreen } from './homeScreen';
import { isLight } from './input';
import { openSafe } from './safe';
import { startHelpers } from './valley/helperStart';

const asks = new URLSearchParams(location.search);
const LABS = ['town', 'pass', 'house', 'garage', 'people', 'valley', 'bench', 'flat'] as const;
type Lab = (typeof LABS)[number];

function remembered(): string | null {
  try {
    return sessionStorage.getItem('lab');
  } catch {
    return null;
  }
}

function chosen(): Lab {
  const named = LABS.find((lab) => asks.has(lab)) ?? LABS.find((lab) => location.hash === `#${lab}`) ?? LABS.find((lab) => remembered() === lab);
  // (A build can be made to open another lab by itself, for a host that keeps no switches: scripts/portable.mjs.)
  return named ?? LABS.find((lab) => lab === import.meta.env.VITE_LAB) ?? 'garage';
}

/** Change lab: the page is started again, which is the one sure way to let go of everything the last lab made. */
function change(lab: string): void {
  try {
    sessionStorage.setItem('lab', lab);
  } catch {
    // (Nothing kept: the # still says which.)
  }
  const url = new URL(location.href);
  for (const each of LABS) url.searchParams.delete(each);
  url.hash = lab;
  location.replace(url.href);
  location.reload();
}

async function start(): Promise<void> {
  const lab = chosen();
  watchHomeScreen();
  // (Before anything else: what the valley needs is worked out beside the page while the page itself is still arriving. `&alone`: without helpers.)
  if ((lab === 'valley' || (lab === 'garage' && asks.get('world') !== 'town')) && !asks.has('alone')) startHelpers(isLight(asks), lab === 'garage');
  if (lab === 'house') {
    const { startHouseLab } = await import('./labs/houseLab');
    await startHouseLab(asks, change);
  } else if (lab === 'garage') {
    // (The save is looked after while the garage's code is still coming: safe.ts.)
    const [{ startGarageLab }] = await Promise.all([import('./labs/garageLab'), openSafe()]);
    await startGarageLab(asks);
  } else if (lab === 'people') {
    const { startPeopleLab } = await import('./labs/peopleLab');
    await startPeopleLab(asks);
  } else if (lab === 'valley') {
    const { startValleyLab } = await import('./labs/valleyLab');
    await startValleyLab(asks);
  } else if (lab === 'flat') {
    const { startFlatLab } = await import('./labs/flatLab');
    startFlatLab(asks);
  } else if (lab === 'bench') {
    const { startBenchLab } = await import('./labs/benchLab');
    startBenchLab();
  } else {
    const { startTownLab } = await import('./labs/townLab');
    await startTownLab(asks, change, lab === 'pass' ? 'pass' : 'town');
  }
  document.getElementById('loading')?.remove();
}

start().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading');
  if (!loading) return;
  // (Opened from the home screen there is no button of a browser to load it again: so a tap anywhere does.)
  loading.style.cssText = 'white-space:pre-line;text-align:center;overflow-wrap:anywhere;padding:0 24px';
  loading.textContent = `The game did not start. Tap to try again.\n\n${err instanceof Error ? err.message : String(err)}`;
  loading.onclick = () => location.reload();
});
