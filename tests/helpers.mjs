import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'node-html-parser';

const parseOptions = { blockTextElements: { script: true, style: true, noscript: true } };

export const fixtureLines = (name) =>
  readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean);

export const parseHtml = (html) => parse(html, parseOptions);

export const distFile = (urlPath) =>
  path.join('dist', urlPath.endsWith('/') ? `${urlPath}index.html` : urlPath);

export const readDist = (urlPath) => readFileSync(distFile(urlPath), 'utf8');

export const loadDist = (urlPath) => parseHtml(readDist(urlPath));

export const normalizeText = (element) =>
  element.textContent
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/—/g, '---')
    .replace(/–/g, '--')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
