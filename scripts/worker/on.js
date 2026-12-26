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
 *   the page     asked from the net first. If that has not answered after WAIT, or answers with nonsense, the kept one opens.
 *                If it answers with the game, but with one that has no list, somebody has gone back to a release from before there
 *                was a worker: that one opens, and this worker gives itself up, or it would hold its own version up for good
 *   a file       the kept one, or else the net
 *   to keep      only when the page says so, with the garage up: the net's page is read, the files it names are fetched one
 *                after another, each checked against its sum, and only when all are there is that page the one that opens
 *                without the net. If there is no room for all of it, none of it stays: the save needs the room more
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
/** How much must be free before it is begun to keep a version, bytes: twice what one comes to, so that the player's own things find room beside it. */
const FREE = 16e6;
/** What a page has in it that is ours: the name of the list of its files. */
const listIn = (html) => /<meta name="files" content="(files\.[0-9a-f]+\.json)"/.exec(html)?.[1];
/** Whether it is the game at all, of whatever release, and all of it. (A hotel's page that wants one to sign in first is not.) */
const isGame = (html) => /<title>Isekai Delivery<\/title>/.test(html) && /<\/html>\s*$/.test(html);
/** What comes of this within WAIT, or nothing. */
const soon = (work) => Promise.race([work, new Promise((done) => setTimeout(done, WAIT))]).catch(() => undefined);
/**
 * What was kept, if the phone hands it over. Its store may be broken or never answer, and then the net has to do: nothing here
 * may keep the game from opening. So a store that has once let us wait is waited for no more, as long as this worker lives.
 */
let lame = false;
// (Not by opening it: that would make an empty one where there is none.)
const look = async (store, url) => caches.match(url, { cacheName: store, ignoreVary: true });
async function kept(store, url) {
  if (lame) return undefined;
  const none = {};
  const answer = await soon(look(store, url).then((res) => res ?? none));
  lame ||= !answer;
  return answer === none ? undefined : answer;
}

// (It takes over from an older one at once, and that harms nobody: see above.)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !request.url.startsWith(HOME) || request.headers.has('range')) return;
  const name = url.pathname.slice(new URL(HOME).pathname.length);
  if (request.mode === 'navigate') {
    if (name === '' || name === 'index.html') event.respondWith(page(event));
  } else if (/^(assets|art\/ready|land)\//.test(name)) event.respondWith(file(request));
});

/** From the net; and with none there, a store that is slow is asked after all, for as long as it takes. */
const net = (request, store, url) => fetch(request).catch(async (error) => (lame && (await look(store, url).catch(() => undefined))) || Promise.reject(error));

const file = async (request) => (await kept(FILES, request.url)) ?? net(request, FILES, request.url);

async function page(event) {
  const { request } = event;
  const ours = await kept(PAGE, HOME);
  if (!ours) return net(request, PAGE, HOME);
  const asked = (async () => {
    const res = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    const html = await res.clone().text();
    // (The host's own word that something is wrong is not the game either.)
    if (!res.ok || res.redirected || !isGame(html)) throw new Error('not the game');
    if (!listIn(html)) await giveUp().catch(() => {});
    return res;
  })();
  event.waitUntil(asked.catch(() => {}));
  return (await soon(asked)) ?? ours;
}

/** As off.js does it: from now on the net alone hands out the game. */
async function giveUp() {
  for (const name of await caches.keys()) if (name.startsWith(NAME)) await caches.delete(name);
  await self.registration.unregister();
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
    if (!res.ok || res.redirected || !isGame(html)) throw new Error('not the game');
    const list = listIn(html);
    if (!list) return giveUp();
    if (!(await files.match(at(list)))) {
      const names = await fetch(at(list));
      if (!names.ok) throw new Error(`${list}: ${names.status}`);
      await names.clone().json();
      await files.put(at(list), names);
    }
    const all = Object.entries(await (await files.match(at(list))).json());
    const had = new Set((await files.keys()).map(({ url }) => url));
    let there = 0;
    const { quota, usage } = (await self.navigator.storage?.estimate?.()) ?? {};
    if (quota - usage < FREE && all.some(([name]) => !had.has(at(name)))) throw new DOMException('hardly any left', 'QuotaExceededError');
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
    const failed = error?.name === 'QuotaExceededError' ? 'room' : 'net';
    if (failed === 'room') await clear(files, now);
    else console.info('Not all could be kept this time:', String(error));
    await tell(now ? { whole: now, failed } : { failed });
  }
}
/** Throw away all but what the kept page needs. */
async function clear(files, list) {
  const names = list && (await files.match(at(list)));
  const needed = new Set(names ? [list, ...Object.keys(await names.json())].map(at) : []);
  for (const { url } of await files.keys()) if (!needed.has(url)) await files.delete(url);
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
