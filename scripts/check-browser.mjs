// Opens the built site in headless Chrome and checks what the other scripts cannot see: privacy promises, search tags,
// the header's buttons, and that the page stays complete when the background scene cannot run.
// Run after `npm run build`. Set CHROME to the browser binary if it is not at the default macOS location.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { serveDist } from './serve-dist.mjs';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pages = readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => `/${f.replaceAll('\\', '/').replace(/index\.html$/, '')}`);
const site = 'https://ruslanhasanov.de';
const projects = readdirSync(join(dist, '../src/content/projects/en')).filter((f) => f.endsWith('.md'));
const indexable = ['/', '/de/'].flatMap((base) => [base, ...projects.map((f) => base + 'work/' + f.slice(0, -3) + '/')]);
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

const problems = [];
let checks = 0;
const expect = (ok, message) => {
  checks++;
  if (!ok) problems.push(message);
};

sitemap();
if (problems.length) throw new Error(problems.join('\n'));

const server = createServer(serveDist(dist));
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

const profile = mkdtempSync(join(tmpdir(), 'check-browser-'));
const browser = spawn(chrome, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-background-networking', '--disable-component-update',
  '--disable-sync', '--disable-default-apps', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const giveUp = setTimeout(() => {
  console.error('Chrome did not finish within 90 seconds.');
  browser.kill();
  process.exit(1);
}, 90_000);
const debugPort = await new Promise((done, fail) => {
  browser.on('error', fail);
  browser.stderr.on('data', (chunk) => {
    const port = String(chunk).match(/127\.0\.0\.1:(\d+)/)?.[1];
    if (port) done(port);
  });
});
const debug = (path, method = 'GET') => fetch(`http://127.0.0.1:${debugPort}/json/${path}`, { method });

/** Opens a page in its own tab. `before` runs ahead of the page's scripts. */
async function open(path, { width = 1280, height = 800, before = '', reducedMotion = false, noScript = false, scheme = 'dark', wait = 900 } = {}) {
  const tab = await (await debug('new?about:blank', 'PUT')).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((done) => (socket.onopen = done));
  const answers = new Map();
  const seen = { requests: [], errors: [] };
  let id = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) answers.get(message.id)?.(message.result);
    if (message.method === 'Network.requestWillBeSent') seen.requests.push(message.params.request.url);
    if (message.method === 'Runtime.exceptionThrown') seen.errors.push(message.params.exceptionDetails.exception?.description ?? 'error');
  };
  const send = (method, params = {}) => new Promise((done) => {
    answers.set(++id, done);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }))?.result?.value;
  for (const domain of ['Page', 'Runtime', 'Network', 'DOM']) await send(`${domain}.enable`);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' },
  ] });
  if (before) await send('Page.addScriptToEvaluateOnNewDocument', { source: before });
  if (noScript) await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.navigate', { url: origin + path });
  await pause(wait);
  return {
    run, send, seen,
    until: async (expression, limit = 8000) => {
      for (let t = 0; t < limit; t += 150) {
        if (await run(expression)) return true;
        await pause(150);
      }
      return false;
    },
    press: async (key) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
    },
    close: async () => {
      socket.close();
      await debug(`close/${tab.id}`);
    },
  };
}
const htmlClass = 'document.documentElement.className';
const has = (name) => `document.documentElement.classList.contains('${name}')`;

