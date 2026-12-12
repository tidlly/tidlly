import type { Lang } from '@/content/types';
import { AI_CLIENTS } from './aiClients';
import { CHANNELS } from './channels';
import { COMPETITORS } from './compare';
import { LEGAL_UPDATED, REFERRAL_PROGRAM, SITE_URL } from './config';
import { GUIDES } from './guides';
import { POSTS } from './posts';

/** Paths of the pages, without the /ar prefix. Most exist in both languages; ALL_PAGES lists the
    languages of those that don't. */
export const PATHS = {
  home: '',
  features: '/features',
  channels: '/channels',
  agent: '/ai-agent',
  pricing: '/pricing',
  terms: '/terms',
  privacy: '/privacy',
  refund: '/refund',
  contact: '/contact',
  /** Who makes Tadween; laid out like /contact. */
  about: '/about',
  deleteAccount: '/delete-account',
  /** Tadween against other tools; one page per tool in lib/compare.ts. */
  compare: '/compare',
  /** Guides; each is written in one language (lib/guides.ts). */
  resources: '/resources',
  /** News and articles; each post is written in one language (lib/posts.ts). */
  blog: '/blog',
  /** Tadween Partners (Invite & earn in the app); only built when REFERRAL_PROGRAM is on. */
  partners: '/partners',
} as const;

/** The legal pages, in the order the footer lists them. */
export const LEGAL_PAGES = ['terms', 'privacy', 'refund', 'deleteAccount', 'contact'] as const;
export type LegalPageKey = (typeof LEGAL_PAGES)[number];

/** The tools, in the order /features and the home page list them. Each is a section of
    /features (anchor #<slug>); the AI agent has its own page at /ai-agent. */
export const FEATURE_SLUGS = ['calendar', 'board', 'composer', 'media-library', 'analytics', 'collaboration', 'auto-post', 'signatures-sets'] as const;
export type FeatureSlug = (typeof FEATURE_SLUGS)[number];

export const channelPath = (slug: string) => `${PATHS.channels}/${slug}`;
export const comparePath = (slug: string) => `${PATHS.compare}/${slug}`;
export const guidePath = (slug: string) => `${PATHS.resources}/${slug}`;
export const postPath = (slug: string) => `${PATHS.blog}/${slug}`;

/** The languages with a guides index (and a dictionary `guides`). Add one only together with
    its index route and its first guide, or the sitemap would list a missing page. */
export const GUIDE_LANGS: Lang[] = ['en', 'ar'];
/** The languages with a blog index (and a posts file). Like GUIDE_LANGS, add one only together
    with its routes and its first post. */
export const BLOG_LANGS: Lang[] = ['en', 'ar'];

/** The page about writing and scheduling in Arabic. English only: Arabic speakers search for a
    scheduler in Arabic, which is what /ar is for. */
export const ARABIC_SCHEDULER_PATH = '/arabic-social-media-scheduler';
export const ARABIC_SCHEDULER_LANGS: Lang[] = ['en'];

/** Both languages, the default for a page. */
export const LANGS: Lang[] = ['en', 'ar'];
/** A tool's section on /features. */
export const featurePath = (slug: FeatureSlug) => `${PATHS.features}#${slug}`;
/** AI client pages sit at the top level (/chatgpt, /ar/chatgpt), like Postiz's. lib/clientRoutes.ts
    keeps them from colliding with any other route. */
export const clientPath = (slug: string) => `/${slug}`;

/** The URL of a page in one language: English has no prefix, Arabic lives under /ar. */
export const localePath = (lang: Lang, path: string) => (lang === 'ar' ? `/ar${path}` : path || '/');

/** The absolute URL of a path that already carries its language prefix ('/' is the home page). */
export const siteUrl = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`);

/** Where a listed AI tool links: its own page, or the agent page's list of tools until it has one. */
export const clientHref = (slug: string) => (AI_CLIENTS.some((c) => c.slug === slug) ? clientPath(slug) : `${PATHS.agent}#clients`);

/** The sitemaps, one per kind of page in each language (/sitemaps/sitemap/en-compare.xml…), so
    Search Console reports how each kind is indexed. /sitemap.xml is their index. */
export const SITEMAP_KINDS = ['pages', 'channels', 'ai', 'compare', 'guides', 'blog'] as const;
export type SitemapKind = (typeof SITEMAP_KINDS)[number];

/** Every page, for the sitemaps; `langs` lists the languages a page exists in (both when unset),
    and `sitemap` the kind it's listed under ('pages' when unset). `updated` is the date the page
    shows as its last update or check (the sitemap's lastmod); pages that show none leave it out
    rather than claim one. */
export const ALL_PAGES: { path: string; priority: number; langs?: Lang[]; updated?: string; sitemap?: SitemapKind }[] = [
  { path: PATHS.home, priority: 1 },
  { path: PATHS.pricing, priority: 0.9 },
  { path: PATHS.features, priority: 0.8 },
  { path: PATHS.agent, priority: 0.8 },
  { path: PATHS.channels, priority: 0.8, sitemap: 'channels' },
  { path: ARABIC_SCHEDULER_PATH, priority: 0.8, langs: ARABIC_SCHEDULER_LANGS },
  // The focus networks are equals, so every channel page gets the same priority.
  ...CHANNELS.map((c) => ({ path: channelPath(c.slug), priority: 0.8, sitemap: 'channels' as const })),
  ...AI_CLIENTS.map((c) => ({ path: clientPath(c.slug), priority: 0.7, updated: c.checked, sitemap: 'ai' as const })),
  { path: PATHS.compare, priority: 0.6, sitemap: 'compare' },
  ...COMPETITORS.map((c) => ({ path: comparePath(c.slug), priority: 0.7, updated: c.source.checked, sitemap: 'compare' as const })),
  { path: PATHS.resources, priority: 0.6, langs: GUIDE_LANGS, sitemap: 'guides' },
  ...GUIDES.map((g) => ({ path: guidePath(g.slug), priority: 0.7, langs: [g.lang], updated: g.updated, sitemap: 'guides' as const })),
  { path: PATHS.blog, priority: 0.6, langs: BLOG_LANGS, sitemap: 'blog' },
  ...POSTS.map((p) => ({ path: postPath(p.slug), priority: 0.6, langs: [p.lang], updated: p.updated, sitemap: 'blog' as const })),
  ...(REFERRAL_PROGRAM ? [{ path: PATHS.partners, priority: 0.5 }] : []),
  { path: PATHS.about, priority: 0.5 },
  // /contact shows no date
  ...LEGAL_PAGES.map((key) => ({ path: PATHS[key], priority: 0.3, updated: key === 'contact' ? undefined : LEGAL_UPDATED })),
];

/** The pages of one sitemap: those of its kind that exist in its language. */
export const sitemapPages = (lang: Lang, kind: SitemapKind) => ALL_PAGES.filter((p) => (p.sitemap ?? 'pages') === kind && (p.langs ?? LANGS).includes(lang));
/** The sitemaps that list at least one page, as `<lang>-<kind>` (the file is /sitemaps/sitemap/<id>.xml). */
export const sitemapIds = () => LANGS.flatMap((lang) => SITEMAP_KINDS.filter((kind) => sitemapPages(lang, kind).length).map((kind) => `${lang}-${kind}`));
