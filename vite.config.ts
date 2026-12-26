import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import { readyList } from './scripts/ready_list.mjs';

/**
 * While the game is developed, a picture dropped on a lab's page is kept as a file under public/art, so it is there on
 * the next visit and can be committed (docs/house-look-test.md). Only `npm run dev` has this; a build cannot write.
 *
 *   GET    /__art/<set>             the picture files in public/art/<set>, as a JSON list of names
 *   PUT    /__art/<set>/<name>.<kind>   keep the body as that file (any other kind of the same name is removed, and
 *                                   the numbers kept for the old picture with it)
 *   PUT    /__art/<set>/<name>.json     keep a few numbers that belong to that picture (how a scene is fitted)
 *   DELETE /__art/<set>/<name>      remove that name's file, whatever its kind, and its numbers
 */
const KINDS = ['png', 'jpg', 'jpeg', 'webp'];
const WORD = /^[a-z][a-z0-9_]{0,40}$/;
const LARGEST = 40 * 1024 * 1024;

function art(): Plugin {
  const root = path.resolve(__dirname, 'public/art');
  const answer = (res: ServerResponse, status: number, body?: unknown) => {
    res.statusCode = status;
    if (body === undefined) return res.end();
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(body));
  };
  const removeOthers = (dir: string, name: string, keep?: string) => {
    for (const kind of [...KINDS, 'json']) if (kind !== keep) fs.rmSync(path.join(dir, `${name}.${kind}`), { force: true });
  };
  return {
    name: 'art',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__art', (req: IncomingMessage, res: ServerResponse) => {
        const parts = (req.url ?? '').split('?')[0].split('/').filter(Boolean);
        const [set, file] = parts;
        if (!set || !WORD.test(set) || parts.length > 2) return answer(res, 400);
        const dir = path.join(root, set);
        if (req.method === 'GET' && !file) {
          const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => KINDS.includes(n.split('.').pop() ?? '') && WORD.test(n.split('.')[0])) : [];
          return answer(res, 200, names);
        }
        // Files are written only for this machine's own page: not for a phone on the same network (`npm run dev:phone`
        // listens to it), and not for a page of another site open in the same browser. The page has to have asked
        // for this machine by its own name as well: another site's name can be pointed at 127.0.0.1, and its page
        // would then pass for one of ours. And not at all from `npm run play`, which only looks.
        const from = req.socket.remoteAddress ?? '';
        const site = req.headers['sec-fetch-site'];
        const host = req.headers.host ?? '';
        const origin = req.headers.origin;
        const ours = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host) && (origin === undefined || origin === `http://${host}`);
        if (process.env.ART_READ_ONLY || !ours || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(from) || (site !== undefined && site !== 'same-origin')) return answer(res, 403);
        if (req.method === 'DELETE' && file && WORD.test(file)) {
          try {
            removeOthers(dir, file);
          } catch {
            return answer(res, 500);
          }
          return answer(res, 204);
        }
        if (req.method === 'PUT' && file) {
          const [name, kind, more] = file.split('.');
          const numbers = kind === 'json';
          if (!WORD.test(name) || !(numbers || KINDS.includes(kind)) || more !== undefined) return answer(res, 400);
          const most = numbers ? 4096 : LARGEST;
          const chunks: Buffer[] = [];
          let size = 0;
          req.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size <= most) chunks.push(chunk);
          });
          req.on('end', () => {
            if (size > most) return answer(res, 413);
            let body = Buffer.concat(chunks);
            if (numbers) {
              // Numbers only, written out afresh: nothing else gets into the file.
              try {
                const given = JSON.parse(body.toString('utf8')) as Record<string, unknown>;
                const kept = Object.fromEntries(Object.entries(given).filter(([key, value]) => WORD.test(key) && typeof value === 'number' && Number.isFinite(value)));
                body = Buffer.from(`${JSON.stringify(kept, null, 2)}\n`);
              } catch {
                return answer(res, 400);
              }
            }
            // (A write that fails is told to the page. Thrown from here it would end the whole server.)
            try {
              fs.mkdirSync(dir, { recursive: true });
              fs.writeFileSync(path.join(dir, `${name}.${kind}`), body);
              if (!numbers) removeOthers(dir, name, kind);
            } catch {
              return answer(res, 500);
            }
            answer(res, 204);
          });
          req.on('error', () => answer(res, 400));
          return;
        }
        answer(res, 405);
      });
    },
  };
}

function readyArt(): string {
  const list = readyList();
  if (!list) console.warn('\nThe pictures made ready beforehand are not those of today\'s drawings and code: the page will have to do that work itself, and starts seconds later. Run\n  node scripts/ready_art.mjs\nand commit public/art/ready.\n');
  return list ? JSON.stringify(list) : '';
}

/**
 * What the garage cannot be shown without is asked for by the page itself, before any script has run: the garage's code and
 * all that it asks for in its turn, and the pictures that are seen first. Otherwise each is only heard of from the one before
 * it, and on a phone's network every such step is a tenth of a second and more in which nothing comes.
 */
