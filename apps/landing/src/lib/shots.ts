// Product screenshots, taken from the real app with a fictional demo workspace (see
// docs/tidlly/demo-data.md). Each one exists four times in public/product:
// <id>-<en|ar>-<light|dark>.webp, captured at 2x and sized to the width below. The composer
// shots (and the channel shots below) are the composer card alone, without the sidebar, from a
// 1180×700 window, so they stay readable at site size. Alt text is
// per language, in content/en.ts and content/ar.ts (`shots`).

export type ShotFrame = 'browser' | 'bare';

export interface ShotSpec {
  /** Intrinsic size of the files, for width/height (no layout shift). */
  w: number;
  h: number;
  frame: ShotFrame;
  /** The app path shown in the browser frame's address bar. */
  path?: string;
}

export const SHOTS = {
  'calendar-month': { w: 2400, h: 1500, frame: 'browser', path: '/launches?display=month' },
  'calendar-preview': { w: 680, h: 568, frame: 'bare' },
  board: { w: 2400, h: 1500, frame: 'browser', path: '/launches?display=list' },
  composer: { w: 2216, h: 1368, frame: 'bare' },
  'composer-arabic': { w: 2216, h: 1368, frame: 'bare' },
  analytics: { w: 2400, h: 1500, frame: 'browser', path: '/analytics' },
} as const satisfies Record<string, ShotSpec>;

export type ShotId = keyof typeof SHOTS;

export const shotSrc = (id: string, lang: 'en' | 'ar', theme: 'light' | 'dark') => `/product/${id}-${lang}-${theme}.webp`;

/** The composer with one network's preview, for that network's page:
    channel-<slug>-<en|ar>-<light|dark>.webp. Only the networks below have one; the other
    channel pages skip the preview section rather than show another network's preview. */
export const CHANNEL_SHOT = { w: 2216, h: 1368 } as const;
export const CHANNEL_SHOT_SLUGS: ReadonlySet<string> = new Set(['linkedin', 'linkedin-page', 'instagram', 'facebook']);
export const channelShotSrc = (slug: string, lang: 'en' | 'ar', theme: 'light' | 'dark') => `/product/channel-${slug}-${lang}-${theme}.webp`;
