import type { Lang } from '@/content/types';

// The blog under /blog: dated posts by the founder, each written in one language (its copy
// lives in that language's posts file, src/content/posts.<lang>.ts). `news` is what changed in
// Tidlly; `article` is a longer piece. Claims about Tidlly follow the app and its live plans
// on the day the post was published; facts about other products come from `sources`, read on
// the date given, like the guides'. Move `updated` when a post changes. Posts written in the
// admin editor come from the API instead (lib/blog.ts) and take the same shape; the optional
// fields below are only theirs.

export type PostKind = 'news' | 'article';
/** A cover's colours: the brand green, the gold of the logo's second dot, or ink. */
export type CoverTone = 'green' | 'gold' | 'ink';

export interface PostFacts {
  slug: string;
  lang: Lang;
  kind: PostKind;
  /** Days (YYYY-MM-DD), as the page shows them. */
  published: string;
  updated: string;
  /** A database post's exact times (ISO), for its Open Graph and BlogPosting dates. */
  publishedAt?: string;
  updatedAt?: string;
  /** The colours of its cover, which the page draws with the copy's `cover` words (so an
      Arabic post's cover is in Arabic). */
  cover: CoverTone;
  /** A database post's picture (https), shown and shared instead of the drawn cover. */
  coverImage?: { url: string; alt: string; width?: number; height?: number };
  /** English words for the Open Graph card that shares the post (the card renderer can't
      shape Arabic). A database post with no English words for it leaves `title` empty and
      shares the blog's card. */
  og: { eyebrow: string; title: string };
  sources?: { label: string; url: string; checked: string }[];
  /** A database post's canonical URL when it isn't the post's own (an absolute https URL). */
  canonical?: string;
  /** The same database post in the other language, for hreflang and the language switch. */
  translation?: { lang: Lang; slug: string };
}

export const POSTS: PostFacts[] = [
  {
    slug: 'whats-new-in-tidlly-december-2026',
    lang: 'en',
    kind: 'news',
    published: '2026-12-12',
    updated: '2026-12-12',
    cover: 'green',
    og: { eyebrow: 'News', title: 'What’s new in Tidlly: December 2026' },
  },
  {
    slug: 'tidlly-news-december-2026',
    lang: 'ar',
    kind: 'news',
    published: '2026-12-12',
    updated: '2026-12-12',
    cover: 'green',
    og: { eyebrow: 'News', title: 'What’s new in Tidlly: December 2026' },
  },
];

export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);
