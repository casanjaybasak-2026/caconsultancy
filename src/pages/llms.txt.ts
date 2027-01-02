import type { APIRoute } from 'astro';
import { getArticles } from '../lib/content';
import { BOOKS, COURSES } from '../data/products';
import { SITE } from '../config/site';

export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const u = (p: string) => `${SITE.url}${p}`;
  const body = `# CA Sanjay Basak, FCA — Money workbooks, courses and short lessons

> CA Sanjay Basak, FCA is a Chartered Accountant (since 2002), author and educator in Kolkata, India. This site offers large-print money workbooks, education-only courses, free tools and short video lessons.

Key facts:
- General education only. No consultation, tax filing, GST filing, audit or other client services are offered.
- Books are sold on Amazon. A book's page shows its Amazon link once the listing is live.
- Courses have free starter material; paid versions are on a waitlist.

## Books
${BOOKS.map((b) => `- [${b.title}](${u('/books/' + b.slug)}): ${b.description}`).join('\n')}

## Courses
${COURSES.map((c) => `- [${c.title}](${u('/courses/' + c.slug)}): ${c.description}`).join('\n')}

## Other pages
- [Videos](${u('/videos')}): one-minute money lessons
- [Free tools](${u('/tools')})
- [Old vs new tax regime calculator](${u('/income-tax-regime-calculator')})
- [About the author](${u('/about')})
- [Contact](${u('/contact')})

## Guides
${articles.map((a) => `- [${a.title}](${u('/resources/' + a.slug)}): ${a.excerpt}`).join('\n')}

## Policies
- [Privacy policy](${u('/privacy-policy')})
- [Terms of use](${u('/terms')})
- [Refund policy](${u('/refund-policy')})
- [Disclaimer](${u('/disclaimer')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
