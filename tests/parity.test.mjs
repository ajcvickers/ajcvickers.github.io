import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { distFile, fixtureLines, loadDist, loadHtml, normalizeText, readDist } from './helpers.mjs';

const oldPosts = fixtureLines('live-urls.txt').filter((p) => p !== '/' && p !== '/about/');
const liveFile = (urlPath) => path.join('.cache/live', urlPath, 'index.html');

// The old layout wraps the post in <main>, followed by an <hr/> and its up-to-date note.
function livePostBody(html) {
  const main = html.slice(html.indexOf('>', html.indexOf('<main')) + 1, html.lastIndexOf('</main>'));
  const body = main.slice(0, main.lastIndexOf('<div class="things-change">'));
  return loadHtml(body.replace(/<hr\s*\/?>\s*$/, '')).text();
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  );

test('every old post URL is built', () => {
  assert.equal(oldPosts.length, 81);
  const missing = oldPosts.filter((p) => !existsSync(distFile(p)));
  assert.deepEqual(missing, []);
});

test('old post text matches the live site', { skip: !existsSync('.cache/live') && 'run npm run snapshot' }, () => {
  const different = [];
  for (const urlPath of oldPosts) {
    const expected = normalizeText(livePostBody(readFileSync(liveFile(urlPath), 'utf8')));
    const actual = normalizeText(loadDist(urlPath)('article').text());
    if (actual !== expected) {
      let at = 0;
      while (actual[at] === expected[at]) at++;
      different.push(`${urlPath}\n  live: ${expected.slice(at - 40, at + 60)}\n  new:  ${actual.slice(at - 40, at + 60)}`);
    }
  }
  assert.equal(different.length, 0, `${different.length} differ:\n${different.join('\n')}`);
});

test('local asset references exist with exact case', () => {
  // readdir, not existsSync: Windows ignores case and GitHub Pages does not.
  const built = new Set(walk('dist').map((file) => '/' + path.relative('dist', file).replaceAll('\\', '/')));
  const missing = [];
  for (const urlPath of oldPosts) {
    for (const [, ref] of readDist(urlPath).matchAll(/(?:src|href)="(\/assets\/[^"#?]+)/g)) {
      if (!built.has(decodeURI(ref))) missing.push(`${urlPath} -> ${ref}`);
    }
  }
  assert.deepEqual(missing, []);
});
