import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from 'cheerio';
import { checkFeed } from './checks.mjs';
import { fixtureLines, loadDist, readDist } from './helpers.mjs';

const site = 'https://blog.oneunicorn.com';
test('feed keeps the live entry ids, links to the blog and carries post bodies', () => checkFeed('dist'));

test('sitemap lists every URL the old site had', () => {
  const $ = load(readDist('/sitemap.xml'), { xml: true });
  const listed = new Set($('loc').map((_, loc) => $(loc).text()).get());
  assert.deepEqual(fixtureLines('live-urls.txt').filter((p) => !listed.has(site + p)), []);
  assert.match(readDist('/robots.txt'), new RegExp(`Sitemap: ${site}/sitemap.xml`));
});

test('every old page has a canonical link and advertises the feed', () => {
  for (const urlPath of fixtureLines('live-urls.txt')) {
    const $ = loadDist(urlPath);
    assert.equal($('link[rel=canonical]').attr('href'), site + urlPath);
    assert.equal($('link[type="application/atom+xml"]').attr('href'), '/feed.xml');
  }
});
