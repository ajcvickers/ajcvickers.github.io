import type { APIRoute } from 'astro';
import { getAllPosts, type Post } from '../lib/posts';

// Entry ids the old Jekyll site published, wrong host and doubled slash included.
// Feed readers match on them, so changing one would show an old post as new.
const legacyRoot = 'https://ajcvickers.github.io/';

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const cdata = (html: string) => `<![CDATA[${html.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;

function entry(post: Post, site: URL) {
  const url = new URL(post.path, site).href;
  const id = post.kind === 'archive' ? legacyRoot + post.path.replace(/\/$/, '') : url;
  // MDX has no pre-rendered HTML, so those entries carry the description.
  const body = post.entry.rendered?.html
    ? `<content type="html" xml:base="${url}">${cdata(post.entry.rendered.html)}</content>`
    : `<summary>${escape(post.kind === 'new' ? post.entry.data.description : post.title)}</summary>`;
  const date = post.date.toISOString();
  // Old posts fall under the feed's author; new ones name their own.
  const authors =
    post.kind === 'new' ? post.entry.data.authors.map((name) => `<author><name>${escape(name)}</name></author>\n`).join('') : '';
  return `<entry>
${authors}<title>${escape(post.title)}</title>
<link href="${url}" rel="alternate" type="text/html"/>
<published>${date}</published>
<updated>${date}</updated>
<id>${id}</id>
${body}
</entry>`;
}

export const GET: APIRoute = async ({ site }) => {
  const posts = (await getAllPosts()).slice(0, 10);
  const self = new URL('/feed.xml', site).href;
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>No Unicorns</title>
<subtitle>Only engineering.</subtitle>
<link href="${self}" rel="self" type="application/atom+xml"/>
<link href="${site!.href}" rel="alternate" type="text/html"/>
<updated>${posts[0].date.toISOString()}</updated>
<id>${legacyRoot}/feed.xml</id>
<author><name>Arthur Vickers</name></author>
${posts.map((post) => entry(post, site!)).join('\n')}
</feed>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml' } });
};
