/**
 * The one page. There is no game yet: it shows one lab or another.
 *
 *   ?town             the town made from the painted house's parts (the page with no switch shows this)
 *   ?pass             a real mountain pass: the real road and the real land (docs/real-pass.md)
 *   ?house            the house look test (docs/house-look-test.md); ?house=scene starts in the painted scene
 *   ?garage           the garage: jobs, a delivery, parts, looks, decoration (docs/garage.md)
 *   ?people           the people's sheets, drawn or stand-in, as the town will show them (docs/people.md)
 *
 * A lab can also be named after a # (the page's address may keep nothing else where it is hosted), and the buttons
 * that change lab remember the choice for the visit.
 */
const asks = new URLSearchParams(location.search);
const LABS = ['town', 'pass', 'house', 'garage', 'people'] as const;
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
  return named ?? LABS.find((lab) => lab === import.meta.env.VITE_LAB) ?? 'town';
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
  if (chosen() === 'house') {
    const { startHouseLab } = await import('./labs/houseLab');
    await startHouseLab(asks, change);
  } else if (chosen() === 'garage') {
    const { startGarageLab } = await import('./labs/garageLab');
    await startGarageLab(asks);
  } else if (chosen() === 'people') {
    const { startPeopleLab } = await import('./labs/peopleLab');
    await startPeopleLab(asks);
  } else {
    const { startTownLab } = await import('./labs/townLab');
    await startTownLab(asks, change, chosen() === 'pass' ? 'pass' : 'town');
  }
  document.getElementById('loading')?.remove();
}

start().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = `It did not start: ${err instanceof Error ? err.message : String(err)}`;
});
