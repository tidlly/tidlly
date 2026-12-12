import type { Lang } from '@/content/types';

// The blog under /blog: dated posts by the founder, each written in one language (its copy
// lives in that language's posts file, src/content/posts.<lang>.ts). `news` is what changed in
// Tadween; `article` is a longer piece. Claims about Tadween follow the app and its live plans
// on the day the post was published; facts about other products come from `sources`, read on
// the date given, like the guides'. Move `updated` when a post changes.

export type PostKind = 'news' | 'article';
/** A cover's colours: the brand green, the gold of the logo's second dot, or ink. */
export type CoverTone = 'green' | 'gold' | 'ink';

export interface PostFacts {
  slug: string;
  lang: Lang;
  kind: PostKind;
  published: string;
  updated: string;
  /** The colours of its cover, which the page draws with the copy's `cover` words (so an
      Arabic post's cover is in Arabic). */
  cover: CoverTone;
  /** English words for the Open Graph card that shares the post (the card renderer can't
      shape Arabic). */
  og: { eyebrow: string; title: string };
  sources?: { label: string; url: string; checked: string }[];
}

export const POSTS: PostFacts[] = [
  {
    slug: 'whats-new-in-tadween-december-2026',
    lang: 'en',
    kind: 'news',
    published: '2026-12-12',
    updated: '2026-12-12',
    cover: 'green',
    og: { eyebrow: 'News', title: 'What’s new in Tadween: December 2026' },
  },
  {
    slug: 'tadween-news-december-2026',
    lang: 'ar',
    kind: 'news',
    published: '2026-12-12',
    updated: '2026-12-12',
    cover: 'green',
    og: { eyebrow: 'News', title: 'What’s new in Tadween: December 2026' },
  },
];

export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);
/** One language's posts, newest first. */
export const postsIn = (lang: Lang) => POSTS.filter((p) => p.lang === lang).sort((a, b) => b.published.localeCompare(a.published));
