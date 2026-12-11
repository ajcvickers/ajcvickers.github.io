import type { APIRoute } from 'astro';
import { getAllPosts } from '../lib/posts';

export const GET: APIRoute = async ({ site }) => {
  const paths = ['/', '/about/', '/archive/', ...(await getAllPosts()).map((post) => post.path)];
  const urls = paths.map((path) => `<url><loc>${new URL(path, site).href}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
