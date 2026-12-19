import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { videoJsonLd } from '../../src/lib/seo';
import { TAX_REGIME_VIDEO, embedUrl, watchUrl } from '../../src/data/videos';

describe('home page video', () => {
  it('has a VideoObject with the fields Google requires', () => {
    const v = videoJsonLd(TAX_REGIME_VIDEO) as any;
    expect(v['@type']).toBe('VideoObject');
    expect(v.name).toBeTruthy();
    expect(v.description).toBeTruthy();
    expect(v.thumbnailUrl[0]).toBe('https://ca-sk-basak-consultancy.in/video/tax-regime-video-thumb.webp');
    expect(v.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+00:00$/);
    expect(v.duration).toBe('PT48S');
    expect(v.embedUrl).toBe('https://www.youtube-nocookie.com/embed/CB5-zQznlhE');
  });

  it('links to the live YouTube video and ships its poster image', () => {
    expect(watchUrl(TAX_REGIME_VIDEO)).toBe('https://www.youtube.com/watch?v=CB5-zQznlhE');
    expect(embedUrl(TAX_REGIME_VIDEO)).toContain('CB5-zQznlhE');
    expect(existsSync(`public${TAX_REGIME_VIDEO.thumbnail}`)).toBe(true);
  });
});
