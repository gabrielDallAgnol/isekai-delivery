/**
 * Whether the save is safe and the game plays without the net: on the built game, served as the public page is, from a
 * sub-path (scripts/site.mjs). It builds what it needs into scratch/keep, or takes what is there with `built`.
 *
 *   NODE_PATH=$(npm root -g) node scripts/runs/keep.mjs                      builds, and does all of it
 *   NODE_PATH=$(npm root -g) node scripts/runs/keep.mjs built saves code     only these parts, each about a minute or less
 *
 *   saves     a save that is broken, cut off or gone, in many ways: what the garage opens with
 *   refused   a browser that keeps nothing, or has no room; and one whose store is full to the last letter
 *   code      a save code there and back, rubbish instead of one, and the same game open on a second page meanwhile
 *   offline   a first visit; then no net at all: the garage, the road, a delivery's cards, and home; a line that hangs
 *   update    a new version is put up while somebody plays; whether any page ever has files of two; and one half put up
 *   off       the switch: a later release that takes the worker away for good
 *   back      a release from before there was a worker is put up again; a phone with no room for the files; one whose store of files is broken
 *   frame     in another site's frame, as the private page is, and at the root of a file server: no worker and no errors
 *
 * It ends with "All checks hold.", or says what does not. What it is all about: docs/keep.md.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { serve } from '../site.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const PARTS = ['saves', 'refused', 'code', 'offline', 'update', 'off', 'back', 'frame'];
const asked = process.argv.slice(2);
const parts = PARTS.filter((part) => asked.includes(part));
const wants = (part) => !parts.length || parts.includes(part);
const root = path.resolve('scratch/keep');
const [A, B, OFF] = ['one', 'two', 'off'].map((name) => path.join(root, name));
if (!asked.includes('built')) {
  for (const [folder, OFFLINE] of [[A, 'on'], [OFF, 'off']]) execFileSync('npm', ['run', '-s', 'build:portable', '--', folder], { stdio: 'inherit', env: { ...process.env, OFFLINE } });
}
/** Another version of a build: every script in it has another name and says which it is of. */
const another = (from, to, mark) => {
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
  const scripts = fs.readdirSync(path.join(to, 'assets')).filter((name) => name.endsWith('.js'));
  const other = (name) => name.replace(/\.js$/, `${mark}.js`);
  const renamed = (text) => scripts.reduce((sum, name) => sum.replaceAll(name, other(name)), text);
  for (const name of scripts) {
    fs.writeFileSync(path.join(to, 'assets', other(name)), `(self.VERSIONS??=new Set).add("${mark}");${renamed(fs.readFileSync(path.join(to, 'assets', name), 'utf8'))}`);
    fs.rmSync(path.join(to, 'assets', name));
  }
  const old = fs.readdirSync(to).find((name) => /^files\./.test(name));
  const names = Object.keys(JSON.parse(fs.readFileSync(path.join(to, old), 'utf8'))).map(renamed);
  const list = JSON.stringify(Object.fromEntries(names.map((name) => [name, `sha256-${createHash('sha256').update(fs.readFileSync(path.join(to, name))).digest('base64')}`])));
  const now = `files.${createHash('sha256').update(list).digest('hex').slice(0, 12)}.json`;
  fs.rmSync(path.join(to, old));
  fs.writeFileSync(path.join(to, now), list);
  const page = path.join(to, 'index.html');
  fs.writeFileSync(page, renamed(fs.readFileSync(page, 'utf8')).replaceAll(old, now));
};
if (!asked.includes('built') || !fs.existsSync(B)) another(A, B, 'Two');
const listOf = (folder) => fs.readdirSync(folder).find((name) => /^files\./.test(name));

