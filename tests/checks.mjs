// Checks that must hold for the published build and for a build with new posts in it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { load } from 'cheerio';
import { fixtureLines } from './helpers.mjs';

const site = 'https://blog.oneunicorn.com';

export function checkFeed(outDir) {
  const $ = load(readFileSync(path.join(outDir, 'feed.xml'), 'utf8'), { xml: true });
  assert.equal($('feed > id').text(), 'https://ajcvickers.github.io//feed.xml');
  // New posts push old ones off the end; the old ones left must keep their ids and order.
  const ids = $('entry > id').map((_, id) => $(id).text()).get();
  const old = ids.filter((id) => id.startsWith('https://ajcvickers.github.io/'));
  assert.deepEqual(old, fixtureLines('live-feed-ids.txt').slice(0, old.length));
  for (const entry of $('entry').get()) {
    const link = $(entry).find('link').attr('href');
    const id = $(entry).find('id').text();
    assert.ok(link.startsWith(`${site}/`));
    if (!old.includes(id)) assert.equal(id, link);
    // An MDX post has no pre-rendered HTML and carries a summary instead.
    assert.match($(entry).find('content, summary').text(), old.includes(id) ? /<p>/ : /\S/);
  }
}

// readdir, not existsSync: Windows ignores case and GitHub Pages does not.
export function checkLocalReferences(outDir) {
  const files = readdirSync(outDir, { recursive: true }).map((file) => '/' + file.replaceAll('\\', '/'));
  const built = new Set(files);
  const missing = [];
  for (const file of files.filter((f) => f.endsWith('.html'))) {
    const $ = load(readFileSync(path.join(outDir, file), 'utf8'));
    for (const element of $('[src], [href]').get()) {
      const ref = $(element).attr('src') ?? $(element).attr('href');
      if (!ref.startsWith('/') || ref.startsWith('//')) continue;
      const target = decodeURI(ref.split(/[?#]/)[0]);
      const found = built.has(target) || built.has(`${target.replace(/\/$/, '')}/index.html`);
      if (!found) missing.push(`${file} -> ${ref}`);
    }
  }
  assert.deepEqual(missing, []);
}
