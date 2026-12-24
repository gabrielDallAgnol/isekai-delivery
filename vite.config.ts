import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';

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
        // listens to it), and not for a page of another site open in the same browser.
        const from = req.socket.remoteAddress ?? '';
        const site = req.headers['sec-fetch-site'];
        if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(from) || (site !== undefined && site !== 'same-origin')) return answer(res, 403);
        if (req.method === 'DELETE' && file && WORD.test(file)) {
          removeOthers(dir, file);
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
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, `${name}.${kind}`), body);
            if (!numbers) removeOthers(dir, name, kind);
            answer(res, 204);
          });
          return;
        }
        answer(res, 405);
      });
    },
  };
}

export default defineConfig({
  plugins: [art()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