const wrong = [];
const is = (so, what) => (so ? true : (wrong.push(what), console.log(`  WRONG  ${what}`), false));
const began = Date.now();
const says = (words) => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s  ${words}`);
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--no-proxy-server'] });
const PHONE = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] };
/** Where nothing is looked at: a small page is drawn sooner. */
const SMALL = { ...PHONE, viewport: { width: 420, height: 200 } };
/** `late`: the garage alone, with no valley made behind it, which takes most of the time and is not what is asked. */
const GARAGE = '?quality=low&late';
const quiet = (page, into = wrong) => {
  page.on('pageerror', (error) => into.push(`the page said: ${error}`));
  // (The little picture on the browser's tab is not kept, and nobody misses it.)
  page.on('console', (said) => said.type() === 'error' && !/\/icons\//.test(said.location().url) && into.push(`the page said: ${said.text()} (${said.location().url})`));
  return page;
};
const up = async (page, url) => {
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__LAB__?.ready && !document.getElementById('loading'), null, { timeout: 60000 });
};
const money = (page) => page.evaluate(() => __LAB__.state().save.money);
/** The game's own code for keeping the save, alone on a page of the same address. */
const { build } = await import('vite');
const alone = path.join(root, 'safe');
fs.mkdirSync(alone, { recursive: true });
fs.writeFileSync(path.join(alone, 'safe.ts'), `export * from '${path.resolve('src/safe')}'; export { fresh, readSave, writeSave } from '${path.resolve('src/garage/save')}'; export * from '${path.resolve('src/garage/saveCode')}';`);
const { output } = (await build({ configFile: false, logLevel: 'error', publicDir: false, build: { write: false, minify: false, lib: { entry: path.join(alone, 'safe.ts'), formats: ['iife'], name: 'SAFE' } } }))[0];
const bare = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><script>${output[0].code.replaceAll('</script', '<\\/script')}</script>`;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

if (wants('saves')) {
  says('Saves that are broken or gone');
  const { url, close } = await serve(A, { more: { '/isekai-delivery/safe': bare } });
  const context = await browser.newContext(SMALL);
  const page = quiet(await context.newPage());
  const KEY = 'isekai-garage-2';
  // The code that keeps the save, on a page with nothing else: hundreds of broken ones in the time the garage opens twice.
  const visit = (does, with_) => page.goto(`${url}safe`).then(() => page.evaluate(does, with_));
  const opens = () => visit(async () => (await SAFE.openSafe(), SAFE.readSave().money));
  const begin = () => visit(async () => {
    localStorage.clear();
    await new Promise((done) => (indexedDB.deleteDatabase('isekai-delivery').onsuccess = done));
  }).then(() => visit(async () => {
    await SAFE.openSafe();
    SAFE.writeSave({ ...SAFE.fresh(), money: 12345 });
    SAFE.keepText('isekai-valley-jobs', '{"eel":{"times":2}}');
    await new Promise((done) => setTimeout(done, 900));
    // (And opened once more, as one does: now it is also in the earlier copy.)
    return localStorage.getItem('isekai-garage-2');
  })).then(async (text) => (await opens(), await wait(200), text));
  const good = await begin();
  const put = (all) => visit((all) => all.forEach(([name, text]) => (text === null ? localStorage.removeItem(name) : localStorage.setItem(name, text))), all);
  const BROKEN = { gone: null, 'an empty text': '', null: 'null', 'a list': '[1,2]', 'another thing altogether': 'hello', 'an object with nothing in it': '{}', 'money that is no number': good.replace('12345', '"lots"'), 'money without an end': good.replace('12345', '1e999'), 'half of it overwritten': `${good.slice(0, 80)}\0\0\0\0` };
  for (let i = 1; i < 12; i++) BROKEN[`cut off after ${i} twelfths`] = good.slice(0, (good.length * i) / 12);
  const lost = { 'there is all else': [], 'the earlier copy is broken too': [['isekai-earlier', '{"at":1,"kept":{"isekai-gar']], 'the earlier copy is gone too': [['isekai-earlier', null]] };
  let tried = 0;
  for (const [what, text] of Object.entries(BROKEN)) {
    for (const [and, more] of Object.entries(lost)) {
      await put([[KEY, text], ...more]);
      const now = await opens();
      is(now === 12345, `${what}, and ${and}: it opens with ${now}`);
      tried++;
    }
    // The second store is gone as well: the earlier copy is all there is.
    await visit(async ([name, text]) => (text === null ? localStorage.removeItem(name) : localStorage.setItem(name, text), await new Promise((done) => (indexedDB.deleteDatabase('isekai-delivery').onsuccess = done))), [KEY, text]);
    const now = await opens();
    is(now === 12345, `${what}, and the second store is gone: it opens with ${now}`);
    await wait(60);
    tried++;
  }
  await put([['isekai-valley-jobs', '{"eel":']]);
  await opens();
  is((await visit(() => localStorage.getItem('isekai-valley-jobs'))) === '{"eel":{"times":2}}', 'the deliveries that were cut off were not had back');
  await visit(() => localStorage.clear());
  is((await opens()) === 12345, 'the whole first store is gone: it was not had back from the second');
  says(`${tried + 2} broken stores`);
  // And in the game itself.
  await put([[KEY, good.slice(0, 200)]]);
  await up(page, url + GARAGE);
  is((await money(page)) === 12345, 'the garage did not open with the save that was had back');
  await page.evaluate(() => (__LAB__.manual = true, __LAB__.step(0.1)));
  is(/damaged/.test(await page.locator('#g-toast').textContent()), 'nobody says that the save was damaged');
  await visit(() => new Promise((done) => (['isekai-garage-2', 'isekai-earlier', 'isekai-valley-jobs', 'isekai-valley-found', 'handling'].forEach((name) => localStorage.setItem(name, '{"mon\0')), (indexedDB.deleteDatabase('isekai-delivery').onsuccess = done))));
  await up(page, url + GARAGE);
  const none = await money(page);
  is(none !== 12345 && none >= 0, `everything is broken everywhere: a new garage did not open (${none})`);
  await context.close();
  await close();
}

