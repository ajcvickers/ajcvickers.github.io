import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import remarkGemoji from 'remark-gemoji';

export default defineConfig({
  site: 'https://blog.oneunicorn.com',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
    // smartypants off: old posts keep their punctuation exactly as written.
    processor: unified({ remarkPlugins: [remarkGemoji], smartypants: false }),
  },
});
