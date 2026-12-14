import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { postalAddress } from '../../src/lib/seo';
import { plainExcerpt } from '../../src/lib/text';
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

describe('monitor pages', () => {
  it('send signup and login to the shared pages the tools app actually has', () => {
    const src = readFileSync('src/pages/[monitor].astro', 'utf8');
    expect(src).toContain("'/business-financial-health-monitor/signup'");
    expect(src).toContain("'/business-financial-health-monitor/login'");
    expect(src).not.toMatch(/`\/\$\{m\.slug\}\/(signup|login)`/);
    const app = readFileSync('legacy/assets/index-uS2jb-ZE.js', 'utf8');
    expect(app).toContain('path:`/business-financial-health-monitor/signup`');
    expect(app).toContain('path:`/business-financial-health-monitor/login`');
  });
});