if (wants('refused')) {
  says('A browser that refuses');
  const { url, close } = await serve(A, { more: { '/isekai-delivery/safe': bare } });
  // Another page of the same address has filled the store: what no longer fits is had back from the second one, and not what was there before it.
  const context = await browser.newContext(SMALL);
  const page = quiet(await context.newPage());
  await page.goto(`${url}safe`);
  await page.evaluate(async () => {
    await SAFE.openSafe();
    SAFE.writeSave({ ...SAFE.fresh(), money: 1000 });
    SAFE.keepText('isekai-valley-jobs', '{"eel":{"times":2}}');
    await new Promise((done) => setTimeout(done, 900));
    localStorage.removeItem('isekai-earlier');
    for (let n = 1 << 20; n >= 1; ) try { localStorage.setItem(`other${Math.random()}`, 'x'.repeat(n)); } catch { n >>= 1; }
    SAFE.writeSave({ ...SAFE.fresh(), money: 987654321 });
    SAFE.keepText('isekai-valley-jobs', '{"eel":{"times":3},"tea":{"times":1}}');
    await new Promise((done) => setTimeout(done, 900));
  });
  const opened = () => page.goto(`${url}safe`).then(() => page.evaluate(async () => (await SAFE.openSafe(), [SAFE.readSave().money, SAFE.readKept('isekai-valley-jobs')?.tea?.times, SAFE.mended.is, SAFE.setAside() && JSON.parse(SAFE.setAside().kept['isekai-garage-2']).money])));
  is(String(await opened()) === '987654321,1,false,', `a store that is full: it opens with ${await opened()}`);
  is(await page.evaluate(() => SAFE.replaceAll({ at: 1, kept: { 'isekai-garage-2': JSON.stringify({ ...SAFE.fresh(), money: 77 }) } })), 'a store that is full takes no code');
  is(String(await opened()) === '77,,false,987654321', `a store that is full, after a code: it opens with ${await opened()}`);
  await context.close();
  const refuse = {
    'the first store cannot be written to': () => (Storage.prototype.setItem = () => { throw new DOMException('no', 'QuotaExceededError'); }),
    'no store at all': () => {
      for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) Object.defineProperty(window, name, { get() { throw new DOMException('no', 'SecurityError'); } });
    },
  };
  for (const [what, does] of Object.entries(refuse)) {
    const context = await browser.newContext(SMALL);
    await context.addInitScript(does);
    const page = quiet(await context.newPage());
    await up(page, url + GARAGE);
    await page.evaluate(() => (__LAB__.money(4321), new Promise((done) => setTimeout(done, 1100))));
    is((await money(page)) === 4321, `${what}: the garage does not go on`);
    await up(page, url + GARAGE);
    const now = await money(page);
    is(what.startsWith('no') ? now !== 4321 : now === 4321, `${what}: after opening it again there are ${now}`);
    await context.close();
  }
  await close();
}

