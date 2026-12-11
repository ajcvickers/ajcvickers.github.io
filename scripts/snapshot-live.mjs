// Saves the live (pre-revamp) site so the new build can be compared against it.
// Run once before cutover; the fixtures are committed, the pages are not.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = 'https://blog.oneunicorn.com';

async function get(urlPath) {
  const response = await fetch(origin + urlPath);
  if (!response.ok) throw new Error(`${response.status} for ${urlPath}`);
  return response.text();
}

async function save(file, text) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
}

const sitemap = await get('/sitemap.xml');
// The old site emits https://ajcvickers.github.io//path in its sitemap and feed.
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, loc]) => '/' + new URL(loc).pathname.replace(/^\/+/, ''));

for (const urlPath of paths) {
  await save(path.join('.cache/live', urlPath, 'index.html'), await get(urlPath));
}

const feed = await get('/feed.xml');
await save('.cache/live/feed.xml', feed);
const entryIds = [...feed.matchAll(/<entry>.*?<id>([^<]+)<\/id>/gs)].map(([, id]) => id);

await save('tests/fixtures/live-urls.txt', paths.join('\n') + '\n');
await save('tests/fixtures/live-feed-ids.txt', entryIds.join('\n') + '\n');
console.log(`${paths.length} pages, ${entryIds.length} feed ids`);
