import { cache } from 'react';
import { postsAr } from '@/content/posts.ar';
import { postsEn } from '@/content/posts.en';
import type { BlogNode, Faq, Lang, PostCopy, PostsDict } from '@/content/types';
import { API_URL, SITE_URL } from './config';
import { POSTS, type CoverTone, type PostFacts } from './posts';
import { localePath, postPath } from './routes';

// The blog's posts: the ones in code (lib/posts.ts, with their copy in src/content/posts.<lang>.ts)
// and the live ones written in the admin editor, read from the API's public GET /blog/posts at
// most every minute, so a post goes live or changes without a redeploy. A code post wins when a
// database post takes its slug in the same language. When the API isn't set or can't be read,
// the blog shows only the code posts and the server logs why.

/** A post with its words: `copy.doc` holds a database post's body, `copy.sections` a code post's. */
export interface BlogPost {
  facts: PostFacts;
  copy: PostCopy;
}

/** How often the blog re-reads the posts, in seconds. The page and route files repeat the
    number (Next needs a literal `revalidate` there). */
export const BLOG_REVALIDATE = 60;

const COPY: Record<Lang, PostsDict> = { en: postsEn, ar: postsAr };
const CODE_POSTS: BlogPost[] = POSTS.map((facts) => ({ facts, copy: COPY[facts.lang].items[facts.slug] }));

/** A post as GET /blog/posts sends it (the API's public blog post shape). */
interface ApiPost {
  slug: string;
  lang: Lang;
  kind: string;
  publishedAt: string;
  updatedAt?: string;
  h1: string;
  intro?: string;
  content?: unknown;
  takeaways?: unknown;
  faq?: unknown;
  sources?: unknown;
  coverImage?: { url?: unknown; alt?: unknown; width?: unknown; height?: unknown } | null;
  cover?: string;
  coverText?: string;
  title?: string;
  description?: string;
  canonicalUrl?: string;
  excerpt?: string;
  ogTitle?: string;
  ogDescription?: string;
  translation?: { lang?: unknown; slug?: unknown } | null;
}

const SLUG = /^[a-z0-9-]+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TONES: CoverTone[] = ['green', 'gold', 'ink'];
/** Text the Open Graph renderer can't shape. */
const ARABIC = /\p{Script=Arabic}/u;

const isLang = (v: unknown): v is Lang => v === 'en' || v === 'ar';
const isApiPost = (p: unknown): p is ApiPost =>
  !!p && typeof p === 'object' && typeof (p as ApiPost).slug === 'string' && SLUG.test((p as ApiPost).slug) && isLang((p as ApiPost).lang) && typeof (p as ApiPost).h1 === 'string' && !!(p as ApiPost).h1.trim();

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const strings = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);
/** A size in pixels (a picture's width or height), or undefined when it isn't a positive number. */
export const px = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined);
/** A whole web address (https only with `httpsOnly`), normalized, or '' when it isn't one. */
export const webUrl = (v: unknown, httpsOnly = false) => {
  const s = text(v);
  if (!URL.canParse(s)) return '';
  const url = new URL(s);
  return url.protocol === 'https:' || (!httpsOnly && url.protocol === 'http:') ? url.href : '';
};
/** An ISO time, or '' when it doesn't parse. */
const time = (v: unknown) => {
  const d = typeof v === 'string' ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : '';
};

/** The body's shape checked and copied (the server sanitizes it; RichBody still renders only the
    node types it knows). Too deep a tree is cut off rather than risk the renderer's stack. */
function toNode(v: unknown, depth = 0): BlogNode | null {
  if (!v || typeof v !== 'object' || typeof (v as BlogNode).type !== 'string' || depth > 32) return null;
  const n = v as BlogNode;
  const obj = (a: unknown) => (a && typeof a === 'object' && !Array.isArray(a) ? (a as Record<string, unknown>) : undefined);
  const marks = Array.isArray(n.marks) ? n.marks.filter((m) => !!m && typeof m.type === 'string').map((m) => ({ type: m.type, attrs: obj(m.attrs) })) : undefined;
  const content = Array.isArray(n.content) ? n.content.map((c) => toNode(c, depth + 1)).filter((c): c is BlogNode => !!c) : undefined;
  return { type: n.type, attrs: obj(n.attrs), content, text: typeof n.text === 'string' ? n.text : undefined, marks };
}

