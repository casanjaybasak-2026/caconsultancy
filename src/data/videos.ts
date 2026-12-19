// YouTube videos shown on the site. Facts here were read from the YouTube API (channel CA SANJAY BASAK).
export interface SiteVideo {
  id: string;
  title: string;
  description: string;
  /** ISO 8601 duration, e.g. PT48S */
  duration: string;
  /** When the video went public on YouTube (UTC). */
  uploadDate: string;
  /** Local poster image in /public, so no request goes to YouTube until the visitor presses play. */
  thumbnail: string;
}

export const TAX_REGIME_VIDEO: SiteVideo = {
  id: 'CB5-zQznlhE',
  title: 'Old vs New Tax Regime: Which Saves You More? | CA S K Basak, Chartered Accountant',
  description:
    'Old regime or new regime, which one saves you more tax in 2026-27? A 48-second example from CA S K Basak, with the free old vs new tax regime calculator.',
  duration: 'PT48S',
  uploadDate: '2026-12-19T18:40:21+00:00',
  thumbnail: '/video/tax-regime-video-thumb.webp',
};

export const watchUrl = (v: SiteVideo) => `https://www.youtube.com/watch?v=${v.id}`;
export const embedUrl = (v: SiteVideo) => `https://www.youtube-nocookie.com/embed/${v.id}`;
