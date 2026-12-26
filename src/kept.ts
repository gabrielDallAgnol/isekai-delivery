/**
 * The game may be open twice, in two of the browser's pages, and both keep what they know under the same names. A page
 * that went on with what it had read an hour ago would write that over whatever the other one has earned since. So each
 * hears of it when another has written, and reads it again.
 *
 * A page that is out of sight is told of nothing on some phones: it looks for itself when it comes back.
 */
export function heardOf(name: string, again: () => void): void {
  const now = (): string | null => {
    try {
      // (An empty text is no news: it only says that there was no room here, safe.ts.)
      return localStorage.getItem(name) || null;
    } catch {
      // (A browser that keeps nothing has nothing to tell either.)
      return null;
    }
  };
  // (Nobody writes to it here while the page is away, so what differs when it is back is another's.)
  let left: string | null = null;
  addEventListener('storage', (e) => {
    if (e.key === name && e.newValue) (left = e.newValue), again();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') left = now();
    else if (now() !== null && now() !== left) again();
  });
}
