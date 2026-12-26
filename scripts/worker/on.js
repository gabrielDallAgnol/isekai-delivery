/**
 * THE GAME WITHOUT THE NET. This file is put beside the page as `sw.js` by `npm run build:portable` and is run by the browser
 * as a service worker: it stands between the page and the net. How it goes, how to look at it and how to switch it off for
 * good: docs/keep.md.
 *
 * WHY IT CANNOT MIX TWO VERSIONS. Every file the game asks for has what is in it as a part of its name (`valley-qtGS8.js`), so
 * another version of it is another file. The one thing without such a name is the page itself, which names all the others.
 * So a page and its files belong together whoever hands them out, this worker or the net, and this worker needs to know
 * nothing about versions while the game is played.
 *
 *   the page     asked from the net first. If that has not answered after WAIT, or answers with nonsense, the kept one opens
 *   a file       the kept one, or else the net
 *   to keep      only when the page says so, with the garage up: the net's page is read, the files it names are fetched one
 *                after another, each checked against its sum, and only when all are there is that page the one that opens
 *                without the net
 *   thrown away  whatever neither the kept page nor any page that is still open somewhere has need of, and only then
 */
const HOME = self.registration.scope;
// (Other pages of the same owner lie under the same address and see the same store.)
const NAME = `isekai-delivery ${new URL(HOME).pathname}`;
const FILES = `${NAME} files`;
const PAGE = `${NAME} page`;
/** How long the net has to answer for the page, ms, when there is a kept one to open instead. */
const WAIT = 3000;
/** Between two files that are fetched to be kept, ms: the game goes before. */
const BREATH = 60;
/** What a page has in it that is ours: the name of the list of its files. */
const listIn = (html) => /<meta name="files" content="(files\.[0-9a-f]+\.json)"/.exec(html)?.[1];

// (It takes over from an older one at once, and that harms nobody: see above.)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !request.url.startsWith(HOME) || request.headers.has('range')) return;
  const name = url.pathname.slice(new URL(HOME).pathname.length);
  if (request.mode === 'navigate') {
    if (name === '' || name === 'index.html') event.respondWith(page(request));
  } else if (/^(assets|art\/ready|land)\//.test(name)) event.respondWith(file(request));
});

async function file(request) {
  const kept = await (await caches.open(FILES)).match(request.url, { ignoreVary: true }).catch(() => undefined);
  return kept ?? fetch(request);
}

async function page(request) {
  const kept = await caches.open(PAGE).then((cache) => cache.match(HOME)).catch(() => undefined);
  if (!kept) return fetch(request);
  const asked = (async () => {
    const res = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    // (A hotel's page that wants one to sign in first, or the host's own word that something is wrong, is not the game.)
    if (!res.ok || res.redirected || !listIn(await res.clone().text())) throw new Error('not the game');
    return res;
  })();
  const late = new Promise((done) => setTimeout(done, WAIT));
  return (await Promise.race([asked, late]).catch(() => undefined)) ?? kept;
}

// ---- Keeping it.
let keeping = null;
self.addEventListener('message', (event) => {
  if (event.data?.do !== 'keep') return;
  // (Two pages may ask at once, and one round is enough for both.)
  keeping ??= keep().finally(() => (keeping = null));
  event.waitUntil(keeping);
});
const tell = async (said) => {
  for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (client.url.startsWith(HOME)) client.postMessage({ offline: said });
};
const at = (name) => new URL(name, HOME).href;

async function keep() {
  const [files, pages] = [await caches.open(FILES), await caches.open(PAGE)];
  /** What the kept page needs, if there is one and all of it is there. */
  const now = listIn(await pages.match(HOME).then((res) => res?.text() ?? ''));
  try {
    const res = await fetch(HOME, { cache: 'no-cache', credentials: 'same-origin' });
    const html = await res.text();
    const list = res.ok && !res.redirected && listIn(html);
    if (!list) return tell(now ? { whole: now } : { failed: 'net' });
    if (!(await files.match(at(list)))) {
      const names = await fetch(at(list));
      if (!names.ok) throw new Error(`${list}: ${names.status}`);
      await names.clone().json();
      await files.put(at(list), names);
    }
    const all = Object.entries(await (await files.match(at(list))).json());
    const had = new Set((await files.keys()).map(({ url }) => url));
    let there = 0;
    for (const [name, sum] of all) {
      if (!had.has(at(name))) {
        // (Most of them the browser has just fetched for the page, and hands over again. A file that is not what it should be is refused by it.)
        const got = await fetch(at(name), { integrity: sum, credentials: 'same-origin', priority: 'low' });
        if (!got.ok) throw new Error(`${name}: ${got.status}`);
        await files.put(at(name), got);
        await tell({ kept: there + 1, of: all.length });
        await new Promise((done) => setTimeout(done, BREATH));
      }
      there++;
    }
    await pages.put(HOME, new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }));
    await tidy(files, list);
    await tell({ whole: list });
  } catch (error) {
    // (What has come so far stays, and the next time it goes on from there. The page kept before is still whole.)
    await tell(now ? { whole: now, failed: String(error) } : { failed: error?.name === 'QuotaExceededError' ? 'room' : 'net' });
  }
}

/** Throw away what nobody needs any more. A page that is open says which version it is by a lock that it holds as long as it lives. */
async function tidy(files, list) {
  const pages = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(({ url }) => url.startsWith(HOME));
  const held = (await self.navigator.locks?.query())?.held.map(({ name }) => name).filter((name) => name.startsWith(`${NAME} files.`)) ?? [];
  // (Somebody plays who has not said which version, or cannot: everything stays until the next time.)
  if (held.length < pages.length) return;
  const needed = new Set();
  for (const one of new Set([list, ...held.map((name) => name.slice(NAME.length + 1))])) {
    const names = await files.match(at(one));
    needed.add(at(one));
    if (names) for (const name of Object.keys(await names.json())) needed.add(at(name));
    // (Of a version that is being played nothing is known: likewise.)
    else return;
  }
  for (const { url } of await files.keys()) if (!needed.has(url)) await files.delete(url);
}
