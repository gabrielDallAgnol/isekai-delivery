/**
 * THE WORKER, SWITCHED OFF FOR GOOD. Put beside the page as `sw.js` in place of on.js (docs/keep.md says when and how). Every
 * browser that has the other one asks for this file by itself each time the game is opened, whatever state the page is in.
 * It throws away all that was kept and gives itself up. From then on the net alone hands out the game, as if there had never
 * been a worker; whoever is playing just now goes on playing.
 */
const NAME = `isekai-delivery ${new URL(self.registration.scope).pathname}`;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith(NAME)) await caches.delete(name);
      await self.registration.unregister();
    })()
  )
);
