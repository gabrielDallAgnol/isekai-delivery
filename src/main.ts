/**
 * The one page. A switch in the address says what it shows; there is no game yet, so with no switch it shows the
 * house look test.
 *
 *   ?house            the house look test (docs/house-look-test.md); ?house=scene starts in the painted scene
 */
const asks = new URLSearchParams(location.search);

async function start(): Promise<void> {
  const { startHouseLab } = await import('./labs/houseLab');
  await startHouseLab(asks);
  document.getElementById('loading')?.remove();
}

start().catch((err) => {
  console.error(err);
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = `It did not start: ${err instanceof Error ? err.message : String(err)}`;
});
