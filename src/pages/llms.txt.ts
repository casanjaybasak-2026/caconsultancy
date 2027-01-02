import type { APIRoute } from 'astro';
import { getArticles } from '../lib/content';
import { BOOKS, COURSES, isOnSale } from '../lib/catalog';
import { SITE, YOUTUBE_URL } from '../config/site';

export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const u = (p: string) => `${SITE.url}${p}`;
  const body = `# CA Sanjay Basak: money books, courses and video lessons

> Education site by CA Sanjay Kumar Basak, FCA, a Chartered Accountant since 2002. It offers large-print money workbooks, education-only courses, one-minute video lessons, free guides and a tax regime calculator. It does not offer audit, tax filing, GST filing, consultations or any other client service.

Key facts:
- Author: CA Sanjay Kumar Basak, FCA (also written CA S K Basak). Publisher: Basak & Co, West Bengal, India.
- Books are sold on Amazon, not on this site.
- Courses: free starter lessons, with a free waitlist for paid courses.
- All content is general education, not personal advice.

## Books
${BOOKS.map((b) => `- [${b.title}](${u('/books')}#${b.id}): ${b.subtitle}. ${isOnSale(b) ? `On Amazon: ${b.amazonUrl}` : 'Coming soon on Amazon.'}`).join('\n')}

## Courses
${COURSES.map((c) => `- [${c.title}](${u('/courses')}): ${c.description}`).join('\n')}

## Learn
- [Start here](${u('/learn')}): the learning path
- [Videos](${u('/videos')}): one-minute lessons, also on [YouTube](${YOUTUBE_URL})
- [Free tools](${u('/tools')}): calculator and 7-day money tracker
- [Old vs new tax regime calculator](${u('/income-tax-regime-calculator')}): compares salaried tax for tax year 2026-27 and FY 2025-26
- [About the author](${u('/about')})
- [Contact](${u('/contact')})

## Guides
${articles.map((a) => `- [${a.title}](${u('/resources/' + a.slug)}): ${a.excerpt}`).join('\n')}

## Policies
- [Disclaimer](${u('/disclaimer')})
- [Privacy policy](${u('/privacy')})
- [Terms of use](${u('/terms')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