if (wants('code')) {
  says('Save codes');
  const { url, close } = await serve(A, { more: { '/isekai-delivery/safe': bare } });
  const [one, two] = [await browser.newContext(SMALL), await browser.newContext(SMALL)];
  const [here, there] = [quiet(await one.newPage()), quiet(await two.newPage())];
  await up(here, url + GARAGE);
  await here.evaluate(() => (localStorage.setItem('isekai-something-new', '{"a":[1,2,"three"]}'), __LAB__.money(55000)));
  const press = (page, what) => page.locator(`[data-with="${what}"]`).click();
  /** (With its clock stopped a page need not be drawn, and a machine that is busy gets to the next press sooner.) */
  const open = async (page) => (await page.evaluate(() => (__LAB__.manual = true, __LAB__.act('open', 'settings'))), await press(page, 'row:code'));
  await open(here);
  await press(here, 'press:copy');
  const code = await here.evaluate(() => navigator.clipboard.readText());
  is(/^ISEKAI1\.[A-Za-z0-9+-]+\.[0-9a-z]{7}$/.test(code), `the code is not one: ${code.slice(0, 40)}`);
  says(`a code of a new garage has ${code.length} letters`);
  await up(there, url + GARAGE);
  await there.evaluate(() => (__LAB__.money(88), new Promise((done) => setTimeout(done, 900))));
  const second = quiet(await two.newPage());
  await up(second, url + GARAGE);
  await second.evaluate(() => (window.WAS = true));
  await there.bringToFront();
  await open(there);
  const look = (text) =>
    there.evaluate(async (text) => {
      document.querySelector('#g-given').value = text;
      document.querySelector('[data-with="press:look"]').click();
      await new Promise((done) => setTimeout(done, 20));
      return document.querySelector('#g-wrong')?.textContent ?? '';
    }, text);
  const swapped = (text, at) => text.slice(0, at) + (text[at] === 'A' ? 'B' : 'A') + text.slice(at + 1);
  const RUBBISH = ['', '   ', 'hello', 'ISEKAI', 'ISEKAI1.', 'ISEKAI1.aaaa.0000000', code.slice(0, -1), code.slice(0, code.length / 2), code.slice(20), swapped(code, 40), code.replace('ISEKAI1', 'ISEKAI7'), '<img src=x onerror=alert(1)>', 'x'.repeat(300000), '\u0000\ud800', code.toLowerCase()];
  for (const text of RUBBISH) is((await look(text)).length > 10, `rubbish was not told for rubbish: ${text.slice(0, 30)}`);
  is((await money(there)) === 88, 'rubbish did harm');
  // And thousands that were changed by a letter, cut, doubled or made up: each is either refused or holds a garage with no page's code in it.
  const third = quiet(await one.newPage());
  await third.goto(`${url}safe`);
  const odd = await third.evaluate((code) => {
    const wrong = [];
    let taken = 0;
    const any = (n) => Math.floor(Math.random() * n);
    for (let i = 0; i < 4000; i++) {
      const [at, to] = [any(code.length), any(code.length)].sort((a, b) => a - b);
      const text = [code.slice(0, at) + String.fromCharCode(32 + any(90)) + code.slice(at + 1), code.slice(0, at) + code.slice(to), code.slice(0, to) + code.slice(at), code.slice(at, to)][i % 4];
      const read = SAFE.readCode(text);
      if (typeof read !== 'string' && ++taken && SAFE.holds(read).money !== 55000) wrong.push(text);
    }
    const bad = '<img src=x onerror=alert(1)>';
    const made = [{}, { money: 1e308, cars: {} }, { money: 5, cars: [] }, { money: 5, cars: { z: bad }, owed: { pay: 'x', words: bad, gifts: [bad] }, trips: bad, hung: [1], decor: 7, job: bad, done: { [bad]: bad } }, { money: -5, cars: null }];
    for (const garage of made) {
      const read = SAFE.readCode(SAFE.codeOf({ at: NaN, kept: { 'isekai-garage-2': JSON.stringify(garage), 'isekai-earlier': '{}', other: '{}', handling: bad, 'isekai-valley-found': JSON.stringify([bad]) } }));
      const back = SAFE.readCode(SAFE.codeOf({ at: 1, kept: { 'isekai-garage-2': JSON.stringify(garage), 'isekai-earlier': '{}', handling: bad, 'isekai-valley-found': JSON.stringify([bad]) } }));
      for (const each of [read, back]) if (typeof each !== 'string') SAFE.holds(each), SAFE.readSave(JSON.parse(each.kept['isekai-garage-2'])), (/[<>]/.test(JSON.stringify(each)) || 'isekai-earlier' in each.kept || 'other' in each.kept) && wrong.push(JSON.stringify(each));
    }
    return { wrong, taken };
  }, code);
  is(!odd.wrong.length, `codes that were made up get through: ${odd.wrong.slice(0, 2)}`);
  is((await there.evaluate(() => JSON.parse(localStorage.getItem('isekai-garage-2')).money)) === 88, 'rubbish did harm to what is kept');
  // As a messenger hands it over: broken into lines, with a greeting in front and marks nobody sees.
  await look(`Here it is: \u200b${code.replace(/(.{30})/g, '$1\n')}  Bye!`);
  const held = await there.locator('table.held').innerText();
  is(/55,000/.test(held) && /88/.test(held), `what is in the code is not shown beside what is here: ${held}`);
  is((await money(there)) === 88, 'it was taken over before anybody said so');
  await Promise.all([there.waitForEvent('load'), press(there, 'press:take')]);
  await there.waitForFunction(() => window.__LAB__?.ready, null, { timeout: 60000 });
  is((await money(there)) === 55000, 'the code was not taken over');
  is((await there.evaluate(() => localStorage.getItem('isekai-something-new'))) === '{"a":[1,2,"three"]}', 'a new thing that is kept did not come with the code');
  // The second page, open all the while with the old garage in it, must not write that over the new one.
  await second.waitForFunction(() => !window.WAS && window.__LAB__?.ready, null, { timeout: 30000 }).catch(() => is(false, 'the second page did not begin again'));
  is((await money(second)) === 55000, 'the second page has the old garage still');
  await second.close();
  await open(there);
  await press(there, 'press:before');
  await Promise.all([there.waitForEvent('load'), press(there, 'press:take')]);
  await there.waitForFunction(() => window.__LAB__?.ready, null, { timeout: 60000 });
  is((await money(there)) === 88, 'what was there before could not be had back');
  await one.close();
  await two.close();
  await close();
}

