/**
 * Brand and contact details. This is an education site: books (sold on Amazon), courses,
 * videos, guides and free tools. It offers no professional or client services.
 * Values in Supabase `site_config` (editable in /admin → Settings) override the contact fallbacks below at build time.
 */
export const SITE = {
  url: 'https://ca-sk-basak-consultancy.in',
  name: 'CA Sanjay Basak',
  legalName: 'Basak & Co',
  appName: 'S K Basak Money Learning',
  person: 'Sanjay Kumar Basak',
  city: 'Jagatdal',
  region: 'West Bengal',
  country: 'IN',
  memberOf: 'The Institute of Chartered Accountants of India (ICAI)',
  gaId: 'G-NF8YPK6ZJH',
  adsenseClient: 'ca-pub-9565724265217851',
  /** Off as a precaution: check the ICAI website rules on banner ads before setting this to true. */
  adsEnabled: false,
  googleVerification: '6uXVrt1CKV9oE12r9fKvkD0QdkM6EyimPYDgPdVKSWw',
  /** Date the fixed pages were last really changed. Used in the sitemap, so update it only with the content. */
  contentUpdated: '2027-01-01',
};

export const YOUTUBE_URL = 'https://www.youtube.com/@casanjaybasak';

/** Official profiles for schema.org `sameAs`. Add only real URLs (e.g. Amazon author page, LinkedIn). */
export const PERSON_SAME_AS: string[] = [YOUTUBE_URL];

export interface SiteConfig {
  contact_phone: string;
  contact_whatsapp: string;
  contact_email: string;
  office_address: string;
}

export const CONTACT_FALLBACK: SiteConfig = {
  contact_phone: '+91 90880 50201',
  contact_whatsapp: '',
  contact_email: 'info@ca-sk-basak-consultancy.in',
  office_address: 'Basak & Co, E-405, Sucasa Wood, Jagatdal, West Bengal 700151, India',
};
