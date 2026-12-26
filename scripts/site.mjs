/**
 * A folder served as the public page's host serves it: under a sub-path, packed with gzip, each file good for ten minutes
 * and asked for again with its mark after that. `folder` may be another one from one moment to the next, which is a new
 * version put up while somebody plays. For scripts/loading.mjs and scripts/runs/keep.mjs.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const KINDS = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', json: 'application/json; charset=utf-8', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', css: 'text/css', txt: 'text/plain' };
const PACKED = new Set(['html', 'js', 'json', 'css', 'txt']);

/** @returns {Promise<{ url: string, site: { folder: string, down: boolean, slow: number, rate: number, asked: object[] }, close(): Promise<void> }>} */
export async function serve(folder, { base = '/isekai-delivery/', port = 0, more = {} } = {}) {
  /**
   * `folder`: what is served now. `down`: every line is cut off without a word. `slow`: so many ms before each answer.
   * `rate`: so many bytes a second for all that is on its way together (0: as fast as it goes). `asked`: every file that was
   * asked for, when, how large it is on the line, and when it was through. The line is made here and not in the browser,
   * since a browser's own slow line does not hold for what its workers fetch.
   */
  const site = { folder, down: false, slow: 0, rate: 0, asked: [] };
  /** What is on its way: a piece of each by turns. */
  const going = new Set();
  let owes = 0;
  const PIECE = 8 * 1024;
  const pour = async () => {
    for (let last = performance.now(); going.size; ) {
      for (const one of [...going]) {
        const piece = one.bytes.subarray(one.at, (one.at += PIECE));
        one.res.write(piece);
        owes += (piece.length / site.rate) * 1000;
        if (one.at >= one.bytes.length) going.delete(one), one.res.end(), one.done();
        const now = performance.now();
        owes = Math.max(0, owes - (now - last));
        last = now;
        if (owes > 4) await new Promise((go) => setTimeout(go, owes));
      }
    }
    owes = 0;
  };
  const send = (res, bytes, done) => {
    if (!site.rate) return res.end(bytes, done);
    going.add({ res, bytes, at: 0, done });
    if (going.size === 1) void pour();
  };
  const kept = new Map();
  const server = http.createServer((req, res) => {
    const at = decodeURIComponent(req.url.split('?')[0]);
    const ask = { name: at.startsWith(base) ? at.slice(base.length) || '(the page)' : at, asked: performance.now(), there: null, size: 0, status: 0 };
    if (!site.down && !more[at]) site.asked.push(ask);
    res.on('close', () => (ask.status ||= res.statusCode));
    const answer = () => {
      if (site.down) return res.destroy();
      // (A page of the run's own: the other site, whose frame the game is opened in.)
      if (more[at]) return res.writeHead(200, { 'content-type': KINDS.html }).end(more[at]);
      const name = at.startsWith(base) ? at.slice(base.length) || 'index.html' : null;
      const file = name && path.join(site.folder, name);
      if (!file || !file.startsWith(site.folder) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404, { 'content-type': KINDS.html }).end('<!doctype html><title>404</title>Not here');
      const kind = file.split('.').pop();
      if (!kept.has(file)) {
        const bytes = fs.readFileSync(file);
        kept.set(file, { bytes: PACKED.has(kind) ? gzipSync(bytes) : bytes, mark: `"${createHash('sha1').update(bytes).digest('hex').slice(0, 12)}"` });
      }
      const { bytes, mark } = kept.get(file);
      const head = { 'content-type': KINDS[kind] ?? 'application/octet-stream', 'cache-control': 'max-age=600', 'access-control-allow-origin': '*', etag: mark, ...(PACKED.has(kind) ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : {}) };
      ask.there = null;
      const through = () => (ask.there = performance.now());
      if (req.headers['if-none-match'] === mark) return res.writeHead(304, head).end(through);
      ask.size = bytes.length;
      res.writeHead(200, { ...head, 'content-length': bytes.length });
      send(res, bytes, through);
    };
    if (site.slow) setTimeout(answer, site.slow);
    else answer();
  });
  await new Promise((done) => server.listen(port, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${server.address().port}${base}`,
    site,
    close: () => new Promise((done) => (server.closeAllConnections(), server.close(done))),
  };
}