/** Until the worker has all of it, and which list that is. */
const whole = async (page, wants) => {
  for (const until = Date.now() + 80000; Date.now() < until; await wait(400)) {
    const has = await page.evaluate(async () => {
      const cache = (await caches.keys()).find((name) => name.endsWith(' page'));
      const res = cache && (await (await caches.open(cache)).match(location.href.split('?')[0]));
      return res ? /<meta name="files" content="([^"]+)"/.exec(await res.text())?.[1] : null;
    });
    if (has && (!wants || has === wants)) return has;
  }
  is(false, 'the game was not kept for playing without the net within 80 s');
};
const inStore = (page) => page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (name) => (await (await caches.open(name)).keys()).map(({ url }) => url)))).flat());
const road = async (page) => {
  await page.evaluate(async () => {
    const from = performance.now();
    if (!__LAB__.valley) __LAB__.way.pace.hurry();
    while (!__LAB__.way.ready && performance.now() - from < 60000) await new Promise((done) => setTimeout(done, 50));
    __LAB__.manual = true;
    await __LAB__.act('out');
    for (let i = 0; i < 600 && __LAB__.state().mode !== 'road'; i++) __LAB__.step(1 / 60, false);
    __LAB__.step(1 / 60);
  });
  return page.evaluate(() => __LAB__.state().mode);
};

