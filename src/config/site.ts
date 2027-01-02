/**
 * Brand and contact details. Values in Supabase `site_config` (editable in /admin → Settings)
 * override the contact fallbacks below at build time. Fill these in before go-live.
 */
export const SITE = {
  url: 'https://ca-sk-basak-consultancy.in',
  name: 'CA Sanjay Basak, FCA',
  legalName: 'Basak & Co',
  tagline: 'Author & Educator',
  person: 'CA Sanjay Basak',
  city: 'Jagatdal',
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
 * LinkedIn, Amazon author page, YouTube. No Google Business Profile: online-only businesses are not eligible.
 */
export const SAME_AS: string[] = [];
export const PERSON_SAME_AS: string[] = ['https://www.youtube.com/@casanjaybasak'];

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
  office_address: 'Basak & Co, E-405, Sucasa Wood, Jagatdal, West Bengal 700151, India',
};
