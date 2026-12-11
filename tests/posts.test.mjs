import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test, { before } from 'node:test';
import { checkFeed, checkLocalReferences } from './checks.mjs';
import { fixtureLines, loadDist, loadHtml } from './helpers.mjs';

const samplePath = '/2026/12/11/sample/';
const drafts = (urlPath) => path.join('dist-drafts', urlPath, urlPath.endsWith('/') ? 'index.html' : '');
const loadDraft = (urlPath) => loadHtml(readFileSync(drafts(urlPath), 'utf8'));

before(() => {
  execSync('npx astro build --outDir dist-drafts', { env: { ...process.env, SHOW_DRAFTS: '1' }, stdio: 'pipe' });
});

test('a normal build contains no trace of a draft', () => {
  assert.equal(existsSync(path.join('dist', samplePath)), false);
  for (const file of readdirSync('dist', { recursive: true }).filter((f) => /\.(html|xml)$/.test(f))) {
    assert.ok(!readFileSync(path.join('dist', file), 'utf8').includes(samplePath), file);
  }
});

test('a drafts build has the post, its visual, and a link from home', () => {
  assert.equal(loadDraft(samplePath)('article .callout').length, 1);
  assert.equal(loadDraft('/')(`main a[href="${samplePath}"]`).length, 1);
  assert.ok(readFileSync(drafts('/feed.xml'), 'utf8').includes(samplePath));
});

test('new posts have Giscus comments that follow the theme', () => {
  const script = loadDraft(samplePath)('script[src="https://giscus.app/client.js"]');
  assert.equal(script.attr('data-repo'), 'ajcvickers/ajcvickers.github.io');
  assert.equal(script.attr('data-theme'), 'preferred_color_scheme');
  assert.equal(script.attr('data-mapping'), 'pathname');
  assert.match(script.attr('data-repo-id'), /^R_|^MDEw/);
  assert.match(script.attr('data-category-id'), /^DIC_/);
});

// A drafts build is what the site looks like once a new post is published.
test('the feed checks still pass with a new post in the feed', () => checkFeed('dist-drafts'));

test('local references in a build with a new post exist with exact case', () => checkLocalReferences('dist-drafts'));

test('old posts have no comments', () => {
  const withComments = fixtureLines('live-urls.txt').filter(
    (p) => p !== '/' && p !== '/about/' && loadDist(p)('script[src*="giscus"]').length > 0,
  );
  assert.deepEqual(withComments, []);
});
