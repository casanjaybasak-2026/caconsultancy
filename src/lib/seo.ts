import { SITE, PERSON_SAME_AS, type SiteConfig } from '../config/site';
import type { Article } from './content';
import { isOnSale, type CatalogBook } from './catalog';

const ctx = 'https://schema.org';
export const abs = (path: string) => SITE.url + (path === '/' ? '/' : path);
const ORG_ID = `${SITE.url}/#organization`;
const PERSON_ID = `${SITE.url}/#person`;
const SITE_ID = `${SITE.url}/#website`;

/**
 * Splits the office address shown in the footer ("Basak & Co, E-405, Sucasa Wood, Jagatdal, West Bengal 700151, India")
 * into schema.org PostalAddress fields, so Google gets street, town and PIN code separately.
 * Falls back to region/country only when the address doesn't follow that pattern.
 */
export function postalAddress(raw: string | undefined) {
  const base = { '@type': 'PostalAddress', addressRegion: SITE.region, addressCountry: SITE.country };
  const parts = (raw ?? '').split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length && /^india$/i.test(parts[parts.length - 1])) parts.pop();
  const regionPin = parts.pop()?.match(/^(.*?)\s+(\d{6})$/);
  const locality = parts.pop();
  if (!regionPin || !locality) return { ...base, addressLocality: SITE.city };
  if (parts[0] === SITE.legalName) parts.shift();
  return {
    '@type': 'PostalAddress',
    ...(parts.length && { streetAddress: parts.join(', ') }),
    addressLocality: locality,
    addressRegion: regionPin[1],
    postalCode: regionPin[2],
    addressCountry: SITE.country,
  };
}

/** Publisher of the site: an education project, not a professional-services business. */
export function orgJsonLd(cfg: SiteConfig) {
  return {
    '@context': ctx,
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE.name,
    alternateName: SITE.appName,
    legalName: SITE.legalName,
    description: 'Education project by CA Sanjay Basak, FCA: large-print money workbooks, courses, short video lessons, guides and free calculators. General education only; no client services.',
    url: SITE.url + '/',
    logo: { '@type': 'ImageObject', url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
    founder: { '@id': PERSON_ID },
    ...(cfg.contact_email && { email: cfg.contact_email }),
    ...(cfg.contact_phone && { telephone: cfg.contact_phone }),
    address: postalAddress(cfg.office_address),
    sameAs: PERSON_SAME_AS,
  };
}

export const personJsonLd = () => ({
  '@context': ctx,
  '@type': 'Person',
  '@id': PERSON_ID,
  name: SITE.person,
  alternateName: ['CA Sanjay Basak', 'CA S K Basak'],
  honorificSuffix: 'FCA',
  jobTitle: 'Author and educator',
  description: 'Chartered Accountant since 2002 who writes money workbooks and teaches everyday tax, GST and money habits.',
  hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Professional qualification', name: 'Chartered Accountant', recognizedBy: { '@type': 'Organization', name: SITE.memberOf } },
  url: abs('/about'),
  sameAs: PERSON_SAME_AS,
});

export const websiteJsonLd = () => ({
  '@context': ctx,
  '@type': 'WebSite',
  '@id': SITE_ID,
  name: SITE.name,
  alternateName: [SITE.appName, 'CA S K Basak'],
  url: SITE.url + '/',
  publisher: { '@id': ORG_ID },
  inLanguage: 'en-IN',
});

/** Book data. An Amazon link is added only when the listing is live, so markup never claims a book is on sale early. */
export const bookJsonLd = (b: CatalogBook) => ({
  '@context': ctx,
  '@type': 'Book',
  '@id': `${abs('/books')}#${b.id}`,
  name: b.title,
  alternativeHeadline: b.subtitle,
  description: b.description,
  author: { '@id': PERSON_ID },
  image: SITE.url + b.cover,
  url: `${abs('/books')}#${b.id}`,
  inLanguage: 'en',
  numberOfPages: b.pages,
  ...(isOnSale(b) && { sameAs: b.amazonUrl }),
});

export const courseJsonLd = (c: { title: string; description: string }) => ({
  '@context': ctx,
  '@type': 'Course',
  name: c.title,
  description: c.description,
  url: abs('/courses'),
  provider: { '@id': ORG_ID },
  inLanguage: 'en-IN',
});

export const faqJsonLd = (faqs: { question: string; answer: string }[]) => ({
  '@context': ctx,
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
});

export const articleJsonLd = (a: Article, description: string) => ({
  '@context': ctx,
  '@type': 'Article',
  headline: a.title,
  description,
  articleSection: a.category,
  datePublished: a.published_at,
  dateModified: a.updated_at ?? a.published_at,
  author: { '@id': PERSON_ID, '@type': 'Person', name: SITE.person, url: abs('/about') },
  publisher: { '@id': ORG_ID },
  mainEntityOfPage: abs(`/resources/${a.slug}`),
  image: `${SITE.url}/og-image.png`,
  inLanguage: 'en-IN',
  isAccessibleForFree: true,
  speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.article-summary', 'h1'] },
});

/** Combines page entities into one @graph block (context declared once). */
export function graph(items: object[]) {
  return { '@context': ctx, '@graph': items.map(({ '@context': _c, ...rest }: any) => rest) };
}

export const breadcrumbJsonLd = (items: [string, string][]) => ({
  '@context': ctx,
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