if (wants('offline')) {
  says('Without the net');
  const { url, site, close } = await serve(A);
  const context = await browser.newContext(SMALL);
  const page = quiet(await context.newPage());
  await up(page, `${url}?quality=low`);
  is(!(await page.evaluate(() => navigator.serviceWorker.getRegistration())), 'the worker came before the garage was up');
  await page.evaluate(() => (__LAB__.money(2020), __LAB__.way.pace.hurry()));
  await whole(page);
  const has = await inStore(page);
  says(`${has.length} files are kept`);
  is(has.length > 60, 'too few files are kept');
  // Whether a phone's browser would offer it for the home screen; and the full screen, from the switch in the settings.
  const looks = await context.newCDPSession(page);
  const { errors, data } = await looks.send('Page.getAppManifest');
  is(!errors.length && data, `the manifest: ${JSON.stringify(errors)}`);
  const { installabilityErrors } = await looks.send('Page.getInstallabilityErrors');
  // (The window of a run is one that keeps nothing, and that alone is in its way.)
  const others = installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== 'in-incognito');
  is(!others.length, `it could not be put on the home screen: ${others}`);
  await page.evaluate(() => (__LAB__.manual = true, __LAB__.act('open', 'settings')));
  await page.locator('[data-with="row:full"]').click();
  await page.waitForFunction(() => document.fullscreenElement && document.querySelector('[data-with="row:full"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 5000 }).catch(() => is(false, 'the full screen does not come from its switch'));
  await page.locator('[data-with="row:full"]').click();
  await page.waitForFunction(() => !document.fullscreenElement && document.querySelector('[data-with="row:full"]')?.getAttribute('aria-checked') === 'false', null, { timeout: 5000 }).catch(() => is(false, 'the full screen does not go from its switch'));
  // (What the browser itself has kept for ten minutes must not be what helps: it is thrown away.)
  const line = await context.newCDPSession(page);
  await line.send('Network.clearBrowserCache');
  await page.close();
  site.down = true;
  const away = quiet(await context.newPage());
  await up(away, `${url}?quality=low`);
  is((await money(away)) === 2020, 'without the net: another garage');
  is((await road(away)) === 'road', 'without the net: the car does not get out');
  const cards = await away.evaluate(async () => {
    await __LAB__.act('home');
    for (let i = 0; i < 900 && __LAB__.state().mode !== 'home'; i++) __LAB__.step(1 / 60, false);
    await __LAB__.act('open', 'computer');
    return __LAB__.state();
  });
  is(cards.mode === 'home' && cards.panel === 'computer', 'without the net: not home again at the computer');
  await away.screenshot({ path: 'scratch/shots/keep_offline.jpg', type: 'jpeg' }).catch(() => {});
  await away.close();
  // A line that is there and answers nothing: a train, a full café.
  site.down = false;
  site.slow = 20000;
  const slow = quiet(await context.newPage());
  const from = Date.now();
  await slow.goto(url + GARAGE, { waitUntil: 'commit' });
  const took = Date.now() - from;
  says(`on a line that hangs the page is there after ${(took / 1000).toFixed(1)} s`);
  is(took < 6000, `a line that hangs: the page came after ${took} ms`);
  await slow.waitForFunction(() => window.__LAB__?.ready, null, { timeout: 40000 }).catch(() => is(false, 'a line that hangs: the garage did not open'));
  await context.close();
  await close();
}

if (wants('update')) {
  says('A new version while somebody plays');
  const { url, site, close } = await serve(A);
  const context = await browser.newContext(SMALL);
  const old = quiet(await context.newPage());
  await up(old, url + GARAGE);
  await up(old, `${url}?quality=low`);
  await old.evaluate(() => __LAB__.way.pace.hurry());
  is((await whole(old)) === listOf(A), 'the first version was not kept');
  // Half put up: the page is the new one's and a file is missing. The one that is whole must stay.
  const lame = path.join(root, 'half');
  fs.rmSync(lame, { recursive: true, force: true });
  fs.cpSync(B, lame, { recursive: true });
  fs.rmSync(path.join(lame, 'assets', fs.readdirSync(path.join(lame, 'assets')).find((name) => /^turbo/.test(name))));
  site.folder = lame;
  const ask = (page) => page.evaluate(() => navigator.serviceWorker.controller.postMessage({ do: 'keep' }));
  const answer = old.evaluate(() => new Promise((done) => navigator.serviceWorker.addEventListener('message', ({ data }) => (data.offline?.whole || data.offline?.failed) && done(data.offline))));
  await ask(old);
  const said = await answer;
  is(said.whole === listOf(A) && said.failed, `half a version was taken for a whole one: ${JSON.stringify(said)}`);
  site.folder = B;
  const heard = old.evaluate(() => new Promise((done) => navigator.serviceWorker.addEventListener('message', ({ data }) => data.offline?.whole && done(data.offline.whole))));
  await ask(old);
  is((await heard) === listOf(B), 'the new version was not kept');
  const both = await inStore(old);
  is(both.some((url) => /Two\.js$/.test(url)) && both.some((url) => /assets\/.*\.js$/.test(url) && !/Two\.js$/.test(url)), 'the old version was thrown away while it is played');
  is((await road(old)) === 'road' && !(await old.evaluate(() => self.VERSIONS)), 'the old page did not go on with its own files');
  await old.evaluate(async () => {
    await __LAB__.act('home');
    for (let i = 0; i < 900 && __LAB__.state().mode !== 'home'; i++) __LAB__.step(1 / 60, false);
    await __LAB__.act('open', 'settings');
    for (let i = 0; i < 40; i++) __LAB__.step(1 / 60, i === 39);
  });
  is(await old.locator('[data-with="row:newer"]').count(), 'nobody says that there is a newer game');
  await old.screenshot({ path: 'scratch/shots/keep_newer.jpg', type: 'jpeg' }).catch(() => {});
  const asked = [];
  old.on('request', (request) => asked.push(request.url()));
  await Promise.all([old.waitForEvent('load'), old.locator('[data-with="row:newer"]').click()]);
  await old.waitForFunction(() => window.__LAB__?.ready, null, { timeout: 60000 });
  is(!!(await old.evaluate(() => self.VERSIONS?.has('Two'))), 'opened again, it is still the old one');
  is(!asked.some((url) => /\/assets\/.*\.js$/.test(url) && !/Two\.js$/.test(url)), 'the new page asked for a file of the old one');
  // (It is asked again once this page is calm, and then nobody needs the old one.)
  await wait(500);
  const tidied = old.evaluate(() => new Promise((done) => navigator.serviceWorker.addEventListener('message', ({ data }) => data.offline?.whole && done(true))));
  await ask(old);
  await tidied;
  is(!(await inStore(old)).some((url) => /assets\/.*\.js$/.test(url) && !/Two\.js$/.test(url)), 'the old version was not thrown away');
  site.down = true;
  await up(old, url + GARAGE);
  is(await old.evaluate(() => self.VERSIONS?.has('Two')), 'without the net it is not the new one that opens');
  await context.close();
  await close();
}

if (wants('off')) {
  says('Switched off by a later release');
  const { url, site, close } = await serve(A);
  const context = await browser.newContext(SMALL);
  const page = quiet(await context.newPage());
  await up(page, `${url}?quality=low`);
  await page.evaluate(() => __LAB__.way.pace.hurry());
  await whole(page);
  site.folder = OFF;
  await up(page, `${url}?quality=low`);
  let left = true;
  for (const until = Date.now() + 50000; left && Date.now() < until; await wait(300)) left = await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()) || !!(await caches.keys()).length);
  is(!left, 'the worker or what it kept is still there');
  await up(page, url + GARAGE);
  is(!(await page.evaluate(() => navigator.serviceWorker.controller)), 'a worker still answers for the page');
  await context.close();
  await close();
}

