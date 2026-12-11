import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from 'cheerio';
import { fixtureLines, loadDist, readDist } from './helpers.mjs';

const site = 'https://blog.oneunicorn.com';
const feed = () => load(readDist('/feed.xml'), { xml: true });

test('feed keeps the live entry ids, so readers see nothing as new', () => {
  const $ = feed();
  assert.equal($('feed > id').text(), 'https://ajcvickers.github.io//feed.xml');
  assert.deepEqual($('entry > id').map((_, id) => $(id).text()).get(), fixtureLines('live-feed-ids.txt'));
});

test('feed entries link to the blog and carry the post body', () => {
  const $ = feed();
  for (const entry of $('entry').get()) {
    assert.ok($(entry).find('link').attr('href').startsWith(`${site}/`));
    assert.match($(entry).find('content').text(), /<p>/);
  }
});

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
