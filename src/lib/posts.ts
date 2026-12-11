import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = {
  path: string;
  title: string;
  date: Date;
  kind: 'archive';
  entry: CollectionEntry<'archive'>;
};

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
  return archive.sort((a, b) => b.date.getTime() - a.date.getTime());
}
