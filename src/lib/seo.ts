import { SITE, SAME_AS, PERSON_SAME_AS, CONTACT_FALLBACK, type SiteConfig } from '../config/site';
import type { Article, Faq, Plan, Service } from './content';
import { type SiteVideo, embedUrl, watchUrl } from '../data/videos';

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

export function orgJsonLd(cfg: SiteConfig, services: Service[] = []) {
  const sameAs = SAME_AS;
  return {
    '@context': ctx,
    '@type': ['AccountingService', 'ProfessionalService'],
    '@id': ORG_ID,
    name: SITE.name,
    alternateName: SITE.legalName,
    description:
      'Chartered Accountant in Jagatdal, near Kolkata, offering income tax, GST, audit, accounting, loan/CMA and business advisory services for individuals, professionals and MSMEs across India.',
    url: SITE.url + '/',
    logo: { '@type': 'ImageObject', url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
    image: `${SITE.url}/icon-512.png`,
    founder: { '@id': PERSON_ID },
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: 'UPI, Credit Card, Debit Card, Net Banking',
    ...(cfg.contact_phone && { telephone: cfg.contact_phone }),
    ...(cfg.contact_email && { email: cfg.contact_email }),
    ...((cfg.contact_phone || cfg.contact_email) && {
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', areaServed: 'IN', availableLanguage: ['en', 'hi', 'bn'], ...(cfg.contact_phone && { telephone: cfg.contact_phone }), ...(cfg.contact_email && { email: cfg.contact_email }) },
    }),
    address: postalAddress(cfg.office_address),
    areaServed: [{ '@type': 'City', name: 'Jagatdal' }, { '@type': 'AdministrativeArea', name: 'North 24 Parganas' }, { '@type': 'City', name: 'Kolkata' }, { '@type': 'State', name: 'West Bengal' }, { '@type': 'Country', name: 'India' }],
    knowsAbout: ['Income tax', 'GST', 'Audit and assurance', 'Accounting and bookkeeping', 'CMA data', 'DSCR', 'Working capital', 'Virtual CFO', 'Financial modelling'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Chartered accountancy services',
      itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.short_description } })),
    },
    makesOffer: {
      '@type': 'Offer',
      name: 'One-to-one consultation with a Chartered Accountant',
      price: String(SITE.feeRupees),
      priceCurrency: 'INR',
      url: abs('/appointment'),
      availability: 'https://schema.org/InStock',
    },
    ...(sameAs.length && { sameAs }),
  };
}

export const personJsonLd = (image?: string | null, officeAddress?: string) => ({
  '@context': ctx,
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'CA S K Basak',
  jobTitle: 'Chartered Accountant & Financial Consultant',
  description: 'Chartered Accountant (ICAI) in Jagatdal, near Kolkata, advising individuals, professionals and MSMEs on income tax, GST, audit, accounting, bank loans and business finance.',
  ...(image && { image }),
  address: postalAddress(officeAddress ?? CONTACT_FALLBACK.office_address),
  ...(PERSON_SAME_AS.length && { sameAs: PERSON_SAME_AS }),
  hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Professional qualification', name: 'Chartered Accountant', recognizedBy: { '@type': 'Organization', name: SITE.memberOf } },
  memberOf: { '@type': 'Organization', name: SITE.memberOf },
  worksFor: { '@id': ORG_ID },
  url: abs('/about'),
  knowsAbout: ['Income tax', 'GST', 'Audit', 'Financial analysis', 'Loan and project advisory', 'Financial modelling'],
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
  author: { '@id': PERSON_ID, '@type': 'Person', name: 'CA S K Basak', url: abs('/about') },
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

/** schema.org VideoObject for a YouTube video shown on a page, so Google can list it as a video result. */
export const videoJsonLd = (v: SiteVideo) => ({
  '@context': ctx,
  '@type': 'VideoObject',
  name: v.title,
  description: v.description,
  thumbnailUrl: [SITE.url + v.thumbnail],
  uploadDate: v.uploadDate,
  duration: v.duration,
  embedUrl: embedUrl(v),
  url: watchUrl(v),
  inLanguage: 'en-IN',
  publisher: { '@id': ORG_ID },
});
