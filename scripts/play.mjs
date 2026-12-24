#!/usr/bin/env node
/**
 * Play a lab from a command, without a window: pictures and timings.
 *
 *   npm run play -- "?house" shot=start
 *   npm run play -- "?house" run=scripts/runs/house.js
 *
 * The steps are done in the order given. It serves the files itself and needs no server running. It only looks: the
 * lab's pictures folder is not written to from here (a dropped picture or a moved fit is for that run alone).
 * A step that takes more than PLAY_LIMIT seconds (900 unless said) ends the run. Brought over from evolution's scripts/play.mjs and cut down to what a lab needs: the page gives one object,
 * `window.__LAB__`, with `ready`, `manual`, `step(seconds, draws)` and `renderer` (src/labs/houseLab.ts).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';

const HELP = `npm run play -- ["?switches"] step step ...

  wait=seconds        let time go by
  hold=KeyW:2         hold a key this many seconds (KeyW+KeyA:2 for two keys)
  shot=name           save the 3D picture as scratch/shots/name.jpg
  screen=name         save the whole page, buttons and words included, as scratch/shots/name.jpg
  time=60             milliseconds a frame takes, the middle of nine goes of this many frames
  run=file.js         run a file in the page: g is the lab, go(seconds), hold(keys, seconds), await shot(name)
  size=1280x720       the size of the picture (before the first step)
  ?...&blind          (in the switches) draw nothing but the shots: many times faster where there is no graphics chip`;

const words = process.argv.slice(2);
if (!words.length || words.includes('--help')) {
  console.log(HELP);
  process.exit(words.length ? 0 : 1);
}
const switches = words.find((w) => w.startsWith('?')) ?? '?house';
const steps = words.filter((w) => !w.startsWith('?')).map((w) => [w.slice(0, w.indexOf('=')), w.slice(w.indexOf('=') + 1)]);
const KNOWN = ['wait', 'hold', 'shot', 'screen', 'time', 'run', 'size'];
for (const [name] of steps) if (!KNOWN.includes(name)) throw new Error(`no step called "${name}"\n\n${HELP}`);
const size = (steps.find(([name]) => name === 'size')?.[1] ?? '1280x720').split('x').map(Number);

const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f));
if (!CHROME) throw new Error('No Chrome found. Set CHROME to where it is.');

/** Ends the browser, once there is one: for a run that is stopped from outside. */
let endBrowser = null;

/** A browser of its own, with nothing kept from before, on one page. */
async function open(url) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'isekai-play-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size.join(',')}`, '--hide-scrollbars', '--no-first-run', '--mute-audio', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])]), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const close = async () => {
    const gone = chrome.exitCode !== null || chrome.signalCode !== null ? null : new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    await gone;
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome may still be letting go of it */ }
  };
  endBrowser = close;
  try {
    const port = await new Promise((resolve, reject) => {
      let said = '';
      chrome.stderr.on('data', (d) => {
        said += d;
        const m = said.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
        if (m) resolve(m[1]);
      });
      chrome.once('exit', () => reject(new Error(`Chrome did not start: ${said}`)));
      setTimeout(() => reject(new Error(`Chrome did not start: ${said}`)), 20000).unref();
    });
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }));
    const waiting = new Map();
    const errors = [];
    let id = 0;
    // If the browser or the page dies, everything that is waiting on it is told, so the run ends and frees its port.
    let dead = '';
    const died = (why) => {
      dead ||= why;
      for (const { reject } of waiting.values()) reject(new Error(dead));
      waiting.clear();
    };
    socket.onclose = () => died('the browser went away');
    chrome.once('exit', () => died('Chrome ended'));
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        waiting.get(m.id)?.resolve(m);
        waiting.delete(m.id);
      } else if (m.method === 'Inspector.targetCrashed') died('the page crashed');
      else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        const said = m.params.args.map((a) => a.value ?? a.description).join(' ');
        if (!said.includes('[vite]')) errors.push(said); // (it misses its live reload, which is off on purpose)
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      if (dead) return reject(new Error(dead));
      waiting.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const limit = Number(process.env.PLAY_LIMIT) || 900;
    const evaluate = async (code) => {
      let timer;
      const late = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`a step took more than ${limit} seconds`)), limit * 1000);
      });
      const { result, error } = await Promise.race([send('Runtime.evaluate', { expression: `(async () => {${code}\n})()`, awaitPromise: true, returnByValue: true }), late]).finally(() => clearTimeout(timer));
      if (error) throw new Error(error.message);
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      return result.result.value;
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url });
    /** The whole page as it is seen, the HTML over the 3D included, as a JPEG. */
    const capture = async () => (await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).result.data;
    return { evaluate, errors, close, capture };
  } catch (error) {
    await close();
    throw error;
  }
}

