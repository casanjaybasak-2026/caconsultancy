import type { APIRoute } from 'astro';
import { getArticles } from '../lib/content';
import { SITE } from '../config/site';

const PAGES = ['/', '/books', '/courses', '/learn', '/videos', '/tools', '/income-tax-regime-calculator', '/about', '/contact', '/privacy', '/terms', '/refund-policy', '/disclaimer', '/cookie-policy'];

export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const day = (a: { updated_at: string | null; published_at: string }) => (a.updated_at ?? a.published_at).slice(0, 10);
  const latest = articles.map(day).sort().pop() ?? SITE.contentUpdated;
  // lastmod is the real change date, not the build date: search engines ignore it once it proves unreliable.
  const urls: [string, string][] = [
    ...PAGES.map((p) => [p, SITE.contentUpdated] as [string, string]),
    ['/resources', latest > SITE.contentUpdated ? latest : SITE.contentUpdated],
    ...articles.map((a) => [`/resources/${a.slug}`, day(a)] as [string, string]),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, d]) => `  <url><loc>${SITE.url}${p}</loc><lastmod>${d}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
