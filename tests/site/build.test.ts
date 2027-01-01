// Post-build checks over dist/. Run `npm run build` first.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { RETIRED } from '../../worker/routes';
import { BOOKS, isOnSale } from '../../src/lib/catalog';

const ORIGIN = 'https://ca-sk-basak-consultancy.in';
const built = existsSync('dist/index.html');
const fileFor = (path: string) => (path === '/' ? 'dist/index.html' : `dist${path}.html`);
const html = (path: string) => readFileSync(fileFor(path), 'utf8');
const attr = (h: string, re: RegExp) => h.match(re)?.[1] ?? '';
const oldLocs = [...readFileSync('tests/fixtures/old-sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, '') || '/');
const locs = built ? [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, '') || '/') : [];
const redirects = Object.fromEntries(readFileSync('public/_redirects', 'utf8').split('\n').filter((l) => l.startsWith('/') && !l.split(' ')[0].endsWith('/')).map((l) => l.split(' ').slice(0, 2)));
const ld = (h: string) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const nodes = (h: string) => ld(h).flatMap((b) => b['@graph'] ?? [b]);

describe('retired service pages', () => {
  it('_redirects and the Worker agree', () => expect(redirects).toEqual(RETIRED));
});

describe.skipIf(!built)('built site', () => {
  it('every URL from the old sitemap still exists or redirects to a live page', () => {
    for (const p of oldLocs) expect(existsSync(fileFor(redirects[p] ?? p)), p).toBe(true);
    for (const [from, to] of Object.entries(redirects)) {
      expect(existsSync(fileFor(from)), `${from} must not be built`).toBe(false);
      expect(redirects[to], `${to} must not redirect again`).toBeUndefined();
    }
  });

  it('sitemap and built public pages match', () => {
    const pages = [...readdirSync('dist').filter((f) => f.endsWith('.html')).map((f) => '/' + f.slice(0, -5)), ...readdirSync('dist/resources').map((f) => '/resources/' + f.slice(0, -5))]
      .map((p) => (p === '/index' ? '/' : p)).filter((p) => !['/404', '/app', '/offline'].includes(p));
    expect([...locs].sort()).toEqual(pages.sort());
  });

  it('each page has one h1, unique title and description, and a matching canonical', () => {
    const titles = new Set<string>(), descs = new Set<string>();
    for (const p of locs) {
      const h = html(p);
      const title = attr(h, /<title>([^<]+)<\/title>/), desc = attr(h, /<meta name="description" content="([^"]+)"/);
      expect(title, p).not.toBe('');
      expect(titles.has(title), `duplicate title ${title}`).toBe(false);
      expect(descs.has(desc), `duplicate description ${p}`).toBe(false);
      titles.add(title); descs.add(desc);
      expect(desc.length, p).toBeGreaterThan(50);
      expect(attr(h, /<link rel="canonical" href="([^"]+)"/), p).toBe(ORIGIN + p);
      expect(h.match(/<h1[\s>]/g)?.length, `${p} h1`).toBe(1);
      expect(h, p).not.toContain('content="noindex');
    }
  });

  it('the Lina button keeps a name on phones, where its text is hidden', () => {
    for (const p of locs) expect(html(p), p).toMatch(/<button id="lina-toggle"[^>]*aria-label="Chat with Lina"/);
  });

  it('no internal link is broken or points to a retired page', () => {
    for (const p of locs) for (const m of html(p).matchAll(/href="(\/[^"#?]*)/g)) {
      const t = m[1];
      expect(redirects[t], `${p} links to ${t}`).toBeUndefined();
      expect(existsSync(fileFor(t)) || existsSync('dist' + t), `${p} links to ${t}`).toBe(true);
    }
  });

  it('offers no services, fees or ads anywhere', () => {
    for (const p of [...locs, 'llms']) {
      const h = p === 'llms' ? readFileSync('dist/llms.txt', 'utf8') : html(p);
      expect(h, p).not.toMatch(/book a consultation|₹1,000|₹399|Financial Consultant|AccountingService|ProfessionalService|wa\.me\/918910854259|checkout\.razorpay|adsbygoogle/i);
    }
  });

  it('a Buy on Amazon button shows only for books with a live link', () => {
    for (const p of ['/', '/books']) expect(html(p).match(/data-amazon="/g)?.length ?? 0, p).toBe(BOOKS.filter(isOnSale).length);
  });

  it('existing subscribers and admin keep the legacy app', () => {
    expect(existsSync('dist/app.html')).toBe(true);
    expect(existsSync('dist/assets/index-uS2jb-ZE.js')).toBe(true);
    expect(existsSync('dist/404.html')).toBe(true);
  });
});

describe.skipIf(!built)('structured data', () => {
  it('parses, uses one @graph per page, and every @id reference resolves somewhere on the site', () => {
    const defined = new Set<string>(), used: [string, string][] = [];
    const walk = (n: any, p: string, top: boolean) => {
      if (Array.isArray(n)) return n.forEach((x) => walk(x, p, top));
      if (!n || typeof n !== 'object') return;
      if (n['@id']) (Object.keys(n).length > 1 ? defined.add(n['@id']) : used.push([p, n['@id']]));
      Object.values(n).forEach((v) => walk(v, p, false));
    };
    for (const p of locs) {
      expect(ld(html(p)).length, p).toBeLessThanOrEqual(1);
      walk(nodes(html(p)), p, true);
    }
    for (const [p, id] of used) expect(defined.has(id), `${p} → ${id}`).toBe(true);
  });
  it('has the right types on key pages', () => {
    const t = (p: string) => nodes(html(p)).map((n: any) => n['@type']);
    expect(t('/')).toEqual(expect.arrayContaining(['WebSite', 'Organization', 'Person']));
    expect(t('/books').filter((x: string) => x === 'Book')).toHaveLength(BOOKS.length);
    expect(t('/courses').filter((x: string) => x === 'Course')).toHaveLength(4);
    expect(t('/about')).toContain('Person');
    expect(t(locs.find((l) => l.startsWith('/resources/'))!)).toEqual(expect.arrayContaining(['Article', 'BreadcrumbList']));
  });
});

describe.skipIf(!built)('robots and llms.txt', () => {
  it('robots blocks private routes but no public page', () => {
    const r = readFileSync('dist/robots.txt', 'utf8');
    for (const d of ['Disallow: /admin', 'Disallow: /manage', 'Disallow: /api/', `Sitemap: ${ORIGIN}/sitemap.xml`]) expect(r).toContain(d);
    const rules = [...r.matchAll(/^Disallow: (\S+)$/gm)].map((m) => m[1]).filter((d) => !d.includes('*') && !d.endsWith('$'));
    for (const p of locs) for (const d of rules) expect(p.startsWith(d), `${d} blocks ${p}`).toBe(false);
  });
  it('llms.txt describes the education site', () => {
    const l = readFileSync('dist/llms.txt', 'utf8');
    expect(l).toMatch(/^# CA Sanjay Basak/);
    expect(l).toContain('does not offer audit');
  });
});