async function everyPage(path) {
  const page = await open(path);
  await page.run('document.fonts.ready.then(() => true)');
  const facts = await page.run(`({
    cookies: document.cookie, stored: localStorage.length, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang,
    robots: document.querySelector('meta[name=robots]')?.content ?? '', canonical: document.querySelector('link[rel=canonical]')?.href ?? '',
    languages: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map((l) => l.hreflang + '=' + l.href).sort().join(),
    font: [...document.fonts].some((face) => face.family.replace(/["']/g, '') === 'VT323' && face.status === 'loaded')
      && getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, '') === 'VT323'
      && document.fonts.check('20px VT323'),
  })`);
  const outside = page.seen.requests.filter((url) => !/^(data|blob|about):/.test(url) && new URL(url).origin !== origin);
  expect(!outside.length, `${path}: asks other servers: ${outside.join(', ')}`);
  expect(!facts.cookies && !facts.stored, `${path}: stores something before a click`);
  expect(facts.h1 === 1, `${path}: ${facts.h1} main headings`);
  expect(facts.lang === (path.startsWith('/de/') ? 'de' : 'en'), `${path}: language is "${facts.lang}"`);
  expect(facts.font, `${path}: the font is not loaded`);
  expect(!page.seen.errors.length, `${path}: script error: ${page.seen.errors[0]}`);
  if (indexable.includes(path)) {
    const en = path.startsWith('/de/') ? path.slice(3) : path;
    expect(facts.canonical === site + path, `${path}: canonical is "${facts.canonical}"`);
    expect(facts.languages === `de=${site}/de${en},en=${site}${en},x-default=${site}${en}`, `${path}: hreflang is "${facts.languages}"`);
    expect(!facts.robots.includes('noindex'), `${path}: must be indexable`);
  } else expect(facts.robots.includes('noindex'), `${path}: must be noindex`);
  await page.close();
}

