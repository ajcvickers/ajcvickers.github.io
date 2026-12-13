import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { distFile, fixtureLines, loadDist, normalizeText } from './helpers.mjs';

const oldPosts = fixtureLines('live-urls.txt').filter((p) => p !== '/' && p !== '/about/');
const htmlPages = readdirSync('dist', { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .map((file) => '/' + file.replaceAll('\\', '/').replace(/index\.html$/, ''));
const hrefs = ($, scope = 'a') => $(scope).map((_, a) => $(a).attr('href')).get();

test('header reads No Unicorns, with the tagline', () => {
  const $ = loadDist('/');
  assert.equal($('header .name').attr('aria-label'), 'No Unicorns');
  assert.equal(normalizeText($('header .tagline').text()), 'Only engineering.');
});

test('header links GitHub, Twitter and Bluesky, GitHub most prominently', () => {
  const $ = loadDist('/');
  assert.equal($('header .social a.primary').attr('href'), 'https://github.com/ajcvickers');
  const links = hrefs($, 'header .social a');
  assert.ok(links.includes('https://twitter.com/ajcvickers'));
  assert.ok(links.includes('https://bsky.app/profile/ajcvickers.bsky.social'));
});

test('every page links the archive and the feed from its footer', () => {
  for (const urlPath of htmlPages) {
    const links = hrefs(loadDist(urlPath), 'footer.foot a');
    assert.deepEqual(links, ['/archive/', '/feed.xml'], urlPath);
  }
});

test('no page layout links LinkedIn or calls Twitter X', () => {
  for (const urlPath of htmlPages) {
    const $ = loadDist(urlPath);
    $('article').remove();
    for (const a of $('a').get()) {
      assert.doesNotMatch($(a).attr('href') ?? '', /linkedin/i, urlPath);
      assert.notEqual($(a).text().trim(), 'X', urlPath);
    }
  }
});

test('home lists every old post', () => {
  const links = hrefs(loadDist('/'), 'main a');
  assert.deepEqual(oldPosts.filter((p) => !links.includes(p)), []);
});

test('archive keeps the topic index', () => {
  const links = hrefs(loadDist('/archive/'), 'main a');
  assert.deepEqual(oldPosts.filter((p) => p !== '/noggin/' && !links.includes(p)), []);
});

test('about page exists and claims no Microsoft role', () => {
  assert.doesNotMatch(loadDist('/about/')('main').text(), /Microsoft/);
});

test('there is a 404 page', () => {
  assert.ok(existsSync(path.join('dist', '404.html')));
});

test('old posts end with their up-to-date note', () => {
  const $ = loadDist('/2020/04/10/nimbus/');
  assert.match(normalizeText($('.up-to-date').text()), /up-to-date as of April 10th, 2020\./);
  assert.equal($('.up-to-date a').attr('href'), '/noggin/');
  assert.equal($('article .up-to-date').length, 0);
});

test('the web app manifest uses the new name', () => {
  const manifest = JSON.parse(readFileSync(path.join('dist', 'site.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'No Unicorns');
  assert.equal(manifest.short_name, 'No Unicorns');
});

test('every page offers a large picture for link previews', () => {
  for (const urlPath of htmlPages) {
    const $ = loadDist(urlPath);
    assert.equal($('meta[name="twitter:card"]').attr('content'), 'summary_large_image', urlPath);
    assert.ok($('meta[property="og:image:alt"]').attr('content'), urlPath);
    const image = $('meta[property="og:image"]').attr('content') ?? '';
    assert.match(image, /^https:\/\/blog\.oneunicorn\.com\/.+\.png$/, urlPath);
    // A PNG holds its width and height at bytes 16 to 23.
    const png = readFileSync(distFile(new URL(image).pathname));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], image);
  }
});

test('a post with its own picture shares that one', () => {
  const $ = loadDist('/2026/12/13/efcore-dapper-adonet-ai/');
  assert.equal(
    $('meta[property="og:image"]').attr('content'),
    'https://blog.oneunicorn.com/assets/efcore-dapper-adonet-ai/share.png',
  );
});
