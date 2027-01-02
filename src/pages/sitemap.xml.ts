import type { APIRoute } from 'astro';
import { getArticles } from '../lib/content';
import { BOOKS, COURSES } from '../data/products';
import { SITE } from '../config/site';

const BUILD_DATE = new Date().toISOString().slice(0, 10);

export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const latest = articles[0]?.updated_at?.slice(0, 10) ?? BUILD_DATE;
  const urls: [string, string, string][] = [
    ['/', BUILD_DATE, '1.0'],
    ['/books', BUILD_DATE, '0.9'],
    ...BOOKS.map((b) => [`/books/${b.slug}`, BUILD_DATE, '0.9'] as [string, string, string]),
    ['/courses', BUILD_DATE, '0.9'],
    ...COURSES.map((c) => [`/courses/${c.slug}`, BUILD_DATE, '0.8'] as [string, string, string]),
    ['/learn', BUILD_DATE, '0.7'],
    ['/videos', BUILD_DATE, '0.7'],
    ['/tools', BUILD_DATE, '0.7'],
    ['/income-tax-regime-calculator', BUILD_DATE, '0.8'],
    ['/about', BUILD_DATE, '0.7'],
    ['/contact', BUILD_DATE, '0.5'],
    ['/resources', latest, '0.8'],
    ...articles.map((a) => [`/resources/${a.slug}`, (a.updated_at ?? a.published_at).slice(0, 10), '0.7'] as [string, string, string]),
    ...['/privacy-policy', '/terms', '/refund-policy', '/disclaimer', '/cookie-policy'].map((p) => [p, BUILD_DATE, '0.3'] as [string, string, string]),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, d, pr]) => `  <url><loc>${SITE.url}${p === '/' ? '/' : p}</loc><lastmod>${d}</lastmod><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
