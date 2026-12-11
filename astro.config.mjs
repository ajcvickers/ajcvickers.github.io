import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';
import remarkGemoji from 'remark-gemoji';

export default defineConfig({
  site: 'https://blog.oneunicorn.com',
  trailingSlash: 'always',
  integrations: [mdx()],
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
    // smartypants off: old posts keep their punctuation exactly as written.
    processor: unified({ remarkPlugins: [remarkGemoji], smartypants: false }),
  },
});
