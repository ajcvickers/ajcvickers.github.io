import { readFileSync } from 'node:fs';
import path from 'node:path';
import { load } from 'cheerio';

export const fixtureLines = (name) =>
  readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean);

export const distFile = (urlPath) =>
  path.join('dist', urlPath.endsWith('/') ? `${urlPath}index.html` : urlPath);

export const readDist = (urlPath) => readFileSync(distFile(urlPath), 'utf8');

// cheerio parses as a browser does, which matters for the unescaped <T> in old posts.
export const loadHtml = (html) => load(html);

export const loadDist = (urlPath) => loadHtml(readDist(urlPath));

export const normalizeText = (text) =>
  text
    // The old site drew emoji as <img>, which has no text.
    .replace(/[\p{Extended_Pictographic}‍️]/gu, '')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/—/g, '---')
    .replace(/–/g, '--')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