if (wants('back')) {
  says('A release from before the worker, and phones that will not keep the files');
  const before = path.join(root, 'before');
  fs.rmSync(before, { recursive: true, force: true });
  fs.cpSync(A, before, { recursive: true });
  for (const name of ['sw.js', listOf(A)]) fs.rmSync(path.join(before, name));
  fs.writeFileSync(path.join(before, 'index.html'), fs.readFileSync(path.join(A, 'index.html'), 'utf8').replace(/<meta name="files"[^>]*>/, ''));
  const { url, site, close } = await serve(A);
  const context = await browser.newContext(SMALL);
  const page = quiet(await context.newPage());
  await up(page, `${url}?quality=low`);
  await page.evaluate(() => (__LAB__.money(616), __LAB__.way.pace.hurry()));
  await whole(page);
  site.folder = before;
  await up(page, url + GARAGE);
  is(!(await page.evaluate(() => document.querySelector('meta[name=files]'))) && (await money(page)) === 616, 'an older release was put back, and it is not what opens');
  is(!(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length + (await caches.keys()).length)), 'an older release was put back, and the worker is still there');
  await context.close();
  // No room: nothing of it stays, and the settings say so.
  site.folder = A;
  const small = await browser.newContext(SMALL);
  const tight = quiet(await small.newPage());
  await (await small.newCDPSession(tight)).send('Storage.overrideQuotaForOrigin', { origin: new URL(url).origin, quotaSize: 4e6 });
  await up(tight, url + GARAGE);
  const told = await tight.evaluate(async () => {
    const heard = new Promise((done) => navigator.serviceWorker.addEventListener('message', ({ data }) => (data.offline?.failed || data.offline?.whole) && done(data.offline)));
    navigator.serviceWorker.startMessages();
    await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    (await navigator.serviceWorker.ready).active.postMessage({ do: 'keep' });
    return heard;
  });
  is(told.failed === 'room' && !(await inStore(tight)).length, `a phone with no room for the files: ${JSON.stringify(told)}`);
  await small.close();
  await close();
  // A store that refuses, and one that never answers: the net has to do.
  for (const [what, does] of [['refuses', "Promise.reject(new Error('broken'))"], ['never answers', 'new Promise(() => {})']]) {
    const lame = path.join(root, 'lame');
    fs.rmSync(lame, { recursive: true, force: true });
    fs.cpSync(A, lame, { recursive: true });
    fs.writeFileSync(path.join(lame, 'sw.js'), `caches.open = caches.match = () => ${does};${fs.readFileSync(path.join(A, 'sw.js'), 'utf8')}`);
    const { url, close } = await serve(lame);
    const context = await browser.newContext(SMALL);
    const page = await context.newPage();
    await page.goto(`${url}icons/icon-48.png`);
    await page.evaluate(async () => (await navigator.serviceWorker.register('../sw.js'), await new Promise((done) => setTimeout(done, 800))));
    await up(page, url + GARAGE).catch(() => is(false, `the store of files ${what}: the game does not open`));
    await context.close();
    await close();
  }
}

