import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = { path: string; title: string; date: Date } & (
  | { kind: 'archive'; entry: CollectionEntry<'archive'> }
  | { kind: 'new'; entry: CollectionEntry<'posts'> }
);

const datePath = (date: Date) => date.toISOString().slice(0, 10).replaceAll('-', '/');

const withSlashes = (value: string) => `/${value.replace(/^\/+|\/+$/g, '')}/`;

/** Every published post, newest first. */
export async function getAllPosts(): Promise<Post[]> {
  const archive: Post[] = (await getCollection('archive')).map((entry) => ({
    path: withSlashes(entry.data.permalink),
    title: entry.data.title,
    date: entry.data.date,
    kind: 'archive',
    entry,
  }));
  const showDrafts = process.env.SHOW_DRAFTS === '1';
  const added: Post[] = (await getCollection('posts', ({ data }) => showDrafts || !data.draft)).map((entry) => ({
    path: withSlashes(`${datePath(entry.data.date)}/${entry.id}`),
    title: entry.data.title,
    date: entry.data.date,
    kind: 'new',
    entry,
  }));
  return [...added, ...archive].sort((a, b) => b.date.getTime() - a.date.getTime());
}
