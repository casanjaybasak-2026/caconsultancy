import { SITE, SAME_AS, PERSON_SAME_AS } from '../config/site';
import type { Book, Course } from '../data/products';
import type { Article, Faq, Plan, Service } from './content';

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

/** Publisher of the books and courses. No LocalBusiness type or street address: nothing is sold or delivered at a location. */
export const orgJsonLd = () => ({
  '@context': ctx,
  '@type': 'Organization',
  '@id': ORG_ID,
  name: SITE.name,
  legalName: SITE.legalName,
  description: 'Large-print money workbooks, education-only courses, free tools and short video lessons by CA Sanjay Basak, FCA.',
  url: SITE.url + '/',
  logo: { '@type': 'ImageObject', url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
  founder: { '@id': PERSON_ID },
  ...(SAME_AS.length && { sameAs: SAME_AS }),
});

export const personJsonLd = () => ({
  '@context': ctx,
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Sanjay Basak',
  alternateName: ['CA Sanjay Basak', 'CA S K Basak', 'Sanjay Kumar Basak'],
  honorificSuffix: 'FCA',
  jobTitle: 'Author & Educator',
  description: 'Chartered Accountant since 2002, author of large-print money workbooks and education-only courses.',
  url: abs('/about'),
  hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Professional qualification', name: 'Chartered Accountant', recognizedBy: { '@type': 'Organization', name: SITE.memberOf } },
  memberOf: { '@type': 'Organization', name: SITE.memberOf },
  knowsAbout: ['Personal finance education', 'Household record keeping', 'Income tax basics', 'GST basics', 'Retirement paperwork'],
  ...(PERSON_SAME_AS.length && { sameAs: PERSON_SAME_AS }),
});

const author = { '@type': 'Person', '@id': PERSON_ID, name: 'CA Sanjay Basak', url: abs('/about') };

export const bookJsonLd = (b: Book) => ({
  '@context': ctx,
  '@type': 'Book',
  name: b.title,
  alternativeHeadline: b.subtitle,
  description: b.description,
  url: abs(`/books/${b.slug}`),
  image: SITE.url + b.cover,
  numberOfPages: b.pages,
  inLanguage: 'en',
  author,
  ...(b.amazonUrl && { sameAs: b.amazonUrl }),
});

export const courseJsonLd = (c: Course) => ({
  '@context': ctx,
  '@type': 'Course',
  name: c.title,
  description: c.metaDescription,
  url: abs(`/courses/${c.slug}`),
  provider: { '@type': 'Organization', '@id': ORG_ID, name: SITE.name, url: SITE.url + '/' },
  syllabusSections: c.syllabus.map((name) => ({ '@type': 'Syllabus', name })),
});

export const websiteJsonLd = () => ({
  '@context': ctx,
  '@type': 'WebSite',
  '@id': SITE_ID,
  name: SITE.name,
  url: SITE.url + '/',
  publisher: { '@id': ORG_ID },
  inLanguage: 'en-IN',
});

export const serviceJsonLd = (s: { name: string; description: string; url: string; offers?: object[] }) => ({
  '@context': ctx,
  '@type': 'Service',
  name: s.name,
  description: s.description,
  url: s.url,
  provider: { '@id': ORG_ID },
  areaServed: { '@type': 'Country', name: 'India' },
  ...(s.offers && { offers: s.offers }),
});

export const planOffers = (plans: Plan[], url: string) =>
  plans.map((p) => ({
    '@type': 'Offer',
    name: p.name,
    price: String(p.price_inr),
    priceCurrency: 'INR',
    url,
    priceSpecification: { '@type': 'UnitPriceSpecification', price: String(p.price_inr), priceCurrency: 'INR', unitCode: 'MON', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } },
  }));

export const faqJsonLd = (faqs: Pick<Faq, 'question' | 'answer'>[]) => ({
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
  author: { '@id': PERSON_ID, '@type': 'Person', name: 'CA Sanjay Basak', url: abs('/about') },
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