if (wants('frame')) {
  says("In another site's frame, and at the root of a file server");
  const frame = (more) => `<!doctype html><title>Another site</title><link rel="icon" href="data:,"><body style="margin:0"><iframe ${more} style="border:0;width:100vw;height:100vh"></iframe>`;
  const { url, close } = await serve(A);
  const src = `src="${url}${GARAGE}"`;
  // (Another host name is another site: what is served at 127.0.0.1 is in the frame of one called localhost.)
  const other = await serve(A, { base: '/other/', more: { '/plain': frame(src), '/strict': frame(`${src} sandbox="allow-scripts"`), '/kept': frame(`${src} sandbox="allow-scripts allow-same-origin"`) } });
  const home = other.url.replace('127.0.0.1', 'localhost').replace('/other/', '');
  for (const kind of ['plain', 'kept', 'strict']) {
    const context = await browser.newContext(PHONE);
    const page = quiet(await context.newPage());
    await page.goto(`${home}/${kind}`, { waitUntil: 'commit' });
    const inside = await (await page.waitForSelector('iframe')).contentFrame();
    const there = await inside.waitForFunction(() => window.__LAB__?.ready, null, { timeout: 60000 }).then(() => true, () => false);
    if (!is(there, `in a frame (${kind}) the garage does not open`)) continue;
    await inside.evaluate(() => (__LAB__.manual = true, __LAB__.money(999)));
    await inside.evaluate(() => __LAB__.act('open', 'settings'));
    const rows = await inside.locator('.set b').allTextContents();
    is(!rows.includes('Without the net') && !rows.includes('On the home screen') && rows.includes('Save code'), `in a frame (${kind}) the settings are ${rows}`);
    await inside.evaluate(async () => (await __LAB__.act('set', 'row:code'), await __LAB__.act('set', 'press:copy'), await __LAB__.act('set', 'press:look')));
    is(/Paste the code/.test(await inside.locator('#g-wrong').textContent()), `in a frame (${kind}) the page for codes does not answer`);
    if (kind === 'plain') await page.screenshot({ path: 'scratch/shots/keep_frame.jpg', type: 'jpeg' });
    await context.close();
  }
  await close();
  await other.close();
  const top = await serve(A, { base: '/' });
  const context = await browser.newContext(PHONE);
  const page = quiet(await context.newPage());
  await up(page, `${top.url}?quality=low`);
  await page.evaluate(() => __LAB__.way.pace.hurry());
  await page.waitForFunction(() => __LAB__.way.ready, null, { timeout: 60000 });
  await wait(6500);
  is(!(await page.evaluate(() => navigator.serviceWorker.getRegistrations())).length, 'a worker at the root of a file server');
  is(!top.site.asked.some(({ name }) => name === 'sw.js'), 'the worker was asked for at the root of a file server');
  await context.close();
  await top.close();
}

await browser.close();
says(wrong.length ? `WRONG:\n  ${wrong.join('\n  ')}` : 'All checks hold.');
process.exit(wrong.length ? 1 : 0);
