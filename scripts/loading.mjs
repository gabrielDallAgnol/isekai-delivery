#!/usr/bin/env node
/**
 * What a first visit fetches, in which order, and how long it takes, on a line of so many Mbit/s:
 *
 *   npm run build:portable -- scratch/built
 *   NODE_PATH=$(npm root -g) node scripts/loading.mjs scratch/built            (10 Mbit/s, 60 ms to the host and back)
 *   NODE_PATH=$(npm root -g) node scripts/loading.mjs scratch/built 1.6 150 list    (another line; and every file by name)
 *
 *   ... scratch/built 4 100 garage       (no further than the garage, which is soon said)
 *
 * The page keeps its own time and draws, as on a phone's settings. On a machine with no graphics chip the seconds until the
 * road are mostly the drawing's, so what counts there is what has come by then, in KB.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { serve } from './site.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [folder, speed = '10', delay = '60', ...more] = process.argv.slice(2);
if (!folder) throw new Error('Which build? See the top of this file.');
const lists = more.includes('list');
const switches = more.find((word) => word.startsWith('?')) ?? '?quality=low';
const { url, site, close } = await serve(path.resolve(folder));
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--no-proxy-server'] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true })).newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (said) => said.type() === 'error' && errors.push(said.text()));
site.rate = (+speed * 1e6) / 8;
site.slow = +delay;
await page.goto(url + switches, { waitUntil: 'commit' });
const [began, from] = [Date.now(), site.asked[0].asked];
const says = async (what, so) => {
  await page.waitForFunction(so, null, { timeout: 100000, polling: 50 });
  const seconds = (Date.now() - began) / 1000;
  const here = site.asked.filter((file) => file.there !== null);
  console.log(`${what}: ${seconds.toFixed(1)} s, ${here.length} files, ${Math.round(here.reduce((sum, file) => sum + file.size, 0) / 1024)} KB come`);
  return seconds;
};
const garage = await says('The garage is seen', () => !!window.__LAB__?.ready && !document.getElementById('loading'));
if (!more.includes('garage')) {
  await says('The road is ready', () => window.__LAB__.way.ready);
  await page.waitForTimeout(3000);
  await says('And 3 s later', () => true);
}
const at = (ms) => ((ms - from) / 1000).toFixed(2).padStart(7);
const through = (what) => Math.max(...site.asked.filter(({ name }) => what.test(name)).map((file) => file.there ?? Infinity));
console.log(`On the line, through after: the room ${at(through(/ready\/room/)).trim()} s, the road's code and pictures ${at(through(/land\/|wall_sheet|straw|(valley|dress|landmarks|houses|terrain|woods|templesPlaces)-/)).trim()} s, the shop's pictures ${at(through(/ready\/(walls|doors|tables|decor|small|large|wheels)/)).trim()} s`);
if (lists) for (const file of site.asked) console.log(`${at(file.asked)} ${file.there === null ? '  still' : at(file.there)} ${String(Math.round(file.size / 1024)).padStart(5)} KB  ${file.there !== null && (file.there - from) / 1000 < garage ? 'garage' : '      '}  ${file.name}${file.status === 404 ? ' (404)' : ''}`);
if (errors.length) console.log(`The page said:\n  ${errors.join('\n  ')}`);
await browser.close();
await close();
