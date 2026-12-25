/**
 * The one page. With no switch in its address it is THE GAME: the garage, which is home, and through its roller
 * door the whole valley (docs/garage.md, "One world"). The garage's page simply is the game, so `?garage` and no
 * switch at all open the same thing. The other switches are labs, for trying one thing at a time.
 *
 *   (no switch)       the game: the garage, and through its door the world
 *   ?garage           the same
 *   ?town             the town and the valley on their own, with a lab's buttons (docs/town.md)
 *   ?pass             a real mountain pass: the real road and the real land (docs/real-pass.md)
 *   ?house            the house look test (docs/house-look-test.md); ?house=scene starts in the painted scene
 *   ?valley           the whole valley to come, bare: every road of the map, to be driven (docs/valley-plan.md, step 1)
 *   ?choose           asks which of the two to play, the valley or the game, for whoever is handed one page to try both
 *   ?bench            the test bench: what the car, its parts and the jobs come to, measured (docs/bench.md)
 *   ?flat             empty ground and a car made of boxes, nothing loaded: to feel and to test the driving by itself
 *   ?people           the people's sheets, drawn or stand-in, as the town will show them (docs/people.md)
 *
 * A lab can also be named after a # (the page's address may keep nothing else where it is hosted), and the buttons
 * that change lab remember the choice for the visit.
 */
const asks = new URLSearchParams(location.search);
const LABS = ['town', 'pass', 'house', 'garage', 'people', 'valley', 'bench', 'flat', 'choose'] as const;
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

/** Two large buttons, and the one that is pressed. (To come back to them, the page is opened again.) */
function choose(): Promise<Lab> {
  const loading = document.getElementById('loading')!;
  loading.remove();
  const face = document.createElement('div');
  face.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;box-sizing:border-box;background:#1d2230;color:#f1e7ca;font:16px/1.35 ui-sans-serif,system-ui,sans-serif;text-align:center';
  const title = Object.assign(document.createElement('div'), { textContent: 'What would you like to play?' });
  title.style.cssText = 'font-size:20px;font-weight:700';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:14px;justify-content:center';
  face.append(title, row);
  return new Promise((done) => {
    for (const [lab, name, says, colour] of [['valley', 'The new valley', 'The whole map, with its first finished stretch and five deliveries', '#c8412f'], ['garage', 'The game', 'The garage, the parts, the pass and the town', '#34466b']] as const) {
      const b = document.createElement('button');
      b.style.cssText = `width:min(300px,86vw);min-height:110px;padding:14px 18px;border:0;border-radius:12px;background:${colour};color:#fff6e2;font:inherit;cursor:pointer;touch-action:manipulation`;
      for (const [words, style] of [[name, 'font-size:22px;font-weight:800;margin-bottom:5px'], [says, '']]) {
        const line = Object.assign(document.createElement('div'), { textContent: words });
        line.style.cssText = style;
        b.append(line);
      }
      b.onclick = () => {
        face.remove();
        document.body.append(loading);
        done(lab);
      };
      row.append(b);
    }
    document.body.append(face);
  });
}

async function start(): Promise<void> {
  const lab = chosen() === 'choose' ? await choose() : chosen();
  if (lab === 'house') {
    const { startHouseLab } = await import('./labs/houseLab');
    await startHouseLab(asks, change);
  } else if (lab === 'garage') {
    const { startGarageLab } = await import('./labs/garageLab');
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
  if (loading) loading.textContent = `It did not start: ${err instanceof Error ? err.message : String(err)}`;
});