function sitemap() {
  const expected = [...indexable, '/imprint/', '/privacy/', '/de/impressum/', '/de/datenschutz/', '/404.html'];
  expect([...pages].sort().join() === expected.sort().join(), `built pages differ from source routes: ${pages.join(' ')}`);
  const listed = readdirSync(dist).filter((f) => /^sitemap-\d+\.xml$/.test(f))
    .flatMap((f) => [...readFileSync(join(dist, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  expect(listed.sort().join() === indexable.map((path) => site + path).sort().join(), `sitemap lists ${listed.join(' ')}`);
}

async function theme() {
  // Capture the stored choice when the parser first exposes the body, before it can paint.
  const before = `
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      window.initialTheme = document.documentElement.dataset.theme ?? '';
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });`;
  const page = await open('/', { scheme: 'light', before });
  const state = `[document.documentElement.dataset.theme, localStorage.getItem('theme'), document.querySelector('meta[name=theme-color]').content].join()`;
  await page.run(`document.querySelector('.theme-toggle').click()`);
  expect((await page.run(state)) === 'dark,dark,#070b16', `theme button: ${await page.run(state)}`);
  await page.send('Page.navigate', { url: `${origin}/de/` });
  expect(await page.until("location.pathname === '/de/' && window.initialTheme === 'dark'"), 'theme: saved choice missing when body appeared');
  expect((await page.run(state)) === 'dark,dark,#070b16', `theme on the next page: ${await page.run(state)}`);
  await page.run('localStorage.clear()');
  await page.close();
}

async function menu() {
  const page = await open('/', { width: 390 });
  const state = `[document.querySelector('.menu-toggle').ariaExpanded, getComputedStyle(document.querySelector('.nav')).display !== 'none'].join()`;
  const button = `document.querySelector('.menu-toggle')`;
  expect((await page.run(state)) === 'false,false', 'menu: not closed at the start');
  await page.run(`${button}.click()`);
  expect((await page.run(state)) === 'true,true', 'menu: does not open');
  await page.press('Escape');
  expect((await page.run(state)) === 'false,false' && (await page.run(`document.activeElement === ${button}`)), 'menu: Escape does not close it and return the focus');
  await page.run(`${button}.click(); document.querySelector('.nav a').click()`);
  expect((await page.run(state)) === 'false,false', 'menu: a link does not close it');
  await page.close();
}

async function boxesAppear() {
  const page = await open('/');
  await page.run(`document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('#work').scrollIntoView()`);
  const shown = `(() => {
    const boxes = [...document.querySelectorAll('.rise')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.top < innerHeight * .8 && r.bottom > 0;
    });
    return boxes.some((e) => e.closest('#work')) && boxes.every((e) => getComputedStyle(e).opacity === '1');
  })()`;
  expect(await page.until(shown, 3000), 'boxes: scrolled into view, but they never appear');
  await page.close();
}

async function languageLink(path, twin) {
  const page = await open(path, { wait: 300 });
  const href = await page.run(`document.querySelector('.lang a').getAttribute('href')`);
  expect(href === twin, `${path}: language link goes to ${href}`);
  await page.close();
}

/** Counts the pictures the scene draws and notes when its maps are in use. */
const counting = `
  window.drawn = 0; window.maps = 0; window.passes = 0;
  const gl = WebGL2RenderingContext.prototype, clear = gl.clear, mips = gl.generateMipmap;
  const draw = gl.drawArrays;
  gl.drawArrays = function (...a) { window.passes++; return draw.apply(this, a); };
  gl.clear = function (...a) { window.drawn++; return clear.apply(this, a); };
  gl.generateMipmap = function (...a) { window.maps++; return mips.apply(this, a); };`;
/** A tab in the background: hidden, and the browser holds every frame back until it is shown. */
const background = `
  let hidden = true; const held = new Map(); const ask = window.requestAnimationFrame.bind(window), drop = window.cancelAnimationFrame.bind(window); let n = 1e6;
  Object.defineProperty(document, 'hidden', { get: () => hidden });
  window.requestAnimationFrame = (f) => { if (!hidden) return ask(f); held.set(++n, f); return n; };
  window.cancelAnimationFrame = (id) => (held.delete(id) ? undefined : drop(id));
  window.showTab = () => { hidden = false; document.dispatchEvent(new Event('visibilitychange')); held.forEach((f) => ask(f)); held.clear(); };`;

function requestedMaps(page) {
  return page.seen.requests.filter((url) => /\/(day|lights|clouds|relief)[.-].*\.webp$/.test(new URL(url).pathname));
}

async function tabletRoute(width, height, path) {
  const page = await open(path, { width, height, before: counting });
  await page.until(has('scene'));
  await page.run(`document.documentElement.style.scrollBehavior = 'auto';
    scrollBy(0, document.querySelector('#about').getBoundingClientRect().top);`);
  const clear = `(() => {
    const text = document.querySelector('#h-about').getBoundingClientRect();
    const labels = [...document.querySelectorAll('[data-city]')];
    return labels.length === 4 && labels.every((e) => {
      const r = e.getBoundingClientRect();
      return Number(getComputedStyle(e).opacity) > .9 && r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= text.top;
    });
  })()`;
  expect(await page.until(clear), `${path} at ${width}: route labels clipped, missing or overlapping About`);
  await page.close();
}

async function scene() {
  let page = await open('/', { before: counting });
  expect(await page.until('drawn > 10 && maps === 5'), `scene: does not run (${await page.run('drawn')} pictures, ${await page.run('maps')} maps)`);
  expect(await page.run(has('live-globe')), 'scene: the globe is not live');
  // scroll-padding-top stops scrollIntoView above the section, so one screen more would end just before the last city.
  await page.run(`document.documentElement.style.scrollBehavior = 'auto';
    document.querySelector('#about').scrollIntoView(); scrollBy(0, innerHeight * 1.05);`);
  const visibleCities = `[...document.querySelectorAll('[data-city]')].filter((e) => Number(getComputedStyle(e).opacity) > .5).length`;
  expect(await page.until(visibleCities + ' === 4'), 'scene: route never completed before context loss');
  await page.run(`document.querySelector('#sky').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`);
  expect(await page.until(`!${has('scene')} && ${has('no-scene')}`), `scene: no fallback after the graphics chip gives up (${await page.run(htmlClass)})`);
  expect((await page.run(visibleCities)) === 0, 'scene: floating city names after context loss');
  expect((await page.run(`document.querySelector('.ending').offsetHeight`)) === 0, 'scene: empty space stays at the end without the scene');
  await page.close();

  page = await open('/', { before: counting + background });
  await page.run('showTab()');
  expect(await page.until('drawn > 10'), 'scene: does not start when a background tab comes to the front');
  const before = await page.run('drawn');
  const frames = await page.run('new Promise((r) => { let n = 0; const f = () => (++n < 40 ? requestAnimationFrame(f) : r(n)); requestAnimationFrame(f); })');
  expect((await page.run('drawn')) - before <= frames + 4, 'scene: draws more than once per frame after a tab switch');
  await page.close();

  page = await open('/', { before: `HTMLCanvasElement.prototype.getContext = () => null` });
  expect(await page.run(`${has('no-scene')} && document.querySelector('.about').offsetHeight < innerHeight * 1.6`), 'no WebGL2: the page is not in its short form');
  await page.close();

  page = await open('/', { before: counting, reducedMotion: true, wait: 2500 });
  const still = await page.run('drawn');
  await pause(400);
  expect(still > 0 && (await page.run('drawn')) === still, 'reduced motion: the scene keeps moving');
  expect(await page.run(`document.querySelectorAll('.rise').length >= 4 && [...document.querySelectorAll('.rise')].slice(0, 4).every((e) => getComputedStyle(e).transitionDuration === '0s')`), 'reduced motion: boxes still fade in');
  await page.close();

  await tabletRoute(768, 1024, '/');
  await tabletRoute(820, 1180, '/de/');

  page = await open('/', { before: counting, scheme: 'light', reducedMotion: true });
  expect(await page.until('passes > 0'), 'reduced motion: missing daylight scene');
  expect(!requestedMaps(page).length, 'reduced motion: light hero requested Earth maps');
  await page.close();

  page = await open('/imprint/', { before: counting, scheme: 'light', wait: 2000 });
  // An idle reading page copies the sky every other frame and redraws clouds every second copy.
  const passes = await page.run(`new Promise((resolve) => {
    const start = window.passes;
    let frames = 0;
    function next() {
      if (++frames === 40) resolve(window.passes - start);
      else requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
  })`);
  expect(passes >= 28 && passes <= 32, `idle light theme: ${passes} passes in 40 frames`);
  expect(!requestedMaps(page).length, 'day theme: requested maps on a reading page');
  expect((await page.run('maps')) === 0, 'day theme: loads the Earth on a page that does not show it');
  await page.close();
}

async function withoutScript() {
  const page = await open('/', { width: 390, noScript: true });
  const { root } = await page.send('DOM.getDocument', { depth: 0 });
  const visible = async (selector) => {
    const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    return Boolean((await page.send('DOM.getBoxModel', { nodeId }))?.model?.height);
  };
  expect(await visible('.nav a'), 'no JavaScript: the menu is closed');
  expect(!(await visible('.theme-toggle')), 'no JavaScript: the theme button is shown but cannot work');
  await page.close();
}

try {
  for (let i = 0; i < pages.length; i += 5) await Promise.all(pages.slice(i, i + 5).map(everyPage));
  await theme(); // alone: it writes to localStorage
  await Promise.all([
    menu(), withoutScript(), boxesAppear(), languageLink('/work/llm-forecasting/', '/de/work/llm-forecasting/'), languageLink('/de/impressum/', '/imprint/'), languageLink('/404.html', '/de/'),
  ]);
  await scene();
} finally {
  clearTimeout(giveUp);
  const closed = new Promise((done) => browser.once('close', done));
  browser.kill();
  await closed;
  server.close();
  server.closeAllConnections();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(`${checks} checks on ${pages.length} pages.`);
if (problems.length) {
  console.error(`${problems.length} problems:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('Privacy, search tags, header and background scene are fine.');