function fromApi(p: ApiPost): BlogPost | null {
  const publishedAt = time(p.publishedAt);
  if (!publishedAt) return null;
  // A scheduled post can be edited before it goes live; it's never updated before it's published.
  const edited = time(p.updatedAt);
  const updatedAt = edited > publishedAt ? edited : publishedAt;
  const kind = p.kind === 'news' ? 'news' : 'article';
  const h1 = p.h1.trim();
  const title = text(p.title) || h1;
  const description = text(p.description) || text(p.intro);
  const img = p.coverImage;
  const coverUrl = webUrl(img?.url, true);
  const coverImage = img && coverUrl ? { url: coverUrl, alt: text(img.alt), width: px(img.width), height: px(img.height) } : undefined;
  // A canonical link to the post's own address isn't one elsewhere: the post stays its own page.
  const given = webUrl(p.canonicalUrl, true);
  const own = new URL(`${SITE_URL}${localePath(p.lang, postPath(p.slug))}`).href;
  const canonical = given && given.replace(/\/+$/, '') !== own.replace(/\/+$/, '') ? given : undefined;
  const t = p.translation;
  const translation = t && isLang(t.lang) && t.lang !== p.lang && typeof t.slug === 'string' && SLUG.test(t.slug) ? { lang: t.lang, slug: t.slug } : undefined;
  // A source's date is formatted on the page, so one that isn't a day is left out.
  const sources = (Array.isArray(p.sources) ? p.sources : [])
    .map((s) => ({ label: text(s?.label), url: webUrl(s?.url), checked: text(s?.checked) }))
    .filter((s) => s.label && s.url && DAY.test(s.checked) && !Number.isNaN(Date.parse(s.checked)));
  // one answer per question: the page keys its FAQ by question
  const faq: Faq[] = (Array.isArray(p.faq) ? p.faq : [])
    .map((f) => ({ title: text(f?.title), content: text(f?.content) }))
    .filter((f) => f.title && f.content)
    .filter((f, i, all) => all.findIndex((g) => g.title === f.title) === i);
  const takeaways = strings(p.takeaways);
  // The card is drawn in English: an Arabic post's own title can't be, so without an English
  // share title it shares the blog's card (postCard).
  const card = p.lang === 'en' ? text(p.ogTitle) || title : text(p.ogTitle);
  return {
    facts: {
      slug: p.slug,
      lang: p.lang,
      kind,
      published: publishedAt.slice(0, 10),
      updated: updatedAt.slice(0, 10),
      publishedAt,
      updatedAt,
      cover: TONES.includes(p.cover as CoverTone) ? (p.cover as CoverTone) : 'green',
      og: { eyebrow: kind === 'news' ? 'News' : 'Article', title: ARABIC.test(card) ? '' : card },
      ...(sources.length ? { sources } : {}),
      ...(coverImage ? { coverImage } : {}),
      ...(canonical ? { canonical } : {}),
      ...(translation ? { translation } : {}),
    },
    copy: {
      title,
      description,
      h1,
      intro: text(p.intro),
      excerpt: text(p.excerpt) || description,
      cover: text(p.coverText),
      ...(takeaways.length ? { takeaways } : {}),
      sections: [],
      ...(faq.length ? { faq } : {}),
      doc: toNode(p.content) ?? { type: 'doc' },
      share: { title: text(p.ogTitle) || title, description: text(p.ogDescription) || description },
    },
  };
}

let warnedUnset = false;
// The last list the API sent. The API restarts on every deploy, so while it's
// away the site keeps showing these (no 404s, no posts dropping out of the
// sitemap) instead of only the code posts; empty until the first answer.
let lastGood: BlogPost[] | null = null;

/** The live database posts, newest first, without the ones whose slug a code post already has
    in their language. A translation is kept only when both posts are live here and neither has
    a canonical link elsewhere (hreflang pairs pages that are each their own canonical). One read
    per render: every part of a page asks, and the fetch's `signal` turns off Next's dedupe. */
const loadDbPosts = cache(async (): Promise<BlogPost[]> => {
  if (!API_URL) {
    // only the first time each route asks: it's the same every time, and every render asks
    if (!warnedUnset) console.warn('[blog] NEXT_PUBLIC_API_URL is not set; showing only the posts in code');
    warnedUnset = true;
    return [];
  }
  try {
    const res = await fetch(`${API_URL}/blog/posts`, {
      next: { revalidate: BLOG_REVALIDATE },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`GET /blog/posts returned ${res.status}`);
    const body: unknown = await res.json();
    if (!Array.isArray(body)) throw new Error('GET /blog/posts did not send a list');
    const posts: BlogPost[] = [];
    const taken = (lang: Lang, slug: string) => [...POSTS, ...posts.map((p) => p.facts)].some((p) => p.lang === lang && p.slug === slug);
    for (const raw of body.filter(isApiPost)) {
      const post = fromApi(raw);
      if (post && !taken(post.facts.lang, post.facts.slug)) posts.push(post);
    }
    for (const p of posts) {
      const t = p.facts.translation;
      const twin = t && posts.find((q) => q.facts.lang === t.lang && q.facts.slug === t.slug);
      if (t && (p.facts.canonical || !twin || twin.facts.canonical)) delete p.facts.translation;
    }
    lastGood = posts;
    return posts;
  } catch (e) {
    console.warn(`[blog] ${lastGood ? 'showing the last posts the API sent' : 'showing only the posts in code'}: ${(e as Error).message}`);
    return lastGood ?? [];
  }
});

const newest = (a: BlogPost, b: BlogPost) => (b.facts.publishedAt ?? b.facts.published).localeCompare(a.facts.publishedAt ?? a.facts.published);

/** One language's posts, code and database, newest first. */
export async function allPostsIn(lang: Lang): Promise<BlogPost[]> {
  return [...CODE_POSTS, ...(await loadDbPosts())].filter((p) => p.facts.lang === lang).sort(newest);
}

/** The database posts of one language (for the sitemap, which lists the code posts already). */
export async function dbPostsIn(lang: Lang): Promise<BlogPost[]> {
  return (await loadDbPosts()).filter((p) => p.facts.lang === lang);
}

/** The name of a post's Open Graph card (/og/<name>.png) when it has no cover picture: a code
    post's in app/og/[card]; a database post's in app/og/post/[lang]/[slug], since its slug is
    unique only in its language; the blog's for one with no English words to draw. */
export const postCard = (facts: PostFacts) => (POSTS.includes(facts) ? `post-${facts.slug}` : facts.og.title ? `post/${facts.lang}/${facts.slug}` : 'blog');

/** A post in one language by its slug; undefined when there's none (a 404). */
export async function findPost(lang: Lang, slug: string): Promise<BlogPost | undefined> {
  return (await allPostsIn(lang)).find((p) => p.facts.slug === slug);
}
