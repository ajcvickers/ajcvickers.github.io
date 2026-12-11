// Builds with drafts, then shoots key pages in both themes at desktop and phone width.
// Fails if any page scrolls sideways.
import { execSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const outDir = 'dist-drafts';
const pages = {
  home: '/',
  about: '/about/',
  archive: '/archive/',
  'new-post': '/2026/12/11/sample/',
  'old-post': '/2020/04/10/nimbus/',
  'old-html-post': '/2011/03/28/extra-lazy-collection-count-with-ef-4-1-part-1/',
  'old-generics-post': '/2016/11/11/so-you-want-to-write-an-ef-core-provider/',
  noggin: '/noggin/',
};

execSync(`npx astro build --outDir ${outDir}`, { env: { ...process.env, SHOW_DRAFTS: '1' }, stdio: 'pipe' });
// Not `astro preview`: only one of those may run, and one is often already open.
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((request, response) => {
  let file = path.join(outDir, decodeURI(new URL(request.url, 'http://localhost').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;

try {
  const browser = await chromium.launch({ channel: 'msedge' });
  const wide = [];
  for (const colorScheme of ['light', 'dark']) {
    for (const width of [1280, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      for (const [name, path] of Object.entries(pages)) {
        await page.goto(origin + path, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 0) wide.push(`${name} at ${width}px is ${overflow}px too wide`);
        await page.screenshot({ path: `screenshots/${name}-${width}-${colorScheme}.png` });
      }
      await context.close();
    }
  }
  await browser.close();
  if (wide.length) throw new Error(wide.join('\n'));
  console.log('screenshots written, nothing scrolls sideways');
} finally {
  server.close();
}