/** In the page: hands on the lab. */
const HANDS = `
  for (let i = 0; i < 1800 && !(window.__LAB__ && window.__LAB__.ready); i++) await new Promise((r) => setTimeout(r, 100));
  if (!(window.__LAB__ && window.__LAB__.ready)) throw new Error('the lab did not load');
  window.g = window.__LAB__;
  g.manual = true;
  const draws = !new URLSearchParams(location.search).has('blind');
  window.go = (seconds) => { for (let i = 0, n = Math.round(seconds * 60); i < n; i++) g.step(1 / 60, draws); };
  window.hold = (keys, seconds) => {
    const codes = keys.split('+');
    for (const code of codes) window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code }));
    go(seconds);
    for (const code of codes) window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code }));
  };
  window.shots = [];
  window.shot = async (name) => {
    g.step(1 / 60);
    shots.push([name, g.renderer.domElement.toDataURL('image/jpeg', 0.9)]);
  };
  window.time = (frames) => {
    const gl = g.renderer.getContext();
    const goes = [];
    for (let k = 0; k < 9; k++) {
      const from = performance.now();
      for (let i = 0; i < frames; i++) g.step(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // (so the graphics chip has finished)
      goes.push((performance.now() - from) / frames);
    }
    return goes.sort((a, b) => a - b)[4];
  };
  go(0.5);
`;

const port = Number(process.env.PLAY_PORT) || 5191;
// (The server is the lab's own, with its picture-saving left out: vite.config.ts refuses to write when this is set.)
process.env.ART_READ_ONLY = '1';
const server = await createServer({ configFile: path.resolve('vite.config.ts'), cacheDir: `node_modules/.vite-play-${port}`, server: { host: '127.0.0.1', port, strictPort: true, hmr: false, ws: false, watch: null }, logLevel: 'error' });
await server.listen();
const out = path.resolve('scratch/shots');
fs.mkdirSync(out, { recursive: true });
let failed = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await endBrowser?.();
    await server.close();
    process.exit(1);
  });
}
let page;
try {
  page = await open(`http://127.0.0.1:${port}/${switches}`);
  await page.evaluate(HANDS);
  const save = async () => {
    for (const [name, data] of await page.evaluate('const taken = shots; window.shots = []; return taken;')) {
      const file = path.join(out, `${name}.jpg`);
      fs.writeFileSync(file, Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
      console.log(path.relative('.', file));
    }
  };
  for (const [name, value] of steps) {
    if (name === 'wait') await page.evaluate(`go(${Number(value)})`);
    else if (name === 'hold') await page.evaluate(`hold(${JSON.stringify(value.split(':')[0])}, ${Number(value.split(':')[1] ?? 1)})`);
    else if (name === 'shot') await page.evaluate(`await shot(${JSON.stringify(value)})`);
    else if (name === 'screen') {
      await page.evaluate('g.step(1 / 60)');
      const file = path.join(out, `${value}.jpg`);
      fs.writeFileSync(file, Buffer.from(await page.capture(), 'base64'));
      console.log(path.relative('.', file));
    } else if (name === 'time') console.log(`${(await page.evaluate(`return time(${Number(value)})`)).toFixed(2)} ms a frame`);
    else if (name === 'run') {
      const said = await page.evaluate(fs.readFileSync(value, 'utf8'));
      if (said !== undefined) console.log(typeof said === 'string' ? said : JSON.stringify(said, null, 2));
    }
    await save();
  }
} catch (error) {
  failed = true;
  console.error(error.message);
} finally {
  if (page?.errors.length) {
    failed = true;
    console.error(`The page said:\n  ${[...new Set(page.errors)].join('\n  ')}`);
  }
  await page?.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
