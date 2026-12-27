// Opens every built page in headless Chrome at common phone, tablet and desktop widths and fails when
// a page scrolls sideways, or the header takes more than one row, breaks a label onto two lines, squashes
// its theme button or runs past the page margin.
// Run after `npm run build`. Set CHROME to the browser binary if it is not at the default macOS location.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const widths = [320, 360, 375, 390, 412, 600, 768, 821, 881, 900, 960, 961, 1024, 1100, 1280];
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

const pages = readdirSync(dist, { recursive: true })
  .filter((f) => f.endsWith('.html'))
  .map((f) => '/' + relative(dist, join(dist, f)).replace(/index\.html$/, ''));

/** Runs in the browser: loads each page in an iframe per width and reports the problems as JSON. */
async function measure(pages, widths) {
  const problems = [];
  let measured = 0;
  for (const page of pages) {
    await Promise.all(
      widths.map(async (width) => {
        const frame = document.createElement('iframe');
        frame.style.cssText = `width:${width}px;height:800px;border:0`;
        frame.src = page;
        await new Promise((done) => {
          frame.onload = done;
          document.body.append(frame);
        });
        const doc = frame.contentDocument;
        await doc.fonts.ready;
        const root = doc.documentElement;
        const at = `${page} at ${width}px`;
        if (root.scrollWidth > root.clientWidth) problems.push(`${at}: content is ${root.scrollWidth}px wide`);
        const tops = [...doc.querySelectorAll('.bar > *')]
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0)
          .map((r) => (r.top + r.bottom) / 2);
        if (!tops.length) problems.push(`${at}: no header found`);
        if (Math.max(...tops) - Math.min(...tops) > 4) problems.push(`${at}: header takes more than one row`);
        const bar = doc.querySelector('.bar');
        const edge = bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight);
        if ([...bar.children].some((el) => el.getBoundingClientRect().right > edge + 0.5))
          problems.push(`${at}: header runs past the page margin`);
        const toggle = doc.querySelector('.theme-toggle').getBoundingClientRect();
        if (toggle.width < toggle.height - 0.5) problems.push(`${at}: theme button is squashed`);
        for (const label of doc.querySelectorAll('.brand span, .nav a')) {
          if (label.offsetParent && new Set([...label.getClientRects()].map((r) => r.top)).size > 1)
            problems.push(`${at}: "${label.textContent.trim()}" breaks onto two lines`);
        }
        measured++;
        frame.remove();
      }),
    );
  }
  const result = document.createElement('pre');
  result.id = 'result';
  result.textContent = encodeURIComponent(JSON.stringify({ measured, problems }));
  document.body.append(result);
}

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (path === '/__measure') {
    res.setHeader('content-type', 'text/html');
    res.end(`<body><script>(${measure})(${JSON.stringify(pages)}, ${JSON.stringify(widths)})</script>`);
    return;
  }
  const file = join(dist, path.endsWith('/') ? `${path}index.html` : path);
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.statusCode = 404;
    res.end();
    return;
  }
  res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const profile = mkdtempSync(join(tmpdir(), 'check-layout-'));
const browser = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--disable-background-networking',
  '--disable-component-update', '--disable-sync', '--disable-default-apps', `--user-data-dir=${profile}`,
  '--virtual-time-budget=30000', '--timeout=45000', '--dump-dom', `http://127.0.0.1:${server.address().port}/__measure`,
], { stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 });

let result;
try {
  result = await new Promise((done, fail) => {
    let html = '';
    browser.on('error', fail);
    browser.stdout.on('data', (chunk) => {
      html += chunk;
      const found = html.match(/<pre id="result">([^<]*)<\/pre>/);
      if (found) done(JSON.parse(decodeURIComponent(found[1])));
    });
    browser.on('close', () => fail(new Error('Chrome closed without a result')));
  });
} finally {
  if (browser.exitCode === null && browser.pid) {
    const closed = new Promise((done) => browser.once('close', done));
    browser.kill();
    await closed;
  }
  server.close();
  server.closeAllConnections();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(`Measured ${result.measured} of ${pages.length * widths.length} page and width combinations.`);
if (result.problems.length || result.measured !== pages.length * widths.length) {
  console.error(`${result.problems.length} layout problems:\n` + result.problems.join('\n'));
  process.exit(1);
}
console.log('No sideways scrolling, header on one row.');