const FIRST = ['src/labs/garageLab.ts', 'src/car/maker/made.ts', 'src/car/maker/coupe.ts', 'src/car/roadCar.ts'];
/** This runs in the page itself, before anything else: it is written into it as it stands here, so it can use nothing from outside it. The numbers are the files' sizes. */
function askFirst(base: string, code: Record<string, number>, pictures: Record<string, number>): void {
  // (Only for the garage: a lab named in the address has no use for them.)
  if (/[?&#](town|pass|house|people|valley|bench|flat)\b/.test(location.search + location.hash)) return;
  const all = [...Object.values(code), ...Object.values(pictures)].reduce((sum, size) => sum + size, 0);
  let here = 0;
  let said = 'Loading';
  /** On a slow line the page has nothing to show for a long while: so it says how much of all this has come. */
  const more = (size: number) => {
    here += size;
    const word = document.getElementById('loading');
    // (Somebody else may have something to say there, that it did not start for one: that is left alone.)
    if (word?.textContent === said) word.textContent = said = here < all ? `Loading, ${Math.min(99, Math.floor((here / all) * 100))} %` : 'Opening the garage';
  };
  for (const file of Object.keys(code)) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: base + file, crossOrigin: '' }));
  // (A piece of code is counted when it is there.)
  new PerformanceObserver((list) => {
    for (const { name } of list.getEntries()) {
      const file = Object.keys(code).find((each) => name.endsWith(`/${each}`));
      if (file) more(code[file]), delete code[file];
    }
  }).observe({ type: 'resource', buffered: true });
  // The pictures are kept for whoever asks for them (src/look/readyArt.ts). They were preload links once: but one that was
  // still on its way when it was asked for failed in Chromium in the moment it was all there, and was fetched again.
  const first: Record<string, Promise<Blob>> = {};
  for (const file of Object.keys(pictures)) {
    const comes = async () => {
      const res = await fetch(`${base}art/ready/${file}`);
      if (!res.ok || !res.body) throw new Error(`${file}: ${res.status}`);
      const pieces: Uint8Array<ArrayBuffer>[] = [];
      for (const reader = res.body.getReader(); ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        pieces.push(value);
        more(value.length);
      }
      return new Blob(pieces, { type: res.headers.get('content-type') ?? '' });
    };
    // (Nobody may be there yet to hear that one did not come.)
    (first[file] = comes()).catch(() => {});
  }
  Object.assign(globalThis, { FIRST_PICTURES: first });
}
function askedForAtOnce(): Plugin {
  let base = '/';
  return {
    name: 'asked-for-at-once',
    apply: 'build',
    configResolved: (config) => void (base = config.base),
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const code: Record<string, number> = {};
        const take = (file: string) => {
          const chunk = bundle?.[file];
          if (chunk?.type !== 'chunk' || chunk.isEntry || code[file]) return;
          code[file] = Buffer.byteLength(chunk.code);
          chunk.imports.forEach(take);
        };
        const all = Object.values(bundle ?? {});
        for (const first of FIRST) {
          const chunk = all.find((each) => each.type === 'chunk' && each.moduleIds.some((id) => id.endsWith(first)));
          if (!chunk) throw new Error(`${first} is in no file of the build any more: see askedForAtOnce in vite.config.ts`);
          take(chunk.fileName);
        }
        const list = readyList() as { room: string; sheets: Record<string, { file: string }> } | null;
        const pictures = list ? [list.sheets.frames.file, list.sheets.icons.file, list.room, list.sheets.parts.file].map((file) => [file, fs.statSync(path.resolve(__dirname, 'public/art/ready', file)).size]) : [];
        const script = `(${askFirst})(${[base, code, Object.fromEntries(pictures)].map((each) => JSON.stringify(each)).join()})`;
        return { html, tags: [{ tag: 'script', children: script, injectTo: 'head-prepend' }] };
      },
    },
  };
}

/**
 * The land of the valley is a file like the page's code: a new one goes with new code. So a build gives it a name with what
 * is in it, as the code has: no page can then ever read another version's (docs/keep.md).
 */
const LAND = 'land/valley.json';
const landNamed = LAND.replace('.json', `.${createHash('sha256').update(fs.readFileSync(path.resolve(__dirname, 'public', LAND))).digest('hex').slice(0, 8)}.json`);
function landByName(): Plugin {
  let out = '';
  return { name: 'land-by-name', apply: 'build', configResolved: (config) => void (out = path.resolve(config.root, config.build.outDir)), writeBundle: () => fs.renameSync(path.join(out, LAND), path.join(out, landNamed)) };
}

export default defineConfig(({ command }) => ({
  plugins: [art(), askedForAtOnce(), landByName()],
  define: {
    'import.meta.env.VITE_VALLEY_LAND': JSON.stringify(command === 'build' ? landNamed : LAND),
    // (Which of the garage's pictures there are: src/garage/art.ts.)
    'import.meta.env.VITE_GARAGE_ART': JSON.stringify(fs.readdirSync(path.resolve(__dirname, 'public/art/garage')).join(' ')),
    // The pictures made ready beforehand (src/look/readyArt.ts). The development server uses the owner's own, always.
    'import.meta.env.VITE_READY_ART': JSON.stringify(command === 'build' ? readyArt() : ''),
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  // The valley's helpers (src/valley/helperWork.ts) are one plain file each host can serve and each phone can start.
  worker: { format: 'iife', rollupOptions: { output: { inlineDynamicImports: true } } },
}));
