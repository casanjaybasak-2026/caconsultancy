import catalog from '../data/catalog.json';

export interface CatalogBook {
  id: string; title: string; subtitle: string; description: string; label: string; status: string; price: string;
  cover: string; coverWebp: string; coverAlt: string; amazonUrl: string; pages: number; specs: string; checks: string[]; promoVideoUrl: string;
}
export const BOOKS = catalog.books as unknown as CatalogBook[];
export const COURSES = catalog.courses;

/**
 * A book goes on sale on the site only when catalog.json has status "live" AND a real Amazon product link.
 * To switch one on: paste the link in "amazonUrl" and set "status" to "live".
 */
export const isOnSale = (b: Pick<CatalogBook, 'status' | 'amazonUrl'>) =>
  b.status === 'live' && /^https:\/\/(www\.)?amazon\.(com|in|co\.uk|ca|com\.au|de|fr|it|es|co\.jp)\/\S+/.test(b.amazonUrl);
