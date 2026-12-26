/**
 * THE GAME AS A THING ON THE PHONE and not only a page in a browser: the full screen, the picture on the home screen, and
 * playing without the net (scripts/worker/on.js). Everything here asks first whether it may, and does nothing where it may
 * not: in another site's frame, on a file server, in a browser that knows nothing of it. docs/keep.md says how it all goes.
 */
/** In another site's page, or in one that keeps us apart from our own address. */
export const isFramed = (() => {
  try {
    return self !== top || self.origin === 'null';
  } catch {
    return true;
  }
})();
/** Opened from the home screen, with nothing of a browser round it. */
export const standsAlone = (): boolean => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenElement ? true : !!(navigator as { standalone?: boolean }).standalone;
/** An iPhone or an iPad, which says that it is a Mac, but has fingers on it. */
export const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Whoever shows any of this is told when it has changed. */
const listeners = new Set<() => void>();
export const onHomeScreen = (then: () => void): void => void listeners.add(then);
const changed = () => listeners.forEach((then) => then());

// ---- The full screen.
export const mayFill = (): boolean => !!document.fullscreenEnabled && !standsAlone();
export const isFull = (): boolean => !!document.fullscreenElement;
/** (Only from a press: a browser lets no page take the screen by itself.) */
export async function fill(on: boolean): Promise<boolean> {
  try {
    if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    else if (isFull()) await document.exitFullscreen();
    return true;
  } catch {
    return false;
  }
}

// ---- The home screen.
/** Chrome and its like offer it by an event that comes once, early on, and is of use later. */
let offer: (Event & { prompt(): Promise<{ outcome: string }> }) | null = null;
export const mayPut = (): boolean => !!offer;
export async function putThere(): Promise<boolean> {
  const { outcome } = (await offer?.prompt()) ?? { outcome: 'no' };
  offer = null;
  changed();
  return outcome === 'accepted';
}
/**
 * An iPhone opens a page from the home screen on plain white, unless there is a picture as large as its screen to the dot. It
 * is painted here for the very phone, when he is about to put the page there: the garage's dark, and the game's icon.
 */
export async function firstPictureForApple(): Promise<void> {
  if (!isApple || document.querySelector('link[rel=apple-touch-startup-image]')) return;
  const icon = document.querySelector<HTMLLinkElement>('link[rel=apple-touch-icon]');
  if (!icon) return;
  const picture = new Image();
  picture.src = icon.href;
  await picture.decode().catch(() => {});
  const [short, long] = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)];
  for (const [w, h, way] of [[short, long, 'portrait'], [long, short, 'landscape']] as const) {
    const fine = devicePixelRatio || 1;
    const page = Object.assign(document.createElement('canvas'), { width: w * fine, height: h * fine });
    const g = page.getContext('2d')!;
    g.fillStyle = '#1a120e';
    g.fillRect(0, 0, page.width, page.height);
    const side = 120 * fine;
    g.beginPath();
    g.roundRect((page.width - side) / 2, (page.height - side) / 2, side, side, side * 0.2);
    g.clip();
    if (picture.naturalWidth) g.drawImage(picture, (page.width - side) / 2, (page.height - side) / 2, side, side);
    document.head.append(Object.assign(document.createElement('link'), { rel: 'apple-touch-startup-image', media: `(orientation: ${way})`, href: page.toDataURL('image/png') }));
  }
}

// ---- Without the net.
/** The list of files that belongs to this page, which is also the name of its version (scripts/portable.mjs). */
const mine = document.querySelector<HTMLMetaElement>('meta[name=files]')?.content;
const folder = new URL('./', location.href).pathname;
/**
 * Not in a frame, and not where the page lies at the very top of an address: that is a file server for trying a build, and a
 * worker there would go on answering for whatever that address shows next.
 */
const mayWork = (): boolean => import.meta.env.VITE_OFFLINE === 'on' && !!mine && !isFramed && isSecureContext && 'serviceWorker' in navigator && folder !== '/';
/** After so long out of sight it is asked again whether there is a newer game, ms: a page on the home screen may stay open for weeks. */
const STALE = 30 * 60_000;
/** How far it is: `no` where it cannot be, `full` where the phone has no room for it. */
export const offline: { is: 'no' | 'waits' | 'coming' | 'full' | 'whole'; share: number; newer: boolean } = { is: mayWork() ? 'waits' : 'no', share: 0, newer: false };

function heard({ data }: MessageEvent): void {
  const said = (data as { offline?: { kept?: number; of?: number; whole?: string; failed?: string } } | null)?.offline;
  if (!said) return;
  if (said.whole) {
    offline.is = 'whole';
    // (What is kept now is another version than the one that is being played: it opens the next time. But if this round came to
    // nothing, what is kept is from before, and this page itself may be the newer one.)
    if (!said.failed) offline.newer = said.whole !== mine;
  } else if (said.kept) [offline.is, offline.share] = ['coming', said.kept / said.of!];
  else if (said.failed) offline.is = said.failed === 'room' ? 'full' : 'waits';
  changed();
}
/** To be called once the garage is up and the net has nothing more to do for it. */
export async function keepOffline(): Promise<void> {
  try {
    if (import.meta.env.VITE_OFFLINE === 'off' && !isFramed && 'serviceWorker' in navigator) {
      // (Switched off. The worker is told so by its own file as well: this is only sooner.)
      for (const one of await navigator.serviceWorker.getRegistrations()) if (new URL(one.scope).pathname === folder) await one.unregister();
      return;
    }
    if (!mayWork()) return;
    navigator.serviceWorker.addEventListener('message', heard);
    navigator.serviceWorker.startMessages();
    await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    let asked = -Infinity;
    const ask = async () => {
      asked = performance.now();
      (await navigator.serviceWorker.ready).active?.postMessage({ do: 'keep' });
    };
    await ask();
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && performance.now() - asked > STALE && void ask());
    // (The line may have been gone the first time.)
    addEventListener('online', () => offline.is !== 'whole' && void ask());
  } catch (error) {
    // (A browser may refuse, in a private window for one. The game is played with the net, then.)
    offline.is = 'no';
    console.info('The game is not kept for playing without the net.', error);
  }
}
/** Whether the site has another version than this page: its files are gone then, and what was not fetched yet will not come. */
export async function isOutdated(): Promise<boolean> {
  try {
    const now = /<meta name="files" content="([^"]+)"/.exec(await (await fetch(location.href, { cache: 'no-cache' })).text())?.[1];
    return !!now && !!mine && now !== mine;
  } catch {
    return false;
  }
}

/** What has to be done before anything else of the game: see each. */
export function watchHomeScreen(): void {
  // (As long as this page lives it says which version it is, and nobody throws that one's files away.)
  if (mayWork()) navigator.locks?.request(`isekai-delivery ${folder} ${mine}`, { mode: 'shared' }, () => new Promise(() => {})).catch(() => {});
  // (Only the first of all scripts is early enough to hear it.)
  addEventListener('beforeinstallprompt', (e) => (e.preventDefault(), (offer = e as typeof offer), changed()));
  addEventListener('appinstalled', () => ((offer = null), changed()));
  document.addEventListener('fullscreenchange', changed);
}
