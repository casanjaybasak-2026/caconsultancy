/**
 * Brand and contact details. Values in Supabase `site_config` (editable in /admin → Settings)
 * override the contact fallbacks below at build time. Fill these in before go-live.
 */
export const SITE = {
  url: 'https://ca-sk-basak-consultancy.in',
  name: 'CA S K Basak',
  legalName: 'Basak & Co',
  tagline: 'Chartered Accountant & Financial Consultant',
  person: 'S K Basak',
  city: 'Kolkata',
  region: 'West Bengal',
  country: 'IN',
  memberOf: 'The Institute of Chartered Accountants of India (ICAI)',
  feeRupees: 1000,
  feeLabel: 'Consultation fee ₹1,000 (incl. GST)',
  gaId: 'G-NF8YPK6ZJH',
  adsenseClient: 'ca-pub-9565724265217851',
  googleVerification: '6uXVrt1CKV9oE12r9fKvkD0QdkM6EyimPYDgPdVKSWw',
};

/**
 * Official profiles for schema.org `sameAs` (entity graph for AI search). Add only real URLs, e.g.
 * Google Business Profile, LinkedIn (practice + personal), ICAI member directory, YouTube, Facebook.
 */
export const SAME_AS: string[] = [];
export const PERSON_SAME_AS: string[] = [];

export interface SiteConfig {
  contact_phone: string;
  contact_whatsapp: string;
  contact_email: string;
  office_address: string;
}

/** TODO before go-live: add phone, WhatsApp (digits with country code, e.g. 919830000000), email, address. */
export const CONTACT_FALLBACK: SiteConfig = {
  contact_phone: '+91 90880 50201',
  contact_whatsapp: '',
  contact_email: 'info@ca-sk-basak-consultancy.in',
  office_address: 'Basak & Co, E405, Sucasawood, Jagatdal, Jagaddal, Kolkata, South 24 Parganas, West Bengal 700015',
};
