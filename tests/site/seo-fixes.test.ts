import { describe, it, expect } from 'vitest';
import { postalAddress } from '../../src/lib/seo';
import { plainExcerpt } from '../../src/lib/text';
import { isOnSale } from '../../src/lib/catalog';
import { CONTACT_FALLBACK } from '../../src/config/site';

describe('schema address', () => {
  it('splits the footer address into street, town and PIN code', () => {
    expect(postalAddress(CONTACT_FALLBACK.office_address)).toEqual({
      '@type': 'PostalAddress',
      streetAddress: 'E-405, Sucasa Wood',
      addressLocality: 'Jagatdal',
      addressRegion: 'West Bengal',
      postalCode: '700151',
      addressCountry: 'IN',
    });
  });
  it('falls back safely when the address has no PIN code', () => {
    const a = postalAddress('West Bengal, India');
    expect(a).not.toHaveProperty('postalCode');
    expect(a.addressCountry).toBe('IN');
  });
});

describe('meta description excerpt', () => {
  it('ends on a full sentence when one fits', () => {
    const s = 'DSCR tells a bank whether your business earns enough to repay its loans each year. This guide explains how banks work it out and what to do when it falls short.';
    const out = plainExcerpt(s);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('.')).toBe(true);
  });
  it('cuts at a word with an ellipsis when no sentence fits', () => {
    const out = plainExcerpt('word '.repeat(60));
    expect(out.endsWith('…')).toBe(true);
    expect(out.length).toBeLessThanOrEqual(161);
  });
});

describe('Amazon links', () => {
  const ok = { status: 'live', amazonUrl: 'https://www.amazon.com/dp/B000000000' };
  it('go live only with status "live" and a real Amazon address', () => {
    expect(isOnSale(ok)).toBe(true);
    expect(isOnSale({ ...ok, status: 'coming-soon' })).toBe(false);
    expect(isOnSale({ ...ok, amazonUrl: '' })).toBe(false);
    expect(isOnSale({ ...ok, amazonUrl: 'https://amazon.example.com.evil.test/x' })).toBe(false);
    expect(isOnSale({ ...ok, amazonUrl: 'https://www.amazon.in/dp/B000000000' })).toBe(true);
  });
});
