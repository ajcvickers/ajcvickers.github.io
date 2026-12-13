import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// "2011-03-20 14:01" (no zone) is read as UTC, as the old site did.
const date = z.union([
  z.date(),
  z.string().transform((value) => new Date(`${value.trim().replace(' ', 'T')}Z`)),
]).pipe(z.date());

// Posts from before the revamp. Their files are never edited.
const archive = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/archive' }),
  schema: z.object({
    title: z.string(),
    date,
    permalink: z.string(),
    day: z.string(),
    month: z.string(),
    year: z.coerce.string(),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date,
    description: z.string(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    authors: z.array(z.string()).min(1),
    draft: z.boolean().default(false),
    comments: z.boolean().default(true),
  }),
});

export const collections = { archive, posts };
