// Builds with drafts, then shoots key pages in both themes at desktop and phone width.
// Fails if any page scrolls sideways.
import { execSync, spawn } from 'node:child_process';
import { chromium } from 'playwright';

const outDir = 'dist-drafts';
const port = 4399;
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
const server = spawn('node', ['node_modules/astro/bin/astro.mjs', 'preview', '--outDir', outDir, '--port', String(port)]);
const origin = `http://localhost:${port}`;

try {
  for (let tries = 0; ; tries++) {
    try { await fetch(origin); break; }
    catch (error) { if (tries > 50) throw error; await new Promise((done) => setTimeout(done, 200)); }
  }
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
  server.kill();
}
